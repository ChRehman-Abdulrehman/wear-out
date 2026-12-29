require('dotenv').config();
const mongoose = require('mongoose');
const Product = require('../models/Product');
const Category = require('../models/Category');
const { DEFAULT_CATEGORIES } = require('../config/defaultCategories');

const MIGRATION_ID = '2026-12-taxonomy-hierarchy-v1';
const APPLY = process.argv.includes('--apply');
const WINTER_SEED = 'cat:winter-wear';
const AFFECTED_TOP_SEEDS = DEFAULT_CATEGORIES.map((category) => category.seedKey);

function uniqueStrings(values) {
  return [...new Set((values || []).map((value) => String(value ?? '').trim()).filter(Boolean))];
}

function normalizeKey(value) {
  return String(value ?? '').trim().toLowerCase();
}

function flattenDesired() {
  const nodes = [];
  const walk = (items, parent, level) => {
    for (const item of items) {
      nodes.push({ ...item, parent, level });
      walk(item.children || [], item, level + 1);
    }
  };
  walk(DEFAULT_CATEGORIES, null, 0);
  return nodes;
}

const DESIRED_NODES = flattenDesired();
const DESIRED_SEEDS = new Set(DESIRED_NODES.map((node) => node.seedKey));
const DESIRED_CHILD_SLUGS = new Set(DESIRED_NODES.filter((node) => node.level > 0).map((node) => node.slug));

function topData(config) {
  return {
    name: config.name,
    slug: config.slug,
    value: config.value,
    seedKey: config.seedKey,
    level: 0,
    parent: null,
    navGroup: config.navGroup || 'main',
    showInNav: config.showInNav !== false,
    order: Number(config.order) || 0,
    isSystem: true,
  };
}

function fullTopData(config) {
  return {
    ...topData(config),
    isActive: true,
    sizeMode: config.sizeMode || 'legacy',
    sizes: uniqueStrings(config.sizes || []),
    tryOnSlot: config.tryOnSlot || 'none',
    tryOnLayer: Number(config.tryOnLayer) || 1,
    tryOnSecondarySlot: config.tryOnSecondarySlot || 'none',
    tryOnAssetUrl: config.tryOnAssetUrl || '',
    tryOnBottomAssetUrl: config.tryOnBottomAssetUrl || '',
    seoTitle: config.seoTitle || '',
    seoDescription: config.seoDescription || '',
    h1: config.h1 || '',
    intro: config.intro || '',
    previousSlugs: uniqueStrings(config.previousSlugs || []),
  };
}

function fullNodeData(node, parentDoc, level, navGroup) {
  return {
    seedKey: node.seedKey,
    name: node.name,
    slug: node.slug,
    value: node.value,
    parent: parentDoc ? parentDoc._id : null,
    level,
    navGroup: navGroup || 'main',
    showInNav: false,
    order: Number(node.order) || 0,
    isActive: true,
    isSystem: true,
    sizeMode: node.sizeMode || 'inherit',
    sizes: uniqueStrings(node.sizes || []),
    tryOnSlot: node.tryOnSlot || 'none',
    tryOnLayer: Number(node.tryOnLayer) || 1,
    tryOnSecondarySlot: node.tryOnSecondarySlot || 'none',
    tryOnAssetUrl: node.tryOnAssetUrl || '',
    tryOnBottomAssetUrl: node.tryOnBottomAssetUrl || '',
    seoTitle: node.seoTitle || '',
    seoDescription: node.seoDescription || '',
    h1: node.h1 || '',
    intro: node.intro || '',
    previousSlugs: uniqueStrings(node.previousSlugs || []),
  };
}

