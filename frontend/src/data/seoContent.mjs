export const SITE_URL = 'https://wearout.shop';

export const META_DESCRIPTION_FALLBACK =
  'Shop Wear Out streetwear online in Pakistan with cash on delivery and nationwide support.';

export function fitMetaDescription(value) {
  let text = String(value || '').replace(/\s+/g, ' ').trim();
  if (!text) text = META_DESCRIPTION_FALLBACK;
  if (text.length < 140) {
    const extensions = [
      META_DESCRIPTION_FALLBACK,
      'Order with cash on delivery across Pakistan and WhatsApp order support.',
    ];
    for (const extension of extensions) {
      if (text.length >= 140) break;
      text = `${text} ${extension}`.replace(/\s+/g, ' ').trim();
    }
  }
  if (text.length < 140) {
    text = `${text} Shop Wear Out streetwear online in Pakistan.`.replace(/\s+/g, ' ').trim();
  }
  if (text.length > 155) {
    const cut = text.slice(0, 154);
    const lastSpace = cut.lastIndexOf(' ');
    text = `${(lastSpace > 80 ? cut.slice(0, lastSpace) : cut).trimEnd()}.`;
  }
  return text;
}

export function fitTitle(prefix, suffix = ' | Wear Out', max = 60) {
  let text = String(prefix || '').replace(/\s+/g, ' ').trim();
  const room = max - suffix.length;
  if (text.length > room) {
    const cut = text.slice(0, room - 1);
    const lastSpace = cut.lastIndexOf(' ');
    text = `${(lastSpace > 15 ? cut.slice(0, lastSpace) : cut).trimEnd()}…`;
  }
  return `${text}${suffix}`;
}

export function productMetaTitle(name, price) {
  const base = `${String(name || '').replace(/\s+/g, ' ').trim()} - Rs ${price}`;
  const short = fitTitle(base, ' | Wear Out');
  if (short.length >= 50) return short;
  const long = fitTitle(base, ' | Wear Out Pakistan');
  return long.length >= 50 && long.length <= 60 ? long : short;
}

export function blogMetaTitle(title) {
  const base = String(title || '').replace(/\s+/g, ' ').trim();
  const short = fitTitle(base, ' | Wear Out');
  if (short.length >= 50) return short;
  const long = fitTitle(base, ' | Wear Out Pakistan');
  return long.length >= 50 && long.length <= 60 ? long : short;
}

const PRODUCT_META_TAILS = {
  Shirts: 'Shop hoodies, sweatshirts and track jackets in Pakistan with COD.',
  Shoes: "Shop men's shoes, loafers and slip-on sneakers in Pakistan with COD.",
  Trousers: 'Shop cargo pants and trousers in Pakistan with cash on delivery.',
  Caps: 'Shop snapback and streetwear caps in Pakistan with cash on delivery.',
  Watches: 'Shop streetwear watches in Pakistan with cash on delivery.',
  Accessories: 'Shop streetwear accessories in Pakistan with cash on delivery.',
  Herbals: 'Shop herbal products online in Pakistan with cash on delivery.',
};

