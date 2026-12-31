import { useEffect, useRef, useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { LayoutGroup, motion } from 'framer-motion';
import api from '../api';
import { useCart } from '../context/CartContext';
import Magnetic from '../components/motion/Magnetic';
import { flyToCartFromElement } from '../lib/flyToCart';
import { shakeElement } from '../lib/pageTransition';
import { useConfig } from '../context/ConfigContext';
import ReviewSection from '../components/ReviewSection';
import StarRating from '../components/StarRating';
import ProductCarousel from '../components/ProductCarousel';
import SEO from '../components/SEO';
import SizeGuide from '../components/SizeGuide';
import SaleCountdown from '../components/SaleCountdown';
import NotifyMe from '../components/NotifyMe';
import RelatedStrip from '../components/RelatedStrip';
import ProductColorGallery from '../components/ProductColorGallery';
import { ProductDetailSkeleton } from '../components/Skeletons';
import WishlistButton from '../components/WishlistButton';
import { productMetaTitle, productMetaDescription, productSupportCopy } from '../data/seoContent.mjs';
import WhatsAppOrderButton from '../components/WhatsAppOrderButton';
import { getProductImages } from '../lib/img';
import { getColorHex, getExtraGalleryImages, getProductColors, isLightHex } from '../lib/productVariants';
import { pricing } from '../lib/pricing';
import { categoryUrl, findSubcategory, findSubSubcategory, findTopCategory } from '../categories';
import { useCategories } from '../context/CategoryContext';
import { trackView } from '../lib/recent';

const SHOE_SIZE_TABLE = [
  { us: '8', uk: '7', pk: '41' },
  { us: '8.5', uk: '7.5', pk: '42' },
  { us: '9', uk: '8', pk: '42-43' },
  { us: '9.5', uk: '8.5', pk: '43' },
  { us: '10', uk: '9', pk: '43-44' },
  { us: '10.5', uk: '9.5', pk: '44' },
  { us: '11', uk: '10', pk: '44-45' },
  { us: '12', uk: '11', pk: '46' },
];

export default function ProductDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addItem } = useCart();
  const config = useConfig();
  const { categories } = useCategories();
  const [product, setProduct] = useState(null);
  const [size, setSize] = useState('');
  const [color, setColor] = useState('');
  const [qty, setQty] = useState(1);
  const [shoeSize, setShoeSize] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const galleryRef = useRef(null);
  const colorGroupRef = useRef(null);
  const sizeGroupRef = useRef(null);
  const shoeGroupRef = useRef(null);

  useEffect(() => {
    api
      .getProduct(id)
      .then((p) => {
        setProduct(p);
        setSize(p.sizes?.[0] || '');
        setColor(getProductColors(p)[0]?.name || '');
        trackView(p);
      })
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <ProductDetailSkeleton />;
  if (!product) return <p className="text-slate-400 p-10">Product not found.</p>;

  const deliveryCharge = Number(config?.deliveryCharge) || 400;
  const colors = getProductColors(product);
  const selectedColor = colors.find((item) => item.name === color) || colors[0] || null;
  const flatImages = getProductImages(product);
  let galleryImages = flatImages;
  if (selectedColor) {
    galleryImages = selectedColor.images.length > 0 ? selectedColor.images : getExtraGalleryImages(product);
    if (galleryImages.length === 0) galleryImages = flatImages;
  }
  const isShoes = product.category === 'Shoes';
  const pr = pricing(product);
  const category = findTopCategory(categories, product.category);
  const subcategory = category && product.subcategory ? findSubcategory(category, product.subcategory) : null;
  const subSubcategory =
    subcategory && product.subSubcategory ? findSubSubcategory(subcategory, product.subSubcategory) : null;
  const categoryPathLabel = [
    category?.label || product.category,
    subcategory ? ` / ${subcategory.label}` : '',
    subSubcategory ? ` / ${subSubcategory.label}` : '',
  ].join('');
  const supportCopy = productSupportCopy(product.name, product.category);

  const SHOE_SIZES = ['8', '9', '10', '11', '12'];

  const requireSelections = () => {
    if (colors.length > 0 && !selectedColor) {
      setError('Please select a color.');
      toast.error('Please select a color');
      shakeElement(colorGroupRef.current);
      return false;
    }
    if (!size) {
      setError('Please select size');
      toast.error('Please select size');
      shakeElement(sizeGroupRef.current);
      return false;
    }
    if (isShoes && !shoeSize) {
      setError('Please select your foot size (8-12).');
      toast.error('Please select size');
      shakeElement(shoeGroupRef.current);
      return false;
    }
    return true;
  };

  const handleAdd = () => {
    if (!requireSelections()) return;
    addItem(product, size, qty, isShoes ? shoeSize : undefined, selectedColor?.name || '', { openDrawer: false });
    setError('');
    toast.success('Added to cart!');
    const sourceImg =
      galleryRef.current?.querySelector('[data-gallery-active="true"]') ||
      galleryRef.current?.querySelector('img');
    flyToCartFromElement(sourceImg);
  };

  const handleBuyNow = () => {
    if (!requireSelections()) return;
    navigate('/checkout', {
      state: {
        buyNow: {
          product,
          size,
          quantity: qty,
          shoeSize: isShoes ? shoeSize : undefined,
          color: selectedColor?.name || '',
          image: galleryImages[0] || product.image || '',
        },
      },
    });
  };

  const selectGalleryColor = (name) => {
    setColor(name || '');
    document.getElementById('product-gallery')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="wo-handoff max-w-6xl mx-auto px-4 py-12">
      <SEO
        title={productMetaTitle(product.name, pr.current)}
        description={productMetaDescription(product.name, pr.current, product.description, product.category)}
        image={galleryImages[0] || product.image}
        imageAlt={selectedColor ? `${product.name} in ${selectedColor.name}` : product.name}
        url={`/product/${product._id}/`}
        type="product"
        jsonLd={{
          '@context': 'https://schema.org',
          '@type': 'Product',
          name: product.name,
          description: product.description,
          image: galleryImages[0] || product.image,
          brand: { '@type': 'Brand', name: 'Wear Out' },
          offers: {
            '@type': 'Offer',
            priceCurrency: 'PKR',
            price: pr.current,
            availability: product.inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
            url: `https://wearout.shop/product/${product._id}/`,
          },
        }}
      />
      <nav aria-label="Breadcrumb" className="text-xs uppercase tracking-wider text-slate-500 mb-6">
        <Link to="/" className="hover:text-[#FF1F1F] transition-colors">
          Home
        </Link>
        {category && (
          <>
            <span className="mx-2 text-slate-400">/</span>
            <Link to={categoryUrl(category)} className="hover:text-[#FF1F1F] transition-colors">
              {category.label}
            </Link>
          </>
        )}
        {subcategory && (
          <>
            <span className="mx-2 text-slate-400">/</span>
            <Link to={categoryUrl(category, subcategory)} className="hover:text-[#FF1F1F] transition-colors">
              {subcategory.label}
            </Link>
          </>
        )}
        {subSubcategory && (
          <>
            <span className="mx-2 text-slate-400">/</span>
            <Link
              to={categoryUrl(category, subcategory, subSubcategory)}
              className="hover:text-[#FF1F1F] transition-colors"
            >
              {subSubcategory.label}
            </Link>
          </>
        )}
        <span className="mx-2 text-slate-400">/</span>
        <span aria-current="page">{product.name}</span>
      </nav>
      <div id="product-gallery" className="grid md:grid-cols-2 gap-10 scroll-mt-24">
        <div ref={galleryRef} className="bg-[#F4F2EE] rounded-xl overflow-hidden border border-gold/20 shadow-[0_14px_34px_rgba(43,43,43,0.08)]">
          <ProductCarousel
            key={selectedColor?.name || 'default'}
            images={galleryImages}
            alt={selectedColor ? `${product.name} in ${selectedColor.name}` : product.name}
            className="w-full"
          />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs uppercase tracking-widest text-gold border border-gold/40 px-2 py-1 rounded">
              {categoryPathLabel}
            </span>
            <WishlistButton productId={product._id} />
            {product.inStock ? (
              <span className="text-xs uppercase tracking-wider text-green-700 bg-green-100 border border-green-300 px-2 py-1 rounded">
                ✓ Available in Stock
              </span>
            ) : (
              <span className="text-xs uppercase tracking-wider text-red-600 bg-red-100 border border-red-300 px-2 py-1 rounded">
                Out of Stock
              </span>
            )}
          </div>
          <h1 className="font-display text-5xl text-slate-800 mt-4 tracking-wide">{product.name}</h1>
          {product.shopName && (
            <p className="text-sm text-slate-400 mt-1">Sold by <span className="text-gold">{product.shopName}</span></p>
          )}
          {product.rating > 0 && (
            <div className="flex items-center gap-2 mt-2">
              <StarRating value={product.rating} />
              <span className="text-sm text-slate-400">{Number(product.rating).toFixed(1)}</span>
            </div>
          )}
          <div className="mt-3 flex items-baseline gap-3 flex-wrap">
            <p className="text-gold text-2xl font-semibold">Rs {pr.current.toLocaleString()}</p>
            {pr.onSale && (
              <>
                <p className="text-slate-400 text-lg line-through">Rs {pr.price.toLocaleString()}</p>
                <span className="text-xs font-bold uppercase tracking-wider text-white bg-red-600 border border-red-700 px-2 py-1 rounded">
                  Save {pr.discountPct}%
                </span>
              </>
            )}
          </div>
          <div className="mt-4 flex items-start gap-2 border border-[#FF1F1F]/30 bg-[#FF1F1F]/5 px-3 py-2.5">
            <span className="mt-0.5 shrink-0 bg-[#FF1F1F] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
              5% OFF
            </span>
            <p className="text-xs leading-relaxed text-[#2B2B2B]">
              <strong>Advance payment offer:</strong> agar aap product ki advance payment karte hain to har product
              par extra 5% discount milega.
            </p>
          </div>
          <SaleCountdown saleStart={product.saleStart} saleEnd={product.saleEnd} />
          {Number(product.stock) > 0 && Number(product.stock) <= 5 && (
            <p className="mt-2 text-xs font-semibold text-red-600 uppercase tracking-wider">
              🔥 Only {Number(product.stock)} left in stock
            </p>
          )}
          <p className="text-slate-600 mt-4 leading-relaxed">{product.description}</p>
          {supportCopy && (
            <p className="text-sm text-slate-500 mt-3 leading-relaxed">{supportCopy}</p>
          )}

          {colors.length > 0 && (
            <div className="mt-6">
              <div className="flex items-center justify-between gap-3">
                <span className="block text-sm text-slate-500 uppercase tracking-wider">Select Color</span>
                {selectedColor && (
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-700">
                    {selectedColor.name}
                  </span>
                )}
              </div>
              <div ref={colorGroupRef} className="flex flex-wrap gap-2 mt-2">
                <LayoutGroup id="pd-color">
                  {colors.map((item) => {
                    const swatch = getColorHex(item.name, item.hex);
                    const active = selectedColor?.name.toLowerCase() === item.name.toLowerCase();
                    return (
                      <button
                        type="button"
                        key={item.name}
                        onClick={() => setColor(item.name)}
                        aria-pressed={active}
                        className={`relative isolate inline-flex items-center gap-2 min-h-[2.5rem] rounded-md border px-3 py-2 text-xs font-semibold uppercase tracking-wider transition-colors ${
                          active
                            ? 'border-gold text-ink'
                            : 'border-gold/25 text-slate-700 hover:border-gold'
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="pd-color-pill"
                            className="absolute inset-0 -z-10 rounded-md bg-gold/15"
                            transition={{ type: 'spring', stiffness: 480, damping: 38 }}
                          />
                        )}
                        <span
                          className={`h-5 w-5 rounded-full border ${isLightHex(swatch) ? 'border-slate-300' : 'border-black/10'}`}
                          style={{ backgroundColor: swatch }}
                        />
                        {item.name}
                      </button>
                    );
                  })}
                </LayoutGroup>
              </div>
            </div>
          )}

          <div className="mt-6">
            <div className="flex items-center justify-between">
              <span className="block text-sm text-slate-500 uppercase tracking-wider">Select Size</span>
              <SizeGuide category={category?.value || product.category} />
            </div>
            <div ref={sizeGroupRef} className="flex flex-wrap gap-2 mt-2">
              <LayoutGroup id="pd-size">
                {product.sizes.map((s) => (
                  <button
                    type="button"
                    key={s}
                    onClick={() => setSize(s)}
                    aria-pressed={size === s}
                    className={`wo-toggle relative isolate h-11 min-w-[2.75rem] overflow-hidden px-2 rounded-md border text-sm font-semibold transition-colors ${
                      size === s
                        ? 'border-gold text-ink'
                        : 'border-gold/30 text-slate-800 hover:border-gold'
                    }`}
                  >
                    {size === s && (
                      <motion.span
                        layoutId="pd-size-pill"
                        className="absolute inset-0 -z-10 rounded-md bg-gold"
                        transition={{ type: 'spring', stiffness: 520, damping: 40 }}
                      />
                    )}
                    {s}
                  </button>
                ))}
              </LayoutGroup>
            </div>
          </div>

          {isShoes && (
            <div className="mt-4 bg-slate-50 border border-gold/20 rounded-lg p-4">
              <h4 className="text-sm font-semibold text-slate-700 mb-2 uppercase tracking-wider">Size Conversion</h4>
              <table className="w-full text-sm text-left">
                <thead>
                  <tr className="text-slate-500 border-b border-slate-200">
                    <th className="py-1.5 pr-4">US Size</th>
                    <th className="py-1.5 pr-4">UK Size</th>
                    <th className="py-1.5">PK/EU Size</th>
                  </tr>
                </thead>
                <tbody>
                  {SHOE_SIZE_TABLE.map((row) => (
                    <tr key={row.us} className={`border-b border-slate-100 ${size === row.us ? 'bg-gold/10 font-semibold' : ''}`}>
                      <td className="py-1.5 pr-4">{row.us}</td>
                      <td className="py-1.5 pr-4">{row.uk}</td>
                      <td className="py-1.5">{row.pk}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {isShoes && (
            <div ref={shoeGroupRef} className="mt-4">
              <label className="text-sm text-slate-500 mb-1 block uppercase tracking-wider">Foot Size *</label>
              <select
                className="input-field"
                value={shoeSize}
                onChange={(e) => setShoeSize(e.target.value)}
                required
              >
                <option value="">Select your size</option>
                {SHOE_SIZES.map((s) => (
                  <option key={s} value={s}>US {s}</option>
                ))}
              </select>
              <p className="text-xs text-slate-400 mt-1">Required for shoe orders</p>
            </div>
          )}

          <div className="mt-4">
            <span className="block text-sm text-slate-500 mb-2 uppercase tracking-wider">Quantity</span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="wo-toggle h-10 w-10 rounded-md border border-gold/30 text-slate-800 hover:border-gold text-lg font-bold flex items-center justify-center"
              >
                −
              </button>
              <span className="w-10 text-center text-lg font-semibold text-slate-800">{qty}</span>
              <button
                type="button"
                onClick={() => setQty((q) => q + 1)}
                className="wo-toggle h-10 w-10 rounded-md border border-gold/30 text-slate-800 hover:border-gold text-lg font-bold flex items-center justify-center"
              >
                +
              </button>
            </div>
          </div>

          {error && <p className="text-red-400 text-sm mt-3">{error}</p>}

          {product.inStock ? (
            <>
              <div className="flex gap-3 mt-6">
                <Magnetic className="flex-1">
                  <button onClick={handleAdd} className="wo-press btn-outline w-full inline-flex items-center justify-center">
                    Add to Cart
                  </button>
                </Magnetic>
                <Magnetic className="flex-1">
                  <button onClick={handleBuyNow} className="wo-press btn-gold w-full inline-flex items-center justify-center">
                    Buy Now
                  </button>
                </Magnetic>
              </div>
              <WhatsAppOrderButton
                product={product}
                size={size}
                qty={qty}
                shoeSize={shoeSize}
                color={selectedColor?.name || ''}
                price={pr.current}
              />
            </>
          ) : (
            <NotifyMe product={product} />
          )}

          <ul className="mt-8 text-slate-600 text-sm space-y-1">
            <li> Cash on Delivery - pay product on delivery.</li>
            <li> Delivery charges Rs {deliveryCharge.toLocaleString()} paid in advance.</li>
            <li> 5% extra discount on advance payment of product.</li>
            <li> Premium quality, bold streetwear fit.</li>
          </ul>
        </div>
      </div>

      <ProductColorGallery
        product={product}
        selectedColor={selectedColor?.name || ''}
        onSelectColor={selectGalleryColor}
      />
      <RelatedStrip currentId={product._id} category={product.category} />
      <ReviewSection productId={id} />
    </div>
  );
}


