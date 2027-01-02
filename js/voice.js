/* ============================================================================
   js/voice.js — Kid-Friendly Voice Read-Aloud & Pre-Recorded British Spelling
   Plays warm pre-recorded British English (.mp3) clips for Spelling words and
   praise first (with automatic BGM ducking), falling back seamlessly to
   window.speechSynthesis if a clip is loading, unavailable, or reading clues.
   ============================================================================ */
window.StarlightVoice = (function () {
  'use strict';

  const STORAGE_KEY = 'starlight_voice_enabled_v1';
  const SPELLING_AUDIO_BASE = './assets/audio/spelling/';
  const CONFIRM_CLIPS = [
    'confirm_brilliant',
    'confirm_well_done',
    'confirm_fantastic',
    'confirm_great_job',
    'confirm_splendid',
  ];
  const AUDIO_CACHE_MAX = 42;

  let enabled = false;
  let playToken = 0;
  let activeAudio = null;
  let activeFallbackTimer = null;
  let activeChainTimer = null;
  let confirmCursor = 0;
  const audioCache = new Map();

  try {
    enabled = localStorage.getItem(STORAGE_KEY) === '1';
  } catch (_) {
    enabled = false;
  }

  function isSupported() {
    return (
      typeof window !== 'undefined' &&
      !!window.speechSynthesis &&
      typeof window.speechSynthesis.speak === 'function' &&
      typeof window.SpeechSynthesisUtterance === 'function'
    );
  }

  function isAudioClipSupported() {
    return typeof window !== 'undefined' && typeof window.Audio === 'function';
  }

  function isSpellingSupported() {
    return isAudioClipSupported() || isSupported();
  }

  function isEnabled() {
    return enabled && isSupported();
  }

  function setEnabled(val) {
    enabled = !!val;
    try {
      localStorage.setItem(STORAGE_KEY, enabled ? '1' : '0');
    } catch (_) {}
    if (!enabled) stop();
    return isEnabled();
  }

  function toggle() {
    return setEnabled(!enabled);
  }

  function stripEmojis(text) {
    return String(text || '')
      .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function sanitizeWordSlug(word) {
    return String(word || '')
      .trim()
      .toLowerCase()
      .replace(/[^a-z]/g, '');
  }

  function getSpellingAudioUrl(word) {
    const slug = sanitizeWordSlug(word);
    return slug ? `${SPELLING_AUDIO_BASE}${slug}.mp3` : '';
  }

  function getConfirmAudioUrl(indexOrId) {
    let id = '';
    if (typeof indexOrId === 'string' && CONFIRM_CLIPS.includes(indexOrId)) {
      id = indexOrId;
    } else if (Number.isInteger(indexOrId)) {
      id = CONFIRM_CLIPS[Math.abs(indexOrId) % CONFIRM_CLIPS.length];
    } else {
      id = CONFIRM_CLIPS[confirmCursor % CONFIRM_CLIPS.length];
      confirmCursor = (confirmCursor + 1) % CONFIRM_CLIPS.length;
    }
    return `${SPELLING_AUDIO_BASE}${id}.mp3`;
  }

  function setBgmDucking(active) {
    try {
      if (
        typeof window !== 'undefined' &&
        window.StarlightAudio &&
        typeof window.StarlightAudio.setVoiceDucking === 'function'
      ) {
        window.StarlightAudio.setVoiceDucking(!!active);
      }
    } catch (_) {}
  }

  function pickBritishVoice() {
    if (!isSupported()) return null;
    try {
      if (typeof window.speechSynthesis.getVoices !== 'function') return null;
      const voices = window.speechSynthesis.getVoices() || [];
      if (!Array.isArray(voices) || voices.length === 0) return null;
      const gbExact = voices.find((v) => v && /^en[-_]GB$/i.test(String(v.lang || '')));
      if (gbExact) return gbExact;
      const gbNamed = voices.find(
        (v) =>
          v &&
          /^en/i.test(String(v.lang || '')) &&
          /(british|united kingdom|uk|libby|sonia|daniel|serena|martha|kate|arthur)/i.test(String(v.name || ''))
      );
      if (gbNamed) return gbNamed;
      const anyEn = voices.find((v) => v && /^en/i.test(String(v.lang || '')));
      return anyEn || null;
    } catch (_) {
      return null;
    }
  }

  function isAudioMuted() {
    try {
      return !!(
        typeof window !== 'undefined' &&
        window.StarlightAudio &&
        typeof window.StarlightAudio.isMuted === 'function' &&
        window.StarlightAudio.isMuted()
      );
    } catch (_) {
      return false;
    }
  }

  function clearAudioTimers() {
    if (activeFallbackTimer) {
      clearTimeout(activeFallbackTimer);
      activeFallbackTimer = null;
    }
    if (activeChainTimer) {
      clearTimeout(activeChainTimer);
      activeChainTimer = null;
    }
  }

  function stopAudioClipOnly() {
    clearAudioTimers();
    if (activeAudio) {
      try {
        activeAudio.onended = null;
        activeAudio.onerror = null;
        activeAudio.onplaying = null;
        activeAudio.pause();
        activeAudio.currentTime = 0;
      } catch (_) {}
      activeAudio = null;
    }
  }

  function getCachedAudio(url) {
    if (!isAudioClipSupported() || !url) return null;
    let audio = audioCache.get(url);
    if (audio) {
      audioCache.delete(url);
      audioCache.set(url, audio);
      return audio;
    }
    audio = new window.Audio(url);
    audio.preload = 'auto';
    audioCache.set(url, audio);
    if (audioCache.size > AUDIO_CACHE_MAX) {
      const oldestKey = audioCache.keys().next().value;
      if (oldestKey && audioCache.get(oldestKey) !== activeAudio) {
        audioCache.delete(oldestKey);
      }
    }
    return audio;
  }

  function formatProblemForSpeech(problem) {
    if (!problem) return '';
    if (problem.subject === 'spelling') {
      return stripEmojis(problem.speechText || problem.word || '');
    }
    if (typeof problem.storyPrompt === 'string' && problem.storyPrompt.trim()) {
      return stripEmojis(problem.storyPrompt);
    }
    if (problem.a != null && problem.b != null) {
      const opWord =
        problem.op === '+'
          ? 'plus'
          : problem.op === '−' || problem.op === '-'
          ? 'minus'
          : problem.op === '÷' || problem.op === '/'
          ? 'divided by'
          : 'times';
      return `What is ${problem.a} ${opWord} ${problem.b}?`;
    }
    return stripEmojis(
      String(problem.prompt || '')
        .replace(/×/g, ' times ')
        .replace(/−/g, ' minus ')
        .replace(/\+/g, ' plus ')
        .replace(/=\s*\?/g, '')
    );
  }

  function stop() {
    playToken += 1;
    stopAudioClipOnly();
    setBgmDucking(false);
    if (!isSupported()) return false;
    try {
      window.speechSynthesis.cancel();
      return true;
    } catch (_) {
      return false;
    }
  }

  function speak(text, opts) {
    const options = opts || {};
    if (!isSupported()) {
      return { spoken: false, reason: 'unsupported' };
    }
    if (options.respectMute && isAudioMuted()) {
      return { spoken: false, reason: 'muted' };
    }
    if (!options.force && !enabled) {
      return { spoken: false, reason: 'disabled' };
    }
    const clean = stripEmojis(text);
    if (!clean) {
      return { spoken: false, reason: 'empty' };
    }

    try {
      if (!options._keepToken) {
        playToken += 1;
        stopAudioClipOnly();
      }
      const token = playToken;
      window.speechSynthesis.cancel();
      const utt = new window.SpeechSynthesisUtterance(clean);
      const wantBritish = !!options.preferBritish || /^en[-_]GB$/i.test(String(options.lang || ''));
      utt.lang = options.lang || (wantBritish ? 'en-GB' : 'en-US');
      if (wantBritish) {
        const gbVoice = pickBritishVoice();
        if (gbVoice) {
          utt.voice = gbVoice;
          if (gbVoice.lang) utt.lang = gbVoice.lang;
        }
      }
      utt.rate = typeof options.rate === 'number' ? options.rate : 0.92;
      utt.pitch = typeof options.pitch === 'number' ? options.pitch : 1.06;
      utt.volume = typeof options.volume === 'number' ? options.volume : 1.0;

      if (options.duckBgm !== false) {
        setBgmDucking(true);
        utt.onend = () => {
          if (token === playToken) setBgmDucking(false);
        };
        utt.onerror = () => {
          if (token === playToken) setBgmDucking(false);
        };
      }

      window.speechSynthesis.speak(utt);
      return { spoken: true, source: 'speechSynthesis', text: clean, lang: utt.lang };
    } catch (_) {
      setBgmDucking(false);
      return { spoken: false, reason: 'error' };
    }
  }

  function playPreRecordedClip(url, opts) {
    const o = opts || {};
    if (!isAudioClipSupported() || !url) return false;
    if (o.respectMute && isAudioMuted()) return false;

    const token = o._token != null ? o._token : ++playToken;
    stopAudioClipOnly();
    if (isSupported()) {
      try {
        window.speechSynthesis.cancel();
      } catch (_) {}
    }

    const audio = getCachedAudio(url);
    if (!audio) return false;
    activeAudio = audio;
    let settled = false;

    const triggerFallback = () => {
      if (settled || token !== playToken) return;
      settled = true;
      clearAudioTimers();
      if (activeAudio === audio) {
        try {
          audio.onended = null;
          audio.onerror = null;
          audio.onplaying = null;
          audio.pause();
        } catch (_) {}
        activeAudio = null;
      }
      if (typeof o.onFallback === 'function') {
        o.onFallback(token);
      } else {
        setBgmDucking(false);
      }
    };

    try {
      audio.currentTime = 0;
    } catch (_) {}
    audio.volume = typeof o.volume === 'number' ? o.volume : 1.0;

    setBgmDucking(true);

    audio.onplaying = () => {
      if (activeFallbackTimer) {
        clearTimeout(activeFallbackTimer);
        activeFallbackTimer = null;
      }
    };
    audio.onended = () => {
      if (settled || token !== playToken) return;
      settled = true;
      clearAudioTimers();
      if (activeAudio === audio) activeAudio = null;
      if (typeof o.onEnded === 'function') {
        o.onEnded(token);
      } else {
        setBgmDucking(false);
      }
    };
    audio.onerror = () => {
      triggerFallback();
    };

    // If clip takes too long to begin loading (e.g. offline & uncached), fall back smoothly
    if ((audio.readyState || 0) < 2 && typeof o.onFallback === 'function') {
      activeFallbackTimer = setTimeout(() => {
        if (!settled && token === playToken && audio.paused) {
          triggerFallback();
        }
      }, 1500);
    }

    try {
      const playRes = audio.play();
      if (playRes && typeof playRes.catch === 'function') {
        playRes.catch(() => {
          triggerFallback();
        });
      }
      return true;
    } catch (_) {
      triggerFallback();
      return false;
    }
  }

  function speakSpelling(problem, opts) {
    if (!problem) return { spoken: false, reason: 'empty' };
    const options = Object.assign(
      { force: true, lang: 'en-GB', preferBritish: true, respectMute: true, rate: 0.88, pitch: 1.05 },
      opts || {}
    );
    if (options.respectMute && isAudioMuted()) {
      return { spoken: false, reason: 'muted' };
    }
    const phrase = stripEmojis(problem.speechText || problem.word || '');
    const wordUrl = getSpellingAudioUrl(problem.word);

    if (wordUrl && isAudioClipSupported() && !options.forceTTS) {
      const token = ++playToken;
      const ok = playPreRecordedClip(wordUrl, {
        _token: token,
        respectMute: options.respectMute,
        volume: options.volume,
        onFallback: () => {
          if (token !== playToken) return;
          speak(phrase, Object.assign({}, options, { _keepToken: true }));
        },
      });
      if (ok) {
        return {
          spoken: true,
          source: 'audio',
          url: wordUrl,
          word: String(problem.word || '').toUpperCase(),
          text: phrase,
          lang: 'en-GB',
        };
      }
    }

    return speak(phrase, options);
  }

  function speakSpellingConfirm(problem, opts) {
    if (!problem) return { spoken: false, reason: 'empty' };
    const options = Object.assign(
      { force: true, lang: 'en-GB', preferBritish: true, respectMute: true, rate: 0.94, pitch: 1.08 },
      opts || {}
    );
    if (options.respectMute && isAudioMuted()) {
      return { spoken: false, reason: 'muted' };
    }
    const phrase = stripEmojis(problem.confirmSpeech || problem.word || '');
    const wordUrl = getSpellingAudioUrl(problem.word);

    if (wordUrl && isAudioClipSupported() && !options.forceTTS) {
      const token = ++playToken;
      const confirmUrl = getConfirmAudioUrl();
      const ok = playPreRecordedClip(confirmUrl, {
        _token: token,
        respectMute: options.respectMute,
        volume: options.volume,
        onEnded: () => {
          if (token !== playToken) return;
          activeChainTimer = setTimeout(() => {
            if (token !== playToken) return;
            playPreRecordedClip(wordUrl, {
              _token: token,
              respectMute: options.respectMute,
              volume: options.volume,
              onFallback: () => {
                if (token === playToken) setBgmDucking(false);
              },
            });
          }, 90);
        },
        onFallback: () => {
          if (token !== playToken) return;
          speak(phrase, Object.assign({}, options, { _keepToken: true }));
        },
      });
      if (ok) {
        return {
          spoken: true,
          source: 'audio',
          url: confirmUrl,
          wordUrl,
          text: phrase,
          lang: 'en-GB',
        };
      }
    }

    return speak(phrase, options);
  }

  function speakSpellingClue(problem, opts) {
    if (!problem || !problem.clue) return { spoken: false, reason: 'empty' };
    return speak(
      problem.clue,
      Object.assign(
        { force: true, lang: 'en-GB', preferBritish: true, respectMute: true, rate: 0.9, pitch: 1.05, duckBgm: true },
        opts || {}
      )
    );
  }

  const PHONICS_CHUNK_SPEECH = {
    b: 'buh', c: 'cuh', d: 'duh', f: 'fff', g: 'guh', h: 'huh',
    j: 'juh', k: 'kuh', l: 'lll', m: 'mmm', n: 'nnn', p: 'puh',
    q: 'kwuh', r: 'rrr', s: 'sss', t: 'tuh', v: 'vvv', w: 'wuh',
    x: 'ks', y: 'yuh', z: 'zzz',
    us: 'uss', un: 'uhn', ug: 'uhg', ub: 'uhb', ut: 'uht', up: 'uhp',
  };

  function speakPhonicsChunk(chunk, opts) {
    const clean = String(chunk || '').trim().toLowerCase();
    if (!clean) return { spoken: false, reason: 'empty' };
    const spokenText = PHONICS_CHUNK_SPEECH[clean] || clean;
    return speak(
      spokenText,
      Object.assign(
        { force: true, lang: 'en-GB', preferBritish: true, respectMute: true, rate: 0.82, pitch: 1.08, duckBgm: true },
        opts || {}
      )
    );
  }

  function speakProblem(problem, opts) {
    if (problem && problem.subject === 'spelling') {
      return speakSpelling(problem, opts);
    }
    const phrase = formatProblemForSpeech(problem);
    return speak(phrase, opts);
  }

  function speakHint(hint, opts) {
    if (!hint) return { spoken: false, reason: 'empty' };
    const phrase = `${hint.subtitle || ''} ${hint.footer || ''}`
      .replace(/→/g, ' equals ')
      .replace(/×/g, ' times ')
      .replace(/−/g, ' minus ');
    return speak(phrase, opts);
  }

  return {
    STORAGE_KEY,
    SPELLING_AUDIO_BASE,
    CONFIRM_CLIPS,
    isSupported,
    isAudioClipSupported,
    isSpellingSupported,
    isEnabled,
    getPreference() {
      return enabled;
    },
    setEnabled,
    toggle,
    getSpellingAudioUrl,
    getConfirmAudioUrl,
    formatProblemForSpeech,
    stop,
    speak,
    speakProblem,
    speakSpelling,
    speakSpellingConfirm,
    speakSpellingClue,
    speakPhonicsChunk,
    speakHint,
    pickBritishVoice,
  };
})();
