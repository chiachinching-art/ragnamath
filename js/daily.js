/* ============================================================================
   js/daily.js — 5–10 Min Daily Quest, Gentle Streak with 1-Day Grace Protection
   & Child-Chosen Reward Goal (Persisted via StarlightStorage)
   ============================================================================ */
window.StarlightDaily = (function () {
  'use strict';

  const QUEST_TARGET = 6;

  // Kid-simple daily stars: solve 1, then 3, then 5 spells today.
  // Each star is a small coin treat the child taps to claim; missing a
  // day simply starts fresh tomorrow (streak grace is unchanged).
  const STAR_MILESTONES = [
    { at: 1, coins: 5, label: 'First Star' },
    { at: 3, coins: 10, label: 'Super Star' },
    { at: 5, coins: 15, label: 'Mega Star' },
  ];

  function starState(progress, starClaims) {
    const claims = Array.isArray(starClaims) ? starClaims.map(Number) : [];
    const milestones = STAR_MILESTONES.map((m) => ({
      ...m,
      reached: progress >= m.at,
      claimed: claims.includes(m.at),
      canClaim: progress >= m.at && !claims.includes(m.at),
    }));
    return {
      milestones,
      starsEarned: milestones.filter((m) => m.reached).length,
      starsClaimed: milestones.filter((m) => m.claimed).length,
      nextAt: (milestones.find((m) => !m.reached) || {}).at || null,
      canClaimStar: milestones.some((m) => m.canClaim),
    };
  }

  const REWARD_OPTIONS = [
    {
      id: 'coins',
      icon: '🪙',
      title: 'Treasure Pouch',
      label: '+50 Gold Coins',
      desc: 'Save up faster for capes, swords, or Sparky styles!',
      coins: 50,
      wands: 0,
      starCards: 0,
    },
    {
      id: 'wands',
      icon: '🪄',
      title: 'Helper Wands',
      label: '+2 Star Wands & +15 Coins',
      desc: 'Two 50/50 Star Wands to make tricky facts extra gentle!',
      coins: 15,
      wands: 2,
      starCards: 0,
    },
    {
      id: 'stars',
      icon: '⭐',
      title: 'Star Collector',
      label: '+3 Star Cards & +25 Coins',
      desc: 'Boost your Star Cards and earn shiny bonus gold!',
      coins: 25,
      wands: 0,
      starCards: 3,
    },
  ];

  const QUEST_THEMES = [
    { icon: '🌟', title: 'Starlight Warm-Up', desc: 'Solve spells for ⭐ at 1, 3 and 5 — big prize at 6!' },
    { icon: '❄️', title: 'Frosty Skip-Counter', desc: 'Solve spells with Sparky — ⭐ at 1, 3 and 5, big prize at 6!' },
    { icon: '🦉', title: 'Owl Sage Apprentice', desc: 'Solve spells in battle, chests, or Spellbook — ⭐ at 1, 3 and 5!' },
    { icon: '🐉', title: 'Sparky’s Daily Walk', desc: 'Solve spells to cheer up Sparky — ⭐ at 1, 3 and 5, big prize at 6!' },
  ];

  function getStorage() {
    return typeof window !== 'undefined' && window.StarlightStorage ? window.StarlightStorage : null;
  }

  function formatLocalDate(d) {
    const dt = d instanceof Date ? d : new Date();
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    const day = String(dt.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function parseDateUtcMs(dateStr) {
    if (typeof dateStr !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return null;
    const parts = dateStr.split('-').map(Number);
    return Date.UTC(parts[0], parts[1] - 1, parts[2]);
  }

  function daysBetween(dateA, dateB) {
    const msA = parseDateUtcMs(dateA);
    const msB = parseDateUtcMs(dateB);
    if (msA == null || msB == null) return null;
    return Math.round((msB - msA) / 86400000);
  }

  function addDays(dateStr, delta) {
    const ms = parseDateUtcMs(dateStr);
    if (ms == null) return null;
    const d = new Date(ms + delta * 86400000);
    const y = d.getUTCFullYear();
    const m = String(d.getUTCMonth() + 1).padStart(2, '0');
    const day = String(d.getUTCDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function getThemeForDate(todayStr) {
    const ms = parseDateUtcMs(todayStr) || 0;
    const dayIdx = Math.abs(Math.floor(ms / 86400000)) % QUEST_THEMES.length;
    return QUEST_THEMES[dayIdx];
  }

  function getRewardOption(id) {
    return REWARD_OPTIONS.find((r) => r.id === id) || REWARD_OPTIONS[0];
  }

  function syncForToday(todayOverride) {
    const today = todayOverride || formatLocalDate();
    const store = getStorage();
    if (!store) {
      return {
        today,
        streak: 0,
        lastPlayedDate: null,
        graceUsedDate: null,
        questDate: today,
        questProgress: 0,
        questTarget: QUEST_TARGET,
        questClaimed: false,
        rewardChoice: 'coins',
        canClaim: false,
        stars: starState(0, []),
        graceAvailable: true,
        theme: getThemeForDate(today),
      };
    }

    const cur = store.getSave().daily || {};
    if (cur.questDate !== today) {
      store.updateSection('daily', (draft) => {
        draft.questDate = today;
        draft.questProgress = 0;
        draft.questClaimed = false;
        draft.starClaims = [];
        if (!draft.rewardChoice) draft.rewardChoice = 'coins';
      });
    }

    const fresh = store.getSave().daily;
    const gap = fresh.lastPlayedDate ? daysBetween(fresh.lastPlayedDate, today) : 0;
    const effectiveStreak =
      !fresh.lastPlayedDate
        ? 0
        : gap <= 2
        ? fresh.streak || 0
        : 0;
    const graceActiveToday = gap === 2 && (fresh.streak || 0) > 0;

    return {
      today,
      streak: effectiveStreak,
      storedStreak: fresh.streak || 0,
      lastPlayedDate: fresh.lastPlayedDate,
      graceUsedDate: fresh.graceUsedDate,
      graceActiveToday,
      questDate: fresh.questDate || today,
      questProgress: Math.min(QUEST_TARGET, fresh.questProgress || 0),
      questTarget: QUEST_TARGET,
      questClaimed: !!fresh.questClaimed,
      rewardChoice: fresh.rewardChoice || 'coins',
      canClaim: (fresh.questProgress || 0) >= QUEST_TARGET && !fresh.questClaimed,
      stars: starState(Math.min(QUEST_TARGET, fresh.questProgress || 0), fresh.starClaims),
      theme: getThemeForDate(today),
    };
  }

  function setRewardChoice(choiceId) {
    const opt = getRewardOption(choiceId);
    const store = getStorage();
    if (store) {
      store.updateSection('daily', (draft) => {
        draft.rewardChoice = opt.id;
      });
    }
    return opt;
  }

  function recordMathSolve(amount, todayOverride) {
    const inc = Math.max(1, Math.round(amount || 1));
    const today = todayOverride || formatLocalDate();
    const store = getStorage();
    if (!store) return { progress: inc, target: QUEST_TARGET, justCompleted: false, graceUsed: false };

    // Ensure today's quest slot is fresh first
    syncForToday(today);

    let justCompleted = false;
    let graceUsed = false;
    let nextProgress = 0;
    let nextStreak = 1;

    store.updateSection('daily', (draft) => {
      const prevProg = draft.questProgress || 0;
      nextProgress = Math.min(QUEST_TARGET, prevProg + inc);
      draft.questProgress = nextProgress;
      draft.questDate = today;
      if (prevProg < QUEST_TARGET && nextProgress >= QUEST_TARGET && !draft.questClaimed) {
        justCompleted = true;
      }

      if (draft.lastPlayedDate !== today) {
        const gap = draft.lastPlayedDate ? daysBetween(draft.lastPlayedDate, today) : null;
        if (gap === null || gap <= 0) {
          draft.streak = Math.max(1, draft.streak || 0);
        } else if (gap === 1) {
          draft.streak = (draft.streak || 0) + 1;
        } else if (gap === 2) {
          // Gentle 1-day Grace Day protection!
          const missedDay = addDays(today, -1);
          draft.streak = (draft.streak || 0) + 1;
          draft.graceUsedDate = missedDay;
          graceUsed = true;
        } else {
          // Friendly fresh start after 2+ missed days
          draft.streak = 1;
        }
        draft.lastPlayedDate = today;
      }
      nextStreak = draft.streak;
    });

    const after = store.getSave().daily || {};
    return {
      progress: nextProgress,
      target: QUEST_TARGET,
      streak: nextStreak,
      justCompleted,
      graceUsed,
      stars: starState(nextProgress, after.starClaims),
    };
  }

  function claimReward(gameState, todayOverride) {
    const today = todayOverride || formatLocalDate();
    const store = getStorage();
    if (!store) return { ok: false, error: 'Storage unavailable.' };

    const status = syncForToday(today);
    if (status.questClaimed) return { ok: false, error: 'Already claimed today’s reward!' };
    if (status.questProgress < QUEST_TARGET) {
      return { ok: false, error: `Solve ${QUEST_TARGET - status.questProgress} more spells first!` };
    }

    const reward = getRewardOption(status.rewardChoice);
    const save = store.getSave();
    const curCoins = gameState && gameState.hero ? gameState.hero.coins : save.hero.coins || 0;
    const curStars = gameState && gameState.hero ? gameState.hero.starCards : save.hero.starCards || 0;

    const nextCoins = curCoins + reward.coins;
    const nextStars = curStars + reward.starCards;

    if (gameState && gameState.hero) {
      gameState.hero.coins = nextCoins;
      gameState.hero.starCards = nextStars;
      if (gameState.sessionStats) {
        gameState.sessionStats.coinsEarned =
          (gameState.sessionStats.coinsEarned || 0) + reward.coins;
        gameState.sessionStats.starCardsEarned =
          (gameState.sessionStats.starCardsEarned || 0) + reward.starCards;
      }
    }
    store.updateHero({ coins: nextCoins, starCards: nextStars });

    if (reward.wands > 0) {
      store.updateSection('shop', (draft) => {
        if (!draft.consumables) draft.consumables = { fiftyFifty: 0 };
        draft.consumables.fiftyFifty = (draft.consumables.fiftyFifty || 0) + reward.wands;
      });
    }

    store.updateSection('daily', (draft) => {
      draft.questClaimed = true;
    });

    return {
      ok: true,
      reward,
      streak: status.streak,
    };
  }

  function claimStar(at, gameState, todayOverride) {
    const today = todayOverride || formatLocalDate();
    const store = getStorage();
    if (!store) return { ok: false, error: 'Storage unavailable.' };
    const status = syncForToday(today);
    const milestone = status.stars.milestones.find((m) => m.at === Number(at));
    if (!milestone) return { ok: false, error: 'That star is not on today’s path.' };
    if (milestone.claimed) return { ok: false, error: 'You already claimed that star today!' };
    if (!milestone.reached) {
      return { ok: false, error: `Solve ${milestone.at - status.questProgress} more spell(s) for this star!` };
    }
    const save = store.getSave();
    const curCoins = gameState && gameState.hero ? gameState.hero.coins : save.hero.coins || 0;
    const nextCoins = curCoins + milestone.coins;
    if (gameState && gameState.hero) {
      gameState.hero.coins = nextCoins;
      if (gameState.sessionStats) {
        gameState.sessionStats.coinsEarned =
          (gameState.sessionStats.coinsEarned || 0) + milestone.coins;
      }
    }
    store.updateHero({ coins: nextCoins });
    store.updateSection('daily', (draft) => {
      if (!Array.isArray(draft.starClaims)) draft.starClaims = [];
      if (!draft.starClaims.includes(milestone.at)) draft.starClaims.push(milestone.at);
    });
    return { ok: true, milestone, stars: syncForToday(today).stars };
  }

  return {
    QUEST_TARGET,
    STAR_MILESTONES,
    starState,
    claimStar,
    REWARD_OPTIONS,
    formatLocalDate,
    daysBetween,
    syncForToday,
    setRewardChoice,
    recordMathSolve,
    claimReward,
  };
})();
