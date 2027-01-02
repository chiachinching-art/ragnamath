/* ============================================================================
   js/uiCamp.js — Cosy Starlight Camp (Friendly Monster Village), Bonus Island
   Mini-Games (Penguin Pairs ×2 & Crystal Array Builder), & 3-Sibling Family
   Campfire Photo (v88)
   ============================================================================ */
window.StarlightCamp = (function () {
  'use strict';

  const FRIENDLY_BOSS_META = [
    {
      biomeId: 'windmill_meadow',
      bossId: 'elder_tortoise',
      name: 'Elder Pebble-Shell',
      sprite: 'boss_elder_tortoise',
      icon: '🐢',
      greeting: '🐢 "Lovely campfire, young hero! Fancy a warm cup of clover tea?"',
    },
    {
      biomeId: 'arctic_pairs',
      bossId: 'polar_bear',
      name: 'King Glacius',
      sprite: 'boss_polar_bear',
      icon: '🐻‍❄️',
      greeting: '🐻‍❄️ "Brrr-illiant work in Arctic Pairs! Your doubles were super sharp!"',
    },
    {
      biomeId: 'mushroom_forest',
      bossId: 'boss_mushroom_king',
      name: 'King Sporecap',
      sprite: 'boss_mushroom_king',
      icon: '🍄',
      greeting: '🍄 "Boing! Thanks for bouncing with my mushroom friends!"',
    },
    {
      biomeId: 'crystal_cave',
      bossId: 'boss_crystal_wyrm',
      name: 'Emperor Prism-Golem',
      sprite: 'boss_crystal_wyrm',
      icon: '💎',
      greeting: '💎 "The crystal chimes still sing your melody!"',
    },
    {
      biomeId: 'dragon_castle',
      bossId: 'boss_dragon_lord',
      name: 'Grand Dragon Ignis',
      sprite: 'boss_dragon_lord',
      icon: '🐉',
      greeting: '🐉 "A true Royal Star Champion! Let us roast marshmallows together!"',
    },
  ];

  let campRaf = 0;
  let familyRaf = 0;
  let miniGameFinishTimer = 0;
  let campBubble = null;
  let campHearts = [];
  let campHitTargets = [];
  let campGameStateRef = null;
  let activeMiniGameCb = null;
  let miniGameReturnToCamp = false;
  let bound = false;

  function getLocalDateKey(d = new Date()) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function getStorage() {
    return typeof window !== 'undefined' && window.StarlightStorage ? window.StarlightStorage : null;
  }

  function getFriendlyBossBuddies(saveOverride) {
    const store = getStorage();
    const save = saveOverride || (store ? store.getSave() : null) || {};
    const cleared = (save.profile && save.profile.worldsCleared) || {};
    return FRIENDLY_BOSS_META.filter((m) => !!cleared[m.biomeId]).map((m) => Object.assign({}, m));
  }

  function getCampTrophies(saveOverride) {
    const store = getStorage();
    const save = saveOverride || (store ? store.getSave() : null) || {};
    const cleared = (save.profile && save.profile.worldsCleared) || {};
    const campData = (save.profile && save.profile.camp) || {};
    const col = typeof window !== 'undefined' && window.StarlightCollection && window.StarlightCollection.getSummary
      ? window.StarlightCollection.getSummary()
      : { shinyCount: 0, discovered: 0 };
    const story = typeof window !== 'undefined' && window.StarlightStory && window.StarlightStory.getState
      ? window.StarlightStory.getState(save)
      : { claimedCount: 0, total: 12 };
    return {
      worldCrowns: Object.keys(cleared).filter((k) => cleared[k]).length,
      toySecrets: Array.isArray(campData.trophies) ? campData.trophies.length : 0,
      shinyCards: col.shinyCount || 0,
      storyClaimed: story.claimedCount || 0,
      storyTotal: story.total || 12,
    };
  }

  function getOwnedPets(saveOverride) {
    const store = getStorage();
    const save = saveOverride || (store ? store.getSave() : null) || {};
    const Shop = typeof window !== 'undefined' ? window.StarlightShop : null;
    if (!Shop || !Shop.getCatalog) return [];
    const ownedIds = new Set(Array.isArray(save.shop && save.shop.owned) ? save.shop.owned : []);
    ownedIds.add('pet_dragon');
    return Shop.getCatalog('pet').filter((p) => ownedIds.has(p.id));
  }

  function stopCampLoop() {
    if (campRaf) {
      cancelAnimationFrame(campRaf);
      campRaf = 0;
    }
  }

  function drawCampScene(ctx, width, height, nowSec) {
    if (!ctx) return;
    const Assets = typeof window !== 'undefined' ? window.StarlightAssets : null;
    const Ent = typeof window !== 'undefined' ? window.StarlightEntities : null;
    const store = getStorage();
    const save = store ? store.getSave() : {};
    const heroCls = Ent && Ent.getActiveHeroClass ? Ent.getActiveHeroClass() : { id: 'knight', sprite: 'hero_swordsman', name: 'Star Knight' };
    const heroKey = (heroCls && heroCls.sprite) || 'hero_swordsman';
    const pets = getOwnedPets(save);
    const buddies = getFriendlyBossBuddies(save);

    ctx.clearRect(0, 0, width, height);

    // Starlit twilight meadow backdrop
    const sky = ctx.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, '#1e2759');
    sky.addColorStop(0.54, '#364d8c');
    sky.addColorStop(0.56, '#3e7f42');
    sky.addColorStop(1, '#2a5c30');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);

    // Twinkling storybook stars
    for (let i = 0; i < 16; i++) {
      const sx = ((i * 67 + 23) % (width - 20)) + 10;
      const sy = ((i * 31 + 11) % Math.floor(height * 0.44)) + 8;
      const tw = 0.45 + 0.55 * Math.abs(Math.sin(nowSec * 2.2 + i));
      ctx.fillStyle = `rgba(255, 246, 190, ${tw.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, i % 3 === 0 ? 2.4 : 1.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Warm glowing campfire in the center
    const fireX = width * 0.5;
    const fireY = height * 0.74;
    const glowR = 72 + Math.sin(nowSec * 8) * 5;
    const glow = ctx.createRadialGradient(fireX, fireY - 8, 6, fireX, fireY - 8, glowR);
    glow.addColorStop(0, 'rgba(255, 220, 108, 0.55)');
    glow.addColorStop(0.5, 'rgba(255, 130, 44, 0.22)');
    glow.addColorStop(1, 'rgba(255, 120, 30, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(fireX, fireY - 8, glowR, 0, Math.PI * 2);
    ctx.fill();

    // Campfire logs & flames with #4c2b1a outlines
    ctx.save();
    ctx.strokeStyle = '#4c2b1a';
    ctx.lineWidth = 2.5;
    ctx.fillStyle = '#7a451f';
    ctx.beginPath();
    ctx.roundRect(fireX - 22, fireY - 2, 44, 8, 4);
    ctx.fill();
    ctx.stroke();
    const sway = Math.sin(nowSec * 12) * 3;
    ctx.fillStyle = '#ff7b24';
    ctx.beginPath();
    ctx.moveTo(fireX - 14, fireY - 2);
    ctx.quadraticCurveTo(fireX - 12 + sway, fireY - 24, fireX + sway * 0.5, fireY - 34);
    ctx.quadraticCurveTo(fireX + 12 + sway, fireY - 24, fireX + 14, fireY - 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffe96b';
    ctx.beginPath();
    ctx.moveTo(fireX - 7, fireY - 2);
    ctx.quadraticCurveTo(fireX + sway * 0.4, fireY - 18, fireX + 7, fireY - 2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    campHitTargets = [];

    // Equipped Hero standing left of fire
    const hx = width * 0.30;
    const hy = height * 0.78 + Math.sin(nowSec * 3.1) * 2.5;
    const hImg = Assets && (Assets.get(heroKey) || Assets.get('hero_swordsman'));
    if (hImg) {
      ctx.drawImage(hImg, hx - 36, hy - 66, 72, 72);
    }
    campHitTargets.push({
      x: hx, y: hy - 30, r: 34,
      text: `✨ ${(save.hero && save.hero.name) || heroCls.name}: "What a cosy Starlight Camp!"`,
    });

    // Owned Companion Pets wandering on the right & foreground
    const petSlots = [
      { x: 0.67, y: 0.77 }, { x: 0.78, y: 0.72 }, { x: 0.17, y: 0.74 }, { x: 0.85, y: 0.80 },
      { x: 0.22, y: 0.84 }, { x: 0.73, y: 0.85 }, { x: 0.40, y: 0.86 }, { x: 0.60, y: 0.86 },
    ];
    pets.forEach((pet, idx) => {
      const slot = petSlots[idx % petSlots.length];
      const px = width * slot.x + Math.sin(nowSec * 1.4 + idx * 1.7) * 6;
      const py = height * slot.y - Math.abs(Math.sin(nowSec * 3.2 + idx)) * 6;
      const pImg = Assets && Assets.get(pet.sprite);
      if (pImg) {
        ctx.drawImage(pImg, px - 24, py - 42, 48, 48);
      } else {
        ctx.font = '24px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(pet.icon || '🐾', px, py - 10);
      }
      campHitTargets.push({
        x: px, y: py - 18, r: 24,
        text: `${pet.icon || '🐾'} ${pet.shortName || pet.name}: "${(pet.visual && pet.visual.cheer) || 'Happy!'}"`,
      });
    });

    // Friendly Boss Buddies (pint-sized!) along the back meadow ridge
    const bossCount = buddies.length;
    buddies.forEach((b, idx) => {
      const frac = bossCount === 1 ? 0.5 : 0.18 + (idx / Math.max(1, bossCount - 1)) * 0.64;
      const bx = width * frac;
      const by = height * 0.60 - Math.abs(Math.sin(nowSec * 2.6 + idx * 1.3)) * 5;
      const bImg = Assets && Assets.get(b.sprite);
      if (bImg) {
        ctx.drawImage(bImg, bx - 25, by - 46, 50, 50);
      } else {
        ctx.font = '24px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(b.icon || '👑', bx, by - 12);
      }
      campHitTargets.push({ x: bx, y: by - 22, r: 26, text: b.greeting });
    });

    // Floating hearts from Daily Cuddle
    for (let i = campHearts.length - 1; i >= 0; i--) {
      const ht = campHearts[i];
      ht.life -= 0.016;
      ht.y -= 0.85;
      if (ht.life <= 0) {
        campHearts.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, ht.life));
      ctx.font = '18px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('💖', ht.x, ht.y);
      ctx.restore();
    }

    // Active speech bubble when a buddy/pet is tapped
    if (campBubble && campBubble.until > nowSec) {
      ctx.save();
      const pad = 12;
      ctx.font = '800 12px "Fredoka", "Nunito", sans-serif';
      const txt = campBubble.text;
      const tw = Math.min(width - 28, (ctx.measureText ? ctx.measureText(txt).width : txt.length * 6.5) + pad * 2);
      const bx = Math.max(10, Math.min(width - tw - 10, (width - tw) * 0.5));
      const by = 8;
      ctx.fillStyle = '#fffef4';
      ctx.strokeStyle = '#4c2b1a';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(bx, by, tw, 30, 14);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#4c2b1a';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(txt, bx + tw * 0.5, by + 15, tw - 12);
      ctx.restore();
    }
  }

  function renderCampModalContent() {
    if (typeof document === 'undefined') return;
    const Shop = typeof window !== 'undefined' ? window.StarlightShop : null;
    const store = getStorage();
    const save = store ? store.getSave() : {};
    const trophies = getCampTrophies(save);
    const buddies = getFriendlyBossBuddies(save);
    const shelfEl = document.getElementById('campTrophyShelf');
    const cuddleBtn = document.getElementById('campCuddleBtn');
    const petGrowthEl = document.getElementById('campPetGrowthLine');

    if (shelfEl) {
      shelfEl.innerHTML = `
        <span class="camp-trophy-pill">👑 Worlds Cleared: <strong>${trophies.worldCrowns}/5</strong></span>
        <span class="camp-trophy-pill">🌼 Toy Secrets: <strong>${trophies.toySecrets}/5</strong></span>
        <span class="camp-trophy-pill">✨ Shiny Cards: <strong>${trophies.shinyCards}</strong></span>
        <span class="camp-trophy-pill">📜 Story Quests: <strong>${trophies.storyClaimed}/${trophies.storyTotal}</strong></span>
        <span class="camp-trophy-pill">🤝 Boss Buddies: <strong>${buddies.length}/5</strong></span>
      `;
    }

    const activePetId = (save.shop && save.shop.equipped && save.shop.equipped.pet) || 'pet_dragon';
    const activePet = Shop && Shop.getItem ? (Shop.getItem('pet', activePetId) || Shop.getItem('pet', 'pet_dragon')) : null;
    const evo = Shop && Shop.getCompanionEvolution ? Shop.getCompanionEvolution(activePetId) : null;
    if (petGrowthEl && activePet) {
      petGrowthEl.textContent = evo
        ? `${activePet.icon || '🐾'} ${evo.title} (Stage ${evo.stage + 1}/4${evo.hasCrown ? ' · 👑 Crowned!' : ''}) — Tap any buddy at the fire to chat!`
        : `${activePet.icon || '🐾'} ${activePet.name} — Tap any buddy at the fire to chat!`;
    }

    if (cuddleBtn) {
      const today = getLocalDateKey();
      const lastDay = save.profile && save.profile.camp ? save.profile.camp.lastPetCuddleDay : null;
      const doneToday = lastDay === today;
      cuddleBtn.disabled = doneToday;
      cuddleBtn.textContent = doneToday
        ? '💖 Cuddled Today! (Come back tomorrow)'
        : `💖 Daily Pet Belly-Rub (+5🪙)`;
    }
  }

  function preloadCampSprites() {
    const Assets = typeof window !== 'undefined' ? window.StarlightAssets : null;
    const Ent = typeof window !== 'undefined' ? window.StarlightEntities : null;
    const store = getStorage();
    if (!Assets || !Assets.loadKeys || !store) return;
    const save = store.getSave();
    const heroCls = Ent && Ent.getActiveHeroClass ? Ent.getActiveHeroClass() : { sprite: 'hero_swordsman' };
    const need = [];
    const heroKey = (heroCls && heroCls.sprite) || 'hero_swordsman';
    if (!Assets.get(heroKey)) need.push(heroKey);
    getOwnedPets(save).forEach((p) => { if (p.sprite && !Assets.get(p.sprite)) need.push(p.sprite); });
    getFriendlyBossBuddies(save).forEach((b) => { if (b.sprite && !Assets.get(b.sprite)) need.push(b.sprite); });
    if (need.length) Assets.loadKeys(need);
  }

  function openCampModal(gameState) {
    if (typeof document === 'undefined') return;
    campGameStateRef = gameState || null;
    campBubble = null;
    campHearts = [];
    if (window.StarlightUI && window.StarlightUI.closeAllOverlays) {
      window.StarlightUI.closeAllOverlays();
    }
    const modal = document.getElementById('campModal');
    if (!modal) return;
    preloadCampSprites();
    renderCampModalContent();
    modal.classList.remove('hidden');
    if (window.StarlightAudio && window.StarlightAudio.hintChime) {
      window.StarlightAudio.hintChime();
    }
    const canvas = document.getElementById('campCanvas');
    if (canvas) {
      stopCampLoop();
      const tick = (now) => {
        if (modal.classList.contains('hidden')) {
          campRaf = 0;
          return;
        }
        const ctx = canvas.getContext('2d');
        drawCampScene(ctx, canvas.width, canvas.height, now / 1000);
        campRaf = requestAnimationFrame(tick);
      };
      campRaf = requestAnimationFrame(tick);
    }
  }

  function closeCampModal() {
    stopCampLoop();
    if (typeof document === 'undefined') return;
    const modal = document.getElementById('campModal');
    const wasOpen = modal && !modal.classList.contains('hidden');
    if (modal) modal.classList.add('hidden');
    if (wasOpen && window.StarlightEntities && window.StarlightEntities.setEncounterHold) {
      const gs = campGameStateRef || (window.__STARLIGHT__ && window.__STARLIGHT__.getState && window.__STARLIGHT__.getState()) || null;
      if (gs) window.StarlightEntities.setEncounterHold(gs, 3.0);
    }
  }

  function bindCampEvents() {
    if (bound || typeof document === 'undefined') return;
    bound = true;
    const closeBtn = document.getElementById('closeCampBtn');
    if (closeBtn) closeBtn.addEventListener('click', closeCampModal);

    const cuddleBtn = document.getElementById('campCuddleBtn');
    if (cuddleBtn) {
      cuddleBtn.addEventListener('click', () => {
        const Shop = window.StarlightShop;
        if (!Shop || !Shop.claimDailyPetCuddle) return;
        const gs = campGameStateRef || (window.__STARLIGHT__ && window.__STARLIGHT__.getState && window.__STARLIGHT__.getState()) || null;
        const res = Shop.claimDailyPetCuddle(null, gs);
        if (res.ok) {
          if (window.StarlightAudio && window.StarlightAudio.petChirp) window.StarlightAudio.petChirp();
          for (let i = 0; i < 6; i++) {
            campHearts.push({ x: 240 + (Math.random() - 0.5) * 90, y: 120 + (Math.random() - 0.5) * 30, life: 1.0 + Math.random() * 0.4 });
          }
          campBubble = { text: '💖 Happy belly-rub! +5🪙 & +1 Pet Heart!', until: performance.now() / 1000 + 3.0 };
          if (window.StarlightUI && window.StarlightUI.showToast) {
            window.StarlightUI.showToast('💖 Daily Pet Belly-Rub! +5🪙 & +1 Friendship Heart!');
          }
          renderCampModalContent();
        }
      });
    }

    const canvas = document.getElementById('campCanvas');
    if (canvas) {
      canvas.addEventListener('click', (e) => {
        const rect = canvas.getBoundingClientRect();
        const scaleX = canvas.width / Math.max(1, rect.width);
        const scaleY = canvas.height / Math.max(1, rect.height);
        const cx = (e.clientX - rect.left) * scaleX;
        const cy = (e.clientY - rect.top) * scaleY;
        const hit = campHitTargets.find((t) => Math.hypot(cx - t.x, cy - t.y) <= t.r);
        if (hit) {
          campBubble = { text: hit.text, until: performance.now() / 1000 + 3.4 };
          if (window.StarlightAudio && window.StarlightAudio.petChirp) window.StarlightAudio.petChirp();
        }
      });
    }

    const penBtn = document.getElementById('campPenguinGameBtn');
    if (penBtn) {
      penBtn.addEventListener('click', () => {
        closeCampModal();
        openIslandMiniGame('arctic_pairs', null, campGameStateRef, { returnToCamp: true });
      });
    }
    const cryBtn = document.getElementById('campCrystalGameBtn');
    if (cryBtn) {
      cryBtn.addEventListener('click', () => {
        closeCampModal();
        openIslandMiniGame('crystal_cave', null, campGameStateRef, { returnToCamp: true });
      });
    }
    const closeMgBtn = document.getElementById('closeMiniGameBtn');
    if (closeMgBtn) closeMgBtn.addEventListener('click', () => closeMiniGameModal(false));
    const skipMgBtn = document.getElementById('miniGameSkipBtn');
    if (skipMgBtn) skipMgBtn.addEventListener('click', () => closeMiniGameModal(true));

    const closeFamBtn = document.getElementById('closeFamilyPhotoBtn');
    if (closeFamBtn) closeFamBtn.addEventListener('click', closeFamilyPhotoModal);
    const doneFamBtn = document.getElementById('doneFamilyPhotoBtn');
    if (doneFamBtn) doneFamBtn.addEventListener('click', closeFamilyPhotoModal);
  }

  /* ================= BONUS ISLAND MINI-GAMES (ZERO STRESS) ================= */
  function shuffleList(arr) {
    const out = arr.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = out[i];
      out[i] = out[j];
      out[j] = tmp;
    }
    return out;
  }

  function generatePenguinPairsDeck(seedNs) {
    const pool = Array.isArray(seedNs) && seedNs.length >= 3
      ? seedNs.slice(0, 3)
      : shuffleList([2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 3);
    const cards = [];
    pool.forEach((rawN, idx) => {
      const n = Math.max(1, Math.min(10, Math.round(Number(rawN) || (idx + 2))));
      const val = 2 * n;
      const pairId = `p_${idx}_${n}`;
      cards.push({ id: `${pairId}_e`, pairId, type: 'expr', n, value: val, label: `2 × ${n}` });
      cards.push({ id: `${pairId}_v`, pairId, type: 'val', n, value: val, label: `${val} 🐧` });
    });
    return shuffleList(cards);
  }

  function generateCrystalArrayPuzzle(rowsOverride, colsOverride) {
    const rows = rowsOverride != null ? Math.max(2, Math.min(5, Math.round(Number(rowsOverride)))) : (2 + Math.floor(Math.random() * 3));
    const cols = colsOverride != null ? Math.max(2, Math.min(6, Math.round(Number(colsOverride)))) : (3 + Math.floor(Math.random() * 3));
    const target = rows * cols;
    return {
      rows,
      cols,
      target,
      prompt: `💎 Light up ${rows} rows of ${cols} crystals = ${target}!`,
    };
  }

  function awardMiniGameReward(gameState) {
    const store = getStorage();
    const bonus = 10;
    const gs = gameState || campGameStateRef || (typeof window !== 'undefined' && window.__STARLIGHT__ && window.__STARLIGHT__.getState && window.__STARLIGHT__.getState()) || null;
    const isSandbox = !!(gs && gs.devSandboxBoss);
    const curCoins = gs && gs.hero
      ? (gs.hero.coins || 0)
      : (store ? (store.getSave().hero.coins || 0) : 0);
    const nextCoins = curCoins + bonus;
    if (gs && gs.hero) gs.hero.coins = nextCoins;
    if (store && !isSandbox) store.updateHero({ coins: nextCoins });
    return { ok: true, coins: bonus, coinsTotal: nextCoins, sandbox: isSandbox };
  }

  function closeMiniGameModal(triggerSkipCallback) {
    if (miniGameFinishTimer) {
      clearTimeout(miniGameFinishTimer);
      miniGameFinishTimer = 0;
    }
    let wasOpen = false;
    if (typeof document !== 'undefined') {
      const modal = document.getElementById('miniGameModal');
      wasOpen = !!(modal && !modal.classList.contains('hidden'));
      if (modal) modal.classList.add('hidden');
    }
    const cb = activeMiniGameCb;
    const shouldReturnCamp = miniGameReturnToCamp;
    activeMiniGameCb = null;
    miniGameReturnToCamp = false;
    if (triggerSkipCallback && typeof cb === 'function') {
      cb({ skipped: true });
    } else if (shouldReturnCamp && wasOpen) {
      openCampModal(campGameStateRef);
    } else if (wasOpen && window.StarlightEntities && window.StarlightEntities.setEncounterHold) {
      const gs = campGameStateRef || (window.__STARLIGHT__ && window.__STARLIGHT__.getState && window.__STARLIGHT__.getState()) || null;
      if (gs) window.StarlightEntities.setEncounterHold(gs, 3.0);
    }
  }

  function openIslandMiniGame(biomeId, onComplete, gameState, opts) {
    if (typeof document === 'undefined') return false;
    if (miniGameFinishTimer) {
      clearTimeout(miniGameFinishTimer);
      miniGameFinishTimer = 0;
    }
    const modal = document.getElementById('miniGameModal');
    const titleEl = document.getElementById('miniGameTitle');
    const subEl = document.getElementById('miniGameSubtitle');
    const boardEl = document.getElementById('miniGameBoard');
    const statusEl = document.getElementById('miniGameStatus');
    const skipBtn = document.getElementById('miniGameSkipBtn');
    if (!modal || !boardEl) return false;

    campGameStateRef = gameState || campGameStateRef;
    activeMiniGameCb = typeof onComplete === 'function' ? onComplete : null;
    miniGameReturnToCamp = !!(opts && opts.returnToCamp && !activeMiniGameCb);
    if (skipBtn) skipBtn.classList.toggle('hidden', !activeMiniGameCb);
    boardEl.innerHTML = '';

    const finishMiniGame = (celebrateText) => {
      const rew = awardMiniGameReward(gameState);
      if (window.StarlightAudio && window.StarlightAudio.critFanfare) window.StarlightAudio.critFanfare();
      if (statusEl) statusEl.textContent = `${celebrateText} +${rew.coins}🪙 Bonus Treat!`;
      if (window.StarlightUI && window.StarlightUI.showToast) {
        window.StarlightUI.showToast(`🎉 ${celebrateText} +${rew.coins}🪙!`);
      }
      const cb = activeMiniGameCb;
      const shouldReturnCamp = miniGameReturnToCamp;
      activeMiniGameCb = null;
      miniGameReturnToCamp = false;
      miniGameFinishTimer = setTimeout(() => {
        miniGameFinishTimer = 0;
        modal.classList.add('hidden');
        const gs = gameState || campGameStateRef || (window.__STARLIGHT__ && window.__STARLIGHT__.getState && window.__STARLIGHT__.getState()) || null;
        if (gs && window.StarlightEntities && window.StarlightEntities.setEncounterHold) {
          window.StarlightEntities.setEncounterHold(gs, 3.0);
        }
        if (typeof cb === 'function') {
          cb({ completed: true, coins: rew.coins });
        } else if (shouldReturnCamp) {
          openCampModal(gs);
        }
      }, 950);
    };

    if (biomeId === 'crystal_cave') {
      const puzzle = generateCrystalArrayPuzzle();
      if (titleEl) titleEl.textContent = '💎 Crystal Array Builder';
      if (subEl) subEl.textContent = puzzle.prompt;
      if (statusEl) statusEl.textContent = `0 / ${puzzle.target} crystals glowing — tap any crystal or row!`;

      const litSet = new Set();
      const grid = document.createElement('div');
      grid.className = 'mg-crystal-grid';
      grid.style.gridTemplateColumns = `repeat(${puzzle.cols}, minmax(36px, 48px))`;
      for (let r = 0; r < puzzle.rows; r++) {
        for (let c = 0; c < puzzle.cols; c++) {
          const idx = r * puzzle.cols + c;
          const gem = document.createElement('button');
          gem.type = 'button';
          gem.className = 'mg-crystal-cell';
          gem.textContent = '◇';
          gem.setAttribute('aria-label', `Row ${r + 1} Crystal ${c + 1}`);
          gem.addEventListener('click', () => {
            if (litSet.has(idx)) return;
            litSet.add(idx);
            gem.classList.add('lit');
            gem.textContent = '💎';
            if (window.StarlightAudio && window.StarlightAudio.crystalChime) {
              window.StarlightAudio.crystalChime(litSet.size % 6);
            }
            if (statusEl) {
              statusEl.textContent = `${litSet.size} / ${puzzle.target} crystals glowing (${puzzle.rows} × ${puzzle.cols} = ${puzzle.target})!`;
            }
            if (litSet.size >= puzzle.target) {
              finishMiniGame(`Sparkling ${puzzle.rows} × ${puzzle.cols} = ${puzzle.target} Array!`);
            }
          });
          grid.appendChild(gem);
        }
      }
      boardEl.appendChild(grid);
    } else {
      // Default / arctic_pairs: Penguin Pairs ×2 memory match
      const deck = generatePenguinPairsDeck();
      if (titleEl) titleEl.textContent = '🐧 Penguin Pairs (×2 Doubles!)';
      if (subEl) subEl.textContent = 'Flip 2 snowy cards to match each 2 × N to its double!';
      if (statusEl) statusEl.textContent = '0 / 3 pairs matched — take your time, no rush!';

      const grid = document.createElement('div');
      grid.className = 'mg-penguin-grid';
      let flipped = [];
      let matchedPairs = 0;
      let busy = false;

      deck.forEach((cardData) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'mg-penguin-card';
        btn.textContent = '❄️';
        btn.addEventListener('click', () => {
          if (busy || btn.classList.contains('matched') || btn.classList.contains('flipped')) return;
          btn.classList.add('flipped');
          btn.textContent = cardData.label;
          if (window.StarlightAudio && window.StarlightAudio.hintChime) window.StarlightAudio.hintChime();
          flipped.push({ btn, cardData });
          if (flipped.length === 2) {
            const [first, second] = flipped;
            if (first.cardData.pairId === second.cardData.pairId) {
              first.btn.classList.add('matched');
              second.btn.classList.add('matched');
              flipped = [];
              matchedPairs += 1;
              if (window.StarlightAudio && window.StarlightAudio.coin) window.StarlightAudio.coin();
              if (statusEl) statusEl.textContent = `✨ Matched ${first.cardData.n} doubled = ${first.cardData.value}! (${matchedPairs}/3 pairs)`;
              if (matchedPairs >= 3) {
                finishMiniGame('All 3 Penguin Pairs matched!');
              }
            } else {
              busy = true;
              if (statusEl) statusEl.textContent = '❄️ Almost! Take a look at both cards, then try another pair!';
              setTimeout(() => {
                first.btn.classList.remove('flipped');
                second.btn.classList.remove('flipped');
                first.btn.textContent = '❄️';
                second.btn.textContent = '❄️';
                flipped = [];
                busy = false;
              }, 1650);
            }
          }
        });
        grid.appendChild(btn);
      });
      boardEl.appendChild(grid);
    }

    modal.classList.remove('hidden');
    if (window.StarlightAudio && window.StarlightAudio.hintChime) window.StarlightAudio.hintChime();
    return true;
  }

  /* ================= 3-SIBLING FAMILY CAMPFIRE PHOTO ================= */
  function getFamilyPhotoData() {
    const store = getStorage();
    const profiles = store && store.listProfiles ? store.listProfiles() : [];
    const slots = profiles.map((p) => Object.assign({}, p));
    const totalStars = slots.reduce((sum, p) => sum + Math.max(0, Number(p.totalStars) || 0), 0);
    const totalCards = slots.reduce((sum, p) => sum + Math.max(0, Number(p.cardsOwned) || 0), 0);
    const activeCount = slots.filter((p) => p.hasProgress || p.id === 1).length;
    return { slots, totalStars, totalCards, activeCount };
  }

  function stopFamilyLoop() {
    if (familyRaf) {
      cancelAnimationFrame(familyRaf);
      familyRaf = 0;
    }
  }

  function preloadFamilySprites(famData) {
    const Assets = typeof window !== 'undefined' ? window.StarlightAssets : null;
    const Ent = typeof window !== 'undefined' ? window.StarlightEntities : null;
    const Shop = typeof window !== 'undefined' ? window.StarlightShop : null;
    if (!Assets || !Assets.loadKeys) return;
    const slots = (famData && famData.slots) || [];
    const need = [];
    slots.forEach((sl) => {
      const cls = Ent && Ent.getHeroClass ? Ent.getHeroClass(sl.heroClass) : null;
      const hKey = (cls && cls.sprite) || 'hero_swordsman';
      const pItem = Shop && Shop.getItem ? Shop.getItem('pet', sl.equippedPet || 'pet_dragon') : null;
      const pKey = (pItem && pItem.sprite) || 'pet_dragon';
      if (!Assets.get(hKey)) need.push(hKey);
      if (!Assets.get(pKey)) need.push(pKey);
    });
    if (need.length) Assets.loadKeys(need);
  }

  function drawFamilyPhotoScene(ctx, width, height, nowSec, famData) {
    if (!ctx) return;
    const Assets = typeof window !== 'undefined' ? window.StarlightAssets : null;
    const Ent = typeof window !== 'undefined' ? window.StarlightEntities : null;
    const Shop = typeof window !== 'undefined' ? window.StarlightShop : null;
    const slots = (famData && famData.slots) || [];

    ctx.clearRect(0, 0, width, height);
    const bg = ctx.createLinearGradient(0, 0, 0, height);
    bg.addColorStop(0, '#1c2454');
    bg.addColorStop(0.56, '#394f91');
    bg.addColorStop(0.58, '#408446');
    bg.addColorStop(1, '#2a5a2f');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    // Stars & golden warm campfire glow
    for (let i = 0; i < 18; i++) {
      const sx = ((i * 59 + 17) % (width - 20)) + 10;
      const sy = ((i * 29 + 9) % Math.floor(height * 0.44)) + 8;
      ctx.fillStyle = 'rgba(255, 245, 185, 0.85)';
      ctx.beginPath();
      ctx.arc(sx, sy, i % 3 === 0 ? 2.2 : 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
    const fireX = width * 0.5;
    const fireY = height * 0.62;
    const glow = ctx.createRadialGradient(fireX, fireY, 8, fireX, fireY, 130);
    glow.addColorStop(0, 'rgba(255, 224, 118, 0.52)');
    glow.addColorStop(1, 'rgba(255, 140, 40, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, height);

    // Cosy storybook campfire logs & flickering flames behind the siblings
    ctx.save();
    ctx.fillStyle = '#6b3e1b';
    ctx.strokeStyle = '#4c2b1a';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(fireX - 18, fireY + 4, 36, 7, 3.5);
    ctx.fill();
    ctx.stroke();
    const flicker = Math.sin(nowSec * 9.5) * 2.5;
    ctx.fillStyle = '#ff7b1f';
    ctx.beginPath();
    ctx.moveTo(fireX - 11, fireY + 6);
    ctx.quadraticCurveTo(fireX - 9, fireY - 12 - flicker, fireX, fireY - 22 - flicker);
    ctx.quadraticCurveTo(fireX + 9, fireY - 12 - flicker, fireX + 11, fireY + 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffe566';
    ctx.beginPath();
    ctx.moveTo(fireX - 5.5, fireY + 5);
    ctx.quadraticCurveTo(fireX, fireY - 11 - flicker * 0.6, fireX + 5.5, fireY + 5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Draw all 3 sibling profiles standing side by side
    const xs = [width * 0.20, width * 0.50, width * 0.80];
    slots.slice(0, 3).forEach((sl, idx) => {
      const cx = xs[idx];
      const baseY = height * 0.78;
      const hop = Math.abs(Math.sin(nowSec * 2.8 + idx * 1.1)) * 4;
      const cls = Ent && Ent.getHeroClass ? Ent.getHeroClass(sl.heroClass) : null;
      const hKey = (cls && cls.sprite) || 'hero_swordsman';
      const hImg = Assets && (Assets.get(hKey) || Assets.get('hero_swordsman'));
      const pItem = Shop && Shop.getItem ? Shop.getItem('pet', sl.equippedPet || 'pet_dragon') : null;
      const pImg = Assets && pItem && Assets.get(pItem.sprite);

      // Ground shadow
      ctx.fillStyle = 'rgba(20, 32, 18, 0.34)';
      ctx.beginPath();
      ctx.ellipse(cx, baseY + 4, 38, 10, 0, 0, Math.PI * 2);
      ctx.fill();

      if (pImg) {
        ctx.drawImage(pImg, cx + 16, baseY - 40 - hop * 0.7, 38, 38);
      }
      if (hImg) {
        ctx.drawImage(hImg, cx - 36, baseY - 68 - hop, 72, 72);
      }

      // Pinned sticker badge floating cheerfully beside hero shoulder
      if (Array.isArray(sl.pinnedStickers) && sl.pinnedStickers.length > 0 && Shop && Shop.getItem) {
        const stItem = Shop.getItem('sticker', sl.pinnedStickers[0]);
        if (stItem && stItem.icon) {
          ctx.save();
          ctx.font = '16px "Fredoka", "Nunito", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(stItem.icon, cx - 30, baseY - 54 - hop);
          ctx.restore();
        }
      }

      // Nameplate & optional Hero Title
      ctx.save();
      ctx.font = '900 12px "Fredoka", "Nunito", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fffef4';
      ctx.strokeStyle = '#4c2b1a';
      ctx.lineWidth = 3;
      const label = `${sl.avatar || '⚔️'} ${sl.name}`;
      ctx.strokeText(label, cx, baseY + 20);
      ctx.fillText(label, cx, baseY + 20);
      const titleInfo = Shop && Shop.getStarBoothItem && sl.equippedTitle ? Shop.getStarBoothItem(sl.equippedTitle) : null;
      if (titleInfo) {
        ctx.font = '800 10px "Fredoka", "Nunito", sans-serif';
        ctx.fillStyle = '#ffe588';
        ctx.strokeText(`${titleInfo.icon} ${titleInfo.name}`, cx, baseY + 34);
        ctx.fillText(`${titleInfo.icon} ${titleInfo.name}`, cx, baseY + 34);
      }
      ctx.restore();
    });
  }

  function openFamilyPhotoModal() {
    if (typeof document === 'undefined') return;
    const modal = document.getElementById('familyPhotoModal');
    const summaryEl = document.getElementById('familyPhotoSummary');
    const canvas = document.getElementById('familyPhotoCanvas');
    if (!modal) return;
    const fam = getFamilyPhotoData();
    preloadFamilySprites(fam);
    if (summaryEl) {
      summaryEl.innerHTML = `⭐ Combined Family Stars: <strong>${fam.totalStars}</strong> · 🃏 Combined Cards: <strong>${fam.totalCards}</strong> · 👨‍👩‍👧‍👦 3 Local Sibling Slots`;
    }
    modal.classList.remove('hidden');
    if (window.StarlightAudio && window.StarlightAudio.critFanfare) window.StarlightAudio.critFanfare();
    if (canvas) {
      stopFamilyLoop();
      const tick = (now) => {
        if (modal.classList.contains('hidden')) {
          familyRaf = 0;
          return;
        }
        const ctx = canvas.getContext('2d');
        drawFamilyPhotoScene(ctx, canvas.width, canvas.height, now / 1000, fam);
        familyRaf = requestAnimationFrame(tick);
      };
      familyRaf = requestAnimationFrame(tick);
    }
  }

  function closeFamilyPhotoModal() {
    stopFamilyLoop();
    if (typeof document === 'undefined') return;
    const modal = document.getElementById('familyPhotoModal');
    if (modal) modal.classList.add('hidden');
  }

  return {
    FRIENDLY_BOSS_META,
    getFriendlyBossBuddies,
    getCampTrophies,
    getOwnedPets,
    drawCampScene,
    openCampModal,
    closeCampModal,
    generatePenguinPairsDeck,
    generateCrystalArrayPuzzle,
    awardMiniGameReward,
    openIslandMiniGame,
    closeMiniGameModal,
    getFamilyPhotoData,
    drawFamilyPhotoScene,
    openFamilyPhotoModal,
    closeFamilyPhotoModal,
    bindEvents: bindCampEvents,
  };
})();
