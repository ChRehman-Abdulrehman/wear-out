export const API_BASE = import.meta.env.VITE_API_BASE || '';

// Optimized delivery URL for product/blog images
export function imgUrl(image, width = 800) {
  if (!image) return '/wo.svg';
  if (image.startsWith('http')) return optimizeCloudinary(image, width);
  if (image.startsWith('/')) return image;
  return `${API_BASE}/uploads/${image}`;
}

// Optimized delivery URL for full-width banners (hero, collection covers)
export function bannerUrl(image, width = 1600) {
  if (!image) return '';
  if (image.startsWith('http')) return optimizeCloudinary(image, width);
  return image;
}

export function getProductImages(product) {
  if (product.images && product.images.length > 0) return product.images;
  if (product.image) return [product.image];
  return [];
}

function optimizeCloudinary(url, width = 800) {
  if (!url.includes('cloudinary.com')) return url;
  if (!url.includes('/image/upload/')) return url;
  if (/\/image\/upload\/(f_|q_|w_|c_|dpr_|h_)/.test(url)) return url;
  const n = Math.round(Number(width));
  const w = Number.isFinite(n) && n > 0 ? n : 800;
  return url.replace('/image/upload/', `/image/upload/f_auto,q_auto,w_${w}/`);
}
