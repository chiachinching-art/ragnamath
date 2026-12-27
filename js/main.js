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

  const keys = {};
  let dDownTime = 0;
  let dHoldMoving = false;

  const joystick = {
    active: false,
    pointerId: null,
    originX: 0,
    originY: 0,
    dx: 0,
    dy: 0,
    maxRadius: 38,
  };

  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  async function startSession(multiplier, opts) {
    const options = opts || {};
    UI.closeAllOverlays();
    if (gameState && !options.skipHeroSync && Entities.syncHeroToStorage) {
      Entities.syncHeroToStorage(gameState);
    }

    const requestedBiomeId =
      options.biomeId ||
      (MathEngine.getActiveBiome ? MathEngine.getActiveBiome() : 'windmill_meadow');
    const requestedBiome = Biomes ? Biomes.getBiome(requestedBiomeId) : null;
    const biome =
      requestedBiome && MathEngine.isBiomeUnlocked && !MathEngine.isBiomeUnlocked(requestedBiome)
        ? Biomes.getBiome('windmill_meadow')
        : requestedBiome;
    const safeMultiplier = MathEngine.isSessionUnlocked(multiplier)
      ? multiplier
      : MathEngine.getActiveSession();
    const targetMode =
      options.questMode ||
      (MathEngine.getQuestMode ? MathEngine.getQuestMode() : 'multiply');

    MathEngine.setActiveSession(safeMultiplier);
    if (MathEngine.setActiveBiome && biome) {
      MathEngine.setActiveBiome(biome.id);
    }
    if (MathEngine.setQuestMode) {
      MathEngine.setQuestMode(targetMode);
    }

    if (biome && Assets.ensureBiomeLoaded) {
      await Assets.ensureBiomeLoaded(biome);
    }
    if (Audio && Audio.setBiomeBgm && biome) {
      Audio.setBiomeBgm(biome.id);
    }

    gameState = Entities.createGameState(safeMultiplier, biome ? biome.id : 'windmill_meadow', targetMode);

    const info = MathEngine.getSessionInfo(safeMultiplier);
    const firstZone = Missions.getActiveZone(gameState.mission);
    const biomeLabel = biome ? `${biome.icon} ${biome.name}` : info.title;
    const modeTag = targetMode === 'divide' ? `🔄 ÷${safeMultiplier} Reverse Quest` : `×${safeMultiplier}`;
    if (!options.silentToast) {
      UI.showToast(`${biomeLabel} (${modeTag}) — Clear Zone #${firstZone.number} to unlock the first clue!`);
    }
  }

  function openMonsterEncounter(monster) {
    if (!gameState || !monster || !monster.alive || UI.isMathActive() || UI.isModalOpen()) return;
    Audio.unlock();
    if (Audio.battleStart) Audio.battleStart();
    else Audio.skillOpen();
    const mult = gameState.mission.multiplier;
    const isDivide = gameState.mission.questMode === 'divide';
    const problem =
      isDivide && MathEngine.generateDivisionProblem
        ? MathEngine.generateDivisionProblem(mult)
        : MathEngine.generateSessionProblem(mult);
    const isBossP1 = monster.isBoss && monster.bossPhase === 1;
    const isBossP2 = monster.isBoss && monster.bossPhase === 2;
    const stepText = isDivide
      ? `Reverse Quest: Think what × ${mult} makes ${problem.a}!`
      : isBossP1
      ? `Phase 1: Solve & tap HIT (+${mult}) to shatter the Crystal Shield!`
      : isBossP2
      ? `Phase 2 Final: Solve & tap HIT (+${mult}) for the Mega Finisher!`
      : mult === 1
      ? 'Solve to see how many hits! (+1 each tap)'
      : `Solve to charge your sword! (Each tap counts +${mult})`;

    const badgeText = isBossP1
      ? '🛡️ BOSS PHASE 1'
      : isBossP2
      ? '👑 BOSS PHASE 2'
      : `⚔️ ${monster.name.toUpperCase()}`;

    UI.openMathChallenge({
      context: 'encounter',
      skillType: 'encounter',
      badgeKey: monster.isBoss ? 'boss' : 'encounter',
      badgeText,
      subHintText: stepText,
      problem,
      onWrong: () => Missions.recordWrongMath(gameState.mission),
      onCancel: () => {
        monster.engageCooldown = 2.6;
      },
      onSuccess: ({ speedCrit }) => {
        Entities.chargeMonsterEncounter(gameState, monster, problem, { speedCrit });
      },
    });
  }

  function handleHitAction() {
    if (!gameState || UI.isMathActive() || UI.isModalOpen()) return;
    Audio.unlock();
    const res = Entities.performManualHit(gameState);
    if (res && res.promptMonster) {
      openMonsterEncounter(res.promptMonster);
    }
  }

  function handleActionSkill(skillId) {
    if (!gameState || UI.isMathActive() || UI.isModalOpen()) return;
    Audio.unlock();
    if (!Entities.performActionSkill) return;
    const res = Entities.performActionSkill(gameState, skillId);
    if (res && !res.ok) {
      if (res.reason === 'locked' && res.message) {
        Audio.wrongBonk();
        UI.showToast(res.message);
      } else if (res.reason === 'cooldown' && res.skill) {
        UI.showToast(`⏳ ${res.skill.emoji} ${res.skill.fullName} recharging (${Math.ceil(res.remaining)}s)!`);
      }
    }
  }

  function triggerHeal() {
    if (!gameState || UI.isMathActive() || UI.isModalOpen()) return;
    Audio.unlock();
    const h = gameState.hero;
    if (h.cooldowns.heal > 0.05) {
      UI.showToast(`⏳ HEAL recharging (${Math.ceil(h.cooldowns.heal)}s)!`);
      return;
    }
    UI.openMathChallenge({
      context: 'heal',
      skillType: 'heal',
      badgeKey: 'heal',
      subHintText: 'Solve to restore +40% HP and gain a golden shield!',
      onWrong: () => Missions.recordWrongMath(gameState.mission),
      onSuccess: ({ speedCrit }) => {
        Entities.executeHealSkill(gameState, { speedCrit });
      },
    });
  }

  function triggerChestLock() {
    if (!gameState || gameState.chest.opened || UI.isMathActive() || UI.isModalOpen()) return;
    Audio.unlock();
    UI.openMathChallenge({
      context: 'chest',
      skillType: 'chest',
      badgeKey: 'chest',
      onWrong: () => Missions.recordWrongMath(gameState.mission),
      onSuccess: ({ speedCrit }) => {
        Entities.openIslandChest(gameState, speedCrit);
      },
    });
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
    canvas.addEventListener('pointermove', (e) => {
      const rect = canvas.getBoundingClientRect();
      cursorWorld = World.screenToWorld(e.clientX - rect.left, e.clientY - rect.top);
    });

    // Movement is Joystick / Keyboard only — canvas taps only interact with nearby Owl Sage or Chest
    canvas.addEventListener('pointerdown', (e) => {
      if (!gameState || UI.isModalOpen()) return;
      e.preventDefault();
      Audio.unlock();
      const rect = canvas.getBoundingClientRect();
      const wpt = World.screenToWorld(e.clientX - rect.left, e.clientY - rect.top);
      cursorWorld = wpt;

      // 0. Tap Companion Pet -> Happy Flip, Hearts & Chirp!
      if (gameState.pet && Math.hypot(wpt.x - gameState.pet.x, wpt.y - gameState.pet.y) < 0.058) {
        if (Entities.petTheCompanion) Entities.petTheCompanion(gameState);
        return;
      }

      // 1. Tap Biome NPC when nearby -> Open Spellbook
      const owl = World.LANDMARKS.owlSage;
      if (Math.hypot(wpt.x - owl.x, wpt.y - owl.y) < 0.055) {
        if (Math.hypot(gameState.hero.x - owl.x, gameState.hero.y - owl.y) < 0.16) {
          UI.openSpellbook(gameState);
        } else {
          const hint = (gameState.biome && gameState.biome.assets && gameState.biome.assets.npcHint) ||
            '🦉 Walk closer to Owl Sage with the joystick to open the Spellbook!';
          UI.showToast(hint);
        }
        return;
      }

      // 2. Tap Island Bonus Chest when nearby -> Open Chest Lock
      if (!gameState.chest.opened) {
        const ch = gameState.chest;
        if (Math.hypot(wpt.x - ch.x, wpt.y - ch.y) < 0.055) {
          if (Math.hypot(gameState.hero.x - ch.x, gameState.hero.y - ch.y) < 0.11) {
            triggerChestLock();
          } else {
            const padHint =
              (World.LANDMARKS.bounceMushroom && World.LANDMARKS.bounceMushroom.hintToast) ||
              '🍄 Use the Giant Bounce Mushroom on the left to reach the Island Chest!';
            UI.showToast(padHint);
          }
        }
      }
    });
  }

  function isTypingTarget(el) {
    if (!el || !el.tagName) return false;
    const tag = el.tagName.toUpperCase();
    return tag === 'INPUT' || tag === 'TEXTAREA' || !!el.isContentEditable;
  }

  function setupKeyboard() {
    window.addEventListener('keydown', (e) => {
      const key = e.key.toLowerCase();
      if (isTypingTarget(e.target)) {
        if (key === 'escape') UI.closeAllOverlays();
        return;
      }
      Audio.unlock();

      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) {
        e.preventDefault();
      }
      keys[key] = true;

      if (key === 'd' && !e.repeat) {
        dDownTime = performance.now();
        dHoldMoving = false;
        return;
      }

      if (key === 'escape') {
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

      if (key === 'q') {
        const dailyEl = document.getElementById('dailyModal');
        if (dailyEl && dailyEl.classList.contains('hidden')) {
          UI.openDailyModal();
        } else {
          UI.closeDailyModal();
        }
        return;
      }

      if (key === 'v' && !UI.isModalOpen()) {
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
        if (!UI.isMathActive() && !UI.isModalOpen()) {
          handleHitAction();
        }
        return;
      }

      if (key === '1' || key === '2' || key === '3') {
        const idx = Number(key) - 1;
        if (UI.isMathActive()) {
          UI.handleAnswerPick(idx);
        } else if (!UI.isModalOpen()) {
          if (key === '1') handleHitAction();
          else if (key === '2') triggerHeal();
          else if (key === '3') handleActionSkill('frost_dash');
        }
        return;
      }

      if (!UI.isMathActive() && !UI.isModalOpen()) {
        if (key === '4') handleActionSkill('star_whirlwind');
        else if (key === '5') handleActionSkill('prism_beam');
        else if (key === '6') handleActionSkill('dragon_meteor');
      }
    });

    window.addEventListener('keyup', (e) => {
      const key = e.key.toLowerCase();
      keys[key] = false;
      if (isTypingTarget(e.target)) {
        if (key === 'd') dHoldMoving = false;
        return;
      }
      if (key === 'd') {
        const heldMs = performance.now() - dDownTime;
        dHoldMoving = false;
        if (heldMs < 240) {
          debugMode = !debugMode;
          const chk = document.getElementById('settingsDebugToggle');
          if (chk) chk.checked = debugMode;
          UI.showToast(debugMode ? '🗺️ Debug Calibration Overlay ON' : '🗺️ Debug Overlay OFF');
        }
      }
    });
  }

  function getMoveInput() {
    let mx = 0;
    let my = 0;
    if (keys['w'] || keys['arrowup']) my -= 1;
    if (keys['s'] || keys['arrowdown']) my += 1;
    if (keys['a'] || keys['arrowleft']) mx -= 1;
    if (keys['arrowright'] || dHoldMoving) mx += 1;
    if (joystick.active) {
      mx += joystick.dx;
      my += joystick.dy;
    }
    return { moveX: mx, moveY: my };
  }

  function loop(ts) {
    if (!lastTs) lastTs = ts;
    const rawDt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
    lastTs = ts;

    if (keys['d'] && !dHoldMoving && performance.now() - dDownTime >= 160) {
      dHoldMoving = true;
    }

    const modalPaused = UI.isModalOpen();
    const mathSlowMo = UI.isMathActive();
    const timeScale = modalPaused ? 0 : mathSlowMo ? 0.12 : 1.0;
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
      if (simDt > 0) {
        World.updateAmbient(simDt);
        Entities.update(gameState, simDt, getMoveInput(), {
          onOpenSpellbook: () => UI.openSpellbook(gameState),
          onOpenChestLock: () => triggerChestLock(),
          onMonsterEncounter: (monster) => openMonsterEncounter(monster),
          onOwlWrongZone: (evt) => {
            // Never auto-pop Owl Sage's hint card! Show a gentle toast & pulse 💡 HINT so kids choose when to tap it.
            if (UI.onWrongZoneGentle) {
              UI.onWrongZoneGentle(evt);
            } else {
              UI.showToast(
                `🦉 This is Zone ${evt.zone.number}! Solve ${evt.clue.prompt} — tap 💡 HINT if you want help!`
              );
            }
          },
          onZoneUnlocked: () => {
            UI.hideStandaloneHint();
          },
          onClueRevealed: () => {
            UI.hideStandaloneHint();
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
      World.drawBackground(ctx);
      World.drawMissionZones(ctx, gameState.mission, gameState.time);
      if (World.drawAutoRoute && gameState.autoRoute) {
        World.drawAutoRoute(ctx, gameState.autoRoute, gameState.hero, gameState.time);
      }
      Entities.drawAll(ctx, gameState);
      World.drawForegroundAmbient(ctx);
      World.drawSessionTint(ctx, gameState.mission.sessionInfo.tintColor);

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
    document.addEventListener('gesturestart', (e) => e.preventDefault(), { passive: false });

    UI.init({
      onHitAction: handleHitAction,
      onHealTap: triggerHeal,
      onActionSkill: handleActionSkill,
      onOpenSpellbook: () => UI.openSpellbook(gameState),
      onOpenSettings: () => UI.openSettings(debugMode),
      onSwitchSession: (m, biomeId, questMode) =>
        startSession(m, {
          biomeId: biomeId || undefined,
          questMode: questMode || 'multiply',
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

    await startSession(MathEngine.getActiveSession(), { biomeId: MathEngine.getActiveBiome ? MathEngine.getActiveBiome() : 'windmill_meadow' });

    if (Storage && Storage.subscribe) {
      Storage.subscribe((save, reason) => {
        if (reason === 'import' || reason === 'reset') {
          startSession(MathEngine.getActiveSession(), {
            biomeId: MathEngine.getActiveBiome ? MathEngine.getActiveBiome() : 'windmill_meadow',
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
      storage: Storage,
      world: World,
      missions: Missions,
      assets: Assets,
      math: MathEngine,
      ui: UI,
    };

    requestAnimationFrame(loop);
  }

  boot();
})();
