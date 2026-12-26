// Built-in category tree mirrors the backend defaults and also acts as the
// offline/SSR fallback. The live tree is fetched from GET /api/categories.
export const LETTER_SIZES = ['S', 'M', 'L', 'XL', 'XXL'];
export const LEGACY_LETTER_SIZES = ['S', 'M', 'L', 'XL'];
export const LEGACY_MIN_NUMERIC_SIZE = 10;
export const LEGACY_MAX_NUMERIC_SIZE = 60;
export const TROUSER_SIZES = Array.from({ length: 23 }, (_, index) => String(20 + index));
export const LEGACY_NUMERIC_SIZES = Array.from(
  { length: LEGACY_MAX_NUMERIC_SIZE - LEGACY_MIN_NUMERIC_SIZE + 1 },
  (_, index) => String(LEGACY_MIN_NUMERIC_SIZE + index)
);

const hoodieChildren = [
  { slug: 'fleece', label: 'Fleece', value: 'fleece', order: 10, sizeMode: 'inherit', sizes: [], tryOnSlot: 'top', tryOnLayer: 2, tryOnSecondarySlot: 'none' },
  { slug: 'puffer', label: 'Puffer', value: 'puffer', order: 20, sizeMode: 'inherit', sizes: [], tryOnSlot: 'top', tryOnLayer: 3, tryOnSecondarySlot: 'none' },
  { slug: 'track-suit', label: 'Track Suit', value: 'track-suit', order: 30, sizeMode: 'inherit', sizes: [], tryOnSlot: 'top', tryOnLayer: 1, tryOnSecondarySlot: 'bottom' },
  { slug: 'shirts', label: 'Shirts', value: 'shirts', order: 40, sizeMode: 'inherit', sizes: [], tryOnSlot: 'top', tryOnLayer: 1, tryOnSecondarySlot: 'none' },
  { slug: 'jackets', label: 'Jackets', value: 'jackets', order: 50, sizeMode: 'inherit', sizes: [], tryOnSlot: 'top', tryOnLayer: 3, tryOnSecondarySlot: 'none' },
  { slug: 'denim-jackets', label: 'Denim Jackets', value: 'denim-jackets', order: 60, sizeMode: 'inherit', sizes: [], tryOnSlot: 'top', tryOnLayer: 3, tryOnSecondarySlot: 'none' },
];

const trouserChildren = [
  { slug: 'jeans', label: 'Jeans', value: 'jeans', order: 10, sizeMode: 'inherit', sizes: [], tryOnSlot: 'bottom', tryOnLayer: 1, tryOnSecondarySlot: 'none' },
  { slug: 'cotton-pants', label: 'Cotton Pants', value: 'cotton-pants', order: 20, sizeMode: 'inherit', sizes: [], tryOnSlot: 'bottom', tryOnLayer: 1, tryOnSecondarySlot: 'none' },
  { slug: 'denim-pants', label: 'Denim Pants', value: 'denim-pants', order: 30, sizeMode: 'inherit', sizes: [], tryOnSlot: 'bottom', tryOnLayer: 1, tryOnSecondarySlot: 'none' },
];

export const CATEGORIES = [
  {
    slug: 'hoodies',
    label: 'Hoodies',
    value: 'Shirts',
    navGroup: 'main',
    showInNav: true,
    order: 10,
    isActive: true,
    sizeMode: 'letter',
    sizes: LETTER_SIZES,
    tryOnSlot: 'top',
    tryOnLayer: 2,
    tryOnSecondarySlot: 'none',
    children: hoodieChildren,
  },
  {
    slug: 'trousers',
    label: 'Trousers',
    value: 'Trousers',
    navGroup: 'main',
    showInNav: true,
    order: 20,
    isActive: true,
    sizeMode: 'numeric',
    sizes: TROUSER_SIZES,
    tryOnSlot: 'bottom',
    tryOnLayer: 1,
    tryOnSecondarySlot: 'none',
    children: trouserChildren,
  },
  { slug: 'shoes', label: 'Shoes', value: 'Shoes', navGroup: 'main', showInNav: true, order: 30, isActive: true, sizeMode: 'legacy', sizes: [], tryOnSlot: 'shoes', tryOnLayer: 1, tryOnSecondarySlot: 'none', children: [] },
  { slug: 'caps', label: 'Caps', value: 'Caps', navGroup: 'accessories', showInNav: false, order: 40, isActive: true, sizeMode: 'legacy', sizes: [], tryOnSlot: 'head', tryOnLayer: 1, tryOnSecondarySlot: 'none', children: [] },
  { slug: 'unstitch', label: 'Un Stitch', value: 'Un Stitch', navGroup: 'main', showInNav: true, order: 50, isActive: true, sizeMode: 'legacy', sizes: [], tryOnSlot: 'none', tryOnLayer: 1, tryOnSecondarySlot: 'none', children: [] },
  { slug: 'watches', label: 'Watches', value: 'Watches', navGroup: 'accessories', showInNav: false, order: 60, isActive: true, sizeMode: 'legacy', sizes: [], tryOnSlot: 'accessory', tryOnLayer: 1, tryOnSecondarySlot: 'none', children: [] },
  { slug: 'accessories', label: 'Accessories', value: 'Accessories', navGroup: 'accessories', showInNav: false, order: 70, isActive: true, sizeMode: 'legacy', sizes: [], tryOnSlot: 'accessory', tryOnLayer: 1, tryOnSecondarySlot: 'none', children: [] },
  { slug: 'herbals', label: 'Herbals', value: 'Herbals', navGroup: 'accessories', showInNav: false, order: 80, isActive: true, sizeMode: 'legacy', sizes: [], tryOnSlot: 'none', tryOnLayer: 1, tryOnSecondarySlot: 'none', children: [] },
];

