/* js/uiCoop.js — Co-op Party Lobby Modal, Per-Player Math Override & Co-op HUD Pill */
(function () {
  'use strict';
  const parts = (window._StarlightUIParts = window._StarlightUIParts || {});

  parts.createCoop = function createCoop(ctx) {
    const els = ctx.els, Audio = window.StarlightAudio, c = {};
    let activeTab = 'host', copyTimer = null, lastCopyMsg = '', peerNote = '', onCoopStartCb = null;

    const getCoop = () => window.StarlightCoop || null;
    const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));

    function cacheEls() {
      const m = {
        modal: 'coopModal', closeBtn: 'closeCoopBtn', tabHost: 'coopTabHost', tabJoin: 'coopTabJoin',
        panelHost: 'coopPanelHost', panelJoin: 'coopPanelJoin', codeDisp: 'coopRoomCodeDisplay',
        createBtn: 'coopHostCreateBtn', copyBtn: 'coopCopyLinkBtn', copyTip: 'coopCopyTip',
        hostLeave: 'coopHostLeaveBtn', hostStatus: 'coopHostStatus', biomeSel: 'coopHostBiomeSelect',
        modeSel: 'coopHostModeSelect', levelSel: 'coopHostLevelSelect', startBtn: 'coopStartPartyBtn',
        startNote: 'coopStartNote',
        joinInput: 'coopJoinCodeInput', joinBtn: 'coopJoinRoomBtn', readyBtn: 'coopGuestReadyBtn',
        guestLeave: 'coopGuestLeaveBtn', joinStatus: 'coopJoinStatus', roster: 'coopPartyRoster',
        countBadge: 'coopRosterCountBadge', mathMatch: 'coopMathMatchBtn', mathCustom: 'coopMathCustomBtn',
        customBox: 'coopCustomMathControls', customMode: 'coopCustomModeSelect', customLvl: 'coopCustomLevelSelect',
        startCoop: 'startCoopBtn', sessionsCoop: 'sessionsCoopBtn', settingsCoop: 'settingsCoopBtn',
        hudPill: 'hudCoopPill', hudCount: 'hudCoopCount',
      };
      Object.keys(m).forEach((k) => { c[k] = document.getElementById(m[k]); });
      els.coopModal = c.modal; els.hudCoopPill = c.hudPill; els.hudCoopCount = c.hudCount;
    }

    function fillBiomes(sel, cur) {
      if (!sel || !window.StarlightBiomes || !window.StarlightBiomes.getBiomeList) return;
      const list = window.StarlightBiomes.getBiomeList(), M = window.StarlightMath, open = (b) => !M || !M.isBiomeUnlocked || M.isBiomeUnlocked(b);
      sel.innerHTML = list.map((b) => `<option value="${esc(b.id)}"${open(b) ? '' : ' disabled'}>${esc((open(b) ? (b.icon || '🗺️') : '🔒') + ' Map ' + b.order + ': ' + b.name + (open(b) ? '' : ` (Lv ${b.unlockLevel || 20})`))}</option>`).join('');
      const m = list.find((b) => b.id === cur && open(b)) || list.find(open) || list[0];
      if (m) sel.value = m.id;
    }

    function fillModes(sel, curMode) {
      if (!sel) return 'multiply';
      const Coop = getCoop();
      const divOpen = !Coop || !Coop.hasAnyUnlockedLevel || Coop.hasAnyUnlockedLevel('divide');
      const modes = [
        { value: 'multiply', label: '× Multiply', open: true },
        { value: 'divide', label: divOpen ? '÷ Divide' : '🔒 ÷ Divide (Master ×1 first)', open: divOpen },
        { value: 'add', label: '+ Addition', open: true },
        { value: 'sub', label: '− Subtraction', open: true },
      ];
      sel.innerHTML = modes.map((m) => `<option value="${m.value}"${m.open ? '' : ' disabled'}>${esc(m.label)}</option>`).join('');
      const chosen = modes.find((m) => m.value === curMode && m.open) || modes[0];
      sel.value = chosen.value;
      return chosen.value;
    }

    function fillLevels(sel, qMode, level) {
      if (!sel) return Math.max(1, Math.min(10, Number(level) || 1));
      const M = window.StarlightMath, Coop = getCoop();
      const lv = Math.max(1, Math.min(10, Number(level) || 1));
      const isOpen = (i) => !Coop || !Coop.isMathLevelUnlocked || Coop.isMathLevelUnlocked(qMode, i);
      sel.dataset.mode = qMode;
      const opts = [];
      let firstOpen = null;
      for (let i = 1; i <= 10; i++) {
        const unlocked = isOpen(i);
        if (unlocked && firstOpen == null) firstOpen = i;
        let lbl = `${qMode === 'divide' ? '÷' : '×'}${i} Table`;
        if (qMode === 'add' || qMode === 'sub') {
          const info = M && M.getAddSubLevelInfo ? M.getAddSubLevelInfo(i) : null;
          const sym = qMode === 'add' ? '+' : '−';
          lbl = info ? `${sym} Lv ${i} (${info.shortLabel || info.title})` : `${sym} Level ${i}`;
        }
        if (!unlocked) {
          const req = qMode === 'divide'
            ? `Master ×${i}`
            : qMode === 'add' || qMode === 'sub'
            ? `Clear ${qMode === 'add' ? '+' : '−'} Lv ${Math.max(1, i - 1)}`
            : `Clear ×${Math.max(1, i - 1)}`;
          lbl = `🔒 ${lbl} (${req})`;
        }
        opts.push(`<option value="${i}"${unlocked ? '' : ' disabled'}>${esc(lbl)}</option>`);
      }
      sel.innerHTML = opts.join('');
      const safeLv = isOpen(lv) ? lv : (firstOpen != null ? firstOpen : 1);
      sel.value = String(safeLv);
      return safeLv;
    }

    function setTab(tab) {
      activeTab = tab === 'join' ? 'join' : 'host';
      const isHost = activeTab === 'host';
      if (c.tabHost) { c.tabHost.setAttribute('aria-selected', String(isHost)); c.tabHost.tabIndex = isHost ? 0 : -1; }
      if (c.tabJoin) { c.tabJoin.setAttribute('aria-selected', String(!isHost)); c.tabJoin.tabIndex = isHost ? -1 : 0; }
      if (c.panelHost) c.panelHost.hidden = !isHost;
      if (c.panelJoin) c.panelJoin.hidden = isHost;
    }

    function legacyCopy(t) {
      const p = document.activeElement, a = document.createElement('textarea');
      a.value = t; a.setAttribute('readonly', ''); a.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
      document.body.appendChild(a); a.select();
      try { return document.execCommand('copy'); } finally { a.remove(); if (p && p.focus) { try { p.focus({ preventScroll: true }); } catch (_) {} } }
    }

    function reportCopy(ok) {
      if (!c.copyBtn || !c.copyTip) return;
      clearTimeout(copyTimer); c.copyBtn.removeAttribute('data-copied'); c.copyBtn.removeAttribute('data-failed');
      let m = ok ? 'Copied!' : 'Copy failed'; if (m === lastCopyMsg) m += '\u00A0'; lastCopyMsg = m;
      c.copyTip.textContent = ''; void c.copyBtn.offsetWidth; c.copyBtn.setAttribute(ok ? 'data-copied' : 'data-failed', '');
      const set = () => { c.copyTip.textContent = m; }; if (typeof requestAnimationFrame === 'function') requestAnimationFrame(set); else set();
      copyTimer = setTimeout(() => { c.copyBtn.removeAttribute('data-copied'); c.copyBtn.removeAttribute('data-failed'); c.copyTip.textContent = ''; }, 2200);
    }

    async function handleCopyLink() {
      const Coop = getCoop(), st = Coop && Coop.getState(), link = st && st.roomCode ? Coop.buildJoinLink(st.roomCode) : '';
      if (!link) return;
      let ok = false;
      try { if (navigator.clipboard && navigator.clipboard.writeText) { await navigator.clipboard.writeText(link); ok = true; } else ok = legacyCopy(link); }
      catch (_) { ok = legacyCopy(link); }
      reportCopy(ok);
      if (Audio) { if (ok && Audio.hintChime) Audio.hintChime(); else if (!ok && Audio.wrongBonk) Audio.wrongBonk(); }
    }

    function renderRoster(st) {
      const Coop = getCoop();
      if (!c.roster || !Coop) return;
      const maxP = Coop.MAX_PLAYERS || 4;
      const Ent = window.StarlightEntities;
      const isConnecting = (st.role === 'guest' && st.status === 'connecting') || (st.role === 'host' && st.status === 'loading');
      const list = st.players && st.players.length ? st.players : [Coop.buildLocalPlayerSnapshot({ id: 'local_preview', isHost: activeTab === 'host', ready: activeTab === 'host', mathPref: st.mathPref })];
      if (c.countBadge) {
        c.countBadge.textContent = st.role === 'solo'
          ? `Preview · 1/${maxP}`
          : isConnecting
          ? '⏳ Connecting…'
          : `${st.players.length}/${maxP} Heroes`;
      }
      const html = [];
      for (let i = 0; i < maxP; i++) {
        const p = list[i];
        if (!p) {
          html.push(`<div class="cp-slot is-empty"><div class="cp-empty-ic" aria-hidden="true">✨</div><div class="cp-empty-t">Open Seat #${i + 1}</div><div class="cp-empty-s">Invite with Room Code</div></div>`);
          continue;
        }
        const isMe = p.id === st.localId || p.id === 'local_preview';
        const cls = Ent && Ent.getHeroClass ? Ent.getHeroClass(p.heroClass) : null;
        const clsLabel = cls ? `${cls.icon || ''} ${cls.name}`.trim() : '';
        const lazy = p.heroSprite === 'hero_swordsman' ? '' : ' loading="lazy"';
        const badge = Coop.formatMathBadge(p.mathPref, st.partyConfig);
        const lucky = p.luckyCard ? `<span class="cp-lucky">${p.luckyCard.isBoss ? '👑' : '🃏'}${p.luckyCard.shiny ? '✨' : ''} ${esc(p.luckyCard.name)}</span>` : '';
        const tag = p.isHost ? '<span class="cp-tag is-host">👑 Host</span>' : isMe ? '<span class="cp-tag">You</span>' : '';
        const clsMeta = clsLabel && p.name !== (cls && cls.name) ? `${esc(clsLabel)} · ` : (cls && cls.icon ? `${esc(cls.icon)} ` : '');
        html.push(`<div class="cp-slot${isMe ? ' is-me' : ''}"><div class="cp-slot-top"><img class="cp-port" src="./assets/${esc(p.heroSprite || 'hero_swordsman')}.webp" alt=""${lazy} /><div class="cp-head"><div class="cp-row"><span class="cp-name">${esc(p.name)}</span>${tag}</div><div class="cp-meta">${clsMeta}Lv ${p.level || 1} · <span class="cp-mbadge">${esc(badge)}</span></div></div><span class="cp-rdy ${p.ready ? 'is-ok' : 'is-wait'}">${p.ready ? '✅ Ready' : '⏳ Waiting'}</span></div><div class="cp-gear"><span>${esc(p.cosmeticsSummary || '🐉 Sparky')}</span>${lucky}</div></div>`);
      }
      c.roster.innerHTML = html.join('');
    }

    function renderModal() {
      const Coop = getCoop();
      if (!Coop || !c.modal) return;
      const st = Coop.getState(), isHost = st.role === 'host', isGuest = st.role === 'guest', B = window.StarlightBiomes;
      const isGuestConnecting = isGuest && st.status === 'connecting';
      const isGuestJoined = isGuest && (st.status === 'lobby' || st.status === 'playing') && st.players.length > 0;
      const isErr = st.status === 'error' || st.status === 'offline';

      const rawHostMode = st.partyConfig.questMode || 'multiply';
      const rawHostLv = st.partyConfig.multiplier || 1;
      if (c.codeDisp) c.codeDisp.textContent = isHost && st.roomCode ? st.roomCode : '----';
      if (c.hostLeave) c.hostLeave.classList.toggle('hidden', !isHost);
      if (c.copyBtn) c.copyBtn.disabled = !(isHost && st.roomCode);
      if (c.biomeSel) { fillBiomes(c.biomeSel, st.partyConfig.biomeId); c.biomeSel.disabled = isGuest; }
      let shownMode = rawHostMode;
      if (c.modeSel) { shownMode = fillModes(c.modeSel, rawHostMode); c.modeSel.disabled = isGuest; }
      if (c.levelSel) { fillLevels(c.levelSel, shownMode, rawHostLv); c.levelSel.disabled = isGuest; }
      const postLock = Coop.checkHostPartyConfigLock
        ? Coop.checkHostPartyConfigLock({
            biomeId: c.biomeSel ? c.biomeSel.value : st.partyConfig.biomeId,
            questMode: c.modeSel ? c.modeSel.value : shownMode,
            multiplier: c.levelSel ? Number(c.levelSel.value) : rawHostLv,
          })
        : { ok: true };
      const cfgLocked = !isGuest && !postLock.ok;
      if (c.createBtn) { c.createBtn.classList.toggle('hidden', isHost); c.createBtn.disabled = st.status === 'loading' || isGuest || cfgLocked; }
      if (c.startBtn) {
        c.startBtn.disabled = !isHost || st.status === 'loading' || cfgLocked;
        c.startBtn.textContent = `${st.inGame ? '▶ Launch Stage' : '▶ Start Party Adventure!'} (${Math.max(1, st.playerCount || 1)}/${Coop.MAX_PLAYERS})`;
      }
      if (c.startNote) {
        const b = B && B.getBiome ? B.getBiome(st.partyConfig.biomeId) : null;
        const lbl = `${b ? `${b.icon} ${b.name}` : st.partyConfig.biomeId} (${Coop.formatModeLevel(st.partyConfig.questMode, st.partyConfig.multiplier)})`;
        c.startNote.textContent = cfgLocked
          ? postLock.message
          : isHost && Math.max(1, st.playerCount || 1) === 1
          ? `🗺️ Starts Mission 1 in ${lbl} solo (1/${Coop.MAX_PLAYERS}) — friends can join with code ${st.roomCode || '----'}.`
          : `🗺️ Starts a fresh Co-op Mission 1 in ${lbl}.`;
      }
      if (c.hostStatus) {
        c.hostStatus.textContent = cfgLocked
          ? postLock.message
          : (st.statusMessage || peerNote || (isGuest ? `In Room ${st.roomCode}. Leave first to host.` : 'Tap Create Room to get a 4-character code for up to 3 friends!'));
        c.hostStatus.className = `cp-status${(isErr || cfgLocked) ? ' is-err' : isHost ? ' is-ok' : ''}`;
      }

      if (c.joinBtn) {
        c.joinBtn.classList.toggle('hidden', isGuestJoined);
        c.joinBtn.disabled = isGuestConnecting || isHost;
        c.joinBtn.textContent = isGuestConnecting ? '⏳ Joining…' : '🤝 Join Room';
      }
      if (c.joinInput) { c.joinInput.disabled = isGuest || isHost; if (isGuest && st.roomCode) c.joinInput.value = st.roomCode; }
      if (c.readyBtn) {
        c.readyBtn.classList.toggle('hidden', !isGuestJoined);
        const me = st.players.find((p) => p.id === st.localId), rdy = me ? !!me.ready : !!st.localReady;
        c.readyBtn.textContent = rdy ? '✅ Ready! (Tap to Pause)' : '🙋 Tap When Ready!';
        c.readyBtn.classList.toggle('btn-green', !rdy); c.readyBtn.classList.toggle('btn-orange', rdy);
        c.readyBtn.setAttribute('aria-pressed', String(rdy));
      }
      if (c.guestLeave) {
        c.guestLeave.classList.toggle('hidden', !isGuest);
        c.guestLeave.textContent = isGuestConnecting ? '✕ Cancel' : '🚪 Leave Party';
      }
      if (c.joinStatus) {
        let msg = st.statusMessage || peerNote;
        if (isGuestJoined) {
          const b = B && B.getBiome ? B.getBiome(st.partyConfig.biomeId) : null;
          const adv = `${b ? `${b.icon} ${b.name}` : st.partyConfig.biomeId} · ${Coop.formatModeLevel(st.partyConfig.questMode, st.partyConfig.multiplier)}`;
          msg = st.inGame ? `🟢 Playing in Room ${st.roomCode} — ${adv}` : `🟢 Joined Room ${st.roomCode} (${adv}) — waiting for Host!`;
        } else if (isGuestConnecting) {
          msg = `⏳ ${st.statusMessage || `Connecting to Room ${st.roomCode}…`}`;
        } else if (!msg) msg = isHost ? `Hosting Room ${st.roomCode}. End Party first to join another room.` : 'Ask the Host for their 4-character code (letters & numbers, no I, O, 0, or 1).';
        c.joinStatus.textContent = msg;
        c.joinStatus.className = `cp-status${isErr ? ' is-err' : isGuestJoined ? ' is-ok' : ''}`;
      }

      const custom = !!(st.mathPref && st.mathPref.mode === 'custom');
      if (c.mathMatch) { c.mathMatch.classList.toggle('active', !custom); c.mathMatch.setAttribute('aria-pressed', String(!custom)); }
      if (c.mathCustom) { c.mathCustom.classList.toggle('active', custom); c.mathCustom.setAttribute('aria-pressed', String(custom)); }
      if (c.customBox) c.customBox.classList.toggle('hidden', !custom);
      let shownCustomMode = (st.mathPref && st.mathPref.questMode) || 'multiply';
      if (c.customMode && st.mathPref) shownCustomMode = fillModes(c.customMode, shownCustomMode);
      if (c.customLvl && st.mathPref) fillLevels(c.customLvl, shownCustomMode, st.mathPref.level || 1);

      renderRoster(st);
      updateCoopHud();
    }

    function updateCoopHud() {
      const Coop = getCoop();
      if (!c.hudPill || !Coop) return;
      const st = Coop.getState();
      const active = Coop.isConnected() && st.playerCount > 0;
      c.hudPill.classList.toggle('hidden', !active);
      if (!active) return;
      const lbl = `${st.playerCount}/${Coop.MAX_PLAYERS}`;
      if (c.hudCount && c.hudCount.textContent !== lbl) c.hudCount.textContent = lbl;
      const title = `Co-op Room ${st.roomCode || '----'} (${lbl} Heroes) — tap for party & Leave`;
      if (c.hudPill.title !== title) { c.hudPill.title = title; c.hudPill.setAttribute('aria-label', title); }
    }

    function openCoopModal(opts) {
      const Coop = getCoop();
      if (!Coop || !c.modal) return;
      const o = opts || {}, wasStart = ctx.isStartPageOpen && ctx.isStartPageOpen();
      ctx.closeAllOverlays();
      if (wasStart && els.startPage) els.startPage.classList.remove('hidden');
      const st = Coop.getState();
      if (st.role === 'solo') {
        const gs = ctx.getGameState && ctx.getGameState(), M = window.StarlightMath;
        Coop.setPartyConfig({
          biomeId: (gs && gs.biomeId) || (M && M.getActiveBiome ? M.getActiveBiome() : 'windmill_meadow'),
          questMode: (gs && gs.mission && gs.mission.questMode) || (M && M.getQuestMode ? M.getQuestMode() : 'multiply'),
          multiplier: (gs && gs.mission && gs.mission.multiplier) || (M && M.getActiveSession ? M.getActiveSession() : 1),
        });
      }
      if (o.joinCode && c.joinInput) c.joinInput.value = String(o.joinCode).toUpperCase().slice(0, 4);
      setTab(o.tab || (o.joinCode || st.role === 'guest' ? 'join' : 'host'));
      Coop.refreshLocalProfile();
      c.modal.classList.remove('hidden');
      renderModal();
      if (!Coop.isPeerJsLoaded()) {
        peerNote = 'Connecting to Co-op peer helper…'; renderModal();
        Coop.ensurePeerJsLoaded().then(() => { peerNote = ''; renderModal(); }).catch(() => { peerNote = 'Offline or peer helper unreachable — Solo works 100% offline!'; renderModal(); });
      }
      if (Audio && Audio.hintChime) Audio.hintChime();
      if (activeTab === 'join' && c.joinInput && !c.joinInput.disabled) c.joinInput.focus();
      else if (c.createBtn && !c.createBtn.classList.contains('hidden')) c.createBtn.focus();
    }

    function closeCoopModal() {
      if (!c.modal || c.modal.classList.contains('hidden')) return;
      c.modal.classList.add('hidden');
      ctx.holdEncountersAfterModal();
    }

    function checkJoinLinkOnBoot() {
      const Coop = getCoop();
      const code = Coop && typeof window !== 'undefined' && window.location ? Coop.parseRoomCodeFromSearch(window.location.search) : null;
      if (!code) return false;
      openCoopModal({ tab: 'join', joinCode: code });
      return true;
    }

    function bindEvents(callbacks) {
      cacheEls();
      onCoopStartCb = callbacks && callbacks.onCoopStartAdventure;
      const Coop = getCoop();
      if (!Coop) return;

      [c.startCoop, c.sessionsCoop, c.settingsCoop, c.hudPill].forEach((b) => b && b.addEventListener('click', () => openCoopModal()));
      if (c.closeBtn) c.closeBtn.addEventListener('click', closeCoopModal);
      if (c.modal) c.modal.addEventListener('click', (e) => { if (e.target === c.modal) closeCoopModal(); });

      const tabs = [c.tabHost, c.tabJoin].filter(Boolean);
      tabs.forEach((btn, idx) => {
        btn.addEventListener('click', () => { setTab(btn.dataset.coopTab); renderModal(); });
        btn.addEventListener('keydown', (e) => {
          if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(e.key)) return;
          e.preventDefault();
          const n = e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length - 1 : (idx + 1) % tabs.length;
          setTab(tabs[n].dataset.coopTab); tabs[n].focus(); renderModal();
        });
      });

      const readCfg = (clampUnlocked = true) => {
        const raw = c.biomeSel ? c.biomeSel.value : 'windmill_meadow', B = window.StarlightBiomes, M = window.StarlightMath;
        const b = B && B.getBiome ? B.getBiome(raw) : null;
        const biomeId = clampUnlocked && b && M && M.isBiomeUnlocked && !M.isBiomeUnlocked(b) ? 'windmill_meadow' : raw;
        const rawMode = c.modeSel ? c.modeSel.value : 'multiply';
        const rawLv = c.levelSel ? Number(c.levelSel.value) || 1 : 1;
        if (clampUnlocked && Coop.clampUnlockedMathConfig) {
          const safe = Coop.clampUnlockedMathConfig(rawMode, rawLv);
          return { biomeId, questMode: safe.questMode, multiplier: safe.level };
        }
        return { biomeId, questMode: rawMode, multiplier: rawLv };
      };
      if (c.createBtn) c.createBtn.addEventListener('click', async () => {
        if (Audio && Audio.unlock) Audio.unlock();
        const rawCfg = readCfg(false);
        const r = await Coop.hostRoom({ partyConfig: rawCfg, enforceLocks: true });
        if (r && !r.ok && r.error) ctx.showToast(r.error);
        if (Audio) { if (r && r.ok && Audio.hintChime) Audio.hintChime(); else if (!(r && r.ok) && Audio.wrongBonk) Audio.wrongBonk(); }
        renderModal();
      });
      if (c.copyBtn) c.copyBtn.addEventListener('click', handleCopyLink);
      if (c.hostLeave) c.hostLeave.addEventListener('click', () => { Coop.leaveParty(); ctx.showToast('🚪 Party ended — back in Solo mode!'); closeCoopModal(); });
      [c.biomeSel, c.modeSel, c.levelSel].forEach((s) => s && s.addEventListener('change', () => {
        const rawCfg = readCfg(false);
        if (Coop.checkHostPartyConfigLock) {
          const lock = Coop.checkHostPartyConfigLock(rawCfg);
          if (!lock.ok) {
            ctx.showToast(lock.message);
            if (Audio && Audio.wrongBonk) Audio.wrongBonk();
          }
        }
        if (s === c.modeSel) fillLevels(c.levelSel, s.value, Number(c.levelSel && c.levelSel.value) || 1);
        Coop.setPartyConfig(readCfg(true));
        renderModal();
      }));
      if (c.startBtn) c.startBtn.addEventListener('click', () => {
        if (Audio && Audio.unlock) Audio.unlock();
        const rawCfg = readCfg(false);
        const r = Coop.startPartyAdventure(Object.assign({}, rawCfg, { enforceLocks: true }));
        if (r && !r.ok && r.error) {
          ctx.showToast(r.error);
          if (Audio && Audio.wrongBonk) Audio.wrongBonk();
          renderModal();
        } else if (r && r.ok && Audio && Audio.levelUp) {
          Audio.levelUp();
        }
      });

      if (c.joinInput) {
        c.joinInput.addEventListener('input', () => { const v = c.joinInput.value; c.joinInput.value = (Coop.parseRoomCodeFromSearch(v) || v.toUpperCase().replace(/[^A-Z0-9]/g, '')).slice(0, 4); });
        c.joinInput.addEventListener('keydown', (e) => { if (e.key === 'Enter' && c.joinBtn && !c.joinBtn.classList.contains('hidden')) c.joinBtn.click(); });
      }
      if (c.joinBtn) c.joinBtn.addEventListener('click', async () => { if (Audio && Audio.unlock) Audio.unlock(); const r = await Coop.joinRoom(c.joinInput ? c.joinInput.value : ''); if (Audio) { if (r && r.ok && Audio.hintChime) Audio.hintChime(); else if (!(r && r.ok) && Audio.wrongBonk) Audio.wrongBonk(); } renderModal(); });
      if (c.readyBtn) c.readyBtn.addEventListener('click', () => {
        const nowReady = Coop.toggleReady();
        if (Audio && Audio.hintChime) Audio.hintChime();
        ctx.showToast(nowReady ? '✅ Ready! Waiting for Host to start!' : '⏳ Marked as Waiting.');
        renderModal();
      });
      if (c.guestLeave) c.guestLeave.addEventListener('click', () => { Coop.leaveParty(); ctx.showToast('👋 Left party — continuing solo with all your loot saved!'); closeCoopModal(); });

      const syncCustom = () => {
        const rawMode = c.customMode ? c.customMode.value : 'multiply';
        const rawLv = c.customLvl ? Number(c.customLvl.value) || 1 : 1;
        const safe = Coop.clampUnlockedMathConfig ? Coop.clampUnlockedMathConfig(rawMode, rawLv) : { questMode: rawMode, level: rawLv, clamped: false };
        if (safe.clamped) {
          ctx.showToast(`🔒 ${Coop.formatModeLevel(rawMode, rawLv)} is still locked — switched to ${Coop.formatModeLevel(safe.questMode, safe.level)}!`);
          if (Audio && Audio.wrongBonk) Audio.wrongBonk();
        }
        Coop.setMathPreference({ mode: 'custom', questMode: safe.questMode, level: safe.level });
        renderModal();
      };
      if (c.mathMatch) c.mathMatch.addEventListener('click', () => { Coop.setMathPreference({ mode: 'match_host' }); if (Audio && Audio.hintChime) Audio.hintChime(); renderModal(); });
      if (c.mathCustom) c.mathCustom.addEventListener('click', () => { syncCustom(); if (Audio && Audio.hintChime) Audio.hintChime(); });
      if (c.customMode) c.customMode.addEventListener('change', () => { fillLevels(c.customLvl, c.customMode.value, Number(c.customLvl && c.customLvl.value) || 1); syncCustom(); });
      if (c.customLvl) c.customLvl.addEventListener('change', syncCustom);

      Coop.subscribe((evt, _snap, pl) => {
        updateCoopHud();
        if (c.modal && !c.modal.classList.contains('hidden')) renderModal();
        if (evt === 'peer_joined' && pl && pl.name) { ctx.showToast(`👥 ${pl.name} joined the party!`); if (Audio && Audio.hintChime) Audio.hintChime(); }
        else if (evt === 'peer_left' && pl && pl.name) ctx.showToast(`👋 ${pl.name} left the party.`);
        else if (evt === 'host_disconnected') ctx.showToast(`🌟 ${(pl && pl.message) || Coop.HOST_ENDED_MSG}`);
        else if (evt === 'start_game' && pl) {
          if (c.modal) c.modal.classList.add('hidden');
          if (els.startPage) els.startPage.classList.add('hidden');
          if (onCoopStartCb) onCoopStartCb(pl);
        }
      });
      updateCoopHud();
    }

    return { openCoopModal, closeCoopModal, updateCoopHud, checkJoinLinkOnBoot, renderCoopModal: renderModal, bindEvents };
  };
})();
