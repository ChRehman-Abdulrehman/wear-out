// Post-build prerender: injects per-route SEO HTML into dist/ so crawlers
// see titles, meta, headings, links and structured data without executing JavaScript.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import {
  CATEGORIES,
  categoryUrl,
  findSubcategory,
  findSubSubcategory,
  findTopCategory,
  normalizeCategoryTree,
} from './src/categories.js';
import { CATEGORY_SEO, HOME_SEO, SITE_URL, productMetaTitle, productMetaDescription, productSupportCopy, blogMetaTitle } from './src/data/seoContent.mjs';
import { FAQS } from './src/data/faqs.mjs';
import { adaptBlogs } from './src/lib/blogCopy.mjs';
import { pricing } from './src/lib/pricing.js';
import { buildSocialMeta, normalizeSocialImage } from './src/lib/socialMeta.mjs';
import { flattenProductImages } from './src/lib/productVariants.js';

const DIST = decodeURIComponent(new URL('./dist/', import.meta.url).pathname).replace(/^\/([A-Za-z]:)/, '$1');
const API_CANDIDATES = [
  process.env.PRERENDER_API,
  'http://localhost:5000/api',
  'https://wearout.shop/api',
].filter(Boolean);

const SITE = SITE_URL;

const esc = (s = '') => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const SITE_LINKS = `<nav aria-label="Explore Wear Out"><a href="/">Home</a> | <a href="/shirts/">Shirts</a> | <a href="/trousers/">Pants / Trousers</a> | <a href="/winter-wear/">Winter Wear</a> | <a href="/shoes/">Shoes</a> | <a href="/caps/">Caps</a> | <a href="/watches/">Watches</a> | <a href="/accessories/">Accessories</a> | <a href="/unstitch/">Un Stitch</a> | <a href="/herbals/">Herbals</a> | <a href="/bulk-orders/">Bulk Orders</a> | <a href="/about/">About</a> | <a href="/blog/">Blog</a> | <a href="/contact/">Contact</a> | <a href="/faq/">FAQ</a></nav>`;

async function api(path) {
  for (const base of API_CANDIDATES) {
    try {
      const r = await fetch(base + path, { signal: AbortSignal.timeout(5000) });
      if (!r.ok) continue;
      const data = await r.json();
      const list = data?.blogs || data?.products || data;
      if (Array.isArray(list) && list.length > 0) return data;
    } catch { /* try next */ }
  }
  return null;
}

async function fetchJson(path) {
  for (const base of API_CANDIDATES) {
    try {
      const r = await fetch(base + path, { signal: AbortSignal.timeout(5000) });
      if (!r.ok) continue;
      return await r.json();
    } catch { /* try next */ }
  }
  return null;
}

async function fetchFullBlog(blog) {
  if (!blog?.slug) return blog;
  const data = await fetchJson(`/blog/${encodeURIComponent(blog.slug)}`);
  const full = data?.blog || data;
  return full && typeof full === 'object' && !Array.isArray(full) ? { ...blog, ...full } : blog;
}

async function fetchAllProducts() {
  const all = [];
  for (let page = 1; page <= 10; page++) {
    const res = await api(`/products?limit=100&page=${page}`);
    const list = res?.products || res || [];
    if (!Array.isArray(list) || list.length === 0) break;
    all.push(...list);
    if (list.length < 100) break;
  }
  return all;
}

function hasCurrentTaxonomy(tree) {
  const find = (items, slug) => (items || []).find((item) => item.slug === slug);
  const hasPath = (topSlug, childSlug, subSlug) => {
    const top = find(tree, topSlug);
    const child = top && find(top.children, childSlug);
    return Boolean(child && (!subSlug || find(child.children, subSlug)));
  };
  return (
    hasPath('shirts', 't-shirts', 'graphic-tees') &&
    hasPath('trousers', 'jeans', 'slim-fit') &&
    hasPath('winter-wear', 'jackets', 'puffer-jackets') &&
    hasPath('shoes') &&
    !find(tree, 'hoodies')
  );
}

