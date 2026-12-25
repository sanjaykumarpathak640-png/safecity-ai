/**
 * SafeCity AI — Lightweight Service Worker (sw.js)
 * Cache-first for static app shell (CSS, JS, wood WebPs, demo assets).
 * Network-first for HTML pages.
 * NEVER caches php/, external map tiles, OSRM, or Nominatim requests.
 */
const CACHE_NAME = 'safecity-v20261226';
const SHELL = [
  './',
  './index.html',
  './how-to-use.html',
  './css/app.min.css?v=20261226',
  './css/how-to-use.css?v=20261226',
  './js/desk3d.js?v=20261226',
  './js/how-to-use.js?v=20261226',
  './assets/howto/wood.webp',
  './assets/howto/wood-dark.webp',
  './assets/howto/wood-m.webp',
  './assets/howto/wood-dark-m.webp'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE_NAME).then((c) => c.addAll(SHELL)).catch(() => {}));
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = req.url;

  // Never cache PHP API responses, tiles, OSRM routing, or Nominatim geocoding
  if (
    url.includes('/php/') ||
    url.includes('openstreetmap.org') ||
    url.includes('basemaps.cartocdn.com') ||
    url.includes('router.project-osrm.org') ||
    url.includes('nominatim.')
  ) {
    return;
  }

  // Network-first for HTML navigations
  if (req.mode === 'navigate' || req.headers.get('accept')?.includes('text/html')) {
    e.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(req, copy)).catch(() => {});
          return res;
        })
        .catch(() => caches.match(req))
    );
    return;
  }

  // Cache-first for same-origin static assets
  if (url.startsWith(self.location.origin)) {
    e.respondWith(
      caches.match(req).then((cached) =>
        cached ||
        fetch(req).then((res) => {
          if (res && res.status === 200) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(req, copy)).catch(() => {});
          }
          return res;
        })
      )
    );
  }
});
