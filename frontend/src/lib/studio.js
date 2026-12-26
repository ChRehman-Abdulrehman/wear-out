import { findSubcategory, findTopCategory } from '../categories.js';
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

export function resolveTryOnConfig(product, categories) {
  const top = findTopCategory(categories, product?.category);
  const child = top && product?.subcategory ? findSubcategory(top, product.subcategory) : null;
  const childSlot = child?.tryOnSlot && child.tryOnSlot !== 'inherit' ? child.tryOnSlot : '';
  const slot = childSlot || top?.tryOnSlot || 'none';
  const layer = Number(childSlot ? child?.tryOnLayer : top?.tryOnLayer) || 1;
  const secondarySlot = (child?.tryOnSecondarySlot && child.tryOnSecondarySlot !== 'none'
    ? child.tryOnSecondarySlot
    : top?.tryOnSecondarySlot) || 'none';
  const assetUrl = product?.tryOnAssetUrl || child?.tryOnAssetUrl || top?.tryOnAssetUrl || '';
  const bottomAssetUrl = product?.tryOnBottomAssetUrl || child?.tryOnBottomAssetUrl || top?.tryOnBottomAssetUrl || '';
  return {
    top,
    child,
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
  const base = {
    productId: product?._id || '',
    name: product?.name || 'Wear Out piece',
    image,
    size: size || '',
    category: product?.category || '',
    subcategory: product?.subcategory || '',
    categoryLabel: config.child?.label && config.top?.label
      ? `${config.top.label} / ${config.child.label}`
      : config.top?.label || product?.category || '',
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
