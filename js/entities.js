/* ============================================================================
   js/entities.js — StarlightEntities Facade: State Lifecycle, Simulation Loops
   & World Rendering (backed by entitiesData, entitiesCosmetics, entitiesCombat)
   ============================================================================ */
window.StarlightEntities = (function () {
  'use strict';

  const World = window.StarlightWorld;
  const Assets = window.StarlightAssets;
  const Audio = window.StarlightAudio;
  const Missions = window.StarlightMissions;
  const MathEngine = window.StarlightMath;

  const parts = window._StarlightEntitiesParts || {};
  const data = parts.data;
  const cosmetics = parts.cosmetics;

  const {
    nextId,
    HERO_LEVEL_EVOLUTIONS,
    getHeroEvolution,
    getXpNextForLevel,
    getWrongAnswerXpMultiplier,
    HERO_ATTACK_POSE_DURATION,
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
    isClassSkillUnlocked,
    isSkillUnlocked,
    dist,
    createSessionStats,
    ensureSessionStats,
    ensureStageStats,
    calculateAnswerCoinBonus,
    recordSessionAnswer,
    getMonsterStrengthTier,
    getMonsterHitCap,
    getGearStats,
    getEquippedCardInfo,
    getEquippedCardPerk,
    getActiveHeroSpriteKey,
    getActiveHeroAttackSpriteKey,
    getActiveHeroBlockSpriteKey,
    getActiveHeroFinisherSpriteKey,
  } = data;

  const {
    drawPetAuraOverlay,
    drawPetFriendshipOverlay,
    drawRemotePlayerWorld,
    drawRemotePetWorld,
    drawHeroWorld,
    drawHeroFootstepTrail,
    drawFinisherPreview,
    drawShopPreview,
    drawWorldClearShowcase,
  } = cosmetics;

  const combat = parts.createCombat({
    data,
    awardCoins,
    awardStarCards,
    awardXp,
    syncHeroToStorage,
    setEncounterHold,
    serializeResume,
    getChargedMonster,
    findNearestUnchargedMonster,
    setBossPose: (...a) => bossMod.setBossPose(...a),
    startBossCounterTurn: (...a) => bossMod.startBossCounterTurn(...a),
    spawnBossKoGhost: (...a) => bossMod.spawnBossKoGhost(...a),
    getBiomeHitColor: (bid) => (bossMod.BIOME_HIT_PARTICLE_COLORS && bossMod.BIOME_HIT_PARTICLE_COLORS[bid]) || '#fff099',
    hitHero: (...a) => hitHero(...a),
    pickBossFightBackKind: (...a) => bossMod.pickBossFightBackKind && bossMod.pickBossFightBackKind(...a),
    summonBossMinions: (st, b) => bossMod.summonBossMinions && bossMod.summonBossMinions(st, b, createMonster),
  });

  const bossMod = parts.createBoss({
    data,
    addPopup: (...a) => combat.addPopup(...a),
    addBurst: (...a) => combat.addBurst(...a),
    spawnSparkles: (...a) => combat.spawnSparkles(...a),
    triggerEntityEmote: (...a) => combat.triggerEntityEmote(...a),
    advanceBossRound: (...a) => combat.advanceBossRound(...a),
    killMonster: (...a) => combat.killMonster(...a),
    startMonsterAttack: (...a) => combat.startMonsterAttack(...a),
    cancelMonsterAttack: (...a) => combat.cancelMonsterAttack(...a),
    clearClashPopups: (...a) => combat.clearClashPopups(...a),
    spawnMonsterAttackVfx: (...a) => combat.spawnMonsterAttackVfx(...a),
    awardCoins,
    syncHeroToStorage,
    serializeResume,
    setEncounterHold,
    spawnStageSquad,
    getChargedMonster,
    isEncounterHeld,
  });

  const {
    getBossMaxPhases,
    getBossPoseSprites,
    preloadBossPoses,
    setBossPose,
    getMonsterDrawSpriteKey,
    launchBossSignatureAttack,
    pickBossFightBackKind,
    startBossCounterTurn,
    summonBossMinions,
    applyCoopBossSync: applyBossSyncInner,
    scaleWaveForCoop,
    setHeroThinking,
    syncRemotePlayers,
    updateRemotePlayers,
    applyCoopEmote,
    applyCoopSticker,
    applyCoopSealBreak,
    applyCoopTeamCombo,
    applyCoopTeamClash,
    applyCoopMonsterWindup,
    applyCoopSkillRipple,
    applyCoopZoneUnlock,
    applyCoopWorldSync,
    handleCoopEnded,
    spawnBossKoGhost,
    updateBossSystems,
    drawBossHazards,
    drawBossSkillVfx,
    drawBossKoGhosts,
  } = bossMod;

  const {
    MONSTER_ATK_TIMING,
    MONSTER_VFX_MAP,
    startMonsterAttack,
    cancelMonsterAttack,
    ensureDuelSpacing,
    clearClashPopups,
    spawnMonsterAttackVfx,
    updateMonsterAttack,
    applyChargedHit,
    getCounterBlockChance,
    startCounterTiming,
    attemptCounterTiming,
    updateCounterTiming,
    shaveSkillCooldowns,
    triggerHeroAttackPose,
    triggerEntityEmote,
    triggerHeroEmote,
    clearClearingCharge,
    canAutoChargeMonster,
    isClearingStarPowerActive,
    getClearingStarPowerRemaining,
    autoChargeFromClearingPower,
    buildMathHitCallouts,
    chargeMonsterEncounter,
    killMonster,
    awardTeamAssist,
    addTapRipple,
    petTheCompanion,
    triggerPetBattleAssist,
    performManualHit,
    performClassSkill,
    performActionSkill,
    executeHealSkill,
    addPopup,
    addBurst,
    spawnSparkles,
    spawnDustPuff,
    spawnAfterimage,
    openIslandChest,
    collectRemainingLoot,
    triggerStarfallSurprise,
    updateStarfall,
    updateVfx,
    drawPreEntityVfx,
    drawFinisherSpotlight,
    drawFinisherGroundVfx,
    drawFinisherBanner,
    drawCombatVfx,
  } = combat;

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
  function findClearingWantedMonster(state) {
    if (!state || isClearingStarPowerActive(state)) return null;
    return (state.monsters || []).find((m) => m && m.alive && m.isGoldenWanted && m.wantedFact) || null;
  }

  function setEncounterHold(state, durationSec) {
    if (!state || !state.hero) return;
    const holdDur = Math.max(1.5, Number(durationSec) || 2.0);
    state.autoRoute = null;
    state.encounterHold = { x: state.hero.x, y: state.hero.y, until: (state.time || 0) + holdDur };
    clearClashPopups(state);
    (state.monsters || []).forEach((m) => {
      if (!m.alive) return;
      m.engageCooldown = Math.max(m.engageCooldown || 0, Math.max(1.5, holdDur));
      m.atkCooldown = Math.max(m.atkCooldown || 0, 2.5);
      cancelMonsterAttack(m);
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

  function createGameState(multiplier, biomeId, questMode, resume, opts) {
    const m = multiplier != null ? multiplier : MathEngine.getActiveSession();
    const resolvedBiomeId =
      biomeId ||
      (MathEngine.getActiveBiome ? MathEngine.getActiveBiome() : 'windmill_meadow');
    const resolvedMode =
      questMode ||
      (MathEngine.getQuestMode ? MathEngine.getQuestMode() : 'multiply');
    const activeBiome = World.setBiome ? World.setBiome(resolvedBiomeId) : null;
    const defaultSpawn = World.LANDMARKS.heroSpawn;
    const coopSeed = opts && opts.coopSeed != null ? opts.coopSeed : null;
    const Coop = typeof window !== 'undefined' ? window.StarlightCoop : null;
    const partySize = (opts && opts.partySize) || (Coop && Coop.isInCoop && Coop.isInCoop() ? Coop.getPlayerCount() : 1) || 1;
    const mission = Missions.createMissionState(m, resolvedBiomeId, resolvedMode, coopSeed != null ? { seed: coopSeed } : null);
    const canResume = !!(
      resume &&
      resume.biomeId === mission.biomeId &&
      resume.multiplier === mission.multiplier &&
      resume.questMode === mission.questMode &&
      Array.isArray(resume.zones)
    );
    let spawn = defaultSpawn;
    if (canResume) {
      const maxStage = (mission.totalStages || 10) - 1;
      const resumedStage = Math.max(0, Math.min(maxStage, resume.stageIndex || 0));
      if (resumedStage >= 5 || resume.half === 2) {
        mission.half = 2;
      }
      // Restore by stageIndex (not anchor id): anchors are re-shuffled on
      // every create, so id-keyed restore renumbered signposts on reload.
      const byStage = {};
      resume.zones.forEach((z) => { if (z.stageIndex != null) byStage[z.stageIndex] = z; });
      const byId = {};
      resume.zones.forEach((z) => { byId[z.id] = z; });
      mission.zones.forEach((z, idx) => {
        const saved = (resumedStage >= 5 || resume.half === 2)
          ? (resume.zones[idx] || byId[z.id])
          : (byStage[z.stageIndex] || byId[z.id] || resume.zones[idx]);
        if (!saved) return;
        if (saved.id) z.id = saved.id;
        if (saved.name) z.name = saved.name;
        if (Number.isFinite(saved.x)) z.x = saved.x;
        if (Number.isFinite(saved.y)) z.y = saved.y;
        if (Number.isFinite(saved.radius)) z.radius = saved.radius;
        if (saved.stageIndex != null) z.stageIndex = saved.stageIndex;
        z.factor = saved.factor;
        z.number =
          saved.number != null
            ? saved.number
            : mission.questMode === 'divide' || mission.questMode === 'add' || mission.questMode === 'sub'
            ? saved.factor
            : mission.multiplier * saved.factor;
        z.state = saved.state;
      });
      mission.stageIndex = resumedStage;
      mission.phase = resume.phase === 'clue' ? 'clue' : 'battle';
      mission.retries = Math.max(0, resume.retries || 0);
      mission.factsMastered = Array.isArray(resume.factsMastered) ? resume.factsMastered.slice(0, 10) : [];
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
      const safe =
        Number.isFinite(resume.heroX) && Number.isFinite(resume.heroY) && World.findNearestWalkable
          ? World.findNearestWalkable(resume.heroX, resume.heroY)
          : null;
      if (safe) spawn = safe;
    } else if (opts && opts.coopStageIndex > 0) {
      const maxStage = (mission.totalStages || 10) - 1;
      const stIdx = Math.max(0, Math.min(maxStage, Math.round(opts.coopStageIndex)));
      if (stIdx >= 5 && Missions.refreshZonesForHalfTwo) {
        Missions.refreshZonesForHalfTwo(mission);
      }
      mission.stageIndex = stIdx;
      mission.phase = 'battle';
      mission.zones.forEach((z) => {
        if (z.stageIndex != null && z.stageIndex < stIdx) z.state = 'cleared';
        else if (z.stageIndex === stIdx) { z.state = 'active'; mission.activeZoneId = z.id; }
        else z.state = 'locked';
      });
      const rejoinZone = mission.zones.find((z) => z.stageIndex === stIdx);
      if (rejoinZone) {
        const safe = World.findNearestWalkable ? World.findNearestWalkable(rejoinZone.x, rejoinZone.y) : null;
        if (safe) spawn = safe;
      }
    }

    const state = {
      time: 0,
      hitStopTimer: 0,
      bossSlowMo: null,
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
        xpNext: getXpNextForLevel(1),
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
        attackPoseDuration: 0.72,
        attackComboStep: 1,
        attackChained: false,
        finisherPoseTimer: 0,
        finisherPoseDuration: 0.72,
        spinTimer: 0,
        dashTimer: 0,
        hitFlash: 0,
        hurtTimer: 0,
        hurtDuration: 0.52,
        hurtDir: -1,
        recoilHop: 0,
        guardFlash: 0,
        shieldTimer: 0,
        timingGentleSlowTimer: 0,
        sunHealGlowTimer: 0,
        isThinking: false,
        thinkingShieldTimer: 0,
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
          class_skill: 20.0,
          heal: 14.0,
          frost_dash: 15.0,
          star_whirlwind: 18.0,
          prism_beam: 24.0,
          dragon_meteor: 28.0,
        },
        comboCount: 0,
        feverTimer: 0,
        feverDuration: 18,
        heroClass: 'knight',
        sporeHopTimer: 0,
        finisherHopTimer: 0,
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
        assist: null,
        happyFlipTimer: 0,
        cheer: null,
      },
      autoRoute: null,
      encounterHold: null,
      pendingAutoEncounter: null,
      clearingCharge: null,
      chestPausedHold: false,
      chestPausedProblem: null,
      chestPausedState: null,
      goShieldPopupTimer: 0,
      goShieldUntil: 0,
      petProjectiles: [],
      hazards: [],
      bossSkillVfx: [],
      koGhosts: [],
      remotePlayers: {},
      coopSeed,
      partySize,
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
      biomeToys: (World.BIOME_TOYS || []).map((t) => Object.assign({}, t, { cooldown: 0, activeTimer: 0, lit: false, activated: false })),
      toySetRewarded: false,
      footstepTrails: [],
      loots: [],
      popups: [],
      slashes: [],
      classEffects: [],
      monsterEffects: [],
      bursts: [],
      beams: [],
      finisherFx: [],
      finisherSpotlight: null,
      pendingImpacts: [],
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
      goldenWantedHalf1: false,
      goldenWantedHalf2: false,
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
        id: nextId(),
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
      spawnStageSquad(state, firstZone, Missions.getWaveTemplate(mission.stageIndex, state.biomeId), { partySize });
      if (canResume && state.boss && state.boss.alive && resume.bossPhase >= 1) {
        const maxP = state.boss.bossMaxPhases || getBossMaxPhases(state.biomeId, state.boss.monsterId);
        const restoredPhase = Math.max(1, Math.min(maxP, Math.round(resume.bossPhase)));
        state.boss.bossPhase = restoredPhase;
        state.boss.shieldActive = restoredPhase === 1 ? !!resume.shieldActive : false;
        if (restoredPhase > 2) {
          state.boss.minionsSummoned = true;
          state.boss.midFightAppleDropped = true;
        }
        const hpFrac = Math.max(0.18, (maxP - restoredPhase + 1) / maxP);
        state.boss.hp = Math.max(1, Math.round(state.boss.maxHp * hpFrac));
      } else if (canResume && !state.boss && state.monsters.length > 1) {
        if (Array.isArray(resume.aliveIndices) && resume.aliveIndices.length > 0 && resume.aliveIndices.length < state.monsters.length) {
          const aliveSet = new Set(resume.aliveIndices);
          state.monsters.forEach((mob, idx) => {
            const sIdx = Number.isInteger(mob.spawnIndex) ? mob.spawnIndex : idx;
            if (!aliveSet.has(sIdx)) {
              mob.alive = false;
              mob.hp = 0;
            }
          });
          if (!state.monsters.some((mob) => mob.alive)) {
            state.monsters[0].alive = true;
            state.monsters[0].hp = state.monsters[0].maxHp;
          }
        } else if ((resume.defeatedInStage || 0) > 0) {
          const toRemove = Math.min(resume.defeatedInStage, state.monsters.length - 1);
          for (let r = 0; r < toRemove; r++) {
            state.monsters[r].alive = false;
            state.monsters[r].hp = 0;
          }
        }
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
    const baseMonsters = (state.monsters || []).filter((m) => !m.isSummonedMinion);
    const aliveIndices = baseMonsters
      .filter((m) => m.alive)
      .map((m, idx) => (Number.isInteger(m.spawnIndex) ? m.spawnIndex : idx));
    const defeatedInStage = baseMonsters.filter((m) => !m.alive).length;
    const heroResumePos =
      state.hero.bounceArc || !Number.isFinite(state.hero.x) || !Number.isFinite(state.hero.y)
        ? getIslandSafeLanding(state)
        : { x: state.hero.x, y: state.hero.y };
    return {
      biomeId: state.biomeId,
      multiplier: mission.multiplier,
      questMode: mission.questMode,
      stageIndex: mission.stageIndex,
      half: mission.half || 1,
      phase: mission.phase === 'clue' ? 'clue' : 'battle',
      zones: mission.zones.map((z) => ({ id: z.id, stageIndex: z.stageIndex, name: z.name, x: z.x, y: z.y, radius: z.radius, factor: z.factor, number: z.number, state: z.state })),
      heroX: heroResumePos.x,
      heroY: heroResumePos.y,
      heroHp: Math.round(state.hero.hp),
      chestOpened: !!state.chest.opened,
      bossPhase: state.boss && state.boss.alive ? (state.boss.bossPhase || 1) : 0,
      shieldActive: state.boss && state.boss.alive ? !!state.boss.shieldActive : false,
      defeatedInStage,
      aliveIndices: mission.phase === 'battle' && !state.boss ? aliveIndices : null,
      retries: mission.retries || 0,
      stats: createSessionStats(state.sessionStats),
      factsMastered: (mission.factsMastered || []).slice(0, 10),
    };
  }

  function setHeroClass(classId, state) {
    const cls = getHeroClass(classId);
    const store = typeof window !== 'undefined' && window.StarlightStorage ? window.StarlightStorage : null;
    const defaultIcons = new Set((HERO_CLASSES || []).map((c) => c.icon).filter(Boolean));
    const defaultNames = new Set(
      (HERO_CLASSES || []).map((c) => c.name).filter(Boolean).concat(['Hero', 'Star Knight', 'Player 1', 'Player 2', 'Player 3'])
    );
    if (store) {
      const curSave = store.getSave ? store.getSave() : null;
      const curAvatar = curSave && curSave.profile ? curSave.profile.avatar : '';
      const profilePatch = { heroClass: cls.id };
      if (!curAvatar || defaultIcons.has(curAvatar)) profilePatch.avatar = cls.icon || '⚔️';
      store.updateSection('profile', profilePatch);
      const curName = (curSave && curSave.hero && typeof curSave.hero.name === 'string') ? curSave.hero.name.trim() : '';
      if (!curName || defaultNames.has(curName)) {
        if (store.updateHero) store.updateHero({ name: cls.name });
        else store.updateSection('hero', { name: cls.name });
        if (state && state.hero) state.hero.name = cls.name;
      }
    }
    if (typeof window !== 'undefined' && window.StarlightCoop && window.StarlightCoop.refreshLocalProfile) {
      window.StarlightCoop.refreshLocalProfile();
    }
    if (Assets && Assets.loadKeys) {
      const keysToLoad = [`${cls.sprite}_atk`];
      if (cls.sprite !== 'hero_swordsman') keysToLoad.unshift(cls.sprite);
      if (cls.id === 'astral_mystic' && !Assets.get('vfx_constellation_sigil')) keysToLoad.push('vfx_constellation_sigil');
      if (cls.id === 'jade_brawler' && !Assets.get('vfx_emerald_crater')) keysToLoad.push('vfx_emerald_crater');
      Assets.loadKeys(keysToLoad);
    }
    if (state && state.hero) {
      // Clear class-specific buffs/shields on hero switch (no lingering Star Guard rings!)
      // while preserving remaining class_skill cooldown (clamped to new hero max) to prevent cooldown-reset exploits.
      state.hero.autoBlockCharges = 0;
      state.hero.shieldTimer = 0;
      state.hero.guardFlash = 0;
      state.hero.timingSlowTimer = 0;
      state.hero.timingGentleSlowTimer = 0;
      state.hero.timingWideTimer = 0;
      state.hero.sunHealGlowTimer = 0;
      applyEquipment(state);
      if (state.hero.cooldowns && state.hero.maxCooldowns) {
        const curCd = Number(state.hero.cooldowns.class_skill) || 0;
        const maxCd = Number(state.hero.maxCooldowns.class_skill) || 20;
        state.hero.cooldowns.class_skill = curCd > 0 ? Math.min(maxCd, curCd) : 0;
      }
      spawnSparkles(state, state.hero.x, state.hero.y - 0.02, cls.accentColor || '#ffe866', 18, 0.1);
    }
    return { ok: true, heroClass: cls };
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
      if (heroClass.id === 'astral_mystic' && !Assets.get('vfx_constellation_sigil')) toLoad.push('vfx_constellation_sigil');
      if (heroClass.id === 'jade_brawler' && !Assets.get('vfx_emerald_crater')) toLoad.push('vfx_emerald_crater');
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
      class_skill: Number((20.0 * cdMult).toFixed(2)),
      heal: Number((14.0 * cdMult).toFixed(2)),
      frost_dash: Number((15.0 * cdMult).toFixed(2)),
      star_whirlwind: Number((18.0 * cdMult).toFixed(2)),
      prism_beam: Number((24.0 * cdMult).toFixed(2)),
      dragon_meteor: Number((28.0 * cdMult).toFixed(2)),
    };
    const cardHpBonus = (cardPerk && cardPerk.maxHpBonus) || 0;
    const cardSpeedPct = (cardPerk && cardPerk.speedPct) || 0;
    const classSpeedPct = heroClass.speedPct || 0;
    const evo = getHeroEvolution(h.level || 1);
    const evoSpeedPct = evo ? (evo.speedBonusPct || 0) : 0;
    h.evolution = evo;
    h.maxHp = 120 + (Math.max(1, h.level || 1) - 1) * 20 + gear.maxHpBonus + cardHpBonus;
    if (h.maxHp > oldMax) h.hp = Math.min(h.maxHp, (h.hp || oldMax) + (h.maxHp - oldMax));
    else h.hp = Math.min(h.hp || h.maxHp, h.maxHp);
    h.speed = 0.105 * (1 + (gear.speedPct + cardSpeedPct + classSpeedPct + evoSpeedPct) / 100);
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
    const targetXpNext = getXpNextForLevel(h.level);
    const rawXpNext = Math.max(100, Number(saved.xpNext) || targetXpNext);
    h.xpNext = Math.min(rawXpNext, targetXpNext);
    if (h.xp >= h.xpNext) {
      // Preserve proportional progress from older saves with larger xpNext curves
      // so defeating 1 monster never triggers a multi-level cascade.
      h.xp = Math.min(h.xpNext - 1, Math.max(0, Math.round((h.xp / Math.max(1, rawXpNext)) * h.xpNext)));
    }
    h.coins = Math.max(0, Number(saved.coins) || 0);
    h.starCards = Math.max(0, Number(saved.starCards) || 0);
    h.maxHp = 120 + (h.level - 1) * 20;
    h.hp = h.maxHp;
    applyEquipment(state);
    h.hp = h.maxHp;
  }

  function syncHeroToStorage(state) {
    if (!state || !state.hero || state.devSandboxBoss) return;
    const store = typeof window !== 'undefined' && window.StarlightStorage ? window.StarlightStorage : null;
    if (!store) return;
    if (store.getActiveProfileId && state.profileId != null && state.profileId !== store.getActiveProfileId()) return;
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
        sprite: isBoss ? 'boss_elder_tortoise' : 'monster_tortoise',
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
    const scaledMaxPhases = bossFlag ? (cfg.bossMaxPhases || getBossMaxPhases(cfg.biomeId, cfg.id || type)) : 0;
    return {
      id: nextId(),
      monsterId: cfg.id || type,
      type,
      behavior: cfg.behavior || (type === 'tortoise' ? 'charge' : type === 'turnip' ? 'wobble' : 'hop'),
      isBoss: bossFlag,
      sprite: cfg.sprite,
      atkSprite: cfg.atkSprite || null,
      skillSprite: cfg.skillSprite || null,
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
      hitSquash: 0,
      hp: cfg.hp,
      maxHp: cfg.hp,
      speed: cfg.speed,
      size: cfg.size,
      atk: cfg.atk,
      xp: cfg.xp,
      coins: cfg.coins,
      alive: true,
      spawnIndex: 0,
      isSummonedMinion: false,
      animPhase: Math.random() * Math.PI * 2,
      zHeight: 0,
      hitFlash: 0,
      knockX: 0,
      knockY: 0,
      atkCooldown: 1.8,
      atkState: 'idle',
      atkMode: 'world',
      atkTimer: 0,
      atkWindupDur: MONSTER_ATK_TIMING.windupSec,
      atkDirX: 1,
      atkDirY: 0,
      atkApplied: false,
      lungeX: 0,
      lungeY: 0,
      atkScaleX: 1,
      atkScaleY: 1,
      atkRot: 0,
      hitTilt: 0,
      recoilHop: 0,
      pendingClashTimer: 0,
      clashesUsed: 0,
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
      bossMaxPhases: scaledMaxPhases,
      poseState: 'idle',
      poseTimer: 0,
      counterTurnTimer: 0,
      pantTimer: 0,
      periodicSkillTimer: bossFlag ? 5.5 : 0,
      minionShieldActive: false,
      minionsSummoned: false,
      midFightAppleDropped: false,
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

  function spawnStageSquad(state, zone, waveTemplate, opts) {
    state.monsters = [];
    state.boss = null;
    state.engagedMonsterId = null;
    state.clearingCharge = null;
    state.stageStats = { critters: 0, coins: 0, cards: 0 };

    const Coop = typeof window !== 'undefined' ? window.StarlightCoop : null;
    const pSize = (opts && opts.partySize) || (Coop && Coop.isInCoop && Coop.isInCoop() ? Coop.getPlayerCount() : state.partySize || 1) || 1;
    const scaledWave = scaleWaveForCoop(waveTemplate, state.biomeId, pSize);
    const stIdx = state.mission ? state.mission.stageIndex : 0;

    let idx = 0;
    const totalCount = scaledWave.reduce((sum, g) => sum + g.count, 0);

    scaledWave.forEach((group) => {
      for (let k = 0; k < group.count; k++) {
        const ang = (idx / Math.max(1, totalCount)) * Math.PI * 2 + 0.5;
        const primaryR = group.isBoss ? 0.012 : totalCount >= 4 ? 0.054 : 0.042;
        let sx = zone.x + Math.cos(ang) * primaryR;
        let sy = zone.y + Math.sin(ang) * primaryR * 0.72;
        if (!World.isWalkable(sx, sy) && primaryR > 0.042) {
          sx = zone.x + Math.cos(ang) * 0.042;
          sy = zone.y + Math.sin(ang) * 0.042 * 0.72;
        }
        if (!World.isWalkable(sx, sy)) {
          sx = zone.x;
          sy = zone.y;
        }
        const m = createMonster(group.type, sx, sy, !!group.isBoss);
        if (group.isMiniBoss && !m.isBoss) {
          m.isMiniBoss = true;
          m.size = Math.round((m.size || 70) * 1.15);
          m.maxHp = Math.round((m.maxHp || 90) * 1.2);
          m.hp = m.maxHp;
          m.coins = (m.coins || 8) + 10;
        }
        m.spawnIndex = idx;
        m.coopUid = m.isBoss ? `s${stIdx}_boss` : `s${stIdx}_i${idx}`;
        m.sealsTotal = Coop && Coop.getCoopSealCount ? Coop.getCoopSealCount(state.biomeId, m.type, m.isBoss, pSize) : 1;
        m.sealsBroken = 0;
        if (m.isBoss) {
          m.bossMaxPhases = getBossMaxPhases(state.biomeId, m.monsterId);
        }
        preloadBossPoses(m);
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
      if (World && World.triggerCinematicZoom) {
        World.triggerCinematicZoom({
          kind: 'boss_intro',
          focusX: state.boss.x,
          focusY: state.boss.y,
          holdSec: 1.45,
          zoomBoostDesktop: 0.10,
          zoomBoostMobile: 0.065,
        });
      }
      state.bossWarningBanner = {
        name: state.boss.name || 'Session Boss',
        timer: 2.0,
        maxTimer: 2.0,
      };
      state.pendingToast = `👑 Boss Duel at Signpost #${zone.number}! Solve ${state.boss.bossMaxPhases || 3} math spells to defeat ${state.boss.name}!`;
    } else if (state.monsters.some((m) => m.isMiniBoss)) {
      const mini = state.monsters.find((m) => m.isMiniBoss);
      Audio.starCard();
      spawnSparkles(state, mini.x, mini.y, '#ffe44d', 22, 0.11);
      state.pendingToast = `⭐ Mid-Map Mini-Boss! Beat ${mini.name} at Signpost #${zone.number} for +10 bonus coins!`;
    } else {
      const stageIdx = state.mission ? (state.mission.stageIndex || 0) : 0;
      const inHalf1 = stageIdx >= 0 && stageIdx <= 3;
      const inHalf2 = stageIdx >= 5 && stageIdx <= 7;
      const canSpawnGolden =
        (inHalf1 && !state.goldenWantedHalf1) ||
        (inHalf2 && !state.goldenWantedHalf2);
      const normalMobs = state.monsters.filter((m) => m.alive && !m.isBoss && !m.isMiniBoss);
      if (canSpawnGolden && normalMobs.length > 0) {
        const Sp = typeof window !== 'undefined' ? window.StarlightSpelling : null;
        const subjectMode = Sp && Sp.getSubjectMode ? Sp.getSubjectMode() : 'math';
        const weakWords = Sp && Sp.getWeakWords ? Sp.getWeakWords() : [];
        const qMode = (state.mission && state.mission.questMode) || 'multiply';
        const mult = state.mission ? state.mission.multiplier : null;
        const localWeak = MathEngine && MathEngine.getWeakFacts
          ? MathEngine.getWeakFacts(mult, qMode)
          : [];
        // Keep × and ÷ Golden Wanted critters strictly aligned with the world's active table
        // so e.g. Arctic Pairs (×2) never serves an unrelated table like 4 × 9.
        const anyMathWeak = (qMode === 'multiply' || qMode === 'divide')
          ? localWeak
          : (localWeak.length > 0
            ? localWeak
            : (MathEngine && MathEngine.getWeakFacts ? MathEngine.getWeakFacts(null, qMode) : []));

        const preferSpelling =
          subjectMode === 'spelling' ||
          (subjectMode === 'mix' && weakWords.length > 0 && (anyMathWeak.length === 0 || inHalf2));

        let pickedWord = null;
        let pickedFact = null;
        if (preferSpelling && weakWords.length > 0) {
          pickedWord = weakWords[inHalf2 && weakWords.length > 1 ? 1 : 0];
        } else if (anyMathWeak.length > 0) {
          pickedFact = anyMathWeak[inHalf2 && anyMathWeak.length > 1 ? 1 : 0];
        } else if (weakWords.length > 0 && subjectMode !== 'math') {
          pickedWord = weakWords[0];
        }

        if (pickedWord || pickedFact) {
          const chosen = normalMobs[Math.floor(Math.random() * normalMobs.length)];
          chosen.isGoldenWanted = true;
          if (pickedWord) {
            chosen.wantedWord = pickedWord.word;
          } else if (pickedFact) {
            chosen.wantedFact = {
              a: pickedFact.a,
              b: pickedFact.b,
              key: pickedFact.key,
              mode: pickedFact.mode || qMode || 'multiply',
            };
          }
          state.goldenWantedSpawned = true;
          if (inHalf1) state.goldenWantedHalf1 = true;
          if (inHalf2) state.goldenWantedHalf2 = true;
          spawnSparkles(state, chosen.x, chosen.y, '#ffe44d', 20, 0.1);
          addPopup(state, chosen.x, chosen.y - 0.08, `⭐ Golden Wanted ${chosen.name}!`, '#ffe85c', 1.25);
        }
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
      if (!m.alive || m.charged || m.finishingFromBlock) continue;
      if (m.isBoss && ((m.counterTurnTimer || 0) > 0 || m.minionShieldActive)) continue;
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
      if (!m.alive || m.charged || m.finishingFromBlock || !m.pausedProblem) continue;
      if (m.isBoss && ((m.counterTurnTimer || 0) > 0 || m.minionShieldActive)) continue;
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
    if (World.clearCombatCamera) World.clearCombatCamera(true);
    if (World.clearCinematicZoom) World.clearCinematicZoom();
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

  function startBounceArc(hero, targetX, targetY, peakZ, duration, onLand) {
    const sx = Number.isFinite(hero.x) ? hero.x : 0.46;
    const sy = Number.isFinite(hero.y) ? hero.y : 0.57;
    const tx = Number.isFinite(targetX) ? targetX : sx;
    const ty = Number.isFinite(targetY) ? targetY : sy;
    hero.x = sx;
    hero.y = sy;
    hero.bounceArc = {
      sx,
      sy,
      tx,
      ty,
      t: 0,
      duration: Math.max(0.35, Number(duration) || 1.0),
      peakZ: Math.min(0.16, Math.max(0.06, Number(peakZ) || 0.14)),
      onLand,
    };
    const nextFacing = tx >= sx ? 1 : -1;
    if (nextFacing !== hero.facing) {
      hero.facing = nextFacing;
      hero.turnSquish = 0.85;
    }
  }

  function applyWrongAnswerPenalty(state, monster) {
    if (!state || !state.hero) return { damage: 0, knockedBack: false };
    const h = state.hero;
    const mAtk = monster && Number(monster.atk) ? Number(monster.atk) : 6;
    const baseDmg = Math.max(8, Math.round(mAtk * 1.45));
    const dmgReduction = (h.gear && h.gear.dmgReduction) || 0;
    const damage = Math.max(6, Math.round(baseDmg * (1 - dmgReduction)));
    h.hp = Math.max(0, (h.hp || 0) - damage);
    h.combo = 0;
    h.hurtTimer = 0.55;
    h.hitFlash = 0.25;
    if (monster && monster.alive) {
      monster.attackAnimTimer = 0.45;
      monster.lungeTimer = 0.32;
    }
    addPopup(state, h.x, h.y - 0.11, `-${damage} ❤️`, '#ff5c5c', 1.24, { preferHigh: true });
    let knockedBack = false;
    if (h.hp <= 0) {
      knockedBack = true;
      h.hp = Math.max(40, Math.round(h.maxHp * 0.5));
      h.safeGraceTimer = 2.0;
      const spawn = (state.biome && state.biome.landmarks && state.biome.landmarks.heroSpawn) || { x: 0.46, y: 0.57 };
      h.x = spawn.x;
      h.y = spawn.y;
      state.pendingToast = '💫 Ouch! Catch your breath — heal up and try that spot again!';
    }
    return { damage, knockedBack, hpRemaining: h.hp };
  }

  function awardXp(state, amount, opts) {
    const h = state.hero;
    const fxDelay = Math.max(0, Number(opts && opts.delay) || 0);
    const prevEvo = getHeroEvolution(h.level || 1);
    let leveledUp = false;
    h.xp += Math.max(0, Math.round(Number(amount) || 0));
    while (h.xp >= h.xpNext) {
      h.xp -= h.xpNext;
      h.level += 1;
      leveledUp = true;
      h.xpNext = getXpNextForLevel(h.level);
      applyEquipment(state);
      h.hp = h.maxHp;
      h.mp = h.maxMp;
      Audio.levelUp();
      const newEvo = getHeroEvolution(h.level);
      const evolvedNow = newEvo.stage > prevEvo.stage && h.level === newEvo.minLevel;
      addPopup(
        state,
        h.x,
        fxDelay > 0 ? h.y - 0.19 : h.y - 0.06,
        evolvedNow ? `${newEvo.icon} HERO EVOLVED! Lv ${h.level}!` : `LEVEL UP! Lv ${h.level}!`,
        evolvedNow ? '#7ef6ff' : '#ffe84d',
        evolvedNow ? 1.42 : 1.32,
        fxDelay > 0 ? { banner: true, delay: fxDelay + 0.08, preferHigh: true } : { banner: true }
      );
      if (fxDelay <= 0) {
        addBurst(state, h.x, h.y, 'heal', evolvedNow ? 0.16 : 0.1);
      }
      spawnSparkles(state, h.x, h.y, evolvedNow ? '#7ef6ff' : '#ffe857', evolvedNow ? 36 : 24, 0.11);
      const store = typeof window !== 'undefined' && window.StarlightStorage ? window.StarlightStorage : null;
      const savedName = store && store.getSave && store.getSave().hero && store.getSave().hero.name;
      const heroName = (typeof savedName === 'string' && savedName.trim()) ? savedName.trim() : getActiveHeroClass().name;
      state.pendingToast = evolvedNow
        ? `🌟 ${heroName} evolved into ${newEvo.icon} ${newEvo.title} (Lv ${h.level})! Hero grew bigger with new visual powers!`
        : `🎉 ${heroName} reached Level ${h.level}! Full HP restored!`;
    }
    syncHeroToStorage(state);
    if (leveledUp && typeof window !== 'undefined' && window.StarlightCoop && window.StarlightCoop.refreshLocalProfile) {
      window.StarlightCoop.refreshLocalProfile();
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
        let triggered = false;
        if (toy.kind === 'dandelion_puff') {
          toy.activated = true;
          toy.activeTimer = 0.9;
          toy.cooldown = 1.4;
          triggered = true;
          spawnSparkles(state, toy.x, toy.y - 0.02, toy.color || '#fff4a8', 14, 0.085);
          addPopup(state, toy.x, toy.y - 0.045, '💨 Puff! 🌼', '#fff08a', 1.05);
          if (Audio.hintChime) Audio.hintChime();
        } else if (toy.kind === 'snow_star') {
          toy.activated = true;
          toy.activeTimer = 0.95;
          toy.cooldown = 1.4;
          triggered = true;
          spawnSparkles(state, toy.x, toy.y - 0.02, toy.color || '#8ef5ff', 14, 0.08);
          addPopup(state, toy.x, toy.y - 0.045, '❄️ Twinkle! ⭐', '#aeeeff', 1.05);
          if (Audio.crystalChime) Audio.crystalChime(i + 2);
          else if (Audio.hintChime) Audio.hintChime();
        } else if (toy.kind === 'spore_pad') {
          toy.activated = true;
          toy.activeTimer = 0.55;
          toy.cooldown = 1.3;
          triggered = true;
          h.sporeHopTimer = 0.42;
          h.landSquash = 0.5;
          addBurst(state, toy.x, toy.y, 'bounce', 0.065);
          spawnSparkles(state, toy.x, toy.y - 0.015, toy.color || '#c78cff', 14, 0.08);
          addPopup(state, toy.x, toy.y - 0.045, 'BOING! 🍄', toy.color || '#e3b8ff', 1.05);
          if (Audio.boing) Audio.boing();
        } else if (toy.kind === 'crystal_chime') {
          toy.activated = true;
          toy.activeTimer = 1.0;
          toy.cooldown = 1.2;
          triggered = true;
          spawnSparkles(state, toy.x, toy.y - 0.02, toy.color || '#6ef0ff', 12, 0.075);
          if (Audio.crystalChime) Audio.crystalChime(toy.noteIndex || i);
          else if (Audio.hintChime) Audio.hintChime();
        } else if (toy.kind === 'castle_brazier') {
          const wasLit = !!toy.lit;
          toy.lit = true;
          toy.activated = true;
          toy.activeTimer = wasLit ? 0.7 : 1.25;
          toy.cooldown = 2.0;
          triggered = true;
          spawnSparkles(state, toy.x, toy.y - 0.024, '#ff9c38', wasLit ? 8 : 16, 0.075);
          spawnSparkles(state, toy.x, toy.y - 0.028, '#ffe66b', wasLit ? 5 : 10, 0.065);
          if (!wasLit) {
            if (Audio.torchIgnite) Audio.torchIgnite();
            else if (Audio.hintChime) Audio.hintChime();
            addPopup(state, toy.x, toy.y - 0.05, '🔥 Lit!', '#ffbe4d', 1.0);
          }
        }
        if (
          triggered &&
          !state.toySetRewarded &&
          state.biomeToys.length > 0 &&
          state.biomeToys.every((t) => t.activated || t.lit)
        ) {
          state.toySetRewarded = true;
          awardCoins(state, 15, 'secret');
          spawnSparkles(state, h.x, h.y - 0.02, '#ffe866', 24, 0.13);
          addPopup(state, h.x, h.y - 0.085, '✨ World Secret Found! +15🪙', '#ffe45c', 1.32);
          state.pendingToast = '✨ World Secret Found! +15🪙';
          if (Audio.critFanfare) Audio.critFanfare();
          if (!state.devSandboxBoss && typeof window !== 'undefined' && window.StarlightStorage && window.StarlightStorage.updateSection && state.biomeId) {
            window.StarlightStorage.updateSection('profile', (draft) => {
              if (!draft.camp || typeof draft.camp !== 'object') draft.camp = { trophies: [], lastPetCuddleDay: null };
              if (!Array.isArray(draft.camp.trophies)) draft.camp.trophies = [];
              const badge = `toy_${state.biomeId}`;
              if (!draft.camp.trophies.includes(badge)) draft.camp.trophies.push(badge);
            });
          }
        }
      }
    }
  }

  function update(state, simDt, input, callbacks) {
    if (state.hitStopTimer > 0) {
      const froze = Math.min(simDt, state.hitStopTimer);
      state.hitStopTimer = Math.max(0, state.hitStopTimer - froze);
      updateVfx(state, froze * 0.35);
      simDt -= froze;
      if (simDt <= 0.0001) return;
    }

    const rawDt = simDt;
    if (state.bossSlowMo && state.bossSlowMo.timer > 0) {
      const sm = state.bossSlowMo;
      const realDt = simDt;
      sm.timer = Math.max(0, sm.timer - realDt);
      const maxT = sm.maxTimer || 1.15;
      const progress = 1 - sm.timer / maxT;
      const minScale = sm.minScale || 0.24;
      let slowScale = minScale;
      if (progress > 0.62) {
        const t = Math.min(1, (progress - 0.62) / 0.38);
        slowScale = minScale + (1 - minScale) * (t * t * (3 - 2 * t));
      }
      simDt = realDt * slowScale;
      if (sm.timer <= 0) state.bossSlowMo = null;
    } else if (state.actionSlowMo && state.actionSlowMo.timer > 0) {
      const am = state.actionSlowMo;
      const realDt = simDt;
      am.timer = Math.max(0, am.timer - realDt);
      const maxT = am.maxTimer || 0.40;
      const progress = 1 - am.timer / maxT;
      const minScale = am.minScale || 0.48;
      let slowScale = minScale;
      if (progress > 0.55) {
        const t = Math.min(1, (progress - 0.55) / 0.45);
        slowScale = minScale + (1 - minScale) * (t * t * (3 - 2 * t));
      }
      simDt = realDt * slowScale;
      if (am.timer <= 0) state.actionSlowMo = null;
    }

    state.time += simDt;
    const h = state.hero;

    if (state.bossIntroBanter) {
      state.bossIntroBanter.timer = Math.max(0, (state.bossIntroBanter.timer || 0) - rawDt);
      if (state.bossIntroBanter.timer <= 0) {
        const doneCb = state.bossIntroBanter.onComplete;
        state.bossIntroBanter = null;
        if (typeof doneCb === 'function') doneCb();
      }
    }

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
    if ((h.hurtTimer || 0) > 0) h.hurtTimer = Math.max(0, h.hurtTimer - simDt);
    if ((h.recoilHop || 0) > 0.0005) {
      h.recoilHop *= Math.pow(0.001, simDt);
      if (h.recoilHop < 0.0005) h.recoilHop = 0;
    }
    if (h.guardFlash > 0) h.guardFlash = Math.max(0, h.guardFlash - simDt);
    if (h.attackWindup > 0) h.attackWindup = Math.max(0, h.attackWindup - simDt);
    if (h.attackLunge > 0) h.attackLunge = Math.max(0, h.attackLunge - simDt);
    if (h.attackPoseTimer > 0) h.attackPoseTimer = Math.max(0, h.attackPoseTimer - simDt);
    if (h.finisherPoseTimer > 0) h.finisherPoseTimer = Math.max(0, h.finisherPoseTimer - simDt);
    if (h.blockTimer > 0) h.blockTimer = Math.max(0, h.blockTimer - simDt);
    if ((h.healCastTimer || 0) > 0) h.healCastTimer = Math.max(0, h.healCastTimer - simDt);
    if ((h.sunHealGlowTimer || 0) > 0) h.sunHealGlowTimer = Math.max(0, h.sunHealGlowTimer - simDt);
    if ((h.victoryTimer || 0) > 0) h.victoryTimer = Math.max(0, h.victoryTimer - simDt);
    if ((h.walkDustTimer || 0) > 0) h.walkDustTimer = Math.max(0, h.walkDustTimer - simDt);
    if (h.hpFlashTimer > 0) h.hpFlashTimer = Math.max(0, h.hpFlashTimer - simDt);
    if (h.skillRechargeFlash > 0) h.skillRechargeFlash = Math.max(0, h.skillRechargeFlash - simDt);
    const inShowcaseNow = !!(state.counterTiming && !state.counterTiming.resolved && (state.counterTiming.showcaseTimer || 0) > 0);
    if (!inShowcaseNow) {
      if (h.timingSlowTimer > 0) h.timingSlowTimer = Math.max(0, h.timingSlowTimer - simDt);
      if ((h.timingGentleSlowTimer || 0) > 0) h.timingGentleSlowTimer = Math.max(0, h.timingGentleSlowTimer - simDt);
      if (h.timingWideTimer > 0) h.timingWideTimer = Math.max(0, h.timingWideTimer - simDt);
    }
    if ((state.catchBreathTimer || 0) > 0) state.catchBreathTimer = Math.max(0, state.catchBreathTimer - simDt);
    updateCounterTiming(state, simDt, rawDt);
    if (h.spinTimer > 0) h.spinTimer = Math.max(0, h.spinTimer - simDt);
    if (h.dashTimer > 0) h.dashTimer = Math.max(0, h.dashTimer - simDt);
    if (h.turnSquish > 0) h.turnSquish = Math.max(0, h.turnSquish - simDt * 5.0);
    if (h.landSquash > 0) h.landSquash = Math.max(0, h.landSquash - simDt * 4.2);
    if (h.shieldTimer > 0) h.shieldTimer = Math.max(0, h.shieldTimer - simDt);
    if ((h.thinkingShieldTimer || 0) > 0) h.thinkingShieldTimer = Math.max(0, h.thinkingShieldTimer - simDt);
    if (h.safeSpawnTimer > 0) h.safeSpawnTimer = Math.max(0, h.safeSpawnTimer - simDt);
    if (state.goShieldPopupTimer > 0) state.goShieldPopupTimer = Math.max(0, state.goShieldPopupTimer - simDt);
    if (h.bounceCooldown > 0) h.bounceCooldown = Math.max(0, h.bounceCooldown - simDt);
    if (h.owlCooldown > 0) h.owlCooldown = Math.max(0, h.owlCooldown - simDt);
    if (h.sporeHopTimer > 0) h.sporeHopTimer = Math.max(0, h.sporeHopTimer - simDt);
    if (h.finisherHopTimer > 0) h.finisherHopTimer = Math.max(0, h.finisherHopTimer - simDt);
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
      if (World.clearCombatCamera) World.clearCombatCamera(false);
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
        if (state.pet && dist(state.pet.x, state.pet.y, h.x, h.y) > 0.14) {
          state.pet.x = h.x - h.facing * 0.044;
          state.pet.y = h.y - 0.012;
        }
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
        // Soft duel personal-space guard: never let hero walk on top of the active dueling monster
        const duelMobNow =
          (state.counterTiming && !state.counterTiming.resolved &&
            (state.monsters || []).find((m) => m.alive && m.id === state.counterTiming.monsterId)) ||
          getChargedMonster(state);
        if (duelMobNow && ensureDuelSpacing) {
          ensureDuelSpacing(state, duelMobNow, { instant: true });
        }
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
          } else if (route.stuckTimer > 0.75 && route.repaths >= 4) {
            // Never leave an unreachable auto-route dangling forever; cleanly cancel so manual movement works.
            if (onIslandNow && !World.pointInIsland(route.destX, route.destY)) {
              triggerIslandReturn(state, { x: route.destX, y: route.destY, label: route.label });
              return;
            }
            state.autoRoute = null;
            state.pendingToast = '🧭 Stopped near an edge — use Arrow keys or Joystick to walk around!';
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
        const freq = (h.feverTimer > 0 ? 11.4 : 9.4) * strideBoost;
        h.walkPhase += simDt * freq;
        h.zHeight = 0;

        // Trigger footstep dust + audio exactly at heel-strike peaks (sin(phase) = ±1)
        const curBeat = Math.floor((h.walkPhase + Math.PI * 0.5) / Math.PI);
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

        // Spawn equipped Star Booth Magical Footstep Trail particles while walking
        h.trailSpawnCooldown = Math.max(0, (h.trailSpawnCooldown || 0) - simDt);
        if (h.trailSpawnCooldown <= 0 && typeof window !== 'undefined' && window.StarlightStorage) {
          const equippedTrail = (window.StarlightStorage.getSave().hero || {}).equippedTrail;
          if (equippedTrail) {
            h.trailSpawnCooldown = 0.14;
            if (!Array.isArray(state.footstepTrails)) state.footstepTrails = [];
            state.footstepTrails.push({
              x: h.x - h.facing * 0.012 + (Math.random() - 0.5) * 0.01,
              y: h.y + 0.004 + (Math.random() - 0.5) * 0.006,
              vx: -h.facing * 0.008 + (Math.random() - 0.5) * 0.01,
              vy: -0.014 - Math.random() * 0.012,
              kind: equippedTrail,
              life: 0.72,
              maxLife: 0.72,
              phase: Math.random() * 6.28,
              size: 0.85 + Math.random() * 0.3,
            });
            if (state.footstepTrails.length > 28) {
              state.footstepTrails.splice(0, state.footstepTrails.length - 28);
            }
          }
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
        if (zEvent.event === 'wrong' && !state.autoRoute) {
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
          const totalSt = state.mission.totalStages || 10;
          state.pendingToast = `✨ Mission ${zEvent.stageNumber}/${totalSt} Unlocked at Signpost #${zEvent.zone.number}! Tap GO or walk to a critter when ready!`;
          if (typeof window !== 'undefined' && window.StarlightCoop && window.StarlightCoop.isInCoop && window.StarlightCoop.isInCoop()) {
            window.StarlightCoop.sendZoneUnlock(zEvent.zone.id, state.mission.stageIndex);
          }
          if (callbacks.onZoneUnlocked) callbacks.onZoneUnlocked(zEvent);
        }
      }

      // Giant Bounce Mushroom / Ice Slide Ramp -> Island
      // Only auto-launches when arriving from an explicit Bounce Pad tap (never on accidental walk-by!).
      if (
        h.bounceCooldown <= 0 &&
        World.LANDMARKS.bounceMushroom &&
        state.autoRoute &&
        state.autoRoute.allowBounce
      ) {
        const mb = World.LANDMARKS.bounceMushroom;
        if (dist(h.x, h.y, mb.x, mb.y) <= mb.radius) {
          triggerBounceMushroom(state);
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

      // Footstep dust puffs + Cape & Wing sparkle trails while exploring
      if (Math.hypot(h.vx, h.vy) > 0.08) {
        if ((h.walkDustTimer || 0) <= 0) {
          h.walkDustTimer = 0.24;
          spawnDustPuff(state, h.x - h.facing * 0.012, h.y + 0.004, 1, 0.008);
        }
      }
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

      // Auto-enter Round 2 for 2-round heavy monsters without requiring an extra tap!
      const activeCharged = getChargedMonster(state);
      if (state.pendingAutoEncounter) {
        const pa = state.pendingAutoEncounter;
        const am = (state.monsters || []).find((x) => x.alive && x.id === pa.monsterId) || null;
        if (!am || am.charged || activeCharged) {
          state.pendingAutoEncounter = null;
        } else if (
          !((state.hudTapGuardUntil || 0) > (state.time || 0)) &&
          !(state.counterTiming && !state.counterTiming.resolved) &&
          !state.pendingCounterStart &&
          !state.pendingBlockFinisher &&
          !(state.catchBreathTimer > 0) &&
          !(state.pendingCardDrops && state.pendingCardDrops.length > 0)
        ) {
          pa.timer -= rawDt;
          if (pa.timer <= 0 && (h.blockTimer || 0) <= 0.06 && callbacks.onMonsterEncounter) {
            state.pendingAutoEncounter = null;
            am.engageCooldown = 0;
            h.blockTimer = 0;
            callbacks.onMonsterEncounter(am);
          }
        }
      }

      // Meeting an Uncharged Monster -> Pop the "How many hits?" Question! (No Auto-Hit!)
      if (!activeCharged && !state.pendingAutoEncounter && h.safeSpawnTimer <= 0 && !isEncounterHeld(state) &&
          !((state.hudTapGuardUntil || 0) > (state.time || 0)) &&
          !(state.counterTiming && !state.counterTiming.resolved) &&
          !state.pendingCounterStart &&
          !state.pendingBlockFinisher &&
          !(state.catchBreathTimer > 0) &&
          !((h.blockTimer || 0) > 0) &&
          !(state.pendingCardDrops && state.pendingCardDrops.length > 0) && callbacks.onMonsterEncounter) {
        for (let i = 0; i < state.monsters.length; i++) {
          const m = state.monsters[i];
          if (!m.alive || m.charged || m.finishingFromBlock || m.engageCooldown > 0) continue;
          if (m.isBoss && ((m.counterTurnTimer || 0) > 0 || m.minionShieldActive)) continue;
          const meetRadius = m.isBoss ? 0.088 : 0.066;
          if (dist(h.x, h.y, m.x, m.y) <= meetRadius) {
            if (canAutoChargeMonster(state, m)) {
              autoChargeFromClearingPower(state, m);
              break;
            }
            m.engageCooldown = 2.2;
            callbacks.onMonsterEncounter(m);
            break;
          }
        }
      }
    }

    // Check if the current stage's squad is completely cleared!
    if (state.mission.phase === 'battle' && !(state.bossSlowMo && state.bossSlowMo.timer > 0)) {
      const aliveCount = state.monsters.filter((m) => m.alive).length;
      if (aliveCount === 0) {
        state.engagedMonsterId = null;
        state.clearingCharge = null;
        if (state.devSandboxBoss) {
          if (!state.devSandboxBossCleared) {
            state.devSandboxBossCleared = true;
            collectRemainingLoot(state);
            Audio.levelUp();
            spawnSparkles(state, h.x, h.y, '#ffeb5c', 36, 0.13);
            state.pendingToast = '🏆 Dev Test Boss defeated! Normal mission progress was not changed — tap Exit Test Boss in Dev Lab or reload.';
          }
        } else {
        const res = Missions.onSquadCleared(state.mission);
        if (res.phase === 'clue') {
          collectRemainingLoot(state);
          h.victoryTimer = Math.max(h.victoryTimer || 0, 1.45);
          Audio.starCard();
          spawnSparkles(state, h.x, h.y, '#ffe857', 22, 0.1);
          const clearedStageNum = state.mission.stageIndex + 1;
          const totalSt = state.mission.totalStages || 10;
          const summaryMsg = res.halfTransition
            ? `⭐ Halfway Clear (${clearedStageNum}/${totalSt})! Fresh signposts unlocked — walk to Signpost for ${res.clue.prompt}`
            : `🎉 Mission ${clearedStageNum}/${totalSt} Clear! Next: Walk to Signpost for ${res.clue.prompt}`;
          if (res.halfTransition) {
            spawnSparkles(state, h.x, h.y, '#7bf2ff', 28, 0.13);
          }
          // Non-blocking toast + floating banner only (no Stage 1-4 pop-out modal!)
          state.pendingToast = summaryMsg;
          state.pendingStageSummaryToast = summaryMsg;
          state.pendingStageSummary = null;
          state.stageStats = { critters: 0, coins: 0, cards: 0 };
          if (typeof window !== 'undefined' && window.StarlightCoop && window.StarlightCoop.isHost && window.StarlightCoop.isHost()) {
            window.StarlightCoop.sendWorldSync({ stageIndex: state.mission.stageIndex, phase: 'clue', targetZoneId: state.mission.targetZoneId });
          }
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
          h.victoryTimer = Math.max(h.victoryTimer || 0, 2.2);
          spawnSparkles(state, h.x, h.y, '#ffeb5c', 36, 0.13);
          if (typeof window !== 'undefined' && window.StarlightCoop && window.StarlightCoop.isHost && window.StarlightCoop.isHost()) {
            window.StarlightCoop.sendWorldSync({ stageIndex: state.mission.stageIndex, phase: 'victory', targetZoneId: null });
          }
          if (callbacks.onMissionVictory) callbacks.onMissionVictory(res);
        }
        }
      }
    }

    state.owlNpc.bobPhase += simDt * 2.2;
    updateRemotePlayers(state, simDt);
    updatePet(state, simDt, rawDt);
    updateMonsters(state, simDt);
    updateBossSystems(state, simDt, { createMonster, hitHero, getChargedMonster });

    state.crates.forEach((c) => {
      if (c.hitFlash > 0) c.hitFlash = Math.max(0, c.hitFlash - simDt);
    });

    updateLoots(state, simDt);
    updateStarfall(state, simDt);
    updateBiomeToys(state, simDt);
    if (Array.isArray(state.footstepTrails) && state.footstepTrails.length > 0) {
      for (let i = state.footstepTrails.length - 1; i >= 0; i--) {
        const tr = state.footstepTrails[i];
        tr.life -= simDt;
        tr.x += (tr.vx || 0) * simDt;
        tr.y += (tr.vy || 0) * simDt;
        if (tr.life <= 0) state.footstepTrails.splice(i, 1);
      }
    }
    updateVfx(state, simDt);

    // Phase 1 Close-Up Combat Camera: zoom in on active duel, ease out during Boss skill hazards
    if (World && World.setCombatCamera && World.clearCombatCamera) {
      const ct = state.counterTiming;
      const pc = state.pendingCounterStart;
      const pf = state.pendingBlockFinisher;
      const duelMob =
        (ct && state.monsters.find((m) => m.alive && m.id === ct.monsterId)) ||
        (pc && state.monsters.find((m) => m.alive && m.id === pc.monsterId)) ||
        (pf && state.monsters.find((m) => m.alive && m.id === pf.monsterId)) ||
        getChargedMonster(state) ||
        (state.boss && state.boss.alive && ((state.boss.counterTurnTimer || 0) > 0 || (state.hazards && state.hazards.length > 0)) ? state.boss : null) ||
        ((h.blockTimer || 0) > 0.2 ? state.monsters.find((m) => m.alive && (m.tumbleTimer || 0) > 0) : null) ||
        (state.round2DuelMobId ? state.monsters.find((m) => m.alive && m.id === state.round2DuelMobId && dist(h.x, h.y, m.x, m.y) < 0.24) : null);
      if (duelMob && !(state.catchBreathTimer > 0)) {
        const easeOut = !ct && !!(duelMob.isBoss && ((state.hazards && state.hazards.length > 0) || (duelMob.counterTurnTimer || 0) > 0));
        World.setCombatCamera({
          heroX: h.x,
          heroY: h.y,
          targetX: duelMob.x,
          targetY: duelMob.y,
          easeOut,
        });
      } else {
        World.clearCombatCamera(false);
      }
    }
  }

  function updatePet(state, simDt, dtReal) {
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
    const assist = p.assist;
    const assistDt = Math.max(simDt, (typeof dtReal === 'number' ? dtReal : simDt) * 0.9);
    if (assist) {
      const targetMob = (state.monsters || []).find((m) => m.id === assist.monsterId) || null;
      const mobStillAlive = !!(targetMob && targetMob.alive && !targetMob.finishingFromBlock);

      if (assist.phase === 'delay') {
        if (!mobStillAlive) {
          p.assist = null;
          p.happyFlipTimer = Math.max(p.happyFlipTimer || 0, 0.52);
        } else {
          assist.timer -= assistDt;
          // Stay poised and perk up slightly before dashing out
          p.facing = targetMob.x >= p.x ? 1 : -1;
          p.zHeight = Math.max(p.zHeight, 0.036);
          if (assist.timer <= 0) {
            assist.phase = 'dash';
            assist.timer = 0.34;
            assist.trailTimer = 0;
          }
        }
      } else if (assist.phase === 'dash') {
        if (!mobStillAlive) {
          // Monster defeated before arrival -> cheerful victory hop instead of hitting empty air!
          p.assist = null;
          p.happyFlipTimer = Math.max(p.happyFlipTimer || 0, 0.52);
        } else {
          assist.timer -= assistDt;
          goalX = targetMob.x + assist.flankSide * 0.046;
          goalY = targetMob.y + (assist.flankYOffset || -0.014);
          spd = 0.96;
          p.zHeight = Math.max(p.zHeight, 0.052);
          p.facing = targetMob.x >= p.x ? 1 : -1;

          // Bright glowing speed-trail sparkles so the pet's dash is unmistakable!
          assist.trailTimer = (assist.trailTimer || 0) - assistDt;
          if (assist.trailTimer <= 0) {
            assist.trailTimer = 0.026;
            state.particles.push({
              x: p.x,
              y: p.y - p.zHeight * 0.45,
              vx: (Math.random() - 0.5) * 0.014,
              vy: -0.012 - Math.random() * 0.01,
              color: assist.col || '#78eaff',
              size: 4.4,
              life: 0.34,
              maxLife: 0.34,
            });
          }

          const dToGoal = Math.hypot(goalX - p.x, goalY - p.y);
          if (dToGoal <= 0.026 || assist.timer <= 0) {
            if (combat && combat.spawnPetStrikeImpact) {
              combat.spawnPetStrikeImpact(state, targetMob, assist);
            }
            assist.phase = 'strike';
            assist.timer = 0.50;
          }
        }
      } else if (assist.phase === 'strike') {
        assist.timer -= assistDt;
        if (mobStillAlive) {
          goalX = targetMob.x + assist.flankSide * 0.044;
          goalY = targetMob.y + (assist.flankYOffset || -0.014);
          spd = 0.32;
          p.facing = targetMob.x >= p.x ? 1 : -1;
          p.zHeight = Math.max(p.zHeight, 0.044);
        }
        if (!mobStillAlive || assist.timer <= 0) {
          assist.phase = 'return';
          assist.timer = 0.34;
        }
      } else if (assist.phase === 'return') {
        assist.timer -= assistDt;
        goalX = h.x - h.facing * 0.044;
        goalY = h.y - 0.018;
        spd = 0.44;
        if (Math.hypot(goalX - p.x, goalY - p.y) <= 0.02 || assist.timer <= 0) {
          p.assist = null;
        }
      }
    }

    if (goalX == null) {
      if (h.bounceArc) {
        goalX = h.x - h.facing * 0.04;
        goalY = h.y - 0.012;
        spd = 0.95;
        p.zHeight = Math.max(p.zHeight, (h.zHeight || 0) + 0.022);
      } else if (p.attackTimer > 0.14 && p.attackTargetX != null) {
        // Swoop forward toward the monster during Finisher / Co-op Pet Battle Assist!
        goalX = h.x + (p.attackTargetX - h.x) * 0.72;
        goalY = h.y + (p.attackTargetY - h.y) * 0.72 - 0.018;
        spd = 0.42;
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
    }

    const dx = goalX - p.x;
    const dy = goalY - p.y;
    const d = Math.hypot(dx, dy);
    const moveDt = p.assist ? assistDt : simDt;
    if (d > 0.006) {
      const step = Math.min(d, spd * moveDt);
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

  function triggerBounceMushroom(state) {
    if (!state || !state.hero || !World.LANDMARKS.bounceMushroom) return false;
    const h = state.hero;
    if (h.bounceArc || h.bounceCooldown > 0) return false;
    const mb = World.LANDMARKS.bounceMushroom;
    if (World.clearCombatCamera) World.clearCombatCamera(true);
    if (World.clearCinematicZoom) World.clearCinematicZoom();
    state.autoRoute = null;
    state.chestPausedHold = false;
    Audio.bounceLaunch();
    addBurst(state, mb.x, mb.y, 'bounce', 0.08);
    addPopup(state, mb.x, mb.y - 0.045, mb.popup || 'BOING!! 🍄✨', '#ffef6b', 1.35);
    startBounceArc(h, mb.target.x, mb.target.y, mb.peakZ || 0.22, mb.duration || 1.25, () => {
      state.pendingToast = mb.landToast || '🏝️ Landed on River Island! Unlock the Bonus Math Chest!';
    });
    return true;
  }

  function isPlayerSafeFromBump(state) {
    if (!state || !state.hero) return true;
    const h = state.hero;
    if (h.bounceArc || h.safeSpawnTimer > 0) return true;
    if (h.isThinking || (h.thinkingShieldTimer || 0) > 0) return true;
    if (isEncounterHeld(state)) return true;
    if (state.pendingAutoEncounter) return true;
    if (state.autoRoute || (state.time || 0) < (state.goShieldUntil || 0)) return true;
    if (state.pendingCardDrops && state.pendingCardDrops.length > 0) return true;
    if (state.bossIntroBanter) return true;
    if ((state.counterTiming && !state.counterTiming.resolved) || state.pendingCounterStart || state.pendingBlockFinisher) return true;
    if ((h.idleSafeTimer || 0) >= 1.8) return true;
    if ((state.monsters || []).some((m) => m.alive && m.pausedProblem)) return true;
    return false;
  }

  function updateMonsters(state, simDt) {
    const h = state.hero;
    const activeCharged = getChargedMonster(state);
    const activeCounter = state.counterTiming && !state.counterTiming.resolved ? state.counterTiming : null;
    const activeShowcase = !!(activeCounter && (activeCounter.showcaseTimer || 0) > 0);
    const activeBlockFinish = !!state.pendingBlockFinisher;
    const activeIntroBanter = !!state.bossIntroBanter;
    const bumpSafe = isPlayerSafeFromBump(state);

    for (let i = 0; i < state.monsters.length; i++) {
      const m = state.monsters[i];
      if (!m.alive) continue;

      if (m.hitFlash > 0) m.hitFlash = Math.max(0, m.hitFlash - simDt);
      if (m.hitSquash > 0) m.hitSquash = Math.max(0, m.hitSquash - simDt * 2.6);
      if (m.turnSquish > 0) m.turnSquish = Math.max(0, m.turnSquish - simDt * 5);
      if (Math.abs(m.hitTilt || 0) > 0.001) {
        m.hitTilt *= Math.pow(0.002, simDt);
        if (Math.abs(m.hitTilt) < 0.002) m.hitTilt = 0;
      }
      if ((m.tumbleTimer || 0) > 0) {
        m.tumbleTimer = Math.max(0, m.tumbleTimer - simDt);
      }
      if ((m.dizzyTimer || 0) > 0) {
        m.dizzyTimer = Math.max(0, m.dizzyTimer - simDt);
      }
      if ((m.recoilHop || 0) > 0.0005) {
        m.recoilHop *= Math.pow(0.001, simDt);
        if (m.recoilHop < 0.0005) m.recoilHop = 0;
      }
      if (Math.abs(m.tugOffsetX || 0) > 0.0005) {
        m.tugOffsetX *= Math.pow(0.0008, simDt);
        if (Math.abs(m.tugOffsetX) < 0.0005) m.tugOffsetX = 0;
      }
      if (m.atkCooldown > 0) m.atkCooldown = Math.max(0, m.atkCooldown - simDt);
      if (m.engageCooldown > 0) m.engageCooldown = Math.max(0, m.engageCooldown - simDt);
      if (!activeShowcase) {
        if (m.slowTimer > 0) {
          m.slowTimer = Math.max(0, m.slowTimer - simDt);
          if (m.slowTimer <= 0) m.slowKind = null;
        }
        const wasStunned = (m.stunTimer || 0) > 0;
        if (wasStunned) {
          m.stunTimer = Math.max(0, m.stunTimer - simDt);
          if (m.stunTimer <= 0 && m.chargeState === 'dizzy') {
            m.chargeState = 'idle';
            m.chargeTimer = 3.0;
          }
        }
      }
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

      const isFlyingMob = m.type === 'cave_bat' || m.type === 'baby_wyvern' || m.type === 'firefly';
      const hoverZ = isFlyingMob ? 0.026 + Math.sin((state.time || 0) * 4.2 + m.id) * 0.009 : 0;

      if (m.finishingFromBlock) {
        m.animPhase += simDt * 3.0;
        continue;
      }

      if (activeIntroBanter) {
        if (isFlyingMob) m.zHeight = hoverZ;
        m.facing = h.x >= m.x ? 1 : -1;
        m.animPhase += simDt * 3.0;
        continue;
      }

      if (activeShowcase) {
        if (isFlyingMob) m.zHeight = hoverZ;
        if (activeCounter && m.id === activeCounter.monsterId && ensureDuelSpacing) {
          ensureDuelSpacing(state, m, { instant: false, dt: simDt });
          m.facing = h.x >= m.x ? 1 : -1;
        }
        m.animPhase += simDt * 3.0;
        continue;
      }

      // While the Timing Bar Counter (BLOCK!) is active, keep the dueling monster poised in its
      // _atk wind-up synced to the timing needle and keep all sibling monsters calm — never deal world damage!
      if (activeCounter) {
        if (isFlyingMob) m.zHeight = hoverZ;
        if (m.id === activeCounter.monsterId) {
          if (ensureDuelSpacing) ensureDuelSpacing(state, m, { instant: false, dt: simDt });
          m.facing = h.x >= m.x ? 1 : -1;
          m.atkState = 'windup';
          m.atkMode = 'clash';
          const u = Math.max(0, Math.min(1, activeCounter.progress || 0));
          const ease = 1 - Math.pow(1 - u, 2);
          m.lungeX = -m.facing * 0.012 * ease;
          m.lungeY = 0;
          m.atkScaleX = 1 + 0.14 * ease;
          m.atkScaleY = 1 - 0.12 * ease;
          m.atkRot = -0.14 * m.facing * ease;
          m.animPhase += simDt * 5.0;
        } else {
          if ((m.atkState && m.atkState !== 'idle') || (m.pendingClashTimer || 0) > 0) {
            cancelMonsterAttack(m);
          }
          m.animPhase += simDt * 3.0;
        }
        continue;
      }

      if (activeBlockFinish) {
        if (isFlyingMob) m.zHeight = hoverZ;
        if ((m.atkState && m.atkState !== 'idle') || (m.pendingClashTimer || 0) > 0) {
          cancelMonsterAttack(m);
        }
        m.animPhase += simDt * 3.0;
        continue;
      }

      // While a monster is charged and awaiting the child's manual HIT! taps, it stays poised
      // (and Medium/Heavy/Boss monsters can trigger their interactive Back-and-Forth Clash!)
      if (m.charged) {
        if (isFlyingMob) m.zHeight = hoverZ;
        if (m.atkState && m.atkState !== 'idle' && m.atkMode === 'world') {
          cancelMonsterAttack(m);
        }
        if ((m.pendingClashTimer || 0) > 0) {
          m.pendingClashTimer = Math.max(0, m.pendingClashTimer - simDt);
          if (m.pendingClashTimer <= 0 && (!m.atkState || m.atkState === 'idle')) {
            if (startMonsterAttack(state, m, h, { mode: 'clash' })) {
              m.clashesUsed = (m.clashesUsed || 0) + 1;
            } else {
              m.pendingClashTimer = 0.08;
            }
          }
        } else if (m.atkState && m.atkState !== 'idle') {
          updateMonsterAttack(state, m, simDt, hitHero, bumpSafe, activeCharged);
        } else {
          m.facing = h.x >= m.x ? 1 : -1;
        }
        m.animPhase += simDt * 4.5;
        continue;
      }

      // Also keep sibling monsters calm and respectful while child is tapping HIT! on another monster
      if (activeCharged) {
        if (isFlyingMob) m.zHeight = hoverZ;
        if ((m.atkState && m.atkState !== 'idle') || (m.pendingClashTimer || 0) > 0) {
          cancelMonsterAttack(m);
        }
        m.animPhase += simDt * 3.0;
        continue;
      }

      // Boss stays poised during its invulnerable _skill counter-turn
      if (m.isBoss && (m.counterTurnTimer || 0) > 0) {
        if (m.atkState && m.atkState !== 'idle') cancelMonsterAttack(m);
        m.facing = h.x >= m.x ? 1 : -1;
        m.animPhase += simDt * 5.0;
        m.zHeight *= Math.pow(0.05, simDt);
        continue;
      }

      if (m.stunTimer > 0) {
        if (m.atkState && m.atkState !== 'idle') cancelMonsterAttack(m);
        m.animPhase += simDt * 7;
        continue;
      }

      if (m.atkState && m.atkState !== 'idle') {
        if (updateMonsterAttack(state, m, simDt, hitHero, bumpSafe, activeCharged)) {
          continue;
        }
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
            if (m.isBoss) setBossPose(m, 'atk', 0.85, true);
            spawnDustPuff(state, m.x, m.y, 3, 0.015);
            spawnMonsterAttackVfx(state, m, m.x + m.chargeDirX * 0.03, m.y + m.chargeDirY * 0.02);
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
        m.zHeight = isFlyingMob
          ? hoverZ
          : m.behavior === 'hop'
          ? Math.abs(Math.sin(m.animPhase)) * 0.018
          : 0;
      } else {
        m.zHeight = isFlyingMob ? hoverZ : m.zHeight * 0.85;
      }

      const triggerR = m.isBoss ? 0.068 : 0.052;
      if (!bumpSafe && !h.bounceArc && dHero < triggerR && m.atkCooldown <= 0 && (!m.atkState || m.atkState === 'idle') && m.chargeState === 'idle') {
        startMonsterAttack(state, m, h, { mode: 'world' });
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

  const applyCoopBossSync = (state, pkt) => applyBossSyncInner(state, pkt, { createMonster });

  function hitHero(state, dmg, sourceMonster, opts) {
    const h = state.hero;
    const o = opts || {};
    if (h.bounceArc || h.safeSpawnTimer > 0) return;
    if (h.isThinking || (h.thinkingShieldTimer || 0) > 0) return;
    // Pause / menu / idle / pending-card safety: kids never lose HP while paused,
    // reading menus/cards, or standing idle.
    if (
      (!o.bypassEncounterHold && isEncounterHeld(state)) ||
      (!o.bypassEncounterHold && (h.idleSafeTimer || 0) >= 1.8) ||
      (!o.fromDuelCounter && ((state.counterTiming && !state.counterTiming.resolved) || state.pendingCounterStart || state.pendingBlockFinisher)) ||
      (!o.fromDuelCounter && state.pendingCardDrops && state.pendingCardDrops.length > 0) ||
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
    if (sourceMonster && sourceMonster.isBoss && !o.isHazard && !o.fromMonsterStrike) {
      setBossPose(sourceMonster, 'atk', 0.4);
    }
    // Star Knight's Star Guard bubble also blocks open-world / hazard hits cleanly, bursting
    // into a bright Golden Counter-Spark and awarding +1 bonus coin!
    if ((h.autoBlockCharges || 0) > 0 && !o.fromDuelCounter) {
      h.autoBlockCharges -= 1;
      h.blockDuration = 0.72;
      h.blockTimer = 0.72;
      const mx = sourceMonster ? (h.x + sourceMonster.x) * 0.5 : h.x + (h.facing || 1) * 0.03;
      const my = sourceMonster ? (h.y + sourceMonster.y) * 0.5 : h.y - 0.02;
      if (!Array.isArray(state.classEffects)) state.classEffects = [];
      state.classEffects.push({
        kind: 'star_guard_burst',
        sx: h.x,
        sy: h.y - 0.03,
        tx: mx,
        ty: my - 0.02,
        delay: 0,
        life: 0.74,
        maxLife: 0.74,
      });
      spawnSparkles(state, h.x, h.y - 0.03, '#ffe44d', 24, 0.13);
      spawnSparkles(state, mx, my - 0.02, '#fff8c2', 14, 0.10);
      awardCoins(state, 1, 'star_guard');
      if (Audio && Audio.shieldBlock) Audio.shieldBlock();
      else if (Audio && Audio.critFanfare) Audio.critFanfare();
      if (World && World.triggerShake) World.triggerShake(6.5, 0.22);
      addPopup(state, h.x, h.y - 0.095, '🛡️ STAR GUARD! +1🪙', '#ffe85c', 1.24);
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
    let emberGuarded = false;
    if ((h.emberGuardPct || 0) > 0) {
      const egPct = Math.min(80, Math.max(0, Number(h.emberGuardPct) || 0)) / 100;
      finalDmg = Math.max(1, Math.round(finalDmg * (1 - egPct)));
      h.emberGuardPct = 0;
      emberGuarded = true;
      spawnSparkles(state, h.x, h.y - 0.03, '#ff9f43', 14, 0.08);
      addPopup(state, h.x, h.y - 0.105, '🔥 EMBER GUARD!', '#ffb347', 1.15);
    }
    const canCatchBreath = !!(o.fromDuelCounter || o.isHazard);
    const hpBefore = h.hp;
    h.hp = canCatchBreath ? Math.max(0, h.hp - finalDmg) : Math.max(1, h.hp - finalDmg);
    const actualLoss = Math.max(0, Math.round(hpBefore - h.hp));
    const isBigHit = !!(o.fromDuelCounter || o.isHazard || (sourceMonster && sourceMonster.isBoss));
    const hurtDur = isBigHit ? 0.82 : 0.56;
    h.attackPoseTimer = 0;
    h.finisherPoseTimer = 0;
    h.attackWindup = 0;
    h.attackLunge = 0;
    h.hurtDuration = hurtDur;
    h.hurtTimer = hurtDur;
    h.hurtDir = sourceMonster ? (h.x >= sourceMonster.x ? 1 : -1) : -(h.facing || 1);
    h.recoilHop = isBigHit ? 0.028 : 0.016;
    h.hitFlash = isBigHit ? 0.36 : 0.26;
    h.hpFlashTimer = isBigHit ? 0.65 : 0.50;
    if (sourceMonster && !h.bounceArc && World && World.resolveMovement) {
      const kdx = h.x - sourceMonster.x;
      const kdy = h.y - sourceMonster.y;
      const kd = Math.hypot(kdx, kdy);
      const kux = kd > 0.004 ? kdx / kd : h.hurtDir;
      const kuy = kd > 0.004 ? (kdy / kd) * 0.45 : 0;
      const pushAmt = isBigHit ? 0.036 : 0.018;
      const pushedHero = World.resolveMovement(h.x, h.y, h.x + kux * pushAmt, h.y + kuy * pushAmt, 0.009);
      h.x = pushedHero.x;
      h.y = pushedHero.y;
    }
    if (blocked > 0) {
      h.guardFlash = 0.38;
      spawnSparkles(state, h.x, h.y - 0.02, '#8ef5ff', 8, 0.06);
    }
    addBurst(state, h.x, h.y - 0.012, 'hit', isBigHit ? 0.13 : 0.085);
    spawnSparkles(state, h.x, h.y - 0.018, blocked > 0 ? '#8ef5ff' : '#ff8a5c', isBigHit ? 16 : 9, isBigHit ? 0.095 : 0.065);
    if (World && World.triggerShake) World.triggerShake(isBigHit ? 7.5 : 4.0, isBigHit ? 0.24 : 0.14);
    if (isBigHit) {
      state.hitStopTimer = Math.max(state.hitStopTimer || 0, 0.085);
    }
    Audio.hitPop();
    const bumpName = o.label || (sourceMonster && sourceMonster.name ? `${sourceMonster.name} hit! ` : 'Critter bump! ');
    const dmgLabel = actualLoss <= 0
      ? `🛡️ ${bumpName}Held at 1 HP!`
      : blocked > 0
      ? `🛡️ ${bumpName}-${actualLoss} HP (-${blocked} Blocked)`
      : `💥 ${bumpName}-${actualLoss} HP`;
    addPopup(state, h.x, h.y - 0.048, dmgLabel, blocked > 0 ? '#9be8ff' : '#ff7878', blocked > 0 ? 1.08 : 1.05);

    if (canCatchBreath && h.hp <= 0) {
      triggerCatchYourBreath(state, sourceMonster);
    }
  }

  function triggerCatchYourBreath(state, sourceMonster) {
    if (!state || !state.hero) return;
    const h = state.hero;
    h.hp = h.maxHp;
    h.shieldTimer = 3.0;
    h.hitFlash = 0.35;
    state.catchBreathTimer = 1.6;
    state.counterTiming = null;
    state.pendingCounterStart = null;
    state.actionSlowMo = null;
    state.pendingBlockFinisher = null;
    state.hazards = [];
    state.round2DuelMobId = null;
    state.engagedMonsterId = null;
    if (World && World.clearCombatCamera) World.clearCombatCamera(false);
    if (World && World.clearCinematicZoom) World.clearCinematicZoom(false);

    const Coop = typeof window !== 'undefined' ? window.StarlightCoop : null;
    const inCoop = !!(Coop && Coop.isInCoop && Coop.isInCoop());
    if (!inCoop && sourceMonster && sourceMonster.alive) {
      sourceMonster.hp = sourceMonster.maxHp;
      sourceMonster.charged = false;
      sourceMonster.sliverFinish = false;
      sourceMonster.monsterRound = 1;
      sourceMonster.hitsDone = 0;
      sourceMonster.tumbleTimer = 0;
      cancelMonsterAttack(sourceMonster);
      if (sourceMonster.isBoss) {
        sourceMonster.bossPhase = 1;
        sourceMonster.shieldActive = true;
        sourceMonster.counterTurnTimer = 0;
        sourceMonster.minionsSummoned = false;
        sourceMonster.minionShieldActive = false;
        state.monsters = (state.monsters || []).filter((x) => x.isBoss || x.id === sourceMonster.id);
      }
      setEncounterHold(state);
    }

    addBurst(state, h.x, h.y, 'heal', 0.14);
    spawnSparkles(state, h.x, h.y, '#7aff95', 22, 0.12);
    addPopup(state, h.x, h.y - 0.085, '💫 Catch Your Breath! Try this fight again!', '#7aff95', 1.32, { banner: true });
    state.pendingToast = '💫 Catch Your Breath! Sparky refilled your HP — try this fight again!';
    if (Audio && Audio.apple) Audio.apple();
  }

  function updateLoots(state, simDt) {
    const h = state.hero;
    const hc = getActiveHeroClass();
    const cardPerk = h.cardPerk || getEquippedCardPerk();
    const evoMagnet = (h.evolution && h.evolution.magnetBonus) || 0;
    const magnetRadius = (hc.magnetRadius || 0.15) + ((cardPerk && cardPerk.magnetBonus) || 0) + evoMagnet;
    for (let i = state.loots.length - 1; i >= 0; i--) {
      const l = state.loots[i];
      if ((l.delay || 0) > 0) {
        l.delay = Math.max(0, l.delay - simDt);
        continue;
      }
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
            awardXp(state, 10 * l.value);
            Audio.starCard();
            addPopup(state, h.x, h.y - 0.11, `+${l.value} ⭐ Star Card!`, '#fff078', 1.15, { preferHigh: true, banner: true });
          }
          state.loots.splice(i, 1);
          continue;
        }
        l.x += (dx / d) * 0.62 * simDt;
        l.y += (dy / d) * 0.62 * simDt;
      }
    }
  }

  /* ===================== WORLD RENDERING ===================== */

  function drawAnimatedSprite(ctx, key, nx, ny, baseSizePx, opts = {}) {
    let drawKey = key;
    let img = Assets.get(drawKey);
    if (!img) {
      if (typeof drawKey === 'string' && drawKey.startsWith('hero_')) {
        if (Assets.loadKeys) Assets.loadKeys([drawKey]);
        drawKey = 'hero_swordsman';
        img = Assets.get(drawKey);
      } else if (typeof drawKey === 'string' && drawKey.startsWith('pet_')) {
        if (Assets.loadKeys) Assets.loadKeys([drawKey]);
        drawKey = 'pet_dragon';
        img = Assets.get(drawKey);
      }
    }
    if (!img) return null;
    const anchor = Assets.getAnchor(drawKey);
    const scale = World.getScale();
    const pos = World.worldToScreen(nx, ny);
    const size = baseSizePx * scale;
    const zPx = (opts.zHeight || 0) * World.camera.mapH;

    if (!opts.noShadow) {
      const shRx = size * (opts.shadowWidth || 0.34);
      const shRy = size * (opts.shadowHeight || 0.13);
      if (World.drawEntityShadow) {
        World.drawEntityShadow(ctx, pos.x, pos.y, shRx, shRy, scale, opts.zHeight || 0, opts.alpha);
      } else {
        const shadowFactor = Math.max(0.32, 1 - (opts.zHeight || 0) * 3.8);
        ctx.save();
        ctx.fillStyle = `rgba(22, 34, 18, ${(0.34 * shadowFactor).toFixed(2)})`;
        ctx.beginPath();
        ctx.ellipse(pos.x, pos.y + 2 * scale, shRx * shadowFactor, shRy * shadowFactor, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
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
      const flashImg = Assets.getWhiteFlash(drawKey);
      if (flashImg) {
        ctx.globalAlpha = Math.min(0.85, opts.hitFlash * 6);
        ctx.drawImage(flashImg, drawX, drawY, size, size);
      }
    }
    ctx.restore();

    return { pos, size, zPx, scale };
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

  function getCanvasLabelBounds() {
    const w = (World.camera && World.camera.canvasW) || 1280;
    const h = (World.camera && World.camera.canvasH) || 720;
    const compact = h < 500 || w < 860;
    let safeTop = compact ? 52 : 84;
    if (typeof document !== 'undefined') {
      const plaque = document.getElementById('missionPlaque');
      if (plaque && !plaque.classList.contains('hidden')) {
        const pr = plaque.getBoundingClientRect();
        if (pr && pr.bottom > 0) safeTop = Math.max(safeTop, Math.round(pr.bottom + 8));
      }
      const bossHud = document.getElementById('bossHud');
      if (bossHud && !bossHud.classList.contains('hidden')) {
        const br = bossHud.getBoundingClientRect();
        if (br && br.bottom > 0) safeTop = Math.max(safeTop, Math.round(br.bottom + 8));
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
    const gapX = 14;
    const gapY = 8;

    const findBlocker = (testX, testY) => {
      const l = testX - boxW * 0.5 - gapX * 0.5;
      const r = testX + boxW * 0.5 + gapX * 0.5;
      const t = testY - boxH * 0.5 - gapY * 0.5;
      const b = testY + boxH * 0.5 + gapY * 0.5;
      for (let i = 0; i < placedRects.length; i++) {
        const o = placedRects[i];
        if (l < o.r && r > o.l && t < o.b && b > o.t) return o;
      }
      return null;
    };

    const overlaps = (testX, testY) => !!findBlocker(testX, testY);

    let chosenX = x;
    if (overlaps(x, y)) {
      const step = boxH + gapY;
      const dir1 = preferDown ? 1 : -1;
      const dir2 = -dir1;
      let found = false;
      for (let k = 1; k <= 10; k++) {
        const y1 = y + dir1 * k * step;
        if (y1 >= minY && y1 <= maxY && !overlaps(x, y1)) {
          y = y1;
          found = true;
          break;
        }
        const y2 = y + dir2 * k * step;
        if (y2 >= minY && y2 <= maxY && !overlaps(x, y2)) {
          y = y2;
          found = true;
          break;
        }
      }
      if (!found) {
        // Search clean non-overlapping horizontal lanes across rows, snapping clearly past blockers
        const rowCandidates = [y];
        for (let k = 1; k <= 6; k++) {
          const y1 = y + dir1 * k * step;
          if (y1 >= minY && y1 <= maxY) rowCandidates.push(y1);
          const y2 = y + dir2 * k * step;
          if (y2 >= minY && y2 <= maxY) rowCandidates.push(y2);
        }
        for (let ri = 0; ri < rowCandidates.length && !found; ri++) {
          const ry = rowCandidates[ri];
          const blocker = findBlocker(x, ry);
          const xCandidates = [];
          if (blocker) {
            xCandidates.push(blocker.l - gapX - boxW * 0.5);
            xCandidates.push(blocker.r + gapX + boxW * 0.5);
          }
          const shiftX = Math.max(64, boxW * 0.62 + gapX);
          xCandidates.push(x - shiftX, x + shiftX, minX, maxX);
          for (let ci = 0; ci < xCandidates.length; ci++) {
            const tx = Math.max(minX, Math.min(maxX, xCandidates[ci]));
            if (!overlaps(tx, ry)) {
              chosenX = tx;
              y = ry;
              found = true;
              break;
            }
          }
        }
        if (!found) {
          y = Math.max(minY, Math.min(maxY, y));
        }
      }
    }

    const rect = {
      l: chosenX - boxW * 0.5,
      r: chosenX + boxW * 0.5,
      t: y - boxH * 0.5,
      b: y + boxH * 0.5,
    };
    placedRects.push(rect);
    return { x: chosenX, y, rect };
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
    // Reserve bottom-left joystick zone and top-left hero HUD so canvas pills never stack on them.
    placedLabels.push({
      l: 0,
      r: labelBounds.compact ? 148 : 172,
      t: labelBounds.h - (labelBounds.compact ? 136 : 166),
      b: labelBounds.h,
    });
    let topLeftR = labelBounds.compact ? 236 : 338;
    let topLeftB = labelBounds.compact ? 106 : 192;
    if (typeof document !== 'undefined') {
      const tlEl = document.querySelector('.hud-top-left');
      if (tlEl && typeof tlEl.getBoundingClientRect === 'function') {
        const tlr = tlEl.getBoundingClientRect();
        if (tlr && tlr.width > 0 && tlr.height > 0) {
          topLeftR = Math.max(topLeftR, Math.ceil(tlr.right + 10));
          topLeftB = Math.max(topLeftB, Math.ceil(tlr.bottom + 8));
        }
      }
    }
    placedLabels.push({
      l: 0,
      r: topLeftR,
      t: 0,
      b: topLeftB,
    });
    // Reserve bottom-right action/HIT cluster so reward popups never clip or overlap buttons.
    placedLabels.push({
      l: labelBounds.w - (labelBounds.compact ? 186 : 230),
      r: labelBounds.w,
      t: labelBounds.h - (labelBounds.compact ? 116 : 148),
      b: labelBounds.h,
    });
    // Reserve live DOM HUD bars (Mission Plaque & Dev Lab pill) so SMASH/combat labels never overlap them.
    if (typeof document !== 'undefined') {
      ['#missionPlaque', '#devLabBtn', '#hudDevLabBtn', '.hud-dev-btn'].forEach((sel) => {
        const el = document.querySelector(sel);
        if (!el || typeof el.getBoundingClientRect !== 'function') return;
        const r = el.getBoundingClientRect();
        if (r && r.width > 0 && r.height > 0) {
          placedLabels.push({
            l: Math.floor(r.left - 8),
            r: Math.ceil(r.right + 8),
            t: Math.floor(r.top - 6),
            b: Math.ceil(r.bottom + 6),
          });
        }
      });
    }
    // Reserve visible mission signpost rects so Meet/Star Buddy/ROAR/coin labels never overlap them.
    if (World.getLastSignpostRects) {
      const signRects = World.getLastSignpostRects();
      for (let s = 0; s < signRects.length; s++) placedLabels.push(signRects[s]);
    }
    // Reserve visible interactive pad labels (BOUNCE! / ICE SLIDE! / HOP BACK / SLIDE BACK).
    if (World.getLastPadLabelRects) {
      const padRects = World.getLastPadLabelRects();
      for (let p = 0; p < padRects.length; p++) placedLabels.push(padRects[p]);
    } else if (World.LANDMARKS && World.LANDMARKS.islandReturnPad) {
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
    // Reserve the Hero's live body rect so combat pills (Tap FIGHT!, boss taunt, FINISH!) don't cover the hero.
    if (state && state.hero) {
      const hpos = World.worldToScreen(state.hero.x, state.hero.y);
      if (hpos.x >= -24 && hpos.x <= labelBounds.w + 24 && hpos.y >= 24 && hpos.y <= labelBounds.h + 24) {
        placedLabels.push({
          l: hpos.x - 34 * scale,
          r: hpos.x + 34 * scale,
          t: hpos.y - 74 * scale,
          b: hpos.y + 6 * scale,
        });
      }
    }
    const isEntityOnScreen = (pos) =>
      pos && pos.x >= -24 && pos.x <= labelBounds.w + 24 && pos.y >= 24 && pos.y <= labelBounds.h + 24;
    drawPreEntityVfx(ctx, state);
    if (drawHeroFootstepTrail) drawHeroFootstepTrail(ctx, state);
    drawBossHazards(ctx, state, scale);

    const renderList = [];
    const deferredLabels = [];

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
          deferredLabels.push(() => drawClampedPillLabel(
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
          ));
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
      if ((l.delay || 0) > 0) return;
      renderList.push({ y: l.y, draw: () => drawLoot(ctx, l, state) });
    });

    // Monsters & Boss
    state.monsters.forEach((m) => {
      if (!m.alive) return;
      let sortY = m.y + (m.atkState === 'strike' ? 0.025 : 0);
      if (state.hero && !state.hero.bounceArc) {
        const hdx = Math.abs(state.hero.x - m.x);
        const hdy = m.y - state.hero.y;
        if (m.isBoss && hdx < 0.17 && hdy >= 0 && hdy <= 0.15) {
          sortY = Math.min(sortY, state.hero.y - 0.008);
        } else if (!m.isBoss && m.atkState !== 'strike' && hdx < 0.085 && hdy >= 0 && hdy <= 0.075) {
          sortY = Math.min(sortY, state.hero.y - 0.006);
        }
      }
      renderList.push({
        y: sortY,
        draw: () => {
          const basePos = World.worldToScreen(m.x, m.y);
          const mobDepth = World.getDepthScale ? World.getDepthScale(m.y) : 1;
          const ringScale = scale * mobDepth;

          // Golden "Wanted" Critter shimmering aura underneath!
          if (m.isGoldenWanted) {
            const gp = 0.5 + 0.5 * Math.sin(state.time * 6 + m.id);
            ctx.save();
            ctx.fillStyle = `rgba(255, 224, 72, ${(0.22 + gp * 0.12).toFixed(2)})`;
            ctx.beginPath();
            ctx.ellipse(basePos.x, basePos.y - 14 * ringScale, (36 + gp * 5) * ringScale, (26 + gp * 4) * ringScale, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = `rgba(255, 214, 48, ${(0.78 + gp * 0.22).toFixed(2)})`;
            ctx.lineWidth = 3.2 * ringScale;
            ctx.beginPath();
            ctx.ellipse(basePos.x, basePos.y + 2 * ringScale, (33 + gp * 5) * ringScale, (17 + gp * 2.5) * ringScale, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }

          // Pale frost chill ring when slowed (source-over, crisp #4c2b1a rim!)
          if (m.slowTimer > 0) {
            const fp = 0.5 + 0.5 * Math.sin(state.time * 7 + m.id);
            ctx.save();
            ctx.strokeStyle = '#4c2b1a';
            ctx.lineWidth = 4.8 * ringScale;
            ctx.beginPath();
            ctx.ellipse(basePos.x, basePos.y + 2 * ringScale, (31 + fp * 3) * ringScale, (16 + fp * 1.5) * ringScale, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.strokeStyle = '#8ef4ff';
            ctx.lineWidth = 2.6 * ringScale;
            ctx.stroke();
            ctx.restore();
          }

          // Pulsing amber-gold Clash warning ring during interactive mid-combo Clash windup!
          if (m.atkState === 'windup' && m.atkMode === 'clash') {
            const cp = 0.5 + 0.5 * Math.sin(state.time * 16);
            ctx.save();
            ctx.fillStyle = `rgba(255, 196, 48, ${(0.20 + cp * 0.14).toFixed(2)})`;
            ctx.beginPath();
            ctx.ellipse(basePos.x, basePos.y + 2 * ringScale, (44 + cp * 8) * ringScale, (23 + cp * 4) * ringScale, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#4c2b1a';
            ctx.lineWidth = 6.2 * ringScale;
            ctx.stroke();
            ctx.strokeStyle = cp > 0.5 ? '#fff3a6' : '#ffae19';
            ctx.lineWidth = 3.4 * ringScale;
            ctx.stroke();
            ctx.restore();
          }

          // Ready-to-fight golden ring under remaining monsters while Clearing Star Power is active (or Boss guard minions)
          if (!m.charged && !m.isGoldenWanted && canAutoChargeMonster(state, m)) {
            const rp = 0.5 + 0.5 * Math.sin(state.time * 6.5 + m.id);
            ctx.save();
            ctx.fillStyle = `rgba(255, 224, 92, ${(0.16 + rp * 0.10).toFixed(2)})`;
            ctx.beginPath();
            ctx.ellipse(basePos.x, basePos.y + 2 * ringScale, (31 + rp * 4) * ringScale, (15.5 + rp * 2) * ringScale, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#4c2b1a';
            ctx.lineWidth = 4.4 * ringScale;
            ctx.stroke();
            ctx.strokeStyle = '#ffe066';
            ctx.lineWidth = 2.4 * ringScale;
            ctx.stroke();
            ctx.restore();
          }

          // Charged target ring underneath monster!
          if (m.charged) {
            const isFin = m.hitsTotal - m.hitsDone === 1;
            const pulse = 0.5 + 0.5 * Math.sin(state.time * (isFin ? 10 : 5));
            ctx.save();
            ctx.strokeStyle = isFin
              ? `hsl(${Math.floor((state.time * 260) % 360)}, 95%, 65%)`
              : `rgba(255, 232, 92, ${(0.65 + pulse * 0.35).toFixed(2)})`;
            ctx.lineWidth = (isFin ? 4.5 : 3.2) * ringScale;
            ctx.beginPath();
            ctx.ellipse(basePos.x, basePos.y + 2 * ringScale, (36 + pulse * 6) * ringScale, (19 + pulse * 3) * ringScale, 0, 0, Math.PI * 2);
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
          if (m.charged && (!m.atkState || m.atkState === 'idle')) {
            const wiggleGate = Math.sin(state.time * 1.9 + m.id) > 0.72 ? Math.sin(state.time * 18) * 0.045 : 0;
            rot += Math.sin(state.time * 2.2 + m.id) * 0.03 + wiggleGate;
          }
          if (m.turnSquish > 0) {
            sx *= 1 - m.turnSquish * 0.2;
            sy *= 1 + m.turnSquish * 0.08;
          }
          if (m.hitSquash > 0) {
            sx *= 1 + m.hitSquash * 0.45;
            sy *= 1 - m.hitSquash * 0.35;
          }
          sx *= (m.atkScaleX || 1);
          sy *= (m.atkScaleY || 1);
          rot += (m.atkRot || 0) + (m.hitTilt || 0);
          if ((m.tumbleTimer || 0) > 0) {
            const tu = m.tumbleTimer / (m.tumbleDuration || 0.80);
            rot += (m.facing >= 0 ? -1 : 1) * Math.sin(tu * Math.PI) * 0.46;
          }
          if (m.slowTimer > 0) rot += Math.sin(state.time * 26 + m.id) * 0.035;
          if (m.stunTimer > 0 && (!m.atkState || m.atkState === 'idle')) rot += Math.sin(state.time * 14) * 0.13;

          const drawKey = getMonsterDrawSpriteKey(m);
          const drawXPos = m.x + (m.lungeX || 0) + (m.tugOffsetX || 0);
          const drawYPos = m.y + (m.lungeY || 0);
          const tumbleHop = (m.tumbleTimer || 0) > 0 ? Math.sin((m.tumbleTimer / (m.tumbleDuration || 0.80)) * Math.PI) * 0.038 : 0;
          let introHop = 0;
          if (state.bossIntroBanter && state.bossIntroBanter.monsterId === m.id) {
            const bElapsed = Math.max(0, (state.bossIntroBanter.maxTimer || 2.05) - (state.bossIntroBanter.timer || 0));
            if (bElapsed < 0.78) {
              const hopWave = Math.abs(Math.sin((bElapsed / 0.39) * Math.PI));
              const decay = Math.max(0.2, 1 - bElapsed / 0.96);
              introHop = hopWave * 0.036 * decay;
              sx *= 1 + (0.5 - hopWave) * 0.14 * decay;
              sy *= 1 + (hopWave - 0.5) * 0.16 * decay;
            }
          }
          const drawZ = (m.zHeight || 0) + (m.recoilHop || 0) + tumbleHop + introHop;
          const mobCharScale = World.getCharacterScaleMultiplier ? World.getCharacterScaleMultiplier(!!m.isBoss) : 1;
          const drawDepth = World.getDepthScale ? World.getDepthScale(drawYPos) : 1;
          const info = drawAnimatedSprite(ctx, drawKey, drawXPos, drawYPos, m.size * mobCharScale * drawDepth, {
            facing: m.facing,
            zHeight: drawZ,
            scaleX: sx,
            scaleY: sy,
            rotation: rot,
            hitFlash: m.hitFlash,
          });
          if (!info) return;

          if ((m.tumbleTimer || 0) > 0 || (m.stunTimer || 0) > 0) {
            // Bold circling golden cartoon dizzy stars above the stunned monster's head!
            ctx.save();
            const starY = basePos.y - info.size * 0.94 - info.zPx;
            const orbitRx = info.size * 0.36;
            const orbitRy = info.size * 0.12;
            // Subtle cartoon dizzy halo ring
            ctx.strokeStyle = 'rgba(255, 232, 120, 0.72)';
            ctx.lineWidth = Math.max(1.5, 2.0 * scale);
            ctx.setLineDash([4 * scale, 4 * scale]);
            ctx.beginPath();
            ctx.ellipse(basePos.x, starY, orbitRx, orbitRy, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.setLineDash([]);
            // 3 circling golden cartoon 5-point dizzy stars with crisp #4c2b1a ink outlines
            for (let si = 0; si < 3; si++) {
              const a = state.time * 6.5 + (si * Math.PI * 2) / 3;
              const depth = 0.85 + Math.sin(a) * 0.22;
              const sxStar = basePos.x + Math.cos(a) * orbitRx;
              const syStar = starY + Math.sin(a) * orbitRy;
              const outerR = Math.max(6.2, 8.8 * scale) * depth;
              const innerR = outerR * 0.44;
              ctx.save();
              ctx.translate(sxStar, syStar);
              ctx.rotate(state.time * 5 + si * 1.4);
              ctx.fillStyle = '#ffe44d';
              ctx.strokeStyle = '#4c2b1a';
              ctx.lineWidth = Math.max(1.6, 2.1 * scale);
              ctx.beginPath();
              for (let k = 0; k < 10; k++) {
                const rr = k % 2 === 0 ? outerR : innerR;
                const ka = (k * Math.PI) / 5 - Math.PI / 2;
                if (k === 0) ctx.moveTo(Math.cos(ka) * rr, Math.sin(ka) * rr);
                else ctx.lineTo(Math.cos(ka) * rr, Math.sin(ka) * rr);
              }
              ctx.closePath();
              ctx.fill();
              ctx.stroke();
              ctx.fillStyle = '#fff9cc';
              ctx.beginPath();
              ctx.arc(-outerR * 0.14, -outerR * 0.14, outerR * 0.22, 0, Math.PI * 2);
              ctx.fill();
              ctx.restore();
            }
            if ((m.stunTimer || 0) > 0 && !((m.tumbleTimer || 0) > 0)) {
              const stFont = Math.max(9, Math.round(10.5 * scale));
              ctx.font = `900 ${stFont}px Fredoka, sans-serif`;
              ctx.textAlign = 'center';
              ctx.lineWidth = 3.2;
              ctx.strokeStyle = '#4c2b1a';
              ctx.strokeText('💫 STUNNED!', basePos.x, starY - 14 * scale);
              ctx.fillStyle = '#ffe97d';
              ctx.fillText('💫 STUNNED!', basePos.x, starY - 14 * scale);
            }
            ctx.restore();
          }

          // Unmistakable storybook Frost Shimmer + Snowflake OR Pink-and-White Feet Silk Net!
          if ((m.slowTimer || 0) > 0) {
            ctx.save();
            const isWeb = m.slowKind === 'web';
            const cxM = basePos.x;
            const cyM = basePos.y - info.size * 0.34 - info.zPx;
            if (isWeb) {
              // Bright pink-and-white silk net tangled cleanly around the monster's feet while WEB SLOW! is active
              const webAlpha = (m.slowTimer || 0) > 0.55 ? 0.96 : Math.max(0.28, (m.slowTimer || 0) / 0.55);
              ctx.globalAlpha = webAlpha;
              const wiggle = 1 + Math.sin(state.time * 9 + m.id) * 0.04;
              const feetY = basePos.y - info.size * 0.06 - info.zPx;
              const rxW = info.size * 0.44 * wiggle;
              const ryW = info.size * 0.20 * wiggle;
              // Soft bright pink silk net fill right under/around feet
              ctx.fillStyle = 'rgba(255, 130, 198, 0.28)';
              ctx.beginPath();
              ctx.ellipse(cxM, feetY, rxW, ryW, 0, 0, Math.PI * 2);
              ctx.fill();
              // 3 crisp woven pink-and-white concentric net rings around feet & ankles
              for (let ring = 1; ring <= 3; ring++) {
                ctx.strokeStyle = '#4c2b1a';
                ctx.lineWidth = Math.max(2.6, 3.6 * scale);
                ctx.beginPath();
                ctx.ellipse(cxM, feetY, rxW * (ring / 3), ryW * (ring / 3), 0, 0, Math.PI * 2);
                ctx.stroke();
                ctx.strokeStyle = ring === 2 ? '#ffffff' : '#ff5cb0';
                ctx.lineWidth = Math.max(1.6, 2.2 * scale);
                ctx.stroke();
              }
              // Radial web strands + ankle-wrap loops
              for (let wi = 0; wi < 8; wi++) {
                const angW = (wi / 8) * Math.PI * 2 + 0.2;
                ctx.strokeStyle = '#4c2b1a';
                ctx.lineWidth = Math.max(2.2, 2.8 * scale);
                ctx.beginPath();
                ctx.moveTo(cxM, feetY);
                ctx.lineTo(cxM + Math.cos(angW) * rxW, feetY + Math.sin(angW) * ryW);
                ctx.stroke();
                ctx.strokeStyle = wi % 2 === 0 ? '#ffffff' : '#ff82c4';
                ctx.lineWidth = Math.max(1.2, 1.7 * scale);
                ctx.stroke();
              }
              // Two playful tangled pink silk strands wrapping up the lower ankles
              for (let band = 0; band < 2; band++) {
                const by = basePos.y - info.size * (0.14 + band * 0.11) - info.zPx;
                const bw = info.size * (0.31 - band * 0.03);
                ctx.strokeStyle = '#4c2b1a';
                ctx.lineWidth = Math.max(2.6, 3.4 * scale);
                ctx.beginPath();
                ctx.moveTo(cxM - bw, by - 3 * scale);
                ctx.quadraticCurveTo(cxM, by + 5 * scale, cxM + bw, by - 3 * scale);
                ctx.stroke();
                ctx.strokeStyle = band === 0 ? '#ff66b8' : '#ffffff';
                ctx.lineWidth = Math.max(1.5, 2.0 * scale);
                ctx.stroke();
              }
            } else {
              // Light icy-blue shimmer around the slowed monster while FROST SLOW! is active
              const frostAlpha = (m.slowTimer || 0) > 0.5 ? 1 : Math.max(0.25, (m.slowTimer || 0) / 0.5);
              const shimPulse = 0.5 + 0.5 * Math.sin(state.time * 7.5 + m.id);
              const shimR = info.size * (0.50 + shimPulse * 0.05);
              const bodyCy = basePos.y - info.size * 0.42 - info.zPx;
              const ig = ctx.createRadialGradient(cxM, bodyCy, info.size * 0.10, cxM, bodyCy, shimR);
              ig.addColorStop(0, `rgba(216, 250, 255, ${(0.28 * frostAlpha).toFixed(3)})`);
              ig.addColorStop(0.65, `rgba(116, 236, 255, ${(0.22 * frostAlpha).toFixed(3)})`);
              ig.addColorStop(1, 'rgba(116, 236, 255, 0)');
              ctx.fillStyle = ig;
              ctx.beginPath();
              ctx.arc(cxM, bodyCy, shimR, 0, Math.PI * 2);
              ctx.fill();

              // 3 crisp storybook ice crystals hugging the monster's base
              const crystals = [
                { ox: -0.34, oy: 0.16, h: 0.30, w: 0.13, rot: -0.25 },
                { ox: 0.34, oy: 0.15, h: 0.32, w: 0.13, rot: 0.24 },
                { ox: 0.0, oy: 0.22, h: 0.24, w: 0.12, rot: 0.04 },
              ];
              crystals.forEach((cr) => {
                ctx.save();
                ctx.globalAlpha = frostAlpha;
                ctx.translate(cxM + cr.ox * info.size, cyM + cr.oy * info.size);
                ctx.rotate(cr.rot);
                const ch = cr.h * info.size;
                const cw = cr.w * info.size;
                ctx.beginPath();
                ctx.moveTo(0, -ch);
                ctx.lineTo(cw, -ch * 0.28);
                ctx.lineTo(cw * 0.75, ch * 0.35);
                ctx.lineTo(-cw * 0.75, ch * 0.35);
                ctx.lineTo(-cw, -ch * 0.28);
                ctx.closePath();
                ctx.fillStyle = 'rgba(136, 240, 255, 0.80)';
                ctx.fill();
                ctx.lineWidth = Math.max(1.8, 2.2 * scale);
                ctx.strokeStyle = '#4c2b1a';
                ctx.stroke();
                ctx.restore();
              });

              // Tiny crisp floating 6-branch snowflake bobbing above the slowed monster!
              const flakeX = cxM + info.size * 0.28;
              const flakeY = basePos.y - info.size * 0.92 - info.zPx + Math.sin(state.time * 4.5 + m.id) * 3.5 * scale;
              const flR = Math.max(7.5, 10.2 * scale);
              ctx.save();
              ctx.globalAlpha = frostAlpha;
              ctx.translate(flakeX, flakeY);
              ctx.rotate(state.time * 1.1);
              ctx.lineCap = 'round';
              // Soft icy halo behind snowflake
              ctx.fillStyle = 'rgba(138, 242, 255, 0.42)';
              ctx.beginPath();
              ctx.arc(0, 0, flR * 1.25, 0, Math.PI * 2);
              ctx.fill();
              // Dark ink backing + bright icy-white 6-branch snowflake
              for (let pass = 0; pass < 2; pass++) {
                ctx.strokeStyle = pass === 0 ? '#4c2b1a' : '#e8fcff';
                ctx.lineWidth = pass === 0 ? Math.max(3.0, 3.8 * scale) : Math.max(1.5, 2.0 * scale);
                for (let b = 0; b < 6; b++) {
                  const ba = (b / 6) * Math.PI * 2;
                  const bx = Math.cos(ba) * flR;
                  const by = Math.sin(ba) * flR;
                  ctx.beginPath();
                  ctx.moveTo(0, 0);
                  ctx.lineTo(bx, by);
                  ctx.stroke();
                  // Tiny chevron barb near tip
                  const midX = Math.cos(ba) * flR * 0.58;
                  const midY = Math.sin(ba) * flR * 0.58;
                  const barb = flR * 0.34;
                  ctx.beginPath();
                  ctx.moveTo(midX + Math.cos(ba + 0.72) * barb, midY + Math.sin(ba + 0.72) * barb);
                  ctx.lineTo(midX, midY);
                  ctx.lineTo(midX + Math.cos(ba - 0.72) * barb, midY + Math.sin(ba - 0.72) * barb);
                  ctx.stroke();
                }
              }
              ctx.restore();
            }
            const hidingTagForCounterPill = !!(
              state.counterTiming &&
              !state.counterTiming.resolved &&
              !((state.counterTiming.showcaseTimer || 0) > 0) &&
              state.counterTiming.monsterId === m.id
            );
            if (!hidingTagForCounterPill) {
              const tagY = basePos.y - info.size * 0.96 - info.zPx - ((m.stunTimer || 0) > 0 ? 18 * scale : 0);
              ctx.font = `900 ${Math.max(9, Math.round(10.5 * scale))}px Fredoka, sans-serif`;
              ctx.textAlign = 'center';
              ctx.lineWidth = 3.2;
              ctx.strokeStyle = '#4c2b1a';
              const tagTxt = isWeb ? '🕸️ WEBBED!' : '❄️ FROZEN!';
              ctx.strokeText(tagTxt, basePos.x, tagY);
              ctx.fillStyle = isWeb ? '#ffb8e2' : '#9cf6ff';
              ctx.fillText(tagTxt, basePos.x, tagY);
            }
            ctx.restore();
          }

          if ((m.isGoldenWanted || m.isMiniBoss) && !m.isBoss) {
            drawClampedPillLabel(
              ctx,
              m.isMiniBoss ? '⭐ MINI-BOSS · +10🪙' : '⭐ WANTED · DOUBLE 🪙',
              basePos.x,
              basePos.y - info.size * (m.charged ? 1.24 : 1.12) - info.zPx,
              {
                fontSize: Math.max(9.5, Math.round(11 * scale)),
                fill: '#4c2205',
                strokeWidth: 0,
                bg: m.isMiniBoss ? '#ffcf4d' : '#ffe14d',
                border: '#5c2b0c',
                borderWidth: 2 * scale,
                padX: 7,
                padY: 3,
              },
              placedLabels,
              labelBounds
            );
          }

          if ((m.sealsTotal || 1) > 1) {
            const remSeals = Math.max(0, m.sealsTotal - (m.sealsBroken || 0));
            const gems = '🔮'.repeat(remSeals) + '✨'.repeat(Math.max(0, m.sealsTotal - remSeals));
            drawClampedPillLabel(
              ctx,
              `${gems} ${m.sealsBroken || 0}/${m.sealsTotal} Seals`,
              basePos.x,
              basePos.y - info.size * (m.isBoss ? 1.12 : 1.22) - info.zPx,
              {
                fontSize: Math.max(9.5, Math.round(11 * scale)),
                fill: '#e6fbff',
                strokeWidth: 0,
                bg: 'rgba(26, 68, 122, 0.88)',
                border: '#7cf5ff',
                borderWidth: 2 * scale,
                padX: 7,
                padY: 3,
              },
              placedLabels,
              labelBounds
            );
          }

          // All 5 bosses now wear hand-painted crowns; skip redundant floating 👑 emoji outside 0.5s Crown-Pop KO!
          const bossTopY = info.pos.y - info.size * 0.90 - info.zPx;
          if (m.isBoss) {
            ctx.save();
            if (m.minionShieldActive) {
              const mPulse = 0.5 + 0.5 * Math.sin(state.time * 6);
              ctx.strokeStyle = `rgba(218, 130, 255, ${(0.72 + mPulse * 0.28).toFixed(2)})`;
              ctx.fillStyle = `rgba(176, 92, 245, ${(0.14 + mPulse * 0.08).toFixed(2)})`;
              ctx.lineWidth = 4.2 * scale;
              ctx.beginPath();
              ctx.arc(info.pos.x, info.pos.y - info.size * 0.4, info.size * 0.57, 0, Math.PI * 2);
              ctx.fill();
              ctx.stroke();
            } else if (m.shieldActive) {
              const sPulse = 0.5 + 0.5 * Math.sin(state.time * 4);
              ctx.strokeStyle = `rgba(92, 232, 255, ${(0.65 + sPulse * 0.35).toFixed(2)})`;
              ctx.fillStyle = `rgba(92, 224, 255, ${(0.14 + sPulse * 0.08).toFixed(2)})`;
              ctx.lineWidth = 4 * scale;
              ctx.beginPath();
              ctx.arc(info.pos.x, info.pos.y - info.size * 0.4, info.size * 0.54, 0, Math.PI * 2);
              ctx.fill();
              ctx.stroke();
            } else if (m.bossPhase >= 2) {
              // Phase 2+ Golden Crown Aura
              const pPulse = 0.5 + 0.5 * Math.sin(state.time * 6);
              ctx.strokeStyle = `rgba(255, 214, 72, ${(0.55 + pPulse * 0.4).toFixed(2)})`;
              ctx.fillStyle = `rgba(255, 174, 52, ${(0.1 + pPulse * 0.08).toFixed(2)})`;
              ctx.lineWidth = 3.5 * scale;
              ctx.beginPath();
              ctx.arc(info.pos.x, info.pos.y - info.size * 0.4, info.size * (0.52 + pPulse * 0.04), 0, Math.PI * 2);
              ctx.fill();
              ctx.stroke();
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

          // Charged Monster: Unified Hit Pips + Counter right above monster (grounded X so pills never jitter during lunges!)
          if (m.charged) {
            ctx.save();
            const topY = basePos.y - info.size * 0.96 - info.zPx;
            const isFin = m.hitsTotal - m.hitsDone === 1;

            // Always show Hit X of Y (e.g. Hit 0 of 3, Hit 1 of 3, Hit 2 of 3 · FINISH!)
            const pillText = isFin
              ? m.hitsTotal > 1
                ? `✨ Hit ${m.hitsDone} of ${m.hitsTotal} · FINISH! → ${m.targetValue}`
                : `✨ FINISH! → ${m.targetValue}`
              : `⚔️ Hit ${m.hitsDone} of ${m.hitsTotal} → ${m.targetValue}`;
            deferredLabels.push(() => drawClampedPillLabel(
              ctx,
              pillText,
              basePos.x,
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
            ));

            // Hit pips row
            const pipCount = Math.min(10, m.hitsTotal);
            const spacing = 11 * scale;
            const startX = basePos.x - ((pipCount - 1) * spacing) * 0.5;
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
            state.counterTiming &&
            !state.counterTiming.resolved &&
            !((state.counterTiming.showcaseTimer || 0) > 0) &&
            state.counterTiming.monsterId === m.id
          ) {
            const topY = basePos.y - info.size * 0.94 - info.zPx + Math.sin(state.time * 3 + m.id) * 2.5 * scale;
            const ctNow = state.counterTiming;
            const ctLeadIn = (ctNow.leadInTimer || 0) > 0;
            const ctSweet = !ctLeadIn && ctNow.progress >= (ctNow.sweetStart - 0.045) && ctNow.progress <= (ctNow.sweetEnd + 0.045);
            const ctPillText = ctNow.autoBlock
              ? '🛡️ AUTO-BLOCK!'
              : ctLeadIn
              ? '👀 GET READY...'
              : ctSweet
              ? '✨ BLOCK NOW! ✨'
              : '🛡️ WATCH GOLD!';
            deferredLabels.push(() => drawClampedPillLabel(
              ctx,
              ctPillText,
              basePos.x,
              topY,
              {
                fontSize: Math.max(10.5, Math.round(12 * scale)),
                fill: '#fff7cc',
                stroke: '#3f1c07',
                bg: 'rgba(182, 54, 18, 0.88)',
                border: '#ffe066',
                borderWidth: 1.8,
                strokeWidth: 2.5,
              },
              placedLabels,
              labelBounds
            ));
          } else if (
            !(state.bossIntroBanter && state.bossIntroBanter.monsterId === m.id) &&
            !m.finishingFromBlock &&
            !(m.tumbleTimer > 0) &&
            !state.pendingBlockFinisher &&
            !(state.hero && (state.hero.blockTimer || 0) > 0) &&
            !(state.counterTiming && !state.counterTiming.resolved) &&
            !(state.monsters || []).some((x) => x.alive && (x.charged || x.finishingFromBlock || (x.tumbleTimer || 0) > 0)) &&
            m === (state.monsters || []).filter((x) => x.alive && !x.charged)
              .filter((x) => !x.finishingFromBlock && !(x.tumbleTimer > 0))
              .filter((x) => !(x.isBoss && ((x.counterTurnTimer || 0) > 0 || x.minionShieldActive)))
              .sort((a, b) => Math.hypot(a.x - state.hero.x, a.y - state.hero.y) -
                Math.hypot(b.x - state.hero.x, b.y - state.hero.y))[0]
          ) {
            // Only the nearest uncharged critter shows the prompt; while auto-battle hold
            // is active, show "⚔️ Tap FIGHT!" so the player always knows they can engage immediately.
            const heldNow = isEncounterHeld(state);
            const stunLift = (m.stunTimer || 0) > 0 ? 28 * scale : 0;
            const topY = basePos.y - info.size * 0.94 - info.zPx - stunLift + Math.sin(state.time * 3 + m.id) * 2.5 * scale;
            deferredLabels.push(() => drawClampedPillLabel(
              ctx,
              canAutoChargeMonster(state, m)
                ? '⚡ Ready to Fight!'
                : heldNow
                ? '⚔️ Tap FIGHT!'
                : '❓ Meet to Battle!',
              basePos.x,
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
            ));
          }

          // Playful Boss Comic Taunt Speech Bubble routed through drawClampedPillLabel / placedLabels AFTER combat pills
          if (m.isBoss && m.taunt && m.taunt.timer > 0 && !(state.bossIntroBanter && state.bossIntroBanter.monsterId === m.id)) {
            drawClampedPillLabel(
              ctx,
              m.taunt.text,
              basePos.x,
              bossTopY - (m.charged ? 58 : 26) * scale,
              {
                fontSize: Math.max(10, Math.round(11.5 * scale)),
                fill: '#532208',
                strokeWidth: 0,
                bg: '#fff9df',
                border: '#5c2b0c',
                borderWidth: 2.4 * scale,
                radius: 10 * scale,
                padX: 9,
                padY: 4,
              },
              placedLabels,
              labelBounds
            );
          }
        },
      });
    });

    // Remote Co-op Teammates & their Companion Pets (Y-sorted seamlessly!)
    const remotes = state.remotePlayers ? Object.values(state.remotePlayers) : [];
    for (let i = 0; i < remotes.length; i++) {
      const rp = remotes[i];
      if (!rp) continue;
      renderList.push({
        y: rp.y,
        draw: () => drawRemotePlayerWorld(ctx, state, rp, { drawAnimatedSprite, drawClampedPillLabel, placedLabels, labelBounds, scale }),
      });
      if (rp.petX != null) {
        renderList.push({
          y: rp.petY + 0.005,
          draw: () => drawRemotePetWorld(ctx, state, rp, { drawAnimatedSprite, scale }),
        });
      }
    }

    // Hero (render strictly above ground landmarks while bouncing so hero is never hidden)
    renderList.push({
      y: state.hero.bounceArc ? 99 : state.hero.y,
      inSpotlight: true,
      draw: () => drawHeroWorld(ctx, state, { drawAnimatedSprite, scale }),
    });

    // Companion Pet (Sparky or any bought Coin Shop pet!) — grows & glows as session stars rise
    renderList.push({
      y: state.hero.bounceArc ? 99.01 : state.pet.y + 0.005,
      inSpotlight: true,
      draw: () => {
        const p = state.pet;
        const evolution = MathEngine.getPetEvolution();
        const shopVis =
          typeof window !== 'undefined' && window.StarlightShop
            ? window.StarlightShop.getEquippedVisuals()
            : null;
        const petSpec = shopVis && shopVis.pet ? shopVis.pet : null;
        const petSpriteKey = (petSpec && petSpec.sprite) || 'pet_dragon';
        const petAtkKey = `${petSpriteKey}_atk`;
        if (petSpriteKey !== 'pet_dragon' && !Assets.get(petSpriteKey) && Assets.loadKeys) {
          Assets.loadKeys([petSpriteKey, petAtkKey]);
        } else if (!Assets.get(petAtkKey) && Assets.loadKeys) {
          Assets.loadKeys([petAtkKey]);
        }
        const assistPhase = p.assist ? p.assist.phase : null;
        const isPetDashing = assistPhase === 'dash';
        const isPetAttacking = (p.attackTimer || 0) > 0 || assistPhase === 'strike' || isPetDashing;
        const drawKey = isPetAttacking && Assets.get(petAtkKey)
          ? petAtkKey
          : (Assets.get(petSpriteKey) ? petSpriteKey : 'pet_dragon');
        const petScaleMul = (petSpec && petSpec.scale) || 1.0;

        const petFlipRot = p.happyFlipTimer > 0 ? (p.happyFlipTimer / 0.65) * Math.PI * 2 * p.facing : 0;
        const petAtkBoost = (p.attackTimer || 0) > 0
          ? Math.sin(Math.min(1, p.attackTimer / 0.56) * Math.PI)
          : isPetDashing
          ? 0.55
          : 0;
        const petCharScale = World.getCharacterScaleMultiplier ? World.getCharacterScaleMultiplier(false) : 1;
        const petDepth = World.getDepthScale ? World.getDepthScale(p.y) : 1;
        const info = drawAnimatedSprite(ctx, drawKey, p.x, p.y, 56 * evolution.scale * petScaleMul * (1 + petAtkBoost * 0.26) * petCharScale * petDepth, {
          facing: p.facing,
          zHeight: p.zHeight + petAtkBoost * 0.024,
          rotation: Math.sin(p.hoverPhase) * 0.09 + petFlipRot + petAtkBoost * 0.16 * p.facing,
          scaleX: 1 - p.turnSquish * 0.2 + petAtkBoost * 0.10,
          scaleY: 1 + p.turnSquish * 0.08 + petAtkBoost * 0.08,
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
            scale * petCharScale * petDepth,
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
            scale * petDepth,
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

        // Pet Cheer / Battle Move Bubble! (raised cleanly above pet head so it never covers hero feet)
        if (info && p.cheer && p.cheer.text) {
          drawClampedPillLabel(
            ctx,
            p.cheer.text,
            info.pos.x,
            info.pos.y - info.size * 1.24 - info.zPx,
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
    const hasFinisherSpot = !!(state.finisherSpotlight && state.finisherSpotlight.timer > 0);
    if (hasFinisherSpot) {
      for (let i = 0; i < renderList.length; i++) {
        if (!renderList[i].inSpotlight) renderList[i].draw();
      }
      drawFinisherSpotlight(ctx, state, scale);
      drawFinisherGroundVfx(ctx, state, scale);
      drawBossKoGhosts(ctx, state, scale, drawAnimatedSprite);
      for (let i = 0; i < renderList.length; i++) {
        if (renderList[i].inSpotlight) renderList[i].draw();
      }
    } else {
      for (let i = 0; i < renderList.length; i++) renderList[i].draw();
      drawFinisherGroundVfx(ctx, state, scale);
      drawBossKoGhosts(ctx, state, scale, drawAnimatedSprite);
    }

    drawCombatVfx(ctx, state, scale);
    drawBossSkillVfx(ctx, state, scale);
    // Draw FIGHT bubbles, hit counters, BLOCK cues, and NPC labels AFTER combat VFX
    // so skill rings, frost streaks, and meteor impacts never obscure readable labels!
    for (let i = 0; i < deferredLabels.length; i++) deferredLabels[i]();
    drawFinisherBanner(ctx, state, scale);

    // Reserve hero's center combat zone and on-screen monster body rects so skill & hit popups
    // (FROST, SPIN, BEAM, NOVA, HIT, SMASH) float clearly above/beside sprites.
    const visiblePopups = (state.popups || []).filter((p) => (p.delay || 0) <= 0);
    if (visiblePopups.length > 0) {
      const heroCharScale = World.getCharacterScaleMultiplier ? World.getCharacterScaleMultiplier(false) : 1;
      if (state.hero) {
        const hp = World.worldToScreen(state.hero.x, state.hero.y);
        placedLabels.push({
          l: hp.x - 56 * heroCharScale,
          r: hp.x + 56 * heroCharScale,
          t: hp.y - 82 * heroCharScale,
          b: hp.y + 14 * heroCharScale,
        });
      }
      (state.monsters || []).forEach((m) => {
        if (!m || !m.alive) return;
        const mp = World.worldToScreen(m.x, m.y);
        if (mp.x < -40 || mp.x > labelBounds.w + 40 || mp.y < 10 || mp.y > labelBounds.h + 40) return;
        const radX = (m.isBoss ? 68 : 48) * scale;
        const topH = (m.isBoss ? 104 : 74) * scale;
        placedLabels.push({
          l: mp.x - radX,
          r: mp.x + radX,
          t: mp.y - topH,
          b: mp.y + 14 * scale,
        });
      });
    }

    visiblePopups.forEach((pop) => {
      const p = World.worldToScreen(pop.x, pop.y);
      const u = 1 - pop.life / pop.maxLife;
      const bounce = u < 0.18 ? 0.78 + (u / 0.18) * 0.34 : 1.12 - (u - 0.18) * 0.14;
      const baseFont = Math.max(12, Math.round(14.5 * pop.scale * bounce * scale));
      const txtStr = String(pop.text || '');
      const isSkillCallout = /FROST|SPIN|BEAM|NOVA|SMASH|HIT|TRAP|VOLLEY|GUARD|METEOR|CLASH|BLOCK/i.test(txtStr);
      const isBanner = !!pop.banner || isSkillCallout;
      const popScreenY = pop.preferHigh
        ? Math.min(p.y, labelBounds.safeTop + (labelBounds.compact ? 14 : 20))
        : p.y - (isSkillCallout ? 18 * scale : 0);
      drawClampedPillLabel(
        ctx,
        pop.text,
        p.x,
        popScreenY,
        {
          fontSize: Math.min(baseFont, labelBounds.compact ? 14 : 19),
          fill: pop.color || '#ffffff',
          stroke: '#3b1907',
          strokeWidth: Math.max(2.6, 3.4 * scale),
          bg: isBanner ? 'rgba(36, 15, 6, 0.84)' : null,
          border: isBanner ? 'rgba(255, 232, 138, 0.82)' : null,
          borderWidth: 1.8,
          padX: isBanner ? 9 : 4,
          padY: isBanner ? 4 : 2,
          alpha: Math.min(1, pop.life * 2.0),
          maxWidthFrac: 0.62,
          preferDown: false,
        },
        placedLabels,
        labelBounds
      );
    });

    if (state.bossIntroBanter) {
      drawBossIntroBubble(ctx, state, labelBounds, scale);
    }
  }

  function startBossIntroBanter(state, monster, onComplete) {
    if (!state || !monster || !monster.alive) {
      if (typeof onComplete === 'function') onComplete();
      return false;
    }
    const text = getBossIntroBanter(state.biomeId || 'windmill_meadow', !!monster.isBoss);
    monster.introBanterDone = true;
    monster.facing = state.hero && state.hero.x < monster.x ? -1 : 1;
    if (state.hero) {
      state.hero.facing = monster.x >= state.hero.x ? 1 : -1;
      state.hero.vx = 0;
      state.hero.vy = 0;
    }
    state.autoRoute = null;
    state.bossIntroBanter = {
      monsterId: monster.id,
      text,
      timer: 2.05,
      maxTimer: 2.05,
      isFinalBoss: !!monster.isBoss,
      onComplete: typeof onComplete === 'function' ? onComplete : null,
    };
    spawnSparkles(state, monster.x, monster.y - 0.04, monster.isBoss ? '#ffe44d' : '#ffcf5c', 16, 0.08);
    if (Audio && Audio.hintChime) Audio.hintChime();
    return true;
  }

  function skipBossIntroBanter(state) {
    if (!state || !state.bossIntroBanter) return false;
    const cb = state.bossIntroBanter.onComplete;
    state.bossIntroBanter = null;
    if (typeof cb === 'function') cb();
    return true;
  }

  function drawBossIntroBubble(ctx, state, labelBounds, scale) {
    const b = state.bossIntroBanter;
    if (!b || !b.text) return;
    const m = (state.monsters || []).find((x) => x.id === b.monsterId && x.alive);
    if (!m) return;

    const cssW = (labelBounds && labelBounds.w) || (World.camera && World.camera.canvasW) || 844;
    const cssH = (labelBounds && labelBounds.h) || (World.camera && World.camera.canvasH) || 390;
    const compact = cssH <= 520 || cssW <= 900;
    const basePos = World.worldToScreen(m.x, m.y);
    const mobCharScale = World.getCharacterScaleMultiplier ? World.getCharacterScaleMultiplier(!!m.isBoss) : 1;
    const drawDepth = World.getDepthScale ? World.getDepthScale(m.y) : 1;
    const mobSizePx = (m.size || 96) * mobCharScale * drawDepth * scale;
    const bossHeadY = basePos.y - mobSizePx * (m.isBoss ? 0.94 : 0.88);

    // Measure live top HUD & minimap rects so the bubble never overlaps top-bar pills or minimap
    let topClear = compact ? 66 : 92;
    let minimapLeft = cssW - (compact ? 124 : 210);
    let minimapBottom = compact ? 74 : 152;
    if (typeof document !== 'undefined') {
      const topIds = ['hudTopBar', 'missionPlaque', 'toastBanner'];
      for (let i = 0; i < topIds.length; i++) {
        const el = document.getElementById(topIds[i]);
        if (!el || el.classList.contains('hidden')) continue;
        const r = el.getBoundingClientRect();
        if (r.width > 0 && r.height > 0 && r.top < cssH * 0.45) {
          topClear = Math.max(topClear, r.bottom + 8);
        }
      }
      const mm = document.getElementById('minimapBtn');
      if (mm && !mm.classList.contains('hidden')) {
        const mr = mm.getBoundingClientRect();
        if (mr.width > 0 && mr.height > 0) {
          minimapLeft = Math.min(minimapLeft, mr.left - 10);
          minimapBottom = Math.max(minimapBottom, mr.bottom + 8);
        }
      }
    }

    ctx.save();
    const fontSize = compact ? 13 : 15;
    ctx.font = `800 ${fontSize}px "Fredoka", "Trebuchet MS", sans-serif`;

    // Wrap into at most 2 clean balanced lines so it stays chunky and readable on phones
    const maxBubbleTextW = Math.min(compact ? 256 : 330, cssW - 44);
    const words = String(b.text).split(' ');
    const lines = [];
    let cur = '';
    for (let i = 0; i < words.length; i++) {
      const test = cur ? `${cur} ${words[i]}` : words[i];
      if (ctx.measureText(test).width <= maxBubbleTextW || !cur) {
        cur = test;
      } else {
        lines.push(cur);
        cur = words[i];
      }
    }
    if (cur) lines.push(cur);

    let maxLineW = 0;
    for (let i = 0; i < lines.length; i++) {
      maxLineW = Math.max(maxLineW, ctx.measureText(lines[i]).width);
    }

    const padX = compact ? 14 : 18;
    const padY = compact ? 9 : 11;
    const lineH = Math.round(fontSize * 1.28);
    const boxW = Math.ceil(maxLineW + padX * 2);
    const boxH = Math.ceil(lines.length * lineH + padY * 2);
    const tailH = compact ? 10 : 12;

    // Pop-in animation over first 0.16s, gentle fade-out over last 0.16s
    const elapsed = Math.max(0, (b.maxTimer || 2.05) - (b.timer || 0));
    const popScale = elapsed < 0.16 ? 0.72 + 0.28 * (1 - Math.pow(1 - elapsed / 0.16, 3)) : 1;
    const alpha = b.timer < 0.16 ? Math.max(0, b.timer / 0.16) : 1;

    // Position high and centred near the Boss, clamped strictly inside safe viewport bounds
    let cx = basePos.x;
    let cy = bossHeadY - tailH - boxH * 0.5 - 6;

    const minY = topClear + boxH * 0.5;
    const maxY = cssH - boxH * 0.5 - (compact ? 22 : 30);
    cy = Math.max(minY, Math.min(maxY, cy));

    // Avoid overlapping top-right minimap when bubble sits in the upper band
    const inMinimapBand = (cy - boxH * 0.5) < minimapBottom;
    const rightLimit = inMinimapBand ? Math.min(cssW - 14, minimapLeft) : cssW - 14;
    const leftLimit = 14;
    cx = Math.max(leftLimit + boxW * 0.5, Math.min(rightLimit - boxW * 0.5, cx));

    // Keep clear of hero & pet upper bodies if they stand right beside the boss
    if (state.hero) {
      const hp = World.worldToScreen(state.hero.x, state.hero.y);
      const heroTop = hp.y - 68 * scale;
      if (
        Math.abs(cx - hp.x) < boxW * 0.48 + 26 * scale &&
        cy + boxH * 0.5 > heroTop &&
        cy - boxH * 0.5 < hp.y
      ) {
        const liftedY = heroTop - boxH * 0.5 - 10;
        if (liftedY >= minY) cy = liftedY;
      }
    }

    const left = cx - boxW * 0.5;
    const top = cy - boxH * 0.5;
    const radius = compact ? 14 : 16;
    const tailTipX = Math.max(left + 18, Math.min(left + boxW - 18, basePos.x));
    const tailBaseL = Math.max(left + 12, tailTipX - 9);
    const tailBaseR = Math.min(left + boxW - 12, tailTipX + 9);
    const showTail = basePos.y > top + boxH - 4;

    ctx.globalAlpha = alpha;
    ctx.translate(cx, cy);
    ctx.scale(popScale, popScale);
    ctx.translate(-cx, -cy);

    // Warm storybook drop shadow
    ctx.save();
    ctx.fillStyle = 'rgba(56, 28, 10, 0.24)';
    ctx.beginPath();
    ctx.roundRect(left + 2, top + 4, boxW, boxH, radius);
    ctx.fill();
    ctx.restore();

    // Chunky cream parchment bubble body + comic pointer tail
    ctx.fillStyle = '#fffdf0';
    ctx.strokeStyle = '#4c2b1a';
    ctx.lineWidth = compact ? 3 : 3.4;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.roundRect(left, top, boxW, boxH, radius);
    ctx.fill();
    ctx.stroke();

    if (showTail) {
      ctx.beginPath();
      ctx.moveTo(tailBaseL, top + boxH - 2);
      ctx.lineTo(tailTipX, top + boxH + tailH);
      ctx.lineTo(tailBaseR, top + boxH - 2);
      ctx.closePath();
      ctx.fillStyle = '#fffdf0';
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(tailBaseL, top + boxH - 1);
      ctx.lineTo(tailTipX, top + boxH + tailH);
      ctx.lineTo(tailBaseR, top + boxH - 1);
      ctx.stroke();
    }

    // Subtle warm golden inner accent strip at top of bubble
    ctx.fillStyle = b.isFinalBoss ? 'rgba(255, 214, 92, 0.28)' : 'rgba(255, 228, 148, 0.24)';
    ctx.beginPath();
    ctx.roundRect(left + 4, top + 3, boxW - 8, Math.min(8, boxH * 0.24), radius);
    ctx.fill();

    // Crisp dark-brown storybook text
    ctx.fillStyle = '#4c2b1a';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const startTextY = top + padY + lineH * 0.5;
    for (let i = 0; i < lines.length; i++) {
      ctx.fillText(lines[i], cx, startTextY + i * lineH);
    }
    ctx.restore();
  }

  return {
    HERO_ATTACK_POSE_DURATION,
    MONSTER_ATK_TIMING,
    MONSTER_VFX_MAP,
    HEAL_SKILL_INFO,
    ACTION_SKILLS,
    CLASS_SKILLS,
    BOSS_INTRO_BANTER,
    getBossIntroBanter,
    startBossIntroBanter,
    skipBossIntroBanter,
    HERO_EMOTES,
    HERO_CLASSES,
    getHeroClass,
    getClassSkill,
    getActiveHeroClass,
    getActiveHeroSpriteKey,
    getActiveHeroAttackSpriteKey,
    getActiveHeroBlockSpriteKey,
    getActiveHeroFinisherSpriteKey,
    setHeroClass,
    triggerHeroAttackPose,
    triggerCatchYourBreath,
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
    isPlayerSafeFromBump,
    startMonsterAttack,
    cancelMonsterAttack,
    applyChargedHit,
    getCounterBlockChance,
    startCounterTiming,
    attemptCounterTiming,
    updateCounterTiming,
    shaveSkillCooldowns,
    createMonster,
    syncHeroToStorage,
    spawnStageSquad,
    scaleWaveForCoop,
    getChargedMonster,
    findNearestUnchargedMonster,
    buildMathHitCallouts,
    chargeMonsterEncounter,
    awardTeamAssist,
    setHeroThinking,
    syncRemotePlayers,
    updateRemotePlayers,
    applyCoopEmote,
    applyCoopSticker,
    applyCoopSealBreak,
    applyCoopTeamCombo,
    applyCoopTeamClash,
    applyCoopMonsterWindup,
    applyCoopSkillRipple,
    applyCoopBossSync,
    applyCoopZoneUnlock,
    applyCoopWorldSync,
    handleCoopEnded,
    calculateAnswerCoinBonus,
    recordSessionAnswer,
    getMonsterStrengthTier,
    getMonsterHitCap,
    HERO_LEVEL_EVOLUTIONS,
    getHeroEvolution,
    getXpNextForLevel,
    getWrongAnswerXpMultiplier,
    applyWrongAnswerPenalty,
    awardXp,
    awardCoins,
    awardStarCards,
    collectRemainingLoot,
    createSessionStats,
    performManualHit,
    performActionSkill,
    setAutoRoute,
    clearAutoRoute,
    triggerBounceMushroom,
    triggerIslandReturn,
    setEncounterHold,
    clearEncounterHold,
    isEncounterHeld,
    clearClearingCharge,
    canAutoChargeMonster,
    isClearingStarPowerActive,
    getClearingStarPowerRemaining,
    autoChargeFromClearingPower,
    findClearingWantedMonster,
    killMonster,
    addTapRipple,
    petTheCompanion,
    triggerPetBattleAssist,
    isClassSkillUnlocked,
    isSkillUnlocked,
    setDevUnlockAllSkills,
    isDevUnlockAllSkills,
    executeHealSkill,
    triggerOwlGatekeeper,
    openIslandChest,
    addPopup,
    spawnSparkles,
    drawHeroFootstepTrail,
    drawFinisherPreview,
    drawShopPreview,
    drawWorldClearShowcase,
    getBossMaxPhases,
    getBossPoseSprites,
    setBossPose,
    getMonsterDrawSpriteKey,
    launchBossSignatureAttack,
    pickBossFightBackKind,
    startBossCounterTurn,
    summonBossMinions,
    spawnBossKoGhost,
    update,
    drawAll,
  };
})();
