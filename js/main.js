/* ============================================================================
   js/main.js — 60fps Bullet-Time Loop, Look-Ahead 2x Camera, Session Switching,
   Virtual Joystick, Tap-to-Walk/Signpost & Keyboard Controls
   ============================================================================ */
(function () {
  'use strict';

  const Biomes = window.StarlightBiomes;
  const Assets = window.StarlightAssets;
  const Audio = window.StarlightAudio;
  const Storage = window.StarlightStorage;
  const MathEngine = window.StarlightMath;
  const Spelling = window.StarlightSpelling;
  const World = window.StarlightWorld;
  const Missions = window.StarlightMissions;
  const Entities = window.StarlightEntities;
  const UI = window.StarlightUI;

  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  const joystickZone = document.getElementById('joystickZone');
  const joystickKnob = document.getElementById('joystickKnob');

  let gameState = null;
  let debugMode = false;
  let cursorWorld = null;
  let lastTs = 0;
  let playTimeBuffer = 0;
  let resumeSaveTimer = 0;
  let coopSendTimer = 0;
  let wasMathActive = false;
  let sessionLoadSeq = 0;

  const keys = {};

  const joystick = {
    active: false,
    pointerId: null,
    originX: 0,
    originY: 0,
    dx: 0,
    dy: 0,
    maxRadius: 38,
  };

  let resizeTimers = [];
  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = (window.visualViewport && window.visualViewport.width) || window.innerWidth;
    const h = (window.visualViewport && window.visualViewport.height) || window.innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function scheduleResizeCanvas() {
    resizeCanvas();
    resizeTimers.forEach((id) => clearTimeout(id));
    resizeTimers = [
      setTimeout(resizeCanvas, 120),
      setTimeout(resizeCanvas, 340),
    ];
  }

  async function startSession(multiplier, opts) {
    const options = opts || {};
    const loadSeq = ++sessionLoadSeq;
    UI.closeAllOverlays();
    if (
      gameState &&
      !gameState.devSandboxBoss &&
      !options.skipHeroSync &&
      Entities.syncHeroToStorage &&
      (!Storage || !Storage.getActiveProfileId || gameState.profileId == null || gameState.profileId === Storage.getActiveProfileId())
    ) {
      Entities.syncHeroToStorage(gameState);
    }
    const prevSameProfile = !!(
      gameState &&
      !gameState.devSandboxBoss &&
      !options.skipHeroSync &&
      !options.resume &&
      !options.freshReset &&
      (!Storage || !Storage.getActiveProfileId || gameState.profileId == null || gameState.profileId === Storage.getActiveProfileId())
    );
    const carryOverHero = prevSameProfile && gameState.hero
      ? {
          hp: gameState.hero.hp,
          maxHp: gameState.hero.maxHp,
          cooldowns: gameState.hero.cooldowns ? Object.assign({}, gameState.hero.cooldowns) : null,
        }
      : null;

    const isCoopSession = !!options.coopSession;
    const isDevWarp = !!options.devWarp;
    const coopMath = isCoopSession && window.StarlightCoop && window.StarlightCoop.getEffectiveMathConfig
      ? window.StarlightCoop.getEffectiveMathConfig()
      : null;
    const requestedBiomeId =
      options.biomeId ||
      (MathEngine.getActiveBiome ? MathEngine.getActiveBiome() : 'windmill_meadow');
    const requestedBiome = Biomes ? Biomes.getBiome(requestedBiomeId) : null;
    const biome =
      !isCoopSession && !isDevWarp && requestedBiome && MathEngine.isBiomeUnlocked && !MathEngine.isBiomeUnlocked(requestedBiome)
        ? Biomes.getBiome('windmill_meadow')
        : requestedBiome;
    const targetMode =
      (coopMath && coopMath.questMode) ||
      options.questMode ||
      (MathEngine.getQuestMode ? MathEngine.getQuestMode() : 'multiply');
    const isAddSub = targetMode === 'add' || targetMode === 'sub';
    const desiredMult =
      (coopMath && coopMath.level != null)
        ? coopMath.level
        : multiplier != null
        ? multiplier
        : !isAddSub && biome && biome.recommendedMultiplier
        ? biome.recommendedMultiplier
        : MathEngine.getActiveSession();
    const isBiomeSyncedTable =
      !isAddSub &&
      biome &&
      biome.recommendedMultiplier === desiredMult &&
      (!MathEngine.isBiomeUnlocked || MathEngine.isBiomeUnlocked(biome));
    const isUnlocked = isCoopSession || isDevWarp
      ? true
      : isAddSub && MathEngine.isAddSubLevelUnlocked
      ? MathEngine.isAddSubLevelUnlocked(targetMode, desiredMult)
      : isBiomeSyncedTable || MathEngine.isSessionUnlocked(desiredMult);
    const safeMultiplier = isUnlocked
      ? desiredMult
      : !isAddSub && biome && biome.recommendedMultiplier && MathEngine.isSessionUnlocked(biome.recommendedMultiplier)
      ? biome.recommendedMultiplier
      : MathEngine.getActiveSession();

    if (!isCoopSession) {
      MathEngine.setActiveSession(safeMultiplier);
      if (MathEngine.setActiveBiome && biome) {
        MathEngine.setActiveBiome(biome.id);
      }
      if (MathEngine.setQuestMode) {
        MathEngine.setQuestMode(targetMode);
      }
    }

    if (biome && Assets.ensureBiomeLoaded) {
      await Assets.ensureBiomeLoaded(biome);
    }
    // Discard stale async warp if a newer session load started while awaiting assets
    if (loadSeq !== sessionLoadSeq) return;
    if (Audio && Audio.setBiomeBgm && biome) {
      Audio.setBiomeBgm(biome.id);
    }
    if (Audio && Audio.setBossMode) {
      Audio.setBossMode(false);
    }

    const resume = !isCoopSession && options.resume && options.resume.biomeId === (biome ? biome.id : 'windmill_meadow') &&
      options.resume.multiplier === safeMultiplier && options.resume.questMode === targetMode
      ? options.resume : null;
    const coopOpts = isCoopSession
      ? { coopSeed: options.coopSeed, coopStageIndex: options.coopStageIndex || 0, partySize: window.StarlightCoop ? window.StarlightCoop.getPlayerCount() : 1 }
      : null;
    gameState = Entities.createGameState(safeMultiplier, biome ? biome.id : 'windmill_meadow', targetMode, resume, coopOpts);
    gameState.profileId = Storage && Storage.getActiveProfileId ? Storage.getActiveProfileId() : 1;
    // Prevent map-warp cooldown/HP exploits while still allowing full HP on fresh boot, profile switch, or Victory Next Map!
    if (carryOverHero && gameState.hero) {
      if (carryOverHero.cooldowns && gameState.hero.cooldowns) {
        Object.keys(gameState.hero.cooldowns).forEach((k) => {
          const prevCd = Number(carryOverHero.cooldowns[k]) || 0;
          const maxCd = (gameState.hero.maxCooldowns && gameState.hero.maxCooldowns[k]) || 30;
          if (prevCd > 0) gameState.hero.cooldowns[k] = Math.min(maxCd, prevCd);
        });
      }
      if (Number.isFinite(carryOverHero.hp) && carryOverHero.hp > 0) {
        gameState.hero.hp = Math.min(gameState.hero.maxHp, Math.max(1, Math.round(carryOverHero.hp)));
      }
    }
    if (UI && UI.updateHud) UI.updateHud(gameState);
    if (isCoopSession && Entities.syncRemotePlayers) {
      Entities.syncRemotePlayers(gameState);
      if (window.StarlightCoop && window.StarlightCoop.sendHeroState) window.StarlightCoop.sendHeroState(gameState.hero);
    }
    if (isCoopSession && options.targetZoneId && Missions.alignTargetZone && gameState.mission.phase === 'clue') {
      Missions.alignTargetZone(gameState.mission, options.targetZoneId);
    }
    if (Storage && Storage.updateSection && Storage.hasProgress && Storage.hasProgress()) {
      Storage.updateSection('resume', Entities.serializeResume ? Entities.serializeResume(gameState) : null);
    }
    const modePrefix =
      targetMode === 'divide' ? `÷${safeMultiplier}`
      : targetMode === 'add' ? `+Lv${safeMultiplier}`
      : targetMode === 'sub' ? `−Lv${safeMultiplier}`
      : `×${safeMultiplier}`;
    if (document && biome) document.title = `Starlight Meadows — ${biome.name} ${modePrefix}`;

    const info = isAddSub && MathEngine.getAddSubLevelInfo
      ? MathEngine.getAddSubLevelInfo(safeMultiplier)
      : MathEngine.getSessionInfo(safeMultiplier);
    const firstZone = Missions.getActiveZone(gameState.mission);
    const biomeLabel = biome ? `${biome.icon} ${biome.name}` : info.title;
    const modeTag =
      targetMode === 'divide' ? `🔄 ÷${safeMultiplier} Reverse Quest`
      : targetMode === 'add' ? `➕ Addition Lv ${safeMultiplier} (${info.title})`
      : targetMode === 'sub' ? `➖ Subtraction Lv ${safeMultiplier} (${info.title})`
      : `×${safeMultiplier}`;
    if (!options.silentToast) {
      const totalSt = gameState.mission.totalStages || 10;
      UI.showToast(resume
        ? `▶️ Welcome back to ${biomeLabel} (${modeTag}) — Mission ${gameState.mission.stageIndex + 1}/${totalSt} resumed!`
        : `${biomeLabel} (${modeTag}) — Mission ${gameState.mission.stageIndex + 1}/${totalSt} at Signpost #${firstZone.number}: clear the critters for your first clue!`);
    }
  }

  function getActiveMathContext() {
    const coopMath =
      window.StarlightCoop && window.StarlightCoop.getEffectiveMathConfig
        ? window.StarlightCoop.getEffectiveMathConfig()
        : null;
    return {
      questMode: coopMath
        ? coopMath.questMode
        : (gameState && gameState.mission && gameState.mission.questMode) || 'multiply',
      multiplier: coopMath
        ? coopMath.level
        : gameState && gameState.mission
        ? gameState.mission.multiplier
        : 1,
      biomeId:
        (gameState && gameState.biomeId) ||
        (MathEngine.getActiveBiome ? MathEngine.getActiveBiome() : 'windmill_meadow'),
    };
  }

  function resolveAdventureProblem(mCtx, opts) {
    const options = opts || {};
    const subjectMode = Spelling && Spelling.getSubjectMode ? Spelling.getSubjectMode() : 'math';
    const sv = Storage && Storage.getSave ? Storage.getSave() : null;
    const isFreshFirstBattle = !!(
      subjectMode === 'mix' &&
      sv &&
      ((sv.math && sv.math.totalAnswered) || 0) === 0 &&
      ((sv.spelling && sv.spelling.totalAnswered) || 0) === 0
    );
    const subject = isFreshFirstBattle
      ? 'math'
      : (Spelling && Spelling.pickNextSubject ? Spelling.pickNextSubject(subjectMode) : 'math');
    if (options.isGoldenWanted && options.wantedWord && Spelling && Spelling.generateSpellingProblem) {
      if (Spelling.recordSubjectPick) Spelling.recordSubjectPick('spelling');
      const spellLvl = Spelling.getEffectiveLevel ? Spelling.getEffectiveLevel(mCtx.multiplier) : mCtx.multiplier;
      return Spelling.generateSpellingProblem(spellLvl, { forcedWord: options.wantedWord });
    }
    if (subject === 'spelling' && Spelling && Spelling.generateSpellingProblem) {
      if (Spelling.recordSubjectPick) Spelling.recordSubjectPick('spelling');
      const spellLvl = Spelling.getEffectiveLevel ? Spelling.getEffectiveLevel(mCtx.multiplier) : mCtx.multiplier;
      return Spelling.generateSpellingProblem(spellLvl);
    }
    if (Spelling && Spelling.recordSubjectPick) Spelling.recordSubjectPick('math');
    const qMode = mCtx.questMode;
    const mult = mCtx.multiplier;
    const isDivide = qMode === 'divide';
    const isAddSub = qMode === 'add' || qMode === 'sub';
    let problem = null;
    if (options.isGoldenWanted && options.wantedFact) {
      if (MathEngine.generateWeakFactProblem && options.wantedFact.mode && options.wantedFact.mode !== 'multiply') {
        problem = MathEngine.generateWeakFactProblem(options.wantedFact);
      } else if (MathEngine.generateFactProblem) {
        problem = MathEngine.generateFactProblem(options.wantedFact.a, options.wantedFact.b);
      }
    }
    if (!problem) {
      if (MathEngine.generateAdventureProblem) {
        problem = MathEngine.generateAdventureProblem({
          questMode: qMode,
          multiplier: mult,
          biomeId: mCtx.biomeId,
          allowMix: options.allowMix !== false,
        });
      } else if (isAddSub && MathEngine.generateAddSubProblem) {
        problem = MathEngine.generateAddSubProblem(qMode, mult);
      } else if (isDivide && MathEngine.generateDivisionProblem) {
        problem = MathEngine.generateDivisionProblem(mult);
      } else {
        problem = MathEngine.generateSessionProblem(mult);
      }
    }
    if (problem && MathEngine.attachStoryRiddle && MathEngine.isStoryRiddlesEnabled && MathEngine.isStoryRiddlesEnabled()) {
      const shouldRiddle = !!options.isGoldenWanted || !!options.isChest || Math.random() < 0.25;
      if (shouldRiddle) MathEngine.attachStoryRiddle(problem);
    }
    return problem;
  }

  function isPausedProblemStillAllowed(pausedProb, expectedKey, actualKey, mixAllowedNow) {
    if (!pausedProb || actualKey !== expectedKey) return false;
    if (pausedProb.isMixSurprise && !mixAllowedNow) return false;
    const subjectMode = Spelling && Spelling.getSubjectMode ? Spelling.getSubjectMode() : 'math';
    if (pausedProb.subject === 'spelling' && subjectMode === 'math') return false;
    if (pausedProb.subject !== 'spelling' && subjectMode === 'spelling') return false;
    return true;
  }

  function openMonsterEncounter(monster, opts) {
    if (!gameState || !monster || !monster.alive || UI.isMathActive() || UI.isModalOpen()) return;
    if (gameState.bossIntroBanter) return;
    if (
      (gameState.counterTiming && !gameState.counterTiming.resolved) ||
      (gameState.catchBreathTimer || 0) > 0 ||
      (gameState.hero && (gameState.hero.blockTimer || 0) > 0)
    ) {
      return;
    }
    if (monster.isBoss && monster.minionShieldActive) {
      UI.showToast('🛡️ Clear the 2 Boss Helpers first to lower Minion Guard!');
      return;
    }
    if (monster.isBoss && (monster.counterTurnTimer || 0) > 0) {
      UI.showToast('⚠️ Dodge the Boss attack first!');
      return;
    }
    const manual = !!(opts && opts.manual);
    // Tutorial Step 1 teaches the GO button first: never auto-pop a battle
    // before the child has had the chance to tap GO (manual FIGHT/tap works).
    if (!manual && Storage && Storage.getSave) {
      const prof = Storage.getSave().profile || {};
      if (!prof.tutorialDone && (prof.tutorialStep || 0) === 0) {
        monster.engageCooldown = Math.max(monster.engageCooldown || 0, 1.5);
        return;
      }
    }
    if (manual && Entities.clearEncounterHold) Entities.clearEncounterHold(gameState);
    if (gameState.pendingAutoEncounter) gameState.pendingAutoEncounter = null;

    // Priority 1: Stage 5 Mini-Boss & Stage 10 Final Boss one-line playful intro banter before Question 1
    const isBossIntroEligible =
      (monster.isBoss || monster.isMiniBoss) &&
      !monster.introBanterDone &&
      !monster.pausedProblem &&
      (!monster.isBoss || (monster.bossPhase || 1) === 1) &&
      Entities.startBossIntroBanter;
    if (isBossIntroEligible) {
      Audio.unlock();
      Entities.startBossIntroBanter(gameState, monster, () => {
        if (Entities.canAutoChargeMonster && Entities.canAutoChargeMonster(gameState, monster)) {
          Entities.autoChargeFromClearingPower(gameState, monster);
          return;
        }
        openMonsterEncounterNow(monster, opts);
      });
      return;
    }

    if (Entities.canAutoChargeMonster && Entities.canAutoChargeMonster(gameState, monster)) {
      Audio.unlock();
      Entities.autoChargeFromClearingPower(gameState, monster);
      return;
    }

    openMonsterEncounterNow(monster, opts);
  }

  let activeEncounterMonster = null;
  let activeEncounterProblem = null;
  let activeEncounterProblemKey = null;

  function openMonsterEncounterNow(monster, opts) {
    if (!gameState || !monster || !monster.alive || UI.isMathActive() || UI.isModalOpen()) return;
    Audio.unlock();
    if (Audio.battleStart) Audio.battleStart();
    else Audio.skillOpen();
    const mCtx = getActiveMathContext();
    const mult = mCtx.multiplier;
    const qMode = mCtx.questMode;
    const isDivide = qMode === 'divide';
    const isAddSub = qMode === 'add' || qMode === 'sub';
    const wantedMob = !monster.isBoss
      ? ((monster.isGoldenWanted && (monster.wantedFact || monster.wantedWord))
        ? monster
        : (Entities.findClearingWantedMonster ? Entities.findClearingWantedMonster(gameState) : null))
      : null;
    const isGoldenWanted = !!wantedMob;
    const wantedFact = wantedMob ? wantedMob.wantedFact : null;
    const wantedWord = wantedMob ? wantedMob.wantedWord : null;
    const bossMaxP = monster.bossMaxPhases || 3;
    const bossPh = monster.bossPhase || 1;
    const isBossP1 = monster.isBoss && bossPh === 1;
    const isBossMid = monster.isBoss && bossPh > 1 && bossPh < bossMaxP;
    const isBossFinal = monster.isBoss && bossPh >= bossMaxP;
    const subjectMode = Spelling && Spelling.getSubjectMode ? Spelling.getSubjectMode() : 'math';
    const spellLvl = Spelling && Spelling.getEffectiveLevel ? Spelling.getEffectiveLevel(mult) : mult;
    const problemKey = isGoldenWanted
      ? `wanted:${wantedWord || (wantedFact && wantedFact.key) || 'golden'}:${subjectMode}:${spellLvl}`
      : `${qMode}:${mult}:${monster.isBoss ? monster.bossPhase : 0}:${subjectMode}:${spellLvl}`;
    const mixAllowedNow = !MathEngine.getMixAddSub || MathEngine.getMixAddSub();
    const reusePaused = isPausedProblemStillAllowed(monster.pausedProblem, problemKey, monster.pausedProblemKey, mixAllowedNow);
    const problem = reusePaused
      ? monster.pausedProblem
      : resolveAdventureProblem(mCtx, {
          isGoldenWanted,
          wantedFact,
          wantedWord,
          allowMix: !isBossFinal,
        });
    const isSpellingProb = !!(problem && problem.subject === 'spelling');
    const isMixSpelling = isSpellingProb && subjectMode === 'mix';
    const stepText = isSpellingProb
      ? problem.abstract && problem.clue
        ? `${isMixSpelling ? '🎲 Math+Spelling Mix · ' : ''}💡 Clue: ${problem.clue}`
        : isBossP1
        ? `Boss Round 1/${bossMaxP}: Spell the word to shatter the Crystal Shield!`
        : isBossMid
        ? `Boss Round ${bossPh}/${bossMaxP}: Spell the word to crack the Royal Armour!`
        : isBossFinal
        ? `Boss Round ${bossMaxP}/${bossMaxP}: Spell the word for the Mega Crown Finisher!`
        : problem.mode === 'missing'
        ? (isMixSpelling
          ? '🎲 Math+Spelling Mix (change in Settings) · Pick the missing letter(s)!'
          : '🔤 Listen & pick the missing letter(s) to charge your Star Finisher!')
        : (isMixSpelling
          ? '🎲 Math+Spelling Mix (change in Settings) · Tap the right spelling!'
          : '🔤 Listen & tap the right British English spelling!')
      : isGoldenWanted
      ? '⭐ Golden Wanted Critter! Defeat for 2× Coins & Lucky Card Boost!'
      : problem && problem.isMixSurprise
      ? `✨ Surprise ${problem.op === '+' ? 'Addition (+)' : 'Subtraction (−)'} Spell! Watch the sign and charge a 1–3 Hit Star Finisher!`
      : isAddSub
      ? qMode === 'add'
        ? '➕ Addition Quest: Count together to charge a 1–3 Hit Star Finisher!'
        : '➖ Subtraction Quest: Take away gently to charge a 1–3 Hit Star Finisher!'
      : isDivide
      ? `Reverse Quest: Think what × ${mult} makes ${problem.a}!`
      : isBossP1
      ? `Boss Round 1/${bossMaxP}: Solve to shatter the Crystal Shield!`
      : isBossMid
      ? `Boss Round ${bossPh}/${bossMaxP}: Solve to crack the Royal Armour!`
      : isBossFinal
      ? `Boss Round ${bossMaxP}/${bossMaxP}: Solve for the Mega Crown Finisher!`
      : 'Solve to charge a snappy 1–3 Hit Star Finisher!';

    const badgeText = isGoldenWanted
      ? `⭐ WANTED · ${monster.name.toUpperCase()}`
      : isBossP1
      ? `🛡️ BOSS ROUND 1/${bossMaxP}`
      : isBossMid
      ? `⚡ BOSS ROUND ${bossPh}/${bossMaxP}`
      : isBossFinal
      ? `👑 BOSS FINAL ${bossMaxP}/${bossMaxP}`
      : isMixSpelling
      ? `🎲 MIX SPELLING · ${monster.name.toUpperCase()}`
      : `⚔️ ${monster.name.toUpperCase()}`;

    if (Entities.setHeroThinking) Entities.setHeroThinking(gameState, true);
    activeEncounterMonster = monster;
    activeEncounterProblem = problem;
    activeEncounterProblemKey = problemKey;
    UI.openMathChallenge({
      context: 'encounter',
      skillType: 'encounter',
      badgeKey: monster.isBoss ? 'boss' : 'encounter',
      badgeText,
      subHintText: stepText,
      problem,
      pausedState: reusePaused ? (monster.pausedState || null) : null,
      onWrong: () => {
        Missions.recordWrongMath(gameState.mission);
        if (Entities.applyWrongAnswerPenalty) {
          const pen = Entities.applyWrongAnswerPenalty(gameState, monster);
          if (pen && pen.knockedBack) {
            activeEncounterMonster = null;
            activeEncounterProblem = null;
            activeEncounterProblemKey = null;
            if (Entities.setHeroThinking) Entities.setHeroThinking(gameState, false);
            if (Entities.setEncounterHold) Entities.setEncounterHold(gameState);
            if (gameState.pendingToast) {
              UI.showToast(gameState.pendingToast);
              gameState.pendingToast = null;
            }
          }
          return pen;
        }
        return null;
      },
      onSwapQuestion: (oldProb) => {
        const oldKey = oldProb ? (oldProb.word || `${oldProb.a}${oldProb.op}${oldProb.b}`) : '';
        let fresh = null;
        for (let attempt = 0; attempt < 5; attempt++) {
          const cand = resolveAdventureProblem(mCtx, {
            isGoldenWanted: false,
            allowMix: !isBossFinal,
          });
          if (!cand) continue;
          fresh = cand;
          const candKey = cand.word || `${cand.a}${cand.op}${cand.b}`;
          if (candKey !== oldKey) break;
        }
        if (fresh) {
          activeEncounterProblem = fresh;
          activeEncounterProblemKey = `${monster.id}:${monster.monsterRound || 1}:${Date.now()}`;
        }
        return fresh;
      },
      onCancel: (pauseState) => {
        activeEncounterMonster = null;
        activeEncounterProblem = null;
        activeEncounterProblemKey = null;
        if (Entities.setHeroThinking) Entities.setHeroThinking(gameState, false);
        // Keep the exact same math question & hint/wrong/elapsed state when resuming this battle.
        monster.pausedProblem = problem;
        monster.pausedProblemKey = problemKey;
        monster.pausedState = pauseState || null;
        // ✕ really exits: hold ALL auto-encounters until the hero walks
        // away or taps GO/FIGHT, instead of rolling the next critter.
        gameState.pendingAutoEncounter = null;
        if (Entities.setEncounterHold) Entities.setEncounterHold(gameState);
        monster.engageCooldown = Math.max(monster.engageCooldown || 0, 4);
        if (gameState.monsters && gameState.hero) {
          gameState.monsters.forEach((other) => {
            if (!other.alive || other.charged || other.id === monster.id) return;
            if (Math.hypot(other.x - gameState.hero.x, other.y - gameState.hero.y) <= 0.14) {
              other.engageCooldown = Math.max(other.engageCooldown || 0, 4);
            }
          });
        }
        UI.showToast('👋 Battle paused — walk away, heal up, or tap GO / FIGHT when ready!');
      },
      onSuccess: (answerMeta) => {
        activeEncounterMonster = null;
        activeEncounterProblem = null;
        activeEncounterProblemKey = null;
        if (Entities.setHeroThinking) Entities.setHeroThinking(gameState, false);
        monster.pausedProblem = null;
        monster.pausedProblemKey = null;
        monster.pausedState = null;
        if (!monster.alive) {
          if (Entities.awardTeamAssist) Entities.awardTeamAssist(gameState, monster, problem, answerMeta || {});
        } else {
          Entities.chargeMonsterEncounter(gameState, monster, problem, answerMeta || {});
        }
      },
    });
  }

  function isCombatInputBlocked(allowDuringSpotlight) {
    if (!gameState || UI.isMathActive() || UI.isModalOpen()) return true;
    if (UI.isHintOpen && UI.isHintOpen()) return true;
    if (!allowDuringSpotlight && UI.isSpotlightBlockingWorld && UI.isSpotlightBlockingWorld()) return true;
    return false;
  }

  function handleHitAction() {
    const ag = UI.getActiveGuideState ? UI.getActiveGuideState() : null;
    const allowGuideTap = !!(
      ag &&
      (ag.stepKey === 'battle_hit' || ag.stepKey === 'battle_block' || ag.stepKey === 'battle_go' || ag.stepKey === 'skill_class_demo_block')
    );
    if (isCombatInputBlocked(allowGuideTap)) return;
    Audio.unlock();
    const res = Entities.performManualHit(gameState);
    if (res && res.promptMonster) {
      openMonsterEncounter(res.promptMonster, { manual: true });
    }
  }

  function handleClassSkill() {
    if (!gameState || UI.isModalOpen()) return;
    if (Entities.isClassSkillUnlocked && !Entities.isClassSkillUnlocked(gameState)) return;
    if (UI.isMathActive()) {
      UI.showToast('💡 Answer the question first, then tap Q!');
      return;
    }
    if (UI.isHintOpen && UI.isHintOpen()) {
      UI.showToast('💡 Close the hint first, then tap Q!');
      return;
    }
    const ag = UI.getActiveGuideState ? UI.getActiveGuideState() : null;
    const allowGuideTap = !!(ag && ag.guide === 'classSkill');
    if (isCombatInputBlocked(allowGuideTap)) return;
    if ((gameState.counterTiming && !gameState.counterTiming.resolved) || gameState.pendingBlockFinisher || gameState.pendingCounterStart) {
      UI.showToast('🛡️ Tap BLOCK first, then use Q!');
      return;
    }
    const hasChargedMob = !!(Entities.getChargedMonster && Entities.getChargedMonster(gameState));
    const bossDodging =
      !hasChargedMob &&
      ((gameState.boss && gameState.boss.alive && (gameState.boss.counterTurnTimer || 0) > 0) ||
        (Array.isArray(gameState.hazards) && gameState.hazards.length > 0));
    if (bossDodging) {
      UI.showToast('⚠️ Dodge the Boss attack first, then tap Q!');
      return;
    }
    Audio.unlock();
    if (!Entities.performClassSkill) return;
    const res = Entities.performClassSkill(gameState);
    if (res && res.ok) {
      const activeHeroCls = Entities.getActiveHeroClass ? Entities.getActiveHeroClass() : { id: 'knight' };
      if (UI.notifyGuideEvent) {
        UI.notifyGuideEvent('class_skill_used', {
          heroClassId: activeHeroCls.id,
          counterStarted: !!res.counterStarted,
          healedAmount: res.healedAmount || 0,
        });
      }
    } else if (res && !res.ok && res.reason === 'no_target') {
      if (Audio && Audio.hintChime) Audio.hintChime();
      UI.showToast(res.message || '🎯 Find a monster first — skill saved!');
    } else if (res && !res.ok && res.reason === 'cooldown' && res.skill) {
      UI.showToast(`⏳ ${res.skill.emoji} ${res.skill.fullName} recharging (${Math.ceil(res.remaining)}s)!`);
    } else if (res && !res.ok && res.reason === 'counter') {
      UI.showToast('🛡️ Tap BLOCK first, then tap Q!');
    } else if (res && !res.ok && res.reason === 'boss_dodge') {
      UI.showToast('⚠️ Dodge the Boss attack first, then tap Q!');
    }
  }

  function handleActionSkill(skillId) {
    if (!gameState || UI.isModalOpen()) return;
    if (UI.isMathActive()) {
      UI.showToast('💡 Answer the question first, then use your skill!');
      return;
    }
    const ag = UI.getActiveGuideState ? UI.getActiveGuideState() : null;
    const allowGuideTap = !!(ag && ag.guide === 'mapSkill' && ag.stepKey === `mapSkill_${skillId}`);
    if (isCombatInputBlocked(allowGuideTap)) return;
    if ((gameState.counterTiming && !gameState.counterTiming.resolved) || gameState.pendingBlockFinisher || gameState.pendingCounterStart) {
      UI.showToast('🛡️ Tap BLOCK first, then use your skill!');
      return;
    }
    const hasChargedMob = !!(Entities.getChargedMonster && Entities.getChargedMonster(gameState));
    const bossDodging =
      !hasChargedMob &&
      ((gameState.boss && gameState.boss.alive && (gameState.boss.counterTurnTimer || 0) > 0) ||
        (Array.isArray(gameState.hazards) && gameState.hazards.length > 0));
    if (bossDodging) {
      UI.showToast('⚠️ Dodge the Boss attack first, then use your skill!');
      return;
    }
    Audio.unlock();
    if (!Entities.performActionSkill) return;
    const res = Entities.performActionSkill(gameState, skillId);
    if (res && res.ok) {
      if (UI.notifyGuideEvent) UI.notifyGuideEvent('map_skill_used', { skillId });
    } else if (res && !res.ok) {
      if (res.reason === 'locked' && res.message) {
        Audio.wrongBonk();
        UI.showToast(res.message);
      } else if (res.reason === 'no_target') {
        if (Audio && Audio.hintChime) Audio.hintChime();
        UI.showToast(res.message || '🎯 Find a monster first — skill saved!');
      } else if (res.reason === 'cooldown' && res.skill) {
        UI.showToast(`⏳ ${res.skill.emoji} ${res.skill.fullName} recharging (${Math.ceil(res.remaining)}s)!`);
      } else if (res.reason === 'counter') {
        UI.showToast('🛡️ Tap BLOCK first, then use your skill!');
      } else if (res.reason === 'boss_dodge') {
        UI.showToast('⚠️ Dodge the Boss attack first!');
      }
    }
  }

  function triggerHeal() {
    const ag = UI.getActiveGuideState ? UI.getActiveGuideState() : null;
    const allowGuideTap = !!(ag && ag.guide === 'heal');
    const switchingFromEncounter = !!(
      gameState &&
      UI.isMathActive() &&
      UI.getActiveMathContext &&
      UI.getActiveMathContext() === 'encounter' &&
      !UI.isModalOpen()
    );
    if (!switchingFromEncounter && isCombatInputBlocked(allowGuideTap)) return;
    if ((gameState.counterTiming && !gameState.counterTiming.resolved) || gameState.pendingBlockFinisher || gameState.pendingCounterStart) return;
    Audio.unlock();
    const h = gameState.hero;
    if (h.cooldowns.heal > 0.05) {
      UI.showToast(`⏳ HEAL recharging (${Math.ceil(h.cooldowns.heal)}s)!`);
      return;
    }
    let resumeMonster = null;
    let savedCombo = h.comboCount || 0;
    if (switchingFromEncounter) {
      const savedPauseState = UI.closeMathChallenge(false, { silent: true });
      if (activeEncounterMonster && activeEncounterMonster.alive) {
        resumeMonster = activeEncounterMonster;
        resumeMonster.pausedProblem = activeEncounterProblem;
        resumeMonster.pausedProblemKey = activeEncounterProblemKey;
        resumeMonster.pausedState = savedPauseState || null;
      }
      activeEncounterMonster = null;
      activeEncounterProblem = null;
      activeEncounterProblemKey = null;
    }
    gameState.pendingAutoEncounter = null;
    gameState.hudTapGuardUntil = (gameState.time || 0) + 0.6;
    if (UI.notifyGuideEvent) UI.notifyGuideEvent('heal_used');
    const mCtx = getActiveMathContext();
    const healProblem = resolveAdventureProblem(mCtx, { allowMix: true });
    const isSpellingHeal = !!(healProblem && healProblem.subject === 'spelling');
    if (Entities.setHeroThinking) Entities.setHeroThinking(gameState, true);
    const holdAfterHeal = () => {
      if (Entities.setEncounterHold) Entities.setEncounterHold(gameState);
      if (gameState && gameState.monsters && gameState.hero) {
        gameState.monsters.forEach((other) => {
          if (!other.alive || other.charged) return;
          if (Math.hypot(other.x - gameState.hero.x, other.y - gameState.hero.y) <= 0.14) {
            other.engageCooldown = Math.max(other.engageCooldown || 0, 2.6);
          }
        });
      }
    };
    const restoreBattleAfterHeal = () => {
      if (gameState && gameState.hero) {
        gameState.hero.comboCount = Math.max(gameState.hero.comboCount || 0, savedCombo);
      }
      if (resumeMonster && resumeMonster.alive && gameState && gameState.monsters && gameState.monsters.includes(resumeMonster)) {
        openMonsterEncounterNow(resumeMonster, { manual: true, resumingFromHeal: true });
        return true;
      }
      return false;
    };
    UI.openMathChallenge({
      context: 'heal',
      skillType: 'heal',
      badgeKey: 'heal',
      problem: healProblem,
      subHintText: isSpellingHeal
        ? (healProblem.abstract && healProblem.clue ? `💡 Clue: ${healProblem.clue}` : '🔤 Spell to restore +40% HP and gain a golden shield!')
        : 'Solve to restore +40% HP and gain a golden shield!',
      onWrong: () => Missions.recordWrongMath(gameState.mission),
      onCancel: () => {
        if (Entities.setHeroThinking) Entities.setHeroThinking(gameState, false);
        if (!restoreBattleAfterHeal()) holdAfterHeal();
      },
      onSuccess: (answerMeta) => {
        if (Entities.setHeroThinking) Entities.setHeroThinking(gameState, false);
        Entities.executeHealSkill(gameState, answerMeta || {});
        if (!restoreBattleAfterHeal()) holdAfterHeal();
      },
    });
  }

  function triggerChestLock() {
    if (!gameState || gameState.chest.opened || UI.isMathActive() || UI.isModalOpen()) return;
    Audio.unlock();
    const mCtx = getActiveMathContext();
    const subjectMode = Spelling && Spelling.getSubjectMode ? Spelling.getSubjectMode() : 'math';
    const spellLvl = Spelling && Spelling.getEffectiveLevel ? Spelling.getEffectiveLevel(mCtx.multiplier) : mCtx.multiplier;
    const chestKey = `${mCtx.questMode}:${mCtx.multiplier}:${subjectMode}:${spellLvl}`;
    const mixAllowedNow = !MathEngine.getMixAddSub || MathEngine.getMixAddSub();
    const reuseChest = isPausedProblemStillAllowed(gameState.chestPausedProblem, chestKey, gameState.chestPausedProblemKey, mixAllowedNow);
    const chestProblem = reuseChest
      ? gameState.chestPausedProblem
      : resolveAdventureProblem(mCtx, { allowMix: true, isChest: true });
    const openBonusChestLock = () => {
      if (Entities.setHeroThinking) Entities.setHeroThinking(gameState, true);
      UI.openMathChallenge({
        context: 'chest',
        skillType: 'chest',
        badgeKey: 'chest',
        problem: chestProblem,
        pausedState: reuseChest ? (gameState.chestPausedState || null) : null,
        onWrong: () => Missions.recordWrongMath(gameState.mission),
        onCancel: (pauseState) => {
          if (Entities.setHeroThinking) Entities.setHeroThinking(gameState, false);
          gameState.chestPausedProblem = chestProblem;
          gameState.chestPausedProblemKey = chestKey;
          gameState.chestPausedState = pauseState || null;
          gameState.chestPausedHold = true;
          if (Entities.clearAutoRoute) Entities.clearAutoRoute(gameState);
          UI.showToast('🧰 Bonus Chest paused — tap SLIDE BACK, GO, or land to leave the island!');
        },
        onSuccess: (answerMeta) => {
          if (Entities.setHeroThinking) Entities.setHeroThinking(gameState, false);
          gameState.chestPausedProblem = null;
          gameState.chestPausedProblemKey = null;
          gameState.chestPausedState = null;
          gameState.chestPausedHold = false;
          gameState.islandMiniGameOffered = false;
          Entities.openIslandChest(gameState, answerMeta || {});
        },
      });
    };
    const canOfferMiniGame =
      !reuseChest &&
      !gameState.islandMiniGameOffered &&
      (gameState.biomeId === 'arctic_pairs' || gameState.biomeId === 'crystal_cave') &&
      window.StarlightCamp &&
      typeof window.StarlightCamp.openIslandMiniGame === 'function';
    if (canOfferMiniGame) {
      gameState.islandMiniGameOffered = true;
      window.StarlightCamp.openIslandMiniGame(gameState.biomeId, () => openBonusChestLock(), gameState);
      return;
    }
    openBonusChestLock();
  }

  function setupJoystick() {
    joystickZone.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      Audio.unlock();
      const rect = joystickZone.getBoundingClientRect();
      joystick.active = true;
      joystick.pointerId = e.pointerId;
      joystick.originX = rect.left + rect.width * 0.5;
      joystick.originY = rect.top + rect.height * 0.5;
      joystickZone.setPointerCapture(e.pointerId);
      updateJoystickFromEvent(e);
    });

    joystickZone.addEventListener('pointermove', (e) => {
      if (!joystick.active || e.pointerId !== joystick.pointerId) return;
      e.preventDefault();
      updateJoystickFromEvent(e);
    });

    function releaseJoystick(e) {
      if (!joystick.active || e.pointerId !== joystick.pointerId) return;
      joystick.active = false;
      joystick.pointerId = null;
      joystick.dx = 0;
      joystick.dy = 0;
      joystickKnob.style.transform = 'translate(0px, 0px)';
    }

    joystickZone.addEventListener('pointerup', releaseJoystick);
    joystickZone.addEventListener('pointercancel', releaseJoystick);
  }

  function updateJoystickFromEvent(e) {
    const dx = e.clientX - joystick.originX;
    const dy = e.clientY - joystick.originY;
    const d = Math.hypot(dx, dy);
    const maxR = joystick.maxRadius;
    const clamped = Math.min(d, maxR);
    const ang = Math.atan2(dy, dx);
    const kx = d > 2 ? Math.cos(ang) * clamped : 0;
    const ky = d > 2 ? Math.sin(ang) * clamped : 0;
    const norm = clamped / maxR;
    // Gentle deadzone + smooth curve so tiny thumb rests never jitter the hero
    if (norm < 0.12) {
      joystick.dx = 0;
      joystick.dy = 0;
    } else {
      const scaled = Math.pow((norm - 0.12) / 0.88, 1.15);
      joystick.dx = Math.cos(ang) * scaled;
      joystick.dy = Math.sin(ang) * scaled;
    }
    joystickKnob.style.transform = `translate(${kx.toFixed(1)}px, ${ky.toFixed(1)}px)`;
  }

  function setupCanvasInput() {
    // Tapping anywhere during Boss Intro Banter immediately skips to Question 1
    window.addEventListener('pointerdown', (e) => {
      if (gameState && gameState.bossIntroBanter && Entities.skipBossIntroBanter) {
        e.preventDefault();
        e.stopPropagation();
        Audio.unlock();
        Entities.skipBossIntroBanter(gameState);
      }
    }, true);

    canvas.addEventListener('pointermove', (e) => {
      const rect = canvas.getBoundingClientRect();
      cursorWorld = World.screenToWorld(e.clientX - rect.left, e.clientY - rect.top);
    });

    // Tap-to-move anywhere on canvas (A* auto-walk across paths & bridges) plus direct entity taps
    canvas.addEventListener('pointerdown', (e) => {
      if (!gameState || UI.isModalOpen() || UI.isMathActive()) return;
      e.preventDefault();
      Audio.unlock();
      const rect = canvas.getBoundingClientRect();
      const wpt = World.screenToWorld(e.clientX - rect.left, e.clientY - rect.top);
      cursorWorld = wpt;

      // 1. Tap Biome NPC -> Open Spellbook if nearby, else auto-walk over to them!
      const owl = World.LANDMARKS.owlSage;
      if (Math.hypot(wpt.x - owl.x, wpt.y - owl.y) < 0.055) {
        if (Math.hypot(gameState.hero.x - owl.x, gameState.hero.y - owl.y) < 0.16) {
          UI.openSpellbook(gameState);
        } else if (Entities.setAutoRoute) {
          Entities.setAutoRoute(gameState, owl.x, owl.y + 0.03, 'Owl Sage');
          if (Entities.addTapRipple) Entities.addTapRipple(gameState, owl.x, owl.y, '#9be8ff');
        }
        return;
      }

      // 1b. Tap Island Return Pad (SLIDE BACK / HOP BACK, pad or floating pill below pad) -> leave island reliably!
      const rp = World.LANDMARKS.islandReturnPad;
      const dRp = rp
        ? Math.min(
            Math.hypot(wpt.x - rp.x, wpt.y - rp.y),
            Math.hypot(wpt.x - rp.x, wpt.y - (rp.y + 0.036)),
            Math.hypot(wpt.x - rp.x, wpt.y - (rp.y - 0.024))
          )
        : 99;
      const heroOnOrNearIsland = !!(
        rp &&
        ((World.pointInIsland && World.pointInIsland(gameState.hero.x, gameState.hero.y)) ||
          Math.hypot(gameState.hero.x - rp.x, gameState.hero.y - rp.y) < 0.14)
      );
      if (rp && heroOnOrNearIsland && dRp < 0.078) {
        if (Entities.triggerIslandReturn) {
          Entities.triggerIslandReturn(gameState);
          if (Entities.addTapRipple) Entities.addTapRipple(gameState, rp.x, rp.y, '#8cf6ff');
        }
        return;
      }

      // 1c. Tap Bounce Pad / Ice Slide Ramp (pad or floating pill) from mainland:
      // If already near, bounce immediately on tap; if far away, walk over and bounce on arrival!
      const mbTap = World.LANDMARKS.bounceMushroom;
      const dMb = mbTap ? Math.min(Math.hypot(wpt.x - mbTap.x, wpt.y - mbTap.y), Math.hypot(wpt.x - mbTap.x, wpt.y - (mbTap.y - 0.042))) : 99;
      if (
        mbTap &&
        (!World.pointInIsland || !World.pointInIsland(gameState.hero.x, gameState.hero.y)) &&
        dMb < 0.062
      ) {
        const heroNearPad = Math.hypot(gameState.hero.x - mbTap.x, gameState.hero.y - mbTap.y) <= Math.max((mbTap.radius || 0.048) + 0.04, 0.095);
        if (heroNearPad && Entities.triggerBounceMushroom) {
          Entities.triggerBounceMushroom(gameState);
          if (Entities.addTapRipple) Entities.addTapRipple(gameState, mbTap.x, mbTap.y, '#ffcf66');
        } else if (Entities.setAutoRoute) {
          Entities.setAutoRoute(gameState, mbTap.x, mbTap.y, mbTap.label || 'Bounce Pad', { allowBounce: true });
          if (Entities.addTapRipple) Entities.addTapRipple(gameState, mbTap.x, mbTap.y, '#ffcf66');
        }
        return;
      }

      // 2. Tap Island Bonus Chest -> Open if nearby, auto-walk if on island, else route to Bounce Pad!
      if (!gameState.chest.opened) {
        const ch = gameState.chest;
        const dCh = Math.min(
          Math.hypot(wpt.x - ch.x, wpt.y - ch.y),
          Math.hypot(wpt.x - ch.x, wpt.y - (ch.y - 0.035))
        );
        if (dCh < 0.062) {
          if (Math.hypot(gameState.hero.x - ch.x, gameState.hero.y - ch.y) < 0.11) {
            triggerChestLock();
          } else if (World.pointInIsland(gameState.hero.x, gameState.hero.y)) {
            if (Entities.setAutoRoute) Entities.setAutoRoute(gameState, ch.x, ch.y, 'Bonus Chest');
          } else {
            const mb = World.LANDMARKS.bounceMushroom;
            if (mb && Entities.setAutoRoute) {
              Entities.setAutoRoute(gameState, mb.x, mb.y, mb.label || 'Bounce Pad', { allowBounce: true });
              if (Entities.addTapRipple) Entities.addTapRipple(gameState, mb.x, mb.y, '#ffcf66');
            }
            const padHint =
              (mb && mb.hintToast) ||
              '🍄 Heading to the Bounce Pad to reach the Island Chest!';
            UI.showToast(padHint);
          }
          return;
        }
      }

      // 3. Tap an alive monster -> HIT if already charged in reach, else auto-walk straight to battle!
      const tappedMob = (gameState.monsters || []).find(
        (m) => m.alive && Math.hypot(wpt.x - m.x, wpt.y - m.y) < (m.isBoss ? 0.075 : 0.058)
      );
      if (tappedMob) {
        if (tappedMob.charged) {
          handleHitAction();
        } else if (Math.hypot(gameState.hero.x - tappedMob.x, gameState.hero.y - tappedMob.y) < 0.14) {
          openMonsterEncounter(tappedMob, { manual: true });
        } else if (Entities.setAutoRoute) {
          Entities.setAutoRoute(gameState, tappedMob.x, tappedMob.y, tappedMob.name);
          if (Entities.addTapRipple) Entities.addTapRipple(gameState, tappedMob.x, tappedMob.y, '#ff8e72');
        }
        return;
      }

      // 4. Tap Companion Pet -> Happy Flip, Hop, Hearts & Chirp!
      // Checked AFTER interactive landmarks & monsters with a tight body radius so Sparky never steals clicks!
      if (gameState.pet) {
        const petBodyY = gameState.pet.y - (gameState.pet.zHeight || 0.024);
        const dPet = Math.min(
          Math.hypot(wpt.x - gameState.pet.x, wpt.y - gameState.pet.y),
          Math.hypot(wpt.x - gameState.pet.x, wpt.y - petBodyY)
        );
        if (dPet < 0.042) {
          if (Entities.petTheCompanion) Entities.petTheCompanion(gameState);
          return;
        }
      }

      // Open-ground tap-to-walk is intentionally disabled to prevent accidental misclicks near joystick/skills.
      // Movement is strictly via Joystick, WASD/Arrows, GO button, or direct entity/Big Map taps.
    });
  }

  function isTypingTarget(el) {
    if (!el || !el.tagName) return false;
    const tag = el.tagName.toUpperCase();
    return tag === 'INPUT' || tag === 'TEXTAREA' || !!el.isContentEditable;
  }

  function setupKeyboard() {
    let lastMathAnswerAt = 0;
    window.addEventListener('keydown', (e) => {
      const key = e.key.toLowerCase();
      if (isTypingTarget(e.target)) {
        if (key === 'escape') UI.closeAllOverlays();
        return;
      }
      if (UI.isStartPageOpen && UI.isStartPageOpen()) {
        if (key === 'escape') UI.closeAllOverlays();
        return;
      }
      Audio.unlock();

      if (gameState && gameState.bossIntroBanter && Entities.skipBossIntroBanter) {
        if (key === ' ' || key === 'enter' || key === 'escape') {
          e.preventDefault();
          Entities.skipBossIntroBanter(gameState);
          return;
        }
      }

      if (UI.isSpotlightActive && UI.isSpotlightActive()) {
        if (UI.isKeyAllowedDuringSpotlight && !UI.isKeyAllowedDuringSpotlight(key)) {
          e.preventDefault();
          if (UI.nudgeSpotlight) UI.nudgeSpotlight();
          return;
        }
      }
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) {
        e.preventDefault();
      }
      if (
        ['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd'].includes(key) &&
        !UI.isModalOpen() &&
        !UI.isMathActive()
      ) {
        // Never let a focused HUD button (like GO!) swallow or conflict with arrow-key movement.
        if (document.activeElement && document.activeElement.tagName === 'BUTTON' && typeof document.activeElement.blur === 'function') {
          document.activeElement.blur();
        }
        if (gameState && gameState.autoRoute) {
          gameState.autoRoute = null;
        }
      }
      keys[key] = true;

      if (key === 'f8') {
        e.preventDefault();
        debugMode = !debugMode;
        const chk = document.getElementById('settingsDebugToggle');
        if (chk) chk.checked = debugMode;
        UI.showToast(debugMode ? '🗺️ Debug Calibration Overlay ON (F8)' : '🗺️ Debug Overlay OFF');
        return;
      }

      if (key === 'escape') {
        if (UI.isSpotlightActive && UI.isSpotlightActive() && UI.skipActiveGuide) {
          UI.skipActiveGuide();
          return;
        }
        UI.closeAllOverlays();
        return;
      }

      if (key === 'b') {
        if (document.getElementById('spellbookModal').classList.contains('hidden')) {
          UI.openSpellbook(gameState);
        } else {
          UI.closeSpellbook();
        }
        return;
      }

      if (key === 'c') {
        const albumEl = document.getElementById('albumModal');
        if (albumEl && albumEl.classList.contains('hidden')) {
          UI.openAlbumModal();
        } else {
          UI.closeAlbumModal();
        }
        return;
      }

      if (key === 'p') {
        const shopEl = document.getElementById('shopModal');
        if (shopEl && shopEl.classList.contains('hidden')) {
          UI.openShopModal();
        } else {
          UI.closeShopModal();
        }
        return;
      }

      if (key === 'm') {
        const bigMapEl = document.getElementById('bigMapModal');
        if (bigMapEl && bigMapEl.classList.contains('hidden')) {
          UI.openBigMapModal();
        } else {
          UI.closeBigMapModal();
        }
        return;
      }

      if (key === 'j') {
        const dailyEl = document.getElementById('dailyModal');
        if (dailyEl && dailyEl.classList.contains('hidden')) {
          UI.openDailyModal();
        } else {
          UI.closeDailyModal();
        }
        return;
      }

      if (key === 'q') {
        if (!UI.isModalOpen()) {
          handleClassSkill();
        }
        return;
      }

      if (key === 'v' && !UI.isModalOpen()) {
        if (UI.isSpellingChallengeActive && UI.isSpellingChallengeActive()) {
          if (UI.speakActiveSpelling) UI.speakActiveSpelling();
          return;
        }
        if (window.StarlightVoice && window.StarlightVoice.isSupported()) {
          const on = window.StarlightVoice.toggle();
          UI.showToast(on ? '🗣️ Voice Read-Aloud ON' : '🗣️ Voice Read-Aloud OFF');
        } else {
          UI.showToast('🗣️ Voice Read-Aloud is unavailable in this browser.');
        }
        return;
      }

      if (key === 'h' && !UI.isModalOpen()) {
        UI.toggleMathHint();
        return;
      }

      if (key === 'f9') {
        e.preventDefault();
        const devEl = document.getElementById('devModal');
        if (devEl && devEl.classList.contains('hidden')) {
          UI.openDevModal();
        } else {
          UI.closeDevModal();
        }
        return;
      }

      if (key === ' ' || key === 'enter') {
        if (e.repeat) return;
        if (!UI.isMathActive() && !UI.isModalOpen()) {
          e.preventDefault();
          handleHitAction();
        }
        return;
      }

      if (key === '1' || key === '2' || key === '3' || key === '4') {
        if (e.repeat) return;
        const idx = Number(key) - 1;
        if (UI.isMathActive()) {
          e.preventDefault();
          lastMathAnswerAt = typeof performance !== 'undefined' ? performance.now() : Date.now();
          UI.handleAnswerPick(idx);
        } else if (!UI.isModalOpen()) {
          const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
          if (nowMs - lastMathAnswerAt < 450) return;
          if (key === '1') handleHitAction();
          else if (key === '2') triggerHeal();
          else if (key === '3') handleActionSkill('frost_dash');
          else if (key === '4') handleActionSkill('star_whirlwind');
        }
        return;
      }

      if (!UI.isMathActive() && !UI.isModalOpen()) {
        if (e.repeat) return;
        if (key === '5') handleActionSkill('prism_beam');
        else if (key === '6') handleActionSkill('dragon_meteor');
      }
    });

    window.addEventListener('keyup', (e) => {
      const key = e.key.toLowerCase();
      keys[key] = false;
    });

    function clearMovementInputs() {
      Object.keys(keys).forEach((k) => {
        keys[k] = false;
      });
      if (joystick.active) {
        joystick.active = false;
        joystick.pointerId = null;
        joystick.dx = 0;
        joystick.dy = 0;
        if (joystickKnob) joystickKnob.style.transform = 'translate(0px, 0px)';
      }
    }

    window.addEventListener('blur', clearMovementInputs);
    window.addEventListener('pagehide', clearMovementInputs);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) clearMovementInputs();
    });
  }

  function getMoveInput() {
    if (UI.isSpotlightActive && UI.isSpotlightActive()) {
      return { moveX: 0, moveY: 0 };
    }
    let mx = 0;
    let my = 0;
    if (keys['w'] || keys['arrowup']) my -= 1;
    if (keys['s'] || keys['arrowdown']) my += 1;
    if (keys['a'] || keys['arrowleft']) mx -= 1;
    if (keys['d'] || keys['arrowright']) mx += 1;
    if (joystick.active) {
      mx += joystick.dx;
      my += joystick.dy;
    }
    return { moveX: mx, moveY: my };
  }

  function saveResumeNow() {
    if (!gameState || gameState.devSandboxBoss || !Storage || !Storage.updateSection || !Entities.serializeResume) return;
    if (Storage.getActiveProfileId && gameState.profileId != null && gameState.profileId !== Storage.getActiveProfileId()) return;
    const snap = Entities.serializeResume(gameState);
    if (!Storage.hasProgress || !Storage.hasProgress()) {
      const hasSnapProg = !!(
        snap && (
          (snap.stageIndex || 0) > 0 ||
          snap.phase === 'clue' ||
          snap.chestOpened ||
          (snap.defeatedInStage || 0) > 0 ||
          (snap.stats && ((snap.stats.monstersDefeated || 0) > 0 || (snap.stats.correctAnswers || 0) > 0 || (snap.stats.coinsEarned || 0) > 0))
        )
      );
      if (!hasSnapProg) return;
    }
    Storage.updateSection('resume', snap);
  }

  function loop(ts) {
    if (!lastTs) lastTs = ts;
    const rawDt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
    lastTs = ts;

    const mathSlowMo = UI.isMathActive();
    if (mathSlowMo && !wasMathActive && gameState && Entities.setHeroThinking && !gameState.hero.isThinking) {
      Entities.setHeroThinking(gameState, true);
    } else if (wasMathActive && !mathSlowMo && gameState && Entities.setHeroThinking) {
      Entities.setHeroThinking(gameState, false);
    }
    wasMathActive = mathSlowMo;
    const Coop = window.StarlightCoop;
    const inCoop = !!(Coop && Coop.isInCoop && Coop.isInCoop());
    // Solo pauses on math/modals; Co-op keeps world ticking during math while Thinking Shield protects the hero!
    const modalPaused = UI.isModalOpen() || mathSlowMo || (UI.isSpotlightBlockingWorld && UI.isSpotlightBlockingWorld());
    const coopMathLive = inCoop && mathSlowMo && !UI.isModalOpen();
    const timeScale = modalPaused && !coopMathLive ? 0 : 1.0;
    const simDt = rawDt * timeScale;

    if (!modalPaused && !document.hidden && window.StarlightParent) {
      playTimeBuffer += rawDt;
      if (playTimeBuffer >= 15) {
        const whole = Math.floor(playTimeBuffer);
        playTimeBuffer -= whole;
        window.StarlightParent.addPlaySeconds(whole);
      }
    }

    if (mathSlowMo) UI.tickMathTimer(rawDt);

    if (gameState) {
      const profileMismatch = !!(
        Storage &&
        Storage.getActiveProfileId &&
        gameState.profileId != null &&
        gameState.profileId !== Storage.getActiveProfileId()
      );
      if (profileMismatch) {
        requestAnimationFrame(loop);
        return;
      }
      resumeSaveTimer += rawDt;
      if (resumeSaveTimer >= 2) {
        resumeSaveTimer = 0;
        saveResumeNow();
      }
      if (simDt > 0) {
        World.updateAmbient(simDt);
        const holdForBanter = !!(gameState && gameState.bossIntroBanter);
        Entities.update(gameState, simDt, (mathSlowMo || holdForBanter) ? { moveX: 0, moveY: 0 } : getMoveInput(), {
          onOpenSpellbook: () => UI.openSpellbook(gameState),
          onOpenChestLock: () => triggerChestLock(),
          onMonsterEncounter: (monster) => openMonsterEncounter(monster),
          onOwlWrongZone: (evt) => {
            // Never auto-pop Owl Sage's hint card! Show a gentle toast & pulse 💡 HINT so kids choose when to tap it.
            if (UI.onWrongZoneGentle) {
              UI.onWrongZoneGentle(evt);
            } else {
              UI.showToast(
                `🦉 That's Signpost #${evt.zone.number}! Walk to the signpost for ${evt.clue.prompt} — tap 💡 HINT for help!`
              );
            }
          },
          onZoneUnlocked: () => {
            UI.hideStandaloneHint();
          },
          onClueRevealed: (res) => {
            UI.hideStandaloneHint();
            if (res && res.clue && UI.showNextStationBanner) {
              UI.showNextStationBanner(res.clue, { halfTransition: !!res.halfTransition, delayMs: 1500 });
            }
          },
          onMissionVictory: (res) => {
            if (window.StarlightParent) {
              if (playTimeBuffer >= 1) {
                window.StarlightParent.addPlaySeconds(Math.floor(playTimeBuffer));
                playTimeBuffer = 0;
              }
              window.StarlightParent.recordSessionComplete();
            }
            UI.openVictoryModal(res, gameState);
          },
        });
        if (inCoop && Coop.sendHeroState) {
          coopSendTimer += rawDt;
          if (coopSendTimer >= 0.075 || (gameState.hero.attackPoseTimer || 0) > 0.31) {
            coopSendTimer = 0;
            Coop.sendHeroState(gameState.hero);
          }
        }
      }

      const activeBossAlive = !!(gameState.boss && gameState.boss.alive);
      if (Audio && Audio.setBossMode) {
        Audio.setBossMode(activeBossAlive);
      }
      // Always ease back to normal zoom before dodging Boss attacks, spotting minions, or solving a battle card
      const mustClearZoom =
        mathSlowMo ||
        (gameState.hazards && gameState.hazards.length > 0) ||
        (activeBossAlive && ((gameState.boss.counterTurnTimer || 0) > 0 || gameState.boss.minionShieldActive));
      if (mustClearZoom && World.clearCinematicZoom) {
        World.clearCinematicZoom();
      }

      const cssW = window.innerWidth;
      const cssH = window.innerHeight;
      World.updateCamera(
        cssW,
        cssH,
        gameState.hero.x,
        gameState.hero.y,
        rawDt,
        gameState.hero.vx,
        gameState.hero.vy
      );

      ctx.clearRect(0, 0, cssW, cssH);
      const activeDuelNow = !!(
        (gameState.counterTiming && !gameState.counterTiming.resolved) ||
        gameState.pendingBlockFinisher ||
        (Entities.getChargedMonster && Entities.getChargedMonster(gameState))
      );
      World.drawBackground(ctx, { hero: gameState.hero, inDuel: activeDuelNow });
      World.drawMissionZones(ctx, gameState.mission, gameState.time);
      if (World.drawAutoRoute && gameState.autoRoute) {
        World.drawAutoRoute(ctx, gameState.autoRoute, gameState.hero, gameState.time);
      }
      Entities.drawAll(ctx, gameState);
      World.drawForegroundAmbient(ctx);
      World.drawSessionTint(ctx, gameState.mission.sessionInfo.tintColor);
      if (World.drawQuestArrow && !mathSlowMo) {
        World.drawQuestArrow(ctx, gameState.mission, gameState.hero, gameState.monsters, gameState.time);
      }

      if (mathSlowMo) {
        const grad = ctx.createRadialGradient(
          cssW * 0.5,
          cssH * 0.45,
          Math.min(cssW, cssH) * 0.25,
          cssW * 0.5,
          cssH * 0.5,
          Math.max(cssW, cssH) * 0.72
        );
        grad.addColorStop(0, 'rgba(12, 24, 52, 0)');
        grad.addColorStop(1, 'rgba(18, 30, 68, 0.42)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, cssW, cssH);
      }

      if (debugMode) {
        World.drawDebugOverlay(ctx, cursorWorld, gameState.hero, gameState.mission);
      }

      UI.updateHud(gameState);
    }

    requestAnimationFrame(loop);
  }

  async function boot() {
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
    window.addEventListener('orientationchange', scheduleResizeCanvas);
    if (window.visualViewport && window.visualViewport.addEventListener) {
      window.visualViewport.addEventListener('resize', resizeCanvas);
    }
    document.addEventListener('gesturestart', (e) => e.preventDefault(), { passive: false });

    UI.init({
      onHitAction: handleHitAction,
      onOpenMonsterEncounter: (monster) => openMonsterEncounter(monster, { manual: true }),
      onHealTap: triggerHeal,
      onClassSkill: handleClassSkill,
      onActionSkill: handleActionSkill,
      onOpenSpellbook: () => UI.openSpellbook(gameState),
      onOpenSettings: () => UI.openSettings(debugMode),
      onOrientationRefresh: scheduleResizeCanvas,
      onSwitchSession: (m, biomeId, questMode, extraOpts) =>
        startSession(m, Object.assign({
          biomeId: biomeId || undefined,
          questMode: questMode || 'multiply',
        }, extraOpts || {})),
      onCoopStartAdventure: (pkt) =>
        startSession(pkt && pkt.multiplier != null ? pkt.multiplier : 1, {
          biomeId: (pkt && pkt.biomeId) || 'windmill_meadow',
          questMode: (pkt && pkt.questMode) || 'multiply',
          coopSession: true,
          coopSeed: pkt && pkt.seed,
          coopStageIndex: pkt && pkt.stageIndex ? pkt.stageIndex : 0,
          targetZoneId: pkt && pkt.targetZoneId,
        }),
      onDebugToggled: (val) => {
        debugMode = !!val;
      },
      getGameState: () => gameState,
    });

    setupJoystick();
    setupCanvasInput();
    setupKeyboard();
    if (window.StarlightPWA && window.StarlightPWA.init) {
      window.StarlightPWA.init();
    }

    try {
      await Assets.loadAll((done, total, key) => UI.setLoadingProgress(done, total, key));
      if (window.StarlightShop && window.StarlightShop.getEquippedVisuals) {
        const eq = window.StarlightShop.getEquippedVisuals();
        if (eq && eq.pet && eq.pet.sprite && eq.pet.sprite !== 'pet_dragon') {
          await Assets.loadKeys([eq.pet.sprite]);
        }
      }
    } catch (err) {
      console.error('Asset loading issue:', err);
      UI.setLoadingProgress(1, 1, 'ready');
    }

    const savedResume = Storage && Storage.getSave ? Storage.getSave().resume : null;
    await startSession(MathEngine.getActiveSession(), {
      biomeId: MathEngine.getActiveBiome ? MathEngine.getActiveBiome() : 'windmill_meadow',
      questMode: MathEngine.getQuestMode ? MathEngine.getQuestMode() : 'multiply',
      resume: savedResume,
    });
    window.addEventListener('beforeunload', saveResumeNow);
    document.addEventListener('visibilitychange', () => { if (document.hidden) saveResumeNow(); });

    if (Storage && Storage.subscribe) {
      Storage.subscribe((save, reason) => {
        if (reason === 'import' || reason === 'reset' || reason === 'profile') {
          if (Spelling && Spelling.resetSubjectHistory) Spelling.resetSubjectHistory();
          if (UI && UI.resetGuideSession) UI.resetGuideSession();
          if (UI && UI.resetGearReminder) UI.resetGearReminder();
          startSession(MathEngine.getActiveSession(), {
            biomeId: MathEngine.getActiveBiome ? MathEngine.getActiveBiome() : 'windmill_meadow',
            questMode: MathEngine.getQuestMode ? MathEngine.getQuestMode() : 'multiply',
            resume: save && save.resume ? save.resume : null,
            skipHeroSync: true,
            silentToast: true,
          });
        }
      });
    }

    window.__STARLIGHT__ = {
      get state() {
        return gameState;
      },
      get debugMode() {
        return debugMode;
      },
      setDebug(v) {
        debugMode = !!v;
      },
      startSession,
      biomes: Biomes,
      collection: window.StarlightCollection,
      shop: window.StarlightShop,
      daily: window.StarlightDaily,
      voice: window.StarlightVoice,
      parent: window.StarlightParent,
      certificate: window.StarlightCertificate,
      pwa: window.StarlightPWA,
      coop: window.StarlightCoop,
      storage: Storage,
      world: World,
      missions: Missions,
      assets: Assets,
      math: MathEngine,
      spelling: Spelling,
      ui: UI,
    };

    if (window.StarlightCoop && window.StarlightCoop.subscribe) {
      window.StarlightCoop.subscribe((evt, _snap, pl) => {
        if (!gameState) return;
        if (evt === 'party_state' || evt === 'hero_state' || evt === 'thinking' || evt === 'peer_left') {
          if (Entities.syncRemotePlayers) Entities.syncRemotePlayers(gameState);
        } else if (evt === 'emote' && Entities.applyCoopEmote) {
          Entities.applyCoopEmote(gameState, pl);
        } else if (evt === 'sticker' && Entities.applyCoopSticker) {
          Entities.applyCoopSticker(gameState, pl);
        } else if (evt === 'seal_break' && Entities.applyCoopSealBreak) {
          Entities.applyCoopSealBreak(gameState, pl);
        } else if (evt === 'team_combo' && Entities.applyCoopTeamCombo) {
          Entities.applyCoopTeamCombo(gameState, pl);
        } else if (evt === 'team_clash' && Entities.applyCoopTeamClash) {
          Entities.applyCoopTeamClash(gameState, pl);
        } else if (evt === 'monster_windup' && Entities.applyCoopMonsterWindup) {
          Entities.applyCoopMonsterWindup(gameState, pl);
        } else if (evt === 'skill_ripple' && Entities.applyCoopSkillRipple) {
          Entities.applyCoopSkillRipple(gameState, pl);
        } else if (evt === 'boss_sync' && Entities.applyCoopBossSync) {
          Entities.applyCoopBossSync(gameState, pl);
        } else if (evt === 'zone_unlock' && Entities.applyCoopZoneUnlock) {
          const zRes = Entities.applyCoopZoneUnlock(gameState, pl);
          if (zRes && zRes.event === 'unlock') UI.hideStandaloneHint();
        } else if (evt === 'world_sync' && Entities.applyCoopWorldSync) {
          Entities.applyCoopWorldSync(gameState, pl);
        } else if (evt === 'host_disconnected' || evt === 'left') {
          if (Entities.handleCoopEnded) Entities.handleCoopEnded(gameState);
        }
      });
    }

    if (UI.checkJoinLinkOnBoot) {
      UI.checkJoinLinkOnBoot();
    }

    requestAnimationFrame(loop);
  }

  boot();
})();
