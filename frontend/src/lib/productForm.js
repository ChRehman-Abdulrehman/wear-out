import {
  MAX_COLOR_VARIANTS,
  MAX_GALLERY_IMAGES,
  MAX_IMAGES_PER_COLOR,
  MAX_TOTAL_IMAGES,
  SIZE_LABELS,
} from './productVariants';
import { MAX_UPLOAD_BYTES } from './imageCompression';
import {
  CATEGORIES,
  findSubcategory,
  findSubSubcategory,
  findTopCategory,
  getSizePolicy,
} from '../categories';

let colorKeySeed = 0;

export function newColorKey() {
  colorKeySeed += 1;
  return `color-row-${colorKeySeed}`;
}

export function createColorRow(partial = {}) {
  return {
    key: newColorKey(),
    name: '',
    hex: '',
    existingImages: [],
    newFiles: [],
    ...partial,
  };
}

export function defaultCategorySelection(categories = CATEGORIES) {
  const shirts = findTopCategory(categories, 'Shirts');
  const top = shirts || categories[0] || null;
  return {
    category: top?.value || 'Shirts',
    subcategory: top?.children?.length ? top.children[0].value : '',
    subSubcategory: '',
  };
}

export function createEmptyProductForm(categories = CATEGORIES) {
  const selection = defaultCategorySelection(categories);
  const policy = getSizePolicy(selection.category, selection.subcategory, categories, selection.subSubcategory);
  return {
    name: '',
    description: '',
    price: '',
    salePrice: '',
    hasSaleEnd: false,
    saleEndDate: '',
    category: selection.category,
    subcategory: selection.subcategory,
    subSubcategory: selection.subSubcategory,
    sizes: [...policy.defaultSizes],
    inStock: true,
    stock: 0,
    featured: false,
    rating: 0,
    gender: 'Unisex',
    colors: [],
    galleryImages: [],
    galleryNewFiles: [],
    tryOnAssetUrl: '',
    tryOnBottomAssetUrl: '',
  };
}

export function categorySelectionPatch(categories, categoryValue, subcategoryValue = '', subSubcategoryValue = '') {
  const top = findTopCategory(categories, categoryValue);
  if (!top) {
    return { category: categoryValue, subcategory: '', subSubcategory: '', sizes: [...SIZE_LABELS] };
  }
  const child = subcategoryValue ? findSubcategory(top, subcategoryValue) : null;
  const resolvedSub = child ? child.value : '';
  const subSubcategory =
    child && subSubcategoryValue ? findSubSubcategory(child, subSubcategoryValue)?.value || '' : '';
  const policy = getSizePolicy(top, resolvedSub, categories, subSubcategory);
  return {
    category: top.value,
    subcategory: resolvedSub,
    subSubcategory,
    sizes: [...policy.defaultSizes],
  };
}

export function toDateInput(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function todayDateInput(now = new Date()) {
  return toDateInput(now);
}

export function endOfDayISO(dateValue) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dateValue || '').trim());
  if (!match) return '';
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day, 23, 59, 59, 999);
  if (
    Number.isNaN(date.getTime()) ||
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return '';
  }
  return date.toISOString();
}

export function discountSummary(form) {
  const regular = Number(form?.price);
  const rawSale = form?.salePrice;
  const hasSaleInput = rawSale !== '' && rawSale !== null && rawSale !== undefined && Number(rawSale) > 0;
  const sale = Number(rawSale);
  const valid =
    Boolean(hasSaleInput) &&
    Number.isFinite(regular) &&
    Number.isFinite(sale) &&
    regular > 0 &&
    sale > 0 &&
    sale < regular;
  if (!valid) return { active: false, saves: 0, percent: 0, message: '' };
  const saves = Math.round((regular - sale) * 100) / 100;
  const percent = Math.round((saves / regular) * 100);
  return {
    active: true,
    saves,
    percent,
    message: `Customer saves Rs ${saves.toLocaleString('en-PK')} · ${percent}% off`,
  };
}

