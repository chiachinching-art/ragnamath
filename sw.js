/* ============================================================================
   sw.js — Starlight Meadows Offline PWA Service Worker (v2)
   App-shell precache (<3MB) + stale-while-revalidate images so replaced art
   refreshes automatically in the background without staying stale
   ============================================================================ */
'use strict';

const CACHE_NAME = 'starlight-meadows-v92';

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
  './js/story.js',
  './js/parentReport.js',
  './js/certificate.js',
  './js/pwa.js',
  './js/coop.js',
  './js/mathEngine.js',
  './js/spellingEngine.js',
  './js/world.js',
  './js/missions.js',
  './js/entitiesData.js',
  './js/entitiesCosmetics.js',
  './js/entitiesCombat.js',
  './js/entitiesBoss.js',
  './js/entities.js',
  './js/uiStart.js',
  './js/uiGuide.js',
  './js/uiShop.js',
  './js/uiModals.js',
  './js/uiCoop.js',
  './js/uiCamp.js',
  './js/ui.js',
  './js/main.js',
  './assets/icon-192.png',
  './assets/icon-512.png',
  './assets/hero_swordsman.webp',
  './assets/pet_dragon.webp',
  './assets/map_windmill_meadow.webp',
  './assets/monster_acorn.webp',
  './assets/monster_turnip.webp',
  './assets/monster_tortoise.webp',
  './assets/npc_owl.webp',
  './assets/prop_chest.webp',
  './assets/prop_chest_open.webp',
  './assets/prop_crate.webp',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) =>
        Promise.all(
          CORE_PRECACHE.map((url) =>
            fetch(new Request(url, { cache: 'reload' }))
              .then((resp) => (resp && resp.ok ? cache.put(url, resp) : cache.add(url)))
              .catch(() => cache.add(url))
          )
        )
      )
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
  const isAudioAsset = /\.(?:mp3|ogg|wav|m4a)$/i.test(url.pathname);

  if (isAudioAsset) {
    // Lazy-loaded spelling audio: cache-first after first play with proper Range 206 support for mobile/Safari
    const rangeHeader = req.headers ? req.headers.get('range') : null;
    const cacheKey = new Request(url.href, { method: 'GET' });
    event.respondWith(
      caches.open(CACHE_NAME).then((cache) =>
        cache.match(cacheKey).then((cached) => {
          if (cached) {
            if (!rangeHeader) return cached;
            return cached.arrayBuffer().then((buf) => {
              const total = buf.byteLength;
              const match = /bytes=(\d*)-(\d*)/i.exec(rangeHeader);
              const start = match && match[1] ? Math.min(total - 1, Number(match[1])) : 0;
              const end = match && match[2] ? Math.min(total - 1, Number(match[2])) : total - 1;
              const slice = buf.slice(start, end + 1);
              return new Response(slice, {
                status: 206,
                statusText: 'Partial Content',
                headers: {
                  'Content-Type': cached.headers.get('Content-Type') || 'audio/mpeg',
                  'Content-Range': `bytes ${start}-${end}/${total}`,
                  'Content-Length': String(slice.byteLength),
                  'Accept-Ranges': 'bytes',
                },
              });
            });
          }

          return fetch(req)
            .then((resp) => {
              if (resp && resp.ok && resp.status === 200) {
                cache.put(cacheKey, resp.clone()).catch(() => {});
              } else if (rangeHeader) {
                event.waitUntil(
                  fetch(cacheKey)
                    .then((fullResp) => {
                      if (fullResp && fullResp.ok && fullResp.status === 200) {
                        return cache.put(cacheKey, fullResp.clone());
                      }
                      return null;
                    })
                    .catch(() => null)
                );
              }
              return resp;
            })
            .catch(() => new Response('', { status: 404 }));
        })
      )
    );
    return;
  }

  if (isAssetImage) {
    // Stale-while-revalidate: serve cached image instantly and refresh in background so replaced art never stays stale
    event.respondWith(
      caches.open(CACHE_NAME).then((cache) =>
        cache.match(req).then((cached) => {
          const networkRefresh = fetch(req, { cache: 'no-cache' })
            .then((resp) => {
              if (resp && resp.ok) {
                cache.put(req, resp.clone());
              }
              return resp;
            })
            .catch(() => null);

          if (cached) {
            event.waitUntil(networkRefresh);
            return cached;
          }
          return networkRefresh.then((resp) => resp || new Response('', { status: 404 }));
        })
      )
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
