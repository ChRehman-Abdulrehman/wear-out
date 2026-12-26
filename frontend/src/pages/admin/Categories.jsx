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
  { value: 'none', label: 'None' },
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

function parentIdOf(node) {
  if (!node?.parent) return '';
  return typeof node.parent === 'object' ? String(node.parent._id || '') : String(node.parent);
}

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
  const selectedParent = useMemo(
    () => tree.find((top) => String(top._id) === String(form.parent)) || null,
    [tree, form.parent]
  );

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

  const patchTreeNode = (id, patch) => {
    setTree((prev) => prev.map((top) => {
      if (String(top._id) === String(id)) return { ...top, ...patch };
      return {
        ...top,
        children: (top.children || []).map((child) => (
          String(child._id) === String(id) ? { ...child, ...patch } : child
        )),
      };
    }));
  };

  const toggleActive = async (node) => {
    setError('');
    setMsg('');
    const nextActive = !(node.isActive !== false);
    const previousTree = tree;
    const label = `${node.name} ${nextActive ? 'activated' : 'deactivated'}`;
    patchTreeNode(node._id, { isActive: nextActive });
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
    const anchorId = String(siblings[0]._id);
    setTree((prev) => {
      if (prev.some((top) => String(top._id) === anchorId)) return reordered;
      return prev.map((top) => (
        (top.children || []).some((child) => String(child._id) === anchorId)
          ? { ...top, children: reordered }
          : top
      ));
    });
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

  return (
    <div>
      <div className="flex flex-wrap justify-between items-center gap-3 mb-4">
        <div>
          <h1 className="text-2xl font-semibold text-ink">Categories</h1>
          <p className="text-sm text-slate-500 mt-1">
            Manage storefront categories, subcategories, sizes, try-on behavior and SEO content.
          </p>
        </div>
        <button type="button" className="btn-gold" onClick={openAddTop}>+ Add Category</button>
      </div>

      {msg && <p className="text-sm text-gold-dark mb-3" role="status">{msg}</p>}
      {error && <p className="text-sm text-red-600 mb-3" role="alert">{error}</p>}

      {formOpen && (
        <form onSubmit={save} className="admin-surface p-5 mb-6 grid md:grid-cols-2 gap-3">
          <div className="md:col-span-2 flex items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-ink">
              {editingId ? `Edit category: ${form.name || '…'}` : isChildMode ? `Add subcategory to ${selectedParent?.label || selectedParent?.name || 'parent'}` : 'Add top-level category'}
            </h2>
            <button type="button" className="text-sm text-slate-500 hover:text-ink" onClick={closeForm}>Close</button>
          </div>

          {!editingId && (
            <label className="text-sm text-slate-600">
              <span className="mb-1 block">Parent</span>
              <select
                className="input-field"
                value={form.parent}
                onChange={(e) => setField('parent', e.target.value)}
                disabled={Boolean(editingParentId)}
              >
                <option value="">Top-level category</option>
                {tree.filter((top) => top.level !== 1).map((top) => (
                  <option key={top._id || top.slug} value={String(top._id)}>{top.label || top.name}</option>
                ))}
              </select>
            </label>
          )}

          <label className="text-sm text-slate-600">
            <span className="mb-1 block">Name *</span>
            <input className="input-field" value={form.name} onChange={(e) => setField('name', e.target.value)} maxLength={80} required />
          </label>
          <label className="text-sm text-slate-600">
            <span className="mb-1 block">Slug <span className="text-slate-400">(leave blank to generate from name)</span></span>
            <input className="input-field" value={form.slug} onChange={(e) => setField('slug', e.target.value)} placeholder="e.g. track-suit" />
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
              <option value="bottom">Bottom (for track suits)</option>
            </select>
          </label>
          <label className="text-sm text-slate-600">
            <span className="mb-1 block">Try-on garment GLB URL <span className="text-slate-400">(optional)</span></span>
            <input className="input-field" value={form.tryOnAssetUrl} onChange={(e) => setField('tryOnAssetUrl', e.target.value)} placeholder="/assets/tryon/hoodie.glb" />
          </label>
          <label className="text-sm text-slate-600">
            <span className="mb-1 block">Try-on bottom GLB URL <span className="text-slate-400">(optional)</span></span>
            <input className="input-field" value={form.tryOnBottomAssetUrl} onChange={(e) => setField('tryOnBottomAssetUrl', e.target.value)} placeholder="/assets/tryon/trouser.glb" />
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
            const topParentId = '';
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
                    {rowActions(top, topParentId, tree, topIndex)}
                    <button type="button" className="btn-outline !py-1.5" onClick={() => openAddChild(top)}>
                      + Subcategory
                    </button>
                  </div>
                </div>

                {children.length === 0 ? (
                  <p className="px-4 py-3 text-xs text-slate-400">No subcategories.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="bg-slate-50 text-slate-500">
                        <tr>
                          <th className="text-left p-3">Subcategory</th>
                          <th className="text-left p-3">Value</th>
                          <th className="text-left p-3">Sizes</th>
                          <th className="text-left p-3">Try-on</th>
                          <th className="text-left p-3">Status</th>
                          <th className="text-left p-3">Order</th>
                          <th className="text-left p-3">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {children.map((child, childIndex) => (
                          <tr key={child._id || child.slug} className="border-t border-slate-100">
                            <td className="p-3 text-ink font-medium">
                              <div>{child.label || child.name}</div>
                              <div className="text-xs text-slate-400">/{top.slug}/{child.slug}/</div>
                            </td>
                            <td className="p-3 text-slate-500"><code>{child.value}</code></td>
                            <td className="p-3 text-slate-500">
                              {child.sizeMode === 'inherit' ? 'Inherited' : `${child.sizeMode}${child.sizes?.length ? ` (${child.sizes.length})` : ''}`}
                            </td>
                            <td className="p-3 text-slate-500">
                              {child.tryOnSlot === 'none' ? '—' : `${child.tryOnSlot} L${child.tryOnLayer || 1}${child.tryOnSecondarySlot && child.tryOnSecondarySlot !== 'none' ? ` + ${child.tryOnSecondarySlot}` : ''}`}
                            </td>
                            <td className="p-3">
                              {child.isActive === false ? (
                                <span className="text-xs bg-slate-100 text-slate-500 px-2 py-0.5 rounded">Inactive</span>
                              ) : (
                                <span className="text-xs bg-green-50 text-green-700 px-2 py-0.5 rounded">Active</span>
                              )}
                            </td>
                            <td className="p-3 text-slate-500">{child.order}</td>
                            <td className="p-3">
                              {rowActions(child, String(top._id), children, childIndex)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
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
