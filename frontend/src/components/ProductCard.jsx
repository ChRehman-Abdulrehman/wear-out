import { Link } from 'react-router-dom';
import { useState } from 'react';
import QuickAddModal from './QuickAddModal';
import WishlistButton from './WishlistButton';
import { getProductImages, imgUrl } from '../lib/img';
import { pricing } from '../lib/pricing';
import useVelocityTilt from './motion/useVelocityTilt';

export default function ProductCard({ product, hideCategory = false }) {
  const [hovered, setHovered] = useState(false);
  const [quickOpen, setQuickOpen] = useState(false);
  const tiltRef = useVelocityTilt({ max: 5.2, lift: -4, scale: 1.014 });
  const images = getProductImages(product).map((src) => imgUrl(src));
  const { price, current, onSale, discountPct } = pricing(product);
  const img = hovered && images[1] ? images[1] : images[0];

  return (
    <div
      ref={tiltRef}
      className="wo-tilt group relative bg-white border border-[#E8E8E8] p-2.5 transition-[border-color,box-shadow] duration-300 hover:border-[#FF1F1F]/40 hover:shadow-[0_14px_32px_rgba(43,43,43,0.12),0_0_15px_rgba(255,31,31,0.12)]"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <Link to={`/product/${product._id}/`} className="block">
        <div className="relative aspect-[3/4] overflow-hidden bg-[#F4F2EE]">
          {img ? (
            <img
              src={img}
              alt={product.name}
              className="absolute inset-0 w-full h-full object-contain p-1.5 transition-transform duration-500 ease-out group-hover:scale-[1.035]"
              loading="lazy"
              decoding="async"
              onError={(e) => {
                if (!e.currentTarget.src.endsWith('/wo.svg')) e.currentTarget.src = '/wo.svg';
              }}
            />
          ) : null}
          {onSale && (
            <span className="absolute top-3 left-3 bg-[#FF1F1F] text-white text-[10px] uppercase tracking-widest px-2 py-1">
              −{discountPct}%
            </span>
          )}
          {!product.inStock && (
            <div className="absolute inset-0 bg-white/70 flex items-center justify-center">
              <span className="text-[#2B2B2B] text-[10px] uppercase tracking-[0.2em]">Out of Stock</span>
            </div>
          )}
        </div>
      </Link>

      <WishlistButton productId={product._id} className="absolute top-4 right-4 z-10" />

      {product.inStock && (
        <button
          onClick={(e) => {
            e.preventDefault();
            setQuickOpen(true);
          }}
          className="wo-toggle absolute right-4 z-10 w-9 h-9 flex items-center justify-center bg-white border border-[#2B2B2B]/15 text-[#2B2B2B] text-lg hover:bg-[#FF1F1F] hover:border-[#FF1F1F] hover:text-white transition-colors duration-200 opacity-100 md:opacity-0 md:group-hover:opacity-100 focus-visible:opacity-100"
          style={{ bottom: 'calc(25% + 1rem)' }}
          aria-label="Quick add"
        >
          +
        </button>
      )}

      <div className="mt-3 pb-1 px-0.5">
        {!hideCategory && (
          <p className="text-[#2B2B2B]/45 text-[10px] uppercase tracking-[0.2em] mb-1">{product.category}</p>
        )}
        <Link to={`/product/${product._id}/`}>
          <h3 className="text-[#2B2B2B] text-xs font-medium uppercase leading-tight line-clamp-1 hover:text-[#FF1F1F] transition-colors">
            {product.name}
          </h3>
        </Link>
        <div className="flex items-baseline gap-2 mt-1">
          <p className="text-[#2B2B2B] text-sm font-semibold">Rs {current.toLocaleString()}</p>
          {onSale && <p className="text-[#2B2B2B]/35 text-[11px] line-through">Rs {price.toLocaleString()}</p>}
        </div>
        <p className="text-[#2B2B2B]/40 text-[10px] uppercase tracking-wider mt-1">{product.gender || 'Unisex'}</p>
      </div>

      <QuickAddModal isOpen={quickOpen} product={product} onClose={() => setQuickOpen(false)} />
    </div>
  );
}
