/* ============================================================================
   js/ui.js — StarlightUI Facade: HUD, Mission Plaque & GO Objective Engine,
   Minimap & Big Map, Emote & Sticker Stamp Tray, Toast & Rotate Gate
   (backed by uiStart.js, uiShop.js, uiModals.js via window._StarlightUIParts)
   ============================================================================ */
window.StarlightUI = (function () {
  'use strict';

  const Audio = window.StarlightAudio;
  const Assets = window.StarlightAssets;
  const World = window.StarlightWorld;
  const parts = window._StarlightUIParts || {};

  const els = {};
  let toastTimer = null;
  let prevModalOpenForToast = false;
  let onSwitchSessionCb = null;
  let onDebugToggledCb = null;
  let onClassSkillCb = null;
  let onActionSkillCb = null;
  let onHitActionCb = null;
  let onOpenMonsterEncounterCb = null;
  let getGameStateCb = null;
  let lastHudCoins = null;
  let coinPopTimer = null;
  let devModeEnabled = false;
  let lastVictory = null;
  let returnToVictoryAfter = null;
  let gearReminderToastItemId = null;
  let pendingNextStationClue = null;
  let nextStationDelayTimer = null;
  let nextStationHoldTimer = null;
  let nextStationFlyTimer = null;
  let nextStationPulseTimer = null;
  let nextStationActive = false;
  let nextStationFlying = false;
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
    Object.assign(els, {
      loadingOverlay: document.getElementById('loadingOverlay'),
      loadingBarFill: document.getElementById('loadingBarFill'),
      loadingStatus: document.getElementById('loadingStatus'),
      rotateOverlay: document.getElementById('rotateOverlay'),
      rotateRefreshBtn: document.getElementById('rotateRefreshBtn'),
      rotateStatus: document.getElementById('rotateStatus'),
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
      spotlightGuide: document.getElementById('spotlightGuide'),
      sgDimTop: document.getElementById('sgDimTop'),
      sgDimBottom: document.getElementById('sgDimBottom'),
      sgDimLeft: document.getElementById('sgDimLeft'),
      sgDimRight: document.getElementById('sgDimRight'),
      sgHole: document.getElementById('sgHole'),
      sgPointer: document.getElementById('sgPointer'),
      sgBubble: document.getElementById('sgBubble'),
      sgBadge: document.getElementById('sgBadge'),
      sgSkipBtn: document.getElementById('sgSkipBtn'),
      sgSkipAllBtn: document.getElementById('sgSkipAllBtn'),
      sgCloseBtn: document.getElementById('sgCloseBtn'),
      sgText: document.getElementById('sgText'),
      sgSub: document.getElementById('sgSub'),
      profileModal: document.getElementById('profileModal'),
      closeProfileBtn: document.getElementById('closeProfileBtn'),
      profileNameInput: document.getElementById('profileNameInput'),
      profileAvatarRow: document.getElementById('profileAvatarRow'),
      profileLuckyCardBadge: document.getElementById('profileLuckyCardBadge'),
      profilePinnedStickers: document.getElementById('profilePinnedStickers'),
      profileClassGrid: document.getElementById('profileClassGrid'),
      profileTabHeroesBtn: document.getElementById('profileTabHeroesBtn'),
      profileTabSkillsBtn: document.getElementById('profileTabSkillsBtn'),
      profileHeroesTab: document.getElementById('profileHeroesTab'),
      profileSkillsTab: document.getElementById('profileSkillsTab'),
      profileSkillsGrid: document.getElementById('profileSkillsGrid'),
      spellbookSkillsBtn: document.getElementById('spellbookSkillsBtn'),
      profileSlotsGrid: document.getElementById('profileSlotsGrid'),
      hudHeroPortrait: document.getElementById('hudHeroPortrait'),
      hudLuckyCardBadge: document.getElementById('hudLuckyCardBadge'),
      hudLuckyCardImg: document.getElementById('hudLuckyCardImg'),
      startHeroArt: document.getElementById('startHeroArt'),
      startHeroPicker: document.getElementById('startHeroPicker'),
      startHeroPickerRow: document.getElementById('startHeroPickerRow'),
      startHeroPickerInfo: document.getElementById('startHeroPickerInfo'),
      emoteDock: document.getElementById('emoteDock'),
      emoteToggleBtn: document.getElementById('emoteToggleBtn'),
      emoteTray: document.getElementById('emoteTray'),
      emoteStickerBtn: document.getElementById('emoteStickerBtn'),
      bossWarningBanner: document.getElementById('bossWarningBanner'),
      hudTopLeft: document.querySelector('.hud-top-left'),
      hudBagToggleBtn: document.getElementById('hudBagToggleBtn'),
      hudBagCaret: document.getElementById('hudBagCaret'),
      hudBagBadge: document.getElementById('hudBagBadge'),
      hudBagDrawer: document.getElementById('hudBagDrawer'),
      missionPlaque: document.getElementById('missionPlaque'),
      starPowerPill: document.getElementById('starPowerPill'),
      nextStationBanner: document.getElementById('nextStationBanner'),
      nextStationBadge: document.getElementById('nextStationBadge'),
      nextStationEquation: document.getElementById('nextStationEquation'),
      nextStationSub: document.getElementById('nextStationSub'),
      missionExpandBtn: document.getElementById('missionExpandBtn'),
      missionExpandCaret: document.getElementById('missionExpandCaret'),
      missionExpandBadge: document.getElementById('missionExpandBadge'),
      hudTopRight: document.querySelector('.hud-top-right'),
      hudMenuToggleBtn: document.getElementById('hudMenuToggleBtn'),
      hudMenuDrawer: document.getElementById('hudMenuDrawer'),
      minimapToggleBtn: document.getElementById('minimapToggleBtn'),
      replayTutorialBtn: document.getElementById('replayTutorialBtn'),
      saveProfileDoneBtn: document.getElementById('saveProfileDoneBtn'),
      heroPortraitWrap: document.querySelector('.hero-portrait-wrap'),
      hudSessionPill: document.getElementById('hudSessionPill'),
      hpBarFill: document.getElementById('hpBarFill'),
      hpBarText: document.getElementById('hpBarText'),
      counterTimingHud: document.getElementById('counterTimingHud'),
      counterTimingSweet: document.getElementById('counterTimingSweet'),
      counterTimingNeedle: document.getElementById('counterTimingNeedle'),
      counterTimingLabel: document.getElementById('counterTimingLabel'),
      counterTimingBuff: document.getElementById('counterTimingBuff'),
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
      shopTestFinisherBtn: document.getElementById('shopTestFinisherBtn'),
      startFinisherPreviewBtn: document.getElementById('startFinisherPreviewBtn'),
      startFamilyPhotoBtn: document.getElementById('startFamilyPhotoBtn'),
      previewFinisherBtn: document.getElementById('previewFinisherBtn'),
      profileTitleBadge: document.getElementById('profileTitleBadge'),
      finisherPreviewModal: document.getElementById('finisherPreviewModal'),
      finisherPreviewTitle: document.getElementById('finisherPreviewTitle'),
      finisherPreviewCanvas: document.getElementById('finisherPreviewCanvas'),
      closeFinisherPreviewBtn: document.getElementById('closeFinisherPreviewBtn'),
      replayFinisherPreviewBtn: document.getElementById('replayFinisherPreviewBtn'),
      doneFinisherPreviewBtn: document.getElementById('doneFinisherPreviewBtn'),
      shopCategoryTabs: document.getElementById('shopCategoryTabs'),
      shopGrid: document.getElementById('shopGrid'),
      shopStickersTray: document.getElementById('shopStickersTray'),
      fiftyFiftyBtn: document.getElementById('fiftyFiftyBtn'),
      fiftyFiftyCount: document.getElementById('fiftyFiftyCount'),
      voiceSpeakBtn: document.getElementById('voiceSpeakBtn'),
      practiceVoiceBtn: document.getElementById('practiceVoiceBtn'),
      settingsVoiceToggle: document.getElementById('settingsVoiceToggle'),
      settingsRiddlesToggle: document.getElementById('settingsRiddlesToggle'),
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
      campBtn: document.getElementById('campBtn'),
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
      spellingPopBanner: document.getElementById('spellingPopBanner'),
      skillUnlockOverlay: document.getElementById('skillUnlockOverlay'),
      skillUnlockCard: document.getElementById('skillUnlockCard'),
      skillUnlockEmoji: document.getElementById('skillUnlockEmoji'),
      skillUnlockKey: document.getElementById('skillUnlockKey'),
      skillUnlockTitle: document.getElementById('skillUnlockTitle'),
      skillUnlockBiome: document.getElementById('skillUnlockBiome'),
      skillUnlockDesc: document.getElementById('skillUnlockDesc'),
      skillUnlockCloseBtn: document.getElementById('skillUnlockCloseBtn'),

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
      spellingPictureBadge: document.getElementById('spellingPictureBadge'),
      mathPromptText: document.getElementById('mathPromptText'),
      hintToggleBtn: document.getElementById('hintToggleBtn'),
      cancelMathBtn: document.getElementById('cancelMathBtn'),
      mathHealBtn: document.getElementById('mathHealBtn'),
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
      worldClearModal: document.getElementById('worldClearModal'),
      worldClearCanvas: document.getElementById('worldClearCanvas'),
      worldClearTitle: document.getElementById('worldClearTitle'),
      worldClearCheer: document.getElementById('worldClearCheer'),
      worldClearStarNote: document.getElementById('worldClearStarNote'),
      worldClearPrimaryBtn: document.getElementById('worldClearPrimaryBtn'),
      worldClearSecondaryBtn: document.getElementById('worldClearSecondaryBtn'),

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
      settingsSubjectModeSelect: document.getElementById('settingsSubjectModeSelect'),
      settingsSpellingLevelSelect: document.getElementById('settingsSpellingLevelSelect'),
      settingsMixAddSubToggle: document.getElementById('settingsMixAddSubToggle'),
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
      devExitBossBtn: document.getElementById('devExitBossBtn'),
      devConfirmBar: document.getElementById('devConfirmBar'),
      devConfirmText: document.getElementById('devConfirmText'),
      devConfirmGoBtn: document.getElementById('devConfirmGoBtn'),
      devConfirmCancelBtn: document.getElementById('devConfirmCancelBtn'),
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
      closeParentDoneBtn: document.getElementById('closeParentDoneBtn'),
      parentPinGate: document.getElementById('parentPinGate'),
      parentPinInput: document.getElementById('parentPinInput'),
      parentPinUnlockBtn: document.getElementById('parentPinUnlockBtn'),
      parentForgotPinBtn: document.getElementById('parentForgotPinBtn'),
      parentPinError: document.getElementById('parentPinError'),
      parentSetupGate: document.getElementById('parentSetupGate'),
      parentSetupTitle: document.getElementById('parentSetupTitle'),
      parentResetWarning: document.getElementById('parentResetWarning'),
      parentAdultPrompt: document.getElementById('parentAdultPrompt'),
      parentAdultAnswerInput: document.getElementById('parentAdultAnswerInput'),
      parentResetConfirmBox: document.getElementById('parentResetConfirmBox'),
      parentResetPhraseInput: document.getElementById('parentResetPhraseInput'),
      parentResetConfirmCheck: document.getElementById('parentResetConfirmCheck'),
      parentSetupPinInput: document.getElementById('parentSetupPinInput'),
      parentSetupUnlockBtn: document.getElementById('parentSetupUnlockBtn'),
      parentSetupError: document.getElementById('parentSetupError'),
      sessionsMasteryStarsPill: document.getElementById('sessionsMasteryStarsPill'),
      parentDashboard: document.getElementById('parentDashboard'),
      parentLastPlayed: document.getElementById('parentLastPlayed'),
      parentExportBtn: document.getElementById('parentExportBtn'),
      parentKpiGrid: document.getElementById('parentKpiGrid'),
      parentWeakFactsList: document.getElementById('parentWeakFactsList'),
      parentTablesGrid: document.getElementById('parentTablesGrid'),
      parentAddSubRow: document.getElementById('parentAddSubRow'),
      parentSpellingRow: document.getElementById('parentSpellingRow'),
      parentNewPinInput: document.getElementById('parentNewPinInput'),
      parentSavePinBtn: document.getElementById('parentSavePinBtn'),
      parentPinSaveStatus: document.getElementById('parentPinSaveStatus'),
    });
  }

  /* ---------- Shared Context for Split UI Modules ---------- */
  const uiCtx = {
    els,
    getGameState: () => (getGameStateCb ? getGameStateCb() : null),
    getCallbacks: () => ({
      onSwitchSession: onSwitchSessionCb,
      onDebugToggled: onDebugToggledCb,
      onClassSkill: onClassSkillCb,
      onActionSkill: onActionSkillCb,
      onHitAction: onHitActionCb,
      onOpenMonsterEncounter: onOpenMonsterEncounterCb,
      getGameState: getGameStateCb,
    }),
    getDevModeEnabled: () => devModeEnabled,
    saveDevModeFlag,
    getLastVictory: () => lastVictory,
    setLastVictory: (v) => { lastVictory = v; },
    getReturnToVictoryAfter: () => returnToVictoryAfter,
    setReturnToVictoryAfter: (v) => { returnToVictoryAfter = v; },
    showToast,
    closeAllOverlays,
    holdEncountersAfterModal,
    isPortrait,
    isModalOpen,
    isMathActive: () => modalsPart.isMathActive(),
    getActiveMathContext: () => (modalsPart.getActiveMathContext ? modalsPart.getActiveMathContext() : null),
    isHintOpen,
    isBattleFocusActive,
    isStartPageOpen: () => startPart.isStartPageOpen(),
    syncHeroPortraitArt: () => startPart.syncHeroPortraitArt(),
    renderStartPage: () => startPart.renderStartPage(),
    syncEmoteStickerButton,
    triggerStickerConfetti,
    goToQuest,
    openBigMapModal,
    closeBigMapModal,
    openShopModal: () => shopPart.openShopModal(),
    setShopGroup: (g, c) => shopPart.setShopGroup(g, c),
    openAlbumModal: () => shopPart.openAlbumModal(),
    openNextCardDrop: (s) => shopPart.openNextCardDrop(s),
    renderProfilePinnedStickers: (save, cb) => shopPart.renderProfilePinnedStickers(save, cb),
    openVictoryModal: (r, s, skip, skipWc) => modalsPart.openVictoryModal(r, s, skip, skipWc),
    reopenVictoryIfNeeded: (src) => modalsPart.reopenVictoryIfNeeded(src),
    openSpellbook: (gs) => modalsPart.openSpellbook(gs),
    openDailyModal: () => modalsPart.openDailyModal(),
    openStoryModal: () => modalsPart.openStoryModal(),
    openParentModal: () => modalsPart.openParentModal(),
    openSettings: (dbg) => modalsPart.openSettings(dbg),
    closeProfileModal: () => modalsPart.closeProfileModal(),
    openFinisherPreviewModal: (cid) => modalsPart.openFinisherPreviewModal && modalsPart.openFinisherPreviewModal(cid),
    closeFinisherPreviewModal: () => modalsPart.closeFinisherPreviewModal && modalsPart.closeFinisherPreviewModal(),
    openCoopModal: (opts) => coopPart && coopPart.openCoopModal(opts),
    closeCoopModal: () => coopPart && coopPart.closeCoopModal(),
    updateSpotlightGuide: (st) => guidePart && guidePart.updateSpotlightGuide(st),
    notifyGuideEvent: (ev, payload) => guidePart && guidePart.notifyGuideEvent(ev, payload),
    getPendingShopGuideStep: (state) => (guidePart && guidePart.getPendingShopGuideStep ? guidePart.getPendingShopGuideStep(state) : null),
    resetGuideSession: () => guidePart && guidePart.resetGuideSession && guidePart.resetGuideSession(),
    resetAllGuides: (st) => guidePart && guidePart.resetAllGuides(st),
    isSpotlightActive: () => !!(guidePart && guidePart.isSpotlightActive && guidePart.isSpotlightActive()),
    isSpotlightBlockingWorld: () => !!(guidePart && guidePart.isSpotlightBlockingWorld && guidePart.isSpotlightBlockingWorld()),
    isKeyAllowedDuringSpotlight: (k) => (guidePart && guidePart.isKeyAllowedDuringSpotlight ? guidePart.isKeyAllowedDuringSpotlight(k) : true),
    isBattleGuideActive: () => !!(guidePart && guidePart.isBattleGuideActive && guidePart.isBattleGuideActive()),
    isClassSkillDemoActive: () => (guidePart && guidePart.isClassSkillDemoActive ? guidePart.isClassSkillDemoActive() : null),
    isNextStationBannerActive: () => !!(nextStationActive || nextStationDelayTimer || pendingNextStationClue),
    flushPendingNextStationBanner: () => flushPendingNextStationBanner(),
    nudgeSpotlight: () => guidePart && guidePart.triggerNudge && guidePart.triggerNudge(),
  };

  const startPart = parts.createStart(uiCtx);
  const guidePart = parts.createGuide ? parts.createGuide(uiCtx) : null;
  const shopPart = parts.createShop(uiCtx);
  const modalsPart = parts.createModals(uiCtx);
  const coopPart = parts.createCoop ? parts.createCoop(uiCtx) : null;

  const {
    TUTORIAL_STEPS,
    isStartPageOpen,
    syncHeroPortraitArt,
    renderStartPage,
    openStartPage,
    closeStartPage,
    openGuideBook,
    guideAction,
    advanceTutorial,
    updateTutorialCoach,
  } = startPart;

  const {
    openNextCardDrop,
    closeCardDropModal,
    openAlbumModal,
    closeAlbumModal,
    openShopModal,
    closeShopModal,
  } = shopPart;

  const {
    isMathActive,
    showStandaloneHint,
    hideStandaloneHint,
    openMathChallenge,
    closeMathChallenge,
    toggleMathHint,
    handleAnswerPick,
    tickMathTimer,
    openSessionsModal,
    closeSessionsModal,
    openChestRewardModal,
    closeChestRewardModal,
    openVictoryModal,
    closeVictoryModal,
    openWorldClearModal,
    closeWorldClearModal,
    highlightUnlockedBiome,
    openSpellbook,
    closeSpellbook,
    openSettings,
    closeSettings,
    openDevModal,
    closeDevModal,
    openDailyModal,
    closeDailyModal,
    openStoryModal,
    closeStoryModal,
    openParentModal,
    closeParentModal,
    requireParentGate,
    openCertificateModal,
    closeCertificateModal,
    openProfileModal,
    closeProfileModal,
    openFinisherPreviewModal,
    closeFinisherPreviewModal,
  } = modalsPart;

  /* ---------- Mission Plaque & GO Objective Engine ---------- */
  function shortMonsterName(m) {
    if (!m || !m.name) return 'Critter';
    const name = String(m.name).trim();
    if (name.length <= 10) return name;
    const segments = name.split(/\s+/);
    return segments[segments.length - 1] || name;
  }

  function willNextHitFinish(m) {
    if (!m) return false;
    if (m.sliverFinish) return true;
    const Coop = typeof window !== 'undefined' ? window.StarlightCoop : null;
    if (Coop && Coop.isInCoop && Coop.isInCoop()) return true;
    const remain = (m.hitsTotal || 1) - (m.hitsDone || 0);
    if (remain > 1) return false;
    const maxP = m.bossMaxPhases || 3;
    if (m.isBoss) return (m.bossPhase || 1) >= maxP;
    const round = m.monsterRound || 1;
    const maxRounds = m.monsterMaxRounds || 1;
    return round >= maxRounds;
  }

  function isHintOpen() {
    return !!(els.hintCard && !els.hintCard.classList.contains('hidden'));
  }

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
        const maxP = charged.bossMaxPhases || 3;
        const isShieldBreak = charged.isBoss && charged.bossPhase === 1;
        const isArmorBreak = charged.isBoss && charged.bossPhase > 1 && charged.bossPhase < maxP;
        const willFinish = willNextHitFinish(charged);
        const verb = remain <= 1
          ? (isShieldBreak ? 'SHATTER!' : isArmorBreak ? 'SMASH!' : willFinish ? 'FINISH!' : 'STRIKE!')
          : 'HIT!';
        const icon = remain <= 1 ? (isShieldBreak ? '🛡️' : isArmorBreak ? '⚡' : willFinish ? '✨' : '⚔️') : '⚔️';
        return {
          x: charged.x, y: charged.y, kind: 'hit',
          actionVerb: verb,
          label: `${icon} Tap ${verb}`,
          routeLabel: charged.name || 'Critter',
        };
      }
      const alive = (state.monsters || []).filter((m) => m.alive);
      if (state.boss && state.boss.alive) {
        const summoned = alive.filter((m) => m.isSummonedMinion);
        if (state.boss.minionShieldActive && summoned.length > 0) {
          summoned.sort((a, b) =>
            Math.hypot(a.x - state.hero.x, a.y - state.hero.y) -
            Math.hypot(b.x - state.hero.x, b.y - state.hero.y));
          const helper = summoned[0];
          return { x: helper.x, y: helper.y, kind: 'battle', monster: helper, label: `GO · ${shortMonsterName(helper)}`, routeLabel: helper.name || 'Helper' };
        }
        if ((state.boss.counterTurnTimer || 0) > 0) {
          return { x: state.boss.x, y: state.boss.y, kind: 'boss', monster: state.boss, label: '⚠️ Dodge Boss!', routeLabel: 'Boss' };
        }
        return { x: state.boss.x, y: state.boss.y, kind: 'boss', monster: state.boss, label: 'GO · 👑 Boss!', routeLabel: 'Boss' };
      }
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
      const canClaimStory = !!window.StarlightStory.getState().canClaim;
      els.storyQuestBadge.classList.toggle('hidden', !canClaimStory);
      if (els.missionExpandBadge) els.missionExpandBadge.classList.toggle('hidden', !canClaimStory);
    }
  }

  function goToQuest() {
    if (els.questGoBtn && typeof els.questGoBtn.blur === 'function') {
      els.questGoBtn.blur();
    }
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
      if (onHitActionCb) {
        onHitActionCb();
        return { ok: true, hit: true };
      }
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
        showToast(`${questArrow(state, target)} Walking to your quest… 🛡️ GO shield on (no bump damage). Tap anywhere or move to stop.`);
      }
    } else {
      showToast('🧭 Hmm, no path there — tap the minimap to look!');
    }
    return res || { ok: false };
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
    const wasOpen = !!(els.bigMapModal && !els.bigMapModal.classList.contains('hidden'));
    if (els.bigMapModal) els.bigMapModal.classList.add('hidden');
    if (wasOpen && guidePart && guidePart.notifyGuideEvent) {
      guidePart.notifyGuideEvent('minimap_closed');
    }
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

  /* ---------- Rotate Gate, Modal Guards & Overlay Close ---------- */
  function isPortrait() {
    if (typeof window === 'undefined') return false;
    const w = (window.visualViewport && window.visualViewport.width) || window.innerWidth;
    const h = (window.visualViewport && window.visualViewport.height) || window.innerHeight;
    return h > w;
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
      (els.worldClearModal && !els.worldClearModal.classList.contains('hidden')) ||
      (els.albumModal && !els.albumModal.classList.contains('hidden')) ||
      (els.certificateModal && !els.certificateModal.classList.contains('hidden')) ||
      (els.shopModal && !els.shopModal.classList.contains('hidden')) ||
      (els.dailyModal && !els.dailyModal.classList.contains('hidden')) ||
      (els.storyModal && !els.storyModal.classList.contains('hidden')) ||
      (els.parentModal && !els.parentModal.classList.contains('hidden')) ||
      (els.profileModal && !els.profileModal.classList.contains('hidden')) ||
      (els.devModal && !els.devModal.classList.contains('hidden')) ||
      (els.bigMapModal && !els.bigMapModal.classList.contains('hidden')) ||
      (els.coopModal && !els.coopModal.classList.contains('hidden')) ||
      (els.finisherPreviewModal && !els.finisherPreviewModal.classList.contains('hidden')) ||
      (document.getElementById('campModal') && !document.getElementById('campModal').classList.contains('hidden')) ||
      (document.getElementById('miniGameModal') && !document.getElementById('miniGameModal').classList.contains('hidden')) ||
      (document.getElementById('familyPhotoModal') && !document.getElementById('familyPhotoModal').classList.contains('hidden')) ||
      (els.skillUnlockOverlay && !els.skillUnlockOverlay.classList.contains('hidden'))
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
    shopPart.clearActiveCardDrop();
    closeChestRewardModal();
    closeVictoryModal();
    closeWorldClearModal();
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
    closeSkillUnlockPopup();
    if (closeFinisherPreviewModal) closeFinisherPreviewModal();
    if (window.StarlightCamp) {
      if (window.StarlightCamp.closeCampModal) window.StarlightCamp.closeCampModal();
      if (window.StarlightCamp.closeMiniGameModal) window.StarlightCamp.closeMiniGameModal(false);
      if (window.StarlightCamp.closeFamilyPhotoModal) window.StarlightCamp.closeFamilyPhotoModal();
    }
    if (coopPart) coopPart.closeCoopModal();
    dismissNextStationBanner(true);
  }

  function resetGearReminder() {
    gearReminderToastItemId = null;
    if (els.toastBanner) els.toastBanner.classList.add('hidden');
    dismissNextStationBanner(true);
  }

  /* ---------- HUD & Numbered Circular Minimap ---------- */
  function updateHud(state) {
    if (
      window.StarlightStorage &&
      window.StarlightStorage.getActiveProfileId &&
      state &&
      state.profileId != null &&
      state.profileId !== window.StarlightStorage.getActiveProfileId()
    ) {
      return;
    }
    // Reveal the HUD only once real save state is being written into it,
    // and keep it completely hidden while the Start Page is open so the HP bar
    // never overlaps or bleeds through the title screen.
    if (els.hudLayer) {
      els.hudLayer.classList.add('hud-ready');
      els.hudLayer.classList.toggle('hud-behind-start', isStartPageOpen());
    }
    const h = state.hero;
    const mission = state.mission;

    if (els.starPowerPill) {
      const EntSp = window.StarlightEntities;
      const spActive = !!(EntSp && EntSp.isClearingStarPowerActive && EntSp.isClearingStarPowerActive(state));
      const spLeft = spActive && EntSp.getClearingStarPowerRemaining ? EntSp.getClearingStarPowerRemaining(state) : 0;
      const showSp = spActive && spLeft > 0 && !modalsPart.isMathActive() && !isModalOpen();
      const wasSpHidden = els.starPowerPill.classList.contains('hidden');
      els.starPowerPill.classList.toggle('hidden', !showSp);
      if (showSp) {
        const spTxt = spLeft === 1 ? '⚡ STAR POWER · 1 left!' : `⚡ STAR POWER · ${spLeft} left!`;
        if (els.starPowerPill.textContent !== spTxt) els.starPowerPill.textContent = spTxt;
      }
      if (wasSpHidden === showSp && els.toastBanner && !els.toastBanner.classList.contains('hidden')) {
        positionToastBelowHud();
      }
    }

    els.hudLevelBadge.textContent = `Lv ${h.level}`;
    if (els.hudPortraitBtn && window.StarlightEntities && window.StarlightEntities.getHeroEvolution) {
      const evo = window.StarlightEntities.getHeroEvolution(h.level || 1);
      const tierCls = `evo-frame-${evo.frameTier || 'wood'}`;
      if (!els.hudPortraitBtn.classList.contains(tierCls)) {
        els.hudPortraitBtn.classList.remove('evo-frame-wood', 'evo-frame-silver', 'evo-frame-gold', 'evo-frame-crystal', 'evo-frame-royal');
        els.hudPortraitBtn.classList.add(tierCls);
      }
    }
    syncHeroPortraitArt();
    if (coopPart) coopPart.updateCoopHud();
    if (els.hudProfileBtn && window.StarlightStorage) {
      const sv = window.StarlightStorage.getSave();
      const Ent = window.StarlightEntities;
      const cls = Ent && Ent.getHeroClass ? Ent.getHeroClass((sv.profile && sv.profile.heroClass) || 'knight') : null;
      const av = (sv.profile && sv.profile.avatar) || (cls && cls.icon) || '⚔️';
      const defaultNames = new Set(
        ((Ent && Ent.HERO_CLASSES) || []).map((c) => c.name).filter(Boolean).concat(['Hero', 'Star Knight'])
      );
      const rawNm = (sv.hero && typeof sv.hero.name === 'string') ? sv.hero.name.trim() : '';
      const nm = (!rawNm || (cls && defaultNames.has(rawNm))) ? ((cls && cls.name) || 'Star Knight') : rawNm;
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
    if (els.hpBarFill.parentElement) {
      els.hpBarFill.parentElement.classList.toggle('hp-hit-flash', (h.hpFlashTimer || 0) > 0);
    }
    if (els.skillHealBtn) {
      const lowHp = h.maxHp > 0 && (h.hp / h.maxHp) < 0.4;
      els.skillHealBtn.classList.toggle('heal-low-pulse', lowHp);
    }
    const encounterHealReady = !!(
      modalsPart.isMathActive() &&
      modalsPart.getActiveMathContext &&
      modalsPart.getActiveMathContext() === 'encounter' &&
      h.hp < h.maxHp &&
      h.cooldowns.heal <= 0.05
    );
    if (els.hudLayer) els.hudLayer.classList.toggle('encounter-heal-ready', encounterHealReady);
    if (els.mathHealBtn) els.mathHealBtn.classList.toggle('hidden', !encounterHealReady);
    const rechargePop = (h.skillRechargeFlash || 0) > 0;
    [els.skillClassBtn, els.skillFrostBtn, els.skillSpinBtn, els.skillBeamBtn, els.skillMeteorBtn].forEach((btn) => {
      if (btn) btn.classList.toggle('skill-recharge-pop', rechargePop);
    });
    if (els.counterTimingHud) {
      const rawCt = state.counterTiming && !state.counterTiming.resolved ? state.counterTiming : null;
      const ct = rawCt && !((rawCt.showcaseTimer || 0) > 0) ? rawCt : null;
      els.counterTimingHud.classList.toggle('hidden', !ct);
      if (ct) {
        const inLeadIn = (ct.leadInTimer || 0) > 0;
        const inSweet = !!ct.tutorialPausedInSweet || (!inLeadIn && ct.progress >= (ct.sweetStart - 0.045) && ct.progress <= (ct.sweetEnd + 0.045));
        const hasSlowBuff = (ct.slowMult || 1) < 0.9;
        const hasWideBuff = (ct.wideMult || 1) > 1.1;
        const hasAutoBlock = !!ct.autoBlock;
        els.counterTimingHud.classList.toggle('in-sweet', inSweet);
        els.counterTimingHud.classList.toggle('lead-in', inLeadIn);
        els.counterTimingHud.classList.toggle('buff-slow', hasSlowBuff);
        els.counterTimingHud.classList.toggle('buff-wide', hasWideBuff);
        els.counterTimingHud.classList.toggle('buff-autoblock', hasAutoBlock);
        if (els.counterTimingSweet) {
          els.counterTimingSweet.style.left = `${(ct.sweetStart * 100).toFixed(1)}%`;
          els.counterTimingSweet.style.width = `${Math.max(8, (ct.sweetEnd - ct.sweetStart) * 100).toFixed(1)}%`;
        }
        if (els.counterTimingNeedle) {
          els.counterTimingNeedle.style.left = `${Math.max(0, Math.min(100, ct.progress * 100)).toFixed(1)}%`;
        }
        if (els.counterTimingBuff) {
          const pills = [];
          if (hasAutoBlock) pills.push('🛡️ AUTO-BLOCK!');
          if (hasSlowBuff) {
            pills.push(
              ct.slowKind === 'web'
                ? '🕸️ WEB SLOW!'
                : ct.slowKind === 'portal'
                ? '🌀 STAR SLOW!'
                : '❄️ FROST SLOW!'
            );
          }
          if (hasWideBuff) pills.push('✨ WIDE GOLD!');
          if (pills.length) {
            els.counterTimingBuff.textContent = pills.join(' · ');
            els.counterTimingBuff.classList.remove('hidden');
          } else {
            els.counterTimingBuff.textContent = '';
            els.counterTimingBuff.classList.add('hidden');
          }
        }
        if (els.counterTimingLabel) {
          els.counterTimingLabel.textContent = hasAutoBlock
            ? '🛡️ STAR GUARD AUTO-BLOCK!'
            : inLeadIn
            ? '👀 GET READY TO BLOCK...'
            : inSweet
            ? '✨ TAP BLOCK NOW! ✨'
            : hasSlowBuff && hasWideBuff
            ? '🌀 WIDE & SLOW — TAP IN GOLD!'
            : hasSlowBuff
            ? '❄️ SLOWED — TAP IN GOLD!'
            : hasWideBuff
            ? '✨ BIG GOLD ZONE — TAP!'
            : '🛡️ TAP BLOCK IN GOLD!';
        }
      } else {
        els.counterTimingHud.classList.remove('in-sweet', 'lead-in', 'buff-slow', 'buff-wide', 'buff-autoblock');
        if (els.counterTimingBuff) els.counterTimingBuff.classList.add('hidden');
      }
    }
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
      const dailyReady = !!dSt.canClaim || starReady;
      els.dailyBtn.classList.toggle('daily-ready', dailyReady);
      if (els.hudBagBadge) els.hudBagBadge.classList.toggle('hidden', !dailyReady);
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
      const gearParts = [];
      if (g.swordPower > 0) gearParts.push(`⚔️+${g.swordPower}`);
      if (g.damageReductionPct > 0) gearParts.push(`🛡️-${g.damageReductionPct}%`);
      if (g.speedPct > 0) gearParts.push(`👟+${g.speedPct}%`);
      if (g.maxHpBonus > 0) gearParts.push(`❤️+${g.maxHpBonus}`);
      if (gearParts.length > 0) {
        els.hudGearPill.textContent = gearParts.join(' ');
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
    const totalStages = mission.totalStages || 10;
    const isHalf2 = totalStages > 5 && mission.stageIndex >= 5;
    const halfOffset = isHalf2 ? 5 : 0;
    if (els.missionStagePips) {
      els.missionStagePips.title = isHalf2 ? 'Half 2: Missions 6–10 of 10 (Final Boss at 10)' : 'Half 1: Missions 1–5 of 10 (Mini-Boss at 5)';
    }
    const pips = els.missionStagePips.querySelectorAll('.stage-pip');
    pips.forEach((pip, idx) => {
      const stageNum = halfOffset + idx;
      const label = idx === 4 ? (isHalf2 ? '👑' : '⭐') : String(stageNum + 1);
      if (pip.textContent !== label) pip.textContent = label;
      pip.classList.toggle('done', stageNum < mission.stageIndex || mission.phase === 'victory');
      pip.classList.toggle('active', stageNum === mission.stageIndex && mission.phase !== 'victory');
    });

    if (mission.phase === 'battle') {
      const alive = state.monsters.filter((m) => m.alive).length;
      const curZ = mission.zones.find((z) => z.id === mission.activeZoneId);
      const zNum = curZ ? curZ.number : mission.multiplier;
      const charged = window.StarlightEntities && window.StarlightEntities.getChargedMonster(state);
      let battleText;
      if (charged) {
        const left = charged.hitsTotal - charged.hitsDone;
        const willFinish = willNextHitFinish(charged);
        const verb = willFinish ? 'FINISH!' : 'STRIKE!';
        battleText =
          left === 1
            ? charged.hitsTotal > 1
              ? `✨ Hit ${charged.hitsDone} of ${charged.hitsTotal} · Tap ${verb} → ${charged.targetValue}${charged.hitExplanation ? ` (${charged.hitExplanation})` : ''}`
              : `${willFinish ? '✨' : '⚔️'} Tap ${verb} → ${charged.targetValue}${charged.hitExplanation ? ` (${charged.hitExplanation})` : ''}`
            : `⚔️ Hit ${charged.hitsDone} of ${charged.hitsTotal} → ${charged.targetValue}${charged.hitExplanation ? ` · ${charged.hitExplanation}` : ''}`;
      } else if (state.boss && state.boss.alive) {
        const ph = state.boss.bossPhase || 1;
        const maxP = state.boss.bossMaxPhases || 3;
        battleText = state.devSandboxBoss
          ? `🧪 TEST BOSS · Round ${ph}/${maxP} (Saved progress untouched)`
          : `👑 Boss Duel · Round ${ph}/${maxP}`;
      } else {
        const totalMobs = (state.monsters || []).length;
        const defeatedMobs = Math.max(0, totalMobs - alive);
        battleText = totalMobs > 1
          ? `⚔️ Mission ${mission.stageIndex + 1}/${totalStages} · #${zNum} · ${defeatedMobs}/${totalMobs} cleared (${alive} left)`
          : `⚔️ Mission ${mission.stageIndex + 1}/${totalStages} · Signpost #${zNum} (${alive} critter${alive === 1 ? '' : 's'} left)`;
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
        els.missionClueText.appendChild(document.createTextNode('🧭 '));
        const prefixSpan = document.createElement('span');
        prefixSpan.className = 'mission-clue-prefix';
        prefixSpan.textContent = 'Walk to Signpost: ';
        els.missionClueText.appendChild(prefixSpan);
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

    // Boss Bar (Map-Scaled 3/3/4/4/5 Boss Duel!)
    const chargedForHud = window.StarlightEntities && window.StarlightEntities.getChargedMonster
      ? window.StarlightEntities.getChargedMonster(state)
      : null;
    if (state.boss && state.boss.alive) {
      const wasHidden = els.bossHud.classList.contains('hidden');
      els.bossHud.classList.remove('hidden');
      const phase = state.boss.bossPhase || 1;
      const maxP = state.boss.bossMaxPhases || 3;
      const bName = state.boss.name || 'Elder Pebble-Shell';
      const compactHud = typeof window !== 'undefined' && (window.innerWidth < 960 || window.innerHeight < 500);
      els.bossName.textContent = compactHud ? bName : `${bName} · Round ${phase}/${maxP}`;
      els.bossHpFill.style.width = `${Math.max(4, (state.boss.hp / state.boss.maxHp) * 100)}%`;
      els.bossHpText.textContent = `Spell Round ${phase} of ${maxP}`;
      els.bossShieldTag.classList.remove('hidden');
      if (chargedForHud && chargedForHud.isBoss) {
        const leftHits = chargedForHud.hitsTotal - chargedForHud.hitsDone;
        els.bossShieldTag.textContent = leftHits <= 1
          ? `✨ FINISH! → ${chargedForHud.targetValue}`
          : `⚔️ HIT ${chargedForHud.hitsDone}/${chargedForHud.hitsTotal} → ${chargedForHud.targetValue}`;
        els.bossShieldTag.classList.add('phase2');
      } else if (state.boss.minionShieldActive) {
        els.bossShieldTag.textContent = '🛡️ MINION GUARD';
        els.bossShieldTag.classList.remove('phase2');
      } else if ((state.boss.counterTurnTimer || 0) > 0) {
        els.bossShieldTag.textContent = '⚠️ DODGE SKILL!';
        els.bossShieldTag.classList.add('phase2');
      } else if (state.boss.shieldActive) {
        els.bossShieldTag.textContent = '🛡️ MATH SHIELD';
        els.bossShieldTag.classList.remove('phase2');
      } else if (phase >= maxP) {
        els.bossShieldTag.textContent = '👑 FINAL ROUND!';
        els.bossShieldTag.classList.add('phase2');
      } else {
        els.bossShieldTag.textContent = `⚡ ROUND ${phase}/${maxP}`;
        els.bossShieldTag.classList.add('phase2');
      }
      if (wasHidden && els.toastBanner && !els.toastBanner.classList.contains('hidden')) {
        positionToastBelowHud();
      }
    } else {
      els.bossHud.classList.add('hidden');
    }

    // Auto-fold secondary mission plaque chips, collapse Emote Tray, and hide Dev Lab / mobile minimap
    // during active close-quarters / Boss combat while keeping GO + top-right MAPS/Settings reachable.
    const bossAliveNow = !!(state.boss && state.boss.alive);
    const inBattleFocus = isBattleFocusActive(state);
    if (els.hudLayer) {
      const prevBattleFocus = els.hudLayer.classList.contains('battle-focus');
      const prevBossActive = els.hudLayer.classList.contains('boss-active');
      els.hudLayer.classList.toggle('battle-focus', inBattleFocus);
      els.hudLayer.classList.toggle('boss-active', bossAliveNow);
      if (inBattleFocus || bossAliveNow) {
        closeEmoteTray();
        closeMobileHudDrawers();
      }
      if (els.emoteDock) {
        const emoteHidden = inBattleFocus || isMathActive() || isHintOpen();
        els.emoteDock.setAttribute('aria-hidden', String(emoteHidden));
      }
      if ((prevBattleFocus !== inBattleFocus || prevBossActive !== bossAliveNow) && els.toastBanner && !els.toastBanner.classList.contains('hidden')) {
        positionToastBelowHud();
      }
    }

    const modalOpenNow = isModalOpen();
    if (modalOpenNow && !prevModalOpenForToast && els.toastBanner && !els.toastBanner.classList.contains('hidden')) {
      els.toastBanner.classList.add('hidden');
      if (toastTimer) {
        clearTimeout(toastTimer);
        toastTimer = null;
      }
    }
    prevModalOpenForToast = modalOpenNow;

    updateClassSkillButton(state);
    updateSkillButton(els.skillHealBtn, els.cdHeal, h.cooldowns.heal);
    updateActionSkillButtons(state);
    updateHitActionButton(state);
    if (
      Array.isArray(state.pendingCardDrops) &&
      state.pendingCardDrops.length > 0 &&
      !(state.bossSlowMo && state.bossSlowMo.timer > 0) &&
      !(state.actionSlowMo && state.actionSlowMo.timer > 0) &&
      !(state.finisherSpotlight && state.finisherSpotlight.timer > 0) &&
      !state.pendingBlockFinisher &&
      (h.finisherPoseTimer || 0) <= 0.15 &&
      (h.attackPoseTimer || 0) <= 0.15
    ) {
      openNextCardDrop(state);
    }
    if (pendingNextStationClue) {
      flushPendingNextStationBanner();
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
    const activeCounter = state && state.counterTiming && !state.counterTiming.resolved ? state.counterTiming : null;
    els.hitActionBtn.classList.remove('mode-charged', 'mode-finisher', 'mode-block');

    if (activeCounter) {
      const inLeadIn = (activeCounter.leadInTimer || 0) > 0;
      const inSweet = !inLeadIn && activeCounter.progress >= (activeCounter.sweetStart - 0.045) && activeCounter.progress <= (activeCounter.sweetEnd + 0.045);
      els.hitActionBtn.classList.add('mode-block');
      els.hitBtnBadge.textContent = activeCounter.autoBlock ? 'AUTO' : inLeadIn ? 'READY' : 'COUNTER!';
      els.hitBtnEmoji.textContent = inLeadIn && !activeCounter.autoBlock ? '👀' : '🛡️';
      if (inLeadIn && !activeCounter.autoBlock) {
        els.hitBtnLabel.textContent = 'READY...';
      } else {
        els.hitBtnLabel.textContent = 'BLOCK!';
      }
      els.hitBtnSub.textContent = activeCounter.autoBlock
        ? 'Star Guard'
        : inLeadIn
        ? 'Wait...'
        : inSweet
        ? '✨ NOW! ✨'
        : 'TAP GOLD!';
      return;
    }

    if (state && state.pendingBlockFinisher) {
      const inCounter = state.pendingBlockFinisher.phase === 'counter';
      els.hitActionBtn.classList.add('mode-finisher');
      els.hitBtnBadge.textContent = inCounter ? 'COUNTER!' : 'BLOCKED!';
      els.hitBtnEmoji.textContent = inCounter ? '⚡' : '🛡️';
      els.hitBtnLabel.textContent = inCounter ? 'STRIKE!' : 'NICE!';
      els.hitBtnSub.textContent = inCounter ? 'Finishing...' : 'Countering...';
      return;
    }

    if (charged) {
      const remain = charged.hitsTotal - charged.hitsDone;
      const targetStr = String(charged.targetValue != null ? charged.targetValue : '');
      const isLongTarget = targetStr.length > 4;
      const pickShortSpellSub = (isFin) => {
        if (charged.isSpellingCharge && Array.isArray(charged.hitCallouts) && charged.hitCallouts.length > 0) {
          const idx = Math.min(charged.hitCallouts.length - 1, Math.max(0, charged.hitsDone || 0));
          const chunk = String(charged.hitCallouts[idx] || '').replace(/✨/g, '').trim();
          if (chunk && chunk.length <= 5) return chunk;
        }
        return isFin ? 'WORD!' : 'SPELL!';
      };
      if (remain <= 1) {
        const maxP = charged.bossMaxPhases || 3;
        const isShieldBreak = charged.isBoss && charged.bossPhase === 1;
        const isArmorBreak = charged.isBoss && charged.bossPhase > 1 && charged.bossPhase < maxP;
        const willFinish = willNextHitFinish(charged);
        const mobMaxRounds = charged.monsterMaxRounds || 1;
        els.hitActionBtn.classList.add(willFinish || isShieldBreak || isArmorBreak ? 'mode-finisher' : 'mode-charged');
        els.hitBtnBadge.textContent = isShieldBreak
          ? `ROUND 1/${maxP}`
          : isArmorBreak
          ? `ROUND ${charged.bossPhase}/${maxP}`
          : !charged.isBoss && mobMaxRounds > 1 && !willFinish
          ? `ROUND ${charged.monsterRound || 1}/${mobMaxRounds}`
          : charged.hitsTotal > 1
          ? `TAP ${Math.min(charged.hitsTotal, charged.hitsDone + 1)}/${charged.hitsTotal}`
          : willFinish
          ? 'FINISH'
          : '1 HIT';
        els.hitBtnEmoji.textContent = isShieldBreak ? '🛡️' : isArmorBreak ? '⚡' : willFinish ? '✨' : '⚔️';
        els.hitBtnLabel.textContent = isShieldBreak ? 'SHATTER!' : isArmorBreak ? 'SMASH!' : willFinish ? 'FINISH!' : 'STRIKE!';
        if (isLongTarget) {
          els.hitBtnSub.textContent = pickShortSpellSub(willFinish);
        } else {
          els.hitBtnSub.textContent = `→ ${charged.targetValue}!`;
        }
      } else {
        els.hitActionBtn.classList.add('mode-charged');
        els.hitBtnBadge.textContent = `TAP ${charged.hitsDone + 1}/${charged.hitsTotal}`;
        els.hitBtnEmoji.textContent = '⚔️';
        els.hitBtnLabel.textContent = 'HIT!';
        if (isLongTarget) {
          els.hitBtnSub.textContent = pickShortSpellSub(false);
        } else {
          els.hitBtnSub.textContent = `→ ${charged.targetValue}`;
        }
      }
    } else {
      const near = window.StarlightEntities && window.StarlightEntities.findNearestUnchargedMonster(state, 0.16);
      els.hitBtnBadge.textContent = near ? 'BATTLE' : 'SPACE';
      els.hitBtnEmoji.textContent = near ? '❓' : '⚔️';
      els.hitBtnLabel.textContent = near ? 'FIGHT!' : 'HIT!';
      els.hitBtnSub.textContent = near ? shortMonsterName(near) : 'Walk to mob';
    }
  }

  function getSkillBusyReason(state) {
    if (isMathActive()) return 'Solve 1st';
    if (isHintOpen()) return 'Hint Open';
    if (state && ((state.counterTiming && !state.counterTiming.resolved) || state.pendingBlockFinisher || state.pendingCounterStart)) {
      return 'Block 1st';
    }
    if (state && ((state.boss && state.boss.alive && (state.boss.counterTurnTimer || 0) > 0) || (Array.isArray(state.hazards) && state.hazards.length > 0))) {
      return 'Dodge!';
    }
    return null;
  }

  let lastClassSkillUnlocked = null;
  function updateClassSkillButton(state) {
    const Entities = window.StarlightEntities;
    if (!els.skillClassBtn || !Entities || !Entities.getClassSkill || !state || !state.hero) return;
    const unlocked = Entities.isClassSkillUnlocked ? Entities.isClassSkillUnlocked(state) : true;
    els.skillClassBtn.classList.toggle('hidden', !unlocked);
    if (!unlocked) {
      lastClassSkillUnlocked = false;
      els.skillClassBtn.classList.remove('skill-just-unlocked', 'charged-ready');
      return;
    }
    if (lastClassSkillUnlocked === false) {
      els.skillClassBtn.classList.add('skill-just-unlocked');
      setTimeout(() => {
        if (els.skillClassBtn) els.skillClassBtn.classList.remove('skill-just-unlocked');
      }, 8000);
    }
    lastClassSkillUnlocked = true;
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
    const busyReason = getSkillBusyReason(state);
    updateSkillButton(els.skillClassBtn, els.cdClass, cd);
    els.skillClassBtn.classList.toggle('skill-busy', !!(busyReason && cd <= 0.05));
    els.skillClassBtn.setAttribute('aria-disabled', String(!!busyReason || cd > 0.05));
    if (els.classSkillSub) {
      els.classSkillSub.textContent = cd > 0.05 ? '' : (busyReason || 'Ready!');
    }
    const charged = Entities.getChargedMonster && Entities.getChargedMonster(state);
    els.skillClassBtn.classList.toggle('charged-ready', !!(cd <= 0.05 && !busyReason && charged));
  }

  function updateSkillButton(btn, maskEl, cd) {
    if (!btn || !maskEl) return;
    const nameEl = btn.querySelector('.skill-name');
    const skillName = (nameEl && nameEl.textContent && nameEl.textContent.trim()) || 'Skill';
    if (maskEl.setAttribute) maskEl.setAttribute('aria-hidden', 'true');
    if (cd > 0.05) {
      const secs = Math.ceil(cd);
      const label = `${secs}s`;
      btn.classList.add('on-cooldown');
      if (maskEl.textContent !== label) maskEl.textContent = label;
      const aria = `${skillName} recharging, ${secs} ${secs === 1 ? 'second' : 'seconds'} left`;
      if (btn.getAttribute('aria-label') !== aria) btn.setAttribute('aria-label', aria);
    } else {
      btn.classList.remove('on-cooldown');
      if (maskEl.textContent !== '') maskEl.textContent = '';
      const subEl = btn.querySelector('.skill-sub');
      const subText = (subEl && subEl.textContent && subEl.textContent.trim()) || 'Ready';
      const aria = `${skillName} — ${subText}`;
      if (btn.getAttribute('aria-label') !== aria) btn.setAttribute('aria-label', aria);
    }
  }

  const SEEN_SKILLS_KEY = 'starlight_seen_skills_v1';
  const skillUnlockHighlightTimers = {};
  const newlyHighlightedSkills = new Set();

  function getActiveProfileSlotKey() {
    const Store = window.StarlightStorage;
    return String((Store && Store.getActiveProfileId && Store.getActiveProfileId()) || 1);
  }

  function loadSeenSkillsMap() {
    try {
      const raw = typeof localStorage !== 'undefined' && localStorage.getItem(SEEN_SKILLS_KEY);
      const parsed = raw ? JSON.parse(raw) : {};
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch (_) {
      return {};
    }
  }

  function getSeenSkillsForProfile() {
    const set = new Set();
    const guides = guidePart && guidePart.getGuidesSeen ? guidePart.getGuidesSeen() : null;
    if (guides) {
      const ms = guides.mapSkills || {};
      const mp = guides.mapSkillPopups || {};
      Object.keys(ms).forEach((id) => { if (ms[id]) set.add(id); });
      Object.keys(mp).forEach((id) => { if (mp[id]) set.add(id); });
    }
    const map = loadSeenSkillsMap();
    const legacyList = map[getActiveProfileSlotKey()];
    if (Array.isArray(legacyList)) {
      legacyList.forEach((id) => set.add(id));
    }
    return set;
  }

  function markSkillsSeenForProfile(skillIds) {
    if (!Array.isArray(skillIds) || skillIds.length === 0) return;
    if (guidePart && guidePart.markGuideSeen) {
      skillIds.forEach((id) => guidePart.markGuideSeen('mapSkillPopup', { skillId: id }));
    }
    try {
      const map = loadSeenSkillsMap();
      const k = getActiveProfileSlotKey();
      const set = new Set(Array.isArray(map[k]) ? map[k] : []);
      skillIds.forEach((id) => set.add(id));
      map[k] = Array.from(set);
      if (typeof localStorage !== 'undefined') localStorage.setItem(SEEN_SKILLS_KEY, JSON.stringify(map));
    } catch (_) {}
  }

  function clearSkillHighlight(skillId) {
    if (!skillId) return;
    newlyHighlightedSkills.delete(skillId);
    if (skillUnlockHighlightTimers[skillId]) {
      clearTimeout(skillUnlockHighlightTimers[skillId]);
      delete skillUnlockHighlightTimers[skillId];
    }
    const btnMap = {
      frost_dash: els.skillFrostBtn,
      star_whirlwind: els.skillSpinBtn,
      prism_beam: els.skillBeamBtn,
      dragon_meteor: els.skillMeteorBtn,
    };
    const btn = btnMap[skillId];
    if (btn) btn.classList.remove('skill-just-unlocked');
  }

  function highlightUnlockedSkillOrb(skillId) {
    const btnMap = {
      frost_dash: els.skillFrostBtn,
      star_whirlwind: els.skillSpinBtn,
      prism_beam: els.skillBeamBtn,
      dragon_meteor: els.skillMeteorBtn,
    };
    const btn = btnMap[skillId];
    if (!btn) return;
    newlyHighlightedSkills.add(skillId);
    btn.classList.add('skill-just-unlocked');
    if (skillUnlockHighlightTimers[skillId]) clearTimeout(skillUnlockHighlightTimers[skillId]);
    skillUnlockHighlightTimers[skillId] = setTimeout(() => clearSkillHighlight(skillId), 10000);
  }

  function closeSkillUnlockPopup() {
    if (!els.skillUnlockOverlay || els.skillUnlockOverlay.classList.contains('hidden')) return;
    els.skillUnlockOverlay.classList.add('hidden');
    holdEncountersAfterModal();
    if (guidePart && guidePart.updateSpotlightGuide && getGameStateCb) {
      guidePart.updateSpotlightGuide(getGameStateCb());
    }
  }

  function showSkillUnlockPopup(skillId) {
    const Entities = window.StarlightEntities;
    const sk = Entities && Entities.ACTION_SKILLS
      ? Entities.ACTION_SKILLS.find((s) => s.id === skillId)
      : null;
    if (!sk || !els.skillUnlockOverlay) return false;
    if (els.skillUnlockCard) els.skillUnlockCard.style.setProperty('--skill-glow', sk.color || '#6ce8ff');
    if (els.skillUnlockEmoji) els.skillUnlockEmoji.textContent = sk.emoji || '✨';
    if (els.skillUnlockKey) els.skillUnlockKey.textContent = sk.key || '3';
    if (els.skillUnlockTitle) els.skillUnlockTitle.textContent = sk.fullName || sk.name;
    if (els.skillUnlockBiome) els.skillUnlockBiome.textContent = `${sk.unlockBiomeName} Skill · Press ${sk.key} or Tap Orb!`;
    if (els.skillUnlockDesc) els.skillUnlockDesc.textContent = sk.desc || '';
    els.skillUnlockOverlay.classList.remove('hidden');
    highlightUnlockedSkillOrb(sk.id);
    markSkillsSeenForProfile([sk.id]);
    if (Audio && Audio.levelUp) Audio.levelUp();
    else if (Audio && Audio.critFanfare) Audio.critFanfare();
    if (els.skillUnlockCloseBtn) els.skillUnlockCloseBtn.focus();
    return true;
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
    const unlockedIds = [];
    map.forEach((item) => {
      if (!item.btn) return;
      const unlocked = Entities.isSkillUnlocked(item.id, state);
      if (unlocked) {
        unlockedCount += 1;
        unlockedIds.push(item.id);
      }
      item.btn.classList.toggle('locked', !unlocked);
      const sk = (Entities.ACTION_SKILLS || []).find((s) => s.id === item.id);
      const cd = state.hero.cooldowns[item.id] || 0;
      const busyReason = getSkillBusyReason(state);
      if (sk) {
        item.btn.title = unlocked
          ? `${sk.emoji} ${sk.fullName} (Key: ${sk.key}) — ${sk.desc}`
          : `${sk.emoji} ${sk.fullName} (Key: ${sk.key}) — Unlocks at Map ${sk.unlockMap} (${sk.unlockBiomeName})`;
        const sub = item.btn.querySelector('.skill-sub');
        if (sub) {
          if (!unlocked) {
            sub.textContent = `Map ${sk.unlockMap}`;
          } else if (cd > 0.05) {
            sub.textContent = '';
          } else if (busyReason) {
            sub.textContent = busyReason;
          } else if (newlyHighlightedSkills.has(item.id)) {
            sub.textContent = '✨ NEW!';
          } else {
            sub.textContent = 'Ready!';
          }
        }
      }
      updateSkillButton(item.btn, item.mask, unlocked ? cd : 0);
      item.btn.classList.toggle('skill-busy', !!(unlocked && busyReason && cd <= 0.05));
      item.btn.setAttribute('aria-disabled', String(!unlocked || !!busyReason || cd > 0.05));
      item.btn.classList.toggle('charged-ready', !!(unlocked && cd <= 0.05 && !busyReason && charged));
    });
    if (els.actionSkillsRack) {
      els.actionSkillsRack.classList.toggle('hidden', unlockedCount === 0);
    }

    // Celebrate newly unlocked Biome Skill with a kid-friendly pop-out + glowing orb!
    const MathEngine = window.StarlightMath;
    const prog = MathEngine && MathEngine.getSessionProgress ? MathEngine.getSessionProgress() : null;
    const isBulkDevUnlock = !!((prog && prog.unlockAll) || (Entities.isDevUnlockAllSkills && Entities.isDevUnlockAllSkills()));
    const inActiveDuelBeat = !!(
      (state.counterTiming && !state.counterTiming.resolved) ||
      state.pendingBlockFinisher ||
      state.pendingCounterStart ||
      (state.boss && state.boss.alive && (state.boss.counterTurnTimer || 0) > 0) ||
      (Array.isArray(state.hazards) && state.hazards.length > 0)
    );
    if (unlockedIds.length > 0 && !isBulkDevUnlock && !isModalOpen() && !isMathActive() && !inActiveDuelBeat) {
      const seen = getSeenSkillsForProfile();
      const unseen = unlockedIds.filter((id) => !seen.has(id));
      if (unseen.length > 0) {
        const curOrder = (state.biome && state.biome.order) || 1;
        const preferred =
          unseen.find((id) => {
            const sk = (Entities.ACTION_SKILLS || []).find((s) => s.id === id);
            return sk && sk.unlockMap === curOrder;
          }) || unseen[unseen.length - 1];
        markSkillsSeenForProfile(unseen);
        showSkillUnlockPopup(preferred);
      }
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

    // Co-op Teammate Dots (blue/teal markers on Minimap & Big Map)
    const remotes = state.remotePlayers ? Object.values(state.remotePlayers) : [];
    for (let i = 0; i < remotes.length; i++) {
      const rp = remotes[i];
      if (!rp) continue;
      const rx = rp.x * w, ry = rp.y * h;
      if (rp.thinking) {
        ctx.strokeStyle = 'rgba(125, 242, 255, 0.9)';
        ctx.lineWidth = isBig ? 3.5 : 2;
        ctx.beginPath();
        ctx.arc(rx, ry, isBig ? 16 : 9, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = '#22d3ee';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = isBig ? 3.5 : 2.2;
      ctx.beginPath();
      ctx.arc(rx, ry, isBig ? 11 : 6.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      if (isBig && rp.name) {
        ctx.font = 'bold 13px "Fredoka", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#113a54';
        ctx.fillStyle = '#d8fbff';
        ctx.strokeText(rp.name, rx, ry + 13);
        ctx.fillText(rp.name, rx, ry + 13);
      }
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

  /* ---------- Emote & Sticker Stamp Tray, Toast & Loading ---------- */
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

  function closeEmoteTray() {
    if (els.emoteTray) els.emoteTray.classList.add('hidden');
    if (els.emoteToggleBtn) {
      els.emoteToggleBtn.setAttribute('aria-expanded', 'false');
      els.emoteToggleBtn.classList.remove('open');
    }
  }

  function closeMobileHudDrawers(except) {
    if (except !== 'bag' && els.hudTopLeft && els.hudTopLeft.classList.contains('bag-open')) {
      els.hudTopLeft.classList.remove('bag-open');
      if (els.hudBagToggleBtn) els.hudBagToggleBtn.setAttribute('aria-expanded', 'false');
      if (els.hudBagCaret) els.hudBagCaret.textContent = '▾';
    }
    if (except !== 'mission' && els.missionPlaque && els.missionPlaque.classList.contains('mission-expanded')) {
      els.missionPlaque.classList.remove('mission-expanded');
      if (els.missionExpandBtn) els.missionExpandBtn.setAttribute('aria-expanded', 'false');
      if (els.missionExpandCaret) els.missionExpandCaret.textContent = '▾';
    }
    if (except !== 'menu' && els.hudTopRight && els.hudTopRight.classList.contains('menu-open')) {
      els.hudTopRight.classList.remove('menu-open');
      if (els.hudMenuToggleBtn) {
        els.hudMenuToggleBtn.setAttribute('aria-expanded', 'false');
        els.hudMenuToggleBtn.textContent = '☰';
      }
    }
  }

  function isBattleFocusActive(state) {
    if (!state || !state.hero || !state.mission || state.mission.phase !== 'battle') return false;
    const h = state.hero;
    const bossAlive = !!(state.boss && state.boss.alive);
    const chargedNow = window.StarlightEntities && window.StarlightEntities.getChargedMonster
      ? window.StarlightEntities.getChargedMonster(state)
      : null;
    const hasActiveHazards = Array.isArray(state.hazards) && state.hazards.length > 0;
    const wasFocused = !!(els.hudLayer && els.hudLayer.classList.contains('battle-focus'));
    const bossRadius = wasFocused ? 0.40 : 0.34;
    const bossDist = bossAlive ? Math.hypot(h.x - state.boss.x, h.y - state.boss.y) : Infinity;
    const inBossCombat = bossAlive && (
      !!chargedNow ||
      (state.boss.counterTurnTimer || 0) > 0 ||
      hasActiveHazards ||
      state.engagedMonsterId != null ||
      (state.encounterHoldTimer || 0) > 0 ||
      bossDist < bossRadius
    );
    return !!(
      inBossCombat ||
      !!chargedNow ||
      state.engagedMonsterId != null ||
      hasActiveHazards
    );
  }

  function positionToastBelowHud() {
    if (!els.toastBanner) return;
    if (isModalOpen()) {
      els.toastBanner.style.top = 'auto';
      els.toastBanner.style.bottom = '12px';
      return;
    }
    els.toastBanner.style.bottom = 'auto';
    const bossVisible = els.bossHud && !els.bossHud.classList.contains('hidden');
    const plaque = document.getElementById('missionPlaque');
    const battleFocus = !!(els.hudLayer && (els.hudLayer.classList.contains('battle-focus') || els.hudLayer.classList.contains('boss-active')));
    const plaqueVisible = plaque && !plaque.classList.contains('hidden');
    let bottomY = 0;
    if (bossVisible && typeof els.bossHud.getBoundingClientRect === 'function') {
      const br = els.bossHud.getBoundingClientRect();
      if (br && br.bottom > bottomY) bottomY = br.bottom;
    }
    if (plaqueVisible && typeof plaque.getBoundingClientRect === 'function') {
      const pr = plaque.getBoundingClientRect();
      if (pr && pr.bottom > bottomY) bottomY = pr.bottom;
    }
    if (els.starPowerPill && !els.starPowerPill.classList.contains('hidden') && typeof els.starPowerPill.getBoundingClientRect === 'function') {
      const sr = els.starPowerPill.getBoundingClientRect();
      if (sr && sr.bottom > bottomY) bottomY = sr.bottom;
    }
    if (bottomY > 0) {
      els.toastBanner.style.top = `${Math.round(bottomY + (battleFocus ? 6 : 8))}px`;
      return;
    }
    els.toastBanner.style.top = '12px';
  }

  function dismissNextStationBanner(clearPending) {
    if (nextStationDelayTimer) {
      clearTimeout(nextStationDelayTimer);
      nextStationDelayTimer = null;
    }
    if (nextStationHoldTimer) {
      clearTimeout(nextStationHoldTimer);
      nextStationHoldTimer = null;
    }
    if (nextStationFlyTimer) {
      clearTimeout(nextStationFlyTimer);
      nextStationFlyTimer = null;
    }
    nextStationActive = false;
    nextStationFlying = false;
    if (clearPending) pendingNextStationClue = null;
    if (els.nextStationBanner) {
      els.nextStationBanner.classList.add('hidden');
      els.nextStationBanner.classList.remove('is-flying');
      els.nextStationBanner.style.transform = '';
      els.nextStationBanner.style.opacity = '';
    }
  }

  function triggerPlaqueCluePulse() {
    if (nextStationPulseTimer) clearTimeout(nextStationPulseTimer);
    if (els.missionPlaque) {
      els.missionPlaque.classList.remove('plaque-clue-pulse');
      void els.missionPlaque.offsetWidth;
      els.missionPlaque.classList.add('plaque-clue-pulse');
    }
    if (els.questGoBtn) {
      els.questGoBtn.classList.remove('go-clue-pulse');
      void els.questGoBtn.offsetWidth;
      els.questGoBtn.classList.add('go-clue-pulse');
    }
    nextStationPulseTimer = setTimeout(() => {
      if (els.missionPlaque) els.missionPlaque.classList.remove('plaque-clue-pulse');
      if (els.questGoBtn) els.questGoBtn.classList.remove('go-clue-pulse');
      nextStationPulseTimer = null;
    }, 950);
  }

  function flyNextStationBanner() {
    if (!nextStationActive || nextStationFlying || !els.nextStationBanner) return;
    if (nextStationHoldTimer) {
      clearTimeout(nextStationHoldTimer);
      nextStationHoldTimer = null;
    }
    nextStationFlying = true;
    const bannerEl = els.nextStationBanner;
    const plaqueEl = els.missionPlaque;
    let dx = 0;
    let dy = -Math.round((window.innerHeight || 720) * 0.42);
    if (bannerEl && plaqueEl && typeof bannerEl.getBoundingClientRect === 'function') {
      const br = bannerEl.getBoundingClientRect();
      const pr = plaqueEl.getBoundingClientRect();
      if (br.width > 0 && pr.width > 0) {
        dx = Math.round((pr.left + pr.width * 0.5) - (br.left + br.width * 0.5));
        dy = Math.round((pr.top + pr.height * 0.5) - (br.top + br.height * 0.5));
      }
    }
    bannerEl.classList.add('is-flying');
    bannerEl.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(0.26)`;
    bannerEl.style.opacity = '0';
    nextStationFlyTimer = setTimeout(() => {
      dismissNextStationBanner(false);
      triggerPlaqueCluePulse();
    }, 460);
  }

  function showNextStationBanner(clue, opts = {}) {
    if (!clue || !clue.prompt || !els.nextStationBanner) return false;
    if (isStartPageOpen()) return false;
    const gs = getGameStateCb ? getGameStateCb() : null;
    const hasPendingDrops = !!(gs && Array.isArray(gs.pendingCardDrops) && gs.pendingCardDrops.length > 0);
    const cardDropOpen = !!(els.cardDropModal && !els.cardDropModal.classList.contains('hidden'));
    if (cardDropOpen || hasPendingDrops || isModalOpen() || isMathActive()) {
      pendingNextStationClue = { clue, opts: Object.assign({}, opts, { delayMs: 0 }) };
      return false;
    }
    const delayMs = Number(opts && opts.delayMs) || 0;
    if (delayMs > 0) {
      dismissNextStationBanner(true);
      nextStationDelayTimer = setTimeout(() => {
        nextStationDelayTimer = null;
        const curGs = getGameStateCb ? getGameStateCb() : null;
        if (curGs && curGs.mission && curGs.mission.phase !== 'clue') return;
        showNextStationBanner(clue, Object.assign({}, opts, { delayMs: 0 }));
      }, delayMs);
      return true;
    }
    dismissNextStationBanner(true);
    if (els.nextStationBadge) {
      els.nextStationBadge.textContent = opts.halfTransition ? '⭐ HALFWAY! NEXT STATION!' : '🧭 NEXT STATION!';
    }
    if (els.nextStationEquation) {
      els.nextStationEquation.textContent = String(clue.prompt);
    }
    if (els.nextStationSub) {
      els.nextStationSub.textContent = opts.halfTransition
        ? 'Fresh signposts unlocked — find this one!'
        : 'Find this Signpost on the map!';
    }
    const bannerEl = els.nextStationBanner;
    bannerEl.classList.remove('hidden', 'is-flying');
    bannerEl.style.transform = '';
    bannerEl.style.opacity = '';
    nextStationActive = true;
    nextStationFlying = false;
    nextStationHoldTimer = setTimeout(() => {
      flyNextStationBanner();
    }, 1800);
    return true;
  }

  function flushPendingNextStationBanner() {
    if (!pendingNextStationClue) return false;
    const gs = getGameStateCb ? getGameStateCb() : null;
    const hasPendingDrops = !!(gs && Array.isArray(gs.pendingCardDrops) && gs.pendingCardDrops.length > 0);
    const cardDropOpen = !!(els.cardDropModal && !els.cardDropModal.classList.contains('hidden'));
    if (cardDropOpen || hasPendingDrops || isModalOpen() || isMathActive() || isStartPageOpen()) {
      return false;
    }
    if (gs && gs.mission && gs.mission.phase !== 'clue') {
      pendingNextStationClue = null;
      return false;
    }
    const next = pendingNextStationClue;
    pendingNextStationClue = null;
    return showNextStationBanner(next.clue, next.opts);
  }

  function showToast(msg) {
    if (!els.toastBanner) return;
    if (isStartPageOpen()) {
      els.toastBanner.classList.add('hidden');
      return;
    }
    els.toastBanner.textContent = msg;
    // Always position the toast cleanly below the Mission Plaque (or at bottom when a modal is open)
    // so it NEVER covers Start Page, modal titles/tabs, GO, STORY, or Boss HP bars.
    positionToastBelowHud();
    els.toastBanner.classList.remove('hidden');
    if (toastTimer) clearTimeout(toastTimer);
    const battleFocus = !!(els.hudLayer && els.hudLayer.classList.contains('battle-focus'));
    toastTimer = setTimeout(() => els.toastBanner.classList.add('hidden'), battleFocus ? 2600 : 4200);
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

    // Delegate modal/start/guide/shop/coop event binding to split parts
    startPart.bindEvents();
    if (guidePart) guidePart.bindEvents();
    shopPart.bindEvents();
    modalsPart.bindEvents(callbacks);
    if (coopPart) coopPart.bindEvents(callbacks);

    // Audio & BGM controls
    const syncAudioAria = () => {
      const soundMuted = Audio.isMuted();
      els.muteBtn.textContent = soundMuted ? '🔇' : '🔊';
      els.muteBtn.setAttribute('aria-pressed', String(!soundMuted));
      els.muteBtn.setAttribute('aria-label', soundMuted ? 'Sound Effects Off — Tap to unmute' : 'Sound Effects On — Tap to mute');
      if (els.bgmBtn && Audio.isBgmMuted) {
        const bgmMuted = Audio.isBgmMuted();
        els.bgmBtn.textContent = bgmMuted ? '🔇' : '🎵';
        els.bgmBtn.setAttribute('aria-pressed', String(!bgmMuted));
        els.bgmBtn.setAttribute('aria-label', bgmMuted ? 'Background Music Off — Tap to turn on' : 'Background Music On — Tap to turn off');
      }
    };
    syncAudioAria();
    if (els.bgmBtn && Audio.isBgmMuted) {
      els.bgmBtn.addEventListener('click', () => {
        Audio.unlock();
        const isOff = Audio.toggleBgm();
        syncAudioAria();
        if (els.settingsBgmToggle) els.settingsBgmToggle.checked = !isOff;
        showToast(isOff ? '🎵 Cozy Music OFF' : '🎵 Cozy Biome Music ON!');
      });
    }
    if (els.settingsBgmToggle && Audio.setBgmMuted) {
      els.settingsBgmToggle.addEventListener('change', () => {
        Audio.unlock();
        Audio.setBgmMuted(!els.settingsBgmToggle.checked);
        syncAudioAria();
      });
    }

    // Manual HIT / Finisher + Class Skill (Q) + HEAL + Map-Unlocked Action Skills buttons
    if (els.nextStationBanner) {
      els.nextStationBanner.addEventListener('click', (e) => {
        e.stopPropagation();
        flyNextStationBanner();
      });
    }
    const armHudTapGuard = (e) => {
      if (e && e.stopPropagation) e.stopPropagation();
      const gs = getGameStateCb ? getGameStateCb() : null;
      if (gs) gs.hudTapGuardUntil = (gs.time || 0) + 0.42;
    };
    [els.hitActionBtn, els.skillClassBtn, els.skillHealBtn, els.skillFrostBtn, els.skillSpinBtn, els.skillBeamBtn, els.skillMeteorBtn].forEach((btn) => {
      if (btn) btn.addEventListener('pointerdown', armHudTapGuard);
    });
    els.hitActionBtn.addEventListener('click', (e) => { e.stopPropagation(); callbacks.onHitAction(); });
    if (els.counterTimingHud) {
      els.counterTimingHud.addEventListener('click', (e) => {
        e.stopPropagation();
        callbacks.onHitAction();
      });
    }
    if (els.skillClassBtn) {
      els.skillClassBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (onClassSkillCb) onClassSkillCb();
      });
    }
    els.skillHealBtn.addEventListener('click', (e) => { e.stopPropagation(); callbacks.onHealTap(); });
    if (els.mathHealBtn) {
      els.mathHealBtn.addEventListener('pointerdown', armHudTapGuard);
      els.mathHealBtn.addEventListener('click', (e) => { e.stopPropagation(); callbacks.onHealTap(); });
    }
    [els.skillFrostBtn, els.skillSpinBtn, els.skillBeamBtn, els.skillMeteorBtn].forEach((btn) => {
      if (!btn) return;
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        clearSkillHighlight(btn.dataset.actionSkill);
        if (onActionSkillCb) onActionSkillCb(btn.dataset.actionSkill);
      });
    });
    if (els.skillUnlockCloseBtn) {
      els.skillUnlockCloseBtn.addEventListener('click', () => {
        if (Audio && Audio.hintChime) Audio.hintChime();
        closeSkillUnlockPopup();
      });
    }
    if (els.skillUnlockOverlay) {
      els.skillUnlockOverlay.addEventListener('click', (e) => {
        if (e.target === els.skillUnlockOverlay) closeSkillUnlockPopup();
      });
    }

    // Clue Plaque 💡 HINT & GO buttons
    els.clueHintBtn.addEventListener('click', () => {
      const gs = getGameStateCb ? getGameStateCb() : null;
      if (gs && gs.mission && gs.mission.activeClue) {
        showStandaloneHint(gs.mission.activeClue, `🦉 Clue Helper: Find Signpost for ${gs.mission.activeClue.prompt}`);
      } else {
        showToast('💡 Tap HINT during any math question or signpost clue for a picture trick!');
      }
    });
    if (els.questGoBtn) els.questGoBtn.addEventListener('click', goToQuest);

    // Top-left & Top-right HUD Utility triggers
    if (els.hudPortraitBtn) els.hudPortraitBtn.addEventListener('click', openProfileModal);
    if (els.hudProfileBtn) els.hudProfileBtn.addEventListener('click', openProfileModal);
    if (els.campBtn) {
      els.campBtn.addEventListener('click', () => {
        if (window.StarlightCamp && window.StarlightCamp.openCampModal) {
          window.StarlightCamp.openCampModal(getGameStateCb ? getGameStateCb() : null);
        }
      });
    }
    if (window.StarlightCamp && window.StarlightCamp.bindEvents) {
      window.StarlightCamp.bindEvents();
    }
    els.bookBtn.addEventListener('click', () => callbacks.onOpenSpellbook());
    els.settingsBtn.addEventListener('click', () => callbacks.onOpenSettings());
    els.muteBtn.addEventListener('click', () => {
      const m = Audio.toggleMute();
      syncAudioAria();
      els.settingsSoundToggle.checked = !m;
    });
    if (els.fullscreenBtn) {
      const isStandaloneApp =
        (typeof window !== 'undefined' && window.navigator && window.navigator.standalone === true) ||
        (typeof window !== 'undefined' && window.matchMedia &&
          (window.matchMedia('(display-mode: standalone)').matches || window.matchMedia('(display-mode: fullscreen)').matches));
      if (isStandaloneApp) {
        els.fullscreenBtn.classList.add('hidden');
      }
      els.fullscreenBtn.addEventListener('click', () => {
        const doc = document;
        const el = doc.documentElement;
        const isFs = doc.fullscreenElement || doc.webkitFullscreenElement;
        const ua = (typeof navigator !== 'undefined' && navigator.userAgent) || '';
        const isIPhone = /iPhone|iPod/i.test(ua);
        if (!isFs) {
          const req = !isIPhone && (el.requestFullscreen || el.webkitRequestFullscreen);
          if (req) {
            try {
              const p = req.call(el);
              if (p && typeof p.catch === 'function') {
                p.catch(() => {
                  showToast('📱 For Full Screen: tap Share → Add to Home Screen!');
                });
              }
            } catch (_) {
              showToast('📱 For Full Screen: tap Share → Add to Home Screen!');
            }
          } else {
            Audio.hintChime();
            showToast('📱 For Full Screen on iPhone: tap Safari Share → Add to Home Screen!');
          }
        } else {
          const exit = doc.exitFullscreen || doc.webkitExitFullscreen;
          if (exit) {
            try {
              const p = exit.call(doc);
              if (p && typeof p.catch === 'function') p.catch(() => {});
            } catch (_) {}
          }
        }
      });
    }

    // Emote & Sticker Stamp Tray
    if (els.emoteToggleBtn && els.emoteTray) {
      els.emoteToggleBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        closeMobileHudDrawers();
        const isHidden = els.emoteTray.classList.toggle('hidden');
        els.emoteToggleBtn.setAttribute('aria-expanded', String(!isHidden));
        els.emoteToggleBtn.classList.toggle('open', !isHidden);
        if (!isHidden && window.StarlightShop && window.StarlightShop.getOwnedStickers) {
          const ownedSt = window.StarlightShop.getOwnedStickers();
          if (!ownedSt || ownedSt.length === 0) {
            showToast('⭐ Buy stickers in Coin Shop → Stickers, pin them in Hero Profile, and stamp them here!');
          }
        }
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
              if (window.StarlightCoop && window.StarlightCoop.isInCoop && window.StarlightCoop.isInCoop()) {
                window.StarlightCoop.sendSticker(activeSt.id);
              }
              if (window.StarlightEntities.spawnSparkles) {
                window.StarlightEntities.spawnSparkles(gs, gs.hero.x, gs.hero.y - 0.04, '#ffe866', 14, 0.09);
              }
              if (guidePart && guidePart.notifyGuideEvent) guidePart.notifyGuideEvent('sticker_stamped');
              showToast(`✨ Stamped ${activeSt.icon} ${activeSt.name}!`);
            }
          } else {
            const emoji = btn.dataset.emote || '❤️';
            if (gs && window.StarlightEntities && window.StarlightEntities.triggerHeroEmote) {
              window.StarlightEntities.triggerHeroEmote(gs, emoji, 2.5);
              if (window.StarlightCoop && window.StarlightCoop.isInCoop && window.StarlightCoop.isInCoop()) {
                window.StarlightCoop.sendEmote(emoji);
              }
            }
          }
          if (Audio.petChirp) Audio.petChirp();
          else Audio.hintChime();
          closeEmoteTray();
        });
      });
      document.addEventListener('pointerdown', (e) => {
        if (!els.emoteTray || els.emoteTray.classList.contains('hidden')) return;
        const dock = document.getElementById('emoteDock');
        if (dock && dock.contains(e.target)) return;
        closeEmoteTray();
      });
    }

    // Mobile HUD drawers (Bag 🎒, Mission ▾, Menu ☰) — mutual exclusion & outside-tap dismiss
    if (els.hudBagToggleBtn && els.hudTopLeft) {
      els.hudBagToggleBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        closeEmoteTray();
        closeMobileHudDrawers('bag');
        const open = els.hudTopLeft.classList.toggle('bag-open');
        els.hudBagToggleBtn.setAttribute('aria-expanded', String(open));
        if (els.hudBagCaret) els.hudBagCaret.textContent = open ? '▴' : '▾';
        Audio.hintChime();
      });
    }
    if (els.missionExpandBtn && els.missionPlaque) {
      els.missionExpandBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        closeEmoteTray();
        closeMobileHudDrawers('mission');
        const open = els.missionPlaque.classList.toggle('mission-expanded');
        els.missionExpandBtn.setAttribute('aria-expanded', String(open));
        if (els.missionExpandCaret) els.missionExpandCaret.textContent = open ? '▴' : '▾';
        Audio.hintChime();
      });
    }
    if (els.hudMenuToggleBtn && els.hudTopRight) {
      els.hudMenuToggleBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        closeEmoteTray();
        closeMobileHudDrawers('menu');
        const open = els.hudTopRight.classList.toggle('menu-open');
        els.hudMenuToggleBtn.setAttribute('aria-expanded', String(open));
        els.hudMenuToggleBtn.textContent = open ? '✕' : '☰';
        Audio.hintChime();
      });
    }
    [els.albumBtn, els.dailyBtn, els.hudGearPill, els.clueHintBtn, els.storyQuestBtn, els.settingsBtn, els.devToolsBtn].forEach((btn) => {
      if (btn) btn.addEventListener('click', () => closeMobileHudDrawers());
    });
    document.addEventListener('pointerdown', (e) => {
      const inBag = els.hudTopLeft && els.hudTopLeft.classList.contains('bag-open') && els.hudTopLeft.contains(e.target);
      const inMission = els.missionPlaque && els.missionPlaque.classList.contains('mission-expanded') && els.missionPlaque.contains(e.target);
      const inMenu = els.hudTopRight && els.hudTopRight.classList.contains('menu-open') && els.hudTopRight.contains(e.target);
      if (!inBag && !inMission && !inMenu) closeMobileHudDrawers();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeMobileHudDrawers();
    });
    const syncRotateGateState = () => {
      closeMobileHudDrawers();
      if (els.rotateStatus && !isPortrait()) {
        els.rotateStatus.textContent = '';
        els.rotateStatus.classList.add('hidden');
      }
    };
    window.addEventListener('resize', syncRotateGateState);
    window.addEventListener('orientationchange', syncRotateGateState);
    if (els.rotateRefreshBtn) {
      els.rotateRefreshBtn.addEventListener('click', () => {
        if (callbacks.onOrientationRefresh) callbacks.onOrientationRefresh();
        try {
          window.dispatchEvent(new Event('resize'));
        } catch (_) {}
        if (els.rotateStatus) {
          if (isPortrait()) {
            els.rotateStatus.textContent = 'Still upright — swipe down from the top-right to unlock 🔒↻, or tap Open in Safari.';
            els.rotateStatus.classList.remove('hidden');
          } else {
            els.rotateStatus.textContent = '';
            els.rotateStatus.classList.add('hidden');
          }
        }
      });
    }

    // Minimap mobile collapse toggle & Big Map modal
    if (els.minimapToggleBtn && els.hudTopRight) {
      els.minimapToggleBtn.addEventListener('click', () => {
        const expanded = els.hudTopRight.classList.toggle('minimap-expanded');
        els.minimapToggleBtn.setAttribute('aria-expanded', String(expanded));
        if (expanded) closeMobileHudDrawers();
        Audio.hintChime();
      });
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
          if (guidePart && guidePart.notifyGuideEvent) guidePart.notifyGuideEvent('minimap_routed');
          if (els.bigMapModal) els.bigMapModal.classList.add('hidden');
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
  }

  return {
    init,
    setLoadingProgress,
    updateHud,
    showToast,
    showNextStationBanner,
    dismissNextStationBanner,
    flushPendingNextStationBanner,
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
    requireParentGate,
    openProfileModal,
    closeProfileModal,
    openFinisherPreviewModal,
    closeFinisherPreviewModal,
    openStartPage,
    closeStartPage,
    renderStartPage,
    isStartPageOpen,
    openChestRewardModal,
    closeChestRewardModal,
    isPortrait,
    openVictoryModal,
    closeVictoryModal,
    openWorldClearModal,
    closeWorldClearModal,
    highlightUnlockedBiome,
    openNextCardDrop,
    closeCardDropModal,
    TUTORIAL_STEPS,
    openSpellbook,
    closeSpellbook,
    openSettings,
    closeSettings,
    openCoopModal: (opts) => coopPart && coopPart.openCoopModal(opts),
    closeCoopModal: () => coopPart && coopPart.closeCoopModal(),
    updateCoopHud: () => coopPart && coopPart.updateCoopHud(),
    checkJoinLinkOnBoot: () => (coopPart && coopPart.checkJoinLinkOnBoot ? coopPart.checkJoinLinkOnBoot() : false),
    showSkillUnlockPopup,
    closeSkillUnlockPopup,
    closeAllOverlays,
    isMathActive,
    getActiveMathContext: () => (modalsPart && modalsPart.getActiveMathContext ? modalsPart.getActiveMathContext() : null),
    isHintOpen,
    isSpellingChallengeActive: () => (modalsPart && modalsPart.isSpellingChallengeActive ? modalsPart.isSpellingChallengeActive() : false),
    speakActiveSpelling: () => (modalsPart && modalsPart.speakActiveSpelling ? modalsPart.speakActiveSpelling() : false),
    isModalOpen,
    updateSpotlightGuide: (st) => guidePart && guidePart.updateSpotlightGuide(st),
    showReplayLevelUpGuide: (el, info) => (guidePart && guidePart.showReplayLevelUpGuide ? guidePart.showReplayLevelUpGuide(el, info) : false),
    notifyGuideEvent: (ev, payload) => guidePart && guidePart.notifyGuideEvent(ev, payload),
    getPendingShopGuideStep: (state) => (guidePart && guidePart.getPendingShopGuideStep ? guidePart.getPendingShopGuideStep(state) : null),
    resetGuideSession: () => guidePart && guidePart.resetGuideSession && guidePart.resetGuideSession(),
    resetGearReminder,
    resetAllGuides: (st) => guidePart && guidePart.resetAllGuides(st),
    isSpotlightActive: () => !!(guidePart && guidePart.isSpotlightActive && guidePart.isSpotlightActive()),
    isSpotlightBlockingWorld: () => !!(guidePart && guidePart.isSpotlightBlockingWorld && guidePart.isSpotlightBlockingWorld()),
    isKeyAllowedDuringSpotlight: (k) => (guidePart && guidePart.isKeyAllowedDuringSpotlight ? guidePart.isKeyAllowedDuringSpotlight(k) : true),
    isBattleGuideActive: () => !!(guidePart && guidePart.isBattleGuideActive && guidePart.isBattleGuideActive()),
    isClassSkillDemoActive: () => (guidePart && guidePart.isClassSkillDemoActive ? guidePart.isClassSkillDemoActive() : null),
    nudgeSpotlight: () => guidePart && guidePart.triggerNudge && guidePart.triggerNudge(),
    skipActiveGuide: () => guidePart && guidePart.skipActiveGuide(),
    skipAllGuides: () => guidePart && guidePart.skipAllGuides && guidePart.skipAllGuides(),
    getActiveGuideState: () => (guidePart && guidePart.getActiveGuideState ? guidePart.getActiveGuideState() : null),
  };
})();
