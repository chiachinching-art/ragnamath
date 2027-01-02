/* ============================================================================
   js/mathEngine.js — Session-by-Session Multiplier Engine (×1..×10),
   3-Star Mastery & Session Progress Persistence, Smart Distractors & Visual Hints
   ============================================================================ */
window.StarlightMath = (function () {
  'use strict';

  const MASTERY_STORAGE_KEY = 'starlight_math_mastery_v1';
  const SESSION_STORAGE_KEY = 'starlight_session_progress_v2';

  function getStorage() {
    return typeof window !== 'undefined' && window.StarlightStorage ? window.StarlightStorage : null;
  }

  const SESSIONS = [
    { multiplier: 1, ruleId: 'x1', icon: '🪞', title: '×1 Mirror Quest', subtitle: 'Master the ×1 Mirror trick!', tintColor: 'rgba(255, 250, 220, 0.04)' },
    { multiplier: 2, ruleId: 'x2', icon: '🍎', title: '×2 Doubles Quest', subtitle: 'Double every number!', tintColor: 'rgba(255, 214, 228, 0.05)' },
    { multiplier: 3, ruleId: 'x3', icon: '⭐', title: '×3 Triples Quest', subtitle: 'Add 3 star groups in order!', tintColor: 'rgba(255, 240, 170, 0.05)' },
    { multiplier: 4, ruleId: 'x4', icon: '⚡', title: '×4 Double-Double', subtitle: 'Double twice to find each signpost!', tintColor: 'rgba(170, 245, 195, 0.05)' },
    { multiplier: 5, ruleId: 'x5', icon: '🖐️', title: '×5 High-Five Quest', subtitle: 'Count in 5s to unlock every clearing!', tintColor: 'rgba(255, 210, 130, 0.06)' },
    { multiplier: 6, ruleId: 'x6', icon: '🧩', title: '×6 Five + One', subtitle: 'Use ×5 plus 1 more group!', tintColor: 'rgba(255, 170, 115, 0.07)' },
    { multiplier: 7, ruleId: 'x7', icon: '🌈', title: '×7 Five + Two', subtitle: 'Split 7 into easy ×5 and ×2!', tintColor: 'rgba(204, 178, 255, 0.07)' },
    { multiplier: 8, ruleId: 'x8', icon: '🐙', title: '×8 Double ×4', subtitle: 'Double ×4 to master ×8!', tintColor: 'rgba(105, 155, 240, 0.08)' },
    { multiplier: 9, ruleId: 'x9', icon: '🧙', title: '×9 Ten Minus One', subtitle: 'Use ×10 minus 1 group!', tintColor: 'rgba(98, 108, 215, 0.08)' },
    { multiplier: 10, ruleId: 'x10', icon: '🚀', title: '×10 Zero Boost', subtitle: 'Snap a golden zero onto every number!', tintColor: 'rgba(255, 226, 122, 0.07)' },
  ];

  const SPELL_RULES = [
    // Quick Facts Tab
    { id: 'x0', tab: 'quick', icon: '💨', title: '×0 Vanish', trick: 'Always 0!', example: '7 × 0 = 0', factor: 0 },
    { id: 'x1', tab: 'quick', icon: '🪞', title: '×1 Mirror', trick: 'Same number!', example: '8 × 1 = 8', factor: 1 },
    { id: 'x2', tab: 'quick', icon: '🍎', title: '×2 Twin Slash', trick: 'Double it!', example: '6 × 2 = 6 + 6 = 12', factor: 2 },
    { id: 'x3', tab: 'quick', icon: '⭐', title: '×3 Triple Star', trick: 'Add 3 times!', example: '4 × 3 = 4 + 4 + 4 = 12', factor: 3 },
    { id: 'x5', tab: 'quick', icon: '🖐️', title: '×5 High-Five', trick: 'Count in 5s!', example: '4 × 5 = 5, 10, 15, 20', factor: 5 },
    { id: 'x10', tab: 'quick', icon: '🚀', title: '×10 Zero Boost', trick: 'Add a zero!', example: '7 × 10 = 70', factor: 10 },
    // Master Tables Tab
    { id: 'x4', tab: 'master', icon: '⚡', title: '×4 Double-Double', trick: 'Double it twice!', example: '6 × 4: 6 → 12 → 24', factor: 4 },
    { id: 'x6', tab: 'master', icon: '🧩', title: '×6 Five + One', trick: 'Do ×5, then +1 group!', example: '6 × 4 = (5×4) + 4 = 24', factor: 6 },
    { id: 'x7', tab: 'master', icon: '🌈', title: '×7 Five + Two', trick: 'Do ×5, then +×2!', example: '7 × 4 = (5×4) + (2×4) = 28', factor: 7 },
    { id: 'x8', tab: 'master', icon: '🐙', title: '×8 Double ×4', trick: 'Double, double, double!', example: '8 × 3: 3 → 6 → 12 → 24', factor: 8 },
    { id: 'x9', tab: 'master', icon: '🧙', title: '×9 Ten Minus One', trick: 'Do ×10, take away 1 group!', example: '9 × 6 = 60 − 6 = 54', factor: 9 },
    { id: 'addsub', tab: 'master', icon: '➕', title: '+ / − Meadow Mix', trick: 'Make 10 or jump on the line!', example: '8 + 7 = 8 + 2 + 5 = 15', factor: null },
  ];

  const ADDSUB_LEVELS = [
    { level: 1, maxSum: 10, icon: '🌱', title: 'Within 10', subtitle: 'Cozy counting up to 10!' },
    { level: 2, maxSum: 12, icon: '🌼', title: 'Within 12', subtitle: 'Gentle sums up to 12!' },
    { level: 3, maxSum: 15, icon: '🍎', title: 'Within 15', subtitle: 'Build 10 and count on to 15!' },
    { level: 4, maxSum: 20, icon: '⭐', title: 'Within 20', subtitle: 'Double ten-frame adventures!' },
    { level: 5, maxSum: 30, icon: '🎈', title: 'Within 30', subtitle: 'Jump by tens up to 30!' },
    { level: 6, maxSum: 40, icon: '🌈', title: 'Within 40', subtitle: 'Tens and ones up to 40!' },
    { level: 7, maxSum: 50, icon: '🦊', title: 'Within 50', subtitle: 'Halfway to 100!' },
    { level: 8, maxSum: 70, icon: '🦉', title: 'Within 70', subtitle: 'Big number-line hops up to 70!' },
    { level: 9, maxSum: 90, icon: '🐉', title: 'Within 90', subtitle: 'Almost 100 — super jumps!' },
    { level: 10, maxSum: 100, icon: '👑', title: 'Within 100', subtitle: 'Grand Master within 100!' },
  ];

  const VALID_QUEST_MODES = ['multiply', 'divide', 'add', 'sub'];
  const BIOME_MIX_ADDSUB_LEVELS = { 1: 4, 2: 5, 3: 7, 4: 8, 5: 10 };

  const LEITNER_INTERVALS = [1, 2, 4, 8, 16];

  let mastery = {};
  let factStats = {};
  let opFactStats = {};
  let totalAnswered = 0;
  let lastServedFactKey = null;
  let addSubProgress = {
    add: { unlockedMax: 1, starsBySession: {} },
    sub: { unlockedMax: 1, starsBySession: {} },
  };
  let sessionProgress = {
    activeSession: 1,
    activeBiome: 'windmill_meadow',
    questMode: 'multiply',
    unlockedMax: 1,
    unlockAll: false,
    mixAddSub: true,
    starsBySession: {},
  };
  let recentPromptKeys = [];

  function canonicalFactKey(a, b) {
    const x = Math.round(Number(a));
    const y = Math.round(Number(b));
    if (!Number.isFinite(x) || !Number.isFinite(y) || x < 1 || y < 1 || x > 10 || y > 10) return null;
    return `${Math.min(x, y)}x${Math.max(x, y)}`;
  }

  function loadState() {
    const store = getStorage();
    if (store) {
      const savedMath = store.getSave().math || {};
      mastery = {};
      if (savedMath.mastery && typeof savedMath.mastery === 'object') {
        Object.keys(savedMath.mastery).forEach((k) => {
          mastery[k] = Object.assign({}, savedMath.mastery[k]);
        });
      }
      factStats = {};
      if (savedMath.factStats && typeof savedMath.factStats === 'object') {
        Object.keys(savedMath.factStats).forEach((k) => {
          factStats[k] = Object.assign({}, savedMath.factStats[k]);
        });
      }
      opFactStats = {};
      if (savedMath.opFactStats && typeof savedMath.opFactStats === 'object') {
        Object.keys(savedMath.opFactStats).forEach((k) => {
          opFactStats[k] = Object.assign({}, savedMath.opFactStats[k]);
        });
      }
      totalAnswered = Number(savedMath.totalAnswered) || 0;
      const savedAddSub = savedMath.addSubProgress || {};
      addSubProgress = {
        add: {
          unlockedMax: clampSession((savedAddSub.add && savedAddSub.add.unlockedMax) || 1),
          starsBySession: Object.assign({}, (savedAddSub.add && savedAddSub.add.starsBySession) || {}),
        },
        sub: {
          unlockedMax: clampSession((savedAddSub.sub && savedAddSub.sub.unlockedMax) || 1),
          starsBySession: Object.assign({}, (savedAddSub.sub && savedAddSub.sub.starsBySession) || {}),
        },
      };
      const s = savedMath.sessions || {};
      sessionProgress = {
        activeSession: clampSession(s.activeSession || 1),
        activeBiome: typeof s.activeBiome === 'string' && s.activeBiome ? s.activeBiome : 'windmill_meadow',
        questMode: VALID_QUEST_MODES.includes(s.questMode) ? s.questMode : 'multiply',
        unlockedMax: clampSession(s.unlockedMax || 1),
        unlockAll: !!s.unlockAll,
        mixAddSub: typeof s.mixAddSub === 'boolean' ? s.mixAddSub : true,
        starsBySession: Object.assign({}, s.starsBySession || {}),
      };
    } else {
      try {
        const rawMastery = localStorage.getItem(MASTERY_STORAGE_KEY);
        mastery = rawMastery ? JSON.parse(rawMastery) : {};
      } catch (_) {
        mastery = {};
      }
      factStats = {};
      opFactStats = {};
      totalAnswered = 0;
      addSubProgress = {
        add: { unlockedMax: 1, starsBySession: {} },
        sub: { unlockedMax: 1, starsBySession: {} },
      };
      sessionProgress = {
        activeSession: 1,
        activeBiome: 'windmill_meadow',
        questMode: 'multiply',
        unlockedMax: 1,
        unlockAll: false,
        mixAddSub: true,
        starsBySession: {},
      };
      try {
        const rawSess = localStorage.getItem(SESSION_STORAGE_KEY);
        if (rawSess) {
          const parsed = JSON.parse(rawSess);
          sessionProgress.activeSession = clampSession(parsed.activeSession || 1);
          sessionProgress.unlockedMax = clampSession(parsed.unlockedMax || 1);
          sessionProgress.unlockAll = !!parsed.unlockAll;
          sessionProgress.starsBySession = parsed.starsBySession || {};
        }
      } catch (_) {}
    }

    SPELL_RULES.forEach((r) => {
      if (!mastery[r.id]) mastery[r.id] = { correct: 0, misses: 0, stars: 0 };
    });
  }

  function reloadFromStorage() {
    recentPromptKeys = [];
    lastServedFactKey = null;
    loadState();
  }

  function saveState() {
    const store = getStorage();
    if (store) {
      store.updateMath({ mastery, factStats, opFactStats, totalAnswered, addSubProgress, sessions: sessionProgress });
      return;
    }
    try {
      localStorage.setItem(MASTERY_STORAGE_KEY, JSON.stringify(mastery));
      localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(sessionProgress));
    } catch (_) {}
  }

  function clampSession(m) {
    const n = Number(m);
    if (!Number.isFinite(n)) return 1;
    return Math.max(1, Math.min(10, Math.round(n)));
  }

  loadState();
  if (getStorage()) {
    getStorage().subscribe(() => reloadFromStorage());
  }

  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = a[i];
      a[i] = a[j];
      a[j] = tmp;
    }
    return a;
  }

  function computeStars(correct) {
    if (correct >= 12) return 3;
    if (correct >= 6) return 2;
    if (correct >= 2) return 1;
    return 0;
  }

  function recordResult(ruleId, wasCorrect, usedHint, problem) {
    if (!mastery[ruleId]) mastery[ruleId] = { correct: 0, misses: 0, stars: 0, attempts: 0, answeredCorrect: 0 };
    const m = mastery[ruleId];
    m.attempts = (m.attempts || 0) + 1;
    if (wasCorrect) {
      m.correct += usedHint ? 1 : 2;
      m.answeredCorrect = (m.answeredCorrect || 0) + 1;
      m.stars = computeStars(m.correct);
    } else {
      m.misses += 1;
    }

    // Track real mode-level attempts separately for ÷, +, − so Parent Report never shows 100% on 0 attempts
    const modeBucket =
      problem && (problem.op === '÷' || problem.questMode === 'divide')
        ? 'divide'
        : problem && (problem.op === '+' || problem.questMode === 'add')
        ? 'add'
        : problem && (problem.op === '−' || problem.op === '-' || problem.questMode === 'sub')
        ? 'sub'
        : null;
    if (modeBucket) {
      if (!mastery[modeBucket]) mastery[modeBucket] = { correct: 0, misses: 0, stars: 0, attempts: 0, answeredCorrect: 0 };
      const bm = mastery[modeBucket];
      bm.attempts = (bm.attempts || 0) + 1;
      if (wasCorrect) {
        bm.correct += usedHint ? 1 : 2;
        bm.answeredCorrect = (bm.answeredCorrect || 0) + 1;
      } else {
        bm.misses += 1;
      }
    }

    if (problem && problem.op === '×') {
      const fKey = canonicalFactKey(problem.a, problem.b);
      if (fKey) {
        totalAnswered += 1;
        const lo = Math.min(problem.a, problem.b);
        const hi = Math.max(problem.a, problem.b);
        const f = factStats[fKey] || { a: lo, b: hi, correct: 0, misses: 0, streak: 0, box: 0, dueAfter: 0 };
        if (wasCorrect) {
          f.correct += 1;
          if (!usedHint) {
            f.streak += 1;
            f.box = Math.min(4, f.box + 1);
          } else {
            f.box = Math.min(2, Math.max(1, f.box));
          }
          f.dueAfter = totalAnswered + LEITNER_INTERVALS[f.box];
        } else {
          f.misses += 1;
          f.streak = 0;
          f.box = 0;
          f.dueAfter = totalAnswered + 1;
        }
        factStats[fKey] = f;
      }
    } else if (problem && modeBucket && Number.isFinite(Number(problem.a)) && Number.isFinite(Number(problem.b))) {
      const pa = Math.max(0, Math.round(Number(problem.a)));
      const pb = Math.max(0, Math.round(Number(problem.b)));
      const opKey = `${modeBucket}:${pa}:${pb}`;
      totalAnswered += 1;
      const f = opFactStats[opKey] || { mode: modeBucket, a: pa, b: pb, correct: 0, misses: 0, streak: 0, box: 0, dueAfter: 0 };
      if (wasCorrect) {
        f.correct += 1;
        if (!usedHint) {
          f.streak += 1;
          f.box = Math.min(4, f.box + 1);
        } else {
          f.box = Math.min(2, Math.max(1, f.box));
        }
        f.dueAfter = totalAnswered + LEITNER_INTERVALS[f.box];
      } else {
        f.misses += 1;
        f.streak = 0;
        f.box = 0;
        f.dueAfter = totalAnswered + 1;
      }
      opFactStats[opKey] = f;
    }

    saveState();
    return m;
  }

  function recordFactResult(ruleIdOrProblem, wasCorrect, usedHint, maybeProblem) {
    if (ruleIdOrProblem && typeof ruleIdOrProblem === 'object') {
      const p = ruleIdOrProblem;
      return recordResult(p.ruleId || 'addsub', wasCorrect, usedHint, p);
    }
    return recordResult(ruleIdOrProblem, wasCorrect, usedHint, maybeProblem);
  }

  function getWeakFacts(filterMultiplier, mode) {
    const wantMode = mode || 'multiply';
    const sortWeak = (arr) =>
      arr.sort((x, y) => {
        if (x.box !== y.box) return x.box - y.box;
        if (x.misses !== y.misses) return y.misses - x.misses;
        return x.dueAfter - y.dueAfter;
      });
    const collectMul = () =>
      Object.keys(factStats)
        .map((key) => Object.assign({ key, mode: 'multiply' }, factStats[key]))
        .filter((f) => {
          if (f.misses <= 0) return false;
          if (f.box >= 3 && f.streak >= 2) return false;
          if (filterMultiplier != null && f.a !== filterMultiplier && f.b !== filterMultiplier) return false;
          return true;
        });
    const collectOp = (targetMode) =>
      Object.keys(opFactStats)
        .map((key) => Object.assign({ key }, opFactStats[key]))
        .filter((f) => {
          if (targetMode && f.mode !== targetMode) return false;
          if (f.misses <= 0) return false;
          if (f.box >= 3 && f.streak >= 2) return false;
          if (filterMultiplier != null) {
            if (f.mode === 'divide' && f.b !== filterMultiplier) return false;
          }
          return true;
        });

    if (wantMode === 'divide' || wantMode === 'add' || wantMode === 'sub') {
      return sortWeak(collectOp(wantMode));
    }
    if (wantMode === 'all') {
      return sortWeak(collectMul().concat(collectOp(null)));
    }
    return sortWeak(collectMul());
  }

  function pickDueWeakFact(filterMultiplier) {
    const list = getWeakFacts(filterMultiplier);
    if (list.length === 0) return null;
    const due = list.filter((f) => totalAnswered >= f.dueAfter && f.key !== lastServedFactKey);
    if (due.length > 0) return due[0];
    const anyDue = list.filter((f) => totalAnswered >= f.dueAfter);
    if (anyDue.length > 0) return anyDue[0];
    return null;
  }

  function boostPracticeMastery(ruleId, score) {
    if (!mastery[ruleId]) mastery[ruleId] = { correct: 0, misses: 0, stars: 0 };
    mastery[ruleId].correct += Math.max(2, score);
    mastery[ruleId].stars = computeStars(mastery[ruleId].correct);
    saveState();
    return mastery[ruleId];
  }

  const PET_EVOLUTIONS = [
    { stage: 0, minStars: 0, title: 'Baby Sparky', icon: '🐉', scale: 1, glow: 0, auraColor: 'rgba(126, 231, 255, 0)' },
    { stage: 1, minStars: 3, title: 'Star Buddy Sparky', icon: '✨🐉', scale: 1.12, glow: 0.35, auraColor: 'rgba(126, 231, 255, 0.45)' },
    { stage: 2, minStars: 9, title: 'Sky Dancer Sparky', icon: '🌟🐉', scale: 1.24, glow: 0.55, auraColor: 'rgba(255, 214, 102, 0.55)' },
    { stage: 3, minStars: 18, title: 'Rainbow Guardian Sparky', icon: '🌈🐉', scale: 1.38, glow: 0.75, auraColor: 'rgba(255, 130, 235, 0.6)' },
    { stage: 4, minStars: 27, title: 'Legendary Star Dragon Sparky', icon: '👑🐉', scale: 1.52, glow: 1, auraColor: 'rgba(255, 226, 122, 0.75)' },
  ];

  function getTotalSessionStars(starsBySession) {
    const source = starsBySession || sessionProgress.starsBySession || {};
    return Object.values(source).reduce((sum, stars) => {
      const n = Number(stars);
      return sum + (Number.isFinite(n) ? Math.max(0, Math.min(3, n)) : 0);
    }, 0);
  }

  // Single authoritative mastery star count used for map unlocks and World Map display:
  // best of session completion stars & table mastery stars for ×1..×10, plus +/− level stars.
  function getTotalMasteryStars() {
    let total = 0;
    const sessStars = sessionProgress.starsBySession || {};
    for (let m = 1; m <= 10; m++) {
      const sStars = Number(sessStars[m]) || 0;
      const mStars = Number(mastery[`x${m}`] && mastery[`x${m}`].stars) || 0;
      total += Math.max(0, Math.min(3, Math.max(sStars, mStars)));
    }
    ['add', 'sub'].forEach((modeKey) => {
      const map = (addSubProgress[modeKey] && addSubProgress[modeKey].starsBySession) || {};
      Object.values(map).forEach((stars) => {
        const n = Number(stars);
        if (Number.isFinite(n)) total += Math.max(0, Math.min(3, n));
      });
    });
    return total;
  }

  function getPetEvolution(totalStars) {
    const raw = typeof totalStars === 'number'
      ? totalStars
      : Math.max(getTotalSessionStars(), getTotalMasteryStars());
    const total = Math.max(0, Math.min(90, Number(raw) || 0));
    let current = PET_EVOLUTIONS[0];
    PET_EVOLUTIONS.forEach((evolution) => {
      if (total >= evolution.minStars) current = evolution;
    });
    const next = PET_EVOLUTIONS[current.stage + 1] || null;
    return Object.assign({}, current, {
      totalStars: total,
      nextMilestone: next ? next.minStars : null,
      nextTitle: next ? next.title : null,
      starsToNext: next ? Math.max(0, next.minStars - total) : 0,
    });
  }

  function completeSession(multiplier, retries) {
    const m = clampSession(multiplier);
    const starsEarned = retries <= 1 ? 3 : retries <= 3 ? 2 : 1;
    const previousPet = getPetEvolution();
    const prev = sessionProgress.starsBySession[m] || 0;
    const bestStars = Math.max(prev, starsEarned);
    sessionProgress.starsBySession[m] = bestStars;
    sessionProgress.unlockedMax = Math.max(sessionProgress.unlockedMax, Math.min(10, m + 1));
    boostPracticeMastery(`x${m}`, 6);
    saveState();
    const petEvolution = getPetEvolution();
    return {
      multiplier: m,
      starsEarned,
      bestStars,
      unlockedMax: sessionProgress.unlockedMax,
      totalStars: petEvolution.totalStars,
      petEvolution,
      petEvolved: petEvolution.stage > previousPet.stage,
      previousPetTitle: previousPet.title,
    };
  }

  function getAddSubLevelInfo(level) {
    const lv = clampSession(level);
    return ADDSUB_LEVELS[lv - 1] || ADDSUB_LEVELS[0];
  }

  function getAddSubProgress(mode) {
    const key = mode === 'sub' ? 'sub' : 'add';
    const cur = addSubProgress[key] || { unlockedMax: 1, starsBySession: {} };
    return {
      mode: key,
      unlockedMax: clampSession(cur.unlockedMax || 1),
      starsBySession: Object.assign({}, cur.starsBySession || {}),
    };
  }

  function isAddSubLevelUnlocked(mode, level) {
    if (sessionProgress.unlockAll) return true;
    const prog = getAddSubProgress(mode);
    return clampSession(level) <= prog.unlockedMax;
  }

  function completeAddSubSession(mode, level, retries) {
    const key = mode === 'sub' ? 'sub' : 'add';
    const lv = clampSession(level);
    const starsEarned = retries <= 1 ? 3 : retries <= 3 ? 2 : 1;
    const previousPet = getPetEvolution();
    if (!addSubProgress[key]) addSubProgress[key] = { unlockedMax: 1, starsBySession: {} };
    const prev = addSubProgress[key].starsBySession[lv] || 0;
    const bestStars = Math.max(prev, starsEarned);
    addSubProgress[key].starsBySession[lv] = bestStars;
    addSubProgress[key].unlockedMax = Math.max(addSubProgress[key].unlockedMax || 1, Math.min(10, lv + 1));
    boostPracticeMastery('addsub', 6);
    saveState();
    const petEvolution = getPetEvolution();
    return {
      multiplier: lv,
      questMode: key,
      starsEarned,
      bestStars,
      unlockedMax: addSubProgress[key].unlockedMax,
      totalStars: petEvolution.totalStars,
      petEvolution,
      petEvolved: petEvolution.stage > previousPet.stage,
      previousPetTitle: previousPet.title,
    };
  }

  function resetMastery() {
    mastery = {};
    factStats = {};
    opFactStats = {};
    totalAnswered = 0;
    lastServedFactKey = null;
    addSubProgress = {
      add: { unlockedMax: 1, starsBySession: {} },
      sub: { unlockedMax: 1, starsBySession: {} },
    };
    SPELL_RULES.forEach((r) => {
      mastery[r.id] = { correct: 0, misses: 0, stars: 0 };
    });
    sessionProgress = {
      activeSession: 1,
      activeBiome: 'windmill_meadow',
      questMode: 'multiply',
      unlockedMax: 1,
      unlockAll: false,
      mixAddSub: true,
      starsBySession: {},
    };
    saveState();
  }

  function buildChoices(answer, ruleId, a, b, maxVal) {
    const candidates = new Set();

    if (ruleId === 'x0') {
      candidates.add(Math.max(1, a || b));
      candidates.add(1);
      candidates.add(Math.max(2, (a || b) + 1));
    } else if (ruleId === 'x1') {
      candidates.add(answer + 1);
      candidates.add(Math.max(0, answer - 1));
      candidates.add(answer + 2);
      candidates.add(answer * 2);
    } else if (ruleId === 'x10') {
      candidates.add(answer + 10);
      candidates.add(Math.max(10, answer - 10));
      candidates.add(Math.max(1, a));
      candidates.add(answer + 1);
    } else if (ruleId === 'addsub') {
      const cap = Number.isFinite(Number(maxVal)) ? Math.max(3, Math.round(Number(maxVal))) : null;
      const inRange = (v) => v >= 0 && v !== answer && (cap === null || v <= cap);
      // Realistic near-miss distractors: prioritize ±1, ±2, ±3; include at most one ±10 tens-place slip on 2-digit problems, never exceeding maxSum
      const tight = shuffle([-1, 1, -2, 2, -3, 3])
        .map((d) => answer + d)
        .filter(inRange);
      const allowTenSlip = answer >= 12 && ((a || 0) >= 10 || (b || 0) >= 10 || answer > 15);
      const tenSlips = allowTenSlip
        ? shuffle([answer + 10, answer - 10]).filter(inRange)
        : [];
      const picked = [];
      if (tenSlips.length > 0 && Math.random() < 0.45) {
        picked.push(tenSlips[0]);
      }
      for (let i = 0; i < tight.length && picked.length < 3; i++) {
        if (!picked.includes(tight[i])) picked.push(tight[i]);
      }
      let extraStep = 4;
      while (picked.length < 3 && extraStep <= 100) {
        if (inRange(answer - extraStep) && !picked.includes(answer - extraStep)) {
          picked.push(answer - extraStep);
        }
        if (picked.length < 3 && inRange(answer + extraStep) && !picked.includes(answer + extraStep)) {
          picked.push(answer + extraStep);
        }
        extraStep += 1;
      }
      return shuffle([answer, picked[0], picked[1], picked[2]]);
    } else {
      // Pedagogical near-miss distractors: off-by-one group (±a, ±b), addition confusion (a+b), close ±1/±2
      const nearMisses = [
        answer + a,
        answer - a,
        answer + b,
        answer - b,
        a + b,
        answer + 2,
        answer - 2,
        answer + 1,
        answer - 1,
      ];
      nearMisses.forEach((v) => {
        if (v > 0 && v !== answer) candidates.add(v);
      });
    }

    const pool = shuffle(Array.from(candidates).filter((v) => Number.isFinite(v) && v >= 0 && v !== answer));
    const distractors = [];
    for (let i = 0; i < pool.length && distractors.length < 3; i++) {
      distractors.push(pool[i]);
    }
    let fallback = answer + 1;
    while (distractors.length < 3) {
      if (fallback !== answer && !distractors.includes(fallback)) distractors.push(fallback);
      fallback += 1;
    }
    return shuffle([answer, distractors[0], distractors[1], distractors[2]]);
  }

  function buildHintPayload(ruleId, a, b, op, answer) {
    const rule = SPELL_RULES.find((r) => r.id === ruleId) || SPELL_RULES[1];

    if (op === '+' || op === '−') {
      const useTenFrame = op === '+' ? answer <= 20 : a <= 20;
      if (useTenFrame) {
        return {
          type: 'tenframe',
          title: op === '+' ? '➕ Ten-Frame Count' : '➖ Take Away Dots',
          subtitle: op === '+' ? 'Count the blue & orange dots together!' : `Start with ${a} dots and cross out ${b}!`,
          a,
          b,
          op,
          answer,
          scaffoldFooter:
            op === '+'
              ? `Count all ${a} blue dots and ${b} orange dots together!`
              : `Start with ${a} dots, cross out ${b}, and count how many stay!`,
          footer: op === '+' ? `${a} + ${b} = ${answer}` : `${a} − ${b} = ${answer}`,
        };
      }
      const tens = Math.floor(b / 10) * 10;
      const ones = b % 10;
      const mid = op === '+' ? a + tens : a - tens;
      const stepHint =
        tens > 0 && ones > 0
          ? `Start at ${a}, hop ${op}${tens} to ${mid}, then ${op}${ones}!`
          : `Start at ${a} and hop ${op}${b} along the number line!`;
      return {
        type: 'numline',
        title: op === '+' ? '🦘 Number-Line Jump (+)' : '🦘 Number-Line Hop Back (−)',
        subtitle: tens > 0 ? 'Jump by tens first, then ones!' : 'Hop gently along the number line!',
        start: a,
        tens,
        ones,
        mid,
        op,
        answer,
        scaffoldFooter: stepHint,
        footer:
          tens > 0 && ones > 0
            ? `${a} ${op} ${tens} = ${mid}, then ${op} ${ones} = ${answer}`
            : `${a} ${op} ${b} = ${answer}`,
      };
    }

    const f = rule.factor;
    const n = a === f ? b : b === f ? a : b;
    const arrayRows = Math.min(a, b);
    const arrayCols = Math.max(a, b);
    const commutativeNote = a !== b && a > 0 && b > 0 ? `🔄 Flip trick: ${a} × ${b} = ${b} × ${a}` : '';

    let payload;
    switch (ruleId) {
      case 'x0':
        payload = {
          type: 'x0',
          title: '💨 ×0 Vanish!',
          subtitle: 'Anything times 0 disappears into 0!',
          n,
          answer: 0,
          footer: `${a} × ${b} = 0 (Zero groups means 0!)`,
        };
        break;
      case 'x1':
        payload = {
          type: 'x1',
          title: '🪞 ×1 Mirror!',
          subtitle: 'Times 1 keeps the exact same number!',
          n,
          answer: n,
          footer: `${n} looks in the mirror → still ${n}!`,
        };
        break;
      case 'x2':
        payload = {
          type: 'x2',
          title: '🍎 ×2 Twin Slash!',
          subtitle: 'Double it! Two matching baskets.',
          n,
          answer: n * 2,
          footer: `${n} + ${n} = ${n * 2}`,
        };
        break;
      case 'x3':
        payload = {
          type: 'x3',
          title: '⭐ ×3 Triple Star!',
          subtitle: 'Add the same group 3 times!',
          n,
          answer: n * 3,
          footer: `${n} + ${n} + ${n} = ${n * 3}`,
        };
        break;
      case 'x5': {
        const steps = [];
        for (let i = 1; i <= n; i++) steps.push(i * 5);
        payload = {
          type: 'x5',
          title: '🖐️ ×5 High-Five!',
          subtitle: `Count ${n} high-fives in 5s!`,
          n,
          steps,
          answer: n * 5,
          footer: steps.length ? `${steps.join(', ')} → ${n * 5}!` : '0!',
        };
        break;
      }
      case 'x10':
        payload = {
          type: 'x10',
          title: '🚀 ×10 Zero Boost!',
          subtitle: 'Snap a golden 0 onto the end!',
          n,
          answer: n * 10,
          footer: `[${n}] + [0] = ${n * 10}`,
        };
        break;
      case 'x4':
        payload = {
          type: 'x4',
          title: '⚡ ×4 Double-Double!',
          subtitle: 'Double the number twice!',
          n,
          mid: n * 2,
          answer: n * 4,
          footer: `${n} → double to ${n * 2} → double again to ${n * 4}!`,
        };
        break;
      case 'x6':
        payload = {
          type: 'split',
          title: '🧩 ×6 = ×5 + 1 group!',
          subtitle: `Find 5 × ${n}, then add one more ${n}.`,
          partALabel: `5 × ${n} = ${5 * n}`,
          partBLabel: `+ 1 × ${n} = +${n}`,
          isSub: false,
          answer: 6 * n,
          footer: `${5 * n} + ${n} = ${6 * n}`,
        };
        break;
      case 'x7':
        payload = {
          type: 'split',
          title: '🌈 ×7 = ×5 + ×2!',
          subtitle: 'Break 7 into easy 5 and 2!',
          partALabel: `5 × ${n} = ${5 * n}`,
          partBLabel: `+ 2 × ${n} = +${2 * n}`,
          isSub: false,
          answer: 7 * n,
          footer: `${5 * n} + ${2 * n} = ${7 * n}`,
        };
        break;
      case 'x8':
        payload = {
          type: 'split',
          title: '🐙 ×8 = ×4 + ×4!',
          subtitle: `Find 4 × ${n}, then double it!`,
          partALabel: `4 × ${n} = ${4 * n}`,
          partBLabel: `+ 4 × ${n} = +${4 * n}`,
          isSub: false,
          answer: 8 * n,
          footer: `${4 * n} + ${4 * n} = ${8 * n}`,
        };
        break;
      case 'x9':
        payload = {
          type: 'split',
          title: '🧙 ×9 = ×10 − 1 group!',
          subtitle: `Do 10 × ${n}, then take away one ${n}!`,
          partALabel: `10 × ${n} = ${10 * n}`,
          partBLabel: `− 1 × ${n} = −${n}`,
          isSub: true,
          answer: 9 * n,
          footer: `${10 * n} − ${n} = ${9 * n}`,
        };
        break;
      default:
        payload = {
          type: 'split',
          title: '⭐ Repeat & Add!',
          subtitle: `${a} groups of ${b}`,
          partALabel: `${a} × ${b}`,
          partBLabel: `= ${answer}`,
          isSub: false,
          answer,
          footer: `${a} × ${b} = ${answer}`,
        };
    }

    if (arrayRows >= 1 && arrayRows <= 10 && arrayCols >= 1 && arrayCols <= 10) {
      payload.array = { rows: arrayRows, cols: arrayCols };
    }
    if (commutativeNote) {
      payload.commutativeNote = commutativeNote;
    }
    // Scaffolded guiding footer (never reveals the final numeric answer on Step 1!)
    switch (payload.type) {
      case 'x0':
        payload.scaffoldFooter = 'Any number of empty baskets always holds how many?';
        break;
      case 'x1':
        payload.scaffoldFooter = `${n} looks in the mirror — what number looks back?`;
        break;
      case 'x2':
        payload.scaffoldFooter = `Add both baskets together: ${n} + ${n} = ?`;
        break;
      case 'x3':
        payload.scaffoldFooter = `Add all three star groups: ${n} + ${n} + ${n} = ?`;
        break;
      case 'x5':
        payload.scaffoldFooter = `Count ${n} high-fives by 5s to reach the final hand!`;
        break;
      case 'x10':
        payload.scaffoldFooter = `Place a golden 0 right after ${n}!`;
        break;
      case 'x4':
        payload.scaffoldFooter = `${n} doubled is ${n * 2} — now double ${n * 2} once more!`;
        break;
      case 'split':
        payload.scaffoldFooter = payload.isSub
          ? `Start from 10 × ${n} and subtract one ${n}!`
          : `Combine the two easier parts to find the total!`;
        break;
      default:
        payload.scaffoldFooter = 'Use the visual picture above to find the answer!';
    }
    return payload;
  }

  function generateSessionProblem(multiplier, forcedOtherFactor) {
    const m = clampSession(multiplier);
    const ruleId = `x${m}`;
    let a, b;
    let isWeakReview = false;

    if (forcedOtherFactor != null) {
      a = m;
      b = forcedOtherFactor;
    } else {
      const dueWeak = pickDueWeakFact(m);
      if (dueWeak) {
        const other = dueWeak.a === m ? dueWeak.b : dueWeak.a;
        isWeakReview = true;
        // Alternate commutative order (m × other vs other × m) to teach flip-trick!
        if (Math.random() < 0.5) {
          a = m;
          b = other;
        } else {
          a = other;
          b = m;
        }
      } else {
        const other = randInt(1, 9);
        if (Math.random() < 0.65) {
          a = m;
          b = other;
        } else {
          a = other;
          b = m;
        }
      }
    }

    const op = '×';
    const answer = a * b;
    const prompt = `${a} ${op} ${b} = ?`;
    const choices = buildChoices(answer, ruleId, a, b);
    const hint = buildHintPayload(ruleId, a, b, op, answer);
    const factKey = canonicalFactKey(a, b);
    if (factKey) lastServedFactKey = factKey;

    return { ruleId, multiplier: m, a, b, op, answer, prompt, choices, hint, factKey, isWeakReview };
  }

  function generateDivisionProblem(divisor, forcedQuotient) {
    const d = clampSession(divisor);
    const q =
      forcedQuotient != null
        ? Math.max(1, Math.min(10, Math.round(forcedQuotient)))
        : randInt(1, 9);
    const dividend = d * q;
    const op = '÷';
    const ruleId = `x${d}`;
    const prompt = `${dividend} ÷ ${d} = ?`;

    const cands = new Set();
    [q + 1, q - 1, q + 2, q - 2, q + 3, d, d + 1, q + 4].forEach((v) => {
      if (v >= 1 && v <= 12 && v !== q) cands.add(v);
    });
    const pool = shuffle(Array.from(cands));
    const d1 = pool[0] != null ? pool[0] : q + 1;
    const d2 = pool[1] != null ? pool[1] : q + 2;
    const d3 = pool[2] != null ? pool[2] : q + 3;
    const choices = shuffle([q, d1, d2, d3]);

    const hint = {
      type: 'division',
      title: `🔄 ÷${d} Reverse Quest!`,
      subtitle: `Think backwards! What × ${d} = ${dividend}?`,
      dividend,
      divisor: d,
      quotient: q,
      answer: q,
      scaffoldFooter: `Count how many groups of ${d} make ${dividend}!`,
      footer: `${q} × ${d} = ${dividend}  →  ${dividend} ÷ ${d} = ${q}!`,
    };

    return {
      ruleId,
      multiplier: d,
      questMode: 'divide',
      a: dividend,
      b: d,
      op,
      answer: q,
      prompt,
      choices,
      hint,
      factKey: canonicalFactKey(d, q),
      isWeakReview: false,
    };
  }

  function generateAddSubProblem(mode, level, forcedAnswer) {
    const key = mode === 'sub' ? 'sub' : 'add';
    const lv = clampSession(level);
    const info = getAddSubLevelInfo(lv);
    const maxSum = info.maxSum;
    const op = key === 'sub' ? '−' : '+';
    let a, b, answer;

    if (forcedAnswer != null) {
      answer = Math.max(0, Math.min(maxSum, Math.round(Number(forcedAnswer) || 0)));
      if (key === 'add') {
        if (answer <= 1) {
          a = answer;
          b = 0;
        } else {
          const lo = Math.max(1, Math.floor(answer * 0.25));
          const hi = Math.max(lo, answer - 1);
          a = randInt(lo, hi);
          b = answer - a;
        }
      } else {
        const maxB = Math.max(1, Math.min(Math.ceil(maxSum * 0.45), Math.max(1, maxSum - answer)));
        if (answer >= maxSum) {
          a = answer;
          b = 0;
        } else {
          b = randInt(1, maxB);
          a = answer + b;
        }
      }
    } else if (key === 'add') {
      const minAns = lv <= 2 ? 3 : Math.max(4, Math.floor(maxSum * 0.35));
      answer = randInt(minAns, maxSum);
      const lo = Math.max(1, Math.floor(answer * 0.2));
      const hi = Math.max(lo, answer - 1);
      a = randInt(lo, hi);
      b = answer - a;
    } else {
      const minA = lv <= 2 ? 3 : Math.max(5, Math.floor(maxSum * 0.35));
      a = randInt(minA, maxSum);
      b = randInt(1, Math.max(1, a));
      answer = a - b; // Guaranteed >= 0 (never negative!)
    }

    const prompt = `${a} ${op} ${b} = ?`;
    const choices = buildChoices(answer, 'addsub', a, b, maxSum);
    const hint = buildHintPayload('addsub', a, b, op, answer);
    return {
      ruleId: 'addsub',
      multiplier: lv,
      questMode: key,
      a,
      b,
      op,
      answer,
      prompt,
      choices,
      hint,
      factKey: null,
      isWeakReview: false,
    };
  }

  function getMixAddSub() {
    return sessionProgress.mixAddSub !== false;
  }

  function setMixAddSub(flag) {
    sessionProgress.mixAddSub = !!flag;
    saveState();
    return sessionProgress.mixAddSub;
  }

  function getMixAddSubLevelForBiome(biomeId) {
    const id = biomeId || sessionProgress.activeBiome || 'windmill_meadow';
    const b =
      typeof window !== 'undefined' && window.StarlightBiomes && window.StarlightBiomes.getBiome
        ? window.StarlightBiomes.getBiome(id)
        : null;
    const order = b && Number.isFinite(Number(b.order)) ? Math.round(Number(b.order)) : 1;
    return BIOME_MIX_ADDSUB_LEVELS[order] || 4;
  }

  function generateAdventureProblem(opts) {
    const o = opts || {};
    const qMode = VALID_QUEST_MODES.includes(o.questMode)
      ? o.questMode
      : VALID_QUEST_MODES.includes(sessionProgress.questMode)
      ? sessionProgress.questMode
      : 'multiply';
    const mult = clampSession(o.multiplier != null ? o.multiplier : sessionProgress.activeSession);
    const biomeId = o.biomeId || sessionProgress.activeBiome || 'windmill_meadow';
    const allowMix = o.allowMix !== false;
    const mixChance = typeof o.mixChance === 'number' ? Math.max(0, Math.min(1, o.mixChance)) : 0.3;
    const rng = typeof o.rng === 'function' ? o.rng : Math.random;
    const opRng = typeof o.opRng === 'function' ? o.opRng : Math.random;
    const doMix =
      !(qMode === 'add' || qMode === 'sub') &&
      allowMix &&
      getMixAddSub() &&
      rng() < mixChance;

    const buildOne = () => {
      if (qMode === 'add' || qMode === 'sub') {
        return generateAddSubProblem(qMode, mult);
      }
      if (doMix) {
        const subMode = opRng() < 0.5 ? 'add' : 'sub';
        const mixLevel = getMixAddSubLevelForBiome(biomeId);
        return Object.assign({}, generateAddSubProblem(subMode, mixLevel), { isMixSurprise: true });
      }
      if (qMode === 'divide') {
        return generateDivisionProblem(mult);
      }
      return generateSessionProblem(mult);
    };

    let problem = null;
    for (let attempt = 0; attempt < 4; attempt++) {
      const candidate = buildOne();
      if (!recentPromptKeys.includes(candidate.prompt)) {
        problem = candidate;
        break;
      }
      problem = candidate;
    }
    if (problem && problem.prompt) {
      recentPromptKeys.push(problem.prompt);
      if (recentPromptKeys.length > 5) recentPromptKeys.shift();
    }
    return problem;
  }

  function isDivisionUnlocked(m) {
    const id = clampSession(m);
    return !!(sessionProgress.unlockAll || (sessionProgress.starsBySession[id] || 0) >= 1);
  }

  function generateFactProblem(aVal, bVal) {
    const a = clampSession(aVal);
    const b = clampSession(bVal);
    const ruleId = `x${b <= 10 ? b : a}`;
    const op = '×';
    const answer = a * b;
    const prompt = `${a} ${op} ${b} = ?`;
    const choices = buildChoices(answer, ruleId, a, b);
    const hint = buildHintPayload(ruleId, a, b, op, answer);
    const factKey = canonicalFactKey(a, b);
    if (factKey) lastServedFactKey = factKey;
    return {
      ruleId,
      multiplier: a,
      a,
      b,
      op,
      answer,
      prompt,
      choices,
      hint,
      factKey,
      isWeakReview: true,
    };
  }

  function isStoryRiddlesEnabled() {
    const store = getStorage();
    if (!store) return true;
    const prof = (store.getSave && store.getSave().profile) || {};
    return typeof prof.storyRiddlesEnabled === 'boolean' ? prof.storyRiddlesEnabled : true;
  }

  function setStoryRiddlesEnabled(val) {
    const store = getStorage();
    const flag = !!val;
    if (store && store.updateSection) {
      store.updateSection('profile', { storyRiddlesEnabled: flag });
    }
    return flag;
  }

  function attachStoryRiddle(problem, opts) {
    if (!problem || problem.subject === 'spelling') return problem;
    const options = opts || {};
    if (!options.force && !isStoryRiddlesEnabled()) return problem;
    const a = Number(problem.a);
    const b = Number(problem.b);
    const ans = Number(problem.answer);
    if (!Number.isFinite(a) || !Number.isFinite(b) || !Number.isFinite(ans) || ans < 0) return problem;

    const op = problem.op || '×';
    const pickIdx = Math.abs(Math.round(a * 7 + b * 3)) % 3;
    let storyIcon = '🦉';
    let storyPrompt = '';

    if (op === '×') {
      const templates = [
        { icon: '🧺', text: `🧺 Pip packed ${a} baskets with ${b} mangoes each. How many mangoes altogether?` },
        { icon: '🧁', text: `🧁 Mum baked ${a} trays of ${b} cupcakes. How many cupcakes in total?` },
        { icon: '⭐', text: `⭐ ${a} star jars each hold ${b} glowing fireflies. How many fireflies altogether?` },
      ];
      const tpl = templates[pickIdx];
      storyIcon = tpl.icon;
      storyPrompt = tpl.text;
    } else if (op === '÷') {
      const templates = [
        { icon: '🍪', text: `🍪 ${a} biscuits shared equally onto ${b} plates. How many on each plate?` },
        { icon: '🍓', text: `🍓 ${a} strawberries shared equally into ${b} bowls. How many in each bowl?` },
        { icon: '🎈', text: `🎈 ${a} balloons shared equally among ${b} friends. How many does each friend get?` },
      ];
      const tpl = templates[pickIdx];
      storyIcon = tpl.icon;
      storyPrompt = tpl.text;
    } else if (op === '+') {
      const templates = [
        { icon: '🏮', text: `🏮 ${a} lanterns on the bridge and ${b} more lit up. How many lanterns now?` },
        { icon: '🦆', text: `🦆 ${a} ducks swam in the pond and ${b} more splashed in. How many ducks altogether?` },
        { icon: '🌼', text: `🌼 You picked ${a} daisies and found ${b} more. How many daisies in total?` },
      ];
      const tpl = templates[pickIdx];
      storyIcon = tpl.icon;
      storyPrompt = tpl.text;
    } else if (op === '−' || op === '-') {
      if (a < b) return problem;
      const templates = [
        { icon: '🍎', text: `🍎 ${a} apples in the basket and Sparky nibbled ${b}. How many apples are left?` },
        { icon: '🦋', text: `🦋 ${a} butterflies rested on a flower and ${b} fluttered away. How many stayed?` },
        { icon: '🍪', text: `🍪 ${a} biscuits on the tray and ${b} were eaten at tea time. How many left?` },
      ];
      const tpl = templates[pickIdx];
      storyIcon = tpl.icon;
      storyPrompt = tpl.text;
    }

    if (storyPrompt) {
      problem.storyIcon = storyIcon;
      problem.storyPrompt = storyPrompt;
    }
    return problem;
  }

  function generateWeakFactProblem(factOrMode) {
    if (factOrMode && typeof factOrMode === 'object' && Number.isFinite(Number(factOrMode.a)) && Number.isFinite(Number(factOrMode.b))) {
      const fMode = factOrMode.mode || 'multiply';
      const fa = Math.max(0, Math.round(Number(factOrMode.a)));
      const fb = Math.max(0, Math.round(Number(factOrMode.b)));
      if (fMode === 'divide' && fb > 0 && fa % fb === 0) {
        const ans = Math.round(fa / fb);
        const ruleId = `x${clampSession(fb)}`;
        const divCands = new Set();
        [ans + 1, ans - 1, ans + 2, ans - 2, ans + 3, fb, fb + 1, ans + 4].forEach((v) => {
          if (v >= 1 && v <= Math.max(12, ans + 4) && v !== ans) divCands.add(v);
        });
        const divPool = shuffle(Array.from(divCands));
        const choices = shuffle([
          ans,
          divPool[0] != null ? divPool[0] : ans + 1,
          divPool[1] != null ? divPool[1] : ans + 2,
          divPool[2] != null ? divPool[2] : ans + 3,
        ]);
        const hint = {
          type: 'division',
          title: `🔄 ÷${fb} Reverse Quest!`,
          subtitle: `Think backwards! What × ${fb} = ${fa}?`,
          dividend: fa,
          divisor: fb,
          quotient: ans,
          answer: ans,
          scaffoldFooter: `Count how many groups of ${fb} make ${fa}!`,
          footer: `${ans} × ${fb} = ${fa}  →  ${fa} ÷ ${fb} = ${ans}!`,
        };
        return {
          ruleId,
          questMode: 'divide',
          multiplier: fb,
          a: fa,
          b: fb,
          op: '÷',
          answer: ans,
          prompt: `${fa} ÷ ${fb} = ?`,
          choices,
          hint,
          factKey: factOrMode.key || `divide:${fa}:${fb}`,
          isWeakReview: true,
        };
      }
      if (fMode === 'add' || fMode === 'sub') {
        const safeA = fMode === 'sub' ? Math.max(fa, fb) : fa;
        const safeB = fMode === 'sub' ? Math.min(fa, fb) : fb;
        const op = fMode === 'sub' ? '−' : '+';
        const ans = fMode === 'sub' ? safeA - safeB : safeA + safeB;
        const choices = buildChoices(ans, 'addsub', safeA, safeB);
        const hint = buildHintPayload('addsub', safeA, safeB, op, ans);
        return {
          ruleId: 'addsub',
          questMode: fMode,
          multiplier: 1,
          a: safeA,
          b: safeB,
          op,
          answer: ans,
          prompt: `${safeA} ${op} ${safeB} = ?`,
          choices,
          hint,
          factKey: factOrMode.key || `${fMode}:${safeA}:${safeB}`,
          isWeakReview: true,
        };
      }
      return generateFactProblem(fa, fb);
    }
    const mode = typeof factOrMode === 'string' ? factOrMode : 'multiply';
    const list = getWeakFacts(null, mode);
    if (list.length === 0) return generateSessionProblem(sessionProgress.activeSession);
    const pick = (mode === 'multiply' ? pickDueWeakFact() : null) || list[0];
    if (pick.mode && pick.mode !== 'multiply') {
      return generateWeakFactProblem(pick);
    }
    const flip = Math.random() < 0.5;
    const a = flip ? pick.b : pick.a;
    const b = flip ? pick.a : pick.b;
    const ruleId = `x${clampSession(pick.b <= 10 ? pick.b : pick.a)}`;
    const op = '×';
    const answer = a * b;
    const prompt = `${a} ${op} ${b} = ?`;
    const choices = buildChoices(answer, ruleId, a, b);
    const hint = buildHintPayload(ruleId, a, b, op, answer);
    lastServedFactKey = pick.key;
    return {
      ruleId,
      multiplier: pick.a,
      a,
      b,
      op,
      answer,
      prompt,
      choices,
      hint,
      factKey: pick.key,
      isWeakReview: true,
    };
  }

  function generateForRule(ruleId, options = {}) {
    let a, b, op, answer;

    if (ruleId === 'addsub') {
      const maxVal = options.maxAddSub || 20;
      const isAdd = Math.random() < 0.55;
      if (isAdd) {
        op = '+';
        a = randInt(2, Math.min(12, Math.floor(maxVal * 0.6)));
        b = randInt(2, Math.max(4, Math.min(15, maxVal - a)));
        answer = a + b;
      } else {
        op = '−';
        a = randInt(6, maxVal);
        b = randInt(2, Math.min(a - 1, Math.max(6, Math.floor(maxVal * 0.55))));
        answer = a - b;
      }
    } else {
      op = '×';
      const rule = SPELL_RULES.find((r) => r.id === ruleId) || SPELL_RULES[1];
      const f = rule.factor;
      const other = randInt(1, 9);
      if (Math.random() < 0.5) {
        a = f;
        b = other;
      } else {
        a = other;
        b = f;
      }
      answer = a * b;
    }

    const prompt = `${a} ${op} ${b} = ?`;
    const choices = buildChoices(answer, ruleId, a, b);
    const hint = buildHintPayload(ruleId, a, b, op, answer);
    return { ruleId, a, b, op, answer, prompt, choices, hint };
  }

  function generateProblem(forcedRuleId) {
    let problem = null;
    for (let attempt = 0; attempt < 8; attempt++) {
      const candidate = forcedRuleId
        ? generateForRule(forcedRuleId)
        : generateSessionProblem(sessionProgress.activeSession);
      if (!recentPromptKeys.includes(candidate.prompt)) {
        problem = candidate;
        break;
      }
      problem = candidate;
    }
    recentPromptKeys.push(problem.prompt);
    if (recentPromptKeys.length > 5) recentPromptKeys.shift();
    return problem;
  }

  function getSessionInfo(m) {
    const id = clampSession(m != null ? m : sessionProgress.activeSession);
    return SESSIONS[id - 1] || SESSIONS[0];
  }

  function getHeroLevel() {
    const store = typeof window !== 'undefined' && window.StarlightStorage ? window.StarlightStorage : null;
    if (store && store.getSave) {
      const save = store.getSave();
      const lvl = Number(save && save.hero && save.hero.level);
      if (Number.isFinite(lvl) && lvl >= 1) return Math.floor(lvl);
    }
    return 1;
  }

  function getBiomeUnlockStatus(biomeOrId, levelOverride) {
    const biome =
      typeof biomeOrId === 'string'
        ? typeof window !== 'undefined' && window.StarlightBiomes
          ? window.StarlightBiomes.getBiome(biomeOrId)
          : null
        : biomeOrId;
    const currentLevel =
      typeof levelOverride === 'number' && Number.isFinite(levelOverride)
        ? Math.max(1, Math.floor(levelOverride))
        : getHeroLevel();
    if (!biome) {
      return { unlocked: true, requiredLevel: 1, currentLevel, levelsNeeded: 0 };
    }
    const requiredLevel = biome.unlockLevel != null
      ? Math.max(1, Number(biome.unlockLevel) || 1)
      : Math.max(1, ((biome.order || 1) - 1) * 20);
    if (sessionProgress.unlockAll || biome.unlockedByDefault || requiredLevel <= 1) {
      return { unlocked: true, requiredLevel, currentLevel, levelsNeeded: 0 };
    }
    const unlocked = currentLevel >= requiredLevel;
    return {
      unlocked,
      requiredLevel,
      currentLevel,
      levelsNeeded: unlocked ? 0 : Math.max(1, requiredLevel - currentLevel),
    };
  }

  function isBiomeUnlocked(biomeOrId, levelOverride) {
    return getBiomeUnlockStatus(biomeOrId, levelOverride).unlocked;
  }

  function getRecommendedNextDestination(completedMultiplier, currentBiomeId) {
    const nextMult = clampSession((Number(completedMultiplier) || 1) + 1);
    const curId = currentBiomeId || sessionProgress.activeBiome || 'windmill_meadow';
    const Biomes = typeof window !== 'undefined' ? window.StarlightBiomes : null;
    if (Biomes && Biomes.getBiomeList) {
      const list = Biomes.getBiomeList();
      const matched = list.find((b) => b.recommendedMultiplier === nextMult);
      if (matched && isBiomeUnlocked(matched) && matched.id !== curId) {
        return {
          multiplier: nextMult,
          biomeId: matched.id,
          biomeName: matched.name,
          biomeIcon: matched.icon,
          isNewMap: true,
        };
      }
      const curBiome = Biomes.getBiome(curId);
      return {
        multiplier: nextMult,
        biomeId: curBiome.id,
        biomeName: curBiome.name,
        biomeIcon: curBiome.icon,
        isNewMap: false,
      };
    }
    return {
      multiplier: nextMult,
      biomeId: curId,
      biomeName: 'Windmill Meadow',
      biomeIcon: '🌻',
      isNewMap: false,
    };
  }

  return {
    SESSIONS,
    ADDSUB_LEVELS,
    BIOME_MIX_ADDSUB_LEVELS,
    SPELL_RULES,
    getRecommendedNextDestination,
    getActiveSession() {
      return sessionProgress.activeSession;
    },
    getActiveBiome() {
      return sessionProgress.activeBiome || 'windmill_meadow';
    },
    setActiveBiome(biomeId) {
      const next = typeof biomeId === 'string' && biomeId ? biomeId : 'windmill_meadow';
      sessionProgress.activeBiome = next;
      saveState();
      return sessionProgress.activeBiome;
    },
    getQuestMode() {
      return VALID_QUEST_MODES.includes(sessionProgress.questMode) ? sessionProgress.questMode : 'multiply';
    },
    setQuestMode(mode) {
      sessionProgress.questMode = VALID_QUEST_MODES.includes(mode) ? mode : 'multiply';
      saveState();
      return sessionProgress.questMode;
    },
    isDivisionUnlocked,
    getAddSubLevelInfo,
    getAddSubProgress,
    isAddSubLevelUnlocked,
    completeAddSubSession,
    generateAddSubProblem,
    getMixAddSub,
    setMixAddSub,
    getMixAddSubLevelForBiome,
    generateAdventureProblem,
    getBiomeUnlockStars(biome) { return biome && biome.unlockStars != null ? biome.unlockStars : 0; },
    getSessionInfo,
    setActiveSession(m) {
      sessionProgress.activeSession = clampSession(m);
      recentPromptKeys = [];
      saveState();
      return sessionProgress.activeSession;
    },
    getSessionProgress() {
      return {
        activeSession: sessionProgress.activeSession,
        activeBiome: sessionProgress.activeBiome || 'windmill_meadow',
        questMode: VALID_QUEST_MODES.includes(sessionProgress.questMode) ? sessionProgress.questMode : 'multiply',
        unlockedMax: sessionProgress.unlockedMax,
        unlockAll: sessionProgress.unlockAll,
        mixAddSub: sessionProgress.mixAddSub !== false,
        starsBySession: Object.assign({}, sessionProgress.starsBySession),
      };
    },
    isSessionUnlocked(m) {
      const id = clampSession(m);
      if (sessionProgress.unlockAll || id <= sessionProgress.unlockedMax) return true;
      if (typeof window !== 'undefined' && window.StarlightBiomes && window.StarlightBiomes.getBiomeList) {
        const matched = window.StarlightBiomes.getBiomeList().find((b) => b.recommendedMultiplier === id);
        if (matched && isBiomeUnlocked(matched)) return true;
      }
      return false;
    },
    getHeroLevel,
    getBiomeUnlockStatus,
    isBiomeUnlocked,
    setUnlockAll(flag) {
      sessionProgress.unlockAll = !!flag;
      saveState();
      return sessionProgress.unlockAll;
    },
    completeSession,
    PET_EVOLUTIONS,
    getTotalSessionStars,
    getTotalMasteryStars,
    getPetEvolution,
    getMastery(ruleId) {
      return mastery[ruleId] || { correct: 0, misses: 0, stars: 0 };
    },
    getAllMastery() {
      return Object.assign({}, mastery);
    },
    recordResult,
    recordFactResult,
    boostPracticeMastery,
    resetMastery,
    reloadFromStorage,
    canonicalFactKey,
    getWeakFacts,
    isStoryRiddlesEnabled,
    setStoryRiddlesEnabled,
    attachStoryRiddle,
    getFactStats() {
      return Object.assign({}, factStats);
    },
    getOpFactStats() {
      return Object.assign({}, opFactStats);
    },
    generateFactProblem,
    generateWeakFactProblem,
    generateDivisionProblem,
    generateSessionProblem,
    generateProblem,
    generateForRule,
    getRule(ruleId) {
      return SPELL_RULES.find((r) => r.id === ruleId) || SPELL_RULES[1];
    },
  };
})();
