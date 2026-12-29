const upload = require('../middleware/upload');
const { uploadToCloudinary } = upload;
const { invalidate } = require('./cache.service');
const {
  legacyAllowedSizes,
  resolveCategory,
  resolveSizePolicyForNodes,
} = require('./category.service');
const { DEFAULT_CATEGORIES } = require('../config/defaultCategories');

// Product photos: keep full portrait aspect, resize + compress at upload
const PRODUCT_UPLOAD = {
  folder: 'wearout/products',
  transformation: [{ width: 1400, height: 1866, crop: 'limit', quality: 'auto:good', fetch_format: 'auto' }],
};

const ALLOWED_CATEGORIES = DEFAULT_CATEGORIES.map((category) => category.value);
const ALLOWED_GENDERS = ['Male', 'Female', 'Unisex'];
const SIZE_LABELS = ['S', 'M', 'L', 'XL'];
const DEFAULT_SIZES = [...SIZE_LABELS];
const MIN_NUMERIC_SIZE = 10;
const MAX_NUMERIC_SIZE = 60;
const MAX_COLOR_VARIANTS = 10;
const MAX_IMAGES_PER_COLOR = 10;
const MAX_GALLERY_IMAGES = 20;
const MAX_TOTAL_IMAGES = 60;
const MAX_IMAGE_URL_LENGTH = 500;

class ProductValidationError extends Error {
  constructor(message, statusCode = 400) {
    super(message);
    this.name = 'ProductValidationError';
    this.statusCode = statusCode;
  }
}

function parseJsonField(value, label) {
  if (typeof value !== 'string') return value;
  const raw = value.trim();
  if (!raw) return [];
  try {
    return JSON.parse(raw);
  } catch {
    throw new ProductValidationError(`${label} contains invalid data`);
  }
}

function uniqueStrings(values) {
  const seen = new Set();
  const out = [];
  for (const value of values) {
    if (!seen.has(value)) {
      seen.add(value);
      out.push(value);
    }
  }
  return out;
}

function isValidImageRef(value) {
  if (typeof value !== 'string') return false;
  const url = value.trim();
  if (!url || url.length > MAX_IMAGE_URL_LENGTH) return false;
  if (url.startsWith('//')) return false;
  return /^(https?:\/\/[^\s]+|\/(?!\/)[^\s]*)$/i.test(url);
}

function parseImageList(raw, label) {
  const value = parseJsonField(raw, label);
  if (value === undefined || value === null) return [];
  if (!Array.isArray(value)) throw new ProductValidationError(`${label} must be a list of image URLs`);
  const images = [];
  for (const item of value) {
    if (typeof item !== 'string') throw new ProductValidationError(`${label} must contain valid image URLs`);
    const url = item.trim();
    if (!isValidImageRef(url)) throw new ProductValidationError(`${label} contains an invalid image URL`);
    images.push(url);
  }
  return uniqueStrings(images);
}

function parseIndexList(raw, label) {
  if (raw === undefined || raw === null) return [];
  const value = typeof raw === 'string' ? parseJsonField(raw, label) : raw;
  if (!Array.isArray(value)) throw new ProductValidationError(`${label} must be a list of image indexes`);
  return value.map((item) => {
    if (!Number.isInteger(item) || item < 0) {
      throw new ProductValidationError(`${label} contains an invalid image reference`);
    }
    return item;
  });
}

function describeAllowedSizes(allowedSizes) {
  const list = [...allowedSizes];
  if (list.length <= 8) return list.join(', ');
  const numbers = list.filter((size) => /^\d+$/.test(size)).map(Number).sort((a, b) => a - b);
  const contiguous = numbers.length === list.length && numbers.every((num, index) => index === 0 || num === numbers[index - 1] + 1);
  if (contiguous && numbers.length > 0) return `a number from ${numbers[0]} to ${numbers[numbers.length - 1]}`;
  return list.slice(0, 8).join(', ') + '…';
}

