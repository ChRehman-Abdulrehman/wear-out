const mongoose = require('mongoose');
const Category = require('../models/Category');
const Product = require('../models/Product');
const {
  getCategoryTree,
  getAllFlat,
  normalizeKey,
  slugify,
  sortSizes,
  uniqueStrings,
} = require('../services/category.service');
const { LETTER_SIZES, TROUSER_SIZES } = require('../config/defaultCategories');

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const NAV_GROUPS = ['main', 'accessories'];
const SIZE_MODES = ['inherit', 'legacy', 'letter', 'numeric', 'custom'];
const TRY_ON_SLOTS = ['none', 'top', 'bottom', 'full', 'shoes', 'head', 'accessory'];
const SECONDARY_SLOTS = ['none', 'bottom'];
const MAX_SIZES = 80;

function badRequest(message, statusCode = 400) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

function sendError(res, err) {
  if (err?.code === 11000) {
    return res.status(409).json({ message: 'A category with this slug or seed already exists' });
  }
  if (err?.name === 'ValidationError') {
    const first = Object.values(err.errors || {})[0];
    return res.status(400).json({ message: first?.message || 'Invalid category data' });
  }
  if (err?.name === 'CastError') {
    return res.status(400).json({ message: 'Invalid category reference' });
  }
  if (Number.isInteger(err?.statusCode) && err.statusCode >= 400 && err.statusCode < 600) {
    return res.status(err.statusCode).json({ message: err.message || 'Request failed' });
  }
  return res.status(500).json({ message: 'Server error' });
}

function cleanText(value, max) {
  return String(value ?? '').trim().slice(0, max);
}

function toBool(value, fallback) {
  if (value === undefined || value === null || value === '') return fallback;
  if (typeof value === 'boolean') return value;
  const normalized = String(value).trim().toLowerCase();
  if (['true', '1', 'yes', 'on'].includes(normalized)) return true;
  if (['false', '0', 'no', 'off'].includes(normalized)) return false;
  throw badRequest('Active and navigation flags must be true or false');
}

function toOrder(value, fallback = 0) {
  if (value === undefined || value === null || value === '') return fallback;
  const num = Number(value);
  if (!Number.isFinite(num) || !Number.isInteger(num) || num < 0 || num > 100000) {
    throw badRequest('Order must be a whole number between 0 and 100000');
  }
  return num;
}

function normalizeSizeMode(mode, isChild) {
  const value = String(mode ?? '').trim().toLowerCase();
  if (!value) return isChild ? 'inherit' : 'legacy';
  if (!SIZE_MODES.includes(value)) throw badRequest('Size mode must be inherit, legacy, letter, numeric or custom');
  if (!isChild && value === 'inherit') return 'legacy';
  return value;
}

function normalizeSizesForMode(mode, rawSizes) {
  const values = uniqueStrings(
    Array.isArray(rawSizes)
      ? rawSizes
      : String(rawSizes ?? '')
          .split(',')
          .map((item) => item.trim())
  );
  if (values.length > MAX_SIZES) throw badRequest(`A category can define at most ${MAX_SIZES} sizes`);

  if (mode === 'inherit' || mode === 'legacy') return [];

  if (mode === 'letter') {
    const list = values.length ? values.map((size) => size.toUpperCase()) : [...LETTER_SIZES];
    for (const size of list) {
      if (!/^[A-Z0-9]{1,8}$/.test(size)) throw badRequest(`"${size}" is not a valid letter size`);
    }
    return sortSizes(list);
  }

  if (mode === 'numeric') {
    const list = values.length ? values.map((size) => String(Number(size))) : [...TROUSER_SIZES];
    for (const size of list) {
      if (!/^\d+$/.test(size)) throw badRequest(`"${size}" is not a valid numeric size`);
      const num = Number(size);
      if (num < 1 || num > 99) throw badRequest('Numeric sizes must be between 1 and 99');
    }
    return sortSizes(list);
  }

  if (!values.length) throw badRequest('Custom size mode needs at least one size');
  for (const size of values) {
    if (size.length > 30) throw badRequest('Each custom size must be 30 characters or fewer');
  }
  return sortSizes(values);
}

function normalizeTryOnField(value, allowed, fallback) {
  if (value === undefined || value === null || value === '') return fallback;
  const normalized = String(value).trim().toLowerCase();
  if (!allowed.includes(normalized)) throw badRequest(`Try-on value must be one of: ${allowed.join(', ')}`);
  return normalized;
}

