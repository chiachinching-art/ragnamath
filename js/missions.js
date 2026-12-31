/* ============================================================================
   js/missions.js — 10-Session Multiplier Campaign, Multi-Biome Data-Driven Waves,
   Guided 5-Stage Numbered Zones, Path Clue Progression & Owl Gatekeeper
   ============================================================================ */
window.StarlightMissions = (function () {
  'use strict';

  const MathEngine = window.StarlightMath;
  const World = window.StarlightWorld;

  const TOTAL_STAGES = 10;
  const HALF_STAGE_COUNT = 5;

  const DEFAULT_WAVE_TEMPLATES = [
    [{ type: 'acorn', count: 2 }],
    [{ type: 'turnip', count: 2 }, { type: 'acorn', count: 2 }],
    [{ type: 'bramble_boar', count: 2 }, { type: 'acorn', count: 2 }],
    [{ type: 'turnip', count: 2 }, { type: 'bramble_boar', count: 2 }],
    [{ type: 'bramble_boar', count: 1, isMiniBoss: true }, { type: 'acorn', count: 2 }, { type: 'turnip', count: 1 }],
    [{ type: 'bramble_boar', count: 3 }, { type: 'acorn', count: 1 }],
    [{ type: 'acorn', count: 2 }, { type: 'turnip', count: 2 }, { type: 'tortoise', count: 1 }],
    [{ type: 'bramble_boar', count: 2 }, { type: 'acorn', count: 2 }, { type: 'tortoise', count: 1 }],
    [{ type: 'turnip', count: 1 }, { type: 'bramble_boar', count: 2 }, { type: 'tortoise', count: 2 }],
    [{ type: 'elder_tortoise', count: 1, isBoss: true }],
  ];

  function pickOne(arr, rng) {
    const r = typeof rng === 'function' ? rng : Math.random;
    return arr[Math.floor(r() * arr.length)];
  }

  function makeRng(seed) {
    let s = (Math.abs(Math.round(Number(seed) || 0)) % 2147483647) || 1;
    return () => { s = (s * 48271) % 2147483647; return (s - 1) / 2147483646; };
  }

  function shuffle(arr, rng) {
    const r = typeof rng === 'function' ? rng : Math.random;
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      const tmp = a[i];
      a[i] = a[j];
      a[j] = tmp;
    }
    return a;
  }

  function getActiveBiomeWaves(biomeId) {
    if (typeof window !== 'undefined' && window.StarlightBiomes) {
      const b = window.StarlightBiomes.getBiome(biomeId);
      if (b && Array.isArray(b.waves) && b.waves.length >= 5) return b.waves;
    }
    const cur = World.getBiome ? World.getBiome() : null;
    if (cur && Array.isArray(cur.waves) && cur.waves.length >= 5) return cur.waves;
    return DEFAULT_WAVE_TEMPLATES;
  }

  function buildAddSubZoneNumbers(mode, level, half) {
    const info = MathEngine.getAddSubLevelInfo ? MathEngine.getAddSubLevelInfo(level) : { maxSum: 10 };
    const maxCap = mode === 'sub' ? Math.max(7, info.maxSum - 2) : Math.max(7, info.maxSum);
    const minVal = half === 2 && maxCap >= 9 ? 3 : 2;
    const candidates = [];
    for (let v = minVal; v <= maxCap; v++) candidates.push(v);
    // Pick 6 distinct escalating values across the level range (5 stages + 1 distractor)
    const picked = [];
    if (candidates.length <= 6) {
      for (let i = 0; i < 6; i++) picked.push(candidates[i] != null ? candidates[i] : i + 2);
    } else {
      const step = (candidates.length - 1) / 5;
      const used = new Set();
      for (let i = 0; i < 6; i++) {
        let idx = Math.round(i * step);
        if (half === 2 && i > 0 && i < 5 && idx + 1 < candidates.length && !used.has(candidates[idx + 1])) {
          idx += 1;
        }
        while (idx < candidates.length && used.has(candidates[idx])) idx += 1;
        while (idx > 0 && (idx >= candidates.length || used.has(candidates[idx]))) idx -= 1;
        const val = candidates[idx];
        used.add(val);
        picked.push(val);
      }
    }
    return picked;
  }

  function createMissionState(multiplier, biomeId, questMode, opts) {
    const m = Math.max(1, Math.min(10, Math.round(multiplier || 1)));
    const mode = ['divide', 'add', 'sub'].includes(questMode) ? questMode : 'multiply';
    const isAddSub = mode === 'add' || mode === 'sub';
    const sessionInfo = isAddSub && MathEngine.getAddSubLevelInfo
      ? MathEngine.getAddSubLevelInfo(m)
      : MathEngine.getSessionInfo(m);
    const activeBiome =
      biomeId && typeof window !== 'undefined' && window.StarlightBiomes
        ? window.StarlightBiomes.getBiome(biomeId)
        : World.getBiome
        ? World.getBiome()
        : null;
    const resolvedBiomeId = activeBiome ? activeBiome.id : 'windmill_meadow';

    const seedVal = opts && opts.seed != null ? opts.seed : null;
    const zoneRng = seedVal != null ? makeRng(seedVal) : Math.random;

    const stageFactors = [
      1,
      pickOne([2, 3], zoneRng),
      pickOne([4, 5], zoneRng),
      pickOne([6, 7], zoneRng),
      pickOne([8, 9], zoneRng),
    ];
    const used = new Set(stageFactors);
    const distractorPool = [2, 3, 4, 5, 6, 7, 8, 9, 10].filter((f) => !used.has(f));
    const distractorFactor = pickOne(distractorPool, zoneRng);
    const addSubNumbers = isAddSub ? buildAddSubZoneNumbers(mode, m, 1) : null;

    const anchors =
      activeBiome && Array.isArray(activeBiome.missionZones)
        ? activeBiome.missionZones
        : World.MISSION_ZONES;
    const restAnchors = shuffle(anchors.slice(1), zoneRng);
    // Keep Mission 5 (Mid-Map Mini-Boss arena) off extreme edge Zone F so it sits in a clear central arena
    if (restAnchors.length >= 4 && restAnchors[3] && restAnchors[3].id === 'F') {
      const tmp = restAnchors[3];
      restAnchors[3] = restAnchors[2];
      restAnchors[2] = tmp;
    }

    const zones = [];
    zones.push({
      id: anchors[0].id,
      name: anchors[0].name,
      x: anchors[0].x,
      y: anchors[0].y,
      radius: anchors[0].radius,
      factor: isAddSub ? addSubNumbers[0] : stageFactors[0],
      number: isAddSub ? addSubNumbers[0] : mode === 'divide' ? stageFactors[0] : m * stageFactors[0],
      stageIndex: 0,
      state: 'active',
    });

    for (let s = 1; s < HALF_STAGE_COUNT; s++) {
      const a = restAnchors[s - 1];
      zones.push({
        id: a.id,
        name: a.name,
        x: a.x,
        y: a.y,
        radius: a.radius,
        factor: isAddSub ? addSubNumbers[s] : stageFactors[s],
        number: isAddSub ? addSubNumbers[s] : mode === 'divide' ? stageFactors[s] : m * stageFactors[s],
        stageIndex: s,
        state: 'locked',
      });
    }

    const extra = restAnchors[4];
    zones.push({
      id: extra.id,
      name: extra.name,
      x: extra.x,
      y: extra.y,
      radius: extra.radius,
      factor: isAddSub ? addSubNumbers[5] : distractorFactor,
      number: isAddSub ? addSubNumbers[5] : mode === 'divide' ? distractorFactor : m * distractorFactor,
      stageIndex: -1,
      state: 'locked',
    });

    return {
      multiplier: m,
      questMode: mode,
      biomeId: resolvedBiomeId,
      sessionInfo,
      seed: seedVal,
      half: 1,
      stageIndex: 0,
      totalStages: TOTAL_STAGES,
      phase: 'battle',
      zones,
      activeZoneId: zones[0].id,
      activeClue: null,
      targetZoneId: null,
      retries: 0,
      factsMastered: [],
      owlBlock: null,
      owlCooldown: 0,
      completion: null,
    };
  }

  function refreshZonesForHalfTwo(mission) {
    if (!mission || !Array.isArray(mission.zones) || mission.zones.length < 6) return;
    const m = mission.multiplier || 1;
    const mode = mission.questMode || 'multiply';
    const isAddSub = mode === 'add' || mode === 'sub';
    const rng = mission.seed != null ? makeRng(mission.seed + 5003) : Math.random;

    const half2Factors = [
      pickOne([2, 3], rng),
      pickOne([4, 5], rng),
      pickOne([6, 7], rng),
      8,
      pickOne([9, 10], rng),
    ];
    const used = new Set(half2Factors);
    const distractorPool = [1, 2, 3, 4, 5, 6, 7, 9, 10].filter((f) => !used.has(f));
    const distractorFactor = pickOne(distractorPool, rng);
    const addSubNumbers = isAddSub ? buildAddSubZoneNumbers(mode, m, 2) : null;

    // Keep the clearing the hero is currently standing in as cleared/non-target so they walk to a fresh clearing
    const curId = mission.activeZoneId || mission.zones[0].id;
    const anchorZone = mission.zones.find((z) => z.id === curId) || mission.zones[0];
    const otherZones = shuffle(mission.zones.filter((z) => z.id !== anchorZone.id), rng);

    // Keep Mission 10 (Final Boss, stageIndex 9) off extreme edge Zone F
    if (otherZones.length >= 5 && otherZones[4] && otherZones[4].id === 'F') {
      const tmp = otherZones[4];
      otherZones[4] = otherZones[3];
      otherZones[3] = tmp;
    }

    anchorZone.stageIndex = -1;
    anchorZone.state = 'cleared';
    anchorZone.factor = isAddSub ? addSubNumbers[5] : distractorFactor;
    anchorZone.number = isAddSub ? addSubNumbers[5] : mode === 'divide' ? distractorFactor : m * distractorFactor;

    for (let i = 0; i < HALF_STAGE_COUNT; i++) {
      const z = otherZones[i];
      if (!z) continue;
      z.stageIndex = HALF_STAGE_COUNT + i; // 5..9
      z.state = 'locked';
      z.factor = isAddSub ? addSubNumbers[i] : half2Factors[i];
      z.number = isAddSub ? addSubNumbers[i] : mode === 'divide' ? half2Factors[i] : m * half2Factors[i];
    }

    mission.half = 2;
  }

  function getWaveTemplate(stageIndex, biomeId) {
    const waves = getActiveBiomeWaves(biomeId);
    return waves[Math.max(0, Math.min(waves.length - 1, stageIndex))];
  }

  function getActiveZone(mission) {
    if (!mission) return null;
    return mission.zones.find((z) => z.id === mission.activeZoneId) || null;
  }

  function onSquadCleared(mission) {
    if (!mission || mission.phase !== 'battle') return { phase: mission ? mission.phase : 'none' };

    const curZone = getActiveZone(mission);
    if (curZone) {
      curZone.state = 'cleared';
      if (mission.questMode === 'divide') {
        mission.factsMastered.push(`${mission.multiplier * curZone.factor} ÷ ${mission.multiplier} = ${curZone.factor}`);
      } else if (mission.questMode === 'add' || mission.questMode === 'sub') {
        const sym = mission.questMode === 'add' ? '+' : '−';
        mission.factsMastered.push(`${sym} Lv ${mission.multiplier} · Signpost #${curZone.number}`);
      } else {
        mission.factsMastered.push(`${mission.multiplier} × ${curZone.factor} = ${curZone.number}`);
      }
    }

    if (mission.stageIndex >= mission.totalStages - 1) {
      mission.phase = 'victory';
      mission.activeClue = null;
      mission.targetZoneId = null;
      mission.completion =
        (mission.questMode === 'add' || mission.questMode === 'sub') && MathEngine.completeAddSubSession
          ? MathEngine.completeAddSubSession(mission.questMode, mission.multiplier, mission.retries)
          : MathEngine.completeSession(mission.multiplier, mission.retries);
      return {
        phase: 'victory',
        completion: mission.completion,
        factsMastered: mission.factsMastered.slice(),
      };
    }

    const nextStage = mission.stageIndex + 1;
    let halfTransition = false;
    if (nextStage === HALF_STAGE_COUNT && (mission.half || 1) < 2) {
      refreshZonesForHalfTwo(mission);
      halfTransition = true;
    }

    const nextZone = mission.zones.find((z) => z.stageIndex === nextStage);
    const clue =
      (mission.questMode === 'add' || mission.questMode === 'sub') && MathEngine.generateAddSubProblem
        ? MathEngine.generateAddSubProblem(mission.questMode, mission.multiplier, nextZone.number)
        : mission.questMode === 'divide' && MathEngine.generateDivisionProblem
        ? MathEngine.generateDivisionProblem(mission.multiplier, nextZone.factor)
        : MathEngine.generateSessionProblem(mission.multiplier, nextZone.factor);

    mission.phase = 'clue';
    mission.activeClue = clue;
    mission.targetZoneId = nextZone.id;

    return {
      phase: 'clue',
      clue,
      targetZone: nextZone,
      halfTransition,
    };
  }

  function tick(mission, dt) {
    if (!mission) return;
    if (mission.owlCooldown > 0) {
      mission.owlCooldown = Math.max(0, mission.owlCooldown - dt);
    }
    if (mission.owlBlock) {
      mission.owlBlock.timer -= dt;
      if (mission.owlBlock.timer <= 0) {
        mission.owlBlock = null;
      }
    }
  }

  function checkHeroZoneEntry(mission, hx, hy) {
    if (!mission || mission.phase !== 'clue') return { event: 'none' };

    for (let i = 0; i < mission.zones.length; i++) {
      const z = mission.zones[i];
      if (z.state !== 'locked') continue;
      const d = Math.hypot(hx - z.x, hy - z.y);
      if (d <= z.radius * 0.9) {
        const expectedStage = mission.stageIndex + 1;
        if (z.stageIndex === expectedStage) {
          mission.stageIndex = expectedStage;
          z.state = 'active';
          mission.activeZoneId = z.id;
          mission.phase = 'battle';
          mission.activeClue = null;
          mission.targetZoneId = null;
          mission.owlBlock = null;
          mission.owlCooldown = 0;
          return {
            event: 'unlock',
            zone: z,
            stageNumber: expectedStage + 1,
            wave: getWaveTemplate(expectedStage, mission.biomeId),
          };
        }

        if (mission.owlCooldown > 0) {
          return { event: 'none' };
        }
        mission.retries += 1;
        mission.owlCooldown = 2.4;
        mission.owlBlock = {
          zoneId: z.id,
          x: z.x,
          y: z.y,
          number: z.number,
          timer: 4.5,
        };
        return {
          event: 'wrong',
          zone: z,
          clue: mission.activeClue,
          message: `🦉 That's Signpost #${z.number}! Walk to the signpost for ${mission.activeClue.prompt} (tap 💡 HINT for help!)`,
        };
      }
    }

    return { event: 'none' };
  }

  function makeClueForZone(mission, zone) {
    return (mission.questMode === 'add' || mission.questMode === 'sub') && MathEngine.generateAddSubProblem
      ? MathEngine.generateAddSubProblem(mission.questMode, mission.multiplier, zone.number)
      : mission.questMode === 'divide' && MathEngine.generateDivisionProblem
      ? MathEngine.generateDivisionProblem(mission.multiplier, zone.factor)
      : MathEngine.generateSessionProblem(mission.multiplier, zone.factor);
  }

  function alignTargetZone(mission, targetZoneId) {
    if (!mission || !targetZoneId || !Array.isArray(mission.zones)) return null;
    const nextStage = Math.min(mission.totalStages - 1, mission.stageIndex + 1);
    if (nextStage >= HALF_STAGE_COUNT && (mission.half || 1) < 2) {
      refreshZonesForHalfTwo(mission);
    }
    const target = mission.zones.find((z) => z.id === targetZoneId);
    if (!target) return null;
    const prevHolder = mission.zones.find((z) => z.stageIndex === nextStage && z.id !== target.id);
    if (prevHolder) {
      prevHolder.stageIndex = target.stageIndex;
      target.stageIndex = nextStage;
    } else if (target.stageIndex !== nextStage) {
      target.stageIndex = nextStage;
    }
    target.state = 'locked';
    mission.phase = 'clue';
    mission.targetZoneId = target.id;
    mission.activeClue = makeClueForZone(mission, target);
    return { phase: 'clue', clue: mission.activeClue, targetZone: target };
  }

  function unlockZoneById(mission, zoneId, expectedStage) {
    if (!mission || !Array.isArray(mission.zones)) return { event: 'none' };
    const nextStage = expectedStage != null ? Math.max(0, Math.min(mission.totalStages - 1, expectedStage)) : Math.min(mission.totalStages - 1, mission.stageIndex + 1);
    if (nextStage >= HALF_STAGE_COUNT && (mission.half || 1) < 2) {
      refreshZonesForHalfTwo(mission);
    }
    const z = mission.zones.find((x) => x.id === zoneId) || mission.zones.find((x) => x.stageIndex === nextStage);
    if (!z) return { event: 'none' };
    if (mission.phase === 'battle' && mission.activeZoneId === z.id && mission.stageIndex === nextStage) return { event: 'none' };
    const cur = getActiveZone(mission);
    if (cur && cur.id !== z.id) cur.state = 'cleared';
    if (z.stageIndex !== nextStage) {
      const prev = mission.zones.find((x) => x.stageIndex === nextStage && x.id !== z.id);
      if (prev) prev.stageIndex = z.stageIndex;
      z.stageIndex = nextStage;
    }
    mission.stageIndex = nextStage;
    z.state = 'active';
    mission.activeZoneId = z.id;
    mission.phase = 'battle';
    mission.activeClue = null;
    mission.targetZoneId = null;
    mission.owlBlock = null;
    mission.owlCooldown = 0;
    return { event: 'unlock', zone: z, stageNumber: nextStage + 1, wave: getWaveTemplate(nextStage, mission.biomeId) };
  }

  function recordWrongMath(mission) {
    if (mission) mission.retries += 1;
  }

  return {
    TOTAL_STAGES,
    HALF_STAGE_COUNT,
    get WAVE_TEMPLATES() {
      return getActiveBiomeWaves();
    },
    createMissionState,
    refreshZonesForHalfTwo,
    getWaveTemplate,
    getActiveZone,
    onSquadCleared,
    alignTargetZone,
    unlockZoneById,
    tick,
    checkHeroZoneEntry,
    recordWrongMath,
  };
})();
