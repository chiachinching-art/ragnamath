/* ============================================================================
   js/uiModals.js — Math Challenge & Visual Hints, Spellbook & Practice,
   World Maps & Math Tables, Victory, Daily, Story, Profile, Parent, Settings,
   Certificate & Dev Lab Modals
   Part of StarlightUI (loaded before js/ui.js)
   ============================================================================ */
(function () {
  'use strict';

  const parts = (window._StarlightUIParts = window._StarlightUIParts || {});

  const SPEED_CRIT_SECONDS = 60; // relaxed 1-minute counting time for young kids
  const OWL_CORRECT_QUOTES = [
    '🦉 Hoo-hoo! Brilliant math magic!',
    '🦉 Woohoo! You nailed that spell!',
    '🦉 Starlight genius! Keep shining!',
    '🦉 Awesome skip-counting hero!',
    '🦉 Super sharp! One step closer to fireworks!',
  ];

  parts.createModals = function createModals(ctx) {
    const els = ctx.els;
    const MathEngine = window.StarlightMath;
    const Audio = window.StarlightAudio;
    const Assets = window.StarlightAssets;

    let activeMath = null;
    let activeSpellTab = 'quick';
    let activeSessionsTab = 'muldiv';
    let practiceState = null;
    let resetConfirmTimer = null;
    let resetConfirmArmed = false;
    let activeAdultChallenge = null;
    let pendingParentAction = null;
    let isForgotPinResetMode = false;
    let settingsParentUnlocked = false;
    let storyClaimLock = false;
    let storyClaimTimer = null;
    let pendingDevAction = null;
    let practiceFwRaf = 0;
    let practiceFwTimers = [];
    let pendingSessionSwitch = null;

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
      const baseText = hint.scaffoldFooter || 'Count the picture trick above to figure it out yourself!';
      footerEl.textContent = baseText;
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

    /* ---------- Bullet-Time Combat / Chest Math & Spelling Bar ---------- */
    let spellingPopTimer = null;

    function isMathActive() {
      return !!activeMath;
    }

    function isSpellingProblem(problem) {
      return !!(problem && problem.subject === 'spelling');
    }

    function isSpellingChallengeActive() {
      return !!(activeMath && isSpellingProblem(activeMath.problem));
    }

    function speakActiveSpelling() {
      if (!isSpellingChallengeActive()) return false;
      if (Audio && Audio.unlock) Audio.unlock();
      const canSpeak =
        window.StarlightVoice &&
        ((window.StarlightVoice.isSpellingSupported && window.StarlightVoice.isSpellingSupported()) ||
          window.StarlightVoice.isSupported());
      if (!canSpeak) {
        ctx.showToast('🗣️ Voice read-aloud is unavailable in this browser.');
        return false;
      }
      const res = window.StarlightVoice.speakSpelling
        ? window.StarlightVoice.speakSpelling(activeMath.problem)
        : window.StarlightVoice.speakProblem(activeMath.problem, { force: true, lang: 'en-GB' });
      if (res && res.reason === 'muted') {
        ctx.showToast('🔇 Unmute sound to hear the spelling word!');
      }
      return !!(res && res.spoken);
    }

    function showSpellingPop(word) {
      const clean = String(word || '').toUpperCase().trim();
      if (!clean) return;
      if (els.spellingPopBanner) {
        els.spellingPopBanner.textContent = `✨ ${clean}! ✨`;
        els.spellingPopBanner.classList.remove('hidden');
        els.spellingPopBanner.style.animation = 'none';
        void els.spellingPopBanner.offsetWidth;
        els.spellingPopBanner.style.animation = '';
        if (spellingPopTimer) clearTimeout(spellingPopTimer);
        spellingPopTimer = setTimeout(() => {
          if (els.spellingPopBanner) els.spellingPopBanner.classList.add('hidden');
        }, 980);
      }
      const gs = ctx.getGameState && ctx.getGameState();
      if (gs && gs.hero && window.StarlightEntities && window.StarlightEntities.spawnSparkles) {
        window.StarlightEntities.spawnSparkles(gs, gs.hero.x, gs.hero.y - 0.04, '#ffe85c', 18, 0.11);
      }
    }

    function renderSpellingPictureBadge(el, visual) {
      if (!el) return;
      el.textContent = '';
      if (!visual) {
        el.classList.add('hidden');
        return;
      }
      el.classList.remove('hidden');
      const fallbackEmoji = visual.fallbackEmoji || visual.value || '✨';
      if (visual.type === 'sprite' && visual.key) {
        const assets = window.StarlightAssets;
        const loadedImg = assets && assets.get ? assets.get(visual.key) : null;
        if (loadedImg && loadedImg.src && (loadedImg.naturalWidth == null || loadedImg.naturalWidth > 0)) {
          const img = document.createElement('img');
          img.className = 'spelling-picture-img';
          img.src = loadedImg.src;
          img.alt = '';
          img.onerror = () => {
            el.textContent = '';
            const span = document.createElement('span');
            span.className = 'spelling-picture-emoji';
            span.textContent = fallbackEmoji;
            el.appendChild(span);
          };
          el.appendChild(img);
          return;
        }
      }
      const span = document.createElement('span');
      span.className = 'spelling-picture-emoji';
      span.textContent = visual.type === 'sprite' ? fallbackEmoji : (visual.value || fallbackEmoji);
      el.appendChild(span);
    }

    function renderStyledMathPrompt(el, problem) {
      if (!el) return;
      el.textContent = '';
      if (!problem) return;
      if (isSpellingProblem(problem)) {
        if (problem.mode === 'missing' && problem.promptDisplay) {
          problem.promptDisplay.split(' ').forEach((tok) => {
            const span = document.createElement('span');
            span.className = tok === '_' ? 'spell-blank' : 'spell-letter';
            span.textContent = tok;
            el.appendChild(span);
          });
          return;
        }
        el.textContent = String(problem.promptDisplay || problem.prompt || 'Spell this word!');
        return;
      }
      if (problem.a != null && problem.b != null && problem.op) {
        const opCls =
          problem.op === '+'
            ? 'math-op-add'
            : problem.op === '−' || problem.op === '-'
            ? 'math-op-sub'
            : problem.op === '÷' || problem.op === '/'
            ? 'math-op-div'
            : 'math-op-mul';
        el.appendChild(document.createTextNode(`${problem.a} `));
        const opSpan = document.createElement('span');
        opSpan.className = `math-op ${opCls}`;
        opSpan.textContent = problem.op;
        el.appendChild(opSpan);
        el.appendChild(document.createTextNode(` ${problem.b} = ?`));
        return;
      }
      el.textContent = String(problem.prompt || '');
    }

    function openMathChallenge(opts) {
      const problem = opts.problem || MathEngine.generateProblem(opts.forcedRuleId);
      const isSpelling = isSpellingProblem(problem);
      const isFullWordSpelling = isSpelling && problem.mode === 'choose';
      const ps = opts.pausedState || null;
      const restoredWrong = Math.max(0, Number(ps && ps.wrongAttempts) || 0);
      const restoredTotalWrong = Math.max(restoredWrong, Number(ps && ps.totalWrongAttempts) || 0);
      const restoredElapsed = Math.max(0, Number(ps && ps.elapsedSeconds) || 0);
      const restoredWrongIndices = Array.isArray(ps && ps.wrongIndices) ? ps.wrongIndices.slice() : [];
      activeMath = {
        context: opts.context || 'skill',
        skillType: opts.skillType || 'strike',
        problem,
        critTimer: restoredTotalWrong > 0 ? 0 : Math.max(0, SPEED_CRIT_SECONDS - restoredElapsed),
        usedHint: !!(ps && ps.usedHint),
        hintRevealed: !!(ps && ps.hintRevealed),
        spellingHintCrossedOut: !!(ps && ps.spellingHintCrossedOut),
        wrongAttempts: restoredWrong,
        totalWrongAttempts: restoredTotalWrong,
        wrongIndices: restoredWrongIndices,
        usedFiftyFifty: !!(ps && ps.usedFiftyFifty),
        displayedCoinBonus: null,
        guessCooldown: 0,
        onSuccess: opts.onSuccess,
        onWrong: opts.onWrong,
        onSwapQuestion: opts.onSwapQuestion,
        onCancel: opts.onCancel,
      };

      const badgeMap = {
        encounter: { text: opts.badgeText || (isSpelling ? '🔤 SPELL TO STRIKE!' : '⚔️ HOW MANY HITS?'), cls: 'badge-bash' },
        heal: { text: '💚 HEART HEAL', cls: 'badge-heal' },
        chest: { text: isSpelling ? '🧰 WORD LOCK' : '🧰 CHEST LOCK', cls: 'badge-chest' },
        boss: { text: opts.badgeText || (isSpelling ? '👑 BOSS SPELL!' : '👑 BOSS HITS!'), cls: 'badge-boss' },
      };
      const b = badgeMap[opts.badgeKey || opts.skillType] || badgeMap.encounter;
      els.mathSkillBadge.textContent = b.text;
      els.mathSkillBadge.className = `math-skill-badge ${b.cls}`;
      els.mathBar.classList.toggle('is-spelling', isSpelling);
      els.mathBar.classList.toggle('is-spelling-word', isFullWordSpelling);
      if (els.mathBar.setAttribute) {
        els.mathBar.setAttribute('aria-label', isSpelling ? 'Spelling Skill Challenge' : 'Math Skill Challenge');
      }
      if (els.hintCard && els.hintCard.setAttribute) {
        els.hintCard.setAttribute('aria-label', isSpelling ? 'Spelling Hint' : 'Visual Math Hint');
      }
      els.mathOverlayStack.classList.toggle('is-spelling', isSpelling);
      els.mathOverlayStack.classList.toggle('is-spelling-word', isFullWordSpelling);
      renderSpellingPictureBadge(els.spellingPictureBadge, isSpelling ? problem.visual : null);
      renderStyledMathPrompt(els.mathPromptText, problem);

      if (isSpelling) {
        if (problem.abstract && problem.clue) {
          els.mathSubHintLine.textContent = `💡 Clue: ${problem.clue}`;
        } else if (opts.subHintText) {
          els.mathSubHintLine.textContent = opts.subHintText;
        } else {
          els.mathSubHintLine.textContent =
            problem.mode === 'missing'
              ? '🔤 Listen & pick the missing letter(s) to charge your attack!'
              : '🔤 Listen & tap the right British English spelling!';
        }
        els.mathSubHintLine.classList.remove('hidden');
      } else {
        const surprisePrefix = problem.isMixSurprise
          ? `✨ Surprise ${problem.op === '+' ? 'Addition (+)' : 'Subtraction (−)'} Spell! `
          : '';
        if (problem.storyPrompt) {
          els.mathSubHintLine.textContent = problem.storyPrompt;
          els.mathSubHintLine.classList.add('is-story-riddle');
          els.mathSubHintLine.classList.remove('hidden');
        } else if (opts.subHintText) {
          els.mathSubHintLine.classList.remove('is-story-riddle');
          const alreadySurprise = opts.subHintText.includes('Surprise ');
          els.mathSubHintLine.textContent = problem.isWeakReview
            ? `🌟 Practice Boost! ${opts.subHintText}`
            : alreadySurprise
            ? opts.subHintText
            : `${surprisePrefix}${opts.subHintText}`;
          els.mathSubHintLine.classList.remove('hidden');
        } else if (problem.isMixSurprise) {
          els.mathSubHintLine.classList.remove('is-story-riddle');
          els.mathSubHintLine.textContent = `${surprisePrefix}Watch the sign!`;
          els.mathSubHintLine.classList.remove('hidden');
        } else if (problem.isWeakReview) {
          els.mathSubHintLine.classList.remove('is-story-riddle');
          els.mathSubHintLine.textContent = '🌟 Practice Boost! You saw this fact earlier — you’ve got this!';
          els.mathSubHintLine.classList.remove('hidden');
        } else {
          els.mathSubHintLine.classList.remove('is-story-riddle');
          els.mathSubHintLine.classList.add('hidden');
        }
      }
      els.mathFeedbackLine.classList.add('hidden');
      els.hintOwlBanner.classList.add('hidden');
      els.hintCard.classList.add('hidden');
      els.mathBar.classList.remove('hidden');

      const buttons = els.mathAnswersRow.querySelectorAll('.answer-btn');
      buttons.forEach((btn, i) => {
        const wasWrong = restoredWrongIndices.includes(i);
        btn.classList.toggle('wrong-picked', wasWrong);
        btn.classList.remove('think-pause');
        const hasChoice = i < problem.choices.length;
        btn.classList.toggle('hidden', !hasChoice);
        btn.disabled = !hasChoice || wasWrong;
        const valEl = btn.querySelector('.ans-val');
        if (valEl && hasChoice) valEl.textContent = problem.choices[i];
      });

      updateSpeedCritBar();
      updateFiftyFiftyButton();
      if (els.voiceSpeakBtn) {
        if (isSpelling) {
          els.voiceSpeakBtn.classList.remove('hidden');
          els.voiceSpeakBtn.classList.add('is-spelling', 'voice-on');
          els.voiceSpeakBtn.textContent = '🔊 Say Again';
          els.voiceSpeakBtn.title = 'Say word again (V)';
          els.voiceSpeakBtn.setAttribute('aria-label', 'Say word again');
        } else {
          els.voiceSpeakBtn.classList.remove('is-spelling');
          els.voiceSpeakBtn.textContent = '🗣️';
          els.voiceSpeakBtn.title = 'Read question aloud (V)';
          els.voiceSpeakBtn.setAttribute('aria-label', 'Read question aloud');
          if (window.StarlightVoice) {
            els.voiceSpeakBtn.classList.toggle('hidden', !window.StarlightVoice.isSupported());
            els.voiceSpeakBtn.classList.toggle('voice-on', window.StarlightVoice.isEnabled());
          }
        }
      }
      els.hudLayer.classList.add('math-active');
      els.mathOverlayStack.classList.remove('hidden');
      Audio.skillOpen();
      if (isSpelling && window.StarlightVoice) {
        if (window.StarlightVoice.speakSpelling) {
          window.StarlightVoice.speakSpelling(problem);
        } else {
          window.StarlightVoice.speakProblem(problem, { force: true, lang: 'en-GB' });
        }
      } else if (window.StarlightVoice && window.StarlightVoice.isEnabled()) {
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
        const bIdx = Number(pick.dataset.idx);
        if (Number.isInteger(bIdx) && Array.isArray(activeMath.wrongIndices) && !activeMath.wrongIndices.includes(bIdx)) {
          activeMath.wrongIndices.push(bIdx);
        }
      }
      els.mathFeedbackLine.textContent = toHide > 1
        ? '🪄 50/50 Star Wand hid two wrong choices!'
        : '🪄 50/50 Star Wand hid one wrong choice!';
      els.mathFeedbackLine.classList.remove('hidden');
      Audio.hintChime();
      updateFiftyFiftyButton();
    }

    let blendWordTimers = [];
    function clearBlendWordTimers() {
      while (blendWordTimers.length > 0) {
        clearTimeout(blendWordTimers.pop());
      }
    }

    function closeMathChallenge(cancelled = false, opts = null) {
      clearBlendWordTimers();
      if (!activeMath) {
        hideStandaloneHint();
        return null;
      }
      const pauseState = {
        usedHint: !!activeMath.usedHint,
        hintRevealed: !!activeMath.hintRevealed,
        spellingHintCrossedOut: !!activeMath.spellingHintCrossedOut,
        wrongAttempts: activeMath.wrongAttempts || 0,
        totalWrongAttempts: Math.max(activeMath.wrongAttempts || 0, activeMath.totalWrongAttempts || 0),
        elapsedSeconds: Math.max(0, SPEED_CRIT_SECONDS - activeMath.critTimer),
        usedFiftyFifty: !!activeMath.usedFiftyFifty,
        wrongIndices: Array.isArray(activeMath.wrongIndices) ? activeMath.wrongIndices.slice() : [],
      };
      const cb = activeMath.onCancel;
      activeMath = null;
      els.hudLayer.classList.remove('math-active', 'encounter-heal-ready');
      els.mathBar.classList.remove('is-spelling', 'is-spelling-word');
      els.mathOverlayStack.classList.remove('is-spelling', 'is-spelling-word');
      els.mathBar.classList.add('hidden');
      if (els.mathHealBtn) els.mathHealBtn.classList.add('hidden');
      els.hintCard.classList.add('hidden');
      els.mathOverlayStack.classList.add('hidden');
      if (typeof document !== 'undefined' && document.activeElement && els.mathBar && els.mathBar.contains(document.activeElement) && document.activeElement.blur) {
        try { document.activeElement.blur(); } catch (_) {}
      }
      if (window.StarlightVoice) window.StarlightVoice.stop();
      if (opts && opts.silent) return pauseState;
      if (cancelled && cb) cb(pauseState);
      return pauseState;
    }

    function showMathHint(revealAnswer = false, opts = {}) {
      if (!activeMath) return;
      const problem = activeMath.problem;
      activeMath.usedHint = true;
      if (isSpellingProblem(problem)) {
        const h = problem.hint || { title: `🔤 Spelling Clue · Level ${problem.level || 1}`, subtitle: problem.clue || '', footer: '' };
        els.hintOwlBanner.classList.add('hidden');
        els.hintRuleTitle.textContent = h.title;
        els.hintRuleSubtitle.textContent = h.subtitle || problem.clue || '';
        els.hintVisual.innerHTML = '';
        const Spelling = window.StarlightSpelling;
        const chunks = Spelling && Spelling.getPhonicsChunks ? Spelling.getPhonicsChunks(problem) : [];
        if (chunks.length >= 2) {
          const phonicsRow = document.createElement('div');
          phonicsRow.className = 'phonics-chunks-row';
          const isMissingMode = problem.mode === 'missing' && Number.isInteger(problem.maskStart);
          const maskStart = isMissingMode ? problem.maskStart : -1;
          const maskEnd = isMissingMode ? maskStart + (problem.maskLen || 1) : -1;
          let charCursor = 0;
          const chunkBtns = [];
          chunks.forEach((chunk, idx) => {
            const cStart = charCursor;
            const cEnd = charCursor + chunk.length;
            charCursor = cEnd;
            let displayLabel = chunk;
            if (isMissingMode && cEnd > maskStart && cStart < maskEnd) {
              displayLabel = chunk
                .split('')
                .map((ch, ci) => (cStart + ci >= maskStart && cStart + ci < maskEnd ? '_' : ch))
                .join('');
            }
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = `phonics-chunk-btn pc-tone-${idx % 4}`;
            btn.textContent = displayLabel;
            btn.title = 'Tap to hear this sound chunk!';
            btn.addEventListener('click', () => {
              btn.classList.add('active');
              setTimeout(() => btn.classList.remove('active'), 360);
              if (window.StarlightVoice && window.StarlightVoice.speakPhonicsChunk) {
                window.StarlightVoice.speakPhonicsChunk(chunk);
              }
              if (Audio && Audio.hintChime) Audio.hintChime();
            });
            phonicsRow.appendChild(btn);
            chunkBtns.push({ btn, chunk });
          });

          const blendBtn = document.createElement('button');
          blendBtn.type = 'button';
          blendBtn.className = 'phonics-blend-btn';
          blendBtn.textContent = '🔊 Blend Word';
          blendBtn.addEventListener('click', () => {
            clearBlendWordTimers();
            chunkBtns.forEach((item, idx) => {
              blendWordTimers.push(setTimeout(() => {
                item.btn.classList.add('active');
                blendWordTimers.push(setTimeout(() => item.btn.classList.remove('active'), 280));
              }, idx * 290));
            });
            blendWordTimers.push(setTimeout(() => {
              if (window.StarlightVoice && window.StarlightVoice.speakSpelling) {
                window.StarlightVoice.speakSpelling(problem);
              }
            }, chunkBtns.length * 290 + 80));
          });
          phonicsRow.appendChild(blendBtn);
          els.hintVisual.appendChild(phonicsRow);
        } else {
          const cluePill = document.createElement('div');
          cluePill.className = 'hv-jump-pill';
          cluePill.textContent = `🔊 Tap "Say Again" (or press V) to hear the word!`;
          els.hintVisual.appendChild(cluePill);
        }
        els.hintFooterText.textContent = h.footer || 'Tap each sound block, then Blend Word to hear them together!';
        els.hintCard.classList.remove('hidden');

        // Only when the child actively taps HINT (never on wrong-answer auto-open),
        // gently cross out at most 1 wrong choice once per question (>= 2 choices always remain).
        if (opts && opts.userTapped && !activeMath.spellingHintCrossedOut) {
          const buttons = Array.from(els.mathAnswersRow.querySelectorAll('.answer-btn'));
          const disabledIndices = [];
          buttons.forEach((btn, i) => {
            if (btn.disabled) disabledIndices.push(i);
          });
          const Spelling = window.StarlightSpelling;
          const elimIdx = Spelling && Spelling.pickHintEliminationIndex
            ? Spelling.pickHintEliminationIndex(problem.choices, problem.answer, disabledIndices)
            : -1;
          if (elimIdx >= 0 && buttons[elimIdx]) {
            activeMath.spellingHintCrossedOut = true;
            buttons[elimIdx].classList.add('wrong-picked');
            buttons[elimIdx].disabled = true;
            if (Array.isArray(activeMath.wrongIndices) && !activeMath.wrongIndices.includes(elimIdx)) {
              activeMath.wrongIndices.push(elimIdx);
            }
            els.mathFeedbackLine.textContent = '💡 Clue shown — and 1 wrong choice gently crossed out!';
            els.mathFeedbackLine.classList.remove('hidden');
          }
        }
        if (opts && opts.userTapped && window.StarlightVoice && window.StarlightVoice.speakSpellingClue) {
          window.StarlightVoice.speakSpellingClue(problem);
        }
        updateSpeedCritBar();
        Audio.hintChime();
        return;
      }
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
        if (els.hintCard.classList.contains('hidden')) {
          showMathHint(false, { userTapped: true });
        } else if (isSpellingProblem(activeMath.problem) && !activeMath.spellingHintCrossedOut) {
          showMathHint(false, { userTapped: true });
        } else {
          els.hintCard.classList.add('hidden');
        }
        return;
      }
      // If no combat bar is open, H key toggles Owl Sage's hint for the active Mission Clue!
      const gs = ctx.getGameState();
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
        const effectiveWrong = Math.max(activeMath.wrongAttempts || 0, activeMath.totalWrongAttempts || 0);
        const isNonCoinContext = activeMath.skillType === 'heal' || activeMath.context === 'heal' || activeMath.skillType === 'chest' || activeMath.context === 'chest';
        const elapsedSeconds = Math.max(0, SPEED_CRIT_SECONDS - activeMath.critTimer);
        const computedBonus = window.StarlightEntities && window.StarlightEntities.calculateAnswerCoinBonus
          ? window.StarlightEntities.calculateAnswerCoinBonus(elapsedSeconds, {
              usedHint: activeMath.usedHint,
              wrongAttempts: effectiveWrong,
            })
          : 0;
        // Always honour the exact bonus shown on the live fast-answer banner at tap time
        // so the banner, floating popup, breakdown, and credited coins never disagree.
        const coinBonus = (effectiveWrong > 0 || isNonCoinContext)
          ? 0
          : (typeof activeMath.displayedCoinBonus === 'number' && Number.isFinite(activeMath.displayedCoinBonus)
            ? Math.max(computedBonus, activeMath.displayedCoinBonus)
            : computedBonus);
        const speedCrit = (isNonCoinContext ? computedBonus >= 3 : coinBonus >= 3) && !activeMath.usedHint && effectiveWrong === 0;
        const answerMeta = {
          speedCrit,
          coinBonus,
          elapsedSeconds,
          usedHint: !!activeMath.usedHint,
          hintRevealed: !!activeMath.hintRevealed,
          wrongAttempts: effectiveWrong,
          fast: elapsedSeconds <= 16 && !activeMath.usedHint && effectiveWrong === 0,
        };
        if (Audio.answerCorrect) Audio.answerCorrect();
        else Audio.coin();
        const isSpelling = isSpellingProblem(problem);
        const gsAns = ctx.getGameState ? ctx.getGameState() : null;
        const inDevSandbox = !!(gsAns && gsAns.devSandboxBoss);
        if (isSpelling) {
          if (!inDevSandbox && window.StarlightSpelling && window.StarlightSpelling.recordSpellingResult) {
            window.StarlightSpelling.recordSpellingResult(
              problem.word,
              true,
              activeMath.usedHint || activeMath.wrongAttempts > 0
            );
          }
          showSpellingPop(problem.word);
          if (window.StarlightVoice && window.StarlightVoice.speakSpellingConfirm) {
            window.StarlightVoice.speakSpellingConfirm(problem);
          }
        } else if (!inDevSandbox) {
          MathEngine.recordResult(problem.ruleId, true, activeMath.usedHint || activeMath.wrongAttempts > 0, problem);
        }
        if (!inDevSandbox && window.StarlightDaily) {
          const dRes = window.StarlightDaily.recordMathSolve(1);
          if (dRes.justCompleted) {
            ctx.showToast('🎁 Daily Quest Complete! Tap 🎯 to claim your chosen reward!');
          } else if (dRes.graceUsed) {
            ctx.showToast(`🛡️ Grace Day kept your ${dRes.streak}-day streak alive!`);
          }
        }
        const cb = activeMath.onSuccess;
        const skillType = activeMath.skillType;
        activeMath = null;
        els.hudLayer.classList.remove('math-active');
        els.mathBar.classList.remove('is-spelling', 'is-spelling-word');
        els.mathOverlayStack.classList.remove('is-spelling', 'is-spelling-word');
        els.mathBar.classList.add('hidden');
        els.hintCard.classList.add('hidden');
        els.mathOverlayStack.classList.add('hidden');
        if (cb) cb(Object.assign({}, answerMeta, { skillType, problem }));
      } else {
        activeMath.wrongAttempts += 1;
        activeMath.totalWrongAttempts = (activeMath.totalWrongAttempts || 0) + 1;
        if (Array.isArray(activeMath.wrongIndices) && !activeMath.wrongIndices.includes(idx)) {
          activeMath.wrongIndices.push(idx);
        }
        activeMath.critTimer = 0; // Guessing wrong cancels Speed Crit so thinking beats mashing!
        activeMath.guessCooldown = 1.4; // Real think-pause before next try
        const isSpelling = isSpellingProblem(problem);
        const gsWrongCheck = ctx.getGameState ? ctx.getGameState() : null;
        const inDevSandboxWrong = !!(gsWrongCheck && gsWrongCheck.devSandboxBoss);
        if (isSpelling) {
          if (!inDevSandboxWrong && window.StarlightSpelling && window.StarlightSpelling.recordSpellingResult) {
            window.StarlightSpelling.recordSpellingResult(problem.word, false, activeMath.usedHint);
          }
        } else if (!inDevSandboxWrong) {
          MathEngine.recordResult(problem.ruleId, false, activeMath.usedHint, problem);
        }
        const wrongOutcome = activeMath.onWrong ? activeMath.onWrong({ wrongAttempts: activeMath.wrongAttempts, totalWrongAttempts: activeMath.totalWrongAttempts }) : null;
        if (wrongOutcome && wrongOutcome.knockedBack) {
          closeMathChallenge(false, { silent: true });
          return;
        }
        const gsWrong = ctx.getGameState();
        if (gsWrong && window.StarlightEntities && window.StarlightEntities.triggerHeroEmote) {
          window.StarlightEntities.triggerHeroEmote(gsWrong, '💧', 2.5);
        }
        Audio.wrongBonk();
        els.mathBar.classList.remove('shake');
        void els.mathBar.offsetWidth;
        els.mathBar.classList.add('shake');

        // Anti-mashing: on the 2nd wrong guess on the same question, swap to a fresh question so kids cannot click through!
        if (activeMath.wrongAttempts >= 2 && typeof activeMath.onSwapQuestion === 'function') {
          const nextProb = activeMath.onSwapQuestion(problem);
          if (nextProb && Array.isArray(nextProb.choices) && nextProb.choices.length > 0) {
            activeMath.problem = nextProb;
            activeMath.wrongAttempts = 0;
            activeMath.wrongIndices = [];
            activeMath.usedFiftyFifty = false;
            renderMathPromptElement(els.mathPrompt, nextProb);
            buttons.forEach((btn, i) => {
              const hasChoice = i < nextProb.choices.length;
              btn.classList.remove('wrong-picked');
              btn.classList.add('think-pause');
              btn.classList.toggle('hidden', !hasChoice);
              btn.disabled = !hasChoice;
              const valEl = btn.querySelector('.ans-val');
              if (valEl && hasChoice) valEl.textContent = nextProb.choices[i];
            });
            els.hintCard.classList.add('hidden');
            els.mathFeedbackLine.textContent = isSpelling
              ? '🦉 Monster dodged! Fresh word — listen carefully and take your time!'
              : '🦉 Monster dodged! Fresh spell — count carefully and try this one!';
            els.mathFeedbackLine.classList.remove('hidden');
            updateSpeedCritBar();
            updateFiftyFiftyButton();
            return;
          }
        }

        if (buttons[idx]) {
          buttons[idx].classList.add('wrong-picked');
          buttons[idx].disabled = true;
        }
        buttons.forEach((btn) => {
          if (!btn.disabled) btn.classList.add('think-pause');
        });
        els.mathFeedbackLine.textContent = isSpelling
          ? '🦉 Ouch! Monster bonked you! Listen again or read the clue above, then try again!'
          : '🦉 Ouch! Monster bonked you! Count the picture trick above — 1 fair retry before a new spell!';
        els.mathFeedbackLine.classList.remove('hidden');
        updateSpeedCritBar();
        // Gently open clue/visual trick (without spoiling the answer or auto-crossing out a spelling choice!)
        if (els.hintCard.classList.contains('hidden')) {
          showMathHint(false, { userTapped: false });
        }
      }
    }

    function updateSpeedCritBar() {
      if (!activeMath) return;
      const effectiveWrong = Math.max(activeMath.wrongAttempts || 0, activeMath.totalWrongAttempts || 0);
      const isHeal = activeMath.skillType === 'heal' || activeMath.context === 'heal';
      const isChest = activeMath.skillType === 'chest' || activeMath.context === 'chest';
      const pct = effectiveWrong > 0 ? 0 : Math.max(0, (activeMath.critTimer / SPEED_CRIT_SECONDS) * 100);
      els.speedCritFill.style.width = `${pct.toFixed(1)}%`;
      const elapsedSeconds = Math.max(0, SPEED_CRIT_SECONDS - activeMath.critTimer);
      const coinBonus = window.StarlightEntities && window.StarlightEntities.calculateAnswerCoinBonus
        ? window.StarlightEntities.calculateAnswerCoinBonus(elapsedSeconds, {
            usedHint: activeMath.usedHint,
            wrongAttempts: effectiveWrong,
          })
        : 0;
      const speedCrit = coinBonus >= 3 && !activeMath.usedHint && effectiveWrong === 0;
      if (isHeal) {
        activeMath.displayedCoinBonus = 0;
        if (effectiveWrong > 0) {
          els.speedCritLabel.textContent = '💚 HEART HEAL · +40% HP & SHIELD';
          els.speedCritFill.style.width = '0%';
        } else if (speedCrit) {
          els.speedCritLabel.textContent = '💚 FAST HEAL · +55% HP & 8s SHIELD';
        } else {
          els.speedCritLabel.textContent = '💚 HEART HEAL · +40% HP & SHIELD';
        }
        return;
      }
      if (isChest) {
        activeMath.displayedCoinBonus = 0;
        if (effectiveWrong > 0) {
          els.speedCritLabel.textContent = '🧰 TREASURE LOCK · NORMAL LOOT';
          els.speedCritFill.style.width = '0%';
        } else if (speedCrit) {
          els.speedCritLabel.textContent = '🧰 FAST CHEST · 1.4× TREASURE!';
        } else {
          els.speedCritLabel.textContent = '🧰 TREASURE LOCK · NO RUSH!';
        }
        return;
      }
      activeMath.displayedCoinBonus = effectiveWrong > 0 ? 0 : coinBonus;
      if (effectiveWrong > 0) {
        els.speedCritLabel.textContent = '🦉 TAKE YOUR TIME · NO BONUS COINS';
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

    /* ---------- 10-Session Multiplier / Add-Sub Selector Modal ---------- */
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
      const gs = ctx.getGameState();
      const midRunModeChange = !!(
        gs &&
        gs.mission &&
        gs.mission.phase !== 'victory' &&
        gs.mission.stageIndex >= 1 &&
        targetMode !== gs.mission.questMode
      );
      if (midRunModeChange && els.sessionsConfirmBar && els.sessionsConfirmText) {
        pendingSessionSwitch = { multiplier, biomeId: biomeId || null, questMode: targetMode };
        const totalSt = gs.mission.totalStages || 10;
        els.sessionsConfirmText.textContent = `⚠️ You're on Mission ${gs.mission.stageIndex + 1}/${totalSt} of ${formatQuestModeLabel(gs.mission.questMode)}. Switching to ${formatQuestModeLabel(targetMode)} starts a fresh quest!`;
        els.sessionsConfirmBar.classList.remove('hidden');
        Audio.hintChime();
        return;
      }
      hideSessionsConfirm();
      closeSessionsModal();
      const onSwitch = ctx.getCallbacks().onSwitchSession;
      if (onSwitch) onSwitch(multiplier, biomeId || null, targetMode);
    }

    let newlyUnlockedBiomeId = null;
    let worldClearRaf = 0;
    let worldClearStartMs = 0;
    let worldClearPendingVictory = null;
    let worldClearDelayTimer = 0;

    const WORLD_CLEAR_META = {
      windmill_meadow: { displayName: 'Windmill Meadow', cheer: 'What a superstar adventure!' },
      arctic_pairs: { displayName: 'Arctic Pairs', cheer: 'What a snowy superstar adventure!' },
      mushroom_forest: { displayName: 'Mushroom Forest', cheer: 'What a bouncy superstar adventure!' },
      crystal_cave: { displayName: 'Crystal Cave', cheer: 'What a sparkling superstar adventure!' },
      dragon_castle: { displayName: 'Dragon Castle', cheer: 'Royal Star Champion!' },
    };

    function getNextBiomeInOrder(biomeId) {
      if (!window.StarlightBiomes || !window.StarlightBiomes.getBiomeList) return null;
      const list = window.StarlightBiomes.getBiomeList().slice().sort((a, b) => (a.order || 0) - (b.order || 0));
      const idx = list.findIndex((b) => b.id === biomeId);
      return idx >= 0 && idx + 1 < list.length ? list[idx + 1] : null;
    }

    function highlightUnlockedBiome(biomeId) {
      newlyUnlockedBiomeId = biomeId || null;
      if (els.sessionsModal && !els.sessionsModal.classList.contains('hidden')) {
        renderSessionsGrid();
      }
    }

    function openSessionsModal() {
      ctx.closeAllOverlays();
      hideSessionsConfirm();
      const curMode = MathEngine.getQuestMode ? MathEngine.getQuestMode() : 'multiply';
      activeSessionsTab = curMode === 'add' ? 'add' : curMode === 'sub' ? 'sub' : 'muldiv';
      renderSessionsGrid();
      els.sessionsModal.classList.remove('hidden');
      Audio.hintChime();
    }

    function closeSessionsModal() {
      const wasOpen = !!(els.sessionsModal && !els.sessionsModal.classList.contains('hidden'));
      hideSessionsConfirm();
      els.sessionsModal.classList.add('hidden');
      if (wasOpen) newlyUnlockedBiomeId = null;
    }

    function renderSessionsGrid() {
      const prog = MathEngine.getSessionProgress();
      els.unlockAllToggle.checked = !!prog.unlockAll;
      els.settingsUnlockAllToggle.checked = !!prog.unlockAll;

      // Render World Biomes selector bar
      const curMasteryStars = MathEngine.getTotalMasteryStars
        ? MathEngine.getTotalMasteryStars()
        : (MathEngine.getTotalSessionStars ? MathEngine.getTotalSessionStars() : 0);
      if (els.sessionsMasteryStarsPill) {
        els.sessionsMasteryStarsPill.textContent = `★ ${curMasteryStars} Mastery Stars`;
      }
      if (els.biomeSelectorRow && window.StarlightBiomes) {
        const activeBiomeId = prog.activeBiome || 'windmill_meadow';
        els.biomeSelectorRow.innerHTML = '';
        window.StarlightBiomes.getBiomeList().forEach((b) => {
          const isCurrent = b.id === activeBiomeId;
          const unlockStatus = MathEngine.getBiomeUnlockStatus
            ? MathEngine.getBiomeUnlockStatus(b)
            : { unlocked: MathEngine.isBiomeUnlocked ? MathEngine.isBiomeUnlocked(b) : true, requiredLevel: b.unlockLevel || 1, currentLevel: 1, levelsNeeded: 0 };
          const unlocked = unlockStatus.unlocked;
          const reqLevel = unlockStatus.requiredLevel || b.unlockLevel || 1;
          const curLvl = unlockStatus.currentLevel || 1;
          const gearTip = window.StarlightShop && window.StarlightShop.getRecommendedGear ? window.StarlightShop.getRecommendedGear(b).label : '';
          const isNewlyUnlocked = !!(unlocked && newlyUnlockedBiomeId && b.id === newlyUnlockedBiomeId);
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = `biome-pill-btn${isCurrent ? ' active' : ''}${unlocked ? '' : ' locked'}${isNewlyUnlocked ? ' biome-newly-unlocked' : ''}`;
          btn.dataset.biomeId = b.id;
          btn.title = unlocked
            ? gearTip
            : `Locked — reach Hero Lv ${reqLevel} (you are Lv ${curLvl}) to unlock ${b.name}.`;
          btn.disabled = !unlocked;
          btn.innerHTML = `
            ${isNewlyUnlocked ? '<span class="biome-new-sparkle">✨ NEW!</span>' : ''}
            <span class="biome-pill-icon">${unlocked ? b.icon : '🔒'}</span>
            <span class="biome-pill-info">
              <span class="biome-pill-name">${b.name}</span>
              <span class="biome-pill-sub">Map ${b.order} · ×${b.recommendedMultiplier} Focus${reqLevel > 1 ? ` · Lv ${reqLevel}` : ''}</span>
            </span>
            <span class="biome-pill-tag">${isCurrent ? 'HERE' : unlocked ? 'GO ▶' : `Lv ${curLvl}/${reqLevel}`}</span>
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
          for (let s = 1; s <= 3; s++) starsHtml += `<span class="${s <= earned ? 'star-on' : 'star-off'}" aria-hidden="true">${s <= earned ? '★' : '☆'}</span>`;
          const card = document.createElement('div');
          card.className = `session-card${isActive ? ' active' : ''}${unlocked ? '' : ' locked'}`;
          card.innerHTML = `
            <button type="button" class="session-main-btn" data-addsub-mode="${modeKey}" data-addsub-level="${lv.level}" ${unlocked ? '' : 'disabled'}>
              <span style="font-size:24px" aria-hidden="true">${unlocked ? lv.icon : '🔒'}</span>
              <span class="session-card-mult">${sym} Lv ${lv.level}</span>
              <span class="session-card-name">${lv.title}</span>
              <span class="session-card-stars" aria-label="${earned} of 3 stars">${starsHtml}</span>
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
          starsHtml += `<span class="${s <= earned ? 'star-on' : 'star-off'}" aria-hidden="true">${s <= earned ? '★' : '☆'}</span>`;
        }

        const card = document.createElement('div');
        card.className = `session-card${isActive || isDivActive ? ' active' : ''}${unlocked ? '' : ' locked'}`;
        card.innerHTML = `
          <button type="button" class="session-main-btn" ${unlocked ? '' : 'disabled'}>
            <span style="font-size:24px" aria-hidden="true">${unlocked ? sess.icon : '🔒'}</span>
            <span class="session-card-mult">×${sess.multiplier}</span>
            <span class="session-card-name">${sess.title.replace(/^×\d+\s*/, '')}</span>
            <span class="session-card-stars" aria-label="${earned} of 3 stars">${starsHtml}</span>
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

    /* ---------- Chest Reward & Stage Summary Modals ---------- */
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
      ctx.holdEncountersAfterModal();
      if (goNext) ctx.goToQuest();
    }

    /* ---------- Mission Victory / Session Summary Modal ---------- */
    function renderVictorySummary(victoryRes, gameState) {
      const comp = victoryRes.completion;
      const stats = (gameState && gameState.sessionStats) || {};
      const cardBreakdown = (stats.newCards || stats.duplicateCards)
        ? `${stats.newCards || 0} new · ${stats.duplicateCards || 0} dupe${(stats.duplicateCards || 0) === 1 ? '' : 's'}`
        : 'Monster cards';
      const cardNamesTitle = stats.cardNames && stats.cardNames.length
        ? `Card drops: ${stats.cardNames.join(', ')}`
        : '';
      const tiles = [
        ['🪙', `+${stats.coinsEarned || 0}`, 'Coins earned this quest', ''],
        ['🃏', `+${stats.cardsCollected || 0}`, cardBreakdown, cardNamesTitle],
        ['★', `${comp.starsEarned}/3`, 'Map stars', ''],
        ['⭐', `+${stats.starCardsEarned || 0}`, 'Star Cards', ''],
        ['⚔️', `${stats.monstersDefeated || 0}`, 'Monsters', ''],
        ['✅', `${stats.correctAnswers || 0}`, 'Correct', ''],
        ['⚡', `${stats.fastAnswers || 0}`, 'Fast answers', ''],
        ['🦉', `${stats.hintsUsed || 0}`, 'Hints used', ''],
      ];
      if (els.victorySummaryGrid) {
        els.victorySummaryGrid.innerHTML = '';
        tiles.forEach(([icon, value, label, tooltip]) => {
          const tile = document.createElement('div');
          tile.className = 'victory-summary-tile';
          if (tooltip) tile.title = tooltip;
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
          ? ` · ⚡ +${stats.speedBonusCoins} fast bonus`
          : '';
        els.victoryRewards.textContent =
          `Wallet now: 🪙 ${gameState.hero.coins} coins · ⭐ ${gameState.hero.starCards} Star Cards in wallet${bonus}`;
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

    function stopWorldClearPreview() {
      if (worldClearRaf) {
        cancelAnimationFrame(worldClearRaf);
        worldClearRaf = 0;
      }
      if (worldClearDelayTimer) {
        clearTimeout(worldClearDelayTimer);
        worldClearDelayTimer = 0;
      }
    }

    function startWorldClearPreview() {
      stopWorldClearPreview();
      const cv = els.worldClearCanvas;
      if (!cv || !window.StarlightEntities || !window.StarlightEntities.drawWorldClearShowcase) return;
      const c2d = cv.getContext('2d');
      if (!c2d) return;
      worldClearStartMs = performance.now();
      const tick = (now) => {
        if (!els.worldClearModal || els.worldClearModal.classList.contains('hidden')) {
          worldClearRaf = 0;
          return;
        }
        const t = (now - worldClearStartMs) / 1000;
        window.StarlightEntities.drawWorldClearShowcase(c2d, cv.width, cv.height, t);
        worldClearRaf = requestAnimationFrame(tick);
      };
      worldClearRaf = requestAnimationFrame(tick);
    }

    function openWorldClearModal(biomeId, victoryRes, gameState, opts) {
      if (!els.worldClearModal) return false;
      const o = opts || {};
      const gs = gameState || ctx.getGameState();
      const bid = biomeId || (gs && gs.biomeId) || 'windmill_meadow';
      const meta = WORLD_CLEAR_META[bid] || {
        displayName: (gs && gs.biome && gs.biome.name) || 'Starlight Meadows',
        cheer: 'What a superstar adventure!',
      };
      const nextBiome = getNextBiomeInOrder(bid);
      const heroLvl = (gs && gs.hero && gs.hero.level) || (MathEngine.getHeroLevel ? MathEngine.getHeroLevel() : 1);
      const nextStatus = nextBiome && MathEngine.getBiomeUnlockStatus
        ? MathEngine.getBiomeUnlockStatus(nextBiome, heroLvl)
        : { unlocked: !!(nextBiome && (!MathEngine.isBiomeUnlocked || MathEngine.isBiomeUnlocked(nextBiome))), requiredLevel: (nextBiome && nextBiome.unlockLevel) || 1, currentLevel: heroLvl, levelsNeeded: 0 };
      const nextUnlocked =
        typeof o.forceNextUnlocked === 'boolean'
          ? o.forceNextUnlocked
          : nextStatus.unlocked;
      const reqLevel = nextStatus.requiredLevel || (nextBiome && nextBiome.unlockLevel) || 20;
      const levelsNeeded =
        typeof o.forceStarsNeeded === 'number'
          ? o.forceStarsNeeded
          : Math.max(1, nextStatus.levelsNeeded || (reqLevel - heroLvl));

      worldClearPendingVictory = victoryRes ? { res: victoryRes, state: gs } : null;

      if (els.worldClearTitle) els.worldClearTitle.textContent = `${meta.displayName} Cleared!`;
      if (els.worldClearCheer) els.worldClearCheer.textContent = meta.cheer;

      const questMode = (gs && gs.mission && gs.mission.questMode) || (victoryRes && victoryRes.completion && victoryRes.completion.questMode) || 'multiply';

      if (nextBiome && nextUnlocked) {
        newlyUnlockedBiomeId = nextBiome.id;
        if (els.worldClearStarNote) els.worldClearStarNote.classList.add('hidden');
        if (els.worldClearPrimaryBtn) {
          els.worldClearPrimaryBtn.classList.remove('hidden');
          els.worldClearPrimaryBtn.textContent = 'Next World! ▶';
          els.worldClearPrimaryBtn.dataset.action = 'next_world';
          els.worldClearPrimaryBtn.dataset.nextBiome = nextBiome.id;
          els.worldClearPrimaryBtn.dataset.nextMult = String(nextBiome.recommendedMultiplier || 2);
          els.worldClearPrimaryBtn.dataset.nextMode = questMode;
        }
        if (els.worldClearSecondaryBtn) {
          els.worldClearSecondaryBtn.textContent = 'Stay & Explore';
          els.worldClearSecondaryBtn.classList.remove('btn-green');
          els.worldClearSecondaryBtn.classList.add('btn-orange');
        }
      } else if (nextBiome && !nextUnlocked) {
        if (els.worldClearStarNote) {
          els.worldClearStarNote.textContent = `⭐ Hero Lv ${heroLvl} / ${reqLevel} — Level up ${levelsNeeded} more to evolve your Hero & open ${nextBiome.name}!`;
          els.worldClearStarNote.classList.remove('hidden');
        }
        if (els.worldClearPrimaryBtn) {
          els.worldClearPrimaryBtn.classList.add('hidden');
          els.worldClearPrimaryBtn.dataset.action = '';
        }
        if (els.worldClearSecondaryBtn) {
          els.worldClearSecondaryBtn.textContent = 'Keep Exploring';
          els.worldClearSecondaryBtn.classList.remove('btn-orange');
          els.worldClearSecondaryBtn.classList.add('btn-green');
        }
      } else {
        if (els.worldClearStarNote) els.worldClearStarNote.classList.add('hidden');
        if (els.worldClearPrimaryBtn) {
          els.worldClearPrimaryBtn.classList.remove('hidden');
          els.worldClearPrimaryBtn.textContent = 'World Map 🗺️';
          els.worldClearPrimaryBtn.dataset.action = 'world_map';
        }
        if (els.worldClearSecondaryBtn) {
          els.worldClearSecondaryBtn.textContent = 'Stay & Explore';
          els.worldClearSecondaryBtn.classList.remove('btn-green');
          els.worldClearSecondaryBtn.classList.add('btn-orange');
        }
      }

      els.worldClearModal.classList.remove('hidden');
      startWorldClearPreview();
      if (Audio && Audio.levelUp) Audio.levelUp();
      return true;
    }

    function closeWorldClearModal() {
      stopWorldClearPreview();
      if (els.worldClearModal) els.worldClearModal.classList.add('hidden');
    }

    function openVictoryModal(victoryRes, gameState, skipCardQueue, skipWorldClear) {
      closeMathChallenge(true);
      const gs = gameState || ctx.getGameState();
      if (!skipCardQueue && gs && Array.isArray(gs.pendingCardDrops) && gs.pendingCardDrops.length > 0) {
        ctx.setLastVictory({ res: victoryRes, state: gs });
        if (ctx.openNextCardDrop(gs)) return;
        ctx.setLastVictory(null);
      }

      const curBiome =
        (gs && gs.biome) ||
        (window.StarlightBiomes && window.StarlightBiomes.getBiome(gs && gs.biomeId)) ||
        { id: 'windmill_meadow', icon: '🌻', name: 'Windmill Meadow' };

      // Priority 2: First-time World-Clear Celebration Card after Stage 10 Final Boss & rewards settle
      const Storage = window.StarlightStorage;
      const isFirstWorldClear =
        !skipWorldClear &&
        !(gs && gs.devSandboxBoss) &&
        Storage &&
        Storage.isWorldCleared &&
        !Storage.isWorldCleared(curBiome.id);
      if (isFirstWorldClear) {
        Storage.markWorldCleared(curBiome.id);
        const delayMs = skipCardQueue ? 0 : 550;
        if (delayMs > 0) {
          stopWorldClearPreview();
          worldClearDelayTimer = setTimeout(() => {
            worldClearDelayTimer = 0;
            openWorldClearModal(curBiome.id, victoryRes, gs);
          }, delayMs);
        } else {
          openWorldClearModal(curBiome.id, victoryRes, gs);
        }
        return;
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
      ctx.setLastVictory({ res: victoryRes, state: gs });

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

      const nextWorldBiome = getNextBiomeInOrder(curBiome.id);
      const curHeroLvl = (gs && gs.hero && gs.hero.level) || (MathEngine.getHeroLevel ? MathEngine.getHeroLevel() : 1);
      const nextWorldStatus = nextWorldBiome && MathEngine.getBiomeUnlockStatus
        ? MathEngine.getBiomeUnlockStatus(nextWorldBiome, curHeroLvl)
        : null;
      const needLevelReplay = !!(nextWorldBiome && nextWorldStatus && !nextWorldStatus.unlocked);

      if (needLevelReplay) {
        els.victoryNextBtn.classList.add('hidden');
        els.victorySubtitle.textContent = `Awesome! Hero Lv ${curHeroLvl} / ${nextWorldStatus.requiredLevel} — replay ${curBiome.name} to grow bigger, evolve your Hero & unlock ${nextWorldBiome.icon} ${nextWorldBiome.name}!`;
        els.victoryReplayBtn.textContent = `🔁 REPLAY ${curBiome.name.toUpperCase()} & LEVEL UP!`;
      } else if (comp.multiplier < 10) {
        els.victoryNextBtn.classList.remove('hidden');
        els.victoryNextBtn.textContent = nextDest.isNewMap
          ? `NEXT MAP: ${nextDest.biomeIcon} ${nextDest.biomeName} (${nextModeLabel}) ▶`
          : `NEXT QUEST: ${nextModeLabel} in ${nextDest.biomeIcon} ${nextDest.biomeName} ▶`;
        els.victoryNextBtn.dataset.nextMult = String(nextDest.multiplier);
        els.victoryNextBtn.dataset.nextBiome = nextDest.biomeId || '';
        els.victoryNextBtn.dataset.nextMode = questMode;
        els.victoryReplayBtn.textContent = '🔁 Replay This Map';
      } else {
        els.victoryNextBtn.classList.add('hidden');
        els.victoryReplayBtn.textContent = '🔁 Replay This Map';
      }
      els.victoryReplayBtn.dataset.replayMult = String(comp.multiplier);
      els.victoryReplayBtn.dataset.replayBiome = curBiome.id;
      els.victoryReplayBtn.dataset.replayMode = questMode;
      els.victoryModal.classList.remove('hidden');
      if (needLevelReplay && window.StarlightUI && window.StarlightUI.showReplayLevelUpGuide) {
        setTimeout(() => {
          if (els.victoryModal && !els.victoryModal.classList.contains('hidden')) {
            window.StarlightUI.showReplayLevelUpGuide(els.victoryReplayBtn, {
              currentLevel: curHeroLvl,
              requiredLevel: nextWorldStatus.requiredLevel,
              currentBiomeName: curBiome.name,
              nextBiomeName: nextWorldBiome.name,
              nextBiomeIcon: nextWorldBiome.icon,
            });
          }
        }, 260);
      }
    }

    function closeVictoryModal() {
      els.victoryModal.classList.add('hidden');
    }

    function reopenVictoryIfNeeded(source) {
      const pending = ctx.getLastVictory();
      if (ctx.getReturnToVictoryAfter() !== source || !pending) return false;
      ctx.setReturnToVictoryAfter(null);
      // Keep lastVictory so Shop/Album can be visited again from the summary.
      openVictoryModal(pending.res, pending.state, true);
      return true;
    }

    /* ---------- Illustrated Quick Facts Spellbook & Practice ---------- */
    function openSpellbook(gameState) {
      ctx.closeAllOverlays();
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
      const ctx2d = canvas.getContext('2d');
      if (!ctx2d) return;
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
        ctx2d.clearRect(0, 0, w, h);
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
          ctx2d.save();
          ctx2d.globalAlpha = Math.max(0, p.life / p.maxLife);
          ctx2d.fillStyle = p.color;
          ctx2d.beginPath();
          ctx2d.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx2d.fill();
          ctx2d.restore();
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
      renderStyledMathPrompt(els.practicePromptText, prob);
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
      ctx.closeAllOverlays();
      if (els.startHowPanel) els.startHowPanel.classList.add('hidden');
      if (els.startNewPanel) els.startNewPanel.classList.add('hidden');
      settingsParentUnlocked = false;
      els.settingsModal.classList.remove('hidden');
      els.settingsSoundToggle.checked = !Audio.isMuted();
      if (els.settingsBgmToggle && Audio.isBgmMuted) {
        els.settingsBgmToggle.checked = !Audio.isBgmMuted();
      }
      if (els.settingsRiddlesToggle && MathEngine && MathEngine.isStoryRiddlesEnabled) {
        els.settingsRiddlesToggle.checked = MathEngine.isStoryRiddlesEnabled();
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
      if (els.settingsSubjectModeSelect && window.StarlightSpelling) {
        els.settingsSubjectModeSelect.value = window.StarlightSpelling.getSubjectMode();
      }
      if (els.settingsSpellingLevelSelect && window.StarlightSpelling) {
        const ov = window.StarlightSpelling.getLevelOverride();
        els.settingsSpellingLevelSelect.value = ov == null ? 'auto' : String(ov);
      }
      if (els.settingsMixAddSubToggle && MathEngine.getMixAddSub) {
        els.settingsMixAddSubToggle.checked = MathEngine.getMixAddSub();
      }
      els.settingsDebugToggle.checked = !!isDebugOn;
      els.settingsUnlockAllToggle.checked = !!MathEngine.getSessionProgress().unlockAll;
      const devOn = ctx.getDevModeEnabled();
      if (els.settingsDevModeToggle) els.settingsDevModeToggle.checked = devOn;
      if (els.settingsDevOpenWrap) els.settingsDevOpenWrap.classList.toggle('hidden', !devOn);
      if (els.saveCodeInput) els.saveCodeInput.value = '';
      setSaveStatus('');
      updatePwaStatusUi();
      disarmResetConfirm();
    }

    function closeSettings() {
      disarmResetConfirm();
      settingsParentUnlocked = false;
      els.settingsModal.classList.add('hidden');
    }

    function ensureSettingsParentAccess(actionLabel, onApproved, onCancel) {
      if (settingsParentUnlocked || !window.StarlightParent) {
        if (onApproved) onApproved();
        return;
      }
      requireParentGate(
        actionLabel,
        () => {
          settingsParentUnlocked = true;
          if (onApproved) onApproved();
        },
        onCancel
      );
    }

    /* ---------- Developer & Test Lab Modal (Parent-Gated) ---------- */
    function hideDevConfirm() {
      pendingDevAction = null;
      if (els.devConfirmBar) els.devConfirmBar.classList.add('hidden');
    }

    function requestDevProgressAction(warningText, runAction) {
      if (!els.devConfirmBar || !els.devConfirmText) {
        if (runAction) runAction();
        return;
      }
      pendingDevAction = { runAction };
      els.devConfirmText.textContent = `⚠️ ${warningText}`;
      els.devConfirmBar.classList.remove('hidden');
      Audio.hintChime();
    }

    const DEV_PASSWORD = '1234';

    function openDevModal(opts) {
      if (!(opts && opts.devApproved)) {
        requireDevGate('open Developer & Test Lab', () => openDevModal({ devApproved: true }));
        return;
      }
      ctx.closeAllOverlays();
      hideDevConfirm();
      renderDevModal();
      if (els.devModal) els.devModal.classList.remove('hidden');
      Audio.hintChime();
    }

    function closeDevModal() {
      hideDevConfirm();
      if (els.devModal) els.devModal.classList.add('hidden');
    }

    function renderDevModal() {
      const gs = ctx.getGameState();
      const Entities = window.StarlightEntities;
      if (els.devUnlockSkillsToggle && Entities && Entities.isDevUnlockAllSkills) {
        els.devUnlockSkillsToggle.checked = Entities.isDevUnlockAllSkills();
      }
      if (els.devExitBossBtn) {
        els.devExitBossBtn.classList.toggle('hidden', !(gs && gs.devSandboxBoss));
      }
      if (els.devStatusPill) {
        const coins = gs && gs.hero ? gs.hero.coins : 0;
        const unlockedSkills =
          Entities && Entities.ACTION_SKILLS
            ? Entities.ACTION_SKILLS.filter((sk) => Entities.isSkillUnlocked(sk.id, gs)).length
            : 0;
        const totalSkills = Entities && Entities.ACTION_SKILLS ? Entities.ACTION_SKILLS.length : 4;
        const modeNote = gs && gs.devSandboxBoss ? ' · 🧪 Test Boss Active' : '';
        els.devStatusPill.textContent = `🪙 ${coins} Gold · ⚡ Skills: ${unlockedSkills}/${totalSkills}${modeNote}`;
      }
      document.querySelectorAll('.dev-warp-btn').forEach((btn) => {
        const bId = btn.dataset.devBiome;
        const biome = window.StarlightBiomes && window.StarlightBiomes.getBiome ? window.StarlightBiomes.getBiome(bId) : null;
        const unlocked = !biome || !MathEngine.isBiomeUnlocked || MathEngine.isBiomeUnlocked(biome);
        if (!btn.dataset.baseLabel) btn.dataset.baseLabel = btn.textContent.trim();
        btn.classList.toggle('is-locked', !unlocked);
        btn.textContent = unlocked ? btn.dataset.baseLabel : `🔒 ${btn.dataset.baseLabel}`;
        btn.title = unlocked
          ? `Warp to ${btn.dataset.baseLabel}`
          : `Locked — reach Hero Lv ${biome.unlockLevel || 20} or turn on Unlock All first.`;
      });
    }

    /* ---------- Story Quests Modal ---------- */
    function openStoryModal() {
      ctx.closeAllOverlays();
      renderStoryModal();
      if (els.storyModal) els.storyModal.classList.remove('hidden');
      Audio.hintChime();
    }

    function closeStoryModal() {
      const wasOpen = !!(els.storyModal && !els.storyModal.classList.contains('hidden'));
      ctx.holdEncountersAfterModal();
      if (els.storyModal) els.storyModal.classList.add('hidden');
      if (wasOpen && ctx.notifyGuideEvent) ctx.notifyGuideEvent('quest_closed');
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
      const currentCard = els.storyQuestList.querySelector('.story-quest-card.current');
      if (currentCard && typeof currentCard.scrollIntoView === 'function') {
        try {
          currentCard.scrollIntoView({ block: 'nearest' });
        } catch (_) {}
      }
      if (els.claimStoryBtn) {
        if (st.allDone) {
          els.claimStoryBtn.disabled = true;
          delete els.claimStoryBtn.dataset.questId;
          els.claimStoryBtn.textContent = '🏆 Story Complete — You Are a Hero!';
        } else if (st.canClaim) {
          els.claimStoryBtn.dataset.questId = st.current.id;
          els.claimStoryBtn.disabled = !!storyClaimLock;
          els.claimStoryBtn.textContent = storyClaimLock
            ? '✓ Claimed!'
            : `🎁 Claim: +${st.current.coins}🪙${st.current.starCards ? ` +${st.current.starCards}⭐` : ''}`;
        } else {
          els.claimStoryBtn.disabled = true;
          delete els.claimStoryBtn.dataset.questId;
          els.claimStoryBtn.textContent = `${st.current.goalLabel}: ${st.current.progress}/${st.current.target}`;
        }
      }
    }

    /* ---------- Daily Quest & Gentle Streak Modal ---------- */
    function openDailyModal() {
      ctx.closeAllOverlays();
      renderDailyModal();
      if (els.dailyModal) els.dailyModal.classList.remove('hidden');
      Audio.hintChime();
    }

    function closeDailyModal() {
      const wasOpen = !!(els.dailyModal && !els.dailyModal.classList.contains('hidden'));
      ctx.holdEncountersAfterModal();
      if (els.dailyModal) els.dailyModal.classList.add('hidden');
      if (wasOpen && ctx.notifyGuideEvent) ctx.notifyGuideEvent('quest_closed');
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
            if (btn.disabled) return;
            btn.disabled = true;
            const gs = ctx.getGameState();
            const res = Daily.claimStar(m.at, gs);
            if (res.ok) {
              Audio.levelUp();
              ctx.showToast(`🌟 ${m.label} claimed: +${m.coins}🪙 coins!`);
              if (ctx.notifyGuideEvent) ctx.notifyGuideEvent('quest_claimed');
              renderDailyModal();
            } else if (res.error) {
              ctx.showToast(`⭐ ${res.error}`);
              renderDailyModal();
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
    function syncParentGateCopy() {
      const act = pendingParentAction;
      const isDevGate = !!(act && act.devOnly);
      const pinTitle = els.parentPinGate && els.parentPinGate.querySelector('.sessions-title');
      const pinSub = els.parentPinGate && els.parentPinGate.querySelector('.sessions-subtitle');
      const setupSub = els.parentSetupGate && els.parentSetupGate.querySelector('.sessions-subtitle');
      if (pinTitle) {
        pinTitle.textContent = isDevGate ? '🛠️ Developer Access' : '👨‍👩‍👧 Parent Corner';
      }
      if (pinSub) {
        pinSub.textContent = isDevGate
          ? `Enter the 4-digit Developer Password to ${act.label}.`
          : act
          ? `Enter your 4-digit Parent PIN to ${act.label}.`
          : 'Enter your private 4-digit Parent PIN to view accuracy, weak facts, study time, and table mastery.';
      }
      if (els.parentForgotPinBtn) {
        els.parentForgotPinBtn.classList.toggle('hidden', isDevGate);
      }
      if (els.parentSetupTitle) {
        els.parentSetupTitle.textContent = isForgotPinResetMode ? '🔐 Replace Forgotten Parent PIN' : '👨‍👩‍👧 Parent Setup';
      }
      if (els.parentResetWarning) {
        els.parentResetWarning.classList.toggle('hidden', !isForgotPinResetMode);
      }
      if (els.parentResetConfirmBox) {
        els.parentResetConfirmBox.classList.toggle('hidden', !isForgotPinResetMode);
      }
      if (setupSub) {
        setupSub.textContent = isForgotPinResetMode
          ? 'Solve the grown-up calculation, type RESET PIN, tick the confirmation box, and enter a brand-new 4-digit PIN.'
          : act
          ? `Solve this quick adult check to ${act.label}.`
          : 'Solve this quick adult check and choose your private 4-digit Parent PIN.';
      }
      if (els.parentSetupPinInput) {
        const hidePinField = !isForgotPinResetMode && !!act;
        els.parentSetupPinInput.classList.toggle('hidden', hidePinField);
      }
      if (els.parentSetupUnlockBtn) {
        els.parentSetupUnlockBtn.textContent = isForgotPinResetMode
          ? 'Replace Old PIN ▶'
          : act
          ? 'Verify ▶'
          : 'Set PIN & Open ▶';
      }
    }

    function requireParentGate(actionLabel, onApproved, onCancel) {
      if (!window.StarlightParent || !els.parentModal) {
        if (onApproved) onApproved();
        return;
      }
      pendingParentAction = { label: actionLabel, onApproved, onCancel, devOnly: false };
      openParentModal({ keepPending: true });
    }

    function requireDevGate(actionLabel, onApproved, onCancel) {
      if (!els.parentModal) {
        if (onApproved) onApproved();
        return;
      }
      pendingParentAction = { label: actionLabel, onApproved, onCancel, devOnly: true };
      openParentModal({ keepPending: true });
    }

    function showParentSetupGate(opts) {
      if (!window.StarlightParent) return;
      isForgotPinResetMode = !!(opts && opts.resetExisting);
      activeAdultChallenge = isForgotPinResetMode && window.StarlightParent.generatePinResetChallenge
        ? window.StarlightParent.generatePinResetChallenge()
        : window.StarlightParent.generateAdultChallenge();
      if (els.parentAdultPrompt) els.parentAdultPrompt.textContent = activeAdultChallenge.prompt;
      if (els.parentAdultAnswerInput) els.parentAdultAnswerInput.value = '';
      if (els.parentResetPhraseInput) els.parentResetPhraseInput.value = '';
      if (els.parentResetConfirmCheck) els.parentResetConfirmCheck.checked = false;
      if (els.parentSetupPinInput) els.parentSetupPinInput.value = '';
      if (els.parentSetupError) els.parentSetupError.textContent = '';
      syncParentGateCopy();
      if (els.parentPinGate) els.parentPinGate.classList.add('hidden');
      if (els.parentDashboard) els.parentDashboard.classList.add('hidden');
      if (els.parentSetupGate) els.parentSetupGate.classList.remove('hidden');
      if (els.parentAdultAnswerInput) els.parentAdultAnswerInput.focus();
    }

    function openParentModal(opts) {
      const keep = !!(opts && opts.keepPending);
      const savedPending = keep ? pendingParentAction : null;
      const keepSettingsOpen = !!(keep && els.settingsModal && !els.settingsModal.classList.contains('hidden'));
      if (!keepSettingsOpen) {
        ctx.closeAllOverlays();
      }
      pendingParentAction = savedPending;
      isForgotPinResetMode = false;
      if (!els.parentModal) return;
      if (els.parentDashboard) els.parentDashboard.classList.add('hidden');
      if (els.parentPinError) els.parentPinError.textContent = '';
      if (els.parentSetupError) els.parentSetupError.textContent = '';
      if (els.parentPinSaveStatus) els.parentPinSaveStatus.textContent = '';
      syncParentGateCopy();
      els.parentModal.classList.remove('hidden');

      const isDevGate = !!(pendingParentAction && pendingParentAction.devOnly);
      if (isDevGate || (window.StarlightParent && window.StarlightParent.hasCustomPin())) {
        if (els.parentSetupGate) els.parentSetupGate.classList.add('hidden');
        if (els.parentPinGate) els.parentPinGate.classList.remove('hidden');
        if (els.parentPinInput) {
          els.parentPinInput.value = '';
          els.parentPinInput.focus();
        }
      } else {
        showParentSetupGate({ resetExisting: false });
      }
    }

    function closeParentModal(opts) {
      const act = pendingParentAction;
      pendingParentAction = null;
      isForgotPinResetMode = false;
      syncParentGateCopy();
      if (els.parentModal) els.parentModal.classList.add('hidden');
      if (act && !(opts && opts.approved) && act.onCancel) act.onCancel();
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
          const formatWeakFact = (f) => {
            if (f.mode === 'divide') return `${f.a} ÷ ${f.b} = ${f.b ? Math.round(f.a / f.b) : 0}`;
            if (f.mode === 'add') return `${f.a} + ${f.b} = ${f.a + f.b}`;
            if (f.mode === 'sub') return `${f.a} − ${f.b} = ${f.a - f.b}`;
            return `${f.a} × ${f.b} = ${f.a * f.b}`;
          };
          els.parentWeakFactsList.innerHTML = rep.weakFacts
            .map(
              (f) =>
                `<span class="parent-weak-chip"><strong>${formatWeakFact(f)}</strong> · ${f.misses} miss${f.misses === 1 ? '' : 'es'} · Box ${f.box}/4</span>`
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

      if (els.parentSpellingRow && rep.spelling) {
        const sp = rep.spelling;
        const accStr = sp.attempts > 0 && sp.accuracyPct != null ? `${sp.accuracyPct}%` : '—';
        const modeLabel = sp.subjectMode === 'spelling' ? 'Spelling Only' : sp.subjectMode === 'math' ? 'Math Only' : 'Mix (Math + Spelling)';
        const trickyHtml = sp.trickyWords && sp.trickyWords.length > 0
          ? `<div class="parent-weak-list" style="margin-top:6px;">${sp.trickyWords.map((w) => `<span class="parent-weak-chip"><strong>${w.word}</strong> · ${w.misses} miss${w.misses === 1 ? '' : 'es'}</span>`).join('')}</div>`
          : '';
        els.parentSpellingRow.innerHTML = `
          <div class="parent-addsub-pill"><strong>🇬🇧 Spelling (${modeLabel}):</strong> ${sp.correct}/${sp.attempts} correct (Acc ${accStr}) · ${sp.wordsPracticed} word${sp.wordsPracticed === 1 ? '' : 's'} practised · ${sp.masteredCount} mastered</div>
          ${trickyHtml}
        `;
      }
    }

    /* ---------- Printable Achievement Certificate Modal ---------- */
    function openCertificateModal() {
      ctx.closeAllOverlays();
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

    /* ---------- Hero Profile & Local Kid Slots Modal ---------- */
    let activeProfileTab = 'heroes';

    function setProfileTab(tab) {
      activeProfileTab = tab === 'skills' ? 'skills' : 'heroes';
      const isSkills = activeProfileTab === 'skills';
      if (els.profileTabHeroesBtn) {
        els.profileTabHeroesBtn.classList.toggle('active', !isSkills);
        els.profileTabHeroesBtn.setAttribute('aria-selected', String(!isSkills));
      }
      if (els.profileTabSkillsBtn) {
        els.profileTabSkillsBtn.classList.toggle('active', isSkills);
        els.profileTabSkillsBtn.setAttribute('aria-selected', String(isSkills));
      }
      if (els.profileHeroesTab) els.profileHeroesTab.classList.toggle('hidden', isSkills);
      if (els.profileSkillsTab) els.profileSkillsTab.classList.toggle('hidden', !isSkills);
      if (isSkills) renderMySkillsPanel();
    }

    function renderMySkillsPanel() {
      if (!els.profileSkillsGrid || !window.StarlightEntities) return;
      const Ent = window.StarlightEntities;
      const gs = ctx.getGameState ? ctx.getGameState() : null;
      const h = gs && gs.hero ? gs.hero : null;
      const hc = Ent.getActiveHeroClass ? Ent.getActiveHeroClass() : { id: 'knight', name: 'Star Knight' };
      const classSk = Ent.getClassSkill ? Ent.getClassSkill(hc.id) : null;
      const healSk = Ent.HEAL_SKILL_INFO || {
        id: 'heal', key: '2', name: 'HEAL', fullName: 'Heart Heal', emoji: '💚',
        effectTag: '💚 +40% Hearts', kidTip: 'Answer 1 quick question to refill your hearts!',
      };
      const inMathOrCounter =
        (els.mathOverlay && !els.mathOverlay.classList.contains('hidden')) ||
        (gs && gs.counterTiming && !gs.counterTiming.resolved) ||
        (gs && gs.pendingCounterStart);

      const items = [];
      if (classSk) {
        items.push({
          kind: 'class',
          id: classSk.id,
          emoji: classSk.emoji,
          title: classSk.fullName,
          badge: `${hc.name} · Key Q`,
          effectTag: classSk.effectTag || '✨ Hero Power',
          kidTip: classSk.kidTip || classSk.desc,
          unlocked: true,
          cd: h && h.cooldowns ? (h.cooldowns.class_skill || 0) : 0,
          targetBtn: els.skillClassBtn,
          color: classSk.color || '#5ecbff',
        });
      }
      items.push({
        kind: 'heal',
        id: 'heal',
        emoji: healSk.emoji,
        title: healSk.fullName,
        badge: 'Key 2 · Anytime',
        effectTag: healSk.effectTag,
        kidTip: healSk.kidTip,
        unlocked: true,
        cd: h && h.cooldowns ? (h.cooldowns.heal || 0) : 0,
        targetBtn: els.skillHealBtn,
        color: healSk.color || '#4de880',
      });

      const actionBtnMap = {
        frost_dash: els.skillFrostBtn,
        star_whirlwind: els.skillSpinBtn,
        prism_beam: els.skillBeamBtn,
        dragon_meteor: els.skillMeteorBtn,
      };
      (Ent.ACTION_SKILLS || []).forEach((sk) => {
        const unlocked = Ent.isSkillUnlocked ? Ent.isSkillUnlocked(sk.id, gs) : false;
        items.push({
          kind: 'action',
          id: sk.id,
          emoji: sk.emoji,
          title: sk.fullName,
          badge: `Key ${sk.key} · ${sk.unlockBiomeName}`,
          effectTag: sk.effectTag || sk.name,
          kidTip: sk.kidTip || sk.desc,
          unlocked,
          unlockBiomeName: sk.unlockBiomeName,
          cd: h && h.cooldowns ? (h.cooldowns[sk.id] || 0) : 0,
          targetBtn: actionBtnMap[sk.id] || null,
          color: sk.color || '#6ce8ff',
        });
      });

      els.profileSkillsGrid.innerHTML = '';
      items.forEach((it) => {
        const card = document.createElement('div');
        card.className = `skill-guide-card${it.unlocked ? '' : ' locked'}`;
        card.style.setProperty('--sg-accent', it.color);
        const onCd = it.cd > 0.05;
        const btnHtml = it.unlocked
          ? `<button type="button" class="glossy-btn ${onCd || inMathOrCounter ? 'btn-blue' : 'btn-green'} btn-tiny skill-try-btn"${onCd || inMathOrCounter ? ' disabled' : ''}>${onCd ? `⏳ ${Math.ceil(it.cd)}s` : '✨ Try It!'}</button>`
          : `<span class="skill-locked-pill">🔒 Reach ${it.unlockBiomeName}</span>`;
        card.innerHTML = `
          <div class="skill-guide-head">
            <span class="skill-guide-emoji">${it.emoji}</span>
            <div class="skill-guide-titles">
              <strong class="skill-guide-name">${it.title}</strong>
              <span class="skill-guide-sub">${it.badge}</span>
            </div>
            <span class="skill-effect-pill">${it.effectTag}</span>
          </div>
          <p class="skill-guide-tip">${it.kidTip}</p>
          <div class="skill-guide-foot">${btnHtml}</div>
        `;
        const tryBtn = card.querySelector('.skill-try-btn');
        if (tryBtn && it.unlocked && !onCd && !inMathOrCounter && it.targetBtn) {
          tryBtn.addEventListener('click', () => {
            closeProfileModal();
            setTimeout(() => {
              if (it.targetBtn && !it.targetBtn.disabled) it.targetBtn.click();
            }, 60);
          });
        }
        els.profileSkillsGrid.appendChild(card);
      });
    }

    let finisherPreviewRaf = 0;
    let finisherPreviewHeroId = 'knight';
    let finisherPreviewStartTs = 0;

    function stopFinisherPreviewLoop() {
      if (finisherPreviewRaf) {
        cancelAnimationFrame(finisherPreviewRaf);
        finisherPreviewRaf = 0;
      }
    }

    function playFinisherPreviewAnimation() {
      stopFinisherPreviewLoop();
      if (!els.finisherPreviewCanvas) return;
      const pctx = els.finisherPreviewCanvas.getContext('2d');
      finisherPreviewStartTs = performance.now();
      const Ent = window.StarlightEntities;
      if (Audio && Audio.heroStrike) Audio.heroStrike(finisherPreviewHeroId);
      else if (Audio && Audio.critFanfare) Audio.critFanfare();
      const tick = (now) => {
        if (!els.finisherPreviewModal || els.finisherPreviewModal.classList.contains('hidden')) {
          finisherPreviewRaf = 0;
          return;
        }
        const elapsed = (now - finisherPreviewStartTs) / 1000;
        if (pctx && Ent && Ent.drawFinisherPreview) {
          Ent.drawFinisherPreview(
            pctx,
            els.finisherPreviewCanvas.width,
            els.finisherPreviewCanvas.height,
            elapsed,
            finisherPreviewHeroId
          );
        }
        if (elapsed < 1.85) {
          finisherPreviewRaf = requestAnimationFrame(tick);
        } else {
          finisherPreviewRaf = 0;
        }
      };
      finisherPreviewRaf = requestAnimationFrame(tick);
    }

    function openFinisherPreviewModal(heroClassId) {
      const Ent = window.StarlightEntities;
      const active = Ent && Ent.getActiveHeroClass ? Ent.getActiveHeroClass() : null;
      finisherPreviewHeroId = heroClassId || (active && active.id) || 'knight';
      const cls = Ent && Ent.getHeroClass ? Ent.getHeroClass(finisherPreviewHeroId) : active;
      if (els.finisherPreviewTitle) {
        els.finisherPreviewTitle.textContent = `✨ ${(cls && cls.name) || 'Hero'} Finisher Preview!`;
      }
      if (els.finisherPreviewModal) {
        els.finisherPreviewModal.classList.remove('hidden');
      }
      playFinisherPreviewAnimation();
    }

    function closeFinisherPreviewModal() {
      stopFinisherPreviewLoop();
      if (els.finisherPreviewModal) els.finisherPreviewModal.classList.add('hidden');
    }

    function openProfileModal(initialTab) {
      ctx.closeAllOverlays();
      renderProfileModal();
      setProfileTab(initialTab === 'skills' ? 'skills' : 'heroes');
      if (els.profileModal) els.profileModal.classList.remove('hidden');
      Audio.hintChime();
    }

    function closeProfileModal(opts) {
      const wasOpen = !!(els.profileModal && !els.profileModal.classList.contains('hidden'));
      if (els.profileModal) els.profileModal.classList.add('hidden');
      if (wasOpen && !(opts && opts.silent) && ctx.notifyGuideEvent) {
        ctx.notifyGuideEvent('profile_closed');
      }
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
      if (els.profileTitleBadge) {
        const Shop = window.StarlightShop;
        const eqTitle = Shop && Shop.getEquippedTitleInfo ? Shop.getEquippedTitleInfo() : null;
        if (eqTitle) {
          els.profileTitleBadge.textContent = `${eqTitle.icon} ${eqTitle.name}`;
          els.profileTitleBadge.classList.remove('hidden');
        } else {
          els.profileTitleBadge.textContent = '';
          els.profileTitleBadge.classList.add('hidden');
        }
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
            ctx.openAlbumModal();
          });
        }
      }
      ctx.renderProfilePinnedStickers(save, renderProfileModal);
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
            const gs = ctx.getGameState();
            Ent.setHeroClass(cls.id, gs);
            ctx.syncHeroPortraitArt();
            ctx.renderStartPage();
            Audio.critFanfare();
            renderProfileModal();
            ctx.showToast(`${cls.icon} Switched hero to ${cls.name}! (${cls.perkSummary})`);
          });
          els.profileClassGrid.appendChild(btn);
        });
      }
      ctx.syncHeroPortraitArt();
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
              if (els.profileNameInput && typeof els.profileNameInput.blur === 'function') {
                els.profileNameInput.blur();
              }
              const curGs = ctx.getGameState ? ctx.getGameState() : null;
              if (curGs && !curGs.devSandboxBoss && window.StarlightEntities) {
                if (window.StarlightEntities.syncHeroToStorage) window.StarlightEntities.syncHeroToStorage(curGs);
                if (Store.hasProgress && Store.hasProgress() && window.StarlightEntities.serializeResume) {
                  Store.updateSection('resume', window.StarlightEntities.serializeResume(curGs));
                }
              }
              Store.switchProfile(p.id);
              Audio.critFanfare();
              closeProfileModal();
              const switchedInfo = (Store.listProfiles ? Store.listProfiles() : []).find((sp) => sp.id === p.id);
              ctx.showToast(`🪪 Switched to ${(switchedInfo && switchedInfo.name) || p.name || Store.getSave().hero.name}!`);
            }
          });
          els.profileSlotsGrid.appendChild(card);
        });
      }
    }

    function bindEvents(callbacks) {
      const onSwitch = () => ctx.getCallbacks().onSwitchSession;
      const onDebugToggled = () => ctx.getCallbacks().onDebugToggled;

      // Developer & Test Mode wiring
      if (els.devToolsBtn) els.devToolsBtn.addEventListener('click', openDevModal);
      if (els.closeDevBtn) els.closeDevBtn.addEventListener('click', closeDevModal);
      if (els.closeDevDoneBtn) els.closeDevDoneBtn.addEventListener('click', closeDevModal);
      if (els.settingsDevModeToggle) {
        els.settingsDevModeToggle.addEventListener('change', () => {
          const wantOn = els.settingsDevModeToggle.checked;
          if (wantOn) {
            els.settingsDevModeToggle.checked = false;
            requireDevGate('enable Developer & Test Mode', () => {
              ctx.saveDevModeFlag(true);
              ctx.showToast('🛠️ Developer Mode ON! Use 🛠️ DEV or F9 anytime.');
            });
            return;
          }
          ctx.saveDevModeFlag(false);
          ctx.showToast('🛠️ Developer Mode OFF');
        });
      }
      if (els.openDevPanelFromSettingsBtn) {
        els.openDevPanelFromSettingsBtn.addEventListener('click', openDevModal);
      }
      if (els.devConfirmGoBtn) {
        els.devConfirmGoBtn.addEventListener('click', () => {
          const act = pendingDevAction;
          hideDevConfirm();
          if (act && act.runAction) act.runAction();
        });
      }
      if (els.devConfirmCancelBtn) {
        els.devConfirmCancelBtn.addEventListener('click', () => {
          hideDevConfirm();
          Audio.hintChime();
        });
      }

      const addDevCoins = (amt) => {
        requestDevProgressAction(`Add +${amt} Gold Coins to this saved profile?`, () => {
          const gs = ctx.getGameState();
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
          ctx.showToast(`🛠️ Added +${amt} 🪙 Gold!`);
          renderDevModal();
        });
      };
      if (els.devAdd100CoinsBtn) els.devAdd100CoinsBtn.addEventListener('click', () => addDevCoins(100));
      if (els.devAdd500CoinsBtn) els.devAdd500CoinsBtn.addEventListener('click', () => addDevCoins(500));
      if (els.devAddWandsBtn) {
        els.devAddWandsBtn.addEventListener('click', () => {
          requestDevProgressAction('Add +5 50/50 Star Wands to this saved profile?', () => {
            if (window.StarlightStorage) {
              window.StarlightStorage.updateSection('shop', (draft) => {
                if (!draft.consumables) draft.consumables = { fiftyFifty: 0 };
                draft.consumables.fiftyFifty = Math.min(99, (draft.consumables.fiftyFifty || 0) + 5);
              });
            }
            Audio.hintChime();
            ctx.showToast('🛠️ Added +5 🪄 50/50 Star Wands!');
            renderDevModal();
          });
        });
      }
      if (els.devOpenShopBtn) els.devOpenShopBtn.addEventListener('click', () => ctx.openShopModal());
      if (els.devUnlockAllShopBtn) {
        els.devUnlockAllShopBtn.addEventListener('click', () => {
          requestDevProgressAction('Unlock ALL Shop items, gear, pets & stickers in this saved profile?', () => {
            if (window.StarlightShop && window.StarlightShop.unlockAllItems) {
              window.StarlightShop.unlockAllItems();
            }
            Audio.chestOpen();
            ctx.showToast('🎁 Unlocked ALL Capes, Swords, Hats, Pets, Pet Auras & Stickers!');
            renderDevModal();
          });
        });
      }
      if (els.devResetShopBtn) {
        els.devResetShopBtn.addEventListener('click', () => {
          requestDevProgressAction('Reset Coin Shop purchases and equipped items back to defaults?', () => {
            if (window.StarlightShop && window.StarlightShop.resetShopItems) {
              window.StarlightShop.resetShopItems();
            }
            const gs = ctx.getGameState();
            if (gs && window.StarlightEntities && window.StarlightEntities.applyEquipment) {
              window.StarlightEntities.applyEquipment(gs);
            }
            Audio.hintChime();
            ctx.showToast('🧹 Reset Coin Shop items & equipment to defaults.');
            renderDevModal();
          });
        });
      }
      if (els.devUnlockSkillsToggle) {
        els.devUnlockSkillsToggle.addEventListener('change', () => {
          if (window.StarlightEntities && window.StarlightEntities.setDevUnlockAllSkills) {
            window.StarlightEntities.setDevUnlockAllSkills(els.devUnlockSkillsToggle.checked);
          }
          Audio.hintChime();
          ctx.showToast(
            els.devUnlockSkillsToggle.checked
              ? '⚡ All 4 Map Action Skills Unlocked (Keys 3–6)!'
              : '🔒 Skills back to map-progression unlock.'
          );
          renderDevModal();
        });
      }
      if (els.devResetCdsBtn) {
        els.devResetCdsBtn.addEventListener('click', () => {
          const gs = ctx.getGameState();
          if (gs && gs.hero && gs.hero.cooldowns) {
            Object.keys(gs.hero.cooldowns).forEach((k) => { gs.hero.cooldowns[k] = 0; });
          }
          Audio.hintChime();
          ctx.showToast('🔄 All skill cooldowns reset!');
        });
      }
      if (els.devFeverBtn) {
        els.devFeverBtn.addEventListener('click', () => {
          const gs = ctx.getGameState();
          if (gs && gs.hero) {
            gs.hero.feverTimer = gs.hero.feverDuration || 18;
            gs.hero.comboCount = 3;
          }
          Audio.critFanfare();
          closeDevModal();
          ctx.showToast('🌟 Rainbow Fever activated!');
        });
      }
      if (els.devFullHealBtn) {
        els.devFullHealBtn.addEventListener('click', () => {
          const gs = ctx.getGameState();
          if (gs && gs.hero) {
            gs.hero.hp = gs.hero.maxHp;
            gs.hero.mp = gs.hero.maxMp;
            gs.hero.shieldTimer = 10;
          }
          Audio.skillBlast('heal');
          ctx.showToast('❤️ Hero fully healed with a 10s Golden Shield!');
        });
      }
      if (els.devSpawnBossBtn) {
        els.devSpawnBossBtn.addEventListener('click', () => {
          const gs = ctx.getGameState();
          if (gs && window.StarlightEntities && window.StarlightMissions) {
            // Preserve the player's real saved mission progress before entering Dev Boss test mode
            if (!gs.devSandboxBoss && window.StarlightEntities.serializeResume) {
              const snap = window.StarlightEntities.serializeResume(gs);
              gs.devSandboxResumeSnapshot = snap;
              if (window.StarlightStorage && window.StarlightStorage.updateSection && window.StarlightStorage.hasProgress && window.StarlightStorage.hasProgress()) {
                window.StarlightStorage.updateSection('resume', snap);
              }
            }
            gs.devSandboxBoss = true;
            gs.devSandboxBossCleared = false;
            gs.monsters = [];
            gs.engagedMonsterId = null;
            const bossStage = (gs.mission.totalStages || 10) - 1;
            if (bossStage >= 5 && (gs.mission.half || 1) < 2 && window.StarlightMissions.refreshZonesForHalfTwo) {
              window.StarlightMissions.refreshZonesForHalfTwo(gs.mission);
            }
            gs.mission.stageIndex = bossStage;
            gs.mission.phase = 'battle';
            const z = gs.mission.zones.find((zn) => zn.stageIndex === bossStage) || window.StarlightMissions.getActiveZone(gs.mission) || gs.mission.zones[0];
            z.state = 'active';
            gs.mission.activeZoneId = z.id;
            const wave = window.StarlightMissions.getWaveTemplate(bossStage, gs.biomeId);
            window.StarlightEntities.spawnStageSquad(gs, z, wave);
            gs.hero.x = Math.max(0.12, Math.min(0.88, z.x - 0.08));
            gs.hero.y = z.y;
          }
          Audio.bossWarning();
          closeDevModal();
          ctx.showToast('🧪 Test Boss spawned! Saved mission progress is untouched (use Exit Test Boss or reload to return).');
        });
      }
      if (els.devExitBossBtn) {
        els.devExitBossBtn.addEventListener('click', () => {
          const gs = ctx.getGameState();
          const snap = (gs && gs.devSandboxResumeSnapshot) || (window.StarlightStorage && window.StarlightStorage.getSave().resume) || null;
          const sw = onSwitch();
          closeDevModal();
          if (sw && snap) {
            sw(snap.multiplier || 1, snap.biomeId || 'windmill_meadow', snap.questMode || 'multiply', { resume: snap, skipHeroSync: true });
          } else if (sw) {
            sw(MathEngine.getActiveSession(), MathEngine.getActiveBiome(), MathEngine.getQuestMode(), { skipHeroSync: true, freshReset: true });
          }
          ctx.showToast('↩️ Exited Test Boss — real mission restored!');
        });
      }
      if (els.devClearStageBtn) {
        els.devClearStageBtn.addEventListener('click', () => {
          const gs = ctx.getGameState();
          const isSandbox = !!(gs && gs.devSandboxBoss);
          const runClear = () => {
            const cur = ctx.getGameState();
            if (cur && cur.monsters) {
              cur.monsters.forEach((m) => { m.alive = false; m.hp = 0; });
              cur.engagedMonsterId = null;
            }
            Audio.critFanfare();
            closeDevModal();
            ctx.showToast(isSandbox ? '🧪 Test Boss cleared (saved progress untouched)!' : '✅ Current squad cleared!');
          };
          if (isSandbox) {
            runClear();
          } else {
            requestDevProgressAction('Clear the current monster squad and advance your saved mission stage?', runClear);
          }
        });
      }
      if (els.devLevelUpBtn) {
        els.devLevelUpBtn.addEventListener('click', () => {
          requestDevProgressAction('Increase your Hero Level by +1 in this saved profile?', () => {
            const gs = ctx.getGameState();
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
            ctx.showToast('⬆️ Hero levelled up!');
          });
        });
      }
      document.querySelectorAll('.dev-warp-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const bId = btn.dataset.devBiome;
          const mult = Number(btn.dataset.devMult) || 1;
          const bName = btn.dataset.baseLabel || (btn.textContent ? btn.textContent.trim() : bId);
          const biome = window.StarlightBiomes && window.StarlightBiomes.getBiome ? window.StarlightBiomes.getBiome(bId) : null;
          if (biome && MathEngine.isBiomeUnlocked && !MathEngine.isBiomeUnlocked(biome)) {
            if (Audio && Audio.wrongBonk) Audio.wrongBonk();
            ctx.showToast(`🔒 ${bName} is locked! Reach Hero Lv ${biome.unlockLevel || 20} or turn on Unlock All first.`);
            return;
          }
          requestDevProgressAction(`Warp to ${bName} (×${mult})? This starts a fresh Mission 1 on that map (without turning on permanent Unlock All).`, () => {
            closeDevModal();
            const sw = onSwitch();
            if (sw) sw(mult, bId, 'multiply', { devWarp: true });
          });
        });
      });
      if (els.devUnlockAllMapsBtn) {
        els.devUnlockAllMapsBtn.addEventListener('click', () => {
          requestDevProgressAction('Permanently enable Unlock All Maps & Math Tables (×1–×10) in this save?', () => {
            MathEngine.setUnlockAll(true);
            if (els.unlockAllToggle) els.unlockAllToggle.checked = true;
            if (els.settingsUnlockAllToggle) els.settingsUnlockAllToggle.checked = true;
            Audio.critFanfare();
            ctx.showToast('🔓 All Maps & Sessions (×1–×10) unlocked!');
            renderDevModal();
          });
        });
      }
      if (els.devUnlockAlbumBtn) {
        els.devUnlockAlbumBtn.addEventListener('click', () => {
          requestDevProgressAction('Unlock every Shiny Monster Card in this saved Album?', () => {
            if (window.StarlightCollection && window.StarlightBiomes) {
              const allMobs = window.StarlightBiomes.getAllMonsters();
              allMobs.forEach((m) => {
                window.StarlightCollection.recordDefeat(m.id, `${m.factBadge} ★`, { roll: 0, shiny: true });
              });
            }
            Audio.starCard();
            ctx.showToast('✨ Unlocked all Shiny Monster Cards in the Album!');
          });
        });
      }
      if (els.devCompleteDailyBtn) {
        els.devCompleteDailyBtn.addEventListener('click', () => {
          requestDevProgressAction('Fill today’s Daily Quest progress to 6/6 in this save?', () => {
            if (window.StarlightDaily) {
              for (let i = 0; i < 6; i++) window.StarlightDaily.recordSpellSolved();
            }
            Audio.critFanfare();
            ctx.showToast('🎯 Daily Quest filled to 6/6 — ready to claim!');
          });
        });
      }
      if (els.devToggleDebugBtn) {
        els.devToggleDebugBtn.addEventListener('click', () => {
          const next = !(els.settingsDebugToggle && els.settingsDebugToggle.checked);
          if (els.settingsDebugToggle) els.settingsDebugToggle.checked = next;
          const dbg = onDebugToggled();
          if (dbg) dbg(next);
          ctx.showToast(next ? '🗺️ Collision Debug Overlay ON' : '🗺️ Collision Debug Overlay OFF');
        });
      }
      if (els.devGiveStarsBtn) {
        els.devGiveStarsBtn.addEventListener('click', () => {
          requestDevProgressAction('Award 3 mastery stars across tables ×1–×9 (27 Stars) in this saved profile?', () => {
            for (let s = 1; s <= 9; s++) MathEngine.completeSession(s, 0);
            Audio.levelUp();
            ctx.showToast('⭐ Max Pet Evolution unlocked (27 Stars)!');
            renderDevModal();
          });
        });
      }

      // Math Bar & Hint Card controls
      if (els.voiceSpeakBtn) {
        els.voiceSpeakBtn.addEventListener('click', () => {
          if (!activeMath) return;
          if (isSpellingProblem(activeMath.problem)) {
            speakActiveSpelling();
            return;
          }
          if (!window.StarlightVoice) return;
          if (!window.StarlightVoice.isSupported()) {
            ctx.showToast('🗣️ Voice read-aloud is not supported in this browser.');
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

      // Profile Modal controls
      if (els.closeProfileBtn) els.closeProfileBtn.addEventListener('click', closeProfileModal);
      if (els.previewFinisherBtn) {
        els.previewFinisherBtn.addEventListener('click', () => {
          const Ent = window.StarlightEntities;
          const active = Ent && Ent.getActiveHeroClass ? Ent.getActiveHeroClass() : null;
          openFinisherPreviewModal(active && active.id);
        });
      }
      if (els.closeFinisherPreviewBtn) els.closeFinisherPreviewBtn.addEventListener('click', closeFinisherPreviewModal);
      if (els.doneFinisherPreviewBtn) els.doneFinisherPreviewBtn.addEventListener('click', closeFinisherPreviewModal);
      if (els.replayFinisherPreviewBtn) els.replayFinisherPreviewBtn.addEventListener('click', playFinisherPreviewAnimation);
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

      // Sessions Modal
      els.sessionsBtn.addEventListener('click', openSessionsModal);
      els.hudSessionPill.addEventListener('click', openSessionsModal);
      els.closeSessionsBtn.addEventListener('click', closeSessionsModal);
      function handleUnlockAllToggle(sourceEl) {
        const wantOn = !!sourceEl.checked;
        if (window.StarlightParent && (!settingsParentUnlocked || sourceEl === els.unlockAllToggle)) {
          sourceEl.checked = !wantOn;
          const applyChange = () => {
            settingsParentUnlocked = true;
            MathEngine.setUnlockAll(wantOn);
            if (els.unlockAllToggle) els.unlockAllToggle.checked = wantOn;
            if (els.settingsUnlockAllToggle) els.settingsUnlockAllToggle.checked = wantOn;
            renderSessionsGrid();
            ctx.showToast(wantOn ? '🔓 All maps & sessions unlocked!' : '🔒 Maps back to earned mastery progress!');
          };
          if (wantOn) {
            requireParentGate('unlock all maps & sessions', applyChange);
          } else {
            requireParentGate('lock maps back to earned progress', applyChange);
          }
          return;
        }
        MathEngine.setUnlockAll(wantOn);
        if (els.unlockAllToggle) els.unlockAllToggle.checked = wantOn;
        if (els.settingsUnlockAllToggle) els.settingsUnlockAllToggle.checked = wantOn;
        renderSessionsGrid();
      }
      els.unlockAllToggle.addEventListener('change', () => handleUnlockAllToggle(els.unlockAllToggle));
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
          const sw = onSwitch();
          if (pending && sw) {
            sw(pending.multiplier, pending.biomeId, pending.questMode);
            ctx.showToast(`✨ Switched to ${formatQuestModeLabel(pending.questMode)} — fresh quest started!`);
          }
        });
      }
      if (els.sessionsConfirmCancelBtn) {
        els.sessionsConfirmCancelBtn.addEventListener('click', () => {
          hideSessionsConfirm();
          Audio.hintChime();
        });
      }

      // Victory / session summary Modal
      if (els.victoryShopBtn) {
        els.victoryShopBtn.addEventListener('click', () => {
          closeVictoryModal();
          ctx.setShopGroup('gear', 'all');
          ctx.openShopModal();
          ctx.setReturnToVictoryAfter('shop');
        });
      }
      if (els.victoryAlbumBtn) {
        els.victoryAlbumBtn.addEventListener('click', () => {
          closeVictoryModal();
          ctx.openAlbumModal();
          ctx.setReturnToVictoryAfter('album');
        });
      }
      els.victoryNextBtn.addEventListener('click', () => {
        const nextM = Number(els.victoryNextBtn.dataset.nextMult || 2);
        const nextBiome = els.victoryNextBtn.dataset.nextBiome || null;
        const nextMode = els.victoryNextBtn.dataset.nextMode || 'multiply';
        closeVictoryModal();
        ctx.setLastVictory(null);
        ctx.setReturnToVictoryAfter(null);
        const sw = onSwitch();
        if (sw) sw(nextM, nextBiome, nextMode, { freshReset: true });
      });
      els.victoryReplayBtn.addEventListener('click', () => {
        const replayM = Number(els.victoryReplayBtn.dataset.replayMult || 1);
        const replayBiome = els.victoryReplayBtn.dataset.replayBiome || null;
        const replayMode = els.victoryReplayBtn.dataset.replayMode || 'multiply';
        closeVictoryModal();
        ctx.setLastVictory(null);
        ctx.setReturnToVictoryAfter(null);
        const sw = onSwitch();
        if (sw) sw(replayM, replayBiome, replayMode, { freshReset: true });
      });
      els.victoryMapBtn.addEventListener('click', () => {
        closeVictoryModal();
        ctx.setLastVictory(null);
        ctx.setReturnToVictoryAfter(null);
        openSessionsModal();
      });
      if (els.worldClearPrimaryBtn) {
        els.worldClearPrimaryBtn.addEventListener('click', () => {
          const act = els.worldClearPrimaryBtn.dataset.action || '';
          const nextBiome = els.worldClearPrimaryBtn.dataset.nextBiome || null;
          const nextMult = Number(els.worldClearPrimaryBtn.dataset.nextMult || 2);
          const nextMode = els.worldClearPrimaryBtn.dataset.nextMode || 'multiply';
          closeWorldClearModal();
          worldClearPendingVictory = null;
          ctx.setLastVictory(null);
          ctx.setReturnToVictoryAfter(null);
          if (act === 'world_map') {
            openSessionsModal();
            return;
          }
          const sw = onSwitch();
          if (sw && nextBiome) sw(nextMult, nextBiome, nextMode, { freshReset: true });
        });
      }
      if (els.worldClearSecondaryBtn) {
        els.worldClearSecondaryBtn.addEventListener('click', () => {
          const pending = worldClearPendingVictory;
          worldClearPendingVictory = null;
          closeWorldClearModal();
          if (pending && pending.res) {
            openVictoryModal(pending.res, pending.state, true, true);
          }
        });
      }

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
        if (tab.id === 'spellbookSkillsBtn') return;
        tab.addEventListener('click', () => {
          activeSpellTab = tab.dataset.tab;
          document.querySelectorAll('.book-tab').forEach((t) => {
            if (t.id !== 'spellbookSkillsBtn') t.classList.toggle('active', t === tab);
          });
          els.practicePanel.classList.add('hidden');
          els.spellbookGrid.classList.remove('hidden');
          renderSpellbookCards(callbacks.getGameState());
        });
      });
      if (els.spellbookSkillsBtn) {
        els.spellbookSkillsBtn.addEventListener('click', () => {
          closeSpellbook();
          openProfileModal('skills');
        });
      }
      if (els.profileTabHeroesBtn) {
        els.profileTabHeroesBtn.addEventListener('click', () => {
          setProfileTab('heroes');
          Audio.hintChime();
        });
      }
      if (els.profileTabSkillsBtn) {
        els.profileTabSkillsBtn.addEventListener('click', () => {
          setProfileTab('skills');
          Audio.hintChime();
        });
      }
      els.practiceBackBtn.addEventListener('click', () => {
        els.practicePanel.classList.add('hidden');
        els.spellbookGrid.classList.remove('hidden');
        renderSpellbookCards(callbacks.getGameState());
      });
      if (els.practiceHintBtn) els.practiceHintBtn.addEventListener('click', () => showPracticeHint(false));
      if (els.practiceFiftyFiftyBtn) {
        els.practiceFiftyFiftyBtn.addEventListener('click', triggerPracticeFiftyFifty);
      }
      els.practiceAnswers.querySelectorAll('.answer-btn').forEach((btn) => {
        btn.addEventListener('click', () => handlePracticeAnswer(Number(btn.dataset.pidx)));
      });
      els.practiceAgainBtn.addEventListener('click', () => {
        if (practiceState) startPractice(practiceState.ruleId, callbacks.getGameState(), practiceState.mode);
      });
      els.practiceDoneBtn.addEventListener('click', closeSpellbook);

      // Certificate Modal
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
            ctx.showToast('🏅 Certificate saved as printable SVG!');
          } catch (_) {
            ctx.showToast('🖨️ Use the Print button to print your Certificate!');
          }
        });
      }

      // Daily Quest Modal
      if (els.dailyBtn) els.dailyBtn.addEventListener('click', openDailyModal);
      if (els.closeDailyBtn) els.closeDailyBtn.addEventListener('click', closeDailyModal);
      if (els.claimDailyBtn) {
        els.claimDailyBtn.addEventListener('click', () => {
          if (!window.StarlightDaily || els.claimDailyBtn.disabled) return;
          els.claimDailyBtn.disabled = true;
          const gs = ctx.getGameState();
          const res = window.StarlightDaily.claimReward(gs);
          if (res.ok) {
            Audio.levelUp();
            ctx.showToast(`🎉 Daily Quest Reward Claimed: ${res.reward.icon} ${res.reward.label}!`);
            if (ctx.notifyGuideEvent) ctx.notifyGuideEvent('quest_claimed');
          }
          renderDailyModal();
        });
      }

      // Story Quest Modal
      if (els.storyQuestBtn) els.storyQuestBtn.addEventListener('click', openStoryModal);
      if (els.closeStoryBtn) els.closeStoryBtn.addEventListener('click', closeStoryModal);
      if (els.claimStoryBtn) {
        els.claimStoryBtn.addEventListener('click', () => {
          if (!window.StarlightStory || storyClaimLock || els.claimStoryBtn.disabled) return;
          const expectedQuestId = els.claimStoryBtn.dataset.questId || null;
          storyClaimLock = true;
          els.claimStoryBtn.disabled = true;
          const gs = ctx.getGameState();
          const res = window.StarlightStory.claimCurrent(gs, expectedQuestId);
          if (res.ok) {
            Audio.levelUp();
            ctx.showToast(`📜 ${res.quest.title} done: +${res.quest.coins}🪙${res.quest.starCards ? ` +${res.quest.starCards}⭐` : ''}!`);
            if (ctx.notifyGuideEvent) ctx.notifyGuideEvent('quest_claimed');
            renderStoryModal();
            if (storyClaimTimer) clearTimeout(storyClaimTimer);
            storyClaimTimer = setTimeout(() => {
              storyClaimLock = false;
              storyClaimTimer = null;
              if (els.storyModal && !els.storyModal.classList.contains('hidden')) {
                renderStoryModal();
              }
            }, 450);
          } else {
            storyClaimLock = false;
            if (res.error && !res.duplicate) ctx.showToast(`📜 ${res.error}`);
            renderStoryModal();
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
      if (els.closeParentDoneBtn) {
        els.closeParentDoneBtn.addEventListener('click', closeParentModal);
      }
      function tryUnlockParentPin() {
        if (!els.parentPinInput) return;
        const isDevGate = !!(pendingParentAction && pendingParentAction.devOnly);
        if (isDevGate) {
          const entered = String(els.parentPinInput.value || '').trim();
          if (entered === DEV_PASSWORD) {
            if (els.parentPinError) els.parentPinError.textContent = '';
            const act = pendingParentAction;
            pendingParentAction = null;
            closeParentModal({ approved: true });
            Audio.hintChime();
            if (act && act.onApproved) act.onApproved();
          } else {
            if (els.parentPinError) els.parentPinError.textContent = 'Incorrect Developer Password.';
            Audio.wrongBonk();
          }
          return;
        }
        if (!window.StarlightParent) return;
        if (window.StarlightParent.verifyPin(els.parentPinInput.value)) {
          if (els.parentPinError) els.parentPinError.textContent = '';
          if (pendingParentAction) {
            const act = pendingParentAction;
            pendingParentAction = null;
            closeParentModal({ approved: true });
            Audio.hintChime();
            if (act.onApproved) act.onApproved();
            return;
          }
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
        if (!window.StarlightParent || !els.parentAdultAnswerInput) return;
        if (isForgotPinResetMode) {
          const phrase = els.parentResetPhraseInput ? els.parentResetPhraseInput.value : '';
          const ack = els.parentResetConfirmCheck ? !!els.parentResetConfirmCheck.checked : false;
          const checkRes = window.StarlightParent.verifyPinResetConfirmation
            ? window.StarlightParent.verifyPinResetConfirmation(activeAdultChallenge, els.parentAdultAnswerInput.value, phrase, ack)
            : { ok: false, error: 'PIN reset unavailable.' };
          if (!checkRes.ok) {
            if (els.parentSetupError) els.parentSetupError.textContent = checkRes.error;
            Audio.wrongBonk();
            return;
          }
          if (!els.parentSetupPinInput) return;
          const setRes = window.StarlightParent.setPin(els.parentSetupPinInput.value);
          if (!setRes.ok) {
            if (els.parentSetupError) els.parentSetupError.textContent = setRes.error;
            Audio.wrongBonk();
            return;
          }
          if (els.parentSetupError) els.parentSetupError.textContent = '';
          isForgotPinResetMode = false;
          ctx.showToast('🔐 Old Parent PIN replaced with your new 4-digit PIN!');
          if (pendingParentAction) {
            const act = pendingParentAction;
            pendingParentAction = null;
            closeParentModal({ approved: true });
            Audio.hintChime();
            if (act.onApproved) act.onApproved();
            return;
          }
          if (els.parentSetupGate) els.parentSetupGate.classList.add('hidden');
          if (els.parentPinGate) els.parentPinGate.classList.add('hidden');
          if (els.parentDashboard) els.parentDashboard.classList.remove('hidden');
          renderParentDashboard();
          Audio.hintChime();
          return;
        }
        if (!window.StarlightParent.verifyAdultAnswer(activeAdultChallenge, els.parentAdultAnswerInput.value)) {
          if (els.parentSetupError) els.parentSetupError.textContent = 'Check the adult math answer and try again.';
          Audio.wrongBonk();
          return;
        }
        if (pendingParentAction) {
          const act = pendingParentAction;
          pendingParentAction = null;
          if (els.parentSetupError) els.parentSetupError.textContent = '';
          closeParentModal({ approved: true });
          Audio.hintChime();
          if (act.onApproved) act.onApproved();
          return;
        }
        if (!els.parentSetupPinInput) return;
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
        ctx.showToast('🔐 Parent PIN saved!');
      }
      if (els.parentPinUnlockBtn) {
        els.parentPinUnlockBtn.addEventListener('click', tryUnlockParentPin);
      }
      if (els.parentForgotPinBtn) {
        els.parentForgotPinBtn.addEventListener('click', () => showParentSetupGate({ resetExisting: true }));
      }
      if (els.parentSetupUnlockBtn) {
        els.parentSetupUnlockBtn.addEventListener('click', tryParentSetupUnlock);
      }
      if (els.parentPinInput) {
        els.parentPinInput.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') tryUnlockParentPin();
        });
      }
      if (els.parentAdultAnswerInput) {
        els.parentAdultAnswerInput.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' && pendingParentAction) tryParentSetupUnlock();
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
      function downloadSaveBackup() {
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
      }

      function copySaveBackupCode() {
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
      }

      if (els.parentExportBtn) {
        els.parentExportBtn.addEventListener('click', () => downloadSaveBackup());
      }

      // Settings Modal
      els.closeSettingsBtn.addEventListener('click', closeSettings);
      els.closeSettingsDoneBtn.addEventListener('click', closeSettings);
      els.settingsSoundToggle.addEventListener('change', () => {
        const muted = !els.settingsSoundToggle.checked;
        Audio.setMuted(muted);
        els.muteBtn.textContent = muted ? '🔇' : '🔊';
      });
      if (els.settingsRiddlesToggle) {
        els.settingsRiddlesToggle.addEventListener('change', () => {
          if (MathEngine && MathEngine.setStoryRiddlesEnabled) {
            const on = MathEngine.setStoryRiddlesEnabled(els.settingsRiddlesToggle.checked);
            ctx.showToast(on ? '🦉 Everyday Story Riddles turned ON!' : '🦉 Everyday Story Riddles turned OFF.');
            Audio.hintChime();
          }
        });
      }
      if (els.settingsVoiceToggle) {
        els.settingsVoiceToggle.addEventListener('change', () => {
          if (!window.StarlightVoice) return;
          const on = window.StarlightVoice.setEnabled(els.settingsVoiceToggle.checked);
          if (on) {
            window.StarlightVoice.speak('Voice reading is on! Ready for math adventure!', { force: true });
            ctx.showToast('🗣️ Voice Read-Aloud ON');
          } else {
            ctx.showToast('🗣️ Voice Read-Aloud OFF');
          }
        });
      }
      if (els.settingsSubjectModeSelect && window.StarlightSpelling) {
        els.settingsSubjectModeSelect.addEventListener('change', () => {
          const prevMode = window.StarlightSpelling.getSubjectMode();
          const wantMode = els.settingsSubjectModeSelect.value;
          if (wantMode === prevMode) return;
          els.settingsSubjectModeSelect.value = prevMode;
          ensureSettingsParentAccess('change Subject Mode', () => {
            const mode = window.StarlightSpelling.setSubjectMode(wantMode);
            els.settingsSubjectModeSelect.value = mode;
            if (window.StarlightSpelling.resetSubjectHistory) window.StarlightSpelling.resetSubjectHistory();
            const labels = {
              mix: '📚 Mix Mode ON — Math + British English Spelling!',
              math: '🔢 Math Only Mode ON',
              spelling: '🔤 Spelling Only Mode ON (British English)!',
            };
            ctx.showToast(labels[mode] || labels.mix);
          });
        });
      }
      if (els.settingsSpellingLevelSelect && window.StarlightSpelling) {
        els.settingsSpellingLevelSelect.addEventListener('change', () => {
          const prevOv = window.StarlightSpelling.getLevelOverride();
          const prevVal = prevOv == null ? 'auto' : String(prevOv);
          const wantVal = els.settingsSpellingLevelSelect.value;
          if (wantVal === prevVal) return;
          els.settingsSpellingLevelSelect.value = prevVal;
          ensureSettingsParentAccess('change Spelling Level', () => {
            const ov = window.StarlightSpelling.setLevelOverride(wantVal === 'auto' ? null : Number(wantVal));
            els.settingsSpellingLevelSelect.value = ov == null ? 'auto' : String(ov);
            ctx.showToast(
              ov == null
                ? '🔤 Spelling Level: Auto (Matches your Math level)'
                : `🔤 Spelling Level locked to Level ${ov}`
            );
          });
        });
      }
      if (els.settingsMixAddSubToggle && MathEngine.setMixAddSub) {
        els.settingsMixAddSubToggle.addEventListener('change', () => {
          const wantOn = els.settingsMixAddSubToggle.checked;
          els.settingsMixAddSubToggle.checked = !wantOn;
          ensureSettingsParentAccess('change Surprise + / − Adventures setting', () => {
            const on = MathEngine.setMixAddSub(wantOn);
            els.settingsMixAddSubToggle.checked = on;
            ctx.showToast(
              on
                ? '➕➖ Surprise + / − in Adventures ON'
                : '✖️ Pure Table Mode ON (Surprise + / − OFF)'
            );
          });
        });
      }
      els.settingsDebugToggle.addEventListener('change', () => {
        const wantOn = els.settingsDebugToggle.checked;
        els.settingsDebugToggle.checked = !wantOn;
        ensureSettingsParentAccess('toggle Calibration Debug Overlay', () => {
          els.settingsDebugToggle.checked = wantOn;
          const dbg = onDebugToggled();
          if (dbg) dbg(wantOn);
        });
      });
      els.settingsUnlockAllToggle.addEventListener('change', () => handleUnlockAllToggle(els.settingsUnlockAllToggle));

      if (els.exportSaveFileBtn) {
        els.exportSaveFileBtn.addEventListener('click', () => {
          requireParentGate('Download Save Backup', downloadSaveBackup);
        });
      }

      if (els.copySaveCodeBtn) {
        els.copySaveCodeBtn.addEventListener('click', () => {
          requireParentGate('Copy Save Backup Code', copySaveBackupCode);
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
        if (els.settingsMixAddSubToggle && MathEngine.getMixAddSub) {
          els.settingsMixAddSubToggle.checked = MathEngine.getMixAddSub();
        }
        if (els.settingsSubjectModeSelect && window.StarlightSpelling) {
          els.settingsSubjectModeSelect.value = window.StarlightSpelling.getSubjectMode();
        }
        if (els.settingsSpellingLevelSelect && window.StarlightSpelling) {
          const ov = window.StarlightSpelling.getLevelOverride();
          els.settingsSpellingLevelSelect.value = ov == null ? 'auto' : String(ov);
        }
        setSaveStatus('✅ Save restored! Progress & coins updated.', 'ok');
        ctx.showToast(`✨ Save restored! Welcome back to Session ×${MathEngine.getActiveSession()}!`);
      }

      if (els.importSaveFileBtn && els.importSaveFileInput) {
        els.importSaveFileBtn.addEventListener('click', () => {
          ensureSettingsParentAccess('import a save file and replace current progress', () => {
            els.importSaveFileInput.value = '';
            els.importSaveFileInput.click();
          });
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
          ensureSettingsParentAccess('import a save code and replace current progress', () => {
            applyImportedSaveText(text);
          });
        });
      }

      if (els.pwaInstallBtn) {
        els.pwaInstallBtn.addEventListener('click', async () => {
          if (!window.StarlightPWA) return;
          const res = await window.StarlightPWA.triggerInstall();
          updatePwaStatusUi();
          if (res.ok) ctx.showToast('📲 Starlight Meadows installed for offline play!');
        });
      }
      if (window.StarlightPWA && window.StarlightPWA.subscribe) {
        window.StarlightPWA.subscribe(() => updatePwaStatusUi());
      }

      els.resetProgressBtn.addEventListener('click', () => {
        const runReset = () => {
          disarmResetConfirm();
          if (window.StarlightStorage) {
            window.StarlightStorage.resetSave();
          } else {
            MathEngine.resetMastery();
            const sw = onSwitch();
            if (sw) sw(1);
          }
          closeSettings();
          ctx.showToast('✨ Progress reset! Back to Session ×1!');
        };
        if (window.StarlightParent) {
          requireParentGate('reset all progress, stars & coins', runReset);
          return;
        }
        runReset();
      });
    }

    return {
      isMathActive,
      getActiveMathContext: () => (activeMath ? activeMath.context : null),
      isSpellingChallengeActive,
      speakActiveSpelling,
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
      reopenVictoryIfNeeded,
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
      bindEvents,
    };
  };
})();
