/* ============================================================================
   js/entitiesCombat.js — Combat, Skills, Crates, Loot, Pet Assist, Starfall & VFX
   Part of StarlightEntities (loaded after js/entitiesData.js)
   ============================================================================ */
(function () {
  'use strict';

  const parts = (window._StarlightEntitiesParts = window._StarlightEntitiesParts || {});

  parts.createCombat = function createCombat(deps) {
    const data = deps.data;
    const World = window.StarlightWorld;
    const Audio = window.StarlightAudio;
    const {
      awardCoins,
      awardStarCards,
      awardXp,
      syncHeroToStorage,
      setEncounterHold,
      serializeResume,
      getChargedMonster,
      findNearestUnchargedMonster,
      setBossPose,
      startBossCounterTurn,
      spawnBossKoGhost,
      getBiomeHitColor,
      hitHero,
      pickBossFightBackKind,
      summonBossMinions,
    } = deps;

    const {
      nextId,
      HERO_ATTACK_POSE_DURATION,
      FINISHER_STYLES,
      SIGNATURE_FINISHERS,
      BOSS_TAUNTS,
      dist,
      ensureSessionStats,
      ensureStageStats,
      recordSessionAnswer,
      getMonsterStrengthTier,
      getMonsterHitCap,
      buildHitMilestones,
      getActiveHeroClass,
      getClassSkill,
      getSkillById,
      isSkillUnlocked,
      getGearStats,
      getEquippedCardPerk,
      getActivePetFriendship,
      getActiveHeroAttackSpriteKey,
      getHeroVfxOrigin,
      getEquippedWeaponTint,
    } = data;

    const MONSTER_ATK_TIMING = {
      windupSec: 0.38,
      clashWindupSec: 0.95,
      clashDelaySec: 0.14,
      strikeSec: 0.16,
      recoverSec: 0.34,
      totalSec: 0.88,
      hitCooldownSec: 2.4,
    };

    const MONSTER_VFX_MAP = {
      acorn: { kind: 'bonk_arc', color: '#c98a4b', accent: '#ffe699', icon: '🪵', label: 'Twig Bonk' },
      turnip: { kind: 'vine_stomp', color: '#7ed96c', accent: '#f0c4ff', icon: '🌿', label: 'Vine Stomp' },
      bramble_boar: { kind: 'horn_ram', color: '#7ed96c', accent: '#ffe159', icon: '🌿', label: 'Bramble Charge' },
      tortoise: { kind: 'horn_ram', color: '#f5b841', accent: '#fff2b0', icon: '🪨', label: 'Amber Ram' },
      elder_tortoise: { kind: 'horn_ram', color: '#f5b841', accent: '#fff2b0', icon: '🪨', label: 'Crystal Shock' },
      penguin: { kind: 'icicle_swipe', color: '#76e8ff', accent: '#ffffff', icon: '❄️', label: 'Icicle Swipe' },
      seal: { kind: 'snowball_puff', color: '#c8f4ff', accent: '#7cd8ff', icon: '⛄', label: 'Snowball Toss' },
      yeti_cub: { kind: 'paw_slam', color: '#76e8ff', accent: '#e6fbff', icon: '❄️', label: 'Snow Paw Swipe' },
      fox: { kind: 'claw_dash', color: '#64d8ff', accent: '#e8fcff', icon: '🐾', label: 'Frost Claw' },
      polar_bear: { kind: 'paw_slam', color: '#76e8ff', accent: '#e6fbff', icon: '❄️', label: 'Glacier Slam' },
      firefly: { kind: 'lantern_zap', color: '#ffe159', accent: '#fff7b8', icon: '✨', label: 'Lantern Zap' },
      frog: { kind: 'belly_ring', color: '#8be878', accent: '#ffe07a', icon: '🐸', label: 'Belly Bounce' },
      moss_beetle: { kind: 'spore_ring', color: '#5ce6b8', accent: '#ffe87a', icon: '🍄', label: 'Moss Horn Rush' },
      snail: { kind: 'spore_ring', color: '#c782ff', accent: '#f2d8ff', icon: '🍄', label: 'Spore Puff' },
      boss_mushroom_king: { kind: 'cap_slam', color: '#d482ff', accent: '#ffe87a', icon: '🍄', label: 'Royal Cap Slam' },
      cave_bat: { kind: 'sonic_arc', color: '#c78cff', accent: '#8ef4ff', icon: '🦇', label: 'Sonic Echo' },
      crystal_mole: { kind: 'iron_scratch', color: '#ffd066', accent: '#b8d8ff', icon: '⛏️', label: 'Iron Scratch' },
      quartz_crab: { kind: 'iron_scratch', color: '#c78cff', accent: '#72f0ff', icon: '💎', label: 'Quartz Snap' },
      crystal_golem: { kind: 'amethyst_crack', color: '#b86cff', accent: '#72f0ff', icon: '💎', label: 'Amethyst Slam' },
      boss_crystal_wyrm: { kind: 'amethyst_crack', color: '#b86cff', accent: '#72f0ff', icon: '💎', label: 'Prism Slam' },
      knight_slime: { kind: 'shield_bash', color: '#66b8ff', accent: '#e8f4ff', icon: '🛡️', label: 'Shield Bash' },
      baby_wyvern: { kind: 'flame_puff', color: '#ff9c38', accent: '#ffe866', icon: '🔥', label: 'Flame Puff' },
      ember_hound: { kind: 'flame_puff', color: '#ff8c38', accent: '#ffe866', icon: '🔥', label: 'Ember Pounce' },
      stone_guardian: { kind: 'warhammer_wave', color: '#ffae42', accent: '#9aa7bd', icon: '🔨', label: 'Rune Hammer' },
      boss_dragon_lord: { kind: 'starfire_slash', color: '#ff8c38', accent: '#ffe45c', icon: '☄️', label: 'Starfire Slash' },
    };

    function clearClashPopups(state) {
      if (!state || !Array.isArray(state.popups)) return;
      for (let i = state.popups.length - 1; i >= 0; i--) {
        if (state.popups[i] && String(state.popups[i].text || '').includes('CLASH! Tap HIT!')) {
          state.popups.splice(i, 1);
        }
      }
    }

    function cancelMonsterAttack(m) {
      if (!m) return;
      m.atkState = 'idle';
      m.atkMode = 'world';
      m.atkTimer = 0;
      m.atkStrikeDur = 0;
      m.atkApplied = false;
      m.lungeX = 0;
      m.lungeY = 0;
      m.atkRot = 0;
      m.atkScaleX = 1;
      m.atkScaleY = 1;
      m.pendingClashTimer = 0;
      if (m.emote && (m.emote.text === '⚔️!' || m.emote.text === '!')) {
        m.emote = null;
      }
      if (m.isBoss && m.poseState === 'atk') {
        m.poseState = 'idle';
        m.poseTimer = 0;
      }
    }

    function spawnMonsterAttackVfx(state, m, impactX, impactY, overrideKind) {
      if (!state || !m) return null;
      if (!Array.isArray(state.monsterEffects)) state.monsterEffects = [];
      const key = m.monsterId || m.type || 'acorn';
      const spec = MONSTER_VFX_MAP[key] || MONSTER_VFX_MAP.acorn;
      const isClash = overrideKind === 'clash_parry';
      const maxLife = isClash ? 0.78 : (m.isBoss ? 0.72 : 0.65);
      const fx = {
        id: nextId(),
        kind: overrideKind || spec.kind,
        color: isClash ? '#ffe85c' : spec.color,
        accent: isClash ? '#ffffff' : spec.accent,
        icon: isClash ? '⚔️' : spec.icon,
        x: impactX != null ? impactX : m.x,
        y: impactY != null ? impactY : m.y,
        dirX: m.atkDirX != null ? m.atkDirX : (m.facing || 1),
        dirY: m.atkDirY != null ? m.atkDirY : 0,
        angle: Math.atan2(m.atkDirY || 0, m.atkDirX || m.facing || 1),
        isBoss: !!m.isBoss,
        life: maxLife,
        maxLife,
      };
      if (state.monsterEffects.length >= 16) state.monsterEffects.shift();
      state.monsterEffects.push(fx);
      return fx;
    }

    function startMonsterAttack(state, m, hero, opts) {
      if (!state || !m || !m.alive || !hero) return false;
      const mode = opts && opts.mode === 'clash' ? 'clash' : 'world';
      if (m.chargeState && m.chargeState !== 'idle') return false;
      if (m.isBoss && (m.counterTurnTimer || 0) > 0) return false;
      if (mode === 'world' && (m.stunTimer || 0) > 0) return false;
      if (mode === 'clash' && isHeroProtectedFromClash(state, m)) return false;

      const dx = hero.x - m.x;
      const dy = hero.y - m.y;
      const d = Math.hypot(dx, dy);
      const ux = d > 0.0001 ? dx / d : (m.facing || 1);
      const uy = d > 0.0001 ? dy / d : 0;

      const chillBonus = mode === 'clash' && (m.slowTimer || 0) > 0 ? 0.25 : 0;
      const windupDur = (opts && Number(opts.windupDur)) || (mode === 'clash'
        ? MONSTER_ATK_TIMING.clashWindupSec + chillBonus
        : MONSTER_ATK_TIMING.windupSec);

      m.atkDirX = ux;
      m.atkDirY = uy;
      m.facing = ux >= 0 ? 1 : -1;
      m.atkMode = mode;
      m.atkState = 'windup';
      m.atkWindupDur = windupDur;
      m.atkTimer = windupDur;
      m.atkApplied = false;
      m.atkCooldown = MONSTER_ATK_TIMING.hitCooldownSec;
      m.pendingClashTimer = 0;

      if (mode === 'clash' || !(m.taunt && m.taunt.timer > 0)) {
        m.emote = {
          text: mode === 'clash' ? '⚔️!' : '!',
          timer: Math.min(0.95, windupDur),
          color: mode === 'clash' ? '#ff9800' : '#ff5252',
        };
      }
      if (mode === 'clash') {
        addPopup(state, m.x, m.y - 0.09, '⚔️ CLASH! Tap HIT!', '#ffe066', 1.18, { banner: true });
      }
      spawnDustPuff(state, m.x, m.y, 2, 0.012);

      if (m.isBoss && setBossPose) {
        const poseDur = windupDur + MONSTER_ATK_TIMING.strikeSec + MONSTER_ATK_TIMING.recoverSec;
        setBossPose(m, 'atk', poseDur, !(opts && opts.fromCoopSync));
      }
      if (mode === 'clash' && !(opts && opts.fromCoopSync)) {
        const Coop = typeof window !== 'undefined' ? window.StarlightCoop : null;
        if (Coop && Coop.isInCoop && Coop.isInCoop() && Coop.sendMonsterWindup) {
          Coop.sendMonsterWindup({
            monsterUid: m.coopUid || String(m.id),
            monsterId: m.monsterId || m.type,
            duration: windupDur,
          });
        }
      }
      return true;
    }

    function isHeroProtectedFromClash(state, m) {
      if (!state || !state.hero) return true;
      const h = state.hero;
      if (h.bounceArc || (h.safeSpawnTimer || 0) > 0) return true;
      if (h.isThinking || (h.thinkingShieldTimer || 0) > 0) return true;
      if (state.autoRoute || (state.time || 0) < (state.goShieldUntil || 0)) return true;
      if (state.pendingCardDrops && state.pendingCardDrops.length > 0) return true;
      if (m && m.pausedProblem) return true;
      if ((state.monsters || []).some((x) => x.alive && x.pausedProblem)) return true;
      return false;
    }

    function ensureDuelSpacing(state, m, opts = {}) {
      if (!state || !state.hero || !m || !m.alive) return false;
      const h = state.hero;
      if (h.bounceArc) return false;
      const minSep = m.isBoss ? 0.078 : 0.056;
      const minDx = m.isBoss ? 0.062 : 0.044;
      const maxSep = m.isBoss ? 0.096 : 0.068;
      const idealSep = m.isBoss ? 0.084 : 0.060;
      const dx = h.x - m.x;
      const dy = h.y - m.y;
      const d = Math.hypot(dx, dy);
      const tooClose = d < minSep || Math.abs(dx) < minDx;
      const tooFar = !!(opts.pullCloser && d > maxSep);
      if (!tooClose && !tooFar) return false;

      const side = Math.abs(dx) > 0.004 ? (dx >= 0 ? 1 : -1) : (h.facing ? -h.facing : -1);
      const targetDy = Math.max(-0.020, Math.min(0.020, dy));
      const desiredSep = tooFar ? idealSep : minSep;
      const targetDx = side * Math.max(minDx, Math.sqrt(Math.max(0.0004, desiredSep * desiredSep - targetDy * targetDy)));
      const goalHx = m.x + targetDx;
      const goalHy = m.y + targetDy;
      const blend = opts.instant ? 1 : Math.min(1, (opts.dt || 0.016) * 14);
      const nextHx = h.x + (goalHx - h.x) * blend;
      const nextHy = h.y + (goalHy - h.y) * blend;

      if (World && World.resolveMovement) {
        const resH = World.resolveMovement(h.x, h.y, nextHx, nextHy, 0.009);
        h.x = resH.x;
        h.y = resH.y;
        // If hero is backed up against a wall/boundary, gently nudge the monster away too
        const afterD = Math.hypot(h.x - m.x, h.y - m.y);
        if (tooClose && (afterD < minSep * 0.92 || Math.abs(h.x - m.x) < minDx * 0.88)) {
          const remX = (h.x - targetDx) - m.x;
          const remY = (h.y - targetDy) - m.y;
          const resM = World.resolveMovement(m.x, m.y, m.x + remX * blend, m.y + remY * blend, 0.009);
          m.x = resM.x;
          m.y = resM.y;
        }
      } else {
        h.x = nextHx;
        h.y = nextHy;
      }
      h.facing = m.x >= h.x ? 1 : -1;
      m.facing = -h.facing;
      return true;
    }

    function updateMonsterAttack(state, m, simDt, hitHeroFn, bumpSafe, activeCharged) {
      if (!m || !m.atkState || m.atkState === 'idle') return false;
      const h = state.hero;
      const isClash = m.atkMode === 'clash';
      const isCounterMiss = m.atkMode === 'counter_miss';

      if (isCounterMiss) {
        if (!m.alive || (state.catchBreathTimer || 0) > 0) {
          cancelMonsterAttack(m);
          return false;
        }
      } else if (isClash) {
        if (
          !m.alive ||
          !m.charged ||
          (activeCharged && activeCharged.id !== m.id) ||
          (m.isBoss && (m.counterTurnTimer || 0) > 0) ||
          isHeroProtectedFromClash(state, m)
        ) {
          cancelMonsterAttack(m);
          clearClashPopups(state);
          return false;
        }
      } else {
        if (
          bumpSafe ||
          !m.alive ||
          m.charged ||
          !!activeCharged ||
          (m.stunTimer || 0) > 0 ||
          (m.chargeState && m.chargeState !== 'idle') ||
          (m.isBoss && (m.counterTurnTimer || 0) > 0)
        ) {
          cancelMonsterAttack(m);
          return false;
        }
      }

      m.atkTimer -= simDt;
      const dirX = m.atkDirX != null ? m.atkDirX : (m.facing || 1);
      const dirY = m.atkDirY != null ? m.atkDirY : 0;

      if (m.atkState === 'windup') {
        const dur = Math.max(0.05, m.atkWindupDur || MONSTER_ATK_TIMING.windupSec);
        const u = Math.max(0, Math.min(1, 1 - m.atkTimer / dur));
        const ease = 1 - Math.pow(1 - u, 2);
        m.lungeX = -dirX * 0.012 * ease;
        m.lungeY = -dirY * 0.009 * ease;
        m.atkScaleX = 1 + 0.18 * ease;
        m.atkScaleY = 1 - 0.16 * ease;
        m.atkRot = -0.16 * (m.facing || 1) * ease;

        if (m.atkTimer <= 0) {
          m.atkState = 'strike';
          m.atkTimer = MONSTER_ATK_TIMING.strikeSec;
          if (isClash) clearClashPopups(state);
          spawnDustPuff(state, m.x, m.y, 3, 0.014);
          spawnMonsterAttackVfx(state, m, m.x + dirX * 0.028, m.y + dirY * 0.02);
          if (Audio && Audio.swordSwing) Audio.swordSwing();
        }
        return true;
      }

      if (m.atkState === 'strike') {
        const dur = m.atkStrikeDur || MONSTER_ATK_TIMING.strikeSec;
        const u = Math.max(0, Math.min(1, 1 - m.atkTimer / dur));
        const peak = Math.sin(u * Math.PI);
        const reachAmt = isCounterMiss
          ? (m.isBoss ? 0.044 : 0.036)
          : (m.isBoss ? 0.032 : 0.025);
        m.lungeX = dirX * reachAmt * peak;
        m.lungeY = dirY * (isCounterMiss ? 0.022 : 0.018) * peak;
        m.atkScaleX = 1 - 0.08 * peak;
        m.atkScaleY = 1 + (isCounterMiss ? 0.18 : 0.14) * peak;
        m.atkRot = (isCounterMiss ? 0.28 : 0.22) * (m.facing || 1) * peak;

        if (u >= 0.45 && !m.atkApplied) {
          m.atkApplied = true;
          const dNow = h ? dist(m.x, m.y, h.x, h.y) : 99;
          const impactReach = isClash ? 0.12 : (m.isBoss ? 0.072 : 0.056);
          const blocked = isClash ? isHeroProtectedFromClash(state, m) : (bumpSafe || (h && h.bounceArc));
          if (!blocked && h && dNow <= impactReach && hitHeroFn) {
            const dmg = isClash ? Math.max(1, Math.round((m.atk || 4) * 0.5)) : (m.atk || 4);
            hitHeroFn(state, dmg, m, { fromMonsterStrike: true, bypassEncounterHold: isClash });
          } else if (!isClash && h && dNow > impactReach) {
            spawnDustPuff(state, m.x + dirX * 0.03, m.y + dirY * 0.02, 3, 0.014);
            addPopup(state, h.x, h.y - 0.065, '💨 MISS!', '#8ef5ff', 1.02);
          }
        }

        if (m.atkTimer <= 0) {
          m.atkState = 'recover';
          m.atkTimer = MONSTER_ATK_TIMING.recoverSec;
        }
        return true;
      }

      if (m.atkState === 'recover') {
        const dur = MONSTER_ATK_TIMING.recoverSec;
        const u = Math.max(0, Math.min(1, 1 - m.atkTimer / dur));
        const rem = 1 - u;
        const settle = Math.sin(u * Math.PI) * 0.06;
        m.lungeX *= rem;
        m.lungeY *= rem;
        m.atkRot *= rem;
        m.atkScaleX = 1 + settle;
        m.atkScaleY = 1 - settle;

        if (m.atkTimer <= 0) {
          cancelMonsterAttack(m);
          return false;
        }
        return true;
      }

      cancelMonsterAttack(m);
      return false;
    }

    function scheduleMonsterImpact(state, m, opts = {}) {
      if (!state || !m) return;
      if (!Array.isArray(state.pendingImpacts)) state.pendingImpacts = [];
      const delay = Math.max(0, Number(opts.delay) || 0);
      if (delay <= 0.001) {
        m.hitFlash = Math.max(m.hitFlash || 0, opts.hitFlash || 0.20);
        m.hitSquash = Math.max(m.hitSquash || 0, opts.hitSquash || 0.24);
        if (opts.hitTilt != null) m.hitTilt = opts.hitTilt;
        if (opts.recoilHop) m.recoilHop = Math.max(m.recoilHop || 0, opts.recoilHop);
        if (opts.tugDx) m.tugOffsetX = opts.tugDx;
        if (opts.shakeAmp) World.triggerShake(opts.shakeAmp, opts.shakeDur || 0.14);
        if (opts.hitStop) state.hitStopTimer = Math.max(state.hitStopTimer || 0, opts.hitStop);
        if (opts.sparkleCount) spawnSparkles(state, m.x, m.y - 0.018, opts.sparkleColor || '#fff099', opts.sparkleCount, opts.sparkleSpeed || 0.09);
        if (opts.hitPopStep && Audio && Audio.hitPop) Audio.hitPop(opts.hitPopStep);
        return;
      }
      state.pendingImpacts.push({
        monsterId: m.id,
        timer: delay,
        hitFlash: opts.hitFlash != null ? opts.hitFlash : 0.20,
        hitSquash: opts.hitSquash != null ? opts.hitSquash : 0.24,
        hitTilt: opts.hitTilt != null ? opts.hitTilt : 0,
        recoilHop: opts.recoilHop || 0,
        tugDx: opts.tugDx || 0,
        shakeAmp: opts.shakeAmp || 0,
        shakeDur: opts.shakeDur || 0.14,
        hitStop: opts.hitStop || 0,
        sparkleColor: opts.sparkleColor || '#fff099',
        sparkleCount: opts.sparkleCount || 0,
        sparkleSpeed: opts.sparkleSpeed || 0.09,
        hitPopStep: opts.hitPopStep || 0,
      });
    }

    function setHeroMeleeDash(h, classId, tx, ty, isBoss) {
      if (!h) return;
      if (classId !== 'knight' && classId !== 'jade_brawler') {
        h.attackDashDx = 0;
        h.attackDashDy = 0;
        return;
      }
      const dx = tx - h.x;
      const dy = ty - h.y;
      const d = Math.hypot(dx, dy);
      const stopDist = isBoss ? 0.044 : 0.028;
      if (d > stopDist + 0.004) {
        const move = Math.min(d - stopDist, 0.085);
        h.attackDashDx = (dx / d) * move;
        h.attackDashDy = (dy / d) * move * 0.65;
      } else {
        h.attackDashDx = 0;
        h.attackDashDy = 0;
      }
    }

    function triggerHeroAttackPose(state, duration = HERO_ATTACK_POSE_DURATION, comboStep = 1, dashTarget = null) {
      if (!state || !state.hero) return;
      const h = state.hero;
      const dur = Math.max(0.25, Number(duration) || HERO_ATTACK_POSE_DURATION);
      const step = Math.max(1, Math.min(3, Number(comboStep) || 1));
      const wasActive = (h.attackPoseTimer || 0) > 0.06;
      h.attackComboStep = step;
      h.attackChained = wasActive && step >= 2;
      h.attackPoseDuration = dur;
      h.attackPoseTimer = dur;
      h.attackLunge = Math.max(h.attackLunge || 0, dur);
      if (dashTarget && typeof dashTarget.tx === 'number') {
        setHeroMeleeDash(h, dashTarget.classId || getActiveHeroClass().id, dashTarget.tx, dashTarget.ty, !!dashTarget.isBoss);
      } else {
        h.attackDashDx = 0;
        h.attackDashDy = 0;
      }
      getActiveHeroAttackSpriteKey();
    }

    function addClassHitVfx(state, classId, hx, hy, tx, ty, angle, isBig, comboStep) {
      if (!state || !Array.isArray(state.classEffects)) return;
      const facing = tx >= hx ? 1 : -1;
      const origin = getHeroVfxOrigin(classId, state.hero || { x: hx, y: hy, facing });
      const tint = getEquippedWeaponTint(state.time);
      const step = Math.max(1, Math.min(3, Number(comboStep) || (isBig ? 3 : 1)));
      if (classId === 'knight') {
        // Center slash right in front of the monster (hero dashes right up to it!)
        // Keep radius cleanly bounded so Hit 2 blue crescent NEVER clips off-screen on mobile landscape.
        const sx = tx - facing * 0.014;
        const sy = ty - 0.014;
        const baseRad = step === 2 ? 0.041 : isBig ? 0.045 : 0.037;
        const rad = Math.min(0.047, baseRad + (getGearStats().swordPower || 0) * 0.002);
        const isRainbow = state.hero.feverTimer > 0 || (isBig && step >= 3);
        const dir = step === 2 ? -1 : 1;
        const clampedAng = step === 2
          ? Math.atan2(ty - hy, tx - hx) + (facing >= 0 ? -0.24 : 0.24)
          : Math.atan2(ty - hy, tx - hx);
        addSlash(state, sx, sy, clampedAng, rad, isRainbow, isBig && step >= 3, {
          tx,
          ty: ty - 0.02,
          swingDir: dir,
          comboStep: step,
          delay: 0.12,
        });
        if (isBig && step >= 3) {
          addSlash(state, sx, sy, clampedAng + (dir > 0 ? -0.32 : 0.32), rad * 0.90, isRainbow, true, {
            tx,
            ty: ty - 0.02,
            swingDir: -dir,
            comboStep: step,
            delay: 0.12,
          });
        }
        return;
      }
      const isMelee = classId === 'jade_brawler';
      const maxLife = isBig && step >= 3 ? 0.72 : 0.56;
      state.classEffects.push({
        kind: classId,
        sx: origin.x,
        sy: origin.y,
        tx,
        ty: ty - 0.02,
        facing,
        angle,
        comboStep: step,
        isBig: !!isBig,
        tintColor: tint.color,
        coreColor: tint.core,
        rainbow: tint.rainbow,
        delay: isMelee ? 0.09 : 0.06,
        life: maxLife,
        maxLife,
      });
      if (classId === 'jade_brawler') {
        World.triggerShake(isBig ? 7 : 4.5, isBig ? 0.22 : 0.15);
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

    function clearClearingCharge(state) {
      if (state) state.clearingCharge = null;
    }

    function canAutoChargeMonster(state, monster) {
      if (!state || !monster || !monster.alive || monster.charged || monster.finishingFromBlock) return false;
      if (monster.isSummonedMinion) return true;
      if (monster.isBoss) return false;
      const cc = state.clearingCharge;
      const curStage = state.mission ? state.mission.stageIndex : 0;
      if (!cc || !cc.active || cc.stageIndex !== curStage) return false;
      if (monster.isMiniBoss && (monster.monsterRound || 1) >= 2) return false;
      const Coop = typeof window !== 'undefined' ? window.StarlightCoop : null;
      const inCoop = !!(Coop && Coop.isInCoop && Coop.isInCoop());
      if (inCoop && (monster.sealsTotal || 1) > 1) return false;
      return true;
    }

    function isClearingStarPowerActive(state) {
      if (!state || !state.clearingCharge || !state.clearingCharge.active) return false;
      const curStage = state.mission ? state.mission.stageIndex : 0;
      if (state.clearingCharge.stageIndex !== curStage) return false;
      return (state.monsters || []).some((m) => {
        if (!m || !m.alive) return false;
        if (m.charged) return !m.isBoss && !(m.isMiniBoss && (m.monsterRound || 1) >= 2);
        return canAutoChargeMonster(state, m);
      });
    }

    function getClearingStarPowerRemaining(state) {
      if (!isClearingStarPowerActive(state)) return 0;
      let count = 0;
      (state.monsters || []).forEach((m) => {
        if (!m || !m.alive || m.isBoss) return;
        if (m.isMiniBoss && (m.monsterRound || 1) >= 2) return;
        if (m.charged || canAutoChargeMonster(state, m)) count += 1;
      });
      return count;
    }

    function autoChargeFromClearingPower(state, monster) {
      if (!canAutoChargeMonster(state, monster)) return null;
      if (monster.isSummonedMinion) {
        return chargeMonsterEncounter(
          state,
          monster,
          { a: 1, b: 1, op: '×', answer: 2, prompt: 'Minion Guard' },
          { fromSummonedMinion: true, coinBonus: 0, speedCrit: false }
        );
      }
      const prob = (state.clearingCharge && state.clearingCharge.problem) || { a: 1, b: 1, op: '×', answer: 1, prompt: '' };
      return chargeMonsterEncounter(state, monster, prob, { fromClearingPower: true, coinBonus: 0, speedCrit: false });
    }

    function buildMathHitCallouts(problem, totalTaps) {
      const taps = Math.max(1, Math.round(Number(totalTaps) || 1));
      const ans = Number(problem && problem.answer);
      const safeAns = Number.isFinite(ans) ? ans : 0;
      if (safeAns === 0 || taps === 1) {
        return [`${safeAns}! ✨`];
      }
      const op = (problem && problem.op) || '×';
      const a = Number(problem && problem.a);
      const b = Number(problem && problem.b);
      if (op === '×' && Number.isFinite(a) && Number.isFinite(b) && a > 0 && b > 0 && a * b === safeAns) {
        let unit = a;
        let count = b;
        if (count < taps && a >= taps) {
          unit = b;
          count = a;
        }
        if (count >= taps) {
          const out = [];
          let prevStep = 0;
          for (let i = 0; i < taps; i++) {
            const isLast = i === taps - 1;
            let k = isLast ? count : Math.round((count * (i + 1)) / taps);
            k = Math.max(prevStep + 1, Math.min(count - (taps - 1 - i), k));
            prevStep = k;
            const val = unit * k;
            out.push(isLast ? `${safeAns}! ✨` : `${val}!`);
          }
          return out;
        }
      }
      const out = [];
      for (let i = 0; i < taps; i++) {
        const isLast = i === taps - 1;
        const val = isLast ? safeAns : Math.max(1, Math.round((safeAns * (i + 1)) / taps));
        out.push(isLast ? `${safeAns}! ✨` : `${val}!`);
      }
      return out;
    }

    function chargeMonsterEncounter(state, monster, problem, opts = {}) {
      if (!monster || !monster.alive || !problem) return null;
      const h = state.hero;
      const fromClearingPower = !!(opts && opts.fromClearingPower);
      const fromSummonedMinion = !!(opts && opts.fromSummonedMinion);
      const isSpelling = !fromSummonedMinion && problem.subject === 'spelling';
      const isAddSub = !isSpelling && !fromSummonedMinion && (problem.op === '+' || problem.op === '−' || (state.mission && (state.mission.questMode === 'add' || state.mission.questMode === 'sub')));
      const isDivide = !isSpelling && !isAddSub && !fromSummonedMinion && (problem.op === '÷' || (state.mission && state.mission.questMode === 'divide'));
      let step = isSpelling || isDivide || isAddSub || fromSummonedMinion ? 1 : Math.max(1, state.mission ? state.mission.multiplier : 1);
      if (!isSpelling && !isDivide && !isAddSub && !fromSummonedMinion && problem.answer % step !== 0 && Number(problem.a) > 0 && problem.answer % Number(problem.a) === 0) {
        step = Number(problem.a);
      }
      const CoopCharge = typeof window !== 'undefined' ? window.StarlightCoop : null;
      const inCoopCharge = !!(CoopCharge && CoopCharge.isInCoop && CoopCharge.isInCoop());
      const monsterMaxRounds = monster.isBoss
        ? (monster.bossMaxPhases || 3)
        : fromSummonedMinion
        ? 1
        : (monster.isMiniBoss && !(inCoopCharge && (monster.sealsTotal || 1) > 1) ? 2 : 1);
      monster.monsterMaxRounds = monsterMaxRounds;
      monster.monsterRound = Math.max(1, Math.min(monsterMaxRounds, monster.monsterRound || 1));
      monster.sliverFinish = false;
      monster.tumbleTimer = 0;
      const wrongCount = Math.max(0, Number(opts && opts.wrongAttempts) || 0);
      monster.xpMultiplier = data && data.getWrongAnswerXpMultiplier
        ? data.getWrongAnswerXpMultiplier(wrongCount)
        : 1;

      const mobTier = mTierFromMonster(monster);
      const isZeroAnswer = !isSpelling && !fromSummonedMinion && Number(problem && problem.answer) === 0;
      const baseTaps = fromSummonedMinion
        ? 2
        : isZeroAnswer
        ? 1
        : (monster.isBoss || mobTier >= 3 || monster.isMiniBoss || monster.isGoldenWanted)
        ? 5
        : mobTier === 2
        ? 4
        : 3;
      const isRegularAutoPack =
        fromClearingPower &&
        !fromSummonedMinion &&
        !isZeroAnswer &&
        !monster.isBoss &&
        !monster.isMiniBoss &&
        !monster.isGoldenWanted;
      const totalTaps = isRegularAutoPack ? Math.min(3, baseTaps) : baseTaps;
      let milestones;
      let spellingCallouts = null;
      if (fromSummonedMinion) {
        spellingCallouts = ['⚡ HIT 1!', '⭐ GUARD DOWN!'];
        milestones = [1, 2];
      } else if (isSpelling) {
        const word = String(problem.word || problem.answer || 'STAR').toUpperCase();
        const Sp = typeof window !== 'undefined' ? window.StarlightSpelling : null;
        if (Sp && typeof Sp.buildSpellingHitCallouts === 'function') {
          spellingCallouts = Sp.buildSpellingHitCallouts(word, problem.syllables || [word], totalTaps);
        } else {
          spellingCallouts = Array.from({ length: totalTaps }, (_, idx) => {
            if (idx === totalTaps - 1) return `${word}! ✨`;
            const cut = Math.max(1, Math.min(word.length, Math.ceil((word.length * (idx + 1)) / totalTaps)));
            return `${word.slice(0, cut)}...`;
          });
        }
        milestones = Array.from({ length: totalTaps }, (_, idx) => idx + 1);
      } else {
        spellingCallouts = buildMathHitCallouts(problem, totalTaps);
        milestones = spellingCallouts.map((c, idx) => {
          const parsed = parseInt(String(c), 10);
          return Number.isFinite(parsed)
            ? parsed
            : idx === totalTaps - 1
            ? problem.answer
            : Math.max(1, Math.round((problem.answer * (idx + 1)) / totalTaps));
        });
      }

      // Clear any prior charge and any stale world attack / clash / timing bar states
      state.counterTiming = null;
      state.round2DuelMobId = null;
      state.monsters.forEach((other) => {
        if (other.id !== monster.id) other.charged = false;
        if (other.atkState && other.atkState !== 'idle') cancelMonsterAttack(other);
        other.pendingClashTimer = 0;
      });

      monster.charged = true;
      monster.isSpellingCharge = isSpelling;
      monster.hitCallouts = spellingCallouts;
      monster.clashesUsed = 0;
      monster.pendingClashTimer = 0;
      state.hitStopTimer = 0;
      monster.pausedProblem = null;
      monster.pausedProblemKey = null;
      monster.pausedState = null;
      monster.stepValue = step;
      monster.hitMilestones = milestones;
      monster.hitsTotal = totalTaps;
      monster.hitsDone = 0;
      monster.counterCheckedThisRound = false;
      monster.targetValue = fromSummonedMinion ? 'Minion Guard' : isSpelling ? String(problem.word || problem.answer || '') : problem.answer;
      const coinBonus = (fromClearingPower || fromSummonedMinion)
        ? 0
        : Number.isFinite(Number(opts.coinBonus))
        ? Math.max(0, Math.round(Number(opts.coinBonus)))
        : opts.speedCrit ? 3 : 0;
      const speedCrit = (fromClearingPower || fromSummonedMinion)
        ? false
        : (typeof opts.speedCrit === 'boolean' ? opts.speedCrit : coinBonus >= 3);
      monster.chargedFromClearingPower = fromClearingPower;
      monster.coinBonus = coinBonus;
      monster.speedCritCharged = speedCrit;
      monster.cleanFastAnswer = !!(speedCrit && !opts.usedHint && (opts.wrongAttempts || 0) === 0);
      monster.coinBonusCharged = coinBonus;
      monster.questionLabel = fromSummonedMinion
        ? 'Minion Guard'
        : isSpelling
        ? String(problem.word || problem.answer || '')
        : `${problem.a} ${problem.op || '×'} ${problem.b} = ${problem.answer}`;
      monster.chargeState = 'idle';
      monster.stunTimer = Math.max(monster.stunTimer, 0.6);
      state.engagedMonsterId = monster.id;

      // Activate Clearing Star Power on Question 1 for non-Boss / non-Mini-Boss-Round-2 encounters
      if (!fromClearingPower && !fromSummonedMinion && !monster.isBoss && !(monster.isMiniBoss && (monster.monsterRound || 1) >= 2)) {
        state.clearingCharge = {
          active: true,
          stageIndex: state.mission ? state.mission.stageIndex : 0,
          problem: Object.assign({}, problem),
          label: monster.questionLabel,
        };
      }

      // Face each other cleanly with tight close-up melee spacing
      ensureDuelSpacing(state, monster, { instant: true, pullCloser: true });
      h.facing = monster.x >= h.x ? 1 : -1;
      monster.facing = -h.facing;

      // Reward Fever Combo & Speed Crit (skip on Clearing Star Power / summoned minion re-charges)
      if (fromClearingPower || fromSummonedMinion) {
        Audio.skillOpen();
      } else {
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
      }

      const totalGroups = 1;
      const groupSizes = milestones.map((v, i) => v - (i ? milestones[i - 1] : 0));
      if (isSpelling) {
        monster.hitExplanation = spellingCallouts.join(' → ');
      } else if (fromSummonedMinion) {
        monster.hitExplanation = '2 strikes to break guard!';
      } else if (isZeroAnswer) {
        monster.hitExplanation = '1 instant star hit!';
      } else {
        monster.hitExplanation = `${totalTaps} strikes to ${problem.answer}!`;
      }
      const tapMsg = isSpelling
        ? `🔤 TAP HIT! → ${monster.targetValue}!`
        : `⚔️ TAP HIT! → ${problem.answer}!`;
      addPopup(state, monster.x, monster.y - 0.075, tapMsg, '#8ef5ff', 1.2);
      spawnSparkles(state, monster.x, monster.y, '#ffe866', 12, 0.08);

      return monster;
    }

    function awardTeamAssist(state, monster, problem, opts = {}) {
      if (!state || !state.hero) return null;
      const h = state.hero;
      recordSessionAnswer(state, opts);
      h.comboCount += 1;
      if (h.comboCount >= 3 && h.feverTimer <= 0) {
        h.feverTimer = h.feverDuration;
        state.pendingToast = '🌈 FEVER COMBO! x3 — Double Gold & Rainbow Trails!';
      }
      const hc = getActiveHeroClass();
      const ansBonus = Number.isFinite(Number(opts.coinBonus)) ? Math.max(0, Math.round(Number(opts.coinBonus))) : (opts.speedCrit ? 3 : 2);
      const mysticBonus = hc.fastAnswerBonus && (opts.fast || opts.speedCrit) && !opts.usedHint && (opts.wrongAttempts || 0) === 0 ? hc.fastAnswerBonus : 0;
      const feverBonus = h.feverTimer > 0 ? 2 : 0;
      const baseCoins = Math.max(4, (monster && monster.coins) || 4);
      const totalCoins = baseCoins + ansBonus + mysticBonus + feverBonus;
      const totalXp = Math.max(20, (monster && monster.xp) || 26);
      awardCoins(state, totalCoins, 'assist');
      awardXp(state, totalXp);
      triggerHeroAttackPose(state, HERO_ATTACK_POSE_DURATION);
      addBurst(state, h.x, h.y, 'strike', 0.14);
      spawnSparkles(state, h.x, h.y - 0.02, '#ff9ef0', 22, 0.12);
      spawnSparkles(state, h.x, h.y - 0.02, '#ffe85c', 16, 0.1);
      addPopup(state, h.x, h.y - 0.085, `✨ TEAM ASSIST! +${totalCoins}🪙 +${totalXp} XP`, '#ffe85c', 1.32);
      if (Audio && Audio.critFanfare) Audio.critFanfare();
      return { coins: totalCoins, xp: totalXp, problem };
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

    function spawnPetStrikeImpact(state, monster, cfg) {
      if (!state || !state.pet || !monster || !monster.alive) return;
      const p = state.pet;
      const kind = (cfg && cfg.kind) || 'bolt';
      const col = (cfg && cfg.col) || '#78eaff';
      const moveName = (cfg && cfg.moveName) || 'Starfire Bolt';
      const isCrowned = !!(cfg && cfg.isCrowned);
      const isFinisher = !!(cfg && cfg.isFinisher);

      p.attackTimer = 0.56;
      p.attackTargetX = monster.x;
      p.attackTargetY = monster.y;
      p.facing = monster.x >= p.x ? 1 : -1;
      p.zHeight = Math.max(p.zHeight || 0.025, kind === 'stomp' ? 0.095 : 0.06);

      if (Audio.petAttack) Audio.petAttack(kind);

      // Independent visible monster flinch & impact sparks when pet strikes!
      if (!isFinisher) {
        monster.hitFlash = Math.max(monster.hitFlash || 0, 0.20);
        monster.hitSquash = Math.max(monster.hitSquash || 0, 0.26);
        monster.hitTilt = (monster.x >= p.x ? -1 : 1) * 0.22;
        monster.recoilHop = Math.max(monster.recoilHop || 0, 0.022);
        World.triggerShake(3.2, 0.12);
        spawnSparkles(state, monster.x, monster.y - 0.02, col, 16, 0.10);
      }

      // Custom storybook pet attack VFX originating right from the pet's close-up position!
      if (kind === 'stomp') {
        addBurst(state, monster.x, monster.y, 'bounce', 0.13);
        spawnSparkles(state, monster.x, monster.y, col, 18, 0.11);
        state.petProjectiles.push({
          sx: p.x,
          sy: p.y - 0.02,
          tx: monster.x,
          ty: monster.y,
          color: col,
          kind: 'stomp',
          isCrowned,
          life: 0.44,
          maxLife: 0.44,
        });
      } else if (kind === 'heal') {
        state.petProjectiles.push({
          sx: p.x,
          sy: p.y - 0.02,
          tx: monster.x,
          ty: monster.y - 0.02,
          color: col,
          kind: 'heal',
          isCrowned,
          life: 0.42,
          maxLife: 0.42,
        });
      } else if (kind === 'star' || kind === 'foxfire' || kind === 'magic') {
        for (let i = 0; i < 3; i++) {
          state.petProjectiles.push({
            sx: p.x,
            sy: p.y - 0.02 + (i - 1) * 0.012,
            tx: monster.x,
            ty: monster.y - 0.02,
            color: col,
            kind,
            index: i,
            isCrowned,
            life: 0.34 + i * 0.07,
            maxLife: 0.34 + i * 0.07,
          });
        }
      } else {
        state.petProjectiles.push({
          sx: p.x,
          sy: p.y - 0.02,
          tx: monster.x,
          ty: monster.y - 0.02,
          color: col,
          kind,
          isCrowned,
          life: kind === 'bolt' ? 0.36 : 0.40,
          maxLife: kind === 'bolt' ? 0.36 : 0.40,
        });
      }

      if (!isFinisher) {
        p.cheer = { text: `${moveName}!`, timer: 1.05 };
      }
    }

    function triggerPetBattleAssist(state, monster, isFinisher, opts) {
      if (!state || !state.pet || !monster) return;
      const p = state.pet;
      const h = state.hero;
      const Shop = typeof window !== 'undefined' ? window.StarlightShop : null;
      const shopVis = Shop && Shop.getEquippedVisuals ? Shop.getEquippedVisuals() : null;
      const petSpec = shopVis && shopVis.pet ? shopVis.pet : null;
      const petId = (shopVis && shopVis.equipped && shopVis.equipped.pet) || 'pet_dragon';
      const friendship = getActivePetFriendship();
      const perk = Shop && Shop.getPetCombatPerk
        ? Shop.getPetCombatPerk(petId, friendship)
        : {
            petId,
            moveName: (petSpec && petSpec.battleMove) || 'Starfire Bolt',
            kind: (petSpec && petSpec.attackKind) || 'bolt',
            color: (petSpec && petSpec.attackColor) || '#78eaff',
            isGolden: !!(friendship && friendship.hasGoldenGlow),
            isCrowned: !!(friendship && friendship.hasCrown),
            cooldownTrimSec: 0,
            slowSec: 0,
            wideSec: 0,
            goldenBlockBonusCoins: 0,
            bonusCoins: 0,
            healHp: (petSpec && petSpec.healHero) || 0,
            emberGuardPct: 0,
          };
      const kind = perk.kind || (petSpec && petSpec.attackKind) || 'bolt';
      const col = perk.color || (petSpec && petSpec.attackColor) || '#78eaff';
      const moveName = perk.moveName || (petSpec && petSpec.battleMove) || 'Starfire Bolt';
      const isCrowned = !!(perk.isCrowned || (friendship && friendship.hasCrown));

      // Per-round perk dedup: gameplay perk triggers once per combat round/phase
      // (applied right away so Slow Bar / Wide Gold / Ember Guard are active before any Counter-Block opens)
      const roundKey = `${monster.id}:${monster.isBoss ? (monster.bossPhase || 1) : (monster.monsterRound || 1)}`;
      const applyPerkNow = monster._petPerkRoundKey !== roundKey;
      if (applyPerkNow) {
        monster._petPerkRoundKey = roundKey;
        const callouts = [];
        if (perk.cooldownTrimSec > 0) {
          shaveSkillCooldowns(state, perk.cooldownTrimSec);
          callouts.push(`⚡ -${perk.cooldownTrimSec}s Skills!`);
        }
        if (perk.slowSec > 0 && h) {
          h.timingSlowTimer = Math.max(h.timingSlowTimer || 0, perk.slowSec);
          callouts.push('🫧 Slow Bar!');
        }
        if (perk.wideSec > 0 && h) {
          h.timingWideTimer = Math.max(h.timingWideTimer || 0, perk.wideSec);
          if (kind === 'solar_fireball') callouts.push('🐲 Solar Surge!');
          else if (kind !== 'stomp') callouts.push('⭐ Wide Gold!');
        }
        if (perk.goldenBlockBonusCoins > 0 && h) {
          h.petBlockCoinBonus = Math.max(h.petBlockCoinBonus || 0, perk.goldenBlockBonusCoins);
          callouts.push(`🦖 +${perk.goldenBlockBonusCoins}🪙 Block!`);
        }
        if (perk.bonusCoins > 0) {
          awardCoins(state, perk.bonusCoins, 'pet');
          spawnSparkles(state, monster.x, monster.y - 0.02, '#ffe066', 12, 0.09);
          callouts.push(`🦊 +${perk.bonusCoins}🪙 Lucky!`);
        }
        if (perk.healHp > 0 && h) {
          if (h.hp < h.maxHp) {
            const beforeHp = h.hp;
            h.hp = Math.min(h.maxHp, h.hp + perk.healHp);
            const gained = Math.max(1, h.hp - beforeHp);
            addPopup(state, h.x, h.y - 0.08, `🦄 +${gained} ❤️`, '#7dff9e', 1.12);
          } else {
            addPopup(state, h.x, h.y - 0.08, '🦄 Rainbow Glow!', '#ff9ce6', 1.04);
          }
          for (let i = 0; i < 4; i++) {
            state.particles.push({
              x: h.x + (Math.random() - 0.5) * 0.03,
              y: h.y - 0.04,
              vx: (Math.random() - 0.5) * 0.022,
              vy: -0.045 - Math.random() * 0.02,
              color: i % 2 === 0 ? '#ff94eb' : '#7dff9e',
              size: 5,
              life: 0.78,
              maxLife: 0.78,
              heart: true,
            });
          }
        }
        if (perk.emberGuardPct > 0 && h) {
          h.emberGuardPct = Math.max(h.emberGuardPct || 0, perk.emberGuardPct);
          callouts.push('🔥 Ember Guard!');
        }
        if (callouts.length > 0) {
          addPopup(state, monster.x, monster.y - 0.095, callouts[0], col, 1.08);
        }
      }

      // Option A Tag-Team Dash-and-Hit: brief beat after Hero Tap 1, then pet visibly darts right up beside the monster!
      if (opts && opts.tagTeam && !isFinisher) {
        p.assist = {
          phase: 'delay',
          timer: 0.14,
          monsterId: monster.id,
          kind,
          col,
          moveName,
          isCrowned,
          isFinisher: false,
          trailTimer: 0,
          flankSide: h && h.x <= monster.x ? 1 : -1,
          flankYOffset: -0.014,
        };
        return 0;
      }

      // Immediate strike for Finisher / Co-op / direct calls
      spawnPetStrikeImpact(state, monster, { kind, col, moveName, isCrowned, isFinisher });

      if (isFinisher) {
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
      return 0;
    }

    const OFFENSIVE_SKILL_KEYS = ['class_skill', 'frost_dash', 'star_whirlwind', 'prism_beam', 'dragon_meteor'];

    function applySharedSkillPause(state, usedKey) {
      if (!state || !state.hero || !state.hero.cooldowns) return;
      const gcd = Number(data && data.SHARED_SKILL_GCD) || 5.0;
      OFFENSIVE_SKILL_KEYS.forEach((k) => {
        if (k === usedKey) return;
        const cur = Number(state.hero.cooldowns[k]) || 0;
        if (cur < gcd) {
          state.hero.cooldowns[k] = Number(gcd.toFixed(2));
        }
      });
    }

    function shaveSkillCooldowns(state, seconds) {
      if (!state || !state.hero || !state.hero.cooldowns) return;
      const amt = Math.max(0, Number(seconds) || 0);
      if (amt <= 0) return;
      Object.keys(state.hero.cooldowns).forEach((k) => {
        if (state.hero.cooldowns[k] > 0) {
          state.hero.cooldowns[k] = Math.max(0, Number((state.hero.cooldowns[k] - amt).toFixed(2)));
        }
      });
      state.hero.skillRechargeFlash = 0.55;
    }

    function finishMonsterWithFinisher(state, m, opts = {}) {
      const h = state.hero;
      const ang = opts.ang != null ? opts.ang : Math.atan2(m.y - h.y, m.x - h.x);
      const currentCount = opts.currentCount != null ? opts.currentCount : (m.targetValue || 1);
      const finalCallout = opts.finalCallout || (Array.isArray(m.hitCallouts) && m.hitCallouts.length > 0 ? m.hitCallouts[m.hitCallouts.length - 1] : null);
      const isBoss = !!m.isBoss;
      const isMediumFinisher = !isBoss && !!(m.isMiniBoss || m.isGoldenWanted || (m.tier || 1) >= 3 || opts.finisherStyle);
      const finisherTier = isBoss ? 'boss' : isMediumFinisher ? 'medium' : 'regular';
      const style = isBoss
        ? { key: 'rainbow', title: '👑 MEGA RAINBOW CROWN FINISHER!', color: '#ffe45c', beam: '#ff8ef0' }
        : opts.finisherStyle
        ? opts.finisherStyle
        : FINISHER_STYLES[state.finisherIndex % FINISHER_STYLES.length];
      state.finisherIndex += 1;

      m.hp = 0;
      m.charged = false;
      m.sliverFinish = false;
      m.hitFlash = 0;
      m.recoilHop = Math.max(m.recoilHop || 0, isBoss ? 0.04 : 0.028);
      m.taunt = null;
      const finHeroCls = getActiveHeroClass();
      const sigFin = (SIGNATURE_FINISHERS && SIGNATURE_FINISHERS[finHeroCls.id]) || SIGNATURE_FINISHERS.knight;
      const finPoseDur = isBoss ? 1.15 : 0.96;
      const heroFace = m.x >= h.x ? 1 : -1;
      h.facing = heroFace;
      h.finisherClassId = finHeroCls.id;
      h.finisherPoseDuration = finPoseDur;
      h.finisherPoseTimer = Math.max(h.finisherPoseTimer || 0, finPoseDur);
      h.finisherHopTimer = finHeroCls.id === 'jade_brawler' ? 0.48 : (isBoss ? 0.52 : 0.34);
      // Compute close-up dive/slam dash vector for Star Knight & Jade Brawler Finishers
      if (finHeroCls.id === 'knight' || finHeroCls.id === 'jade_brawler') {
        const dxF = m.x - h.x;
        const dyF = m.y - h.y;
        const dF = Math.hypot(dxF, dyF);
        const stopF = finHeroCls.id === 'jade_brawler' ? (isBoss ? 0.048 : 0.036) : (isBoss ? 0.042 : 0.028);
        if (dF > stopF + 0.004) {
          const mv = Math.min(dF - stopF, 0.095);
          h.finisherDashDx = (dxF / dF) * mv;
          h.finisherDashDy = (dyF / dF) * mv * 0.65;
        } else {
          h.finisherDashDx = 0;
          h.finisherDashDy = 0;
        }
      } else {
        h.finisherDashDx = 0;
        h.finisherDashDy = 0;
      }
      state.engagedMonsterId = null;
      state.round2DuelMobId = null;
      state.counterTiming = null;
      state.hitStopTimer = isBoss ? 0.10 : isMediumFinisher ? 0.05 : 0.03;

      // Spotlight dim (~0.5s strong hold + smooth fade) + cheerful colourful top Move Banner!
      const spotDur = isBoss ? 1.15 : 0.88;
      state.finisherSpotlight = {
        classId: finHeroCls.id,
        timer: spotDur,
        maxTimer: spotDur,
        title: sigFin.title,
        bgA: sigFin.bgA,
        bgB: sigFin.bgB,
        text: sigFin.text,
        border: sigFin.border,
        dimColor: sigFin.dimColor || 'rgba(18, 12, 38, 0.38)',
        starrySky: !!sigFin.starrySky,
        tx: m.x,
        ty: m.y,
      };

      spawnClassSignatureFinisher(state, finHeroCls.id, h, m, ang, isBoss || isMediumFinisher);
      if (isBoss) {
        state.bossSlowMo = { timer: 1.15, maxTimer: 1.15, minScale: 0.24 };
        if (World && World.triggerCinematicZoom) {
          World.triggerCinematicZoom({
            kind: 'finisher',
            focusX: (h.x + m.x) * 0.5,
            focusY: (h.y + m.y) * 0.5,
            holdSec: 1.25,
            zoomBoostDesktop: 0.12,
            zoomBoostMobile: 0.08,
          });
        }
        state.beams.push({ x: m.x, y: m.y, color: style.beam, life: 0.82, maxLife: 0.82 });
        state.beams.push({ x: m.x - 0.025, y: m.y, color: '#6ee8ff', life: 0.72, maxLife: 0.72 });
        state.beams.push({ x: m.x + 0.025, y: m.y, color: '#ffe85c', life: 0.72, maxLife: 0.72 });
        spawnAfterimage(state, h.x, h.y, h.facing, h.zHeight, true);
        spawnSparkles(state, m.x, m.y, style.color, 26, 0.13);
        spawnSparkles(state, m.x, m.y, '#ffe85c', 18, 0.11);
        World.triggerShake(11 + (finHeroCls.extraShake || 0), 0.42);
        Audio.skillBlast('strike');
        if (Audio.finisherFanfare) Audio.finisherFanfare(true);
        else Audio.critFanfare();
      } else if (isMediumFinisher) {
        spawnAfterimage(state, h.x, h.y, h.facing, h.zHeight, true);
        spawnSparkles(state, m.x, m.y, style.color, 14, 0.11);
        spawnSparkles(state, m.x, m.y, '#ffe85c', 10, 0.09);
        World.triggerShake(6 + (finHeroCls.extraShake || 0) * 0.5, 0.26);
        if (Audio.finisherFanfare) Audio.finisherFanfare(false);
        else Audio.critFanfare();
      } else {
        spawnSparkles(state, m.x, m.y, style.color, 10, 0.09);
        spawnSparkles(state, m.x, m.y, '#ffe85c', 6, 0.08);
        World.triggerShake(4.2, 0.18);
        Audio.skillBlast(style.key === 'bash' ? 'bash' : 'strike');
      }
      const isDuoFinish = !!(m.cleanFastAnswer || (h.feverTimer || 0) > 0);
      const petBonus = triggerPetBattleAssist(state, m, isBoss || isMediumFinisher || isDuoFinish) || 0;

      // Clear lingering combat popups/banners so the Finisher spotlight & monster reaction stay 100% unobstructed!
      if (Array.isArray(state.popups)) {
        state.popups = state.popups.filter((p) => (p.delay || 0) > 0);
      }
      const rewardDelay = 0.68; // ~0.50s after Finisher peak impact!
      if (isBoss || isMediumFinisher) {
        const shortMedTitle = opts.finisherStyle
          ? style.title
          : style.key === 'bash'
          ? '🔥 PHOENIX FINISH!'
          : style.key === 'rainbow'
          ? '🌈 NOVA FINISH!'
          : '⚡ STAR FINISH!';
        addPopup(
          state,
          m.x,
          m.y - 0.185,
          isBoss ? `${finalCallout || `${currentCount}!`} ${style.title}` : `${finalCallout || `${currentCount}!`} ${shortMedTitle}`,
          style.color,
          isBoss ? 1.28 : 1.15,
          { delay: rewardDelay, preferHigh: true, banner: true }
        );
      }
      if (isDuoFinish && state.pet) {
        addPopup(state, (h.x + m.x) * 0.5, m.y - 0.19, '✨ DUO FINISH!', '#ff9ef0', 1.18, {
          delay: rewardDelay + 0.04,
          preferHigh: true,
        });
      }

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
      killMonster(state, m, {
        swordBonus,
        petBonus,
        cardBonus,
        classBonus,
        fromFinisher: true,
        rewardDelay,
        finisherClassId: finHeroCls.id,
        heroFacing: heroFace,
      });

      return {
        hit: true,
        isFinisher: true,
        clashed: !!opts.wasClashed,
        bossDefeated: wasBoss,
        finisherTier,
        finisherStyle: style.key,
        callout: finalCallout || `${currentCount}!`,
        currentCount,
        hitsDone: m.hitsTotal || 1,
        hitsTotal: m.hitsTotal || 1,
        monster: m,
      };
    }

    function triggerActionSlowMo(state, duration = 0.40, minScale = 0.48) {
      if (!state) return;
      if (state.bossSlowMo && state.bossSlowMo.timer > 0) return;
      const dur = Math.max(0.22, Number(duration) || 0.40);
      const scale = Math.max(0.32, Math.min(0.75, Number(minScale) || 0.48));
      state.actionSlowMo = { timer: dur, maxTimer: dur, minScale: scale };
    }

    function mTierFromMonster(m) {
      if (!m) return 1;
      if (Number.isFinite(Number(m.tier)) && Number(m.tier) >= 1) return Math.round(Number(m.tier));
      if (data && data.getMonsterStrengthTier) return data.getMonsterStrengthTier(m.type || m.id || '');
      return 1;
    }

    function getCounterBlockChance(state, m, opts = {}) {
      if (!m) return 0;
      if (opts && opts.forceTutorialCounter) return 1;
      const inBattleGuide = !!(
        typeof window !== 'undefined' &&
        window.StarlightUI &&
        window.StarlightUI.isBattleGuideActive &&
        window.StarlightUI.isBattleGuideActive()
      );
      if (inBattleGuide) return 1;
      const skillDemo =
        typeof window !== 'undefined' &&
        window.StarlightUI &&
        window.StarlightUI.isClassSkillDemoActive
          ? window.StarlightUI.isClassSkillDemoActive()
          : null;
      if (
        skillDemo &&
        skillDemo.heroClassId &&
        ['knight', 'silk_ranger', 'astral_mystic', 'jade_brawler'].includes(skillDemo.heroClassId)
      ) {
        return 1;
      }
      if (m.isBoss) return 1;
      const tier = mTierFromMonster(m);
      if (tier >= 3 || m.isMiniBoss || m.isGoldenWanted) return 0.95;

      const Biomes = typeof window !== 'undefined' ? window.StarlightBiomes : null;
      const bObj = Biomes && Biomes.get && state && state.biomeId ? Biomes.get(state.biomeId) : null;
      const mapOrder = Math.max(1, Number(bObj && bObj.order) || 1);
      const baseline = mapOrder * 2 - 1;
      const heroLevel = Math.max(1, Number(state && state.hero && state.hero.level) || 1);
      const levelAdvantage = Math.min(0.20, Math.max(0, heroLevel - baseline) * 0.04);
      const cleanFast = typeof (opts && opts.cleanFastAnswer) === 'boolean' ? opts.cleanFastAnswer : !!m.cleanFastAnswer;

      if (tier <= 1) {
        if (cleanFast) return 0;
        return Number(Math.max(0, 0.30 - levelAdvantage).toFixed(3));
      }
      // Tier 2 (Mid critters)
      const base = cleanFast ? 0.30 : 0.55;
      return Number(Math.max(0, base - levelAdvantage).toFixed(3));
    }

    function spawnClassSignatureFinisher(state, classId, h, m, ang, isBig) {
      if (!state || !h || !m) return;
      if (!Array.isArray(state.finisherFx)) state.finisherFx = [];
      const dur = isBig ? 1.05 : 0.96;
      const id = classId || 'knight';
      const Assets = typeof window !== 'undefined' ? window.StarlightAssets : null;
      const sig = SIGNATURE_FINISHERS && SIGNATURE_FINISHERS[id];
      if (Assets && sig && sig.groundVfx && !Assets.get(sig.groundVfx) && Assets.loadKeys) {
        Assets.loadKeys([sig.groundVfx]);
      }
      // Deterministic debris/petals/stars for crisp, lively storybook motion
      const pebbles = id === 'jade_brawler'
        ? [-1.0, -0.72, -0.44, -0.18, 0.22, 0.50, 0.78, 1.05].map((dx, i) => ({
            vx: dx * (46 + (i % 3) * 14),
            vy: -(40 + (i % 4) * 14),
            sz: 4.5 + (i % 3) * 2.2,
            emerald: i % 3 === 1,
            rot: i * 0.9,
          }))
        : null;
      const petals = id === 'silk_ranger'
        ? Array.from({ length: 12 }, (_, i) => {
            const a = (i / 12) * Math.PI * 2 + 0.25;
            return {
              vx: Math.cos(a) * (42 + (i % 3) * 16),
              vy: Math.sin(a) * (34 + (i % 2) * 14) - 18,
              color: ['#ff6fb7', '#ffe259', '#6ef0ff', '#ffb8e6'][i % 4],
              rot: i * 0.7,
              sz: 6.2 + (i % 3) * 1.6,
            };
          })
        : null;
      const shootingStars = id === 'knight'
        ? Array.from({ length: 8 }, (_, i) => {
            const a = (i / 8) * Math.PI * 2 + 0.38;
            return {
              ang: a,
              speed: 62 + (i % 3) * 22,
              gold: i % 2 === 0,
            };
          })
        : null;
      state.finisherFx.push({
        classId: id,
        hx: h.x,
        hy: h.y,
        tx: m.x,
        ty: m.y,
        facing: h.facing || (m.x >= h.x ? 1 : -1),
        ang: ang || 0,
        life: dur,
        maxLife: dur,
        isBig: !!isBig,
        pebbles,
        petals,
        shootingStars,
      });
      if (id === 'knight') {
        spawnAfterimage(state, h.x - (h.facing || 1) * 0.02, h.y - 0.012, h.facing, 0.035, true);
      } else if (id === 'jade_brawler') {
        World.triggerShake(isBig ? 10 : 7.5, 0.28);
      }
    }

    function startCounterTiming(state, m, opts = {}) {
      if (!state || !state.hero || !m || !m.alive) return null;
      const h = state.hero;
      const slowActive = (m.slowTimer || 0) > 0 || (h.timingSlowTimer || 0) > 0;
      const gentleSlowActive = !slowActive && (h.timingGentleSlowTimer || 0) > 0;
      const wideActive = (h.timingWideTimer || 0) > 0 || (m.dizzyTimer || 0) > 0;
      const slowMult = slowActive ? 0.55 : gentleSlowActive ? 0.75 : 1.0;
      const wideMult = wideActive ? 1.40 : 1.0;
      const baseDur = m.isBoss ? 2.80 : 3.15;
      const duration = Number((baseDur / slowMult).toFixed(3));
      const baseWidth = m.isBoss ? 0.35 : 0.38;
      const width = Math.min(0.58, baseWidth * wideMult);
      const center = 0.66;
      const sweetStart = Number(Math.max(0.22, center - width * 0.5).toFixed(3));
      const sweetEnd = Number(Math.min(0.92, center + width * 0.5).toFixed(3));
      const autoBlock = (h.autoBlockCharges || 0) > 0;
      const slowKind = slowActive ? (m.slowKind || 'frost') : gentleSlowActive ? 'portal' : null;

      const showcaseSec = Math.max(0, Number(opts && opts.showcaseSec) || 0);
      const leadInSec = showcaseSec > 0 ? 0.72 : 0.75;
      const tutorialPause =
        typeof (opts && opts.tutorialPause) === 'boolean'
          ? opts.tutorialPause
          : !!(
              typeof window !== 'undefined' &&
              window.StarlightUI &&
              window.StarlightUI.isBattleGuideActive &&
              window.StarlightUI.isBattleGuideActive()
            );
      ensureDuelSpacing(state, m, { instant: true });
      if (showcaseSec <= 0) {
        m.atkState = 'windup';
        m.atkMode = 'clash';
        m.atkTimer = duration + leadInSec;
        m.atkDuration = duration + leadInSec;
        if (m.isBoss && setBossPose) setBossPose(m, 'atk', duration + leadInSec + 0.35, true);
      }

      state.counterTiming = {
        monsterId: m.id,
        monsterName: m.name || 'Monster',
        isBoss: !!m.isBoss,
        progress: 0,
        duration,
        sweetStart,
        sweetEnd,
        showcaseTimer: showcaseSec,
        showcaseMax: showcaseSec,
        leadInTimer: leadInSec,
        graceTimer: showcaseSec + leadInSec,
        resolved: false,
        outcome: null,
        slowMult,
        wideMult,
        slowKind,
        gentleSlow: gentleSlowActive,
        autoBlock,
        tutorialPause,
        tutorialPausedInSweet: false,
        dizzyBonus: (m.dizzyTimer || 0) > 0 ? 1 : 0,
      };
      return state.counterTiming;
    }

    function finalizeBossStrikeRound(state, m) {
      const bossMaxP = m.bossMaxPhases || 3;
      const nextPhase = Math.min(bossMaxP, (m.bossPhase || 1) + 1);
      m.bossPhase = nextPhase;
      m.shieldActive = false;
      m.charged = false;
      m.hitsDone = 0;
      m.hp = Math.max(1, Math.round(m.maxHp * ((bossMaxP - nextPhase + 1) / bossMaxP)));
      state.engagedMonsterId = null;
      setEncounterHold(state);
      if (nextPhase === 3 && !m.midFightAppleDropped) {
        m.midFightAppleDropped = true;
        spawnLoot(state, m.x, m.y, 'apple', 30);
      }
      if (nextPhase === 2 && summonBossMinions) {
        summonBossMinions(state, m);
      }
      if (!state.devSandboxBoss && typeof window !== 'undefined' && window.StarlightStorage && window.StarlightStorage.updateSection) {
        window.StarlightStorage.updateSection('resume', serializeResume(state));
      }
    }

    function resolveCounterTiming(state, outcome) {
      const ct = state && state.counterTiming;
      if (!ct || ct.resolved) return { handled: false, outcome: null, bonusCoins: 0 };
      ct.resolved = true;
      ct.outcome = outcome;
      const h = state.hero;
      h.hitCooldown = 0;
      const m = (state.monsters || []).find((x) => x.alive && x.id === ct.monsterId) || null;
      state.counterTiming = null;
      const hcNow = getActiveHeroClass ? getActiveHeroClass() : { id: 'knight' };
      if (typeof window !== 'undefined' && window.StarlightUI && window.StarlightUI.notifyGuideEvent) {
        window.StarlightUI.notifyGuideEvent('class_skill_demo_resolved', {
          heroClassId: hcNow.id,
          autoBlocked: !!ct.autoBlock,
          outcome,
        });
      }
      if (!m) return { handled: true, outcome, bonusCoins: 0 };

      clearClashPopups(state);
      const ang = Math.atan2(m.y - h.y, m.x - h.x);
      const midX = (h.x + m.x) * 0.5;
      const midY = (h.y + m.y) * 0.5;

      if (outcome === 'nice') {
        cancelMonsterAttack(m);
        h.attackPoseTimer = 0;
        h.attackWindup = 0;
        h.attackLunge = 0;
        h.blockDuration = 1.15;
        h.blockTimer = 1.15;
        h.guardFlash = 0;
        h.facing = m.x >= h.x ? 1 : -1;
        m.tumbleDuration = 1.15;
        m.tumbleTimer = 1.15;
        m.hitFlash = 0.28;
        m.hitSquash = 0.36;
        m.hitTilt = -0.38 * (m.x >= h.x ? -1 : 1);
        m.recoilHop = 0.032;
        const push = m.isBoss ? 0.018 : 0.026;
        const pushed = World && World.resolveMovement
          ? World.resolveMovement(m.x, m.y, m.x + Math.cos(ang) * push, m.y + Math.sin(ang) * push)
          : { x: m.x + Math.cos(ang) * push, y: m.y + Math.sin(ang) * push };
        m.x = pushed.x;
        m.y = pushed.y;

        spawnMonsterAttackVfx(state, m, midX, midY, 'clash_parry');
        spawnSparkles(state, midX, midY, '#ffe85c', 20, 0.11);
        spawnSparkles(state, midX, midY, '#ffffff', 12, 0.08);
        state.hitStopTimer = Math.max(state.hitStopTimer || 0, 0.16);
        triggerActionSlowMo(state, 0.78, 0.35);
        World.triggerShake(9.5, 0.32);
        if (Audio && Audio.shieldBlock) Audio.shieldBlock();
        else if (Audio && Audio.critFanfare) Audio.critFanfare();

        const petBlockBonus = h.petBlockCoinBonus || 0;
        h.petBlockCoinBonus = 0;
        const starGuardBonus = ct.autoBlock ? 1 : 0;
        const bonusCoins = 2 + (ct.dizzyBonus || 0) + petBlockBonus + starGuardBonus;
        awardCoins(state, bonusCoins, 'clash');
        shaveSkillCooldowns(state, 2.0);
        if (m.dizzyTimer > 0) m.dizzyTimer = 0;

        if (ct.autoBlock) {
          // Star Guard Golden Counter-Spark burst + unmistakable +1 coin cue!
          if (!Array.isArray(state.classEffects)) state.classEffects = [];
          state.classEffects.push({
            kind: 'star_guard_burst',
            sx: h.x,
            sy: h.y - 0.03,
            tx: midX,
            ty: midY - 0.02,
            delay: 0,
            life: 0.74,
            maxLife: 0.74,
          });
          spawnSparkles(state, h.x, h.y - 0.03, '#ffe44d', 24, 0.13);
          spawnSparkles(state, midX, midY - 0.02, '#fff8c2', 16, 0.11);
          addPopup(state, h.x, h.y - 0.125, '🛡️ +1🪙 Star Guard!', '#ffe85c', 1.24);
        }

        if (!m.isBoss) {
          const round = m.monsterRound || 1;
          const maxRounds = m.monsterMaxRounds || 1;
          if (round >= maxRounds) {
            m.finishingFromBlock = true;
            m.charged = false;
            m.hp = Math.max(1, Math.round(m.maxHp * 0.08));
            state.engagedMonsterId = null;
            state.pendingBlockFinisher = { monsterId: m.id, phase: 'block', timer: 1.10, counterTimer: 0.70, ang };
            const blockCallout = ct.autoBlock ? `🛡️ STAR GUARD BLOCKED IT! +${bonusCoins}🪙` : `🛡️ NICE BLOCK! +${bonusCoins}🪙`;
            addPopup(state, midX, midY - 0.085, blockCallout, '#ffe85c', 1.42, { banner: true });
          } else {
            m.monsterRound = round + 1;
            m.hp = Math.max(1, Math.round(m.maxHp * 0.5));
            m.charged = false;
            m.engageCooldown = 0;
            state.engagedMonsterId = null;
            state.round2DuelMobId = m.id;
            state.pendingAutoEncounter = { monsterId: m.id, timer: 1.15 };
            addPopup(state, midX, midY - 0.085, `🛡️ NICE BLOCK! +${bonusCoins}🪙 · ROUND ${m.monsterRound}!`, '#ffe85c', 1.38, { banner: true });
          }
        } else {
          // Boss strike countered! On final Boss round, trigger triumphant Block-and-Counter Boss Finisher!
          const bossMaxP = m.bossMaxPhases || 3;
          if ((m.bossPhase || 1) >= bossMaxP) {
            m.finishingFromBlock = true;
            m.charged = false;
            m.hp = Math.max(1, Math.round(m.maxHp * 0.06));
            state.engagedMonsterId = null;
            state.pendingBlockFinisher = { monsterId: m.id, phase: 'block', timer: 1.10, counterTimer: 0.70, ang };
            const blockCallout = ct.autoBlock ? `🛡️ STAR GUARD BOSS KO! +${bonusCoins}🪙` : `🛡️ BOSS BLOCKED! COUNTER FINISH! +${bonusCoins}🪙`;
            addPopup(state, midX, midY - 0.085, blockCallout, '#ffe85c', 1.45, { banner: true });
          } else {
            finalizeBossStrikeRound(state, m);
            addPopup(state, midX, midY - 0.085, `🛡️ BOSS BLOCKED! +${bonusCoins}🪙`, '#ffe85c', 1.42, { banner: true });
          }
        }
        return { handled: true, outcome: 'nice', bonusCoins };
      }

      // Missed Timing: play unmistakable monster forward strike lunge + VFX, then real HP drop & hero flinch!
      h.petBlockCoinBonus = 0;
      const sdx = h.x - m.x;
      const sdy = h.y - m.y;
      const sd = Math.hypot(sdx, sdy);
      const sux = sd > 0.0001 ? sdx / sd : (m.facing || 1);
      const suy = sd > 0.0001 ? sdy / sd : 0;
      m.facing = h.x >= m.x ? 1 : -1;
      m.atkDirX = sux;
      m.atkDirY = suy;
      m.atkMode = 'counter_miss';
      m.atkState = 'strike';
      m.atkStrikeDur = 0.56;
      m.atkTimer = 0.56;
      m.atkApplied = true;
      m.pendingClashTimer = 0;
      if (m.emote && (m.emote.text === '⚔️!' || m.emote.text === '!')) m.emote = null;
      if (m.isBoss && setBossPose) setBossPose(m, 'atk', 0.95, true);
      spawnDustPuff(state, m.x, m.y, 4, 0.018);
      spawnMonsterAttackVfx(state, m, midX, midY);
      triggerActionSlowMo(state, 0.72, 0.38);
      if (Audio && Audio.swordSwing) Audio.swordSwing();

      const dmg = Math.max(8, Math.round((h.maxHp || 120) * (m.isBoss ? 0.26 : 0.22)));
      if (hitHero) {
        hitHero(state, dmg, m, { fromDuelCounter: true, bypassEncounterHold: true });
      }
      if ((state.catchBreathTimer || 0) > 0) {
        return { handled: true, outcome: 'miss', bonusCoins: 0, catchBreath: true };
      }

      addPopup(state, h.x, h.y - 0.09, 'Oops! Tap in the gold zone!', '#ff9b70', 1.18);

      if (!m.isBoss) {
        const round = m.monsterRound || 1;
        const maxRounds = m.monsterMaxRounds || 1;
        if (round >= maxRounds) {
          m.sliverFinish = true;
          m.charged = true;
          m.hitsDone = 0;
          m.hitsTotal = 1;
          m.hp = Math.max(1, Math.round(m.maxHp * 0.12));
          state.engagedMonsterId = m.id;
          addPopup(state, m.x, m.y - 0.06, '✨ Tap FINISH!', '#ffe85c', 1.2);
        } else {
          m.monsterRound = round + 1;
          m.hp = Math.max(1, Math.round(m.maxHp * 0.55));
          m.charged = false;
          m.engageCooldown = 0;
          state.engagedMonsterId = null;
          state.round2DuelMobId = m.id;
          state.pendingAutoEncounter = { monsterId: m.id, timer: 0.85 };
          addPopup(state, m.x, m.y - 0.06, `⚔️ ROUND ${m.monsterRound}!`, '#ffe85c', 1.22);
        }
      } else {
        const bossMaxP = m.bossMaxPhases || 3;
        if ((m.bossPhase || 1) >= bossMaxP) {
          m.sliverFinish = true;
          m.charged = true;
          m.hitsDone = 0;
          m.hitsTotal = 1;
          m.hp = Math.max(1, Math.round(m.maxHp * 0.08));
          state.engagedMonsterId = m.id;
          addPopup(state, m.x, m.y - 0.08, '✨ Tap FINISH!', '#ffe85c', 1.25);
        } else {
          finalizeBossStrikeRound(state, m);
        }
      }
      return { handled: true, outcome: 'miss', bonusCoins: 0 };
    }

    function attemptCounterTiming(state) {
      const ct = state && state.counterTiming;
      if (!ct || ct.resolved) return { handled: false, outcome: null, bonusCoins: 0 };
      if ((ct.graceTimer || 0) > 0 || (((ct.showcaseTimer || 0) > 0 || (ct.leadInTimer || 0) > 0) && ct.progress <= 0)) {
        return { handled: true, outcome: 'grace', bonusCoins: 0 };
      }
      const pad = 0.045;
      const inSweet = ct.tutorialPausedInSweet || (ct.progress >= (ct.sweetStart - pad) && ct.progress <= (ct.sweetEnd + pad));
      if (ct.tutorialPause && !inSweet) {
        if (state.hero) addPopup(state, state.hero.x, state.hero.y - 0.09, '⏳ Wait for GOLD!', '#ffe85c', 1.1);
        return { handled: true, outcome: 'grace', bonusCoins: 0 };
      }
      if (inSweet && ct.autoBlock && state.hero && (state.hero.autoBlockCharges || 0) > 0) {
        state.hero.autoBlockCharges -= 1;
      }
      return resolveCounterTiming(state, inSweet ? 'nice' : 'miss');
    }

    function updateCounterTiming(state, simDt, rawDt) {
      const dtReal = rawDt != null ? rawDt : simDt;
      if (state && state.pendingBlockFinisher) {
        const pf = state.pendingBlockFinisher;
        pf.timer -= dtReal;
        if (pf.timer <= 0) {
          const fm = (state.monsters || []).find((x) => x.alive && x.id === pf.monsterId) || null;
          if (!fm) {
            state.pendingBlockFinisher = null;
          } else if (pf.phase !== 'counter') {
            // Beat 2: Hero cleanly drops guard and launches an unrushed counter-strike!
            const overflow = Math.max(0, -pf.timer);
            const h = state.hero;
            if (h) {
              h.blockTimer = 0;
              h.guardFlash = 0;
              ensureDuelSpacing(state, fm, { instant: true, pullCloser: true });
              h.facing = fm.x >= h.x ? 1 : -1;
              h.attackLunge = 0.30;
              h.finisherPoseDuration = 0.90;
              h.finisherPoseTimer = 0.90;
              triggerHeroAttackPose(state, Math.max(HERO_ATTACK_POSE_DURATION, 0.90));
            }
            if (Array.isArray(state.popups)) {
              state.popups = state.popups.filter((p) => !(p && p.banner));
            }
            if (h) addPopup(state, h.x, h.y - 0.085, '⚡ COUNTER FINISH!', '#ffe85c', 1.24);
            triggerActionSlowMo(state, 0.56, 0.48);
            if (Audio && Audio.swordSwing) Audio.swordSwing();
            pf.phase = 'counter';
            pf.timer = (pf.counterTimer != null ? pf.counterTimer : 0.70) - overflow;
            if (pf.timer <= 0) {
              state.pendingBlockFinisher = null;
              fm.finishingFromBlock = false;
              finishMonsterWithFinisher(state, fm, { wasClashed: true, ang: pf.ang });
            }
          } else {
            // Beat 3: Counter-strike connects at peak lunge!
            state.pendingBlockFinisher = null;
            fm.finishingFromBlock = false;
            finishMonsterWithFinisher(state, fm, { wasClashed: true, ang: pf.ang });
          }
        }
      }
      const ct = state && state.counterTiming;
      if (!ct || ct.resolved) return;
      if ((ct.showcaseTimer || 0) > 0) {
        ct.showcaseTimer = Math.max(0, ct.showcaseTimer - dtReal);
        if (ct.graceTimer > 0) ct.graceTimer = Math.max(0, ct.graceTimer - dtReal);
        if (ct.showcaseTimer <= 0) {
          const cm = (state.monsters || []).find((x) => x.alive && x.id === ct.monsterId) || null;
          if (cm) {
            cm.atkState = 'windup';
            cm.atkMode = 'clash';
            cm.atkTimer = ct.duration + ct.leadInTimer;
            cm.atkDuration = ct.duration + ct.leadInTimer;
            if (cm.isBoss && setBossPose) setBossPose(cm, 'atk', ct.duration + ct.leadInTimer + 0.35, true);
          }
        }
        return;
      }
      if (ct.graceTimer > 0) ct.graceTimer = Math.max(0, ct.graceTimer - simDt);
      if ((ct.leadInTimer || 0) > 0) {
        ct.leadInTimer = Math.max(0, ct.leadInTimer - simDt);
        return;
      }
      if (ct.tutorialPause && ct.tutorialPausedInSweet) {
        return;
      }
      ct.progress = Math.min(1, ct.progress + simDt / Math.max(0.25, ct.duration));
      const sweetMid = (ct.sweetStart + ct.sweetEnd) * 0.5;
      if (ct.tutorialPause && ct.progress >= sweetMid) {
        ct.progress = sweetMid;
        ct.tutorialPausedInSweet = true;
        return;
      }
      if (ct.autoBlock && ct.progress >= sweetMid) {
        if (state.hero && (state.hero.autoBlockCharges || 0) > 0) {
          state.hero.autoBlockCharges -= 1;
        }
        resolveCounterTiming(state, 'nice');
        return;
      }
      if (ct.progress >= 1) {
        resolveCounterTiming(state, 'miss');
      }
    }

    function applyChargedHit(state, m, opts = {}) {
      const h = state.hero;
      // Player is actively swinging at a charged monster: clear spawn/post-modal grace shields!
      if ((h.thinkingShieldTimer || 0) > 0) h.thinkingShieldTimer = 0;
      if ((h.safeSpawnTimer || 0) > 0) h.safeSpawnTimer = 0;
      ensureDuelSpacing(state, m, { instant: true, pullCloser: true });
      const ang = Math.atan2(m.y - h.y, m.x - h.x);
      const nf = m.x >= h.x ? 1 : -1;
      if (nf !== h.facing) {
        h.facing = nf;
        h.turnSquish = 0.7;
      }
      if (m.atkState && m.atkState !== 'idle') {
        cancelMonsterAttack(m);
        clearClashPopups(state);
      }
      m.pendingClashTimer = 0;

      const currentCount = m.targetValue || 1;
      const finalCallout =
        Array.isArray(m.hitCallouts) && m.hitCallouts.length > 0
          ? m.hitCallouts[m.hitCallouts.length - 1]
          : null;

      // Fast-path 1: Sliver Finish (1 quick follow-up HIT! after a missed counter)
      if (m.sliverFinish) {
        return finishMonsterWithFinisher(state, m, Object.assign({ ang, currentCount, finalCallout }, opts));
      }

      // ================= CO-OP AUTHORITATIVE SEAL HIT ROUTING =================
      const Coop = typeof window !== 'undefined' ? window.StarlightCoop : null;
      const inCoop = !!(Coop && Coop.isInCoop && Coop.isInCoop());
      if (inCoop && !(opts && opts.fromCoopSeal)) {
        m.charged = false;
        m.pausedProblem = null;
        m.pausedProblemKey = null;
        m.pausedState = null;
        m.hitsDone = 1;
        state.engagedMonsterId = null;
        addClassHitVfx(state, getActiveHeroClass().id, h.x, h.y, m.x, m.y, ang, true);
        spawnSparkles(state, m.x, m.y, opts.color || '#ffe85c', 20, 0.12);
        Audio.skillBlast('strike');
        triggerPetBattleAssist(state, m, true);
        Coop.sendMonsterHit({
          monsterUid: m.coopUid || String(m.id),
          monsterType: m.type,
          isBoss: !!m.isBoss,
          bossPhase: m.bossPhase || 0,
          totalSeals: m.sealsTotal || 1,
        });
        return {
          hit: true,
          isFinisher: true,
          clashed: false,
          coopSent: true,
          currentCount,
          hitsDone: 1,
          hitsTotal: 1,
          monster: m,
        };
      }

      // ================= MANUAL 3-5 TAP COMBO, CHUNKY BIOME SKILLS & SURPRISE COUNTER-BLOCK =================
      const bossMaxP = m.bossMaxPhases || 3;
      const isSkillStrike = !!opts.label;
      const totalHits = Math.max(1, Number(m.hitsTotal) || 1);
      const skillChunk = Number(opts.skillHits) > 0 ? Math.round(Number(opts.skillHits)) : 0;
      const nextHitNum = skillChunk > 0
        ? Math.min(totalHits, (m.hitsDone || 0) + skillChunk)
        : isSkillStrike
        ? totalHits
        : Math.min(totalHits, (m.hitsDone || 0) + 1);
      const isFinalTap = nextHitNum >= totalHits;

      // Fast-path 4: Prism Beam stun skips fight-back cleanly on completing hits (and applies 3s stun on partial hits)!
      if (opts.skipFightBack) {
        m.stunTimer = Math.max(m.stunTimer || 0, 3.0);
        if (isFinalTap) {
          m.hitsDone = nextHitNum;
          if (!m.isBoss) {
            const round = m.monsterRound || 1;
            const maxRounds = m.monsterMaxRounds || 1;
            if (round >= maxRounds) {
              return finishMonsterWithFinisher(state, m, Object.assign({ ang, currentCount, finalCallout }, opts));
            }
            m.monsterRound = round + 1;
            m.hp = Math.max(1, Math.round(m.maxHp * 0.5));
            m.charged = false;
            m.stunTimer = Math.max(m.stunTimer || 0, 3.0);
            state.engagedMonsterId = null;
            state.round2DuelMobId = m.id;
            setEncounterHold(state);
            triggerActionSlowMo(state, 0.44, 0.48);
            addPopup(state, m.x, m.y - 0.07, '💎 STUNNED! Safe Hit · ROUND 2!', '#d48aff', 1.3);
            return { hit: true, isFinisher: false, skippedFightBack: true, currentCount, hitsDone: nextHitNum, hitsTotal: totalHits, monster: m };
          }
          if ((m.bossPhase || 1) >= bossMaxP) {
            return finishMonsterWithFinisher(state, m, Object.assign({ ang, currentCount, finalCallout }, opts));
          }
          const roundRes = advanceBossRound(state, m, Object.assign({ currentCount, callout: finalCallout, ang, skipFightBack: true }, opts));
          m.stunTimer = Math.max(m.stunTimer || 0, 3.0);
          return roundRes;
        }
      }

      m.hitsDone = nextHitNum;

      const heroCls = getActiveHeroClass();
      const swordSpk =
        typeof window !== 'undefined' && window.StarlightShop
          ? window.StarlightShop.getEquippedVisuals().sword
          : null;
      const biomeHitCol = getBiomeHitColor ? getBiomeHitColor(state.biomeId) : '#fff099';
      const hitSpkColor = opts.color || (swordSpk && swordSpk.sparkle) || biomeHitCol;

      // Chunky Biome Skill partial hit (leaves monster charged for follow-up hits or Finisher!)
      if (skillChunk > 0 && !isFinalTap) {
        scheduleMonsterImpact(state, m, {
          delay: 0.16,
          hitFlash: 0.22,
          hitSquash: 0.28,
          hitTilt: -0.26 * (m.x >= h.x ? -1 : 1),
          recoilHop: 0.024,
          hitStop: 0.028,
          shakeAmp: 4.2,
          shakeDur: 0.14,
          sparkleColor: hitSpkColor,
          sparkleCount: 18,
          sparkleSpeed: 0.10,
          hitPopStep: 2,
        });
        if (!opts.skipDefaultSlash) {
          addClassHitVfx(state, heroCls.id, h.x, h.y, m.x, m.y, ang, true, nextHitNum);
        }
        spawnDustPuff(state, h.x, h.y, 4, 0.014);
        if (Audio.heroStrike) Audio.heroStrike(heroCls.id); else Audio.swordSwing();
        if (nextHitNum <= skillChunk) triggerPetBattleAssist(state, m, false);

        const stepCallout =
          Array.isArray(m.hitCallouts) && m.hitCallouts[nextHitNum - 1]
            ? m.hitCallouts[nextHitNum - 1]
            : Array.isArray(m.hitMilestones) && m.hitMilestones[nextHitNum - 1] != null
            ? `${m.hitMilestones[nextHitNum - 1]}!`
            : `HIT ${nextHitNum}!`;
        const prefix = opts.label ? `${opts.label} ` : '';
        addPopup(state, m.x, m.y - 0.065, `${prefix}${stepCallout}`, opts.color || '#ffe85c', 1.28);

        const hpRatio = m.isBoss
          ? ((bossMaxP - (m.bossPhase || 1) + 1 - (nextHitNum / (totalHits + 0.4))) / bossMaxP)
          : Math.max(0.20, 1 - (nextHitNum / totalHits) * 0.74);
        m.hp = Math.max(1, Math.round(m.maxHp * Math.max(0.15, hpRatio)));
        m.charged = true;
        return {
          hit: true,
          isFinisher: false,
          counterStarted: false,
          callout: stepCallout,
          currentCount,
          hitsDone: nextHitNum,
          hitsTotal: totalHits,
          monster: m,
        };
      }

      // Escalate non-final manual combo hits (Hit 1 -> Hit 2 -> ... -> Final Tap!)
      if (!isSkillStrike && !isFinalTap) {
        const visualBeat = ((nextHitNum - 1) % 3) + 1;
        const isHit2 = visualBeat >= 2;
        const slashAng = isHit2 ? ang + (h.facing >= 0 ? -0.26 : 0.26) : ang;
        const isMeleeClass = heroCls.id === 'knight' || heroCls.id === 'jade_brawler';
        setHeroMeleeDash(h, heroCls.id, m.x, m.y, !!m.isBoss);
        if (isHit2) {
          h.attackLunge = 0.24;
          h.turnSquish = 0.45;
        }
        // Delay monster white flash, squash, recoil, silk tug & impact sparks until strike/projectile ACTUALLY connects!
        const impactDelay = isMeleeClass ? 0.19 : 0.22;
        scheduleMonsterImpact(state, m, {
          delay: impactDelay,
          hitFlash: isHit2 ? 0.22 : 0.20,
          hitSquash: isHit2 ? 0.30 : 0.24,
          hitTilt: (isHit2 ? 0.28 : -0.22) * (m.x >= h.x ? -1 : 1),
          recoilHop: isHit2 ? 0.026 : 0.018,
          tugDx: (heroCls.id === 'silk_ranger' && isHit2) ? (h.x >= m.x ? 0.016 : -0.016) : 0,
          hitStop: isHit2 ? 0.032 : 0.020,
          shakeAmp: isHit2 ? 4.8 : 3.0,
          shakeDur: isHit2 ? 0.15 : 0.11,
          sparkleColor: hitSpkColor,
          sparkleCount: isHit2 ? 20 : 14,
          sparkleSpeed: isHit2 ? 0.10 : 0.085,
          hitPopStep: visualBeat,
        });

        if (!opts.skipDefaultSlash) {
          addClassHitVfx(state, heroCls.id, h.x, h.y, m.x, m.y, slashAng, isHit2, visualBeat);
        }
        spawnDustPuff(state, h.x, h.y, isHit2 ? 5 : 3, 0.014);
        if (Audio.heroStrike) Audio.heroStrike(heroCls.id); else Audio.swordSwing();
        if (nextHitNum === 1) triggerPetBattleAssist(state, m, false, { tagTeam: true });

        const stepCallout =
          Array.isArray(m.hitCallouts) && m.hitCallouts[nextHitNum - 1]
            ? m.hitCallouts[nextHitNum - 1]
            : Array.isArray(m.hitMilestones) && m.hitMilestones[nextHitNum - 1] != null
            ? `${m.hitMilestones[nextHitNum - 1]}!`
            : `HIT ${nextHitNum}!`;
        addPopup(state, m.x, m.y - 0.065, stepCallout, isHit2 ? '#ffdf6b' : '#9bf4ff', isHit2 ? 1.24 : 1.12);

        // Drop HP visibly on each combo tap
        const hpRatio = m.isBoss
          ? ((bossMaxP - (m.bossPhase || 1) + 1 - (nextHitNum / (totalHits + 0.4))) / bossMaxP)
          : Math.max(0.22, 1 - (nextHitNum / totalHits) * 0.72);
        m.hp = Math.max(1, Math.round(m.maxHp * Math.max(0.15, hpRatio)));

        // Surprise Counter-Block roll on penultimate hit (always 100% on First Battle Tutorial & Map Bosses!)
        if (nextHitNum === totalHits - 1 && !m.counterCheckedThisRound) {
          m.counterCheckedThisRound = true;
          const counterChance = getCounterBlockChance(state, m, opts);
          const roll = typeof (opts && opts.counterRoll) === 'number' ? opts.counterRoll : Math.random();
          if (roll < counterChance) {
            if (m.isBoss) {
              const isFinalBossRound = (m.bossPhase || 1) >= bossMaxP;
              const fightBackKind = isFinalBossRound ? 'strike' : (pickBossFightBackKind ? pickBossFightBackKind(m) : 'skill');
              if (fightBackKind === 'strike') {
                m.charged = false;
                addPopup(state, m.x, m.y - 0.095, '❗ Boss Counter!', '#ff9666', 1.28);
                startCounterTiming(state, m, { isBoss: true, showcaseSec: 0.90 });
                return {
                  hit: true,
                  isFinisher: false,
                  counterStarted: true,
                  bossFightBack: 'strike',
                  callout: stepCallout,
                  currentCount,
                  hitsDone: nextHitNum,
                  hitsTotal: totalHits,
                  monster: m,
                };
              }
              return advanceBossRound(state, m, Object.assign({ currentCount, callout: stepCallout, ang }, opts));
            }
            m.charged = false;
            addPopup(state, m.x, m.y - 0.095, '❗ Counter!', '#ff9666', 1.28);
            triggerActionSlowMo(state, 0.52, 0.42);
            startCounterTiming(state, m, { isBoss: false, showcaseSec: 0.85 });
            return {
              hit: true,
              isFinisher: false,
              counterStarted: true,
              callout: stepCallout,
              currentCount,
              hitsDone: nextHitNum,
              hitsTotal: totalHits,
              monster: m,
            };
          }
        }

        // Keep monster charged for the next rapid combo tap!
        m.charged = true;
        return {
          hit: true,
          isFinisher: false,
          counterStarted: false,
          callout: stepCallout,
          currentCount,
          hitsDone: nextHitNum,
          hitsTotal: totalHits,
          monster: m,
        };
      }

      // ================= FINAL TAP OR SKILL STRIKE =================
      if (isSkillStrike) {
        m.charged = false;
        scheduleMonsterImpact(state, m, {
          delay: 0.16,
          hitFlash: 0.22,
          hitSquash: 0.28,
          hitTilt: -0.26 * (m.x >= h.x ? -1 : 1),
          recoilHop: 0.024,
          hitStop: 0.030,
          shakeAmp: 4.2,
          shakeDur: 0.14,
          sparkleColor: hitSpkColor,
          sparkleCount: 18,
          sparkleSpeed: 0.10,
          hitPopStep: 2,
        });
        if (!opts.skipDefaultSlash) {
          addClassHitVfx(state, heroCls.id, h.x, h.y, m.x, m.y, ang, true);
        }
        spawnDustPuff(state, h.x, h.y, 4, 0.014);
        if (Audio.heroStrike) Audio.heroStrike(heroCls.id); else Audio.swordSwing();
        triggerPetBattleAssist(state, m, false);

        const prefix = opts.label ? `${opts.label} ` : '';
        const strikePopup = finalCallout ? `${prefix}${finalCallout}` : `${prefix}${currentCount}! 💥`;
        addPopup(state, m.x, m.y - 0.065, strikePopup, opts.color || '#ffe85c', 1.32);

        const showcaseSec = 1.15;
        triggerActionSlowMo(state, 0.72, 0.38);

        if (m.isBoss) {
          if ((m.bossPhase || 1) >= bossMaxP) {
            return finishMonsterWithFinisher(state, m, Object.assign({ ang, currentCount, finalCallout }, opts));
          }
          const fightBackKind = pickBossFightBackKind ? pickBossFightBackKind(m) : 'skill';
          if (fightBackKind === 'strike') {
            const curP = m.bossPhase || 1;
            m.hp = Math.max(1, Math.round(m.maxHp * ((bossMaxP - curP + 0.5) / bossMaxP)));
            startCounterTiming(state, m, { isBoss: true, showcaseSec });
            return { hit: true, isFinisher: false, counterStarted: true, bossFightBack: 'strike', callout: finalCallout || strikePopup, currentCount, hitsDone: totalHits, hitsTotal: totalHits, monster: m };
          }
          return advanceBossRound(state, m, Object.assign({ currentCount, callout: finalCallout, ang }, opts));
        }
        const skillCounterChance = getCounterBlockChance(state, m, opts);
        const skillRoll = typeof (opts && opts.counterRoll) === 'number' ? opts.counterRoll : Math.random();
        if (skillRoll < skillCounterChance) {
          const round = m.monsterRound || 1;
          const maxRounds = m.monsterMaxRounds || 1;
          m.hp = Math.max(1, Math.round(m.maxHp * (round >= maxRounds ? 0.25 : 0.55)));
          startCounterTiming(state, m, { isBoss: false, showcaseSec });
          return { hit: true, isFinisher: false, counterStarted: true, callout: finalCallout || strikePopup, currentCount, hitsDone: totalHits, hitsTotal: totalHits, monster: m };
        }
      }

      // Final tap on non-final Boss round -> advance Boss round
      if (m.isBoss && (m.bossPhase || 1) < bossMaxP) {
        return advanceBossRound(state, m, Object.assign({ currentCount, callout: finalCallout, ang }, opts));
      }

      // Final tap on Round 1 of a 2-round Heavy monster -> advance to Round 2 and auto-enter!
      const round = m.monsterRound || 1;
      const maxRounds = m.monsterMaxRounds || 1;
      if (!m.isBoss && round < maxRounds) {
        m.monsterRound = round + 1;
        m.hp = Math.max(1, Math.round(m.maxHp * 0.5));
        m.charged = false;
        m.engageCooldown = 0;
        state.engagedMonsterId = null;
        state.round2DuelMobId = m.id;
        state.pendingAutoEncounter = { monsterId: m.id, timer: 0.85 };
        h.finisherPoseDuration = 0.65;
        h.finisherPoseTimer = 0.65;
        spawnClassSignatureFinisher(state, heroCls.id, h, m, ang, true);
        Audio.skillBlast('strike');
        addPopup(state, m.x, m.y - 0.08, `⚡ ROUND ${m.monsterRound} READY!`, '#ffe85c', 1.3);
        return { hit: true, isFinisher: false, counterStarted: false, currentCount, hitsDone: totalHits, hitsTotal: totalHits, monster: m };
      }

      // Final tap KO -> Full Class Signature Finisher!
      return finishMonsterWithFinisher(state, m, Object.assign({ ang, currentCount, finalCallout }, opts));
    }

    function advanceBossRound(state, m, opts = {}) {
      const h = state.hero;
      const bossMaxP = m.bossMaxPhases || 3;
      const nextPhase = Math.min(bossMaxP, (m.bossPhase || 1) + 1);
      const currentCount = opts.currentCount != null ? opts.currentCount : m.targetValue || nextPhase;
      const ang = opts.ang != null ? opts.ang : Math.atan2(m.y - h.y, m.x - h.x);
      m.bossPhase = nextPhase;
      m.shieldActive = false;
      m.charged = false;
      m.clashesUsed = 0;
      cancelMonsterAttack(m);
      m.pausedProblem = null;
      m.pausedProblemKey = null;
      m.pausedState = null;
      m.hitsDone = 0;
      m.sealsBroken = 0;
      m.hp = Math.max(1, Math.round(m.maxHp * ((bossMaxP - nextPhase + 1) / bossMaxP)));
      m.hitFlash = 0.25;
      m.hitSquash = 0.3;
      m.hitTilt = -0.24 * (m.x >= h.x ? -1 : 1);
      m.recoilHop = 0.018;
      m.zHeight = Math.max(m.zHeight || 0, 0.052);
      m.engageCooldown = 4.2;
      if (!Array.isArray(state.bossSkillVfx)) state.bossSkillVfx = [];
      state.bossSkillVfx.push({
        id: nextId(),
        style: 'phase_up',
        x: m.x,
        y: m.y,
        radius: 0.135,
        color: nextPhase >= bossMaxP ? '#ff6b9d' : '#ffae38',
        life: 0.88,
        maxLife: 0.88,
        seed: nextPhase * 2.1,
      });
      const tSet = m.taunts || BOSS_TAUNTS;
      m.taunt = {
        text: nextPhase === 2 ? tSet.phase2Start : nextPhase >= bossMaxP ? 'Whoa! One more spell and my crown flies off!' : `Round ${nextPhase}/${bossMaxP} — watch out!`,
        timer: 4.5,
      };
      state.engagedMonsterId = null;
      setEncounterHold(state);
      if (!state.devSandboxBoss && typeof window !== 'undefined' && window.StarlightStorage && window.StarlightStorage.updateSection) {
        window.StarlightStorage.updateSection('resume', serializeResume(state));
      }
      state.hitStopTimer = 0.07;

      state.beams.push({ x: m.x, y: m.y, color: opts.color || (nextPhase === 2 ? '#6ee8ff' : '#ffd84d'), life: 0.78, maxLife: 0.78 });
      addBurst(state, m.x, m.y, 'shieldBreak', 0.16);
      addBurst(state, m.x, m.y, 'bounce', 0.11);
      addClassHitVfx(state, getActiveHeroClass().id, h.x, h.y, m.x, m.y, ang, true);
      spawnSparkles(state, m.x, m.y, opts.color || '#6ce2ff', 28, 0.14);
      spawnSparkles(state, m.x, m.y, '#ffe85c', 18, 0.11);
      World.triggerShake(9, 0.34);

      Audio.skillBlast('strike');
      Audio.critFanfare();
      const leadTag = opts.callout || `${currentCount}!`;
      const breakBanner = nextPhase === 2
        ? `${leadTag} 🔥 ROUND 2 — BOSS POWERS UP!`
        : nextPhase >= bossMaxP
        ? `${leadTag} ⚡ FINAL ROUND — GIVE IT EVERYTHING!`
        : `${leadTag} ⚡ ARMOR CRACKED!`;
      addPopup(state, m.x, m.y - 0.09, breakBanner, '#70f0ff', 1.45);
      state.pendingToast = nextPhase >= bossMaxP
        ? `👑 FINAL ROUND ${bossMaxP}/${bossMaxP}! Dodge the Boss skill, then cast the Mega Finisher!`
        : `👑 ROUND ${nextPhase}/${bossMaxP}! Dodge the Boss counter-attack, then cast Spell #${nextPhase}!`;

      for (let c = 0; c < 2; c++) spawnLoot(state, m.x, m.y, 'coin', 2);
      if (nextPhase === 3 && !m.midFightAppleDropped) {
        m.midFightAppleDropped = true;
        spawnLoot(state, m.x, m.y, 'apple', 30);
      }

      if (startBossCounterTurn && !(opts && (opts.skipCounterTurn || opts.skipFightBack))) {
        startBossCounterTurn(state, m, { fromRoundBreak: true });
      }
      return { hit: true, isFinisher: true, phaseTransition: true, newPhase: nextPhase, callout: leadTag, currentCount, hitsDone: m.hitsTotal, hitsTotal: m.hitsTotal, monster: m };
    }

    function performManualHit(state) {
      const h = state.hero;
      if (h.bounceArc) return { hit: false, reason: 'bouncing' };
      if (state.counterTiming && !state.counterTiming.resolved) {
        return attemptCounterTiming(state);
      }
      if (state.pendingBlockFinisher) {
        return { hit: false, reason: 'finishing' };
      }
      if (h.hitCooldown > 0) return { hit: false, reason: 'cooldown' };
      const hc = getActiveHeroClass();

      let m = getChargedMonster(state);
      if (!m) {
        const nearbyAuto = findNearestUnchargedMonster(state, hc.hitReach || 0.16);
        if (nearbyAuto && canAutoChargeMonster(state, nearbyAuto)) {
          autoChargeFromClearingPower(state, nearbyAuto);
          m = getChargedMonster(state);
        }
      }
      if (m) {
        const nextStep = ((m.hitsDone || 0) % 3) + 1;
        h.hitCooldown = 0.16;
        h.attackWindup = 0.08;
        triggerHeroAttackPose(state, HERO_ATTACK_POSE_DURATION, nextStep, {
          tx: m.x,
          ty: m.y,
          classId: hc.id,
          isBoss: !!m.isBoss,
        });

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
        h.hitCooldown = 0.42;
        triggerHeroAttackPose(state, HERO_ATTACK_POSE_DURATION);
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
      h.hitCooldown = 0.42;
      triggerHeroAttackPose(state, HERO_ATTACK_POSE_DURATION);
      const dryTx = h.x + h.facing * (hc.id === 'sunstone_artificer' ? 0.12 : 0.075);
      addClassHitVfx(state, hc.id, h.x, h.y, dryTx, h.y, h.facing > 0 ? 0 : Math.PI, false);
      spawnDustPuff(state, h.x, h.y, 2, 0.01);
      Audio.swordSwing();
      return { hit: false, drySwing: true };
    }

    function isBossDodgeActive(state) {
      if (!state) return false;
      if (getChargedMonster(state)) return false;
      if (state.boss && state.boss.alive && (state.boss.counterTurnTimer || 0) > 0) return true;
      if (Array.isArray(state.hazards) && state.hazards.length > 0) return true;
      return false;
    }

    function performClassSkill(state) {
      if (!state || !state.hero) return { ok: false, reason: 'invalid' };
      const UIRef = typeof window !== 'undefined' ? window.StarlightUI : null;
      if (UIRef && ((UIRef.isMathActive && UIRef.isMathActive()) || (UIRef.isHintOpen && UIRef.isHintOpen()))) {
        return { ok: false, reason: 'math_active' };
      }
      if ((state.counterTiming && !state.counterTiming.resolved) || state.pendingBlockFinisher || state.pendingCounterStart) {
        return { ok: false, reason: 'counter' };
      }
      if (isBossDodgeActive(state)) {
        return { ok: false, reason: 'boss_dodge' };
      }
      const h = state.hero;
      if (h.bounceArc) return { ok: false, reason: 'bouncing' };
      const hc = getActiveHeroClass();
      const sk = getClassSkill(hc.id);
      if ((h.cooldowns.class_skill || 0) > 0.05) {
        return { ok: false, reason: 'cooldown', skill: sk, remaining: h.cooldowns.class_skill };
      }
      let m = getChargedMonster(state);
      if (!m) {
        const nearbyAuto = findNearestUnchargedMonster(state, 0.28);
        if (nearbyAuto && canAutoChargeMonster(state, nearbyAuto)) {
          autoChargeFromClearingPower(state, nearbyAuto);
          m = getChargedMonster(state);
        }
      }
      const hasPausedQuestion = (state.monsters || []).some((mob) => mob.alive && mob.pausedProblem);
      const bossAlive = !!(state.boss && state.boss.alive);
      const allowWorldCrates = !m && !hasPausedQuestion && !bossAlive && !isBossDodgeActive(state);
      // Kid-friendly no-target protection: offensive class skills (TRAP, NOVA, VOLLEY, SMASH)
      // never burn their cooldown firing at empty air! Star Guard (Knight) is defensive so it always casts.
      if (hc.id !== 'knight') {
        const crateRange = hc.id === 'sunstone_artificer' ? 0.34 : hc.id === 'silk_ranger' ? 0.22 : 0.25;
        const hasNearbyCrate = allowWorldCrates && (state.crates || []).some((c) => c.alive && dist(h.x, h.y, c.x, c.y) <= crateRange);
        const hasChargedInRange = !!(m && m.alive && dist(h.x, h.y, m.x, m.y) <= 0.38);
        if (!hasChargedInRange && !hasNearbyCrate) {
          addPopup(state, h.x, h.y - 0.075, '🎯 Find a monster first — skill saved!', '#ffe878', 1.15);
          return { ok: false, reason: 'no_target', skill: sk, message: '🎯 Find a monster first — skill saved!' };
        }
      }
      if (m && m.alive) h.facing = m.x >= h.x ? 1 : -1;
      const cdMult = hc.skillCooldownMult || 1.0;
      h.cooldowns.class_skill = Number((sk.cooldown * cdMult).toFixed(2));
      applySharedSkillPause(state, 'class_skill');
      triggerHeroAttackPose(state, HERO_ATTACK_POSE_DURATION);
      const origin = getHeroVfxOrigin(hc.id, h);

      if (hc.id === 'knight') {
        // Star Guard: glowing golden star-shield bubble that stays until the monster swings,
        // then bursts into a bright Golden Counter-Spark and awards +1 bonus coin!
        h.shieldTimer = Math.max(h.shieldTimer || 0, 4.5);
        h.autoBlockCharges = Math.max(h.autoBlockCharges || 0, 1);
        h.guardFlash = 0;
        spawnSparkles(state, h.x, h.y - 0.025, '#ffe44d', 22, 0.11);
        spawnSparkles(state, h.x, h.y - 0.025, '#fff8c4', 10, 0.08);
        state.classEffects.push({ kind: 'star_guard', sx: h.x, sy: h.y - 0.03, tx: h.x, ty: h.y - 0.03, delay: 0.06, life: 0.85, maxLife: 0.85 });
        if (Audio.skillBlast) Audio.skillBlast('heal');
        if (typeof window !== 'undefined' && window.StarlightCoop && window.StarlightCoop.isInCoop && window.StarlightCoop.isInCoop()) {
          window.StarlightCoop.sendSkillRipple('star_guard', h.x, h.y);
        }
        if (allowWorldCrates) {
          state.crates.forEach((c) => {
            if (c.alive && dist(h.x, h.y, c.x, c.y) <= 0.16) damageCrate(state, c, 35);
          });
        }
        state.monsters.forEach((mob) => {
          if (!mob.alive || (m && mob.id === m.id)) return;
          const d = dist(h.x, h.y, mob.x, mob.y);
          if (d < 0.16 && d > 0.001) {
            mob.knockX = ((mob.x - h.x) / d) * 0.022;
            mob.knockY = ((mob.y - h.y) / d) * 0.022;
            mob.stunTimer = Math.max(mob.stunTimer || 0, 1.8);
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
        // Silk Trap: bright pink-and-white silk net zipping cleanly from Silk Ranger's hand
        // to tangle around the monster's feet with a playful bounce!
        h.timingSlowTimer = Math.max(h.timingSlowTimer || 0, 5.5);
        if (m) h.facing = m.x >= h.x ? 1 : -1;
        const silkOrigin = getHeroVfxOrigin('silk_ranger', h);
        const cx = m ? m.x : h.x + h.facing * 0.08;
        const cy = m ? m.y : h.y;
        state.classEffects.push({
          kind: 'silk_trap',
          sx: silkOrigin.x,
          sy: silkOrigin.y,
          tx: cx,
          ty: cy + 0.004,
          monsterId: m ? m.id : null,
          delay: 0.14,
          life: 1.25,
          maxLife: 1.25,
        });
        spawnSparkles(state, cx, cy, '#ff6fb7', 20, 0.12);
        spawnSparkles(state, cx, cy, '#fff0f8', 12, 0.09);
        if (Audio.frostDash) Audio.frostDash();
        else Audio.hintChime();
        if (typeof window !== 'undefined' && window.StarlightCoop && window.StarlightCoop.isInCoop && window.StarlightCoop.isInCoop()) {
          window.StarlightCoop.sendSkillRipple('silk_trap', cx, cy);
        }
        let slowedCount = 0;
        state.monsters.forEach((mob) => {
          if (!mob.alive) return;
          if (dist(cx, cy, mob.x, mob.y) <= 0.24 || dist(h.x, h.y, mob.x, mob.y) <= 0.24) {
            mob.slowTimer = Math.max(mob.slowTimer || 0, 5.0);
            mob.slowKind = 'web';
            mob.stunTimer = Math.max(mob.stunTimer || 0, 1.2);
            mob.recoilHop = Math.max(mob.recoilHop || 0, 0.024);
            slowedCount += 1;
          }
        });
        if (allowWorldCrates) {
          state.crates.forEach((c) => {
            if (c.alive && dist(cx, cy, c.x, c.y) <= 0.15) damageCrate(state, c, 25);
          });
        }
        // Pull nearby coins/loots cleanly straight to hero (only outside active duel/question!)
        let pulled = 0;
        if (allowWorldCrates) {
          (state.loots || []).forEach((lt) => {
            if (dist(h.x, h.y, lt.x, lt.y) <= 0.48) {
              lt.magnetized = true;
              pulled += 1;
            }
          });
        }
        if (m && dist(h.x, h.y, m.x, m.y) <= 0.25) {
          const res = applyChargedHit(state, m, {
            label: '🕸️ SILK TRAP!',
            color: '#ff8ac4',
            emote: '🕸️',
            stunSec: 1.2,
            skipDefaultSlash: true,
          });
          return Object.assign({ ok: true, classSkill: sk.id, slowedCount, pulled }, res);
        }
        addPopup(state, cx, cy - 0.06, pulled > 0 ? '🕸️ SILK TRAP! +Coins!' : '🕸️ SILK TRAP!', '#ff9ad0', 1.28);
        return { ok: true, classSkill: sk.id, slowedCount, pulled, hit: false };
      }

      if (hc.id === 'astral_mystic') {
        // Portal Nova: swirling mini starry portal (scaled-down vfx_constellation_sigil.webp) raining tiny
        // shooting stars; widens the Gold Block zone AND gently slows the Gold Block timing bar!
        h.timingWideTimer = Math.max(h.timingWideTimer || 0, 5.5);
        h.timingGentleSlowTimer = Math.max(h.timingGentleSlowTimer || 0, 5.5);
        const Assets = typeof window !== 'undefined' ? window.StarlightAssets : null;
        if (Assets && !Assets.get('vfx_constellation_sigil') && Assets.loadKeys) {
          Assets.loadKeys(['vfx_constellation_sigil']);
        }
        const novaTx = m ? m.x : h.x + h.facing * 0.11;
        const novaTy = m ? m.y + 0.004 : h.y + 0.004;
        const rainStars = Array.from({ length: 7 }, (_, i) => ({
          ox: (i - 3) * 14 + ((i % 2) ? 5 : -4),
          oy: ((i % 3) - 1) * 7,
          delayU: i * 0.08,
          gold: i % 2 === 0,
          sz: 6.5 + (i % 3) * 1.6,
        }));
        state.classEffects.push({
          kind: 'portal_nova',
          sx: origin.x,
          sy: origin.y,
          tx: novaTx,
          ty: novaTy,
          stars: rainStars,
          delay: 0.10,
          life: 1.08,
          maxLife: 1.08,
        });
        spawnSparkles(state, novaTx, novaTy - 0.02, '#ffe066', 20, 0.12);
        spawnSparkles(state, novaTx, novaTy - 0.02, '#c894ff', 14, 0.10);
        World.triggerShake(5, 0.22);
        if (Audio.prismBeam) Audio.prismBeam();
        else Audio.skillBlast('strike');
        if (allowWorldCrates) {
          state.crates.forEach((c) => {
            if (c.alive && dist(h.x, h.y, c.x, c.y) <= 0.24) damageCrate(state, c, 50);
          });
        }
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
        // Star Volley: shoulder cannon fires 3 mini golden sun-rockets into the monster while
        // warm golden-pink sparkles rise around Sunstone Artificer to highlight his +15% HP heal!
        const healAmt = Math.max(10, Math.round((h.maxHp || 120) * 0.15));
        h.sunHealGlowTimer = 1.10;
        const hpBeforeVolley = h.hp;
        h.hp = Math.min(h.maxHp, h.hp + healAmt);
        const actualVolleyHeal = Math.max(0, Math.round(h.hp - hpBeforeVolley));
        if (actualVolleyHeal > 0) {
          addPopup(state, h.x, h.y - 0.10, `💖 +${actualVolleyHeal} HP!`, '#ff96cc', 1.22);
        }
        // Rising warm golden-pink sparkles around hero
        for (let sp = 0; sp < 14; sp++) {
          state.particles.push({
            x: h.x + (Math.random() - 0.5) * 0.042,
            y: h.y - 0.01 - Math.random() * 0.02,
            vx: (Math.random() - 0.5) * 0.018,
            vy: -0.045 - Math.random() * 0.045,
            color: sp % 2 === 0 ? '#ff82c4' : '#ffe45c',
            size: 4.5 + Math.random() * 3.2,
            life: 0.72 + Math.random() * 0.35,
            maxLife: 1.05,
          });
        }
        const targets = [];
        if (m) targets.push({ x: m.x, y: m.y, kind: 'monster', ref: m });
        if (allowWorldCrates) {
          state.crates.forEach((c) => {
            if (c.alive && dist(h.x, h.y, c.x, c.y) <= 0.34) {
              targets.push({ x: c.x, y: c.y, kind: 'crate', ref: c });
            }
          });
        }
        if (targets.length === 0) {
          targets.push({ x: h.x + h.facing * 0.22, y: h.y - 0.015, kind: 'air' });
        }
        if (m) h.facing = m.x >= h.x ? 1 : -1;
        // Launch directly from Sunstone Artificer's shoulder cannon!
        const cannonX = h.x + h.facing * 0.022;
        const cannonY = h.y - 0.056;
        const arcDirs = [-1, 0, 1];
        for (let i = 0; i < 3; i++) {
          const tgt = targets[i % targets.length];
          state.classEffects.push({
            kind: 'star_volley',
            sx: cannonX,
            sy: cannonY,
            tx: tgt.x + (i - 1) * 0.008,
            ty: tgt.y - 0.022 + (i - 1) * 0.008,
            arcDir: arcDirs[i],
            rocketIndex: i,
            delay: 0.09 + i * 0.07,
            life: 0.64,
            maxLife: 0.64,
          });
          if (tgt.kind === 'crate' && tgt.ref && tgt.ref.alive) {
            damageCrate(state, tgt.ref, 50);
          }
        }
        spawnSparkles(state, cannonX, cannonY, '#ffb838', 16, 0.10);
        World.triggerShake(5, 0.2);
        if (Audio.skillBlast) Audio.skillBlast('strike');
        if (m) {
          const res = applyChargedHit(state, m, {
            label: '🌟 STAR VOLLEY!',
            color: '#ffb838',
            emote: '🌟',
            knockScale: 0.014,
            skipDefaultSlash: true,
          });
          return Object.assign({ ok: true, classSkill: sk.id, healedAmount: actualVolleyHeal }, res);
        }
        addPopup(state, h.x, h.y - 0.065, '🌟 STAR VOLLEY!', '#ffb838', 1.3);
        return { ok: true, classSkill: sk.id, healedAmount: actualVolleyHeal, hit: false };
      }

      // Jade Brawler: Titan Smash — stamps a smaller, punchy version of vfx_emerald_crater.webp
      // under the monster with bouncing pebbles so it feels like a mini version of his Finisher!
      h.timingWideTimer = Math.max(h.timingWideTimer || 0, 5.5);
      const AssetsJB = typeof window !== 'undefined' ? window.StarlightAssets : null;
      if (AssetsJB && !AssetsJB.get('vfx_emerald_crater') && AssetsJB.loadKeys) {
        AssetsJB.loadKeys(['vfx_emerald_crater']);
      }
      const smashTx = m ? m.x : h.x + h.facing * 0.06;
      const smashTy = m ? m.y + 0.004 : h.y + 0.004;
      const smashPebbles = [-0.95, -0.62, -0.28, 0.08, 0.42, 0.74, 1.0].map((dx, i) => ({
        vx: dx * (38 + (i % 3) * 12),
        vy: -(34 + (i % 4) * 11),
        sz: 4.0 + (i % 3) * 1.8,
        emerald: i % 2 === 1,
        rot: i * 0.95,
      }));
      state.classEffects.push({
        kind: 'titan_smash',
        sx: origin.x,
        sy: origin.y,
        tx: smashTx,
        ty: smashTy,
        pebbles: smashPebbles,
        delay: 0.11,
        life: 1.06,
        maxLife: 1.06,
      });
      spawnSparkles(state, smashTx, smashTy - 0.01, '#56e88d', 24, 0.13);
      World.triggerShake(11, 0.34);
      if (Audio.meteorCrash) Audio.meteorCrash();
      else Audio.skillBlast('bash');
      if (allowWorldCrates) {
        state.crates.forEach((c) => {
          if (c.alive && dist(h.x, h.y, c.x, c.y) <= 0.24) damageCrate(state, c, 50);
        });
      }
      state.monsters.forEach((mob) => {
        if (!mob.alive || (m && mob.id === m.id)) return;
        const d = dist(h.x, h.y, mob.x, mob.y);
        if (d < 0.23 && d > 0.001) {
          mob.knockX = ((mob.x - h.x) / d) * 0.032;
          mob.knockY = ((mob.y - h.y) / d) * 0.032;
          mob.stunTimer = Math.max(mob.stunTimer || 0, 1.8);
        }
      });
      if (m && dist(h.x, h.y, m.x, m.y) <= 0.26) {
        m.dizzyTimer = Math.max(m.dizzyTimer || 0, 4.5);
        const res = applyChargedHit(state, m, {
          label: '💥 TITAN SMASH!',
          color: '#56e88d',
          emote: '💥',
          stunSec: 1.5,
          knockScale: 0.018,
          skipDefaultSlash: true,
        });
        return Object.assign({ ok: true, classSkill: sk.id }, res);
      }
      addPopup(state, h.x, h.y - 0.065, '💥 TITAN SMASH!', '#56e88d', 1.35);
      return { ok: true, classSkill: sk.id, hit: false };
    }

    function performActionSkill(state, skillId) {
      const UIRef = typeof window !== 'undefined' ? window.StarlightUI : null;
      if (UIRef && ((UIRef.isMathActive && UIRef.isMathActive()) || (UIRef.isHintOpen && UIRef.isHintOpen()))) {
        return { ok: false, reason: 'math_active' };
      }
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
      if ((state && state.counterTiming && !state.counterTiming.resolved) || (state && state.pendingBlockFinisher) || (state && state.pendingCounterStart)) {
        return { ok: false, reason: 'counter' };
      }
      if (isBossDodgeActive(state)) {
        return { ok: false, reason: 'boss_dodge' };
      }

      let m = getChargedMonster(state);
      if (!m) {
        const nearbyAuto = findNearestUnchargedMonster(state, 0.28);
        if (nearbyAuto && canAutoChargeMonster(state, nearbyAuto)) {
          autoChargeFromClearingPower(state, nearbyAuto);
          m = getChargedMonster(state);
        }
      }
      const hasPausedQuestion = (state.monsters || []).some((mob) => mob.alive && mob.pausedProblem);
      const allowActionCrates = !m && !hasPausedQuestion && !(state.boss && state.boss.alive) && !isBossDodgeActive(state);
      // Kid-friendly no-target protection: never waste FROST / SPIN / BEAM / METEOR cooldown on empty air!
      const actionCrateRange = skillId === 'prism_beam' ? 0.36 : skillId === 'star_whirlwind' ? 0.22 : 0.26;
      const hasActionCrate = allowActionCrates && (state.crates || []).some((c) => c.alive && dist(h.x, h.y, c.x, c.y) <= actionCrateRange);
      const hasSpinMob = skillId === 'star_whirlwind' && (state.monsters || []).some((mob) => mob.alive && dist(h.x, h.y, mob.x, mob.y) <= 0.22);
      if (!m && !hasActionCrate && !hasSpinMob) {
        addPopup(state, h.x, h.y - 0.075, '🎯 Find a monster first — skill saved!', '#ffe878', 1.15);
        return { ok: false, reason: 'no_target', skill: sk, message: '🎯 Find a monster first — skill saved!' };
      }
      if (m && m.alive) h.facing = m.x >= h.x ? 1 : -1;

      const cdMult = (getActiveHeroClass().skillCooldownMult) || 1.0;
      h.cooldowns[skillId] = Number((sk.cooldown * cdMult).toFixed(2));
      applySharedSkillPause(state, skillId);
      triggerHeroAttackPose(state, HERO_ATTACK_POSE_DURATION);

      if (skillId === 'frost_dash') {
        const startX = h.x;
        const startY = h.y;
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
          if (allowActionCrates) {
            state.crates.forEach((c) => {
              if (c.alive && dist(h.x, h.y, c.x, c.y) <= 0.085) damageCrate(state, c, 25);
            });
          }
        }
        // Pure icy-blue Frost Dash streak + crystal burst (consistent biome colour across all 5 heroes!)
        state.classEffects.push({
          kind: 'frost_dash',
          sx: startX,
          sy: startY - 0.024,
          tx: m ? m.x : h.x,
          ty: (m ? m.y : h.y) - 0.024,
          delay: 0.08,
          life: 0.72,
          maxLife: 0.72,
        });
        // Chill nearby critters along the frost trail
        state.monsters.forEach((mob) => {
          if (mob.alive && dist(h.x, h.y, mob.x, mob.y) <= 0.16) {
            mob.slowTimer = Math.max(mob.slowTimer || 0, 5.0);
            mob.slowKind = 'frost';
          }
        });
        if (Audio.frostDash) Audio.frostDash();
        else Audio.skillBlast('strike');
        if (m) {
          m.slowTimer = Math.max(m.slowTimer || 0, 5.0);
          m.slowKind = 'frost';
          h.timingSlowTimer = Math.max(h.timingSlowTimer || 0, 5.5);
          if (m.isBoss) {
            awardCoins(state, 2, 'skill');
            World.triggerShake(7, 0.25);
          }
          const res = applyChargedHit(state, m, {
            skillHits: 2,
            label: '❄️ FROST CHILL!',
            color: '#78f0ff',
            emote: '❄️',
            stunSec: 1.4,
            knockScale: 0.012,
            skipDefaultSlash: true,
            finisherStyle: { key: 'strike', title: '❄️ GLACIAL FROST FINISHER!', color: '#78f0ff', beam: '#78f0ff' },
          });
          return Object.assign({ ok: true, skillId, bonusCoins: m.isBoss ? 2 : 0 }, res);
        }
        addPopup(state, h.x, h.y - 0.06, '❄️ FROST DASH!', '#7ef0ff', 1.25);
        return { ok: true, skillId, hit: false };
      }

      if (skillId === 'star_whirlwind') {
        // Pure biome colour (golden-and-cyan star tornado with trailing sparkles across all 5 heroes!)
        // Beat 1 (0–0.14s): clean hero _atk pose wind-up BEFORE tornado erupts!
        triggerHeroAttackPose(state, 0.82);
        h.spinTimer = 0.86;
        h.zHeight = Math.max(h.zHeight, 0.026);
        state.classEffects.push({
          kind: 'star_whirlwind',
          sx: h.x,
          sy: h.y,
          tx: h.x,
          ty: h.y,
          delay: 0.14,
          life: 0.84,
          maxLife: 0.84,
        });
        spawnSparkles(state, h.x, h.y - 0.02, '#ffe44d', 22, 0.14);
        spawnSparkles(state, h.x, h.y - 0.02, '#4ce8ff', 20, 0.13);
        World.triggerShake(5, 0.22);
        if (Audio.whirlwind) Audio.whirlwind();
        else Audio.skillBlast('bash');

        // Smash all nearby crates cleanly in one 360° whirlwind (only outside active duel/question/boss!)
        if (allowActionCrates) {
          state.crates.forEach((c) => {
            if (c.alive && dist(h.x, h.y, c.x, c.y) <= 0.20) damageCrate(state, c, 50);
          });
        }
        // Gently bounce any uncharged nearby critters back playfully
        state.monsters.forEach((mob) => {
          if (!mob.alive || (m && mob.id === m.id)) return;
          const d = dist(h.x, h.y, mob.x, mob.y);
          if (d < 0.20 && d > 0.001) {
            mob.knockX = ((mob.x - h.x) / d) * 0.026;
            mob.knockY = ((mob.y - h.y) / d) * 0.026;
            mob.stunTimer = Math.max(mob.stunTimer || 0, 1.1);
          }
        });

        if (m) {
          h.timingWideTimer = Math.max(h.timingWideTimer || 0, 5.5);
          awardCoins(state, 3, 'skill');
          addPopup(state, h.x, h.y - 0.075, '🌪️ +3🪙 Spin Bonus!', '#ffe866', 1.18);
          const res = applyChargedHit(state, m, {
            skillHits: 2,
            label: '🌪️ SPIN!',
            color: '#ffe45c',
            emote: '💫',
            stunSec: 1.0,
            knockScale: 0.015,
            skipDefaultSlash: true,
            finisherStyle: { key: 'rainbow', title: '🌪️ STARLIGHT TORNADO FINISHER!', color: '#ffe45c', beam: '#4ce8ff' },
          });
          return Object.assign({ ok: true, skillId, bonusCoins: 3 }, res);
        }
        addPopup(state, h.x, h.y - 0.065, '🌪️ STAR WHIRLWIND!', '#ffe45c', 1.28);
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
          delay: 0.15,
          life: 0.90,
          maxLife: 0.90,
        });
        addBurst(state, tx, ty, 'strike', 0.14);
        spawnSparkles(state, tx, ty, '#e0a3ff', 24, 0.13);
        spawnSparkles(state, beamOrigin.x, beamOrigin.y, '#78e8ff', 10, 0.07);
        World.triggerShake(6, 0.24);
        if (Audio.prismBeam) Audio.prismBeam();
        else Audio.skillBlast('strike');

        if (allowActionCrates) {
          state.crates.forEach((c) => {
            if (!c.alive) return;
            const dLine = dist(c.x, c.y, tx, ty);
            const dMid = dist(c.x, c.y, (h.x + tx) * 0.5, (h.y + ty) * 0.5);
            if (dLine <= 0.11 || dMid <= 0.1) damageCrate(state, c, 35);
          });
        }

        if (m) {
          if (m.isBoss) {
            awardCoins(state, 2, 'skill');
            World.triggerShake(8, 0.28);
          }
          const res = applyChargedHit(state, m, {
            skillHits: 2,
            skipFightBack: true,
            label: '💎 STUN BEAM!',
            color: '#e29eff',
            emote: '✨',
            knockScale: 0.014,
            skipDefaultSlash: true,
            finisherStyle: { key: 'strike', title: '💎 PRISM SNIPER FINISHER!', color: '#e29eff', beam: '#d48aff' },
          });
          return Object.assign({ ok: true, skillId, bonusCoins: m.isBoss ? 2 : 0 }, res);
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
            delay: 0.14 + i * 0.05,
            life: 0.88 + i * 0.08,
            maxLife: 0.88 + i * 0.08,
            color: i % 2 === 1 ? '#ffe45c' : '#ff8c38',
          });
        }
        // Soften flat orange ground circle into a jagged, hand-painted fiery ember-ring burst!
        state.classEffects.push({
          kind: 'meteor_ember',
          sx: tx,
          sy: ty + 0.005,
          tx,
          ty: ty + 0.005,
          delay: 0.14,
          life: 0.96,
          maxLife: 0.96,
        });
        spawnSparkles(state, tx, ty, '#ff9c38', 36, 0.18);
        spawnSparkles(state, tx, ty, '#ffe85c', 26, 0.14);
        World.triggerShake(13, 0.44);
        if (Audio.meteorCrash) Audio.meteorCrash();
        else Audio.skillBlast('bash');
        Audio.critFanfare();

        if (allowActionCrates) {
          state.crates.forEach((c) => {
            if (c.alive && dist(tx, ty, c.x, c.y) <= 0.25) damageCrate(state, c, 50);
          });
        }

        if (m) {
          if (m.isBoss) {
            awardCoins(state, 3, 'skill');
            World.triggerShake(14, 0.46);
            addPopup(state, h.x, h.y - 0.08, '☄️ Boss Meteor +3🪙!', '#ffe45c', 1.2);
          }
          const res = applyChargedHit(state, m, {
            skillHits: m.isBoss ? 2 : 3,
            label: m.isBoss ? '☄️ MEGA METEOR!' : '☄️ METEOR KO!',
            color: '#ffae38',
            emote: '🔥',
            stunSec: 1.8,
            knockScale: 0.018,
            skipDefaultSlash: true,
            finisherStyle: { key: 'bash', title: '☄️ DRAGON METEOR FINISHER!', color: '#ffae38', beam: '#ff8c38' },
          });
          return Object.assign({ ok: true, skillId, bonusCoins: m.isBoss ? 3 : 0 }, res);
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
      const hpBeforeHeal = h.hp;
      h.hp = Math.min(h.maxHp, h.hp + healAmt);
      const actualHeal = Math.max(0, Math.round(h.hp - hpBeforeHeal));
      h.shieldTimer = isCrit ? 8.0 : 6.0;
      h.healCastTimer = 1.05;
      h.cooldowns.heal = h.maxCooldowns.heal;
      // Bright floating pink-and-red hearts + warm golden sparkles (pure biome colours across all heroes!)
      const heartColors = ['#ff4769', '#ff6eb4', '#ff92c8', '#ff5277'];
      for (let i = 0; i < 14; i++) {
        state.particles.push({
          x: h.x + (Math.random() - 0.5) * 0.056,
          y: h.y - 0.008 - Math.random() * 0.024,
          vx: (Math.random() - 0.5) * 0.022,
          vy: -0.048 - Math.random() * 0.046,
          color: heartColors[i % heartColors.length],
          size: 5.5 + Math.random() * 3.5,
          life: 0.72 + Math.random() * 0.35,
          maxLife: 1.05,
          heart: true,
        });
      }
      spawnSparkles(state, h.x, h.y - 0.02, '#ffe46b', 18, 0.09);
      addPopup(
        state,
        h.x,
        h.y - 0.07,
        actualHeal > 0 ? `💖 +${actualHeal} HP!` : '🛡️ Full HP! Golden Shield!',
        actualHeal > 0 ? '#ff88c2' : '#ffe866',
        1.3
      );
      Audio.skillBlast('heal');
      if (typeof window !== 'undefined' && window.StarlightCoop && window.StarlightCoop.isInCoop && window.StarlightCoop.isInCoop()) {
        window.StarlightCoop.sendSkillRipple('heal', h.x, h.y);
      }
    }

    function addPopup(state, x, y, text, color, scale = 1.0, opts) {
      const options = opts || {};
      const isBanner = !!options.banner;
      const delay = Math.max(0, Number(options.delay) || 0);
      const life = Number(options.life) > 0 ? Number(options.life) : (isBanner ? 1.35 : 1.15);
      if (options.coalesceKey) {
        const existing = (state.popups || []).find(
          (p) => p.coalesceKey === options.coalesceKey && p.life > 0.45 && (p.delay || 0) <= 0
        );
        if (existing) {
          existing.coinAmount = (existing.coinAmount || 0) + (options.coinAmount || 0);
          existing.text = options.formatCoalesced
            ? options.formatCoalesced(existing.coinAmount)
            : text;
          existing.x = x;
          existing.y = y;
          existing.life = Math.max(existing.life, life);
          existing.maxLife = Math.max(existing.maxLife, life);
          return;
        }
      }
      if (!Array.isArray(state.popups)) state.popups = [];
      const MAX_ACTIVE_POPUPS = delay > 0 ? 5 : 3;
      while (state.popups.length >= MAX_ACTIVE_POPUPS) {
        const evictIdx = state.popups.findIndex((p) => !p.banner && (p.delay || 0) <= 0);
        if (evictIdx < 0 && delay > 0) break;
        state.popups.splice(evictIdx >= 0 ? evictIdx : 0, 1);
      }
      // Stack simultaneous popups in distinct vertical lanes so win/coin breakdowns never overlap.
      const near = state.popups.filter((p) => Math.abs(p.x - x) < 0.14 && p.life > 0.25 && Math.abs((p.delay || 0) - delay) < 0.25).length;
      const laneY = y - Math.min(near, 3) * 0.044;
      state.popups.push({
        x,
        y: laneY,
        vy: options.preferHigh ? -0.028 : -0.022,
        text,
        color: color || '#ffffff',
        scale,
        banner: isBanner,
        preferHigh: !!options.preferHigh,
        delay,
        life,
        maxLife: life,
        coalesceKey: options.coalesceKey || null,
        coinAmount: options.coinAmount || 0,
      });
    }

    function addSlash(state, x, y, angle, radius, isRainbow, isBig, opts) {
      const o = opts || {};
      state.slashes.push({
        x,
        y,
        tx: typeof o.tx === 'number' ? o.tx : null,
        ty: typeof o.ty === 'number' ? o.ty : null,
        angle,
        radius,
        swingDir: o.swingDir === -1 ? -1 : 1,
        comboStep: Math.max(1, Math.min(3, Number(o.comboStep) || (isBig ? 3 : 1))),
        isRainbow: !!isRainbow,
        isBig: !!isBig,
        delay: o.delay != null ? o.delay : 0.13,
        life: isBig ? 0.76 : 0.58,
        maxLife: isBig ? 0.76 : 0.58,
      });
    }

    function addBurst(state, x, y, kind, radius) {
      const evo = state && state.hero && data && data.getHeroEvolution
        ? data.getHeroEvolution(state.hero.level || 1)
        : null;
      const vfxScale = evo && kind !== 'heal' ? (evo.vfxScale || 1) : 1;
      state.bursts.push({
        x,
        y,
        kind,
        radius: radius * vfxScale,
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
      const delay = Math.max(0, Number(opts && opts.delay) || 0);
      const startZ = Number(opts && opts.zHeight) > 0 ? Number(opts.zHeight) : 0.028;
      state.loots.push({
        id: nextId(),
        kind,
        value,
        credited: !!(opts && opts.credited),
        delay,
        x,
        y,
        tx,
        ty,
        popT: 0,
        zHeight: startZ,
        life: 30,
        magnetized: false,
      });
    }

    function killMonster(state, m, bonusOpts) {
      m.alive = false;
      m.charged = false;
      m.pausedProblem = null;
      m.pausedProblemKey = null;
      m.pausedState = null;
      state.hero.defeatedCount += 1;
      ensureSessionStats(state).monstersDefeated += 1;
      ensureStageStats(state).critters += 1;

      const hasAutoChargeNext = (state.monsters || []).some((other) => other.id !== m.id && canAutoChargeMonster(state, other));
      if (!hasAutoChargeNext) {
        setEncounterHold(state);
      }
      const totalInStage = (state.monsters || []).length;
      const aliveAfter = (state.monsters || []).filter((x) => x.alive).length;
      if (hasAutoChargeNext && !m.isBoss && isClearingStarPowerActive(state)) {
        const cueDelay = Math.max(0, Number(bonusOpts && bonusOpts.rewardDelay) || 0);
        addPopup(
          state,
          state.hero.x,
          state.hero.y - 0.11,
          '⚡ STAR POWER! Keep fighting!',
          '#ffe97d',
          1.05,
          cueDelay > 0 ? { delay: cueDelay + 0.12 } : undefined
        );
      }
      const defeatedInStage = Math.max(0, totalInStage - aliveAfter);
      const feverMult = state.hero.feverTimer > 0 ? 2 : 1;
      const goldenMult = m.isGoldenWanted ? 2 : 1;
      const rawBaseCoins = Math.max(1, Math.round(m.coins || 4));
      const baseCoins = Math.max(1, Math.round(rawBaseCoins * feverMult * goldenMult));
      const stolenCount = m.stolenCoins > 0 ? Math.min(5, m.stolenCoins) : 0;
      const rawStolenCoins = stolenCount * 2;
      const stolenCoins = rawStolenCoins * feverMult;
      m.stolenCoins = 0;
      const swordCoins = Math.max(0, Math.round((bonusOpts && bonusOpts.swordBonus) || 0));
      const petCoins = Math.max(0, Math.round((bonusOpts && bonusOpts.petBonus) || 0));
      const cardCoins = Math.max(0, Math.round((bonusOpts && bonusOpts.cardBonus) || 0));
      const classCoins = Math.max(0, Math.round((bonusOpts && bonusOpts.classBonus) || 0));
      const totalDefeatCoins = baseCoins + stolenCoins + swordCoins + petCoins + cardCoins + classCoins;

      // Credit exact integer coins immediately so Coin HUD reconciles 1:1 with
      // the single reward breakdown popup; spawn visual-only orbs for the shower.
      const rewardDelay = Math.max(0, Number(bonusOpts && bonusOpts.rewardDelay) || 0);
      const fromFinisher = !!(bonusOpts && bonusOpts.fromFinisher);
      const lootStartY = fromFinisher ? m.y - 0.025 : m.y;
      const lootOpts = rewardDelay > 0 ? { credited: true, delay: rewardDelay, zHeight: 0.055 } : { credited: true };
      awardCoins(state, totalDefeatCoins, 'monster');
      const orbCount = Math.min(10, m.isBoss ? 8 : Math.max(3, Math.min(6, Math.ceil(totalDefeatCoins / 3))));
      for (let i = 0; i < orbCount; i++) {
        spawnLoot(state, m.x, lootStartY, 'coin', 0, lootOpts);
      }
      // Show exact mathematically true equation (base × multiplier before adding flat gear/pet/card bonuses)
      const baseTerm = goldenMult > 1 && feverMult > 1
        ? `${rawBaseCoins}×2⭐×2🌈`
        : goldenMult > 1
        ? `${rawBaseCoins}×2⭐`
        : feverMult > 1
        ? `${rawBaseCoins}×2🌈`
        : `${rawBaseCoins}`;
      const partsList = [baseTerm];
      if (stolenCoins > 0) partsList.push(feverMult > 1 ? `${rawStolenCoins}×2🌈💰` : `${rawStolenCoins}💰`);
      if (swordCoins > 0) partsList.push(`${swordCoins}⚔️`);
      if (petCoins > 0) partsList.push(`${petCoins}🐾`);
      if (cardCoins > 0) partsList.push(`${cardCoins}🃏`);
      if (classCoins > 0) partsList.push(`${classCoins}⭐`);
      const multLabel = goldenMult > 1 && feverMult > 1 ? ' Wanted+Fever' : feverMult > 1 ? ' Fever' : goldenMult > 1 ? ' Wanted' : '';
      const breakdown = partsList.length > 1
        ? ` (${partsList.join(' + ')})`
        : multLabel
        ? ` (${baseTerm}${multLabel})`
        : '';
      const countSuffix = aliveAfter > 0 && totalInStage > 1 ? ` · ${defeatedInStage}/${totalInStage} cleared` : '';
      addPopup(
        state,
        m.x,
        fromFinisher ? m.y - 0.165 : m.y - 0.13,
        `+${totalDefeatCoins}🪙${breakdown}${countSuffix}`,
        '#ffe97d',
        1.08,
        rewardDelay > 0 ? { delay: rewardDelay, preferHigh: true, banner: true } : undefined
      );
      const dropDelayOpts = rewardDelay > 0 ? { delay: rewardDelay, zHeight: 0.055 } : undefined;
      if (Math.random() < (m.isBoss ? 1.0 : 0.5)) spawnLoot(state, m.x, lootStartY, 'apple', 24, dropDelayOpts);
      if (Math.random() < (m.isBoss ? 1.0 : 0.4)) spawnLoot(state, m.x, lootStartY, 'star', m.isBoss ? 3 : 1, dropDelayOpts);

      const xpMult = Number.isFinite(Number(m.xpMultiplier)) ? Number(m.xpMultiplier) : 1;
      const finalXp = Math.max(4, Math.round((m.xp || 20) * xpMult));
      awardXp(state, finalXp, rewardDelay > 0 ? { delay: rewardDelay } : undefined);
      spawnSparkles(state, m.x, m.y, '#ffe866', m.isBoss ? 30 : (m.isGoldenWanted || m.isMiniBoss) ? 20 : 8, 0.1);
      Audio.boing();

      if (!state.devSandboxBoss && typeof window !== 'undefined' && window.StarlightCollection) {
        const colRes = window.StarlightCollection.recordDefeat(
          m.monsterId || m.type,
          m.questionLabel,
          {
            shiny: !!(m.isBoss && m.speedCritCharged),
            isBoss: !!m.isBoss,
            dropRateBoost: m.isGoldenWanted ? 0.45 : m.isMiniBoss ? 0.35 : 0,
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
          const cardPopY = fromFinisher ? m.y - 0.215 : m.y - 0.11;
          const cardPopOpts = rewardDelay > 0 ? { delay: rewardDelay + 0.05, preferHigh: true, banner: true } : undefined;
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
              cardPopY,
              colRes.becameShiny ? `✨ SHINY CARD: ${m.name}!` : `🃏 NEW CARD: ${m.name}!`,
              colRes.becameShiny ? '#ff9ef0' : '#ffe878',
              1.28,
              cardPopOpts
            );
          } else if (duplicateReward) {
            addPopup(
              state,
              m.x,
              cardPopY,
              `🃏 Duplicate ${m.name}! +${duplicateReward.coins}🪙 +${duplicateReward.starCards}⭐`,
              '#ffe878',
              1.22,
              cardPopOpts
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
          addPopup(
            state,
            m.x,
            fromFinisher ? m.y - 0.215 : m.y - 0.11,
            `✨ SHINY CARD: ${m.name}!`,
            '#ff9ef0',
            1.28,
            rewardDelay > 0 ? { delay: rewardDelay + 0.05, preferHigh: true, banner: true } : undefined
          );
        }
      }

      if (m.isBoss) {
        if (spawnBossKoGhost) {
          const bg = spawnBossKoGhost(state, m);
          if (bg && bonusOpts && bonusOpts.finisherClassId) {
            bg.finisherClassId = bonusOpts.finisherClassId;
            bg.heroFacing = bonusOpts.heroFacing || 1;
          }
        }
        if (Array.isArray(state.hazards)) {
          state.hazards = state.hazards.filter((hz) => hz.bossId !== m.id);
        }
        state.boss = null;
      } else {
        // Signature Finisher Monster Reaction (0.94s) or quick KO Pop (0.36s)
        if (!Array.isArray(state.koGhosts)) state.koGhosts = [];
        const koDur = fromFinisher ? 0.94 : 0.36;
        state.koGhosts.push({
          isBoss: false,
          sprite: m.sprite,
          x: m.x,
          y: m.y,
          size: m.size || 68,
          facing: m.facing || 1,
          finisherClassId: (bonusOpts && bonusOpts.finisherClassId) || null,
          heroFacing: (bonusOpts && bonusOpts.heroFacing) || 1,
          life: koDur,
          maxLife: koDur,
          crownVx: 0,
          crownVy: 0,
        });
      }
      if (!state.devSandboxBoss && typeof window !== 'undefined' && window.StarlightStorage && window.StarlightStorage.updateSection) {
        window.StarlightStorage.updateSection('resume', serializeResume(state));
      }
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
        id: nextId(),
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

    function updateVfx(state, simDt) {
      if (state.finisherSpotlight) {
        state.finisherSpotlight.timer -= simDt;
        if (state.finisherSpotlight.timer <= 0) state.finisherSpotlight = null;
      }
      if (Array.isArray(state.pendingImpacts)) {
        for (let i = state.pendingImpacts.length - 1; i >= 0; i--) {
          const imp = state.pendingImpacts[i];
          imp.timer -= simDt;
          if (imp.timer <= 0) {
            state.pendingImpacts.splice(i, 1);
            const mob = (state.monsters || []).find((x) => x.alive && x.id === imp.monsterId);
            if (mob) {
              mob.hitFlash = Math.max(mob.hitFlash || 0, imp.hitFlash);
              mob.hitSquash = Math.max(mob.hitSquash || 0, imp.hitSquash);
              if (imp.hitTilt) mob.hitTilt = imp.hitTilt;
              if (imp.recoilHop) mob.recoilHop = Math.max(mob.recoilHop || 0, imp.recoilHop);
              if (imp.tugDx) mob.tugOffsetX = imp.tugDx;
              if (imp.shakeAmp) World.triggerShake(imp.shakeAmp, imp.shakeDur);
              if (imp.hitStop) state.hitStopTimer = Math.max(state.hitStopTimer || 0, imp.hitStop);
              if (imp.sparkleCount) spawnSparkles(state, mob.x, mob.y - 0.018, imp.sparkleColor, imp.sparkleCount, imp.sparkleSpeed);
              if (imp.hitPopStep && Audio && Audio.hitPop) Audio.hitPop(imp.hitPopStep);
            }
          }
        }
      }
      for (let i = state.popups.length - 1; i >= 0; i--) {
        const p = state.popups[i];
        if ((p.delay || 0) > 0) {
          p.delay = Math.max(0, p.delay - simDt);
          continue;
        }
        p.life -= simDt;
        p.y += p.vy * simDt;
        p.vy *= Math.pow(0.3, simDt);
        if (p.life <= 0) state.popups.splice(i, 1);
      }
      for (let i = state.slashes.length - 1; i >= 0; i--) {
        if ((state.slashes[i].delay || 0) > 0) {
          state.slashes[i].delay = Math.max(0, state.slashes[i].delay - simDt);
          continue;
        }
        state.slashes[i].life -= simDt;
        if (state.slashes[i].life <= 0) state.slashes.splice(i, 1);
      }
      if (Array.isArray(state.classEffects)) {
        for (let i = state.classEffects.length - 1; i >= 0; i--) {
          if ((state.classEffects[i].delay || 0) > 0) {
            state.classEffects[i].delay = Math.max(0, state.classEffects[i].delay - simDt);
            continue;
          }
          state.classEffects[i].life -= simDt;
          if (state.classEffects[i].life <= 0) state.classEffects.splice(i, 1);
        }
      }
      if (Array.isArray(state.monsterEffects)) {
        for (let i = state.monsterEffects.length - 1; i >= 0; i--) {
          state.monsterEffects[i].life -= simDt;
          if (state.monsterEffects[i].life <= 0) state.monsterEffects.splice(i, 1);
        }
      }
      for (let i = state.bursts.length - 1; i >= 0; i--) {
        state.bursts[i].life -= simDt;
        if (state.bursts[i].life <= 0) state.bursts.splice(i, 1);
      }
      for (let i = state.beams.length - 1; i >= 0; i--) {
        if ((state.beams[i].delay || 0) > 0) {
          state.beams[i].delay = Math.max(0, state.beams[i].delay - simDt);
          continue;
        }
        state.beams[i].life -= simDt;
        if (state.beams[i].life <= 0) state.beams.splice(i, 1);
      }
      if (Array.isArray(state.finisherFx)) {
        for (let i = state.finisherFx.length - 1; i >= 0; i--) {
          state.finisherFx[i].life -= simDt;
          if (state.finisherFx[i].life <= 0) state.finisherFx.splice(i, 1);
        }
      }
      for (let i = state.skillBeams.length - 1; i >= 0; i--) {
        if ((state.skillBeams[i].delay || 0) > 0) {
          state.skillBeams[i].delay = Math.max(0, state.skillBeams[i].delay - simDt);
          continue;
        }
        state.skillBeams[i].life -= simDt;
        if (state.skillBeams[i].life <= 0) state.skillBeams.splice(i, 1);
      }
      for (let i = state.meteors.length - 1; i >= 0; i--) {
        if ((state.meteors[i].delay || 0) > 0) {
          state.meteors[i].delay = Math.max(0, state.meteors[i].delay - simDt);
          continue;
        }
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

    function drawPreEntityVfx(ctx, state) {
      const Assets = typeof window !== 'undefined' ? window.StarlightAssets : null;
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

      // Ground-plane Class & Common Skill VFX rendered cleanly UNDER hero & monsters!
      if (Array.isArray(state.classEffects) && state.classEffects.length > 0) {
        state.classEffects.forEach((ef) => {
          if ((ef.delay || 0) > 0) return;
          const u = Math.max(0, Math.min(1, 1 - ef.life / Math.max(0.05, ef.maxLife)));
          const gp = World.worldToScreen(ef.tx, ef.ty);

          if (ef.kind === 'portal_nova') {
            // Astral Mystic Portal Nova: scaled-down swirling vfx_constellation_sigil.webp mini starry portal!
            const introU = Math.min(1, u / 0.16);
            const alpha = u > 0.78 ? Math.max(0, 1 - (u - 0.78) / 0.22) : introU;
            const img = Assets && Assets.get('vfx_constellation_sigil');
            const baseW = 118 * scale * (0.68 + introU * 0.32);
            ctx.save();
            ctx.translate(gp.x, gp.y);
            ctx.scale(1, 0.58);
            const glow = ctx.createRadialGradient(0, 0, baseW * 0.10, 0, 0, baseW * 0.62);
            glow.addColorStop(0, `rgba(255, 226, 118, ${(0.50 * alpha).toFixed(3)})`);
            glow.addColorStop(0.55, `rgba(154, 96, 255, ${(0.40 * alpha).toFixed(3)})`);
            glow.addColorStop(1, 'rgba(120, 74, 240, 0)');
            ctx.fillStyle = glow;
            ctx.beginPath();
            ctx.arc(0, 0, baseW * 0.62, 0, Math.PI * 2);
            ctx.fill();

            ctx.globalAlpha = alpha * 0.96;
            ctx.rotate(u * 2.2);
            if (img) {
              ctx.drawImage(img, -baseW * 0.5, -baseW * 0.5, baseW, baseW);
            } else {
              // Crisp fallback starry sigil ring if asset is still decoding
              ctx.strokeStyle = '#ffe066';
              ctx.lineWidth = 4 * scale;
              ctx.beginPath();
              ctx.arc(0, 0, baseW * 0.42, 0, Math.PI * 2);
              ctx.stroke();
              ctx.strokeStyle = '#c894ff';
              ctx.lineWidth = 2.6 * scale;
              ctx.beginPath();
              for (let k = 0; k < 12; k++) {
                const a = (k / 12) * Math.PI * 2;
                const rr = k % 2 === 0 ? baseW * 0.40 : baseW * 0.18;
                if (k === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
                else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
              }
              ctx.closePath();
              ctx.stroke();
            }
            ctx.restore();
          } else if (ef.kind === 'titan_smash') {
            // Jade Brawler Titan Smash: smaller, punchy version of vfx_emerald_crater.webp under monster!
            const popU = Math.min(1, u / 0.15);
            const popScale = popU < 0.7 ? 0.35 + (popU / 0.7) * 0.75 : 1.10 - ((popU - 0.7) / 0.3) * 0.10;
            const alpha = u > 0.76 ? Math.max(0, 1 - (u - 0.76) / 0.24) : 1;
            const img = Assets && Assets.get('vfx_emerald_crater');
            const baseW = 136 * scale * popScale;
            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.translate(gp.x, gp.y);
            ctx.scale(1, 0.58);
            if (img) {
              ctx.drawImage(img, -baseW * 0.5, -baseW * 0.5, baseW, baseW);
            } else {
              ctx.fillStyle = 'rgba(72, 54, 34, 0.76)';
              ctx.strokeStyle = '#40e882';
              ctx.lineWidth = 3.5 * scale;
              ctx.beginPath();
              ctx.arc(0, 0, baseW * 0.42, 0, Math.PI * 2);
              ctx.fill();
              ctx.stroke();
            }
            ctx.restore();
          } else if (ef.kind === 'star_guard') {
            // Star Guard golden halo drawn cleanly BEHIND hero so hero pose & face stay 100% readable!
            const snapU = Math.min(1, u / 0.38);
            const r = (28 + snapU * 26) * scale;
            ctx.save();
            ctx.globalAlpha = Math.max(0, 1 - u * 0.88);
            ctx.strokeStyle = '#4c2b1a';
            ctx.lineWidth = 5.4 * scale * (1 - u * 0.35);
            ctx.beginPath();
            ctx.ellipse(gp.x, gp.y + 8 * scale, r, r * 0.56, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.strokeStyle = '#ffe24d';
            ctx.lineWidth = 3.2 * scale * (1 - u * 0.35);
            ctx.stroke();
            ctx.restore();
          } else if (ef.kind === 'frost_dash') {
            // Frost Dash icy trail drawn cleanly BEHIND hero & monster so both stay 100% readable!
            const sp = World.worldToScreen(ef.sx, ef.sy);
            const streakAlpha = Math.max(0, 1 - u * 1.15);
            ctx.save();
            ctx.lineCap = 'round';
            ctx.globalAlpha = streakAlpha * 0.9;
            ctx.strokeStyle = '#4c2b1a';
            ctx.lineWidth = 12 * scale * (1 - u * 0.45);
            ctx.beginPath();
            ctx.moveTo(sp.x, sp.y + 6 * scale);
            ctx.lineTo(gp.x, gp.y + 6 * scale);
            ctx.stroke();
            ctx.strokeStyle = '#5ee8ff';
            ctx.lineWidth = 8 * scale * (1 - u * 0.45);
            ctx.stroke();
            ctx.strokeStyle = '#e8fbff';
            ctx.lineWidth = 3.2 * scale * (1 - u * 0.45);
            ctx.stroke();
            ctx.restore();
          } else if (ef.kind === 'star_whirlwind') {
            // Star Whirlwind back-layer tornado vortex drawn cleanly BEHIND hero so hero stays 100% readable!
            const swirlAlpha = u > 0.72 ? Math.max(0, 1 - (u - 0.72) / 0.28) : Math.min(1, u / 0.12);
            const outerR = (54 + u * 50) * scale;
            ctx.save();
            ctx.globalAlpha = swirlAlpha;
            const wg = ctx.createRadialGradient(gp.x, gp.y - 10 * scale, outerR * 0.2, gp.x, gp.y - 10 * scale, outerR);
            wg.addColorStop(0, 'rgba(255, 232, 112, 0.28)');
            wg.addColorStop(0.55, 'rgba(76, 232, 255, 0.24)');
            wg.addColorStop(1, 'rgba(76, 232, 255, 0)');
            ctx.fillStyle = wg;
            ctx.beginPath();
            ctx.ellipse(gp.x, gp.y - 6 * scale, outerR, outerR * 0.44, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.lineCap = 'round';
            for (let arm = 0; arm < 2; arm++) {
              const baseA = u * 11 + arm * Math.PI;
              const startR = (42 + u * 16) * scale;
              const endR = (68 + u * 44) * scale;
              ctx.beginPath();
              for (let s = 0; s <= 18; s++) {
                const t = s / 18;
                const a = baseA + t * Math.PI * 1.45;
                const r = startR + (endR - startR) * t;
                const px = gp.x + Math.cos(a) * r;
                const py = gp.y - (8 + t * 24) * scale + Math.sin(a) * r * 0.36;
                if (s === 0) ctx.moveTo(px, py);
                else ctx.lineTo(px, py);
              }
              ctx.strokeStyle = '#4c2b1a';
              ctx.lineWidth = (7.2 - u * 2.4) * scale;
              ctx.stroke();
              ctx.strokeStyle = arm === 0 ? '#ffe247' : '#4ce8ff';
              ctx.lineWidth = (4.6 - u * 1.6) * scale;
              ctx.stroke();
              ctx.strokeStyle = '#ffffff';
              ctx.lineWidth = 1.6 * scale;
              ctx.stroke();
            }
            ctx.restore();
          } else if (ef.kind === 'meteor_ember') {
            // Dragon Meteor: jagged, hand-painted fiery ember-ring burst on the ground (replaces flat orange circle!)
            const expand = 0.42 + Math.sin(Math.min(1, u * 1.45) * Math.PI * 0.5) * 0.68;
            const alpha = u > 0.68 ? Math.max(0, 1 - (u - 0.68) / 0.32) : 1;
            const outerR = 96 * scale * expand;
            const innerR = outerR * 0.70;
            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.translate(gp.x, gp.y);
            ctx.scale(1, 0.56);

            // Soft warm scorched fiery glow underneath
            const fg = ctx.createRadialGradient(0, 0, outerR * 0.15, 0, 0, outerR * 1.05);
            fg.addColorStop(0, 'rgba(255, 224, 96, 0.36)');
            fg.addColorStop(0.55, 'rgba(255, 114, 28, 0.30)');
            fg.addColorStop(1, 'rgba(180, 44, 12, 0)');
            ctx.fillStyle = fg;
            ctx.beginPath();
            ctx.arc(0, 0, outerR * 1.05, 0, Math.PI * 2);
            ctx.fill();

            // Hand-painted jagged fiery flame-tongue ring!
            const teeth = 18;
            const buildJaggedRing = (rOutMul, rInMul, phase) => {
              ctx.beginPath();
              for (let i = 0; i < teeth * 2; i++) {
                const a = (i / (teeth * 2)) * Math.PI * 2 + phase;
                const wobble = 0.86 + Math.sin(i * 2.3 + 0.7) * 0.18;
                const rad = (i % 2 === 0 ? outerR * rOutMul * wobble : innerR * rInMul);
                const px = Math.cos(a) * rad;
                const py = Math.sin(a) * rad;
                if (i === 0) ctx.moveTo(px, py);
                else ctx.lineTo(px, py);
              }
              ctx.closePath();
            };

            // Deep storybook ink outer contour + fiery orange-red flame ring
            buildJaggedRing(1.0, 0.94, 0.08);
            ctx.fillStyle = 'rgba(255, 134, 36, 0.22)';
            ctx.fill();
            ctx.strokeStyle = '#4c2b1a';
            ctx.lineWidth = 8.0 * scale * (1 - u * 0.35);
            ctx.lineJoin = 'round';
            ctx.stroke();
            ctx.strokeStyle = '#ff5414';
            ctx.lineWidth = 5.4 * scale * (1 - u * 0.35);
            ctx.stroke();

            // Bright golden-amber inner flame licks
            buildJaggedRing(0.88, 0.84, 0.24);
            ctx.strokeStyle = '#ffb82e';
            ctx.lineWidth = 3.4 * scale * (1 - u * 0.35);
            ctx.stroke();

            // Crisp hot yellow ember highlights scattered around the ring edge
            for (let k = 0; k < 10; k++) {
              const a = (k / 10) * Math.PI * 2 + u * 0.5;
              const d = outerR * (0.76 + (k % 3) * 0.12);
              const er = (4.5 - u * 2.2) * scale;
              if (er > 1) {
                ctx.fillStyle = k % 2 === 0 ? '#fff288' : '#ff8624';
                ctx.strokeStyle = '#4c2b1a';
                ctx.lineWidth = 1.4 * scale;
                ctx.beginPath();
                ctx.arc(Math.cos(a) * d, Math.sin(a) * d, er, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();
              }
            }
            ctx.restore();
          }
        });
      }

      const heroKey = data.getActiveHeroSpriteKey();
      const flashImg = Assets && (Assets.getWhiteFlash(heroKey) || Assets.getWhiteFlash('hero_swordsman'));
      if (!flashImg) return;
      const anchor = Assets.getAnchor(heroKey);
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

    function getViewportSize(ctx) {
      const vw = World.camera.canvasW || (typeof window !== 'undefined' && window.innerWidth) || (ctx.canvas ? ctx.canvas.width : 1280);
      const vh = World.camera.canvasH || (typeof window !== 'undefined' && window.innerHeight) || (ctx.canvas ? ctx.canvas.height : 720);
      return { vw, vh };
    }

    function drawFinisherSpotlight(ctx, state, scale) {
      const spot = state && state.finisherSpotlight;
      if (!spot || spot.timer <= 0) return;
      const maxT = Math.max(0.2, spot.maxTimer || 0.88);
      const u = Math.max(0, Math.min(1, 1 - spot.timer / maxT));
      const fade = u < 0.08 ? u / 0.08 : u > 0.72 ? Math.max(0, 1 - (u - 0.72) / 0.28) : 1;
      const { vw, vh } = getViewportSize(ctx);
      const tp = World.worldToScreen(spot.tx, spot.ty - 0.02);
      const hp = state.hero ? World.worldToScreen(state.hero.x, state.hero.y - 0.02) : tp;
      const cx = (tp.x + hp.x) * 0.5;
      const cy = (tp.y + hp.y) * 0.5;

      ctx.save();
      ctx.globalAlpha = fade;
      // Soft radial spotlight: slightly brighter around Hero & Monster, dimmed smoothly across the arena!
      const rInner = Math.min(vw, vh) * 0.20;
      const rOuter = Math.max(vw, vh) * 0.62;
      const vg = ctx.createRadialGradient(cx, cy, rInner, cx, cy, rOuter);
      if (spot.starrySky) {
        vg.addColorStop(0, 'rgba(24, 16, 68, 0.28)');
        vg.addColorStop(0.55, 'rgba(14, 10, 48, 0.52)');
        vg.addColorStop(1, 'rgba(8, 6, 30, 0.68)');
      } else {
        vg.addColorStop(0, 'rgba(20, 14, 42, 0.14)');
        vg.addColorStop(0.55, spot.dimColor || 'rgba(18, 12, 38, 0.36)');
        vg.addColorStop(1, 'rgba(12, 8, 28, 0.52)');
      }
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, vw, vh);

      // Astral Mystic: arena dims into a twinkling starry night sky!
      if (spot.starrySky) {
        const starCount = 30;
        for (let i = 0; i < starCount; i++) {
          const sx = ((i * 197 + 43) % 1000) / 1000 * vw;
          const sy = ((i * 313 + 71) % 1000) / 1000 * vh * 0.86;
          const tw = 0.45 + 0.55 * Math.sin(u * 12 + i * 1.9);
          const sr = (2.2 + (i % 3) * 1.3) * scale * (0.75 + tw * 0.4);
          ctx.fillStyle = i % 3 === 0 ? '#ffe56b' : i % 3 === 1 ? '#ffffff' : '#d2b4ff';
          ctx.globalAlpha = fade * (0.45 + tw * 0.55);
          ctx.beginPath();
          for (let j = 0; j < 8; j++) {
            const rr = j % 2 === 0 ? sr : sr * 0.34;
            const ja = (j / 8) * Math.PI * 2;
            const px = sx + Math.cos(ja) * rr;
            const py = sy + Math.sin(ja) * rr;
            if (j === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.fill();
        }
      }
      ctx.restore();
    }

    function drawFinisherGroundVfx(ctx, state, scale) {
      if (!state || !Array.isArray(state.finisherFx) || state.finisherFx.length === 0) return;
      const Assets = typeof window !== 'undefined' ? window.StarlightAssets : null;
      state.finisherFx.forEach((fx) => {
        const u = Math.max(0, Math.min(1, 1 - fx.life / Math.max(0.05, fx.maxLife)));
        const gp = World.worldToScreen(fx.tx, fx.ty + 0.005);

        if (fx.classId === 'jade_brawler' && u >= 0.16) {
          // Emerald Sky-Drop: vfx_emerald_crater.webp flattened slightly on the ground under monster!
          const craterU = Math.min(1, (u - 0.16) / 0.14);
          const popScale = craterU < 0.7 ? 0.35 + (craterU / 0.7) * 0.73 : 1.08 - ((craterU - 0.7) / 0.3) * 0.08;
          const alpha = u > 0.82 ? Math.max(0, 1 - (u - 0.82) / 0.18) : 1;
          const img = Assets && Assets.get('vfx_emerald_crater');
          const baseW = (fx.isBig ? 216 : 196) * scale * popScale;
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.translate(gp.x, gp.y);
          ctx.scale(1, 0.58);
          if (img) {
            ctx.drawImage(img, -baseW * 0.5, -baseW * 0.5, baseW, baseW);
          } else {
            ctx.fillStyle = 'rgba(72, 54, 34, 0.72)';
            ctx.beginPath();
            ctx.arc(0, 0, baseW * 0.42, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        } else if (fx.classId === 'astral_mystic') {
          // Constellation Nova: vfx_constellation_sigil.webp flattened slightly with a soft rotating glow!
          const introU = Math.min(1, u / 0.18);
          const alpha = u > 0.82 ? Math.max(0, 1 - (u - 0.82) / 0.18) : introU;
          const img = Assets && Assets.get('vfx_constellation_sigil');
          const baseW = (fx.isBig ? 204 : 180) * scale * (0.72 + introU * 0.28);
          ctx.save();
          ctx.translate(gp.x, gp.y);
          ctx.scale(1, 0.56);
          // Soft luminous purple-gold floor aura underneath the sigil
          const glow = ctx.createRadialGradient(0, 0, baseW * 0.12, 0, 0, baseW * 0.62);
          glow.addColorStop(0, `rgba(255, 226, 118, ${(0.42 * alpha).toFixed(3)})`);
          glow.addColorStop(0.55, `rgba(164, 114, 255, ${(0.34 * alpha).toFixed(3)})`);
          glow.addColorStop(1, 'rgba(130, 86, 240, 0)');
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(0, 0, baseW * 0.62, 0, Math.PI * 2);
          ctx.fill();

          ctx.globalAlpha = alpha * 0.96;
          ctx.rotate(u * 1.25);
          if (img) {
            ctx.drawImage(img, -baseW * 0.5, -baseW * 0.5, baseW, baseW);
          }
          ctx.restore();
        } else if (fx.classId === 'sunstone_artificer' && u >= 0.16) {
          // Solar Cannon: brief warm sun-scorch mark across the dirt floor!
          const scorchU = Math.min(1, (u - 0.16) / 0.18);
          const fadeOut = u > 0.68 ? Math.max(0, 1 - (u - 0.68) / 0.32) : 1;
          const hpG = World.worldToScreen(fx.hx + (fx.facing || 1) * 0.02, fx.hy);
          const endX = gp.x + (fx.facing || 1) * 44 * scale;
          const midX = (hpG.x + endX) * 0.5;
          const midY = (hpG.y + gp.y) * 0.5 + 2 * scale;
          const len = Math.hypot(endX - hpG.x, gp.y - hpG.y) * scorchU;
          const ang = Math.atan2(gp.y - hpG.y, endX - hpG.x);
          ctx.save();
          ctx.translate(hpG.x + Math.cos(ang) * len * 0.5, hpG.y + Math.sin(ang) * len * 0.5 + 2 * scale);
          ctx.rotate(ang);
          ctx.globalAlpha = 0.72 * fadeOut;
          const sg = ctx.createRadialGradient(0, 0, 4 * scale, 0, 0, Math.max(24 * scale, len * 0.55));
          sg.addColorStop(0, 'rgba(255, 168, 42, 0.72)');
          sg.addColorStop(0.5, 'rgba(130, 56, 18, 0.58)');
          sg.addColorStop(1, 'rgba(72, 32, 12, 0)');
          ctx.fillStyle = sg;
          ctx.beginPath();
          ctx.ellipse(0, 0, Math.max(22 * scale, len * 0.56), 17 * scale, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      });
    }

    function drawFinisherBanner(ctx, state, scale) {
      const spot = state && state.finisherSpotlight;
      if (!spot || spot.timer <= 0 || !spot.title) return;
      const maxT = Math.max(0.2, spot.maxTimer || 0.88);
      const u = Math.max(0, Math.min(1, 1 - spot.timer / maxT));
      const pop = u < 0.14 ? 0.65 + Math.sin((u / 0.14) * Math.PI * 0.5) * 0.44 : u < 0.24 ? 1.09 - ((u - 0.14) / 0.10) * 0.09 : 1.0;
      const alpha = u < 0.08 ? u / 0.08 : u > 0.76 ? Math.max(0, 1 - (u - 0.76) / 0.24) : 1;
      const { vw, vh } = getViewportSize(ctx);
      const compact = vh < 500 || vw < 860;

      // Place cleanly near the top-center below any visible mission bar or top toast (never behind top-right minimap)
      let bannerY = compact ? 52 : 76;
      if (typeof document !== 'undefined') {
        let topObstruction = 0;
        const plaque = document.getElementById('missionPlaque');
        if (plaque && !plaque.classList.contains('hidden')) {
          const pr = plaque.getBoundingClientRect();
          if (pr && pr.height > 0 && pr.bottom > 0) topObstruction = Math.max(topObstruction, pr.bottom);
        }
        const toast = document.getElementById('toastBanner');
        if (toast && !toast.classList.contains('hidden')) {
          const tr = toast.getBoundingClientRect();
          if (tr && tr.height > 0 && tr.top < vh * 0.35 && tr.bottom > 0) {
            topObstruction = Math.max(topObstruction, tr.bottom);
          }
        }
        if (topObstruction > 0) {
          bannerY = Math.min(vh * 0.30, Math.max(bannerY, Math.round(topObstruction + (compact ? 18 : 26))));
        } else {
          bannerY = compact ? 32 : 48;
        }
      }

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(vw * 0.5, bannerY);
      ctx.scale(pop, pop);
      const fontSize = compact ? 15 : 22;
      ctx.font = `900 ${fontSize}px "Fredoka", "Trebuchet MS", sans-serif`;
      const tw = ctx.measureText(spot.title).width;
      const padX = compact ? 18 : 26;
      const boxW = Math.min(vw - 24, tw + padX * 2);
      const boxH = compact ? 30 : 42;
      const rx = -boxW * 0.5;
      const ry = -boxH * 0.5;

      // Soft drop shadow
      ctx.fillStyle = 'rgba(28, 12, 6, 0.36)';
      ctx.beginPath();
      ctx.roundRect(rx, ry + 3, boxW, boxH, 999);
      ctx.fill();

      // Vibrant two-tone gradient pill
      const grad = ctx.createLinearGradient(rx, ry, rx + boxW, ry + boxH);
      grad.addColorStop(0, spot.bgA || '#ffcf38');
      grad.addColorStop(1, spot.bgB || '#58d4ff');
      ctx.fillStyle = grad;
      ctx.strokeStyle = '#4c2b1a';
      ctx.lineWidth = compact ? 3 : 3.6;
      ctx.beginPath();
      ctx.roundRect(rx, ry, boxW, boxH, 999);
      ctx.fill();
      ctx.stroke();

      // Crisp bright inner rim
      ctx.strokeStyle = spot.border || 'rgba(255, 255, 255, 0.78)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(rx + 2.5, ry + 2.5, boxW - 5, boxH - 5, 999);
      ctx.stroke();

      // Cheerful readable move title
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      if (spot.text === '#ffffff') {
        ctx.strokeStyle = '#36154e';
        ctx.lineWidth = 3.4;
        ctx.strokeText(spot.title, 0, 1);
      }
      ctx.fillStyle = spot.text || '#3c1a04';
      ctx.fillText(spot.title, 0, 1);
      ctx.restore();
    }

    function drawCombatVfx(ctx, state, scale) {
      // Subtle warm golden storybook rim glow during Boss KO Slow-Motion (zero 'lighter' blending)
      if (state.bossSlowMo && state.bossSlowMo.timer > 0) {
        const sm = state.bossSlowMo;
        const maxT = sm.maxTimer || 1.15;
        const u = 1 - sm.timer / maxT;
        const fade = u < 0.12 ? u / 0.12 : u > 0.65 ? Math.max(0, 1 - (u - 0.65) / 0.35) : 1;
        const { vw, vh } = getViewportSize(ctx);
        const cx = vw * 0.5;
        const cy = vh * 0.5;
        const rInner = Math.min(vw, vh) * 0.34;
        const rOuter = Math.max(vw, vh) * 0.72;
        ctx.save();
        const vg = ctx.createRadialGradient(cx, cy, rInner, cx, cy, rOuter);
        vg.addColorStop(0, 'rgba(255, 224, 120, 0)');
        vg.addColorStop(0.7, `rgba(255, 206, 92, ${(0.06 * fade).toFixed(3)})`);
        vg.addColorStop(1, `rgba(110, 56, 150, ${(0.22 * fade).toFixed(3)})`);
        ctx.fillStyle = vg;
        ctx.fillRect(0, 0, vw, vh);
        ctx.restore();
      }

      // Class-Specific Signature Finisher Foreground VFX (5 distinct storybook moves, zero generic rings!)
      if (Array.isArray(state.finisherFx)) {
        state.finisherFx.forEach((fx) => {
          const u = Math.max(0, Math.min(1, 1 - fx.life / Math.max(0.05, fx.maxLife)));
          const hp = World.worldToScreen(fx.hx, fx.hy - 0.03);
          const tp = World.worldToScreen(fx.tx, fx.ty - 0.025);
          const gp = World.worldToScreen(fx.tx, fx.ty + 0.005);
          const fDir = fx.facing || (tp.x >= hp.x ? 1 : -1);
          const rBase = (fx.isBig ? 64 : 54) * scale;
          ctx.save();
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';

          if (fx.classId === 'knight') {
            // Star Cross-Slash: giant glowing gold-and-blue X-slash holds a split second, then bursts into shooting stars!
            if (u >= 0.16 && u <= 0.76) {
              const xu = (u - 0.16) / 0.60;
              const grow = Math.min(1, xu / 0.22);
              const holdFade = xu < 0.56 ? 1 : Math.max(0, 1 - (xu - 0.56) / 0.44);
              const rad = rBase * (0.45 + grow * 0.68);
              ctx.save();
              ctx.globalAlpha = holdFade;
              [
                { a: Math.PI * 0.24, col: '#ffe24a' },
                { a: -Math.PI * 0.24, col: '#4fd8ff' },
              ].forEach((bar, bi) => {
                const bGrow = bi === 0 ? grow : Math.max(0, Math.min(1, (xu - 0.05) / 0.22));
                if (bGrow <= 0.02) return;
                const dx = Math.cos(bar.a) * rad * bGrow;
                const dy = Math.sin(bar.a) * rad * bGrow;
                const wBase = (fx.isBig ? 18 : 15) * scale * (1 - Math.max(0, xu - 0.55) * 0.6);
                ctx.strokeStyle = '#4c2b1a';
                ctx.lineWidth = wBase + 5 * scale;
                ctx.beginPath();
                ctx.moveTo(tp.x - dx, tp.y - dy);
                ctx.lineTo(tp.x + dx, tp.y + dy);
                ctx.stroke();
                ctx.strokeStyle = bar.col;
                ctx.lineWidth = wBase;
                ctx.stroke();
                ctx.strokeStyle = '#ffffff';
                ctx.lineWidth = wBase * 0.42;
                ctx.stroke();
              });
              // Bright centre cross star glint
              const cr = (18 + Math.sin(Math.min(1, xu * 2) * Math.PI) * 10) * scale;
              ctx.fillStyle = '#fffdf0';
              ctx.strokeStyle = '#4c2b1a';
              ctx.lineWidth = 2.2 * scale;
              ctx.beginPath();
              for (let j = 0; j < 8; j++) {
                const rr = j % 2 === 0 ? cr : cr * 0.32;
                const ja = (j / 8) * Math.PI * 2;
                const sx = tp.x + Math.cos(ja) * rr;
                const sy = tp.y + Math.sin(ja) * rr;
                if (j === 0) ctx.moveTo(sx, sy);
                else ctx.lineTo(sx, sy);
              }
              ctx.closePath();
              ctx.fill();
              ctx.stroke();
              ctx.restore();
            }
            // Shooting stars bursting outward after the X-slash holds!
            if (u >= 0.44 && Array.isArray(fx.shootingStars)) {
              const su = Math.min(1, (u - 0.44) / 0.54);
              const sAlpha = Math.max(0, 1 - su * 0.95);
              ctx.save();
              ctx.globalAlpha = sAlpha;
              fx.shootingStars.forEach((st) => {
                const d = (14 + su * st.speed * 1.4) * scale;
                const tailD = Math.max(0, d - 28 * scale);
                const sx = tp.x + Math.cos(st.ang) * d;
                const sy = tp.y + Math.sin(st.ang) * d;
                const tx0 = tp.x + Math.cos(st.ang) * tailD;
                const ty0 = tp.y + Math.sin(st.ang) * tailD;
                ctx.strokeStyle = st.gold ? '#ffe44d' : '#66e4ff';
                ctx.lineWidth = 4.2 * scale * (1 - su * 0.5);
                ctx.beginPath();
                ctx.moveTo(tx0, ty0);
                ctx.lineTo(sx, sy);
                ctx.stroke();
                const sr = (8.5 - su * 3) * scale;
                ctx.fillStyle = st.gold ? '#fff282' : '#ccf6ff';
                ctx.strokeStyle = '#4c2b1a';
                ctx.lineWidth = 1.6 * scale;
                ctx.beginPath();
                for (let j = 0; j < 8; j++) {
                  const rr = j % 2 === 0 ? sr : sr * 0.36;
                  const ja = (j / 8) * Math.PI * 2 + su * 3;
                  if (j === 0) ctx.moveTo(sx + Math.cos(ja) * rr, sy + Math.sin(ja) * rr);
                  else ctx.lineTo(sx + Math.cos(ja) * rr, sy + Math.sin(ja) * rr);
                }
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
              });
              ctx.restore();
            }
          } else if (fx.classId === 'jade_brawler') {
            // Emerald Sky-Drop: bouncing pebbles & glowing emerald shock-sparks erupting from crater!
            if (u >= 0.16 && Array.isArray(fx.pebbles)) {
              const pu = Math.min(1, (u - 0.16) / 0.72);
              const pAlpha = pu > 0.78 ? Math.max(0, 1 - (pu - 0.78) / 0.22) : 1;
              ctx.save();
              ctx.globalAlpha = pAlpha;
              fx.pebbles.forEach((pb) => {
                // Parabolic launch + playful floor bounce!
                const t = pu * 1.15;
                const px = gp.x + pb.vx * t * scale;
                let pyOff = pb.vy * t + 95 * t * t;
                if (pyOff > 0) {
                  const t2 = Math.max(0, t - Math.abs(pb.vy) / 95);
                  pyOff = -Math.abs(Math.sin(t2 * Math.PI * 3.2)) * 16 * Math.max(0, 1 - t2);
                }
                const py = gp.y + pyOff * scale;
                const sz = pb.sz * scale;
                ctx.save();
                ctx.translate(px, py);
                ctx.rotate(pb.rot + pu * 6);
                ctx.fillStyle = pb.emerald ? '#4bf08c' : '#b89464';
                ctx.strokeStyle = '#4c2b1a';
                ctx.lineWidth = 2.0 * scale;
                ctx.beginPath();
                ctx.moveTo(-sz, 0);
                ctx.lineTo(-sz * 0.3, -sz * 0.85);
                ctx.lineTo(sz * 0.85, -sz * 0.45);
                ctx.lineTo(sz * 0.75, sz * 0.65);
                ctx.lineTo(-sz * 0.5, sz * 0.75);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
                ctx.restore();
              });
              // Brief emerald impact star-sparks right on slam
              if (pu < 0.35) {
                const su = pu / 0.35;
                ctx.globalAlpha = 1 - su;
                for (let k = 0; k < 6; k++) {
                  const a = -Math.PI * (0.1 + (k / 5) * 0.8);
                  const d = (22 + su * 44) * scale;
                  ctx.strokeStyle = '#6bffa4';
                  ctx.lineWidth = 3.2 * scale;
                  ctx.beginPath();
                  ctx.moveTo(gp.x + Math.cos(a) * d * 0.55, gp.y + Math.sin(a) * d * 0.55);
                  ctx.lineTo(gp.x + Math.cos(a) * d, gp.y + Math.sin(a) * d);
                  ctx.stroke();
                }
              }
              ctx.restore();
            }
          } else if (fx.classId === 'sunstone_artificer') {
            // Solar Cannon: shoulder cannon flashes bright, then fires a thick white-and-gold beam with a fiery edge!
            const muzzleX = hp.x + fDir * 26 * scale;
            const muzzleY = hp.y - 34 * scale;
            const beamEndX = tp.x + fDir * 72 * scale;
            const beamEndY = tp.y - 10 * scale;
            if (u < 0.34) {
              // Bright shoulder-cannon charge flash!
              const mu = u / 0.34;
              const mAlpha = mu < 0.5 ? mu * 2 : (1 - mu) * 2;
              const mr = (18 + Math.sin(mu * Math.PI) * 14) * scale;
              ctx.save();
              ctx.globalAlpha = Math.max(0, Math.min(1, mAlpha));
              ctx.fillStyle = '#fff9c4';
              ctx.strokeStyle = '#ff7b1a';
              ctx.lineWidth = 2.8 * scale;
              ctx.beginPath();
              for (let j = 0; j < 12; j++) {
                const rr = j % 2 === 0 ? mr : mr * 0.42;
                const ja = (j / 12) * Math.PI * 2 + u * 5;
                if (j === 0) ctx.moveTo(muzzleX + Math.cos(ja) * rr, muzzleY + Math.sin(ja) * rr);
                else ctx.lineTo(muzzleX + Math.cos(ja) * rr, muzzleY + Math.sin(ja) * rr);
              }
              ctx.closePath();
              ctx.fill();
              ctx.stroke();
              ctx.restore();
            }
            if (u >= 0.14 && u <= 0.80) {
              const bu = (u - 0.14) / 0.66;
              const extend = Math.min(1, bu / 0.16);
              const fade = bu > 0.68 ? Math.max(0, 1 - (bu - 0.68) / 0.32) : 1;
              const pulse = 1 + Math.sin(bu * Math.PI * 8) * 0.08;
              const curEndX = muzzleX + (beamEndX - muzzleX) * extend;
              const curEndY = muzzleY + (beamEndY - muzzleY) * extend;
              const thick = (fx.isBig ? 34 : 28) * scale * pulse * (0.4 + fade * 0.6);
              ctx.save();
              ctx.globalAlpha = fade;
              // Dark storybook ink edge
              ctx.strokeStyle = '#4c2b1a';
              ctx.lineWidth = thick + 8 * scale;
              ctx.beginPath();
              ctx.moveTo(muzzleX, muzzleY);
              ctx.lineTo(curEndX, curEndY);
              ctx.stroke();
              // Fiery orange-red edge
              ctx.strokeStyle = '#ff541a';
              ctx.lineWidth = thick + 2 * scale;
              ctx.stroke();
              // Blazing solar gold body
              ctx.strokeStyle = '#ffe047';
              ctx.lineWidth = thick * 0.72;
              ctx.stroke();
              // Brilliant white core
              ctx.strokeStyle = '#ffffff';
              ctx.lineWidth = thick * 0.36;
              ctx.stroke();

              // Bright muzzle flare cap & fiery impact flare at monster
              ctx.fillStyle = '#fff9c4';
              ctx.strokeStyle = '#ff6d1f';
              ctx.lineWidth = 2.6 * scale;
              ctx.beginPath();
              ctx.arc(muzzleX, muzzleY, thick * 0.48, 0, Math.PI * 2);
              ctx.fill();
              ctx.stroke();
              if (extend >= 0.65) {
                const flareR = thick * 0.62;
                ctx.fillStyle = '#ffe45c';
                ctx.strokeStyle = '#ff541a';
                ctx.lineWidth = 2.4 * scale;
                ctx.beginPath();
                for (let j = 0; j < 10; j++) {
                  const rr = j % 2 === 0 ? flareR : flareR * 0.45;
                  const ja = (j / 10) * Math.PI * 2 + bu * 6;
                  if (j === 0) ctx.moveTo(tp.x + Math.cos(ja) * rr, tp.y + Math.sin(ja) * rr);
                  else ctx.lineTo(tp.x + Math.cos(ja) * rr, tp.y + Math.sin(ja) * rr);
                }
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
              }
              ctx.restore();
            }
          } else if (fx.classId === 'silk_ranger') {
            // Ribbon Spiral: rapid-fire pink-and-cyan silk strands from all sides -> spinning swirl -> flower petals burst!
            if (u < 0.38) {
              const ru = u / 0.38;
              const fade = ru > 0.72 ? Math.max(0, 1 - (ru - 0.72) / 0.28) : 1;
              ctx.save();
              ctx.globalAlpha = fade;
              const origins = [
                { x: hp.x + fDir * 16 * scale, y: hp.y - 6 * scale },
                { x: tp.x - fDir * 78 * scale, y: tp.y - 54 * scale },
                { x: tp.x + fDir * 74 * scale, y: tp.y - 44 * scale },
                { x: tp.x - fDir * 68 * scale, y: tp.y + 34 * scale },
                { x: tp.x + fDir * 70 * scale, y: tp.y + 28 * scale },
              ];
              origins.forEach((orig, oi) => {
                const t = Math.min(1, Math.max(0, (ru - oi * 0.08) / 0.45));
                if (t <= 0) return;
                const ex = orig.x + (tp.x - orig.x) * t;
                const ey = orig.y + (tp.y - orig.y) * t;
                const mx = (orig.x + ex) * 0.5 + Math.sin(oi * 2.1) * 14 * scale;
                const my = (orig.y + ey) * 0.5 - 12 * scale;
                ctx.strokeStyle = '#4c2b1a';
                ctx.lineWidth = 6.2 * scale;
                ctx.beginPath();
                ctx.moveTo(orig.x, orig.y);
                ctx.quadraticCurveTo(mx, my, ex, ey);
                ctx.stroke();
                ctx.strokeStyle = oi % 2 === 0 ? '#ff64b4' : '#58e8ff';
                ctx.lineWidth = 3.8 * scale;
                ctx.stroke();
                ctx.strokeStyle = '#ffffff';
                ctx.lineWidth = 1.5 * scale;
                ctx.stroke();
              });
              ctx.restore();
            }
            // Spinning top silk motion ribbons while monster twirls inside cocoon
            if (u >= 0.22 && u <= 0.76) {
              const su = (u - 0.22) / 0.54;
              ctx.save();
              ctx.globalAlpha = Math.sin(su * Math.PI) * 0.92;
              for (let k = 0; k < 2; k++) {
                ctx.strokeStyle = k === 0 ? '#ff6fb7' : '#5ee8ff';
                ctx.lineWidth = 4.5 * scale;
                ctx.beginPath();
                for (let s = 0; s <= 18; s++) {
                  const t = s / 18;
                  const a = t * Math.PI * 3.0 + su * 10 + k * Math.PI;
                  const sr = (22 + t * 24) * scale;
                  const px = tp.x + Math.cos(a) * sr;
                  const py = tp.y + Math.sin(a) * sr * 0.54 - (t - 0.5) * 18 * scale;
                  if (s === 0) ctx.moveTo(px, py);
                  else ctx.lineTo(px, py);
                }
                ctx.stroke();
              }
              ctx.restore();
            }
            // Pop open into sparkles & colourful storybook flower petals!
            if (u >= 0.68 && Array.isArray(fx.petals)) {
              const pu = Math.min(1, (u - 0.68) / 0.32);
              ctx.save();
              ctx.globalAlpha = Math.max(0, 1 - pu * 0.85);
              fx.petals.forEach((pt) => {
                const px = tp.x + pt.vx * pu * 1.35 * scale;
                const py = tp.y + (pt.vy * pu + 34 * pu * pu) * scale;
                const r = pt.sz * scale * (0.7 + (1 - pu) * 0.45);
                ctx.save();
                ctx.translate(px, py);
                ctx.rotate(pt.rot + pu * 5.5);
                ctx.fillStyle = pt.color;
                ctx.strokeStyle = '#4c2b1a';
                ctx.lineWidth = 1.6 * scale;
                // Cute 5-petal storybook flower blossom!
                for (let p = 0; p < 5; p++) {
                  const pa = (p / 5) * Math.PI * 2;
                  ctx.beginPath();
                  ctx.ellipse(Math.cos(pa) * r * 0.55, Math.sin(pa) * r * 0.55, r * 0.52, r * 0.34, pa, 0, Math.PI * 2);
                  ctx.fill();
                  ctx.stroke();
                }
                ctx.fillStyle = '#fff9c4';
                ctx.beginPath();
                ctx.arc(0, 0, r * 0.30, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
              });
              ctx.restore();
            }
          } else if (fx.classId === 'astral_mystic') {
            // Constellation Nova: bright golden constellation lines snap together + falling star bursts in the centre!
            const centerP = { x: tp.x, y: tp.y - 18 * scale };
            const nodes = [
              { x: centerP.x - 56 * scale, y: centerP.y - 28 * scale },
              { x: centerP.x - 18 * scale, y: centerP.y - 54 * scale },
              { x: centerP.x + 36 * scale, y: centerP.y - 42 * scale },
              { x: centerP.x + 58 * scale, y: centerP.y - 4 * scale },
              { x: centerP.x + 22 * scale, y: centerP.y + 24 * scale },
              { x: centerP.x - 40 * scale, y: centerP.y + 18 * scale },
            ];
            if (u >= 0.08 && u <= 0.84) {
              const cu = (u - 0.08) / 0.76;
              const cFade = cu > 0.72 ? Math.max(0, 1 - (cu - 0.72) / 0.28) : 1;
              ctx.save();
              ctx.globalAlpha = cFade;
              // Snap golden constellation lines sequentially around the floating monster!
              const segs = nodes.length;
              for (let i = 0; i < segs; i++) {
                const segT = Math.max(0, Math.min(1, (cu * 2.4 - i * 0.16) / 0.24));
                if (segT <= 0) continue;
                const a = nodes[i];
                const b = nodes[(i + 1) % segs];
                const ex = a.x + (b.x - a.x) * segT;
                const ey = a.y + (b.y - a.y) * segT;
                ctx.strokeStyle = '#4c2b1a';
                ctx.lineWidth = 4.6 * scale;
                ctx.beginPath();
                ctx.moveTo(a.x, a.y);
                ctx.lineTo(ex, ey);
                ctx.stroke();
                ctx.strokeStyle = '#ffe55c';
                ctx.lineWidth = 2.6 * scale;
                ctx.stroke();
              }
              // Glowing star vertices at each constellation point
              nodes.forEach((nd, ni) => {
                const show = cu * 2.4 >= ni * 0.16;
                if (!show) return;
                const sr = (7.5 + Math.sin(u * 14 + ni) * 1.5) * scale;
                ctx.fillStyle = '#fff5a8';
                ctx.strokeStyle = '#4c2b1a';
                ctx.lineWidth = 1.6 * scale;
                ctx.beginPath();
                for (let j = 0; j < 8; j++) {
                  const rr = j % 2 === 0 ? sr : sr * 0.34;
                  const ja = (j / 8) * Math.PI * 2;
                  if (j === 0) ctx.moveTo(nd.x + Math.cos(ja) * rr, nd.y + Math.sin(ja) * rr);
                  else ctx.lineTo(nd.x + Math.cos(ja) * rr, nd.y + Math.sin(ja) * rr);
                }
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
              });
              ctx.restore();
            }
            // Falling star streaking down into the centre!
            if (u >= 0.24 && u <= 0.48) {
              const fu = (u - 0.24) / 0.24;
              const startX = centerP.x + 86 * scale;
              const startY = centerP.y - 120 * scale;
              const curX = startX + (centerP.x - startX) * fu;
              const curY = startY + (centerP.y - startY) * fu;
              const tailF = Math.max(0, fu - 0.45);
              const tailX = startX + (centerP.x - startX) * tailF;
              const tailY = startY + (centerP.y - startY) * tailF;
              ctx.save();
              ctx.strokeStyle = '#c48aff';
              ctx.lineWidth = 10 * scale;
              ctx.beginPath();
              ctx.moveTo(tailX, tailY);
              ctx.lineTo(curX, curY);
              ctx.stroke();
              ctx.strokeStyle = '#ffe85c';
              ctx.lineWidth = 5 * scale;
              ctx.stroke();
              const sr = 15 * scale;
              ctx.fillStyle = '#fffdf0';
              ctx.strokeStyle = '#4c2b1a';
              ctx.lineWidth = 2.2 * scale;
              ctx.beginPath();
              for (let j = 0; j < 10; j++) {
                const rr = j % 2 === 0 ? sr : sr * 0.42;
                const ja = (j / 10) * Math.PI * 2 + fu * 5;
                if (j === 0) ctx.moveTo(curX + Math.cos(ja) * rr, curY + Math.sin(ja) * rr);
                else ctx.lineTo(curX + Math.cos(ja) * rr, curY + Math.sin(ja) * rr);
              }
              ctx.closePath();
              ctx.fill();
              ctx.stroke();
              ctx.restore();
            }
            // Radiant falling-star nova burst right in the centre!
            if (u >= 0.44 && u <= 0.88) {
              const nu = (u - 0.44) / 0.44;
              const nAlpha = Math.max(0, 1 - nu);
              const nr = (20 + nu * 42) * scale;
              ctx.save();
              ctx.globalAlpha = nAlpha;
              ctx.fillStyle = '#ffe666';
              ctx.strokeStyle = '#4c2b1a';
              ctx.lineWidth = 2.6 * scale;
              ctx.beginPath();
              for (let j = 0; j < 16; j++) {
                const rr = j % 2 === 0 ? nr : nr * 0.36;
                const ja = (j / 16) * Math.PI * 2 + nu * 1.2;
                if (j === 0) ctx.moveTo(centerP.x + Math.cos(ja) * rr, centerP.y + Math.sin(ja) * rr);
                else ctx.lineTo(centerP.x + Math.cos(ja) * rr, centerP.y + Math.sin(ja) * rr);
              }
              ctx.closePath();
              ctx.fill();
              ctx.stroke();
              ctx.fillStyle = '#ffffff';
              ctx.beginPath();
              ctx.arc(centerP.x, centerP.y, nr * 0.30, 0, Math.PI * 2);
              ctx.fill();
              ctx.restore();
            }
          }
          ctx.restore();
        });
      }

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
        if ((sb.delay || 0) > 0) {
          // Subtle hand/weapon charge glint during hero cast wind-up before beam fires
          ctx.save();
          ctx.fillStyle = '#fff5ff';
          ctx.strokeStyle = sb.color || '#d48aff';
          ctx.lineWidth = 2.5 * scale;
          ctx.beginPath();
          ctx.arc(p1.x, p1.y, 9 * scale, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
          return;
        }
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
        if ((mt.delay || 0) > 0) return;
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
          ctx.globalAlpha = Math.max(0, (1 - boomU) * 0.72);
          ctx.strokeStyle = mt.color || '#ff9c38';
          ctx.lineWidth = (5.5 - boomU * 3.0) * scale;
          ctx.beginPath();
          ctx.ellipse(tp.x, tp.y + 8 * scale, (22 + boomU * 34) * scale, (12 + boomU * 18) * scale, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      });

      // Pet Battle Assist Projectiles (8 Custom Storybook Animations + 5/5 Crowned Bestie Star Trail!)
      state.petProjectiles.forEach((pp) => {
        const u = Math.min(1, 1 - pp.life / pp.maxLife);
        const p1 = World.worldToScreen(pp.sx, pp.sy);
        const p2 = World.worldToScreen(pp.tx, pp.ty);
        const curX = p1.x + (p2.x - p1.x) * u;
        const curY = p1.y + (p2.y - p1.y) * u - Math.sin(u * Math.PI) * 20 * scale;
        ctx.save();
        if (pp.kind === 'heal' || pp.kind === 'beam') {
          ctx.globalAlpha = Math.max(0, 1 - u * 0.9);
          ctx.lineCap = 'round';
          const bands = ['#ff7eb6', '#ffe066', '#6df5e6'];
          bands.forEach((bCol, bi) => {
            const off = (bi - 1) * 5 * scale;
            ctx.strokeStyle = bCol;
            ctx.lineWidth = 7 * scale * (1 - u * 0.35);
            ctx.beginPath();
            ctx.moveTo(p1.x, p1.y + off);
            ctx.lineTo(p2.x, p2.y + off);
            ctx.stroke();
          });
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 3 * scale;
          ctx.beginPath();
          ctx.moveTo(p1.x, p1.y);
          ctx.lineTo(p2.x, p2.y);
          ctx.stroke();
        } else if (pp.kind === 'bolt') {
          // Jagged cyan-gold lightning bolt!
          ctx.globalAlpha = Math.max(0, 1 - u * 0.85);
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          const segs = 6;
          const dx = p2.x - p1.x;
          const dy = p2.y - p1.y;
          const len = Math.hypot(dx, dy) || 1;
          const nx = -dy / len;
          const ny = dx / len;
          const pts = [];
          for (let s = 0; s <= segs; s++) {
            const t = s / segs;
            const jag = s === 0 || s === segs ? 0 : (s % 2 === 0 ? 1 : -1) * 11 * scale;
            pts.push({ x: p1.x + dx * t + nx * jag, y: p1.y + dy * t + ny * jag });
          }
          ctx.strokeStyle = '#4c2b1a';
          ctx.lineWidth = 8.5 * scale;
          ctx.beginPath();
          pts.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
          ctx.stroke();
          ctx.strokeStyle = pp.color || '#78eaff';
          ctx.lineWidth = 5 * scale;
          ctx.stroke();
          ctx.strokeStyle = '#fff9c4';
          ctx.lineWidth = 2.2 * scale;
          ctx.stroke();
        } else if (pp.kind === 'bubble') {
          // Wobbling translucent aqua bubble that pops into splashes!
          const wobX = 1 + Math.sin(u * Math.PI * 6) * 0.14;
          const wobY = 1 - Math.sin(u * Math.PI * 6) * 0.14;
          const r = 13 * scale * (u > 0.82 ? 1 + (u - 0.82) * 2.2 : 1);
          ctx.globalAlpha = u > 0.88 ? Math.max(0, 1 - (u - 0.88) / 0.12) : 0.92;
          ctx.translate(curX, curY);
          ctx.scale(wobX, wobY);
          ctx.fillStyle = 'rgba(109, 245, 230, 0.45)';
          ctx.strokeStyle = '#4c2b1a';
          ctx.lineWidth = 3 * scale;
          ctx.beginPath();
          ctx.arc(0, 0, r, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.strokeStyle = '#a8fff5';
          ctx.lineWidth = 1.6 * scale;
          ctx.stroke();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(-r * 0.32, -r * 0.32, r * 0.24, 0, Math.PI * 2);
          ctx.fill();
        } else if (pp.kind === 'star') {
          // Spinning 5-point golden wisdom star!
          ctx.translate(curX, curY);
          ctx.rotate(u * Math.PI * 4 + (pp.index || 0));
          const outerR = 11 * scale;
          const innerR = 5 * scale;
          ctx.fillStyle = '#ffe070';
          ctx.strokeStyle = '#4c2b1a';
          ctx.lineWidth = 2.6 * scale;
          ctx.beginPath();
          for (let k = 0; k < 10; k++) {
            const rad = k % 2 === 0 ? outerR : innerR;
            const a = (k * Math.PI) / 5 - Math.PI / 2;
            const sx = Math.cos(a) * rad;
            const sy = Math.sin(a) * rad;
            if (k === 0) ctx.moveTo(sx, sy);
            else ctx.lineTo(sx, sy);
          }
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else if (pp.kind === 'stomp') {
          // Multi-ring green dino ground shockwave + dizzy stars!
          ctx.globalAlpha = Math.max(0, 1 - u);
          const r1 = (14 + u * 44) * scale;
          const r2 = (8 + u * 28) * scale;
          ctx.strokeStyle = '#4c2b1a';
          ctx.lineWidth = 6 * scale * (1 - u * 0.5);
          ctx.beginPath();
          ctx.ellipse(p2.x, p2.y, r1, r1 * 0.44, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.strokeStyle = pp.color || '#7cf272';
          ctx.lineWidth = 3.2 * scale * (1 - u * 0.5);
          ctx.stroke();
          ctx.beginPath();
          ctx.ellipse(p2.x, p2.y, r2, r2 * 0.44, 0, 0, Math.PI * 2);
          ctx.stroke();
        } else if (pp.kind === 'foxfire') {
          // Swirling lavender-pink teardrop fox-fire flame!
          const swirl = Math.sin(u * Math.PI * 4 + (pp.index || 0) * 2.1) * 14 * scale;
          ctx.translate(curX, curY + swirl * 0.5);
          ctx.fillStyle = '#e2a3ff';
          ctx.strokeStyle = '#4c2b1a';
          ctx.lineWidth = 2.6 * scale;
          ctx.beginPath();
          ctx.moveTo(0, -12 * scale);
          ctx.quadraticCurveTo(10 * scale, 0, 0, 9 * scale);
          ctx.quadraticCurveTo(-10 * scale, 0, 0, -12 * scale);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#fff0ff';
          ctx.beginPath();
          ctx.arc(0, 2 * scale, 3.6 * scale, 0, Math.PI * 2);
          ctx.fill();
        } else if (pp.kind === 'fire_dive') {
          // Blazing orange-gold phoenix flame comet arc!
          const ang = Math.atan2(p2.y - p1.y, p2.x - p1.x);
          ctx.translate(curX, curY - Math.sin(u * Math.PI) * 16 * scale);
          ctx.rotate(ang);
          ctx.fillStyle = '#ff9633';
          ctx.strokeStyle = '#4c2b1a';
          ctx.lineWidth = 2.8 * scale;
          ctx.beginPath();
          ctx.moveTo(14 * scale, 0);
          ctx.quadraticCurveTo(2 * scale, -11 * scale, -15 * scale, 0);
          ctx.quadraticCurveTo(2 * scale, 11 * scale, 14 * scale, 0);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#fff099';
          ctx.beginPath();
          ctx.arc(3 * scale, 0, 4.5 * scale, 0, Math.PI * 2);
          ctx.fill();
        } else if (pp.kind === 'solar_fireball') {
          // Large crimson-gold solar fireball with flame corona!
          ctx.translate(curX, curY);
          ctx.rotate(u * Math.PI * 3);
          const outerR = 16 * scale;
          const innerR = 10 * scale;
          ctx.fillStyle = '#ff5722';
          ctx.strokeStyle = '#4c2b1a';
          ctx.lineWidth = 3 * scale;
          ctx.beginPath();
          for (let k = 0; k < 16; k++) {
            const rad = k % 2 === 0 ? outerR : innerR;
            const a = (k * Math.PI) / 8;
            const sx = Math.cos(a) * rad;
            const sy = Math.sin(a) * rad;
            if (k === 0) ctx.moveTo(sx, sy);
            else ctx.lineTo(sx, sy);
          }
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#ffe066';
          ctx.beginPath();
          ctx.arc(0, 0, 7 * scale, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = pp.color || '#78eaff';
          ctx.strokeStyle = '#4c2b1a';
          ctx.lineWidth = 2.5 * scale;
          ctx.beginPath();
          ctx.arc(curX, curY, 8 * scale, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();

        // 5/5 Crowned Bestie golden 4-point star-trail flourish!
        if (pp.isCrowned && pp.kind !== 'stomp') {
          const tx = p1.x + (p2.x - p1.x) * Math.max(0, u - 0.14);
          const ty = p1.y + (p2.y - p1.y) * Math.max(0, u - 0.14) - Math.sin(Math.max(0, u - 0.14) * Math.PI) * 20 * scale;
          ctx.save();
          ctx.translate(tx, ty);
          ctx.fillStyle = '#ffe259';
          ctx.strokeStyle = '#4c2b1a';
          ctx.lineWidth = 1.8 * scale;
          ctx.beginPath();
          const sr = 6.5 * scale;
          ctx.moveTo(0, -sr);
          ctx.quadraticCurveTo(sr * 0.25, -sr * 0.25, sr, 0);
          ctx.quadraticCurveTo(sr * 0.25, sr * 0.25, 0, sr);
          ctx.quadraticCurveTo(-sr * 0.25, sr * 0.25, -sr, 0);
          ctx.quadraticCurveTo(-sr * 0.25, -sr * 0.25, 0, -sr);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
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
        if ((s.delay || 0) > 0) return;
        const p = World.worldToScreen(s.x, s.y - 0.025);
        const u = Math.max(0, Math.min(1, 1 - s.life / s.maxLife));
        const { vh } = getViewportSize(ctx);
        const rawR = s.radius * World.camera.mapW;
        // Clamp crescent radius cleanly inside the viewport so Hit 2 never clips off the top on mobile landscape!
        const r = Math.min(rawR, vh * 0.22);
        const safePy = Math.max(r + 18 * scale, Math.min(vh - 22 * scale, p.y));
        const dir = s.swingDir === -1 ? -1 : 1;
        const slashFill =
          hasCustomSwordSlash && swordVis && swordVis.rainbow
            ? `hsl(${Math.floor((state.time * 360) % 360)}, 96%, 62%)`
            : hasCustomSwordSlash && swordVis && swordVis.slashColor
            ? swordVis.slashColor
            : s.isRainbow
            ? `hsl(${Math.floor((state.time * 360) % 360)}, 96%, 62%)`
            : s.comboStep === 2
            ? '#4fd4ff'
            : '#ffd43b';
        const coreCol = (swordVis && swordVis.coreColor) || '#fffdf2';

        // Dynamic sweeping tapered crescent blade with crisp #4c2b1a storybook outline
        const leadEase = 1 - Math.pow(1 - Math.min(1, u * 2.4), 3);
        const tailEase = Math.pow(Math.max(0, (u - 0.14) / 0.86), 1.6);
        const a0 = (-1.12 + tailEase * 1.92) * dir;
        const a1 = (-1.12 + leadEase * 2.28) * dir;
        const span = Math.abs(a1 - a0);
        if (span > 0.08) {
          const maxThick = (s.isBig ? 18 : s.comboStep === 2 ? 15 : 13) * scale * (1 - u * 0.35);
          const steps = 14;
          const outerPts = [];
          const innerPts = [];
          for (let i = 0; i <= steps; i++) {
            const t = i / steps;
            const ang = a0 + (a1 - a0) * t;
            const taper = Math.sin(t * Math.PI);
            const thick = maxThick * Math.pow(taper, 0.72);
            const rOut = r + thick * 0.30;
            const rIn = Math.max(4, r - thick * 0.84);
            outerPts.push([Math.cos(ang) * rOut, Math.sin(ang) * rOut]);
            innerPts.push([Math.cos(ang) * rIn, Math.sin(ang) * rIn]);
          }
          ctx.save();
          ctx.translate(p.x, safePy);
          ctx.rotate(s.angle);
          ctx.globalAlpha = Math.max(0, Math.min(1, (1 - u) * 1.35));

          // Main crescent body + crisp storybook dark-ink border
          ctx.beginPath();
          ctx.moveTo(outerPts[0][0], outerPts[0][1]);
          for (let i = 1; i <= steps; i++) ctx.lineTo(outerPts[i][0], outerPts[i][1]);
          for (let i = steps; i >= 0; i--) ctx.lineTo(innerPts[i][0], innerPts[i][1]);
          ctx.closePath();
          ctx.fillStyle = slashFill;
          ctx.fill();
          ctx.lineWidth = Math.max(1.8, 2.6 * scale);
          ctx.lineJoin = 'round';
          ctx.strokeStyle = '#4c2b1a';
          ctx.stroke();

          // Bright white inner blade shine ribbon
          ctx.beginPath();
          for (let i = 1; i < steps; i++) {
            const t = i / steps;
            const ang = a0 + (a1 - a0) * t;
            const rMid = r + maxThick * 0.08 * Math.sin(t * Math.PI);
            const px = Math.cos(ang) * rMid;
            const py = Math.sin(ang) * rMid;
            if (i === 1) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.strokeStyle = coreCol;
          ctx.lineCap = 'round';
          ctx.lineWidth = Math.max(2, (s.isBig ? 6 : 4) * scale * (1 - u * 0.4));
          ctx.stroke();

          // 3 crisp 4-point star glints trailing along the crescent ridge
          for (let k = 0; k < 3; k++) {
            const kt = 0.25 + k * 0.28;
            const kang = a0 + (a1 - a0) * kt;
            const sx = Math.cos(kang) * (r + (k % 2 === 0 ? 4 : -3) * scale);
            const sy = Math.sin(kang) * (r + (k % 2 === 0 ? 4 : -3) * scale);
            const sr = (s.isBig ? 7.5 : 5.5) * scale * (1 - u * 0.6);
            if (sr > 1.2) {
              ctx.save();
              ctx.translate(sx, sy);
              ctx.rotate(u * 3 + k);
              ctx.fillStyle = coreCol;
              ctx.strokeStyle = '#4c2b1a';
              ctx.lineWidth = 1.4 * scale;
              ctx.beginPath();
              for (let j = 0; j < 8; j++) {
                const rr = j % 2 === 0 ? sr : sr * 0.34;
                const ja = (j / 8) * Math.PI * 2;
                if (j === 0) ctx.moveTo(Math.cos(ja) * rr, Math.sin(ja) * rr);
                else ctx.lineTo(Math.cos(ja) * rr, Math.sin(ja) * rr);
              }
              ctx.closePath();
              ctx.fill();
              ctx.stroke();
              ctx.restore();
            }
          }
          ctx.restore();
        }

        // Crisp 4-point impact star directly on the monster's body!
        if (s.tx != null && s.ty != null && u < 0.68) {
          const hitP = World.worldToScreen(s.tx, s.ty);
          const iu = u / 0.68;
          const starR = (s.isBig ? 24 : 16) * scale * (0.55 + Math.sin(iu * Math.PI) * 0.65);
          ctx.save();
          ctx.translate(hitP.x, hitP.y);
          ctx.rotate(s.angle + (dir > 0 ? 0.35 : -0.35) + iu * 0.4);
          ctx.globalAlpha = Math.max(0, 1 - iu);
          ctx.fillStyle = coreCol;
          ctx.strokeStyle = '#4c2b1a';
          ctx.lineWidth = Math.max(1.8, 2.4 * scale);
          ctx.beginPath();
          for (let j = 0; j < 8; j++) {
            const rr = j % 2 === 0 ? starR : starR * 0.32;
            const ja = (j / 8) * Math.PI * 2;
            if (j === 0) ctx.moveTo(Math.cos(ja) * rr, Math.sin(ja) * rr);
            else ctx.lineTo(Math.cos(ja) * rr, Math.sin(ja) * rr);
          }
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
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
        if ((ef.delay || 0) > 0) {
          // Hero is visibly coiling/aiming in attack pose — show subtle weapon charge glint at hand origin
          const pCharge = World.worldToScreen(ef.sx, ef.sy);
          ctx.save();
          ctx.fillStyle = '#fffdf0';
          ctx.strokeStyle = ef.tintColor || '#ffe066';
          ctx.lineWidth = 2.2 * scale;
          ctx.beginPath();
          ctx.arc(pCharge.x, pCharge.y, 7 * scale, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
          return;
        }
        ctx.save();
        ctx.globalAlpha = alpha;
        if (ef.kind === 'silk_ranger') {
          // Silk Ranger: ZERO floating bow!
          // Hit 1: fast, taut glowing pink-and-white silk zip-line from hand to monster + silk-splat spark!
          // Hit 2: double criss-cross silk strand giving the monster a playful tug!
          const col = dynTint || '#ff6fb7';
          const travelT = Math.min(1, u / 0.34);
          const step = ef.comboStep || 1;
          const drawSilkStrand = (x0, y0, x1, y1, bendPx, strandCol, widthMul) => {
            const mx = (x0 + x1) * 0.5;
            const my = (y0 + y1) * 0.5 + bendPx;
            ctx.lineCap = 'round';
            ctx.strokeStyle = '#4c2b1a';
            ctx.lineWidth = (6.8 * widthMul) * scale;
            ctx.beginPath();
            ctx.moveTo(x0, y0);
            ctx.quadraticCurveTo(mx, my, x1, y1);
            ctx.stroke();
            ctx.strokeStyle = strandCol;
            ctx.lineWidth = (4.4 * widthMul) * scale;
            ctx.stroke();
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = (1.9 * widthMul) * scale;
            ctx.stroke();
          };
          const ax = p1.x + (p2.x - p1.x) * travelT;
          const ay = p1.y + (p2.y - p1.y) * travelT;
          if (step >= 2) {
            // Double criss-cross silk strands weaving from her hand onto the monster!
            const bow = Math.sin(travelT * Math.PI) * 14 * scale;
            drawSilkStrand(p1.x, p1.y - 3 * scale, ax, ay + 6 * scale, -bow, col, 1.0);
            drawSilkStrand(p1.x, p1.y + 3 * scale, ax, ay - 6 * scale, bow, '#66ebff', 0.92);
          } else {
            // Crisp taut pink-and-white silk zip-line straight from her outstretched hand!
            drawSilkStrand(p1.x, p1.y, ax, ay, -3 * scale * Math.sin(travelT * Math.PI), col, 1.05);
          }
          // Glowing silk shimmer knot at the leading tip while travelling
          if (travelT < 0.96) {
            ctx.fillStyle = '#ffffff';
            ctx.strokeStyle = col;
            ctx.lineWidth = 2.4 * scale;
            ctx.beginPath();
            ctx.arc(ax, ay, 5.5 * scale, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          }
          // Crisp silk-splat spark on impact (no giant ring!)
          if (travelT >= 0.88) {
            const splatU = Math.min(1, (u - 0.30) / 0.55);
            const sAlpha = Math.max(0, 1 - splatU);
            ctx.save();
            ctx.globalAlpha = alpha * sAlpha;
            const rays = step >= 2 ? 8 : 6;
            for (let k = 0; k < rays; k++) {
              const a = (k / rays) * Math.PI * 2 + (step >= 2 ? 0.3 : 0.15);
              const rIn = 4 * scale;
              const rOut = (14 + splatU * (step >= 2 ? 22 : 16)) * scale;
              ctx.strokeStyle = '#4c2b1a';
              ctx.lineWidth = 4.0 * scale;
              ctx.beginPath();
              ctx.moveTo(p2.x + Math.cos(a) * rIn, p2.y + Math.sin(a) * rIn);
              ctx.lineTo(p2.x + Math.cos(a) * rOut, p2.y + Math.sin(a) * rOut);
              ctx.stroke();
              ctx.strokeStyle = k % 2 === 0 ? col : '#ffffff';
              ctx.lineWidth = 2.2 * scale;
              ctx.stroke();
            }
            // Bright 4-point silk-splat star core
            const cr = (11 - splatU * 4) * scale;
            ctx.fillStyle = '#fff5fb';
            ctx.strokeStyle = col;
            ctx.lineWidth = 2.0 * scale;
            ctx.beginPath();
            for (let j = 0; j < 8; j++) {
              const rr = j % 2 === 0 ? cr : cr * 0.36;
              const ja = (j / 8) * Math.PI * 2;
              if (j === 0) ctx.moveTo(p2.x + Math.cos(ja) * rr, p2.y + Math.sin(ja) * rr);
              else ctx.lineTo(p2.x + Math.cos(ja) * rr, p2.y + Math.sin(ja) * rr);
            }
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.restore();
          }
        } else if (ef.kind === 'astral_mystic') {
          // Astral Mystic: bright travelling purple-and-gold starburst bolts (larger twin bolts on Hit 2)!
          const col = dynTint || '#ffe04d';
          const travelT = Math.min(1, u / 0.34);
          const step = ef.comboStep || 1;
          const drawStarburstBolt = (bx, by, tx0, ty0, outerR, rotOff) => {
            // Sparkling purple-and-gold comet ribbon trail
            ctx.lineCap = 'round';
            ctx.strokeStyle = '#7e48eb';
            ctx.lineWidth = outerR * 0.85;
            ctx.beginPath();
            ctx.moveTo(tx0, ty0);
            ctx.lineTo(bx, by);
            ctx.stroke();
            ctx.strokeStyle = '#ffe566';
            ctx.lineWidth = outerR * 0.36;
            ctx.stroke();
            // Outer purple 8-point star with crisp storybook outline
            ctx.save();
            ctx.translate(bx, by);
            ctx.rotate(u * 9 + rotOff);
            ctx.fillStyle = '#9c5cff';
            ctx.strokeStyle = '#4c2b1a';
            ctx.lineWidth = 2.2 * scale;
            ctx.beginPath();
            for (let k = 0; k < 16; k++) {
              const a = (k / 16) * Math.PI * 2;
              const rr = k % 2 === 0 ? outerR : outerR * 0.44;
              if (k === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
              else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
            }
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            // Inner golden starburst core
            ctx.rotate(Math.PI / 8);
            ctx.fillStyle = col;
            ctx.beginPath();
            for (let k = 0; k < 16; k++) {
              const a = (k / 16) * Math.PI * 2;
              const rr = k % 2 === 0 ? outerR * 0.72 : outerR * 0.30;
              if (k === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
              else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
            }
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = '#fffdf2';
            ctx.beginPath();
            ctx.arc(0, 0, outerR * 0.28, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          };
          const tailT = Math.max(0, travelT - 0.36);
          if (step >= 2) {
            // Larger twin purple-and-gold starburst bolts!
            [-1, 1].forEach((side, bi) => {
              const arc = Math.sin(travelT * Math.PI) * 14 * scale * side;
              const tailArc = Math.sin(tailT * Math.PI) * 14 * scale * side;
              const bx = p1.x + (p2.x - p1.x) * travelT;
              const by = p1.y + (p2.y - p1.y) * travelT + arc;
              const btx = p1.x + (p2.x - p1.x) * tailT;
              const bty = p1.y + (p2.y - p1.y) * tailT + tailArc;
              drawStarburstBolt(bx, by, btx, bty, 14.5 * scale, bi * 0.9);
            });
          } else {
            const bx = p1.x + (p2.x - p1.x) * travelT;
            const by = p1.y + (p2.y - p1.y) * travelT - Math.sin(travelT * Math.PI) * 8 * scale;
            const btx = p1.x + (p2.x - p1.x) * tailT;
            const bty = p1.y + (p2.y - p1.y) * tailT - Math.sin(tailT * Math.PI) * 8 * scale;
            drawStarburstBolt(bx, by, btx, bty, 12.5 * scale, 0);
          }
          if (travelT >= 0.88) {
            const burstU = Math.min(1, (u - 0.30) / 0.56);
            const r = (step >= 2 ? 28 : 22) * scale * (0.55 + burstU * 0.65);
            ctx.save();
            ctx.globalAlpha = alpha * Math.max(0, 1 - burstU * 0.85);
            ctx.fillStyle = '#9c5cff';
            ctx.strokeStyle = '#4c2b1a';
            ctx.lineWidth = 2.4 * scale;
            ctx.beginPath();
            for (let k = 0; k < 16; k++) {
              const a = (k / 16) * Math.PI * 2 + burstU * 1.1;
              const rr = k % 2 === 0 ? r : r * 0.42;
              if (k === 0) ctx.moveTo(p2.x + Math.cos(a) * rr, p2.y + Math.sin(a) * rr);
              else ctx.lineTo(p2.x + Math.cos(a) * rr, p2.y + Math.sin(a) * rr);
            }
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = col;
            ctx.beginPath();
            for (let k = 0; k < 16; k++) {
              const a = (k / 16) * Math.PI * 2 + burstU * 1.1 + Math.PI / 16;
              const rr = k % 2 === 0 ? r * 0.68 : r * 0.28;
              if (k === 0) ctx.moveTo(p2.x + Math.cos(a) * rr, p2.y + Math.sin(a) * rr);
              else ctx.lineTo(p2.x + Math.cos(a) * rr, p2.y + Math.sin(a) * rr);
            }
            ctx.closePath();
            ctx.fill();
            ctx.restore();
          }
        } else if (ef.kind === 'sunstone_artificer') {
          // Sunstone Artificer: bright, fast golden-orange energy blast with trailing sun-sparks
          // visibly travelling all the way from his gauntlet into the monster!
          const col = dynTint || '#ff881a';
          const step = ef.comboStep || 1;
          const ang = Math.atan2(p2.y - p1.y, p2.x - p1.x);
          const travelT = Math.min(1, u / 0.34);
          // Brief bright gauntlet launch flash
          if (u < 0.24) {
            const mfR = (12 + (1 - u / 0.24) * 8) * scale;
            ctx.fillStyle = '#fff9c4';
            ctx.strokeStyle = '#ff7b1a';
            ctx.lineWidth = 2.4 * scale;
            ctx.beginPath();
            for (let k = 0; k < 10; k++) {
              const a = (k / 10) * Math.PI * 2;
              const rr = k % 2 === 0 ? mfR : mfR * 0.44;
              if (k === 0) ctx.moveTo(p1.x + Math.cos(a) * rr, p1.y + Math.sin(a) * rr);
              else ctx.lineTo(p1.x + Math.cos(a) * rr, p1.y + Math.sin(a) * rr);
            }
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          }
          const mx = p1.x + (p2.x - p1.x) * travelT;
          const my = p1.y + (p2.y - p1.y) * travelT;
          const tailT = Math.max(0, travelT - 0.50);
          const mtx = p1.x + (p2.x - p1.x) * tailT;
          const mty = p1.y + (p2.y - p1.y) * tailT;
          const bSize = (step >= 2 ? 1.24 : 1.0) * scale;
          // Blazing energy stream tail from gauntlet to blast head
          ctx.lineCap = 'round';
          ctx.strokeStyle = '#4c2b1a';
          ctx.lineWidth = 13.5 * bSize;
          ctx.beginPath();
          ctx.moveTo(mtx, mty);
          ctx.lineTo(mx, my);
          ctx.stroke();
          ctx.strokeStyle = col;
          ctx.lineWidth = 9.5 * bSize;
          ctx.stroke();
          ctx.strokeStyle = '#fff078';
          ctx.lineWidth = 4.6 * bSize;
          ctx.stroke();

          // 5 trailing golden sun-sparks along the flight path!
          for (let s = 1; s <= 5; s++) {
            const st = Math.max(0, travelT - s * 0.09);
            const sx = p1.x + (p2.x - p1.x) * st + Math.sin(s * 2.7 + u * 18) * 6 * scale;
            const sy = p1.y + (p2.y - p1.y) * st + Math.cos(s * 3.1 + u * 18) * 6 * scale;
            const sr = (5.5 - s * 0.65) * bSize;
            ctx.fillStyle = s % 2 === 0 ? '#ff9d24' : '#fff394';
            ctx.strokeStyle = '#4c2b1a';
            ctx.lineWidth = 1.4 * scale;
            ctx.beginPath();
            for (let j = 0; j < 8; j++) {
              const rr = j % 2 === 0 ? sr : sr * 0.36;
              const ja = (j / 8) * Math.PI * 2;
              if (j === 0) ctx.moveTo(sx + Math.cos(ja) * rr, sy + Math.sin(ja) * rr);
              else ctx.lineTo(sx + Math.cos(ja) * rr, sy + Math.sin(ja) * rr);
            }
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          }

          // Chunky teardrop golden-orange energy blast head
          ctx.save();
          ctx.translate(mx, my);
          ctx.rotate(ang);
          ctx.fillStyle = col;
          ctx.strokeStyle = '#4c2b1a';
          ctx.lineWidth = 2.6 * scale;
          ctx.beginPath();
          ctx.moveTo(16 * bSize, 0);
          ctx.quadraticCurveTo(4 * bSize, -12 * bSize, -16 * bSize, 0);
          ctx.quadraticCurveTo(4 * bSize, 12 * bSize, 16 * bSize, 0);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#ffe85c';
          ctx.beginPath();
          ctx.ellipse(3 * bSize, 0, 8.5 * bSize, 5.5 * bSize, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(5 * bSize, 0, 3.8 * bSize, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();

          if (travelT >= 0.88) {
            const popU = Math.min(1, (u - 0.30) / 0.56);
            const r = (step >= 2 ? 26 : 20) * scale * (0.55 + popU * 0.65);
            ctx.save();
            ctx.globalAlpha = alpha * Math.max(0, 1 - popU * 0.85);
            ctx.fillStyle = '#ff981a';
            ctx.strokeStyle = '#4c2b1a';
            ctx.lineWidth = 2.2 * scale;
            ctx.beginPath();
            for (let k = 0; k < 12; k++) {
              const a = (k / 12) * Math.PI * 2 + popU;
              const rr = k % 2 === 0 ? r : r * 0.45;
              if (k === 0) ctx.moveTo(p2.x + Math.cos(a) * rr, p2.y + Math.sin(a) * rr);
              else ctx.lineTo(p2.x + Math.cos(a) * rr, p2.y + Math.sin(a) * rr);
            }
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#fff9c4';
            ctx.beginPath();
            ctx.arc(p2.x, p2.y, r * 0.38, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
        } else if (ef.kind === 'jade_brawler') {
          // Jade Brawler: ZERO skinny bar & ZERO generic ground ring!
          // Hit 1: chunky emerald punch-burst right at close-up fist contact!
          // Hit 2: snappy leaping emerald kick-burst!
          const col = dynTint || '#32e078';
          const cStep = ef.comboStep || 1;
          const fDir = ef.facing || (p2.x >= p1.x ? 1 : -1);
          const hitX = p2.x - fDir * 6 * scale;
          const hitY = p2.y + (cStep >= 2 ? -6 : -2) * scale;
          const burstPop = Math.min(1, u / 0.28);

          if (cStep >= 2) {
            // Snappy leaping emerald kick-arc crescent + radiant jade impact burst!
            const rad = 28 * scale * (0.72 + burstPop * 0.42);
            ctx.save();
            ctx.translate(hitX - fDir * 10 * scale, hitY + 4 * scale);
            ctx.scale(fDir, 1);
            const a0 = 0.85;
            const a1 = -1.25;
            ctx.lineCap = 'round';
            ctx.strokeStyle = '#4c2b1a';
            ctx.lineWidth = (15 - u * 5) * scale;
            ctx.beginPath();
            ctx.arc(0, 0, rad, a1, a0);
            ctx.stroke();
            ctx.strokeStyle = col;
            ctx.lineWidth = (10 - u * 3.5) * scale;
            ctx.stroke();
            ctx.strokeStyle = '#e8fff0';
            ctx.lineWidth = (4 - u * 1.5) * scale;
            ctx.stroke();
            ctx.restore();
          } else {
            // Chunky emerald fist-impact shock crescent right in front of the dashed fist!
            const shockR = (16 + burstPop * 18) * scale;
            ctx.save();
            ctx.translate(hitX - fDir * 4 * scale, hitY);
            ctx.scale(fDir, 1);
            ctx.lineCap = 'round';
            ctx.strokeStyle = '#4c2b1a';
            ctx.lineWidth = (12 - u * 4) * scale;
            ctx.beginPath();
            ctx.arc(0, 0, shockR, -0.95, 0.95);
            ctx.stroke();
            ctx.strokeStyle = col;
            ctx.lineWidth = (7.5 - u * 2.5) * scale;
            ctx.stroke();
            ctx.strokeStyle = '#d4ffe4';
            ctx.lineWidth = (3.2 - u * 1.0) * scale;
            ctx.stroke();
            ctx.restore();
          }

          // Chunky emerald starburst + 5 diamond crystal shards right on contact!
          const ir = (cStep >= 2 ? 24 : 21) * scale * (0.55 + burstPop * 0.55);
          ctx.save();
          ctx.translate(hitX, hitY);
          ctx.fillStyle = '#d4ffe4';
          ctx.strokeStyle = '#4c2b1a';
          ctx.lineWidth = 2.6 * scale;
          ctx.beginPath();
          for (let k = 0; k < 12; k++) {
            const a = (k / 12) * Math.PI * 2 + (cStep >= 2 ? 0.35 : 0);
            const rr = k % 2 === 0 ? ir : ir * 0.44;
            if (k === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
            else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
          }
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          // Popping emerald crystal shards!
          for (let s = 0; s < 5; s++) {
            const sa = (s / 5) * Math.PI * 2 + 0.4;
            const sd = (10 + u * 28) * scale;
            const sx = Math.cos(sa) * sd;
            const sy = Math.sin(sa) * sd;
            const cs = (6.5 - u * 2.5) * scale;
            ctx.save();
            ctx.translate(sx, sy);
            ctx.rotate(sa);
            ctx.fillStyle = s % 2 === 0 ? '#40f088' : '#1eb85e';
            ctx.strokeStyle = '#4c2b1a';
            ctx.lineWidth = 1.6 * scale;
            ctx.beginPath();
            ctx.moveTo(cs, 0);
            ctx.lineTo(0, -cs * 0.55);
            ctx.lineTo(-cs, 0);
            ctx.lineTo(0, cs * 0.55);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.restore();
          }
          ctx.restore();
        } else if (ef.kind === 'star_guard') {
          // Foreground Star Guard: crisp outer-perimeter twinkling stars only (ring stays behind hero!)
          ctx.globalAlpha = Math.max(0, 1 - u * 0.9);
          for (let k = 0; k < 6; k++) {
            const a = (k / 6) * Math.PI * 2 + u * 1.4;
            const d = (34 + u * 26) * scale;
            const sr = (7.5 - u * 3.5) * scale;
            if (sr > 1.2) {
              const sx = p2.x + Math.cos(a) * d;
              const sy = p2.y + Math.sin(a) * d * 0.65;
              ctx.fillStyle = k % 2 === 0 ? '#fff6a8' : '#ffd838';
              ctx.strokeStyle = '#4c2b1a';
              ctx.lineWidth = 1.5 * scale;
              ctx.beginPath();
              for (let j = 0; j < 8; j++) {
                const rr = j % 2 === 0 ? sr : sr * 0.34;
                const ja = (j / 8) * Math.PI * 2;
                if (j === 0) ctx.moveTo(sx + Math.cos(ja) * rr, sy + Math.sin(ja) * rr);
                else ctx.lineTo(sx + Math.cos(ja) * rr, sy + Math.sin(ja) * rr);
              }
              ctx.closePath();
              ctx.fill();
              ctx.stroke();
            }
          }
        } else if (ef.kind === 'star_guard_burst') {
          // Golden Counter-Spark when a monster swings into Star Knight's Star Guard bubble!
          const burstR = (24 + u * 54) * scale;
          ctx.globalAlpha = Math.max(0, 1 - u * 0.92);
          // Giant radiant 8-point Golden Counter-Spark star at clash centre!
          const sr = (28 + Math.sin(Math.min(1, u * 2.2) * Math.PI) * 16) * scale * (1 - u * 0.35);
          ctx.save();
          ctx.translate(p2.x, p2.y);
          ctx.rotate(u * 1.2);
          ctx.fillStyle = '#ffe44d';
          ctx.strokeStyle = '#4c2b1a';
          ctx.lineWidth = 2.8 * scale;
          ctx.beginPath();
          for (let j = 0; j < 16; j++) {
            const rr = j % 2 === 0 ? sr : sr * 0.32;
            const ja = (j / 16) * Math.PI * 2;
            if (j === 0) ctx.moveTo(Math.cos(ja) * rr, Math.sin(ja) * rr);
            else ctx.lineTo(Math.cos(ja) * rr, Math.sin(ja) * rr);
          }
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(0, 0, sr * 0.30, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
          // Shattered golden star-bubble shards bursting outward around Star Knight
          for (let k = 0; k < 8; k++) {
            const a = (k / 8) * Math.PI * 2 + 0.2;
            const sx = p1.x + Math.cos(a) * burstR;
            const sy = p1.y + Math.sin(a) * burstR;
            const sz = (9 - u * 4.5) * scale;
            if (sz > 1.2) {
              ctx.save();
              ctx.translate(sx, sy);
              ctx.rotate(a + u * 4);
              ctx.fillStyle = k % 2 === 0 ? '#ffe44d' : '#fff7bd';
              ctx.strokeStyle = '#4c2b1a';
              ctx.lineWidth = 1.6 * scale;
              ctx.beginPath();
              ctx.moveTo(sz, 0);
              ctx.lineTo(0, -sz * 0.52);
              ctx.lineTo(-sz, 0);
              ctx.lineTo(0, sz * 0.52);
              ctx.closePath();
              ctx.fill();
              ctx.stroke();
              ctx.restore();
            }
          }
        } else if (ef.kind === 'silk_trap') {
          // Silk Ranger TRAP: bright pink-and-white silk net zips cleanly from Silk Ranger's hand
          // to tangle around the monster's feet with a playful little bounce!
          const travelU = Math.min(1, u / 0.30);
          if (u < 0.30) {
            const wx = p1.x + (p2.x - p1.x) * travelU;
            const wy = p1.y + (p2.y - p1.y) * travelU - Math.sin(travelU * Math.PI) * 14 * scale;
            // Taut bright pink-and-white silk tether from her hand
            ctx.lineCap = 'round';
            ctx.strokeStyle = '#4c2b1a';
            ctx.lineWidth = 6.2 * scale;
            ctx.beginPath();
            ctx.moveTo(p1.x, p1.y);
            ctx.quadraticCurveTo((p1.x + wx) * 0.5, (p1.y + wy) * 0.5 - 8 * scale, wx, wy);
            ctx.stroke();
            ctx.strokeStyle = '#ff5eb2';
            ctx.lineWidth = 3.8 * scale;
            ctx.stroke();
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 1.6 * scale;
            ctx.stroke();
            // Unfolding pink-and-white diamond silk net head
            const nr = (12 + travelU * 14) * scale;
            ctx.strokeStyle = '#4c2b1a';
            ctx.lineWidth = 3.4 * scale;
            ctx.beginPath();
            ctx.arc(wx, wy, nr, 0, Math.PI * 2);
            ctx.stroke();
            ctx.strokeStyle = '#ff66b8';
            ctx.lineWidth = 2.0 * scale;
            ctx.stroke();
            for (let sp = 0; sp < 6; sp++) {
              const a = (sp / 6) * Math.PI * 2 + travelU * 4.5;
              ctx.strokeStyle = sp % 2 === 0 ? '#ffffff' : '#ff85c8';
              ctx.lineWidth = 1.9 * scale;
              ctx.beginPath();
              ctx.moveTo(wx, wy);
              ctx.lineTo(wx + Math.cos(a) * nr, wy + Math.sin(a) * nr);
              ctx.stroke();
            }
          } else {
            // Splat & tangle around the monster's feet with a playful little bounce!
            const wrapU = Math.min(1, (u - 0.30) / 0.70);
            const bounce = 1 + Math.sin(wrapU * Math.PI * 3.0) * 0.20 * Math.exp(-wrapU * 3.2);
            const rx = 38 * scale * bounce;
            const ry = 20 * scale * bounce;
            ctx.globalAlpha = Math.max(0.28, 1 - wrapU * 0.52);
            // Soft pink silk net cushion under feet
            ctx.fillStyle = 'rgba(255, 138, 200, 0.26)';
            ctx.beginPath();
            ctx.ellipse(p2.x, p2.y, rx, ry, 0, 0, Math.PI * 2);
            ctx.fill();
            // 3 crisp woven pink-and-white silk net rings hugging the monster's feet
            for (let ring = 1; ring <= 3; ring++) {
              ctx.strokeStyle = '#4c2b1a';
              ctx.lineWidth = 3.6 * scale;
              ctx.beginPath();
              ctx.ellipse(p2.x, p2.y, rx * (ring / 3), ry * (ring / 3), 0, 0, Math.PI * 2);
              ctx.stroke();
              ctx.strokeStyle = ring === 2 ? '#ffffff' : '#ff5cb0';
              ctx.lineWidth = 2.2 * scale;
              ctx.stroke();
            }
            // Radial web spokes + cute pink ribbon loops at edges
            for (let sp = 0; sp < 8; sp++) {
              const a = (sp / 8) * Math.PI * 2 + 0.18;
              ctx.strokeStyle = '#4c2b1a';
              ctx.lineWidth = 2.8 * scale;
              ctx.beginPath();
              ctx.moveTo(p2.x, p2.y);
              ctx.lineTo(p2.x + Math.cos(a) * rx, p2.y + Math.sin(a) * ry);
              ctx.stroke();
              ctx.strokeStyle = sp % 2 === 0 ? '#ffffff' : '#ff82c4';
              ctx.lineWidth = 1.6 * scale;
              ctx.stroke();
            }
          }
        } else if (ef.kind === 'portal_nova') {
          // Astral Mystic Portal Nova: tiny shooting stars raining down into the swirling mini starry portal!
          const stars = Array.isArray(ef.stars) ? ef.stars : [];
          ctx.globalAlpha = u > 0.80 ? Math.max(0, 1 - (u - 0.80) / 0.20) : 1;
          // Subtle swirling purple-gold portal rim sparkles rising off the ground sigil
          for (let k = 0; k < 4; k++) {
            const a = u * 5.2 + (k * Math.PI) / 2;
            const px = p2.x + Math.cos(a) * 44 * scale;
            const py = p2.y + Math.sin(a) * 24 * scale - 4 * scale;
            const pr = (4.5 + Math.sin(u * 12 + k) * 1.2) * scale;
            ctx.fillStyle = k % 2 === 0 ? '#ffe85c' : '#d2a6ff';
            ctx.strokeStyle = '#4c2b1a';
            ctx.lineWidth = 1.4 * scale;
            ctx.beginPath();
            ctx.arc(px, py, pr, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          }
          // Raining tiny shooting stars streaking down into the portal!
          stars.forEach((st) => {
            const su = Math.max(0, Math.min(1, (u - st.delayU) / 0.42));
            if (su <= 0 || su >= 1) return;
            const endX = p2.x + st.ox * scale;
            const endY = p2.y + st.oy * scale - 6 * scale;
            const startX = endX + 46 * scale;
            const startY = endY - 82 * scale;
            const curX = startX + (endX - startX) * su;
            const curY = startY + (endY - startY) * su;
            const tailU = Math.max(0, su - 0.38);
            const tailX = startX + (endX - startX) * tailU;
            const tailY = startY + (endY - startY) * tailU;
            ctx.lineCap = 'round';
            ctx.strokeStyle = st.gold ? '#ffe44d' : '#c48aff';
            ctx.lineWidth = 4.6 * scale * (1 - su * 0.35);
            ctx.beginPath();
            ctx.moveTo(tailX, tailY);
            ctx.lineTo(curX, curY);
            ctx.stroke();
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 1.8 * scale;
            ctx.stroke();
            // Crisp 4-point shooting-star head
            const sr = st.sz * scale;
            ctx.fillStyle = st.gold ? '#fff4a0' : '#f0dcff';
            ctx.strokeStyle = '#4c2b1a';
            ctx.lineWidth = 1.5 * scale;
            ctx.beginPath();
            for (let j = 0; j < 8; j++) {
              const rr = j % 2 === 0 ? sr : sr * 0.35;
              const ja = (j / 8) * Math.PI * 2 + su * 4;
              if (j === 0) ctx.moveTo(curX + Math.cos(ja) * rr, curY + Math.sin(ja) * rr);
              else ctx.lineTo(curX + Math.cos(ja) * rr, curY + Math.sin(ja) * rr);
            }
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            // Tiny golden impact twinkle where each shooting star lands!
            if (su > 0.78) {
              const iu = (su - 0.78) / 0.22;
              ctx.strokeStyle = st.gold ? '#ffe85c' : '#d2a6ff';
              ctx.lineWidth = 2.2 * scale;
              ctx.beginPath();
              ctx.arc(endX, endY, (6 + iu * 10) * scale, 0, Math.PI * 2);
              ctx.stroke();
            }
          });
        } else if (ef.kind === 'star_volley') {
          // Sunstone Artificer: 3 mini golden sun-rockets launched cleanly from his shoulder cannon!
          const mx = (p1.x + p2.x) * 0.5;
          const my = (p1.y + p2.y) * 0.5 + (ef.arcDir || 0) * 28 * scale - 10 * scale;
          const t = Math.min(1, u / 0.76);
          const omt = 1 - t;
          const bx = omt * omt * p1.x + 2 * omt * t * mx + t * t * p2.x;
          const by = omt * omt * p1.y + 2 * omt * t * my + t * t * p2.y;
          // Tangent heading for the mini rocket nose!
          const txTan = 2 * omt * (mx - p1.x) + 2 * t * (p2.x - mx);
          const tyTan = 2 * omt * (my - p1.y) + 2 * t * (p2.y - my);
          const rAng = Math.atan2(tyTan, txTan);

          // Brief golden shoulder-cannon muzzle flash on launch
          if (u < 0.22) {
            const mr = (12 + (1 - u / 0.22) * 7) * scale;
            ctx.fillStyle = '#fff9c4';
            ctx.strokeStyle = '#ff7b1a';
            ctx.lineWidth = 2.2 * scale;
            ctx.beginPath();
            for (let k = 0; k < 10; k++) {
              const a = (k / 10) * Math.PI * 2 + u * 6;
              const rr = k % 2 === 0 ? mr : mr * 0.44;
              if (k === 0) ctx.moveTo(p1.x + Math.cos(a) * rr, p1.y + Math.sin(a) * rr);
              else ctx.lineTo(p1.x + Math.cos(a) * rr, p1.y + Math.sin(a) * rr);
            }
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          }

          if (t < 0.98) {
            // Blazing golden exhaust trail behind the rocket
            const tailT = Math.max(0, t - 0.34);
            const omt2 = 1 - tailT;
            const tailX = omt2 * omt2 * p1.x + 2 * omt2 * tailT * mx + tailT * tailT * p2.x;
            const tailY = omt2 * omt2 * p1.y + 2 * omt2 * tailT * my + tailT * tailT * p2.y;
            ctx.lineCap = 'round';
            ctx.strokeStyle = '#4c2b1a';
            ctx.lineWidth = 8.4 * scale;
            ctx.beginPath();
            ctx.moveTo(tailX, tailY);
            ctx.lineTo(bx, by);
            ctx.stroke();
            ctx.strokeStyle = '#ff881a';
            ctx.lineWidth = 5.4 * scale;
            ctx.stroke();
            ctx.strokeStyle = '#fff29c';
            ctx.lineWidth = 2.4 * scale;
            ctx.stroke();

            // Hand-painted mini golden sun-rocket!
            ctx.save();
            ctx.translate(bx, by);
            ctx.rotate(rAng);
            // Exhaust flame cone
            ctx.fillStyle = '#ff5e1a';
            ctx.beginPath();
            ctx.moveTo(-10 * scale, -4 * scale);
            ctx.lineTo(-20 * scale, 0);
            ctx.lineTo(-10 * scale, 4 * scale);
            ctx.closePath();
            ctx.fill();
            // Rocket tail fins
            ctx.fillStyle = '#ff7b1a';
            ctx.strokeStyle = '#4c2b1a';
            ctx.lineWidth = 1.8 * scale;
            ctx.beginPath();
            ctx.moveTo(-5 * scale, -4.5 * scale);
            ctx.lineTo(-11 * scale, -9 * scale);
            ctx.lineTo(-10 * scale, -3 * scale);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(-5 * scale, 4.5 * scale);
            ctx.lineTo(-11 * scale, 9 * scale);
            ctx.lineTo(-10 * scale, 3 * scale);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            // Chunky golden sun-rocket body & pointed nose
            ctx.fillStyle = '#ffd83d';
            ctx.strokeStyle = '#4c2b1a';
            ctx.lineWidth = 2.2 * scale;
            ctx.beginPath();
            ctx.moveTo(13 * scale, 0);
            ctx.quadraticCurveTo(6 * scale, -6.5 * scale, -9 * scale, -5 * scale);
            ctx.lineTo(-9 * scale, 5 * scale);
            ctx.quadraticCurveTo(6 * scale, 6.5 * scale, 13 * scale, 0);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            // Glowing white-gold nose glint
            ctx.fillStyle = '#fffdf0';
            ctx.beginPath();
            ctx.ellipse(4 * scale, -1 * scale, 4.2 * scale, 2.1 * scale, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          } else {
            // Warm golden sun-burst pop on impact!
            const popU = Math.min(1, (u - 0.72) / 0.28);
            const pr = (16 + popU * 14) * scale;
            ctx.globalAlpha = Math.max(0, 1 - popU);
            ctx.fillStyle = '#ffe04d';
            ctx.strokeStyle = '#4c2b1a';
            ctx.lineWidth = 2.0 * scale;
            ctx.beginPath();
            for (let k = 0; k < 12; k++) {
              const a = (k / 12) * Math.PI * 2 + popU;
              const rr = k % 2 === 0 ? pr : pr * 0.44;
              if (k === 0) ctx.moveTo(p2.x + Math.cos(a) * rr, p2.y + Math.sin(a) * rr);
              else ctx.lineTo(p2.x + Math.cos(a) * rr, p2.y + Math.sin(a) * rr);
            }
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          }
        } else if (ef.kind === 'titan_smash') {
          // Jade Brawler Titan Smash foreground: bouncing brown & emerald pebbles + crisp emerald shock sparks!
          const pebbles = Array.isArray(ef.pebbles) ? ef.pebbles : [];
          const pAlpha = u > 0.76 ? Math.max(0, 1 - (u - 0.76) / 0.24) : 1;
          ctx.globalAlpha = pAlpha;
          pebbles.forEach((pb) => {
            const t = u * 1.15;
            const px = p2.x + pb.vx * t * scale;
            let pyOff = pb.vy * t + 92 * t * t;
            if (pyOff > 0) {
              const t2 = Math.max(0, t - Math.abs(pb.vy) / 92);
              pyOff = -Math.abs(Math.sin(t2 * Math.PI * 3.0)) * 13 * Math.max(0, 1 - t2);
            }
            const py = p2.y + pyOff * scale;
            const sz = pb.sz * scale;
            ctx.save();
            ctx.translate(px, py);
            ctx.rotate(pb.rot + u * 6.2);
            ctx.fillStyle = pb.emerald ? '#4bf08c' : '#b89464';
            ctx.strokeStyle = '#4c2b1a';
            ctx.lineWidth = 1.9 * scale;
            ctx.beginPath();
            ctx.moveTo(-sz, 0);
            ctx.lineTo(-sz * 0.3, -sz * 0.85);
            ctx.lineTo(sz * 0.85, -sz * 0.45);
            ctx.lineTo(sz * 0.75, sz * 0.65);
            ctx.lineTo(-sz * 0.5, sz * 0.75);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.restore();
          });
          // Crisp emerald impact sparks right on slam
          if (u < 0.36) {
            const su = u / 0.36;
            ctx.globalAlpha = 1 - su;
            for (let k = 0; k < 6; k++) {
              const a = -Math.PI * (0.1 + (k / 5) * 0.8);
              const d = (18 + su * 36) * scale;
              ctx.strokeStyle = '#4c2b1a';
              ctx.lineWidth = 4.6 * scale;
              ctx.beginPath();
              ctx.moveTo(p2.x + Math.cos(a) * d * 0.52, p2.y + Math.sin(a) * d * 0.52);
              ctx.lineTo(p2.x + Math.cos(a) * d, p2.y + Math.sin(a) * d);
              ctx.stroke();
              ctx.strokeStyle = '#6bffa4';
              ctx.lineWidth = 2.6 * scale;
              ctx.stroke();
            }
          }
        } else if (ef.kind === 'frost_dash') {
          // Foreground Frost Dash: outer crystal shards only (trail streak stays cleanly behind hero & monster!)
          ctx.globalAlpha = Math.max(0, 1 - u);
          for (let k = 0; k < 6; k++) {
            const a = (k / 6) * Math.PI * 2 + 0.3;
            const d = (22 + u * 34) * scale;
            const sx = p2.x + Math.cos(a) * d;
            const sy = p2.y + Math.sin(a) * d * 0.72;
            const sz = (8.5 - u * 4.0) * scale;
            if (sz > 1.2) {
              ctx.save();
              ctx.translate(sx, sy);
              ctx.rotate(a);
              ctx.fillStyle = k % 2 === 0 ? '#8ef5ff' : '#e6fcff';
              ctx.strokeStyle = '#4c2b1a';
              ctx.lineWidth = 1.7 * scale;
              ctx.beginPath();
              ctx.moveTo(sz, 0);
              ctx.lineTo(0, -sz * 0.48);
              ctx.lineTo(-sz, 0);
              ctx.lineTo(0, sz * 0.48);
              ctx.closePath();
              ctx.fill();
              ctx.stroke();
              ctx.restore();
            }
          }
        } else if (ef.kind === 'star_whirlwind') {
          // Wide outer-perimeter front sweep + orbiting stars (hero face & torso stay 100% unobstructed!)
          ctx.lineCap = 'round';
          const swirlAlpha = u > 0.72 ? Math.max(0, 1 - (u - 0.72) / 0.28) : Math.min(1, u / 0.12);
          ctx.globalAlpha = swirlAlpha * 0.88;
          // Subtle low front-arc ribbon strictly around the hero's boots & wide perimeter
          for (let arm = 0; arm < 2; arm++) {
            const rx = (52 + arm * 12 + u * 36) * scale;
            const ry = rx * 0.28;
            const startA = 0.12 + arm * 0.25 + (u * 0.45);
            const endA = Math.PI - 0.12 - arm * 0.18;
            if (endA > startA) {
              ctx.beginPath();
              ctx.ellipse(p1.x, p1.y - 3 * scale, rx, ry, 0, startA, endA);
              ctx.strokeStyle = '#4c2b1a';
              ctx.lineWidth = (5.4 - u * 1.8) * scale;
              ctx.stroke();
              ctx.strokeStyle = arm === 0 ? '#ffe247' : '#4ce8ff';
              ctx.lineWidth = (3.4 - u * 1.1) * scale;
              ctx.stroke();
            }
          }
          // 8 orbiting 4-point golden & cyan stars sweeping cleanly outside the hero's silhouette!
          ctx.globalAlpha = swirlAlpha;
          for (let k = 0; k < 8; k++) {
            const a = u * 8.5 + (k / 8) * Math.PI * 2;
            const r = (50 + u * 54) * scale;
            const sx = p1.x + Math.cos(a) * r;
            const sy = p1.y - (6 + (k % 2) * 8) * scale + Math.sin(a) * r * 0.36;
            const sr = (8.5 - u * 3.0) * scale;
            if (sr > 1.5) {
              ctx.save();
              ctx.translate(sx, sy);
              ctx.rotate(u * 9 + k);
              ctx.fillStyle = k % 2 === 0 ? '#ffe44d' : '#6cf0ff';
              ctx.strokeStyle = '#4c2b1a';
              ctx.lineWidth = 1.6 * scale;
              ctx.beginPath();
              for (let j = 0; j < 8; j++) {
                const rr = j % 2 === 0 ? sr : sr * 0.34;
                const ja = (j / 8) * Math.PI * 2;
                if (j === 0) ctx.moveTo(Math.cos(ja) * rr, Math.sin(ja) * rr);
                else ctx.lineTo(Math.cos(ja) * rr, Math.sin(ja) * rr);
              }
              ctx.closePath();
              ctx.fill();
              ctx.stroke();
              ctx.restore();
            }
          }
        } else if (ef.kind === 'meteor_ember') {
          // Rising fiery ember flecks lifting off Dragon Meteor's jagged ember-ring!
          ctx.globalAlpha = Math.max(0, 1 - u);
          for (let k = 0; k < 10; k++) {
            const a = (k / 10) * Math.PI * 2 + 0.4;
            const d = (28 + u * 56) * scale;
            const ex = p2.x + Math.cos(a) * d;
            const ey = p2.y + Math.sin(a) * d * 0.52 - u * (24 + (k % 3) * 14) * scale;
            const er = (5.2 - u * 2.5) * scale;
            if (er > 1.2) {
              ctx.fillStyle = k % 2 === 0 ? '#ffe45c' : '#ff7b1a';
              ctx.strokeStyle = '#4c2b1a';
              ctx.lineWidth = 1.4 * scale;
              ctx.beginPath();
              ctx.arc(ex, ey, er, 0, Math.PI * 2);
              ctx.fill();
              ctx.stroke();
            }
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

      // Storybook-Ink Monster Attack Comic VFX & Clash Parry Bursts (crisp #4c2b1a outlines, zero 'lighter' blending!)
      (state.monsterEffects || []).forEach((fx) => {
        const p = World.worldToScreen(fx.x, fx.y);
        const u = Math.max(0, Math.min(1, 1 - fx.life / fx.maxLife));
        const alpha = Math.max(0, 1 - Math.pow(u, 1.55));
        const bossMul = fx.isBoss ? 1.38 : 1.0;
        const ink = '#4c2b1a';
        const col = fx.color || '#ffd85c';
        const acc = fx.accent || '#ffffff';

        ctx.save();
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = alpha;
        ctx.translate(p.x, p.y - 16 * scale);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        if (fx.kind === 'clash_parry') {
          // Dramatic 8-point golden-white Clash cross-star + shock ring!
          const rOuter = (22 + u * 36) * scale * bossMul;
          const rInner = rOuter * 0.34;
          ctx.strokeStyle = ink;
          ctx.lineWidth = 6 * scale * (1 - u * 0.35);
          ctx.beginPath();
          ctx.arc(0, 0, (16 + u * 28) * scale * bossMul, 0, Math.PI * 2);
          ctx.stroke();
          ctx.strokeStyle = col;
          ctx.lineWidth = 3.2 * scale * (1 - u * 0.35);
          ctx.stroke();

          ctx.rotate(u * 0.45);
          ctx.beginPath();
          for (let i = 0; i < 16; i++) {
            const rad = i % 2 === 0 ? rOuter : rInner;
            const a = (i * Math.PI) / 8;
            if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
            else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
          }
          ctx.closePath();
          ctx.fillStyle = col;
          ctx.fill();
          ctx.strokeStyle = ink;
          ctx.lineWidth = 2.6 * scale;
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(0, 0, (10 + (1 - u) * 7) * scale, 0, Math.PI * 2);
          ctx.fillStyle = acc;
          ctx.fill();
          ctx.strokeStyle = ink;
          ctx.lineWidth = 1.8 * scale;
          ctx.stroke();
        } else if (
          fx.kind === 'bonk_arc' ||
          fx.kind === 'icicle_swipe' ||
          fx.kind === 'claw_dash' ||
          fx.kind === 'sonic_arc' ||
          fx.kind === 'iron_scratch' ||
          fx.kind === 'starfire_slash'
        ) {
          // Sweeping directional comic arc / multi-streak slash!
          ctx.rotate(fx.angle || 0);
          const rad = (24 + u * 18) * scale * bossMul;
          const span = fx.kind === 'starfire_slash' ? 1.45 : fx.kind === 'sonic_arc' ? 1.15 : 1.25;
          const startA = -span * 0.6;
          const endA = span * 0.6;

          ctx.strokeStyle = ink;
          ctx.lineWidth = (fx.kind === 'starfire_slash' ? 12 : 9.5) * scale * (1 - u * 0.4);
          ctx.beginPath();
          ctx.arc(0, 0, rad, startA, endA);
          ctx.stroke();

          ctx.strokeStyle = col;
          ctx.lineWidth = (fx.kind === 'starfire_slash' ? 7.5 : 5.6) * scale * (1 - u * 0.4);
          ctx.stroke();

          ctx.strokeStyle = acc;
          ctx.lineWidth = 2.6 * scale * (1 - u * 0.4);
          ctx.beginPath();
          ctx.arc(0, 0, rad * 0.88, startA * 0.82, endA * 0.82);
          ctx.stroke();

          if (fx.kind === 'claw_dash' || fx.kind === 'iron_scratch') {
            for (let k = -1; k <= 1; k++) {
              const oy = k * 8 * scale * bossMul;
              const len = (18 + u * 16) * scale * bossMul;
              ctx.strokeStyle = ink;
              ctx.lineWidth = 4.6 * scale * (1 - u * 0.35);
              ctx.beginPath();
              ctx.moveTo(-len * 0.35, oy);
              ctx.lineTo(len * 0.65, oy);
              ctx.stroke();
              ctx.strokeStyle = k === 0 ? acc : col;
              ctx.lineWidth = 2.4 * scale * (1 - u * 0.35);
              ctx.stroke();
            }
          } else if (fx.kind === 'sonic_arc') {
            ctx.strokeStyle = acc;
            ctx.lineWidth = 2.4 * scale * (1 - u * 0.3);
            ctx.beginPath();
            ctx.arc(0, 0, rad * 0.6, startA * 0.75, endA * 0.75);
            ctx.stroke();
          }
        } else if (
          fx.kind === 'snowball_puff' ||
          fx.kind === 'lantern_zap' ||
          fx.kind === 'flame_puff'
        ) {
          // Comic burst puff / lantern spark / flame plume!
          const count = fx.kind === 'lantern_zap' ? 6 : 5;
          const distR = (10 + u * 24) * scale * bossMul;
          for (let i = 0; i < count; i++) {
            const a = (fx.angle || 0) + ((i - (count - 1) * 0.5) * 0.55);
            const px = Math.cos(a) * distR;
            const py = Math.sin(a) * distR * 0.78;
            const pr = (8.5 - u * 3.5 + (i % 2) * 2.5) * scale * bossMul;
            ctx.fillStyle = i % 2 === 0 ? col : acc;
            ctx.strokeStyle = ink;
            ctx.lineWidth = 2.2 * scale;
            ctx.beginPath();
            ctx.arc(px, py, Math.max(2, pr), 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          }
          if (fx.kind === 'lantern_zap') {
            ctx.strokeStyle = ink;
            ctx.lineWidth = 4.5 * scale;
            ctx.beginPath();
            ctx.moveTo(-12 * scale, -6 * scale);
            ctx.lineTo(0, -14 * scale);
            ctx.lineTo(4 * scale, 2 * scale);
            ctx.lineTo(15 * scale, -4 * scale);
            ctx.stroke();
            ctx.strokeStyle = col;
            ctx.lineWidth = 2.4 * scale;
            ctx.stroke();
          }
        } else {
          // Ground ring / stomp / ram / slam / shield-bash / warhammer shockwave!
          const rx = (22 + u * 30) * scale * bossMul;
          const ry = rx * 0.56;
          ctx.translate(0, 14 * scale);

          ctx.strokeStyle = ink;
          ctx.lineWidth = 7.5 * scale * (1 - u * 0.4);
          ctx.beginPath();
          ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
          ctx.stroke();

          ctx.strokeStyle = col;
          ctx.lineWidth = 4.4 * scale * (1 - u * 0.4);
          ctx.stroke();

          ctx.strokeStyle = acc;
          ctx.lineWidth = 2.2 * scale * (1 - u * 0.4);
          ctx.beginPath();
          ctx.ellipse(0, 0, rx * 0.68, ry * 0.68, 0, 0, Math.PI * 2);
          ctx.stroke();

          // Crisp radial comic impact ticks
          const rays = fx.kind === 'amethyst_crack' || fx.kind === 'warhammer_wave' ? 6 : 4;
          for (let r = 0; r < rays; r++) {
            const a = (r * Math.PI * 2) / rays + 0.35;
            ctx.strokeStyle = ink;
            ctx.lineWidth = 3.2 * scale * (1 - u * 0.4);
            ctx.beginPath();
            ctx.moveTo(Math.cos(a) * rx * 0.72, Math.sin(a) * ry * 0.72);
            ctx.lineTo(Math.cos(a) * rx * 1.12, Math.sin(a) * ry * 1.12);
            ctx.stroke();
            ctx.strokeStyle = acc;
            ctx.lineWidth = 1.6 * scale * (1 - u * 0.4);
            ctx.stroke();
          }
        }
        ctx.restore();
      });
    }

    return {
      MONSTER_ATK_TIMING,
      MONSTER_VFX_MAP,
      startMonsterAttack,
      cancelMonsterAttack,
      ensureDuelSpacing,
      clearClashPopups,
      spawnMonsterAttackVfx,
      updateMonsterAttack,
      triggerHeroAttackPose,
      addClassHitVfx,
      triggerEntityEmote,
      triggerHeroEmote,
      clearClearingCharge,
      canAutoChargeMonster,
      isClearingStarPowerActive,
      getClearingStarPowerRemaining,
      autoChargeFromClearingPower,
      buildMathHitCallouts,
      chargeMonsterEncounter,
      awardTeamAssist,
      advanceBossRound,
      killMonster,
      addTapRipple,
      petTheCompanion,
      spawnPetStrikeImpact,
      triggerPetBattleAssist,
      applyChargedHit,
      getCounterBlockChance,
      startCounterTiming,
      attemptCounterTiming,
      updateCounterTiming,
      shaveSkillCooldowns,
      performManualHit,
      performClassSkill,
      performActionSkill,
      executeHealSkill,
      addPopup,
      addSlash,
      addBurst,
      spawnSparkles,
      spawnDustPuff,
      spawnAfterimage,
      spawnLoot,
      killMonster,
      damageCrate,
      openIslandChest,
      collectRemainingLoot,
      triggerStarfallSurprise,
      spawnStarfallStar,
      updateStarfall,
      updateVfx,
      drawPreEntityVfx,
      drawFinisherSpotlight,
      drawFinisherGroundVfx,
      drawFinisherBanner,
      drawCombatVfx,
    };
  };
})();
