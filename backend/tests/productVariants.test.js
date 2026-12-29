const test = require('node:test');
const assert = require('node:assert/strict');
const {
  MAX_COLOR_VARIANTS,
  MAX_GALLERY_IMAGES,
  MAX_IMAGES_PER_COLOR,
  MAX_TOTAL_IMAGES,
  ProductValidationError,
  normalizeSizes,
  prepareProductChanges,
} = require('../services/productService');

function baseBody(overrides = {}) {
  return {
    name: 'Heavyweight Hoodie',
    description: 'Fleece hoodie',
    price: '3500',
    category: 'Shirts',
    subcategory: 'casual-shirts',
    subSubcategory: '',
    sizes: 'S,M,L,XL,XXL',
    gender: 'Unisex',
    stock: '0',
    inStock: 'true',
    ...overrides,
  };
}

function fakeUploader() {
  const calls = [];
  const uploadFiles = async (files) => {
    calls.push(files);
    return files.map((file) => `https://cdn.test/${file.name}.webp`);
  };
  uploadFiles.calls = calls;
  return uploadFiles;
}

async function rejectsWith(fn, pattern) {
  await assert.rejects(fn, (err) => {
    assert.ok(err instanceof ProductValidationError, `expected ProductValidationError, got ${err?.name}`);
    assert.match(err.message, pattern);
    return true;
  });
}

const files = (count) => Array.from({ length: count }, (_, i) => ({ name: `new-${i + 1}` }));

const legacyProduct = () => ({
  _id: 'legacy-1',
  name: 'Legacy Tee',
  description: 'Old product',
  price: 1500,
  category: 'Shirts',
  sizes: ['XS', 'S', 'M', 'Free Size'],
  image: 'https://cdn.test/legacy-1.webp',
  images: ['https://cdn.test/legacy-1.webp', 'https://cdn.test/legacy-2.webp'],
  galleryImages: [],
  colors: [],
});

const variantProduct = () => ({
  _id: 'variant-1',
  name: 'Color Hoodie',
  price: 4000,
  category: 'Shirts',
  sizes: ['S', 'M'],
  image: 'https://cdn.test/black-1.webp',
  images: ['https://cdn.test/black-1.webp', 'https://cdn.test/black-2.webp', 'https://cdn.test/extra-1.webp'],
  galleryImages: ['https://cdn.test/extra-1.webp'],
  colors: [
    {
      name: 'Black',
      hex: '#000000',
      images: ['https://cdn.test/black-1.webp', 'https://cdn.test/black-2.webp'],
    },
  ],
});

test('normalizeSizes accepts letter and numeric sizes and preserves legacy entries', () => {
  assert.deepEqual(normalizeSizes('s, M, 10, 60'), ['S', 'M', '10', '60']);
  assert.deepEqual(normalizeSizes(['XL', '60', '60', ' 10 ']), ['XL', '60', '10']);
  assert.deepEqual(normalizeSizes('XS,S,Free Size', { existingSizes: ['XS', 'Free Size'] }), ['XS', 'S', 'Free Size']);
  assert.deepEqual(normalizeSizes(''), []);
  assert.equal(normalizeSizes(undefined), undefined);
  assert.throws(() => normalizeSizes('S,9'), ProductValidationError);
  assert.throws(() => normalizeSizes('S,61'), ProductValidationError);
  assert.throws(() => normalizeSizes('S,XS'), ProductValidationError);
  assert.throws(() => normalizeSizes('XXL'), ProductValidationError);
});

