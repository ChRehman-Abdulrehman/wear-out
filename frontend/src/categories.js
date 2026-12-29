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
export const DEFAULT_PREVIOUS_SLUGS = { hoodies: '/winter-wear/' };

function fallbackNode(seedKey, name, slug, order, extra = {}) {
  return {
    seedKey,
    slug,
    label: name,
    name,
    value: slug,
    order,
    isActive: true,
    sizeMode: 'inherit',
    sizes: [],
    tryOnSlot: 'none',
    tryOnLayer: 1,
    tryOnSecondarySlot: 'none',
    previousSlugs: [],
    ...extra,
  };
}

function fallbackChildren(prefix, rows) {
  return rows.map(([name, slug, order, extra = {}]) => fallbackNode(`${prefix}:${slug}`, name, slug, order, extra));
}

const shirtChildren = [
  ...fallbackChildren('sub:shirts', [
    ['Casual Shirts', 'casual-shirts', 10],
    ['Formal Shirts', 'formal-shirts', 20],
    ['Polo Shirts', 'polo-shirts', 30],
  ]),
  fallbackNode('sub:shirts:t-shirts', 'T-Shirts', 't-shirts', 40, {
    children: fallbackChildren('sub:shirts:t-shirts', [
      ['Crew Neck', 'crew-neck', 10],
      ['V-Neck', 'v-neck', 20],
      ['Oversized / Drop Shoulder', 'oversized-drop-shoulder', 30],
      ['Graphic Tees', 'graphic-tees', 40],
    ]),
  }),
  ...fallbackChildren('sub:shirts', [
    ['Checkered / Flannel Shirts', 'checkered-flannel-shirts', 50],
    ['Denim Shirts', 'denim-shirts', 60],
    ['Oxford Shirts', 'oxford-shirts', 70],
    ['Overshirts / Shackets', 'overshirts-shackets', 80],
  ]),
];

const trouserChildren = [
  fallbackNode('sub:trousers:jeans', 'Jeans', 'jeans', 10, {
    children: fallbackChildren('sub:trousers:jeans', [
      ['Slim Fit', 'slim-fit', 10],
      ['Straight Fit', 'straight-fit', 20],
      ['Baggy / Relaxed Fit', 'baggy-relaxed-fit', 30],
    ]),
  }),
  ...fallbackChildren('sub:trousers', [
    ['Chinos', 'chinos', 20],
    ['Cargo Pants', 'cargo-pants', 30],
    ['Formal Pants', 'formal-pants', 40],
    ['Casual Trousers', 'casual-trousers', 50],
    ['Joggers', 'joggers', 60],
    ['Sweatpants', 'sweatpants', 70],
    ['Track Pants', 'track-pants', 80],
  ]),
];

const winterChildren = [
  ...fallbackChildren('sub:winter-wear', [
    ['Hoodies', 'hoodies', 10],
    ['Sweatshirts', 'sweatshirts', 20],
  ]),
  fallbackNode('sub:winter-wear:jackets', 'Jackets', 'jackets', 30, {
    children: fallbackChildren('sub:winter-wear:jackets', [
      ['Puffer Jackets', 'puffer-jackets', 10],
      ['Bomber Jackets', 'bomber-jackets', 20],
      ['Denim Jackets', 'denim-jackets', 30],
      ['Leather / Faux Leather Jackets', 'leather-faux-leather-jackets', 40],
      ['Varsity Jackets', 'varsity-jackets', 50],
    ]),
  }),
  ...fallbackChildren('sub:winter-wear', [
    ['Coats & Blazers', 'coats-blazers', 40],
    ['Sweaters & Cardigans', 'sweaters-cardigans', 50],
  ]),
  fallbackNode('sub:winter-wear:tracksuits', 'Tracksuits', 'tracksuits', 60, {
    tryOnSlot: 'top',
    tryOnLayer: 1,
    tryOnSecondarySlot: 'bottom',
  }),
  fallbackNode('sub:winter-wear:gilets-sleeveless-jackets', 'Gilets / Sleeveless Jackets', 'gilets-sleeveless-jackets', 70),
];

const shoeChildren = fallbackChildren('sub:shoes', [
  ['Sneakers', 'sneakers', 10],
  ['Casual Shoes', 'casual-shoes', 20],
  ['Formal Shoes', 'formal-shoes', 30],
  ['Loafers & Moccasins', 'loafers-moccasins', 40],
  ['Sports & Running Shoes', 'sports-running-shoes', 50],
  ['Boots', 'boots', 60],
  ['Sandals & Peshawari Chappals', 'sandals-peshawari-chappals', 70],
  ['Slides & Flip-Flops', 'slides-flip-flops', 80],
]);

