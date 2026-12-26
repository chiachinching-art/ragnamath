/* ============================================================================
   js/biomes.js — Data-Driven World Biomes, Monsters, NPCs, Bosses & Waves
   Enables adding new maps & creatures purely via data without engine rewrites
   ============================================================================ */
window.StarlightBiomes = (function () {
  'use strict';

  const MONSTERS = {
    // ---- Biome 1: Windmill Meadow ----
    acorn: {
      id: 'acorn',
      biomeId: 'windmill_meadow',
      sprite: 'monster_acorn',
      name: 'Acorn Rascal',
      hp: 52,
      speed: 0.062,
      size: 62,
      atk: 4,
      xp: 24,
      coins: 4,
      behavior: 'hop',
      isBoss: false,
      factBadge: '×1–×5 Meadow',
      bio: 'A bouncy woodland rascal who loves hiding shiny acorns in tall grass.',
    },
    turnip: {
      id: 'turnip',
      biomeId: 'windmill_meadow',
      sprite: 'monster_turnip',
      name: 'Grumpy Turnip',
      hp: 68,
      speed: 0.056,
      size: 66,
      atk: 6,
      xp: 30,
      coins: 5,
      behavior: 'wobble',
      isBoss: false,
      factBadge: '×1–×5 Meadow',
      bio: 'Wiggles out of the soil whenever someone forgets to skip-count!',
    },
    tortoise: {
      id: 'tortoise',
      biomeId: 'windmill_meadow',
      sprite: 'monster_tortoise',
      name: 'Crystal Pebble-Shell',
      hp: 96,
      speed: 0.044,
      size: 74,
      atk: 7,
      xp: 42,
      coins: 8,
      behavior: 'charge',
      isBoss: false,
      factBadge: '×1–×10 Meadow',
      bio: 'A sturdy crystal-backed tortoise that telegraphs a big roll before charging.',
    },
    elder_tortoise: {
      id: 'elder_tortoise',
      biomeId: 'windmill_meadow',
      sprite: 'monster_tortoise',
      name: 'Elder Pebble-Shell',
      hp: 290,
      speed: 0.04,
      size: 128,
      atk: 10,
      xp: 150,
      coins: 26,
      behavior: 'charge',
      isBoss: true,
      factBadge: 'Meadow Boss',
      bio: 'Guardian of Windmill Meadow with a shimmering Crystal Math Shield.',
      taunts: {
        intro: 'Heh! Crack my Crystal Shield!',
        phase1Hits: ['Whoa! My shield is wobbling!', 'Hey! Stop skip-counting so fast!', 'Oof! Almost cracked!'],
        phase2Start: 'WHOA! Phase 2 — Golden Crown Power!',
        phase2Hits: ['My golden crown is shaking!', 'No way! You are a math hero!', 'Aaaah! Final hit incoming!'],
      },
    },

    // ---- Biome 2: Arctic Pairs ----
    penguin: {
      id: 'penguin',
      biomeId: 'arctic_pairs',
      sprite: 'monster_penguin',
      name: 'Waddle Penguin',
      hp: 56,
      speed: 0.064,
      size: 64,
      atk: 4,
      xp: 26,
      coins: 5,
      behavior: 'hop',
      isBoss: false,
      factBadge: '×2 Doubles',
      bio: 'Always travels in cozy scarf-wearing pairs across the snowy clearings.',
    },
    seal: {
      id: 'seal',
      biomeId: 'arctic_pairs',
      sprite: 'monster_seal',
      name: 'Snowball Seal',
      hp: 72,
      speed: 0.058,
      size: 68,
      atk: 6,
      xp: 32,
      coins: 6,
      behavior: 'wobble',
      isBoss: false,
      factBadge: '×2 Doubles',
      bio: 'A giggling harp seal pup who slides on its belly and claps for good answers.',
    },
    fox: {
      id: 'fox',
      biomeId: 'arctic_pairs',
      sprite: 'monster_fox',
      name: 'Frost Fox',
      hp: 94,
      speed: 0.052,
      size: 72,
      atk: 7,
      xp: 44,
      coins: 9,
      behavior: 'charge',
      isBoss: false,
      factBadge: '×2 & ×4 Frost',
      bio: 'A fluffy white fox that zips across snowdrifts after a bright telegraph!',
    },
    polar_bear: {
      id: 'polar_bear',
      biomeId: 'arctic_pairs',
      sprite: 'boss_polar_bear',
      name: 'King Glacius',
      hp: 310,
      speed: 0.042,
      size: 132,
      atk: 10,
      xp: 165,
      coins: 30,
      behavior: 'charge',
      isBoss: true,
      factBadge: 'Arctic Boss',
      bio: 'The cheerful crowned Polar Bear monarch of Arctic Pairs.',
      taunts: {
        intro: 'Brrr! Can your ×2 doubles crack my Ice Shield?',
        phase1Hits: ['Ooh, frosty hits!', 'My ice shield is tingling!', 'Careful, I am getting chilly!'],
        phase2Start: 'ROAR! Phase 2 — Aurora Crown Power!',
        phase2Hits: ['Your doubles are super warm!', 'My royal scarf is fluttering!', 'Whoa! Mega snow finisher!'],
      },
    },

    // ---- Biome 3: Mushroom Forest ----
    firefly: {
      id: 'firefly',
      biomeId: 'mushroom_forest',
      sprite: 'monster_firefly',
      name: 'Lantern Firefly',
      hp: 60,
      speed: 0.066,
      size: 62,
      atk: 4,
      xp: 28,
      coins: 5,
      behavior: 'hop',
      isBoss: false,
      factBadge: '×3 Triple Star',
      bio: 'Blinks in groups of three along glowing forest paths.',
    },
    frog: {
      id: 'frog',
      biomeId: 'mushroom_forest',
      sprite: 'monster_frog',
      name: 'Bouncy Bog-Frog',
      hp: 76,
      speed: 0.06,
      size: 68,
      atk: 6,
      xp: 34,
      coins: 6,
      behavior: 'hop',
      isBoss: false,
      factBadge: '×3 & ×6 Forest',
      bio: 'Loves rhythm-hopping across giant polka-dot mushroom caps!',
    },
    snail: {
      id: 'snail',
      biomeId: 'mushroom_forest',
      sprite: 'monster_snail',
      name: 'Swirl-Shell Snail',
      hp: 102,
      speed: 0.046,
      size: 74,
      atk: 7,
      xp: 46,
      coins: 9,
      behavior: 'charge',
      isBoss: false,
      factBadge: '×3 & ×6 Forest',
      bio: 'Tucks into its glowing spiral shell and zooms forward after a warning!',
    },
    boss_mushroom_king: {
      id: 'boss_mushroom_king',
      biomeId: 'mushroom_forest',
      sprite: 'boss_mushroom_king',
      name: 'King Sporecap',
      hp: 330,
      speed: 0.042,
      size: 132,
      atk: 11,
      xp: 180,
      coins: 34,
      behavior: 'charge',
      isBoss: true,
      factBadge: 'Forest Boss',
      bio: 'The bouncy toadstool monarch who guards the glowing Mushroom Forest.',
      taunts: {
        intro: 'Boing! Can your ×3 triples pop my Spore Shield?',
        phase1Hits: ['Whoa, bouncy math!', 'My mushroom cap is wobbling!', 'Boing-boing! Almost popped!'],
        phase2Start: 'POP! Phase 2 — Firefly Lantern Crown!',
        phase2Hits: ['Too many glowing stars!', 'My forest frogs are cheering for you!', 'Whoa! Super Mushroom Finisher!'],
      },
    },
  };

  const BIOMES = {
    windmill_meadow: {
      id: 'windmill_meadow',
      order: 1,
      name: 'Windmill Meadow',
      shortLabel: 'Meadow',
      icon: '🌻',
      recommendedMultiplier: 1,
      subtitle: 'Sunny clearings, bounce mushrooms & friendly critters!',
      unlockedByDefault: true,
      palette: {
        fallbackBg: '#5ba34f',
        minimapBg: '#3a6b37',
        ambientType: 'meadow',
        signTop: '#b56c31',
        signBot: '#753d16',
      },
      assets: {
        mapKey: 'map_windmill_meadow',
        npcKey: 'npc_owl',
        npcName: '📖 Owl Sage',
        npcHint: '🦉 Walk closer to Owl Sage with the joystick to open the Spellbook!',
        keys: [
          'map_windmill_meadow',
          'npc_owl',
          'monster_acorn',
          'monster_turnip',
          'monster_tortoise',
        ],
      },
      landmarks: {
        heroSpawn: { x: 0.46, y: 0.57 },
        owlSage: { x: 0.36, y: 0.36, interactRadius: 0.064 },
        bounceMushroom: {
          x: 0.12,
          y: 0.56,
          radius: 0.052,
          target: { x: 0.56, y: 0.21 },
          label: 'BOUNCE! ⤴',
          popup: 'BOING!! 🍄✨',
          landToast: '🏝️ Landed on River Island! Unlock the Bonus Math Chest!',
          hintToast: '🍄 Use the Giant Bounce Mushroom on the left to reach the Island Chest!',
          peakZ: 0.22,
          duration: 1.25,
        },
        riverIsland: {
          cx: 0.59,
          cy: 0.20,
          rx: 0.068,
          ry: 0.058,
        },
        islandReturnPad: {
          x: 0.63,
          y: 0.23,
          radius: 0.032,
          target: { x: 0.67, y: 0.37 },
          label: 'HOP BACK ⤵',
          popup: 'HOP BACK! ✨',
        },
        islandChest: {
          x: 0.59,
          y: 0.17,
          interactRadius: 0.052,
          respawnSeconds: 45,
        },
      },
      missionZones: [
        { id: 'A', name: 'Crossroads Clearing', x: 0.44, y: 0.72, radius: 0.056 },
        { id: 'B', name: 'Mushroom Hollow', x: 0.22, y: 0.50, radius: 0.056 },
        { id: 'C', name: 'Windmill Path', x: 0.35, y: 0.44, radius: 0.056 },
        { id: 'D', name: 'Flower Meadow', x: 0.23, y: 0.80, radius: 0.056 },
        { id: 'E', name: 'Stone Trail', x: 0.76, y: 0.77, radius: 0.056 },
        { id: 'F', name: 'Bridge Overlook', x: 0.86, y: 0.19, radius: 0.056 },
      ],
      solidPolygons: [
        {
          label: 'WINDMILL SOLID',
          points: [
            { x: 0.09, y: 0.00 },
            { x: 0.42, y: 0.00 },
            { x: 0.42, y: 0.31 },
            { x: 0.34, y: 0.31 },
            { x: 0.33, y: 0.27 },
            { x: 0.26, y: 0.27 },
            { x: 0.25, y: 0.35 },
            { x: 0.16, y: 0.37 },
            { x: 0.09, y: 0.32 },
          ],
        },
      ],
      waterPolygons: [
        {
          label: 'RIVER WATER',
          points: [
            { x: 0.28, y: 0.00 },
            { x: 0.51, y: 0.00 },
            { x: 0.69, y: 0.14 },
            { x: 0.71, y: 0.22 },
            { x: 0.80, y: 0.35 },
            { x: 0.92, y: 0.41 },
            { x: 1.00, y: 0.45 },
            { x: 1.00, y: 0.62 },
            { x: 0.81, y: 0.50 },
            { x: 0.66, y: 0.43 },
            { x: 0.56, y: 0.31 },
            { x: 0.38, y: 0.13 },
          ],
        },
      ],
      bridgePolygons: [
        {
          label: 'BRIDGE WALKABLE',
          points: [
            { x: 0.57, y: 0.37 },
            { x: 0.76, y: 0.20 },
            { x: 0.85, y: 0.31 },
            { x: 0.66, y: 0.47 },
          ],
        },
      ],
      crateSpots: [
        { x: 0.40, y: 0.51 },
        { x: 0.54, y: 0.54 },
        { x: 0.31, y: 0.67 },
        { x: 0.65, y: 0.62 },
      ],
      waves: [
        [{ type: 'acorn', count: 2 }],
        [{ type: 'turnip', count: 3 }],
        [{ type: 'acorn', count: 2 }, { type: 'tortoise', count: 1 }],
        [{ type: 'turnip', count: 2 }, { type: 'tortoise', count: 1 }],
        [{ type: 'elder_tortoise', count: 1, isBoss: true }, { type: 'acorn', count: 2 }],
      ],
    },

    arctic_pairs: {
      id: 'arctic_pairs',
      order: 2,
      name: 'Arctic Pairs',
      shortLabel: 'Arctic',
      icon: '❄️',
      recommendedMultiplier: 2,
      subtitle: 'Penguin pairs, ×2 doubles & Aurora Ice Slide!',
      unlockedByDefault: true,
      palette: {
        fallbackBg: '#7bc4e8',
        minimapBg: '#4c88b0',
        ambientType: 'arctic',
        signTop: '#5ca9d6',
        signBot: '#296391',
      },
      assets: {
        mapKey: 'map_arctic_pairs',
        npcKey: 'npc_snowy_owl',
        npcName: '❄️ Pip the Snowy Owl',
        npcHint: '❄️ Walk closer to Pip the Snowy Owl to open the Doubles Spellbook!',
        keys: [
          'map_arctic_pairs',
          'npc_snowy_owl',
          'monster_penguin',
          'monster_seal',
          'monster_fox',
          'boss_polar_bear',
        ],
      },
      landmarks: {
        heroSpawn: { x: 0.47, y: 0.47 },
        owlSage: { x: 0.34, y: 0.32, interactRadius: 0.064 },
        bounceMushroom: {
          x: 0.54,
          y: 0.35,
          radius: 0.048,
          target: { x: 0.78, y: 0.21 },
          label: 'ICE SLIDE! ❄️⤴',
          popup: 'WHEEE!! ICE SLIDE! ❄️✨',
          landToast: '🏝️ Glided onto Aurora Snow Island! Unlock the Frost Bonus Chest!',
          hintToast: '❄️ Step on the Ice Slide ramp near the center trail to glide onto Snow Island!',
          peakZ: 0.14,
          duration: 1.05,
        },
        riverIsland: {
          cx: 0.78,
          cy: 0.19,
          rx: 0.065,
          ry: 0.055,
        },
        islandReturnPad: {
          x: 0.81,
          y: 0.22,
          radius: 0.032,
          target: { x: 0.81, y: 0.45 },
          label: 'SLIDE BACK ⤵',
          popup: 'SLIDE BACK! ❄️',
        },
        islandChest: {
          x: 0.77,
          y: 0.17,
          interactRadius: 0.052,
          respawnSeconds: 45,
        },
      },
      missionZones: [
        { id: 'A', name: 'Snowy Crossroads', x: 0.49, y: 0.56, radius: 0.056 },
        { id: 'B', name: 'Frosty Drift', x: 0.21, y: 0.53, radius: 0.056 },
        { id: 'C', name: 'Aurora Trail', x: 0.49, y: 0.18, radius: 0.056 },
        { id: 'D', name: 'Cozy Pine Pocket', x: 0.22, y: 0.83, radius: 0.056 },
        { id: 'E', name: 'Penguin Hollow', x: 0.53, y: 0.78, radius: 0.056 },
        { id: 'F', name: 'Rope Bridge Bank', x: 0.82, y: 0.54, radius: 0.056 },
      ],
      solidPolygons: [
        {
          label: 'IGLOO SOLID',
          points: [
            { x: 0.09, y: 0.04 },
            { x: 0.30, y: 0.04 },
            { x: 0.31, y: 0.23 },
            { x: 0.11, y: 0.25 },
          ],
        },
      ],
      waterPolygons: [
        {
          label: 'AURORA POND & ICE RIVER',
          points: [
            { x: 0.58, y: 0.08 },
            { x: 0.90, y: 0.08 },
            { x: 0.90, y: 0.37 },
            { x: 0.79, y: 0.38 },
            { x: 0.74, y: 0.54 },
            { x: 0.86, y: 0.72 },
            { x: 1.00, y: 0.84 },
            { x: 1.00, y: 1.00 },
            { x: 0.78, y: 1.00 },
            { x: 0.68, y: 0.76 },
            { x: 0.63, y: 0.55 },
            { x: 0.68, y: 0.37 },
            { x: 0.58, y: 0.34 },
          ],
        },
      ],
      bridgePolygons: [
        {
          label: 'ROPE BRIDGE WALKABLE',
          points: [
            { x: 0.57, y: 0.45 },
            { x: 0.77, y: 0.46 },
            { x: 0.77, y: 0.58 },
            { x: 0.57, y: 0.57 },
          ],
        },
      ],
      crateSpots: [
        { x: 0.39, y: 0.49 },
        { x: 0.57, y: 0.46 },
        { x: 0.36, y: 0.66 },
        { x: 0.81, y: 0.63 },
      ],
      waves: [
        [{ type: 'penguin', count: 2 }],
        [{ type: 'seal', count: 2 }, { type: 'penguin', count: 1 }],
        [{ type: 'penguin', count: 2 }, { type: 'fox', count: 1 }],
        [{ type: 'seal', count: 2 }, { type: 'fox', count: 1 }],
        [{ type: 'polar_bear', count: 1, isBoss: true }, { type: 'penguin', count: 2 }],
      ],
    },

    mushroom_forest: {
      id: 'mushroom_forest',
      order: 3,
      name: 'Mushroom Forest',
      shortLabel: 'Forest',
      icon: '🍄',
      recommendedMultiplier: 3,
      subtitle: 'Glowing fireflies, bouncy frogs & giant toadstool caps!',
      unlockedByDefault: true,
      palette: {
        fallbackBg: '#3d6e4c',
        minimapBg: '#2b5237',
        ambientType: 'mushroom',
        signTop: '#9c5fd6',
        signBot: '#5c2d8f',
      },
      assets: {
        mapKey: 'map_mushroom_forest',
        npcKey: 'npc_mushroom_sprite',
        npcName: '🍄 Puffcap Guide',
        npcHint: '🍄 Walk closer to Puffcap Guide to open the Triple-Star Spellbook!',
        keys: [
          'map_mushroom_forest',
          'npc_mushroom_sprite',
          'monster_firefly',
          'monster_frog',
          'monster_snail',
          'boss_mushroom_king',
        ],
      },
      landmarks: {
        heroSpawn: { x: 0.46, y: 0.50 },
        owlSage: { x: 0.34, y: 0.36, interactRadius: 0.064 },
        bounceMushroom: {
          x: 0.25,
          y: 0.57,
          radius: 0.052,
          target: { x: 0.77, y: 0.20 },
          label: 'BOUNCE CAP! 🍄⤴',
          popup: 'MEGA BOING!! 🍄✨',
          landToast: '🏝️ Bounced onto Firefly Pond Island! Unlock the Forest Chest!',
          hintToast: '🍄 Step on the Mega Bounce Cap on the left to hop onto Firefly Island!',
          peakZ: 0.24,
          duration: 1.15,
        },
        riverIsland: {
          cx: 0.77,
          cy: 0.20,
          rx: 0.072,
          ry: 0.062,
        },
        islandReturnPad: {
          x: 0.79,
          y: 0.23,
          radius: 0.034,
          target: { x: 0.80, y: 0.44 },
          label: 'HOP BACK ⤵',
          popup: 'SPRING BACK! 🍄',
        },
        islandChest: {
          x: 0.76,
          y: 0.17,
          interactRadius: 0.052,
          respawnSeconds: 45,
        },
      },
      missionZones: [
        { id: 'A', name: 'Lantern Clearing', x: 0.48, y: 0.62, radius: 0.056 },
        { id: 'B', name: 'Spore Hollow', x: 0.21, y: 0.48, radius: 0.056 },
        { id: 'C', name: 'Canopy Trail', x: 0.48, y: 0.20, radius: 0.056 },
        { id: 'D', name: 'Mossy Ring', x: 0.24, y: 0.80, radius: 0.056 },
        { id: 'E', name: 'Toadstool Bend', x: 0.52, y: 0.80, radius: 0.056 },
        { id: 'F', name: 'Log Bridge Glade', x: 0.83, y: 0.52, radius: 0.056 },
      ],
      solidPolygons: [
        {
          label: 'TOADSTOOL HOUSE SOLID',
          points: [
            { x: 0.08, y: 0.05 },
            { x: 0.30, y: 0.05 },
            { x: 0.30, y: 0.24 },
            { x: 0.08, y: 0.24 },
          ],
        },
      ],
      waterPolygons: [
        {
          label: 'FIREFLY POND & BROOK',
          points: [
            { x: 0.60, y: 0.04 },
            { x: 0.94, y: 0.04 },
            { x: 0.94, y: 0.36 },
            { x: 0.76, y: 0.39 },
            { x: 0.76, y: 0.60 },
            { x: 0.92, y: 0.84 },
            { x: 1.00, y: 1.00 },
            { x: 0.76, y: 1.00 },
            { x: 0.66, y: 0.68 },
            { x: 0.64, y: 0.40 },
            { x: 0.60, y: 0.32 },
          ],
        },
      ],
      bridgePolygons: [
        {
          label: 'LOG BRIDGE WALKABLE',
          points: [
            { x: 0.56, y: 0.45 },
            { x: 0.80, y: 0.45 },
            { x: 0.80, y: 0.58 },
            { x: 0.56, y: 0.58 },
          ],
        },
      ],
      crateSpots: [
        { x: 0.38, y: 0.52 },
        { x: 0.55, y: 0.46 },
        { x: 0.34, y: 0.70 },
        { x: 0.82, y: 0.64 },
      ],
      waves: [
        [{ type: 'firefly', count: 2 }],
        [{ type: 'frog', count: 2 }, { type: 'firefly', count: 1 }],
        [{ type: 'firefly', count: 2 }, { type: 'snail', count: 1 }],
        [{ type: 'frog', count: 2 }, { type: 'snail', count: 1 }],
        [{ type: 'boss_mushroom_king', count: 1, isBoss: true }, { type: 'firefly', count: 2 }],
      ],
    },
  };

  function getBiomeList() {
    return Object.values(BIOMES).sort((a, b) => a.order - b.order);
  }

  function getBiome(id) {
    if (id && BIOMES[id]) return BIOMES[id];
    return BIOMES.windmill_meadow;
  }

  function hasBiome(id) {
    return !!(id && BIOMES[id]);
  }

  function getMonsterConfig(type, isBoss) {
    if (isBoss && type === 'tortoise') return MONSTERS.elder_tortoise;
    return MONSTERS[type] || MONSTERS.acorn;
  }

  function getAllMonsters() {
    return Object.values(MONSTERS);
  }

  function getMonstersByBiome(biomeId) {
    return Object.values(MONSTERS).filter((m) => m.biomeId === biomeId);
  }

  function registerBiome(biomeDef) {
    if (!biomeDef || !biomeDef.id) return null;
    BIOMES[biomeDef.id] = biomeDef;
    return biomeDef;
  }

  function registerMonster(monsterDef) {
    if (!monsterDef || !monsterDef.id) return null;
    MONSTERS[monsterDef.id] = monsterDef;
    return monsterDef;
  }

  return {
    BIOMES,
    MONSTERS,
    getBiomeList,
    getBiome,
    hasBiome,
    getMonsterConfig,
    getAllMonsters,
    getMonstersByBiome,
    registerBiome,
    registerMonster,
  };
})();