function normalizeSizes(raw, { existingSizes = [], allowedSizes = null, categoryLabel = '' } = {}) {
  if (raw === undefined || raw === null) return undefined;
  let value = raw;
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!trimmed) return [];
    if (trimmed.startsWith('[')) {
      value = parseJsonField(trimmed, 'Sizes');
    } else {
      value = trimmed.split(',');
    }
  }
  if (!Array.isArray(value)) throw new ProductValidationError('Sizes must be a list');

  const legacy = new Set((existingSizes || []).map((s) => String(s).trim()).filter(Boolean));
  const allowed = Array.isArray(allowedSizes) && allowedSizes.length
    ? new Set(allowedSizes.map((size) => String(size).trim()))
    : null;
  const seen = new Set();
  const sizes = [];
  for (const item of value) {
    const rawSize = String(item ?? '').trim();
    if (!rawSize) continue;
    let size = rawSize;
    if (/^[a-z]+$/i.test(rawSize)) size = rawSize.toUpperCase();
    if (/^\d+$/.test(size)) size = String(Number(size));

    const isAllowedConfigured = allowed
      ? allowed.has(size) || allowed.has(rawSize) || allowed.has(rawSize.toUpperCase())
      : false;
    const isAllowedLegacy = !allowed && (
      SIZE_LABELS.includes(size) ||
      (/^\d+$/.test(size) && Number(size) >= MIN_NUMERIC_SIZE && Number(size) <= MAX_NUMERIC_SIZE)
    );
    const isLegacy = legacy.has(rawSize) || legacy.has(size);
    if (!isAllowedConfigured && !isAllowedLegacy && !isLegacy) {
      if (allowed) {
        throw new ProductValidationError(
          `Size "${rawSize}" is not allowed${categoryLabel ? ` for ${categoryLabel}` : ''}. Choose ${describeAllowedSizes(allowed)}.`
        );
      }
      throw new ProductValidationError(
        `Size "${rawSize}" is not allowed. Choose S, M, L, XL or a number from ${MIN_NUMERIC_SIZE} to ${MAX_NUMERIC_SIZE}.`
      );
    }
    if (!seen.has(size)) {
      seen.add(size);
      sizes.push(size);
    }
  }
  const maxSizes = allowed ? allowed.size + legacy.size : SIZE_LABELS.length + (MAX_NUMERIC_SIZE - MIN_NUMERIC_SIZE + 1);
  if (sizes.length > maxSizes) {
    throw new ProductValidationError('Too many sizes selected');
  }
  return sizes;
}

function normalizeHex(raw) {
  let hex = String(raw ?? '').trim().toLowerCase();
  if (!hex) return '';
  if (/^#[0-9a-f]{3}$/.test(hex)) {
    hex = `#${hex[1]}${hex[1]}${hex[2]}${hex[2]}${hex[3]}${hex[3]}`;
  }
  if (!/^#[0-9a-f]{6}$/.test(hex)) {
    throw new ProductValidationError('Color hex value must look like #000000');
  }
  return hex;
}

function parseColorsManifest(raw) {
  if (raw === undefined || raw === null) return null;
  const value = parseJsonField(raw, 'Colors');
  if (!Array.isArray(value)) throw new ProductValidationError('Colors must be a list');
  if (value.length > MAX_COLOR_VARIANTS) {
    throw new ProductValidationError(`A product can have at most ${MAX_COLOR_VARIANTS} colors`);
  }

  const seenNames = new Set();
  return value.map((entry, index) => {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
      throw new ProductValidationError(`Color ${index + 1} is invalid`);
    }
    const name = String(entry.name ?? '').trim().replace(/\s+/g, ' ');
    if (!name) throw new ProductValidationError(`Color ${index + 1} needs a name`);
    if (name.length > 40) throw new ProductValidationError(`Color "${name.slice(0, 40)}..." is too long (maximum 40 characters)`);
    const key = name.toLowerCase();
    if (seenNames.has(key)) throw new ProductValidationError(`Duplicate color "${name}"`);
    seenNames.add(key);
    return {
      name,
      hex: normalizeHex(entry.hex),
      images: parseImageList(entry.images ?? [], `Color "${name}" images`),
      newImageIndexes: parseIndexList(entry.newImageIndexes, `Color "${name}" images`),
    };
  });
}

function parseBoolean(value, fallback, label) {
  if (value === undefined) return fallback;
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') return value !== 0;
  const normalized = String(value).trim().toLowerCase();
  if (['true', '1', 'yes', 'on'].includes(normalized)) return true;
  if (['false', '0', 'no', 'off', ''].includes(normalized)) return false;
  throw new ProductValidationError(`${label} must be true or false`);
}

