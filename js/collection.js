/* ============================================================================
   js/collection.js — Data-Driven Monster Card Album (30% card drops with
   pity, duplicate rewards, mastered facts & shiny variants)
   ============================================================================ */
window.StarlightCollection = (function () {
  'use strict';

  const CARD_DROP_RATE = 0.3;
  const CARD_PITY_MISSES = 4; // the next defeat after 4 misses always drops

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
      shiny: !!entry.shiny,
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
        pityDrop = !options.isBoss && misses >= CARD_PITY_MISSES;
        cardDropped = !!options.isBoss || pityDrop || roll < CARD_DROP_RATE;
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
        if (entry && (entry.cardOwned || entry.defeated > 0) && !entry.shiny) {
          entry.shiny = true;
          newlyShiny.push(m.id);
        }
      });
    });

    return newlyShiny;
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
    recordDefeat,
    markBiomeShiny,
    getSummary,
  };
})();