function classifyWinterProduct(name) {
  const text = normalizeKey(name);
  const has = (pattern) => pattern.test(text);

  if (has(/puffer/) || (has(/gilet|sleeveless/) && has(/jacket|vest/))) {
    return { subcategory: 'jackets', subSubcategory: 'puffer-jackets' };
  }
  if (has(/bomber/) && has(/jacket/)) return { subcategory: 'jackets', subSubcategory: 'bomber-jackets' };
  if (has(/denim/) && has(/jacket/)) return { subcategory: 'jackets', subSubcategory: 'denim-jackets' };
  if (has(/leather|faux/) && has(/jacket/)) {
    return { subcategory: 'jackets', subSubcategory: 'leather-faux-leather-jackets' };
  }
  if (has(/varsity/) && has(/jacket/)) return { subcategory: 'jackets', subSubcategory: 'varsity-jackets' };

  if (has(/tracksuit|track suit|track-suit/)) return { subcategory: 'tracksuits', subSubcategory: '' };
  if (has(/sweatshirt/)) return { subcategory: 'sweatshirts', subSubcategory: '' };
  if (has(/hoodie/)) return { subcategory: 'hoodies', subSubcategory: '' };
  if (has(/jacket/)) return { subcategory: 'jackets', subSubcategory: '' };
  if (has(/coat|blazer|trench|overcoat/)) return { subcategory: 'coats-blazers', subSubcategory: '' };
  if (has(/sweater|cardigan|pullover|knitwear/)) return { subcategory: 'sweaters-cardigans', subSubcategory: '' };
  if (has(/gilet|sleeveless/)) return { subcategory: 'gilets-sleeveless-jackets', subSubcategory: '' };
  return { subcategory: '', subSubcategory: '' };
}

async function invalidateCaches() {
  if (!process.env.REDIS_URL) return;
  let invalidate;
  let closeRedis;
  try {
    ({ invalidate, closeRedis } = require('../services/cache.service'));
    await invalidate('products:*');
    await invalidate('product:*');
  } catch (err) {
    console.warn(`Cache invalidation skipped (${err?.message || err})`);
  } finally {
    if (closeRedis) {
      try {
        await closeRedis();
      } catch { /* ignore cache close failures */ }
    }
  }
}

async function assertSlugAvailable(slug, excludeId = null) {
  const filter = { slug };
  if (excludeId) filter._id = { $ne: excludeId };
  const owner = await Category.findOne(filter).select('_id name level slug');
  if (owner) {
    throw new Error(`Slug "${slug}" is already used by ${owner.name} (level ${owner.level})`);
  }
}

async function upsertTop(config, existing) {
  const structural = topData(config);
  if (!existing) {
    await assertSlugAvailable(config.slug);
    return Category.create(fullTopData(config));
  }

  if (existing.slug !== config.slug) {
    await assertSlugAvailable(config.slug, existing._id);
    structural.previousSlugs = uniqueStrings([...(existing.previousSlugs || []), existing.slug]);
  }
  if (config.seedKey === WINTER_SEED || config.seedKey === 'cat:shirts') {
    Object.assign(structural, {
      isActive: true,
      previousSlugs: uniqueStrings([
        ...(structural.previousSlugs || existing.previousSlugs || []),
        ...(config.previousSlugs || []),
      ]),
      sizeMode: config.sizeMode || 'letter',
      sizes: uniqueStrings(config.sizes || []),
      tryOnSlot: config.tryOnSlot || 'none',
      tryOnLayer: Number(config.tryOnLayer) || 1,
      seoTitle: config.seoTitle || '',
      seoDescription: config.seoDescription || '',
      h1: config.h1 || '',
      intro: config.intro || '',
    });
  }
  await Category.updateOne({ _id: existing._id }, { $set: structural });
  return Category.findById(existing._id);
}

async function findNodeDoc(node) {
  const bySeed = node.seedKey ? await Category.findOne({ seedKey: node.seedKey }) : null;
  const bySlug = await Category.findOne({ slug: node.slug });
  if (bySeed && bySlug && String(bySeed._id) !== String(bySlug._id)) {
    throw new Error(`Both seedKey "${node.seedKey}" and slug "${node.slug}" belong to different categories`);
  }
  return bySeed || bySlug;
}

