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

function mapDefaultNode(node, parentId = null) {
  const seedKey = node.seedKey;
  return {
    _id: seedKey,
    seedKey,
    name: node.name,
    slug: node.slug,
    value: node.value,
    parent: parentId,
    level: parentId ? 1 : 0,
    navGroup: node.navGroup || 'main',
    showInNav: node.showInNav !== false,
    order: Number(node.order) || 0,
    isActive: node.isActive !== false,
    isSystem: true,
    sizeMode: node.sizeMode || (parentId ? 'inherit' : 'legacy'),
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
    previousSlugs: [],
  };
}

function defaultFlat() {
  const flat = [];
  for (const top of DEFAULT_CATEGORIES) {
    flat.push(mapDefaultNode(top));
    for (const child of top.children || []) {
      flat.push(mapDefaultNode(child, top.seedKey));
    }
  }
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

function buildTree(flat, { includeInactive = false } = {}) {
  const tops = flat
    .filter((item) => item.level === 0 && (includeInactive || item.isActive))
    .sort((a, b) => (a.order || 0) - (b.order || 0) || a.name.localeCompare(b.name));
  const childrenByParent = new Map();
  for (const item of flat) {
    if (item.level !== 1 || item.parent === null) continue;
    if (!includeInactive && !item.isActive) continue;
    if (!childrenByParent.has(item.parent)) childrenByParent.set(item.parent, []);
    childrenByParent.get(item.parent).push(item);
  }
  for (const list of childrenByParent.values()) {
    list.sort((a, b) => (a.order || 0) - (b.order || 0) || a.name.localeCompare(b.name));
  }
  return tops.map((top) => ({
    ...top,
    children: childrenByParent.get(top._id) || [],
  }));
}

async function getCategoryTree({ includeInactive = false } = {}) {
  const flat = await loadFlatCategories({ includeInactive });
  return buildTree(flat, { includeInactive });
}

async function getAllFlat({ includeInactive = true } = {}) {
  return loadFlatCategories({ includeInactive });
}

async function resolveCategory({ category, subcategory } = {}) {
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
  let child = null;
  const subKey = normalizeKey(subcategory);
  if (subKey) {
    child =
      children.find(
        (item) =>
          normalizeKey(item.value) === subKey ||
          normalizeKey(item.slug) === subKey ||
          normalizeKey(item.name) === subKey
      ) || null;
  }
  return { top, child, children, subcategoryProvided: Boolean(subKey) };
}

function resolveSizePolicyForNodes(top, child) {
  if (child && child.sizeMode && child.sizeMode !== 'inherit') {
    return sizePolicy(child.sizeMode, child.sizes);
  }
  if (top) return sizePolicy(top.sizeMode, top.sizes);
  return sizePolicy('legacy', []);
}

async function getSizePolicyFor({ category, subcategory } = {}) {
  const resolved = await resolveCategory({ category, subcategory });
  if (!resolved) return sizePolicy('legacy', []);
  return resolveSizePolicyForNodes(resolved.top, resolved.child);
}

async function seedDefaultCategories() {
  if (!isDbReady()) return { inserted: 0 };
  let inserted = 0;
  for (const top of DEFAULT_CATEGORIES) {
    const topData = mapDefaultNode(top);
    delete topData._id;
    delete topData.parent;
    topData.isSystem = true;
    topData.level = 0;
    topData.parent = null;

    let parentDoc = await Category.findOne({ seedKey: top.seedKey }).select('_id');
    if (!parentDoc) {
      parentDoc = await Category.create(topData);
      inserted += 1;
    }
    for (const child of top.children || []) {
      const existing = await Category.findOne({ seedKey: child.seedKey }).select('_id');
      if (existing) continue;
      const childData = mapDefaultNode(child, String(parentDoc._id));
      delete childData._id;
      childData.parent = parentDoc._id;
      childData.level = 1;
      childData.isSystem = true;
      childData.navGroup = topData.navGroup;
      childData.showInNav = false;
      await Category.create(childData);
      inserted += 1;
    }
  }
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