function parseNumber(value, label, { min = 0, max = Infinity, allowBlank = false, blankValue = 0 } = {}) {
  if (allowBlank && (value === '' || value === null || value === undefined)) return blankValue;
  if (value === '' || value === null || value === undefined) {
    throw new ProductValidationError(`${label} is required`);
  }
  const num = Number(value);
  if (!Number.isFinite(num)) throw new ProductValidationError(`${label} must be a valid number`);
  if (num < min) throw new ProductValidationError(`${label} must be at least ${min}`);
  if (num > max) throw new ProductValidationError(`${label} must be at most ${max}`);
  return num;
}

function parseOptionalDate(value, label) {
  if (value === '' || value === null || value === undefined) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) throw new ProductValidationError(`${label} must be a valid date`);
  return date;
}

function normalizeOptionalAssetUrl(value, label) {
  if (value === undefined || value === null) return '';
  const url = String(value).trim();
  if (!url) return '';
  if (!isValidImageRef(url)) {
    throw new ProductValidationError(`${label} must be a valid http(s) URL or root-relative path`);
  }
  return url;
}

function collectExistingImageUrls(product) {
  const urls = new Set();
  if (!product) return urls;
  if (product.image) urls.add(String(product.image));
  for (const image of product.images || []) urls.add(String(image));
  for (const image of product.galleryImages || []) urls.add(String(image));
  for (const color of product.colors || []) {
    for (const image of color.images || []) urls.add(String(image));
  }
  return urls;
}

function getFallbackGallery(product) {
  if (!product) return [];
  if (Array.isArray(product.colors) && product.colors.length > 0) {
    return Array.isArray(product.galleryImages) ? [...product.galleryImages] : [];
  }
  if (Array.isArray(product.images) && product.images.length > 0) return [...product.images];
  if (product.image) return [product.image];
  return [];
}

async function uploadProductFiles(files) {
  const urls = new Array(files.length);
  let cursor = 0;

  async function worker() {
    while (cursor < files.length) {
      const index = cursor;
      cursor += 1;
      const result = await uploadToCloudinary(files[index], PRODUCT_UPLOAD);
      if (!result || !result.secure_url) throw new Error('Image upload failed');
      urls[index] = result.secure_url;
    }
  }

  const workers = Array.from({ length: Math.min(4, files.length) }, () => worker());
  try {
    await Promise.all(workers);
  } catch (err) {
    const wrapped = new Error(err?.message || 'Image upload failed');
    wrapped.statusCode = 502;
    throw wrapped;
  }
  return urls;
}

