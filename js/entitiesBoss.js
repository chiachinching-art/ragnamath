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
    mushroom_forest: 4,
    crystal_cave: 4,
    dragon_castle: 5,
  };

  const BOSS_MAX_PHASES_BY_ID = {
    elder_tortoise: 3,
    polar_bear: 3,
    boss_mushroom_king: 4,
    boss_crystal_wyrm: 4,
    boss_dragon_lord: 5,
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
    if (!Assets || !Assets.loadKeys || !monster || !monster.isBoss) return;
    const poses = getBossPoseSprites(monster);
    const missing = [];
    if (poses.atk && !Assets.get(poses.atk)) missing.push(poses.atk);
    if (poses.skill && !Assets.get(poses.skill)) missing.push(poses.skill);
    if (missing.length > 0) Assets.loadKeys(missing);
  }

  function setBossPose(monster, pose, duration) {
    if (!monster || !monster.isBoss) return;
    const dur = Math.max(0.2, Number(duration) || 0.4);
    monster.poseState = pose === 'skill' ? 'skill' : pose === 'atk' ? 'atk' : 'idle';
    monster.poseTimer = pose === 'idle' ? 0 : Math.max(monster.poseTimer || 0, dur);
    preloadBossPoses(monster);
  }

  function getMonsterDrawSpriteKey(monster) {
    if (!monster) return 'monster_acorn';
    if (!monster.isBoss) return monster.sprite;
    const Assets = typeof window !== 'undefined' ? window.StarlightAssets : null;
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
      const delay = 1.6;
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

      boss.counterTurnTimer = 2.8;
      boss.pantTimer = 0;
      boss.stunTimer = 0;
      boss.chargeState = 'idle';
      boss.engageCooldown = Math.max(boss.engageCooldown || 0, 2.8);
      setBossPose(boss, 'skill', 1.95);

      const hazards = launchBossSignatureAttack(state, boss, opts);
      const firstLbl = (hazards[0] && hazards[0].label) || 'Signature Skill';
      boss.taunt = { text: `⚡ ${firstLbl}! Step clear!`, timer: 2.3 };
      deps.addPopup(state, boss.x, boss.y - 0.1, `⚠️ DODGE ${firstLbl.toUpperCase()}!`, '#ffe066', 1.28);
      if (Audio && Audio.bossWarning) Audio.bossWarning();
      return hazards;
    }

    function summonBossMinions(state, boss, createMonsterFn) {
      if (!state || !boss || !boss.alive || !boss.isBoss) return [];
      const helperType = BOSS_MINION_BY_BIOME[state.biomeId];
      if (!helperType || boss.minionsSummoned) return [];

      boss.minionsSummoned = true;
      boss.minionShieldActive = true;
      setBossPose(boss, 'atk', 0.55);
      boss.taunt = { text: '🛡️ Minion Guard! Clear my 2 helpers!', timer: 4.2 };
      if (Audio && Audio.bossWarning) Audio.bossWarning();
      if (World && World.triggerShake) World.triggerShake(7, 0.3);

      const summoned = [];
      const offsets = [
        { dx: -0.072, dy: 0.028 },
        { dx: 0.072, dy: -0.024 },
      ];
      offsets.forEach((off) => {
        const pt = clampHazardPos(boss.x + off.dx, boss.y + off.dy, boss.x, boss.y);
        const minion = createMonsterFn(helperType, pt.x, pt.y, false);
        minion.isSummonedMinion = true;
        minion.summonedByBossId = boss.id;
        minion.engageCooldown = 0.8;
        minion.atkCooldown = 1.6;
        state.monsters.push(minion);
        summoned.push(minion);
        deps.spawnSparkles(state, pt.x, pt.y, '#d98eff', 16, 0.1);
      });

      deps.addPopup(state, boss.x, boss.y - 0.11, '🛡️ MINION GUARD! Clear 2 Helpers!', '#e8a8ff', 1.32);
      state.pendingToast = `🛡️ ${boss.name} summoned 2 helpers! Clear them first to lower Minion Guard!`;
      return summoned;
    }

    function spawnBossKoGhost(state, boss) {
      if (!state || !boss) return null;
      if (!Array.isArray(state.koGhosts)) state.koGhosts = [];
      const ghost = {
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

        if ((boss.counterTurnTimer || 0) > 0) {
          boss.counterTurnTimer = Math.max(0, boss.counterTurnTimer - simDt);
          if (boss.counterTurnTimer <= 0) {
            boss.periodicSkillTimer = 5.5;
            // Maps 3–5: at start of Round 2 (right after Round 1's counter-turn), summon 2 helpers!
            if (boss.bossPhase === 2 && !boss.minionsSummoned && BOSS_MINION_BY_BIOME[state.biomeId] && hooks && hooks.createMonster) {
              summonBossMinions(state, boss, hooks.createMonster);
            }
          }
        } else if (canTriggerPeriodicBossSkill(state, boss)) {
          boss.periodicSkillTimer = (boss.periodicSkillTimer != null ? boss.periodicSkillTimer : 5.5) - simDt;
          if (boss.periodicSkillTimer <= 0) {
            boss.periodicSkillTimer = 5.5;
            startBossCounterTurn(state, boss, { fromRoundBreak: false });
          }
        }
      }

      // 3. Telegraphed Boss Hazards countdown & detonation
      if (!Array.isArray(state.hazards) || state.hazards.length === 0) return;
      const newlyDetonatedWaves = new Set();

      for (let i = state.hazards.length - 1; i >= 0; i--) {
        const hz = state.hazards[i];
        if (!hz.detonated) {
          hz.delay -= simDt;
          if (hz.delay <= 0) {
            hz.detonated = true;
            hz.flashTimer = 0.35;
            newlyDetonatedWaves.add(hz.waveId);
            deps.addBurst(state, hz.x, hz.y, hz.style === 'meteor' ? 'bash' : 'bounce', hz.radius * 1.15);
            deps.spawnSparkles(state, hz.x, hz.y, hz.color || '#ffae38', 18, 0.12);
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
        const wave = state.hazards.filter((hz) => hz.waveId === wid && !hz.waveResolved);
        if (wave.length === 0) return;
        wave.forEach((hz) => { hz.waveResolved = true; });
        resolveHazardWave(state, wave, boss, hooks.hitHero);
      });
    }

    function drawBossHazards(ctx, state, scale) {
      if (!state || !Array.isArray(state.hazards) || state.hazards.length === 0) return;
      state.hazards.forEach((hz) => {
        const p = World.worldToScreen(hz.x, hz.y);
        const rx = hz.radius * World.camera.mapW;
        const ry = rx * 0.62;
        ctx.save();
        if (!hz.detonated) {
          const progress = Math.max(0, Math.min(1, 1 - hz.delay / Math.max(0.1, hz.maxDelay)));
          const pulse = 0.5 + 0.5 * Math.sin(state.time * 16);

          // Outer warning base
          ctx.fillStyle = `rgba(218, 38, 38, ${(0.18 + progress * 0.14).toFixed(2)})`;
          ctx.beginPath();
          ctx.ellipse(p.x, p.y, rx, ry, 0, 0, Math.PI * 2);
          ctx.fill();

          // Expanding red-and-gold fill telegraph showing exact detonation timing
          ctx.fillStyle = `rgba(255, 168, 38, ${(0.22 + progress * 0.32).toFixed(2)})`;
          ctx.beginPath();
          ctx.ellipse(p.x, p.y, rx * progress, ry * progress, 0, 0, Math.PI * 2);
          ctx.fill();

          // Crisp storybook gold + dark rim
          ctx.strokeStyle = '#4c2b1a';
          ctx.lineWidth = 4.2 * scale;
          ctx.beginPath();
          ctx.ellipse(p.x, p.y, rx, ry, 0, 0, Math.PI * 2);
          ctx.stroke();

          ctx.strokeStyle = pulse > 0.5 ? '#ffe066' : '#ff5442';
          ctx.lineWidth = 2.6 * scale;
          ctx.setLineDash([8 * scale, 5 * scale]);
          ctx.beginPath();
          ctx.ellipse(p.x, p.y, rx, ry, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);

          // Center hazard icon
          ctx.font = `${Math.max(13, Math.round(18 * scale))}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(hz.icon || '⚠️', p.x, p.y);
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

    function drawBossKoGhosts(ctx, state, scale, drawAnimatedSprite) {
      if (!state || !Array.isArray(state.koGhosts) || state.koGhosts.length === 0) return;
      state.koGhosts.forEach((g) => {
        const u = Math.max(0, Math.min(1, 1 - g.life / Math.max(0.05, g.maxLife)));
        const spin = u * Math.PI * 4 * (g.facing || 1);
        const shrink = Math.max(0.2, 1 - u * 0.55);
        const alpha = Math.max(0, 1 - u);
        const info = drawAnimatedSprite(ctx, g.sprite, g.x, g.y, g.size, {
          facing: g.facing,
          rotation: spin,
          scaleX: shrink,
          scaleY: shrink,
          alpha,
          hitFlash: u < 0.25 ? 0.2 : 0,
        });
        const p = info ? info.pos : World.worldToScreen(g.x, g.y);
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - u * 0.85);
        // Dizzy stars orbiting the boss
        ctx.font = `${Math.round(22 * scale)}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText('💫', p.x + Math.cos(u * 14) * 28 * scale, p.y - 54 * scale);

        // Crown popping & arcing off!
        const cx = p.x + g.crownVx * u * World.camera.mapW;
        const cy = p.y - 84 * scale + (g.crownVy * u + 0.32 * u * u) * World.camera.mapH;
        ctx.translate(cx, cy);
        ctx.rotate(u * Math.PI * 3.2);
        ctx.font = `${Math.round(32 * scale)}px sans-serif`;
        ctx.fillText('👑', 0, 0);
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
      startBossCounterTurn,
      summonBossMinions,
      spawnBossKoGhost,
      updateBossSystems,
      drawBossHazards,
      drawBossKoGhosts,
    };
  };
})();
