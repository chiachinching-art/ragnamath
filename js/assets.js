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
      anchor: { cx: 0.455, footY: 0.922 },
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
      anchor: { cx: 0.498, footY: 0.879 },
    },
    {
      key: 'prop_chest_open',
      exts: ['webp', 'png', 'jpg', 'jpeg'],
      anchor: { cx: 0.499, footY: 0.882 },
    },
    {
      key: 'prop_crate',
      exts: ['webp', 'png', 'jpg', 'jpeg'],
      anchor: { cx: 0.5, footY: 0.869 },
    },
    {
      key: 'npc_owl',
      exts: ['webp', 'png', 'jpg', 'jpeg'],
      anchor: { cx: 0.485, footY: 0.929 },
    },
  ];

  // Lazy-loaded biome & expansion asset registry
  const EXTRA_MANIFEST = {
    // ---- Purchasable Companion Pets & Lazy Attack Poses ----
    pet_dragon_atk: {
      key: 'pet_dragon_atk',
      exts: ['webp', 'png', 'jpg'],
      anchor: { cx: 0.5, footY: 0.898 },
    },
    pet_slime_pup: {
      key: 'pet_slime_pup',
      exts: ['webp', 'png', 'jpg'],
      anchor: { cx: 0.5, footY: 0.898 },
    },
    pet_slime_pup_atk: {
      key: 'pet_slime_pup_atk',
      exts: ['webp', 'png', 'jpg'],
      anchor: { cx: 0.5, footY: 0.898 },
    },
    pet_owl_chick: {
      key: 'pet_owl_chick',
      exts: ['webp', 'png', 'jpg'],
      anchor: { cx: 0.5, footY: 0.898 },
    },
    pet_owl_chick_atk: {
      key: 'pet_owl_chick_atk',
      exts: ['webp', 'png', 'jpg'],
      anchor: { cx: 0.5, footY: 0.898 },
    },
    pet_kitsune: {
      key: 'pet_kitsune',
      exts: ['webp', 'png', 'jpg'],
      anchor: { cx: 0.5, footY: 0.898 },
    },
    pet_kitsune_atk: {
      key: 'pet_kitsune_atk',
      exts: ['webp', 'png', 'jpg'],
      anchor: { cx: 0.5, footY: 0.898 },
    },
    pet_phoenix: {
      key: 'pet_phoenix',
      exts: ['webp', 'png', 'jpg'],
      anchor: { cx: 0.5, footY: 0.898 },
    },
    pet_phoenix_atk: {
      key: 'pet_phoenix_atk',
      exts: ['webp', 'png', 'jpg'],
      anchor: { cx: 0.5, footY: 0.898 },
    },
    pet_dino: {
      key: 'pet_dino',
      exts: ['webp', 'png', 'jpg'],
      anchor: { cx: 0.5, footY: 0.898 },
    },
    pet_dino_atk: {
      key: 'pet_dino_atk',
      exts: ['webp', 'png', 'jpg'],
      anchor: { cx: 0.5, footY: 0.898 },
    },
    pet_unicorn: {
      key: 'pet_unicorn',
      exts: ['webp', 'png', 'jpg'],
      anchor: { cx: 0.5, footY: 0.898 },
    },
    pet_unicorn_atk: {
      key: 'pet_unicorn_atk',
      exts: ['webp', 'png', 'jpg'],
      anchor: { cx: 0.5, footY: 0.898 },
    },
    pet_solar_dragon: {
      key: 'pet_solar_dragon',
      exts: ['webp', 'png', 'jpg'],
      anchor: { cx: 0.5, footY: 0.898 },
    },
    pet_solar_dragon_atk: {
      key: 'pet_solar_dragon_atk',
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
      anchor: { cx: 0.481, footY: 0.922 },
    },
    hero_astral_mystic: {
      key: 'hero_astral_mystic',
      exts: ['webp', 'png'],
      anchor: { cx: 0.472, footY: 0.922 },
    },
    hero_sunstone_artificer: {
      key: 'hero_sunstone_artificer',
      exts: ['webp', 'png'],
      anchor: { cx: 0.512, footY: 0.922 },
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
      anchor: { cx: 0.485, footY: 0.922 },
    },
    hero_silk_ranger_atk: {
      key: 'hero_silk_ranger_atk',
      exts: ['webp', 'png'],
      anchor: { cx: 0.415, footY: 0.922 },
    },
    hero_astral_mystic_atk: {
      key: 'hero_astral_mystic_atk',
      exts: ['webp', 'png'],
      anchor: { cx: 0.466, footY: 0.914 },
    },
    hero_sunstone_artificer_atk: {
      key: 'hero_sunstone_artificer_atk',
      exts: ['webp', 'png'],
      anchor: { cx: 0.452, footY: 0.922 },
    },
    hero_jade_brawler_atk: {
      key: 'hero_jade_brawler_atk',
      exts: ['webp', 'png'],
      anchor: { cx: 0.463, footY: 0.922 },
    },

    // ---- Hero Block & Counter Pose Sprites (Lazy-loaded on hero selection; NEVER in CORE_PRECACHE) ----
    hero_swordsman_block: {
      key: 'hero_swordsman_block',
      exts: ['webp', 'png'],
      anchor: { cx: 0.50, footY: 0.94 },
    },
    hero_silk_ranger_block: {
      key: 'hero_silk_ranger_block',
      exts: ['webp', 'png'],
      anchor: { cx: 0.50, footY: 0.94 },
    },
    hero_astral_mystic_block: {
      key: 'hero_astral_mystic_block',
      exts: ['webp', 'png'],
      anchor: { cx: 0.50, footY: 0.94 },
    },
    hero_sunstone_artificer_block: {
      key: 'hero_sunstone_artificer_block',
      exts: ['webp', 'png'],
      anchor: { cx: 0.50, footY: 0.94 },
    },
    hero_jade_brawler_block: {
      key: 'hero_jade_brawler_block',
      exts: ['webp', 'png'],
      anchor: { cx: 0.50, footY: 0.94 },
    },

    // ---- Hero Signature Finisher Pose Sprites (Lazy-loaded on hero selection; NEVER in CORE_PRECACHE) ----
    hero_swordsman_finisher: {
      key: 'hero_swordsman_finisher',
      exts: ['webp', 'png'],
      anchor: { cx: 0.50, footY: 0.94 },
    },
    hero_silk_ranger_finisher: {
      key: 'hero_silk_ranger_finisher',
      exts: ['webp', 'png'],
      anchor: { cx: 0.50, footY: 0.94 },
    },
    hero_astral_mystic_finisher: {
      key: 'hero_astral_mystic_finisher',
      exts: ['webp', 'png'],
      anchor: { cx: 0.50, footY: 0.94 },
    },
    hero_sunstone_artificer_finisher: {
      key: 'hero_sunstone_artificer_finisher',
      exts: ['webp', 'png'],
      anchor: { cx: 0.50, footY: 0.94 },
    },
    hero_jade_brawler_finisher: {
      key: 'hero_jade_brawler_finisher',
      exts: ['webp', 'png'],
      anchor: { cx: 0.50, footY: 0.94 },
    },

    // ---- Signature Finisher Ground VFX Sprites (Lazy-loaded on hero selection; NEVER in CORE_PRECACHE) ----
    vfx_emerald_crater: {
      key: 'vfx_emerald_crater',
      exts: ['webp', 'png'],
      anchor: { cx: 0.50, footY: 0.50 },
    },
    vfx_constellation_sigil: {
      key: 'vfx_constellation_sigil',
      exts: ['webp', 'png'],
      anchor: { cx: 0.50, footY: 0.50 },
    },

    // ---- Boss Action & Signature Skill Pose Sprites (Lazy-loaded on biome/boss load; NEVER in CORE_PRECACHE) ----
    boss_elder_tortoise: {
      key: 'boss_elder_tortoise',
      exts: ['webp', 'png', 'jpg', 'jpeg'],
      anchor: { cx: 0.499, footY: 0.91 },
    },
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

    // ---- Regular Monster Attack-Pose Sprites (Lazy-loaded on wave spawn / attack; NEVER in CORE_PRECACHE) ----
    monster_acorn_atk: {
      key: 'monster_acorn_atk',
      exts: ['webp', 'png'],
      anchor: { cx: 0.519, footY: 0.908 },
    },
    monster_turnip_atk: {
      key: 'monster_turnip_atk',
      exts: ['webp', 'png'],
      anchor: { cx: 0.449, footY: 0.908 },
    },
    monster_tortoise_atk: {
      key: 'monster_tortoise_atk',
      exts: ['webp', 'png'],
      anchor: { cx: 0.484, footY: 0.908 },
    },
    monster_penguin_atk: {
      key: 'monster_penguin_atk',
      exts: ['webp', 'png'],
      anchor: { cx: 0.459, footY: 0.908 },
    },
    monster_seal_atk: {
      key: 'monster_seal_atk',
      exts: ['webp', 'png'],
      anchor: { cx: 0.503, footY: 0.908 },
    },
    monster_fox_atk: {
      key: 'monster_fox_atk',
      exts: ['webp', 'png'],
      anchor: { cx: 0.482, footY: 0.908 },
    },
    monster_firefly_atk: {
      key: 'monster_firefly_atk',
      exts: ['webp', 'png'],
      anchor: { cx: 0.472, footY: 0.908 },
    },
    monster_frog_atk: {
      key: 'monster_frog_atk',
      exts: ['webp', 'png'],
      anchor: { cx: 0.492, footY: 0.908 },
    },
    monster_snail_atk: {
      key: 'monster_snail_atk',
      exts: ['webp', 'png'],
      anchor: { cx: 0.475, footY: 0.908 },
    },
    monster_bat_atk: {
      key: 'monster_bat_atk',
      exts: ['webp', 'png'],
      anchor: { cx: 0.51, footY: 0.908 },
    },
    monster_mole_atk: {
      key: 'monster_mole_atk',
      exts: ['webp', 'png'],
      anchor: { cx: 0.528, footY: 0.908 },
    },
    monster_crystal_golem_atk: {
      key: 'monster_crystal_golem_atk',
      exts: ['webp', 'png'],
      anchor: { cx: 0.459, footY: 0.908 },
    },
    monster_knight_slime_atk: {
      key: 'monster_knight_slime_atk',
      exts: ['webp', 'png'],
      anchor: { cx: 0.488, footY: 0.908 },
    },
    monster_baby_wyvern_atk: {
      key: 'monster_baby_wyvern_atk',
      exts: ['webp', 'png'],
      anchor: { cx: 0.525, footY: 0.908 },
    },
    monster_stone_guardian_atk: {
      key: 'monster_stone_guardian_atk',
      exts: ['webp', 'png'],
      anchor: { cx: 0.482, footY: 0.908 },
    },

    // ---- Phase 2 New World Monsters (Idle + Attack, strictly lazy-loaded) ----
    monster_bramble_boar: {
      key: 'monster_bramble_boar',
      exts: ['webp', 'png'],
      anchor: { cx: 0.5, footY: 0.957 },
    },
    monster_bramble_boar_atk: {
      key: 'monster_bramble_boar_atk',
      exts: ['webp', 'png'],
      anchor: { cx: 0.5, footY: 0.957 },
    },
    monster_yeti_cub: {
      key: 'monster_yeti_cub',
      exts: ['webp', 'png'],
      anchor: { cx: 0.5, footY: 0.957 },
    },
    monster_yeti_cub_atk: {
      key: 'monster_yeti_cub_atk',
      exts: ['webp', 'png'],
      anchor: { cx: 0.5, footY: 0.957 },
    },
    monster_moss_beetle: {
      key: 'monster_moss_beetle',
      exts: ['webp', 'png'],
      anchor: { cx: 0.5, footY: 0.957 },
    },
    monster_moss_beetle_atk: {
      key: 'monster_moss_beetle_atk',
      exts: ['webp', 'png'],
      anchor: { cx: 0.5, footY: 0.957 },
    },
    monster_quartz_crab: {
      key: 'monster_quartz_crab',
      exts: ['webp', 'png'],
      anchor: { cx: 0.5, footY: 0.957 },
    },
    monster_quartz_crab_atk: {
      key: 'monster_quartz_crab_atk',
      exts: ['webp', 'png'],
      anchor: { cx: 0.5, footY: 0.957 },
    },
    monster_ember_hound: {
      key: 'monster_ember_hound',
      exts: ['webp', 'png'],
      anchor: { cx: 0.5, footY: 0.957 },
    },
    monster_ember_hound_atk: {
      key: 'monster_ember_hound_atk',
      exts: ['webp', 'png'],
      anchor: { cx: 0.5, footY: 0.957 },
    },
  };

  const ASSET_MANIFEST = CORE_MANIFEST;

  const images = {};
  const anchors = {};
  const whiteFlashes = {};
  const loadedUrls = {};
  const inFlight = {};

  function getEntry(key) {
    const core = CORE_MANIFEST.find((e) => e.key === key);
    if (core) return core;
    if (EXTRA_MANIFEST[key]) return EXTRA_MANIFEST[key];
    return null;
  }

  function registerAsset(entry) {
    if (!entry || !entry.key) return;
    EXTRA_MANIFEST[entry.key] = entry;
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
      const exts = entry.exts || ['webp', 'png', 'jpg', 'jpeg'];
      let extIdx = 0;

      function tryNext() {
        if (extIdx >= exts.length) {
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