const pageUrl = (path) => `${SITE}${path === '/' ? '/' : path}`;
const productUrl = (id) => `${SITE}/product/${id}/`;
const productImage = (product) => flattenProductImages(product)[0] || product?.image || '';

function productListSchema(products) {
  return products.slice(0, 20).map((p, i) => ({
    '@type': 'ListItem',
    position: i + 1,
    url: productUrl(p._id),
    name: p.name,
    offers: {
      '@type': 'Offer',
      price: pricing(p).current,
      priceCurrency: 'PKR',
      availability: p.inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
    },
  }));
}

function buildCategoryPage({ top, child = null, subSubcategory = null, products, categories }) {
  const seo = child ? null : CATEGORY_SEO[top.slug];
  const label = subSubcategory?.label || child?.label || top.label;
  const path = categoryUrl(top, child, subSubcategory);

  const list = products.filter(
    (p) =>
      p.category === top.value &&
      (!child || p.subcategory === child.value) &&
      (!subSubcategory || p.subSubcategory === subSubcategory.value) &&
      p.status !== 'draft'
  );
  const related = (seo?.related || [])
    .map((slug) => categories.find((c) => c.slug === slug))
    .filter(Boolean);
  const url = pageUrl(path);
  const cover = list.find((p) => productImage(p));
  const image = cover ? productImage(cover) : '';

  const title = subSubcategory
    ? subSubcategory.seoTitle || `${subSubcategory.label} ${child.label} | Wear Out`
    : child
      ? child.seoTitle || `${child.label} ${top.label} | Wear Out`
      : seo?.title || top.seoTitle || `${top.label} Collection | Wear Out`;
  const desc = subSubcategory
    ? subSubcategory.seoDescription ||
      `Shop ${subSubcategory.label.toLowerCase()} ${child.label.toLowerCase()} from Wear Out with cash on delivery across Pakistan.`
    : child
      ? child.seoDescription || `Shop ${child.label.toLowerCase()} ${top.label.toLowerCase()} from Wear Out with cash on delivery across Pakistan.`
      : seo?.description || top.seoDescription || `Shop premium ${top.label.toLowerCase()} from Wear Out with cash on delivery across Pakistan.`;
  const h1 = subSubcategory
    ? subSubcategory.h1 || `${subSubcategory.label} ${child.label}`
    : child
      ? child.h1 || `${child.label} ${top.label}`
      : seo?.h1 || top.h1 || label;
  const intro = subSubcategory
    ? subSubcategory.intro || `Shop ${subSubcategory.label.toLowerCase()} from our ${child.label.toLowerCase()} collection.`
    : child
      ? child.intro || `Shop ${child.label.toLowerCase()} from our ${top.label.toLowerCase()} collection.`
      : seo?.intro || top.intro || 'Premium staples from the Wear Out collection.';
  const sections = seo?.sections || [];

  const childLinks = (top.children || []).length > 0
    ? `<h2>Shop ${esc(top.label)} by style</h2><ul>${top.children
        .map((item) => `<li><a href="${categoryUrl(top, item)}">${esc(item.label)}</a></li>`)
        .join('')}</ul>`
    : '';
  const grandchildLinks = child?.children?.length > 0
    ? `<h2>Shop ${esc(child.label)} by style</h2><ul>${child.children
        .map((item) => `<li><a href="${categoryUrl(top, child, item)}">${esc(item.label)}</a></li>`)
        .join('')}</ul>`
    : '';
  const relatedLinks = related.length > 0
    ? `<h2>Related categories</h2><ul>${related.map((r) => `<li><a href="${categoryUrl(r)}">${esc(r.label)}</a></li>`).join('')}</ul>`
    : '';
  const crumbs = [`<a href="/">Home</a>`];
  if (!child) {
    crumbs.push(`<span>${esc(top.label)}</span>`);
  } else {
    crumbs.push(`<a href="${categoryUrl(top)}">${esc(top.label)}</a>`);
    if (!subSubcategory) {
      crumbs.push(`<span>${esc(child.label)}</span>`);
    } else {
      crumbs.push(`<a href="${categoryUrl(top, child)}">${esc(child.label)}</a>`);
      crumbs.push(`<span>${esc(subSubcategory.label)}</span>`);
    }
  }

  const body = `
    <nav aria-label="Breadcrumb">${crumbs.join(' / ')}</nav>
    <p>${esc(intro)}</p>
    ${childLinks}
    ${grandchildLinks}
    ${sections.map((section) => `<h2>${esc(section.heading)}</h2><p>${esc(section.text)}</p>`).join('\n')}
    ${list.length > 0 ? `<h2>Shop ${esc(label)}</h2><ul>${list.slice(0, 20).map((p) => `<li><a href="/product/${esc(p._id)}/">${esc(p.name)}</a></li>`).join('')}</ul>` : ''}
    ${relatedLinks}`;

  const breadcrumbItems = [
    { '@type': 'ListItem', position: 1, name: 'Home', item: pageUrl('/') },
    { '@type': 'ListItem', position: 2, name: top.label, item: pageUrl(categoryUrl(top)) },
  ];
  if (child) {
    breadcrumbItems.push({ '@type': 'ListItem', position: 3, name: child.label, item: pageUrl(categoryUrl(top, child)) });
  }
  if (subSubcategory) {
    breadcrumbItems.push({ '@type': 'ListItem', position: 4, name: subSubcategory.label, item: url });
  }

  return {
    path,
    title,
    desc,
    h1,
    body,
    type: 'category',
    image,
    imageAlt: cover ? `${cover.name} - ${label} collection at Wear Out` : `${label} collection at Wear Out`,
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [
        { '@type': 'BreadcrumbList', itemListElement: breadcrumbItems },
        {
          '@type': 'CollectionPage',
          name: h1,
          description: desc,
          url,
          mainEntity: {
            '@type': 'ItemList',
            name: `${label} Products`,
            numberOfItems: list.length,
            itemListElement: productListSchema(list),
          },
        },
      ],
    },
  };
}

