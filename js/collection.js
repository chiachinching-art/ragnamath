/* ============================================================================
   js/collection.js — Data-Driven Monster Card Album (30% card drops with
   pity, duplicate rewards, mastered facts & shiny variants)
   ============================================================================ */
window.StarlightCollection = (function () {
  'use strict';

  const CARD_DROP_RATE = 0.3;
  const CARD_PITY_MISSES = 4; // the next defeat after 4 misses always drops

  const PERK_PRESETS = {
    magnet: { type: 'magnet', icon: '🧲', label: 'Wider Coin Magnet', shortLabel: '🧲 Magnet+', magnetBonus: 0.08, speedPct: 0, finisherCoinBonus: 0, maxHpBonus: 0 },
    speed: { type: 'speed', icon: '👟', label: '+8% Walk Speed', shortLabel: '👟 +8% Spd', magnetBonus: 0, speedPct: 8, finisherCoinBonus: 0, maxHpBonus: 0 },
    finisherCoin: { type: 'finisherCoin', icon: '🪙', label: '+1 Finisher Coin', shortLabel: '🪙 +1 Coin', magnetBonus: 0, speedPct: 0, finisherCoinBonus: 1, maxHpBonus: 0 },
    maxHp: { type: 'maxHp', icon: '❤️', label: '+10 Max HP', shortLabel: '❤️ +10 HP', magnetBonus: 0, speedPct: 0, finisherCoinBonus: 0, maxHpBonus: 10 },
    dragonHp: { type: 'maxHp', icon: '❤️', label: '+12 Max HP', shortLabel: '❤️ +12 HP', magnetBonus: 0, speedPct: 0, finisherCoinBonus: 0, maxHpBonus: 12 },
  };

  const CARD_PERK_MAP = {
    acorn: 'magnet',
    turnip: 'magnet',
    bramble_boar: 'maxHp',
    tortoise: 'maxHp',
    elder_tortoise: 'maxHp',
    penguin: 'speed',
    yeti_cub: 'speed',
    fox: 'speed',
    seal: 'maxHp',
    polar_bear: 'maxHp',
    firefly: 'speed',
    frog: 'speed',
    moss_beetle: 'maxHp',
    snail: 'finisherCoin',
    boss_mushroom_king: 'finisherCoin',
    cave_bat: 'magnet',
    crystal_mole: 'magnet',
    quartz_crab: 'finisherCoin',
    crystal_golem: 'finisherCoin',
    boss_crystal_wyrm: 'finisherCoin',
    knight_slime: 'finisherCoin',
    baby_wyvern: 'speed',
    ember_hound: 'speed',
    stone_guardian: 'dragonHp',
    boss_dragon_lord: 'dragonHp',
  };

  function getCardPerk(monsterOrId) {
    const id = typeof monsterOrId === 'string'
      ? monsterOrId
      : monsterOrId && monsterOrId.id
      ? monsterOrId.id
      : '';
    const mapped = CARD_PERK_MAP[id];
    if (mapped && PERK_PRESETS[mapped]) return Object.assign({}, PERK_PRESETS[mapped]);
    const catalogEntry = getCatalog().find((m) => m.id === id) || (typeof monsterOrId === 'object' ? monsterOrId : null);
    if (catalogEntry && catalogEntry.isBoss) return Object.assign({}, PERK_PRESETS.finisherCoin);
    if (catalogEntry && catalogEntry.behavior === 'hop') return Object.assign({}, PERK_PRESETS.speed);
    if (catalogEntry && catalogEntry.behavior === 'charge') return Object.assign({}, PERK_PRESETS.maxHp);
    return Object.assign({}, PERK_PRESETS.magnet);
  }

  function getEquippedCardId() {
    const store = getStorage();
    if (!store) return null;
    const col = store.getSave().collection || {};
    const id = col.equippedCard;
    if (!id) return null;
    const prog = getMonsterProgress(id);
    return prog && prog.cardOwned ? id : null;
  }

  function getEquippedCardInfo() {
    const id = getEquippedCardId();
    if (!id) return null;
    const monster = getCatalog().find((m) => m.id === id) || { id, name: id, sprite: `monster_${id}`, biomeId: 'windmill_meadow' };
    const progress = getMonsterProgress(id);
    return {
      id,
      monster,
      progress,
      shiny: !!(progress && progress.shiny),
      perk: getCardPerk(monster),
    };
  }

  function equipCard(monsterId) {
    const store = getStorage();
    if (!store) return { ok: false, error: 'Storage unavailable.' };
    if (monsterId == null || monsterId === '') {
      store.updateSection('collection', { equippedCard: null });
      return { ok: true, equippedCard: null, info: null };
    }
    const id = String(monsterId).trim();
    const prog = getMonsterProgress(id);
    if (!prog || !prog.cardOwned) {
      return { ok: false, error: 'Collect this Monster Card first!' };
    }
    store.updateSection('collection', { equippedCard: id });
    return { ok: true, equippedCard: id, info: getEquippedCardInfo() };
  }

  function getStorage() {
    return typeof window !== 'undefined' && window.StarlightStorage ? window.StarlightStorage : null;
  }

  function getBiomes() {
    return typeof window !== 'undefined' && window.StarlightBiomes ? window.StarlightBiomes : null;
  }

  function getCatalog() {
    const biomes = getBiomes();
    if (!biomes) return [];
    const biomeOrder = {};
    biomes.getBiomeList().forEach((b) => {
      biomeOrder[b.id] = b.order || 99;
    });
    return biomes
      .getAllMonsters()
      .slice()
      .sort((a, b) => {
        const oa = biomeOrder[a.biomeId] || 99;
        const ob = biomeOrder[b.biomeId] || 99;
        if (oa !== ob) return oa - ob;
        if (!!a.isBoss !== !!b.isBoss) return a.isBoss ? 1 : -1;
        return a.name.localeCompare(b.name);
      });
  }

  function getSavedMonsters() {
    const store = getStorage();
    if (!store) return {};
    const col = store.getSave().collection;
    return (col && col.monsters) || {};
  }

  function getMonsterProgress(monsterId) {
    const saved = getSavedMonsters();
    const entry = saved[monsterId];
    if (!entry) {
      return {
        discovered: false,
        cardOwned: false,
        copies: 0,
        defeated: 0,
        masteredFacts: [],
        shiny: false,
      };
    }
    // Pre-v5 entries have no cardOwned flag and unlocked on first defeat.
    const cardOwned = typeof entry.cardOwned === 'boolean'
      ? entry.cardOwned
      : (entry.defeated || 0) > 0;
    return {
      discovered: cardOwned,
      cardOwned,
      copies: Math.max(cardOwned ? 1 : 0, Number(entry.copies) || 0),
      defeated: entry.defeated || 0,
      masteredFacts: Array.isArray(entry.masteredFacts) ? entry.masteredFacts.slice() : [],
      shiny: !!(cardOwned && entry.shiny),
    };
  }

  function recordDefeat(monsterId, factLabel, opts) {
    const id = String(monsterId || '').trim();
    if (!id) {
      return {
        isNewDiscovery: false,
        becameShiny: false,
        cardDropped: false,
        isNewCard: false,
        isDuplicate: false,
        pityDrop: false,
        duplicateReward: null,
        entry: null,
      };
    }
    const options = opts || {};
    const store = getStorage();
    const cleanFact = typeof factLabel === 'string' && factLabel.trim() ? factLabel.trim() : '';
    const roll = Number.isFinite(Number(options.roll))
      ? Math.max(0, Math.min(0.999999, Number(options.roll)))
      : Math.random();

    let isNewDiscovery = false;
    let becameShiny = false;
    let cardDropped = false;
    let isNewCard = false;
    let isDuplicate = false;
    let pityDrop = false;
    let resultEntry = null;

    if (store) {
      store.updateSection('collection', (draft) => {
        if (!draft.monsters || typeof draft.monsters !== 'object') draft.monsters = {};
        const prev = draft.monsters[id] || {
          defeated: 0,
          masteredFacts: [],
          shiny: false,
          cardOwned: false,
          copies: 0,
        };
        const wasOwned = typeof prev.cardOwned === 'boolean'
          ? prev.cardOwned
          : (prev.defeated || 0) > 0;
        prev.cardOwned = wasOwned;
        prev.copies = Math.max(wasOwned ? 1 : 0, Number(prev.copies) || 0);
        prev.defeated = (prev.defeated || 0) + 1;
        if (!Array.isArray(prev.masteredFacts)) prev.masteredFacts = [];
        if (cleanFact && !prev.masteredFacts.includes(cleanFact)) {
          prev.masteredFacts.push(cleanFact);
          if (prev.masteredFacts.length > 24) prev.masteredFacts = prev.masteredFacts.slice(-24);
        }

        const misses = Math.max(0, Math.min(CARD_PITY_MISSES, Number(draft.cardPityMisses) || 0));
        const boost = Number.isFinite(Number(options.dropRateBoost)) ? Math.max(0, Number(options.dropRateBoost)) : 0;
        const effectiveDropRate = Math.min(1, CARD_DROP_RATE + boost);
        pityDrop = !options.isBoss && misses >= CARD_PITY_MISSES;
        cardDropped = !!options.isBoss || pityDrop || roll < effectiveDropRate;
        if (cardDropped) {
          draft.cardPityMisses = 0;
          prev.copies += 1;
          if (!wasOwned) {
            prev.cardOwned = true;
            isNewCard = true;
            isNewDiscovery = true;
          } else {
            isDuplicate = true;
          }
        } else {
          draft.cardPityMisses = misses + 1;
        }

        if (options.shiny && prev.cardOwned && !prev.shiny) {
          prev.shiny = true;
          becameShiny = true;
        }
        draft.monsters[id] = prev;
        resultEntry = Object.assign({}, prev, {
          masteredFacts: prev.masteredFacts.slice(),
        });
      });
    }

    return {
      isNewDiscovery,
      becameShiny,
      cardDropped,
      isNewCard,
      isDuplicate,
      pityDrop,
      dropRate: CARD_DROP_RATE,
      duplicateReward: isDuplicate
        ? { coins: options.isBoss ? 15 : 5, starCards: 1 }
        : null,
      entry: resultEntry,
    };
  }

  function markBiomeShiny(biomeId) {
    const store = getStorage();
    const biomes = getBiomes();
    if (!store || !biomes || !biomeId) return [];
    const biomeMonsters = biomes.getMonstersByBiome(biomeId);
    const newlyShiny = [];

    store.updateSection('collection', (draft) => {
      if (!draft.monsters || typeof draft.monsters !== 'object') draft.monsters = {};
      biomeMonsters.forEach((m) => {
        const entry = draft.monsters[m.id];
        if (entry && entry.cardOwned === true && !entry.shiny) {
          entry.shiny = true;
          newlyShiny.push(m.id);
        }
      });
    });

    return newlyShiny;
  }

  function polishCardShiny(monsterId, starCost = 3, gameState = null) {
    const id = String(monsterId || '').trim();
    const cost = Math.max(1, Math.round(Number(starCost) || 3));
    const store = getStorage();
    if (!id || !store) return { ok: false, reason: 'unavailable' };
    const prog = getMonsterProgress(id);
    if (!prog || !prog.cardOwned) {
      return { ok: false, reason: 'not_owned', error: 'Collect this Monster Card first!' };
    }
    if (prog.shiny) {
      return { ok: false, reason: 'already_shiny', error: 'This card is already ✨ SHINY!' };
    }
    const save = store.getSave();
    const curStars =
      gameState && gameState.hero && Number.isFinite(Number(gameState.hero.starCards))
        ? Math.max(0, Math.round(Number(gameState.hero.starCards)))
        : Math.max(0, Number(save.hero && save.hero.starCards) || 0);
    if (curStars < cost) {
      return { ok: false, reason: 'insufficient_stars', needed: cost - curStars, error: `Need ${cost - curStars} more ⭐ Star Cards!` };
    }
    const remainingStars = curStars - cost;
    if (gameState && gameState.hero) {
      gameState.hero.starCards = remainingStars;
    }
    store.updateHero({ starCards: remainingStars });
    store.updateSection('collection', (draft) => {
      if (!draft.monsters || typeof draft.monsters !== 'object') draft.monsters = {};
      if (draft.monsters[id]) {
        draft.monsters[id].shiny = true;
      }
    });
    return { ok: true, monsterId: id, remainingStars };
  }

  function getSummary() {
    const catalog = getCatalog();
    const saved = getSavedMonsters();
    let discovered = 0;
    let shinyCount = 0;
    let totalCopies = 0;
    const byBiome = {};

    catalog.forEach((m) => {
      if (!byBiome[m.biomeId]) byBiome[m.biomeId] = { discovered: 0, total: 0, shiny: 0 };
      byBiome[m.biomeId].total += 1;
      const entry = saved[m.id];
      const owned = !!entry && (typeof entry.cardOwned === 'boolean'
        ? entry.cardOwned
        : entry.defeated > 0);
      if (owned) {
        discovered += 1;
        totalCopies += Math.max(1, Number(entry.copies) || 1);
        byBiome[m.biomeId].discovered += 1;
        if (entry.shiny) {
          shinyCount += 1;
          byBiome[m.biomeId].shiny += 1;
        }
      }
    });

    const store = getStorage();
    const col = store ? store.getSave().collection : null;
    return {
      discovered,
      total: catalog.length,
      shinyCount,
      totalCopies,
      cardPityMisses: Math.max(0, Number(col && col.cardPityMisses) || 0),
      byBiome,
    };
  }

  return {
    CARD_DROP_RATE,
    CARD_PITY_MISSES,
    getCatalog,
    getMonsterProgress,
    getCardPerk,
    getEquippedCardId,
    getEquippedCardInfo,
    equipCard,
    recordDefeat,
    markBiomeShiny,
    polishCardShiny,
    getSummary,
  };
})();
