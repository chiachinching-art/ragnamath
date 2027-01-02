/* ============================================================================
   js/uiStart.js — Start Page, 3-Slot Profile Picker, New Game Adult Check,
   Picture Guide Book & 7-Step Guided Tutorial Coach
   Part of StarlightUI (loaded before js/ui.js)
   ============================================================================ */
(function () {
  'use strict';

  const parts = (window._StarlightUIParts = window._StarlightUIParts || {});

  const TUTORIAL_STEPS = [
    { text: '🦉 Step 1/7 · Move: tap GO to walk to your quest, or use WASD / Joystick!', target: 'questGoBtn' },
    { text: '⚔️ Step 2/7 · Battle: solve the math spell, then tap STRIKE! / HIT!, BLOCK! in gold, and FINISH!', target: 'hitActionBtn' },
    { text: '🗺️ Step 3/7 · Minimap: this little map shows you, critters and signposts. Tap it for the big map, then tap a place to auto-walk there!', target: 'minimapBtn' },
    { text: '💡 Step 4/7 · Hint: tap HINT during a question or clue for a picture trick. Hints are safe — they only make the fast-answer bonus smaller.', target: 'clueHintBtn', fallback: 'bookBtn' },
    { text: '📖 Step 5/7 · Learn: tap BOOK (or Owl Sage) to learn fact tricks and practise. Faster correct answers earn extra coins, but there is no rush.', target: 'bookBtn' },
    { text: '🛍️ Step 6/7 · Coin Shop: tap your coins to buy gear for the next map. A red ! badge means new gear is affordable!', target: 'shopBtn' },
    { text: '🃏 Step 7/7 · Cards, Stars & Story: monsters drop cards, daily ⭐ treats wait at 1/3/5 spells, and 📜 STORY has Owl & Sparky quests!', target: 'storyQuestBtn' },
  ];

  parts.createStart = function createStart(ctx) {
    const els = ctx.els;
    const Audio = window.StarlightAudio;

    let startAdultChallenge = null;
    let startReadyTimer = null;
    let startHeroAtkTimer = null;
    let startHeroAtkKey = null;
    let activeTutorialHighlightEl = null;

    function escapeStartText(value) {
      return String(value == null ? '' : value).replace(/[&<>"']/g, (c) => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
      }[c]));
    }

    function isStartPageOpen() {
      return !!(els.startPage && !els.startPage.classList.contains('hidden'));
    }

    function syncHeroPortraitArt(opts) {
      const Ent = window.StarlightEntities;
      const Assets = window.StarlightAssets;
      const cls = Ent && Ent.getActiveHeroClass ? Ent.getActiveHeroClass() : null;
      const spriteKey = (cls && cls.sprite) || 'hero_swordsman';
      const url = `./assets/${spriteKey}.webp`;
      if (els.hudHeroPortrait && els.hudHeroPortrait.getAttribute('src') !== url) {
        els.hudHeroPortrait.setAttribute('src', url);
        els.hudHeroPortrait.setAttribute('alt', (cls && cls.name) || 'Hero');
      }
      if (els.startHeroArt) {
        const atkKey = `${spriteKey}_atk`;
        const flashAtk = !!(opts && opts.flashAtk && Assets && Assets.get && Assets.get(atkKey));
        if (flashAtk) {
          if (startHeroAtkTimer) {
            clearTimeout(startHeroAtkTimer);
            startHeroAtkTimer = null;
          }
          startHeroAtkKey = atkKey;
          const atkFlashMs = Math.round(((Ent && Ent.HERO_ATTACK_POSE_DURATION) || 0.62) * 1000);
          els.startHeroArt.setAttribute('src', `./assets/${atkKey}.webp`);
          startHeroAtkTimer = setTimeout(() => {
            startHeroAtkTimer = null;
            startHeroAtkKey = null;
            if (els.startHeroArt) els.startHeroArt.setAttribute('src', url);
          }, atkFlashMs);
        } else if (startHeroAtkTimer && startHeroAtkKey === atkKey) {
          // Keep active _atk flash playing for the current hero across background updateHud ticks
        } else {
          if (startHeroAtkTimer) {
            clearTimeout(startHeroAtkTimer);
            startHeroAtkTimer = null;
            startHeroAtkKey = null;
          }
          if (els.startHeroArt.getAttribute('src') !== url) {
            els.startHeroArt.setAttribute('src', url);
          }
        }
      }
    }

    function renderStartHeroPicker() {
      const Ent = window.StarlightEntities;
      const Store = window.StarlightStorage;
      if (!els.startHeroPickerRow || !Ent || !Array.isArray(Ent.HERO_CLASSES)) return;
      const save = Store && Store.getSave ? Store.getSave() : null;
      const curClassId = (save && save.profile && save.profile.heroClass) || 'knight';
      const activeCls = Ent.getHeroClass ? Ent.getHeroClass(curClassId) : Ent.HERO_CLASSES[0];

      els.startHeroPickerRow.innerHTML = '';
      Ent.HERO_CLASSES.forEach((cls) => {
        const isCurrent = cls.id === curClassId;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `start-hero-btn${isCurrent ? ' active' : ''}`;
        btn.dataset.startHero = cls.id;
        btn.setAttribute('aria-pressed', isCurrent ? 'true' : 'false');
        btn.setAttribute('aria-label', `${cls.name} — ${cls.perkSummary}`);
        btn.title = `${cls.name}: ${cls.perkSummary}`;
        const lazyAttr = cls.sprite === 'hero_swordsman' ? '' : ' loading="lazy"';
        btn.innerHTML = `<img src="./assets/${cls.sprite}.webp" alt=""${lazyAttr} />`;
        btn.addEventListener('click', () => {
          const gs = ctx.getGameState();
          if (Ent.setHeroClass) Ent.setHeroClass(cls.id, gs);
          if (Store && Store.updateSection) {
            Store.updateSection('profile', { heroClass: cls.id, avatar: cls.icon || '⚔️' });
          }
          if (window.StarlightCoop && window.StarlightCoop.refreshLocalProfile) {
            window.StarlightCoop.refreshLocalProfile();
          }
          Audio.hintChime();
          syncHeroPortraitArt({ flashAtk: true });
          renderStartPage({ skipHeroArtSync: true });
        });
        els.startHeroPickerRow.appendChild(btn);
      });

      if (els.startHeroPickerInfo && activeCls) {
        els.startHeroPickerInfo.innerHTML = `${escapeStartText(activeCls.icon)} <strong>${escapeStartText(activeCls.name)}</strong> · ${escapeStartText(activeCls.perkSummary)}`;
      }
    }

    function renderStartPage(opts) {
      const Store = window.StarlightStorage;
      if (!Store || !els.startPage) return;
      if (!(opts && opts.skipHeroArtSync)) syncHeroPortraitArt();
      renderStartHeroPicker();
      const save = Store.getSave();
      const profiles = Store.listProfiles ? Store.listProfiles() : [];
      const active = profiles.find((p) => p.active) || profiles[0] || {};
      const sessions = (save.math && save.math.sessions) || {};
      const biomeId = (save.resume && save.resume.biomeId) || sessions.activeBiome || 'windmill_meadow';
      const biome = window.StarlightBiomes && window.StarlightBiomes.getBiome
        ? window.StarlightBiomes.getBiome(biomeId) : null;
      const multiplier = (save.resume && save.resume.multiplier) || sessions.activeSession || 1;
      const rawMode = (save.resume && save.resume.questMode) || sessions.questMode || 'multiply';
      const mode = rawMode === 'divide' ? '÷' : rawMode === 'add' ? '+Lv' : rawMode === 'sub' ? '−Lv' : '×';
      const stage = save.resume ? ` · Mission ${Math.min(10, (save.resume.stageIndex || 0) + 1)}/10` : '';
      const progress = Store.hasProgress ? Store.hasProgress(save) : !!active.hasProgress;
      const Ent = window.StarlightEntities;
      const curClassId = (save.profile && save.profile.heroClass) || 'knight';
      const activeCls = Ent && Ent.getHeroClass ? Ent.getHeroClass(curClassId) : null;
      const rawName = (save.hero && save.hero.name) || active.name || (activeCls && activeCls.name) || 'Star Knight';
      const name = escapeStartText(rawName);
      const avatar = escapeStartText((save.profile && save.profile.avatar) || active.avatar || '⚔️');
      if (els.startSummary) {
        els.startSummary.innerHTML = progress
          ? `${avatar} <strong>${name}</strong> · Lv ${active.level || 1}<br />${biome ? `${biome.icon} ${escapeStartText(biome.name)}` : '🌻 Windmill Meadow'} · ${mode}${multiplier}${stage}<br /><span style="white-space:nowrap">★ ${active.totalStars || 0} map stars</span> · <span style="white-space:nowrap">🪙 ${active.coins || 0} coins</span> · <span style="white-space:nowrap">⭐ ${active.starCards || 0} Star Cards</span>`
          : `${avatar} <strong>${name}</strong> is ready!<br />🌻 Windmill Meadow · ×1<br />A brand-new adventure is waiting.`;
      }
      if (els.startPinnedStickers && window.StarlightShop && window.StarlightShop.getPinnedStickers) {
        const pinnedIds = window.StarlightShop.getPinnedStickers();
        if (pinnedIds.length > 0) {
          els.startPinnedStickers.innerHTML = pinnedIds
            .map((sid) => {
              const stItem = window.StarlightShop.getItem('sticker', sid);
              return stItem
                ? `<span class="pinned-sticker-chip" title="${escapeStartText(stItem.name)}">${stItem.icon} ${escapeStartText(stItem.name.replace(' Sticker', ''))}</span>`
                : '';
            })
            .join('');
          els.startPinnedStickers.classList.remove('hidden');
        } else {
          els.startPinnedStickers.innerHTML = '';
          els.startPinnedStickers.classList.add('hidden');
        }
      }
      if (els.startContinueBtn && !els.startContinueBtn.disabled) {
        els.startContinueBtn.textContent = progress ? '▶ Continue Adventure' : '▶ Start Adventure';
      }
      if (els.startProfileGrid) {
        const Ent = window.StarlightEntities;
        els.startProfileGrid.innerHTML = '';
        profiles.forEach((profile) => {
          const card = document.createElement('button');
          card.type = 'button';
          card.className = `start-profile-card${profile.active ? ' active' : ''}`;
          card.dataset.startProfile = String(profile.id);
          card.setAttribute('aria-pressed', profile.active ? 'true' : 'false');
          const slotCls = Ent && Ent.getHeroClass ? Ent.getHeroClass(profile.heroClass || 'knight') : null;
          const spriteKey = (slotCls && slotCls.sprite) || 'hero_swordsman';
          const lazyAttr = spriteKey === 'hero_swordsman' ? '' : ' loading="lazy"';
          card.innerHTML = `
            <img class="start-profile-avatar-img" src="./assets/${spriteKey}.webp" alt=""${lazyAttr} />
            <span class="start-profile-name">${escapeStartText(profile.name)}</span>
            <span class="start-profile-meta">${profile.hasProgress ? `Lv ${profile.level} · ★ ${profile.totalStars} map stars` : 'New hero'}</span>`;
          card.addEventListener('click', () => switchStartProfile(profile.id));
          els.startProfileGrid.appendChild(card);
        });
      }
    }

    function waitForStartSessionReady() {
      const Store = window.StarlightStorage;
      if (!Store || !els.startContinueBtn) return;
      if (startReadyTimer) clearInterval(startReadyTimer);
      els.startContinueBtn.disabled = true;
      els.startContinueBtn.textContent = '⏳ Loading Hero…';
      let tries = 0;
      startReadyTimer = setInterval(() => {
        tries += 1;
        const save = Store.getSave();
        const sessions = (save.math && save.math.sessions) || {};
        const gs = ctx.getGameState();
        const activePid = Store.getActiveProfileId ? Store.getActiveProfileId() : null;
        const ready = gs && gs.mission && gs.hero &&
          (activePid == null || gs.profileId === activePid) &&
          gs.biomeId === (sessions.activeBiome || 'windmill_meadow') &&
          gs.mission.multiplier === (sessions.activeSession || 1) &&
          gs.hero.heroClass === ((save.profile && save.profile.heroClass) || 'knight') &&
          gs.hero.level === ((save.hero && save.hero.level) || 1) &&
          gs.hero.coins === ((save.hero && save.hero.coins) || 0);
        if (ready || tries >= 50) {
          clearInterval(startReadyTimer);
          startReadyTimer = null;
          els.startContinueBtn.disabled = false;
          renderStartPage();
        }
      }, 100);
    }

    function switchStartProfile(profileId) {
      const Store = window.StarlightStorage;
      if (!Store || !Store.switchProfile) return;
      if (Store.getActiveProfileId && Store.getActiveProfileId() === profileId) return;
      if (startHeroAtkTimer) {
        clearTimeout(startHeroAtkTimer);
        startHeroAtkTimer = null;
        startHeroAtkKey = null;
      }
      closeStartPanels();
      const curGs = ctx.getGameState ? ctx.getGameState() : null;
      if (curGs && !curGs.devSandboxBoss && window.StarlightEntities) {
        if (window.StarlightEntities.syncHeroToStorage) window.StarlightEntities.syncHeroToStorage(curGs);
        if (Store.hasProgress && Store.hasProgress() && window.StarlightEntities.serializeResume) {
          Store.updateSection('resume', window.StarlightEntities.serializeResume(curGs));
        }
      }
      Store.switchProfile(profileId);
      if (window.StarlightCoop && window.StarlightCoop.refreshLocalProfile) {
        window.StarlightCoop.refreshLocalProfile();
      }
      Audio.hintChime();
      renderStartPage();
      waitForStartSessionReady();
    }

    function closeStartPanels() {
      if (els.startHowPanel) els.startHowPanel.classList.add('hidden');
      if (els.startNewPanel) els.startNewPanel.classList.add('hidden');
      if (els.startNewError) els.startNewError.textContent = '';
      if (els.startAdultInput) els.startAdultInput.value = '';
      startAdultChallenge = null;
    }

    function openStartPage() {
      ctx.closeAllOverlays();
      closeStartPanels();
      renderStartPage();
      if (els.startPage) els.startPage.classList.remove('hidden');
      if (els.hudLayer) els.hudLayer.classList.add('hud-behind-start');
      if (els.startContinueBtn) els.startContinueBtn.focus();
    }

    function closeStartPage() {
      closeStartPanels();
      if (els.startPage) els.startPage.classList.add('hidden');
      if (els.hudLayer) els.hudLayer.classList.remove('hud-behind-start');
    }

    function enterFromStartPage() {
      const Store = window.StarlightStorage;
      const gs = ctx.getGameState ? ctx.getGameState() : null;
      const activePid = Store && Store.getActiveProfileId ? Store.getActiveProfileId() : null;
      if (activePid != null && gs && gs.profileId !== activePid) {
        waitForStartSessionReady();
        return;
      }
      Audio.unlock();
      closeStartPage();
      const save = Store ? Store.getSave() : null;
      const Ent = window.StarlightEntities;
      const cls = Ent && Ent.getHeroClass ? Ent.getHeroClass((save && save.profile && save.profile.heroClass) || 'knight') : null;
      const name = (save && save.hero && save.hero.name) || (cls && cls.name) || 'Star Knight';
      ctx.showToast(`🌟 Welcome, ${name}! Your adventure continues!`);
    }

    function openStartNewGame() {
      const Store = window.StarlightStorage;
      if (!Store) return;
      closeStartPanels();
      const save = Store.getSave();
      const progress = Store.hasProgress ? Store.hasProgress(save) : false;
      if (!progress) {
        enterFromStartPage();
        return;
      }
      const name = (save.hero && save.hero.name) || 'Star Knight';
      const hasPin = !!(window.StarlightParent && window.StarlightParent.hasCustomPin());
      startAdultChallenge = hasPin || !window.StarlightParent
        ? null
        : window.StarlightParent.generateAdultChallenge();
      if (els.startNewWarning) {
        els.startNewWarning.textContent = `This erases only ${name}'s progress, coins, stars and gear. Other player slots stay safe.`;
      }
      if (els.startAdultPrompt) {
        els.startAdultPrompt.textContent = hasPin
          ? 'Grown-up Check: Enter the Parent PIN'
          : (startAdultChallenge ? startAdultChallenge.prompt : 'Grown-up confirmation required');
      }
      if (els.startAdultInput) {
        els.startAdultInput.placeholder = hasPin ? 'Parent PIN' : 'Adult answer';
        els.startAdultInput.maxLength = hasPin ? 4 : 6;
      }
      if (els.startNewPanel) els.startNewPanel.classList.remove('hidden');
      if (els.startAdultInput) els.startAdultInput.focus();
    }

    function confirmStartNewGame() {
      const Store = window.StarlightStorage;
      if (!Store || !els.startAdultInput) return;
      const hasPin = !!(window.StarlightParent && window.StarlightParent.hasCustomPin());
      const ok = hasPin
        ? window.StarlightParent.verifyPin(els.startAdultInput.value)
        : !!(window.StarlightParent && window.StarlightParent.verifyAdultAnswer(startAdultChallenge, els.startAdultInput.value));
      if (!ok) {
        if (els.startNewError) els.startNewError.textContent = hasPin
          ? 'That Parent PIN is not correct. Your game is safe.'
          : 'Check the grown-up answer and try again. Your game is safe.';
        Audio.wrongBonk();
        return;
      }
      Store.resetSave();
      closeStartPanels();
      renderStartPage();
      waitForStartSessionReady();
      ctx.showToast('🌱 New adventure ready! Good luck, hero!');
    }

    /* ---------- Picture Guide Book ---------- */
    function openGuideBook() {
      ctx.closeAllOverlays();
      openStartPage();
      if (els.startHowPanel) els.startHowPanel.classList.remove('hidden');
      Audio.hintChime();
    }

    function guideAction(action) {
      const gs = ctx.getGameState();
      if (isStartPageOpen()) closeStartPage();
      ctx.closeAllOverlays();
      Audio.unlock();
      if (action === 'quest') {
        ctx.holdEncountersAfterModal();
        ctx.showToast('➡️ Here is your green GO button! Tap it anytime to walk to your quest.');
        if (els.questGoBtn) {
          els.questGoBtn.classList.remove('tutorial-highlight');
          void els.questGoBtn.offsetWidth;
          els.questGoBtn.classList.add('tutorial-highlight');
          setTimeout(() => els.questGoBtn && els.questGoBtn.classList.remove('tutorial-highlight'), 1800);
        }
      } else if (action === 'battle') {
        ctx.holdEncountersAfterModal();
        ctx.showToast('⚔️ Walk to a critter or tap FIGHT!, solve the spell, tap STRIKE! / HIT!, BLOCK! in gold, and FINISH! 💡 Hint is safe.');
        if (els.hitActionBtn) {
          els.hitActionBtn.classList.remove('tutorial-highlight');
          void els.hitActionBtn.offsetWidth;
          els.hitActionBtn.classList.add('tutorial-highlight');
          setTimeout(() => els.hitActionBtn && els.hitActionBtn.classList.remove('tutorial-highlight'), 1800);
        }
      } else if (action === 'map') {
        ctx.openBigMapModal();
      } else if (action === 'book') {
        ctx.openSpellbook(gs);
      } else if (action === 'shop') {
        ctx.openShopModal();
      } else if (action === 'cards') {
        ctx.openAlbumModal();
      } else if (action === 'daily') {
        ctx.openDailyModal();
      } else if (action === 'story') {
        ctx.openStoryModal();
      }
    }

    /* ---------- 7-Step Guided Tutorial Coach ---------- */
    function clearTutorialHighlight() {
      document.querySelectorAll('.tutorial-highlight').forEach((el) => {
        el.classList.remove('tutorial-highlight');
      });
      document.querySelectorAll('.tutorial-preview').forEach((el) => {
        el.classList.remove('tutorial-preview');
      });
      activeTutorialHighlightEl = null;
    }

    function finishTutorial() {
      if (window.StarlightStorage) {
        window.StarlightStorage.updateSection('profile', {
          tutorialDone: true,
          tutorialReplay: false,
          tutorialStep: TUTORIAL_STEPS.length,
        });
      }
      clearTutorialHighlight();
      if (els.tutorialCoachBanner) els.tutorialCoachBanner.classList.add('hidden');
      if (els.questGoBtn) els.questGoBtn.classList.remove('hidden');
      if (els.storyQuestBtn) els.storyQuestBtn.classList.remove('hidden');
    }

    function advanceTutorial() {
      const Store = window.StarlightStorage;
      if (!Store) return;
      const prof = Store.getSave().profile || {};
      const next = Math.min(TUTORIAL_STEPS.length, (prof.tutorialStep || 0) + 1);
      if (next >= TUTORIAL_STEPS.length) {
        finishTutorial();
        ctx.showToast('🎉 Guided Tour complete — happy adventuring!');
      } else {
        Store.updateSection('profile', {
          tutorialDone: false,
          tutorialReplay: !!prof.tutorialReplay,
          tutorialStep: next,
        });
        const gs = ctx.getGameState();
        if (gs) updateTutorialCoach(gs);
      }
      Audio.hintChime();
    }

    function updateTutorialCoach(state) {
      if (ctx.updateSpotlightGuide) {
        clearTutorialHighlight();
        if (els.tutorialCoachBanner) els.tutorialCoachBanner.classList.add('hidden');
        ctx.updateSpotlightGuide(state);
        return;
      }
      if (!els.tutorialCoachBanner || !els.tutorialCoachText) return;
      const Store = window.StarlightStorage;
      if (!Store || !state) {
        clearTutorialHighlight();
        els.tutorialCoachBanner.classList.add('hidden');
        return;
      }
      const prof = Store.getSave().profile || { tutorialDone: false, tutorialStep: 0 };
      const charged = window.StarlightEntities && window.StarlightEntities.getChargedMonster(state);
      const inBattleFocus = !!(ctx.isBattleFocusActive && ctx.isBattleFocusActive(state));
      const bossAlive = !!(state.boss && state.boss.alive);
      let step = Math.max(0, Math.min(TUTORIAL_STEPS.length - 1, prof.tutorialStep || 0));
      const hideForBattle = bossAlive || !!charged || (inBattleFocus && step >= 2);
      if (prof.tutorialDone || ctx.isModalOpen() || ctx.isMathActive() || hideForBattle) {
        clearTutorialHighlight();
        els.tutorialCoachBanner.classList.add('hidden');
        return;
      }
      // Gentle auto-advance for the first two action steps; the rest are
      // reading steps the child taps through with Next (or Skip anytime).
      if (!prof.tutorialReplay && step === 0 && (charged || state.hero.defeatedCount > 0 || state.mission.phase === 'clue')) {
        step = 1;
        Store.updateSection('profile', { tutorialStep: 1 });
      }
      if (!prof.tutorialReplay && step === 1 && (state.hero.defeatedCount > 0 || state.mission.phase === 'clue')) {
        step = 2;
        Store.updateSection('profile', { tutorialStep: 2 });
      }
      const current = TUTORIAL_STEPS[step];
      els.tutorialCoachText.textContent = current.text;
      if (els.tutorialCoachNextBtn) {
        els.tutorialCoachNextBtn.textContent =
          step >= TUTORIAL_STEPS.length - 1 ? 'Finish ✓' : 'Next ▶';
      }
      // Step 4 teaches the HINT button: temporarily reveal it with .tutorial-preview
      // during battle phase so every one of the 7 steps highlights a distinct button.
      let target = current.target ? els[current.target] : null;
      const needsHintPreview = current.target === 'clueHintBtn' && target && target.classList.contains('hidden');
      if (needsHintPreview) {
        target.classList.add('tutorial-preview');
      } else if (els.clueHintBtn && els.clueHintBtn.classList.contains('tutorial-preview')) {
        els.clueHintBtn.classList.remove('tutorial-preview');
      }
      if ((!target || (target.classList.contains('hidden') && !target.classList.contains('tutorial-preview')) || target.offsetParent === null) && current.fallback) {
        target = els[current.fallback];
      }
      if (activeTutorialHighlightEl !== target) {
        document.querySelectorAll('.tutorial-highlight').forEach((el) => {
          if (el !== target) el.classList.remove('tutorial-highlight');
        });
        if (target && (!target.classList.contains('hidden') || target.classList.contains('tutorial-preview'))) {
          target.classList.add('tutorial-highlight');
        }
        activeTutorialHighlightEl = target || null;
      }
      els.tutorialCoachBanner.classList.remove('hidden');
    }

    function bindEvents() {
      renderStartPage();
      if (els.startContinueBtn) els.startContinueBtn.addEventListener('click', enterFromStartPage);
      if (els.startFamilyPhotoBtn) {
        els.startFamilyPhotoBtn.addEventListener('click', () => {
          if (window.StarlightCamp && window.StarlightCamp.openFamilyPhotoModal) {
            window.StarlightCamp.openFamilyPhotoModal();
          }
        });
      }
      if (els.startFinisherPreviewBtn) {
        els.startFinisherPreviewBtn.addEventListener('click', () => {
          const Store = window.StarlightStorage;
          const curCls = (Store && Store.getSave().profile && Store.getSave().profile.heroClass) || 'knight';
          if (ctx.openFinisherPreviewModal) ctx.openFinisherPreviewModal(curCls);
        });
      }
      if (els.startNewGameBtn) els.startNewGameBtn.addEventListener('click', openStartNewGame);
      if (els.startHowBtn) {
        els.startHowBtn.addEventListener('click', () => {
          closeStartPanels();
          if (els.startHowPanel) els.startHowPanel.classList.remove('hidden');
          Audio.hintChime();
        });
      }
      if (els.startHowCloseBtn) els.startHowCloseBtn.addEventListener('click', closeStartPanels);
      if (els.startHowDoneBtn) els.startHowDoneBtn.addEventListener('click', enterFromStartPage);
      if (els.startParentBtn) els.startParentBtn.addEventListener('click', () => ctx.openParentModal());
      if (els.startSettingsBtn) els.startSettingsBtn.addEventListener('click', () => ctx.openSettings(ctx.getDevModeEnabled()));
      if (els.startNewCancelBtn) els.startNewCancelBtn.addEventListener('click', closeStartPanels);
      if (els.startNewConfirmBtn) els.startNewConfirmBtn.addEventListener('click', confirmStartNewGame);
      if (els.startAdultInput) {
        els.startAdultInput.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') confirmStartNewGame();
        });
      }
      if (els.openStartPageBtn) els.openStartPageBtn.addEventListener('click', openStartPage);

      if (els.openGuideBtn) els.openGuideBtn.addEventListener('click', openGuideBook);
      document.querySelectorAll('[data-guide-action]').forEach((btn) => {
        btn.addEventListener('click', () => guideAction(btn.dataset.guideAction));
      });

      if (els.replayTutorialBtn) {
        els.replayTutorialBtn.addEventListener('click', () => {
          const gs = ctx.getGameState();
          if (ctx.resetAllGuides) {
            ctx.resetAllGuides(gs);
          } else if (window.StarlightStorage) {
            window.StarlightStorage.updateSection('profile', { tutorialDone: false, tutorialStep: 0, tutorialReplay: true });
          }
          ctx.closeProfileModal();
          ctx.showToast('🦉 Interactive Guide restarted!');
          // Show Step 1 immediately and re-sync on the next animation frame after modal layout settles.
          if (gs) updateTutorialCoach(gs);
          if (typeof requestAnimationFrame === 'function') {
            requestAnimationFrame(() => {
              const cur = ctx.getGameState && ctx.getGameState();
              if (cur) updateTutorialCoach(cur);
            });
          }
        });
      }
      if (els.tutorialCoachNextBtn) {
        els.tutorialCoachNextBtn.addEventListener('click', advanceTutorial);
      }
      if (els.tutorialCoachDismissBtn) {
        els.tutorialCoachDismissBtn.addEventListener('click', () => {
          finishTutorial();
          ctx.showToast('🦉 Tour skipped — replay it anytime from your Hero Profile.');
          Audio.hintChime();
        });
      }
    }

    return {
      TUTORIAL_STEPS,
      isStartPageOpen,
      syncHeroPortraitArt,
      renderStartPage,
      openStartPage,
      closeStartPage,
      openGuideBook,
      guideAction,
      finishTutorial,
      advanceTutorial,
      updateTutorialCoach,
      bindEvents,
    };
  };
})();