function normalizeLayer(value, fallback = 1) {
  if (value === undefined || value === null || value === '') return fallback;
  const num = Number(value);
  if (!Number.isInteger(num) || num < 1 || num > 3) throw badRequest('Try-on layer must be a whole number from 1 to 3');
  return num;
}

function normalizeAssetUrl(value) {
  const url = cleanText(value, 500);
  if (!url) return '';
  if (!/^(https?:\/\/[^\s]+|\/(?!\/)[^\s]*)$/i.test(url)) {
    throw badRequest('Try-on asset URL must be an http(s) URL or a root-relative path');
  }
  return url;
}

function normalizeSeoText(value, max, label) {
  const text = cleanText(value, max + 1);
  if (text.length > max) throw badRequest(`${label} must be ${max} characters or fewer`);
  return text;
}

function deriveTopLevelValue(name, slug) {
  const { DEFAULT_CATEGORIES } = require('../config/defaultCategories');
  return DEFAULT_CATEGORIES.find((item) => item.slug === slug || item.seedKey === `cat:${slug}`)?.value || name;
}

async function findParent(rawParent) {
  if (rawParent === undefined || rawParent === null || rawParent === '') return null;
  const key = String(rawParent).trim();
  const parent = mongoose.isValidObjectId(key)
    ? await Category.findById(key)
    : await Category.findOne({ $or: [{ slug: key }, { seedKey: key }, { value: key }] });
  if (!parent) throw badRequest('Parent category was not found', 404);
  if (parent.level >= 2) throw badRequest('Sub-subcategories cannot have their own children');
  return parent;
}

function normalizePayload(body = {}, { existing = null, parent = null } = {}) {
  const isChild = Boolean(parent);
  const level = parent ? parent.level + 1 : 0;
  const isUpdate = Boolean(existing);
  const data = {};

  if (!isUpdate || body.name !== undefined) {
    const name = cleanText(body.name, 80);
    if (!name) throw badRequest('Category name is required');
    data.name = name;
  }

  if (body.slug !== undefined || !isUpdate) {
    const rawSlug = body.slug === undefined || body.slug === '' ? data.name || existing?.name : body.slug;
    const slug = slugify(rawSlug);
    if (!slug || !SLUG_PATTERN.test(slug)) {
      throw badRequest('Slug may only contain lowercase letters, numbers and hyphens');
    }
    data.slug = slug;
  }

  if (body.value !== undefined || !isUpdate) {
    const rawValue = cleanText(body.value, 80);
    if (isChild) {
      if (!rawValue) data.value = data.slug || existing?.slug;
      else data.value = rawValue;
    } else {
      data.value = rawValue || deriveTopLevelValue(data.name || existing?.name, data.slug || existing?.slug);
    }
  }

  if (!isUpdate) {
    data.parent = parent ? parent._id : null;
    data.level = level;
    data.isSystem = false;
    data.previousSlugs = [];
  }

  if (body.navGroup !== undefined || !isUpdate) {
    const navGroup = String(body.navGroup ?? (isChild ? parent?.navGroup : 'main')).trim().toLowerCase();
    if (!NAV_GROUPS.includes(navGroup)) throw badRequest('Navigation group must be main or accessories');
    data.navGroup = isChild ? parent.navGroup : navGroup;
  }

  if (body.showInNav !== undefined || !isUpdate) {
    data.showInNav = isChild ? false : toBool(body.showInNav, true);
  }

  if (body.order !== undefined || !isUpdate) {
    data.order = toOrder(body.order, existing?.order ?? 0);
  }

  if (body.isActive !== undefined || !isUpdate) {
    data.isActive = toBool(body.isActive, true);
  }

  if (body.sizeMode !== undefined || body.sizes !== undefined || !isUpdate) {
    const sizeMode = normalizeSizeMode(body.sizeMode ?? existing?.sizeMode, isChild);
    data.sizeMode = sizeMode;
    data.sizes = normalizeSizesForMode(sizeMode, body.sizes ?? existing?.sizes ?? []);
  }

  if (body.tryOnSlot !== undefined || !isUpdate) {
    data.tryOnSlot = normalizeTryOnField(body.tryOnSlot, TRY_ON_SLOTS, isChild ? 'none' : 'none');
  }
  if (body.tryOnLayer !== undefined || !isUpdate) data.tryOnLayer = normalizeLayer(body.tryOnLayer, existing?.tryOnLayer ?? 1);
  if (body.tryOnSecondarySlot !== undefined || !isUpdate) {
    data.tryOnSecondarySlot = normalizeTryOnField(body.tryOnSecondarySlot, SECONDARY_SLOTS, 'none');
  }
  if (body.tryOnAssetUrl !== undefined || !isUpdate) data.tryOnAssetUrl = normalizeAssetUrl(body.tryOnAssetUrl);
  if (body.tryOnBottomAssetUrl !== undefined || !isUpdate) {
    data.tryOnBottomAssetUrl = normalizeAssetUrl(body.tryOnBottomAssetUrl);
  }

  if (body.seoTitle !== undefined || !isUpdate) data.seoTitle = normalizeSeoText(body.seoTitle, 160, 'SEO title');
  if (body.seoDescription !== undefined || !isUpdate) {
    data.seoDescription = normalizeSeoText(body.seoDescription, 320, 'SEO description');
  }
  if (body.h1 !== undefined || !isUpdate) data.h1 = normalizeSeoText(body.h1, 160, 'H1');
  if (body.intro !== undefined || !isUpdate) data.intro = normalizeSeoText(body.intro, 1000, 'Intro');

  return data;
}

