/* ============================================================================
   js/entitiesBoss.js — Epic Boss Pose Swaps, Map-Scaled Rounds, Mandatory
   _skill Counter-Turns, Dodgeable Signature Hazards, Minion Summons & KO Ghosts
   Part of StarlightEntities (loaded after js/entitiesCombat.js, before js/entities.js)
   ============================================================================ */
(function () {
  'use strict';

  const parts = (window._StarlightEntitiesParts = window._StarlightEntitiesParts || {});

  const BOSS_MAX_PHASES_BY_BIOME = {
    windmill_meadow: 3,
    arctic_pairs: 3,
    mushroom_forest: 3,
    crystal_cave: 3,
    dragon_castle: 3,
  };

  const BOSS_MAX_PHASES_BY_ID = {
    elder_tortoise: 3,
    polar_bear: 3,
    boss_mushroom_king: 3,
    boss_crystal_wyrm: 3,
    boss_dragon_lord: 3,
  };

  const BOSS_POSE_SPRITES = {
    elder_tortoise: { atk: 'boss_elder_tortoise_atk', skill: 'boss_elder_tortoise_skill' },
    polar_bear: { atk: 'boss_polar_bear_atk', skill: 'boss_polar_bear_skill' },
    boss_mushroom_king: { atk: 'boss_mushroom_king_atk', skill: 'boss_mushroom_king_skill' },
    boss_crystal_wyrm: { atk: 'boss_crystal_wyrm_atk', skill: 'boss_crystal_wyrm_skill' },
    boss_dragon_lord: { atk: 'boss_dragon_lord_atk', skill: 'boss_dragon_lord_skill' },
  };

  const BOSS_MINION_BY_BIOME = {
    mushroom_forest: 'firefly',
    crystal_cave: 'cave_bat',
    dragon_castle: 'baby_wyvern',
  };

  const BIOME_HIT_PARTICLE_COLORS = {
    windmill_meadow: '#ffe566',
    arctic_pairs: '#8ef4ff',
    mushroom_forest: '#d98eff',
    crystal_cave: '#72f0ff',
    dragon_castle: '#ff9a3c',
  };

  function getBossMaxPhases(biomeId, monsterId) {
    if (monsterId && BOSS_MAX_PHASES_BY_ID[monsterId]) return BOSS_MAX_PHASES_BY_ID[monsterId];
    if (biomeId && BOSS_MAX_PHASES_BY_BIOME[biomeId]) return BOSS_MAX_PHASES_BY_BIOME[biomeId];
    return 3;
  }

  function getBossPoseSprites(monster) {
    if (!monster) return { atk: null, skill: null };
    const id = monster.monsterId || monster.id || monster.type || '';
    const mapped = BOSS_POSE_SPRITES[id];
    if (mapped) return { atk: mapped.atk, skill: mapped.skill };
    return {
      atk: monster.atkSprite || (monster.sprite ? `${monster.sprite}_atk` : null),
      skill: monster.skillSprite || (monster.sprite ? `${monster.sprite}_skill` : null),
    };
  }

  function preloadBossPoses(monster) {
    const Assets = typeof window !== 'undefined' ? window.StarlightAssets : null;
    if (!Assets || !Assets.loadKeys || !monster) return;
    if (!monster.isBoss) {
      const atkKey = monster.atkSprite || (monster.sprite ? `${monster.sprite}_atk` : null);
      if (atkKey && Assets.EXTRA_MANIFEST && Assets.EXTRA_MANIFEST[atkKey] && !Assets.get(atkKey)) {
        Assets.loadKeys([atkKey]);
      }
      return;
    }
    const poses = getBossPoseSprites(monster);
    const missing = [];
    if (poses.atk && !Assets.get(poses.atk)) missing.push(poses.atk);
    if (poses.skill && !Assets.get(poses.skill)) missing.push(poses.skill);
    if (missing.length > 0) Assets.loadKeys(missing);
  }

  function setBossPose(monster, pose, duration, syncToCoop) {
    if (!monster || !monster.isBoss) return;
    const dur = Math.max(0.2, Number(duration) || 0.4);
    monster.poseState = pose === 'skill' ? 'skill' : pose === 'atk' ? 'atk' : 'idle';
    monster.poseTimer = pose === 'idle' ? 0 : Math.max(monster.poseTimer || 0, dur);
    preloadBossPoses(monster);
    if (syncToCoop && typeof window !== 'undefined' && window.StarlightCoop && window.StarlightCoop.isHost && window.StarlightCoop.isHost() && window.StarlightCoop.sendBossSync) {
      window.StarlightCoop.sendBossSync({ bossPhase: monster.bossPhase || 1, poseState: monster.poseState, poseDuration: dur, summonedMinions: !!monster.minionsSummoned, hazards: [] });
    }
  }

  function getMonsterDrawSpriteKey(monster) {
    if (!monster) return 'monster_acorn';
    const Assets = typeof window !== 'undefined' ? window.StarlightAssets : null;
    if (!monster.isBoss) {
      const attacking = (monster.atkState && monster.atkState !== 'idle') || monster.chargeState === 'charge';
      if (attacking) {
        const atkKey = monster.atkSprite || (monster.sprite ? `${monster.sprite}_atk` : null);
        if (atkKey && Assets && Assets.EXTRA_MANIFEST && Assets.EXTRA_MANIFEST[atkKey]) {
          if (Assets.get && Assets.get(atkKey)) return atkKey;
          if (Assets.loadKeys) Assets.loadKeys([atkKey]);
        }
      }
      return monster.sprite;
    }
    const poses = getBossPoseSprites(monster);
    if (monster.poseState === 'skill' && (monster.poseTimer || 0) > 0 && poses.skill) {
      if (Assets && Assets.get && Assets.get(poses.skill)) return poses.skill;
      if (Assets && Assets.loadKeys) Assets.loadKeys([poses.skill]);
    }
    if (((monster.poseState === 'atk' && (monster.poseTimer || 0) > 0) || monster.chargeState === 'charge') && poses.atk) {
      if (Assets && Assets.get && Assets.get(poses.atk)) return poses.atk;
      if (Assets && Assets.loadKeys) Assets.loadKeys([poses.atk]);
    }
    return monster.sprite;
  }

  parts.createBoss = function createBoss(deps) {
    const data = deps.data;
    const World = window.StarlightWorld;
    const Audio = window.StarlightAudio;
    const { nextId, dist } = data;

    function clampHazardPos(x, y, fallbackX, fallbackY) {
      const cx = Math.max(0.06, Math.min(0.94, x));
      const cy = Math.max(0.08, Math.min(0.92, y));
      if (World && World.isWalkable && World.isWalkable(cx, cy)) return { x: cx, y: cy };
      if (World && World.findNearestWalkable) {
        const near = World.findNearestWalkable(cx, cy);
        if (near) return near;
      }
      return { x: fallbackX, y: fallbackY };
    }

    function isHeroProtectedFromHazards(state) {
      if (!state || !state.hero) return true;
      const h = state.hero;
      if (h.bounceArc || (h.safeSpawnTimer || 0) > 0) return true;
      if (state.autoRoute || (state.time || 0) < (state.goShieldUntil || 0)) return true;
      if (h.isThinking || (h.thinkingShieldTimer || 0) > 0) return true;
      if (typeof window !== 'undefined' && window.StarlightUI && window.StarlightUI.isMathActive && window.StarlightUI.isMathActive()) {
        return true;
      }
      if (deps.getChargedMonster(state)) return true;
      if ((state.monsters || []).some((m) => m.alive && m.pausedProblem)) return true;
      if (state.pendingCardDrops && state.pendingCardDrops.length > 0) return true;
      return false;
    }

    function canTriggerPeriodicBossSkill(state, boss) {
      if (!state || !state.hero || !boss || !boss.alive) return false;
      if (state.counterTiming && !state.counterTiming.resolved) return false;
      if (boss.charged || boss.minionShieldActive || (boss.counterTurnTimer || 0) > 0 || (boss.stunTimer || 0) > 0) return false;
      if (isHeroProtectedFromHazards(state)) return false;
      if (deps.isEncounterHeld(state)) return false;
      if ((state.hero.idleSafeTimer || 0) >= 1.8) return false;
      if (World && World.pointInIsland && World.pointInIsland(state.hero.x, state.hero.y)) return false;
      const dHero = dist(boss.x, boss.y, state.hero.x, state.hero.y);
      return dHero < 0.34;
    }

    function launchBossSignatureAttack(state, boss, opts) {
      if (!state || !boss || !boss.alive) return [];
      if (!Array.isArray(state.hazards)) state.hazards = [];
      const h = state.hero || { x: boss.x - 0.1, y: boss.y };
      const id = boss.monsterId || boss.type || 'elder_tortoise';
      const waveId = nextId();
      const delay = 3.0;
      const created = [];

      const pushHz = (spec) => {
        const hz = Object.assign({
          id: nextId(),
          waveId,
          bossId: boss.id,
          bossName: boss.name || 'Boss',
          kind: 'circle',
          style: 'quake',
          icon: '⚠️',
          label: 'Boss Skill',
          color: '#ff9a3c',
          x: boss.x,
          y: boss.y,
          radius: 0.062,
          delay,
          maxDelay: delay,
          detonated: false,
          flashTimer: 0,
          waveResolved: false,
          fromRoundBreak: !!(opts && opts.fromRoundBreak),
        }, spec);
        state.hazards.push(hz);
        created.push(hz);
      };

      if (id === 'elder_tortoise') {
        pushHz({
          kind: 'ring',
          style: 'quake',
          icon: '🪨',
          label: 'Pebble Quake',
          color: '#f5b841',
          x: boss.x,
          y: boss.y,
          radius: 0.135,
        });
      } else if (id === 'polar_bear') {
        const ang = Math.atan2(h.y - boss.y, h.x - boss.x);
        const spots = [
          clampHazardPos(h.x, h.y, boss.x, boss.y),
          clampHazardPos(h.x + Math.cos(ang + 1.35) * 0.115, h.y + Math.sin(ang + 1.35) * 0.095, boss.x, boss.y),
          clampHazardPos(h.x + Math.cos(ang - 1.35) * 0.115, h.y + Math.sin(ang - 1.35) * 0.095, boss.x, boss.y),
        ];
        spots.forEach((pt) => pushHz({
          style: 'icicle',
          icon: '❄️',
          label: 'Frost Icicle',
          color: '#76e8ff',
          x: pt.x,
          y: pt.y,
          radius: 0.058,
        }));
      } else if (id === 'boss_mushroom_king') {
        boss.zHeight = Math.max(boss.zHeight || 0, 0.065);
        const baseAng = Math.atan2(h.y - boss.y, h.x - boss.x);
        for (let k = 0; k < 3; k++) {
          const a = baseAng + (k * Math.PI * 2) / 3;
          const pt = clampHazardPos(boss.x + Math.cos(a) * 0.105, boss.y + Math.sin(a) * 0.088, boss.x, boss.y);
          pushHz({
            style: 'spore',
            icon: '🍄',
            label: 'Bouncy Spore Ring',
            color: '#d482ff',
            x: pt.x,
            y: pt.y,
            radius: 0.062,
          });
        }
      } else if (id === 'boss_crystal_wyrm') {
        const baseAng = Math.atan2(h.y - boss.y, h.x - boss.x);
        for (let k = 0; k < 4; k++) {
          const a = baseAng + (k * Math.PI) / 2;
          const pt = clampHazardPos(boss.x + Math.cos(a) * 0.108, boss.y + Math.sin(a) * 0.088, boss.x, boss.y);
          pushHz({
            style: 'crystal',
            icon: '💎',
            label: 'Prism Crystal Burst',
            color: '#c78cff',
            x: pt.x,
            y: pt.y,
            radius: 0.056,
          });
        }
      } else {
        // boss_dragon_lord (and fallback) — Starfire Meteor Rain
        const ang = Math.atan2(h.y - boss.y, h.x - boss.x);
        const spots = [
          clampHazardPos(h.x, h.y, boss.x, boss.y),
          clampHazardPos(h.x + Math.cos(ang + 1.5) * 0.12, h.y + Math.sin(ang + 1.5) * 0.095, boss.x, boss.y),
          clampHazardPos(boss.x + Math.cos(ang) * 0.09, boss.y + Math.sin(ang) * 0.075, boss.x, boss.y),
        ];
        spots.forEach((pt) => pushHz({
          style: 'meteor',
          icon: '☄️',
          label: 'Starfire Meteor',
          color: '#ff8c38',
          x: pt.x,
          y: pt.y,
          radius: 0.064,
        }));
      }

      return created;
    }

    function broadcastBossSync(state, boss, hazards) {
      const Coop = typeof window !== 'undefined' ? window.StarlightCoop : null;
      if (!Coop || !Coop.isHost || !Coop.isHost() || !Coop.sendBossSync || !boss) return;
      Coop.sendBossSync({
        bossPhase: boss.bossPhase || 1,
        poseState: boss.poseState || 'idle',
        summonedMinions: !!boss.minionsSummoned,
        hazards: (hazards || []).map((hz) => ({ x: hz.x, y: hz.y, r: hz.radius || 0.06, kind: hz.style || 'quake' })),
      });
    }

    function pickBossFightBackKind(boss) {
      if (!boss) return 'skill';
      const last = boss.lastFightBackKind || null;
      const streak = boss.fightBackStreak || 0;
      let kind;
      if (last && streak >= 2) {
        kind = last === 'strike' ? 'skill' : 'strike';
      } else if (!last) {
        kind = Math.random() < 0.5 ? 'strike' : 'skill';
      } else {
        kind = Math.random() < 0.65 ? (last === 'strike' ? 'skill' : 'strike') : last;
      }
      boss.fightBackStreak = kind === last ? streak + 1 : 1;
      boss.lastFightBackKind = kind;
      return kind;
    }

    function startBossCounterTurn(state, boss, opts) {
      if (!state || !boss || !boss.alive || !boss.isBoss) return [];
      const h = state.hero;
      const fromBreak = !!(opts && opts.fromRoundBreak);

      // Gently nudge hero back so there is clear room to step out of the red-gold warning zone
      if (h && World && World.resolveMovement) {
        const dx = h.x - boss.x;
        const dy = h.y - boss.y;
        const d = Math.hypot(dx, dy);
        if (fromBreak || d < 0.095) {
          const nx = d > 0.001 ? dx / d : -1;
          const ny = d > 0.001 ? dy / d : 0;
          const pushDist = fromBreak ? 0.078 : 0.055;
          const next = World.resolveMovement(h.x, h.y, h.x + nx * pushDist, h.y + ny * pushDist, 0.009);
          h.x = next.x;
          h.y = next.y;
        }
      }

      boss.counterTurnTimer = 4.2;
      boss.pantTimer = 0;
      boss.stunTimer = 0;
      boss.chargeState = 'idle';
      if (World && World.clearCinematicZoom) World.clearCinematicZoom();
      if (deps.cancelMonsterAttack) deps.cancelMonsterAttack(boss);
      boss.engageCooldown = Math.max(boss.engageCooldown || 0, 4.2);
      setBossPose(boss, 'skill', 3.35);

      const hazards = launchBossSignatureAttack(state, boss, opts);
      if (hazards.length > 0) {
        if (!state.hazardWaveTicks) state.hazardWaveTicks = {};
        state.hazardWaveTicks[hazards[0].waveId] = 3;
        if (Audio && Audio.countdownTick) Audio.countdownTick(3);
      }
      const firstLbl = (hazards[0] && hazards[0].label) || 'Signature Skill';
      boss.taunt = { text: `⚡ ${firstLbl}! 3… 2… 1! Step clear!`, timer: 3.3 };
      deps.addPopup(state, boss.x, boss.y - 0.1, `⚠️ DODGE ${firstLbl.toUpperCase()}!`, '#ffe066', 1.28);
      if (Audio && Audio.bossWarning) Audio.bossWarning();
      broadcastBossSync(state, boss, hazards);
      return hazards;
    }

    function summonBossMinions(state, boss, createMonsterFn) {
      if (!state || !boss || !boss.alive || !boss.isBoss) return [];
      const helperType = BOSS_MINION_BY_BIOME[state.biomeId];
      if (!helperType || boss.minionsSummoned) return [];

      boss.minionsSummoned = true;
      boss.minionShieldActive = true;
      if (World && World.clearCinematicZoom) World.clearCinematicZoom();
      setBossPose(boss, 'atk', 0.55);
      boss.taunt = { text: '🛡️ Minion Guard! Clear my 2 helpers!', timer: 4.2 };
      if (Audio && Audio.bossWarning) Audio.bossWarning();
      if (World && World.triggerShake) World.triggerShake(7, 0.3);

      const summoned = [];
      const offsets = [
        { dx: -0.072, dy: 0.028 },
        { dx: 0.072, dy: -0.024 },
      ];
      offsets.forEach((off, idx) => {
        const pt = clampHazardPos(boss.x + off.dx, boss.y + off.dy, boss.x, boss.y);
        const minion = createMonsterFn(helperType, pt.x, pt.y, false);
        minion.isSummonedMinion = true;
        minion.summonedByBossId = boss.id;
        minion.coopUid = `s${state.mission ? state.mission.stageIndex : 4}_min${idx}`;
        minion.sealsTotal = 1;
        minion.sealsBroken = 0;
        minion.engageCooldown = 0.8;
        minion.atkCooldown = 1.6;
        state.monsters.push(minion);
        summoned.push(minion);
        deps.spawnSparkles(state, pt.x, pt.y, '#d98eff', 16, 0.1);
      });

      deps.addPopup(state, boss.x, boss.y - 0.11, '🛡️ MINION GUARD! Clear 2 Helpers!', '#e8a8ff', 1.32);
      state.pendingToast = `🛡️ ${boss.name} summoned 2 helpers! Clear them first to lower Minion Guard!`;
      broadcastBossSync(state, boss, []);
      return summoned;
    }

    const SYNC_HAZARD_META = {
      quake: { icon: '🪨', label: 'Pebble Quake', color: '#f5b841', kind: 'ring' },
      icicle: { icon: '❄️', label: 'Frost Icicle', color: '#76e8ff', kind: 'circle' },
      spore: { icon: '🍄', label: 'Bouncy Spore Ring', color: '#d482ff', kind: 'circle' },
      crystal: { icon: '💎', label: 'Prism Crystal Burst', color: '#c78cff', kind: 'circle' },
      meteor: { icon: '☄️', label: 'Starfire Meteor', color: '#ff8c38', kind: 'circle' },
    };

    function applyCoopBossSync(state, pkt, hooks) {
      const boss = state && state.boss && state.boss.alive ? state.boss : null;
      if (!boss || !pkt) return false;
      if (pkt.bossPhase) {
        boss.bossPhase = Math.max(boss.bossPhase || 1, Math.min(boss.bossMaxPhases || 5, pkt.bossPhase));
        boss.shieldActive = boss.bossPhase === 1;
      }
      if (pkt.summonedMinions && !boss.minionsSummoned && hooks && hooks.createMonster) {
        summonBossMinions(state, boss, hooks.createMonster);
      }
      if (pkt.poseState) {
        const poseDur = Number.isFinite(Number(pkt.poseDuration))
          ? Number(pkt.poseDuration)
          : (pkt.poseState === 'skill' ? 3.35 : 0.90);
        setBossPose(boss, pkt.poseState, poseDur);
      }
      if (Array.isArray(pkt.hazards) && pkt.hazards.length > 0) {
        if (!Array.isArray(state.hazards)) state.hazards = [];
        const waveId = nextId();
        boss.counterTurnTimer = Math.max(boss.counterTurnTimer || 0, 4.0);
        pkt.hazards.forEach((hSpec) => {
          const meta = SYNC_HAZARD_META[hSpec.kind] || SYNC_HAZARD_META.quake;
          state.hazards.push({
            id: nextId(), waveId, bossId: boss.id, bossName: boss.name || 'Boss',
            kind: meta.kind, style: hSpec.kind || 'quake', icon: meta.icon, label: meta.label, color: meta.color,
            x: hSpec.x, y: hSpec.y, radius: hSpec.r || 0.062, delay: 3.0, maxDelay: 3.0,
            detonated: false, flashTimer: 0, waveResolved: false,
          });
        });
        if (!state.hazardWaveTicks) state.hazardWaveTicks = {};
        state.hazardWaveTicks[waveId] = 3;
        if (Audio && Audio.countdownTick) Audio.countdownTick(3);
        deps.addPopup(state, boss.x, boss.y - 0.1, `⚠️ DODGE ${((SYNC_HAZARD_META[pkt.hazards[0].kind] || SYNC_HAZARD_META.quake).label).toUpperCase()}!`, '#ffe066', 1.25);
        if (Audio && Audio.bossWarning) Audio.bossWarning();
      }
      return true;
    }

    const COOP_HEAVY_TYPES = new Set(['snail', 'crystal_golem', 'stone_guardian']);
    const COOP_EARLY_BIOMES = new Set(['windmill_meadow', 'arctic_pairs']);

    function scaleWaveForCoop(waveTemplate, biomeId, partySize) {
      const list = Array.isArray(waveTemplate) ? waveTemplate : [];
      const n = Math.max(1, Math.min(4, Math.round(Number(partySize) || 1)));
      const scaled = list.map((g) => Object.assign({}, g));
      if (n <= 1 || scaled.some((g) => g.isBoss)) return scaled;
      const mates = n - 1;
      const baseTotal = scaled.reduce((sum, g) => sum + (g.count || 0), 0);
      const rawExtra = COOP_EARLY_BIOMES.has(biomeId) ? mates : Math.max(1, Math.min(2, Math.ceil(mates * 0.67)));
      const extra = Math.min(rawExtra, Math.max(0, 6 - baseTotal));
      const targets = scaled.filter((g) => !COOP_HEAVY_TYPES.has(g.type));
      const pool = targets.length ? targets : scaled;
      for (let i = 0; i < extra; i++) pool[i % pool.length].count += 1;
      return scaled;
    }

    function setHeroThinking(state, active) {
      if (!state || !state.hero) return;
      const h = state.hero, on = !!active;
      if (on) h.isThinking = true;
      else { if (h.isThinking) h.thinkingShieldTimer = Math.max(h.thinkingShieldTimer || 0, 2.0); h.isThinking = false; }
      const Coop = typeof window !== 'undefined' ? window.StarlightCoop : null;
      if (Coop && Coop.isInCoop && Coop.isInCoop() && Coop.sendThinking) Coop.sendThinking(on);
    }

    function syncRemotePlayers(state, mapOverride) {
      if (!state) return;
      const w = typeof window !== 'undefined' ? window : {};
      const Assets = w.StarlightAssets, Coop = w.StarlightCoop, Shop = w.StarlightShop;
      const src = mapOverride || (Coop && Coop.getRemotePlayers ? Coop.getRemotePlayers() : {}) || {};
      if (!state.remotePlayers) state.remotePlayers = {};
      const keep = new Set(Object.keys(src));
      Object.keys(state.remotePlayers).forEach((id) => { if (!keep.has(id)) delete state.remotePlayers[id]; });
      const toLoad = [];
      const req = (k) => { if (k && k !== 'hero_swordsman' && k !== 'pet_dragon' && Assets && Assets.loadKeys && !Assets.get(k) && !toLoad.includes(k)) toLoad.push(k); };
      keep.forEach((id) => {
        const p = src[id]; if (!p) return;
        const cur = state.remotePlayers[id];
        const tx = Number.isFinite(p.x) ? p.x : (state.hero ? state.hero.x - 0.04 : 0.5);
        const ty = Number.isFinite(p.y) ? p.y : (state.hero ? state.hero.y : 0.5);
        if (!cur) {
          state.remotePlayers[id] = Object.assign({}, p, {
            x: tx, y: ty, targetX: tx, targetY: ty, walkPhase: 0, atkPoseTimer: Math.max(0, Number(p.atkTimer) || 0),
            shieldTimer: 0, emoteBubble: null, petX: tx - 0.04, petY: ty + 0.015, petFacing: p.facing || 1, petHoverPhase: Math.random() * 6,
          });
        } else {
          Object.assign(cur, {
            name: p.name || cur.name, isHost: !!p.isHost, level: p.level || cur.level, heroClass: p.heroClass || cur.heroClass,
            heroSprite: p.heroSprite || cur.heroSprite, cosmetics: p.cosmetics || cur.cosmetics,
            luckyCard: p.luckyCard !== undefined ? p.luckyCard : cur.luckyCard, thinking: !!p.thinking,
            facing: p.facing < 0 ? -1 : 1, moving: !!p.moving, targetX: tx, targetY: ty, hpPct: p.hpPct != null ? p.hpPct : cur.hpPct,
          });
          if (Number(p.atkTimer) > (cur.atkPoseTimer || 0)) cur.atkPoseTimer = Number(p.atkTimer);
        }
        const sp = p.heroSprite || data.getHeroClass(p.heroClass).sprite || 'hero_swordsman';
        req(sp);
        if (Assets && Assets.loadKeys && !Assets.get(`${sp}_atk`) && !toLoad.includes(`${sp}_atk`)) toLoad.push(`${sp}_atk`);
        const pid = p.cosmetics && p.cosmetics.pet;
        if (pid) {
          const pi = Shop && Shop.getItemById ? Shop.getItemById(pid, 'pet') : null;
          req((pi && pi.visual && pi.visual.sprite) || pid);
        }
        if (p.luckyCard && p.luckyCard.sprite) req(p.luckyCard.sprite);
      });
      if (toLoad.length > 0 && Assets && Assets.loadKeys) Assets.loadKeys(toLoad);
      const pCount = 1 + keep.size;
      if (Coop && Coop.getCoopSealCount && Array.isArray(state.monsters)) {
        state.monsters.forEach((m) => {
          if (!m.alive || (m.sealsTotal || 1) <= 1) return;
          const cap = Coop.getCoopSealCount(state.biomeId, m.type, m.isBoss, pCount);
          if (m.sealsTotal > cap) m.sealsTotal = Math.max((m.sealsBroken || 0) + 1, cap);
        });
      }
    }

    function updateRemotePlayers(state, simDt) {
      if (!state || !state.remotePlayers) return;
      Object.keys(state.remotePlayers).forEach((id) => {
        const rp = state.remotePlayers[id]; if (!rp) return;
        const dx = (rp.targetX != null ? rp.targetX : rp.x) - rp.x;
        const dy = (rp.targetY != null ? rp.targetY : rp.y) - rp.y;
        const d = Math.hypot(dx, dy);
        if (d > 0.35) { rp.x = rp.targetX; rp.y = rp.targetY; }
        else { const k = Math.min(1, simDt * 12); rp.x += dx * k; rp.y += dy * k; }
        if (rp.moving || d > 0.002) {
          rp.walkPhase = (rp.walkPhase || 0) + simDt * 9.4;
          rp.isVisuallyMoving = true;
        } else {
          rp.isVisuallyMoving = false;
        }
        if ((rp.atkPoseTimer || 0) > 0) rp.atkPoseTimer = Math.max(0, rp.atkPoseTimer - simDt);
        if ((rp.shieldTimer || 0) > 0) rp.shieldTimer = Math.max(0, rp.shieldTimer - simDt);
        if (rp.emoteBubble) { rp.emoteBubble.timer -= simDt; if (rp.emoteBubble.timer <= 0) rp.emoteBubble = null; }
        rp.petHoverPhase = (rp.petHoverPhase || 0) + simDt * 2.9;
        const pgx = rp.x - (rp.facing || 1) * 0.042, pgy = rp.y - 0.015 + Math.sin(rp.petHoverPhase * 0.6) * 0.007;
        if (rp.petX == null) { rp.petX = pgx; rp.petY = pgy; }
        const pdx = pgx - rp.petX, pdy = pgy - rp.petY;
        rp.petX += pdx * Math.min(1, simDt * 6); rp.petY += pdy * Math.min(1, simDt * 6);
        if (Math.abs(pdx) > 0.004) rp.petFacing = pdx > 0 ? 1 : -1;
      });
    }

    function applyCoopEmote(state, pkt) {
      const rp = state && pkt && state.remotePlayers && state.remotePlayers[pkt.playerId];
      if (!rp) return false;
      deps.triggerEntityEmote(state, rp, pkt.emoji || '⭐', 2.6);
      if (Audio && Audio.petChirp) Audio.petChirp();
      return true;
    }

    function applyCoopSticker(state, pkt) {
      const rp = state && pkt && state.remotePlayers && state.remotePlayers[pkt.playerId];
      if (!rp) return false;
      const Shop = typeof window !== 'undefined' ? window.StarlightShop : null;
      const st = Shop && Shop.getItemById ? Shop.getItemById(pkt.stickerId, 'sticker') : null;
      deps.triggerEntityEmote(state, rp, (st && st.icon) || '⭐', 2.8, { isSticker: true, stickerName: (st && st.name) || 'Star Sticker' });
      deps.spawnSparkles(state, rp.x, rp.y - 0.04, '#ffe866', 12, 0.08);
      if (Audio && Audio.hintChime) Audio.hintChime();
      return true;
    }

    function applyCoopSealBreak(state, pkt) {
      if (!state || !pkt) return false;
      const m = (state.monsters || []).find((x) => x.alive && (x.coopUid === pkt.monsterUid || (x.isBoss && String(pkt.monsterUid || '').includes('_boss'))));
      if (!m) return false;
      m.sealsTotal = Math.max(1, pkt.total || m.sealsTotal || 1);
      m.sealsBroken = Math.min(m.sealsTotal, pkt.broken || (m.sealsBroken || 0) + 1);
      m.hitFlash = 0.22; m.hitSquash = 0.28;
      deps.addBurst(state, m.x, m.y, 'shieldBreak', 0.14);
      deps.spawnSparkles(state, m.x, m.y, '#7cf5ff', 18, 0.11);
      if (pkt.teamBreak) {
        deps.awardCoins(state, pkt.bonusCoins || 5, 'team_break');
        deps.addPopup(state, state.hero.x, state.hero.y - 0.095, '🤝 TEAM BREAK! +5🪙', '#ffe85c', 1.35);
        state.pendingToast = '🤝 TEAM BREAK! +5🪙 — Awesome teamwork!';
        if (Audio && Audio.critFanfare) Audio.critFanfare();
      }
      if (!pkt.defeated) {
        const rem = Math.max(0.15, (m.sealsTotal - m.sealsBroken) / m.sealsTotal);
        m.hp = Math.max(1, Math.round(m.maxHp * (m.isBoss ? (((m.bossMaxPhases || 3) - (m.bossPhase || 1)) + rem) / (m.bossMaxPhases || 3) : rem)));
        deps.addPopup(state, m.x, m.y - 0.08, `🔮 SEAL ${m.sealsBroken}/${m.sealsTotal} BROKEN!`, '#8ef5ff', 1.25);
        if (Audio && Audio.hitPop) Audio.hitPop();
        return true;
      }
      const Coop = typeof window !== 'undefined' ? window.StarlightCoop : null;
      if (m.isBoss && m.bossPhase < (m.bossMaxPhases || 3)) {
        deps.advanceBossRound(state, m, { fromCoopSeal: true, skipCounterTurn: !!(Coop && Coop.isGuest && Coop.isGuest()) });
        return true;
      }
      const hc = data.getActiveHeroClass(), cp = data.getEquippedCardPerk(), gs = data.getGearStats();
      deps.killMonster(state, m, { swordBonus: gs.swordPower || 0, petBonus: Math.max(1, gs.petPower || 1), cardBonus: (cp && cp.finisherCoinBonus) || 0, classBonus: hc.finisherCoinBonus || 0 });
      return true;
    }

    function applyCoopTeamCombo(state, pkt) {
      if (!state || !state.hero) return false;
      const bonus = (pkt && pkt.bonusCoins) || 5;
      deps.awardCoins(state, bonus, 'team_combo');
      deps.spawnSparkles(state, state.hero.x, state.hero.y - 0.02, '#ff82eb', 22, 0.12);
      deps.addPopup(state, state.hero.x, state.hero.y - 0.11, `🌈 TEAM COMBO! +${bonus}🪙`, '#ff9ef0', 1.38);
      state.pendingToast = `🌈 TEAM COMBO! +${bonus}🪙 — Party spell sync!`;
      if (Audio && Audio.critFanfare) Audio.critFanfare();
      return true;
    }

    function applyCoopTeamClash(state, pkt) {
      if (!state || !state.hero || !pkt) return false;
      const m = (state.monsters || []).find(
        (x) => x.alive && (x.coopUid === pkt.monsterUid || (x.isBoss && String(pkt.monsterUid || '').includes('_boss')))
      );
      if (m && deps.cancelMonsterAttack) {
        deps.cancelMonsterAttack(m);
      }
      if (deps.clearClashPopups) deps.clearClashPopups(state);
      const cx = m ? m.x : (Number.isFinite(pkt.x) ? pkt.x : state.hero.x);
      const cy = m ? m.y : (Number.isFinite(pkt.y) ? pkt.y : state.hero.y);
      if (m && deps.spawnMonsterAttackVfx) {
        deps.spawnMonsterAttackVfx(state, m, cx, cy, 'clash_parry');
      }
      deps.addBurst(state, cx, cy, 'bounce', 0.12);
      deps.spawnSparkles(state, cx, cy, '#ffe85c', 20, 0.12);
      const bonus = Math.max(1, Math.min(5, Math.round(Number(pkt.bonusCoins) || 3)));
      deps.awardCoins(state, bonus, 'team_clash');
      deps.addPopup(state, state.hero.x, state.hero.y - 0.10, `🤝 TEAM CLASH! +${bonus}🪙`, '#ffe85c', 1.35, { banner: true });
      state.pendingToast = `🤝 TEAM CLASH! +${bonus}🪙 — Teammate blocked the monster swing!`;
      if (Audio && Audio.critFanfare) Audio.critFanfare();
      return true;
    }

    function applyCoopMonsterWindup(state, pkt) {
      if (!state || !pkt) return false;
      const m = (state.monsters || []).find(
        (x) => x.alive && (x.coopUid === pkt.monsterUid || (x.isBoss && String(pkt.monsterUid || '').includes('_boss')))
      );
      if (!m || (m.isBoss && (m.counterTurnTimer || 0) > 0)) return false;
      const dur = Math.max(0.3, Math.min(2.0, Number(pkt.duration) || 0.95));
      if ((!m.atkState || m.atkState === 'idle') && m.charged && deps.startMonsterAttack && state.hero) {
        deps.startMonsterAttack(state, m, state.hero, { mode: 'clash', windupDur: dur, fromCoopSync: true });
      } else {
        m.emote = { text: '⚔️!', timer: Math.min(0.95, dur), color: '#ff9800' };
        if (m.isBoss) setBossPose(m, 'atk', dur + 0.5, false);
      }
      return true;
    }

    function applyCoopSkillRipple(state, pkt) {
      if (!state || !state.hero || !pkt) return false;
      const h = state.hero, rp = state.remotePlayers && state.remotePlayers[pkt.playerId], who = (rp && rp.name) || 'Teammate';
      const sx = Number.isFinite(pkt.x) ? pkt.x : (rp ? rp.x : h.x), sy = Number.isFinite(pkt.y) ? pkt.y : (rp ? rp.y : h.y);
      if (pkt.kind === 'heal') {
        deps.addBurst(state, sx, sy, 'heal', 0.18); deps.spawnSparkles(state, sx, sy, '#70ff8d', 18, 0.11);
        if (rp) rp.shieldTimer = Math.max(rp.shieldTimer || 0, 4.0);
        if (dist(h.x, h.y, sx, sy) <= 0.40) {
          const amt = Math.round(h.maxHp * 0.25);
          const beforeHp = h.hp;
          h.hp = Math.min(h.maxHp, h.hp + amt); h.shieldTimer = Math.max(h.shieldTimer || 0, 4.5);
          const gained = Math.max(0, Math.round(h.hp - beforeHp));
          deps.addBurst(state, h.x, h.y, 'heal', 0.1);
          deps.addPopup(state, h.x, h.y - 0.075, gained > 0 ? `💚 ${who} HEAL +${gained} HP 🛡️` : `💚 ${who} Shield 🛡️`, '#7aff95', 1.2);
          if (Audio && Audio.skillBlast) Audio.skillBlast('heal');
        }
        return true;
      }
      if (pkt.kind === 'star_guard') {
        deps.addBurst(state, sx, sy, 'shieldBreak', 0.18); deps.spawnSparkles(state, sx, sy, '#ffe866', 18, 0.11);
        if (rp) rp.shieldTimer = Math.max(rp.shieldTimer || 0, 4.5);
        if (dist(h.x, h.y, sx, sy) <= 0.40) {
          h.shieldTimer = Math.max(h.shieldTimer || 0, 4.5); h.guardFlash = 0.55;
          deps.addPopup(state, h.x, h.y - 0.075, `🛡️ ${who} STAR GUARD!`, '#ffe866', 1.2);
          if (Audio && Audio.hintChime) Audio.hintChime();
        }
        return true;
      }
      if (pkt.kind === 'silk_trap') {
        state.classEffects.push({ kind: 'silk_trap', sx, sy, tx: sx, ty: sy, life: 0.72, maxLife: 0.72 });
        deps.spawnSparkles(state, sx, sy, '#96f2ff', 20, 0.12);
        (state.monsters || []).forEach((mob) => { if (mob.alive && dist(sx, sy, mob.x, mob.y) <= 0.28) { mob.slowTimer = Math.max(mob.slowTimer || 0, 4.0); mob.stunTimer = Math.max(mob.stunTimer || 0, 0.65); } });
        deps.addPopup(state, sx, sy - 0.06, `🕸️ ${who} SILK TRAP!`, '#8cf4ff', 1.2);
        if (Audio && Audio.frostDash) Audio.frostDash();
        return true;
      }
      return false;
    }

    function applyCoopZoneUnlock(state, pkt) {
      const Missions = typeof window !== 'undefined' ? window.StarlightMissions : null;
      if (!state || !state.mission || !pkt || !Missions || !Missions.unlockZoneById) return { event: 'none' };
      const zEvent = Missions.unlockZoneById(state.mission, pkt.zoneId, pkt.stageIndex);
      if (zEvent.event !== 'unlock') return zEvent;
      const rp = state.remotePlayers && state.remotePlayers[pkt.playerId], who = (rp && rp.name) || 'Teammate';
      state.autoRoute = null;
      deps.addBurst(state, zEvent.zone.x, zEvent.zone.y, 'strike', zEvent.zone.radius * 1.1);
      deps.spawnSparkles(state, zEvent.zone.x, zEvent.zone.y, '#ffe857', 22, 0.11);
      deps.addPopup(state, zEvent.zone.x, zEvent.zone.y - 0.055, `✨ ${who} UNLOCKED SIGNPOST #${zEvent.zone.number}!`, '#ffe95c', 1.32);
      deps.spawnStageSquad(state, zEvent.zone, zEvent.wave);
      deps.setEncounterHold(state);
      state.pendingToast = `✨ ${who} unlocked Stage ${zEvent.stageNumber}/5 at Signpost #${zEvent.zone.number}!`;
      if (Audio && Audio.critFanfare) Audio.critFanfare();
      return zEvent;
    }

    function applyCoopWorldSync(state, pkt) {
      const Missions = typeof window !== 'undefined' ? window.StarlightMissions : null;
      if (!state || !state.mission || !pkt || pkt.phase !== 'clue' || !pkt.targetZoneId || !Missions || !Missions.alignTargetZone) return false;
      if (state.mission.stageIndex === pkt.stageIndex && state.mission.phase === 'clue' && state.mission.targetZoneId !== pkt.targetZoneId) {
        Missions.alignTargetZone(state.mission, pkt.targetZoneId);
      }
      return true;
    }

    function handleCoopEnded(state) {
      if (!state) return;
      state.remotePlayers = {}; state.partySize = 1;
      (state.monsters || []).forEach((m) => { if (m.alive) { m.sealsTotal = 1; m.sealsBroken = 0; } });
      deps.syncHeroToStorage(state);
      if (typeof window !== 'undefined' && window.StarlightStorage && window.StarlightStorage.updateSection) {
        window.StarlightStorage.updateSection('resume', deps.serializeResume(state));
      }
    }

    function spawnBossKoGhost(state, boss) {
      if (!state || !boss) return null;
      if (!Array.isArray(state.koGhosts)) state.koGhosts = [];
      const ghost = {
        isBoss: true,
        sprite: boss.sprite,
        x: boss.x,
        y: boss.y,
        size: boss.size || 130,
        facing: boss.facing || 1,
        life: 0.5,
        maxLife: 0.5,
        crownVx: (boss.facing || 1) * 0.085,
        crownVy: -0.22,
      };
      state.koGhosts.push(ghost);
      return ghost;
    }

    function resolveHazardWave(state, waveHazards, boss, hitHeroFn) {
      const h = state.hero;
      const protectedNow = isHeroProtectedFromHazards(state);
      let hitAny = false;
      let hitLabel = 'Boss Skill';

      if (!protectedNow && h) {
        for (let i = 0; i < waveHazards.length; i++) {
          const hz = waveHazards[i];
          if (dist(h.x, h.y, hz.x, hz.y) <= hz.radius) {
            hitAny = true;
            hitLabel = hz.label || 'Boss Skill';
            break;
          }
        }
      }

      if (hitAny && h) {
        // 18% Max HP (strictly inside 15–22% Max HP, mitigated cleanly by Shields/Armour/Star Guard)
        const rawDmg = Math.max(12, Math.round((h.maxHp || 120) * 0.18));
        hitHeroFn(state, rawDmg, boss, {
          isHazard: true,
          bypassEncounterHold: true,
          label: `${hitLabel}! `,
        });
      } else if (!protectedNow && h && (!boss || dist(h.x, h.y, boss.x, boss.y) < 0.48)) {
        deps.addPopup(state, h.x, h.y - 0.075, '💨 DODGED!', '#80f7ff', 1.32);
        deps.spawnSparkles(state, h.x, h.y - 0.02, '#80f7ff', 16, 0.1);
        if (Audio && Audio.hintChime) Audio.hintChime();
      }

      if (boss && boss.alive) {
        boss.pantTimer = 0.85;
        boss.emote = { text: '😮‍💨', timer: 0.9, color: '#ffe578' };
      }
    }

    function updateBossSystems(state, simDt, hooks) {
      if (!state) return;

      // 1. Boss Crown-Pop KO Ghosts (0.5s dizzy spin + crown pop)
      if (Array.isArray(state.koGhosts)) {
        for (let i = state.koGhosts.length - 1; i >= 0; i--) {
          const g = state.koGhosts[i];
          g.life -= simDt;
          if (g.life <= 0) {
            deps.spawnSparkles(state, g.x, g.y - 0.02, '#ffe85c', 26, 0.14);
            state.koGhosts.splice(i, 1);
          }
        }
      }

      // 1b. Boss Signature Skill & Phase-Up Spectacle VFX decay
      if (Array.isArray(state.bossSkillVfx) && state.bossSkillVfx.length > 0) {
        for (let i = state.bossSkillVfx.length - 1; i >= 0; i--) {
          state.bossSkillVfx[i].life -= simDt;
          if (state.bossSkillVfx[i].life <= 0) state.bossSkillVfx.splice(i, 1);
        }
      }

      const boss = state.boss && state.boss.alive ? state.boss : null;

      // 2. Boss pose, counter-turn, Minion Guard & periodic counter-turn timers
      if (boss) {
        if ((boss.poseTimer || 0) > 0) {
          boss.poseTimer = Math.max(0, boss.poseTimer - simDt);
          if (boss.poseTimer <= 0) boss.poseState = 'idle';
        }
        if ((boss.pantTimer || 0) > 0) {
          boss.pantTimer = Math.max(0, boss.pantTimer - simDt);
        }

        // Check Minion Guard drop as soon as summoned helpers are cleared
        if (boss.minionShieldActive) {
          const aliveHelpers = (state.monsters || []).filter((m) => m.alive && m.isSummonedMinion).length;
          if (aliveHelpers === 0) {
            boss.minionShieldActive = false;
            boss.engageCooldown = 0;
            deps.addBurst(state, boss.x, boss.y, 'shieldBreak', 0.16);
            deps.spawnSparkles(state, boss.x, boss.y, '#ffe866', 24, 0.12);
            deps.addPopup(state, boss.x, boss.y - 0.1, '🛡️ MINION GUARD BROKEN!', '#8ef5ff', 1.35);
            state.pendingToast = `🛡️ Minion Guard broken! Attack ${boss.name} now!`;
            if (Audio && Audio.skillBlast) Audio.skillBlast('strike');
          }
        }

        const isCoopGuest = !!(typeof window !== 'undefined' && window.StarlightCoop && window.StarlightCoop.isGuest && window.StarlightCoop.isGuest());
        if ((boss.counterTurnTimer || 0) > 0) {
          boss.counterTurnTimer = Math.max(0, boss.counterTurnTimer - simDt);
          if (boss.counterTurnTimer <= 0) {
            boss.periodicSkillTimer = 5.5;
            // Maps 3–5: at start of Round 2 (right after Round 1's counter-turn), summon 2 helpers!
            if (!isCoopGuest && boss.bossPhase === 2 && !boss.minionsSummoned && BOSS_MINION_BY_BIOME[state.biomeId] && hooks && hooks.createMonster) {
              summonBossMinions(state, boss, hooks.createMonster);
            }
          }
        } else if (!isCoopGuest && canTriggerPeriodicBossSkill(state, boss)) {
          boss.periodicSkillTimer = (boss.periodicSkillTimer != null ? boss.periodicSkillTimer : 5.5) - simDt;
          if (boss.periodicSkillTimer <= 0) {
            boss.periodicSkillTimer = 5.5;
            startBossCounterTurn(state, boss, { fromRoundBreak: false });
          }
        }
      }

      // 3. Telegraphed Boss Hazards countdown & detonation
      if (!Array.isArray(state.hazards) || state.hazards.length === 0) return;
      if (!state.hazardWaveTicks) state.hazardWaveTicks = {};
      const newlyDetonatedWaves = new Set();
      const waveTickChecked = new Set();

      for (let i = state.hazards.length - 1; i >= 0; i--) {
        const hz = state.hazards[i];
        if (!hz.detonated) {
          hz.delay -= simDt;
          if (hz.delay > 0 && !waveTickChecked.has(hz.waveId)) {
            waveTickChecked.add(hz.waveId);
            const secLeft = Math.max(1, Math.min(3, Math.ceil(hz.delay)));
            const prevSec = state.hazardWaveTicks[hz.waveId];
            if (prevSec == null || secLeft < prevSec) {
              state.hazardWaveTicks[hz.waveId] = secLeft;
              if (Audio && Audio.countdownTick) Audio.countdownTick(secLeft);
            }
          }
          if (hz.delay <= 0) {
            hz.detonated = true;
            hz.flashTimer = 0.35;
            newlyDetonatedWaves.add(hz.waveId);
            deps.addBurst(state, hz.x, hz.y, hz.style === 'meteor' ? 'bash' : 'bounce', hz.radius * 1.15);
            deps.spawnSparkles(state, hz.x, hz.y, hz.color || '#ffae38', 18, 0.12);
            if (!Array.isArray(state.bossSkillVfx)) state.bossSkillVfx = [];
            state.bossSkillVfx.push({
              id: nextId(),
              style: hz.style || 'quake',
              x: hz.x,
              y: hz.y,
              radius: hz.radius || 0.064,
              color: hz.color || '#ffae38',
              life: 0.92,
              maxLife: 0.92,
              seed: (hz.id || 1) * 1.37,
            });
            if (hz.style === 'meteor' && Array.isArray(state.meteors)) {
              state.meteors.push({
                tx: hz.x,
                ty: hz.y,
                sx: hz.x - 0.08,
                sy: hz.y - 0.26,
                life: 0.35,
                maxLife: 0.35,
                color: '#ff8c38',
              });
            }
            if (World && World.triggerShake) World.triggerShake(hz.style === 'meteor' ? 9 : 6, 0.26);
            if (Audio && Audio.skillBlast) Audio.skillBlast(hz.style === 'icicle' || hz.style === 'crystal' ? 'strike' : 'bash');
          }
        } else {
          hz.flashTimer -= simDt;
          if (hz.flashTimer <= 0) state.hazards.splice(i, 1);
        }
      }

      newlyDetonatedWaves.forEach((wid) => {
        if (state.hazardWaveTicks) delete state.hazardWaveTicks[wid];
        const wave = state.hazards.filter((hz) => hz.waveId === wid && !hz.waveResolved);
        if (wave.length === 0) return;
        wave.forEach((hz) => { hz.waveResolved = true; });
        resolveHazardWave(state, wave, boss, hooks.hitHero);
      });
    }

    function drawBossHazards(ctx, state, scale) {
      if (!state) return;

      // Subtle pulsing Boss Persistent Aura beneath any alive Final Boss (escalates per round!)
      const boss = state.boss && state.boss.alive ? state.boss : null;
      if (boss) {
        const bPos = World.worldToScreen(boss.x, boss.y);
        const phase = boss.bossPhase || 1;
        const auraPulse = 0.5 + 0.5 * Math.sin(state.time * (3.2 + phase * 1.1));
        const baseR = (44 + phase * 5 + auraPulse * 6) * scale;
        const auraColor = phase >= 3 ? '#ff5ca8' : phase === 2 ? '#ff9d3b' : '#ffe066';
        ctx.save();
        ctx.strokeStyle = auraColor;
        ctx.lineWidth = (2.6 + phase * 0.6) * scale;
        ctx.globalAlpha = 0.34 + auraPulse * 0.24;
        ctx.beginPath();
        ctx.ellipse(bPos.x, bPos.y + 3 * scale, baseR, baseR * 0.48, 0, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = '#fff5c2';
        ctx.lineWidth = 1.6 * scale;
        ctx.setLineDash([7 * scale, 7 * scale]);
        ctx.beginPath();
        ctx.ellipse(bPos.x, bPos.y + 3 * scale, baseR * 0.78, baseR * 0.38, 0, state.time * 1.5, state.time * 1.5 + Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }

      if (!Array.isArray(state.hazards) || state.hazards.length === 0) return;

      // Boss Charge-Up Aura & Overhead 3-2-1 Countdown Pill while hazards are telegraphing!
      const activeHazards = state.hazards.filter((h) => !h.detonated);
      if (boss && activeHazards.length > 0) {
        const leadHz = activeHazards[0];
        const bPos = World.worldToScreen(boss.x, boss.y);
        const prog = Math.max(0, Math.min(1, 1 - leadHz.delay / Math.max(0.1, leadHz.maxDelay || 3.0)));
        const secLeft = Math.max(1, Math.min(3, Math.ceil(leadHz.delay)));
        const beatFrac = 1 - (leadHz.delay - Math.floor(leadHz.delay));
        const popScale = 1 + Math.max(0, 1 - beatFrac * 3.5) * 0.22;
        const auraCol = leadHz.color || '#ffe066';
        const auraR = (38 + prog * 18) * scale;

        ctx.save();
        // Swirling Boss energy charge-up rings on ground plane
        ctx.strokeStyle = auraCol;
        ctx.lineWidth = (3.0 + prog * 2.0) * scale;
        ctx.globalAlpha = 0.55 + prog * 0.35;
        ctx.beginPath();
        ctx.ellipse(bPos.x, bPos.y, auraR, auraR * 0.55, 0, state.time * 4.2, state.time * 4.2 + Math.PI * 1.45);
        ctx.stroke();

        ctx.strokeStyle = '#fff6c2';
        ctx.lineWidth = 2.2 * scale;
        ctx.beginPath();
        ctx.ellipse(bPos.x, bPos.y, auraR * 0.72, auraR * 0.40, 0, -state.time * 5.6, -state.time * 5.6 + Math.PI * 1.25);
        ctx.stroke();

        // Converging charge sparks
        for (let s = 0; s < 6; s++) {
          const sa = state.time * 3.2 + (s * Math.PI * 2) / 6;
          const sr = auraR * (1.15 - ((state.time * 1.8 + s * 0.17) % 1) * 0.75);
          const sx = bPos.x + Math.cos(sa) * sr;
          const sy = bPos.y - 16 * scale + Math.sin(sa) * sr * 0.52;
          ctx.fillStyle = s % 2 === 0 ? '#fff9d6' : auraCol;
          ctx.beginPath();
          ctx.arc(sx, sy, (2.6 + prog * 1.6) * scale, 0, Math.PI * 2);
          ctx.fill();
        }

        // Bold Boss overhead 3-2-1 countdown callout pill
        const pillText = secLeft === 3 ? '⏳ 3… STEP CLEAR!' : secLeft === 2 ? '⏳ 2… RUN!' : '⏳ 1… JUMP CLEAR!';
        const pillY = Math.max(66 * scale, bPos.y - (boss.size || 120) * 0.62 * scale);
        ctx.translate(bPos.x, pillY);
        ctx.scale(popScale, popScale);
        ctx.font = `900 ${Math.max(13, Math.round(16 * scale))}px "Fredoka", "Nunito", sans-serif`;
        const tw = ctx.measureText(pillText).width;
        const pw = tw + 22 * scale;
        const ph = 28 * scale;
        ctx.fillStyle = secLeft === 1 ? 'rgba(186, 36, 26, 0.92)' : 'rgba(64, 28, 12, 0.88)';
        ctx.strokeStyle = secLeft === 1 ? '#ffe85c' : auraCol;
        ctx.lineWidth = 2.8 * scale;
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(-pw / 2, -ph / 2, pw, ph, ph / 2);
        else ctx.rect(-pw / 2, -ph / 2, pw, ph);
        ctx.fill();
        ctx.stroke();

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 3.2 * scale;
        ctx.strokeStyle = '#4c2b1a';
        ctx.strokeText(pillText, 0, 1);
        ctx.fillStyle = secLeft === 1 ? '#fff48f' : '#ffffff';
        ctx.fillText(pillText, 0, 1);
        ctx.restore();
      }

      state.hazards.forEach((hz) => {
        const p = World.worldToScreen(hz.x, hz.y);
        const rx = hz.radius * World.camera.mapW;
        const ry = rx * 0.62;
        ctx.save();
        if (!hz.detonated) {
          const maxD = Math.max(0.1, hz.maxDelay || 3.0);
          const progress = Math.max(0, Math.min(1, 1 - hz.delay / maxD));
          const secLeft = Math.max(1, Math.min(3, Math.ceil(hz.delay)));
          const beatFrac = 1 - (hz.delay - Math.floor(hz.delay));
          const badgeScale = 1 + Math.max(0, 1 - beatFrac * 3.8) * 0.28;
          const pulse = 0.5 + 0.5 * Math.sin(state.time * (secLeft === 1 ? 22 : 14));

          // Light translucent base so the hero is NEVER obscured by heavy ground ovals
          ctx.fillStyle = `rgba(218, 38, 38, ${(0.10 + progress * 0.10).toFixed(2)})`;
          ctx.beginPath();
          ctx.ellipse(p.x, p.y, rx, ry, 0, 0, Math.PI * 2);
          ctx.fill();

          // Crisp expanding inner countdown ring
          ctx.fillStyle = `rgba(255, 196, 64, ${(0.10 + progress * 0.16).toFixed(2)})`;
          ctx.strokeStyle = `rgba(255, 224, 96, ${(0.45 + progress * 0.5).toFixed(2)})`;
          ctx.lineWidth = 2.2 * scale;
          ctx.beginPath();
          ctx.ellipse(p.x, p.y, rx * progress, ry * progress, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          // Crisp storybook outer perimeter warning ring
          ctx.strokeStyle = '#4c2b1a';
          ctx.lineWidth = 4.4 * scale;
          ctx.beginPath();
          ctx.ellipse(p.x, p.y, rx, ry, 0, 0, Math.PI * 2);
          ctx.stroke();

          ctx.strokeStyle = pulse > 0.5 ? '#ffe066' : '#ff5442';
          ctx.lineWidth = 2.4 * scale;
          ctx.setLineDash([9 * scale, 6 * scale]);
          ctx.beginPath();
          ctx.ellipse(p.x, p.y, rx, ry, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);

          // Smooth bright radial countdown sweep arc around perimeter
          ctx.strokeStyle = secLeft === 1 ? '#ff4d4d' : (hz.color || '#ffe066');
          ctx.lineWidth = 3.8 * scale;
          ctx.beginPath();
          ctx.ellipse(p.x, p.y, rx, ry, 0, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * progress);
          ctx.stroke();

          // Center hazard icon + bouncy storybook 3-2-1 countdown badge
          ctx.font = `${Math.max(13, Math.round(17 * scale))}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(hz.icon || '⚠️', p.x - 13 * scale, p.y);

          ctx.save();
          ctx.translate(p.x + 12 * scale, p.y);
          ctx.scale(badgeScale, badgeScale);
          const br = Math.max(11, 13 * scale);
          ctx.fillStyle = secLeft === 1 ? '#ff4d3d' : '#ffae38';
          ctx.strokeStyle = '#4c2b1a';
          ctx.lineWidth = 2.8 * scale;
          ctx.beginPath();
          ctx.arc(0, 0, br, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          ctx.font = `900 ${Math.max(13, Math.round(16 * scale))}px "Fredoka", "Nunito", sans-serif`;
          ctx.lineWidth = 3.0 * scale;
          ctx.strokeStyle = '#4c2b1a';
          ctx.strokeText(String(secLeft), 0, 1);
          ctx.fillStyle = '#ffffff';
          ctx.fillText(String(secLeft), 0, 1);
          ctx.restore();
        } else {
          const u = Math.max(0, hz.flashTimer / 0.35);
          ctx.globalAlpha = u * 0.85;
          ctx.fillStyle = hz.color || '#ffae38';
          ctx.beginPath();
          ctx.ellipse(p.x, p.y, rx * (1.05 + (1 - u) * 0.15), ry * (1.05 + (1 - u) * 0.15), 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#fff5b8';
          ctx.lineWidth = 3.5 * scale;
          ctx.stroke();
        }
        ctx.restore();
      });
    }

    function drawBossSkillVfx(ctx, state, scale) {
      if (!state || !Array.isArray(state.bossSkillVfx) || state.bossSkillVfx.length === 0) return;
      state.bossSkillVfx.forEach((fx) => {
        const p = World.worldToScreen(fx.x, fx.y);
        const rx = Math.max(26 * scale, (fx.radius || 0.064) * World.camera.mapW);
        const ry = rx * 0.62;
        const maxL = Math.max(0.1, fx.maxLife || 0.9);
        const u = Math.max(0, Math.min(1, 1 - fx.life / maxL));
        const fade = u < 0.7 ? 1 : Math.max(0, 1 - (u - 0.7) / 0.3);
        const seed = fx.seed || 1;

        ctx.save();
        ctx.globalAlpha = fade;

        if (fx.style === 'quake') {
          // Elder Tortoise: cracked-earth shockwave rings + 7 erupting storybook boulders
          ctx.strokeStyle = '#4c2b1a';
          ctx.lineWidth = 3.2 * scale;
          ctx.beginPath();
          ctx.ellipse(p.x, p.y, rx * (0.5 + u * 0.7), ry * (0.5 + u * 0.7), 0, 0, Math.PI * 2);
          ctx.stroke();

          ctx.strokeStyle = '#f5c24b';
          ctx.lineWidth = 2.4 * scale;
          for (let c = 0; c < 6; c++) {
            const ca = seed + (c * Math.PI * 2) / 6;
            ctx.beginPath();
            ctx.moveTo(p.x + Math.cos(ca) * rx * 0.25, p.y + Math.sin(ca) * ry * 0.25);
            ctx.lineTo(p.x + Math.cos(ca + 0.12) * rx * (0.65 + u * 0.35), p.y + Math.sin(ca + 0.12) * ry * (0.65 + u * 0.35));
            ctx.stroke();
          }

          for (let b = 0; b < 7; b++) {
            const ba = seed * 0.7 + (b * Math.PI * 2) / 7;
            const hop = Math.sin(Math.min(1, u * 1.25) * Math.PI) * (34 + (b % 3) * 10) * scale;
            const bx = p.x + Math.cos(ba) * rx * (0.72 + u * 0.28);
            const by = p.y + Math.sin(ba) * ry * (0.72 + u * 0.28) - hop;
            const br = (9 + (b % 3) * 3) * scale;
            ctx.save();
            ctx.translate(bx, by);
            ctx.rotate(ba + u * 3.2);
            ctx.fillStyle = b % 2 === 0 ? '#c49154' : '#9c6e3d';
            ctx.strokeStyle = '#4c2b1a';
            ctx.lineWidth = 2.4 * scale;
            ctx.beginPath();
            ctx.moveTo(-br, -br * 0.3);
            ctx.lineTo(-br * 0.3, -br);
            ctx.lineTo(br * 0.85, -br * 0.55);
            ctx.lineTo(br, br * 0.5);
            ctx.lineTo(-br * 0.4, br * 0.85);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.restore();
          }
        } else if (fx.style === 'icicle') {
          // Frost Polar Bear: 3 plunging faceted ice spears + frosty floor starburst
          const drop = Math.min(1, u * 3.4);
          const impactU = Math.max(0, (u - 0.22) / 0.78);
          if (impactU > 0) {
            ctx.strokeStyle = '#76e8ff';
            ctx.lineWidth = 2.6 * scale;
            for (let r = 0; r < 6; r++) {
              const ra = (r * Math.PI * 2) / 6 + 0.3;
              ctx.beginPath();
              ctx.moveTo(p.x, p.y);
              ctx.lineTo(p.x + Math.cos(ra) * rx * (0.4 + impactU * 0.65), p.y + Math.sin(ra) * ry * (0.4 + impactU * 0.65));
              ctx.stroke();
            }
          }
          for (let k = -1; k <= 1; k++) {
            const ix = p.x + k * 14 * scale;
            const iy = p.y - (1 - drop) * 95 * scale - (k === 0 ? 0 : 6 * scale);
            const hIce = (34 - Math.abs(k) * 7) * scale;
            const wIce = (10 - Math.abs(k) * 2) * scale;
            ctx.fillStyle = k === 0 ? '#a8f4ff' : '#6de0ff';
            ctx.strokeStyle = '#4c2b1a';
            ctx.lineWidth = 2.4 * scale;
            ctx.beginPath();
            ctx.moveTo(ix, iy);
            ctx.lineTo(ix - wIce, iy - hIce * 0.78);
            ctx.lineTo(ix, iy - hIce);
            ctx.lineTo(ix + wIce, iy - hIce * 0.78);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.moveTo(ix - wIce * 0.35, iy - hIce * 0.72);
            ctx.lineTo(ix, iy - hIce * 0.9);
            ctx.lineTo(ix + wIce * 0.12, iy - hIce * 0.35);
            ctx.closePath();
            ctx.fill();
          }
        } else if (fx.style === 'spore') {
          // Mushroom King: 3 bouncy spotted toadstools + rising rainbow spore bubbles
          const pop = Math.min(1, u * 3.8);
          const squish = 1 + Math.sin(pop * Math.PI) * 0.25;
          const colors = ['#d482ff', '#ff7cc8', '#78e8a8'];
          for (let m = -1; m <= 1; m++) {
            const mx = p.x + m * 15 * scale;
            const my = p.y + Math.abs(m) * 4 * scale;
            const capR = (13 - Math.abs(m) * 2.5) * scale * pop;
            const stemH = (16 - Math.abs(m) * 3) * scale * pop * squish;
            ctx.fillStyle = '#fff3d6';
            ctx.strokeStyle = '#4c2b1a';
            ctx.lineWidth = 2.2 * scale;
            ctx.beginPath();
            ctx.rect(mx - capR * 0.38, my - stemH, capR * 0.76, stemH);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = colors[(m + 1) % colors.length];
            ctx.beginPath();
            ctx.arc(mx, my - stemH, capR, Math.PI, 0);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = '#fff9e6';
            ctx.beginPath();
            ctx.arc(mx - capR * 0.32, my - stemH - capR * 0.42, capR * 0.18, 0, Math.PI * 2);
            ctx.arc(mx + capR * 0.28, my - stemH - capR * 0.32, capR * 0.15, 0, Math.PI * 2);
            ctx.fill();
          }
          for (let sp = 0; sp < 7; sp++) {
            const sa = seed + sp * 1.1 + u * 2.2;
            const sx = p.x + Math.cos(sa) * rx * (0.35 + u * 0.55);
            const sy = p.y - (10 + u * 48 + (sp % 3) * 8) * scale;
            ctx.fillStyle = colors[sp % colors.length];
            ctx.strokeStyle = '#4c2b1a';
            ctx.lineWidth = 1.6 * scale;
            ctx.beginPath();
            ctx.arc(sx, sy, (4.2 + (sp % 2) * 2) * scale, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          }
        } else if (fx.style === 'crystal') {
          // Crystal Wyrm: 5 jagged erupting amethyst & cyan crystal spires + diamond glints
          const rise = Math.min(1, u * 3.5);
          const spires = [
            { dx: -18, h: 28, w: 7, col: '#9d6bff' },
            { dx: -8, h: 42, w: 9, col: '#c78cff' },
            { dx: 2, h: 48, w: 10, col: '#78f0ff' },
            { dx: 12, h: 36, w: 8, col: '#c78cff' },
            { dx: 20, h: 24, w: 6, col: '#9d6bff' },
          ];
          spires.forEach((sp, idx) => {
            const sx = p.x + sp.dx * scale;
            const sh = sp.h * scale * rise;
            const sw = sp.w * scale;
            ctx.fillStyle = sp.col;
            ctx.strokeStyle = '#4c2b1a';
            ctx.lineWidth = 2.2 * scale;
            ctx.beginPath();
            ctx.moveTo(sx - sw, p.y);
            ctx.lineTo(sx - sw * 0.65, p.y - sh * 0.72);
            ctx.lineTo(sx, p.y - sh);
            ctx.lineTo(sx + sw * 0.65, p.y - sh * 0.72);
            ctx.lineTo(sx + sw, p.y);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            if (idx === 2) {
              ctx.fillStyle = '#ffffff';
              ctx.beginPath();
              ctx.moveTo(sx, p.y - sh * 0.92);
              ctx.lineTo(sx - sw * 0.35, p.y - sh * 0.45);
              ctx.lineTo(sx + sw * 0.15, p.y - sh * 0.45);
              ctx.closePath();
              ctx.fill();
            }
          });
        } else if (fx.style === 'meteor') {
          // Dragon Lord: glowing molten lava fissures + jagged fire ring + rising embers
          ctx.strokeStyle = '#4c2b1a';
          ctx.lineWidth = 4.2 * scale;
          ctx.beginPath();
          ctx.ellipse(p.x, p.y, rx * (0.65 + u * 0.45), ry * (0.65 + u * 0.45), 0, 0, Math.PI * 2);
          ctx.stroke();

          ctx.strokeStyle = '#ff6a1a';
          ctx.lineWidth = 3.2 * scale;
          for (let f = 0; f < 6; f++) {
            const fa = seed + (f * Math.PI * 2) / 6;
            const midR = rx * 0.48;
            const endR = rx * (0.85 + u * 0.25);
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(p.x + Math.cos(fa + 0.18) * midR, p.y + Math.sin(fa + 0.18) * midR * 0.62);
            ctx.lineTo(p.x + Math.cos(fa) * endR, p.y + Math.sin(fa) * endR * 0.62);
            ctx.stroke();
          }
          for (let e = 0; e < 8; e++) {
            const ea = seed + e * 0.9;
            const ex = p.x + Math.cos(ea) * rx * (0.25 + u * 0.65);
            const ey = p.y - (8 + u * 54 + (e % 3) * 9) * scale;
            ctx.fillStyle = e % 2 === 0 ? '#ffe85c' : '#ff6a1a';
            ctx.strokeStyle = '#4c2b1a';
            ctx.lineWidth = 1.5 * scale;
            ctx.beginPath();
            ctx.arc(ex, ey, (3.8 + (e % 2) * 1.8) * scale, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          }
        } else if (fx.style === 'phase_up') {
          // Dramatic Boss Phase-Up Roar: twin expanding energy shockwaves + radial star beams!
          const r1 = rx * (0.45 + u * 1.35);
          const r2 = rx * (0.25 + u * 0.95);
          ctx.strokeStyle = '#4c2b1a';
          ctx.lineWidth = 5.0 * scale;
          ctx.beginPath();
          ctx.ellipse(p.x, p.y, r1, r1 * 0.56, 0, 0, Math.PI * 2);
          ctx.stroke();

          ctx.strokeStyle = fx.color || '#ffae38';
          ctx.lineWidth = 3.2 * scale;
          ctx.beginPath();
          ctx.ellipse(p.x, p.y, r1, r1 * 0.56, 0, 0, Math.PI * 2);
          ctx.stroke();

          ctx.strokeStyle = '#fff5b8';
          ctx.lineWidth = 2.4 * scale;
          ctx.beginPath();
          ctx.ellipse(p.x, p.y, r2, r2 * 0.56, 0, 0, Math.PI * 2);
          ctx.stroke();

          for (let ray = 0; ray < 8; ray++) {
            const ra = (ray * Math.PI * 2) / 8 + u * 0.9;
            ctx.strokeStyle = ray % 2 === 0 ? '#ffe85c' : (fx.color || '#ff7aa8');
            ctx.lineWidth = 2.6 * scale;
            ctx.beginPath();
            ctx.moveTo(p.x + Math.cos(ra) * r2 * 0.55, p.y - 18 * scale + Math.sin(ra) * r2 * 0.35);
            ctx.lineTo(p.x + Math.cos(ra) * r1 * 0.95, p.y - 18 * scale + Math.sin(ra) * r1 * 0.52);
            ctx.stroke();
          }
        }
        ctx.restore();
      });
    }

    function drawBossKoGhosts(ctx, state, scale, drawAnimatedSprite) {
      if (!state || !Array.isArray(state.koGhosts) || state.koGhosts.length === 0) return;
      state.koGhosts.forEach((g) => {
        const isBossGhost = g.isBoss !== false;
        const u = Math.max(0, Math.min(1, 1 - g.life / Math.max(0.05, g.maxLife)));
        const fKind = g.finisherClassId || null;
        const pushDir = g.heroFacing || 1;
        const ghostCharScale = World && World.getCharacterScaleMultiplier ? World.getCharacterScaleMultiplier(isBossGhost) : 1;
        const ghostDepth = World && World.getDepthScale ? World.getDepthScale(g.y) : 1;

        let gx = g.x;
        let gy = g.y;
        let hopZ = isBossGhost ? 0 : Math.sin(u * Math.PI) * 0.052;
        let spin = u * Math.PI * (isBossGhost ? 4 : 3.2) * (g.facing || 1);
        let sx = Math.max(0.2, 1 - u * 0.55);
        let sy = sx;
        let alpha = Math.max(0, 1 - u);
        let flash = u < 0.25 ? 0.2 : 0;
        let drawCocoon = false;
        let drawSmoke = false;
        let drawSurprise = false;

        if (fKind === 'knight') {
          // Star Cross-Slash: holds briefly for X-cut, then tumbles backwards head-over-heels!
          if (u < 0.22) {
            spin = 0; hopZ = 0; sx = 1; sy = 1; alpha = 1; flash = u > 0.16 ? 0.24 : 0;
          } else {
            const tu = (u - 0.22) / 0.78;
            const ease = 1 - Math.pow(1 - tu, 2.2);
            gx = g.x + pushDir * 0.088 * ease;
            hopZ = Math.sin(Math.min(1, tu * 1.25) * Math.PI) * 0.055;
            spin = pushDir * tu * Math.PI * 3.8;
            sx = Math.max(0.45, 1 - tu * 0.45);
            sy = sx;
            alpha = tu > 0.75 ? Math.max(0, 1 - (tu - 0.75) / 0.25) : 1;
            flash = tu < 0.20 ? 0.24 : 0;
          }
        } else if (fKind === 'jade_brawler') {
          // Emerald Sky-Drop: squishes flat & sinks slightly into the crater for a funny half-second before popping!
          if (u < 0.18) {
            spin = 0; hopZ = 0; sx = 1; sy = 1; alpha = 1; flash = 0;
          } else if (u < 0.80) {
            const su = (u - 0.18) / 0.62;
            const jiggle = Math.sin(su * Math.PI * 6) * Math.max(0, 1 - su * 1.6) * 0.14;
            gy = g.y + 0.011;
            hopZ = 0;
            spin = 0;
            sx = 1.56 + jiggle;
            sy = Math.max(0.28, 0.34 - jiggle * 0.45);
            alpha = 1;
            flash = su < 0.18 ? 0.22 : 0;
          } else {
            const popU = (u - 0.80) / 0.20;
            gy = g.y + 0.011;
            hopZ = popU * 0.032;
            spin = 0;
            sx = 1.45 * (1 - popU * 0.75);
            sy = 0.40 * (1 + popU * 0.8);
            alpha = Math.max(0, 1 - popU);
            flash = 0.18;
          }
        } else if (fKind === 'sunstone_artificer') {
          // Solar Cannon: slides backwards across the dirt with comical puffs of smoke!
          if (u < 0.18) {
            spin = 0; hopZ = 0; sx = 1; sy = 1; alpha = 1; flash = 0;
          } else {
            const su = (u - 0.18) / 0.82;
            const ease = 1 - Math.pow(1 - su, 2.4);
            gx = g.x + pushDir * 0.088 * ease;
            hopZ = 0;
            spin = pushDir * (0.24 * Math.min(1, su * 3) + Math.sin(su * 24) * 0.05);
            sx = 0.92;
            sy = 1.06;
            alpha = su > 0.76 ? Math.max(0, 1 - (su - 0.76) / 0.24) : 1;
            flash = su < 0.22 ? 0.24 : 0;
            drawSmoke = true;
          }
        } else if (fKind === 'silk_ranger') {
          // Ribbon Spiral: wrapped tightly into a spinning silk cocoon, twirls like a dizzy top, then pops open!
          if (u < 0.20) {
            spin = 0; hopZ = 0; sx = 1; sy = 1; alpha = 1; flash = 0;
          } else if (u < 0.74) {
            const tu = (u - 0.20) / 0.54;
            const topSpin = Math.cos(tu * Math.PI * 10);
            sx = Math.max(0.32, Math.abs(topSpin)) * 0.94;
            sy = 1.04 + Math.sin(tu * Math.PI * 8) * 0.05;
            spin = Math.sin(tu * Math.PI * 6) * 0.22;
            hopZ = 0.012 + Math.abs(Math.sin(tu * Math.PI * 4)) * 0.014;
            alpha = 1;
            flash = 0;
            drawCocoon = true;
          } else {
            const popU = (u - 0.74) / 0.26;
            hopZ = 0.02 + popU * 0.03;
            sx = 1.2 * (1 - popU);
            sy = 1.2 * (1 - popU);
            spin = pushDir * popU * Math.PI * 2;
            alpha = Math.max(0, 1 - popU);
            flash = popU < 0.45 ? 0.25 : 0;
          }
        } else if (fKind === 'astral_mystic') {
          // Constellation Nova: floats upward in surprise above the glowing sigil, then bursts in starlight!
          const floatEase = Math.sin(Math.min(1, u / 0.76) * Math.PI * 0.5);
          hopZ = 0.010 + floatEase * 0.068;
          spin = Math.sin(u * Math.PI * 7) * 0.18;
          sx = u > 0.76 ? Math.max(0.15, 1 - (u - 0.76) / 0.24) : 1.0;
          sy = sx;
          alpha = u > 0.78 ? Math.max(0, 1 - (u - 0.78) / 0.22) : 1;
          flash = (u >= 0.44 && u <= 0.62) ? 0.25 : 0;
          drawSurprise = u >= 0.10 && u <= 0.74;
        }

        const info = drawAnimatedSprite(ctx, g.sprite, gx, gy, g.size * ghostCharScale * ghostDepth, {
          facing: g.facing,
          zHeight: hopZ,
          rotation: spin,
          scaleX: sx,
          scaleY: sy,
          alpha,
          hitFlash: flash,
        });
        const p = info ? info.pos : World.worldToScreen(gx, gy);
        const zPx = info ? info.zPx : hopZ * World.camera.mapH;
        const mSize = info ? info.size : g.size * scale;

        ctx.save();
        // Silk Ranger: bright pink-white-cyan cocoon bands wrapped tightly around the twirling monster!
        if (drawCocoon) {
          const cy = p.y - zPx - mSize * 0.46;
          const rx = mSize * 0.36;
          const ry = mSize * 0.42;
          ctx.fillStyle = 'rgba(255, 224, 245, 0.42)';
          ctx.strokeStyle = '#4c2b1a';
          ctx.lineWidth = 3.2 * scale;
          ctx.beginPath();
          ctx.ellipse(p.x, cy, rx, ry, spin * 0.4, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          for (let b = -2; b <= 2; b++) {
            const by = cy + b * (ry * 0.34);
            const bw = rx * Math.max(0.52, Math.cos(b * 0.46));
            ctx.strokeStyle = '#4c2b1a';
            ctx.lineWidth = 4.2 * scale;
            ctx.beginPath();
            ctx.moveTo(p.x - bw, by - 3 * scale);
            ctx.quadraticCurveTo(p.x, by + 6 * scale, p.x + bw, by - 3 * scale);
            ctx.stroke();
            ctx.strokeStyle = b % 2 === 0 ? '#ff6fb7' : b === 1 ? '#5ee8ff' : '#ffffff';
            ctx.lineWidth = 2.4 * scale;
            ctx.stroke();
          }
        }

        // Sunstone Artificer: comical cartoon smoke puffs curling up from the sliding monster!
        if (drawSmoke) {
          const su = Math.max(0, (u - 0.18) / 0.82);
          for (let k = 0; k < 5; k++) {
            const kt = Math.max(0, su - k * 0.09);
            if (kt <= 0) continue;
            const px = p.x - pushDir * (10 + k * 9 + kt * 16) * scale;
            const py = p.y - mSize * 0.35 - (kt * 44 + (k % 2) * 8) * scale;
            const pr = (7.5 + kt * 7) * scale;
            ctx.globalAlpha = Math.max(0, (1 - kt * 1.1) * 0.88);
            ctx.fillStyle = k % 2 === 0 ? '#f0ebe4' : '#ded6cc';
            ctx.strokeStyle = '#4c2b1a';
            ctx.lineWidth = 2.0 * scale;
            ctx.beginPath();
            ctx.arc(px, py, pr, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          }
        }

        // Astral Mystic: surprised comic exclamation mark beside the levitating monster!
        if (drawSurprise) {
          ctx.globalAlpha = 1;
          ctx.font = `900 ${Math.round(18 * scale)}px "Fredoka", sans-serif`;
          ctx.textAlign = 'center';
          ctx.lineWidth = 3.2 * scale;
          ctx.strokeStyle = '#4c2b1a';
          ctx.strokeText('❗', p.x + mSize * 0.38, p.y - zPx - mSize * 0.80);
          ctx.fillStyle = '#ffe55c';
          ctx.fillText('❗', p.x + mSize * 0.38, p.y - zPx - mSize * 0.80);
        }

        ctx.globalAlpha = Math.max(0, 1 - u * 0.85);
        // Dizzy stars orbiting the KO'd monster/boss
        if (u >= 0.18) {
          ctx.font = `${Math.round((isBossGhost ? 22 : 16) * scale)}px sans-serif`;
          ctx.textAlign = 'center';
          const dizzyY = fKind === 'jade_brawler'
            ? p.y - 24 * scale
            : p.y - zPx - (isBossGhost ? 54 : 40) * scale;
          ctx.fillText('💫', p.x + Math.cos(u * 14) * (isBossGhost ? 28 : 20) * scale, dizzyY);
        }

        // Crown popping & arcing off for Bosses!
        if (isBossGhost) {
          const cx = p.x + g.crownVx * u * World.camera.mapW;
          const cy = p.y - 84 * scale + (g.crownVy * u + 0.32 * u * u) * World.camera.mapH;
          ctx.translate(cx, cy);
          ctx.rotate(u * Math.PI * 3.2);
          ctx.font = `${Math.round(32 * scale)}px sans-serif`;
          ctx.fillText('👑', 0, 0);
        }
        ctx.restore();
      });
    }

    return {
      BOSS_MAX_PHASES_BY_BIOME,
      BOSS_MAX_PHASES_BY_ID,
      BOSS_POSE_SPRITES,
      BOSS_MINION_BY_BIOME,
      BIOME_HIT_PARTICLE_COLORS,
      getBossMaxPhases,
      getBossPoseSprites,
      preloadBossPoses,
      setBossPose,
      getMonsterDrawSpriteKey,
      isHeroProtectedFromHazards,
      canTriggerPeriodicBossSkill,
      launchBossSignatureAttack,
      pickBossFightBackKind,
      startBossCounterTurn,
      summonBossMinions,
      applyCoopBossSync,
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
    };
  };
})();
