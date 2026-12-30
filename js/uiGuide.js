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

  const GUIDE_KEYS = ['battle', 'album', 'shop', 'quest', 'classSkill', 'heal'];
  const MAP_SKILL_IDS = ['frost_dash', 'star_whirlwind', 'prism_beam', 'dragon_meteor'];

  function getDefaultGuidesSeen() {
    return {
      battle: false,
      album: false,
      shop: false,
      quest: false,
      classSkill: false,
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
    let rafId = null;
    let nudgeTimer = null;
    let replayBaselineDefeats = null;
    let sessionDismissed = {};

    function getGuidesSeen() {
      const Store = window.StarlightStorage;
      if (!Store || !Store.getSave) return getDefaultGuidesSeen();
      const prof = (Store.getSave().profile || {});
      const g = prof.guidesSeen;
      if (g && typeof g === 'object') {
        const ms = g.mapSkills && typeof g.mapSkills === 'object' ? g.mapSkills : {};
        const mp = g.mapSkillPopups && typeof g.mapSkillPopups === 'object' ? g.mapSkillPopups : {};
        return {
          battle: !!g.battle,
          album: !!g.album,
          shop: !!g.shop,
          quest: !!g.quest,
          classSkill: !!g.classSkill,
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
        album: fallback,
        shop: fallback,
        quest: fallback,
        classSkill: fallback,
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
      if (!GUIDE_KEYS.includes(key)) return;
      if (next[key] && !(opts && opts.force)) return;
      next[key] = true;
      const patch = { guidesSeen: next };
      if (key === 'battle') {
        patch.tutorialDone = true;
        patch.tutorialReplay = false;
      }
      Store.updateSection('profile', patch);
    }

    function resetAllGuides(state) {
      const Store = window.StarlightStorage;
      if (Store && Store.updateSection) {
        Store.updateSection('profile', {
          tutorialDone: false,
          tutorialReplay: true,
          tutorialStep: 0,
          guidesSeen: getDefaultGuidesSeen(),
        });
      }
      replayBaselineDefeats = state && state.hero ? (state.hero.defeatedCount || 0) : null;
      if (state && state.autoRoute) state.autoRoute = null;
      sessionDismissed = {};
      hideSpotlight();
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
      const r = activeTargetEl.getBoundingClientRect();
      const pad = activeNoDim ? 5 : 7;
      const left = Math.max(0, Math.round(r.left - pad));
      const top = Math.max(0, Math.round(r.top - pad));
      const right = Math.min(vw, Math.round(r.right + pad));
      const bottom = Math.min(vh, Math.round(r.bottom + pad));
      const w = Math.max(0, right - left);
      const h = Math.max(0, bottom - top);

      if (!activeNoDim) {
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
      }
      if (els.sgHole) {
        els.sgHole.style.left = `${left}px`;
        els.sgHole.style.top = `${top}px`;
        els.sgHole.style.width = `${w}px`;
        els.sgHole.style.height = `${h}px`;
        const isRound =
          activeTargetEl === els.hitActionBtn ||
          (activeTargetEl.classList && activeTargetEl.classList.contains('skill-orb'));
        els.sgHole.style.borderRadius = isRound ? '50%' : '16px';
      }

      const cx = left + w * 0.5;
      const cy = top + h * 0.5;
      const bubbleEl = els.sgBubble;
      const ptrEl = els.sgPointer;
      const bRect = bubbleEl ? bubbleEl.getBoundingClientRect() : { width: 260, height: 84 };
      const bw = Math.max(180, bRect.width || 260);
      const bh = Math.max(64, bRect.height || 84);
      const gap = 10;
      const ptrOffset = 22;

      // Choose best placement (above, below, left, right) that fits cleanly inside viewport
      let place = 'below';
      if (activeStepKey === 'battle_answer' || activeStepKey === 'battle_block') {
        place = 'above';
      } else if (bottom + ptrOffset + bh + 18 <= vh) {
        place = 'below';
      } else if (top - ptrOffset - bh - 18 >= 0) {
        place = 'above';
      } else if (left - ptrOffset - bw - 18 >= 0) {
        place = 'left';
      } else {
        place = 'right';
      }

      let px = cx;
      let py = top - ptrOffset;
      let bx = cx - bw * 0.5;
      let by = top - ptrOffset - bh - gap;
      let ptrChar = '👇';
      let dirClass = '';

      if (place === 'below') {
        px = cx;
        py = bottom + ptrOffset;
        bx = cx - bw * 0.5;
        by = bottom + ptrOffset + 18;
        ptrChar = '👆';
        dirClass = 'dir-up';
      } else if (place === 'above') {
        px = cx;
        py = Math.max(24, top - ptrOffset);
        bx = cx - bw * 0.5;
        by = top - ptrOffset - bh - 16;
        ptrChar = '👇';
        dirClass = '';
      } else if (place === 'left') {
        px = left - ptrOffset;
        py = cy;
        bx = left - ptrOffset - bw - 16;
        by = cy - bh * 0.5;
        ptrChar = '👉';
        dirClass = 'dir-right';
      } else {
        px = right + ptrOffset;
        py = cy;
        bx = right + ptrOffset + 16;
        by = cy - bh * 0.5;
        ptrChar = '👈';
        dirClass = 'dir-left';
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

      els.spotlightGuide.classList.toggle('sg-nodim', activeNoDim);
      els.spotlightGuide.classList.remove('hidden');

      if (changed && cfg.scrollIntoView && typeof cfg.targetEl.scrollIntoView === 'function') {
        try {
          cfg.targetEl.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        } catch (_) {}
      }

      positionSpotlight();
      if (!rafId) schedulePositionLoop();
    }

    function resolveActiveGuideStep(state) {
      if (!state || !window.StarlightStorage) return null;
      // Pause all onboarding guides during Start Page, Rotate Gate, Co-op, Boss, or Catch-Your-Breath
      if (ctx.isStartPageOpen && ctx.isStartPageOpen()) return null;
      if (ctx.isPortrait && ctx.isPortrait()) return null;
      const Coop = typeof window !== 'undefined' ? window.StarlightCoop : null;
      if (Coop && Coop.isInCoop && Coop.isInCoop()) return null;
      if ((state.catchBreathTimer || 0) > 0) return null;
      const prof = (window.StarlightStorage.getSave().profile || {});
      const isReplay = !!prof.tutorialReplay;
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
      const cardDropOpen = !!(els.cardDropModal && !els.cardDropModal.classList.contains('hidden'));
      const anyModalOpen = !!(ctx.isModalOpen && ctx.isModalOpen());

      // Never overlay on top of the Card Drop celebration flip modal
      if (cardDropOpen) return null;

      // ================= GUIDE 1: FIRST BATTLE =================
      if (!guides.battle) {
        if (isReplay && replayBaselineDefeats === null) {
          replayBaselineDefeats = (state.hero && state.hero.defeatedCount) || 0;
        }
        const baseline = isReplay ? (replayBaselineDefeats || 0) : 0;
        const defeatedNewMob = !!(state.hero && state.hero.defeatedCount > baseline);
        if (defeatedNewMob || state.pendingBlockFinisher || (!isReplay && state.mission && state.mission.phase === 'clue')) {
          replayBaselineDefeats = null;
          markGuideSeen('battle');
          if (ctx.showToast) ctx.showToast('🎉 Awesome! You know how to battle & block!');
          return null;
        }
        if (mathOpen) {
          const target = els.mathAnswersRow || els.mathChoices || els.mathBar || els.mathQuestion;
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
        if (activeCounter) {
          return els.hitActionBtn ? {
            guide: 'battle',
            stepKey: 'battle_block',
            badge: '🛡️ FIRST BATTLE · 4/4',
            text: 'Wait for GOLD, then tap BLOCK!',
            sub: 'Tap when the glowing needle enters the gold zone!',
            targetEl: els.hitActionBtn,
            nodim: true,
          } : null;
        }
        if (charged) {
          const liveLabel = els.hitBtnLabel && els.hitBtnLabel.textContent ? els.hitBtnLabel.textContent.trim() : '';
          const btnVerb = liveLabel || ((charged.hitsTotal - charged.hitsDone) <= 1 ? 'FINISH!' : 'HIT!');
          return els.hitActionBtn ? {
            guide: 'battle',
            stepKey: 'battle_hit',
            badge: '⚔️ FIRST BATTLE · 3/4',
            text: `Nice! Now tap ${btnVerb} to strike!`,
            sub: 'Watch closely — the monster will swing back!',
            targetEl: els.hitActionBtn,
            nodim: true,
          } : null;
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
        if (isReplay && els.sessionsBtn && isElementVisible(els.sessionsBtn)) {
          return {
            guide: 'battle',
            stepKey: 'battle_go',
            badge: '🦉 GUIDED TOUR · 1/4',
            text: 'Tap Maps to pick your next adventure!',
            sub: 'Start a fresh world to replay the full battle tour.',
            targetEl: els.sessionsBtn,
            nodim: true,
          };
        }
        return null;
      }

      // Secondary guides only run out of active battle, math cards, standalone hints, and Boss dodge phases
      const inBossDodge = !!(
        (state.boss && state.boss.alive && (state.boss.counterTurnTimer || 0) > 0) ||
        (Array.isArray(state.hazards) && state.hazards.length > 0)
      );
      const hintOpen = !!(ctx.isHintOpen && ctx.isHintOpen());
      if (inBattle || mathOpen || state.pendingCounterStart || inBossDodge || hintOpen) return null;

      // ================= GUIDE 1B: HEAL SKILL (FIRST TIME HP < 75%) =================
      if (!guides.heal && !sessionDismissed.heal && !anyModalOpen && state.hero) {
        const hpRatio = state.hero.maxHp > 0 ? (state.hero.hp / state.hero.maxHp) : 1;
        const healCd = (state.hero.cooldowns && state.hero.cooldowns.heal) || 0;
        if (hpRatio < 0.75 && healCd <= 0.05 && els.skillHealBtn && isElementVisible(els.skillHealBtn)) {
          const healInfo = Ent && Ent.HEAL_SKILL_INFO ? Ent.HEAL_SKILL_INFO : null;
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

      // ================= GUIDE 1C: HERO CLASS SKILL (MAP 1+) =================
      if (!guides.classSkill && !sessionDismissed.classSkill && !anyModalOpen && state.hero && Ent) {
        const classCd = (state.hero.cooldowns && state.hero.cooldowns.class_skill) || 0;
        if (classCd <= 0.05 && els.skillClassBtn && isElementVisible(els.skillClassBtn)) {
          const hc = Ent.getActiveHeroClass ? Ent.getActiveHeroClass() : { id: 'knight', name: 'Hero' };
          const sk = Ent.getClassSkill ? Ent.getClassSkill(hc.id) : null;
          const skName = (sk && sk.fullName) || 'Hero Skill';
          const skEmoji = (sk && sk.emoji) || '✨';
          const skTip = (sk && (sk.kidTip || sk.desc)) || 'Tap here to test your hero power!';
          return {
            guide: 'classSkill',
            stepKey: 'skill_class',
            badge: `${skEmoji} NEW HERO SKILL!`,
            text: `Tap ${skName} to try your power!`,
            sub: skTip,
            targetEl: els.skillClassBtn,
            nodim: true,
          };
        }
      }

      // ================= GUIDE 1D: NEWLY UNLOCKED MAP SKILLS (MAPS 2-5) =================
      if (!anyModalOpen && state.hero && Ent && Ent.ACTION_SKILLS && Ent.isSkillUnlocked) {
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
          const cd = (state.hero.cooldowns && state.hero.cooldowns[sk.id]) || 0;
          const btn = skillBtnMap[sk.id];
          if (cd <= 0.05 && btn && isElementVisible(btn)) {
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

      // ================= GUIDE 2: FIRST MONSTER CARD ALBUM =================
      if (!guides.album && !sessionDismissed.album && window.StarlightCollection && window.StarlightCollection.getSummary) {
        const stats = window.StarlightCollection.getSummary();
        const equipped = window.StarlightCollection.getEquippedCard ? window.StarlightCollection.getEquippedCard() : null;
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

      // ================= GUIDE 3: FIRST AFFORDABLE COIN SHOP GEAR =================
      if (!guides.shop && !sessionDismissed.shop && window.StarlightShop && window.StarlightShop.getNextEquipment) {
        const nextGear = window.StarlightShop.getNextEquipment(state);
        if (nextGear && nextGear.affordable) {
          if (shopOpen) {
            const buyTarget = els.shopGrid
              ? els.shopGrid.querySelector('[data-guide-target="buy-first-gear"]')
              : null;
            if (buyTarget) {
              return {
                guide: 'shop',
                stepKey: 'shop_buy',
                badge: '🛍️ COIN SHOP',
                text: `Tap to get ${nextGear.name || 'your first gear'}!`,
                sub: 'Watch your hero wear it live in the preview!',
                targetEl: buyTarget,
                scrollIntoView: true,
              };
            }
            return null;
          }
          if (!anyModalOpen && els.shopBtn && isElementVisible(els.shopBtn)) {
            return {
              guide: 'shop',
              stepKey: 'shop_open',
              badge: '🪙 SHOP READY!',
              text: 'Enough coins! Tap here for the Coin Shop!',
              sub: 'Buy new gear and watch your hero power up.',
              targetEl: els.shopBtn,
              nodim: true,
            };
          }
        }
      }

      // ================= GUIDE 4: FIRST CLAIMABLE QUEST REWARD =================
      if (!guides.quest && !sessionDismissed.quest) {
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
        if (wasUnseen) {
          hideSpotlight();
          if (ctx.showToast) ctx.showToast('✨ Lucky Charm equipped! Look beside your hero!');
        }
      } else if (eventName === 'gear_bought') {
        const wasUnseen = !getGuidesSeen().shop;
        markGuideSeen('shop');
        if (wasUnseen) {
          hideSpotlight();
          if (ctx.showToast) ctx.showToast('✨ Awesome new gear! Your hero looks amazing!');
        }
      } else if (eventName === 'quest_claimed') {
        const wasUnseen = !getGuidesSeen().quest;
        markGuideSeen('quest');
        if (wasUnseen) {
          hideSpotlight();
        }
      } else if (eventName === 'class_skill_used') {
        const wasUnseen = !getGuidesSeen().classSkill;
        markGuideSeen('classSkill');
        if (wasUnseen || activeGuide === 'classSkill') {
          hideSpotlight();
          if (wasUnseen && ctx.showToast) ctx.showToast('✨ Nice! Check My Skills in Hero Profile anytime!');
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
      } else if (eventName === 'battle_complete') {
        replayBaselineDefeats = null;
        markGuideSeen('battle');
        if (activeGuide === 'battle') hideSpotlight();
      } else if (eventName === 'album_closed') {
        sessionDismissed.album = true;
        if (activeGuide === 'album') hideSpotlight();
      } else if (eventName === 'shop_closed') {
        sessionDismissed.shop = true;
        if (activeGuide === 'shop') hideSpotlight();
      } else if (eventName === 'quest_closed') {
        sessionDismissed.quest = true;
        if (activeGuide === 'quest') hideSpotlight();
      }
    }

    function isSpotlightBlockingWorld() {
      if (!els.spotlightGuide || els.spotlightGuide.classList.contains('hidden')) return false;
      if (activeNoDim) return false;
      return (
        activeStepKey === 'battle_go' ||
        activeGuide === 'album' ||
        activeGuide === 'shop' ||
        activeGuide === 'quest' ||
        activeGuide === 'classSkill' ||
        activeGuide === 'heal' ||
        activeGuide === 'mapSkill'
      );
    }

    function skipActiveGuide() {
      if (activeGuide === 'mapSkill' && activeStepKey && activeStepKey.startsWith('mapSkill_')) {
        const sid = activeStepKey.slice('mapSkill_'.length);
        markGuideSeen('mapSkill', { skillId: sid });
        sessionDismissed[activeStepKey] = true;
        if (Audio && Audio.hintChime) Audio.hintChime();
      } else if (activeGuide) {
        markGuideSeen(activeGuide);
        if (Audio && Audio.hintChime) Audio.hintChime();
      }
      // Prevent another secondary spotlight from immediately chaining right after Skip
      sessionDismissed.album = true;
      sessionDismissed.shop = true;
      sessionDismissed.quest = true;
      sessionDismissed.classSkill = true;
      sessionDismissed.heal = true;
      MAP_SKILL_IDS.forEach((sid) => { sessionDismissed[`mapSkill_${sid}`] = true; });
      hideSpotlight();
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
            triggerNudge();
          });
        }
      });
    }

    function getActiveGuideState() {
      return {
        guide: activeGuide,
        stepKey: activeStepKey,
        guidesSeen: getGuidesSeen(),
      };
    }

    return {
      bindEvents,
      updateSpotlightGuide,
      resolveActiveGuideStep,
      notifyGuideEvent,
      resetAllGuides,
      skipActiveGuide,
      markGuideSeen,
      hideSpotlight,
      isSpotlightBlockingWorld,
      getActiveGuideState,
      getGuidesSeen,
    };
  };
})();
