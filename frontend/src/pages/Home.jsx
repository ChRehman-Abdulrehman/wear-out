import { useEffect, useState } from 'react';
import SEO from '../components/SEO';
import api from '../api';
import Hero from '../components/Hero';
import CollectionSection from '../components/CollectionSection';
import { useConfig } from '../context/ConfigContext';
import { getProductImages, imgUrl } from '../lib/img';
import { HOME_SEO } from '../data/seoContent.mjs';

export default function Home() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const config = useConfig();
  const homeImages = config?.homeImages || {};

  useEffect(() => {
    api
      .getProducts({ limit: 100 })
      .then((res) => {
        const list = res.products || res || [];
        setProducts(list.filter((p) => p.status !== 'draft'));
      })
      .catch(() => setProducts([]))
      .finally(() => setLoading(false));
  }, []);

  const inStock = products.filter((p) => p.inStock);
  const byCat = (cat) => inStock.filter((p) => p.category === cat);
  const cover = (list) => {
    const first = list.find((p) => getProductImages(p).length > 0);
    return first ? imgUrl(getProductImages(first)[0]) : '/assets/featured-hero.webp';
  };

  const shirts = byCat('Shirts');
  const winterWear = byCat('Winter Wear');
  const shoes = byCat('Shoes');
  const unstitch = byCat('Un Stitch');
  const trousers = byCat('Trousers');
  const accessories = [...byCat('Accessories'), ...byCat('Watches'), ...byCat('Caps')];

  const sections = [
    {
      image: homeImages.newArrivals || cover(shirts.length ? shirts : products),
      label: 'New',
      title: 'New Arrivals',
      buttons: [
        { label: 'Shop Shirts', to: '/shirts/' },
        { label: 'Shop Winter Wear', to: '/winter-wear/' },
      ],
      products: inStock.slice(0, 12),
      viewAllHref: '/shirts/',
    },
    {
      image: homeImages.shirts || cover(shirts),
      label: 'Essentials',
      title: 'Shirts',
      buttons: [{ label: 'Shop Shirts', to: '/shirts/' }],
      products: shirts.slice(0, 12),
      viewAllHref: '/shirts/',
    },
    {
      image: homeImages.winterWear || cover(winterWear),
      label: 'Layering',
      title: 'Winter Wear',
      buttons: [{ label: 'Shop Winter Wear', to: '/winter-wear/' }],
      products: winterWear.slice(0, 12),
      viewAllHref: '/winter-wear/',
    },
    {
      image: homeImages.trousers || cover(trousers),
      label: 'Denim & Cargo',
      title: 'Pants & Trousers',
      buttons: [{ label: 'Shop Pants & Trousers', to: '/trousers/' }],
      products: trousers.slice(0, 12),
      viewAllHref: '/trousers/',
    },
    {
      image: homeImages.shoes || cover(shoes),
      label: 'Step Up',
      title: 'Shoes',
      buttons: [{ label: 'Shop Shoes', to: '/shoes/' }],
      products: shoes.slice(0, 12),
      viewAllHref: '/shoes/',
    },
    {
      image: homeImages.unstitch || cover(unstitch),
      label: 'Fabric',
      title: 'Un Stitch',
      buttons: [{ label: 'Shop Un Stitch', to: '/unstitch/' }],
      products: unstitch.slice(0, 12),
      viewAllHref: '/unstitch/',
    },
  ].filter((s) => s.products.length > 0);

  const showAccessories = accessories.length > 0;

  return (
    <div className="bg-mist text-[#2B2B2B]">
      <SEO
        title={HOME_SEO.title}
        description={HOME_SEO.description}
        url="/"
      />

      <Hero image={homeImages.hero} />

      <section className="max-w-4xl mx-auto px-4 pt-12 pb-2 text-center">
        <h1 className="font-display text-3xl md:text-5xl text-[#2B2B2B] tracking-wider uppercase mb-4">
          {HOME_SEO.h1}
        </h1>
        <p className="text-sm md:text-base leading-relaxed text-[#2B2B2B]/70">
          {HOME_SEO.intro}
        </p>
      </section>

      <div className="flex items-center justify-center gap-4 px-6 pt-10 pb-0">
        <span className="h-px w-12 sm:w-20 bg-[#2B2B2B]/20" />
        <p className="text-[10px] uppercase tracking-[0.3em] text-[#FF1F1F] text-center">
          Fresh Drops · Made for Pakistan
        </p>
        <span className="h-px w-12 sm:w-20 bg-[#2B2B2B]/20" />
      </div>

      {loading ? (
        <div className="py-16">
          <div className="w-full h-[280px] sm:h-[380px] lg:h-[480px] bg-[#2B2B2B]/10 animate-pulse" />
          <div className="mt-8 px-4 md:px-6 flex gap-4 overflow-hidden">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="w-[46%] sm:w-[220px] lg:w-[240px] shrink-0 space-y-3">
                <div className="aspect-[3/4] bg-white border border-[#E8E8E8] animate-pulse" />
                <div className="h-3 w-3/4 bg-[#2B2B2B]/10 animate-pulse" />
                <div className="h-3 w-1/3 bg-[#2B2B2B]/10 animate-pulse" />
              </div>
            ))}
          </div>
        </div>
      ) : (
        <>
          {sections.map((section) => (
            <CollectionSection key={section.title} {...section} />
          ))}

          {showAccessories && (
            <CollectionSection
              image={homeImages.accessories || cover(accessories)}
              label="Finish"
              title="Accessories"
              buttons={[{ label: 'Shop Accessories', to: '/accessories/' }]}
              products={accessories.slice(0, 12)}
              viewAllHref="/accessories/"
            />
          )}
        </>
      )}
    </div>
  );
}
