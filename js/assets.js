/* ============================================================================
   js/assets.js — Robust Asset Loader with Lazy Biome Loading, Extension
   Fallbacks & Hit-Flash Cache
   ============================================================================ */
window.StarlightAssets = (function () {
  'use strict';

  const CORE_MANIFEST = [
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
      anchor: { cx: 0.5, footY: 0.91 },
    },
    {
      key: 'monster_turnip',
      exts: ['webp', 'png', 'jpg', 'jpeg'],
      anchor: { cx: 0.5, footY: 0.91 },
    },
    {
      key: 'monster_tortoise',
      exts: ['webp', 'png', 'jpg', 'jpeg'],
      anchor: { cx: 0.5, footY: 0.91 },
    },
    {
      key: 'prop_chest',
      exts: ['webp', 'png', 'jpg', 'jpeg'],
      anchor: { cx: 0.498, footY: 0.877 },
    },
    {
      key: 'prop_chest_open',
      exts: ['webp', 'png', 'jpg', 'jpeg'],
      anchor: { cx: 0.499, footY: 0.902 },
    },
    {
      key: 'prop_crate',
      exts: ['webp', 'png', 'jpg', 'jpeg'],
      anchor: { cx: 0.5, footY: 0.869 },
    },
    {
      key: 'npc_owl',
      exts: ['webp', 'png', 'jpg', 'jpeg'],
      anchor: { cx: 0.516, footY: 0.929 },
    },
  ];

  // Lazy-loaded biome & expansion asset registry
  const EXTRA_MANIFEST = {
    // ---- Purchasable Companion Pets ----
    pet_slime_pup: {
      key: 'pet_slime_pup',
      exts: ['webp', 'png', 'jpg'],
      anchor: { cx: 0.5, footY: 0.898 },
    },
    pet_owl_chick: {
      key: 'pet_owl_chick',
      exts: ['webp', 'png', 'jpg'],
      anchor: { cx: 0.5, footY: 0.898 },
    },
    pet_kitsune: {
      key: 'pet_kitsune',
      exts: ['webp', 'png', 'jpg'],
      anchor: { cx: 0.5, footY: 0.898 },
    },
    pet_phoenix: {
      key: 'pet_phoenix',
      exts: ['webp', 'png', 'jpg'],
      anchor: { cx: 0.5, footY: 0.898 },
    },
    pet_dino: {
      key: 'pet_dino',
      exts: ['webp', 'png', 'jpg'],
      anchor: { cx: 0.5, footY: 0.898 },
    },
    pet_unicorn: {
      key: 'pet_unicorn',
      exts: ['webp', 'png', 'jpg'],
      anchor: { cx: 0.5, footY: 0.898 },
    },
    pet_solar_dragon: {
      key: 'pet_solar_dragon',
      exts: ['webp', 'png', 'jpg'],
      anchor: { cx: 0.5, footY: 0.898 },
    },

    // ---- Biome 2: Arctic Pairs ----
    map_arctic_pairs: {
      key: 'map_arctic_pairs',
      exts: ['webp', 'jpg', 'png', 'jpeg'],
      anchor: { cx: 0.5, footY: 0.5 },
      isMap: true,
    },
    monster_penguin: {
      key: 'monster_penguin',
      exts: ['webp', 'png', 'jpg', 'jpeg'],
      anchor: { cx: 0.5, footY: 0.91 },
    },
    monster_seal: {
      key: 'monster_seal',
      exts: ['webp', 'png', 'jpg', 'jpeg'],
      anchor: { cx: 0.5, footY: 0.91 },
    },
    monster_fox: {
      key: 'monster_fox',
      exts: ['webp', 'png', 'jpg', 'jpeg'],
      anchor: { cx: 0.5, footY: 0.91 },
    },
    boss_polar_bear: {
      key: 'boss_polar_bear',
      exts: ['webp', 'png', 'jpg', 'jpeg'],
      anchor: { cx: 0.499, footY: 0.908 },
    },
    npc_snowy_owl: {
      key: 'npc_snowy_owl',
      exts: ['webp', 'png', 'jpg', 'jpeg'],
      anchor: { cx: 0.499, footY: 0.895 },
    },

    // ---- Biome 3: Mushroom Forest (Full Hand-Painted WebP Art!) ----
    map_mushroom_forest: {
      key: 'map_mushroom_forest',
      exts: ['webp', 'jpg', 'png', 'jpeg'],
      isMap: true,
      anchor: { cx: 0.5, footY: 0.5 },
    },
    monster_firefly: {
      key: 'monster_firefly',
      exts: ['webp', 'png', 'jpg', 'jpeg'],
      anchor: { cx: 0.5, footY: 0.9 },
    },
    monster_frog: {
      key: 'monster_frog',
      exts: ['webp', 'png', 'jpg', 'jpeg'],
      anchor: { cx: 0.5, footY: 0.91 },
    },
    monster_snail: {
      key: 'monster_snail',
      exts: ['webp', 'png', 'jpg', 'jpeg'],
      anchor: { cx: 0.5, footY: 0.91 },
    },
    boss_mushroom_king: {
      key: 'boss_mushroom_king',
      exts: ['webp', 'png', 'jpg', 'jpeg'],
      anchor: { cx: 0.5, footY: 0.91 },
    },
    npc_mushroom_sprite: {
      key: 'npc_mushroom_sprite',
      exts: ['webp', 'png', 'jpg', 'jpeg'],
      anchor: { cx: 0.499, footY: 0.898 },
    },

    // ---- Biome 4: Crystal Cave (100% Hand-Painted WebP Art!) ----
    map_crystal_cave: {
      key: 'map_crystal_cave',
      exts: ['webp', 'jpg', 'png', 'jpeg'],
      isMap: true,
      anchor: { cx: 0.5, footY: 0.5 },
    },
    monster_bat: {
      key: 'monster_bat',
      exts: ['webp', 'png', 'jpg', 'jpeg'],
      anchor: { cx: 0.5, footY: 0.9 },
    },
    monster_mole: {
      key: 'monster_mole',
      exts: ['webp', 'png', 'jpg', 'jpeg'],
      anchor: { cx: 0.5, footY: 0.91 },
    },
    monster_crystal_golem: {
      key: 'monster_crystal_golem',
      exts: ['webp', 'png', 'jpg', 'jpeg'],
      anchor: { cx: 0.5, footY: 0.91 },
    },
    boss_crystal_wyrm: {
      key: 'boss_crystal_wyrm',
      exts: ['webp', 'png', 'jpg', 'jpeg'],
      anchor: { cx: 0.499, footY: 0.91 },
    },
    npc_gem_gnome: {
      key: 'npc_gem_gnome',
      exts: ['webp', 'png', 'jpg', 'jpeg'],
      anchor: { cx: 0.499, footY: 0.898 },
    },

    // ---- Biome 5: Dragon Castle (100% Hand-Painted WebP Art!) ----
    map_dragon_castle: {
      key: 'map_dragon_castle',
      exts: ['webp', 'jpg', 'png', 'jpeg'],
      isMap: true,
      anchor: { cx: 0.5, footY: 0.5 },
    },
    monster_knight_slime: {
      key: 'monster_knight_slime',
      exts: ['webp', 'png', 'jpg', 'jpeg'],
      anchor: { cx: 0.5, footY: 0.91 },
    },
    monster_baby_wyvern: {
      key: 'monster_baby_wyvern',
      exts: ['webp', 'png', 'jpg', 'jpeg'],
      anchor: { cx: 0.5, footY: 0.9 },
    },
    monster_stone_guardian: {
      key: 'monster_stone_guardian',
      exts: ['webp', 'png', 'jpg', 'jpeg'],
      anchor: { cx: 0.5, footY: 0.91 },
    },
    boss_dragon_lord: {
      key: 'boss_dragon_lord',
      exts: ['webp', 'png', 'jpg', 'jpeg'],
      anchor: { cx: 0.499, footY: 0.91 },
    },
    npc_castle_knight: {
      key: 'npc_castle_knight',
      exts: ['webp', 'png', 'jpg', 'jpeg'],
      anchor: { cx: 0.5, footY: 0.898 },
    },

    // ---- Playable Hero Classes (Lazy-loaded on selection; hero_swordsman stays in CORE_PRECACHE) ----
    hero_silk_ranger: {
      key: 'hero_silk_ranger',
      exts: ['webp', 'png'],
      anchor: { cx: 0.47, footY: 0.922 },
    },
    hero_astral_mystic: {
      key: 'hero_astral_mystic',
      exts: ['webp', 'png'],
      anchor: { cx: 0.48, footY: 0.922 },
    },
    hero_sunstone_artificer: {
      key: 'hero_sunstone_artificer',
      exts: ['webp', 'png'],
      anchor: { cx: 0.523, footY: 0.922 },
    },
    hero_jade_brawler: {
      key: 'hero_jade_brawler',
      exts: ['webp', 'png'],
      anchor: { cx: 0.501, footY: 0.922 },
    },

    // ---- Hero Attack-Pose Sprites (Lazy-loaded on hero selection; kept out of CORE_PRECACHE < 3 MB) ----
    hero_swordsman_atk: {
      key: 'hero_swordsman_atk',
      exts: ['webp', 'png'],
      anchor: { cx: 0.48, footY: 0.922 },
    },
    hero_silk_ranger_atk: {
      key: 'hero_silk_ranger_atk',
      exts: ['webp', 'png'],
      anchor: { cx: 0.39, footY: 0.922 },
    },
    hero_astral_mystic_atk: {
      key: 'hero_astral_mystic_atk',
      exts: ['webp', 'png'],
      anchor: { cx: 0.45, footY: 0.922 },
    },
    hero_sunstone_artificer_atk: {
      key: 'hero_sunstone_artificer_atk',
      exts: ['webp', 'png'],
      anchor: { cx: 0.37, footY: 0.922 },
    },
    hero_jade_brawler_atk: {
      key: 'hero_jade_brawler_atk',
      exts: ['webp', 'png'],
      anchor: { cx: 0.39, footY: 0.922 },
    },

    // ---- Boss Action & Signature Skill Pose Sprites (Lazy-loaded on biome/boss load; NEVER in CORE_PRECACHE) ----
    boss_elder_tortoise_atk: {
      key: 'boss_elder_tortoise_atk',
      exts: ['webp', 'png'],
      anchor: { cx: 0.5, footY: 0.91 },
    },
    boss_elder_tortoise_skill: {
      key: 'boss_elder_tortoise_skill',
      exts: ['webp', 'png'],
      anchor: { cx: 0.499, footY: 0.908 },
    },
    boss_polar_bear_atk: {
      key: 'boss_polar_bear_atk',
      exts: ['webp', 'png'],
      anchor: { cx: 0.499, footY: 0.91 },
    },
    boss_polar_bear_skill: {
      key: 'boss_polar_bear_skill',
      exts: ['webp', 'png'],
      anchor: { cx: 0.495, footY: 0.906 },
    },
    boss_mushroom_king_atk: {
      key: 'boss_mushroom_king_atk',
      exts: ['webp', 'png'],
      anchor: { cx: 0.499, footY: 0.91 },
    },
    boss_mushroom_king_skill: {
      key: 'boss_mushroom_king_skill',
      exts: ['webp', 'png'],
      anchor: { cx: 0.508, footY: 0.908 },
    },
    boss_crystal_wyrm_atk: {
      key: 'boss_crystal_wyrm_atk',
      exts: ['webp', 'png'],
      anchor: { cx: 0.499, footY: 0.912 },
    },
    boss_crystal_wyrm_skill: {
      key: 'boss_crystal_wyrm_skill',
      exts: ['webp', 'png'],
      anchor: { cx: 0.5, footY: 0.906 },
    },
    boss_dragon_lord_atk: {
      key: 'boss_dragon_lord_atk',
      exts: ['webp', 'png'],
      anchor: { cx: 0.501, footY: 0.912 },
    },
    boss_dragon_lord_skill: {
      key: 'boss_dragon_lord_skill',
      exts: ['webp', 'png'],
      anchor: { cx: 0.499, footY: 0.91 },
    },
  };

  const ASSET_MANIFEST = CORE_MANIFEST;

  const images = {};
  const anchors = {};
  const whiteFlashes = {};
  const loadedUrls = {};
  const inFlight = {};
  const svgSpecs = {};

  function getEntry(key) {
    const core = CORE_MANIFEST.find((e) => e.key === key);
    if (core) return core;
    if (EXTRA_MANIFEST[key]) return EXTRA_MANIFEST[key];
    return null;
  }

  function registerAsset(entry) {
    if (!entry || !entry.key) return;
    EXTRA_MANIFEST[entry.key] = entry;
    if (entry.svgSpec) svgSpecs[entry.key] = entry.svgSpec;
  }

  function buildWhiteFlashSprite(img) {
    if (typeof document === 'undefined') return null;
    const size = 256;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const g = c.getContext('2d');
    if (!g) return null;
    g.drawImage(img, 0, 0, size, size);
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, size, size);
    return c;
  }

  function buildPlaceholderDataUrl(spec) {
    if (spec && spec.customSvg) {
      return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(spec.customSvg)}`;
    }
    if (spec.isMap) {
      const bg1 = spec.bg1 || '#4d7a4f';
      const bg2 = spec.bg2 || '#2f5434';
      const pathCol = spec.pathColor || '#d7b98a';
      const waterCol = spec.waterColor || '#4fb5d9';
      const accent = spec.accentColor || '#ffe37a';
      const title = (spec.label || 'Biome').replace(/[<>&"]/g, '');
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900">
        <defs>
          <radialGradient id="g" cx="50%" cy="48%" r="68%">
            <stop offset="0%" stop-color="${bg1}"/>
            <stop offset="100%" stop-color="${bg2}"/>
          </radialGradient>
        </defs>
        <rect width="1600" height="900" fill="url(#g)"/>
        <path d="M 960 0 Q 1120 260 1160 480 T 1480 900 L 1600 900 L 1600 0 Z" fill="${waterCol}" opacity="0.62"/>
        <ellipse cx="1230" cy="180" rx="110" ry="62" fill="${bg1}" stroke="${accent}" stroke-width="6"/>
        <path d="M 220 480 Q 740 440 1320 480 M 780 140 L 780 760 M 360 740 Q 780 680 1280 500" stroke="${pathCol}" stroke-width="68" stroke-linecap="round" fill="none" opacity="0.72"/>
        <rect x="920" y="420" width="280" height="84" rx="18" fill="#8b5428" stroke="#47230b" stroke-width="8"/>
        <text x="800" y="54" text-anchor="middle" font-family="Trebuchet MS, sans-serif" font-size="28" font-weight="900" fill="${accent}" opacity="0.75">${title} · Storybook Preview</text>
      </svg>`;
      return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
    }

    const body = spec.bodyColor || '#7ec8ff';
    const rim = spec.rimColor || '#3c1e0b';
    const accent = spec.accentColor || '#ffe46b';
    const emoji = (spec.emoji || '⭐').replace(/[<>&"]/g, '');
    const crown = spec.isBoss ? `<text x="256" y="106" text-anchor="middle" font-size="72">👑</text>` : '';
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
      <ellipse cx="256" cy="442" rx="112" ry="26" fill="rgba(25,20,14,0.22)"/>
      <circle cx="256" cy="272" r="142" fill="${body}" stroke="${rim}" stroke-width="18"/>
      <ellipse cx="256" cy="310" rx="96" ry="72" fill="${accent}" opacity="0.45"/>
      <circle cx="206" cy="240" r="18" fill="${rim}"/><circle cx="212" cy="234" r="6" fill="#fff"/>
      <circle cx="306" cy="240" r="18" fill="${rim}"/><circle cx="312" cy="234" r="6" fill="#fff"/>
      <path d="M 226 286 Q 256 314 286 286" stroke="${rim}" stroke-width="12" stroke-linecap="round" fill="none"/>
      <text x="256" y="388" text-anchor="middle" font-size="84">${emoji}</text>
      ${crown}
    </svg>`;
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  }

  function loadSvgPlaceholder(entry) {
    return new Promise((resolve) => {
      const spec = entry.svgSpec || svgSpecs[entry.key] || { label: entry.key, isMap: !!entry.isMap };
      const url = buildPlaceholderDataUrl(spec);
      if (typeof Image === 'undefined') {
        anchors[entry.key] = entry.anchor || { cx: 0.5, footY: 0.88 };
        loadedUrls[entry.key] = url;
        resolve({ key: entry.key, url, width: spec.isMap ? 1600 : 512, height: spec.isMap ? 900 : 512, placeholder: true });
        return;
      }
      const img = new Image();
      img.onload = () => {
        images[entry.key] = img;
        anchors[entry.key] = entry.anchor || { cx: 0.5, footY: 0.88 };
        loadedUrls[entry.key] = url;
        if (!entry.isMap) {
          whiteFlashes[entry.key] = buildWhiteFlashSprite(img);
        }
        resolve({ key: entry.key, url, width: img.naturalWidth, height: img.naturalHeight, placeholder: true });
      };
      img.onerror = () => {
        anchors[entry.key] = entry.anchor || { cx: 0.5, footY: 0.88 };
        resolve({ key: entry.key, url: '', width: 0, height: 0, placeholder: true });
      };
      img.src = url;
    });
  }

  function loadSingleWithFallback(entry) {
    if (images[entry.key]) {
      return Promise.resolve({
        key: entry.key,
        url: loadedUrls[entry.key] || '',
        width: images[entry.key].naturalWidth || 0,
        height: images[entry.key].naturalHeight || 0,
      });
    }
    if (inFlight[entry.key]) return inFlight[entry.key];

    const p = new Promise((resolve, reject) => {
      if (entry.placeholderOnly || entry.svgSpec) {
        loadSvgPlaceholder(entry).then(resolve);
        return;
      }

      const exts = entry.exts || ['webp', 'png', 'jpg', 'jpeg'];
      let extIdx = 0;

      function tryNext() {
        if (extIdx >= exts.length) {
          if (svgSpecs[entry.key]) {
            loadSvgPlaceholder(entry).then(resolve);
            return;
          }
          reject(new Error(`Failed to load asset "${entry.key}" with extensions: ${exts.join(', ')}`));
          return;
        }
        const ext = exts[extIdx++];
        const url = `./assets/${entry.key}.${ext}`;
        const img = new Image();
        img.decoding = 'async';

        img.onload = () => {
          images[entry.key] = img;
          anchors[entry.key] = entry.anchor || { cx: 0.5, footY: 0.9 };
          loadedUrls[entry.key] = url;
          const finish = () => {
            resolve({ key: entry.key, url, width: img.naturalWidth, height: img.naturalHeight });
          };
          if (typeof img.decode === 'function') {
            img.decode().then(finish, finish);
          } else {
            finish();
          }
        };

        img.onerror = () => {
          tryNext();
        };

        img.src = url;
      }

      tryNext();
    }).finally(() => {
      delete inFlight[entry.key];
    });

    inFlight[entry.key] = p;
    return p;
  }

  async function loadAll(onProgress) {
    let completed = 0;
    const total = CORE_MANIFEST.length;
    const results = [];

    await Promise.all(
      CORE_MANIFEST.map((entry) =>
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

  async function loadKeys(keys) {
    if (!Array.isArray(keys) || keys.length === 0) return [];
    const tasks = keys.map((key) => {
      const entry = getEntry(key);
      if (!entry) return Promise.resolve(null);
      return loadSingleWithFallback(entry).catch((err) => {
        console.warn('Lazy asset load skipped:', err.message);
        return null;
      });
    });
    return Promise.all(tasks);
  }

  async function ensureBiomeLoaded(biome) {
    if (!biome || !biome.assets || !Array.isArray(biome.assets.keys)) return [];
    return loadKeys(biome.assets.keys);
  }

  function getSpritePreviewUrl(key) {
    if (loadedUrls[key]) return loadedUrls[key];
    const entry = getEntry(key);
    if (entry && (entry.placeholderOnly || entry.svgSpec)) {
      return buildPlaceholderDataUrl(entry.svgSpec || { label: key });
    }
    return `./assets/${key}.webp`;
  }

  return {
    ASSET_MANIFEST,
    CORE_MANIFEST,
    EXTRA_MANIFEST,
    registerAsset,
    loadAll,
    loadKeys,
    ensureBiomeLoaded,
    getSpritePreviewUrl,
    get(key) {
      return images[key] || null;
    },
    getAnchor(key) {
      return anchors[key] || (getEntry(key) && getEntry(key).anchor) || { cx: 0.5, footY: 0.9 };
    },
    getWhiteFlash(key) {
      if (whiteFlashes[key]) return whiteFlashes[key];
      const img = images[key];
      const entry = getEntry(key);
      if (img && (!entry || !entry.isMap)) {
        whiteFlashes[key] = buildWhiteFlashSprite(img);
        return whiteFlashes[key];
      }
      return null;
    },
    getLoadedUrls() {
      return Object.assign({}, loadedUrls);
    },
  };
})();
