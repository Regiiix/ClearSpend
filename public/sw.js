const SHELL_CACHE = 'clearspend-shell-v2';
const STATIC_CACHE = 'clearspend-static-v2';
const EXPECTED_CACHES = new Set([SHELL_CACHE, STATIC_CACHE]);
const MAX_STATIC_ENTRIES = 80;
const SHELL_ASSETS = ['/', '/transactions', '/budget', '/savings', '/settings', '/manifest.json', '/icon.svg', '/favicon.ico'];

async function trimCache(cacheName, maxEntries) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  if (keys.length <= maxEntries) return;
  const overflow = keys.length - maxEntries;
  await Promise.all(keys.slice(0, overflow).map((req) => cache.delete(req)));
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      .then((cache) => cache.addAll(SHELL_ASSETS).catch(() => undefined))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => !EXPECTED_CACHES.has(k)).map((k) => caches.delete(k)))
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  // HTML navigation: NetworkFirst with safe basic OK caching and offline shell fallback
  if (event.request.mode === 'navigate') {
    event.respondWith(
      fetch(event.request)
        .then((res) => {
          if (res.ok && res.type === 'basic') {
            const clone = res.clone();
            caches.open(SHELL_CACHE).then((cache) => cache.put(event.request, clone));
          }
          return res;
        })
        .catch(() => caches.match(event.request).then((cached) => cached || caches.match('/')))
    );
    return;
  }

  // Immutable hashed assets and icons: CacheFirst with bounded cache size
  const isStaticAsset =
    url.pathname.startsWith('/_next/static/') ||
    url.pathname === '/icon.svg' ||
    url.pathname === '/favicon.ico' ||
    url.pathname === '/manifest.json';

  if (isStaticAsset) {
    event.respondWith(
      caches.match(event.request).then((cached) => {
        if (cached) return cached;
        return fetch(event.request).then((res) => {
          if (res.ok && res.type === 'basic') {
            const clone = res.clone();
            caches
              .open(STATIC_CACHE)
              .then((cache) => cache.put(event.request, clone))
              .then(() => trimCache(STATIC_CACHE, MAX_STATIC_ENTRIES));
          }
          return res;
        });
      })
    );
  }
});