export function normalizeCategoryNode(raw = {}) {
  const children = Array.isArray(raw.children) ? raw.children.map(normalizeCategoryNode) : [];
  children.sort((a, b) => (a.order || 0) - (b.order || 0) || a.label.localeCompare(b.label));
  return {
    ...raw,
    label: raw.label || raw.name || raw.value || raw.slug,
    value: raw.value ?? raw.slug,
    isActive: raw.isActive !== false,
    children,
  };
}

export function normalizeCategoryTree(tree) {
  if (!Array.isArray(tree)) return CATEGORIES;
  const normalized = tree.map(normalizeCategoryNode);
  return normalized.length > 0 ? normalized : CATEGORIES;
}

export function normalizeCategoryPayload(data) {
  const tree = normalizeCategoryTree(data?.categories);
  const previousSlugs = data?.previousSlugs && typeof data.previousSlugs === 'object' ? data.previousSlugs : {};
  return { categories: tree, previousSlugs };
}

export function flattenCategories(tree = CATEGORIES) {
  const flat = [];
  for (const top of tree) {
    flat.push({ ...top, parent: null, pathSlugs: [top.slug] });
    for (const child of top.children || []) {
      flat.push({ ...child, parent: top, pathSlugs: [top.slug, child.slug] });
    }
  }
  return flat;
}

export function categoryBySlug(slug) {
  const key = String(slug || '').replace(/^\/+|\/+$/g, '');
  for (const top of CATEGORIES) {
    if (top.slug === key) return top;
    const child = (top.children || []).find((item) => item.slug === key);
    if (child) return child;
  }
  return null;
}

export function findTopCategory(categories, valueOrSlug) {
  const key = String(valueOrSlug ?? '').trim().toLowerCase();
  if (!key) return null;
  return (
    (categories || CATEGORIES).find(
      (top) =>
        String(top.value).toLowerCase() === key ||
        top.slug === key ||
        String(top.label).toLowerCase() === key
    ) || null
  );
}

export function findSubcategory(top, valueOrSlug) {
  const key = String(valueOrSlug ?? '').trim().toLowerCase();
  if (!key || !top) return null;
  return (
    (top.children || []).find(
      (child) =>
        String(child.value).toLowerCase() === key ||
        child.slug === key ||
        String(child.label).toLowerCase() === key
    ) || null
  );
}

export function resolveCategoryPath(categories, parentSlug, childSlug) {
  const top = (categories || CATEGORIES).find((item) => item.slug === parentSlug) || null;
  if (!top) return { top: null, child: null };
  const child = childSlug ? (top.children || []).find((item) => item.slug === childSlug) || null : null;
  return { top, child };
}

export function categoryLabel(value, categories = CATEGORIES) {
  return findTopCategory(categories, value)?.label || value;
}

export function subcategoryLabel(categoryValue, subValue, categories = CATEGORIES) {
  if (!subValue) return '';
  const top = findTopCategory(categories, categoryValue);
  const child = findSubcategory(top, subValue);
  return child?.label || subValue;
}

export function categoryUrl(top, child = null) {
  return child ? `/${top.slug}/${child.slug}/` : `/${top.slug}/`;
}

export function categoryBreadcrumbName(top, child) {
  return child ? `${top.label} / ${child.label}` : top.label;
}

function policyForMode(mode, sizes) {
  const list = Array.isArray(sizes) ? sizes.map(String) : [];
  if (mode === 'letter') {
    const allowedSizes = list.length ? [...list] : [...LETTER_SIZES];
    return { mode: 'letter', allowedSizes, defaultSizes: [...allowedSizes] };
  }
  if (mode === 'numeric') {
    const allowedSizes = list.length ? [...list] : [...TROUSER_SIZES];
    return { mode: 'numeric', allowedSizes, defaultSizes: [...allowedSizes] };
  }
  if (mode === 'custom' && list.length) {
    return { mode: 'custom', allowedSizes: [...list], defaultSizes: [...list] };
  }
  const allowedSizes = [...LEGACY_LETTER_SIZES, ...LEGACY_NUMERIC_SIZES];
  return { mode: 'legacy', allowedSizes, defaultSizes: [...LEGACY_LETTER_SIZES] };
}

export function getSizePolicy(categoryOrValue, subcategory, categories = CATEGORIES) {
  const top = typeof categoryOrValue === 'object' && categoryOrValue
    ? categoryOrValue
    : findTopCategory(categories, categoryOrValue);
  const child = subcategory ? findSubcategory(top, subcategory) : null;
  let policy;
  if (child && child.sizeMode && child.sizeMode !== 'inherit') policy = policyForMode(child.sizeMode, child.sizes);
  else if (top) policy = policyForMode(top.sizeMode, top.sizes);
  else policy = policyForMode('legacy', []);
  return {
    ...policy,
    letterSizes: policy.allowedSizes.filter((size) => !/^\d+$/.test(size)),
    numberSizes: policy.allowedSizes.filter((size) => /^\d+$/.test(size)),
  };
}

export function sortSizesForPolicy(sizes, policy) {
  const rank = new Map((policy?.allowedSizes || []).map((size, index) => [size, index]));
  return [...new Set((sizes || []).map(String))].sort((a, b) => {
    const rankA = rank.has(a) ? rank.get(a) : 10000;
    const rankB = rank.has(b) ? rank.get(b) : 10000;
    if (rankA !== rankB) return rankA - rankB;
    return a.localeCompare(b, undefined, { numeric: true });
  });
}