function buildProductPage(product, categories) {
  const cat = findTopCategory(categories, product.category);
  const sub = cat && product.subcategory ? findSubcategory(cat, product.subcategory) : null;
  const grand = sub && product.subSubcategory ? findSubSubcategory(sub, product.subSubcategory) : null;
  const pr = pricing(product);
  const url = pageUrl(`/product/${product._id}/`);
  const description = product.description || `Shop ${product.name} from Wear Out Pakistan with cash on delivery.`;
  const supportCopy = productSupportCopy(product.name, product.category);
  const image = productImage(product);
  const schemaImage = image ? normalizeSocialImage(image).url : undefined;

  const categoryCrumbs = cat
    ? ` / <a href="${categoryUrl(cat)}">${esc(cat.label)}</a>${sub ? ` / <a href="${categoryUrl(cat, sub)}">${esc(sub.label)}</a>` : ''}${
        grand ? ` / <a href="${categoryUrl(cat, sub, grand)}">${esc(grand.label)}</a>` : ''
      }`
    : '';
  const body = `
    <nav aria-label="Breadcrumb"><a href="/">Home</a>${categoryCrumbs} / <span>${esc(product.name)}</span></nav>
    <p>${esc(description)}</p>
    ${supportCopy ? `<p>${esc(supportCopy)}</p>` : ''}
    <p>Price: Rs ${esc(pr.current)} - cash on delivery across Pakistan.</p>${SITE_LINKS}`;

  return {
    path: `/product/${product._id}/`,
    title: productMetaTitle(product.name, pr.current),
    desc: productMetaDescription(product.name, pr.current, description, product.category),
    h1: product.name,
    body,
    type: 'product',
    image,
    imageAlt: `${product.name} - Wear Out`,
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: product.name,
      description,
      image: schemaImage,
      brand: { '@type': 'Brand', name: 'Wear Out' },
      url,
      offers: {
        '@type': 'Offer',
        priceCurrency: 'PKR',
        price: pr.current,
        availability: product.inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
        url,
      },
    },
  };
}

