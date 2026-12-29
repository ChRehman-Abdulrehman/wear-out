const LETTER_SIZES = ['S', 'M', 'L', 'XL', 'XXL'];
const TROUSER_SIZES = Array.from({ length: 23 }, (_, index) => String(20 + index));

function node(seedKey, name, slug, order, extra = {}) {
  return {
    seedKey,
    name,
    slug,
    value: slug,
    order,
    ...extra,
  };
}

const SHIRT_CHILDREN = [
  node('sub:shirts:casual-shirts', 'Casual Shirts', 'casual-shirts', 10),
  node('sub:shirts:formal-shirts', 'Formal Shirts', 'formal-shirts', 20),
  node('sub:shirts:polo-shirts', 'Polo Shirts', 'polo-shirts', 30),
  node('sub:shirts:t-shirts', 'T-Shirts', 't-shirts', 40, {
    children: [
      node('sub:shirts:t-shirts:crew-neck', 'Crew Neck', 'crew-neck', 10),
      node('sub:shirts:t-shirts:v-neck', 'V-Neck', 'v-neck', 20),
      node('sub:shirts:t-shirts:oversized-drop-shoulder', 'Oversized / Drop Shoulder', 'oversized-drop-shoulder', 30),
      node('sub:shirts:t-shirts:graphic-tees', 'Graphic Tees', 'graphic-tees', 40),
    ],
  }),
  node('sub:shirts:checkered-flannel-shirts', 'Checkered / Flannel Shirts', 'checkered-flannel-shirts', 50),
  node('sub:shirts:denim-shirts', 'Denim Shirts', 'denim-shirts', 60),
  node('sub:shirts:oxford-shirts', 'Oxford Shirts', 'oxford-shirts', 70),
  node('sub:shirts:overshirts-shackets', 'Overshirts / Shackets', 'overshirts-shackets', 80),
];

const TROUSER_CHILDREN = [
  node('sub:trousers:jeans', 'Jeans', 'jeans', 10, {
    children: [
      node('sub:trousers:jeans:slim-fit', 'Slim Fit', 'slim-fit', 10),
      node('sub:trousers:jeans:straight-fit', 'Straight Fit', 'straight-fit', 20),
      node('sub:trousers:jeans:baggy-relaxed-fit', 'Baggy / Relaxed Fit', 'baggy-relaxed-fit', 30),
    ],
  }),
  node('sub:trousers:chinos', 'Chinos', 'chinos', 20),
  node('sub:trousers:cargo-pants', 'Cargo Pants', 'cargo-pants', 30),
  node('sub:trousers:formal-pants', 'Formal Pants', 'formal-pants', 40),
  node('sub:trousers:casual-trousers', 'Casual Trousers', 'casual-trousers', 50),
  node('sub:trousers:joggers', 'Joggers', 'joggers', 60),
  node('sub:trousers:sweatpants', 'Sweatpants', 'sweatpants', 70),
  node('sub:trousers:track-pants', 'Track Pants', 'track-pants', 80),
];

const WINTER_CHILDREN = [
  node('sub:winter-wear:hoodies', 'Hoodies', 'hoodies', 10),
  node('sub:winter-wear:sweatshirts', 'Sweatshirts', 'sweatshirts', 20),
  node('sub:winter-wear:jackets', 'Jackets', 'jackets', 30, {
    children: [
      node('sub:winter-wear:jackets:puffer-jackets', 'Puffer Jackets', 'puffer-jackets', 10),
      node('sub:winter-wear:jackets:bomber-jackets', 'Bomber Jackets', 'bomber-jackets', 20),
      node('sub:winter-wear:jackets:denim-jackets', 'Denim Jackets', 'denim-jackets', 30),
      node('sub:winter-wear:jackets:leather-faux-leather-jackets', 'Leather / Faux Leather Jackets', 'leather-faux-leather-jackets', 40),
      node('sub:winter-wear:jackets:varsity-jackets', 'Varsity Jackets', 'varsity-jackets', 50),
    ],
  }),
  node('sub:winter-wear:coats-blazers', 'Coats & Blazers', 'coats-blazers', 40),
  node('sub:winter-wear:sweaters-cardigans', 'Sweaters & Cardigans', 'sweaters-cardigans', 50),
  node('sub:winter-wear:tracksuits', 'Tracksuits', 'tracksuits', 60, {
    tryOnSlot: 'top',
    tryOnLayer: 1,
    tryOnSecondarySlot: 'bottom',
  }),
  node('sub:winter-wear:gilets-sleeveless-jackets', 'Gilets / Sleeveless Jackets', 'gilets-sleeveless-jackets', 70),
];

