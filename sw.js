/* ============================================================================
   sw.js — Starlight Meadows Offline PWA Service Worker
   Caches the app shell + core WebP assets (<2MB) and runtime-caches lazy maps
   ============================================================================ */
'use strict';

const CACHE_NAME = 'starlight-meadows-v1';

const CORE_PRECACHE = [
  './',
  './index.html',
  './manifest.json',
  './css/style.css',
  './js/biomes.js',
  './js/assets.js',
  './js/audio.js',
  './js/voice.js',
  './js/storage.js',
  './js/collection.js',
  './js/shop.js',
  './js/daily.js',
  './js/parentReport.js',
  './js/certificate.js',
  './js/pwa.js',
  './js/mathEngine.js',
  './js/world.js',
  './js/missions.js',
  './js/entities.js',
  './js/ui.js',
  './js/main.js',
  './assets/hero_swordsman.webp',
  './assets/pet_dragon.webp',
  './assets/map_windmill_meadow.webp',
  './assets/monster_acorn.webp',
  './assets/monster_turnip.webp',
  './assets/monster_tortoise.webp',
  './assets/npc_owl.webp',
  './assets/prop_chest.webp',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(CORE_PRECACHE))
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
            .filter((k) => k.startsWith('starlight-meadows-') && k !== CACHE_NAME)
            .map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (!req || req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  const isAssetImage = /\.(?:webp|png|jpg|jpeg|svg)$/i.test(url.pathname);

  if (isAssetImage) {
    // Cache-first for WebP/image assets (also caches lazy-loaded biomes like Arctic Pairs!)
    event.respondWith(
      caches.match(req).then((cached) => {
        if (cached) return cached;
        return fetch(req).then((resp) => {
          if (resp && resp.ok) {
            const copy = resp.clone();
            caches.open(CACHE_NAME).then((c) => c.put(req, copy));
          }
          return resp;
        });
      })
    );
    return;
  }

  // Network-first with cache fallback for HTML/CSS/JS/JSON so updates arrive cleanly while offline works 100%
  event.respondWith(
    fetch(req)
      .then((resp) => {
        if (resp && resp.ok) {
          const copy = resp.clone();
          caches.open(CACHE_NAME).then((c) => c.put(req, copy));
        }
        return resp;
      })
      .catch(() => caches.match(req).then((hit) => hit || caches.match('./index.html')))
  );
});
