// Single source of truth for product categories across the app.
// `slug`  -> route path (/hoodies, /unstitch, ...)
// `label` -> display name
// `value` -> stored in the DB (must match the backend category enum)
export const CATEGORIES = [
  { slug: 'hoodies', label: 'Hoodies', value: 'Shirts' },
  { slug: 'trousers', label: 'Trousers', value: 'Trousers' },
  { slug: 'caps', label: 'Caps', value: 'Caps' },
  { slug: 'watches', label: 'Watches', value: 'Watches' },
  { slug: 'accessories', label: 'Accessories', value: 'Accessories' },
  { slug: 'shoes', label: 'Shoes', value: 'Shoes' },
  { slug: 'unstitch', label: 'Un Stitch', value: 'Un Stitch' },
  { slug: 'herbals', label: 'Herbals', value: 'Herbals' },
];

export const categoryBySlug = (slug) =>
  CATEGORIES.find((c) => c.slug === slug.replace(/^\/+/, ''));

export const categoryLabel = (value) =>
  CATEGORIES.find((c) => c.value === value)?.label || value;
