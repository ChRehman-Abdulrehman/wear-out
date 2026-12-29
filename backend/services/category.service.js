const mongoose = require('mongoose');
const Category = require('../models/Category');
const {
  DEFAULT_CATEGORIES,
  LEGACY_LETTER_SIZES,
  LEGACY_MAX_NUMERIC_SIZE,
  LEGACY_MIN_NUMERIC_SIZE,
  LETTER_SIZES,
  TROUSER_SIZES,
} = require('../config/defaultCategories');

function isDbReady() {
  return mongoose.connection && mongoose.connection.readyState === 1;
}

function normalizeKey(value) {
  return String(value ?? '').trim().toLowerCase();
}

function slugify(value) {
  return String(value ?? '')
    .trim()
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 100);
}

function uniqueStrings(values) {
  const seen = new Set();
  const out = [];
  for (const value of values || []) {
    const item = String(value ?? '').trim();
    if (!item || seen.has(item)) continue;
    seen.add(item);
    out.push(item);
  }
  return out;
}

function sortSizes(values) {
  const list = uniqueStrings(values);
  const letterRank = new Map(LETTER_SIZES.map((size, index) => [size, index]));
  return list.sort((a, b) => {
    const aNum = /^\d+$/.test(a) ? Number(a) : null;
    const bNum = /^\d+$/.test(b) ? Number(b) : null;
    if (aNum !== null && bNum !== null) return aNum - bNum;
    if (aNum !== null) return 1;
    if (bNum !== null) return -1;
    const aRank = letterRank.has(a) ? letterRank.get(a) : 100;
    const bRank = letterRank.has(b) ? letterRank.get(b) : 100;
    if (aRank !== bRank) return aRank - bRank;
    return a.localeCompare(b);
  });
}

function legacyAllowedSizes() {
  return [
    ...LEGACY_LETTER_SIZES,
    ...Array.from(
      { length: LEGACY_MAX_NUMERIC_SIZE - LEGACY_MIN_NUMERIC_SIZE + 1 },
      (_, index) => String(LEGACY_MIN_NUMERIC_SIZE + index)
    ),
  ];
}

function sizePolicy(mode, sizes) {
  const list = sortSizes(sizes || []);
  if (mode === 'letter') {
    const allowedSizes = list.length ? list : [...LETTER_SIZES];
    return { mode: 'letter', allowedSizes, defaultSizes: [...allowedSizes] };
  }
  if (mode === 'numeric') {
    const allowedSizes = list.length ? list : [...TROUSER_SIZES];
    return { mode: 'numeric', allowedSizes, defaultSizes: [...allowedSizes] };
  }
  if (mode === 'custom' && list.length) {
    return { mode: 'custom', allowedSizes: list, defaultSizes: [...list] };
  }
  return {
    mode: 'legacy',
    allowedSizes: legacyAllowedSizes(),
    defaultSizes: [...LEGACY_LETTER_SIZES],
  };
}

