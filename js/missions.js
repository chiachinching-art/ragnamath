/* ============================================================================
   js/missions.js — 10-Session Multiplier Campaign, Guided 5-Stage Numbered Zones,
   Path Clue Progression & Owl Sage Wrong-Zone Gatekeeper
   ============================================================================ */
window.StarlightMissions = (function () {
  'use strict';

  const MathEngine = window.StarlightMath;
  const World = window.StarlightWorld;

  const WAVE_TEMPLATES = [
    // Stage 1: Friendly Acorn opener
    [{ type: 'acorn', count: 2 }],
    // Stage 2: Grumpy Turnip pack
    [{ type: 'turnip', count: 3 }],
    // Stage 3: Acorn + Crystal Pebble-Shell Charger
    [{ type: 'acorn', count: 2 }, { type: 'tortoise', count: 1 }],
    // Stage 4: Turnip Ambush + Tortoise
    [{ type: 'turnip', count: 2 }, { type: 'tortoise', count: 1 }],
    // Stage 5: Session Finale — Crowned Elder Pebble-Shell MVP Boss + Acorn Escorts
    [{ type: 'tortoise', count: 1, isBoss: true }, { type: 'acorn', count: 2 }],
  ];

  function pickOne(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = a[i];
      a[i] = a[j];
      a[j] = tmp;
    }
    return a;
  }

  function createMissionState(multiplier) {
    const m = Math.max(1, Math.min(10, Math.round(multiplier || 1)));
    const sessionInfo = MathEngine.getSessionInfo(m);

    // 5 escalating factors across the multiplier table + 1 unused distractor (6 distinct multiples!)
    const stageFactors = [
      1,
      pickOne([2, 3]),
      pickOne([4, 5]),
      pickOne([6, 7]),
      pickOne([8, 9]),
    ];
    const used = new Set(stageFactors);
    const distractorPool = [2, 3, 4, 5, 6, 7, 8, 9, 10].filter((f) => !used.has(f));
    const distractorFactor = pickOne(distractorPool);

    // Zone A (Crossroads Clearing) is ALWAYS Stage 1 right beside spawn!
    // Shuffle Stages 2..5 + distractor across Zones B..F so kids genuinely read & hunt numbers!
    const anchors = World.MISSION_ZONES;
    const restAnchors = shuffle(anchors.slice(1));

    const zones = [];
    // Stage 1 -> Zone A
    zones.push({
      id: anchors[0].id,
      name: anchors[0].name,
      x: anchors[0].x,
      y: anchors[0].y,
      radius: anchors[0].radius,
      factor: stageFactors[0],
      number: m * stageFactors[0],
      stageIndex: 0,
      state: 'active', // 'active' | 'locked' | 'cleared'
    });

    // Stages 2..5 -> first 4 shuffled clearings
    for (let s = 1; s < 5; s++) {
      const a = restAnchors[s - 1];
      zones.push({
        id: a.id,
        name: a.name,
        x: a.x,
        y: a.y,
        radius: a.radius,
        factor: stageFactors[s],
        number: m * stageFactors[s],
        stageIndex: s,
        state: 'locked',
      });
    }

    // 6th clearing -> extra distractor signpost
    const extra = restAnchors[4];
    zones.push({
      id: extra.id,
      name: extra.name,
      x: extra.x,
      y: extra.y,
      radius: extra.radius,
      factor: distractorFactor,
      number: m * distractorFactor,
      stageIndex: -1,
      state: 'locked',
    });

    return {
      multiplier: m,
      sessionInfo,
      stageIndex: 0,
      totalStages: 5,
      phase: 'battle', // 'battle' | 'clue' | 'victory'
      zones,
      activeZoneId: zones[0].id,
      activeClue: null,
      targetZoneId: null,
      retries: 0,
      factsMastered: [],
      owlBlock: null, // { zoneId, x, y, number, timer }
      owlCooldown: 0,
      completion: null,
    };
  }

  function getWaveTemplate(stageIndex) {
    return WAVE_TEMPLATES[Math.max(0, Math.min(WAVE_TEMPLATES.length - 1, stageIndex))];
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
      mission.factsMastered.push(`${mission.multiplier} × ${curZone.factor} = ${curZone.number}`);
    }

    // Stage 5 Boss defeated -> Mission Victory!
    if (mission.stageIndex >= mission.totalStages - 1) {
      mission.phase = 'victory';
      mission.activeClue = null;
      mission.targetZoneId = null;
      mission.completion = MathEngine.completeSession(mission.multiplier, mission.retries);
      return {
        phase: 'victory',
        completion: mission.completion,
        factsMastered: mission.factsMastered.slice(),
      };
    }

    // Generate Path Clue whose answer is the next numbered signpost!
    const nextStage = mission.stageIndex + 1;
    const nextZone = mission.zones.find((z) => z.stageIndex === nextStage);
    const clue = MathEngine.generateSessionProblem(mission.multiplier, nextZone.factor);

    mission.phase = 'clue';
    mission.activeClue = clue;
    mission.targetZoneId = nextZone.id;

    return {
      phase: 'clue',
      clue,
      targetZone: nextZone,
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
      if (d <= z.radius * 1.05) {
        const expectedStage = mission.stageIndex + 1;
        if (z.stageIndex === expectedStage) {
          // RIGHT NUMBERED ZONE!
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
            wave: getWaveTemplate(expectedStage),
          };
        }

        // WRONG NUMBERED ZONE -> Owl Sage blocks gently with a Visual Hint (anti-spam cooldown!)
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
          message: `🦉 Hoo-hoo! This is Zone ${z.number}. Solve ${mission.activeClue.prompt} to find the right signpost!`,
        };
      }
    }

    return { event: 'none' };
  }

  function recordWrongMath(mission) {
    if (mission) mission.retries += 1;
  }

  return {
    WAVE_TEMPLATES,
    createMissionState,
    getWaveTemplate,
    getActiveZone,
    onSquadCleared,
    tick,
    checkHeroZoneEntry,
    recordWrongMath,
  };
})();
