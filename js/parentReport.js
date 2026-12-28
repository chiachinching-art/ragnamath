/* ============================================================================
   js/parentReport.js — Local Parent PIN Dashboard
   Adult Gate First-Time PIN Setup, Private PIN Verification (No Leaked Default),
   Active Playtime Tracking, Per-Table Stars, Accuracy & Weak Facts
   ============================================================================ */
window.StarlightParent = (function () {
  'use strict';

  function getStorage() {
    return typeof window !== 'undefined' && window.StarlightStorage ? window.StarlightStorage : null;
  }

  function getMath() {
    return typeof window !== 'undefined' && window.StarlightMath ? window.StarlightMath : null;
  }

  function getCollection() {
    return typeof window !== 'undefined' && window.StarlightCollection ? window.StarlightCollection : null;
  }

  function getDaily() {
    return typeof window !== 'undefined' && window.StarlightDaily ? window.StarlightDaily : null;
  }

  function getParentState() {
    const store = getStorage();
    if (!store) {
      return { pin: null, pinConfigured: false, totalPlaySeconds: 0, lastPlayedAt: null, sessionsCompleted: 0 };
    }
    const save = store.getSave();
    return Object.assign(
      { pin: null, pinConfigured: false, totalPlaySeconds: 0, lastPlayedAt: null, sessionsCompleted: 0 },
      save.parent || {}
    );
  }

  function hasCustomPin() {
    const st = getParentState();
    return !!(st.pinConfigured && typeof st.pin === 'string' && /^\d{4}$/.test(st.pin));
  }

  function generateAdultChallenge() {
    const a = 13 + Math.floor(Math.random() * 7); // 13..19
    const b = 6 + Math.floor(Math.random() * 4);  // 6..9
    return {
      prompt: `Adult Check: What is ${a} × ${b}?`,
      answer: a * b,
    };
  }

  function verifyAdultAnswer(challenge, userInput) {
    if (!challenge || typeof challenge.answer !== 'number') return false;
    const n = Number(String(userInput || '').trim());
    return Number.isFinite(n) && n === challenge.answer;
  }

  function verifyPin(inputPin) {
    if (!hasCustomPin()) return false;
    const clean = String(inputPin || '').trim();
    return clean.length === 4 && clean === getParentState().pin;
  }

  function setPin(newPin) {
    const clean = String(newPin || '').trim();
    if (!/^\d{4}$/.test(clean)) {
      return { ok: false, error: 'PIN must be exactly 4 digits (e.g. 2580).' };
    }
    const store = getStorage();
    if (!store) return { ok: false, error: 'Storage unavailable.' };
    store.updateSection('parent', (draft) => {
      draft.pin = clean;
      draft.pinConfigured = true;
    });
    return { ok: true, pin: clean };
  }

  function addPlaySeconds(seconds) {
    const delta = Math.max(0, Math.round(Number(seconds) || 0));
    if (delta <= 0) return getParentState().totalPlaySeconds;
    const store = getStorage();
    if (!store) return delta;
    let total = 0;
    store.updateSection('parent', (draft) => {
      draft.totalPlaySeconds = Math.max(0, (draft.totalPlaySeconds || 0) + delta);
      draft.lastPlayedAt = new Date().toISOString();
      total = draft.totalPlaySeconds;
    });
    return total;
  }

  function recordSessionComplete() {
    const store = getStorage();
    if (!store) return;
    store.updateSection('parent', (draft) => {
      draft.sessionsCompleted = (draft.sessionsCompleted || 0) + 1;
      draft.lastPlayedAt = new Date().toISOString();
    });
  }

  function formatDuration(totalSeconds) {
    const s = Math.max(0, Math.round(Number(totalSeconds) || 0));
    const hrs = Math.floor(s / 3600);
    const mins = Math.floor((s % 3600) / 60);
    const secs = s % 60;
    if (hrs > 0) return `${hrs}h ${String(mins).padStart(2, '0')}m`;
    if (mins > 0) return `${mins}m ${String(secs).padStart(2, '0')}s`;
    return `${secs}s`;
  }

  function buildReport() {
    const parent = getParentState();
    const math = getMath();
    const col = getCollection();
    const daily = getDaily();

    const mastery = math ? math.getAllMastery() : {};
    const sessProg = math ? math.getSessionProgress() : { starsBySession: {}, unlockedMax: 1, unlockAll: false };
    const factStats = math && math.getFactStats ? math.getFactStats() : {};
    const weakFacts = math && math.getWeakFacts ? math.getWeakFacts() : [];

    let totalCorrect = 0;
    let totalMisses = 0;
    const factValues = Object.values(factStats);
    if (factValues.length > 0) {
      factValues.forEach((f) => {
        totalCorrect += f.correct || 0;
        totalMisses += f.misses || 0;
      });
    } else {
      Object.values(mastery).forEach((m) => {
        totalCorrect += Math.round((m.correct || 0) / 2);
        totalMisses += m.misses || 0;
      });
    }

    const totalAttempts = totalCorrect + totalMisses;
    const accuracyPct = totalAttempts > 0 ? Math.round((totalCorrect / totalAttempts) * 100) : null;

    const tables = [];
    for (let m = 1; m <= 10; m++) {
      const ruleKey = `x${m}`;
      const rStat = mastery[ruleKey] || { correct: 0, misses: 0, stars: 0 };
      const sessionStars = (sessProg.starsBySession && sessProg.starsBySession[m]) || 0;
      const bestStars = Math.max(sessionStars, rStat.stars || 0);

      let tCorrect = 0;
      let tMisses = 0;
      factValues.forEach((f) => {
        if (f.a === m || f.b === m) {
          tCorrect += f.correct || 0;
          tMisses += f.misses || 0;
        }
      });
      if (tCorrect === 0 && tMisses === 0 && (rStat.correct > 0 || rStat.misses > 0)) {
        tCorrect = Math.round((rStat.correct || 0) / 2);
        tMisses = rStat.misses || 0;
      }
      const tTotal = tCorrect + tMisses;
      const tAcc = tTotal > 0 ? Math.round((tCorrect / tTotal) * 100) : null;
      const status =
        bestStars >= 3 && (tAcc == null || tAcc >= 85)
          ? 'mastered'
          : tMisses >= 2 && (tAcc != null && tAcc < 75)
          ? 'focus'
          : tTotal > 0 || bestStars > 0
          ? 'learning'
          : 'new';

      tables.push({
        multiplier: m,
        stars: bestStars,
        sessionStars,
        correct: tCorrect,
        misses: tMisses,
        accuracyPct: tAcc,
        status,
      });
    }

    const totalSessionStars = math && math.getTotalSessionStars ? math.getTotalSessionStars() : 0;
    const colSum = col ? col.getSummary() : { discovered: 0, total: 0, shinyCount: 0 };
    const dailySt = daily ? daily.syncForToday() : { streak: 0, questProgress: 0, questTarget: 6 };

    const buildAddSubSummary = (modeKey) => {
      const p = math && math.getAddSubProgress ? math.getAddSubProgress(modeKey) : { unlockedMax: 1, starsBySession: {} };
      const starsMap = p.starsBySession || {};
      let stars = 0;
      let completedLevels = 0;
      for (let lv = 1; lv <= 10; lv++) {
        const s = Number(starsMap[lv]) || 0;
        if (s > 0) completedLevels += 1;
        stars += Math.max(0, Math.min(3, s));
      }
      return {
        mode: modeKey,
        stars,
        maxStars: 30,
        completedLevels,
        unlockedMax: p.unlockedMax || 1,
        starsBySession: Object.assign({}, starsMap),
      };
    };

    return {
      totalPlaySeconds: parent.totalPlaySeconds || 0,
      playTimeFormatted: formatDuration(parent.totalPlaySeconds || 0),
      lastPlayedAt: parent.lastPlayedAt,
      sessionsCompleted: parent.sessionsCompleted || 0,
      totalCorrect,
      totalMisses,
      totalAttempts,
      accuracyPct,
      totalSessionStars,
      maxSessionStars: 30,
      streak: dailySt.streak || 0,
      discoveredMonsters: colSum.discovered,
      totalMonsters: colSum.total,
      shinyMonsters: colSum.shinyCount,
      tables,
      addSub: {
        add: buildAddSubSummary('add'),
        sub: buildAddSubSummary('sub'),
      },
      weakFacts: weakFacts.slice(0, 10),
      unlockAll: !!sessProg.unlockAll,
    };
  }

  return {
    getParentState,
    hasCustomPin,
    generateAdultChallenge,
    verifyAdultAnswer,
    verifyPin,
    setPin,
    addPlaySeconds,
    recordSessionComplete,
    formatDuration,
    buildReport,
  };
})();
