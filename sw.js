const CACHE_NAME = 'cairnbound-v5-poses';

const PRECACHE_URLS = [
  './',
  './index.html',
  './style.css',
  './audio.js',
  './sprites.js',
  './diorama-assets.js',
  './vfx3d.js',
  './meta.js',
  './maps.js',
  './game.js',
  './manifest.json',
  './assets/icons/relics_watercolor.png',
  './assets/ui/longhouse_hub.jpg',
  './assets/ui/panel_wide.png',
  './assets/ui/portrait_frame.png',
  './assets/ui/banner_crimson.png',
  './assets/ui/wax_seal.png',
  './assets/sprites/sheets/knight/front0.png',
  './assets/sprites/sheets/knight/back0.png',
  './assets/sprites/sheets/knight/attack.png',
  './assets/sprites/sheets/whitemage/front0.png',
  './assets/sprites/sheets/whitemage/back0.png',
  './assets/sprites/sheets/whitemage/attack.png',
  './assets/sprites/sheets/blackmage/front0.png',
  './assets/sprites/sheets/blackmage/back0.png',
  './assets/sprites/sheets/blackmage/attack.png',
  './assets/sprites/sheets/archer/front0.png',
  './assets/sprites/sheets/archer/back0.png',
  './assets/sprites/sheets/archer/attack.png',
  './assets/ui/underpeak/frame1.webp',
  './assets/ui/underpeak/frame2.webp',
  './assets/ui/underpeak/frame3.webp',
  './assets/ui/underpeak/banner1.webp',
  './assets/ui/underpeak/banner2.webp',
  './assets/ui/underpeak/camp.webp',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response && response.ok && response.type === 'basic') {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
        }
        return response;
      })
      .catch(() =>
        caches.match(request).then((cached) => {
          if (cached) return cached;
          if (request.mode === 'navigate') {
            return caches.match('./index.html').then((fallback) => fallback || caches.match('./'));
          }
          return Response.error();
        })
      )
  );
});
