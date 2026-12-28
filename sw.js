const CACHE_NAME = 'cairnbound-v14-wave2b-formation-duel';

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
  './assets/ui/mount_varde_map.jpg',
  './assets/ui/hearth_shrine_altar.jpg',
  './assets/ui/panel_wide.png',
  './assets/ui/portrait_frame.png',
  './assets/ui/banner_crimson.png',
  './assets/ui/wax_seal.png',
  './assets/ui/char_pedestal.png',
  './assets/ui/nodes/node_battle.png',
  './assets/ui/nodes/node_elite.png',
  './assets/ui/nodes/node_shrine.png',
  './assets/ui/nodes/node_mystery.png',
  './assets/ui/nodes/node_camp.png',
  './assets/ui/nodes/node_boss.png',
  './assets/ui/seals/seal_primary.png',
  './assets/ui/seals/seal_secondary.png',
  './assets/ui/seals/seal_passive.png',
  './assets/ui/seals/seal_locked.png',
  './assets/ui/crests/knight.png',
  './assets/ui/crests/archer.png',
  './assets/ui/crests/blackmage.png',
  './assets/ui/crests/whitemage.png',
  './assets/ui/crests/monk.png',
  './assets/ui/crests/dragoon.png',
  './assets/ui/crests/ninja.png',
  './assets/ui/crests/timemage.png',
  './assets/ui/crests/samurai.png',
  './assets/ui/crests/chemist.png',
  './assets/ui/crests/cairncaller.png',
  './assets/ui/crests/squire.png',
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
