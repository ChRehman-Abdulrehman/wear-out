import { useEffect } from 'react';
import { useCart } from '../context/CartContext';
import { Link } from 'react-router-dom';
import { imgUrl } from '../lib/img';

export default function CartDrawer() {
  const { items, total, removeItem, updateQty, count, drawerOpen, closeDrawer } = useCart();

  useEffect(() => {
    document.body.style.overflow = drawerOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [drawerOpen]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') closeDrawer();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [closeDrawer]);

  return (
    <div
      className={`fixed inset-0 z-[60] ${drawerOpen ? '' : 'pointer-events-none'}`}
      aria-hidden={!drawerOpen}
    >
      <div
        className={`absolute inset-0 bg-[#2B2B2B]/40 backdrop-blur-sm transition-opacity duration-300 ${
          drawerOpen ? 'opacity-100' : 'opacity-0'
        }`}
        onClick={closeDrawer}
      />
      <aside
        className={`absolute right-0 top-0 h-full w-full max-w-md bg-white shadow-2xl flex flex-col transform transition-transform duration-300 ease-out ${
          drawerOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E8E8E8]">
          <h2 className="text-[#2B2B2B] font-medium text-xs uppercase tracking-[0.2em]">
            Shopping Cart {count > 0 && `(${count})`}
          </h2>
          <button
            onClick={closeDrawer}
            className="text-[#2B2B2B] hover:text-[#FF1F1F] transition-colors p-1"
            aria-label="Close cart"
          >
            ✕
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-4">
          {items.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-[#2B2B2B]/40 text-xs uppercase tracking-[0.2em] mb-6">Your cart is empty</p>
              <button
                onClick={closeDrawer}
                className="px-6 py-3 border border-[#2B2B2B] text-[10px] uppercase tracking-widest font-medium hover:bg-[#2B2B2B] hover:text-white transition-colors duration-200"
              >
                Continue Shopping
              </button>
            </div>
          ) : (
            <div className="space-y-5">
              {items.map((item) => (
                <div key={`${item.product}-${item.size}-${item.color || ''}-${item.shoeSize || ''}`} className="flex gap-4">
                  <Link
                    to={`/product/${item.product}/`}
                    onClick={closeDrawer}
                    className="relative w-20 h-24 flex-shrink-0 overflow-hidden border border-[#E8E8E8] bg-[#F4F2EE]"
                  >
                    <img
                      src={item.image ? imgUrl(item.image) : '/assets/logo.webp'}
                      alt={item.name}
                      className="absolute inset-0 w-full h-full object-contain p-1"
                      decoding="async"
                    />
                  </Link>
                  <div className="flex-1 min-w-0">
                    <p className="text-[#2B2B2B] text-xs font-medium uppercase leading-tight line-clamp-2">{item.name}</p>
                    <p className="text-[#2B2B2B]/40 text-[10px] uppercase tracking-wider mt-1">
                      {[item.color, item.size, item.shoeSize ? `UK ${item.shoeSize}` : ''].filter(Boolean).join(' / ')}
                    </p>
                    <div className="flex items-center justify-between mt-2">
                      <p className="text-[#2B2B2B] text-sm font-semibold">Rs {item.price.toLocaleString()}</p>
                      <button
                        onClick={() => removeItem(item.product, item.size, item.color || '', item.shoeSize || '')}
                        className="text-[#2B2B2B]/40 hover:text-[#FF1F1F] text-[10px] uppercase tracking-wider transition-colors"
                      >
                        Remove
                      </button>
                    </div>
                    <div className="flex items-center gap-2 mt-2">
                      <button
                        onClick={() => updateQty(item.product, item.size, Math.max(1, item.quantity - 1), item.color || '', item.shoeSize || '')}
                        className="w-6 h-6 border border-[#2B2B2B]/15 flex items-center justify-center text-[#2B2B2B] text-xs hover:border-[#FF1F1F] hover:text-[#FF1F1F] transition-colors"
                        aria-label="Decrease quantity"
                      >
                        -
                      </button>
                      <span className="text-[#2B2B2B] text-xs w-4 text-center">{item.quantity}</span>
                      <button
                        onClick={() => updateQty(item.product, item.size, item.quantity + 1, item.color || '', item.shoeSize || '')}
                        className="w-6 h-6 border border-[#2B2B2B]/15 flex items-center justify-center text-[#2B2B2B] text-xs hover:border-[#FF1F1F] hover:text-[#FF1F1F] transition-colors"
                        aria-label="Increase quantity"
                      >
                        +
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {items.length > 0 && (
          <div className="px-6 py-4 border-t border-[#E8E8E8] bg-white">
            <div className="flex items-center justify-between mb-4">
              <span className="text-[#2B2B2B]/40 text-xs uppercase tracking-[0.2em]">Subtotal</span>
              <span className="text-[#2B2B2B] text-lg font-bold">Rs {total.toLocaleString()}</span>
            </div>

            <Link
              to="/checkout"
              onClick={closeDrawer}
              className="w-full flex items-center justify-center px-6 py-3 bg-[#FF1F1F] text-white text-xs font-medium uppercase tracking-[0.2em] hover:bg-[#CC0000] transition-colors duration-200"
            >
              Checkout
            </Link>

            <div className="mt-4 p-3 border border-[#E8E8E8] bg-mist">
              <p className="text-[#2B2B2B]/50 text-[10px] uppercase tracking-[0.2em] mb-1">Pay in 3 Installments</p>
              <p className="text-[#2B2B2B] text-[10px] leading-relaxed">
                Split your payment into 3 interest-free installments with your bank credit card at checkout.
              </p>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
