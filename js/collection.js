/* ============================================================================
   js/collection.js — Data-Driven Monster Card Album (Silhouette -> Card,
   Mastered Facts & 3-Star Shiny Variants, Persisted via StarlightStorage)
   ============================================================================ */
window.StarlightCollection = (function () {
  'use strict';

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
    if (!entry || (entry.defeated || 0) <= 0) {
      return {
        discovered: false,
        defeated: 0,
        masteredFacts: [],
        shiny: false,
      };
    }
    return {
      discovered: true,
      defeated: entry.defeated || 0,
      masteredFacts: Array.isArray(entry.masteredFacts) ? entry.masteredFacts.slice() : [],
      shiny: !!entry.shiny,
    };
  }

  function recordDefeat(monsterId, factLabel, opts) {
    const id = String(monsterId || '').trim();
    if (!id) return { isNewDiscovery: false, becameShiny: false, entry: null };
    const options = opts || {};
    const store = getStorage();
    const cleanFact = typeof factLabel === 'string' && factLabel.trim() ? factLabel.trim() : '';

    let isNewDiscovery = false;
    let becameShiny = false;
    let resultEntry = null;

    if (store) {
      store.updateSection('collection', (draft) => {
        if (!draft.monsters || typeof draft.monsters !== 'object') draft.monsters = {};
        const prev = draft.monsters[id] || { defeated: 0, masteredFacts: [], shiny: false };
        if ((prev.defeated || 0) === 0) isNewDiscovery = true;
        prev.defeated = (prev.defeated || 0) + 1;
        if (!Array.isArray(prev.masteredFacts)) prev.masteredFacts = [];
        if (cleanFact && !prev.masteredFacts.includes(cleanFact)) {
          prev.masteredFacts.push(cleanFact);
          if (prev.masteredFacts.length > 24) prev.masteredFacts = prev.masteredFacts.slice(-24);
        }
        if (options.shiny && !prev.shiny) {
          prev.shiny = true;
          becameShiny = true;
        }
        draft.monsters[id] = prev;
        resultEntry = Object.assign({}, prev);
      });
    }

    return { isNewDiscovery, becameShiny, entry: resultEntry };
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
        if (entry && entry.defeated > 0 && !entry.shiny) {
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
    const byBiome = {};

    catalog.forEach((m) => {
      if (!byBiome[m.biomeId]) byBiome[m.biomeId] = { discovered: 0, total: 0, shiny: 0 };
      byBiome[m.biomeId].total += 1;
      const entry = saved[m.id];
      if (entry && entry.defeated > 0) {
        discovered += 1;
        byBiome[m.biomeId].discovered += 1;
        if (entry.shiny) {
          shinyCount += 1;
          byBiome[m.biomeId].shiny += 1;
        }
      }
    });

    return {
      discovered,
      total: catalog.length,
      shinyCount,
      byBiome,
    };
  }

  return {
    getCatalog,
    getMonsterProgress,
    recordDefeat,
    markBiomeShiny,
    getSummary,
  };
})();
