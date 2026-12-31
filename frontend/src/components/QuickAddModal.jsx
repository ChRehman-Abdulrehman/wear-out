import { useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { useCart } from '../context/CartContext';
import { Link } from 'react-router-dom';
import { getProductImages, imgUrl } from '../lib/img';
import { getColorHex, getProductColors, isLightHex } from '../lib/productVariants';
import { pricing } from '../lib/pricing';
import { flyToCartFromElement } from '../lib/flyToCart';

const DEFAULT_SIZES = ['XS', 'S', 'M', 'L', 'XL'];
const SHOE_SIZES = ['8', '9', '10', '11', '12'];

export default function QuickAddModal({ isOpen, product, onClose }) {
  const [selectedSize, setSelectedSize] = useState('');
  const [colorName, setColorName] = useState('');
  const imgRef = useRef(null);
  const { addItem } = useCart();
  const colors = getProductColors(product);
  const productId = product?._id;

  useEffect(() => {
    if (!isOpen || !product) return;
    setSelectedSize('');
    setColorName(getProductColors(product)[0]?.name || '');
  }, [isOpen, productId]);

  if (!isOpen || !product) return null;

  const isShoes = product.category === 'Shoes';
  const sizes = product.sizes?.length ? product.sizes : isShoes ? SHOE_SIZES : DEFAULT_SIZES;
  const selectedColor = colors.find((item) => item.name === colorName) || colors[0] || null;
  const colorImages = selectedColor?.images?.length ? selectedColor.images : [];
  const fallbackImage = getProductImages(product)[0] || product.image || '';
  const img = imgUrl(colorImages[0] || fallbackImage);
  const { current } = pricing(product);
  const canAdd = Boolean(selectedSize) && (colors.length === 0 || Boolean(selectedColor));

  const add = () => {
    if (!canAdd) return;
    addItem(
      {
        ...product,
        image: colorImages[0] || fallbackImage,
      },
      selectedSize,
      1,
      isShoes ? selectedSize : undefined,
      selectedColor?.name || '',
      { openDrawer: false }
    );
    toast.success('Added to cart!');
    flyToCartFromElement(imgRef.current, { imageSrc: img });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center px-4" role="dialog" aria-modal="true">
      <div className="wo-fade-in absolute inset-0 bg-[#2B2B2B]/50 backdrop-blur-sm" onClick={onClose} />
      <div className="wo-modal-in relative bg-white border border-[#E8E8E8] shadow-2xl w-full max-w-sm p-6 max-h-[90vh] overflow-y-auto">
        <button
          onClick={onClose}
          className="absolute top-3 right-3 text-[#2B2B2B] hover:text-[#FF1F1F] transition-colors p-1"
          aria-label="Close"
        >
          ✕
        </button>

        <div className="flex items-start gap-4 mb-6">
          <div className="relative w-20 h-24 flex-shrink-0 overflow-hidden border border-[#E8E8E8] bg-[#F4F2EE]">
            {img && (
              <img
                ref={imgRef}
                src={img}
                alt={product.name}
                className="absolute inset-0 w-full h-full object-contain p-1.5"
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

        {colors.length > 0 && (
          <div className="mb-6">
            <p className="text-[#2B2B2B]/50 text-[10px] uppercase tracking-[0.2em] mb-3">
              Select Color{selectedColor ? `: ${selectedColor.name}` : ''}
            </p>
            <div className="flex gap-2 flex-wrap">
              {colors.map((item) => {
                const swatch = getColorHex(item.name, item.hex);
                const active = selectedColor?.name.toLowerCase() === item.name.toLowerCase();
                return (
                  <button
                    type="button"
                    key={item.name}
                    onClick={() => setColorName(item.name)}
                    aria-pressed={active}
                    className={`inline-flex items-center gap-1.5 h-9 px-2.5 border text-[11px] font-medium uppercase transition-colors duration-200 ${
                      active
                        ? 'bg-[#FF1F1F] border-[#FF1F1F] text-white'
                        : 'border-[#2B2B2B]/20 text-[#2B2B2B] hover:border-[#FF1F1F] hover:text-[#FF1F1F]'
                    }`}
                  >
                    <span
                      className={`h-4 w-4 rounded-full border ${isLightHex(swatch) ? 'border-slate-300' : 'border-black/10'}`}
                      style={{ backgroundColor: swatch }}
                    />
                    {item.name}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="mb-6">
          <p className="text-[#2B2B2B]/50 text-[10px] uppercase tracking-[0.2em] mb-3">
            {isShoes ? 'Select Foot Size (UK)' : 'Select Size'}
          </p>
          <div className="flex gap-2 flex-wrap">
            {sizes.map((size) => (
              <button
                type="button"
                key={size}
                onClick={() => setSelectedSize(size)}
                aria-pressed={selectedSize === size}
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
            disabled={!canAdd}
            className={`w-full px-4 py-3 text-[10px] uppercase tracking-[0.2em] font-medium transition-colors duration-200 ${
              canAdd
                ? 'bg-[#FF1F1F] text-white hover:bg-[#CC0000]'
                : 'bg-[#E8E8E8] text-[#2B2B2B]/40 cursor-not-allowed'
            }`}
          >
            {colors.length > 0 && !selectedColor
              ? 'Select a Color'
              : selectedSize
                ? 'Add to Cart'
                : 'Select a Size'}
          </button>
          <Link
            to={`/product/${product._id}/`}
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
