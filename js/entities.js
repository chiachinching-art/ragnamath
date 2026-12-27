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

  const BOSS_TAUNTS = {
    intro: 'Heh! Crack my Crystal Shield!',
    phase1Hits: ['Whoa! My shield is wobbling!', 'Hey! Stop skip-counting so fast!', 'Oof! Almost cracked!'],
    phase2Start: 'WHOA! Phase 2 — Golden Crown Power!',
    phase2Hits: ['My golden crown is shaking!', 'No way! You are a math hero!', 'Aaaah! Final hit incoming!'],
  };

  function dist(ax, ay, bx, by) {
    return Math.hypot(bx - ax, by - ay);
  }

  function createGameState(multiplier, biomeId, questMode) {
    const m = multiplier != null ? multiplier : MathEngine.getActiveSession();
    const resolvedBiomeId =
      biomeId ||
      (MathEngine.getActiveBiome ? MathEngine.getActiveBiome() : 'windmill_meadow');
    const resolvedMode =
      questMode ||
      (MathEngine.getQuestMode ? MathEngine.getQuestMode() : 'multiply');
    const activeBiome = World.setBiome ? World.setBiome(resolvedBiomeId) : null;
    const spawn = World.LANDMARKS.heroSpawn;
    const mission = Missions.createMissionState(m, resolvedBiomeId, resolvedMode);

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
        hitFlash: 0,
        shieldTimer: 0,
        bounceCooldown: 0,
        owlCooldown: 0,
        bounceArc: null,
        cooldowns: { heal: 0 },
        maxCooldowns: { heal: 5.5 },
        comboCount: 0,
        feverTimer: 0,
        feverDuration: 18,
      },
      pet: {
        x: spawn.x - 0.04,
        y: spawn.y + 0.018,
        facing: 1,
        zHeight: 0.024,
        hoverPhase: 0,
        turnSquish: 0,
        sparkleTimer: 0,
      },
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
      loots: [],
      popups: [],
      slashes: [],
      bursts: [],
      beams: [],
      particles: [],
      dustPuffs: [],
      afterimages: [],
      tapRipples: [],
      pendingToast: null,
    };

    World.CRATE_SPOTS.forEach((c) => {
      state.crates.push({
        id: nextId++,
        x: c.x,
        y: c.y,
        hp: 25,
        maxHp: 25,
        alive: true,
        respawnTimer: 0,
        hitFlash: 0,
      });
    });

    const firstZone = Missions.getActiveZone(mission);
    if (firstZone) {
      spawnStageSquad(state, firstZone, Missions.getWaveTemplate(0, state.biomeId));
    }

    applySavedHero(state);

    World.snapCamera(spawn.x, spawn.y);
    return state;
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
      taunt: bossFlag ? { text: taunts.intro, timer: 5.5 } : null,
      emote: null,
      wanderTarget: { x, y },
      wanderTimer: 2.0,
      // v3 Encounter / Skip-Count Hit Charge state
      charged: false,
      stepValue: 1,
      hitsTotal: 1,
      hitsDone: 0,
      targetValue: 1,
      speedCritCharged: false,
      questionLabel: '',
    };
  }

  function spawnStageSquad(state, zone, waveTemplate) {
    state.monsters = [];
    state.boss = null;
    state.engagedMonsterId = null;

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
        state.monsters.push(m);
        if (m.isBoss) state.boss = m;
        spawnSparkles(state, sx, sy, m.isBoss ? '#ffe44d' : '#a8f7ff', m.isBoss ? 22 : 10, 0.09);
        idx += 1;
      }
    });

    if (state.boss) {
      Audio.bossWarning();
      state.pendingToast = `👑 Final Zone #${zone.number}! Phase 1: Break ${state.boss.name}'s Shield!`;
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
    return best;
  }

  function chargeMonsterEncounter(state, monster, problem, opts = {}) {
    if (!monster || !monster.alive || !problem) return null;
    const h = state.hero;
    const isDivide = problem.op === '÷' || (state.mission && state.mission.questMode === 'divide');
    const step = isDivide ? 1 : Math.max(1, state.mission ? state.mission.multiplier : 1);
    const totalTaps = isDivide
      ? Math.max(1, Math.round(problem.answer))
      : Math.max(1, Math.round(problem.answer / step));

    // Clear any prior charge
    state.monsters.forEach((other) => {
      if (other.id !== monster.id) other.charged = false;
    });

    monster.charged = true;
    monster.stepValue = step;
    monster.hitsTotal = totalTaps;
    monster.hitsDone = 0;
    monster.targetValue = problem.answer;
    monster.speedCritCharged = !!opts.speedCrit;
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
    } else if (opts.speedCrit) {
      Audio.critFanfare();
    } else {
      Audio.skillOpen();
    }

    if (opts.speedCrit) {
      const bonus = h.feverTimer > 0 ? 10 : 5;
      h.coins += bonus;
      syncHeroToStorage(state);
      addPopup(state, h.x, h.y - 0.08, `⚡ SPEED CRIT! +${bonus}🪙`, '#ffe54d', 1.25);
    }

    const tapMsg = totalTaps === 1
      ? '✨ 1 HIT FINISHER READY!'
      : `⚔️ TAP HIT ${totalTaps}× (+${step} each)!`;
    addPopup(state, monster.x, monster.y - 0.075, tapMsg, '#8ef5ff', 1.2);
    addBurst(state, monster.x, monster.y, 'strike', 0.065);
    spawnSparkles(state, monster.x, monster.y, '#ffe866', 14, 0.09);

    return monster;
  }

  function performManualHit(state) {
    const h = state.hero;
    if (h.bounceArc) return { hit: false, reason: 'bouncing' };
    if (h.hitCooldown > 0) return { hit: false, reason: 'cooldown' };

    const m = getChargedMonster(state);
    if (m) {
      h.hitCooldown = 0.22;
      h.attackWindup = 0.05;
      h.attackLunge = 0.24;

      // Gently pull Hero into crisp melee range if they drifted a bit
      const dx = m.x - h.x;
      const dy = m.y - h.y;
      const d = Math.hypot(dx, dy);
      if (d > 0.085) {
        const pull = Math.min(d - 0.065, 0.06);
        const res = World.resolveMovement(h.x, h.y, h.x + (dx / d) * pull, h.y + (dy / d) * pull);
        h.x = res.x;
        h.y = res.y;
      }

      const ang = Math.atan2(m.y - h.y, m.x - h.x);
      const nf = m.x >= h.x ? 1 : -1;
      if (nf !== h.facing) {
        h.facing = nf;
        h.turnSquish = 0.7;
      }

      m.hitsDone += 1;
      const currentCount = m.hitsDone * m.stepValue;
      const isFinisher = m.hitsDone >= m.hitsTotal;

      if (!isFinisher) {
        // Normal manual Skip-Count strike!
        const remainFrac = Math.max(0.08, (m.hitsTotal - m.hitsDone) / m.hitsTotal);
        if (m.isBoss) {
          // Phase 1 drains 100% -> 55%; Phase 2 drains 50% -> 8%
          const hpFrac = m.bossPhase === 1 ? 0.55 + remainFrac * 0.45 : remainFrac * 0.5;
          m.hp = Math.max(1, Math.round(m.maxHp * hpFrac));
          const tSet = m.taunts || BOSS_TAUNTS;
          const pool = m.bossPhase === 1 ? tSet.phase1Hits : tSet.phase2Hits;
          m.taunt = { text: pool[(m.hitsDone - 1) % pool.length], timer: 2.6 };
        } else {
          m.hp = Math.max(1, Math.round(m.maxHp * remainFrac));
        }
        m.hitFlash = 0.16;
        m.knockX = Math.cos(ang) * 0.032;
        m.knockY = Math.sin(ang) * 0.032;
        m.emote = { text: m.behavior === 'hop' ? '💧' : '!', timer: 0.75, color: m.behavior === 'hop' ? '#61d0ff' : '#ff5252' };

        addSlash(state, h.x, h.y, ang, 0.088, h.feverTimer > 0, false);
        spawnDustPuff(state, h.x, h.y, 3, 0.012);
        const swordSpk =
          typeof window !== 'undefined' && window.StarlightShop
            ? window.StarlightShop.getEquippedVisuals().sword
            : null;
        const hitSpkColor =
          (swordSpk && swordSpk.sparkle) || (m.isBoss && m.shieldActive ? '#7be8ff' : '#fff099');
        spawnSparkles(state, m.x, m.y, hitSpkColor, 14, 0.09);
        Audio.swordSwing();
        Audio.hitPop();

        const stepLabel = m.stepValue === 1 ? `${currentCount}!` : `+${m.stepValue} → ${currentCount}!`;
        addPopup(state, m.x, m.y - 0.055, stepLabel, '#ffe85c', 1.25);

        if (m.hitsTotal - m.hitsDone === 1) {
          const hype = m.isBoss && m.bossPhase === 1 ? '🛡️ BREAK SHIELD READY!' : '✨ FINISHER READY!';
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

      // ================= BOSS PHASE 1 → PHASE 2 SHIELD SHATTER! =================
      if (m.isBoss && m.bossPhase === 1) {
        m.bossPhase = 2;
        m.shieldActive = false;
        m.charged = false;
        m.hitsDone = 0;
        m.hp = Math.round(m.maxHp * 0.5);
        m.hitFlash = 0.25;
        m.stunTimer = 2.0;
        m.engageCooldown = 2.2;
        const tSet = m.taunts || BOSS_TAUNTS;
        m.taunt = { text: tSet.phase2Start, timer: 4.5 };
        state.engagedMonsterId = null;
        state.hitStopTimer = 0.07;

        state.beams.push({ x: m.x, y: m.y, color: '#6ee8ff', life: 0.78, maxLife: 0.78 });
        addBurst(state, m.x, m.y, 'shieldBreak', 0.16);
        addBurst(state, m.x, m.y, 'bounce', 0.11);
        addSlash(state, h.x, h.y, ang, 0.135, true, true);
        spawnSparkles(state, m.x, m.y, '#6ce2ff', 28, 0.14);
        spawnSparkles(state, m.x, m.y, '#ffe85c', 18, 0.11);
        World.triggerShake(9, 0.34);

        Audio.skillBlast('strike');
        Audio.critFanfare();
        addPopup(state, m.x, m.y - 0.09, `${currentCount}! 🛡️ SHIELD SHATTERED!`, '#70f0ff', 1.45);
        state.pendingToast = '👑 PHASE 2! Shield shattered — grab the Apple and finish the Boss!';

        // Celebratory mid-fight reward + free healing Apple (kid-friendly!)
        for (let c = 0; c < 4; c++) spawnLoot(state, m.x, m.y, 'coin', 3);
        spawnLoot(state, m.x, m.y, 'apple', 30);

        return {
          hit: true,
          isFinisher: true,
          phaseTransition: true,
          newPhase: 2,
          currentCount,
          hitsDone: m.hitsTotal,
          hitsTotal: m.hitsTotal,
          monster: m,
        };
      }

      // ================= FANCY SKILL FINISHER (Normal Mob OR Boss Phase 2 KO!) =================
      const style = m.isBoss
        ? { key: 'rainbow', title: '👑 MEGA RAINBOW CROWN FINISHER!', color: '#ffe45c', beam: '#ff8ef0' }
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
      addBurst(state, m.x, m.y, style.key === 'rainbow' ? 'strike' : style.key, m.isBoss ? 0.2 : 0.16);
      addBurst(state, m.x, m.y, 'bounce', 0.12);
      addBurst(state, h.x, h.y, 'shieldBreak', 0.09);
      addSlash(state, h.x, h.y, ang, 0.135, true, true);
      spawnAfterimage(state, h.x, h.y, h.facing, h.zHeight, true);
      spawnSparkles(state, m.x, m.y, style.color, m.isBoss ? 34 : 26, 0.14);
      spawnSparkles(state, m.x, m.y, '#ffe85c', m.isBoss ? 24 : 18, 0.11);
      World.triggerShake(m.isBoss ? 12 : 10, 0.42);

      Audio.skillBlast(style.key === 'bash' ? 'bash' : 'strike');
      Audio.critFanfare();

      addPopup(state, m.x, m.y - 0.085, `${currentCount}! ${style.title}`, style.color, m.isBoss ? 1.55 : 1.48);

      if (m.speedCritCharged) {
        spawnLoot(state, m.x, m.y, 'coin', 5);
      }

      const wasBoss = !!m.isBoss;
      killMonster(state, m);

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

    // No monster currently charged: check nearby wooden crate OR uncharged monster
    const crate = state.crates.find((c) => c.alive && dist(h.x, h.y, c.x, c.y) <= 0.095);
    if (crate) {
      h.hitCooldown = 0.28;
      h.attackLunge = 0.18;
      const ang = Math.atan2(crate.y - h.y, crate.x - h.x);
      h.facing = crate.x >= h.x ? 1 : -1;
      addSlash(state, h.x, h.y, ang, 0.072, h.feverTimer > 0, false);
      Audio.swordSwing();
      damageCrate(state, crate, 25);
      return { hit: true, isFinisher: false, crateHit: true };
    }

    const nearby = findNearestUnchargedMonster(state, 0.15);
    if (nearby) {
      return { hit: false, promptMonster: nearby };
    }

    // Playful dry swing so pressing HIT! always feels snappy
    h.hitCooldown = 0.3;
    h.attackLunge = 0.16;
    addSlash(state, h.x, h.y, h.facing > 0 ? 0 : Math.PI, 0.068, h.feverTimer > 0, false);
    spawnDustPuff(state, h.x, h.y, 2, 0.01);
    Audio.swordSwing();
    return { hit: false, drySwing: true };
  }

  function executeHealSkill(state, opts = {}) {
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

  function addPopup(state, x, y, text, color, scale = 1.0) {
    state.popups.push({
      x,
      y,
      vy: -0.028,
      text,
      color: color || '#ffffff',
      scale,
      life: 1.45,
      maxLife: 1.45,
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

  function spawnLoot(state, x, y, kind, value = 1) {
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
      h.maxHp += 20;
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

  function killMonster(state, m) {
    m.alive = false;
    m.charged = false;
    state.hero.defeatedCount += 1;

    const feverMult = state.hero.feverTimer > 0 ? 2 : 1;
    const baseDrops = m.type === 'acorn' ? 4 : m.isBoss ? 12 : 3;
    const coinVal = Math.max(1, Math.round((m.coins * feverMult) / baseDrops));
    for (let i = 0; i < baseDrops; i++) spawnLoot(state, m.x, m.y, 'coin', coinVal);
    if (m.stolenCoins > 0) {
      for (let i = 0; i < Math.min(5, m.stolenCoins); i++) spawnLoot(state, m.x, m.y, 'coin', 2 * feverMult);
      m.stolenCoins = 0;
    }
    if (Math.random() < (m.isBoss ? 1.0 : 0.5)) spawnLoot(state, m.x, m.y, 'apple', 24);
    if (Math.random() < (m.isBoss ? 1.0 : 0.4)) spawnLoot(state, m.x, m.y, 'star', m.isBoss ? 3 : 1);

    awardXp(state, m.xp);
    spawnSparkles(state, m.x, m.y, '#ffe866', m.isBoss ? 30 : 14, 0.1);
    Audio.boing();

    if (typeof window !== 'undefined' && window.StarlightCollection) {
      const colRes = window.StarlightCollection.recordDefeat(
        m.monsterId || m.type,
        m.questionLabel,
        { shiny: !!(m.isBoss && m.speedCritCharged) }
      );
      if (colRes.isNewDiscovery) {
        addPopup(state, m.x, m.y - 0.11, `🃏 NEW CARD: ${m.name}!`, '#ffe878', 1.35);
        state.pendingToast = `🃏 Monster Card Unlocked: ${m.name}! Check your Album!`;
      } else if (colRes.becameShiny) {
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
      c.respawnTimer = 30;
      const feverMult = state.hero.feverTimer > 0 ? 2 : 1;
      spawnLoot(state, c.x, c.y, 'coin', 4 * feverMult);
      spawnLoot(state, c.x, c.y, 'coin', 3 * feverMult);
      spawnLoot(state, c.x, c.y, 'apple', 22);
      addPopup(state, c.x, c.y - 0.03, 'SMASH!', '#ffcf66', 1.1);
      Audio.hitPop();
    }
  }

  function openIslandChest(state, speedCrit) {
    const ch = state.chest;
    ch.opened = true;
    ch.respawnTimer = World.LANDMARKS.islandChest.respawnSeconds;
    const bonus = speedCrit ? 1.5 : 1.0;
    const feverMult = state.hero.feverTimer > 0 ? 2 : 1;
    const count = Math.round(8 * bonus);
    for (let i = 0; i < count; i++) spawnLoot(state, ch.x, ch.y + 0.018, 'coin', 4 * feverMult);
    spawnLoot(state, ch.x, ch.y + 0.018, 'star', 2);
    spawnLoot(state, ch.x, ch.y + 0.018, 'apple', 30);
    awardXp(state, Math.round(55 * bonus));
    spawnSparkles(state, ch.x, ch.y, '#ffe857', 24, 0.1);
    addPopup(state, ch.x, ch.y - 0.045, '🧰 TREASURE UNLOCKED!', '#ffe45c', 1.35);
    Audio.chestOpen();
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

    if (h.cooldowns.heal > 0) h.cooldowns.heal = Math.max(0, h.cooldowns.heal - simDt);
    if (h.hitCooldown > 0) h.hitCooldown = Math.max(0, h.hitCooldown - simDt);
    if (h.hitFlash > 0) h.hitFlash = Math.max(0, h.hitFlash - simDt);
    if (h.attackWindup > 0) h.attackWindup = Math.max(0, h.attackWindup - simDt);
    if (h.attackLunge > 0) h.attackLunge = Math.max(0, h.attackLunge - simDt);
    if (h.turnSquish > 0) h.turnSquish = Math.max(0, h.turnSquish - simDt * 5.0);
    if (h.landSquash > 0) h.landSquash = Math.max(0, h.landSquash - simDt * 4.2);
    if (h.shieldTimer > 0) h.shieldTimer = Math.max(0, h.shieldTimer - simDt);
    if (h.bounceCooldown > 0) h.bounceCooldown = Math.max(0, h.bounceCooldown - simDt);
    if (h.owlCooldown > 0) h.owlCooldown = Math.max(0, h.owlCooldown - simDt);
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
    if (state.chest.opened) {
      state.chest.respawnTimer -= simDt;
      if (state.chest.respawnTimer <= 0) {
        state.chest.opened = false;
        state.chest.respawnTimer = 0;
        spawnSparkles(state, state.chest.x, state.chest.y, '#ffe857', 14, 0.08);
      }
    }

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
      const mx = input.moveX;
      const my = input.moveY;
      const mag = Math.hypot(mx, my);

      if (mag > 0.05) {
        const nx = mx / Math.max(1, mag);
        const ny = my / Math.max(1, mag);
        const spd = h.speed * (h.feverTimer > 0 ? 1.12 : 1.0);
        const res = World.resolveMovement(h.x, h.y, h.x + nx * spd * simDt, h.y + ny * spd * simDt);
        h.x = res.x;
        h.y = res.y;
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

        // Calm, cheerful stride hop & dust puffs
        const freq = h.feverTimer > 0 ? 8.2 : 6.8;
        h.walkPhase += simDt * freq;
        const strideArc = Math.abs(Math.sin(h.walkPhase));
        h.zHeight = strideArc * 0.014;

        const curBeat = Math.floor(h.walkPhase / Math.PI);
        if (curBeat !== h.lastStepBeat) {
          h.lastStepBeat = curBeat;
          spawnDustPuff(state, h.x - h.facing * 0.008, h.y + 0.004, 2, 0.012);
        }

        h.afterimageTimer -= simDt;
        if (h.afterimageTimer <= 0 && h.feverTimer > 0) {
          h.afterimageTimer = 0.14;
          spawnAfterimage(state, h.x, h.y, h.facing, h.zHeight, true);
        }
      } else {
        if (h.zHeight > 0.004) h.landSquash = Math.max(h.landSquash, 0.45);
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
          addBurst(state, zEvent.zone.x, zEvent.zone.y, 'strike', zEvent.zone.radius * 1.1);
          spawnSparkles(state, zEvent.zone.x, zEvent.zone.y, '#ffe857', 22, 0.11);
          addPopup(state, zEvent.zone.x, zEvent.zone.y - 0.055, `✨ ZONE #${zEvent.zone.number} UNLOCKED!`, '#ffe95c', 1.35);
          state.pendingToast = `⚔️ Stage ${zEvent.stageNumber}/5 — Walk to a monster to start your hit combo!`;
          spawnStageSquad(state, zEvent.zone, zEvent.wave);
          if (callbacks.onZoneUnlocked) callbacks.onZoneUnlocked(zEvent);
        }
      }

      // Giant Bounce Mushroom / Ice Slide Ramp -> Island
      if (h.bounceCooldown <= 0 && World.LANDMARKS.bounceMushroom) {
        const mb = World.LANDMARKS.bounceMushroom;
        if (dist(h.x, h.y, mb.x, mb.y) <= mb.radius) {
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
          Audio.bounceLaunch();
          addPopup(state, rp.x, rp.y - 0.04, rp.popup || 'HOP BACK! ✨', '#8cf6ff', 1.2);
          startBounceArc(h, rp.target.x, rp.target.y, 0.12, 0.85);
        }
      }

      // Island Treasure Chest proximity
      if (!h.bounceArc && !state.chest.opened && callbacks.onOpenChestLock) {
        if (dist(h.x, h.y, state.chest.x, state.chest.y) <= World.LANDMARKS.islandChest.interactRadius) {
          if (h.owlCooldown <= 0) {
            h.owlCooldown = 2.5;
            callbacks.onOpenChestLock();
          }
        }
      }

      // Cape sparkle trail while exploring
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
      }

      // Owl Sage NPC only opens Spellbook when explicitly tapped/clicked (never auto-pops on walk-by!)

      // Meeting an Uncharged Monster -> Pop the "How many hits?" Question! (No Auto-Hit!)
      const activeCharged = getChargedMonster(state);
      if (!activeCharged && callbacks.onMonsterEncounter) {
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
          Audio.starCard();
          spawnSparkles(state, h.x, h.y, '#ffe857', 22, 0.1);
          addPopup(state, h.x, h.y - 0.07, `🧭 CLUE: ${res.clue.prompt}`, '#fff07a', 1.35);
          state.pendingToast = `🧭 Squad Cleared! Find Zone ${res.clue.prompt}`;
          if (callbacks.onClueRevealed) callbacks.onClueRevealed(res);
        } else if (res.phase === 'victory') {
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
      if (!c.alive) {
        c.respawnTimer -= simDt;
        if (c.respawnTimer <= 0) {
          c.alive = true;
          c.hp = c.maxHp;
        }
      }
    });

    updateLoots(state, simDt);
    updateVfx(state, simDt);
  }

  function updatePet(state, simDt) {
    const h = state.hero;
    const p = state.pet;
    p.hoverPhase += simDt * 2.9;
    p.zHeight = 0.024 + Math.sin(p.hoverPhase) * 0.008;
    if (p.turnSquish > 0) p.turnSquish = Math.max(0, p.turnSquish - simDt * 5);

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
    if (targetLoot) {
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
      const sparkCol = (shopVis && shopVis.sparky && shopVis.sparky.sparkleColor) || '#8cf2ff';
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

  function updateMonsters(state, simDt) {
    const h = state.hero;
    const activeCharged = getChargedMonster(state);

    for (let i = 0; i < state.monsters.length; i++) {
      const m = state.monsters[i];
      if (!m.alive) continue;

      if (m.hitFlash > 0) m.hitFlash = Math.max(0, m.hitFlash - simDt);
      if (m.turnSquish > 0) m.turnSquish = Math.max(0, m.turnSquish - simDt * 5);
      if (m.atkCooldown > 0) m.atkCooldown = Math.max(0, m.atkCooldown - simDt);
      if (m.engageCooldown > 0) m.engageCooldown = Math.max(0, m.engageCooldown - simDt);
      if (m.emote) {
        m.emote.timer -= simDt;
        if (m.emote.timer <= 0) m.emote = null;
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
      const heroReachable = !h.bounceArc && !World.pointInIsland(h.x, h.y);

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
            hitHero(state, m.atk * 1.15);
            m.chargeState = 'idle';
            m.chargeTimer = 3.2;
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

      // Calm patrol / gentle approach around their clearing
      updateWander(m, simDt);
      let goalX = m.wanderTarget.x;
      let goalY = m.wanderTarget.y;
      let chaseSpeed = m.speed * 0.65;

      if (heroReachable && dHero < 0.22 && dHero > 0.08) {
        goalX = h.x;
        goalY = h.y;
        chaseSpeed = m.speed * 0.88;
      }

      const dx = goalX - m.x;
      const dy = goalY - m.y;
      const d = Math.hypot(dx, dy);
      if (d > 0.012) {
        const res = World.resolveMovement(
          m.x,
          m.y,
          m.x + (dx / d) * chaseSpeed * simDt,
          m.y + (dy / d) * chaseSpeed * simDt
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
      if (!h.bounceArc && dHero < contactR && m.atkCooldown <= 0) {
        m.atkCooldown = 2.2;
        hitHero(state, m.atk);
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

  function hitHero(state, dmg) {
    const h = state.hero;
    if (h.bounceArc) return;
    let finalDmg = Math.round(dmg);
    if (h.shieldTimer > 0) finalDmg = Math.max(1, Math.round(finalDmg * 0.35));
    h.hp = Math.max(1, h.hp - finalDmg);
    h.hitFlash = 0.16;
    Audio.hitPop();
    addPopup(state, h.x, h.y - 0.048, `-${finalDmg}`, '#ff7878', 1.0);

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
    for (let i = state.loots.length - 1; i >= 0; i--) {
      const l = state.loots[i];
      l.life -= simDt;
      if (l.life <= 0) {
        state.loots.splice(i, 1);
        continue;
      }
      if (l.popT < 1) {
        l.popT = Math.min(1, l.popT + simDt * 2.2);
        l.x += (l.tx - l.x) * Math.min(1, simDt * 6);
        l.y += (l.ty - l.y) * Math.min(1, simDt * 6);
        l.zHeight = Math.sin(l.popT * Math.PI) * 0.032;
      } else {
        l.zHeight = 0.005 + Math.sin(state.time * 3.8 + l.id) * 0.004;
      }

      if (dist(l.x, l.y, h.x, h.y) < 0.09) l.magnetized = true;

      if (l.magnetized) {
        const dx = h.x - l.x;
        const dy = h.y - l.y;
        const d = Math.hypot(dx, dy);
        if (d < 0.022) {
          if (l.kind === 'coin') {
            h.coins += l.value;
            syncHeroToStorage(state);
            Audio.coin();
            addPopup(state, h.x, h.y - 0.035, `+${l.value} 🪙`, '#ffe55c', 0.9);
          } else if (l.kind === 'apple') {
            h.hp = Math.min(h.maxHp, h.hp + l.value);
            Audio.apple();
            addPopup(state, h.x, h.y - 0.045, `+${l.value} HP 🍎`, '#85ff8d', 1.0);
          } else if (l.kind === 'star') {
            h.starCards += l.value;
            awardXp(state, 18 * l.value);
            Audio.starCard();
            addPopup(state, h.x, h.y - 0.055, `+${l.value} ⭐ Star Card!`, '#fff078', 1.15);
          }
          state.loots.splice(i, 1);
          continue;
        }
        l.x += (dx / d) * 0.34 * simDt;
        l.y += (dy / d) * 0.34 * simDt;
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
    for (let i = state.bursts.length - 1; i >= 0; i--) {
      state.bursts[i].life -= simDt;
      if (state.bursts[i].life <= 0) state.bursts.splice(i, 1);
    }
    for (let i = state.beams.length - 1; i >= 0; i--) {
      state.beams[i].life -= simDt;
      if (state.beams[i].life <= 0) state.beams.splice(i, 1);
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
    const flashImg = Assets.getWhiteFlash('hero_swordsman');
    if (!flashImg) return;
    const anchor = Assets.getAnchor('hero_swordsman');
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

  function drawAll(ctx, state) {
    const scale = World.getScale();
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
        if (info) {
          const heroNearNpc = dist(state.hero.x, state.hero.y, state.owlNpc.x, state.owlNpc.y) < 0.16;
          ctx.save();
          ctx.font = `900 ${Math.max(10, Math.round(12 * scale))}px "Fredoka", "Trebuchet MS", sans-serif`;
          ctx.textAlign = 'center';
          ctx.lineWidth = 3.5;
          ctx.strokeStyle = '#4c2711';
          ctx.fillStyle = heroNearNpc ? '#9effb0' : '#ffe97d';
          const lbl = heroNearNpc ? `${npcName} (Tap!)` : npcName;
          ctx.strokeText(lbl, info.pos.x, info.pos.y - info.size * 0.96);
          ctx.fillText(lbl, info.pos.x, info.pos.y - info.size * 0.96);
          ctx.restore();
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
            ctx.save();
            ctx.font = `900 ${Math.max(11, Math.round(13 * scale))}px "Fredoka", "Trebuchet MS", sans-serif`;
            ctx.textAlign = 'center';
            ctx.lineWidth = 4;
            ctx.strokeStyle = '#3f1c07';
            ctx.fillStyle = '#fff59d';
            ctx.strokeText('🦉 Check the Hint!', info.pos.x, info.pos.y - info.size * 1.05);
            ctx.fillText('🦉 Check the Hint!', info.pos.x, info.pos.y - info.size * 1.05);
            ctx.restore();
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
        const info = drawAnimatedSprite(ctx, 'prop_chest', ch.x, ch.y, 56, {
          facing: 1,
          scaleX: 1 + pulse,
          scaleY: 1 - pulse * 0.8,
          alpha: ch.opened ? 0.48 : 1.0,
        });
        if (info) {
          ctx.save();
          ctx.font = `900 ${Math.max(10, Math.round(11 * scale))}px "Fredoka", "Trebuchet MS", sans-serif`;
          ctx.textAlign = 'center';
          ctx.lineWidth = 3.5;
          ctx.strokeStyle = '#4c2711';
          ctx.fillStyle = ch.opened ? '#d7f3ff' : '#ffe86b';
          const txt = ch.opened ? `⏳ ${Math.ceil(ch.respawnTimer)}s` : '🔒 Bonus Chest!';
          ctx.strokeText(txt, info.pos.x, info.pos.y - info.size * 0.94);
          ctx.fillText(txt, info.pos.x, info.pos.y - info.size * 0.94);
          ctx.restore();
        }
      },
    });

    state.crates.forEach((c) => {
      if (c.alive) renderList.push({ y: c.y, draw: () => drawCrate(ctx, c) });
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

          // Charged Monster: Vivid Skip-Count Hit Pips + Counter right above monster!
          if (m.charged) {
            ctx.save();
            const topY = info.pos.y - info.size * 0.96 - info.zPx;
            const curVal = m.hitsDone * m.stepValue;
            const isFin = m.hitsTotal - m.hitsDone === 1;

            // Pill showing e.g. "⚔️ 4 / 8 (+2)" or "✨ FINISHER!"
            const pillText = isFin
              ? `✨ ${curVal} / ${m.targetValue} · FINISH!`
              : `⚔️ ${curVal} / ${m.targetValue} (+${m.stepValue})`;
            ctx.font = `900 ${Math.max(11, Math.round(12.5 * scale))}px "Fredoka", sans-serif`;
            const tw = ctx.measureText(pillText).width + 16 * scale;
            const th = 22 * scale;
            ctx.fillStyle = isFin ? '#ffae19' : '#4a230a';
            ctx.strokeStyle = isFin ? '#fff7b2' : '#ffe078';
            ctx.lineWidth = 2.2 * scale;
            ctx.beginPath();
            ctx.roundRect(info.pos.x - tw * 0.5, topY - th - 12 * scale, tw, th, 999);
            ctx.fill();
            ctx.stroke();
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillStyle = isFin ? '#3f1904' : '#fff8d4';
            ctx.fillText(pillText, info.pos.x, topY - th * 0.5 - 12 * scale);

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
          } else {
            // Uncharged monster friendly "?" combat prompt badge above head
            ctx.save();
            const topY = info.pos.y - info.size * 0.92 - info.zPx + Math.sin(state.time * 3 + m.id) * 2.5 * scale;
            ctx.font = `900 ${Math.max(11, Math.round(12 * scale))}px "Fredoka", sans-serif`;
            ctx.textAlign = 'center';
            ctx.lineWidth = 3.5;
            ctx.strokeStyle = '#3f1c07';
            ctx.fillStyle = '#ffe97a';
            ctx.strokeText('❓ Meet to Battle!', info.pos.x, topY);
            ctx.fillText('❓ Meet to Battle!', info.pos.x, topY);
            ctx.restore();
          }

          if (m.emote) {
            ctx.save();
            const ex = info.pos.x + 16 * scale;
            const ey = info.pos.y - info.size * 0.78 - info.zPx;
            ctx.fillStyle = '#ffffff';
            ctx.strokeStyle = '#3f1e09';
            ctx.lineWidth = 2.5 * scale;
            ctx.beginPath();
            ctx.arc(ex, ey, 12 * scale, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = m.emote.color || '#ff3b3b';
            ctx.font = `900 ${Math.round(13 * scale)}px "Fredoka", sans-serif`;
            ctx.textAlign = 'center';
            ctx.fillText(m.emote.text, ex, ey + 4.5 * scale);
            ctx.restore();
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
        const strideArc = Math.abs(Math.sin(h.walkPhase));

        let sx = 1, sy = 1, rot = 0;
        if (h.bounceArc) {
          sx = 0.88;
          sy = 1.15;
          rot = h.facing * 0.12;
        } else if (moving) {
          sx = 1 + (0.45 - strideArc) * 0.14;
          sy = 1 + (strideArc - 0.45) * 0.16;
          rot = h.facing * (0.08 + Math.sin(h.walkPhase * 2) * 0.045);
        } else {
          const breathe = Math.sin(state.time * 3.0) * 0.028;
          sx = 1 - breathe;
          sy = 1 + breathe;
        }

        if (h.turnSquish > 0) {
          sx *= 1 - h.turnSquish * 0.24;
          sy *= 1 + h.turnSquish * 0.11;
        }
        if (h.landSquash > 0) {
          sx *= 1 + h.landSquash * 0.18;
          sy *= 1 - h.landSquash * 0.14;
        }
        if (h.attackWindup > 0) rot -= h.facing * 0.18;
        else if (h.attackLunge > 0) {
          rot += h.facing * 0.18;
          sx *= 1.09;
        }

        const lungeX = h.attackLunge > 0 ? h.facing * 0.013 * (h.attackLunge / 0.24) : 0;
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

        // Draw vivid Hero Cape + Ground Glow Aura behind sprite
        if (hasCustomCape) {
          const pos = World.worldToScreen(h.x + lungeX, h.y);
          const zPx = (h.zHeight || 0) * World.camera.mapH;
          const flutter = Math.sin(state.time * (moving ? 14 : 5.2)) * 9 * scale;
          const capeFill = shopVis.cape.rainbow
            ? `hsl(${Math.floor((state.time * 160) % 360)}, 92%, 60%)`
            : shopVis.cape.color;
          ctx.save();
          // Ground cape aura ring so equipped cape is immediately unmistakable!
          ctx.strokeStyle = capeFill;
          ctx.globalAlpha = 0.72;
          ctx.lineWidth = 3.2 * scale;
          ctx.beginPath();
          ctx.ellipse(pos.x, pos.y + 2 * scale, 32 * scale, 14 * scale, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.globalAlpha = 1;

          // Wide billowing storybook cloak extending clearly behind hero
          ctx.translate(pos.x, pos.y - zPx);
          ctx.fillStyle = capeFill;
          ctx.strokeStyle = '#361807';
          ctx.lineWidth = 3 * scale;
          ctx.beginPath();
          ctx.moveTo(-h.facing * 6 * scale, -54 * scale);
          ctx.quadraticCurveTo(
            -h.facing * 36 * scale,
            -38 * scale + flutter * 0.5,
            -h.facing * 52 * scale,
            -8 * scale + flutter
          );
          ctx.quadraticCurveTo(
            -h.facing * 30 * scale,
            -4 * scale + flutter * 0.6,
            -h.facing * 10 * scale,
            -12 * scale
          );
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          if (shopVis.cape.trim) {
            ctx.strokeStyle = shopVis.cape.trim;
            ctx.lineWidth = 3 * scale;
            ctx.beginPath();
            ctx.moveTo(-h.facing * 49 * scale, -10 * scale + flutter);
            ctx.quadraticCurveTo(
              -h.facing * 30 * scale,
              -7 * scale + flutter * 0.6,
              -h.facing * 12 * scale,
              -13 * scale
            );
            ctx.stroke();
          }
          ctx.restore();
        }

        const info = drawAnimatedSprite(ctx, 'hero_swordsman', h.x + lungeX, h.y, 78, {
          facing: h.facing,
          zHeight: h.zHeight,
          rotation: rot,
          scaleX: sx,
          scaleY: sy,
          hitFlash: h.hitFlash,
        });

        // Draw vivid Elemental Sword Skin Aura & Floating Glints around Hero's Sword!
        if (info && hasCustomSword) {
          const swCol = shopVis.sword.slashColor || '#78e8ff';
          const swCore = shopVis.sword.coreColor || '#ffffff';
          const pulse = 0.5 + 0.5 * Math.sin(state.time * 7);
          const wx = info.pos.x + h.facing * 26 * scale;
          const wy = info.pos.y - 36 * scale - info.zPx;
          ctx.save();
          const swGrad = ctx.createRadialGradient(wx, wy, 2 * scale, wx, wy, (22 + pulse * 6) * scale);
          swGrad.addColorStop(0, swCore);
          swGrad.addColorStop(0.45, swCol);
          swGrad.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.globalAlpha = 0.78;
          ctx.fillStyle = swGrad;
          ctx.beginPath();
          ctx.arc(wx, wy, (22 + pulse * 6) * scale, 0, Math.PI * 2);
          ctx.fill();

          // Orbiting elemental star shards
          ctx.globalAlpha = 0.95;
          ctx.fillStyle = swCore;
          ctx.strokeStyle = swCol;
          ctx.lineWidth = 2 * scale;
          for (let k = 0; k < 2; k++) {
            const a = state.time * 4.5 + k * Math.PI;
            const ox = wx + Math.cos(a) * 14 * scale;
            const oy = wy + Math.sin(a) * 10 * scale;
            ctx.beginPath();
            ctx.moveTo(ox, oy - 5 * scale);
            ctx.lineTo(ox + 3.2 * scale, oy);
            ctx.lineTo(ox, oy + 5 * scale);
            ctx.lineTo(ox - 3.2 * scale, oy);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          }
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
      },
    });

    // Sparky Sky-Dragon Pet — grows and glows as total session stars rise
    renderList.push({
      y: state.pet.y + 0.005,
      draw: () => {
        const p = state.pet;
        const evolution = MathEngine.getPetEvolution();
        const info = drawAnimatedSprite(ctx, 'pet_dragon', p.x, p.y, 54 * evolution.scale, {
          facing: p.facing,
          zHeight: p.zHeight,
          rotation: Math.sin(p.hoverPhase) * 0.09,
          scaleX: 1 - p.turnSquish * 0.2,
          scaleY: 1 + p.turnSquish * 0.08,
          shadowWidth: 0.28,
        });
        const shopVis =
          typeof window !== 'undefined' && window.StarlightShop
            ? window.StarlightShop.getEquippedVisuals()
            : null;
        const sparkySkin = shopVis && shopVis.sparky ? shopVis.sparky : null;
        const sparkySkinId = shopVis && shopVis.equipped ? shopVis.equipped.sparky : 'default';

        if (info && sparkySkin && sparkySkin.auraColor && sparkySkinId !== 'default') {
          const cx = info.pos.x;
          const cy = info.pos.y - info.size * 0.44 - info.zPx;
          const pulse = 1 + Math.sin(state.time * 5.2) * 0.08;
          ctx.save();
          // Soft luminous magic halo fill + pulsing ring
          ctx.fillStyle = sparkySkin.auraColor;
          ctx.globalAlpha = 0.24;
          ctx.beginPath();
          ctx.arc(cx, cy, info.size * 0.56 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 0.88;
          ctx.strokeStyle = sparkySkin.sparkleColor || sparkySkin.auraColor;
          ctx.lineWidth = 3.2 * scale;
          ctx.beginPath();
          ctx.arc(cx, cy, info.size * 0.54 * pulse, 0, Math.PI * 2);
          ctx.stroke();

          // Distinct costume prop right on Sparky!
          ctx.globalAlpha = 1;
          if (sparkySkinId === 'sparky_snow') {
            // Cozy Arctic teal-white scarf + floating snowflake
            ctx.fillStyle = '#38d0e8';
            ctx.strokeStyle = '#144c6b';
            ctx.lineWidth = 2 * scale;
            ctx.beginPath();
            ctx.roundRect(cx - 14 * scale, cy + 4 * scale, 28 * scale, 8 * scale, 4 * scale);
            ctx.fill();
            ctx.stroke();
            ctx.font = `${Math.max(13, Math.round(17 * scale))}px sans-serif`;
            ctx.textAlign = 'center';
            ctx.fillText('❄️', cx + info.size * 0.36, cy - info.size * 0.34);
          } else if (sparkySkinId === 'sparky_golden') {
            // Golden Star Crown right above Sparky's head!
            ctx.font = `${Math.max(15, Math.round(20 * scale))}px sans-serif`;
            ctx.textAlign = 'center';
            ctx.fillText('👑', cx, cy - info.size * 0.46 + Math.sin(state.time * 4) * 2 * scale);
          } else if (sparkySkinId === 'sparky_cosmic') {
            // Tilted glowing cosmic galaxy ring around Sparky!
            ctx.strokeStyle = '#e8a8ff';
            ctx.lineWidth = 3 * scale;
            ctx.beginPath();
            ctx.ellipse(cx, cy, info.size * 0.68, info.size * 0.24, -0.32, 0, Math.PI * 2);
            ctx.stroke();
            ctx.font = `${Math.max(13, Math.round(17 * scale))}px sans-serif`;
            ctx.textAlign = 'center';
            ctx.fillText('🪐', cx + info.size * 0.42, cy - info.size * 0.32);
          }
          ctx.restore();
        }

        if (info && evolution.stage > 0) {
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
          ctx.globalAlpha = 1;
          ctx.font = `900 ${Math.max(10, Math.round(11 * scale))}px "Fredoka", "Trebuchet MS", sans-serif`;
          ctx.textAlign = 'center';
          ctx.lineWidth = 3.5;
          ctx.strokeStyle = '#4c2711';
          ctx.fillStyle = '#fff3a6';
          const label = `${evolution.icon} ${evolution.title}`;
          ctx.strokeText(label, cx, info.pos.y - info.size * 0.98 - info.zPx);
          ctx.fillText(label, cx, info.pos.y - info.size * 0.98 - info.zPx);
          ctx.restore();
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
        hasCustomSwordSlash && swordVis && swordVis.slashColor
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
      ctx.beginPath();
      ctx.arc(p.x, p.y, pt.size * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    state.popups.forEach((pop) => {
      const p = World.worldToScreen(pop.x, pop.y);
      const u = 1 - pop.life / pop.maxLife;
      const bounce = u < 0.18 ? 0.72 + (u / 0.18) * 0.44 : 1.16 - (u - 0.18) * 0.18;
      ctx.save();
      ctx.globalAlpha = Math.min(1, pop.life * 2.0);
      const fontSize = Math.max(13, Math.round(17 * pop.scale * bounce * scale));
      ctx.font = `900 ${fontSize}px "Fredoka", "Trebuchet MS", sans-serif`;
      ctx.textAlign = 'center';
      ctx.lineWidth = Math.max(3, 4.2 * scale);
      ctx.strokeStyle = '#3b1907';
      ctx.fillStyle = pop.color;
      ctx.strokeText(pop.text, p.x, p.y);
      ctx.fillText(pop.text, p.x, p.y);
      ctx.restore();
    });
  }

  return {
    createGameState,
    applySavedHero,
    syncHeroToStorage,
    spawnStageSquad,
    getChargedMonster,
    findNearestUnchargedMonster,
    chargeMonsterEncounter,
    performManualHit,
    executeHealSkill,
    triggerOwlGatekeeper,
    openIslandChest,
    addPopup,
    spawnSparkles,
    update,
    drawAll,
  };
})();