async function assertValueUnique({ value, level, parentId, excludeId = null }) {
  const filter = { value, level, parent: parentId || null };
  if (excludeId) filter._id = { $ne: excludeId };
  const existing = await Category.findOne(filter).select('_id name');
  if (existing) {
    throw badRequest(`Another category already uses the value "${value}"`);
  }
}

async function assertSlugUnique(slug, excludeId = null) {
  const filter = { slug };
  if (excludeId) filter._id = { $ne: excludeId };
  const existing = await Category.findOne(filter).select('_id name');
  if (existing) throw badRequest(`The slug "${slug}" is already used by ${existing.name}`, 409);
}

async function findAncestors(category) {
  if (!category || category.level === 0) return { parent: null, top: category };
  const parent = await Category.findById(category.parent);
  if (!parent) throw badRequest('Category hierarchy is incomplete', 409);
  if (parent.level === 0) return { parent, top: parent };
  const top = await Category.findById(parent.parent);
  if (!top) throw badRequest('Category hierarchy is incomplete', 409);
  return { parent, top };
}

function productFilterForCategory(category, { parent, top } = {}) {
  if (category.level === 0) return { category: category.value };
  if (category.level === 1) return { category: top?.value || '', subcategory: category.value };
  return {
    category: top?.value || '',
    subcategory: parent?.value || '',
    subSubcategory: category.value,
  };
}

exports.getPublicCategories = async (req, res) => {
  try {
    const categories = await getCategoryTree({ includeInactive: false });
    const previousSlugs = {};
    for (const top of categories) {
      for (const slug of top.previousSlugs || []) previousSlugs[slug] = `/${top.slug}/`;
      for (const child of top.children || []) {
        for (const slug of child.previousSlugs || []) previousSlugs[slug] = `/${top.slug}/${child.slug}/`;
        for (const grandchild of child.children || []) {
          for (const slug of grandchild.previousSlugs || []) {
            previousSlugs[slug] = `/${top.slug}/${child.slug}/${grandchild.slug}/`;
          }
        }
      }
    }
    res.json({ categories, previousSlugs });
  } catch (err) {
    return sendError(res, err);
  }
};

exports.adminList = async (req, res) => {
  try {
    const [categories, flat] = await Promise.all([
      getCategoryTree({ includeInactive: true }),
      getAllFlat({ includeInactive: true }),
    ]);
    res.json({ categories, flat });
  } catch (err) {
    return sendError(res, err);
  }
};

exports.createCategory = async (req, res) => {
  try {
    const parent = await findParent(req.body.parent);
    const payload = normalizePayload(req.body, { parent });
    await assertSlugUnique(payload.slug);
    await assertValueUnique({ value: payload.value, level: payload.level, parentId: parent?._id || null });

    if (payload.order === 0) {
      const last = await Category.findOne({ level: payload.level, parent: parent?._id || null }).sort({ order: -1 }).select('order');
      payload.order = (last?.order || 0) + 10;
    }

    const category = await Category.create(payload);
    const tree = await getCategoryTree({ includeInactive: true });
    res.status(201).json({ category, categories: tree });
  } catch (err) {
    return sendError(res, err);
  }
};

