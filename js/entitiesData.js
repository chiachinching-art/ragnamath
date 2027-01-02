/* ============================================================================
   js/entitiesData.js — Static Tables, Hero Classes, Skill Configs & Pure Helpers
   Part of StarlightEntities (loaded before js/entities.js)
   ============================================================================ */
(function () {
  'use strict';

  let _nextId = 1;
  function nextId() {
    return _nextId++;
  }

  const HERO_ATTACK_POSE_DURATION = 0.95;

  const FINISHER_STYLES = [
    { key: 'strike', title: '⚡ STAR LIGHTNING FINISHER!', color: '#6ee6ff', beam: '#73e8ff' },
    { key: 'bash', title: '🔥 PHOENIX FIRE FINISHER!', color: '#ffae3b', beam: '#ff9633' },
    { key: 'rainbow', title: '🌈 RAINBOW NOVA FINISHER!', color: '#ff82eb', beam: '#ffe85c' },
  ];

  const SIGNATURE_FINISHERS = {
    knight: {
      title: '⭐ STAR CROSS-SLASH!',
      bgA: '#ffcf38',
      bgB: '#46ccff',
      text: '#3c1a04',
      border: '#fff7ba',
      dimColor: 'rgba(18, 14, 42, 0.38)',
    },
    jade_brawler: {
      title: '💚 EMERALD SKY-DROP!',
      bgA: '#3ee882',
      bgB: '#ffe252',
      text: '#14381a',
      border: '#dcffe9',
      dimColor: 'rgba(14, 28, 22, 0.36)',
      groundVfx: 'vfx_emerald_crater',
    },
    sunstone_artificer: {
      title: '☀️ SOLAR CANNON!',
      bgA: '#ff8524',
      bgB: '#ffe85c',
      text: '#421604',
      border: '#fff4c2',
      dimColor: 'rgba(34, 16, 10, 0.38)',
    },
    silk_ranger: {
      title: '🎀 RIBBON SPIRAL!',
      bgA: '#ff64b4',
      bgB: '#5ee8ff',
      text: '#3b102f',
      border: '#ffe3f5',
      dimColor: 'rgba(30, 12, 34, 0.36)',
    },
    astral_mystic: {
      title: '✨ CONSTELLATION NOVA!',
      bgA: '#6448ff',
      bgB: '#ffcf48',
      text: '#ffffff',
      border: '#ffe9a3',
      dimColor: 'rgba(12, 10, 42, 0.54)',
      starrySky: true,
      groundVfx: 'vfx_constellation_sigil',
    },
  };

  const SHARED_SKILL_GCD = 5.0;

  const HEAL_SKILL_INFO = {
    id: 'heal',
    key: '2',
    name: 'HEAL',
    fullName: 'Heart Heal',
    emoji: '💚',
    cooldown: 14.0,
    color: '#4de880',
    effectTag: '💚 +40% Hearts',
    kidTip: 'Answer 1 quick question to refill your hearts whenever you feel low!',
    desc: 'Solve 1 quick question to restore +40% HP (even more if you answer fast!).',
  };

  const ACTION_SKILLS = [
    {
      id: 'frost_dash',
      key: '3',
      name: 'FROST',
      fullName: 'Frost Dash',
      emoji: '❄️',
      unlockMap: 2,
      unlockBiomeName: 'Arctic Pairs',
      cooldown: 15.0,
      color: '#6ce8ff',
      effectTag: '❄️ Slows BLOCK Bar',
      kidTip: 'Freezes the monster in ice so the BLOCK bar moves super slow!',
      desc: 'Icy dash + chill that slows the Counter Timing Bar so blocking is super easy!',
    },
    {
      id: 'star_whirlwind',
      key: '4',
      name: 'SPIN',
      fullName: 'Star Whirlwind',
      emoji: '🌪️',
      unlockMap: 3,
      unlockBiomeName: 'Mushroom Forest',
      cooldown: 18.0,
      color: '#7cff8f',
      effectTag: '✨ Wide Gold + 3🪙',
      kidTip: 'Spins like a tornado! Extra gold coins + a huge gold BLOCK zone!',
      desc: '360° whirlwind smashing crates, +3 bonus coins & widens the BLOCK sweet spot!',
    },
    {
      id: 'prism_beam',
      key: '5',
      name: 'BEAM',
      fullName: 'Prism Beam',
      emoji: '💎',
      unlockMap: 4,
      unlockBiomeName: 'Crystal Cave',
      cooldown: 24.0,
      color: '#d48aff',
      effectTag: '💫 Stuns Monster',
      kidTip: 'Zaps a laser that stuns the monster with dizzy stars — it skips its turn!',
      desc: 'Long-range laser that stuns the monster so it skips its fight-back!',
    },
    {
      id: 'dragon_meteor',
      key: '6',
      name: 'METEOR',
      fullName: 'Dragon Meteor',
      emoji: '☄️',
      unlockMap: 5,
      unlockBiomeName: 'Dragon Castle',
      cooldown: 28.0,
      color: '#ff9c38',
      effectTag: '☄️ Super KO Blast',
      kidTip: 'Drops flaming meteors from the sky to KO big monsters in 1 giant blast!',
      desc: 'Double-power sky finisher that one-shots 2-hit heavy monsters & blasts Bosses!',
    },
  ];

  const CLASS_SKILLS = {
    knight: {
      id: 'star_guard',
      shortName: 'GUARD',
      fullName: 'Star Guard',
      emoji: '🛡️',
      color: '#5ecbff',
      cooldown: 20.0,
      effectTag: '🛡️ Auto-Block + 1🪙',
      kidTip: 'Raises a golden star-shield bubble that auto-blocks the next hit and bursts for +1 bonus coin!',
      desc: 'Golden star-shield bubble that blocks the next strike with a Counter-Spark and +1 bonus coin!',
    },
    silk_ranger: {
      id: 'silk_trap',
      shortName: 'TRAP',
      fullName: 'Silk Trap',
      emoji: '🕸️',
      color: '#f272ad',
      cooldown: 20.0,
      effectTag: '🕸️ Slows Bar + Coins',
      kidTip: 'Zips a bright pink-and-white silk net onto the monster\'s feet so the BLOCK bar slows way down!',
      desc: 'Pink-and-white silk net that tangles the monster\'s feet, slows the Timing Bar and pulls nearby coins!',
    },
    astral_mystic: {
      id: 'portal_nova',
      shortName: 'NOVA',
      fullName: 'Portal Nova',
      emoji: '🌀',
      color: '#ffd966',
      cooldown: 20.0,
      effectTag: '🌀 Wide & Slow Gold',
      kidTip: 'Opens a swirling starry portal that widens the gold BLOCK zone and gently slows the bar!',
      desc: 'Swirling starry portal that widens the Gold Block zone and gently slows the timing bar!',
    },
    sunstone_artificer: {
      id: 'star_volley',
      shortName: 'VOLLEY',
      fullName: 'Star Volley',
      emoji: '🌟',
      color: '#ffad38',
      cooldown: 20.0,
      effectTag: '💖 +15% HP Heal',
      kidTip: 'Fires 3 golden sun-rockets from his shoulder cannon and heals +15% HP with warm sparkles!',
      desc: 'Fires 3 mini golden sun-rockets from his shoulder cannon and restores +15% HP!',
    },
    jade_brawler: {
      id: 'titan_smash',
      shortName: 'SMASH',
      fullName: 'Titan Smash',
      emoji: '💥',
      color: '#56e88d',
      cooldown: 20.0,
      effectTag: '💫 Dizzy + Bonus 🪙',
      kidTip: 'Smashes an emerald crater under the monster to dizzy it for an easy wide BLOCK + bonus coins!',
      desc: 'Heavy emerald crater slam that dizzies monsters for an easy counter + bonus coins!',
    },
  };

  const BOSS_TAUNTS = {
    intro: 'Heh! Crack my Crystal Shield!',
    phase1Hits: ['Whoa! My shield is wobbling!', 'Hey! Stop skip-counting so fast!', 'Oof! Almost cracked!'],
    phase2Start: 'WHOA! Phase 2 — Golden Crown Power!',
    phase2Hits: ['My golden crown is shaking!', 'No way! You are a math hero!', 'Aaaah! Final hit incoming!'],
  };

  // Playful British English one-line intro banter for Stage 5 Mini-Bosses & Stage 10 Final Bosses
  const BOSS_INTRO_BANTER = {
    windmill_meadow: {
      miniBoss: 'Hiya, hero! Ready for a sunny warm-up?',
      finalBoss: 'The meadow crown is mine — show me your best!',
    },
    arctic_pairs: {
      miniBoss: 'Brrr! Ready to dodge my chilly snowballs?',
      finalBoss: 'Roar! Think you can melt my icy crown?',
    },
    mushroom_forest: {
      miniBoss: "Boing! Bet you can't bounce past me!",
      finalBoss: 'My bouncy woods are tough — ready to rumble?',
    },
    crystal_cave: {
      miniBoss: 'Sparkle! Can you crack my crystal riddle?',
      finalBoss: "My gems shine bright — let's see your magic!",
    },
    dragon_castle: {
      miniBoss: 'Halt! Only brave star heroes pass this gate!',
      finalBoss: 'A royal challenger! Show me all your star power!',
    },
  };

  function getBossIntroBanter(biomeId, isFinalBoss) {
    const entry = BOSS_INTRO_BANTER[biomeId] || BOSS_INTRO_BANTER.windmill_meadow;
    return isFinalBoss ? entry.finalBoss : entry.miniBoss;
  }

  const HERO_EMOTES = ['❤️', '⭐', '👍', '🎉', '💧'];

  const HERO_CLASSES = [
    {
      id: 'knight',
      name: 'Star Knight',
      sprite: 'hero_swordsman',
      icon: '⚔️',
      role: 'Balanced Blade',
      perkSummary: '-20% skill cooldowns · +1 finisher coin',
      accentColor: '#4eb8ff',
      skillCooldownMult: 0.8,
      finisherCoinBonus: 1,
      speedPct: 0,
      magnetRadius: 0.15,
      fastAnswerBonus: 0,
      feverDuration: 18,
      hitReach: 0.16,
      autoMagnetStarsApples: false,
      crateDamage: 25,
      crateShockwaveRadius: 0,
      extraShake: 0,
    },
    {
      id: 'silk_ranger',
      name: 'Silk Ranger',
      sprite: 'hero_silk_ranger',
      icon: '🎀',
      role: 'Swift Scout',
      perkSummary: '+15% walk speed · 2× coin magnet',
      accentColor: '#f272ad',
      skillCooldownMult: 1.0,
      finisherCoinBonus: 0,
      speedPct: 15,
      magnetRadius: 0.28,
      fastAnswerBonus: 0,
      feverDuration: 18,
      hitReach: 0.16,
      autoMagnetStarsApples: false,
      crateDamage: 25,
      crateShockwaveRadius: 0,
      extraShake: 0,
    },
    {
      id: 'astral_mystic',
      name: 'Astral Mystic',
      sprite: 'hero_astral_mystic',
      icon: '✨',
      role: 'Star Mage',
      perkSummary: '+2 fast answer coins · 25s Fever',
      accentColor: '#ffd966',
      skillCooldownMult: 1.0,
      finisherCoinBonus: 0,
      speedPct: 0,
      magnetRadius: 0.15,
      fastAnswerBonus: 2,
      feverDuration: 25,
      hitReach: 0.16,
      autoMagnetStarsApples: false,
      crateDamage: 25,
      crateShockwaveRadius: 0,
      extraShake: 0,
    },
    {
      id: 'sunstone_artificer',
      name: 'Sunstone Artificer',
      sprite: 'hero_sunstone_artificer',
      icon: '☀️',
      role: 'Radiant Range',
      perkSummary: 'Longer HIT reach · auto-magnet stars & apples',
      accentColor: '#ffaa38',
      skillCooldownMult: 1.0,
      finisherCoinBonus: 0,
      speedPct: 0,
      magnetRadius: 0.15,
      fastAnswerBonus: 0,
      feverDuration: 18,
      hitReach: 0.23,
      autoMagnetStarsApples: true,
      crateDamage: 25,
      crateShockwaveRadius: 0,
      extraShake: 0,
    },
    {
      id: 'jade_brawler',
      name: 'Jade Brawler',
      sprite: 'hero_jade_brawler',
      icon: '💚',
      role: 'Crystal Smasher',
      perkSummary: '1-hit crate smash · crate shockwave',
      accentColor: '#5ee88d',
      skillCooldownMult: 1.0,
      finisherCoinBonus: 0,
      speedPct: 0,
      magnetRadius: 0.15,
      fastAnswerBonus: 0,
      feverDuration: 18,
      hitReach: 0.16,
      autoMagnetStarsApples: false,
      crateDamage: 50,
      crateShockwaveRadius: 0.19,
      extraShake: 4,
    },
  ];

  function getHeroClass(id) {
    return HERO_CLASSES.find((c) => c.id === id) || HERO_CLASSES[0];
  }

  function getActiveHeroClass() {
    const store = typeof window !== 'undefined' && window.StarlightStorage ? window.StarlightStorage : null;
    const savedId = store && store.getSave && store.getSave().profile ? store.getSave().profile.heroClass : 'knight';
    return getHeroClass(savedId);
  }

  function getClassSkill(classId) {
    const id = classId || getActiveHeroClass().id;
    return CLASS_SKILLS[id] || CLASS_SKILLS.knight;
  }

  let devUnlockAllSkills = false;

  function setDevUnlockAllSkills(val) {
    devUnlockAllSkills = !!val;
  }

  function isDevUnlockAllSkills() {
    return devUnlockAllSkills;
  }

  function getSkillById(skillId) {
    return ACTION_SKILLS.find((s) => s.id === skillId) || null;
  }

  function isClassSkillUnlocked(state) {
    if (devUnlockAllSkills) return true;
    if (state && state.devSandboxBoss) return true;
    const Coop = typeof window !== 'undefined' ? window.StarlightCoop : null;
    if (Coop && Coop.isInCoop && Coop.isInCoop()) return true;
    const MathEngine = typeof window !== 'undefined' ? window.StarlightMath : null;
    const prog = MathEngine && MathEngine.getSessionProgress ? MathEngine.getSessionProgress() : null;
    if (prog && (prog.unlockAll || (prog.totalStars || 0) > 0 || (prog.unlockedMax || 1) > 1)) return true;
    const Store = typeof window !== 'undefined' ? window.StarlightStorage : null;
    const save = Store && Store.getSave ? Store.getSave() : null;
    const prof = (save && save.profile) || {};
    const g = prof.guidesSeen;
    if (g && typeof g === 'object') {
      if (g.classSkill) return true;
      if (g.classSkills && typeof g.classSkills === 'object') {
        const vals = Object.values(g.classSkills);
        if (vals.some(Boolean)) return true;
      }
    }
    if (save && save.parent && (Number(save.parent.sessionsCompleted) || 0) > 0) return true;
    if (state && state.biomeId && state.biomeId !== 'windmill_meadow') return true;
    if (state && state.mission && Number(state.mission.stageIndex) >= 1) return true;
    return false;
  }

  function isSkillUnlocked(skillId, state) {
    const sk = getSkillById(skillId);
    if (!sk) return false;
    if (devUnlockAllSkills) return true;
    const MathEngine = typeof window !== 'undefined' ? window.StarlightMath : null;
    const prog = MathEngine && MathEngine.getSessionProgress ? MathEngine.getSessionProgress() : null;
    if (prog && prog.unlockAll) return true;
    if (prog && (prog.unlockedMax || 1) >= sk.unlockMap) return true;
    if (state && state.biome && (state.biome.order || 1) >= sk.unlockMap) return true;
    // Fallbacks: biomeId alone (state.biome may be a fallback def), the
    // skill's biome being unlocked by mastery stars, or playing its table.
    const orderByBiomeId = { windmill_meadow: 1, arctic_pairs: 2, mushroom_forest: 3, crystal_cave: 4, dragon_castle: 5 };
    if (state && (orderByBiomeId[state.biomeId] || 0) >= sk.unlockMap) return true;
    if (state && state.mission && (state.mission.multiplier || 1) >= sk.unlockMap &&
        (orderByBiomeId[state.biomeId] || 1) >= sk.unlockMap) return true;
    if (MathEngine && MathEngine.isBiomeUnlocked) {
      const biomeIdByOrder = { 2: 'arctic_pairs', 3: 'mushroom_forest', 4: 'crystal_cave', 5: 'dragon_castle' };
      if (biomeIdByOrder[sk.unlockMap] && MathEngine.isBiomeUnlocked(biomeIdByOrder[sk.unlockMap])) return true;
    }
    return false;
  }

  function dist(ax, ay, bx, by) {
    return Math.hypot(bx - ax, by - ay);
  }

  function createSessionStats(raw) {
    const src = raw && typeof raw === 'object' ? raw : {};
    const num = (key) => Math.max(0, Math.round(Number(src[key]) || 0));
    return {
      coinsEarned: num('coinsEarned'),
      speedBonusCoins: num('speedBonusCoins'),
      starCardsEarned: num('starCardsEarned'),
      monstersDefeated: num('monstersDefeated'),
      cardsCollected: num('cardsCollected'),
      newCards: num('newCards'),
      duplicateCards: num('duplicateCards'),
      cardNames: Array.isArray(src.cardNames)
        ? src.cardNames.map((n) => String(n).slice(0, 48)).filter(Boolean).slice(-12)
        : [],
      correctAnswers: num('correctAnswers'),
      fastAnswers: num('fastAnswers'),
      hintsUsed: num('hintsUsed'),
    };
  }

  function ensureSessionStats(state) {
    if (!state.sessionStats) state.sessionStats = createSessionStats();
    return state.sessionStats;
  }

  // Faster correct answers earn a little more. A hint only caps this bonus;
  // base monster coins and progress are never reduced. Wrong guesses earn no
  // speed bonus, so thinking always beats mashing, with no other punishment.
  function calculateAnswerCoinBonus(elapsedSeconds, opts) {
    const options = opts || {};
    if ((Number(options.wrongAttempts) || 0) > 0) return 0;
    const elapsed = Math.max(0, Number(elapsedSeconds) || 0);
    let bonus = 0;
    if (elapsed <= 8) bonus = 5;
    else if (elapsed <= 16) bonus = 4;
    else if (elapsed <= 30) bonus = 3;
    else if (elapsed <= 60) bonus = 2;
    if (options.usedHint) bonus = Math.min(1, bonus);
    return bonus;
  }

  function recordSessionAnswer(state, meta) {
    if (!state) return null;
    const stats = ensureSessionStats(state);
    const info = meta || {};
    stats.correctAnswers += 1;
    if (info.usedHint) stats.hintsUsed += 1;
    const elapsed = Number(info.elapsedSeconds);
    const fast = typeof info.fast === 'boolean'
      ? info.fast
      : Number.isFinite(elapsed) && elapsed <= 16 && !info.usedHint && !(Number(info.wrongAttempts) > 0);
    if (fast) stats.fastAnswers += 1;
    return stats;
  }

  function ensureStageStats(state) {
    if (!state.stageStats || typeof state.stageStats !== 'object') {
      state.stageStats = { critters: 0, coins: 0, cards: 0 };
    }
    return state.stageStats;
  }

  const MONSTER_STRENGTH_TIERS = {
    acorn: 1,
    turnip: 2,
    bramble_boar: 2,
    tortoise: 3,
    elder_tortoise: 3,
    penguin: 1,
    seal: 2,
    yeti_cub: 2,
    fox: 3,
    polar_bear: 3,
    firefly: 1,
    frog: 2,
    moss_beetle: 2,
    snail: 3,
    boss_mushroom_king: 3,
    cave_bat: 1,
    crystal_mole: 2,
    quartz_crab: 2,
    crystal_golem: 3,
    boss_crystal_wyrm: 3,
    knight_slime: 1,
    baby_wyvern: 2,
    ember_hound: 2,
    stone_guardian: 3,
    boss_dragon_lord: 3,
  };

  function getMonsterStrengthTier(monsterOrId, isBoss) {
    const bossFlag = !!(isBoss || (monsterOrId && typeof monsterOrId === 'object' && (monsterOrId.isBoss || monsterOrId.isMiniBoss)));
    if (bossFlag) return 3;
    const id = typeof monsterOrId === 'string'
      ? monsterOrId
      : (monsterOrId && (monsterOrId.monsterId || monsterOrId.id || monsterOrId.type)) || 'acorn';
    if (Object.prototype.hasOwnProperty.call(MONSTER_STRENGTH_TIERS, id)) {
      return MONSTER_STRENGTH_TIERS[id];
    }
    const beh = monsterOrId && typeof monsterOrId === 'object' ? monsterOrId.behavior : null;
    if (beh === 'charge') return 3;
    if (beh === 'wobble') return 2;
    return 1;
  }

  function getMonsterHitCap(monsterOrId, isBoss) {
    const bossFlag = !!(isBoss || (monsterOrId && typeof monsterOrId === 'object' && monsterOrId.isBoss));
    if (bossFlag) return 3;
    const tier = getMonsterStrengthTier(monsterOrId, false);
    if (tier >= 3) return 4;
    if (tier === 2) return 3;
    return 2;
  }

  // Strength-scaled hit curve: exact 1-to-1 skip-count taps up to maxTaps (Light 2 / Medium 3 / Heavy 4 / Boss 3);
  // larger answers cleanly group into maxTaps escalating skip-count strikes!
  function buildHitMilestones(step, totalGroups, targetValue, maxTaps = 3) {
    const cap = Math.max(1, Math.min(4, Math.round(Number(maxTaps) || 3)));
    const groups = Math.max(1, Math.round(totalGroups));
    if (groups <= cap) {
      const list = [];
      for (let i = 1; i <= groups; i++) list.push(i === groups ? targetValue : i * step);
      return list;
    }
    if (cap === 3) {
      const g1 = Math.floor(groups / 3);
      const g2 = Math.floor((groups - g1) / 2);
      return [g1 * step, (g1 + g2) * step, targetValue];
    }
    const list = [];
    let prev = 0;
    for (let i = 1; i < cap; i++) {
      const remainingSlots = cap - i;
      const ideal = Math.floor((groups * i) / cap);
      const cut = Math.max(prev + 1, Math.min(groups - remainingSlots, ideal));
      list.push(cut * step);
      prev = cut;
    }
    list.push(targetValue);
    return list;
  }

  function getGearStats() {
    if (typeof window !== 'undefined' && window.StarlightShop && window.StarlightShop.getGearStats) {
      return window.StarlightShop.getGearStats();
    }
    return { swordPower: 0, guard: 0, damageReductionPct: 0, speedPct: 0, maxHpBonus: 0, petPower: 1, gearTier: 0 };
  }

  function getEquippedCardInfo() {
    if (typeof window !== 'undefined' && window.StarlightCollection && window.StarlightCollection.getEquippedCardInfo) {
      return window.StarlightCollection.getEquippedCardInfo();
    }
    return null;
  }

  function getEquippedCardPerk() {
    const info = getEquippedCardInfo();
    return info && info.perk ? info.perk : null;
  }

  function getActivePetFriendship() {
    if (typeof window !== 'undefined' && window.StarlightShop && window.StarlightShop.getPetFriendship) {
      return window.StarlightShop.getPetFriendship();
    }
    return { treats: 0, meter: 0, maxMeter: 5, tier: 0, title: 'New Pal', hasGoldenGlow: false, hasCrown: false, hasSpecialCheer: false };
  }

  function getActiveHeroSpriteKey() {
    const Assets = typeof window !== 'undefined' ? window.StarlightAssets : null;
    const cls = getActiveHeroClass();
    const atkKey = `${cls.sprite}_atk`;
    if (Assets && Assets.loadKeys) {
      const toLoad = [];
      const blockKey = `${cls.sprite}_block`;
      const finisherKey = `${cls.sprite}_finisher`;
      if (cls.sprite !== 'hero_swordsman' && !Assets.get(cls.sprite)) toLoad.push(cls.sprite);
      if (!Assets.get(atkKey)) toLoad.push(atkKey);
      if (!Assets.get(blockKey)) toLoad.push(blockKey);
      if (!Assets.get(finisherKey)) toLoad.push(finisherKey);
      if (toLoad.length > 0) Assets.loadKeys(toLoad);
    }
    return cls.sprite && Assets && Assets.get(cls.sprite) ? cls.sprite : 'hero_swordsman';
  }

  function getActiveHeroAttackSpriteKey() {
    const Assets = typeof window !== 'undefined' ? window.StarlightAssets : null;
    const cls = getActiveHeroClass();
    const atkKey = `${cls.sprite}_atk`;
    if (Assets && !Assets.get(atkKey) && Assets.loadKeys) {
      Assets.loadKeys([atkKey]);
    }
    return Assets && Assets.get(atkKey) ? atkKey : getActiveHeroSpriteKey();
  }

  function getActiveHeroBlockSpriteKey() {
    const Assets = typeof window !== 'undefined' ? window.StarlightAssets : null;
    const cls = getActiveHeroClass();
    const blockKey = `${cls.sprite}_block`;
    if (Assets && !Assets.get(blockKey) && Assets.loadKeys) {
      Assets.loadKeys([blockKey]);
    }
    return Assets && Assets.get(blockKey) ? blockKey : getActiveHeroSpriteKey();
  }

  function getActiveHeroFinisherSpriteKey() {
    const Assets = typeof window !== 'undefined' ? window.StarlightAssets : null;
    const cls = getActiveHeroClass();
    const finisherKey = `${cls.sprite}_finisher`;
    const sig = SIGNATURE_FINISHERS[cls.id];
    const toLoad = [];
    if (Assets && !Assets.get(finisherKey)) toLoad.push(finisherKey);
    if (Assets && sig && sig.groundVfx && !Assets.get(sig.groundVfx)) toLoad.push(sig.groundVfx);
    if (Assets && toLoad.length > 0 && Assets.loadKeys) {
      Assets.loadKeys(toLoad);
    }
    return Assets && Assets.get(finisherKey) ? finisherKey : getActiveHeroAttackSpriteKey();
  }

  function getHeroVfxOrigin(classId, hero) {
    const f = (hero && hero.facing) || 1;
    const hx = hero ? hero.x : 0.5;
    const hy = hero ? hero.y : 0.5;
    const offsets = {
      knight: { dx: 0.024, dy: -0.024 },
      silk_ranger: { dx: 0.031, dy: -0.031 },
      astral_mystic: { dx: 0.026, dy: -0.026 },
      sunstone_artificer: { dx: 0.032, dy: -0.027 },
      jade_brawler: { dx: 0.028, dy: -0.024 },
    };
    const off = offsets[classId] || offsets.knight;
    return { x: hx + f * off.dx, y: hy + off.dy };
  }

  function getEquippedWeaponTint(time) {
    const shopVis =
      typeof window !== 'undefined' && window.StarlightShop
        ? window.StarlightShop.getEquippedVisuals()
        : null;
    const hasCustom = !!(shopVis && shopVis.equipped && shopVis.equipped.sword && shopVis.equipped.sword !== 'default');
    if (!hasCustom || !shopVis.sword) return { color: null, core: '#ffffff', rainbow: false };
    const sw = shopVis.sword;
    return {
      color: sw.rainbow ? `hsl(${Math.floor(((time || 0) * 360) % 360)}, 95%, 64%)` : (sw.slashColor || sw.bladeColor || sw.sparkle || null),
      core: sw.coreColor || '#ffffff',
      rainbow: !!sw.rainbow,
    };
  }

  const HERO_LEVEL_EVOLUTIONS = [
    {
      stage: 0,
      minLevel: 1,
      title: 'Meadow Apprentice',
      icon: '🌱',
      sizeScale: 1.0,
      vfxScale: 1.0,
      speedBonusPct: 0,
      magnetBonus: 0,
      frameTier: 'wood',
      auraStyle: 'none',
      auraColor: 'rgba(255, 226, 122, 0)',
      unlockHint: 'Reach Lv 20 to grow bigger, gain a Starlight Aura & unlock Arctic Pairs!',
    },
    {
      stage: 1,
      minLevel: 20,
      title: 'Starlight Adventurer',
      icon: '✨',
      sizeScale: 1.08,
      vfxScale: 1.15,
      speedBonusPct: 4,
      magnetBonus: 0.03,
      frameTier: 'silver',
      auraStyle: 'ring',
      auraColor: '#7be8ff',
      unlockHint: 'Reach Lv 40 for Orbiting Star-Sparks & unlock Mushroom Forest!',
    },
    {
      stage: 2,
      minLevel: 40,
      title: 'Forest Champion',
      icon: '🌟',
      sizeScale: 1.15,
      vfxScale: 1.28,
      speedBonusPct: 7,
      magnetBonus: 0.06,
      frameTier: 'gold',
      auraStyle: 'sparks',
      auraColor: '#ffe066',
      unlockHint: 'Reach Lv 60 for a Radiant Crystal Halo & unlock Crystal Cave!',
    },
    {
      stage: 3,
      minLevel: 60,
      title: 'Crystal Master',
      icon: '💎',
      sizeScale: 1.21,
      vfxScale: 1.40,
      speedBonusPct: 10,
      magnetBonus: 0.09,
      frameTier: 'crystal',
      auraStyle: 'halo',
      auraColor: '#c98aff',
      unlockHint: 'Reach Lv 80 for the Royal Star-Crown & unlock Dragon Castle!',
    },
    {
      stage: 4,
      minLevel: 80,
      title: 'Royal Star Legend',
      icon: '👑',
      sizeScale: 1.26,
      vfxScale: 1.52,
      speedBonusPct: 13,
      magnetBonus: 0.12,
      frameTier: 'royal',
      auraStyle: 'crown',
      auraColor: '#ffcf48',
      unlockHint: 'Grand Legend form reached! Keep shining across every world!',
    },
  ];

  function getHeroEvolution(level) {
    const lvl = Math.max(1, Math.floor(Number(level) || 1));
    let current = HERO_LEVEL_EVOLUTIONS[0];
    let next = HERO_LEVEL_EVOLUTIONS[1] || null;
    for (let i = 0; i < HERO_LEVEL_EVOLUTIONS.length; i++) {
      if (lvl >= HERO_LEVEL_EVOLUTIONS[i].minLevel) {
        current = HERO_LEVEL_EVOLUTIONS[i];
        next = HERO_LEVEL_EVOLUTIONS[i + 1] || null;
      }
    }
    return Object.assign({}, current, {
      level: lvl,
      nextLevel: next ? next.minLevel : null,
      nextTitle: next ? next.title : null,
      nextIcon: next ? next.icon : null,
      levelsToNext: next ? Math.max(0, next.minLevel - lvl) : 0,
    });
  }

  function getXpNextForLevel(level) {
    const lvl = Math.max(1, Math.floor(Number(level) || 1));
    return Math.min(320, 110 + (lvl - 1) * 2);
  }

  function getWrongAnswerXpMultiplier(wrongAttempts) {
    const misses = Math.max(0, Math.floor(Number(wrongAttempts) || 0));
    if (misses <= 0) return 1;
    if (misses === 1) return 0.5;
    return 0.25;
  }

  window._StarlightEntitiesParts = window._StarlightEntitiesParts || {};
  window._StarlightEntitiesParts.data = {
    nextId,
    HERO_LEVEL_EVOLUTIONS,
    getHeroEvolution,
    getXpNextForLevel,
    getWrongAnswerXpMultiplier,
    HERO_ATTACK_POSE_DURATION,
    FINISHER_STYLES,
    SIGNATURE_FINISHERS,
    SHARED_SKILL_GCD,
    HEAL_SKILL_INFO,
    ACTION_SKILLS,
    CLASS_SKILLS,
    BOSS_TAUNTS,
    BOSS_INTRO_BANTER,
    getBossIntroBanter,
    HERO_EMOTES,
    HERO_CLASSES,
    getHeroClass,
    getActiveHeroClass,
    getClassSkill,
    setDevUnlockAllSkills,
    isDevUnlockAllSkills,
    getSkillById,
    isClassSkillUnlocked,
    isSkillUnlocked,
    dist,
    createSessionStats,
    ensureSessionStats,
    ensureStageStats,
    calculateAnswerCoinBonus,
    recordSessionAnswer,
    MONSTER_STRENGTH_TIERS,
    getMonsterStrengthTier,
    getMonsterHitCap,
    buildHitMilestones,
    getGearStats,
    getEquippedCardInfo,
    getEquippedCardPerk,
    getActivePetFriendship,
    getActiveHeroSpriteKey,
    getActiveHeroAttackSpriteKey,
    getActiveHeroBlockSpriteKey,
    getActiveHeroFinisherSpriteKey,
    getHeroVfxOrigin,
    getEquippedWeaponTint,
  };
})();