function buildPages(blogs, products, categories = CATEGORIES) {
  const faqBody = `<p>Delivery, COD, sizing, returns and bulk orders — everything answered about shopping at Wear Out Pakistan.</p>
    <h2>Common questions</h2>
    ${FAQS.map((f) => `<h3>${esc(f.q)}</h3><p>${esc(f.a)}</p>`).join('\n')}
    ${SITE_LINKS}`;
  const coverBlog = blogs.find((b) => b.image);

  const homeCategoryList = categories
    .map((top) => `<li><a href="${categoryUrl(top)}">${esc(top.label)}</a>${
      top.children?.length
        ? ` — ${top.children.map((child) => `<a href="${categoryUrl(top, child)}">${esc(child.label)}</a>`).join(', ')}`
        : ''
    }</li>`)
    .join('');
  const categoryPages = categories.flatMap((top) => [
    buildCategoryPage({ top, child: null, products, categories }),
    ...(top.children || []).flatMap((child) => [
      buildCategoryPage({ top, child, products, categories }),
      ...(child.children || []).map((subSubcategory) =>
        buildCategoryPage({ top, child, subSubcategory, products, categories })
      ),
    ]),
  ]);

  const staticPages = [
    {
      path: '/',
      title: HOME_SEO.title,
      desc: HOME_SEO.description,
      h1: HOME_SEO.h1,
      body: `<p>${esc(HOME_SEO.intro)}</p>
        <h2>Shop Streetwear Categories</h2>
        <ul>${homeCategoryList}</ul>
        <h2>Why Wear Out?</h2>
        <ul><li>Cash on delivery across Pakistan</li><li>Easy exchange support</li><li>Streetwear fits for everyday outfits</li><li>Bulk and reseller pricing for shopkeepers</li></ul>`,
      type: 'home',
      jsonLd: null,
    },
    {
      path: '/home-page/',
      title: 'Wear Out - Streetwear Hero',
      desc: 'Streetwear that speaks. Bold fits, clean lines. Shop premium shirts, pants, winter wear, shoes, caps, watches, accessories & unstitched fabric.',
      h1: 'WEAR OUT',
      body: `<p>Streetwear that speaks. Bold fits, clean lines.</p>${SITE_LINKS}`,
      type: 'home',
      robots: 'noindex, follow',
    },
    {
      path: '/hero/',
      title: 'Wear Out - Streetwear Hero',
      desc: 'Streetwear that speaks. Bold fits, clean lines. Shop premium shirts, pants, winter wear, shoes, caps, watches, accessories & unstitched fabric.',
      h1: 'WEAR OUT',
      body: `<p>Streetwear that speaks. Bold fits, clean lines.</p>${SITE_LINKS}`,
      type: 'home',
      robots: 'noindex, follow',
    },
    {
      path: '/about/',
      title: 'About Wear Out — Pakistan Boldest Streetwear Brand',
      desc: 'Learn about Wear Out, a Pakistani streetwear brand focused on bold fits, everyday style and cash on delivery across Pakistan. Explore our story and collection.',
      h1: 'WEAR OUT',
      body: `<p>We believe clothing is armor. Wear Out is Pakistan's boldest streetwear brand — premium fits, honest pricing, cash on delivery everywhere.</p>${SITE_LINKS}`,
    },
    {
      path: '/contact/',
      title: 'Contact Wear Out — WhatsApp Support & Order Help Pakistan',
      desc: 'Contact Wear Out for help with orders, sizing, products and delivery across Pakistan. Reach our support team on WhatsApp for quick answers and order assistance.',
      h1: 'CONTACT',
      body: `<p>Questions about sizing, orders or delivery? Reach Wear Out on WhatsApp — fast human support across Pakistan.</p>${SITE_LINKS}`,
    },
    {
      path: '/faq/',
      title: 'FAQ | Delivery, COD, Sizing & Returns | Wear Out Pakistan',
      desc: 'Find answers to common questions about Wear Out orders, cash on delivery, delivery, sizes, returns, exchanges and bulk orders across Pakistan and online shopping.',
      h1: 'FAQ',
      body: faqBody,
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: FAQS.map((f) => ({
          '@type': 'Question',
          name: f.q,
          acceptedAnswer: { '@type': 'Answer', text: f.a },
        })),
      },
    },
    {
      path: '/bulk-orders/',
      title: 'Bulk & Wholesale Streetwear Orders Pakistan | Wear Out',
      desc: 'Explore bulk and wholesale ordering for shopkeepers and resellers in Pakistan. Contact Wear Out for special pricing on streetwear orders and reseller support.',
      h1: 'Bulk Orders & Resellers',
      body: `<p>Shopkeeper or reseller? Get wholesale pricing on Wear Out streetwear — bulk orders across Pakistan.</p>${SITE_LINKS}`,
    },
    {
      path: '/search/',
      title: 'Search | Wear Out',
      desc: 'Search Wear Out - premium streetwear in Pakistan.',
      h1: 'SEARCH',
      body: `<p>Search Wear Out for shirts, pants, winter wear, shoes, caps, watches and accessories.</p>${SITE_LINKS}`,
      robots: 'noindex, follow',
    },
    {
      path: '/cart/',
      title: 'Shopping Cart - Wear Out Pakistan',
      desc: 'Your Wear Out shopping cart.',
      h1: 'YOUR CART',
      body: `<p>Review the pieces in your Wear Out shopping cart before checkout.</p>${SITE_LINKS}`,
      robots: 'noindex, nofollow',
    },
    {
      path: '/checkout/',
      title: 'Checkout - Wear Out Pakistan',
      desc: 'Complete your Wear Out order with cash on delivery across Pakistan.',
      h1: 'CHECKOUT',
      body: `<p>Complete your Wear Out order with cash on delivery across Pakistan.</p>${SITE_LINKS}`,
      robots: 'noindex, nofollow',
    },
    {
      path: '/track/',
      title: 'Track Your Order — Wear Out Pakistan | Live Status',
      desc: 'Track your Wear Out order using your order reference or phone number. Check the latest delivery status for your streetwear order anywhere in Pakistan.',
      h1: 'TRACK ORDER',
      body: `<p>Enter your order reference or WhatsApp number to see live delivery status.</p>${SITE_LINKS}`,
      robots: 'noindex, nofollow',
    },
    {
      path: '/returns/',
      title: 'Return & Exchange Policy — Wear Out Pakistan | Support',
      desc: 'Read the Wear Out return and exchange process for orders in Pakistan. Learn how to raise an issue after delivery and contact our support team for help.',
      h1: 'RETURN & EXCHANGE',
      body: `<p>Wrong size or changed your mind? Request a return or exchange within 7 days — process takes minutes on WhatsApp.</p>${SITE_LINKS}`,
    },
    {
      path: '/wishlist/',
      title: 'My Wishlist — Wear Out Pakistan | Saved Streetwear',
      desc: 'Save your favourite Wear Out streetwear pieces in one place. Keep track of shirts, pants, winter wear, sneakers, caps and accessories before you order with cash on delivery.',
      h1: 'WISHLIST',
      body: `<p>Save the fits you love and come back when you are ready — COD available on every order.</p>${SITE_LINKS}`,
      robots: 'noindex, follow',
    },
    {
      path: '/blog/',
      title: 'Streetwear Blog Pakistan — Style Guides & Tips | Wear Out',
      desc: 'Read streetwear style guides, outfit ideas and buying tips for Pakistan from the Wear Out blog. Explore practical advice for shirts, pants, winter wear, shoes and more.',
      h1: 'BLOG',
      body: `<p>Style guides, outfit ideas and smart shopping tips for Pakistani streetwear.</p><ul>${blogs.slice(0, 12).map((b) => `<li><a href="/blog/${esc(b.slug)}/">${esc(b.title)}</a></li>`).join('')}</ul>${SITE_LINKS}`,
      image: coverBlog?.image || '',
      imageAlt: coverBlog?.title || 'Wear Out streetwear blog',
    },
    ...categoryPages,
    ...blogs.map((b) => ({
      path: `/blog/${b.slug}/`,
      title: blogMetaTitle(b.title),
      desc: b.metaDescription || b.excerpt || `Read ${b.title} on the Wear Out blog.`,
      h1: b.title,
      body: `<nav aria-label="Breadcrumb"><a href="/">Home</a> / <a href="/blog/">Blog</a> / <span>${esc(b.title)}</span></nav><p>${esc(b.excerpt || '')}</p>${(b.content || '').slice(0, 2500)}${SITE_LINKS}`,
      type: 'article',
      image: b.image || '',
      imageAlt: b.title,
    })),
    ...products.map((p) => buildProductPage(p, categories)),
  ];

  return staticPages;
}