async function upsertNode(node, parentDoc, level, navGroup) {
  const existing = await findNodeDoc(node);
  if (!existing) {
    return Category.create(fullNodeData(node, parentDoc, level, navGroup));
  }
  const data = {
    seedKey: node.seedKey,
    name: node.name,
    slug: node.slug,
    value: node.value,
    parent: parentDoc._id,
    level,
    navGroup,
    showInNav: false,
    order: Number(node.order) || 0,
    isSystem: true,
  };
  if (existing.slug !== node.slug) {
    data.previousSlugs = uniqueStrings([...(existing.previousSlugs || []), existing.slug]);
  }
  for (const field of ['tryOnSlot', 'tryOnLayer', 'tryOnSecondarySlot', 'tryOnAssetUrl', 'tryOnBottomAssetUrl']) {
    if (node[field] !== undefined) data[field] = node[field];
  }
  await Category.updateOne({ _id: existing._id }, { $set: data });
  return Category.findById(existing._id);
}

async function upsertChildren(nodes, parentDoc, level, navGroup) {
  for (const node of nodes || []) {
    const doc = await upsertNode(node, parentDoc, level, navGroup);
    await upsertChildren(node.children || [], doc, level + 1, navGroup);
  }
}

async function collectStale(topDocs) {
  const all = await Category.find({}).lean();
  const byId = new Map(all.map((doc) => [String(doc._id), doc]));
  const childrenByParent = new Map();
  for (const doc of all) {
    if (!doc.parent) continue;
    const key = String(doc.parent);
    if (!childrenByParent.has(key)) childrenByParent.set(key, []);
    childrenByParent.get(key).push(doc);
  }
  const stale = new Map();
  const seen = new Set();
  const walk = (doc) => {
    for (const child of childrenByParent.get(String(doc._id)) || []) {
      if (seen.has(String(child._id))) continue;
      seen.add(String(child._id));
      if (child.isSystem && !DESIRED_SEEDS.has(child.seedKey)) stale.set(String(child._id), child);
      walk(child);
    }
  };
  for (const top of topDocs) walk(top);
  return { all, byId, childrenByParent, stale };
}

function liveTaxonomy(docs, staleIds) {
  const active = docs.filter((doc) => !staleIds.has(String(doc._id)));
  const tops = active.filter((doc) => doc.level === 0);
  const topByValue = new Map(tops.map((top) => [normalizeKey(top.value), top]));
  const childrenByTop = new Map();
  const grandchildrenByChild = new Map();
  for (const doc of active) {
    if (doc.level === 1 && doc.parent) {
      const key = String(doc.parent);
      if (!childrenByTop.has(key)) childrenByTop.set(key, new Map());
      childrenByTop.get(key).set(normalizeKey(doc.value), doc);
    } else if (doc.level === 2 && doc.parent) {
      const key = String(doc.parent);
      if (!grandchildrenByChild.has(key)) grandchildrenByChild.set(key, new Map());
      grandchildrenByChild.get(key).set(normalizeKey(doc.value), doc);
    }
  }
  return {
    tops,
    findTop(value) {
      return topByValue.get(normalizeKey(value)) || null;
    },
    findChild(top, value) {
      const map = childrenByTop.get(String(top._id));
      return map ? map.get(normalizeKey(value)) || null : null;
    },
    findGrandchild(child, value) {
      const map = grandchildrenByChild.get(String(child._id));
      return map ? map.get(normalizeKey(value)) || null : null;
    },
  };
}

function winterClassificationFor(name, taxonomy) {
  const top = taxonomy.findTop('Winter Wear');
  if (!top) return { category: '', subcategory: '', subSubcategory: '' };
  const guess = classifyWinterProduct(name);
  const child = guess.subcategory ? taxonomy.findChild(top, guess.subcategory) : null;
  const grandchild = child && guess.subSubcategory ? taxonomy.findGrandchild(child, guess.subSubcategory) : null;
  return {
    category: top.value,
    subcategory: child ? child.value : '',
    subSubcategory: grandchild ? grandchild.value : '',
  };
}