export function productToForm(product, categories = CATEGORIES) {
  const colors = Array.isArray(product.colors) ? product.colors : [];
  const hasColors = colors.length > 0;
  let galleryImages = [];
  if (hasColors) {
    galleryImages = Array.isArray(product.galleryImages) ? product.galleryImages.filter(Boolean) : [];
  } else if (Array.isArray(product.galleryImages) && product.galleryImages.length > 0) {
    galleryImages = product.galleryImages.filter(Boolean);
  } else if (Array.isArray(product.images) && product.images.length > 0) {
    galleryImages = product.images.filter(Boolean);
  } else if (product.image) {
    galleryImages = [product.image];
  }

  const top = findTopCategory(categories, product.category || '');
  const child = top && product.subcategory ? findSubcategory(top, product.subcategory) : null;
  const grandchild =
    child && product.subSubcategory ? findSubSubcategory(child, product.subSubcategory) : null;
  const policy = getSizePolicy(
    top || product.category || 'Shirts',
    child?.value || '',
    categories,
    grandchild?.value || ''
  );

  return {
    name: product.name || '',
    description: product.description || '',
    price: product.price ?? '',
    salePrice: product.salePrice ? product.salePrice : '',
    hasSaleEnd: Boolean(product.saleEnd),
    saleEndDate: product.saleEnd ? toDateInput(product.saleEnd) : '',
    category: top?.value || product.category || 'Shirts',
    subcategory: child?.value || '',
    subSubcategory: grandchild?.value || '',
    sizes:
      Array.isArray(product.sizes) && product.sizes.length > 0
        ? product.sizes.map(String)
        : [...policy.defaultSizes],
    inStock: product.inStock !== false,
    stock: product.stock || 0,
    featured: Boolean(product.featured),
    rating: product.rating || 0,
    gender: product.gender || 'Unisex',
    colors: colors.map((color) =>
      createColorRow({
        name: color.name || '',
        hex: color.hex || '',
        existingImages: Array.isArray(color.images) ? color.images.filter(Boolean) : [],
      })
    ),
    galleryImages,
    galleryNewFiles: [],
    tryOnAssetUrl: product.tryOnAssetUrl || '',
    tryOnBottomAssetUrl: product.tryOnBottomAssetUrl || '',
  };
}

