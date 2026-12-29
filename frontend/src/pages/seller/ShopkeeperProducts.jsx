import { useState, useEffect } from 'react';
import api from '../../api';
import {
  categoryLabel,
  findSubcategory,
  findSubSubcategory,
  findTopCategory,
  productCategoryPath,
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

export default function ShopkeeperProducts() {
  const { categories } = useCategories();
  const [products, setProducts] = useState([]);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(() => createEmptyProductForm(categories));
  const [msg, setMsg] = useState('');
  const [saving, setSaving] = useState(false);
  const [processingImages, setProcessingImages] = useState(false);

  const load = () => api.sellerGetProducts().then((r) => setProducts(r.products || r)).catch(() => {});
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
    setForm((prev) => ({ ...prev, ...categorySelectionPatch(categories, event.target.value, '', '') }));
  };

  const onSubcategoryChange = (event) => {
    setForm((prev) => ({
      ...prev,
      ...categorySelectionPatch(categories, prev.category, event.target.value, ''),
    }));
  };

  const onSubSubcategoryChange = (event) => {
    setForm((prev) => ({
      ...prev,
      ...categorySelectionPatch(categories, prev.category, prev.subcategory, event.target.value),
    }));
  };

  const submit = async (e) => {
    e.preventDefault();
    if (processingImages) {
      setMsg('Error: Please wait for the selected images to finish optimizing');
      return;
    }
    const validationError = validateProductForm(form, categories);
    if (validationError) {
      setMsg('Error: ' + validationError);
      return;
    }
    const fd = buildProductFormData(form, { includeSale: false });
    setSaving(true);
    try {
      if (editing) await api.sellerUpdateProduct(editing, fd);
      else await api.sellerCreateProduct(fd);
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
    await api.sellerDeleteProduct(id);
    await load();
  };

  const requestFeatured = async (id) => {
    try {
      await api.sellerRequestFeatured(id);
      setMsg('Featured request sent to admin');
      await load();
    } catch (err) {
      setMsg('Error: ' + (err?.response?.data?.message || 'request failed'));
    }
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-2xl font-semibold text-ink">My Products</h1>
        <button className="btn-gold" onClick={openAdd}>+ Add Product</button>
      </div>
      {msg && <p className="text-sm text-gold-dark mb-3">{msg}</p>}

      {form && (
        <form onSubmit={submit} className="admin-surface p-5 mb-6 grid md:grid-cols-2 gap-3">
          <input className="input-field" placeholder="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          <input className="input-field" type="number" placeholder="Price" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} required />
          <select aria-label="Category" className="input-field" value={form.category} onChange={onCategoryChange}>
            {categories.map((top) => (
              <option key={top.slug} value={top.value}>{top.label}</option>
            ))}
          </select>
          {selectedTop?.children?.length > 0 && (
            <select aria-label="Subcategory" className="input-field" value={form.subcategory} onChange={onSubcategoryChange}>
              <option value="">{selectedTop.label} (main page - no subcategory)</option>
              {selectedTop.children.map((child) => (
                <option key={child.slug} value={child.value}>{child.label}</option>
              ))}
            </select>
          )}
          {selectedSubcategory?.children?.length > 0 && (
            <select aria-label="Sub-subcategory" className="input-field" value={form.subSubcategory} onChange={onSubSubcategoryChange}>
              <option value="">{selectedSubcategory.label} (all)</option>
              {selectedSubcategory.children.map((child) => (
                <option key={child.slug} value={child.value}>{child.label}</option>
              ))}
            </select>
          )}
          <select aria-label="Gender" className="input-field" value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })}>
            {['Unisex', 'Male', 'Female'].map((g) => (<option key={g}>{g}</option>))}
          </select>
          <textarea className="input-field md:col-span-2" placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          <ProductVariantsEditor
            form={form}
            onPatch={(patch) => setForm((prev) => ({ ...prev, ...patch }))}
            onProcessingChange={setProcessingImages}
            disabled={saving}
          />
          <label className="text-sm text-slate-600">
            <span className="mb-1 block">Stock count (0 = unlimited / not tracked)</span>
            <input type="number" min="0" className="input-field w-full" value={form.stock} onChange={(e) => setForm({ ...form, stock: Number(e.target.value) })} />
          </label>
          <label className="flex items-center gap-2 text-sm text-slate-600">
            <input type="checkbox" checked={form.inStock} onChange={(e) => setForm({ ...form, inStock: e.target.checked })} /> In Stock
          </label>
          <div className="md:col-span-2 flex gap-3">
            <button type="submit" className="btn-gold" disabled={saving || processingImages}>
              {saving ? 'Saving...' : processingImages ? 'Optimizing images...' : 'Save'}
            </button>
            <button type="button" className="btn-outline" disabled={saving || processingImages} onClick={() => { setEditing(null); setForm(createEmptyProductForm(categories)); setMsg(''); }}>Cancel</button>
          </div>
        </form>
      )}

      <div className="admin-surface overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[600px]">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="text-left p-3">Images</th>
                <th className="text-left p-3">Name</th>
                <th className="text-left p-3">Category</th>
                <th className="text-left p-3">Price</th>
                <th className="text-left p-3">Stock</th>
                <th className="text-left p-3">Status</th>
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
                    ) : <span className="text-slate-300">—</span>}
                  </td>
                  <td className="p-3 text-ink font-medium">{p.name}</td>
                  <td className="p-3 text-slate-500">
                    {productCategoryPath(p, categories).label || categoryLabel(p.category, categories)}
                  </td>
                  <td className="p-3 text-ink">
                    {(() => {
                      const pr = pricing(p);
                      return (
                        <span>
                          Rs {pr.current.toLocaleString()}
                          {pr.onSale && (
                            <span className="block text-[10px] text-red-600 font-semibold">
                              <s className="text-slate-400 mr-1">Rs {pr.price.toLocaleString()}</s> −{pr.discountPct}%
                            </span>
                          )}
                        </span>
                      );
                    })()}
                  </td>
                  <td className="p-3">
                    {p.inStock ? (
                      <span className="text-xs text-green-600 bg-green-50 px-2 py-0.5 rounded">In Stock</span>
                    ) : (
                      <span className="text-xs text-red-500 bg-red-50 px-2 py-0.5 rounded">Out</span>
                    )}
                  </td>
                  <td className="p-3">
                    {p.featured && <span className="text-xs bg-gold/10 text-gold-dark px-2 py-1 rounded-full">Featured</span>}
                    {!p.featured && p.featuredPending && <span className="text-xs bg-yellow-100 text-yellow-700 px-2 py-1 rounded-full">Pending</span>}
                    {!p.featured && !p.featuredPending && <span className="text-xs text-slate-400">—</span>}
                  </td>
                  <td className="p-3 space-x-2">
                    <button className="text-gold-dark hover:underline" onClick={() => openEdit(p)}>Edit</button>
                    {!p.featured && !p.featuredPending && (
                      <button className="text-blue-500 hover:underline" onClick={() => requestFeatured(p._id)}>★ Featured</button>
                    )}
                    <button className="text-red-500 hover:underline" onClick={() => remove(p._id)}>Remove</button>
                  </td>
                </tr>
              ))}
              {products.length === 0 && <tr><td colSpan="7" className="p-4 text-center text-slate-400">No products yet.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