async function prepareProductChanges({
  body = {},
  files = [],
  product = null,
  mode = 'admin',
  uploadFiles = uploadProductFiles,
} = {}) {
  const isUpdate = Boolean(product);
  const isSeller = mode === 'seller';
  const fields = {};
  if (files.length > MAX_TOTAL_IMAGES) {
    throw new ProductValidationError(`A product can have at most ${MAX_TOTAL_IMAGES} images in total`);
  }

  if (body.name !== undefined || !isUpdate) {
    const name = String(body.name ?? '').trim();
    if (!name) throw new ProductValidationError('Product name is required');
    if (name.length > 200) throw new ProductValidationError('Product name must be 200 characters or fewer');
    fields.name = name;
  }
  if (body.description !== undefined) fields.description = String(body.description ?? '').trim();
  if (body.price !== undefined || !isUpdate) {
    if (body.price === undefined || body.price === '') throw new ProductValidationError('Price is required');
    fields.price = parseNumber(body.price, 'Price', { min: 0, max: 100000 });
  }
  const hasTaxonomyInput =
    body.category !== undefined || body.subcategory !== undefined || body.subSubcategory !== undefined;
  let resolvedCategory = null;
  let taxonomyChanged = false;
  if (!isUpdate || hasTaxonomyInput) {
    const rawCategory = body.category !== undefined
      ? String(body.category ?? '').trim()
      : String(product?.category || '').trim();
    if (!rawCategory) throw new ProductValidationError('Please choose a valid category');

    const rawSubcategory = body.subcategory !== undefined ? body.subcategory : product?.subcategory;
    const rawSubSubcategory = body.subSubcategory !== undefined ? body.subSubcategory : product?.subSubcategory;
    resolvedCategory = await resolveCategory({
      category: rawCategory,
      subcategory: rawSubcategory,
      subSubcategory: rawSubSubcategory,
    });
    if (!resolvedCategory) throw new ProductValidationError('Please choose a valid category');

    const {
      top,
      child,
      grandchild,
      children,
      grandchildren,
      subcategoryProvided,
      subSubcategoryProvided,
    } = resolvedCategory;
    const categoryChanged = isUpdate && top.value !== product?.category;
    if ((!isUpdate || categoryChanged) && top.isActive === false) {
      throw new ProductValidationError(`${top.name} is not currently available`);
    }
    if (child) {
      const childChanged = isUpdate && (product?.subcategory || '') !== child.value;
      if ((!isUpdate || categoryChanged || childChanged) && child.isActive === false) {
        throw new ProductValidationError(`${child.name} is not currently available`);
      }
    } else if (subcategoryProvided) {
      if (children.length === 0) {
        throw new ProductValidationError(`"${String(rawSubcategory).trim()}" is not a valid subcategory for ${top.value}`);
      }
      throw new ProductValidationError(`Please choose a valid ${top.value} subcategory`);
    } else if (subSubcategoryProvided) {
      throw new ProductValidationError(`Please choose a ${top.value} subcategory before choosing a sub-subcategory`);
    }

    if (child) {
      if (grandchild) {
        const grandchildChanged = isUpdate && (product?.subSubcategory || '') !== grandchild.value;
        const childChanged = isUpdate && (product?.subcategory || '') !== child.value;
        if ((!isUpdate || categoryChanged || childChanged || grandchildChanged) && grandchild.isActive === false) {
          throw new ProductValidationError(`${grandchild.name} is not currently available`);
        }
      } else if (subSubcategoryProvided) {
        if (grandchildren.length === 0) {
          throw new ProductValidationError(
            `"${String(rawSubSubcategory).trim()}" is not a valid sub-subcategory for ${child.name}`
          );
        }
        throw new ProductValidationError(`Please choose a valid ${child.name} sub-subcategory`);
      }
    }

    const nextSubcategory = child ? child.value : '';
    const nextSubSubcategory = grandchild ? grandchild.value : '';
    taxonomyChanged = isUpdate && (
      top.value !== product?.category ||
      nextSubcategory !== (product?.subcategory || '') ||
      nextSubSubcategory !== (product?.subSubcategory || '')
    );
    fields.category = top.value;
    fields.subcategory = nextSubcategory;
    fields.subSubcategory = nextSubSubcategory;
  }

  if (body.gender !== undefined || !isUpdate) {
    const gender = String(body.gender ?? 'Unisex').trim();
    if (!ALLOWED_GENDERS.includes(gender)) throw new ProductValidationError('Please choose a valid gender');
    fields.gender = gender;
  }

  if (body.sizes !== undefined || !isUpdate || hasTaxonomyInput) {
    if (!resolvedCategory) {
      resolvedCategory = await resolveCategory({
        category: product?.category,
        subcategory: product?.subcategory,
        subSubcategory: product?.subSubcategory,
      });
    }
    let policy;
    if (resolvedCategory) {
      const missingChildLevel = !resolvedCategory.child && resolvedCategory.children.length > 0;
      const missingGrandchildLevel =
        Boolean(resolvedCategory.child) &&
        !resolvedCategory.grandchild &&
        resolvedCategory.grandchildren.length > 0;
      const keepLegacyParentPolicy = Boolean(
        isUpdate && !taxonomyChanged && (missingChildLevel || missingGrandchildLevel)
      );
      policy = keepLegacyParentPolicy
        ? { allowedSizes: legacyAllowedSizes(), defaultSizes: [...DEFAULT_SIZES] }
        : resolveSizePolicyForNodes(resolvedCategory.top, resolvedCategory.child, resolvedCategory.grandchild);
    } else {
      policy = { allowedSizes: legacyAllowedSizes(), defaultSizes: [...DEFAULT_SIZES] };
    }

    let rawSizes = body.sizes;
    if (rawSizes === undefined && !isUpdate) rawSizes = policy.defaultSizes;
    if (rawSizes === undefined && hasTaxonomyInput) rawSizes = product?.sizes || [];
    if (rawSizes !== undefined) {
      const sizes = normalizeSizes(rawSizes, {
        existingSizes: taxonomyChanged ? [] : (product?.sizes || []),
        allowedSizes: policy.allowedSizes,
        categoryLabel:
          resolvedCategory?.grandchild?.name ||
          resolvedCategory?.child?.name ||
          resolvedCategory?.top?.value ||
          '',
      });
      if (!sizes.length) throw new ProductValidationError('Select at least one size');
      fields.sizes = sizes;
    }
  }
  if (body.stock !== undefined || !isUpdate) {
    fields.stock = parseNumber(body.stock === undefined ? 0 : body.stock, 'Stock count', { min: 0, max: 10000000 });
    if (fields.stock > 0) fields.inStock = true;
  }
  if (body.inStock !== undefined || !isUpdate) {
    fields.inStock = parseBoolean(body.inStock, true, 'In stock');
  }

  if (!isSeller) {
    if (body.rating !== undefined || !isUpdate) {
      fields.rating = parseNumber(body.rating === undefined ? 0 : body.rating, 'Rating', { min: 0, max: 5 });
    }
    if (body.featured !== undefined || !isUpdate) {
      fields.featured = parseBoolean(body.featured, false, 'Featured');
    }
    if (body.salePrice !== undefined || !isUpdate) {
      fields.salePrice = parseNumber(body.salePrice, 'Sale price', {
        min: 0,
        max: 100000,
        allowBlank: true,
        blankValue: 0,
      });
    }
    if (body.saleStart !== undefined || !isUpdate) fields.saleStart = parseOptionalDate(body.saleStart, 'Sale start');
    if (body.saleEnd !== undefined || !isUpdate) fields.saleEnd = parseOptionalDate(body.saleEnd, 'Sale end');
    if (body.tryOnAssetUrl !== undefined || !isUpdate) {
      fields.tryOnAssetUrl = normalizeOptionalAssetUrl(body.tryOnAssetUrl, 'Try-on asset URL');
    }
    if (body.tryOnBottomAssetUrl !== undefined || !isUpdate) {
      fields.tryOnBottomAssetUrl = normalizeOptionalAssetUrl(body.tryOnBottomAssetUrl, 'Try-on bottom asset URL');
    }
  }

  const variantMode =
    body.colors !== undefined || body.galleryImages !== undefined || body.newGalleryIndexes !== undefined;

  if (!variantMode) {
    const uploadedUrls = files.length > 0 ? await uploadFiles(files) : [];
    if (!Array.isArray(uploadedUrls) || uploadedUrls.length !== files.length) {
      throw new Error('Image upload failed');
    }
    if (!isUpdate) {
      fields.images = uploadedUrls;
      fields.image = uploadedUrls[0] || '';
      fields.galleryImages = [];
      fields.colors = [];
    } else if (uploadedUrls.length > 0) {
      const mergedImages = uniqueStrings([...(product.images || []), ...uploadedUrls]);
      const mergedGallery = uniqueStrings([...(product.galleryImages || []), ...uploadedUrls]);
      const totalUnique = uniqueStrings([...collectExistingImageUrls(product), ...uploadedUrls]);
      if (mergedGallery.length > MAX_GALLERY_IMAGES) {
        throw new ProductValidationError(`The extra product gallery can have at most ${MAX_GALLERY_IMAGES} images`);
      }
      if (totalUnique.length > MAX_TOTAL_IMAGES) {
        throw new ProductValidationError(`A product can have at most ${MAX_TOTAL_IMAGES} images in total`);
      }
      fields.images = mergedImages;
      fields.galleryImages = mergedGallery;
      fields.image = product.image || fields.images[0] || '';
    }
    return fields;
  }

  const parsedColors = body.colors !== undefined ? parseColorsManifest(body.colors) : null;
  const baseColors = parsedColors !== null
    ? parsedColors
    : (product?.colors || []).map((color) => ({
        name: color.name,
        hex: color.hex || '',
        images: [...(color.images || [])],
        newImageIndexes: [],
      }));

  let galleryExisting;
  if (body.galleryImages !== undefined) {
    galleryExisting = parseImageList(body.galleryImages, 'Product gallery images');
  } else {
    galleryExisting = getFallbackGallery(product);
  }
  const newGalleryIndexes = parseIndexList(body.newGalleryIndexes, 'Product gallery images');

  const allowedExisting = collectExistingImageUrls(product);
  const assertExistingImages = (images, label) => {
    if (!product) return;
    for (const image of images) {
      if (!allowedExisting.has(image)) {
        throw new ProductValidationError(`${label} can only keep images that already belong to this product`);
      }
    }
  };

  const usedIndexes = new Set();
  const registerIndexes = (indexes, label) => {
    for (const index of indexes) {
      if (index >= files.length) throw new ProductValidationError(`${label} references an image that was not uploaded`);
      if (usedIndexes.has(index)) throw new ProductValidationError(`${label} uses the same uploaded image more than once`);
      usedIndexes.add(index);
    }
  };

  const colorCounts = [];
  for (const color of baseColors) {
    assertExistingImages(color.images, `Color "${color.name}"`);
    registerIndexes(color.newImageIndexes, `Color "${color.name}"`);
    const count = uniqueStrings([...color.images, ...color.newImageIndexes.map((i) => `__new_${i}`)]).length;
    if (count > MAX_IMAGES_PER_COLOR) {
      throw new ProductValidationError(`Color "${color.name}" can have at most ${MAX_IMAGES_PER_COLOR} images`);
    }
    colorCounts.push(count);
  }

  assertExistingImages(galleryExisting, 'Product gallery');
  registerIndexes(newGalleryIndexes, 'Product gallery');
  const galleryCount = uniqueStrings([...galleryExisting, ...newGalleryIndexes.map((i) => `__new_${i}`)]).length;
  if (galleryCount > MAX_GALLERY_IMAGES) {
    throw new ProductValidationError(`The extra product gallery can have at most ${MAX_GALLERY_IMAGES} images`);
  }

  if (usedIndexes.size !== files.length) {
    throw new ProductValidationError('Every uploaded image must be assigned to a color or the product gallery');
  }

  const totalCount = colorCounts.reduce((sum, count) => sum + count, 0) + galleryCount;
  if (totalCount > MAX_TOTAL_IMAGES) {
    throw new ProductValidationError(`A product can have at most ${MAX_TOTAL_IMAGES} images in total`);
  }

  const uploadedUrls = files.length > 0 ? await uploadFiles(files) : [];
  if (!Array.isArray(uploadedUrls) || uploadedUrls.length !== files.length) {
    throw new Error('Image upload failed');
  }

  const colors = baseColors.map((color) => ({
    name: color.name,
    hex: color.hex || '',
    images: uniqueStrings([
      ...color.images,
      ...color.newImageIndexes.map((index) => uploadedUrls[index]),
    ]),
  }));
  const galleryImages = uniqueStrings([
    ...galleryExisting,
    ...newGalleryIndexes.map((index) => uploadedUrls[index]),
  ]);
  const flatImages = uniqueStrings([...colors.flatMap((color) => color.images), ...galleryImages]);

  fields.colors = colors;
  fields.galleryImages = galleryImages;
  fields.images = flatImages;
  fields.image = flatImages[0] || '';
  return fields;
}

