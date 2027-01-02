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

  // Harder multi-step grown-up challenge for replacing an existing Parent PIN,
  // paired with an explicit confirmation phrase ("RESET PIN") so a capable child
  // cannot easily overwrite the Parent PIN with a single multiplication fact.
  function generatePinResetChallenge() {
    const a = 23 + Math.floor(Math.random() * 17); // 23..39
    const b = 12 + Math.floor(Math.random() * 8);  // 12..19
    const c = 17 + Math.floor(Math.random() * 32); // 17..48
    return {
      prompt: `Grown-Up PIN Reset Check: What is (${a} × ${b}) − ${c}?`,
      answer: a * b - c,
      requiredPhrase: 'RESET PIN',
      isReset: true,
    };
  }

  function verifyAdultAnswer(challenge, userInput) {
    if (!challenge || typeof challenge.answer !== 'number') return false;
    const n = Number(String(userInput || '').trim());
    return Number.isFinite(n) && n === challenge.answer;
  }

  function verifyPinResetConfirmation(challenge, userInput, confirmPhrase, acknowledged) {
    if (!verifyAdultAnswer(challenge, userInput)) {
      return { ok: false, error: 'Check the grown-up calculation and try again.' };
    }
    const expected = (challenge && challenge.requiredPhrase) || 'RESET PIN';
    const cleanPhrase = String(confirmPhrase || '').trim().replace(/\s+/g, ' ').toUpperCase();
    if (cleanPhrase !== expected) {
      return { ok: false, error: `Please type "${expected}" to confirm replacing the old PIN.` };
    }
    if (acknowledged === false) {
      return { ok: false, error: 'Please tick the parent confirmation box before replacing the PIN.' };
    }
    return { ok: true };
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
    const weakFacts = math && math.getWeakFacts ? math.getWeakFacts(null, 'all') : [];

    let totalCorrect = 0;
    let totalMisses = 0;
    const factValues = Object.values(factStats);
    factValues.forEach((f) => {
      totalCorrect += f.correct || 0;
      totalMisses += f.misses || 0;
    });
    ['divide', 'add', 'sub'].forEach((mk) => {
      const bm = mastery[mk];
      if (bm && (bm.attempts || 0) > 0) {
        totalCorrect += bm.answeredCorrect || 0;
        totalMisses += bm.misses || 0;
      }
    });
    if (totalCorrect === 0 && totalMisses === 0) {
      // Fallback only if real recorded attempts exist on per-table mastery entries
      for (let m = 1; m <= 10; m++) {
        const rs = mastery[`x${m}`];
        if (rs && (rs.attempts || 0) > 0) {
          totalCorrect += rs.answeredCorrect || 0;
          totalMisses += rs.misses || 0;
        }
      }
    }

    const totalAttempts = totalCorrect + totalMisses;
    const accuracyPct = totalAttempts > 0 ? Math.round((totalCorrect / totalAttempts) * 100) : null;
    const hasExplicitAttempts = Object.values(mastery).some((entry) => entry && (entry.attempts || 0) > 0);

    const tables = [];
    for (let m = 1; m <= 10; m++) {
      const ruleKey = `x${m}`;
      const rStat = mastery[ruleKey] || { correct: 0, misses: 0, stars: 0, attempts: 0, answeredCorrect: 0 };
      const sessionStars = (sessProg.starsBySession && sessProg.starsBySession[m]) || 0;
      const bestStars = Math.max(sessionStars, rStat.stars || 0);

      let tCorrect = 0;
      let tMisses = 0;
      if ((rStat.attempts || 0) > 0) {
        tCorrect = rStat.answeredCorrect || 0;
        tMisses = rStat.misses || 0;
      } else if (!hasExplicitAttempts && (rStat.correct > 0 || rStat.misses > 0)) {
        // Legacy save fallback (pre-attempts field): only count real factStats when this table was actually played
        factValues.forEach((f) => {
          if (f.a === m || f.b === m) {
            tCorrect += f.correct || 0;
            tMisses += f.misses || 0;
          }
        });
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
        attempts: tTotal,
        correct: tCorrect,
        misses: tMisses,
        accuracyPct: tAcc,
        status,
      });
    }

    const totalSessionStars = math && math.getTotalSessionStars ? math.getTotalSessionStars() : 0;
    const colSum = col ? col.getSummary() : { discovered: 0, total: 0, shinyCount: 0 };
    const dailySt = daily ? daily.syncForToday() : { streak: 0, questProgress: 0, questTarget: 6 };

    const buildModeAccuracy = (modeKey) => {
      const bm = mastery[modeKey] || {};
      const attempts = bm.attempts || 0;
      const correct = bm.answeredCorrect || 0;
      const misses = bm.misses || 0;
      return {
        attempts,
        correct,
        misses,
        accuracyPct: attempts > 0 ? Math.round((correct / attempts) * 100) : null,
      };
    };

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
      const acc = buildModeAccuracy(modeKey);
      return {
        mode: modeKey,
        stars,
        maxStars: 30,
        completedLevels,
        unlockedMax: p.unlockedMax || 1,
        starsBySession: Object.assign({}, starsMap),
        attempts: acc.attempts,
        correct: acc.correct,
        misses: acc.misses,
        accuracyPct: acc.accuracyPct,
      };
    };

    const divideAcc = buildModeAccuracy('divide');

    // British English Spelling progress (strictly isolated from Math accuracy)
    const store = getStorage();
    const rawSpell = store && store.getSave ? (store.getSave().spelling || {}) : {};
    const wordStats = rawSpell.wordStats && typeof rawSpell.wordStats === 'object' ? rawSpell.wordStats : {};
    let spellCorrect = 0;
    let spellMisses = 0;
    let spellMastered = 0;
    const trickyWords = [];
    Object.keys(wordStats).forEach((wKey) => {
      const ws = wordStats[wKey];
      if (!ws) return;
      const c = Number(ws.correct) || 0;
      const m = Number(ws.misses || ws.wrong) || 0;
      spellCorrect += c;
      spellMisses += m;
      if (c >= 2 && (ws.streak || 0) >= 2) spellMastered += 1;
      if (m > 0) trickyWords.push({ word: String(wKey).toUpperCase(), correct: c, misses: m });
    });
    trickyWords.sort((a, b) => (b.misses - a.misses) || (a.correct - b.correct));
    const spellAttempts = spellCorrect + spellMisses;
    const spelling = {
      subjectMode: rawSpell.subjectMode || 'mix',
      totalAnswered: Math.max(Number(rawSpell.totalAnswered) || 0, spellCorrect),
      attempts: spellAttempts,
      correct: spellCorrect,
      misses: spellMisses,
      accuracyPct: spellAttempts > 0 ? Math.round((spellCorrect / spellAttempts) * 100) : null,
      wordsPracticed: Object.keys(wordStats).length,
      masteredCount: spellMastered,
      trickyWords: trickyWords.slice(0, 8),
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
      divide: divideAcc,
      addSub: {
        add: buildAddSubSummary('add'),
        sub: buildAddSubSummary('sub'),
      },
      weakFacts: weakFacts.slice(0, 10),
      spelling,
      unlockAll: !!sessProg.unlockAll,
    };
  }

  return {
    getParentState,
    hasCustomPin,
    generateAdultChallenge,
    generatePinResetChallenge,
    verifyAdultAnswer,
    verifyPinResetConfirmation,
    verifyPin,
    setPin,
    addPlaySeconds,
    recordSessionComplete,
    formatDuration,
    buildReport,
  };
})();
