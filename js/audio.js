/* ============================================================================
   js/audio.js — Lightweight Web Audio API Synthesizer for Kids RPG SFX
   ============================================================================ */
window.StarlightAudio = (function () {
  'use strict';

  const STORAGE_KEY = 'starlight_sound_muted';
  let ctx = null;
  let muted = false;

  try {
    muted = localStorage.getItem(STORAGE_KEY) === '1';
  } catch (_) {
    muted = false;
  }

  function ensureContext() {
    if (muted) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function unlock() {
    if (!muted) ensureContext();
  }

  function tone(freqStart, freqEnd, duration, type, gainPeak, delay = 0) {
    const ac = ensureContext();
    if (!ac) return;
    const now = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type || 'triangle';
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + Math.min(0.02, duration * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function noiseBurst(duration, gainPeak, highpassHz = 900) {
    const ac = ensureContext();
    if (!ac) return;
    const sampleCount = Math.floor(ac.sampleRate * duration);
    const buffer = ac.createBuffer(1, sampleCount, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / sampleCount);
    }
    const src = ac.createBufferSource();
    src.buffer = buffer;

    const filter = ac.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = highpassHz;

    const gain = ac.createGain();
    gain.gain.setValueAtTime(gainPeak, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ac.destination);
    src.start();
  }

  return {
    unlock,
    isMuted() {
      return muted;
    },
    setMuted(val) {
      muted = !!val;
      try {
        localStorage.setItem(STORAGE_KEY, muted ? '1' : '0');
      } catch (_) {}
      return muted;
    },
    toggleMute() {
      return this.setMuted(!muted);
    },

    swordSwing() {
      noiseBurst(0.11, 0.09, 1400);
      tone(520, 210, 0.1, 'triangle', 0.09);
    },

    hitPop() {
      tone(290, 140, 0.08, 'sine', 0.12);
    },

    boing() {
      tone(210, 560, 0.16, 'sine', 0.14);
      tone(560, 390, 0.12, 'triangle', 0.08, 0.12);
    },

    bounceLaunch() {
      tone(190, 740, 0.22, 'sine', 0.17);
      tone(523.25, 1046.5, 0.25, 'triangle', 0.12, 0.08);
      tone(783.99, 1318.5, 0.24, 'sine', 0.1, 0.16);
    },

    coin() {
      tone(987.77, 987.77, 0.07, 'sine', 0.11, 0);
      tone(1318.51, 1318.51, 0.16, 'sine', 0.12, 0.06);
    },

    apple() {
      tone(440, 660, 0.12, 'sine', 0.11);
      tone(660, 880, 0.14, 'triangle', 0.1, 0.08);
    },

    starCard() {
      const notes = [587.33, 739.99, 880, 1174.66];
      notes.forEach((n, i) => tone(n, n, 0.14, 'triangle', 0.1, i * 0.055));
    },

    skillOpen() {
      tone(392, 587.33, 0.12, 'sine', 0.09);
    },

    skillBlast(skillType) {
      if (skillType === 'heal') {
        [523.25, 659.25, 783.99, 1046.5].forEach((n, i) =>
          tone(n, n * 1.02, 0.2, 'sine', 0.11, i * 0.06)
        );
      } else if (skillType === 'bash') {
        noiseBurst(0.16, 0.15, 350);
        tone(170, 58, 0.22, 'sawtooth', 0.14);
        tone(420, 210, 0.15, 'triangle', 0.11, 0.04);
      } else {
        // Star Strike AoE
        noiseBurst(0.18, 0.12, 1200);
        tone(660, 1320, 0.16, 'triangle', 0.13);
        tone(440, 180, 0.22, 'sawtooth', 0.1, 0.05);
      }
    },

    critFanfare() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, i) => tone(n, n, 0.18, 'triangle', 0.14, i * 0.055));
    },

    wrongBonk() {
      // Gentle friendly wooden bonk — never harsh!
      tone(240, 185, 0.14, 'sine', 0.13);
      tone(195, 160, 0.16, 'triangle', 0.1, 0.1);
    },

    hintChime() {
      tone(587.33, 880, 0.15, 'sine', 0.1);
      tone(880, 1174.66, 0.18, 'triangle', 0.09, 0.08);
    },

    chestOpen() {
      [523.25, 659.25, 783.99, 987.77, 1318.51].forEach((n, i) =>
        tone(n, n, 0.2, 'triangle', 0.12, i * 0.065)
      );
    },

    bossWarning() {
      tone(146.83, 130.81, 0.26, 'sawtooth', 0.11);
      tone(130.81, 110, 0.3, 'sawtooth', 0.1, 0.22);
    },

    levelUp() {
      const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
      notes.forEach((n, i) => tone(n, n, 0.22, 'triangle', 0.13, i * 0.075));
    },
  };
})();
