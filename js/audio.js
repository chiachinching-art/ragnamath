/* ============================================================================
   js/audio.js — Punchy Kid-Friendly RPG SFX + Cozy Per-Biome Storybook BGM
   Master compressor/gain ensures crisp, audible battle SFX on phones & laptops
   ============================================================================ */
window.StarlightAudio = (function () {
  'use strict';

  const STORAGE_KEY = 'starlight_sound_muted';
  const BGM_STORAGE_KEY = 'starlight_bgm_muted';
  let ctx = null;
  let masterGain = null;
  let bgmGain = null;
  let muted = false;
  let bgmMuted = false;
  let currentBiomeId = 'windmill_meadow';
  let bgmTimer = null;
  let bgmStep = 0;

  try {
    muted = localStorage.getItem(STORAGE_KEY) === '1';
    bgmMuted = localStorage.getItem(BGM_STORAGE_KEY) === '1';
  } catch (_) {
    muted = false;
    bgmMuted = false;
  }

  // Cozy pentatonic / storybook melodies per biome (Hz, 0 = rest)
  const BIOME_MELODIES = {
    windmill_meadow: {
      tempoMs: 420,
      wave: 'triangle',
      notes: [523.25, 659.25, 783.99, 659.25, 880, 783.99, 659.25, 587.33, 523.25, 587.33, 659.25, 0, 783.99, 659.25, 587.33, 0],
      bass: [261.63, 0, 196.0, 0, 220.0, 0, 196.0, 0, 174.61, 0, 196.0, 0, 261.63, 0, 196.0, 0],
    },
    arctic_pairs: {
      tempoMs: 460,
      wave: 'sine',
      notes: [783.99, 987.77, 1174.66, 987.77, 1046.5, 987.77, 783.99, 659.25, 783.99, 880, 987.77, 0, 1174.66, 987.77, 783.99, 0],
      bass: [261.63, 0, 329.63, 0, 293.66, 0, 246.94, 0, 261.63, 0, 293.66, 0, 329.63, 0, 261.63, 0],
    },
    mushroom_forest: {
      tempoMs: 390,
      wave: 'triangle',
      notes: [440, 523.25, 659.25, 587.33, 523.25, 440, 392, 440, 523.25, 659.25, 783.99, 659.25, 587.33, 523.25, 440, 0],
      bass: [220, 0, 196, 0, 174.61, 0, 196, 0, 220, 0, 261.63, 0, 196, 0, 220, 0],
    },
    crystal_cave: {
      tempoMs: 480,
      wave: 'sine',
      notes: [659.25, 783.99, 987.77, 1318.51, 987.77, 783.99, 880, 0, 659.25, 880, 1174.66, 987.77, 783.99, 659.25, 587.33, 0],
      bass: [246.94, 0, 293.66, 0, 329.63, 0, 246.94, 0, 220, 0, 293.66, 0, 246.94, 0, 196, 0],
    },
    dragon_castle: {
      tempoMs: 360,
      wave: 'triangle',
      notes: [587.33, 587.33, 880, 783.99, 659.25, 783.99, 880, 0, 1046.5, 987.77, 880, 783.99, 659.25, 783.99, 587.33, 0],
      bass: [293.66, 0, 220, 0, 261.63, 0, 293.66, 0, 349.23, 0, 293.66, 0, 220, 0, 293.66, 0],
    },
  };

  function ensureContext() {
    if (muted && bgmMuted) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.knee.value = 18;
      comp.ratio.value = 6;
      comp.attack.value = 0.005;
      comp.release.value = 0.15;

      masterGain = ctx.createGain();
      masterGain.gain.value = 1.65;
      masterGain.connect(comp);

      bgmGain = ctx.createGain();
      bgmGain.gain.value = bgmMuted || muted ? 0.0001 : 0.095;
      bgmGain.connect(comp);

      comp.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function syncBgmGain() {
    if (!ctx || !bgmGain) return;
    const target = muted || bgmMuted ? 0.0001 : 0.095;
    bgmGain.gain.setTargetAtTime(target, ctx.currentTime, 0.08);
  }

  function startBgmLoop() {
    if (bgmTimer) return;
    const tick = () => {
      const theme = BIOME_MELODIES[currentBiomeId] || BIOME_MELODIES.windmill_meadow;
      if (!muted && !bgmMuted && ctx && ctx.state === 'running' && bgmGain && typeof document !== 'undefined' && !document.hidden) {
        const idx = bgmStep % theme.notes.length;
        const melodyFreq = theme.notes[idx];
        const bassFreq = theme.bass[idx];
        const now = ctx.currentTime;
        if (melodyFreq > 0) {
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = theme.wave || 'triangle';
          osc.frequency.setValueAtTime(melodyFreq, now);
          g.gain.setValueAtTime(0.0001, now);
          g.gain.linearRampToValueAtTime(0.32, now + 0.025);
          g.gain.exponentialRampToValueAtTime(0.0001, now + theme.tempoMs * 0.0012);
          osc.connect(g);
          g.connect(bgmGain);
          osc.start(now);
          osc.stop(now + theme.tempoMs * 0.0013);
        }
        if (bassFreq > 0) {
          const bOsc = ctx.createOscillator();
          const bg = ctx.createGain();
          bOsc.type = 'sine';
          bOsc.frequency.setValueAtTime(bassFreq, now);
          bg.gain.setValueAtTime(0.0001, now);
          bg.gain.linearRampToValueAtTime(0.24, now + 0.03);
          bg.gain.exponentialRampToValueAtTime(0.0001, now + theme.tempoMs * 0.0018);
          bOsc.connect(bg);
          bg.connect(bgmGain);
          bOsc.start(now);
          bOsc.stop(now + theme.tempoMs * 0.0019);
        }
        bgmStep += 1;
      }
      bgmTimer = setTimeout(tick, (BIOME_MELODIES[currentBiomeId] || BIOME_MELODIES.windmill_meadow).tempoMs);
    };
    bgmTimer = setTimeout(tick, 320);
  }

  function unlock() {
    if (muted && bgmMuted) return;
    ensureContext();
    syncBgmGain();
    startBgmLoop();
  }

  function setBiomeBgm(biomeId) {
    if (biomeId && BIOME_MELODIES[biomeId]) {
      currentBiomeId = biomeId;
      bgmStep = 0;
    }
  }

  function tone(freqStart, freqEnd, duration, type, gainPeak, delay = 0) {
    if (muted) return;
    const ac = ensureContext();
    if (!ac || !masterGain) return;
    const now = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type || 'triangle';
    osc.frequency.setValueAtTime(Math.max(30, freqStart), now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + Math.min(0.018, duration * 0.22));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(masterGain);
    osc.start(now);
    osc.stop(now + duration + 0.025);
  }

  function noiseBurst(duration, gainPeak, highpassHz = 900, delay = 0) {
    if (muted) return;
    const ac = ensureContext();
    if (!ac || !masterGain) return;
    const sampleCount = Math.max(1, Math.floor(ac.sampleRate * duration));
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

    const now = ac.currentTime + delay;
    const gain = ac.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(masterGain);
    src.start(now);
  }

  return {
    unlock,
    setBiomeBgm,
    isMuted() {
      return muted;
    },
    setMuted(val) {
      muted = !!val;
      try {
        localStorage.setItem(STORAGE_KEY, muted ? '1' : '0');
      } catch (_) {}
      syncBgmGain();
      return muted;
    },
    toggleMute() {
      return this.setMuted(!muted);
    },
    isBgmMuted() {
      return bgmMuted;
    },
    setBgmMuted(val) {
      bgmMuted = !!val;
      try {
        localStorage.setItem(BGM_STORAGE_KEY, bgmMuted ? '1' : '0');
      } catch (_) {}
      if (!bgmMuted && !muted) {
        ensureContext();
        startBgmLoop();
      }
      syncBgmGain();
      return bgmMuted;
    },
    toggleBgm() {
      return this.setBgmMuted(!bgmMuted);
    },

    battleStart() {
      tone(392, 523.25, 0.1, 'triangle', 0.18, 0);
      tone(523.25, 783.99, 0.16, 'triangle', 0.2, 0.08);
      noiseBurst(0.08, 0.08, 2200, 0.06);
    },

    swordSwing() {
      noiseBurst(0.14, 0.22, 1100);
      tone(680, 220, 0.12, 'triangle', 0.18);
      tone(1240, 480, 0.08, 'sine', 0.12, 0.015);
    },

    hitPop() {
      noiseBurst(0.09, 0.18, 600);
      tone(340, 110, 0.12, 'sawtooth', 0.16);
      tone(580, 860, 0.09, 'sine', 0.16, 0.02);
    },

    frostDash() {
      noiseBurst(0.18, 0.2, 2400);
      tone(880, 1760, 0.14, 'sine', 0.18, 0);
      tone(1318.5, 2093, 0.18, 'triangle', 0.14, 0.06);
    },

    whirlwind() {
      noiseBurst(0.32, 0.22, 700);
      tone(280, 740, 0.16, 'triangle', 0.18, 0);
      tone(740, 320, 0.18, 'triangle', 0.16, 0.12);
      tone(520, 1040, 0.14, 'sine', 0.14, 0.18);
    },

    prismBeam() {
      tone(523.25, 1567.98, 0.22, 'sawtooth', 0.15, 0);
      tone(1046.5, 2093, 0.24, 'sine', 0.18, 0.04);
      noiseBurst(0.2, 0.14, 2800, 0.02);
    },

    meteorCrash() {
      tone(760, 140, 0.24, 'sawtooth', 0.16, 0);
      noiseBurst(0.34, 0.28, 220, 0.14);
      tone(180, 52, 0.34, 'sawtooth', 0.22, 0.14);
      tone(440, 880, 0.2, 'triangle', 0.16, 0.2);
    },

    petAttack(kind) {
      if (kind === 'stomp') {
        noiseBurst(0.14, 0.2, 260);
        tone(160, 62, 0.18, 'triangle', 0.2);
      } else if (kind === 'heal') {
        tone(659.25, 880, 0.12, 'sine', 0.15, 0);
        tone(880, 1318.5, 0.16, 'sine', 0.16, 0.07);
      } else if (kind === 'bubble') {
        tone(420, 880, 0.1, 'sine', 0.16, 0);
        tone(560, 1120, 0.1, 'sine', 0.14, 0.06);
      } else {
        tone(740, 1280, 0.11, 'triangle', 0.15, 0);
        tone(987.77, 1480, 0.12, 'sine', 0.13, 0.05);
      }
    },

    petChirp() {
      tone(660, 1046.5, 0.09, 'sine', 0.16, 0);
      tone(880, 1318.5, 0.12, 'sine', 0.17, 0.08);
    },

    crystalChime(noteIndex) {
      const pentatonic = [523.25, 587.33, 659.25, 783.99, 880, 1046.5];
      const base = pentatonic[Math.abs(Number(noteIndex) || 0) % pentatonic.length];
      tone(base, base * 1.005, 0.32, 'sine', 0.18, 0);
      tone(base * 2, base * 2, 0.22, 'triangle', 0.09, 0.03);
    },

    torchIgnite() {
      noiseBurst(0.14, 0.16, 650, 0);
      tone(280, 560, 0.14, 'triangle', 0.14, 0.02);
      tone(560, 840, 0.16, 'sine', 0.11, 0.08);
    },

    footstep(parity) {
      // Soft natural grass/cobblestone footstep tap
      noiseBurst(0.032, 0.038, parity ? 1200 : 950);
      tone(parity ? 145 : 128, 75, 0.035, 'sine', 0.035);
    },

    answerCorrect() {
      // Bright motivating harp/chime triad!
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, i) => tone(n, n * 1.01, 0.16, 'triangle', 0.18, i * 0.05));
    },

    wrongDeiDei() {
      // Friendly comical double-tone "dei-dei!" buzzer for kids
      tone(270, 210, 0.13, 'sawtooth', 0.13, 0);
      tone(270, 210, 0.13, 'triangle', 0.14, 0);
      tone(215, 165, 0.19, 'sawtooth', 0.13, 0.15);
      tone(215, 165, 0.19, 'triangle', 0.15, 0.15);
    },

    fireworkBurst() {
      // Upward whistle -> colorful crackle pop!
      tone(420, 1320, 0.24, 'sine', 0.12, 0);
      noiseBurst(0.28, 0.22, 1600, 0.23);
      tone(987.77, 659.25, 0.16, 'triangle', 0.14, 0.24);
      tone(1318.5, 1567.98, 0.18, 'sine', 0.13, 0.3);
      noiseBurst(0.2, 0.16, 2600, 0.34);
    },

    boing() {
      tone(220, 580, 0.16, 'sine', 0.18);
      tone(580, 410, 0.12, 'triangle', 0.12, 0.12);
    },

    bounceLaunch() {
      tone(190, 740, 0.22, 'sine', 0.2);
      tone(523.25, 1046.5, 0.25, 'triangle', 0.16, 0.08);
      tone(783.99, 1318.5, 0.24, 'sine', 0.14, 0.16);
    },

    coin() {
      tone(987.77, 987.77, 0.08, 'sine', 0.16, 0);
      tone(1318.51, 1318.51, 0.18, 'sine', 0.18, 0.06);
    },

    apple() {
      tone(440, 660, 0.12, 'sine', 0.16);
      tone(660, 880, 0.14, 'triangle', 0.15, 0.08);
    },

    starCard() {
      const notes = [587.33, 739.99, 880, 1174.66];
      notes.forEach((n, i) => tone(n, n, 0.14, 'triangle', 0.15, i * 0.055));
    },

    skillOpen() {
      tone(440, 659.25, 0.13, 'triangle', 0.16);
      tone(659.25, 880, 0.14, 'sine', 0.14, 0.06);
    },

    skillBlast(skillType) {
      if (skillType === 'heal') {
        [523.25, 659.25, 783.99, 1046.5].forEach((n, i) =>
          tone(n, n * 1.02, 0.22, 'sine', 0.16, i * 0.06)
        );
      } else if (skillType === 'bash') {
        noiseBurst(0.2, 0.24, 320);
        tone(180, 56, 0.25, 'sawtooth', 0.2);
        tone(440, 220, 0.18, 'triangle', 0.16, 0.04);
      } else {
        noiseBurst(0.2, 0.2, 1100);
        tone(660, 1320, 0.18, 'triangle', 0.18);
        tone(440, 180, 0.22, 'sawtooth', 0.15, 0.05);
      }
    },

    critFanfare() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, i) => tone(n, n, 0.2, 'triangle', 0.19, i * 0.055));
    },

    wrongBonk() {
      // Route to friendly comical "dei-dei!" double-tone!
      this.wrongDeiDei();
    },

    hintChime() {
      tone(587.33, 880, 0.15, 'sine', 0.15);
      tone(880, 1174.66, 0.18, 'triangle', 0.14, 0.08);
    },

    chestOpen() {
      [523.25, 659.25, 783.99, 987.77, 1318.51].forEach((n, i) =>
        tone(n, n, 0.22, 'triangle', 0.17, i * 0.065)
      );
    },

    bossWarning() {
      tone(146.83, 130.81, 0.28, 'sawtooth', 0.18);
      tone(130.81, 110, 0.34, 'sawtooth', 0.17, 0.22);
    },

    levelUp() {
      const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
      notes.forEach((n, i) => tone(n, n, 0.24, 'triangle', 0.18, i * 0.075));
    },
  };
})();