function productUpload(req, res, next) {
  upload.array('images', MAX_TOTAL_IMAGES)(req, res, (err) => {
    if (!err) return next();
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(413).json({ message: 'Each image must be 8 MB or smaller' });
    }
    if (err.code === 'LIMIT_UNEXPECTED_FILE' || err.code === 'LIMIT_FILE_COUNT') {
      return res.status(400).json({
        message: `Too many images or an unexpected upload field (maximum ${MAX_TOTAL_IMAGES} images)`,
      });
    }
    return res.status(400).json({ message: err.message || 'Image upload failed' });
  });
}

function sendProductError(res, err) {
  if (err instanceof ProductValidationError) {
    return res.status(err.statusCode || 400).json({ message: err.message });
  }
  if (err?.name === 'ValidationError') {
    const first = Object.values(err.errors || {})[0];
    return res.status(400).json({ message: first?.message || 'Invalid product data' });
  }
  if (err?.name === 'CastError') {
    return res.status(400).json({ message: 'Invalid product data' });
  }
  if (Number.isInteger(err?.statusCode) && err.statusCode >= 400 && err.statusCode < 600) {
    return res.status(err.statusCode).json({ message: err.message || 'Request failed' });
  }
  return res.status(500).json({ message: 'Server error' });
}

async function invalidateProductCaches(productId) {
  await Promise.allSettled([
    invalidate('products:list:*'),
    invalidate('products:featured*'),
    invalidate(`product:v2:${productId}`),
  ]);
}

module.exports = {
  ALLOWED_CATEGORIES,
  DEFAULT_SIZES,
  MAX_COLOR_VARIANTS,
  MAX_GALLERY_IMAGES,
  MAX_IMAGES_PER_COLOR,
  MAX_TOTAL_IMAGES,
  MIN_NUMERIC_SIZE,
  MAX_NUMERIC_SIZE,
  SIZE_LABELS,
  ProductValidationError,
  PRODUCT_UPLOAD,
  invalidateProductCaches,
  normalizeSizes,
  prepareProductChanges,
  productUpload,
  sendProductError,
  uploadProductFiles,
};
