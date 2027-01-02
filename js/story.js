/* ============================================================================
   js/story.js — Short kid story quest chain with Owl Sage & Sparky.
   Progress is derived from play the child already does (solving, defeating,
   finishing maps, collecting cards) — no extra grind, no punishment, and
   rewards are claimed one friendly step at a time.
   ============================================================================ */
window.StarlightStory = (function () {
  'use strict';

  const QUESTS = [
    {
      id: 'owl_wake_sparky',
      npc: 'owl',
      npcName: 'Owl Sage',
      icon: '🦉',
      title: 'Wake Up, Sparky!',
      story: 'Owl Sage: “Sparky is sleepy. Solve 3 math spells to wake him with starlight!”',
      goalLabel: 'Solve 3 math spells',
      metric: 'solves',
      target: 3,
      coins: 10,
      starCards: 0,
    },
    {
      id: 'sparky_first_friends',
      npc: 'sparky',
      npcName: 'Sparky',
      icon: '🐉',
      title: 'Sparky Says Hello',
      story: 'Sparky: “Let’s meet the meadow critters! Win 3 battles together.”',
      goalLabel: 'Win 3 battles',
      metric: 'defeats',
      target: 3,
      coins: 15,
      starCards: 0,
    },
    {
      id: 'owl_first_map',
      npc: 'owl',
      npcName: 'Owl Sage',
      icon: '🦉',
      title: 'Finish a Map Quest',
      story: 'Owl Sage: “Follow the clues, clear every stage, and finish 1 whole map quest.”',
      goalLabel: 'Finish 1 map quest',
      metric: 'maps',
      target: 1,
      coins: 20,
      starCards: 1,
    },
    {
      id: 'sparky_card_hunt',
      npc: 'sparky',
      npcName: 'Sparky',
      icon: '🐉',
      title: 'Card Treasure Hunt',
      story: 'Sparky: “Monster cards are shiny! Collect 2 different cards for your Album.”',
      goalLabel: 'Collect 2 monster cards',
      metric: 'cards',
      target: 2,
      coins: 25,
      starCards: 0,
    },
    {
      id: 'owl_star_spells',
      npc: 'owl',
      npcName: 'Owl Sage',
      icon: '🦉',
      title: 'Star Spell Practice',
      story: 'Owl Sage: “You are getting clever! Solve 15 math spells in total.”',
      goalLabel: 'Solve 15 math spells',
      metric: 'solves',
      target: 15,
      coins: 30,
      starCards: 1,
    },
    {
      id: 'sparky_hero_day',
      npc: 'sparky',
      npcName: 'Sparky',
      icon: '🐉',
      title: 'Hero of the Meadow',
      story: 'Sparky: “One more adventure! Win 10 battles and the meadow will cheer for you.”',
      goalLabel: 'Win 10 battles',
      metric: 'defeats',
      target: 10,
      coins: 40,
      starCards: 2,
    },
    // ================= CHAPTER 2: STARLIGHT WORLD EXPEDITION =================
    {
      id: 'owl_arctic_voyage',
      chapter: 2,
      npc: 'owl',
      npcName: 'Owl Sage',
      icon: '🦉',
      title: 'Ch.2: Snowy Horizons',
      story: 'Owl Sage: “Beyond Windmill Meadow lie snowy lands! Finish 2 map quests to unlock more wonders.”',
      goalLabel: 'Finish 2 map quests',
      metric: 'maps',
      target: 2,
      coins: 35,
      starCards: 1,
    },
    {
      id: 'sparky_card_collector',
      chapter: 2,
      npc: 'sparky',
      npcName: 'Sparky',
      icon: '🐉',
      title: 'Ch.2: Shiny Album',
      story: 'Sparky: “Our Monster Album is filling up! Collect 6 different monster cards.”',
      goalLabel: 'Collect 6 monster cards',
      metric: 'cards',
      target: 6,
      coins: 40,
      starCards: 1,
    },
    {
      id: 'owl_clever_scholar',
      chapter: 2,
      npc: 'owl',
      npcName: 'Owl Sage',
      icon: '🦉',
      title: 'Ch.2: Wise Spellcaster',
      story: 'Owl Sage: “Your brain sparkles brighter every day! Solve 35 spells in total.”',
      goalLabel: 'Solve 35 spells',
      metric: 'solves',
      target: 35,
      coins: 45,
      starCards: 1,
    },
    {
      id: 'sparky_forest_champion',
      chapter: 2,
      npc: 'sparky',
      npcName: 'Sparky',
      icon: '🐉',
      title: 'Ch.2: Brave Adventurer',
      story: 'Sparky: “Let’s bounce through forests and caves! Win 25 battles with your buddies.”',
      goalLabel: 'Win 25 battles',
      metric: 'defeats',
      target: 25,
      coins: 50,
      starCards: 1,
    },
    {
      id: 'owl_world_traveller',
      chapter: 2,
      npc: 'owl',
      npcName: 'Owl Sage',
      icon: '🦉',
      title: 'Ch.2: Starlight Traveller',
      story: 'Owl Sage: “From frosty bridges to crystal halls — finish 4 map quests!”',
      goalLabel: 'Finish 4 map quests',
      metric: 'maps',
      target: 4,
      coins: 60,
      starCards: 2,
    },
    {
      id: 'sparky_starlight_legend',
      chapter: 2,
      npc: 'sparky',
      npcName: 'Sparky',
      icon: '🐉',
      title: 'Ch.2: Legend of the Stars',
      story: 'Sparky: “We are true Starlight legends! Collect 12 different monster cards.”',
      goalLabel: 'Collect 12 monster cards',
      metric: 'cards',
      target: 12,
      coins: 80,
      starCards: 3,
    },
  ];

  function getStorage() {
    return typeof window !== 'undefined' && window.StarlightStorage
      ? window.StarlightStorage
      : null;
  }

  function metricsFromSave(save) {
    const s = save || {};
    const monsters = (s.collection && s.collection.monsters) || {};
    let defeats = 0;
    let cards = 0;
    Object.keys(monsters).forEach((key) => {
      const entry = monsters[key] || {};
      defeats += Math.max(0, Number(entry.defeated) || 0);
      if (entry.cardOwned || (Number(entry.defeated) || 0) > 0 && entry.cardOwned !== false) {
        // Pre-v5 saves owned the card on first defeat; storage sanitizes
        // cardOwned, so this stays a simple owned-card count.
        if (entry.cardOwned) cards += 1;
      }
    });
    const starsBySession = (s.math && s.math.sessions && s.math.sessions.starsBySession) || {};
    const totalStars = Object.keys(starsBySession).reduce(
      (sum, k) => sum + Math.max(0, Number(starsBySession[k]) || 0),
      0
    );
    const worldsClearedCount = Object.keys((s.profile && s.profile.worldsCleared) || {}).length;
    const spellingAnswered = Math.max(0, Number(s.spelling && s.spelling.totalAnswered) || 0);
    return {
      solves: Math.max(0, Number(s.math && s.math.totalAnswered) || 0) + spellingAnswered,
      defeats,
      cards,
      maps: Math.max(
        Math.max(0, Number(s.parent && s.parent.sessionsCompleted) || 0),
        worldsClearedCount,
        totalStars > 0 ? 1 : 0
      ),
    };
  }

  function getState(saveOverride) {
    const store = getStorage();
    const save = saveOverride || (store ? store.getSave() : {});
    const claimed = Array.isArray(save.story && save.story.claimed)
      ? save.story.claimed.slice()
      : [];
    const metrics = metricsFromSave(save);
    const quests = QUESTS.map((q, idx) => {
      const progress = Math.min(q.target, metrics[q.metric] || 0);
      const done = progress >= q.target;
      const isClaimed = claimed.includes(q.id);
      const unlocked = idx === 0 || claimed.includes(QUESTS[idx - 1].id);
      return {
        ...q,
        index: idx,
        progress,
        done,
        claimed: isClaimed,
        unlocked,
        canClaim: unlocked && done && !isClaimed,
        current: unlocked && !isClaimed,
      };
    });
    const current = quests.find((q) => q.current) || null;
    return {
      quests,
      current,
      claimedCount: quests.filter((q) => q.claimed).length,
      total: quests.length,
      allDone: !current,
      canClaim: !!(current && current.canClaim),
      metrics,
    };
  }

  let claimInFlight = false;

  function claimCurrent(gameState, expectedQuestId) {
    if (claimInFlight) return { ok: false, duplicate: true, error: 'Reward already being claimed.' };
    const store = getStorage();
    if (!store) return { ok: false, error: 'Storage unavailable.' };
    claimInFlight = true;
    try {
      const state = getState();
      const quest = state.current;
      if (!quest) return { ok: false, error: 'All story quests are finished. Great job!' };
      if (expectedQuestId && quest.id !== expectedQuestId) {
        return { ok: false, duplicate: true, error: 'That story quest was already claimed!' };
      }
      if (!quest.canClaim) {
        return {
          ok: false,
          error: `${quest.goalLabel}: ${quest.progress}/${quest.target} — keep going!`,
          quest,
        };
      }
      // Mark claimed FIRST so rapid or re-entrant taps can never double-award coins or stars.
      let newlyClaimed = false;
      store.updateSection('story', (draft) => {
        if (!Array.isArray(draft.claimed)) draft.claimed = [];
        if (!draft.claimed.includes(quest.id)) {
          draft.claimed.push(quest.id);
          newlyClaimed = true;
        }
      });
      if (!newlyClaimed) {
        return { ok: false, duplicate: true, error: 'That story quest was already claimed!' };
      }
      const save = store.getSave();
      const curCoins = gameState && gameState.hero ? gameState.hero.coins : (save.hero.coins || 0);
      const curStars = gameState && gameState.hero ? gameState.hero.starCards : (save.hero.starCards || 0);
      const nextCoins = curCoins + quest.coins;
      const nextStars = curStars + quest.starCards;
      if (gameState && gameState.hero) {
        gameState.hero.coins = nextCoins;
        gameState.hero.starCards = nextStars;
        if (gameState.sessionStats) {
          gameState.sessionStats.coinsEarned =
            (gameState.sessionStats.coinsEarned || 0) + quest.coins;
          gameState.sessionStats.starCardsEarned =
            (gameState.sessionStats.starCardsEarned || 0) + quest.starCards;
        }
      }
      store.updateHero({ coins: nextCoins, starCards: nextStars });
      return { ok: true, quest, next: getState().current };
    } finally {
      claimInFlight = false;
    }
  }

  return { QUESTS, metricsFromSave, getState, getStatus: getState, claimCurrent };
})();
