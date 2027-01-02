/* ============================================================================
   js/storage.js — Schema-Versioned LocalStorage Save Engine (v9)
   Handles legacy 2-key migration, sanitization, atomic export/import & reset
   ============================================================================ */
window.StarlightStorage = (function () {
  'use strict';

  const STORAGE_KEY = 'starlight_save_v1';
  const ACTIVE_PROFILE_KEY = 'starlight_active_profile_v1';
  const LEGACY_MASTERY_KEY = 'starlight_math_mastery_v1';
  const LEGACY_SESSION_KEY = 'starlight_session_progress_v2';
  const SCHEMA_VERSION = 16;
  const PROFILE_IDS = [1, 2, 3];
  const HERO_CLASSES = ['knight', 'silk_ranger', 'astral_mystic', 'sunstone_artificer', 'jade_brawler'];

  const listeners = new Set();
  let activeProfileId = 1;
  let cachedSave = null;
  let writeLocked = false;

  function getStorageKeyForProfile(id) {
    const pid = PROFILE_IDS.includes(Number(id)) ? Number(id) : 1;
    return pid === 1 ? STORAGE_KEY : `${STORAGE_KEY}_p${pid}`;
  }

  function loadActiveProfileId() {
    const raw = safeGetItem(ACTIVE_PROFILE_KEY);
    const parsed = Number(raw);
    return PROFILE_IDS.includes(parsed) ? parsed : 1;
  }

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
        unlockedTrails: [],
        equippedTrail: null,
        unlockedTitles: [],
        equippedTitle: null,
      },
      math: {
        mastery: {},
        factStats: {},
        opFactStats: {},
        totalAnswered: 0,
        addSubProgress: {},
        sessions: {
          activeSession: 1,
          activeBiome: 'windmill_meadow',
          questMode: 'multiply',
          unlockedMax: 1,
          unlockAll: false,
          mixAddSub: true,
          starsBySession: {},
        },
      },
      spelling: {
        subjectMode: 'mix',
        levelOverride: null,
        wordStats: {},
        totalAnswered: 0,
      },
      collection: {
        monsters: {},
        stickers: [],
        pinnedStickers: [],
        cardPityMisses: 0,
        equippedCard: null,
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
          shield: 'default',
          boots: 'default',
          armour: 'default',
        },
        consumables: {
          fiftyFifty: 0,
        },
        petFriendship: {},
      },
      daily: {
        streak: 0,
        lastPlayedDate: null,
        graceUsedDate: null,
        questDate: null,
        questProgress: 0,
        questClaimed: false,
        rewardChoice: 'coins',
        starClaims: [],
      },
      story: {
        claimed: [],
      },
      parent: {
        pin: null,
        pinConfigured: false,
        totalPlaySeconds: 0,
        lastPlayedAt: null,
        sessionsCompleted: 0,
      },
      profile: {
        avatar: '⚔️',
        heroClass: 'knight',
        tutorialDone: false,
        tutorialReplay: false,
        tutorialStep: 0,
        gearReminderItemId: null,
        worldsCleared: {},
        storyRiddlesEnabled: true,
        camp: {
          trophies: [],
          lastPetCuddleDay: null,
        },
        guidesSeen: {
          battle: false,
          minimap: false,
          album: false,
          shop: false,
          shopSteps: {
            weapon: false,
            boots: false,
            treat: false,
            style: false,
            sticker: false,
            wand: false,
          },
          quest: false,
          classSkill: false,
          classSkills: {
            knight: false,
            silk_ranger: false,
            astral_mystic: false,
            sunstone_artificer: false,
            jade_brawler: false,
          },
          heal: false,
          mapSkills: {
            frost_dash: false,
            star_whirlwind: false,
            prism_beam: false,
            dragon_meteor: false,
          },
          mapSkillPopups: {
            frost_dash: false,
            star_whirlwind: false,
            prism_beam: false,
            dragon_meteor: false,
          },
        },
      },
      resume: null,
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
        attempts: clampInt(entry.attempts, 0, null, 0),
        answeredCorrect: clampInt(entry.answeredCorrect, 0, null, 0),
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

  function sanitizeOpFactStats(raw) {
    const out = {};
    if (!isPlainObject(raw)) return out;
    Object.keys(raw).slice(0, 300).forEach((key) => {
      if (!/^(divide|add|sub):\d{1,3}:\d{1,3}$/.test(key)) return;
      const entry = raw[key];
      if (!isPlainObject(entry)) return;
      const parts = key.split(':');
      out[key] = {
        mode: parts[0],
        a: clampInt(parts[1], 0, 999, 0),
        b: clampInt(parts[2], 0, 999, 0),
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

  function sanitizePetFriendship(raw) {
    const out = {};
    if (!isPlainObject(raw)) return out;
    Object.keys(raw).slice(0, 24).forEach((k) => {
      if (!/^[a-z0-9_]{1,40}$/i.test(k)) return;
      const v = clampInt(raw[k], 0, 999, 0);
      if (v > 0) out[k] = v;
    });
    return out;
  }

  function sanitizeAddSubProgress(raw) {
    const out = {};
    if (!isPlainObject(raw)) return out;
    ['add', 'sub'].forEach((mode) => {
      const entry = raw[mode];
      if (!isPlainObject(entry)) return;
      out[mode] = {
        unlockedMax: clampInt(entry.unlockedMax, 1, 10, 1),
        starsBySession: sanitizeStarsBySession(entry.starsBySession),
      };
    });
    return out;
  }

  function clampFloat(val, min, max, fallback) {
    const n = Number(val);
    if (!Number.isFinite(n)) return fallback;
    return Math.max(min, Math.min(max, n));
  }

  function sanitizeSessionStats(raw) {
    const base = {
      coinsEarned: 0,
      speedBonusCoins: 0,
      starCardsEarned: 0,
      monstersDefeated: 0,
      cardsCollected: 0,
      newCards: 0,
      duplicateCards: 0,
      cardNames: [],
      correctAnswers: 0,
      fastAnswers: 0,
      hintsUsed: 0,
    };
    if (!isPlainObject(raw)) return base;
    Object.keys(base).forEach((key) => {
      if (key === 'cardNames') {
        base.cardNames = Array.isArray(raw.cardNames)
          ? raw.cardNames.map((n) => String(n).slice(0, 48)).filter(Boolean).slice(-12)
          : [];
      } else {
        base[key] = clampInt(raw[key], 0, 999999, 0);
      }
    });
    return base;
  }

  const QUEST_MODES = ['multiply', 'divide', 'add', 'sub'];
  const SUBJECT_MODES = ['mix', 'math', 'spelling'];

  function sanitizeQuestMode(mode) {
    return QUEST_MODES.includes(mode) ? mode : 'multiply';
  }

  function sanitizeSpelling(raw) {
    const out = {
      subjectMode: 'mix',
      levelOverride: null,
      wordStats: {},
      totalAnswered: 0,
    };
    if (!isPlainObject(raw)) return out;
    if (SUBJECT_MODES.includes(raw.subjectMode)) {
      out.subjectMode = raw.subjectMode;
    }
    if (raw.levelOverride != null && raw.levelOverride !== '') {
      const lvl = Number(raw.levelOverride);
      if (Number.isInteger(lvl) && lvl >= 1 && lvl <= 10) {
        out.levelOverride = lvl;
      }
    }
    if (isPlainObject(raw.wordStats)) {
      const ws = {};
      Object.keys(raw.wordStats).slice(0, 300).forEach((k) => {
        const cleanKey = String(k).toUpperCase().trim();
        if (!/^[A-Z]{2,24}$/.test(cleanKey)) return;
        const entry = raw.wordStats[k];
        if (!isPlainObject(entry)) return;
        ws[cleanKey] = {
          correct: clampInt(entry.correct, 0, null, 0),
          misses: clampInt(entry.misses, 0, null, 0),
          streak: clampInt(entry.streak, 0, null, 0),
        };
      });
      out.wordStats = ws;
    }
    out.totalAnswered = clampInt(raw.totalAnswered, 0, null, 0);
    return out;
  }

  function sanitizeResume(raw) {
    if (!isPlainObject(raw)) return null;
    const phase = raw.phase === 'clue' ? 'clue' : raw.phase === 'battle' ? 'battle' : null;
    if (!phase || !Array.isArray(raw.zones) || raw.zones.length < 5) return null;
    const zones = raw.zones.slice(0, 6).map((z) => {
      if (!isPlainObject(z) || !/^[A-F]$/.test(String(z.id || ''))) return null;
      return {
        id: String(z.id),
        stageIndex: clampInt(z.stageIndex, -1, 9, -1),
        name: typeof z.name === 'string' ? z.name.replace(/[<>]/g, '').slice(0, 40) : '',
        x: clampFloat(z.x, 0.03, 0.97, null),
        y: clampFloat(z.y, 0.04, 0.96, null),
        radius: clampFloat(z.radius, 0.02, 0.12, null),
        factor: clampInt(z.factor, 1, 100, 1),
        number: z.number != null ? clampInt(z.number, 0, 200, null) : null,
        state: ['locked', 'active', 'cleared'].includes(z.state) ? z.state : 'locked',
      };
    });
    if (zones.some((z) => !z) || new Set(zones.map((z) => z.id)).size !== zones.length) return null;
    return {
      biomeId: typeof raw.biomeId === 'string' && raw.biomeId.trim() ? raw.biomeId.trim() : 'windmill_meadow',
      multiplier: clampInt(raw.multiplier, 1, 10, 1),
      questMode: sanitizeQuestMode(raw.questMode),
      stageIndex: clampInt(raw.stageIndex, 0, 9, 0),
      half: clampInt(raw.half, 1, 2, 1),
      phase,
      zones,
      heroX: clampFloat(raw.heroX, 0.03, 0.97, 0.44),
      heroY: clampFloat(raw.heroY, 0.04, 0.96, 0.72),
      heroHp: clampInt(raw.heroHp, 1, 9999, 120),
      chestOpened: !!raw.chestOpened,
      bossPhase: clampInt(raw.bossPhase, 0, 5, 0),
      shieldActive: !!raw.shieldActive,
      defeatedInStage: clampInt(raw.defeatedInStage, 0, 20, 0),
      aliveIndices: Array.isArray(raw.aliveIndices)
        ? Array.from(new Set(raw.aliveIndices.map((v) => clampInt(v, 0, 19, -1)).filter((v) => v >= 0))).sort((a, b) => a - b)
        : null,
      retries: clampInt(raw.retries, 0, 999, 0),
      stats: sanitizeSessionStats(raw.stats),
      factsMastered: Array.isArray(raw.factsMastered) ? raw.factsMastered.map((f) => String(f)).slice(0, 10) : [],
    };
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
      if (Array.isArray(raw.hero.unlockedTrails)) {
        base.hero.unlockedTrails = Array.from(
          new Set(raw.hero.unlockedTrails.map((x) => String(x || '').trim()).filter((x) => /^[a-z0-9_]{1,40}$/i.test(x)))
        ).slice(0, 24);
      }
      base.hero.equippedTrail =
        typeof raw.hero.equippedTrail === 'string' && base.hero.unlockedTrails.includes(raw.hero.equippedTrail)
          ? raw.hero.equippedTrail
          : null;
      if (Array.isArray(raw.hero.unlockedTitles)) {
        base.hero.unlockedTitles = Array.from(
          new Set(raw.hero.unlockedTitles.map((x) => String(x || '').trim()).filter((x) => /^[a-z0-9_]{1,40}$/i.test(x)))
        ).slice(0, 24);
      }
      base.hero.equippedTitle =
        typeof raw.hero.equippedTitle === 'string' && base.hero.unlockedTitles.includes(raw.hero.equippedTitle)
          ? raw.hero.equippedTitle
          : null;
    }

    if (isPlainObject(raw.math)) {
      base.math.mastery = sanitizeMastery(raw.math.mastery);
      base.math.factStats = sanitizeFactStats(raw.math.factStats);
      base.math.opFactStats = sanitizeOpFactStats(raw.math.opFactStats);
      base.math.totalAnswered = clampInt(raw.math.totalAnswered, 0, null, 0);
      base.math.addSubProgress = sanitizeAddSubProgress(raw.math.addSubProgress);
      if (isPlainObject(raw.math.sessions)) {
        base.math.sessions.activeSession = clampInt(raw.math.sessions.activeSession, 1, 10, 1);
        base.math.sessions.activeBiome =
          typeof raw.math.sessions.activeBiome === 'string' && raw.math.sessions.activeBiome.trim()
            ? raw.math.sessions.activeBiome.trim()
            : 'windmill_meadow';
        base.math.sessions.questMode = sanitizeQuestMode(raw.math.sessions.questMode);
        base.math.sessions.unlockedMax = clampInt(raw.math.sessions.unlockedMax, 1, 10, 1);
        base.math.sessions.unlockAll = !!raw.math.sessions.unlockAll;
        base.math.sessions.mixAddSub =
          typeof raw.math.sessions.mixAddSub === 'boolean' ? raw.math.sessions.mixAddSub : true;
        base.math.sessions.starsBySession = sanitizeStarsBySession(raw.math.sessions.starsBySession);
      }
    }

    if (isPlainObject(raw.collection)) {
      if (isPlainObject(raw.collection.monsters)) {
        const monsters = {};
        Object.keys(raw.collection.monsters).forEach((key) => {
          const m = raw.collection.monsters[key];
          if (!isPlainObject(m)) return;
          const defeated = clampInt(m.defeated, 0, null, 0);
          // Pre-v5 saves unlocked a card on first defeat; never take that away.
          const cardOwned = typeof m.cardOwned === 'boolean' ? m.cardOwned : defeated > 0;
          monsters[String(key)] = {
            defeated,
            masteredFacts: Array.isArray(m.masteredFacts)
              ? m.masteredFacts.map((f) => String(f)).slice(0, 60)
              : [],
            shiny: !!m.shiny,
            cardOwned,
            copies: clampInt(m.copies, 0, 9999, cardOwned ? 1 : 0),
          };
        });
        base.collection.monsters = monsters;
      }
      base.collection.cardPityMisses = clampInt(raw.collection.cardPityMisses, 0, 4, 0);
      base.collection.equippedCard =
        typeof raw.collection.equippedCard === 'string' && raw.collection.equippedCard.trim()
          ? raw.collection.equippedCard.trim().slice(0, 64)
          : null;
      if (Array.isArray(raw.collection.stickers)) {
        base.collection.stickers = Array.from(
          new Set(raw.collection.stickers.map((s) => String(s)).filter(Boolean))
        );
      }
      if (Array.isArray(raw.collection.pinnedStickers)) {
        const ownedSet = new Set(base.collection.stickers);
        base.collection.pinnedStickers = Array.from(
          new Set(raw.collection.pinnedStickers.map((s) => String(s)).filter((s) => s && ownedSet.has(s)))
        ).slice(0, 3);
      }
    }

    if (isPlainObject(raw.shop)) {
      if (Array.isArray(raw.shop.owned)) {
        base.shop.owned = Array.from(new Set(raw.shop.owned.map((id) => String(id)).filter(Boolean)));
      }
      if (isPlainObject(raw.shop.equipped)) {
        Object.keys(base.shop.equipped).forEach((slot) => {
          const v = raw.shop.equipped[slot];
          if (typeof v === 'string' && v) base.shop.equipped[slot] = v;
        });
      }
      if (isPlainObject(raw.shop.consumables)) {
        base.shop.consumables.fiftyFifty = clampInt(raw.shop.consumables.fiftyFifty, 0, 99, 0);
      }
      base.shop.petFriendship = sanitizePetFriendship(raw.shop.petFriendship);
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
      base.daily.starClaims = Array.isArray(raw.daily.starClaims)
        ? Array.from(new Set(raw.daily.starClaims.map(Number).filter((n) => [1, 3, 5].includes(n))))
        : [];
    }

    if (isPlainObject(raw.story) && Array.isArray(raw.story.claimed)) {
      base.story.claimed = Array.from(
        new Set(raw.story.claimed.map((id) => String(id).slice(0, 64)).filter(Boolean))
      ).slice(0, 24);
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

    if (isPlainObject(raw.profile)) {
      base.profile.avatar =
        typeof raw.profile.avatar === 'string' && raw.profile.avatar.trim()
          ? raw.profile.avatar.trim().slice(0, 8)
          : '⚔️';
      base.profile.heroClass = HERO_CLASSES.includes(raw.profile.heroClass)
        ? raw.profile.heroClass
        : 'knight';
      base.profile.tutorialDone = !!raw.profile.tutorialDone;
      base.profile.tutorialReplay = !!raw.profile.tutorialReplay;
      base.profile.tutorialStep = clampInt(raw.profile.tutorialStep, 0, 7, 0);
      base.profile.gearReminderItemId =
        typeof raw.profile.gearReminderItemId === 'string' && raw.profile.gearReminderItemId.trim()
          ? raw.profile.gearReminderItemId.trim().slice(0, 64)
          : null;
      if (isPlainObject(raw.profile.worldsCleared)) {
        const wc = {};
        Object.keys(raw.profile.worldsCleared).forEach((k) => {
          if (raw.profile.worldsCleared[k]) wc[k] = true;
        });
        base.profile.worldsCleared = wc;
      }
      base.profile.storyRiddlesEnabled =
        typeof raw.profile.storyRiddlesEnabled === 'boolean' ? raw.profile.storyRiddlesEnabled : true;
      if (isPlainObject(raw.profile.camp)) {
        base.profile.camp = {
          trophies: Array.isArray(raw.profile.camp.trophies)
            ? Array.from(new Set(raw.profile.camp.trophies.map((t) => String(t || '').trim()).filter((t) => /^[a-z0-9_]{1,48}$/i.test(t)))).slice(0, 48)
            : [],
          lastPetCuddleDay:
            typeof raw.profile.camp.lastPetCuddleDay === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.profile.camp.lastPetCuddleDay)
              ? raw.profile.camp.lastPetCuddleDay
              : null,
        };
      }
      if (isPlainObject(raw.profile.guidesSeen)) {
        const rawMapSkills = isPlainObject(raw.profile.guidesSeen.mapSkills) ? raw.profile.guidesSeen.mapSkills : {};
        const rawMapPopups = isPlainObject(raw.profile.guidesSeen.mapSkillPopups) ? raw.profile.guidesSeen.mapSkillPopups : {};
        const rawShopSteps = isPlainObject(raw.profile.guidesSeen.shopSteps) ? raw.profile.guidesSeen.shopSteps : null;
        const shopFallback = !!raw.profile.guidesSeen.shop;
        const normShopSteps = {
          weapon: rawShopSteps ? !!rawShopSteps.weapon : shopFallback,
          boots: rawShopSteps ? !!rawShopSteps.boots : shopFallback,
          treat: rawShopSteps ? !!rawShopSteps.treat : shopFallback,
          style: rawShopSteps ? !!rawShopSteps.style : shopFallback,
          sticker: rawShopSteps ? !!rawShopSteps.sticker : shopFallback,
          wand: rawShopSteps ? !!rawShopSteps.wand : shopFallback,
        };
        const allShopStepsDone = Object.values(normShopSteps).every(Boolean);
        const rawClassSkills = isPlainObject(raw.profile.guidesSeen.classSkills) ? raw.profile.guidesSeen.classSkills : null;
        const legacyClassSeen = !!raw.profile.guidesSeen.classSkill;
        const activeCls = base.profile.heroClass || 'knight';
        const normClassSkills = {};
        HERO_CLASSES.forEach((cid) => {
          normClassSkills[cid] = rawClassSkills ? !!rawClassSkills[cid] : (legacyClassSeen && cid === activeCls);
        });
        base.profile.guidesSeen = {
          battle: !!raw.profile.guidesSeen.battle,
          minimap: !!raw.profile.guidesSeen.minimap,
          album: !!raw.profile.guidesSeen.album,
          shop: !!(raw.profile.guidesSeen.shop || allShopStepsDone),
          shopSteps: normShopSteps,
          quest: !!raw.profile.guidesSeen.quest,
          classSkill: !!(normClassSkills[activeCls] || legacyClassSeen),
          classSkills: normClassSkills,
          heal: !!raw.profile.guidesSeen.heal,
          mapSkills: {
            frost_dash: !!rawMapSkills.frost_dash,
            star_whirlwind: !!rawMapSkills.star_whirlwind,
            prism_beam: !!rawMapSkills.prism_beam,
            dragon_meteor: !!rawMapSkills.dragon_meteor,
          },
          mapSkillPopups: {
            frost_dash: !!(rawMapPopups.frost_dash || rawMapSkills.frost_dash),
            star_whirlwind: !!(rawMapPopups.star_whirlwind || rawMapSkills.star_whirlwind),
            prism_beam: !!(rawMapPopups.prism_beam || rawMapSkills.prism_beam),
            dragon_meteor: !!(rawMapPopups.dragon_meteor || rawMapSkills.dragon_meteor),
          },
        };
      }
    }

    if (isPlainObject(raw.spelling)) {
      base.spelling = sanitizeSpelling(raw.spelling);
    }

    base.resume = sanitizeResume(raw.resume);
    return base;
  }

  // Forward schema migrations (v0 legacy -> v1 -> v2 equipment -> v3 profile -> v4 resume -> v5 guidance/rewards -> v6 kid quests)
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
    1: function migrateV1ToV2(raw) {
      const next = JSON.parse(JSON.stringify(raw));
      if (!isPlainObject(next.shop)) next.shop = {};
      if (!isPlainObject(next.shop.equipped)) next.shop.equipped = {};
      ['shield', 'boots', 'armour'].forEach((slot) => {
        if (typeof next.shop.equipped[slot] !== 'string' || !next.shop.equipped[slot]) {
          next.shop.equipped[slot] = 'default';
        }
      });
      next.schemaVersion = 2;
      return next;
    },
    2: function migrateV2ToV3(raw) {
      const next = JSON.parse(JSON.stringify(raw));
      const hasProgress =
        (isPlainObject(next.hero) && ((Number(next.hero.coins) || 0) > 0 || (Number(next.hero.level) || 1) > 1)) ||
        (isPlainObject(next.math) && isPlainObject(next.math.sessions) && (Number(next.math.sessions.unlockedMax) || 1) > 1);
      next.profile = {
        avatar: '⚔️',
        tutorialDone: !!hasProgress,
        tutorialStep: hasProgress ? 7 : 0,
      };
      next.schemaVersion = 3;
      return next;
    },
    3: function migrateV3ToV4(raw) {
      const next = JSON.parse(JSON.stringify(raw));
      if (!Object.prototype.hasOwnProperty.call(next, 'resume')) next.resume = null;
      next.schemaVersion = 4;
      return next;
    },
    4: function migrateV4ToV5(raw) {
      const next = JSON.parse(JSON.stringify(raw));
      if (!isPlainObject(next.profile)) next.profile = {};
      if (next.profile.tutorialDone) next.profile.tutorialStep = 7;
      if (!Object.prototype.hasOwnProperty.call(next.profile, 'gearReminderItemId')) {
        next.profile.gearReminderItemId = null;
      }
      if (!isPlainObject(next.collection)) next.collection = {};
      if (!isPlainObject(next.collection.monsters)) next.collection.monsters = {};
      Object.keys(next.collection.monsters).forEach((key) => {
        const entry = next.collection.monsters[key];
        if (!isPlainObject(entry)) return;
        const owned = (Number(entry.defeated) || 0) > 0;
        if (typeof entry.cardOwned !== 'boolean') entry.cardOwned = owned;
        if (!Number.isFinite(Number(entry.copies))) entry.copies = entry.cardOwned ? 1 : 0;
      });
      if (!Number.isFinite(Number(next.collection.cardPityMisses))) {
        next.collection.cardPityMisses = 0;
      }
      next.schemaVersion = 5;
      return next;
    },
    5: function migrateV5ToV6(raw) {
      const next = JSON.parse(JSON.stringify(raw));
      if (!isPlainObject(next.daily)) next.daily = {};
      if (!Array.isArray(next.daily.starClaims)) next.daily.starClaims = [];
      if (!isPlainObject(next.story)) next.story = {};
      if (!Array.isArray(next.story.claimed)) next.story.claimed = [];
      next.schemaVersion = 6;
      return next;
    },
    6: function migrateV6ToV7(raw) {
      const next = JSON.parse(JSON.stringify(raw));
      if (!isPlainObject(next.collection)) next.collection = {};
      if (!Object.prototype.hasOwnProperty.call(next.collection, 'equippedCard')) {
        next.collection.equippedCard = null;
      }
      if (!isPlainObject(next.profile)) next.profile = {};
      if (!HERO_CLASSES.includes(next.profile.heroClass)) {
        next.profile.heroClass = 'knight';
      }
      if (!isPlainObject(next.shop)) next.shop = {};
      if (!isPlainObject(next.shop.petFriendship)) {
        next.shop.petFriendship = {};
      }
      if (!isPlainObject(next.math)) next.math = {};
      if (!isPlainObject(next.math.addSubProgress)) {
        next.math.addSubProgress = {};
      }
      next.schemaVersion = 7;
      return next;
    },
    7: function migrateV7ToV8(raw) {
      const next = JSON.parse(JSON.stringify(raw));
      if (!isPlainObject(next.math)) next.math = {};
      if (!isPlainObject(next.math.sessions)) next.math.sessions = {};
      if (typeof next.math.sessions.mixAddSub !== 'boolean') {
        next.math.sessions.mixAddSub = true;
      }
      next.schemaVersion = 8;
      return next;
    },
    8: function migrateV8ToV9(raw) {
      const next = JSON.parse(JSON.stringify(raw));
      if (!isPlainObject(next.spelling)) next.spelling = {};
      if (!SUBJECT_MODES.includes(next.spelling.subjectMode)) {
        next.spelling.subjectMode = 'mix';
      }
      if (
        next.spelling.levelOverride !== null &&
        !(Number.isInteger(Number(next.spelling.levelOverride)) && Number(next.spelling.levelOverride) >= 1 && Number(next.spelling.levelOverride) <= 10)
      ) {
        next.spelling.levelOverride = null;
      }
      if (!isPlainObject(next.spelling.wordStats)) next.spelling.wordStats = {};
      if (!Number.isFinite(Number(next.spelling.totalAnswered))) next.spelling.totalAnswered = 0;
      next.schemaVersion = 9;
      return next;
    },
    9: function migrateV9ToV10(raw) {
      const next = JSON.parse(JSON.stringify(raw));
      if (!isPlainObject(next.profile)) next.profile = {};
      if (!isPlainObject(next.profile.guidesSeen)) {
        const hasProgress =
          !!next.profile.tutorialDone ||
          (isPlainObject(next.hero) && ((Number(next.hero.coins) || 0) > 0 || (Number(next.hero.level) || 1) > 1)) ||
          (isPlainObject(next.math) && isPlainObject(next.math.sessions) && (Number(next.math.sessions.unlockedMax) || 1) > 1);
        next.profile.guidesSeen = {
          battle: hasProgress,
          album: hasProgress,
          shop: hasProgress,
          quest: hasProgress,
        };
      }
      next.schemaVersion = 10;
      return next;
    },
    10: function migrateV10ToV11(raw) {
      const next = JSON.parse(JSON.stringify(raw));
      if (!isPlainObject(next.profile)) next.profile = {};
      const unlockedMax =
        isPlainObject(next.math) && isPlainObject(next.math.sessions)
          ? Number(next.math.sessions.unlockedMax) || 1
          : 1;
      const hasProgress =
        !!next.profile.tutorialDone ||
        (isPlainObject(next.profile.guidesSeen) && !!next.profile.guidesSeen.battle) ||
        (isPlainObject(next.hero) && ((Number(next.hero.coins) || 0) > 0 || (Number(next.hero.level) || 1) > 1)) ||
        unlockedMax > 1;
      const prevSeen = isPlainObject(next.profile.guidesSeen) ? next.profile.guidesSeen : {};
      const prevSkillsSeen = Array.isArray(next.profile.skillsSeen) ? next.profile.skillsSeen : [];
      const prevMapSkills = isPlainObject(prevSeen.mapSkills) ? prevSeen.mapSkills : {};
      next.profile.guidesSeen = {
        battle: !!prevSeen.battle,
        album: !!prevSeen.album,
        shop: !!prevSeen.shop,
        quest: !!prevSeen.quest,
        classSkill: typeof prevSeen.classSkill === 'boolean' ? prevSeen.classSkill : hasProgress,
        heal: typeof prevSeen.heal === 'boolean' ? prevSeen.heal : hasProgress,
        mapSkills: {
          frost_dash: typeof prevMapSkills.frost_dash === 'boolean' ? prevMapSkills.frost_dash : (unlockedMax >= 2 || prevSkillsSeen.includes('frost_dash')),
          star_whirlwind: typeof prevMapSkills.star_whirlwind === 'boolean' ? prevMapSkills.star_whirlwind : (unlockedMax >= 3 || prevSkillsSeen.includes('star_whirlwind')),
          prism_beam: typeof prevMapSkills.prism_beam === 'boolean' ? prevMapSkills.prism_beam : (unlockedMax >= 4 || prevSkillsSeen.includes('prism_beam')),
          dragon_meteor: typeof prevMapSkills.dragon_meteor === 'boolean' ? prevMapSkills.dragon_meteor : (unlockedMax >= 5 || prevSkillsSeen.includes('dragon_meteor')),
        },
      };
      next.schemaVersion = 11;
      return next;
    },
    11: function migrateV11ToV12(raw) {
      const next = JSON.parse(JSON.stringify(raw));
      if (!isPlainObject(next.profile)) next.profile = {};
      const prevSeen = isPlainObject(next.profile.guidesSeen) ? next.profile.guidesSeen : {};
      const prevShopDone = !!prevSeen.shop;
      const prevSteps = isPlainObject(prevSeen.shopSteps) ? prevSeen.shopSteps : null;
      next.profile.guidesSeen = Object.assign({}, prevSeen, {
        shop: prevShopDone,
        shopSteps: {
          weapon: prevSteps ? !!prevSteps.weapon : prevShopDone,
          boots: prevSteps ? !!prevSteps.boots : prevShopDone,
          treat: prevSteps ? !!prevSteps.treat : prevShopDone,
          style: prevSteps ? !!prevSteps.style : prevShopDone,
          sticker: prevSteps ? !!prevSteps.sticker : prevShopDone,
          wand: prevSteps ? !!prevSteps.wand : prevShopDone,
        },
      });
      next.schemaVersion = 12;
      return next;
    },
    12: function migrateV12ToV13(raw) {
      const next = JSON.parse(JSON.stringify(raw));
      if (!isPlainObject(next.profile)) next.profile = {};
      const prevSeen = isPlainObject(next.profile.guidesSeen) ? next.profile.guidesSeen : {};
      const hasProg =
        !!next.profile.tutorialDone ||
        !!prevSeen.battle ||
        (isPlainObject(next.hero) && ((Number(next.hero.coins) || 0) > 0 || (Number(next.hero.level) || 1) > 1)) ||
        (isPlainObject(next.math) && isPlainObject(next.math.sessions) && (Number(next.math.sessions.unlockedMax) || 1) > 1);
      next.profile.guidesSeen = Object.assign({}, prevSeen, {
        minimap: typeof prevSeen.minimap === 'boolean' ? prevSeen.minimap : hasProg,
      });
      next.schemaVersion = 13;
      return next;
    },
    13: function migrateV13ToV14(raw) {
      const next = JSON.parse(JSON.stringify(raw));
      if (!isPlainObject(next.profile)) next.profile = {};
      if (!isPlainObject(next.profile.worldsCleared)) {
        next.profile.worldsCleared = {};
      }
      next.schemaVersion = 14;
      return next;
    },
    14: function migrateV14ToV15(raw) {
      const next = JSON.parse(JSON.stringify(raw));
      if (!isPlainObject(next.profile)) next.profile = {};
      const prevSeen = isPlainObject(next.profile.guidesSeen) ? next.profile.guidesSeen : {};
      const prevClassSkills = isPlainObject(prevSeen.classSkills) ? prevSeen.classSkills : null;
      const curClass = HERO_CLASSES.includes(next.profile.heroClass) ? next.profile.heroClass : 'knight';
      const legacyClassSeen = !!prevSeen.classSkill;
      const nextClassSkills = {};
      HERO_CLASSES.forEach((cid) => {
        nextClassSkills[cid] = prevClassSkills ? !!prevClassSkills[cid] : (legacyClassSeen && cid === curClass);
      });
      next.profile.guidesSeen = Object.assign({}, prevSeen, {
        classSkill: !!(nextClassSkills[curClass] || legacyClassSeen),
        classSkills: nextClassSkills,
      });
      next.schemaVersion = 15;
      return next;
    },
    15: function migrateV15ToV16(raw) {
      const next = JSON.parse(JSON.stringify(raw));
      if (!isPlainObject(next.hero)) next.hero = {};
      if (!Array.isArray(next.hero.unlockedTrails)) next.hero.unlockedTrails = [];
      if (typeof next.hero.equippedTrail !== 'string') next.hero.equippedTrail = null;
      if (!Array.isArray(next.hero.unlockedTitles)) next.hero.unlockedTitles = [];
      if (typeof next.hero.equippedTitle !== 'string') next.hero.equippedTitle = null;
      if (!isPlainObject(next.math)) next.math = {};
      if (!isPlainObject(next.math.opFactStats)) next.math.opFactStats = {};
      if (!isPlainObject(next.profile)) next.profile = {};
      if (typeof next.profile.storyRiddlesEnabled !== 'boolean') next.profile.storyRiddlesEnabled = true;
      if (!isPlainObject(next.profile.camp)) {
        next.profile.camp = { trophies: [], lastPetCuddleDay: null };
      } else {
        if (!Array.isArray(next.profile.camp.trophies)) next.profile.camp.trophies = [];
        if (typeof next.profile.camp.lastPetCuddleDay !== 'string') next.profile.camp.lastPetCuddleDay = null;
      }
      next.schemaVersion = 16;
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
    return safeSetItem(getStorageKeyForProfile(activeProfileId), JSON.stringify(cachedSave));
  }

  function loadSave() {
    writeLocked = false;
    activeProfileId = loadActiveProfileId();
    const key = getStorageKeyForProfile(activeProfileId);
    const rawStr = safeGetItem(key);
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

    if (activeProfileId === 1) {
      const migrated = tryMigrateFromLegacyKeys();
      if (migrated) {
        cachedSave = migrated;
        saveNow();
        return cachedSave;
      }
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
        opFactStats: isPlainObject(patch.opFactStats) ? patch.opFactStats : save.math.opFactStats || {},
        totalAnswered:
          patch.totalAnswered != null ? patch.totalAnswered : save.math.totalAnswered || 0,
        addSubProgress: isPlainObject(patch.addSubProgress)
          ? patch.addSubProgress
          : save.math.addSubProgress || {},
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
    if (!['collection', 'shop', 'daily', 'parent', 'profile', 'resume', 'story', 'spelling'].includes(sectionKey)) {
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
    const safeCopy = JSON.parse(JSON.stringify(save));
    if (safeCopy && isPlainObject(safeCopy.parent)) {
      safeCopy.parent.pin = null;
      safeCopy.parent.pinConfigured = false;
    }
    return JSON.stringify(safeCopy, null, 2);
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
    const prevParent = cachedSave && isPlainObject(cachedSave.parent) ? cachedSave.parent : null;
    if (
      prevParent &&
      prevParent.pinConfigured &&
      prevParent.pin &&
      check.save &&
      isPlainObject(check.save.parent) &&
      !check.save.parent.pinConfigured
    ) {
      check.save.parent.pin = prevParent.pin;
      check.save.parent.pinConfigured = true;
    }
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

  function getActiveProfileId() {
    return activeProfileId;
  }

  function hasResumeProgress(resume) {
    if (!isPlainObject(resume)) return false;
    const st = isPlainObject(resume.stats) ? resume.stats : null;
    return !!(
      (Number(resume.stageIndex) || 0) > 0 ||
      resume.phase === 'clue' ||
      !!resume.chestOpened ||
      (Number(resume.defeatedInStage) || 0) > 0 ||
      (Number(resume.bossPhase) || 0) > 0 ||
      (Array.isArray(resume.factsMastered) && resume.factsMastered.length > 0) ||
      (st && ((Number(st.monstersDefeated) || 0) > 0 || (Number(st.correctAnswers) || 0) > 0 || (Number(st.coinsEarned) || 0) > 0))
    );
  }

  function hasProgress(save) {
    const s = isPlainObject(save) ? save : getSave();
    const hero = isPlainObject(s.hero) ? s.hero : {};
    const math = isPlainObject(s.math) ? s.math : {};
    const sessions = isPlainObject(math.sessions) ? math.sessions : {};
    const stars = isPlainObject(sessions.starsBySession)
      ? Object.values(sessions.starsBySession).reduce((sum, v) => sum + (Number(v) || 0), 0)
      : 0;
    const monsters = isPlainObject(s.collection) && isPlainObject(s.collection.monsters)
      ? Object.keys(s.collection.monsters).length : 0;
    const ownedItems = isPlainObject(s.shop) && Array.isArray(s.shop.owned) ? s.shop.owned.length : 0;
    const storyClaimed = isPlainObject(s.story) && Array.isArray(s.story.claimed) ? s.story.claimed.length : 0;
    const dailyProg = isPlainObject(s.daily) ? (Number(s.daily.questProgress) || 0) : 0;
    return !!(
      (Number(hero.level) || 1) > 1 || (Number(hero.xp) || 0) > 0 ||
      (Number(hero.coins) || 0) > 0 || (Number(hero.starCards) || 0) > 0 ||
      (Number(math.totalAnswered) || 0) > 0 || stars > 0 ||
      (isPlainObject(s.spelling) && (Number(s.spelling.totalAnswered) || 0) > 0) ||
      (Number(sessions.unlockedMax) || 1) > 1 || monsters > 0 ||
      ownedItems > 0 || storyClaimed > 0 || dailyProg > 0 ||
      hasResumeProgress(s.resume) ||
      (isPlainObject(s.parent) && (Number(s.parent.sessionsCompleted) || 0) > 0)
    );
  }

  function listProfiles() {
    return PROFILE_IDS.map((pid) => {
      let data = null;
      if (pid === activeProfileId && cachedSave) {
        data = cachedSave;
      } else {
        const rawStr = safeGetItem(getStorageKeyForProfile(pid));
        if (rawStr) {
          try {
            const parsed = JSON.parse(rawStr);
            if (isPlainObject(parsed)) data = migrateSave(parsed);
          } catch (_) {}
        }
      }
      const starsMap = (data && data.math && data.math.sessions && data.math.sessions.starsBySession) || {};
      const addStars = Object.values((data && data.math && data.math.addSubProgress && data.math.addSubProgress.add && data.math.addSubProgress.add.starsBySession) || {}).reduce((s, v) => s + (Number(v) || 0), 0);
      const subStars = Object.values((data && data.math && data.math.addSubProgress && data.math.addSubProgress.sub && data.math.addSubProgress.sub.starsBySession) || {}).reduce((s, v) => s + (Number(v) || 0), 0);
      const totalStars = Object.values(starsMap).reduce((s, v) => s + (Number(v) || 0), 0) + addStars + subStars;
      const monMap = (data && data.collection && data.collection.monsters) || {};
      const cardsOwned = Object.keys(monMap).filter((k) => {
        const m = monMap[k];
        return m && (typeof m.cardOwned === 'boolean' ? m.cardOwned : (Number(m.defeated) || 0) > 0);
      }).length;
      const prog = data ? hasProgress(data) : false;
      const savedName = data && data.hero && typeof data.hero.name === 'string' ? data.hero.name.trim() : '';
      const displayName = savedName && (pid === 1 || prog || savedName !== 'Star Knight')
        ? savedName
        : (pid === 1 ? 'Star Knight' : `Player ${pid}`);
      return {
        id: pid,
        exists: !!data,
        active: pid === activeProfileId,
        name: displayName,
        avatar: (data && data.profile && data.profile.avatar) || '⚔️',
        heroClass: (data && data.profile && data.profile.heroClass) || 'knight',
        level: (data && data.hero && data.hero.level) || 1,
        coins: (data && data.hero && data.hero.coins) || 0,
        starCards: (data && data.hero && data.hero.starCards) || 0,
        totalStars,
        cardsOwned,
        equippedTitle: (data && data.hero && data.hero.equippedTitle) || null,
        equippedPet: (data && data.shop && data.shop.equipped && data.shop.equipped.pet) || 'pet_dragon',
        pinnedStickers: Array.isArray(data && data.collection && data.collection.pinnedStickers)
          ? data.collection.pinnedStickers.slice(0, 3)
          : [],
        hasProgress: prog,
        activeSession: (data && data.math && data.math.sessions && data.math.sessions.activeSession) || 1,
        activeBiome: (data && data.math && data.math.sessions && data.math.sessions.activeBiome) || 'windmill_meadow',
        questMode: (data && data.math && data.math.sessions && data.math.sessions.questMode) || 'multiply',
      };
    });
  }

  function switchProfile(profileId) {
    const pid = PROFILE_IDS.includes(Number(profileId)) ? Number(profileId) : 1;
    if (pid === activeProfileId) return { ok: true, id: pid, save: getSave() };
    saveNow();
    activeProfileId = pid;
    safeSetItem(ACTIVE_PROFILE_KEY, String(pid));
    loadSave();
    saveNow();
    notify('profile');
    return { ok: true, id: pid, save: cachedSave };
  }

  function isWorldCleared(biomeId) {
    if (!biomeId) return false;
    const save = getSave();
    return !!(save && save.profile && save.profile.worldsCleared && save.profile.worldsCleared[biomeId]);
  }

  function markWorldCleared(biomeId) {
    if (!biomeId) return false;
    const save = getSave();
    if (!save.profile) save.profile = {};
    if (!isPlainObject(save.profile.worldsCleared)) save.profile.worldsCleared = {};
    const wasCleared = !!save.profile.worldsCleared[biomeId];
    if (!wasCleared) {
      save.profile.worldsCleared[biomeId] = true;
      saveNow();
      notify('world_clear');
    }
    return !wasCleared;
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
    PROFILE_IDS,
    createDefaultSave,
    migrateSave,
    loadSave,
    getSave,
    saveNow,
    updateHero,
    updateMath,
    updateSection,
    isWorldCleared,
    markWorldCleared,
    getActiveProfileId,
    hasProgress,
    listProfiles,
    switchProfile,
    exportSaveString,
    validateAndMigrateImport,
    importSaveString,
    resetSave,
    subscribe,
  };
})();
