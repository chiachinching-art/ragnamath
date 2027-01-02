/* js/coop.js — Zero-Backend 4-Player Room-Code P2P Co-op Engine (Host-Authoritative, PeerJS lazy-loaded) */
window.StarlightCoop = (function () {
  'use strict';

  const MAX_PLAYERS = 4;
  const PEER_PREFIX = 'ragnamath-slm-';
  const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const TEAM_COMBO_WINDOW_MS = 6000;
  const HEAVY_MOBS = new Set(['snail', 'crystal_golem', 'stone_guardian']);
  const SEAL_BIOMES = new Set(['mushroom_forest', 'crystal_cave', 'dragon_castle']);
  const VALID_MODES = new Set(['multiply', 'divide', 'add', 'sub']);
  const ALLOWED_EMOTES = new Set(['❤️', '⭐', '👍', '🎉', '💧']);
  const ALLOWED_QUICK_PHRASES = ['Over here!', 'Nice block!', 'Team power!', 'Wait for me!', "Let's go!"];
  const ALLOWED_QUICK_PHRASE_SET = new Set(ALLOWED_QUICK_PHRASES);
  const PEERJS_URLS = [
    'https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js',
    'https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js',
  ];
  const ICE_SERVERS = [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' },
    { urls: 'stun:stun3.l.google.com:19302' },
    { urls: 'stun:stun4.l.google.com:19302' },
    { urls: 'stun:stun.cloudflare.com:3478' },
  ];
  const DEFAULT_HERO_NAMES = new Set(['Star Knight', 'Silk Ranger', 'Astral Mystic', 'Sunstone Artificer', 'Jade Brawler']);
  const DEFAULT_JOIN_RETRY_MS = 1200;
  const DEFAULT_JOIN_TIMEOUT_MS = 15000;
  const ALLOWED_PACKET_TYPES = new Set([
    'join_req', 'join_ack', 'party_state', 'player_update', 'ready_toggle',
    'start_game', 'peer_left', 'party_ended', 'error', 'hero_state',
    'thinking', 'emote', 'sticker', 'monster_hit', 'seal_break',
    'team_combo', 'team_clash', 'monster_windup', 'zone_unlock', 'skill_ripple', 'boss_sync', 'world_sync',
  ]);
  const HOST_ENDED_MSG = 'Party ended — continuing solo with all your loot saved!';
  const SAFE_ERRS = { room_full: 'Party is full (4/4)!', invalid_packet: 'Unsupported packet.', not_found: 'Room not found.' };

  let peerJsPromise = null;

  const clamp = (v, lo, hi, fb) => { const n = Number(v); return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : fb; };
  const int = (v, lo, hi, fb) => Math.round(clamp(v, lo, hi, fb));
  const str = (v, max, fb) => (typeof v === 'string' && v ? v.slice(0, max) : fb || '');
  const idStr = (v, max) => str(String(v == null ? '' : v), max || 48);
  const safe = (fn) => { try { fn(); } catch (_) {} };
  const pendingQueues = new WeakMap();
  const isConnOpen = (conn) => {
    if (!conn) return false;
    if (conn.open === false && conn.dataChannel && conn.dataChannel.readyState === 'open') {
      safe(() => { conn._open = true; });
    }
    return conn.open !== false;
  };
  const flushConn = (conn) => {
    if (!conn || !isConnOpen(conn)) return;
    const q = pendingQueues.get(conn);
    if (!q || !q.length) return;
    pendingQueues.delete(conn);
    q.forEach((p) => safe(() => conn.send(p)));
  };
  const sendTo = (conn, pkt) => {
    if (!conn || !pkt) return;
    if (isConnOpen(conn)) {
      flushConn(conn);
      safe(() => conn.send(pkt));
    } else {
      let q = pendingQueues.get(conn);
      if (!q) { q = []; pendingQueues.set(conn, q); }
      if (q.length < 16) q.push(pkt);
    }
  };

  function generateRoomCode(rngFn) {
    const rng = typeof rngFn === 'function' ? rngFn : Math.random;
    let out = '';
    for (let i = 0; i < 4; i++) out += CODE_ALPHABET[Math.floor(clamp(rng(), 0, 0.999999, 0) * CODE_ALPHABET.length)];
    return out;
  }

  function extractToken(raw) {
    const s = String(raw == null ? '' : raw).trim();
    const m = s.match(/[?&]room=([^&#]+)/i);
    return m ? decodeURIComponent(m[1]).trim() : s;
  }

  function normalizeRoomCode(input) {
    const t = extractToken(input).toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (!t) return { ok: false, code: '', error: 'Enter a 4-character Room Code.' };
    if (t.length !== 4) return { ok: false, code: t.slice(0, 4), error: 'Room Code must be 4 characters (e.g. K7M9).' };
    for (let i = 0; i < 4; i++) {
      if (CODE_ALPHABET.indexOf(t[i]) === -1) return { ok: false, code: t, error: `Character "${t[i]}" is skipped in Room Codes (no I, O, 0, 1).` };
    }
    return { ok: true, code: t, error: '' };
  }

  function peerIdForCode(code) { const r = normalizeRoomCode(code); return r.ok ? PEER_PREFIX + r.code : null; }

  function parseRoomCodeFromSearch(searchStr) {
    const raw = searchStr != null ? String(searchStr) : (typeof window !== 'undefined' && window.location ? String(window.location.search || '') : '');
    if (!raw || raw.indexOf('room=') === -1) return null;
    try {
      const qs = raw.startsWith('?') ? raw.slice(1) : raw;
      const val = typeof URLSearchParams !== 'undefined' ? new URLSearchParams(qs).get('room') : extractToken('?' + qs);
      const n = normalizeRoomCode(val);
      return n.ok ? n.code : null;
    } catch (_) { const n = normalizeRoomCode(extractToken(raw)); return n.ok ? n.code : null; }
  }

  function buildJoinLink(code, baseHref) {
    const n = normalizeRoomCode(code);
    if (!n.ok) return '';
    const href = baseHref || (typeof window !== 'undefined' && window.location ? window.location.href : 'https://chiachinching-art.github.io/ragnamath/');
    try { const u = new URL(href); u.search = `?room=${n.code}`; u.hash = ''; return u.toString(); }
    catch (_) { return `${String(href).split(/[?#]/)[0]}?room=${n.code}`; }
  }

  const isPeerJsLoaded = () => typeof window !== 'undefined' && typeof window.Peer === 'function';

  function loadScriptUrl(url) {
    return new Promise((resolve, reject) => {
      if (typeof document === 'undefined') return reject(new Error('No document available.'));
      const sc = document.createElement('script');
      sc.src = url; sc.async = true; sc.crossOrigin = 'anonymous';
      sc.onload = () => (typeof window.Peer === 'function' ? resolve(window.Peer) : reject(new Error('PeerJS missing window.Peer')));
      sc.onerror = () => { safe(() => sc.parentNode && sc.parentNode.removeChild(sc)); reject(new Error(`Failed: ${url}`)); };
      (document.head || document.documentElement).appendChild(sc);
    });
  }

  function ensurePeerJsLoaded(urlsOverride) {
    if (isPeerJsLoaded()) return Promise.resolve(window.Peer);
    if (peerJsPromise) return peerJsPromise;
    const urls = Array.isArray(urlsOverride) && urlsOverride.length ? urlsOverride : PEERJS_URLS;
    peerJsPromise = (async () => {
      let lastErr = null;
      for (let i = 0; i < urls.length; i++) { try { return await loadScriptUrl(urls[i]); } catch (e) { lastErr = e; } }
      peerJsPromise = null;
      throw lastErr || new Error('Co-op network unreachable (offline).');
    })();
    return peerJsPromise;
  }

  const resetPeerJsLoaderForTest = () => { peerJsPromise = null; };
  const sName = (n) => String(n == null ? '' : n).replace(/[\r\n\t<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 18) || 'Star Knight';
  const sMode = (m) => (VALID_MODES.has(m) ? m : 'multiply');
  const sanitizeMathPref = (p) => { const o = p && typeof p === 'object' ? p : {}; return { mode: o.mode === 'custom' ? 'custom' : 'match_host', questMode: sMode(o.questMode), level: int(o.level, 1, 10, 1) }; };
  const formatModeLevel = (m, lv) => { const n = int(lv, 1, 10, 1); return m === 'divide' ? `÷${n}` : m === 'add' ? `+Lv${n}` : m === 'sub' ? `−Lv${n}` : `×${n}`; };
  const formatMathBadge = (pref, cfg) => { const p = sanitizeMathPref(pref), c = cfg || { questMode: 'multiply', multiplier: 1 }; return p.mode === 'custom' ? `Own: ${formatModeLevel(p.questMode, p.level)}` : `Host: ${formatModeLevel(c.questMode, c.multiplier)}`; };

  function isMathLevelUnlocked(questMode, level) {
    const M = typeof window !== 'undefined' ? window.StarlightMath : null;
    if (!M) return true;
    const mode = sMode(questMode), lv = int(level, 1, 10, 1);
    if (mode === 'divide') return M.isDivisionUnlocked ? !!M.isDivisionUnlocked(lv) : true;
    if (mode === 'add' || mode === 'sub') return M.isAddSubLevelUnlocked ? !!M.isAddSubLevelUnlocked(mode, lv) : true;
    return M.isSessionUnlocked ? !!M.isSessionUnlocked(lv) : true;
  }

  function hasAnyUnlockedLevel(questMode) {
    for (let i = 1; i <= 10; i++) {
      if (isMathLevelUnlocked(questMode, i)) return true;
    }
    return false;
  }

  function clampUnlockedMathConfig(questMode, level) {
    const mode = sMode(questMode), lv = int(level, 1, 10, 1);
    if (isMathLevelUnlocked(mode, lv)) return { questMode: mode, level: lv, clamped: false };
    for (let i = lv - 1; i >= 1; i--) {
      if (isMathLevelUnlocked(mode, i)) return { questMode: mode, level: i, clamped: true };
    }
    for (let i = 1; i <= 10; i++) {
      if (isMathLevelUnlocked(mode, i)) return { questMode: mode, level: i, clamped: true };
    }
    return { questMode: 'multiply', level: 1, clamped: true };
  }

  function checkHostPartyConfigLock(cfg) {
    const c = sCfg(cfg);
    const w = typeof window !== 'undefined' ? window : {};
    const B = w.StarlightBiomes, M = w.StarlightMath;
    const biome = B && B.getBiome ? B.getBiome(c.biomeId) : null;
    if (biome && M && M.isBiomeUnlocked && !M.isBiomeUnlocked(biome)) {
      return {
        ok: false,
        reason: 'locked_biome',
        message: `🔒 ${biome.name} is still locked! Earn ${biome.unlockStars || 0}★ Mastery Stars to host it.`,
      };
    }
    if (!isMathLevelUnlocked(c.questMode, c.multiplier)) {
      const lbl = formatModeLevel(c.questMode, c.multiplier);
      const hint = c.questMode === 'divide'
        ? `Master ×${c.multiplier} first to unlock ${lbl}!`
        : `Clear ${formatModeLevel(c.questMode, Math.max(1, c.multiplier - 1))} first to unlock ${lbl}!`;
      return {
        ok: false,
        reason: 'locked_table',
        message: `🔒 ${lbl} is still locked! ${hint}`,
      };
    }
    return { ok: true };
  }

  function sCfg(raw, fb) {
    const f = fb || { biomeId: 'windmill_meadow', questMode: 'multiply', multiplier: 1 }, r = raw && typeof raw === 'object' ? raw : {};
    const B = typeof window !== 'undefined' ? window.StarlightBiomes : null;
    return {
      biomeId: typeof r.biomeId === 'string' && (!B || !B.hasBiome || B.hasBiome(r.biomeId)) ? r.biomeId : f.biomeId,
      questMode: r.questMode ? sMode(r.questMode) : f.questMode,
      multiplier: r.multiplier != null ? int(r.multiplier, 1, 10, 1) : f.multiplier,
    };
  }

  function sPlayer(raw, hostFlag) {
    const p = raw && typeof raw === 'object' ? raw : {}, c = p.cosmetics && typeof p.cosmetics === 'object' ? p.cosmetics : {}, cos = { pet: str(c.pet, 32, 'pet_dragon') };
    ['cape', 'wing', 'hat', 'sword', 'shield', 'boots', 'armour', 'sparky'].forEach((k) => { cos[k] = str(c[k], 32, 'default'); });
    const lc = p.luckyCard && typeof p.luckyCard === 'object' && p.luckyCard.id
      ? { id: idStr(p.luckyCard.id, 32), name: sName(p.luckyCard.name || p.luckyCard.id), sprite: str(p.luckyCard.sprite, 40), shiny: !!p.luckyCard.shiny, isBoss: !!p.luckyCard.isBoss }
      : null;
    return {
      id: idStr(p.id || 'player'), isHost: hostFlag != null ? !!hostFlag : !!p.isHost, name: sName(p.name), level: int(p.level, 1, 99, 1),
      heroClass: str(p.heroClass, 24, 'knight'), heroSprite: str(p.heroSprite, 40, 'hero_swordsman'), avatar: str(p.avatar, 8, '⚔️'),
      ready: !!p.ready, cosmetics: cos, cosmeticsSummary: String(p.cosmeticsSummary || '').replace(/[<>]/g, '').slice(0, 64),
      luckyCard: lc, mathPref: sanitizeMathPref(p.mathPref), thinking: !!p.thinking,
      x: clamp(p.x, 0, 1, 0.5), y: clamp(p.y, 0, 1, 0.5), facing: Number(p.facing) < 0 ? -1 : 1, moving: !!p.moving, atkTimer: clamp(p.atkTimer, 0, 1, 0),
    };
  }

  function buildLocalPlayerSnapshot(e) {
    const w = typeof window !== 'undefined' ? window : {}, save = w.StarlightStorage && w.StarlightStorage.getSave ? w.StarlightStorage.getSave() : {};
    const hero = save.hero || {}, prof = save.profile || {}, cid = prof.heroClass || 'knight';
    const cls = w.StarlightEntities && w.StarlightEntities.getHeroClass ? w.StarlightEntities.getHeroClass(cid) : null;
    const Shop = w.StarlightShop, gear = [];
    if (Shop && Shop.getEquippedItem) {
      const pet = Shop.getEquippedItem('pet'); if (pet) gear.push(`${pet.icon || '🐉'} ${pet.name.replace(' (Buddy)', '')}`);
      ['cape', 'wing'].forEach((k) => { const it = Shop.getEquippedItem(k); if (it && it.id !== 'default') gear.push(`${it.icon || '✨'} ${it.name}`); });
      const sw = Shop.getEquippedItem('sword'); if (sw && sw.id !== 'default') gear.push(`${sw.icon || '⚔️'} T${sw.tier || 1}`);
    }
    const card = w.StarlightCollection && w.StarlightCollection.getEquippedCardInfo ? w.StarlightCollection.getEquippedCardInfo() : null;
    const x = e || {};
    const rawHeroName = typeof hero.name === 'string' ? hero.name.trim() : '';
    const resolvedName = rawHeroName || ((cls && cls.name) || 'Star Knight');
    return sPlayer({
      id: x.id || 'local', isHost: !!x.isHost, name: resolvedName, level: hero.level || 1,
      heroClass: cid, heroSprite: (cls && cls.sprite) || 'hero_swordsman', avatar: prof.avatar || (cls && cls.icon) || '⚔️',
      ready: !!x.ready, cosmetics: (save.shop && save.shop.equipped) || {}, cosmeticsSummary: gear.slice(0, 3).join(' · ') || '🐉 Sparky · Starter Gear',
      luckyCard: card && card.monster ? { id: card.monster.id, name: card.monster.name, sprite: card.monster.sprite || '', shiny: !!card.shiny, isBoss: !!card.monster.isBoss } : null,
      mathPref: x.mathPref, thinking: !!x.thinking, x: x.x, y: x.y, facing: x.facing, moving: x.moving, atkTimer: x.atkTimer,
    }, x.isHost);
  }

  function sanitizePacket(r) {
    if (!r || typeof r !== 'object' || !ALLOWED_PACKET_TYPES.has(r.type)) return null;
    const t = r.type, pid = idStr(r.playerId);
    switch (t) {
      case 'join_req': return { type: t, player: sPlayer(r.player, false) };
      case 'join_ack':
      case 'party_state': {
        const o = { type: t, roomCode: normalizeRoomCode(r.roomCode).code || '', partyConfig: sCfg(r.partyConfig), players: Array.isArray(r.players) ? r.players.slice(0, MAX_PLAYERS).map((p) => sPlayer(p)) : [], inGame: !!r.inGame };
        if (t === 'join_ack') o.playerId = pid;
        return o;
      }
      case 'player_update': return { type: t, player: sPlayer(r.player) };
      case 'ready_toggle': return { type: t, playerId: pid, ready: !!r.ready };
      case 'start_game': { const c = sCfg(r); return { type: t, biomeId: c.biomeId, questMode: c.questMode, multiplier: c.multiplier, seed: Math.round(Number(r.seed) || 1), stageIndex: int(r.stageIndex, 0, 9, 0), targetZoneId: r.targetZoneId != null ? idStr(r.targetZoneId, 24) : null }; }
      case 'peer_left': return { type: t, playerId: pid, name: sName(r.name) };
      case 'party_ended': return { type: t, reason: idStr(r.reason || 'host_left', 24) };
      case 'error': { const reason = idStr(r.reason || 'unknown', 24); return { type: t, reason, message: SAFE_ERRS[reason] || 'Could not join party.' }; }
      case 'hero_state': return { type: t, playerId: pid, x: clamp(r.x, 0, 1, 0.5), y: clamp(r.y, 0, 1, 0.5), facing: Number(r.facing) < 0 ? -1 : 1, moving: !!r.moving, atkTimer: clamp(r.atkTimer, 0, 1, 0), hpPct: clamp(r.hpPct, 0, 1, 1) };
      case 'thinking': return { type: t, playerId: pid, thinking: !!r.thinking };
      case 'emote': return { type: t, playerId: pid, emoji: (ALLOWED_EMOTES.has(r.emoji) || ALLOWED_QUICK_PHRASE_SET.has(r.emoji)) ? r.emoji : '⭐' };
      case 'sticker': return { type: t, playerId: pid, stickerId: idStr(r.stickerId, 32) };
      case 'monster_hit': return { type: t, playerId: pid, monsterUid: idStr(r.monsterUid, 40), monsterType: idStr(r.monsterType, 32), isBoss: !!r.isBoss, bossPhase: int(r.bossPhase, 0, 5, 0), totalSeals: int(r.totalSeals, 1, 3, 1), coins: int(r.coins, 0, 100, 0) };
      case 'seal_break': return { type: t, monsterUid: idStr(r.monsterUid, 40), playerId: pid, bossPhase: int(r.bossPhase, 0, 5, 0), broken: int(r.broken, 1, 3, 1), total: int(r.total, 1, 3, 1), defeated: !!r.defeated, teamBreak: !!r.teamBreak, bonusCoins: r.teamBreak ? 5 : 0 };
      case 'team_combo': return { type: t, playerIds: Array.isArray(r.playerIds) ? r.playerIds.slice(0, MAX_PLAYERS).map((x) => idStr(x)) : [], bonusCoins: 5 };
      case 'team_clash': return { type: t, playerId: pid, monsterUid: idStr(r.monsterUid, 40), monsterId: idStr(r.monsterId, 32), x: clamp(r.x, 0, 1, 0.5), y: clamp(r.y, 0, 1, 0.5), bonusCoins: int(r.bonusCoins, 1, 5, 3) };
      case 'monster_windup': return { type: t, playerId: pid, monsterUid: idStr(r.monsterUid, 40), monsterId: idStr(r.monsterId, 32), duration: clamp(r.duration, 0.3, 2.0, 0.95) };
      case 'zone_unlock': return { type: t, playerId: pid, zoneId: idStr(r.zoneId, 24), stageIndex: int(r.stageIndex, 0, 9, 0) };
      case 'skill_ripple': return { type: t, playerId: pid, kind: ['heal', 'star_guard', 'silk_trap'].includes(r.kind) ? r.kind : 'heal', x: clamp(r.x, 0, 1, 0.5), y: clamp(r.y, 0, 1, 0.5) };
      case 'boss_sync': {
        const bs = { type: t, bossPhase: int(r.bossPhase, 1, 5, 1), poseState: ['idle', 'atk', 'skill'].includes(r.poseState) ? r.poseState : 'idle', summonedMinions: !!r.summonedMinions, hazards: Array.isArray(r.hazards) ? r.hazards.slice(0, 6).map((h) => ({ x: clamp(h.x, 0, 1, 0.5), y: clamp(h.y, 0, 1, 0.5), r: clamp(h.r, 0.03, 0.25, 0.08), kind: idStr(h.kind || 'quake', 20) })) : [] };
        if (r.poseDuration != null && Number.isFinite(Number(r.poseDuration))) bs.poseDuration = clamp(r.poseDuration, 0.3, 2.5, 0.9);
        return bs;
      }
      case 'world_sync': return { type: t, stageIndex: int(r.stageIndex, 0, 9, 0), phase: ['battle', 'clue', 'victory'].includes(r.phase) ? r.phase : 'battle', targetZoneId: r.targetZoneId != null ? idStr(r.targetZoneId, 24) : null };
      default: return null;
    }
  }

  function getCoopSealCount(biomeId, monsterType, isBoss, partySize) {
    const n = int(partySize, 1, MAX_PLAYERS, 1);
    return n <= 1 ? 1 : (isBoss || (SEAL_BIOMES.has(biomeId) && HEAVY_MOBS.has(monsterType))) ? (n >= 3 ? 3 : 2) : 1;
  }

  function createInstance(opts) {
    let customTransport = (opts && opts.transport) || null, peer = null, hostConn = null, localReady = false, lastComboAt = 0;
    let lastClashByUid = {};
    let lastStartPkt = null, joinRetryTimer = null, joinTimeoutTimer = null;
    const guestConns = new Map(), listeners = new Set();
    const clearJoinTimers = () => {
      if (joinRetryTimer) { clearTimeout(joinRetryTimer); joinRetryTimer = null; }
      if (joinTimeoutTimer) { clearTimeout(joinTimeoutTimer); joinTimeoutTimer = null; }
    };
    const M = typeof window !== 'undefined' ? window.StarlightMath : null;
    const st = {
      role: 'solo', status: 'idle', statusMessage: '', roomCode: null, localId: null, inGame: false,
      partyConfig: sCfg({ biomeId: M && M.getActiveBiome ? M.getActiveBiome() : 'windmill_meadow', questMode: M && M.getQuestMode ? M.getQuestMode() : 'multiply', multiplier: M && M.getActiveSession ? M.getActiveSession() : 1 }),
      mathPref: { mode: 'match_host', questMode: 'multiply', level: 1 },
      players: [], remotePlayers: {}, activeSeals: {}, recentHits: [], lastDisconnectReason: null,
    };

    const getState = () => ({
      role: st.role, status: st.status, statusMessage: st.statusMessage, roomCode: st.roomCode, localId: st.localId,
      inGame: st.inGame, localReady, partyConfig: Object.assign({}, st.partyConfig), mathPref: Object.assign({}, st.mathPref),
      players: st.players.map((p) => Object.assign({}, p, { mathPref: Object.assign({}, p.mathPref) })),
      remotePlayers: Object.assign({}, st.remotePlayers), playerCount: st.players.length, maxPlayers: MAX_PLAYERS, lastDisconnectReason: st.lastDisconnectReason,
    });
    const emit = (evt, pl) => { const snap = getState(); listeners.forEach((fn) => { try { fn(evt, snap, pl); } catch (e) { if (typeof console !== 'undefined' && console.error) console.error(e); } }); };
    const rebuildRemotes = () => { const n = {}; st.players.forEach((p) => { if (p.id !== st.localId) { const o = st.remotePlayers[p.id]; n[p.id] = o ? Object.assign({}, o, p, { x: o.x, y: o.y, facing: o.facing, moving: o.moving, atkTimer: o.atkTimer, hpPct: o.hpPct != null ? o.hpPct : p.hpPct }) : Object.assign({}, p); } }); st.remotePlayers = n; };
    const cleanup = () => { clearJoinTimers(); guestConns.forEach((c) => safe(() => c.close())); guestConns.clear(); if (hostConn) { safe(() => hostConn.close()); hostConn = null; } if (peer) { safe(() => peer.destroy()); peer = null; } };
    const resetToSolo = (status, msg, reason) => { st.role = 'solo'; lastStartPkt = null; lastClashByUid = {}; cleanup(); Object.assign(st, { role: 'solo', status: status || 'idle', statusMessage: msg || '', roomCode: null, localId: null, inGame: false, players: [], remotePlayers: {}, activeSeals: {}, recentHits: [], lastDisconnectReason: reason || null }); localReady = false; };
    const fail = (status, reason, message) => { resetToSolo(status, message, reason); emit('error', { reason, message }); return { ok: false, error: message }; };
    const broadcast = (pkt, skip) => { const p = sanitizePacket(pkt); if (p) guestConns.forEach((c, pid) => { if (!skip || pid !== skip) sendTo(c, p); }); };
    const broadcastParty = () => {
      if (st.role !== 'host') return;
      rebuildRemotes();
      st.statusMessage = st.inGame
        ? `Playing in Room ${st.roomCode} (${st.players.length}/${MAX_PLAYERS} heroes)!`
        : `Room ${st.roomCode} open! Share code or link (${st.players.length}/${MAX_PLAYERS}).`;
      broadcast({ type: 'party_state', roomCode: st.roomCode, partyConfig: st.partyConfig, players: st.players, inGame: st.inGame });
      emit('party_state');
    };

    function processHit(pkt) {
      const now = Date.now(), uid = pkt.monsterUid || 'mob';
      const sealKey = pkt.isBoss && pkt.bossPhase ? `${uid}_p${pkt.bossPhase}` : uid;
      const total = int(pkt.totalSeals || getCoopSealCount(st.partyConfig.biomeId, pkt.monsterType, pkt.isBoss, st.players.length), 1, 3, 1);
      let e = st.activeSeals[sealKey];
      if (!e || e.defeated) e = (st.activeSeals[sealKey] = { total, broken: 0, breakers: [], defeated: false });
      e.broken = Math.min(e.total, e.broken + 1);
      if (pkt.playerId && e.breakers.indexOf(pkt.playerId) === -1) e.breakers.push(pkt.playerId);
      e.defeated = e.broken >= e.total;
      const seal = sanitizePacket({ type: 'seal_break', monsterUid: uid, playerId: pkt.playerId, bossPhase: pkt.bossPhase || 0, broken: e.broken, total: e.total, defeated: e.defeated, teamBreak: e.defeated && e.breakers.length >= 2 });
      broadcast(seal); emit('seal_break', seal);
      st.recentHits = st.recentHits.filter((h) => now - h.ts <= TEAM_COMBO_WINDOW_MS);
      if (pkt.playerId) st.recentHits.push({ playerId: pkt.playerId, ts: now });
      const uniq = Array.from(new Set(st.recentHits.map((h) => h.playerId)));
      if (uniq.length >= 2 && now - lastComboAt >= 2000) {
        lastComboAt = now;
        const combo = sanitizePacket({ type: 'team_combo', playerIds: uniq, bonusCoins: 5 });
        broadcast(combo); emit('team_combo', combo);
      }
    }

    function applyGamePkt(pkt) {
      if (pkt.type === 'hero_state' && pkt.playerId && pkt.playerId !== st.localId) {
        if (st.remotePlayers[pkt.playerId]) Object.assign(st.remotePlayers[pkt.playerId], { x: pkt.x, y: pkt.y, facing: pkt.facing, moving: pkt.moving, atkTimer: pkt.atkTimer, hpPct: pkt.hpPct });
        emit('hero_state', pkt);
      } else if (pkt.type === 'thinking' && pkt.playerId) {
        const p = st.players.find((x) => x.id === pkt.playerId); if (p) p.thinking = !!pkt.thinking;
        if (st.remotePlayers[pkt.playerId]) st.remotePlayers[pkt.playerId].thinking = !!pkt.thinking;
        emit('thinking', pkt);
      } else if (['emote', 'sticker', 'seal_break', 'team_combo', 'team_clash', 'monster_windup', 'zone_unlock', 'skill_ripple', 'boss_sync', 'world_sync'].includes(pkt.type)) {
        emit(pkt.type, pkt);
      }
    }

    function onGuestData(conn, raw) {
      const pkt = sanitizePacket(raw), pid = conn.peer;
      if (!pkt) return;
      if (pkt.type === 'join_req') {
        const idx = st.players.findIndex((p) => p.id === pid);
        const isNewJoin = idx === -1;
        if (isNewJoin && st.players.length >= MAX_PLAYERS) {
          sendTo(conn, sanitizePacket({ type: 'error', reason: 'room_full' }));
          setTimeout(() => safe(() => conn.close()), 50);
          return;
        }
        const joined = Object.assign({}, pkt.player, { id: pid, isHost: false });
        if (idx >= 0) st.players[idx] = joined; else st.players.push(joined);
        guestConns.set(pid, conn); rebuildRemotes();
        sendTo(conn, sanitizePacket({ type: 'join_ack', playerId: pid, roomCode: st.roomCode, partyConfig: st.partyConfig, players: st.players, inGame: st.inGame }));
        broadcastParty();
        if (st.inGame && lastStartPkt) sendTo(conn, lastStartPkt);
        if (isNewJoin) emit('peer_joined', joined);
        return;
      }
      if (!guestConns.has(pid)) return;
      if (pkt.type === 'player_update') { const i = st.players.findIndex((p) => p.id === pid); if (i >= 0) { st.players[i] = Object.assign({}, pkt.player, { id: pid, isHost: false }); broadcastParty(); } return; }
      if (pkt.type === 'ready_toggle') { const p = st.players.find((x) => x.id === pid); if (p) { p.ready = !!pkt.ready; broadcastParty(); } return; }
      if (pkt.type === 'monster_hit') return processHit(Object.assign({}, pkt, { playerId: pid }));
      if (pkt.type === 'team_clash') {
        const uid = pkt.monsterUid || 'mob';
        const now = Date.now();
        if (now - (lastClashByUid[uid] || 0) < 2000) return;
        lastClashByUid[uid] = now;
      }
      if (pkt.type === 'zone_unlock' && lastStartPkt) { lastStartPkt = Object.assign({}, lastStartPkt, { stageIndex: pkt.stageIndex, targetZoneId: null }); }
      const stamped = Object.assign({}, pkt, { playerId: pid });
      applyGamePkt(stamped); broadcast(stamped, pid);
    }

    function onHostData(raw) {
      const pkt = sanitizePacket(raw);
      if (!pkt) return;
      if (pkt.type === 'error') return fail('error', pkt.reason || 'error', pkt.message || 'Could not join party.');
      if (pkt.type === 'join_ack' || pkt.type === 'party_state') {
        if (pkt.type === 'join_ack') st.localId = pkt.playerId || st.localId;
        st.roomCode = pkt.roomCode || st.roomCode; st.partyConfig = sCfg(pkt.partyConfig, st.partyConfig);
        st.players = pkt.players; st.inGame = !!pkt.inGame;
        if (st.status !== 'playing' || pkt.type === 'join_ack') st.status = st.inGame ? 'playing' : 'lobby';
        st.statusMessage = `Connected to Room ${st.roomCode} (${st.players.length}/${MAX_PLAYERS} players).`;
        rebuildRemotes();
        if (pkt.type === 'join_ack') emit('joined', pkt);
        return emit('party_state');
      }
      if (pkt.type === 'start_game') { st.partyConfig = sCfg(pkt, st.partyConfig); st.inGame = true; st.status = 'playing'; st.statusMessage = `Playing in Room ${st.roomCode}!`; return emit('start_game', pkt); }
      if (pkt.type === 'peer_left') { st.players = st.players.filter((p) => p.id !== pkt.playerId); rebuildRemotes(); emit('peer_left', pkt); return emit('party_state'); }
      if (pkt.type === 'party_ended') { resetToSolo('idle', HOST_ENDED_MSG, 'host_left'); return emit('host_disconnected', { reason: pkt.reason || 'host_left', message: HOST_ENDED_MSG }); }
      applyGamePkt(pkt);
    }

    async function resolvePeer(peerId) {
      if (customTransport && typeof customTransport.createPeer === 'function') return customTransport.createPeer(peerId);
      if (typeof navigator !== 'undefined' && navigator.onLine === false) throw new Error('Offline — Co-op needs Wi-Fi or internet. Solo works offline!');
      const PeerCtor = await ensurePeerJsLoaded();
      const peerOpts = { debug: 0, config: { iceServers: ICE_SERVERS } };
      return peerId ? new PeerCtor(peerId, peerOpts) : new PeerCtor(undefined, peerOpts);
    }

    async function hostRoom(hOpts) {
      const o = hOpts || {};
      if (o.enforceLocks) {
        const lock = checkHostPartyConfigLock(o.partyConfig || st.partyConfig);
        if (!lock.ok) {
          st.status = 'error';
          st.statusMessage = lock.message;
          emit('party_state');
          return { ok: false, reason: lock.reason, error: lock.message };
        }
      } cleanup(); lastStartPkt = null;
      const norm = o.roomCode ? normalizeRoomCode(o.roomCode) : { ok: true, code: generateRoomCode() };
      if (!norm.ok) return fail('error', 'invalid_code', norm.error);
      const code = norm.code, peerId = PEER_PREFIX + code;
      Object.assign(st, { role: 'host', roomCode: code, localId: peerId, inGame: false, status: 'loading', statusMessage: 'Starting party room…', partyConfig: sCfg(o.partyConfig || st.partyConfig), lastDisconnectReason: null });
      localReady = true; emit('status');
      try { peer = await resolvePeer(peerId); } catch (err) { return fail('offline', 'offline', (err && err.message) || 'Offline — could not start room.'); }
      return new Promise((resolve) => {
        let done = false; const fin = (r) => { if (!done) { done = true; resolve(r); } };
        peer.on('open', (id) => {
          st.localId = id || peerId;
          st.players = [buildLocalPlayerSnapshot({ id: st.localId, isHost: true, ready: true, mathPref: st.mathPref })];
          st.remotePlayers = {}; st.status = 'lobby';
          st.statusMessage = `Room ${code} open! Share code or link (1/${MAX_PLAYERS}).`;
          emit('hosted', { roomCode: code, peerId: st.localId }); emit('party_state');
          fin({ ok: true, roomCode: code, peerId: st.localId });
        });
        peer.on('disconnected', () => {
          if (st.role === 'host' && peer && !peer.destroyed && typeof peer.reconnect === 'function') {
            setTimeout(() => { if (st.role === 'host' && peer && !peer.destroyed) safe(() => peer.reconnect()); }, 1000);
          }
        });
        peer.on('connection', (conn) => {
          if (!conn) return;
          conn.on('open', () => flushConn(conn));
          conn.on('data', (d) => onGuestData(conn, d));
          conn.on('close', () => {
            const pid = conn.peer; if (guestConns.get(pid) !== conn) return;
            guestConns.delete(pid);
            const left = st.players.find((p) => p.id === pid);
            st.players = st.players.filter((p) => p.id !== pid); rebuildRemotes();
            if (left) { const lp = sanitizePacket({ type: 'peer_left', playerId: pid, name: left.name }); broadcast(lp); emit('peer_left', lp); }
            broadcastParty();
          });
          conn.on('error', () => safe(() => conn.close()));
        });
        peer.on('error', (err) => {
          const type = (err && err.type) || 'network', msg = type === 'unavailable-id' ? `Room ${code} is already in use — try again!` : 'Co-op network unreachable (offline or blocked).';
          if (st.status !== 'lobby' && st.status !== 'playing') fin(fail(type === 'unavailable-id' ? 'error' : 'offline', type, msg));
          else { st.statusMessage = msg; emit('error', { reason: type, message: msg }); fin({ ok: false, error: msg }); }
        });
      });
    }

    async function joinRoom(rawInput, jOpts) {
      const norm = normalizeRoomCode(rawInput);
      if (!norm.ok) return fail('error', 'invalid_code', norm.error);
      cleanup();
      const o = jOpts || {};
      const retryMs = Math.max(20, Number(o.retryMs) || DEFAULT_JOIN_RETRY_MS);
      const timeoutMs = Math.max(60, Number(o.joinTimeoutMs) || DEFAULT_JOIN_TIMEOUT_MS);
      const code = norm.code;
      Object.assign(st, { role: 'guest', roomCode: code, inGame: false, players: [], remotePlayers: {}, status: 'connecting', statusMessage: `Connecting to Room ${code}…`, lastDisconnectReason: null });
      localReady = false; emit('status');
      try { peer = await resolvePeer(undefined); } catch (err) { return fail('offline', 'offline', (err && err.message) || 'Offline — could not join room.'); }
      return new Promise((resolve) => {
        let done = false, acked = false;
        const fin = (r) => { if (!done) { done = true; clearJoinTimers(); resolve(r); } };
        const unsub = subscribe((evt, _s, pl) => {
          if (evt === 'joined') { acked = true; unsub(); fin({ ok: true, roomCode: code }); }
          else if (evt === 'error') { unsub(); fin({ ok: false, error: (pl && pl.message) || 'Could not join room.' }); }
          else if (evt === 'left') { unsub(); fin({ ok: false, error: 'Left party.' }); }
        });
        const sendJoinReq = () => {
          if (acked || done || st.role !== 'guest' || !hostConn) return;
          if (!isConnOpen(hostConn)) return;
          sendTo(hostConn, sanitizePacket({ type: 'join_req', player: buildLocalPlayerSnapshot({ id: st.localId, isHost: false, ready: localReady, mathPref: st.mathPref }) }));
        };
        const scheduleRetry = () => {
          if (acked || done || st.role !== 'guest') return;
          joinRetryTimer = setTimeout(() => {
            if (acked || done || st.role !== 'guest') return;
            sendJoinReq();
            scheduleRetry();
          }, retryMs);
        };
        joinTimeoutTimer = setTimeout(() => {
          if (!acked && !done && st.role === 'guest') {
            fail('error', 'join_timeout', `Could not connect to Room ${code} — check Wi-Fi or firewall/WebRTC settings and try again!`);
          }
        }, timeoutMs);
        peer.on('open', (id) => {
          if (done || st.role !== 'guest') return;
          st.localId = id || `guest_${Date.now()}`;
          hostConn = peer.connect(PEER_PREFIX + code, { reliable: true, serialization: 'json' });
          if (!hostConn) return fail('error', 'connect_failed', `Could not connect to Room ${code}.`);
          hostConn.on('open', () => { flushConn(hostConn); sendJoinReq(); });
          hostConn.on('data', onHostData);
          hostConn.on('iceStateChanged', (iceState) => {
            if (st.role === 'guest' && !acked && iceState === 'failed') {
              fail('error', 'ice_failed', `WebRTC connection to Room ${code} failed — check firewall or network and try again.`);
            }
          });
          hostConn.on('close', () => {
            if (st.role !== 'guest') return;
            if (!acked) fail('error', 'closed', `Could not stay connected to Room ${code}.`);
            else { resetToSolo('idle', HOST_ENDED_MSG, 'host_disconnected'); emit('host_disconnected', { reason: 'host_disconnected', message: HOST_ENDED_MSG }); }
          });
          hostConn.on('error', () => { if (st.role === 'guest') fail('error', 'conn_error', `Connection to Room ${code} dropped.`); });
          if (isConnOpen(hostConn)) sendJoinReq();
          scheduleRetry();
        });
        peer.on('error', (err) => {
          const type = (err && err.type) || 'network', msg = type === 'peer-unavailable' ? `Room ${code} not found — check the 4-character code!` : 'Co-op network unreachable (offline or blocked).';
          fail(type === 'peer-unavailable' ? 'error' : 'offline', type, msg);
        });
      });
    }

    function leaveParty() { const wasHost = st.role === 'host'; if (wasHost) broadcast({ type: 'party_ended', reason: 'host_left' }); resetToSolo('idle', '', 'local_left'); emit('left', { wasHost }); }
    function setPartyConfig(partial) { if (st.role === 'guest') return false; st.partyConfig = sCfg(Object.assign({}, st.partyConfig, partial), st.partyConfig); if (st.role === 'host') broadcastParty(); else emit('party_state'); return true; }

    function startPartyAdventure(sOpts) {
      if (st.role !== 'host') return { ok: false, error: 'Only the Host can start the party adventure.' };
      const o = sOpts || {};
      if (o.enforceLocks) {
        const lock = checkHostPartyConfigLock({
          biomeId: o.biomeId || st.partyConfig.biomeId,
          questMode: o.questMode || st.partyConfig.questMode,
          multiplier: o.multiplier != null ? o.multiplier : st.partyConfig.multiplier,
        });
        if (!lock.ok) {
          st.status = 'error';
          st.statusMessage = lock.message;
          emit('party_state');
          return { ok: false, reason: lock.reason, error: lock.message };
        }
      }
      const pkt = sanitizePacket({ type: 'start_game', biomeId: o.biomeId || st.partyConfig.biomeId, questMode: o.questMode || st.partyConfig.questMode, multiplier: o.multiplier != null ? o.multiplier : st.partyConfig.multiplier, seed: o.seed || Math.floor(Math.random() * 1e6) + 1, stageIndex: 0, targetZoneId: o.targetZoneId || null });
      st.partyConfig = sCfg(pkt, st.partyConfig); st.inGame = true; st.status = 'playing'; st.activeSeals = {}; st.recentHits = [];
      lastStartPkt = pkt;
      broadcast(pkt); broadcastParty(); emit('start_game', pkt);
      return { ok: true, packet: pkt };
    }

    function refreshLocalProfile(extra) {
      if (st.role === 'solo') return;
      if (st.role === 'guest' && st.status === 'connecting') return;
      const snap = buildLocalPlayerSnapshot(Object.assign({ id: st.localId, isHost: st.role === 'host', ready: st.role === 'host' ? true : localReady, mathPref: st.mathPref }, extra || {}));
      const idx = st.players.findIndex((p) => p.id === st.localId);
      if (idx >= 0) st.players[idx] = snap; else if (st.role === 'host') st.players.unshift(snap);
      if (st.role === 'host') broadcastParty(); else { sendTo(hostConn, sanitizePacket({ type: 'player_update', player: snap })); emit('party_state'); }
    }

    function setReady(v) {
      if (st.role === 'guest' && st.status === 'connecting') return false;
      localReady = !!v;
      if (st.role === 'guest' && hostConn) {
        const me = st.players.find((p) => p.id === st.localId); if (me) me.ready = localReady;
        sendTo(hostConn, sanitizePacket({ type: 'ready_toggle', playerId: st.localId, ready: localReady })); emit('party_state');
      } else if (st.role === 'host') refreshLocalProfile({ ready: true });
      return localReady;
    }

    function setMathPreference(pref) { st.mathPref = sanitizeMathPref(Object.assign({}, st.mathPref, pref)); if (st.role !== 'solo') refreshLocalProfile(); else emit('math_pref', st.mathPref); return Object.assign({}, st.mathPref); }
    function getEffectiveMathConfig() { return st.role === 'solo' ? null : (st.mathPref.mode === 'custom' ? { questMode: st.mathPref.questMode, level: st.mathPref.level, isCustom: true } : { questMode: st.partyConfig.questMode, level: st.partyConfig.multiplier, isCustom: false }); }

    function sendPacket(rawPkt) {
      if (st.role === 'solo') return false;
      const pkt = sanitizePacket(Object.assign({}, rawPkt, { playerId: st.localId }));
      if (!pkt) return false;
      if (pkt.type === 'team_clash') {
        const uid = pkt.monsterUid || 'mob';
        const now = Date.now();
        if (now - (lastClashByUid[uid] || 0) < 2000) return false;
        lastClashByUid[uid] = now;
      }
      if (st.role === 'host') {
        if (pkt.type === 'zone_unlock' && lastStartPkt) lastStartPkt = Object.assign({}, lastStartPkt, { stageIndex: pkt.stageIndex, targetZoneId: null });
        else if (pkt.type === 'world_sync' && lastStartPkt) lastStartPkt = Object.assign({}, lastStartPkt, { stageIndex: pkt.stageIndex, targetZoneId: pkt.targetZoneId || null });
        if (pkt.type === 'monster_hit') processHit(pkt); else broadcast(pkt);
        return true;
      }
      if (hostConn && isConnOpen(hostConn)) { sendTo(hostConn, pkt); return true; }
      return false;
    }

    function subscribe(fn) { if (typeof fn !== 'function') return () => {}; listeners.add(fn); return () => listeners.delete(fn); }

    return {
      MAX_PLAYERS, PEER_PREFIX, CODE_ALPHABET, PEERJS_URLS, ICE_SERVERS, ALLOWED_PACKET_TYPES, ALLOWED_QUICK_PHRASES, HOST_ENDED_MSG,
      generateRoomCode, normalizeRoomCode, peerIdForCode, parseRoomCodeFromSearch, buildJoinLink,
      isPeerJsLoaded, ensurePeerJsLoaded, resetPeerJsLoaderForTest, sanitizePacket, sanitizeMathPref,
      formatModeLevel, formatMathBadge, buildLocalPlayerSnapshot, getCoopSealCount,
      isMathLevelUnlocked, hasAnyUnlockedLevel, clampUnlockedMathConfig, checkHostPartyConfigLock,
      setTransport: (t) => { customTransport = t || null; }, resetTransport: () => { customTransport = null; },
      hostRoom, joinRoom, leaveParty, setPartyConfig, startPartyAdventure, refreshLocalProfile,
      setReady, toggleReady: () => setReady(!localReady), setMathPreference, getEffectiveMathConfig, sendPacket,
      sendHeroState: (h) => !!h && sendPacket({ type: 'hero_state', x: h.x, y: h.y, facing: h.facing, moving: Math.hypot(h.vx || 0, h.vy || 0) > 0.004, atkTimer: h.attackPoseTimer || h.atkPoseTimer || 0, hpPct: h.maxHp ? h.hp / h.maxHp : 1 }),
      sendThinking: (v) => { const me = st.players.find((p) => p.id === st.localId); if (me) me.thinking = !!v; return sendPacket({ type: 'thinking', thinking: !!v }); },
      sendEmote: (emoji) => sendPacket({ type: 'emote', emoji }),
      sendSticker: (stickerId) => sendPacket({ type: 'sticker', stickerId }),
      sendMonsterHit: (pl) => sendPacket(Object.assign({ type: 'monster_hit' }, pl || {})),
      sendTeamClash: (pl) => sendPacket(Object.assign({ type: 'team_clash' }, pl || {})),
      sendMonsterWindup: (pl) => sendPacket(Object.assign({ type: 'monster_windup' }, pl || {})),
      sendZoneUnlock: (zoneId, stageIndex) => sendPacket({ type: 'zone_unlock', zoneId, stageIndex }),
      sendSkillRipple: (kind, x, y) => sendPacket({ type: 'skill_ripple', kind, x, y }),
      sendBossSync: (pl) => sendPacket(Object.assign({ type: 'boss_sync' }, pl || {})),
      sendWorldSync: (pl) => sendPacket(Object.assign({ type: 'world_sync' }, pl || {})),
      subscribe,
      isHost: () => st.role === 'host', isGuest: () => st.role === 'guest',
      isInCoop: () => st.role === 'host' || st.role === 'guest',
      isConnected: () => (st.role === 'host' || st.role === 'guest') && (st.status === 'lobby' || st.status === 'playing'),
      getPlayerCount: () => st.players.length, getState, getRemotePlayers: () => Object.assign({}, st.remotePlayers),
      createInstance,
    };
  }

  return createInstance();
})();
