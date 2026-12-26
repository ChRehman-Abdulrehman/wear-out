import { useEffect, useState } from 'react';
import api from '../../api';
import {
  categoryLabel,
  findSubcategory,
  findTopCategory,
  subcategoryLabel,
} from '../../categories';
import { useCategories } from '../../context/CategoryContext';
import { imgUrl } from '../../lib/img';
import { pricing } from '../../lib/pricing';
import ProductVariantsEditor from '../../components/ProductVariantsEditor';
import {
  buildProductFormData,
  categorySelectionPatch,
  createEmptyProductForm,
  productToForm,
  validateProductForm,
} from '../../lib/productForm';

function StarInput({ value, onChange }) {
  const [hover, setHover] = useState(0);
  return (
    <div className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          type="button"
          key={n}
          onClick={() => onChange(n === value ? 0 : n)}
          onMouseEnter={() => setHover(n)}
          onMouseLeave={() => setHover(0)}
          className={`text-2xl leading-none ${n <= (hover || value) ? 'text-gold' : 'text-slate-300'}`}
          aria-label={`${n} star`}
        >
          ★
        </button>
      ))}
      <span className="text-sm text-slate-500 ml-2">{value ? `${value} / 5` : 'Not rated'}</span>
    </div>
  );
}

export default function Products() {
  const { categories } = useCategories();
  const [products, setProducts] = useState([]);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(() => createEmptyProductForm(categories));
  const [msg, setMsg] = useState('');
  const [saving, setSaving] = useState(false);
  const [processingImages, setProcessingImages] = useState(false);

  const load = () => api.getProducts().then((r) => setProducts(r.products || r));
  useEffect(() => { load(); }, []);

  const selectedTop = findTopCategory(categories, form.category);
  const selectedSubcategory = selectedTop ? findSubcategory(selectedTop, form.subcategory) : null;

  const openAdd = () => { setEditing(null); setForm(createEmptyProductForm(categories)); setMsg(''); };
  const openEdit = (p) => {
    setEditing(p._id);
    setForm(productToForm(p, categories));
    setMsg('');
  };

  const onCategoryChange = (event) => {
    setForm((prev) => ({ ...prev, ...categorySelectionPatch(categories, event.target.value, '') }));
  };

  const onSubcategoryChange = (event) => {
    setForm((prev) => ({ ...prev, ...categorySelectionPatch(categories, prev.category, event.target.value) }));
  };

  const submit = async (e) => {
    e.preventDefault();
    if (processingImages) {
      setMsg('Error: Please wait for the selected images to finish optimizing');
      return;
    }
    const original = editing ? products.find((p) => p._id === editing) : null;
    const allowParentOnly = Boolean(original && original.category === form.category && !original.subcategory);
    const validationError = validateProductForm(form, categories, { allowParentOnly });
    if (validationError) {
      setMsg('Error: ' + validationError);
      return;
    }
    const fd = buildProductFormData(form, { includeSale: true });
    setSaving(true);
    try {
      if (editing) await api.updateProduct(editing, fd);
      else await api.createProduct(fd);
      setMsg(editing ? 'Updated successfully' : 'Added successfully');
      setEditing(null);
      setForm(createEmptyProductForm(categories));
      await load();
    } catch (err) {
      setMsg('Error: ' + (err?.response?.data?.message || err?.response?.data?.error || 'save failed'));
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id) => {
    if (!confirm('Delete this product?')) return;
    await api.deleteProduct(id);
    await load();
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-2xl font-semibold text-ink">Products</h1>
        <button className="btn-gold" onClick={openAdd}>+ Add Product</button>
      </div>
      {msg && <p className="text-sm text-gold-dark mb-3">{msg}</p>}

      {(editing !== undefined && form) && (
        <form onSubmit={submit} className="admin-surface p-5 mb-6 grid md:grid-cols-2 gap-3">
          <input className="input-field" placeholder="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          <input className="input-field" type="number" placeholder="Price (original)" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} required />
          <div>
            <label className="block text-sm text-slate-600 mb-1">Sale Price <span className="text-slate-400">(0 = no sale)</span></label>
            <div className="flex items-center gap-2">
              <input className="input-field" type="number" min="0" placeholder="Sale price" value={form.salePrice} onChange={(e) => setForm({ ...form, salePrice: e.target.value })} />
              {(() => {
                const orig = Number(form.price);
                const sale = Number(form.salePrice);
                if (orig > 0 && sale > 0 && sale < orig) {
                  const pct = Math.round((1 - sale / orig) * 100);
                  return <span className="shrink-0 text-xs font-bold uppercase tracking-wider text-white bg-red-600 border border-red-700 px-2 py-1.5 rounded">−{pct}% OFF</span>;
                }
                return <span className="shrink-0 text-xs text-slate-400">No discount</span>;
              })()}
            </div>
          </div>
          <div>
            <label className="block text-sm text-slate-600 mb-1">Sale Start <span className="text-slate-400">(optional)</span></label>
            <input className="input-field" type="datetime-local" value={form.saleStart} onChange={(e) => setForm({ ...form, saleStart: e.target.value })} />
          </div>
          <div>
            <label className="block text-sm text-slate-600 mb-1">Sale End <span className="text-slate-400">(optional)</span></label>
            <input className="input-field" type="datetime-local" value={form.saleEnd} onChange={(e) => setForm({ ...form, saleEnd: e.target.value })} />
          </div>
          <select aria-label="Category" className="input-field" value={form.category} onChange={onCategoryChange}>
            {categories.map((top) => (
              <option key={top.slug} value={top.value}>{top.label}</option>
            ))}
          </select>
          {selectedTop?.children?.length > 0 && (
            <select aria-label="Subcategory" className="input-field" value={form.subcategory} onChange={onSubcategoryChange}>
              <option value="">Select {selectedTop.label} subcategory</option>
              {selectedTop.children.map((child) => (
                <option key={child.slug} value={child.value}>{child.label}</option>
              ))}
            </select>
          )}
          <select aria-label="Gender" className="input-field" value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })}>
            {['Unisex', 'Male', 'Female'].map((g) => (
              <option key={g}>{g}</option>
            ))}
          </select>
          <div className="md:col-span-2">
            <label className="block text-sm text-slate-600 mb-1">Star Rating</label>
            <StarInput value={form.rating} onChange={(r) => setForm({ ...form, rating: r })} />
          </div>
          <textarea className="input-field md:col-span-2" placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          <div className="md:col-span-2 grid md:grid-cols-2 gap-3">
            <label className="text-sm text-slate-600">
              <span className="mb-1 block">Virtual Try-On garment GLB URL <span className="text-slate-400">(admin only, optional)</span></span>
              <input
                className="input-field"
                placeholder={selectedSubcategory?.tryOnAssetUrl || selectedTop?.tryOnAssetUrl || 'https://.../garment.glb'}
                value={form.tryOnAssetUrl}
                onChange={(e) => setForm({ ...form, tryOnAssetUrl: e.target.value })}
              />
              <span className="mt-1 block text-[11px] text-slate-400">
                Overrides the category default{selectedSubcategory?.tryOnAssetUrl ? ` (${selectedSubcategory.tryOnAssetUrl})` : selectedTop?.tryOnAssetUrl ? ` (${selectedTop.tryOnAssetUrl})` : ''}.
              </span>
            </label>
            <label className="text-sm text-slate-600">
              <span className="mb-1 block">Track Suit bottom GLB URL <span className="text-slate-400">(optional)</span></span>
              <input
                className="input-field"
                placeholder={selectedSubcategory?.tryOnBottomAssetUrl || 'https://.../bottom.glb'}
                value={form.tryOnBottomAssetUrl}
                onChange={(e) => setForm({ ...form, tryOnBottomAssetUrl: e.target.value })}
              />
              <span className="mt-1 block text-[11px] text-slate-400">
                Used for Track Suit bottom layer when the category defines a secondary slot.
              </span>
            </label>
          </div>
          <ProductVariantsEditor
            form={form}
            onPatch={(patch) => setForm((prev) => ({ ...prev, ...patch }))}
            onProcessingChange={setProcessingImages}
            disabled={saving}
          />
          <label className="text-sm text-slate-600">
            <span className="mb-1 block">Stock count (0 = unlimited / not tracked)</span>
            <input type="number" min="0" className="input-field" value={form.stock} onChange={(e) => setForm({ ...form, stock: Number(e.target.value) })} />
          </label>
          <label className="flex items-center gap-2 text-sm text-slate-600">
            <input type="checkbox" checked={form.inStock} onChange={(e) => setForm({ ...form, inStock: e.target.checked })} /> In Stock
          </label>
          <label className="flex items-center gap-2 text-sm text-slate-600">
            <input type="checkbox" checked={form.featured} onChange={(e) => setForm({ ...form, featured: e.target.checked })} /> Featured
          </label>
          <div className="md:col-span-2 flex gap-3">
            <button type="submit" className="btn-gold" disabled={saving || processingImages}>
              {saving ? 'Saving...' : processingImages ? 'Optimizing images...' : 'Save'}
            </button>
            <button type="button" className="btn-outline" disabled={saving || processingImages} onClick={() => { setEditing(null); setForm(createEmptyProductForm(categories)); setMsg(''); }}>
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="admin-surface overflow-hidden">
        <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-slate-500">
            <tr>
              <th className="text-left p-3">Images</th>
              <th className="text-left p-3">Name</th>
              <th className="text-left p-3">Category</th>
              <th className="text-left p-3">Gender</th>
              <th className="text-left p-3">Price</th>
              <th className="text-left p-3">Stock</th>
              <th className="text-left p-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {products.map((p) => (
              <tr key={p._id} className="border-t border-slate-100">
                <td className="p-3">
                  {p.image ? (
                    <div className="flex items-center gap-1">
                      <img src={imgUrl(p.image)} alt={p.name} className="h-12 w-10 object-cover rounded" />
                      {p.images && p.images.length > 1 && (
                        <span className="text-[10px] text-slate-400">+{p.images.length - 1}</span>
                      )}
                    </div>
                  ) : (
                    <span className="text-slate-300">—</span>
                  )}
                </td>
                <td className="p-3 text-ink font-medium">{p.name}</td>
                <td className="p-3 text-slate-500">
                  {categoryLabel(p.category, categories)}
                  {p.subcategory ? ` / ${subcategoryLabel(p.category, p.subcategory, categories)}` : ''}
                </td>
                <td className="p-3 text-slate-500">{p.gender || 'Unisex'}</td>
                <td className="p-3 text-ink">
                  {(() => {
                    const pr = pricing(p);
                    return (
                      <span className="flex flex-col">
                        <span>Rs {pr.current.toLocaleString()}</span>
                        {pr.onSale && (
                          <span className="text-[10px] text-red-600 font-semibold">
                            <s className="text-slate-400 mr-1">Rs {pr.price.toLocaleString()}</s> −{pr.discountPct}%
                          </span>
                        )}
                      </span>
                    );
                  })()}
                </td>
                <td className="p-3">
                  {p.inStock ? (
                    <span className="text-xs text-green-600 bg-green-50 px-2 py-0.5 rounded">
                      In Stock{Number(p.stock) > 0 ? ` (${Number(p.stock)})` : ''}
                    </span>
                  ) : (
                    <span className="text-xs text-red-500 bg-red-50 px-2 py-0.5 rounded">Out</span>
                  )}
                </td>
                <td className="p-3 space-x-2">
                  <button className="text-gold-dark hover:underline" onClick={() => openEdit(p)}>Edit</button>
                  <button className="text-red-500 hover:underline" onClick={() => remove(p._id)}>Remove</button>
                </td>
              </tr>
            ))}
            {products.length === 0 && (
              <tr><td colSpan="7" className="p-4 text-center text-slate-400">No products yet.</td></tr>
            )}
          </tbody>
        </table>
        </div>
      </div>
    </div>
  );
}
