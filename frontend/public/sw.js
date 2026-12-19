/* Wearout offline service worker - caches the app shell, assets, API GETs and images.
   After the first visit the store works offline (like a native app). */
const VERSION = 'wearout-v2';
const SHELL_CACHE = `${VERSION}-shell`;
const ASSET_CACHE = `${VERSION}-assets`;
const API_CACHE = `${VERSION}-api`;
const IMAGE_CACHE = `${VERSION}-images`;

const SHELL_URLS = ['/', '/index.html', '/manifest.json', '/wo.svg', '/favicon.ico', '/favicon.png'];
const API_URLS = ['/api/settings', '/api/admin/config', '/api/products?limit=100'];

// Never store admin/seller pages or private API responses in the offline cache.
const PRIVATE_PAGE = /^\/(?:admin|seller)(?:\/|$)|^\/wearout-(?:rehman-login|sellers-rehman-login|sellers-rehman-signup)(?:\/|$)/;
const PUBLIC_API_PATTERNS = [
  /^\/api\/products(?:\/|$)/,
  /^\/api\/settings$/,
  /^\/api\/admin\/config$/,
  /^\/api\/reviews\/product\//,
];

async function precacheBuildAssets(cache) {
  try {
    const res = await fetch('/index.html', { cache: 'no-cache' });
    if (!res.ok) return;
    const html = await res.text();
    const urls = new Set();
    for (const m of html.matchAll(/<script[^>]+src="([^"]+)"/g)) urls.add(m[1]);
    for (const m of html.matchAll(/<link[^>]+href="([^"]+)"/g)) {
      if (/\/assets\/.+\.(?:css|js)$/.test(m[1])) urls.add(m[1]);
    }
    await Promise.allSettled(
      [...urls].filter((u) => u.startsWith('/')).map((url) => cache.add(url))
    );
  } catch {
    /* offline build assets are optional during install */
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      .then(async (cache) => {
        await Promise.allSettled(SHELL_URLS.map((url) => cache.add(url)));
        await precacheBuildAssets(cache);
        const apiCache = await caches.open(API_CACHE);
        await Promise.allSettled(API_URLS.map((url) => apiCache.add(url)));
      })
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  const keep = new Set([SHELL_CACHE, ASSET_CACHE, API_CACHE, IMAGE_CACHE]);
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => !keep.has(k)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

const cachePut = (cacheName, request, response) => {
  if (!response) return;
  if (!response.ok && response.type !== 'opaque') return;
  const copy = response.clone();
  caches.open(cacheName).then((cache) => cache.put(request, copy)).catch(() => {});
};

const networkFirst = async (request, cacheName, fallbackUrl) => {
  try {
    const response = await fetch(request);
    cachePut(cacheName, request, response);
    return response;
  } catch (err) {
    const cached = await caches.match(request);
    if (cached) return cached;
    if (fallbackUrl) {
      const fallback = await caches.match(fallbackUrl);
      if (fallback) return fallback;
    }
    throw err;
  }
};

const cacheFirst = async (request, cacheName) => {
  const cached = await caches.match(request);
  if (cached) {
    fetch(request)
      .then((response) => cachePut(cacheName, request, response))
      .catch(() => {});
    return cached;
  }
  const response = await fetch(request);
  cachePut(cacheName, request, response);
  return response;
};

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  if (request.mode === 'navigate') {
    if (PRIVATE_PAGE.test(url.pathname)) {
      event.respondWith(fetch(request));
      return;
    }
    event.respondWith(networkFirst(request, SHELL_CACHE, '/index.html'));
    return;
  }

  if (url.origin === self.location.origin && url.pathname.startsWith('/api/')) {
    if (PUBLIC_API_PATTERNS.some((re) => re.test(url.pathname))) {
      event.respondWith(networkFirst(request, API_CACHE));
    }
    return;
  }

  if (url.hostname === 'res.cloudinary.com' || url.hostname.endsWith('cloudinary.com')) {
    event.respondWith(cacheFirst(request, IMAGE_CACHE));
    return;
  }

  if (url.origin === self.location.origin) {
    const isAsset =
      url.pathname.startsWith('/assets/') ||
      /\.(?:js|css|woff2?|ttf|otf|png|jpe?g|webp|svg|ico|gif)$/i.test(url.pathname);
    if (isAsset) {
      event.respondWith(cacheFirst(request, ASSET_CACHE));
    }
  }
});
