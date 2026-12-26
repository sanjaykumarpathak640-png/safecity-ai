/**
 * SafeCity AI — Service Worker (sw.js)
 * Network-first for HTML navigations.
 * Stale-while-revalidate for same-origin CSS, JS, and images.
 * Never caches php/, map tiles, OSRM, or Nominatim requests.
 */
const CACHE_NAME = 'safecity-v20261226g';
const SHELL = [
  './',
  './index.html',
  './how-to-use.html',
  './admin.html',
  './css/app.min.css?v=20261226g',
  './css/how-to-use.css?v=20261226g',
  './js/desk3d.js?v=20261226g',
  './js/home-fx.js?v=20261226g',
  './js/i18n.js?v=20261226g',
  './js/how-to-use.js?v=20261226g',
  './assets/howto/wood.webp',
  './assets/howto/wood-dark.webp',
  './assets/howto/wood-m.webp',
  './assets/howto/wood-dark-m.webp'
];

self.addEventListener('message', (e) => {
  if (e.data && e.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE_NAME).then((c) => c.addAll(SHELL)).catch(() => {}));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = req.url;

  if (
    url.includes('/php/') ||
    url.includes('openstreetmap.org') ||
    url.includes('basemaps.cartocdn.com') ||
    url.includes('router.project-osrm.org') ||
    url.includes('nominatim.')
  ) {
    return;
  }

  // Network-first for HTML pages
  if (req.mode === 'navigate' || req.headers.get('accept')?.includes('text/html')) {
    e.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.status === 200) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(req, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match(req))
    );
    return;
  }

  // Stale-while-revalidate for same-origin CSS, JS, and images
  if (url.startsWith(self.location.origin)) {
    e.respondWith(
      caches.open(CACHE_NAME).then((cache) =>
        cache.match(req).then((cached) => {
          const networkFetch = fetch(req)
            .then((res) => {
              if (res && res.status === 200) cache.put(req, res.clone()).catch(() => {});
              return res;
            })
            .catch(() => cached);
          return cached || networkFetch;
        })
      )
    );
  }
});
