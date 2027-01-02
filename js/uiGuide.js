/* ============================================================================
   js/uiGuide.js — Contextual Interactive Spotlight Onboarding ("Learn As You Unlock")
   Teaches 4 features step-by-step with a dimmed spotlight, bouncing pointer & Skip:
     1. battle — First Fight (GO -> Answer -> HIT -> BLOCK)
     2. album  — First Monster Card earned (Bag -> Album -> Equip Lucky Charm)
     3. shop   — First Affordable Gear (Coins -> Coin Shop -> Buy Gear)
     4. quest  — First Claimable Story/Daily Quest (Drawer -> Quest -> Claim)
   Part of StarlightUI (loaded after js/uiStart.js, before js/ui.js)
   ============================================================================ */
(function () {
  'use strict';

  const parts = (window._StarlightUIParts = window._StarlightUIParts || {});

  const GUIDE_KEYS = ['battle', 'minimap', 'album', 'shop', 'quest', 'classSkill', 'heal'];
  const MAP_SKILL_IDS = ['frost_dash', 'star_whirlwind', 'prism_beam', 'dragon_meteor'];
  const HERO_CLASS_IDS = ['knight', 'silk_ranger', 'astral_mystic', 'sunstone_artificer', 'jade_brawler'];
  const CLASS_SKILL_DEMO_COPY = {
    knight: {
      badge: '🛡️ STAR GUARD · AUTO-BLOCK!',
      text: 'Watch your golden shield AUTO-BLOCK!',
      sub: 'No tap needed — your shield blocks the swing & pops +1 bonus coin!',
      doneToast: '🛡️ Star Guard auto-blocked the hit & popped +1🪙!',
    },
    silk_ranger: {
      badge: '🕸️ SILK TRAP · SLOW BAR!',
      text: 'See how slow it is? Tap BLOCK! in GOLD!',
      sub: 'Silk Trap tangled the monster\'s feet to slow the bar way down!',
      doneToast: '🕸️ Nice! Silk Trap slows the BLOCK bar every time!',
    },
    astral_mystic: {
      badge: '🌀 PORTAL NOVA · WIDE GOLD!',
      text: 'Huge slow GOLD zone! Tap BLOCK!',
      sub: 'Portal Nova widened & slowed the gold zone for an easy block!',
      doneToast: '🌀 Nice! Portal Nova widens & slows the GOLD zone!',
    },
    jade_brawler: {
      badge: '💥 TITAN SMASH · DIZZY!',
      text: 'Monster is dizzy! Tap BLOCK! in GOLD!',
      sub: 'Titan Smash gives you a wide gold zone + bonus coins!',
      doneToast: '💥 Nice! Titan Smash dizzies monsters for an easy BLOCK!',
    },
  };

  function getDefaultClassSkills(val) {
    const v = !!val;
    return {
      knight: v,
      silk_ranger: v,
      astral_mystic: v,
      sunstone_artificer: v,
      jade_brawler: v,
    };
  }
  const SHOP_GUIDE_STEPS = [
    {
      id: 'weapon',
      group: 'gear',
      cat: 'sword',
      categories: ['sword'],
      openBadge: '⚔️ FIRST WEAPON!',
      openText: 'Enough coins! Open the Coin Shop for your first Weapon!',
      openSub: 'Weapons make your hero look epic and boost your power.',
      buyBadge: '⚔️ COIN SHOP · 1/6',
      buyText: 'Tap Buy to get your first Weapon!',
      buySub: 'Watch your hero swing it live in the preview!',
    },
    {
      id: 'boots',
      group: 'gear',
      cat: 'boots',
      categories: ['boots'],
      openBadge: '👟 FASTER BOOTS!',
      openText: 'Saved up again! Open the Coin Shop for Boots!',
      openSub: 'Boots let your hero run faster around every world.',
      buyBadge: '👟 COIN SHOP · 2/6',
      buyText: 'Tap Buy to get your first Boots!',
      buySub: 'Battle gear slots stack up to make your hero stronger!',
    },
    {
      id: 'treat',
      group: 'pets',
      cat: 'treat',
      categories: ['treat'],
      openBadge: '🍪 PET TREATS!',
      openText: 'Open the Coin Shop to feed your Pet!',
      openSub: 'Visit the Pets tab to grow your pet friendship.',
      buyBadge: '🍪 COIN SHOP · 3/6',
      buyText: 'Tap Feed to give your pet a Starlight Treat!',
      buySub: 'More treats unlock a golden glow and tiny crown!',
    },
    {
      id: 'style',
      group: 'style',
      cat: 'all',
      categories: ['cape', 'hat', 'wing'],
      openBadge: '🧥 HERO DRESS-UP!',
      openText: 'Enough coins! Open the Coin Shop for Style!',
      openSub: 'Try Capes, Hats & Wings in the Style tab!',
      buyBadge: '🧥 COIN SHOP · 4/6',
      buyText: 'Tap Buy to dress up your hero!',
      buySub: 'Every Cape, Hat & Wing shows live on your hero!',
    },
    {
      id: 'sticker',
      group: 'sticker',
      cat: 'sticker',
      categories: ['sticker'],
      openBadge: '⭐ FUN STICKERS!',
      openText: 'Open the Coin Shop to grab a Sticker!',
      openSub: 'Stamp stickers in the world or pin them on your Start Page!',
      buyBadge: '⭐ COIN SHOP · 5/6',
      buyText: 'Tap Buy to collect your first Sticker!',
      buySub: 'Tap the smiley button in-game to stamp it anytime!',
    },
    {
      id: 'wand',
      group: 'consumable',
      cat: 'consumable',
      categories: ['consumable'],
      openBadge: '🪄 MAGIC WANDS!',
      openText: 'Open the Coin Shop to try a 50/50 Wand!',
      openSub: 'Wands hide two wrong answers on tricky questions!',
      buyBadge: '🪄 COIN SHOP · 6/6',
      buyText: 'Tap Buy to pack a 50/50 Star Wand!',
      buySub: 'Use it during any hard question for a gentle boost!',
    },
  ];
  const SHOP_STEP_IDS = SHOP_GUIDE_STEPS.map((s) => s.id);

  function getDefaultShopSteps(val) {
    const v = !!val;
    return {
      weapon: v,
      boots: v,
      treat: v,
      style: v,
      sticker: v,
      wand: v,
    };
  }

  function getDefaultGuidesSeen() {
    return {
      battle: false,
      minimap: false,
      album: false,
      shop: false,
      shopSteps: getDefaultShopSteps(false),
      quest: false,
      classSkill: false,
      classSkills: getDefaultClassSkills(false),
      heal: false,
      mapSkills: {
        frost_dash: false,
        star_whirlwind: false,
        prism_beam: false,
        dragon_meteor: false,
      },
      mapSkillPopups: {
        frost_dash: false,
        star_whirlwind: false,
        prism_beam: false,
        dragon_meteor: false,
      },
    };
  }

  parts.createGuide = function createGuide(ctx) {
    const els = ctx.els || {};
    const Audio = window.StarlightAudio;

    let activeGuide = null;     // 'battle' | 'album' | 'shop' | 'quest' | null
    let activeStepKey = null;
    let activeTargetEl = null;
    let activeNoDim = false;
    let activeHeroClassId = null;
    let activeClassSkillDemo = null; // { heroClassId: string, stage: 'counter' } | null
    let rafId = null;
    let nudgeTimer = null;
    let replayMode = false;
    let replayBaselineDefeats = null;
    let sessionDismissed = {};
    let shopBoughtThisVisit = false;
    let shopCooldownDefeats = null;
    let shopCooldownCoins = null;
    let pendingCloseGuide = null;
    let pendingStickerWhere = false;
    let pendingStickerPin = false;
    // "One Spot, One New Feature" calm pacing: never stack multiple different
    // secondary feature spotlights at the same mission clearing/spot.
    let featureSpotLock = null; // { spotKey: string, guide: string } | null

    function getCurrentSpotKey(state) {
      if (!state) return 'windmill_meadow:0';
      const bId = state.biomeId || 'windmill_meadow';
      const stIdx = state.mission && Number.isFinite(Number(state.mission.stageIndex))
        ? Number(state.mission.stageIndex)
        : 0;
      return `${bId}:${stIdx}`;
    }

    function isCombatSkillGuide(guideId) {
      return guideId === 'classSkill' || (typeof guideId === 'string' && guideId.startsWith('mapSkill_'));
    }

    function canShowSecondaryFeatureAtSpot(state, guideId) {
      if (!state) return true;
      const spotKey = getCurrentSpotKey(state);
      // Spot 0 (Mission 1) is reserved for First Battle + Minimap travel guide only,
      // so kids never get bombarded with Shop + Album + Skills right after their first critter!
      const stIdx = state.mission && Number.isFinite(Number(state.mission.stageIndex))
        ? Number(state.mission.stageIndex)
        : 0;
      if (stIdx === 0 && (state.biomeId || 'windmill_meadow') === 'windmill_meadow' && guideId !== 'minimap' && guideId !== 'heal') {
        return false;
      }
      // Combat skill demos (Hero Class Skill & New World Skills) run in-battle on a charged
      // monster, so out-of-combat HUD locks (Album/Shop/Quest) must never silently block them.
      if (isCombatSkillGuide(guideId)) {
        return true;
      }
      if (!featureSpotLock) return true;
      if (featureSpotLock.spotKey !== spotKey) {
        featureSpotLock = null;
        return true;
      }
      return featureSpotLock.guide === guideId;
    }

    function claimFeatureSpot(state, guideId, opts) {
      if (!state || !guideId) return;
      const spotKey = getCurrentSpotKey(state);
      const force = !!(opts && opts.force);
      if (force || !featureSpotLock || featureSpotLock.spotKey !== spotKey) {
        featureSpotLock = { spotKey, guide: guideId };
      }
    }

    function isShopDoneAtSpot(state) {
      if (!state || !featureSpotLock) return false;
      return featureSpotLock.spotKey === getCurrentSpotKey(state) && featureSpotLock.guide === 'shop_done';
    }

    function getGuidesSeen() {
      const Store = window.StarlightStorage;
      if (!Store || !Store.getSave) return getDefaultGuidesSeen();
      const prof = (Store.getSave().profile || {});
      const g = prof.guidesSeen;
      if (g && typeof g === 'object') {
        const ms = g.mapSkills && typeof g.mapSkills === 'object' ? g.mapSkills : {};
        const mp = g.mapSkillPopups && typeof g.mapSkillPopups === 'object' ? g.mapSkillPopups : {};
        const ss = g.shopSteps && typeof g.shopSteps === 'object' ? g.shopSteps : null;
        const shopFallback = !!g.shop;
        const shopSteps = {
          weapon: ss ? !!ss.weapon : shopFallback,
          boots: ss ? !!ss.boots : shopFallback,
          treat: ss ? !!ss.treat : shopFallback,
          style: ss ? !!ss.style : shopFallback,
          sticker: ss ? !!ss.sticker : shopFallback,
          wand: ss ? !!ss.wand : shopFallback,
        };
        const allShopDone = SHOP_STEP_IDS.every((id) => shopSteps[id]);
        const cs = g.classSkills && typeof g.classSkills === 'object' ? g.classSkills : null;
        const activeCls = HERO_CLASS_IDS.includes(prof.heroClass) ? prof.heroClass : 'knight';
        const legacyClassSeen = !!g.classSkill;
        const classSkills = {};
        HERO_CLASS_IDS.forEach((cid) => {
          classSkills[cid] = cs ? !!cs[cid] : (legacyClassSeen && cid === activeCls);
        });
        return {
          battle: !!g.battle,
          minimap: !!g.minimap,
          album: !!g.album,
          shop: !!(g.shop || allShopDone),
          shopSteps,
          quest: !!g.quest,
          classSkill: !!(classSkills[activeCls] || legacyClassSeen),
          classSkills,
          heal: !!g.heal,
          mapSkills: {
            frost_dash: !!ms.frost_dash,
            star_whirlwind: !!ms.star_whirlwind,
            prism_beam: !!ms.prism_beam,
            dragon_meteor: !!ms.dragon_meteor,
          },
          mapSkillPopups: {
            frost_dash: !!(mp.frost_dash || ms.frost_dash),
            star_whirlwind: !!(mp.star_whirlwind || ms.star_whirlwind),
            prism_beam: !!(mp.prism_beam || ms.prism_beam),
            dragon_meteor: !!(mp.dragon_meteor || ms.dragon_meteor),
          },
        };
      }
      const fallback = !!prof.tutorialDone;
      return {
        battle: fallback,
        minimap: fallback,
        album: fallback,
        shop: fallback,
        shopSteps: getDefaultShopSteps(fallback),
        quest: fallback,
        classSkill: fallback,
        classSkills: getDefaultClassSkills(fallback),
        heal: fallback,
        mapSkills: {
          frost_dash: fallback,
          star_whirlwind: fallback,
          prism_beam: fallback,
          dragon_meteor: fallback,
        },
        mapSkillPopups: {
          frost_dash: fallback,
          star_whirlwind: fallback,
          prism_beam: fallback,
          dragon_meteor: fallback,
        },
      };
    }

    function markGuideSeen(key, opts) {
      const Store = window.StarlightStorage;
      if (!Store || !Store.updateSection) return;
      const next = getGuidesSeen();
      if (key === 'mapSkill' && opts && opts.skillId && MAP_SKILL_IDS.includes(opts.skillId)) {
        if (next.mapSkills[opts.skillId] && next.mapSkillPopups[opts.skillId] && !opts.force) return;
        next.mapSkills[opts.skillId] = true;
        next.mapSkillPopups[opts.skillId] = true;
        Store.updateSection('profile', { guidesSeen: next });
        return;
      }
      if (key === 'mapSkillPopup' && opts && opts.skillId && MAP_SKILL_IDS.includes(opts.skillId)) {
        if (next.mapSkillPopups[opts.skillId] && !opts.force) return;
        next.mapSkillPopups[opts.skillId] = true;
        Store.updateSection('profile', { guidesSeen: next });
        return;
      }
      if (key === 'shopStep' && opts && opts.stepId && SHOP_STEP_IDS.includes(opts.stepId)) {
        if (next.shopSteps[opts.stepId] && !opts.force) return;
        next.shopSteps[opts.stepId] = true;
        if (SHOP_STEP_IDS.every((id) => next.shopSteps[id])) {
          next.shop = true;
        }
        Store.updateSection('profile', { guidesSeen: next });
        return;
      }
      if (key === 'classSkill') {
        const Ent = window.StarlightEntities;
        const activeCls = (Ent && Ent.getActiveHeroClass && Ent.getActiveHeroClass().id) || 'knight';
        const cid = (opts && opts.heroClassId && HERO_CLASS_IDS.includes(opts.heroClassId)) ? opts.heroClassId : activeCls;
        if (next.classSkills[cid] && next.classSkill && !(opts && opts.force)) return;
        next.classSkills[cid] = true;
        next.classSkill = true;
        Store.updateSection('profile', { guidesSeen: next });
        return;
      }
      if (!GUIDE_KEYS.includes(key)) return;
      if (next[key] && !(opts && opts.force)) return;
      next[key] = true;
      if (key === 'shop') {
        next.shopSteps = getDefaultShopSteps(true);
      }
      const patch = { guidesSeen: next };
      if (key === 'battle') {
        patch.tutorialDone = true;
        patch.tutorialReplay = false;
      }
      Store.updateSection('profile', patch);
    }

    function resetGuideSession() {
      replayMode = false;
      replayBaselineDefeats = null;
      sessionDismissed = {};
      shopBoughtThisVisit = false;
      shopCooldownDefeats = null;
      shopCooldownCoins = null;
      pendingCloseGuide = null;
      pendingStickerWhere = false;
      pendingStickerPin = false;
      activeHeroClassId = null;
      activeClassSkillDemo = null;
      featureSpotLock = null;
      hideSpotlight();
    }

    function resetAllGuides(state) {
      const Store = window.StarlightStorage;
      if (Store && Store.updateSection) {
        // Never overwrite saved guidesSeen or persist tutorialReplay across reload
        Store.updateSection('profile', { tutorialReplay: false });
      }
      resetGuideSession();
      const Ent = window.StarlightEntities;
      const charged = state && Ent && Ent.getChargedMonster ? Ent.getChargedMonster(state) : null;
      const activeCounter = state && state.counterTiming && !state.counterTiming.resolved ? state.counterTiming : null;
      const hasGoTarget = !!(els.questGoBtn && isElementVisible(els.questGoBtn));
      const hasFightTarget = !!(els.hitActionBtn && isElementVisible(els.hitActionBtn) && (charged || activeCounter));
      if (!hasGoTarget && !hasFightTarget) {
        if (ctx.showToast) ctx.showToast('🦉 Start a fresh adventure from Maps to replay the battle tour!');
        return;
      }
      replayMode = true;
      replayBaselineDefeats = state && state.hero ? (state.hero.defeatedCount || 0) : null;
      if (state && state.autoRoute) state.autoRoute = null;
    }

    function isShopStepSatisfied(step, shopState, Shop) {
      if (!step || !Shop || !shopState) return false;
      if (step.id === 'treat') {
        const pf = shopState.petFriendship || {};
        return Object.keys(pf).some((k) => pf[k] && (Number(pf[k].treats) || 0) > 0);
      }
      if (step.id === 'wand') {
        return !!((shopState.consumables && Number(shopState.consumables.fiftyFifty)) > 0);
      }
      for (let i = 0; i < step.categories.length; i++) {
        const cat = step.categories[i];
        const items = Shop.getCatalog ? Shop.getCatalog(cat) : [];
        for (let j = 0; j < items.length; j++) {
          const it = items[j];
          if (it && it.price > 0 && Shop.isOwned && Shop.isOwned(it.id, it.category)) {
            return true;
          }
        }
      }
      return false;
    }

    function findAffordableItemForStep(step, shopState, Shop) {
      if (!step || !Shop || !shopState) return null;
      const coins = Number(shopState.coins) || 0;
      let best = null;
      for (let i = 0; i < step.categories.length; i++) {
        const cat = step.categories[i];
        const items = Shop.getCatalog ? Shop.getCatalog(cat) : [];
        for (let j = 0; j < items.length; j++) {
          const it = items[j];
          if (!it || !(it.price > 0)) continue;
          if (coins < it.price) continue;
          if (Shop.isItemMapUnlocked && !Shop.isItemMapUnlocked(it)) continue;
          const repeatable = it.category === 'treat' || it.category === 'consumable';
          if (!repeatable && Shop.isOwned && Shop.isOwned(it.id, it.category)) continue;
          if (!best || it.price < best.price) {
            best = it;
          }
        }
      }
      return best;
    }

    function getPendingShopGuideStep(state) {
      const Shop = window.StarlightShop;
      if (!Shop || !Shop.getShopState || !Shop.getCatalog) return null;
      const guides = getGuidesSeen();
      if (guides.shop || sessionDismissed.shop || shopBoughtThisVisit) return null;

      if (shopCooldownDefeats !== null && state && state.hero) {
        const curDefeats = Number(state.hero.defeatedCount) || 0;
        const curCoins = Number(state.hero.coins) || 0;
        const prevCoins = shopCooldownCoins != null ? shopCooldownCoins : curCoins;
        // If defeatedCount dropped (new map / new session), clear stale cooldown immediately
        if (curDefeats < shopCooldownDefeats) {
          shopCooldownDefeats = null;
          shopCooldownCoins = null;
        } else if (curDefeats <= shopCooldownDefeats && curCoins <= prevCoins) {
          return null;
        } else {
          shopCooldownDefeats = null;
          shopCooldownCoins = null;
        }
      }

      const shopState = Shop.getShopState(state);
      for (let i = 0; i < SHOP_GUIDE_STEPS.length; i++) {
        const step = SHOP_GUIDE_STEPS[i];
        if (guides.shopSteps[step.id]) continue;
        if (isShopStepSatisfied(step, shopState, Shop)) {
          markGuideSeen('shopStep', { stepId: step.id });
          continue;
        }
        const targetItem = findAffordableItemForStep(step, shopState, Shop);
        if (targetItem) {
          return { step, targetItem };
        }
        return null;
      }
      return null;
    }

    function isElementVisible(el) {
      if (!el || typeof el.getBoundingClientRect !== 'function') return false;
      if (el.classList && el.classList.contains('hidden')) return false;
      if (el.disabled) return false;
      const r = el.getBoundingClientRect();
      if (!r || r.width < 8 || r.height < 8) return false;
      if (typeof window !== 'undefined' && window.getComputedStyle) {
        const cs = window.getComputedStyle(el);
        if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) === 0) {
          return false;
        }
      }
      return true;
    }

    function stopRaf() {
      if (rafId != null && typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(rafId);
      }
      rafId = null;
    }

    function hideSpotlight() {
      stopRaf();
      activeGuide = null;
      activeStepKey = null;
      activeTargetEl = null;
      activeNoDim = false;
      activeHeroClassId = null;
      if (els.spotlightGuide) {
        els.spotlightGuide.classList.add('hidden');
        els.spotlightGuide.classList.remove('sg-nodim', 'sg-nudge');
      }
    }

    function positionSpotlight() {
      if (!els.spotlightGuide || els.spotlightGuide.classList.contains('hidden')) return;
      if (!activeTargetEl || !isElementVisible(activeTargetEl)) {
        hideSpotlight();
        return;
      }
      const vw = window.innerWidth || 1280;
      const vh = window.innerHeight || 720;
      let r = activeTargetEl.getBoundingClientRect();
      const isTargetOutOfViewport = (rect) =>
        rect.bottom <= 4 || rect.top >= vh - 4 || rect.right <= 4 || rect.left >= vw - 4;
      if (isTargetOutOfViewport(r) && typeof activeTargetEl.scrollIntoView === 'function') {
        try {
          activeTargetEl.scrollIntoView({ block: 'nearest', inline: 'nearest' });
          r = activeTargetEl.getBoundingClientRect();
        } catch (_) {}
      }
      const pad = activeNoDim ? 5 : 7;
      const left = Math.max(0, Math.round(r.left - pad));
      const top = Math.max(0, Math.round(r.top - pad));
      const right = Math.min(vw, Math.round(r.right + pad));
      const bottom = Math.min(vh, Math.round(r.bottom + pad));
      const w = Math.max(0, right - left);
      const h = Math.max(0, bottom - top);
      if (w < 4 || h < 4) {
        hideSpotlight();
        return;
      }

      if (els.sgDimTop) {
        els.sgDimTop.style.left = '0px';
        els.sgDimTop.style.top = '0px';
        els.sgDimTop.style.width = `${vw}px`;
        els.sgDimTop.style.height = `${top}px`;
      }
      if (els.sgDimBottom) {
        els.sgDimBottom.style.left = '0px';
        els.sgDimBottom.style.top = `${bottom}px`;
        els.sgDimBottom.style.width = `${vw}px`;
        els.sgDimBottom.style.height = `${Math.max(0, vh - bottom)}px`;
      }
      if (els.sgDimLeft) {
        els.sgDimLeft.style.left = '0px';
        els.sgDimLeft.style.top = `${top}px`;
        els.sgDimLeft.style.width = `${left}px`;
        els.sgDimLeft.style.height = `${h}px`;
      }
      if (els.sgDimRight) {
        els.sgDimRight.style.left = `${right}px`;
        els.sgDimRight.style.top = `${top}px`;
        els.sgDimRight.style.width = `${Math.max(0, vw - right)}px`;
        els.sgDimRight.style.height = `${h}px`;
      }
      if (els.sgHole) {
        els.sgHole.style.left = `${left}px`;
        els.sgHole.style.top = `${top}px`;
        els.sgHole.style.width = `${w}px`;
        els.sgHole.style.height = `${h}px`;
        const isRound =
          activeTargetEl === els.hitActionBtn ||
          (activeTargetEl.classList && (
            activeTargetEl.classList.contains('skill-orb') ||
            activeTargetEl.classList.contains('modal-close-btn') ||
            activeTargetEl.classList.contains('emote-toggle-btn') ||
            activeTargetEl.classList.contains('emote-pick-btn')
          ));
        els.sgHole.style.borderRadius = isRound ? '50%' : '16px';
      }

      const cx = left + w * 0.5;
      const cy = top + h * 0.5;
      const bubbleEl = els.sgBubble;
      const ptrEl = els.sgPointer;
      const isShopBuyStep = !!(activeGuide === 'shop' && activeStepKey && activeStepKey.startsWith('shop_buy_'));
      const isAlbumEquipStep = !!(activeGuide === 'album' && activeStepKey === 'album_equip');
      if (bubbleEl && bubbleEl.classList) bubbleEl.classList.toggle('sg-docked-shop', isShopBuyStep);
      const bRect = bubbleEl ? bubbleEl.getBoundingClientRect() : { width: 260, height: 84 };
      const bw = Math.max(170, bRect.width || 260);
      const bh = Math.max(60, bRect.height || 84);
      const ptrOffset = 22;

      // Preferred side per guide step (refined by blocker-aware placement scoring)
      let preferredPlace = 'below';
      const isBigMapPickStep = activeStepKey === 'minimap_pick';
      if (activeStepKey === 'battle_answer') {
        preferredPlace = 'above';
      } else if (activeStepKey === 'minimap_open') {
        preferredPlace = (left - ptrOffset - bw - 18 >= 0) ? 'left' : 'below';
      } else if (activeStepKey === 'battle_hit' || activeStepKey === 'battle_block' || activeStepKey === 'skill_class' || activeStepKey === 'skill_class_demo_block' || activeStepKey === 'skill_heal' || (activeStepKey && activeStepKey.startsWith('mapSkill_'))) {
        preferredPlace = (left - ptrOffset - bw - 18 >= 0) ? 'left' : 'above';
      } else if (bottom + ptrOffset + bh + 18 <= vh) {
        preferredPlace = 'below';
      } else if (top - ptrOffset - bh - 18 >= 0) {
        preferredPlace = 'above';
      } else if (left - ptrOffset - bw - 18 >= 0) {
        preferredPlace = 'left';
      } else {
        preferredPlace = 'right';
      }

      let px = cx;
      let py = top - ptrOffset;
      let bx = cx - bw * 0.5;
      let by = top - ptrOffset - bh - 10;
      let ptrChar = '👇';
      let dirClass = '';

      if (isBigMapPickStep) {
        // Keep the entire Big Map canvas unobstructed so kids can clearly see & tap every numbered signpost!
        bx = Math.max(10, Math.min(vw - bw - 10, cx - bw * 0.5));
        by = Math.max(10, Math.min(vh - bh - 10, vh - bh - 12));
        px = cx;
        py = Math.max(24, by - 14);
        ptrChar = '👆';
        dirClass = 'dir-up';
      } else if (isShopBuyStep) {
        // Dock bubble in the left preview column (mobile) or preview banner (desktop) so the item card stays 100% visible!
        const previewEl = document.querySelector('#shopModal .shop-preview-banner');
        const pr = previewEl && isElementVisible(previewEl) ? previewEl.getBoundingClientRect() : null;
        if (pr && pr.width > 120) {
          bx = pr.left + Math.max(4, (pr.width - bw) * 0.5);
          by = pr.top + Math.max(6, Math.min(pr.height - bh - 6, (pr.height - bh) * 0.5));
        } else {
          bx = 12;
          by = Math.max(12, Math.min(vh - bh - 12, cy - bh * 0.5));
        }
        px = left - ptrOffset;
        py = cy;
        ptrChar = '👉';
        dirClass = 'dir-right';
      } else if (isAlbumEquipStep) {
        // Dock bubble on the opposite side of the target card so the monster card stays 100% uncovered!
        const cardEl = activeTargetEl.closest ? activeTargetEl.closest('.album-card') : null;
        const cr = cardEl ? cardEl.getBoundingClientRect() : r;
        const cardCenterX = cr.left + cr.width * 0.5;
        if (cardCenterX >= vw * 0.5) {
          bx = Math.max(12, cr.left - bw - 22);
          px = left - ptrOffset;
          ptrChar = '👉';
          dirClass = 'dir-right';
        } else {
          bx = Math.min(vw - bw - 12, cr.right + 22);
          px = right + ptrOffset;
          ptrChar = '👈';
          dirClass = 'dir-left';
        }
        by = Math.max(12, Math.min(vh - bh - 12, cr.top + (cr.height - bh) * 0.5));
        py = cy;
      } else {
        let anchorTop = top;
        if (activeStepKey === 'battle_answer') {
          if (els.mathOverlayStack && isElementVisible(els.mathOverlayStack)) {
            const stackRect = els.mathOverlayStack.getBoundingClientRect();
            anchorTop = Math.min(anchorTop, Math.round(stackRect.top - 6));
          }
          if (els.mathBar && isElementVisible(els.mathBar)) {
            const mbRect = els.mathBar.getBoundingClientRect();
            anchorTop = Math.min(anchorTop, Math.round(mbRect.top - 6));
          }
        }
        const targetBox = { left, top: anchorTop, right, bottom, width: w, height: Math.max(h, bottom - anchorTop) };
        const blockers = collectVisibleBlockerRects(activeTargetEl);
        const best = chooseBestBubblePlacement(
          targetBox,
          { width: bw, height: bh },
          { width: vw, height: vh },
          blockers,
          preferredPlace
        );
        bx = best.bx;
        by = best.by;
        px = best.px;
        py = best.py;
        ptrChar = best.ptrChar;
        dirClass = best.dirClass;
      }

      bx = Math.max(10, Math.min(vw - bw - 10, Math.round(bx)));
      by = Math.max(10, Math.min(vh - bh - 10, Math.round(by)));
      px = Math.max(20, Math.min(vw - 20, Math.round(px)));
      py = Math.max(20, Math.min(vh - 20, Math.round(py)));

      if (ptrEl) {
        ptrEl.textContent = ptrChar;
        ptrEl.className = `sg-pointer${dirClass ? ' ' + dirClass : ''}`;
        ptrEl.style.left = `${px}px`;
        ptrEl.style.top = `${py}px`;
      }
      if (bubbleEl) {
        bubbleEl.style.left = `${bx}px`;
        bubbleEl.style.top = `${by}px`;
      }
    }

    function rectOverlapArea(a, b) {
      if (!a || !b) return 0;
      const x1 = Math.max(a.left, b.left);
      const y1 = Math.max(a.top, b.top);
      const x2 = Math.min(a.right, b.right);
      const y2 = Math.min(a.bottom, b.bottom);
      if (x2 <= x1 || y2 <= y1) return 0;
      return (x2 - x1) * (y2 - y1);
    }

    function collectVisibleBlockerRects(targetEl) {
      if (typeof document === 'undefined' || !document.querySelectorAll) return [];
      const selectors = [
        '#missionPlaque',
        '#toastBanner',
        '#starPowerPill',
        '#nextStationBanner',
        '.shop-preview-banner',
        '.shop-preview-pane',
        '.daily-rewards-grid',
        '.daily-reward-grid',
      ];
      const rects = [];
      selectors.forEach((sel) => {
        try {
          document.querySelectorAll(sel).forEach((el) => {
            if (!el || !isElementVisible(el)) return;
            if (targetEl && (el === targetEl || (el.contains && el.contains(targetEl)) || (targetEl.contains && targetEl.contains(el)))) {
              return;
            }
            const r = el.getBoundingClientRect();
            if (r && r.width > 4 && r.height > 4) {
              rects.push({ left: r.left, top: r.top, right: r.right, bottom: r.bottom });
            }
          });
        } catch (_) {}
      });
      return rects;
    }

    function chooseBestBubblePlacement(targetRect, bubbleSize, viewport, blockers = [], preferredPlace = 'below') {
      const margin = 10;
      const ptrOffset = 22;
      const vw = Math.max(320, (viewport && viewport.width) || 844);
      const vh = Math.max(240, (viewport && viewport.height) || 390);
      const bw = Math.max(150, (bubbleSize && bubbleSize.width) || 240);
      const bh = Math.max(54, (bubbleSize && bubbleSize.height) || 78);
      const left = Number(targetRect.left) || 0;
      const top = Number(targetRect.top) || 0;
      const right = targetRect.right != null ? Number(targetRect.right) : left + (Number(targetRect.width) || 0);
      const bottom = targetRect.bottom != null ? Number(targetRect.bottom) : top + (Number(targetRect.height) || 0);
      const cx = (left + right) * 0.5;
      const cy = (top + bottom) * 0.5;
      const tRect = { left, top, right, bottom };

      const candidates = [
        {
          place: 'below',
          rawBx: cx - bw * 0.5,
          rawBy: bottom + ptrOffset + 18,
          px: cx,
          py: bottom + ptrOffset,
          ptrChar: '👆',
          dirClass: 'dir-up',
        },
        {
          place: 'above',
          rawBx: cx - bw * 0.5,
          rawBy: top - ptrOffset - bh - 16,
          px: cx,
          py: Math.max(24, top - ptrOffset),
          ptrChar: '👇',
          dirClass: '',
        },
        {
          place: 'left',
          rawBx: left - ptrOffset - bw - 16,
          rawBy: cy - bh * 0.5,
          px: left - ptrOffset,
          py: cy,
          ptrChar: '👉',
          dirClass: 'dir-right',
        },
        {
          place: 'left',
          rawBx: left - ptrOffset - bw - 16,
          rawBy: Math.max(margin, bottom - bh),
          px: left - ptrOffset,
          py: cy,
          ptrChar: '👉',
          dirClass: 'dir-right',
        },
        {
          place: 'right',
          rawBx: right + ptrOffset + 16,
          rawBy: cy - bh * 0.5,
          px: right + ptrOffset,
          py: cy,
          ptrChar: '👈',
          dirClass: 'dir-left',
        },
        {
          place: 'right',
          rawBx: right + ptrOffset + 16,
          rawBy: Math.max(margin, bottom - bh),
          px: right + ptrOffset,
          py: cy,
          ptrChar: '👈',
          dirClass: 'dir-left',
        },
      ];

      let best = null;
      candidates.forEach((cand) => {
        const bx = Math.max(margin, Math.min(vw - bw - margin, Math.round(cand.rawBx)));
        const by = Math.max(margin, Math.min(vh - bh - margin, Math.round(cand.rawBy)));
        const box = { left: bx, top: by, right: bx + bw, bottom: by + bh };
        const clampShift = Math.abs(bx - cand.rawBx) + Math.abs(by - cand.rawBy);
        const targetOverlap = rectOverlapArea(box, tRect);
        let blockerOverlap = 0;
        (blockers || []).forEach((b) => {
          blockerOverlap += rectOverlapArea(box, b);
        });
        const totalOverlap = targetOverlap + blockerOverlap;
        const score =
          targetOverlap * 4.5 +
          blockerOverlap * 2.5 +
          clampShift * 18 +
          (cand.place === preferredPlace ? -150 : 0);
        if (!best || score < best.score) {
          best = {
            place: cand.place,
            bx,
            by,
            px: cand.px,
            py: cand.py,
            ptrChar: cand.ptrChar,
            dirClass: cand.dirClass,
            overlap: totalOverlap,
            score,
          };
        }
      });
      return best;
    }

    function schedulePositionLoop() {
      stopRaf();
      if (typeof requestAnimationFrame !== 'function') return;
      const tick = () => {
        if (!activeTargetEl || !els.spotlightGuide || els.spotlightGuide.classList.contains('hidden')) {
          rafId = null;
          return;
        }
        positionSpotlight();
        rafId = requestAnimationFrame(tick);
      };
      rafId = requestAnimationFrame(tick);
    }

    function showSpotlight(cfg) {
      if (!els.spotlightGuide || !cfg || !cfg.targetEl || !isElementVisible(cfg.targetEl)) {
        hideSpotlight();
        return;
      }
      const changed =
        activeGuide !== cfg.guide ||
        activeStepKey !== cfg.stepKey ||
        activeTargetEl !== cfg.targetEl ||
        activeNoDim !== !!cfg.nodim;

      activeGuide = cfg.guide;
      activeStepKey = cfg.stepKey;
      activeTargetEl = cfg.targetEl;
      activeNoDim = !!cfg.nodim;
      activeHeroClassId = cfg.heroClassId || null;

      if (els.sgBadge) els.sgBadge.textContent = cfg.badge || '🦉 GUIDE';
      if (els.sgText) els.sgText.textContent = cfg.text || 'Tap here!';
      if (els.sgSub) {
        if (cfg.sub) {
          els.sgSub.textContent = cfg.sub;
          els.sgSub.classList.remove('hidden');
        } else {
          els.sgSub.textContent = '';
          els.sgSub.classList.add('hidden');
        }
      }

      if (els.sgSkipAllBtn) {
        els.sgSkipAllBtn.classList.toggle('hidden', !!replayMode);
      }

      els.spotlightGuide.classList.toggle('sg-nodim', activeNoDim);
      els.spotlightGuide.classList.remove('hidden');

      if (changed && typeof cfg.targetEl.scrollIntoView === 'function') {
        const tr = cfg.targetEl.getBoundingClientRect();
        const tvw = window.innerWidth || 1280;
        const tvh = window.innerHeight || 720;
        const outOfView = tr.bottom <= 4 || tr.top >= tvh - 4 || tr.right <= 4 || tr.left >= tvw - 4;
        if (cfg.scrollIntoView || outOfView) {
          try {
            cfg.targetEl.scrollIntoView({ block: 'nearest', inline: 'nearest' });
          } catch (_) {}
        }
      }

      positionSpotlight();
      if (!rafId) schedulePositionLoop();
    }

    function resolveActiveGuideStep(state) {
      if (!state || !window.StarlightStorage) return null;
      // Never evaluate or auto-complete guides while an async profile switch is still loading the new profile's session
      const activeProfileId = window.StarlightStorage.getActiveProfileId
        ? window.StarlightStorage.getActiveProfileId()
        : null;
      if (activeProfileId != null && state.profileId != null && state.profileId !== activeProfileId) {
        return null;
      }
      // Pause all onboarding guides during Start Page, Rotate Gate, Co-op, Boss, or Catch-Your-Breath
      if (ctx.isStartPageOpen && ctx.isStartPageOpen()) return null;
      if (ctx.isPortrait && ctx.isPortrait()) return null;
      const Coop = typeof window !== 'undefined' ? window.StarlightCoop : null;
      if (Coop && Coop.isInCoop && Coop.isInCoop()) return null;
      if ((state.catchBreathTimer || 0) > 0) return null;
      const prof = (window.StarlightStorage.getSave().profile || {});
      if (prof.tutorialReplay && window.StarlightStorage.updateSection) {
        window.StarlightStorage.updateSection('profile', { tutorialReplay: false });
      }
      const isReplay = replayMode;
      const bossAlive = !!(state.boss && state.boss.alive);
      if (bossAlive && (!isReplay || (state.boss.counterTurnTimer || 0) > 0)) return null;

      const guides = getGuidesSeen();
      const Ent = window.StarlightEntities;
      const charged = Ent && Ent.getChargedMonster ? Ent.getChargedMonster(state) : null;
      const activeCounter = state.counterTiming && !state.counterTiming.resolved ? state.counterTiming : null;
      const inBattle = !!(charged || activeCounter || state.pendingBlockFinisher);
      const mathOpen = !!(ctx.isMathActive && ctx.isMathActive());
      const albumOpen = !!(els.albumModal && !els.albumModal.classList.contains('hidden'));
      const shopOpen = !!(els.shopModal && !els.shopModal.classList.contains('hidden'));
      const storyOpen = !!(els.storyModal && !els.storyModal.classList.contains('hidden'));
      const dailyOpen = !!(els.dailyModal && !els.dailyModal.classList.contains('hidden'));
      const bigMapOpen = !!(els.bigMapModal && !els.bigMapModal.classList.contains('hidden'));
      const cardDropOpen = !!(els.cardDropModal && !els.cardDropModal.classList.contains('hidden'));
      const anyModalOpen = !!(ctx.isModalOpen && ctx.isModalOpen());

      // Never overlay on top of the Card Drop celebration flip modal
      if (cardDropOpen) return null;

      // ================= GUIDE 1: FIRST BATTLE (OR SESSION-ONLY REPLAY TOUR) =================
      if (!guides.battle || isReplay) {
        if (isReplay && replayBaselineDefeats === null) {
          replayBaselineDefeats = (state.hero && state.hero.defeatedCount) || 0;
        }
        const baseline = isReplay ? (replayBaselineDefeats || 0) : 0;
        const defeatedNewMob = !!(state.hero && state.hero.defeatedCount > baseline);
        if (defeatedNewMob || state.pendingBlockFinisher || (!isReplay && state.mission && state.mission.phase === 'clue')) {
          replayBaselineDefeats = null;
          if (isReplay) {
            replayMode = false;
            if (ctx.showToast) ctx.showToast('🎉 Battle tour complete!');
          } else {
            markGuideSeen('battle');
            if (ctx.showToast) ctx.showToast('🎉 Awesome! You know how to battle & block!');
          }
          return null;
        }
        if (mathOpen) {
          const target = els.mathBar || els.mathAnswersRow || els.mathChoices || els.mathQuestion;
          return target ? {
            guide: 'battle',
            stepKey: 'battle_answer',
            badge: '⚔️ FIRST BATTLE · 2/4',
            text: 'Pick the right answer!',
            sub: 'Tap a glowing choice — 💡 Hint is always safe.',
            targetEl: target,
            nodim: true,
          } : null;
        }
        if (anyModalOpen) return null;
        if (activeCounter && (activeCounter.showcaseTimer || 0) <= 0) {
          return els.hitActionBtn ? {
            guide: 'battle',
            stepKey: 'battle_block',
            badge: '🛡️ FIRST BATTLE · 4/4',
            text: 'Tap BLOCK! in the GOLD zone!',
            sub: 'Tap the blue BLOCK button (or tap the bar!) to counter!',
            targetEl: els.hitActionBtn,
            nodim: true,
          } : null;
        }
        if (activeCounter) return null;
        if (charged) {
          const liveLabel = els.hitBtnLabel && els.hitBtnLabel.textContent ? els.hitBtnLabel.textContent.trim() : '';
          const btnVerb = liveLabel || ((charged.hitsTotal - charged.hitsDone) <= 1 ? 'FINISH!' : 'HIT!');
          const hitMore = (charged.hitsDone || 0) > 0;
          return els.hitActionBtn ? {
            guide: 'battle',
            stepKey: 'battle_hit',
            badge: '⚔️ FIRST BATTLE · 3/4',
            text: hitMore ? `Keep tapping ${btnVerb}!` : `Nice! Now tap ${btnVerb} to strike!`,
            sub: 'Watch closely — the monster will swing back!',
            targetEl: els.hitActionBtn,
            nodim: true,
          } : null;
        }
        // Step 1: If already right next to an alive monster, point straight to FIGHT! instead of saying "Tap GO!"
        const nearAliveMob = !!(
          state.hero &&
          (state.monsters || []).some((mob) => mob.alive && !mob.charged && Math.hypot(mob.x - state.hero.x, mob.y - state.hero.y) <= 0.13)
        );
        if (nearAliveMob && !state.autoRoute && els.hitActionBtn && isElementVisible(els.hitActionBtn)) {
          return {
            guide: 'battle',
            stepKey: 'battle_go',
            badge: '🦉 FIRST BATTLE · 1/4',
            text: 'You are right here! Tap FIGHT! to battle!',
            sub: 'Solve the spell, strike, then block in the gold zone!',
            targetEl: els.hitActionBtn,
            nodim: true,
          };
        }
        // Step 1: Tap GO! to walk to first monster (non-obscuring so hero & world stay clear!)
        if (els.questGoBtn && isElementVisible(els.questGoBtn) && !state.autoRoute) {
          return {
            guide: 'battle',
            stepKey: 'battle_go',
            badge: '🦉 FIRST BATTLE · 1/4',
            text: isReplay
              ? (bossAlive ? 'Tap GO! to challenge the Boss!' : 'Tap GO! to start your next battle!')
              : 'Tap GO! to meet your first monster!',
            sub: 'Your hero will walk right over automatically.',
            targetEl: els.questGoBtn,
            nodim: true,
          };
        }
        if (isReplay && !state.autoRoute && els.hitActionBtn && isElementVisible(els.hitActionBtn)) {
          return {
            guide: 'battle',
            stepKey: 'battle_go',
            badge: '🦉 FIRST BATTLE · 1/4',
            text: 'Tap FIGHT! to start your battle!',
            sub: 'Solve the spell, strike, then block in the gold zone!',
            targetEl: els.hitActionBtn,
            nodim: true,
          };
        }
        if (isReplay) {
          // Never divert Replay Tour into Maps -> Skills -> Shop chain
          return null;
        }
        return null;
      }

      // Replay Tour ends cleanly after Battle — never chain into secondary guides
      if (isReplay) return null;

      // Secondary guides only run out of active battle, math cards, standalone hints, and Boss dodge phases
      const inBossDodge = !!(
        (state.boss && state.boss.alive && (state.boss.counterTurnTimer || 0) > 0) ||
        (Array.isArray(state.hazards) && state.hazards.length > 0)
      );
      const hintOpen = !!(ctx.isHintOpen && ctx.isHintOpen());
      const nextStationShowing = !!(ctx.isNextStationBannerActive && ctx.isNextStationBannerActive());
      // ================= GUIDE 1A: MINIMAP TRAVEL GUIDE (RIGHT AFTER FIRST BATTLE CLUE) =================
      if (!guides.minimap && !sessionDismissed.minimap && !inBattle && !mathOpen && !state.pendingCounterStart && !inBossDodge && !hintOpen && !nextStationShowing) {
        const hasClue = !!(state.mission && state.mission.phase === 'clue' && state.mission.activeClue);
        if (hasClue) {
          const cluePrompt = state.mission.activeClue.prompt || 'the next signpost';
          if (bigMapOpen && els.bigMapCanvas && isElementVisible(els.bigMapCanvas)) {
            claimFeatureSpot(state, 'minimap');
            return {
              guide: 'minimap',
              stepKey: 'minimap_pick',
              badge: '🗺️ BIG MAP · 2/2',
              text: `Tap the answer spot for ${cluePrompt}!`,
              sub: 'Tap that numbered circle on the map and your hero will walk right there!',
              targetEl: els.bigMapCanvas,
              nodim: true,
            };
          }
          if (!anyModalOpen && !state.autoRoute && els.minimapBtn && isElementVisible(els.minimapBtn)) {
            claimFeatureSpot(state, 'minimap');
            return {
              guide: 'minimap',
              stepKey: 'minimap_open',
              badge: '🗺️ MINIMAP · 1/2',
              text: 'Tap the Minimap to open the Big Map!',
              sub: `Find the signpost for ${cluePrompt} and tap it to walk there!`,
              targetEl: els.minimapBtn,
              nodim: true,
            };
          }
        }
      }

      // ================= GUIDE 1C (CHARGED BATTLE): HERO CLASS SKILL & MAP SKILLS =================
      // Live Class Skill Operation Demo follow-up: during the guaranteed counter-swing right after
      // casting a hero's Class Skill for the first time, explain how their auto-block / slow / wide zone works!
      if (activeClassSkillDemo && state.hero && Ent) {
        const curClsId = Ent.getActiveHeroClass ? Ent.getActiveHeroClass().id : 'knight';
        if (curClsId !== activeClassSkillDemo.heroClassId || (!activeCounter && !state.pendingCounterStart && !state.pendingBlockFinisher)) {
          activeClassSkillDemo = null;
        } else if (activeCounter && (activeCounter.showcaseTimer || 0) <= 0 && els.hitActionBtn && !anyModalOpen && !mathOpen) {
          const demoCopy = CLASS_SKILL_DEMO_COPY[activeClassSkillDemo.heroClassId];
          if (demoCopy) {
            return {
              guide: 'classSkill',
              stepKey: 'skill_class_demo_block',
              heroClassId: activeClassSkillDemo.heroClassId,
              badge: demoCopy.badge,
              text: demoCopy.text,
              sub: demoCopy.sub,
              targetEl: els.hitActionBtn,
              nodim: true,
            };
          }
        } else if (activeCounter || state.pendingCounterStart) {
          return null;
        }
      }

      // Offensive & defensive hero skills are all demonstrated on a live charged monster so kids
      // see the full real combat payoff (auto-block, slow bar, wide gold zone, or rockets + heal)!
      if (!anyModalOpen && !mathOpen && !activeCounter && !state.pendingBlockFinisher && !state.pendingCounterStart && !inBossDodge && !hintOpen && state.hero && Ent) {
        const hcNow = Ent.getActiveHeroClass ? Ent.getActiveHeroClass() : { id: 'knight', name: 'Hero' };
        const heroId = HERO_CLASS_IDS.includes(hcNow.id) ? hcNow.id : 'knight';
        const heroSkillSeen = !!(guides.classSkills && guides.classSkills[heroId]);
        if (!heroSkillSeen && !sessionDismissed[`classSkill_${heroId}`] && !sessionDismissed.classSkill && !!charged && canShowSecondaryFeatureAtSpot(state, 'classSkill')) {
          const classCd = (state.hero.cooldowns && state.hero.cooldowns.class_skill) || 0;
          if (classCd <= 0.05 && els.skillClassBtn && isElementVisible(els.skillClassBtn)) {
            const sk = Ent.getClassSkill ? Ent.getClassSkill(heroId) : null;
            const skName = (sk && sk.fullName) || 'Hero Skill';
            const skEmoji = (sk && sk.emoji) || '✨';
            const skTip = (sk && (sk.kidTip || sk.desc)) || 'Tap here to test your hero power!';
            claimFeatureSpot(state, 'classSkill');
            return {
              guide: 'classSkill',
              stepKey: 'skill_class',
              heroClassId: heroId,
              badge: `${skEmoji} NEW HERO SKILL!`,
              text: `Tap ${skName} to see it in action!`,
              sub: skTip,
              targetEl: els.skillClassBtn,
              nodim: true,
            };
          }
        }
        if (charged && Ent.ACTION_SKILLS && Ent.isSkillUnlocked) {
          const skillBtnMap = {
            frost_dash: els.skillFrostBtn,
            star_whirlwind: els.skillSpinBtn,
            prism_beam: els.skillBeamBtn,
            dragon_meteor: els.skillMeteorBtn,
          };
          for (let i = 0; i < Ent.ACTION_SKILLS.length; i++) {
            const sk = Ent.ACTION_SKILLS[i];
            if (!sk || !MAP_SKILL_IDS.includes(sk.id)) continue;
            if (guides.mapSkills[sk.id] || sessionDismissed[`mapSkill_${sk.id}`]) continue;
            if (!Ent.isSkillUnlocked(sk.id, state)) continue;
            if (!canShowSecondaryFeatureAtSpot(state, `mapSkill_${sk.id}`)) continue;
            const cd = (state.hero.cooldowns && state.hero.cooldowns[sk.id]) || 0;
            const btn = skillBtnMap[sk.id];
            if (cd <= 0.05 && btn && isElementVisible(btn)) {
              claimFeatureSpot(state, `mapSkill_${sk.id}`);
              return {
                guide: 'mapSkill',
                stepKey: `mapSkill_${sk.id}`,
                skillId: sk.id,
                badge: `${sk.emoji} NEW WORLD SKILL!`,
                text: `Tap ${sk.fullName} to try it out!`,
                sub: sk.kidTip || sk.desc,
                targetEl: btn,
                nodim: true,
              };
            }
          }
        }
      }

      if (inBattle || mathOpen || state.pendingCounterStart || inBossDodge || hintOpen || nextStationShowing) return null;

      // ================= MODAL CLOSE STEP (TEACH WHERE TO CLOSE AFTER ACTION) =================
      if (pendingCloseGuide) {
        const profileOpen = !!(els.profileModal && !els.profileModal.classList.contains('hidden'));
        const closeMap = {
          album: { open: albumOpen, el: els.closeAlbumBtn },
          shop: { open: shopOpen, el: els.closeShopBtn },
          story: { open: storyOpen, el: els.closeStoryBtn },
          daily: { open: dailyOpen, el: els.closeDailyBtn },
          profile: { open: profileOpen, el: els.closeProfileBtn },
        };
        const targetInfo = closeMap[pendingCloseGuide.modal];
        if (!targetInfo || !targetInfo.open) {
          pendingCloseGuide = null;
        } else if (targetInfo.el && isElementVisible(targetInfo.el)) {
          return {
            guide: pendingCloseGuide.guide || pendingCloseGuide.modal,
            stepKey: `close_${pendingCloseGuide.modal}`,
            badge: pendingCloseGuide.badge || '🦉 ALL DONE!',
            text: pendingCloseGuide.text || 'Tap ✕ to close and return to your adventure!',
            sub: pendingCloseGuide.sub || '',
            targetEl: targetInfo.el,
          };
        }
      }

      // ================= STICKER LOCATION & PIN GUIDE (BUY -> USE -> PIN, WITH SKIP) =================
      if (pendingStickerWhere && !anyModalOpen) {
        const trayOpen = !!(els.emoteTray && !els.emoteTray.classList.contains('hidden'));
        if (trayOpen && els.emoteStickerBtn && isElementVisible(els.emoteStickerBtn)) {
          return {
            guide: 'sticker',
            stepKey: 'sticker_stamp',
            badge: '⭐ STICKER · 2/3',
            text: 'Tap your Sticker to stamp it over your hero!',
            sub: 'You can stamp stickers anytime in the world.',
            targetEl: els.emoteStickerBtn,
            nodim: true,
          };
        }
        if (els.emoteToggleBtn && isElementVisible(els.emoteToggleBtn)) {
          return {
            guide: 'sticker',
            stepKey: 'sticker_open_tray',
            badge: '⭐ STICKER · 1/3',
            text: 'Your Sticker lives here! Tap 😊 to open!',
            sub: 'Buy stickers in Coin Shop, stamp them here, and pin them in Hero Profile.',
            targetEl: els.emoteToggleBtn,
            nodim: true,
          };
        }
      }
      if (pendingStickerPin) {
        const profileOpen = !!(els.profileModal && !els.profileModal.classList.contains('hidden'));
        if (profileOpen && els.profilePinnedStickers) {
          const pinBtn = els.profilePinnedStickers.querySelector('.sticker-pin-btn');
          if (pinBtn && isElementVisible(pinBtn)) {
            return {
              guide: 'sticker',
              stepKey: 'sticker_pin_btn',
              badge: '📌 PIN STICKER · 3/3',
              text: 'Tap a Sticker to pin it on your Start Page!',
              sub: 'You can pin up to 3 favourite stickers here — or tap Skip!',
              targetEl: pinBtn,
            };
          }
        } else if (!anyModalOpen && els.hudProfileBtn && isElementVisible(els.hudProfileBtn)) {
          return {
            guide: 'sticker',
            stepKey: 'sticker_pin_open',
            badge: '📌 PIN STICKER · 3/3',
            text: 'Want to pin it on your Start Page? Tap your Hero name!',
            sub: 'Open Hero Profile to pin stickers — or tap Skip to keep playing!',
            targetEl: els.hudProfileBtn,
            nodim: true,
          };
        }
      }

      // ================= GUIDE 1B: HEAL SKILL (FIRST TIME HP < 75%) =================
      if (!guides.heal && !sessionDismissed.heal && !anyModalOpen && state.hero && canShowSecondaryFeatureAtSpot(state, 'heal')) {
        const hpRatio = state.hero.maxHp > 0 ? (state.hero.hp / state.hero.maxHp) : 1;
        const healCd = (state.hero.cooldowns && state.hero.cooldowns.heal) || 0;
        if (hpRatio < 0.75 && healCd <= 0.05 && els.skillHealBtn && isElementVisible(els.skillHealBtn)) {
          const healInfo = Ent && Ent.HEAL_SKILL_INFO ? Ent.HEAL_SKILL_INFO : null;
          claimFeatureSpot(state, 'heal');
          return {
            guide: 'heal',
            stepKey: 'skill_heal',
            badge: '💚 HEAL SKILL',
            text: 'Need more hearts? Tap HEAL to try it!',
            sub: (healInfo && healInfo.kidTip) || 'Answer 1 quick question to refill your hearts!',
            targetEl: els.skillHealBtn,
            nodim: true,
          };
        }
      }

      // ================= GUIDE 2: FIRST MONSTER CARD ALBUM =================
      if (!guides.album && !sessionDismissed.album && (albumOpen || canShowSecondaryFeatureAtSpot(state, 'album')) && window.StarlightCollection && window.StarlightCollection.getSummary) {
        const stats = window.StarlightCollection.getSummary();
        const equipped = window.StarlightCollection.getEquippedCardId
          ? window.StarlightCollection.getEquippedCardId()
          : (window.StarlightCollection.getEquippedCard ? window.StarlightCollection.getEquippedCard() : null);
        if (equipped) {
          markGuideSeen('album');
        } else if (stats && stats.discovered >= 1) {
          if (albumOpen) {
            const equipTarget = els.albumGrid
              ? els.albumGrid.querySelector('[data-guide-target="equip-first-card"]')
              : null;
            if (equipTarget) {
              const remaining = Math.max(0, (stats.total || 25) - stats.discovered);
              return {
                guide: 'album',
                stepKey: 'album_equip',
                badge: '🃏 MONSTER ALBUM',
                text: 'Tap Equip to wear your Lucky Charm!',
                sub: `${remaining} shadow card${remaining === 1 ? '' : 's'} left to collect! Equipped charms float beside your hero.`,
                targetEl: equipTarget,
                scrollIntoView: true,
              };
            }
            return null;
          }
          if (!anyModalOpen) {
            if (els.albumBtn && isElementVisible(els.albumBtn)) {
              claimFeatureSpot(state, 'album');
              return {
                guide: 'album',
                stepKey: 'album_open',
                badge: '🃏 NEW CARD!',
                text: 'Tap Monster Cards to open your Album!',
                sub: 'See your collection and equip your new card.',
                targetEl: els.albumBtn,
                nodim: true,
              };
            }
            const bagBtn = els.hudBagToggleBtn || els.hudBagBtn;
            if (bagBtn && isElementVisible(bagBtn)) {
              claimFeatureSpot(state, 'album');
              return {
                guide: 'album',
                stepKey: 'album_bag',
                badge: '🃏 NEW CARD!',
                text: 'You got a card! Tap your 🎒 Bag!',
                sub: 'Your Monster Card Album is inside.',
                targetEl: bagBtn,
                nodim: true,
              };
            }
          }
        }
      }

      // ================= GUIDE 3: PROGRESSIVE 6-STOP COIN SHOP TOUR =================
      if (!guides.shop && !sessionDismissed.shop && !isShopDoneAtSpot(state) && (shopOpen || canShowSecondaryFeatureAtSpot(state, 'shop'))) {
        const pendingShop = getPendingShopGuideStep(state);
        if (pendingShop && pendingShop.step) {
          const step = pendingShop.step;
          if (shopOpen) {
            const buyTarget = els.shopGrid
              ? els.shopGrid.querySelector('[data-guide-target="buy-first-gear"]')
              : null;
            if (buyTarget) {
              claimFeatureSpot(state, 'shop');
              return {
                guide: 'shop',
                stepKey: `shop_buy_${step.id}`,
                shopStepId: step.id,
                badge: step.buyBadge,
                text: step.buyText,
                sub: step.buySub,
                targetEl: buyTarget,
                scrollIntoView: true,
              };
            }
            return null;
          }
          if (!anyModalOpen && els.shopBtn && isElementVisible(els.shopBtn)) {
            claimFeatureSpot(state, 'shop');
            return {
              guide: 'shop',
              stepKey: `shop_open_${step.id}`,
              shopStepId: step.id,
              badge: step.openBadge,
              text: step.openText,
              sub: step.openSub,
              targetEl: els.shopBtn,
              nodim: true,
            };
          }
        }
      }

      // ================= GUIDE 4: FIRST CLAIMABLE QUEST REWARD =================
      if (!guides.quest && !sessionDismissed.quest && (storyOpen || dailyOpen || canShowSecondaryFeatureAtSpot(state, 'quest'))) {
        const storySt = window.StarlightStory && (window.StarlightStory.getState || window.StarlightStory.getStatus)
          ? (window.StarlightStory.getState || window.StarlightStory.getStatus)()
          : null;
        const dailySt = window.StarlightDaily && window.StarlightDaily.syncForToday
          ? window.StarlightDaily.syncForToday()
          : (window.StarlightDaily && window.StarlightDaily.getStatus ? window.StarlightDaily.getStatus() : null);
        const storyReady = !!(storySt && storySt.canClaim);
        const dailyQuestReady = !!(dailySt && dailySt.canClaim);
        const dailyStarReady = !!(dailySt && dailySt.stars && dailySt.stars.canClaimStar);
        const dailyReady = dailyQuestReady || dailyStarReady;

        if (storyReady || dailyReady) {
          if (storyOpen && storyReady && els.claimStoryBtn && !els.claimStoryBtn.disabled) {
            return {
              guide: 'quest',
              stepKey: 'quest_claim_story',
              badge: '📜 STORY REWARD!',
              text: 'Tap Claim to grab your reward!',
              sub: 'Finish Owl & Sparky quests for bonus coins and stars!',
              targetEl: els.claimStoryBtn,
              scrollIntoView: true,
            };
          }
          if (dailyOpen && dailyReady) {
            if (dailyQuestReady && els.claimDailyBtn && !els.claimDailyBtn.disabled) {
              return {
                guide: 'quest',
                stepKey: 'quest_claim_daily',
                badge: '🌟 DAILY REWARD!',
                text: 'Tap Claim to grab your Daily prize!',
                sub: 'Come back each day to keep your star streak growing!',
                targetEl: els.claimDailyBtn,
                scrollIntoView: true,
              };
            }
            if (dailyStarReady && els.dailyStarsRow) {
              const starBtn = els.dailyStarsRow.querySelector('.daily-star-card.can-claim:not([disabled])');
              if (starBtn) {
                return {
                  guide: 'quest',
                  stepKey: 'quest_claim_daily_star',
                  badge: '⭐ DAILY STAR!',
                  text: 'Tap to Claim your Daily Star prize!',
                  sub: 'Collect bonus coins as you solve spells each day!',
                  targetEl: starBtn,
                  scrollIntoView: true,
                };
              }
            }
          }
          if (!anyModalOpen) {
            if (storyReady) {
              if (els.storyQuestBtn && isElementVisible(els.storyQuestBtn)) {
                claimFeatureSpot(state, 'quest');
                return {
                  guide: 'quest',
                  stepKey: 'quest_open_story',
                  badge: '📜 QUEST READY!',
                  text: 'A Story prize is ready! Tap STORY!',
                  sub: 'Open it to claim your reward.',
                  targetEl: els.storyQuestBtn,
                  nodim: true,
                };
              }
              if (els.missionExpandBtn && isElementVisible(els.missionExpandBtn)) {
                claimFeatureSpot(state, 'quest');
                return {
                  guide: 'quest',
                  stepKey: 'quest_expand_story',
                  badge: '📜 QUEST READY!',
                  text: 'A Story prize is ready! Tap ▾ here!',
                  sub: 'Expand the bar to open STORY.',
                  targetEl: els.missionExpandBtn,
                  nodim: true,
                };
              }
            }
            if (dailyReady) {
              if (els.dailyBtn && isElementVisible(els.dailyBtn)) {
                claimFeatureSpot(state, 'quest');
                return {
                  guide: 'quest',
                  stepKey: 'quest_open_daily',
                  badge: '🌟 DAILY PRIZE!',
                  text: 'A Daily prize is ready! Tap Daily!',
                  sub: 'Open it to claim your reward.',
                  targetEl: els.dailyBtn,
                  nodim: true,
                };
              }
              const bagBtn = els.hudBagToggleBtn || els.hudBagBtn;
              if (bagBtn && isElementVisible(bagBtn)) {
                claimFeatureSpot(state, 'quest');
                return {
                  guide: 'quest',
                  stepKey: 'quest_bag_daily',
                  badge: '🌟 DAILY PRIZE!',
                  text: 'A Daily prize is ready! Tap your 🎒 Bag!',
                  sub: 'Your Daily Quest button is inside.',
                  targetEl: bagBtn,
                  nodim: true,
                };
              }
            }
          }
        }
      }

      return null;
    }

    function updateSpotlightGuide(state) {
      const cfg = resolveActiveGuideStep(state);
      if (!cfg) {
        if (activeGuide) hideSpotlight();
        return;
      }
      showSpotlight(cfg);
    }

    function notifyGuideEvent(eventName, payload) {
      if (eventName === 'card_equipped') {
        const wasUnseen = !getGuidesSeen().album;
        markGuideSeen('album');
        if (wasUnseen || activeGuide === 'album') {
          pendingCloseGuide = {
            modal: 'album',
            guide: 'album',
            badge: '🃏 MONSTER ALBUM',
            text: 'All set! Tap ✕ to close the Album!',
            sub: 'Head back to see your Lucky Charm floating beside your hero!',
          };
          if (ctx.showToast) ctx.showToast('✨ Lucky Charm equipped! Look beside your hero!');
        }
      } else if (eventName === 'gear_bought') {
        const cat = payload && payload.category ? String(payload.category) : null;
        let matchedStep = null;
        if (cat) {
          matchedStep = SHOP_GUIDE_STEPS.find((s) => s.categories.includes(cat)) || null;
        } else if (activeStepKey && activeStepKey.startsWith('shop_buy_')) {
          const sid = activeStepKey.slice('shop_buy_'.length);
          matchedStep = SHOP_GUIDE_STEPS.find((s) => s.id === sid) || null;
        }
        const gs = ctx.getGameState ? ctx.getGameState() : null;
        const isSticker = cat === 'sticker' || !!(matchedStep && matchedStep.id === 'sticker');
        if (matchedStep) {
          const wasStepUnseen = !getGuidesSeen().shopSteps[matchedStep.id];
          markGuideSeen('shopStep', { stepId: matchedStep.id });
          if (wasStepUnseen || activeGuide === 'shop') {
            shopBoughtThisVisit = true;
            if (gs) claimFeatureSpot(gs, 'shop');
            if (gs && gs.hero) {
              shopCooldownDefeats = Number(gs.hero.defeatedCount) || 0;
              shopCooldownCoins = Number(gs.hero.coins) || 0;
            }
            if (isSticker) {
              pendingStickerWhere = true;
            }
            pendingCloseGuide = {
              modal: 'shop',
              guide: 'shop',
              badge: matchedStep.buyBadge || '🛍️ COIN SHOP',
              text: 'Awesome! Tap ✕ to close the Shop!',
              sub: isSticker
                ? "Now let's see where your new Sticker goes!"
                : 'Head back to your adventure with your new upgrade!',
            };
          }
        } else if (!cat) {
          const wasUnseen = !getGuidesSeen().shop;
          markGuideSeen('shop');
          if (wasUnseen) {
            pendingCloseGuide = {
              modal: 'shop',
              guide: 'shop',
              badge: '🛍️ COIN SHOP',
              text: 'Awesome! Tap ✕ to close the Shop!',
              sub: 'Head back to your adventure with your new gear!',
            };
            if (ctx.showToast) ctx.showToast('✨ Awesome new gear! Your hero looks amazing!');
          }
        }
      } else if (eventName === 'quest_claimed') {
        const wasUnseen = !getGuidesSeen().quest;
        markGuideSeen('quest');
        if (wasUnseen || activeGuide === 'quest') {
          const storyOpen = !!(els.storyModal && !els.storyModal.classList.contains('hidden'));
          const dailyOpen = !!(els.dailyModal && !els.dailyModal.classList.contains('hidden'));
          if (storyOpen) {
            pendingCloseGuide = {
              modal: 'story',
              guide: 'quest',
              badge: '📜 STORY REWARD!',
              text: 'Prize claimed! Tap ✕ to close!',
              sub: 'Head back to the world and keep exploring!',
            };
          } else if (dailyOpen) {
            pendingCloseGuide = {
              modal: 'daily',
              guide: 'quest',
              badge: '🌟 DAILY REWARD!',
              text: 'Prize claimed! Tap ✕ to close!',
              sub: 'Head back to the world and keep exploring!',
            };
          } else {
            hideSpotlight();
          }
        }
      } else if (eventName === 'sticker_stamped') {
        const wasFollowingSticker = pendingStickerWhere;
        pendingStickerWhere = false;
        if (wasFollowingSticker) {
          pendingStickerPin = true;
        } else if (activeGuide === 'sticker') {
          hideSpotlight();
        }
      } else if (eventName === 'sticker_pinned') {
        const wasPinningGuide = pendingStickerPin || activeGuide === 'sticker';
        pendingStickerWhere = false;
        pendingStickerPin = false;
        const profileOpen = !!(els.profileModal && !els.profileModal.classList.contains('hidden'));
        if (wasPinningGuide && profileOpen) {
          pendingCloseGuide = {
            modal: 'profile',
            guide: 'sticker',
            badge: '📌 STICKER PINNED!',
            text: 'Awesome! Tap ✕ to close Hero Profile!',
            sub: 'Your favourite sticker is now pinned on your Start Page!',
          };
        } else if (activeGuide === 'sticker') {
          hideSpotlight();
        }
      } else if (eventName === 'profile_closed') {
        if (pendingCloseGuide && pendingCloseGuide.modal === 'profile') pendingCloseGuide = null;
        if (activeGuide === 'sticker') hideSpotlight();
      } else if (eventName === 'class_skill_used') {
        const Ent = window.StarlightEntities;
        const fallbackCls = (Ent && Ent.getActiveHeroClass && Ent.getActiveHeroClass().id) || 'knight';
        const heroClassId = (payload && payload.heroClassId && HERO_CLASS_IDS.includes(payload.heroClassId))
          ? payload.heroClassId
          : fallbackCls;
        const wasUnseen = !(getGuidesSeen().classSkills && getGuidesSeen().classSkills[heroClassId]);
        markGuideSeen('classSkill', { heroClassId });
        if (wasUnseen || activeGuide === 'classSkill') {
          if (heroClassId === 'sunstone_artificer') {
            activeClassSkillDemo = null;
            hideSpotlight();
            const healed = Number(payload && payload.healedAmount) || 0;
            if (ctx.showToast) {
              ctx.showToast(
                healed > 0
                  ? `🌟 Star Volley! 3 sun-rockets + +${healed} HP healed!`
                  : '🌟 Star Volley! 3 sun-rockets + Full hearts glow!'
              );
            }
          } else if (payload && payload.counterStarted && CLASS_SKILL_DEMO_COPY[heroClassId]) {
            activeClassSkillDemo = { heroClassId, stage: 'counter' };
            hideSpotlight();
          } else {
            activeClassSkillDemo = null;
            hideSpotlight();
            if (wasUnseen && ctx.showToast) ctx.showToast('✨ Nice! Check My Skills in Hero Profile anytime!');
          }
        }
      } else if (eventName === 'class_skill_demo_resolved') {
        if (activeClassSkillDemo) {
          const demoId = activeClassSkillDemo.heroClassId;
          const copy = CLASS_SKILL_DEMO_COPY[demoId];
          activeClassSkillDemo = null;
          hideSpotlight();
          if (copy && copy.doneToast && ctx.showToast) {
            ctx.showToast(copy.doneToast);
          }
        }
      } else if (eventName === 'heal_used') {
        const wasUnseen = !getGuidesSeen().heal;
        markGuideSeen('heal');
        if (wasUnseen || activeGuide === 'heal') {
          hideSpotlight();
        }
      } else if (eventName === 'map_skill_used') {
        const sid = payload && payload.skillId;
        if (sid && MAP_SKILL_IDS.includes(sid)) {
          const wasUnseen = !getGuidesSeen().mapSkills[sid];
          markGuideSeen('mapSkill', { skillId: sid });
          if (wasUnseen || activeStepKey === `mapSkill_${sid}`) {
            hideSpotlight();
            if (wasUnseen && ctx.showToast) {
              const Ent = window.StarlightEntities;
              const sk = Ent && Ent.getSkillById ? Ent.getSkillById(sid) : null;
              ctx.showToast(sk ? `✨ Awesome! ${sk.emoji} ${sk.fullName} mastered!` : '✨ Awesome new skill!');
            }
          }
        }
      } else if (eventName === 'map_skill_popup_seen') {
        const sid = payload && payload.skillId;
        if (sid && MAP_SKILL_IDS.includes(sid)) {
          markGuideSeen('mapSkillPopup', { skillId: sid });
        }
      } else if (eventName === 'minimap_routed') {
        const wasUnseen = !getGuidesSeen().minimap;
        markGuideSeen('minimap');
        const gsNow = ctx.getGameState ? ctx.getGameState() : null;
        if (gsNow) claimFeatureSpot(gsNow, 'minimap');
        if (wasUnseen || activeGuide === 'minimap') {
          hideSpotlight();
        }
      } else if (eventName === 'minimap_closed') {
        if (activeGuide === 'minimap') {
          sessionDismissed.minimap = true;
          hideSpotlight();
        }
      } else if (eventName === 'battle_complete') {
        replayMode = false;
        replayBaselineDefeats = null;
        markGuideSeen('battle');
        if (activeGuide === 'battle') hideSpotlight();
      } else if (eventName === 'album_closed') {
        if (pendingCloseGuide && pendingCloseGuide.modal === 'album') pendingCloseGuide = null;
        if (activeGuide === 'album') {
          if (!getGuidesSeen().album) sessionDismissed.album = true;
          hideSpotlight();
        }
      } else if (eventName === 'shop_closed') {
        if (pendingCloseGuide && pendingCloseGuide.modal === 'shop') pendingCloseGuide = null;
        if (shopBoughtThisVisit) {
          shopBoughtThisVisit = false;
          // Lock the rest of this mission spot so a second shop stop or other feature doesn't pile on right away!
          const gsClose = ctx.getGameState ? ctx.getGameState() : null;
          if (gsClose) claimFeatureSpot(gsClose, 'shop_done', { force: true });
        } else if (activeGuide === 'shop') {
          // Player closed Shop while actively guided without buying -> rest for this clearing without killing later stops
          const gsClose = ctx.getGameState ? ctx.getGameState() : null;
          if (gsClose) {
            claimFeatureSpot(gsClose, 'shop_done', { force: true });
            if (gsClose.hero) {
              shopCooldownDefeats = Number(gsClose.hero.defeatedCount) || 0;
              shopCooldownCoins = Number(gsClose.hero.coins) || 0;
            }
          } else {
            sessionDismissed.shop = true;
          }
        }
        if (activeGuide === 'shop') hideSpotlight();
      } else if (eventName === 'quest_closed') {
        if (pendingCloseGuide && (pendingCloseGuide.modal === 'story' || pendingCloseGuide.modal === 'daily')) {
          pendingCloseGuide = null;
        }
        if (activeGuide === 'quest') {
          if (!getGuidesSeen().quest) sessionDismissed.quest = true;
          hideSpotlight();
        }
      }
    }

    function isSpotlightActive() {
      return !!(els.spotlightGuide && !els.spotlightGuide.classList.contains('hidden') && activeGuide);
    }

    function isSpotlightBlockingWorld() {
      if (!isSpotlightActive()) return false;
      // Keep combat animations, hitCooldown & timing bar live during multi-hit HIT! and BLOCK! tutorial beats
      if (activeStepKey === 'battle_hit' || activeStepKey === 'battle_block' || activeStepKey === 'skill_class_demo_block') return false;
      return true;
    }

    function isKeyAllowedDuringSpotlight(key) {
      if (!isSpotlightActive()) return true;
      const k = String(key || '').toLowerCase();
      if (k === 'escape') return true;
      if (activeStepKey === 'battle_answer') {
        return k === '1' || k === '2' || k === '3' || k === '4' || k === 'h' || k === 'v';
      }
      if (activeStepKey === 'battle_hit' || activeStepKey === 'battle_block' || activeStepKey === 'skill_class_demo_block') {
        return k === ' ' || k === 'enter' || k === '1';
      }
      if (activeStepKey === 'minimap_open') return k === 'm';
      if (activeStepKey === 'skill_class') return k === 'q';
      if (activeStepKey === 'skill_heal') return k === '2';
      if (activeStepKey === 'mapSkill_frost_dash') return k === '3';
      if (activeStepKey === 'mapSkill_star_whirlwind') return k === '4';
      if (activeStepKey === 'mapSkill_prism_beam') return k === '5';
      if (activeStepKey === 'mapSkill_dragon_meteor') return k === '6';
      return false;
    }

    function skipActiveGuide() {
      if (pendingCloseGuide && activeStepKey && activeStepKey.startsWith('close_')) {
        pendingCloseGuide = null;
        if (Audio && Audio.hintChime) Audio.hintChime();
        hideSpotlight();
        return;
      }
      if ((pendingStickerWhere || pendingStickerPin) && activeGuide === 'sticker') {
        pendingStickerWhere = false;
        pendingStickerPin = false;
        if (Audio && Audio.hintChime) Audio.hintChime();
        hideSpotlight();
        return;
      }
      if (replayMode) {
        replayMode = false;
        replayBaselineDefeats = null;
        if (Audio && Audio.hintChime) Audio.hintChime();
        hideSpotlight();
        return;
      }
      if (activeGuide === 'mapSkill' && activeStepKey && activeStepKey.startsWith('mapSkill_')) {
        const sid = activeStepKey.slice('mapSkill_'.length);
        markGuideSeen('mapSkill', { skillId: sid });
        sessionDismissed[activeStepKey] = true;
        if (Audio && Audio.hintChime) Audio.hintChime();
      } else if (activeGuide === 'shop' && activeStepKey && (activeStepKey.startsWith('shop_open_') || activeStepKey.startsWith('shop_buy_'))) {
        const sid = activeStepKey.replace(/^shop_(?:open|buy)_/, '');
        markGuideSeen('shopStep', { stepId: sid });
        const gsSkip = ctx.getGameState ? ctx.getGameState() : null;
        if (gsSkip) {
          claimFeatureSpot(gsSkip, 'shop_done', { force: true });
          if (gsSkip.hero) {
            shopCooldownDefeats = Number(gsSkip.hero.defeatedCount) || 0;
            shopCooldownCoins = Number(gsSkip.hero.coins) || 0;
          }
        } else {
          sessionDismissed.shop = true;
        }
        if (Audio && Audio.hintChime) Audio.hintChime();
      } else if (activeGuide === 'classSkill') {
        const Ent = window.StarlightEntities;
        const cid = activeHeroClassId || (activeClassSkillDemo && activeClassSkillDemo.heroClassId) || (Ent && Ent.getActiveHeroClass && Ent.getActiveHeroClass().id) || 'knight';
        activeClassSkillDemo = null;
        markGuideSeen('classSkill', { heroClassId: cid });
        sessionDismissed[`classSkill_${cid}`] = true;
        if (Audio && Audio.hintChime) Audio.hintChime();
      } else if (activeGuide) {
        markGuideSeen(activeGuide);
        sessionDismissed[activeGuide] = true;
        if (Audio && Audio.hintChime) Audio.hintChime();
      }
      hideSpotlight();
    }

    function skipAllGuides() {
      replayMode = false;
      replayBaselineDefeats = null;
      pendingCloseGuide = null;
      pendingStickerWhere = false;
      pendingStickerPin = false;
      activeClassSkillDemo = null;
      const Store = window.StarlightStorage;
      if (Store && Store.updateSection) {
        const allSeen = {
          battle: true,
          minimap: true,
          album: true,
          shop: true,
          shopSteps: getDefaultShopSteps(true),
          quest: true,
          classSkill: true,
          classSkills: getDefaultClassSkills(true),
          heal: true,
          mapSkills: {
            frost_dash: true,
            star_whirlwind: true,
            prism_beam: true,
            dragon_meteor: true,
          },
          mapSkillPopups: {
            frost_dash: true,
            star_whirlwind: true,
            prism_beam: true,
            dragon_meteor: true,
          },
        };
        Store.updateSection('profile', {
          tutorialDone: true,
          tutorialReplay: false,
          guidesSeen: allSeen,
        });
      }
      GUIDE_KEYS.forEach((k) => { sessionDismissed[k] = true; });
      MAP_SKILL_IDS.forEach((sid) => { sessionDismissed[`mapSkill_${sid}`] = true; });
      if (Audio && Audio.hintChime) Audio.hintChime();
      hideSpotlight();
      if (ctx.showToast) ctx.showToast('✅ All tips skipped! You can Replay Tour anytime in Hero Profile.');
    }

    function triggerNudge() {
      if (!els.spotlightGuide) return;
      els.spotlightGuide.classList.remove('sg-nudge');
      void els.spotlightGuide.offsetWidth;
      els.spotlightGuide.classList.add('sg-nudge');
      if (nudgeTimer) clearTimeout(nudgeTimer);
      nudgeTimer = setTimeout(() => {
        if (els.spotlightGuide) els.spotlightGuide.classList.remove('sg-nudge');
      }, 380);
    }

    function bindEvents() {
      if (els.sgSkipBtn) {
        els.sgSkipBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          skipActiveGuide();
        });
      }
      if (els.sgSkipAllBtn) {
        els.sgSkipAllBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          skipAllGuides();
        });
      }
      if (els.sgCloseBtn) {
        els.sgCloseBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          skipActiveGuide();
        });
      }
      [els.sgDimTop, els.sgDimBottom, els.sgDimLeft, els.sgDimRight].forEach((dimEl) => {
        if (dimEl) {
          dimEl.addEventListener('click', (e) => {
            e.stopPropagation();
            const cbs = ctx.getCallbacks ? ctx.getCallbacks() : null;
            // Allow tapping the Counter Timing Bar directly during FIRST BATTLE · 4/4 or Class Skill Demo
            if ((activeStepKey === 'battle_block' || activeStepKey === 'skill_class_demo_block') && els.counterTimingHud && !els.counterTimingHud.classList.contains('hidden')) {
              const br = els.counterTimingHud.getBoundingClientRect();
              if (e.clientX >= br.left && e.clientX <= br.right && e.clientY >= br.top && e.clientY <= br.bottom) {
                if (cbs && cbs.onHitAction) cbs.onHitAction();
                return;
              }
            }
            // Allow tapping FIGHT! (#hitActionBtn) directly during FIRST BATTLE · 1/4 even while GO! is highlighted
            if (activeStepKey === 'battle_go' && els.hitActionBtn && !els.hitActionBtn.classList.contains('hidden')) {
              const hr = els.hitActionBtn.getBoundingClientRect();
              if (e.clientX >= hr.left && e.clientX <= hr.right && e.clientY >= hr.top && e.clientY <= hr.bottom) {
                const gs = ctx.getGameState ? ctx.getGameState() : null;
                const nearMob = !!(gs && gs.hero && (gs.monsters || []).some((m) => m.alive && Math.hypot(m.x - gs.hero.x, m.y - gs.hero.y) <= 0.16));
                if (nearMob && cbs && cbs.onHitAction) cbs.onHitAction();
                else if (els.questGoBtn) els.questGoBtn.click();
                return;
              }
            }
            // Allow tapping the charged monster directly on canvas during FIRST BATTLE · 3/4
            if (activeStepKey === 'battle_hit' && cbs && cbs.onHitAction) {
              const gs = ctx.getGameState ? ctx.getGameState() : null;
              const canvasEl = document.getElementById('gameCanvas');
              const World = window.StarlightWorld;
              const Ent = window.StarlightEntities;
              const charged = gs && Ent && Ent.getChargedMonster ? Ent.getChargedMonster(gs) : null;
              if (charged && canvasEl && World && World.screenToWorld) {
                const cr = canvasEl.getBoundingClientRect();
                const wpt = World.screenToWorld(e.clientX - cr.left, e.clientY - cr.top);
                if (Math.hypot(wpt.x - charged.x, wpt.y - charged.y) < (charged.isBoss ? 0.085 : 0.068)) {
                  cbs.onHitAction();
                  return;
                }
              }
            }
            triggerNudge();
          });
        }
      });
    }

    function isBattleGuideActive() {
      const guides = getGuidesSeen();
      return !guides.battle || !!replayMode;
    }

    function isClassSkillDemoActive() {
      if (activeClassSkillDemo) return activeClassSkillDemo;
      if (activeGuide === 'classSkill' && activeStepKey === 'skill_class' && activeHeroClassId) {
        return { heroClassId: activeHeroClassId, stage: 'cast' };
      }
      return null;
    }

    function getActiveGuideState() {
      return {
        guide: activeGuide,
        stepKey: activeStepKey,
        guidesSeen: getGuidesSeen(),
        replayMode: !!replayMode,
      };
    }

    function showReplayLevelUpGuide(targetEl, info) {
      if (!els.spotlightGuide || !targetEl || !isElementVisible(targetEl)) return false;
      const curLvl = (info && info.currentLevel) || 1;
      const reqLvl = (info && info.requiredLevel) || 20;
      const curMap = (info && info.currentBiomeName) || 'this map';
      const nextMap = (info && info.nextBiomeName) || 'the next world';
      const nextIcon = (info && info.nextBiomeIcon) || '🗺️';
      activeGuide = 'replayLevelUp';
      activeStepKey = 'replay_level_up';
      activeTargetEl = targetEl;
      activePreferredPlace = 'above';
      activeNoDim = false;
      if (els.sgBadge) els.sgBadge.textContent = `🦉 LEVEL UP TIP · Lv ${curLvl}/${reqLvl}`;
      if (els.sgText) {
        els.sgText.textContent = `Great job! Reach Lv ${reqLvl} to grow bigger & open ${nextIcon} ${nextMap}. Tap Replay to play ${curMap} again!`;
      }
      if (els.sgSkipBtn) els.sgSkipBtn.textContent = 'Got it!';
      if (els.sgSkipAllBtn) els.sgSkipAllBtn.classList.add('hidden');
      els.spotlightGuide.classList.remove('sg-nodim');
      els.spotlightGuide.classList.remove('hidden');
      positionSpotlight();
      if (Audio && Audio.hintChime) Audio.hintChime();
      return true;
    }

    return {
      bindEvents,
      showReplayLevelUpGuide,
      updateSpotlightGuide,
      resolveActiveGuideStep,
      notifyGuideEvent,
      resetGuideSession,
      resetAllGuides,
      skipActiveGuide,
      skipAllGuides,
      markGuideSeen,
      hideSpotlight,
      isSpotlightActive,
      isSpotlightBlockingWorld,
      isKeyAllowedDuringSpotlight,
      isBattleGuideActive,
      isClassSkillDemoActive,
      triggerNudge,
      getActiveGuideState,
      getGuidesSeen,
      getPendingShopGuideStep,
      chooseBestBubblePlacement,
      SHOP_GUIDE_STEPS,
    };
  };
})();
