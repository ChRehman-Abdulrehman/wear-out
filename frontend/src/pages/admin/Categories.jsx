import { useEffect, useMemo, useState } from 'react';
import api from '../../api';
import { normalizeCategoryTree } from '../../categories';
import { useCategories } from '../../context/CategoryContext';

const SIZE_MODES_TOP = [
  { value: 'legacy', label: 'Legacy (letters + 10–60)' },
  { value: 'letter', label: 'Letter (S–XXL)' },
  { value: 'numeric', label: 'Numeric (20–42)' },
  { value: 'custom', label: 'Custom' },
];
const SIZE_MODES_CHILD = [{ value: 'inherit', label: 'Inherit from parent' }, ...SIZE_MODES_TOP];
const TRY_ON_SLOTS = [
  { value: 'none', label: 'Inherit / None' },
  { value: 'top', label: 'Top' },
  { value: 'bottom', label: 'Bottom' },
  { value: 'full', label: 'Full body' },
  { value: 'shoes', label: 'Shoes' },
  { value: 'head', label: 'Head' },
  { value: 'accessory', label: 'Accessory' },
];
const NAV_GROUPS = [
  { value: 'main', label: 'Main navigation' },
  { value: 'accessories', label: 'Accessories dropdown' },
];

const EMPTY_FORM = {
  parent: '',
  name: '',
  slug: '',
  value: '',
  navGroup: 'main',
  showInNav: true,
  order: '',
  isActive: true,
  sizeMode: 'legacy',
  sizes: '',
  tryOnSlot: 'none',
  tryOnLayer: 1,
  tryOnSecondarySlot: 'none',
  tryOnAssetUrl: '',
  tryOnBottomAssetUrl: '',
  seoTitle: '',
  seoDescription: '',
  h1: '',
  intro: '',
};

function formFromNode(node, parentId = '') {
  return {
    parent: parentId,
    name: node.name || node.label || '',
    slug: node.slug || '',
    value: node.value || '',
    navGroup: node.navGroup || 'main',
    showInNav: node.showInNav !== false,
    order: node.order ?? '',
    isActive: node.isActive !== false,
    sizeMode: node.sizeMode || (parentId ? 'inherit' : 'legacy'),
    sizes: Array.isArray(node.sizes) ? node.sizes.join(', ') : '',
    tryOnSlot: node.tryOnSlot || 'none',
    tryOnLayer: node.tryOnLayer || 1,
    tryOnSecondarySlot: node.tryOnSecondarySlot || 'none',
    tryOnAssetUrl: node.tryOnAssetUrl || '',
    tryOnBottomAssetUrl: node.tryOnBottomAssetUrl || '',
    seoTitle: node.seoTitle || '',
    seoDescription: node.seoDescription || '',
    h1: node.h1 || '',
    intro: node.intro || '',
  };
}

function swap(list, index, direction) {
  const target = index + direction;
  if (target < 0 || target >= list.length) return list;
  const next = [...list];
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}

function findTreeNode(nodes, id) {
  for (const node of nodes || []) {
    if (String(node._id) === String(id)) return node;
    const nested = findTreeNode(node.children || [], id);
    if (nested) return nested;
  }
  return null;
}

function replaceNode(nodes, id, patch) {
  return (nodes || []).map((node) => {
    if (String(node._id) === String(id)) return { ...node, ...patch };
    if (!node.children?.length) return node;
    return { ...node, children: replaceNode(node.children, id, patch) };
  });
}

function reorderTree(nodes, siblingIds, reordered) {
  const ids = new Set(siblingIds.map(String));
  if (
    (nodes || []).length === siblingIds.length &&
    nodes.every((node) => ids.has(String(node._id)))
  ) {
    return reordered;
  }
  return (nodes || []).map((node) => {
    if (!node.children?.length) return node;
    return { ...node, children: reorderTree(node.children, siblingIds, reordered) };
  });
}

