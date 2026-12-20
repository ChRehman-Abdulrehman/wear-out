import { fitMetaDescription, META_DESCRIPTION_FALLBACK, SITE_URL } from '../data/seoContent.mjs';

export const SITE_NAME = 'Wear Out';
export const DEFAULT_SOCIAL_IMAGE = `${SITE_URL}/assets/og-image.jpg`;
export const DEFAULT_SOCIAL_IMAGE_WIDTH = 1200;
export const DEFAULT_SOCIAL_IMAGE_HEIGHT = 630;
export const DEFAULT_SOCIAL_IMAGE_TYPE = 'image/jpeg';

export function normalizePageUrl(value = '/') {
  const raw = String(value ?? '/').trim() || '/';
  try {
    const parsed = /^https?:\/\//i.test(raw)
      ? new URL(raw)
      : raw.startsWith('//')
        ? new URL(`https:${raw}`)
        : new URL(raw.startsWith('/') ? raw : `/${raw}`, `${SITE_URL}/`);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return `${SITE_URL}/`;
    parsed.hash = '';
    if (!parsed.pathname.endsWith('/')) parsed.pathname = `${parsed.pathname}/`;
    return parsed.toString();
  } catch {
    return `${SITE_URL}/`;
  }
}

function imageTypeFor(url) {
  if (/res\.cloudinary\.com\/.*\/image\/upload\/(?:f_jpg[^/]*\/)/i.test(url)) return 'image/jpeg';
  const clean = url.split(/[?#]/)[0].toLowerCase();
  if (clean.endsWith('.jpg') || clean.endsWith('.jpeg')) return 'image/jpeg';
  if (clean.endsWith('.png')) return 'image/png';
  if (clean.endsWith('.webp')) return 'image/webp';
  return '';
}

export function normalizeSocialImage(image) {
  const raw = String(image || '').trim();
  if (!raw) {
    return {
      url: DEFAULT_SOCIAL_IMAGE,
      width: DEFAULT_SOCIAL_IMAGE_WIDTH,
      height: DEFAULT_SOCIAL_IMAGE_HEIGHT,
      type: DEFAULT_SOCIAL_IMAGE_TYPE,
    };
  }

  let url;
  if (raw.startsWith('//')) url = `https:${raw}`;
  else if (/^https?:\/\//i.test(raw)) {
    url = /^http:\/\/res\.cloudinary\.com\//i.test(raw) ? raw.replace(/^http:/i, 'https:') : raw;
  } else if (raw.startsWith('/')) url = `${SITE_URL}${raw}`;
  else if (/^(uploads|api\/uploads)\//i.test(raw)) url = `${SITE_URL}/${raw.replace(/^\/+/, '')}`;
  else url = `${SITE_URL}/uploads/${raw.replace(/^\/+/, '')}`;

  if (/res\.cloudinary\.com/i.test(url) && url.includes('/image/upload/')) {
    const marker = '/image/upload/';
    const after = url.slice(url.indexOf(marker) + marker.length);
    const firstSegment = after.split('/')[0];
    const knownTransform = /(?:^|,)(?:a|ar|b|bo|co|cs|d|dl|dn|dpr|du|e|eo|ex|f|fl|fn|fps|g|h|if|ki|l|o|pg|q|r|so|sp|t|u|vc|vr|w|x|y|z)_/i;
    const alreadyTransformed = firstSegment.includes(',') || knownTransform.test(firstSegment);
    if (!alreadyTransformed) url = url.replace(marker, `${marker}f_jpg,q_auto,w_1200/`);
  }

  const isDefault = url === DEFAULT_SOCIAL_IMAGE;
  return {
    url,
    width: isDefault ? DEFAULT_SOCIAL_IMAGE_WIDTH : undefined,
    height: isDefault ? DEFAULT_SOCIAL_IMAGE_HEIGHT : undefined,
    type: imageTypeFor(url),
  };
}

function normalizeOgType(type) {
  const value = String(type || 'website').trim().toLowerCase();
  if (!value || value === 'home' || value === 'category') return 'website';
  return /^[a-z0-9.]+$/.test(value) ? value : 'website';
}

export function buildSocialMeta({ title, description, image, imageAlt, url, type } = {}) {
  const fullTitle =
    String(title || '').replace(/\s+/g, ' ').trim() || `${SITE_NAME} - Premium Streetwear in Pakistan`;
  const metaDescription = fitMetaDescription(description || META_DESCRIPTION_FALLBACK);
  const imageMeta = normalizeSocialImage(image);
  const alt = String(imageAlt || '').replace(/\s+/g, ' ').trim() || fullTitle;

  return {
    title: fullTitle,
    description: metaDescription,
    url: normalizePageUrl(url || '/'),
    type: normalizeOgType(type),
    siteName: SITE_NAME,
    locale: 'en_US',
    image: imageMeta.url,
    imageAlt: alt,
    imageWidth: imageMeta.width,
    imageHeight: imageMeta.height,
    imageType: imageMeta.type,
    twitterCard: 'summary_large_image',
  };
}