test('creates a colored product with color photos, gallery photos and flattened compatibility fields', async () => {
  const uploadFiles = fakeUploader();
  const fields = await prepareProductChanges({
    body: baseBody({
      salePrice: '',
      saleStart: '',
      saleEnd: '',
      featured: 'true',
      rating: '4.5',
      colors: JSON.stringify([
        { name: ' Black ', hex: '#000', images: ['https://cdn.test/old-black.webp'], newImageIndexes: [0, 1] },
        { name: 'Yellow', hex: '#facc15', images: [], newImageIndexes: [2] },
      ]),
      galleryImages: JSON.stringify(['https://cdn.test/old-gallery.webp']),
      newGalleryIndexes: JSON.stringify([3]),
    }),
    files: files(4),
    uploadFiles,
  });

  assert.equal(uploadFiles.calls.length, 1);
  assert.deepEqual(fields.sizes, ['S', 'M', 'L', 'XL', 'XXL']);
  assert.equal(fields.category, 'Shirts');
  assert.equal(fields.subcategory, 'casual-shirts');
  assert.equal(fields.subSubcategory, '');
  assert.equal(fields.price, 3500);
  assert.equal(fields.stock, 0);
  assert.equal(fields.inStock, true);
  assert.equal(fields.featured, true);
  assert.equal(fields.rating, 4.5);
  assert.equal(fields.salePrice, 0);
  assert.equal(fields.saleStart, null);
  assert.equal(fields.saleEnd, null);
  assert.deepEqual(fields.colors, [
    {
      name: 'Black',
      hex: '#000000',
      images: ['https://cdn.test/old-black.webp', 'https://cdn.test/new-1.webp', 'https://cdn.test/new-2.webp'],
    },
    {
      name: 'Yellow',
      hex: '#facc15',
      images: ['https://cdn.test/new-3.webp'],
    },
  ]);
  assert.deepEqual(fields.galleryImages, ['https://cdn.test/old-gallery.webp', 'https://cdn.test/new-4.webp']);
  assert.deepEqual(fields.images, [
    'https://cdn.test/old-black.webp',
    'https://cdn.test/new-1.webp',
    'https://cdn.test/new-2.webp',
    'https://cdn.test/new-3.webp',
    'https://cdn.test/old-gallery.webp',
    'https://cdn.test/new-4.webp',
  ]);
  assert.equal(fields.image, 'https://cdn.test/old-black.webp');
});

test('supports an empty variant manifest with gallery-only photos', async () => {
  const fields = await prepareProductChanges({
    body: baseBody({
      colors: '[]',
      galleryImages: JSON.stringify(['https://cdn.test/existing.webp']),
      newGalleryIndexes: '[0]',
    }),
    files: files(1),
    uploadFiles: fakeUploader(),
  });
  assert.deepEqual(fields.colors, []);
  assert.deepEqual(fields.galleryImages, ['https://cdn.test/existing.webp', 'https://cdn.test/new-1.webp']);
  assert.deepEqual(fields.images, fields.galleryImages);
  assert.equal(fields.image, 'https://cdn.test/existing.webp');
});

test('updates an existing color product, keeps old images and appends new ones', async () => {
  const fields = await prepareProductChanges({
    body: baseBody({
      colors: JSON.stringify([
        {
          name: 'black',
          hex: '#111111',
          images: ['https://cdn.test/black-1.webp', 'https://cdn.test/black-2.webp'],
          newImageIndexes: [0],
        },
        { name: 'White', hex: '#ffffff', images: [], newImageIndexes: [1] },
      ]),
      galleryImages: JSON.stringify(['https://cdn.test/extra-1.webp']),
      newGalleryIndexes: '[]',
    }),
    files: files(2),
    product: variantProduct(),
    uploadFiles: fakeUploader(),
  });

  assert.deepEqual(fields.colors, [
    {
      name: 'black',
      hex: '#111111',
      images: ['https://cdn.test/black-1.webp', 'https://cdn.test/black-2.webp', 'https://cdn.test/new-1.webp'],
    },
    { name: 'White', hex: '#ffffff', images: ['https://cdn.test/new-2.webp'] },
  ]);
  assert.deepEqual(fields.galleryImages, ['https://cdn.test/extra-1.webp']);
  assert.equal(fields.images.length, 5);
  assert.equal(fields.image, 'https://cdn.test/black-1.webp');
});

