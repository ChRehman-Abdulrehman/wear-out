import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import ProductCard from '../components/ProductCard';
import HangingRail from '../components/HangingRail';
import SEO from '../components/SEO';
import { ProductGridSkeleton } from '../components/Skeletons';
import api from '../api';
import { useCategories } from '../context/CategoryContext';
import { categoryUrl, findTopCategory, resolveCategoryPath } from '../categories';
import { pricing } from '../lib/pricing';
import { getProductImages } from '../lib/img';
import { CATEGORY_SEO, SITE_URL } from '../data/seoContent.mjs';

const CHIP_BASE = 'border px-4 py-2 text-xs uppercase tracking-wider transition-colors';
const CHIP_ACTIVE = 'border-[#FF1F1F] bg-[#FF1F1F] text-white';
const CHIP_IDLE = 'border-[#2B2B2B]/20 text-[#2B2B2B] hover:border-[#FF1F1F] hover:text-[#FF1F1F]';

export default function Category() {
  const { pathname } = useLocation();
  const { categories, previousSlugs, loading: categoriesLoading } = useCategories();
  const segments = pathname.split('/').filter(Boolean);
  const [parentSlug, childSlug, subSubSlug] = segments;

  const { top, child, subSubcategory } = useMemo(
    () => resolveCategoryPath(categories, parentSlug, childSlug, subSubSlug),
    [categories, parentSlug, childSlug, subSubSlug]
  );

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [gender, setGender] = useState('');

  const value = top?.value || '';
  const subValue = child?.value || '';
  const subSubValue = subSubcategory?.value || '';

  useEffect(() => {
    if (!top) return undefined;
    let active = true;
    setLoading(true);
    const params = { category: value };
    if (child) params.subcategory = subValue;
    if (subSubcategory) params.subSubcategory = subSubValue;
    if (gender) params.gender = gender;
    api
      .getProducts(params)
      .then((r) => {
        if (active) setProducts(r.products || r || []);
      })
      .catch(() => {
        if (active) setProducts([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [value, subValue, subSubValue, child, subSubcategory, gender, top]);

  if (!top && !categoriesLoading) {
    const redirect = previousSlugs[parentSlug];
    if (redirect) return <Navigate to={redirect} replace />;
    return (
      <div className="max-w-7xl mx-auto px-4 py-16">
        <SEO title="Category Not Found | Wear Out" description="The category you were looking for is unavailable." url={pathname} robots="noindex, follow" />
        <h1 className="font-display text-4xl text-[#2B2B2B] uppercase tracking-wider mb-3">Category not found</h1>
        <p className="text-slate-500 mb-6">This collection may have moved or is no longer available.</p>
        <Link to="/" className="btn-gold inline-block">Back to Home</Link>
      </div>
    );
  }

  if (!top) {
    return <div className="max-w-7xl mx-auto px-4 py-12"><ProductGridSkeleton count={8} /></div>;
  }

  if (childSlug && !child) {
    const redirect = previousSlugs[childSlug];
    if (redirect) return <Navigate to={redirect} replace />;
    return (
      <div className="max-w-7xl mx-auto px-4 py-16">
        <SEO title="Collection Not Found | Wear Out" description="The collection you were looking for is unavailable." url={pathname} robots="noindex, follow" />
        <h1 className="font-display text-4xl text-[#2B2B2B] uppercase tracking-wider mb-3">Collection not found</h1>
        <p className="text-slate-500 mb-6">Browse all {top.label.toLowerCase()} instead.</p>
        <Link to={categoryUrl(top)} className="btn-gold inline-block">View {top.label}</Link>
      </div>
    );
  }

  if (subSubSlug && !subSubcategory) {
    const redirect = previousSlugs[subSubSlug];
    if (redirect) return <Navigate to={redirect} replace />;
    return (
      <div className="max-w-7xl mx-auto px-4 py-16">
        <SEO title="Collection Not Found | Wear Out" description="The collection you were looking for is unavailable." url={pathname} robots="noindex, follow" />
        <h1 className="font-display text-4xl text-[#2B2B2B] uppercase tracking-wider mb-3">Collection not found</h1>
        <p className="text-slate-500 mb-6">Browse all {child.label.toLowerCase()} instead.</p>
        <Link to={categoryUrl(top, child)} className="btn-gold inline-block">View {child.label}</Link>
      </div>
    );
  }

  const label = subSubcategory?.label || child?.label || top.label;
  const knownSeo = !child ? CATEGORY_SEO[top.slug] : null;
  const pagePath = categoryUrl(top, child, subSubcategory);
  const pageUrl = `${SITE_URL}${pagePath}`;

  const title = subSubcategory
    ? subSubcategory.seoTitle || `${subSubcategory.label} ${child.label} | Wear Out`
    : child
      ? child.seoTitle || `${child.label} ${top.label} | Wear Out`
      : knownSeo?.title || top.seoTitle || `${top.label} Collection - Streetwear Pakistan`;
  const description = subSubcategory
    ? subSubcategory.seoDescription ||
      `Shop ${subSubcategory.label.toLowerCase()} ${child.label.toLowerCase()} from Wear Out with cash on delivery across Pakistan.`
    : child
      ? child.seoDescription || `Shop ${child.label.toLowerCase()} ${top.label.toLowerCase()} from Wear Out with cash on delivery across Pakistan.`
      : knownSeo?.description || top.seoDescription || `Shop premium ${top.label.toLowerCase()} from Wear Out. Pakistan's boldest streetwear brand with cash on delivery.`;
  const heading = subSubcategory
    ? subSubcategory.h1 || `${subSubcategory.label} ${child.label}`
    : child
      ? child.h1 || `${child.label} ${top.label}`
      : knownSeo?.h1 || top.h1 || label;
  const intro = subSubcategory
    ? subSubcategory.intro || `Shop ${subSubcategory.label.toLowerCase()} from our ${child.label.toLowerCase()} collection.`
    : child
      ? child.intro || `Shop ${child.label.toLowerCase()} from our ${top.label.toLowerCase()} collection.`
      : knownSeo?.intro || top.intro || 'Premium staples from the Wear Out collection.';
  const sections = !child ? knownSeo?.sections || [] : [];
  const related = (knownSeo?.related || [])
    .map((relatedSlug) => findTopCategory(categories, relatedSlug))
    .filter(Boolean);

  const coverProduct = products.find((product) => getProductImages(product).length > 0);
  const coverImage = coverProduct ? getProductImages(coverProduct)[0] : '';

  const breadcrumbItems = [
    { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
    { '@type': 'ListItem', position: 2, name: top.label, item: `${SITE_URL}${categoryUrl(top)}` },
  ];
  if (child) {
    breadcrumbItems.push({
      '@type': 'ListItem',
      position: 3,
      name: child.label,
      item: `${SITE_URL}${categoryUrl(top, child)}`,
    });
  }
  if (subSubcategory) {
    breadcrumbItems.push({
      '@type': 'ListItem',
      position: 4,
      name: subSubcategory.label,
      item: pageUrl,
    });
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-12">
      <SEO
        title={title}
        description={description}
        url={pagePath}
        image={coverImage}
        imageAlt={coverProduct ? `${coverProduct.name} - ${label} collection at Wear Out` : `${label} collection at Wear Out`}
        jsonLd={{
          '@context': 'https://schema.org',
          '@graph': [
            { '@type': 'BreadcrumbList', itemListElement: breadcrumbItems },
            {
              '@type': 'CollectionPage',
              name: heading,
              description,
              url: pageUrl,
              mainEntity: {
                '@type': 'ItemList',
                name: `${label} Products`,
                numberOfItems: products.length,
                itemListElement: products.slice(0, 20).map((p, i) => ({
                  '@type': 'ListItem',
                  position: i + 1,
                  url: `${SITE_URL}/product/${p._id}/`,
                  name: p.name,
                  offers: {
                    '@type': 'Offer',
                    price: pricing(p).current,
                    priceCurrency: 'PKR',
                    availability: p.inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
                  },
                })),
              },
            },
          ],
        }}
      />

      <nav aria-label="Breadcrumb" className="text-xs uppercase tracking-wider text-slate-500 mb-4">
        <Link to="/" className="hover:text-[#FF1F1F] transition-colors">Home</Link>
        <span className="mx-2 text-slate-400">/</span>
        {!child ? (
          <span aria-current="page">{top.label}</span>
        ) : (
          <>
            <Link to={categoryUrl(top)} className="hover:text-[#FF1F1F] transition-colors">{top.label}</Link>
            <span className="mx-2 text-slate-400">/</span>
            {!subSubcategory ? (
              <span aria-current="page">{child.label}</span>
            ) : (
              <>
                <Link to={categoryUrl(top, child)} className="hover:text-[#FF1F1F] transition-colors">{child.label}</Link>
                <span className="mx-2 text-slate-400">/</span>
                <span aria-current="page">{subSubcategory.label}</span>
              </>
            )}
          </>
        )}
      </nav>

      <h1 className="font-display text-4xl md:text-5xl text-metallic tracking-wider mb-2 uppercase">{heading}</h1>
      <p className="text-slate-500 mb-6 max-w-3xl">{intro}</p>

      {top.children?.length > 0 && (
        <div className="mb-8">
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-widest text-slate-500">Shop {top.label} by style</p>
          <div className="flex flex-wrap gap-2">
            <Link
              to={categoryUrl(top)}
              className={`${CHIP_BASE} ${!child ? CHIP_ACTIVE : CHIP_IDLE}`}
            >
              All {top.label}
            </Link>
            {top.children.map((item) => (
              <Link
                key={item.slug}
                to={categoryUrl(top, item)}
                className={`${CHIP_BASE} ${child?.slug === item.slug ? CHIP_ACTIVE : CHIP_IDLE}`}
              >
                {item.label}
              </Link>
            ))}
          </div>

          {child?.children?.length > 0 && (
            <div className="mt-4 border-l-2 border-[#FF1F1F]/30 pl-4">
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-widest text-slate-500">
                Shop {child.label} by style
              </p>
              <div className="flex flex-wrap gap-2">
                <Link
                  to={categoryUrl(top, child)}
                  className={`${CHIP_BASE} ${!subSubcategory ? CHIP_ACTIVE : CHIP_IDLE}`}
                >
                  All {child.label}
                </Link>
                {child.children.map((item) => (
                  <Link
                    key={item.slug}
                    to={categoryUrl(top, child, item)}
                    className={`${CHIP_BASE} ${subSubcategory?.slug === item.slug ? CHIP_ACTIVE : CHIP_IDLE}`}
                  >
                    {item.label}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {value === 'Un Stitch' && (
        <div className="flex items-center gap-3 mb-6">
          <label htmlFor="category-gender" className="text-sm text-slate-600 font-medium">Filter by:</label>
          <select
            id="category-gender"
            value={gender}
            onChange={(e) => setGender(e.target.value)}
            className="input-field w-auto min-w-[120px]"
          >
            <option value="">All</option>
            <option value="Male">Male</option>
            <option value="Female">Female</option>
            <option value="Unisex">Unisex</option>
          </select>
        </div>
      )}

      {loading ? (
        <ProductGridSkeleton count={8} />
      ) : products.length === 0 ? (
        <p className="text-slate-400">No products in this collection yet.</p>
      ) : (
        <div className="wo-handoff">
          <HangingRail
            products={products}
            label={`${label} · Latest drops`}
            title="On the rail"
            className="mb-10 rounded-2xl border border-[#1c1b1a]/10"
          />
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {products.map((p) => (
              <ProductCard key={p._id} product={p} hideCategory />
            ))}
          </div>
        </div>
      )}

      <section className="mt-16 max-w-4xl">
        {sections.map((section) => (
          <div key={section.heading} className="mb-8">
            <h2 className="font-display text-2xl text-[#2B2B2B] tracking-wide mb-3">{section.heading}</h2>
            <p className="text-sm md:text-base leading-relaxed text-slate-600">{section.text}</p>
          </div>
        ))}

        {related.length > 0 && (
          <div className="border-t border-[#E8E8E8] pt-6">
            <h2 className="font-display text-2xl text-[#2B2B2B] tracking-wide mb-3">Related categories</h2>
            <div className="flex flex-wrap gap-3">
              {related.map((item) => (
                <Link
                  key={item.slug}
                  to={categoryUrl(item)}
                  className="border border-[#2B2B2B]/20 px-4 py-2 text-xs uppercase tracking-wider text-[#2B2B2B] hover:border-[#FF1F1F] hover:text-[#FF1F1F] transition-colors"
                >
                  {item.label}
                </Link>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
