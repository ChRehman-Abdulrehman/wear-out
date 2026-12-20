export const SIZE_LABELS = ['S', 'M', 'L', 'XL'];
export const MIN_NUMERIC_SIZE = 10;
export const MAX_NUMERIC_SIZE = 60;
export const SIZE_NUMBERS = Array.from(
  { length: MAX_NUMERIC_SIZE - MIN_NUMERIC_SIZE + 1 },
  (_, index) => String(MIN_NUMERIC_SIZE + index)
);

export const MAX_COLOR_VARIANTS = 10;
export const MAX_IMAGES_PER_COLOR = 10;
export const MAX_GALLERY_IMAGES = 20;
export const MAX_TOTAL_IMAGES = 60;

const COLOR_PRESETS = {
  black: '#000000',
  jet: '#111111',
  white: '#ffffff',
  'off white': '#f5f0e6',
  cream: '#f5f0e1',
  ivory: '#fffff0',
  yellow: '#facc15',
  mustard: '#d4a017',
  gold: '#d4af37',
  orange: '#f97316',
  rust: '#b45309',
  red: '#ef4444',
  maroon: '#7f1d1d',
  burgundy: '#800020',
  pink: '#ec4899',
  rose: '#f43f5e',
  purple: '#7c3aed',
  violet: '#8b5cf6',
  lilac: '#c4b5fd',
  blue: '#2563eb',
  'sky blue': '#0ea5e9',
  sky: '#0ea5e9',
  navy: '#1e3a8a',
  teal: '#0d9488',
  turquoise: '#14b8a6',
  green: '#16a34a',
  olive: '#556b2f',
  lime: '#84cc16',
  mint: '#86efac',
  grey: '#6b7280',
  gray: '#6b7280',
  silver: '#c0c0c0',
  charcoal: '#374151',
  brown: '#78350f',
  chocolate: '#5c3317',
  tan: '#d2b48c',
  beige: '#d6c7a1',
  khaki: '#c3b091',
  camel: '#c19a6b',
  peach: '#f5b895',
  lavender: '#b57edc',
  transparent: '#ffffff',
};

const COLOR_ALIASES = {
  offwhite: 'off white',
  gray: 'grey',
  'light grey': 'grey',
  'light gray': 'grey',
  'dark grey': 'charcoal',
  'dark gray': 'charcoal',
  bottle: 'green',
  'bottle green': 'green',
  'skyblue': 'sky blue',
  'navy blue': 'navy',
  'sea green': 'green',
  'babypink': 'pink',
  'baby pink': 'pink',
  cream: 'cream',
};

function normalizeColorKey(name) {
  return String(name || '').trim().toLowerCase().replace(/[_-]+/g, ' ').replace(/\s+/g, ' ');
}

export function isValidHexColor(hex) {
  return /^#[0-9a-f]{6}$/i.test(String(hex || '').trim());
}

export function getPresetColorHex(name) {
  const key = normalizeColorKey(name);
  if (!key) return '';
  if (COLOR_PRESETS[key]) return COLOR_PRESETS[key];
  if (COLOR_ALIASES[key] && COLOR_PRESETS[COLOR_ALIASES[key]]) return COLOR_PRESETS[COLOR_ALIASES[key]];
  return '';
}

export function getColorHex(name, hex) {
  if (isValidHexColor(hex)) return String(hex).trim().toLowerCase();
  return getPresetColorHex(name) || '#9ca3af';
}

export function isLightHex(hex) {
  if (!isValidHexColor(hex)) return false;
  const value = String(hex).slice(1);
  const r = parseInt(value.slice(0, 2), 16);
  const g = parseInt(value.slice(2, 4), 16);
  const b = parseInt(value.slice(4, 6), 16);
  return (r * 299 + g * 587 + b * 114) / 1000 > 165;
}

export function getProductColors(product) {
  if (!product || !Array.isArray(product.colors)) return [];
  return product.colors
    .filter((color) => color && typeof color.name === 'string' && color.name.trim())
    .map((color) => ({
      name: color.name.trim(),
      hex: color.hex || '',
      images: Array.isArray(color.images) ? color.images.filter(Boolean) : [],
    }));
}

export function getProductColor(product, name) {
  const key = String(name || '').trim().toLowerCase();
  if (!key) return null;
  return getProductColors(product).find((color) => color.name.toLowerCase() === key) || null;
}

export function getColorImages(product, name) {
  return getProductColor(product, name)?.images || [];
}

export function getExtraGalleryImages(product) {
  if (!product) return [];
  const colors = getProductColors(product);
  const colorImages = new Set(colors.flatMap((color) => color.images));
  let gallery = Array.isArray(product.galleryImages) ? product.galleryImages.filter(Boolean) : [];
  if (gallery.length === 0 && colors.length === 0) {
    gallery = Array.isArray(product.images) ? product.images.filter(Boolean) : [];
  }
  const extras = gallery.filter((image) => !colorImages.has(image));
  if (extras.length > 0) return extras;
  if (colors.length === 0 && product.image) return [product.image];
  return [];
}

export function flattenProductImages(product) {
  if (!product) return [];
  const seen = new Set();
  const images = [];
  const add = (image) => {
    if (typeof image !== 'string' || !image || seen.has(image)) return;
    seen.add(image);
    images.push(image);
  };
  for (const color of getProductColors(product)) {
    for (const image of color.images) add(image);
  }
  if (Array.isArray(product.galleryImages)) {
    for (const image of product.galleryImages) add(image);
  }
  if (Array.isArray(product.images)) {
    for (const image of product.images) add(image);
  }
  if (product.image) add(product.image);
  return images;
}

export function getImagesForColor(product, colorName) {
  const colors = getProductColors(product);
  if (colors.length === 0) return flattenProductImages(product);
  const selected = getProductColor(product, colorName) || colors[0];
  if (selected?.images?.length) return selected.images;
  const extra = getExtraGalleryImages(product);
  return extra.length ? extra : flattenProductImages(product);
}