test('updates existing colors while adding gallery files when only gallery changes', async () => {
  const fields = await prepareProductChanges({
    body: baseBody({
      galleryImages: JSON.stringify(['https://cdn.test/extra-1.webp']),
      newGalleryIndexes: '[0]',
    }),
    files: files(1),
    product: variantProduct(),
    uploadFiles: fakeUploader(),
  });

  assert.deepEqual(fields.colors, [
    {
      name: 'Black',
      hex: '#000000',
      images: ['https://cdn.test/black-1.webp', 'https://cdn.test/black-2.webp'],
    },
  ]);
  assert.deepEqual(fields.galleryImages, ['https://cdn.test/extra-1.webp', 'https://cdn.test/new-1.webp']);
  assert.equal(fields.images.length, 4);
});

test('rejects images that do not already belong to the product on update', async () => {
  await rejectsWith(
    () =>
      prepareProductChanges({
        body: baseBody({
          colors: JSON.stringify([
            { name: 'Black', hex: '#000000', images: ['https://cdn.test/someone-elses.webp'], newImageIndexes: [] },
          ]),
          galleryImages: '[]',
          newGalleryIndexes: '[]',
        }),
        product: variantProduct(),
        uploadFiles: fakeUploader(),
      }),
    /can only keep images that already belong/
  );

  await rejectsWith(
    () =>
      prepareProductChanges({
        body: baseBody({
          colors: '[]',
          galleryImages: JSON.stringify(['https://cdn.test/not-owned-gallery.webp']),
          newGalleryIndexes: '[]',
        }),
        product: variantProduct(),
        uploadFiles: fakeUploader(),
      }),
    /Product gallery can only keep images that already belong/
  );
});

test('every uploaded file must be assigned exactly once across colors and gallery', async () => {
  await rejectsWith(
    () =>
      prepareProductChanges({
        body: baseBody({
          colors: JSON.stringify([{ name: 'Black', hex: '#000000', images: [], newImageIndexes: [0] }]),
          galleryImages: '[]',
          newGalleryIndexes: '[]',
        }),
        files: files(2),
        uploadFiles: fakeUploader(),
      }),
    /Every uploaded image must be assigned/
  );

  await rejectsWith(
    () =>
      prepareProductChanges({
        body: baseBody({
          colors: JSON.stringify([{ name: 'Black', hex: '#000000', images: [], newImageIndexes: [0] }]),
          galleryImages: '[]',
          newGalleryIndexes: '[0]',
        }),
        files: files(1),
        uploadFiles: fakeUploader(),
      }),
    /uses the same uploaded image more than once/
  );

  await rejectsWith(
    () =>
      prepareProductChanges({
        body: baseBody({
          colors: JSON.stringify([{ name: 'Black', hex: '#000000', images: [], newImageIndexes: [5] }]),
          galleryImages: '[]',
          newGalleryIndexes: '[]',
        }),
        files: files(1),
        uploadFiles: fakeUploader(),
      }),
    /was not uploaded/
  );

  await rejectsWith(
    () =>
      prepareProductChanges({
        body: baseBody({
          colors: JSON.stringify([{ name: 'Black', hex: '#000000', images: [], newImageIndexes: [-1] }]),
          galleryImages: '[]',
          newGalleryIndexes: '[]',
        }),
        files: files(1),
        uploadFiles: fakeUploader(),
      }),
    /invalid image reference/
  );
});