export default function Categories() {
  const { refresh } = useCategories();
  const [tree, setTree] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [editingParentId, setEditingParentId] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const data = await api.adminGetCategories();
      setTree(normalizeCategoryTree(data.categories));
    } catch (err) {
      setError(err?.response?.data?.message || 'Could not load categories');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const isChildMode = Boolean(form.parent);
  const parentNode = useMemo(
    () => (form.parent ? findTreeNode(tree, form.parent) : null),
    [tree, form.parent]
  );
  const parentLevel = parentNode ? Number(parentNode.level) || 0 : form.parent ? 0 : -1;

  const categoryCounts = useMemo(() => {
    let tops = 0;
    let children = 0;
    let grandchildren = 0;
    for (const top of tree) {
      tops += 1;
      for (const child of top.children || []) {
        children += 1;
        grandchildren += (child.children || []).length;
      }
    }
    return { tops, children, grandchildren };
  }, [tree]);

  const openAddTop = () => {
    setEditingId(null);
    setEditingParentId('');
    setForm({ ...EMPTY_FORM });
    setFormOpen(true);
    setMsg('');
    setError('');
  };

  const openAddChild = (top) => {
    setEditingId(null);
    setEditingParentId(String(top._id));
    setForm({
      ...EMPTY_FORM,
      parent: String(top._id),
      navGroup: top.navGroup || 'main',
      sizeMode: 'inherit',
      tryOnLayer: 1,
    });
    setFormOpen(true);
    setMsg('');
    setError('');
  };

  const openAddGrandchild = (top, child) => {
    setEditingId(null);
    setEditingParentId(String(child._id));
    setForm({
      ...EMPTY_FORM,
      parent: String(child._id),
      navGroup: top.navGroup || 'main',
      sizeMode: 'inherit',
      tryOnLayer: 1,
    });
    setFormOpen(true);
    setMsg('');
    setError('');
  };

  const openEdit = (node, parentId = '') => {
    setEditingId(node._id);
    setEditingParentId(parentId);
    setForm(formFromNode(node, parentId));
    setFormOpen(true);
    setMsg('');
    setError('');
  };

  const closeForm = () => {
    setFormOpen(false);
    setEditingId(null);
    setEditingParentId('');
    setForm(EMPTY_FORM);
  };

  const setField = (field, value) => setForm((prev) => ({ ...prev, [field]: value }));

  const onParentChange = (value) => {
    setForm((prev) => {
      if (!value) {
        return { ...prev, parent: '', sizeMode: prev.sizeMode === 'inherit' ? 'legacy' : prev.sizeMode };
      }
      const nextParent = findTreeNode(tree, value);
      if (nextParent?.level === 0) {
        return {
          ...prev,
          parent: value,
          navGroup: nextParent.navGroup || prev.navGroup,
          sizeMode: 'inherit',
          tryOnSlot: 'none',
          tryOnSecondarySlot: 'none',
          tryOnLayer: 1,
        };
      }
      const top = tree.find((item) => (item.children || []).some((c) => String(c._id) === String(value)));
      return {
        ...prev,
        parent: value,
        navGroup: top?.navGroup || prev.navGroup,
        sizeMode: 'inherit',
        tryOnSlot: 'none',
        tryOnSecondarySlot: 'none',
        tryOnLayer: 1,
      };
    });
  };

  const buildPayload = () => {
    const payload = {
      name: form.name.trim(),
      slug: form.slug.trim(),
      isActive: form.isActive,
      sizeMode: form.sizeMode,
      sizes: form.sizes
        .split(',')
        .map((size) => size.trim())
        .filter(Boolean),
      tryOnSlot: form.tryOnSlot,
      tryOnLayer: Number(form.tryOnLayer) || 1,
      tryOnSecondarySlot: form.tryOnSecondarySlot,
      tryOnAssetUrl: form.tryOnAssetUrl.trim(),
      tryOnBottomAssetUrl: form.tryOnBottomAssetUrl.trim(),
      seoTitle: form.seoTitle.trim(),
      seoDescription: form.seoDescription.trim(),
      h1: form.h1.trim(),
      intro: form.intro.trim(),
    };
    if (form.value.trim()) payload.value = form.value.trim();
    if (form.order !== '' && form.order !== null) payload.order = Number(form.order);

    if (!isChildMode) {
      payload.navGroup = form.navGroup;
      payload.showInNav = form.showInNav;
    }
    if (!editingId) {
      payload.parent = form.parent || null;
    }
    return payload;
  };

  const save = async (event) => {
    event.preventDefault();
    setSaving(true);
    setMsg('');
    setError('');
    try {
      if (editingId) await api.adminUpdateCategory(editingId, buildPayload());
      else await api.adminCreateCategory(buildPayload());
      setMsg(editingId ? 'Category updated' : 'Category created');
      closeForm();
      await Promise.all([load(), refresh()]);
    } catch (err) {
      setError(err?.response?.data?.message || 'Could not save category');
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (node) => {
    setError('');
    setMsg('');
    const nextActive = !(node.isActive !== false);
    const previousTree = tree;
    const label = `${node.name} ${nextActive ? 'activated' : 'deactivated'}`;
    setTree((prev) => replaceNode(prev, node._id, { isActive: nextActive }));
    setMsg(label);
    try {
      await api.adminUpdateCategory(node._id, { isActive: nextActive });
      await refresh();
    } catch (err) {
      setTree(previousTree);
      setMsg('');
      setError(err?.response?.data?.message || 'Could not update status');
    }
  };

  const remove = async (node) => {
    if (!confirm(`Delete "${node.name}"?`)) return;
    setError('');
    setMsg('');
    try {
      await api.adminDeleteCategory(node._id);
      setMsg(`${node.name} deleted`);
      if (editingId === node._id) closeForm();
      await Promise.all([load(), refresh()]);
    } catch (err) {
      setError(err?.response?.data?.message || 'Could not delete category');
    }
  };

  const moveSiblings = async (siblings, index, direction) => {
    if (!siblings.every((item) => item._id)) return;
    const reordered = swap(siblings, index, direction);
    if (reordered === siblings) return;
    setError('');
    setMsg('');
    const previousTree = tree;
    const siblingIds = siblings.map((item) => item._id);
    setTree((prev) => reorderTree(prev, siblingIds, reordered));
    setMsg('Category order updated');
    try {
      await api.adminReorderCategories(reordered.map((item) => item._id));
      await refresh();
    } catch (err) {
      setTree(previousTree);
      setMsg('');
      setError(err?.response?.data?.message || 'Could not reorder categories');
    }
  };

  const rowActions = (node, parentId, siblings, index) => (
    <div className="flex flex-wrap items-center gap-2">
      <button type="button" className="text-gold-dark hover:underline" onClick={() => openEdit(node, parentId)}>
        Edit
      </button>
      <button type="button" className="text-slate-600 hover:underline" onClick={() => toggleActive(node)}>
        {node.isActive !== false ? 'Deactivate' : 'Activate'}
      </button>
      {node.isSystem ? (
        <span className="text-xs text-slate-400" title="Default categories can be deactivated or renamed, not deleted">System</span>
      ) : (
        <button type="button" className="text-red-500 hover:underline" onClick={() => remove(node)}>
          Delete
        </button>
      )}
      <button
        type="button"
        className="text-slate-500 hover:text-ink disabled:opacity-30"
        disabled={index === 0 || !siblings.every((item) => item._id)}
        onClick={() => moveSiblings(siblings, index, -1)}
        aria-label={`Move ${node.name} up`}
      >
        ↑
      </button>
      <button
        type="button"
        className="text-slate-500 hover:text-ink disabled:opacity-30"
        disabled={index === siblings.length - 1 || !siblings.every((item) => item._id)}
        onClick={() => moveSiblings(siblings, index, 1)}
        aria-label={`Move ${node.name} down`}
      >
        ↓
      </button>
    </div>
  );

  const statusBadge = (node) =>
    node.isActive === false ? (
      <span className="text-xs bg-slate-100 text-slate-500 px-2 py-0.5 rounded">Inactive</span>
    ) : (
      <span className="text-xs bg-green-50 text-green-700 px-2 py-0.5 rounded">Active</span>
    );

  const tryOnSummary = (node) => {
    if (!node.tryOnSlot || node.tryOnSlot === 'none') return 'Inherited';
    return `${node.tryOnSlot} L${node.tryOnLayer || 1}${
      node.tryOnSecondarySlot && node.tryOnSecondarySlot !== 'none' ? ` + ${node.tryOnSecondarySlot}` : ''
    }`;
  };

  const sizeSummary = (node) =>
    node.sizeMode === 'inherit' ? 'Inherited' : `${node.sizeMode}${node.sizes?.length ? ` (${node.sizes.length})` : ''}`;

  const nodeLevel = parentLevel + 1;
  const levelLabel = nodeLevel >= 2 ? 'sub-subcategory' : nodeLevel === 1 ? 'subcategory' : 'category';
  const formTitle = editingId
    ? `Edit ${levelLabel}: ${form.name || '…'}`
    : parentLevel === 1
      ? `Add sub-subcategory to ${parentNode?.label || parentNode?.name || '…'}`
      : parentLevel === 0
        ? `Add subcategory to ${parentNode?.label || parentNode?.name || '…'}`
        : 'Add top-level category';

  return (
    <div>
      <div className="flex flex-wrap justify-between items-center gap-3 mb-4">
        <div>
          <h1 className="text-2xl font-semibold text-ink">Categories</h1>
          <p className="text-sm text-slate-500 mt-1">
            Manage storefront categories, subcategories, sub-subcategories, sizes, try-on behavior and SEO content.
          </p>
          {!loading && tree.length > 0 && (
            <p className="text-xs text-slate-400 mt-1">
              {categoryCounts.tops} top-level · {categoryCounts.children} subcategories · {categoryCounts.grandchildren} sub-subcategories
            </p>
          )}
        </div>
        <button type="button" className="btn-gold" onClick={openAddTop}>+ Add Category</button>
      </div>

      {msg && <p className="text-sm text-gold-dark mb-3" role="status">{msg}</p>}
      {error && <p className="text-sm text-red-600 mb-3" role="alert">{error}</p>}

      {formOpen && (
        <form onSubmit={save} className="admin-surface p-5 mb-6 grid md:grid-cols-2 gap-3">
          <div className="md:col-span-2 flex items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-ink">{formTitle}</h2>
            <button type="button" className="text-sm text-slate-500 hover:text-ink" onClick={closeForm}>Close</button>
          </div>

          {!editingId && (
            <label className="text-sm text-slate-600 md:col-span-2">
              <span className="mb-1 block">Parent</span>
              <select
                className="input-field"
                value={form.parent}
                onChange={(e) => onParentChange(e.target.value)}
                disabled={Boolean(editingParentId)}
              >
                <option value="">Top-level category</option>
                {tree.map((top) => (
                  <optgroup key={top._id || top.slug} label={top.label || top.name}>
                    <option value={String(top._id)}>{top.label || top.name} (top-level)</option>
                    {(top.children || []).map((child) => (
                      <option key={child._id || child.slug} value={String(child._id)}>
                        ↳ {child.label || child.name} (subcategory)
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
              <span className="mt-1 block text-[11px] text-slate-400">
                {parentLevel === 1
                  ? 'Creates a sub-subcategory (third level) under the selected subcategory. Sub-subcategories cannot have children.'
                  : parentLevel === 0
                    ? 'Creates a subcategory under the selected top-level category. Pick a subcategory above to create a third-level sub-subcategory instead.'
                    : 'Leave as top-level, or pick a category or subcategory as the parent.'}
              </span>
            </label>
          )}

          <label className="text-sm text-slate-600">
            <span className="mb-1 block">Name *</span>
            <input className="input-field" value={form.name} onChange={(e) => setField('name', e.target.value)} maxLength={80} required />
          </label>
          <label className="text-sm text-slate-600">
            <span className="mb-1 block">Slug <span className="text-slate-400">(leave blank to generate from name)</span></span>
            <input className="input-field" value={form.slug} onChange={(e) => setField('slug', e.target.value)} placeholder="e.g. crew-neck" />
          </label>
          <label className="text-sm text-slate-600">
            <span className="mb-1 block">Product value <span className="text-slate-400">(leave blank for default)</span></span>
            <input className="input-field" value={form.value} onChange={(e) => setField('value', e.target.value)} maxLength={80} />
            <span className="mt-1 block text-[11px] text-slate-400">
              Stored on products. Changing a value is blocked while products still use it.
            </span>
          </label>

          {!isChildMode && (
            <>
              <label className="text-sm text-slate-600">
                <span className="mb-1 block">Navigation group</span>
                <select className="input-field" value={form.navGroup} onChange={(e) => setField('navGroup', e.target.value)}>
                  {NAV_GROUPS.map((group) => <option key={group.value} value={group.value}>{group.label}</option>)}
                </select>
              </label>
              <label className="flex items-center gap-2 text-sm text-slate-600 pt-6">
                <input type="checkbox" checked={form.showInNav} onChange={(e) => setField('showInNav', e.target.checked)} />
                Show in navigation
              </label>
            </>
          )}

          <label className="text-sm text-slate-600">
            <span className="mb-1 block">Order</span>
            <input className="input-field" type="number" min="0" step="1" value={form.order} onChange={(e) => setField('order', e.target.value)} placeholder="Auto" />
          </label>
          <label className="flex items-center gap-2 text-sm text-slate-600 pt-6">
            <input type="checkbox" checked={form.isActive} onChange={(e) => setField('isActive', e.target.checked)} />
            Active (visible on storefront)
          </label>

          <label className="text-sm text-slate-600">
            <span className="mb-1 block">Size mode</span>
            <select className="input-field" value={form.sizeMode} onChange={(e) => setField('sizeMode', e.target.value)}>
              {(isChildMode ? SIZE_MODES_CHILD : SIZE_MODES_TOP).map((mode) => (
                <option key={mode.value} value={mode.value}>{mode.label}</option>
              ))}
            </select>
          </label>
          <label className="text-sm text-slate-600">
            <span className="mb-1 block">Sizes <span className="text-slate-400">(comma separated; blank = defaults)</span></span>
            <input
              className="input-field"
              value={form.sizes}
              onChange={(e) => setField('sizes', e.target.value)}
              placeholder={form.sizeMode === 'numeric' ? '28, 30, 32, …' : 'S, M, L, XL, XXL'}
              disabled={form.sizeMode === 'inherit' || form.sizeMode === 'legacy'}
            />
            <span className="mt-1 block text-[11px] text-slate-400">
              {form.sizeMode === 'letter' && 'Blank uses S, M, L, XL, XXL.'}
              {form.sizeMode === 'numeric' && 'Blank uses 20–42.'}
              {form.sizeMode === 'custom' && 'Custom mode requires at least one size.'}
              {form.sizeMode === 'inherit' && 'Inherits the parent category sizes.'}
              {form.sizeMode === 'legacy' && 'Legacy allows S–XL plus numeric 10–60.'}
            </span>
          </label>

          <div className="md:col-span-2 border-t border-slate-100 pt-3">
            <p className="text-xs text-slate-400">
              {isChildMode
                ? 'Try-on, asset and SEO fields are optional at this level. Leave try-on as Inherit / None to use the parent category.'
                : 'Try-on settings apply to this category and are inherited by its subcategories unless overridden.'}
            </p>
          </div>

          <label className="text-sm text-slate-600">
            <span className="mb-1 block">Try-on slot</span>
            <select className="input-field" value={form.tryOnSlot} onChange={(e) => setField('tryOnSlot', e.target.value)}>
              {TRY_ON_SLOTS.map((slot) => <option key={slot.value} value={slot.value}>{slot.label}</option>)}
            </select>
          </label>
          <label className="text-sm text-slate-600">
            <span className="mb-1 block">Try-on layer (1 = inner, 3 = outer)</span>
            <select className="input-field" value={form.tryOnLayer} onChange={(e) => setField('tryOnLayer', e.target.value)}>
              {[1, 2, 3].map((layer) => <option key={layer} value={layer}>{layer}</option>)}
            </select>
          </label>
          <label className="text-sm text-slate-600">
            <span className="mb-1 block">Secondary try-on slot</span>
            <select className="input-field" value={form.tryOnSecondarySlot} onChange={(e) => setField('tryOnSecondarySlot', e.target.value)}>
              <option value="none">None</option>
              <option value="bottom">Bottom (for tracksuits)</option>
            </select>
          </label>
          <label className="text-sm text-slate-600">
            <span className="mb-1 block">Try-on garment GLB URL <span className="text-slate-400">(optional)</span></span>
            <input className="input-field" value={form.tryOnAssetUrl} onChange={(e) => setField('tryOnAssetUrl', e.target.value)} placeholder="/assets/tryon/garment.glb" />
          </label>
          <label className="text-sm text-slate-600">
            <span className="mb-1 block">Try-on bottom GLB URL <span className="text-slate-400">(optional)</span></span>
            <input className="input-field" value={form.tryOnBottomAssetUrl} onChange={(e) => setField('tryOnBottomAssetUrl', e.target.value)} placeholder="/assets/tryon/bottom.glb" />
          </label>

          <label className="md:col-span-2 text-sm text-slate-600">
            <span className="mb-1 block">SEO title <span className="text-slate-400">(up to 160 characters)</span></span>
            <input className="input-field" value={form.seoTitle} onChange={(e) => setField('seoTitle', e.target.value)} maxLength={160} />
          </label>
          <label className="md:col-span-2 text-sm text-slate-600">
            <span className="mb-1 block">SEO description <span className="text-slate-400">(up to 320 characters)</span></span>
            <textarea className="input-field" value={form.seoDescription} onChange={(e) => setField('seoDescription', e.target.value)} maxLength={320} />
          </label>
          <label className="text-sm text-slate-600">
            <span className="mb-1 block">H1 heading override</span>
            <input className="input-field" value={form.h1} onChange={(e) => setField('h1', e.target.value)} maxLength={160} />
          </label>
          <label className="text-sm text-slate-600">
            <span className="mb-1 block">Intro text</span>
            <textarea className="input-field" value={form.intro} onChange={(e) => setField('intro', e.target.value)} maxLength={1000} />
          </label>

          <div className="md:col-span-2 flex gap-3">
            <button type="submit" className="btn-gold" disabled={saving}>{saving ? 'Saving...' : 'Save Category'}</button>
            <button type="button" className="btn-outline" onClick={closeForm} disabled={saving}>Cancel</button>
          </div>
        </form>
      )}

      {loading && tree.length === 0 ? (
        <p className="text-slate-400">Loading categories...</p>
      ) : tree.length === 0 ? (
        <div className="admin-surface p-6 text-center text-slate-500">No categories yet. Add your first category.</div>
      ) : (
        <div className="space-y-4">
          {tree.map((top, topIndex) => {
            const children = top.children || [];
            return (
              <section key={top._id || top.slug} className="admin-surface overflow-hidden">
                <div className="p-4 border-b border-slate-100 flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-lg font-semibold text-ink">{top.label || top.name}</h2>
                      {top.isActive === false && (
                        <span className="text-xs bg-slate-100 text-slate-500 px-2 py-0.5 rounded">Inactive</span>
                      )}
                      {top.isSystem && (
                        <span className="text-xs bg-gold/10 text-gold-dark px-2 py-0.5 rounded">System</span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                      /{top.slug}/ · value <code>{top.value}</code> · sizes <code>{top.sizeMode}</code> · {top.navGroup} · order {top.order}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    {rowActions(top, '', tree, topIndex)}
                    <button type="button" className="btn-outline !py-1.5" onClick={() => openAddChild(top)}>
                      + Subcategory
                    </button>
                  </div>
                </div>

                {children.length === 0 ? (
                  <p className="px-4 py-3 text-xs text-slate-400">No subcategories.</p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {children.map((child, childIndex) => {
                      const grandchildren = child.children || [];
                      return (
                        <div key={child._id || child.slug} className="p-4">
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <h3 className="text-sm font-semibold text-ink">{child.label || child.name}</h3>
                                {statusBadge(child)}
                                {child.isSystem && (
                                  <span className="text-xs bg-gold/10 text-gold-dark px-2 py-0.5 rounded">System</span>
                                )}
                              </div>
                              <p className="text-xs text-slate-500 mt-1">
                                /{top.slug}/{child.slug}/ · value <code>{child.value}</code> · sizes <code>{sizeSummary(child)}</code> · try-on {tryOnSummary(child)} · order {child.order}
                              </p>
                            </div>
                            <div className="flex flex-wrap items-center gap-3">
                              {rowActions(child, String(top._id), children, childIndex)}
                              <button type="button" className="btn-outline !py-1.5" onClick={() => openAddGrandchild(top, child)}>
                                + Sub-subcategory
                              </button>
                            </div>
                          </div>

                          {grandchildren.length > 0 && (
                            <div className="mt-3 ml-3 border-l-2 border-slate-200 pl-4">
                              <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                                Sub-subcategories ({grandchildren.length})
                              </p>
                              <div className="overflow-x-auto">
                                <table className="w-full text-sm">
                                  <thead className="bg-slate-50 text-slate-500">
                                    <tr>
                                      <th className="text-left p-2">Sub-subcategory</th>
                                      <th className="text-left p-2">Value</th>
                                      <th className="text-left p-2">Sizes</th>
                                      <th className="text-left p-2">Try-on</th>
                                      <th className="text-left p-2">Status</th>
                                      <th className="text-left p-2">Order</th>
                                      <th className="text-left p-2">Actions</th>
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {grandchildren.map((grandchild, grandIndex) => (
                                      <tr key={grandchild._id || grandchild.slug} className="border-t border-slate-100">
                                        <td className="p-2 text-ink font-medium">
                                          <div>{grandchild.label || grandchild.name}</div>
                                          <div className="text-xs text-slate-400">/{top.slug}/{child.slug}/{grandchild.slug}/</div>
                                        </td>
                                        <td className="p-2 text-slate-500"><code>{grandchild.value}</code></td>
                                        <td className="p-2 text-slate-500">{sizeSummary(grandchild)}</td>
                                        <td className="p-2 text-slate-500">{tryOnSummary(grandchild)}</td>
                                        <td className="p-2">{statusBadge(grandchild)}</td>
                                        <td className="p-2 text-slate-500">{grandchild.order}</td>
                                        <td className="p-2">
                                          {rowActions(grandchild, String(child._id), grandchildren, grandIndex)}
                                        </td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