function buildProductUpdates(products, taxonomy, { migrateLegacyWinter }) {
  const updates = [];
  const stats = { scanned: products.length, changed: 0, legacyWinter: 0, reclassified: 0, cleared: 0, unknown: [] };
  for (const product of products) {
    const original = {
      category: String(product.category ?? '').trim(),
      subcategory: String(product.subcategory ?? '').trim(),
      subSubcategory: String(product.subSubcategory ?? '').trim(),
    };
    let { category, subcategory, subSubcategory } = original;
    let top = null;
    let note = '';
    const isLegacyWinter =
      migrateLegacyWinter && ['shirts', 'hoodies'].includes(normalizeKey(category));

    if (isLegacyWinter) {
      const classified = winterClassificationFor(product.name, taxonomy);
      if (!classified.category) {
        stats.unknown.push(`${product._id} ${product.name} (Winter Wear top missing)`);
        continue;
      }
      category = classified.category;
      subcategory = classified.subcategory;
      subSubcategory = classified.subSubcategory;
      top = taxonomy.findTop(category);
      note = 'legacy winter';
      stats.legacyWinter += 1;
    } else {
      top = taxonomy.findTop(category);
      if (!top) {
        stats.unknown.push(`${product._id} ${product.name} (${original.category || 'blank'})`);
        continue;
      }
      category = top.value;
      const child = taxonomy.findChild(top, subcategory);
      if (child) {
        subcategory = child.value;
        const grandchild = taxonomy.findGrandchild(child, subSubcategory);
        if (grandchild) {
          subSubcategory = grandchild.value;
        } else if (subSubcategory) {
          subSubcategory = '';
        }
      } else if (normalizeKey(top.seedKey) === WINTER_SEED || normalizeKey(top.value) === 'winter wear') {
        const classified = winterClassificationFor(product.name, taxonomy);
        subcategory = classified.subcategory;
        subSubcategory = classified.subSubcategory;
      } else {
        subcategory = '';
        subSubcategory = '';
      }
    }

    if (
      category === original.category &&
      subcategory === original.subcategory &&
      subSubcategory === original.subSubcategory
    ) {
      continue;
    }
    if (isLegacyWinter) {
      // counted above
    } else if (original.subcategory && !subcategory) {
      stats.cleared += 1;
    } else {
      stats.reclassified += 1;
    }
    updates.push({
      id: product._id,
      name: product.name,
      from: original,
      to: { category, subcategory, subSubcategory },
      note,
    });
  }
  stats.changed = updates.length;
  return { updates, stats };
}

async function previewStale() {
  const tops = await Category.find({ level: 0 }).lean();
  const desiredSlugs = new Set(DEFAULT_CATEGORIES.map((category) => category.slug));
  const affected = tops.filter(
    (top) =>
      AFFECTED_TOP_SEEDS.includes(top.seedKey) ||
      desiredSlugs.has(top.slug) ||
      top.seedKey === 'cat:hoodies' ||
      top.slug === 'hoodies'
  );
  const { stale } = await collectStale(affected);
  const preview = new Map();
  for (const [id, doc] of stale) {
    if (DESIRED_CHILD_SLUGS.has(doc.slug)) continue;
    preview.set(id, doc);
  }
  return preview;
}