function buildSitemap(pages) {
  const skip = new Set(['/home/', '/home-page/', '/hero/', '/wishlist/', '/track/', '/search/', '/cart/', '/checkout/']);
  const today = new Date().toISOString().slice(0, 10);
  const urls = pages
    .filter((p) => !skip.has(p.path))
    .map((p) => {
      const loc = pageUrl(p.path);
      const priority = p.path === '/'
        ? '1.0'
        : p.type === 'category'
          ? '0.9'
          : p.type === 'product'
            ? '0.8'
            : p.type === 'article'
              ? '0.7'
              : '0.6';
      const changefreq = p.type === 'article' ? 'monthly' : 'weekly';
      return `  <url><loc>${esc(loc)}</loc><lastmod>${today}</lastmod><changefreq>${changefreq}</changefreq><priority>${priority}</priority></url>`;
    });
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`;
}

const escapeRegExp = (value = '') => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function replaceMeta(html, attr, key, value) {
  const pattern = new RegExp(`<meta ${attr}="${escapeRegExp(key)}" content="[^"]*"[^>]*>`);
  const tag = `<meta ${attr}="${key}" content="${esc(value)}" data-rh="true" />`;
  if (pattern.test(html)) return html.replace(pattern, () => tag);
  return html.replace('</head>', () => `  ${tag}\n</head>`);
}

