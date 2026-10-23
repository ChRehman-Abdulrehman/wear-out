import { useState } from 'react';
import { useCart } from '../context/CartContext';
import { Link } from 'react-router-dom';
import { getProductImages, imgUrl } from '../lib/img';
import { pricing } from '../lib/pricing';

const DEFAULT_SIZES = ['XS', 'S', 'M', 'L', 'XL'];
const SHOE_SIZES = ['8', '9', '10', '11', '12'];

export default function QuickAddModal({ isOpen, product, onClose }) {
  const [selectedSize, setSelectedSize] = useState('');
  const { addItem } = useCart();

  if (!isOpen || !product) return null;

  const isShoes = product.category === 'Shoes';
  const sizes = isShoes ? SHOE_SIZES : product.sizes?.length ? product.sizes : DEFAULT_SIZES;
  const img = imgUrl(getProductImages(product)[0]);
  const { current } = pricing(product);

  const add = () => {
    if (!selectedSize) return;
    addItem(
      { ...product, image: getProductImages(product)[0] || product.image || '' },
      selectedSize,
      1,
      isShoes ? selectedSize : undefined
    );
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center px-4" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-[#2B2B2B]/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white border border-[#E8E8E8] shadow-2xl w-full max-w-sm p-6">
        <button
          onClick={onClose}
          className="absolute top-3 right-3 text-[#2B2B2B] hover:text-[#FF1F1F] transition-colors p-1"
          aria-label="Close"
        >
          ✕
        </button>

        <div className="flex items-start gap-4 mb-6">
          <div className="relative w-20 h-24 flex-shrink-0 overflow-hidden border border-[#E8E8E8] bg-[#E8E8E8]">
            {img && (
              <img
                src={img}
                alt={product.name}
                className="absolute inset-0 w-full h-full object-cover"
                loading="lazy"
                decoding="async"
                onError={(e) => {
                  if (!e.currentTarget.src.endsWith('/wo.svg')) e.currentTarget.src = '/wo.svg';
                }}
              />
            )}
          </div>
          <div className="flex-1 min-w-0 pt-1">
            <h3 className="text-[#2B2B2B] text-xs font-medium uppercase leading-tight line-clamp-2">{product.name}</h3>
            <p className="text-[#2B2B2B] text-sm font-semibold mt-2">Rs {current.toLocaleString()}</p>
          </div>
        </div>

        <div className="mb-6">
          <p className="text-[#2B2B2B]/50 text-[10px] uppercase tracking-[0.2em] mb-3">
            {isShoes ? 'Select Foot Size (UK)' : 'Select Size'}
          </p>
          <div className="flex gap-2 flex-wrap">
            {sizes.map((size) => (
              <button
                key={size}
                onClick={() => setSelectedSize(size)}
                className={`min-w-[2.25rem] h-9 px-2 border flex items-center justify-center text-[11px] font-medium uppercase transition-colors duration-200 ${
                  selectedSize === size
                    ? 'bg-[#FF1F1F] border-[#FF1F1F] text-white'
                    : 'border-[#2B2B2B]/20 text-[#2B2B2B] hover:border-[#FF1F1F] hover:text-[#FF1F1F]'
                }`}
              >
                {size}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <button
            onClick={add}
            disabled={!selectedSize}
            className={`w-full px-4 py-3 text-[10px] uppercase tracking-[0.2em] font-medium transition-colors duration-200 ${
              selectedSize
                ? 'bg-[#FF1F1F] text-white hover:bg-[#CC0000]'
                : 'bg-[#E8E8E8] text-[#2B2B2B]/40 cursor-not-allowed'
            }`}
          >
            {selectedSize ? 'Add to Cart' : 'Select a Size'}
          </button>
          <Link
            to={`/product/${product._id}`}
            onClick={onClose}
            className="w-full px-4 py-3 border border-[#2B2B2B]/20 text-[#2B2B2B] text-[10px] uppercase tracking-[0.2em] font-medium text-center hover:border-[#2B2B2B] hover:bg-[#2B2B2B] hover:text-white transition-colors duration-200"
          >
            View Full Product
          </Link>
        </div>
      </div>
    </div>
  );
}
