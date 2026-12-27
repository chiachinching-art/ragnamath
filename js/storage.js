/* ============================================================================
   js/storage.js — Schema-Versioned LocalStorage Save Engine (v1)
   Handles legacy 2-key migration, sanitization, atomic export/import & reset
   ============================================================================ */
window.StarlightStorage = (function () {
  'use strict';

  const STORAGE_KEY = 'starlight_save_v1';
  const LEGACY_MASTERY_KEY = 'starlight_math_mastery_v1';
  const LEGACY_SESSION_KEY = 'starlight_session_progress_v2';
  const SCHEMA_VERSION = 1;

  const listeners = new Set();
  let cachedSave = null;
  let writeLocked = false;

  function clampInt(val, min, max, fallback) {
    const n = Number(val);
    if (!Number.isFinite(n)) return fallback;
    const rounded = Math.round(n);
    if (max != null && rounded > max) return max;
    if (min != null && rounded < min) return min;
    return rounded;
  }

  function isPlainObject(v) {
    return !!v && typeof v === 'object' && !Array.isArray(v);
  }

  function createDefaultSave() {
    return {
      schemaVersion: SCHEMA_VERSION,
      updatedAt: new Date().toISOString(),
      hero: {
        name: 'Star Knight',
        level: 1,
        xp: 0,
        xpNext: 100,
        coins: 0,
        starCards: 0,
      },
      math: {
        mastery: {},
        factStats: {},
        totalAnswered: 0,
        sessions: {
          activeSession: 1,
          activeBiome: 'windmill_meadow',
          questMode: 'multiply',
          unlockedMax: 1,
          unlockAll: false,
          starsBySession: {},
        },
      },
      collection: {
        monsters: {},
        stickers: [],
      },
      shop: {
        owned: [],
        equipped: {
          cape: 'default',
          sword: 'default',
          hat: 'default',
          wing: 'default',
          pet: 'pet_dragon',
          sparky: 'default',
        },
        consumables: {
          fiftyFifty: 0,
        },
      },
      daily: {
        streak: 0,
        lastPlayedDate: null,
        graceUsedDate: null,
        questDate: null,
        questProgress: 0,
        questClaimed: false,
        rewardChoice: 'coins',
      },
      parent: {
        pin: null,
        pinConfigured: false,
        totalPlaySeconds: 0,
        lastPlayedAt: null,
        sessionsCompleted: 0,
      },
    };
  }

  function sanitizeMastery(raw) {
    const out = {};
    if (!isPlainObject(raw)) return out;
    Object.keys(raw).forEach((ruleId) => {
      const entry = raw[ruleId];
      if (!isPlainObject(entry)) return;
      out[String(ruleId)] = {
        correct: clampInt(entry.correct, 0, null, 0),
        misses: clampInt(entry.misses, 0, null, 0),
        stars: clampInt(entry.stars, 0, 3, 0),
      };
    });
    return out;
  }

  function sanitizeFactStats(raw) {
    const out = {};
    if (!isPlainObject(raw)) return out;
    Object.keys(raw).forEach((key) => {
      if (!/^(?:[1-9]|10)x(?:[1-9]|10)$/.test(key)) return;
      const entry = raw[key];
      if (!isPlainObject(entry)) return;
      const parts = key.split('x').map(Number);
      out[key] = {
        a: Math.min(parts[0], parts[1]),
        b: Math.max(parts[0], parts[1]),
        correct: clampInt(entry.correct, 0, null, 0),
        misses: clampInt(entry.misses, 0, null, 0),
        streak: clampInt(entry.streak, 0, null, 0),
        box: clampInt(entry.box, 0, 4, 0),
        dueAfter: clampInt(entry.dueAfter, 0, null, 0),
      };
    });
    return out;
  }

  function sanitizeStarsBySession(raw) {
    const out = {};
    if (!isPlainObject(raw)) return out;
    Object.keys(raw).forEach((k) => {
      if (!/^(?:[1-9]|10)$/.test(k)) return;
      const id = Number(k);
      out[id] = clampInt(raw[k], 0, 3, 0);
    });
    return out;
  }

  function sanitizeSave(raw) {
    const base = createDefaultSave();
    if (!isPlainObject(raw)) return base;

    base.schemaVersion = SCHEMA_VERSION;
    base.updatedAt =
      typeof raw.updatedAt === 'string' && raw.updatedAt.length > 0
        ? raw.updatedAt
        : new Date().toISOString();

    if (isPlainObject(raw.hero)) {
      base.hero.name =
        typeof raw.hero.name === 'string' && raw.hero.name.trim()
          ? raw.hero.name.replace(/[<>]/g, '').trim().slice(0, 28)
          : 'Star Knight';
      base.hero.level = clampInt(raw.hero.level, 1, 999, 1);
      base.hero.xp = clampInt(raw.hero.xp, 0, null, 0);
      base.hero.xpNext = clampInt(raw.hero.xpNext, 100, null, 100);
      base.hero.coins = clampInt(raw.hero.coins, 0, null, 0);
      base.hero.starCards = clampInt(raw.hero.starCards, 0, null, 0);
    }

    if (isPlainObject(raw.math)) {
      base.math.mastery = sanitizeMastery(raw.math.mastery);
      base.math.factStats = sanitizeFactStats(raw.math.factStats);
      base.math.totalAnswered = clampInt(raw.math.totalAnswered, 0, null, 0);
      if (isPlainObject(raw.math.sessions)) {
        base.math.sessions.activeSession = clampInt(raw.math.sessions.activeSession, 1, 10, 1);
        base.math.sessions.activeBiome =
          typeof raw.math.sessions.activeBiome === 'string' && raw.math.sessions.activeBiome.trim()
            ? raw.math.sessions.activeBiome.trim()
            : 'windmill_meadow';
        base.math.sessions.questMode =
          raw.math.sessions.questMode === 'divide' ? 'divide' : 'multiply';
        base.math.sessions.unlockedMax = clampInt(raw.math.sessions.unlockedMax, 1, 10, 1);
        base.math.sessions.unlockAll = !!raw.math.sessions.unlockAll;
        base.math.sessions.starsBySession = sanitizeStarsBySession(raw.math.sessions.starsBySession);
      }
    }

    if (isPlainObject(raw.collection)) {
      if (isPlainObject(raw.collection.monsters)) {
        const monsters = {};
        Object.keys(raw.collection.monsters).forEach((key) => {
          const m = raw.collection.monsters[key];
          if (!isPlainObject(m)) return;
          monsters[String(key)] = {
            defeated: clampInt(m.defeated, 0, null, 0),
            masteredFacts: Array.isArray(m.masteredFacts)
              ? m.masteredFacts.map((f) => String(f)).slice(0, 60)
              : [],
            shiny: !!m.shiny,
          };
        });
        base.collection.monsters = monsters;
      }
      if (Array.isArray(raw.collection.stickers)) {
        base.collection.stickers = Array.from(
          new Set(raw.collection.stickers.map((s) => String(s)).filter(Boolean))
        );
      }
    }

    if (isPlainObject(raw.shop)) {
      if (Array.isArray(raw.shop.owned)) {
        base.shop.owned = Array.from(new Set(raw.shop.owned.map((id) => String(id)).filter(Boolean)));
      }
      if (isPlainObject(raw.shop.equipped)) {
        base.shop.equipped.cape =
          typeof raw.shop.equipped.cape === 'string' && raw.shop.equipped.cape
            ? raw.shop.equipped.cape
            : 'default';
        base.shop.equipped.sword =
          typeof raw.shop.equipped.sword === 'string' && raw.shop.equipped.sword
            ? raw.shop.equipped.sword
            : 'default';
        base.shop.equipped.hat =
          typeof raw.shop.equipped.hat === 'string' && raw.shop.equipped.hat
            ? raw.shop.equipped.hat
            : 'default';
        base.shop.equipped.wing =
          typeof raw.shop.equipped.wing === 'string' && raw.shop.equipped.wing
            ? raw.shop.equipped.wing
            : 'default';
        base.shop.equipped.pet =
          typeof raw.shop.equipped.pet === 'string' && raw.shop.equipped.pet
            ? raw.shop.equipped.pet
            : 'pet_dragon';
        base.shop.equipped.sparky =
          typeof raw.shop.equipped.sparky === 'string' && raw.shop.equipped.sparky
            ? raw.shop.equipped.sparky
            : 'default';
      }
      if (isPlainObject(raw.shop.consumables)) {
        base.shop.consumables.fiftyFifty = clampInt(raw.shop.consumables.fiftyFifty, 0, 99, 0);
      }
    }

    if (isPlainObject(raw.daily)) {
      base.daily.streak = clampInt(raw.daily.streak, 0, null, 0);
      base.daily.lastPlayedDate =
        typeof raw.daily.lastPlayedDate === 'string' ? raw.daily.lastPlayedDate : null;
      base.daily.graceUsedDate =
        typeof raw.daily.graceUsedDate === 'string' ? raw.daily.graceUsedDate : null;
      base.daily.questDate = typeof raw.daily.questDate === 'string' ? raw.daily.questDate : null;
      base.daily.questProgress = clampInt(raw.daily.questProgress, 0, null, 0);
      base.daily.questClaimed = !!raw.daily.questClaimed;
      base.daily.rewardChoice = ['coins', 'wands', 'stars'].includes(raw.daily.rewardChoice)
        ? raw.daily.rewardChoice
        : 'coins';
    }

    if (isPlainObject(raw.parent)) {
      const validPin =
        typeof raw.parent.pin === 'string' && /^\d{4}$/.test(raw.parent.pin)
          ? raw.parent.pin
          : null;
      const hasFlag = typeof raw.parent.pinConfigured === 'boolean';
      const configured = hasFlag ? raw.parent.pinConfigured && !!validPin : !!validPin && validPin !== '1234';
      base.parent.pinConfigured = configured;
      base.parent.pin = configured ? validPin : null;
      base.parent.totalPlaySeconds = clampInt(raw.parent.totalPlaySeconds, 0, null, 0);
      base.parent.lastPlayedAt =
        typeof raw.parent.lastPlayedAt === 'string' ? raw.parent.lastPlayedAt : null;
      base.parent.sessionsCompleted = clampInt(raw.parent.sessionsCompleted, 0, null, 0);
    }

    return base;
  }

  // Forward schema migrations (v0 legacy -> v1; extend with 1 -> 2 when schema evolves)
  const MIGRATIONS = {
    0: function migrateV0ToV1(raw) {
      const next = createDefaultSave();
      if (isPlainObject(raw.mastery)) next.math.mastery = raw.mastery;
      if (isPlainObject(raw.sessions)) next.math.sessions = raw.sessions;
      if (isPlainObject(raw.math)) {
        if (isPlainObject(raw.math.mastery)) next.math.mastery = raw.math.mastery;
        if (isPlainObject(raw.math.sessions)) next.math.sessions = raw.math.sessions;
      }
      if (isPlainObject(raw.hero)) next.hero = raw.hero;
      next.schemaVersion = 1;
      return next;
    },
  };

  function migrateSave(raw) {
    if (!isPlainObject(raw)) return createDefaultSave();
    let version = Number.isInteger(raw.schemaVersion) ? raw.schemaVersion : 0;
    let current = raw;
    while (version < SCHEMA_VERSION) {
      const step = MIGRATIONS[version];
      if (typeof step !== 'function') break;
      current = step(current);
      version = Number.isInteger(current.schemaVersion) ? current.schemaVersion : version + 1;
    }
    return sanitizeSave(current);
  }

  function safeGetItem(key) {
    try {
      return localStorage.getItem(key);
    } catch (_) {
      return null;
    }
  }

  function safeSetItem(key, value) {
    try {
      localStorage.setItem(key, value);
      return true;
    } catch (_) {
      return false;
    }
  }

  function safeRemoveItem(key) {
    try {
      localStorage.removeItem(key);
      return true;
    } catch (_) {
      return false;
    }
  }

  function tryMigrateFromLegacyKeys() {
    const rawMasteryStr = safeGetItem(LEGACY_MASTERY_KEY);
    const rawSessionStr = safeGetItem(LEGACY_SESSION_KEY);
    if (!rawMasteryStr && !rawSessionStr) return null;

    let legacyMastery = {};
    let legacySessions = {};
    try {
      if (rawMasteryStr) legacyMastery = JSON.parse(rawMasteryStr);
    } catch (_) {}
    try {
      if (rawSessionStr) legacySessions = JSON.parse(rawSessionStr);
    } catch (_) {}

    return migrateSave({
      schemaVersion: 0,
      mastery: legacyMastery,
      sessions: legacySessions,
    });
  }

  function saveNow() {
    if (writeLocked) return false;
    if (!cachedSave) cachedSave = createDefaultSave();
    cachedSave.schemaVersion = SCHEMA_VERSION;
    cachedSave.updatedAt = new Date().toISOString();
    return safeSetItem(STORAGE_KEY, JSON.stringify(cachedSave));
  }

  function loadSave() {
    writeLocked = false;
    const rawStr = safeGetItem(STORAGE_KEY);
    if (rawStr) {
      try {
        const parsed = JSON.parse(rawStr);
        if (isPlainObject(parsed)) {
          const parsedVer = Number.isInteger(parsed.schemaVersion) ? parsed.schemaVersion : 0;
          if (parsedVer > SCHEMA_VERSION) {
            writeLocked = true;
            cachedSave = createDefaultSave();
            return cachedSave;
          }
          cachedSave = migrateSave(parsed);
          if (parsedVer < SCHEMA_VERSION) saveNow();
          return cachedSave;
        }
      } catch (_) {
        // Fall back to fresh default if stored JSON is corrupted
      }
    }

    const migrated = tryMigrateFromLegacyKeys();
    if (migrated) {
      cachedSave = migrated;
      saveNow();
      return cachedSave;
    }

    cachedSave = createDefaultSave();
    return cachedSave;
  }

  function getSave() {
    if (!cachedSave) loadSave();
    return cachedSave;
  }

  function notify(reason) {
    const current = getSave();
    listeners.forEach((fn) => {
      try {
        fn(current, reason);
      } catch (_) {}
    });
  }

  function updateHero(patch) {
    const save = getSave();
    if (isPlainObject(patch)) {
      const merged = Object.assign({}, save.hero, patch);
      save.hero = sanitizeSave({ hero: merged }).hero;
      saveNow();
    }
    return Object.assign({}, save.hero);
  }

  function updateMath(patch) {
    const save = getSave();
    if (isPlainObject(patch)) {
      const nextMath = {
        mastery: isPlainObject(patch.mastery) ? patch.mastery : save.math.mastery,
        factStats: isPlainObject(patch.factStats) ? patch.factStats : save.math.factStats,
        totalAnswered:
          patch.totalAnswered != null ? patch.totalAnswered : save.math.totalAnswered || 0,
        sessions: isPlainObject(patch.sessions)
          ? Object.assign({}, save.math.sessions, patch.sessions)
          : save.math.sessions,
      };
      save.math = sanitizeSave({ math: nextMath }).math;
      saveNow();
    }
    return save.math;
  }

  // Object patches are shallow-merged; use an updater callback for nested fields like shop.equipped.
  function updateSection(sectionKey, patchOrUpdater) {
    if (!['collection', 'shop', 'daily', 'parent'].includes(sectionKey)) {
      throw new Error(`Unsupported save section: ${sectionKey}`);
    }
    const save = getSave();
    const current = save[sectionKey];
    let nextVal = current;
    if (typeof patchOrUpdater === 'function') {
      const draft = JSON.parse(JSON.stringify(current));
      const res = patchOrUpdater(draft);
      nextVal = res === undefined ? draft : res;
    } else if (isPlainObject(patchOrUpdater)) {
      nextVal = Object.assign({}, current, patchOrUpdater);
    }
    const probe = {};
    probe[sectionKey] = nextVal;
    save[sectionKey] = sanitizeSave(probe)[sectionKey];
    saveNow();
    return save[sectionKey];
  }

  function exportSaveString() {
    const save = getSave();
    save.schemaVersion = SCHEMA_VERSION;
    save.updatedAt = new Date().toISOString();
    return JSON.stringify(save, null, 2);
  }

  function validateAndMigrateImport(jsonText) {
    if (typeof jsonText !== 'string' || !jsonText.trim()) {
      return { ok: false, error: 'Please paste a save code or choose a .json save file first.' };
    }

    let parsed;
    try {
      parsed = JSON.parse(jsonText);
    } catch (_) {
      return { ok: false, error: 'That save code is not valid JSON. Your current progress is safe.' };
    }

    if (!isPlainObject(parsed)) {
      return { ok: false, error: 'Save file format not recognized. Your current progress is safe.' };
    }

    const hasSchemaVersion = Object.prototype.hasOwnProperty.call(parsed, 'schemaVersion');
    if (hasSchemaVersion) {
      if (!Number.isInteger(parsed.schemaVersion) || parsed.schemaVersion < 0) {
        return { ok: false, error: 'Invalid save version number. Your current progress is safe.' };
      }
      if (parsed.schemaVersion > SCHEMA_VERSION) {
        return {
          ok: false,
          error: `This save is from a newer version (v${parsed.schemaVersion}) and cannot be imported here.`,
        };
      }
    }

    const looksLikeStarlight =
      hasSchemaVersion ||
      isPlainObject(parsed.hero) ||
      isPlainObject(parsed.math) ||
      isPlainObject(parsed.mastery) ||
      isPlainObject(parsed.sessions);

    if (!looksLikeStarlight) {
      return { ok: false, error: 'This file does not look like a Starlight Meadows save.' };
    }

    const migrated = migrateSave(parsed);
    return { ok: true, save: migrated };
  }

  function importSaveString(jsonText) {
    const check = validateAndMigrateImport(jsonText);
    if (!check.ok) return check;
    writeLocked = false;
    cachedSave = check.save;
    saveNow();
    notify('import');
    return { ok: true, save: cachedSave };
  }

  function resetSave() {
    writeLocked = false;
    cachedSave = createDefaultSave();
    safeRemoveItem(LEGACY_MASTERY_KEY);
    safeRemoveItem(LEGACY_SESSION_KEY);
    saveNow();
    notify('reset');
    return cachedSave;
  }

  function subscribe(fn) {
    if (typeof fn !== 'function') return () => {};
    listeners.add(fn);
    return () => listeners.delete(fn);
  }

  loadSave();

  return {
    STORAGE_KEY,
    LEGACY_MASTERY_KEY,
    LEGACY_SESSION_KEY,
    SCHEMA_VERSION,
    createDefaultSave,
    loadSave,
    getSave,
    saveNow,
    updateHero,
    updateMath,
    updateSection,
    exportSaveString,
    validateAndMigrateImport,
    importSaveString,
    resetSave,
    subscribe,
  };
})();
