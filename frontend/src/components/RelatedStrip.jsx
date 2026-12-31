import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';
import { useRecent } from '../lib/recent';
import { pricing } from '../lib/pricing';
import { getProductImages, imgUrl } from '../lib/img';

function ProductGrid({ list }) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      {list.map((p) => {
        const pr = pricing(p);
        const image = getProductImages(p)[0] || '';
        return (
          <Link
            key={p._id}
            to={`/product/${p._id}/`}
            className="group bg-white border border-gold/20 rounded-xl overflow-hidden hover:border-gold/60 hover:-translate-y-1 hover:shadow-[0_14px_28px_rgba(43,43,43,0.12)] transition-[transform,border-color,box-shadow] duration-300 shadow-sm"
          >
            <div className="relative aspect-[3/4] bg-[#F4F2EE] overflow-hidden">
              {image ? (
                <img
                  src={imgUrl(image)}
                  alt={`Wearout ${p.name} streetwear pakistan`}
                  className="w-full h-full object-contain p-1.5 group-hover:scale-[1.04] transition-transform duration-500 ease-out"
                  loading="lazy"
                  decoding="async"
                  onError={(e) => {
                    if (!e.currentTarget.src.endsWith('/wo.svg')) e.currentTarget.src = '/wo.svg';
                  }}
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-slate-300">No Image</div>
              )}
              {pr.onSale && (
                <span className="absolute top-2 left-2 text-[10px] font-bold text-white bg-red-600 px-2 py-0.5 rounded">
                  -{pr.discountPct}%
                </span>
              )}
            </div>
            <div className="p-3">
              <p className="text-sm text-slate-700 truncate">{p.name}</p>
              <p className="text-gold font-semibold text-sm">Rs {pr.current.toLocaleString()}</p>
            </div>
          </Link>
        );
      })}
    </div>
  );
}

// "You may also like" (same category) + "Recently viewed" for product pages
export default function RelatedStrip({ currentId, category }) {
  const recent = useRecent(currentId).slice(0, 8);
  const [related, setRelated] = useState([]);

  useEffect(() => {
    let alive = true;
    if (!category) {
      setRelated([]);
      return;
    }
    api
      .getProducts({ category, limit: 24 })
      .then((res) => {
        const list = (res.products || res || [])
          .filter((p) => String(p._id) !== String(currentId) && p.inStock !== false)
          .slice(0, 8);
        if (alive) setRelated(list);
      })
      .catch(() => {
        if (alive) setRelated([]);
      });
    return () => {
      alive = false;
    };
  }, [category, currentId]);

  const relatedIds = new Set(related.map((p) => String(p._id)));
  const otherRecent = recent.filter((p) => !relatedIds.has(String(p._id)));

  if (related.length === 0 && otherRecent.length === 0) return null;

  return (
    <section className="mt-16 border-t border-gold/20 pt-10">
      {related.length > 0 && (
        <>
          <h2 className="font-display text-3xl text-metallic tracking-wider mb-6">You May Also Like</h2>
          <ProductGrid list={related} />
        </>
      )}
      {otherRecent.length > 0 && (
        <>
          <h2 className={`font-display text-3xl text-metallic tracking-wider mb-6 ${related.length > 0 ? 'mt-12' : ''}`}>
            Recently Viewed
          </h2>
          <ProductGrid list={otherRecent} />
        </>
      )}
    </section>
  );
}
