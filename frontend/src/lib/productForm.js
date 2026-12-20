import {
  MAX_COLOR_VARIANTS,
  MAX_GALLERY_IMAGES,
  MAX_IMAGES_PER_COLOR,
  MAX_TOTAL_IMAGES,
  SIZE_LABELS,
} from './productVariants';
import { MAX_UPLOAD_BYTES } from './imageCompression';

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

export function createEmptyProductForm() {
  return {
    name: '',
    description: '',
    price: '',
    salePrice: '',
    saleStart: '',
    saleEnd: '',
    category: 'Shirts',
    sizes: [...SIZE_LABELS],
    inStock: true,
    stock: 0,
    featured: false,
    rating: 0,
    gender: 'Unisex',
    colors: [],
    galleryImages: [],
    galleryNewFiles: [],
  };
}

export function toDateTimeLocal(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function productToForm(product) {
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

  return {
    name: product.name || '',
    description: product.description || '',
    price: product.price ?? '',
    salePrice: product.salePrice || '',
    saleStart: toDateTimeLocal(product.saleStart),
    saleEnd: toDateTimeLocal(product.saleEnd),
    category: product.category || 'Shirts',
    sizes: Array.isArray(product.sizes) && product.sizes.length > 0 ? product.sizes.map(String) : [...SIZE_LABELS],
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
  };
}

export function validateProductForm(form) {
  if (!form.name?.trim()) return 'Product name is required';
  if (form.price === '' || form.price === null || form.price === undefined) return 'Price is required';
  if (Number(form.price) < 0 || !Number.isFinite(Number(form.price))) return 'Enter a valid price';
  if (!Array.isArray(form.sizes) || form.sizes.length === 0) return 'Select at least one size';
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
  fd.append('sizes', (form.sizes || []).join(','));
  fd.append('gender', form.gender);
  fd.append('inStock', form.inStock ? 'true' : 'false');
  fd.append('stock', form.stock ?? 0);
  if (includeSale) {
    fd.append('salePrice', form.salePrice === '' ? 0 : form.salePrice);
    fd.append('saleStart', form.saleStart || '');
    fd.append('saleEnd', form.saleEnd || '');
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
