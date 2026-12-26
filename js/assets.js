/* ============================================================================
   js/assets.js — Robust Asset Loader with Extension Fallbacks & Hit-Flash Cache
   ============================================================================ */
window.StarlightAssets = (function () {
  'use strict';

  const ASSET_MANIFEST = [
    {
      key: 'map_windmill_meadow',
      exts: ['webp', 'jpg', 'png', 'jpeg'],
      anchor: { cx: 0.5, footY: 0.5 },
      isMap: true,
    },
    {
      key: 'hero_swordsman',
      exts: ['webp', 'png', 'jpg', 'jpeg'],
      anchor: { cx: 0.516, footY: 0.918 },
    },
    {
      key: 'pet_dragon',
      exts: ['webp', 'png', 'jpg', 'jpeg'],
      anchor: { cx: 0.498, footY: 0.871 },
    },
    {
      key: 'monster_acorn',
      exts: ['webp', 'png', 'jpg', 'jpeg'],
      anchor: { cx: 0.504, footY: 0.887 },
    },
    {
      key: 'monster_turnip',
      exts: ['webp', 'png', 'jpg', 'jpeg'],
      anchor: { cx: 0.498, footY: 0.906 },
    },
    {
      key: 'monster_tortoise',
      exts: ['webp', 'png', 'jpg', 'jpeg'],
      anchor: { cx: 0.5, footY: 0.852 },
    },
    {
      key: 'prop_chest',
      exts: ['webp', 'png', 'jpg', 'jpeg'],
      anchor: { cx: 0.5, footY: 0.902 },
    },
    {
      key: 'npc_owl',
      exts: ['webp', 'png', 'jpg', 'jpeg'],
      anchor: { cx: 0.516, footY: 0.929 },
    },
  ];

  const images = {};
  const anchors = {};
  const whiteFlashes = {};
  const loadedUrls = {};

  function loadSingleWithFallback(entry) {
    return new Promise((resolve, reject) => {
      let extIdx = 0;

      function tryNext() {
        if (extIdx >= entry.exts.length) {
          reject(new Error(`Failed to load asset "${entry.key}" with extensions: ${entry.exts.join(', ')}`));
          return;
        }
        const ext = entry.exts[extIdx++];
        const url = `./assets/${entry.key}.${ext}`;
        const img = new Image();
        img.decoding = 'async';

        img.onload = () => {
          images[entry.key] = img;
          anchors[entry.key] = entry.anchor;
          loadedUrls[entry.key] = url;
          if (!entry.isMap) {
            whiteFlashes[entry.key] = buildWhiteFlashSprite(img);
          }
          resolve({ key: entry.key, url, width: img.naturalWidth, height: img.naturalHeight });
        };

        img.onerror = () => {
          tryNext();
        };

        img.src = url;
      }

      tryNext();
    });
  }

  function buildWhiteFlashSprite(img) {
    // Downscale to crisp 256x256 offscreen silhouette for zero-allocation white hit-flashes
    const size = 256;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const g = c.getContext('2d');
    g.drawImage(img, 0, 0, size, size);
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, size, size);
    return c;
  }

  async function loadAll(onProgress) {
    let completed = 0;
    const total = ASSET_MANIFEST.length;
    const results = [];

    await Promise.all(
      ASSET_MANIFEST.map((entry) =>
        loadSingleWithFallback(entry).then((res) => {
          completed += 1;
          results.push(res);
          if (typeof onProgress === 'function') {
            onProgress(completed, total, res.key);
          }
        })
      )
    );

    return {
      images,
      anchors,
      whiteFlashes,
      loadedUrls,
      results,
    };
  }

  return {
    ASSET_MANIFEST,
    loadAll,
    get(key) {
      return images[key] || null;
    },
    getAnchor(key) {
      return anchors[key] || { cx: 0.5, footY: 0.9 };
    },
    getWhiteFlash(key) {
      return whiteFlashes[key] || null;
    },
    getLoadedUrls() {
      return Object.assign({}, loadedUrls);
    },
  };
})();
