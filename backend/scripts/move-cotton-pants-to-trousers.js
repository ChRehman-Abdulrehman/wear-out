require('dotenv').config();
const mongoose = require('mongoose');
const Product = require('../models/Product');
const Category = require('../models/Category');

const MIGRATION_ID = '2026-12-trousers-parent-page-v1';
const APPLY = process.argv.includes('--apply');

function uniqueStrings(values) {
  return [...new Set((values || []).map((value) => String(value ?? '').trim()).filter(Boolean))];
}

async function invalidateCaches(productIds) {
  if (!process.env.REDIS_URL) return;
  const { invalidate, closeRedis } = require('../services/cache.service');
  try {
    await invalidate('products:list:*');
    await invalidate('products:featured');
    for (const id of productIds) {
      await invalidate(`product:${id}`);
    }
  } finally {
    await closeRedis();
  }
}

async function main() {
  if (!process.env.MONGO_URI) {
    throw new Error('MONGO_URI is required');
  }
  await mongoose.connect(process.env.MONGO_URI);
  try {
    const migrations = mongoose.connection.collection('migrations');
    const applied = await migrations.findOne({ _id: MIGRATION_ID });
    if (applied) {
      console.log(`Migration ${MIGRATION_ID} already applied at ${applied.appliedAt?.toISOString?.() || applied.appliedAt}`);
      return;
    }

    const parent = await Category.findOne({
      level: 0,
      $or: [{ slug: 'trousers' }, { seedKey: 'cat:trousers' }, { value: 'Trousers' }],
    }).lean();
    const child = parent
      ? await Category.findOne({
          level: 1,
          parent: parent._id,
          $or: [{ slug: 'cotton-pants' }, { value: 'cotton-pants' }],
        }).lean()
      : null;

    const categoryValue = parent?.value || 'Trousers';
    const subcategoryValues = uniqueStrings([
      child?.value,
      child?.slug,
      child?.name,
      'cotton-pants',
      'Cotton Pants',
    ]);
    const filter = { category: categoryValue, subcategory: { $in: subcategoryValues } };
    const products = await Product.find(filter).select('_id name image').lean();

    console.log(`Found ${products.length} product(s) in ${categoryValue} / ${subcategoryValues.join(', ')}`);
    for (const product of products) {
      console.log(`- ${product._id} ${product.name}`);
    }

    if (!APPLY) {
      console.log('Dry run only. Re-run with --apply to move these products to the main Trousers page.');
      return;
    }

    const result = await Product.updateMany(filter, { $set: { subcategory: '' } });
    await migrations.updateOne(
      { _id: MIGRATION_ID },
      {
        $setOnInsert: {
          appliedAt: new Date(),
          from: { category: categoryValue, subcategory: subcategoryValues },
          to: { category: categoryValue, subcategory: '' },
          matchedCount: result.matchedCount,
          modifiedCount: result.modifiedCount,
        },
      },
      { upsert: true }
    );
    await invalidateCaches(products.map((product) => String(product._id)));
    console.log(`Moved ${result.modifiedCount} product(s) to the main ${categoryValue} page.`);
  } finally {
    await mongoose.disconnect();
  }
}

main().catch((err) => {
  console.error(err?.message || err);
  process.exitCode = 1;
});