test('enforces color, per-color image, gallery and total image limits', async () => {
  const tooManyColors = Array.from({ length: MAX_COLOR_VARIANTS + 1 }, (_, i) => ({
    name: `Color ${i + 1}`,
    hex: '#111111',
    images: [],
    newImageIndexes: [],
  }));
  await rejectsWith(
    () =>
      prepareProductChanges({
        body: baseBody({ colors: JSON.stringify(tooManyColors), galleryImages: '[]', newGalleryIndexes: '[]' }),
        uploadFiles: fakeUploader(),
      }),
    /at most 10 colors/
  );

  const tenImages = Array.from({ length: MAX_IMAGES_PER_COLOR }, (_, i) => `https://cdn.test/c-${i}.webp`);
  await rejectsWith(
    () =>
      prepareProductChanges({
        body: baseBody({
          colors: JSON.stringify([
            { name: 'Black', hex: '#000000', images: tenImages, newImageIndexes: [0] },
          ]),
          galleryImages: '[]',
          newGalleryIndexes: '[]',
        }),
        files: files(1),
        uploadFiles: fakeUploader(),
      }),
    /can have at most 10 images/
  );

  const twentyGallery = Array.from({ length: MAX_GALLERY_IMAGES }, (_, i) => `https://cdn.test/g-${i}.webp`);
  await rejectsWith(
    () =>
      prepareProductChanges({
        body: baseBody({
          colors: '[]',
          galleryImages: JSON.stringify(twentyGallery),
          newGalleryIndexes: '[0]',
        }),
        files: files(1),
        uploadFiles: fakeUploader(),
      }),
    /gallery can have at most 20 images/
  );

  const sixColors = Array.from({ length: 6 }, (_, colorIndex) => ({
    name: `Color ${colorIndex + 1}`,
    hex: '#000000',
    images: Array.from({ length: 10 }, (_, imageIndex) => `https://cdn.test/t-${colorIndex}-${imageIndex}.webp`),
    newImageIndexes: [],
  }));
  assert.equal(sixColors.length * 10, MAX_TOTAL_IMAGES);
  await rejectsWith(
    () =>
      prepareProductChanges({
        body: baseBody({
          colors: JSON.stringify(sixColors),
          galleryImages: JSON.stringify(['https://cdn.test/extra.webp']),
          newGalleryIndexes: '[]',
        }),
        uploadFiles: fakeUploader(),
      }),
    /at most 60 images in total/
  );
});

test('validates color names, hex values and JSON fields before uploading files', async () => {
  const uploadFiles = fakeUploader();

  await rejectsWith(
    () =>
      prepareProductChanges({
        body: baseBody({ colors: '{not-json', galleryImages: '[]', newGalleryIndexes: '[]' }),
        uploadFiles,
      }),
    /Colors contains invalid data/
  );
  await rejectsWith(
    () =>
      prepareProductChanges({
        body: baseBody({
          colors: JSON.stringify([
            { name: 'Black', hex: '#000000', images: [] },
            { name: ' black ', hex: '#000000', images: [] },
          ]),
          galleryImages: '[]',
          newGalleryIndexes: '[]',
        }),
        uploadFiles,
      }),
    /Duplicate color "black"/
  );
  await rejectsWith(
    () =>
      prepareProductChanges({
        body: baseBody({
          colors: JSON.stringify([{ name: 'Black', hex: 'black', images: [] }]),
          galleryImages: '[]',
          newGalleryIndexes: '[]',
        }),
        uploadFiles,
      }),
    /hex value/
  );
  await rejectsWith(
    () =>
      prepareProductChanges({
        body: baseBody({
          colors: JSON.stringify([{ name: '   ', hex: '#000000', images: [] }]),
          galleryImages: '[]',
          newGalleryIndexes: '[]',
        }),
        uploadFiles,
      }),
    /needs a name/
  );
  await rejectsWith(
    () =>
      prepareProductChanges({
        body: baseBody({
          colors: JSON.stringify([{ name: 'Black', hex: '#000000', images: ['javascript:alert(1)'] }]),
          galleryImages: '[]',
          newGalleryIndexes: '[]',
        }),
        uploadFiles,
      }),
    /invalid image URL/
  );

  assert.equal(uploadFiles.calls.length, 0);
});

test('legacy flat uploads still create and update products', async () => {
  const created = await prepareProductChanges({
    body: baseBody({ name: 'Plain Tee' }),
    files: files(2),
    uploadFiles: fakeUploader(),
  });
  assert.deepEqual(created.colors, []);
  assert.deepEqual(created.galleryImages, []);
  assert.deepEqual(created.images, ['https://cdn.test/new-1.webp', 'https://cdn.test/new-2.webp']);
  assert.equal(created.image, 'https://cdn.test/new-1.webp');

  const updated = await prepareProductChanges({
    body: { sizes: 'XS,S,M,Free Size,10' },
    files: files(1),
    product: legacyProduct(),
    uploadFiles: fakeUploader(),
  });
  assert.deepEqual(updated.sizes, ['XS', 'S', 'M', 'Free Size', '10']);
  assert.deepEqual(updated.images, [
    'https://cdn.test/legacy-1.webp',
    'https://cdn.test/legacy-2.webp',
    'https://cdn.test/new-1.webp',
  ]);
  assert.deepEqual(updated.galleryImages, ['https://cdn.test/new-1.webp']);
  assert.equal(updated.image, 'https://cdn.test/legacy-1.webp');

  const noFiles = await prepareProductChanges({
    body: {},
    product: legacyProduct(),
    uploadFiles: fakeUploader(),
  });
  assert.deepEqual(noFiles, {});
});

