/* ============================================================================
   js/entities.js — Calm Kid-Paced Movement, Manual HIT & Skip-Count Strikes,
   Spectacular Fancy Skill Finishers, Stage Squads & Owl Sage Gatekeeper
   ============================================================================ */
window.StarlightEntities = (function () {
  'use strict';

  const World = window.StarlightWorld;
  const Assets = window.StarlightAssets;
  const Audio = window.StarlightAudio;
  const Missions = window.StarlightMissions;
  const MathEngine = window.StarlightMath;

  let nextId = 1;

  const FINISHER_STYLES = [
    { key: 'strike', title: '⚡ STAR LIGHTNING FINISHER!', color: '#6ee6ff', beam: '#73e8ff' },
    { key: 'bash', title: '🔥 PHOENIX FIRE FINISHER!', color: '#ffae3b', beam: '#ff9633' },
    { key: 'rainbow', title: '🌈 RAINBOW NOVA FINISHER!', color: '#ff82eb', beam: '#ffe85c' },
  ];

  const ACTION_SKILLS = [
    {
      id: 'frost_dash',
      key: '3',
      name: 'FROST',
      fullName: 'Frost Dash',
      emoji: '❄️',
      unlockMap: 2,
      unlockBiomeName: 'Arctic Pairs',
      cooldown: 3.5,
      color: '#6ce8ff',
      desc: 'Fast icy dash + chill that counts as 2 HIT taps on charged critters!',
    },
    {
      id: 'star_whirlwind',
      key: '4',
      name: 'SPIN',
      fullName: 'Star Whirlwind',
      emoji: '🌪️',
      unlockMap: 3,
      unlockBiomeName: 'Mushroom Forest',
      cooldown: 4.5,
      color: '#7cff8f',
      desc: '360° whirlwind smashing all nearby crates, bouncing critters & +2 bonus coins!',
    },
    {
      id: 'prism_beam',
      key: '5',
      name: 'BEAM',
      fullName: 'Prism Beam',
      emoji: '💎',
      unlockMap: 4,
      unlockBiomeName: 'Crystal Cave',
      cooldown: 5.5,
      color: '#d48aff',
      desc: 'Long-range sniper laser from afar that counts as 2 HIT taps!',
    },
    {
      id: 'dragon_meteor',
      key: '6',
      name: 'METEOR',
      fullName: 'Dragon Meteor',
      emoji: '☄️',
      unlockMap: 5,
      unlockBiomeName: 'Dragon Castle',
      cooldown: 7.5,
      color: '#ff9c38',
      desc: 'Dramatic meteor shower that finishes remaining taps (3 HITs) with heavy shake!',
    },
  ];

  const CLASS_SKILLS = {
    knight: {
      id: 'star_guard',
      shortName: 'GUARD',
      fullName: 'Star Guard',
      emoji: '🛡️',
      color: '#5ecbff',
      cooldown: 6.0,
      desc: 'Brief golden shield + light counter-burst around hero!',
    },
    silk_ranger: {
      id: 'silk_trap',
      shortName: 'TRAP',
      fullName: 'Silk Trap',
      emoji: '🕸️',
      color: '#78eeff',
      cooldown: 6.0,
      desc: 'Glowing star-silk web net that slows nearby critters and pulls nearby coins!',
    },
    astral_mystic: {
      id: 'portal_nova',
      shortName: 'NOVA',
      fullName: 'Portal Nova',
      emoji: '🌀',
      color: '#ffd966',
      cooldown: 6.0,
      desc: 'Expanding golden rune ring that hits charged targets & damages nearby crates!',
    },
    sunstone_artificer: {
      id: 'star_volley',
      shortName: 'VOLLEY',
      fullName: 'Star Volley',
      emoji: '🌟',
      color: '#ffad38',
      cooldown: 6.0,
      desc: 'Fires homing golden gauntlet star-missiles at nearby targets & crates!',
    },
    jade_brawler: {
      id: 'titan_smash',
      shortName: 'SMASH',
      fullName: 'Titan Smash',
      emoji: '💥',
      color: '#56e88d',
      cooldown: 6.0,
      desc: 'Heavy emerald ground-pound shockwave that bounces critters & smashes nearby crates!',
    },
  };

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

  function isSkillUnlocked(skillId, state) {
    const sk = getSkillById(skillId);
    if (!sk) return false;
    if (devUnlockAllSkills) return true;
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

  const BOSS_TAUNTS = {
    intro: 'Heh! Crack my Crystal Shield!',
    phase1Hits: ['Whoa! My shield is wobbling!', 'Hey! Stop skip-counting so fast!', 'Oof! Almost cracked!'],
    phase2Start: 'WHOA! Phase 2 — Golden Crown Power!',
    phase2Hits: ['My golden crown is shaking!', 'No way! You are a math hero!', 'Aaaah! Final hit incoming!'],
  };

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
    if (elapsed <= 4) bonus = 5;
    else if (elapsed <= 8) bonus = 4;
    else if (elapsed <= 15) bonus = 3;
    else if (elapsed <= 30) bonus = 2;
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
      : Number.isFinite(elapsed) && elapsed <= 8 && !info.usedHint && !(Number(info.wrongAttempts) > 0);
    if (fast) stats.fastAnswers += 1;
    return stats;
  }

  function ensureStageStats(state) {
    if (!state.stageStats || typeof state.stageStats !== 'object') {
      state.stageStats = { critters: 0, coins: 0, cards: 0 };
    }
    return state.stageStats;
  }

  function awardCoins(state, amount, source) {
    const value = Math.max(0, Math.round(Number(amount) || 0));
    if (!state || !state.hero || value <= 0) return 0;
    state.hero.coins += value;
    const stats = ensureSessionStats(state);
    stats.coinsEarned += value;
    ensureStageStats(state).coins += value;
    if (source === 'speed') stats.speedBonusCoins += value;
    syncHeroToStorage(state);
    return value;
  }

  function awardStarCards(state, amount) {
    const value = Math.max(0, Math.round(Number(amount) || 0));
    if (!state || !state.hero || value <= 0) return 0;
    state.hero.starCards += value;
    ensureSessionStats(state).starCardsEarned += value;
    syncHeroToStorage(state);
    return value;
  }

  // Option B auto-battle hold: keep walk-up auto-battle seamless, hold for
  // 2.0s after defeat/pause OR clear immediately once the hero walks >= 0.055 away.
  function setEncounterHold(state) {
    if (!state || !state.hero) return;
    state.autoRoute = null;
    state.encounterHold = { x: state.hero.x, y: state.hero.y, until: (state.time || 0) + 2.0 };
    (state.monsters || []).forEach((m) => {
      if (!m.alive) return;
      m.engageCooldown = Math.max(m.engageCooldown || 0, 1.5);
      m.atkCooldown = Math.max(m.atkCooldown || 0, 2.5);
      if (m.chargeState === 'telegraph' || m.chargeState === 'charge') {
        m.chargeState = 'idle';
        m.chargeTimer = Math.max(m.chargeTimer || 0, 2.5);
      }
    });
  }

  function clearEncounterHold(state) {
    if (!state) return;
    state.encounterHold = null;
    (state.monsters || []).forEach((m) => {
      if (m.alive) m.engageCooldown = 0;
    });
  }

  function isEncounterHeld(state) {
    if (!state || !state.encounterHold || !state.hero) return false;
    const walkedAway = dist(state.hero.x, state.hero.y, state.encounterHold.x, state.encounterHold.y) >= 0.055;
    const timedOut = (state.time || 0) >= (state.encounterHold.until || 0);
    if (walkedAway || timedOut) {
      state.encounterHold = null;
      return false;
    }
    return true;
  }

  function createGameState(multiplier, biomeId, questMode, resume) {
    const m = multiplier != null ? multiplier : MathEngine.getActiveSession();
    const resolvedBiomeId =
      biomeId ||
      (MathEngine.getActiveBiome ? MathEngine.getActiveBiome() : 'windmill_meadow');
    const resolvedMode =
      questMode ||
      (MathEngine.getQuestMode ? MathEngine.getQuestMode() : 'multiply');
    const activeBiome = World.setBiome ? World.setBiome(resolvedBiomeId) : null;
    const defaultSpawn = World.LANDMARKS.heroSpawn;
    const mission = Missions.createMissionState(m, resolvedBiomeId, resolvedMode);
    const canResume = !!(
      resume &&
      resume.biomeId === mission.biomeId &&
      resume.multiplier === mission.multiplier &&
      resume.questMode === mission.questMode &&
      Array.isArray(resume.zones)
    );
    let spawn = defaultSpawn;
    if (canResume) {
      // Restore by stageIndex (not anchor id): anchors are re-shuffled on
      // every create, so id-keyed restore renumbered signposts on reload.
      const byStage = {};
      resume.zones.forEach((z) => { if (z.stageIndex != null) byStage[z.stageIndex] = z; });
      const byId = {};
      resume.zones.forEach((z) => { byId[z.id] = z; });
      mission.zones.forEach((z) => {
        const saved = byStage[z.stageIndex] || byId[z.id];
        if (!saved) return;
        if (saved.id) z.id = saved.id;
        if (saved.name) z.name = saved.name;
        if (Number.isFinite(saved.x)) z.x = saved.x;
        if (Number.isFinite(saved.y)) z.y = saved.y;
        if (Number.isFinite(saved.radius)) z.radius = saved.radius;
        z.factor = saved.factor;
        z.number =
          saved.number != null
            ? saved.number
            : mission.questMode === 'divide' || mission.questMode === 'add' || mission.questMode === 'sub'
            ? saved.factor
            : mission.multiplier * saved.factor;
        z.state = saved.state;
      });
      mission.stageIndex = Math.max(0, Math.min(4, resume.stageIndex || 0));
      mission.phase = resume.phase === 'clue' ? 'clue' : 'battle';
      mission.retries = Math.max(0, resume.retries || 0);
      mission.factsMastered = Array.isArray(resume.factsMastered) ? resume.factsMastered.slice(0, 5) : [];
      const stageZone = mission.zones.find((z) => z.stageIndex === mission.stageIndex);
      if (mission.phase === 'battle') {
        if (stageZone) {
          stageZone.state = 'active';
          mission.activeZoneId = stageZone.id;
        }
        mission.activeClue = null;
        mission.targetZoneId = null;
      } else {
        const nextZone = mission.zones.find((z) => z.stageIndex === mission.stageIndex + 1);
        if (nextZone) {
          nextZone.state = 'locked';
          mission.targetZoneId = nextZone.id;
          mission.activeClue =
            (mission.questMode === 'add' || mission.questMode === 'sub') && MathEngine.generateAddSubProblem
              ? MathEngine.generateAddSubProblem(mission.questMode, mission.multiplier, nextZone.number)
              : mission.questMode === 'divide' && MathEngine.generateDivisionProblem
              ? MathEngine.generateDivisionProblem(mission.multiplier, nextZone.factor)
              : MathEngine.generateSessionProblem(mission.multiplier, nextZone.factor);
        } else {
          mission.phase = 'battle';
        }
        if (stageZone) mission.activeZoneId = stageZone.id;
      }
      const safe = World.findNearestWalkable ? World.findNearestWalkable(resume.heroX, resume.heroY) : null;
      if (safe) spawn = safe;
    }

    const state = {
      time: 0,
      hitStopTimer: 0,
      biomeId: activeBiome ? activeBiome.id : resolvedBiomeId,
      biome: activeBiome,
      mission,
      engagedMonsterId: null,
      finisherIndex: 0,
      hero: {
        x: spawn.x,
        y: spawn.y,
        vx: 0,
        vy: 0,
        facing: 1,
        zHeight: 0,
        hp: 120,
        maxHp: 120,
        mp: 100,
        maxMp: 100,
        level: 1,
        xp: 0,
        xpNext: 100,
        coins: 0,
        starCards: 0,
        defeatedCount: 0,
        speed: 0.105, // Calm, kid-friendly walking pace
        walkPhase: 0,
        lastStepBeat: 0,
        turnSquish: 0,
        landSquash: 0,
        afterimageTimer: 0,
        hitCooldown: 0,
        attackWindup: 0,
        attackLunge: 0,
        attackPoseTimer: 0,
        spinTimer: 0,
        dashTimer: 0,
        hitFlash: 0,
        guardFlash: 0,
        shieldTimer: 0,
        safeSpawnTimer: 3,
        idleSafeTimer: 0,
        bounceCooldown: 0,
        owlCooldown: 0,
        islandEdgePushTimer: 0,
        bounceArc: null,
        cooldowns: {
          class_skill: 0,
          heal: 0,
          frost_dash: 0,
          star_whirlwind: 0,
          prism_beam: 0,
          dragon_meteor: 0,
        },
        maxCooldowns: {
          class_skill: 6.0,
          heal: 5.5,
          frost_dash: 3.5,
          star_whirlwind: 4.5,
          prism_beam: 5.5,
          dragon_meteor: 7.5,
        },
        comboCount: 0,
        feverTimer: 0,
        feverDuration: 18,
        heroClass: 'knight',
        sporeHopTimer: 0,
        emoteBubble: null,
        cardPerk: null,
        cardInfo: null,
      },
      pet: {
        x: spawn.x - 0.04,
        y: spawn.y + 0.018,
        facing: 1,
        zHeight: 0.024,
        hoverPhase: 0,
        turnSquish: 0,
        sparkleTimer: 0,
        attackTimer: 0,
        attackTargetX: null,
        attackTargetY: null,
        happyFlipTimer: 0,
        cheer: null,
      },
      autoRoute: null,
      encounterHold: null,
      chestPausedHold: false,
      chestPausedProblem: null,
      goShieldPopupTimer: 0,
      goShieldUntil: 0,
      petProjectiles: [],
      owlNpc: {
        x: World.LANDMARKS.owlSage.x,
        y: World.LANDMARKS.owlSage.y,
        facing: 1,
        bobPhase: 0,
      },
      owlSwoop: null,
      chest: {
        x: World.LANDMARKS.islandChest.x,
        y: World.LANDMARKS.islandChest.y,
        opened: false,
        respawnTimer: 0,
        pulsePhase: 0,
      },
      monsters: [],
      boss: null,
      crates: [],
      biomeToys: (World.BIOME_TOYS || []).map((t) => Object.assign({}, t, { cooldown: 0, activeTimer: 0, lit: false })),
      loots: [],
      popups: [],
      slashes: [],
      classEffects: [],
      bursts: [],
      beams: [],
      skillBeams: [],
      meteors: [],
      particles: [],
      dustPuffs: [],
      afterimages: [],
      tapRipples: [],
      pendingToast: null,
      pendingReward: null,
      pendingStageSummary: null,
      pendingStageSummaryToast: null,
      bossWarningBanner: null,
      pendingCardDrops: [],
      stageStats: { critters: 0, coins: 0, cards: 0 },
      sessionStats: createSessionStats(canResume ? resume.stats : null),
      goldenWantedSpawned: false,
      starfall: {
        triggered: false,
        active: false,
        timer: 0,
        duration: 10,
        dropTimer: 0,
        dropsRemaining: 0,
        exploreTimer: 0,
        triggerAfter: 16 + Math.random() * 14,
      },
      resumed: canResume,
    };

    World.CRATE_SPOTS.forEach((c) => {
      state.crates.push({
        id: nextId++,
        x: c.x,
        y: c.y,
        hp: 50,
        maxHp: 50,
        alive: true,
        respawnTimer: 0,
        hitFlash: 0,
      });
    });

    if (canResume) state.chest.opened = !!resume.chestOpened;
    const firstZone = Missions.getActiveZone(mission);
    if (firstZone && mission.phase === 'battle') {
      spawnStageSquad(state, firstZone, Missions.getWaveTemplate(mission.stageIndex, state.biomeId));
      if (canResume && state.boss && state.boss.alive && resume.bossPhase >= 1) {
        const maxP = state.boss.bossMaxPhases || 3;
        const restoredPhase = Math.max(1, Math.min(maxP, Math.round(resume.bossPhase)));
        state.boss.bossPhase = restoredPhase;
        state.boss.shieldActive = restoredPhase === 1 ? !!resume.shieldActive : false;
        const hpFrac = Math.max(0.18, (maxP - restoredPhase + 1) / maxP);
        state.boss.hp = Math.max(1, Math.round(state.boss.maxHp * hpFrac));
      }
    }

    applySavedHero(state);
    if (canResume && resume.heroHp) {
      state.hero.hp = Math.max(1, Math.min(state.hero.maxHp, resume.heroHp));
    }

    World.snapCamera(spawn.x, spawn.y);
    return state;
  }


  function serializeResume(state) {
    if (!state || !state.mission || state.mission.phase === 'victory') return null;
    const mission = state.mission;
    return {
      biomeId: state.biomeId,
      multiplier: mission.multiplier,
      questMode: mission.questMode,
      stageIndex: mission.stageIndex,
      phase: mission.phase === 'clue' ? 'clue' : 'battle',
      zones: mission.zones.map((z) => ({ id: z.id, stageIndex: z.stageIndex, name: z.name, x: z.x, y: z.y, radius: z.radius, factor: z.factor, number: z.number, state: z.state })),
      heroX: state.hero.x,
      heroY: state.hero.y,
      heroHp: Math.round(state.hero.hp),
      chestOpened: !!state.chest.opened,
      bossPhase: state.boss && state.boss.alive ? (state.boss.bossPhase || 1) : 0,
      shieldActive: state.boss && state.boss.alive ? !!state.boss.shieldActive : false,
      retries: mission.retries || 0,
      stats: createSessionStats(state.sessionStats),
      factsMastered: (mission.factsMastered || []).slice(0, 5),
    };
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
      accentColor: '#9be7ff',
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

  function getActiveHeroSpriteKey() {
    const cls = getActiveHeroClass();
    const atkKey = `${cls.sprite}_atk`;
    if (Assets && Assets.loadKeys) {
      const toLoad = [];
      if (cls.sprite !== 'hero_swordsman' && !Assets.get(cls.sprite)) toLoad.push(cls.sprite);
      if (!Assets.get(atkKey)) toLoad.push(atkKey);
      if (toLoad.length > 0) Assets.loadKeys(toLoad);
    }
    return cls.sprite && Assets && Assets.get(cls.sprite) ? cls.sprite : 'hero_swordsman';
  }

  function getActiveHeroAttackSpriteKey() {
    const cls = getActiveHeroClass();
    const atkKey = `${cls.sprite}_atk`;
    if (Assets && !Assets.get(atkKey) && Assets.loadKeys) {
      Assets.loadKeys([atkKey]);
    }
    return Assets && Assets.get(atkKey) ? atkKey : getActiveHeroSpriteKey();
  }

  function getHeroVfxOrigin(classId, hero) {
    const f = (hero && hero.facing) || 1;
    const hx = hero ? hero.x : 0.5;
    const hy = hero ? hero.y : 0.5;
    const offsets = {
      knight: { dx: 0.022, dy: -0.024 },
      silk_ranger: { dx: 0.026, dy: -0.028 },
      astral_mystic: { dx: 0.024, dy: -0.024 },
      sunstone_artificer: { dx: 0.021, dy: -0.032 },
      jade_brawler: { dx: 0.027, dy: -0.025 },
    };
    const off = offsets[classId] || offsets.knight;
    return { x: hx + f * off.dx, y: hy + off.dy };
  }

  function triggerHeroAttackPose(state, duration = 0.35) {
    if (!state || !state.hero) return;
    const dur = Math.max(0.2, Number(duration) || 0.35);
    state.hero.attackPoseTimer = Math.max(state.hero.attackPoseTimer || 0, dur);
    state.hero.attackLunge = Math.max(state.hero.attackLunge || 0, dur);
    getActiveHeroAttackSpriteKey();
  }

  function setHeroClass(classId, state) {
    const cls = getHeroClass(classId);
    const store = typeof window !== 'undefined' && window.StarlightStorage ? window.StarlightStorage : null;
    if (store) {
      store.updateSection('profile', { heroClass: cls.id });
    }
    if (Assets && Assets.loadKeys) {
      const keysToLoad = [`${cls.sprite}_atk`];
      if (cls.sprite !== 'hero_swordsman') keysToLoad.unshift(cls.sprite);
      Assets.loadKeys(keysToLoad);
    }
    if (state && state.hero) {
      applyEquipment(state);
      spawnSparkles(state, state.hero.x, state.hero.y - 0.02, cls.accentColor || '#ffe866', 18, 0.1);
    }
    return { ok: true, heroClass: cls };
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

  function addClassHitVfx(state, classId, hx, hy, tx, ty, angle, isBig) {
    if (!state || !Array.isArray(state.classEffects)) return;
    const origin = getHeroVfxOrigin(classId, state.hero || { x: hx, y: hy, facing: tx >= hx ? 1 : -1 });
    const tint = getEquippedWeaponTint(state.time);
    if (classId === 'knight') {
      addSlash(state, origin.x, origin.y + 0.02, angle, isBig ? 0.135 : 0.088 + (getGearStats().swordPower || 0) * 0.008, state.hero.feverTimer > 0 || isBig, isBig);
      return;
    }
    const maxLife = isBig ? 0.42 : 0.28;
    state.classEffects.push({
      kind: classId,
      sx: origin.x,
      sy: origin.y,
      tx,
      ty: ty - 0.02,
      angle,
      isBig: !!isBig,
      tintColor: tint.color,
      coreColor: tint.core,
      rainbow: tint.rainbow,
      life: maxLife,
      maxLife,
    });
    if (classId === 'silk_ranger') {
      spawnSparkles(state, tx, ty - 0.015, tint.color || '#c4f2ff', isBig ? 18 : 10, 0.08);
    } else if (classId === 'astral_mystic') {
      spawnSparkles(state, tx, ty - 0.015, tint.color || '#ffe066', isBig ? 20 : 12, 0.09);
    } else if (classId === 'sunstone_artificer') {
      spawnSparkles(state, tx, ty - 0.015, tint.color || '#ffb738', isBig ? 20 : 12, 0.09);
    } else if (classId === 'jade_brawler') {
      addBurst(state, tx, ty, 'bounce', isBig ? 0.16 : 0.10);
      spawnSparkles(state, tx, ty - 0.015, tint.color || '#62f295', isBig ? 22 : 14, 0.10);
      World.triggerShake(isBig ? 11 : 6, isBig ? 0.34 : 0.18);
    }
  }

  function triggerEntityEmote(state, entity, emoji, duration = 2.5, opts) {
    if (!entity || !emoji) return null;
    const dur = Math.max(0.8, Number(duration) || 2.5);
    const o = opts || {};
    entity.emoteBubble = {
      emoji: String(emoji),
      isSticker: !!o.isSticker,
      stickerName: o.stickerName || '',
      timer: dur,
      maxTimer: dur,
      createdAt: (state && state.time) || 0,
      wallStartedAt: Date.now(),
    };
    return entity.emoteBubble;
  }

  function triggerHeroEmote(state, emoji, duration = 2.5, opts) {
    if (!state || !state.hero) return null;
    return triggerEntityEmote(state, state.hero, emoji, duration, opts);
  }

  // Re-apply equipped gear, Hero Class passives & Lucky Monster Card perks to a live hero.
  function applyEquipment(state) {
    if (!state || !state.hero) return null;
    const h = state.hero;
    const gear = getGearStats();
    const heroClass = getActiveHeroClass();
    if (Assets && Assets.loadKeys) {
      const toLoad = [];
      if (heroClass.sprite !== 'hero_swordsman' && !Assets.get(heroClass.sprite)) toLoad.push(heroClass.sprite);
      const atkKey = `${heroClass.sprite}_atk`;
      if (!Assets.get(atkKey)) toLoad.push(atkKey);
      if (toLoad.length > 0) Assets.loadKeys(toLoad);
    }
    const cardInfo = getEquippedCardInfo();
    const cardPerk = cardInfo && cardInfo.perk ? cardInfo.perk : null;
    const oldMax = h.maxHp || 120;
    h.gear = gear;
    h.heroClass = heroClass.id;
    h.classSpec = heroClass;
    h.cardInfo = cardInfo;
    h.cardPerk = cardPerk;
    h.feverDuration = heroClass.feverDuration || 18;
    const cdMult = heroClass.skillCooldownMult || 1.0;
    h.maxCooldowns = {
      class_skill: Number((6.0 * cdMult).toFixed(2)),
      heal: Number((5.5 * cdMult).toFixed(2)),
      frost_dash: Number((3.5 * cdMult).toFixed(2)),
      star_whirlwind: Number((4.5 * cdMult).toFixed(2)),
      prism_beam: Number((5.5 * cdMult).toFixed(2)),
      dragon_meteor: Number((7.5 * cdMult).toFixed(2)),
    };
    const cardHpBonus = (cardPerk && cardPerk.maxHpBonus) || 0;
    const cardSpeedPct = (cardPerk && cardPerk.speedPct) || 0;
    const classSpeedPct = heroClass.speedPct || 0;
    h.maxHp = 120 + (Math.max(1, h.level || 1) - 1) * 20 + gear.maxHpBonus + cardHpBonus;
    if (h.maxHp > oldMax) h.hp = Math.min(h.maxHp, (h.hp || oldMax) + (h.maxHp - oldMax));
    else h.hp = Math.min(h.hp || h.maxHp, h.maxHp);
    h.speed = 0.105 * (1 + (gear.speedPct + cardSpeedPct + classSpeedPct) / 100);
    return gear;
  }

  function applySavedHero(state) {
    if (!state || !state.hero) return;
    const store = typeof window !== 'undefined' && window.StarlightStorage ? window.StarlightStorage : null;
    if (!store) return;
    const saved = store.getSave().hero;
    if (!saved) return;
    const h = state.hero;
    h.level = Math.max(1, Number(saved.level) || 1);
    h.xp = Math.max(0, Number(saved.xp) || 0);
    h.xpNext = Math.max(100, Number(saved.xpNext) || 100);
    h.coins = Math.max(0, Number(saved.coins) || 0);
    h.starCards = Math.max(0, Number(saved.starCards) || 0);
    h.maxHp = 120 + (h.level - 1) * 20;
    h.hp = h.maxHp;
    applyEquipment(state);
    h.hp = h.maxHp;
  }

  function syncHeroToStorage(state) {
    if (!state || !state.hero) return;
    const store = typeof window !== 'undefined' && window.StarlightStorage ? window.StarlightStorage : null;
    if (!store) return;
    const h = state.hero;
    store.updateHero({
      level: h.level,
      xp: h.xp,
      xpNext: h.xpNext,
      coins: h.coins,
      starCards: h.starCards,
    });
  }

  function createMonster(type, x, y, isBoss = false) {
    const fallbackConfigs = {
      acorn: {
        id: 'acorn',
        sprite: 'monster_acorn',
        name: 'Acorn Rascal',
        hp: 52,
        speed: 0.062,
        size: 62,
        atk: 4,
        xp: 24,
        coins: 4,
        behavior: 'hop',
      },
      turnip: {
        id: 'turnip',
        sprite: 'monster_turnip',
        name: 'Grumpy Turnip',
        hp: 68,
        speed: 0.056,
        size: 66,
        atk: 6,
        xp: 30,
        coins: 5,
        behavior: 'wobble',
      },
      tortoise: {
        id: isBoss ? 'elder_tortoise' : 'tortoise',
        sprite: 'monster_tortoise',
        name: isBoss ? 'Elder Pebble-Shell' : 'Crystal Pebble-Shell',
        hp: isBoss ? 290 : 96,
        speed: isBoss ? 0.04 : 0.044,
        size: isBoss ? 128 : 74,
        atk: isBoss ? 10 : 7,
        xp: isBoss ? 150 : 42,
        coins: isBoss ? 26 : 8,
        behavior: 'charge',
        taunts: BOSS_TAUNTS,
      },
    };
    const cfg =
      typeof window !== 'undefined' && window.StarlightBiomes
        ? window.StarlightBiomes.getMonsterConfig(type, isBoss)
        : fallbackConfigs[type] || fallbackConfigs.acorn;
    const bossFlag = !!(isBoss || cfg.isBoss);
    const taunts = cfg.taunts || BOSS_TAUNTS;
    return {
      id: nextId++,
      monsterId: cfg.id || type,
      type,
      behavior: cfg.behavior || (type === 'tortoise' ? 'charge' : type === 'turnip' ? 'wobble' : 'hop'),
      isBoss: bossFlag,
      sprite: cfg.sprite,
      name: cfg.name,
      taunts,
      homeX: x,
      homeY: y,
      x,
      y,
      vx: 0,
      vy: 0,
      facing: Math.random() < 0.5 ? 1 : -1,
      turnSquish: 0,
      hp: cfg.hp,
      maxHp: cfg.hp,
      speed: cfg.speed,
      size: cfg.size,
      atk: cfg.atk,
      xp: cfg.xp,
      coins: cfg.coins,
      alive: true,
      animPhase: Math.random() * Math.PI * 2,
      zHeight: 0,
      hitFlash: 0,
      knockX: 0,
      knockY: 0,
      atkCooldown: 1.8,
      engageCooldown: 0.4,
      aggro: true,
      stolenCoins: 0,
      chargeState: 'idle',
      chargeTimer: 3.0 + Math.random() * 1.5,
      chargeDirX: 1,
      chargeDirY: 0,
      stunTimer: 0,
      shieldActive: bossFlag,
      bossPhase: bossFlag ? 1 : 0,
      bossMaxPhases: bossFlag ? 3 : 0,
      taunt: bossFlag ? { text: taunts.intro, timer: 5.5 } : null,
      emote: null,
      wanderTarget: { x, y },
      wanderTimer: 2.0,
      // v3 Encounter / Skip-Count Hit Charge state (capped at 1–3 snappy hits!)
      charged: false,
      stepValue: 1,
      hitsTotal: 1,
      hitsDone: 0,
      hitMilestones: [1],
      targetValue: 1,
      speedCritCharged: false,
      questionLabel: '',
    };
  }

  function spawnStageSquad(state, zone, waveTemplate) {
    state.monsters = [];
    state.boss = null;
    state.engagedMonsterId = null;
    state.stageStats = { critters: 0, coins: 0, cards: 0 };

    let idx = 0;
    const totalCount = waveTemplate.reduce((sum, g) => sum + g.count, 0);

    waveTemplate.forEach((group) => {
      for (let k = 0; k < group.count; k++) {
        const ang = (idx / Math.max(1, totalCount)) * Math.PI * 2 + 0.5;
        const r = group.isBoss ? 0.012 : 0.042;
        let sx = zone.x + Math.cos(ang) * r;
        let sy = zone.y + Math.sin(ang) * r * 0.72;
        if (!World.isWalkable(sx, sy)) {
          sx = zone.x;
          sy = zone.y;
        }
        const m = createMonster(group.type, sx, sy, !!group.isBoss);
        if (state.hero && dist(state.hero.x, state.hero.y, sx, sy) < 0.16) {
          m.engageCooldown = Math.max(m.engageCooldown, 3);
          m.atkCooldown = Math.max(m.atkCooldown, 3);
        }
        state.monsters.push(m);
        if (m.isBoss) state.boss = m;
        spawnSparkles(state, sx, sy, m.isBoss ? '#ffe44d' : '#a8f7ff', m.isBoss ? 22 : 10, 0.09);
        idx += 1;
      }
    });

    if (state.boss) {
      Audio.bossWarning();
      World.triggerShake(9, 0.55);
      state.bossWarningBanner = {
        name: state.boss.name || 'Session Boss',
        timer: 2.0,
        maxTimer: 2.0,
      };
      state.pendingToast = `👑 Boss Duel at Signpost #${zone.number}! Solve 3 math spells to defeat ${state.boss.name}!`;
    } else if (!state.goldenWantedSpawned && MathEngine && MathEngine.getWeakFacts) {
      const mult = state.mission ? state.mission.multiplier : null;
      const localWeak = mult != null ? MathEngine.getWeakFacts(mult) : [];
      const anyWeak = localWeak.length > 0 ? localWeak : MathEngine.getWeakFacts();
      const normalMobs = state.monsters.filter((m) => m.alive && !m.isBoss);
      if (anyWeak.length > 0 && normalMobs.length > 0) {
        const chosen = normalMobs[Math.floor(Math.random() * normalMobs.length)];
        const fact = anyWeak[0];
        chosen.isGoldenWanted = true;
        chosen.wantedFact = { a: fact.a, b: fact.b, key: fact.key };
        state.goldenWantedSpawned = true;
        spawnSparkles(state, chosen.x, chosen.y, '#ffe44d', 20, 0.1);
        addPopup(state, chosen.x, chosen.y - 0.08, `⭐ Golden Wanted ${chosen.name}!`, '#ffe85c', 1.25);
      }
    }
  }

  function getChargedMonster(state) {
    if (!state || !state.engagedMonsterId) return null;
    const m = state.monsters.find((x) => x.id === state.engagedMonsterId && x.alive && x.charged);
    if (!m) state.engagedMonsterId = null;
    return m || null;
  }

  function findNearestUnchargedMonster(state, maxRange = 0.14) {
    const h = state.hero;
    let best = null;
    let bestD = maxRange;
    for (let i = 0; i < state.monsters.length; i++) {
      const m = state.monsters[i];
      if (!m.alive || m.charged) continue;
      const d = dist(h.x, h.y, m.x, m.y);
      const cap = m.isBoss ? Math.max(bestD, 0.16) : bestD;
      if (d < cap) {
        bestD = d;
        best = m;
      }
    }

    // Prefer a recently paused battle monster ONLY when no other critter is
    // clearly closer (prevents showing a distant paused Frost Fox label while
    // standing right next to a Waddle Penguin).
    let pausedBest = null;
    let pausedD = Math.max(maxRange, 0.22);
    for (let i = 0; i < state.monsters.length; i++) {
      const m = state.monsters[i];
      if (!m.alive || m.charged || !m.pausedProblem) continue;
      const d = dist(h.x, h.y, m.x, m.y);
      const cap = m.isBoss ? Math.max(pausedD, 0.24) : pausedD;
      if (d < cap) {
        pausedD = d;
        pausedBest = m;
      }
    }
    if (pausedBest && (!best || pausedD <= bestD + 0.03)) return pausedBest;
    return best;
  }

  // Option A snappy hit curve: 1..3 groups = exact 1-to-1 skip-count taps;
  // 4..9 groups = cleanly grouped into 3 escalating skip-count strikes so combat stays punchy!
  function buildHitMilestones(step, totalGroups, targetValue) {
    const groups = Math.max(1, Math.round(totalGroups));
    if (groups <= 3) {
      const list = [];
      for (let i = 1; i <= groups; i++) list.push(i === groups ? targetValue : i * step);
      return list;
    }
    const g1 = Math.floor(groups / 3);
    const g2 = Math.floor((groups - g1) / 2);
    return [g1 * step, (g1 + g2) * step, targetValue];
  }

  function chargeMonsterEncounter(state, monster, problem, opts = {}) {
    if (!monster || !monster.alive || !problem) return null;
    const h = state.hero;
    const isAddSub = problem.op === '+' || problem.op === '−' || (state.mission && (state.mission.questMode === 'add' || state.mission.questMode === 'sub'));
    const isDivide = !isAddSub && (problem.op === '÷' || (state.mission && state.mission.questMode === 'divide'));
    let step = isDivide || isAddSub ? 1 : Math.max(1, state.mission ? state.mission.multiplier : 1);
    if (!isDivide && !isAddSub && problem.answer % step !== 0 && Number(problem.a) > 0 && problem.answer % Number(problem.a) === 0) {
      step = Number(problem.a);
    }
    let milestones;
    let totalGroups;
    if (isAddSub) {
      const ans = Math.max(0, Math.round(Number(problem.answer) || 0));
      if (ans <= 1) {
        milestones = [ans];
        totalGroups = 1;
      } else if (ans <= 3) {
        milestones = [];
        for (let i = 1; i <= ans; i++) milestones.push(i);
        totalGroups = ans;
      } else {
        const m1 = Math.max(1, Math.floor(ans / 3));
        const m2 = Math.max(m1 + 1, Math.floor((ans * 2) / 3));
        milestones = [m1, m2, ans];
        totalGroups = 3;
      }
    } else {
      totalGroups = isDivide
        ? Math.max(1, Math.round(problem.answer))
        : Math.max(1, Math.round(problem.answer / step));
      milestones = buildHitMilestones(step, totalGroups, problem.answer);
    }
    const totalTaps = milestones.length;

    // Clear any prior charge
    state.monsters.forEach((other) => {
      if (other.id !== monster.id) other.charged = false;
    });

    monster.charged = true;
    monster.pausedProblem = null;
    monster.pausedProblemKey = null;
    monster.stepValue = step;
    monster.hitMilestones = milestones;
    monster.hitsTotal = totalTaps;
    monster.hitsDone = 0;
    monster.targetValue = problem.answer;
    const coinBonus = Number.isFinite(Number(opts.coinBonus))
      ? Math.max(0, Math.round(Number(opts.coinBonus)))
      : opts.speedCrit ? 3 : 0;
    const speedCrit = typeof opts.speedCrit === 'boolean' ? opts.speedCrit : coinBonus >= 3;
    monster.speedCritCharged = speedCrit;
    monster.coinBonusCharged = coinBonus;
    monster.questionLabel = `${problem.a} ${problem.op || '×'} ${problem.b} = ${problem.answer}`;
    monster.chargeState = 'idle';
    monster.stunTimer = Math.max(monster.stunTimer, 0.6);
    state.engagedMonsterId = monster.id;

    // Face each other cleanly
    h.facing = monster.x >= h.x ? 1 : -1;
    monster.facing = -h.facing;

    // Reward Fever Combo & Speed Crit
    h.comboCount += 1;
    if (h.comboCount >= 3 && h.feverTimer <= 0) {
      h.feverTimer = h.feverDuration;
      state.pendingToast = '🌈 FEVER COMBO! x3 — Double Gold & Rainbow Trails!';
      Audio.critFanfare();
      spawnSparkles(state, h.x, h.y, '#ff7be5', 22, 0.12);
    } else if (speedCrit) {
      Audio.critFanfare();
    } else {
      Audio.skillOpen();
    }

    recordSessionAnswer(state, opts);
    const hc = getActiveHeroClass();
    const mysticFastBonus =
      hc.fastAnswerBonus && (opts.fast || speedCrit) && !opts.usedHint && (opts.wrongAttempts || 0) === 0
        ? hc.fastAnswerBonus
        : 0;
    const effectiveCoinBonus = coinBonus + mysticFastBonus;
    if (effectiveCoinBonus > 0) {
      const feverBonus = h.feverTimer > 0 && coinBonus > 0 ? 2 : 0;
      const bonus = effectiveCoinBonus + feverBonus;
      awardCoins(state, bonus, 'speed');
      const baseLabel = opts.usedHint
        ? `🦉 Hint bonus +${coinBonus}🪙`
        : mysticFastBonus > 0
        ? `✨ Fast +${coinBonus}🪙 + Mystic +${mysticFastBonus}🪙`
        : speedCrit
        ? `⚡ Fast answer +${coinBonus}🪙`
        : `✨ Answer bonus +${coinBonus}🪙`;
      const label = feverBonus > 0
        ? `${baseLabel} · 🌈 Fever +${feverBonus}🪙 = +${bonus}🪙`
        : `${baseLabel}!`;
      addPopup(state, h.x, h.y - 0.08, label, '#ffe54d', 1.25);
    }

    const groupSizes = milestones.map((v, i) => v - (i ? milestones[i - 1] : 0));
    if (isAddSub) {
      monster.hitExplanation =
        totalTaps === 1
          ? problem.answer === 0
            ? '1 instant star hit!'
            : `1 star hit = ${problem.answer}`
          : `Step up ${milestones.join(' → ')} (${totalTaps} hits)`;
    } else {
      monster.hitExplanation = totalGroups === totalTaps
        ? `${totalGroups} group${totalGroups === 1 ? '' : 's'} = ${totalTaps} tap${totalTaps === 1 ? '' : 's'}`
        : `Grouped ${groupSizes.join(' + ')} = ${problem.answer} in ${totalTaps} taps`;
    }
    const tapMsg = totalTaps === 1
      ? `✨ 1 HIT FINISHER! (${monster.hitExplanation})`
      : `⚔️ TAP HIT ${totalTaps}× → ${problem.answer}! ${monster.hitExplanation}`;
    addPopup(state, monster.x, monster.y - 0.075, tapMsg, '#8ef5ff', 1.2);
    addBurst(state, monster.x, monster.y, 'strike', 0.065);
    spawnSparkles(state, monster.x, monster.y, '#ffe866', 14, 0.09);

    return monster;
  }

  function getIslandSafeLanding(state) {
    const h = state && state.hero ? state.hero : { x: 0.47, y: 0.47 };
    const rp = World.LANDMARKS && World.LANDMARKS.islandReturnPad;
    if (
      rp &&
      rp.target &&
      World.isWalkable(rp.target.x, rp.target.y, 0.009) &&
      !World.pointInIsland(rp.target.x, rp.target.y)
    ) {
      return { x: rp.target.x, y: rp.target.y };
    }
    if (World.findNearestMainlandWalkable) {
      return World.findNearestMainlandWalkable(h.x, h.y);
    }
    const sp = World.LANDMARKS && World.LANDMARKS.heroSpawn;
    return sp ? { x: sp.x, y: sp.y } : { x: 0.47, y: 0.47 };
  }

  function triggerIslandReturn(state, continueTarget) {
    if (!state || !state.hero) return { ok: false };
    const h = state.hero;
    if (h.bounceArc) return { ok: true, bouncing: true };
    const rp = World.LANDMARKS && World.LANDMARKS.islandReturnPad;
    const land = getIslandSafeLanding(state);
    state.autoRoute = null;
    state.chestPausedHold = false;
    h.islandEdgePushTimer = 0;
    Audio.bounceLaunch();
    addPopup(
      state,
      rp ? rp.x : h.x,
      (rp ? rp.y : h.y) - 0.04,
      (rp && rp.popup) || 'HOP BACK! ✨',
      '#8cf6ff',
      1.18
    );
    startBounceArc(h, land.x, land.y, 0.12, 0.82, () => {
      state.goShieldUntil = Math.max(state.goShieldUntil || 0, (state.time || 0) + 3);
      if (
        continueTarget &&
        Number.isFinite(continueTarget.x) &&
        Number.isFinite(continueTarget.y) &&
        !World.pointInIsland(continueTarget.x, continueTarget.y)
      ) {
        setAutoRoute(state, continueTarget.x, continueTarget.y, continueTarget.label || 'Destination');
      }
    });
    return { ok: true, islandReturn: true, target: land };
  }

  function setAutoRoute(state, tx, ty, label, opts) {
    if (!state || !state.hero || !World.findWalkablePath) return { ok: false };
    const h = state.hero;
    const options = opts || {};

    // Never try to draw or walk a mainland route directly across water/trees from an island.
    if (World.pointInIsland && World.pointInIsland(h.x, h.y) && !World.pointInIsland(tx, ty)) {
      const rp = World.LANDMARKS && World.LANDMARKS.islandReturnPad;
      const continueTo = { x: tx, y: ty, label: label || 'Destination' };
      if (!rp || dist(h.x, h.y, rp.x, rp.y) <= Math.max(rp.radius || 0.04, 0.055)) {
        const res = triggerIslandReturn(state, continueTo);
        return { ok: !!res.ok, islandReturn: true, waypoints: 1, label: continueTo.label };
      }
      const toPad = World.findWalkablePath(h.x, h.y, rp.x, rp.y) || [{ x: rp.x, y: rp.y }];
      state.autoRoute = {
        waypoints: toPad,
        label: (rp && rp.label) || 'Slide Back',
        destX: rp.x,
        destY: rp.y,
        requestedX: tx,
        requestedY: ty,
        snapped: false,
        islandExit: true,
        continueTo,
        allowBounce: false,
        stuckTimer: 0,
        lastX: h.x,
        lastY: h.y,
        repaths: 0,
      };
      spawnSparkles(state, rp.x, rp.y, '#8cf6ff', 10, 0.06);
      return { ok: true, islandExit: true, waypoints: toPad.length, label: continueTo.label };
    }

    const path = World.findWalkablePath(h.x, h.y, tx, ty);
    if (!path || path.length === 0) return { ok: false };
    const destX = path[path.length - 1].x;
    const destY = path[path.length - 1].y;
    state.autoRoute = {
      waypoints: path,
      label: label || 'Destination',
      destX,
      destY,
      requestedX: tx,
      requestedY: ty,
      snapped: Math.hypot(destX - tx, destY - ty) > 0.04,
      islandExit: false,
      continueTo: null,
      allowBounce: !!options.allowBounce,
      stuckTimer: 0,
      lastX: h.x,
      lastY: h.y,
      repaths: 0,
    };
    spawnSparkles(state, state.autoRoute.destX, state.autoRoute.destY, '#ffe866', 10, 0.06);
    return { ok: true, waypoints: path.length, label: state.autoRoute.label };
  }

  function clearAutoRoute(state) {
    if (state) state.autoRoute = null;
  }

  function addTapRipple(state, x, y, color = '#ffe966') {
    if (!state || !state.tapRipples) return;
    state.tapRipples.push({ x, y, color, life: 0.48, maxLife: 0.48 });
  }

  function petTheCompanion(state) {
    if (!state || !state.pet) return null;
    const p = state.pet;
    const shopVis =
      typeof window !== 'undefined' && window.StarlightShop
        ? window.StarlightShop.getEquippedVisuals()
        : null;
    const petSpec = shopVis && shopVis.pet ? shopVis.pet : null;
    const friendship = getActivePetFriendship();
    const name = (petSpec && petSpec.shortName) || 'Sparky';
    p.happyFlipTimer = 0.65;
    p.zHeight = 0.06;
    p.cheer = {
      text: friendship.hasCrown ? '👑 ❤️ Best Friends!' : '❤️ Happy!',
      timer: 2.1,
    };
    spawnSparkles(state, p.x, p.y - 0.02, '#ff85c0', 14, 0.08);
    // Floating pink hearts rising from the companion pet!
    for (let i = 0; i < 5; i++) {
      state.particles.push({
        x: p.x + (Math.random() - 0.5) * 0.036,
        y: p.y - 0.03 - Math.random() * 0.015,
        vx: (Math.random() - 0.5) * 0.022,
        vy: -0.042 - Math.random() * 0.025,
        color: i % 2 === 0 ? '#ff6fa8' : '#ff9ec7',
        size: 5 + Math.random() * 2,
        life: 0.78 + Math.random() * 0.25,
        maxLife: 1.0,
        heart: true,
      });
    }
    addPopup(state, p.x, p.y - 0.068, `❤️ ${name} loves you!`, '#ff94c8', 1.2);
    if (Audio.petChirp) Audio.petChirp();
    else Audio.hintChime();
    return { petName: name, friendship };
  }

  function triggerPetBattleAssist(state, monster, isFinisher) {
    if (!state || !state.pet || !monster) return;
    const p = state.pet;
    const shopVis =
      typeof window !== 'undefined' && window.StarlightShop
        ? window.StarlightShop.getEquippedVisuals()
        : null;
    const petSpec = shopVis && shopVis.pet ? shopVis.pet : null;
    const kind = (petSpec && petSpec.attackKind) || 'bolt';
    const col = (petSpec && petSpec.attackColor) || '#78eaff';
    const moveName = (petSpec && petSpec.battleMove) || 'Starfire Bolt';
    const petName = (petSpec && petSpec.shortName) || 'Sparky';

    p.attackTimer = 0.42;
    p.attackTargetX = monster.x;
    p.attackTargetY = monster.y;
    p.facing = monster.x >= p.x ? 1 : -1;

    if (Audio.petAttack) Audio.petAttack(kind);

    if (kind === 'stomp') {
      addBurst(state, monster.x, monster.y, 'bounce', 0.11);
      spawnSparkles(state, monster.x, monster.y, col, 16, 0.1);
    } else if (kind === 'heal') {
      state.petProjectiles.push({
        sx: p.x,
        sy: p.y - 0.02,
        tx: monster.x,
        ty: monster.y - 0.02,
        color: col,
        kind: 'beam',
        life: 0.34,
        maxLife: 0.34,
      });
      const healAmt = (petSpec && petSpec.healHero) || 5;
      if (state.hero.hp < state.hero.maxHp) {
        state.hero.hp = Math.min(state.hero.maxHp, state.hero.hp + healAmt);
        addPopup(state, state.hero.x, state.hero.y - 0.075, `+${healAmt} ❤️`, '#7dff9e', 1.05);
      }
    } else {
      const count = kind === 'magic' ? 3 : 1;
      for (let i = 0; i < count; i++) {
        state.petProjectiles.push({
          sx: p.x,
          sy: p.y - 0.02 + (i - 1) * 0.01,
          tx: monster.x,
          ty: monster.y - 0.02,
          color: col,
          kind,
          life: 0.28 + i * 0.06,
          maxLife: 0.28 + i * 0.06,
        });
      }
    }

    if (isFinisher) {
      const friendship = getActivePetFriendship();
      p.happyFlipTimer = 0.7;
      const baseCheer = (petSpec && petSpec.cheer) || 'Yay! ✨';
      p.cheer = {
        text: friendship.hasSpecialCheer ? `👑 BESTIE ${baseCheer}` : baseCheer,
        timer: friendship.hasSpecialCheer ? 3.0 : 2.6,
      };
      if (friendship.hasSpecialCheer) {
        for (let i = 0; i < 4; i++) {
          state.particles.push({
            x: p.x + (Math.random() - 0.5) * 0.03,
            y: p.y - 0.035,
            vx: (Math.random() - 0.5) * 0.028,
            vy: -0.048 - Math.random() * 0.02,
            color: i % 2 === 0 ? '#ffd84d' : '#ff7eb6',
            size: 5.5,
            life: 0.85,
            maxLife: 0.85,
            heart: true,
          });
        }
      }
      return Math.max(1, getGearStats().petPower || 1);
    }
    p.cheer = { text: `${moveName}!`, timer: 1.1 };
    return 0;
  }

  function applyChargedHit(state, m, opts = {}) {
    const h = state.hero;
    const ang = Math.atan2(m.y - h.y, m.x - h.x);
    const nf = m.x >= h.x ? 1 : -1;
    if (nf !== h.facing) {
      h.facing = nf;
      h.turnSquish = 0.7;
    }

    const hitSteps = Math.max(1, opts.hitSteps || 1);
    const milestones = Array.isArray(m.hitMilestones) && m.hitMilestones.length === m.hitsTotal
      ? m.hitMilestones
      : null;
    const prevCount = m.hitsDone > 0
      ? (milestones ? milestones[m.hitsDone - 1] : m.hitsDone * m.stepValue)
      : 0;
    m.hitsDone = Math.min(m.hitsTotal, m.hitsDone + hitSteps);
    const currentCount = milestones ? milestones[m.hitsDone - 1] : m.hitsDone * m.stepValue;
    const stepDelta = Math.max(1, currentCount - prevCount);
    const isFinisher = m.hitsDone >= m.hitsTotal;

    if (!isFinisher) {
      const remainFrac = Math.max(0.08, (m.hitsTotal - m.hitsDone) / m.hitsTotal);
      if (m.isBoss) {
        const maxP = m.bossMaxPhases || 3;
        const baseFrac = (maxP - (m.bossPhase || 1)) / maxP;
        const hpFrac = baseFrac + (remainFrac / maxP);
        m.hp = Math.max(1, Math.round(m.maxHp * hpFrac));
        const tSet = m.taunts || BOSS_TAUNTS;
        const pool = m.bossPhase === 1 ? tSet.phase1Hits : tSet.phase2Hits;
        m.taunt = { text: pool[(m.hitsDone - 1) % pool.length], timer: 2.6 };
      } else {
        m.hp = Math.max(1, Math.round(m.maxHp * remainFrac));
      }
      m.hitFlash = 0.18;
      const swordPower = getGearStats().swordPower || 0;
      const knock = opts.knockScale || 0.032 + swordPower * 0.01;
      m.knockX = Math.cos(ang) * knock;
      m.knockY = Math.sin(ang) * knock;
      m.stunTimer = Math.max(m.stunTimer || 0, opts.stunSec || swordPower * 0.18);
      m.emote = {
        text: opts.emote || (m.behavior === 'hop' ? '💧' : '!'),
        timer: 0.75,
        color: opts.color || (m.behavior === 'hop' ? '#61d0ff' : '#ff5252'),
      };

      const heroCls = getActiveHeroClass();
      if (!opts.skipDefaultSlash) {
        addClassHitVfx(state, heroCls.id, h.x, h.y, m.x, m.y, ang, false);
      }
      spawnDustPuff(state, h.x, h.y, 3, 0.012);
      const swordSpk =
        typeof window !== 'undefined' && window.StarlightShop
          ? window.StarlightShop.getEquippedVisuals().sword
          : null;
      const hitSpkColor =
        opts.color ||
        (swordSpk && swordSpk.sparkle) ||
        (m.isBoss && m.shieldActive ? '#7be8ff' : '#fff099');
      spawnSparkles(state, m.x, m.y, hitSpkColor, 16 + swordPower * 3, 0.1 + swordPower * 0.006);
      Audio.swordSwing();
      Audio.hitPop();
      triggerPetBattleAssist(state, m, false);

      const prefix = opts.label ? `${opts.label} ` : '';
      const stepLabel =
        stepDelta === 1 && currentCount === 1
          ? `${prefix}${currentCount}!`
          : `${prefix}+${stepDelta} → ${currentCount}!`;
      addPopup(state, m.x, m.y - 0.055, stepLabel, opts.color || '#ffe85c', opts.label ? 1.32 : 1.25);

      if (m.hitsTotal - m.hitsDone === 1) {
        const hype = m.isBoss && m.bossPhase === 1
          ? '🛡️ BREAK SHIELD READY!'
          : m.isBoss && m.bossPhase === 2
          ? '⚡ CRACK ARMOR READY!'
          : '✨ FINISHER READY!';
        addPopup(state, h.x, h.y - 0.085, hype, '#7cf5ff', 1.2);
      }

      return {
        hit: true,
        isFinisher: false,
        currentCount,
        hitsDone: m.hitsDone,
        hitsTotal: m.hitsTotal,
        monster: m,
      };
    }

    // ================= BOSS PHASE TRANSITIONS (3-Round Solo Boss Duel!) =================
    const bossMaxP = m.bossMaxPhases || 3;
    if (m.isBoss && m.bossPhase < bossMaxP) {
      const nextPhase = m.bossPhase + 1;
      m.bossPhase = nextPhase;
      m.shieldActive = false;
      m.charged = false;
      m.pausedProblem = null;
      m.pausedProblemKey = null;
      m.hitsDone = 0;
      m.hp = Math.max(1, Math.round(m.maxHp * ((bossMaxP - nextPhase + 1) / bossMaxP)));
      m.hitFlash = 0.25;
      m.stunTimer = 1.6;
      m.engageCooldown = 1.8;
      const tSet = m.taunts || BOSS_TAUNTS;
      m.taunt = {
        text: nextPhase === 2 ? tSet.phase2Start : 'Whoa! One more spell and my crown flies off!',
        timer: 4.5,
      };
      state.engagedMonsterId = null;
      setEncounterHold(state);
      if (typeof window !== 'undefined' && window.StarlightStorage && window.StarlightStorage.updateSection) {
        window.StarlightStorage.updateSection('resume', serializeResume(state));
      }
      state.hitStopTimer = 0.07;

      state.beams.push({ x: m.x, y: m.y, color: opts.color || (nextPhase === 2 ? '#6ee8ff' : '#ffd84d'), life: 0.78, maxLife: 0.78 });
      addBurst(state, m.x, m.y, 'shieldBreak', 0.16);
      addBurst(state, m.x, m.y, 'bounce', 0.11);
      addSlash(state, h.x, h.y, ang, 0.135, true, true);
      spawnSparkles(state, m.x, m.y, opts.color || '#6ce2ff', 28, 0.14);
      spawnSparkles(state, m.x, m.y, '#ffe85c', 18, 0.11);
      World.triggerShake(9, 0.34);

      Audio.skillBlast('strike');
      Audio.critFanfare();
      const breakBanner = nextPhase === 2 ? `${currentCount}! 🛡️ SHIELD SHATTERED!` : `${currentCount}! ⚡ ARMOR CRACKED!`;
      addPopup(state, m.x, m.y - 0.09, breakBanner, '#70f0ff', 1.45);
      state.pendingToast = nextPhase === 2
        ? `👑 ROUND 2/${bossMaxP}! Shield shattered — walk up for Spell #2!`
        : `👑 FINAL ROUND ${bossMaxP}/${bossMaxP}! One last spell for the Mega Crown Finisher!`;

      for (let c = 0; c < 2; c++) spawnLoot(state, m.x, m.y, 'coin', 2);
      spawnLoot(state, m.x, m.y, 'apple', 30);

      return {
        hit: true,
        isFinisher: true,
        phaseTransition: true,
        newPhase: nextPhase,
        currentCount,
        hitsDone: m.hitsTotal,
        hitsTotal: m.hitsTotal,
        monster: m,
      };
    }

    // ================= FANCY SKILL FINISHER (Normal Mob OR Boss Phase 2 KO!) =================
    const style = m.isBoss
      ? { key: 'rainbow', title: '👑 MEGA RAINBOW CROWN FINISHER!', color: '#ffe45c', beam: '#ff8ef0' }
      : opts.finisherStyle
      ? opts.finisherStyle
      : FINISHER_STYLES[state.finisherIndex % FINISHER_STYLES.length];
    state.finisherIndex += 1;

    m.hp = 0;
    m.hitFlash = 0.25;
    m.taunt = null;
    state.engagedMonsterId = null;
    state.hitStopTimer = 0.08;

    state.beams.push({ x: m.x, y: m.y, color: style.beam, life: 0.78, maxLife: 0.78 });
    if (m.isBoss) {
      state.beams.push({ x: m.x - 0.025, y: m.y, color: '#6ee8ff', life: 0.68, maxLife: 0.68 });
      state.beams.push({ x: m.x + 0.025, y: m.y, color: '#ffe85c', life: 0.68, maxLife: 0.68 });
    }
    const finHeroCls = getActiveHeroClass();
    addBurst(state, m.x, m.y, style.key === 'rainbow' ? 'strike' : style.key, m.isBoss ? 0.2 : 0.16);
    addBurst(state, m.x, m.y, 'bounce', 0.12);
    addBurst(state, h.x, h.y, 'shieldBreak', 0.09);
    addClassHitVfx(state, finHeroCls.id, h.x, h.y, m.x, m.y, ang, true);
    spawnAfterimage(state, h.x, h.y, h.facing, h.zHeight, true);
    spawnSparkles(state, m.x, m.y, style.color, m.isBoss ? 34 : 26, 0.14);
    spawnSparkles(state, m.x, m.y, '#ffe85c', m.isBoss ? 24 : 18, 0.11);
    World.triggerShake((m.isBoss ? 12 : 10) + (finHeroCls.extraShake || 0), 0.42);

    Audio.skillBlast(style.key === 'bash' ? 'bash' : 'strike');
    Audio.critFanfare();
    const petBonus = triggerPetBattleAssist(state, m, true) || 0;

    addPopup(state, m.x, m.y - 0.085, `${currentCount}! ${style.title}`, style.color, m.isBoss ? 1.42 : 1.32);

    const swordBonus = getGearStats().swordPower || 0;
    const cardPerk = getEquippedCardPerk();
    const cardBonus = (cardPerk && cardPerk.finisherCoinBonus) || 0;
    const classBonus = finHeroCls.finisherCoinBonus || 0;
    const wasBoss = !!m.isBoss;
    if (wasBoss) {
      const activeSticker =
        typeof window !== 'undefined' && window.StarlightShop && window.StarlightShop.getActiveSticker
          ? window.StarlightShop.getActiveSticker()
          : null;
      if (activeSticker) {
        triggerHeroEmote(state, activeSticker.icon, 3.0, { isSticker: true, stickerName: activeSticker.name });
      } else {
        triggerHeroEmote(state, '🎉', 2.8);
      }
    }
    killMonster(state, m, { swordBonus, petBonus, cardBonus, classBonus });

    return {
      hit: true,
      isFinisher: true,
      bossDefeated: wasBoss,
      finisherStyle: style.key,
      currentCount,
      hitsDone: m.hitsDone,
      hitsTotal: m.hitsTotal,
      monster: m,
    };
  }

  function performManualHit(state) {
    const h = state.hero;
    if (h.bounceArc) return { hit: false, reason: 'bouncing' };
    if (h.hitCooldown > 0) return { hit: false, reason: 'cooldown' };
    const hc = getActiveHeroClass();

    const m = getChargedMonster(state);
    if (m) {
      h.hitCooldown = 0.22;
      h.attackWindup = 0.05;
      triggerHeroAttackPose(state, 0.35);

      // Gently pull Hero into range (Sunstone Artificer has longer ranged beam reach!)
      const dx = m.x - h.x;
      const dy = m.y - h.y;
      const d = Math.hypot(dx, dy);
      const meleePullThresh = hc.id === 'sunstone_artificer' ? 0.16 : 0.085;
      const maxPullStep = hc.id === 'sunstone_artificer' ? 0.095 : 0.06;
      if (d > meleePullThresh) {
        const pull = Math.min(d - (meleePullThresh - 0.02), maxPullStep);
        const res = World.resolveMovement(h.x, h.y, h.x + (dx / d) * pull, h.y + (dy / d) * pull);
        h.x = res.x;
        h.y = res.y;
      }

      return applyChargedHit(state, m);
    }

    // No monster currently charged: prioritize nearby uncharged monster (Sunstone Artificer reaches farther!)
    const nearby = findNearestUnchargedMonster(state, hc.hitReach || 0.16);
    if (nearby) {
      return { hit: false, promptMonster: nearby };
    }

    const crateReach = hc.id === 'sunstone_artificer' ? 0.14 : 0.095;
    const crate = state.crates.find((c) => c.alive && dist(h.x, h.y, c.x, c.y) <= crateReach);
    if (crate) {
      h.hitCooldown = 0.28;
      triggerHeroAttackPose(state, 0.35);
      const ang = Math.atan2(crate.y - h.y, crate.x - h.x);
      h.facing = crate.x >= h.x ? 1 : -1;
      addClassHitVfx(state, hc.id, h.x, h.y, crate.x, crate.y, ang, hc.id === 'jade_brawler');
      Audio.swordSwing();
      const baseCrateDmg = hc.crateDamage || 25;
      const dmg = Math.max(baseCrateDmg, baseCrateDmg + (getGearStats().swordPower || 0) * 10);
      damageCrate(state, crate, dmg);
      if (hc.crateShockwaveRadius > 0) {
        addBurst(state, crate.x, crate.y, 'bounce', hc.crateShockwaveRadius);
        state.crates.forEach((other) => {
          if (other.id !== crate.id && other.alive && dist(crate.x, crate.y, other.x, other.y) <= hc.crateShockwaveRadius) {
            damageCrate(state, other, baseCrateDmg);
          }
        });
      }
      return { hit: true, isFinisher: false, crateHit: true };
    }

    // Playful dry swing so pressing HIT! always feels snappy
    h.hitCooldown = 0.3;
    triggerHeroAttackPose(state, 0.35);
    const dryTx = h.x + h.facing * (hc.id === 'sunstone_artificer' ? 0.12 : 0.075);
    addClassHitVfx(state, hc.id, h.x, h.y, dryTx, h.y, h.facing > 0 ? 0 : Math.PI, false);
    spawnDustPuff(state, h.x, h.y, 2, 0.01);
    Audio.swordSwing();
    return { hit: false, drySwing: true };
  }

  function performClassSkill(state) {
    if (!state || !state.hero) return { ok: false, reason: 'invalid' };
    const h = state.hero;
    if (h.bounceArc) return { ok: false, reason: 'bouncing' };
    const hc = getActiveHeroClass();
    const sk = getClassSkill(hc.id);
    if ((h.cooldowns.class_skill || 0) > 0.05) {
      return { ok: false, reason: 'cooldown', skill: sk, remaining: h.cooldowns.class_skill };
    }
    const cdMult = hc.skillCooldownMult || 1.0;
    h.cooldowns.class_skill = Number((sk.cooldown * cdMult).toFixed(2));
    triggerHeroAttackPose(state, 0.35);

    const m = getChargedMonster(state);
    const origin = getHeroVfxOrigin(hc.id, h);

    if (hc.id === 'knight') {
      // Star Guard: brief golden shield + light counter-burst around hero
      h.shieldTimer = Math.max(h.shieldTimer || 0, 4.5);
      h.guardFlash = 0.65;
      addBurst(state, h.x, h.y, 'shieldBreak', 0.15);
      addBurst(state, h.x, h.y, 'heal', 0.11);
      spawnSparkles(state, h.x, h.y, '#ffe866', 24, 0.12);
      state.classEffects.push({ kind: 'star_guard', sx: h.x, sy: h.y - 0.02, tx: h.x, ty: h.y - 0.02, life: 0.55, maxLife: 0.55 });
      if (Audio.skillBlast) Audio.skillBlast('heal');
      state.crates.forEach((c) => {
        if (c.alive && dist(h.x, h.y, c.x, c.y) <= 0.16) damageCrate(state, c, 35);
      });
      state.monsters.forEach((mob) => {
        if (!mob.alive || (m && mob.id === m.id)) return;
        const d = dist(h.x, h.y, mob.x, mob.y);
        if (d < 0.16 && d > 0.001) {
          mob.knockX = ((mob.x - h.x) / d) * 0.05;
          mob.knockY = ((mob.y - h.y) / d) * 0.05;
          mob.stunTimer = Math.max(mob.stunTimer || 0, 0.9);
        }
      });
      if (m && dist(h.x, h.y, m.x, m.y) <= 0.24) {
        const res = applyChargedHit(state, m, {
          label: '🛡️ STAR GUARD!',
          color: '#ffe866',
          emote: '🛡️',
          stunSec: 1.1,
        });
        return Object.assign({ ok: true, classSkill: sk.id }, res);
      }
      addPopup(state, h.x, h.y - 0.065, '🛡️ STAR GUARD!', '#ffe866', 1.28);
      return { ok: true, classSkill: sk.id, hit: false };
    }

    if (hc.id === 'silk_ranger') {
      // Silk Trap: glowing star-silk web net that slows nearby critters & pulls nearby coins
      const cx = m ? m.x : h.x + h.facing * 0.07;
      const cy = m ? m.y : h.y;
      state.classEffects.push({ kind: 'silk_trap', sx: origin.x, sy: origin.y, tx: cx, ty: cy, life: 0.72, maxLife: 0.72 });
      spawnSparkles(state, cx, cy, '#96f2ff', 24, 0.13);
      if (Audio.frostDash) Audio.frostDash();
      else Audio.hintChime();
      let slowedCount = 0;
      state.monsters.forEach((mob) => {
        if (!mob.alive) return;
        if (dist(cx, cy, mob.x, mob.y) <= 0.24 || dist(h.x, h.y, mob.x, mob.y) <= 0.24) {
          mob.slowTimer = Math.max(mob.slowTimer || 0, 4.0);
          mob.stunTimer = Math.max(mob.stunTimer || 0, 0.65);
          slowedCount += 1;
        }
      });
      state.crates.forEach((c) => {
        if (c.alive && dist(cx, cy, c.x, c.y) <= 0.15) damageCrate(state, c, 25);
      });
      // Pull nearby coins/loots cleanly straight to hero (including any freshly dropped crate coins!)
      let pulled = 0;
      (state.loots || []).forEach((lt) => {
        if (dist(h.x, h.y, lt.x, lt.y) <= 0.48) {
          lt.magnetized = true;
          pulled += 1;
        }
      });
      if (m && dist(h.x, h.y, m.x, m.y) <= 0.25) {
        const res = applyChargedHit(state, m, {
          label: '🕸️ SILK TRAP!',
          color: '#78eeff',
          emote: '🕸️',
          stunSec: 1.2,
          skipDefaultSlash: true,
        });
        return Object.assign({ ok: true, classSkill: sk.id, slowedCount, pulled }, res);
      }
      addPopup(state, cx, cy - 0.06, pulled > 0 ? '🕸️ SILK TRAP! +Coins!' : '🕸️ SILK TRAP!', '#8cf4ff', 1.28);
      return { ok: true, classSkill: sk.id, slowedCount, pulled, hit: false };
    }

    if (hc.id === 'astral_mystic') {
      // Portal Nova: expanding golden rune ring that hits charged target & damages nearby crates
      state.classEffects.push({ kind: 'portal_nova', sx: origin.x, sy: origin.y, tx: h.x, ty: h.y, life: 0.65, maxLife: 0.65 });
      addBurst(state, h.x, h.y, 'strike', 0.18);
      spawnSparkles(state, h.x, h.y, '#ffe066', 26, 0.14);
      World.triggerShake(5, 0.22);
      if (Audio.prismBeam) Audio.prismBeam();
      else Audio.skillBlast('strike');
      state.crates.forEach((c) => {
        if (c.alive && dist(h.x, h.y, c.x, c.y) <= 0.24) damageCrate(state, c, 50);
      });
      if (m && dist(h.x, h.y, m.x, m.y) <= 0.30) {
        const res = applyChargedHit(state, m, {
          label: '🌀 PORTAL NOVA!',
          color: '#ffe066',
          emote: '✨',
          stunSec: 1.0,
          skipDefaultSlash: true,
        });
        return Object.assign({ ok: true, classSkill: sk.id }, res);
      }
      addPopup(state, h.x, h.y - 0.065, '🌀 PORTAL NOVA!', '#ffe066', 1.3);
      return { ok: true, classSkill: sk.id, hit: false };
    }

    if (hc.id === 'sunstone_artificer') {
      // Star Volley: homing golden gauntlet star-missiles at nearby target & crates
      const targets = [];
      if (m) targets.push({ x: m.x, y: m.y, kind: 'monster', ref: m });
      state.crates.forEach((c) => {
        if (c.alive && dist(h.x, h.y, c.x, c.y) <= 0.34) {
          targets.push({ x: c.x, y: c.y, kind: 'crate', ref: c });
        }
      });
      if (targets.length === 0) {
        targets.push({ x: h.x + h.facing * 0.20, y: h.y - 0.02, kind: 'air' });
        targets.push({ x: h.x + h.facing * 0.24, y: h.y + 0.015, kind: 'air' });
      }
      if (m) h.facing = m.x >= h.x ? 1 : -1;
      const fireOrigin = getHeroVfxOrigin('sunstone_artificer', h);
      const volleyCount = Math.max(3, Math.min(4, targets.length));
      for (let i = 0; i < volleyCount; i++) {
        const tgt = targets[i % targets.length];
        state.classEffects.push({
          kind: 'star_volley',
          sx: fireOrigin.x,
          sy: fireOrigin.y,
          tx: tgt.x + (i - 1) * 0.01,
          ty: tgt.y - 0.015 + (i % 2 ? -0.01 : 0.01),
          arcDir: i % 2 === 0 ? -1 : 1,
          life: 0.44 + i * 0.05,
          maxLife: 0.44 + i * 0.05,
        });
        if (tgt.kind === 'crate' && tgt.ref && tgt.ref.alive) {
          damageCrate(state, tgt.ref, 50);
        }
      }
      spawnSparkles(state, fireOrigin.x, fireOrigin.y, '#ffb838', 18, 0.11);
      World.triggerShake(5, 0.2);
      if (Audio.skillBlast) Audio.skillBlast('strike');
      if (m) {
        const res = applyChargedHit(state, m, {
          label: '🌟 STAR VOLLEY!',
          color: '#ffb838',
          emote: '🌟',
          knockScale: 0.045,
          skipDefaultSlash: true,
        });
        return Object.assign({ ok: true, classSkill: sk.id }, res);
      }
      addPopup(state, h.x, h.y - 0.065, '🌟 STAR VOLLEY!', '#ffb838', 1.3);
      return { ok: true, classSkill: sk.id, hit: false };
    }

    // Jade Brawler: Titan Smash — heavy emerald ground-pound shockwave with shake bouncing critters & smashing crates
    state.classEffects.push({ kind: 'titan_smash', sx: origin.x, sy: origin.y, tx: h.x + h.facing * 0.03, ty: h.y, life: 0.56, maxLife: 0.56 });
    addBurst(state, h.x, h.y, 'bounce', 0.20);
    spawnSparkles(state, h.x, h.y, '#56e88d', 30, 0.15);
    World.triggerShake(12, 0.36);
    if (Audio.meteorCrash) Audio.meteorCrash();
    else Audio.skillBlast('bash');
    state.crates.forEach((c) => {
      if (c.alive && dist(h.x, h.y, c.x, c.y) <= 0.24) damageCrate(state, c, 50);
    });
    state.monsters.forEach((mob) => {
      if (!mob.alive || (m && mob.id === m.id)) return;
      const d = dist(h.x, h.y, mob.x, mob.y);
      if (d < 0.23 && d > 0.001) {
        mob.knockX = ((mob.x - h.x) / d) * 0.08;
        mob.knockY = ((mob.y - h.y) / d) * 0.08;
        mob.stunTimer = Math.max(mob.stunTimer || 0, 1.4);
      }
    });
    if (m && dist(h.x, h.y, m.x, m.y) <= 0.26) {
      const res = applyChargedHit(state, m, {
        label: '💥 TITAN SMASH!',
        color: '#56e88d',
        emote: '💥',
        stunSec: 1.5,
        knockScale: 0.065,
        skipDefaultSlash: true,
      });
      return Object.assign({ ok: true, classSkill: sk.id }, res);
    }
    addPopup(state, h.x, h.y - 0.065, '💥 TITAN SMASH!', '#56e88d', 1.35);
    return { ok: true, classSkill: sk.id, hit: false };
  }

  function performActionSkill(state, skillId) {
    const h = state.hero;
    const sk = getSkillById(skillId);
    if (!sk) return { ok: false, reason: 'unknown' };
    if (h.bounceArc) return { ok: false, reason: 'bouncing' };
    if (!isSkillUnlocked(skillId, state)) {
      return {
        ok: false,
        reason: 'locked',
        skill: sk,
        message: `🔒 Unlock ${sk.emoji} ${sk.fullName} by reaching Map ${sk.unlockMap} (${sk.unlockBiomeName})!`,
      };
    }
    if ((h.cooldowns[skillId] || 0) > 0.05) {
      return {
        ok: false,
        reason: 'cooldown',
        skill: sk,
        remaining: h.cooldowns[skillId],
      };
    }

    const cdMult = (getActiveHeroClass().skillCooldownMult) || 1.0;
    h.cooldowns[skillId] = Number((sk.cooldown * cdMult).toFixed(2));
    triggerHeroAttackPose(state, 0.35);
    const m = getChargedMonster(state);

    if (skillId === 'frost_dash') {
      let dirX = Math.abs(h.vx) > 0.1 || Math.abs(h.vy) > 0.1 ? h.vx : h.facing;
      let dirY = Math.abs(h.vx) > 0.1 || Math.abs(h.vy) > 0.1 ? h.vy : 0;
      if (m) {
        const dx = m.x - h.x;
        const dy = m.y - h.y;
        const d = Math.hypot(dx, dy) || 1;
        dirX = dx / d;
        dirY = dy / d;
      } else {
        const mag = Math.hypot(dirX, dirY) || 1;
        dirX /= mag;
        dirY /= mag;
      }
      if (Math.abs(dirX) > 0.05) h.facing = dirX >= 0 ? 1 : -1;
      h.dashTimer = 0.28;
      const dashDist = m ? Math.min(0.16, Math.max(0.05, dist(h.x, h.y, m.x, m.y) - 0.04)) : 0.14;
      for (let step = 1; step <= 4; step++) {
        const next = World.resolveMovement(h.x, h.y, h.x + dirX * (dashDist / 4), h.y + dirY * (dashDist / 4));
        h.x = next.x;
        h.y = next.y;
        spawnAfterimage(state, h.x, h.y, h.facing, h.zHeight, true);
        spawnSparkles(state, h.x, h.y, '#7ef0ff', 4, 0.06);
        state.crates.forEach((c) => {
          if (c.alive && dist(h.x, h.y, c.x, c.y) <= 0.085) damageCrate(state, c, 25);
        });
      }
      // Chill nearby critters along the frost trail
      state.monsters.forEach((mob) => {
        if (mob.alive && dist(h.x, h.y, mob.x, mob.y) <= 0.16) {
          mob.slowTimer = Math.max(mob.slowTimer || 0, 3.5);
        }
      });
      addBurst(state, h.x, h.y, 'shieldBreak', 0.12);
      if (Audio.frostDash) Audio.frostDash();
      else Audio.skillBlast('strike');
      if (m) {
        m.slowTimer = Math.max(m.slowTimer || 0, 3.5);
        const res = applyChargedHit(state, m, {
          hitSteps: 2,
          label: '❄️ FROST ×2!',
          color: '#78f0ff',
          emote: '❄️',
          stunSec: 1.4,
          knockScale: 0.042,
          finisherStyle: { key: 'strike', title: '❄️ GLACIAL FROST FINISHER!', color: '#78f0ff', beam: '#78f0ff' },
        });
        return Object.assign({ ok: true, skillId }, res);
      }
      addPopup(state, h.x, h.y - 0.06, '❄️ FROST DASH!', '#7ef0ff', 1.25);
      return { ok: true, skillId, hit: false };
    }

    if (skillId === 'star_whirlwind') {
      h.spinTimer = 0.52;
      h.zHeight = Math.max(h.zHeight, 0.026);
      for (let k = 0; k < 3; k++) {
        addSlash(state, h.x, h.y, (k * Math.PI * 2) / 3, 0.125, true, true);
      }
      addBurst(state, h.x, h.y, 'heal', 0.16);
      addBurst(state, h.x, h.y, 'bounce', 0.11);
      spawnSparkles(state, h.x, h.y, '#8dff9b', 24, 0.13);
      spawnSparkles(state, h.x, h.y, '#ffe866', 14, 0.1);
      World.triggerShake(5, 0.22);
      if (Audio.whirlwind) Audio.whirlwind();
      else Audio.skillBlast('bash');

      // Smash all nearby crates cleanly in one 360° whirlwind
      state.crates.forEach((c) => {
        if (c.alive && dist(h.x, h.y, c.x, c.y) <= 0.20) damageCrate(state, c, 50);
      });
      // Gently bounce any uncharged nearby critters back playfully
      state.monsters.forEach((mob) => {
        if (!mob.alive || (m && mob.id === m.id)) return;
        const d = dist(h.x, h.y, mob.x, mob.y);
        if (d < 0.20 && d > 0.001) {
          mob.knockX = ((mob.x - h.x) / d) * 0.065;
          mob.knockY = ((mob.y - h.y) / d) * 0.065;
          mob.stunTimer = Math.max(mob.stunTimer || 0, 1.1);
        }
      });

      if (m) {
        awardCoins(state, 2, 'skill');
        addPopup(state, h.x, h.y - 0.075, '🌪️ +2🪙 Spin Bonus!', '#ffe866', 1.18);
        const res = applyChargedHit(state, m, {
          label: '🌪️ SPIN!',
          color: '#7cff9b',
          emote: '💫',
          stunSec: 1.0,
          knockScale: 0.05,
          skipDefaultSlash: true,
          finisherStyle: { key: 'rainbow', title: '🌪️ STARLIGHT TORNADO FINISHER!', color: '#7cff9b', beam: '#7cff9b' },
        });
        return Object.assign({ ok: true, skillId, bonusCoins: 2 }, res);
      }
      addPopup(state, h.x, h.y - 0.065, '🌪️ STAR WHIRLWIND!', '#8dff9b', 1.28);
      return { ok: true, skillId, hit: false };
    }

    if (skillId === 'prism_beam') {
      let tx = h.x + h.facing * 0.34;
      let ty = h.y;
      if (m) {
        tx = m.x;
        ty = m.y;
        h.facing = m.x >= h.x ? 1 : -1;
      }
      const beamOrigin = getHeroVfxOrigin(getActiveHeroClass().id, h);
      state.skillBeams.push({
        sx: beamOrigin.x,
        sy: beamOrigin.y,
        tx,
        ty: ty - 0.02,
        color: '#d48aff',
        core: '#ffffff',
        life: 0.48,
        maxLife: 0.48,
      });
      addBurst(state, tx, ty, 'strike', 0.14);
      spawnSparkles(state, tx, ty, '#e0a3ff', 24, 0.13);
      spawnSparkles(state, beamOrigin.x, beamOrigin.y, '#78e8ff', 10, 0.07);
      World.triggerShake(6, 0.24);
      if (Audio.prismBeam) Audio.prismBeam();
      else Audio.skillBlast('strike');

      state.crates.forEach((c) => {
        if (!c.alive) return;
        const dLine = dist(c.x, c.y, tx, ty);
        const dMid = dist(c.x, c.y, (h.x + tx) * 0.5, (h.y + ty) * 0.5);
        if (dLine <= 0.11 || dMid <= 0.1) damageCrate(state, c, 35);
      });

      if (m) {
        const res = applyChargedHit(state, m, {
          hitSteps: 2,
          label: '💎 BEAM ×2!',
          color: '#e29eff',
          emote: '✨',
          knockScale: 0.045,
          skipDefaultSlash: true,
          finisherStyle: { key: 'strike', title: '💎 PRISM SNIPER FINISHER!', color: '#e29eff', beam: '#d48aff' },
        });
        return Object.assign({ ok: true, skillId }, res);
      }
      addPopup(state, tx, ty - 0.06, '💎 PRISM BEAM!', '#e29eff', 1.3);
      return { ok: true, skillId, hit: false };
    }

    if (skillId === 'dragon_meteor') {
      const tx = m ? m.x : h.x + h.facing * 0.12;
      const ty = m ? m.y : h.y;
      if (m) h.facing = m.x >= h.x ? 1 : -1;
      state.pet.zHeight = 0.065;
      for (let i = 0; i < 4; i++) {
        const ox = (i - 1.5) * 0.028;
        const oy = (i % 2 === 0 ? -1 : 1) * 0.016;
        state.meteors.push({
          tx: tx + ox,
          ty: ty + oy,
          sx: tx + ox - 0.09,
          sy: ty + oy - 0.30,
          life: 0.54 + i * 0.07,
          maxLife: 0.54 + i * 0.07,
          color: i % 2 === 1 ? '#ffe45c' : '#ff8c38',
        });
      }
      addBurst(state, tx, ty, 'bash', 0.22);
      addBurst(state, tx, ty, 'bounce', 0.15);
      spawnSparkles(state, tx, ty, '#ff9c38', 36, 0.18);
      spawnSparkles(state, tx, ty, '#ffe85c', 26, 0.14);
      World.triggerShake(13, 0.44);
      if (Audio.meteorCrash) Audio.meteorCrash();
      else Audio.skillBlast('bash');
      Audio.critFanfare();

      state.crates.forEach((c) => {
        if (c.alive && dist(tx, ty, c.x, c.y) <= 0.25) damageCrate(state, c, 50);
      });

      if (m) {
        const res = applyChargedHit(state, m, {
          hitSteps: 3,
          label: '☄️ METEOR ×3!',
          color: '#ffae38',
          emote: '🔥',
          stunSec: 1.8,
          knockScale: 0.07,
          skipDefaultSlash: true,
          finisherStyle: { key: 'bash', title: '☄️ DRAGON METEOR FINISHER!', color: '#ffae38', beam: '#ff8c38' },
        });
        return Object.assign({ ok: true, skillId }, res);
      }
      addPopup(state, tx, ty - 0.075, '☄️ DRAGON METEOR!', '#ffb038', 1.38);
      return { ok: true, skillId, hit: false };
    }

    return { ok: false, reason: 'unhandled' };
  }

  function executeHealSkill(state, opts = {}) {
    recordSessionAnswer(state, opts);
    const h = state.hero;
    const isCrit = !!opts.speedCrit;
    const healAmt = Math.round(h.maxHp * (isCrit ? 0.55 : 0.4));
    h.hp = Math.min(h.maxHp, h.hp + healAmt);
    h.shieldTimer = isCrit ? 8.0 : 6.0;
    h.cooldowns.heal = h.maxCooldowns.heal;
    addBurst(state, h.x, h.y, 'heal', 0.1);
    spawnSparkles(state, h.x, h.y, '#70ff8d', 22, 0.09);
    addPopup(state, h.x, h.y - 0.06, `+${healAmt} HP 🛡️`, '#6dff88', 1.3);
    Audio.skillBlast('heal');
  }

  function triggerOwlGatekeeper(state, zone) {
    const h = state.hero;
    const dx = h.x - zone.x;
    const dy = h.y - zone.y;
    const d = Math.hypot(dx, dy) || 0.001;
    const pushDist = zone.radius + 0.032;
    const res = World.resolveMovement(h.x, h.y, zone.x + (dx / d) * pushDist, zone.y + (dy / d) * pushDist);
    h.x = res.x;
    h.y = res.y;
    h.landSquash = 0.85;

    state.owlSwoop = {
      x: zone.x + 0.05,
      y: zone.y - 0.14,
      tx: zone.x + 0.032,
      ty: zone.y - 0.025,
      timer: 4.5,
      maxTimer: 4.5,
      number: zone.number,
    };

    addBurst(state, zone.x, zone.y, 'shieldBreak', zone.radius * 1.15);
    spawnSparkles(state, zone.x, zone.y, '#88e8ff', 16, 0.09);
    addPopup(state, zone.x, zone.y - 0.06, `🦉 Not Zone ${zone.number}!`, '#ffe878', 1.25);
    Audio.hintChime();
  }

  function addPopup(state, x, y, text, color, scale = 1.0, opts) {
    const options = opts || {};
    if (options.coalesceKey) {
      const existing = (state.popups || []).find(
        (p) => p.coalesceKey === options.coalesceKey && p.life > 0.65
      );
      if (existing) {
        existing.coinAmount = (existing.coinAmount || 0) + (options.coinAmount || 0);
        existing.text = options.formatCoalesced
          ? options.formatCoalesced(existing.coinAmount)
          : text;
        existing.x = x;
        existing.y = y;
        existing.life = Math.max(existing.life, 1.35);
        existing.maxLife = Math.max(existing.maxLife, 1.35);
        return;
      }
    }
    // Stack simultaneous popups in lanes so coin breakdowns never overlap.
    const near = (state.popups || []).filter((p) => Math.abs(p.x - x) < 0.09 && p.life > 0.35).length;
    const laneY = y - Math.min(near, 4) * 0.022;
    state.popups.push({
      x,
      y: laneY,
      vy: -0.022,
      text,
      color: color || '#ffffff',
      scale,
      life: 1.5,
      maxLife: 1.5,
      coalesceKey: options.coalesceKey || null,
      coinAmount: options.coinAmount || 0,
    });
  }

  function addSlash(state, x, y, angle, radius, isRainbow, isBig) {
    state.slashes.push({
      x,
      y,
      angle,
      radius,
      isRainbow: !!isRainbow,
      isBig: !!isBig,
      life: isBig ? 0.44 : 0.32,
      maxLife: isBig ? 0.44 : 0.32,
    });
  }

  function addBurst(state, x, y, kind, radius) {
    state.bursts.push({
      x,
      y,
      kind,
      radius,
      life: 0.78,
      maxLife: 0.78,
    });
  }

  function spawnSparkles(state, x, y, color, count = 10, speed = 0.075) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = speed * (0.35 + Math.random() * 0.85);
      state.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 0.02,
        color,
        size: 3 + Math.random() * 4,
        life: 0.55 + Math.random() * 0.4,
        maxLife: 0.95,
      });
    }
  }

  function spawnDustPuff(state, x, y, count = 2, spread = 0.012) {
    for (let i = 0; i < count; i++) {
      state.dustPuffs.push({
        x: x + (Math.random() - 0.5) * spread,
        y: y + (Math.random() - 0.5) * spread * 0.5,
        vx: (Math.random() - 0.5) * 0.016,
        vy: -0.011 - Math.random() * 0.012,
        size: 5 + Math.random() * 4,
        life: 0.45 + Math.random() * 0.18,
        maxLife: 0.63,
      });
    }
  }

  function spawnAfterimage(state, x, y, facing, zHeight, isRainbow) {
    state.afterimages.push({
      x,
      y,
      facing,
      zHeight,
      tint: isRainbow ? `hsl(${Math.floor((state.time * 240) % 360)}, 95%, 70%)` : '#75d8ff',
      life: 0.28,
      maxLife: 0.28,
    });
  }

  function spawnLoot(state, x, y, kind, value = 1, opts) {
    const a = Math.random() * Math.PI * 2;
    const r = 0.012 + Math.random() * 0.028;
    let tx = x + Math.cos(a) * r;
    let ty = y + Math.sin(a) * r;
    if (!World.isWalkable(tx, ty)) {
      tx = x;
      ty = y;
    }
    state.loots.push({
      id: nextId++,
      kind,
      value,
      credited: !!(opts && opts.credited),
      x,
      y,
      tx,
      ty,
      popT: 0,
      zHeight: 0.028,
      life: 30,
      magnetized: false,
    });
  }

  function startBounceArc(hero, targetX, targetY, peakZ, duration, onLand) {
    hero.bounceArc = {
      sx: hero.x,
      sy: hero.y,
      tx: targetX,
      ty: targetY,
      t: 0,
      duration,
      peakZ,
      onLand,
    };
    const nextFacing = targetX >= hero.x ? 1 : -1;
    if (nextFacing !== hero.facing) {
      hero.facing = nextFacing;
      hero.turnSquish = 0.85;
    }
  }

  function awardXp(state, amount) {
    const h = state.hero;
    h.xp += amount;
    while (h.xp >= h.xpNext) {
      h.xp -= h.xpNext;
      h.level += 1;
      h.xpNext = Math.round(h.xpNext * 1.35);
      applyEquipment(state);
      h.hp = h.maxHp;
      h.mp = h.maxMp;
      Audio.levelUp();
      addPopup(state, h.x, h.y - 0.06, `LEVEL UP! Lv ${h.level}!`, '#ffe84d', 1.45);
      addBurst(state, h.x, h.y, 'heal', 0.1);
      spawnSparkles(state, h.x, h.y, '#ffe857', 24, 0.11);
      state.pendingToast = `🎉 Star Knight reached Level ${h.level}! Full HP restored!`;
    }
    syncHeroToStorage(state);
  }

  function killMonster(state, m, bonusOpts) {
    m.alive = false;
    m.charged = false;
    m.pausedProblem = null;
    m.pausedProblemKey = null;
    state.hero.defeatedCount += 1;
    ensureSessionStats(state).monstersDefeated += 1;
    ensureStageStats(state).critters += 1;

    setEncounterHold(state);
    const totalInStage = (state.monsters || []).length;
    const aliveAfter = (state.monsters || []).filter((x) => x.alive).length;
    const defeatedInStage = Math.max(0, totalInStage - aliveAfter);
    const feverMult = state.hero.feverTimer > 0 ? 2 : 1;
    const goldenMult = m.isGoldenWanted ? 2 : 1;
    const baseCoins = Math.max(1, Math.round((m.coins || 4) * feverMult * goldenMult));
    const stolenCount = m.stolenCoins > 0 ? Math.min(5, m.stolenCoins) : 0;
    const stolenCoins = stolenCount * 2 * feverMult;
    m.stolenCoins = 0;
    const swordCoins = Math.max(0, Math.round((bonusOpts && bonusOpts.swordBonus) || 0));
    const petCoins = Math.max(0, Math.round((bonusOpts && bonusOpts.petBonus) || 0));
    const cardCoins = Math.max(0, Math.round((bonusOpts && bonusOpts.cardBonus) || 0));
    const classCoins = Math.max(0, Math.round((bonusOpts && bonusOpts.classBonus) || 0));
    const totalDefeatCoins = baseCoins + stolenCoins + swordCoins + petCoins + cardCoins + classCoins;

    // Credit exact integer coins immediately so Coin HUD reconciles 1:1 with
    // the single reward breakdown popup; spawn visual-only orbs for the shower.
    awardCoins(state, totalDefeatCoins, 'monster');
    const orbCount = Math.min(10, m.isBoss ? 8 : Math.max(3, Math.min(6, Math.ceil(totalDefeatCoins / 3))));
    for (let i = 0; i < orbCount; i++) {
      spawnLoot(state, m.x, m.y, 'coin', 0, { credited: true });
    }
    const parts = [`${baseCoins}`];
    if (stolenCoins > 0) parts.push(`${stolenCoins}💰`);
    if (swordCoins > 0) parts.push(`${swordCoins}⚔️`);
    if (petCoins > 0) parts.push(`${petCoins}🐾`);
    if (cardCoins > 0) parts.push(`${cardCoins}🃏`);
    if (classCoins > 0) parts.push(`${classCoins}⭐`);
    const tags = [];
    if (goldenMult > 1) tags.push('⭐×2');
    if (feverMult > 1) tags.push('🌈×2');
    const breakdown = parts.length > 1
      ? ` (${parts.join('+')}${tags.length ? ' ' + tags.join(' ') : ''})`
      : tags.length
      ? ` (${tags.join(' ')})`
      : '';
    const countSuffix = aliveAfter > 0 && totalInStage > 1 ? ` · ${defeatedInStage}/${totalInStage} cleared` : '';
    addPopup(
      state,
      m.x,
      m.y - 0.13,
      `🪙 +${totalDefeatCoins}🪙${breakdown}${countSuffix}`,
      '#ffe97d',
      1.04
    );
    if (Math.random() < (m.isBoss ? 1.0 : 0.5)) spawnLoot(state, m.x, m.y, 'apple', 24);
    if (Math.random() < (m.isBoss ? 1.0 : 0.4)) spawnLoot(state, m.x, m.y, 'star', m.isBoss ? 3 : 1);

    awardXp(state, m.xp);
    spawnSparkles(state, m.x, m.y, '#ffe866', m.isBoss ? 30 : m.isGoldenWanted ? 26 : 14, 0.1);
    Audio.boing();

    if (typeof window !== 'undefined' && window.StarlightCollection) {
      const colRes = window.StarlightCollection.recordDefeat(
        m.monsterId || m.type,
        m.questionLabel,
        {
          shiny: !!(m.isBoss && m.speedCritCharged),
          isBoss: !!m.isBoss,
          dropRateBoost: m.isGoldenWanted ? 0.45 : 0,
          roll: Number.isFinite(Number(m.cardRoll)) ? Number(m.cardRoll) : undefined,
        }
      );
      if (colRes.cardDropped) {
        const stats = ensureSessionStats(state);
        stats.cardsCollected += 1;
        ensureStageStats(state).cards += 1;
        if (colRes.isNewCard) stats.newCards += 1;
        if (colRes.isDuplicate) stats.duplicateCards += 1;
        if (!stats.cardNames.includes(m.name)) stats.cardNames.push(m.name);
        let duplicateReward = null;
        if (colRes.isDuplicate && colRes.duplicateReward) {
          duplicateReward = Object.assign({}, colRes.duplicateReward);
          awardCoins(state, duplicateReward.coins, 'duplicate-card');
          awardStarCards(state, duplicateReward.starCards);
        }
        const summary = window.StarlightCollection.getSummary
          ? window.StarlightCollection.getSummary()
          : null;
        // Only open the full-screen Card Drop modal for brand-new cards or first-time SHINY upgrades!
        // Duplicate drops immediately award bonus coins + star card with a clean floating popup only.
        if (colRes.isNewCard || colRes.becameShiny) {
          if (!Array.isArray(state.pendingCardDrops)) state.pendingCardDrops = [];
          state.pendingCardDrops.push({
            monsterId: m.monsterId || m.type,
            name: m.name,
            sprite: m.sprite,
            isBoss: !!m.isBoss,
            isNewCard: !!colRes.isNewCard,
            isDuplicate: !!colRes.isDuplicate,
            becameShiny: !!colRes.becameShiny,
            shiny: !!(colRes.entry && colRes.entry.shiny),
            copies: colRes.entry ? colRes.entry.copies || 1 : 1,
            pityDrop: !!colRes.pityDrop,
            duplicateReward,
            discovered: summary ? summary.discovered : null,
            total: summary ? summary.total : null,
          });
          addPopup(
            state,
            m.x,
            m.y - 0.11,
            colRes.becameShiny ? `✨ SHINY CARD: ${m.name}!` : `🃏 NEW CARD: ${m.name}!`,
            colRes.becameShiny ? '#ff9ef0' : '#ffe878',
            1.35
          );
        } else if (duplicateReward) {
          addPopup(
            state,
            m.x,
            m.y - 0.11,
            `🃏 Duplicate ${m.name}! +${duplicateReward.coins}🪙 +${duplicateReward.starCards}⭐`,
            '#ffe878',
            1.28
          );
        }
        if (Audio.starCard) Audio.starCard();
      } else if (colRes.becameShiny) {
        const summary = window.StarlightCollection.getSummary
          ? window.StarlightCollection.getSummary()
          : null;
        if (!Array.isArray(state.pendingCardDrops)) state.pendingCardDrops = [];
        state.pendingCardDrops.push({
          monsterId: m.monsterId || m.type,
          name: m.name,
          sprite: m.sprite,
          isBoss: !!m.isBoss,
          isNewCard: false,
          isDuplicate: true,
          becameShiny: true,
          shiny: true,
          copies: colRes.entry ? colRes.entry.copies || 1 : 1,
          pityDrop: false,
          duplicateReward: null,
          discovered: summary ? summary.discovered : null,
          total: summary ? summary.total : null,
        });
        addPopup(state, m.x, m.y - 0.11, `✨ SHINY CARD: ${m.name}!`, '#ff9ef0', 1.35);
      }
    }

    if (m.isBoss) state.boss = null;
  }

  function damageCrate(state, c, dmg) {
    if (!c.alive) return;
    c.hp -= dmg;
    c.hitFlash = 0.14;
    spawnSparkles(state, c.x, c.y, '#d69751', 8, 0.065);
    if (c.hp <= 0) {
      c.alive = false;
      c.respawnTimer = 0; // Crates are once-per-run (no infinite timer farming)
      const feverMult = state.hero.feverTimer > 0 ? 2 : 1;
      const crateCoins = 4 * feverMult;
      awardCoins(state, crateCoins, 'crate');
      spawnLoot(state, c.x, c.y, 'coin', 0, { credited: true });
      spawnLoot(state, c.x, c.y, 'coin', 0, { credited: true });
      spawnLoot(state, c.x, c.y, 'apple', 22);
      addPopup(state, c.x, c.y - 0.03, `SMASH! +${crateCoins}🪙`, '#ffcf66', 1.1);
      Audio.hitPop();
    }
  }

  function openIslandChest(state, speedCritOrMeta) {
    const meta = speedCritOrMeta && typeof speedCritOrMeta === 'object' ? speedCritOrMeta : {};
    const speedCrit = typeof speedCritOrMeta === 'boolean' ? speedCritOrMeta : !!meta.speedCrit;
    recordSessionAnswer(state, meta);
    const ch = state.chest;
    if (ch.opened) return null;
    ch.opened = true;
    ch.respawnTimer = 0; // Island Bonus Chest is once-per-run (no farmable respawn)
    const bonus = speedCrit ? 1.4 : 1.0;
    const feverMult = state.hero.feverTimer > 0 ? 2 : 1;
    const coins = Math.round(5 * bonus) * 3 * feverMult;
    const xp = Math.round(40 * bonus);
    const heal = Math.min(30, Math.max(0, state.hero.maxHp - state.hero.hp));
    awardCoins(state, coins, 'chest');
    awardStarCards(state, 1);
    state.hero.hp += heal;
    syncHeroToStorage(state);
    awardXp(state, xp);
    const reward = { coins, starCards: 1, heal, xp, speedCrit: !!speedCrit, fever: feverMult > 1 };
    state.pendingReward = reward;
    spawnSparkles(state, ch.x, ch.y, '#ffe857', 24, 0.1);
    addPopup(state, ch.x, ch.y - 0.045, '🧰 TREASURE UNLOCKED!', '#ffe45c', 1.35);
    Audio.chestOpen();
    return reward;
  }

  function collectRemainingLoot(state) {
    if (!state || !Array.isArray(state.loots)) return { coins: 0, starCards: 0 };
    let coins = 0;
    let starCards = 0;
    state.loots.forEach((l) => {
      if (l.kind === 'coin' || l.kind === 'starfall') {
        if (!l.credited && l.value > 0) coins += awardCoins(state, l.value, l.kind === 'starfall' ? 'starfall' : 'loot');
      } else if (l.kind === 'star') starCards += awardStarCards(state, l.value);
      else if (l.kind === 'apple') {
        state.hero.hp = Math.min(state.hero.maxHp, state.hero.hp + (Number(l.value) || 0));
      }
    });
    state.loots = [];
    return { coins, starCards };
  }

  function findWalkableSpotNearHero(state, minR = 0.055, maxR = 0.15) {
    const h = state.hero;
    const onIsland = !!(World.pointInIsland && World.pointInIsland(h.x, h.y));
    for (let tries = 0; tries < 24; tries++) {
      const ang = Math.random() * Math.PI * 2;
      const r = minR + Math.random() * Math.max(0.01, maxR - minR);
      const px = Math.max(0.05, Math.min(0.95, h.x + Math.cos(ang) * r));
      const py = Math.max(0.06, Math.min(0.94, h.y + Math.sin(ang) * r * 0.85));
      if (!World.isWalkable(px, py, 0.009)) continue;
      if (World.pointInIsland && World.pointInIsland(px, py) !== onIsland) continue;
      return { x: px, y: py };
    }
    const fallback = World.findNearestWalkable ? World.findNearestWalkable(h.x, h.y) : null;
    return fallback || { x: h.x, y: h.y };
  }

  function triggerStarfallSurprise(state, dropCount) {
    if (!state || !state.starfall || state.starfall.triggered) return false;
    const count = Number.isFinite(Number(dropCount))
      ? Math.max(5, Math.min(6, Math.round(Number(dropCount))))
      : (Math.random() < 0.5 ? 5 : 6);
    state.starfall.triggered = true;
    state.starfall.active = true;
    state.starfall.duration = 10;
    state.starfall.timer = 10;
    state.starfall.dropsRemaining = count;
    state.starfall.dropTimer = 0.15;
    state.pendingToast = '🌠 Starfall Surprise! Catch glowing stars nearby for bonus coins!';
    addPopup(state, state.hero.x, state.hero.y - 0.085, '🌠 STARLIGHT SHOWER!', '#fff078', 1.35);
    if (Audio.starCard) Audio.starCard();
    else Audio.hintChime();
    return true;
  }

  function spawnStarfallStar(state) {
    const spot = findWalkableSpotNearHero(state, 0.05, 0.15);
    state.loots.push({
      id: nextId++,
      kind: 'starfall',
      value: 5,
      credited: false,
      x: spot.x,
      y: spot.y,
      tx: spot.x,
      ty: spot.y,
      popT: 0,
      falling: true,
      zHeight: 0.26,
      life: 16,
      magnetized: false,
    });
    spawnSparkles(state, spot.x, spot.y - 0.03, '#fff078', 10, 0.07);
    return spot;
  }

  function updateStarfall(state, simDt) {
    if (!state || !state.starfall) return;
    const sf = state.starfall;
    const h = state.hero;
    if (!sf.triggered && !h.bounceArc && state.mission && state.mission.phase !== 'victory' && !getChargedMonster(state)) {
      const moving = Math.hypot(h.vx, h.vy) > 0.08;
      if (moving || state.mission.phase === 'clue') {
        sf.exploreTimer += simDt;
        if (sf.exploreTimer >= sf.triggerAfter) {
          triggerStarfallSurprise(state);
        }
      }
    }
    if (!sf.active) return;

    sf.timer -= simDt;
    sf.dropTimer -= simDt;
    if (sf.dropsRemaining > 0 && sf.dropTimer <= 0) {
      spawnStarfallStar(state);
      sf.dropsRemaining -= 1;
      sf.dropTimer = sf.dropsRemaining > 0 ? Math.max(0.9, (Math.max(1.5, sf.timer) / (sf.dropsRemaining + 0.5))) : 99;
    }

    // Gentle sky sparkle shower ambiance while active
    if (Math.random() < simDt * 14) {
      state.particles.push({
        x: h.x + (Math.random() - 0.5) * 0.34,
        y: h.y - 0.18 + (Math.random() - 0.5) * 0.1,
        vx: -0.025,
        vy: 0.095,
        color: Math.random() < 0.5 ? '#fff285' : '#9ef6ff',
        size: 3.2,
        life: 0.55,
        maxLife: 0.55,
      });
    }

    if (sf.timer <= 0 && sf.dropsRemaining <= 0) {
      sf.active = false;
      sf.timer = 0;
    }
  }

  function updateBiomeToys(state, simDt) {
    if (!state || !Array.isArray(state.biomeToys) || state.biomeToys.length === 0) return;
    const h = state.hero;
    const mathActive = !!(
      typeof window !== 'undefined' &&
      window.StarlightUI &&
      window.StarlightUI.isMathActive &&
      window.StarlightUI.isMathActive()
    );
    const hasCharged = !!getChargedMonster(state);
    const autoRouting = !!(state.autoRoute && !state.autoRoute.allowToys);
    for (let i = 0; i < state.biomeToys.length; i++) {
      const toy = state.biomeToys[i];
      if (toy.cooldown > 0) toy.cooldown = Math.max(0, toy.cooldown - simDt);
      if (toy.activeTimer > 0) toy.activeTimer = Math.max(0, toy.activeTimer - simDt);

      // Gentle cozy ember particles rising from already-lit Castle braziers
      if (toy.kind === 'castle_brazier' && toy.lit && Math.random() < simDt * 3.5) {
        state.particles.push({
          x: toy.x + (Math.random() - 0.5) * 0.012,
          y: toy.y - 0.042,
          vx: (Math.random() - 0.5) * 0.008,
          vy: -0.028 - Math.random() * 0.014,
          color: Math.random() < 0.5 ? '#ffaa38' : '#ffe66b',
          size: 2.6,
          life: 0.55,
          maxLife: 0.55,
        });
      }

      if (h.bounceArc || toy.cooldown > 0 || mathActive || hasCharged || autoRouting) continue;
      if (dist(h.x, h.y, toy.x, toy.y) <= (toy.radius || 0.04)) {
        if (toy.kind === 'spore_pad') {
          toy.activeTimer = 0.55;
          toy.cooldown = 1.3;
          h.sporeHopTimer = 0.42;
          h.landSquash = 0.5;
          addBurst(state, toy.x, toy.y, 'bounce', 0.065);
          spawnSparkles(state, toy.x, toy.y - 0.015, toy.color || '#c78cff', 14, 0.08);
          addPopup(state, toy.x, toy.y - 0.045, 'BOING! 🍄', toy.color || '#e3b8ff', 1.05);
          if (Audio.boing) Audio.boing();
        } else if (toy.kind === 'crystal_chime') {
          toy.activeTimer = 1.0;
          toy.cooldown = 1.2;
          spawnSparkles(state, toy.x, toy.y - 0.02, toy.color || '#6ef0ff', 12, 0.075);
          if (Audio.crystalChime) Audio.crystalChime(toy.noteIndex || i);
          else if (Audio.hintChime) Audio.hintChime();
        } else if (toy.kind === 'castle_brazier') {
          const wasLit = !!toy.lit;
          toy.lit = true;
          toy.activeTimer = wasLit ? 0.7 : 1.25;
          toy.cooldown = 2.0;
          spawnSparkles(state, toy.x, toy.y - 0.024, '#ff9c38', wasLit ? 8 : 16, 0.075);
          spawnSparkles(state, toy.x, toy.y - 0.028, '#ffe66b', wasLit ? 5 : 10, 0.065);
          if (!wasLit) {
            if (Audio.torchIgnite) Audio.torchIgnite();
            else if (Audio.hintChime) Audio.hintChime();
            addPopup(state, toy.x, toy.y - 0.05, '🔥 Lit!', '#ffbe4d', 1.0);
          }
        }
      }
    }
  }

  function update(state, simDt, input, callbacks) {
    if (state.hitStopTimer > 0) {
      state.hitStopTimer = Math.max(0, state.hitStopTimer - simDt);
      updateVfx(state, simDt * 0.35);
      return;
    }

    state.time += simDt;
    const h = state.hero;

    Missions.tick(state.mission, simDt);
    if (state.owlSwoop) {
      state.owlSwoop.timer -= simDt;
      state.owlSwoop.x += (state.owlSwoop.tx - state.owlSwoop.x) * Math.min(1, simDt * 6);
      state.owlSwoop.y += (state.owlSwoop.ty - state.owlSwoop.y) * Math.min(1, simDt * 6);
      if (state.owlSwoop.timer <= 0) state.owlSwoop = null;
    }

    Object.keys(h.cooldowns).forEach((ck) => {
      if (h.cooldowns[ck] > 0) h.cooldowns[ck] = Math.max(0, h.cooldowns[ck] - simDt);
    });
    if (h.hitCooldown > 0) h.hitCooldown = Math.max(0, h.hitCooldown - simDt);
    if (h.hitFlash > 0) h.hitFlash = Math.max(0, h.hitFlash - simDt);
    if (h.guardFlash > 0) h.guardFlash = Math.max(0, h.guardFlash - simDt);
    if (h.attackWindup > 0) h.attackWindup = Math.max(0, h.attackWindup - simDt);
    if (h.attackLunge > 0) h.attackLunge = Math.max(0, h.attackLunge - simDt);
    if (h.attackPoseTimer > 0) h.attackPoseTimer = Math.max(0, h.attackPoseTimer - simDt);
    if (h.spinTimer > 0) h.spinTimer = Math.max(0, h.spinTimer - simDt);
    if (h.dashTimer > 0) h.dashTimer = Math.max(0, h.dashTimer - simDt);
    if (h.turnSquish > 0) h.turnSquish = Math.max(0, h.turnSquish - simDt * 5.0);
    if (h.landSquash > 0) h.landSquash = Math.max(0, h.landSquash - simDt * 4.2);
    if (h.shieldTimer > 0) h.shieldTimer = Math.max(0, h.shieldTimer - simDt);
    if (h.safeSpawnTimer > 0) h.safeSpawnTimer = Math.max(0, h.safeSpawnTimer - simDt);
    if (state.goShieldPopupTimer > 0) state.goShieldPopupTimer = Math.max(0, state.goShieldPopupTimer - simDt);
    if (h.bounceCooldown > 0) h.bounceCooldown = Math.max(0, h.bounceCooldown - simDt);
    if (h.owlCooldown > 0) h.owlCooldown = Math.max(0, h.owlCooldown - simDt);
    if (h.sporeHopTimer > 0) h.sporeHopTimer = Math.max(0, h.sporeHopTimer - simDt);
    if (h.emoteBubble) {
      h.emoteBubble.timer -= simDt;
      if (h.emoteBubble.timer <= 0) h.emoteBubble = null;
    }
    if (state.bossWarningBanner) {
      state.bossWarningBanner.timer -= simDt;
      if (state.bossWarningBanner.timer <= 0) state.bossWarningBanner = null;
    }
    h.mp = Math.min(h.maxMp, h.mp + 6.5 * simDt);

    if (h.feverTimer > 0) {
      h.feverTimer = Math.max(0, h.feverTimer - simDt);
      if (Math.random() < simDt * 12) {
        const hue = Math.floor((state.time * 180) % 360);
        spawnSparkles(state, h.x, h.y, `hsl(${hue}, 95%, 65%)`, 1, 0.035);
      }
      if (h.feverTimer <= 0) h.comboCount = 0;
    }

    state.chest.pulsePhase += simDt * 2.4;

    // Hero Movement (Bounce Arc OR Calm Joystick/Keyboard Walking)
    if (h.bounceArc) {
      const arc = h.bounceArc;
      arc.t += simDt / arc.duration;
      const u = Math.min(1, arc.t);
      h.x = arc.sx + (arc.tx - arc.sx) * u;
      h.y = arc.sy + (arc.ty - arc.sy) * u;
      h.zHeight = Math.sin(u * Math.PI) * arc.peakZ;
      h.afterimageTimer -= simDt;
      if (h.afterimageTimer <= 0) {
        h.afterimageTimer = 0.09;
        spawnAfterimage(state, h.x, h.y, h.facing, h.zHeight, true);
      }
      if (u >= 1) {
        h.x = arc.tx;
        h.y = arc.ty;
        h.zHeight = 0;
        h.landSquash = 0.9;
        h.bounceCooldown = 1.2;
        const onLand = arc.onLand;
        h.bounceArc = null;
        spawnDustPuff(state, h.x, h.y, 5, 0.022);
        addBurst(state, h.x, h.y, 'bounce', 0.065);
        spawnSparkles(state, h.x, h.y, '#9ef5ff', 12, 0.07);
        Audio.boing();
        if (onLand) onLand();
      }
    } else {
      let mx = input.moveX;
      let my = input.moveY;
      let mag = Math.hypot(mx, my);

      // Defensive guard: never allow an off-island autoRoute to stall on an island.
      if (
        state.autoRoute &&
        World.pointInIsland &&
        World.pointInIsland(h.x, h.y) &&
        !state.autoRoute.islandExit &&
        !World.pointInIsland(state.autoRoute.destX, state.autoRoute.destY)
      ) {
        setAutoRoute(state, state.autoRoute.destX, state.autoRoute.destY, state.autoRoute.label);
      }

      // Manual joystick/WASD cancels Big Map auto-routing immediately
      if (mag > 0.08 && state.autoRoute) {
        state.autoRoute = null;
      } else if (mag <= 0.05 && state.autoRoute && state.autoRoute.waypoints.length > 0) {
        const wp = state.autoRoute.waypoints[0];
        const dx = wp.x - h.x;
        const dy = wp.y - h.y;
        const d = Math.hypot(dx, dy);
        if (d < 0.016) {
          state.autoRoute.waypoints.shift();
          if (state.autoRoute.waypoints.length === 0) {
            const arrivedLabel = state.autoRoute.label;
            const snapped = !!state.autoRoute.snapped;
            const wasIslandExit = !!state.autoRoute.islandExit;
            const continueTo = state.autoRoute.continueTo;
            state.autoRoute = null;
            if (wasIslandExit) {
              triggerIslandReturn(state, continueTo);
              return;
            }
            // Shield grace after arrival so critters at the destination
            // cannot bump HP away before the child reacts.
            state.goShieldUntil = (state.time || 0) + 4;
            spawnSparkles(state, h.x, h.y, '#ffe866', 12, 0.06);
            addPopup(state, h.x, h.y - 0.06, snapped ? '📍 Closest safe spot!' : '📍 Arrived!', '#ffe966', 1.12);
            if (arrivedLabel && arrivedLabel.includes('Sage') && callbacks.onOpenSpellbook) {
              callbacks.onOpenSpellbook();
            }
          }
        } else {
          mx = dx / d;
          my = dy / d;
          mag = 1;
        }
      }

      const onIslandNow = !!(World.pointInIsland && World.pointInIsland(h.x, h.y));
      if (!onIslandNow) {
        h.islandEdgePushTimer = 0;
        state.chestPausedHold = false;
      }

      if (mag > 0.05) {
        h.idleSafeTimer = 0;
        const nx = mx / Math.max(1, mag);
        const ny = my / Math.max(1, mag);
        const spd = h.speed * (h.feverTimer > 0 ? 1.12 : 1.0);
        const res = World.resolveMovement(h.x, h.y, h.x + nx * spd * simDt, h.y + ny * spd * simDt, 0.009);
        h.x = res.x;
        h.y = res.y;
        // Manual keyboard/joystick push against the island shore smoothly triggers slide-back
        // so the hero can never get trapped on an island.
        if (onIslandNow && !state.autoRoute) {
          if (res.blocked) {
            h.islandEdgePushTimer = (h.islandEdgePushTimer || 0) + simDt;
            if (h.islandEdgePushTimer >= 0.28) {
              triggerIslandReturn(state);
              return;
            }
          } else {
            h.islandEdgePushTimer = 0;
          }
        }
        if (state.autoRoute && mag === 1) {
          const route = state.autoRoute;
          const progressed = Math.hypot(h.x - route.lastX, h.y - route.lastY);
          route.stuckTimer = progressed < spd * simDt * 0.25 ? (route.stuckTimer || 0) + simDt : 0;
          route.lastX = h.x;
          route.lastY = h.y;
          if (route.islandExit && route.stuckTimer > 0.25) {
            triggerIslandReturn(state, route.continueTo);
            return;
          }
          if (route.stuckTimer > 0.45 && route.repaths < 4) {
            const destX = route.destX;
            const destY = route.destY;
            const label = route.label;
            const repaths = route.repaths + 1;
            const nextPath = World.findWalkablePath(h.x, h.y, destX, destY);
            if (nextPath && nextPath.length) {
              state.autoRoute = {
                waypoints: nextPath, label, destX, destY,
                requestedX: route.requestedX, requestedY: route.requestedY,
                snapped: route.snapped,
                islandExit: !!route.islandExit,
                continueTo: route.continueTo || null,
                allowBounce: !!route.allowBounce,
                stuckTimer: 0, lastX: h.x, lastY: h.y, repaths,
              };
            } else if (onIslandNow && !World.pointInIsland(destX, destY)) {
              triggerIslandReturn(state, { x: destX, y: destY, label });
              return;
            } else {
              // Slide sideways around a post/edge, then repath on the next stuck check.
              const side = repaths % 2 ? 1 : -1;
              const slide = World.resolveMovement(h.x, h.y, h.x - ny * side * 0.018, h.y + nx * side * 0.018, 0.009);
              h.x = slide.x;
              h.y = slide.y;
              route.stuckTimer = 0;
              route.repaths = repaths;
              route.lastX = h.x;
              route.lastY = h.y;
            }
          } else if (route.stuckTimer > 0.9 && route.repaths >= 4) {
            // Never leave an unreachable auto-route dangling forever.
            if (onIslandNow && !World.pointInIsland(route.destX, route.destY)) {
              triggerIslandReturn(state, { x: route.destX, y: route.destY, label: route.label });
              return;
            }
            state.autoRoute = null;
          }
        }
        h.vx = nx;
        h.vy = ny;

        if (Math.abs(nx) > 0.08) {
          const newFacing = nx > 0 ? 1 : -1;
          if (newFacing !== h.facing) {
            h.facing = newFacing;
            h.turnSquish = 0.78;
            spawnDustPuff(state, h.x, h.y, 2, 0.01);
          }
        }

        // Natural grounded human walk cycle (feet stay planted, zero bunny-hopping!)
        const bootSpeedPct = (h.gear && h.gear.speedPct) || 0;
        const strideBoost = 1 + bootSpeedPct / 150;
        const freq = (h.feverTimer > 0 ? 10.5 : 8.4) * strideBoost;
        h.walkPhase += simDt * freq;
        h.zHeight = 0;

        const curBeat = Math.floor(h.walkPhase / Math.PI);
        if (curBeat !== h.lastStepBeat) {
          h.lastStepBeat = curBeat;
          const stepSide = curBeat % 2 === 0 ? -0.006 : 0.006;
          spawnDustPuff(state, h.x - h.facing * 0.006 + stepSide, h.y + 0.003, 1, 0.008);
          if (bootSpeedPct > 0) {
            const bootsVis =
              typeof window !== 'undefined' && window.StarlightShop
                ? window.StarlightShop.getEquippedVisuals().boots
                : null;
            const bootCol = (bootsVis && bootsVis.color) || '#8ef5ff';
            spawnSparkles(state, h.x - h.facing * 0.01, h.y + 0.004, bootCol, 2, 0.035);
          }
          if (Audio.footstep) Audio.footstep(curBeat % 2);
        }

        h.afterimageTimer -= simDt;
        if (h.afterimageTimer <= 0 && h.feverTimer > 0) {
          h.afterimageTimer = 0.14;
          spawnAfterimage(state, h.x, h.y, h.facing, h.zHeight, true);
        }
      } else {
        h.idleSafeTimer = (h.idleSafeTimer || 0) + simDt;
        if (h.zHeight > 0.015) h.landSquash = Math.max(h.landSquash, 0.45);
        h.vx *= Math.pow(0.02, simDt);
        h.vy *= Math.pow(0.02, simDt);
        h.zHeight *= Math.pow(0.01, simDt);
      }

      // Check Mission Zone Entry during Clue Hunt
      if (state.mission.phase === 'clue') {
        const zEvent = Missions.checkHeroZoneEntry(state.mission, h.x, h.y);
        if (zEvent.event === 'wrong') {
          triggerOwlGatekeeper(state, zEvent.zone);
          if (callbacks.onOwlWrongZone) callbacks.onOwlWrongZone(zEvent);
        } else if (zEvent.event === 'unlock') {
          Audio.critFanfare();
          state.autoRoute = null;
          addBurst(state, zEvent.zone.x, zEvent.zone.y, 'strike', zEvent.zone.radius * 1.1);
          spawnSparkles(state, zEvent.zone.x, zEvent.zone.y, '#ffe857', 22, 0.11);
          addPopup(state, zEvent.zone.x, zEvent.zone.y - 0.055, `✨ You solved it! SIGNPOST #${zEvent.zone.number} UNLOCKED!`, '#ffe95c', 1.35);
          spawnStageSquad(state, zEvent.zone, zEvent.wave);
          setEncounterHold(state);
          state.pendingToast = `✨ Stage ${zEvent.stageNumber}/5 Unlocked at Signpost #${zEvent.zone.number}! Tap GO or walk to a critter when ready!`;
          if (callbacks.onZoneUnlocked) callbacks.onZoneUnlocked(zEvent);
        }
      }

      // Giant Bounce Mushroom / Ice Slide Ramp -> Island
      // Skip accidental detour while an unrelated GO/tap auto-route is walking past.
      if (
        h.bounceCooldown <= 0 &&
        World.LANDMARKS.bounceMushroom &&
        (!state.autoRoute || state.autoRoute.allowBounce)
      ) {
        const mb = World.LANDMARKS.bounceMushroom;
        if (dist(h.x, h.y, mb.x, mb.y) <= mb.radius) {
          state.autoRoute = null;
          state.chestPausedHold = false;
          Audio.bounceLaunch();
          addBurst(state, mb.x, mb.y, 'bounce', 0.08);
          addPopup(state, mb.x, mb.y - 0.045, mb.popup || 'BOING!! 🍄✨', '#ffef6b', 1.35);
          startBounceArc(h, mb.target.x, mb.target.y, mb.peakZ || 0.22, mb.duration || 1.25, () => {
            state.pendingToast = mb.landToast || '🏝️ Landed on River Island! Unlock the Bonus Math Chest!';
          });
        }
      }

      // Island Return Pad
      if (!h.bounceArc && h.bounceCooldown <= 0 && World.LANDMARKS.islandReturnPad) {
        const rp = World.LANDMARKS.islandReturnPad;
        if (dist(h.x, h.y, rp.x, rp.y) <= rp.radius) {
          const continueTo = state.autoRoute && state.autoRoute.islandExit ? state.autoRoute.continueTo : null;
          triggerIslandReturn(state, continueTo);
        }
      }

      // Island Treasure Chest proximity (respect pause hold until hero steps away or taps chest)
      if (!h.bounceArc && !state.chest.opened && callbacks.onOpenChestLock) {
        const chestDist = dist(h.x, h.y, state.chest.x, state.chest.y);
        const interactR = World.LANDMARKS.islandChest.interactRadius;
        if (state.chestPausedHold) {
          if (chestDist > interactR + 0.025) state.chestPausedHold = false;
        } else if (chestDist <= interactR) {
          if (h.owlCooldown <= 0) {
            h.owlCooldown = 2.5;
            callbacks.onOpenChestLock();
          }
        }
      }

      // Cape & Wing sparkle trails while exploring
      if (Math.hypot(h.vx, h.vy) > 0.08 && Math.random() < simDt * 12) {
        const shopVisWalk =
          typeof window !== 'undefined' && window.StarlightShop
            ? window.StarlightShop.getEquippedVisuals()
            : null;
        if (shopVisWalk && shopVisWalk.cape && (shopVisWalk.cape.color || shopVisWalk.cape.rainbow)) {
          const trailCol = shopVisWalk.cape.rainbow
            ? `hsl(${Math.floor((state.time * 240) % 360)}, 95%, 65%)`
            : shopVisWalk.cape.sparkle || shopVisWalk.cape.color;
          spawnSparkles(state, h.x - h.facing * 0.014, h.y - 0.012, trailCol, 1, 0.03);
        }
        if (shopVisWalk && shopVisWalk.wing && shopVisWalk.wing.style && shopVisWalk.wing.style !== 'none') {
          const wingCol = shopVisWalk.wing.rainbow
            ? `hsl(${Math.floor((state.time * 260 + 90) % 360)}, 95%, 72%)`
            : shopVisWalk.wing.sparkle || shopVisWalk.wing.primary || '#fff2a6';
          spawnSparkles(state, h.x - h.facing * 0.018, h.y - 0.026, wingCol, 1, 0.032);
        }
        if (h.cardInfo && h.cardInfo.shiny && Math.random() < 0.65) {
          const shinyHue = Math.floor((state.time * 210 + 40) % 360);
          spawnSparkles(state, h.x - h.facing * 0.012, h.y - 0.02, `hsl(${shinyHue}, 95%, 76%)`, 1, 0.028);
        }
      }

      // Owl Sage NPC only opens Spellbook when explicitly tapped/clicked (never auto-pops on walk-by!)

      // Meeting an Uncharged Monster -> Pop the "How many hits?" Question! (No Auto-Hit!)
      const activeCharged = getChargedMonster(state);
      if (!activeCharged && h.safeSpawnTimer <= 0 && !isEncounterHeld(state) &&
          !(state.pendingCardDrops && state.pendingCardDrops.length > 0) && callbacks.onMonsterEncounter) {
        for (let i = 0; i < state.monsters.length; i++) {
          const m = state.monsters[i];
          if (!m.alive || m.charged || m.engageCooldown > 0) continue;
          const meetRadius = m.isBoss ? 0.115 : 0.092;
          if (dist(h.x, h.y, m.x, m.y) <= meetRadius) {
            m.engageCooldown = 2.2;
            callbacks.onMonsterEncounter(m);
            break;
          }
        }
      }
    }

    // Check if the current stage's squad is completely cleared!
    if (state.mission.phase === 'battle') {
      const aliveCount = state.monsters.filter((m) => m.alive).length;
      if (aliveCount === 0) {
        state.engagedMonsterId = null;
        const res = Missions.onSquadCleared(state.mission);
        if (res.phase === 'clue') {
          collectRemainingLoot(state);
          Audio.starCard();
          spawnSparkles(state, h.x, h.y, '#ffe857', 22, 0.1);
          const clearedStageNum = state.mission.stageIndex + 1;
          const summaryMsg = `🎉 Stage ${clearedStageNum}/5 Clear! Next: Walk to Signpost for ${res.clue.prompt}`;
          // Non-blocking toast + floating banner only (no Stage 1-4 pop-out modal!)
          state.pendingToast = summaryMsg;
          state.pendingStageSummaryToast = summaryMsg;
          state.pendingStageSummary = null;
          addPopup(state, h.x, h.y - 0.10, `🎉 Stage ${clearedStageNum}/5 Clear!`, '#ffe85c', 1.42);
          state.stageStats = { critters: 0, coins: 0, cards: 0 };
          if (callbacks.onClueRevealed) callbacks.onClueRevealed(res);
        } else if (res.phase === 'victory') {
          collectRemainingLoot(state);
          if (
            res.completion &&
            res.completion.starsEarned >= 3 &&
            typeof window !== 'undefined' &&
            window.StarlightCollection
          ) {
            window.StarlightCollection.markBiomeShiny(state.biomeId);
          }
          Audio.levelUp();
          spawnSparkles(state, h.x, h.y, '#ffeb5c', 36, 0.13);
          if (callbacks.onMissionVictory) callbacks.onMissionVictory(res);
        }
      }
    }

    state.owlNpc.bobPhase += simDt * 2.2;
    updatePet(state, simDt);
    updateMonsters(state, simDt);

    state.crates.forEach((c) => {
      if (c.hitFlash > 0) c.hitFlash = Math.max(0, c.hitFlash - simDt);
    });

    updateLoots(state, simDt);
    updateStarfall(state, simDt);
    updateBiomeToys(state, simDt);
    updateVfx(state, simDt);
  }

  function updatePet(state, simDt) {
    const h = state.hero;
    const p = state.pet;
    p.hoverPhase += simDt * 2.9;
    const shopPetVis =
      typeof window !== 'undefined' && window.StarlightShop
        ? window.StarlightShop.getEquippedVisuals().pet
        : null;
    const petMotion = (shopPetVis && shopPetVis.motion) || 'hover';
    if (petMotion === 'bounce') {
      p.zHeight = Math.abs(Math.sin(p.hoverPhase * 1.35)) * 0.032;
    } else if (petMotion === 'flutter') {
      p.zHeight = 0.03 + Math.sin(p.hoverPhase * 1.9) * 0.011;
    } else if (petMotion === 'glide') {
      p.zHeight = 0.022 + Math.sin(p.hoverPhase * 0.9) * 0.009;
    } else {
      p.zHeight = 0.024 + Math.sin(p.hoverPhase) * 0.008;
    }
    if (p.turnSquish > 0) p.turnSquish = Math.max(0, p.turnSquish - simDt * 5);
    if (p.attackTimer > 0) p.attackTimer = Math.max(0, p.attackTimer - simDt);
    if (p.happyFlipTimer > 0) {
      p.happyFlipTimer = Math.max(0, p.happyFlipTimer - simDt);
      p.zHeight += Math.sin((p.happyFlipTimer / 0.65) * Math.PI) * 0.048;
    }
    if (p.cheer) {
      p.cheer.timer -= simDt;
      if (p.cheer.timer <= 0) p.cheer = null;
    }

    let targetLoot = null;
    let bestD = 0.25;
    for (let i = 0; i < state.loots.length; i++) {
      const l = state.loots[i];
      if (l.popT < 0.7) continue;
      const d = dist(h.x, h.y, l.x, l.y);
      if (d < bestD) {
        bestD = d;
        targetLoot = l;
      }
    }

    let goalX, goalY, spd;
    if (p.attackTimer > 0.14 && p.attackTargetX != null) {
      // Swoop forward toward the monster during Pet Battle Assist!
      goalX = h.x + (p.attackTargetX - h.x) * 0.55;
      goalY = h.y + (p.attackTargetY - h.y) * 0.55;
      spd = 0.28;
    } else if (targetLoot) {
      goalX = targetLoot.x;
      goalY = targetLoot.y;
      spd = 0.19;
      if (dist(p.x, p.y, targetLoot.x, targetLoot.y) < 0.032) targetLoot.magnetized = true;
    } else {
      goalX = h.x - h.facing * 0.044;
      goalY = h.y - 0.018 + Math.sin(p.hoverPhase * 0.6) * 0.008;
      spd = 0.14;
    }

    const dx = goalX - p.x;
    const dy = goalY - p.y;
    const d = Math.hypot(dx, dy);
    if (d > 0.006) {
      const step = Math.min(d, spd * simDt);
      p.x += (dx / d) * step;
      p.y += (dy / d) * step;
      if (Math.abs(dx) > 0.004) {
        const nf = dx > 0 ? 1 : -1;
        if (nf !== p.facing) {
          p.facing = nf;
          p.turnSquish = 0.75;
        }
      }
    }

    p.sparkleTimer -= simDt;
    if (p.sparkleTimer <= 0) {
      p.sparkleTimer = 0.18;
      const shopVis =
        typeof window !== 'undefined' && window.StarlightShop
          ? window.StarlightShop.getEquippedVisuals()
          : null;
      const sparkCol =
        (shopVis && shopVis.sparky && shopVis.equipped && shopVis.equipped.sparky !== 'default' && shopVis.sparky.sparkleColor) ||
        (shopVis && shopVis.pet && shopVis.pet.trailColor) ||
        '#8cf2ff';
      state.particles.push({
        x: p.x - p.facing * 0.012,
        y: p.y - p.zHeight * 0.5,
        vx: (Math.random() - 0.5) * 0.01,
        vy: -0.011,
        color: sparkCol,
        size: 2.8,
        life: 0.48,
        maxLife: 0.48,
      });
    }
  }

  function isPlayerSafeFromBump(state) {
    if (!state || !state.hero) return true;
    const h = state.hero;
    if (h.bounceArc || h.safeSpawnTimer > 0) return true;
    if (isEncounterHeld(state)) return true;
    if (state.autoRoute || (state.time || 0) < (state.goShieldUntil || 0)) return true;
    if (state.pendingCardDrops && state.pendingCardDrops.length > 0) return true;
    if ((h.idleSafeTimer || 0) >= 1.8) return true;
    if ((state.monsters || []).some((m) => m.alive && m.pausedProblem)) return true;
    return false;
  }

  function updateMonsters(state, simDt) {
    const h = state.hero;
    const activeCharged = getChargedMonster(state);
    const bumpSafe = isPlayerSafeFromBump(state);

    for (let i = 0; i < state.monsters.length; i++) {
      const m = state.monsters[i];
      if (!m.alive) continue;

      if (m.hitFlash > 0) m.hitFlash = Math.max(0, m.hitFlash - simDt);
      if (m.turnSquish > 0) m.turnSquish = Math.max(0, m.turnSquish - simDt * 5);
      if (m.atkCooldown > 0) m.atkCooldown = Math.max(0, m.atkCooldown - simDt);
      if (m.engageCooldown > 0) m.engageCooldown = Math.max(0, m.engageCooldown - simDt);
      if (m.slowTimer > 0) m.slowTimer = Math.max(0, m.slowTimer - simDt);
      if (m.emote) {
        m.emote.timer -= simDt;
        if (m.emote.timer <= 0) m.emote = null;
      }
      if (m.isGoldenWanted && Math.random() < simDt * 5) {
        spawnSparkles(state, m.x + (Math.random() - 0.5) * 0.03, m.y - 0.02, '#ffe85c', 1, 0.04);
      }
      if (m.taunt) {
        m.taunt.timer -= simDt;
        if (m.taunt.timer <= 0) m.taunt = null;
      }

      if (Math.abs(m.knockX) > 0.001 || Math.abs(m.knockY) > 0.001) {
        const res = World.resolveMovement(m.x, m.y, m.x + m.knockX * simDt * 6, m.y + m.knockY * simDt * 6);
        m.x = res.x;
        m.y = res.y;
        m.knockX *= Math.pow(0.08, simDt);
        m.knockY *= Math.pow(0.08, simDt);
      }

      // While a monster is charged and awaiting the child's manual HIT! taps, it stays calmly poised!
      if (m.charged) {
        m.facing = h.x >= m.x ? 1 : -1;
        m.animPhase += simDt * 4.5;
        continue;
      }

      // Also keep sibling monsters calm and respectful while child is tapping HIT! on another monster
      if (activeCharged) {
        m.animPhase += simDt * 3.0;
        continue;
      }

      if (m.stunTimer > 0) {
        m.stunTimer = Math.max(0, m.stunTimer - simDt);
        m.animPhase += simDt * 7;
        if (m.stunTimer <= 0) {
          m.chargeState = 'idle';
          m.chargeTimer = 3.0;
        }
        continue;
      }

      const dHero = dist(m.x, m.y, h.x, h.y);
      const heroReachable = !bumpSafe && !h.bounceArc && !World.pointInIsland(h.x, h.y);

      if (bumpSafe && (m.chargeState === 'telegraph' || m.chargeState === 'charge')) {
        m.chargeState = 'idle';
        m.chargeTimer = Math.max(m.chargeTimer || 0, 2.5);
      }

      if (m.behavior === 'charge') {
        if (m.chargeState === 'telegraph') {
          m.chargeTimer -= simDt;
          if (m.chargeTimer <= 0) {
            m.chargeState = 'charge';
            m.chargeTimer = 0.85;
            spawnDustPuff(state, m.x, m.y, 3, 0.015);
            Audio.swordSwing();
          }
          continue;
        }

        if (m.chargeState === 'charge') {
          m.chargeTimer -= simDt;
          m.animPhase += simDt * 11;
          if (Math.random() < simDt * 10) spawnDustPuff(state, m.x, m.y, 1, 0.01);
          const chargeSpd = m.isBoss ? 0.155 : 0.145;
          const res = World.resolveMovement(
            m.x,
            m.y,
            m.x + m.chargeDirX * chargeSpd * simDt,
            m.y + m.chargeDirY * chargeSpd * simDt
          );
          m.x = res.x;
          m.y = res.y;

          if (!h.bounceArc && dist(m.x, m.y, h.x, h.y) < (m.isBoss ? 0.056 : 0.04)) {
            hitHero(state, m.atk * 1.15, m);
            m.chargeState = 'idle';
            m.chargeTimer = 3.2;
          } else if (m.isBoss && dist(m.x, m.y, m.homeX, m.homeY) > 0.15) {
            // Keep boss cleanly leashed inside its arena clearing
            m.chargeState = 'idle';
            m.chargeTimer = 2.6;
          } else if (res.blocked) {
            m.chargeState = 'dizzy';
            m.stunTimer = 2.4;
            Audio.wrongBonk();
            World.triggerShake(5, 0.22);
            addPopup(state, m.x, m.y - 0.05, 'BONK! DIZZY! ★', '#ffe04d', 1.2);
            spawnSparkles(state, m.x, m.y, '#ffe55c', 10, 0.075);
          } else if (m.chargeTimer <= 0) {
            m.chargeState = 'idle';
            m.chargeTimer = 3.0;
          }
          continue;
        }

        if (heroReachable && dHero < (m.isBoss ? 0.30 : 0.22) && dHero > 0.11) {
          m.chargeTimer -= simDt;
          if (m.chargeTimer <= 0) {
            const ang = Math.atan2(h.y - m.y, h.x - m.x);
            m.chargeDirX = Math.cos(ang);
            m.chargeDirY = Math.sin(ang);
            m.facing = m.chargeDirX >= 0 ? 1 : -1;
            m.chargeState = 'telegraph';
            m.chargeTimer = 1.75; // Extra generous 1.75s red arrow telegraph
            continue;
          }
        }
      }

      // Calm patrol / gentle approach around their clearing (with arena leash for Bosses!)
      updateWander(m, simDt);
      let goalX = m.wanderTarget.x;
      let goalY = m.wanderTarget.y;
      let chaseSpeed = m.speed * 0.65;

      const distFromHome = dist(m.x, m.y, m.homeX, m.homeY);
      if (m.isBoss && distFromHome > 0.14) {
        goalX = m.homeX;
        goalY = m.homeY;
        chaseSpeed = m.speed * 0.95;
      } else if (heroReachable && dHero < 0.22 && dHero > 0.08 && (!m.isBoss || distFromHome < 0.13)) {
        goalX = h.x;
        goalY = h.y;
        chaseSpeed = m.speed * 0.88;
      }

      const dx = goalX - m.x;
      const dy = goalY - m.y;
      const d = Math.hypot(dx, dy);
      const slowMult = m.slowTimer > 0 ? 0.45 : 1.0;
      if (d > 0.012) {
        const res = World.resolveMovement(
          m.x,
          m.y,
          m.x + (dx / d) * chaseSpeed * slowMult * simDt,
          m.y + (dy / d) * chaseSpeed * slowMult * simDt
        );
        m.x = res.x;
        m.y = res.y;
        if (Math.abs(dx) > 0.005) {
          const nf = dx > 0 ? 1 : -1;
          if (nf !== m.facing) {
            m.facing = nf;
            m.turnSquish = 0.65;
          }
        }
        m.animPhase += simDt * (m.behavior === 'hop' ? 7.2 : m.behavior === 'wobble' ? 6.8 : 4.5);
        m.zHeight = m.behavior === 'hop' ? Math.abs(Math.sin(m.animPhase)) * 0.018 : 0;
      } else {
        m.zHeight *= 0.85;
      }

      const contactR = m.isBoss ? 0.052 : 0.036;
      if (!bumpSafe && !h.bounceArc && dHero < contactR && m.atkCooldown <= 0) {
        m.atkCooldown = 2.2;
        hitHero(state, m.atk, m);
      }
    }
  }

  function updateWander(m, simDt) {
    m.wanderTimer -= simDt;
    if (m.wanderTimer <= 0 || dist(m.x, m.y, m.wanderTarget.x, m.wanderTarget.y) < 0.014) {
      m.wanderTimer = 2.0 + Math.random() * 2.4;
      const a = Math.random() * Math.PI * 2;
      const r = 0.02 + Math.random() * 0.038;
      const wx = m.homeX + Math.cos(a) * r;
      const wy = m.homeY + Math.sin(a) * r;
      if (World.isWalkable(wx, wy)) {
        m.wanderTarget.x = wx;
        m.wanderTarget.y = wy;
      }
    }
  }

  function hitHero(state, dmg, sourceMonster) {
    const h = state.hero;
    if (h.bounceArc || h.safeSpawnTimer > 0) return;
    // Pause / menu / idle / pending-card safety: kids never lose HP while paused,
    // reading menus/cards, or standing idle.
    if (
      isEncounterHeld(state) ||
      (h.idleSafeTimer || 0) >= 1.8 ||
      (state.pendingCardDrops && state.pendingCardDrops.length > 0) ||
      (state.monsters || []).some((m) => m.alive && m.pausedProblem)
    ) {
      return;
    }
    // GO shield: critters cannot bump HP away while auto-walking to a quest
    // or during the short grace window after arriving.
    if (state.autoRoute || (state.time || 0) < (state.goShieldUntil || 0)) {
      if (!(state.goShieldPopupTimer > 0)) {
        state.goShieldPopupTimer = 3;
        addPopup(state, h.x, h.y - 0.06, '🛡️ GO shield — no bump damage!', '#8ef5ff', 1.05);
      }
      return;
    }
    const rawDmg = Math.max(1, Math.round(dmg));
    let finalDmg = rawDmg;
    const gearReduction = (getGearStats().damageReductionPct || 0) / 100;
    let blocked = 0;
    if (gearReduction > 0) {
      finalDmg = Math.max(1, Math.round(finalDmg * (1 - gearReduction)));
      blocked = Math.max(0, rawDmg - finalDmg);
    }
    if (h.shieldTimer > 0) finalDmg = Math.max(1, Math.round(finalDmg * 0.35));
    h.hp = Math.max(1, h.hp - finalDmg);
    h.hitFlash = 0.16;
    if (blocked > 0) {
      h.guardFlash = 0.38;
      spawnSparkles(state, h.x, h.y - 0.02, '#8ef5ff', 8, 0.06);
    }
    Audio.hitPop();
    const bumpName = sourceMonster && sourceMonster.name ? `${sourceMonster.name} bump! ` : 'Critter bump! ';
    const dmgLabel = blocked > 0 ? `🛡️ ${bumpName}-${finalDmg} HP (-${blocked} Blocked)` : `💥 ${bumpName}-${finalDmg} HP`;
    addPopup(state, h.x, h.y - 0.048, dmgLabel, blocked > 0 ? '#9be8ff' : '#ff7878', blocked > 0 ? 1.08 : 1.0);

    if (h.hp <= Math.round(h.maxHp * 0.18)) {
      const rescue = Math.round(h.maxHp * 0.45);
      h.hp = Math.min(h.maxHp, h.hp + rescue);
      h.shieldTimer = 4.0;
      addBurst(state, h.x, h.y, 'heal', 0.09);
      addPopup(state, h.x, h.y - 0.072, `🐉 Sparky Saved You! +${rescue} HP`, '#7aff95', 1.2);
      Audio.apple();
    }
  }

  function updateLoots(state, simDt) {
    const h = state.hero;
    const hc = getActiveHeroClass();
    const cardPerk = h.cardPerk || getEquippedCardPerk();
    const magnetRadius = (hc.magnetRadius || 0.15) + ((cardPerk && cardPerk.magnetBonus) || 0);
    for (let i = state.loots.length - 1; i >= 0; i--) {
      const l = state.loots[i];
      l.life -= simDt;
      if (l.life <= 0) {
        state.loots.splice(i, 1);
        continue;
      }
      if (l.falling) {
        l.zHeight = Math.max(0.008, l.zHeight - simDt * 0.42);
        if (l.zHeight <= 0.01) {
          l.falling = false;
          l.popT = 1;
          spawnSparkles(state, l.x, l.y, '#ffe866', 8, 0.06);
        }
      } else if (l.popT < 1) {
        l.popT = Math.min(1, l.popT + simDt * 3.4);
        l.x += (l.tx - l.x) * Math.min(1, simDt * 8);
        l.y += (l.ty - l.y) * Math.min(1, simDt * 8);
        l.zHeight = Math.sin(l.popT * Math.PI) * 0.032;
      } else {
        l.zHeight = 0.005 + Math.sin(state.time * 3.8 + l.id) * 0.004;
      }

      const dToHero = dist(l.x, l.y, h.x, h.y);
      const isStarOrApple = l.kind === 'star' || l.kind === 'starfall' || l.kind === 'apple';
      const effectiveRadius = hc.autoMagnetStarsApples && isStarOrApple ? Math.max(magnetRadius, 0.38) : magnetRadius;
      if (!l.falling && dToHero < effectiveRadius) l.magnetized = true;

      if (l.magnetized) {
        const dx = h.x - l.x;
        const dy = h.y - l.y;
        const d = Math.hypot(dx, dy);
        if (d < 0.026) {
          if (l.kind === 'coin') {
            if (!l.credited && l.value > 0) {
              awardCoins(state, l.value, 'loot');
              addPopup(state, h.x, h.y - 0.035, `+${l.value} 🪙`, '#ffe55c', 0.9, {
                coalesceKey: 'coinLoot',
                coinAmount: l.value,
                formatCoalesced: (tot) => `+${tot} 🪙`,
              });
            }
            Audio.coin();
          } else if (l.kind === 'starfall') {
            awardCoins(state, l.value, 'starfall');
            spawnSparkles(state, h.x, h.y - 0.02, '#fff078', 14, 0.09);
            if (Audio.starCard) Audio.starCard();
            else Audio.coin();
            addPopup(state, h.x, h.y - 0.05, `+${l.value} 🪙 🌠`, '#fff078', 1.12, {
              coalesceKey: 'starfallLoot',
              coinAmount: l.value,
              formatCoalesced: (tot) => `+${tot} 🪙 🌠`,
            });
          } else if (l.kind === 'apple') {
            h.hp = Math.min(h.maxHp, h.hp + l.value);
            Audio.apple();
            addPopup(state, h.x, h.y - 0.045, `+${l.value} HP 🍎`, '#85ff8d', 1.0);
          } else if (l.kind === 'star') {
            awardStarCards(state, l.value);
            awardXp(state, 18 * l.value);
            Audio.starCard();
            addPopup(state, h.x, h.y - 0.055, `+${l.value} ⭐ Star Card!`, '#fff078', 1.15);
          }
          state.loots.splice(i, 1);
          continue;
        }
        l.x += (dx / d) * 0.62 * simDt;
        l.y += (dy / d) * 0.62 * simDt;
      }
    }
  }

  function updateVfx(state, simDt) {
    for (let i = state.popups.length - 1; i >= 0; i--) {
      const p = state.popups[i];
      p.life -= simDt;
      p.y += p.vy * simDt;
      p.vy *= Math.pow(0.3, simDt);
      if (p.life <= 0) state.popups.splice(i, 1);
    }
    for (let i = state.slashes.length - 1; i >= 0; i--) {
      state.slashes[i].life -= simDt;
      if (state.slashes[i].life <= 0) state.slashes.splice(i, 1);
    }
    if (Array.isArray(state.classEffects)) {
      for (let i = state.classEffects.length - 1; i >= 0; i--) {
        state.classEffects[i].life -= simDt;
        if (state.classEffects[i].life <= 0) state.classEffects.splice(i, 1);
      }
    }
    for (let i = state.bursts.length - 1; i >= 0; i--) {
      state.bursts[i].life -= simDt;
      if (state.bursts[i].life <= 0) state.bursts.splice(i, 1);
    }
    for (let i = state.beams.length - 1; i >= 0; i--) {
      state.beams[i].life -= simDt;
      if (state.beams[i].life <= 0) state.beams.splice(i, 1);
    }
    for (let i = state.skillBeams.length - 1; i >= 0; i--) {
      state.skillBeams[i].life -= simDt;
      if (state.skillBeams[i].life <= 0) state.skillBeams.splice(i, 1);
    }
    for (let i = state.meteors.length - 1; i >= 0; i--) {
      state.meteors[i].life -= simDt;
      if (state.meteors[i].life <= 0) state.meteors.splice(i, 1);
    }
    for (let i = state.petProjectiles.length - 1; i >= 0; i--) {
      state.petProjectiles[i].life -= simDt;
      if (state.petProjectiles[i].life <= 0) state.petProjectiles.splice(i, 1);
    }
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const pt = state.particles[i];
      pt.life -= simDt;
      pt.x += pt.vx * simDt;
      pt.y += pt.vy * simDt;
      if (pt.life <= 0) state.particles.splice(i, 1);
    }
    for (let i = state.dustPuffs.length - 1; i >= 0; i--) {
      const dp = state.dustPuffs[i];
      dp.life -= simDt;
      dp.x += dp.vx * simDt;
      dp.y += dp.vy * simDt;
      if (dp.life <= 0) state.dustPuffs.splice(i, 1);
    }
    for (let i = state.afterimages.length - 1; i >= 0; i--) {
      state.afterimages[i].life -= simDt;
      if (state.afterimages[i].life <= 0) state.afterimages.splice(i, 1);
    }
    for (let i = state.tapRipples.length - 1; i >= 0; i--) {
      state.tapRipples[i].life -= simDt;
      if (state.tapRipples[i].life <= 0) state.tapRipples.splice(i, 1);
    }
  }

  /* ===================== RENDERING ===================== */

  function drawAnimatedSprite(ctx, key, nx, ny, baseSizePx, opts = {}) {
    const img = Assets.get(key);
    if (!img) return null;
    const anchor = Assets.getAnchor(key);
    const scale = World.getScale();
    const pos = World.worldToScreen(nx, ny);
    const size = baseSizePx * scale;
    const zPx = (opts.zHeight || 0) * World.camera.mapH;

    if (!opts.noShadow) {
      const shadowFactor = Math.max(0.32, 1 - (opts.zHeight || 0) * 3.8);
      ctx.save();
      ctx.fillStyle = `rgba(22, 34, 18, ${(0.34 * shadowFactor).toFixed(2)})`;
      ctx.beginPath();
      ctx.ellipse(
        pos.x,
        pos.y + 2 * scale,
        size * (opts.shadowWidth || 0.34) * shadowFactor,
        size * (opts.shadowHeight || 0.13) * shadowFactor,
        0,
        0,
        Math.PI * 2
      );
      ctx.fill();
      ctx.restore();
    }

    ctx.save();
    ctx.translate(pos.x, pos.y - zPx);
    if (opts.rotation) ctx.rotate(opts.rotation);
    const sx = (opts.facing === -1 ? -1 : 1) * (opts.scaleX || 1);
    const sy = opts.scaleY || 1;
    ctx.scale(sx, sy);

    const drawX = -size * anchor.cx;
    const drawY = -size * anchor.footY;

    if (opts.alpha != null) ctx.globalAlpha = opts.alpha;
    ctx.drawImage(img, drawX, drawY, size, size);

    if (opts.hitFlash && opts.hitFlash > 0) {
      const flashImg = Assets.getWhiteFlash(key);
      if (flashImg) {
        ctx.globalAlpha = Math.min(0.85, opts.hitFlash * 6);
        ctx.drawImage(flashImg, drawX, drawY, size, size);
      }
    }
    ctx.restore();

    return { pos, size, zPx, scale };
  }

  function drawDangerLanes(ctx, state) {
    const scale = World.getScale();
    state.monsters.forEach((m) => {
      if (!m.alive || m.chargeState !== 'telegraph') return;
      const start = World.worldToScreen(m.x, m.y);
      const len = (m.isBoss ? 0.22 : 0.18) * World.camera.mapW;
      const ang = Math.atan2(m.chargeDirY, m.chargeDirX);
      const pulse = 0.55 + 0.45 * Math.sin(state.time * 18);
      const laneW = (m.isBoss ? 50 : 34) * scale;

      ctx.save();
      ctx.translate(start.x, start.y);
      ctx.rotate(ang);
      ctx.fillStyle = `rgba(255, 50, 50, ${(0.26 + pulse * 0.2).toFixed(2)})`;
      ctx.strokeStyle = `rgba(255, 220, 80, ${(0.65 + pulse * 0.3).toFixed(2)})`;
      ctx.lineWidth = 2.5 * scale;
      ctx.beginPath();
      ctx.roundRect(0, -laneW * 0.5, len, laneW, 10 * scale);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = `rgba(255, 255, 255, ${(0.7 + pulse * 0.3).toFixed(2)})`;
      for (let k = 0; k < 3; k++) {
        const cx = ((k * 0.3 + (state.time * 1.0) % 0.3) * len) + 16 * scale;
        if (cx > len - 18 * scale) continue;
        ctx.beginPath();
        ctx.moveTo(cx + 12 * scale, 0);
        ctx.lineTo(cx - 4 * scale, -10 * scale);
        ctx.lineTo(cx + 1 * scale, 0);
        ctx.lineTo(cx - 4 * scale, 10 * scale);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    });
  }

  function drawDustPuffs(ctx, state) {
    const scale = World.getScale();
    ctx.save();
    state.dustPuffs.forEach((dp) => {
      const p = World.worldToScreen(dp.x, dp.y);
      const u = 1 - dp.life / dp.maxLife;
      ctx.globalAlpha = Math.max(0, (1 - u) * 0.62);
      ctx.fillStyle = '#fff5dc';
      ctx.beginPath();
      ctx.arc(p.x, p.y, dp.size * (0.7 + u * 0.8) * scale, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }

  function drawAfterimages(ctx, state) {
    const heroKey = getActiveHeroSpriteKey();
    const flashImg = Assets.getWhiteFlash(heroKey) || Assets.getWhiteFlash('hero_swordsman');
    if (!flashImg) return;
    const anchor = Assets.getAnchor(heroKey);
    const scale = World.getScale();
    const size = 78 * scale;

    state.afterimages.forEach((ai) => {
      const p = World.worldToScreen(ai.x, ai.y);
      const zPx = ai.zHeight * World.camera.mapH;
      const alpha = (ai.life / ai.maxLife) * 0.3;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(p.x, p.y - zPx);
      ctx.scale(ai.facing === -1 ? -1 : 1, 1);
      ctx.drawImage(flashImg, -size * anchor.cx, -size * anchor.footY, size, size);
      ctx.restore();
    });
  }

  function drawCrate(ctx, c) {
    if (Assets.get('prop_crate')) {
      const wobble = c.hitFlash > 0 ? Math.sin(c.hitFlash * 55) * 0.14 : 0;
      const squash = c.hitFlash > 0 ? 0.12 : 0;
      drawAnimatedSprite(ctx, 'prop_crate', c.x, c.y, 44, {
        facing: 1,
        rotation: wobble,
        scaleX: 1 + squash,
        scaleY: 1 - squash,
        hitFlash: c.hitFlash,
        shadowWidth: 0.42,
      });
      return;
    }

    const scale = World.getScale();
    const pos = World.worldToScreen(c.x, c.y);
    const s = 30 * scale;

    ctx.save();
    ctx.fillStyle = 'rgba(20, 32, 16, 0.32)';
    ctx.beginPath();
    ctx.ellipse(pos.x, pos.y + 2 * scale, s * 0.65, s * 0.25, 0, 0, Math.PI * 2);
    ctx.fill();

    const bx = pos.x - s * 0.5;
    const by = pos.y - s * 0.9;
    ctx.fillStyle = c.hitFlash > 0 ? '#ffffff' : '#b87032';
    ctx.strokeStyle = '#4c2711';
    ctx.lineWidth = 3 * scale;
    ctx.beginPath();
    ctx.roundRect(bx, by, s, s * 0.92, 6 * scale);
    ctx.fill();
    ctx.stroke();

    if (c.hitFlash <= 0) {
      ctx.strokeStyle = '#7c4419';
      ctx.lineWidth = 2.2 * scale;
      ctx.beginPath();
      ctx.moveTo(bx + 4 * scale, by + 4 * scale);
      ctx.lineTo(bx + s - 4 * scale, by + s * 0.92 - 4 * scale);
      ctx.moveTo(bx + s - 4 * scale, by + 4 * scale);
      ctx.lineTo(bx + 4 * scale, by + s * 0.92 - 4 * scale);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawLoot(ctx, l, state) {
    const scale = World.getScale();
    const pos = World.worldToScreen(l.x, l.y);
    const zPx = l.zHeight * World.camera.mapH;

    ctx.save();
    ctx.fillStyle = 'rgba(20, 30, 14, 0.28)';
    ctx.beginPath();
    ctx.ellipse(pos.x, pos.y + 1 * scale, 9 * scale, 4 * scale, 0, 0, Math.PI * 2);
    ctx.fill();

    const y = pos.y - zPx - 8 * scale;
    if (l.kind === 'coin') {
      const spinW = Math.max(0.35, Math.abs(Math.cos(state.time * 4 + l.id)));
      ctx.fillStyle = '#ffd538';
      ctx.strokeStyle = '#7a4408';
      ctx.lineWidth = 2.2 * scale;
      ctx.beginPath();
      ctx.ellipse(pos.x, y, 8.5 * scale * spinW, 8.5 * scale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (l.kind === 'apple') {
      ctx.fillStyle = '#f24343';
      ctx.strokeStyle = '#5e1414';
      ctx.lineWidth = 2.2 * scale;
      ctx.beginPath();
      ctx.arc(pos.x, y, 8.5 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#58d658';
      ctx.beginPath();
      ctx.ellipse(pos.x + 3 * scale, y - 8 * scale, 4.5 * scale, 2.8 * scale, -0.4, 0, Math.PI * 2);
      ctx.fill();
    } else if (l.kind === 'starfall') {
      const pulse = 1 + Math.sin(state.time * 7 + l.id) * 0.14;
      const rOuter = 11.5 * scale * pulse;
      const rInner = 5.2 * scale * pulse;
      ctx.fillStyle = 'rgba(255, 232, 92, 0.34)';
      ctx.beginPath();
      ctx.arc(pos.x, y, rOuter * 1.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff06b';
      ctx.strokeStyle = '#5c2f0c';
      ctx.lineWidth = 2.2 * scale;
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const rad = i % 2 === 0 ? rOuter : rInner;
        const a = -Math.PI / 2 + (i * Math.PI) / 5 + state.time * 1.2;
        const sx = pos.x + Math.cos(a) * rad;
        const sy = y + Math.sin(a) * rad;
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.fillStyle = '#fff5c2';
      ctx.strokeStyle = '#c47c12';
      ctx.lineWidth = 2.2 * scale;
      ctx.beginPath();
      ctx.roundRect(pos.x - 8 * scale, y - 10 * scale, 16 * scale, 20 * scale, 4 * scale);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffae19';
      ctx.font = `bold ${Math.round(12 * scale)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText('★', pos.x, y + 4 * scale);
    }
    ctx.restore();
  }

  /* ===================== SPLIT-LAYER COSMETICS & SHOP PREVIEW RENDERERS ===================== */

  function getHeroCosmeticSpread(classId, isPreview) {
    const base = {
      knight: { wingSpanMul: 1.06, capeFlare: 4, capeScale: 1.04, shieldX: -0.25, shieldY: -0.31, shieldScale: 1.0 },
      silk_ranger: { wingSpanMul: 1.28, capeFlare: 14, capeScale: 1.12, shieldX: 0.24, shieldY: -0.26, shieldScale: 0.90 },
      astral_mystic: { wingSpanMul: 1.32, capeFlare: 16, capeScale: 1.16, shieldX: 0.25, shieldY: -0.25, shieldScale: 0.90 },
      sunstone_artificer: { wingSpanMul: 1.22, capeFlare: 12, capeScale: 1.10, shieldX: 0.23, shieldY: -0.26, shieldScale: 0.92 },
      jade_brawler: { wingSpanMul: 1.30, capeFlare: 15, capeScale: 1.14, shieldX: 0.26, shieldY: -0.25, shieldScale: 0.92 },
    }[classId] || { wingSpanMul: 1.06, capeFlare: 4, capeScale: 1.04, shieldX: -0.25, shieldY: -0.31, shieldScale: 1.0 };
    if (!isPreview) return base;
    return {
      wingSpanMul: base.wingSpanMul * 1.08,
      capeFlare: base.capeFlare + 5,
      capeScale: base.capeScale * 1.04,
      shieldX: classId === 'knight' ? 0.23 : base.shieldX,
      shieldY: -0.26,
      shieldScale: base.shieldScale * 0.92,
    };
  }

  function drawWingLayer(ctx, x, y, size, scale, facing, rot, time, moving, wingVis, layer, spread) {
    if (!wingVis || !wingVis.style || wingVis.style === 'none') return;
    const sp = spread || {};
    const flapFreq = moving ? 10.5 : 4.6;
    const flapWave = Math.sin(time * flapFreq + (layer === 'back' ? 0.25 : 0));
    const flapAngle = flapWave * (moving ? 0.36 : 0.2);
    const foldScale = 0.84 + 0.16 * Math.cos(time * flapFreq);

    const primary = wingVis.rainbow
      ? `hsl(${Math.floor((time * 130 + (layer === 'back' ? 60 : 0)) % 360)}, 88%, 74%)`
      : wingVis.primary || '#fffdf5';
    const secondary = wingVis.rainbow
      ? `hsl(${Math.floor((time * 130 + 140) % 360)}, 92%, 68%)`
      : wingVis.secondary || '#ffe699';
    const outline = wingVis.outline || '#593622';

    ctx.save();
    ctx.translate(x, y);
    if (rot) ctx.rotate(rot);
    ctx.scale(facing === -1 ? -1 : 1, 1);

    // Keep wing roots anchored snugly to hero's shoulder blades; flare span outward so both wings stay clearly visible
    const ax = layer === 'back' ? size * 0.04 : -size * 0.06;
    const ay = -size * 0.50;
    ctx.translate(ax, ay);
    if (layer === 'back') {
      ctx.scale(-0.84, 0.88);
      ctx.rotate(-0.14 - flapAngle * 0.85);
    } else {
      ctx.rotate(0.14 + flapAngle);
      ctx.scale(foldScale * 0.96, 0.96);
    }

    ctx.strokeStyle = outline;
    ctx.lineWidth = Math.max(1.8, 2.2 * scale);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    const span = size * 0.54 * (sp.wingSpanMul || 1);
    const grad = ctx.createLinearGradient(0, -span * 0.6, -span, span * 0.3);
    grad.addColorStop(0, primary);
    grad.addColorStop(1, secondary);

    if (wingVis.style === 'fairy') {
      ctx.globalAlpha = layer === 'back' ? 0.72 : 0.84;
      ctx.fillStyle = grad;
      // Upper butterfly petal
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(-span * 0.35, -span * 0.95, -span * 1.15, -span * 0.82, -span * 0.92, -span * 0.12);
      ctx.quadraticCurveTo(-span * 0.5, span * 0.08, 0, 2 * scale);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Lower fairy petal
      ctx.beginPath();
      ctx.moveTo(0, 2 * scale);
      ctx.bezierCurveTo(-span * 0.4, span * 0.05, -span * 0.88, span * 0.48, -span * 0.46, span * 0.62);
      ctx.quadraticCurveTo(-span * 0.15, span * 0.52, 0, 6 * scale);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Iridescent wing veins
      ctx.strokeStyle = 'rgba(255,255,255,0.75)';
      ctx.lineWidth = 1.4 * scale;
      ctx.beginPath();
      ctx.moveTo(-4 * scale, -2 * scale);
      ctx.quadraticCurveTo(-span * 0.42, -span * 0.35, -span * 0.75, -span * 0.4);
      ctx.moveTo(-4 * scale, 2 * scale);
      ctx.quadraticCurveTo(-span * 0.35, span * 0.25, -span * 0.48, span * 0.45);
      ctx.stroke();
    } else if (wingVis.style === 'dragon') {
      ctx.globalAlpha = layer === 'back' ? 0.88 : 0.98;
      // Membrane
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(-span * 0.45, -span * 0.78, -span * 0.98, -span * 0.55);
      ctx.quadraticCurveTo(-span * 0.72, -span * 0.18, -span * 0.88, span * 0.06);
      ctx.quadraticCurveTo(-span * 0.58, -span * 0.06, -span * 0.56, span * 0.34);
      ctx.quadraticCurveTo(-span * 0.32, span * 0.08, 0, 8 * scale);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Wing bone struts
      ctx.strokeStyle = outline;
      ctx.lineWidth = Math.max(1.6, 2 * scale);
      ctx.beginPath();
      ctx.moveTo(-span * 0.35, -span * 0.42);
      ctx.lineTo(-span * 0.84, span * 0.02);
      ctx.moveTo(-span * 0.3, -span * 0.3);
      ctx.lineTo(-span * 0.54, span * 0.3);
      ctx.stroke();
    } else {
      // Soft layered feathered Angel / Pegasus wings
      ctx.globalAlpha = layer === 'back' ? 0.88 : 0.98;
      ctx.fillStyle = grad;
      // 3 overlapping storybook feathers
      const feathers = [
        { len: 1.0, ang: -0.35, w: 0.25 },
        { len: 0.84, ang: 0.02, w: 0.23 },
        { len: 0.64, ang: 0.38, w: 0.21 },
      ];
      feathers.forEach((f) => {
        ctx.save();
        ctx.rotate(f.ang);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(-span * f.len * 0.5, -span * f.w, -span * f.len, 0);
        ctx.quadraticCurveTo(-span * f.len * 0.5, span * f.w, 0, 4 * scale);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      });
    }
    ctx.restore();
  }

  function drawCapeVisual(ctx, x, y, scale, facing, time, moving, capeVis, spread) {
    if (!capeVis || (!capeVis.color && !capeVis.rainbow)) return;
    const sp = spread || {};
    const cScale = scale * (sp.capeScale || 1);
    const flare = (sp.capeFlare || 0) * scale;
    const wave1 = Math.sin(time * (moving ? 11 : 4.2)) * (moving ? 7 : 3.5) * cScale;
    const wave2 = Math.sin(time * (moving ? 11 : 4.2) - 1.1) * (moving ? 10 : 5) * cScale;
    const baseHue = Math.floor((time * 130) % 360);
    const capeTop = capeVis.rainbow ? `hsl(${baseHue}, 84%, 64%)` : capeVis.innerColor || capeVis.color;
    const capeBot = capeVis.rainbow ? `hsl(${(baseHue + 70) % 360}, 86%, 54%)` : capeVis.color;

    ctx.save();
    // Subtle soft ground aura glow
    ctx.strokeStyle = capeBot;
    ctx.globalAlpha = 0.22;
    ctx.lineWidth = 2.0 * scale;
    ctx.beginPath();
    ctx.ellipse(x, y + 2 * scale, 26 * scale, 10 * scale, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Keep cape neck pinned snugly to hero's shoulder; flare only the flowing body & hem wider behind wide sprites
    ctx.translate(x, y);
    const tipX = -facing * (42 * cScale + flare);
    const midX1 = -facing * (20 * cScale + flare * 0.45);
    const midX2 = -facing * (34 * cScale + flare * 0.85);
    const grad = ctx.createLinearGradient(-facing * 6 * scale, -48 * scale, tipX, -10 * cScale);
    grad.addColorStop(0, capeTop);
    grad.addColorStop(0.65, capeBot);
    grad.addColorStop(1, capeBot);

    // Organic cloth wave tucked behind hero with warm storybook brown ink outline
    ctx.fillStyle = grad;
    ctx.strokeStyle = '#4c2b1a';
    ctx.lineWidth = Math.max(1.6, 2.0 * scale);
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-facing * 5 * scale, -48 * scale);
    ctx.bezierCurveTo(
      midX1,
      -42 * cScale + wave1 * 0.35,
      midX2,
      -28 * cScale + wave1 * 0.85,
      tipX,
      -12 * cScale + wave2 * 0.85
    );
    ctx.quadraticCurveTo(
      -facing * (26 * cScale + flare * 0.55),
      -5 * cScale + wave1 * 0.6,
      -facing * 7 * scale,
      -14 * scale
    );
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Soft painterly shading fold
    ctx.fillStyle = 'rgba(40, 18, 8, 0.14)';
    ctx.beginPath();
    ctx.moveTo(-facing * 9 * scale, -42 * scale);
    ctx.quadraticCurveTo(-facing * (24 * cScale + flare * 0.5), -26 * cScale + wave1 * 0.55, -facing * (31 * cScale + flare * 0.72), -10 * cScale + wave2 * 0.65);
    ctx.quadraticCurveTo(-facing * (19 * cScale + flare * 0.3), -13 * cScale, -facing * 9 * scale, -18 * scale);
    ctx.closePath();
    ctx.fill();

    // Soft gold/crystal embroidered hem
    if (capeVis.trim) {
      ctx.strokeStyle = capeVis.trim;
      ctx.lineWidth = 2.2 * scale;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-facing * (40 * cScale + flare * 0.94), -13 * cScale + wave2 * 0.85);
      ctx.quadraticCurveTo(-facing * (26 * cScale + flare * 0.55), -7 * cScale + wave1 * 0.6, -facing * 9 * scale, -15 * scale);
      ctx.stroke();
    }

    // Distinct cape cloth pattern (stars, snow, royal chevron)
    if (capeVis.pattern === 'stars') {
      const tw = 0.65 + 0.35 * Math.sin(time * 5.2);
      ctx.fillStyle = capeVis.trim || '#fff080';
      ctx.globalAlpha = tw;
      [
        { px: -facing * (24 * cScale + flare * 0.52), py: -28 * cScale + wave1 * 0.5, r: 3.1 * scale },
        { px: -facing * (32 * cScale + flare * 0.75), py: -18 * cScale + wave2 * 0.6, r: 2.3 * scale },
      ].forEach((s) => {
        ctx.beginPath();
        ctx.moveTo(s.px, s.py - s.r);
        ctx.lineTo(s.px + s.r * 0.38, s.py);
        ctx.lineTo(s.px, s.py + s.r);
        ctx.lineTo(s.px - s.r * 0.38, s.py);
        ctx.closePath();
        ctx.fill();
      });
    } else if (capeVis.pattern === 'snow') {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.2 * scale;
      ctx.globalAlpha = 0.85;
      const sx = -facing * (27 * cScale + flare * 0.6);
      const sy = -24 * cScale + wave1 * 0.55;
      const r = 3.2 * scale;
      ctx.beginPath();
      ctx.moveTo(sx - r, sy); ctx.lineTo(sx + r, sy);
      ctx.moveTo(sx, sy - r); ctx.lineTo(sx, sy + r);
      ctx.moveTo(sx - r * 0.7, sy - r * 0.7); ctx.lineTo(sx + r * 0.7, sy + r * 0.7);
      ctx.moveTo(sx + r * 0.7, sy - r * 0.7); ctx.lineTo(sx - r * 0.7, sy + r * 0.7);
      ctx.stroke();
    } else if (capeVis.pattern === 'royal') {
      ctx.strokeStyle = capeVis.trim || '#ffe97a';
      ctx.lineWidth = 1.8 * scale;
      ctx.globalAlpha = 0.9;
      ctx.beginPath();
      ctx.moveTo(-facing * (16 * cScale + flare * 0.32), -34 * cScale + wave1 * 0.35);
      ctx.lineTo(-facing * (26 * cScale + flare * 0.58), -25 * cScale + wave1 * 0.55);
      ctx.lineTo(-facing * (35 * cScale + flare * 0.8), -20 * cScale + wave2 * 0.65);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawCapeFrontClasp(ctx, x, y, size, scale, facing, rot, capeVis) {
    if (!capeVis || (!capeVis.color && !capeVis.rainbow)) return;
    ctx.save();
    ctx.translate(x, y);
    if (rot) ctx.rotate(rot);
    ctx.scale(facing === -1 ? -1 : 1, 1);
    const cx = -size * 0.11;
    const cy = -size * 0.38;
    ctx.fillStyle = capeVis.clasp || '#ffd859';
    ctx.strokeStyle = '#4c2b1a';
    ctx.lineWidth = Math.max(1.1, 1.4 * scale);
    ctx.beginPath();
    ctx.arc(cx, cy, 2.2 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.globalAlpha = 0.8;
    ctx.beginPath();
    ctx.arc(cx - 0.6 * scale, cy - 0.6 * scale, 0.7 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawSwordOverlay(ctx, x, y, size, scale, facing, rot, time, swordVis) {
    if (!swordVis || !swordVis.bladeColor) return;
    const pulse = 0.5 + 0.5 * Math.sin(time * 7.0);
    const hue = Math.floor((time * 200) % 360);
    const bladeMain = swordVis.rainbow ? `hsl(${hue}, 92%, 60%)` : swordVis.bladeColor;
    const bladeTip = swordVis.rainbow ? `hsl(${(hue + 110) % 360}, 94%, 64%)` : swordVis.edgeColor || '#ffffff';
    const guardCol = swordVis.guardColor || '#ffd859';
    const gemCol = swordVis.gemColor || '#ffffff';
    const el = swordVis.element || 'classic';

    // Paint a vivid, opaque storybook elemental blade directly over the Hero's silver sword
    // (avoiding 'lighter' additive washout so every sword color looks unmistakably distinct!)
    ctx.save();
    ctx.translate(x, y);
    if (rot) ctx.rotate(rot);
    ctx.scale(facing === -1 ? -1 : 1, 1);

    const hx = size * 0.21;
    const hy = -size * 0.43;
    ctx.translate(hx, hy);
    ctx.rotate(-0.78);

    const bladeLen = size * (el === 'fire' || el === 'rainbow' ? 0.50 : 0.46);
    const bladeW = size * (el === 'fire' ? 0.13 : 0.115);

    // Subtle colored elemental glow behind the blade
    ctx.save();
    ctx.globalAlpha = 0.28 + pulse * 0.14;
    ctx.fillStyle = bladeMain;
    ctx.beginPath();
    ctx.ellipse(bladeLen * 0.54, 0, bladeLen * 0.54, bladeW * 0.85, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Opaque vibrant blade gradient + crisp dark storybook outline
    const bladeGrad = ctx.createLinearGradient(0, -bladeW * 0.5, bladeLen, bladeW * 0.5);
    if (swordVis.rainbow) {
      bladeGrad.addColorStop(0, `hsl(${hue}, 92%, 58%)`);
      bladeGrad.addColorStop(0.5, `hsl(${(hue + 90) % 360}, 95%, 62%)`);
      bladeGrad.addColorStop(1, `hsl(${(hue + 190) % 360}, 95%, 65%)`);
    } else {
      bladeGrad.addColorStop(0, bladeMain);
      bladeGrad.addColorStop(0.68, bladeMain);
      bladeGrad.addColorStop(1, bladeTip);
    }

    ctx.fillStyle = bladeGrad;
    ctx.strokeStyle = '#4c2b1a';
    ctx.lineWidth = Math.max(1.5, 1.9 * scale);
    ctx.lineJoin = 'round';
    ctx.beginPath();
    if (el === 'fire') {
      // Blazing flame-waved greatsword silhouette
      ctx.moveTo(bladeLen * 0.04, -bladeW * 0.42);
      ctx.lineTo(bladeLen * 0.34, -bladeW * 0.62);
      ctx.lineTo(bladeLen * 0.54, -bladeW * 0.36);
      ctx.lineTo(bladeLen * 0.78, -bladeW * 0.58);
      ctx.lineTo(bladeLen * 1.04, 0);
      ctx.lineTo(bladeLen * 0.78, bladeW * 0.58);
      ctx.lineTo(bladeLen * 0.54, bladeW * 0.36);
      ctx.lineTo(bladeLen * 0.34, bladeW * 0.62);
      ctx.lineTo(bladeLen * 0.04, bladeW * 0.42);
    } else if (el === 'frost' || el === 'crystal') {
      // Faceted crystal shard blade silhouette
      ctx.moveTo(bladeLen * 0.04, -bladeW * 0.4);
      ctx.lineTo(bladeLen * 0.48, -bladeW * 0.54);
      ctx.lineTo(bladeLen * 0.80, -bladeW * 0.38);
      ctx.lineTo(bladeLen * 1.04, 0);
      ctx.lineTo(bladeLen * 0.80, bladeW * 0.38);
      ctx.lineTo(bladeLen * 0.48, bladeW * 0.54);
      ctx.lineTo(bladeLen * 0.04, bladeW * 0.4);
    } else {
      // Classic hero broadblade silhouette (Meadow Star / Rainbow Starblade)
      ctx.moveTo(bladeLen * 0.04, -bladeW * 0.42);
      ctx.lineTo(bladeLen * 0.78, -bladeW * 0.46);
      ctx.lineTo(bladeLen * 1.02, 0);
      ctx.lineTo(bladeLen * 0.78, bladeW * 0.46);
      ctx.lineTo(bladeLen * 0.04, bladeW * 0.42);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Bright center fuller highlight ridge
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.82)';
    ctx.lineWidth = Math.max(1.2, 1.8 * scale);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(bladeLen * 0.14, 0);
    ctx.lineTo(bladeLen * 0.82, 0);
    ctx.stroke();

    // Colored elemental crossguard bar
    ctx.fillStyle = guardCol;
    ctx.strokeStyle = '#4c2b1a';
    ctx.lineWidth = Math.max(1.3, 1.6 * scale);
    ctx.beginPath();
    ctx.roundRect(-bladeW * 0.24, -bladeW * 0.92, bladeW * 0.42, bladeW * 1.84, 2.5 * scale);
    ctx.fill();
    ctx.stroke();

    // Glowing rune gem at crossguard
    ctx.fillStyle = gemCol;
    ctx.beginPath();
    ctx.arc(-bladeW * 0.03, 0, bladeW * 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Animated elemental sparks dancing off the blade
    ctx.save();
    ctx.globalAlpha = 0.92;
    for (let k = 0; k < 4; k++) {
      const t = (time * 2.1 + k * 0.25) % 1;
      const px = bladeLen * (0.18 + t * 0.82);
      const py = Math.sin(time * 9.0 + k * 2.2) * bladeW * (0.65 + t * 0.45);
      const r = (2.4 * (1 - t * 0.45) + pulse * 0.8) * scale;
      ctx.fillStyle = k % 2 === 0 ? bladeTip : bladeMain;
      ctx.beginPath();
      if (el === 'fire') {
        ctx.arc(px, py, r * 1.05, 0, Math.PI * 2);
      } else {
        ctx.moveTo(px, py - r * 1.3);
        ctx.lineTo(px + r * 0.65, py);
        ctx.lineTo(px, py + r * 1.3);
        ctx.lineTo(px - r * 0.65, py);
        ctx.closePath();
      }
      ctx.fill();
    }
    ctx.restore();

    ctx.restore();
  }

  function drawHeroHatOverlay(ctx, x, y, size, scale, facing, rot, time, hatVis) {
    if (!hatVis || !hatVis.style || hatVis.style === 'none') return;
    // Gentle spring-lag bounce + snug proportional fit right over the hero's hair
    const springBob = Math.sin(time * 5.2) * 0.9 * scale;
    const shimmer = 0.5 + 0.5 * Math.sin(time * 4.5);

    ctx.save();
    ctx.translate(x, y + springBob);
    if (rot) ctx.rotate(rot * 1.08);
    ctx.scale(facing === -1 ? -1 : 1, 1);

    const hx = -size * 0.01;
    const hy = -size * 0.78;
    ctx.translate(hx, hy);
    ctx.strokeStyle = '#4c2b1a';
    ctx.lineWidth = Math.max(1.7, 2.1 * scale);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    // Soft cast shadow onto hair for grounded storybook integration
    ctx.fillStyle = 'rgba(42, 20, 8, 0.22)';
    ctx.beginPath();
    ctx.ellipse(0, 4.5 * scale, 13.5 * scale, 3.6 * scale, 0, 0, Math.PI * 2);
    ctx.fill();

    if (hatVis.style === 'crown') {
      const goldGrad = ctx.createLinearGradient(0, -14 * scale, 0, 4 * scale);
      goldGrad.addColorStop(0, '#fff4a8');
      goldGrad.addColorStop(0.45, '#ffd23f');
      goldGrad.addColorStop(1, '#d98a18');

      // Curved velvet inner peak
      ctx.fillStyle = '#c22f4d';
      ctx.beginPath();
      ctx.ellipse(0, -2 * scale, 10 * scale, 6 * scale, 0, Math.PI, 0);
      ctx.fill();

      // Snug curved storybook crown
      ctx.fillStyle = goldGrad;
      ctx.beginPath();
      ctx.moveTo(-12.5 * scale, 3 * scale);
      ctx.quadraticCurveTo(0, 6.2 * scale, 12.5 * scale, 3 * scale);
      ctx.lineTo(14.5 * scale, -9.5 * scale);
      ctx.lineTo(6.5 * scale, -3.5 * scale);
      ctx.lineTo(0, -14.5 * scale);
      ctx.lineTo(-6.5 * scale, -3.5 * scale);
      ctx.lineTo(-14.5 * scale, -9.5 * scale);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Shaded ruby & sapphire gems with white specular dots
      ctx.fillStyle = '#ff3b6b';
      ctx.beginPath();
      ctx.arc(0, -2 * scale, 3 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-0.9 * scale, -3 * scale, 1.0 * scale, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#5ce6ff';
      ctx.beginPath();
      ctx.arc(-7.5 * scale, -0.5 * scale, 2.1 * scale, 0, Math.PI * 2);
      ctx.arc(7.5 * scale, -0.5 * scale, 2.1 * scale, 0, Math.PI * 2);
      ctx.fill();

      // Specular twinkle on crown tip
      ctx.fillStyle = '#ffffff';
      ctx.globalAlpha = 0.45 + shimmer * 0.55;
      const sr = 3.5 * scale;
      ctx.beginPath();
      ctx.moveTo(0, -14.5 * scale - sr);
      ctx.lineTo(sr * 0.4, -14.5 * scale);
      ctx.lineTo(0, -14.5 * scale + sr);
      ctx.lineTo(-sr * 0.4, -14.5 * scale);
      ctx.closePath();
      ctx.fill();
    } else if (hatVis.style === 'wizard') {
      const wizGrad = ctx.createLinearGradient(-12 * scale, -26 * scale, 14 * scale, 4 * scale);
      wizGrad.addColorStop(0, '#6a7ae8');
      wizGrad.addColorStop(0.55, '#3b4aa8');
      wizGrad.addColorStop(1, '#222b6e');

      ctx.fillStyle = wizGrad;
      ctx.beginPath();
      ctx.ellipse(0, 3 * scale, 20 * scale, 5.5 * scale, -0.06, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(-13 * scale, 2 * scale);
      ctx.quadraticCurveTo(-7 * scale, -17 * scale, 7 * scale, -27 * scale);
      ctx.quadraticCurveTo(14 * scale, -20 * scale, 12.5 * scale, 2 * scale);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#ffd84d';
      ctx.beginPath();
      ctx.moveTo(-12.5 * scale, 0.5 * scale);
      ctx.quadraticCurveTo(0, 4 * scale, 12.2 * scale, 0.5 * scale);
      ctx.lineTo(11.6 * scale, -3.5 * scale);
      ctx.quadraticCurveTo(0, 0, -11.6 * scale, -3.5 * scale);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Glowing star emblem
      ctx.fillStyle = '#fff394';
      const sw = 4.2 * scale;
      ctx.beginPath();
      ctx.moveTo(-1 * scale, -12 * scale - sw);
      ctx.lineTo(-1 * scale + sw * 0.5, -12 * scale);
      ctx.lineTo(-1 * scale, -12 * scale + sw);
      ctx.lineTo(-1 * scale - sw * 0.5, -12 * scale);
      ctx.closePath();
      ctx.fill();
    } else if (hatVis.style === 'tiara') {
      const iceGrad = ctx.createLinearGradient(0, -16 * scale, 0, 4 * scale);
      iceGrad.addColorStop(0, '#ffffff');
      iceGrad.addColorStop(0.45, '#8ef5ff');
      iceGrad.addColorStop(1, '#309be8');

      ctx.fillStyle = iceGrad;
      ctx.beginPath();
      ctx.moveTo(-14 * scale, 3 * scale);
      ctx.quadraticCurveTo(0, 6 * scale, 14 * scale, 3 * scale);
      ctx.lineTo(11 * scale, -7 * scale);
      ctx.lineTo(4.5 * scale, -1 * scale);
      ctx.lineTo(0, -16 * scale);
      ctx.lineTo(-4.5 * scale, -1 * scale);
      ctx.lineTo(-11 * scale, -7 * scale);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.moveTo(0, -11 * scale);
      ctx.lineTo(3.2 * scale, -4 * scale);
      ctx.lineTo(0, 1.5 * scale);
      ctx.lineTo(-3.2 * scale, -4 * scale);
      ctx.closePath();
      ctx.fill();
    } else if (hatVis.style === 'dragon') {
      const hornGrad = ctx.createLinearGradient(0, -18 * scale, 0, 2 * scale);
      hornGrad.addColorStop(0, '#fff4b8');
      hornGrad.addColorStop(0.55, '#ffd059');
      hornGrad.addColorStop(1, '#c96f1e');

      ctx.fillStyle = hornGrad;
      ctx.beginPath();
      ctx.moveTo(-11 * scale, 1 * scale);
      ctx.quadraticCurveTo(-22 * scale, -8 * scale, -16 * scale, -19 * scale);
      ctx.quadraticCurveTo(-10 * scale, -10 * scale, -5 * scale, -1 * scale);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(11 * scale, 1 * scale);
      ctx.quadraticCurveTo(22 * scale, -8 * scale, 16 * scale, -19 * scale);
      ctx.quadraticCurveTo(10 * scale, -10 * scale, 5 * scale, -1 * scale);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      const crestGrad = ctx.createLinearGradient(0, -13 * scale, 0, 5 * scale);
      crestGrad.addColorStop(0, '#ffae42');
      crestGrad.addColorStop(1, '#d9382e');
      ctx.fillStyle = crestGrad;
      ctx.beginPath();
      ctx.moveTo(0, -13 * scale);
      ctx.lineTo(6.5 * scale, 1 * scale);
      ctx.lineTo(0, 5.5 * scale);
      ctx.lineTo(-6.5 * scale, 1 * scale);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawHeroBootsOverlay(ctx, x, y, size, scale, facing, rot, time, bootsVis) {
    if (!bootsVis || !bootsVis.id || bootsVis.id === 'default') return;
    const col = bootsVis.color || '#63d8f2';
    const pulse = 0.5 + 0.5 * Math.sin(time * 7.2);
    ctx.save();
    ctx.translate(x, y);
    if (rot) ctx.rotate(rot * 0.4);
    ctx.scale(facing === -1 ? -1 : 1, 1);

    // Compact glowing boot cuff trims + mini speed winglets at ankles (never obstructs legs)
    const ankles = [
      { ax: -size * 0.14, ay: -size * 0.10 },
      { ax: size * 0.08, ay: -size * 0.09 },
    ];
    ankles.forEach((a) => {
      ctx.fillStyle = col;
      ctx.strokeStyle = '#4c2b1a';
      ctx.lineWidth = Math.max(1.1, 1.3 * scale);
      ctx.beginPath();
      ctx.roundRect(a.ax - 4.5 * scale, a.ay - 2.4 * scale, 9 * scale, 4 * scale, 2 * scale);
      ctx.fill();
      ctx.stroke();

      // Tiny winged speed feather on heel
      ctx.fillStyle = '#fff9d6';
      ctx.beginPath();
      ctx.moveTo(a.ax - 4.2 * scale, a.ay - 0.5 * scale);
      ctx.lineTo(a.ax - (8.8 + pulse * 1.8) * scale, a.ay - 3.4 * scale);
      ctx.lineTo(a.ax - (7.6 + pulse * 1.2) * scale, a.ay + 1.2 * scale);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    });
    ctx.restore();
  }

  function drawHeroArmourOverlay(ctx, x, y, size, scale, facing, rot, time, armourVis) {
    if (!armourVis || !armourVis.id || armourVis.id === 'default') return;
    const col = armourVis.color || '#58b368';
    const shimmer = 0.55 + 0.45 * Math.sin(time * 4.8);
    ctx.save();
    ctx.translate(x, y);
    if (rot) ctx.rotate(rot);
    ctx.scale(facing === -1 ? -1 : 1, 1);

    ctx.strokeStyle = '#4c2b1a';
    ctx.lineWidth = Math.max(1.2, 1.5 * scale);

    // Matching tiered shoulder pauldron armor plate (snugly over hero's left shoulder, below chin)
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.ellipse(-size * 0.13, -size * 0.37, 5.2 * scale, 4.0 * scale, -0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath();
    ctx.ellipse(-size * 0.14, -size * 0.385, 2.4 * scale, 1.3 * scale, -0.25, 0, Math.PI * 2);
    ctx.fill();

    // Snug tunic chest emblem matching equipped armour tier (well below chin/collar)
    const cx = -size * 0.01;
    const cy = -size * 0.31;
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 5.4 * scale);
    ctx.lineTo(cx + 5.6 * scale, cy - 2.2 * scale);
    ctx.lineTo(cx + 4.6 * scale, cy + 4.0 * scale);
    ctx.lineTo(cx, cy + 6.6 * scale);
    ctx.lineTo(cx - 4.6 * scale, cy + 4.0 * scale);
    ctx.lineTo(cx - 5.6 * scale, cy - 2.2 * scale);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = `rgba(255, 255, 255, ${(0.55 + shimmer * 0.35).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(cx, cy + 0.3 * scale, 2.0 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawHeroShieldOverlay(ctx, x, y, size, scale, facing, rot, time, shieldVis, spread) {
    if (!shieldVis || !shieldVis.id || shieldVis.id === 'default') return;
    const sp = spread || {};
    const sScale = scale * (sp.shieldScale || 1);
    const col = shieldVis.color || '#63d8f2';
    const tier = shieldVis.tier || 1;
    const bob = Math.sin(time * 4.0) * 0.9 * scale;
    ctx.save();
    ctx.translate(x, y + bob);
    if (rot) ctx.rotate(rot);
    ctx.scale(facing === -1 ? -1 : 1, 1);

    // Compact storybook kite shield positioned cleanly per hero class so trailing capes stay unobstructed
    const sx = size * (sp.shieldX != null ? sp.shieldX : -0.25);
    const sy = size * (sp.shieldY != null ? sp.shieldY : -0.31);
    ctx.translate(sx, sy);
    ctx.rotate(sx >= 0 ? 0.14 : -0.18);

    ctx.fillStyle = tier >= 5 ? '#ffd447' : tier >= 4 ? '#f2d9ff' : '#ffe999';
    ctx.strokeStyle = '#4c2b1a';
    ctx.lineWidth = Math.max(1.4, 1.7 * sScale);
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -8.8 * sScale);
    ctx.quadraticCurveTo(8.0 * sScale, -7.4 * sScale, 7.6 * sScale, -0.5 * sScale);
    ctx.quadraticCurveTo(6.8 * sScale, 7.0 * sScale, 0, 10.4 * sScale);
    ctx.quadraticCurveTo(-6.8 * sScale, 7.0 * sScale, -7.6 * sScale, -0.5 * sScale);
    ctx.quadraticCurveTo(-8.0 * sScale, -7.4 * sScale, 0, -8.8 * sScale);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(0, -6.4 * sScale);
    ctx.quadraticCurveTo(5.8 * sScale, -5.4 * sScale, 5.5 * sScale, -0.3 * sScale);
    ctx.quadraticCurveTo(4.9 * sScale, 5.2 * sScale, 0, 7.6 * sScale);
    ctx.quadraticCurveTo(-4.9 * sScale, 5.2 * sScale, -5.5 * sScale, -0.3 * sScale);
    ctx.quadraticCurveTo(-5.8 * sScale, -5.4 * sScale, 0, -6.4 * sScale);
    ctx.closePath();
    ctx.fill();

    // Tier-distinct center emblem
    ctx.fillStyle = '#ffffff';
    if (tier === 1) {
      // Meadow leaf emblem
      ctx.beginPath();
      ctx.ellipse(0, 0.2 * sScale, 2.2 * sScale, 3.6 * sScale, 0.35, 0, Math.PI * 2);
      ctx.fill();
    } else if (tier === 2) {
      // Arctic snowflake cross
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.4 * sScale;
      ctx.beginPath();
      ctx.moveTo(-3.2 * sScale, 0); ctx.lineTo(3.2 * sScale, 0);
      ctx.moveTo(0, -3.2 * sScale); ctx.lineTo(0, 3.2 * sScale);
      ctx.stroke();
    } else if (tier === 3) {
      // Firefly mushroom cap emblem
      ctx.beginPath();
      ctx.arc(0, -0.6 * sScale, 3.2 * sScale, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillRect(-1.1 * sScale, -0.6 * sScale, 2.2 * sScale, 3.0 * sScale);
    } else if (tier >= 5) {
      // Royal dragon star crest
      ctx.fillStyle = '#fff4a8';
      ctx.beginPath();
      ctx.moveTo(0, -4.2 * sScale);
      ctx.lineTo(1.5 * sScale, -1.2 * sScale);
      ctx.lineTo(4.2 * sScale, 0);
      ctx.lineTo(1.5 * sScale, 1.2 * sScale);
      ctx.lineTo(0, 4.2 * sScale);
      ctx.lineTo(-1.5 * sScale, 1.2 * sScale);
      ctx.lineTo(-4.2 * sScale, 0);
      ctx.lineTo(-1.5 * sScale, -1.2 * sScale);
      ctx.closePath();
      ctx.fill();
    } else {
      // Prism crystal diamond
      ctx.beginPath();
      ctx.moveTo(0, -3.6 * sScale);
      ctx.lineTo(2.6 * sScale, 0);
      ctx.lineTo(0, 3.6 * sScale);
      ctx.lineTo(-2.6 * sScale, 0);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  function drawPetFriendshipOverlay(ctx, cx, cy, size, scale, time, friendship) {
    if (!friendship || (!friendship.hasGoldenGlow && !friendship.hasCrown)) return;
    ctx.save();
    if (friendship.hasGoldenGlow) {
      const pulse = 1 + Math.sin(time * 4.5) * 0.07;
      ctx.fillStyle = 'rgba(255, 224, 96, 0.20)';
      ctx.beginPath();
      ctx.arc(cx, cy, size * 0.56 * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 212, 68, 0.86)';
      ctx.lineWidth = 2.6 * scale;
      ctx.beginPath();
      ctx.arc(cx, cy, size * 0.50 * pulse, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (friendship.hasCrown) {
      const bob = Math.sin(time * 4.2) * 1.8 * scale;
      const kx = cx;
      const ky = cy - size * 0.48 + bob;
      const cw = 11 * scale;
      const ch = 8 * scale;
      ctx.fillStyle = '#ffd73b';
      ctx.strokeStyle = '#4c2b1a';
      ctx.lineWidth = 2 * scale;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(kx - cw, ky + ch * 0.5);
      ctx.lineTo(kx - cw * 1.05, ky - ch * 0.55);
      ctx.lineTo(kx - cw * 0.35, ky - ch * 0.05);
      ctx.lineTo(kx, ky - ch * 0.85);
      ctx.lineTo(kx + cw * 0.35, ky - ch * 0.05);
      ctx.lineTo(kx + cw * 1.05, ky - ch * 0.55);
      ctx.lineTo(kx + cw, ky + ch * 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ff4d6d';
      ctx.beginPath();
      ctx.arc(kx, ky + ch * 0.08, 2.2 * scale, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawOverheadEmoteBubble(ctx, screenX, screenY, scale, emote, time) {
    if (!emote || !emote.emoji || emote.timer <= 0) return;
    const elapsed = Math.max(0, (emote.maxTimer || 2.5) - emote.timer);
    const popScale = elapsed < 0.18
      ? 0.55 + Math.sin((elapsed / 0.18) * (Math.PI * 0.65)) * 0.62
      : 1.0;
    const fadeAlpha = emote.timer < 0.35 ? Math.max(0, emote.timer / 0.35) : 1;
    const floatY = Math.sin((time || 0) * 5.2) * 2.2 * scale;
    const bw = 38 * scale;
    const bh = 30 * scale;
    const bx = screenX;
    const by = screenY + floatY;

    ctx.save();
    ctx.translate(bx, by);
    ctx.scale(popScale, popScale);
    ctx.globalAlpha = fadeAlpha;

    // Classic Ragnarok-style comic speech bubble — or shiny golden sticker stamp badge!
    if (emote.isSticker) {
      const r = 21 * scale;
      ctx.fillStyle = '#fff5b8';
      ctx.strokeStyle = '#4c2b1a';
      ctx.lineWidth = 3 * scale;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = '#ffae19';
      ctx.lineWidth = 2.4 * scale;
      ctx.beginPath();
      ctx.arc(0, 0, r - 3 * scale, 0, Math.PI * 2);
      ctx.stroke();

      // Tiny corner sparkle dots
      ctx.fillStyle = '#ffe84d';
      ctx.beginPath();
      ctx.arc(-r * 0.78, -r * 0.68, 3.2 * scale, 0, Math.PI * 2);
      ctx.arc(r * 0.82, -r * 0.52, 2.4 * scale, 0, Math.PI * 2);
      ctx.fill();

      ctx.font = `${Math.max(19, Math.round(23 * scale))}px "Segoe UI Emoji", "Apple Color Emoji", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(emote.emoji, 0, 1 * scale);
      ctx.restore();
      return;
    }

    // Classic Ragnarok-style comic speech bubble with downward pointer tail
    ctx.fillStyle = '#fffef7';
    ctx.strokeStyle = '#4c2b1a';
    ctx.lineWidth = 2.6 * scale;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.roundRect(-bw * 0.5, -bh * 0.5, bw, bh, 12 * scale);
    ctx.fill();
    ctx.stroke();

    // Pointer tail
    ctx.beginPath();
    ctx.moveTo(-5 * scale, bh * 0.5 - 1.5 * scale);
    ctx.lineTo(0, bh * 0.5 + 7 * scale);
    ctx.lineTo(5 * scale, bh * 0.5 - 1.5 * scale);
    ctx.closePath();
    ctx.fillStyle = '#fffef7';
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-5 * scale, bh * 0.5 - 0.5 * scale);
    ctx.lineTo(0, bh * 0.5 + 7 * scale);
    ctx.lineTo(5 * scale, bh * 0.5 - 0.5 * scale);
    ctx.stroke();

    ctx.font = `${Math.max(15, Math.round(18 * scale))}px "Segoe UI Emoji", "Apple Color Emoji", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(emote.emoji, 0, 1 * scale);
    ctx.restore();
  }

  function drawLuckyCharmMedallion(ctx, cx, cy, scale, time, cardInfo) {
    if (!cardInfo || !cardInfo.monster) return;
    const spriteKey = cardInfo.monster.sprite;
    if (spriteKey && Assets && !Assets.get(spriteKey) && Assets.loadKeys) {
      Assets.loadKeys([spriteKey]);
    }
    const img = spriteKey && Assets ? Assets.get(spriteKey) : null;
    const bob = Math.sin((time || 0) * 3.8 + 0.9) * 2.4 * scale;
    const mx = cx;
    const my = cy + bob;
    const r = Math.max(9, Math.min(12.5, 10.5 * scale)); // ~18-22px diameter

    ctx.save();
    // Subtle outer glow
    if (cardInfo.shiny) {
      const hue = Math.floor(((time || 0) * 210) % 360);
      ctx.fillStyle = `hsla(${hue}, 95%, 70%, 0.34)`;
      ctx.beginPath();
      ctx.arc(mx, my, r + 3.5 * scale, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = 'rgba(255, 224, 92, 0.25)';
      ctx.beginPath();
      ctx.arc(mx, my, r + 2.4 * scale, 0, Math.PI * 2);
      ctx.fill();
    }

    // Storybook outline + gold/rainbow-prism rim
    ctx.fillStyle = '#fff9df';
    ctx.strokeStyle = '#4c2b1a';
    ctx.lineWidth = Math.max(2.2, 2.6 * scale);
    ctx.beginPath();
    ctx.arc(mx, my, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const rimColor = cardInfo.shiny
      ? `hsl(${Math.floor(((time || 0) * 240) % 360)}, 95%, 62%)`
      : '#ffd542';
    ctx.strokeStyle = rimColor;
    ctx.lineWidth = Math.max(1.8, 2.1 * scale);
    ctx.beginPath();
    ctx.arc(mx, my, r - 1.2 * scale, 0, Math.PI * 2);
    ctx.stroke();

    // Clipped monster sprite inside the circular medallion
    ctx.save();
    ctx.beginPath();
    ctx.arc(mx, my, Math.max(4, r - 2.2 * scale), 0, Math.PI * 2);
    ctx.clip();
    if (img) {
      const s = r * 1.95;
      ctx.drawImage(img, mx - s * 0.5, my - s * 0.48, s, s);
    } else {
      ctx.font = `${Math.round(r * 1.1)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('🍀', mx, my + 0.5);
    }
    ctx.restore();

    // Boss card: tiny crown glint on top of the medallion
    if (cardInfo.monster.isBoss) {
      ctx.font = `${Math.max(8, Math.round(10 * scale))}px "Segoe UI Emoji", "Apple Color Emoji", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('👑', mx, my - r - 2.2 * scale);
    }

    // Shiny card: tiny orbiting sparkle glint
    if (cardInfo.shiny) {
      const ang = (time || 0) * 4.2;
      const sx = mx + Math.cos(ang) * (r + 1.5 * scale);
      const sy = my + Math.sin(ang) * (r + 1.5 * scale);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(sx, sy, 2.2 * scale, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawPetAuraOverlay(ctx, cx, cy, size, scale, time, sparkySkin, sparkySkinId) {
    if (!sparkySkin || !sparkySkin.auraColor || !sparkySkinId || sparkySkinId === 'default') return;
    const pulse = 1 + Math.sin(time * 5.2) * 0.08;
    ctx.save();
    ctx.fillStyle = sparkySkin.auraColor;
    ctx.globalAlpha = 0.24;
    ctx.beginPath();
    ctx.arc(cx, cy, size * 0.56 * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.88;
    ctx.strokeStyle = sparkySkin.sparkleColor || sparkySkin.auraColor;
    ctx.lineWidth = 3.2 * scale;
    ctx.beginPath();
    ctx.arc(cx, cy, size * 0.54 * pulse, 0, Math.PI * 2);
    ctx.stroke();

    ctx.globalAlpha = 1;
    if (sparkySkinId === 'sparky_snow') {
      // Soft icy snowflake accents around pet (never covers pet body)
      ctx.font = `${Math.max(12, Math.round(16 * scale))}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText('❄️', cx + size * 0.38, cy - size * 0.34);
      ctx.font = `${Math.max(10, Math.round(12 * scale))}px sans-serif`;
      ctx.fillText('❄️', cx - size * 0.4, cy + size * 0.22);
    } else if (sparkySkinId === 'sparky_golden') {
      ctx.font = `${Math.max(15, Math.round(20 * scale))}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText('👑', cx, cy - size * 0.48 + Math.sin(time * 4) * 2 * scale);
    } else if (sparkySkinId === 'sparky_cosmic') {
      ctx.strokeStyle = '#e8a8ff';
      ctx.lineWidth = 3 * scale;
      ctx.beginPath();
      ctx.ellipse(cx, cy, size * 0.68, size * 0.24, -0.32, 0, Math.PI * 2);
      ctx.stroke();
      ctx.font = `${Math.max(13, Math.round(17 * scale))}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText('🪐', cx + size * 0.42, cy - size * 0.32);
    }
    ctx.restore();
  }

  function drawShopPreview(ctx, width, height, time, testSwingTimer, equipBurst) {
    if (!ctx) return;
    ctx.clearRect(0, 0, width, height);

    // Cozy sunny meadow dress-up pedestal background
    const bg = ctx.createLinearGradient(0, 0, 0, height);
    bg.addColorStop(0, '#bfe8ff');
    bg.addColorStop(0.62, '#e6f7d4');
    bg.addColorStop(1, '#79bf59');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    // Soft wooden/grass stage ovals
    ctx.fillStyle = 'rgba(42, 84, 34, 0.22)';
    ctx.beginPath();
    ctx.ellipse(width * 0.36, height * 0.84, 52, 16, 0, 0, Math.PI * 2);
    ctx.ellipse(width * 0.72, height * 0.82, 36, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    const shopVis =
      typeof window !== 'undefined' && window.StarlightShop
        ? window.StarlightShop.getEquippedVisuals()
        : null;
    const activeHeroCls = getActiveHeroClass();
    const previewSpread = getHeroCosmeticSpread(activeHeroCls.id, true);
    const scale = 1.28;
    const heroX = width * 0.36;
    const heroY = height * 0.83;
    const heroSize = 98;
    const bob = Math.sin(time * 3.4) * 3;
    const swingU = testSwingTimer > 0 ? Math.min(1, testSwingTimer / 0.48) : 0;
    const useAtkPose = testSwingTimer > 0.13; // crisp 0.35s attack pose swap on Test Swing
    const atkProgress = useAtkPose ? (0.48 - testSwingTimer) / 0.35 : 0;
    const lungePx = useAtkPose ? 7 * Math.sin(Math.min(1, atkProgress) * Math.PI) : 0;
    const drawHeroX = heroX + lungePx;
    const rot = useAtkPose ? 0.08 * Math.sin(Math.min(1, atkProgress) * Math.PI) : swingU > 0 ? Math.sin(swingU * Math.PI) * 0.24 : Math.sin(time * 2.2) * 0.03;

    // 1. Both Wings + Equipped Cape cleanly BEHIND Hero with per-class spread (never occluded by sprite or shield)
    if (shopVis && shopVis.wing) {
      drawWingLayer(ctx, drawHeroX, heroY - bob, heroSize, scale, 1, rot, time, true, shopVis.wing, 'back', previewSpread);
      drawWingLayer(ctx, drawHeroX, heroY - bob, heroSize, scale, 1, rot, time, true, shopVis.wing, 'front', previewSpread);
    }
    if (shopVis && shopVis.cape) {
      drawCapeVisual(ctx, drawHeroX, heroY - bob, scale, 1, time, true, shopVis.cape, previewSpread);
    }

    // 2. Active Hero Sprite (swaps to _atk pose during Test Swing!)
    const heroKey = useAtkPose ? getActiveHeroAttackSpriteKey() : getActiveHeroSpriteKey();
    const heroImg = Assets.get(heroKey) || Assets.get('hero_swordsman');
    if (heroImg) {
      const anc = Assets.getAnchor(heroKey);
      ctx.save();
      ctx.translate(drawHeroX, heroY - bob);
      ctx.rotate(rot);
      ctx.drawImage(heroImg, -heroSize * anc.cx, -heroSize * anc.footY, heroSize, heroSize);
      ctx.restore();
    }

    // 2b. Subtle Cape Shoulder Clasp
    if (shopVis && shopVis.cape) {
      drawCapeFrontClasp(ctx, drawHeroX, heroY - bob, heroSize, scale, 1, rot, shopVis.cape);
    }

    // 3. Equipped Battle Gear (hide idle shield/sword overlays during _atk frames so nothing double-stacks!)
    if (shopVis && shopVis.armour) {
      drawHeroArmourOverlay(ctx, drawHeroX, heroY - bob, heroSize, scale, 1, rot, time, shopVis.armour);
    }
    if (shopVis && shopVis.boots) {
      drawHeroBootsOverlay(ctx, drawHeroX, heroY - bob, heroSize, scale, 1, rot, time, shopVis.boots);
    }
    if (!useAtkPose && shopVis && shopVis.shield) {
      drawHeroShieldOverlay(ctx, drawHeroX, heroY - bob, heroSize, scale, 1, rot, time, shopVis.shield, previewSpread);
    }
    if (!useAtkPose && activeHeroCls.id === 'knight' && shopVis && shopVis.equipped && shopVis.equipped.sword !== 'default' && shopVis.sword) {
      drawSwordOverlay(ctx, drawHeroX, heroY - bob, heroSize, scale, 1, rot, time, shopVis.sword);
    }

    // 4. Equipped Hat / Crown
    if (shopVis && shopVis.hat) {
      drawHeroHatOverlay(ctx, drawHeroX, heroY - bob, heroSize, scale, 1, rot, time, shopVis.hat);
    }

    // 4b. Floating Lucky Charm Medallion (upper-left shoulder, opposite Sparky on the right!)
    const eqCardPreview = getEquippedCardInfo();
    if (eqCardPreview) {
      drawLuckyCharmMedallion(
        ctx,
        drawHeroX - heroSize * 0.44,
        heroY - bob - heroSize * 0.78,
        0.95,
        time,
        eqCardPreview
      );
    }

    // 5. Class-Specific Test Swing VFX originating directly from raised hand/gauntlet/weapon tip!
    if (swingU > 0) {
      const sw = (shopVis && shopVis.sword) || {};
      const hasTierTint = !!(shopVis && shopVis.equipped && shopVis.equipped.sword && shopVis.equipped.sword !== 'default');
      const tierCol = sw.rainbow
        ? `hsl(${Math.floor((time * 360) % 360)}, 95%, 64%)`
        : hasTierTint
        ? sw.slashColor || sw.sparkle || '#fff8c7'
        : null;
      const coreCol = sw.coreColor || '#ffffff';
      const p = 1 - swingU; // 0 -> 1 animation progress
      const alpha = Math.sin(swingU * Math.PI);
      const previewTip = {
        knight: { ox: 32, oy: -48 },
        silk_ranger: { ox: 36, oy: -54 },
        astral_mystic: { ox: 34, oy: -44 },
        sunstone_artificer: { ox: 28, oy: -58 },
        jade_brawler: { ox: 38, oy: -46 },
      }[activeHeroCls.id] || { ox: 30, oy: -48 };
      const sx = drawHeroX + previewTip.ox;
      const sy = heroY - bob + previewTip.oy;
      const tx = drawHeroX + 94;
      const ty = heroY - bob - 48;

      ctx.save();
      ctx.globalAlpha = alpha;
      if (activeHeroCls.id === 'silk_ranger') {
        // Star-silk ribbon whip S-curve tinted by equipped weapon tier
        const whipCol = tierCol || '#7bd8ff';
        const wave = Math.sin(p * Math.PI * 2.2) * 22;
        ctx.lineCap = 'round';
        ctx.strokeStyle = '#4c2b1a';
        ctx.lineWidth = 13 * (1 - p * 0.25);
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.bezierCurveTo(sx + 22, sy - wave, sx + 48, sy + wave, tx, ty - 6);
        ctx.stroke();
        ctx.strokeStyle = whipCol;
        ctx.lineWidth = 9 * (1 - p * 0.25);
        ctx.stroke();
        ctx.strokeStyle = coreCol;
        ctx.lineWidth = 3.5;
        ctx.stroke();
        // Silk star-sparkle tip
        ctx.fillStyle = coreCol;
        ctx.beginPath();
        ctx.arc(tx, ty - 6, 6 * (1 - p * 0.35), 0, Math.PI * 2);
        ctx.fill();
      } else if (activeHeroCls.id === 'astral_mystic') {
        // Golden rune circle & luminous star burst tinted by equipped weapon tier
        const runeCol = tierCol || '#ffd94d';
        const rx = heroX + 66;
        const ry = heroY - 50;
        const r = 20 + p * 18;
        ctx.strokeStyle = runeCol;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(rx, ry, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * Math.PI * 2 + p * 2.6;
          const vx = rx + Math.cos(a) * r * 0.85;
          const vy = ry + Math.sin(a) * r * 0.85;
          if (k === 0) ctx.moveTo(vx, vy);
          else ctx.lineTo(vx, vy);
        }
        ctx.closePath();
        ctx.stroke();
        const bx = sx + (rx - sx) * Math.min(1, p * 1.6);
        ctx.fillStyle = coreCol;
        ctx.strokeStyle = runeCol;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(bx, ry, 10 * (1 - p * 0.3), 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (activeHeroCls.id === 'sunstone_artificer') {
        // Radiant gauntlet star-beam tinted by equipped weapon tier
        const beamCol = tierCol || '#ff9c24';
        const reachX = sx + 24 + p * 54;
        ctx.lineCap = 'round';
        ctx.strokeStyle = beamCol;
        ctx.lineWidth = 16 * (1 - p * 0.25);
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(reachX, sy - 2);
        ctx.stroke();
        ctx.strokeStyle = coreCol;
        ctx.lineWidth = 6 * (1 - p * 0.25);
        ctx.stroke();
        ctx.fillStyle = beamCol;
        ctx.beginPath();
        ctx.arc(reachX, sy - 2, 14 * (1 - p * 0.3), 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = coreCol;
        ctx.beginPath();
        ctx.arc(reachX, sy - 2, 6 * (1 - p * 0.3), 0, Math.PI * 2);
        ctx.fill();
      } else if (activeHeroCls.id === 'jade_brawler') {
        // Emerald shockwave ring + crystal slam spikes tinted by equipped weapon tier
        const slamCol = tierCol || '#38d97c';
        const gx = heroX + 58;
        const gy = heroY - 12;
        const r = 18 + p * 30;
        ctx.strokeStyle = slamCol;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.ellipse(gx, gy, r, r * 0.45, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = slamCol;
        ctx.strokeStyle = '#4c2b1a';
        ctx.lineWidth = 2;
        for (let k = 0; k < 5; k++) {
          const a = -Math.PI * 0.85 + (k / 4) * Math.PI * 0.7;
          const px = gx + Math.cos(a) * r * 0.6;
          const py = gy + Math.sin(a) * r * 0.28;
          ctx.beginPath();
          ctx.moveTo(px, py - (18 - p * 5));
          ctx.lineTo(px + 6, py + 4);
          ctx.lineTo(px - 6, py + 4);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      } else {
        // Star Knight classic crescent sword slash
        const slashCol = tierCol || '#fff8c7';
        ctx.translate(heroX + 26, heroY - 46);
        ctx.lineWidth = 14;
        ctx.lineCap = 'round';
        ctx.strokeStyle = slashCol;
        ctx.beginPath();
        ctx.arc(0, 0, 44, -1.15, 1.05);
        ctx.stroke();
        ctx.lineWidth = 5;
        ctx.strokeStyle = coreCol;
        ctx.beginPath();
        ctx.arc(0, 0, 41, -0.95, 0.9);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 6. Equipped Pet + Pet Aura!
    const petKey = (shopVis && shopVis.pet && shopVis.pet.sprite) || 'pet_dragon';
    const petImg = Assets.get(petKey) || Assets.get('pet_dragon');
    const petX = width * 0.72;
    const petBounce =
      shopVis && shopVis.pet && shopVis.pet.motion === 'bounce'
        ? Math.abs(Math.sin(time * 4.2)) * 14
        : 10 + Math.sin(time * 3.1) * 6;
    const petY = height * 0.80 - petBounce;
    const petSize = 72;

    if (petImg) {
      const pAnc = Assets.getAnchor(petKey);
      ctx.save();
      ctx.translate(petX, petY);
      ctx.rotate(Math.sin(time * 2.8) * 0.08);
      ctx.drawImage(petImg, -petSize * pAnc.cx, -petSize * pAnc.footY, petSize, petSize);
      ctx.restore();
    }
    if (shopVis && shopVis.sparky && shopVis.equipped) {
      drawPetAuraOverlay(
        ctx,
        petX,
        petY - petSize * 0.44,
        petSize,
        scale,
        time,
        shopVis.sparky,
        shopVis.equipped.sparky
      );
    }
    if (shopVis && shopVis.petFriendship) {
      drawPetFriendshipOverlay(ctx, petX, petY - petSize * 0.44, petSize, scale, time, shopVis.petFriendship);
    }

    // Celebratory sparkle ring & pet cheer bubble when equipping an item in the Shop!
    if (equipBurst && equipBurst.timer > 0) {
      const bu = Math.max(0, Math.min(1, 1 - equipBurst.timer / 0.55));
      const bx = equipBurst.target === 'pet' ? petX : heroX;
      const by = equipBurst.target === 'pet' ? petY - 32 : heroY - 46;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - bu);
      ctx.strokeStyle = equipBurst.color || '#ffe866';
      ctx.lineWidth = 4 * (1 - bu * 0.5);
      ctx.beginPath();
      ctx.arc(bx, by, 18 + bu * 46, 0, Math.PI * 2);
      ctx.stroke();
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2 + bu * 0.8;
        const r = 14 + bu * 42;
        const px = bx + Math.cos(a) * r;
        const py = by + Math.sin(a) * r;
        ctx.fillStyle = k % 2 === 0 ? '#ffffff' : equipBurst.color || '#ffe866';
        ctx.beginPath();
        ctx.arc(px, py, 3.5 * (1 - bu * 0.4), 0, Math.PI * 2);
        ctx.fill();
      }
      if (equipBurst.cheer) {
        ctx.globalAlpha = Math.min(1, equipBurst.timer * 3);
        ctx.font = '900 12px "Fredoka", sans-serif';
        const tw = ctx.measureText(equipBurst.cheer).width + 14;
        ctx.fillStyle = '#fff9df';
        ctx.strokeStyle = '#5c2b0c';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(bx - tw * 0.5, by - 50 - bu * 10, tw, 22, 10);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#532208';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(equipBurst.cheer, bx, by - 39 - bu * 10);
      }
      ctx.restore();
    }

    // Twinkling ambient sparkles in preview
    const spkCol =
      (shopVis && shopVis.cape && shopVis.cape.sparkle) ||
      (shopVis && shopVis.sword && shopVis.sword.sparkle) ||
      '#ffe866';
    ctx.fillStyle = spkCol;
    for (let i = 0; i < 6; i++) {
      const px = ((i * 57 + time * 26) % (width - 24)) + 12;
      const py = 20 + ((i * 31) % (height - 46)) + Math.sin(time * 3 + i) * 6;
      const r = 2.5 + Math.sin(time * 5 + i) * 1.3;
      ctx.globalAlpha = 0.72;
      ctx.beginPath();
      ctx.arc(px, py, Math.max(1, r), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawWalkingHeroSprite(ctx, nx, ny, baseSizePx, walkPhase, opts = {}) {
    const img = Assets.get('hero_swordsman');
    if (!img) return null;
    const anchor = Assets.getAnchor('hero_swordsman');
    const scale = World.getScale();
    const pos = World.worldToScreen(nx, ny);
    const size = baseSizePx * scale;
    const zPx = (opts.zHeight || 0) * World.camera.mapH;

    // Grounded steady shadow directly under Hero's feet
    ctx.save();
    ctx.fillStyle = 'rgba(22, 34, 18, 0.34)';
    ctx.beginPath();
    ctx.ellipse(pos.x, pos.y + 2 * scale, size * 0.34, size * 0.13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    const iw = img.naturalWidth || 512;
    const ih = img.naturalHeight || 512;
    const drawX = -size * anchor.cx;
    const drawY = -size * anchor.footY;

    const swing = Math.sin(walkPhase);
    const liftL = Math.max(0, Math.cos(walkPhase)) * 2.8 * scale;
    const liftR = Math.max(0, -Math.cos(walkPhase)) * 2.8 * scale;
    // Gentle realistic 2px human head/hip rise as weight passes over planted leg
    const bodyBob = Math.abs(swing) * 2.2 * scale;
    const bodySway = swing * 0.032;

    const drawPart = (srcX, srcY, srcW, srcH, pivotX, pivotY, legAngle, offX, offY) => {
      ctx.save();
      ctx.translate(pos.x, pos.y - zPx);
      if (opts.rotation) ctx.rotate(opts.rotation);
      const sx = (opts.facing === -1 ? -1 : 1) * (opts.scaleX || 1);
      const sy = opts.scaleY || 1;
      ctx.scale(sx, sy);

      const px = drawX + pivotX * size;
      const py = drawY + pivotY * size;
      ctx.translate(px + offX, py + offY);
      if (legAngle) ctx.rotate(legAngle);
      ctx.drawImage(
        img,
        srcX * iw,
        srcY * ih,
        srcW * iw,
        srcH * ih,
        (srcX - pivotX) * size,
        (srcY - pivotY) * size,
        srcW * size,
        srcH * size
      );
      ctx.restore();
    };

    // 1. Back / Left Leg striding from hip (cleanly isolated in x: 0.21..0.47, y: 0.72..0.95)
    drawPart(0.21, 0.72, 0.26, 0.23, 0.37, 0.74, swing * 0.28, swing * 3.8 * scale, -liftL);
    // 2. Front / Right Leg striding in exact opposite phase (x: 0.47..0.70, y: 0.72..0.95)
    drawPart(0.47, 0.72, 0.23, 0.23, 0.56, 0.74, -swing * 0.28, -swing * 3.8 * scale, -liftR);
    // 3. Upper Body & Tunic overlapping hips seamlessly (y: 0..0.76) with subtle human sway
    drawPart(0, 0, 1.0, 0.76, 0.50, 0.72, bodySway, 0, -bodyBob);

    if (opts.hitFlash > 0) {
      const flash = Assets.getWhiteFlash('hero_swordsman');
      if (flash) {
        ctx.save();
        ctx.translate(pos.x, pos.y - zPx - bodyBob);
        const sx = (opts.facing === -1 ? -1 : 1) * (opts.scaleX || 1);
        ctx.scale(sx, opts.scaleY || 1);
        ctx.globalAlpha = Math.min(0.85, opts.hitFlash * 5.2);
        ctx.drawImage(flash, drawX, drawY, size, size);
        ctx.restore();
      }
    }

    return { pos, size, zPx: zPx + bodyBob, scale };
  }

  function getCanvasLabelBounds() {
    const w = (World.camera && World.camera.canvasW) || 1280;
    const h = (World.camera && World.camera.canvasH) || 720;
    const compact = h < 500 || w < 860;
    let safeTop = compact ? 108 : 148;
    if (typeof document !== 'undefined') {
      const plaque = document.getElementById('missionPlaque');
      if (plaque && !plaque.classList.contains('hidden')) {
        const pr = plaque.getBoundingClientRect();
        if (pr && pr.bottom > 0) safeTop = Math.max(safeTop, Math.round(pr.bottom + 8));
      }
      const toast = document.getElementById('toastBanner');
      if (toast && !toast.classList.contains('hidden')) {
        const tr = toast.getBoundingClientRect();
        if (tr && tr.bottom > 0 && tr.bottom < h * 0.45) {
          safeTop = Math.max(safeTop, Math.round(tr.bottom + 8));
        }
      }
    }
    return {
      w,
      h,
      compact,
      safeLeft: 18,
      safeRight: w - 22,
      safeTop,
      safeBottom: h - (compact ? 58 : 70),
    };
  }

  function resolveLabelRect(cx, cy, boxW, boxH, placedRects, bounds, preferDown) {
    const minX = bounds.safeLeft + boxW * 0.5;
    const maxX = Math.max(minX, bounds.safeRight - boxW * 0.5);
    const x = Math.max(minX, Math.min(maxX, cx));
    const minY = bounds.safeTop + boxH * 0.5;
    const maxY = Math.max(minY, bounds.safeBottom - boxH * 0.5);
    let y = Math.max(minY, Math.min(maxY, cy));

    const overlaps = (testY) => {
      const l = x - boxW * 0.5 - 3;
      const r = x + boxW * 0.5 + 3;
      const t = testY - boxH * 0.5 - 3;
      const b = testY + boxH * 0.5 + 3;
      for (let i = 0; i < placedRects.length; i++) {
        const o = placedRects[i];
        if (l < o.r && r > o.l && t < o.b && b > o.t) return true;
      }
      return false;
    };

    if (overlaps(y)) {
      const step = boxH + 6;
      const dir1 = preferDown ? 1 : -1;
      const dir2 = -dir1;
      let found = false;
      for (let k = 1; k <= 8; k++) {
        const y1 = y + dir1 * k * step;
        if (y1 >= minY && y1 <= maxY && !overlaps(y1)) {
          y = y1;
          found = true;
          break;
        }
        const y2 = y + dir2 * k * step;
        if (y2 >= minY && y2 <= maxY && !overlaps(y2)) {
          y = y2;
          found = true;
          break;
        }
      }
      if (!found) {
        // Try shifting left/right into an open lane before falling back to clamping.
        const shiftX = Math.max(60, boxW * 0.56);
        const candidates = [
          Math.max(minX, Math.min(maxX, x - shiftX)),
          Math.max(minX, Math.min(maxX, x + shiftX)),
        ];
        for (let c = 0; c < candidates.length && !found; c++) {
          const tx = candidates[c];
          const l = tx - boxW * 0.5 - 3;
          const r = tx + boxW * 0.5 + 3;
          const t = y - boxH * 0.5 - 3;
          const b = y + boxH * 0.5 + 3;
          let hit = false;
          for (let i = 0; i < placedRects.length; i++) {
            const o = placedRects[i];
            if (l < o.r && r > o.l && t < o.b && b > o.t) {
              hit = true;
              break;
            }
          }
          if (!hit) {
            const rect = { l: tx - boxW * 0.5, r: tx + boxW * 0.5, t: y - boxH * 0.5, b: y + boxH * 0.5 };
            placedRects.push(rect);
            return { x: tx, y, rect };
          }
        }
        y = Math.max(minY, Math.min(maxY, y));
      }
    }

    const rect = {
      l: x - boxW * 0.5,
      r: x + boxW * 0.5,
      t: y - boxH * 0.5,
      b: y + boxH * 0.5,
    };
    placedRects.push(rect);
    return { x, y, rect };
  }

  function drawClampedPillLabel(ctx, text, rawX, rawY, opts, placedRects, bounds) {
    const o = opts || {};
    ctx.save();
    let fontSize = o.fontSize || 12;
    const maxTextW = Math.max(120, (bounds.safeRight - bounds.safeLeft) * (o.maxWidthFrac || 0.72));
    ctx.font = `900 ${fontSize}px "Fredoka", "Trebuchet MS", sans-serif`;
    let tw = ctx.measureText(text).width;
    if (tw > maxTextW) {
      fontSize = Math.max(10, Math.floor(fontSize * (maxTextW / tw)));
      ctx.font = `900 ${fontSize}px "Fredoka", "Trebuchet MS", sans-serif`;
      tw = ctx.measureText(text).width;
    }
    const padX = o.padX != null ? o.padX : 8;
    const boxW = tw + padX * 2 + 10;
    const boxH = fontSize + (o.padY != null ? o.padY * 2 : 8);
    const pos = resolveLabelRect(rawX, rawY, boxW, boxH, placedRects, bounds, !!o.preferDown);

    if (o.alpha != null) ctx.globalAlpha = o.alpha;
    if (o.bg) {
      ctx.fillStyle = o.bg;
      ctx.strokeStyle = o.border || o.stroke || '#4c2711';
      ctx.lineWidth = o.borderWidth || 2;
      ctx.beginPath();
      ctx.roundRect(pos.x - boxW * 0.5, pos.y - boxH * 0.5, boxW, boxH, o.radius != null ? o.radius : 999);
      ctx.fill();
      ctx.stroke();
    }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (o.strokeWidth !== 0) {
      ctx.lineWidth = o.strokeWidth || 3.2;
      ctx.strokeStyle = o.stroke || '#3b1907';
      ctx.strokeText(text, pos.x, pos.y + 0.5);
    }
    ctx.fillStyle = o.fill || '#ffffff';
    ctx.fillText(text, pos.x, pos.y + 0.5);
    ctx.restore();
    return pos;
  }

  function drawAll(ctx, state) {
    const scale = World.getScale();
    const labelBounds = getCanvasLabelBounds();
    const placedLabels = [];
    // Reserve the top-right minimap area ONLY when the minimap frame is visible on screen
    const mmEl = typeof document !== 'undefined' ? document.getElementById('minimapBtn') : null;
    const mmVisible = !mmEl || (mmEl.offsetWidth > 0 && mmEl.offsetHeight > 0);
    if (mmVisible) {
      placedLabels.push({
        l: labelBounds.w - (labelBounds.compact ? 182 : 244),
        r: labelBounds.w,
        t: 0,
        b: labelBounds.compact ? 132 : 178,
      });
    }
    // Reserve bottom-right action/HIT cluster so reward popups never clip or overlap buttons.
    placedLabels.push({
      l: labelBounds.w - (labelBounds.compact ? 186 : 230),
      r: labelBounds.w,
      t: labelBounds.h - (labelBounds.compact ? 116 : 148),
      b: labelBounds.h,
    });
    // Reserve visible mission signpost rects so Meet/Star Buddy/ROAR/coin labels never overlap them.
    if (World.getLastSignpostRects) {
      const signRects = World.getLastSignpostRects();
      for (let s = 0; s < signRects.length; s++) placedLabels.push(signRects[s]);
    }
    // Reserve the SLIDE BACK / HOP BACK pad label rect when visible on screen.
    if (World.LANDMARKS && World.LANDMARKS.islandReturnPad) {
      const rp = World.LANDMARKS.islandReturnPad;
      const rpos = World.worldToScreen(rp.x, rp.y);
      if (rpos.x >= -24 && rpos.x <= labelBounds.w + 24 && rpos.y >= 12 && rpos.y <= labelBounds.h + 12) {
        const rpY = rpos.y + 24 * scale;
        placedLabels.push({
          l: rpos.x - 56 * scale,
          r: rpos.x + 56 * scale,
          t: rpY - 12 * scale,
          b: rpY + 12 * scale,
        });
      }
    }
    const isEntityOnScreen = (pos) =>
      pos && pos.x >= -24 && pos.x <= labelBounds.w + 24 && pos.y >= 24 && pos.y <= labelBounds.h + 24;
    drawDangerLanes(ctx, state);
    drawDustPuffs(ctx, state);
    drawAfterimages(ctx, state);

    const renderList = [];

    const npcKey = (state.biome && state.biome.assets && state.biome.assets.npcKey) || 'npc_owl';
    const npcName = (state.biome && state.biome.assets && state.biome.assets.npcName) || '📖 Owl Sage';

    // Permanent Biome Sage NPC
    renderList.push({
      y: state.owlNpc.y,
      draw: () => {
        const bob = Math.sin(state.owlNpc.bobPhase) * 0.004;
        const info = drawAnimatedSprite(ctx, npcKey, state.owlNpc.x, state.owlNpc.y, 72, {
          facing: 1,
          zHeight: Math.max(0, bob),
          scaleX: 1 - bob * 4,
          scaleY: 1 + bob * 4,
        });
        if (info && isEntityOnScreen(info.pos)) {
          const heroNearNpc = dist(state.hero.x, state.hero.y, state.owlNpc.x, state.owlNpc.y) < 0.16;
          const lbl = heroNearNpc ? `${npcName} · Tap!` : npcName;
          drawClampedPillLabel(
            ctx,
            lbl,
            info.pos.x,
            info.pos.y - info.size * 0.98,
            {
              fontSize: Math.max(10, Math.round(12 * scale)),
              fill: heroNearNpc ? '#9effb0' : '#ffe97d',
              stroke: '#4c2711',
              bg: 'rgba(54, 24, 9, 0.72)',
              border: '#ffe08a',
              borderWidth: 1.8,
              strokeWidth: 2.6,
            },
            placedLabels,
            labelBounds
          );
        }
      },
    });

    // Swooping Owl Gatekeeper
    if (state.owlSwoop) {
      renderList.push({
        y: state.owlSwoop.y + 0.02,
        draw: () => {
          const swoop = state.owlSwoop;
          const flap = Math.abs(Math.sin(state.time * 9)) * 0.011;
          const info = drawAnimatedSprite(ctx, npcKey, swoop.x, swoop.y, 74, {
            facing: state.hero.x < swoop.x ? -1 : 1,
            zHeight: 0.015 + flap,
            rotation: Math.sin(state.time * 8) * 0.09,
          });
          if (info) {
            drawClampedPillLabel(
              ctx,
              '🦉 Try another Signpost!',
              info.pos.x,
              info.pos.y - info.size * 1.06,
              {
                fontSize: Math.max(11, Math.round(12.5 * scale)),
                fill: '#fff59d',
                stroke: '#3f1c07',
                bg: 'rgba(62, 27, 8, 0.82)',
                border: '#ffe078',
                borderWidth: 2,
                strokeWidth: 2.6,
              },
              placedLabels,
              labelBounds
            );
          }
        },
      });
    }

    // Island Bonus Chest
    renderList.push({
      y: state.chest.y,
      draw: () => {
        const ch = state.chest;
        const pulse = ch.opened ? 0 : Math.sin(ch.pulsePhase) * 0.035;
        const chestKey = ch.opened && Assets.get('prop_chest_open') ? 'prop_chest_open' : 'prop_chest';
        const info = drawAnimatedSprite(ctx, chestKey, ch.x, ch.y, ch.opened ? 62 : 56, {
          facing: 1,
          scaleX: 1 + pulse,
          scaleY: 1 - pulse * 0.8,
          alpha: ch.opened && chestKey === 'prop_chest' ? 0.48 : 1.0,
        });
        if (info && isEntityOnScreen(info.pos)) {
          const txt = ch.opened ? '✨ Chest Opened!' : '🔒 Bonus Chest!';
          drawClampedPillLabel(
            ctx,
            txt,
            info.pos.x,
            info.pos.y - info.size * 0.96,
            {
              fontSize: Math.max(10, Math.round(11.5 * scale)),
              fill: ch.opened ? '#d7f3ff' : '#ffe86b',
              stroke: '#4c2711',
              bg: 'rgba(54, 24, 9, 0.76)',
              border: ch.opened ? '#8ce8ff' : '#ffd857',
              borderWidth: 1.8,
              strokeWidth: 2.5,
            },
            placedLabels,
            labelBounds
          );
        }
      },
    });

    state.crates.forEach((c) => {
      if (c.alive) renderList.push({ y: c.y, draw: () => drawCrate(ctx, c) });
    });

    (state.biomeToys || []).forEach((toy) => {
      renderList.push({
        y: toy.y,
        draw: () => {
          if (World.drawBiomeToy) World.drawBiomeToy(ctx, toy, state.time);
        },
      });
    });

    state.loots.forEach((l) => {
      renderList.push({ y: l.y, draw: () => drawLoot(ctx, l, state) });
    });

    // Monsters & Boss
    state.monsters.forEach((m) => {
      if (!m.alive) return;
      renderList.push({
        y: m.y,
        draw: () => {
          // Golden "Wanted" Critter shimmering aura underneath!
          if (m.isGoldenWanted) {
            const p = World.worldToScreen(m.x, m.y);
            const gp = 0.5 + 0.5 * Math.sin(state.time * 6 + m.id);
            ctx.save();
            ctx.fillStyle = `rgba(255, 224, 72, ${(0.22 + gp * 0.12).toFixed(2)})`;
            ctx.beginPath();
            ctx.ellipse(p.x, p.y - 14 * scale, (36 + gp * 5) * scale, (26 + gp * 4) * scale, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = `rgba(255, 214, 48, ${(0.78 + gp * 0.22).toFixed(2)})`;
            ctx.lineWidth = 3.2 * scale;
            ctx.beginPath();
            ctx.ellipse(p.x, p.y + 2 * scale, (33 + gp * 5) * scale, (17 + gp * 2.5) * scale, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }

          // Charged target ring underneath monster!
          if (m.charged) {
            const p = World.worldToScreen(m.x, m.y);
            const isFin = m.hitsTotal - m.hitsDone === 1;
            const pulse = 0.5 + 0.5 * Math.sin(state.time * (isFin ? 10 : 5));
            ctx.save();
            ctx.strokeStyle = isFin
              ? `hsl(${Math.floor((state.time * 260) % 360)}, 95%, 65%)`
              : `rgba(255, 232, 92, ${(0.65 + pulse * 0.35).toFixed(2)})`;
            ctx.lineWidth = (isFin ? 4.5 : 3.2) * scale;
            ctx.beginPath();
            ctx.ellipse(p.x, p.y + 2 * scale, (36 + pulse * 6) * scale, (19 + pulse * 3) * scale, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }

          let sx = 1, sy = 1, rot = 0;
          if (m.behavior === 'hop') {
            const hop = Math.abs(Math.sin(m.animPhase));
            sx = 1 + (0.5 - hop) * 0.14;
            sy = 1 + (hop - 0.5) * 0.16;
          } else if (m.behavior === 'wobble') {
            rot = Math.sin(m.animPhase) * 0.13;
          } else if (m.behavior === 'charge') {
            const stomp = Math.sin(m.animPhase);
            sx = 1 + stomp * 0.05;
            sy = 1 - stomp * 0.05;
            if (m.chargeState === 'telegraph') rot = Math.sin(state.time * 32) * 0.06;
          }
          if (m.turnSquish > 0) {
            sx *= 1 - m.turnSquish * 0.2;
            sy *= 1 + m.turnSquish * 0.08;
          }
          if (m.stunTimer > 0) rot = Math.sin(state.time * 14) * 0.13;

          const info = drawAnimatedSprite(ctx, m.sprite, m.x, m.y, m.size, {
            facing: m.facing,
            zHeight: m.zHeight,
            scaleX: sx,
            scaleY: sy,
            rotation: rot,
            hitFlash: m.hitFlash,
          });
          if (!info) return;

          if (m.isGoldenWanted && !m.isBoss) {
            drawClampedPillLabel(
              ctx,
              '⭐ WANTED · 2×🪙',
              info.pos.x,
              info.pos.y - info.size * (m.charged ? 1.24 : 1.12) - info.zPx,
              {
                fontSize: Math.max(9.5, Math.round(11 * scale)),
                fill: '#4c2205',
                strokeWidth: 0,
                bg: '#ffe14d',
                border: '#5c2b0c',
                borderWidth: 2 * scale,
                padX: 7,
                padY: 3,
              },
              placedLabels,
              labelBounds
            );
          }

          if (m.isBoss) {
            ctx.save();
            const crownY = info.pos.y - info.size * 0.84 - info.zPx + Math.sin(state.time * 3) * 3 * scale;
            ctx.font = `${Math.round(30 * scale)}px sans-serif`;
            ctx.textAlign = 'center';
            ctx.fillText('👑', info.pos.x, crownY);
            if (m.shieldActive) {
              const sPulse = 0.5 + 0.5 * Math.sin(state.time * 4);
              ctx.strokeStyle = `rgba(92, 232, 255, ${(0.65 + sPulse * 0.35).toFixed(2)})`;
              ctx.fillStyle = `rgba(92, 224, 255, ${(0.14 + sPulse * 0.08).toFixed(2)})`;
              ctx.lineWidth = 4 * scale;
              ctx.beginPath();
              ctx.arc(info.pos.x, info.pos.y - info.size * 0.4, info.size * 0.54, 0, Math.PI * 2);
              ctx.fill();
              ctx.stroke();
            } else if (m.bossPhase === 2) {
              // Phase 2 Golden Crown Aura
              const pPulse = 0.5 + 0.5 * Math.sin(state.time * 6);
              ctx.strokeStyle = `rgba(255, 214, 72, ${(0.55 + pPulse * 0.4).toFixed(2)})`;
              ctx.fillStyle = `rgba(255, 174, 52, ${(0.1 + pPulse * 0.08).toFixed(2)})`;
              ctx.lineWidth = 3.5 * scale;
              ctx.beginPath();
              ctx.arc(info.pos.x, info.pos.y - info.size * 0.4, info.size * (0.52 + pPulse * 0.04), 0, Math.PI * 2);
              ctx.fill();
              ctx.stroke();
            }

            // Playful Boss Comic Taunt Speech Bubble
            if (m.taunt && m.taunt.timer > 0) {
              const bx = info.pos.x;
              const by = crownY - (m.charged ? 58 : 34) * scale;
              ctx.font = `900 ${Math.max(10, Math.round(11.5 * scale))}px "Fredoka", sans-serif`;
              const tw = ctx.measureText(m.taunt.text).width + 18 * scale;
              const th = 22 * scale;
              ctx.fillStyle = '#fff9df';
              ctx.strokeStyle = '#5c2b0c';
              ctx.lineWidth = 2.4 * scale;
              ctx.beginPath();
              ctx.roundRect(bx - tw * 0.5, by - th * 0.5, tw, th, 10 * scale);
              ctx.fill();
              ctx.stroke();
              ctx.fillStyle = '#532208';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText(m.taunt.text, bx, by);
            }
            ctx.restore();
          }

          if (m.emote) {
            ctx.save();
            const ex = info.pos.x + info.size * 0.44;
            const ey = info.pos.y - info.size * 0.62 - info.zPx;
            ctx.fillStyle = '#ffffff';
            ctx.strokeStyle = '#3f1e09';
            ctx.lineWidth = 2.5 * scale;
            ctx.beginPath();
            ctx.arc(ex, ey, 11 * scale, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = m.emote.color || '#ff3b3b';
            ctx.font = `900 ${Math.round(12 * scale)}px "Fredoka", sans-serif`;
            ctx.textAlign = 'center';
            ctx.fillText(m.emote.text, ex, ey + 4 * scale);
            ctx.restore();
          }

          // Charged Monster: Unified Hit Pips + Counter right above monster!
          if (m.charged) {
            ctx.save();
            const topY = info.pos.y - info.size * 0.96 - info.zPx;
            const isFin = m.hitsTotal - m.hitsDone === 1;

            // Always show Hit X of Y (e.g. Hit 0 of 3, Hit 1 of 3, Hit 2 of 3 · FINISH!)
            const pillText = isFin
              ? m.hitsTotal > 1
                ? `✨ Hit ${m.hitsDone} of ${m.hitsTotal} · FINISH! → ${m.targetValue}`
                : `✨ FINISH! → ${m.targetValue}`
              : `⚔️ Hit ${m.hitsDone} of ${m.hitsTotal} → ${m.targetValue}`;
            drawClampedPillLabel(
              ctx,
              pillText,
              info.pos.x,
              topY - 22 * scale,
              {
                fontSize: Math.max(11, Math.round(12.5 * scale)),
                fill: isFin ? '#3f1904' : '#fff8d4',
                strokeWidth: 0,
                bg: isFin ? '#ffae19' : '#4a230a',
                border: isFin ? '#fff7b2' : '#ffe078',
                borderWidth: 2.2 * scale,
                padX: 10,
                padY: 5,
              },
              placedLabels,
              labelBounds
            );

            // Hit pips row
            const pipCount = Math.min(10, m.hitsTotal);
            const spacing = 11 * scale;
            const startX = info.pos.x - ((pipCount - 1) * spacing) * 0.5;
            for (let p = 0; p < pipCount; p++) {
              const px = startX + p * spacing;
              const py = topY - 4 * scale;
              const isDone = p < m.hitsDone;
              const isLast = p === pipCount - 1;
              ctx.fillStyle = isDone ? '#4de36b' : isLast ? '#ffcb2e' : '#ffffff';
              ctx.strokeStyle = '#3f1d09';
              ctx.lineWidth = 1.8 * scale;
              ctx.beginPath();
              ctx.arc(px, py, (isLast ? 4.8 : 3.8) * scale, 0, Math.PI * 2);
              ctx.fill();
              ctx.stroke();
            }
            ctx.restore();
          } else if (
            !(state.monsters || []).some((x) => x.alive && x.charged) &&
            m === (state.monsters || []).filter((x) => x.alive && !x.charged)
              .sort((a, b) => Math.hypot(a.x - state.hero.x, a.y - state.hero.y) -
                Math.hypot(b.x - state.hero.x, b.y - state.hero.y))[0]
          ) {
            // Only the nearest uncharged critter shows the prompt; while auto-battle hold
            // is active, show "⚔️ Tap FIGHT!" so the player always knows they can engage immediately.
            const heldNow = isEncounterHeld(state);
            const topY = info.pos.y - info.size * 0.94 - info.zPx + Math.sin(state.time * 3 + m.id) * 2.5 * scale;
            drawClampedPillLabel(
              ctx,
              heldNow ? '⚔️ Tap FIGHT!' : '❓ Meet to Battle!',
              info.pos.x,
              topY,
              {
                fontSize: Math.max(10.5, Math.round(12 * scale)),
                fill: heldNow ? '#fff7cc' : '#ffe97a',
                stroke: '#3f1c07',
                bg: heldNow ? 'rgba(182, 54, 18, 0.88)' : 'rgba(54, 24, 9, 0.72)',
                border: heldNow ? '#ffe066' : '#ffd86b',
                borderWidth: 1.8,
                strokeWidth: 2.5,
              },
              placedLabels,
              labelBounds
            );
          }
        },
      });
    });

    // Hero Swordsman
    renderList.push({
      y: state.hero.y,
      draw: () => {
        const h = state.hero;
        const moving = Math.hypot(h.vx, h.vy) > 0.08;

        let sx = 1, sy = 1, rot = 0;
        if (h.bounceArc) {
          sx = 0.88;
          sy = 1.15;
          rot = h.facing * 0.12;
        } else if (moving) {
          // Grounded, natural human walk posture (subtle 2% stride rhythm, no rubbery hopping!)
          const stepPulse = Math.abs(Math.cos(h.walkPhase));
          sx = 1 + stepPulse * 0.015;
          sy = 1 - stepPulse * 0.022;
          rot = h.facing * 0.028;
        } else {
          const breathe = Math.sin(state.time * 3.0) * 0.024;
          sx = 1 - breathe;
          sy = 1 + breathe;
        }

        if (h.turnSquish > 0) {
          sx *= 1 - h.turnSquish * 0.18;
          sy *= 1 + h.turnSquish * 0.08;
        }
        if (h.landSquash > 0) {
          sx *= 1 + h.landSquash * 0.18;
          sy *= 1 - h.landSquash * 0.14;
        }
        if (h.spinTimer > 0) {
          rot += (h.spinTimer / 0.52) * Math.PI * 4 * h.facing;
          sx *= 1.1;
          sy *= 0.94;
        } else if (h.attackWindup > 0) {
          rot -= h.facing * 0.12;
        } else if (h.attackPoseTimer > 0) {
          const atkU = Math.max(0, Math.min(1, h.attackPoseTimer / 0.35));
          rot += h.facing * 0.08 * Math.sin(atkU * Math.PI);
          sx *= 1.04;
        } else if (h.attackLunge > 0) {
          rot += h.facing * 0.14;
          sx *= 1.07;
        }

        const usingAtkPose = h.attackPoseTimer > 0 && h.spinTimer <= 0;
        const lungePxWorld = (7 * scale) / Math.max(400, World.camera.mapW || 1600);
        const lungeFactor = usingAtkPose
          ? Math.sin(Math.min(1, Math.max(0, h.attackPoseTimer / 0.35)) * Math.PI)
          : h.attackLunge > 0
          ? Math.min(1, h.attackLunge / 0.35)
          : 0;
        const lungeX = lungeFactor > 0 ? h.facing * lungePxWorld * lungeFactor : 0;
        const shopVis =
          typeof window !== 'undefined' && window.StarlightShop
            ? window.StarlightShop.getEquippedVisuals()
            : null;
        const hasCustomCape = !!(
          shopVis &&
          shopVis.cape &&
          (shopVis.cape.color || shopVis.cape.rainbow)
        );
        const hasCustomSword = !!(
          shopVis &&
          shopVis.equipped &&
          shopVis.equipped.sword &&
          shopVis.equipped.sword !== 'default' &&
          shopVis.sword
        );

        // Split-Layer Z-Sorting: Both Wings & Flowing Cape cleanly BEHIND Hero (never obstructs Hero!)
        const activeHeroCls = getActiveHeroClass();
        const worldSpread = getHeroCosmeticSpread(activeHeroCls.id, false);
        const heroPos = World.worldToScreen(h.x + lungeX, h.y);
        const heroZPx = (h.zHeight || 0) * World.camera.mapH;
        const heroDrawSize = 78 * scale;
        if (shopVis && shopVis.wing && shopVis.wing.style !== 'none') {
          drawWingLayer(
            ctx,
            heroPos.x,
            heroPos.y - heroZPx,
            heroDrawSize,
            scale,
            h.facing,
            rot,
            state.time,
            moving || h.dashTimer > 0,
            shopVis.wing,
            'back',
            worldSpread
          );
          drawWingLayer(
            ctx,
            heroPos.x,
            heroPos.y - heroZPx,
            heroDrawSize,
            scale,
            h.facing,
            rot,
            state.time,
            moving || h.dashTimer > 0,
            shopVis.wing,
            'front',
            worldSpread
          );
        }
        if (hasCustomCape) {
          drawCapeVisual(ctx, heroPos.x, heroPos.y - heroZPx, scale, h.facing, state.time, moving, shopVis.cape, worldSpread);
        }

        const heroSpriteKey = usingAtkPose ? getActiveHeroAttackSpriteKey() : getActiveHeroSpriteKey();
        const sporeHopZ = h.sporeHopTimer > 0 ? Math.sin((h.sporeHopTimer / 0.42) * Math.PI) * 0.055 : 0;
        const isArticulatedWalk =
          !usingAtkPose && heroSpriteKey === 'hero_swordsman' && moving && !h.bounceArc && h.spinTimer <= 0 && h.attackLunge <= 0;
        const smoothWalkBob =
          !usingAtkPose && !isArticulatedWalk && moving && !h.bounceArc && h.spinTimer <= 0
            ? Math.abs(Math.sin(h.walkPhase)) * 0.0085
            : 0;
        const smoothWalkRot =
          !usingAtkPose && !isArticulatedWalk && moving && !h.bounceArc && h.spinTimer <= 0 && h.attackLunge <= 0
            ? Math.sin(h.walkPhase) * 0.065
            : 0;
        const drawZ = (h.zHeight || 0) + sporeHopZ + smoothWalkBob;
        const drawRot = rot + smoothWalkRot;

        const info = isArticulatedWalk
          ? drawWalkingHeroSprite(ctx, h.x + lungeX, h.y, 78, h.walkPhase, {
              facing: h.facing,
              zHeight: drawZ,
              rotation: rot,
              scaleX: sx,
              scaleY: sy,
              hitFlash: h.hitFlash,
            })
          : drawAnimatedSprite(ctx, heroSpriteKey, h.x + lungeX, h.y, 78, {
              facing: h.facing,
              zHeight: drawZ,
              rotation: drawRot,
              scaleX: sx,
              scaleY: sy,
              hitFlash: h.hitFlash,
            });

        // Subtle Cape Shoulder Clasp
        if (info && hasCustomCape) {
          drawCapeFrontClasp(ctx, info.pos.x, info.pos.y - info.zPx, info.size, scale, h.facing, drawRot, shopVis.cape);
        }

        // Draw Equipped Battle Gear (hide idle shield/sword overlays during _atk frames so nothing double-stacks!)
        if (info && shopVis && shopVis.armour) {
          drawHeroArmourOverlay(ctx, info.pos.x, info.pos.y - info.zPx, info.size, scale, h.facing, drawRot, state.time, shopVis.armour);
        }
        if (info && !isArticulatedWalk && shopVis && shopVis.boots) {
          drawHeroBootsOverlay(ctx, info.pos.x, info.pos.y - info.zPx, info.size, scale, h.facing, drawRot, state.time, shopVis.boots);
        }
        if (info && !usingAtkPose && shopVis && shopVis.shield) {
          drawHeroShieldOverlay(ctx, info.pos.x, info.pos.y - info.zPx, info.size, scale, h.facing, drawRot, state.time, shopVis.shield, worldSpread);
        }

        // Draw Full Custom Elemental Sword Blade Overlay for Star Knight ONLY (hidden during _atk pose!)
        if (info && !usingAtkPose && activeHeroCls.id === 'knight' && hasCustomSword) {
          drawSwordOverlay(
            ctx,
            info.pos.x,
            info.pos.y - info.zPx,
            info.size,
            scale,
            h.facing,
            drawRot,
            state.time,
            shopVis.sword
          );
        }

        // Draw Equipped Hero Hat / Crown right on Hero's Head!
        if (info && shopVis && shopVis.hat && shopVis.hat.style && shopVis.hat.style !== 'none') {
          drawHeroHatOverlay(
            ctx,
            info.pos.x,
            info.pos.y - info.zPx,
            info.size,
            scale,
            h.facing,
            drawRot,
            state.time,
            shopVis.hat
          );
        }

        // Draw Floating Lucky Charm Medallion beside Hero's upper shoulder (opposite Sparky!)
        const liveCardInfo = h.cardInfo || getEquippedCardInfo();
        if (info && liveCardInfo) {
          const petSide = state.pet && state.pet.x >= h.x ? -1 : 1;
          drawLuckyCharmMedallion(
            ctx,
            info.pos.x + petSide * info.size * 0.44,
            info.pos.y - info.size * 0.78 - info.zPx,
            scale,
            state.time,
            liveCardInfo
          );
        }

        // Spin whirlwind rings when casting Star Whirlwind
        if (info && h.spinTimer > 0) {
          ctx.save();
          ctx.strokeStyle = '#7cff9b';
          ctx.globalAlpha = Math.min(1, h.spinTimer * 2.2);
          ctx.lineWidth = 4.5 * scale;
          ctx.beginPath();
          ctx.ellipse(info.pos.x, info.pos.y - 18 * scale - info.zPx, 58 * scale, 22 * scale, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.strokeStyle = '#ffe866';
          ctx.lineWidth = 2.8 * scale;
          ctx.beginPath();
          ctx.ellipse(info.pos.x, info.pos.y - 36 * scale - info.zPx, 42 * scale, 16 * scale, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        if (info && h.guardFlash > 0) {
          ctx.save();
          ctx.strokeStyle = `rgba(124, 232, 255, ${Math.min(0.95, h.guardFlash * 2.5).toFixed(2)})`;
          ctx.fillStyle = `rgba(124, 232, 255, ${(h.guardFlash * 0.45).toFixed(2)})`;
          ctx.lineWidth = 3.5 * scale;
          ctx.beginPath();
          ctx.arc(info.pos.x, info.pos.y - info.size * 0.42 - info.zPx, info.size * 0.56, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }

        if (info && h.shieldTimer > 0) {
          ctx.save();
          ctx.strokeStyle = 'rgba(116, 255, 160, 0.85)';
          ctx.fillStyle = 'rgba(116, 255, 160, 0.14)';
          ctx.lineWidth = 3 * scale;
          ctx.beginPath();
          ctx.arc(info.pos.x, info.pos.y - info.size * 0.42 - info.zPx, info.size * 0.52, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }

        // Classic RO Overhead Emote Bubble raised cleanly above hero sprite + equipped hat/horns
        if (info && h.emoteBubble) {
          const hatStyle = shopVis && shopVis.hat && shopVis.hat.style && shopVis.hat.style !== 'none'
            ? shopVis.hat.style
            : null;
          const bubbleLift = hatStyle === 'wizard' ? 1.62 : hatStyle ? 1.52 : 1.40;
          const bubbleY = Math.max(30, info.pos.y - info.size * bubbleLift - info.zPx);
          drawOverheadEmoteBubble(
            ctx,
            info.pos.x,
            bubbleY,
            scale,
            h.emoteBubble,
            state.time
          );
        }
      },
    });

    // Companion Pet (Sparky or any bought Coin Shop pet!) — grows & glows as session stars rise
    renderList.push({
      y: state.pet.y + 0.005,
      draw: () => {
        const p = state.pet;
        const evolution = MathEngine.getPetEvolution();
        const shopVis =
          typeof window !== 'undefined' && window.StarlightShop
            ? window.StarlightShop.getEquippedVisuals()
            : null;
        const petSpec = shopVis && shopVis.pet ? shopVis.pet : null;
        const petSpriteKey = (petSpec && petSpec.sprite) || 'pet_dragon';
        if (petSpriteKey !== 'pet_dragon' && !Assets.get(petSpriteKey) && Assets.loadKeys) {
          Assets.loadKeys([petSpriteKey]);
        }
        const drawKey = Assets.get(petSpriteKey) ? petSpriteKey : 'pet_dragon';
        const petScaleMul = (petSpec && petSpec.scale) || 1.0;

        const petFlipRot = p.happyFlipTimer > 0 ? (p.happyFlipTimer / 0.65) * Math.PI * 2 * p.facing : 0;
        const info = drawAnimatedSprite(ctx, drawKey, p.x, p.y, 56 * evolution.scale * petScaleMul, {
          facing: p.facing,
          zHeight: p.zHeight,
          rotation: Math.sin(p.hoverPhase) * 0.09 + petFlipRot,
          scaleX: 1 - p.turnSquish * 0.2,
          scaleY: 1 + p.turnSquish * 0.08,
          shadowWidth: 0.28,
        });
        const sparkySkin = shopVis && shopVis.sparky ? shopVis.sparky : null;
        const sparkySkinId = shopVis && shopVis.equipped ? shopVis.equipped.sparky : 'default';

        if (info && sparkySkin && sparkySkin.auraColor && sparkySkinId !== 'default') {
          drawPetAuraOverlay(
            ctx,
            info.pos.x,
            info.pos.y - info.size * 0.44 - info.zPx,
            info.size,
            scale,
            state.time,
            sparkySkin,
            sparkySkinId
          );
        }
        if (info && shopVis && shopVis.petFriendship) {
          drawPetFriendshipOverlay(
            ctx,
            info.pos.x,
            info.pos.y - info.size * 0.44 - info.zPx,
            info.size,
            scale,
            state.time,
            shopVis.petFriendship
          );
        }

        if (info && evolution.stage > 0 && !(p.cheer && p.cheer.text)) {
          const cx = info.pos.x;
          const cy = info.pos.y - info.size * 0.42 - info.zPx;
          const pulse = 1 + Math.sin(state.time * 4) * 0.06;
          ctx.save();
          ctx.globalAlpha = 0.35 + evolution.glow * 0.4;
          ctx.strokeStyle = evolution.auraColor;
          ctx.lineWidth = (2 + evolution.stage) * scale;
          ctx.beginPath();
          ctx.arc(cx, cy, info.size * 0.48 * pulse, 0, Math.PI * 2);
          ctx.stroke();
          ctx.globalAlpha = 0.18 + evolution.glow * 0.22;
          ctx.fillStyle = evolution.auraColor;
          ctx.beginPath();
          ctx.arc(cx, cy, info.size * 0.42 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();

          // Hide Sparky's passive nameplate while cheering (ROAR!), in active battle,
          // or when crowded next to monsters, Bonus Chest, SLIDE BACK pad, or Owl Sage.
          const nearMonster = (state.monsters || []).some(
            (m) => m.alive && dist(p.x, p.y, m.x, m.y) < 0.14
          );
          const nearChestOrOwl =
            (state.chest && dist(p.x, p.y, state.chest.x, state.chest.y) < 0.085) ||
            (World.LANDMARKS && World.LANDMARKS.islandReturnPad && dist(p.x, p.y, World.LANDMARKS.islandReturnPad.x, World.LANDMARKS.islandReturnPad.y) < 0.075) ||
            (state.owlNpc && dist(p.x, p.y, state.owlNpc.x, state.owlNpc.y) < 0.09);
          if (!nearChestOrOwl && !nearMonster && !p.cheer && !getChargedMonster(state)) {
            const petShort = (petSpec && petSpec.shortName) || 'Sparky';
            const label = `${evolution.icon} ${evolution.title.replace('Sparky', petShort)}`;
            drawClampedPillLabel(
              ctx,
              label,
              cx,
              info.pos.y - info.size * 0.98 - info.zPx,
              {
                fontSize: Math.max(9.5, Math.round(11 * scale)),
                fill: '#fff3a6',
                stroke: '#4c2711',
                bg: 'rgba(54, 24, 9, 0.68)',
                border: '#ffd878',
                borderWidth: 1.6,
                strokeWidth: 2.2,
              },
              placedLabels,
              labelBounds
            );
          }
        }

        // Pet Cheer / Battle Move Bubble!
        if (info && p.cheer && p.cheer.text) {
          drawClampedPillLabel(
            ctx,
            p.cheer.text,
            info.pos.x,
            info.pos.y - info.size * 1.1 - info.zPx,
            {
              fontSize: Math.max(10.5, Math.round(11.5 * scale)),
              fill: '#4a2008',
              strokeWidth: 0,
              bg: 'rgba(255, 252, 238, 0.94)',
              border: '#5a2e10',
              borderWidth: 2 * scale,
              radius: 10 * scale,
              padX: 8,
              padY: 4,
            },
            placedLabels,
            labelBounds
          );
        }
      },
    });

    renderList.sort((a, b) => a.y - b.y);
    for (let i = 0; i < renderList.length; i++) renderList[i].draw();

    // Fancy Skill Finisher Sky-to-Ground Star Beams!
    state.beams.forEach((bm) => {
      const p = World.worldToScreen(bm.x, bm.y);
      const u = 1 - bm.life / bm.maxLife;
      const alpha = Math.max(0, 1 - u);
      const w = (54 * (1 - u * 0.55)) * scale;
      ctx.save();
      ctx.globalAlpha = alpha * 0.82;
      const grad = ctx.createLinearGradient(p.x - w, 0, p.x + w, 0);
      grad.addColorStop(0, 'rgba(255,255,255,0)');
      grad.addColorStop(0.5, bm.color);
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(p.x - w, 0, w * 2, p.y + 12 * scale);

      // Bright core beam
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(p.x - w * 0.24, 0, w * 0.48, p.y + 8 * scale);
      ctx.restore();
    });

    // Directional Prism Laser Beams (Map 4 Skill!)
    state.skillBeams.forEach((sb) => {
      const p1 = World.worldToScreen(sb.sx, sb.sy);
      const p2 = World.worldToScreen(sb.tx, sb.ty);
      const u = 1 - sb.life / sb.maxLife;
      const alpha = Math.max(0, 1 - u);
      ctx.save();
      ctx.globalAlpha = alpha * 0.88;
      ctx.lineCap = 'round';
      ctx.strokeStyle = sb.color || '#d48aff';
      ctx.lineWidth = 24 * scale * (1 - u * 0.5);
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();

      ctx.strokeStyle = sb.core || '#ffffff';
      ctx.lineWidth = 8 * scale * (1 - u * 0.4);
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();

      // Impact diamond flare
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(p2.x, p2.y, 18 * scale * alpha, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    // Falling Dragon Meteors (Map 5 Skill!)
    state.meteors.forEach((mt) => {
      const u = Math.min(1, 1 - mt.life / mt.maxLife);
      const fallU = Math.min(1, u / 0.55);
      const mx = mt.sx + (mt.tx - mt.sx) * fallU;
      const my = mt.sy + (mt.ty - mt.sy) * fallU;
      const mp = World.worldToScreen(mx, my);
      const tp = World.worldToScreen(mt.tx, mt.ty);
      ctx.save();
      if (u < 0.65) {
        const sp = World.worldToScreen(mt.sx, mt.sy);
        ctx.strokeStyle = mt.color || '#ff9c38';
        ctx.lineWidth = 14 * scale;
        ctx.lineCap = 'round';
        ctx.globalAlpha = 0.72;
        ctx.beginPath();
        ctx.moveTo(sp.x + (mp.x - sp.x) * 0.4, sp.y + (mp.y - sp.y) * 0.4);
        ctx.lineTo(mp.x, mp.y);
        ctx.stroke();

        ctx.globalAlpha = 1;
        ctx.fillStyle = '#fff3a8';
        ctx.strokeStyle = '#ff6d1f';
        ctx.lineWidth = 4 * scale;
        ctx.beginPath();
        ctx.arc(mp.x, mp.y, 15 * scale, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else {
        const boomU = (u - 0.65) / 0.35;
        ctx.globalAlpha = Math.max(0, 1 - boomU);
        ctx.fillStyle = mt.color || '#ff9c38';
        ctx.beginPath();
        ctx.arc(tp.x, tp.y, (18 + boomU * 34) * scale, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    });

    // Pet Battle Assist Projectiles (Bolts, Fox-Fire Orbs, Unicorn Rainbow Heal Beams, Bubble Bombs!)
    state.petProjectiles.forEach((pp) => {
      const u = Math.min(1, 1 - pp.life / pp.maxLife);
      const p1 = World.worldToScreen(pp.sx, pp.sy);
      const p2 = World.worldToScreen(pp.tx, pp.ty);
      ctx.save();
      if (pp.kind === 'beam') {
        ctx.globalAlpha = Math.max(0, 1 - u);
        ctx.lineCap = 'round';
        ctx.strokeStyle = pp.color || '#ff94eb';
        ctx.lineWidth = 14 * scale * (1 - u * 0.45);
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 5 * scale;
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
      } else {
        const curX = p1.x + (p2.x - p1.x) * u;
        const curY = p1.y + (p2.y - p1.y) * u - Math.sin(u * Math.PI) * 18 * scale;
        ctx.fillStyle = pp.color || '#78eaff';
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.5 * scale;
        ctx.beginPath();
        ctx.arc(curX, curY, (pp.kind === 'bubble' ? 10 : 8) * scale, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    });

    // Crescent Sword Slash Arcs (styled vividly by equipped Sword Skin!)
    const shopSwordInfo =
      typeof window !== 'undefined' && window.StarlightShop
        ? window.StarlightShop.getEquippedVisuals()
        : null;
    const swordVis = shopSwordInfo ? shopSwordInfo.sword : null;
    const hasCustomSwordSlash = !!(
      shopSwordInfo &&
      shopSwordInfo.equipped &&
      shopSwordInfo.equipped.sword &&
      shopSwordInfo.equipped.sword !== 'default'
    );
    state.slashes.forEach((s) => {
      const p = World.worldToScreen(s.x, s.y - 0.02);
      const u = 1 - s.life / s.maxLife;
      const r = s.radius * World.camera.mapW;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(s.angle);
      ctx.globalAlpha = Math.max(0, 1 - u);
      ctx.lineWidth = (s.isBig ? 20 : 12) * scale * (1 - u * 0.35);
      ctx.lineCap = 'round';
      ctx.strokeStyle =
        hasCustomSwordSlash && swordVis && swordVis.rainbow
          ? `hsl(${Math.floor((state.time * 360) % 360)}, 96%, 64%)`
          : hasCustomSwordSlash && swordVis && swordVis.slashColor
          ? swordVis.slashColor
          : s.isRainbow
          ? `hsl(${Math.floor((state.time * 360) % 360)}, 96%, 64%)`
          : '#fff8c7';
      ctx.beginPath();
      ctx.arc(0, 0, r, -1.1 + u * 0.35, 1.1 + u * 0.35);
      ctx.stroke();
      ctx.lineWidth = (s.isBig ? 8 : 5) * scale;
      ctx.strokeStyle = (swordVis && swordVis.coreColor) || '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.94, -0.95 + u * 0.35, 0.95 + u * 0.35);
      ctx.stroke();
      ctx.restore();
    });

    // Class-specific signature HIT VFX + Class Skill (Q) VFX tinted by equipped weapon tier!
    (state.classEffects || []).forEach((ef) => {
      const p1 = World.worldToScreen(ef.sx, ef.sy);
      const p2 = World.worldToScreen(ef.tx, ef.ty);
      const u = 1 - ef.life / ef.maxLife;
      const alpha = Math.max(0, 1 - u);
      const dynTint = ef.rainbow
        ? `hsl(${Math.floor((state.time * 360) % 360)}, 95%, 64%)`
        : ef.tintColor || null;
      const coreC = ef.coreColor || '#ffffff';
      ctx.save();
      ctx.globalAlpha = alpha;
      if (ef.kind === 'silk_ranger') {
        const mx = (p1.x + p2.x) * 0.5;
        const my = (p1.y + p2.y) * 0.5;
        const nx = -(p2.y - p1.y) * 0.35;
        const ny = (p2.x - p1.x) * 0.35;
        const wave = Math.sin(u * Math.PI * 2) * (ef.isBig ? 1.35 : 0.95);
        ctx.lineCap = 'round';
        ctx.strokeStyle = dynTint || '#7bd8ff';
        ctx.lineWidth = (ef.isBig ? 14 : 9) * scale * (1 - u * 0.35);
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.bezierCurveTo(mx + nx * wave, my + ny * wave, mx - nx * wave, my - ny * wave, p2.x, p2.y);
        ctx.stroke();
        ctx.strokeStyle = coreC;
        ctx.lineWidth = (ef.isBig ? 5.5 : 3.5) * scale;
        ctx.stroke();
      } else if (ef.kind === 'astral_mystic') {
        const col = dynTint || '#ffd94d';
        const r = (ef.isBig ? 36 : 24) * scale * (0.65 + u * 0.6);
        ctx.strokeStyle = col;
        ctx.lineWidth = 3 * scale;
        ctx.beginPath();
        ctx.arc(p2.x, p2.y, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * Math.PI * 2 + u * 2.2;
          const x = p2.x + Math.cos(a) * r * 0.85;
          const y = p2.y + Math.sin(a) * r * 0.85;
          if (k === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.stroke();
        const bx = p1.x + (p2.x - p1.x) * Math.min(1, u * 1.6);
        const by = p1.y + (p2.y - p1.y) * Math.min(1, u * 1.6);
        ctx.fillStyle = coreC;
        ctx.strokeStyle = col;
        ctx.lineWidth = 2.5 * scale;
        ctx.beginPath();
        ctx.arc(bx, by, (ef.isBig ? 12 : 8.5) * scale, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (ef.kind === 'sunstone_artificer') {
        const col = dynTint || '#ff9c24';
        ctx.lineCap = 'round';
        ctx.strokeStyle = col;
        ctx.lineWidth = (ef.isBig ? 18 : 11) * scale * (1 - u * 0.3);
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
        ctx.strokeStyle = coreC;
        ctx.lineWidth = (ef.isBig ? 7 : 4.5) * scale;
        ctx.stroke();
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(p2.x, p2.y, (ef.isBig ? 22 : 14) * scale * (1 - u * 0.4), 0, Math.PI * 2);
        ctx.fill();
      } else if (ef.kind === 'jade_brawler') {
        const col = dynTint || '#38d97c';
        const r = (ef.isBig ? 42 : 28) * scale * (0.45 + u * 0.9);
        ctx.strokeStyle = col;
        ctx.lineWidth = (ef.isBig ? 6 : 4) * scale;
        ctx.beginPath();
        ctx.ellipse(p2.x, p2.y + 8 * scale, r, r * 0.56, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = col;
        ctx.strokeStyle = '#255c37';
        ctx.lineWidth = 2.2 * scale;
        for (let k = 0; k < 5; k++) {
          const a = -Math.PI * 0.85 + (k / 4) * Math.PI * 0.7;
          const distR = r * 0.55;
          const sx = p2.x + Math.cos(a) * distR;
          const sy = p2.y + Math.sin(a) * distR * 0.55;
          ctx.beginPath();
          ctx.moveTo(sx, sy - (ef.isBig ? 20 : 13) * scale * (1 - u * 0.3));
          ctx.lineTo(sx + 6 * scale, sy + 4 * scale);
          ctx.lineTo(sx - 6 * scale, sy + 4 * scale);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      } else if (ef.kind === 'star_guard') {
        const r = (32 + u * 54) * scale;
        ctx.strokeStyle = '#ffe45c';
        ctx.lineWidth = 5 * scale * (1 - u * 0.5);
        ctx.beginPath();
        ctx.arc(p2.x, p2.y, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = 'rgba(255, 234, 118, 0.22)';
        ctx.fill();
      } else if (ef.kind === 'silk_trap') {
        const r = (24 + u * 66) * scale;
        ctx.strokeStyle = '#8ef4ff';
        ctx.lineWidth = 2.6 * scale;
        for (let ring = 1; ring <= 3; ring++) {
          ctx.beginPath();
          ctx.ellipse(p2.x, p2.y + 4 * scale, r * (ring / 3), r * 0.52 * (ring / 3), 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        for (let sp = 0; sp < 8; sp++) {
          const a = (sp / 8) * Math.PI * 2 + u * 0.4;
          ctx.beginPath();
          ctx.moveTo(p2.x, p2.y + 4 * scale);
          ctx.lineTo(p2.x + Math.cos(a) * r, p2.y + 4 * scale + Math.sin(a) * r * 0.52);
          ctx.stroke();
        }
      } else if (ef.kind === 'portal_nova') {
        const r = (20 + u * 96) * scale;
        ctx.strokeStyle = '#ffe066';
        ctx.lineWidth = 4.5 * scale * (1 - u * 0.4);
        ctx.beginPath();
        ctx.ellipse(p2.x, p2.y, r, r * 0.58, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = '#c48aff';
        ctx.lineWidth = 2.6 * scale;
        ctx.beginPath();
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * Math.PI * 2 + u * 3.0;
          const x = p2.x + Math.cos(a) * r * 0.82;
          const y = p2.y + Math.sin(a) * r * 0.48;
          if (k === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.stroke();
      } else if (ef.kind === 'star_volley') {
        const mx = (p1.x + p2.x) * 0.5;
        const my = (p1.y + p2.y) * 0.5 + (ef.arcDir || 1) * 34 * scale;
        const t = Math.min(1, u * 1.15);
        const omt = 1 - t;
        const bx = omt * omt * p1.x + 2 * omt * t * mx + t * t * p2.x;
        const by = omt * omt * p1.y + 2 * omt * t * my + t * t * p2.y;
        ctx.strokeStyle = '#ffad38';
        ctx.lineWidth = 5 * scale;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.quadraticCurveTo(mx, my, bx, by);
        ctx.stroke();
        ctx.fillStyle = '#fff5b0';
        ctx.strokeStyle = '#ff7b1c';
        ctx.lineWidth = 2.5 * scale;
        ctx.beginPath();
        ctx.arc(bx, by, 10 * scale, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (ef.kind === 'titan_smash') {
        const r = (24 + u * 92) * scale;
        ctx.strokeStyle = '#40e882';
        ctx.lineWidth = 7 * scale * (1 - u * 0.5);
        ctx.beginPath();
        ctx.ellipse(p2.x, p2.y + 6 * scale, r, r * 0.54, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#7dffaf';
        ctx.strokeStyle = '#1b5e35';
        ctx.lineWidth = 2.4 * scale;
        for (let k = 0; k < 7; k++) {
          const a = (k / 7) * Math.PI * 2;
          const sx = p2.x + Math.cos(a) * r * 0.68;
          const sy = p2.y + 6 * scale + Math.sin(a) * r * 0.36;
          ctx.beginPath();
          ctx.moveTo(sx, sy - 24 * scale * (1 - u * 0.35));
          ctx.lineTo(sx + 7 * scale, sy + 5 * scale);
          ctx.lineTo(sx - 7 * scale, sy + 5 * scale);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      }
      ctx.restore();
    });

    state.bursts.forEach((b) => {
      const p = World.worldToScreen(b.x, b.y);
      const u = 1 - b.life / b.maxLife;
      const r = b.radius * World.camera.mapW * (0.3 + u * 0.8);
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - u);
      const colors = {
        strike: '#55d4ff',
        bash: '#ff962e',
        heal: '#5ef278',
        shieldBreak: '#8cf4ff',
        bounce: '#ffeb6b',
      };
      ctx.strokeStyle = colors[b.kind] || '#fff';
      ctx.lineWidth = 7 * scale * (1 - u * 0.45);
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, r, r * 0.62, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    });

    state.particles.forEach((pt) => {
      const p = World.worldToScreen(pt.x, pt.y);
      ctx.save();
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      if (pt.heart) {
        const s = pt.size * scale;
        ctx.translate(p.x, p.y);
        ctx.beginPath();
        ctx.moveTo(0, s * 0.55);
        ctx.bezierCurveTo(-s * 1.1, -s * 0.15, -s * 0.65, -s * 1.05, 0, -s * 0.35);
        ctx.bezierCurveTo(s * 0.65, -s * 1.05, s * 1.1, -s * 0.15, 0, s * 0.55);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, pt.size * scale, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    });

    state.tapRipples.forEach((tr) => {
      const p = World.worldToScreen(tr.x, tr.y);
      const u = 1 - tr.life / tr.maxLife;
      const r = (10 + u * 26) * scale;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - u);
      ctx.strokeStyle = tr.color || '#ffe966';
      ctx.lineWidth = 3 * scale * (1 - u * 0.4);
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, r, r * 0.56, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    });

    // Reserve hero's center combat zone so wide reward banners float clearly
    // above/outside the center instead of covering the hero.
    if (state.hero && state.popups.length > 0) {
      const hp = World.worldToScreen(state.hero.x, state.hero.y);
      placedLabels.push({
        l: hp.x - 54,
        r: hp.x + 54,
        t: hp.y - 76,
        b: hp.y + 14,
      });
    }

    state.popups.forEach((pop) => {
      const p = World.worldToScreen(pop.x, pop.y);
      const u = 1 - pop.life / pop.maxLife;
      const bounce = u < 0.18 ? 0.78 + (u / 0.18) * 0.34 : 1.12 - (u - 0.18) * 0.14;
      const baseFont = Math.max(12, Math.round(14.5 * pop.scale * bounce * scale));
      const isBanner = pop.text && pop.text.length > 14;
      drawClampedPillLabel(
        ctx,
        pop.text,
        p.x,
        p.y,
        {
          fontSize: Math.min(baseFont, labelBounds.compact ? 15 : 20),
          fill: pop.color || '#ffffff',
          stroke: '#3b1907',
          strokeWidth: Math.max(2.6, 3.6 * scale),
          bg: isBanner ? 'rgba(42, 18, 7, 0.78)' : null,
          border: isBanner ? 'rgba(255, 232, 138, 0.78)' : null,
          borderWidth: 1.8,
          padX: isBanner ? 10 : 4,
          padY: isBanner ? 4 : 2,
          alpha: Math.min(1, pop.life * 2.0),
          maxWidthFrac: 0.62,
          preferDown: false,
        },
        placedLabels,
        labelBounds
      );
    });
  }

  return {
    ACTION_SKILLS,
    CLASS_SKILLS,
    HERO_EMOTES,
    HERO_CLASSES,
    getHeroClass,
    getClassSkill,
    getActiveHeroClass,
    getActiveHeroSpriteKey,
    getActiveHeroAttackSpriteKey,
    setHeroClass,
    triggerHeroAttackPose,
    performClassSkill,
    createGameState,
    serializeResume,
    applySavedHero,
    applyEquipment,
    getGearStats,
    getEquippedCardInfo,
    getEquippedCardPerk,
    triggerEntityEmote,
    triggerHeroEmote,
    triggerStarfallSurprise,
    hitHero,
    syncHeroToStorage,
    spawnStageSquad,
    getChargedMonster,
    findNearestUnchargedMonster,
    chargeMonsterEncounter,
    calculateAnswerCoinBonus,
    recordSessionAnswer,
    awardCoins,
    awardStarCards,
    collectRemainingLoot,
    createSessionStats,
    performManualHit,
    performActionSkill,
    setAutoRoute,
    clearAutoRoute,
    triggerIslandReturn,
    setEncounterHold,
    clearEncounterHold,
    isEncounterHeld,
    addTapRipple,
    petTheCompanion,
    triggerPetBattleAssist,
    isSkillUnlocked,
    setDevUnlockAllSkills,
    isDevUnlockAllSkills,
    executeHealSkill,
    triggerOwlGatekeeper,
    openIslandChest,
    addPopup,
    spawnSparkles,
    drawShopPreview,
    update,
    drawAll,
  };
})();