const cleanMetaText = (value) =>
  String(value || '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim();

export function productMetaDescription(name, price, _description, category) {
  const cleanName = cleanMetaText(name) || 'Wear Out product';
  const tail = PRODUCT_META_TAILS[category] || 'Shop streetwear in Pakistan with cash on delivery.';
  const fullLead = `Shop ${cleanName} in Pakistan for Rs ${price} at Wear Out.`;
  const compactSuffix = ` - Rs ${price}.`;
  const compactLead = `${cleanName}${compactSuffix}`;
  let lead = fullLead;
  if (`${lead} ${tail}`.length > 155) {
    lead = compactLead;
    if (`${lead} ${tail}`.length > 155) {
      const room = Math.max(20, 155 - tail.length - 1 - compactSuffix.length);
      let shortName = cleanName.slice(0, room);
      const lastSpace = shortName.lastIndexOf(' ');
      if (lastSpace > 12) shortName = shortName.slice(0, lastSpace);
      lead = `${shortName.trimEnd()}${compactSuffix}`;
    }
  }
  let text = `${lead} ${tail}`;
  if (text.length < 140) {
    const filler = ' Explore details and order online.';
    const shortFiller = ' Order online.';
    const pad = text.length + filler.length <= 155 ? filler : shortFiller;
    if (text.length + pad.length <= 155) text = `${lead}${pad} ${tail}`;
  }
  return fitMetaDescription(text);
}

const PRODUCT_SUPPORT_COPY = {
  Shirts: 'Explore hoodies, half-zip sweatshirts and track jackets for men in Pakistan.',
  Shoes: "Explore men's shoes, suede penny loafers and knit slip-on sneakers in Pakistan.",
};

export function productSupportCopy(name, category) {
  const copy = PRODUCT_SUPPORT_COPY[category];
  if (!copy) return '';
  const cleanName = cleanMetaText(name);
  return `Shop the ${cleanName} and more at Wear Out. ${copy} Order with cash on delivery across Pakistan.`;
}

export const HOME_SEO = {
  title: 'Premium Streetwear in Pakistan | Wear Out',
  description:
    'Shop premium streetwear in Pakistan at Wear Out. Explore hoodies, trousers, caps, shoes, watches, accessories and unstitched fabric with cash on delivery.',
  h1: 'Premium Streetwear in Pakistan: Wear Your Confidence',
  intro:
    `Wear Out is a Pakistani streetwear brand for people who want their everyday outfits to feel intentional. Our collection brings together hoodies, cargo trousers, caps, sneakers, watches, accessories and unstitched fabric in a bold, modern direction. Whether you are building a relaxed weekend look or updating your daily rotation, you can shop by category and explore the latest pieces in one place. Every product page shows the available sizes, colours and stock so you can choose with confidence. Orders can be placed with cash on delivery across Pakistan, and our team is available on WhatsApp for sizing, product and order support. You can shop by category, compare available pieces and build a complete look without leaving the site. Wear Out focuses on clean streetwear styling, straightforward shopping and dependable service. Explore the collection, find the pieces that match your mood, and wear your confidence every day.`,
};

export const CATEGORY_SEO = {
  hoodies: {
    title: 'Hoodies & Sweatshirts for Men in Pakistan | Wear Out',
    description:
      'Shop hoodies for men in Pakistan at Wear Out, including half-zip sweatshirts and track jackets. Check prices, sizes and cash on delivery across Pakistan.',
    h1: 'Hoodies & Sweatshirts for Men in Pakistan',
    intro:
      'Shop hoodies for men in Pakistan at Wear Out, including half-zip sweatshirts, zip-up styles and track jackets built for everyday streetwear.',
    sections: [
      {
        heading: 'Hoodies for men in Pakistan',
        text: `Wear Out brings together hoodies for men in Pakistan with half-zip sweatshirts and track jackets in clean, wearable shapes. These layers are chosen for Pakistani weather and everyday streetwear outfits: easy to throw on, comfortable through a long day and simple to style with the rest of your wardrobe. Browse each product to compare the current price, available sizes, colours and stock before ordering.`,
      },
      {
        heading: 'Half-zip sweatshirts, zip-up hoodies and track jackets',
        text: `Choose the layer that matches your routine. A half-zip sweatshirt gives you a smart-casual streetwear look, a zip-up hoodie is easy to layer over a t-shirt, and a track jacket adds a cleaner retro finish. Check the product page for fit notes and size information before choosing; if you are between sizes, our WhatsApp support team can help you compare options.`,
      },
      {
        heading: 'Hoodie and track jacket outfit ideas',
        text: `Pair a hoodie for men with cargo trousers or relaxed jeans and sneakers for a casual day look, or wear a half-zip sweatshirt with trousers and loafers for a sharper finish. Keep colours balanced by matching your layer with a simple shoe or accessory. For cooler evenings, a track jacket over a plain tee adds another useful layer without making the outfit feel heavy.`,
      },
      {
        heading: 'Hoodie price in Pakistan and cash on delivery',
        text: `Every product page shows the current hoodie price in Pakistan, available sizes and stock so you can choose with confidence. Place your order with cash on delivery across Pakistan, or contact our support team on WhatsApp for sizing and order help. Review our return and exchange page for the latest process details before ordering.`,
      },
    ],
    related: ['shoes'],
  },
  trousers: {
    title: 'Cargo Pants & Trousers Online Pakistan | Wear Out',
    description:
      'Shop cargo pants and trousers online in Pakistan from Wear Out. Find utility-inspired fits for everyday streetwear, with cash on delivery across Pakistan.',
    h1: 'Cargo Pants & Trousers in Pakistan',
    intro:
      'Discover cargo pants and trousers made for clean, comfortable streetwear looks.',
    sections: [
      {
        heading: 'Cargo pants and trousers for daily wear',
        text: `Wear Out trousers are chosen for streetwear wardrobes that need to work every day. Cargo styles bring utility details and a relaxed attitude, while cleaner trousers keep the silhouette simple and easy to style. The collection is built around wearable colours and shapes that sit well with hoodies, sneakers and caps. Whether you are going out, meeting friends or simply want a sharper everyday outfit, start with a trouser style that matches your routine and build from there.`,
      },
      {
        heading: 'Choose the right trouser size',
        text: `Online trouser shopping is easier when you check the product details first. Compare the size you normally wear with the measurements listed on each product page, and read the fit notes before choosing. A relaxed cargo fit should give you room to move, while a straighter trouser may sit closer to the leg. If you are unsure between two sizes, our WhatsApp support team can help you compare the options and choose with more confidence.`,
      },
      {
        heading: 'Style trousers with hoodies and sneakers',
        text: `Trousers are the base of a strong streetwear outfit. Pair cargo pants with a plain or statement hoodie and low-top sneakers for a relaxed weekend look, or keep the outfit tonal by matching darker trousers with a darker top. A cap and a simple watch can complete the styling without adding clutter. Explore our hoodies, shoes and accessories collections if you want to put a full look together in one order.`,
      },
      {
        heading: 'Cash on delivery across Pakistan',
        text: `Browse the trousers collection, open any product to check the current price, available sizes and stock, then place your order with cash on delivery across Pakistan. If you need help with sizing or an order, message our support team on WhatsApp. Return and exchange details are available on our returns page, and our team can guide you through the process if something is not right.`,
      },
    ],
    related: ['hoodies', 'shoes', 'accessories'],
  },
  caps: {
    title: 'Snapback Caps & Streetwear Caps Online Pakistan | Wear Out',
    description:
      'Shop snapback caps and streetwear caps online in Pakistan from Wear Out. Finish your outfit with structured caps, with cash on delivery across Pakistan.',
    h1: 'Snapback & Streetwear Caps in Pakistan',
    intro:
      'Finish your look with snapback and streetwear caps from Wear Out.',
    sections: [
      {
        heading: 'Caps that finish the outfit',
        text: `A cap can change the mood of an outfit in seconds. Wear Out caps are selected for streetwear looks that need a clean finishing piece without feeling overdone. Snapback styles bring a structured shape and a classic streetwear feel, while simpler caps work with almost anything in your wardrobe. Pair one with a hoodie and cargo trousers for an easy weekend look, or add a cap to a simple outfit to give it more character.`,
      },
      {
        heading: 'Check the fit and details before ordering',
        text: `Before choosing a cap, open the product page and check the available colour, size information and stock. Look at the shape and fit notes so you know whether the style is structured or relaxed, and make sure it suits the look you have in mind. If you are buying a cap as a gift, our support team can help you compare options on WhatsApp and confirm which styles are currently available.`,
      },
      {
        heading: 'Complete the streetwear look',
        text: `Caps work well with hoodies, sneakers and relaxed trousers, but the best outfit is the one that feels balanced. Choose a cap that echoes a colour in your top or shoes, or keep it neutral so the rest of your outfit can stand out. Watches, bags and other accessories can add another layer without taking attention away from the cap. Browse our related categories to build a complete look that feels like yours.`,
      },
      {
        heading: 'Order caps online in Pakistan',
        text: `Shop the caps collection from Wear Out and place your order with cash on delivery across Pakistan. Each product page shows the current price and availability so you can choose with confidence. If you have a question about a style, fit or delivery, contact our support team on WhatsApp. You can also review our return and exchange page for the latest process information before ordering.`,
      },
    ],
    related: ['hoodies', 'accessories', 'watches'],
  },
  shoes: {
    title: "Men's Shoes, Loafers & Slip-Ons in Pakistan | Wear Out",
    description:
      "Shop shoes for men in Pakistan at Wear Out, including suede penny loafers and knit slip-on sneakers. Check prices, sizes and cash on delivery.",
    h1: "Men's Shoes, Loafers & Slip-On Sneakers in Pakistan",
    intro:
      "Shop shoes for men in Pakistan at Wear Out, including suede penny loafers, knit slip-on sneakers and everyday streetwear pairs.",
    sections: [
      {
        heading: 'Shoes for men in Pakistan',
        text: `Wear Out selects shoes for men in Pakistan that work with everyday streetwear outfits. The collection includes suede penny loafers and knit slip-on sneakers, two easy styles that sit comfortably between casual and smart-casual. Browse each product page to compare the current price, available sizes, colours and stock before ordering.`,
      },
      {
        heading: 'Suede penny loafers for men',
        text: `Suede penny loafers bring a cleaner finish to casual outfits. Wear them with jeans and a hoodie for a relaxed streetwear look, or pair them with trousers and a half-zip sweatshirt when you want to dress up a little. Check the product page for colour options and sizing. If you are unsure which loafer style suits your wardrobe, message our support team on WhatsApp for help comparing options.`,
      },
      {
        heading: 'Knit slip-on sneakers for daily wear',
        text: `Slip-on sneakers are an easy choice for daily wear when you want comfort without laces. The knit upper and cushioned sole make them simple to pair with hoodies, track jackets and relaxed trousers. For a casual outfit, keep the rest of the look simple and let the sneakers finish it. Compare available colours and sizes on each product page before you order.`,
      },
      {
        heading: 'Shoes price in Pakistan and cash on delivery',
        text: `Every product page shows the current shoes price in Pakistan, available sizes and stock. Shoes are offered in US sizes 8 to 12, with a size guide to help you compare US, UK and Pakistan sizing. Place your order with cash on delivery across Pakistan, and contact our team on WhatsApp for sizing or order support. Our return and exchange page explains the latest process if you need help after delivery.`,
      },
    ],
    related: ['hoodies'],
  },
  watches: {
    title: 'Streetwear Watches Online in Pakistan | Wear Out',
    description:
      'Shop streetwear watches online in Pakistan from Wear Out. Browse statement watches for everyday outfits, with cash on delivery across Pakistan.',
    h1: 'Streetwear Watches in Pakistan',
    intro:
      'Add a finishing touch to your streetwear look with Wear Out watches.',
    sections: [
      {
        heading: 'Watches for streetwear outfits',
        text: `A watch is a small detail that can make an outfit feel more complete. Wear Out watches are chosen for streetwear wardrobes that want a clean finishing piece without overcomplicating the look. Wear one with a hoodie and cargo trousers for a relaxed daily outfit, or add a watch to a simple look when you want a little more structure. Each product page gives you the details you need to choose a style that matches your taste.`,
      },
      {
        heading: 'Check the details before you buy',
        text: `Before ordering a watch, open the product page and review the available details, current price and stock. Check the style and finish against the outfits you wear most often so the watch feels easy to pair. If you are choosing a gift or comparing two styles, our support team can help you look at the options on WhatsApp and confirm availability before you place an order.`,
      },
      {
        heading: 'Build a complete look',
        text: `Watches work best when they feel like part of the outfit rather than an afterthought. Match the tone of the watch with your cap, shoes or accessories, or keep it neutral so it works with everything. A watch can also add a sharper finish to a simple hoodie and trouser combination. Browse our related categories to compare pieces and put together a look that feels balanced from head to toe.`,
      },
      {
        heading: 'Order watches online in Pakistan',
        text: `Shop the Wear Out watches collection and place your order with cash on delivery across Pakistan. Product pages show the current price and availability so you can choose with confidence. If you have a question about a style or your order, contact our support team on WhatsApp. Return and exchange details are available on our returns page for any issue after delivery.`,
      },
    ],
    related: ['accessories', 'caps', 'hoodies'],
  },
  accessories: {
    title: 'Streetwear Accessories Online Pakistan | Wear Out',
    description:
      'Shop streetwear accessories online in Pakistan from Wear Out. Complete your look with bags, caps and more, with cash on delivery across Pakistan.',
    h1: 'Streetwear Accessories in Pakistan',
    intro:
      'Complete your streetwear outfit with practical finishing pieces from Wear Out.',
    sections: [
      {
        heading: 'Accessories that complete the outfit',
        text: `The right accessories can bring a streetwear look together without changing the whole outfit. Wear Out accessories are selected to sit alongside hoodies, trousers, shoes and caps as useful finishing pieces. A bag can add function, while smaller details can sharpen a simple look. Browse the collection and choose pieces that match the colours and mood of the clothes you already wear most often.`,
      },
      {
        heading: 'Check product details and availability',
        text: `Each accessory product page shows the current price, available options and stock so you can check the details before ordering. Read the product description carefully and compare the size or style information with what you need. If you are unsure whether an accessory will suit a particular outfit, send our support team a message on WhatsApp and we will help you compare the available choices.`,
      },
      {
        heading: 'Style accessories with your wardrobe',
        text: `Accessories work best when they feel intentional. Choose a bag or cap that echoes a colour in your hoodie or shoes, or keep everything neutral and let one piece stand out. Watches, caps and bags can be mixed carefully, but avoid adding too many statement pieces at once. Explore our related categories to see how accessories can connect with the rest of your streetwear wardrobe.`,
      },
      {
        heading: 'Order accessories with cash on delivery',
        text: `Shop Wear Out accessories online and place your order with cash on delivery across Pakistan. Product pages show the current price and availability, and our support team is available on WhatsApp for product or order questions. If something is not right after delivery, review our return and exchange page for the latest process details.`,
      },
    ],
    related: ['watches', 'caps', 'shoes'],
  },
  unstitch: {
    title: 'Unstitched Fabric Online Pakistan | Wear Out',
    description:
      'Shop unstitched fabric online in Pakistan from Wear Out. Browse fabric options for your next outfit and order with cash on delivery across Pakistan.',
    h1: 'Unstitched Fabric Online in Pakistan',
    intro:
      'Explore unstitched fabric from Wear Out for your next tailored outfit.',
    sections: [
      {
        heading: 'Unstitched fabric for your next outfit',
        text: `Unstitched fabric gives you the freedom to plan an outfit around your own fit, style and occasion. Wear Out offers unstitched options for customers who prefer to have their clothes tailored to their measurements. Browse the collection to compare colours and fabric choices, then check each product page for the details you need before ordering. It is a simple way to add a more personal piece to your wardrobe.`,
      },
      {
        heading: 'Check fabric details before ordering',
        text: `Every unstitched product page includes the available information so you can choose with confidence. Review the fabric description, colour, measurements and stock before you place an order. If you are planning a specific outfit, make sure you know how much fabric you need and compare it with the product details. Our support team can help with product questions on WhatsApp if you are unsure which option to choose.`,
      },
      {
        heading: 'Plan a complete outfit',
        text: `Unstitched fabric works well when you plan the whole look rather than choosing in isolation. Think about the occasion, the colours you enjoy wearing and the accessories that will finish the outfit. You can browse our trousers, shoes and accessories collections for inspiration, or keep the focus on the fabric and let the tailoring do the rest. Choosing a piece that fits your existing wardrobe makes it easier to wear often.`,
      },
      {
        heading: 'Order unstitched fabric online',
        text: `Shop unstitched fabric from Wear Out and place your order with cash on delivery across Pakistan. Product pages show the current price and availability, and our support team is available on WhatsApp if you need help with an order. For any issue after delivery, check our return and exchange page for the latest process details.`,
      },
    ],
    related: ['trousers', 'accessories', 'shoes'],
  },
  herbals: {
    title: 'Herbal Products Online in Pakistan | Wear Out',
    description:
      'Shop herbal products online in Pakistan from Wear Out Herbals. Browse the collection and check each product page for ingredients and details, with COD.',
    h1: 'Herbal Products in Pakistan',
    intro:
      'Explore Wear Out Herbals and review each product page for ingredients and usage details.',
    sections: [
      {
        heading: 'Explore the Wear Out Herbals collection',
        text: `Wear Out Herbals brings herbal products into the wider Wear Out online store alongside our streetwear categories. The collection is presented with clear product pages so you can review the available information before you decide. Browse the range, compare the options and open each product to check its details, current price and stock. If a product is not right for you, simply move on to another option in the collection.`,
      },
      {
        heading: 'Read product details before you buy',
        text: `Herbal products should be chosen carefully. Each product page includes the information provided for that item, including its description, available options and stock. Read the details before ordering and check whether the product suits what you are looking for. If you have questions about a specific item, contact our support team on WhatsApp and we will share the information available on the product page.`,
      },
      {
        heading: 'Shop herbal products alongside your everyday essentials',
        text: `Wear Out Herbals sits within the same store as hoodies, trousers, caps, shoes, watches and accessories, so you can browse different categories in one place. Use the category links to move between collections and compare what is available. If you are already ordering something else, check the herbal collection before you complete your order to see whether anything else catches your eye.`,
      },
      {
        heading: 'Order herbal products with cash on delivery',
        text: `Browse Wear Out Herbals, review each product page and place your order with cash on delivery across Pakistan. Product pages show the current price and availability so you can choose with confidence. If you need help with an order, contact our support team on WhatsApp. For any issue after delivery, review our return and exchange page for the latest process details.`,
      },
    ],
    related: ['accessories', 'watches', 'hoodies'],
  },
};

export const CATEGORY_SLUGS = Object.keys(CATEGORY_SEO);