export function validateProductForm(form, categories = CATEGORIES) {
  if (!form.name?.trim()) return 'Product name is required';
  if (form.price === '' || form.price === null || form.price === undefined) return 'Price is required';
  if (Number(form.price) < 0 || !Number.isFinite(Number(form.price))) return 'Enter a valid price';

  const rawSale = form.salePrice;
  if (rawSale !== '' && rawSale !== null && rawSale !== undefined) {
    const sale = Number(rawSale);
    if (!Number.isFinite(sale) || sale < 0) return 'Enter a valid discounted price';
    if (sale > 0 && sale >= Number(form.price)) {
      return 'Discounted price must be lower than the regular price';
    }
  }
  if (form.hasSaleEnd) {
    if (!endOfDayISO(form.saleEndDate)) return 'Choose a valid last day for the discount';
  }

  const top = findTopCategory(categories, form.category);
  if (!top) return 'Select a valid category';
  const child = form.subcategory ? findSubcategory(top, form.subcategory) : null;
  if (form.subcategory && !child) return `Select a valid ${top.label} subcategory`;
  if (form.subSubcategory) {
    if (!child) return `Select a ${top.label} subcategory before choosing a sub-subcategory`;
    const grandchild = findSubSubcategory(child, form.subSubcategory);
    if (!grandchild) return `Select a valid ${child.label} sub-subcategory`;
  }

  if (!Array.isArray(form.sizes) || form.sizes.length === 0) return 'Select at least one size';
  const policy = getSizePolicy(top, child?.value || '', categories, form.subSubcategory || '');
  const allowed = new Set(policy.allowedSizes);
  const invalid = form.sizes.find((size) => !allowed.has(String(size)));
  if (invalid) return `Size "${invalid}" is not available for ${top.label}. Select a valid ${top.label} size.`;

  if (!Array.isArray(form.colors) || form.colors.length > MAX_COLOR_VARIANTS) {
    return `You can add up to ${MAX_COLOR_VARIANTS} colors`;
  }

  const seenNames = new Set();
  let totalImages = 0;
  for (let index = 0; index < form.colors.length; index += 1) {
    const color = form.colors[index];
    const name = String(color.name || '').trim();
    if (!name) return `Color ${index + 1} needs a name`;
    const key = name.toLowerCase();
    if (seenNames.has(key)) return `Duplicate color "${name}"`;
    seenNames.add(key);
    const count = (color.existingImages?.length || 0) + (color.newFiles?.length || 0);
    if (count > MAX_IMAGES_PER_COLOR) {
      return `Color "${name}" can have at most ${MAX_IMAGES_PER_COLOR} images`;
    }
    for (const file of color.newFiles || []) {
      if (file.size > MAX_UPLOAD_BYTES) return `"${file.name}" is larger than 8 MB`;
    }
    totalImages += count;
  }

  const galleryCount = (form.galleryImages?.length || 0) + (form.galleryNewFiles?.length || 0);
  if (galleryCount > MAX_GALLERY_IMAGES) {
    return `The extra product gallery can have at most ${MAX_GALLERY_IMAGES} images`;
  }
  for (const file of form.galleryNewFiles || []) {
    if (file.size > MAX_UPLOAD_BYTES) return `"${file.name}" is larger than 8 MB`;
  }
  totalImages += galleryCount;
  if (totalImages > MAX_TOTAL_IMAGES) {
    return `A product can have at most ${MAX_TOTAL_IMAGES} images in total`;
  }
  return '';
}

export function buildProductFormData(form, { includeSale = false } = {}) {
  const fd = new FormData();
  fd.append('name', String(form.name || '').trim());
  fd.append('description', form.description || '');
  fd.append('price', form.price);
  fd.append('category', form.category);
  fd.append('subcategory', form.subcategory || '');
  fd.append('subSubcategory', form.subSubcategory || '');
  fd.append('sizes', (form.sizes || []).join(','));
  fd.append('gender', form.gender);
  fd.append('inStock', form.inStock ? 'true' : 'false');
  fd.append('stock', form.stock ?? 0);
  fd.append('tryOnAssetUrl', form.tryOnAssetUrl || '');
  fd.append('tryOnBottomAssetUrl', form.tryOnBottomAssetUrl || '');
  if (includeSale) {
    fd.append('salePrice', form.salePrice === '' || form.salePrice === null || form.salePrice === undefined ? 0 : form.salePrice);
    fd.append('saleStart', '');
    fd.append('saleEnd', form.hasSaleEnd && form.saleEndDate ? endOfDayISO(form.saleEndDate) : '');
    fd.append('featured', form.featured ? 'true' : 'false');
    fd.append('rating', form.rating ?? 0);
  }

  let fileIndex = 0;
  const colors = (form.colors || []).map((color) => {
    const newImageIndexes = [];
    for (const file of color.newFiles || []) {
      fd.append('images', file);
      newImageIndexes.push(fileIndex);
      fileIndex += 1;
    }
    return {
      name: String(color.name || '').trim(),
      hex: color.hex || '',
      images: color.existingImages || [],
      newImageIndexes,
    };
  });
  fd.append('colors', JSON.stringify(colors));

  const newGalleryIndexes = [];
  for (const file of form.galleryNewFiles || []) {
    fd.append('images', file);
    newGalleryIndexes.push(fileIndex);
    fileIndex += 1;
  }
  fd.append('galleryImages', JSON.stringify(form.galleryImages || []));
  fd.append('newGalleryIndexes', JSON.stringify(newGalleryIndexes));
  return fd;
}
