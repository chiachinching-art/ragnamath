/* ============================================================================
   js/ui.js — HUD, Guided Mission Clue Plaque, Standalone & Combat Visual Hints,
   10-Session Campaign Selector, Victory Modal, Numbered Minimap & Spellbook
   ============================================================================ */
window.StarlightUI = (function () {
  'use strict';

  const MathEngine = window.StarlightMath;
  const Audio = window.StarlightAudio;
  const Assets = window.StarlightAssets;
  const World = window.StarlightWorld;

  const SPEED_CRIT_SECONDS = 30; // calm counting time for young kids

  let els = {};
  let activeMath = null;
  let activeSpellTab = 'quick';
  let activeAlbumFilter = 'all';
  let activeSessionsTab = 'muldiv';
  let activeShopGroup = 'gear';
  let activeShopCategory = 'all';
  const SHOP_GROUPS = {
    gear: {
      cats: [
        { id: 'all', label: 'All Gear' },
        { id: 'sword', label: '⚔️ Swords' },
        { id: 'shield', label: '🛡️ Shields' },
        { id: 'boots', label: '👟 Boots' },
        { id: 'armour', label: '🍃 Armour' },
      ],
    },
    style: {
      cats: [
        { id: 'all', label: 'All Style' },
        { id: 'cape', label: '🧥 Capes' },
        { id: 'wing', label: '🪽 Wings' },
        { id: 'hat', label: '👑 Hats' },
      ],
    },
    pets: {
      cats: [
        { id: 'all', label: 'All Pets' },
        { id: 'pet', label: '🐾 Pets' },
        { id: 'sparky', label: '✨ Auras' },
        { id: 'treat', label: '🍪 Treats' },
      ],
    },
    sticker: { cats: [{ id: 'sticker', label: '⭐ Stickers' }] },
    consumable: {
      cats: [
        { id: 'all', label: 'All Helpers' },
        { id: 'consumable', label: '🪄 Wands' },
        { id: 'treat', label: '🍪 Treats' },
      ],
    },
  };
  let practiceState = null;
  let toastTimer = null;
  let resetConfirmTimer = null;
  let resetConfirmArmed = false;
  let activeAdultChallenge = null;
  let startAdultChallenge = null;
  let startReadyTimer = null;
  let onSwitchSessionCb = null;
  let onDebugToggledCb = null;
  let onClassSkillCb = null;
  let onActionSkillCb = null;
  let onHitActionCb = null;
  let onOpenMonsterEncounterCb = null;
  let getGameStateCb = null;
  let lastHudCoins = null;
  let coinPopTimer = null;
  let activeTutorialHighlightEl = null;
  let shopPreviewRaf = 0;
  let shopTestSwingTimer = 0;
  let shopEquipBurst = { timer: 0, target: 'hero', color: '#ffe866', cheer: '' };
  let shopPreviewLastTs = 0;
  let practiceFwRaf = 0;
  let practiceFwTimers = [];
  let devModeEnabled = false;
  let lastVictory = null;
  let returnToVictoryAfter = null;
  let activeCardDrop = null;
  let gearReminderToastItemId = null;
  let pendingSessionSwitch = null;
  const DEV_MODE_KEY = 'starlight_dev_mode_v1';

  function loadDevModeFlag() {
    try {
      return localStorage.getItem(DEV_MODE_KEY) === '1';
    } catch (_) {
      return false;
    }
  }

  function saveDevModeFlag(val) {
    devModeEnabled = !!val;
    try {
      localStorage.setItem(DEV_MODE_KEY, devModeEnabled ? '1' : '0');
    } catch (_) {}
    if (els.devToolsBtn) els.devToolsBtn.classList.toggle('hidden', !devModeEnabled);
    if (els.settingsDevModeToggle) els.settingsDevModeToggle.checked = devModeEnabled;
    if (els.settingsDevOpenWrap) els.settingsDevOpenWrap.classList.toggle('hidden', !devModeEnabled);
  }

  function cacheElements() {
    els = {
      loadingOverlay: document.getElementById('loadingOverlay'),
      loadingBarFill: document.getElementById('loadingBarFill'),
      loadingStatus: document.getElementById('loadingStatus'),
      rotateOverlay: document.getElementById('rotateOverlay'),
      startPage: document.getElementById('startPage'),
      startSummary: document.getElementById('startSummary'),
      startPinnedStickers: document.getElementById('startPinnedStickers'),
      startProfileGrid: document.getElementById('startProfileGrid'),
      startContinueBtn: document.getElementById('startContinueBtn'),
      startNewGameBtn: document.getElementById('startNewGameBtn'),
      startHowBtn: document.getElementById('startHowBtn'),
      startParentBtn: document.getElementById('startParentBtn'),
      startSettingsBtn: document.getElementById('startSettingsBtn'),
      startHowPanel: document.getElementById('startHowPanel'),
      startHowCloseBtn: document.getElementById('startHowCloseBtn'),
      startHowDoneBtn: document.getElementById('startHowDoneBtn'),
      startNewPanel: document.getElementById('startNewPanel'),
      startNewWarning: document.getElementById('startNewWarning'),
      startAdultPrompt: document.getElementById('startAdultPrompt'),
      startAdultInput: document.getElementById('startAdultInput'),
      startNewError: document.getElementById('startNewError'),
      startNewCancelBtn: document.getElementById('startNewCancelBtn'),
      startNewConfirmBtn: document.getElementById('startNewConfirmBtn'),
      openStartPageBtn: document.getElementById('openStartPageBtn'),
      hudLayer: document.getElementById('hudLayer'),

      hudLevelBadge: document.getElementById('hudLevelBadge'),
      hudPortraitBtn: document.getElementById('hudPortraitBtn'),
      hudProfileBtn: document.getElementById('hudProfileBtn'),
      tutorialCoachBanner: document.getElementById('tutorialCoachBanner'),
      tutorialCoachText: document.getElementById('tutorialCoachText'),
      tutorialCoachDismissBtn: document.getElementById('tutorialCoachDismissBtn'),
      tutorialCoachNextBtn: document.getElementById('tutorialCoachNextBtn'),
      profileModal: document.getElementById('profileModal'),
      closeProfileBtn: document.getElementById('closeProfileBtn'),
      profileNameInput: document.getElementById('profileNameInput'),
      profileAvatarRow: document.getElementById('profileAvatarRow'),
      profileLuckyCardBadge: document.getElementById('profileLuckyCardBadge'),
      profilePinnedStickers: document.getElementById('profilePinnedStickers'),
      profileClassGrid: document.getElementById('profileClassGrid'),
      profileSlotsGrid: document.getElementById('profileSlotsGrid'),
      hudHeroPortrait: document.getElementById('hudHeroPortrait'),
      hudLuckyCardBadge: document.getElementById('hudLuckyCardBadge'),
      hudLuckyCardImg: document.getElementById('hudLuckyCardImg'),
      startHeroArt: document.getElementById('startHeroArt'),
      emoteDock: document.getElementById('emoteDock'),
      emoteToggleBtn: document.getElementById('emoteToggleBtn'),
      emoteTray: document.getElementById('emoteTray'),
      emoteStickerBtn: document.getElementById('emoteStickerBtn'),
      bossWarningBanner: document.getElementById('bossWarningBanner'),
      hudTopRight: document.querySelector('.hud-top-right'),
      minimapToggleBtn: document.getElementById('minimapToggleBtn'),
      replayTutorialBtn: document.getElementById('replayTutorialBtn'),
      saveProfileDoneBtn: document.getElementById('saveProfileDoneBtn'),
      heroPortraitWrap: document.querySelector('.hero-portrait-wrap'),
      hudSessionPill: document.getElementById('hudSessionPill'),
      hpBarFill: document.getElementById('hpBarFill'),
      hpBarText: document.getElementById('hpBarText'),
      mpBarFill: document.getElementById('mpBarFill'),
      mpBarText: document.getElementById('mpBarText'),
      xpBarFill: document.getElementById('xpBarFill'),
      hudCoins: document.getElementById('hudCoins'),
      hudStars: document.getElementById('hudStars'),
      shopBtn: document.getElementById('shopBtn'),
      shopAffordableBadge: document.getElementById('shopAffordableBadge'),
      shopModal: document.getElementById('shopModal'),
      closeShopBtn: document.getElementById('closeShopBtn'),
      shopBalancePill: document.getElementById('shopBalancePill'),
      shopPreviewCanvas: document.getElementById('shopPreviewCanvas'),
      shopTestSwingBtn: document.getElementById('shopTestSwingBtn'),
      shopCategoryTabs: document.getElementById('shopCategoryTabs'),
      shopGrid: document.getElementById('shopGrid'),
      shopStickersTray: document.getElementById('shopStickersTray'),
      fiftyFiftyBtn: document.getElementById('fiftyFiftyBtn'),
      fiftyFiftyCount: document.getElementById('fiftyFiftyCount'),
      voiceSpeakBtn: document.getElementById('voiceSpeakBtn'),
      practiceVoiceBtn: document.getElementById('practiceVoiceBtn'),
      settingsVoiceToggle: document.getElementById('settingsVoiceToggle'),
      settingsVoiceLabel: document.getElementById('settingsVoiceLabel'),
      albumBtn: document.getElementById('albumBtn'),
      hudAlbumCount: document.getElementById('hudAlbumCount'),
      albumModal: document.getElementById('albumModal'),
      closeAlbumBtn: document.getElementById('closeAlbumBtn'),
      albumSummaryPill: document.getElementById('albumSummaryPill'),
      albumEquippedBar: document.getElementById('albumEquippedBar'),
      albumFilterTabs: document.getElementById('albumFilterTabs'),
      albumGrid: document.getElementById('albumGrid'),
      openCertificateBtn: document.getElementById('openCertificateBtn'),
      certificateModal: document.getElementById('certificateModal'),
      closeCertificateBtn: document.getElementById('closeCertificateBtn'),
      certNameInput: document.getElementById('certNameInput'),
      printCertBtn: document.getElementById('printCertBtn'),
      downloadCertBtn: document.getElementById('downloadCertBtn'),
      certHeroNameDisplay: document.getElementById('certHeroNameDisplay'),
      certRankDisplay: document.getElementById('certRankDisplay'),
      certStatsRibbon: document.getElementById('certStatsRibbon'),
      certTablesLine: document.getElementById('certTablesLine'),
      certDateDisplay: document.getElementById('certDateDisplay'),
      dailyBtn: document.getElementById('dailyBtn'),
      hudDailyCount: document.getElementById('hudDailyCount'),
      hudGearPill: document.getElementById('hudGearPill'),
      dailyModal: document.getElementById('dailyModal'),
      closeDailyBtn: document.getElementById('closeDailyBtn'),
      dailyQuestTitle: document.getElementById('dailyQuestTitle'),
      dailyQuestDesc: document.getElementById('dailyQuestDesc'),
      dailyStreakPill: document.getElementById('dailyStreakPill'),
      dailyProgressLabel: document.getElementById('dailyProgressLabel'),
      dailyGraceHint: document.getElementById('dailyGraceHint'),
      dailyBarFill: document.getElementById('dailyBarFill'),
      dailyRewardsGrid: document.getElementById('dailyRewardsGrid'),
      claimDailyBtn: document.getElementById('claimDailyBtn'),

      missionSessionTitle: document.getElementById('missionSessionTitle'),
      missionStagePips: document.getElementById('missionStagePips'),
      missionClueText: document.getElementById('missionClueText'),
      clueHintBtn: document.getElementById('clueHintBtn'),
      questGoBtn: document.getElementById('questGoBtn'),
      storyQuestBtn: document.getElementById('storyQuestBtn'),
      storyQuestBadge: document.getElementById('storyQuestBadge'),
      dailyStarsRow: document.getElementById('dailyStarsRow'),
      storyModal: document.getElementById('storyModal'),
      closeStoryBtn: document.getElementById('closeStoryBtn'),
      storyQuestList: document.getElementById('storyQuestList'),
      storyProgressPill: document.getElementById('storyProgressPill'),
      claimStoryBtn: document.getElementById('claimStoryBtn'),
      openGuideBtn: document.getElementById('openGuideBtn'),

      feverBanner: document.getElementById('feverBanner'),
      feverText: document.getElementById('feverText'),
      feverTimerTrack: document.getElementById('feverTimerTrack'),
      feverTimerFill: document.getElementById('feverTimerFill'),

      bossHud: document.getElementById('bossHud'),
      bossName: document.getElementById('bossName'),
      bossShieldTag: document.getElementById('bossShieldTag'),
      bossHpFill: document.getElementById('bossHpFill'),
      bossHpText: document.getElementById('bossHpText'),

      minimapBtn: document.getElementById('minimapBtn'),
      minimapCanvas: document.getElementById('minimapCanvas'),
      minimapLabel: document.getElementById('minimapLabel'),
      bigMapModal: document.getElementById('bigMapModal'),
      closeBigMapBtn: document.getElementById('closeBigMapBtn'),
      bigMapTitle: document.getElementById('bigMapTitle'),
      bigMapClueLine: document.getElementById('bigMapClueLine'),
      bigMapCanvas: document.getElementById('bigMapCanvas'),
      shopLoadoutBar: document.getElementById('shopLoadoutBar'),
      shopSubFilterRow: document.getElementById('shopSubFilterRow'),
      actionSkillsRack: document.getElementById('actionSkillsRack'),
      practiceFiftyFiftyBtn: document.getElementById('practiceFiftyFiftyBtn'),
      practiceFiftyFiftyCount: document.getElementById('practiceFiftyFiftyCount'),
      biomeSelectorRow: document.getElementById('biomeSelectorRow'),
      devToolsBtn: document.getElementById('devToolsBtn'),
      sessionsBtn: document.getElementById('sessionsBtn'),
      bookBtn: document.getElementById('bookBtn'),
      settingsBtn: document.getElementById('settingsBtn'),
      bgmBtn: document.getElementById('bgmBtn'),
      muteBtn: document.getElementById('muteBtn'),
      fullscreenBtn: document.getElementById('fullscreenBtn'),
      toastBanner: document.getElementById('toastBanner'),

      hitActionBtn: document.getElementById('hitActionBtn'),
      hitBtnBadge: document.getElementById('hitBtnBadge'),
      hitBtnEmoji: document.getElementById('hitBtnEmoji'),
      hitBtnLabel: document.getElementById('hitBtnLabel'),
      hitBtnSub: document.getElementById('hitBtnSub'),
      skillClassBtn: document.getElementById('skillClassBtn'),
      classSkillEmoji: document.getElementById('classSkillEmoji'),
      classSkillName: document.getElementById('classSkillName'),
      classSkillSub: document.getElementById('classSkillSub'),
      cdClass: document.getElementById('cdClass'),
      skillHealBtn: document.getElementById('skillHealBtn'),
      cdHeal: document.getElementById('cdHeal'),
      skillFrostBtn: document.getElementById('skillFrostBtn'),
      skillSpinBtn: document.getElementById('skillSpinBtn'),
      skillBeamBtn: document.getElementById('skillBeamBtn'),
      skillMeteorBtn: document.getElementById('skillMeteorBtn'),
      cdFrost: document.getElementById('cdFrost'),
      cdSpin: document.getElementById('cdSpin'),
      cdBeam: document.getElementById('cdBeam'),
      cdMeteor: document.getElementById('cdMeteor'),

      mathOverlayStack: document.getElementById('mathOverlayStack'),
      hintCard: document.getElementById('hintCard'),
      hintOwlBanner: document.getElementById('hintOwlBanner'),
      hintRuleTitle: document.getElementById('hintRuleTitle'),
      hintRuleSubtitle: document.getElementById('hintRuleSubtitle'),
      hintVisual: document.getElementById('hintVisual'),
      hintFooterText: document.getElementById('hintFooterText'),
      closeHintBtn: document.getElementById('closeHintBtn'),

      mathBar: document.getElementById('mathBar'),
      mathSkillBadge: document.getElementById('mathSkillBadge'),
      mathPromptText: document.getElementById('mathPromptText'),
      hintToggleBtn: document.getElementById('hintToggleBtn'),
      cancelMathBtn: document.getElementById('cancelMathBtn'),
      speedCritFill: document.getElementById('speedCritFill'),
      speedCritLabel: document.getElementById('speedCritLabel'),
      mathSubHintLine: document.getElementById('mathSubHintLine'),
      mathFeedbackLine: document.getElementById('mathFeedbackLine'),
      mathAnswersRow: document.getElementById('mathAnswersRow'),

      sessionsModal: document.getElementById('sessionsModal'),
      closeSessionsBtn: document.getElementById('closeSessionsBtn'),
      unlockAllToggle: document.getElementById('unlockAllToggle'),
      sessionsModeTabs: document.getElementById('sessionsModeTabs'),
      sessionsConfirmBar: document.getElementById('sessionsConfirmBar'),
      sessionsConfirmText: document.getElementById('sessionsConfirmText'),
      sessionsConfirmGoBtn: document.getElementById('sessionsConfirmGoBtn'),
      sessionsConfirmCancelBtn: document.getElementById('sessionsConfirmCancelBtn'),
      sessionsGrid: document.getElementById('sessionsGrid'),

      cardDropModal: document.getElementById('cardDropModal'),
      cardDropTitle: document.getElementById('cardDropTitle'),
      cardDropCard: document.getElementById('cardDropCard'),
      cardDropImg: document.getElementById('cardDropImg'),
      cardDropName: document.getElementById('cardDropName'),
      cardDropTag: document.getElementById('cardDropTag'),
      cardDropText: document.getElementById('cardDropText'),
      cardDropAlbumBtn: document.getElementById('cardDropAlbumBtn'),
      cardDropDoneBtn: document.getElementById('cardDropDoneBtn'),
      chestRewardModal: document.getElementById('chestRewardModal'),
      chestRewardText: document.getElementById('chestRewardText'),
      chestRewardDoneBtn: document.getElementById('chestRewardDoneBtn'),
      stageSummaryModal: document.getElementById('stageSummaryModal'),
      stageSummaryBadge: document.getElementById('stageSummaryBadge'),
      stageSummaryTitle: document.getElementById('stageSummaryTitle'),
      stageSummaryStats: document.getElementById('stageSummaryStats'),
      stageSummaryClue: document.getElementById('stageSummaryClue'),
      stageSummaryGoBtn: document.getElementById('stageSummaryGoBtn'),
      stageSummaryExploreBtn: document.getElementById('stageSummaryExploreBtn'),
      victoryModal: document.getElementById('victoryModal'),
      victoryStars: document.getElementById('victoryStars'),
      victoryTitle: document.getElementById('victoryTitle'),
      victorySubtitle: document.getElementById('victorySubtitle'),
      victoryFactsList: document.getElementById('victoryFactsList'),
      victoryRewards: document.getElementById('victoryRewards'),
      victorySummaryGrid: document.getElementById('victorySummaryGrid'),
      victoryGearGoal: document.getElementById('victoryGearGoal'),
      victoryPetEvolution: document.getElementById('victoryPetEvolution'),
      victoryShopBtn: document.getElementById('victoryShopBtn'),
      victoryAlbumBtn: document.getElementById('victoryAlbumBtn'),
      victoryNextBtn: document.getElementById('victoryNextBtn'),
      victoryReplayBtn: document.getElementById('victoryReplayBtn'),
      victoryMapBtn: document.getElementById('victoryMapBtn'),

      spellbookModal: document.getElementById('spellbookModal'),
      closeSpellbookBtn: document.getElementById('closeSpellbookBtn'),
      spellbookGrid: document.getElementById('spellbookGrid'),
      spellbookPracticeAllBtn: document.getElementById('spellbookPracticeAllBtn'),
      weakFactsBanner: document.getElementById('weakFactsBanner'),
      weakFactsChips: document.getElementById('weakFactsChips'),
      practiceWeakBtn: document.getElementById('practiceWeakBtn'),

      practicePanel: document.getElementById('practicePanel'),
      practiceBackBtn: document.getElementById('practiceBackBtn'),
      practiceRuleBadge: document.getElementById('practiceRuleBadge'),
      practiceStepText: document.getElementById('practiceStepText'),
      practiceStarsTrack: document.getElementById('practiceStarsTrack'),
      practiceOwlMascot: document.getElementById('practiceOwlMascot'),
      practiceOwlCheer: document.getElementById('practiceOwlCheer'),
      practiceFireworksCanvas: document.getElementById('practiceFireworksCanvas'),
      practiceCoinsEarned: document.getElementById('practiceCoinsEarned'),
      practiceQuestionCard: document.getElementById('practiceQuestionCard'),
      practicePromptText: document.getElementById('practicePromptText'),
      practiceHintBtn: document.getElementById('practiceHintBtn'),
      practiceHintBox: document.getElementById('practiceHintBox'),
      practiceHintTitle: document.getElementById('practiceHintTitle'),
      practiceHintVisual: document.getElementById('practiceHintVisual'),
      practiceHintFooter: document.getElementById('practiceHintFooter'),
      practiceFeedback: document.getElementById('practiceFeedback'),
      practiceAnswers: document.getElementById('practiceAnswers'),
      practiceSummary: document.getElementById('practiceSummary'),
      summaryStars: document.getElementById('summaryStars'),
      summaryHeadline: document.getElementById('summaryHeadline'),
      summaryDetail: document.getElementById('summaryDetail'),
      practiceAgainBtn: document.getElementById('practiceAgainBtn'),
      practiceDoneBtn: document.getElementById('practiceDoneBtn'),

      settingsModal: document.getElementById('settingsModal'),
      closeSettingsBtn: document.getElementById('closeSettingsBtn'),
      closeSettingsDoneBtn: document.getElementById('closeSettingsDoneBtn'),
      settingsSoundToggle: document.getElementById('settingsSoundToggle'),
      settingsBgmToggle: document.getElementById('settingsBgmToggle'),
      settingsDebugToggle: document.getElementById('settingsDebugToggle'),
      settingsUnlockAllToggle: document.getElementById('settingsUnlockAllToggle'),
      settingsDevModeToggle: document.getElementById('settingsDevModeToggle'),
      settingsDevOpenWrap: document.getElementById('settingsDevOpenWrap'),
      openDevPanelFromSettingsBtn: document.getElementById('openDevPanelFromSettingsBtn'),
      devModal: document.getElementById('devModal'),
      closeDevBtn: document.getElementById('closeDevBtn'),
      closeDevDoneBtn: document.getElementById('closeDevDoneBtn'),
      devStatusPill: document.getElementById('devStatusPill'),
      devAdd100CoinsBtn: document.getElementById('devAdd100CoinsBtn'),
      devAdd500CoinsBtn: document.getElementById('devAdd500CoinsBtn'),
      devAddWandsBtn: document.getElementById('devAddWandsBtn'),
      devOpenShopBtn: document.getElementById('devOpenShopBtn'),
      devUnlockAllShopBtn: document.getElementById('devUnlockAllShopBtn'),
      devResetShopBtn: document.getElementById('devResetShopBtn'),
      devUnlockSkillsToggle: document.getElementById('devUnlockSkillsToggle'),
      devResetCdsBtn: document.getElementById('devResetCdsBtn'),
      devFeverBtn: document.getElementById('devFeverBtn'),
      devFullHealBtn: document.getElementById('devFullHealBtn'),
      devSpawnBossBtn: document.getElementById('devSpawnBossBtn'),
      devClearStageBtn: document.getElementById('devClearStageBtn'),
      devLevelUpBtn: document.getElementById('devLevelUpBtn'),
      devUnlockAllMapsBtn: document.getElementById('devUnlockAllMapsBtn'),
      devUnlockAlbumBtn: document.getElementById('devUnlockAlbumBtn'),
      devCompleteDailyBtn: document.getElementById('devCompleteDailyBtn'),
      devToggleDebugBtn: document.getElementById('devToggleDebugBtn'),
      devGiveStarsBtn: document.getElementById('devGiveStarsBtn'),
      exportSaveFileBtn: document.getElementById('exportSaveFileBtn'),
      importSaveFileBtn: document.getElementById('importSaveFileBtn'),
      importSaveFileInput: document.getElementById('importSaveFileInput'),
      saveCodeInput: document.getElementById('saveCodeInput'),
      copySaveCodeBtn: document.getElementById('copySaveCodeBtn'),
      importSaveCodeBtn: document.getElementById('importSaveCodeBtn'),
      saveStatusText: document.getElementById('saveStatusText'),
      pwaStatusText: document.getElementById('pwaStatusText'),
      pwaInstallBtn: document.getElementById('pwaInstallBtn'),
      resetProgressBtn: document.getElementById('resetProgressBtn'),
      openParentReportBtn: document.getElementById('openParentReportBtn'),
      parentModal: document.getElementById('parentModal'),
      closeParentBtn: document.getElementById('closeParentBtn'),
      parentPinGate: document.getElementById('parentPinGate'),
      parentPinInput: document.getElementById('parentPinInput'),
      parentPinUnlockBtn: document.getElementById('parentPinUnlockBtn'),
      parentForgotPinBtn: document.getElementById('parentForgotPinBtn'),
      parentPinError: document.getElementById('parentPinError'),
      parentSetupGate: document.getElementById('parentSetupGate'),
      parentAdultPrompt: document.getElementById('parentAdultPrompt'),
      parentAdultAnswerInput: document.getElementById('parentAdultAnswerInput'),
      parentSetupPinInput: document.getElementById('parentSetupPinInput'),
      parentSetupUnlockBtn: document.getElementById('parentSetupUnlockBtn'),
      parentSetupError: document.getElementById('parentSetupError'),
      parentDashboard: document.getElementById('parentDashboard'),
      parentLastPlayed: document.getElementById('parentLastPlayed'),
      parentExportBtn: document.getElementById('parentExportBtn'),
      parentKpiGrid: document.getElementById('parentKpiGrid'),
      parentWeakFactsList: document.getElementById('parentWeakFactsList'),
      parentTablesGrid: document.getElementById('parentTablesGrid'),
      parentAddSubRow: document.getElementById('parentAddSubRow'),
      parentNewPinInput: document.getElementById('parentNewPinInput'),
      parentSavePinBtn: document.getElementById('parentSavePinBtn'),
      parentPinSaveStatus: document.getElementById('parentPinSaveStatus'),
    };
  }

  /* ---------- Visual Hint Diagram Renderer (Scaffolded Strategy + Array + Flip Trick) ---------- */
  function appendArrayAndCommutative(container, hint, revealAnswer) {
    if (!hint) return;
    if (hint.array && hint.array.rows >= 2 && hint.array.rows <= 6 && hint.array.cols >= 2 && hint.array.cols <= 9) {
      const wrap = document.createElement('div');
      wrap.className = 'hv-array-wrap';
      let rowsHtml = '';
      for (let r = 0; r < hint.array.rows; r++) {
        let dots = '';
        for (let c = 0; c < hint.array.cols; c++) {
          dots += '<span class="hv-array-dot"></span>';
        }
        const isLast = r === hint.array.rows - 1;
        const cumLabel = !revealAnswer && isLast ? '?' : String((r + 1) * hint.array.cols);
        rowsHtml += `<div class="hv-array-row">${dots}<span class="hv-array-cum">${cumLabel}</span></div>`;
      }
      wrap.innerHTML = `<div class="hv-array-label">${hint.array.rows} rows × ${hint.array.cols}:</div><div class="hv-array-grid">${rowsHtml}</div>`;
      container.appendChild(wrap);
    }
    if (hint.commutativeNote) {
      const note = document.createElement('div');
      note.className = 'hv-commutative-pill';
      note.textContent = hint.commutativeNote;
      container.appendChild(note);
    }
  }

  function renderHintVisual(container, hint, revealAnswer = false) {
    container.innerHTML = '';
    if (!hint) return;
    const ansSlot = revealAnswer ? String(hint.answer) : '?';

    if (hint.type === 'x0') {
      container.innerHTML = `
        <div class="hv-bubble">✨ Empty Basket → <strong>${ansSlot}</strong> ✨</div>
        <div class="hv-tile hv-tile-zero">${ansSlot}</div>
      `;
      return;
    }

    if (hint.type === 'x1') {
      container.innerHTML = `
        <div class="hv-mirror">
          <span class="hv-tile">${hint.n}</span>
          <span>🪞</span>
          <span>→</span>
          <span class="hv-tile" style="background:#fff6be">${ansSlot}</span>
        </div>
      `;
      appendArrayAndCommutative(container, hint, revealAnswer);
      return;
    }

    if (hint.type === 'x2') {
      const apples = '🍎'.repeat(Math.min(10, Math.max(1, hint.n)));
      container.innerHTML = `
        <div class="hv-basket"><div class="hv-basket-icons">${apples}</div><div class="hv-basket-num">${hint.n}</div></div>
        <strong style="font-size:20px">+</strong>
        <div class="hv-basket"><div class="hv-basket-icons">${apples}</div><div class="hv-basket-num">${hint.n}</div></div>
        <strong style="font-size:20px">=</strong>
        <div class="hv-tile" style="background:#ffe787">${ansSlot}</div>
      `;
      appendArrayAndCommutative(container, hint, revealAnswer);
      return;
    }

    if (hint.type === 'x3') {
      const stars = '⭐'.repeat(Math.min(9, Math.max(1, hint.n)));
      container.innerHTML = `
        <div class="hv-star-group"><div class="hv-basket-icons">${stars}</div><div class="hv-basket-num">${hint.n}</div></div>
        <strong>+</strong>
        <div class="hv-star-group"><div class="hv-basket-icons">${stars}</div><div class="hv-basket-num">${hint.n}</div></div>
        <strong>+</strong>
        <div class="hv-star-group"><div class="hv-basket-icons">${stars}</div><div class="hv-basket-num">${hint.n}</div></div>
        <strong>=</strong>
        <div class="hv-tile" style="background:#ffe787">${ansSlot}</div>
      `;
      appendArrayAndCommutative(container, hint, revealAnswer);
      return;
    }

    if (hint.type === 'x5') {
      let html = '';
      hint.steps.forEach((val, idx) => {
        const isLast = idx === hint.steps.length - 1;
        const lbl = !revealAnswer && isLast ? '?' : String(val);
        html += `<div class="hv-hand"><span class="hv-hand-emoji">🖐️</span><span class="hv-hand-count">${lbl}</span></div>`;
      });
      container.innerHTML = html || `<div class="hv-tile">${ansSlot}</div>`;
      appendArrayAndCommutative(container, hint, revealAnswer);
      return;
    }

    if (hint.type === 'x10') {
      container.innerHTML = `
        <div class="hv-tile">${hint.n}</div>
        <strong style="font-size:18px">+</strong>
        <div class="hv-tile hv-tile-zero">0</div>
        <strong style="font-size:18px">→</strong>
        <div class="hv-tile" style="background:#d9f7cb">${ansSlot}</div>
      `;
      appendArrayAndCommutative(container, hint, revealAnswer);
      return;
    }

    if (hint.type === 'x4') {
      container.innerHTML = `
        <div class="hv-tile">${hint.n}</div>
        <span class="hv-jump-pill">×2 double</span>
        <div class="hv-tile" style="background:#ddf2ff">${hint.mid}</div>
        <span class="hv-jump-pill">×2 again!</span>
        <div class="hv-tile" style="background:#ffe787">${ansSlot}</div>
      `;
      appendArrayAndCommutative(container, hint, revealAnswer);
      return;
    }

    if (hint.type === 'split') {
      const clsB = hint.isSub ? 'hv-chunk-sub' : 'hv-chunk-b';
      container.innerHTML = `
        <div class="hv-split-bar">
          <div class="hv-split-chunk hv-chunk-a">${hint.partALabel}</div>
          <div class="hv-split-chunk ${clsB}">${hint.partBLabel}</div>
          <strong style="font-size:18px">=</strong>
          <div class="hv-tile" style="background:#ffe787">${ansSlot}</div>
        </div>
      `;
      appendArrayAndCommutative(container, hint, revealAnswer);
      return;
    }

    if (hint.type === 'division') {
      let groupsHtml = '';
      const maxGroups = Math.min(9, Math.max(1, hint.quotient));
      for (let g = 0; g < maxGroups; g++) {
        groupsHtml += `<div class="hv-div-group"><span class="hv-div-num">${hint.divisor}</span><span class="hv-div-idx">${revealAnswer ? `#${g + 1}` : '★'}</span></div>`;
      }
      container.innerHTML = `
        <div class="hv-div-wrap">
          <div class="hv-div-groups">${groupsHtml}</div>
          <div class="hv-commutative-pill">🔄 ${revealAnswer ? hint.quotient : '?'} × ${hint.divisor} = ${hint.dividend}</div>
        </div>
      `;
      return;
    }

    if (hint.type === 'tenframe') {
      const total = hint.op === '+' ? hint.a + hint.b : hint.a;
      const frames = total > 10 ? 2 : 1;
      let html = '';
      for (let f = 0; f < frames; f++) {
        html += '<div class="hv-tenframe">';
        for (let slot = 0; slot < 10; slot++) {
          const idx = f * 10 + slot;
          let cls = 'hv-dot';
          if (hint.op === '+') {
            if (idx < hint.a) cls += ' a';
            else if (idx < hint.a + hint.b) cls += ' b';
          } else {
            if (idx < hint.a - hint.b) cls += ' a';
            else if (idx < hint.a) cls += ' crossed';
          }
          html += `<span class="${cls}"></span>`;
        }
        html += '</div>';
      }
      html += `<strong style="font-size:18px">=</strong><div class="hv-tile" style="background:#ffe787">${ansSlot}</div>`;
      container.innerHTML = html;
      return;
    }

    if (hint.type === 'numline') {
      let html = `<div class="hv-numline"><span class="hv-tile">${hint.start}</span>`;
      if (hint.tens > 0) {
        html += `<span class="hv-jump-pill">${hint.op}${hint.tens}</span><span class="hv-tile" style="background:#e0f4ff">${hint.mid}</span>`;
      }
      if (hint.ones > 0) {
        html += `<span class="hv-jump-pill">${hint.op}${hint.ones}</span>`;
      }
      html += `<span class="hv-tile" style="background:#ffe787">${ansSlot}</span></div>`;
      container.innerHTML = html;
    }
  }

  function setHintFooterWithReveal(footerEl, hint, revealAnswer, onReveal, suffixText = '') {
    if (!footerEl || !hint) return;
    if (revealAnswer) {
      footerEl.textContent = suffixText ? `${hint.footer}${suffixText}` : hint.footer;
      return;
    }
    const baseText = hint.scaffoldFooter || 'Use the visual trick above to figure it out!';
    footerEl.innerHTML = '';
    const span = document.createElement('span');
    span.textContent = baseText;
    footerEl.appendChild(span);
    if (typeof onReveal === 'function') {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'hint-reveal-btn';
      btn.textContent = '👀 Show Answer';
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        onReveal();
      });
      footerEl.appendChild(btn);
    }
  }

  /* ---------- Standalone Owl Sage Hint (For Clue Plaque & Wrong-Zone Blocks) ---------- */
  function showStandaloneHint(problem, owlBannerText, revealAnswer = false) {
    if (!problem || !problem.hint) return;
    if (activeMath) closeMathChallenge(true);

    const h = problem.hint;
    if (owlBannerText) {
      els.hintOwlBanner.textContent = owlBannerText;
      els.hintOwlBanner.classList.remove('hidden');
    } else {
      els.hintOwlBanner.classList.add('hidden');
    }
    els.hintRuleTitle.textContent = h.title;
    els.hintRuleSubtitle.textContent = h.subtitle;
    renderHintVisual(els.hintVisual, h, revealAnswer);
    setHintFooterWithReveal(
      els.hintFooterText,
      h,
      revealAnswer,
      () => showStandaloneHint(problem, owlBannerText, true),
      `  →  Walk to Signpost #${problem.answer}!`
    );

    els.mathBar.classList.add('hidden');
    els.hintCard.classList.remove('hidden');
    els.mathOverlayStack.classList.remove('hidden');
    els.hudLayer.classList.add('hint-open');
    Audio.hintChime();
  }

  function hideStandaloneHint() {
    els.hintCard.classList.add('hidden');
    els.hintOwlBanner.classList.add('hidden');
    els.hudLayer.classList.remove('hint-open');
    if (!activeMath) {
      els.mathOverlayStack.classList.add('hidden');
    }
  }

  /* ---------- Bullet-Time Combat / Chest Math Bar ---------- */
  function openMathChallenge(opts) {
    const problem = opts.problem || MathEngine.generateProblem(opts.forcedRuleId);
    activeMath = {
      context: opts.context || 'skill',
      skillType: opts.skillType || 'strike',
      problem,
      critTimer: SPEED_CRIT_SECONDS,
      usedHint: false,
      hintRevealed: false,
      wrongAttempts: 0,
      guessCooldown: 0,
      onSuccess: opts.onSuccess,
      onWrong: opts.onWrong,
      onCancel: opts.onCancel,
    };

    const badgeMap = {
      encounter: { text: opts.badgeText || '⚔️ HOW MANY HITS?', cls: 'badge-bash' },
      heal: { text: '✚ MEADOW HEAL', cls: 'badge-heal' },
      chest: { text: '🧰 CHEST LOCK', cls: 'badge-chest' },
      boss: { text: opts.badgeText || '👑 BOSS HITS!', cls: 'badge-boss' },
    };
    const b = badgeMap[opts.badgeKey || opts.skillType] || badgeMap.encounter;
    els.mathSkillBadge.textContent = b.text;
    els.mathSkillBadge.className = `math-skill-badge ${b.cls}`;
    els.mathPromptText.textContent = problem.prompt;
    if (opts.subHintText) {
      els.mathSubHintLine.textContent = problem.isWeakReview
        ? `🌟 Practice Boost! ${opts.subHintText}`
        : opts.subHintText;
      els.mathSubHintLine.classList.remove('hidden');
    } else if (problem.isWeakReview) {
      els.mathSubHintLine.textContent = '🌟 Practice Boost! You saw this fact earlier — you’ve got this!';
      els.mathSubHintLine.classList.remove('hidden');
    } else {
      els.mathSubHintLine.classList.add('hidden');
    }
    els.mathFeedbackLine.classList.add('hidden');
    els.hintOwlBanner.classList.add('hidden');
    els.hintCard.classList.add('hidden');
    els.mathBar.classList.remove('hidden');

    const buttons = els.mathAnswersRow.querySelectorAll('.answer-btn');
    buttons.forEach((btn, i) => {
      btn.classList.remove('wrong-picked', 'think-pause');
      const hasChoice = i < problem.choices.length;
      btn.classList.toggle('hidden', !hasChoice);
      btn.disabled = !hasChoice;
      const valEl = btn.querySelector('.ans-val');
      if (valEl && hasChoice) valEl.textContent = problem.choices[i];
    });

    updateSpeedCritBar();
    updateFiftyFiftyButton();
    if (els.voiceSpeakBtn && window.StarlightVoice) {
      els.voiceSpeakBtn.classList.toggle('hidden', !window.StarlightVoice.isSupported());
      els.voiceSpeakBtn.classList.toggle('voice-on', window.StarlightVoice.isEnabled());
    }
    els.hudLayer.classList.add('math-active');
    els.mathOverlayStack.classList.remove('hidden');
    Audio.skillOpen();
    if (window.StarlightVoice && window.StarlightVoice.isEnabled()) {
      window.StarlightVoice.speakProblem(problem);
    }
  }

  function updateFiftyFiftyButton() {
    if (!els.fiftyFiftyBtn || !window.StarlightShop) return;
    const count = window.StarlightShop.getFiftyFiftyCount();
    if (els.fiftyFiftyCount) els.fiftyFiftyCount.textContent = String(count);
    const usedHere = !!(activeMath && activeMath.usedFiftyFifty);
    els.fiftyFiftyBtn.classList.toggle('hidden', count <= 0 && !usedHere);
    els.fiftyFiftyBtn.disabled = count <= 0 || usedHere;
  }

  function triggerFiftyFifty() {
    if (!activeMath || activeMath.usedFiftyFifty || !window.StarlightShop) return;
    const buttons = Array.from(els.mathAnswersRow.querySelectorAll('.answer-btn'));
    const wrongCandidates = buttons.filter((btn, i) => {
      return !btn.disabled && activeMath.problem.choices[i] !== activeMath.problem.answer;
    });
    if (wrongCandidates.length === 0) return;
    if (!window.StarlightShop.useFiftyFifty()) return;

    activeMath.usedFiftyFifty = true;
    const toHide = Math.min(2, Math.max(1, wrongCandidates.length - 1));
    for (let k = 0; k < toHide; k++) {
      const rIdx = Math.floor(Math.random() * wrongCandidates.length);
      const pick = wrongCandidates.splice(rIdx, 1)[0];
      pick.classList.add('wrong-picked');
      pick.disabled = true;
    }
    els.mathFeedbackLine.textContent = toHide > 1
      ? '🪄 50/50 Star Wand hid two wrong choices!'
      : '🪄 50/50 Star Wand hid one wrong choice!';
    els.mathFeedbackLine.classList.remove('hidden');
    Audio.hintChime();
    updateFiftyFiftyButton();
  }

  function closeMathChallenge(cancelled = false) {
    if (!activeMath) {
      hideStandaloneHint();
      return;
    }
    const cb = activeMath.onCancel;
    activeMath = null;
    els.hudLayer.classList.remove('math-active');
    els.mathBar.classList.add('hidden');
    els.hintCard.classList.add('hidden');
    els.mathOverlayStack.classList.add('hidden');
    if (window.StarlightVoice) window.StarlightVoice.stop();
    if (cancelled && cb) cb();
  }

  function showMathHint(revealAnswer = false) {
    if (!activeMath) return;
    activeMath.usedHint = true;
    if (revealAnswer) activeMath.hintRevealed = true;
    const h = activeMath.problem.hint;
    els.hintOwlBanner.classList.add('hidden');
    els.hintRuleTitle.textContent = h.title;
    els.hintRuleSubtitle.textContent = h.subtitle;
    renderHintVisual(els.hintVisual, h, !!activeMath.hintRevealed);
    setHintFooterWithReveal(els.hintFooterText, h, !!activeMath.hintRevealed, () => showMathHint(true));
    els.hintCard.classList.remove('hidden');
    updateSpeedCritBar();
    Audio.hintChime();
  }

  function toggleMathHint() {
    if (activeMath) {
      if (els.hintCard.classList.contains('hidden')) showMathHint(false);
      else els.hintCard.classList.add('hidden');
      return;
    }
    // If no combat bar is open, H key toggles Owl Sage's hint for the active Mission Clue!
    const gs = getGameStateCb ? getGameStateCb() : null;
    if (gs && gs.mission && gs.mission.phase === 'clue' && gs.mission.activeClue) {
      if (els.hintCard.classList.contains('hidden')) {
        showStandaloneHint(gs.mission.activeClue, `🦉 Clue Helper: Find Signpost for ${gs.mission.activeClue.prompt}`, false);
      } else {
        hideStandaloneHint();
      }
    }
  }

  function handleAnswerPick(idx) {
    if (!activeMath) return;
    if (activeMath.guessCooldown > 0) return;
    const problem = activeMath.problem;
    if (idx < 0 || idx >= problem.choices.length) return;
    const picked = problem.choices[idx];
    const buttons = els.mathAnswersRow.querySelectorAll('.answer-btn');

    if (picked === problem.answer) {
      const elapsedSeconds = Math.max(0, SPEED_CRIT_SECONDS - activeMath.critTimer);
      const coinBonus = window.StarlightEntities && window.StarlightEntities.calculateAnswerCoinBonus
        ? window.StarlightEntities.calculateAnswerCoinBonus(elapsedSeconds, {
            usedHint: activeMath.usedHint,
            wrongAttempts: activeMath.wrongAttempts,
          })
        : 0;
      const speedCrit = coinBonus >= 3 && !activeMath.usedHint && activeMath.wrongAttempts === 0;
      const answerMeta = {
        speedCrit,
        coinBonus,
        elapsedSeconds,
        usedHint: !!activeMath.usedHint,
        hintRevealed: !!activeMath.hintRevealed,
        wrongAttempts: activeMath.wrongAttempts,
        fast: elapsedSeconds <= 8 && !activeMath.usedHint && activeMath.wrongAttempts === 0,
      };
      if (Audio.answerCorrect) Audio.answerCorrect();
      else Audio.coin();
      MathEngine.recordResult(problem.ruleId, true, activeMath.usedHint || activeMath.wrongAttempts > 0, problem);
      if (window.StarlightDaily) {
        const dRes = window.StarlightDaily.recordMathSolve(1);
        if (dRes.justCompleted) {
          showToast('🎁 Daily Quest Complete! Tap 🎯 to claim your chosen reward!');
        } else if (dRes.graceUsed) {
          showToast(`🛡️ Grace Day kept your ${dRes.streak}-day streak alive!`);
        }
      }
      const cb = activeMath.onSuccess;
      const skillType = activeMath.skillType;
      activeMath = null;
      els.hudLayer.classList.remove('math-active');
      els.mathBar.classList.add('hidden');
      els.hintCard.classList.add('hidden');
      els.mathOverlayStack.classList.add('hidden');
      if (cb) cb(Object.assign({}, answerMeta, { skillType, problem }));
    } else {
      activeMath.wrongAttempts += 1;
      activeMath.critTimer = 0; // Guessing wrong cancels Speed Crit so thinking beats mashing!
      activeMath.guessCooldown = 0.75; // Gentle think-pause before next try
      MathEngine.recordResult(problem.ruleId, false, activeMath.usedHint, problem);
      if (activeMath.onWrong) activeMath.onWrong();
      const gsWrong = getGameStateCb ? getGameStateCb() : null;
      if (gsWrong && window.StarlightEntities && window.StarlightEntities.triggerHeroEmote) {
        window.StarlightEntities.triggerHeroEmote(gsWrong, '💧', 2.5);
      }
      Audio.wrongBonk();
      if (buttons[idx]) {
        buttons[idx].classList.add('wrong-picked');
        buttons[idx].disabled = true;
      }
      buttons.forEach((btn) => {
        if (!btn.disabled) btn.classList.add('think-pause');
      });
      els.mathBar.classList.remove('shake');
      void els.mathBar.offsetWidth;
      els.mathBar.classList.add('shake');
      els.mathFeedbackLine.textContent = '🦉 Nice try! Look at the visual trick above, then try again!';
      els.mathFeedbackLine.classList.remove('hidden');
      updateSpeedCritBar();
      // Gently open Step 1 visual trick (without spoiling the answer!) to coach understanding
      if (els.hintCard.classList.contains('hidden')) {
        showMathHint(false);
      }
    }
  }

  function updateSpeedCritBar() {
    if (!activeMath) return;
    const pct = Math.max(0, (activeMath.critTimer / SPEED_CRIT_SECONDS) * 100);
    els.speedCritFill.style.width = `${pct.toFixed(1)}%`;
    const elapsedSeconds = Math.max(0, SPEED_CRIT_SECONDS - activeMath.critTimer);
    const coinBonus = window.StarlightEntities && window.StarlightEntities.calculateAnswerCoinBonus
      ? window.StarlightEntities.calculateAnswerCoinBonus(elapsedSeconds, {
          usedHint: activeMath.usedHint,
          wrongAttempts: activeMath.wrongAttempts,
        })
      : 0;
    if (activeMath.wrongAttempts > 0) {
      els.speedCritLabel.textContent = '🦉 TAKE YOUR TIME · NORMAL COINS';
      els.speedCritFill.style.width = '0%';
    } else if (activeMath.usedHint) {
      els.speedCritLabel.textContent = `🦉 HINT ON · +${coinBonus} BONUS COIN`;
    } else if (coinBonus > 0) {
      els.speedCritLabel.textContent = `⚡ FAST ANSWER · +${coinBonus} BONUS COINS`;
    } else {
      els.speedCritLabel.textContent = '✨ NORMAL COINS (NO RUSH!)';
    }
  }

  function tickMathTimer(rawDt) {
    if (!activeMath) return;
    if (activeMath.guessCooldown > 0) {
      activeMath.guessCooldown = Math.max(0, activeMath.guessCooldown - rawDt);
      if (activeMath.guessCooldown <= 0 && els.mathAnswersRow) {
        els.mathAnswersRow.querySelectorAll('.answer-btn.think-pause').forEach((btn) => {
          btn.classList.remove('think-pause');
        });
      }
    }
    if (activeMath.critTimer > 0) {
      activeMath.critTimer = Math.max(0, activeMath.critTimer - rawDt);
      updateSpeedCritBar();
    }
  }

  function hideSessionsConfirm() {
    pendingSessionSwitch = null;
    if (els.sessionsConfirmBar) els.sessionsConfirmBar.classList.add('hidden');
  }

  function formatQuestModeLabel(mode) {
    if (mode === 'divide') return 'Division (÷)';
    if (mode === 'add') return 'Addition (+)';
    if (mode === 'sub') return 'Subtraction (−)';
    return 'Multiplication (×)';
  }

  function requestSessionSwitch(multiplier, biomeId, questMode) {
    const targetMode = questMode || (MathEngine.getQuestMode ? MathEngine.getQuestMode() : 'multiply');
    const gs = getGameStateCb ? getGameStateCb() : null;
    const midRunModeChange = !!(
      gs &&
      gs.mission &&
      gs.mission.phase !== 'victory' &&
      gs.mission.stageIndex >= 1 &&
      targetMode !== gs.mission.questMode
    );
    if (midRunModeChange && els.sessionsConfirmBar && els.sessionsConfirmText) {
      pendingSessionSwitch = { multiplier, biomeId: biomeId || null, questMode: targetMode };
      els.sessionsConfirmText.textContent = `⚠️ You're on Stage ${gs.mission.stageIndex + 1}/5 of ${formatQuestModeLabel(gs.mission.questMode)}. Switching to ${formatQuestModeLabel(targetMode)} starts a fresh quest!`;
      els.sessionsConfirmBar.classList.remove('hidden');
      Audio.hintChime();
      return;
    }
    hideSessionsConfirm();
    closeSessionsModal();
    if (onSwitchSessionCb) onSwitchSessionCb(multiplier, biomeId || null, targetMode);
  }

  /* ---------- 10-Session Multiplier / Add-Sub Selector Modal ---------- */
  function openSessionsModal() {
    closeAllOverlays();
    hideSessionsConfirm();
    const curMode = MathEngine.getQuestMode ? MathEngine.getQuestMode() : 'multiply';
    activeSessionsTab = curMode === 'add' ? 'add' : curMode === 'sub' ? 'sub' : 'muldiv';
    renderSessionsGrid();
    els.sessionsModal.classList.remove('hidden');
    Audio.hintChime();
  }

  function closeSessionsModal() {
    hideSessionsConfirm();
    els.sessionsModal.classList.add('hidden');
  }

  function renderSessionsGrid() {
    const prog = MathEngine.getSessionProgress();
    els.unlockAllToggle.checked = !!prog.unlockAll;
    els.settingsUnlockAllToggle.checked = !!prog.unlockAll;

    // Render World Biomes selector bar
    if (els.biomeSelectorRow && window.StarlightBiomes) {
      const activeBiomeId = prog.activeBiome || 'windmill_meadow';
      els.biomeSelectorRow.innerHTML = '';
      window.StarlightBiomes.getBiomeList().forEach((b) => {
        const isCurrent = b.id === activeBiomeId;
        const unlocked = MathEngine.isBiomeUnlocked ? MathEngine.isBiomeUnlocked(b) : true;
        const reqStars = b.unlockStars != null ? b.unlockStars : 0;
        const gearTip = window.StarlightShop && window.StarlightShop.getRecommendedGear ? window.StarlightShop.getRecommendedGear(b).label : '';
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `biome-pill-btn${isCurrent ? ' active' : ''}${unlocked ? '' : ' locked'}`;
        btn.dataset.biomeId = b.id;
        btn.title = unlocked ? gearTip : `Locked — earn ${reqStars} total mastery stars to unlock ${b.name}.`;
        btn.disabled = !unlocked;
        btn.innerHTML = `
          <span class="biome-pill-icon">${unlocked ? b.icon : '🔒'}</span>
          <span class="biome-pill-info">
            <span class="biome-pill-name">${b.name}</span>
            <span class="biome-pill-sub">Map ${b.order} · ×${b.recommendedMultiplier} Focus${b.recommendedGearTier ? ` · Gear Tier ${b.recommendedGearTier} tip` : ''}</span>
          </span>
          <span class="biome-pill-tag">${isCurrent ? 'HERE' : unlocked ? 'GO ▶' : `⭐ ${reqStars} stars`}</span>
        `;
        if (unlocked) {
          btn.addEventListener('click', () => {
            const wantMode =
              activeSessionsTab === 'add' || activeSessionsTab === 'sub'
                ? activeSessionsTab
                : prog.questMode === 'divide' &&
                  MathEngine.isDivisionUnlocked &&
                  MathEngine.isDivisionUnlocked(b.recommendedMultiplier)
                ? 'divide'
                : 'multiply';
            const targetMult =
              wantMode === 'add' || wantMode === 'sub'
                ? prog.activeSession
                : b.recommendedMultiplier;
            requestSessionSwitch(targetMult, b.id, wantMode);
          });
        }
        els.biomeSelectorRow.appendChild(btn);
      });
    }

    if (els.sessionsModeTabs) {
      els.sessionsModeTabs.querySelectorAll('.sessions-mode-tab').forEach((tabBtn) => {
        const isOn = tabBtn.dataset.questTab === activeSessionsTab;
        tabBtn.classList.toggle('active', isOn);
        tabBtn.setAttribute('aria-selected', isOn ? 'true' : 'false');
      });
    }

    els.sessionsGrid.innerHTML = '';

    if ((activeSessionsTab === 'add' || activeSessionsTab === 'sub') && MathEngine.ADDSUB_LEVELS) {
      const modeKey = activeSessionsTab;
      const sym = modeKey === 'add' ? '+' : '−';
      const asProg = MathEngine.getAddSubProgress ? MathEngine.getAddSubProgress(modeKey) : { unlockedMax: 1, starsBySession: {} };
      MathEngine.ADDSUB_LEVELS.forEach((lv) => {
        const unlocked = MathEngine.isAddSubLevelUnlocked ? MathEngine.isAddSubLevelUnlocked(modeKey, lv.level) : true;
        const isActive = prog.activeSession === lv.level && prog.questMode === modeKey;
        const earned = (asProg.starsBySession && asProg.starsBySession[lv.level]) || 0;
        let starsHtml = '';
        for (let s = 1; s <= 3; s++) starsHtml += `<span class="${s <= earned ? 'star-on' : ''}">★</span>`;
        const card = document.createElement('div');
        card.className = `session-card${isActive ? ' active' : ''}${unlocked ? '' : ' locked'}`;
        card.innerHTML = `
          <button type="button" class="session-main-btn" data-addsub-mode="${modeKey}" data-addsub-level="${lv.level}" ${unlocked ? '' : 'disabled'}>
            <span style="font-size:24px">${unlocked ? lv.icon : '🔒'}</span>
            <span class="session-card-mult">${sym} Lv ${lv.level}</span>
            <span class="session-card-name">${lv.title}</span>
            <span class="session-card-stars">${starsHtml}</span>
            <span class="session-card-tag">${isActive ? `PLAYING ${sym}` : unlocked ? `PLAY ${sym} ▶` : `Clear ${sym} Lv ${lv.level - 1}`}</span>
          </button>
        `;
        const mainBtn = card.querySelector('.session-main-btn');
        if (unlocked && mainBtn) {
          mainBtn.addEventListener('click', () => {
            requestSessionSwitch(lv.level, null, modeKey);
          });
        }
        els.sessionsGrid.appendChild(card);
      });
      return;
    }

    MathEngine.SESSIONS.forEach((sess) => {
      const unlocked = MathEngine.isSessionUnlocked(sess.multiplier);
      const isActive = prog.activeSession === sess.multiplier && prog.questMode === 'multiply';
      const isDivActive = prog.activeSession === sess.multiplier && prog.questMode === 'divide';
      const divUnlocked = MathEngine.isDivisionUnlocked && MathEngine.isDivisionUnlocked(sess.multiplier);
      const earned = prog.starsBySession[sess.multiplier] || 0;

      let starsHtml = '';
      for (let s = 1; s <= 3; s++) {
        starsHtml += `<span class="${s <= earned ? 'star-on' : ''}">★</span>`;
      }

      const card = document.createElement('div');
      card.className = `session-card${isActive || isDivActive ? ' active' : ''}${unlocked ? '' : ' locked'}`;
      card.innerHTML = `
        <button type="button" class="session-main-btn" ${unlocked ? '' : 'disabled'}>
          <span style="font-size:24px">${unlocked ? sess.icon : '🔒'}</span>
          <span class="session-card-mult">×${sess.multiplier}</span>
          <span class="session-card-name">${sess.title.replace(/^×\d+\s*/, '')}</span>
          <span class="session-card-stars">${starsHtml}</span>
          <span class="session-card-tag">${isActive ? 'PLAYING ×' : unlocked ? 'PLAY × ▶' : `Clear ×${sess.multiplier - 1}`}</span>
        </button>
        <button type="button" class="session-div-btn${isDivActive ? ' active' : ''}" data-div-mult="${sess.multiplier}" ${divUnlocked ? '' : 'disabled'}>
          ${isDivActive ? `🔄 PLAYING ÷${sess.multiplier}` : divUnlocked ? `🔄 ÷${sess.multiplier} Reverse` : `🔒 ÷${sess.multiplier} (Master ×${sess.multiplier})`}
        </button>
      `;
      const mainBtn = card.querySelector('.session-main-btn');
      if (unlocked && mainBtn) {
        mainBtn.addEventListener('click', () => {
          requestSessionSwitch(sess.multiplier, null, 'multiply');
        });
      }
      const divBtn = card.querySelector('.session-div-btn');
      if (divUnlocked && divBtn) {
        divBtn.addEventListener('click', () => {
          requestSessionSwitch(sess.multiplier, null, 'divide');
        });
      }
      els.sessionsGrid.appendChild(card);
    });
  }

  function openChestRewardModal(reward) {
    if (!els.chestRewardModal || !reward) return;
    const bits = [`🪙 +${reward.coins} coins`, `⭐ +${reward.starCards} Star Card`, `✨ +${reward.xp} XP`];
    if (reward.heal > 0) bits.push(`🍎 +${reward.heal} HP`);
    if (reward.speedCrit) bits.push('⚡ Speed Crit bonus included');
    if (reward.fever) bits.push('🌈 Fever double coins included');
    els.chestRewardText.textContent = bits.join(' · ');
    els.chestRewardModal.classList.remove('hidden');
  }
  function closeChestRewardModal() {
    if (els.chestRewardModal) els.chestRewardModal.classList.add('hidden');
  }

  /* ---------- Stage Clear Summary Modal (Stages 1–4) ---------- */
  function openStageSummaryModal(summary) {
    if (!els.stageSummaryModal || !summary) return false;
    if (els.stageSummaryBadge) {
      els.stageSummaryBadge.textContent = `🎉 STAGE ${summary.stageNumber}/${summary.totalStages || 5} CLEAR!`;
    }
    if (els.stageSummaryTitle) {
      els.stageSummaryTitle.textContent =
        summary.stageNumber >= 4 ? 'Boss Gate Ahead!' : 'Awesome Job, Hero!';
    }
    if (els.stageSummaryStats) {
      const critters = Number(summary.critters) || 0;
      const coins = Number(summary.coins) || 0;
      const cards = Number(summary.cards) || 0;
      els.stageSummaryStats.innerHTML = `
        <div class="stage-stat-pill">
          <span class="stage-stat-val">⚔️ ${critters}</span>
          <span class="stage-stat-lbl">Critter${critters === 1 ? '' : 's'} Cleared</span>
        </div>
        <div class="stage-stat-pill">
          <span class="stage-stat-val">🪙 +${coins}</span>
          <span class="stage-stat-lbl">Stage Coins</span>
        </div>
        <div class="stage-stat-pill">
          <span class="stage-stat-val">🃏 ${cards}</span>
          <span class="stage-stat-lbl">Card${cards === 1 ? '' : 's'} Found</span>
        </div>
      `;
    }
    if (els.stageSummaryClue) {
      els.stageSummaryClue.textContent = `🧭 Next Clue: Walk to Signpost for ${summary.cluePrompt || '?'}`;
    }
    els.stageSummaryModal.classList.remove('hidden');
    return true;
  }

  function closeStageSummaryModal(goNext) {
    if (els.stageSummaryModal) els.stageSummaryModal.classList.add('hidden');
    holdEncountersAfterModal();
    if (goNext) goToQuest();
  }

  /* ---------- Monster Card Drop Reveal ---------- */
  function openNextCardDrop(state) {
    if (!els.cardDropModal || activeCardDrop) return false;
    const gs = state || (getGameStateCb ? getGameStateCb() : null);
    if (!gs || !Array.isArray(gs.pendingCardDrops) || gs.pendingCardDrops.length === 0) return false;
    if (isMathActive()) return false;
    // A chest/victory/shop/album modal already on screen goes first; the
    // queued card is shown by updateHud as soon as that modal closes.
    const blocking = [
      els.chestRewardModal, els.stageSummaryModal, els.shopModal, els.albumModal, els.spellbookModal,
      els.sessionsModal, els.settingsModal, els.dailyModal, els.parentModal,
      els.profileModal, els.devModal, els.bigMapModal, els.certificateModal,
    ];
    if (blocking.some((el) => el && !el.classList.contains('hidden'))) return false;
    if (isStartPageOpen() || isPortrait()) return false;

    // Collect any just-dropped coin loot immediately so the Coin HUD is settled
    // while the child views their new Monster Card.
    if (window.StarlightEntities && window.StarlightEntities.collectRemainingLoot) {
      window.StarlightEntities.collectRemainingLoot(gs);
    }

    // Never open the full-screen Card Drop modal for duplicate non-shiny cards!
    let nextDrop = null;
    while (gs.pendingCardDrops.length > 0) {
      const cand = gs.pendingCardDrops.shift();
      if (cand && (cand.isNewCard || cand.becameShiny)) {
        nextDrop = cand;
        break;
      }
    }
    if (!nextDrop) return false;
    activeCardDrop = nextDrop;
    const drop = activeCardDrop;
    const spriteUrl = Assets && Assets.getSpritePreviewUrl
      ? Assets.getSpritePreviewUrl(drop.sprite)
      : `./assets/${drop.sprite || 'monster_acorn'}.webp`;
    if (els.cardDropImg) {
      els.cardDropImg.src = spriteUrl;
      els.cardDropImg.alt = `${drop.name} monster card`;
    }
    if (els.cardDropTitle) {
      els.cardDropTitle.textContent = drop.becameShiny
        ? '✨ Shiny Monster Card!'
        : drop.isNewCard
        ? '🎉 New Monster Card!'
        : '🃏 Duplicate Card!';
    }
    if (els.cardDropName) els.cardDropName.textContent = drop.name;
    if (els.cardDropTag) {
      els.cardDropTag.textContent = drop.becameShiny
        ? '✨ SHINY!'
        : drop.isNewCard
        ? 'NEW CARD!'
        : `COPY ×${drop.copies || 2}`;
    }
    if (els.cardDropText) {
      const progress = drop.discovered != null && drop.total != null
        ? ` Album: ${drop.discovered} different cards found of ${drop.total}.`
        : '';
      const pity = drop.pityDrop ? ' Lucky pity drop — your patience paid off!' : '';
      els.cardDropText.textContent = drop.isDuplicate && drop.duplicateReward
        ? `Duplicate converted to +${drop.duplicateReward.coins} 🪙 coins and +${drop.duplicateReward.starCards} ⭐ Star Card.${progress}${pity}`
        : `Added to your Album!${progress}${pity}`;
    }
    if (els.victoryModal) els.victoryModal.classList.add('hidden');
    els.cardDropModal.classList.remove('hidden');
    if (els.cardDropCard) {
      els.cardDropCard.classList.remove('card-drop-flip');
      void els.cardDropCard.offsetWidth;
      els.cardDropCard.classList.add('card-drop-flip');
    }
    if (Audio.starCard) Audio.starCard();
    return true;
  }

  function closeCardDropModal(openAlbum) {
    if (els.cardDropModal) els.cardDropModal.classList.add('hidden');
    activeCardDrop = null;
    holdEncountersAfterModal();
    const gs = getGameStateCb ? getGameStateCb() : null;
    if (openAlbum) {
      const shouldReturn = !!lastVictory;
      openAlbumModal();
      returnToVictoryAfter = shouldReturn ? 'album' : null;
      return;
    }
    if (gs && Array.isArray(gs.pendingCardDrops) && gs.pendingCardDrops.length > 0) {
      if (openNextCardDrop(gs)) return;
    }
    if (gs && gs.pendingStageSummaryToast) {
      const summaryMsg = gs.pendingStageSummaryToast;
      gs.pendingStageSummaryToast = null;
      showToast(summaryMsg);
    }
    if (lastVictory) {
      const pending = lastVictory;
      lastVictory = null;
      openVictoryModal(pending.res, pending.state, true);
    }
  }

  /* ---------- Mission Victory / Session Summary Modal ---------- */
  function renderVictorySummary(victoryRes, gameState) {
    const comp = victoryRes.completion;
    const stats = (gameState && gameState.sessionStats) || {};
    const cardBreakdown = (stats.newCards || stats.duplicateCards)
      ? `${stats.newCards || 0} new · ${stats.duplicateCards || 0} duplicate${(stats.duplicateCards || 0) === 1 ? '' : 's'}`
      : 'Monster card drops';
    const tiles = [
      ['🪙', `+${stats.coinsEarned || 0}`, 'Coins earned this quest'],
      ['🃏', `+${stats.cardsCollected || 0}`, stats.cardNames && stats.cardNames.length
        ? `Card drops (${cardBreakdown}): ${stats.cardNames.join(', ')}`
        : cardBreakdown],
      ['★', `${comp.starsEarned}/3`, 'Map stars this quest'],
      ['⭐', `+${stats.starCardsEarned || 0}`, 'Star Cards earned'],
      ['⚔️', `${stats.monstersDefeated || 0}`, 'Monsters defeated'],
      ['✅', `${stats.correctAnswers || 0}`, 'Correct answers'],
      ['⚡', `${stats.fastAnswers || 0}`, 'Fast answers'],
      ['🦉', `${stats.hintsUsed || 0}`, 'Hints used'],
    ];
    if (els.victorySummaryGrid) {
      els.victorySummaryGrid.innerHTML = '';
      tiles.forEach(([icon, value, label]) => {
        const tile = document.createElement('div');
        tile.className = 'victory-summary-tile';
        const iconEl = document.createElement('span');
        iconEl.className = 'victory-summary-icon';
        iconEl.textContent = icon;
        const valueEl = document.createElement('strong');
        valueEl.textContent = value;
        const labelEl = document.createElement('span');
        labelEl.className = 'victory-summary-label';
        labelEl.textContent = label;
        tile.append(iconEl, valueEl, labelEl);
        els.victorySummaryGrid.appendChild(tile);
      });
    }
    if (els.victoryRewards) {
      const bonus = stats.speedBonusCoins
        ? ` · ⚡ +${stats.speedBonusCoins} fast-answer bonus included`
        : '';
      els.victoryRewards.textContent =
        `Wallet now: 🪙 ${gameState.hero.coins} coins · ⭐ ${gameState.hero.starCards} Star Cards in wallet${bonus} (earned this quest is above — spending makes the wallet smaller)`;
    }
    if (els.victoryGearGoal && window.StarlightShop && window.StarlightShop.getNextEquipment) {
      const next = window.StarlightShop.getNextEquipment(gameState);
      els.victoryGearGoal.innerHTML = '';
      if (!next.item) {
        els.victoryGearGoal.textContent = '🏆 All battle gear collected — legendary hero!';
      } else {
        const head = document.createElement('div');
        head.className = 'victory-gear-head';
        head.textContent = next.affordable
          ? `🎉 Enough coins for ${next.item.icon} ${next.item.name}!`
          : `🎯 Next gear: ${next.item.icon} ${next.item.name}`;
        const detail = document.createElement('div');
        detail.className = 'victory-gear-detail';
        detail.textContent = next.affordable
          ? `Tap Shop to buy it for 🪙 ${next.price}. You have 🪙 ${next.coins}.`
          : `🪙 ${next.coins} / ${next.price} — need ${next.shortfall} more coins.`;
        const track = document.createElement('div');
        track.className = 'victory-gear-track';
        const fill = document.createElement('div');
        fill.className = 'victory-gear-fill';
        fill.style.width = `${next.progressPct}%`;
        track.appendChild(fill);
        els.victoryGearGoal.append(head, detail, track);
      }
    }
  }

  function openVictoryModal(victoryRes, gameState, skipCardQueue) {
    closeMathChallenge(true);
    const gs = gameState || (getGameStateCb ? getGameStateCb() : null);
    if (!skipCardQueue && gs && Array.isArray(gs.pendingCardDrops) && gs.pendingCardDrops.length > 0) {
      lastVictory = { res: victoryRes, state: gs };
      if (openNextCardDrop(gs)) return;
      lastVictory = null;
    }
    const comp = victoryRes.completion;
    const questMode = (gs && gs.mission && gs.mission.questMode) || comp.questMode || 'multiply';
    const isAddSub = questMode === 'add' || questMode === 'sub';
    const modeLabel =
      questMode === 'divide' ? `÷${comp.multiplier}`
      : questMode === 'add' ? `+ Lv ${comp.multiplier}`
      : questMode === 'sub' ? `− Lv ${comp.multiplier}`
      : `×${comp.multiplier}`;
    const nextModeLabel =
      questMode === 'divide' ? `÷${Math.min(10, comp.multiplier + 1)}`
      : questMode === 'add' ? `+ Lv ${Math.min(10, comp.multiplier + 1)}`
      : questMode === 'sub' ? `− Lv ${Math.min(10, comp.multiplier + 1)}`
      : `×${Math.min(10, comp.multiplier + 1)}`;
    const curBiome =
      (gs && gs.biome) ||
      (window.StarlightBiomes && window.StarlightBiomes.getBiome(gs && gs.biomeId)) ||
      { id: 'windmill_meadow', icon: '🌻', name: 'Windmill Meadow' };
    const nextDest = isAddSub
      ? { multiplier: Math.min(10, comp.multiplier + 1), biomeId: curBiome.id, biomeName: curBiome.name, biomeIcon: curBiome.icon, isNewMap: false }
      : MathEngine.getRecommendedNextDestination
      ? MathEngine.getRecommendedNextDestination(comp.multiplier, curBiome.id)
      : { multiplier: Math.min(10, comp.multiplier + 1), biomeId: curBiome.id, biomeName: curBiome.name, biomeIcon: curBiome.icon, isNewMap: false };
    const starsStr = '★'.repeat(comp.starsEarned) + '☆'.repeat(3 - comp.starsEarned);

    els.victoryStars.textContent = starsStr;
    els.victoryTitle.textContent = `${curBiome.icon} ${curBiome.name} (${modeLabel}) Cleared!`;
    els.victorySubtitle.textContent =
      comp.multiplier < 10
        ? nextDest.isNewMap
          ? `Awesome! You conquered ${curBiome.name} and unlocked ${nextDest.biomeIcon} ${nextDest.biomeName} (${nextModeLabel})!`
          : `Awesome! You mastered ${modeLabel} — ready for ${nextModeLabel} in ${nextDest.biomeIcon} ${nextDest.biomeName}!`
        : isAddSub
        ? `Legendary! You conquered all 10 ${questMode === 'add' ? 'Addition' : 'Subtraction'} levels!`
        : 'Legendary! You conquered every single Math Table from ×1 to ×10!';

    els.victoryFactsList.innerHTML = '';
    (victoryRes.factsMastered || []).forEach((f) => {
      const chip = document.createElement('span');
      chip.className = 'victory-fact-chip';
      chip.textContent = f;
      els.victoryFactsList.appendChild(chip);
    });

    renderVictorySummary(victoryRes, gs);
    lastVictory = { res: victoryRes, state: gs };

    const pet = comp.petEvolution || MathEngine.getPetEvolution();
    if (els.victoryPetEvolution) {
      if (comp.petEvolved) {
        els.victoryPetEvolution.textContent = `🎉 Sparky evolved! ${comp.previousPetTitle} → ${pet.icon} ${pet.title}!`;
      } else if (pet.nextTitle) {
        els.victoryPetEvolution.textContent = `${pet.icon} ${pet.title} · ${pet.totalStars} map stars — ${pet.starsToNext} more to become ${pet.nextTitle}!`;
      } else {
        els.victoryPetEvolution.textContent = `${pet.icon} ${pet.title} · ${pet.totalStars} map stars — Sparky's final form!`;
      }
    }

    if (comp.multiplier < 10) {
      els.victoryNextBtn.classList.remove('hidden');
      els.victoryNextBtn.textContent = nextDest.isNewMap
        ? `NEXT MAP: ${nextDest.biomeIcon} ${nextDest.biomeName} (${nextModeLabel}) ▶`
        : `NEXT QUEST: ${nextModeLabel} in ${nextDest.biomeIcon} ${nextDest.biomeName} ▶`;
      els.victoryNextBtn.dataset.nextMult = String(nextDest.multiplier);
      els.victoryNextBtn.dataset.nextBiome = nextDest.biomeId || '';
      els.victoryNextBtn.dataset.nextMode = questMode;
    } else {
      els.victoryNextBtn.classList.add('hidden');
    }
    els.victoryReplayBtn.dataset.replayMult = String(comp.multiplier);
    els.victoryReplayBtn.dataset.replayBiome = curBiome.id;
    els.victoryReplayBtn.dataset.replayMode = questMode;
    els.victoryModal.classList.remove('hidden');
  }

  function closeVictoryModal() {
    els.victoryModal.classList.add('hidden');
  }

  function reopenVictoryIfNeeded(source) {
    if (returnToVictoryAfter !== source || !lastVictory) return false;
    returnToVictoryAfter = null;
    const pending = lastVictory;
    // Keep lastVictory so Shop/Album can be visited again from the summary.
    openVictoryModal(pending.res, pending.state, true);
    return true;
  }

  /* ---------- Illustrated Quick Facts Spellbook ---------- */
  function openSpellbook(gameState) {
    closeAllOverlays();
    els.spellbookModal.classList.remove('hidden');
    els.practicePanel.classList.add('hidden');
    els.spellbookGrid.classList.remove('hidden');
    renderSpellbookCards(gameState);
    Audio.hintChime();
  }

  function closeSpellbook() {
    stopPracticeFireworks();
    els.spellbookModal.classList.add('hidden');
    practiceState = null;
  }

  function renderSpellbookCards(gameState) {
    const mastery = MathEngine.getAllMastery();
    const rules = MathEngine.SPELL_RULES.filter((r) => r.tab === activeSpellTab);
    els.spellbookGrid.innerHTML = '';

    if (els.weakFactsBanner && els.weakFactsChips && MathEngine.getWeakFacts) {
      const weakList = MathEngine.getWeakFacts();
      if (weakList.length > 0) {
        els.weakFactsChips.innerHTML = weakList
          .slice(0, 6)
          .map((f) => `<span class="wf-chip">${f.a} × ${f.b}</span>`)
          .join('');
        els.weakFactsBanner.classList.remove('hidden');
      } else {
        els.weakFactsBanner.classList.add('hidden');
      }
    }

    rules.forEach((rule) => {
      const m = mastery[rule.id] || { stars: 0 };
      let starsHtml = '';
      for (let s = 1; s <= 3; s++) starsHtml += `<span class="${s <= m.stars ? 'star-on' : ''}">★</span>`;
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'spell-card';
      card.innerHTML = `
        <div class="spell-card-top">
          <span class="spell-card-icon">${rule.icon}</span>
          <span class="spell-card-name">${rule.title}</span>
          <span class="spell-stars">${starsHtml}</span>
        </div>
        <div class="spell-trick">${rule.trick}</div>
        <div class="spell-example">Example: ${rule.example}</div>
        <div class="spell-practice-cta">PRACTICE! ▶</div>
      `;
      card.addEventListener('click', () => startPractice(rule.id, gameState));
      els.spellbookGrid.appendChild(card);
    });
  }

  const OWL_CORRECT_QUOTES = [
    '🦉 Hoo-hoo! Brilliant math magic!',
    '🦉 Woohoo! You nailed that spell!',
    '🦉 Starlight genius! Keep shining!',
    '🦉 Awesome skip-counting hero!',
    '🦉 Super sharp! One step closer to fireworks!',
  ];

  function stopPracticeFireworks() {
    if (practiceFwRaf) {
      cancelAnimationFrame(practiceFwRaf);
      practiceFwRaf = 0;
    }
    practiceFwTimers.forEach((t) => clearTimeout(t));
    practiceFwTimers = [];
  }

  function startPracticeFireworks() {
    stopPracticeFireworks();
    const canvas = els.practiceFireworksCanvas;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const particles = [];
    const palette = ['#ff5e9c', '#ffe44d', '#5ee7ff', '#7cff88', '#c68aff', '#ff9442'];

    function spawnBurst(bx, by) {
      if (Audio.fireworkBurst) Audio.fireworkBurst();
      const baseCol = palette[Math.floor(Math.random() * palette.length)];
      for (let i = 0; i < 34; i++) {
        const ang = (i / 34) * Math.PI * 2 + (Math.random() - 0.5) * 0.2;
        const spd = 45 + Math.random() * 110;
        particles.push({
          x: bx,
          y: by,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 22,
          color: i % 3 === 0 ? '#ffffff' : i % 2 === 0 ? baseCol : palette[(i + 2) % palette.length],
          size: 2.8 + Math.random() * 2.8,
          life: 0.95 + Math.random() * 0.45,
          maxLife: 1.4,
        });
      }
    }

    const w = canvas.width;
    const h = canvas.height;
    spawnBurst(w * 0.24, h * 0.34);
    practiceFwTimers.push(setTimeout(() => spawnBurst(w * 0.76, h * 0.3), 260));
    practiceFwTimers.push(setTimeout(() => spawnBurst(w * 0.5, h * 0.22), 540));
    practiceFwTimers.push(setTimeout(() => spawnBurst(w * 0.34, h * 0.42), 900));
    practiceFwTimers.push(setTimeout(() => spawnBurst(w * 0.68, h * 0.4), 1180));

    let last = performance.now();
    const loopFw = (now) => {
      if (!els.practiceSummary || els.practiceSummary.classList.contains('hidden')) {
        practiceFwRaf = 0;
        return;
      }
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      ctx.clearRect(0, 0, w, h);
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life -= dt;
        if (p.life <= 0) {
          particles.splice(i, 1);
          continue;
        }
        p.vy += 115 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      if (particles.length > 0 || practiceFwTimers.length > 0) {
        practiceFwRaf = requestAnimationFrame(loopFw);
      } else {
        practiceFwRaf = 0;
      }
    };
    practiceFwRaf = requestAnimationFrame(loopFw);
  }

  function updatePracticeStars() {
    if (!els.practiceStarsTrack || !practiceState) return;
    const done = Math.min(practiceState.total, practiceState.score);
    els.practiceStarsTrack.textContent = '★'.repeat(done) + '☆'.repeat(Math.max(0, practiceState.total - done));
  }

  function triggerOwlReaction(kind, text) {
    if (els.practiceOwlCheer && text) els.practiceOwlCheer.textContent = text;
    if (els.practiceOwlMascot) {
      els.practiceOwlMascot.classList.remove('owl-cheer', 'owl-wiggle');
      void els.practiceOwlMascot.offsetWidth;
      els.practiceOwlMascot.classList.add(kind === 'wrong' ? 'owl-wiggle' : 'owl-cheer');
    }
  }

  function startPractice(ruleId, gameState, mode) {
    stopPracticeFireworks();
    const isWeakMode = mode === 'weak';
    const rule = !isWeakMode && ruleId ? MathEngine.getRule(ruleId) : null;
    practiceState = {
      ruleId: isWeakMode ? null : ruleId || null,
      mode: isWeakMode ? 'weak' : 'rule',
      label: isWeakMode
        ? '🌟 Tricky Facts Boost'
        : rule
        ? rule.title
        : `Session ×${MathEngine.getActiveSession()} Mix`,
      step: 0,
      total: 5,
      score: 0,
      coinsEarned: 0,
      currentProblem: null,
      gameState,
    };

    els.spellbookGrid.classList.add('hidden');
    els.practicePanel.classList.remove('hidden');
    els.practiceQuestionCard.classList.remove('hidden');
    els.practiceSummary.classList.add('hidden');
    els.practiceRuleBadge.textContent = practiceState.label;
    els.practiceCoinsEarned.textContent = '0';
    updatePracticeStars();
    triggerOwlReaction('cheer', '🦉 Solve 5 fun spells to earn +5 🪙 coins & fireworks!');
    nextPracticeQuestion();
  }

  function nextPracticeQuestion() {
    if (!practiceState) return;
    if (practiceState.step >= practiceState.total) {
      finishPractice();
      return;
    }
    const prob =
      practiceState.mode === 'weak' && MathEngine.generateWeakFactProblem
        ? MathEngine.generateWeakFactProblem()
        : practiceState.ruleId
        ? MathEngine.generateForRule(practiceState.ruleId)
        : MathEngine.generateSessionProblem(MathEngine.getActiveSession());
    practiceState.currentProblem = prob;
    practiceState.usedHint = false;

    els.practiceStepText.textContent = `Question ${practiceState.step + 1} / ${practiceState.total}`;
    els.practicePromptText.textContent = prob.prompt;
    els.practiceHintBox.classList.add('hidden');
    els.practiceFeedback.textContent = '';

    els.practiceAnswers.querySelectorAll('.answer-btn').forEach((btn, idx) => {
      const hasChoice = idx < prob.choices.length;
      btn.classList.toggle('hidden', !hasChoice);
      btn.disabled = !hasChoice;
      btn.classList.remove('wrong-picked');
      if (hasChoice) btn.querySelector('.ans-val').textContent = prob.choices[idx];
    });

    if (els.practiceVoiceBtn && window.StarlightVoice) {
      els.practiceVoiceBtn.classList.toggle('hidden', !window.StarlightVoice.isSupported());
      els.practiceVoiceBtn.classList.toggle('voice-on', window.StarlightVoice.isEnabled());
      if (window.StarlightVoice.isEnabled()) {
        window.StarlightVoice.speakProblem(prob);
      }
    }
    updatePracticeFiftyFiftyButton();
  }

  function updatePracticeFiftyFiftyButton() {
    if (!els.practiceFiftyFiftyBtn || !window.StarlightShop) return;
    const count = window.StarlightShop.getFiftyFiftyCount();
    if (els.practiceFiftyFiftyCount) els.practiceFiftyFiftyCount.textContent = String(count);
    const usedHere = !!(practiceState && practiceState.usedFiftyFifty);
    els.practiceFiftyFiftyBtn.classList.toggle('hidden', count <= 0 && !usedHere);
    els.practiceFiftyFiftyBtn.disabled = count <= 0 || usedHere;
  }

  function triggerPracticeFiftyFifty() {
    if (!practiceState || !practiceState.currentProblem || practiceState.usedFiftyFifty || !window.StarlightShop) {
      return;
    }
    const prob = practiceState.currentProblem;
    const btns = Array.from(els.practiceAnswers.querySelectorAll('.answer-btn'));
    const wrongs = btns.filter((b, idx) => !b.disabled && prob.choices[idx] !== prob.answer);
    if (wrongs.length === 0) return;
    if (!window.StarlightShop.useFiftyFifty()) return;
    practiceState.usedFiftyFifty = true;
    const toHide = Math.min(2, Math.max(1, wrongs.length - 1));
    for (let k = 0; k < toHide; k++) {
      const rIdx = Math.floor(Math.random() * wrongs.length);
      const pick = wrongs.splice(rIdx, 1)[0];
      pick.classList.add('wrong-picked');
      pick.disabled = true;
    }
    els.practiceFeedback.textContent = toHide > 1
      ? '🪄 50/50 Star Wand hid two wrong choices!'
      : '🪄 50/50 Star Wand hid one wrong choice!';
    els.practiceFeedback.style.color = '#6f2cb8';
    Audio.hintChime();
    updatePracticeFiftyFiftyButton();
  }

  function showPracticeHint(revealAnswer = false) {
    if (!practiceState || !practiceState.currentProblem) return;
    practiceState.usedHint = true;
    const h = practiceState.currentProblem.hint;
    els.practiceHintTitle.textContent = `${h.title} — ${h.subtitle}`;
    renderHintVisual(els.practiceHintVisual, h, !!revealAnswer);
    setHintFooterWithReveal(els.practiceHintFooter, h, !!revealAnswer, () => showPracticeHint(true));
    els.practiceHintBox.classList.remove('hidden');
    Audio.hintChime();
  }

  function handlePracticeAnswer(idx) {
    if (!practiceState || !practiceState.currentProblem) return;
    const prob = practiceState.currentProblem;
    const picked = prob.choices[idx];
    const btns = els.practiceAnswers.querySelectorAll('.answer-btn');

    if (picked === prob.answer) {
      practiceState.score += 1;
      practiceState.coinsEarned = practiceState.score;
      MathEngine.recordResult(prob.ruleId, true, practiceState.usedHint, prob);
      if (window.StarlightDaily) {
        window.StarlightDaily.recordMathSolve(1);
      }
      els.practiceCoinsEarned.textContent = String(practiceState.coinsEarned);
      updatePracticeStars();
      const quote = OWL_CORRECT_QUOTES[(practiceState.score - 1) % OWL_CORRECT_QUOTES.length];
      triggerOwlReaction('cheer', quote);
      els.practiceFeedback.textContent = `✨ Awesome! ${prob.a} ${prob.op} ${prob.b} = ${prob.answer}! (${practiceState.score}/5 ⭐)`;
      els.practiceFeedback.style.color = '#1e8537';
      if (Audio.answerCorrect) Audio.answerCorrect();
      else Audio.coin();
      btns.forEach((b) => (b.disabled = true));
      practiceState.step += 1;
      setTimeout(() => nextPracticeQuestion(), 650);
    } else {
      MathEngine.recordResult(prob.ruleId, false, practiceState.usedHint, prob);
      if (Audio.wrongDeiDei) Audio.wrongDeiDei();
      else Audio.wrongBonk();
      if (btns[idx]) {
        btns[idx].classList.add('wrong-picked');
        btns[idx].disabled = true;
      }
      triggerOwlReaction('wrong', '🦉 Dei-dei! Almost—try another button or tap 💡 HINT!');
      els.practiceFeedback.textContent = 'Dei-dei! Try another button, or tap 💡 HINT for Owl Sage!';
      els.practiceFeedback.style.color = '#b85310';
      if (els.practiceHintBtn) {
        els.practiceHintBtn.classList.remove('hint-pulse');
        void els.practiceHintBtn.offsetWidth;
        els.practiceHintBtn.classList.add('hint-pulse');
      }
    }
  }

  function finishPractice() {
    if (!practiceState) return;
    const rewardCoins = 5;
    practiceState.coinsEarned = rewardCoins;
    if (practiceState.gameState && practiceState.gameState.hero) {
      if (window.StarlightEntities && window.StarlightEntities.awardCoins) {
        window.StarlightEntities.awardCoins(practiceState.gameState, rewardCoins, 'practice');
      } else {
        practiceState.gameState.hero.coins += rewardCoins;
      }
    } else if (window.StarlightStorage) {
      const cur = window.StarlightStorage.getSave().hero.coins || 0;
      window.StarlightStorage.updateHero({ coins: cur + rewardCoins });
    }
    const targetRule = practiceState.ruleId || `x${MathEngine.getActiveSession()}`;
    MathEngine.boostPracticeMastery(targetRule, practiceState.score);
    els.practiceCoinsEarned.textContent = String(rewardCoins);
    els.practiceQuestionCard.classList.add('hidden');
    els.practiceSummary.classList.remove('hidden');
    els.summaryStars.textContent = '★★★★★';
    els.summaryHeadline.textContent = `🎆 ${practiceState.label} Complete!`;
    els.summaryDetail.textContent = `Woohoo! You solved all ${practiceState.total} spells and earned +${rewardCoins} 🪙 gold coins!`;
    Audio.levelUp();
    startPracticeFireworks();
  }

  /* ---------- Settings Modal ---------- */
  function setSaveStatus(msg, kind) {
    if (!els.saveStatusText) return;
    els.saveStatusText.textContent = msg || '';
    els.saveStatusText.classList.remove('is-ok', 'is-error');
    if (kind === 'ok') els.saveStatusText.classList.add('is-ok');
    else if (kind === 'error') els.saveStatusText.classList.add('is-error');
  }

  function disarmResetConfirm() {
    resetConfirmArmed = false;
    if (resetConfirmTimer) {
      clearTimeout(resetConfirmTimer);
      resetConfirmTimer = null;
    }
    if (els.resetProgressBtn) {
      els.resetProgressBtn.textContent = 'Reset Progress & Stars';
      els.resetProgressBtn.classList.remove('confirm-armed');
      delete els.resetProgressBtn.dataset.confirm;
    }
  }

  function updatePwaStatusUi() {
    if (!window.StarlightPWA) return;
    const st = window.StarlightPWA.getStatus();
    if (els.pwaInstallBtn) {
      els.pwaInstallBtn.classList.toggle('hidden', !st.canInstall);
    }
    if (els.pwaStatusText) {
      if (st.installed) {
        els.pwaStatusText.textContent = '✅ Installed as an App — Ready for offline play!';
      } else if (st.canInstall) {
        els.pwaStatusText.textContent = '📲 Install Starlight Meadows on your device for one-tap offline play!';
      } else if (st.iosHint) {
        els.pwaStatusText.textContent = '📱 On iPad/iPhone: tap Share ↑ then "Add to Home Screen" for offline play!';
      } else if (st.swRegistered) {
        els.pwaStatusText.textContent = '✅ Offline cache active — works even without Wi-Fi!';
      } else {
        els.pwaStatusText.textContent = '💡 Works in any browser; use Chrome/Edge/Safari to install offline.';
      }
    }
  }

  function openSettings(isDebugOn) {
    closeAllOverlays();
    els.settingsModal.classList.remove('hidden');
    els.settingsSoundToggle.checked = !Audio.isMuted();
    if (els.settingsBgmToggle && Audio.isBgmMuted) {
      els.settingsBgmToggle.checked = !Audio.isBgmMuted();
    }
    if (els.settingsVoiceToggle && window.StarlightVoice) {
      const supported = window.StarlightVoice.isSupported();
      els.settingsVoiceToggle.disabled = !supported;
      els.settingsVoiceToggle.checked = supported && window.StarlightVoice.isEnabled();
      if (els.settingsVoiceLabel) {
        els.settingsVoiceLabel.textContent = supported
          ? '🗣️ Voice Read-Aloud (EN)'
          : '🗣️ Voice Read-Aloud (Unavailable in this browser)';
      }
    }
    els.settingsDebugToggle.checked = !!isDebugOn;
    els.settingsUnlockAllToggle.checked = !!MathEngine.getSessionProgress().unlockAll;
    if (els.settingsDevModeToggle) els.settingsDevModeToggle.checked = devModeEnabled;
    if (els.settingsDevOpenWrap) els.settingsDevOpenWrap.classList.toggle('hidden', !devModeEnabled);
    if (els.saveCodeInput) els.saveCodeInput.value = '';
    setSaveStatus('');
    updatePwaStatusUi();
    disarmResetConfirm();
  }

  function closeSettings() {
    disarmResetConfirm();
    els.settingsModal.classList.add('hidden');
  }

  /* ---------- Monster Card Album Modal ---------- */
  function openAlbumModal() {
    closeAllOverlays();
    renderAlbumModal();
    if (els.albumModal) els.albumModal.classList.remove('hidden');
    Audio.hintChime();
  }

  function closeAlbumModal() {
    holdEncountersAfterModal();
    if (els.albumModal) els.albumModal.classList.add('hidden');
    reopenVictoryIfNeeded('album');
  }

  function renderAlbumModal() {
    const Col = window.StarlightCollection;
    const Biomes = window.StarlightBiomes;
    if (!Col || !els.albumGrid) return;

    const summary = Col.getSummary();
    if (els.albumSummaryPill) {
      els.albumSummaryPill.textContent = `${summary.discovered} different cards found of ${summary.total} · ✨ ${summary.shinyCount} Shiny`;
    }

    const eqCard = Col.getEquippedCardInfo ? Col.getEquippedCardInfo() : null;
    if (els.albumEquippedBar) {
      if (eqCard) {
        const eqUrl = Assets.getSpritePreviewUrl
          ? Assets.getSpritePreviewUrl(eqCard.monster.sprite)
          : `./assets/${eqCard.monster.sprite}.webp`;
        els.albumEquippedBar.innerHTML = `
          <div class="album-eq-info">
            <img class="album-eq-thumb" src="${eqUrl}" alt="${eqCard.monster.name}" />
            <div class="album-eq-text">
              <span class="album-eq-title">🍀 Lucky Card: <strong>${eqCard.monster.name}</strong>${eqCard.shiny ? ' <span class="mc-shiny-tag">✨ SHINY TRAIL</span>' : ''}</span>
              <span class="album-eq-perk">${eqCard.perk.icon} Active Perk: ${eqCard.perk.label}</span>
            </div>
          </div>
          <button type="button" class="glossy-btn btn-blue btn-tiny album-unequip-btn">Unequip</button>
        `;
        const unBtn = els.albumEquippedBar.querySelector('.album-unequip-btn');
        if (unBtn) {
          unBtn.addEventListener('click', () => {
            Col.equipCard(null);
            const gs = getGameStateCb ? getGameStateCb() : null;
            if (gs && window.StarlightEntities && window.StarlightEntities.applyEquipment) {
              window.StarlightEntities.applyEquipment(gs);
            }
            Audio.hintChime();
            showToast('🍀 Lucky Monster Card unequipped.');
            renderAlbumModal();
          });
        }
      } else {
        els.albumEquippedBar.innerHTML = `
          <span class="album-eq-empty">🍀 <strong>Lucky Card Slot:</strong> Tap <em>Equip Lucky Card</em> on any collected card for a gentle perk (and ✨ sparkle trail on Shiny cards)!</span>
        `;
      }
    }

    if (els.albumFilterTabs && Biomes) {
      els.albumFilterTabs.innerHTML = '';
      const tabs = [{ id: 'all', label: `🌟 All (${summary.discovered}/${summary.total})` }];
      Biomes.getBiomeList().forEach((b) => {
        const sub = summary.byBiome[b.id] || { discovered: 0, total: 0 };
        tabs.push({ id: b.id, label: `${b.icon} ${b.shortLabel} (${sub.discovered}/${sub.total})` });
      });
      if (window.StarlightCertificate) {
        const stk = window.StarlightCertificate.getStickerSummary();
        tabs.push({
          id: 'stickers',
          label: `⭐ Stickers (${stk.collected}/${stk.total})`,
        });
      }
      tabs.forEach((t) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `album-tab-btn${activeAlbumFilter === t.id ? ' active' : ''}`;
        btn.dataset.albumTab = t.id;
        btn.textContent = t.label;
        btn.addEventListener('click', () => {
          activeAlbumFilter = t.id;
          renderAlbumModal();
        });
        els.albumFilterTabs.appendChild(btn);
      });
    }

    els.albumGrid.innerHTML = '';

    if (activeAlbumFilter === 'stickers' && window.StarlightCertificate) {
      const stk = window.StarlightCertificate.getStickerSummary();
      stk.items.forEach((s) => {
        const card = document.createElement('div');
        card.className = `monster-card sticker-album-card${s.owned ? ' discovered shiny' : ' locked'}`;
        card.dataset.stickerId = s.id;
        card.innerHTML = `
          <div class="mc-top-row">
            <span class="mc-biome-tag">⭐ Sticker</span>
            ${s.owned ? '<span class="mc-shiny-tag">COLLECTED</span>' : '<span class="mc-biome-tag">🛍️ Shop</span>'}
          </div>
          <div class="mc-art-wrap sticker-art-wrap">
            <span class="sticker-big-icon">${s.icon}</span>
          </div>
          <div class="mc-name">${s.owned ? s.name : '???'}</div>
          <div class="mc-bio">${s.owned ? s.desc : `Unlock in the Coin Shop for 🪙 ${s.price}!`}</div>
          <div class="mc-footer">${s.owned ? '★ In Your Complete Set!' : `🪙 ${s.price} in Coin Shop`}</div>
        `;
        els.albumGrid.appendChild(card);
      });
      return;
    }

    const catalog = Col.getCatalog().filter(
      (m) => activeAlbumFilter === 'all' || m.biomeId === activeAlbumFilter
    );

    catalog.forEach((m) => {
      const prog = Col.getMonsterProgress(m.id);
      const biome = Biomes ? Biomes.getBiome(m.biomeId) : null;
      const perk = Col.getCardPerk ? Col.getCardPerk(m) : null;
      const isEquippedCard = !!(eqCard && eqCard.id === m.id);
      const spriteUrl = Assets.getSpritePreviewUrl
        ? Assets.getSpritePreviewUrl(m.sprite)
        : `./assets/${m.sprite}.webp`;

      const card = document.createElement('div');
      card.className = `monster-card${prog.discovered ? ' discovered' : ' locked'}${prog.shiny ? ' shiny' : ''}${isEquippedCard ? ' lucky-equipped' : ''}`;
      card.dataset.monsterId = m.id;

      const factsHtml =
        prog.discovered && prog.masteredFacts.length > 0
          ? prog.masteredFacts
              .slice(-3)
              .map((f) => `<span class="mc-fact-chip">${f}</span>`)
              .join('')
          : `<span class="mc-fact-empty">${prog.discovered ? 'Battle more to log facts!' : `Explore ${biome ? biome.name : 'the world'}!`}</span>`;

      const perkHtml = perk
        ? `<div class="mc-perk-pill">🍀 ${perk.label}${prog.shiny ? ' · ✨ Trail' : ''}</div>`
        : '';

      const equipBtnHtml = prog.discovered
        ? `<button type="button" class="glossy-btn ${isEquippedCard ? 'btn-green' : 'btn-orange'} btn-tiny mc-equip-btn" data-equip-card="${m.id}">${isEquippedCard ? '🍀 Equipped ✓' : '🍀 Equip Lucky Card'}</button>`
        : '';

      card.innerHTML = `
        <div class="mc-top-row">
          <span class="mc-biome-tag">${biome ? `${biome.icon} ${biome.shortLabel}` : 'Meadow'}</span>
          ${prog.shiny ? '<span class="mc-shiny-tag">✨ SHINY</span>' : m.isBoss ? '<span class="mc-boss-tag">👑 BOSS</span>' : ''}
        </div>
        <div class="mc-art-wrap">
          <img class="mc-sprite" src="${spriteUrl}" alt="${prog.discovered ? m.name : 'Mystery Monster'}" loading="lazy" />
        </div>
        <div class="mc-name">${prog.discovered ? m.name : '???'}</div>
        <div class="mc-bio">${prog.discovered ? m.bio : 'Meet & defeat this critter to reveal its card!'}</div>
        ${perkHtml}
        <div class="mc-facts-row">${factsHtml}</div>
        ${equipBtnHtml}
        <div class="mc-footer">${prog.discovered ? `Defeated ×${prog.defeated} · Copies ×${prog.copies || 1}` : prog.defeated > 0 ? '🃏 Card not dropped yet' : '🔒 Silhouette'}</div>
      `;

      const eqBtn = card.querySelector('.mc-equip-btn');
      if (eqBtn && Col.equipCard) {
        eqBtn.addEventListener('click', () => {
          const nextId = isEquippedCard ? null : m.id;
          const res = Col.equipCard(nextId);
          if (res.ok) {
            const gs = getGameStateCb ? getGameStateCb() : null;
            if (gs && window.StarlightEntities && window.StarlightEntities.applyEquipment) {
              window.StarlightEntities.applyEquipment(gs);
            }
            Audio.hintChime();
            showToast(
              nextId
                ? `🍀 Equipped ${m.name} (${perk ? perk.label : 'Lucky Perk'}${prog.shiny ? ' + ✨ Shiny Trail' : ''})!`
                : '🍀 Lucky Monster Card unequipped.'
            );
            renderAlbumModal();
          }
        });
      }
      els.albumGrid.appendChild(card);
    });
  }

  /* ---------- Coin Shop Modal + Live Dress-Up Preview ---------- */
  function buildShopItemVisualHtml(it) {
    if (it.category === 'pet' && it.sprite) {
      const url = Assets && Assets.getSpritePreviewUrl ? Assets.getSpritePreviewUrl(it.sprite) : `./assets/${it.sprite}.webp`;
      return `<div class="shop-item-icon has-pet-img"><img src="${url}" alt="${it.name}" loading="lazy" /></div>`;
    }
    if (it.category === 'cape' && it.visual) {
      const col = it.visual.rainbow ? 'url(#capeRb)' : it.visual.color || '#3b82d6';
      const trim = it.visual.trim || '#ffe880';
      const svg = `<svg viewBox="0 0 64 64" aria-hidden="true">
        <defs><linearGradient id="capeRb" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#ff5e9c"/><stop offset="50%" stop-color="#ffe04d"/><stop offset="100%" stop-color="#45d8ff"/>
        </linearGradient></defs>
        <path d="M22 12 L42 12 L54 54 Q32 60 10 54 Z" fill="${col}" stroke="#3b1907" stroke-width="4" stroke-linejoin="round"/>
        <path d="M12 50 Q32 56 52 50" fill="none" stroke="${trim}" stroke-width="4.5" stroke-linecap="round"/>
        <circle cx="32" cy="14" r="5.5" fill="${it.visual.clasp || '#ffd84d'}" stroke="#3b1907" stroke-width="2.5"/>
        <polygon points="32,26 35,32 41,33 36,37 38,43 32,40 26,43 28,37 23,33 29,32" fill="${trim}" opacity="0.9"/>
      </svg>`;
      return `<div class="shop-item-icon">${svg}</div>`;
    }
    if (it.category === 'sword' && it.visual) {
      const blade = it.visual.rainbow ? 'url(#swRb)' : it.visual.bladeColor || '#cfdce8';
      const edge = it.visual.edgeColor || '#ffffff';
      const guard = it.visual.guardColor || '#ffd859';
      const gem = it.visual.gemColor || '#6ee8ff';
      const style = it.weaponStyle || 'sword';
      let inner = '';
      if (style === 'ribbon') {
        inner = `
          <path d="M12 46 C14 20 34 10 46 22 C56 32 42 52 28 46 C18 42 26 24 52 16" fill="none" stroke="#3b1907" stroke-width="11" stroke-linecap="round"/>
          <path d="M12 46 C14 20 34 10 46 22 C56 32 42 52 28 46 C18 42 26 24 52 16" fill="none" stroke="${blade}" stroke-width="6.5" stroke-linecap="round"/>
          <path d="M12 46 C14 20 34 10 46 22 C56 32 42 52 28 46 C18 42 26 24 52 16" fill="none" stroke="${edge}" stroke-width="2" stroke-linecap="round" opacity="0.85"/>
          <circle cx="52" cy="16" r="4.5" fill="${gem}" stroke="#3b1907" stroke-width="2"/>`;
      } else if (style === 'ring') {
        inner = `
          <circle cx="32" cy="32" r="20" fill="none" stroke="#3b1907" stroke-width="10"/>
          <circle cx="32" cy="32" r="20" fill="none" stroke="${blade}" stroke-width="6"/>
          <circle cx="32" cy="32" r="14" fill="none" stroke="${edge}" stroke-width="1.8" stroke-dasharray="4 4"/>
          <polygon points="32,16 36,28 48,32 36,36 32,48 28,36 16,32 28,28" fill="${guard}" stroke="#3b1907" stroke-width="2.2"/>
          <circle cx="32" cy="32" r="5" fill="${gem}"/>`;
      } else if (style === 'gauntlet') {
        inner = `
          <rect x="18" y="34" width="28" height="22" rx="6" fill="${guard}" stroke="#3b1907" stroke-width="3.2"/>
          <path d="M16 36 L14 22 Q14 14 22 14 L42 14 Q50 14 50 22 L48 36 Z" fill="${blade}" stroke="#3b1907" stroke-width="3.2" stroke-linejoin="round"/>
          <circle cx="32" cy="26" r="7" fill="${gem}" stroke="#3b1907" stroke-width="2.4"/>
          <circle cx="32" cy="26" r="3" fill="${edge}"/>
          <line x1="22" y1="44" x2="42" y2="44" stroke="#3b1907" stroke-width="2.5"/>`;
      } else if (style === 'fist') {
        inner = `
          <path d="M14 34 L18 18 L28 12 L42 14 L52 24 L48 44 L34 52 L18 48 Z" fill="${blade}" stroke="#3b1907" stroke-width="3.4" stroke-linejoin="round"/>
          <polygon points="28,12 36,24 26,34 18,18" fill="${edge}" opacity="0.55"/>
          <polygon points="42,14 52,24 40,34 36,24" fill="${gem}" opacity="0.8"/>
          <path d="M22 38 L44 36" stroke="#3b1907" stroke-width="3" stroke-linecap="round"/>`;
      } else {
        inner = `
          <g transform="rotate(45 32 32)">
            <path d="M26 42 L26 14 L32 4 L38 14 L38 42 Z" fill="${blade}" stroke="#3b1907" stroke-width="3.2" stroke-linejoin="round"/>
            <path d="M30 40 L30 14 L32 8 L34 14 L34 40 Z" fill="${edge}" opacity="0.85"/>
            <rect x="19" y="40" width="26" height="7" rx="3" fill="${guard}" stroke="#3b1907" stroke-width="3"/>
            <rect x="29" y="47" width="6" height="11" rx="2" fill="#8f5324" stroke="#3b1907" stroke-width="2.5"/>
            <circle cx="32" cy="43.5" r="3" fill="${gem}"/>
          </g>`;
      }
      const svg = `<svg viewBox="0 0 64 64" aria-hidden="true">
        <defs><linearGradient id="swRb" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0%" stop-color="#ff6ec7"/><stop offset="50%" stop-color="#ffe45c"/><stop offset="100%" stop-color="#5ce6ff"/>
        </linearGradient></defs>
        ${inner}
      </svg>`;
      return `<div class="shop-item-icon">${svg}</div>`;
    }
    if (it.category === 'wing' && it.visual && it.visual.style && it.visual.style !== 'none') {
      const p1 = it.visual.rainbow ? 'url(#wgRb)' : it.visual.primary || '#fffdf5';
      const p2 = it.visual.secondary || '#ffe699';
      const ol = it.visual.outline || '#593622';
      const inner =
        it.visual.style === 'fairy'
          ? `<path d="M32 34 C22 10 4 14 8 34 C14 38 24 38 32 34 Z M32 34 C42 10 60 14 56 34 C50 38 40 38 32 34 Z M32 36 C20 38 12 52 22 54 C28 52 30 44 32 36 Z M32 36 C44 38 52 52 42 54 C36 52 34 44 32 36 Z" fill="${p1}" stroke="${ol}" stroke-width="3" stroke-linejoin="round"/>`
          : it.visual.style === 'dragon'
          ? `<path d="M32 36 C22 16 8 14 6 28 C14 28 14 38 10 44 C18 40 24 46 32 42 Z M32 36 C42 16 56 14 58 28 C50 28 50 38 54 44 C46 40 40 46 32 42 Z" fill="${p1}" stroke="${ol}" stroke-width="3" stroke-linejoin="round"/>`
          : `<path d="M32 38 C20 14 6 16 6 28 C14 30 10 38 14 44 C20 44 24 46 32 42 Z M32 38 C44 14 58 16 58 28 C50 30 54 38 50 44 C44 44 40 46 32 42 Z" fill="${p1}" stroke="${ol}" stroke-width="3" stroke-linejoin="round"/><path d="M12 28 Q22 24 30 36 M52 28 Q42 24 34 36" stroke="${p2}" stroke-width="2.5" fill="none"/>`;
      return `<div class="shop-item-icon"><svg viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="wgRb" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ff85c0"/><stop offset="50%" stop-color="#ffe066"/><stop offset="100%" stop-color="#70e4ff"/></linearGradient></defs>${inner}</svg></div>`;
    }
    if (it.category === 'hat' && it.visual && it.visual.style && it.visual.style !== 'none') {
      let inner = '';
      if (it.visual.style === 'crown') {
        inner = `<path d="M12 46 L8 22 L22 32 L32 14 L42 32 L56 22 L52 46 Z" fill="#ffd53d" stroke="#3b1907" stroke-width="3.5" stroke-linejoin="round"/><circle cx="32" cy="36" r="5" fill="#ff4268"/><circle cx="20" cy="38" r="3.5" fill="#5ce6ff"/><circle cx="44" cy="38" r="3.5" fill="#5ce6ff"/>`;
      } else if (it.visual.style === 'wizard') {
        inner = `<ellipse cx="32" cy="48" rx="24" ry="7" fill="#3949ab" stroke="#3b1907" stroke-width="3.2"/><path d="M16 47 Q24 22 42 10 Q48 18 46 47 Z" fill="#3949ab" stroke="#3b1907" stroke-width="3.2" stroke-linejoin="round"/><rect x="18" y="40" width="28" height="6" fill="#ffd84d"/><polygon points="32,22 35,28 41,29 36,33 38,39 32,35 26,39 28,33 23,29 29,28" fill="#ffe86b"/>`;
      } else if (it.visual.style === 'tiara') {
        inner = `<path d="M10 46 L16 26 L25 36 L32 12 L39 36 L48 26 L54 46 Z" fill="#5ce6ff" stroke="#3b1907" stroke-width="3.5" stroke-linejoin="round"/><polygon points="32,20 37,33 32,42 27,33" fill="#ffffff"/>`;
      } else if (it.visual.style === 'dragon') {
        inner = `<path d="M22 42 Q8 26 14 12 Q24 22 28 38 Z" fill="#ffe066" stroke="#3b1907" stroke-width="3.2"/><path d="M42 42 Q56 26 50 12 Q40 22 36 38 Z" fill="#ffe066" stroke="#3b1907" stroke-width="3.2"/><polygon points="32,16 42,38 32,48 22,38" fill="#ff5d38" stroke="#3b1907" stroke-width="3.2"/>`;
      }
      return `<div class="shop-item-icon"><svg viewBox="0 0 64 64" aria-hidden="true">${inner}</svg></div>`;
    }

    if (it.category === 'shield' && it.visual) {
      const col = it.visual.color || '#b57a45';
      const rim = (it.tier || 0) >= 5 ? '#ffd447' : '#ffe999';
      const svg = `<svg viewBox="0 0 64 64" aria-hidden="true">
        <path d="M32 8 Q52 11 51 28 Q49 47 32 57 Q15 47 13 28 Q12 11 32 8 Z" fill="${rim}" stroke="#3b1907" stroke-width="3.5" stroke-linejoin="round"/>
        <path d="M32 14 Q46 16 45 29 Q44 43 32 51 Q20 43 19 29 Q18 16 32 14 Z" fill="${col}"/>
        <polygon points="32,22 39,32 32,42 25,32" fill="#ffffff" opacity="0.9"/>
      </svg>`;
      return `<div class="shop-item-icon">${svg}</div>`;
    }
    if (it.category === 'boots' && it.visual) {
      const col = it.visual.color || '#8a6a4a';
      const svg = `<svg viewBox="0 0 64 64" aria-hidden="true">
        <path d="M22 14 L38 14 L38 36 L52 40 Q56 42 56 48 L56 52 L18 52 L18 38 L22 36 Z" fill="${col}" stroke="#3b1907" stroke-width="3.5" stroke-linejoin="round"/>
        <rect x="20" y="14" width="20" height="8" rx="3" fill="#ffe999" stroke="#3b1907" stroke-width="2.5"/>
        <path d="M18 30 L6 22 L12 32 L6 36 L18 36 Z" fill="#fff9d6" stroke="#3b1907" stroke-width="2.2" stroke-linejoin="round"/>
      </svg>`;
      return `<div class="shop-item-icon">${svg}</div>`;
    }
    if (it.category === 'armour' && it.visual) {
      const col = it.visual.color || '#3b82d6';
      const svg = `<svg viewBox="0 0 64 64" aria-hidden="true">
        <path d="M16 14 L26 10 L32 16 L38 10 L48 14 L56 26 L46 32 L44 54 L20 54 L18 32 L8 26 Z" fill="${col}" stroke="#3b1907" stroke-width="3.5" stroke-linejoin="round"/>
        <polygon points="32,22 40,28 38,40 32,45 26,40 24,28" fill="#ffe999" stroke="#3b1907" stroke-width="2.2"/>
        <circle cx="32" cy="33" r="4" fill="#ffffff" opacity="0.9"/>
      </svg>`;
      return `<div class="shop-item-icon">${svg}</div>`;
    }

    const swatchStyle =
      it.visual && (it.visual.color || it.visual.slashColor || it.visual.auraColor)
        ? `style="background:${it.visual.rainbow ? 'linear-gradient(135deg,#ff6b9d,#ffe052,#5ee7ff)' : it.visual.color || it.visual.slashColor || it.visual.auraColor}"`
        : '';
    return `<div class="shop-item-icon" ${swatchStyle}>${it.icon}</div>`;
  }

  function startShopPreviewLoop() {
    stopShopPreviewLoop();
    if (!els.shopPreviewCanvas) return;
    if (window.StarlightShop && window.StarlightShop.preloadAllPets) {
      window.StarlightShop.preloadAllPets();
    }
    shopPreviewLastTs = performance.now();
    const tick = (now) => {
      if (!els.shopModal || els.shopModal.classList.contains('hidden')) {
        shopPreviewRaf = 0;
        return;
      }
      const dt = Math.min(0.05, Math.max(0.001, (now - shopPreviewLastTs) / 1000));
      shopPreviewLastTs = now;
      if (shopTestSwingTimer > 0) shopTestSwingTimer = Math.max(0, shopTestSwingTimer - dt);
      if (shopEquipBurst.timer > 0) shopEquipBurst.timer = Math.max(0, shopEquipBurst.timer - dt);
      const pctx = els.shopPreviewCanvas.getContext('2d');
      if (pctx && window.StarlightEntities && window.StarlightEntities.drawShopPreview) {
        window.StarlightEntities.drawShopPreview(
          pctx,
          els.shopPreviewCanvas.width,
          els.shopPreviewCanvas.height,
          now / 1000,
          shopTestSwingTimer,
          shopEquipBurst
        );
      }
      shopPreviewRaf = requestAnimationFrame(tick);
    };
    shopPreviewRaf = requestAnimationFrame(tick);
  }

  function stopShopPreviewLoop() {
    if (shopPreviewRaf) {
      cancelAnimationFrame(shopPreviewRaf);
      shopPreviewRaf = 0;
    }
  }

  function openShopModal() {
    closeAllOverlays();
    renderShopModal();
    if (els.shopModal) els.shopModal.classList.remove('hidden');
    startShopPreviewLoop();
    Audio.hintChime();
  }

  function closeShopModal() {
    holdEncountersAfterModal();
    stopShopPreviewLoop();
    if (els.shopModal) els.shopModal.classList.add('hidden');
    reopenVictoryIfNeeded('shop');
  }

  function renderShopModal() {
    const Shop = window.StarlightShop;
    if (!Shop || !els.shopGrid) return;
    const gs = getGameStateCb ? getGameStateCb() : null;
    const st = Shop.getShopState(gs);
    const nextEquipment = Shop.getNextEquipment ? Shop.getNextEquipment(gs) : null;

    if (els.shopBalancePill) {
      els.shopBalancePill.textContent = `🪙 ${st.coins} Gold · 🪄 ${st.consumables.fiftyFifty || 0} Wands`;
    }

    if (els.shopLoadoutBar) {
      const eqPet = Shop.getItem('pet', st.equipped.pet) || Shop.getItem('pet', 'pet_dragon');
      const petBond = Shop.getPetFriendship ? Shop.getPetFriendship(st.equipped.pet) : null;
      const gear = Shop.getGearStats ? Shop.getGearStats() : null;
      let nextTip = Shop.getRecommendedGear && gs ? Shop.getRecommendedGear(gs.biomeId).label : '';
      if (nextEquipment && nextEquipment.item && nextEquipment.affordable) {
        nextTip = `🎉 Next gear: ${nextEquipment.item.name} (Tier ${nextEquipment.item.tier}) — you can buy it now! Higher tiers in the shop are also open to try.`;
      }
      const tierLabel = gear
        ? gear.upgradedSlots === 0
          ? 'Starter Gear (0/4 upgraded)'
          : `Gear Tier ${gear.avgTier} (${gear.upgradedSlots}/4 upgraded)`
        : 'Starter Gear';
      const bondLabel = petBond
        ? `${petBond.hasCrown ? '👑' : petBond.hasGoldenGlow ? '✨' : '❤️'} ${petBond.meter}/${petBond.maxMeter} ${petBond.title}`
        : '';
      els.shopLoadoutBar.innerHTML = `
        <span class="loadout-chip gear-power-chip">⭐ ${tierLabel}</span>
        ${gear ? `<span class="loadout-chip">⚔️ +${gear.swordPower} · 🛡️ ${gear.damageReductionPct > 0 ? `-${gear.damageReductionPct}%` : '0%'} · 👟 +${gear.speedPct}% · ❤️ +${gear.maxHpBonus}</span>` : ''}
        <span class="loadout-chip">🐾 ${eqPet ? eqPet.name : 'Sparky'}${bondLabel ? ` · ${bondLabel}` : ''} · 🪄 ${st.consumables.fiftyFifty || 0} Wands</span>
        ${nextTip ? `<span class="loadout-chip gear-tip-chip">${nextTip}</span>` : ''}
      `;
    }

    const grp = SHOP_GROUPS[activeShopGroup] || SHOP_GROUPS.gear;
    if (els.shopCategoryTabs) {
      els.shopCategoryTabs.querySelectorAll('.album-tab-btn').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.shopGroup === activeShopGroup);
      });
    }

    const weaponTheme = Shop.getHeroWeaponTheme ? Shop.getHeroWeaponTheme() : { tabLabel: '⚔️ Swords' };
    if (els.shopSubFilterRow) {
      if (grp.cats.length > 1) {
        els.shopSubFilterRow.classList.remove('hidden');
        els.shopSubFilterRow.innerHTML = '';
        grp.cats.forEach((c) => {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = `shop-sub-pill${activeShopCategory === c.id ? ' active' : ''}`;
          b.dataset.shopCat = c.id;
          b.textContent = c.id === 'sword' ? weaponTheme.tabLabel : c.label;
          b.addEventListener('click', () => {
            activeShopCategory = c.id;
            if (els.shopGrid) els.shopGrid.scrollTop = 0;
            renderShopModal();
          });
          els.shopSubFilterRow.appendChild(b);
        });
      } else {
        els.shopSubFilterRow.classList.add('hidden');
        els.shopSubFilterRow.innerHTML = '';
      }
    }

    let items = [];
    if (activeShopCategory === 'all') {
      grp.cats.forEach((c) => {
        if (c.id !== 'all') items = items.concat(Shop.getCatalog(c.id));
      });
    } else {
      items = Shop.getCatalog(activeShopCategory);
    }
    if (Shop.getWeaponDisplay) {
      items = items.map((it) => (it.category === 'sword' ? Shop.getWeaponDisplay(it) : it));
    }
    els.shopGrid.innerHTML = '';

    items.forEach((it) => {
      const owned = Shop.isOwned(it.id, it.category);
      const equipped = Shop.isEquipped(it.category, it.id);
      const canAfford = st.coins >= it.price;
      const mapLocked = Shop.isItemMapUnlocked ? !Shop.isItemMapUnlocked(it) : false;

      const isNextEquipment = !!(nextEquipment && nextEquipment.item &&
        nextEquipment.item.id === it.id && nextEquipment.item.category === it.category);
      const card = document.createElement('div');
      card.className = `shop-item-card${equipped ? ' equipped' : owned ? ' owned' : ''}${isNextEquipment ? ' next-equipment' : ''}`;
      card.dataset.itemId = it.id;

      let btnLabel = `Buy 🪙 ${it.price}`;
      let btnCls = canAfford ? 'btn-green' : 'btn-blue';
      let disabled = false;
      let extraMetaHtml = '';

      if (it.category === 'treat') {
        const activePet = Shop.getItem('pet', st.equipped.pet) || Shop.getItem('pet', 'pet_dragon');
        const activePetName = (activePet && (activePet.shortName || activePet.name)) || 'Sparky';
        const bond = Shop.getPetFriendship ? Shop.getPetFriendship(st.equipped.pet) : { meter: 0, maxMeter: 5, title: 'New Pal', treats: 0 };
        const pct = Math.round((bond.meter / Math.max(1, bond.maxMeter)) * 100);
        extraMetaHtml = `
          <div class="shop-friendship-meter">
            <div class="shop-friendship-top"><span>❤️ ${activePetName}: ${bond.meter}/${bond.maxMeter}</span><span>${bond.title}</span></div>
            <div class="shop-friendship-track"><div class="shop-friendship-fill" style="width:${pct}%"></div></div>
          </div>
        `;
        btnLabel = `🍪 Feed ${activePetName} (🪙 ${it.price})`;
        disabled = !canAfford;
      } else if (it.category === 'consumable') {
        btnLabel = `Buy 1 (🪙 ${it.price})`;
        disabled = !canAfford;
      } else if (equipped) {
        btnLabel = '✓ Equipped';
        btnCls = 'btn-blue';
        disabled = true;
      } else if (owned && it.category === 'sticker') {
        btnLabel = '★ Collected';
        btnCls = 'btn-blue';
        disabled = true;
      } else if (owned) {
        btnLabel = 'Equip ▶';
        btnCls = 'btn-orange';
      } else if (mapLocked) {
        btnLabel = '🔒 Map locked';
        disabled = true;
      } else {
        disabled = !canAfford;
      }

      card.innerHTML = `
        ${buildShopItemVisualHtml(it)}
        <div class="shop-item-name">${it.name}</div>
        ${it.tier ? `<div class="shop-item-tier">⭐ Tier ${it.tier} Gear</div>` : ''}
        ${isNextEquipment ? `<div class="shop-next-gear-tag">${nextEquipment.affordable ? '🎉 NEXT GEAR — YOU CAN BUY IT!' : `🎯 NEXT GEAR — NEED ${nextEquipment.shortfall} MORE 🪙`}</div>` : ''}
        ${extraMetaHtml}
        <div class="shop-item-desc">${it.desc}</div>
        <button type="button" class="glossy-btn ${btnCls} btn-small shop-action-btn" ${disabled ? 'disabled' : ''}>${btnLabel}</button>
      `;

      const actionBtn = card.querySelector('.shop-action-btn');
      actionBtn.addEventListener('click', () => {
        if (owned && it.category !== 'consumable' && it.category !== 'treat' && it.category !== 'sticker') {
          const res = Shop.equipItem(it.category, it.id);
          if (res.ok) {
            Audio.hintChime();
            if (it.category === 'sword') shopTestSwingTimer = 0.48;
            const burstCol = (it.visual && (it.visual.bladeColor || it.visual.sparkle || it.visual.sparkleColor || it.visual.trailColor || it.visual.color || it.visual.primary || it.visual.slashColor)) || '#ffe866';
            shopEquipBurst = {
              timer: 0.55,
              target: it.category === 'sparky' || it.category === 'pet' ? 'pet' : 'hero',
              color: burstCol,
              cheer: it.category === 'pet' && it.visual && it.visual.cheer ? it.visual.cheer : '',
            };
            if (gs && window.StarlightEntities && window.StarlightEntities.spawnSparkles) {
              const target = it.category === 'sparky' || it.category === 'pet' ? gs.pet : gs.hero;
              window.StarlightEntities.spawnSparkles(gs, target.x, target.y, burstCol, 22, 0.12);
            }
            if (gs && window.StarlightEntities && window.StarlightEntities.applyEquipment) window.StarlightEntities.applyEquipment(gs);
            const boostNote =
              it.category === 'boots' && it.stats && it.stats.speedPct ? ` (+${it.stats.speedPct}% Walk Speed!)`
              : it.category === 'armour' && it.stats && it.stats.maxHpBonus ? ` (+${it.stats.maxHpBonus} Max HP!)`
              : it.category === 'shield' && it.stats && it.stats.guard ? ` (-${Shop.getGearStats().damageReductionPct}% Damage!)`
              : it.category === 'sword' && it.stats && it.stats.power ? ` (⚔️ Power ${it.stats.power}!)`
              : '';
            showToast(`✨ Equipped ${it.name}${boostNote}`);
            renderShopModal();
          }
        } else {
          const res = Shop.buyItem(it.id, it.category, gs);
          if (res.ok) {
            if (it.category === 'treat') {
              if (Audio.petChirp) Audio.petChirp();
              else Audio.chestOpen();
              shopEquipBurst = {
                timer: 0.72,
                target: 'pet',
                color: res.justUnlockedCrown ? '#ffd73b' : '#ff85c0',
                cheer: res.justUnlockedCrown ? '👑 BESTIE! ❤️' : res.justUnlockedGlow ? '✨ GOLDEN PAL!' : '🍪 Yummy! ❤️',
              };
              if (gs && window.StarlightEntities && window.StarlightEntities.petTheCompanion) {
                window.StarlightEntities.petTheCompanion(gs);
              }
              const f = res.friendship;
              showToast(
                res.justUnlockedCrown
                  ? `👑 ${res.petName} reached 5/5 Crowned Bestie! Tiny Crown & Special Cheer unlocked!`
                  : res.justUnlockedGlow
                  ? `✨ ${res.petName} reached 3/5 Golden Buddy! Golden Glow unlocked!`
                  : `🍪 Fed ${res.petName} a Starlight Treat! Friendship ${f.meter}/${f.maxMeter} ❤️`
              );
              renderShopModal();
              return;
            }
            Audio.chestOpen();
            if (it.category === 'sword') shopTestSwingTimer = 0.48;
            const burstCol = (it.visual && (it.visual.bladeColor || it.visual.sparkle || it.visual.sparkleColor || it.visual.trailColor || it.visual.color || it.visual.primary || it.visual.slashColor)) || '#ffe866';
            if (it.category !== 'consumable' && it.category !== 'sticker') {
              shopEquipBurst = {
                timer: 0.55,
                target: it.category === 'sparky' || it.category === 'pet' ? 'pet' : 'hero',
                color: burstCol,
                cheer: it.category === 'pet' && it.visual && it.visual.cheer ? it.visual.cheer : '',
              };
            }
            if (gs && window.StarlightEntities && window.StarlightEntities.spawnSparkles && it.category !== 'consumable') {
              const target = it.category === 'sparky' || it.category === 'pet' ? gs.pet : gs.hero;
              window.StarlightEntities.spawnSparkles(gs, target.x, target.y, burstCol, 26, 0.13);
            }
            if (gs && window.StarlightEntities && window.StarlightEntities.applyEquipment) window.StarlightEntities.applyEquipment(gs);
            const boostNote =
              it.category === 'boots' && it.stats && it.stats.speedPct ? ` (+${it.stats.speedPct}% Walk Speed!)`
              : it.category === 'armour' && it.stats && it.stats.maxHpBonus ? ` (+${it.stats.maxHpBonus} Max HP!)`
              : it.category === 'shield' && it.stats && it.stats.guard ? ` (-${Shop.getGearStats().damageReductionPct}% Damage!)`
              : it.category === 'sword' && it.stats && it.stats.power ? ` (⚔️ Power ${it.stats.power}!)`
              : '';
            if (it.category === 'sticker' && res.stickerMilestone) {
              triggerStickerConfetti(res.stickerMilestone);
              showToast(`🎊 ${res.stickerMilestone} Stickers Milestone! Pin up to 3 in your Hero Profile!`);
            } else {
              showToast(
                it.category === 'consumable'
                  ? `🪄 Bought 1 ${it.name}! Tap 🪄 50/50 during any math question!`
                  : it.category === 'sticker'
                  ? `⭐ Collected ${it.name}! Pin it in your Hero Profile or stamp it in Emotes!`
                  : `🎉 Unlocked & Equipped ${it.name}${boostNote}`
              );
            }
            syncEmoteStickerButton();
            renderShopModal();
          } else {
            Audio.wrongBonk();
            showToast(`🪙 ${res.error}`);
          }
        }
      });

      els.shopGrid.appendChild(card);
    });

    if (els.shopStickersTray) {
      if (st.stickers.length > 0) {
        const allStickers = Shop.getCatalog('sticker');
        const icons = st.stickers
          .map((sid) => {
            const s = allStickers.find((x) => x.id === sid);
            return s ? `<span class="sticker-badge" title="${s.name}">${s.icon} ${s.name.replace(' Sticker', '')}</span>` : '';
          })
          .join('');
        els.shopStickersTray.innerHTML = `<span class="sticker-tray-label">My Stickers (${st.stickers.length}/${allStickers.length}):</span> ${icons}`;
        els.shopStickersTray.classList.remove('hidden');
      } else {
        els.shopStickersTray.classList.add('hidden');
      }
    }
  }

  /* ---------- Developer & Test Lab Modal ---------- */
  function openDevModal() {
    closeAllOverlays();
    renderDevModal();
    if (els.devModal) els.devModal.classList.remove('hidden');
    Audio.hintChime();
  }

  function closeDevModal() {
    if (els.devModal) els.devModal.classList.add('hidden');
  }

  function renderDevModal() {
    const gs = getGameStateCb ? getGameStateCb() : null;
    const Entities = window.StarlightEntities;
    if (els.devUnlockSkillsToggle && Entities && Entities.isDevUnlockAllSkills) {
      els.devUnlockSkillsToggle.checked = Entities.isDevUnlockAllSkills();
    }
    if (els.devStatusPill) {
      const coins = gs && gs.hero ? gs.hero.coins : 0;
      const unlockedSkills =
        Entities && Entities.ACTION_SKILLS
          ? Entities.ACTION_SKILLS.filter((sk) => Entities.isSkillUnlocked(sk.id, gs)).length
          : 0;
      els.devStatusPill.textContent = `🪙 ${coins} Gold · ⚡ Skills: ${unlockedSkills}/4`;
    }
  }


  function shortMonsterName(m) {
    if (!m || !m.name) return 'Critter';
    const name = String(m.name).trim();
    if (name.length <= 10) return name;
    const parts = name.split(/\s+/);
    return parts[parts.length - 1] || name;
  }

  /* ---------- Kid Quests: big GO button, Picture Guide, Story chain ---------- */
  function questObjective(state) {
    if (!state || !state.mission || !state.hero) return null;
    const mission = state.mission;
    if (mission.phase === 'clue' && mission.targetZoneId) {
      const zone = mission.zones.find((z) => z.id === mission.targetZoneId);
      if (zone) {
        return {
          x: zone.x, y: zone.y, kind: 'clue',
          label: 'GO · ❓ Clue',
          routeLabel: 'Clue Signpost',
        };
      }
    }
    if (mission.phase === 'battle') {
      const charged = window.StarlightEntities && window.StarlightEntities.getChargedMonster
        ? window.StarlightEntities.getChargedMonster(state) : null;
      if (charged) {
        const remain = charged.hitsTotal - charged.hitsDone;
        const isShieldBreak = charged.isBoss && charged.bossPhase === 1;
        const isArmorBreak = charged.isBoss && charged.bossPhase === 2;
        const verb = remain <= 1
          ? (isShieldBreak ? 'SHATTER!' : isArmorBreak ? 'SMASH!' : 'FINISH!')
          : 'HIT!';
        const icon = remain <= 1 ? (isShieldBreak ? '🛡️' : isArmorBreak ? '⚡' : '✨') : '⚔️';
        return {
          x: charged.x, y: charged.y, kind: 'hit',
          actionVerb: verb,
          label: `${icon} Tap ${verb}`,
          routeLabel: charged.name || 'Critter',
        };
      }
      if (state.boss && state.boss.alive) {
        return { x: state.boss.x, y: state.boss.y, kind: 'boss', monster: state.boss, label: 'GO · 👑 Boss!', routeLabel: 'Boss' };
      }
      const alive = (state.monsters || []).filter((m) => m.alive);
      if (alive.length > 0) {
        const paused = alive.find((m) => !!m.pausedProblem);
        if (paused) {
          return { x: paused.x, y: paused.y, kind: 'battle', monster: paused, label: `GO · ${shortMonsterName(paused)}`, routeLabel: paused.name || 'Critter' };
        }
        alive.sort((a, b) =>
          Math.hypot(a.x - state.hero.x, a.y - state.hero.y) -
          Math.hypot(b.x - state.hero.x, b.y - state.hero.y));
        const m = alive[0];
        return { x: m.x, y: m.y, kind: 'battle', monster: m, label: `GO · ${shortMonsterName(m)}`, routeLabel: m.name || 'Critter' };
      }
      const zone = mission.zones.find((z) => z.id === mission.activeZoneId);
      if (zone) return { x: zone.x, y: zone.y, kind: 'zone', label: 'GO · Quest Zone', routeLabel: zone.name || 'Quest Zone' };
    }
    if (mission.phase === 'victory') {
      return { x: state.hero.x, y: state.hero.y, kind: 'done', label: '🏆 Done!', routeLabel: 'Done' };
    }
    return null;
  }

  function questArrow(state, target) {
    if (!state || !target) return '➡️';
    const dx = target.x - state.hero.x;
    const dy = target.y - state.hero.y;
    if (Math.hypot(dx, dy) < 0.045) return '⭐';
    const angle = Math.atan2(dy, dx);
    const arrows = ['➡️', '↘️', '⬇️', '↙️', '⬅️', '↖️', '⬆️', '↗️'];
    const idx = ((Math.round(angle / (Math.PI / 4)) % 8) + 8) % 8;
    return arrows[idx];
  }

  function updateQuestGo(state) {
    if (els.questGoBtn) {
      const target = questObjective(state);
      if (!target) {
        els.questGoBtn.textContent = '➡️ GO!';
        els.questGoBtn.disabled = true;
      } else {
        els.questGoBtn.disabled = target.kind === 'done';
        const text = `${questArrow(state, target)} ${target.label}`;
        if (els.questGoBtn.textContent !== text) els.questGoBtn.textContent = text;
      }
    }
    if (els.storyQuestBadge && window.StarlightStory) {
      els.storyQuestBadge.classList.toggle('hidden', !window.StarlightStory.getState().canClaim);
    }
  }

  function goToQuest() {
    const state = getGameStateCb ? getGameStateCb() : null;
    const target = questObjective(state);
    if (!state || !target) return { ok: false };
    if (window.StarlightEntities && window.StarlightEntities.clearEncounterHold) {
      window.StarlightEntities.clearEncounterHold(state);
    }
    // Tapping GO is Tutorial Step 1's action — move the coach to Step 2 so
    // the battle on arrival is expected, not a surprise pop-up.
    const prof = window.StarlightStorage ? (window.StarlightStorage.getSave().profile || {}) : {};
    if (!prof.tutorialDone && (prof.tutorialStep || 0) === 0) advanceTutorial();
    if (target.kind === 'done') {
      showToast('🏆 Quest complete — great job, hero!');
      return { ok: false, done: true };
    }
    if (target.kind === 'hit') {
      const verb = target.actionVerb || 'HIT!';
      showToast(`✨ You solved it — now tap the big ${verb} button!`);
      if (els.hitActionBtn) {
        els.hitActionBtn.classList.remove('tutorial-highlight');
        void els.hitActionBtn.offsetWidth;
        els.hitActionBtn.classList.add('tutorial-highlight');
        setTimeout(() => els.hitActionBtn.classList.remove('tutorial-highlight'), 1600);
      }
      return { ok: false, hit: true };
    }
    const distToTarget = Math.hypot(target.x - state.hero.x, target.y - state.hero.y);
    const battleReach = target.kind === 'boss' ? 0.14 : 0.12;
    if ((target.kind === 'battle' || target.kind === 'boss') && distToTarget < battleReach) {
      if (target.monster && onOpenMonsterEncounterCb) {
        onOpenMonsterEncounterCb(target.monster);
        return { ok: true, here: true, openedBattle: true };
      }
      if (onHitActionCb) {
        onHitActionCb();
        return { ok: true, here: true, openedBattle: true };
      }
      showToast('⭐ You are here! Tap the big FIGHT button to battle!');
      if (els.hitActionBtn) {
        els.hitActionBtn.classList.remove('tutorial-highlight');
        void els.hitActionBtn.offsetWidth;
        els.hitActionBtn.classList.add('tutorial-highlight');
        setTimeout(() => els.hitActionBtn.classList.remove('tutorial-highlight'), 1600);
      }
      return { ok: true, here: true };
    }
    if (distToTarget < 0.045) {
      showToast('⭐ You are here! Look around, hero!');
      return { ok: true, here: true };
    }
    if (!window.StarlightEntities || !window.StarlightEntities.setAutoRoute) return { ok: false };
    const res = window.StarlightEntities.setAutoRoute(state, target.x, target.y, target.routeLabel);
    if (res && res.ok) {
      Audio.hintChime();
      if (res.islandReturn || res.islandExit) {
        showToast('❄️ Sliding back to safe land, then walking to your quest!');
      } else {
        showToast(`${questArrow(state, target)} Walking to your quest… 🛡️ GO shield on (no bump damage). Tap the ground anytime to stop.`);
      }
    } else {
      showToast('🧭 Hmm, no path there — tap the minimap to look!');
    }
    return res || { ok: false };
  }

  function openStoryModal() {
    closeAllOverlays();
    renderStoryModal();
    if (els.storyModal) els.storyModal.classList.remove('hidden');
    Audio.hintChime();
  }

  function closeStoryModal() {
    holdEncountersAfterModal();
    if (els.storyModal) els.storyModal.classList.add('hidden');
  }

  function renderStoryModal() {
    const Story = window.StarlightStory;
    if (!Story || !els.storyQuestList) return;
    const st = Story.getState();
    if (els.storyProgressPill) {
      els.storyProgressPill.textContent = st.allDone
        ? '🏆 All story quests done!'
        : `${st.claimedCount}/${st.total} done`;
    }
    els.storyQuestList.innerHTML = '';
    st.quests.forEach((q) => {
      const card = document.createElement('div');
      card.className = `story-quest-card${q.current ? ' current' : ''}${q.claimed ? ' claimed' : ''}${!q.unlocked ? ' locked' : ''}`;
      const img = q.npc === 'owl' ? './assets/npc_owl.webp' : './assets/pet_dragon.webp';
      const status = q.claimed
        ? '✓ Done!'
        : !q.unlocked
        ? '🔒 Finish the story above first'
        : q.canClaim
        ? '🎁 Ready — tap Claim below!'
        : `${q.goalLabel}: ${q.progress}/${q.target}`;
      card.innerHTML = `
        <img src="${img}" alt="${q.npcName}" />
        <div class="story-quest-main">
          <div class="story-quest-title">${q.icon} ${q.title}</div>
          <div class="story-quest-text">${q.story}</div>
          <div class="story-quest-goal">${status}</div>
        </div>
        <div class="story-quest-reward">+${q.coins}🪙${q.starCards ? `<br />+${q.starCards}⭐` : ''}</div>`;
      els.storyQuestList.appendChild(card);
    });
    if (els.claimStoryBtn) {
      if (st.allDone) {
        els.claimStoryBtn.disabled = true;
        els.claimStoryBtn.textContent = '🏆 Story Complete — You Are a Hero!';
      } else if (st.canClaim) {
        els.claimStoryBtn.disabled = false;
        els.claimStoryBtn.textContent = `🎁 Claim: +${st.current.coins}🪙${st.current.starCards ? ` +${st.current.starCards}⭐` : ''}`;
      } else {
        els.claimStoryBtn.disabled = true;
        els.claimStoryBtn.textContent = `${st.current.goalLabel}: ${st.current.progress}/${st.current.target}`;
      }
    }
  }

  function openGuideBook() {
    closeAllOverlays();
    openStartPage();
    if (els.startHowPanel) els.startHowPanel.classList.remove('hidden');
    Audio.hintChime();
  }

  function guideAction(action) {
    const gs = getGameStateCb ? getGameStateCb() : null;
    if (isStartPageOpen()) closeStartPage();
    closeAllOverlays();
    Audio.unlock();
    if (action === 'quest') {
      holdEncountersAfterModal();
      showToast('➡️ Here is your green GO button! Tap it anytime to walk to your quest.');
      if (els.questGoBtn) {
        els.questGoBtn.classList.remove('tutorial-highlight');
        void els.questGoBtn.offsetWidth;
        els.questGoBtn.classList.add('tutorial-highlight');
        setTimeout(() => els.questGoBtn && els.questGoBtn.classList.remove('tutorial-highlight'), 1800);
      }
    } else if (action === 'battle') {
      holdEncountersAfterModal();
      showToast('⚔️ Walk to a critter or tap FIGHT, solve the spell, then tap HIT! 💡 Hint is safe.');
      if (els.hitActionBtn) {
        els.hitActionBtn.classList.remove('tutorial-highlight');
        void els.hitActionBtn.offsetWidth;
        els.hitActionBtn.classList.add('tutorial-highlight');
        setTimeout(() => els.hitActionBtn && els.hitActionBtn.classList.remove('tutorial-highlight'), 1800);
      }
    } else if (action === 'map') {
      openBigMapModal();
    } else if (action === 'book') {
      openSpellbook(gs);
    } else if (action === 'shop') {
      openShopModal();
    } else if (action === 'cards') {
      openAlbumModal();
    } else if (action === 'daily') {
      openDailyModal();
    } else if (action === 'story') {
      openStoryModal();
    }
  }

  /* ---------- Daily Quest & Gentle Streak Modal ---------- */
  function openDailyModal() {
    closeAllOverlays();
    renderDailyModal();
    if (els.dailyModal) els.dailyModal.classList.remove('hidden');
    Audio.hintChime();
  }

  function closeDailyModal() {
    holdEncountersAfterModal();
    if (els.dailyModal) els.dailyModal.classList.add('hidden');
  }

  function renderDailyModal() {
    const Daily = window.StarlightDaily;
    if (!Daily || !els.dailyRewardsGrid) return;
    const st = Daily.syncForToday();

    if (els.dailyQuestTitle) els.dailyQuestTitle.textContent = `${st.theme.icon} ${st.theme.title}`;
    if (els.dailyQuestDesc) els.dailyQuestDesc.textContent = st.theme.desc;
    if (els.dailyStreakPill) {
      els.dailyStreakPill.textContent = `🔥 ${st.streak}-Day Streak · 🛡️ Grace Day`;
    }
    if (els.dailyProgressLabel) {
      els.dailyProgressLabel.textContent = st.questClaimed
        ? `🎉 All ${st.questTarget} / ${st.questTarget} spells complete — Reward Claimed!`
        : `Today's Progress: ${st.questProgress} / ${st.questTarget} spells`;
    }
    if (els.dailyGraceHint) {
      els.dailyGraceHint.textContent = st.graceActiveToday
        ? '🛡️ Grace Day ready! Solve 1 spell today to keep your streak glowing!'
        : '🛡️ Missing 1 day never breaks your streak!';
    }
    if (els.dailyBarFill) {
      const pct = Math.min(100, Math.round((st.questProgress / Math.max(1, st.questTarget)) * 100));
      els.dailyBarFill.style.width = `${pct}%`;
    }

    if (els.dailyStarsRow && st.stars) {
      els.dailyStarsRow.innerHTML = '';
      st.stars.milestones.forEach((m) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `daily-star-card${m.reached ? ' reached' : ''}${m.canClaim ? ' can-claim' : ''}${m.claimed ? ' claimed' : ''}`;
        btn.disabled = !m.canClaim;
        btn.dataset.dailyStar = String(m.at);
        btn.innerHTML = `
          <span class="daily-star-icon">${m.claimed ? '🌟' : '⭐'}</span>
          <span class="daily-star-name">${m.label}</span>
          <span class="daily-star-sub">${m.claimed ? '✓ Claimed!' : m.canClaim ? `Tap for +${m.coins}🪙` : `Solve ${m.at} spell${m.at === 1 ? '' : 's'}`}</span>`;
        btn.addEventListener('click', () => {
          const gs = getGameStateCb ? getGameStateCb() : null;
          const res = Daily.claimStar(m.at, gs);
          if (res.ok) {
            Audio.levelUp();
            showToast(`🌟 ${m.label} claimed: +${m.coins}🪙 coins!`);
            renderDailyModal();
          } else if (res.error) {
            showToast(`⭐ ${res.error}`);
          }
        });
        els.dailyStarsRow.appendChild(btn);
      });
    }

    els.dailyRewardsGrid.innerHTML = '';
    Daily.REWARD_OPTIONS.forEach((opt) => {
      const selected = st.rewardChoice === opt.id;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `daily-reward-card${selected ? ' selected' : ''}`;
      btn.dataset.rewardId = opt.id;
      btn.disabled = st.questClaimed;
      btn.innerHTML = `
        <span class="dr-icon">${opt.icon}</span>
        <span class="dr-title">${opt.title}</span>
        <span class="dr-label">${opt.label}</span>
        <span class="dr-desc">${opt.desc}</span>
        <span class="dr-tag">${selected ? '✓ My Goal' : 'Choose'}</span>
      `;
      btn.addEventListener('click', () => {
        Daily.setRewardChoice(opt.id);
        Audio.hintChime();
        renderDailyModal();
      });
      els.dailyRewardsGrid.appendChild(btn);
    });

    if (els.claimDailyBtn) {
      if (st.questClaimed) {
        els.claimDailyBtn.disabled = true;
        els.claimDailyBtn.textContent = '✓ Reward Claimed — See You Tomorrow!';
      } else if (st.canClaim) {
        const chosen = Daily.REWARD_OPTIONS.find((o) => o.id === st.rewardChoice) || Daily.REWARD_OPTIONS[0];
        els.claimDailyBtn.disabled = false;
        els.claimDailyBtn.textContent = `🎁 Claim ${chosen.icon} ${chosen.label}!`;
      } else {
        const left = st.questTarget - st.questProgress;
        els.claimDailyBtn.disabled = true;
        els.claimDailyBtn.textContent = `Solve ${left} More Spell${left === 1 ? '' : 's'} to Claim!`;
      }
    }
  }

  /* ---------- Parent PIN Gate & Learning Report Modal ---------- */
  function showParentSetupGate() {
    if (!window.StarlightParent) return;
    activeAdultChallenge = window.StarlightParent.generateAdultChallenge();
    if (els.parentAdultPrompt) els.parentAdultPrompt.textContent = activeAdultChallenge.prompt;
    if (els.parentAdultAnswerInput) els.parentAdultAnswerInput.value = '';
    if (els.parentSetupPinInput) els.parentSetupPinInput.value = '';
    if (els.parentSetupError) els.parentSetupError.textContent = '';
    if (els.parentPinGate) els.parentPinGate.classList.add('hidden');
    if (els.parentDashboard) els.parentDashboard.classList.add('hidden');
    if (els.parentSetupGate) els.parentSetupGate.classList.remove('hidden');
    if (els.parentAdultAnswerInput) els.parentAdultAnswerInput.focus();
  }

  function openParentModal() {
    closeAllOverlays();
    if (!els.parentModal) return;
    if (els.parentDashboard) els.parentDashboard.classList.add('hidden');
    if (els.parentPinError) els.parentPinError.textContent = '';
    if (els.parentSetupError) els.parentSetupError.textContent = '';
    if (els.parentPinSaveStatus) els.parentPinSaveStatus.textContent = '';
    els.parentModal.classList.remove('hidden');

    if (window.StarlightParent && window.StarlightParent.hasCustomPin()) {
      if (els.parentSetupGate) els.parentSetupGate.classList.add('hidden');
      if (els.parentPinGate) els.parentPinGate.classList.remove('hidden');
      if (els.parentPinInput) {
        els.parentPinInput.value = '';
        els.parentPinInput.focus();
      }
    } else {
      showParentSetupGate();
    }
  }

  function closeParentModal() {
    if (els.parentModal) els.parentModal.classList.add('hidden');
  }

  function renderParentDashboard() {
    const Parent = window.StarlightParent;
    if (!Parent) return;
    const rep = Parent.buildReport();

    if (els.parentLastPlayed) {
      const lastStr = rep.lastPlayedAt
        ? new Date(rep.lastPlayedAt).toLocaleString()
        : 'Active now';
      els.parentLastPlayed.textContent = `Last played: ${lastStr} · 100% local on this device`;
    }

    if (els.parentKpiGrid) {
      const accStr = rep.totalAttempts > 0 && rep.accuracyPct != null ? `${rep.accuracyPct}%` : '—';
      els.parentKpiGrid.innerHTML = `
        <div class="parent-kpi-card"><span class="pk-val">${rep.playTimeFormatted}</span><span class="pk-lbl">Study Time</span></div>
        <div class="parent-kpi-card"><span class="pk-val">${accStr}</span><span class="pk-lbl">Accuracy (${rep.totalCorrect}/${rep.totalAttempts})</span></div>
        <div class="parent-kpi-card"><span class="pk-val">★ ${rep.totalSessionStars}/${rep.maxSessionStars}</span><span class="pk-lbl">Table Stars</span></div>
        <div class="parent-kpi-card"><span class="pk-val">🔥 ${rep.streak}d</span><span class="pk-lbl">Daily Streak</span></div>
        <div class="parent-kpi-card"><span class="pk-val">🃏 ${rep.discoveredMonsters}/${rep.totalMonsters}</span><span class="pk-lbl">Monster Cards</span></div>
      `;
    }

    if (els.parentWeakFactsList) {
      if (rep.weakFacts.length === 0) {
        els.parentWeakFactsList.innerHTML =
          '<div class="parent-weak-empty">🌟 No tricky facts queued right now — great momentum!</div>';
      } else {
        els.parentWeakFactsList.innerHTML = rep.weakFacts
          .map(
            (f) =>
              `<span class="parent-weak-chip"><strong>${f.a} × ${f.b} = ${f.a * f.b}</strong> · ${f.misses} miss${f.misses === 1 ? '' : 'es'} · Box ${f.box}/4</span>`
          )
          .join('');
      }
    }

    if (els.parentTablesGrid) {
      els.parentTablesGrid.innerHTML = rep.tables
        .map((t) => {
          const starsHtml = '★'.repeat(t.stars) + '☆'.repeat(3 - t.stars);
          const accText = (t.attempts || 0) > 0 && t.accuracyPct != null ? `${t.accuracyPct}%` : '—';
          const badgeMap = {
            mastered: 'Mastered',
            focus: 'Focus',
            learning: 'Learning',
            new: 'New',
          };
          return `
            <div class="parent-table-card status-${t.status}">
              <div class="pt-mult">×${t.multiplier}</div>
              <div class="pt-stars">${starsHtml}</div>
              <div class="pt-acc">${accText}</div>
              <div class="pt-tag">${badgeMap[t.status]}</div>
            </div>
          `;
        })
        .join('');
    }

    if (els.parentAddSubRow && rep.addSub) {
      const divInfo = rep.divide || { attempts: 0, accuracyPct: null };
      const addInfo = rep.addSub.add || { stars: 0, maxStars: 30, completedLevels: 0, attempts: 0, accuracyPct: null };
      const subInfo = rep.addSub.sub || { stars: 0, maxStars: 30, completedLevels: 0, attempts: 0, accuracyPct: null };
      const fmtAcc = (info) => (info && (info.attempts || 0) > 0 && info.accuracyPct != null ? `${info.accuracyPct}%` : '—');
      els.parentAddSubRow.innerHTML = `
        <div class="parent-addsub-pill"><strong>🔄 Division (÷):</strong> Accuracy ${fmtAcc(divInfo)} (${divInfo.attempts || 0} tries)</div>
        <div class="parent-addsub-pill"><strong>➕ Addition (+):</strong> ★ ${addInfo.stars}/${addInfo.maxStars} · ${addInfo.completedLevels}/10 lv · Acc ${fmtAcc(addInfo)}</div>
        <div class="parent-addsub-pill"><strong>➖ Subtraction (−):</strong> ★ ${subInfo.stars}/${subInfo.maxStars} · ${subInfo.completedLevels}/10 lv · Acc ${fmtAcc(subInfo)}</div>
      `;
    }
  }

  /* ---------- Printable Achievement Certificate Modal ---------- */
  function openCertificateModal() {
    closeAllOverlays();
    renderCertificateModal();
    if (els.certificateModal) els.certificateModal.classList.remove('hidden');
    Audio.hintChime();
  }

  function closeCertificateModal() {
    if (els.certificateModal) els.certificateModal.classList.add('hidden');
  }

  function renderCertificateModal() {
    const Cert = window.StarlightCertificate;
    if (!Cert) return;
    const d = Cert.buildCertificateData();
    if (els.certNameInput && document.activeElement !== els.certNameInput) {
      els.certNameInput.value = d.childName;
    }
    if (els.certHeroNameDisplay) els.certHeroNameDisplay.textContent = d.childName;
    if (els.certRankDisplay) els.certRankDisplay.textContent = `Rank: ${d.rankTitle}`;
    if (els.certDateDisplay) els.certDateDisplay.textContent = d.dateStr;
    if (els.certStatsRibbon) {
      els.certStatsRibbon.innerHTML = `
        <div class="cert-stat"><strong>★ ${d.totalStars}/${d.maxStars}</strong><span>Table Stars</span></div>
        <div class="cert-stat"><strong>🃏 ${d.discoveredMonsters}/${d.totalMonsters}</strong><span>Monster Cards</span></div>
        <div class="cert-stat"><strong>⭐ ${d.stickersCollected}/${d.stickersTotal}</strong><span>Stickers${d.stickerSetComplete ? ' ✓' : ''}</span></div>
        <div class="cert-stat"><strong>${d.petIcon} ${d.petTitle}</strong><span>Dragon Partner</span></div>
      `;
    }
    if (els.certTablesLine) {
      els.certTablesLine.textContent =
        d.masteredTables.length > 0
          ? `Tables Mastered: ${d.masteredTables.map((t) => `×${t.multiplier} ${'★'.repeat(t.stars)}`).join(' · ')}`
          : 'Adventure Started — Keep collecting Stars across all 5 worlds!';
    }
  }

  /* ---------- Full-Screen Expanded World Map Modal ---------- */
  function openBigMapModal() {
    closeAllOverlays();
    const gs = getGameStateCb ? getGameStateCb() : null;
    if (els.bigMapModal) els.bigMapModal.classList.remove('hidden');
    if (gs) {
      const b = gs.biome || (World.getBiome ? World.getBiome() : null);
      if (els.bigMapTitle && b) {
        els.bigMapTitle.textContent = `${b.icon} ${b.name} — World Map`;
      }
      if (els.bigMapClueLine && gs.mission) {
        if (gs.mission.phase === 'clue' && gs.mission.activeClue) {
          els.bigMapClueLine.textContent = `🧭 Active Clue: Find Signpost for ${gs.mission.activeClue.prompt} · Tap ✕ to close`;
        } else {
          els.bigMapClueLine.textContent = '⭐ You · 🔵 Active Zone · 🟢 Cleared · 🟤 Signpost · Tap ✕ to close';
        }
      }
      drawMapToCanvas(els.bigMapCanvas, gs, true);
    }
    Audio.hintChime();
  }

  function closeBigMapModal() {
    if (els.bigMapModal) els.bigMapModal.classList.add('hidden');
  }

  function onWrongZoneGentle(evt) {
    if (!evt) return;
    const cluePrompt = evt.clue ? evt.clue.prompt : '';
    showToast(`🦉 That's Signpost #${evt.zone.number}! Walk to the signpost for ${cluePrompt} (tap 💡 HINT for help!)`);
    if (els.clueHintBtn) {
      els.clueHintBtn.classList.remove('hint-pulse');
      void els.clueHintBtn.offsetWidth;
      els.clueHintBtn.classList.add('hint-pulse');
    }
  }


  /* ---------- Start Page / Title Screen ---------- */
  function escapeStartText(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    }[c]));
  }

  function isStartPageOpen() {
    return !!(els.startPage && !els.startPage.classList.contains('hidden'));
  }

  function syncHeroPortraitArt() {
    const Ent = window.StarlightEntities;
    const cls = Ent && Ent.getActiveHeroClass ? Ent.getActiveHeroClass() : null;
    const spriteKey = (cls && cls.sprite) || 'hero_swordsman';
    const url = `./assets/${spriteKey}.webp`;
    if (els.hudHeroPortrait && els.hudHeroPortrait.getAttribute('src') !== url) {
      els.hudHeroPortrait.setAttribute('src', url);
      els.hudHeroPortrait.setAttribute('alt', (cls && cls.name) || 'Hero');
    }
    if (els.startHeroArt && els.startHeroArt.getAttribute('src') !== url) {
      els.startHeroArt.setAttribute('src', url);
    }
  }

  function renderStartPage() {
    const Store = window.StarlightStorage;
    if (!Store || !els.startPage) return;
    syncHeroPortraitArt();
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
    const stage = save.resume ? ` · Stage ${Math.min(5, (save.resume.stageIndex || 0) + 1)}/5` : '';
    const progress = Store.hasProgress ? Store.hasProgress(save) : !!active.hasProgress;
    const name = escapeStartText((save.hero && save.hero.name) || active.name || 'Star Knight');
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
      els.startProfileGrid.innerHTML = '';
      profiles.forEach((profile) => {
        const card = document.createElement('button');
        card.type = 'button';
        card.className = `start-profile-card${profile.active ? ' active' : ''}`;
        card.dataset.startProfile = String(profile.id);
        card.setAttribute('aria-pressed', profile.active ? 'true' : 'false');
        card.innerHTML = `
          <span class="start-profile-avatar">${escapeStartText(profile.avatar)}</span>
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
      const gs = getGameStateCb ? getGameStateCb() : null;
      const ready = gs && gs.mission && gs.hero &&
        gs.biomeId === (sessions.activeBiome || 'windmill_meadow') &&
        gs.mission.multiplier === (sessions.activeSession || 1) &&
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
    closeStartPanels();
    Store.switchProfile(profileId);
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
    closeAllOverlays();
    closeStartPanels();
    renderStartPage();
    if (els.startPage) els.startPage.classList.remove('hidden');
    if (els.startContinueBtn) els.startContinueBtn.focus();
  }

  function closeStartPage() {
    closeStartPanels();
    if (els.startPage) els.startPage.classList.add('hidden');
  }

  function enterFromStartPage() {
    Audio.unlock();
    closeStartPage();
    const save = window.StarlightStorage ? window.StarlightStorage.getSave() : null;
    const name = save && save.hero && save.hero.name ? save.hero.name : 'Star Knight';
    showToast(`🌟 Welcome, ${name}! Your adventure continues!`);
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
    showToast('🌱 New adventure ready! Good luck, hero!');
  }

  /* ---------- Hero Profile & Local Kid Slots Modal ---------- */
  function openProfileModal() {
    closeAllOverlays();
    renderProfileModal();
    if (els.profileModal) els.profileModal.classList.remove('hidden');
    Audio.hintChime();
  }

  function closeProfileModal() {
    if (els.profileModal) els.profileModal.classList.add('hidden');
  }

  function renderProfileModal() {
    const Store = window.StarlightStorage;
    if (!Store) return;
    const save = Store.getSave();
    const curName = (save.hero && save.hero.name) || 'Star Knight';
    const curAvatar = (save.profile && save.profile.avatar) || '⚔️';

    if (els.profileNameInput && document.activeElement !== els.profileNameInput) {
      els.profileNameInput.value = curName;
    }
    if (els.profileAvatarRow) {
      els.profileAvatarRow.querySelectorAll('.profile-avatar-btn').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.avatar === curAvatar);
      });
    }
    if (els.profileLuckyCardBadge) {
      const Col = window.StarlightCollection;
      const eqCard = Col && Col.getEquippedCardInfo ? Col.getEquippedCardInfo() : null;
      if (eqCard) {
        const eqUrl = Assets && Assets.getSpritePreviewUrl
          ? Assets.getSpritePreviewUrl(eqCard.monster.sprite)
          : `./assets/${eqCard.monster.sprite}.webp`;
        els.profileLuckyCardBadge.innerHTML = `
          <img class="profile-card-thumb" src="${eqUrl}" alt="${eqCard.monster.name}" />
          <div class="profile-card-info">
            <span class="profile-card-title">🍀 Lucky Card: <strong>${eqCard.monster.name}</strong>${eqCard.shiny ? ' ✨' : ''}</span>
            <span class="profile-card-perk">${eqCard.perk.icon} ${eqCard.perk.label}</span>
          </div>
          <button type="button" class="glossy-btn btn-blue btn-tiny profile-change-card-btn">Change</button>
        `;
      } else {
        els.profileLuckyCardBadge.innerHTML = `
          <span class="profile-card-empty">🍀 Lucky Card: <strong>None equipped</strong></span>
          <button type="button" class="glossy-btn btn-orange btn-tiny profile-change-card-btn">🃏 Open Album</button>
        `;
      }
      const changeBtn = els.profileLuckyCardBadge.querySelector('.profile-change-card-btn');
      if (changeBtn) {
        changeBtn.addEventListener('click', () => {
          openAlbumModal();
        });
      }
    }
    if (els.profilePinnedStickers && window.StarlightShop) {
      const Shop = window.StarlightShop;
      const ownedIds = (save.collection && Array.isArray(save.collection.stickers)) ? save.collection.stickers : [];
      const pinnedIds = Shop.getPinnedStickers ? Shop.getPinnedStickers() : [];
      if (ownedIds.length === 0) {
        els.profilePinnedStickers.innerHTML = `
          <div class="profile-stickers-head"><span>⭐ Pinned Stickers (0/3)</span><span style="font-weight:700;opacity:0.8">Buy stickers in Coin Shop!</span></div>
        `;
      } else {
        els.profilePinnedStickers.innerHTML = `
          <div class="profile-stickers-head"><span>⭐ Pinned Stickers (${pinnedIds.length}/3)</span><span style="font-weight:700;opacity:0.8">Tap to peel &amp; pin!</span></div>
          <div class="profile-stickers-row"></div>
        `;
        const row = els.profilePinnedStickers.querySelector('.profile-stickers-row');
        ownedIds.forEach((sid) => {
          const stItem = Shop.getItem('sticker', sid);
          if (!stItem) return;
          const isPinned = pinnedIds.includes(sid);
          const b = document.createElement('button');
          b.type = 'button';
          b.className = `sticker-pin-btn${isPinned ? ' pinned' : ''}`;
          b.dataset.pinSticker = sid;
          b.innerHTML = `<span>${stItem.icon}</span><span>${stItem.name.replace(' Sticker', '')}</span><span>${isPinned ? '📌' : '+'}</span>`;
          b.addEventListener('click', () => {
            const res = Shop.togglePinSticker(sid);
            if (!res.ok) return;
            Audio.hintChime();
            const gs = getGameStateCb ? getGameStateCb() : null;
            if (gs && window.StarlightEntities && window.StarlightEntities.spawnSparkles) {
              window.StarlightEntities.spawnSparkles(gs, gs.hero.x, gs.hero.y - 0.02, '#ffe866', 14, 0.09);
            }
            syncEmoteStickerButton();
            renderStartPage();
            renderProfileModal();
            const newlyRendered = els.profilePinnedStickers.querySelector(`[data-pin-sticker="${sid}"]`);
            if (newlyRendered) {
              newlyRendered.classList.add('sticker-peel-pop');
              setTimeout(() => newlyRendered.classList.remove('sticker-peel-pop'), 440);
            }
            showToast(res.isPinned ? `📌 Pinned ${stItem.icon} ${stItem.name}!` : `Unpinned ${stItem.icon} ${stItem.name}`);
          });
          row.appendChild(b);
        });
      }
    }
    if (els.profileClassGrid && window.StarlightEntities && window.StarlightEntities.HERO_CLASSES) {
      const Ent = window.StarlightEntities;
      const curClassId = (save.profile && save.profile.heroClass) || 'knight';
      els.profileClassGrid.innerHTML = '';
      Ent.HERO_CLASSES.forEach((cls) => {
        const isCurrent = cls.id === curClassId;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `profile-class-card${isCurrent ? ' active' : ''}`;
        btn.dataset.heroClass = cls.id;
        btn.setAttribute('aria-pressed', isCurrent ? 'true' : 'false');
        btn.innerHTML = `
          <img class="profile-class-sprite" src="./assets/${cls.sprite}.webp" alt="${cls.name}" loading="lazy" />
          <span class="profile-class-name">${cls.icon} ${cls.name}</span>
          <span class="profile-class-perk">${cls.perkSummary}</span>
          <span class="profile-slot-tag">${isCurrent ? 'ACTIVE' : 'PICK FREE'}</span>
        `;
        btn.addEventListener('click', () => {
          if (cls.id === curClassId) return;
          const gs = getGameStateCb ? getGameStateCb() : null;
          Ent.setHeroClass(cls.id, gs);
          syncHeroPortraitArt();
          Audio.critFanfare();
          renderProfileModal();
          showToast(`${cls.icon} Switched hero to ${cls.name}! (${cls.perkSummary})`);
        });
        els.profileClassGrid.appendChild(btn);
      });
    }
    syncHeroPortraitArt();
    if (els.profileSlotsGrid && Store.listProfiles) {
      const profiles = Store.listProfiles();
      els.profileSlotsGrid.innerHTML = '';
      profiles.forEach((p) => {
        const card = document.createElement('button');
        card.type = 'button';
        card.className = `profile-slot-card${p.active ? ' active' : ''}`;
        card.dataset.profileSlot = String(p.id);
        card.innerHTML = `
          <span class="profile-slot-icon">${p.avatar}</span>
          <span class="profile-slot-name">${p.name}</span>
          <span class="profile-slot-meta">Lv ${p.level} · ★ ${p.totalStars} map stars · 🪙 ${p.coins}</span>
          <span class="profile-slot-tag">${p.active ? 'ACTIVE' : p.exists ? 'SWITCH ▶' : 'NEW SLOT'}</span>
        `;
        card.addEventListener('click', () => {
          if (!p.active && Store.switchProfile) {
            Store.switchProfile(p.id);
            Audio.critFanfare();
            renderProfileModal();
            showToast(`🪪 Switched to ${Store.getSave().hero.name}!`);
          }
        });
        els.profileSlotsGrid.appendChild(card);
      });
    }
  }

  /* ---------- Guided Tutorial: move, battle, minimap, hint, learn, shop, cards ---------- */
  const TUTORIAL_STEPS = [
    { text: '🦉 Step 1/7 · Move: tap GO to walk to your quest, or use WASD / Joystick!', target: 'questGoBtn' },
    { text: '⚔️ Step 2/7 · Battle: solve the math spell, then tap HIT! 1–3 times to skip-count to the answer!', target: 'hitActionBtn' },
    { text: '🗺️ Step 3/7 · Minimap: this little map shows you, critters and signposts. Tap it for the big map, then tap a place to auto-walk there!', target: 'minimapBtn' },
    { text: '💡 Step 4/7 · Hint: tap HINT during a question or clue for a picture trick. Hints are safe — they only make the fast-answer bonus smaller.', target: 'clueHintBtn', fallback: 'bookBtn' },
    { text: '📖 Step 5/7 · Learn: tap BOOK (or Owl Sage) to learn fact tricks and practise. Faster correct answers earn extra coins, but there is no rush.', target: 'bookBtn' },
    { text: '🛍️ Step 6/7 · Coin Shop: tap your coins to buy gear for the next map. A red ! badge means new gear is affordable!', target: 'shopBtn' },
    { text: '🃏 Step 7/7 · Cards, Stars & Story: monsters drop cards, daily ⭐ treats wait at 1/3/5 spells, and 📜 STORY has Owl & Sparky quests!', target: 'storyQuestBtn' },
  ];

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
      showToast('🎉 Guided Tour complete — happy adventuring!');
    } else {
      Store.updateSection('profile', {
        tutorialDone: false,
        tutorialReplay: !!prof.tutorialReplay,
        tutorialStep: next,
      });
      const gs = getGameStateCb ? getGameStateCb() : null;
      if (gs) updateTutorialCoach(gs);
    }
    Audio.hintChime();
  }

  function updateTutorialCoach(state) {
    if (!els.tutorialCoachBanner || !els.tutorialCoachText) return;
    const Store = window.StarlightStorage;
    if (!Store || !state) {
      clearTutorialHighlight();
      els.tutorialCoachBanner.classList.add('hidden');
      return;
    }
    const prof = Store.getSave().profile || { tutorialDone: false, tutorialStep: 0 };
    if (prof.tutorialDone || isModalOpen() || isMathActive()) {
      clearTutorialHighlight();
      els.tutorialCoachBanner.classList.add('hidden');
      return;
    }
    let step = Math.max(0, Math.min(TUTORIAL_STEPS.length - 1, prof.tutorialStep || 0));
    const charged = window.StarlightEntities && window.StarlightEntities.getChargedMonster(state);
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

  function isMathActive() {
    return !!activeMath;
  }

  function isPortrait() {
    return typeof window !== 'undefined' && window.innerHeight > window.innerWidth;
  }
  function isModalOpen() {
    return (
      isPortrait() ||
      isStartPageOpen() ||
      (els.cardDropModal && !els.cardDropModal.classList.contains('hidden')) ||
      (els.chestRewardModal && !els.chestRewardModal.classList.contains('hidden')) ||
      (els.stageSummaryModal && !els.stageSummaryModal.classList.contains('hidden')) ||
      (els.spellbookModal && !els.spellbookModal.classList.contains('hidden')) ||
      (els.settingsModal && !els.settingsModal.classList.contains('hidden')) ||
      (els.sessionsModal && !els.sessionsModal.classList.contains('hidden')) ||
      (els.victoryModal && !els.victoryModal.classList.contains('hidden')) ||
      (els.albumModal && !els.albumModal.classList.contains('hidden')) ||
      (els.certificateModal && !els.certificateModal.classList.contains('hidden')) ||
      (els.shopModal && !els.shopModal.classList.contains('hidden')) ||
      (els.dailyModal && !els.dailyModal.classList.contains('hidden')) ||
      (els.storyModal && !els.storyModal.classList.contains('hidden')) ||
      (els.parentModal && !els.parentModal.classList.contains('hidden')) ||
      (els.profileModal && !els.profileModal.classList.contains('hidden')) ||
      (els.devModal && !els.devModal.classList.contains('hidden')) ||
      (els.bigMapModal && !els.bigMapModal.classList.contains('hidden'))
    );
  }

  // Closing a menu while standing in a clearing must not auto-chain into
  // a battle; hold auto-encounters until the hero walks away or taps GO.
  function holdEncountersAfterModal() {
    const gs = getGameStateCb ? getGameStateCb() : null;
    if (gs && window.StarlightEntities && window.StarlightEntities.setEncounterHold) {
      window.StarlightEntities.setEncounterHold(gs);
    }
  }

  function closeAllOverlays() {
    closeMathChallenge(true);
    closeSessionsModal();
    if (els.cardDropModal) els.cardDropModal.classList.add('hidden');
    activeCardDrop = null;
    closeChestRewardModal();
    closeVictoryModal();
    closeSpellbook();
    closeAlbumModal();
    closeCertificateModal();
    closeShopModal();
    closeDailyModal();
    closeStoryModal();
    closeParentModal();
    closeProfileModal();
    closeBigMapModal();
    closeDevModal();
    closeSettings();
  }

  /* ---------- HUD & Numbered Circular Minimap ---------- */
  function updateHud(state) {
    // Reveal the HUD only once real save state is being written into it,
    // so default Lv 1 / 0 coins never flash behind the start page.
    if (els.hudLayer) els.hudLayer.classList.add('hud-ready');
    const h = state.hero;
    const mission = state.mission;

    els.hudLevelBadge.textContent = `Lv ${h.level}`;
    syncHeroPortraitArt();
    if (els.hudProfileBtn && window.StarlightStorage) {
      const sv = window.StarlightStorage.getSave();
      const av = (sv.profile && sv.profile.avatar) || '⚔️';
      const nm = (sv.hero && sv.hero.name) || 'Star Knight';
      const label = `${av} ${nm}`;
      if (els.hudProfileBtn.textContent !== label) els.hudProfileBtn.textContent = label;
    }
    const modeSym =
      mission.questMode === 'divide' ? '÷'
      : mission.questMode === 'add' ? '+Lv'
      : mission.questMode === 'sub' ? '−Lv'
      : '×';
    const activeBiome = state.biome || (World.getBiome ? World.getBiome() : null);
    const shortMap = activeBiome ? `${activeBiome.icon} ${activeBiome.shortLabel || activeBiome.name}` : 'Map';
    els.hudSessionPill.textContent = `${shortMap} · ${modeSym}${mission.multiplier} ▾`;
    const pageTitle = activeBiome ? `Starlight Meadows — ${activeBiome.name} ${modeSym}${mission.multiplier}` : 'Starlight Meadows';
    if (document.title !== pageTitle) document.title = pageTitle;
    if (state.pendingReward) {
      const reward = state.pendingReward;
      state.pendingReward = null;
      openChestRewardModal(reward);
    }
    els.hpBarFill.style.width = `${Math.max(0, Math.min(100, (h.hp / h.maxHp) * 100))}%`;
    els.hpBarText.textContent = `HP ${Math.round(h.hp)} / ${h.maxHp}`;
    els.mpBarFill.style.width = `${Math.max(0, Math.min(100, (h.mp / h.maxMp) * 100))}%`;
    els.mpBarText.textContent = `MP ${Math.round(h.mp)} / ${h.maxMp}`;
    els.xpBarFill.style.width = `${Math.min(100, (h.xp / h.xpNext) * 100)}%`;
    const coinStr = String(h.coins);
    if (els.hudCoins.textContent !== coinStr) {
      els.hudCoins.textContent = coinStr;
      if (lastHudCoins !== null && h.coins !== lastHudCoins && els.shopBtn) {
        els.shopBtn.classList.remove('coin-pop');
        void els.shopBtn.offsetWidth;
        els.shopBtn.classList.add('coin-pop');
        if (coinPopTimer) clearTimeout(coinPopTimer);
        coinPopTimer = setTimeout(() => {
          if (els.shopBtn) els.shopBtn.classList.remove('coin-pop');
        }, 420);
      }
    }
    lastHudCoins = h.coins;
    els.hudStars.textContent = String(h.starCards);

    // Equipment-affordable badge + one toast per next-gear item.
    if (window.StarlightShop && window.StarlightShop.getNextEquipment) {
      const nextGear = window.StarlightShop.getNextEquipment(state);
      const affordable = !!(nextGear.item && nextGear.affordable);
      if (els.shopAffordableBadge) {
        els.shopAffordableBadge.classList.toggle('hidden', !affordable);
      }
      if (els.shopBtn) {
        els.shopBtn.classList.toggle('gear-affordable', affordable);
        els.shopBtn.title = affordable
          ? `Coin Shop — enough coins for ${nextGear.item.name}! (P)`
          : 'Coin Shop — Capes, Swords, Sparky & Stickers (P)';
      }
      if (affordable && !isModalOpen() && !isMathActive()) {
        const Store = window.StarlightStorage;
        const seenId = Store && Store.getSave().profile
          ? Store.getSave().profile.gearReminderItemId
          : null;
        if (seenId !== nextGear.item.id && gearReminderToastItemId !== nextGear.item.id) {
          gearReminderToastItemId = nextGear.item.id;
          if (Store) {
            Store.updateSection('profile', { gearReminderItemId: nextGear.item.id });
          }
          showToast(`🎉 Enough coins for ${nextGear.item.icon} ${nextGear.item.name}! Tap 🪙 Shop!`);
          if (Audio.hintChime) Audio.hintChime();
        }
      }
    }

    // Sync top-left Hero Portrait border/glow & Lucky Monster Card mini-icon badge!
    if (els.heroPortraitWrap && window.StarlightShop) {
      const capeVis = window.StarlightShop.getEquippedVisuals().cape;
      if (capeVis && (capeVis.color || capeVis.rainbow)) {
        const col = capeVis.rainbow
          ? `hsl(${Math.floor(((state.time || 0) * 120) % 360)}, 90%, 60%)`
          : capeVis.color;
        els.heroPortraitWrap.style.borderColor = col;
        els.heroPortraitWrap.style.boxShadow = `0 0 10px ${col}, inset 0 2px 6px rgba(255,255,255,0.75)`;
      } else {
        els.heroPortraitWrap.style.borderColor = '';
        els.heroPortraitWrap.style.boxShadow = '';
      }
      const eqCard = window.StarlightCollection && window.StarlightCollection.getEquippedCardInfo
        ? window.StarlightCollection.getEquippedCardInfo()
        : null;
      if (els.hudLuckyCardBadge && els.hudLuckyCardImg) {
        if (eqCard && eqCard.monster) {
          const url = Assets && Assets.getSpritePreviewUrl
            ? Assets.getSpritePreviewUrl(eqCard.monster.sprite)
            : `./assets/${eqCard.monster.sprite}.webp`;
          if (els.hudLuckyCardImg.getAttribute('src') !== url) {
            els.hudLuckyCardImg.setAttribute('src', url);
          }
          els.hudLuckyCardBadge.classList.remove('hidden');
          els.hudLuckyCardBadge.classList.toggle('is-shiny', !!eqCard.shiny);
          els.hudLuckyCardBadge.title = `🍀 Lucky Card: ${eqCard.monster.name}${eqCard.shiny ? ' ✨ SHINY' : ''} (${eqCard.perk.label})`;
          els.heroPortraitWrap.classList.add('has-lucky-card');
        } else {
          els.hudLuckyCardBadge.classList.add('hidden');
          els.hudLuckyCardBadge.classList.remove('is-shiny');
          els.heroPortraitWrap.classList.remove('has-lucky-card');
        }
      }
    }
    syncEmoteStickerButton();
    if (els.bossWarningBanner) {
      if (state.bossWarningBanner && state.bossWarningBanner.timer > 0) {
        const bMsg = `⚠️ BOSS APPROACHING! 👑 ${state.bossWarningBanner.name}`;
        if (els.bossWarningBanner.textContent !== bMsg) els.bossWarningBanner.textContent = bMsg;
        els.bossWarningBanner.classList.remove('hidden');
      } else {
        els.bossWarningBanner.classList.add('hidden');
      }
    }
    if (els.hudAlbumCount && window.StarlightCollection) {
      const colSum = window.StarlightCollection.getSummary();
      els.hudAlbumCount.textContent = `${colSum.discovered}/${colSum.total} found`;
      if (els.albumBtn) {
        els.albumBtn.title = `Monster Card Album — ${colSum.discovered} different cards found of ${colSum.total} (C)`;
      }
    }
    if (els.hudDailyCount && els.dailyBtn && window.StarlightDaily) {
      const dSt = window.StarlightDaily.syncForToday();
      const starReady = !!(dSt.stars && dSt.stars.canClaimStar);
      els.dailyBtn.classList.toggle('daily-ready', !!dSt.canClaim || starReady);
      els.hudDailyCount.textContent = dSt.canClaim
        ? 'CLAIM!'
        : starReady
        ? '⭐ CLAIM!'
        : dSt.questClaimed
        ? `✓ ${dSt.streak}🔥`
        : `⭐${dSt.stars ? dSt.stars.starsEarned : 0}/3`;
    }
    updateQuestGo(state);

    if (els.hudGearPill && window.StarlightShop && window.StarlightShop.getGearStats) {
      const g = window.StarlightShop.getGearStats();
      const parts = [];
      if (g.swordPower > 0) parts.push(`⚔️+${g.swordPower}`);
      if (g.damageReductionPct > 0) parts.push(`🛡️-${g.damageReductionPct}%`);
      if (g.speedPct > 0) parts.push(`👟+${g.speedPct}%`);
      if (g.maxHpBonus > 0) parts.push(`❤️+${g.maxHpBonus}`);
      if (parts.length > 0) {
        els.hudGearPill.textContent = parts.join(' ');
        els.hudGearPill.classList.remove('hidden');
      } else {
        els.hudGearPill.classList.add('hidden');
      }
    }

    // Top-Center Mission Plaque
    if (mission.questMode === 'divide') {
      const bLabel = activeBiome ? `${activeBiome.icon} ${activeBiome.name}` : '🔄';
      els.missionSessionTitle.textContent = `${bLabel} · ÷${mission.multiplier} Reverse`;
    } else if (mission.questMode === 'add' || mission.questMode === 'sub') {
      const bLabel = activeBiome ? `${activeBiome.icon} ${activeBiome.name}` : '🌟';
      const opTag = mission.questMode === 'add' ? '+' : '−';
      const maxCap = mission.sessionInfo && mission.sessionInfo.maxSum ? mission.sessionInfo.maxSum : 10;
      els.missionSessionTitle.textContent = `${bLabel} · ${opTag}≤${maxCap}`;
    } else if (activeBiome) {
      els.missionSessionTitle.textContent = `${activeBiome.icon} ${activeBiome.name} · ×${mission.multiplier}`;
    } else {
      els.missionSessionTitle.textContent = `${mission.sessionInfo.icon} ${mission.sessionInfo.title}`;
    }
    const pips = els.missionStagePips.querySelectorAll('.stage-pip');
    pips.forEach((pip, idx) => {
      pip.classList.toggle('done', idx < mission.stageIndex || mission.phase === 'victory');
      pip.classList.toggle('active', idx === mission.stageIndex && mission.phase !== 'victory');
    });

    if (mission.phase === 'battle') {
      const alive = state.monsters.filter((m) => m.alive).length;
      const curZ = mission.zones.find((z) => z.id === mission.activeZoneId);
      const zNum = curZ ? curZ.number : mission.multiplier;
      const charged = window.StarlightEntities && window.StarlightEntities.getChargedMonster(state);
      let battleText;
      if (charged) {
        const left = charged.hitsTotal - charged.hitsDone;
        battleText =
          left === 1
            ? charged.hitsTotal > 1
              ? `✨ Hit ${charged.hitsDone} of ${charged.hitsTotal} · Tap FINISH! → ${charged.targetValue}${charged.hitExplanation ? ` (${charged.hitExplanation})` : ''}`
              : `✨ Tap FINISH! → ${charged.targetValue}${charged.hitExplanation ? ` (${charged.hitExplanation})` : ''}`
            : `⚔️ Hit ${charged.hitsDone} of ${charged.hitsTotal} → ${charged.targetValue}${charged.hitExplanation ? ` · ${charged.hitExplanation}` : ''}`;
      } else if (state.boss && state.boss.alive) {
        const ph = state.boss.bossPhase || 1;
        const maxP = state.boss.bossMaxPhases || 3;
        battleText = `👑 Boss Duel · Round ${ph}/${maxP}`;
      } else {
        const totalMobs = (state.monsters || []).length;
        const defeatedMobs = Math.max(0, totalMobs - alive);
        battleText = totalMobs > 1
          ? `⚔️ Stage ${mission.stageIndex + 1}/5 · #${zNum} · ${defeatedMobs}/${totalMobs} cleared (${alive} left)`
          : `⚔️ Stage ${mission.stageIndex + 1}/5 · Signpost #${zNum} (${alive} critter${alive === 1 ? '' : 's'} left)`;
      }
      if (els.missionClueText.dataset.clueKey !== battleText) {
        els.missionClueText.dataset.clueKey = battleText;
        els.missionClueText.textContent = battleText;
      }
      els.clueHintBtn.classList.add('hidden');
    } else if (mission.phase === 'clue' && mission.activeClue) {
      const clueKey = `clue:${mission.activeClue.prompt}`;
      if (els.missionClueText.dataset.clueKey !== clueKey) {
        els.missionClueText.dataset.clueKey = clueKey;
        els.missionClueText.textContent = '';
        els.missionClueText.appendChild(document.createTextNode('🧭 Walk to Signpost: '));
        const eqSpan = document.createElement('span');
        eqSpan.className = 'mission-clue-eq';
        eqSpan.textContent = mission.activeClue.prompt;
        els.missionClueText.appendChild(eqSpan);
      }
      els.clueHintBtn.classList.remove('hidden');
    } else {
      const doneText = `🏆 Quest Complete!`;
      if (els.missionClueText.dataset.clueKey !== doneText) {
        els.missionClueText.dataset.clueKey = doneText;
        els.missionClueText.textContent = doneText;
      }
      els.clueHintBtn.classList.add('hidden');
    }

    // Inline Fever Pill
    const inFever = h.feverTimer > 0;
    els.feverBanner.classList.toggle('fever-active', inFever);
    els.feverText.textContent = inFever ? `FEVER ${Math.ceil(h.feverTimer)}s!` : `★ ${Math.min(3, h.comboCount)}/3`;
    els.feverTimerTrack.classList.toggle('hidden', !inFever);
    if (inFever) els.feverTimerFill.style.width = `${(h.feverTimer / h.feverDuration) * 100}%`;

    // Boss Bar (3-Round Solo Boss Duel: Round 1 Shield -> Round 2 Armor -> Round 3 Final!)
    if (state.boss && state.boss.alive) {
      els.bossHud.classList.remove('hidden');
      const phase = state.boss.bossPhase || 1;
      const maxP = state.boss.bossMaxPhases || 3;
      const bName = state.boss.name || 'Elder Pebble-Shell';
      els.bossName.textContent = `${bName} · Round ${phase}/${maxP}`;
      els.bossHpFill.style.width = `${Math.max(4, (state.boss.hp / state.boss.maxHp) * 100)}%`;
      els.bossHpText.textContent = `Spell Round ${phase} of ${maxP}`;
      els.bossShieldTag.classList.remove('hidden');
      if (state.boss.shieldActive) {
        els.bossShieldTag.textContent = '🛡️ MATH SHIELD';
        els.bossShieldTag.classList.remove('phase2');
      } else if (phase === 2) {
        els.bossShieldTag.textContent = '⚡ ARMOR CRACKED';
        els.bossShieldTag.classList.add('phase2');
      } else {
        els.bossShieldTag.textContent = '👑 FINAL ROUND!';
        els.bossShieldTag.classList.add('phase2');
      }
    } else {
      els.bossHud.classList.add('hidden');
    }

    updateClassSkillButton(state);
    updateSkillButton(els.skillHealBtn, els.cdHeal, h.cooldowns.heal);
    updateActionSkillButtons(state);
    updateHitActionButton(state);
    if (Array.isArray(state.pendingCardDrops) && state.pendingCardDrops.length > 0) {
      openNextCardDrop(state);
    }
    updateTutorialCoach(state);

    if (state.pendingToast) {
      showToast(state.pendingToast);
      state.pendingToast = null;
    }

    drawMapToCanvas(els.minimapCanvas, state, false);
    if (els.bigMapModal && !els.bigMapModal.classList.contains('hidden')) {
      drawMapToCanvas(els.bigMapCanvas, state, true);
    }
  }

  function updateHitActionButton(state) {
    if (!els.hitActionBtn) return;
    const charged = window.StarlightEntities && window.StarlightEntities.getChargedMonster(state);
    els.hitActionBtn.classList.remove('mode-charged', 'mode-finisher');

    if (charged) {
      const remain = charged.hitsTotal - charged.hitsDone;
      if (remain <= 1) {
        const isShieldBreak = charged.isBoss && charged.bossPhase === 1;
        const isArmorBreak = charged.isBoss && charged.bossPhase === 2;
        els.hitActionBtn.classList.add('mode-finisher');
        els.hitBtnBadge.textContent = isShieldBreak
          ? 'ROUND 1'
          : isArmorBreak
          ? 'ROUND 2'
          : charged.hitsTotal > 1
          ? `TAP ${charged.hitsDone + 1}/${charged.hitsTotal}`
          : '1 TAP';
        els.hitBtnEmoji.textContent = isShieldBreak ? '🛡️' : isArmorBreak ? '⚡' : '✨';
        els.hitBtnLabel.textContent = isShieldBreak ? 'SHATTER!' : isArmorBreak ? 'SMASH!' : 'FINISH!';
        els.hitBtnSub.textContent = `→ ${charged.targetValue}!`;
      } else {
        els.hitActionBtn.classList.add('mode-charged');
        els.hitBtnBadge.textContent = `TAP ${charged.hitsDone + 1}/${charged.hitsTotal}`;
        els.hitBtnEmoji.textContent = '⚔️';
        els.hitBtnLabel.textContent = 'HIT!';
        els.hitBtnSub.textContent = `→ ${charged.targetValue}`;
      }
    } else {
      const near = window.StarlightEntities && window.StarlightEntities.findNearestUnchargedMonster(state, 0.16);
      els.hitBtnBadge.textContent = near ? 'BATTLE' : 'SPACE';
      els.hitBtnEmoji.textContent = near ? '❓' : '⚔️';
      els.hitBtnLabel.textContent = near ? 'FIGHT!' : 'HIT!';
      els.hitBtnSub.textContent = near ? shortMonsterName(near) : 'Walk to mob';
    }
  }

  function updateClassSkillButton(state) {
    const Entities = window.StarlightEntities;
    if (!els.skillClassBtn || !Entities || !Entities.getClassSkill || !state || !state.hero) return;
    const hc = Entities.getActiveHeroClass ? Entities.getActiveHeroClass() : { id: 'knight' };
    const sk = Entities.getClassSkill(hc.id);
    if (!sk) return;
    const clsName = `class-${hc.id}`;
    if (els.skillClassBtn.dataset.heroClass !== hc.id) {
      els.skillClassBtn.dataset.heroClass = hc.id;
      els.skillClassBtn.classList.remove(
        'class-knight',
        'class-silk_ranger',
        'class-astral_mystic',
        'class-sunstone_artificer',
        'class-jade_brawler'
      );
      els.skillClassBtn.classList.add(clsName);
      if (els.classSkillEmoji) els.classSkillEmoji.textContent = sk.emoji;
      if (els.classSkillName) els.classSkillName.textContent = sk.shortName;
      els.skillClassBtn.title = `${sk.emoji} ${sk.fullName} (Key: Q) — ${sk.desc}`;
    }
    const cd = state.hero.cooldowns.class_skill || 0;
    updateSkillButton(els.skillClassBtn, els.cdClass, cd);
    if (els.classSkillSub) {
      els.classSkillSub.textContent = cd > 0.05 ? `${Math.ceil(cd)}s` : 'Ready!';
    }
    const charged = Entities.getChargedMonster && Entities.getChargedMonster(state);
    els.skillClassBtn.classList.toggle('charged-ready', !!(cd <= 0.05 && charged));
  }

  function updateSkillButton(btn, maskEl, cd) {
    if (!btn || !maskEl) return;
    if (cd > 0.05) {
      btn.classList.add('on-cooldown');
      maskEl.textContent = `${Math.ceil(cd)}s`;
    } else {
      btn.classList.remove('on-cooldown');
      maskEl.textContent = '';
    }
  }

  function updateActionSkillButtons(state) {
    const Entities = window.StarlightEntities;
    if (!Entities || !state || !state.hero) return;
    const charged = Entities.getChargedMonster(state);
    const map = [
      { id: 'frost_dash', btn: els.skillFrostBtn, mask: els.cdFrost },
      { id: 'star_whirlwind', btn: els.skillSpinBtn, mask: els.cdSpin },
      { id: 'prism_beam', btn: els.skillBeamBtn, mask: els.cdBeam },
      { id: 'dragon_meteor', btn: els.skillMeteorBtn, mask: els.cdMeteor },
    ];
    let unlockedCount = 0;
    map.forEach((item) => {
      if (!item.btn) return;
      const unlocked = Entities.isSkillUnlocked(item.id, state);
      if (unlocked) unlockedCount += 1;
      item.btn.classList.toggle('locked', !unlocked);
      const sk = (Entities.ACTION_SKILLS || []).find((s) => s.id === item.id);
      if (sk) {
        item.btn.title = unlocked
          ? `${sk.emoji} ${sk.fullName} (Key: ${sk.key}) — ${sk.desc}`
          : `${sk.emoji} ${sk.fullName} (Key: ${sk.key}) — Unlocks at Map ${sk.unlockMap} (${sk.unlockBiomeName})`;
        const sub = item.btn.querySelector('.skill-sub');
        if (sub) sub.textContent = unlocked ? 'Ready!' : `Map ${sk.unlockMap}`;
      }
      const cd = state.hero.cooldowns[item.id] || 0;
      updateSkillButton(item.btn, item.mask, unlocked ? cd : 0);
      item.btn.classList.toggle('charged-ready', !!(unlocked && cd <= 0.05 && charged));
    });
    if (els.actionSkillsRack) {
      els.actionSkillsRack.classList.toggle('hidden', unlockedCount === 0);
    }
  }

  function drawMapToCanvas(c, state, isBig) {
    if (!c) return;
    const ctx = c.getContext('2d');
    const w = c.width;
    const h = c.height;
    ctx.clearRect(0, 0, w, h);

    const activeBiome = state.biome || (World.getBiome ? World.getBiome() : null);
    const mapKey = (activeBiome && activeBiome.assets && activeBiome.assets.mapKey) || 'map_windmill_meadow';
    const mapImg = Assets.get(mapKey);
    if (mapImg) ctx.drawImage(mapImg, 0, 0, w, h);
    else {
      ctx.fillStyle = (activeBiome && activeBiome.palette && activeBiome.palette.minimapBg) || '#538c45';
      ctx.fillRect(0, 0, w, h);
    }
    if (!isBig && els.minimapLabel && activeBiome) {
      els.minimapLabel.textContent = `🗺️ ${activeBiome.shortLabel || 'Meadow'} · 🔍`;
    }

    ctx.fillStyle = 'rgba(18, 30, 14, 0.12)';
    ctx.fillRect(0, 0, w, h);

    const s = isBig ? 2.15 : 1.0;

    // Bounce / Slide Pad
    const mb = World.LANDMARKS.bounceMushroom;
    if (mb) {
      ctx.fillStyle = '#ff9d2e';
      ctx.strokeStyle = '#4c2308';
      ctx.lineWidth = 2 * s;
      ctx.beginPath();
      ctx.arc(mb.x * w, mb.y * h, 6.5 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Bonus Chest
    if (!state.chest.opened) {
      const cr = 6 * s;
      ctx.fillStyle = '#ffe03b';
      ctx.strokeStyle = '#5c3008';
      ctx.lineWidth = 2 * s;
      ctx.fillRect(state.chest.x * w - cr, state.chest.y * h - cr, cr * 2, cr * 2);
      ctx.strokeRect(state.chest.x * w - cr, state.chest.y * h - cr, cr * 2, cr * 2);
    }

    // Owl / Biome NPC Marker on Big Map
    if (isBig && state.owlNpc) {
      const ox = state.owlNpc.x * w;
      const oy = state.owlNpc.y * h;
      ctx.font = 'bold 26px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('🦉', ox, oy);
    }

    // All 6 Numbered Mission Zones — large, crisp, easy to read!
    if (state.mission && state.mission.zones) {
      const zoneR = isBig ? 24 : 15;
      const fontPx = isBig ? 22 : 14;
      ctx.font = `900 ${fontPx}px "Fredoka", "Trebuchet MS", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const pulse = 0.5 + 0.5 * Math.sin((state.time || 0) * 5);

      state.mission.zones.forEach((z) => {
        const zx = z.x * w;
        const zy = z.y * h;

        if (z.state === 'active') {
          ctx.strokeStyle = `rgba(255, 240, 110, ${(0.55 + pulse * 0.45).toFixed(2)})`;
          ctx.lineWidth = isBig ? 5 : 3;
          ctx.beginPath();
          ctx.arc(zx, zy, zoneR + (isBig ? 7 : 4), 0, Math.PI * 2);
          ctx.stroke();
        }

        ctx.fillStyle =
          z.state === 'cleared' ? '#2fb84a' : z.state === 'active' ? '#1f8ef5' : '#9c521c';
        ctx.strokeStyle = z.state === 'active' ? '#fff380' : '#3d1c08';
        ctx.lineWidth = isBig ? 4 : 2.6;
        ctx.beginPath();
        ctx.arc(zx, zy, zoneR, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = z.state === 'cleared' ? '#ffffff' : '#ffe985';
        ctx.lineWidth = isBig ? 4 : 2.8;
        ctx.strokeStyle = '#361705';
        const txt = z.state === 'cleared' ? `✓${z.number}` : String(z.number);
        ctx.strokeText(txt, zx, zy + 1);
        ctx.fillText(txt, zx, zy + 1);
      });
    }

    // Active Monsters (with dramatic pulsing royal red-and-gold Boss crown marker!)
    const bossPulse = 0.5 + 0.5 * Math.sin((state.time || 0) * 6.5);
    state.monsters.forEach((m) => {
      if (!m.alive) return;
      if (m.isBoss) {
        const bx = m.x * w;
        const by = m.y * h;
        ctx.save();
        ctx.strokeStyle = `rgba(255, 214, 72, ${(0.65 + bossPulse * 0.35).toFixed(2)})`;
        ctx.fillStyle = `rgba(217, 38, 72, ${(0.28 + bossPulse * 0.2).toFixed(2)})`;
        ctx.lineWidth = isBig ? 4 : 2.6;
        ctx.beginPath();
        ctx.arc(bx, by, (14 + bossPulse * 5) * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.font = `bold ${Math.round((isBig ? 24 : 16) * (0.95 + bossPulse * 0.14))}px "Segoe UI Emoji", "Apple Color Emoji", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('👑', bx, by);
        ctx.restore();
      } else {
        ctx.fillStyle = '#ff4d4d';
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = isBig ? 2.5 : 1.5;
        ctx.beginPath();
        ctx.arc(m.x * w, m.y * h, 4.5 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    });

    // Active Auto-Route Path on Minimap & Big Map!
    if (state.autoRoute && Array.isArray(state.autoRoute.waypoints) && state.autoRoute.waypoints.length > 0) {
      ctx.save();
      ctx.strokeStyle = '#ffe966';
      ctx.lineWidth = isBig ? 5 : 2.5;
      ctx.setLineDash(isBig ? [10, 8] : [5, 4]);
      ctx.beginPath();
      ctx.moveTo(state.hero.x * w, state.hero.y * h);
      state.autoRoute.waypoints.forEach((wp) => ctx.lineTo(wp.x * w, wp.y * h));
      ctx.stroke();
      ctx.setLineDash([]);
      const lastWp = state.autoRoute.waypoints[state.autoRoute.waypoints.length - 1];
      ctx.fillStyle = '#ffe966';
      ctx.strokeStyle = '#5a2e10';
      ctx.lineWidth = isBig ? 3 : 1.5;
      ctx.beginPath();
      ctx.arc(lastWp.x * w, lastWp.y * h, isBig ? 10 : 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Hero Beacon
    const hx = state.hero.x * w;
    const hy = state.hero.y * h;
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#1b6ed6';
    ctx.lineWidth = isBig ? 5 : 3.2;
    ctx.beginPath();
    ctx.arc(hx, hy, isBig ? 14 : 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (isBig) {
      ctx.font = 'bold 16px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('⭐', hx, hy + 1);
    }
  }

  function syncEmoteStickerButton() {
    if (!els.emoteStickerBtn || !window.StarlightShop || !window.StarlightShop.getActiveSticker) return;
    const st = window.StarlightShop.getActiveSticker();
    if (st) {
      if (els.emoteStickerBtn.textContent !== st.icon) els.emoteStickerBtn.textContent = st.icon;
      els.emoteStickerBtn.title = `Stamp ${st.name} overhead!`;
      els.emoteStickerBtn.classList.remove('hidden');
    } else {
      els.emoteStickerBtn.textContent = '⭐';
      els.emoteStickerBtn.title = 'Buy stickers in Coin Shop to stamp overhead!';
    }
  }

  function triggerStickerConfetti(milestone) {
    if (typeof document === 'undefined') return;
    const layer = document.createElement('div');
    layer.className = 'sticker-confetti-layer';
    const colors = ['#ff5e8e', '#ffe04d', '#4ce67a', '#42c5ff', '#b36dff', '#ff9633'];
    for (let i = 0; i < 36; i++) {
      const p = document.createElement('span');
      p.className = 'sticker-confetti-piece';
      p.style.left = `${Math.round(Math.random() * 98)}%`;
      p.style.background = colors[i % colors.length];
      p.style.animationDelay = `${(Math.random() * 0.45).toFixed(2)}s`;
      p.style.animationDuration = `${(1.35 + Math.random() * 0.7).toFixed(2)}s`;
      layer.appendChild(p);
    }
    document.body.appendChild(layer);
    if (Audio.critFanfare) Audio.critFanfare();
    setTimeout(() => {
      if (layer.parentNode) layer.parentNode.removeChild(layer);
    }, 2300);
    return milestone;
  }

  function showToast(msg) {
    els.toastBanner.textContent = msg;
    // Always position the toast cleanly below the Mission Plaque (and Boss bar)
    // so it NEVER covers the GO or STORY buttons.
    const bossVisible = els.bossHud && !els.bossHud.classList.contains('hidden');
    const anchor = bossVisible ? els.bossHud : document.getElementById('missionPlaque');
    if (anchor && typeof anchor.getBoundingClientRect === 'function') {
      const rect = anchor.getBoundingClientRect();
      if (rect && rect.bottom > 0) {
        els.toastBanner.style.top = `${Math.round(rect.bottom + 8)}px`;
      }
    }
    els.toastBanner.classList.remove('hidden');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => els.toastBanner.classList.add('hidden'), 3400);
  }

  function setLoadingProgress(done, total, lastKey) {
    const pct = Math.round((done / Math.max(1, total)) * 100);
    els.loadingBarFill.style.width = `${pct}%`;
    els.loadingStatus.textContent = `Loaded ${lastKey} (${done}/${total})…`;
    if (done >= total) {
      setTimeout(() => els.loadingOverlay.classList.add('hidden'), 200);
    }
  }

  function init(callbacks) {
    cacheElements();
    onSwitchSessionCb = callbacks.onSwitchSession;
    onDebugToggledCb = callbacks.onDebugToggled;
    onClassSkillCb = callbacks.onClassSkill;
    onActionSkillCb = callbacks.onActionSkill;
    onHitActionCb = callbacks.onHitAction;
    onOpenMonsterEncounterCb = callbacks.onOpenMonsterEncounter;
    getGameStateCb = callbacks.getGameState;

    devModeEnabled = loadDevModeFlag();
    saveDevModeFlag(devModeEnabled);
    renderStartPage();
    if (els.startContinueBtn) els.startContinueBtn.addEventListener('click', enterFromStartPage);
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
    if (els.startParentBtn) els.startParentBtn.addEventListener('click', openParentModal);
    if (els.startSettingsBtn) els.startSettingsBtn.addEventListener('click', () => openSettings(devModeEnabled));
    if (els.startNewCancelBtn) els.startNewCancelBtn.addEventListener('click', closeStartPanels);
    if (els.startNewConfirmBtn) els.startNewConfirmBtn.addEventListener('click', confirmStartNewGame);
    if (els.startAdultInput) {
      els.startAdultInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') confirmStartNewGame();
      });
    }
    if (els.openStartPageBtn) els.openStartPageBtn.addEventListener('click', openStartPage);

    els.muteBtn.textContent = Audio.isMuted() ? '🔇' : '🔊';
    if (els.bgmBtn && Audio.isBgmMuted) {
      els.bgmBtn.textContent = Audio.isBgmMuted() ? '🔇' : '🎵';
      els.bgmBtn.addEventListener('click', () => {
        Audio.unlock();
        const isOff = Audio.toggleBgm();
        els.bgmBtn.textContent = isOff ? '🔇' : '🎵';
        if (els.settingsBgmToggle) els.settingsBgmToggle.checked = !isOff;
        showToast(isOff ? '🎵 Cozy Music OFF' : '🎵 Cozy Biome Music ON!');
      });
    }
    if (els.settingsBgmToggle && Audio.setBgmMuted) {
      els.settingsBgmToggle.addEventListener('change', () => {
        Audio.unlock();
        Audio.setBgmMuted(!els.settingsBgmToggle.checked);
        if (els.bgmBtn) els.bgmBtn.textContent = els.settingsBgmToggle.checked ? '🎵' : '🔇';
      });
    }

    // Manual HIT / Finisher + Class Skill (Q) + HEAL + Map-Unlocked Action Skills buttons
    els.hitActionBtn.addEventListener('click', () => callbacks.onHitAction());
    if (els.skillClassBtn) {
      els.skillClassBtn.addEventListener('click', () => {
        if (onClassSkillCb) onClassSkillCb();
      });
    }
    els.skillHealBtn.addEventListener('click', () => callbacks.onHealTap());
    [els.skillFrostBtn, els.skillSpinBtn, els.skillBeamBtn, els.skillMeteorBtn].forEach((btn) => {
      if (!btn) return;
      btn.addEventListener('click', () => {
        if (onActionSkillCb) onActionSkillCb(btn.dataset.actionSkill);
      });
    });

    if (els.shopTestSwingBtn) {
      els.shopTestSwingBtn.addEventListener('click', () => {
        shopTestSwingTimer = 0.48;
        Audio.swordSwing();
      });
    }

    // Developer & Test Mode wiring
    if (els.devToolsBtn) els.devToolsBtn.addEventListener('click', openDevModal);
    if (els.closeDevBtn) els.closeDevBtn.addEventListener('click', closeDevModal);
    if (els.closeDevDoneBtn) els.closeDevDoneBtn.addEventListener('click', closeDevModal);
    if (els.settingsDevModeToggle) {
      els.settingsDevModeToggle.addEventListener('change', () => {
        saveDevModeFlag(els.settingsDevModeToggle.checked);
        showToast(devModeEnabled ? '🛠️ Developer Mode ON! Use 🛠️ DEV or F9 anytime.' : '🛠️ Developer Mode OFF');
      });
    }
    if (els.openDevPanelFromSettingsBtn) {
      els.openDevPanelFromSettingsBtn.addEventListener('click', openDevModal);
    }

    const addDevCoins = (amt) => {
      const gs = getGameStateCb ? getGameStateCb() : null;
      if (gs && gs.hero) {
        gs.hero.coins += amt;
        if (window.StarlightEntities && window.StarlightEntities.syncHeroToStorage) {
          window.StarlightEntities.syncHeroToStorage(gs);
        }
      } else if (window.StarlightStorage) {
        const cur = window.StarlightStorage.getSave().hero.coins || 0;
        window.StarlightStorage.updateHero({ coins: cur + amt });
      }
      Audio.coin();
      showToast(`🛠️ Added +${amt} 🪙 Gold!`);
      renderDevModal();
    };
    if (els.devAdd100CoinsBtn) els.devAdd100CoinsBtn.addEventListener('click', () => addDevCoins(100));
    if (els.devAdd500CoinsBtn) els.devAdd500CoinsBtn.addEventListener('click', () => addDevCoins(500));
    if (els.devAddWandsBtn) {
      els.devAddWandsBtn.addEventListener('click', () => {
        if (window.StarlightStorage) {
          window.StarlightStorage.updateSection('shop', (draft) => {
            if (!draft.consumables) draft.consumables = { fiftyFifty: 0 };
            draft.consumables.fiftyFifty = Math.min(99, (draft.consumables.fiftyFifty || 0) + 5);
          });
        }
        Audio.hintChime();
        showToast('🛠️ Added +5 🪄 50/50 Star Wands!');
        renderDevModal();
      });
    }
    if (els.devOpenShopBtn) els.devOpenShopBtn.addEventListener('click', openShopModal);
    if (els.devUnlockAllShopBtn) {
      els.devUnlockAllShopBtn.addEventListener('click', () => {
        if (window.StarlightShop && window.StarlightShop.unlockAllItems) {
          window.StarlightShop.unlockAllItems();
        }
        Audio.chestOpen();
        showToast('🎁 Unlocked ALL Capes, Swords, Hats, Pets, Pet Auras & Stickers!');
        renderDevModal();
      });
    }
    if (els.devResetShopBtn) {
      els.devResetShopBtn.addEventListener('click', () => {
        if (window.StarlightShop && window.StarlightShop.resetShopItems) {
          window.StarlightShop.resetShopItems();
        }
        const gs = getGameStateCb ? getGameStateCb() : null;
        if (gs && window.StarlightEntities && window.StarlightEntities.applyEquipment) {
          window.StarlightEntities.applyEquipment(gs);
        }
        Audio.hintChime();
        showToast('🧹 Reset Coin Shop items & equipment to defaults.');
        renderDevModal();
      });
    }
    if (els.devUnlockSkillsToggle) {
      els.devUnlockSkillsToggle.addEventListener('change', () => {
        if (window.StarlightEntities && window.StarlightEntities.setDevUnlockAllSkills) {
          window.StarlightEntities.setDevUnlockAllSkills(els.devUnlockSkillsToggle.checked);
        }
        Audio.hintChime();
        showToast(
          els.devUnlockSkillsToggle.checked
            ? '⚡ All 4 Map Action Skills Unlocked (Keys 3–6)!'
            : '🔒 Skills back to map-progression unlock.'
        );
        renderDevModal();
      });
    }
    if (els.devResetCdsBtn) {
      els.devResetCdsBtn.addEventListener('click', () => {
        const gs = getGameStateCb ? getGameStateCb() : null;
        if (gs && gs.hero && gs.hero.cooldowns) {
          Object.keys(gs.hero.cooldowns).forEach((k) => { gs.hero.cooldowns[k] = 0; });
        }
        Audio.hintChime();
        showToast('🔄 All skill cooldowns reset!');
      });
    }
    if (els.devFeverBtn) {
      els.devFeverBtn.addEventListener('click', () => {
        const gs = getGameStateCb ? getGameStateCb() : null;
        if (gs && gs.hero) {
          gs.hero.feverTimer = gs.hero.feverDuration || 18;
          gs.hero.comboCount = 3;
        }
        Audio.critFanfare();
        closeDevModal();
        showToast('🌟 Rainbow Fever activated!');
      });
    }
    if (els.devFullHealBtn) {
      els.devFullHealBtn.addEventListener('click', () => {
        const gs = getGameStateCb ? getGameStateCb() : null;
        if (gs && gs.hero) {
          gs.hero.hp = gs.hero.maxHp;
          gs.hero.mp = gs.hero.maxMp;
          gs.hero.shieldTimer = 10;
        }
        Audio.skillBlast('heal');
        showToast('❤️ Hero fully healed with a 10s Golden Shield!');
      });
    }
    if (els.devSpawnBossBtn) {
      els.devSpawnBossBtn.addEventListener('click', () => {
        const gs = getGameStateCb ? getGameStateCb() : null;
        if (gs && window.StarlightEntities && window.StarlightMissions) {
          gs.monsters = [];
          gs.engagedMonsterId = null;
          gs.mission.stageIndex = 4;
          gs.mission.phase = 'battle';
          const z = window.StarlightMissions.getActiveZone(gs.mission) || gs.mission.zones[0];
          const wave = window.StarlightMissions.getWaveTemplate(4, gs.biomeId);
          window.StarlightEntities.spawnStageSquad(gs, z, wave);
          gs.hero.x = Math.max(0.12, Math.min(0.88, z.x - 0.08));
          gs.hero.y = z.y;
        }
        Audio.bossWarning();
        closeDevModal();
        showToast('👑 Stage 5 Boss spawned right ahead!');
      });
    }
    if (els.devClearStageBtn) {
      els.devClearStageBtn.addEventListener('click', () => {
        const gs = getGameStateCb ? getGameStateCb() : null;
        if (gs && gs.monsters) {
          gs.monsters.forEach((m) => { m.alive = false; m.hp = 0; });
          gs.engagedMonsterId = null;
        }
        Audio.critFanfare();
        closeDevModal();
        showToast('✅ Current squad cleared!');
      });
    }
    if (els.devLevelUpBtn) {
      els.devLevelUpBtn.addEventListener('click', () => {
        const gs = getGameStateCb ? getGameStateCb() : null;
        if (gs && gs.hero) {
          gs.hero.level += 1;
          if (window.StarlightEntities && window.StarlightEntities.applyEquipment) {
            window.StarlightEntities.applyEquipment(gs);
          } else {
            gs.hero.maxHp = 120 + (gs.hero.level - 1) * 20;
          }
          gs.hero.hp = gs.hero.maxHp;
          if (window.StarlightEntities && window.StarlightEntities.syncHeroToStorage) {
            window.StarlightEntities.syncHeroToStorage(gs);
          }
        }
        Audio.levelUp();
        showToast('⬆️ Hero leveled up!');
      });
    }
    document.querySelectorAll('.dev-warp-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const bId = btn.dataset.devBiome;
        const mult = Number(btn.dataset.devMult) || 1;
        MathEngine.setUnlockAll(true);
        if (els.unlockAllToggle) els.unlockAllToggle.checked = true;
        if (els.settingsUnlockAllToggle) els.settingsUnlockAllToggle.checked = true;
        closeDevModal();
        if (onSwitchSessionCb) onSwitchSessionCb(mult, bId, 'multiply');
      });
    });
    if (els.devUnlockAllMapsBtn) {
      els.devUnlockAllMapsBtn.addEventListener('click', () => {
        MathEngine.setUnlockAll(true);
        if (els.unlockAllToggle) els.unlockAllToggle.checked = true;
        if (els.settingsUnlockAllToggle) els.settingsUnlockAllToggle.checked = true;
        Audio.critFanfare();
        showToast('🔓 All 5 Maps & Sessions ×1–×10 unlocked!');
        renderDevModal();
      });
    }
    if (els.devUnlockAlbumBtn) {
      els.devUnlockAlbumBtn.addEventListener('click', () => {
        if (window.StarlightCollection && window.StarlightBiomes) {
          const allMobs = window.StarlightBiomes.getAllMonsters();
          allMobs.forEach((m) => {
            window.StarlightCollection.recordMonsterDefeat(m.id, `${m.factBadge} ★`, { shiny: true });
          });
        }
        Audio.starCard();
        showToast('✨ Unlocked all 20 Shiny Monster Cards in the Album!');
      });
    }
    if (els.devCompleteDailyBtn) {
      els.devCompleteDailyBtn.addEventListener('click', () => {
        if (window.StarlightDaily) {
          for (let i = 0; i < 6; i++) window.StarlightDaily.recordSpellSolved();
        }
        Audio.critFanfare();
        showToast('🎯 Daily Quest filled to 6/6 — ready to claim!');
      });
    }
    if (els.devToggleDebugBtn) {
      els.devToggleDebugBtn.addEventListener('click', () => {
        const next = !(els.settingsDebugToggle && els.settingsDebugToggle.checked);
        if (els.settingsDebugToggle) els.settingsDebugToggle.checked = next;
        if (onDebugToggledCb) onDebugToggledCb(next);
        showToast(next ? '🗺️ Collision Debug Overlay ON' : '🗺️ Collision Debug Overlay OFF');
      });
    }
    if (els.devGiveStarsBtn) {
      els.devGiveStarsBtn.addEventListener('click', () => {
        for (let s = 1; s <= 9; s++) MathEngine.completeSession(s, 0);
        Audio.levelUp();
        showToast('⭐ Max Pet Evolution unlocked (27 Stars)!');
        renderDevModal();
      });
    }

    // Clue Plaque 💡 HINT button
    els.clueHintBtn.addEventListener('click', () => {
      const gs = getGameStateCb ? getGameStateCb() : null;
      if (gs && gs.mission && gs.mission.activeClue) {
        showStandaloneHint(gs.mission.activeClue, `🦉 Clue Helper: Find Signpost for ${gs.mission.activeClue.prompt}`);
      } else {
        showToast('💡 Tap HINT during any math question or signpost clue for a picture trick!');
      }
    });

    // Math Bar & Hint Card controls
    if (els.voiceSpeakBtn) {
      els.voiceSpeakBtn.addEventListener('click', () => {
        if (!window.StarlightVoice || !activeMath) return;
        if (!window.StarlightVoice.isSupported()) {
          showToast('🗣️ Voice read-aloud is not supported in this browser.');
          return;
        }
        window.StarlightVoice.speakProblem(activeMath.problem, { force: true });
      });
    }
    if (els.practiceVoiceBtn) {
      els.practiceVoiceBtn.addEventListener('click', () => {
        if (!window.StarlightVoice || !practiceState || !practiceState.currentProblem) return;
        window.StarlightVoice.speakProblem(practiceState.currentProblem, { force: true });
      });
    }
    if (els.fiftyFiftyBtn) els.fiftyFiftyBtn.addEventListener('click', triggerFiftyFifty);
    els.hintToggleBtn.addEventListener('click', toggleMathHint);
    els.closeHintBtn.addEventListener('click', () => {
      if (activeMath) els.hintCard.classList.add('hidden');
      else hideStandaloneHint();
    });
    els.cancelMathBtn.addEventListener('pointerdown', (e) => e.stopPropagation());
    els.cancelMathBtn.addEventListener('click', (e) => { e.stopPropagation(); closeMathChallenge(true); });
    els.mathAnswersRow.querySelectorAll('.answer-btn').forEach((btn) => {
      btn.addEventListener('click', () => handleAnswerPick(Number(btn.dataset.idx)));
    });

    // Top-right & Top-left Utility Buttons
    if (els.hudPortraitBtn) els.hudPortraitBtn.addEventListener('click', openProfileModal);
    if (els.hudProfileBtn) els.hudProfileBtn.addEventListener('click', openProfileModal);
    if (els.closeProfileBtn) els.closeProfileBtn.addEventListener('click', closeProfileModal);
    if (els.saveProfileDoneBtn) {
      els.saveProfileDoneBtn.addEventListener('click', () => {
        if (window.StarlightStorage && els.profileNameInput) {
          const clean = els.profileNameInput.value.replace(/[<>]/g, '').trim() || 'Star Knight';
          window.StarlightStorage.updateHero({ name: clean });
        }
        closeProfileModal();
        Audio.hintChime();
      });
    }
    if (els.profileNameInput) {
      els.profileNameInput.addEventListener('input', () => {
        if (!window.StarlightStorage) return;
        const clean = els.profileNameInput.value.replace(/[<>]/g, '').trim() || 'Star Knight';
        window.StarlightStorage.updateHero({ name: clean });
      });
    }
    if (els.profileAvatarRow) {
      els.profileAvatarRow.querySelectorAll('.profile-avatar-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (!window.StarlightStorage) return;
          window.StarlightStorage.updateSection('profile', { avatar: btn.dataset.avatar || '⚔️' });
          Audio.hintChime();
          renderProfileModal();
        });
      });
    }
    if (els.emoteToggleBtn && els.emoteTray) {
      els.emoteToggleBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const isHidden = els.emoteTray.classList.toggle('hidden');
        els.emoteToggleBtn.setAttribute('aria-expanded', String(!isHidden));
        els.emoteToggleBtn.classList.toggle('open', !isHidden);
        Audio.hintChime();
      });
      els.emoteTray.querySelectorAll('.emote-pick-btn').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const gs = getGameStateCb ? getGameStateCb() : null;
          if (btn.dataset.stickerStamp === 'true') {
            const activeSt = window.StarlightShop && window.StarlightShop.getActiveSticker
              ? window.StarlightShop.getActiveSticker()
              : null;
            if (!activeSt) {
              showToast('⭐ Collect a sticker in the Coin Shop first to stamp it overhead!');
            } else if (gs && window.StarlightEntities && window.StarlightEntities.triggerHeroEmote) {
              window.StarlightEntities.triggerHeroEmote(gs, activeSt.icon, 2.8, { isSticker: true, stickerName: activeSt.name });
              if (window.StarlightEntities.spawnSparkles) {
                window.StarlightEntities.spawnSparkles(gs, gs.hero.x, gs.hero.y - 0.04, '#ffe866', 14, 0.09);
              }
              showToast(`✨ Stamped ${activeSt.icon} ${activeSt.name}!`);
            }
          } else {
            const emoji = btn.dataset.emote || '❤️';
            if (gs && window.StarlightEntities && window.StarlightEntities.triggerHeroEmote) {
              window.StarlightEntities.triggerHeroEmote(gs, emoji, 2.5);
            }
          }
          if (Audio.petChirp) Audio.petChirp();
          else Audio.hintChime();
          els.emoteTray.classList.add('hidden');
          els.emoteToggleBtn.setAttribute('aria-expanded', 'false');
          els.emoteToggleBtn.classList.remove('open');
        });
      });
    }
    if (els.minimapToggleBtn && els.hudTopRight) {
      els.minimapToggleBtn.addEventListener('click', () => {
        const expanded = els.hudTopRight.classList.toggle('minimap-expanded');
        els.minimapToggleBtn.setAttribute('aria-expanded', String(expanded));
        Audio.hintChime();
      });
    }
    if (els.replayTutorialBtn) {
      els.replayTutorialBtn.addEventListener('click', () => {
        if (window.StarlightStorage) {
          window.StarlightStorage.updateSection('profile', { tutorialDone: false, tutorialStep: 0, tutorialReplay: true });
        }
        closeProfileModal();
        showToast('🦉 Guided Tour restarted!');
        // Show Step 1 immediately instead of waiting for the next HUD tick.
        const gs = getGameStateCb ? getGameStateCb() : null;
        if (gs) updateTutorialCoach(gs);
      });
    }
    if (els.tutorialCoachNextBtn) {
      els.tutorialCoachNextBtn.addEventListener('click', advanceTutorial);
    }
    if (els.tutorialCoachDismissBtn) {
      els.tutorialCoachDismissBtn.addEventListener('click', () => {
        finishTutorial();
        showToast('🦉 Tour skipped — replay it anytime from your Hero Profile.');
        Audio.hintChime();
      });
    }
    els.sessionsBtn.addEventListener('click', openSessionsModal);
    els.hudSessionPill.addEventListener('click', openSessionsModal);
    els.bookBtn.addEventListener('click', () => callbacks.onOpenSpellbook());
    els.settingsBtn.addEventListener('click', () => callbacks.onOpenSettings());
    els.muteBtn.addEventListener('click', () => {
      const m = Audio.toggleMute();
      els.muteBtn.textContent = m ? '🔇' : '🔊';
      els.settingsSoundToggle.checked = !m;
    });

    if (els.fullscreenBtn) {
      els.fullscreenBtn.addEventListener('click', () => {
        const doc = document;
        const el = doc.documentElement;
        const isFs = doc.fullscreenElement || doc.webkitFullscreenElement;
        if (!isFs) {
          const req = el.requestFullscreen || el.webkitRequestFullscreen;
          if (req) req.call(el).catch(() => {});
        } else {
          const exit = doc.exitFullscreen || doc.webkitExitFullscreen;
          if (exit) exit.call(doc).catch(() => {});
        }
      });
    }

    // Sessions Modal
    els.closeSessionsBtn.addEventListener('click', closeSessionsModal);
    els.unlockAllToggle.addEventListener('change', () => {
      MathEngine.setUnlockAll(els.unlockAllToggle.checked);
      renderSessionsGrid();
    });

    // Victory / session summary Modal
    if (els.victoryShopBtn) {
      els.victoryShopBtn.addEventListener('click', () => {
        closeVictoryModal();
        activeShopGroup = 'gear';
        activeShopCategory = 'all';
        openShopModal();
        returnToVictoryAfter = 'shop';
      });
    }
    if (els.victoryAlbumBtn) {
      els.victoryAlbumBtn.addEventListener('click', () => {
        closeVictoryModal();
        openAlbumModal();
        returnToVictoryAfter = 'album';
      });
    }
    if (els.cardDropDoneBtn) {
      els.cardDropDoneBtn.addEventListener('click', () => closeCardDropModal(false));
    }
    if (els.cardDropAlbumBtn) {
      els.cardDropAlbumBtn.addEventListener('click', () => closeCardDropModal(true));
    }
    if (els.sessionsModeTabs) {
      els.sessionsModeTabs.querySelectorAll('.sessions-mode-tab').forEach((tabBtn) => {
        tabBtn.addEventListener('click', () => {
          activeSessionsTab = tabBtn.dataset.questTab || 'muldiv';
          hideSessionsConfirm();
          renderSessionsGrid();
          Audio.hintChime();
        });
      });
    }
    if (els.sessionsConfirmGoBtn) {
      els.sessionsConfirmGoBtn.addEventListener('click', () => {
        const pending = pendingSessionSwitch;
        hideSessionsConfirm();
        closeSessionsModal();
        if (pending && onSwitchSessionCb) {
          onSwitchSessionCb(pending.multiplier, pending.biomeId, pending.questMode);
          showToast(`✨ Switched to ${formatQuestModeLabel(pending.questMode)} — fresh quest started!`);
        }
      });
    }
    if (els.sessionsConfirmCancelBtn) {
      els.sessionsConfirmCancelBtn.addEventListener('click', () => {
        hideSessionsConfirm();
        Audio.hintChime();
      });
    }
    els.victoryNextBtn.addEventListener('click', () => {
      const nextM = Number(els.victoryNextBtn.dataset.nextMult || 2);
      const nextBiome = els.victoryNextBtn.dataset.nextBiome || null;
      const nextMode = els.victoryNextBtn.dataset.nextMode || 'multiply';
      closeVictoryModal();
      lastVictory = null;
      returnToVictoryAfter = null;
      if (onSwitchSessionCb) onSwitchSessionCb(nextM, nextBiome, nextMode);
    });
    els.victoryReplayBtn.addEventListener('click', () => {
      const replayM = Number(els.victoryReplayBtn.dataset.replayMult || 1);
      const replayBiome = els.victoryReplayBtn.dataset.replayBiome || null;
      const replayMode = els.victoryReplayBtn.dataset.replayMode || 'multiply';
      closeVictoryModal();
      lastVictory = null;
      returnToVictoryAfter = null;
      if (onSwitchSessionCb) onSwitchSessionCb(replayM, replayBiome, replayMode);
    });
    els.victoryMapBtn.addEventListener('click', () => {
      closeVictoryModal();
      lastVictory = null;
      returnToVictoryAfter = null;
      openSessionsModal();
    });

    if (els.chestRewardDoneBtn) els.chestRewardDoneBtn.addEventListener('click', closeChestRewardModal);
    if (els.stageSummaryGoBtn) els.stageSummaryGoBtn.addEventListener('click', () => closeStageSummaryModal(true));
    if (els.stageSummaryExploreBtn) els.stageSummaryExploreBtn.addEventListener('click', () => closeStageSummaryModal(false));

    // Spellbook Modal
    els.closeSpellbookBtn.addEventListener('click', closeSpellbook);
    els.spellbookPracticeAllBtn.addEventListener('click', () => startPractice(null, callbacks.getGameState()));
    if (els.practiceWeakBtn) {
      els.practiceWeakBtn.addEventListener('click', () => startPractice(null, callbacks.getGameState(), 'weak'));
    }
    document.querySelectorAll('.book-tab').forEach((tab) => {
      tab.addEventListener('click', () => {
        activeSpellTab = tab.dataset.tab;
        document.querySelectorAll('.book-tab').forEach((t) => t.classList.toggle('active', t === tab));
        els.practicePanel.classList.add('hidden');
        els.spellbookGrid.classList.remove('hidden');
        renderSpellbookCards(callbacks.getGameState());
      });
    });
    els.practiceBackBtn.addEventListener('click', () => {
      els.practicePanel.classList.add('hidden');
      els.spellbookGrid.classList.remove('hidden');
      renderSpellbookCards(callbacks.getGameState());
    });
    if (els.practiceHintBtn) els.practiceHintBtn.addEventListener('click', () => showPracticeHint(false));
    if (els.practiceFiftyFiftyBtn) {
      els.practiceFiftyFiftyBtn.addEventListener('click', triggerPracticeFiftyFifty);
    }
    if (els.minimapBtn) els.minimapBtn.addEventListener('click', openBigMapModal);
    if (els.closeBigMapBtn) els.closeBigMapBtn.addEventListener('click', closeBigMapModal);
    if (els.bigMapCanvas) {
      els.bigMapCanvas.addEventListener('pointerdown', (e) => {
        const gs = getGameStateCb ? getGameStateCb() : null;
        if (!gs || !window.StarlightEntities || !window.StarlightEntities.setAutoRoute) return;
        Audio.unlock();
        const rect = els.bigMapCanvas.getBoundingClientRect();
        const nx = Math.max(0.04, Math.min(0.96, (e.clientX - rect.left) / Math.max(1, rect.width)));
        const ny = Math.max(0.06, Math.min(0.94, (e.clientY - rect.top) / Math.max(1, rect.height)));

        // Bonus C: Snap cleanly to tapped Signpost, Owl Sage, or Bounce Pad!
        let targetX = nx;
        let targetY = ny;
        let label = 'Destination';
        if (gs.mission && Array.isArray(gs.mission.zones)) {
          const hitZone = gs.mission.zones.find((z) => Math.hypot(z.x - nx, z.y - ny) < 0.065);
          if (hitZone) {
            targetX = hitZone.x;
            targetY = hitZone.y;
            label = `Zone #${hitZone.number}`;
          }
        }
        if (label === 'Destination' && gs.owlNpc && Math.hypot(gs.owlNpc.x - nx, gs.owlNpc.y - ny) < 0.065) {
          targetX = gs.owlNpc.x;
          targetY = gs.owlNpc.y + 0.03;
          label = 'Owl Sage';
        }
        const mb = World.LANDMARKS && World.LANDMARKS.bounceMushroom;
        if (label === 'Destination' && mb && Math.hypot(mb.x - nx, mb.y - ny) < 0.065) {
          targetX = mb.x;
          targetY = mb.y;
          label = mb.label || 'Bounce Pad';
        }

        const route = window.StarlightEntities.setAutoRoute(gs, targetX, targetY, label);
        if (route && route.ok) {
          Audio.hintChime();
          closeBigMapModal();
          showToast(`🧭 Auto-routing to ${label}! (Move joystick anytime to cancel)`);
        } else {
          if (Audio.wrongDeiDei) Audio.wrongDeiDei();
          else Audio.wrongBonk();
          showToast('🌊 Tap a walkable trail, signpost, or clearing on the map!');
        }
      });
    }
    if (els.bigMapModal) {
      els.bigMapModal.addEventListener('click', (e) => {
        if (e.target === els.bigMapModal) closeBigMapModal();
      });
    }
    els.practiceAnswers.querySelectorAll('.answer-btn').forEach((btn) => {
      btn.addEventListener('click', () => handlePracticeAnswer(Number(btn.dataset.pidx)));
    });
    els.practiceAgainBtn.addEventListener('click', () => {
      if (practiceState) startPractice(practiceState.ruleId, callbacks.getGameState(), practiceState.mode);
    });
    els.practiceDoneBtn.addEventListener('click', closeSpellbook);

    // Monster Card Album, Certificate & Coin Shop
    if (els.albumBtn) els.albumBtn.addEventListener('click', openAlbumModal);
    if (els.closeAlbumBtn) els.closeAlbumBtn.addEventListener('click', closeAlbumModal);
    if (els.openCertificateBtn) els.openCertificateBtn.addEventListener('click', openCertificateModal);
    if (els.closeCertificateBtn) els.closeCertificateBtn.addEventListener('click', closeCertificateModal);
    if (els.certNameInput) {
      els.certNameInput.addEventListener('input', () => {
        if (!window.StarlightCertificate) return;
        const nextName = window.StarlightCertificate.setChildName(els.certNameInput.value);
        if (els.certHeroNameDisplay) els.certHeroNameDisplay.textContent = nextName;
      });
    }
    if (els.printCertBtn) {
      els.printCertBtn.addEventListener('click', () => {
        if (typeof window.print === 'function') window.print();
      });
    }
    if (els.downloadCertBtn) {
      els.downloadCertBtn.addEventListener('click', () => {
        if (!window.StarlightCertificate) return;
        const svg = window.StarlightCertificate.buildCertificateSvg();
        const safeName = window.StarlightCertificate.getChildName().toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'hero';
        try {
          const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `starlight-certificate-${safeName}.svg`;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          setTimeout(() => URL.revokeObjectURL(url), 1000);
          showToast('🏅 Certificate saved as printable SVG!');
        } catch (_) {
          showToast('🖨️ Use the Print button to print your Certificate!');
        }
      });
    }
    if (els.shopBtn) els.shopBtn.addEventListener('click', openShopModal);
    if (els.hudGearPill) els.hudGearPill.addEventListener('click', openShopModal);
    if (els.closeShopBtn) els.closeShopBtn.addEventListener('click', closeShopModal);
    if (els.shopCategoryTabs) {
      els.shopCategoryTabs.querySelectorAll('.album-tab-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const grpKey = btn.dataset.shopGroup || 'gear';
          activeShopGroup = grpKey;
          const grp = SHOP_GROUPS[grpKey] || SHOP_GROUPS.gear;
          activeShopCategory = grp.cats[0].id;
          if (els.shopGrid) els.shopGrid.scrollTop = 0;
          renderShopModal();
        });
      });
    }

    // Daily Quest Modal
    if (els.dailyBtn) els.dailyBtn.addEventListener('click', openDailyModal);
    if (els.closeDailyBtn) els.closeDailyBtn.addEventListener('click', closeDailyModal);
    if (els.claimDailyBtn) {
      els.claimDailyBtn.addEventListener('click', () => {
        if (!window.StarlightDaily) return;
        const gs = getGameStateCb ? getGameStateCb() : null;
        const res = window.StarlightDaily.claimReward(gs);
        if (res.ok) {
          Audio.levelUp();
          showToast(`🎉 Daily Quest Reward Claimed: ${res.reward.icon} ${res.reward.label}!`);
          renderDailyModal();
        }
      });
    }

    // Kid quests: GO button, story chain, picture guide deep links
    if (els.questGoBtn) els.questGoBtn.addEventListener('click', goToQuest);
    if (els.storyQuestBtn) els.storyQuestBtn.addEventListener('click', openStoryModal);
    if (els.closeStoryBtn) els.closeStoryBtn.addEventListener('click', closeStoryModal);
    if (els.claimStoryBtn) {
      els.claimStoryBtn.addEventListener('click', () => {
        if (!window.StarlightStory) return;
        const gs = getGameStateCb ? getGameStateCb() : null;
        const res = window.StarlightStory.claimCurrent(gs);
        if (res.ok) {
          Audio.levelUp();
          showToast(`📜 ${res.quest.title} done: +${res.quest.coins}🪙${res.quest.starCards ? ` +${res.quest.starCards}⭐` : ''}!`);
          renderStoryModal();
        } else if (res.error) {
          showToast(`📜 ${res.error}`);
        }
      });
    }
    if (els.openGuideBtn) els.openGuideBtn.addEventListener('click', openGuideBook);
    document.querySelectorAll('[data-guide-action]').forEach((btn) => {
      btn.addEventListener('click', () => guideAction(btn.dataset.guideAction));
    });

    // Parent Report Modal
    if (els.openParentReportBtn) {
      els.openParentReportBtn.addEventListener('click', openParentModal);
    }
    if (els.closeParentBtn) {
      els.closeParentBtn.addEventListener('click', closeParentModal);
    }
    function tryUnlockParentPin() {
      if (!window.StarlightParent || !els.parentPinInput) return;
      if (window.StarlightParent.verifyPin(els.parentPinInput.value)) {
        if (els.parentPinError) els.parentPinError.textContent = '';
        if (els.parentPinGate) els.parentPinGate.classList.add('hidden');
        if (els.parentSetupGate) els.parentSetupGate.classList.add('hidden');
        if (els.parentDashboard) els.parentDashboard.classList.remove('hidden');
        renderParentDashboard();
        Audio.hintChime();
      } else {
        if (els.parentPinError) els.parentPinError.textContent = 'Incorrect 4-digit PIN.';
        Audio.wrongBonk();
      }
    }
    function tryParentSetupUnlock() {
      if (!window.StarlightParent || !els.parentAdultAnswerInput || !els.parentSetupPinInput) return;
      if (!window.StarlightParent.verifyAdultAnswer(activeAdultChallenge, els.parentAdultAnswerInput.value)) {
        if (els.parentSetupError) els.parentSetupError.textContent = 'Check the adult math answer and try again.';
        Audio.wrongBonk();
        return;
      }
      const res = window.StarlightParent.setPin(els.parentSetupPinInput.value);
      if (!res.ok) {
        if (els.parentSetupError) els.parentSetupError.textContent = res.error;
        Audio.wrongBonk();
        return;
      }
      if (els.parentSetupError) els.parentSetupError.textContent = '';
      if (els.parentSetupGate) els.parentSetupGate.classList.add('hidden');
      if (els.parentPinGate) els.parentPinGate.classList.add('hidden');
      if (els.parentDashboard) els.parentDashboard.classList.remove('hidden');
      renderParentDashboard();
      Audio.hintChime();
      showToast('🔐 Parent PIN saved!');
    }
    if (els.parentPinUnlockBtn) {
      els.parentPinUnlockBtn.addEventListener('click', tryUnlockParentPin);
    }
    if (els.parentForgotPinBtn) {
      els.parentForgotPinBtn.addEventListener('click', showParentSetupGate);
    }
    if (els.parentSetupUnlockBtn) {
      els.parentSetupUnlockBtn.addEventListener('click', tryParentSetupUnlock);
    }
    if (els.parentPinInput) {
      els.parentPinInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') tryUnlockParentPin();
      });
    }
    if (els.parentSetupPinInput) {
      els.parentSetupPinInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') tryParentSetupUnlock();
      });
    }
    if (els.parentSavePinBtn && els.parentNewPinInput) {
      els.parentSavePinBtn.addEventListener('click', () => {
        if (!window.StarlightParent) return;
        const res = window.StarlightParent.setPin(els.parentNewPinInput.value);
        if (els.parentPinSaveStatus) {
          els.parentPinSaveStatus.textContent = res.ok ? '✅ PIN updated!' : `⚠️ ${res.error}`;
          els.parentPinSaveStatus.classList.toggle('is-ok', !!res.ok);
          els.parentPinSaveStatus.classList.toggle('is-error', !res.ok);
        }
        if (res.ok) els.parentNewPinInput.value = '';
      });
    }
    if (els.parentExportBtn && els.exportSaveFileBtn) {
      els.parentExportBtn.addEventListener('click', () => els.exportSaveFileBtn.click());
    }

    // Settings Modal
    els.closeSettingsBtn.addEventListener('click', closeSettings);
    els.closeSettingsDoneBtn.addEventListener('click', closeSettings);
    els.settingsSoundToggle.addEventListener('change', () => {
      const muted = !els.settingsSoundToggle.checked;
      Audio.setMuted(muted);
      els.muteBtn.textContent = muted ? '🔇' : '🔊';
    });
    if (els.settingsVoiceToggle) {
      els.settingsVoiceToggle.addEventListener('change', () => {
        if (!window.StarlightVoice) return;
        const on = window.StarlightVoice.setEnabled(els.settingsVoiceToggle.checked);
        if (on) {
          window.StarlightVoice.speak('Voice reading is on! Ready for math adventure!', { force: true });
          showToast('🗣️ Voice Read-Aloud ON');
        } else {
          showToast('🗣️ Voice Read-Aloud OFF');
        }
      });
    }
    els.settingsDebugToggle.addEventListener('change', () => {
      if (onDebugToggledCb) onDebugToggledCb(els.settingsDebugToggle.checked);
    });
    els.settingsUnlockAllToggle.addEventListener('change', () => {
      MathEngine.setUnlockAll(els.settingsUnlockAllToggle.checked);
      els.unlockAllToggle.checked = els.settingsUnlockAllToggle.checked;
    });

    if (els.exportSaveFileBtn) {
      els.exportSaveFileBtn.addEventListener('click', () => {
        const store = window.StarlightStorage;
        if (!store) return;
        const json = store.exportSaveString();
        const dateTag = new Date().toISOString().slice(0, 10);
        const filename = `starlight-meadows-save-v${store.SCHEMA_VERSION}-${dateTag}.json`;
        try {
          const blob = new Blob([json], { type: 'application/json' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = filename;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          setTimeout(() => URL.revokeObjectURL(url), 1000);
          setSaveStatus(`✅ Downloaded ${filename}`, 'ok');
        } catch (_) {
          if (els.saveCodeInput) els.saveCodeInput.value = json;
          setSaveStatus('⚠️ Download blocked — copy the save code above instead.', 'error');
        }
      });
    }

    if (els.copySaveCodeBtn) {
      els.copySaveCodeBtn.addEventListener('click', () => {
        const store = window.StarlightStorage;
        if (!store) return;
        const json = store.exportSaveString();
        if (els.saveCodeInput) {
          els.saveCodeInput.value = json;
          els.saveCodeInput.focus();
          els.saveCodeInput.select();
        }
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard
            .writeText(json)
            .then(() => setSaveStatus('📋 Save code copied! Paste it on another device.', 'ok'))
            .catch(() => {
              try {
                document.execCommand('copy');
              } catch (_) {}
              setSaveStatus('📋 Save code ready in the box above (Ctrl+C / Copy).', 'ok');
            });
        } else {
          try {
            document.execCommand('copy');
          } catch (_) {}
          setSaveStatus('📋 Save code copied! Paste it on another device.', 'ok');
        }
      });
    }

    function applyImportedSaveText(text) {
      const store = window.StarlightStorage;
      if (!store) return;
      const res = store.importSaveString(text);
      if (!res.ok) {
        setSaveStatus(`⚠️ ${res.error}`, 'error');
        return;
      }
      els.settingsUnlockAllToggle.checked = !!MathEngine.getSessionProgress().unlockAll;
      els.unlockAllToggle.checked = els.settingsUnlockAllToggle.checked;
      setSaveStatus('✅ Save restored! Progress & coins updated.', 'ok');
      showToast(`✨ Save restored! Welcome back to Session ×${MathEngine.getActiveSession()}!`);
    }

    if (els.importSaveFileBtn && els.importSaveFileInput) {
      els.importSaveFileBtn.addEventListener('click', () => {
        els.importSaveFileInput.value = '';
        els.importSaveFileInput.click();
      });
      els.importSaveFileInput.addEventListener('change', () => {
        const file = els.importSaveFileInput.files && els.importSaveFileInput.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => applyImportedSaveText(String(reader.result || ''));
        reader.onerror = () => setSaveStatus('⚠️ Could not read that file. Your progress is safe.', 'error');
        reader.readAsText(file);
        els.importSaveFileInput.value = '';
      });
    }

    if (els.importSaveCodeBtn) {
      els.importSaveCodeBtn.addEventListener('click', () => {
        const text = els.saveCodeInput ? els.saveCodeInput.value.trim() : '';
        applyImportedSaveText(text);
      });
    }

    if (els.pwaInstallBtn) {
      els.pwaInstallBtn.addEventListener('click', async () => {
        if (!window.StarlightPWA) return;
        const res = await window.StarlightPWA.triggerInstall();
        updatePwaStatusUi();
        if (res.ok) showToast('📲 Starlight Meadows installed for offline play!');
      });
    }
    if (window.StarlightPWA && window.StarlightPWA.subscribe) {
      window.StarlightPWA.subscribe(() => updatePwaStatusUi());
    }

    els.resetProgressBtn.addEventListener('click', () => {
      if (!resetConfirmArmed) {
        resetConfirmArmed = true;
        els.resetProgressBtn.textContent = 'Tap Again to Confirm Reset';
        els.resetProgressBtn.classList.add('confirm-armed');
        els.resetProgressBtn.dataset.confirm = 'true';
        setSaveStatus('⚠️ Tap again within 4 seconds to reset all stars & coins.', 'error');
        resetConfirmTimer = setTimeout(disarmResetConfirm, 4000);
        return;
      }
      disarmResetConfirm();
      if (window.StarlightStorage) {
        window.StarlightStorage.resetSave();
      } else {
        MathEngine.resetMastery();
        if (onSwitchSessionCb) onSwitchSessionCb(1);
      }
      closeSettings();
      showToast('✨ Progress reset! Back to Session ×1!');
    });
  }

  return {
    init,
    setLoadingProgress,
    updateHud,
    showToast,
    showStandaloneHint,
    hideStandaloneHint,
    onWrongZoneGentle,
    openBigMapModal,
    closeBigMapModal,
    openMathChallenge,
    closeMathChallenge,
    toggleMathHint,
    handleAnswerPick,
    tickMathTimer,
    openSessionsModal,
    closeSessionsModal,
    openAlbumModal,
    closeAlbumModal,
    openCertificateModal,
    closeCertificateModal,
    openShopModal,
    closeShopModal,
    openDevModal,
    closeDevModal,
    openDailyModal,
    closeDailyModal,
    openStoryModal,
    closeStoryModal,
    goToQuest,
    questObjective,
    guideAction,
    openGuideBook,
    openParentModal,
    closeParentModal,
    openProfileModal,
    closeProfileModal,
    openStartPage,
    closeStartPage,
    renderStartPage,
    isStartPageOpen,
    openChestRewardModal,
    closeChestRewardModal,
    isPortrait,
    openVictoryModal,
    closeVictoryModal,
    openNextCardDrop,
    closeCardDropModal,
    TUTORIAL_STEPS,
    openSpellbook,
    closeSpellbook,
    openSettings,
    closeSettings,
    closeAllOverlays,
    isMathActive,
    isModalOpen,
  };
})();