exports.updateCategory = async (req, res) => {
  try {
    const category = await Category.findById(req.params.id);
    if (!category) return res.status(404).json({ message: 'Category not found' });

    if (req.body.parent !== undefined) {
      const requestedParent = req.body.parent ? String(req.body.parent) : null;
      if ((category.parent ? String(category.parent) : null) !== requestedParent) {
        throw badRequest('Parent cannot be changed after a category is created');
      }
    }

    const parent = category.parent ? await Category.findById(category.parent) : null;
    const ancestors = await findAncestors(category);
    const payload = normalizePayload(req.body, { existing: category, parent });

    if (payload.slug && payload.slug !== category.slug) {
      await assertSlugUnique(payload.slug, category._id);
      payload.previousSlugs = uniqueStrings([
        ...(category.previousSlugs || []),
        category.slug,
      ]).filter((slug) => slug !== payload.slug);
    }

    if (payload.value && payload.value !== category.value) {
      const productFilter = productFilterForCategory(category, ancestors);
      const count = await Product.countDocuments(productFilter);
      if (count > 0) {
        throw badRequest(`Cannot change the value while ${count} product(s) still use this category`);
      }
      await assertValueUnique({
        value: payload.value,
        level: category.level,
        parentId: category.parent || null,
        excludeId: category._id,
      });
    } else if (payload.name && category.level === 0) {
      await assertValueUnique({
        value: payload.value || category.value,
        level: 0,
        parentId: null,
        excludeId: category._id,
      });
    }

    Object.assign(category, payload);
    await category.save();

    if (category.level === 0 && payload.navGroup) {
      const children = await Category.find({ parent: category._id }).select('_id');
      await Category.updateMany({ parent: category._id }, { $set: { navGroup: payload.navGroup } });
      if (children.length > 0) {
        await Category.updateMany(
          { parent: { $in: children.map((child) => child._id) } },
          { $set: { navGroup: payload.navGroup } }
        );
      }
    }

    const tree = await getCategoryTree({ includeInactive: true });
    res.json({ category, categories: tree });
  } catch (err) {
    return sendError(res, err);
  }
};

exports.removeCategory = async (req, res) => {
  try {
    const category = await Category.findById(req.params.id);
    if (!category) return res.status(404).json({ message: 'Category not found' });
    if (category.isSystem) {
      throw badRequest('Default categories cannot be deleted; deactivate or rename them instead');
    }
    const ancestors = await findAncestors(category);
    const childCount = await Category.countDocuments({ parent: category._id });
    if (childCount > 0) {
      throw badRequest(
        category.level === 0
          ? 'Move or delete subcategories before deleting this category'
          : 'Move or delete sub-subcategories before deleting this subcategory'
      );
    }
    const productCount = await Product.countDocuments(productFilterForCategory(category, ancestors));
    if (productCount > 0) {
      const label = category.level === 0 ? 'category' : category.level === 1 ? 'subcategory' : 'sub-subcategory';
      throw badRequest(`Cannot delete: ${productCount} product(s) use this ${label}`);
    }
    await category.deleteOne();
    const tree = await getCategoryTree({ includeInactive: true });
    res.json({ message: 'Category removed', categories: tree });
  } catch (err) {
    return sendError(res, err);
  }
};

exports.reorderCategories = async (req, res) => {
  try {
    const ids = Array.isArray(req.body.ids) ? req.body.ids.map(String) : null;
    if (!ids || ids.length === 0) throw badRequest('Provide an ordered list of category ids');
    if (ids.some((id) => !mongoose.isValidObjectId(id))) throw badRequest('One or more category ids are invalid');

    const docs = await Category.find({ _id: { $in: ids } }).select('_id parent level');
    if (docs.length !== ids.length) throw badRequest('One or more categories were not found');
    const first = docs[0];
    if (docs.some((doc) => doc.level !== first.level || String(doc.parent || '') !== String(first.parent || ''))) {
      throw badRequest('Only categories that share the same parent can be reordered together');
    }

    await Promise.all(
      ids.map((id, index) => Category.updateOne({ _id: id }, { $set: { order: (index + 1) * 10 } }))
    );
    const tree = await getCategoryTree({ includeInactive: true });
    res.json({ categories: tree });
  } catch (err) {
    return sendError(res, err);
  }
};