test('legacy flat upload updates respect gallery and total image limits', async () => {
  const atLimit = {
    ...legacyProduct(),
    images: Array.from({ length: MAX_TOTAL_IMAGES }, (_, i) => `https://cdn.test/max-${i}.webp`),
    image: 'https://cdn.test/max-0.webp',
  };
  await rejectsWith(
    () =>
      prepareProductChanges({
        body: {},
        files: files(1),
        product: atLimit,
        uploadFiles: fakeUploader(),
      }),
    /at most 60 images in total/
  );

  const galleryAtLimit = {
    ...legacyProduct(),
    galleryImages: Array.from({ length: MAX_GALLERY_IMAGES }, (_, i) => `https://cdn.test/gal-${i}.webp`),
  };
  await rejectsWith(
    () =>
      prepareProductChanges({
        body: {},
        files: files(1),
        product: galleryAtLimit,
        uploadFiles: fakeUploader(),
      }),
    /gallery can have at most 20 images/
  );
});

test('seller mode ignores admin-only fields and required values are validated', async () => {
  const fields = await prepareProductChanges({
    body: baseBody({
      rating: '5',
      featured: 'true',
      salePrice: '999',
      saleStart: '2026-01-01',
      saleEnd: '2026-01-10',
    }),
    mode: 'seller',
    uploadFiles: fakeUploader(),
  });
  assert.equal(Object.hasOwn(fields, 'rating'), false);
  assert.equal(Object.hasOwn(fields, 'featured'), false);
  assert.equal(Object.hasOwn(fields, 'salePrice'), false);
  assert.equal(Object.hasOwn(fields, 'saleStart'), false);
  assert.equal(Object.hasOwn(fields, 'saleEnd'), false);

  const ignoredOnUpdate = await prepareProductChanges({
    body: { rating: '5', featured: 'true', salePrice: '100', saleStart: '2026-01-01' },
    product: { ...legacyProduct(), shopkeeper: 'shop-1' },
    mode: 'seller',
    uploadFiles: fakeUploader(),
  });
  assert.deepEqual(ignoredOnUpdate, {});

  await rejectsWith(
    () => prepareProductChanges({ body: baseBody({ price: '' }), uploadFiles: fakeUploader() }),
    /Price is required/
  );
  await rejectsWith(
    () =>
      prepareProductChanges({
        body: { name: 'No Price', category: 'Shirts' },
        uploadFiles: fakeUploader(),
      }),
    /Price is required/
  );
  await rejectsWith(
    () => prepareProductChanges({ body: baseBody({ stock: '' }), uploadFiles: fakeUploader() }),
    /Stock count is required/
  );
  await rejectsWith(
    () => prepareProductChanges({ body: baseBody({ category: 'Invalid' }), uploadFiles: fakeUploader() }),
    /valid category/
  );
  await rejectsWith(
    () => prepareProductChanges({ body: baseBody({ sizes: 'S,9' }), uploadFiles: fakeUploader() }),
    /Size "9" is not allowed/
  );
});

test('products can be created directly on a parent category with its size policy', async () => {
  const fields = await prepareProductChanges({
    body: baseBody({
      name: 'Wide Leg Trouser',
      category: 'Trousers',
      subcategory: '',
      sizes: '28,30,32',
    }),
    uploadFiles: fakeUploader(),
  });
  assert.equal(fields.category, 'Trousers');
  assert.equal(fields.subcategory, '');
  assert.deepEqual(fields.sizes, ['28', '30', '32']);

  await rejectsWith(
    () =>
      prepareProductChanges({
        body: baseBody({ category: 'Trousers', subcategory: '', sizes: 'S,M' }),
        uploadFiles: fakeUploader(),
      }),
    /not allowed for Trousers/
  );
  await rejectsWith(
    () =>
      prepareProductChanges({
        body: baseBody({ category: 'Trousers', subcategory: 'not-a-real-child' }),
        uploadFiles: fakeUploader(),
      }),
    /valid Trousers subcategory/
  );
});