const SHOE_CHILDREN = [
  node('sub:shoes:sneakers', 'Sneakers', 'sneakers', 10),
  node('sub:shoes:casual-shoes', 'Casual Shoes', 'casual-shoes', 20),
  node('sub:shoes:formal-shoes', 'Formal Shoes', 'formal-shoes', 30),
  node('sub:shoes:loafers-moccasins', 'Loafers & Moccasins', 'loafers-moccasins', 40),
  node('sub:shoes:sports-running-shoes', 'Sports & Running Shoes', 'sports-running-shoes', 50),
  node('sub:shoes:boots', 'Boots', 'boots', 60),
  node('sub:shoes:sandals-peshawari-chappals', 'Sandals & Peshawari Chappals', 'sandals-peshawari-chappals', 70),
  node('sub:shoes:slides-flip-flops', 'Slides & Flip-Flops', 'slides-flip-flops', 80),
];

const DEFAULT_CATEGORIES = [
  {
    seedKey: 'cat:shirts',
    name: 'Shirts',
    slug: 'shirts',
    value: 'Shirts',
    navGroup: 'main',
    showInNav: true,
    order: 10,
    sizeMode: 'letter',
    sizes: LETTER_SIZES,
    tryOnSlot: 'top',
    tryOnLayer: 2,
    seoTitle: 'Shirts for Men in Pakistan | Casual, Formal & T-Shirts | Wear Out',
    seoDescription: 'Shop casual shirts, formal shirts, polo shirts, t-shirts and more from Wear Out with cash on delivery across Pakistan.',
    h1: 'Shirts for Men in Pakistan',
    intro: 'Casual, formal, polo and graphic tees, plus denim, Oxford and flannel shirts built for everyday wear.',
    children: SHIRT_CHILDREN,
  },
  {
    seedKey: 'cat:trousers',
    name: 'Pants / Trousers',
    slug: 'trousers',
    value: 'Trousers',
    navGroup: 'main',
    showInNav: true,
    order: 20,
    sizeMode: 'numeric',
    sizes: TROUSER_SIZES,
    tryOnSlot: 'bottom',
    tryOnLayer: 1,
    seoTitle: 'Pants & Trousers for Men in Pakistan | Jeans, Chinos & Cargo | Wear Out',
    seoDescription: 'Shop jeans, chinos, cargo pants, formal pants, joggers, sweatpants and track pants from Wear Out with cash on delivery across Pakistan.',
    h1: 'Pants & Trousers for Men in Pakistan',
    intro: 'From slim and straight jeans to chinos, cargos, joggers and formal pants, find the fit that works for your everyday rotation.',
    children: TROUSER_CHILDREN,
  },
  {
    seedKey: 'cat:winter-wear',
    name: 'Winter Wear',
    slug: 'winter-wear',
    value: 'Winter Wear',
    previousSlugs: ['hoodies'],
    navGroup: 'main',
    showInNav: true,
    order: 30,
    sizeMode: 'letter',
    sizes: LETTER_SIZES,
    tryOnSlot: 'top',
    tryOnLayer: 3,
    seoTitle: 'Winter Wear for Men in Pakistan | Hoodies, Jackets & Sweatshirts | Wear Out',
    seoDescription: 'Shop hoodies, sweatshirts, jackets, coats, sweaters and tracksuits from Wear Out with cash on delivery across Pakistan.',
    h1: 'Winter Wear for Men in Pakistan',
    intro: 'Hoodies, sweatshirts, jackets and layers made for Pakistani winters and everyday streetwear.',
    children: WINTER_CHILDREN,
  },
  {
    seedKey: 'cat:shoes',
    name: 'Shoes',
    slug: 'shoes',
    value: 'Shoes',
    navGroup: 'main',
    showInNav: true,
    order: 40,
    sizeMode: 'legacy',
    sizes: [],
    tryOnSlot: 'shoes',
    tryOnLayer: 1,
    seoTitle: 'Shoes for Men in Pakistan | Sneakers, Loafers & Boots | Wear Out',
    seoDescription: 'Shop sneakers, casual shoes, formal shoes, loafers, boots, sandals and slides from Wear Out with cash on delivery across Pakistan.',
    h1: 'Shoes for Men in Pakistan',
    intro: 'Sneakers, loafers, boots and everyday footwear to finish every fit.',
    children: SHOE_CHILDREN,
  },
  {
    seedKey: 'cat:unstitch',
    name: 'Un Stitch',
    slug: 'unstitch',
    value: 'Un Stitch',
    navGroup: 'main',
    showInNav: true,
    order: 50,
    sizeMode: 'legacy',
    sizes: [],
    tryOnSlot: 'none',
    tryOnLayer: 1,
    seoTitle: 'Un Stitch Fabric Pakistan | Wear Out',
    seoDescription: 'Shop unstitched fabric from Wear Out with cash on delivery across Pakistan.',
    h1: 'Un Stitch',
    intro: 'Unstitched fabric for custom tailoring.',
    children: [],
  },
  {
    seedKey: 'cat:caps',
    name: 'Caps',
    slug: 'caps',
    value: 'Caps',
    navGroup: 'accessories',
    showInNav: false,
    order: 60,
    sizeMode: 'legacy',
    sizes: [],
    tryOnSlot: 'head',
    tryOnLayer: 1,
    seoTitle: 'Caps Pakistan | Wear Out',
    seoDescription: 'Shop streetwear caps from Wear Out with cash on delivery across Pakistan.',
    h1: 'Caps',
    intro: 'Streetwear caps to top off your look.',
    children: [],
  },
  {
    seedKey: 'cat:watches',
    name: 'Watches',
    slug: 'watches',
    value: 'Watches',
    navGroup: 'accessories',
    showInNav: false,
    order: 70,
    sizeMode: 'legacy',
    sizes: [],
    tryOnSlot: 'accessory',
    tryOnLayer: 1,
    seoTitle: 'Watches Pakistan | Wear Out',
    seoDescription: 'Shop watches from Wear Out with cash on delivery across Pakistan.',
    h1: 'Watches',
    intro: 'Finishing pieces for every outfit.',
    children: [],
  },
  {
    seedKey: 'cat:accessories',
    name: 'Accessories',
    slug: 'accessories',
    value: 'Accessories',
    navGroup: 'accessories',
    showInNav: false,
    order: 80,
    sizeMode: 'legacy',
    sizes: [],
    tryOnSlot: 'accessory',
    tryOnLayer: 1,
    seoTitle: 'Accessories Pakistan | Wear Out',
    seoDescription: 'Shop streetwear accessories from Wear Out with cash on delivery across Pakistan.',
    h1: 'Accessories',
    intro: 'The details that complete a fit.',
    children: [],
  },
  {
    seedKey: 'cat:herbals',
    name: 'Herbals',
    slug: 'herbals',
    value: 'Herbals',
    navGroup: 'accessories',
    showInNav: false,
    order: 90,
    sizeMode: 'legacy',
    sizes: [],
    tryOnSlot: 'none',
    tryOnLayer: 1,
    seoTitle: 'Herbals Pakistan | Wear Out',
    seoDescription: 'Shop herbal products from Wear Out with cash on delivery across Pakistan.',
    h1: 'Herbals',
    intro: 'Natural everyday essentials.',
    children: [],
  },
];

function flattenDefaults() {
  const flat = [];
  const walk = (nodes, parent = null, level = 0, navGroup = null) => {
    for (const item of nodes) {
      flat.push({ ...item, parent, level, navGroup: navGroup || item.navGroup || 'main' });
      walk(item.children || [], item, level + 1, navGroup || item.navGroup || 'main');
    }
  };
  walk(DEFAULT_CATEGORIES);
  return flat;
}

module.exports = {
  DEFAULT_CATEGORIES,
  flattenDefaults,
  LEGACY_LETTER_SIZES: ['S', 'M', 'L', 'XL'],
  LEGACY_MAX_NUMERIC_SIZE: 60,
  LEGACY_MIN_NUMERIC_SIZE: 10,
  LETTER_SIZES,
  TROUSER_SIZES,
};