export const CATEGORIES = [
  {
    seedKey: 'cat:shirts',
    slug: 'shirts',
    label: 'Shirts',
    name: 'Shirts',
    value: 'Shirts',
    navGroup: 'main',
    showInNav: true,
    order: 10,
    level: 0,
    isActive: true,
    sizeMode: 'letter',
    sizes: LETTER_SIZES,
    tryOnSlot: 'top',
    tryOnLayer: 2,
    tryOnSecondarySlot: 'none',
    previousSlugs: [],
    children: shirtChildren,
  },
  {
    seedKey: 'cat:trousers',
    slug: 'trousers',
    label: 'Pants / Trousers',
    name: 'Pants / Trousers',
    value: 'Trousers',
    navGroup: 'main',
    showInNav: true,
    order: 20,
    level: 0,
    isActive: true,
    sizeMode: 'numeric',
    sizes: TROUSER_SIZES,
    tryOnSlot: 'bottom',
    tryOnLayer: 1,
    tryOnSecondarySlot: 'none',
    previousSlugs: [],
    children: trouserChildren,
  },
  {
    seedKey: 'cat:winter-wear',
    slug: 'winter-wear',
    label: 'Winter Wear',
    name: 'Winter Wear',
    value: 'Winter Wear',
    navGroup: 'main',
    showInNav: true,
    order: 30,
    level: 0,
    isActive: true,
    sizeMode: 'letter',
    sizes: LETTER_SIZES,
    tryOnSlot: 'top',
    tryOnLayer: 3,
    tryOnSecondarySlot: 'none',
    previousSlugs: ['hoodies'],
    children: winterChildren,
  },
  {
    seedKey: 'cat:shoes',
    slug: 'shoes',
    label: 'Shoes',
    name: 'Shoes',
    value: 'Shoes',
    navGroup: 'main',
    showInNav: true,
    order: 40,
    level: 0,
    isActive: true,
    sizeMode: 'legacy',
    sizes: [],
    tryOnSlot: 'shoes',
    tryOnLayer: 1,
    tryOnSecondarySlot: 'none',
    previousSlugs: [],
    children: shoeChildren,
  },
  {
    seedKey: 'cat:unstitch',
    slug: 'unstitch',
    label: 'Un Stitch',
    name: 'Un Stitch',
    value: 'Un Stitch',
    navGroup: 'main',
    showInNav: true,
    order: 50,
    level: 0,
    isActive: true,
    sizeMode: 'legacy',
    sizes: [],
    tryOnSlot: 'none',
    tryOnLayer: 1,
    tryOnSecondarySlot: 'none',
    previousSlugs: [],
    children: [],
  },
  {
    seedKey: 'cat:caps',
    slug: 'caps',
    label: 'Caps',
    name: 'Caps',
    value: 'Caps',
    navGroup: 'accessories',
    showInNav: false,
    order: 60,
    level: 0,
    isActive: true,
    sizeMode: 'legacy',
    sizes: [],
    tryOnSlot: 'head',
    tryOnLayer: 1,
    tryOnSecondarySlot: 'none',
    previousSlugs: [],
    children: [],
  },
  {
    seedKey: 'cat:watches',
    slug: 'watches',
    label: 'Watches',
    name: 'Watches',
    value: 'Watches',
    navGroup: 'accessories',
    showInNav: false,
    order: 70,
    level: 0,
    isActive: true,
    sizeMode: 'legacy',
    sizes: [],
    tryOnSlot: 'accessory',
    tryOnLayer: 1,
    tryOnSecondarySlot: 'none',
    previousSlugs: [],
    children: [],
  },
  {
    seedKey: 'cat:accessories',
    slug: 'accessories',
    label: 'Accessories',
    name: 'Accessories',
    value: 'Accessories',
    navGroup: 'accessories',
    showInNav: false,
    order: 80,
    level: 0,
    isActive: true,
    sizeMode: 'legacy',
    sizes: [],
    tryOnSlot: 'accessory',
    tryOnLayer: 1,
    tryOnSecondarySlot: 'none',
    previousSlugs: [],
    children: [],
  },
  {
    seedKey: 'cat:herbals',
    slug: 'herbals',
    label: 'Herbals',
    name: 'Herbals',
    value: 'Herbals',
    navGroup: 'accessories',
    showInNav: false,
    order: 90,
    level: 0,
    isActive: true,
    sizeMode: 'legacy',
    sizes: [],
    tryOnSlot: 'none',
    tryOnLayer: 1,
    tryOnSecondarySlot: 'none',
    previousSlugs: [],
    children: [],
  },
];

export function normalizeCategoryNode(raw = {}, level = 0) {
  const children = Array.isArray(raw.children)
    ? raw.children.map((child) => normalizeCategoryNode(child, level + 1))
    : [];
  children.sort((a, b) => (a.order || 0) - (b.order || 0) || a.label.localeCompare(b.label));
  return {
    ...raw,
    level: Number.isInteger(raw.level) ? raw.level : level,
    label: raw.label || raw.name || raw.value || raw.slug,
    value: raw.value ?? raw.slug,
    isActive: raw.isActive !== false,
    previousSlugs: Array.isArray(raw.previousSlugs) ? raw.previousSlugs : [],
    children,
  };
}

