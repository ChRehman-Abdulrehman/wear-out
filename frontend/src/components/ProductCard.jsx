import { Link } from 'react-router-dom';
import { useRef, useState } from 'react';
import toast from 'react-hot-toast';
import WishlistButton from './WishlistButton';
import { useCart } from '../context/CartContext';
import { getProductImages, imgUrl } from '../lib/img';
import { getProductColors } from '../lib/productVariants';
import { pricing } from '../lib/pricing';
import { flyToCartFromElement } from '../lib/flyToCart';
import useVelocityTilt from './motion/useVelocityTilt';

const SHOE_SIZES = ['8', '9', '10', '11', '12'];
const DEFAULT_SIZES = ['XS', 'S', 'M', 'L', 'XL'];

export default function ProductCard({ product, hideCategory = false }) {
  const [hovered, setHovered] = useState(false);
  const imgRef = useRef(null);
  const { addItem } = useCart();
  const tiltRef = useVelocityTilt({ max: 5.2, lift: -4, scale: 1.014 });
  const images = getProductImages(product).map((src) => imgUrl(src));
  const { price, current, onSale, discountPct } = pricing(product);
  const img = hovered && images[1] ? images[1] : images[0];

  const isShoes = product.category === 'Shoes';
  const sizes = product.sizes?.length ? product.sizes : isShoes ? SHOE_SIZES : DEFAULT_SIZES;
  const firstColor = getProductColors(product)[0] || null;

  const handleAddToCart = () => {
    if (!product.inStock) return;
    const size = sizes[0];
    const colorName = firstColor?.name || '';
    const colorImage = firstColor?.images?.[0] || '';
    addItem(
      { ...product, image: colorImage || product.image || getProductImages(product)[0] || '' },
      size,
      1,
      isShoes ? size : undefined,
      colorName
    );
    toast.success('Added to cart');
    flyToCartFromElement(imgRef.current, { imageSrc: images[0] });
  };

  return (
    <div
      ref={tiltRef}
      className="wo-tilt group relative border border-[#E8E8E8] bg-white p-2 transition-[border-color,box-shadow] duration-200 hover:border-[#FF1F1F]/40 hover:shadow-[0_14px_32px_rgba(43,43,43,0.12),0_0_15px_rgba(255,31,31,0.12)]"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <div className="relative">
        <Link to={`/product/${product._id}/`} className="block">
          <div className="relative aspect-[3/4] overflow-hidden bg-[#F4F2EE]">
            {img ? (
              <img
                ref={imgRef}
                src={img}
                alt={product.name}
                className="absolute inset-0 h-full w-full object-contain p-1.5 transition-transform duration-500 ease-out group-hover:scale-[1.035]"
                loading="lazy"
                decoding="async"
                onError={(e) => {
                  if (!e.currentTarget.src.endsWith('/wo.svg')) e.currentTarget.src = '/wo.svg';
                }}
              />
            ) : null}
            {onSale && (
              <span className="absolute left-3 top-3 bg-[#FF1F1F] px-2 py-1 text-[10px] uppercase tracking-widest text-white">
                -{discountPct}%
              </span>
            )}
            {!product.inStock && (
              <div className="absolute inset-0 flex items-center justify-center bg-white/70">
                <span className="text-[10px] uppercase tracking-[0.2em] text-[#2B2B2B]">Out of Stock</span>
              </div>
            )}
          </div>
        </Link>

        <button
          type="button"
          onClick={handleAddToCart}
          disabled={!product.inStock}
          className="wo-toggle absolute bottom-2 right-2 z-10 inline-flex min-h-[32px] items-center justify-center bg-[#FF1F1F] px-3 py-1 text-[9px] font-semibold uppercase tracking-[0.14em] text-white shadow-[0_6px_18px_rgba(0,0,0,0.28)] transition-colors duration-200 hover:bg-[#CC0000] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF1F1F] disabled:cursor-not-allowed disabled:bg-[#2B2B2B]/50 disabled:text-white/70"
          aria-label={product.inStock ? `Add ${product.name} to cart` : `${product.name} is out of stock`}
        >
          {product.inStock ? 'Add to Cart' : 'Sold Out'}
        </button>
      </div>

      <WishlistButton productId={product._id} className="absolute right-4 top-4 z-10" />

      <div className="mt-3 px-0.5 pb-1">
        {!hideCategory && (
          <p className="mb-1 text-[10px] uppercase tracking-[0.2em] text-[#2B2B2B]/45">{product.category}</p>
        )}
        <Link to={`/product/${product._id}/`}>
          <h3 className="line-clamp-1 text-xs font-medium uppercase leading-tight text-[#2B2B2B] transition-colors hover:text-[#FF1F1F]">
            {product.name}
          </h3>
        </Link>
        <div className="mt-1 flex items-baseline gap-2">
          <p className="text-sm font-semibold text-[#2B2B2B]">Rs {current.toLocaleString()}</p>
          {onSale && <p className="text-[11px] text-[#2B2B2B]/35 line-through">Rs {price.toLocaleString()}</p>}
        </div>
        <p className="mt-1 text-[10px] uppercase tracking-wider text-[#2B2B2B]/40">{product.gender || 'Unisex'}</p>
      </div>
    </div>
  );
}
