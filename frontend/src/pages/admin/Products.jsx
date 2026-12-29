import { useEffect, useMemo, useState } from 'react';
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
  discountSummary,
  productToForm,
  todayDateInput,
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

function FieldLabel({ children }) {
  return <span className="mb-1 block text-sm text-slate-600">{children}</span>;
}

function Chip({ active, onClick, children, count }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
        active
          ? 'border-[#FF1F1F] bg-[#FF1F1F] text-white'
          : 'border-slate-200 bg-white text-slate-600 hover:border-[#FF1F1F] hover:text-[#FF1F1F]'
      }`}
    >
      {children}
      {count !== undefined && (
        <span className={`rounded-full px-1.5 text-[10px] ${active ? 'bg-white/20' : 'bg-slate-100 text-slate-500'}`}>
          {count}
        </span>
      )}
    </button>
  );
}

function CategoryTab({ active, onClick, children, count }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`flex items-center gap-2 whitespace-nowrap border-b-2 px-3 py-2.5 text-sm font-medium transition-colors ${
        active
          ? 'border-[#FF1F1F] text-ink'
          : 'border-transparent text-slate-500 hover:text-ink'
      }`}
    >
      {children}
      <span className={`rounded-full px-2 py-0.5 text-[11px] ${active ? 'bg-[#FF1F1F] text-white' : 'bg-slate-100 text-slate-500'}`}>
        {count}
      </span>
    </button>
  );
}

export default function Products() {
  const { categories } = useCategories();
  const [products, setProducts] = useState([]);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(() => createEmptyProductForm(categories));
  const [msg, setMsg] = useState('');
  const [saving, setSaving] = useState(false);
  const [processingImages, setProcessingImages] = useState(false);
  const [activeTop, setActiveTop] = useState('all');
  const [activeChild, setActiveChild] = useState('');
  const [activeGrand, setActiveGrand] = useState('');

  const load = async () => {
    try {
      let page = 1;
      let pages = 1;
      let all = [];
      do {
        const r = await api.getProducts({ page, limit: 100 });
        const batch = r.products || r || [];
        all = all.concat(batch);
        pages = Number(r.pages) || 1;
        page += 1;
      } while (page <= pages);
      setProducts(all);
    } catch {
      setProducts([]);
    }
  };
  useEffect(() => { load(); }, []);

  const selectedTop = findTopCategory(categories, form.category);
  const selectedSubcategory = selectedTop ? findSubcategory(selectedTop, form.subcategory) : null;
  const selectedSubSubcategory = selectedSubcategory
    ? findSubSubcategory(selectedSubcategory, form.subSubcategory)
    : null;
  const discount = discountSummary(form);

  const tabTop = useMemo(
    () => categories.find((cat) => cat.value === activeTop) || null,
    [categories, activeTop]
  );
  const tabChild = useMemo(
    () => (tabTop && activeChild ? findSubcategory(tabTop, activeChild) : null),
    [tabTop, activeChild]
  );

  const productValues = useMemo(
    () =>
      products.map((p) => {
        const top = findTopCategory(categories, p.category);
        const child = top && p.subcategory ? findSubcategory(top, p.subcategory) : null;
        const grandchild = child && p.subSubcategory ? findSubSubcategory(child, p.subSubcategory) : null;
        return {
          topValue: top?.value || p.category || '',
          childValue: child?.value || '',
          grandValue: grandchild?.value || '',
        };
      }),
    [products, categories]
  );

  const topCounts = useMemo(() => {
    const counts = {};
    for (const item of productValues) {
      if (!item.topValue) continue;
      counts[item.topValue] = (counts[item.topValue] || 0) + 1;
    }
    return counts;
  }, [productValues]);

  const childCounts = useMemo(() => {
    const counts = {};
    for (const item of productValues) {
      if (tabTop && item.topValue !== tabTop.value) continue;
      if (!item.childValue) continue;
      counts[item.childValue] = (counts[item.childValue] || 0) + 1;
    }
    return counts;
  }, [productValues, tabTop]);

  const grandCounts = useMemo(() => {
    const counts = {};
    for (const item of productValues) {
      if (tabTop && item.topValue !== tabTop.value) continue;
      if (tabChild && item.childValue !== tabChild.value) continue;
      if (!item.grandValue) continue;
      counts[item.grandValue] = (counts[item.grandValue] || 0) + 1;
    }
    return counts;
  }, [productValues, tabTop, tabChild]);

  const filtered = useMemo(() => {
    return products.filter((p, index) => {
      const item = productValues[index];
      if (!tabTop) return true;
      if (item.topValue !== tabTop.value) return false;
      if (tabChild && item.childValue !== tabChild.value) return false;
      if (activeGrand && item.grandValue !== activeGrand) return false;
      return true;
    });
  }, [products, productValues, tabTop, tabChild, activeGrand]);

  const openAdd = () => {
    setEditing(null);
    setForm(createEmptyProductForm(categories));
    setMsg('');
    setFormOpen(true);
  };
  const openEdit = (p) => {
    setEditing(p._id);
    setForm(productToForm(p, categories));
    setMsg('');
    setFormOpen(true);
  };
  const closeForm = () => {
    setFormOpen(false);
    setEditing(null);
    setForm(createEmptyProductForm(categories));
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
    const payloadForm = { ...form, hasSaleEnd: Boolean(form.hasSaleEnd && discount.active) };
    const validationError = validateProductForm(payloadForm, categories);
    if (validationError) {
      setMsg('Error: ' + validationError);
      return;
    }
    const fd = buildProductFormData(payloadForm, { includeSale: true });
    setSaving(true);
    try {
      if (editing) await api.updateProduct(editing, fd);
      else await api.createProduct(fd);
      setMsg(editing ? 'Updated successfully' : 'Added successfully');
      closeForm();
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

  const discountError =
    !discount.active &&
    form.salePrice !== '' &&
    Number(form.salePrice) > 0 &&
    Number(form.price) > 0 &&
    Number(form.salePrice) >= Number(form.price)
      ? 'Discounted price must be lower than the regular price.'
      : '';

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-2xl font-semibold text-ink">Products</h1>
        <button className="btn-gold" onClick={openAdd}>+ Add Product</button>
      </div>
      {msg && <p className="text-sm text-gold-dark mb-3">{msg}</p>}

      {formOpen && form && (
        <form onSubmit={submit} className="admin-surface p-5 mb-6 space-y-5">
          <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <h2 className="text-lg font-semibold text-ink">{editing ? 'Edit Product' : 'Add Product'}</h2>
            <button type="button" className="text-sm text-slate-500 hover:text-ink" onClick={closeForm}>
              Close
            </button>
          </div>

          <section className="rounded-lg border border-slate-200 bg-slate-50/60 p-4">
            <h3 className="text-sm font-semibold text-ink">Product Details</h3>
            <div className="mt-3 grid md:grid-cols-2 gap-3">
              <label className="block md:col-span-2">
                <FieldLabel>Name *</FieldLabel>
                <input className="input-field" placeholder="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
              </label>
              <label className="block">
                <FieldLabel>Category *</FieldLabel>
                <select aria-label="Category" className="input-field" value={form.category} onChange={onCategoryChange}>
                  {categories.map((top) => (
                    <option key={top.slug} value={top.value}>{top.label}</option>
                  ))}
                </select>
              </label>
              {selectedTop?.children?.length > 0 && (
                <label className="block">
                  <FieldLabel>Subcategory</FieldLabel>
                  <select aria-label="Subcategory" className="input-field" value={form.subcategory} onChange={onSubcategoryChange}>
                    <option value="">{selectedTop.label} (main page - no subcategory)</option>
                    {selectedTop.children.map((child) => (
                      <option key={child.slug} value={child.value}>{child.label}</option>
                    ))}
                  </select>
                </label>
              )}
              {selectedSubcategory?.children?.length > 0 && (
                <label className="block">
                  <FieldLabel>Sub-subcategory</FieldLabel>
                  <select aria-label="Sub-subcategory" className="input-field" value={form.subSubcategory} onChange={onSubSubcategoryChange}>
                    <option value="">{selectedSubcategory.label} (all styles)</option>
                    {selectedSubcategory.children.map((item) => (
                      <option key={item.slug} value={item.value}>{item.label}</option>
                    ))}
                  </select>
                </label>
              )}
              <label className="block">
                <FieldLabel>Gender</FieldLabel>
                <select aria-label="Gender" className="input-field" value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })}>
                  {['Unisex', 'Male', 'Female'].map((g) => (
                    <option key={g}>{g}</option>
                  ))}
                </select>
              </label>
              <div className="md:col-span-2">
                <FieldLabel>Description</FieldLabel>
                <textarea className="input-field min-h-[90px]" placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
            </div>
          </section>

          <section className="rounded-lg border border-slate-200 bg-slate-50/60 p-4">
            <h3 className="text-sm font-semibold text-ink">Pricing & Discount</h3>
            <div className="mt-3 grid gap-3 md:grid-cols-2">
              <label className="block">
                <FieldLabel>Regular price (Rs) *</FieldLabel>
                <input className="input-field" type="number" min="0" placeholder="Regular price" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} required />
              </label>
              <label className="block">
                <FieldLabel>Discounted price (Rs)</FieldLabel>
                <input className="input-field" type="number" min="0" placeholder="Leave blank for no discount" value={form.salePrice} onChange={(e) => setForm({ ...form, salePrice: e.target.value })} />
              </label>
              <div className="md:col-span-2 flex flex-wrap items-center gap-3">
                {discount.active ? (
                  <span className="inline-flex items-center gap-2 rounded-md border border-green-200 bg-green-50 px-3 py-1.5 text-xs font-semibold text-green-700">
                    {discount.message}
                  </span>
                ) : (
                  <span className="text-xs text-slate-500">{discountError || 'No discount applied.'}</span>
                )}
                {discountError && <span className="text-xs font-medium text-red-600">{discountError}</span>}
                {(form.salePrice !== '' || form.hasSaleEnd) && (
                  <button
                    type="button"
                    className="btn-outline !py-1.5 text-xs"
                    onClick={() => setForm((prev) => ({ ...prev, salePrice: '', hasSaleEnd: false, saleEndDate: '' }))}
                  >
                    Remove discount
                  </button>
                )}
              </div>
              <div className="md:col-span-2">
                <label className={`flex items-center gap-2 text-sm ${discount.active ? 'text-slate-600' : 'text-slate-400'}`}>
                  <input
                    type="checkbox"
                    checked={Boolean(form.hasSaleEnd && discount.active)}
                    disabled={!discount.active}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        hasSaleEnd: e.target.checked,
                        saleEndDate: e.target.checked ? prev.saleEndDate || todayDateInput() : prev.saleEndDate,
                      }))
                    }
                  />
                  Set a last day for this discount
                </label>
                {form.hasSaleEnd && discount.active && (
                  <div className="mt-2 max-w-xs">
                    <label className="block">
                      <FieldLabel>Last day of discount</FieldLabel>
                      <input
                        type="date"
                        className="input-field"
                        value={form.saleEndDate}
                        onChange={(e) => setForm({ ...form, saleEndDate: e.target.value })}
                      />
                    </label>
                    <p className="mt-1 text-[11px] text-slate-500">
                      The discounted price applies through 11:59 PM on this day, then the regular price returns.
                    </p>
                  </div>
                )}
                {!discount.active && (
                  <p className="mt-1 text-[11px] text-slate-400">
                    Enter a discounted price lower than the regular price to set an end date.
                  </p>
                )}
              </div>
            </div>
          </section>

          <section className="rounded-lg border border-slate-200 bg-slate-50/60 p-4">
            <h3 className="text-sm font-semibold text-ink">Inventory & Visibility</h3>
            <div className="mt-3 grid gap-3 md:grid-cols-3">
              <label className="block">
                <FieldLabel>Stock count (0 = unlimited / not tracked)</FieldLabel>
                <input type="number" min="0" className="input-field" value={form.stock} onChange={(e) => setForm({ ...form, stock: Number(e.target.value) })} />
              </label>
              <label className="flex items-center gap-2 text-sm text-slate-600 md:mt-6">
                <input type="checkbox" checked={form.inStock} onChange={(e) => setForm({ ...form, inStock: e.target.checked })} /> In Stock
              </label>
              <label className="flex items-center gap-2 text-sm text-slate-600 md:mt-6">
                <input type="checkbox" checked={form.featured} onChange={(e) => setForm({ ...form, featured: e.target.checked })} /> Featured
              </label>
              <div className="md:col-span-3">
                <FieldLabel>Star Rating</FieldLabel>
                <StarInput value={form.rating} onChange={(r) => setForm({ ...form, rating: r })} />
              </div>
            </div>
          </section>

          <section className="rounded-lg border border-slate-200 bg-slate-50/60 p-4">
            <h3 className="text-sm font-semibold text-ink">Virtual Try-On Assets</h3>
            <div className="mt-3 grid md:grid-cols-2 gap-3">
              <label className="text-sm text-slate-600">
                <span className="mb-1 block">Garment GLB URL <span className="text-slate-400">(optional)</span></span>
                <input
                  className="input-field"
                  placeholder={
                    selectedSubSubcategory?.tryOnAssetUrl ||
                    selectedSubcategory?.tryOnAssetUrl ||
                    selectedTop?.tryOnAssetUrl ||
                    'https://.../garment.glb'
                  }
                  value={form.tryOnAssetUrl}
                  onChange={(e) => setForm({ ...form, tryOnAssetUrl: e.target.value })}
                />
                <span className="mt-1 block text-[11px] text-slate-400">
                  Overrides the category default
                  {selectedSubSubcategory?.tryOnAssetUrl
                    ? ` (${selectedSubSubcategory.tryOnAssetUrl})`
                    : selectedSubcategory?.tryOnAssetUrl
                      ? ` (${selectedSubcategory.tryOnAssetUrl})`
                      : selectedTop?.tryOnAssetUrl
                        ? ` (${selectedTop.tryOnAssetUrl})`
                        : ''}.
                </span>
              </label>
              <label className="text-sm text-slate-600">
                <span className="mb-1 block">Tracksuit bottom GLB URL <span className="text-slate-400">(optional)</span></span>
                <input
                  className="input-field"
                  placeholder={
                    selectedSubSubcategory?.tryOnBottomAssetUrl ||
                    selectedSubcategory?.tryOnBottomAssetUrl ||
                    selectedTop?.tryOnBottomAssetUrl ||
                    'https://.../bottom.glb'
                  }
                  value={form.tryOnBottomAssetUrl}
                  onChange={(e) => setForm({ ...form, tryOnBottomAssetUrl: e.target.value })}
                />
                <span className="mt-1 block text-[11px] text-slate-400">
                  Used for the second bottom layer when the category defines a secondary slot.
                </span>
              </label>
            </div>
          </section>

          <ProductVariantsEditor
            form={form}
            onPatch={(patch) => setForm((prev) => ({ ...prev, ...patch }))}
            onProcessingChange={setProcessingImages}
            disabled={saving}
          />

          <div className="flex gap-3">
            <button type="submit" className="btn-gold" disabled={saving || processingImages}>
              {saving ? 'Saving...' : processingImages ? 'Optimizing images...' : editing ? 'Save Changes' : 'Save Product'}
            </button>
            <button type="button" className="btn-outline" disabled={saving || processingImages} onClick={closeForm}>
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="admin-surface overflow-hidden">
        <div className="flex overflow-x-auto border-b border-slate-100 px-2">
          <CategoryTab active={!tabTop} onClick={() => { setActiveTop('all'); setActiveChild(''); setActiveGrand(''); }} count={products.length}>
            All Products
          </CategoryTab>
          {categories.map((top) => (
            <CategoryTab
              key={top.slug}
              active={activeTop === top.value}
              count={topCounts[top.value] || 0}
              onClick={() => { setActiveTop(top.value); setActiveChild(''); setActiveGrand(''); }}
            >
              {top.label}
            </CategoryTab>
          ))}
        </div>

        {tabTop && (
          <div className="space-y-3 border-b border-slate-100 px-4 py-3">
            {tabTop.children?.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="mr-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">Subcategory</span>
                <Chip active={!tabChild} onClick={() => { setActiveChild(''); setActiveGrand(''); }} count={topCounts[tabTop.value] || 0}>
                  All {tabTop.label}
                </Chip>
                {tabTop.children.map((child) => (
                  <Chip
                    key={child.slug}
                    active={activeChild === child.value}
                    count={childCounts[child.value] || 0}
                    onClick={() => { setActiveChild(child.value); setActiveGrand(''); }}
                  >
                    {child.label}
                  </Chip>
                ))}
              </div>
            )}
            {tabChild?.children?.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 border-l-2 border-[#FF1F1F]/30 pl-3">
                <span className="mr-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">Style</span>
                <Chip active={!activeGrand} onClick={() => setActiveGrand('')} count={childCounts[tabChild.value] || 0}>
                  All {tabChild.label}
                </Chip>
                {tabChild.children.map((item) => (
                  <Chip
                    key={item.slug}
                    active={activeGrand === item.value}
                    count={grandCounts[item.value] || 0}
                    onClick={() => setActiveGrand(item.value)}
                  >
                    {item.label}
                  </Chip>
                ))}
              </div>
            )}
            <p className="text-xs text-slate-400">
              Showing {filtered.length} product{filtered.length === 1 ? '' : 's'} in{' '}
              {[tabTop.label, tabChild?.label, tabChild && activeGrand ? tabChild.children.find((c) => c.value === activeGrand)?.label : '']
                .filter(Boolean)
                .join(' / ')}
            </p>
            <p className="text-xs text-slate-400">
              Tip: products with a subcategory but no style are included under their subcategory, and products without a subcategory are included under {tabTop.label}.
            </p>
          </div>
        )}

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
              {filtered.map((p) => (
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
                    {productCategoryPath(p, categories).label || categoryLabel(p.category, categories)}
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
              {filtered.length === 0 && (
                <tr><td colSpan="7" className="p-4 text-center text-slate-400">No products in this category yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