function removeMeta(html, attr, key) {
  const pattern = new RegExp(`\\s*<meta ${attr}="${escapeRegExp(key)}"[^>]*>`);
  return html.replace(pattern, '');
}

function inject(baseHtml, page) {
  const meta = buildSocialMeta({
    title: page.title,
    description: page.desc,
    image: page.image,
    imageAlt: page.imageAlt,
    url: page.path,
    type: page.type,
  });

  let html = baseHtml
    .replace(/<title>[^<]*<\/title>/, () => `<title>${esc(meta.title)}</title>`)
    .replace(/<meta name="description" content="[^"]*"[^>]*>/, () => `<meta name="description" content="${esc(meta.description)}" data-rh="true" />`)
    .replace(/<link rel="canonical" href="[^"]*"[^>]*>/, () => `<link rel="canonical" href="${esc(meta.url)}" data-rh="true" />`)
    .replace(
      '<div id="root"></div>',
      () => `<div id="root"><div class="prerender-seo"><h1>${esc(page.h1)}</h1>${page.body}</div></div>`
    );

  const metaTags = [
    ['property', 'og:type', meta.type],
    ['property', 'og:site_name', meta.siteName],
    ['property', 'og:locale', meta.locale],
    ['property', 'og:title', meta.title],
    ['property', 'og:description', meta.description],
    ['property', 'og:url', meta.url],
    ['property', 'og:image', meta.image],
    ['property', 'og:image:alt', meta.imageAlt],
    ['name', 'twitter:card', meta.twitterCard],
    ['name', 'twitter:url', meta.url],
    ['name', 'twitter:title', meta.title],
    ['name', 'twitter:description', meta.description],
    ['name', 'twitter:image', meta.image],
    ['name', 'twitter:image:alt', meta.imageAlt],
  ];
  for (const [attr, key, value] of metaTags) html = replaceMeta(html, attr, key, value);

  const optionalTags = [
    ['property', 'og:image:secure_url', meta.image.startsWith('https://') ? meta.image : ''],
    ['property', 'og:image:type', meta.imageType || ''],
    ['property', 'og:image:width', meta.imageWidth ? String(meta.imageWidth) : ''],
    ['property', 'og:image:height', meta.imageHeight ? String(meta.imageHeight) : ''],
  ];
  for (const [attr, key, value] of optionalTags) {
    html = value ? replaceMeta(html, attr, key, value) : removeMeta(html, attr, key);
  }

  if (page.robots) html = replaceMeta(html, 'name', 'robots', page.robots);

  if (page.jsonLd !== null) {
    const jsonLd = page.jsonLd || {
      '@context': 'https://schema.org',
      '@type': page.type === 'article' ? 'Article' : 'WebPage',
      name: meta.title,
      description: meta.description,
      url: meta.url,
    };
    const safeJson = JSON.stringify(jsonLd).replace(/</g, '\\u003c');
    html = html.replace('</head>', () => `<script type="application/ld+json" data-rh="true">${safeJson}</script></head>`);
  }

  return html;
}