function mapDefaultNode(node, parentId = null, level = parentId ? 1 : 0, navGroup = null) {
  const seedKey = node.seedKey;
  return {
    _id: seedKey,
    seedKey,
    name: node.name,
    slug: node.slug,
    value: node.value,
    parent: parentId,
    level,
    navGroup: navGroup || node.navGroup || 'main',
    showInNav: level === 0 ? node.showInNav !== false : false,
    order: Number(node.order) || 0,
    isActive: node.isActive !== false,
    isSystem: true,
    sizeMode: node.sizeMode || (level > 0 ? 'inherit' : 'legacy'),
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

function defaultFlat() {
  const flat = [];
  const walk = (nodes, parentId = null, level = 0, navGroup = null) => {
    for (const item of nodes) {
      const group = navGroup || item.navGroup || 'main';
      flat.push(mapDefaultNode(item, parentId, level, group));
      walk(item.children || [], item.seedKey, level + 1, group);
    }
  };
  walk(DEFAULT_CATEGORIES);
  return flat;
}

function normalizeDoc(doc) {
  return {
    ...doc,
    _id: String(doc._id),
    parent: doc.parent ? String(doc.parent) : null,
    previousSlugs: uniqueStrings(doc.previousSlugs || []),
    sizes: uniqueStrings(doc.sizes || []),
  };
}

async function loadFlatCategories({ includeInactive = true } = {}) {
  if (isDbReady()) {
    try {
      const docs = await Category.find({}).sort({ level: 1, order: 1, name: 1 }).lean();
      if (docs.length > 0) {
        const flat = docs.map(normalizeDoc);
        return includeInactive ? flat : flat.filter((item) => item.isActive);
      }
    } catch {
      // Fall through to built-in taxonomy so the storefront still works if the collection is unavailable.
    }
  }
  const flat = defaultFlat();
  return includeInactive ? flat : flat.filter((item) => item.isActive);
}

function compareCategories(a, b) {
  return (a.order || 0) - (b.order || 0) || a.name.localeCompare(b.name);
}

function buildTree(flat, { includeInactive = false } = {}) {
  const visible = flat.filter((item) => includeInactive || item.isActive);
  const tops = visible.filter((item) => item.level === 0).sort(compareCategories);
  const childrenByParent = new Map();
  for (const item of visible) {
    if (item.level < 1 || item.parent === null) continue;
    if (!childrenByParent.has(item.parent)) childrenByParent.set(item.parent, []);
    childrenByParent.get(item.parent).push(item);
  }
  for (const list of childrenByParent.values()) list.sort(compareCategories);
  const attach = (item) => ({
    ...item,
    children: (childrenByParent.get(item._id) || []).map(attach),
  });
  return tops.map(attach);
}

async function getCategoryTree({ includeInactive = false } = {}) {
  const flat = await loadFlatCategories({ includeInactive });
  return buildTree(flat, { includeInactive });
}

async function getAllFlat({ includeInactive = true } = {}) {
  return loadFlatCategories({ includeInactive });
}

function findCategoryByKey(items, key) {
  if (!key) return null;
  return items.find(
    (item) =>
      normalizeKey(item.value) === key ||
      normalizeKey(item.slug) === key ||
      normalizeKey(item.name) === key
  ) || null;
}

async function resolveCategory({ category, subcategory, subSubcategory } = {}) {
  const flat = await loadFlatCategories({ includeInactive: true });
  const key = normalizeKey(category);
  const top = flat.find(
    (item) =>
      item.level === 0 &&
      (normalizeKey(item.value) === key ||
        normalizeKey(item.slug) === key ||
        normalizeKey(item.name) === key)
  );
  if (!top) return null;

  const children = flat.filter((item) => item.level === 1 && item.parent === top._id);
  const subKey = normalizeKey(subcategory);
  const child = findCategoryByKey(children, subKey);
  const grandchildren = child
    ? flat.filter((item) => item.level === 2 && item.parent === child._id)
    : [];
  const subSubKey = normalizeKey(subSubcategory);
  const grandchild = child ? findCategoryByKey(grandchildren, subSubKey) : null;
  return {
    top,
    child,
    grandchild,
    children,
    grandchildren,
    subcategoryProvided: Boolean(subKey),
    subSubcategoryProvided: Boolean(subSubKey),
  };
}

function resolveSizePolicyForNodes(top, child, grandchild) {
  for (const item of [grandchild, child, top]) {
    if (item && item.sizeMode && item.sizeMode !== 'inherit') {
      return sizePolicy(item.sizeMode, item.sizes);
    }
  }
  return sizePolicy('legacy', []);
}

async function getSizePolicyFor({ category, subcategory, subSubcategory } = {}) {
  const resolved = await resolveCategory({ category, subcategory, subSubcategory });
  if (!resolved) return sizePolicy('legacy', []);
  return resolveSizePolicyForNodes(resolved.top, resolved.child, resolved.grandchild);
}

async function seedDefaultCategories() {
  if (!isDbReady()) return { inserted: 0 };
  const existingCount = await Category.countDocuments({});
  if (existingCount > 0) return { inserted: 0 };

  let inserted = 0;
  const createNodes = async (nodes, parentDoc = null, level = 0, navGroup = null) => {
    for (const node of nodes) {
      const group = navGroup || node.navGroup || 'main';
      const data = mapDefaultNode(node, parentDoc ? String(parentDoc._id) : null, level, group);
      delete data._id;
      data.parent = parentDoc ? parentDoc._id : null;
      data.level = level;
      data.isSystem = true;
      data.navGroup = group;
      const created = await Category.create(data);
      inserted += 1;
      await createNodes(node.children || [], created, level + 1, group);
    }
  };
  await createNodes(DEFAULT_CATEGORIES);
  return { inserted };
}

module.exports = {
  buildTree,
  getAllFlat,
  getCategoryTree,
  getSizePolicyFor,
  isDbReady,
  legacyAllowedSizes,
  loadFlatCategories,
  normalizeKey,
  resolveCategory,
  resolveSizePolicyForNodes,
  seedDefaultCategories,
  sizePolicy,
  slugify,
  sortSizes,
  uniqueStrings,
};
