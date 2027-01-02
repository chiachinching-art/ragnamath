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
      sprite: 'monster_elder_tortoise',
      icon: '🐢',
      greeting: '🐢 "Lovely campfire, young hero! Fancy a warm cup of clover tea?"',
    },
    {
      biomeId: 'arctic_pairs',
      bossId: 'polar_bear',
      name: 'Frosty Bear King',
      sprite: 'monster_polar_bear',
      icon: '🐻‍❄️',
      greeting: '🐻‍❄️ "Brrr-illiant work in Arctic Pairs! Your doubles were super sharp!"',
    },
    {
      biomeId: 'mushroom_forest',
      bossId: 'boss_mushroom_king',
      name: 'King Cap-a-Lot',
      sprite: 'monster_boss_mushroom_king',
      icon: '🍄',
      greeting: '🍄 "Boing! Thanks for bouncing with my mushroom friends!"',
    },
    {
      biomeId: 'crystal_cave',
      bossId: 'boss_crystal_wyrm',
      name: 'Prism Wyrm',
      sprite: 'monster_boss_crystal_wyrm',
      icon: '💎',
      greeting: '💎 "The crystal chimes still sing your melody!"',
    },
    {
      biomeId: 'dragon_castle',
      bossId: 'boss_dragon_lord',
      name: 'Ember Sovereign',
      sprite: 'monster_boss_dragon_lord',
      icon: '🐉',
      greeting: '🐉 "A true Royal Star Champion! Let us roast marshmallows together!"',
    },
  ];

  let campRaf = 0;
  let campBubble = null;
  let campHearts = [];
  let campHitTargets = [];
  let campGameStateRef = null;
  let bound = false;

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

    // Lazy-load any needed camp sprites
    if (Assets && Assets.loadKeys) {
      const need = [];
      if (!Assets.get(heroKey)) need.push(heroKey);
      pets.forEach((p) => { if (p.sprite && !Assets.get(p.sprite)) need.push(p.sprite); });
      buddies.forEach((b) => { if (b.sprite && !Assets.get(b.sprite)) need.push(b.sprite); });
      if (need.length) Assets.loadKeys(need);
    }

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
      const today = new Date().toISOString().slice(0, 10);
      const lastDay = save.profile && save.profile.camp ? save.profile.camp.lastPetCuddleDay : null;
      const doneToday = lastDay === today;
      cuddleBtn.disabled = doneToday;
      cuddleBtn.textContent = doneToday
        ? '💖 Cuddled Today! (Come back tomorrow)'
        : `💖 Daily Pet Belly-Rub (+5🪙)`;
    }
  }

  function openCampModal(gameState) {
    if (typeof document === 'undefined') return;
    campGameStateRef = gameState || null;
    if (window.StarlightUI && window.StarlightUI.closeAllOverlays) {
      window.StarlightUI.closeAllOverlays();
    }
    const modal = document.getElementById('campModal');
    if (!modal) return;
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
    if (modal) modal.classList.add('hidden');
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
  }

  return {
    FRIENDLY_BOSS_META,
    getFriendlyBossBuddies,
    getCampTrophies,
    getOwnedPets,
    drawCampScene,
    openCampModal,
    closeCampModal,
    bindEvents: bindCampEvents,
  };
})();
