/* ============================================================================
   js/voice.js — Kid-Friendly Voice Read-Aloud (Web Speech API)
   Reads math questions, clues & hints in English with graceful fallback when
   browser SpeechSynthesis is unavailable
   ============================================================================ */
window.StarlightVoice = (function () {
  'use strict';

  const STORAGE_KEY = 'starlight_voice_enabled_v1';
  let enabled = false;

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

  function pickBritishVoice() {
    if (!isSupported()) return null;
    try {
      if (typeof window.speechSynthesis.getVoices !== 'function') return null;
      const voices = window.speechSynthesis.getVoices() || [];
      if (!Array.isArray(voices) || voices.length === 0) return null;
      const gbExact = voices.find((v) => v && /^en[-_]GB$/i.test(String(v.lang || '')));
      if (gbExact) return gbExact;
      const gbNamed = voices.find(
        (v) => v && /^en/i.test(String(v.lang || '')) && /(british|united kingdom|uk|daniel|serena|martha|kate|arthur)/i.test(String(v.name || ''))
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

  function formatProblemForSpeech(problem) {
    if (!problem) return '';
    if (problem.subject === 'spelling') {
      return stripEmojis(problem.speechText || problem.word || '');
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
      window.speechSynthesis.speak(utt);
      return { spoken: true, text: clean, lang: utt.lang };
    } catch (_) {
      return { spoken: false, reason: 'error' };
    }
  }

  function speakSpelling(problem, opts) {
    if (!problem) return { spoken: false, reason: 'empty' };
    const phrase = stripEmojis(problem.speechText || problem.word || '');
    return speak(
      phrase,
      Object.assign(
        { force: true, lang: 'en-GB', preferBritish: true, respectMute: true, rate: 0.88, pitch: 1.05 },
        opts || {}
      )
    );
  }

  function speakSpellingConfirm(problem, opts) {
    if (!problem) return { spoken: false, reason: 'empty' };
    const phrase = stripEmojis(problem.confirmSpeech || problem.word || '');
    return speak(
      phrase,
      Object.assign(
        { force: true, lang: 'en-GB', preferBritish: true, respectMute: true, rate: 0.94, pitch: 1.08 },
        opts || {}
      )
    );
  }

  function speakSpellingClue(problem, opts) {
    if (!problem || !problem.clue) return { spoken: false, reason: 'empty' };
    return speak(
      problem.clue,
      Object.assign(
        { force: true, lang: 'en-GB', preferBritish: true, respectMute: true, rate: 0.9, pitch: 1.05 },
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
    isSupported,
    isEnabled,
    getPreference() {
      return enabled;
    },
    setEnabled,
    toggle,
    formatProblemForSpeech,
    stop,
    speak,
    speakProblem,
    speakSpelling,
    speakSpellingConfirm,
    speakSpellingClue,
    speakHint,
    pickBritishVoice,
  };
})();
