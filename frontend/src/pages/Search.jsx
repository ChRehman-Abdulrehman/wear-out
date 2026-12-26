import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import ProductCard from '../components/ProductCard';
import SEO from '../components/SEO';
import { ProductGridSkeleton } from '../components/Skeletons';
import api from '../api';

export default function Search() {
  const [params, setParams] = useSearchParams();
  const q = params.get('q') || '';
  const [queryInput, setQueryInput] = useState(q);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setQueryInput(q);
  }, [q]);

  useEffect(() => {
    const trimmed = queryInput.trim();
    if (trimmed === q.trim()) return undefined;
    const timer = window.setTimeout(() => {
      const next = new URLSearchParams(params);
      if (trimmed) next.set('q', trimmed);
      else next.delete('q');
      setParams(next, { replace: true });
    }, 300);
    return () => window.clearTimeout(timer);
  }, [queryInput]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    let alive = true;
    if (!q.trim()) {
      setProducts([]);
      setLoading(false);
      return undefined;
    }
    setLoading(true);
    api
      .getProducts({ search: q.trim() })
      .then((r) => { if (alive) setProducts(r.products || r); })
      .catch(() => { if (alive) setProducts([]); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [q]);

  return (
    <div className="max-w-7xl mx-auto px-4 py-12">
      <SEO
        title={q ? `Search "${q}"` : 'Search'}
        description={q ? `Search results for "${q}" on Wear Out. Shop premium streetwear in Pakistan.` : 'Search Wear Out — premium streetwear in Pakistan.'}
        url={q ? `/search?q=${encodeURIComponent(q)}` : '/search/'}
        robots="noindex, follow"
      />
      <form
        onSubmit={(e) => e.preventDefault()}
        className="mb-8 flex items-center gap-2 max-w-xl"
      >
        <input
          autoFocus
          className="input-field"
          placeholder="Search products…"
          aria-label="Search products"
          value={queryInput}
          onChange={(e) => setQueryInput(e.target.value)}
        />
      </form>

      <h1 className="font-display text-4xl text-metallic tracking-wider mb-2 uppercase">
        {q ? `Results for "${q}"` : 'Search'}
      </h1>

      {loading ? (
        <div className="mt-6">
          <ProductGridSkeleton count={8} />
        </div>
      ) : !q ? (
        <p className="text-slate-400 mt-6">Type something to search across all products.</p>
      ) : products.length === 0 ? (
        <p className="text-slate-400 mt-6">No products found for "{q}".</p>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
          {products.map((p) => (
            <ProductCard key={p._id} product={p} />
          ))}
        </div>
      )}
    </div>
  );
}