async function main() {
  if (!process.env.MONGO_URI) throw new Error('MONGO_URI is required');
  await mongoose.connect(process.env.MONGO_URI);
  try {
    const migrations = mongoose.connection.collection('migrations');
    const marker = await migrations.findOne({ _id: MIGRATION_ID });
    if (marker?.status === 'applied') {
      console.log(
        `Migration ${MIGRATION_ID} already applied at ${marker.appliedAt?.toISOString?.() || marker.appliedAt}`
      );
      return;
    }
    const wasInProgress = Boolean(marker);

    const legacyTop = await Category.findOne({
      level: 0,
      $or: [{ seedKey: 'cat:hoodies' }, { slug: 'hoodies' }, { value: 'Shirts' }],
    });
    const existingWinter = await Category.findOne({
      level: 0,
      ...(legacyTop ? { _id: { $ne: legacyTop._id } } : {}),
      $or: [{ seedKey: WINTER_SEED }, { slug: 'winter-wear' }, { value: 'Winter Wear' }],
    });
    if (legacyTop && existingWinter) {
      throw new Error(
        `Both legacy Hoodies (${legacyTop._id}) and Winter Wear (${existingWinter._id}) top categories exist; resolve the duplicate first`
      );
    }

    console.log(
      legacyTop
        ? `Legacy winter top: ${legacyTop.name} (${legacyTop.slug})`
        : existingWinter
          ? `Winter Wear top already present: ${existingWinter.name} (${existingWinter.slug})`
          : 'No Winter Wear top exists yet; it will be created'
    );

    if (!APPLY) {
      const previewProducts = await Product.find({}).select('_id name category subcategory subSubcategory').lean();
      const previewTops = await Category.find({ level: 0 }).lean();
      const winterTop = legacyTop || existingWinter || previewTops.find((top) => top.seedKey === WINTER_SEED);
      const stale = await previewStale();
      console.log(`Products scanned for review: ${previewProducts.length}`);
      console.log(
        legacyTop
          ? 'Legacy winter products currently stored as category "Shirts" will move to "Winter Wear" and be classified where names match.'
          : 'No legacy Hoodies products need to move to Winter Wear.'
      );
      if (winterTop) console.log(`Winter Wear target: ${winterTop.name} (${winterTop.slug})`);
      console.log(`Stale system categories that would be removed: ${stale.size}`);
      for (const doc of stale.values()) console.log(`- [${doc.seedKey}] ${doc.name} (${doc.slug})`);
      console.log('Dry run only. Re-run with --apply to sync the three-level taxonomy.');
      return;
    }

    await migrations.updateOne(
      { _id: MIGRATION_ID },
      {
        $setOnInsert: { status: 'in_progress', startedAt: new Date() },
      },
      { upsert: true }
    );

    const migrateLegacyWinter = wasInProgress || Boolean(legacyTop);

    const blockingShirts = await Category.findOne({ level: { $gt: 0 }, slug: 'shirts' });
    if (blockingShirts) {
      if (!blockingShirts.isSystem) {
        throw new Error(`Slug "shirts" is already used by ${blockingShirts.name}; resolve it before migrating`);
      }
      const blockingChildren = await Category.find({ parent: blockingShirts._id }).lean();
      if (blockingChildren.some((child) => !child.isSystem)) {
        throw new Error('The old "shirts" subcategory has custom children; move them before migrating');
      }
      if (blockingChildren.length > 0) {
        await Category.deleteMany({ _id: { $in: blockingChildren.map((child) => child._id) } });
      }
      await Category.deleteOne({ _id: blockingShirts._id });
      console.log('Removed legacy system "shirts" subcategory to free the new top-level slug');
    }

    const winterConfig = DEFAULT_CATEGORIES.find((category) => category.seedKey === WINTER_SEED);
    const winterTop = await upsertTop(winterConfig, legacyTop || existingWinter);
    const topDocs = new Map([[WINTER_SEED, winterTop]]);
    for (const config of DEFAULT_CATEGORIES) {
      if (config.seedKey === WINTER_SEED) continue;
      const existing = await Category.findOne({
        $or: [{ seedKey: config.seedKey }, { slug: config.slug }, { value: config.value }],
        level: 0,
      });
      const doc = await upsertTop(config, existing);
      topDocs.set(config.seedKey, doc);
    }

    for (const config of DEFAULT_CATEGORIES) {
      const parent = topDocs.get(config.seedKey);
      await upsertChildren(config.children || [], parent, 1, config.navGroup || 'main');
    }

    const { all, stale } = await collectStale([...topDocs.values()]);
    const staleIds = new Set(stale.keys());
    const taxonomy = liveTaxonomy(all, staleIds);
    const products = await Product.find({}).select('_id name category subcategory subSubcategory').lean();
    const { updates, stats } = buildProductUpdates(products, taxonomy, { migrateLegacyWinter });

    console.log(
      `Products scanned: ${stats.scanned}; legacy winter moved: ${stats.legacyWinter}; reclassified: ${stats.reclassified}; cleared: ${stats.cleared}; updates: ${stats.changed}`
    );
    for (const update of updates) {
      console.log(
        `- ${update.id} ${update.name}: [${update.from.category} / ${update.from.subcategory} / ${update.from.subSubcategory}] -> [${update.to.category} / ${update.to.subcategory} / ${update.to.subSubcategory}]${update.note ? ` (${update.note})` : ''}`
      );
    }
    if (stats.unknown.length > 0) {
      console.log(`Products left unchanged because their category was not recognized: ${stats.unknown.length}`);
      for (const item of stats.unknown) console.log(`! ${item}`);
    }
    for (const update of updates) {
      await Product.updateOne(
        { _id: update.id },
        { $set: { category: update.to.category, subcategory: update.to.subcategory, subSubcategory: update.to.subSubcategory } }
      );
    }

    for (const doc of stale.values()) {
      const children = [...all].filter((item) => item.parent && String(item.parent) === String(doc._id));
      const keptChildren = children.filter((child) => !staleIds.has(String(child._id)));
      if (keptChildren.length > 0) {
        throw new Error(
          `Cannot remove stale category ${doc.name} (${doc.slug}) because custom children still reference it`
        );
      }
      const top = doc.level === 0 ? doc : doc.level === 1 ? all.find((item) => String(item._id) === String(doc.parent)) : null;
      let productFilter;
      if (doc.level === 1) {
        productFilter = { category: String(doc.value ?? '') };
        const parent = all.find((item) => String(item._id) === String(doc.parent));
        if (parent) productFilter.category = parent.value;
        productFilter.subcategory = doc.value;
      } else {
        const parent = all.find((item) => String(item._id) === String(doc.parent));
        const grandTop = parent ? all.find((item) => String(item._id) === String(parent.parent)) : top;
        productFilter = {
          category: grandTop?.value || '',
          subcategory: parent?.value || '',
          subSubcategory: doc.value,
        };
      }
      const productCount = await Product.countDocuments(productFilter);
      if (productCount > 0) {
        throw new Error(
          `Cannot remove stale category ${doc.name} (${doc.slug}) because ${productCount} product(s) still reference it`
        );
      }
    }
    const staleDocs = [...stale.values()].sort((a, b) => b.level - a.level);
    for (const doc of staleDocs) {
      await Category.deleteOne({ _id: doc._id });
      console.log(`Removed stale category [${doc.seedKey}] ${doc.name} (${doc.slug})`);
    }

    const summary = {
      productsScanned: stats.scanned,
      productUpdates: updates.length,
      legacyWinterMoved: stats.legacyWinter,
      removedCategories: staleDocs.length,
      tops: [...topDocs.values()].map((doc) => ({ slug: doc.slug, name: doc.name, order: doc.order })),
    };
    await migrations.updateOne(
      { _id: MIGRATION_ID },
      { $set: { status: 'applied', appliedAt: new Date(), summary } }
    );
    await invalidateCaches();
    console.log(
      `Taxonomy hierarchy synced. Updated ${updates.length} product(s) and removed ${staleDocs.length} stale categor${staleDocs.length === 1 ? 'y' : 'ies'}.`
    );
  } finally {
    await mongoose.disconnect();
  }
}

main().catch((err) => {
  console.error(err?.message || err);
  process.exitCode = 1;
});