test('admin mode accepts sale fields and active sale dates', async () => {
  const fields = await prepareProductChanges({
    body: baseBody({
      salePrice: '2999',
      saleStart: '2026-01-01T10:00:00.000Z',
      saleEnd: '2026-01-10T10:00:00.000Z',
      featured: 'false',
      rating: '0',
    }),
    uploadFiles: fakeUploader(),
  });
  assert.equal(fields.salePrice, 2999);
  assert.equal(fields.saleStart.toISOString(), '2026-01-01T10:00:00.000Z');
  assert.equal(fields.saleEnd.toISOString(), '2026-01-10T10:00:00.000Z');
  assert.equal(fields.featured, false);
  assert.equal(fields.rating, 0);

  await rejectsWith(
    () => prepareProductChanges({ body: baseBody({ saleStart: 'not-a-date' }), uploadFiles: fakeUploader() }),
    /valid date/
  );
});

test('supports three-level products and validates sub-subcategories', async () => {
  const shirt = await prepareProductChanges({
    body: baseBody({
      category: 'Shirts',
      subcategory: 't-shirts',
      subSubcategory: 'crew-neck',
      sizes: 'S,M,L,XXL',
    }),
    uploadFiles: fakeUploader(),
  });
  assert.equal(shirt.category, 'Shirts');
  assert.equal(shirt.subcategory, 't-shirts');
  assert.equal(shirt.subSubcategory, 'crew-neck');
  assert.deepEqual(shirt.sizes, ['S', 'M', 'L', 'XXL']);

  const shirtWithoutStyle = await prepareProductChanges({
    body: baseBody({ category: 'Shirts', subcategory: 't-shirts', subSubcategory: '', sizes: 'S,M' }),
    uploadFiles: fakeUploader(),
  });
  assert.equal(shirtWithoutStyle.subcategory, 't-shirts');
  assert.equal(shirtWithoutStyle.subSubcategory, '');

  const winter = await prepareProductChanges({
    body: baseBody({
      category: 'Winter Wear',
      subcategory: 'jackets',
      subSubcategory: 'puffer-jackets',
      sizes: 'M,L',
    }),
    uploadFiles: fakeUploader(),
  });
  assert.equal(winter.category, 'Winter Wear');
  assert.equal(winter.subcategory, 'jackets');
  assert.equal(winter.subSubcategory, 'puffer-jackets');

  const jeans = await prepareProductChanges({
    body: baseBody({
      category: 'Trousers',
      subcategory: 'jeans',
      subSubcategory: 'slim-fit',
      sizes: '30,32',
    }),
    uploadFiles: fakeUploader(),
  });
  assert.equal(jeans.subcategory, 'jeans');
  assert.equal(jeans.subSubcategory, 'slim-fit');
  assert.deepEqual(jeans.sizes, ['30', '32']);

  await rejectsWith(
    () =>
      prepareProductChanges({
        body: baseBody({ category: 'Shirts', subcategory: 't-shirts', subSubcategory: 'slim-fit' }),
        uploadFiles: fakeUploader(),
      }),
    /valid T-Shirts sub-subcategory/
  );
  await rejectsWith(
    () =>
      prepareProductChanges({
        body: baseBody({ category: 'Shirts', subcategory: 'not-real', subSubcategory: 'crew-neck' }),
        uploadFiles: fakeUploader(),
      }),
    /valid Shirts subcategory/
  );
  await rejectsWith(
    () =>
      prepareProductChanges({
        body: baseBody({ category: 'Shirts', subcategory: 'casual-shirts', subSubcategory: 'crew-neck' }),
        uploadFiles: fakeUploader(),
      }),
    /not a valid sub-subcategory for Casual Shirts/
  );
});