async function run() {
  const indexPath = join(DIST, 'index.html');
  if (!existsSync(indexPath)) {
    console.log('[prerender] dist/index.html missing - run vite build first');
    process.exit(0);
  }
  const baseHtml = readFileSync(indexPath, 'utf8');

  const blogRes = await api('/blog?limit=50');
  const blogList = (blogRes?.blogs || blogRes || []).filter((b) => b.published !== false);
  const blogs = adaptBlogs(await Promise.all(blogList.map(fetchFullBlog)));
  const products = await fetchAllProducts();
  const categoryRes = await fetchJson('/categories');
  const fetchedCategories = normalizeCategoryTree(categoryRes?.categories);
  const categories = hasCurrentTaxonomy(fetchedCategories) ? fetchedCategories : CATEGORIES;
  if (!hasCurrentTaxonomy(fetchedCategories)) {
    console.log('[prerender] API taxonomy is not updated yet; using bundled 3-level category tree');
  }
  const categoryPageCount = categories.reduce(
    (sum, top) =>
      sum +
      1 +
      (top.children || []).reduce((childSum, child) => childSum + 1 + (child.children?.length || 0), 0),
    0
  );

  if (products.length === 0) {
    console.log('[prerender] warning: API returned no products; product pages/sitemap entries will be missing');
  }
  if (blogs.length === 0) {
    console.log('[prerender] warning: API returned no blogs; blog entries will be missing');
  }

  const pages = buildPages(blogs, products, categories);
  let count = 0;
  for (const page of pages) {
    const dir = page.path === '/' ? DIST : join(DIST, page.path.replace(/^\//, ''));
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'index.html'), inject(baseHtml, page));
    count++;
  }

  const sitemap = buildSitemap(pages);
  writeFileSync(join(DIST, 'sitemap.xml'), sitemap);

  console.log(`[prerender] generated ${count} SEO pages (${categoryPageCount} category pages, ${blogs.length} blogs, ${products.length} products)`);
  console.log(`[prerender] sitemap.xml written (${(sitemap.match(/<url>/g) || []).length} entries)`);
}

run().catch((e) => {
  console.log('[prerender] skipped:', e.message);
  process.exit(0);
});
