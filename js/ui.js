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
  let activeShopCategory = 'cape';
  let practiceState = null;
  let toastTimer = null;
  let resetConfirmTimer = null;
  let resetConfirmArmed = false;
  let activeAdultChallenge = null;
  let onSwitchSessionCb = null;
  let onDebugToggledCb = null;
  let getGameStateCb = null;

  function cacheElements() {
    els = {
      loadingOverlay: document.getElementById('loadingOverlay'),
      loadingBarFill: document.getElementById('loadingBarFill'),
      loadingStatus: document.getElementById('loadingStatus'),
      rotateOverlay: document.getElementById('rotateOverlay'),
      dismissRotateBtn: document.getElementById('dismissRotateBtn'),
      hudLayer: document.getElementById('hudLayer'),

      hudLevelBadge: document.getElementById('hudLevelBadge'),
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
      shopModal: document.getElementById('shopModal'),
      closeShopBtn: document.getElementById('closeShopBtn'),
      shopBalancePill: document.getElementById('shopBalancePill'),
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
      practiceFiftyFiftyBtn: document.getElementById('practiceFiftyFiftyBtn'),
      practiceFiftyFiftyCount: document.getElementById('practiceFiftyFiftyCount'),
      biomeSelectorRow: document.getElementById('biomeSelectorRow'),
      sessionsBtn: document.getElementById('sessionsBtn'),
      bookBtn: document.getElementById('bookBtn'),
      settingsBtn: document.getElementById('settingsBtn'),
      muteBtn: document.getElementById('muteBtn'),
      fullscreenBtn: document.getElementById('fullscreenBtn'),
      toastBanner: document.getElementById('toastBanner'),

      hitActionBtn: document.getElementById('hitActionBtn'),
      hitBtnBadge: document.getElementById('hitBtnBadge'),
      hitBtnEmoji: document.getElementById('hitBtnEmoji'),
      hitBtnLabel: document.getElementById('hitBtnLabel'),
      hitBtnSub: document.getElementById('hitBtnSub'),
      skillHealBtn: document.getElementById('skillHealBtn'),
      cdHeal: document.getElementById('cdHeal'),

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
      sessionsGrid: document.getElementById('sessionsGrid'),

      victoryModal: document.getElementById('victoryModal'),
      victoryStars: document.getElementById('victoryStars'),
      victoryTitle: document.getElementById('victoryTitle'),
      victorySubtitle: document.getElementById('victorySubtitle'),
      victoryFactsList: document.getElementById('victoryFactsList'),
      victoryRewards: document.getElementById('victoryRewards'),
      victoryPetEvolution: document.getElementById('victoryPetEvolution'),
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
      settingsDebugToggle: document.getElementById('settingsDebugToggle'),
      settingsUnlockAllToggle: document.getElementById('settingsUnlockAllToggle'),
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
      parentNewPinInput: document.getElementById('parentNewPinInput'),
      parentSavePinBtn: document.getElementById('parentSavePinBtn'),
      parentPinSaveStatus: document.getElementById('parentPinSaveStatus'),
    };
  }

  /* ---------- Visual Hint Diagram Renderer (Strategy + Visual Array + Flip Trick) ---------- */
  function appendArrayAndCommutative(container, hint) {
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
        rowsHtml += `<div class="hv-array-row">${dots}<span class="hv-array-cum">${(r + 1) * hint.array.cols}</span></div>`;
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

  function renderHintVisual(container, hint) {
    container.innerHTML = '';
    if (!hint) return;

    if (hint.type === 'x0') {
      container.innerHTML = `
        <div class="hv-bubble">✨ Empty Basket → <strong>0</strong> ✨</div>
        <div class="hv-tile hv-tile-zero">0</div>
      `;
      return;
    }

    if (hint.type === 'x1') {
      container.innerHTML = `
        <div class="hv-mirror">
          <span class="hv-tile">${hint.n}</span>
          <span>🪞</span>
          <span>→</span>
          <span class="hv-tile" style="background:#fff6be">${hint.n}</span>
        </div>
      `;
      appendArrayAndCommutative(container, hint);
      return;
    }

    if (hint.type === 'x2') {
      const apples = '🍎'.repeat(Math.min(10, Math.max(1, hint.n)));
      container.innerHTML = `
        <div class="hv-basket"><div class="hv-basket-icons">${apples}</div><div class="hv-basket-num">${hint.n}</div></div>
        <strong style="font-size:20px">+</strong>
        <div class="hv-basket"><div class="hv-basket-icons">${apples}</div><div class="hv-basket-num">${hint.n}</div></div>
        <strong style="font-size:20px">=</strong>
        <div class="hv-tile" style="background:#ffe787">${hint.answer}</div>
      `;
      appendArrayAndCommutative(container, hint);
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
        <div class="hv-tile" style="background:#ffe787">${hint.answer}</div>
      `;
      appendArrayAndCommutative(container, hint);
      return;
    }

    if (hint.type === 'x5') {
      let html = '';
      hint.steps.forEach((val) => {
        html += `<div class="hv-hand"><span class="hv-hand-emoji">🖐️</span><span class="hv-hand-count">${val}</span></div>`;
      });
      container.innerHTML = html || '<div class="hv-tile">0</div>';
      appendArrayAndCommutative(container, hint);
      return;
    }

    if (hint.type === 'x10') {
      container.innerHTML = `
        <div class="hv-tile">${hint.n}</div>
        <strong style="font-size:18px">+</strong>
        <div class="hv-tile hv-tile-zero">0</div>
        <strong style="font-size:18px">→</strong>
        <div class="hv-tile" style="background:#d9f7cb">${hint.answer}</div>
      `;
      appendArrayAndCommutative(container, hint);
      return;
    }

    if (hint.type === 'x4') {
      container.innerHTML = `
        <div class="hv-tile">${hint.n}</div>
        <span class="hv-jump-pill">×2 double</span>
        <div class="hv-tile" style="background:#ddf2ff">${hint.mid}</div>
        <span class="hv-jump-pill">×2 again!</span>
        <div class="hv-tile" style="background:#ffe787">${hint.answer}</div>
      `;
      appendArrayAndCommutative(container, hint);
      return;
    }

    if (hint.type === 'split') {
      const clsB = hint.isSub ? 'hv-chunk-sub' : 'hv-chunk-b';
      container.innerHTML = `
        <div class="hv-split-bar">
          <div class="hv-split-chunk hv-chunk-a">${hint.partALabel}</div>
          <div class="hv-split-chunk ${clsB}">${hint.partBLabel}</div>
          <strong style="font-size:18px">=</strong>
          <div class="hv-tile" style="background:#ffe787">${hint.answer}</div>
        </div>
      `;
      appendArrayAndCommutative(container, hint);
      return;
    }

    if (hint.type === 'division') {
      let groupsHtml = '';
      const maxGroups = Math.min(9, Math.max(1, hint.quotient));
      for (let g = 0; g < maxGroups; g++) {
        groupsHtml += `<div class="hv-div-group"><span class="hv-div-num">${hint.divisor}</span><span class="hv-div-idx">#${g + 1}</span></div>`;
      }
      container.innerHTML = `
        <div class="hv-div-wrap">
          <div class="hv-div-groups">${groupsHtml}</div>
          <div class="hv-commutative-pill">🔄 ${hint.quotient} × ${hint.divisor} = ${hint.dividend}</div>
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
      html += `<strong style="font-size:18px">=</strong><div class="hv-tile" style="background:#ffe787">${hint.answer}</div>`;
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
      html += `<span class="hv-tile" style="background:#ffe787">${hint.answer}</span></div>`;
      container.innerHTML = html;
    }
  }

  /* ---------- Standalone Owl Sage Hint (For Clue Plaque & Wrong-Zone Blocks) ---------- */
  function showStandaloneHint(problem, owlBannerText) {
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
    renderHintVisual(els.hintVisual, h);
    els.hintFooterText.textContent = `${h.footer}  →  Walk to Signpost #${problem.answer}!`;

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
      btn.classList.remove('wrong-picked');
      btn.disabled = false;
      const valEl = btn.querySelector('.ans-val');
      if (valEl) valEl.textContent = problem.choices[i];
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
    const pick = wrongCandidates[Math.floor(Math.random() * wrongCandidates.length)];
    pick.classList.add('wrong-picked');
    pick.disabled = true;
    els.mathFeedbackLine.textContent = '🪄 50/50 Star Wand hid one wrong choice!';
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

  function showMathHint() {
    if (!activeMath) return;
    activeMath.usedHint = true;
    const h = activeMath.problem.hint;
    els.hintOwlBanner.classList.add('hidden');
    els.hintRuleTitle.textContent = h.title;
    els.hintRuleSubtitle.textContent = h.subtitle;
    renderHintVisual(els.hintVisual, h);
    els.hintFooterText.textContent = h.footer;
    els.hintCard.classList.remove('hidden');
    updateSpeedCritBar();
    Audio.hintChime();
  }

  function toggleMathHint() {
    if (activeMath) {
      if (els.hintCard.classList.contains('hidden')) showMathHint();
      else els.hintCard.classList.add('hidden');
      return;
    }
    // If no combat bar is open, H key toggles Owl Sage's hint for the active Mission Clue!
    const gs = getGameStateCb ? getGameStateCb() : null;
    if (gs && gs.mission && gs.mission.phase === 'clue' && gs.mission.activeClue) {
      if (els.hintCard.classList.contains('hidden')) {
        showStandaloneHint(gs.mission.activeClue, `🦉 Clue Helper: Find Signpost for ${gs.mission.activeClue.prompt}`);
      } else {
        hideStandaloneHint();
      }
    }
  }

  function handleAnswerPick(idx) {
    if (!activeMath) return;
    const problem = activeMath.problem;
    const picked = problem.choices[idx];
    const buttons = els.mathAnswersRow.querySelectorAll('.answer-btn');

    if (picked === problem.answer) {
      const speedCrit = !activeMath.usedHint && activeMath.critTimer > 0;
      MathEngine.recordResult(problem.ruleId, true, activeMath.usedHint, problem);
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
      if (cb) cb({ speedCrit, skillType, problem });
    } else {
      MathEngine.recordResult(problem.ruleId, false, activeMath.usedHint, problem);
      if (activeMath.onWrong) activeMath.onWrong();
      Audio.wrongBonk();
      if (buttons[idx]) {
        buttons[idx].classList.add('wrong-picked');
        buttons[idx].disabled = true;
      }
      els.mathBar.classList.remove('shake');
      void els.mathBar.offsetWidth;
      els.mathBar.classList.add('shake');
      els.mathFeedbackLine.textContent = 'Almost! Try another button, or tap 💡 HINT to ask Owl Sage!';
      els.mathFeedbackLine.classList.remove('hidden');
      if (els.hintToggleBtn) {
        els.hintToggleBtn.classList.remove('hint-pulse');
        void els.hintToggleBtn.offsetWidth;
        els.hintToggleBtn.classList.add('hint-pulse');
      }
    }
  }

  function updateSpeedCritBar() {
    if (!activeMath) return;
    const pct = Math.max(0, (activeMath.critTimer / SPEED_CRIT_SECONDS) * 100);
    els.speedCritFill.style.width = `${pct.toFixed(1)}%`;
    if (activeMath.usedHint) {
      els.speedCritLabel.textContent = '🦉 HINT ACTIVE · NORMAL';
      els.speedCritFill.style.width = '0%';
    } else if (activeMath.critTimer > 0) {
      els.speedCritLabel.textContent = '⚡ SPEED CRIT 1.6×';
    } else {
      els.speedCritLabel.textContent = '✨ NORMAL HIT (NO RUSH!)';
    }
  }

  function tickMathTimer(rawDt) {
    if (!activeMath) return;
    if (activeMath.critTimer > 0) {
      activeMath.critTimer = Math.max(0, activeMath.critTimer - rawDt);
      updateSpeedCritBar();
    }
  }

  /* ---------- 10-Session Multiplier Selector Modal ---------- */
  function openSessionsModal() {
    closeAllOverlays();
    renderSessionsGrid();
    els.sessionsModal.classList.remove('hidden');
    Audio.hintChime();
  }

  function closeSessionsModal() {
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
        const reqMult = Math.max(1, (b.requiredSession || b.order || 1) - 1);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `biome-pill-btn${isCurrent ? ' active' : ''}${unlocked ? '' : ' locked'}`;
        btn.dataset.biomeId = b.id;
        btn.disabled = !unlocked;
        btn.innerHTML = `
          <span class="biome-pill-icon">${unlocked ? b.icon : '🔒'}</span>
          <span class="biome-pill-info">
            <span class="biome-pill-name">${b.name}</span>
            <span class="biome-pill-sub">Map ${b.order} · ×${b.recommendedMultiplier} Focus</span>
          </span>
          <span class="biome-pill-tag">${isCurrent ? 'HERE' : unlocked ? 'GO ▶' : `Clear ×${reqMult}`}</span>
        `;
        if (unlocked) {
          btn.addEventListener('click', () => {
            closeSessionsModal();
            const targetMult = MathEngine.isSessionUnlocked(b.recommendedMultiplier)
              ? b.recommendedMultiplier
              : prog.activeSession;
            if (onSwitchSessionCb) onSwitchSessionCb(targetMult, b.id);
          });
        }
        els.biomeSelectorRow.appendChild(btn);
      });
    }

    els.sessionsGrid.innerHTML = '';

    MathEngine.SESSIONS.forEach((sess) => {
      const unlocked = MathEngine.isSessionUnlocked(sess.multiplier);
      const isActive = prog.activeSession === sess.multiplier && prog.questMode !== 'divide';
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
          closeSessionsModal();
          if (onSwitchSessionCb) onSwitchSessionCb(sess.multiplier, null, 'multiply');
        });
      }
      const divBtn = card.querySelector('.session-div-btn');
      if (divUnlocked && divBtn) {
        divBtn.addEventListener('click', () => {
          closeSessionsModal();
          if (onSwitchSessionCb) onSwitchSessionCb(sess.multiplier, null, 'divide');
        });
      }
      els.sessionsGrid.appendChild(card);
    });
  }

  /* ---------- Mission Victory Modal ---------- */
  function openVictoryModal(victoryRes, gameState) {
    closeMathChallenge(true);
    const comp = victoryRes.completion;
    const sess = MathEngine.getSessionInfo(comp.multiplier);
    const starsStr = '★'.repeat(comp.starsEarned) + '☆'.repeat(3 - comp.starsEarned);

    els.victoryStars.textContent = starsStr;
    els.victoryTitle.textContent = `${sess.title} Cleared!`;
    els.victorySubtitle.textContent =
      comp.multiplier < 10
        ? `Amazing! You followed every ×${comp.multiplier} clue in order and unlocked Session ×${comp.multiplier + 1}!`
        : 'Legendary! You conquered every single Multiplier Session from ×1 to ×10!';

    els.victoryFactsList.innerHTML = '';
    (victoryRes.factsMastered || []).forEach((f) => {
      const chip = document.createElement('span');
      chip.className = 'victory-fact-chip';
      chip.textContent = f;
      els.victoryFactsList.appendChild(chip);
    });

    els.victoryRewards.textContent = `🪙 ${gameState.hero.coins} Gold · ⭐ ${gameState.hero.starCards} Star Cards`;

    const pet = comp.petEvolution || MathEngine.getPetEvolution();
    if (els.victoryPetEvolution) {
      if (comp.petEvolved) {
        els.victoryPetEvolution.textContent = `🎉 Sparky evolved! ${comp.previousPetTitle} → ${pet.icon} ${pet.title}!`;
      } else if (pet.nextTitle) {
        els.victoryPetEvolution.textContent = `${pet.icon} ${pet.title} · ${pet.totalStars} session stars — ${pet.starsToNext} more to become ${pet.nextTitle}!`;
      } else {
        els.victoryPetEvolution.textContent = `${pet.icon} ${pet.title} · ${pet.totalStars} session stars — Sparky's final form!`;
      }
    }

    if (comp.multiplier < 10) {
      els.victoryNextBtn.classList.remove('hidden');
      els.victoryNextBtn.textContent = `NEXT SESSION: ×${comp.multiplier + 1} ▶`;
      els.victoryNextBtn.dataset.nextMult = String(comp.multiplier + 1);
    } else {
      els.victoryNextBtn.classList.add('hidden');
    }
    els.victoryReplayBtn.dataset.replayMult = String(comp.multiplier);
    els.victoryModal.classList.remove('hidden');
  }

  function closeVictoryModal() {
    els.victoryModal.classList.add('hidden');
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

  function startPractice(ruleId, gameState, mode) {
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
      btn.disabled = false;
      btn.classList.remove('wrong-picked');
      btn.querySelector('.ans-val').textContent = prob.choices[idx];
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
    const pick = wrongs[Math.floor(Math.random() * wrongs.length)];
    pick.classList.add('wrong-picked');
    pick.disabled = true;
    els.practiceFeedback.textContent = '🪄 50/50 Star Wand hid one wrong choice!';
    els.practiceFeedback.style.color = '#6f2cb8';
    Audio.hintChime();
    updatePracticeFiftyFiftyButton();
  }

  function showPracticeHint() {
    if (!practiceState || !practiceState.currentProblem) return;
    practiceState.usedHint = true;
    const h = practiceState.currentProblem.hint;
    els.practiceHintTitle.textContent = `${h.title} — ${h.subtitle}`;
    renderHintVisual(els.practiceHintVisual, h);
    els.practiceHintFooter.textContent = h.footer;
    els.practiceHintBox.classList.remove('hidden');
    Audio.hintChime();
  }

  function handlePracticeAnswer(idx) {
    if (!practiceState || !practiceState.currentProblem) return;
    const prob = practiceState.currentProblem;
    const picked = prob.choices[idx];
    const btns = els.practiceAnswers.querySelectorAll('.answer-btn');

    if (picked === prob.answer) {
      const reward = 6;
      practiceState.score += 1;
      practiceState.coinsEarned += reward;
      if (practiceState.gameState) {
        practiceState.gameState.hero.coins += reward;
        if (window.StarlightEntities && window.StarlightEntities.syncHeroToStorage) {
          window.StarlightEntities.syncHeroToStorage(practiceState.gameState);
        }
      }
      MathEngine.recordResult(prob.ruleId, true, practiceState.usedHint, prob);
      if (window.StarlightDaily) {
        window.StarlightDaily.recordMathSolve(1);
      }
      els.practiceCoinsEarned.textContent = String(practiceState.coinsEarned);
      els.practiceFeedback.textContent = `✨ Awesome! ${prob.a} ${prob.op} ${prob.b} = ${prob.answer}! (+${reward} 🪙)`;
      els.practiceFeedback.style.color = '#1e8537';
      Audio.coin();
      btns.forEach((b) => (b.disabled = true));
      practiceState.step += 1;
      setTimeout(() => nextPracticeQuestion(), 620);
    } else {
      MathEngine.recordResult(prob.ruleId, false, practiceState.usedHint, prob);
      Audio.wrongBonk();
      if (btns[idx]) {
        btns[idx].classList.add('wrong-picked');
        btns[idx].disabled = true;
      }
      els.practiceFeedback.textContent = 'Almost! Try another button, or tap 💡 HINT for Owl Sage!';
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
    const targetRule = practiceState.ruleId || `x${MathEngine.getActiveSession()}`;
    const m = MathEngine.boostPracticeMastery(targetRule, practiceState.score);
    els.practiceQuestionCard.classList.add('hidden');
    els.practiceSummary.classList.remove('hidden');
    els.summaryStars.textContent = '★'.repeat(Math.max(1, m.stars)) + '☆'.repeat(3 - Math.max(1, m.stars));
    els.summaryHeadline.textContent = `${practiceState.label} Warm-Up Complete!`;
    els.summaryDetail.textContent = `You solved all ${practiceState.total} spells and earned +${practiceState.coinsEarned} gold coins!`;
    Audio.levelUp();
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
    if (els.albumModal) els.albumModal.classList.add('hidden');
  }

  function renderAlbumModal() {
    const Col = window.StarlightCollection;
    const Biomes = window.StarlightBiomes;
    if (!Col || !els.albumGrid) return;

    const summary = Col.getSummary();
    if (els.albumSummaryPill) {
      els.albumSummaryPill.textContent = `${summary.discovered} / ${summary.total} Cards · ✨ ${summary.shinyCount} Shiny`;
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
      const spriteUrl = Assets.getSpritePreviewUrl
        ? Assets.getSpritePreviewUrl(m.sprite)
        : `./assets/${m.sprite}.webp`;

      const card = document.createElement('div');
      card.className = `monster-card${prog.discovered ? ' discovered' : ' locked'}${prog.shiny ? ' shiny' : ''}`;
      card.dataset.monsterId = m.id;

      const factsHtml =
        prog.discovered && prog.masteredFacts.length > 0
          ? prog.masteredFacts
              .slice(-3)
              .map((f) => `<span class="mc-fact-chip">${f}</span>`)
              .join('')
          : `<span class="mc-fact-empty">${prog.discovered ? 'Battle more to log facts!' : `Explore ${biome ? biome.name : 'the world'}!`}</span>`;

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
        <div class="mc-facts-row">${factsHtml}</div>
        <div class="mc-footer">${prog.discovered ? `Defeated ×${prog.defeated}` : '🔒 Silhouette'}</div>
      `;
      els.albumGrid.appendChild(card);
    });
  }

  /* ---------- Coin Shop Modal ---------- */
  function openShopModal() {
    closeAllOverlays();
    renderShopModal();
    if (els.shopModal) els.shopModal.classList.remove('hidden');
    Audio.hintChime();
  }

  function closeShopModal() {
    if (els.shopModal) els.shopModal.classList.add('hidden');
  }

  function renderShopModal() {
    const Shop = window.StarlightShop;
    if (!Shop || !els.shopGrid) return;
    const gs = getGameStateCb ? getGameStateCb() : null;
    const st = Shop.getShopState(gs);

    if (els.shopBalancePill) {
      els.shopBalancePill.textContent = `🪙 ${st.coins} Gold · 🪄 ${st.consumables.fiftyFifty || 0} Wands`;
    }

    if (els.shopLoadoutBar) {
      const eqCape = Shop.getItem('cape', st.equipped.cape) || Shop.getItem('cape', 'default');
      const eqSword = Shop.getItem('sword', st.equipped.sword) || Shop.getItem('sword', 'default');
      const eqSparky = Shop.getItem('sparky', st.equipped.sparky) || Shop.getItem('sparky', 'default');
      els.shopLoadoutBar.innerHTML = `
        <span class="loadout-chip">🧥 ${eqCape ? eqCape.name : 'Classic'}</span>
        <span class="loadout-chip">⚔️ ${eqSword ? eqSword.name : 'Classic'}</span>
        <span class="loadout-chip">🐉 ${eqSparky ? eqSparky.name : 'Classic'}</span>
        <span class="loadout-chip">🪄 ${st.consumables.fiftyFifty || 0} Wands</span>
      `;
    }

    if (els.shopCategoryTabs) {
      els.shopCategoryTabs.querySelectorAll('.album-tab-btn').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.shopCat === activeShopCategory);
      });
    }

    const items = Shop.getCatalog(activeShopCategory);
    els.shopGrid.innerHTML = '';

    items.forEach((it) => {
      const owned = Shop.isOwned(it.id, it.category);
      const equipped = Shop.isEquipped(it.category, it.id);
      const canAfford = st.coins >= it.price;

      const card = document.createElement('div');
      card.className = `shop-item-card${equipped ? ' equipped' : owned ? ' owned' : ''}`;
      card.dataset.itemId = it.id;

      let btnLabel = `Buy 🪙 ${it.price}`;
      let btnCls = canAfford ? 'btn-green' : 'btn-blue';
      let disabled = false;

      if (it.category === 'consumable') {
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
      } else {
        disabled = !canAfford;
      }

      const swatchStyle =
        it.visual && (it.visual.color || it.visual.slashColor || it.visual.auraColor)
          ? `style="background:${it.visual.rainbow ? 'linear-gradient(135deg,#ff6b9d,#ffe052,#5ee7ff)' : it.visual.color || it.visual.slashColor || it.visual.auraColor}"`
          : '';

      card.innerHTML = `
        <div class="shop-item-icon" ${swatchStyle}>${it.icon}</div>
        <div class="shop-item-name">${it.name}</div>
        <div class="shop-item-desc">${it.desc}</div>
        <button type="button" class="glossy-btn ${btnCls} btn-small shop-action-btn" ${disabled ? 'disabled' : ''}>${btnLabel}</button>
      `;

      const actionBtn = card.querySelector('.shop-action-btn');
      actionBtn.addEventListener('click', () => {
        if (owned && it.category !== 'consumable' && it.category !== 'sticker') {
          const res = Shop.equipItem(it.category, it.id);
          if (res.ok) {
            Audio.hintChime();
            if (gs && window.StarlightEntities && window.StarlightEntities.spawnSparkles) {
              const target = it.category === 'sparky' ? gs.pet : gs.hero;
              const col = (it.visual && (it.visual.sparkle || it.visual.sparkleColor || it.visual.color || it.visual.slashColor)) || '#ffe866';
              window.StarlightEntities.spawnSparkles(gs, target.x, target.y, col, 20, 0.11);
            }
            showToast(`✨ Equipped ${it.name}! Look at your hero & Sparky!`);
            renderShopModal();
          }
        } else {
          const res = Shop.buyItem(it.id, it.category, gs);
          if (res.ok) {
            Audio.chestOpen();
            if (gs && window.StarlightEntities && window.StarlightEntities.spawnSparkles && it.category !== 'consumable') {
              const target = it.category === 'sparky' ? gs.pet : gs.hero;
              const col = (it.visual && (it.visual.sparkle || it.visual.sparkleColor || it.visual.color || it.visual.slashColor)) || '#ffe866';
              window.StarlightEntities.spawnSparkles(gs, target.x, target.y, col, 24, 0.12);
            }
            showToast(
              it.category === 'consumable'
                ? `🪄 Bought 1 ${it.name}! Tap 🪄 50/50 during any math question!`
                : it.category === 'sticker'
                ? `⭐ Collected ${it.name}! View it in your Sticker Album!`
                : `🎉 Unlocked & Equipped ${it.name}!`
            );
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

  /* ---------- Daily Quest & Gentle Streak Modal ---------- */
  function openDailyModal() {
    closeAllOverlays();
    renderDailyModal();
    if (els.dailyModal) els.dailyModal.classList.remove('hidden');
    Audio.hintChime();
  }

  function closeDailyModal() {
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
      const accStr = rep.accuracyPct != null ? `${rep.accuracyPct}%` : '—';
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
          const accText = t.accuracyPct != null ? `${t.accuracyPct}%` : '—';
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
    showToast(`🦉 This is Zone ${evt.zone.number}! Solve ${cluePrompt} — tap 💡 HINT if you want help!`);
    if (els.clueHintBtn) {
      els.clueHintBtn.classList.remove('hint-pulse');
      void els.clueHintBtn.offsetWidth;
      els.clueHintBtn.classList.add('hint-pulse');
    }
  }

  function closeAllOverlays() {
    closeMathChallenge(true);
    closeSessionsModal();
    closeVictoryModal();
    closeSpellbook();
    closeAlbumModal();
    closeCertificateModal();
    closeShopModal();
    closeDailyModal();
    closeParentModal();
    closeBigMapModal();
    closeSettings();
  }

  /* ---------- HUD & Numbered Circular Minimap ---------- */
  function updateHud(state) {
    const h = state.hero;
    const mission = state.mission;

    els.hudLevelBadge.textContent = `Lv ${h.level}`;
    const modeSym = mission.questMode === 'divide' ? '÷' : '×';
    els.hudSessionPill.textContent = `Session ${modeSym}${mission.multiplier} ▾`;
    els.hpBarFill.style.width = `${Math.max(0, Math.min(100, (h.hp / h.maxHp) * 100))}%`;
    els.hpBarText.textContent = `HP ${Math.round(h.hp)} / ${h.maxHp}`;
    els.mpBarFill.style.width = `${Math.max(0, Math.min(100, (h.mp / h.maxMp) * 100))}%`;
    els.mpBarText.textContent = `MP ${Math.round(h.mp)} / ${h.maxMp}`;
    els.xpBarFill.style.width = `${Math.min(100, (h.xp / h.xpNext) * 100)}%`;
    els.hudCoins.textContent = String(h.coins);
    els.hudStars.textContent = String(h.starCards);

    // Sync top-left Hero Portrait border/glow with equipped Cape cosmetic!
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
    }
    if (els.hudAlbumCount && window.StarlightCollection) {
      const colSum = window.StarlightCollection.getSummary();
      els.hudAlbumCount.textContent = `${colSum.discovered}/${colSum.total}`;
    }
    if (els.hudDailyCount && els.dailyBtn && window.StarlightDaily) {
      const dSt = window.StarlightDaily.syncForToday();
      els.dailyBtn.classList.toggle('daily-ready', !!dSt.canClaim);
      els.hudDailyCount.textContent = dSt.canClaim
        ? 'CLAIM!'
        : dSt.questClaimed
        ? `✓ ${dSt.streak}🔥`
        : `${dSt.questProgress}/${dSt.questTarget}`;
    }

    // Top-Center Mission Plaque
    const activeBiome = state.biome || (World.getBiome ? World.getBiome() : null);
    if (mission.questMode === 'divide') {
      const bLabel = activeBiome ? `${activeBiome.icon} ${activeBiome.shortLabel}` : '🔄';
      els.missionSessionTitle.textContent = `${bLabel} · ÷${mission.multiplier} Reverse`;
    } else if (activeBiome && activeBiome.id !== 'windmill_meadow') {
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
      if (charged) {
        const left = charged.hitsTotal - charged.hitsDone;
        els.missionClueText.textContent =
          left === 1
            ? `✨ Tap FINISH! (${charged.targetValue}!)`
            : `⚔️ Tap HIT! (${charged.hitsDone * charged.stepValue}/${charged.targetValue} · ${left} left)`;
      } else {
        els.missionClueText.textContent = `⚔️ Zone #${zNum} Squad (${alive} left)`;
      }
      els.clueHintBtn.classList.add('hidden');
    } else if (mission.phase === 'clue' && mission.activeClue) {
      els.missionClueText.textContent = `🧭 Find Zone:  ${mission.activeClue.prompt}`;
      els.clueHintBtn.classList.remove('hidden');
    } else {
      els.missionClueText.textContent = `🏆 Session ×${mission.multiplier} Complete!`;
      els.clueHintBtn.classList.add('hidden');
    }

    // Inline Fever Pill
    const inFever = h.feverTimer > 0;
    els.feverBanner.classList.toggle('fever-active', inFever);
    els.feverText.textContent = inFever ? `FEVER ${Math.ceil(h.feverTimer)}s!` : `★ ${Math.min(3, h.comboCount)}/3`;
    els.feverTimerTrack.classList.toggle('hidden', !inFever);
    if (inFever) els.feverTimerFill.style.width = `${(h.feverTimer / h.feverDuration) * 100}%`;

    // Boss Bar (Phase 1 Shield vs Phase 2 Golden Crown!)
    if (state.boss && state.boss.alive) {
      els.bossHud.classList.remove('hidden');
      const phase = state.boss.bossPhase || 1;
      const bName = state.boss.name || 'Elder Pebble-Shell';
      els.bossName.textContent = `${bName} · Phase ${phase}/2`;
      els.bossHpFill.style.width = `${(state.boss.hp / state.boss.maxHp) * 100}%`;
      els.bossHpText.textContent = `${Math.round(state.boss.hp)} / ${state.boss.maxHp}`;
      els.bossShieldTag.classList.remove('hidden');
      if (state.boss.shieldActive) {
        els.bossShieldTag.textContent = '🛡️ MATH SHIELD';
        els.bossShieldTag.classList.remove('phase2');
      } else {
        els.bossShieldTag.textContent = '👑 PHASE 2 POWER!';
        els.bossShieldTag.classList.add('phase2');
      }
    } else {
      els.bossHud.classList.add('hidden');
    }

    updateSkillButton(els.skillHealBtn, els.cdHeal, h.cooldowns.heal);
    updateHitActionButton(state);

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
        els.hitActionBtn.classList.add('mode-finisher');
        els.hitBtnBadge.textContent = isShieldBreak ? 'BREAK!' : 'FINAL!';
        els.hitBtnEmoji.textContent = isShieldBreak ? '🛡️' : '✨';
        els.hitBtnLabel.textContent = isShieldBreak ? 'SHATTER!' : 'FINISH!';
        els.hitBtnSub.textContent = `→ ${charged.targetValue}!`;
      } else {
        els.hitActionBtn.classList.add('mode-charged');
        els.hitBtnBadge.textContent = `+${charged.stepValue}`;
        els.hitBtnEmoji.textContent = '⚔️';
        els.hitBtnLabel.textContent = 'HIT!';
        els.hitBtnSub.textContent = `${charged.hitsDone}/${charged.hitsTotal} hits`;
      }
    } else {
      const near = window.StarlightEntities && window.StarlightEntities.findNearestUnchargedMonster(state, 0.15);
      els.hitBtnBadge.textContent = near ? 'BATTLE' : 'SPACE';
      els.hitBtnEmoji.textContent = near ? '❓' : '⚔️';
      els.hitBtnLabel.textContent = near ? 'FIGHT!' : 'HIT!';
      els.hitBtnSub.textContent = near ? near.name.split(' ')[0] : 'Walk to mob';
    }
  }

  function updateSkillButton(btn, maskEl, cd) {
    if (cd > 0.05) {
      btn.classList.add('on-cooldown');
      maskEl.textContent = `${Math.ceil(cd)}s`;
    } else {
      btn.classList.remove('on-cooldown');
      maskEl.textContent = '';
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

    // Active Monsters
    state.monsters.forEach((m) => {
      if (!m.alive) return;
      ctx.fillStyle = m.isBoss ? '#ff3b9a' : '#ff4d4d';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = isBig ? 2.5 : 1.5;
      ctx.beginPath();
      ctx.arc(m.x * w, m.y * h, (m.isBoss ? 7.5 : 4.5) * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });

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

  function showToast(msg) {
    els.toastBanner.textContent = msg;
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
    getGameStateCb = callbacks.getGameState;

    els.muteBtn.textContent = Audio.isMuted() ? '🔇' : '🔊';

    els.dismissRotateBtn.addEventListener('click', () => els.rotateOverlay.classList.add('dismissed'));

    // Manual HIT / Finisher + HEAL buttons
    els.hitActionBtn.addEventListener('click', () => callbacks.onHitAction());
    els.skillHealBtn.addEventListener('click', () => callbacks.onHealTap());

    // Clue Plaque 💡 HINT button
    els.clueHintBtn.addEventListener('click', () => {
      const gs = getGameStateCb ? getGameStateCb() : null;
      if (gs && gs.mission && gs.mission.activeClue) {
        showStandaloneHint(gs.mission.activeClue, `🦉 Clue Helper: Find Signpost for ${gs.mission.activeClue.prompt}`);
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
    els.cancelMathBtn.addEventListener('click', () => closeMathChallenge(true));
    els.mathAnswersRow.querySelectorAll('.answer-btn').forEach((btn) => {
      btn.addEventListener('click', () => handleAnswerPick(Number(btn.dataset.idx)));
    });

    // Top-right & Top-left Utility Buttons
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

    // Victory Modal
    els.victoryNextBtn.addEventListener('click', () => {
      const nextM = Number(els.victoryNextBtn.dataset.nextMult || 2);
      closeVictoryModal();
      if (onSwitchSessionCb) onSwitchSessionCb(nextM);
    });
    els.victoryReplayBtn.addEventListener('click', () => {
      const replayM = Number(els.victoryReplayBtn.dataset.replayMult || 1);
      closeVictoryModal();
      if (onSwitchSessionCb) onSwitchSessionCb(replayM);
    });
    els.victoryMapBtn.addEventListener('click', () => {
      closeVictoryModal();
      openSessionsModal();
    });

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
    if (els.practiceHintBtn) els.practiceHintBtn.addEventListener('click', showPracticeHint);
    if (els.practiceFiftyFiftyBtn) {
      els.practiceFiftyFiftyBtn.addEventListener('click', triggerPracticeFiftyFifty);
    }
    if (els.minimapBtn) els.minimapBtn.addEventListener('click', openBigMapModal);
    if (els.closeBigMapBtn) els.closeBigMapBtn.addEventListener('click', closeBigMapModal);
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
    if (els.closeShopBtn) els.closeShopBtn.addEventListener('click', closeShopModal);
    if (els.shopCategoryTabs) {
      els.shopCategoryTabs.querySelectorAll('.album-tab-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          activeShopCategory = btn.dataset.shopCat || 'cape';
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
    openDailyModal,
    closeDailyModal,
    openParentModal,
    closeParentModal,
    openVictoryModal,
    closeVictoryModal,
    openSpellbook,
    closeSpellbook,
    openSettings,
    closeSettings,
    closeAllOverlays,
    isMathActive() {
      return !!activeMath;
    },
    isModalOpen() {
      return (
        !els.spellbookModal.classList.contains('hidden') ||
        !els.settingsModal.classList.contains('hidden') ||
        !els.sessionsModal.classList.contains('hidden') ||
        !els.victoryModal.classList.contains('hidden') ||
        (els.albumModal && !els.albumModal.classList.contains('hidden')) ||
        (els.certificateModal && !els.certificateModal.classList.contains('hidden')) ||
        (els.shopModal && !els.shopModal.classList.contains('hidden')) ||
        (els.dailyModal && !els.dailyModal.classList.contains('hidden')) ||
        (els.parentModal && !els.parentModal.classList.contains('hidden')) ||
        (els.bigMapModal && !els.bigMapModal.classList.contains('hidden'))
      );
    },
  };
})();
