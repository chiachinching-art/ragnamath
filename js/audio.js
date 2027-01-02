/* ============================================================================
   js/audio.js — Playful Kid-Friendly RPG SFX + Multi-Layered Storybook BGM
   Warm per-biome arrangements, dynamic Boss energy, automatic voice ducking,
   and balanced master compression so SFX & voices pop clearly on phones
   ============================================================================ */
window.StarlightAudio = (function () {
  'use strict';

  const STORAGE_KEY = 'starlight_sound_muted';
  const BGM_STORAGE_KEY = 'starlight_bgm_muted';
  let ctx = null;
  let masterGain = null;
  let bgmGain = null;
  let bgmFilter = null;
  let sharedNoiseBuffer = null;
  let muted = false;
  let bgmMuted = false;
  let bossMode = false;
  let voiceDucking = false;
  let voiceDuckSafetyTimer = null;
  let currentBiomeId = 'windmill_meadow';
  let bgmTimer = null;
  let bgmStep = 0;
  let answerStreak = 0;
  let coinCascadeStep = 0;
  let lastCoinTs = 0;

  try {
    muted = localStorage.getItem(STORAGE_KEY) === '1';
    bgmMuted = localStorage.getItem(BGM_STORAGE_KEY) === '1';
  } catch (_) {
    muted = false;
    bgmMuted = false;
  }

  // Multi-layered storybook 2-verse (32-step A/B) arrangements per biome (Hz, 0 = rest)
  const BIOME_MELODIES = {
    windmill_meadow: {
      tempoMs: 410,
      bossTempoMs: 335,
      leadStyle: 'harp',
      notes: [
        523.25, 659.25, 783.99, 659.25, 880.0, 783.99, 659.25, 587.33,
        523.25, 587.33, 659.25, 783.99, 880.0, 659.25, 587.33, 0,
        783.99, 880.0, 1046.5, 880.0, 783.99, 659.25, 783.99, 587.33,
        659.25, 783.99, 880.0, 659.25, 587.33, 659.25, 523.25, 0,
      ],
      harmony: [
        0, 523.25, 0, 587.33, 0, 659.25, 0, 440.0,
        0, 440.0, 0, 523.25, 0, 587.33, 493.88, 0,
        0, 659.25, 0, 659.25, 0, 523.25, 0, 493.88,
        0, 523.25, 0, 440.0, 0, 493.88, 392.0, 0,
      ],
      bass: [
        261.63, 0, 196.0, 0, 220.0, 0, 196.0, 0,
        174.61, 0, 196.0, 0, 261.63, 0, 196.0, 0,
        174.61, 0, 261.63, 0, 220.0, 0, 196.0, 0,
        174.61, 0, 220.0, 0, 196.0, 0, 261.63, 0,
      ],
      chords: [
        [261.63, 329.63, 392.0], [220.0, 261.63, 329.63],
        [174.61, 220.0, 261.63], [196.0, 246.94, 293.66],
        [174.61, 220.0, 261.63], [220.0, 261.63, 329.63],
        [174.61, 220.0, 293.66], [196.0, 246.94, 392.0],
      ],
      rhythm: [
        'k', 0, 's', 0, 'k', 0, 's', 'c', 'k', 0, 's', 0, 'k', 'c', 's', 0,
        'k', 0, 's', 'c', 'k', 0, 's', 0, 'k', 0, 's', 'c', 'k', 's', 'c', 0,
      ],
    },
    arctic_pairs: {
      tempoMs: 445,
      bossTempoMs: 360,
      leadStyle: 'musicbox',
      notes: [
        783.99, 987.77, 1174.66, 987.77, 1046.5, 987.77, 783.99, 659.25,
        783.99, 880.0, 987.77, 1174.66, 1318.51, 987.77, 783.99, 0,
        1046.5, 1174.66, 1318.51, 1174.66, 987.77, 880.0, 987.77, 783.99,
        880.0, 987.77, 1046.5, 880.0, 783.99, 659.25, 783.99, 0,
      ],
      harmony: [
        523.25, 0, 659.25, 0, 587.33, 0, 493.88, 0,
        523.25, 0, 587.33, 0, 659.25, 0, 523.25, 0,
        659.25, 0, 783.99, 0, 587.33, 0, 523.25, 0,
        587.33, 0, 659.25, 0, 493.88, 0, 523.25, 0,
      ],
      bass: [
        261.63, 0, 329.63, 0, 293.66, 0, 246.94, 0,
        261.63, 0, 293.66, 0, 329.63, 0, 261.63, 0,
        220.0, 0, 261.63, 0, 246.94, 0, 293.66, 0,
        220.0, 0, 261.63, 0, 246.94, 0, 261.63, 0,
      ],
      chords: [
        [261.63, 329.63, 493.88], [293.66, 392.0, 493.88],
        [261.63, 329.63, 392.0], [246.94, 293.66, 392.0],
        [220.0, 261.63, 392.0], [246.94, 329.63, 392.0],
        [220.0, 293.66, 392.0], [246.94, 293.66, 493.88],
      ],
      rhythm: [
        'k', 0, 'c', 0, 'k', 0, 'c', 0, 'k', 0, 'c', 0, 'k', 'c', 's', 0,
        'k', 0, 'c', 's', 'k', 0, 'c', 0, 'k', 0, 'c', 's', 'k', 'c', 'c', 0,
      ],
    },
    mushroom_forest: {
      tempoMs: 385,
      bossTempoMs: 315,
      leadStyle: 'marimba',
      notes: [
        440.0, 523.25, 659.25, 587.33, 523.25, 440.0, 392.0, 440.0,
        523.25, 659.25, 783.99, 659.25, 587.33, 523.25, 440.0, 0,
        659.25, 783.99, 880.0, 783.99, 659.25, 587.33, 523.25, 587.33,
        659.25, 587.33, 523.25, 440.0, 392.0, 440.0, 523.25, 0,
      ],
      harmony: [
        0, 392.0, 0, 440.0, 0, 349.23, 0, 392.0,
        0, 440.0, 0, 523.25, 0, 392.0, 329.63, 0,
        0, 523.25, 0, 587.33, 0, 440.0, 0, 392.0,
        0, 440.0, 0, 349.23, 0, 329.63, 392.0, 0,
      ],
      bass: [
        220.0, 0, 196.0, 0, 174.61, 0, 196.0, 0,
        220.0, 0, 261.63, 0, 196.0, 0, 220.0, 0,
        261.63, 0, 220.0, 0, 174.61, 0, 196.0, 0,
        220.0, 0, 174.61, 0, 196.0, 0, 220.0, 0,
      ],
      chords: [
        [220.0, 261.63, 329.63], [174.61, 220.0, 261.63],
        [261.63, 329.63, 392.0], [196.0, 246.94, 293.66],
        [261.63, 329.63, 440.0], [174.61, 220.0, 329.63],
        [220.0, 261.63, 349.23], [196.0, 246.94, 329.63],
      ],
      rhythm: [
        'k', 's', 0, 's', 'k', 0, 's', 'c', 'k', 's', 0, 's', 'k', 0, 's', 0,
        'k', 0, 's', 's', 'k', 'c', 's', 0, 'k', 's', 0, 's', 'k', 'c', 's', 0,
      ],
    },
    crystal_cave: {
      tempoMs: 465,
      bossTempoMs: 375,
      leadStyle: 'crystal',
      notes: [
        659.25, 783.99, 987.77, 1318.51, 987.77, 783.99, 880.0, 0,
        659.25, 880.0, 1174.66, 987.77, 783.99, 659.25, 587.33, 0,
        987.77, 1174.66, 1318.51, 1174.66, 987.77, 880.0, 783.99, 0,
        880.0, 987.77, 1174.66, 987.77, 783.99, 659.25, 659.25, 0,
      ],
      harmony: [
        493.88, 0, 587.33, 0, 659.25, 0, 523.25, 0,
        440.0, 0, 587.33, 0, 493.88, 0, 392.0, 0,
        659.25, 0, 783.99, 0, 659.25, 0, 587.33, 0,
        523.25, 0, 587.33, 0, 493.88, 0, 493.88, 0,
      ],
      bass: [
        246.94, 0, 293.66, 0, 329.63, 0, 246.94, 0,
        220.0, 0, 293.66, 0, 246.94, 0, 196.0, 0,
        329.63, 0, 293.66, 0, 246.94, 0, 220.0, 0,
        261.63, 0, 293.66, 0, 246.94, 0, 246.94, 0,
      ],
      chords: [
        [246.94, 329.63, 392.0], [220.0, 293.66, 392.0],
        [220.0, 261.63, 329.63], [196.0, 246.94, 329.63],
        [246.94, 329.63, 493.88], [220.0, 293.66, 440.0],
        [261.63, 329.63, 392.0], [196.0, 246.94, 392.0],
      ],
      rhythm: [
        'k', 0, 0, 'c', 'k', 0, 'c', 0, 'k', 0, 0, 'c', 'k', 'c', 0, 0,
        'k', 0, 'c', 0, 'k', 0, 0, 'c', 'k', 0, 'c', 0, 'k', 'c', 'c', 0,
      ],
    },
    dragon_castle: {
      tempoMs: 355,
      bossTempoMs: 295,
      leadStyle: 'lute',
      notes: [
        587.33, 587.33, 880.0, 783.99, 659.25, 783.99, 880.0, 0,
        1046.5, 987.77, 880.0, 783.99, 659.25, 783.99, 587.33, 0,
        880.0, 880.0, 1174.66, 1046.5, 987.77, 880.0, 783.99, 0,
        880.0, 783.99, 659.25, 783.99, 880.0, 659.25, 587.33, 0,
      ],
      harmony: [
        440.0, 0, 587.33, 0, 523.25, 0, 587.33, 0,
        659.25, 0, 587.33, 0, 523.25, 440.0, 440.0, 0,
        587.33, 0, 783.99, 0, 659.25, 0, 587.33, 0,
        523.25, 0, 440.0, 0, 523.25, 440.0, 440.0, 0,
      ],
      bass: [
        293.66, 0, 220.0, 293.66, 261.63, 0, 293.66, 0,
        349.23, 0, 293.66, 0, 220.0, 0, 293.66, 0,
        349.23, 0, 293.66, 349.23, 261.63, 0, 220.0, 0,
        293.66, 0, 261.63, 0, 220.0, 0, 293.66, 0,
      ],
      chords: [
        [293.66, 349.23, 440.0], [261.63, 329.63, 392.0],
        [349.23, 440.0, 523.25], [220.0, 293.66, 329.63],
        [349.23, 440.0, 587.33], [261.63, 329.63, 440.0],
        [293.66, 349.23, 523.25], [220.0, 293.66, 440.0],
      ],
      rhythm: [
        'k', 0, 's', 'k', 'k', 0, 's', 0, 'k', 0, 's', 'k', 'k', 's', 'c', 0,
        'k', 's', 'k', 0, 'k', 0, 's', 'c', 'k', 0, 's', 'k', 'k', 's', 'c', 0,
      ],
    },
  };

  function buildSharedNoiseBuffer(ac) {
    if (sharedNoiseBuffer && sharedNoiseBuffer.sampleRate === ac.sampleRate) {
      return sharedNoiseBuffer;
    }
    const len = Math.max(1, Math.floor(ac.sampleRate * 0.8));
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    sharedNoiseBuffer = buf;
    return buf;
  }

  function ensureContext() {
    if (muted && bgmMuted) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -15;
      comp.knee.value = 16;
      comp.ratio.value = 5;
      comp.attack.value = 0.004;
      comp.release.value = 0.14;

      masterGain = ctx.createGain();
      masterGain.gain.value = 1.48;
      masterGain.connect(comp);

      bgmFilter = ctx.createBiquadFilter();
      bgmFilter.type = 'lowpass';
      bgmFilter.frequency.value = 3600;
      bgmFilter.Q.value = 0.7;

      bgmGain = ctx.createGain();
      bgmGain.gain.value = bgmMuted || muted ? 0.0001 : 0.135;
      bgmFilter.connect(bgmGain);
      bgmGain.connect(comp);

      comp.connect(ctx.destination);
      buildSharedNoiseBuffer(ctx);
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function syncBgmGain() {
    if (!ctx || !bgmGain) return;
    let target;
    let timeConst = 0.08;
    if (muted || bgmMuted) {
      target = 0.0001;
      timeConst = 0.05;
    } else if (voiceDucking) {
      target = 0.024;
      timeConst = 0.045;
    } else if (bossMode) {
      target = 0.152;
      timeConst = 0.16;
    } else {
      target = 0.135;
      timeConst = 0.18;
    }
    bgmGain.gain.setTargetAtTime(target, ctx.currentTime, timeConst);
    if (bgmFilter) {
      const cutoff = voiceDucking ? 1800 : bossMode ? 4400 : 3500;
      bgmFilter.frequency.setTargetAtTime(cutoff, ctx.currentTime, 0.12);
    }
  }

  function playBgmPluck(ac, dest, freq, now, dur, style, peakGain) {
    const osc = ac.createOscillator();
    const g = ac.createGain();
    const overtone = ac.createOscillator();
    const og = ac.createGain();

    if (style === 'musicbox' || style === 'crystal') {
      osc.type = 'sine';
      overtone.type = 'triangle';
      overtone.frequency.setValueAtTime(freq * 2, now);
    } else if (style === 'marimba') {
      osc.type = 'sine';
      overtone.type = 'sine';
      overtone.frequency.setValueAtTime(freq * 4, now);
    } else if (style === 'lute') {
      osc.type = 'triangle';
      overtone.type = 'sine';
      overtone.frequency.setValueAtTime(freq * 1.5, now);
    } else {
      // Warm storybook harp
      osc.type = 'triangle';
      overtone.type = 'sine';
      overtone.frequency.setValueAtTime(freq * 2, now);
    }
    osc.frequency.setValueAtTime(freq, now);

    const attack = style === 'marimba' ? 0.008 : 0.014;
    const mainDur = style === 'marimba' ? dur * 0.72 : dur * 1.25;
    const overDur = style === 'marimba' ? 0.045 : dur * 0.65;
    const overPeak = style === 'musicbox' || style === 'crystal' ? peakGain * 0.34 : peakGain * 0.22;

    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(peakGain, now + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, now + mainDur);

    og.gain.setValueAtTime(0.0001, now);
    og.gain.linearRampToValueAtTime(overPeak, now + 0.008);
    og.gain.exponentialRampToValueAtTime(0.0001, now + overDur);

    osc.connect(g);
    g.connect(dest);
    overtone.connect(og);
    og.connect(dest);

    osc.start(now);
    osc.stop(now + mainDur + 0.03);
    overtone.start(now);
    overtone.stop(now + overDur + 0.03);
  }

  function playBgmPadChord(ac, dest, chordFreqs, now, barDur, peakGain) {
    if (!Array.isArray(chordFreqs) || chordFreqs.length === 0) return;
    const perNote = peakGain / chordFreqs.length;
    for (let i = 0; i < chordFreqs.length; i++) {
      const f = chordFreqs[i];
      if (!f || f <= 0) continue;
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = i === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(f, now);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(perNote, now + Math.min(0.24, barDur * 0.22));
      g.gain.setValueAtTime(perNote * 0.86, now + barDur * 0.72);
      g.gain.exponentialRampToValueAtTime(0.0001, now + barDur * 1.06);
      osc.connect(g);
      g.connect(dest);
      osc.start(now);
      osc.stop(now + barDur * 1.08);
    }
  }

  function playBgmRhythm(ac, dest, kind, now, energized) {
    if (kind === 'k') {
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(energized ? 124 : 104, now);
      osc.frequency.exponentialRampToValueAtTime(48, now + 0.09);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(energized ? 0.22 : 0.12, now + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
      osc.connect(g);
      g.connect(dest);
      osc.start(now);
      osc.stop(now + 0.12);
    } else if (kind === 's' || kind === 'c') {
      const buf = buildSharedNoiseBuffer(ac);
      const src = ac.createBufferSource();
      src.buffer = buf;
      const flt = ac.createBiquadFilter();
      flt.type = kind === 'c' ? 'highpass' : 'bandpass';
      flt.frequency.value = kind === 'c' ? 4200 : 1900;
      flt.Q.value = kind === 'c' ? 0.8 : 2.2;
      const g = ac.createGain();
      const dur = kind === 'c' ? 0.055 : 0.045;
      const peak = (kind === 'c' ? 0.05 : 0.075) * (energized ? 1.45 : 1.0);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(peak, now + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      src.connect(flt);
      flt.connect(g);
      g.connect(dest);
      src.start(now);
      src.stop(now + dur + 0.015);
    }
  }

  function startBgmLoop() {
    if (bgmTimer) return;
    const tick = () => {
      const theme = BIOME_MELODIES[currentBiomeId] || BIOME_MELODIES.windmill_meadow;
      const stepMs = bossMode && theme.bossTempoMs ? theme.bossTempoMs : theme.tempoMs;
      const stepSec = stepMs * 0.001;
      if (!muted && !bgmMuted && ctx && ctx.state === 'running' && bgmFilter && typeof document !== 'undefined' && !document.hidden) {
        const idx = bgmStep % theme.notes.length;
        const melodyFreq = theme.notes[idx];
        const harmFreq = theme.harmony ? theme.harmony[idx] : 0;
        const bassFreq = theme.bass[idx];
        const now = ctx.currentTime;

        // 1. Warm bar-level pad chord every 4 steps
        if (idx % 4 === 0 && theme.chords && theme.chords.length > 0) {
          const chord = theme.chords[Math.floor(idx / 4) % theme.chords.length];
          playBgmPadChord(ctx, bgmFilter, chord, now, stepSec * 4, bossMode ? 0.22 : 0.17);
        }

        // 2. Storybook lead pluck (harp / music-box / marimba / crystal / lute)
        if (melodyFreq > 0) {
          playBgmPluck(ctx, bgmFilter, melodyFreq, now, stepSec, theme.leadStyle, bossMode ? 0.27 : 0.24);
          // Gentle heroic octave sparkle on strong beats during Boss battles
          if (bossMode && idx % 2 === 0) {
            playBgmPluck(ctx, bgmFilter, melodyFreq * 0.5, now + 0.01, stepSec * 0.8, 'lute', 0.11);
          }
        }

        // 3. Soft counter-harmony / arpeggio pluck
        if (harmFreq > 0) {
          playBgmPluck(ctx, bgmFilter, harmFreq, now + stepSec * 0.02, stepSec * 0.9, theme.leadStyle, bossMode ? 0.15 : 0.11);
        }

        // 4. Warm grounded bass pulse (doubled softly on off-beats during Boss battles)
        if (bassFreq > 0) {
          const bOsc = ctx.createOscillator();
          const bg = ctx.createGain();
          bOsc.type = bossMode ? 'triangle' : 'sine';
          bOsc.frequency.setValueAtTime(bassFreq, now);
          bg.gain.setValueAtTime(0.0001, now);
          bg.gain.linearRampToValueAtTime(bossMode ? 0.26 : 0.22, now + 0.02);
          bg.gain.exponentialRampToValueAtTime(0.0001, now + stepSec * 1.6);
          bOsc.connect(bg);
          bg.connect(bgmFilter);
          bOsc.start(now);
          bOsc.stop(now + stepSec * 1.68);
        } else if (bossMode && idx % 2 === 1 && theme.bass[idx - 1] > 0) {
          const bOsc = ctx.createOscillator();
          const bg = ctx.createGain();
          bOsc.type = 'sine';
          bOsc.frequency.setValueAtTime(theme.bass[idx - 1] * 1.5, now);
          bg.gain.setValueAtTime(0.0001, now);
          bg.gain.linearRampToValueAtTime(0.11, now + 0.012);
          bg.gain.exponentialRampToValueAtTime(0.0001, now + stepSec * 0.75);
          bOsc.connect(bg);
          bg.connect(bgmFilter);
          bOsc.start(now);
          bOsc.stop(now + stepSec * 0.8);
        }

        // 5. Subtle storybook rhythm pulse (livelier on Boss energy)
        const beatMark = theme.rhythm ? theme.rhythm[idx] : 0;
        if (beatMark) {
          playBgmRhythm(ctx, bgmFilter, beatMark, now, bossMode);
        } else if (bossMode && idx % 2 === 1) {
          playBgmRhythm(ctx, bgmFilter, 'c', now, true);
        }

        bgmStep += 1;
      }
      const nextTheme = BIOME_MELODIES[currentBiomeId] || BIOME_MELODIES.windmill_meadow;
      const nextDelay = bossMode && nextTheme.bossTempoMs ? nextTheme.bossTempoMs : nextTheme.tempoMs;
      bgmTimer = setTimeout(tick, nextDelay);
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

  function setBossMode(active) {
    const next = !!active;
    if (bossMode === next) return bossMode;
    bossMode = next;
    syncBgmGain();
    return bossMode;
  }

  function isBossMode() {
    return bossMode;
  }

  function setVoiceDucking(active) {
    const next = !!active;
    if (voiceDuckSafetyTimer) {
      clearTimeout(voiceDuckSafetyTimer);
      voiceDuckSafetyTimer = null;
    }
    voiceDucking = next;
    if (next) {
      voiceDuckSafetyTimer = setTimeout(() => {
        voiceDucking = false;
        voiceDuckSafetyTimer = null;
        syncBgmGain();
      }, 7500);
    }
    syncBgmGain();
    return voiceDucking;
  }

  function isVoiceDucking() {
    return voiceDucking;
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
    gain.gain.linearRampToValueAtTime(gainPeak, now + Math.min(0.016, duration * 0.2));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(masterGain);
    osc.start(now);
    osc.stop(now + duration + 0.025);
  }

  function noiseBurst(duration, gainPeak, filterHz = 900, delay = 0, filterType = 'highpass') {
    if (muted) return;
    const ac = ensureContext();
    if (!ac || !masterGain) return;
    const buf = buildSharedNoiseBuffer(ac);
    const src = ac.createBufferSource();
    src.buffer = buf;

    const filter = ac.createBiquadFilter();
    filter.type = filterType || 'highpass';
    filter.frequency.value = filterHz;
    if (filterType === 'bandpass') filter.Q.value = 1.6;

    const now = ac.currentTime + delay;
    const gain = ac.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.007);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(masterGain);
    src.start(now);
    src.stop(now + duration + 0.02);
  }

  const STREAK_SCALE = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];
  const COIN_CASCADE_SCALE = [987.77, 1108.73, 1244.51, 1318.51, 1479.98, 1661.22, 1864.66, 1975.53];

  return {
    BIOME_MELODIES,
    unlock,
    setBiomeBgm,
    setBossMode,
    isBossMode,
    setVoiceDucking,
    isVoiceDucking,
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
      tone(523.25, 783.99, 0.16, 'triangle', 0.2, 0.075);
      tone(783.99, 1046.5, 0.14, 'sine', 0.14, 0.14);
      noiseBurst(0.08, 0.09, 1800, 0.05, 'bandpass');
    },

    swordSwing() {
      // Crisp airy cartoon whoosh + lively swing arc
      noiseBurst(0.14, 0.22, 1500, 0, 'bandpass');
      tone(760, 240, 0.11, 'triangle', 0.17, 0);
      tone(1320, 520, 0.08, 'sine', 0.11, 0.015);
    },

    heroStrike(heroClass) {
      if (heroClass === 'silk_ranger') {
        // Snappy silk-ribbon twang + zip
        noiseBurst(0.11, 0.18, 2200, 0, 'bandpass');
        tone(520, 1180, 0.09, 'triangle', 0.16, 0);
        tone(1180, 740, 0.08, 'sine', 0.13, 0.03);
      } else if (heroClass === 'astral_mystic') {
        // Shimmering cosmic staff chime
        tone(880, 1318.5, 0.12, 'sine', 0.16, 0);
        tone(1174.66, 1760, 0.13, 'triangle', 0.12, 0.025);
        noiseBurst(0.08, 0.10, 2800, 0.01, 'bandpass');
      } else if (heroClass === 'sunstone_artificer') {
        // Punchy solar pop-cannon thump + bright glint
        noiseBurst(0.12, 0.20, 1100, 0, 'bandpass');
        tone(290, 120, 0.11, 'sawtooth', 0.15, 0);
        tone(784, 1175, 0.09, 'sine', 0.13, 0.025);
      } else if (heroClass === 'jade_brawler') {
        // Chunky martial-arts whoosh + resonant fist pop
        noiseBurst(0.10, 0.24, 680, 0, 'bandpass');
        tone(210, 86, 0.12, 'triangle', 0.22, 0);
        tone(420, 240, 0.08, 'sine', 0.12, 0.015);
      } else {
        // Star Knight: crisp heroic blade swipe + golden ring
        this.swordSwing();
        tone(1046.5, 1318.5, 0.07, 'sine', 0.09, 0.02);
      }
    },

    hitPop(comboStep) {
      // Chunky cartoon bonk + rising comic pop on HIT taps!
      const step = Math.max(0, Math.min(6, Number(comboStep) || 0));
      const pitchMul = 1 + step * 0.075;
      noiseBurst(0.075, 0.19, 850, 0, 'bandpass');
      tone(220 * pitchMul, 82, 0.11, 'triangle', 0.24, 0);
      tone(380 * pitchMul, 150, 0.09, 'sawtooth', 0.11, 0.006);
      tone(540 * pitchMul, 940 * pitchMul, 0.095, 'sine', 0.19, 0.018);
    },

    frostDash() {
      noiseBurst(0.18, 0.2, 2400);
      tone(880, 1760, 0.14, 'sine', 0.18, 0);
      tone(1318.5, 2093, 0.18, 'triangle', 0.14, 0.06);
    },

    whirlwind() {
      noiseBurst(0.32, 0.22, 900, 0, 'bandpass');
      tone(280, 740, 0.16, 'triangle', 0.18, 0);
      tone(740, 320, 0.18, 'triangle', 0.16, 0.12);
      tone(520, 1040, 0.14, 'sine', 0.14, 0.18);
    },

    prismBeam() {
      tone(523.25, 1567.98, 0.22, 'sawtooth', 0.14, 0);
      tone(1046.5, 2093, 0.24, 'sine', 0.18, 0.04);
      noiseBurst(0.2, 0.14, 2800, 0.02);
    },

    meteorCrash() {
      tone(760, 140, 0.24, 'sawtooth', 0.15, 0);
      noiseBurst(0.34, 0.26, 260, 0.14);
      tone(180, 52, 0.34, 'triangle', 0.24, 0.14);
      tone(440, 880, 0.2, 'triangle', 0.16, 0.2);
    },

    petAttack(kind) {
      if (kind === 'stomp') {
        noiseBurst(0.14, 0.2, 280);
        tone(170, 64, 0.18, 'triangle', 0.22);
      } else if (kind === 'heal') {
        tone(659.25, 880, 0.12, 'sine', 0.16, 0);
        tone(880, 1318.5, 0.16, 'sine', 0.17, 0.07);
      } else if (kind === 'bubble') {
        tone(420, 920, 0.1, 'sine', 0.17, 0);
        tone(560, 1180, 0.1, 'sine', 0.15, 0.06);
      } else {
        tone(740, 1280, 0.11, 'triangle', 0.16, 0);
        tone(987.77, 1480, 0.12, 'sine', 0.14, 0.05);
      }
    },

    petChirp() {
      // Cute happy companion chirp-squeak + joyful sparkle trill!
      tone(720, 1180, 0.075, 'sine', 0.17, 0);
      tone(980, 1480, 0.085, 'sine', 0.18, 0.07);
      tone(1320, 1760, 0.11, 'triangle', 0.12, 0.135);
    },

    crystalChime(noteIndex) {
      const pentatonic = [523.25, 587.33, 659.25, 783.99, 880, 1046.5];
      const base = pentatonic[Math.abs(Number(noteIndex) || 0) % pentatonic.length];
      tone(base, base * 1.005, 0.34, 'sine', 0.18, 0);
      tone(base * 2, base * 2, 0.24, 'triangle', 0.1, 0.025);
    },

    torchIgnite() {
      noiseBurst(0.14, 0.16, 750, 0, 'bandpass');
      tone(280, 560, 0.14, 'triangle', 0.15, 0.02);
      tone(560, 840, 0.16, 'sine', 0.12, 0.08);
    },

    footstep(parity) {
      noiseBurst(0.03, 0.036, parity ? 1250 : 980);
      tone(parity ? 148 : 130, 74, 0.034, 'sine', 0.034);
    },

    answerCorrect(explicitStreak) {
      // Rising musical chimes that climb joyfully with consecutive correct streaks!
      if (Number.isFinite(Number(explicitStreak)) && Number(explicitStreak) > 0) {
        answerStreak = Math.round(Number(explicitStreak));
      } else {
        answerStreak = Math.min(8, answerStreak + 1);
      }
      const rootIdx = Math.min(STREAK_SCALE.length - 4, Math.max(0, answerStreak - 1));
      const triad = [
        STREAK_SCALE[rootIdx],
        STREAK_SCALE[rootIdx + 1],
        STREAK_SCALE[rootIdx + 2],
        STREAK_SCALE[rootIdx + 3],
      ];
      triad.forEach((n, i) => {
        tone(n, n * 1.008, 0.18, 'triangle', 0.18, i * 0.048);
        tone(n * 2, n * 2, 0.12, 'sine', 0.08, i * 0.048 + 0.01);
      });
    },

    resetAnswerStreak() {
      answerStreak = 0;
    },

    wrongDeiDei() {
      answerStreak = 0;
      tone(270, 210, 0.13, 'sawtooth', 0.12, 0);
      tone(270, 210, 0.13, 'triangle', 0.14, 0);
      tone(215, 165, 0.19, 'sawtooth', 0.12, 0.15);
      tone(215, 165, 0.19, 'triangle', 0.15, 0.15);
    },

    fireworkBurst() {
      tone(420, 1320, 0.24, 'sine', 0.12, 0);
      noiseBurst(0.28, 0.22, 1600, 0.23);
      tone(987.77, 659.25, 0.16, 'triangle', 0.14, 0.24);
      tone(1318.5, 1567.98, 0.18, 'sine', 0.13, 0.3);
      noiseBurst(0.2, 0.16, 2600, 0.34);
    },

    boing() {
      // Classic bouncy cartoon spring boing!
      tone(185, 560, 0.11, 'sine', 0.2, 0);
      tone(560, 340, 0.09, 'sine', 0.16, 0.09);
      tone(340, 620, 0.14, 'triangle', 0.15, 0.16);
    },

    bounceLaunch() {
      // Big juicy jump-pad boing + sparkling upward arc!
      tone(165, 680, 0.16, 'sine', 0.22, 0);
      tone(680, 420, 0.09, 'sine', 0.15, 0.12);
      tone(420, 960, 0.22, 'triangle', 0.17, 0.18);
      tone(783.99, 1318.51, 0.22, 'sine', 0.13, 0.22);
      noiseBurst(0.14, 0.09, 2200, 0.06, 'bandpass');
    },

    coin(cascadeIndex) {
      // Sparkling rising coin-cascade clinks when collecting showers of coins!
      const nowMs = Date.now();
      let step;
      if (Number.isFinite(Number(cascadeIndex))) {
        step = Math.max(0, Math.min(COIN_CASCADE_SCALE.length - 1, Math.round(Number(cascadeIndex))));
      } else {
        if (nowMs - lastCoinTs < 550) {
          coinCascadeStep = Math.min(COIN_CASCADE_SCALE.length - 1, coinCascadeStep + 1);
        } else {
          coinCascadeStep = 0;
        }
        lastCoinTs = nowMs;
        step = coinCascadeStep;
      }
      const base = COIN_CASCADE_SCALE[step];
      tone(base, base * 1.01, 0.075, 'sine', 0.16, 0);
      tone(base * 1.335, base * 1.345, 0.17, 'sine', 0.17, 0.048);
      tone(base * 2, base * 2, 0.09, 'triangle', 0.06, 0.055);
    },

    apple() {
      tone(440, 660, 0.12, 'sine', 0.16);
      tone(660, 880, 0.14, 'triangle', 0.15, 0.08);
    },

    starCard() {
      const notes = [587.33, 739.99, 880, 1174.66];
      notes.forEach((n, i) => tone(n, n, 0.15, 'triangle', 0.16, i * 0.052));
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
        noiseBurst(0.2, 0.24, 340);
        tone(185, 56, 0.25, 'triangle', 0.24);
        tone(440, 220, 0.18, 'triangle', 0.16, 0.04);
      } else {
        noiseBurst(0.2, 0.2, 1150, 0, 'bandpass');
        tone(660, 1320, 0.18, 'triangle', 0.18);
        tone(440, 180, 0.22, 'sawtooth', 0.13, 0.05);
      }
    },

    critFanfare() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, i) => {
        tone(n, n, 0.2, 'triangle', 0.18, i * 0.052);
        tone(n * 2, n * 2, 0.14, 'sine', 0.075, i * 0.052 + 0.01);
      });
    },

    shieldBlock() {
      // Chunky, satisfying storybook shield CLANG + bright magical parry ring
      tone(165, 68, 0.19, 'triangle', 0.26, 0);
      noiseBurst(0.11, 0.20, 1450, 0, 'bandpass');
      tone(660, 990, 0.22, 'triangle', 0.20, 0.015);
      tone(1320, 1568, 0.28, 'sine', 0.14, 0.03);
      tone(1975, 1975, 0.24, 'sine', 0.08, 0.05);
    },

    finisherFanfare(isBoss) {
      // Dramatic, joyful Hero Finisher fanfare (extra grand chord for Boss KOs!)
      const notes = isBoss
        ? [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98]
        : [523.25, 659.25, 783.99, 1046.5, 1318.51];
      notes.forEach((n, i) => {
        tone(n, n * 1.005, isBoss ? 0.34 : 0.24, 'triangle', 0.18, i * 0.048);
        tone(n * 1.5, n * 1.5, 0.18, 'sine', 0.07, i * 0.048 + 0.015);
      });
      if (isBoss) {
        tone(261.63, 261.63, 0.45, 'triangle', 0.18, 0.18);
        noiseBurst(0.24, 0.14, 2400, 0.18);
      }
    },

    wrongBonk() {
      this.wrongDeiDei();
    },

    hintChime() {
      tone(587.33, 880, 0.15, 'sine', 0.15);
      tone(880, 1174.66, 0.18, 'triangle', 0.14, 0.08);
    },

    chestOpen() {
      [523.25, 659.25, 783.99, 987.77, 1318.51].forEach((n, i) => {
        tone(n, n, 0.22, 'triangle', 0.17, i * 0.062);
        tone(n * 2, n * 2, 0.12, 'sine', 0.065, i * 0.062 + 0.01);
      });
    },

    bossRoar() {
      // Dramatic, kid-friendly storybook Boss roar + heroic brass call!
      noiseBurst(0.32, 0.22, 340, 0, 'bandpass');
      tone(155, 82, 0.36, 'sawtooth', 0.14, 0);
      tone(116, 68, 0.38, 'triangle', 0.22, 0.02);
      tone(293.66, 293.66, 0.24, 'triangle', 0.15, 0.16);
      tone(440.0, 415.3, 0.32, 'triangle', 0.16, 0.28);
    },

    bossWarning() {
      this.bossRoar();
    },

    countdownTick(sec) {
      // Gentle ascending wooden-bell / marimba chime for Boss 3... 2... 1! dodge countdown
      const n = Math.max(1, Math.min(3, Math.round(Number(sec) || 1)));
      const freq = n === 3 ? 440 : n === 2 ? 554.37 : 698.46;
      const gain = n === 1 ? 0.19 : 0.15;
      tone(freq, freq * 1.01, 0.14, 'triangle', gain, 0);
      tone(freq * 2, freq * 2, 0.09, 'sine', gain * 0.45, 0.01);
    },

    levelUp() {
      const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
      notes.forEach((n, i) => {
        tone(n, n, 0.26, 'triangle', 0.18, i * 0.072);
        tone(n * 2, n * 2, 0.16, 'sine', 0.075, i * 0.072 + 0.012);
      });
    },
  };
})();
