import { findSubcategory, findSubSubcategory, findTopCategory } from '../categories.js';
import { getProductImages } from './img.js';

export const SLOT_LABELS = {
  full: 'Full Outfit',
  top: 'Top',
  bottom: 'Bottom',
  shoes: 'Shoes',
  head: 'Headwear',
  accessory: 'Accessory',
};

export const SLOT_ORDER = ['full', 'top', 'bottom', 'shoes', 'head', 'accessory'];

export const DEFAULT_GARMENT_COLOR = '#3b3b40';

export const SLOT_TRANSFORMS = {
  full: { position: [0, 0.05, 0], scale: 1 },
  top: { position: [0, 0.36, 0], scale: 1 },
  bottom: { position: [0, -0.6, 0], scale: 1 },
  shoes: { position: [0, -1.3, 0.12], scale: 1 },
  head: { position: [0, 1.47, 0], scale: 1 },
  accessory: { position: [0.46, 0.12, 0.18], scale: 1 },
};

function effectiveSlot(node) {
  const slot = node?.tryOnSlot;
  return slot && slot !== 'inherit' && slot !== 'none' && SLOT_ORDER.includes(slot) ? slot : '';
}

function effectiveSecondarySlot(node) {
  const slot = node?.tryOnSecondarySlot;
  return slot && slot !== 'inherit' && slot !== 'none' && slot === 'bottom' ? slot : '';
}

export function resolveTryOnConfig(product, categories) {
  const top = findTopCategory(categories, product?.category);
  const child = top && product?.subcategory ? findSubcategory(top, product.subcategory) : null;
  const grandchild =
    child && product?.subSubcategory ? findSubSubcategory(child, product.subSubcategory) : null;
  const chain = [grandchild, child, top].filter(Boolean);
  const slotNode = chain.find((node) => effectiveSlot(node));
  const slot = slotNode ? effectiveSlot(slotNode) : 'none';
  const layer = Number(slotNode?.tryOnLayer) || Number(top?.tryOnLayer) || 1;
  const secondaryNode = chain.find((node) => effectiveSecondarySlot(node));
  const secondarySlot = secondaryNode ? effectiveSecondarySlot(secondaryNode) : 'none';
  const assetUrl =
    product?.tryOnAssetUrl ||
    chain.map((node) => node.tryOnAssetUrl).find(Boolean) ||
    '';
  const bottomAssetUrl =
    product?.tryOnBottomAssetUrl ||
    chain.map((node) => node.tryOnBottomAssetUrl).find(Boolean) ||
    '';
  return {
    top,
    child,
    grandchild,
    slot,
    layer,
    secondarySlot,
    assetUrl,
    bottomAssetUrl,
    supported: slot !== 'none' && SLOT_ORDER.includes(slot),
  };
}

export function buildStudioEntries(product, categories, { size = '' } = {}) {
  const config = resolveTryOnConfig(product, categories);
  if (!config.supported) return { entries: [], config };
  const image = getProductImages(product)[0] || product?.image || '';
  const labelParts = [config.top?.label, config.child?.label, config.grandchild?.label].filter(Boolean);
  const base = {
    productId: product?._id || '',
    name: product?.name || 'Wear Out piece',
    image,
    size: size || '',
    category: product?.category || '',
    subcategory: product?.subcategory || '',
    subSubcategory: product?.subSubcategory || '',
    categoryLabel: labelParts.length > 0 ? labelParts.join(' / ') : product?.category || '',
    productHref: product?._id ? `/product/${product._id}/` : '/',
  };
  const hasSecondary = Boolean(
    config.secondarySlot && config.secondarySlot !== 'none' && SLOT_ORDER.includes(config.secondarySlot)
  );
  const entries = [{
    slot: config.slot,
    ...base,
    layer: config.layer,
    assetUrl: config.assetUrl,
    trackSuit: hasSecondary,
  }];
  if (hasSecondary) {
    entries.push({
      slot: config.secondarySlot,
      ...base,
      layer: 1,
      assetUrl: config.bottomAssetUrl,
      trackSuit: true,
    });
  }
  return { entries, config };
}

export function slotEntriesByLayer(outfit = {}) {
  return SLOT_ORDER
    .map((slot) => (outfit[slot] ? { ...outfit[slot], slot } : null))
    .filter(Boolean)
    .sort((a, b) => (a.layer || 1) - (b.layer || 1));
}