export function normalizeCategoryTree(tree) {
  if (!Array.isArray(tree)) return CATEGORIES;
  const normalized = tree.map((node) => normalizeCategoryNode(node, 0));
  return normalized.length > 0 ? normalized : CATEGORIES;
}

export function normalizeCategoryPayload(data) {
  const tree = normalizeCategoryTree(data?.categories);
  const previousSlugs = data?.previousSlugs && typeof data.previousSlugs === 'object' ? data.previousSlugs : {};
  return { categories: tree, previousSlugs };
}

export function flattenCategories(tree = CATEGORIES) {
  const flat = [];
  const walk = (nodes, parent, top, pathSlugs, level) => {
    for (const node of nodes || []) {
      const entry = {
        ...node,
        parent,
        top: top || node,
        level,
        pathSlugs: [...pathSlugs, node.slug],
      };
      flat.push(entry);
      walk(node.children || [], node, top || node, entry.pathSlugs, level + 1);
    }
  };
  walk(tree, null, null, [], 0);
  return flat;
}

function findNodeBySlug(nodes, key) {
  for (const node of nodes || []) {
    if (node.slug === key) return node;
    const nested = findNodeBySlug(node.children || [], key);
    if (nested) return nested;
  }
  return null;
}

export function categoryBySlug(slug) {
  const key = String(slug || '').replace(/^\/+|\/+$/g, '');
  return findNodeBySlug(CATEGORIES, key);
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

export function findSubSubcategory(child, valueOrSlug) {
  const key = String(valueOrSlug ?? '').trim().toLowerCase();
  if (!key || !child) return null;
  return (
    (child.children || []).find(
      (item) =>
        String(item.value).toLowerCase() === key ||
        item.slug === key ||
        String(item.label).toLowerCase() === key
    ) || null
  );
}

export function resolveCategoryPath(categories, parentSlug, childSlug, subSubSlug = '') {
  const top = (categories || CATEGORIES).find((item) => item.slug === parentSlug) || null;
  if (!top) return { top: null, child: null, subSubcategory: null };
  const child = childSlug ? (top.children || []).find((item) => item.slug === childSlug) || null : null;
  const subSubcategory =
    child && subSubSlug ? (child.children || []).find((item) => item.slug === subSubSlug) || null : null;
  return { top, child, subSubcategory };
}

export function categoryLabel(value, categories = CATEGORIES) {
  return findTopCategory(categories, value)?.label || value;
}

export function subcategoryLabel(categoryValue, subValue, categories = CATEGORIES, subSubValue = '') {
  if (!subValue && !subSubValue) return '';
  const top = findTopCategory(categories, categoryValue);
  const child = findSubcategory(top, subValue);
  const grandchild = subSubValue ? findSubSubcategory(child, subSubValue) : null;
  if (!subValue) return grandchild?.label || subSubValue;
  return grandchild?.label || child?.label || subValue;
}

export function productCategoryPath(product, categories = CATEGORIES) {
  const top = findTopCategory(categories, product?.category);
  const child = product?.subcategory ? findSubcategory(top, product.subcategory) : null;
  const grandchild = product?.subSubcategory ? findSubSubcategory(child, product.subSubcategory) : null;
  return {
    top,
    child,
    grandchild,
    label: [
      top?.label || product?.category,
      product?.subcategory ? child?.label || product.subcategory : '',
      product?.subSubcategory ? grandchild?.label || product.subSubcategory : '',
    ]
      .filter(Boolean)
      .join(' / '),
  };
}

export function categoryUrl(top, child = null, subSubcategory = null) {
  if (child && subSubcategory) return `/${top.slug}/${child.slug}/${subSubcategory.slug}/`;
  return child ? `/${top.slug}/${child.slug}/` : `/${top.slug}/`;
}

export function categoryBreadcrumbName(top, child, subSubcategory) {
  if (subSubcategory && child) return `${top.label} / ${child.label} / ${subSubcategory.label}`;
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

export function getSizePolicy(categoryOrValue, subcategory, categories = CATEGORIES, subSubcategory = '') {
  const top = typeof categoryOrValue === 'object' && categoryOrValue
    ? categoryOrValue
    : findTopCategory(categories, categoryOrValue);
  const child = subcategory ? findSubcategory(top, subcategory) : null;
  const grandchild = subSubcategory ? findSubSubcategory(child, subSubcategory) : null;
  const source = [grandchild, child, top].find(
    (node) => node && node.sizeMode && node.sizeMode !== 'inherit'
  );
  const policy = source ? policyForMode(source.sizeMode, source.sizes) : policyForMode('legacy', []);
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
