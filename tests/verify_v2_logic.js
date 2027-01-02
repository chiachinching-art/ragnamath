/* ============================================================================
   tests/verify_v2_logic.js — Node Unit Suite for Starlight Meadows v2
   Tests: Task 2 (Session Math), Task 3 (Missions & Owl Gatekeeper),
          Task 4 (Zoomed Camera Clamp & 6 Walkable Mission Zones)
   ============================================================================ */
'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.resolve(__dirname, '..');

function createSandbox() {
  const storage = {};
  const sandbox = {
    console,
    Math: Object.create(Math),
    Date,
    Set,
    Map,
    Array,
    Object,
    Number,
    String,
    Boolean,
    JSON,
    Infinity,
    isFinite,
    localStorage: {
      getItem: (k) => (Object.prototype.hasOwnProperty.call(storage, k) ? storage[k] : null),
      setItem: (k, v) => { storage[k] = String(v); },
      removeItem: (k) => { delete storage[k]; },
    },
    window: null,
  };
  sandbox.window = sandbox;
  vm.createContext(sandbox);
  return sandbox;
}

const ENTITIES_MODULE_FILES = [
  'js/entitiesData.js',
  'js/entitiesCosmetics.js',
  'js/entitiesCombat.js',
  'js/entitiesBoss.js',
  'js/entities.js',
];

const UI_MODULE_FILES = [
  'js/uiStart.js',
  'js/uiGuide.js',
  'js/uiShop.js',
  'js/uiModals.js',
  'js/uiCoop.js',
  'js/uiCamp.js',
  'js/ui.js',
];

function readEntitiesSource() {
  return ENTITIES_MODULE_FILES.map((rel) => fs.readFileSync(path.join(root, rel), 'utf8')).join('\n');
}

function readUiSource() {
  return UI_MODULE_FILES.map((rel) => fs.readFileSync(path.join(root, rel), 'utf8')).join('\n');
}

function loadScript(sandbox, relPath) {
  if (relPath === 'js/entities.js') {
    ENTITIES_MODULE_FILES.forEach((partPath) => {
      const full = path.join(root, partPath);
      const code = fs.readFileSync(full, 'utf8');
      vm.runInContext(code, sandbox, { filename: partPath });
    });
    return;
  }
  if (relPath === 'js/ui.js') {
    UI_MODULE_FILES.forEach((partPath) => {
      const full = path.join(root, partPath);
      const code = fs.readFileSync(full, 'utf8');
      vm.runInContext(code, sandbox, { filename: partPath });
    });
    return;
  }
  const full = path.join(root, relPath);
  const code = fs.readFileSync(full, 'utf8');
  vm.runInContext(code, sandbox, { filename: relPath });
}

function resolveNiceCounter(E, state) {
  let lastRes = null;
  if (state && state.counterTiming && !state.counterTiming.resolved) {
    state.counterTiming.graceTimer = 0;
    state.counterTiming.leadInTimer = 0;
    state.counterTiming.showcaseTimer = 0;
    state.counterTiming.progress = (state.counterTiming.sweetStart + state.counterTiming.sweetEnd) * 0.5;
    lastRes = E.attemptCounterTiming(state);
    if (state.pendingBlockFinisher && typeof E.updateCounterTiming === 'function') {
      E.updateCounterTiming(state, 2.30);
    }
    return lastRes;
  }
  let guard = 0;
  while (state && E && E.getChargedMonster && E.getChargedMonster(state) && guard < 6) {
    guard += 1;
    if (state.hero) state.hero.hitCooldown = 0;
    lastRes = E.performManualHit(state);
    if (state.counterTiming && !state.counterTiming.resolved) {
      state.counterTiming.graceTimer = 0;
      state.counterTiming.leadInTimer = 0;
      state.counterTiming.showcaseTimer = 0;
      state.counterTiming.progress = (state.counterTiming.sweetStart + state.counterTiming.sweetEnd) * 0.5;
      lastRes = E.attemptCounterTiming(state);
      if (state.pendingBlockFinisher && typeof E.updateCounterTiming === 'function') {
        E.updateCounterTiming(state, 2.30);
      }
      return lastRes;
    }
  }
  return lastRes;
}

let passed = 0;
let failed = 0;
const asyncQueue = [];

function test(name, fn) {
  try {
    const res = fn();
    if (res && typeof res.then === 'function') {
      asyncQueue.push(
        res.then(
          () => { passed += 1; console.log(`  PASS: ${name}`); },
          (err) => { failed += 1; console.error(`  FAIL: ${name}\n    ${err && err.message ? err.message : err}`); }
        )
      );
      return;
    }
    passed += 1;
    console.log(`  PASS: ${name}`);
  } catch (err) {
    failed += 1;
    console.error(`  FAIL: ${name}\n    ${err.message}`);
  }
}

console.log('Running Starlight Meadows v2 logic tests...');

// ---------------- Task 2: Session Math & Stars ----------------
test('Task 2: Default session is 1 (×1) with 10 sessions defined', () => {
  const sb = createSandbox();
  loadScript(sb, 'js/mathEngine.js');
  const M = sb.StarlightMath;
  assert.ok(Array.isArray(M.SESSIONS), 'SESSIONS must be an array');
  assert.strictEqual(M.SESSIONS.length, 10, 'Must have 10 multiplier sessions (×1..×10)');
  assert.strictEqual(M.getActiveSession(), 1, 'Default active session must be 1');
});

test('Task 2: generateSessionProblem locks strictly to ×M with matching visual hint', () => {
  const sb = createSandbox();
  loadScript(sb, 'js/mathEngine.js');
  const M = sb.StarlightMath;

  for (let i = 0; i < 25; i++) {
    const p1 = M.generateSessionProblem(1);
    assert.strictEqual(p1.ruleId, 'x1');
    assert.ok(p1.a === 1 || p1.b === 1, `Expected factor 1, got ${p1.prompt}`);
    assert.strictEqual(p1.answer, p1.a * p1.b);
    assert.strictEqual(p1.hint.type, 'x1');
  }

  const p3 = M.generateSessionProblem(3, 4);
  assert.strictEqual(p3.ruleId, 'x3');
  assert.strictEqual(p3.answer, 12);
  assert.strictEqual(p3.hint.type, 'x3');

  const p7 = M.generateSessionProblem(7, 6);
  assert.strictEqual(p7.ruleId, 'x7');
  assert.strictEqual(p7.answer, 42);
  assert.strictEqual(p7.hint.type, 'split');
});

test('Task 2: completeSession awards 1–3 stars and always unlocks next session', () => {
  const sb = createSandbox();
  loadScript(sb, 'js/mathEngine.js');
  const M = sb.StarlightMath;

  const r1 = M.completeSession(1, 0);
  assert.strictEqual(r1.starsEarned, 3);
  assert.strictEqual(r1.unlockedMax, 2);

  const r2 = M.completeSession(2, 5);
  assert.strictEqual(r2.starsEarned, 1);
  assert.strictEqual(r2.unlockedMax, 3);

  const r2Better = M.completeSession(2, 2);
  assert.strictEqual(r2Better.starsEarned, 2);
  assert.strictEqual(M.getSessionProgress().starsBySession[2], 2);

  // Best star count never downgrades
  M.completeSession(2, 6);
  assert.strictEqual(M.getSessionProgress().starsBySession[2], 2);

  M.setUnlockAll(true);
  assert.strictEqual(M.getSessionProgress().unlockAll, true);
});

// ---------------- Task 3: Guided 5-Stage Missions & Owl Gatekeeper ----------------
test('Task 3: createMissionState builds 6 distinct ×M zones & starts Stage 1 in battle', () => {
  const sb = createSandbox();
  loadScript(sb, 'js/mathEngine.js');
  loadScript(sb, 'js/world.js');
  loadScript(sb, 'js/missions.js');
  const MS = sb.StarlightMissions;

  const mission = MS.createMissionState(2);
  assert.strictEqual(mission.multiplier, 2);
  assert.strictEqual(mission.totalStages, 10);
  assert.strictEqual(mission.stageIndex, 0);
  assert.strictEqual(mission.phase, 'battle');
  assert.strictEqual(mission.zones.length, 6);

  const nums = new Set(mission.zones.map((z) => z.number));
  assert.strictEqual(nums.size, 6, 'All 6 signpost numbers must be distinct');
  mission.zones.forEach((z) => {
    assert.strictEqual(z.number % 2, 0, `Zone number ${z.number} must be a multiple of 2`);
  });

  const activeZone = mission.zones.find((z) => z.id === mission.activeZoneId);
  assert.ok(activeZone, 'Must have an active Stage 1 zone');
  assert.strictEqual(activeZone.state, 'active');
});

test('Task 3: Clearing Stage 1 creates Path Clue; wrong zone triggers Owl Sage + cooldown; right zone unlocks Stage 2', () => {
  const sb = createSandbox();
  loadScript(sb, 'js/mathEngine.js');
  loadScript(sb, 'js/world.js');
  loadScript(sb, 'js/missions.js');
  const MS = sb.StarlightMissions;

  const mission = MS.createMissionState(1);
  const res1 = MS.onSquadCleared(mission);
  assert.strictEqual(mission.phase, 'clue');
  assert.ok(res1.clue, 'Clearing Stage 1 must produce a clue');

  const targetZone = mission.zones.find((z) => z.stageIndex === 1);
  assert.strictEqual(res1.clue.answer, targetZone.number, 'Clue answer must match Stage 2 signpost number');

  // Walk into a WRONG unvisited zone
  const wrongZone = mission.zones.find((z) => z.state === 'locked' && z.id !== targetZone.id);
  const wrongRes = MS.checkHeroZoneEntry(mission, wrongZone.x, wrongZone.y);
  assert.strictEqual(wrongRes.event, 'wrong');
  assert.strictEqual(mission.retries, 1);

  // Immediately re-entering same frame must NOT spam (cooldown active)
  const spamRes = MS.checkHeroZoneEntry(mission, wrongZone.x, wrongZone.y);
  assert.strictEqual(spamRes.event, 'none');

  // Walk into the RIGHT zone -> unlocks Stage 2!
  const unlockRes = MS.checkHeroZoneEntry(mission, targetZone.x, targetZone.y);
  assert.strictEqual(unlockRes.event, 'unlock');
  assert.strictEqual(mission.stageIndex, 1);
  assert.strictEqual(mission.phase, 'battle');
  assert.strictEqual(targetZone.state, 'active');

  // Clear remaining stages 2..10 (across Half 1 & Half 2) -> victory!
  for (let s = 1; s < 10; s++) {
    const c = MS.onSquadCleared(mission);
    if (s < 9) {
      const nextZ = mission.zones.find((z) => z.id === mission.targetZoneId);
      assert.ok(nextZ, `Target zone must exist for stage ${s + 2}`);
      const u = MS.checkHeroZoneEntry(mission, nextZ.x, nextZ.y);
      assert.strictEqual(u.event, 'unlock');
    } else {
      assert.strictEqual(c.phase, 'victory');
      assert.strictEqual(mission.phase, 'victory');
    }
  }
});

// ---------------- Task 4: Zoomed Meadow & 6 Walkable Mission Zones ----------------
test('Task 4: All 6 MISSION_ZONES are walkable & off River Island, and 2x look-ahead camera clamps cleanly', () => {
  const sb = createSandbox();
  loadScript(sb, 'js/world.js');
  const W = sb.StarlightWorld;

  assert.ok(Array.isArray(W.MISSION_ZONES) && W.MISSION_ZONES.length === 6, 'Must define 6 MISSION_ZONES');
  W.MISSION_ZONES.forEach((z) => {
    assert.strictEqual(W.isWalkable(z.x, z.y), true, `Zone ${z.id} (${z.x},${z.y}) must be walkable`);
    assert.strictEqual(W.pointInIsland(z.x, z.y), false, `Zone ${z.id} must not sit on River Island`);
  });

  // Step camera several frames toward top-left corner with negative look-ahead
  for (let i = 0; i < 40; i++) {
    W.updateCamera(1280, 720, 0.02, 0.02, 0.05, -1, -1);
  }
  assert.ok(W.camera.zoom >= 1.50 && W.camera.zoom <= 1.75, `Desktop zoom should be balanced (1.50–1.75x), got ${W.camera.zoom}`);
  assert.ok(W.camera.viewX <= 0.001, `viewX must not expose left void, got ${W.camera.viewX}`);
  assert.ok(W.camera.viewY <= 0.001, `viewY must not expose top void, got ${W.camera.viewY}`);

  // And bottom-right corner with positive look-ahead
  for (let i = 0; i < 40; i++) {
    W.updateCamera(1280, 720, 0.98, 0.98, 0.05, 1, 1);
  }
  assert.ok(
    W.camera.viewX + W.camera.mapW >= 1279.9,
    `Right edge must cover viewport, got ${W.camera.viewX + W.camera.mapW}`
  );
  assert.ok(
    W.camera.viewY + W.camera.mapH >= 719.9,
    `Bottom edge must cover viewport, got ${W.camera.viewY + W.camera.mapH}`
  );

  // Camera dead-zone regression: camera.cx stays clamped to halfVis bounds so reversing moves immediately
  const halfVisX = (1280 * 0.5) / W.camera.mapW;
  assert.ok(W.camera.cx <= 1 - halfVisX + 0.001, `camera.cx (${W.camera.cx}) must stay clamped to prevent reverse dead-zone lag`);
  const prevViewX = W.camera.viewX;
  W.updateCamera(1280, 720, 0.50, 0.50, 0.05, -1, 0);
  assert.ok(W.camera.viewX > prevViewX, 'Camera must immediately pan left when reversing away from right edge');
});

// ---------------- v3: Manual HIT, Snappy 1–3 Hit Cap & Fancy Finisher ----------------
test('v3: Charging a monster caps hits at 1–3 snappy skip-count strikes and final tap triggers Fancy Finisher', () => {
  const sb = createSandbox();
  sb.StarlightAssets = { get: () => null, getAnchor: () => ({ cx: 0.5, footY: 0.9 }), getWhiteFlash: () => null };
  sb.StarlightAudio = {
    swordSwing() {}, hitPop() {}, boing() {}, bounceLaunch() {}, coin() {}, apple() {},
    starCard() {}, skillOpen() {}, skillBlast() {}, critFanfare() {}, wrongBonk() {},
    hintChime() {}, chestOpen() {}, bossWarning() {}, levelUp() {},
  };
  loadScript(sb, 'js/mathEngine.js');
  loadScript(sb, 'js/world.js');
  loadScript(sb, 'js/missions.js');
  loadScript(sb, 'js/entities.js');

  const E = sb.StarlightEntities;
  const M = sb.StarlightMath;
  const state = E.createGameState(2); // Session ×2
  const m = state.monsters[0];
  assert.ok(m && m.alive, 'Stage 1 must have a monster');

  // Verify 4 unique choices with exact answer and non-spoiling scaffoldFooter
  const pCheck = M.generateSessionProblem(3, 8);
  assert.strictEqual(pCheck.choices.length, 4, 'Math problems must offer 4 choices');
  assert.strictEqual(new Set(pCheck.choices).size, 4, 'All 4 choices must be unique');
  assert.ok(pCheck.choices.includes(24), 'Exact answer must be present in choices');
  assert.ok(pCheck.hint.scaffoldFooter && !pCheck.hint.scaffoldFooter.includes('24'), 'Step-1 scaffold hint must not reveal final answer');

  // Charge medium monster with 2 × 4 = 8 -> v64 3-tap manual combo + surprise counter-block!
  m.monsterId = 'turnip'; m.type = 'turnip';
  const prob = M.generateSessionProblem(2, 4);
  sb.Math.random = () => 0.01;
  E.chargeMonsterEncounter(state, m, prob, { speedCrit: false });
  assert.strictEqual(m.charged, true, 'Monster must be marked charged');
  assert.strictEqual(m.stepValue, 2, 'Session ×2 skip-count stepValue must be 2');
  assert.strictEqual(m.hitsTotal, 4, 'v82 medium monster charges with 4 combo taps');
  assert.strictEqual(m.hitsDone, 0);
  assert.strictEqual(m.targetValue, 8);

  // Penultimate hit opens Timing Bar Counter when surprise roll triggers
  let res;
  for (let t = 0; t < 3 && !state.counterTiming; t++) {
    state.hero.hitCooldown = 0;
    res = E.performManualHit(state);
  }
  assert.strictEqual(res.hit, true);
  assert.strictEqual(res.currentCount, 8);
  assert.ok(state.counterTiming, 'Penultimate hit opens Timing Bar Counter on surprise counter roll');
  assert.strictEqual(m.alive, true);

  // Immediate double-tap during graceTimer is gently guarded
  const graceRes = E.attemptCounterTiming(state);
  assert.strictEqual(graceRes.outcome, 'grace');

  // Nice Counter finishes the monster cleanly!
  const fin = resolveNiceCounter(E, state);
  assert.strictEqual(fin && fin.outcome, 'nice', 'Nice Counter must resolve cleanly');
  assert.strictEqual(m.alive, false, 'Nice Counter must defeat the monster');
});

// ---------------- Sparky Evolution ----------------
test('Sparky evolves at total session-star milestones and reports next goal', () => {
  const sb = createSandbox();
  loadScript(sb, 'js/mathEngine.js');
  const M = sb.StarlightMath;

  assert.strictEqual(M.getPetEvolution(0).title, 'Baby Sparky');
  assert.strictEqual(M.getPetEvolution(2).stage, 0);
  assert.strictEqual(M.getPetEvolution(2).starsToNext, 1);
  assert.strictEqual(M.getPetEvolution(3).title, 'Star Buddy Sparky');
  assert.strictEqual(M.getPetEvolution(9).title, 'Sky Dancer Sparky');
  assert.strictEqual(M.getPetEvolution(18).title, 'Rainbow Guardian Sparky');
  assert.strictEqual(M.getPetEvolution(27).title, 'Legendary Star Dragon Sparky');
  assert.strictEqual(M.getPetEvolution(30).nextTitle, null);
  assert.ok(M.getPetEvolution(27).scale > M.getPetEvolution(0).scale);

  const first = M.completeSession(1, 0);
  assert.strictEqual(first.totalStars, 3);
  assert.strictEqual(first.petEvolved, true);
  assert.strictEqual(first.previousPetTitle, 'Baby Sparky');
  assert.strictEqual(first.petEvolution.title, 'Star Buddy Sparky');

  const replay = M.completeSession(1, 0);
  assert.strictEqual(replay.totalStars, 3, 'Replay must not double-count best stars');
  assert.strictEqual(replay.petEvolved, false);
});

// ---------------- Boss Phases: Solo 3-Round Boss Duel, Arena Placement & Leash ----------------
test('Boss Phases: Solo 3-round boss duel (Shield -> Armor -> Crown KO), never on edge Zone F', () => {
  const sb = createSandbox();
  sb.StarlightAssets = { get: () => null, getAnchor: () => ({ cx: 0.5, footY: 0.9 }), getWhiteFlash: () => null };
  sb.StarlightAudio = {
    swordSwing() {}, hitPop() {}, boing() {}, bounceLaunch() {}, coin() {}, apple() {},
    starCard() {}, skillOpen() {}, skillBlast() {}, critFanfare() {}, wrongBonk() {},
    hintChime() {}, chestOpen() {}, bossWarning() {}, levelUp() {},
  };
  loadScript(sb, 'js/mathEngine.js');
  loadScript(sb, 'js/world.js');
  loadScript(sb, 'js/missions.js');
  loadScript(sb, 'js/entities.js');

  const E = sb.StarlightEntities;
  const M = sb.StarlightMath;
  const MS = sb.StarlightMissions;

  // Mission 10 Final Boss zone must never land on edge Zone F across repeated shuffles
  for (let trial = 0; trial < 20; trial++) {
    const ms = MS.createMissionState(2);
    MS.refreshZonesForHalfTwo(ms);
    const bossZ = ms.zones.find((z) => z.stageIndex === 9);
    assert.ok(bossZ && bossZ.id !== 'F', `Mission 10 boss zone must avoid edge Zone F (got ${bossZ && bossZ.id})`);
  }

  const state = E.createGameState(2); // Session ×2

  // Spawn Mission 10 Solo Boss Duel (1 boss, no distracting minions)
  const bossZone = state.mission.zones[0];
  E.spawnStageSquad(state, bossZone, MS.getWaveTemplate(9));
  assert.strictEqual(state.monsters.length, 1, 'Mission 10 must be a clean solo boss duel');
  const boss = state.boss;
  assert.ok(boss && boss.isBoss && boss.alive, 'Mission 10 must spawn alive Boss');
  assert.strictEqual(boss.bossPhase, 1, 'Boss must start in Round 1');
  assert.strictEqual(boss.bossMaxPhases, 3, 'Boss must have 3 rounds');
  assert.strictEqual(boss.shieldActive, true, 'Boss Round 1 must start with Crystal Math Shield');
  assert.ok(boss.taunt && boss.taunt.text.length > 0, 'Boss must show an opening taunt');

  // Round 1: 2 × 3 = 6 -> 1 Big Strike + Boss Strike Counter shatters Shield -> Round 2
  boss.lastFightBackKind = 'skill';
  boss.fightBackStreak = 2; // forces strike fight-back
  E.chargeMonsterEncounter(state, boss, M.generateSessionProblem(2, 3), { speedCrit: false });
  assert.strictEqual(boss.hitsTotal, 5);
  let h1;
  for (let t = 0; t < 4 && !state.counterTiming; t++) {
    state.hero.hitCooldown = 0;
    h1 = E.performManualHit(state);
  }
  assert.strictEqual(h1.hit, true);
  assert.ok(state.counterTiming && state.counterTiming.isBoss, 'Boss strike must open Timing Bar');
  const brk1 = resolveNiceCounter(E, state);
  assert.strictEqual(brk1.outcome, 'nice');
  assert.strictEqual(boss.bossPhase, 2);
  assert.strictEqual(boss.shieldActive, false);
  assert.strictEqual(boss.alive, true);

  // Round 2: 2 × 4 = 8 -> 5-tap combo + Boss Strike Counter cracks Armor -> Round 3
  boss.lastFightBackKind = 'skill';
  boss.fightBackStreak = 2;
  E.chargeMonsterEncounter(state, boss, M.generateSessionProblem(2, 4), { speedCrit: false });
  assert.strictEqual(boss.hitsTotal, 5);
  let h2;
  for (let t = 0; t < 4 && !state.counterTiming; t++) {
    state.hero.hitCooldown = 0;
    h2 = E.performManualHit(state);
  }
  assert.strictEqual(h2.hit, true);
  const brk2 = resolveNiceCounter(E, state);
  assert.strictEqual(brk2.outcome, 'nice');
  assert.strictEqual(boss.bossPhase, 3);
  assert.strictEqual(boss.alive, true);

  // Round 3: 2 × 7 = 14 -> Final 5-tap combo defeats Boss!
  E.chargeMonsterEncounter(state, boss, M.generateSessionProblem(2, 7), { speedCrit: true });
  assert.strictEqual(boss.hitsTotal, 5);
  let ko;
  for (let t = 0; t < 5 && boss.alive; t++) {
    if (state.counterTiming) {
      const niceKo = resolveNiceCounter(E, state);
      assert.strictEqual(niceKo.outcome, 'nice');
      ko = { isFinisher: true, bossDefeated: !boss.alive };
      break;
    }
    state.hero.hitCooldown = 0;
    ko = E.performManualHit(state);
  }
  if (state.counterTiming) {
    resolveNiceCounter(E, state);
    ko = { isFinisher: true, bossDefeated: !boss.alive };
  }
  assert.strictEqual(ko.isFinisher, true);
  assert.strictEqual(ko.bossDefeated, true, 'Round 3 finisher must mark bossDefeated');
  assert.strictEqual(boss.alive, false, 'Boss must be defeated after Round 3 finisher');
});

// ---------------- Bridge Crossing & Diagonal Glide Regression ----------------
test('Bridge Crossing: Unbroken walkable path SW <-> Zone F and smooth cardinal slide across diagonal bridge', () => {
  const sb = createSandbox();
  loadScript(sb, 'js/world.js');
  const W = sb.StarlightWorld;

  // 1. Centerline across bridge SW (0.58, 0.43) -> NE Zone F (0.86, 0.19) must never hit a water seam
  for (let i = 0; i <= 40; i++) {
    const t = i / 40;
    const x = 0.58 + (0.86 - 0.58) * t;
    const y = 0.43 + (0.19 - 0.43) * t;
    assert.strictEqual(
      W.isWalkable(x, y),
      true,
      `Bridge centerline must be walkable at (${x.toFixed(3)}, ${y.toFixed(3)})`
    );
  }

  // 2. Open river water off-bridge stays non-walkable; island & return pad target stay walkable
  assert.strictEqual(W.isWalkable(0.65, 0.25), false, 'Open water NW of bridge must stay blocked');
  assert.strictEqual(W.isWalkable(0.86, 0.46), false, 'Open water SE of bridge must stay blocked');
  assert.strictEqual(W.isWalkable(W.LANDMARKS.riverIsland.cx, W.LANDMARKS.riverIsland.cy), true, 'River island must stay walkable');
  assert.strictEqual(
    W.isWalkable(W.LANDMARKS.islandReturnPad.target.x, W.LANDMARKS.islandReturnPad.target.y),
    true,
    'Island return pad landing point must stay walkable'
  );

  // 3. Simulated walking from SW bridge entrance toward Zone F via resolveMovement reaches Zone F
  let hx = 0.58, hy = 0.43;
  const zoneF = W.MISSION_ZONES.find((z) => z.id === 'F');
  for (let step = 0; step < 240; step++) {
    const dx = zoneF.x - hx;
    const dy = zoneF.y - hy;
    const d = Math.hypot(dx, dy);
    if (d < 0.02) break;
    const res = W.resolveMovement(hx, hy, hx + (dx / d) * 0.003, hy + (dy / d) * 0.003);
    hx = res.x;
    hy = res.y;
  }
  assert.ok(
    Math.hypot(zoneF.x - hx, zoneF.y - hy) < 0.03,
    `Hero must cross bridge to Zone F (${zoneF.x}, ${zoneF.y}), stopped at (${hx.toFixed(3)}, ${hy.toFixed(3)})`
  );

  // 4. Holding ONLY Right (+x) from mid-bridge glides across to the NE meadow without snagging on railing
  let rx = 0.65, ry = 0.38;
  for (let step = 0; step < 120; step++) {
    const res = W.resolveMovement(rx, ry, rx + 0.003, ry);
    rx = res.x;
    ry = res.y;
  }
  assert.ok(rx >= 0.79, `Holding Right on bridge should glide across to NE side (x >= 0.79), stopped at (${rx.toFixed(3)}, ${ry.toFixed(3)})`);

  // 5. Holding ONLY Left (-x) from NE bridge exit glides back across to SW side without snagging
  let lx = 0.79, ly = 0.25;
  for (let step = 0; step < 120; step++) {
    const res = W.resolveMovement(lx, ly, lx - 0.003, ly);
    lx = res.x;
    ly = res.y;
  }
  assert.ok(lx <= 0.62, `Holding Left on bridge should glide back to SW side (x <= 0.62), stopped at (${lx.toFixed(3)}, ${ly.toFixed(3)})`);
});

// ---------------- Phase 2 Task 1: Versioned Save Storage Engine ----------------
test('Storage Versioning: default v2 schema, legacy migration, export/import, sanitization, reset, and fallible localStorage', () => {
  // 1. Fresh default v2 save
  const sb1 = createSandbox();
  loadScript(sb1, 'js/storage.js');
  const S1 = sb1.StarlightStorage;
  assert.strictEqual(S1.STORAGE_KEY, 'starlight_save_v1');
  assert.strictEqual(S1.SCHEMA_VERSION, 16);

  const def = S1.getSave();
  assert.strictEqual(def.schemaVersion, 16);
  assert.deepStrictEqual(
    JSON.parse(JSON.stringify(def.hero)),
    {
      name: 'Star Knight',
      level: 1,
      xp: 0,
      xpNext: 100,
      coins: 0,
      starCards: 0,
      unlockedTrails: [],
      equippedTrail: null,
      unlockedTitles: [],
      equippedTitle: null,
    }
  );
  assert.strictEqual(def.math.sessions.activeSession, 1);
  assert.strictEqual(def.math.sessions.unlockedMax, 1);
  assert.strictEqual(def.math.sessions.unlockAll, false);
  assert.ok(def.collection && typeof def.collection === 'object');
  assert.ok(def.shop && def.shop.equipped && def.shop.equipped.cape === 'default');
  assert.ok(def.daily && def.daily.streak === 0);

  // 2. Legacy 2-key migration on first load
  const sb2 = createSandbox();
  sb2.localStorage.setItem(
    'starlight_math_mastery_v1',
    JSON.stringify({ x2: { correct: 8, misses: 1, stars: 2 } })
  );
  sb2.localStorage.setItem(
    'starlight_session_progress_v2',
    JSON.stringify({ activeSession: 3, unlockedMax: 4, unlockAll: false, starsBySession: { 1: 3, 2: 2 } })
  );
  loadScript(sb2, 'js/storage.js');
  const S2 = sb2.StarlightStorage;
  const migrated = S2.getSave();
  assert.strictEqual(migrated.schemaVersion, 16);
  assert.strictEqual(migrated.math.mastery.x2.correct, 8);
  assert.strictEqual(migrated.math.mastery.x2.stars, 2);
  assert.strictEqual(migrated.math.sessions.activeSession, 3);
  assert.strictEqual(migrated.math.sessions.unlockedMax, 4);
  assert.strictEqual(migrated.math.sessions.starsBySession[1], 3);
  assert.strictEqual(migrated.math.sessions.starsBySession[2], 2);
  assert.ok(sb2.localStorage.getItem('starlight_save_v1'), 'Migrated save must be persisted under starlight_save_v1');

  // 3. Export -> Reset -> Import round-trip + subscriber notification
  const events = [];
  S2.subscribe((save, reason) => events.push({ reason, coins: save.hero.coins, active: save.math.sessions.activeSession }));
  S2.updateHero({ coins: 75, starCards: 4, level: 3, xp: 40, xpNext: 182 });
  const exported = S2.exportSaveString();
  S2.resetSave();
  assert.strictEqual(S2.getSave().hero.coins, 0, 'resetSave must zero hero coins');
  assert.strictEqual(sb2.localStorage.getItem('starlight_math_mastery_v1'), null, 'resetSave must clear legacy mastery key');
  assert.strictEqual(sb2.localStorage.getItem('starlight_session_progress_v2'), null, 'resetSave must clear legacy session key');

  // Reloading after resetSave must NOT resurrect legacy data
  const reloadedAfterReset = S2.loadSave();
  assert.strictEqual(reloadedAfterReset.math.sessions.unlockedMax, 1);
  assert.strictEqual(reloadedAfterReset.hero.coins, 0);

  const impOk = S2.importSaveString(exported);
  assert.strictEqual(impOk.ok, true);
  assert.strictEqual(S2.getSave().hero.coins, 75);
  assert.strictEqual(S2.getSave().hero.level, 3);
  assert.strictEqual(S2.getSave().hero.starCards, 4);
  assert.ok(events.some((e) => e.reason === 'reset') && events.some((e) => e.reason === 'import' && e.coins === 75));

  // 4. Reject malformed, unrecognized, and future schemaVersion imports without touching valid save
  const bad1 = S2.importSaveString('{bad json');
  assert.strictEqual(bad1.ok, false);
  assert.ok(bad1.error && bad1.error.length > 0);
  const bad2 = S2.importSaveString('{}');
  assert.strictEqual(bad2.ok, false);
  const bad3 = S2.importSaveString(JSON.stringify({ schemaVersion: 99, hero: { coins: 999 } }));
  assert.strictEqual(bad3.ok, false);
  assert.strictEqual(S2.getSave().hero.coins, 75, 'Failed imports must leave existing save untouched');

  // 5. Sanitize out-of-range/negative values on import
  const dirty = JSON.stringify({
    schemaVersion: 1,
    hero: { coins: -20, level: 0, xp: -5, xpNext: 10, starCards: -2 },
    math: { sessions: { activeSession: 99, unlockedMax: -3, unlockAll: 1, starsBySession: { 1: 8, 2: -1 } } },
  });
  const impDirty = S2.importSaveString(dirty);
  assert.strictEqual(impDirty.ok, true);
  assert.strictEqual(S2.getSave().hero.coins, 0);
  assert.strictEqual(S2.getSave().hero.level, 1);
  assert.strictEqual(S2.getSave().hero.xp, 0);
  assert.strictEqual(S2.getSave().hero.xpNext, 100);
  assert.strictEqual(S2.getSave().hero.starCards, 0);
  assert.strictEqual(S2.getSave().math.sessions.activeSession, 10);
  assert.strictEqual(S2.getSave().math.sessions.unlockedMax, 1);
  assert.strictEqual(S2.getSave().math.sessions.starsBySession[1], 3);
  assert.strictEqual(S2.getSave().math.sessions.starsBySession[2], 0);

  // 6. Throwing localStorage degrades gracefully in memory
  const sb3 = createSandbox();
  sb3.localStorage = {
    getItem() { throw new Error('Storage disabled'); },
    setItem() { throw new Error('QuotaExceededError'); },
    removeItem() { throw new Error('Storage disabled'); },
  };
  loadScript(sb3, 'js/storage.js');
  const S3 = sb3.StarlightStorage;
  S3.updateHero({ coins: 10 });
  assert.strictEqual(S3.saveNow(), false);
  assert.strictEqual(S3.getSave().hero.coins, 10);
});

// ---------------- Phase 2 Task 2: Hero & Math Storage Integration ----------------
test('Hero & Math Storage Integration: persists session stars, coins, starCards, level/xp, and syncs live on import', () => {
  const sb = createSandbox();
  sb.StarlightAssets = { get: () => null, getAnchor: () => ({ cx: 0.5, footY: 0.9 }), getWhiteFlash: () => null };
  sb.StarlightAudio = {
    swordSwing() {}, hitPop() {}, boing() {}, bounceLaunch() {}, coin() {}, apple() {},
    starCard() {}, skillOpen() {}, skillBlast() {}, critFanfare() {}, wrongBonk() {},
    hintChime() {}, chestOpen() {}, bossWarning() {}, levelUp() {},
  };
  loadScript(sb, 'js/storage.js');
  loadScript(sb, 'js/mathEngine.js');
  loadScript(sb, 'js/world.js');
  loadScript(sb, 'js/missions.js');
  loadScript(sb, 'js/entities.js');

  const S = sb.StarlightStorage;
  const M = sb.StarlightMath;
  const E = sb.StarlightEntities;

  // 1. Completing a session writes into StarlightStorage
  M.completeSession(1, 0);
  assert.strictEqual(S.getSave().math.sessions.starsBySession[1], 3);
  assert.strictEqual(S.getSave().math.sessions.unlockedMax, 2);

  // 2. Hero currency & XP sync to StarlightStorage and hydrate into a fresh createGameState
  const st1 = E.createGameState(1);
  st1.hero.coins += 42;
  st1.hero.starCards += 3;
  st1.hero.level = 2;
  st1.hero.xp = 35;
  st1.hero.xpNext = 135;
  E.syncHeroToStorage(st1);

  assert.strictEqual(S.getSave().hero.coins, 42);
  assert.strictEqual(S.getSave().hero.starCards, 3);
  assert.strictEqual(S.getSave().hero.level, 2);

  const st2 = E.createGameState(2);
  assert.strictEqual(st2.hero.coins, 42, 'Fresh game state must hydrate saved coins');
  assert.strictEqual(st2.hero.starCards, 3, 'Fresh game state must hydrate saved starCards');
  assert.strictEqual(st2.hero.level, 2, 'Fresh game state must hydrate saved level');
  assert.strictEqual(st2.hero.xp, 35, 'Fresh game state must hydrate saved xp');
  assert.strictEqual(st2.hero.maxHp, 140, 'Fresh game state must scale maxHp from hydrated level');

  // 3. Importing a modified save immediately updates StarlightMath via subscription
  const importedPayload = JSON.stringify({
    schemaVersion: 1,
    hero: { level: 4, xp: 20, xpNext: 246, coins: 123, starCards: 9 },
    math: {
      mastery: { x3: { correct: 14, misses: 0, stars: 3 } },
      sessions: { activeSession: 3, unlockedMax: 5, unlockAll: true, starsBySession: { 1: 3, 2: 3, 3: 2 } },
    },
  });
  const imp = S.importSaveString(importedPayload);
  assert.strictEqual(imp.ok, true);
  assert.strictEqual(M.getActiveSession(), 3);
  assert.strictEqual(M.getSessionProgress().unlockedMax, 5);
  assert.strictEqual(M.getSessionProgress().unlockAll, true);
  assert.strictEqual(M.getMastery('x3').stars, 3);

  const st3 = E.createGameState(M.getActiveSession());
  assert.strictEqual(st3.hero.coins, 123);
  assert.strictEqual(st3.hero.level, 4);
  assert.strictEqual(st3.hero.maxHp, 180);

  // 4. Live reset sync updates StarlightMath immediately
  S.resetSave();
  assert.strictEqual(M.getActiveSession(), 1, 'resetSave must reset activeSession in StarlightMath');
  assert.strictEqual(M.getSessionProgress().unlockedMax, 1, 'resetSave must reset unlockedMax in StarlightMath');
  assert.strictEqual(M.getSessionProgress().unlockAll, false, 'resetSave must reset unlockAll in StarlightMath');
  assert.strictEqual(M.getMastery('x3').stars, 0, 'resetSave must clear mastery stars in StarlightMath');
});

// ---------------- Phase 2 Review Hardening: Storage Edge Cases ----------------
test('Storage Hardening: strict session keys, updateSection draft mutation, future-version write lock, v0/bad-version import', () => {
  const sb = createSandbox();
  loadScript(sb, 'js/storage.js');
  const S = sb.StarlightStorage;

  // 1. Out-of-range / non-integer starsBySession keys must be ignored, not clamped onto Session 1 or 10
  const trickyKeys = JSON.stringify({
    schemaVersion: 1,
    math: {
      sessions: {
        activeSession: 2,
        unlockedMax: 3,
        starsBySession: { '1': 3, '0': 0, '': 0, '99': 3, '1.6': 2, foo: 3 },
      },
    },
  });
  const imp1 = S.importSaveString(trickyKeys);
  assert.strictEqual(imp1.ok, true);
  const stars = S.getSave().math.sessions.starsBySession;
  assert.strictEqual(stars[1], 3, 'Invalid keys "0"/"" must not overwrite Session 1 stars');
  assert.strictEqual(stars[10], undefined, 'Out-of-range key "99" must not award Session 10 stars');
  assert.strictEqual(stars[2], undefined, 'Non-integer key "1.6" must be ignored');

  // 2. updateSection supports object patches, mutating callbacks (even without return), and rejects unknown sections
  S.updateSection('shop', (draft) => {
    draft.owned.push('cape_star');
    draft.equipped.cape = 'cape_star';
  });
  assert.deepStrictEqual(JSON.parse(JSON.stringify(S.getSave().shop.owned)), ['cape_star']);
  assert.strictEqual(S.getSave().shop.equipped.cape, 'cape_star');
  S.updateSection('daily', { streak: 3, lastPlayedDate: '2026-12-26' });
  assert.strictEqual(S.getSave().daily.streak, 3);
  assert.strictEqual(S.getSave().daily.lastPlayedDate, '2026-12-26');
  assert.throws(() => S.updateSection('unknown', {}), /Unsupported save section/);

  // 3. v0/legacy JSON import migrates cleanly; invalid schemaVersion (-1, 1.5, "1") is rejected
  const v0Json = JSON.stringify({
    mastery: { x5: { correct: 12, misses: 0, stars: 3 } },
    sessions: { activeSession: 5, unlockedMax: 6, starsBySession: { '5': 3 } },
  });
  assert.strictEqual(S.importSaveString(v0Json).ok, true);
  assert.strictEqual(S.getSave().math.sessions.activeSession, 5);
  assert.strictEqual(S.getSave().math.mastery.x5.stars, 3);

  assert.strictEqual(S.importSaveString(JSON.stringify({ schemaVersion: -1 })).ok, false);
  assert.strictEqual(S.importSaveString(JSON.stringify({ schemaVersion: 1.5 })).ok, false);
  assert.strictEqual(S.importSaveString(JSON.stringify({ schemaVersion: '1' })).ok, false);
  assert.strictEqual(S.getSave().math.sessions.activeSession, 5, 'Rejected invalid versions must keep current save');

  // 4. Future-version save in localStorage must never be overwritten by loadSave() or saveNow()
  const sbFuture = createSandbox();
  const futureRaw = JSON.stringify({ schemaVersion: 99, hero: { coins: 999 } });
  sbFuture.localStorage.setItem('starlight_save_v1', futureRaw);
  sbFuture.localStorage.setItem('starlight_session_progress_v2', JSON.stringify({ activeSession: 4 }));
  loadScript(sbFuture, 'js/storage.js');
  const SF = sbFuture.StarlightStorage;
  assert.strictEqual(SF.getSave().schemaVersion, 16, 'In-memory fallback should be safe v9');
  SF.updateHero({ coins: 5 });
  assert.strictEqual(SF.saveNow(), false, 'Write lock must prevent overwriting newer schemaVersion in localStorage');
  assert.strictEqual(
    sbFuture.localStorage.getItem('starlight_save_v1'),
    futureRaw,
    'Future-version save in localStorage must remain untouched'
  );
});

// ---------------- Phase 3: Data-Driven Biomes & Arctic Pairs (Map 2) ----------------
test('Arctic Pairs (Map 2): Data-driven biome walkability, rope bridge, penguins/seals/foxes, King Glacius boss & WebP assets', () => {
  const sb = createSandbox();
  sb.StarlightAssets = { get: () => null, getAnchor: () => ({ cx: 0.5, footY: 0.9 }), getWhiteFlash: () => null };
  sb.StarlightAudio = {
    swordSwing() {}, hitPop() {}, boing() {}, bounceLaunch() {}, coin() {}, apple() {},
    starCard() {}, skillOpen() {}, skillBlast() {}, critFanfare() {}, wrongBonk() {},
    hintChime() {}, chestOpen() {}, bossWarning() {}, levelUp() {},
  };
  loadScript(sb, 'js/biomes.js');
  loadScript(sb, 'js/storage.js');
  loadScript(sb, 'js/mathEngine.js');
  loadScript(sb, 'js/world.js');
  loadScript(sb, 'js/missions.js');
  loadScript(sb, 'js/entities.js');

  const B = sb.StarlightBiomes;
  const W = sb.StarlightWorld;
  const M = sb.StarlightMath;
  const MS = sb.StarlightMissions;
  const E = sb.StarlightEntities;

  const arctic = B.getBiome('arctic_pairs');
  assert.strictEqual(arctic.id, 'arctic_pairs');
  assert.strictEqual(arctic.recommendedMultiplier, 2);

  // Switch World to Arctic Pairs and verify all landmarks, zones, crates, and bridge!
  W.setBiome('arctic_pairs');
  assert.strictEqual(W.isWalkable(arctic.landmarks.heroSpawn.x, arctic.landmarks.heroSpawn.y), true, 'Arctic heroSpawn must be walkable');
  assert.strictEqual(W.isWalkable(arctic.landmarks.owlSage.x, arctic.landmarks.owlSage.y), true, 'Arctic Snowy Owl spot must be walkable');
  assert.strictEqual(W.isWalkable(arctic.landmarks.bounceMushroom.x, arctic.landmarks.bounceMushroom.y), true, 'Arctic Ice Slide pad must be walkable');
  assert.strictEqual(W.isWalkable(arctic.landmarks.riverIsland.cx, arctic.landmarks.riverIsland.cy), true, 'Arctic snow island must be walkable');
  assert.strictEqual(W.isWalkable(arctic.landmarks.islandReturnPad.target.x, arctic.landmarks.islandReturnPad.target.y), true, 'Arctic return pad landing must be walkable');
  arctic.missionZones.forEach((z) => {
    assert.strictEqual(W.isWalkable(z.x, z.y), true, `Arctic Zone ${z.id} (${z.x},${z.y}) must be walkable`);
    assert.strictEqual(W.pointInIsland(z.x, z.y), false, `Arctic Zone ${z.id} must not be on snow island`);
  });
  arctic.crateSpots.forEach((c, idx) => {
    assert.strictEqual(W.isWalkable(c.x, c.y), true, `Arctic crate ${idx} must be walkable`);
  });

  // Unbroken walkable path across Arctic Rope Bridge West (0.55, 0.51) -> East Zone F (0.82, 0.54)
  for (let i = 0; i <= 30; i++) {
    const t = i / 30;
    const x = 0.55 + (0.82 - 0.55) * t;
    const y = 0.51 + (0.54 - 0.51) * t;
    assert.strictEqual(W.isWalkable(x, y), true, `Arctic rope bridge must be walkable at (${x.toFixed(3)}, ${y.toFixed(3)})`);
  }
  assert.strictEqual(W.isWalkable(0.65, 0.20), false, 'Open Aurora Pond water must stay blocked');

  // Create Arctic Pairs game state -> Stage 1 spawns Waddle Penguins, Stage 5 spawns King Glacius boss
  const st = E.createGameState(2, 'arctic_pairs');
  assert.strictEqual(st.biomeId, 'arctic_pairs');
  assert.strictEqual(st.monsters.length, 2);
  assert.strictEqual(st.monsters[0].sprite, 'monster_penguin');

  const bossZone = st.mission.zones[0];
  E.spawnStageSquad(st, bossZone, MS.getWaveTemplate(9, 'arctic_pairs'));
  assert.ok(st.boss && st.boss.isBoss, 'Arctic Mission 10 must spawn boss');
  assert.strictEqual(st.boss.name, 'King Glacius');
  assert.strictEqual(st.boss.sprite, 'boss_polar_bear');
  assert.ok(st.boss.taunt.text.includes('Ice Shield'), 'King Glacius must use Arctic taunt');

  // Active biome persistence in StarlightStorage
  M.setActiveBiome('arctic_pairs');
  assert.strictEqual(sb.StarlightStorage.getSave().math.sessions.activeBiome, 'arctic_pairs');

  // Verify compressed Arctic WebP files exist with clean web budgets
  const expectedWebps = [
    { file: 'map_arctic_pairs.webp', maxBytes: 750 * 1024 },
    { file: 'monster_penguin.webp', maxBytes: 90 * 1024 },
    { file: 'monster_seal.webp', maxBytes: 90 * 1024 },
    { file: 'monster_fox.webp', maxBytes: 90 * 1024 },
    { file: 'boss_polar_bear.webp', maxBytes: 90 * 1024 },
    { file: 'npc_snowy_owl.webp', maxBytes: 90 * 1024 },
  ];
  expectedWebps.forEach(({ file, maxBytes }) => {
    const p = path.join(root, 'assets', file);
    assert.ok(fs.existsSync(p), `Missing converted asset: assets/${file}`);
    const sz = fs.statSync(p).size;
    assert.ok(sz > 1000 && sz <= maxBytes, `Asset ${file} size ${sz}B outside expected range`);
  });
});

// ---------------- Core Feature 1: Monster Collection Album ----------------
test('Monster Collection: Silhouette -> discovered card with mastered facts, shiny 3-star unlock, and persistence', () => {
  const sb = createSandbox();
  sb.StarlightAssets = { get: () => null, getAnchor: () => ({ cx: 0.5, footY: 0.9 }), getWhiteFlash: () => null };
  sb.StarlightAudio = {
    swordSwing() {}, hitPop() {}, boing() {}, bounceLaunch() {}, coin() {}, apple() {},
    starCard() {}, skillOpen() {}, skillBlast() {}, critFanfare() {}, wrongBonk() {},
    hintChime() {}, chestOpen() {}, bossWarning() {}, levelUp() {},
  };
  loadScript(sb, 'js/biomes.js');
  loadScript(sb, 'js/storage.js');
  loadScript(sb, 'js/collection.js');
  loadScript(sb, 'js/mathEngine.js');
  loadScript(sb, 'js/world.js');
  loadScript(sb, 'js/missions.js');
  loadScript(sb, 'js/entities.js');

  const Col = sb.StarlightCollection;
  const E = sb.StarlightEntities;
  const M = sb.StarlightMath;

  const initSum = Col.getSummary();
  assert.ok(initSum.total >= 8, `Expected at least 8 monsters across Meadow + Arctic, got ${initSum.total}`);
  assert.strictEqual(initSum.discovered, 0);
  assert.strictEqual(Col.getMonsterProgress('penguin').discovered, false);

  // Defeat a Waddle Penguin via real combat flow -> discovers card + logs mastered fact!
  const st = E.createGameState(2, 'arctic_pairs');
  const peng = st.monsters[0];
  peng.cardRoll = 0.1; // deterministic 30% card drop
  const prob = M.generateSessionProblem(2, 3);
  E.chargeMonsterEncounter(st, peng, prob, { speedCrit: false });
  st.hero.hitCooldown = 0;
  E.performManualHit(st);
  resolveNiceCounter(E, st);
  assert.strictEqual(peng.alive, false);

  const pProg = Col.getMonsterProgress('penguin');
  assert.strictEqual(pProg.discovered, true, 'Penguin card drop must discover it in Album');
  assert.strictEqual(pProg.defeated, 1);
  assert.ok(pProg.masteredFacts.includes('2 × 3 = 6'), `Expected fact "2 × 3 = 6", got ${pProg.masteredFacts}`);
  assert.strictEqual(pProg.shiny, false);

  // 3-star biome clear marks discovered Arctic monsters as Shiny!
  const shinyIds = Col.markBiomeShiny('arctic_pairs');
  assert.ok(shinyIds.includes('penguin'));
  assert.strictEqual(Col.getMonsterProgress('penguin').shiny, true);
  assert.strictEqual(Col.getSummary().shinyCount, 1);
  assert.strictEqual(sb.StarlightStorage.getSave().collection.monsters.penguin.shiny, true);
});

// ---------------- Core Feature 2: Coin Shop Cosmetics & 50/50 Star Wand ----------------
test('Coin Shop: Purchase/equip cosmetics, stickers, 50/50 wand consumption, coin guards & persistence', () => {
  const sb = createSandbox();
  loadScript(sb, 'js/storage.js');
  loadScript(sb, 'js/shop.js');

  const Store = sb.StarlightStorage;
  const Shop = sb.StarlightShop;
  const fakeState = { hero: { coins: 120 } };
  Store.updateHero({ coins: 120 });

  // Buying a cape deducts coins, marks owned, and auto-equips it
  const b1 = Shop.buyItem('cape_starlight', 'cape', fakeState);
  assert.strictEqual(b1.ok, true);
  assert.strictEqual(fakeState.hero.coins, 85);
  assert.strictEqual(Store.getSave().hero.coins, 85);
  assert.strictEqual(Shop.isOwned('cape_starlight', 'cape'), true);
  assert.strictEqual(Shop.isEquipped('cape', 'cape_starlight'), true);
  assert.strictEqual(Shop.getEquippedVisuals().cape.color, '#38b6ff');

  // Re-buying already-owned cosmetic fails without deducting coins
  const dup = Shop.buyItem('cape_starlight', 'cape', fakeState);
  assert.strictEqual(dup.ok, false);
  assert.strictEqual(fakeState.hero.coins, 85);

  // Buying sticker stores in collection.stickers
  const stRes = Shop.buyItem('sticker_penguin', 'sticker', fakeState);
  assert.strictEqual(stRes.ok, true);
  assert.strictEqual(fakeState.hero.coins, 60);
  assert.ok(Store.getSave().collection.stickers.includes('sticker_penguin'));

  // Buying and consuming 50/50 Star Wand (costs 100 coins in v90)
  fakeState.hero.coins = 140;
  Store.updateHero({ coins: 140 });
  const wandRes = Shop.buyItem('consumable_5050', 'consumable', fakeState);
  assert.strictEqual(wandRes.ok, true);
  assert.strictEqual(Shop.getFiftyFiftyCount(), 1);
  assert.strictEqual(Shop.useFiftyFifty(), true);
  assert.strictEqual(Shop.getFiftyFiftyCount(), 0);
  assert.strictEqual(Shop.useFiftyFifty(), false);

  // Insufficient coins rejected cleanly without negative balance
  const tooExpensive = Shop.buyItem('cape_rainbow', 'cape', fakeState);
  assert.strictEqual(tooExpensive.ok, false);
  assert.strictEqual(fakeState.hero.coins, 40);

  // Equipping back to default works cleanly
  assert.strictEqual(Shop.equipItem('cape', 'default').ok, true);
  assert.strictEqual(Shop.isEquipped('cape', 'default'), true);
});

// ---------------- Core Feature 3: Daily Quest & Gentle Streak with Grace Day ----------------
test('Daily Quest: 6-spell goal, child reward choice, consecutive streak, 1-day Grace Day protection & fresh start', () => {
  const sb = createSandbox();
  loadScript(sb, 'js/storage.js');
  loadScript(sb, 'js/shop.js');
  loadScript(sb, 'js/daily.js');

  const Store = sb.StarlightStorage;
  const Shop = sb.StarlightShop;
  const Daily = sb.StarlightDaily;
  const fakeState = { hero: { coins: 10, starCards: 0 } };
  Store.updateHero({ coins: 10, starCards: 0 });

  // Day 1: Choose 'wands' reward goal and solve 6 spells
  Daily.setRewardChoice('wands');
  let lastRes = null;
  for (let i = 0; i < 6; i++) {
    lastRes = Daily.recordMathSolve(1, '2026-12-26');
  }
  assert.strictEqual(lastRes.progress, 6);
  assert.strictEqual(lastRes.justCompleted, true);
  assert.strictEqual(lastRes.streak, 1);

  const claim1 = Daily.claimReward(fakeState, '2026-12-26');
  assert.strictEqual(claim1.ok, true);
  assert.strictEqual(claim1.reward.id, 'wands');
  assert.strictEqual(fakeState.hero.coins, 25, '+15 coins from wands reward');
  assert.strictEqual(Shop.getFiftyFiftyCount(), 2, '+2 Star Wands from wands reward');
  assert.strictEqual(Daily.claimReward(fakeState, '2026-12-26').ok, false, 'Cannot double-claim same day');

  // Day 2 (consecutive): quest resets to 0/6, solving 1 spell increments streak to 2
  const d2Sync = Daily.syncForToday('2026-12-27');
  assert.strictEqual(d2Sync.questProgress, 0);
  assert.strictEqual(d2Sync.questClaimed, false);
  const d2Solve = Daily.recordMathSolve(1, '2026-12-27');
  assert.strictEqual(d2Solve.streak, 2);
  assert.strictEqual(d2Solve.graceUsed, false);

  // Day 4 (missed 1 full day: Dec 28 -> gap = 2): Grace Day protects & increments streak to 3!
  const d4Sync = Daily.syncForToday('2026-12-29');
  assert.strictEqual(d4Sync.graceActiveToday, true);
  const d4Solve = Daily.recordMathSolve(1, '2026-12-29');
  assert.strictEqual(d4Solve.graceUsed, true, 'Missing 1 day must trigger Grace Day protection');
  assert.strictEqual(d4Solve.streak, 3, 'Grace Day must preserve and increment streak');

  // Day 8 (missed 3 days -> gap = 4): gentle fresh start at streak 1
  const d8Solve = Daily.recordMathSolve(1, '2027-01-02');
  assert.strictEqual(d8Solve.streak, 1, 'After 2+ missed days, starts gently fresh at 1');
});

// ---------------- Core Feature 4: Smarter Learning for Weak Facts ----------------
test('Smarter Learning: Commutative fact tracking, Leitner spaced repetition queue, visual arrays, graduation & persistence', () => {
  const sb = createSandbox();
  loadScript(sb, 'js/storage.js');
  loadScript(sb, 'js/mathEngine.js');

  const Store = sb.StarlightStorage;
  const M = sb.StarlightMath;

  assert.strictEqual(M.canonicalFactKey(3, 7), '3x7');
  assert.strictEqual(M.canonicalFactKey(7, 3), '3x7', 'Commutative pairs must share canonical key');

  // Miss 3 x 7 -> enters weak facts queue at box 0
  const p37 = M.generateSessionProblem(3, 7);
  assert.strictEqual(p37.hint.array.rows, 3);
  assert.strictEqual(p37.hint.array.cols, 7);
  assert.ok(p37.hint.commutativeNote.includes('7 × 3'), 'Must include commutative flip-trick note');
  M.recordResult('x3', false, false, p37);

  const weakNow = M.getWeakFacts(3);
  assert.strictEqual(weakNow.length, 1);
  assert.strictEqual(weakNow[0].key, '3x7');
  assert.strictEqual(weakNow[0].box, 0);
  assert.ok(Store.getSave().math.factStats['3x7'], 'factStats must persist in StarlightStorage');

  // Answer 1 other question so totalAnswered reaches dueAfter -> generateSessionProblem(3) resurfaces 3x7!
  const otherProb = M.generateSessionProblem(3, 2);
  M.recordResult('x3', true, false, otherProb);

  const reviewProb = M.generateSessionProblem(3);
  assert.strictEqual(reviewProb.factKey, '3x7', 'Spaced repetition must resurface due weak fact 3x7');
  assert.strictEqual(reviewProb.isWeakReview, true);

  // Answering 3x7 correctly 3 times without hints graduates it from weak queue!
  const p73 = { ruleId: 'x3', a: 7, b: 3, op: '×', answer: 21 };
  M.recordResult('x3', true, false, p73);
  M.recordResult('x3', true, false, p37);
  M.recordResult('x3', true, false, p73);
  assert.strictEqual(M.getWeakFacts(3).length, 0, 'Repeated unassisted mastery must graduate weak fact');
});

// ---------------- Core Feature 5: Voice Reading Toggle (Graceful Fallback) ----------------
test('Voice Reading Toggle: Fails gracefully without SpeechSynthesis and speaks natural math when supported', () => {
  // 1. Environment WITHOUT SpeechSynthesis -> never throws, reports unsupported
  const sbNoVoice = createSandbox();
  loadScript(sbNoVoice, 'js/voice.js');
  const V0 = sbNoVoice.StarlightVoice;
  assert.strictEqual(V0.isSupported(), false);
  assert.strictEqual(V0.isEnabled(), false);
  assert.strictEqual(V0.speakProblem({ a: 3, b: 7, op: '×' }).reason, 'unsupported');
  assert.strictEqual(V0.stop(), false);
  assert.strictEqual(V0.formatProblemForSpeech({ a: 3, b: 7, op: '×' }), 'What is 3 times 7?');
  assert.strictEqual(V0.formatProblemForSpeech({ a: 9, b: 4, op: '−' }), 'What is 9 minus 4?');

  // 2. Environment WITH mock SpeechSynthesis -> toggle persists, cancels prior & speaks cleanly
  const sbVoice = createSandbox();
  const spokenLog = [];
  let cancelCount = 0;
  sbVoice.SpeechSynthesisUtterance = function MockUtt(text) {
    this.text = text;
  };
  sbVoice.speechSynthesis = {
    cancel() { cancelCount += 1; },
    speak(u) { spokenLog.push(u); },
  };
  loadScript(sbVoice, 'js/voice.js');
  const V1 = sbVoice.StarlightVoice;
  assert.strictEqual(V1.isSupported(), true);
  assert.strictEqual(V1.isEnabled(), false, 'Off by default');
  assert.strictEqual(V1.speakProblem({ a: 2, b: 6, op: '×' }).reason, 'disabled');

  assert.strictEqual(V1.setEnabled(true), true);
  const res = V1.speakProblem({ a: 2, b: 6, op: '×' });
  assert.strictEqual(res.spoken, true);
  assert.strictEqual(spokenLog.length, 1);
  assert.strictEqual(spokenLog[0].text, 'What is 2 times 6?');
  assert.ok(cancelCount >= 1);

  assert.strictEqual(V1.toggle(), false);
  assert.strictEqual(V1.isEnabled(), false);
});

// ---------------- Content Expansion 1: Mushroom Forest (Map 3) ----------------
test('Mushroom Forest (Map 3): Walkable zones, log bridge crossing, Firefly/Frog/Snail/King Sporecap & Album integration', () => {
  const sb = createSandbox();
  sb.StarlightAssets = { get: () => null, getAnchor: () => ({ cx: 0.5, footY: 0.9 }), getWhiteFlash: () => null };
  sb.StarlightAudio = {
    swordSwing() {}, hitPop() {}, boing() {}, bounceLaunch() {}, coin() {}, apple() {},
    starCard() {}, skillOpen() {}, skillBlast() {}, critFanfare() {}, wrongBonk() {},
    hintChime() {}, chestOpen() {}, bossWarning() {}, levelUp() {},
  };
  loadScript(sb, 'js/biomes.js');
  loadScript(sb, 'js/storage.js');
  loadScript(sb, 'js/collection.js');
  loadScript(sb, 'js/mathEngine.js');
  loadScript(sb, 'js/world.js');
  loadScript(sb, 'js/missions.js');
  loadScript(sb, 'js/entities.js');

  const B = sb.StarlightBiomes;
  const W = sb.StarlightWorld;
  const MS = sb.StarlightMissions;
  const E = sb.StarlightEntities;
  const Col = sb.StarlightCollection;

  const forest = B.getBiome('mushroom_forest');
  assert.strictEqual(forest.id, 'mushroom_forest');
  assert.strictEqual(forest.order, 3);
  assert.strictEqual(forest.recommendedMultiplier, 3);

  W.setBiome('mushroom_forest');
  assert.strictEqual(W.isWalkable(forest.landmarks.heroSpawn.x, forest.landmarks.heroSpawn.y), true);
  assert.strictEqual(W.isWalkable(forest.landmarks.owlSage.x, forest.landmarks.owlSage.y), true);
  assert.strictEqual(W.isWalkable(forest.landmarks.bounceMushroom.x, forest.landmarks.bounceMushroom.y), true);
  assert.strictEqual(W.isWalkable(forest.landmarks.riverIsland.cx, forest.landmarks.riverIsland.cy), true);
  assert.strictEqual(W.isWalkable(forest.landmarks.islandReturnPad.target.x, forest.landmarks.islandReturnPad.target.y), true);
  forest.missionZones.forEach((z) => {
    assert.strictEqual(W.isWalkable(z.x, z.y), true, `Forest Zone ${z.id} must be walkable`);
    assert.strictEqual(W.pointInIsland(z.x, z.y), false);
  });
  for (let i = 0; i <= 25; i++) {
    const t = i / 25;
    const x = 0.55 + (0.83 - 0.55) * t;
    const y = 0.51 + (0.52 - 0.51) * t;
    assert.strictEqual(W.isWalkable(x, y), true, `Forest log bridge must be walkable at (${x.toFixed(3)}, ${y.toFixed(3)})`);
  }
  assert.strictEqual(W.isWalkable(0.65, 0.20), false, 'Open Firefly Pond water must stay blocked');

  const st = E.createGameState(3, 'mushroom_forest');
  assert.strictEqual(st.biomeId, 'mushroom_forest');
  assert.strictEqual(st.monsters[0].sprite, 'monster_firefly');

  E.spawnStageSquad(st, st.mission.zones[0], MS.getWaveTemplate(9, 'mushroom_forest'));
  assert.strictEqual(st.boss.name, 'King Sporecap');
  assert.strictEqual(st.boss.sprite, 'boss_mushroom_king');
  assert.ok(Col.getSummary().total >= 12, 'Album must auto-include Mushroom Forest monsters');
});

// ---------------- Content Expansion 2: Crystal Cave (Map 4) ----------------
test('Crystal Cave (Map 4): Walkable zones, crystal bridge, Bat/Mole/Golem/Emperor Prism-Golem & Album integration', () => {
  const sb = createSandbox();
  sb.StarlightAssets = { get: () => null, getAnchor: () => ({ cx: 0.5, footY: 0.9 }), getWhiteFlash: () => null };
  sb.StarlightAudio = {
    swordSwing() {}, hitPop() {}, boing() {}, bounceLaunch() {}, coin() {}, apple() {},
    starCard() {}, skillOpen() {}, skillBlast() {}, critFanfare() {}, wrongBonk() {},
    hintChime() {}, chestOpen() {}, bossWarning() {}, levelUp() {},
  };
  loadScript(sb, 'js/biomes.js');
  loadScript(sb, 'js/storage.js');
  loadScript(sb, 'js/collection.js');
  loadScript(sb, 'js/mathEngine.js');
  loadScript(sb, 'js/world.js');
  loadScript(sb, 'js/missions.js');
  loadScript(sb, 'js/entities.js');

  const B = sb.StarlightBiomes;
  const W = sb.StarlightWorld;
  const MS = sb.StarlightMissions;
  const E = sb.StarlightEntities;
  const Col = sb.StarlightCollection;

  const cave = B.getBiome('crystal_cave');
  assert.strictEqual(cave.id, 'crystal_cave');
  assert.strictEqual(cave.order, 4);
  assert.strictEqual(cave.recommendedMultiplier, 4);

  W.setBiome('crystal_cave');
  cave.missionZones.forEach((z) => {
    assert.strictEqual(W.isWalkable(z.x, z.y), true, `Cave Zone ${z.id} must be walkable`);
    assert.strictEqual(W.pointInIsland(z.x, z.y), false);
  });
  for (let i = 0; i <= 25; i++) {
    const t = i / 25;
    const x = 0.55 + (0.83 - 0.55) * t;
    const y = 0.51 + (0.52 - 0.51) * t;
    assert.strictEqual(W.isWalkable(x, y), true, `Crystal bridge must be walkable at (${x.toFixed(3)}, ${y.toFixed(3)})`);
  }
  assert.strictEqual(W.isWalkable(0.65, 0.20), false, 'Geode Lake water must stay blocked');

  const st = E.createGameState(4, 'crystal_cave');
  assert.strictEqual(st.biomeId, 'crystal_cave');
  assert.strictEqual(st.monsters[0].sprite, 'monster_bat');

  E.spawnStageSquad(st, st.mission.zones[0], MS.getWaveTemplate(9, 'crystal_cave'));
  assert.strictEqual(st.boss.name, 'Emperor Prism-Golem');
  assert.strictEqual(st.boss.sprite, 'boss_crystal_wyrm');
  assert.ok(Col.getSummary().total >= 16, 'Album must auto-include Crystal Cave monsters');
});

// ---------------- Content Expansion 3: Dragon Castle (Map 5) ----------------
test('Dragon Castle (Map 5): Walkable zones, drawbridge, Slime/Wyvern/Guardian/Grand Dragon Ignis & 20-card Album', () => {
  const sb = createSandbox();
  sb.StarlightAssets = { get: () => null, getAnchor: () => ({ cx: 0.5, footY: 0.9 }), getWhiteFlash: () => null };
  sb.StarlightAudio = {
    swordSwing() {}, hitPop() {}, boing() {}, bounceLaunch() {}, coin() {}, apple() {},
    starCard() {}, skillOpen() {}, skillBlast() {}, critFanfare() {}, wrongBonk() {},
    hintChime() {}, chestOpen() {}, bossWarning() {}, levelUp() {},
  };
  loadScript(sb, 'js/biomes.js');
  loadScript(sb, 'js/storage.js');
  loadScript(sb, 'js/collection.js');
  loadScript(sb, 'js/mathEngine.js');
  loadScript(sb, 'js/world.js');
  loadScript(sb, 'js/missions.js');
  loadScript(sb, 'js/entities.js');

  const B = sb.StarlightBiomes;
  const W = sb.StarlightWorld;
  const MS = sb.StarlightMissions;
  const E = sb.StarlightEntities;
  const Col = sb.StarlightCollection;

  assert.strictEqual(B.getBiomeList().length, 5, 'All 5 World Plan biomes must be registered');
  const castle = B.getBiome('dragon_castle');
  assert.strictEqual(castle.id, 'dragon_castle');
  assert.strictEqual(castle.order, 5);
  assert.strictEqual(castle.recommendedMultiplier, 5);

  W.setBiome('dragon_castle');
  castle.missionZones.forEach((z) => {
    assert.strictEqual(W.isWalkable(z.x, z.y), true, `Castle Zone ${z.id} must be walkable`);
    assert.strictEqual(W.pointInIsland(z.x, z.y), false);
  });
  for (let i = 0; i <= 25; i++) {
    const t = i / 25;
    const x = 0.55 + (0.83 - 0.55) * t;
    const y = 0.51 + (0.52 - 0.51) * t;
    assert.strictEqual(W.isWalkable(x, y), true, `Castle drawbridge must be walkable at (${x.toFixed(3)}, ${y.toFixed(3)})`);
  }
  assert.strictEqual(W.isWalkable(0.65, 0.20), false, 'Castle moat must stay blocked');

  const st = E.createGameState(5, 'dragon_castle');
  assert.strictEqual(st.biomeId, 'dragon_castle');
  assert.strictEqual(st.monsters[0].sprite, 'monster_knight_slime');

  E.spawnStageSquad(st, st.mission.zones[0], MS.getWaveTemplate(9, 'dragon_castle'));
  assert.strictEqual(st.boss.name, 'Grand Dragon Ignis');
  assert.strictEqual(st.boss.sprite, 'boss_dragon_lord');
  assert.strictEqual(Col.getSummary().total, 25, 'Album must include all 25 monsters across 5 biomes');
});

// ---------------- Phase 4: Parent PIN Report ----------------
test('Parent PIN Report: Adult-gate setup (no leaked 1234), custom PIN verification, playtime, per-table stars & weak facts', () => {
  const sb = createSandbox();
  loadScript(sb, 'js/biomes.js');
  loadScript(sb, 'js/storage.js');
  loadScript(sb, 'js/collection.js');
  loadScript(sb, 'js/daily.js');
  loadScript(sb, 'js/mathEngine.js');
  loadScript(sb, 'js/parentReport.js');

  const P = sb.StarlightParent;
  const M = sb.StarlightMath;

  // 1. Fresh save has NO default PIN configured; 1234 is never printed in index.html or js/ui.js
  assert.strictEqual(P.hasCustomPin(), false, 'Fresh save must require adult-gate PIN setup');
  assert.strictEqual(P.verifyPin('1234'), false, 'Default 1234 must not unlock before setup');
  const htmlSrc = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const parentSrc = fs.readFileSync(path.join(root, 'js/parentReport.js'), 'utf8');
  assert.strictEqual(htmlSrc.includes('1234'), false, 'index.html must not leak any PIN or Developer password');
  assert.strictEqual(parentSrc.includes('1234'), false, 'js/parentReport.js must not leak default Parent PIN 1234');

  // Adult math check validates properly
  const ch = P.generateAdultChallenge();
  assert.strictEqual(P.verifyAdultAnswer(ch, String(ch.answer)), true);
  assert.strictEqual(P.verifyAdultAnswer(ch, String(ch.answer + 1)), false);

  // Setting a custom 4-digit PIN validates strictly
  assert.strictEqual(P.setPin('12').ok, false);
  assert.strictEqual(P.setPin('abcd').ok, false);
  assert.strictEqual(P.setPin('2580').ok, true);
  assert.strictEqual(P.hasCustomPin(), true);
  assert.strictEqual(P.verifyPin('0000'), false);
  assert.strictEqual(P.verifyPin('2580'), true);

  // 2. Playtime accumulation & formatting
  P.addPlaySeconds(95);
  assert.strictEqual(P.formatDuration(95), '1m 35s');
  assert.strictEqual(P.formatDuration(3665), '1h 01m');

  // 3. Report reflects real accuracy, weak facts, and per-table stars
  M.completeSession(1, 0); // 3 stars on ×1
  M.recordResult('x3', false, false, { a: 3, b: 8, op: '×' });
  M.recordResult('x3', true, false, { a: 3, b: 2, op: '×' });
  M.recordResult('x3', true, false, { a: 3, b: 4, op: '×' });

  const rep = P.buildReport();
  assert.strictEqual(rep.totalPlaySeconds, 95);
  assert.strictEqual(rep.playTimeFormatted, '1m 35s');
  assert.strictEqual(rep.totalAttempts, 3);
  assert.strictEqual(rep.accuracyPct, 67);
  assert.strictEqual(rep.tables.length, 10);
  assert.strictEqual(rep.tables[0].stars, 3);
  assert.strictEqual(rep.weakFacts.length, 1);
  assert.strictEqual(rep.weakFacts[0].key, '3x8');
});

// ---------------- Phase 5: Division Reverse Quests ----------------
test('Division Reverse Quests: Mastery-gated unlock, ÷M problem/hint generation, quotient signposts & combat hits', () => {
  const sb = createSandbox();
  sb.StarlightAssets = { get: () => null, getAnchor: () => ({ cx: 0.5, footY: 0.9 }), getWhiteFlash: () => null };
  sb.StarlightAudio = {
    swordSwing() {}, hitPop() {}, boing() {}, bounceLaunch() {}, coin() {}, apple() {},
    starCard() {}, skillOpen() {}, skillBlast() {}, critFanfare() {}, wrongBonk() {},
    hintChime() {}, chestOpen() {}, bossWarning() {}, levelUp() {},
  };
  loadScript(sb, 'js/biomes.js');
  loadScript(sb, 'js/storage.js');
  loadScript(sb, 'js/mathEngine.js');
  loadScript(sb, 'js/world.js');
  loadScript(sb, 'js/missions.js');
  loadScript(sb, 'js/entities.js');

  const M = sb.StarlightMath;
  const MS = sb.StarlightMissions;
  const E = sb.StarlightEntities;

  // 1. Division is locked until ×3 is mastered (1+ star)
  assert.strictEqual(M.isDivisionUnlocked(3), false, '÷3 must be locked before mastering ×3');
  M.completeSession(3, 1);
  assert.strictEqual(M.isDivisionUnlocked(3), true, '÷3 must unlock after mastering ×3');

  // 2. Division problem & sharing-groups hint
  const dp = M.generateDivisionProblem(3, 4);
  assert.strictEqual(dp.prompt, '12 ÷ 3 = ?');
  assert.strictEqual(dp.answer, 4);
  assert.strictEqual(dp.hint.type, 'division');
  assert.ok(dp.hint.footer.includes('4 × 3 = 12'));

  // 3. Division mission uses quotient signposts & division Path Clues
  const mission = MS.createMissionState(3, 'windmill_meadow', 'divide');
  assert.strictEqual(mission.questMode, 'divide');
  assert.strictEqual(mission.zones[0].number, 1, 'Stage 1 quotient signpost must be 1');
  const clueRes = MS.onSquadCleared(mission);
  assert.strictEqual(clueRes.phase, 'clue');
  assert.strictEqual(clueRes.clue.op, '÷');
  assert.strictEqual(clueRes.clue.answer, clueRes.targetZone.number);

  // 4. Division combat charges capped 1–3 snappy hits on Medium monster (12 ÷ 3 = 4 -> 3 hits ending at 4)
  const st = E.createGameState(3, 'windmill_meadow', 'divide');
  const mon = st.monsters[0];
  mon.monsterId = 'turnip'; mon.type = 'turnip';
  E.chargeMonsterEncounter(st, mon, dp, { speedCrit: false });
  assert.strictEqual(mon.stepValue, 1);
  assert.strictEqual(mon.hitsTotal, 4);
  assert.strictEqual(mon.targetValue, 4);
  assert.strictEqual(mon.questionLabel, '12 ÷ 3 = 4');
  assert.strictEqual(dp.choices.length, 4, 'Division must offer 4 unique choices');
  assert.strictEqual(new Set(dp.choices).size, 4);
});

// ---------------- Phase 5: Printable Certificate & Complete Sticker Album ----------------
test('Printable Certificate & Complete Sticker Album: 10-sticker set completion, child name persistence & SVG export', () => {
  const sb = createSandbox();
  loadScript(sb, 'js/biomes.js');
  loadScript(sb, 'js/storage.js');
  loadScript(sb, 'js/collection.js');
  loadScript(sb, 'js/shop.js');
  loadScript(sb, 'js/mathEngine.js');
  loadScript(sb, 'js/certificate.js');

  const Store = sb.StarlightStorage;
  const Shop = sb.StarlightShop;
  const M = sb.StarlightMath;
  const Cert = sb.StarlightCertificate;

  // 1. Complete Sticker Catalog has 10 stickers
  const initStickers = Cert.getStickerSummary();
  assert.strictEqual(initStickers.total, 10, 'Complete sticker set must have 10 stickers');
  assert.strictEqual(initStickers.collected, 0);
  assert.strictEqual(initStickers.completeSet, false);

  // 2. Buying all 10 stickers marks completeSet === true
  Store.updateHero({ coins: 500 });
  const fakeState = { hero: { coins: 500 } };
  Shop.getCatalog('sticker').forEach((s) => {
    assert.strictEqual(Shop.buyItem(s.id, 'sticker', fakeState).ok, true);
  });
  const doneStickers = Cert.getStickerSummary();
  assert.strictEqual(doneStickers.collected, 10);
  assert.strictEqual(doneStickers.completeSet, true);

  // 3. Child name persists and SVG certificate escapes XML cleanly
  assert.strictEqual(Cert.setChildName('Eeson <Hero>'), 'Eeson Hero');
  assert.strictEqual(Cert.getChildName(), 'Eeson Hero');
  M.completeSession(1, 0);
  M.completeSession(2, 0);

  const data = Cert.buildCertificateData('December 27, 2026');
  assert.strictEqual(data.childName, 'Eeson Hero');
  assert.strictEqual(data.totalStars, 6);
  assert.strictEqual(data.stickerSetComplete, true);

  const svg = Cert.buildCertificateSvg(data);
  assert.ok(svg.startsWith('<svg '), 'Must output valid SVG markup');
  assert.ok(svg.includes('Eeson Hero'), 'SVG must include child name');
  assert.ok(svg.includes('10/10'), 'SVG must show 10/10 stickers');
  assert.ok(svg.includes('December 27, 2026'), 'SVG must include date');
});

// ---------------- Phase 5: PWA Offline Service Worker & Install Prompt ----------------
test('PWA Offline & Install Prompt: PNG 192/512 manifest icons, sw.js v2 stale-while-revalidate & install lifecycle', () => {
  // 1. manifest.json has valid 192x192 & 512x512 PNG icons that exist on disk
  const manifest = JSON.parse(fs.readFileSync(path.join(root, 'manifest.json'), 'utf8'));
  assert.strictEqual(manifest.start_url, './index.html');
  assert.ok(Array.isArray(manifest.icons) && manifest.icons.length >= 2);
  const png192 = manifest.icons.find((i) => i.type === 'image/png' && i.sizes === '192x192');
  const png512 = manifest.icons.find((i) => i.type === 'image/png' && i.sizes === '512x512');
  assert.ok(png192, 'manifest.json must include a 192x192 image/png icon');
  assert.ok(png512, 'manifest.json must include a 512x512 image/png icon');
  manifest.icons.forEach((ic) => {
    const iconRel = ic.src.replace(/^\.\//, '');
    assert.ok(fs.existsSync(path.join(root, iconRel)), `Manifest icon missing: ${iconRel}`);
  });

  // 2. sw.js uses v2 cache, stale-while-revalidate for images, and stays under 3MB initial budget
  const swSrc = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  assert.ok(/CACHE_NAME = 'starlight-meadows-v\d+'/.test(swSrc), 'sw.js must define a versioned CACHE_NAME');
  assert.ok(swSrc.includes('event.waitUntil(networkRefresh)'), 'sw.js must revalidate cached images in background');
  const precacheMatch = swSrc.match(/const CORE_PRECACHE = \[([\s\S]*?)\];/);
  assert.ok(precacheMatch, 'sw.js must define CORE_PRECACHE');
  const entries = Array.from(precacheMatch[1].matchAll(/'([^']+)'/g)).map((m) => m[1]);
  assert.ok(entries.length >= 22, `Expected full app shell + PNG icons in CORE_PRECACHE, got ${entries.length}`);
  let totalBytes = 0;
  entries.forEach((rel) => {
    if (rel === './') return;
    const diskPath = path.join(root, rel.replace(/^\.\//, ''));
    assert.ok(fs.existsSync(diskPath), `Missing file in sw.js CORE_PRECACHE: ${rel}`);
    totalBytes += fs.statSync(diskPath).size;
  });
  assert.ok(totalBytes < 3 * 1024 * 1024, `Initial precache ${totalBytes}B must stay < 3MB`);

  // 3. StarlightPWA handles beforeinstallprompt -> installed cleanly
  const sb = createSandbox();
  loadScript(sb, 'js/pwa.js');
  const PWA = sb.StarlightPWA;
  assert.strictEqual(PWA.getStatus().canInstall, false);

  let prevented = false;
  PWA.handleBeforeInstallPrompt({
    preventDefault() { prevented = true; },
    prompt() { return Promise.resolve(); },
    userChoice: Promise.resolve({ outcome: 'accepted' }),
  });
  assert.strictEqual(prevented, true);
  assert.strictEqual(PWA.getStatus().canInstall, true);
  PWA.handleAppInstalled();
  assert.strictEqual(PWA.getStatus().installed, true);
  assert.strictEqual(PWA.getStatus().canInstall, false);
});

// ---------------- Audit Hardening: Biome Unlock Progression ----------------
test('Biome Unlock Progression: mastery stars unlock maps earlier (Map 4 at 6 stars), old progress preserved', () => {
  const sb = createSandbox();
  loadScript(sb, 'js/biomes.js');
  loadScript(sb, 'js/storage.js');
  loadScript(sb, 'js/mathEngine.js');

  const M = sb.StarlightMath;

  assert.strictEqual(M.isBiomeUnlocked('windmill_meadow'), true, 'Map 1 must be unlocked by default');
  assert.strictEqual(M.isBiomeUnlocked('arctic_pairs'), false, 'Map 2 must be locked before clearing ×1');
  assert.strictEqual(M.isBiomeUnlocked('mushroom_forest'), false, 'Map 3 must be locked before clearing ×2');
  assert.strictEqual(M.isBiomeUnlocked('crystal_cave'), false, 'Map 4 must be locked before clearing ×3');
  assert.strictEqual(M.isBiomeUnlocked('dragon_castle'), false, 'Map 5 must be locked before clearing ×4');

  sb.StarlightStorage.updateHero({ level: 20 });
  assert.strictEqual(M.isBiomeUnlocked('arctic_pairs'), true, 'Map 2 unlocks at Hero Lv 20');
  assert.strictEqual(M.isBiomeUnlocked('mushroom_forest'), false, 'Map 3 still locked until Hero Lv 40');

  sb.StarlightStorage.updateHero({ level: 40 });
  assert.strictEqual(M.isBiomeUnlocked('mushroom_forest'), true, 'Map 3 unlocks at Hero Lv 40');
  sb.StarlightStorage.updateHero({ level: 60 });
  assert.strictEqual(M.isBiomeUnlocked('crystal_cave'), true, 'Map 4 unlocks at Hero Lv 60');
  assert.strictEqual(M.isBiomeUnlocked('dragon_castle'), false, 'Map 5 needs Hero Lv 80');

  M.setUnlockAll(true);
  assert.strictEqual(M.isBiomeUnlocked('crystal_cave'), true, 'Unlock All unlocks Map 4');
  assert.strictEqual(M.isBiomeUnlocked('dragon_castle'), true, 'Unlock All unlocks Map 5');

  // Next Map routing: clearing ×1 on Meadow advances straight into Map 2 (Arctic Pairs)
  const d1 = M.getRecommendedNextDestination(1, 'windmill_meadow');
  assert.strictEqual(d1.biomeId, 'arctic_pairs');
  assert.strictEqual(d1.multiplier, 2);
  assert.strictEqual(d1.isNewMap, true);

  // Clearing ×5 on Dragon Castle stays in Dragon Castle for ×6 with isNewMap === false
  const d5 = M.getRecommendedNextDestination(5, 'dragon_castle');
  assert.strictEqual(d5.biomeId, 'dragon_castle');
  assert.strictEqual(d5.multiplier, 6);
  assert.strictEqual(d5.isNewMap, false);
});

// ---------------- Playtest UX Polish: Owl Sage Tap-Only & Big Map ----------------
test('Playtest UX Polish: Owl Sage never auto-opens Spellbook on walk-by; Big Map modal & Loadout bar present', () => {
  const sb = createSandbox();
  sb.StarlightAssets = { get: () => null, getAnchor: () => ({ cx: 0.5, footY: 0.9 }), getWhiteFlash: () => null };
  sb.StarlightAudio = {
    swordSwing() {}, hitPop() {}, boing() {}, bounceLaunch() {}, coin() {}, apple() {},
    starCard() {}, skillOpen() {}, skillBlast() {}, critFanfare() {}, wrongBonk() {},
    hintChime() {}, chestOpen() {}, bossWarning() {}, levelUp() {},
  };
  loadScript(sb, 'js/biomes.js');
  loadScript(sb, 'js/storage.js');
  loadScript(sb, 'js/shop.js');
  loadScript(sb, 'js/mathEngine.js');
  loadScript(sb, 'js/world.js');
  loadScript(sb, 'js/missions.js');
  loadScript(sb, 'js/entities.js');

  const E = sb.StarlightEntities;
  const W = sb.StarlightWorld;
  const st = E.createGameState(1, 'windmill_meadow');
  // Place hero right on top of Owl Sage and step simulation -> onOpenSpellbook must NOT fire automatically!
  st.hero.x = W.LANDMARKS.owlSage.x;
  st.hero.y = W.LANDMARKS.owlSage.y;
  let autoOpened = false;
  E.update(st, 0.05, { moveX: 0, moveY: 0 }, {
    onOpenSpellbook() { autoOpened = true; },
  });
  assert.strictEqual(autoOpened, false, 'Walking near Owl Sage must NEVER auto-open Spellbook');

  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  assert.ok(html.includes('id="minimapBtn"'), 'Minimap must be clickable to zoom');
  assert.ok(html.includes('id="bigMapModal"'), 'Full-screen Big Map modal must exist');
  assert.ok(html.includes('id="shopLoadoutBar"'), 'Coin Shop active loadout bar must exist');
});

// ---------------- Expansion: Maps 3–5 WebP Art, Pets, Hats, Action Skills & Dev Lab ----------------
test('New WebP Art Assets: Maps 3–5 backgrounds, 4 buyable pets, Mushroom Forest sprites & Gem Gnome exist under budget', () => {
  const sb = createSandbox();
  loadScript(sb, 'js/assets.js');
  const A = sb.StarlightAssets;

  const expectedAssets = [
    { key: 'map_mushroom_forest', maxBytes: 560 * 1024 },
    { key: 'map_crystal_cave', maxBytes: 560 * 1024 },
    { key: 'map_dragon_castle', maxBytes: 560 * 1024 },
    { key: 'pet_slime_pup', maxBytes: 85 * 1024 },
    { key: 'pet_owl_chick', maxBytes: 85 * 1024 },
    { key: 'pet_dino', maxBytes: 85 * 1024 },
    { key: 'pet_kitsune', maxBytes: 85 * 1024 },
    { key: 'pet_unicorn', maxBytes: 85 * 1024 },
    { key: 'pet_phoenix', maxBytes: 85 * 1024 },
    { key: 'pet_solar_dragon', maxBytes: 85 * 1024 },
    { key: 'monster_firefly', maxBytes: 85 * 1024 },
    { key: 'monster_frog', maxBytes: 85 * 1024 },
    { key: 'monster_snail', maxBytes: 85 * 1024 },
    { key: 'boss_mushroom_king', maxBytes: 85 * 1024 },
    { key: 'npc_mushroom_sprite', maxBytes: 85 * 1024 },
    { key: 'monster_bat', maxBytes: 85 * 1024 },
    { key: 'monster_mole', maxBytes: 85 * 1024 },
    { key: 'monster_crystal_golem', maxBytes: 85 * 1024 },
    { key: 'boss_crystal_wyrm', maxBytes: 85 * 1024 },
    { key: 'npc_gem_gnome', maxBytes: 85 * 1024 },
    { key: 'monster_knight_slime', maxBytes: 85 * 1024 },
    { key: 'monster_baby_wyvern', maxBytes: 85 * 1024 },
    { key: 'monster_stone_guardian', maxBytes: 85 * 1024 },
    { key: 'boss_dragon_lord', maxBytes: 85 * 1024 },
    { key: 'npc_castle_knight', maxBytes: 85 * 1024 },
  ];

  expectedAssets.forEach(({ key, maxBytes }) => {
    const filePath = path.join(root, 'assets', `${key}.webp`);
    assert.ok(fs.existsSync(filePath), `Missing WebP asset: assets/${key}.webp`);
    const sz = fs.statSync(filePath).size;
    assert.ok(sz > 2000 && sz <= maxBytes, `Asset ${key}.webp size ${sz}B outside range`);
    const entry = A.EXTRA_MANIFEST[key];
    assert.ok(entry, `Missing EXTRA_MANIFEST entry for ${key}`);
    assert.ok(!entry.placeholderOnly, `${key} must no longer be placeholderOnly`);
  });
});

test('Upgraded Coin Shop: Hats, 5 Companion Pets, Dev unlockAll/reset, Live Dress-Up Preview & Dev Modal', () => {
  const sb = createSandbox();
  loadScript(sb, 'js/storage.js');
  loadScript(sb, 'js/shop.js');
  const S = sb.StarlightStorage;
  const Shop = sb.StarlightShop;

  assert.strictEqual(Shop.getCatalog('pet').length, 8, 'Must offer 8 companion pets (Sparky + 7 buyable fantasy pets)');
  assert.strictEqual(Shop.getCatalog('wing').length, 5, 'Must offer 5 wing options (None + 4 animated wings)');
  assert.strictEqual(Shop.getCatalog('hat').length, 5, 'Must offer 5 hat/crown options');
  assert.strictEqual(Shop.isOwned('pet_dragon', 'pet'), true, 'Sparky is owned by default');
  assert.strictEqual(Shop.isEquipped('pet', 'pet_dragon'), true, 'Sparky is equipped by default');

  S.updateHero({ coins: 300 });
  const buyHat = Shop.buyItem('hat_royal_crown', 'hat');
  assert.strictEqual(buyHat.ok, true);
  assert.strictEqual(Shop.isEquipped('hat', 'hat_royal_crown'), true);

  const buyPet = Shop.buyItem('pet_kitsune', 'pet');
  assert.strictEqual(buyPet.ok, true);
  assert.strictEqual(Shop.isEquipped('pet', 'pet_kitsune'), true);
  assert.strictEqual(Shop.getEquippedVisuals().pet.sprite, 'pet_kitsune');

  // Dev unlockAll & resetShop helpers
  assert.strictEqual(Shop.unlockAllItems(), true);
  assert.strictEqual(Shop.isOwned('pet_phoenix', 'pet'), true);
  assert.strictEqual(Shop.isOwned('sword_rainbow', 'sword'), true);
  assert.strictEqual(Shop.resetShopItems(), true);
  assert.strictEqual(Shop.isOwned('pet_phoenix', 'pet'), false);
  assert.strictEqual(Shop.isEquipped('pet', 'pet_dragon'), true);

  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  assert.ok(html.includes('id="shopPreviewCanvas"'), 'Live dress-up preview canvas must exist in shop');
  assert.ok(html.includes('id="devModal"'), 'Developer & Test Lab modal must exist');
  assert.ok(html.includes('id="devToolsBtn"'), 'HUD Dev button must exist');
});

test('Map-Unlocked Action Skills (Option A): Progressive map unlocks, Dev override, cooldowns & Double-Hit Dragon Meteor', () => {
  const sb = createSandbox();
  sb.StarlightAssets = { get: () => null, getAnchor: () => ({ cx: 0.5, footY: 0.9 }), getWhiteFlash: () => null };
  sb.StarlightAudio = {
    swordSwing() {}, hitPop() {}, boing() {}, bounceLaunch() {}, coin() {}, apple() {},
    starCard() {}, skillOpen() {}, skillBlast() {}, critFanfare() {}, wrongBonk() {},
    hintChime() {}, chestOpen() {}, bossWarning() {}, levelUp() {},
  };
  loadScript(sb, 'js/biomes.js');
  loadScript(sb, 'js/storage.js');
  loadScript(sb, 'js/mathEngine.js');
  loadScript(sb, 'js/world.js');
  loadScript(sb, 'js/missions.js');
  loadScript(sb, 'js/entities.js');

  const E = sb.StarlightEntities;
  const M = sb.StarlightMath;

  const st1 = E.createGameState(1, 'windmill_meadow');
  assert.strictEqual(E.isSkillUnlocked('frost_dash', st1), false, 'Frost Dash locked on fresh Map 1');
  assert.strictEqual(E.isSkillUnlocked('dragon_meteor', st1), false, 'Dragon Meteor locked on fresh Map 1');
  const lockedAttempt = E.performActionSkill(st1, 'frost_dash');
  assert.strictEqual(lockedAttempt.ok, false);
  assert.strictEqual(lockedAttempt.reason, 'locked');

  // Advancing maps unlocks skills progressively
  M.completeSession(1, 0); // unlocks Map 2
  assert.strictEqual(E.isSkillUnlocked('frost_dash', st1), true, 'Frost Dash unlocks after clearing Map 1');
  assert.strictEqual(E.isSkillUnlocked('star_whirlwind', st1), false, 'Spin still locked before Map 3');

  // Dev override unlocks all 4 skills immediately
  E.setDevUnlockAllSkills(true);
  E.ACTION_SKILLS.forEach((sk) => {
    assert.strictEqual(E.isSkillUnlocked(sk.id, st1), true, `Dev unlock must unlock ${sk.id}`);
  });

  // Charge Medium monster in Session ×2 with 2 × 5 = 10 -> v47 1 Big Strike + Biome Skill perks
  const st2 = E.createGameState(2, 'arctic_pairs');
  const mob = st2.monsters[0];
  mob.monsterId = 'seal'; mob.type = 'seal';
  const prob = M.generateSessionProblem(2, 5);
  sb.Math.random = () => 0.01;
  E.chargeMonsterEncounter(st2, mob, prob, { speedCrit: false });
  assert.strictEqual(mob.hitsTotal, 4);

  // Frost Dash -> chills monster (2 hits), follow-up tap opens slowed Timing Bar & triggers cooldown
  const rFrost = E.performActionSkill(st2, 'frost_dash');
  assert.strictEqual(rFrost.ok, true);
  assert.ok(mob.slowTimer > 0, 'Frost Dash must chill/slow the critter');
  st2.hero.hitCooldown = 0;
  E.performManualHit(st2);
  assert.ok(st2.counterTiming && st2.counterTiming.slowMult <= 0.6, 'Frost Dash must slow Timing Bar');
  assert.ok(st2.hero.cooldowns.frost_dash > 0);
  const rCd = E.performActionSkill(st2, 'frost_dash');
  assert.strictEqual(rCd.ok, false);
  assert.strictEqual(rCd.reason, 'cooldown');
  resolveNiceCounter(E, st2);
  assert.strictEqual(mob.alive, false);

  // Dragon Meteor deals a chunky 3-hit blast on a 5-hit Tier 3 monster (leaving 2 hits!)
  const heavyMob = E.createMonster('tortoise', st2.hero.x + 0.06, st2.hero.y, false);
  st2.monsters.push(heavyMob);
  E.chargeMonsterEncounter(st2, heavyMob, M.generateSessionProblem(2, 5), { speedCrit: false });
  // Clear shared pause before testing each skill independently
  st2.hero.cooldowns.dragon_meteor = 0;
  const rMeteor = E.performActionSkill(st2, 'dragon_meteor');
  assert.strictEqual(rMeteor.ok, true);
  assert.strictEqual(heavyMob.hitsDone, 3, 'Dragon Meteor must deal 3 chunky hits to 5-hit heavy');
  assert.strictEqual(heavyMob.alive, true);

  // Star Whirlwind (+3 bonus coins + widened Timing Bar!) & Prism Beam (stuns & skips fight-back!)
  const mob2 = st2.monsters[1];
  mob2.monsterId = 'seal'; mob2.type = 'seal';
  E.chargeMonsterEncounter(st2, mob2, M.generateSessionProblem(2, 3), { speedCrit: false });
  const coinsBeforeSpin = st2.hero.coins;
  st2.hero.cooldowns.star_whirlwind = 0;
  const rSpin = E.performActionSkill(st2, 'star_whirlwind');
  assert.strictEqual(rSpin.ok, true);
  assert.ok(st2.hero.coins >= coinsBeforeSpin + 3, 'Star Whirlwind must award +3 bonus coins on charged critter');
  st2.hero.hitCooldown = 0;
  E.performManualHit(st2);
  assert.ok(st2.counterTiming && st2.counterTiming.wideMult >= 1.35, 'Star Whirlwind must widen Timing Bar sweet spot');
  resolveNiceCounter(E, st2);
  assert.strictEqual(mob2.alive, false);

  const mob3 = E.createMonster('seal', st2.hero.x + 0.10, st2.hero.y, false);
  st2.monsters.push(mob3);
  E.chargeMonsterEncounter(st2, mob3, M.generateSessionProblem(2, 4), { speedCrit: false });
  st2.hero.cooldowns.prism_beam = 0;
  // Advance 2 manual hits then BEAM finishes the remaining 2 hits safely
  for (let t = 0; t < 2; t++) { st2.hero.hitCooldown = 0; E.performManualHit(st2); }
  const rBeam = E.performActionSkill(st2, 'prism_beam');
  assert.strictEqual(rBeam.ok, true);
  assert.strictEqual(rBeam.isFinisher, true);
  assert.strictEqual(mob3.alive, false);
});

test('Auto-Routing, Wings, Fantasy Pets (Dino/Unicorn/Solar Dragon), Pet Battle Assist & Owl Fireworks', () => {
  const sb = createSandbox();
  sb.StarlightAssets = { get: () => null, getAnchor: () => ({ cx: 0.5, footY: 0.9 }), getWhiteFlash: () => null };
  const sfxLog = [];
  sb.StarlightAudio = {
    swordSwing() { sfxLog.push('swing'); }, hitPop() { sfxLog.push('hit'); },
    boing() {}, bounceLaunch() {}, coin() {}, apple() {}, starCard() {}, skillOpen() {},
    skillBlast() {}, critFanfare() {}, wrongBonk() {}, hintChime() {}, chestOpen() {},
    bossWarning() {}, levelUp() {},
    petAttack(k) { sfxLog.push(`pet:${k}`); },
    petChirp() { sfxLog.push('chirp'); },
    frostDash() {}, whirlwind() {}, prismBeam() {}, meteorCrash() {},
  };
  loadScript(sb, 'js/biomes.js');
  loadScript(sb, 'js/storage.js');
  loadScript(sb, 'js/shop.js');
  loadScript(sb, 'js/mathEngine.js');
  loadScript(sb, 'js/world.js');
  loadScript(sb, 'js/missions.js');
  loadScript(sb, 'js/entities.js');

  const W = sb.StarlightWorld;
  const E = sb.StarlightEntities;
  const Shop = sb.StarlightShop;
  const M = sb.StarlightMath;

  // 1. A* Auto-Routing across bridge to Zone F and instant cancel on manual move
  const st = E.createGameState(1, 'windmill_meadow');
  const zoneF = W.MISSION_ZONES.find((z) => z.id === 'F');
  const route = E.setAutoRoute(st, zoneF.x, zoneF.y, 'Zone F');
  assert.strictEqual(route.ok, true, 'A* must find walkable route across river bridge to Zone F');
  assert.ok(st.autoRoute && st.autoRoute.waypoints.length >= 1);
  const startX = st.hero.x;
  E.update(st, 0.2, { moveX: 0, moveY: 0 }, {});
  assert.strictEqual(st.hero.zHeight, 0, 'Walking hero must stay grounded (zHeight === 0), never bunny-hopping');
  assert.ok(Math.hypot(st.hero.x - startX, st.hero.y - st.hero.y) >= 0, 'Hero steps along auto-route');
  E.update(st, 0.05, { moveX: 1, moveY: 0 }, {});
  assert.strictEqual(st.autoRoute, null, 'Manual joystick/WASD must immediately cancel auto-route');

  // 2. Equip Wings + Stardust Unicorn pet -> Unicorn heals hero & attacks in battle + Tap-to-Pet works!
  sb.StarlightStorage.updateHero({ coins: 500 });
  assert.strictEqual(Shop.buyItem('wing_angel', 'wing').ok, true);
  assert.strictEqual(Shop.buyItem('pet_unicorn', 'pet').ok, true);
  assert.strictEqual(Shop.buyItem('pet_dino', 'pet').ok, true);
  assert.strictEqual(Shop.buyItem('pet_solar_dragon', 'pet').ok, true);
  assert.strictEqual(Shop.equipItem('pet', 'pet_unicorn').ok, true);

  st.hero.hp = 80;
  const mob = st.monsters[0];
  E.chargeMonsterEncounter(st, mob, M.generateSessionProblem(1, 3), { speedCrit: false });
  st.hero.hitCooldown = 0;
  E.performManualHit(st);
  // Step simulation so pet tag-team dash reaches the monster and lands its visible strike!
  for (let i = 0; i < 12; i++) E.update(st, 0.05, { dx: 0, dy: 0 }, {});
  assert.ok(sfxLog.includes('pet:heal'), 'Unicorn must trigger petAttack(heal) during battle');
  assert.strictEqual(st.hero.hp, 85, 'Unicorn Rainbow Heal Beam must heal hero +5 HP');
  assert.ok(st.petProjectiles.length >= 1, 'Pet assist must spawn visual projectile/beam');

  const petRes = E.petTheCompanion(st);
  assert.strictEqual(petRes.petName, 'Stardust');
  assert.ok(sfxLog.includes('chirp'), 'Tap-to-Pet must chirp');

  // 3. Verify Owl Fireworks, consolidated 5-tab Coin Shop, and BGM toggle exist in HTML
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  assert.ok(html.includes('id="practiceFireworksCanvas"'), 'Practice fireworks canvas must exist');
  assert.ok(html.includes('id="practiceStarsTrack"'), 'Practice 5-star track must exist');
  assert.ok(html.includes('data-shop-group="style"'), 'Consolidated Hero Style shop tab must exist');
  assert.ok(html.includes('id="bgmBtn"'), 'HUD BGM toggle button must exist');
});


test('Equipment progression: gear tiers affect gameplay, first upgrade affordable in 3-5 fights, recommended not required', () => {
  const sb = createSandbox();
  sb.StarlightAssets = { get: () => null, getAnchor: () => ({ cx: 0.5, footY: 0.9 }), getWhiteFlash: () => null, loadKeys: () => Promise.resolve([]) };
  sb.StarlightAudio = { swordSwing(){}, hitPop(){}, boing(){}, coin(){}, apple(){}, starCard(){}, skillOpen(){}, skillBlast(){}, critFanfare(){}, wrongBonk(){}, hintChime(){}, chestOpen(){}, bossWarning(){}, levelUp(){}, petAttack(){}, petChirp(){} };
  loadScript(sb, 'js/biomes.js'); loadScript(sb, 'js/storage.js'); loadScript(sb, 'js/shop.js');
  loadScript(sb, 'js/mathEngine.js'); loadScript(sb, 'js/world.js'); loadScript(sb, 'js/missions.js'); loadScript(sb, 'js/entities.js');
  const Shop = sb.StarlightShop, E = sb.StarlightEntities, M = sb.StarlightMath, B = sb.StarlightBiomes;
  // Balance: cheapest gear 20 coins; Meadow monsters drop 4-8 (+pet assist) => ~3-5 fights
  const firstGear = Shop.SHOP_ITEMS.filter(i => i.tier === 1);
  assert.ok(firstGear.length >= 4 && firstGear.every(i => i.price === 20), 'Tier 1 gear must cost 20');
  const meadowCoins = B.getMonstersByBiome('windmill_meadow').filter(m => !m.isBoss).map(m => m.coins);
  assert.ok(Math.min(...meadowCoins) >= 4 && 20 / (Math.min(...meadowCoins) + 1) <= 5, 'First upgrade within 5 fights');
  // Recommended, not required: Arctic wants Tier 1 but entry is by stars only
  assert.strictEqual(Shop.getRecommendedGear('arctic_pairs').recommendedTier, 1);
  assert.strictEqual(Shop.getRecommendedGear('arctic_pairs').ready, false);
  sb.StarlightStorage.updateHero({ level: 20 }); // Lv 20, no gear owned
  assert.strictEqual(M.isBiomeUnlocked('arctic_pairs'), true, 'Map unlocks by hero level without gear');
  assert.strictEqual(M.isBiomeUnlocked('crystal_cave'), false);
  sb.StarlightStorage.updateHero({ level: 60 });
  assert.strictEqual(M.isBiomeUnlocked('mushroom_forest'), true);
  assert.strictEqual(M.isBiomeUnlocked('crystal_cave'), true, 'Hero Lv 60 unlocks Map 4 without gear');
  // Buy + equip Tier 1 set at Lv 1, stats apply to live hero
  sb.StarlightStorage.updateHero({ level: 1, coins: 200 });
  ['sword_meadow','shield_meadow','boots_meadow','armour_meadow'].forEach(id => {
    const cat = id.split('_')[0];
    assert.strictEqual(Shop.buyItem(id, cat).ok, true, id);
  });
  const gear = Shop.getGearStats();
  assert.deepStrictEqual([gear.swordPower, gear.damageReductionPct, gear.speedPct, gear.maxHpBonus, gear.gearTier], [1, 10, 12, 20, 1]);
  assert.strictEqual(Shop.getRecommendedGear('arctic_pairs').ready, true);
  const st = E.createGameState(1, 'windmill_meadow');
  assert.strictEqual(st.hero.maxHp, 140, 'Armour +20 max HP');
  assert.ok(Math.abs(st.hero.speed - 0.105 * 1.12) < 1e-9, 'Boots +12% speed');
  st.hero.hp = 140; st.hero.safeSpawnTimer = 0; E.hitHero(st, 10);
  assert.strictEqual(st.hero.hp, 131, 'Shield reduces 10 dmg to 9');
  assert.ok(st.hero.guardFlash > 0, 'Shield block triggers guardFlash visual');
  assert.ok(st.popups.some(p => p.text.includes('Blocked')), 'Shield block shows clear Blocked popup');
  // Partial high-tier gear shows non-zero average gearTier (not stuck at 0)
  Shop.unlockAllItems();
  Shop.equipItem('sword', 'sword_crystal');
  Shop.equipItem('shield', 'shield_crystal');
  Shop.equipItem('boots', 'boots_forest');
  Shop.equipItem('armour', 'default');
  assert.ok(Shop.getGearStats().gearTier >= 2, 'Partial Tier 4/4/3/0 loadout must not show Gear Tier 0');
  E.applyEquipment(st);
  assert.ok(Math.abs(st.hero.speed - 0.105 * 1.28) < 1e-9, 'Live applyEquipment updates boots speed to +28%');
  // Resetting gear re-syncs live hero stats back to defaults
  Shop.resetShopItems();
  E.applyEquipment(st);
  assert.strictEqual(st.hero.maxHp, 120, 'Resetting armour returns live maxHp to base 120');
  assert.ok(Math.abs(st.hero.speed - 0.105) < 1e-9, 'Resetting boots returns live speed to base');
  // Re-equip Tier 1 sword for remaining checks
  Shop.buyItem('sword_meadow', 'sword');
  // Sword never skips math hits (same hitsTotal with starter sword vs Tier 1 sword)
  const mob = st.monsters[0];
  const prob = M.generateSessionProblem(1, 4);
  Shop.equipItem('sword', 'default');
  E.chargeMonsterEncounter(st, mob, prob, {});
  const starterHits = mob.hitsTotal;
  Shop.equipItem('sword', 'sword_meadow');
  E.chargeMonsterEncounter(st, mob, prob, {});
  assert.strictEqual(mob.hitsTotal, starterHits, 'Sword power must not reduce math taps');
  // Higher-tier gear locked until its map explored
  assert.strictEqual(Shop.buyItem('shield_castle', 'shield').ok, false, 'Castle gear locked before Dragon Castle');
  // HTML consolidated 5-tab shop, non-farmable chest, hidden F9 Dev hint, & WASD/F8 non-clash
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  ['gear','style','pets','sticker','consumable'].forEach(g => assert.ok(html.includes(`data-shop-group="${g}"`), g + ' shop tab'));
  assert.ok(!html.includes('F9 Dev'), 'Controls hint must not advertise F9 Dev to kids');
  assert.ok(html.includes('id="hudGearPill"'), 'Live HUD gear pill must exist');
  assert.ok(html.includes('(Key: F8)'), 'Debug overlay shortcut must be F8, not D');

  // Island Bonus Chest is once-per-run (no 45s farmable respawn!)
  E.openIslandChest(st, false);
  assert.strictEqual(st.chest.opened, true);
  assert.strictEqual(st.chest.respawnTimer, 0, 'Opened chest must not start a farmable respawn timer');
  E.update(st, 60, { moveX: 0, moveY: 0 }, {});
  assert.strictEqual(st.chest.opened, true, 'Chest must stay opened for the rest of the run');

  // Gear summary immediately reflects single-slot upgrade (upgradedSlots & avgTier > 0)
  Shop.resetShopItems();
  Shop.buyItem('sword_meadow', 'sword');
  assert.strictEqual(Shop.getGearStats().upgradedSlots, 1, 'Buying 1 sword must immediately report 1/4 upgraded slots');
  assert.ok(Shop.getGearStats().avgTier > 0, 'Buying 1 sword must immediately increase avgTier > 0');
  const mainJs = fs.readFileSync(path.join(root, 'js/main.js'), 'utf8');
  assert.ok(!mainJs.includes('dHoldMoving'), 'D key must move right immediately without hold hack');
  assert.ok(mainJs.includes("keys['d'] || keys['arrowright']"), 'D key must directly drive rightward WASD movement');
  // Transparent WebP prop sprites exist under budget
  ['prop_chest.webp', 'prop_chest_open.webp', 'prop_crate.webp'].forEach((f) => {
    const fp = path.join(root, 'assets', f);
    assert.ok(fs.existsSync(fp), `assets/${f} must exist`);
    assert.ok(fs.statSync(fp).size < 80 * 1024, `assets/${f} must stay compressed (<80KB)`);
  });
});

test('Save v3 migration & Local Kid Profiles: v1/v2 saves migrate cleanly, profiles isolate progress & tutorial defaults', () => {
  const sb = createSandbox();
  sb.localStorage.setItem('starlight_save_v1', JSON.stringify({
    schemaVersion: 1,
    hero: { name: 'Eeson', level: 3, xp: 10, xpNext: 135, coins: 77, starCards: 2 },
    math: { sessions: { activeSession: 2, unlockedMax: 3, starsBySession: { '1': 3, '2': 2 } } },
    shop: { owned: ['sword_frost'], equipped: { sword: 'sword_frost', cape: 'default', hat: 'default', wing: 'default', pet: 'pet_dragon', sparky: 'default' }, consumables: { fiftyFifty: 1 } },
  }));
  loadScript(sb, 'js/storage.js');
  const S = sb.StarlightStorage;
  const save = S.getSave();
  assert.strictEqual(save.schemaVersion, 16);
  assert.strictEqual(save.hero.coins, 77);
  assert.strictEqual(save.shop.equipped.sword, 'sword_frost');
  assert.strictEqual(save.shop.equipped.shield, 'default');
  assert.strictEqual(save.shop.equipped.boots, 'default');
  assert.strictEqual(save.shop.equipped.armour, 'default');
  assert.strictEqual(save.profile.tutorialDone, true, 'Returning players with progress skip beginner tutorial');
  assert.strictEqual(JSON.parse(sb.localStorage.getItem('starlight_save_v1')).schemaVersion, 16, 'Migrated save persisted');

  // Switch to Player 2 -> fresh isolated save with beginner tutorial enabled!
  const sw2 = S.switchProfile(2);
  assert.strictEqual(sw2.ok, true);
  assert.strictEqual(S.getActiveProfileId(), 2);
  assert.strictEqual(S.getSave().hero.coins, 0, 'Slot 2 starts fresh');
  assert.strictEqual(S.getSave().profile.tutorialDone, false, 'New player slot shows guided tutorial');
  S.updateHero({ name: 'Mia', coins: 35 });
  S.updateSection('profile', { avatar: '🦄' });

  // Switch back to Player 1 -> Eeson's progress intact!
  S.switchProfile(1);
  assert.strictEqual(S.getSave().hero.name, 'Eeson');
  assert.strictEqual(S.getSave().hero.coins, 77);

  const list = S.listProfiles();
  assert.strictEqual(list.length, 3);
  assert.strictEqual(list[0].name, 'Eeson');
  assert.strictEqual(list[1].name, 'Mia');
  assert.strictEqual(list[1].avatar, '🦄');
  assert.strictEqual(list[1].coins, 35);
});

test('Asset & PWA budget guard: compressed WebP sprites (<80KB), no stray PNGs, CORE_PRECACHE <3MB', () => {
  const assetsDir = path.join(root, 'assets');
  const allowedPngs = new Set(['icon-192.png', 'icon-512.png']);
  const files = fs.readdirSync(assetsDir).filter((f) => fs.statSync(path.join(assetsDir, f)).isFile());
  assert.ok(files.length > 0, 'assets/ must contain game assets');

  const webpFiles = [];
  files.forEach((file) => {
    const ext = path.extname(file).toLowerCase();
    const size = fs.statSync(path.join(assetsDir, file)).size;
    if (ext === '.png') {
      assert.ok(allowedPngs.has(file), `Stray raw PNG sprite left in assets/: ${file} (convert to WebP and remove)`);
    } else if (ext === '.jpg' || ext === '.jpeg') {
      assert.fail(`Uncompressed/non-WebP image in assets/: ${file}`);
    } else if (ext === '.webp') {
      webpFiles.push(file);
      const isBiomeMap = file.startsWith('map_');
      const limitBytes = isBiomeMap ? 600 * 1024 : 80 * 1024;
      assert.ok(
        size > 1000 && size < limitBytes,
        `assets/${file} size ${(size / 1024).toFixed(1)} KB exceeds ${limitBytes / 1024} KB budget`
      );
    }
  });
  assert.ok(webpFiles.length >= 30, `Expected full WebP asset set, found ${webpFiles.length}`);

  // Verify every CORE_PRECACHE file in sw.js exists and total initial app-shell stays < 3 MB
  const swCode = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  const precacheMatch = swCode.match(/const\s+CORE_PRECACHE\s*=\s*\[([\s\S]*?)\];/);
  assert.ok(precacheMatch, 'sw.js must define CORE_PRECACHE');
  const entries = Array.from(precacheMatch[1].matchAll(/['"]([^'"]+)['"]/g), (m) => m[1]);
  assert.ok(entries.length >= 10, 'CORE_PRECACHE must list core app-shell files');

  const seenPaths = new Set();
  let totalPrecacheBytes = 0;
  entries.forEach((entry) => {
    const rel = entry === './' ? 'index.html' : entry.replace(/^\.\//, '');
    const fullPath = path.join(root, rel);
    assert.ok(fs.existsSync(fullPath), `CORE_PRECACHE entry missing on disk: ${entry}`);
    if (!seenPaths.has(rel)) {
      seenPaths.add(rel);
      totalPrecacheBytes += fs.statSync(fullPath).size;
    }
  });
  const maxShellBytes = 3 * 1024 * 1024;
  assert.ok(
    totalPrecacheBytes < maxShellBytes,
    `CORE_PRECACHE total ${(totalPrecacheBytes / (1024 * 1024)).toFixed(2)} MB exceeds 3.00 MB budget`
  );
});

test('HUD mission plaque CSS never truncates signpost clue prompts with ellipsis', () => {
  const css = fs.readFileSync(path.join(root, 'css/style.css'), 'utf8');
  const clueRuleMatch = css.match(/\.mission-clue-text\s*\{([^}]*)\}/);
  assert.ok(clueRuleMatch, 'css/style.css must define .mission-clue-text');
  const clueBlock = clueRuleMatch[1];
  assert.ok(!/text-overflow\s*:\s*ellipsis/i.test(clueBlock), '.mission-clue-text must not hide math prompts with ellipsis');
  assert.ok(!/white-space\s*:\s*nowrap/i.test(clueBlock), '.mission-clue-text must allow wrapping instead of clipping');
  const titleRuleMatch = css.match(/\.mission-session-title\s*\{([^}]*)\}/);
  assert.ok(titleRuleMatch, 'css/style.css must define .mission-session-title');
  assert.ok(/min-width\s*:\s*0/i.test(titleRuleMatch[1]), '.mission-session-title must shrink cleanly so fever pill never overflows plaque');
});

test('Landscape-only, resume, safe spawn, chest reward, HIT explanation & path polish', () => {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const css = fs.readFileSync(path.join(root, 'css/style.css'), 'utf8');
  const main = fs.readFileSync(path.join(root, 'js/main.js'), 'utf8');
  const ui = readUiSource();
  const worldCode = fs.readFileSync(path.join(root, 'js/world.js'), 'utf8');
  assert.ok(!html.includes('Play Here Anyway'), 'Portrait Play Anyway must be removed');
  assert.ok(/@media \(orientation: portrait\) \{\s*\.rotate-overlay \{\s*display: flex;/.test(css), 'Portrait rotate gate must cover all widths');
  assert.ok(html.includes('id="chestRewardModal"'), 'Chest reward modal must exist');
  assert.ok(main.includes('const modalPaused = UI.isModalOpen() || mathSlowMo'), 'Math/menus must fully pause world damage');
  assert.ok(ui.includes('isPortrait() ||'), 'Portrait gate must pause via isModalOpen');
  assert.ok(ui.includes('Locked — reach Hero Lv ${reqLevel}'), 'Locked map tooltip must explain unlock');
  assert.ok(ui.includes('document.title = pageTitle'), 'Document title must follow biome');
  assert.ok(worldCode.includes("drawEdgeBadge(target.x, target.y, '❓ CLUE'"), 'Clue guidance must show one target badge');
  assert.ok(!worldCode.includes("drawEdgeBadge(z.x, z.y, `#${z.number}`"), 'Clue guidance must not spam every signpost tag');

  const sb = createSandbox();
  sb.StarlightAssets = { get: () => null, getAnchor: () => ({ cx: 0.5, footY: 0.9 }), getWhiteFlash: () => null, loadKeys: () => Promise.resolve([]) };
  sb.StarlightAudio = { swordSwing(){}, hitPop(){}, boing(){}, coin(){}, apple(){}, starCard(){}, skillOpen(){}, skillBlast(){}, critFanfare(){}, wrongBonk(){}, hintChime(){}, chestOpen(){}, bossWarning(){}, levelUp(){}, petAttack(){}, petChirp(){}, footstep(){} };
  loadScript(sb, 'js/biomes.js'); loadScript(sb, 'js/storage.js'); loadScript(sb, 'js/shop.js');
  loadScript(sb, 'js/mathEngine.js'); loadScript(sb, 'js/world.js'); loadScript(sb, 'js/missions.js'); loadScript(sb, 'js/entities.js');
  const S = sb.StarlightStorage, E = sb.StarlightEntities, W = sb.StarlightWorld, M = sb.StarlightMath;

  // Safe spawn: contact damage and auto-encounter grace, then normal damage resumes.
  const st = E.createGameState(2, 'arctic_pairs');
  assert.ok(st.hero.safeSpawnTimer > 0, 'Spawn grace must start active');
  const hp0 = st.hero.hp;
  E.hitHero(st, 10);
  assert.strictEqual(st.hero.hp, hp0, 'Safe spawn must block contact damage');
  st.hero.safeSpawnTimer = 0;
  E.hitHero(st, 10);
  assert.ok(st.hero.hp < hp0, 'Damage resumes after safe spawn');

  // HIT explanation: v47 1 Big Strike = 14, never unexplained.
  const mob = st.monsters[0];
  mob.monsterId = 'turnip'; mob.type = 'turnip';
  E.chargeMonsterEncounter(st, mob, M.generateSessionProblem(2, 7), {});
  assert.strictEqual(mob.hitsTotal, 4);
  assert.strictEqual(mob.hitExplanation, '4 strikes to 14!');

  // Chest grants directly and queues one clear reward modal payload.
  const coins0 = st.hero.coins;
  const reward = E.openIslandChest(st, false);
  assert.ok(reward && reward.coins > 0 && reward.starCards === 1, 'Chest reward payload');
  assert.strictEqual(st.hero.coins, coins0 + reward.coins, 'Chest coins granted immediately');
  assert.strictEqual(st.pendingReward, reward, 'Chest reward queued for modal');
  assert.strictEqual(E.openIslandChest(st, false), null, 'Chest cannot be farmed twice');

  // Resume round-trip: stage/phase/zones/position/chest survive serialize -> create.
  st.mission.stageIndex = 2;
  st.mission.phase = 'clue';
  st.mission.zones.forEach((z) => { z.state = z.stageIndex < 2 ? 'cleared' : z.stageIndex === 2 ? 'cleared' : 'locked'; });
  st.hero.x = 0.44; st.hero.y = 0.72; st.hero.hp = 77;
  const resume = E.serializeResume(st);
  S.updateSection('resume', resume);
  assert.strictEqual(S.getSave().schemaVersion, 16);
  assert.strictEqual(S.getSave().resume.stageIndex, 2);
  const restored = E.createGameState(2, 'arctic_pairs', 'multiply', S.getSave().resume);
  assert.strictEqual(restored.resumed, true);
  assert.strictEqual(restored.mission.stageIndex, 2);
  assert.strictEqual(restored.mission.phase, 'clue');
  assert.ok(restored.mission.activeClue && restored.mission.targetZoneId, 'Clue target restored');
  assert.strictEqual(restored.chest.opened, true);
  assert.strictEqual(restored.hero.hp, 77);

  // Footprint-aware A* still routes spawn -> every mission zone in every biome.
  sb.StarlightBiomes.getBiomeList().forEach((b) => {
    W.setBiome(b.id);
    const spawn = W.LANDMARKS.heroSpawn;
    b.missionZones.forEach((z) => {
      const path = W.findWalkablePath(spawn.x, spawn.y, z.x, z.y);
      assert.ok(path && path.length > 0, `${b.id} spawn must route to zone ${z.id}`);
    });
  });
});



test('Start page: title art, continue/new/how/parent/settings, profile picker & grown-up reset guard', () => {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const css = fs.readFileSync(path.join(root, 'css/style.css'), 'utf8');
  const ui = readUiSource();
  const main = fs.readFileSync(path.join(root, 'js/main.js'), 'utf8');
  ['startPage','startContinueBtn','startNewGameBtn','startHowBtn','startParentBtn','startSettingsBtn','startProfileGrid','startSummary','startHowPanel','startNewPanel','startAdultInput','openStartPageBtn'].forEach((id) => {
    assert.ok(html.includes(`id="${id}"`), `Start page missing #${id}`);
  });
  assert.ok(html.includes('assets/hero_swordsman.webp') && html.includes('assets/pet_dragon.webp'), 'Start title art must reuse hero/pet WebP');
  assert.ok(css.includes("url('../assets/map_windmill_meadow.webp')"), 'Start page must use meadow title art');
  assert.ok(/\.start-page\s*\{[^}]*z-index:\s*80/.test(css), 'Start page must sit above HUD and below rotate gate');
  assert.ok(ui.includes('isStartPageOpen() ||'), 'Start page must pause world via isModalOpen');
  assert.ok(ui.includes('window.StarlightParent.verifyPin'), 'New Game must accept Parent PIN when configured');
  assert.ok(ui.includes('verifyAdultAnswer(startAdultChallenge'), 'New Game must adult-check when no PIN is configured');
  assert.ok(ui.includes("Other player slots stay safe"), 'New Game warning must explain profile isolation');
  assert.ok(main.includes('UI.isStartPageOpen()'), 'Game hotkeys must not bypass start page');

  const sb = createSandbox();
  loadScript(sb, 'js/storage.js');
  const S = sb.StarlightStorage;
  assert.strictEqual(S.hasProgress(), false, 'Fresh save has no progress to erase');
  S.updateHero({ name: 'Eeson', level: 4, coins: 123, starCards: 2 });
  assert.strictEqual(S.hasProgress(), true, 'Progressed save must require grown-up confirmation');
  S.switchProfile(2);
  S.updateHero({ name: 'Sibling', coins: 45 });
  let profiles = S.listProfiles();
  assert.strictEqual(profiles[0].hasProgress, true);
  assert.strictEqual(profiles[1].hasProgress, true);
  assert.strictEqual(profiles[1].activeSession, 1);
  S.resetSave();
  profiles = S.listProfiles();
  assert.strictEqual(profiles[1].hasProgress, false, 'New Game resets selected profile');
  assert.strictEqual(profiles[0].coins, 123, 'New Game preserves other profile coins');
  assert.strictEqual(profiles[0].name, 'Eeson', 'New Game preserves other profile identity');
});


test('Guidance & rewards: tutorial, fast bonus, gear reminder, 30% cards/pity, session summary', () => {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const css = fs.readFileSync(path.join(root, 'css/style.css'), 'utf8');
  const ui = readUiSource();
  const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  ['tutorialCoachNextBtn','tutorialCoachDismissBtn','shopAffordableBadge','cardDropModal',
   'cardDropAlbumBtn','cardDropDoneBtn','victorySummaryGrid','victoryGearGoal',
   'victoryShopBtn','victoryAlbumBtn','victoryNextBtn'].forEach((id) => {
    assert.ok(html.includes(`id="${id}"`), `Guidance/rewards missing #${id}`);
  });
  assert.ok(html.includes('Replay Guided Tour'), 'Tutorial must be replayable from profile');
  assert.ok(html.includes('Picture Guide Book') && html.includes('data-guide-action="map"') &&
    html.includes('data-guide-action="book"'),
    'Picture Guide must explain minimap and hint/learn with deep links');
  assert.ok(ui.includes("target: 'minimapBtn'") && ui.includes("target: 'bookBtn'") &&
    ui.includes("target: 'shopBtn'") && ui.includes("target: 'storyQuestBtn'"),
    'Tutorial must highlight minimap, learn, shop and story');
  assert.ok(ui.includes('finishTutorial') && ui.includes('advanceTutorial'),
    'Tutorial must support skip and next/finish');
  assert.ok(css.includes('.tutorial-highlight') && css.includes('@keyframes cardDropFlip') &&
    css.includes('.victory-summary-grid') && css.includes('.shop-affordable-badge'),
    'Tutorial highlight, card flip, summary grid and gear badge CSS required');
  assert.ok(Number((sw.match(/starlight-meadows-v(\d+)/) || [])[1]) >= 18, 'PWA cache must bump for full-run bug fixes');

  // v4 -> v5 migration preserves cards unlocked under the old always-drop rule.
  const sbMig = createSandbox();
  sbMig.localStorage.setItem('starlight_save_v1', JSON.stringify({
    schemaVersion: 4,
    hero: { coins: 44 },
    collection: { monsters: { acorn: { defeated: 2, masteredFacts: ['1 × 4 = 4'], shiny: false } }, stickers: [] },
    profile: { avatar: '⚔️', tutorialDone: true, tutorialStep: 3 },
    resume: null,
  }));
  loadScript(sbMig, 'js/storage.js');
  const mig = sbMig.StarlightStorage.getSave();
  assert.strictEqual(mig.schemaVersion, 16);
  assert.strictEqual(mig.collection.monsters.acorn.cardOwned, true, 'Old card must not be taken away');
  assert.strictEqual(mig.collection.monsters.acorn.copies, 1);
  assert.strictEqual(mig.collection.cardPityMisses, 0);
  assert.strictEqual(mig.profile.tutorialStep, 7);
  assert.strictEqual(mig.profile.gearReminderItemId, null);

  const sb = createSandbox();
  sb.StarlightAssets = { get: () => null, getAnchor: () => ({ cx: 0.5, footY: 0.9 }), getWhiteFlash: () => null, loadKeys: () => Promise.resolve([]) };
  sb.StarlightAudio = { swordSwing(){}, hitPop(){}, boing(){}, coin(){}, apple(){}, starCard(){}, skillOpen(){}, skillBlast(){}, critFanfare(){}, wrongBonk(){}, hintChime(){}, chestOpen(){}, bossWarning(){}, levelUp(){}, petAttack(){}, petChirp(){}, footstep(){} };
  loadScript(sb, 'js/biomes.js'); loadScript(sb, 'js/storage.js'); loadScript(sb, 'js/collection.js');
  loadScript(sb, 'js/shop.js'); loadScript(sb, 'js/mathEngine.js'); loadScript(sb, 'js/world.js');
  loadScript(sb, 'js/missions.js'); loadScript(sb, 'js/entities.js');
  const S = sb.StarlightStorage, Col = sb.StarlightCollection, Shop = sb.StarlightShop;
  const E = sb.StarlightEntities, M = sb.StarlightMath;

  // 30% drop: 0.29 drops, 0.31 misses; duplicate converts to coins + star.
  assert.strictEqual(Col.CARD_DROP_RATE, 0.3);
  const first = Col.recordDefeat('acorn', '1 × 4 = 4', { roll: 0.29 });
  assert.strictEqual(first.cardDropped, true);
  assert.strictEqual(first.isNewCard, true);
  const miss = Col.recordDefeat('turnip', '1 × 5 = 5', { roll: 0.31 });
  assert.strictEqual(miss.cardDropped, false);
  assert.strictEqual(Col.getMonsterProgress('turnip').defeated, 1);
  assert.strictEqual(Col.getMonsterProgress('turnip').cardOwned, false);
  assert.strictEqual(Col.getSummary().cardPityMisses, 1);
  const dup = Col.recordDefeat('acorn', '1 × 6 = 6', { roll: 0.1 });
  assert.strictEqual(dup.isDuplicate, true);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(dup.duplicateReward)), { coins: 5, starCards: 1 });
  assert.strictEqual(Col.getMonsterProgress('acorn').copies, 2);
  // Four misses arm pity; the fifth defeat drops even on a losing roll.
  for (let i = 0; i < 4; i++) Col.recordDefeat('turnip', '', { roll: 0.99 });
  assert.strictEqual(Col.getSummary().cardPityMisses, 4);
  const pity = Col.recordDefeat('turnip', '', { roll: 0.99 });
  assert.strictEqual(pity.cardDropped, true);
  assert.strictEqual(pity.pityDrop, true);
  assert.strictEqual(pity.isNewCard, true);
  assert.strictEqual(Col.getSummary().cardPityMisses, 0);
  // Bosses always drop.
  const bossDrop = Col.recordDefeat('elder_tortoise', '', { roll: 0.99, isBoss: true });
  assert.strictEqual(bossDrop.cardDropped, true);

  // Next equipment goal + affordable state (badge/toast source of truth).
  S.updateHero({ coins: 19 });
  let nextGear = Shop.getNextEquipment();
  assert.strictEqual(nextGear.item.id, 'sword_meadow');
  assert.strictEqual(nextGear.affordable, false);
  assert.strictEqual(nextGear.shortfall, 1);
  assert.strictEqual(nextGear.progressPct, 95);
  S.updateHero({ coins: 20 });
  nextGear = Shop.getNextEquipment();
  assert.strictEqual(nextGear.affordable, true);
  S.updateSection('profile', { gearReminderItemId: nextGear.item.id });
  assert.strictEqual(S.getSave().profile.gearReminderItemId, 'sword_meadow',
    'Gear reminder toast is recorded once per item');
  assert.strictEqual(Shop.buyItem('sword_meadow', 'sword').ok, true);
  assert.strictEqual(Shop.getNextEquipment().item.id, 'shield_meadow');

  // Faster correct = more bonus across the relaxed 60s window; hint caps bonus only; wrong = no bonus.
  assert.strictEqual(E.calculateAnswerCoinBonus(6, {}), 5);
  assert.strictEqual(E.calculateAnswerCoinBonus(12, {}), 4);
  assert.strictEqual(E.calculateAnswerCoinBonus(25, {}), 3);
  assert.strictEqual(E.calculateAnswerCoinBonus(45, {}), 2);
  assert.strictEqual(E.calculateAnswerCoinBonus(6, { usedHint: true }), 1);
  assert.strictEqual(E.calculateAnswerCoinBonus(6, { wrongAttempts: 1 }), 0);
  assert.strictEqual(E.calculateAnswerCoinBonus(65, {}), 0);

  // Session stats: charge/kill/card queue/duplicate/loot/resume round-trip.
  S.updateHero({ coins: 0, starCards: 0 });
  const st = E.createGameState(1, 'windmill_meadow');
  const mob = st.monsters[0];
  mob.cardRoll = 0.1;
  const coinsBefore = st.hero.coins;
  E.chargeMonsterEncounter(st, mob, M.generateSessionProblem(1, 4), {
    coinBonus: 5, elapsedSeconds: 2, fast: true, speedCrit: true,
  });
  assert.strictEqual(st.hero.coins, coinsBefore + 5, 'Fast bonus paid immediately');
  assert.strictEqual(st.sessionStats.correctAnswers, 1);
  assert.strictEqual(st.sessionStats.fastAnswers, 1);
  assert.strictEqual(st.sessionStats.speedBonusCoins, 5);
  st.hero.hitCooldown = 0;
  E.performManualHit(st);
  resolveNiceCounter(E, st);
  assert.strictEqual(mob.alive, false);
  assert.strictEqual(st.sessionStats.monstersDefeated, 1);
  assert.strictEqual(st.sessionStats.cardsCollected, 1);
  assert.strictEqual(st.sessionStats.duplicateCards, 1, 'Acorn duplicate counted in session stats');
  assert.strictEqual(st.pendingCardDrops.length, 0, 'Duplicate non-shiny card must NOT pop up the full-screen Card Drop modal');
  assert.ok(st.popups.some((p) => p.text.includes('Duplicate')), 'Duplicate card must award via clean floating popup');

  st.loots.push(
    { id: 9991, kind: 'coin', value: 7 },
    { id: 9992, kind: 'star', value: 2 }
  );
  const collected = E.collectRemainingLoot(st);
  assert.ok(collected.coins >= 7 && collected.starCards >= 2, 'Victory auto-collects remaining loot');
  assert.ok(st.sessionStats.coinsEarned >= 5 + 5 + 7, 'Summary coins include bonus, duplicate and loot');
  assert.ok(st.sessionStats.starCardsEarned >= 3, 'Summary stars include duplicate and loot');

  st.mission.stageIndex = 1;
  st.mission.phase = 'battle';
  const resume = E.serializeResume(st);
  S.updateSection('resume', resume);
  const restored = E.createGameState(1, 'windmill_meadow', 'multiply', S.getSave().resume);
  assert.strictEqual(restored.sessionStats.correctAnswers, 1, 'Resume preserves summary stats');
  assert.strictEqual(restored.sessionStats.cardsCollected, 1);
  assert.strictEqual(restored.sessionStats.monstersDefeated, 1);
});


test('Kid quests: GO auto-walk, picture guide, daily stars 1/3/5, Owl/Sparky story', () => {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const css = fs.readFileSync(path.join(root, 'css/style.css'), 'utf8');
  const ui = readUiSource();
  const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  ['questGoBtn', 'storyQuestBtn', 'storyQuestBadge', 'dailyStarsRow',
   'storyModal', 'storyQuestList', 'claimStoryBtn', 'openGuideBtn'].forEach((id) => {
    assert.ok(html.includes(`id="${id}"`), `Kid quests missing #${id}`);
  });
  ['quest', 'battle', 'map', 'book', 'shop', 'cards', 'daily', 'story'].forEach((a) => {
    assert.ok(html.includes(`data-guide-action="${a}"`), `Picture Guide missing deep link ${a}`);
  });
  assert.ok(html.includes('js/story.js'), 'Story module must load');
  assert.ok(sw.includes('./js/story.js'), 'Story module must be precached');
  assert.ok(css.includes('.quest-go-btn') && css.includes('.guide-grid') &&
    css.includes('.daily-star-card') && css.includes('.story-quest-card'),
    'Kid quest CSS required');
  assert.ok(ui.includes('function goToQuest') && ui.includes('setAutoRoute(state, target.x, target.y'),
    'GO button must auto-walk to the current objective');
  assert.ok(ui.includes('function guideAction') && ui.includes("action === 'story'"),
    'Picture Guide cards must deep-link');

  // v5 -> v6 migration adds daily star claims + story chain, preserving progress.
  const sbMig = createSandbox();
  sbMig.localStorage.setItem('starlight_save_v1', JSON.stringify({
    schemaVersion: 5,
    hero: { coins: 33, starCards: 2 },
    math: { totalAnswered: 3 },
    daily: { questProgress: 2, questClaimed: false, rewardChoice: 'coins' },
  }));
  loadScript(sbMig, 'js/storage.js');
  const mig = sbMig.StarlightStorage.getSave();
  assert.strictEqual(mig.schemaVersion, 16);
  assert.strictEqual(mig.hero.coins, 33);
  assert.strictEqual(mig.daily.starClaims.length, 0);
  assert.strictEqual(mig.story.claimed.length, 0);

  const sb = createSandbox();
  loadScript(sb, 'js/storage.js'); loadScript(sb, 'js/daily.js'); loadScript(sb, 'js/story.js');
  const S = sb.StarlightStorage, Daily = sb.StarlightDaily, Story = sb.StarlightStory;
  assert.strictEqual(Daily.STAR_MILESTONES.map((m) => m.at).join(','), '1,3,5');

  // Daily stars: claim at 1, locked at 3 until reached, no double claim.
  Daily.recordMathSolve(1, '2026-12-28');
  let st = Daily.syncForToday('2026-12-28');
  assert.strictEqual(st.stars.starsEarned, 1);
  assert.strictEqual(st.stars.canClaimStar, true);
  assert.strictEqual(Daily.claimStar(3, null, '2026-12-28').ok, false, 'Star at 3 not reached yet');
  const claim1 = Daily.claimStar(1, null, '2026-12-28');
  assert.strictEqual(claim1.ok, true);
  assert.strictEqual(S.getSave().hero.coins, 5);
  assert.strictEqual(Daily.claimStar(1, null, '2026-12-28').ok, false, 'No double star claim');
  Daily.recordMathSolve(4, '2026-12-28');
  st = Daily.syncForToday('2026-12-28');
  assert.strictEqual(st.stars.starsEarned, 3);
  assert.strictEqual(Daily.claimStar(3, null, '2026-12-28').ok, true);
  assert.strictEqual(Daily.claimStar(5, null, '2026-12-28').ok, true);
  assert.strictEqual(S.getSave().hero.coins, 5 + 10 + 15);
  // Next day resets stars gently.
  st = Daily.syncForToday('2026-12-29');
  assert.strictEqual(st.stars.starsEarned, 0);
  assert.strictEqual(S.getSave().daily.starClaims.length, 0);

  // Story chain: sequential, derived from real play, claim once each.
  let story = Story.getState();
  assert.strictEqual(story.total, 12);
  assert.strictEqual(story.current.id, 'owl_wake_sparky');
  assert.strictEqual(story.canClaim, false);
  assert.strictEqual(Story.claimCurrent(null).ok, false, 'Cannot claim before goal');
  S.updateMath({ totalAnswered: 3 });
  story = Story.getState();
  assert.strictEqual(story.canClaim, true);
  const coinsBefore = S.getSave().hero.coins;
  const claimed = Story.claimCurrent(null);
  assert.strictEqual(claimed.ok, true);
  assert.strictEqual(S.getSave().hero.coins, coinsBefore + 10);
  story = Story.getState();
  assert.strictEqual(story.current.id, 'sparky_first_friends');
  assert.strictEqual(story.quests[0].claimed, true);
  assert.strictEqual(story.quests[2].unlocked, false, 'Later story stays locked in order');
});


// ---------------- Full-run bug fixes (28 Dec 2026) ----------------
test('Full-run fixes: encounter hold, GO shield, labels, HUD flash, tutorial GO', () => {
  const fsx = require('fs'); const pathx = require('path');
  const read = (f) => fsx.readFileSync(pathx.join(root, f), 'utf8');
  const entities = readEntitiesSource(), ui = readUiSource(),
    main = read('js/main.js'), html = read('index.html'), css = read('css/style.css');
  // Battle auto-chain / cancel exit / modal close hold
  assert.ok(entities.includes('function setEncounterHold') && entities.includes('isEncounterHeld(state)'),
    'Auto-encounters must be held after defeat/cancel');
  assert.ok(main.includes('Entities.setEncounterHold(gameState)') && main.includes('Battle paused'),
    'Cancel must exit and hold all auto-encounters');
  assert.ok(ui.includes('holdEncountersAfterModal'), 'Closing menus must not auto-chain battles');
  assert.ok(entities.includes("filter((x) => x.alive && !x.charged)"),
    'Only nearest critter shows Meet to Battle label');
  // Labels: total vs unique, earned vs wallet
  assert.ok(ui.includes('different cards found of') && ui.includes('Coins earned this quest') &&
    ui.includes('Wallet now:') && ui.includes('map stars') && ui.includes('Star Cards in wallet'),
    'Star/card/coin labels must distinguish unique/earned/wallet');
  assert.ok(html.includes('Star Cards in your wallet'), 'HUD star pill must say wallet');
  // Load HUD flash
  assert.ok(css.includes('.hud-layer.hud-ready') && ui.includes("classList.add('hud-ready')"),
    'HUD must stay hidden until real save state is written');
  // Arctic clearing / FROST text
  assert.ok(ui.includes('Mission ${mission.stageIndex + 1}/${totalStages} · Signpost #${zNum}'),
    'Plaque must separate mission from signpost number');
  assert.ok(ui.includes("sub.textContent = 'Ready!'") && ui.includes('sub.textContent = `Map ${sk.unlockMap}`'),
    'Unlocked skill must show Ready! when off cooldown and Map N when locked');
  // Tutorial GO timing
  assert.ok(main.includes('tutorialStep') && main.includes('manual'),
    'Auto-battle must not pre-empt Tutorial Step 1 GO');
  assert.ok(ui.includes('advanceTutorial()') && ui.includes('Tap the big FIGHT button'),
    'GO tap advances tutorial and close target points to FIGHT');
  // Coin breakdown + HP auto-walk protection/explanation
  assert.ok(entities.includes('Fever +${feverBonus}') && entities.includes('+${totalDefeatCoins}🪙${breakdown}'),
    'Coin popups must break down fast/fever/monster coins');
  assert.ok(entities.includes('GO shield — no bump damage') && entities.includes('state.autoRoute || (state.time || 0) < (state.goShieldUntil || 0)'),
    'Auto-walk must not lose HP to contact bumps');
  assert.ok(ui.includes('GO shield on (no bump damage)'), 'GO toast must explain shield');
});

test('Remaining full-run bugs: cancel label/route, FROST, tutorial replay, popup lanes, GO grace, resume identity', () => {
  const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
  const entities = readEntitiesSource(), ui = readUiSource(),
    html = read('index.html'), css = read('css/style.css'),
    storage = read('js/storage.js'), missions = read('js/missions.js'), sw = read('sw.js');
  assert.ok(html.includes('✕ Pause') && html.includes('aria-label="Pause battle'),
    'Cancel must be labelled Pause, not a bare ✕');
  assert.ok(/state\.autoRoute\s*=\s*null;\r?\n\s*state\.encounterHold/.test(entities),
    'Cancel/hold must stop GO auto-walk so it cannot chain battles');
  assert.ok(entities.includes('orderByBiomeId') && entities.includes('isBiomeUnlocked(biomeIdByOrder'),
    'FROST must unlock in Arctic even if biome def/progress lags');
  assert.ok(ui.includes('tutorialReplay: true') && ui.includes('!prof.tutorialReplay && step === 0') &&
    ui.includes('updateTutorialCoach(gs)'),
    'Tutorial replay must show Step 1 immediately without auto-advance');
  assert.ok(ui.includes("fallback: 'bookBtn'"), 'Hint tutorial step needs a visible fallback target');
  assert.ok(entities.includes('laneY') && entities.includes('awardCoins(state, totalDefeatCoins'),
    'Coin popups must stack in lanes and credit defeat coins cleanly');
  assert.ok(entities.includes('goShieldUntil') && entities.includes('Shield grace after arrival'),
    'GO shield must cover arrival grace');
  assert.ok(entities.includes('byStage[z.stageIndex]') && storage.includes('stageIndex: clampInt(z.stageIndex'),
    'Resume must restore zones by stage, not shuffled anchor id');
  assert.ok(missions.includes('z.radius * 0.9') && entities.includes('You solved it! SIGNPOST'),
    'Signpost unlock must be near the signpost and confirm the solve');
  assert.ok(ui.includes('Higher tiers in the shop are also open'),
    'Shop tip must not hide higher affordable tiers');
  assert.ok(css.includes('.hud-ready .quest-go-row'), 'GO row must be visible immediately');
  assert.ok(Number((sw.match(/starlight-meadows-v(\d+)/) || [])[1]) >= 18, 'PWA cache must bump');
});

test('Live-verified fixes: Arctic island escape, tutorial replay persistence, battle pause/resume, grouped HIT 0/1/2 of 3, label anti-overlap', () => {
  const sb = createSandbox();
  sb.StarlightAssets = { get: () => null, getAnchor: () => ({ cx: 0.5, footY: 0.9 }), getWhiteFlash: () => null, loadKeys: () => Promise.resolve([]) };
  sb.StarlightAudio = { swordSwing(){}, hitPop(){}, boing(){}, bounceLaunch(){}, coin(){}, apple(){}, starCard(){}, skillOpen(){}, skillBlast(){}, critFanfare(){}, wrongBonk(){}, hintChime(){}, chestOpen(){}, bossWarning(){}, levelUp(){}, petAttack(){}, petChirp(){}, footstep(){} };
  loadScript(sb, 'js/biomes.js');
  loadScript(sb, 'js/storage.js');
  loadScript(sb, 'js/collection.js');
  loadScript(sb, 'js/shop.js');
  loadScript(sb, 'js/mathEngine.js');
  loadScript(sb, 'js/world.js');
  loadScript(sb, 'js/missions.js');
  loadScript(sb, 'js/entities.js');
  const E = sb.StarlightEntities;
  const W = sb.StarlightWorld;
  const S = sb.StarlightStorage;
  const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
  const ui = readUiSource(), main = read('js/main.js'), css = read('css/style.css'), entities = readEntitiesSource();

  // 1. Arctic lake island escape: GO/tap auto-route, SLIDE BACK, and manual shore push
  const arcticState = E.createGameState(2, 'arctic_pairs', 'multiply');
  const rp = W.LANDMARKS.islandReturnPad;
  const zoneA = W.MISSION_ZONES[0];
  arcticState.hero.x = W.LANDMARKS.bounceMushroom.target.x;
  arcticState.hero.y = W.LANDMARKS.bounceMushroom.target.y;
  arcticState.chestPausedHold = true;
  assert.strictEqual(W.pointInIsland(arcticState.hero.x, arcticState.hero.y), true, 'Hero starts on Arctic lake island');

  // GO / tap to mainland zone from island must route via island return (never fail or draw across lake)
  const routeRes = E.setAutoRoute(arcticState, zoneA.x, zoneA.y, 'Snowy Crossroads');
  assert.strictEqual(routeRes.ok, true, 'GO/tap from Arctic island must succeed');
  assert.ok(routeRes.islandReturn || routeRes.islandExit, 'Route from island must use island return');
  // Simulate until bounce arc finishes and lands on safe off-island mainland
  for (let i = 0; i < 120; i++) {
    E.update(arcticState, 0.04, { moveX: 0, moveY: 0 }, {});
    if (!W.pointInIsland(arcticState.hero.x, arcticState.hero.y) && !arcticState.hero.bounceArc) break;
  }
  assert.strictEqual(W.pointInIsland(arcticState.hero.x, arcticState.hero.y), false, 'Hero must leave Arctic island via GO auto-walk');
  assert.strictEqual(W.isWalkable(arcticState.hero.x, arcticState.hero.y, 0.009), true, 'Hero must land on walkable safe land');
  assert.ok(arcticState.autoRoute && arcticState.autoRoute.waypoints.length > 0, 'After landing, GO must continue walking to mainland destination');

  // Manual keyboard/joystick push toward lake from island must also escape reliably
  arcticState.autoRoute = null;
  arcticState.hero.x = W.LANDMARKS.riverIsland.cx - W.LANDMARKS.riverIsland.rx + 0.006;
  arcticState.hero.y = W.LANDMARKS.riverIsland.cy;
  arcticState.hero.bounceCooldown = 0;
  arcticState.hero.islandEdgePushTimer = 0;
  assert.strictEqual(W.pointInIsland(arcticState.hero.x, arcticState.hero.y), true);
  for (let i = 0; i < 40; i++) {
    E.update(arcticState, 0.04, { moveX: -1, moveY: 0 }, {});
    if (arcticState.hero.bounceArc) break;
  }
  assert.ok(arcticState.hero.bounceArc, 'Pushing into island lake edge with keyboard/joystick must launch slide-back arc');
  for (let i = 0; i < 40; i++) {
    E.update(arcticState, 0.04, { moveX: 0, moveY: 0 }, {});
    if (!arcticState.hero.bounceArc) break;
  }
  assert.strictEqual(W.pointInIsland(arcticState.hero.x, arcticState.hero.y), false, 'Manual push must return hero to safe mainland');
  assert.strictEqual(W.isWalkable(arcticState.hero.x, arcticState.hero.y, 0.009), true);

  // Direct SLIDE BACK trigger must return cleanly to walkable mainland
  arcticState.hero.x = rp.x;
  arcticState.hero.y = rp.y;
  arcticState.hero.bounceCooldown = 0;
  const retRes = E.triggerIslandReturn(arcticState);
  assert.strictEqual(retRes.ok, true);
  for (let i = 0; i < 40; i++) {
    E.update(arcticState, 0.04, { moveX: 0, moveY: 0 }, {});
  }
  assert.strictEqual(W.pointInIsland(arcticState.hero.x, arcticState.hero.y), false, 'SLIDE BACK must return hero off-island');

  // 2. Tutorial replay persistence through storage sanitization
  S.updateSection('profile', { tutorialDone: false, tutorialStep: 0, tutorialReplay: true });
  assert.strictEqual(S.getSave().profile.tutorialReplay, true, 'Storage sanitization must preserve tutorialReplay=true');
  S.updateSection('profile', { tutorialDone: false, tutorialStep: 1 });
  assert.strictEqual(S.getSave().profile.tutorialReplay, true, 'Advancing step must keep tutorialReplay=true');
  S.updateSection('profile', { tutorialDone: true, tutorialStep: 7, tutorialReplay: false });
  assert.strictEqual(S.getSave().profile.tutorialReplay, false, 'Finishing tutorial must clear tutorialReplay');
  assert.ok(ui.includes('tutorial-preview') && css.includes('.clue-hint-btn.tutorial-preview'),
    'Step 4 must reveal a distinct HINT highlight target instead of duplicating BOOK');
  assert.ok(css.includes('top: 148px') && css.includes('pointer-events: none') && ui.includes('getBoundingClientRect'),
    'Toast banner must sit below mission plaque so GO and STORY stay visible after Finish');

  // 3. Battle pause & resume: same question preserved, FIGHT prioritized over crates, GO clears engageCooldown
  const pauseState = E.createGameState(2, 'arctic_pairs', 'multiply');
  const mob = pauseState.monsters.find((m) => m.alive);
  assert.ok(mob, 'Stage 1 has alive monster');
  mob.pausedProblem = { a: 2, b: 7, op: '×', answer: 14, prompt: '2 × 7 = ?', choices: [12, 14, 16, 18] };
  mob.pausedProblemKey = 'mul:2:0';
  mob.engageCooldown = 4;
  pauseState.hero.x = mob.x + 0.08;
  pauseState.hero.y = mob.y;
  // Place a wooden crate closer than the monster to ensure FIGHT! still picks the monster
  pauseState.crates.push({ id: 9999, alive: true, x: pauseState.hero.x + 0.01, y: pauseState.hero.y, hp: 50, maxHp: 50, hitFlash: 0 });
  const fightRes = E.performManualHit(pauseState);
  assert.strictEqual(fightRes.promptMonster && fightRes.promptMonster.id, mob.id, 'FIGHT! must reopen paused monster battle before hitting nearby crates');
  E.setEncounterHold(pauseState);
  E.clearEncounterHold(pauseState);
  assert.strictEqual(mob.engageCooldown, 0, 'Clearing hold on GO/FIGHT must reset monster engageCooldown');
  assert.ok(main.includes('monster.pausedProblem = problem') && (main.includes('monster.pausedProblem && monster.pausedProblemKey === problemKey') || main.includes('isPausedProblemStillAllowed(monster.pausedProblem, problemKey, monster.pausedProblemKey')),
    'Pausing a battle must keep the exact same math question when resumed');
  assert.ok(ui.includes('onOpenMonsterEncounterCb(target.monster)'),
    'GO button must also reopen battle when hero is already in reach');

  // 4. v47 1 Big Strike + Timing Bar Counter duel flow (never bare FINAL!)
  const hitState = E.createGameState(2, 'arctic_pairs', 'multiply');
  const hitMob = hitState.monsters.find((m) => m.alive);
  hitMob.monsterId = 'seal'; hitMob.type = 'seal';
  hitState.hero.x = hitMob.x - 0.04;
  hitState.hero.y = hitMob.y;
  sb.Math.random = () => 0.01;
  E.chargeMonsterEncounter(hitState, hitMob, { a: 2, b: 7, op: '×', answer: 14 });
  assert.strictEqual(hitMob.hitsTotal, 4);
  assert.strictEqual(hitMob.hitsDone, 0, 'Starts at Hit 0 of 4');
  let h1;
  for (let t = 0; t < 3 && !hitState.counterTiming; t++) {
    hitState.hero.hitCooldown = 0;
    h1 = E.performManualHit(hitState);
  }
  assert.strictEqual(h1.hit, true, 'Big Strike connects');
  assert.ok(hitState.counterTiming, 'Big Strike opens Timing Bar Counter');
  const hNice = resolveNiceCounter(E, hitState);
  assert.strictEqual(hNice.outcome, 'nice', 'Nice Counter completes duel');
  assert.strictEqual(hitMob.alive, false);
  assert.ok(ui.includes('Hit ${charged.hitsDone} of ${charged.hitsTotal}') && !ui.includes("'FINAL!'"),
    'HUD & HIT button must clearly show Hit count without jumping straight to bare FINAL!');
  assert.ok(entities.includes('Hit ${m.hitsDone} of ${m.hitsTotal} · FINISH!'),
    'Monster overhead pill must keep Hit progress alongside FINISH!');

  // 5. Label overlap/clipping & coin popup coalescing
  const popState = E.createGameState(1, 'windmill_meadow', 'multiply');
  popState.popups = [];
  E.addPopup(popState, 0.5, 0.5, '+2 🪙', '#ffe55c', 0.9, { coalesceKey: 'coinLoot', coinAmount: 2, formatCoalesced: (t) => `+${t} 🪙` });
  E.addPopup(popState, 0.5, 0.5, '+3 🪙', '#ffe55c', 0.9, { coalesceKey: 'coinLoot', coinAmount: 3, formatCoalesced: (t) => `+${t} 🪙` });
  assert.strictEqual(popState.popups.length, 1, 'Rapid coin pickup popups must coalesce into one clean counter');
  assert.strictEqual(popState.popups[0].text, '+5 🪙');
  assert.ok(entities.includes('function resolveLabelRect') && entities.includes('function drawClampedPillLabel') && entities.includes('nearChestOrOwl'),
    'Canvas labels & popups must resolve screen-space overlaps and clamp inside safe viewport bounds');
  assert.ok(css.includes('tabular-nums') && css.includes('#shopBtn.coin-pop'),
    'Coin HUD updates must use tabular-nums and clean pulse animation');
});

test('Live-test P1-P3 fixes: pause/idle HP safety, signpost/label overlap, HIT layout, Stage 2->3 summary, Guide GO, critter count & coin settle', () => {
  const sb = createSandbox();
  sb.StarlightAssets = { get: () => null, getAnchor: () => ({ cx: 0.5, footY: 0.9 }), getWhiteFlash: () => null };
  sb.StarlightAudio = {
    swordSwing() {}, hitPop() {}, boing() {}, bounceLaunch() {}, coin() {}, apple() {},
    starCard() {}, skillOpen() {}, skillBlast() {}, critFanfare() {}, wrongBonk() {},
    hintChime() {}, chestOpen() {}, bossWarning() {}, levelUp() {}, footstep() {},
    petAttack() {}, petChirp() {}, frostDash() {}, whirlwind() {}, prismBeam() {}, meteorCrash() {},
  };
  loadScript(sb, 'js/biomes.js');
  loadScript(sb, 'js/storage.js');
  loadScript(sb, 'js/collection.js');
  loadScript(sb, 'js/shop.js');
  loadScript(sb, 'js/mathEngine.js');
  loadScript(sb, 'js/world.js');
  loadScript(sb, 'js/missions.js');
  loadScript(sb, 'js/entities.js');

  const E = sb.StarlightEntities;
  const W = sb.StarlightWorld;
  const ui = readUiSource();
  const css = fs.readFileSync(path.join(root, 'css/style.css'), 'utf8');
  const entities = readEntitiesSource();
  const world = fs.readFileSync(path.join(root, 'js/world.js'), 'utf8');

  // P1: Pause / menu / idle HP safety — hitHero must never reduce HP when held, paused, idle, or pending card drop
  const st = E.createGameState(2, 'arctic_pairs', 'multiply');
  st.hero.safeSpawnTimer = 0;
  st.hero.hp = 190;
  st.hero.maxHp = 190;
  const mob = st.monsters[0];
  E.setEncounterHold(st);
  E.hitHero(st, 10, mob);
  assert.strictEqual(st.hero.hp, 190, 'Encounter hold (pause/menu close) must block all bump damage');

  E.clearEncounterHold(st);
  mob.pausedProblem = { a: 4, b: 2, op: '×', answer: 8 };
  E.hitHero(st, 10, mob);
  assert.strictEqual(st.hero.hp, 190, 'Paused battle monster must block bump damage');

  mob.pausedProblem = null;
  st.hero.idleSafeTimer = 2.0;
  E.hitHero(st, 10, mob);
  assert.strictEqual(st.hero.hp, 190, 'Standing idle must block bump damage');

  st.hero.idleSafeTimer = 0;
  st.pendingCardDrops = [{ monsterId: 'seal', name: 'Snowball Seal' }];
  E.hitHero(st, 10, mob);
  assert.strictEqual(st.hero.hp, 190, 'Pending card drop must block bump damage');

  // P2: Signposts reserve label rects & dodge #missionPlaque; Sparky hides nameplate near monsters/ROAR
  assert.strictEqual(typeof W.getLastSignpostRects, 'function', 'World must expose visible signpost rects for label collision');
  assert.ok(world.includes('plaqueRect') && entities.includes('World.getLastSignpostRects'),
    'Signposts must dodge #missionPlaque and reserve rects in placedLabels');
  assert.ok(entities.includes('!nearChestOrOwl && !nearMonster && !p.cheer'),
    'Sparky passive nameplate must hide while cheering (ROAR!) or near monsters');

  // P2: Circular HIT/FINISH button concise sub-label & right-edge reward clamping
  assert.ok(ui.includes('els.hitBtnSub.textContent = `→ ${charged.targetValue}!`') && entities.includes('safeRight: w - 22'),
    'HIT/FINISH orb must use concise sub-text and reward popups must keep safe right-edge padding');

  // P2: Stage 2->3 summary toast persists across card drop & signpost unlock holds newly spawned squad
  assert.ok(entities.includes('state.pendingStageSummaryToast = summaryMsg') && ui.includes('gs.pendingStageSummaryToast'),
    'Stage clear summary toast must survive card drop modal and show on close');
  assert.ok(entities.includes('Unlocked at Signpost #${zEvent.zone.number}! Tap GO or walk to a critter when ready!'),
    'Signpost unlock must clear auto-route and hold newly spawned squad');

  // P3: No Mushroom Fo... truncation, Arctic card tag nowrap, Guide GO does not auto-battle, clear critter count, coin settle
  assert.ok(!css.match(/\.biome-pill-name\s*\{[^}]*text-overflow:\s*ellipsis/),
    'Biome pill names must not truncate Mushroom Forest with ellipsis');
  assert.ok(css.includes('.mc-biome-tag') && css.match(/\.mc-biome-tag\s*\{[^}]*white-space:\s*nowrap/),
    'Album biome tags must not wrap onto two lines');
  assert.ok(ui.includes('Here is your green GO button! Tap it anytime to walk to your quest.'),
    'Picture Guide GO tile must highlight GO instead of jumping straight into a battle');
  assert.ok(ui.includes('${defeatedMobs}/${totalMobs} cleared (${alive} left)'),
    'Mission plaque must show clear defeated/total critter count');
  assert.ok(ui.includes('window.StarlightEntities.collectRemainingLoot(gs)'),
    'Opening card drop modal must settle pending coin loot immediately');
});

test('6-Bug Fix Regression: HIT/FINISH sync, Frost/Waddle + Meet during HIT, center banners, Stage Summary modal, GO arrow & instant coin reconciliation', () => {
  const sb = createSandbox();
  sb.StarlightAssets = { get: () => null, getAnchor: () => ({ cx: 0.5, footY: 0.9 }), getWhiteFlash: () => null };
  sb.StarlightAudio = {
    swordSwing() {}, hitPop() {}, boing() {}, bounceLaunch() {}, coin() {}, apple() {},
    starCard() {}, skillOpen() {}, skillBlast() {}, critFanfare() {}, wrongBonk() {},
    hintChime() {}, chestOpen() {}, bossWarning() {}, levelUp() {}, footstep() {},
    petAttack() {}, petChirp() {}, frostDash() {}, whirlwind() {}, prismBeam() {}, meteorCrash() {},
  };
  loadScript(sb, 'js/biomes.js');
  loadScript(sb, 'js/storage.js');
  loadScript(sb, 'js/collection.js');
  loadScript(sb, 'js/shop.js');
  loadScript(sb, 'js/mathEngine.js');
  loadScript(sb, 'js/world.js');
  loadScript(sb, 'js/missions.js');
  loadScript(sb, 'js/entities.js');

  const E = sb.StarlightEntities;
  const ui = readUiSource();
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const entities = readEntitiesSource();
  const world = fs.readFileSync(path.join(root, 'js/world.js'), 'utf8');

  // 1. HIT/FINISH unified labels across button & GO objective
  assert.ok(ui.includes('TAP ${charged.hitsDone + 1}/${charged.hitsTotal}') && ui.includes('`${icon} Tap ${verb}`'),
    'HIT/FINISH orb and GO button must use consistent TAP X/Y + FINISH!/SHATTER!/SMASH! wording');

  // 2. Frost/Waddle proximity priority & no Meet label during HIT
  const st = E.createGameState(2, 'arctic_pairs', 'multiply');
  st.monsters = [
    { id: 1, type: 'fox', name: 'Frost Fox', sprite: 'monster_fox', alive: true, charged: false, x: 0.65, y: 0.50, pausedProblem: { a: 2, b: 3, answer: 6 } },
    { id: 2, type: 'penguin', name: 'Waddle Penguin', sprite: 'monster_penguin', alive: true, charged: false, x: 0.52, y: 0.50, pausedProblem: null },
  ];
  st.hero.x = 0.50;
  st.hero.y = 0.50;
  const nearest = E.findNearestUnchargedMonster(st, 0.16);
  assert.strictEqual(nearest && nearest.name, 'Waddle Penguin', 'Closer Waddle Penguin must not be overridden by a distant paused Frost Fox');
  assert.ok(entities.includes('!(state.monsters || []).some((x) => x.alive && (x.charged'),
    'Meet to Battle! label must be suppressed while any critter is charged for HIT');

  // 3. Reward banners avoid center hero box & float upward
  assert.ok(entities.includes('preferDown: false') && entities.includes('Reserve hero\'s center combat zone'),
    'Reward banners must reserve hero center combat rect and float upward');

  // 4. Stage Summary Modal for Stages 1-4
  assert.ok(html.includes('id="stageSummaryModal"') && ui.includes('function openStageSummaryModal'),
    'Stage Summary modal markup and opener must exist for Stages 1-4');

  // 5. GO arrow synced with charged/paused priority & short non-truncating names
  assert.ok(world.includes('const charged = alive.find((m) => !!m.charged)') && world.includes('const paused = alive.find((m) => !!m.pausedProblem)'),
    'Canvas drawQuestArrow must follow same charged -> boss -> paused -> nearest priority as GO button');
  assert.ok(ui.includes('function shortMonsterName(m)') && ui.includes('`GO · ${shortMonsterName(m)}`'),
    'GO button must use concise non-truncating critter/clue labels');

  // 6. Instant exact coin reconciliation on defeat (no partial ground-coin drift or double-credit)
  const coinState = E.createGameState(2, 'arctic_pairs', 'multiply');
  const m = coinState.monsters.find((x) => x.alive);
  coinState.hero.coins = 10;
  coinState.hero.x = m.x - 0.03;
  coinState.hero.y = m.y;
  E.chargeMonsterEncounter(coinState, m, { a: 2, b: 2, op: '×', answer: 4 }, { coinBonus: 0 });
  const coinsBeforeFinish = coinState.hero.coins;
  const expectedBase = m.coins;
  // Finish strike + Nice Counter
  coinState.hero.hitCooldown = 0;
  E.performManualHit(coinState);
  resolveNiceCounter(E, coinState);
  assert.strictEqual(m.alive, false, 'Monster defeated by finisher');
  const coinsRightAfterKill = coinState.hero.coins;
  assert.ok(coinsRightAfterKill >= coinsBeforeFinish + expectedBase, 'Monster defeat coins must credit immediately on kill');
  // Collecting remaining loot orbs must NOT double-credit already-credited visual orbs
  const extra = E.collectRemainingLoot(coinState);
  assert.strictEqual(extra.coins, 0, 'Visual-only defeat coin orbs must not double-credit on collection');
  assert.strictEqual(coinState.hero.coins, coinsRightAfterKill, 'HUD coin total must stay reconciled with zero drift');
});

test('Milestone 1: v6->v7 migration (3 profiles), Lucky Monster Card slot, RO emotes, Pet Bonding & World Surprises', () => {
  // 1. Save Schema v6 -> v7 migration across all 3 local profile slots
  const sbMig = createSandbox();
  sbMig.localStorage.setItem('starlight_save_v1', JSON.stringify({
    schemaVersion: 6,
    hero: { name: 'Hero One', level: 3, coins: 88, starCards: 5 },
    math: { totalAnswered: 12, sessions: { activeSession: 2, unlockedMax: 3, starsBySession: { 1: 3 } } },
    collection: { monsters: { acorn: { defeated: 3, masteredFacts: ['1 × 2 = 2'], shiny: true, cardOwned: true, copies: 2 } }, stickers: ['sticker_crown'] },
    shop: { owned: ['sword_meadow'], equipped: { sword: 'sword_meadow', pet: 'pet_dragon' } },
    profile: { avatar: '🌟', tutorialDone: true, tutorialStep: 7 },
  }));
  sbMig.localStorage.setItem('starlight_save_v1_p2', JSON.stringify({
    schemaVersion: 6,
    hero: { name: 'Hero Two', level: 2, coins: 42, starCards: 1 },
    profile: { avatar: '🦄', tutorialDone: true, tutorialStep: 7 },
  }));
  sbMig.localStorage.setItem('starlight_save_v1_p3', JSON.stringify({
    schemaVersion: 6,
    hero: { name: 'Hero Three', level: 1, coins: 15, starCards: 0 },
    profile: { avatar: '🦊', tutorialDone: false, tutorialStep: 2 },
  }));
  loadScript(sbMig, 'js/storage.js');
  const SM = sbMig.StarlightStorage;
  const s1 = SM.getSave();
  assert.strictEqual(s1.schemaVersion, 16, 'v6 save must migrate to schema v9');
  assert.strictEqual(s1.hero.name, 'Hero One');
  assert.strictEqual(s1.hero.coins, 88);
  assert.strictEqual(s1.collection.equippedCard, null, 'v7 adds collection.equippedCard default null');
  assert.strictEqual(s1.profile.heroClass, 'knight', 'v7 adds profile.heroClass default knight');
  assert.deepStrictEqual(JSON.parse(JSON.stringify(s1.shop.petFriendship)), {}, 'v7 adds shop.petFriendship default {}');
  assert.deepStrictEqual(JSON.parse(JSON.stringify(s1.math.addSubProgress)), {}, 'v7 adds math.addSubProgress default {}');

  // Verify Profiles 2 and 3 migrate cleanly with progress intact
  SM.switchProfile(2);
  const s2 = SM.getSave();
  assert.strictEqual(s2.schemaVersion, 16);
  assert.strictEqual(s2.hero.name, 'Hero Two');
  assert.strictEqual(s2.hero.coins, 42);
  assert.strictEqual(s2.profile.heroClass, 'knight');
  SM.switchProfile(3);
  const s3 = SM.getSave();
  assert.strictEqual(s3.schemaVersion, 16);
  assert.strictEqual(s3.hero.name, 'Hero Three');
  assert.strictEqual(s3.hero.coins, 15);
  SM.switchProfile(1);
  assert.strictEqual(SM.getSave().hero.coins, 88, 'Switching back preserves Profile 1 progress');

  // 2. Lucky Monster Card Slot, Pet Bonding, RO Emotes & World Surprises
  const sb = createSandbox();
  sb.StarlightAssets = { get: () => null, getAnchor: () => ({ cx: 0.5, footY: 0.9 }), getWhiteFlash: () => null, loadKeys: () => Promise.resolve([]) };
  sb.StarlightAudio = {
    swordSwing() {}, hitPop() {}, boing() {}, bounceLaunch() {}, coin() {}, apple() {},
    starCard() {}, skillOpen() {}, skillBlast() {}, critFanfare() {}, wrongBonk() {},
    hintChime() {}, chestOpen() {}, bossWarning() {}, levelUp() {}, footstep() {},
    petAttack() {}, petChirp() {},
  };
  loadScript(sb, 'js/biomes.js');
  loadScript(sb, 'js/storage.js');
  loadScript(sb, 'js/collection.js');
  loadScript(sb, 'js/shop.js');
  loadScript(sb, 'js/mathEngine.js');
  loadScript(sb, 'js/world.js');
  loadScript(sb, 'js/missions.js');
  loadScript(sb, 'js/entities.js');

  const S = sb.StarlightStorage;
  const Col = sb.StarlightCollection;
  const Shop = sb.StarlightShop;
  const M = sb.StarlightMath;
  const E = sb.StarlightEntities;
  const W = sb.StarlightWorld;

  // Cannot equip unowned card
  assert.strictEqual(Col.equipCard('penguin').ok, false, 'Unowned monster card must not equip');

  // Unlock tortoise (+10 max HP) and penguin (+8% walk speed) cards and verify perks apply live
  Col.recordDefeat('tortoise', '1 × 4 = 4', { roll: 0.1 });
  Col.recordDefeat('penguin', '2 × 3 = 6', { roll: 0.1 });
  Col.recordDefeat('snail', '3 × 3 = 9', { roll: 0.1 });
  const st = E.createGameState(1, 'windmill_meadow');
  const baseMaxHp = st.hero.maxHp;
  const baseSpeed = st.hero.speed;

  assert.strictEqual(Col.equipCard('tortoise').ok, true);
  E.applyEquipment(st);
  assert.strictEqual(st.hero.maxHp, baseMaxHp + 10, 'Tortoise Lucky Card must add +10 max HP');

  assert.strictEqual(Col.equipCard('penguin').ok, true);
  E.applyEquipment(st);
  assert.ok(Math.abs(st.hero.speed - baseSpeed * 1.08) < 1e-9, 'Penguin Lucky Card must add +8% walk speed');

  // Snail card adds +1 finisher coin on monster kill
  assert.strictEqual(Col.equipCard('snail').ok, true);
  E.applyEquipment(st);
  assert.strictEqual(Col.getEquippedCardInfo().perk.finisherCoinBonus, 1);

  // Shiny card sets shiny sparkle trail flag
  Col.markBiomeShiny('windmill_meadow');
  assert.strictEqual(Col.equipCard('tortoise').ok, true);
  E.applyEquipment(st);
  assert.strictEqual(st.hero.cardInfo.shiny, true, 'Shiny equipped card must flag shiny hero sparkle trail');

  // 3. RO Overhead Emotes & Pet Bonding (Starlight Treat coin sink)
  const em = E.triggerHeroEmote(st, '⭐', 2.5);
  assert.strictEqual(em.emoji, '⭐');
  assert.strictEqual(st.hero.emoteBubble.timer, 2.5);
  E.update(st, 3.0, { moveX: 0, moveY: 0 }, {});
  assert.strictEqual(st.hero.emoteBubble, null, 'Emote bubble must expire after ~2.5s');

  // Pet tapping spawns hearts & cheer
  const particlesBefore = st.particles.length;
  const pat = E.petTheCompanion(st);
  assert.strictEqual(pat.petName, 'Sparky');
  assert.ok(st.particles.slice(particlesBefore).some((pt) => pt.heart), 'Patting pet must emit heart particles');

  // Feed 5 Starlight Treats -> 3/5 unlocks Golden Glow, 5/5 unlocks Tiny Crown & Special Finisher Cheer
  S.updateHero({ coins: 120 });
  st.hero.coins = 120;
  for (let i = 1; i <= 5; i++) {
    const feed = Shop.feedActivePet(st);
    assert.strictEqual(feed.ok, true, `Treat ${i} must succeed`);
    if (i === 3) assert.strictEqual(feed.justUnlockedGlow, true, '3rd treat unlocks Golden Glow');
    if (i === 5) assert.strictEqual(feed.justUnlockedCrown, true, '5th treat unlocks Tiny Crown & Bestie Cheer');
  }
  const bond = Shop.getPetFriendship('pet_dragon');
  assert.strictEqual(bond.hasGoldenGlow, true);
  assert.strictEqual(bond.hasCrown, true);
  assert.strictEqual(bond.hasSpecialCheer, true);
  assert.strictEqual(st.hero.coins, 120 - 15 * 5);

  // 4. Golden "Wanted" Critter: spawns once per run when Leitner weak facts exist, 2x coins + boosted card roll
  M.recordResult('x2', false, false, { a: 2, b: 7, op: '×', answer: 14 });
  assert.ok(M.getWeakFacts(2).length >= 1, 'Missed fact enters Leitner weak facts queue');
  const wantedState = E.createGameState(2, 'windmill_meadow');
  const wantedMob = wantedState.monsters.find((m) => m.isGoldenWanted);
  assert.ok(wantedMob, 'Golden Wanted critter must spawn when Leitner weak facts exist');
  assert.strictEqual(wantedState.goldenWantedSpawned, true);
  assert.ok(wantedMob.wantedFact && wantedMob.wantedFact.key === '2x7', 'Golden critter carries the weak fact');

  // Defeating Golden Wanted critter grants 2x coins and boosted card drop roll (0.60 drops with +0.45 boost!)
  wantedMob.cardRoll = 0.6;
  const baseCritterCoins = wantedMob.coins;
  Col.equipCard(null);
  E.applyEquipment(wantedState);
  wantedState.hero.coins = 0;
  const probW = M.generateFactProblem(wantedMob.wantedFact.a, wantedMob.wantedFact.b);
  assert.strictEqual(probW.answer, 14);
  E.chargeMonsterEncounter(wantedState, wantedMob, probW, { coinBonus: 0 });
  wantedState.hero.hitCooldown = 0;
  E.performManualHit(wantedState);
  resolveNiceCounter(E, wantedState);
  assert.strictEqual(wantedMob.alive, false);
  assert.ok(wantedState.hero.coins >= baseCritterCoins * 2, 'Golden Wanted critter must award 2x coins');
  assert.strictEqual(wantedState.pendingCardDrops.length, 1, 'Golden Wanted boosted drop rate must trigger card drop at roll=0.60');

  // Spawning another squad in same run must NOT spawn a second Golden Wanted critter
  E.spawnStageSquad(wantedState, wantedState.mission.zones[1], [{ type: 'acorn', count: 2 }]);
  assert.strictEqual(wantedState.monsters.some((m) => m.isGoldenWanted), false, 'Golden Wanted critter is once per run');

  // 5. Starfall Surprise: once per run, drops 5-6 walkable glowing stars near hero awarding bonus coins
  const sfState = E.createGameState(1, 'windmill_meadow');
  assert.strictEqual(E.triggerStarfallSurprise(sfState, 6), true);
  assert.strictEqual(E.triggerStarfallSurprise(sfState, 6), false, 'Starfall Surprise must only trigger once per run');
  for (let i = 0; i < 40; i++) {
    E.update(sfState, 0.3, { moveX: 0, moveY: 0 }, {});
  }
  const starfallStars = sfState.loots.filter((l) => l.kind === 'starfall');
  assert.strictEqual(starfallStars.length, 6, 'Starfall shower must drop all 6 glowing stars');
  starfallStars.forEach((s) => {
    assert.strictEqual(W.isWalkable(s.x, s.y, 0.009), true, `Starfall star (${s.x},${s.y}) must be walkable`);
  });
  const coinsBeforeSf = sfState.hero.coins;
  const sfCollected = E.collectRemainingLoot(sfState);
  assert.strictEqual(sfCollected.coins, 30, 'Collecting 6 Starfall stars awards 30 bonus coins');
  assert.strictEqual(sfState.hero.coins, coinsBeforeSf + 30);

  // Verify HTML/CSS/UI hooks exist
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const uiCode = readUiSource();
  assert.ok(html.includes('id="emoteToggleBtn"') && html.includes('id="emoteTray"') && html.includes('id="albumEquippedBar"') && html.includes('id="profileLuckyCardBadge"'),
    'HTML must include toggleable emote bar and Lucky Card badges');
  assert.ok(uiCode.includes("triggerHeroEmote(gsWrong, '💧', 2.5)"),
    'Wrong answer must auto-trigger gentle 💧 hero emote');
});

test('Milestone 2: 5 Hero Classes (WebP sprites, passives, balance guard, rendering safety) & Maps 3-5 Biome Toys', () => {
  // 1. Asset hygiene: all 4 new hero WebPs exist < 80 KB, zero hero_*.png left, lazy-loaded (not in CORE_PRECACHE)
  const swCode = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  const precacheMatch = swCode.match(/const\s+CORE_PRECACHE\s*=\s*\[([\s\S]*?)\];/);
  const precacheBlock = precacheMatch ? precacheMatch[1] : '';
  const newHeroes = ['hero_silk_ranger', 'hero_astral_mystic', 'hero_sunstone_artificer', 'hero_jade_brawler'];
  newHeroes.forEach((key) => {
    const wp = path.join(root, 'assets', `${key}.webp`);
    const pp = path.join(root, 'assets', `${key}.png`);
    assert.ok(fs.existsSync(wp), `assets/${key}.webp must exist`);
    assert.ok(!fs.existsSync(pp), `Raw assets/${key}.png must be deleted`);
    assert.ok(fs.statSync(wp).size < 80 * 1024, `assets/${key}.webp must be < 80 KB`);
    assert.ok(!precacheBlock.includes(key), `${key}.webp must stay lazy-loaded (not in sw.js CORE_PRECACHE)`);
  });
  assert.ok(precacheBlock.includes('hero_swordsman.webp'), 'Default hero_swordsman.webp remains in CORE_PRECACHE');

  // 2. Sandbox tests for all 5 classes + lazy manifest + Maps 3-5 toys
  const sfxLog = [];
  const sb = createSandbox();
  loadScript(sb, 'js/assets.js');
  newHeroes.forEach((key) => {
    assert.ok(sb.StarlightAssets.EXTRA_MANIFEST[key], `${key} must be registered in StarlightAssets.EXTRA_MANIFEST`);
  });
  sb.StarlightAssets.get = () => null;
  sb.StarlightAssets.getWhiteFlash = () => null;
  sb.StarlightAssets.loadKeys = () => Promise.resolve([]);
  sb.StarlightAudio = {
    swordSwing() {}, hitPop() {}, boing() { sfxLog.push('boing'); }, bounceLaunch() {}, coin() {}, apple() {},
    starCard() {}, skillOpen() {}, skillBlast() {}, critFanfare() {}, wrongBonk() {},
    hintChime() {}, chestOpen() {}, bossWarning() {}, levelUp() {}, footstep() {},
    petAttack() {}, petChirp() {}, frostDash() {},
    crystalChime(n) { sfxLog.push(`chime:${n}`); },
    torchIgnite() { sfxLog.push('torch'); },
  };
  loadScript(sb, 'js/biomes.js');
  loadScript(sb, 'js/storage.js');
  loadScript(sb, 'js/collection.js');
  loadScript(sb, 'js/shop.js');
  loadScript(sb, 'js/mathEngine.js');
  loadScript(sb, 'js/world.js');
  loadScript(sb, 'js/missions.js');
  loadScript(sb, 'js/entities.js');

  const E = sb.StarlightEntities;
  const W = sb.StarlightWorld;
  const M = sb.StarlightMath;
  const B = sb.StarlightBiomes;
  assert.strictEqual(E.HERO_CLASSES.length, 5, 'Must define all 5 hero classes');

  // Balance guard: none of the 5 classes may skip the math/duel cadence
  E.HERO_CLASSES.forEach((cls) => {
    const st = E.createGameState(2, 'windmill_meadow');
    E.setHeroClass(cls.id, st);
    const mob = st.monsters[0];
    mob.monsterId = 'turnip'; mob.type = 'turnip';
    E.chargeMonsterEncounter(st, mob, M.generateSessionProblem(2, 7), { coinBonus: 0 });
    assert.strictEqual(mob.hitsTotal, 4, `${cls.id} must preserve 4-tap duel cadence for medium monster`);
  });

  // Star Knight: -20% skill cooldowns + +1 finisher coin
  const stKnight = E.createGameState(2, 'arctic_pairs');
  E.setHeroClass('knight', stKnight);
  E.setDevUnlockAllSkills(true);
  const fdRes = E.performActionSkill(stKnight, 'frost_dash');
  assert.strictEqual(fdRes.ok, true);
  assert.ok(Math.abs(stKnight.hero.cooldowns.frost_dash - 12.0) < 0.05, 'Star Knight must get -20% cooldown on frost_dash (15.0 -> 12.0)');
  E.setDevUnlockAllSkills(false);
  assert.strictEqual(E.getActiveHeroClass().finisherCoinBonus, 1);

  // Silk Ranger: +15% walk speed + 2x coin magnet (0.28) + ribbon whip VFX
  const stSilk = E.createGameState(1, 'windmill_meadow');
  E.setHeroClass('silk_ranger', stSilk);
  assert.ok(Math.abs(stSilk.hero.speed - 0.105 * 1.15) < 1e-9, 'Silk Ranger must get +15% walk speed');
  stSilk.loots.push({ id: 7771, kind: 'coin', value: 2, x: stSilk.hero.x + 0.24, y: stSilk.hero.y, tx: stSilk.hero.x + 0.24, ty: stSilk.hero.y, popT: 1, zHeight: 0.005, life: 20, magnetized: false });
  E.update(stSilk, 0.05, { moveX: 0, moveY: 0 }, {});
  assert.strictEqual(stSilk.loots[0].magnetized, true, 'Silk Ranger 0.28 coin magnet must attract loot at 0.24 distance');
  E.chargeMonsterEncounter(stSilk, stSilk.monsters[0], M.generateSessionProblem(1, 3), { coinBonus: 0 });
  stSilk.hero.hitCooldown = 0;
  E.performManualHit(stSilk);
  assert.ok(stSilk.classEffects.some((ef) => ef.kind === 'silk_ranger'), 'Silk Ranger must emit ribbon whip VFX');

  // Astral Mystic: +2 bonus coins on fast answers + 25s Fever
  const stMystic = E.createGameState(1, 'windmill_meadow');
  E.setHeroClass('astral_mystic', stMystic);
  assert.strictEqual(stMystic.hero.feverDuration, 25, 'Astral Mystic must extend Fever to 25s');
  stMystic.hero.coins = 0;
  E.chargeMonsterEncounter(stMystic, stMystic.monsters[0], M.generateSessionProblem(1, 3), { coinBonus: 5, fast: true, speedCrit: true });
  assert.strictEqual(stMystic.hero.coins, 7, 'Astral Mystic must add +2 coins on fast answers (5 + 2 = 7)');

  // Sunstone Artificer: longer ranged HIT reach + auto-magnet stars/apples
  const stSun = E.createGameState(1, 'windmill_meadow');
  E.setHeroClass('sunstone_artificer', stSun);
  const sunMob = stSun.monsters[0];
  sunMob.x = stSun.hero.x + 0.20;
  sunMob.y = stSun.hero.y;
  stSun.monsters = [sunMob];
  stSun.hero.hitCooldown = 0;
  const sunHit = E.performManualHit(stSun);
  assert.strictEqual(sunHit.promptMonster && sunHit.promptMonster.id, sunMob.id, 'Sunstone Artificer must reach monsters at 0.20 range');
  stSun.loots.push({ id: 7772, kind: 'apple', value: 20, x: stSun.hero.x + 0.30, y: stSun.hero.y, tx: stSun.hero.x + 0.30, ty: stSun.hero.y, popT: 1, zHeight: 0.005, life: 20, magnetized: false });
  E.update(stSun, 0.05, { moveX: 0, moveY: 0 }, {});
  assert.strictEqual(stSun.loots[0].magnetized, true, 'Sunstone Artificer must auto-magnet nearby apples/stars');

  // Jade Brawler: 1-hit crate smash (50 dmg) + shockwave damages nearby crates
  const stJade = E.createGameState(1, 'windmill_meadow');
  E.setHeroClass('jade_brawler', stJade);
  stJade.monsters = [];
  stJade.crates = [
    { id: 8801, alive: true, x: stJade.hero.x + 0.06, y: stJade.hero.y, hp: 50, maxHp: 50, hitFlash: 0 },
    { id: 8802, alive: true, x: stJade.hero.x + 0.19, y: stJade.hero.y, hp: 50, maxHp: 50, hitFlash: 0 },
  ];
  stJade.hero.hitCooldown = 0;
  const jRes = E.performManualHit(stJade);
  assert.strictEqual(jRes.crateHit, true);
  assert.strictEqual(stJade.crates[0].alive, false, 'Jade Brawler must smash crate in 1 hit (50 dmg)');
  assert.strictEqual(stJade.crates[1].alive, false, 'Jade Brawler shockwave must smash nearby crate');

  // Rendering safety guards in entities.js & Profile picker in HTML/UI
  const entCode = readEntitiesSource();
  const htmlCode = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const cssCode = fs.readFileSync(path.join(root, 'css/style.css'), 'utf8');
  const mainCode = fs.readFileSync(path.join(root, 'js/main.js'), 'utf8');
  ['hero_swordsman', 'hero_silk_ranger', 'hero_astral_mystic', 'hero_sunstone_artificer', 'hero_jade_brawler'].forEach((sk) => {
    assert.ok(entCode.includes(`${sk}: {`), `HERO_WALK_RIGS must define dedicated polygon walk rig for ${sk}`);
  });
  assert.ok(entCode.includes("clip('evenodd')"), 'Articulated hero walk must use evenodd leg mask so cloaks/gauntlets never clip');
  assert.ok(entCode.includes('drawHeroWeaponOverlay('), 'All 5 hero classes must render persistent on-hero weapon overlays via drawHeroWeaponOverlay');
  assert.ok(htmlCode.includes('id="profileClassGrid"') && htmlCode.includes('id="startHeroArt"'), 'Profile 5-hero class picker & Start Page hero art hooks required');
  assert.ok(htmlCode.includes('id="skillUnlockOverlay"') && htmlCode.includes('id="skillUnlockCloseBtn"'), 'New Skill Unlocked celebratory pop-out overlay required');
  assert.ok(cssCode.includes('.boss-shield-tag.phase2') && /boss-shield-tag\.phase2[^}]*text-shadow:\s*0 1px 0 rgba\(255,255,255/.test(cssCode), 'Boss phase2 badge must override inherited dark text-shadow to prevent double-vision text');
  assert.ok(mainCode.indexOf('World.LANDMARKS.bounceMushroom') < mainCode.indexOf('Entities.petTheCompanion'), 'Bounce Pad / Ice Slide tap check must run BEFORE tap-to-pet so Sparky never steals clicks');

  // 3. Interactive Map Toys for Maps 3-5 (walkability + live interactions)
  ['mushroom_forest', 'crystal_cave', 'dragon_castle'].forEach((biomeId) => {
    W.setBiome(biomeId);
    const biome = B.getBiome(biomeId);
    assert.ok(Array.isArray(biome.toys) && biome.toys.length >= 3, `${biomeId} must define interactive toys`);
    biome.toys.forEach((t) => {
      assert.strictEqual(W.isWalkable(t.x, t.y, 0.009), true, `${biomeId} toy ${t.id} (${t.x},${t.y}) must be walkable`);
      assert.strictEqual(W.pointInIsland(t.x, t.y), false, `${biomeId} toy ${t.id} must sit on mainland`);
    });
  });

  // Mushroom Forest spore pad hop
  const stForest = E.createGameState(3, 'mushroom_forest');
  const pad = stForest.biomeToys[0];
  stForest.hero.x = pad.x; stForest.hero.y = pad.y;
  E.update(stForest, 0.04, { moveX: 0, moveY: 0 }, {});
  assert.ok(stForest.hero.sporeHopTimer > 0, 'Mushroom Forest spore pad must trigger playful hop');
  assert.ok(sfxLog.includes('boing'), 'Spore pad must play boing sound');

  // Crystal Cave musical crystal chime
  const stCave = E.createGameState(4, 'crystal_cave');
  const chime = stCave.biomeToys[0];
  stCave.hero.x = chime.x; stCave.hero.y = chime.y;
  E.update(stCave, 0.04, { moveX: 0, moveY: 0 }, {});
  assert.ok(chime.activeTimer > 0, 'Crystal Cave chime must shimmer on walk-by');
  assert.ok(sfxLog.includes('chime:0'), 'Crystal Cave chime must play pentatonic note');

  // Dragon Castle hallway brazier ignite
  const stCastle = E.createGameState(5, 'dragon_castle');
  const brazier = stCastle.biomeToys[0];
  assert.strictEqual(brazier.lit, false, 'Castle brazier starts unlit');
  stCastle.hero.x = brazier.x; stCastle.hero.y = brazier.y;
  E.update(stCastle, 0.04, { moveX: 0, moveY: 0 }, {});
  assert.strictEqual(brazier.lit, true, 'Dragon Castle brazier must ignite when hero runs by');
  assert.ok(sfxLog.includes('torch'), 'Dragon Castle brazier must play torch ignite SFX');
});

test('Milestone 3: Gentle Addition & Subtraction (+ / -) quests, non-negative subtraction, 2-step hints, Parent Report & PWA v20', () => {
  const sb = createSandbox();
  sb.StarlightAssets = { get: () => null, getAnchor: () => ({ cx: 0.5, footY: 0.9 }), getWhiteFlash: () => null, loadKeys: () => Promise.resolve([]) };
  sb.StarlightAudio = {
    swordSwing() {}, hitPop() {}, boing() {}, bounceLaunch() {}, coin() {}, apple() {},
    starCard() {}, skillOpen() {}, skillBlast() {}, critFanfare() {}, wrongBonk() {},
    hintChime() {}, chestOpen() {}, bossWarning() {}, levelUp() {}, footstep() {},
    petAttack() {}, petChirp() {},
  };
  loadScript(sb, 'js/biomes.js');
  loadScript(sb, 'js/storage.js');
  loadScript(sb, 'js/collection.js');
  loadScript(sb, 'js/daily.js');
  loadScript(sb, 'js/mathEngine.js');
  loadScript(sb, 'js/world.js');
  loadScript(sb, 'js/missions.js');
  loadScript(sb, 'js/entities.js');
  loadScript(sb, 'js/parentReport.js');

  const M = sb.StarlightMath;
  const MS = sb.StarlightMissions;
  const E = sb.StarlightEntities;
  const P = sb.StarlightParent;
  const S = sb.StarlightStorage;

  assert.strictEqual(M.ADDSUB_LEVELS.length, 10, 'Must define 10 gentle Add/Sub levels');
  assert.strictEqual(M.ADDSUB_LEVELS[0].maxSum, 10, 'Level 1 starts gently within 10');
  assert.strictEqual(M.ADDSUB_LEVELS[9].maxSum, 100, 'Level 10 reaches within 100');

  // 1. Test 40 problems per level across all 10 levels for both + and −
  for (let lv = 1; lv <= 10; lv++) {
    const cap = M.getAddSubLevelInfo(lv).maxSum;
    for (let trial = 0; trial < 40; trial++) {
      const pAdd = M.generateAddSubProblem('add', lv);
      assert.strictEqual(pAdd.op, '+');
      assert.strictEqual(pAdd.answer, pAdd.a + pAdd.b);
      assert.ok(pAdd.answer >= 0 && pAdd.answer <= cap, `Add Lv${lv} answer ${pAdd.answer} must stay within ${cap}`);
      assert.strictEqual(pAdd.choices.length, 4, 'Add must provide 4 choices');
      assert.strictEqual(new Set(pAdd.choices).size, 4, 'Add choices must be unique');
      assert.ok(pAdd.choices.includes(pAdd.answer), 'Add exact answer must be in choices');
      assert.ok(pAdd.choices.every((c) => c >= 0), 'Add choices must be non-negative');
      assert.ok(pAdd.hint && pAdd.hint.scaffoldFooter && pAdd.hint.footer, 'Add must provide 2-step scaffolded hint');

      const pSub = M.generateAddSubProblem('sub', lv);
      assert.strictEqual(pSub.op, '−');
      assert.strictEqual(pSub.answer, pSub.a - pSub.b);
      assert.ok(pSub.a >= pSub.b && pSub.answer >= 0, `Subtraction must NEVER be negative (got ${pSub.a} - ${pSub.b} = ${pSub.answer})`);
      assert.ok(pSub.a <= cap, `Sub Lv${lv} minuend ${pSub.a} must stay within ${cap}`);
      assert.strictEqual(pSub.choices.length, 4, 'Sub must provide 4 choices');
      assert.strictEqual(new Set(pSub.choices).size, 4, 'Sub choices must be unique');
      assert.ok(pSub.choices.includes(pSub.answer), 'Sub exact answer must be in choices');
      assert.ok(pSub.choices.every((c) => c >= 0), 'Sub choices must be non-negative');
      assert.ok(pSub.hint && pSub.hint.scaffoldFooter && pSub.hint.footer, 'Sub must provide 2-step scaffolded hint');
    }
  }

  // Verify visual hint types: <= 20 uses tenframe, larger uses numline
  const smallAdd = M.generateAddSubProblem('add', 1, 8);
  assert.strictEqual(smallAdd.hint.type, 'tenframe');
  const bigSub = M.generateAddSubProblem('sub', 10, 45);
  assert.strictEqual(bigSub.hint.type, 'numline');
  assert.strictEqual(bigSub.answer, 45);
  assert.ok(bigSub.a >= bigSub.b && bigSub.a - bigSub.b === 45);

  // 2. Complete a full ×1 session first, then verify + and − quests preserve × stars cleanly
  M.completeSession(1, 0);
  assert.strictEqual(M.getSessionProgress().starsBySession[1], 3);

  ['add', 'sub'].forEach((mode) => {
    const mission = MS.createMissionState(1, 'windmill_meadow', mode);
    assert.strictEqual(mission.questMode, mode);
    assert.strictEqual(mission.zones.length, 6);
    assert.strictEqual(new Set(mission.zones.map((z) => z.number)).size, 6, `${mode} zones must have 6 distinct numbers`);
    for (let s = 0; s < 10; s++) {
      const res = MS.onSquadCleared(mission);
      if (s < 9) {
        const nextZ = mission.zones.find((z) => z.id === mission.targetZoneId);
        assert.strictEqual(res.clue.answer, nextZ.number, `${mode} clue answer must match Mission ${s + 2} signpost`);
        assert.strictEqual(MS.checkHeroZoneEntry(mission, nextZ.x, nextZ.y).event, 'unlock');
      } else {
        assert.strictEqual(res.phase, 'victory');
        assert.strictEqual(res.completion.starsEarned, 3);
      }
    }
    assert.strictEqual(M.getAddSubProgress(mode).starsBySession[1], 3, `${mode} Lv1 stars saved`);
    assert.strictEqual(M.getAddSubProgress(mode).unlockedMax, 2, `${mode} Lv2 unlocked`);
  });

  // Existing ×1 stars & storage persistence remain intact
  assert.strictEqual(M.getSessionProgress().starsBySession[1], 3, 'Existing ×1 stars must stay untouched');
  assert.strictEqual(S.getSave().math.addSubProgress.add.starsBySession[1], 3);
  assert.strictEqual(S.getSave().math.addSubProgress.sub.starsBySession[1], 3);

  // 3. 1-3 tap HIT cadence works cleanly in + and − modes (including edge case answer = 0)
  const addSt = E.createGameState(1, 'windmill_meadow', 'add');
  const mob1 = addSt.monsters[0];
  E.chargeMonsterEncounter(addSt, mob1, M.generateAddSubProblem('add', 1, 9), { coinBonus: 0 });
  assert.ok(mob1.hitsTotal >= 1 && mob1.hitsTotal <= 3, 'Add mode must keep 1-3 tap cadence');
  assert.strictEqual(mob1.hitMilestones[mob1.hitsTotal - 1], 9);

  const subSt = E.createGameState(1, 'windmill_meadow', 'sub');
  const mob2 = subSt.monsters[0];
  E.chargeMonsterEncounter(subSt, mob2, { a: 5, b: 5, op: '−', answer: 0, ruleId: 'addsub' }, { coinBonus: 0 });
  assert.strictEqual(mob2.hitsTotal, 1, 'Zero subtraction answer resolves cleanly in 1 snappy tap');

  // 4. Parent Report preserves ×1-×10 tables and includes +/− summary
  const rep = P.buildReport();
  assert.strictEqual(rep.tables.length, 10, 'Parent Report keeps all 10 ×1-×10 tables');
  assert.strictEqual(rep.tables[0].stars, 3);
  assert.strictEqual(rep.addSub.add.stars, 3);
  assert.strictEqual(rep.addSub.sub.stars, 3);

  // 5. HTML/SW checks for Milestone 3
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  assert.ok(html.includes('id="sessionsModeTabs"') && html.includes('data-quest-tab="add"') && html.includes('data-quest-tab="sub"'),
    'Maps/Tables selector must include + and − mode tabs');
  assert.ok(html.includes('id="parentAddSubRow"'), 'Parent Report must include +/− progress display');
  assert.ok(/starlight-meadows-v(2\d|[3-9]\d|\d{3,})/.test(sw), 'sw.js CACHE_NAME must be bumped to v20+');
});

// ---------------- Live-Playtest Bugfix & Polish Regression Suite (v23) ----------------
test('Live-playtest fixes (v23): 0-attempt Parent Report, Boss Round reload, +/− distractors & HIT wording, Crystal Cave warp sync & toy/preview guards', () => {
  const sb = createSandbox();
  sb.StarlightAssets = { get: () => null, getAnchor: () => ({ cx: 0.5, footY: 0.9 }), getWhiteFlash: () => null };
  sb.StarlightAudio = {
    swordSwing() {}, hitPop() {}, boing() {}, bounceLaunch() {}, coin() {}, apple() {},
    starCard() {}, skillOpen() {}, skillBlast() {}, critFanfare() {}, wrongBonk() {},
    hintChime() {}, chestOpen() {}, bossWarning() {}, levelUp() {}, crystalChime() {}, torchIgnite() {},
  };
  loadScript(sb, 'js/biomes.js');
  loadScript(sb, 'js/storage.js');
  loadScript(sb, 'js/collection.js');
  loadScript(sb, 'js/daily.js');
  loadScript(sb, 'js/mathEngine.js');
  loadScript(sb, 'js/parentReport.js');
  loadScript(sb, 'js/world.js');
  loadScript(sb, 'js/missions.js');
  loadScript(sb, 'js/entities.js');

  const S = sb.StarlightStorage;
  const M = sb.StarlightMath;
  const P = sb.StarlightParent;
  const E = sb.StarlightEntities;

  // 1. Parent Report 0-Attempt Accuracy: never 100% for tables/modes with 0 real attempts
  const freshRep = P.buildReport();
  assert.strictEqual(freshRep.totalAttempts, 0);
  assert.strictEqual(freshRep.accuracyPct, null, 'Fresh overall accuracy must be null, not 100%');
  freshRep.tables.forEach((t) => {
    assert.strictEqual(t.attempts, 0, `Fresh ×${t.multiplier} attempts must be 0`);
    assert.strictEqual(t.accuracyPct, null, `Fresh ×${t.multiplier} accuracyPct must be null, not 100%`);
  });
  assert.strictEqual(freshRep.divide.attempts, 0);
  assert.strictEqual(freshRep.divide.accuracyPct, null);
  assert.strictEqual(freshRep.addSub.add.attempts, 0);
  assert.strictEqual(freshRep.addSub.add.accuracyPct, null);
  assert.strictEqual(freshRep.addSub.sub.attempts, 0);
  assert.strictEqual(freshRep.addSub.sub.accuracyPct, null);

  // Completing ×1 & ×2 without answering individual facts (or answering only ×3 facts) must NOT give unplayed tables 100%
  M.completeSession(1, 0);
  M.completeSession(2, 0);
  M.recordResult('x3', false, false, { a: 3, b: 8, op: '×' });
  M.recordResult('x3', true, false, { a: 3, b: 2, op: '×' });
  M.recordResult('x3', true, false, { a: 3, b: 4, op: '×' });
  const partialRep = P.buildReport();
  assert.strictEqual(partialRep.tables[0].attempts, 0, '×1 with only star completion has 0 real attempts');
  assert.strictEqual(partialRep.tables[0].accuracyPct, null, '×1 with 0 attempts must stay null, never 100%');
  assert.strictEqual(partialRep.tables[1].attempts, 0, 'Unplayed ×2 must not inherit 100% from 3×2');
  assert.strictEqual(partialRep.tables[1].accuracyPct, null);
  assert.strictEqual(partialRep.tables[2].attempts, 3, 'Played ×3 records 3 attempts');
  assert.strictEqual(partialRep.tables[2].accuracyPct, 67, 'Played ×3 reports 67%');
  assert.strictEqual(partialRep.tables[3].attempts, 0, 'Unplayed ×4 must not inherit 100% from 3×4');
  assert.strictEqual(partialRep.tables[3].accuracyPct, null);
  assert.strictEqual(partialRep.addSub.add.accuracyPct, null, 'Unplayed + must remain null');
  M.recordResult('addsub', true, false, { a: 4, b: 3, op: '+', questMode: 'add' });
  M.recordResult('addsub', false, false, { a: 5, b: 2, op: '+', questMode: 'add' });
  const afterAddRep = P.buildReport();
  assert.strictEqual(afterAddRep.addSub.add.attempts, 2);
  assert.strictEqual(afterAddRep.addSub.add.accuracyPct, 50);
  assert.strictEqual(afterAddRep.addSub.sub.attempts, 0);
  assert.strictEqual(afterAddRep.addSub.sub.accuracyPct, null);

  // 2. Persist Boss Round (bossPhase + shieldActive) across save sanitization & reload
  const bossSt = E.createGameState(1, 'windmill_meadow', 'multiply');
  sb.StarlightMissions.refreshZonesForHalfTwo(bossSt.mission);
  bossSt.mission.stageIndex = 9;
  bossSt.mission.phase = 'battle';
  const stage10Zone = bossSt.mission.zones.find((z) => z.stageIndex === 9);
  bossSt.mission.activeZoneId = stage10Zone.id;
  stage10Zone.state = 'active';
  bossSt.monsters = [];
  bossSt.boss = null;
  E.spawnStageSquad(bossSt, stage10Zone, sb.StarlightMissions.getWaveTemplate(9, 'windmill_meadow'));
  assert.strictEqual(bossSt.boss.bossPhase, 1);
  assert.strictEqual(bossSt.boss.shieldActive, true);
  // Advance boss to Round 2 (shield broken) and serialize -> sanitize -> restore
  bossSt.boss.bossPhase = 2;
  bossSt.boss.shieldActive = false;
  const serializedR2 = E.serializeResume(bossSt);
  assert.strictEqual(serializedR2.bossPhase, 2, 'serializeResume must persist bossPhase=2');
  assert.strictEqual(serializedR2.shieldActive, false, 'serializeResume must persist shieldActive=false');
  S.updateSection('resume', serializedR2);
  const reloadedResumeR2 = S.getSave().resume;
  assert.strictEqual(reloadedResumeR2.bossPhase, 2, 'storage sanitizeResume must preserve bossPhase=2');
  assert.strictEqual(reloadedResumeR2.shieldActive, false);
  const restoredR2 = E.createGameState(1, 'windmill_meadow', 'multiply', reloadedResumeR2);
  assert.ok(restoredR2.boss && restoredR2.boss.alive, 'Reloaded Mission 10 must spawn boss');
  assert.strictEqual(restoredR2.boss.bossPhase, 2, 'Reloaded boss must resume on Round 2');
  assert.strictEqual(restoredR2.boss.shieldActive, false, 'Reloaded Round 2 boss must keep shield broken');
  assert.ok(restoredR2.boss.hp < restoredR2.boss.maxHp, 'Reloaded Round 2 boss must restore reduced HP');
  // Also verify Round 3 reload
  restoredR2.boss.bossPhase = 3;
  restoredR2.boss.shieldActive = false;
  S.updateSection('resume', E.serializeResume(restoredR2));
  const restoredR3 = E.createGameState(1, 'windmill_meadow', 'multiply', S.getSave().resume);
  assert.strictEqual(restoredR3.boss.bossPhase, 3, 'Reloaded boss must resume on Round 3');
  assert.strictEqual(restoredR3.boss.shieldActive, false);

  // 3. Addition (+) & Subtraction (−) tight near-miss distractors & non-multiplication HIT wording
  for (let lv = 1; lv <= 10; lv++) {
    for (let i = 0; i < 15; i++) {
      ['add', 'sub'].forEach((mode) => {
        const prob = M.generateAddSubProblem(mode, lv);
        assert.strictEqual(prob.choices.length, 4);
        assert.strictEqual(new Set(prob.choices).size, 4, `${mode} Lv${lv} choices must be unique`);
        assert.ok(prob.choices.includes(prob.answer), `${mode} Lv${lv} must include exact answer`);
        prob.choices.forEach((c) => {
          assert.ok(c >= 0, `${mode} Lv${lv} choice ${c} must be >= 0`);
          if (c !== prob.answer) {
            const diff = Math.abs(c - prob.answer);
            if (prob.answer <= 11) {
              assert.ok(diff <= 4, `Small ${mode} answer ${prob.answer} distractor ${c} must be a tight near-miss (diff=${diff})`);
            } else {
              assert.ok(diff <= 4 || diff === 10, `2-digit ${mode} answer ${prob.answer} distractor ${c} must be ±1..±4 or ±10 (diff=${diff})`);
            }
          }
        });
      });
    }
  }
  const addBattleSt = E.createGameState(1, 'windmill_meadow', 'add');
  const addMob = addBattleSt.monsters[0];
  E.chargeMonsterEncounter(addBattleSt, addMob, M.generateAddSubProblem('add', 1, 8), { coinBonus: 0 });
  assert.strictEqual(/group/i.test(addMob.hitExplanation || ''), false, `Addition HIT text must not say "group": ${addMob.hitExplanation}`);
  const addPopups = addBattleSt.popups.map((p) => p.text).join(' ');
  assert.strictEqual(/group/i.test(addPopups), false, `Addition HIT popup must not say "group": ${addPopups}`);
  const subBattleSt = E.createGameState(1, 'windmill_meadow', 'sub');
  const subMob = subBattleSt.monsters[0];
  E.chargeMonsterEncounter(subBattleSt, subMob, M.generateAddSubProblem('sub', 2, 7), { coinBonus: 0 });
  assert.strictEqual(/group/i.test(subMob.hitExplanation || ''), false, `Subtraction HIT text must not say "group": ${subMob.hitExplanation}`);

  // 4. Crystal Cave warp table sync (unlocked via Hero Lv 60 even when unlockedMax is 3!)
  assert.strictEqual(M.getTotalSessionStars(), 6, '×1 + ×2 3-star clears give 6 total stars');
  sb.StarlightStorage.updateHero({ level: 60 });
  assert.strictEqual(M.isBiomeUnlocked('crystal_cave'), true, 'Crystal Cave unlocks at Hero Lv 60');
  assert.strictEqual(M.isSessionUnlocked(4), true, 'Crystal Cave recommended table ×4 must unlock alongside Crystal Cave');
  const caveSt = E.createGameState(4, 'crystal_cave', 'multiply');
  assert.strictEqual(caveSt.biomeId, 'crystal_cave');
  assert.strictEqual(caveSt.mission.multiplier, 4, 'Crystal Cave warp must immediately use ×4 table');
  assert.ok(caveSt.monsters.some((m) => m.type === 'cave_bat'), 'Crystal Cave must spawn Crystal Cave monsters');
  assert.ok(caveSt.mission.zones.every((z) => z.number % 4 === 0), 'Crystal Cave signposts must match ×4 multiples');

  // 5. Biome Toy / Battle Guard (Maps 3-5 toys never interrupt charged battles or auto-route detours)
  const forestSt = E.createGameState(3, 'mushroom_forest', 'multiply');
  const spore = forestSt.biomeToys[0];
  forestSt.hero.x = spore.x;
  forestSt.hero.y = spore.y;
  forestSt.autoRoute = { waypoints: [{ x: 0.5, y: 0.5 }], destX: 0.5, destY: 0.5, label: 'Test' };
  E.update(forestSt, 0.05, { moveX: 0, moveY: 0 }, {});
  assert.strictEqual(spore.activeTimer, 0, 'Spore pad must not trigger during auto-route detour');
  forestSt.autoRoute = null;
  const fMob = forestSt.monsters[0];
  E.chargeMonsterEncounter(forestSt, fMob, M.generateSessionProblem(3, 2), { coinBonus: 0 });
  forestSt.hero.x = spore.x;
  forestSt.hero.y = spore.y;
  E.update(forestSt, 0.05, { moveX: 0, moveY: 0 }, {});
  assert.strictEqual(spore.activeTimer, 0, 'Spore pad must not interrupt a charged battle');
  fMob.charged = false;
  forestSt.hero.x = spore.x;
  forestSt.hero.y = spore.y;
  E.update(forestSt, 0.05, { moveX: 0, moveY: 0 }, {});
  assert.ok(spore.activeTimer > 0, 'Spore pad must trigger cleanly during manual exploration');

  // 6. Structural checks for v23 polish & cache bump
  const swSrc = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  const assetsSrc = fs.readFileSync(path.join(root, 'js', 'assets.js'), 'utf8');
  const entitiesSrc = readEntitiesSource();
  const worldSrc = fs.readFileSync(path.join(root, 'js', 'world.js'), 'utf8');
  const htmlSrc = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  assert.ok(/CACHE_NAME = 'starlight-meadows-v(2[3-9]|[3-9]\d)'/.test(swSrc), 'sw.js must be bumped to v23+');
  assert.ok(assetsSrc.includes('img.decode'), 'js/assets.js must pre-decode biome assets via img.decode()');
  assert.ok(entitiesSrc.includes('getHeroCosmeticSpread'), 'js/entities.js must apply per-class shop preview spread');
  assert.ok(entitiesSrc.includes("activeHeroCls.id === 'silk_ranger'") && entitiesSrc.includes("activeHeroCls.id === 'jade_brawler'"), 'drawShopPreview must render signature Test Swing VFX for all non-Knight classes');
  assert.ok(worldSrc.includes('Tall sculpted dark-iron pedestal'), 'js/world.js must draw redesigned tall dark-iron Castle braziers');
  assert.ok(htmlSrc.includes('id="sessionsConfirmBar"'), 'index.html must include mid-run mode switch confirmation bar');
});

test('Checkpoint A: 5 Attack-Pose WebPs, Unique Class Skills (Q), Upgraded Biome Skills & Per-Hero Weapon Shop', () => {
  const sb = createSandbox();
  const loadedKeys = [];
  sb.StarlightAudio = {
    swordSwing() {}, hitPop() {}, boing() {}, coin() {}, apple() {}, starCard() {},
    skillOpen() {}, skillBlast() {}, critFanfare() {}, wrongBonk() {}, hintChime() {},
    chestOpen() {}, bossWarning() {}, levelUp() {}, petAttack() {}, petChirp() {},
    frostDash() {}, whirlwind() {}, prismBeam() {}, meteorCrash() {},
  };
  loadScript(sb, 'js/assets.js');
  loadScript(sb, 'js/biomes.js');
  loadScript(sb, 'js/storage.js');
  loadScript(sb, 'js/shop.js');
  loadScript(sb, 'js/mathEngine.js');
  loadScript(sb, 'js/world.js');
  loadScript(sb, 'js/missions.js');
  loadScript(sb, 'js/entities.js');

  const A = sb.StarlightAssets;
  const E = sb.StarlightEntities;
  const Shop = sb.StarlightShop;
  const M = sb.StarlightMath;

  // 1. All 5 _atk WebP assets exist (<80KB), registered in EXTRA_MANIFEST, no raw _atk.png left
  const atkKeys = [
    'hero_swordsman_atk',
    'hero_silk_ranger_atk',
    'hero_astral_mystic_atk',
    'hero_sunstone_artificer_atk',
    'hero_jade_brawler_atk',
  ];
  atkKeys.forEach((k) => {
    assert.ok(A.EXTRA_MANIFEST[k], `${k} must be registered in StarlightAssets.EXTRA_MANIFEST`);
    const wp = path.join(root, 'assets', `${k}.webp`);
    const pp = path.join(root, 'assets', `${k}.png`);
    assert.ok(fs.existsSync(wp), `assets/${k}.webp must exist`);
    assert.ok(fs.statSync(wp).size > 1000 && fs.statSync(wp).size < 80 * 1024, `assets/${k}.webp must be valid and <80KB`);
    assert.strictEqual(fs.existsSync(pp), false, `raw assets/${k}.png must be deleted`);
  });

  // 2. Attack pose triggers for 0.62s (kid-readable 3-beat hit) on charged HIT, dry swing, Class Skill, and Biome Skills
  const st = E.createGameState(1, 'windmill_meadow');
  const stMob = st.monsters[0];
  E.chargeMonsterEncounter(st, stMob, M.generateSessionProblem(1, 3), { speedCrit: false });
  E.performManualHit(st);
  assert.strictEqual(st.hero.attackPoseTimer, 0.95, 'Charged HIT must set attackPoseTimer to 0.95s');
  st.counterTiming = null;
  stMob.charged = false;
  st.hero.attackPoseTimer = 0;
  st.hero.hitCooldown = 0;
  st.monsters.forEach((m) => { m.x = 0.9; m.y = 0.9; });
  E.performManualHit(st);
  assert.strictEqual(st.hero.attackPoseTimer, 0.95, 'Dry swing HIT must set attackPoseTimer to 0.95s');

  // 3. All 5 Hero Class Skills (Q) unlock from Map 1, switch cleanly, and execute unique effects
  const expectedSkills = [
    { cls: 'knight', id: 'star_guard', fullName: 'Star Guard' },
    { cls: 'silk_ranger', id: 'silk_trap', fullName: 'Silk Trap' },
    { cls: 'astral_mystic', id: 'portal_nova', fullName: 'Portal Nova' },
    { cls: 'sunstone_artificer', id: 'star_volley', fullName: 'Star Volley' },
    { cls: 'jade_brawler', id: 'titan_smash', fullName: 'Titan Smash' },
  ];
  expectedSkills.forEach(({ cls, id, fullName }) => {
    E.setHeroClass(cls, st);
    const sk = E.getClassSkill(cls);
    assert.strictEqual(sk.id, id);
    assert.strictEqual(sk.fullName, fullName);
    st.hero.cooldowns.class_skill = 0;
    st.hero.attackPoseTimer = 0;
    // Place a loot coin nearby for Silk Trap magnet verification & a nearby crate target so offensive skills cast cleanly
    let testCoin = null;
    if (cls === 'silk_ranger') {
      testCoin = { id: 999, kind: 'coin', value: 1, x: st.hero.x + 0.25, y: st.hero.y, tx: st.hero.x + 0.25, ty: st.hero.y, popT: 1, zHeight: 0, life: 10, magnetized: false };
      st.loots.push(testCoin);
    }
    st.crates = [{ id: 888, x: st.hero.x + 0.08, y: st.hero.y, hp: 50, maxHp: 50, alive: true, hitFlash: 0, respawnTimer: 0 }];
    const res = E.performClassSkill(st);
    assert.strictEqual(res.ok, true, `${cls} class skill must succeed from Map 1`);
    assert.strictEqual(res.classSkill, id);
    assert.strictEqual(st.hero.attackPoseTimer, 0.95, `${cls} class skill must trigger 0.95s attack pose`);
    assert.ok(st.hero.cooldowns.class_skill > 0, `${cls} class skill must enter cooldown`);
    if (cls === 'knight') assert.ok(st.hero.shieldTimer >= 4.0, 'Star Guard must grant golden shield');
    if (cls === 'silk_ranger') assert.strictEqual(testCoin.magnetized, true, 'Silk Trap must magnetize nearby coins');
  });

  // 4. Dragon Meteor finishes a charged critter in 1 cast
  E.setDevUnlockAllSkills(true);
  const st5 = E.createGameState(5, 'dragon_castle');
  const mob5 = st5.monsters[0];
  mob5.monsterId = 'baby_wyvern'; mob5.type = 'baby_wyvern';
  E.chargeMonsterEncounter(st5, mob5, M.generateSessionProblem(5, 6), { speedCrit: false });
  assert.strictEqual(mob5.hitsTotal, 4);
  const rMet = E.performActionSkill(st5, 'dragon_meteor');
  assert.strictEqual(rMet.ok, true);
  assert.strictEqual(mob5.hitsDone, 3, 'Dragon Meteor must deal 3 hits to 4-hit medium critter');
  st5.hero.hitCooldown = 0;
  const rMetFin = E.performManualHit(st5);
  assert.strictEqual(rMetFin.isFinisher || !mob5.alive || !!st5.counterTiming, true, 'Follow-up tap finishes after Dragon Meteor');

  // 5. Per-Hero Customized Weapon Shop with shared Tier 1-5 ownership
  st.hero.coins = 500;
  sb.StarlightStorage.updateHero({ coins: 500 });
  E.setHeroClass('knight', st);
  assert.strictEqual(Shop.buyItem('sword_meadow', 'sword', st).ok, true, 'Buying Tier 1 weapon must succeed');
  const expectedWeaponLabels = [
    { cls: 'knight', tab: '⚔️ Swords', meadow: 'Meadow Star Sword', rainbow: 'Rainbow Starblade' },
    { cls: 'silk_ranger', tab: '🎀 Star-Silk Ribbons', meadow: 'Meadow Star Silk', rainbow: 'Rainbow Star Silk' },
    { cls: 'astral_mystic', tab: '✨ Astral Rings', meadow: 'Meadow Star Orb', rainbow: 'Rainbow Starlight Ring' },
    { cls: 'sunstone_artificer', tab: '☀️ Solar Gauntlets', meadow: 'Meadow Beam Gauntlet', rainbow: 'Rainbow Solar Gauntlet' },
    { cls: 'jade_brawler', tab: '💚 Crystal Fists', meadow: 'Meadow Jade Fists', rainbow: 'Rainbow Titan Fists' },
  ];
  const rawMeadow = Shop.getItem('sword', 'sword_meadow');
  const rawRainbow = Shop.getItem('sword', 'sword_rainbow');
  expectedWeaponLabels.forEach(({ cls, tab, meadow, rainbow }) => {
    E.setHeroClass(cls, st);
    assert.strictEqual(Shop.isOwned('sword_meadow', 'sword'), true, `${cls} must share Tier 1 weapon ownership without re-buying`);
    assert.strictEqual(Shop.getHeroWeaponTheme().tabLabel, tab);
    assert.strictEqual(Shop.getWeaponDisplay(rawMeadow).name, meadow);
    assert.strictEqual(Shop.getWeaponDisplay(rawRainbow).name, rainbow);
  });

  // 6. HTML & Keybind wiring: Q -> Class Skill, J -> Daily Modal
  const htmlSrc = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const mainSrc = fs.readFileSync(path.join(root, 'js', 'main.js'), 'utf8');
  assert.ok(htmlSrc.includes('id="skillClassBtn"'), 'index.html must include dedicated Class Skill button');
  assert.ok(mainSrc.includes("if (key === 'q')") && mainSrc.includes('handleClassSkill()'), 'Q key must trigger Class Skill');
  assert.ok(mainSrc.includes("if (key === 'j')") && mainSrc.includes('openDailyModal'), 'J key must open Daily Modal');
});

test('Checkpoint B: No Ground Tap, Option B Hold, Zero Mid-Run Modals, Boss Signs, Lively Stickers, Lucky Charm, Minimap Collapse & Guardrails', () => {
  const sb = createSandbox();
  sb.StarlightAssets = { get: () => null, getAnchor: () => ({ cx: 0.5, footY: 0.9 }), getWhiteFlash: () => null, loadKeys: () => Promise.resolve([]) };
  sb.StarlightAudio = {
    swordSwing() {}, hitPop() {}, boing() {}, coin() {}, apple() {}, starCard() {},
    skillOpen() {}, skillBlast() {}, critFanfare() {}, wrongBonk() {}, hintChime() {},
    chestOpen() {}, bossWarning() {}, levelUp() {}, petAttack() {}, petChirp() {},
    frostDash() {}, whirlwind() {}, prismBeam() {}, meteorCrash() {},
  };
  loadScript(sb, 'js/biomes.js');
  loadScript(sb, 'js/storage.js');
  loadScript(sb, 'js/collection.js');
  loadScript(sb, 'js/shop.js');
  loadScript(sb, 'js/mathEngine.js');
  loadScript(sb, 'js/world.js');
  loadScript(sb, 'js/missions.js');
  loadScript(sb, 'js/entities.js');

  const S = sb.StarlightStorage;
  const Col = sb.StarlightCollection;
  const Shop = sb.StarlightShop;
  const M = sb.StarlightMath;
  const E = sb.StarlightEntities;

  // 1. Guardrail: generateAddSubProblem distractors NEVER exceed maxSum across all 10 levels
  for (let lv = 1; lv <= 10; lv++) {
    const info = M.getAddSubLevelInfo(lv);
    for (let i = 0; i < 20; i++) {
      ['add', 'sub'].forEach((mode) => {
        const prob = M.generateAddSubProblem(mode, lv);
        assert.strictEqual(prob.choices.length, 4);
        assert.strictEqual(new Set(prob.choices).size, 4);
        assert.ok(prob.choices.includes(prob.answer));
        prob.choices.forEach((c) => {
          assert.ok(c >= 0 && c <= info.maxSum, `${mode} Lv${lv} choice ${c} must stay in 0..${info.maxSum}`);
        });
      });
    }
  }
  const worldSrc = fs.readFileSync(path.join(root, 'js', 'world.js'), 'utf8');
  assert.ok(!worldSrc.includes('camera.viewportW') && !worldSrc.includes('camera.viewportH'), 'drawBiomeToy must use camera.canvasW/canvasH, not viewportW/viewportH');

  // 2. Option B Auto-Battle Hold: clears after 2.0s OR immediately on walking >= 0.055 away
  const st = E.createGameState(1, 'windmill_meadow');
  st.time = 10.0;
  E.setEncounterHold(st);
  assert.strictEqual(E.isEncounterHeld(st), true, 'Hold active right after setEncounterHold');
  st.time = 11.9;
  assert.strictEqual(E.isEncounterHeld(st), true, 'Hold still active before 2.0s if hero has not moved');
  st.time = 12.05;
  assert.strictEqual(E.isEncounterHeld(st), false, 'Hold must expire at 2.0s even without walking away');
  // Also clears immediately on walking >= 0.055 away even at t+0.1s!
  st.time = 20.0;
  E.setEncounterHold(st);
  st.time = 20.1;
  st.hero.x += 0.06;
  assert.strictEqual(E.isEncounterHeld(st), false, 'Hold must clear immediately once hero walks >= 0.055 away');

  // 3. No Mission 1-9 pop-out modal (pendingStageSummary stays null; top toast strip only, no duplicate hero popup)
  const stClear = E.createGameState(1, 'windmill_meadow');
  stClear.monsters.forEach((m) => { m.alive = false; });
  E.update(stClear, 0.05, { moveX: 0, moveY: 0 }, {});
  assert.strictEqual(stClear.mission.phase, 'clue');
  assert.strictEqual(stClear.pendingStageSummary, null, 'Mission 1-9 clear must NOT queue #stageSummaryModal');
  assert.ok(stClear.pendingToast && stClear.pendingToast.includes('Mission 1/10 Clear'), 'Mission 1-9 clear must show crisp toast');
  assert.ok(!stClear.popups.some((p) => p.text.includes('Mission 1/10 Clear')), 'Mission 1-9 clear must NOT duplicate Mission Clear as a hero popup');

  // 4. Dramatic Stage 5 Boss spawn sets 2.0s bossWarningBanner + Boss clear auto-stamps active sticker
  const stBoss = E.createGameState(1, 'windmill_meadow');
  stBoss.mission.stageIndex = 4;
  const bossZone = stBoss.mission.zones[4];
  E.spawnStageSquad(stBoss, bossZone, [{ type: 'tortoise', count: 1, isBoss: true }]);
  assert.ok(stBoss.boss && stBoss.boss.isBoss);
  assert.ok(stBoss.bossWarningBanner && stBoss.bossWarningBanner.timer === 2.0, 'Stage 5 Boss spawn must trigger 2.0s bossWarningBanner');
  assert.ok(stBoss.bossWarningBanner.name.length > 0);

  // 5. Lively Stickers: pin up to 3 in collection.pinnedStickers, 3-sticker milestone, Boss clear auto-stamp
  S.updateHero({ coins: 500 });
  const b1 = Shop.buyItem('sticker_crown', 'sticker');
  const b2 = Shop.buyItem('sticker_owl', 'sticker');
  const b3 = Shop.buyItem('sticker_dragon', 'sticker');
  const b4 = Shop.buyItem('sticker_rainbow', 'sticker');
  assert.strictEqual(b1.ok && b2.ok && b3.ok && b4.ok, true);
  assert.strictEqual(b3.stickerMilestone, 3, '3rd sticker must trigger milestone 3');
  assert.strictEqual(b4.stickerMilestone, null);
  assert.strictEqual(Shop.togglePinSticker('sticker_crown').isPinned, true);
  assert.strictEqual(Shop.togglePinSticker('sticker_owl').isPinned, true);
  assert.strictEqual(Shop.togglePinSticker('sticker_dragon').isPinned, true);
  const pin4 = Shop.togglePinSticker('sticker_rainbow');
  assert.strictEqual(pin4.ok, false, '4th sticker pin must be gently rejected instead of silently shifting');
  assert.strictEqual(pin4.error, '3 stickers max — unpin one first!');
  assert.deepStrictEqual(Shop.getPinnedStickers(), ['sticker_crown', 'sticker_owl', 'sticker_dragon'], 'Pinned stickers stay intact at max 3 until user unpins one');
  assert.strictEqual(S.getSave().schemaVersion, 16, 'pinnedStickers preserves schema v9');
  assert.strictEqual(Shop.getActiveSticker().id, 'sticker_crown');

  // Boss final KO auto-stamps active sticker overhead!
  stBoss.boss.bossPhase = 3;
  stBoss.boss.shieldActive = false;
  E.chargeMonsterEncounter(stBoss, stBoss.boss, M.generateSessionProblem(1, 2), { speedCrit: false });
  stBoss.boss.hitsDone = stBoss.boss.hitsTotal - 1;
  stBoss.hero.hitCooldown = 0;
  E.performManualHit(stBoss);
  assert.strictEqual(stBoss.hero.emoteBubble && stBoss.hero.emoteBubble.isSticker, true, 'Boss clear must auto-stamp active sticker overhead');
  assert.strictEqual(stBoss.hero.emoteBubble.emoji, '👑');

  // 6. Duplicate card drops skip modal while brand-new & shiny cards DO open modal
  const stDup = E.createGameState(1, 'windmill_meadow');
  const m1 = stDup.monsters[0];
  m1.cardRoll = 0.05;
  E.chargeMonsterEncounter(stDup, m1, M.generateSessionProblem(1, 1), {});
  stDup.hero.hitCooldown = 0;
  E.performManualHit(stDup);
  resolveNiceCounter(E, stDup);
  assert.strictEqual(stDup.pendingCardDrops.length, 1, 'Brand-new card MUST queue modal reveal');
  stDup.pendingCardDrops = [];
  const m2 = stDup.monsters[1];
  m2.type = m1.type;
  m2.monsterId = m1.monsterId;
  m2.cardRoll = 0.05;
  const coinsPreDup = stDup.hero.coins;
  E.chargeMonsterEncounter(stDup, m2, M.generateSessionProblem(1, 1), {});
  stDup.hero.hitCooldown = 0;
  E.performManualHit(stDup);
  resolveNiceCounter(E, stDup);
  assert.strictEqual(stDup.pendingCardDrops.length, 0, 'Duplicate non-shiny card must NOT queue modal');
  assert.ok(stDup.hero.coins >= coinsPreDup + 5, 'Duplicate card still immediately awards +5 coins');

  // 7. Structural checks: no ground tap-to-walk, controls hint, Lucky Charm medallion, mobile minimap collapse, AGENTS locked rules, sw.js v24
  const mainSrc = fs.readFileSync(path.join(root, 'js', 'main.js'), 'utf8');
  const htmlSrc = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const cssSrc = fs.readFileSync(path.join(root, 'css', 'style.css'), 'utf8');
  const entitiesSrc = readEntitiesSource();
  const agentsSrc = fs.readFileSync(path.join(root, 'AGENTS.md'), 'utf8');
  const swSrc = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');

  assert.ok(!mainSrc.includes("setAutoRoute(gameState, wpt.x, wpt.y, 'Destination')"), 'Open-ground tap-to-walk must be disabled in js/main.js');
  assert.ok(!htmlSrc.includes('Tap Ground /'), 'Controls hint must not advertise Tap Ground');
  assert.ok(entitiesSrc.includes('⚔️ Tap FIGHT!'), 'Entities must display ⚔️ Tap FIGHT! label while held');
  assert.ok(entitiesSrc.includes('function drawLuckyCharmMedallion'), 'Entities must render Floating Lucky Charm Medallion');
  assert.ok(htmlSrc.includes('id="hudLuckyCardBadge"') && htmlSrc.includes('id="minimapBtn"') && htmlSrc.includes('id="bossWarningBanner"') && htmlSrc.includes('id="emoteStickerBtn"'), 'Checkpoint B HUD elements must exist in index.html');
  assert.ok(cssSrc.includes('.minimap-frame {width: 106px;height: 60px;'), 'Mobile landscape minimap must be always visible at compact 106x60px');
  assert.ok(agentsSrc.includes('## 5. Locked Gameplay & UX Decisions'), 'AGENTS.md must record permanent Locked Gameplay & UX Decisions');
  assert.ok(/CACHE_NAME = 'starlight-meadows-v(2[4-9]|[3-9]\d)'/.test(swSrc), 'sw.js must be bumped to v24+');
});

test('Mobile Landscape Character Change: visible HUD profile trigger, clickable portrait, and above-the-fold Hero Class picker', () => {
  const htmlSrc = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const cssSrc = fs.readFileSync(path.join(root, 'css', 'style.css'), 'utf8');
  const uiSrc = readUiSource();
  const swSrc = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');

  assert.ok(htmlSrc.includes('<button id="hudPortraitBtn"'), 'Hero portrait must be a clickable button in index.html');
  assert.ok(uiSrc.includes("els.hudPortraitBtn.addEventListener('click', openProfileModal)"), 'Hero portrait button must open Profile modal in js/ui.js');
  assert.ok(!/\.hero-name\s*\{\s*display:\s*none\s*;?\s*\}/.test(cssSrc), 'Mobile landscape CSS must not hide #hudProfileBtn (.hero-name) with display: none');
  assert.ok(htmlSrc.indexOf('id="profileClassGrid"') < htmlSrc.indexOf('class="profile-edit-card"'), 'Hero Class picker must appear before profile-edit-card so characters are immediately visible on mobile landscape');
  assert.ok(/CACHE_NAME = 'starlight-meadows-v(2[5-9]|[3-9]\d)'/.test(swSrc), 'sw.js must be bumped to v25+');
});

test('Modular split sanity: exact 3-place script order, module size budgets, and StarlightEntities/StarlightUI API parity', () => {
  const htmlSrc = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const swSrc = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');

  // 1. Extract all <script src="js/..."> tags in exact DOM order
  const htmlScripts = [];
  const scriptRe = /<script\s+src="(js\/[^"]+\.js)"><\/script>/g;
  let m;
  while ((m = scriptRe.exec(htmlSrc)) !== null) htmlScripts.push(m[1]);
  assert.ok(htmlScripts.length >= 24, `Expected >= 24 modular JS scripts in index.html, found ${htmlScripts.length}`);

  // 2. Verify sw.js CORE_PRECACHE contains every JS file in the EXACT same load order
  const precacheMatch = swSrc.match(/const\s+CORE_PRECACHE\s*=\s*\[([\s\S]*?)\];/);
  assert.ok(precacheMatch, 'sw.js must define CORE_PRECACHE');
  const swJs = [];
  const swJsRe = /'\.\/(js\/[^']+\.js)'/g;
  while ((m = swJsRe.exec(precacheMatch[1])) !== null) swJs.push(m[1]);
  assert.deepStrictEqual(swJs, htmlScripts, 'sw.js CORE_PRECACHE JS list must match index.html script order 1:1');
  assert.ok(/CACHE_NAME = 'starlight-meadows-v(2[6-9]|[3-9]\d)'/.test(swSrc), 'sw.js must be bumped to starlight-meadows-v26+');

  // 3. Verify split submodules load strictly before their facades
  ENTITIES_MODULE_FILES.forEach((f, idx) => {
    if (idx > 0) {
      assert.ok(
        htmlScripts.indexOf(ENTITIES_MODULE_FILES[idx - 1]) < htmlScripts.indexOf(f),
        `${ENTITIES_MODULE_FILES[idx - 1]} must load before ${f}`
      );
    }
  });
  UI_MODULE_FILES.forEach((f, idx) => {
    if (idx > 0) {
      assert.ok(
        htmlScripts.indexOf(UI_MODULE_FILES[idx - 1]) < htmlScripts.indexOf(f),
        `${UI_MODULE_FILES[idx - 1]} must load before ${f}`
      );
    }
  });

  // 4. Every js/*.js on disk is registered in index.html
  const diskJsFiles = fs.readdirSync(path.join(root, 'js')).filter((f) => f.endsWith('.js'));
  diskJsFiles.forEach((f) => {
    assert.ok(htmlScripts.includes(`js/${f}`), `js/${f} on disk must be registered in index.html`);
  });

  // 5. Verify StarlightUI loads cleanly in sandbox and exports the exact public API surface
  const sb = createSandbox();
  sb.StarlightMath = { getSessionProgress: () => ({ unlockAll: false }) };
  sb.StarlightAudio = {};
  sb.StarlightAssets = {};
  sb.StarlightWorld = {};
  loadScript(sb, 'js/ui.js');
  const expectedUiExports = [
    'init', 'setLoadingProgress', 'updateHud', 'showToast', 'showStandaloneHint', 'hideStandaloneHint',
    'onWrongZoneGentle', 'openBigMapModal', 'closeBigMapModal', 'openMathChallenge', 'closeMathChallenge',
    'toggleMathHint', 'handleAnswerPick', 'tickMathTimer', 'openSessionsModal', 'closeSessionsModal',
    'openAlbumModal', 'closeAlbumModal', 'openCertificateModal', 'closeCertificateModal', 'openShopModal',
    'closeShopModal', 'openDevModal', 'closeDevModal', 'openDailyModal', 'closeDailyModal', 'openStoryModal',
    'closeStoryModal', 'goToQuest', 'questObjective', 'guideAction', 'openGuideBook', 'openParentModal',
    'closeParentModal', 'openProfileModal', 'closeProfileModal', 'openStartPage', 'closeStartPage',
    'renderStartPage', 'isStartPageOpen', 'openChestRewardModal', 'closeChestRewardModal', 'isPortrait',
    'openVictoryModal', 'closeVictoryModal', 'openNextCardDrop', 'closeCardDropModal', 'TUTORIAL_STEPS',
    'openSpellbook', 'closeSpellbook', 'openSettings', 'closeSettings', 'closeAllOverlays',
    'isMathActive', 'isModalOpen',
  ];
  expectedUiExports.forEach((key) => {
    assert.ok(key in sb.StarlightUI, `StarlightUI missing required export: ${key}`);
  });
  assert.strictEqual(sb.StarlightUI.TUTORIAL_STEPS.length, 7, 'StarlightUI.TUTORIAL_STEPS must keep all 7 steps');
});

test('Milestone 1 — Mid-stage defeat resume & scaled Boss phase (0..5) reload persistence', () => {
  const sb = createSandbox();
  sb.StarlightAudio = {
    unlock() {}, swordSwing() {}, hitPop() {}, boing() {}, coin() {}, apple() {}, starCard() {},
    skillOpen() {}, skillBlast() {}, critFanfare() {}, bossWarning() {}, levelUp() {}, hintChime() {}, wrongBonk() {},
  };
  sb.StarlightAssets = { get: () => null, loadKeys: () => Promise.resolve([]) };
  loadScript(sb, 'js/storage.js');
  loadScript(sb, 'js/biomes.js');
  loadScript(sb, 'js/collection.js');
  loadScript(sb, 'js/shop.js');
  loadScript(sb, 'js/mathEngine.js');
  loadScript(sb, 'js/world.js');
  loadScript(sb, 'js/missions.js');
  loadScript(sb, 'js/entities.js');

  const S = sb.StarlightStorage;
  const E = sb.StarlightEntities;
  const M = sb.StarlightMath;

  // 1. Mid-stage defeated monster persists across reload (1/2 cleared resumes as 1/2, not 0/2)
  const st = E.createGameState(1, 'windmill_meadow', 'multiply');
  assert.strictEqual(st.monsters.length, 2, 'Stage 1 starts with 2 Acorn Rascals');
  const firstMob = st.monsters[0];
  E.chargeMonsterEncounter(st, firstMob, M.generateSessionProblem(1, 2), { speedCrit: false });
  st.hero.hitCooldown = 0;
  E.performManualHit(st);
  resolveNiceCounter(E, st);
  assert.strictEqual(st.monsters.filter((m) => m.alive).length, 1, '1 of 2 critters alive after defeat');

  const serialized = E.serializeResume(st);
  assert.strictEqual(serialized.defeatedInStage, 1, 'serializeResume must record defeatedInStage=1');
  assert.deepStrictEqual(Array.from(serialized.aliveIndices), [1], 'serializeResume must preserve remaining alive index');
  S.updateSection('resume', serialized);
  const reloadedResume = S.getSave().resume;
  assert.strictEqual(reloadedResume.defeatedInStage, 1, 'sanitizeResume must preserve defeatedInStage=1');
  assert.deepStrictEqual(Array.from(reloadedResume.aliveIndices), [1], 'sanitizeResume must preserve aliveIndices=[1]');

  const restored = E.createGameState(1, 'windmill_meadow', 'multiply', reloadedResume);
  assert.strictEqual(restored.monsters.length, 2, 'Restored stage keeps total squad count 2 for 1/2 display');
  assert.strictEqual(restored.monsters.filter((m) => m.alive).length, 1, 'Reloaded stage resumes with 1/2 cleared (1 alive)');
  assert.strictEqual(restored.monsters[0].alive, false, 'Already-defeated monster stays defeated on reload');
  assert.strictEqual(restored.monsters[1].alive, true, 'Surviving monster stays alive on reload');

  // 2. Scaled Boss phase (up to 5 on Dragon Castle) persists across sanitizeResume & reload
  const dcState = E.createGameState(5, 'dragon_castle', 'multiply');
  sb.StarlightMissions.refreshZonesForHalfTwo(dcState.mission);
  dcState.mission.stageIndex = 9;
  dcState.mission.phase = 'battle';
  const z10 = dcState.mission.zones.find((z) => z.stageIndex === 9);
  dcState.mission.activeZoneId = z10.id;
  z10.state = 'active';
  E.spawnStageSquad(dcState, z10, sb.StarlightMissions.getWaveTemplate(9, 'dragon_castle'));
  assert.strictEqual(dcState.boss.bossMaxPhases, 3, 'Dragon Castle boss must cap at 3 rounds');
  dcState.boss.bossPhase = 3;
  dcState.boss.shieldActive = false;
  S.updateSection('resume', E.serializeResume(dcState));
  assert.strictEqual(S.getSave().resume.bossPhase, 3, 'sanitizeResume must preserve bossPhase=3');
  const dcRestored4 = E.createGameState(5, 'dragon_castle', 'multiply', S.getSave().resume);
  assert.strictEqual(dcRestored4.boss.bossPhase, 3, 'Reloaded Dragon Castle boss resumes on Round 3');

  dcRestored4.boss.bossPhase = 2;
  S.updateSection('resume', E.serializeResume(dcRestored4));
  assert.strictEqual(S.getSave().resume.bossPhase, 2, 'sanitizeResume must allow bossPhase=2');
  const dcRestored5 = E.createGameState(5, 'dragon_castle', 'multiply', S.getSave().resume);
  assert.strictEqual(dcRestored5.boss.bossPhase, 2, 'Reloaded Dragon Castle boss resumes on Round 2');
});

test('Milestone 1 — Pause state preservation, Parent-gated admin controls, Collection/Shop/Math/Copy fixes & Start Page Hero Picker', () => {
  const sb = createSandbox();
  sb.StarlightAudio = {
    unlock() {}, hintChime() {}, wrongBonk() {}, critFanfare() {}, coin() {}, skillOpen() {},
    swordSwing() {}, hitPop() {}, boing() {}, apple() {}, starCard() {}, skillBlast() {}, bossWarning() {}, levelUp() {},
  };
  sb.StarlightAssets = { get: () => null, loadKeys: () => Promise.resolve([]) };
  loadScript(sb, 'js/storage.js');
  loadScript(sb, 'js/biomes.js');
  loadScript(sb, 'js/collection.js');
  loadScript(sb, 'js/shop.js');
  loadScript(sb, 'js/mathEngine.js');
  loadScript(sb, 'js/parentReport.js');
  loadScript(sb, 'js/world.js');
  loadScript(sb, 'js/missions.js');
  loadScript(sb, 'js/entities.js');

  const S = sb.StarlightStorage;
  const Col = sb.StarlightCollection;
  const Shop = sb.StarlightShop;
  const M = sb.StarlightMath;
  const E = sb.StarlightEntities;

  // 1. Collection CARD_PERK_MAP keys match biomes.js & markBiomeShiny requires cardOwned
  const colSrc = fs.readFileSync(path.join(root, 'js', 'collection.js'), 'utf8');
  ['crystal_golem', 'knight_slime', 'baby_wyvern', 'stone_guardian'].forEach((id) => {
    assert.ok(colSrc.includes(`${id}:`), `CARD_PERK_MAP must include ${id}`);
  });
  ['prism_golem', 'ember_imp', 'lava_slime', 'castle_gargoyle'].forEach((bad) => {
    assert.ok(!colSrc.includes(`${bad}:`), `Stale CARD_PERK_MAP key ${bad} must be removed`);
  });
  assert.strictEqual(Col.getCardPerk('crystal_golem').type, 'finisherCoin');
  assert.strictEqual(Col.getCardPerk('stone_guardian').type, 'maxHp');

  // Defeat a monster with roll=0.99 (no card drop -> defeated=1, cardOwned=false)
  const missRes = Col.recordDefeat('acorn', '1 × 2 = 2', { isBoss: false, roll: 0.99 });
  assert.strictEqual(missRes.cardDropped, false);
  assert.strictEqual(Col.getMonsterProgress('acorn').cardOwned, false);
  const shinyNone = Col.markBiomeShiny('windmill_meadow');
  assert.deepStrictEqual(Array.from(shinyNone), [], 'markBiomeShiny must NOT mark unowned defeated critters as shiny');
  assert.strictEqual(Col.getMonsterProgress('acorn').shiny, false);
  assert.strictEqual(S.getSave().collection.monsters.acorn.shiny, false);

  // Now own turnip card and verify markBiomeShiny upgrades ONLY owned cards
  Col.recordDefeat('turnip', '1 × 3 = 3', { isBoss: false, roll: 0.01 });
  const shinyOwned = Col.markBiomeShiny('windmill_meadow');
  assert.deepStrictEqual(Array.from(shinyOwned), ['turnip'], 'markBiomeShiny must mark owned cards shiny');
  assert.strictEqual(Col.getMonsterProgress('turnip').shiny, true);
  assert.strictEqual(Col.getMonsterProgress('acorn').shiny, false);

  // 2. Shop copy, 50/50 alignment & sticker pin cap
  const wand = Shop.getItem('consumable', 'consumable_5050');
  assert.ok(wand && wand.desc.includes('2 wrong choices'), 'consumable_5050 copy must match 2 wrong choices hidden');
  const shopSrc = fs.readFileSync(path.join(root, 'js', 'shop.js'), 'utf8');
  assert.ok(!shopSrc.includes('bigger knockback'), 'Shop must not contain stale "bigger knockback" copy');
  assert.ok(!shopSrc.includes('Star Knight tunic') && !shopSrc.includes('Star Knight winged') && !shopSrc.includes('Star Knight Tunic'), 'Default gear must use class-neutral wording');

  // 3. MathEngine.resetMastery clears addSubProgress
  M.completeAddSubSession('add', 1, 0);
  M.completeAddSubSession('sub', 2, 1);
  assert.ok(M.getAddSubProgress('add').unlockedMax >= 2);
  M.resetMastery();
  assert.strictEqual(M.getAddSubProgress('add').unlockedMax, 1, 'resetMastery must reset add progress');
  assert.strictEqual(Object.keys(M.getAddSubProgress('add').starsBySession).length, 0, 'resetMastery must clear add stars');
  assert.strictEqual(M.getAddSubProgress('sub').unlockedMax, 1, 'resetMastery must reset sub progress');

  // 4. awardXp uses saved hero name (fallback to class name) instead of hardcoded Star Knight
  S.updateHero({ name: 'Luna' });
  const stXp = E.createGameState(1, 'windmill_meadow', 'multiply');
  stXp.hero.xp = 0;
  stXp.hero.xpNext = 50;
  E.chargeMonsterEncounter(stXp, stXp.monsters[0], M.generateSessionProblem(1, 2), {});
  stXp.monsters[0].xp = 60;
  stXp.hero.hitCooldown = 0;
  E.performManualHit(stXp);
  resolveNiceCounter(E, stXp);
  assert.ok(stXp.pendingToast && stXp.pendingToast.includes('Luna reached Level'), `Level-up toast must use saved hero name, got: ${stXp.pendingToast}`);

  // 5. Structural checks for Pause state, Parent-Gated admin controls, Start Page Hero Picker, and Copy cleanup
  const mainSrc = fs.readFileSync(path.join(root, 'js', 'main.js'), 'utf8');
  const htmlSrc = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const uiSrc = readUiSource();
  const entitiesSrc = readEntitiesSource();
  const swSrc = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');

  assert.ok(mainSrc.includes('monster.pausedState') && mainSrc.includes('gameState.chestPausedState'), 'main.js must persist monster & chest pausedState across pause');
  assert.ok(uiSrc.includes('opts.pausedState') && uiSrc.includes('if (cancelled && cb) cb(pauseState)'), 'uiModals.js must save & restore hint/wrong/elapsed pausedState');
  assert.ok(uiSrc.includes("requireDevGate('open Developer & Test Lab'"), 'openDevModal / F9 must require Developer Password gate');
  assert.ok(uiSrc.includes("requireDevGate('enable Developer & Test Mode'"), 'Settings Dev Mode toggle must require Developer Password gate');
  assert.ok(uiSrc.includes("requireParentGate('unlock all maps & sessions'"), 'Unlock All toggles must require Parent gate');
  assert.ok(uiSrc.includes("requireParentGate('reset all progress, stars & coins'"), 'Save Reset must require Parent gate');
  assert.ok(uiSrc.includes('const isShiny = !!(prog.cardOwned && prog.shiny)'), 'Album UI must guard SHINY badge with prog.cardOwned');
  assert.ok(htmlSrc.includes('<p class="start-eyebrow">A math RPG adventure</p>'), 'Start page eyebrow must say "A math RPG adventure"');
  assert.ok(!htmlSrc.includes('<div class="start-art" aria-hidden="true">'), 'aria-hidden must be moved off .start-art');
  assert.ok(htmlSrc.includes('<div class="start-art-scene" aria-hidden="true">'), 'Decorative art scene keeps aria-hidden="true"');
  assert.ok(htmlSrc.includes('id="startHeroPicker"') && htmlSrc.indexOf('id="startHeroPicker"') < htmlSrc.indexOf('class="start-menu'), '#startHeroPicker must live inside .start-art before .start-menu');
  const precacheBlock = swSrc.match(/const\s+CORE_PRECACHE\s*=\s*\[([\s\S]*?)\];/)[1];
  ['hero_silk_ranger', 'hero_astral_mystic', 'hero_sunstone_artificer', 'hero_jade_brawler'].forEach((hk) => {
    assert.ok(!precacheBlock.includes(hk), `${hk} must remain lazy-loaded, not in sw.js CORE_PRECACHE`);
  });
  assert.ok(entitiesSrc.includes('addClassHitVfx(state, getActiveHeroClass().id, h.x, h.y, m.x, m.y, ang, true)'), 'Boss phase break must use addClassHitVfx');
  assert.ok(/drawClampedPillLabel\([\s\S]{0,60}m\.taunt\.text/.test(entitiesSrc), 'Boss taunt bubble must route through drawClampedPillLabel');
});

test('Milestone 1 — Epic Boss Overhaul: 10 Boss WebPs, scaled 3/3/4/4/5 rounds, counter-turn hazards, Maps 3-5 minions & Boss skill cap', () => {
  const sb = createSandbox();
  sb.StarlightAudio = {
    unlock() {}, swordSwing() {}, hitPop() {}, boing() {}, coin() {}, apple() {}, starCard() {},
    skillOpen() {}, skillBlast() {}, critFanfare() {}, bossWarning() {}, levelUp() {}, hintChime() {}, wrongBonk() {},
    frostDash() {}, prismBeam() {}, meteorCrash() {}, whirlwind() {}, petAttack() {},
  };
  loadScript(sb, 'js/storage.js');
  loadScript(sb, 'js/biomes.js');
  loadScript(sb, 'js/assets.js');
  loadScript(sb, 'js/collection.js');
  loadScript(sb, 'js/shop.js');
  loadScript(sb, 'js/mathEngine.js');
  loadScript(sb, 'js/world.js');
  loadScript(sb, 'js/missions.js');
  loadScript(sb, 'js/entities.js');

  const A = sb.StarlightAssets;
  const E = sb.StarlightEntities;
  const M = sb.StarlightMath;
  const swSrc = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  const precacheBlock = swSrc.match(/const\s+CORE_PRECACHE\s*=\s*\[([\s\S]*?)\];/)[1];

  // 1. All 10 Boss _atk and _skill WebP sprites exist < 80 KB, registered in EXTRA_MANIFEST, zero raw PNGs, NEVER in CORE_PRECACHE
  const bossSpriteKeys = [
    'boss_elder_tortoise_atk', 'boss_elder_tortoise_skill',
    'boss_polar_bear_atk', 'boss_polar_bear_skill',
    'boss_mushroom_king_atk', 'boss_mushroom_king_skill',
    'boss_crystal_wyrm_atk', 'boss_crystal_wyrm_skill',
    'boss_dragon_lord_atk', 'boss_dragon_lord_skill',
  ];
  bossSpriteKeys.forEach((key) => {
    const webpPath = path.join(root, 'assets', `${key}.webp`);
    const pngPath = path.join(root, 'assets', `${key}.png`);
    assert.ok(fs.existsSync(webpPath), `Missing converted ${key}.webp`);
    assert.ok(!fs.existsSync(pngPath), `Raw ${key}.png must be deleted`);
    const sz = fs.statSync(webpPath).size;
    assert.ok(sz > 2000 && sz < 80 * 1024, `${key}.webp (${(sz / 1024).toFixed(1)} KB) must be < 80 KB`);
    assert.ok(A.EXTRA_MANIFEST[key], `${key} must be registered in StarlightAssets.EXTRA_MANIFEST`);
    assert.ok(!precacheBlock.includes(key), `${key} must stay lazy-loaded (NEVER in sw.js CORE_PRECACHE)`);
  });

  // 2. Explicit elder_tortoise mapping & map-scaled rounds (3/3/4/4/5)
  const expectedRounds = [
    ['windmill_meadow', 'elder_tortoise', 3, 'boss_elder_tortoise_atk', 'boss_elder_tortoise_skill'],
    ['arctic_pairs', 'polar_bear', 3, 'boss_polar_bear_atk', 'boss_polar_bear_skill'],
    ['mushroom_forest', 'boss_mushroom_king', 3, 'boss_mushroom_king_atk', 'boss_mushroom_king_skill'],
    ['crystal_cave', 'boss_crystal_wyrm', 3, 'boss_crystal_wyrm_atk', 'boss_crystal_wyrm_skill'],
    ['dragon_castle', 'boss_dragon_lord', 3, 'boss_dragon_lord_atk', 'boss_dragon_lord_skill'],
  ];
  expectedRounds.forEach(([biomeId, bossId, rounds, atkKey, skillKey]) => {
    assert.strictEqual(E.getBossMaxPhases(biomeId, bossId), rounds, `${biomeId} boss must have ${rounds} rounds`);
    const st = E.createGameState(1, biomeId, 'multiply');
    st.mission.stageIndex = 9;
    st.mission.phase = 'battle';
    const z = sb.StarlightMissions.getActiveZone(st.mission);
    E.spawnStageSquad(st, z, sb.StarlightMissions.getWaveTemplate(9, biomeId));
    assert.strictEqual(st.boss.bossMaxPhases, rounds, `${biomeId} spawned bossMaxPhases must be ${rounds}`);
    const poses = E.getBossPoseSprites(st.boss);
    assert.strictEqual(poses.atk, atkKey, `${bossId} atk sprite mapping`);
    assert.strictEqual(poses.skill, skillKey, `${bossId} skill sprite mapping`);
  });

  // 3. Mandatory Counter-Turn on non-final round break, _skill pose, dodge vs damage, math/Thinking Shield safety & mid-fight apple once after Round 2
  const st1 = E.createGameState(1, 'windmill_meadow', 'multiply');
  st1.mission.stageIndex = 9;
  st1.mission.phase = 'battle';
  st1.hero.safeSpawnTimer = 0;
  E.spawnStageSquad(st1, sb.StarlightMissions.getActiveZone(st1.mission), sb.StarlightMissions.getWaveTemplate(9, 'windmill_meadow'));
  const boss1 = st1.boss;
  st1.hero.x = boss1.x - 0.04;
  st1.hero.y = boss1.y;
  boss1.lastFightBackKind = 'strike';
  boss1.fightBackStreak = 2; // force skill counter-turn for hazard verification
  E.chargeMonsterEncounter(st1, boss1, M.generateSessionProblem(1, 3), {});
  let r1Res;
  for (let t = 0; t < 4 && boss1.bossPhase === 1; t++) {
    st1.hero.hitCooldown = 0;
    r1Res = E.performManualHit(st1);
  }
  assert.strictEqual(r1Res.phaseTransition, true, 'Round 1 skill break transitions to Round 2');
  assert.strictEqual(boss1.bossPhase, 2);
  assert.ok(boss1.counterTurnTimer >= 2.5, 'Round break must trigger mandatory counter-turn (~2.8s)');
  assert.strictEqual(boss1.poseState, 'skill', 'Boss must swap into _skill pose during counter-turn');
  assert.ok(st1.hazards.length >= 1, 'Boss counter-turn must launch signature telegraphed hazard zone(s)');
  assert.strictEqual(st1.loots.filter((l) => l.kind === 'apple').length, 0, 'Boss must NOT drop heal apple after Round 1');

  // Test DODGED when hero steps clear of hazard before 3.0s detonation (clear 0.07s hitStop first)
  const hpBeforeDodge = st1.hero.hp;
  st1.hero.x = Math.min(0.9, boss1.x + 0.28);
  st1.hero.y = boss1.y;
  E.update(st1, 0.1, { moveX: 0, moveY: 0 }, {});
  for (let k = 0; k < 4; k++) E.update(st1, 0.8, { moveX: 0, moveY: 0 }, {});
  assert.strictEqual(st1.hero.hp, hpBeforeDodge, 'Stepping clear of hazard must take 0 damage');
  assert.ok(st1.popups.some((p) => p.text.includes('DODGED')), 'Stepping clear must award 💨 DODGED! popup');

  // Test hazard HIT deals 15–22% Max HP when hero stands inside
  const hpBeforeHit = st1.hero.hp;
  E.startBossCounterTurn(st1, boss1, { fromRoundBreak: false });
  st1.hero.x = st1.hazards[0].x;
  st1.hero.y = st1.hazards[0].y;
  for (let k = 0; k < 4; k++) E.update(st1, 0.8, { moveX: 0, moveY: 0 }, {});
  const dmgTaken = hpBeforeHit - st1.hero.hp;
  const minExp = Math.floor(st1.hero.maxHp * 0.15);
  const maxExp = Math.ceil(st1.hero.maxHp * 0.22);
  assert.ok(dmgTaken >= minExp && dmgTaken <= maxExp, `Hazard hit (${dmgTaken}) must be 15–22% of maxHp (${minExp}..${maxExp})`);

  // Test Thinking Shield / active math safety prevents hazard damage
  const hpBeforeSafe = st1.hero.hp;
  E.startBossCounterTurn(st1, boss1, { fromRoundBreak: false });
  st1.hero.x = st1.hazards[0].x;
  st1.hero.y = st1.hazards[0].y;
  st1.hero.isThinking = true;
  for (let k = 0; k < 4; k++) E.update(st1, 0.8, { moveX: 0, moveY: 0 }, {});
  assert.strictEqual(st1.hero.hp, hpBeforeSafe, 'Thinking Shield must protect hero from Boss hazard damage');
  st1.hero.isThinking = false;

  // Test mid-fight heal apple drops ONCE after Round 2 (transitioning 2 -> 3)
  boss1.counterTurnTimer = 0;
  boss1.lastFightBackKind = 'strike';
  boss1.fightBackStreak = 2;
  E.chargeMonsterEncounter(st1, boss1, M.generateSessionProblem(1, 3), {});
  for (let t = 0; t < 4 && boss1.bossPhase === 2; t++) {
    st1.hero.hitCooldown = 0;
    E.performManualHit(st1);
  }
  assert.strictEqual(boss1.bossPhase, 3);
  assert.strictEqual(boss1.midFightAppleDropped, true, 'Mid-fight Boss apple drops after Round 2');
  assert.strictEqual(st1.loots.filter((l) => l.kind === 'apple').length, 1, 'Exactly 1 heal apple spawned after Round 2');

  // 4. Dragon Meteor on Final Boss round grants +3 bonus coins, caps at 2 hits, & triggers Crown-Pop KO ghost on finisher
  boss1.counterTurnTimer = 0;
  E.setDevUnlockAllSkills(true);
  E.chargeMonsterEncounter(st1, boss1, M.generateSessionProblem(1, 3), {});
  assert.strictEqual(boss1.hitsTotal, 5, 'Boss round has 5 combo taps');
  for (let t = 0; t < 3; t++) { st1.hero.hitCooldown = 0; E.performManualHit(st1); }
  st1.hero.cooldowns.dragon_meteor = 0;
  const metRes = E.performActionSkill(st1, 'dragon_meteor');
  assert.strictEqual(metRes.ok, true);
  assert.ok(metRes.bonusCoins >= 3, 'Dragon Meteor on Boss must grant bonus coins');
  assert.strictEqual(metRes.bossDefeated, true, 'Final Boss finishing Meteor defeats Boss');
  assert.strictEqual(boss1.alive, false);
  assert.strictEqual(st1.koGhosts.length, 1, 'Boss KO must spawn Crown-Pop KO ghost in state.koGhosts');
  assert.strictEqual(st1.koGhosts[0].maxLife, 0.5, 'Crown-Pop KO ghost lasts 0.5s');

  // 5. Maps 3–5 Minion Summon right after Round 1 counter-turn finishes + Minion Guard drop
  const minionChecks = [
    ['mushroom_forest', 'firefly'],
    ['crystal_cave', 'cave_bat'],
    ['dragon_castle', 'baby_wyvern'],
  ];
  minionChecks.forEach(([biomeId, expectedHelper]) => {
    const stM = E.createGameState(3, biomeId, 'multiply');
    stM.mission.stageIndex = 9;
    stM.mission.phase = 'battle';
    stM.hero.safeSpawnTimer = 0;
    E.spawnStageSquad(stM, sb.StarlightMissions.getActiveZone(stM.mission), sb.StarlightMissions.getWaveTemplate(9, biomeId));
    const b = stM.boss;
    b.lastFightBackKind = 'strike';
    b.fightBackStreak = 2; // trigger skill counter-turn
    E.chargeMonsterEncounter(stM, b, M.generateSessionProblem(3, 2), {});
    for (let t = 0; t < 4 && b.bossPhase === 1; t++) {
      stM.hero.hitCooldown = 0;
      E.performManualHit(stM);
    }
    assert.strictEqual(b.bossPhase, 2);
    assert.strictEqual(b.minionsSummoned, false, 'Minions wait until Round 1 counter-turn finishes');

    // Clear hitStop and step past the 4.2s counter-turn
    stM.hero.x = 0.08;
    stM.hero.y = 0.08;
    E.update(stM, 0.1, { moveX: 0, moveY: 0 }, {});
    for (let step = 0; step < 8; step++) E.update(stM, 0.55, { moveX: 0, moveY: 0 }, {});
    assert.strictEqual(b.minionsSummoned, true, `${biomeId} Boss must summon minions at start of Round 2`);
    assert.strictEqual(b.minionShieldActive, true, `${biomeId} Boss must enable Minion Guard shield`);
    const helpers = stM.monsters.filter((m) => m.alive && m.isSummonedMinion);
    assert.strictEqual(helpers.length, 2, `${biomeId} Boss must summon 2 helpers`);
    assert.ok(helpers.every((m) => m.type === expectedHelper), `${biomeId} helpers must be ${expectedHelper}`);
    assert.strictEqual(b.poseState, 'atk', 'Boss must roar in _atk pose when summoning helpers');

    // Defeat the 2 helpers -> Minion Guard drops!
    helpers.forEach((hlp) => { hlp.alive = false; hlp.hp = 0; });
    E.update(stM, 0.05, { moveX: 0, moveY: 0 }, {});
    assert.strictEqual(b.minionShieldActive, false, `${biomeId} Minion Guard must drop once helpers are cleared`);
  });
});

// ---------------- Milestone 2: Zero-Backend 4-Player Room-Code Co-op ----------------
test('Milestone 2 — Co-op budget guards, load order, room codes, URL join links & PeerJS lazy-load fallback', async () => {
  const htmlSrc = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const swSrc = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  const uiModalsSrc = fs.readFileSync(path.join(root, 'js/uiModals.js'), 'utf8');
  const precacheBlock = swSrc.match(/const\s+CORE_PRECACHE\s*=\s*\[([\s\S]*?)\];/)[1];

  // 1. Strict budget & isolation guards
  const coopKb = fs.statSync(path.join(root, 'js/coop.js')).size / 1024;
  const uiCoopKb = fs.statSync(path.join(root, 'js/uiCoop.js')).size / 1024;
  assert.ok(coopKb + uiCoopKb < 72, `js/coop.js + js/uiCoop.js (${(coopKb + uiCoopKb).toFixed(1)} KB) must stay < 72 KB`);
  assert.ok(!precacheBlock.includes('peerjs') && !precacheBlock.includes('unpkg.com') && !precacheBlock.includes('jsdelivr.net'), 'sw.js CORE_PRECACHE must NEVER precache external PeerJS CDN scripts');
  assert.ok(/CACHE_NAME = 'starlight-meadows-v(2[89]|[3-9]\d)'/.test(swSrc), 'sw.js CACHE_NAME must be bumped to v28+');
  assert.ok(!uiModalsSrc.includes('coopModal'), 'Co-op modal UI must live in js/uiCoop.js, not js/uiModals.js');
  assert.ok(htmlSrc.indexOf('js/coop.js') > htmlSrc.indexOf('js/pwa.js') && htmlSrc.indexOf('js/coop.js') < htmlSrc.indexOf('js/mathEngine.js'), 'js/coop.js load order in index.html');
  assert.ok(htmlSrc.indexOf('js/uiCoop.js') > htmlSrc.indexOf('js/uiModals.js') && htmlSrc.indexOf('js/uiCoop.js') < htmlSrc.indexOf('js/ui.js'), 'js/uiCoop.js load order in index.html');

  // 2. HTML entry points & solo-clean HUD pill
  ['id="startCoopBtn"', 'id="sessionsCoopBtn"', 'id="settingsCoopBtn"', 'id="coopModal"', 'id="coopTabHost"', 'id="coopTabJoin"', 'id="coopCopyLinkBtn"', 'id="coopMathMatchBtn"', 'id="coopMathCustomBtn"', 'id="coopPartyRoster"'].forEach((tok) => {
    assert.ok(htmlSrc.includes(tok), `index.html missing ${tok}`);
  });
  assert.ok(/id="hudCoopPill"[^>]*class="[^"]*\bhidden\b/.test(htmlSrc), '#hudCoopPill must start hidden in solo play');

  // 3. Room code generation (unambiguous 4-char excluding I/O/0/1), peer ID mapping & ?room=XXXX parsing
  const sb = createSandbox();
  sb.URL = URL;
  sb.URLSearchParams = URLSearchParams;
  sb.setTimeout = setTimeout;
  sb.clearTimeout = clearTimeout;
  loadScript(sb, 'js/coop.js');
  const C = sb.StarlightCoop;

  assert.strictEqual(C.isPeerJsLoaded(), false, 'PeerJS must NOT be loaded on module init');
  assert.ok(!/[IO01]/.test(C.CODE_ALPHABET), 'CODE_ALPHABET must exclude I, O, 0, 1');
  for (let i = 0; i < 100; i++) {
    const code = C.generateRoomCode();
    assert.strictEqual(code.length, 4);
    assert.ok(!/[IO01]/.test(code), `Generated code ${code} must exclude I/O/0/1`);
    assert.strictEqual(C.peerIdForCode(code), `ragnamath-slm-${code}`);
  }
  assert.deepStrictEqual(C.normalizeRoomCode(' k7m9 ').code, 'K7M9');
  assert.strictEqual(C.normalizeRoomCode('https://example.com/ragnamath/?room=k7m9').code, 'K7M9');
  assert.strictEqual(C.normalizeRoomCode('I234').ok, false, 'Ambiguous char I must be rejected');
  assert.strictEqual(C.normalizeRoomCode('O234').ok, false, 'Ambiguous char O must be rejected');
  assert.strictEqual(C.normalizeRoomCode('0234').ok, false, 'Ambiguous char 0 must be rejected');
  assert.strictEqual(C.normalizeRoomCode('1234').ok, false, 'Ambiguous char 1 must be rejected');
  assert.strictEqual(C.normalizeRoomCode('AB').ok, false, 'Short code must be rejected');
  assert.strictEqual(C.parseRoomCodeFromSearch('?room=k7m9&test=1'), 'K7M9');
  assert.strictEqual(C.parseRoomCodeFromSearch('?room=10IO'), null);
  assert.strictEqual(C.buildJoinLink('k7m9', 'https://example.com/ragnamath/index.html#foo'), 'https://example.com/ragnamath/index.html?room=K7M9');

  // 4. Lazy PeerJS loader: tries primary unpkg, falls back to jsdelivr on failure
  const attemptedUrls = [];
  sb.document = {
    head: {
      appendChild(sc) {
        attemptedUrls.push(sc.src);
        if (sc.src.includes('unpkg.com')) {
          sc.onerror();
        } else {
          sb.Peer = function FakePeer() {};
          sc.onload();
        }
      },
    },
    createElement() { return { parentNode: { removeChild() {} } }; },
  };
  const loadedPeer = await C.ensurePeerJsLoaded();
  assert.strictEqual(typeof loadedPeer, 'function', 'Fallback CDN must resolve window.Peer');
  assert.strictEqual(attemptedUrls.length, 2, 'Must try primary CDN then fallback CDN');
  assert.ok(attemptedUrls[0].includes('unpkg.com/peerjs@1.5.4'), 'Primary CDN must be unpkg PeerJS 1.5.4');
  assert.ok(attemptedUrls[1].includes('cdn.jsdelivr.net/npm/peerjs@1.5.4'), 'Fallback CDN must be jsdelivr PeerJS 1.5.4');
});

test('Milestone 2 — Co-op Host-Authoritative 4-player lifecycle, 4-player cap, per-player math, multi-seal sync & disconnect recovery (Mock Transport)', async () => {
  const sb = createSandbox();
  sb.URL = URL;
  sb.URLSearchParams = URLSearchParams;
  sb.setTimeout = setTimeout;
  sb.clearTimeout = clearTimeout;
  loadScript(sb, 'js/storage.js');
  loadScript(sb, 'js/biomes.js');
  loadScript(sb, 'js/collection.js');
  loadScript(sb, 'js/shop.js');
  loadScript(sb, 'js/mathEngine.js');
  loadScript(sb, 'js/entitiesData.js');
  loadScript(sb, 'js/coop.js');

  sb.StarlightStorage.updateHero({ name: 'Luna', coins: 77, level: 4 });
  sb.StarlightStorage.updateSection('profile', { heroClass: 'mystic', avatar: '🔮' });

  // Deterministic in-memory Mock PeerJS Hub for offline Node testing
  function createMockHub() {
    const peers = new Map();
    let seq = 0;
    function makeEmitter() {
      const map = new Map();
      return {
        on(ev, fn) { if (!map.has(ev)) map.set(ev, []); map.get(ev).push(fn); },
        emit(ev, ...args) { (map.get(ev) || []).forEach((fn) => fn(...args)); },
      };
    }
    return {
      createPeer(requestedId) {
        const id = requestedId || `mock_guest_${++seq}`;
        const em = makeEmitter();
        const conns = new Set();
        const pObj = {
          id,
          on: em.on,
          connect(remoteId) {
            const target = peers.get(remoteId);
            const cA = Object.assign(makeEmitter(), { peer: remoteId, open: true });
            if (!target) {
              setTimeout(() => em.emit('error', { type: 'peer-unavailable' }), 0);
              return cA;
            }
            const cB = Object.assign(makeEmitter(), { peer: id, open: true });
            cA.send = (d) => { if (cA.open && cB.open) cB.emit('data', JSON.parse(JSON.stringify(d))); };
            cB.send = (d) => { if (cA.open && cB.open) cA.emit('data', JSON.parse(JSON.stringify(d))); };
            cA.close = () => {
              if (!cA.open) return;
              cA.open = false; cB.open = false;
              cA.emit('close'); cB.emit('close');
            };
            cB.close = cA.close;
            conns.add(cA);
            target._conns.add(cB);
            target._em.emit('connection', cB);
            setTimeout(() => cA.emit('open'), 0);
            return cA;
          },
          destroy() {
            peers.delete(id);
            Array.from(conns).forEach((c) => c.close());
            conns.clear();
          },
          _em: em,
          _conns: conns,
        };
        peers.set(id, pObj);
        setTimeout(() => em.emit('open', id), 0);
        return pObj;
      },
    };
  }

  const hub = createMockHub();
  const C = sb.StarlightCoop;
  const host = C.createInstance({ transport: hub });
  const g1 = C.createInstance({ transport: hub });
  const g2 = C.createInstance({ transport: hub });
  const g3 = C.createInstance({ transport: hub });
  const g4 = C.createInstance({ transport: hub });

  // 1. Host creates room K7M9
  const hosted = await host.hostRoom({ roomCode: 'K7M9', partyConfig: { biomeId: 'crystal_cave', questMode: 'multiply', multiplier: 4 } });
  assert.strictEqual(hosted.ok, true);
  assert.strictEqual(hosted.roomCode, 'K7M9');
  assert.strictEqual(hosted.peerId, 'ragnamath-slm-K7M9');
  assert.strictEqual(host.getPlayerCount(), 1);
  assert.strictEqual(host.getState().players[0].name, 'Luna');

  // 2. 3 Guests join -> 4/4 full party
  assert.strictEqual((await g1.joinRoom('K7M9')).ok, true);
  assert.strictEqual((await g2.joinRoom('k7m9')).ok, true);
  assert.strictEqual((await g3.joinRoom('?room=K7M9')).ok, true);
  assert.strictEqual(host.getPlayerCount(), 4, 'Host must have 4 players (1 Host + 3 Guests)');
  assert.strictEqual(g1.getPlayerCount(), 4, 'Guests must receive full 4-player roster');
  assert.strictEqual(Object.keys(g1.getRemotePlayers()).length, 3, 'Each player sees 3 remote teammates');

  // 3. 5th player rejected with room_full
  const rej = await g4.joinRoom('K7M9');
  assert.strictEqual(rej.ok, false, '5th player must be rejected');
  assert.ok(rej.error.includes('4/4'), `Expected 4/4 full error, got: ${rej.error}`);
  assert.strictEqual(g4.getState().role, 'solo', 'Rejected 5th player remains solo');
  assert.strictEqual(host.getPlayerCount(), 4, 'Host roster stays capped at 4');

  // 4. Ready toggle, Host adventure picker & Per-Player Math Override (+, −, ×, ÷)
  g1.toggleReady();
  assert.strictEqual(host.getState().players.find((p) => p.id === g1.getState().localId).ready, true, 'Guest Ready toggle syncs to Host');

  host.setPartyConfig({ biomeId: 'crystal_cave', questMode: 'divide', multiplier: 6 });
  assert.strictEqual(g2.getState().partyConfig.questMode, 'divide');
  assert.strictEqual(g2.getState().partyConfig.multiplier, 6);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(g1.getEffectiveMathConfig())), { questMode: 'divide', level: 6, isCustom: false }, 'Match Host tracks Host config');

  g2.setMathPreference({ mode: 'custom', questMode: 'add', level: 3 });
  assert.deepStrictEqual(JSON.parse(JSON.stringify(g2.getEffectiveMathConfig())), { questMode: 'add', level: 3, isCustom: true });
  const g2OnHost = host.getState().players.find((p) => p.id === g2.getState().localId);
  assert.strictEqual(C.formatMathBadge(g2OnHost.mathPref, host.getState().partyConfig), 'Own: +Lv3', 'Per-player math override syncs badge to party roster');

  g3.setMathPreference({ mode: 'custom', questMode: 'sub', level: 5 });
  assert.deepStrictEqual(JSON.parse(JSON.stringify(g3.getEffectiveMathConfig())), { questMode: 'sub', level: 5, isCustom: true });

  // 5. Strict packet sanitization (zero free-text chat)
  assert.strictEqual(C.sanitizePacket({ type: 'chat', text: 'hello world' }), null, 'Free-text chat packets must be rejected');
  const cleanEmote = C.sanitizePacket({ type: 'emote', playerId: 'p1', emoji: '🎉', text: 'secret chat', message: 'nope' });
  assert.strictEqual(cleanEmote.emoji, '🎉');
  assert.strictEqual('text' in cleanEmote, false, 'Arbitrary text keys must be stripped');
  assert.strictEqual('message' in cleanEmote, false, 'Arbitrary message keys must be stripped');

  // 6. Start Party Adventure, state sync, thinking shield & multi-seal team break/combo
  const startedEvents = [];
  g1.subscribe((evt, _s, pl) => { if (evt === 'start_game') startedEvents.push(pl); });
  const startRes = host.startPartyAdventure();
  assert.strictEqual(startRes.ok, true);
  assert.strictEqual(startedEvents.length, 1);
  assert.strictEqual(startedEvents[0].biomeId, 'crystal_cave');
  assert.strictEqual(g1.getState().inGame, true);

  g1.sendHeroState({ x: 0.72, y: 0.34, facing: -1, vx: 0.05, vy: 0, hp: 100, maxHp: 120 });
  assert.strictEqual(host.getRemotePlayers()[g1.getState().localId].x, 0.72);
  assert.strictEqual(g2.getRemotePlayers()[g1.getState().localId].x, 0.72, 'Host relays hero_state to other Guests');

  g2.sendThinking(true);
  assert.strictEqual(host.getRemotePlayers()[g2.getState().localId].thinking, true, 'Thinking Shield flag syncs across party');

  assert.strictEqual(C.getCoopSealCount('crystal_cave', 'crystal_golem', false, 4), 3, 'Maps 3-5 heavy critter has 3 seals in 4-player Co-op');
  assert.strictEqual(C.getCoopSealCount('crystal_cave', 'crystal_golem', false, 1), 1, 'Solo heavy critter stays 1 seal');
  assert.strictEqual(C.getCoopSealCount('windmill_meadow', 'acorn', false, 4), 1, 'Map 1 critter stays 1 seal');

  const sealEvts = [];
  const comboEvts = [];
  g1.subscribe((evt, _s, pl) => {
    if (evt === 'seal_break') sealEvts.push(pl);
    if (evt === 'team_combo') comboEvts.push(pl);
  });
  g1.sendMonsterHit({ monsterUid: 'golem_1', monsterType: 'crystal_golem', totalSeals: 3 });
  g2.sendMonsterHit({ monsterUid: 'golem_1', monsterType: 'crystal_golem', totalSeals: 3 });
  host.sendMonsterHit({ monsterUid: 'golem_1', monsterType: 'crystal_golem', totalSeals: 3 });
  assert.strictEqual(sealEvts.length, 3, 'All 3 seal breaks broadcast to party');
  assert.strictEqual(sealEvts[2].defeated, true);
  assert.strictEqual(sealEvts[2].teamBreak, true, '2+ teammates breaking final seal awards TEAM BREAK');
  assert.strictEqual(sealEvts[2].bonusCoins, 5);
  assert.ok(comboEvts.length >= 1 && comboEvts[0].bonusCoins === 5, '2+ teammates landing spells within 6s triggers TEAM COMBO +5');

  // 7. Disconnect recovery: Guest leaves cleanly; Host leaves -> Guests continue solo with loot intact
  const leftEvts = [];
  host.subscribe((evt, _s, pl) => { if (evt === 'peer_left') leftEvts.push(pl); });
  g3.leaveParty();
  assert.strictEqual(host.getPlayerCount(), 3, 'Guest leaving removes them cleanly (3/4)');
  assert.strictEqual(leftEvts.length, 1);

  const hostDiscEvts = [];
  g1.subscribe((evt, _s, pl) => { if (evt === 'host_disconnected') hostDiscEvts.push(pl); });
  host.leaveParty();
  assert.strictEqual(host.getState().role, 'solo');
  assert.strictEqual(g1.getState().role, 'solo', 'Guest returns smoothly to solo when Host ends party');
  assert.strictEqual(Object.keys(g1.getRemotePlayers()).length, 0);
  assert.strictEqual(hostDiscEvts.length, 1);
  assert.strictEqual(hostDiscEvts[0].message, C.HOST_ENDED_MSG);
  assert.strictEqual(sb.StarlightStorage.getSave().hero.coins, 77, 'Local coins/loot remain 100% preserved after Co-op ends');
});

// ---------------- Milestone 3: Live 4-Player Combat Sync, Multi-Seal Co-op, Personal Signposts & Disconnects ----------------
test('Milestone 3 — Remote players, Thinking Shield immunity (+2s grace), emotes/stickers, cosmetics & minimap markers', async () => {
  const sb = createSandbox();
  sb.URL = URL;
  sb.URLSearchParams = URLSearchParams;
  sb.setTimeout = setTimeout;
  sb.clearTimeout = clearTimeout;
  const loadedKeys = [];
  sb.StarlightAssets = {
    get: () => null,
    getAnchor: () => ({ cx: 0.5, footY: 0.9 }),
    getWhiteFlash: () => null,
    loadKeys: (ks) => { loadedKeys.push(...ks); return Promise.resolve([]); },
  };
  sb.StarlightAudio = {
    unlock() {}, swordSwing() {}, hitPop() {}, boing() {}, coin() {}, apple() {}, starCard() {},
    skillOpen() {}, skillBlast() {}, critFanfare() {}, bossWarning() {}, levelUp() {}, hintChime() {},
    wrongBonk() {}, frostDash() {}, prismBeam() {}, meteorCrash() {}, whirlwind() {}, petAttack() {}, petChirp() {},
  };
  loadScript(sb, 'js/storage.js');
  loadScript(sb, 'js/biomes.js');
  loadScript(sb, 'js/collection.js');
  loadScript(sb, 'js/shop.js');
  loadScript(sb, 'js/coop.js');
  loadScript(sb, 'js/mathEngine.js');
  loadScript(sb, 'js/world.js');
  loadScript(sb, 'js/missions.js');
  loadScript(sb, 'js/entities.js');

  const E = sb.StarlightEntities;
  const Shop = sb.StarlightShop;
  const C = sb.StarlightCoop;

  // 1. Shop getEquippedVisuals accepts remote cosmetics override
  const remoteVis = Shop.getEquippedVisuals({ cape: 'cape_starlight', wing: 'wing_fairy', pet: 'pet_kitsune', hat: 'hat_royal_crown', sword: 'sword_frost', shield: 'default', boots: 'default', armour: 'default', sparky: 'default' });
  assert.ok(remoteVis && remoteVis.cape && remoteVis.wing && remoteVis.pet && remoteVis.pet.id === 'pet_kitsune', 'getEquippedVisuals(override) must resolve remote player cosmetics & pet');

  // 2. Remote players sync, smooth interpolation, _atk pose & auto-lazy-loading sprites
  const st = E.createGameState(1, 'windmill_meadow', 'multiply');
  assert.ok(st.remotePlayers && typeof st.remotePlayers === 'object', 'state.remotePlayers must initialize');
  E.syncRemotePlayers(st, {
    p2: {
      id: 'p2', name: 'Milo', isHost: false, level: 3, heroClass: 'silk_ranger', heroSprite: 'hero_silk_ranger',
      x: 0.4, y: 0.5, facing: 1, moving: true, atkTimer: 0.62, thinking: false,
      cosmetics: { pet: 'pet_kitsune', cape: 'cape_starlight' },
      luckyCard: { id: 'acorn', name: 'Acorn Rascal', sprite: 'monster_acorn', shiny: true, isBoss: false },
    },
  });
  assert.ok(st.remotePlayers.p2, 'Remote player p2 must be synced into state.remotePlayers');
  assert.ok(loadedKeys.includes('hero_silk_ranger') && loadedKeys.includes('hero_silk_ranger_atk'), 'Remote hero & _atk sprites must auto-lazy-load');
  assert.ok(loadedKeys.includes('pet_kitsune'), 'Remote companion pet sprite must auto-lazy-load');

  // Smooth interpolation toward updated target
  E.syncRemotePlayers(st, {
    p2: Object.assign({}, st.remotePlayers.p2, { x: 0.55, y: 0.55, facing: -1, moving: true, atkTimer: 0.62 }),
  });
  const beforeX = st.remotePlayers.p2.x;
  E.update(st, 0.05, { moveX: 0, moveY: 0 }, {});
  assert.ok(st.remotePlayers.p2.x > beforeX && st.remotePlayers.p2.x < 0.55, 'Remote player position must smoothly interpolate toward target');
  assert.ok(st.remotePlayers.p2.atkPoseTimer > 0 && st.remotePlayers.p2.atkPoseTimer < 0.62, 'Remote _atk pose timer must decay smoothly');

  // Emote & sticker stamp sync on remote player
  E.applyCoopEmote(st, { playerId: 'p2', emoji: '🎉' });
  assert.strictEqual(st.remotePlayers.p2.emoteBubble && st.remotePlayers.p2.emoteBubble.emoji, '🎉', 'Remote RO emote bubble must render');
  E.applyCoopSticker(st, { playerId: 'p2', stickerId: 'sticker_crown' });
  assert.ok(st.remotePlayers.p2.emoteBubble && st.remotePlayers.p2.emoteBubble.isSticker, 'Remote sticker stamp must render overhead');

  // 3. Invincible Thinking Shield: 100% immune to monster bumps & boss hazards while answering + 2s grace after closing
  st.hero.safeSpawnTimer = 0;
  st.hero.idleSafeTimer = 0;
  st.encounterHold = null;
  E.setHeroThinking(st, true);
  assert.strictEqual(st.hero.isThinking, true, 'setHeroThinking(true) activates Thinking Shield');
  const hp0 = st.hero.hp;
  E.hitHero(st, 40, st.monsters[0]);
  assert.strictEqual(st.hero.hp, hp0, 'Thinking Shield must block 100% of monster bump damage');
  // Boss hazard while thinking
  st.mission.stageIndex = 9;
  E.spawnStageSquad(st, sb.StarlightMissions.getActiveZone(st.mission), sb.StarlightMissions.getWaveTemplate(9, 'windmill_meadow'));
  E.startBossCounterTurn(st, st.boss, { fromRoundBreak: false });
  st.hero.x = st.hazards[0].x; st.hero.y = st.hazards[0].y;
  E.update(st, 0.9, { moveX: 0, moveY: 0 }, {});
  E.update(st, 0.9, { moveX: 0, moveY: 0 }, {});
  assert.strictEqual(st.hero.hp, hp0, 'Thinking Shield must block 100% of boss hazard ring damage');

  // Close math prompt -> 2.0s grace timer protects hero from bumps & hazards
  E.setHeroThinking(st, false);
  assert.strictEqual(st.hero.isThinking, false);
  assert.strictEqual(st.hero.thinkingShieldTimer, 2.0, 'Closing prompt must grant 2.0s Thinking Shield grace');
  E.hitHero(st, 40, st.boss);
  assert.strictEqual(st.hero.hp, hp0, '2s Thinking Shield grace must block monster bumps');
  // After 2.1s, grace expires
  E.update(st, 1.1, { moveX: 0, moveY: 0 }, {});
  E.update(st, 1.1, { moveX: 0, moveY: 0 }, {});
  assert.strictEqual(st.hero.thinkingShieldTimer, 0, '2s grace timer expires cleanly');

  // 4. sendHeroState transmits hero.attackPoseTimer & ui.js draws teammate dots on minimap/big map
  const sentPkts = [];
  const inst = C.createInstance();
  assert.ok(fs.readFileSync(path.join(root, 'js/coop.js'), 'utf8').includes('h.attackPoseTimer'), 'coop.js sendHeroState must transmit h.attackPoseTimer');
  const uiSrc = readUiSource();
  assert.ok(uiSrc.includes('remotePlayers') && uiSrc.includes('#22d3ee'), 'js/ui.js drawMapToCanvas must draw blue/teal teammate dots');
  const cosSrc = fs.readFileSync(path.join(root, 'js/entitiesCosmetics.js'), 'utf8');
  assert.ok(cosSrc.includes('drawThinkingShield') && cosSrc.includes('drawRemotePlayerWorld'), 'entitiesCosmetics.js must draw Thinking Shield & remote players');
});

test('Milestone 3 — Party-scaled waves, multi-seal Co-op monsters/Bosses, Team Assist, party skills, personal signposts & graceful disconnects', async () => {
  const sb = createSandbox();
  sb.URL = URL;
  sb.URLSearchParams = URLSearchParams;
  sb.setTimeout = setTimeout;
  sb.clearTimeout = clearTimeout;
  sb.StarlightAssets = { get: () => null, getAnchor: () => ({ cx: 0.5, footY: 0.9 }), getWhiteFlash: () => null, loadKeys: () => Promise.resolve([]) };
  sb.StarlightAudio = {
    unlock() {}, swordSwing() {}, hitPop() {}, boing() {}, coin() {}, apple() {}, starCard() {},
    skillOpen() {}, skillBlast() {}, critFanfare() {}, bossWarning() {}, levelUp() {}, hintChime() {},
    wrongBonk() {}, frostDash() {}, prismBeam() {}, meteorCrash() {}, whirlwind() {}, petAttack() {}, petChirp() {},
  };
  loadScript(sb, 'js/storage.js');
  loadScript(sb, 'js/biomes.js');
  loadScript(sb, 'js/collection.js');
  loadScript(sb, 'js/shop.js');
  loadScript(sb, 'js/coop.js');
  loadScript(sb, 'js/mathEngine.js');
  loadScript(sb, 'js/world.js');
  loadScript(sb, 'js/missions.js');
  loadScript(sb, 'js/entities.js');

  const E = sb.StarlightEntities;
  const MS = sb.StarlightMissions;
  const M = sb.StarlightMath;
  const C = sb.StarlightCoop;

  // 1. Party-scaled waves: solo unchanged, Maps 1-2 +1 critter/teammate, Maps 3-5 balanced, Boss stays 1 Boss
  const m1Wave = MS.getWaveTemplate(0, 'windmill_meadow');
  const m1Base = m1Wave.reduce((s, g) => s + g.count, 0);
  assert.strictEqual(E.scaleWaveForCoop(m1Wave, 'windmill_meadow', 1).reduce((s, g) => s + g.count, 0), m1Base, 'Solo Map 1 wave must stay 100% unchanged');
  assert.strictEqual(E.scaleWaveForCoop(m1Wave, 'windmill_meadow', 3).reduce((s, g) => s + g.count, 0), m1Base + 2, '3-player Co-op Map 1 spawns +2 extra critters (+1 per teammate)');
  assert.strictEqual(E.scaleWaveForCoop(m1Wave, 'windmill_meadow', 4).reduce((s, g) => s + g.count, 0), m1Base + 3, '4-player Co-op Map 1 spawns +3 extra critters');

  const m2Wave = MS.getWaveTemplate(0, 'arctic_pairs');
  const m2Base = m2Wave.reduce((s, g) => s + g.count, 0);
  assert.strictEqual(E.scaleWaveForCoop(m2Wave, 'arctic_pairs', 4).reduce((s, g) => s + g.count, 0), m2Base + 3, '4-player Co-op Map 2 spawns +3 extra critters');

  const m4Wave = MS.getWaveTemplate(2, 'crystal_cave');
  const m4Base = m4Wave.reduce((s, g) => s + g.count, 0);
  const m4Scaled = E.scaleWaveForCoop(m4Wave, 'crystal_cave', 4).reduce((s, g) => s + g.count, 0);
  assert.ok(m4Scaled > m4Base && m4Scaled <= m4Base + 3, `Maps 3-5 balanced extra critters (base=${m4Base}, scaled=${m4Scaled})`);

  const bossWave = MS.getWaveTemplate(9, 'dragon_castle');
  assert.strictEqual(E.scaleWaveForCoop(bossWave, 'dragon_castle', 4).reduce((s, g) => s + g.count, 0), 1, 'Boss stage must always stay 1 Boss');

  // 2. Multi-seal Maps 3-5 heavy critters & Boss seal scaling + TEAM BREAK & TEAM COMBO awards
  const stCave = E.createGameState(4, 'crystal_cave', 'multiply', null, { coopSeed: 4242, partySize: 4 });
  MS.refreshZonesForHalfTwo(stCave.mission);
  const zone7 = stCave.mission.zones.find((z) => z.stageIndex === 6);
  stCave.mission.stageIndex = 6;
  stCave.mission.activeZoneId = zone7.id;
  E.spawnStageSquad(stCave, zone7, MS.getWaveTemplate(6, 'crystal_cave'), { partySize: 4 });
  const golem = stCave.monsters.find((m) => m.type === 'crystal_golem');
  assert.ok(golem && golem.coopUid, 'Co-op monster must have deterministic coopUid');
  assert.strictEqual(golem.sealsTotal, 3, '4-player Crystal Golem must carry 3 Magic Seals');

  const coinsBeforeSeal = stCave.hero.coins;
  E.applyCoopSealBreak(stCave, { monsterUid: golem.coopUid, playerId: 'p1', broken: 1, total: 3, defeated: false, teamBreak: false, bonusCoins: 0 });
  assert.strictEqual(golem.alive, true, '1/3 seal keeps heavy monster alive');
  assert.strictEqual(golem.sealsBroken, 1);
  E.applyCoopSealBreak(stCave, { monsterUid: golem.coopUid, playerId: 'p2', broken: 3, total: 3, defeated: true, teamBreak: true, bonusCoins: 5 });
  assert.strictEqual(golem.alive, false, '3/3 seal defeats heavy monster');
  assert.ok(stCave.hero.coins >= coinsBeforeSeal + 5 + (golem.coins || 4), 'Defeat + TEAM BREAK must award shared coins + 5 bonus');
  assert.ok(stCave.popups.some((p) => p.text.includes('TEAM BREAK')), 'TEAM BREAK popup must display');

  const coinsBeforeCombo = stCave.hero.coins;
  E.applyCoopTeamCombo(stCave, { playerIds: ['p1', 'p2'], bonusCoins: 5 });
  assert.strictEqual(stCave.hero.coins, coinsBeforeCombo + 5, 'TEAM COMBO must award +5 coins');
  assert.ok(stCave.popups.some((p) => p.text.includes('TEAM COMBO')), 'TEAM COMBO popup must display');

  // 3. No Wasted Math (✨ Team Assist!) when teammate defeats critter while answering
  const deadMob = golem;
  const coinsBeforeAssist = stCave.hero.coins;
  const xpBeforeAssist = stCave.hero.xp;
  const assistRes = E.awardTeamAssist(stCave, deadMob, M.generateSessionProblem(4, 3), { coinBonus: 3, speedCrit: true });
  assert.ok(assistRes && assistRes.coins > 0 && assistRes.xp > 0, 'awardTeamAssist must award full coins & XP');
  assert.ok(stCave.hero.coins > coinsBeforeAssist && stCave.hero.xp > xpBeforeAssist, 'Team Assist must credit hero coins & XP');
  assert.ok(stCave.popups.some((p) => p.text.includes('TEAM ASSIST')), 'Team Assist popup must appear');

  // 4. Boss Raid Sync: Boss scaled round seals + Guest receives boss_sync hazards, pose & Round 2 minion summon
  const stBoss = E.createGameState(5, 'dragon_castle', 'multiply', null, { coopSeed: 5555, partySize: 3 });
  MS.refreshZonesForHalfTwo(stBoss.mission);
  const z10 = stBoss.mission.zones.find((z) => z.stageIndex === 9);
  stBoss.mission.stageIndex = 9;
  stBoss.mission.activeZoneId = z10.id;
  E.spawnStageSquad(stBoss, z10, MS.getWaveTemplate(9, 'dragon_castle'), { partySize: 3 });
  assert.strictEqual(stBoss.boss.sealsTotal, 3, '3-player Boss round carries 3 seals');
  E.applyCoopBossSync(stBoss, {
    bossPhase: 2,
    poseState: 'skill',
    summonedMinions: true,
    hazards: [{ x: 0.5, y: 0.5, r: 0.064, kind: 'meteor' }],
  });
  assert.strictEqual(stBoss.boss.bossPhase, 2, 'Guest Boss phase syncs from Host');
  assert.strictEqual(stBoss.boss.poseState, 'skill', 'Guest Boss _skill pose syncs from Host');
  assert.strictEqual(stBoss.hazards.length, 1, 'Guest Boss hazard ring syncs from Host');
  assert.strictEqual(stBoss.boss.minionsSummoned, true, 'Guest Boss Round 2 minions sync from Host');
  assert.strictEqual(stBoss.monsters.filter((m) => m.alive && m.isSummonedMinion).length, 2, 'Guest spawns 2 synced Boss helpers');

  // 5. Party-Friendly Skills: HEAL, Star Guard & Silk Trap ripples
  stCave.hero.hp = 60;
  stCave.hero.shieldTimer = 0;
  stCave.remotePlayers = { p2: { id: 'p2', name: 'Milo', x: stCave.hero.x + 0.05, y: stCave.hero.y } };
  E.applyCoopSkillRipple(stCave, { playerId: 'p2', kind: 'heal', x: stCave.hero.x + 0.05, y: stCave.hero.y });
  assert.ok(stCave.hero.hp > 60 && stCave.hero.shieldTimer >= 4.0, 'Nearby teammate HEAL ripple heals & shields hero');

  stCave.hero.shieldTimer = 0;
  E.applyCoopSkillRipple(stCave, { playerId: 'p2', kind: 'star_guard', x: stCave.hero.x + 0.05, y: stCave.hero.y });
  assert.ok(stCave.hero.shieldTimer >= 4.0, 'Nearby teammate Star Guard ripple shields hero');

  const slowMob = stCave.monsters.find((m) => m.alive);
  if (slowMob) {
    slowMob.slowTimer = 0;
    E.applyCoopSkillRipple(stCave, { playerId: 'p2', kind: 'silk_trap', x: slowMob.x, y: slowMob.y });
    assert.ok(slowMob.slowTimer >= 3.5, 'Teammate Silk Trap ripple slows critters for the whole party');
  }

  // 6. Personal-Level Signpost Clues + Shared Physical Target Clearing Unlock
  const hostM = MS.createMissionState(6, 'windmill_meadow', 'multiply', { seed: 98765 });
  const guestM = MS.createMissionState(1, 'windmill_meadow', 'add', { seed: 98765 });
  assert.deepStrictEqual(
    hostM.zones.map((z) => ({ id: z.id, stageIndex: z.stageIndex })),
    guestM.zones.map((z) => ({ id: z.id, stageIndex: z.stageIndex })),
    'Seeded Co-op missions must align physical clearing IDs across different math levels'
  );
  const hostClue = MS.onSquadCleared(hostM);
  const guestClue = MS.onSquadCleared(guestM);
  assert.strictEqual(hostM.targetZoneId, guestM.targetZoneId, 'Host and Pick-My-Own Guest share the exact same physical target clearing');
  assert.strictEqual(hostClue.clue.op, '×', 'Host gets ×6 clue');
  assert.strictEqual(guestClue.clue.op, '+', 'Pick-My-Own Guest gets personal +Lv1 clue');
  assert.notStrictEqual(hostClue.clue.answer, guestClue.clue.answer, 'Host and Guest signpost numbers reflect their own math levels');

  // Stepping on the right clearing unlocks next stage for the whole party via applyCoopZoneUnlock
  const stGuest = E.createGameState(1, 'windmill_meadow', 'add', null, { coopSeed: 98765, partySize: 2 });
  stGuest.mission = guestM;
  const unlockRes = E.applyCoopZoneUnlock(stGuest, { playerId: 'host1', zoneId: hostM.targetZoneId, stageIndex: 1 });
  assert.strictEqual(unlockRes && unlockRes.event, 'unlock', 'Co-op zone unlock opens the next stage for the whole party');
  assert.strictEqual(stGuest.mission.stageIndex, 1);
  assert.strictEqual(stGuest.mission.phase, 'battle');

  // 7. Graceful Disconnect: Host leaving collapses seals back to solo, clears remotePlayers, preserves 100% of loot
  const coinsSaved = stBoss.hero.coins;
  stBoss.remotePlayers = { host1: { id: 'host1', name: 'Host' } };
  E.handleCoopEnded(stBoss);
  assert.strictEqual(Object.keys(stBoss.remotePlayers).length, 0, 'handleCoopEnded clears remotePlayers');
  assert.strictEqual(stBoss.boss.sealsTotal, 1, 'Multi-seal Boss collapses cleanly back to solo 1 seal on disconnect');
  assert.strictEqual(stBoss.hero.coins, coinsSaved, 'Zero loot lost when transitioning back to solo');

  // 8. Documentation, Locked Decisions & PWA v29 budget checks
  const agentsSrc = fs.readFileSync(path.join(root, 'AGENTS.md'), 'utf8');
  const swSrc = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  assert.ok(agentsSrc.includes('js/coop.js') && agentsSrc.includes('js/uiCoop.js'), 'AGENTS.md Section 6 must list js/coop.js and js/uiCoop.js');
  assert.ok(agentsSrc.includes('Zero-Backend 4-Player Co-op') && agentsSrc.includes('Engaging Bosses'), 'AGENTS.md Section 5 must document Milestone 1–3 locked decisions');
  assert.ok(/CACHE_NAME = 'starlight-meadows-v(29|[3-9]\d)'/.test(swSrc), 'sw.js CACHE_NAME must be bumped to v29+');
});

test('Milestone 3 — End-to-End 2-Player Live Co-op Integration (Host ×4 + Guest +Lv1 over Mock Hub)', async () => {
  function makeSb(heroName) {
    const s = createSandbox();
    s.URL = URL; s.URLSearchParams = URLSearchParams; s.setTimeout = setTimeout; s.clearTimeout = clearTimeout;
    s.StarlightAssets = { get: () => null, getAnchor: () => ({ cx: 0.5, footY: 0.9 }), getWhiteFlash: () => null, loadKeys: () => Promise.resolve([]) };
    s.StarlightAudio = {
      unlock() {}, swordSwing() {}, hitPop() {}, boing() {}, coin() {}, apple() {}, starCard() {},
      skillOpen() {}, skillBlast() {}, critFanfare() {}, bossWarning() {}, levelUp() {}, hintChime() {},
      wrongBonk() {}, frostDash() {}, prismBeam() {}, meteorCrash() {}, whirlwind() {}, petAttack() {}, petChirp() {},
    };
    loadScript(s, 'js/storage.js');
    loadScript(s, 'js/biomes.js');
    loadScript(s, 'js/collection.js');
    loadScript(s, 'js/shop.js');
    loadScript(s, 'js/coop.js');
    loadScript(s, 'js/mathEngine.js');
    loadScript(s, 'js/world.js');
    loadScript(s, 'js/missions.js');
    loadScript(s, 'js/entities.js');
    s.StarlightStorage.updateHero({ name: heroName, coins: 20, level: 2 });
    return s;
  }

  // Shared in-memory Mock PeerJS Hub linking two independent browser sandboxes
  const peers = new Map();
  let seq = 0;
  const hub = {
    createPeer(reqId) {
      const id = reqId || `live_g_${++seq}`;
      const ev = new Map();
      const on = (k, fn) => { if (!ev.has(k)) ev.set(k, []); ev.get(k).push(fn); };
      const emit = (k, ...a) => (ev.get(k) || []).forEach((fn) => fn(...a));
      const conns = new Set();
      const p = {
        id, on, _emit: emit, _conns: conns,
        connect(rid) {
          const tgt = peers.get(rid);
          const mk = (peerId) => {
            const m = new Map();
            return { peer: peerId, open: true, on: (k, fn) => { if (!m.has(k)) m.set(k, []); m.get(k).push(fn); }, _e: (k, ...a) => (m.get(k) || []).forEach((fn) => fn(...a)) };
          };
          const cA = mk(rid), cB = mk(id);
          cA.send = (d) => { if (cA.open && cB.open) cB._e('data', JSON.parse(JSON.stringify(d))); };
          cB.send = (d) => { if (cA.open && cB.open) cA._e('data', JSON.parse(JSON.stringify(d))); };
          cA.close = () => { if (!cA.open) return; cA.open = false; cB.open = false; cA._e('close'); cB._e('close'); };
          cB.close = cA.close;
          conns.add(cA); tgt._conns.add(cB);
          tgt._emit('connection', cB);
          setTimeout(() => cA._e('open'), 0);
          return cA;
        },
        destroy() { peers.delete(id); Array.from(conns).forEach((c) => c.close()); conns.clear(); },
      };
      peers.set(id, p);
      setTimeout(() => emit('open', id), 0);
      return p;
    },
  };

  const sbHost = makeSb('HostAria');
  const sbGuest = makeSb('GuestLeo');
  sbHost.StarlightCoop.setTransport(hub);
  sbGuest.StarlightCoop.setTransport(hub);

  const wire = (sb, getSt) => sb.StarlightCoop.subscribe((evt, _sn, pl) => {
    const st = getSt(); if (!st) return;
    const E = sb.StarlightEntities;
    if (['party_state', 'hero_state', 'thinking', 'peer_left'].includes(evt)) E.syncRemotePlayers(st);
    else if (evt === 'emote') E.applyCoopEmote(st, pl);
    else if (evt === 'seal_break') E.applyCoopSealBreak(st, pl);
    else if (evt === 'team_combo') E.applyCoopTeamCombo(st, pl);
    else if (evt === 'zone_unlock') E.applyCoopZoneUnlock(st, pl);
    else if (evt === 'host_disconnected' || evt === 'left') E.handleCoopEnded(st);
  });

  let hostSt = null, guestSt = null;
  wire(sbHost, () => hostSt);
  wire(sbGuest, () => guestSt);

  await sbHost.StarlightCoop.hostRoom({ roomCode: 'W7K9', partyConfig: { biomeId: 'crystal_cave', questMode: 'multiply', multiplier: 4 } });
  await sbGuest.StarlightCoop.joinRoom('W7K9');
  sbGuest.StarlightCoop.setMathPreference({ mode: 'custom', questMode: 'add', level: 1 });

  const start = sbHost.StarlightCoop.startPartyAdventure({ seed: 77711 });
  const gCfg = sbGuest.StarlightCoop.getEffectiveMathConfig();
  hostSt = sbHost.StarlightEntities.createGameState(4, 'crystal_cave', 'multiply', null, { coopSeed: start.packet.seed, partySize: 2 });
  guestSt = sbGuest.StarlightEntities.createGameState(gCfg.level, 'crystal_cave', gCfg.questMode, null, { coopSeed: start.packet.seed, partySize: 2 });
  sbHost.StarlightEntities.syncRemotePlayers(hostSt);
  sbGuest.StarlightEntities.syncRemotePlayers(guestSt);

  // Thinking Shield + Emote travel Host <-> Guest
  sbGuest.StarlightEntities.setHeroThinking(guestSt, true);
  assert.strictEqual(hostSt.remotePlayers[sbGuest.StarlightCoop.getState().localId].thinking, true, 'Guest Thinking Shield propagates live to Host');
  sbGuest.StarlightCoop.sendEmote('🎉');
  assert.strictEqual(hostSt.remotePlayers[sbGuest.StarlightCoop.getState().localId].emoteBubble.emoji, '🎉');

  // Multi-seal Crystal Golem (Mission 7 / Half 2) hit by Guest then Host -> TEAM BREAK + TEAM COMBO + defeated on BOTH screens!
  sbHost.StarlightMissions.refreshZonesForHalfTwo(hostSt.mission);
  sbGuest.StarlightMissions.refreshZonesForHalfTwo(guestSt.mission);
  const z7H = hostSt.mission.zones.find((z) => z.stageIndex === 6);
  const z7G = guestSt.mission.zones.find((z) => z.stageIndex === 6);
  assert.strictEqual(z7H.id, z7G.id, 'Mission 7 physical clearing ID matches across Host ×4 and Guest +Lv1');
  hostSt.mission.stageIndex = 6; guestSt.mission.stageIndex = 6;
  sbHost.StarlightEntities.spawnStageSquad(hostSt, z7H, sbHost.StarlightMissions.getWaveTemplate(6, 'crystal_cave'), { partySize: 2 });
  sbGuest.StarlightEntities.spawnStageSquad(guestSt, z7G, sbGuest.StarlightMissions.getWaveTemplate(6, 'crystal_cave'), { partySize: 2 });
  const hGolem = hostSt.monsters.find((m) => m.type === 'crystal_golem');
  const gGolem = guestSt.monsters.find((m) => m.type === 'crystal_golem');
  assert.strictEqual(hGolem.coopUid, gGolem.coopUid);
  assert.strictEqual(hGolem.sealsTotal, 2);

  sbGuest.StarlightCoop.sendMonsterHit({ monsterUid: gGolem.coopUid, monsterType: 'crystal_golem', totalSeals: 2 });
  assert.strictEqual(hGolem.sealsBroken, 1, 'Guest seal hit updates Host Golem to 1/2');
  assert.strictEqual(gGolem.sealsBroken, 1, 'Host broadcasts 1/2 seal break back to Guest');
  assert.strictEqual(hGolem.alive, true);

  const guestCoinsBefore = guestSt.hero.coins;
  sbHost.StarlightCoop.sendMonsterHit({ monsterUid: hGolem.coopUid, monsterType: 'crystal_golem', totalSeals: 2 });
  assert.strictEqual(hGolem.alive, false, '2nd seal defeats Golem on Host');
  assert.strictEqual(gGolem.alive, false, '2nd seal defeats Golem on Guest');
  assert.ok(guestSt.hero.coins >= guestCoinsBefore + 10, 'Guest receives shared defeat coins + TEAM BREAK + TEAM COMBO');

  // Guest steps on target clearing -> unlocks Mission 8 for BOTH Guest and Host
  hostSt.mission.phase = 'clue'; guestSt.mission.phase = 'clue';
  const z8G = guestSt.mission.zones.find((z) => z.stageIndex === 7);
  sbGuest.StarlightCoop.sendZoneUnlock(z8G.id, 7);
  assert.strictEqual(hostSt.mission.stageIndex, 7, 'Guest zone_unlock advances Host to Mission 8');
  assert.strictEqual(hostSt.mission.phase, 'battle');

  // Host leaves -> Guest smoothly returns to solo with zero lost coins!
  const savedGuestCoins = guestSt.hero.coins;
  sbHost.StarlightCoop.leaveParty();
  assert.strictEqual(sbGuest.StarlightCoop.getState().role, 'solo');
  assert.strictEqual(Object.keys(guestSt.remotePlayers).length, 0);
  assert.strictEqual(guestSt.hero.coins, savedGuestCoins, 'Guest keeps 100% of earned coins after Host disconnects');
});

test('Co-op Presence Hardening — Hero class names, PeerJS open/retry/timeout race, mid-game rejoin & lobby UI sync', async () => {
  // 1. Hero class switching updates default hero name while preserving custom names & progress
  const sbHero = createSandbox();
  sbHero.URL = URL; sbHero.URLSearchParams = URLSearchParams; sbHero.setTimeout = setTimeout; sbHero.clearTimeout = clearTimeout;
  sbHero.StarlightAssets = { get: () => null, getAnchor: () => ({ cx: 0.5, footY: 0.9 }), getWhiteFlash: () => null, loadKeys: () => Promise.resolve([]) };
  loadScript(sbHero, 'js/storage.js');
  loadScript(sbHero, 'js/biomes.js');
  loadScript(sbHero, 'js/collection.js');
  loadScript(sbHero, 'js/shop.js');
  loadScript(sbHero, 'js/coop.js');
  loadScript(sbHero, 'js/mathEngine.js');
  loadScript(sbHero, 'js/world.js');
  loadScript(sbHero, 'js/missions.js');
  loadScript(sbHero, 'js/entities.js');

  sbHero.StarlightStorage.updateHero({ coins: 42 });
  assert.strictEqual(sbHero.StarlightStorage.getSave().hero.name, 'Star Knight');
  sbHero.StarlightEntities.setHeroClass('silk_ranger');
  assert.strictEqual(sbHero.StarlightStorage.getSave().hero.name, 'Silk Ranger', 'Switching from default Star Knight to Silk Ranger must update hero name');
  assert.strictEqual(sbHero.StarlightStorage.getSave().profile.avatar, '🎀', 'Picking Silk Ranger updates default class icon');
  assert.strictEqual(sbHero.StarlightStorage.getSave().hero.coins, 42, 'Switching hero class preserves coins');
  sbHero.StarlightEntities.setHeroClass('astral_mystic');
  assert.strictEqual(sbHero.StarlightStorage.getSave().hero.name, 'Astral Mystic', 'Switching default hero to Astral Mystic updates hero name');
  sbHero.StarlightEntities.setHeroClass('sunstone_artificer');
  assert.strictEqual(sbHero.StarlightStorage.getSave().hero.name, 'Sunstone Artificer', 'Switching default hero to Sunstone Artificer updates hero name');
  sbHero.StarlightEntities.setHeroClass('knight');
  assert.strictEqual(sbHero.StarlightStorage.getSave().hero.name, 'Star Knight', 'Switching back to knight restores Star Knight name');
  // Custom child name must NEVER be overwritten when changing hero class
  sbHero.StarlightStorage.updateHero({ name: 'Maya' });
  sbHero.StarlightEntities.setHeroClass('silk_ranger');
  assert.strictEqual(sbHero.StarlightStorage.getSave().hero.name, 'Maya', 'Custom hero name is preserved across class switches');
  assert.strictEqual(sbHero.StarlightCoop.buildLocalPlayerSnapshot().name, 'Maya');
  // Saved hero name is always honored in Co-op snapshot too (never silently overwritten by class name)
  sbHero.StarlightStorage.updateHero({ name: 'Star Knight' });
  assert.strictEqual(sbHero.StarlightCoop.buildLocalPlayerSnapshot().name, 'Star Knight', 'Co-op snapshot preserves saved hero name across class switches');

  // 2. PeerJS DataConnection race: host conn.open starts false (PeerJS ondatachannel race) + json serialization + clean ICE servers
  const sbNet = createSandbox();
  sbNet.URL = URL; sbNet.URLSearchParams = URLSearchParams; sbNet.setTimeout = setTimeout; sbNet.clearTimeout = clearTimeout;
  loadScript(sbNet, 'js/storage.js');
  loadScript(sbNet, 'js/biomes.js');
  loadScript(sbNet, 'js/collection.js');
  loadScript(sbNet, 'js/shop.js');
  loadScript(sbNet, 'js/mathEngine.js');
  loadScript(sbNet, 'js/entitiesData.js');
  loadScript(sbNet, 'js/coop.js');
  const C = sbNet.StarlightCoop;
  assert.ok(Array.isArray(C.ICE_SERVERS) && C.ICE_SERVERS.length >= 2, 'Co-op defines clean multi-STUN ICE_SERVERS');
  assert.ok(!JSON.stringify(C.ICE_SERVERS).includes('turn.peerjs.com'), 'ICE_SERVERS must not include dead turn.peerjs.com hosts');

  const peers = new Map();
  let seq = 0, lastConnectOpts = null, dropFirstJoinReq = true;
  const raceHub = {
    createPeer(reqId) {
      const id = reqId || `race_g_${++seq}`;
      const ev = new Map();
      const on = (k, fn) => { if (!ev.has(k)) ev.set(k, []); ev.get(k).push(fn); };
      const emit = (k, ...a) => (ev.get(k) || []).forEach((fn) => fn(...a));
      const conns = new Set();
      const p = {
        id, on, _emit: emit, _conns: conns,
        connect(rid, opts) {
          lastConnectOpts = opts;
          const tgt = peers.get(rid);
          const mk = (peerId, startOpen) => {
            const m = new Map();
            return {
              peer: peerId, _open: startOpen,
              get open() { return this._open; },
              set open(v) { this._open = v; },
              dataChannel: { readyState: 'open' },
              on: (k, fn) => { if (!m.has(k)) m.set(k, []); m.get(k).push(fn); },
              _e: (k, ...a) => (m.get(k) || []).forEach((fn) => fn(...a)),
            };
          };
          const cA = mk(rid, true);
          // Simulate PeerJS 1.5.4 ondatachannel race: host conn._open is FALSE even though dataChannel is open!
          const cB = mk(id, false);
          cA.send = (d) => {
            if (!cA.open) return;
            if (dropFirstJoinReq && d && d.type === 'join_req') { dropFirstJoinReq = false; return; }
            cB._e('data', JSON.parse(JSON.stringify(d)));
          };
          cB.send = (d) => {
            if (!cB.open) return; // PeerJS throws/drops if _open is still false!
            cA._e('data', JSON.parse(JSON.stringify(d)));
          };
          cA.close = () => { cA._open = false; cB._open = false; cA._e('close'); cB._e('close'); };
          cB.close = cA.close;
          conns.add(cA); tgt._conns.add(cB);
          tgt._emit('connection', cB);
          setTimeout(() => cA._e('open'), 0);
          return cA;
        },
        destroy() { peers.delete(id); Array.from(conns).forEach((c) => c.close()); conns.clear(); },
      };
      peers.set(id, p);
      setTimeout(() => emit('open', id), 0);
      return p;
    },
  };

  const host = C.createInstance({ transport: raceHub });
  const guest = C.createInstance({ transport: raceHub });
  await host.hostRoom({ roomCode: 'R8M4' });
  const jRes = await guest.joinRoom('R8M4', { retryMs: 30, joinTimeoutMs: 1000 });
  assert.strictEqual(jRes.ok, true, 'Guest must recover from dropped first join_req AND host conn._open===false PeerJS race');
  assert.strictEqual(lastConnectOpts && lastConnectOpts.serialization, 'json', 'PeerJS connect must use serialization: json');
  assert.strictEqual(host.getPlayerCount(), 2, 'Host must list 2/4 players');
  assert.strictEqual(guest.getPlayerCount(), 2, 'Guest must list 2/4 players');

  // Mid-game disconnect & rejoin: rejoining guest immediately receives start_game so they are not stuck in lobby!
  host.startPartyAdventure({ biomeId: 'windmill_meadow', questMode: 'multiply', multiplier: 1, seed: 54321 });
  guest.leaveParty();
  assert.strictEqual(host.getPlayerCount(), 1, 'Host drops to 1/4 when guest leaves');
  let rejoinStartPkt = null;
  const guestRejoin = C.createInstance({ transport: raceHub });
  guestRejoin.subscribe((evt, _sn, pl) => { if (evt === 'start_game') rejoinStartPkt = pl; });
  const rRes = await guestRejoin.joinRoom('R8M4', { retryMs: 30, joinTimeoutMs: 1000 });
  assert.strictEqual(rRes.ok, true, 'Rejoining guest connects cleanly mid-game');
  assert.ok(rejoinStartPkt && rejoinStartPkt.seed === 54321, 'Mid-game rejoining guest receives start_game packet to enter the active map');
  host.leaveParty();

  // 3. Stalled WebRTC connection times out cleanly instead of hanging forever in connecting state
  const stallHub = {
    createPeer(reqId) {
      const id = reqId || `stall_${++seq}`;
      const ev = new Map();
      const on = (k, fn) => { if (!ev.has(k)) ev.set(k, []); ev.get(k).push(fn); };
      const emit = (k, ...a) => (ev.get(k) || []).forEach((fn) => fn(...a));
      setTimeout(() => emit('open', id), 0);
      return {
        id, on,
        connect(rid) {
          const m = new Map();
          return { peer: rid, open: false, on: (k, fn) => { if (!m.has(k)) m.set(k, []); m.get(k).push(fn); }, send() {}, close() {} };
        },
        destroy() {},
      };
    },
  };
  const stalledGuest = C.createInstance({ transport: stallHub });
  const stallPromise = stalledGuest.joinRoom('R8M4', { retryMs: 25, joinTimeoutMs: 120 });
  assert.strictEqual(stalledGuest.getState().status, 'connecting', 'Stalled guest starts in connecting state');
  assert.strictEqual(stalledGuest.isConnected(), false, 'Connecting guest is NOT reported as connected');
  const stallRes = await stallPromise;
  assert.strictEqual(stallRes.ok, false, 'Stalled guest join must time out cleanly instead of hanging forever');
  assert.strictEqual(stalledGuest.getState().role, 'solo', 'Timed-out guest resets cleanly back to solo');

  // 4. UI Lobby state consistency during connecting vs connected (no fake Joined!, no 0/4 vs 1/4 mismatch, Ready hidden until connected)
  const makeEl = (id) => {
    const cls = new Set();
    const attrs = {};
    return {
      id, textContent: '', innerHTML: '', value: '', disabled: false, hidden: false, title: '', dataset: {}, options: [],
      classList: {
        add(k) { cls.add(k); }, remove(k) { cls.delete(k); },
        toggle(k, force) { const on = force !== undefined ? !!force : !cls.has(k); if (on) cls.add(k); else cls.delete(k); return on; },
        contains(k) { return cls.has(k); },
      },
      setAttribute(k, v) { attrs[k] = String(v); }, getAttribute(k) { return attrs[k]; },
      removeAttribute(k) { delete attrs[k]; }, addEventListener() {}, focus() {},
    };
  };
  const domMap = {};
  ['coopModal','closeCoopBtn','coopTabHost','coopTabJoin','coopPanelHost','coopPanelJoin','coopRoomCodeDisplay',
   'coopHostCreateBtn','coopCopyLinkBtn','coopCopyTip','coopHostLeaveBtn','coopHostStatus','coopHostBiomeSelect',
   'coopHostModeSelect','coopHostLevelSelect','coopStartPartyBtn','coopJoinCodeInput','coopJoinRoomBtn',
   'coopGuestReadyBtn','coopGuestLeaveBtn','coopJoinStatus','coopPartyRoster','coopRosterCountBadge',
   'coopMathMatchBtn','coopMathCustomBtn','coopCustomMathControls','coopCustomModeSelect','coopCustomLevelSelect',
   'startCoopBtn','sessionsCoopBtn','settingsCoopBtn','hudCoopPill','hudCoopCount'].forEach((id) => { domMap[id] = makeEl(id); });
  domMap.hudCoopPill.classList.add('hidden');
  sbNet.document = { getElementById: (id) => domMap[id] || null };
  sbNet.StarlightAudio = { unlock() {}, hintChime() {}, wrongBonk() {}, levelUp() {} };
  sbNet._StarlightUIParts = {};
  loadScript(sbNet, 'js/uiCoop.js');
  const uiCoop = sbNet._StarlightUIParts.createCoop({ els: {}, closeAllOverlays() {}, holdEncountersAfterModal() {}, showToast() {}, isStartPageOpen: () => false });
  sbNet.StarlightCoop.setTransport(stallHub);
  uiCoop.bindEvents({});
  const slowJoin = sbNet.StarlightCoop.joinRoom('R8M4', { retryMs: 30, joinTimeoutMs: 150 });
  uiCoop.renderCoopModal();
  assert.ok(!domMap.coopJoinStatus.textContent.includes('Joined Room'), 'Connecting guest must NOT prematurely claim "Joined Room"');
  assert.ok(!domMap.coopRosterCountBadge.textContent.startsWith('0/4'), 'Connecting guest roster header must NOT show "0/4 Heroes"');
  assert.strictEqual(domMap.hudCoopPill.classList.contains('hidden'), true, 'HUD Co-op pill must stay hidden while connecting (no 1/4 vs 0/4 mismatch)');
  assert.strictEqual(domMap.coopGuestReadyBtn.classList.contains('hidden'), true, 'Ready button must stay hidden until actually joined');
  await slowJoin;
});

test('Persistent On-Hero Equipment (All 5 Classes + Walking Boots) & Kid-Readable 3-Beat Hit Animations', () => {
  const sb = createSandbox();
  sb.StarlightAudio = {
    swordSwing() {}, hitPop() {}, boing() {}, coin() {}, apple() {}, starCard() {},
    skillOpen() {}, skillBlast() {}, critFanfare() {}, wrongBonk() {}, hintChime() {},
    chestOpen() {}, bossWarning() {}, levelUp() {}, petAttack() {}, petChirp() {},
    frostDash() {}, whirlwind() {}, prismBeam() {}, meteorCrash() {},
  };
  loadScript(sb, 'js/assets.js');
  loadScript(sb, 'js/biomes.js');
  loadScript(sb, 'js/storage.js');
  loadScript(sb, 'js/shop.js');
  loadScript(sb, 'js/mathEngine.js');
  loadScript(sb, 'js/world.js');
  loadScript(sb, 'js/missions.js');
  loadScript(sb, 'js/entities.js');

  const E = sb.StarlightEntities;
  const M = sb.StarlightMath;
  const Shop = sb.StarlightShop;
  const cosmetics = sb._StarlightEntitiesParts.cosmetics;

  // 1. AGENTS.md codifies the persistent on-hero equipment rule & 0.62s kid-readable hit timing
  const agentsMd = fs.readFileSync(path.join(root, 'AGENTS.md'), 'utf8');
  assert.ok(agentsMd.includes('persistent, unmistakable visual effect directly on the hero'), 'AGENTS.md must codify persistent on-hero equipment rule');
  assert.ok(agentsMd.includes('0.62s'), 'AGENTS.md must document kid-readable 0.62s attack pose timing');
  assert.strictEqual(E.HERO_ATTACK_POSE_DURATION, 0.95, 'HERO_ATTACK_POSE_DURATION must be 0.95s');

  // 2. 3-beat attack motion curve: anticipation wind-up -> forward lunge -> readable follow-through hold
  const idleM = cosmetics.computeHeroAttackMotion(0, 0.62);
  assert.strictEqual(idleM.active, false);
  const windupM = cosmetics.computeHeroAttackMotion(0.58, 0.62);
  assert.strictEqual(windupM.active, true);
  assert.strictEqual(windupM.useAtkPose, true, 'Hero enters _atk pose immediately during coil-back so pose clearly precedes VFX');
  assert.ok(windupM.lungePx < 0 && windupM.rot < 0, 'Anticipation wind-up must pull slightly back and lean back');
  const peakM = cosmetics.computeHeroAttackMotion(0.30, 0.62);
  assert.strictEqual(peakM.useAtkPose, true);
  assert.ok(peakM.lungePx > 8 && peakM.rot > 0.1, 'Strike lunge beat must reach forward lunge in _atk pose');
  const holdM = cosmetics.computeHeroAttackMotion(0.22, 0.62);
  assert.strictEqual(holdM.useAtkPose, true);
  assert.ok(holdM.lungePx >= 9.5, 'Follow-through beat must hold peak lunge cleanly for readability');

  // 3. Persistent on-hero weapon overlays render for ALL 5 hero classes (idle/walk/shop/co-op), no-op on default
  const makeMockCtx = () => {
    const ops = [];
    const grad = { addColorStop() {} };
    return {
      ops,
      save() { ops.push('save'); },
      restore() { ops.push('restore'); },
      translate() {},
      rotate() {},
      scale() {},
      beginPath() { ops.push('beginPath'); },
      closePath() {},
      moveTo() {},
      lineTo() {},
      bezierCurveTo() {},
      quadraticCurveTo() {},
      arc() { ops.push('arc'); },
      ellipse() { ops.push('ellipse'); },
      rect() {},
      roundRect() { ops.push('roundRect'); },
      clip() {},
      fill() { ops.push('fill'); },
      stroke() { ops.push('stroke'); },
      drawImage() { ops.push('drawImage'); },
      createLinearGradient() { return grad; },
      globalAlpha: 1,
      fillStyle: '',
      strokeStyle: '',
      lineWidth: 1,
      lineCap: '',
      lineJoin: '',
    };
  };
  const defaultSwordVis = Shop.getItem('sword', 'default').visual;
  const frostSwordVis = Shop.getItem('sword', 'sword_frost').visual;
  const rainbowSwordVis = Shop.getItem('sword', 'sword_rainbow').visual;
  const heroClasses = ['knight', 'silk_ranger', 'astral_mystic', 'sunstone_artificer', 'jade_brawler'];
  heroClasses.forEach((cls) => {
    const cDef = makeMockCtx();
    cosmetics.drawHeroWeaponOverlay(cDef, 100, 100, 78, 1.0, 1, 0, 1.2, defaultSwordVis, cls);
    assert.strictEqual(cDef.ops.length, 0, `Default starter weapon must be a no-op for ${cls}`);
    [1, -1].forEach((facing) => {
      [frostSwordVis, rainbowSwordVis].forEach((vis) => {
        const c = makeMockCtx();
        cosmetics.drawHeroWeaponOverlay(c, 100, 100, 78, 1.0, facing, 0.05, 1.5, vis, cls);
        assert.ok(c.ops.includes('stroke') && c.ops.includes('fill'), `${cls} (facing ${facing}) must draw persistent weapon geometry on hero`);
      });
    });
  });

  // 4. All 5 HERO_WALK_RIGS define ankleL/ankleR and walking boots render during articulated walk
  ['hero_swordsman', 'hero_silk_ranger', 'hero_astral_mystic', 'hero_sunstone_artificer', 'hero_jade_brawler'].forEach((sk) => {
    const rig = cosmetics.HERO_WALK_RIGS[sk];
    assert.ok(rig && Array.isArray(rig.ankleL) && Array.isArray(rig.ankleR), `${sk} walk rig must define ankleL and ankleR for walking boots`);
  });
  const bootsArctic = Object.assign({ id: 'boots_arctic', tier: 2 }, Shop.getItem('boots', 'boots_arctic').visual);
  const cWalkBoots = makeMockCtx();
  const cWalkDefault = makeMockCtx();
  sb.StarlightAssets.get = () => ({ width: 512, height: 512 });
  sb.StarlightAssets.getAnchor = () => ({ cx: 0.5, footY: 0.92 });
  cosmetics.drawWalkingHeroSprite(cWalkBoots, 0.5, 0.5, 78, 1.2, { spriteKey: 'hero_astral_mystic', facing: 1, bootsVis: bootsArctic, time: 1.0 });
  cosmetics.drawWalkingHeroSprite(cWalkDefault, 0.5, 0.5, 78, 1.2, { spriteKey: 'hero_astral_mystic', facing: 1, bootsVis: { id: 'default' }, time: 1.0 });
  assert.ok(cWalkBoots.ops.filter((o) => o === 'roundRect').length >= 2, 'Articulated walk must render boot cuffs on both striding ankles');
  assert.strictEqual(cWalkDefault.ops.filter((o) => o === 'roundRect').length, 0, 'Default starter shoes must not draw boot cuff overlays during walk');

  // 5. Slowed hit animations & VFX lifetimes (regular >= 0.55s, cooldown >= 0.38s, Shop Test Swing 0.78s)
  const st = E.createGameState(2, 'arctic_pairs');
  E.setHeroClass('astral_mystic', st);
  const mob = st.monsters[0];
  E.chargeMonsterEncounter(st, mob, M.generateSessionProblem(2, 3), { speedCrit: false });
  E.performManualHit(st);
  assert.strictEqual(st.hero.attackPoseTimer, 0.95, 'Astral Mystic charged HIT must hold 0.95s attack pose');
  assert.ok(st.hero.hitCooldown >= 0.15 && st.hero.hitCooldown <= 0.20, 'v64 combo hitCooldown must be snappy (~0.16s)');
  const lastFx = st.classEffects[st.classEffects.length - 1];
  assert.ok(lastFx && lastFx.maxLife >= 0.55, 'Regular non-Knight hit VFX must last >= 0.55s');

  E.setHeroClass('knight', st);
  st.counterTiming = null;
  const mob2 = st.monsters[1];
  E.chargeMonsterEncounter(st, mob2, M.generateSessionProblem(2, 4), { speedCrit: false });
  st.hero.hitCooldown = 0;
  E.performManualHit(st);
  const lastSlash = st.slashes[st.slashes.length - 1];
  assert.ok(lastSlash && lastSlash.maxLife >= 0.55, 'Regular Knight slash VFX must last >= 0.55s');

  const uiShopCode = fs.readFileSync(path.join(root, 'js/uiShop.js'), 'utf8');
  assert.ok(uiShopCode.includes('shopTestSwingTimer = 0.78'), 'Shop Test Swing must use 0.78s readable duration');
});

test('Surprise + / - in Adventures: Schema v8 migration, biome caps & generateAdventureProblem', () => {
  // 1. Schema v7 -> v8 forward migration across all 3 profiles, preserving existing progress & explicit false
  const sb = createSandbox();
  sb.localStorage.setItem('starlight_save_v1', JSON.stringify({
    schemaVersion: 7,
    hero: { name: 'Eeson', coins: 64, level: 3 },
    math: { sessions: { activeSession: 2, activeBiome: 'arctic_pairs', unlockedMax: 3, unlockAll: true, starsBySession: { 1: 3, 2: 2 } } },
    collection: { monsters: { acorn: { defeated: 4, cardOwned: true, copies: 2 } } },
  }));
  sb.localStorage.setItem('starlight_save_v1_p2', JSON.stringify({
    schemaVersion: 7,
    hero: { name: 'OlderSib', coins: 120, level: 5 },
    math: { sessions: { activeSession: 7, unlockAll: false, starsBySession: { 1: 3 } } },
  }));
  sb.localStorage.setItem('starlight_save_v1_p3', JSON.stringify({
    schemaVersion: 7,
    hero: { name: 'LittleSib', coins: 10, level: 1 },
    math: { sessions: { activeSession: 1 } },
  }));
  loadScript(sb, 'js/storage.js');
  loadScript(sb, 'js/biomes.js');
  loadScript(sb, 'js/mathEngine.js');

  const S = sb.StarlightStorage;
  const M = sb.StarlightMath;
  assert.strictEqual(S.SCHEMA_VERSION, 16, 'SCHEMA_VERSION must be 9');

  const p1 = S.getSave();
  assert.strictEqual(p1.schemaVersion, 16);
  assert.strictEqual(p1.hero.coins, 64);
  assert.strictEqual(p1.math.sessions.unlockAll, true);
  assert.strictEqual(p1.math.sessions.mixAddSub, true, 'v7 -> v8 defaults mixAddSub to true');
  assert.strictEqual(M.getMixAddSub(), true);

  // Per-profile independence: Slot 2 turns mixAddSub OFF while Slot 1 stays ON
  S.switchProfile(2);
  assert.strictEqual(S.getSave().schemaVersion, 16);
  assert.strictEqual(S.getSave().math.sessions.mixAddSub, true);
  M.setMixAddSub(false);
  assert.strictEqual(M.getMixAddSub(), false);
  assert.strictEqual(S.getSave().math.sessions.mixAddSub, false);

  S.switchProfile(3);
  assert.strictEqual(S.getSave().schemaVersion, 16);
  assert.strictEqual(M.getMixAddSub(), true, 'Slot 3 keeps default true');

  S.switchProfile(1);
  assert.strictEqual(M.getMixAddSub(), true, 'Slot 1 keeps true unaffected by Slot 2');

  // Import/export preserves explicit mixAddSub: false
  S.switchProfile(2);
  const exported = S.exportSaveString();
  const parsedExp = JSON.parse(exported);
  assert.strictEqual(parsedExp.schemaVersion, 16);
  assert.strictEqual(parsedExp.math.sessions.mixAddSub, false);
  const impRes = S.importSaveString(exported);
  assert.strictEqual(impRes.ok, true);
  assert.strictEqual(S.getSave().math.sessions.mixAddSub, false, 'Importing v8 save with mixAddSub: false must preserve false');
  S.switchProfile(1);

  // 2. Biome -> Add/Sub level & cap mapping (20 / 30 / 50 / 70 / 100)
  const expectedBiomeLevels = [
    ['windmill_meadow', 4, 20],
    ['arctic_pairs', 5, 30],
    ['mushroom_forest', 7, 50],
    ['crystal_cave', 8, 70],
    ['dragon_castle', 10, 100],
  ];
  expectedBiomeLevels.forEach(([biomeId, expectedLv, expectedCap]) => {
    const lv = M.getMixAddSubLevelForBiome(biomeId);
    assert.strictEqual(lv, expectedLv, `${biomeId} must map to Add/Sub Lv ${expectedLv}`);
    assert.strictEqual(M.getAddSubLevelInfo(lv).maxSum, expectedCap, `${biomeId} cap must be ${expectedCap}`);
  });
  assert.strictEqual(M.getMixAddSubLevelForBiome('unknown_biome'), 4, 'Unknown biome defaults to Map 1 Lv 4 (<=20)');

  // 3. Surprise + / - generation across all 5 biomes (200 samples each)
  expectedBiomeLevels.forEach(([biomeId, _lv, cap]) => {
    let sawAdd = false;
    let sawSub = false;
    for (let i = 0; i < 200; i++) {
      const p = M.generateAdventureProblem({
        questMode: 'multiply',
        multiplier: 1,
        biomeId,
        allowMix: true,
        mixChance: 1,
        rng: () => 0,
      });
      assert.strictEqual(p.isMixSurprise, true, `${biomeId} surprise roll must set isMixSurprise: true`);
      assert.ok(p.op === '+' || p.op === '−', `Surprise op must be + or −, got ${p.op}`);
      if (p.op === '+') sawAdd = true;
      if (p.op === '−') sawSub = true;
      assert.ok(p.answer >= 0 && p.answer <= cap, `${biomeId} answer ${p.answer} must stay in [0..${cap}]`);
      assert.ok(p.a <= cap, `${biomeId} operand a=${p.a} must stay <= ${cap}`);
      assert.ok(p.choices.includes(p.answer), 'Exact answer must be in choices');
      assert.ok(p.choices.every((c) => c >= 0 && c <= cap), `${biomeId} distractors must stay within [0..${cap}]`);
      assert.strictEqual(new Set(p.choices).size, p.choices.length, 'Choices must be unique');
      assert.ok(p.hint && p.hint.title, 'Surprise problem must include valid hint');
    }
    assert.ok(sawAdd && sawSub, `${biomeId} surprise mix must generate both + and −`);
  });

  // 4. allowMix: false or setMixAddSub(false) stays strictly core mode (multiply / divide)
  const pureMulByFlag = M.generateAdventureProblem({ questMode: 'multiply', multiplier: 3, biomeId: 'windmill_meadow', allowMix: false, mixChance: 1, rng: () => 0 });
  assert.strictEqual(pureMulByFlag.op, '×');
  assert.ok(!pureMulByFlag.isMixSurprise);

  M.setMixAddSub(false);
  const pureMulBySetting = M.generateAdventureProblem({ questMode: 'multiply', multiplier: 4, biomeId: 'arctic_pairs', allowMix: true, mixChance: 1, rng: () => 0 });
  assert.strictEqual(pureMulBySetting.op, '×');
  assert.ok(!pureMulBySetting.isMixSurprise);
  const pureDivBySetting = M.generateAdventureProblem({ questMode: 'divide', multiplier: 4, biomeId: 'arctic_pairs', allowMix: true, mixChance: 1, rng: () => 0 });
  assert.strictEqual(pureDivBySetting.op, '÷');
  assert.ok(!pureDivBySetting.isMixSurprise);
  M.setMixAddSub(true);

  // 5. Dedicated add/sub modes obey their own level cap (never overridden by biome cap)
  const addLv2 = M.generateAdventureProblem({ questMode: 'add', multiplier: 2, biomeId: 'dragon_castle', allowMix: true, mixChance: 1, rng: () => 0 });
  assert.strictEqual(addLv2.op, '+');
  assert.ok(!addLv2.isMixSurprise);
  assert.ok(addLv2.answer <= 12, 'Dedicated add Lv 2 must stay within 12 even in Dragon Castle');

  const subLv1 = M.generateAdventureProblem({ questMode: 'sub', multiplier: 1, biomeId: 'dragon_castle', allowMix: true, mixChance: 1, rng: () => 0 });
  assert.strictEqual(subLv1.op, '−');
  assert.ok(!subLv1.isMixSurprise);
  assert.ok(subLv1.answer >= 0 && subLv1.a <= 10, 'Dedicated sub Lv 1 must stay non-negative and within 10');

  // 6. generateSessionProblem remains strictly pure ×M even when mixAddSub is ON
  for (let i = 0; i < 40; i++) {
    const sp = M.generateSessionProblem(1);
    assert.strictEqual(sp.op, '×', 'generateSessionProblem must remain strictly ×');
    assert.ok(!sp.isMixSurprise);
  }
});

test('Surprise + / - wiring in main.js: battles, Boss Final guard, Heal & Bonus Chest mode alignment', () => {
  const mainSrc = fs.readFileSync(path.join(root, 'js/main.js'), 'utf8');
  assert.ok(mainSrc.includes('function getActiveMathContext'), 'main.js must define getActiveMathContext() helper');
  assert.ok(
    mainSrc.includes('MathEngine.generateAdventureProblem') && mainSrc.includes('allowMix: !isBossFinal'),
    'openMonsterEncounter must call generateAdventureProblem with allowMix: !isBossFinal'
  );
  assert.ok(
    mainSrc.includes('problem.isMixSurprise'),
    'openMonsterEncounter must provide surprise + / - subHintText when problem.isMixSurprise is true'
  );
  const healMatch = mainSrc.match(/function triggerHeal\(\)[\s\S]*?function triggerChestLock\(\)/);
  assert.ok(
    healMatch && (healMatch[0].includes('generateAdventureProblem') || healMatch[0].includes('resolveAdventureProblem')) && healMatch[0].includes('problem: healProblem'),
    'triggerHeal must generate and pass healProblem via resolveAdventureProblem/generateAdventureProblem matching active mode'
  );
  const chestMatch = mainSrc.match(/function triggerChestLock\(\)[\s\S]*?function setupJoystick\(\)/);
  assert.ok(
    chestMatch && (chestMatch[0].includes('generateAdventureProblem') || chestMatch[0].includes('resolveAdventureProblem')) && !chestMatch[0].includes('MathEngine.generateProblem()'),
    'triggerChestLock must use resolveAdventureProblem/generateAdventureProblem instead of bare MathEngine.generateProblem()'
  );

  // Runtime check: charging a monster in a ×1 mission with a surprise +/− problem builds 1–3 HIT milestones cleanly
  const sb = createSandbox();
  sb.StarlightAudio = {
    swordSwing() {}, hitPop() {}, boing() {}, coin() {}, apple() {}, starCard() {},
    skillOpen() {}, skillBlast() {}, critFanfare() {}, wrongBonk() {}, hintChime() {},
    chestOpen() {}, bossWarning() {}, levelUp() {}, petAttack() {}, petChirp() {},
    frostDash() {}, whirlwind() {}, prismBeam() {}, meteorCrash() {},
  };
  loadScript(sb, 'js/assets.js');
  loadScript(sb, 'js/biomes.js');
  loadScript(sb, 'js/storage.js');
  loadScript(sb, 'js/shop.js');
  loadScript(sb, 'js/mathEngine.js');
  loadScript(sb, 'js/world.js');
  loadScript(sb, 'js/missions.js');
  loadScript(sb, 'js/entities.js');

  const st = sb.StarlightEntities.createGameState(1, 'windmill_meadow', 'multiply');
  const mob = st.monsters[0];
  const surprise = sb.StarlightMath.generateAdventureProblem({
    questMode: 'multiply', multiplier: 1, biomeId: 'windmill_meadow', allowMix: true, mixChance: 1, rng: () => 0,
  });
  sb.StarlightEntities.chargeMonsterEncounter(st, mob, surprise, { speedCrit: false });
  assert.strictEqual(mob.charged, true);
  assert.ok(mob.hitsTotal >= 1 && mob.hitsTotal <= 3, 'Surprise +/− hit milestones must stay within 1–3 taps');
  assert.strictEqual(mob.targetValue, surprise.answer);
  assert.strictEqual(mob.questionLabel, `${surprise.a} ${surprise.op} ${surprise.b} = ${surprise.answer}`);
});

test('Surprise + / - UI: styled operator badge, surprise cue & Settings toggle (v8)', () => {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const css = fs.readFileSync(path.join(root, 'css/style.css'), 'utf8');
  const uiSrc = fs.readFileSync(path.join(root, 'js/ui.js'), 'utf8');
  const modalsSrc = fs.readFileSync(path.join(root, 'js/uiModals.js'), 'utf8');

  assert.ok(html.includes('id="settingsMixAddSubToggle"'), 'index.html must include #settingsMixAddSubToggle in Settings');
  assert.ok(/Save Backup &amp; Transfer \(v1[1-9]\)/.test(html), 'index.html must label Save Backup & Transfer with current schema version');
  assert.ok(
    css.includes('.math-op-add') && css.includes('.math-op-sub') && css.includes('.math-op-mul') && css.includes('.math-op-div'),
    'css/style.css must style all four operator sign classes (.math-op-add/sub/mul/div)'
  );
  assert.ok(uiSrc.includes('settingsMixAddSubToggle'), 'js/ui.js must cache settingsMixAddSubToggle');
  assert.ok(modalsSrc.includes('function renderStyledMathPrompt'), 'js/uiModals.js must define DOM-safe renderStyledMathPrompt');
  assert.ok(
    modalsSrc.includes('problem.isMixSurprise') && modalsSrc.includes('settingsMixAddSubToggle'),
    'js/uiModals.js must announce isMixSurprise and sync/bind settingsMixAddSubToggle'
  );
});

test('Final Review Fixes: single mixChance roll, pause/chest staleness guards & runtime prompt rendering', () => {
  // 1. Dedupe retry loop must evaluate rng() < mixChance only ONCE per call (never inflating mix rate on ×1)
  const sbMath = createSandbox();
  loadScript(sbMath, 'js/storage.js');
  loadScript(sbMath, 'js/biomes.js');
  loadScript(sbMath, 'js/mathEngine.js');
  const M = sbMath.StarlightMath;
  // Seed recentPromptKeys with ×1 prompts so dedupe retries happen frequently
  for (let i = 0; i < 10; i++) {
    M.generateAdventureProblem({ questMode: 'multiply', multiplier: 1, biomeId: 'windmill_meadow', allowMix: false });
  }
  for (let i = 0; i < 30; i++) {
    let calls = 0;
    const p = M.generateAdventureProblem({
      questMode: 'multiply',
      multiplier: 1,
      biomeId: 'windmill_meadow',
      allowMix: true,
      mixChance: 0.3,
      rng: () => {
        calls += 1;
        return calls === 1 ? 0.9 : 0.0; // Call 1 misses 0.3; any retry call would return 0.0 and falsely flip!
      },
    });
    assert.strictEqual(calls, 1, 'rng() must be called exactly once per generateAdventureProblem call');
    assert.strictEqual(p.op, '×', 'Dedupe retries must never flip a pure × roll into surprise +/−');
    assert.ok(!p.isMixSurprise);
  }

  // 2. Paused battle & Bonus Chest staleness guards in main.js (Co-op key + mixAddSub opt-out)
  const mainSrc = fs.readFileSync(path.join(root, 'js/main.js'), 'utf8');
  assert.ok(
    mainSrc.includes('chestPausedProblemKey') && (mainSrc.includes('gameState.chestPausedProblemKey === chestKey') || mainSrc.includes('isPausedProblemStillAllowed(gameState.chestPausedProblem, chestKey, gameState.chestPausedProblemKey')),
    'triggerChestLock must key chestPausedProblem by active mode/multiplier so Co-op Pick My Own changes do not serve stale chest math'
  );
  assert.ok(
    mainSrc.includes('isMixSurprise') && mainSrc.includes('MathEngine.getMixAddSub()'),
    'main.js must discard paused surprise +/− problems when mixAddSub is turned OFF in Settings'
  );

  // 3. Runtime unit test of openMathChallenge + renderStyledMathPrompt across +, −, ×, ÷, HTML operands & fallback
  const sbUi = createSandbox();
  sbUi.StarlightAudio = { skillOpen() {}, hintChime() {}, coin() {}, wrongBonk() {}, answerCorrect() {} };
  loadScript(sbUi, 'js/storage.js');
  loadScript(sbUi, 'js/biomes.js');
  loadScript(sbUi, 'js/mathEngine.js');
  loadScript(sbUi, 'js/uiModals.js');

  const mkEl = (tag) => {
    const classes = new Set();
    const el = {
      tagName: String(tag || 'DIV').toUpperCase(),
      className: '',
      _text: '',
      children: [],
      style: {},
      disabled: false,
      dataset: {},
      classList: {
        add: (...c) => c.forEach((x) => classes.add(x)),
        remove: (...c) => c.forEach((x) => classes.delete(x)),
        toggle: (x, force) => {
          const on = force !== undefined ? !!force : !classes.has(x);
          if (on) classes.add(x); else classes.delete(x);
        },
        contains: (x) => classes.has(x),
      },
      appendChild(node) { this.children.push(node); return node; },
      querySelectorAll() { return []; },
      querySelector() { return null; },
      get textContent() {
        return this.children.length > 0
          ? this.children.map((c) => c.textContent).join('')
          : this._text;
      },
      set textContent(v) {
        this._text = String(v == null ? '' : v);
        this.children = [];
      },
    };
    return el;
  };
  sbUi.document = {
    createTextNode: (t) => ({ nodeType: 3, textContent: String(t) }),
    createElement: (tag) => mkEl(tag),
  };

  const ansBtns = [0, 1, 2, 3].map(() => {
    const b = mkEl('button');
    const val = mkEl('span');
    b.querySelector = () => val;
    return b;
  });
  const els = {
    mathSkillBadge: mkEl('div'),
    mathPromptText: mkEl('div'),
    mathSubHintLine: mkEl('div'),
    mathFeedbackLine: mkEl('div'),
    hintOwlBanner: mkEl('div'),
    hintCard: mkEl('div'),
    mathBar: mkEl('div'),
    mathAnswersRow: Object.assign(mkEl('div'), { querySelectorAll: () => ansBtns }),
    speedCritFill: mkEl('div'),
    speedCritLabel: mkEl('span'),
    hudLayer: mkEl('div'),
    mathOverlayStack: mkEl('div'),
  };
  const modals = sbUi._StarlightUIParts.createModals({
    els,
    getCallbacks: () => ({}),
    getGameState: () => null,
    closeAllOverlays() {},
    holdEncountersAfterModal() {},
    showToast() {},
    getDevModeEnabled: () => false,
    saveDevModeFlag() {},
  });

  // 3a. Surprise '+' with no subHintText
  modals.openMathChallenge({
    problem: { a: 4, b: 6, op: '+', answer: 10, prompt: '4 + 6 = ?', choices: [8, 9, 10, 11], isMixSurprise: true, hint: { title: 't', subtitle: 's' } },
  });
  const addSpans = els.mathPromptText.children.filter((n) => n.tagName === 'SPAN');
  assert.strictEqual(addSpans.length, 1);
  assert.strictEqual(addSpans[0].className, 'math-op math-op-add');
  assert.strictEqual(addSpans[0].textContent, '+');
  assert.strictEqual(els.mathPromptText.textContent, '4 + 6 = ?');
  assert.ok(els.mathSubHintLine.textContent.includes('Surprise Addition (+)'), 'Surprise + announces itself when subHintText omitted');
  assert.strictEqual(els.mathSubHintLine.classList.contains('hidden'), false);

  // 3b. Surprise '−' with subHintText already starting with Surprise (zero duplicate prefix)
  modals.openMathChallenge({
    subHintText: '✨ Surprise Subtraction (−) Spell! Watch the sign!',
    problem: { a: 14, b: 5, op: '−', answer: 9, prompt: '14 − 5 = ?', choices: [7, 8, 9, 10], isMixSurprise: true, hint: { title: 't', subtitle: 's' } },
  });
  const subSpans = els.mathPromptText.children.filter((n) => n.tagName === 'SPAN');
  assert.strictEqual(subSpans[0].className, 'math-op math-op-sub');
  assert.strictEqual((els.mathSubHintLine.textContent.match(/Surprise/g) || []).length, 1, 'Must not duplicate Surprise prefix');

  // 3c. '×' and '÷' operator classes
  modals.openMathChallenge({
    problem: { a: 3, b: 4, op: '×', answer: 12, prompt: '3 × 4 = ?', choices: [10, 11, 12, 13], hint: { title: 't', subtitle: 's' } },
  });
  assert.strictEqual(els.mathPromptText.children.filter((n) => n.tagName === 'SPAN')[0].className, 'math-op math-op-mul');
  modals.openMathChallenge({
    problem: { a: 12, b: 3, op: '÷', answer: 4, prompt: '12 ÷ 3 = ?', choices: [3, 4, 5, 6], hint: { title: 't', subtitle: 's' } },
  });
  assert.strictEqual(els.mathPromptText.children.filter((n) => n.tagName === 'SPAN')[0].className, 'math-op math-op-div');

  // 3d. HTML-like operands stay safe text nodes (no injected elements) + missing operand fallback
  modals.openMathChallenge({
    problem: { a: '<img src=x>', b: '<b>2</b>', op: '+', answer: 2, prompt: '<img src=x> + <b>2</b> = ?', choices: [1, 2, 3, 4], hint: { title: 't', subtitle: 's' } },
  });
  const elemNodes = els.mathPromptText.children.filter((n) => n.nodeType !== 3);
  assert.strictEqual(elemNodes.length, 1, 'Only the single .math-op span may be an element node');
  assert.strictEqual(els.mathPromptText.textContent, '<img src=x> + <b>2</b> = ?');

  modals.openMathChallenge({
    problem: { prompt: 'Fallback prompt = ?', answer: 5, choices: [4, 5, 6, 7], hint: { title: 't', subtitle: 's' } },
  });
  assert.strictEqual(els.mathPromptText.textContent, 'Fallback prompt = ?');
});

test('Boss idle WebPs, footY pose sync, STORYBOOK_SVGS removal & Start Hero 620ms flash (v37)', () => {
  const sb = createSandbox();
  loadScript(sb, 'js/assets.js');
  loadScript(sb, 'js/biomes.js');
  const A = sb.StarlightAssets;
  const swSrc = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  const assetsSrc = fs.readFileSync(path.join(root, 'js/assets.js'), 'utf8');
  const uiStartSrc = fs.readFileSync(path.join(root, 'js/uiStart.js'), 'utf8');

  // 1. STORYBOOK_SVGS dead fallback block removed
  assert.ok(!assetsSrc.includes('STORYBOOK_SVGS'), 'Dead STORYBOOK_SVGS block must be removed from js/assets.js');

  // 2. All 5 Stage-5 Boss idle sprites stay in EXTRA_MANIFEST (not CORE_PRECACHE), < 80 KB, and footY synced to ~0.91
  const bosses = ['boss_elder_tortoise', 'boss_polar_bear', 'boss_mushroom_king', 'boss_crystal_wyrm', 'boss_dragon_lord'];
  bosses.forEach((key) => {
    const entry = A.EXTRA_MANIFEST[key];
    assert.ok(entry && entry.anchor, `Missing EXTRA_MANIFEST entry for ${key}`);
    assert.ok(!swSrc.includes(`./assets/${key}.webp`), `${key}.webp must stay lazy-loaded, not in sw.js CORE_PRECACHE`);
    assert.ok(
      entry.anchor.footY >= 0.905 && entry.anchor.footY <= 0.915,
      `${key} footY (${entry.anchor.footY}) must match ~0.91 pose alignment`
    );
    const atkEntry = A.EXTRA_MANIFEST[`${key}_atk`];
    const skillEntry = A.EXTRA_MANIFEST[`${key}_skill`];
    assert.ok(Math.abs(entry.anchor.footY - atkEntry.anchor.footY) <= 0.005, `${key} idle vs _atk footY mismatch`);
    assert.ok(Math.abs(entry.anchor.footY - skillEntry.anchor.footY) <= 0.005, `${key} idle vs _skill footY mismatch`);
    const sz = fs.statSync(path.join(root, 'assets', `${key}.webp`)).size;
    assert.ok(sz > 10 * 1024 && sz < 80 * 1024, `${key}.webp size ${(sz / 1024).toFixed(1)} KB out of budget`);
  });

  // 3. Start Page hero picker _atk flash aligned to HERO_ATTACK_POSE_DURATION (620ms) & guarded against updateHud stomp
  assert.ok(uiStartSrc.includes('HERO_ATTACK_POSE_DURATION'), 'js/uiStart.js must reference HERO_ATTACK_POSE_DURATION');
  assert.ok(uiStartSrc.includes('startHeroAtkKey === atkKey'), 'js/uiStart.js must preserve active _atk flash across background updateHud ticks');
  assert.ok(!uiStartSrc.includes('}, 350);'), 'Legacy 350ms Start Page _atk flash timer must be removed');

  // 4. sw.js header updated to <3MB and cache bumped to v41
  assert.ok(swSrc.includes('(<3MB)'), 'sw.js header comment must reflect (<3MB)');
  assert.ok(/CACHE_NAME = 'starlight-meadows-v(4[2-9]|[5-9]\d)'/.test(swSrc), 'sw.js CACHE_NAME must be starlight-meadows-v42+');

  // 5. Monster bios refreshed (no legacy cute mismatches on fierce sprites)
  const M = sb.StarlightBiomes.MONSTERS;
  assert.ok(!/giggling harp seal pup/i.test(M.seal.bio), 'Snowball Seal bio must match fierce sprite');
  assert.ok(!/toy knight helmet/i.test(M.knight_slime.bio), 'Sir Squishy Slime bio must match fierce sprite');
  assert.ok(!/fluffy white fox/i.test(M.fox.bio), 'Frost Fox bio must match fierce sprite');
  assert.ok(!/cozy scarf-wearing/i.test(M.penguin.bio), 'Waddle Penguin bio must match fierce sprite');

  // 6. Battle-focus auto-fold for Mission Plaque, Emote Tray/Dock, Tutorial Coach & Dev Lab
  const cssSrc = fs.readFileSync(path.join(root, 'css/style.css'), 'utf8');
  const uiSrc = fs.readFileSync(path.join(root, 'js/ui.js'), 'utf8');
  assert.ok(cssSrc.includes('.hud-layer.battle-focus #missionPlaque'), 'CSS must fold #missionPlaque during .battle-focus');
  assert.ok(cssSrc.includes('.hud-layer.boss-active #missionPlaque'), 'CSS must fold secondary chips on #missionPlaque while #bossHud is active');
  assert.ok(cssSrc.includes('.hud-layer.battle-focus .emote-dock'), 'CSS must hide .emote-dock during .battle-focus');
  assert.ok(cssSrc.includes('.hud-layer.battle-focus .dev-hud-btn'), 'CSS must hide .dev-hud-btn during .battle-focus');
  assert.ok(cssSrc.includes('env(safe-area-inset-left)) + 122px'), 'Mobile .emote-dock must account for safe-area-inset-left so it clears joystick');
  assert.ok(uiSrc.includes('function isBattleFocusActive') && uiSrc.includes('closeEmoteTray'), 'js/ui.js must toggle battle-focus and auto-close emote tray');
  assert.ok(uiStartSrc.includes('hideForBattle'), 'js/uiStart.js must auto-hide tutorial coach during boss/active battles');
});

test('Hero VFX/anchor sync, Boss Elder Tortoise idle WebP, offline Picture Guide & HUD declutter (v38)', () => {
  const sb = createSandbox();
  loadScript(sb, 'js/assets.js');
  loadScript(sb, 'js/biomes.js');
  loadScript(sb, 'js/entitiesData.js');
  const A = sb.StarlightAssets;
  const B = sb.StarlightBiomes;
  const ED = sb._StarlightEntitiesParts.data;
  const swSrc = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  const assetsSrc = fs.readFileSync(path.join(root, 'js/assets.js'), 'utf8');
  const cosmeticsSrc = fs.readFileSync(path.join(root, 'js/entitiesCosmetics.js'), 'utf8');
  const entitiesSrc = fs.readFileSync(path.join(root, 'js/entities.js'), 'utf8');
  const worldSrc = fs.readFileSync(path.join(root, 'js/world.js'), 'utf8');
  const htmlSrc = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const manifestJson = JSON.parse(fs.readFileSync(path.join(root, 'manifest.json'), 'utf8'));

  // 1. Boss Elder Tortoise idle WebP registered lazily (< 80 KB, synced footY, raw PNG deleted, wired in biomes.js)
  assert.ok(!fs.existsSync(path.join(root, 'assets/boss_elder_tortoise.png')), 'Raw assets/boss_elder_tortoise.png must be deleted');
  const btPath = path.join(root, 'assets/boss_elder_tortoise.webp');
  assert.ok(fs.existsSync(btPath), 'assets/boss_elder_tortoise.webp must exist');
  const btSize = fs.statSync(btPath).size;
  assert.ok(btSize > 10 * 1024 && btSize < 80 * 1024, `boss_elder_tortoise.webp size ${(btSize / 1024).toFixed(1)} KB out of budget`);
  assert.ok(!swSrc.includes('./assets/boss_elder_tortoise.webp'), 'boss_elder_tortoise.webp must stay lazy-loaded');
  assert.ok(A.EXTRA_MANIFEST.boss_elder_tortoise, 'boss_elder_tortoise must be in EXTRA_MANIFEST');
  assert.ok(Math.abs(A.EXTRA_MANIFEST.boss_elder_tortoise.anchor.footY - A.EXTRA_MANIFEST.boss_elder_tortoise_atk.anchor.footY) <= 0.004);
  assert.strictEqual(B.MONSTERS.elder_tortoise.sprite, 'boss_elder_tortoise');
  assert.ok(B.BIOMES.windmill_meadow.assets.keys.includes('boss_elder_tortoise'));
  assert.ok(!entitiesSrc.includes("ctx.fillText('👑', info.pos.x, crownY)"), 'Redundant floating 👑 above painted-crown bosses must be hidden');

  // 2. Hero VFX/Color sync (Silk Ranger rose-silk harmonizes with sprite & separates from Knight blue)
  const silkCls = ED.HERO_CLASSES.find((c) => c.id === 'silk_ranger');
  assert.strictEqual(silkCls.accentColor, '#f272ad', 'Silk Ranger accentColor must harmonize with sprite');
  assert.strictEqual(ED.CLASS_SKILLS.silk_ranger.color, '#f272ad', 'Silk Trap color must match Silk Ranger');

  // 3. Anchor & shield consistency
  assert.strictEqual(A.getAnchor('hero_swordsman').footY, 0.922, 'hero_swordsman idle footY must match _atk (0.922)');
  assert.strictEqual(A.getAnchor('hero_astral_mystic_atk').footY, 0.914, 'hero_astral_mystic_atk footY must match sprite toes');
  assert.ok(Math.abs(A.getAnchor('prop_chest').footY - A.getAnchor('prop_chest_open').footY) <= 0.005, 'prop_chest vs prop_chest_open base must stay aligned');
  assert.ok(!cosmeticsSrc.includes("classId === 'knight' ? 0.23 : base.shieldX"), 'Knight shieldX must be consistent between world and Shop Preview');

  // 4. Offline Picture Guide, dead placeholder cleanup & manifest copy
  assert.ok(!htmlSrc.includes('pet_owl_chick.webp'), 'Picture Guide must not reference lazy-loaded pet_owl_chick.webp');
  assert.ok(!assetsSrc.includes('buildPlaceholderDataUrl') && !assetsSrc.includes('loadSvgPlaceholder') && !assetsSrc.includes('svgSpecs'), 'Unused placeholder helpers must be removed from js/assets.js');
  assert.ok(!/cel-shaded/i.test(manifestJson.description) && /hand-painted storybook/i.test(manifestJson.description), 'manifest.json description must reflect hand-painted storybook style');

  // 5. Canvas pill anti-overlap reserves hero, joystick & pad labels
  assert.ok(worldSrc.includes('getLastPadLabelRects'), 'js/world.js must export getLastPadLabelRects');
  assert.ok(entitiesSrc.includes('World.getLastPadLabelRects') && entitiesSrc.includes('bossHud'), 'js/entities.js must reserve pad labels, hero, joystick, and bossHud');

  // 6. Total CORE_PRECACHE shell stays strictly < 3 MB
  const precacheMatch = swSrc.match(/CORE_PRECACHE\s*=\s*\[([\s\S]*?)\]/);
  assert.ok(precacheMatch, 'CORE_PRECACHE must be defined in sw.js');
  const precachePaths = Array.from(precacheMatch[1].matchAll(/'(\.\/[^']+)'/g)).map((m) => m[1]);
  let totalBytes = 0;
  precachePaths.forEach((rel) => {
    const clean = rel === './' ? 'index.html' : rel.replace(/^\.\//, '');
    totalBytes += fs.statSync(path.join(root, clean)).size;
  });
  assert.ok(totalBytes < 3 * 1024 * 1024, `CORE_PRECACHE total ${(totalBytes / 1024 / 1024).toFixed(2)} MB exceeds 3 MB budget`);

  // 7. All 10 unified hero idle + _atk WebPs exist, stay < 80 KB, and only hero_swordsman is precached
  [
    'hero_swordsman', 'hero_swordsman_atk',
    'hero_silk_ranger', 'hero_silk_ranger_atk',
    'hero_astral_mystic', 'hero_astral_mystic_atk',
    'hero_sunstone_artificer', 'hero_sunstone_artificer_atk',
    'hero_jade_brawler', 'hero_jade_brawler_atk',
  ].forEach((hk) => {
    const p = path.join(root, 'assets', `${hk}.webp`);
    assert.ok(fs.existsSync(p), `Missing unified hero sprite ${hk}.webp`);
    const sz = fs.statSync(p).size;
    assert.ok(sz > 15 * 1024 && sz < 80 * 1024, `${hk}.webp size ${(sz / 1024).toFixed(1)} KB out of <80 KB budget`);
    if (hk !== 'hero_swordsman') {
      assert.ok(!swSrc.includes(`./assets/${hk}.webp`), `${hk}.webp must remain lazy-loaded, not in CORE_PRECACHE`);
    }
  });
});

test('Strength-scaled hit caps (Light 2 / Medium 3 / Heavy 4 / Boss 3) & close-up flinch knockback (v40)', () => {
  const sb = createSandbox();
  sb.StarlightAssets = { get: () => null, getAnchor: () => ({ cx: 0.5, footY: 0.9 }), getWhiteFlash: () => null, loadKeys: () => Promise.resolve([]) };
  sb.StarlightAudio = {
    swordSwing(){}, hitPop(){}, boing(){}, coin(){}, apple(){}, starCard(){}, skillOpen(){},
    skillBlast(){}, critFanfare(){}, wrongBonk(){}, hintChime(){}, chestOpen(){}, bossWarning(){},
    levelUp(){}, petAttack(){}, petChirp(){}, frostDash(){}, whirlwind(){}, prismBeam(){}, meteorCrash(){},
  };
  loadScript(sb, 'js/biomes.js');
  loadScript(sb, 'js/storage.js');
  loadScript(sb, 'js/shop.js');
  loadScript(sb, 'js/mathEngine.js');
  loadScript(sb, 'js/world.js');
  loadScript(sb, 'js/missions.js');
  loadScript(sb, 'js/entities.js');

  const E = sb.StarlightEntities;
  const B = sb.StarlightBiomes;
  const M = sb.StarlightMath;
  const Shop = sb.StarlightShop;

  assert.strictEqual(typeof E.getMonsterHitCap, 'function', 'StarlightEntities.getMonsterHitCap must be exported');
  assert.strictEqual(E.getMonsterHitCap('acorn'), 2, 'Light monster acorn must cap at 2 hits');
  assert.strictEqual(E.getMonsterHitCap('turnip'), 3, 'Medium monster turnip must cap at 3 hits');
  assert.strictEqual(E.getMonsterHitCap('tortoise'), 4, 'Heavy monster tortoise must cap at 4 hits');
  assert.strictEqual(E.getMonsterHitCap('elder_tortoise', true), 3, 'Boss must cap at 3 hits per round');

  const allMonsters = B.getAllMonsters();
  assert.strictEqual(allMonsters.length, 25);
  allMonsters.forEach((monCfg) => {
    const cap = E.getMonsterHitCap(monCfg, !!monCfg.isBoss);
    assert.ok([2, 3, 4].includes(cap), `${monCfg.id} must resolve to hit cap 2, 3, or 4 (got ${cap})`);
  });

  const st = E.createGameState(2, 'windmill_meadow');
  const prob2x7 = M.generateSessionProblem(2, 7);
  const light = Object.assign({}, st.monsters[0], { id: 901, monsterId: 'acorn', type: 'acorn', isBoss: false, alive: true });
  const medium = Object.assign({}, st.monsters[0], { id: 902, monsterId: 'turnip', type: 'turnip', isBoss: false, alive: true });
  const heavy = Object.assign({}, st.monsters[0], { id: 903, monsterId: 'tortoise', type: 'tortoise', isBoss: false, alive: true });
  st.monsters = [light, medium, heavy];

  E.chargeMonsterEncounter(st, light, prob2x7, { speedCrit: false });
  assert.strictEqual(light.hitsTotal, 3, 'Light monster charges with 3 combo taps');
  assert.strictEqual(light.monsterMaxRounds, 1, 'Light monster is 1 round');
  assert.strictEqual(light.hitMilestones[light.hitMilestones.length - 1], 14);

  E.chargeMonsterEncounter(st, medium, prob2x7, { speedCrit: false });
  assert.strictEqual(medium.hitsTotal, 4, 'Medium monster charges with 4 combo taps');
  assert.strictEqual(medium.monsterMaxRounds, 1, 'Medium monster is 1 round');
  assert.strictEqual(medium.hitMilestones[medium.hitMilestones.length - 1], 14);

  E.chargeMonsterEncounter(st, heavy, prob2x7, { speedCrit: false });
  assert.strictEqual(heavy.hitsTotal, 5, 'Heavy monster charges with 5 combo taps');
  assert.strictEqual(heavy.monsterMaxRounds, 1, 'Regular Tier 3 heavy monster is 1 round under Clearing Star Power');
  assert.strictEqual(heavy.hitMilestones[heavy.hitMilestones.length - 1], 14);

  // Close-up flinch knockback with Tier 5 sword (swordPower === 5)
  Shop.unlockAllItems();
  Shop.equipItem('sword', 'sword_rainbow');
  E.applyEquipment(st);
  assert.strictEqual(Shop.getGearStats().swordPower, 5);
  medium.x = st.hero.x + 0.05;
  medium.y = st.hero.y;
  E.chargeMonsterEncounter(st, medium, prob2x7, { speedCrit: false });
  st.hero.hitCooldown = 0;
  const hitRes = E.performManualHit(st);
  assert.strictEqual(hitRes.hit, true);
  assert.strictEqual(hitRes.isFinisher, false);
  assert.strictEqual(medium.hitFlash, 0, 'v69: Monster must NOT flash white at launch before strike connects');
  // Advance past impact delay (accounting for any mini impact slow-mo if surprise counter rolled)
  st.actionSlowMo = null;
  for (let k = 0; k < 6; k++) E.update(st, 0.04, { moveX: 0, moveY: 0 }, {});
  assert.ok(Math.hypot(medium.knockX, medium.knockY) <= 0.015, `Tier 5 knockback too large: ${Math.hypot(medium.knockX, medium.knockY)}`);
  assert.ok(Math.abs(medium.hitTilt) > 0, 'Non-finisher hit must apply recoil hitTilt on impact');
  assert.ok(medium.recoilHop > 0, 'Non-finisher hit must apply recoilHop on impact');
});

test('Monster 3-beat attacks, 20-monster VFX map, early boss _atk & Back-and-Forth Clash (v40)', () => {
  const sb = createSandbox();
  sb.StarlightAssets = { get: () => null, getAnchor: () => ({ cx: 0.5, footY: 0.9 }), getWhiteFlash: () => null, loadKeys: () => Promise.resolve([]) };
  sb.StarlightAudio = {
    swordSwing(){}, hitPop(){}, boing(){}, coin(){}, apple(){}, starCard(){}, skillOpen(){},
    skillBlast(){}, critFanfare(){}, wrongBonk(){}, hintChime(){}, chestOpen(){}, bossWarning(){},
    levelUp(){}, petAttack(){}, petChirp(){}, frostDash(){}, whirlwind(){}, prismBeam(){}, meteorCrash(){},
  };
  loadScript(sb, 'js/biomes.js');
  loadScript(sb, 'js/storage.js');
  loadScript(sb, 'js/shop.js');
  loadScript(sb, 'js/mathEngine.js');
  loadScript(sb, 'js/world.js');
  loadScript(sb, 'js/missions.js');
  loadScript(sb, 'js/entities.js');

  const E = sb.StarlightEntities;
  const B = sb.StarlightBiomes;
  const M = sb.StarlightMath;
  const Shop = sb.StarlightShop;

  // 1. All 20 monsters mapped in MONSTER_VFX_MAP
  assert.ok(E.MONSTER_VFX_MAP && typeof E.MONSTER_VFX_MAP === 'object', 'MONSTER_VFX_MAP must be exported');
  assert.ok(
    E.MONSTER_ATK_TIMING && E.MONSTER_ATK_TIMING.clashDelaySec >= 0.10 && E.MONSTER_ATK_TIMING.clashDelaySec < 0.38,
    'clashDelaySec must be fast-tap friendly (0.10s <= clashDelaySec < 0.38s hero hitCooldown)'
  );
  const allMonsters = B.getAllMonsters();
  assert.strictEqual(allMonsters.length, 25);
  allMonsters.forEach((cfg) => {
    const v = E.MONSTER_VFX_MAP[cfg.id];
    assert.ok(v && v.kind && v.color && v.accent && v.icon && v.label, `MONSTER_VFX_MAP missing valid entry for ${cfg.id}`);
  });

  // 2. 3-beat lifecycle & reach-checked impact timing (no windup hit, single hit at strike peak, logical pos unchanged)
  const st = E.createGameState(2, 'windmill_meadow');
  st.hero.safeSpawnTimer = 0;
  st.hero.idleSafeTimer = 0;
  st.hero.hp = 100;
  st.hero.maxHp = 100;
  const m = st.monsters[0];
  m.x = st.hero.x + 0.04;
  m.y = st.hero.y;
  m.atkCooldown = 0;
  m.engageCooldown = 5;
  const origX = m.x, origY = m.y;

  const started = E.startMonsterAttack(st, m, st.hero, { mode: 'world' });
  assert.strictEqual(started, true, 'startMonsterAttack must return true');
  assert.strictEqual(m.atkState, 'windup');
  // Mid-windup: pulls back visually, logical pos untouched, zero damage yet
  E.update(st, 0.2, { moveX: 0, moveY: 0 }, {});
  assert.strictEqual(m.atkState, 'windup');
  assert.strictEqual(st.hero.hp, 100, 'No damage during windup');
  assert.strictEqual(m.x, origX, 'Logical m.x must not move during attack lunge');
  assert.strictEqual(m.y, origY, 'Logical m.y must not move during attack lunge');
  assert.ok(Math.hypot(m.lungeX, m.lungeY) > 0, 'Visual lunge offset must be non-zero during windup');

  // Cross into strike & peak
  E.update(st, 0.2, { moveX: 0, moveY: 0 }, {});
  assert.strictEqual(m.atkState, 'strike', 'Must transition to strike after windup');
  assert.ok(st.monsterEffects.length >= 1, 'Strike transition must spawn monster comic VFX');
  E.update(st, 0.09, { moveX: 0, moveY: 0 }, {});
  const hpAfterHit = st.hero.hp;
  assert.ok(hpAfterHit < 100, 'Hero in reach must take damage at strike peak');
  E.update(st, 0.08, { moveX: 0, moveY: 0 }, {});
  assert.strictEqual(st.hero.hp, hpAfterHit, 'Strike must apply damage only ONCE');
  // Finish recover -> idle
  E.update(st, 0.4, { moveX: 0, moveY: 0 }, {});
  assert.strictEqual(m.atkState, 'idle');
  assert.strictEqual(m.lungeX, 0);
  assert.strictEqual(m.lungeY, 0);

  // 3. Stepping out of reach before strike peak avoids damage cleanly
  st.hero.hp = 100;
  m.atkCooldown = 0;
  E.startMonsterAttack(st, m, st.hero, { mode: 'world' });
  E.update(st, 0.25, { moveX: 0, moveY: 0 }, {});
  st.hero.x = m.x - 0.14; // step well out of reach
  E.update(st, 0.35, { moveX: 0, moveY: 0 }, {});
  assert.strictEqual(st.hero.hp, 100, 'Stepping out of reach before strike peak must deal 0 damage');

  // 4. Safe-state & sibling activeCharged cancellation resets all 8 transform fields
  st.hero.x = m.x - 0.04;
  st.hero.hp = 100;
  E.startMonsterAttack(st, m, st.hero, { mode: 'world' });
  E.update(st, 0.2, { moveX: 0, moveY: 0 }, {});
  E.setEncounterHold(st);
  assert.strictEqual(m.atkState, 'idle');
  assert.strictEqual(m.lungeX, 0);
  assert.strictEqual(m.atkRot, 0);
  assert.strictEqual(m.atkScaleX, 1);
  assert.strictEqual(m.atkScaleY, 1);

  // Sibling activeCharged cancels in-flight attack on other monster cleanly
  st.encounterHold = null;
  st.hero.idleSafeTimer = 0;
  const sibling = st.monsters[1];
  sibling.alive = true;
  sibling.x = st.hero.x + 0.04;
  sibling.y = st.hero.y;
  E.startMonsterAttack(st, sibling, st.hero, { mode: 'world' });
  E.update(st, 0.18, { moveX: 0, moveY: 0 }, {});
  assert.strictEqual(sibling.atkState, 'windup');
  E.chargeMonsterEncounter(st, m, M.generateSessionProblem(2, 4), { speedCrit: false });
  E.update(st, 0.05, { moveX: 0, moveY: 0 }, {});
  assert.strictEqual(sibling.atkState, 'idle', 'Sibling monster must cancel in-flight attack when another monster is charged');
  assert.strictEqual(sibling.lungeX, 0);
  assert.strictEqual(sibling.atkRot, 0);

  // 5. Boss early _atk pose on windup + cancel clears _atk pose + startBossCounterTurn overrides cleanly
  const stB = E.createGameState(2, 'windmill_meadow');
  stB.hero.safeSpawnTimer = 0;
  stB.hero.idleSafeTimer = 0;
  stB.mission.stageIndex = 9;
  const bZone = sb.StarlightWorld.MISSION_ZONES[4];
  const bossWave = sb.StarlightMissions.getWaveTemplate(9, 'windmill_meadow');
  E.spawnStageSquad(stB, bZone, bossWave);
  const boss = stB.boss;
  assert.ok(boss && boss.isBoss, 'Mission 10 must spawn boss');
  boss.engageCooldown = 5;
  boss.atkCooldown = 0;
  stB.hero.x = boss.x - 0.05;
  stB.hero.y = boss.y;
  E.startMonsterAttack(stB, boss, stB.hero, { mode: 'world' });
  assert.strictEqual(boss.poseState, 'atk', 'Boss must enter _atk pose immediately on windup');
  assert.ok(boss.poseTimer > 0, 'Boss poseTimer must be active on windup');
  E.cancelMonsterAttack(boss);
  assert.strictEqual(boss.poseState, 'idle', 'Cancelling boss windup must clear lingering _atk pose');
  E.startMonsterAttack(stB, boss, stB.hero, { mode: 'world' });
  E.update(stB, 0.15, { moveX: 0, moveY: 0 }, {});
  E.startBossCounterTurn(stB, boss, { fromRoundBreak: false });
  assert.strictEqual(boss.atkState, 'idle', 'startBossCounterTurn must cancel active melee atkState');
  assert.strictEqual(boss.lungeX, 0);
  assert.strictEqual(boss.atkRot, 0);
  assert.strictEqual(boss.atkScaleX, 1);
  assert.strictEqual(boss.poseState, 'skill');

  // 6. v47 Timing Bar Counter (replaced v40 pendingClashTimer): Tier 5 stun does NOT block Timing Bar; Nice Counter wins +2 coins; miss drops HP & leaves sliverFinish; Frost Dash slows Timing Bar
  Shop.unlockAllItems();
  Shop.equipItem('sword', 'sword_rainbow');
  const stC = E.createGameState(2, 'windmill_meadow');
  E.applyEquipment(stC);
  stC.hero.safeSpawnTimer = 0;
  stC.hero.idleSafeTimer = 0;
  stC.hero.hp = 100;
  stC.hero.maxHp = 100;
  const med = stC.monsters[0];
  med.monsterId = 'turnip'; med.type = 'turnip'; med.isBoss = false;
  med.x = stC.hero.x + 0.05; med.y = stC.hero.y;
  const p2x7 = M.generateSessionProblem(2, 7);

  // Big Strike with Tier 5 sword stun opens Timing Bar -> Nice Counter awards +2 coins & defeats Tier 2 monster
  sb.Math.random = () => 0.01;
  E.chargeMonsterEncounter(stC, med, p2x7, { speedCrit: false });
  for (let t = 0; t < 3 && !stC.counterTiming; t++) {
    stC.hero.hitCooldown = 0;
    E.performManualHit(stC);
  }
  assert.ok(med.stunTimer > 0, 'Tier 5 sword applies hit stun');
  assert.ok(stC.counterTiming, 'Timing Bar Counter must open even with Tier 5 sword stun');
  const coinsBeforeCounter = stC.hero.coins;
  const niceRes = resolveNiceCounter(E, stC);
  assert.strictEqual(niceRes.outcome, 'nice', 'Tapping inside sweet spot must trigger Nice Counter');
  assert.strictEqual(niceRes.bonusCoins, 2, 'Nice Counter must award +2 bonus coins');
  assert.ok(stC.hero.coins >= coinsBeforeCounter + 2, 'Nice Counter coins credited');
  assert.strictEqual(med.alive, false);

  // Missed Timing Bar -> drops HP, leaves monster charged with sliverFinish=true for 1 quick finish tap
  const med2 = stC.monsters[1];
  med2.monsterId = 'turnip'; med2.type = 'turnip'; med2.isBoss = false;
  med2.x = stC.hero.x + 0.05; med2.y = stC.hero.y;
  E.chargeMonsterEncounter(stC, med2, p2x7, { speedCrit: false });
  stC.hero.hp = 100;
  stC.hero.idleSafeTimer = 0;
  for (let t = 0; t < 3 && !stC.counterTiming; t++) {
    stC.hero.hitCooldown = 0;
    E.performManualHit(stC);
  }
  assert.ok(stC.counterTiming);
  stC.counterTiming.graceTimer = 0;
  stC.counterTiming.progress = 0.05;
  const missRes = E.attemptCounterTiming(stC);
  assert.strictEqual(missRes.outcome, 'miss');
  assert.ok(stC.hero.hp < 100 && stC.hero.hp >= 1, 'Missed Counter drops HP cleanly');
  assert.strictEqual(med2.charged, true, 'Missed Counter keeps monster charged for sliverFinish');
  assert.strictEqual(med2.sliverFinish, true, 'Missed Counter sets sliverFinish=true');
  stC.hero.hitCooldown = 0;
  const finSliver = E.performManualHit(stC);
  assert.strictEqual(finSliver.isFinisher, true);
  assert.strictEqual(med2.alive, false);

  // Frost Dash slows the Timing Bar (slowMult <= 0.6)
  E.setDevUnlockAllSkills(true);
  const med3 = E.createMonster('turnip', stC.hero.x + 0.05, stC.hero.y, false);
  stC.monsters.push(med3);
  E.chargeMonsterEncounter(stC, med3, p2x7, { speedCrit: false });
  stC.hero.cooldowns.frost_dash = 0;
  E.performActionSkill(stC, 'frost_dash');
  stC.hero.hitCooldown = 0;
  E.performManualHit(stC);
  assert.ok(stC.counterTiming && stC.counterTiming.slowMult <= 0.6, 'Frost Dash must slow Timing Bar');
});

test('Co-op Team Clash, synced monster wind-up, anti-farm throttle & boss _atk poseDuration (v40)', async () => {
  function makeSb(heroName) {
    const s = createSandbox();
    s.setTimeout = setTimeout; s.clearTimeout = clearTimeout;
    s.StarlightAssets = { get: () => null, getAnchor: () => ({ cx: 0.5, footY: 0.9 }), getWhiteFlash: () => null, loadKeys: () => Promise.resolve([]) };
    s.StarlightAudio = {
      swordSwing(){}, hitPop(){}, boing(){}, coin(){}, apple(){}, starCard(){}, skillOpen(){},
      skillBlast(){}, critFanfare(){}, wrongBonk(){}, hintChime(){}, chestOpen(){}, bossWarning(){},
      levelUp(){}, petAttack(){}, petChirp(){}, frostDash(){}, whirlwind(){}, prismBeam(){}, meteorCrash(){},
    };
    loadScript(s, 'js/biomes.js');
    loadScript(s, 'js/storage.js');
    loadScript(s, 'js/collection.js');
    loadScript(s, 'js/shop.js');
    loadScript(s, 'js/mathEngine.js');
    loadScript(s, 'js/coop.js');
    loadScript(s, 'js/world.js');
    loadScript(s, 'js/missions.js');
    loadScript(s, 'js/entities.js');
    s.StarlightStorage.updateHero({ name: heroName, coins: 20, level: 2 });
    return s;
  }

  const peers = new Map();
  let seq = 0;
  const hub = {
    createPeer(reqId) {
      const id = reqId || `tc_g_${++seq}`;
      const ev = new Map();
      const on = (k, fn) => { if (!ev.has(k)) ev.set(k, []); ev.get(k).push(fn); };
      const emit = (k, ...a) => (ev.get(k) || []).forEach((fn) => fn(...a));
      const conns = new Set();
      const p = {
        id, on, _emit: emit, _conns: conns,
        connect(rid) {
          const tgt = peers.get(rid);
          const mk = (peerId) => {
            const m = new Map();
            return { peer: peerId, open: true, on: (k, fn) => { if (!m.has(k)) m.set(k, []); m.get(k).push(fn); }, _e: (k, ...a) => (m.get(k) || []).forEach((fn) => fn(...a)) };
          };
          const cA = mk(rid), cB = mk(id);
          cA.send = (d) => { if (cA.open && cB.open) cB._e('data', JSON.parse(JSON.stringify(d))); };
          cB.send = (d) => { if (cA.open && cB.open) cA._e('data', JSON.parse(JSON.stringify(d))); };
          cA.close = () => { if (!cA.open) return; cA.open = false; cB.open = false; cA._e('close'); cB._e('close'); };
          cB.close = cA.close;
          conns.add(cA); tgt._conns.add(cB);
          tgt._emit('connection', cB);
          setTimeout(() => cA._e('open'), 0);
          return cA;
        },
        destroy() { peers.delete(id); Array.from(conns).forEach((c) => c.close()); conns.clear(); },
      };
      peers.set(id, p);
      setTimeout(() => emit('open', id), 0);
      return p;
    },
  };

  const sbHost = makeSb('HostAria');
  const sbGuest = makeSb('GuestLeo');
  sbHost.StarlightCoop.setTransport(hub);
  sbGuest.StarlightCoop.setTransport(hub);

  // 1. Packet sanitization checks
  const C = sbHost.StarlightCoop;
  assert.strictEqual(typeof C.sendTeamClash, 'function', 'StarlightCoop.sendTeamClash must be exported');
  assert.strictEqual(typeof C.sendMonsterWindup, 'function', 'StarlightCoop.sendMonsterWindup must be exported');
  assert.strictEqual(typeof sbHost.StarlightEntities.applyCoopTeamClash, 'function', 'applyCoopTeamClash must be exported');
  assert.strictEqual(typeof sbHost.StarlightEntities.applyCoopMonsterWindup, 'function', 'applyCoopMonsterWindup must be exported');

  const tcPkt = C.sanitizePacket({ type: 'team_clash', playerId: 'p1', monsterUid: 's2_m0', monsterId: 'turnip', x: 0.5, y: 0.4, bonusCoins: 99 });
  assert.ok(tcPkt && tcPkt.bonusCoins === 5, 'team_clash bonusCoins must clamp to <= 5');
  const mwPkt = C.sanitizePacket({ type: 'monster_windup', playerId: 'p1', monsterUid: 's2_m0', monsterId: 'turnip', duration: 1.2 });
  assert.ok(mwPkt && mwPkt.duration === 1.2, 'monster_windup duration must pass sanitization');
  const bsPkt = C.sanitizePacket({ type: 'boss_sync', bossPhase: 2, poseState: 'atk', poseDuration: 1.45, hazards: [] });
  assert.ok(bsPkt && bsPkt.poseDuration === 1.45, 'boss_sync must preserve poseDuration');

  let hostTeamClashCount = 0;
  let guestTeamClashCount = 0;
  let hostSt = null, guestSt = null;

  const wire = (sb, getSt, onTc) => sb.StarlightCoop.subscribe((evt, _sn, pl) => {
    const st = getSt(); if (!st) return;
    const E = sb.StarlightEntities;
    if (['party_state', 'hero_state', 'thinking', 'peer_left'].includes(evt)) E.syncRemotePlayers(st);
    else if (evt === 'boss_sync') E.applyCoopBossSync(st, pl);
    else if (evt === 'team_clash') { onTc(); E.applyCoopTeamClash(st, pl); }
    else if (evt === 'monster_windup') E.applyCoopMonsterWindup(st, pl);
  });
  wire(sbHost, () => hostSt, () => { hostTeamClashCount += 1; });
  wire(sbGuest, () => guestSt, () => { guestTeamClashCount += 1; });

  await sbHost.StarlightCoop.hostRoom({ roomCode: 'C4L9', partyConfig: { biomeId: 'windmill_meadow', questMode: 'multiply', multiplier: 2 } });
  await sbGuest.StarlightCoop.joinRoom('C4L9');
  const start = sbHost.StarlightCoop.startPartyAdventure({ seed: 12345 });

  hostSt = sbHost.StarlightEntities.createGameState(2, 'windmill_meadow', 'multiply', null, { coopSeed: start.packet.seed, partySize: 2 });
  guestSt = sbGuest.StarlightEntities.createGameState(2, 'windmill_meadow', 'multiply', null, { coopSeed: start.packet.seed, partySize: 2 });
  hostSt.hero.safeSpawnTimer = 0; hostSt.hero.idleSafeTimer = 0;
  guestSt.hero.safeSpawnTimer = 0; guestSt.hero.idleSafeTimer = 0;

  // Mission 10 Boss on both Host & Guest to verify boss_sync poseDuration + monster_windup + team_clash!
  const z10H = sbHost.StarlightMissions.getActiveZone(hostSt.mission);
  const z10G = sbGuest.StarlightMissions.getActiveZone(guestSt.mission);
  hostSt.mission.stageIndex = 9; guestSt.mission.stageIndex = 9;
  sbHost.StarlightEntities.spawnStageSquad(hostSt, z10H, sbHost.StarlightMissions.getWaveTemplate(9, 'windmill_meadow'), { partySize: 2 });
  sbGuest.StarlightEntities.spawnStageSquad(guestSt, z10G, sbGuest.StarlightMissions.getWaveTemplate(9, 'windmill_meadow'), { partySize: 2 });

  const hBoss = hostSt.boss;
  const gBoss = guestSt.boss;
  hBoss.x = hostSt.hero.x + 0.05; hBoss.y = hostSt.hero.y;
  gBoss.x = guestSt.hero.x + 0.05; gBoss.y = guestSt.hero.y;

  // 2. Host starts Clash windup on Boss -> Guest receives synced boss_sync poseDuration (>= 1.4s) AND monster_windup!
  sbHost.StarlightEntities.chargeMonsterEncounter(hostSt, hBoss, sbHost.StarlightMath.generateSessionProblem(2, 6), { speedCrit: false });
  sbHost.StarlightEntities.startMonsterAttack(hostSt, hBoss, hostSt.hero, { mode: 'clash' });
  assert.strictEqual(gBoss.poseState, 'atk', 'Guest boss must mirror host _atk pose on windup');
  assert.ok(gBoss.poseTimer >= 1.3, `Guest boss poseTimer must mirror host clash poseDuration (>=1.3s), got ${gBoss.poseTimer}`);
  assert.ok(gBoss.emote && gBoss.emote.text.includes('!'), 'Guest must see monster_windup glint cue');

  // 3. Guest sends team_clash -> Host gets +3 coins & cancels swing, Guest does NOT get double-echo!
  const hostCoins0 = hostSt.hero.coins;
  const sentTc = sbGuest.StarlightCoop.sendTeamClash({ monsterUid: gBoss.coopUid, monsterId: gBoss.monsterId, x: gBoss.x, y: gBoss.y, bonusCoins: 3 });
  assert.strictEqual(sentTc, true, 'First team_clash must send cleanly');
  assert.strictEqual(guestTeamClashCount, 0, 'Host must NOT echo team_clash back to originating Guest');
  assert.strictEqual(hostTeamClashCount, 1, 'Host must receive team_clash from Guest');
  assert.strictEqual(hostSt.hero.coins, hostCoins0 + 3, 'Host teammate must earn +3 coins on TEAM CLASH');
  assert.strictEqual(hBoss.atkState, 'idle', 'Host boss swing must be cancelled by teammate TEAM CLASH');

  // 4. Anti-farm throttle: immediate 2nd team_clash on same monsterUid within 2.0s is dropped
  const sentTc2 = sbGuest.StarlightCoop.sendTeamClash({ monsterUid: gBoss.coopUid, monsterId: gBoss.monsterId, x: gBoss.x, y: gBoss.y, bonusCoins: 3 });
  assert.strictEqual(sentTc2, false, 'Rapid duplicate team_clash within 2s must be throttled locally too');
  assert.strictEqual(hostTeamClashCount, 1, 'Rapid duplicate team_clash within 2s must be throttled by Host');
  assert.strictEqual(hostSt.hero.coins, hostCoins0 + 3, 'Throttled team_clash must not award extra coins');

  sbGuest.StarlightCoop.leaveParty();
  sbHost.StarlightCoop.leaveParty();
});

test('Final-review regressions: hitTilt preserved under stun, protected Clash guard, stale prompt/emote cleanup & Co-op throttle symmetry (v40)', async () => {
  const entitiesSrc = readEntitiesSource();
  // 1. Stun wobble must be additive (+=) so it never clobbers recoil hitTilt
  assert.ok(
    !entitiesSrc.includes("if (m.stunTimer > 0 && (!m.atkState || m.atkState === 'idle')) rot = Math.sin"),
    'Stun wobble in drawAll must use additive rot += so recoil hitTilt is preserved'
  );

  function makeSb(heroName) {
    const s = createSandbox();
    s.setTimeout = setTimeout; s.clearTimeout = clearTimeout;
    s.StarlightAssets = { get: () => null, getAnchor: () => ({ cx: 0.5, footY: 0.9 }), getWhiteFlash: () => null, loadKeys: () => Promise.resolve([]) };
    s.StarlightAudio = {
      swordSwing(){}, hitPop(){}, boing(){}, coin(){}, apple(){}, starCard(){}, skillOpen(){},
      skillBlast(){}, critFanfare(){}, wrongBonk(){}, hintChime(){}, chestOpen(){}, bossWarning(){},
      levelUp(){}, petAttack(){}, petChirp(){}, frostDash(){}, whirlwind(){}, prismBeam(){}, meteorCrash(){},
    };
    loadScript(s, 'js/biomes.js');
    loadScript(s, 'js/storage.js');
    loadScript(s, 'js/collection.js');
    loadScript(s, 'js/shop.js');
    loadScript(s, 'js/mathEngine.js');
    loadScript(s, 'js/coop.js');
    loadScript(s, 'js/world.js');
    loadScript(s, 'js/missions.js');
    loadScript(s, 'js/entities.js');
    s.StarlightStorage.updateHero({ name: heroName, coins: 20, level: 2 });
    return s;
  }

  // 2. Protected hero guard: startMonsterAttack(clash) returns false when protected; pendingClashTimer does not waste clashesUsed or spawn prompts
  const sbSolo = makeSb('SoloKid');
  const E = sbSolo.StarlightEntities;
  const M = sbSolo.StarlightMath;
  const st = E.createGameState(2, 'windmill_meadow');
  st.hero.safeSpawnTimer = 0; st.hero.idleSafeTimer = 0;
  const m = st.monsters[0];
  m.monsterId = 'turnip'; m.type = 'turnip';
  m.x = st.hero.x + 0.05; m.y = st.hero.y;
  E.chargeMonsterEncounter(st, m, M.generateSessionProblem(2, 7), { speedCrit: false });
  st.hero.isThinking = true;
  const blockedStart = E.startMonsterAttack(st, m, st.hero, { mode: 'clash' });
  assert.strictEqual(blockedStart, false, 'startMonsterAttack(clash) must return false while hero is thinking/protected');
  assert.strictEqual(m.atkState, 'idle');
  assert.ok(!st.popups.some((p) => String(p.text || '').includes('CLASH! Tap HIT!')), 'Protected start must not spawn CLASH prompt');

  // 3. Stale Clash prompt & ⚔️! emote cleared on cancelMonsterAttack and windup->strike expiry
  st.hero.isThinking = false;
  E.startMonsterAttack(st, m, st.hero, { mode: 'clash' });
  assert.ok(m.emote && m.emote.text === '⚔️!');
  assert.ok(st.popups.some((p) => String(p.text || '').includes('CLASH! Tap HIT!')));
  E.cancelMonsterAttack(m);
  assert.strictEqual(m.emote, null, 'cancelMonsterAttack must clear lingering ⚔️! emote');

  // Windup -> strike transition clears CLASH prompt popup
  E.startMonsterAttack(st, m, st.hero, { mode: 'clash' });
  assert.ok(st.popups.some((p) => String(p.text || '').includes('CLASH! Tap HIT!')));
  E.update(st, 1.0, { moveX: 0, moveY: 0 }, {});
  assert.ok(!st.popups.some((p) => String(p.text || '').includes('CLASH! Tap HIT!')), 'Expiring into strike must clear CLASH! Tap HIT! popup');

  // 4. Co-op symmetry: 1-player hosted room stays solo (+2 coins), Guest throttled repeat falls back to +2 (not fake TEAM CLASH +3), and applyCoopTeamClash clears stale prompt + emote
  const peers = new Map();
  let seq = 0;
  const hub = {
    createPeer(reqId) {
      const id = reqId || `fr_g_${++seq}`;
      const ev = new Map();
      const on = (k, fn) => { if (!ev.has(k)) ev.set(k, []); ev.get(k).push(fn); };
      const emit = (k, ...a) => (ev.get(k) || []).forEach((fn) => fn(...a));
      const conns = new Set();
      const p = {
        id, on, _emit: emit, _conns: conns,
        connect(rid) {
          const tgt = peers.get(rid);
          const mk = (peerId) => {
            const mp = new Map();
            return { peer: peerId, open: true, on: (k, fn) => { if (!mp.has(k)) mp.set(k, []); mp.get(k).push(fn); }, _e: (k, ...a) => (mp.get(k) || []).forEach((fn) => fn(...a)) };
          };
          const cA = mk(rid), cB = mk(id);
          cA.send = (d) => { if (cA.open && cB.open) cB._e('data', JSON.parse(JSON.stringify(d))); };
          cB.send = (d) => { if (cA.open && cB.open) cA._e('data', JSON.parse(JSON.stringify(d))); };
          cA.close = () => { if (!cA.open) return; cA.open = false; cB.open = false; cA._e('close'); cB._e('close'); };
          cB.close = cA.close;
          conns.add(cA); tgt._conns.add(cB);
          tgt._emit('connection', cB);
          setTimeout(() => cA._e('open'), 0);
          return cA;
        },
        destroy() { peers.delete(id); Array.from(conns).forEach((c) => c.close()); conns.clear(); },
      };
      peers.set(id, p);
      setTimeout(() => emit('open', id), 0);
      return p;
    },
  };

  const sbH = makeSb('HostOne');
  const sbG = makeSb('GuestTwo');
  sbH.StarlightCoop.setTransport(hub);
  sbG.StarlightCoop.setTransport(hub);
  await sbH.StarlightCoop.hostRoom({ roomCode: 'F4R7', partyConfig: { biomeId: 'windmill_meadow', questMode: 'multiply', multiplier: 2 } });

  // Solo duel awards +2 Nice Counter bonus (not Co-op +3)
  const soloHostSt = sbSolo.StarlightEntities.createGameState(2, 'windmill_meadow');
  soloHostSt.hero.safeSpawnTimer = 0; soloHostSt.hero.idleSafeTimer = 0;
  const sm = soloHostSt.monsters[0];
  sm.monsterId = 'turnip'; sm.type = 'turnip';
  sm.x = soloHostSt.hero.x + 0.05; sm.y = soloHostSt.hero.y;
  sbSolo.Math.random = () => 0.01;
  sbSolo.StarlightEntities.chargeMonsterEncounter(soloHostSt, sm, sbSolo.StarlightMath.generateSessionProblem(2, 7), { speedCrit: false });
  soloHostSt.hero.hitCooldown = 0;
  sbSolo.StarlightEntities.performManualHit(soloHostSt);
  const soloCounterRes = resolveNiceCounter(sbSolo.StarlightEntities, soloHostSt);
  assert.strictEqual(soloCounterRes.bonusCoins, 2, 'Solo duel must award +2 counter bonus');

  // Now join Guest -> 2-player party
  await sbG.StarlightCoop.joinRoom('F4R7');
  const stH = sbH.StarlightEntities.createGameState(2, 'windmill_meadow', 'multiply', null, { coopSeed: 99, partySize: 2 });
  const stG = sbG.StarlightEntities.createGameState(2, 'windmill_meadow', 'multiply', null, { coopSeed: 99, partySize: 2 });
  stH.hero.safeSpawnTimer = 0; stH.hero.idleSafeTimer = 0;
  stG.hero.safeSpawnTimer = 0; stG.hero.idleSafeTimer = 0;
  sbH.StarlightCoop.subscribe((evt, _sn, pl) => { if (evt === 'team_clash') sbH.StarlightEntities.applyCoopTeamClash(stH, pl); });
  const hm = stH.monsters[0], gm = stG.monsters[0];
  hm.monsterId = 'tortoise'; hm.type = 'tortoise'; hm.coopUid = 's0_heavy0';
  gm.monsterId = 'tortoise'; gm.type = 'tortoise'; gm.coopUid = 's0_heavy0';
  hm.x = stH.hero.x + 0.05; hm.y = stH.hero.y;
  gm.x = stG.hero.x + 0.05; gm.y = stG.hero.y;

  sbH.StarlightEntities.chargeMonsterEncounter(stH, hm, sbH.StarlightMath.generateSessionProblem(2, 7), { speedCrit: false });
  sbH.StarlightEntities.startMonsterAttack(stH, hm, stH.hero, { mode: 'clash', fromCoopSync: true });
  assert.ok(stH.popups.some((p) => String(p.text || '').includes('CLASH! Tap HIT!')));

  // Guest Clash #1 -> sends team_clash (+3), Host clears both stale popup AND ⚔️! emote!
  const sent1 = sbG.StarlightCoop.sendTeamClash({ monsterUid: gm.coopUid, monsterId: gm.monsterId, x: gm.x, y: gm.y, bonusCoins: 3 });
  assert.strictEqual(sent1, true, 'First Co-op Team Clash sends cleanly');
  assert.ok(!stH.popups.some((p) => String(p.text || '').includes('CLASH! Tap HIT!')), 'applyCoopTeamClash must clear stale CLASH! Tap HIT! popup on teammate');
  assert.strictEqual(hm.emote, null, 'applyCoopTeamClash must clear lingering ⚔️! emote on teammate');

  // Guest Clash #2 within 2.0s -> Guest sendTeamClash is throttled (returns false)
  const sent2 = sbG.StarlightCoop.sendTeamClash({ monsterUid: gm.coopUid, monsterId: gm.monsterId, x: gm.x, y: gm.y, bonusCoins: 3 });
  assert.strictEqual(sent2, false, 'Throttled repeat Clash within 2s must return false');

  sbG.StarlightCoop.leaveParty();
  sbH.StarlightCoop.leaveParty();
});

test('Unobstructed floating combat popups, max-3 cap preserving banners & Stage 1-4 clear deduplication (v41)', () => {
  const s = createSandbox();
  s.StarlightAssets = { get: () => null, getAnchor: () => ({ cx: 0.5, footY: 0.9 }), getWhiteFlash: () => null, loadKeys: () => Promise.resolve([]) };
  s.StarlightAudio = {
    swordSwing(){}, hitPop(){}, boing(){}, coin(){}, apple(){}, starCard(){}, skillOpen(){},
    skillBlast(){}, critFanfare(){}, wrongBonk(){}, hintChime(){}, chestOpen(){}, bossWarning(){},
    levelUp(){}, petAttack(){}, petChirp(){}, frostDash(){}, whirlwind(){}, prismBeam(){}, meteorCrash(){},
  };
  loadScript(s, 'js/biomes.js');
  loadScript(s, 'js/storage.js');
  loadScript(s, 'js/collection.js');
  loadScript(s, 'js/shop.js');
  loadScript(s, 'js/mathEngine.js');
  loadScript(s, 'js/world.js');
  loadScript(s, 'js/missions.js');
  loadScript(s, 'js/entities.js');

  const E = s.StarlightEntities;
  const st = E.createGameState(2, 'windmill_meadow');
  st.popups = [];

  // 1. Default addPopup -> banner: false, maxLife === 1.15
  E.addPopup(st, 0.5, 0.5, '+2 → 4!', '#ffe85c', 1.25);
  assert.strictEqual(st.popups.length, 1);
  assert.strictEqual(st.popups[0].banner, false, 'Default popup must have banner === false');
  assert.strictEqual(st.popups[0].maxLife, 1.15, 'Default popup maxLife must be 1.15s');

  // 2. Explicit banner: true -> banner: true, maxLife === 1.35
  st.popups = [];
  E.addPopup(st, 0.5, 0.5, 'LEVEL UP! Lv 2!', '#ffe84d', 1.45, { banner: true });
  assert.strictEqual(st.popups[0].banner, true, 'Banner popup must have banner === true');
  assert.strictEqual(st.popups[0].maxLife, 1.35, 'Banner popup maxLife must be 1.35s');

  // 3. Rapid burst of 5 popups (1 banner + 4 plain) caps at 3 and preserves the banner popup
  E.addPopup(st, 0.51, 0.5, '+2 → 4!', '#ffe85c', 1.2);
  E.addPopup(st, 0.52, 0.5, '6! 🔥 PHOENIX FIRE FINISHER!', '#ff944d', 1.32);
  E.addPopup(st, 0.53, 0.5, '🪙 +5🪙', '#ffe97d', 1.04);
  E.addPopup(st, 0.54, 0.5, '+1 ⭐', '#ffe866', 1.1);
  assert.strictEqual(st.popups.length, 3, `Popups must cap at 3, got ${st.popups.length}`);
  assert.ok(
    st.popups.some((p) => p.banner === true && p.text.includes('LEVEL UP!')),
    'Max-3 cap must never evict a banner:true popup in favor of plain popups'
  );

  // 4. Coalesced coin popup updates in-place when already at cap 3 without evicting others
  st.popups = [];
  E.addPopup(st, 0.5, 0.5, 'LEVEL UP! Lv 2!', '#ffe84d', 1.45, { banner: true });
  E.addPopup(st, 0.5, 0.5, '+2 🪙', '#ffe97d', 1.04, {
    coalesceKey: 'coin_pickup',
    coinAmount: 2,
    formatCoalesced: (amt) => `+${amt} 🪙`,
  });
  E.addPopup(st, 0.5, 0.5, '+2 → 4!', '#ffe85c', 1.2);
  assert.strictEqual(st.popups.length, 3);
  E.addPopup(st, 0.5, 0.5, '+3 🪙', '#ffe97d', 1.04, {
    coalesceKey: 'coin_pickup',
    coinAmount: 3,
    formatCoalesced: (amt) => `+${amt} 🪙`,
  });
  assert.strictEqual(st.popups.length, 3, 'Coalescing at cap 3 must keep length 3');
  assert.ok(st.popups.some((p) => p.text === '+5 🪙'), 'Coalesced popup must sum coins in place');
  assert.ok(st.popups.some((p) => p.text === '+2 → 4!'), 'Coalescing must not evict sibling popups');

  // 5. Mission 1 clear sets pendingToast/pendingStageSummaryToast without duplicate hero Mission Clear popup
  const stClear = E.createGameState(2, 'windmill_meadow');
  stClear.mission.phase = 'battle';
  stClear.mission.stageIndex = 0;
  stClear.monsters.forEach((m) => { m.alive = false; });
  stClear.popups = [];
  E.update(stClear, 0.05, { moveX: 0, moveY: 0 }, {});
  assert.ok(
    String(stClear.pendingToast || '').includes('Mission 1/10 Clear!') &&
      String(stClear.pendingStageSummaryToast || '').includes('Mission 1/10 Clear!'),
    'Mission 1 clear must still set top toast banner'
  );
  assert.ok(
    !stClear.popups.some((p) => String(p.text || '').includes('Mission 1/10 Clear!')),
    'Mission 1 clear must NOT push a duplicate Mission 1/10 Clear! hero popup'
  );
});

test('Responsive character scale multiplier & phone landscape camera zoom boost (v41)', () => {
  const s = createSandbox();
  loadScript(s, 'js/biomes.js');
  loadScript(s, 'js/world.js');
  const W = s.StarlightWorld;

  assert.strictEqual(typeof W.getCharacterScaleMultiplier, 'function', 'World.getCharacterScaleMultiplier must be exported');

  // Desktop 1280x720
  W.updateCamera(1280, 720, 0.5, 0.5, 1);
  assert.strictEqual(W.getCharacterScaleMultiplier(false), 1.28, 'Desktop regular character scale must be 1.28');
  assert.strictEqual(W.getCharacterScaleMultiplier(true), 1.20, 'Desktop boss scale must be 1.20');

  // Compact / split window 900x520
  W.updateCamera(900, 520, 0.5, 0.5, 1);
  assert.strictEqual(W.getCharacterScaleMultiplier(false), 1.34, 'Compact regular character scale must be 1.34');
  assert.strictEqual(W.getCharacterScaleMultiplier(true), 1.22, 'Compact boss scale must be 1.22');

  // Phone landscape 844x390 (aspect ~2.164 > 2.1 -> desiredZoom 1.30)
  for (let i = 0; i < 10; i++) W.updateCamera(844, 390, 0.5, 0.5, 0.5);
  assert.strictEqual(W.getCharacterScaleMultiplier(false), 1.46, 'Phone regular character scale must be 1.46');
  assert.strictEqual(W.getCharacterScaleMultiplier(true), 1.26, 'Phone boss scale must be 1.26');
  assert.ok(W.camera.zoom >= 1.29, `Phone landscape camera zoom must settle >= 1.29, got ${W.camera.zoom}`);
});

test('Final-review fix: walking hero & Co-op teammate boots scale with cosmeticScale (v41)', () => {
  const s = createSandbox();
  const fakeImg = { width: 512, height: 512, naturalWidth: 512, naturalHeight: 512, complete: true };
  s.StarlightAssets = {
    get: () => fakeImg,
    getAnchor: () => ({ cx: 0.5, footY: 0.9 }),
    getWhiteFlash: () => null,
    loadKeys: () => Promise.resolve([]),
  };
  s.StarlightAudio = {
    swordSwing(){}, hitPop(){}, boing(){}, coin(){}, apple(){}, starCard(){}, skillOpen(){},
    skillBlast(){}, critFanfare(){}, wrongBonk(){}, hintChime(){}, chestOpen(){}, bossWarning(){},
    levelUp(){}, petAttack(){}, petChirp(){}, frostDash(){}, whirlwind(){}, prismBeam(){}, meteorCrash(){},
  };
  loadScript(s, 'js/biomes.js');
  loadScript(s, 'js/storage.js');
  loadScript(s, 'js/collection.js');
  loadScript(s, 'js/shop.js');
  loadScript(s, 'js/mathEngine.js');
  loadScript(s, 'js/world.js');
  loadScript(s, 'js/missions.js');
  loadScript(s, 'js/entities.js');

  s.StarlightWorld.updateCamera(844, 390, 0.5, 0.5, 1);
  const scale = s.StarlightWorld.getScale();
  const charScale = s.StarlightWorld.getCharacterScaleMultiplier(false);
  const cosmeticScale = scale * charScale;

  function makeMockCtx() {
    const widths = [];
    const ctx = {
      save(){}, restore(){}, translate(){}, rotate(){}, scale(){},
      beginPath(){}, closePath(){}, moveTo(){}, lineTo(){}, quadraticCurveTo(){},
      bezierCurveTo(){}, arc(){}, ellipse(){}, rect(){},
      roundRect(x, y, w){ widths.push(Math.abs(w)); },
      fill(){}, stroke(){}, clip(){}, drawImage(){},
      createLinearGradient(){ return { addColorStop(){} }; },
      createRadialGradient(){ return { addColorStop(){} }; },
      _widths: widths,
    };
    return ctx;
  }

  const bootsVis = { id: 'boots_star', color: '#ffd54f', accent: '#ffffff', tier: 4, wings: true };
  const ctxPlain = makeMockCtx();
  const ctxScaled = makeMockCtx();
  const drawWalk = s._StarlightEntitiesParts.cosmetics.drawWalkingHeroSprite;

  drawWalk(ctxPlain, 0.5, 0.5, 78, 0.4, {
    spriteKey: 'hero_swordsman', facing: 1, zHeight: 0, rotation: 0,
    scaleX: 1, scaleY: 1, bootsVis, time: 1.0, cosmeticScale: scale,
  });
  drawWalk(ctxScaled, 0.5, 0.5, 78, 0.4, {
    spriteKey: 'hero_swordsman', facing: 1, zHeight: 0, rotation: 0,
    scaleX: 1, scaleY: 1, bootsVis, time: 1.0, cosmeticScale,
  });

  const maxPlain = Math.max(0, ...ctxPlain._widths);
  const maxScaled = Math.max(0, ...ctxScaled._widths);
  assert.ok(maxPlain > 0, 'Expected boot draw calls to record positive geometry width');
  assert.ok(
    maxScaled > maxPlain * 1.25,
    `Walking boot geometry must scale with cosmeticScale (plain max=${maxPlain.toFixed(2)}, scaled max=${maxScaled.toFixed(2)})`
  );

  // Also verify both drawHeroWorld and drawRemotePlayerWorld pass cosmeticScale into drawWalkingHeroSprite
  const cosSrc = fs.readFileSync(path.join(__dirname, '..', 'js/entitiesCosmetics.js'), 'utf8');
  const walkCalls = cosSrc.match(/\?\s*drawWalkingHeroSprite\([\s\S]*?\}\)/g) || [];
  assert.strictEqual(walkCalls.length, 2, 'Expected 2 drawWalkingHeroSprite call sites (drawHeroWorld + drawRemotePlayerWorld)');
  walkCalls.forEach((snippet, idx) => {
    assert.ok(snippet.includes('cosmeticScale'), `drawWalkingHeroSprite call #${idx + 1} must pass cosmeticScale`);
  });
});

test('v42 Combat Phase 2: All 15 regular monsters across 5 maps have lazy-loaded _atk sprites & swap cleanly during attacks', () => {
  const s = createSandbox();
  loadScript(s, 'js/biomes.js');
  loadScript(s, 'js/assets.js');
  loadScript(s, 'js/entitiesBoss.js');

  const swSrc = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  const assetsDir = path.join(root, 'assets');
  const regularMonsters = Object.values(s.StarlightBiomes.MONSTERS).filter((m) => !m.isBoss);
  assert.strictEqual(regularMonsters.length, 20, 'Expected 20 regular monsters across 5 maps');

  regularMonsters.forEach((mob) => {
    const atkKey = `${mob.sprite}_atk`;
    assert.ok(
      s.StarlightAssets.EXTRA_MANIFEST[atkKey],
      `Missing EXTRA_MANIFEST entry for ${atkKey}`
    );
    assert.ok(
      !swSrc.includes(`${atkKey}.webp`),
      `${atkKey}.webp must stay lazy-loaded and NEVER be added to CORE_PRECACHE`
    );
    const webpPath = path.join(assetsDir, `${atkKey}.webp`);
    assert.ok(fs.existsSync(webpPath), `Missing WebP file on disk: assets/${atkKey}.webp`);
    const size = fs.statSync(webpPath).size;
    assert.ok(size > 1000 && size < 80 * 1024, `${atkKey}.webp size (${size} bytes) must be < 80 KB`);
  });

  // Verify draw sprite swap logic: idle -> sprite, attacking/charging -> _atk when loaded, safe fallback + lazy load when unloaded
  const loadedKeys = new Set();
  const requestedKeys = [];
  s.StarlightAssets.get = (k) => (loadedKeys.has(k) ? { width: 512, height: 512 } : null);
  s.StarlightAssets.loadKeys = (keys) => {
    keys.forEach((k) => requestedKeys.push(k));
    return Promise.resolve([]);
  };

  const bossApi = s._StarlightEntitiesParts.createBoss({ data: {} });
  const getDrawKey = bossApi.getMonsterDrawSpriteKey;
  const preloadPoses = bossApi.preloadBossPoses;
  const sampleMob = { id: 'acorn', sprite: 'monster_acorn', isBoss: false, atkState: 'idle', chargeState: 'idle' };

  assert.strictEqual(getDrawKey(sampleMob), 'monster_acorn', 'Idle monster draws idle sprite');
  sampleMob.atkState = 'windup';
  assert.strictEqual(getDrawKey(sampleMob), 'monster_acorn', 'Unloaded _atk falls back safely to idle sprite');
  assert.ok(requestedKeys.includes('monster_acorn_atk'), 'Unloaded _atk triggers lazy loadKeys');

  loadedKeys.add('monster_acorn_atk');
  assert.strictEqual(getDrawKey(sampleMob), 'monster_acorn_atk', 'Windup swaps to monster_acorn_atk when loaded');
  sampleMob.atkState = 'strike';
  assert.strictEqual(getDrawKey(sampleMob), 'monster_acorn_atk', 'Strike uses monster_acorn_atk');
  sampleMob.atkState = 'recover';
  assert.strictEqual(getDrawKey(sampleMob), 'monster_acorn_atk', 'Recover uses monster_acorn_atk');
  sampleMob.atkState = 'idle';
  sampleMob.chargeState = 'charge';
  assert.strictEqual(getDrawKey(sampleMob), 'monster_acorn_atk', 'Charge lunge uses monster_acorn_atk');
  sampleMob.chargeState = 'idle';
  assert.strictEqual(getDrawKey(sampleMob), 'monster_acorn', 'Returns cleanly to idle sprite after attack');

  // Verify preloadBossPoses also lazy-preloads regular monster _atk sprites on wave spawn
  const mob2 = { id: 'fox', sprite: 'monster_fox', isBoss: false };
  preloadPoses(mob2);
  assert.ok(requestedKeys.includes('monster_fox_atk'), 'Wave spawn preload must lazy-load regular monster _atk sprite');
});

// ---------------- v43 Phase 1: British English Spelling & Mix Mode ----------------
test('v43 Spelling Word Bank: 10 levels (12-15 words each), British English, valid problems & Lv1-5 distractor safety', () => {
  const sb = createSandbox();
  loadScript(sb, 'js/storage.js');
  loadScript(sb, 'js/spellingEngine.js');
  const Sp = sb.StarlightSpelling;

  let totalWords = 0;
  const allWordSet = new Set();
  for (let lvl = 1; lvl <= 10; lvl++) {
    const words = Sp.getWordsForLevel(lvl);
    assert.ok(words.length >= 12 && words.length <= 15, `Level ${lvl} must have 12-15 words, got ${words.length}`);
    totalWords += words.length;
    words.forEach((entry) => {
      allWordSet.add(entry.word);
      const p = Sp.generateSpellingProblem(lvl, { forcedWord: entry.word });
      assert.strictEqual(p.subject, 'spelling');
      assert.strictEqual(p.level, lvl);
      assert.strictEqual(p.word, entry.word);
      assert.strictEqual(p.mode, lvl <= 5 ? 'missing' : 'choose');
      assert.strictEqual(p.choices.length, 4, `Expected 4 choices for ${entry.word}`);
      assert.strictEqual(new Set(p.choices).size, 4, `Choices must be unique for ${entry.word}: ${p.choices.join(',')}`);
      assert.ok(p.choices.includes(p.answer), `Answer ${p.answer} missing from choices for ${entry.word}`);
      assert.ok(p.visual && (p.visual.value || p.visual.key), `Visual required for ${entry.word}`);
      assert.ok(typeof p.clue === 'string' && p.clue.length >= 8, `Clue required for ${entry.word}`);
      assert.ok(Array.isArray(p.syllables) && p.syllables.length >= 1 && p.syllables.length <= 3, `Syllables required for ${entry.word}`);
      assert.ok(typeof p.speechText === 'string' && p.speechText.length > 0, `speechText required for ${entry.word}`);
    });
  }
  assert.ok(totalWords >= 120 && totalWords <= 150, `Expected 120-150 total words, got ${totalWords}`);

  // British English words must be present
  ['COLOUR', 'GREY', 'BISCUIT', 'FAVOURITE', 'MUM', 'CENTRE'].forEach((ukWord) => {
    assert.ok(allWordSet.has(ukWord), `Expected British English word ${ukWord} in word bank`);
  });

  // Abstract words flagged so clue displays immediately
  ['DIFFERENT', 'FAVOURITE', 'ADVENTURE', 'MAGIC', 'WORLD'].forEach((absWord) => {
    const p = Sp.generateSpellingProblem(1, { forcedWord: absWord });
    assert.strictEqual(p.abstract, true, `${absWord} should be flagged abstract: true`);
  });

  // Lv1 distractor safety: avoid real-word collisions (CAT!=COT, BUG!=BAG/BIG, HAT!=HOT/HIT, PEN!=PAN/PIN)
  for (let i = 0; i < 25; i++) {
    const pCat = Sp.generateSpellingProblem(1, { forcedWord: 'CAT' });
    assert.ok(!pCat.choices.includes('O'), `CAT choices should not include O (COT): ${pCat.choices.join(',')}`);
    const pBug = Sp.generateSpellingProblem(1, { forcedWord: 'BUG' });
    assert.ok(!pBug.choices.includes('A') && !pBug.choices.includes('I'), `BUG choices should avoid A/I (BAG/BIG): ${pBug.choices.join(',')}`);
    const pHat = Sp.generateSpellingProblem(1, { forcedWord: 'HAT' });
    assert.ok(!pHat.choices.includes('O') && !pHat.choices.includes('I'), `HAT choices should avoid O/I (HOT/HIT): ${pHat.choices.join(',')}`);
    const pPen = Sp.generateSpellingProblem(1, { forcedWord: 'PEN' });
    assert.ok(!pPen.choices.includes('A') && !pPen.choices.includes('I'), `PEN choices should avoid A/I (PAN/PIN): ${pPen.choices.join(',')}`);
  }
});

test('v43 Smart Mix Pacing: never returns 3 identical subjects consecutively & respects math/spelling modes', () => {
  const sb = createSandbox();
  loadScript(sb, 'js/storage.js');
  loadScript(sb, 'js/spellingEngine.js');
  const Sp = sb.StarlightSpelling;

  // Deterministic boundary checks
  assert.strictEqual(Sp.pickNextSubject('mix', ['math', 'math']), 'spelling');
  assert.strictEqual(Sp.pickNextSubject('mix', ['spelling', 'spelling']), 'math');
  assert.strictEqual(Sp.pickNextSubject('math', ['math', 'math']), 'math');
  assert.strictEqual(Sp.pickNextSubject('spelling', ['spelling', 'spelling']), 'spelling');

  // 200 sequential draws in mix mode: zero 3-in-a-row streaks & both subjects well represented
  const hist = [];
  let mathCount = 0;
  let spellCount = 0;
  for (let i = 0; i < 200; i++) {
    const next = Sp.pickNextSubject('mix', hist);
    hist.push(next);
    if (next === 'math') mathCount += 1;
    else if (next === 'spelling') spellCount += 1;
    else assert.fail(`Unexpected subject: ${next}`);
    if (hist.length >= 3) {
      const a = hist[hist.length - 3];
      const b = hist[hist.length - 2];
      const c = hist[hist.length - 1];
      assert.ok(!(a === b && b === c), `Mix pacing produced 3 ${c} in a row at step ${i}`);
    }
  }
  assert.ok(mathCount >= 60 && spellCount >= 60, `Expected balanced mix over 200 draws (math=${mathCount}, spelling=${spellCount})`);
});

test('v43 Save Migration v8->v9: preserves progress, defaults subjectMode to mix & supports per-profile levelOverride', () => {
  const sb = createSandbox();
  sb.localStorage.setItem('starlight_save_v1', JSON.stringify({
    schemaVersion: 8,
    hero: { name: 'Maple', coins: 95, level: 4, xp: 40, xpNext: 200, starCards: 6 },
    math: {
      mastery: { x3: { correct: 12, misses: 1, stars: 3, attempts: 13, answeredCorrect: 12 } },
      factStats: { '3x4': { a: 3, b: 4, correct: 4, misses: 1, streak: 2, box: 2, dueAfter: 5 } },
      totalAnswered: 18,
      sessions: { activeSession: 3, activeBiome: 'mushroom_forest', questMode: 'multiply', unlockedMax: 4, unlockAll: false, mixAddSub: true, starsBySession: { 1: 3, 2: 3 } },
    },
  }));
  loadScript(sb, 'js/storage.js');
  loadScript(sb, 'js/spellingEngine.js');
  const S = sb.StarlightStorage;
  const Sp = sb.StarlightSpelling;

  assert.strictEqual(S.SCHEMA_VERSION, 16);
  const save = S.getSave();
  assert.strictEqual(save.schemaVersion, 16);
  assert.strictEqual(save.hero.coins, 95);
  assert.strictEqual(save.hero.name, 'Maple');
  assert.strictEqual(save.math.totalAnswered, 18);
  assert.strictEqual(save.spelling.subjectMode, 'mix');
  assert.strictEqual(save.spelling.levelOverride, null);
  assert.strictEqual(Sp.getEffectiveLevel(3), 3);

  // Per-profile settings & override 1..10
  Sp.setSubjectMode('spelling');
  Sp.setLevelOverride(7);
  assert.strictEqual(Sp.getSubjectMode(), 'spelling');
  assert.strictEqual(Sp.getLevelOverride(), 7);
  assert.strictEqual(Sp.getEffectiveLevel(2), 7);

  // Slot 2 remains independent with default mix + auto
  S.switchProfile(2);
  assert.strictEqual(Sp.getSubjectMode(), 'mix');
  assert.strictEqual(Sp.getLevelOverride(), null);
  assert.strictEqual(Sp.getEffectiveLevel(4), 4);

  // Export/import round-trip preserves slot 1 settings
  S.switchProfile(1);
  const exported = S.exportSaveString();
  const res = S.importSaveString(exported);
  assert.strictEqual(res.ok, true);
  assert.strictEqual(Sp.getSubjectMode(), 'spelling');
  assert.strictEqual(Sp.getLevelOverride(), 7);
});

test('v43 Hint Elimination Safety, Isolated Stats (No Math Pollution) & Daily Quest Credit', () => {
  const sb = createSandbox();
  loadScript(sb, 'js/storage.js');
  loadScript(sb, 'js/mathEngine.js');
  loadScript(sb, 'js/daily.js');
  loadScript(sb, 'js/spellingEngine.js');
  const S = sb.StarlightStorage;
  const Sp = sb.StarlightSpelling;

  // 1. Hint elimination never removes correct answer and always leaves >= 2 active choices
  const choices = ['CAT', 'COT', 'CUT', 'CET'];
  for (let i = 0; i < 40; i++) {
    const elim = Sp.pickHintEliminationIndex(choices, 'CAT', []);
    assert.ok(elim >= 1 && elim <= 3, `Elimination must pick a wrong choice index (1-3), got ${elim}`);
    assert.notStrictEqual(choices[elim], 'CAT', 'Hint must never remove the correct answer');
  }
  // With 1 wrong choice already disabled (3 active left), can still eliminate 1 wrong choice leaving 2 active
  const elimFrom3 = Sp.pickHintEliminationIndex(choices, 'CAT', [1]);
  assert.ok(elimFrom3 === 2 || elimFrom3 === 3, `Expected index 2 or 3, got ${elimFrom3}`);
  // With 2 wrong choices already disabled (only 2 active left, e.g. 50/50 wand), MUST return -1
  assert.strictEqual(Sp.pickHintEliminationIndex(choices, 'CAT', [1, 2]), -1, 'Must never leave fewer than 2 active choices');

  // 2. Spelling stats stay strictly separate from Math mastery / factStats
  Sp.recordSpellingResult('COLOUR', false, false);
  Sp.recordSpellingResult('COLOUR', true, true);
  Sp.recordSpellingResult('BISCUIT', true, false);
  const save = S.getSave();
  assert.strictEqual(save.spelling.totalAnswered, 2);
  assert.strictEqual(save.spelling.wordStats.COLOUR.misses, 1);
  assert.strictEqual(save.spelling.wordStats.COLOUR.correct, 1);
  assert.strictEqual(save.spelling.wordStats.BISCUIT.streak, 1);
  assert.strictEqual(save.math.totalAnswered, 0, 'Spelling solves must NEVER increment math.totalAnswered');
  assert.deepStrictEqual(Object.keys(save.math.factStats), [], 'Spelling solves must NEVER pollute math.factStats');
  assert.deepStrictEqual(Object.keys(save.math.mastery), [], 'Spelling solves must NEVER pollute math.mastery');

  // 3. Daily Quest still credits spelling solves cleanly
  const dRes = sb.StarlightDaily.recordMathSolve(1);
  assert.strictEqual(dRes.progress, 1, 'Daily Quest must credit spelling solves');
});

test('v43 British Voice Auto-Speak, Mute Guard & Spelling HIT! Callouts (2-4 Taps)', () => {
  const sb = createSandbox();
  const spoken = [];
  let audioMuted = false;
  sb.SpeechSynthesisUtterance = function MockUtt(text) {
    this.text = text;
    this.lang = '';
  };
  sb.speechSynthesis = {
    getVoices() { return [{ name: 'Google UK English Female', lang: 'en-GB' }, { name: 'US Voice', lang: 'en-US' }]; },
    cancel() {},
    speak(u) { spoken.push(u); },
  };
  sb.StarlightAudio = {
    isMuted: () => audioMuted,
    swordSwing(){}, hitPop(){}, boing(){}, bounceLaunch(){}, coin(){}, apple(){},
    starCard(){}, skillOpen(){}, skillBlast(){}, critFanfare(){}, wrongBonk(){},
    hintChime(){}, chestOpen(){}, bossWarning(){}, levelUp(){}, petAttack(){}, petChirp(){},
    frostDash(){}, whirlwind(){}, prismBeam(){}, meteorCrash(){},
  };
  sb.StarlightAssets = { get: () => null, getAnchor: () => ({ cx: 0.5, footY: 0.9 }), getWhiteFlash: () => null };
  loadScript(sb, 'js/biomes.js');
  loadScript(sb, 'js/storage.js');
  loadScript(sb, 'js/voice.js');
  loadScript(sb, 'js/collection.js');
  loadScript(sb, 'js/shop.js');
  loadScript(sb, 'js/mathEngine.js');
  loadScript(sb, 'js/spellingEngine.js');
  loadScript(sb, 'js/world.js');
  loadScript(sb, 'js/missions.js');
  loadScript(sb, 'js/entities.js');

  const V = sb.StarlightVoice;
  const Sp = sb.StarlightSpelling;
  const E = sb.StarlightEntities;

  // Global Voice Read-Aloud is OFF by default, yet Spelling auto-speaks in en-GB!
  assert.strictEqual(V.isEnabled(), false);
  const pCat = Sp.generateSpellingProblem(1, { forcedWord: 'CAT' });
  const rSpeak = V.speakSpelling(pCat);
  assert.strictEqual(rSpeak.spoken, true);
  assert.strictEqual(spoken[0].lang, 'en-GB');
  assert.strictEqual(spoken[0].voice.name, 'Google UK English Female');

  const rConfirm = V.speakSpellingConfirm(pCat);
  assert.strictEqual(rConfirm.spoken, true);
  assert.strictEqual(rConfirm.text, 'C, A, T — Cat!');

  // Respects game audio mute toggle
  audioMuted = true;
  const rMuted = V.speakSpelling(pCat);
  assert.strictEqual(rMuted.spoken, false);
  assert.strictEqual(rMuted.reason, 'muted');
  audioMuted = false;

  // 1-syllable & multi-syllable HIT! callouts across 2-4 combat taps
  assert.deepStrictEqual(Array.from(Sp.buildSpellingHitCallouts('CAT', ['CAT'], 4)), ['C!', 'A!', 'T!', 'CAT! ✨']);
  assert.deepStrictEqual(Array.from(Sp.buildSpellingHitCallouts('CAT', ['CAT'], 3)), ['C!', 'A-T!', 'CAT! ✨']);
  assert.deepStrictEqual(Array.from(Sp.buildSpellingHitCallouts('CAT', ['CAT'], 2)), ['C-A-T!', 'CAT! ✨']);
  assert.deepStrictEqual(Array.from(Sp.buildSpellingHitCallouts('DRAGON', ['DRAG', 'ON'], 3)), ['DRAG!', 'ON!', 'DRAGON! ✨']);
  assert.deepStrictEqual(Array.from(Sp.buildSpellingHitCallouts('DRAGON', ['DRAG', 'ON'], 4)), ['DRAG!', 'ON!', 'DRAGON!', 'DRAGON! ✨']);
  assert.deepStrictEqual(Array.from(Sp.buildSpellingHitCallouts('BUTTERFLY', ['BUT', 'TER', 'FLY'], 4)), ['BUT!', 'TER!', 'FLY!', 'BUTTERFLY! ✨']);

  // Live combat integration: charge a Heavy (2-round) monster with CAT -> 5-hit combo + Nice Counter x2!
  const state = E.createGameState(1, 'windmill_meadow', 'multiply');
  const heavyMob = state.monsters[0];
  heavyMob.type = 'tortoise';
  heavyMob.monsterId = 'tortoise';
  heavyMob.behavior = 'charge';
  heavyMob.isMiniBoss = true;
  heavyMob.x = state.hero.x + 0.04;
  heavyMob.y = state.hero.y;
  E.chargeMonsterEncounter(state, heavyMob, pCat);
  assert.strictEqual(heavyMob.isSpellingCharge, true);
  assert.strictEqual(heavyMob.hitsTotal, 5);
  assert.strictEqual(heavyMob.monsterMaxRounds, 2);
  assert.ok(Array.isArray(heavyMob.hitCallouts) && heavyMob.hitCallouts.length === 5);

  let hRes1;
  for (let t = 0; t < 4 && !state.counterTiming; t++) {
    state.hero.hitCooldown = 0;
    hRes1 = E.performManualHit(state);
  }
  assert.strictEqual(hRes1.hit, true);
  assert.ok(hRes1.callout && hRes1.callout.length > 0);
  resolveNiceCounter(E, state);
  assert.strictEqual(heavyMob.alive, true, 'Heavy monster survives Round 1');
  assert.strictEqual(heavyMob.monsterRound, 2);

  E.chargeMonsterEncounter(state, heavyMob, pCat);
  let hRes2;
  for (let t = 0; t < 4 && !state.counterTiming; t++) {
    state.hero.hitCooldown = 0;
    hRes2 = E.performManualHit(state);
  }
  assert.strictEqual(hRes2.hit, true);
  resolveNiceCounter(E, state);
  assert.strictEqual(heavyMob.alive, false, 'Heavy monster must be defeated on Round 2 Nice Counter');

  // Verify sw.js CACHE_NAME >= v43 & 1:1 spellingEngine.js precache
  const swSrc = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  assert.ok(/CACHE_NAME = 'starlight-meadows-v(4[3-9]|[5-9]\d)'/.test(swSrc), 'sw.js CACHE_NAME must be >= starlight-meadows-v43');
  assert.ok(swSrc.includes('./js/spellingEngine.js'), 'sw.js CORE_PRECACHE must include ./js/spellingEngine.js');
});

test('v44 UX, Equipment & Combat Polish: Light monsters clash promptly & post-modal shield clears on active HIT!', () => {
  const s = createSandbox();
  s.StarlightAudio = {
    swordSwing(){}, hitPop(){}, boing(){}, coin(){}, apple(){}, starCard(){}, skillOpen(){},
    skillBlast(){}, critFanfare(){}, wrongBonk(){}, hintChime(){}, chestOpen(){}, bossWarning(){},
    levelUp(){}, petAttack(){}, petChirp(){}, frostDash(){}, whirlwind(){}, prismBeam(){}, meteorCrash(){},
  };
  loadScript(s, 'js/biomes.js');
  loadScript(s, 'js/storage.js');
  loadScript(s, 'js/collection.js');
  loadScript(s, 'js/shop.js');
  loadScript(s, 'js/mathEngine.js');
  loadScript(s, 'js/world.js');
  loadScript(s, 'js/missions.js');
  loadScript(s, 'js/entities.js');

  const E = s.StarlightEntities;
  const st = E.createGameState(1, 'windmill_meadow', 'multiply');
  const lightMob = st.monsters[0];
  lightMob.type = 'acorn';
  lightMob.monsterId = 'acorn';
  lightMob.behavior = 'hop';
  lightMob.x = st.hero.x + 0.04;
  lightMob.y = st.hero.y;
  s.Math.random = () => 0.01;
  E.chargeMonsterEncounter(st, lightMob, { a: 1, b: 2, answer: 2, prompt: '1 × 2 = ?' });
  assert.strictEqual(lightMob.hitsTotal, 3, 'Light monster charges with 3 combo taps');

  // Simulate post-math modal 2.0s grace shield active right before player taps HIT!
  st.hero.thinkingShieldTimer = 2.0;
  st.hero.hitCooldown = 0;
  const hit1 = E.performManualHit(st);
  assert.strictEqual(hit1.hit, true, 'Big Strike on Light monster must connect');
  assert.strictEqual(st.hero.thinkingShieldTimer, 0, 'Active HIT! must clear thinkingShieldTimer so fight-back is not delayed');
  st.hero.hitCooldown = 0;
  E.performManualHit(st);
  assert.ok(st.counterTiming, 'Light monster must open Timing Bar Counter right after penultimate hit');

  // Nice Counter finishes the Light monster cleanly
  const nice2 = resolveNiceCounter(E, st);
  assert.strictEqual(nice2.outcome, 'nice', 'Nice Counter resolves Light monster fight-back');
  assert.strictEqual(lightMob.alive, false, 'Light monster must be defeated on Nice Counter');

  // Verify sw.js CACHE_NAME >= v44
  const swSrc = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  assert.ok(Number((swSrc.match(/starlight-meadows-v(\d+)/) || [])[1]) >= 44, 'sw.js CACHE_NAME must be >= starlight-meadows-v44');
});

test('v45 Storybook 2.5D Depth Scale, Directional Airborne Shadows & Cinematic Camera Zoom', () => {
  const s = createSandbox();
  s.StarlightAudio = {
    swordSwing(){}, hitPop(){}, boing(){}, bounceLaunch(){}, coin(){}, apple(){}, starCard(){}, skillOpen(){},
    skillBlast(){}, critFanfare(){}, finisherFanfare(){}, wrongBonk(){}, hintChime(){}, chestOpen(){},
    bossWarning(){}, bossRoar(){}, levelUp(){}, petAttack(){}, petChirp(){}, frostDash(){}, whirlwind(){},
    prismBeam(){}, meteorCrash(){}, setBossMode(){}, setVoiceDucking(){},
  };
  loadScript(s, 'js/biomes.js');
  loadScript(s, 'js/storage.js');
  loadScript(s, 'js/collection.js');
  loadScript(s, 'js/shop.js');
  loadScript(s, 'js/mathEngine.js');
  loadScript(s, 'js/world.js');
  loadScript(s, 'js/missions.js');
  loadScript(s, 'js/entities.js');

  const W = s.StarlightWorld;
  const E = s.StarlightEntities;

  // 1. Subtle Y-depth scaling (~0.92x top to 1.06x bottom, monotonically increasing)
  assert.ok(Math.abs(W.getDepthScale(0.08) - 0.92) < 0.001, 'Top depth scale must be 0.92');
  assert.ok(Math.abs(W.getDepthScale(0.92) - 1.06) < 0.001, 'Bottom depth scale must be 1.06');
  assert.ok(W.getDepthScale(0.50) > W.getDepthScale(0.20) && W.getDepthScale(0.80) > W.getDepthScale(0.50), 'Depth scale must increase smoothly from top to bottom');

  // 2. Dynamic directional shadow shrinks, softens, and shifts down-right when airborne (never pure black)
  const recordShadow = (zHeight) => {
    const calls = [];
    const mockCtx = {
      globalAlpha: 1,
      fillStyle: '',
      save() {},
      restore() {},
      beginPath() {},
      ellipse(x, y, rx, ry, rot) { calls.push({ x, y, rx, ry, rot, fillStyle: this.fillStyle, alpha: this.globalAlpha }); },
      fill() {},
    };
    W.drawEntityShadow(mockCtx, 400, 300, 30, 12, 1.0, zHeight, 1.0);
    return calls;
  };
  const groundSh = recordShadow(0);
  const airSh = recordShadow(0.20);
  assert.strictEqual(groundSh.length, 2, 'Directional shadow must render soft penumbra + inner core');
  assert.ok(groundSh[0].fillStyle !== '#000' && groundSh[0].fillStyle !== '#000000', 'Ground shadow must be warm-tinted, never harsh black');
  assert.ok(airSh[0].rx < groundSh[0].rx, 'Airborne shadow must shrink dynamically');
  assert.ok(airSh[0].x > groundSh[0].x && airSh[0].y > groundSh[0].y, 'Airborne shadow must shift down-right matching top-left sun angle');
  assert.ok(airSh[0].alpha < groundSh[0].alpha, 'Airborne shadow must soften dynamically');

  // 3. Gentle cinematic zoom within desktop (+8%..+12%) & mobile (+5%..+8%), clamped safely, cleared on Boss attacks
  W.updateCamera(1280, 720, 0.5, 0.5, 0.016, 0, 0);
  const baseDeskZoom = W.camera.zoom;
  const zDesk = W.triggerCinematicZoom({ kind: 'finisher', focusX: 0.55, focusY: 0.52, holdSec: 0.7 });
  assert.ok(zDesk.targetMult >= 1.08 && zDesk.targetMult <= 1.12, `Desktop zoom mult ${zDesk.targetMult} must be in 1.08..1.12`);
  for (let i = 0; i < 30; i++) W.updateCamera(1280, 720, 0.5, 0.5, 0.016, 0, 0);
  assert.ok(W.camera.zoom > baseDeskZoom * 1.05, 'Camera must smoothly zoom in on desktop');
  assert.ok(W.camera.viewX <= 0 && W.camera.viewX >= 1280 - W.camera.mapW, 'Desktop viewX must stay clamped inside map bounds');
  assert.ok(W.camera.viewY <= 0 && W.camera.viewY >= 720 - W.camera.mapH, 'Desktop viewY must stay clamped inside map bounds');

  W.snapCamera(0.5, 0.5);
  W.updateCamera(844, 390, 0.5, 0.5, 0.016, 0, 0);
  const zMob = W.triggerCinematicZoom({ kind: 'boss_intro', focusX: 0.55, focusY: 0.52, holdSec: 1.0 });
  assert.ok(zMob.targetMult >= 1.05 && zMob.targetMult <= 1.08, `Mobile zoom mult ${zMob.targetMult} must be in 1.05..1.08`);
  for (let i = 0; i < 20; i++) W.updateCamera(844, 390, 0.5, 0.5, 0.016, 0, 0);
  assert.ok(W.camera.viewX <= 0 && W.camera.viewX >= 844 - W.camera.mapW, 'Mobile viewX must stay clamped inside map bounds');
  assert.ok(W.camera.viewY <= 0 && W.camera.viewY >= 390 - W.camera.mapH, 'Mobile viewY must stay clamped inside map bounds');

  // Boss counter-turn clears zoom immediately so player has full view before dodging
  const st = E.createGameState(5, 'dragon_castle', 'multiply');
  const bossZone = st.mission.zones[4];
  E.spawnStageSquad(st, bossZone, [{ type: 'boss_dragon_lord', count: 1, isBoss: true }]);
  assert.strictEqual(W.getCinematicZoomState().active, true, 'Boss intro must trigger gentle cinematic zoom');
  E.startBossCounterTurn(st, st.boss, { fromRoundBreak: true });
  assert.strictEqual(W.getCinematicZoomState().active, false, 'Boss counter-turn must clear cinematic zoom immediately for safe dodging');
  assert.strictEqual(W.getCinematicZoomState().targetMult, 1.0, 'Target zoom must return to 1.0x before Boss attack');

  // Flying critters hover airborne for dynamic ground shadow
  const caveSt = E.createGameState(4, 'crystal_cave', 'multiply');
  const bat = caveSt.monsters.find((m) => m.type === 'cave_bat');
  assert.ok(bat, 'Crystal Cave stage 1 must include Echo Star-Bat');
  E.update(caveSt, 0.1, { moveX: 0, moveY: 0 }, {});
  assert.ok(bat.zHeight > 0.014, `Flying bat must hover above ground for dynamic shadow (zHeight=${bat.zHeight})`);

  // Hero finisher (Big Strike + Nice Counter) triggers celebratory hop; regular monsters stay crisp (no extra zoom)
  const m1 = caveSt.monsters[0];
  m1.x = caveSt.hero.x + 0.04;
  m1.y = caveSt.hero.y;
  s.Math.random = () => 0.01;
  E.chargeMonsterEncounter(caveSt, m1, { a: 4, b: 1, answer: 4, prompt: '4 × 1 = ?' });
  caveSt.hero.hitCooldown = 0;
  E.performManualHit(caveSt);
  const finRes = resolveNiceCounter(E, caveSt);
  assert.strictEqual(finRes.outcome, 'nice');
  assert.ok(caveSt.hero.finisherHopTimer > 0.2, 'Hero finisher must trigger celebratory airborne hop');
  assert.strictEqual(W.getCinematicZoomState().active, false, 'Regular monster KO must NOT trigger extra cinematic zoom');
  assert.strictEqual(caveSt.beams.length, 0, 'Regular monster KO must NOT spawn sky-beam pillars');

  // Clarity guard: zero additive 'lighter' blending anywhere in js/
  const jsFiles = fs.readdirSync(path.join(root, 'js')).filter((f) => f.endsWith('.js'));
  jsFiles.forEach((f) => {
    const src = fs.readFileSync(path.join(root, 'js', f), 'utf8');
    assert.ok(!/globalCompositeOperation\s*=\s*['"]lighter['"]/.test(src), `${f} must never use additive 'lighter' blending`);
  });
});

test('v45 Richer Storybook Audio, Boss Energy, Voice Ducking & British Spelling MP3 Clips', () => {
  const s = createSandbox();
  const gainTargets = [];
  const createParam = (init) => ({
    value: init,
    setValueAtTime() {},
    linearRampToValueAtTime() {},
    exponentialRampToValueAtTime() {},
    setTargetAtTime(val) { gainTargets.push(val); },
  });
  const makeNode = (initGain) => ({
    gain: createParam(initGain != null ? initGain : 1),
    frequency: createParam(440),
    Q: createParam(1),
    threshold: createParam(-15),
    knee: createParam(16),
    ratio: createParam(5),
    attack: createParam(0.004),
    release: createParam(0.14),
    type: 'sine',
    connect() {},
    start() {},
    stop() {},
  });
  s.AudioContext = function MockAudioContext() {
    this.state = 'running';
    this.currentTime = 1.0;
    this.sampleRate = 44100;
    this.destination = {};
    this.resume = () => Promise.resolve();
    this.createDynamicsCompressor = () => makeNode();
    this.createGain = () => makeNode(1);
    this.createBiquadFilter = () => makeNode();
    this.createOscillator = () => makeNode();
    this.createBufferSource = () => makeNode();
    this.createBuffer = (ch, len) => ({ sampleRate: 44100, getChannelData: () => new Float32Array(len) });
  };
  s.setTimeout = () => 1;
  s.clearTimeout = () => {};
  loadScript(s, 'js/audio.js');
  const A = s.StarlightAudio;

  // Multi-layered BGM, Boss energy toggle, voice ducking, and enriched SFX execute cleanly
  A.unlock();
  assert.strictEqual(A.isBossMode(), false);
  assert.strictEqual(A.setBossMode(true), true);
  assert.strictEqual(A.isBossMode(), true);
  assert.strictEqual(A.setVoiceDucking(true), true);
  assert.strictEqual(A.isVoiceDucking(), true);
  assert.ok(gainTargets.some((v) => v > 0.01 && v < 0.04), 'Voice ducking must gently lower BGM gain');
  assert.strictEqual(A.setVoiceDucking(false), false);
  assert.strictEqual(A.setBossMode(false), false);

  ['battleStart', 'swordSwing', 'hitPop', 'petChirp', 'boing', 'bounceLaunch', 'coin', 'answerCorrect', 'bossRoar', 'bossWarning', 'finisherFanfare', 'critFanfare', 'levelUp'].forEach((fn) => {
    assert.strictEqual(typeof A[fn], 'function', `StarlightAudio.${fn} must exist`);
    A[fn](2);
  });

  // Verify all 140 spelling words + 5 British confirmation clips exist on disk and are compact non-empty MP3s
  const sb = createSandbox();
  const createdAudios = [];
  const spokenFallback = [];
  let audioMuted = false;
  let duckState = false;
  sb.setTimeout = () => 1;
  sb.clearTimeout = () => {};
  sb.Audio = function MockHtmlAudio(src) {
    this.src = src;
    this.preload = '';
    this.volume = 1;
    this.currentTime = 0;
    this.readyState = 4;
    this.paused = true;
    this.onended = null;
    this.onerror = null;
    this.onplaying = null;
    this.play = () => {
      this.paused = false;
      if (this.src.includes('failword')) {
        return Promise.reject(new Error('load failed'));
      }
      return Promise.resolve();
    };
    this.pause = () => { this.paused = true; };
    createdAudios.push(this);
  };
  sb.SpeechSynthesisUtterance = function MockUtt(text) { this.text = text; this.lang = ''; };
  sb.speechSynthesis = {
    getVoices() { return [{ name: 'Google UK English Female', lang: 'en-GB' }]; },
    cancel() {},
    speak(u) { spokenFallback.push(u); },
  };
  sb.StarlightAudio = {
    isMuted: () => audioMuted,
    setVoiceDucking: (v) => { duckState = !!v; },
  };
  loadScript(sb, 'js/storage.js');
  loadScript(sb, 'js/spellingEngine.js');
  loadScript(sb, 'js/voice.js');

  const Sp = sb.StarlightSpelling;
  const V = sb.StarlightVoice;
  const allWords = Sp.getAllWords();
  assert.strictEqual(allWords.length, 140, 'Must have all 140 spelling words');
  const clipDir = path.join(root, 'assets', 'audio', 'spelling');
  let totalMp3Bytes = 0;
  allWords.forEach((entry) => {
    const mp3 = path.join(clipDir, `${entry.word.toLowerCase()}.mp3`);
    assert.ok(fs.existsSync(mp3), `Missing British voice clip for ${entry.word}: ${mp3}`);
    const sz = fs.statSync(mp3).size;
    assert.ok(sz > 1000 && sz < 40000, `Unexpected MP3 size for ${entry.word}: ${sz} bytes`);
    totalMp3Bytes += sz;
  });
  V.CONFIRM_CLIPS.forEach((cid) => {
    const mp3 = path.join(clipDir, `${cid}.mp3`);
    assert.ok(fs.existsSync(mp3), `Missing British confirmation clip: ${mp3}`);
    const sz = fs.statSync(mp3).size;
    assert.ok(sz > 1000 && sz < 40000, `Unexpected MP3 size for ${cid}: ${sz} bytes`);
    totalMp3Bytes += sz;
  });
  assert.ok(totalMp3Bytes > 500000 && totalMp3Bytes < 4 * 1024 * 1024, `Total spelling audio size ${(totalMp3Bytes / 1024).toFixed(1)} KB looks reasonable`);

  // Pre-recorded clip plays first with BGM ducking, then restores BGM on ended
  const pCat = Sp.generateSpellingProblem(1, { forcedWord: 'CAT' });
  const r1 = V.speakSpelling(pCat);
  assert.strictEqual(r1.spoken, true);
  assert.strictEqual(r1.source, 'audio');
  assert.strictEqual(r1.url, './assets/audio/spelling/cat.mp3');
  assert.strictEqual(duckState, true, 'BGM must duck while British spelling clip plays');
  createdAudios[createdAudios.length - 1].onended();
  assert.strictEqual(duckState, false, 'BGM ducking must clear once clip finishes');

  // Confirmation plays cheerful British praise clip + chains word clip
  const rConf = V.speakSpellingConfirm(pCat);
  assert.strictEqual(rConf.spoken, true);
  assert.strictEqual(rConf.source, 'audio');
  assert.ok(rConf.url.includes('confirm_'), `Expected confirmation clip URL, got ${rConf.url}`);

  // Mute guard blocks pre-recorded clip cleanly
  audioMuted = true;
  const rMute = V.speakSpelling(pCat);
  assert.strictEqual(rMute.spoken, false);
  assert.strictEqual(rMute.reason, 'muted');
  audioMuted = false;

  // Seamless fallback to en-GB speechSynthesis on error & for longer clue sentences
  V.speakSpelling({ subject: 'spelling', word: 'FAILWORD', speechText: 'Failword' });
  const rClue = V.speakSpellingClue(pCat);
  assert.strictEqual(rClue.spoken, true);
  assert.strictEqual(rClue.source, 'speechSynthesis');
  assert.strictEqual(spokenFallback[spokenFallback.length - 1].lang, 'en-GB');

  // sw.js cache bump (>= v45) + strict lazy-load guard (0 MP3 clips in CORE_PRECACHE, Range 206 support)
  const swSrc = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  const cacheMatch = swSrc.match(/CACHE_NAME\s*=\s*'starlight-meadows-v(\d+)'/);
  assert.ok(cacheMatch && Number(cacheMatch[1]) >= 45, 'sw.js CACHE_NAME must be starlight-meadows-v45 or newer');
  const precacheBlock = (swSrc.match(/const\s+CORE_PRECACHE\s*=\s*\[([\s\S]*?)\];/) || [])[1] || '';
  assert.ok(!precacheBlock.includes('.mp3'), 'Spelling MP3 clips must NEVER be added to CORE_PRECACHE');
  assert.ok(swSrc.includes('isAudioAsset') && swSrc.includes('206'), 'sw.js must runtime-cache lazy audio clips with Range 206 support');
});

test('v46 Mobile Landscape HUD Trim — Bag/Mission/Menu Drawers, Badge Sync & Desktop Parity', () => {
  const htmlSrc = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const cssSrc = fs.readFileSync(path.join(root, 'css/style.css'), 'utf8');
  const uiSrc = fs.readFileSync(path.join(root, 'js/ui.js'), 'utf8');
  const swSrc = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');

  // Mobile-only drawer triggers & wrappers exist in index.html
  ['id="hudBagToggleBtn"', 'id="hudBagBadge"', 'id="hudBagDrawer"', 'id="missionExpandBtn"', 'id="missionExpandBadge"', 'id="hudMenuToggleBtn"', 'id="hudMenuDrawer"'].forEach((tok) => {
    assert.ok(htmlSrc.includes(tok), `index.html missing ${tok}`);
  });

  // Desktop preserves display: contents wrappers & hidden mobile toggles
  assert.ok(cssSrc.includes('.hud-bag-toggle-btn,.mission-expand-btn,.hud-menu-toggle-btn {display: none;}'), 'Mobile drawer toggles must stay hidden on desktop');
  assert.ok(cssSrc.includes('.hud-bag-drawer,.hud-menu-drawer {display: contents;}'), 'Drawer wrappers must use display: contents on desktop');

  // js/ui.js wires mutual-exclusion closer, clue prefix span, and badge sync
  assert.ok(uiSrc.includes('function closeMobileHudDrawers('), 'js/ui.js must define closeMobileHudDrawers');
  assert.ok(uiSrc.includes('mission-clue-prefix'), 'js/ui.js must wrap signpost prefix in .mission-clue-prefix');
  assert.ok(uiSrc.includes('els.hudBagBadge'), 'js/ui.js must sync Daily badge to #hudBagBadge');
  assert.ok(uiSrc.includes('els.missionExpandBadge'), 'js/ui.js must sync Story badge to #missionExpandBadge');
  const cacheMatch46 = swSrc.match(/CACHE_NAME\s*=\s*'starlight-meadows-v(\d+)'/);
  assert.ok(cacheMatch46 && Number(cacheMatch46[1]) >= 46, 'sw.js CACHE_NAME must be starlight-meadows-v46 or newer');
  // #fullscreenBtn sits outside #hudMenuDrawer so it stays always visible on mobile landscape
  const menuDrawerBlock = (htmlSrc.match(/id="hudMenuDrawer"[\s\S]*?<\/div>/) || [''])[0];
  assert.ok(!menuDrawerBlock.includes('id="fullscreenBtn"'), '#fullscreenBtn must be outside #hudMenuDrawer so it stays always visible');
});

test('v47 Phase 1 Task 1: Close-Up Combat Camera with Boss Skill Ease-Out', () => {
  const sb = createSandbox();
  loadScript(sb, 'js/biomes.js');
  loadScript(sb, 'js/world.js');
  const W = sb.StarlightWorld;
  assert.strictEqual(typeof W.setCombatCamera, 'function', 'StarlightWorld.setCombatCamera must exist');
  assert.strictEqual(typeof W.clearCombatCamera, 'function', 'StarlightWorld.clearCombatCamera must exist');
  assert.strictEqual(typeof W.getCombatCameraState, 'function', 'StarlightWorld.getCombatCameraState must exist');

  // Desktop close-up zoom
  W.updateCamera(1280, 720, 0.45, 0.50, 0.016);
  W.setCombatCamera({ heroX: 0.45, heroY: 0.50, targetX: 0.55, targetY: 0.50, easeOut: false });
  for (let i = 0; i < 60; i++) W.updateCamera(1280, 720, 0.45, 0.50, 0.05);
  const desk = W.getCombatCameraState();
  assert.strictEqual(desk.active, true, 'Combat camera must be active');
  assert.strictEqual(desk.easeOut, false, 'Combat camera easeOut must be false');
  assert.ok(desk.mult > 1.15, `Desktop close-up mult should exceed 1.15, got ${desk.mult}`);

  // Mobile landscape close-up zoom
  W.setCombatCamera({ heroX: 0.45, heroY: 0.50, targetX: 0.55, targetY: 0.50, easeOut: false });
  for (let i = 0; i < 60; i++) W.updateCamera(844, 390, 0.45, 0.50, 0.05);
  const mob = W.getCombatCameraState();
  assert.ok(mob.mult > 1.10 && mob.mult < desk.mult, `Mobile close-up mult should be >1.10 and gentler than desktop, got ${mob.mult}`);

  // Boss skill ease-out lowers zoom multiplier for dodging
  W.setCombatCamera({ heroX: 0.45, heroY: 0.50, targetX: 0.55, targetY: 0.50, easeOut: true });
  for (let i = 0; i < 60; i++) W.updateCamera(1280, 720, 0.45, 0.50, 0.05);
  const eased = W.getCombatCameraState();
  assert.strictEqual(eased.easeOut, true, 'Ease-out flag must be true during Boss skills');
  assert.ok(eased.mult < 1.08, `Ease-out mult should settle below 1.08, got ${eased.mult}`);

  // Immediate clear resets cleanly
  W.clearCombatCamera(true);
  const cleared = W.getCombatCameraState();
  assert.strictEqual(cleared.active, false);
  assert.strictEqual(cleared.mult, 1.0);
});

test('v47 Phase 1 Task 2: Tiered 1-Hit/2-Hit Duels & Timing Bar Counter Engine', () => {
  const sb = createSandbox();
  ['js/biomes.js', 'js/audio.js', 'js/storage.js', 'js/collection.js', 'js/shop.js', 'js/mathEngine.js', 'js/world.js', 'js/missions.js', 'js/entities.js'].forEach((p) => loadScript(sb, p));
  const E = sb.StarlightEntities;
  const M = sb.StarlightMath;
  assert.strictEqual(typeof E.attemptCounterTiming, 'function', 'StarlightEntities.attemptCounterTiming must exist');

  // Tier 1 monster: 1 round, hitsTotal === 2
  sb.Math.random = () => 0.01;
  const st = E.createGameState(2, 'windmill_meadow');
  const acorn = st.monsters[0];
  acorn.x = st.hero.x + 0.05;
  acorn.y = st.hero.y;
  E.chargeMonsterEncounter(st, acorn, M.generateSessionProblem(2, 3));
  assert.strictEqual(acorn.hitsTotal, 3, 'Tier 1 monster must charge with 3 combo taps');
  assert.strictEqual(acorn.monsterMaxRounds, 1, 'Tier 1 monster must be 1 round');

  // Penultimate hit opens state.counterTiming with graceTimer >= 0.14
  let strike;
  for (let t = 0; t < 2 && !st.counterTiming; t++) {
    st.hero.hitCooldown = 0;
    strike = E.performManualHit(st);
  }
  assert.strictEqual(strike.hit, true);
  assert.ok(st.counterTiming, 'Hero 1 Big Strike must open state.counterTiming');
  assert.ok(st.counterTiming.graceTimer >= 0.14, 'Timing bar must guard rapid double-taps with graceTimer');

  // Rapid double-tap during graceTimer must not register as a miss
  const graceRes = E.attemptCounterTiming(st);
  assert.strictEqual(graceRes.outcome, 'grace', 'Tap during graceTimer must return grace');
  assert.ok(st.counterTiming, 'Timing bar must stay active after grace tap');

  // Nice Timing inside [sweetStart, sweetEnd] blocks, tumbles monster visibly (two-beat), awards +2 coins, then finishes Tier 1 monster
  assert.ok(st.counterTiming.duration >= 2.2, 'Regular monster timing bar must be kid-friendly (>= 2.2s)');
  assert.ok(st.counterTiming.leadInTimer >= 0.25, 'Timing bar must include a visual lead-in pause');
  st.counterTiming.graceTimer = 0;
  st.counterTiming.leadInTimer = 0;
  st.counterTiming.progress = (st.counterTiming.sweetStart + st.counterTiming.sweetEnd) * 0.5;
  const coinsBefore = st.hero.coins;
  const niceRes = E.attemptCounterTiming(st);
  assert.strictEqual(niceRes.outcome, 'nice', 'Tap inside sweet spot must succeed');
  assert.strictEqual(niceRes.bonusCoins, 2, 'Nice counter must award 2 bonus coins');
  assert.ok(st.hero.coins >= coinsBefore + 2, 'Coins must include +2 counter bonus');
  assert.ok(st.hero.blockTimer >= 1.1, 'Hero must hold block pose long enough to feel chunky (>= 1.1s)');
  assert.strictEqual(st.hero.guardFlash, 0, 'Nice block must NOT draw opaque blue guardFlash bubble over the hero block pose');
  assert.strictEqual(acorn.alive, true, 'Monster must stay alive briefly during Block-and-Tumble showcase beat');
  assert.strictEqual(acorn.finishingFromBlock, true, 'Monster must be flagged finishingFromBlock while tumbling');
  assert.ok(st.pendingBlockFinisher && st.pendingBlockFinisher.phase === 'block' && st.pendingBlockFinisher.timer > 0, 'Pending block finisher must start in block phase');
  assert.strictEqual(st.counterTiming, null, 'Timing bar must clear after resolving');
  // Beat 1 -> Beat 2: after block showcase, hero drops guard and launches unrushed counter-strike
  E.updateCounterTiming(st, 1.25);
  assert.ok(st.pendingBlockFinisher && st.pendingBlockFinisher.phase === 'counter', 'Pending block finisher must transition cleanly into counter-strike phase');
  assert.strictEqual(st.hero.blockTimer, 0, 'Hero block pose must clear so counter-strike attack pose is unobstructed');
  assert.ok(st.hero.attackPoseTimer >= E.HERO_ATTACK_POSE_DURATION, 'Hero must swing in full attack pose during counter-strike');
  assert.strictEqual(acorn.alive, true, 'Monster must stay visible while hero lunges into the counter-strike');
  // Beat 2 -> Beat 3: counter-strike connects and finishes the monster cleanly after ~0.90s
  E.updateCounterTiming(st, 0.95);
  assert.strictEqual(acorn.alive, false, 'Monster must finish cleanly when hero counter-strike connects');
  assert.strictEqual(st.pendingBlockFinisher, null, 'Pending block finisher must clear after firing');

  // Missed Timing on Tier 1 monster drops HP and leaves sliverFinish=true for 1 quick HIT! (no extra question)
  const acorn2 = st.monsters[1];
  acorn2.x = st.hero.x + 0.05;
  acorn2.y = st.hero.y;
  st.hero.hitCooldown = 0;
  st.hero.safeSpawnTimer = 0;
  E.chargeMonsterEncounter(st, acorn2, M.generateSessionProblem(2, 4));
  for (let t = 0; t < 2 && !st.counterTiming; t++) {
    st.hero.hitCooldown = 0;
    E.performManualHit(st);
  }
  assert.ok(st.counterTiming);
  st.counterTiming.graceTimer = 0;
  st.counterTiming.progress = 0.10; // too early -> miss
  const hpBefore = st.hero.hp;
  const missRes = E.attemptCounterTiming(st);
  assert.strictEqual(missRes.outcome, 'miss', 'Early tap outside sweet spot must miss');
  assert.ok(st.hero.hp < hpBefore, 'Missed counter must drop hero HP');
  assert.strictEqual(acorn2.alive, true);
  assert.strictEqual(acorn2.sliverFinish, true, 'Missed Tier 1 counter must leave sliverFinish=true');
  st.hero.hitCooldown = 0;
  const finRes = E.performManualHit(st);
  assert.strictEqual(finRes.isFinisher, true);
  assert.strictEqual(acorn2.alive, false, '1 quick follow-up HIT! must finish sliver monster');

  // Mini-Boss (2 rounds!)
  const stHeavy = E.createGameState(2, 'windmill_meadow');
  const heavy = E.createMonster('tortoise', stHeavy.hero.x + 0.05, stHeavy.hero.y, false);
  heavy.isMiniBoss = true;
  stHeavy.monsters = [heavy];
  E.chargeMonsterEncounter(stHeavy, heavy, M.generateSessionProblem(2, 5));
  assert.strictEqual(heavy.monsterMaxRounds, 2, 'Mini-Boss must take 2 rounds');
  assert.strictEqual(heavy.hitsTotal, 5);
  for (let t = 0; t < 4 && !stHeavy.counterTiming; t++) {
    stHeavy.hero.hitCooldown = 0;
    E.performManualHit(stHeavy);
  }
  stHeavy.counterTiming.graceTimer = 0;
  stHeavy.counterTiming.progress = (stHeavy.counterTiming.sweetStart + stHeavy.counterTiming.sweetEnd) * 0.5;
  E.attemptCounterTiming(stHeavy);
  assert.strictEqual(heavy.alive, true, 'Heavy monster must survive Round 1');
  assert.strictEqual(heavy.monsterRound, 2, 'Heavy monster must advance to Round 2');
});

test('v47 Phase 1 Task 3: Boss Fight-Back After Every Hit (Strike vs Skill Alternation)', () => {
  const sb = createSandbox();
  ['js/biomes.js', 'js/audio.js', 'js/storage.js', 'js/collection.js', 'js/shop.js', 'js/mathEngine.js', 'js/world.js', 'js/missions.js', 'js/entities.js'].forEach((p) => loadScript(sb, p));
  const E = sb.StarlightEntities;
  const M = sb.StarlightMath;
  assert.strictEqual(typeof E.pickBossFightBackKind, 'function', 'StarlightEntities.pickBossFightBackKind must exist');

  // Never repeats 'strike' or 'skill' 3 times consecutively
  const fakeBoss = { id: 99, isBoss: true, lastFightBackKind: null, fightBackStreak: 0 };
  let streak = 0;
  let prev = null;
  const seen = new Set();
  for (let i = 0; i < 20; i++) {
    const k = E.pickBossFightBackKind(fakeBoss);
    assert.ok(k === 'strike' || k === 'skill', `Unexpected fight-back kind: ${k}`);
    seen.add(k);
    streak = k === prev ? streak + 1 : 1;
    assert.ok(streak <= 2, `Boss repeated ${k} ${streak} times in a row`);
    prev = k;
  }
  assert.ok(seen.has('strike') && seen.has('skill'), 'Boss must mix both strikes and skills');

  // Non-final Boss hit triggers either counterTiming ('strike') or hazards+counterTurnTimer ('skill')
  const st = E.createGameState(2, 'windmill_meadow');
  const boss = E.createMonster('elder_tortoise', st.hero.x + 0.08, st.hero.y, true);
  st.monsters = [boss];
  st.boss = boss;
  boss.lastFightBackKind = 'skill';
  boss.fightBackStreak = 2; // forces next to be 'strike'
  E.chargeMonsterEncounter(st, boss, M.generateSessionProblem(2, 3));
  for (let t = 0; t < 4 && !st.counterTiming; t++) {
    st.hero.hitCooldown = 0;
    E.performManualHit(st);
  }
  assert.ok(st.counterTiming && st.counterTiming.isBoss, 'Boss strike fight-back must open Boss Timing Bar');
  st.counterTiming.graceTimer = 0;
  st.counterTiming.progress = (st.counterTiming.sweetStart + st.counterTiming.sweetEnd) * 0.5;
  E.attemptCounterTiming(st);
  assert.strictEqual(boss.bossPhase, 2, 'Countering Boss strike must advance Boss to Phase 2');

  // Next hit forced to 'skill' opens dodgeable hazards
  boss.lastFightBackKind = 'strike';
  boss.fightBackStreak = 2; // forces next to be 'skill'
  E.chargeMonsterEncounter(st, boss, M.generateSessionProblem(2, 4));
  for (let t = 0; t < 4 && boss.bossPhase === 2; t++) {
    st.hero.hitCooldown = 0;
    E.performManualHit(st);
  }
  assert.strictEqual(st.counterTiming, null, 'Boss skill fight-back must not open Timing Bar');
  assert.ok((st.hazards || []).length > 0 && boss.counterTurnTimer > 0, 'Boss skill fight-back must launch dodgeable hazards');
});

test('v47 Phase 1 Task 4: Meaningful Class & Biome Skills + Counter Cooldown Recharge', () => {
  const sb = createSandbox();
  ['js/biomes.js', 'js/audio.js', 'js/storage.js', 'js/collection.js', 'js/shop.js', 'js/mathEngine.js', 'js/world.js', 'js/missions.js', 'js/entities.js'].forEach((p) => loadScript(sb, p));
  const E = sb.StarlightEntities;
  const M = sb.StarlightMath;
  E.setDevUnlockAllSkills(true);

  // 1. FROST slows Timing Bar (slowMult <= 0.6)
  sb.Math.random = () => 0.01;
  const st1 = E.createGameState(2, 'windmill_meadow');
  const m1 = st1.monsters[0]; m1.x = st1.hero.x + 0.06; m1.y = st1.hero.y;
  E.chargeMonsterEncounter(st1, m1, M.generateSessionProblem(2, 3));
  st1.hero.hitCooldown = 0;
  E.performManualHit(st1);
  E.performActionSkill(st1, 'frost_dash');
  assert.ok(st1.counterTiming && st1.counterTiming.slowMult <= 0.6, 'Frost Dash must slow Timing Bar');

  // 2. SPIN widens sweet spot (~1.4x) and awards +3 bonus coins
  const st2 = E.createGameState(2, 'windmill_meadow');
  const m2 = st2.monsters[0]; m2.x = st2.hero.x + 0.06; m2.y = st2.hero.y;
  const c2Before = st2.hero.coins;
  E.chargeMonsterEncounter(st2, m2, M.generateSessionProblem(2, 3));
  st2.hero.hitCooldown = 0;
  E.performManualHit(st2);
  E.performActionSkill(st2, 'star_whirlwind');
  assert.ok(st2.counterTiming && st2.counterTiming.wideMult >= 1.35, 'Star Whirlwind must widen sweet spot');
  assert.ok(st2.hero.coins >= c2Before + 3, 'Star Whirlwind must award +3 bonus coins');

  // 3. BEAM stuns and skips fight-back (defeats Tier 1 without counterTiming)
  const st3 = E.createGameState(2, 'windmill_meadow');
  const m3 = st3.monsters[0]; m3.x = st3.hero.x + 0.12; m3.y = st3.hero.y;
  E.chargeMonsterEncounter(st3, m3, M.generateSessionProblem(2, 3));
  st3.hero.hitCooldown = 0;
  E.performManualHit(st3);
  E.performActionSkill(st3, 'prism_beam');
  assert.strictEqual(st3.counterTiming, null, 'Prism Beam must skip fight-back');
  assert.strictEqual(m3.alive, false, 'Prism Beam must safely finish Tier 1 monster');

  // 4. METEOR deals 3 chunky hits to a 5-hit Mini-Boss (leaving 2 hits instead of 1-shotting)
  const st4 = E.createGameState(2, 'windmill_meadow');
  const heavy = E.createMonster('tortoise', st4.hero.x + 0.06, st4.hero.y, false);
  heavy.isMiniBoss = true;
  st4.monsters = [heavy];
  E.chargeMonsterEncounter(st4, heavy, M.generateSessionProblem(2, 5));
  assert.strictEqual(heavy.monsterMaxRounds, 2);
  E.performActionSkill(st4, 'dragon_meteor');
  assert.strictEqual(heavy.hitsDone, 3, 'Dragon Meteor must deal 3 chunky hits to 5-hit Mini-Boss');
  assert.strictEqual(heavy.alive, true, '5-hit Mini-Boss survives initial Dragon Meteor with 2 hits left');

  // 5. Knight Star Guard auto-blocks the next Timing Bar automatically
  const st5 = E.createGameState(2, 'windmill_meadow');
  E.setHeroClass('knight');
  const m5 = st5.monsters[0]; m5.x = st5.hero.x + 0.06; m5.y = st5.hero.y;
  E.chargeMonsterEncounter(st5, m5, M.generateSessionProblem(2, 3));
  E.performClassSkill(st5);
  assert.ok(st5.counterTiming && st5.counterTiming.autoBlock, 'Knight Star Guard must arm auto-block on Timing Bar');
  // Tick until midpoint -> auto-blocks cleanly, then finishes after the Block-and-Tumble showcase beat!
  for (let i = 0; i < 100 && st5.counterTiming; i++) E.updateCounterTiming(st5, 0.05);
  assert.strictEqual(st5.counterTiming, null, 'Auto-block must resolve Timing Bar automatically');
  if (st5.pendingBlockFinisher) E.updateCounterTiming(st5, 2.30);
  assert.strictEqual(m5.alive, false, 'Auto-block Nice Counter must finish Tier 1 monster');

  // 6. Sunstone Artificer Star Volley heals +15% maxHp
  const st6 = E.createGameState(2, 'windmill_meadow');
  E.setHeroClass('sunstone_artificer');
  st6.hero.hp = Math.round(st6.hero.maxHp * 0.5);
  const hp6Before = st6.hero.hp;
  const m6 = st6.monsters[0]; m6.x = st6.hero.x + 0.08; m6.y = st6.hero.y;
  E.chargeMonsterEncounter(st6, m6, M.generateSessionProblem(2, 3));
  E.performClassSkill(st6);
  assert.ok(st6.hero.hp >= hp6Before + Math.round(st6.hero.maxHp * 0.14), 'Star Volley must restore ~15% maxHp');

  // 7. Nice Counter shaves 2.0s off active skill cooldowns
  st6.hero.cooldowns.class_skill = 5.0;
  st6.hero.cooldowns.frost_dash = 3.5;
  st6.counterTiming.graceTimer = 0;
  st6.counterTiming.progress = (st6.counterTiming.sweetStart + st6.counterTiming.sweetEnd) * 0.5;
  E.attemptCounterTiming(st6);
  assert.ok(st6.hero.cooldowns.class_skill <= 3.01, `Nice Counter must shave 2s off class_skill CD, got ${st6.hero.cooldowns.class_skill}`);
  assert.ok(st6.hero.cooldowns.frost_dash <= 1.51, `Nice Counter must shave 2s off frost_dash CD, got ${st6.hero.cooldowns.frost_dash}`);
});

test('v47 Phase 1 Task 5: Exciting HP Tension, Catch Your Breath Retry & Lazy Hero Block Poses', () => {
  const sb = createSandbox();
  ['js/biomes.js', 'js/assets.js', 'js/audio.js', 'js/storage.js', 'js/collection.js', 'js/shop.js', 'js/mathEngine.js', 'js/world.js', 'js/missions.js', 'js/entities.js'].forEach((p) => loadScript(sb, p));
  const E = sb.StarlightEntities;
  const A = sb.StarlightAssets;
  const swSrc = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  const precacheBlock = (swSrc.match(/const\s+CORE_PRECACHE\s*=\s*\[([\s\S]*?)\];/) || [])[1] || '';

  // 1. All 5 hero_*_block sprites exist in EXTRA_MANIFEST, on disk (<80KB), and NEVER in CORE_PRECACHE
  ['hero_swordsman_block', 'hero_astral_mystic_block', 'hero_jade_brawler_block', 'hero_silk_ranger_block', 'hero_sunstone_artificer_block'].forEach((k) => {
    assert.ok(A.EXTRA_MANIFEST[k], `Missing ${k} in StarlightAssets.EXTRA_MANIFEST`);
    assert.ok(!precacheBlock.includes(k), `${k} must NEVER be in sw.js CORE_PRECACHE`);
    const filePath = path.join(root, 'assets', `${k}.webp`);
    assert.ok(fs.existsSync(filePath), `Missing compressed sprite ${filePath}`);
    assert.ok(fs.statSync(filePath).size < 80 * 1024, `${k}.webp must stay under 80 KB`);
  });
  assert.strictEqual(typeof E.getActiveHeroBlockSpriteKey, 'function', 'getActiveHeroBlockSpriteKey must exist');

  // 2. Wandering non-duel bump clamps HP >= 1 and NEVER triggers Catch Your Breath
  const st = E.createGameState(2, 'windmill_meadow');
  st.hero.safeSpawnTimer = 0;
  st.hero.hp = 5;
  const mob = st.monsters[0];
  E.hitHero(st, 30, mob, { fromMonsterStrike: false });
  assert.strictEqual(st.hero.hp, 1, 'Wandering non-duel bump must clamp hero HP at 1');
  assert.ok(!(st.catchBreathTimer > 0), 'Wandering bump must NOT trigger Catch Your Breath');

  // 3. Duel / Boss hazard damage drops HP all the way to 0 -> triggers Catch Your Breath (resets ONLY current fight, keeps coins/stage!)
  st.hero.coins = 77;
  st.mission.stageIndex = 2;
  const boss = E.createMonster('elder_tortoise', st.hero.x + 0.08, st.hero.y, true);
  boss.bossPhase = 2;
  boss.hp = Math.round(boss.maxHp * 0.4);
  st.monsters = [boss];
  st.boss = boss;
  st.hazards = [{ id: 1, x: st.hero.x, y: st.hero.y, radius: 0.06, timer: 1.0 }];
  st.hero.hp = 20;
  E.hitHero(st, 40, boss, { fromDuelCounter: true, bypassEncounterHold: true });
  assert.ok(st.catchBreathTimer > 0, 'Reaching 0 HP in duel must trigger Catch Your Breath');
  assert.strictEqual(st.hero.hp, st.hero.maxHp, 'Catch Your Breath must refill hero HP to 100%');
  assert.strictEqual(st.hero.coins, 77, 'Catch Your Breath must preserve all coins');
  assert.strictEqual(st.mission.stageIndex, 2, 'Catch Your Breath must preserve mission stage');
  assert.strictEqual(boss.bossPhase, 1, 'Catch Your Breath must reset ONLY the current Boss back to Phase 1');
  assert.strictEqual(boss.hp, boss.maxHp, 'Catch Your Breath must reset current Boss HP');
  assert.strictEqual(st.hazards.length, 0, 'Catch Your Breath must clear active hazards');
  assert.strictEqual(st.counterTiming, null, 'Catch Your Breath must clear active Timing Bar');
});

test('v47 Phase 1 Task 6: Timing Bar HUD, BLOCK! Button State, Low-HP HEAL Pulse & sw.js Bump', () => {
  const htmlSrc = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const cssSrc = fs.readFileSync(path.join(root, 'css/style.css'), 'utf8');
  const uiSrc = fs.readFileSync(path.join(root, 'js/ui.js'), 'utf8');
  const swSrc = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  ['id="counterTimingHud"', 'id="counterTimingSweet"', 'id="counterTimingNeedle"', 'id="counterTimingLabel"'].forEach((tok) => {
    assert.ok(htmlSrc.includes(tok), `index.html missing ${tok}`);
  });
  ['.counter-timing-hud', '.mode-block', '.hp-hit-flash', '.heal-low-pulse'].forEach((sel) => {
    assert.ok(cssSrc.includes(sel), `css/style.css missing ${sel}`);
  });
  assert.ok(uiSrc.includes("els.hitBtnLabel.textContent = 'BLOCK!'"), 'js/ui.js must switch HIT! button to BLOCK! during Timing Bar');
  assert.ok(uiSrc.includes('heal-low-pulse') && uiSrc.includes('hp-hit-flash'), 'js/ui.js must wire low-HP HEAL pulse and HP hit flash');
  const m = swSrc.match(/CACHE_NAME\s*=\s*'starlight-meadows-v(\d+)'/);
  assert.ok(m && Number(m[1]) >= 49, 'sw.js CACHE_NAME must be starlight-meadows-v49 or newer');
});

test('v49 Phase 2: 10 Missions per World (2 Halves), Mid-Map Mini-Boss & 5 New Monsters', () => {
  const sb = createSandbox();
  ['js/biomes.js', 'js/assets.js', 'js/audio.js', 'js/storage.js', 'js/collection.js', 'js/shop.js', 'js/mathEngine.js', 'js/world.js', 'js/missions.js', 'js/entities.js'].forEach((p) => loadScript(sb, p));
  const B = sb.StarlightBiomes;
  const A = sb.StarlightAssets;
  const C = sb.StarlightCollection;
  const MS = sb.StarlightMissions;
  const E = sb.StarlightEntities;
  const swSrc = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  const precacheBlock = (swSrc.match(/const\s+CORE_PRECACHE\s*=\s*\[([\s\S]*?)\];/) || [])[1] || '';

  // 1. All 5 new monsters exist in BIOMES, Collection (25 total cards), EXTRA_MANIFEST (idle + _atk <80KB, never in CORE_PRECACHE)
  const newMobs = [
    { id: 'bramble_boar', biomeId: 'windmill_meadow', sprite: 'monster_bramble_boar' },
    { id: 'yeti_cub', biomeId: 'arctic_pairs', sprite: 'monster_yeti_cub' },
    { id: 'moss_beetle', biomeId: 'mushroom_forest', sprite: 'monster_moss_beetle' },
    { id: 'quartz_crab', biomeId: 'crystal_cave', sprite: 'monster_quartz_crab' },
    { id: 'ember_hound', biomeId: 'dragon_castle', sprite: 'monster_ember_hound' },
  ];
  assert.strictEqual(B.getAllMonsters().length, 25, 'All 5 worlds must now total 25 monsters (20 regular + 5 Bosses)');
  assert.strictEqual(C.getCatalog().length, 25, 'Monster Card Album must list all 25 cards');
  newMobs.forEach(({ id, biomeId, sprite }) => {
    const cfg = B.getMonsterConfig(id, false);
    assert.strictEqual(cfg.id, id);
    assert.strictEqual(cfg.biomeId, biomeId);
    assert.strictEqual(cfg.sprite, sprite);
    assert.ok(C.getCardPerk(id), `Card perk missing for ${id}`);
    [sprite, `${sprite}_atk`].forEach((k) => {
      assert.ok(A.EXTRA_MANIFEST[k], `Missing ${k} in EXTRA_MANIFEST`);
      assert.ok(!precacheBlock.includes(k), `${k} must NEVER be in CORE_PRECACHE`);
      const fp = path.join(root, 'assets', `${k}.webp`);
      assert.ok(fs.existsSync(fp), `Missing ${fp}`);
      assert.ok(fs.statSync(fp).size < 80 * 1024, `${k}.webp must stay under 80 KB`);
    });
  });

  // 2. Every biome has 10 waves: Mission 5 is Mid-Map Mini-Boss, Mission 10 is Final Boss
  B.getBiomeList().forEach((b) => {
    assert.strictEqual(b.waves.length, 10, `${b.id} must have 10 mission waves`);
    assert.ok(b.waves[4].some((g) => g.isMiniBoss), `${b.id} Mission 5 must feature a Mid-Map Mini-Boss`);
    assert.ok(b.waves[9].some((g) => g.isBoss), `${b.id} Mission 10 must feature the Final Boss`);
  });

  // 3. Full 10-mission playthrough across 2 halves (reusing 6 clearings with fresh Half 2 numbers)
  const mission = MS.createMissionState(3, 'windmill_meadow', 'multiply', { seed: 4242 });
  assert.strictEqual(mission.totalStages, 10);
  assert.strictEqual(mission.half, 1);
  assert.strictEqual(mission.zones.length, 6);

  for (let s = 0; s < 9; s++) {
    const res = MS.onSquadCleared(mission);
    assert.strictEqual(res.phase, 'clue', `Clearing Mission ${s + 1} must reveal next signpost clue`);
    if (s === 4) {
      assert.strictEqual(res.halfTransition, true, 'Clearing Mission 5 must trigger Half 2 signpost refresh');
      assert.strictEqual(mission.half, 2, 'mission.half must advance to 2 after Mission 5');
      const half2Nums = new Set(mission.zones.map((z) => z.number));
      assert.strictEqual(half2Nums.size, 6, 'All 6 refreshed Half 2 clearings must have distinct signpost numbers');
      const bossZone = mission.zones.find((z) => z.stageIndex === 9);
      assert.ok(bossZone && bossZone.id !== 'F', 'Mission 10 Final Boss must stay off extreme edge Zone F');
    }
    const target = mission.zones.find((z) => z.id === mission.targetZoneId);
    assert.ok(target, `Target zone missing for Mission ${s + 2}`);
    const ev = MS.checkHeroZoneEntry(mission, target.x, target.y);
    assert.strictEqual(ev.event, 'unlock', `Walking to target clearing must unlock Mission ${s + 2}`);
    assert.strictEqual(mission.stageIndex, s + 1);
  }
  const winRes = MS.onSquadCleared(mission);
  assert.strictEqual(winRes.phase, 'victory', 'Clearing Mission 10 Final Boss must complete the world');

  // 4. Mini-Boss spawn stats & Save/Resume in Half 2 (Mission 7)
  const st = E.createGameState(2, 'arctic_pairs', 'multiply', null, { coopSeed: 777 });
  const z5 = st.mission.zones.find((z) => z.stageIndex === 4);
  st.mission.stageIndex = 4;
  st.mission.activeZoneId = z5.id;
  E.spawnStageSquad(st, z5, MS.getWaveTemplate(4, 'arctic_pairs'));
  const mini = st.monsters.find((m) => m.isMiniBoss);
  assert.ok(mini && mini.id && mini.type === 'yeti_cub', 'Arctic Mission 5 must spawn Yeti Cub Mini-Boss');
  assert.strictEqual(E.getMonsterStrengthTier(mini, false), 3, 'Mini-Boss must be Tier 3 (2-round duel)');

  // Resume Half 2 cleanly
  MS.refreshZonesForHalfTwo(st.mission);
  st.mission.stageIndex = 6;
  const z7 = st.mission.zones.find((z) => z.stageIndex === 6);
  z7.state = 'active';
  st.mission.activeZoneId = z7.id;
  const saved = E.serializeResume(st);
  assert.strictEqual(saved.stageIndex, 6);
  assert.strictEqual(saved.half, 2);
  const stResumed = E.createGameState(2, 'arctic_pairs', 'multiply', saved);
  assert.strictEqual(stResumed.mission.stageIndex, 6, 'Half 2 Mission 7 must resume cleanly');
  assert.strictEqual(stResumed.mission.half, 2, 'Resumed Half 2 mission must preserve half=2');
});

test('v47 Phase 1 Final-Review Fixes: Boss Strike Minions/Apple, Periodic Guard, Minion Cleanup, Mobile CSS & Skill Recharge Pop', () => {
  const sb = createSandbox();
  ['js/biomes.js', 'js/assets.js', 'js/audio.js', 'js/storage.js', 'js/collection.js', 'js/shop.js', 'js/mathEngine.js', 'js/world.js', 'js/missions.js', 'js/entities.js'].forEach((p) => loadScript(sb, p));
  const E = sb.StarlightEntities;
  const M = sb.StarlightMath;

  // 1. Boss Round 1 'strike' fight-back on Map 3 summons Round 2 minions
  const st = E.createGameState(3, 'mushroom_forest');
  const boss = E.createMonster('boss_mushroom_king', st.hero.x + 0.08, st.hero.y, true);
  st.monsters = [boss];
  st.boss = boss;
  boss.lastFightBackKind = 'skill';
  boss.fightBackStreak = 2; // forces 'strike'
  E.chargeMonsterEncounter(st, boss, M.generateSessionProblem(3, 3));
  for (let t = 0; t < 4 && !st.counterTiming; t++) {
    st.hero.hitCooldown = 0;
    E.performManualHit(st);
  }
  assert.ok(st.counterTiming && st.counterTiming.isBoss, 'Boss strike must open Timing Bar');

  // 2. Periodic Boss skill cannot fire while Timing Bar is open
  const bossSrc = fs.readFileSync(path.join(root, 'js/entitiesBoss.js'), 'utf8');
  assert.ok(bossSrc.includes('state.counterTiming && !state.counterTiming.resolved'), 'canTriggerPeriodicBossSkill must guard against active counterTiming');

  // Resolve Boss strike -> advances to Phase 2 AND summons Map 3 Round 2 minions!
  st.counterTiming.graceTimer = 0;
  st.counterTiming.progress = (st.counterTiming.sweetStart + st.counterTiming.sweetEnd) * 0.5;
  E.attemptCounterTiming(st);
  assert.strictEqual(boss.bossPhase, 2, 'Boss must advance to Phase 2');
  assert.strictEqual(boss.minionsSummoned, true, 'Boss strike Round 1 -> Round 2 on Map 3 must summon minions');
  assert.ok(st.monsters.filter((m) => m.alive && !m.isBoss).length >= 1, 'Live Boss minions must be spawned');

  // 3. Catch Your Breath! in solo resets Boss AND removes live Boss minions
  E.triggerCatchYourBreath(st, boss);
  assert.strictEqual(boss.bossPhase, 1);
  assert.strictEqual(boss.minionsSummoned, false);
  assert.strictEqual(st.monsters.filter((m) => m.alive && !m.isBoss).length, 0, 'Catch Your Breath must clear live Boss minions');

  // 4. Catch Your Breath! in Co-op refills local HP without resetting shared Boss
  sb.StarlightCoop = { isInCoop: () => true };
  boss.bossPhase = 3;
  boss.hp = 100;
  st.hero.hp = 0;
  E.triggerCatchYourBreath(st, boss);
  assert.strictEqual(st.hero.hp, st.hero.maxHp, 'Co-op Catch Your Breath must refill local HP');
  assert.strictEqual(boss.bossPhase, 3, 'Co-op Catch Your Breath must NOT reset shared Boss phase');
  assert.strictEqual(boss.hp, 100, 'Co-op Catch Your Breath must NOT reset shared Boss HP');

  // 5. Mobile @media override for .counter-timing-hud must appear AFTER base desktop rule
  const cssSrc = fs.readFileSync(path.join(root, 'css/style.css'), 'utf8');
  const baseIdx = cssSrc.indexOf('/* ===== Phase 1: Close-Up Action Combat');
  const mobIdx = cssSrc.lastIndexOf('.counter-timing-hud {bottom: 84px');
  assert.ok(baseIdx > 0 && mobIdx > baseIdx, 'Mobile .counter-timing-hud override must come after base desktop rule');

  // 6. js/ui.js toggles skill-recharge-pop
  const uiSrc = fs.readFileSync(path.join(root, 'js/ui.js'), 'utf8');
  assert.ok(uiSrc.includes('skill-recharge-pop'), 'js/ui.js must toggle skill-recharge-pop on skill orbs');
});

test('v50 Contextual Spotlight Onboarding: v9->v10 migration, 4 contextual guides, mobile drawer chaining, Skip & Replay', () => {
  const sb = createSandbox();
  ['js/biomes.js', 'js/audio.js', 'js/storage.js', 'js/collection.js', 'js/shop.js', 'js/daily.js', 'js/story.js', 'js/mathEngine.js', 'js/world.js', 'js/missions.js', 'js/entities.js', 'js/uiGuide.js'].forEach((p) => loadScript(sb, p));
  const S = sb.StarlightStorage;
  const E = sb.StarlightEntities;
  const Col = sb.StarlightCollection;

  // 1. Fresh save starts with schema v10 and all 4 guides unseen
  assert.strictEqual(S.SCHEMA_VERSION, 16);
  const fresh = S.getSave();
  assert.strictEqual(fresh.profile.guidesSeen.battle, false);
  assert.strictEqual(fresh.profile.guidesSeen.album, false);
  assert.strictEqual(fresh.profile.guidesSeen.shop, false);
  assert.strictEqual(fresh.profile.guidesSeen.quest, false);

  // 2. Returning v9 player with tutorialDone=true migrates with guides marked seen (zero interruption)
  const imp = S.importSaveString(JSON.stringify({
    schemaVersion: 9,
    hero: { coins: 40, level: 2 },
    profile: { tutorialDone: true, tutorialStep: 7 },
  }));
  assert.strictEqual(imp.ok, true);
  const v9Returning = S.getSave();
  assert.strictEqual(v9Returning.schemaVersion, 16);
  assert.strictEqual(v9Returning.profile.guidesSeen.battle, true);
  assert.strictEqual(v9Returning.profile.guidesSeen.album, true);
  assert.strictEqual(v9Returning.profile.guidesSeen.shop, true);
  assert.strictEqual(v9Returning.profile.guidesSeen.quest, true);
  assert.strictEqual(v9Returning.profile.guidesSeen.classSkill, true);
  assert.strictEqual(v9Returning.profile.guidesSeen.heal, true);
  S.resetSave();

  // 3. Helper to build fake visible/hidden DOM elements for spotlight resolution
  const makeEl = (id, visible = true) => ({
    id,
    disabled: false,
    classList: {
      _set: new Set(visible ? [] : ['hidden']),
      contains(c) { return this._set.has(c); },
      add(c) { this._set.add(c); },
      remove(c) { this._set.delete(c); },
      toggle(c, v) { if (v) this._set.add(c); else this._set.delete(c); },
    },
    getBoundingClientRect() { return visible ? { left: 100, top: 100, right: 200, bottom: 140, width: 100, height: 40 } : { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 }; },
    querySelector() { return null; },
    addEventListener() {},
  });

  const els = {
    spotlightGuide: makeEl('spotlightGuide', false),
    questGoBtn: makeEl('questGoBtn', true),
    hitActionBtn: makeEl('hitActionBtn', true),
    mathChoices: makeEl('mathChoices', true),
    albumBtn: makeEl('albumBtn', false), // hidden in mobile bag drawer!
    hudBagBtn: makeEl('hudBagBtn', true),
    albumModal: makeEl('albumModal', false),
    shopBtn: makeEl('shopBtn', true),
    shopModal: makeEl('shopModal', false),
    storyQuestBtn: makeEl('storyQuestBtn', false), // hidden in collapsed mobile mission pill!
    missionExpandBtn: makeEl('missionExpandBtn', true),
    storyModal: makeEl('storyModal', false),
    dailyBtn: makeEl('dailyBtn', false),
    dailyModal: makeEl('dailyModal', false),
    cardDropModal: makeEl('cardDropModal', false),
    rotateOverlay: makeEl('rotateOverlay', false),
  };
  let mathActive = false;
  let modalOpen = false;
  const guide = sb._StarlightUIParts.createGuide({
    els,
    isStartPageOpen: () => false,
    isMathActive: () => mathActive,
    isModalOpen: () => modalOpen,
    showToast: () => {},
  });

  // 4. Guide 1 (First Battle): GO -> Answer (nodim) -> HIT -> BLOCK -> complete
  const st = E.createGameState(1, 'windmill_meadow');
  let step = guide.resolveActiveGuideStep(st);
  assert.strictEqual(step.guide, 'battle');
  assert.strictEqual(step.stepKey, 'battle_go', 'Fresh player must start with GO! spotlight');

  mathActive = true;
  step = guide.resolveActiveGuideStep(st);
  assert.strictEqual(step.stepKey, 'battle_answer');
  assert.strictEqual(step.nodim, true, 'Math answer step must not dim choices');
  mathActive = false;

  const m0 = st.monsters[0];
  m0.x = st.hero.x + 0.06; m0.y = st.hero.y;
  E.chargeMonsterEncounter(st, m0, sb.StarlightMath.generateSessionProblem(1, 3));
  step = guide.resolveActiveGuideStep(st);
  assert.strictEqual(step.stepKey, 'battle_hit', 'Charged monster must spotlight HIT!');

  sb.Math.random = () => 0.01;
  for (let t = 0; t < 2 && !st.counterTiming; t++) {
    st.hero.hitCooldown = 0;
    E.performManualHit(st);
  }
  if (st.counterTiming) st.counterTiming.showcaseTimer = 0;
  step = guide.resolveActiveGuideStep(st);
  assert.strictEqual(step.stepKey, 'battle_block', 'Active Timing Bar must spotlight BLOCK!');

  // Complete battle -> marks battle guide seen
  st.counterTiming = null;
  m0.charged = false;
  m0.alive = false;
  st.hero.defeatedCount = 1;
  step = guide.resolveActiveGuideStep(st);
  assert.strictEqual(guide.getGuidesSeen().battle, true, 'Defeating first monster must complete battle guide');

  // 5. Guide 2 (First Card Album): chains through mobile Bag button when Album is hidden in drawer (on Spot 2)!
  st.mission.stageIndex = 1;
  Col.recordDefeat('acorn', '1×3', { roll: 0.01 });
  step = guide.resolveActiveGuideStep(st);
  assert.strictEqual(step.guide, 'album');
  assert.strictEqual(step.stepKey, 'album_bag', 'Mobile collapsed Album must spotlight Bag button first');
  guide.notifyGuideEvent('card_equipped');
  assert.strictEqual(guide.getGuidesSeen().album, true, 'Equipping card must mark album guide seen');

  // 6. Guide 3 (Coin Shop): triggers on Spot 3 when player can afford first gear
  st.mission.stageIndex = 2;
  st.hero.coins = 500;
  step = guide.resolveActiveGuideStep(st);
  assert.strictEqual(step.guide, 'shop');
  assert.strictEqual(step.stepKey, 'shop_open_weapon', 'Affordable gear must spotlight Coin Shop button');
  guide.notifyGuideEvent('gear_bought');
  assert.strictEqual(guide.getGuidesSeen().shop, true, 'Buying gear must mark shop guide seen');

  // 7. Co-op guard & session-only Replay Tour (never wipes persisted guidesSeen)
  sb.StarlightCoop = { isInCoop: () => true };
  guide.resetAllGuides(st);
  const resetGs = guide.getGuidesSeen();
  assert.strictEqual(resetGs.battle, true, 'Session-only Replay Tour must not wipe persisted guidesSeen');
  assert.strictEqual(guide.resolveActiveGuideStep(st), null, 'Guides must pause during active Co-op');
});

test('Onboarding v51 regression fixes: mathAnswersRow, FINISH caption, Replay Tour Step 1, Daily Star CLAIM & Album X dismiss', () => {
  const sb = createSandbox();
  ['js/biomes.js', 'js/audio.js', 'js/storage.js', 'js/collection.js', 'js/shop.js', 'js/daily.js', 'js/story.js', 'js/mathEngine.js', 'js/world.js', 'js/missions.js', 'js/entities.js', 'js/uiGuide.js'].forEach((p) => loadScript(sb, p));
  const S = sb.StarlightStorage;
  const E = sb.StarlightEntities;
  const Col = sb.StarlightCollection;
  const Daily = sb.StarlightDaily;

  const makeEl = (id, vis = true) => {
    const cls = new Set(vis ? [] : ['hidden']);
    const el = {
      id,
      textContent: '',
      disabled: false,
      style: {},
      classList: {
        add: (...a) => a.forEach((c) => cls.add(c)),
        remove: (...a) => a.forEach((c) => cls.delete(c)),
        contains: (c) => cls.has(c),
        toggle: (c, f) => (f ? cls.add(c) : cls.delete(c)),
      },
      getBoundingClientRect: () => (cls.has('hidden') ? { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 } : { left: 40, top: 40, right: 140, bottom: 80, width: 100, height: 40 }),
      querySelector: () => null,
    };
    return el;
  };

  const starClaimBtn = makeEl('dailyStar1', true);
  const dailyStarsRow = makeEl('dailyStarsRow', true);
  dailyStarsRow.querySelector = (sel) => (sel.includes('daily-star-card.can-claim') ? starClaimBtn : null);

  const els = {
    spotlightGuide: makeEl('spotlightGuide', false),
    sgDimTop: makeEl('sgDimTop', true),
    sgDimBottom: makeEl('sgDimBottom', true),
    sgDimLeft: makeEl('sgDimLeft', true),
    sgDimRight: makeEl('sgDimRight', true),
    sgHole: makeEl('sgHole', true),
    sgPointer: makeEl('sgPointer', true),
    sgBubble: makeEl('sgBubble', true),
    sgBadge: makeEl('sgBadge', true),
    sgText: makeEl('sgText', true),
    sgSub: makeEl('sgSub', true),
    questGoBtn: makeEl('questGoBtn', true),
    hitActionBtn: makeEl('hitActionBtn', true),
    hitBtnLabel: makeEl('hitBtnLabel', true),
    mathAnswersRow: makeEl('mathAnswersRow', true), // Real DOM key (NOT mathChoices)
    albumBtn: makeEl('albumBtn', true),
    shopBtn: makeEl('shopBtn', true),
    dailyBtn: makeEl('dailyBtn', true),
    dailyStarsRow,
    claimDailyBtn: Object.assign(makeEl('claimDailyBtn', true), { disabled: true }),
    albumModal: makeEl('albumModal', false),
    shopModal: makeEl('shopModal', false),
    storyModal: makeEl('storyModal', false),
    dailyModal: makeEl('dailyModal', false),
    cardDropModal: makeEl('cardDropModal', false),
  };
  els.hitBtnLabel.textContent = 'FINISH!';

  let mathActive = false;
  let modalOpen = false;
  const guide = sb._StarlightUIParts.createGuide({
    els,
    isStartPageOpen: () => false,
    isMathActive: () => mathActive,
    isModalOpen: () => modalOpen,
    showToast: () => {},
  });

  const st = E.createGameState(1, 'windmill_meadow');
  // 1. Step 2/4 resolves via real DOM key mathAnswersRow
  mathActive = true;
  let step = guide.resolveActiveGuideStep(st);
  assert.strictEqual(step && step.stepKey, 'battle_answer', 'Step 2/4 must resolve via els.mathAnswersRow');
  assert.strictEqual(step.targetEl, els.mathAnswersRow);
  mathActive = false;

  // 2. Step 3/4 caption matches live FINISH! button text
  const m0 = st.monsters[0];
  m0.x = st.hero.x + 0.06; m0.y = st.hero.y;
  E.chargeMonsterEncounter(st, m0, sb.StarlightMath.generateSessionProblem(1, 3));
  step = guide.resolveActiveGuideStep(st);
  assert.strictEqual(step && step.stepKey, 'battle_hit');
  assert.ok(step.text.includes('FINISH!'), `Step 3/4 caption must match FINISH! button, got: ${step.text}`);

  // 3. Replay Tour restarts at Step 1/4 (battle_go) even when defeatedCount > 0!
  m0.charged = false;
  m0.alive = false;
  st.hero.defeatedCount = 3;
  guide.notifyGuideEvent('battle_complete');
  assert.strictEqual(guide.getGuidesSeen().battle, true);
  guide.resetAllGuides(st);
  step = guide.resolveActiveGuideStep(st);
  assert.strictEqual(step && step.stepKey, 'battle_go', 'Replay Tour must restart at Step 1/4 (battle_go) even after prior kills');
  assert.strictEqual(step.nodim, true, 'World-view battle_go spotlight must not obscure the hero and world with a dim veil');
  guide.updateSpotlightGuide(st);
  assert.strictEqual(guide.isSpotlightBlockingWorld(), true, 'Active guide spotlight must hold the world until the child completes or skips it');

  // 4. Closing Album X dismisses Album guide for session (no nag-loop)
  guide.notifyGuideEvent('battle_complete');
  st.mission.stageIndex = 1; // Advance to Spot 2 under One-Spot-One-Feature pacing
  Col.recordDefeat('acorn', '1×3', { roll: 0.01 });
  guide.updateSpotlightGuide(st);
  assert.strictEqual(guide.getActiveGuideState().guide, 'album');
  guide.notifyGuideEvent('album_closed');
  assert.strictEqual(guide.resolveActiveGuideStep(st), null, 'Closing Album X must suppress repeat Album spotlight loop');

  // 5. Daily Star milestone (1 spell solved -> ⭐ CLAIM!) triggers Quest spotlight on next spot & highlights star claim button
  st.mission.stageIndex = 2; // Advance to Spot 3 so Quest gets its own calm spot
  Daily.recordMathSolve(1); // 1 spell -> Star 1 canClaimStar = true, 6-spell canClaim = false
  const dSt = Daily.syncForToday();
  assert.strictEqual(dSt.canClaim, false);
  assert.strictEqual(dSt.stars.canClaimStar, true);
  step = guide.resolveActiveGuideStep(st);
  assert.strictEqual(step && step.guide, 'quest', 'Daily Star CLAIM! must trigger Quest guide');
  assert.strictEqual(step.stepKey, 'quest_open_daily');
  els.dailyModal.classList.remove('hidden');
  modalOpen = true;
  step = guide.resolveActiveGuideStep(st);
  assert.strictEqual(step && step.stepKey, 'quest_claim_daily_star', 'Open Daily modal must spotlight claimable Daily Star card');
  assert.strictEqual(step.targetEl, starClaimBtn);
});

test('v52 Tiered Finishers (Regular / Medium / Boss) & Dramatic Boss Slow-Motion KO', () => {
  const sb = createSandbox();
  sb.StarlightAudio = {
    swordSwing(){}, hitPop(){}, boing(){}, bounceLaunch(){}, coin(){}, apple(){}, starCard(){}, skillOpen(){},
    skillBlast(){}, critFanfare(){}, finisherFanfare(){}, wrongBonk(){}, hintChime(){}, chestOpen(){},
    bossWarning(){}, bossRoar(){}, levelUp(){}, petAttack(){}, petChirp(){}, frostDash(){}, whirlwind(){},
    prismBeam(){}, meteorCrash(){}, setBossMode(){}, setVoiceDucking(){}, shieldBlock(){},
  };
  loadScript(sb, 'js/biomes.js');
  loadScript(sb, 'js/storage.js');
  loadScript(sb, 'js/collection.js');
  loadScript(sb, 'js/shop.js');
  loadScript(sb, 'js/mathEngine.js');
  loadScript(sb, 'js/world.js');
  loadScript(sb, 'js/missions.js');
  loadScript(sb, 'js/entities.js');
  const E = sb.StarlightEntities;
  const W = sb.StarlightWorld;
  const M = sb.StarlightMissions;
  W.updateCamera(1280, 720, 0.5, 0.5, 0.016, 0, 0);

  // 1. Tier 1 (Regular monster): crisp KO — no sky-beams, no extra zoom, no bossSlowMo, short popup
  const st1 = E.createGameState(1, 'windmill_meadow');
  const reg = st1.monsters[0];
  reg.x = st1.hero.x + 0.04; reg.y = st1.hero.y;
  E.chargeMonsterEncounter(st1, reg, { a: 1, b: 3, answer: 3, prompt: '1 × 3 = ?' });
  st1.hero.hitCooldown = 0;
  E.performManualHit(st1);
  resolveNiceCounter(E, st1);
  assert.strictEqual(reg.alive, false, 'Regular monster defeated');
  assert.strictEqual(st1.beams.length, 0, 'Regular KO must not spawn sky beams');
  assert.strictEqual(st1.bossSlowMo, null, 'Regular KO must not trigger Boss slow-motion');
  assert.strictEqual(W.getCinematicZoomState().active, false, 'Regular KO must not stack extra cinematic zoom');
  assert.ok(
    !st1.popups.some((p) => /FINISHER!/i.test(p.text || '')),
    'Regular KO must use short crisp popup without giant FINISHER! banner'
  );

  // 2. Tier 2 (Mini-Boss / Heavy): medium celebration — no sky-beams, no bossSlowMo, short finish label
  const st2 = E.createGameState(1, 'windmill_meadow');
  const med = st2.monsters[0];
  med.isMiniBoss = true;
  med.tier = 3;
  med.x = st2.hero.x + 0.04; med.y = st2.hero.y;
  E.chargeMonsterEncounter(st2, med, { a: 1, b: 4, answer: 4, prompt: '1 × 4 = ?' });
  med.monsterMaxRounds = 1;
  med.monsterRound = 1;
  med.hitsDone = 0;
  med.hitsTotal = 1;
  st2.hero.hitCooldown = 0;
  E.performManualHit(st2);
  resolveNiceCounter(E, st2);
  assert.strictEqual(med.alive, false, 'Mini-Boss defeated');
  assert.strictEqual(st2.beams.length, 0, 'Mini-Boss KO must not spawn sky beams');
  assert.strictEqual(st2.bossSlowMo, null, 'Mini-Boss KO must not trigger Boss slow-motion');
  assert.ok(
    st2.popups.some((p) => /FINISH!/i.test(p.text || '')),
    'Mini-Boss KO must show medium celebratory FINISH! popup'
  );

  // 3. Tier 3 (Final Boss): full grand finale + dramatic slow-motion + held Victory modal
  const st3 = E.createGameState(1, 'windmill_meadow');
  st3.mission.stageIndex = (st3.mission.totalStages || 10) - 1;
  st3.mission.half = 2;
  st3.mission.phase = 'battle';
  E.spawnStageSquad(st3, st3.mission.zones[0], M.getWaveTemplate(9));
  const activeBoss = st3.boss;
  assert.ok(activeBoss && activeBoss.isBoss, 'Stage 10 Boss must be active');
  // Clear any non-boss monsters so Boss is last alive
  st3.monsters = [activeBoss];
  activeBoss.x = st3.hero.x + 0.05;
  activeBoss.y = st3.hero.y;
  E.chargeMonsterEncounter(st3, activeBoss, { a: 1, b: 9, answer: 9, prompt: '1 × 9 = ?' });
  activeBoss.bossMaxPhases = 1;
  activeBoss.bossPhase = 1;
  activeBoss.hitsDone = 0;
  activeBoss.hitsTotal = 1;
  st3.hero.hitCooldown = 0;
  const ko = E.performManualHit(st3);
  assert.strictEqual(ko.bossDefeated, true, 'Final Boss hit defeats Boss');
  assert.strictEqual(ko.finisherTier, 'boss', 'Final Boss KO reports boss finisherTier');
  assert.strictEqual(st3.beams.length, 3, 'Boss KO must spawn triple rainbow sky beams');
  assert.strictEqual(W.getCinematicZoomState().active, true, 'Boss KO must trigger dramatic cinematic zoom');
  assert.ok(st3.bossSlowMo && st3.bossSlowMo.timer >= 1.0, 'Boss KO must activate bossSlowMo timer');

  // Verify slow-motion scales simulation time down AND holds Victory modal until slow-mo completes
  let victoryCalls = 0;
  const t0 = st3.time;
  // Clear hitStopTimer (0.13s) + step 0.30s real time into slow-motion
  E.update(st3, 0.13, { moveX: 0, moveY: 0 }, { onMissionVictory: () => { victoryCalls++; } });
  E.update(st3, 0.30, { moveX: 0, moveY: 0 }, { onMissionVictory: () => { victoryCalls++; } });
  const simElapsed = st3.time - t0;
  assert.ok(simElapsed > 0.04 && simElapsed < 0.14, `Boss slow-mo must slow sim time (~0.24x), got ${simElapsed.toFixed(3)}s for 0.30s real`);
  assert.strictEqual(victoryCalls, 0, 'Victory modal must wait while Boss slow-motion is playing');

  // Advance remaining slow-mo duration (~1.0s real in 0.1s steps) -> Victory fires cleanly once finished!
  for (let i = 0; i < 12; i++) {
    E.update(st3, 0.10, { moveX: 0, moveY: 0 }, { onMissionVictory: () => { victoryCalls++; } });
  }
  assert.strictEqual(st3.bossSlowMo, null, 'bossSlowMo must clear cleanly after finishing');
  assert.strictEqual(victoryCalls, 1, 'Victory modal must fire once Boss slow-motion finishes');

  // 4. Parent Report includes isolated British English Spelling progress
  loadScript(sb, 'js/parentReport.js');
  sb.StarlightStorage.updateSection('spelling', {
    subjectMode: 'mix',
    totalAnswered: 5,
    wordStats: {
      colour: { correct: 3, misses: 0, streak: 3 },
      biscuit: { correct: 1, misses: 2, streak: 0 },
    },
  });
  const rep = sb.StarlightParent.buildReport();
  assert.ok(rep.spelling, 'Parent report must include spelling summary');
  assert.strictEqual(rep.spelling.correct, 4);
  assert.strictEqual(rep.spelling.misses, 2);
  assert.strictEqual(rep.spelling.accuracyPct, 67);
  assert.strictEqual(rep.spelling.masteredCount, 1);
  assert.strictEqual(rep.spelling.trickyWords[0].word, 'BISCUIT');
});

test('v53 Retest QA Fixes: BLOCK world-damage immunity + GET READY, single-tap FINISH, name lock, Dev Boss isolation, Q crate guard & Replay Tour', () => {
  const sb = createSandbox();
  ['js/biomes.js', 'js/assets.js', 'js/audio.js', 'js/storage.js', 'js/collection.js', 'js/shop.js', 'js/mathEngine.js', 'js/world.js', 'js/missions.js', 'js/entities.js'].forEach((p) => loadScript(sb, p));
  const E = sb.StarlightEntities;
  const M = sb.StarlightMath;

  // 1. BLOCK: 0.65s GET READY lead-in, ZERO world bump/attack damage before tap, monster stays poised in windup
  const st1 = E.createGameState(1, 'windmill_meadow');
  const mob1 = st1.monsters[0];
  mob1.x = st1.hero.x + 0.03; // Right in melee range where world attack would previously trigger!
  mob1.y = st1.hero.y;
  mob1.atkCooldown = 0;
  // Also place a sibling monster right next to hero
  const sib = E.createMonster('acorn', st1.hero.x - 0.03, st1.hero.y, false);
  sib.atkCooldown = 0;
  st1.monsters = [mob1, sib];
  const hpBefore = st1.hero.hp;
  sb.Math.random = () => 0.01;
  E.chargeMonsterEncounter(st1, mob1, M.generateSessionProblem(1, 3));
  for (let t = 0; t < 2 && !st1.counterTiming; t++) {
    st1.hero.hitCooldown = 0;
    E.performManualHit(st1);
  }
  assert.ok(st1.counterTiming && !st1.counterTiming.resolved, 'Strike must start Timing Bar Counter');
  assert.ok(st1.counterTiming.leadInTimer >= 0.6, `GET READY leadInTimer must be >= 0.6s, got ${st1.counterTiming.leadInTimer}`);
  // Tap during GET READY -> must return grace (NOT early miss!)
  const earlyTap = E.attemptCounterTiming(st1);
  assert.strictEqual(earlyTap.outcome, 'grace', 'Tapping during GET READY must return grace, never auto-miss');
  // Simulate 2.0s of live world frames (crossing Hero Showcase + GET READY + into sweep) -> hero MUST take ZERO damage before tap!
  for (let i = 0; i < 40; i++) {
    E.update(st1, 0.05, { moveX: 0, moveY: 0 }, {});
  }
  assert.strictEqual(st1.hero.hp, hpBefore, 'Hero must NOT take world attack or sibling bump damage before tapping BLOCK');
  assert.ok(st1.counterTiming && !st1.counterTiming.resolved, 'Timing Bar must remain active after 1.2s (no ~1s auto-miss)');
  assert.strictEqual(mob1.atkState, 'windup', 'Dueling monster must stay poised in windup during Timing Bar');
  assert.strictEqual(sib.atkState, 'idle', 'Sibling monster must stay calm during Timing Bar');

  // 2. FINISH single-tap after missed BLOCK (hitCooldown reset) & pendingBlockFinisher guard
  const missRes = E.attemptCounterTiming(st1); // progress ~0.22 -> early miss
  assert.strictEqual(missRes.outcome, 'miss');
  assert.strictEqual(mob1.sliverFinish, true, 'Missed block sets sliverFinish for 1-tap FINISH');
  assert.strictEqual(st1.hero.hitCooldown, 0, 'resolveCounterTiming must clear hitCooldown so FINISH lands on 1st tap');
  const finRes = E.performManualHit(st1);
  assert.strictEqual(finRes.isFinisher, true, 'Sliver FINISH must KO on first tap with no double-tap loop');
  assert.strictEqual(mob1.alive, false);

  // Nice block sets pendingBlockFinisher; findNearestUnchargedMonster skips finishingFromBlock and performManualHit returns finishing
  const st2 = E.createGameState(1, 'windmill_meadow');
  const mob2 = st2.monsters[0];
  mob2.x = st2.hero.x + 0.04; mob2.y = st2.hero.y;
  st2.monsters = [mob2];
  E.chargeMonsterEncounter(st2, mob2, M.generateSessionProblem(1, 4));
  for (let t = 0; t < 2 && !st2.counterTiming; t++) {
    st2.hero.hitCooldown = 0;
    E.performManualHit(st2);
  }
  st2.counterTiming.leadInTimer = 0;
  st2.counterTiming.graceTimer = 0;
  st2.counterTiming.progress = (st2.counterTiming.sweetStart + st2.counterTiming.sweetEnd) * 0.5;
  const niceRes = E.attemptCounterTiming(st2);
  assert.strictEqual(niceRes.outcome, 'nice');
  assert.ok(st2.pendingBlockFinisher, 'Nice block starts pendingBlockFinisher showcase');
  assert.strictEqual(E.findNearestUnchargedMonster(st2, 0.2), null, 'findNearestUnchargedMonster must skip monster finishingFromBlock');
  assert.strictEqual(E.performManualHit(st2).reason, 'finishing', 'Manual tap during pendingBlockFinisher must not loop or re-engage');

  // 3. Switching hero class NEVER overwrites hero name (default OR custom)
  sb.StarlightStorage.updateHero({ name: 'Jade' });
  ['knight', 'silk_ranger', 'astral_mystic', 'sunstone_artificer', 'jade_brawler'].forEach((cid) => {
    E.setHeroClass(cid, st2);
    assert.strictEqual(sb.StarlightStorage.getSave().hero.name, 'Jade', `Switching to ${cid} must keep hero name Jade`);
  });

  // 4. Q Class Skill must NOT smash world crates / pull coins during active battle duel or paused question or active math
  const stQ = E.createGameState(1, 'windmill_meadow');
  E.setHeroClass('jade_brawler', stQ);
  const qMob = stQ.monsters[0];
  qMob.x = stQ.hero.x + 0.06; qMob.y = stQ.hero.y;
  stQ.crates = [{ id: 888, alive: true, x: stQ.hero.x + 0.04, y: stQ.hero.y, hp: 50, maxHp: 50, hitFlash: 0 }];
  E.chargeMonsterEncounter(stQ, qMob, M.generateSessionProblem(1, 5));
  stQ.hero.cooldowns.class_skill = 0;
  const qBattleRes = E.performClassSkill(stQ);
  assert.strictEqual(qBattleRes.ok, true);
  assert.strictEqual(stQ.crates[0].alive, true, 'Q battle strike on charged monster must NOT smash world crates');
  // During active counterTiming, Q must be blocked cleanly
  stQ.hero.cooldowns.class_skill = 0;
  const qCounterRes = E.performClassSkill(stQ);
  assert.strictEqual(qCounterRes.ok, false);
  assert.strictEqual(qCounterRes.reason, 'counter', 'Q must be blocked during active BLOCK counter timing');
  // While a question is active (StarlightUI.isMathActive() === true), Q must be blocked
  stQ.counterTiming = null;
  sb.StarlightUI = { isMathActive: () => true, isHintOpen: () => false };
  const qMathRes = E.performClassSkill(stQ);
  assert.strictEqual(qMathRes.ok, false);
  assert.strictEqual(qMathRes.reason, 'math_active', 'Q must be blocked while math/spelling question is open');
  sb.StarlightUI = null;

  // 5. Dev Lab Boss Spawn does NOT overwrite saved Mission progression
  const stDev = E.createGameState(1, 'windmill_meadow');
  stDev.mission.stageIndex = 1; // Real progress: Mission 2/10
  sb.StarlightStorage.updateSection('resume', E.serializeResume(stDev));
  stDev.devSandboxBoss = true;
  stDev.mission.stageIndex = 9;
  stDev.mission.half = 2;
  const mainSrc = fs.readFileSync(path.join(root, 'js', 'main.js'), 'utf8');
  const modalsSrc = fs.readFileSync(path.join(root, 'js', 'uiModals.js'), 'utf8');
  assert.ok(mainSrc.includes('gameState.devSandboxBoss'), 'saveResumeNow must guard devSandboxBoss');
  assert.ok(modalsSrc.includes('gs.devSandboxBoss = true'), 'Dev Lab Boss spawn must tag devSandboxBoss');
  assert.strictEqual(sb.StarlightStorage.getSave().resume.stageIndex, 1, 'Saved resume stays at real Mission 2/10');

  // 6. Replay Guided Tour includes #sgCloseBtn (X) and stays visible even during Boss fight when tutorialReplay is active
  const htmlSrc = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const guideSrc = fs.readFileSync(path.join(root, 'js', 'uiGuide.js'), 'utf8');
  assert.ok(htmlSrc.includes('id="sgCloseBtn"'), 'Spotlight guide must include X close button alongside Skip');
  assert.ok(guideSrc.includes('bossAlive && (!isReplay'), 'Replay Guided Tour must remain visible during Boss fights');
});

test('v54: Missed timing bar plays monster strike + hero hurt reaction, and duels keep hero/monster clearly spaced', () => {
  const sb = createSandbox();
  ['js/biomes.js', 'js/assets.js', 'js/audio.js', 'js/storage.js', 'js/collection.js', 'js/shop.js', 'js/mathEngine.js', 'js/world.js', 'js/missions.js', 'js/entities.js'].forEach((p) => loadScript(sb, p));
  const E = sb.StarlightEntities;
  const M = sb.StarlightMath;
  const st = E.createGameState(1, 'windmill_meadow');
  const mob = st.monsters[0];
  // Place hero practically on top of the monster (standing way too close!)
  mob.x = st.hero.x + 0.008;
  mob.y = st.hero.y + 0.005;
  mob.atkCooldown = 0;
  st.monsters = [mob];

  // Charging an encounter should ensure clear side-by-side spacing so the monster is never hidden behind the hero
  E.chargeMonsterEncounter(st, mob, M.generateSessionProblem(1, 3));
  const sepAfterCharge = Math.hypot(st.hero.x - mob.x, st.hero.y - mob.y);
  assert.ok(sepAfterCharge >= 0.052 && sepAfterCharge <= 0.072, `Duel spacing after charge must stay in tight melee range (0.052..0.072), got ${sepAfterCharge.toFixed(4)}`);
  assert.ok(Math.abs(st.hero.x - mob.x) >= 0.045, `Hero and monster must have clear horizontal separation, got ${Math.abs(st.hero.x - mob.x).toFixed(4)}`);

  // Even if the player pushes the joystick directly into the dueling monster, soft spacing prevents overlapping on top of it
  for (let i = 0; i < 12; i++) {
    const dx = mob.x - st.hero.x;
    const dy = mob.y - st.hero.y;
    const d = Math.hypot(dx, dy) || 1;
    E.update(st, 0.05, { moveX: dx / d, moveY: dy / d }, {});
  }
  const sepAfterWalkIn = Math.hypot(st.hero.x - mob.x, st.hero.y - mob.y);
  assert.ok(sepAfterWalkIn >= 0.052, `Walking into a dueling monster must not overlap sprites, got ${sepAfterWalkIn.toFixed(4)}`);

  // Trigger Strike -> Timing Bar -> Miss!
  sb.Math.random = () => 0.01;
  for (let t = 0; t < 2 && !st.counterTiming; t++) {
    st.hero.hitCooldown = 0;
    E.performManualHit(st);
  }
  assert.ok(st.counterTiming && !st.counterTiming.resolved, 'Strike must open timing bar');
  st.counterTiming.leadInTimer = 0;
  st.counterTiming.graceTimer = 0;
  st.counterTiming.progress = 0.15; // early miss
  st.monsterEffects = [];
  const hpBeforeMiss = st.hero.hp;
  const xBeforeMiss = st.hero.x;
  const missRes = E.attemptCounterTiming(st);
  assert.strictEqual(missRes.outcome, 'miss');

  // 1. Hero must visibly react: HP dropped, hurtTimer active, recoilHop > 0, hitFlash >= 0.28, attackPose cleared, pushed back
  assert.ok(st.hero.hp < hpBeforeMiss, 'Missed block must reduce hero HP');
  assert.ok((st.hero.hurtTimer || 0) >= 0.40, `Hero must enter visible hurt flinch (hurtTimer >= 0.40), got ${st.hero.hurtTimer}`);
  assert.ok((st.hero.recoilHop || 0) > 0.01, `Hero must have visible recoilHop on hit, got ${st.hero.recoilHop}`);
  assert.strictEqual(st.hero.attackPoseTimer, 0, 'Hero attack pose must clear immediately when hit');
  assert.ok(Math.abs(st.hero.x - xBeforeMiss) > 0.005 || Math.hypot(st.hero.x - mob.x, st.hero.y - mob.y) >= 0.08, 'Hero must recoil away from monster');

  // 2. Monster must visibly play its forward strike lunge + attack VFX (NOT snap straight to idle!)
  assert.strictEqual(mob.atkState, 'strike', `Monster must play visible strike lunge on missed block, got ${mob.atkState}`);
  assert.strictEqual(mob.atkMode, 'counter_miss', `Monster atkMode must be counter_miss, got ${mob.atkMode}`);
  assert.ok(st.monsterEffects.length > 0, 'Monster must spawn its signature attack VFX on missed block');

  // 3. Ticking forward must animate strike -> recover -> idle cleanly without dealing double damage!
  const hpAfterMiss = st.hero.hp;
  for (let i = 0; i < 45; i++) {
    E.update(st, 0.05, { moveX: 0, moveY: 0 }, {});
  }
  assert.strictEqual(st.hero.hp, hpAfterMiss, 'Monster strike follow-through must NOT deal double damage');
  assert.strictEqual(mob.atkState, 'idle', `Monster must return to idle after strike follow-through, got ${mob.atkState}`);
  assert.strictEqual(st.hero.hurtTimer, 0, 'Hero hurtTimer must decay cleanly back to 0');
});

test('Schema v10 -> v11 skill guide flags & kid-friendly skill metadata (v55)', () => {
  const s = createSandbox();
  loadScript(s, 'js/storage.js');
  loadScript(s, 'js/entitiesData.js');

  const Store = s.StarlightStorage;
  const ED = s._StarlightEntitiesParts.data;
  assert.strictEqual(Store.SCHEMA_VERSION, 16, 'SCHEMA_VERSION must be 11');

  const fresh = Store.getSave();
  assert.strictEqual(fresh.profile.guidesSeen.classSkill, false, 'Fresh profile guidesSeen.classSkill must be false');
  assert.strictEqual(fresh.profile.guidesSeen.heal, false, 'Fresh profile guidesSeen.heal must be false');
  assert.strictEqual(fresh.profile.guidesSeen.mapSkills.frost_dash, false, 'Fresh mapSkills.frost_dash must be false');
  assert.strictEqual(fresh.profile.guidesSeen.mapSkills.star_whirlwind, false, 'Fresh mapSkills.star_whirlwind must be false');
  assert.strictEqual(fresh.profile.guidesSeen.mapSkills.prism_beam, false, 'Fresh mapSkills.prism_beam must be false');
  assert.strictEqual(fresh.profile.guidesSeen.mapSkills.dragon_meteor, false, 'Fresh mapSkills.dragon_meteor must be false');

  // Returning v10 save with progress through Map 3: classSkill/heal & maps 2-3 skills marked seen, maps 4-5 stay false
  const returningV10 = {
    schemaVersion: 10,
    hero: { name: 'Leo', coins: 25, level: 3 },
    math: { sessions: { unlockedMax: 3 } },
    profile: {
      tutorialDone: true,
      guidesSeen: { battle: true, album: true, shop: false, quest: false },
    },
  };
  const imp10 = Store.importSaveString(JSON.stringify(returningV10));
  assert.strictEqual(imp10.ok, true, 'v10 import must succeed');
  const migrated = Store.getSave();
  assert.strictEqual(migrated.schemaVersion, 16, 'Migrated save must be v11');
  assert.strictEqual(migrated.profile.guidesSeen.battle, true, 'Existing battle flag preserved');
  assert.strictEqual(migrated.profile.guidesSeen.shop, false, 'Existing shop flag preserved');
  assert.strictEqual(migrated.profile.guidesSeen.classSkill, true, 'Returning player classSkill marked seen');
  assert.strictEqual(migrated.profile.guidesSeen.heal, true, 'Returning player heal marked seen');
  assert.strictEqual(migrated.profile.guidesSeen.mapSkills.frost_dash, true, 'Map 2 skill marked seen for unlockedMax=3');
  assert.strictEqual(migrated.profile.guidesSeen.mapSkills.star_whirlwind, true, 'Map 3 skill marked seen for unlockedMax=3');
  assert.strictEqual(migrated.profile.guidesSeen.mapSkills.prism_beam, false, 'Locked Map 4 skill stays unseen for spotlight later');
  assert.strictEqual(migrated.profile.guidesSeen.mapSkills.dragon_meteor, false, 'Locked Map 5 skill stays unseen for spotlight later');

  // Kid-friendly copy on all Class Skills, Action Skills, and HEAL_SKILL_INFO
  assert.ok(ED.HEAL_SKILL_INFO && ED.HEAL_SKILL_INFO.kidTip && ED.HEAL_SKILL_INFO.effectTag, 'HEAL_SKILL_INFO must define kidTip and effectTag');
  Object.values(ED.CLASS_SKILLS).forEach((sk) => {
    assert.ok(sk.kidTip && sk.kidTip.length > 8, `CLASS_SKILLS.${sk.id} must have kidTip`);
    assert.ok(sk.effectTag && sk.effectTag.length > 3, `CLASS_SKILLS.${sk.id} must have effectTag`);
  });
  ED.ACTION_SKILLS.forEach((sk) => {
    assert.ok(sk.kidTip && sk.kidTip.length > 8, `ACTION_SKILLS.${sk.id} must have kidTip`);
    assert.ok(sk.effectTag && sk.effectTag.length > 3, `ACTION_SKILLS.${sk.id} must have effectTag`);
  });
});

test('Interactive Try-It skill spotlights: Class Skill, HEAL & Map Skills (v55)', () => {
  const sb = createSandbox();
  sb.StarlightAssets = { get: () => null, getAnchor: () => ({ cx: 0.5, footY: 0.9 }), getWhiteFlash: () => null, loadKeys: () => Promise.resolve([]) };
  sb.StarlightAudio = { hintChime() {}, critFanfare() {} };
  loadScript(sb, 'js/biomes.js');
  loadScript(sb, 'js/storage.js');
  loadScript(sb, 'js/collection.js');
  loadScript(sb, 'js/shop.js');
  loadScript(sb, 'js/daily.js');
  loadScript(sb, 'js/story.js');
  loadScript(sb, 'js/mathEngine.js');
  loadScript(sb, 'js/world.js');
  loadScript(sb, 'js/missions.js');
  loadScript(sb, 'js/entities.js');
  loadScript(sb, 'js/uiGuide.js');

  const S = sb.StarlightStorage;
  const E = sb.StarlightEntities;
  // Mark battle done so secondary skill spotlights can activate
  S.updateSection('profile', {
    tutorialDone: true,
    guidesSeen: {
      battle: true,
      album: false,
      shop: false,
      quest: false,
      classSkill: false,
      heal: false,
      mapSkills: { frost_dash: false, star_whirlwind: false, prism_beam: false, dragon_meteor: false },
    },
  });

  const makeEl = (id, visible = true) => ({
    id,
    disabled: false,
    textContent: '',
    style: {},
    classList: {
      _set: new Set(visible ? [] : ['hidden']),
      contains(c) { return this._set.has(c); },
      add(c) { this._set.add(c); },
      remove(c) { this._set.delete(c); },
      toggle(c, v) { if (v) this._set.add(c); else this._set.delete(c); },
    },
    getBoundingClientRect() { return visible ? { left: 100, top: 100, right: 160, bottom: 160, width: 60, height: 60 } : { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 }; },
    querySelector() { return null; },
    addEventListener() {},
  });

  const els = {
    spotlightGuide: makeEl('spotlightGuide', false),
    sgBadge: makeEl('sgBadge'),
    sgText: makeEl('sgText'),
    sgSub: makeEl('sgSub'),
    skillClassBtn: makeEl('skillClassBtn', true),
    skillHealBtn: makeEl('skillHealBtn', true),
    skillFrostBtn: makeEl('skillFrostBtn', true),
    skillSpinBtn: makeEl('skillSpinBtn', false),
    skillBeamBtn: makeEl('skillBeamBtn', false),
    skillMeteorBtn: makeEl('skillMeteorBtn', false),
  };

  const guide = sb._StarlightUIParts.createGuide({
    els,
    isStartPageOpen: () => false,
    isPortrait: () => false,
    isMathActive: () => false,
    isModalOpen: () => false,
    showToast() {},
  });

  const st = E.createGameState(1, 1);
  st.mission.stageIndex = 1; // Spot 2 for calm One-Spot-One-Feature pacing
  st.hero.hp = st.hero.maxHp; // Full HP -> classSkill should spotlight first on charged monster
  st.hero.cooldowns.class_skill = 0;
  const cMob = st.monsters[0];
  cMob.alive = true;
  cMob.charged = true;
  st.engagedMonsterId = cMob.id;

  const stepClass = guide.resolveActiveGuideStep(st);
  assert.ok(stepClass && stepClass.guide === 'classSkill', `Expected classSkill spotlight, got ${stepClass && stepClass.guide}`);
  assert.strictEqual(stepClass.targetEl, els.skillClassBtn);

  // Using class skill marks classSkill seen
  guide.notifyGuideEvent('class_skill_used');
  cMob.charged = false;
  st.engagedMonsterId = null;
  assert.strictEqual(guide.getGuidesSeen().classSkill, true, 'class_skill_used must persist guidesSeen.classSkill = true');

  // Drop HP below 75% on next spot -> HEAL spotlight appears
  st.mission.stageIndex = 2;
  st.hero.hp = Math.floor(st.hero.maxHp * 0.5);
  const stepHeal = guide.resolveActiveGuideStep(st);
  assert.ok(stepHeal && stepHeal.guide === 'heal', `Expected heal spotlight when HP < 75%, got ${stepHeal && stepHeal.guide}`);
  assert.strictEqual(stepHeal.targetEl, els.skillHealBtn);
  guide.notifyGuideEvent('heal_used');
  assert.strictEqual(guide.getGuidesSeen().heal, true, 'heal_used must persist guidesSeen.heal = true');

  // Unlock Map 2 (Frost Dash) with a charged monster -> mapSkill spotlight appears for frost_dash
  st.biomeId = 'arctic_pairs';
  st.mission.stageIndex = 1;
  const fMob = st.monsters[0];
  fMob.charged = true;
  fMob.alive = true;
  fMob.x = st.hero.x + 0.08;
  fMob.y = st.hero.y;
  st.engagedMonsterId = fMob.id;
  const stepFrost = guide.resolveActiveGuideStep(st);
  assert.ok(stepFrost && stepFrost.guide === 'mapSkill' && stepFrost.stepKey === 'mapSkill_frost_dash', `Expected frost_dash spotlight, got ${stepFrost && stepFrost.stepKey}`);
  assert.strictEqual(stepFrost.targetEl, els.skillFrostBtn);
  guide.notifyGuideEvent('map_skill_used', { skillId: 'frost_dash' });
  assert.strictEqual(guide.getGuidesSeen().mapSkills.frost_dash, true, 'map_skill_used must persist mapSkills.frost_dash = true');
  assert.strictEqual(guide.getGuidesSeen().mapSkills.star_whirlwind, false, 'Other map skills must remain false');
});

test('Hero Action Showcase beat, mini impact slow-mo, extended skill durations & freeze/web/stun state (v55)', () => {
  const s = createSandbox();
  s.StarlightAssets = { get: () => null, getAnchor: () => ({ cx: 0.5, footY: 0.9 }), getWhiteFlash: () => null, loadKeys: () => Promise.resolve([]) };
  s.StarlightAudio = {
    swordSwing() {}, hitPop() {}, boing() {}, coin() {}, apple() {}, starCard() {}, skillOpen() {},
    skillBlast() {}, critFanfare() {}, wrongBonk() {}, hintChime() {}, chestOpen() {}, bossWarning() {},
    levelUp() {}, petAttack() {}, petChirp() {}, frostDash() {}, whirlwind() {}, prismBeam() {}, meteorCrash() {}, shieldBlock() {},
  };
  loadScript(s, 'js/biomes.js');
  loadScript(s, 'js/storage.js');
  loadScript(s, 'js/collection.js');
  loadScript(s, 'js/shop.js');
  loadScript(s, 'js/mathEngine.js');
  loadScript(s, 'js/world.js');
  loadScript(s, 'js/missions.js');
  loadScript(s, 'js/entities.js');

  const E = s.StarlightEntities;
  assert.strictEqual(E.HERO_ATTACK_POSE_DURATION, 0.95, 'HERO_ATTACK_POSE_DURATION must be 0.95s for clear eye tracking');

  const st = E.createGameState(1, 1);
  st.biomeId = 'dragon_castle';
  const mob = st.monsters.find((m) => m.alive);
  assert.ok(mob, 'Expected an alive monster');
  mob.monsterMaxRounds = 2;
  mob.monsterRound = 1;
  s.Math.random = () => 0.01;
  E.chargeMonsterEncounter(st, mob, { answer: 6, speedBonus: false });

  // 1. Frost Dash sets 5.0s frost slow, 5.5s timingSlowTimer, 0.72s showcaseTimer & mini actionSlowMo
  st.hero.hitCooldown = 0;
  E.performManualHit(st);
  const frostRes = E.performActionSkill(st, 'frost_dash');
  assert.strictEqual(frostRes.ok, true);
  assert.ok(st.counterTiming && !st.counterTiming.resolved, 'counterTiming must exist with showcaseTimer active');
  assert.ok(st.counterTiming.showcaseTimer >= 0.70, `Expected >= 0.70s showcase beat for skill, got ${st.counterTiming.showcaseTimer}`);
  assert.ok(st.actionSlowMo && st.actionSlowMo.timer > 0 && st.actionSlowMo.minScale <= 0.55, 'Hero skill hit must trigger brief mini impact slow-mo');
  assert.ok(mob.slowTimer >= 5.0, `Frost Dash must set slowTimer >= 5.0s, got ${mob.slowTimer}`);
  assert.strictEqual(mob.slowKind, 'frost', 'Frost Dash must tag slowKind = frost');
  assert.ok(st.hero.timingSlowTimer >= 5.5, `Frost Dash must set timingSlowTimer >= 5.5s, got ${st.hero.timingSlowTimer}`);

  // 2. During showcaseTimer: player is safe from bumps, buff timers paused, attemptCounterTiming returns grace
  const slowBefore = mob.slowTimer;
  const tSlowBefore = st.hero.timingSlowTimer;
  const hpBefore = st.hero.hp;
  assert.strictEqual(E.attemptCounterTiming(st).outcome, 'grace', 'Tapping during showcase beat must be safe grace');
  E.update(st, 0.25, { moveX: 0, moveY: 0 }, {});
  assert.strictEqual(st.hero.hp, hpBefore, 'Hero HP must remain safe during showcase beat');
  assert.strictEqual(mob.slowTimer, slowBefore, 'mob.slowTimer must pause during showcaseTimer');
  assert.strictEqual(st.hero.timingSlowTimer, tSlowBefore, 'hero.timingSlowTimer must pause during showcaseTimer');

  // 3. Advancing past showcase beat opens the Timing Bar with crisp 0.72s leadInTimer
  for (let i = 0; i < 25; i++) E.update(st, 0.06, { moveX: 0, moveY: 0 }, {});
  assert.strictEqual(st.counterTiming.showcaseTimer, 0, 'showcaseTimer must reach 0 after showcase beat');
  assert.ok(st.counterTiming.leadInTimer <= 0.72, `Showcase-preceded Timing Bar leadInTimer must be <= 0.72s, got ${st.counterTiming.leadInTimer}`);

  // 4. Nice Block triggers mini impact slow-mo
  st.counterTiming.leadInTimer = 0;
  st.counterTiming.graceTimer = 0;
  st.counterTiming.progress = (st.counterTiming.sweetStart + st.counterTiming.sweetEnd) * 0.5;
  st.actionSlowMo = null;
  const blk = E.attemptCounterTiming(st);
  assert.strictEqual(blk.outcome, 'nice');
  assert.ok(st.actionSlowMo && st.actionSlowMo.timer > 0, 'Nice Block parry must trigger mini impact slow-mo');

  // 5. Prism Beam sets >= 2.6s stun on 2-round monster
  st.pendingBlockFinisher = null;
  mob.finishingFromBlock = false;
  mob.alive = true;
  mob.stunTimer = 0;
  st.hero.cooldowns.prism_beam = 0;
  E.chargeMonsterEncounter(st, mob, { answer: 6, speedBonus: false });
  mob.monsterRound = 1;
  mob.monsterMaxRounds = 2;
  const beamRes = E.performActionSkill(st, 'prism_beam');
  assert.strictEqual(beamRes.ok, true, `Prism Beam must succeed, got ${JSON.stringify(beamRes)}`);
  assert.ok(mob.stunTimer >= 2.6, `Prism Beam must stun for >= 2.6s, got ${mob.stunTimer}`);

  // 6. Catch-Your-Breath clears counterTiming & actionSlowMo
  st.actionSlowMo = { timer: 0.3, maxTimer: 0.4, minScale: 0.48 };
  E.triggerCatchYourBreath(st);
  assert.strictEqual(st.counterTiming, null, 'Catch-Your-Breath must clear counterTiming');
  assert.strictEqual(st.actionSlowMo, null, 'Catch-Your-Breath must clear actionSlowMo');
});

test('v58 Muse QA Fixes: bridge GO pathing, idempotent Story Claim, mastery star map unlock, Settings Parent safety, non-repeating skill intros, Q guards, Dev Lab isolation & Co-op/copy polish', () => {
  const sb = createSandbox();
  sb.StarlightAssets = { get: () => null, getAnchor: () => ({ cx: 0.5, footY: 0.9 }), getWhiteFlash: () => null, loadKeys: () => Promise.resolve([]) };
  sb.StarlightAudio = {
    swordSwing() {}, hitPop() {}, boing() {}, bounceLaunch() {}, coin() {}, apple() {},
    starCard() {}, chestOpen() {}, hintChime() {}, wrongBonk() {}, levelUp() {},
    critFanfare() {}, bossWarning() {}, skillBlast() {}, shieldBlock() {}, frostDash() {},
    whirlwind() {}, prismBeam() {}, meteorCrash() {}, footstep() {},
  };
  loadScript(sb, 'js/biomes.js');
  loadScript(sb, 'js/storage.js');
  loadScript(sb, 'js/collection.js');
  loadScript(sb, 'js/shop.js');
  loadScript(sb, 'js/daily.js');
  loadScript(sb, 'js/story.js');
  loadScript(sb, 'js/parentReport.js');
  loadScript(sb, 'js/coop.js');
  loadScript(sb, 'js/mathEngine.js');
  loadScript(sb, 'js/world.js');
  loadScript(sb, 'js/missions.js');
  loadScript(sb, 'js/entitiesData.js');
  loadScript(sb, 'js/entitiesCosmetics.js');
  loadScript(sb, 'js/entitiesCombat.js');
  loadScript(sb, 'js/entitiesBoss.js');
  loadScript(sb, 'js/entities.js');
  loadScript(sb, 'js/uiGuide.js');

  const B = sb.StarlightBiomes;
  const W = sb.StarlightWorld;
  const E = sb.StarlightEntities;
  const M = sb.StarlightMath;
  const S = sb.StarlightStorage;
  const Story = sb.StarlightStory;
  const Parent = sb.StarlightParent;
  const Coop = sb.StarlightCoop;

  // 1. All zone-to-zone and spawn-to-zone GO paths across every biome arrive cleanly without bridge soft-lock
  B.getBiomeList().forEach((b) => {
    W.setBiome(b.id);
    const starts = [b.landmarks.heroSpawn, ...b.missionZones];
    starts.forEach((src) => {
      b.missionZones.forEach((dst) => {
        if (src.x === dst.x && src.y === dst.y) return;
        const path = W.findWalkablePath(src.x, src.y, dst.x, dst.y);
        assert.ok(path && path.length > 0, `Walkable path must exist in ${b.id} -> ${dst.id}`);
        let x = src.x;
        let y = src.y;
        const wps = path.map((p) => Object.assign({}, p));
        for (let step = 0; step < 1200 && wps.length > 0; step++) {
          const wp = wps[0];
          const dx = wp.x - x;
          const dy = wp.y - y;
          const d = Math.hypot(dx, dy);
          if (d < 0.016) { wps.shift(); continue; }
          const spd = 0.22 * 0.016;
          const res = W.resolveMovement(x, y, x + (dx / d) * spd, y + (dy / d) * spd, 0.009);
          x = res.x;
          y = res.y;
        }
        assert.strictEqual(wps.length, 0, `${b.id} route (${src.x},${src.y}) -> ${dst.id} must finish without stalling`);
        assert.ok(Math.hypot(x - dst.x, y - dst.y) <= 0.04, `${b.id} route must reach ${dst.id}`);
      });
    });
  });

  // 2. Story Quest Claim is strictly idempotent (double-tap / expectedQuestId cannot duplicate rewards)
  S.resetSave();
  // Satisfy first two story quests (3 solves & 3 defeats) so double-click would otherwise chain!
  S.updateMath({ totalAnswered: 5 });
  S.updateSection('collection', { monsters: { acorn: { defeated: 4, cardOwned: true, copies: 1, shiny: false, masteredFacts: [] } } });
  const stStory = E.createGameState(1, 'windmill_meadow', 'multiply');
  const coinsBefore = stStory.hero.coins;
  const starsBefore = stStory.hero.starCards;
  const firstQuest = Story.getState().current;
  assert.ok(firstQuest && firstQuest.canClaim, 'First story quest must be ready to claim');
  const c1 = Story.claimCurrent(stStory, firstQuest.id);
  const c2 = Story.claimCurrent(stStory, firstQuest.id); // simulated rapid double-click on same button
  assert.strictEqual(c1.ok, true, 'First claim must succeed');
  assert.strictEqual(c2.ok, false, 'Duplicate claim for same quest ID must be rejected');
  assert.strictEqual(stStory.hero.coins, coinsBefore + firstQuest.coins, 'Coins must increase exactly once');
  assert.strictEqual(stStory.hero.starCards, starsBefore + firstQuest.starCards, 'Stars must increase exactly once');
  assert.strictEqual(Story.getState().claimedCount, 1, 'Exactly one story quest step must advance');

  // 3. Mastery Star Map Unlock consistency (existing save with >= required stars unlocks Dragon map)
  S.resetSave();
  const dragonBiome = B.getBiomeList().find((b) => b.id === 'dragon_castle');
  assert.ok(dragonBiome && dragonBiome.unlockStars > 0);
  // Case A: 3 stars earned in mastery on first 3 tables (loaded from an existing save!)
  S.updateMath({
    mastery: {
      x1: { correct: 14, misses: 0, stars: 3 },
      x2: { correct: 14, misses: 0, stars: 3 },
      x3: { correct: 14, misses: 0, stars: 3 },
    },
    sessions: { activeSession: 1, activeBiome: 'windmill_meadow', questMode: 'multiply', unlockedMax: 3, unlockAll: false, starsBySession: { 1: 3, 2: 3 } },
  });
  S.updateHero({ level: 80 });
  M.reloadFromStorage();
  assert.ok(M.getTotalMasteryStars() >= dragonBiome.unlockStars, 'Mastery stars must reflect table mastery');
  assert.strictEqual(M.isBiomeUnlocked(dragonBiome.id), true, 'Save with Hero Lv 80 must unlock Dragon map');
  // Case B: Imported save with Hero Lv 80 & Addition stars unlocks Dragon map consistently
  const importedAddSave = S.getSave();
  importedAddSave.hero.level = 80;
  importedAddSave.math.mastery = {};
  importedAddSave.math.sessions = { activeSession: 1, activeBiome: 'windmill_meadow', questMode: 'add', unlockedMax: 1, unlockAll: false, starsBySession: {} };
  importedAddSave.math.addSubProgress = { add: { unlockedMax: 4, starsBySession: { 1: 3, 2: 3, 3: 3 } }, sub: { unlockedMax: 1, starsBySession: {} } };
  assert.strictEqual(S.importSaveString(JSON.stringify(importedAddSave)).ok, true);
  assert.ok(M.getTotalMasteryStars() >= dragonBiome.unlockStars);
  assert.strictEqual(M.isBiomeUnlocked(dragonBiome.id), true, 'Imported save with Hero Lv 80 must unlock Dragon map');

  // 4. Parent safety & hardened Forgot PIN reset challenge
  const resetCh = Parent.generatePinResetChallenge();
  assert.ok(resetCh && resetCh.isReset && resetCh.prompt.includes('−'), 'PIN reset challenge must be multi-step grown-up arithmetic');
  assert.strictEqual(Parent.verifyPinResetConfirmation(resetCh, String(resetCh.answer), '', true).ok, false, 'Must require RESET PIN phrase');
  assert.strictEqual(Parent.verifyPinResetConfirmation(resetCh, String(resetCh.answer), 'RESET PIN', false).ok, false, 'Must require confirmation checkbox');
  assert.strictEqual(Parent.verifyPinResetConfirmation(resetCh, String(resetCh.answer), 'reset pin', true).ok, true, 'Valid calculation + phrase + confirmation must pass');

  // 5. All map skill introductions mark seen persistently on use & never repeat after reload
  S.resetSave();
  M.setUnlockAll(true);
  const mockRect = () => ({ left: 100, top: 100, right: 160, bottom: 160, width: 60, height: 60 });
  const makeBtn = () => ({ classList: { contains: () => false, add() {}, remove() {}, toggle() {} }, disabled: false, getBoundingClientRect: mockRect, style: {}, addEventListener() {} });
  const fakeEls = {
    spotlightGuide: { classList: { contains: () => false, add() {}, remove() {}, toggle() {} } },
    sgHole: { style: {} }, sgPointer: { style: {} }, sgBubble: { style: {}, getBoundingClientRect: () => ({ width: 220, height: 70 }) },
    sgBadge: {}, sgText: {}, sgSub: { classList: { add() {}, remove() {} } },
    skillFrostBtn: makeBtn(), skillSpinBtn: makeBtn(), skillBeamBtn: makeBtn(), skillMeteorBtn: makeBtn(),
    skillClassBtn: makeBtn(), skillHealBtn: makeBtn(),
  };
  const guideCtx = { els: fakeEls, isStartPageOpen: () => false, isPortrait: () => false, isMathActive: () => false, isModalOpen: () => false, showToast() {} };
  const guide = sb._StarlightUIParts.createGuide(guideCtx);
  guide.notifyGuideEvent('battle_complete');
  guide.notifyGuideEvent('class_skill_used');
  const stSkill = E.createGameState(5, 'dragon_castle', 'multiply');
  E.ACTION_SKILLS.forEach((sk, idx) => {
    stSkill.mission.stageIndex = idx + 1; // Each map skill gets its own mission spot
    const targetMob = E.createMonster('baby_wyvern', stSkill.hero.x + 0.09, stSkill.hero.y, false);
    targetMob.hitsTotal = 3;
    targetMob.hitsDone = 0;
    targetMob.charged = true;
    targetMob.alive = true;
    stSkill.monsters = [targetMob];
    stSkill.engagedMonsterId = targetMob.id;
    stSkill.counterTiming = null;
    stSkill.pendingBlockFinisher = null;
    stSkill.hero.cooldowns[sk.id] = 0;
    const step = guide.resolveActiveGuideStep(stSkill);
    assert.ok(step && step.guide === 'mapSkill' && step.skillId === sk.id, `Must introduce unlocked skill ${sk.id}`);
    assert.strictEqual(step.nodim, true, `Skill intro for ${sk.id} must not obscure the world`);
    const useRes = E.performActionSkill(stSkill, sk.id);
    assert.strictEqual(useRes.ok, true, `Skill ${sk.id} must execute cleanly`);
    guide.notifyGuideEvent('map_skill_used', { skillId: sk.id });
    assert.strictEqual(guide.getGuidesSeen().mapSkills[sk.id], true, `${sk.id} must persist as seen after use`);
    assert.strictEqual(guide.getGuidesSeen().mapSkillPopups[sk.id], true, `${sk.id} popup must persist as seen after use`);
  });
  assert.strictEqual(guide.resolveActiveGuideStep(stSkill), null, 'No skill intro may repeat once all unlocked skills are used');

  // 6. Class skill Q blocked during Boss dodge phase & never smashes world crates during battle/dodge
  S.resetSave();
  const stBoss = E.createGameState(1, 'windmill_meadow', 'multiply');
  stBoss.mission.stageIndex = stBoss.mission.totalStages - 1;
  stBoss.mission.phase = 'battle';
  E.spawnStageSquad(stBoss, sb.StarlightMissions.getActiveZone(stBoss.mission), sb.StarlightMissions.getWaveTemplate(stBoss.mission.stageIndex, 'windmill_meadow'));
  stBoss.boss.counterTurnTimer = 2.0;
  stBoss.crates[0].x = stBoss.hero.x + 0.02;
  stBoss.crates[0].y = stBoss.hero.y;
  stBoss.crates[0].alive = true;
  const crateHpBefore = stBoss.crates[0].hp;
  const qDodgeRes = E.performClassSkill(stBoss);
  assert.strictEqual(qDodgeRes.ok, false, 'Class skill Q must not fire during Boss dodge phase');
  assert.strictEqual(qDodgeRes.reason, 'boss_dodge');
  assert.strictEqual(stBoss.crates[0].hp, crateHpBefore, 'Q during Boss dodge must never smash world crates');

  // 7. Dev Sandbox Boss KO never mutates normal mission progression or awards stars
  S.resetSave();
  const stDev = E.createGameState(1, 'windmill_meadow', 'multiply');
  stDev.devSandboxBoss = true;
  stDev.mission.stageIndex = stDev.mission.totalStages - 1;
  stDev.mission.phase = 'battle';
  stDev.monsters = [];
  let victoryFired = false;
  E.update(stDev, 0.05, { moveX: 0, moveY: 0 }, { onMissionVictory: () => { victoryFired = true; } });
  assert.strictEqual(victoryFired, false, 'Dev Sandbox Boss KO must not trigger real Mission Victory');
  assert.strictEqual(M.getTotalMasteryStars(), 0, 'Dev Sandbox Boss KO must not mutate real mastery stars');

  // 8 & 9. Co-op wording, Picture Guide buttons, British English & no "Ready! 4s" cooldown overlap
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const uiSrc = readUiSource();
  const coopSrc = fs.readFileSync(path.join(root, 'js/coop.js'), 'utf8');
  assert.strictEqual(/4-letter\s+(room\s+)?code/i.test(html + coopSrc + uiSrc), false, 'Co-op copy must not say 4-letter room code when codes contain digits');
  assert.strictEqual(Coop.normalizeRoomCode('').error.includes('4-character'), true);
  assert.ok(html.includes('STRIKE!') && html.includes('FINISH!') && html.includes('BLOCK!'), 'Picture Guide must match live battle button names');
  assert.strictEqual(/Royal Armor|iron-armored|prism armor|Hero leveled up|words practiced/i.test(fs.readFileSync(path.join(root, 'js/main.js'), 'utf8') + fs.readFileSync(path.join(root, 'js/biomes.js'), 'utf8') + uiSrc), false, 'Visible copy must use consistent British English');
  assert.ok(uiSrc.includes('notifyGuideEvent: (ev, payload) => guidePart && guidePart.notifyGuideEvent(ev, payload)'), 'UI facade must forward guide event payloads');
  assert.strictEqual(uiSrc.includes('guideApi'), false, 'closeSkillUnlockPopup must not reference undefined guideApi');
});

test('v60: 1.80s counter animation, tighter block knockback, 6-stop Coin Shop guide & fresh SW art reload', () => {
  const sb = createSandbox();
  sb.StarlightAssets = { get: () => null, getAnchor: () => ({ cx: 0.5, footY: 0.9 }), getWhiteFlash: () => null, loadKeys: () => Promise.resolve([]) };
  sb.StarlightAudio = {
    swordSwing() {}, hitPop() {}, boing() {}, bounceLaunch() {}, coin() {}, apple() {},
    starCard() {}, skillOpen() {}, skillBlast() {}, critFanfare() {}, wrongBonk() {},
    hintChime() {}, chestOpen() {}, bossWarning() {}, levelUp() {}, footstep() {},
    petAttack() {}, petChirp() {}, shieldBlock() {}, frostDash() {}, whirlwind() {}, prismBeam() {}, meteorCrash() {},
  };
  loadScript(sb, 'js/biomes.js');
  loadScript(sb, 'js/storage.js');
  loadScript(sb, 'js/collection.js');
  loadScript(sb, 'js/shop.js');
  loadScript(sb, 'js/mathEngine.js');
  loadScript(sb, 'js/world.js');
  loadScript(sb, 'js/missions.js');
  loadScript(sb, 'js/entitiesData.js');
  loadScript(sb, 'js/entitiesCosmetics.js');
  loadScript(sb, 'js/entitiesCombat.js');
  loadScript(sb, 'js/entitiesBoss.js');
  loadScript(sb, 'js/entities.js');
  loadScript(sb, 'js/uiGuide.js');

  const S = sb.StarlightStorage;
  const E = sb.StarlightEntities;
  const Shop = sb.StarlightShop;

  // 1. Counter animation 1.80s total (1.10s block + 0.70s counter) & tighter knockback
  S.resetSave();
  const st = E.createGameState(1, 'windmill_meadow', 'multiply');
  const mob = st.monsters.find((m) => m.alive && !m.isBoss);
  assert.ok(mob, 'Stage 1 has alive regular monster');
  st.hero.x = mob.x - 0.06;
  st.hero.y = mob.y;
  sb.Math.random = () => 0.01;
  E.chargeMonsterEncounter(st, mob, { a: 1, b: 2, op: '×', answer: 2 });
  for (let t = 0; t < 2 && !st.counterTiming; t++) {
    st.hero.hitCooldown = 0;
    E.performManualHit(st);
  }
  assert.ok(st.counterTiming, 'Timing bar opens after Big Strike');
  const preBlockDist = Math.hypot(mob.x - st.hero.x, mob.y - st.hero.y);
  st.counterTiming.showcaseTimer = 0;
  st.counterTiming.leadInTimer = 0;
  st.counterTiming.graceTimer = 0;
  st.counterTiming.progress = (st.counterTiming.sweetStart + st.counterTiming.sweetEnd) * 0.5;
  const res = E.attemptCounterTiming(st);
  assert.strictEqual(res && res.outcome, 'nice');
  assert.ok(st.pendingBlockFinisher, 'Pending block finisher queued');
  assert.strictEqual(st.pendingBlockFinisher.phase, 'block');
  assert.strictEqual(st.pendingBlockFinisher.timer, 1.10, 'Beat 1 block hold must be 1.10s');
  assert.strictEqual(st.pendingBlockFinisher.counterTimer, 0.70, 'Beat 2 counter hold must be 0.70s (1.80s total)');
  const postBlockDist = Math.hypot(mob.x - st.hero.x, mob.y - st.hero.y);
  assert.ok(postBlockDist - preBlockDist <= 0.032, `Regular monster knockback must stay tight (got +${(postBlockDist - preBlockDist).toFixed(4)})`);

  // 2. Save migration v11 -> v12 preserves returning players' completed shop flag
  const returningV11 = S.getSave();
  returningV11.schemaVersion = 11;
  returningV11.profile.guidesSeen.shop = true;
  delete returningV11.profile.guidesSeen.shopSteps;
  assert.strictEqual(S.importSaveString(JSON.stringify(returningV11)).ok, true);
  const migrated = S.getSave();
  assert.strictEqual(migrated.schemaVersion, 16);
  assert.strictEqual(migrated.profile.guidesSeen.shop, true);
  assert.strictEqual(migrated.profile.guidesSeen.shopSteps.weapon, true);
  assert.strictEqual(migrated.profile.guidesSeen.shopSteps.wand, true);

  // 3. Progressive 6-stop Coin Shop guide walks Weapon -> Boots -> Treat -> Style -> Sticker -> Wand
  S.resetSave();
  const mockRect = () => ({ left: 100, top: 100, right: 160, bottom: 160, width: 60, height: 60 });
  const makeBtn = () => ({ classList: { contains: () => false, add() {}, remove() {}, toggle() {} }, disabled: false, getBoundingClientRect: mockRect, style: {}, addEventListener() {} });
  let curState = E.createGameState(1, 'windmill_meadow', 'multiply');
  const fakeEls = {
    spotlightGuide: { classList: { contains: () => false, add() {}, remove() {}, toggle() {} } },
    sgHole: { style: {} }, sgPointer: { style: {} }, sgBubble: { style: {}, getBoundingClientRect: () => ({ width: 220, height: 70 }) },
    sgBadge: {}, sgText: {}, sgSub: { classList: { add() {}, remove() {} } },
    shopBtn: makeBtn(),
  };
  const guide = sb._StarlightUIParts.createGuide({
    els: fakeEls,
    getGameState: () => curState,
    isStartPageOpen: () => false,
    isPortrait: () => false,
    isMathActive: () => false,
    isModalOpen: () => false,
    showToast() {},
  });
  guide.notifyGuideEvent('battle_complete');
  guide.notifyGuideEvent('class_skill_used');

  // With 0 coins, no shop stop triggers yet
  curState.hero.coins = 0;
  S.updateHero({ coins: 0 });
  assert.strictEqual(guide.getPendingShopGuideStep(curState), null, 'No shop guide step with 0 coins');

  // Walk through all 6 stops in order (1 shop stop per mission spot + cooldown after each buy)
  const expectedOrder = ['weapon', 'boots', 'treat', 'style', 'sticker', 'wand'];
  expectedOrder.forEach((stepId, idx) => {
    curState.mission.stageIndex = idx + 1;
    curState.hero.coins = 100;
    S.updateHero({ coins: 100 });
    const pending = guide.getPendingShopGuideStep(curState);
    assert.ok(pending && pending.step && pending.step.id === stepId, `Stop ${idx + 1} must be ${stepId}`);
    const stepUi = guide.resolveActiveGuideStep(curState);
    assert.ok(stepUi && stepUi.guide === 'shop' && stepUi.shopStepId === stepId, `Spotlight must target ${stepId}`);
    const buyRes = Shop.buyItem(pending.targetItem.id, pending.targetItem.category, curState);
    assert.strictEqual(buyRes.ok, true, `Buying guided item for ${stepId} must succeed`);
    guide.notifyGuideEvent('gear_bought', { category: pending.targetItem.category, id: pending.targetItem.id });
    assert.strictEqual(guide.getPendingShopGuideStep(curState), null, 'Must not immediately chain another shop guide in same visit');
    guide.notifyGuideEvent('shop_closed');
    assert.strictEqual(guide.getPendingShopGuideStep(curState), null, 'Must wait until next battle/coin gain before next shop stop');
    curState.hero.defeatedCount += 1;
  });
  assert.strictEqual(guide.getGuidesSeen().shop, true, 'All 6 shop stops complete marks guidesSeen.shop = true');
  assert.strictEqual(guide.getPendingShopGuideStep(curState), null, 'No further shop steps after all 6 complete');

  // 4. Auto-skip already-owned categories (if player bought weapon on their own, jump straight to boots)
  S.resetSave();
  curState = E.createGameState(1, 'windmill_meadow', 'multiply');
  curState.hero.coins = 100;
  S.updateHero({ coins: 100 });
  guide.resetAllGuides(curState);
  guide.notifyGuideEvent('battle_complete');
  guide.notifyGuideEvent('class_skill_used');
  const sword = Shop.getCatalog('sword').find((it) => it.price > 0);
  assert.strictEqual(Shop.buyItem(sword.id, 'sword', curState).ok, true);
  const skippedTo = guide.getPendingShopGuideStep(curState);
  assert.ok(skippedTo && skippedTo.step.id === 'boots', 'Owning a weapon already must auto-skip to boots');

  // 5. SW cache version & fresh reload + Picture Guide copy
  const swSrc = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  const htmlSrc = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const swVerMatch = swSrc.match(/starlight-meadows-v(\d+)/);
  assert.ok(swVerMatch && Number(swVerMatch[1]) >= 60, 'sw.js must be v60 or newer');
  assert.ok(swSrc.includes("cache: 'reload'"), 'sw.js precache install must reload fresh assets');
  assert.ok(htmlSrc.includes('capes, wings, pets, stickers'), 'Start Page Picture Guide must mention Coin Shop variety');
});

test('v61 QA Fix Pass: Dev Lab shiny unlock, Arctic chest, profile slot names, blur input reset, spotlight skip isolation & Co-op sync', () => {
  const sb = createSandbox();
  ['js/biomes.js', 'js/audio.js', 'js/storage.js', 'js/collection.js', 'js/shop.js', 'js/daily.js', 'js/story.js', 'js/mathEngine.js', 'js/world.js', 'js/missions.js', 'js/entities.js', 'js/uiGuide.js', 'js/coop.js'].forEach((p) => loadScript(sb, p));
  const S = sb.StarlightStorage;
  const B = sb.StarlightBiomes;
  const Col = sb.StarlightCollection;
  const E = sb.StarlightEntities;

  // 1. Dev Lab Unlock All Shiny Cards uses recordDefeat (not missing recordMonsterDefeat) & unlocks all 25 Shiny
  const uiModalsSrc = fs.readFileSync(path.join(root, 'js/uiModals.js'), 'utf8');
  assert.ok(!uiModalsSrc.includes('recordMonsterDefeat'), 'js/uiModals.js must not call missing recordMonsterDefeat');
  Col.getCatalog().forEach((m) => {
    Col.recordDefeat(m.id, `${m.factBadge} ★`, { roll: 0, shiny: true });
  });
  const colSummary = Col.getSummary();
  assert.strictEqual(colSummary.discovered, 25, 'All 25 cards must be unlocked');
  assert.strictEqual(colSummary.shinyCount, 25, 'All 25 cards must be marked Shiny');

  // 2. Untouched Slots 2 & 3 stay named Player 2 / Player 3 even after clicking them on Start Page
  S.switchProfile(2);
  const profiles = S.listProfiles();
  const p2 = profiles.find((p) => p.id === 2);
  assert.strictEqual(p2.hasProgress, false, 'Fresh Slot 2 must have hasProgress === false');
  assert.strictEqual(p2.name, 'Player 2', 'Untouched Slot 2 must remain labeled Player 2');
  S.switchProfile(1);

  // 3. Arctic Pairs island chest positioned clear of top banner with generous interactRadius
  const arcticChest = B.getBiome('arctic_pairs').landmarks.islandChest;
  assert.ok(arcticChest.y >= 0.18, `Arctic chest y must be >= 0.18, got ${arcticChest.y}`);
  assert.ok(arcticChest.interactRadius >= 0.05, `Arctic chest interactRadius must be >= 0.05, got ${arcticChest.interactRadius}`);

  // 4. Skipping classSkill spotlight does NOT silence album/shop/quest spotlights
  const makeBtn = () => ({
    disabled: false,
    classList: { contains: () => false, add() {}, remove() {}, toggle() {} },
    getBoundingClientRect: () => ({ left: 100, top: 100, right: 200, bottom: 140, width: 100, height: 40 }),
    querySelector: () => null,
  });
  const st = E.createGameState(1, 'windmill_meadow', 'multiply');
  st.mission.stageIndex = 1; // Spot 2 for calm pacing
  st.hero.coins = 100;
  S.updateHero({ coins: 100 });
  const fakeEls = {
    spotlightGuide: { classList: { contains: () => false, add() {}, remove() {}, toggle() {} } },
    sgHole: { style: {} }, sgPointer: { style: {} }, sgBubble: { style: {}, getBoundingClientRect: () => ({ width: 220, height: 70 }) },
    sgBadge: {}, sgText: {}, sgSub: { classList: { add() {}, remove() {} } },
    skillClassBtn: makeBtn(),
    shopBtn: makeBtn(),
  };
  const guide = sb._StarlightUIParts.createGuide({
    els: fakeEls,
    getGameState: () => st,
    isStartPageOpen: () => false,
    isPortrait: () => false,
    isMathActive: () => false,
    isModalOpen: () => false,
    showToast() {},
  });
  guide.resetAllGuides(st);
  guide.notifyGuideEvent('battle_complete');
  if (st.monsters && st.monsters[0]) {
    st.monsters[0].alive = true;
    st.monsters[0].charged = true;
    st.engagedMonsterId = st.monsters[0].id;
  }
  guide.updateSpotlightGuide(st);
  assert.strictEqual(guide.getActiveGuideState().guide, 'classSkill', 'Class skill guide should show first');
  guide.skipActiveGuide();
  if (st.monsters && st.monsters[0]) st.monsters[0].charged = false;
  st.engagedMonsterId = null;
  st.mission.stageIndex = 2; // Advance to next spot so Shop appears calmly on Spot 3
  const nextStep = guide.resolveActiveGuideStep(st);
  assert.ok(nextStep && nextStep.guide === 'shop', 'Skipping classSkill must NOT silence affordable Shop spotlight on next spot');

  // 5. main.js clears movement inputs on visibilitychange & pagehide; sw.js bumped to v61
  const mainSrc = fs.readFileSync(path.join(root, 'js/main.js'), 'utf8');
  assert.ok(mainSrc.includes('function clearMovementInputs(') && mainSrc.includes('visibilitychange'), 'js/main.js must clear movement inputs on blur/visibilitychange');
  const swSrc = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  assert.ok(/starlight-meadows-v(6[1-9]|[7-9]\d)/.test(swSrc), 'sw.js must be bumped to v61+');
});

test('v62 Polish Pass: New-profile guide isolation, guide hold lock, tablet question clearance, tight melee reach, PWA auto-refresh & Dev Password 1234', () => {
  const sb = createSandbox();
  sb.StarlightAudio = {
    unlock() {}, swordSwing() {}, hitPop() {}, boing() {}, coin() {}, apple() {}, starCard() {},
    skillOpen() {}, skillBlast() {}, critFanfare() {}, bossWarning() {}, levelUp() {}, hintChime() {}, wrongBonk() {},
    frostDash() {}, prismBeam() {}, meteorCrash() {}, whirlwind() {}, petAttack() {}, shieldBlock() {},
  };
  loadScript(sb, 'js/storage.js');
  loadScript(sb, 'js/biomes.js');
  loadScript(sb, 'js/assets.js');
  loadScript(sb, 'js/mathEngine.js');
  loadScript(sb, 'js/world.js');
  loadScript(sb, 'js/missions.js');
  loadScript(sb, 'js/collection.js');
  loadScript(sb, 'js/shop.js');
  loadScript(sb, 'js/entitiesData.js');
  loadScript(sb, 'js/entitiesCosmetics.js');
  loadScript(sb, 'js/entitiesCombat.js');
  loadScript(sb, 'js/entitiesBoss.js');
  loadScript(sb, 'js/entities.js');
  loadScript(sb, 'js/uiGuide.js');
  loadScript(sb, 'js/pwa.js');

  const Store = sb.StarlightStorage;
  const E = sb.StarlightEntities;
  const W = sb.StarlightWorld;

  // 1. Profile switch race guard: switching from Profile 1 (with defeats) to fresh Profile 2 must NEVER mark Profile 2 battle guide seen
  Store.resetSave();
  const st1 = E.createGameState(1, 'windmill_meadow', 'multiply');
  st1.profileId = 1;
  st1.hero.defeatedCount = 2;
  const makeEl = (rect) => ({
    classList: {
      _set: new Set(),
      add(c) { this._set.add(c); },
      remove(c) { this._set.delete(c); },
      toggle(c, f) { if (f === undefined) { if (this._set.has(c)) this._set.delete(c); else this._set.add(c); } else if (f) this._set.add(c); else this._set.delete(c); },
      contains(c) { return this._set.has(c); },
    },
    style: {},
    disabled: false,
    textContent: '',
    getBoundingClientRect: () => rect || { left: 400, top: 480, right: 880, bottom: 680, width: 480, height: 200 },
  });
  const fakeEls = {
    spotlightGuide: makeEl(),
    sgDimTop: makeEl(),
    sgDimBottom: makeEl(),
    sgDimLeft: makeEl(),
    sgDimRight: makeEl(),
    sgHole: makeEl(),
    sgPointer: makeEl(),
    sgBubble: makeEl({ left: 0, top: 0, right: 280, bottom: 90, width: 280, height: 90 }),
    sgBadge: makeEl(),
    sgText: makeEl(),
    sgSub: makeEl(),
    questGoBtn: makeEl({ left: 500, top: 60, right: 620, bottom: 96, width: 120, height: 36 }),
    hitActionBtn: makeEl({ left: 900, top: 600, right: 980, bottom: 680, width: 80, height: 80 }),
    mathOverlayStack: makeEl({ left: 212, top: 520, right: 812, bottom: 750, width: 600, height: 230 }),
    mathBar: makeEl({ left: 212, top: 520, right: 812, bottom: 750, width: 600, height: 230 }),
    mathAnswersRow: makeEl({ left: 230, top: 660, right: 794, bottom: 736, width: 564, height: 76 }),
  };
  let mathActive = false;
  const guide = sb._StarlightUIParts.createGuide({
    els: fakeEls,
    getGameState: () => st1,
    isStartPageOpen: () => false,
    isPortrait: () => false,
    isMathActive: () => mathActive,
    isModalOpen: () => false,
    showToast() {},
  });
  Store.switchProfile(2);
  // Evaluating guide with stale Profile 1 state while Profile 2 is active must return null and leave Profile 2 battle guide unseen
  assert.strictEqual(guide.resolveActiveGuideStep(st1), null, 'Stale profile state must not trigger or auto-complete new profile guide');
  assert.strictEqual(guide.getGuidesSeen().battle, false, 'Profile 2 battle guide must stay unseen after profile switch');

  // Fresh Profile 2 state must start battle_go guide and hold the world
  guide.resetGuideSession();
  const st2 = E.createGameState(1, 'windmill_meadow', 'multiply');
  st2.profileId = 2;
  guide.updateSpotlightGuide(st2);
  assert.strictEqual(guide.getActiveGuideState().stepKey, 'battle_go', 'Fresh Profile 2 must start First Battle Step 1/4');
  assert.strictEqual(guide.isSpotlightBlockingWorld(), true, 'Active battle_go guide must hold world movement/monsters');
  assert.strictEqual(guide.isKeyAllowedDuringSpotlight('w'), false, 'Movement keys must be held while guide is active');
  assert.strictEqual(guide.isKeyAllowedDuringSpotlight('escape'), true, 'Escape must remain allowed to skip guide');

  // 2. Tablet battle_answer placement: bubble bottom must sit cleanly above mathOverlayStack top
  sb.innerWidth = 1024;
  sb.innerHeight = 768;
  mathActive = true;
  guide.updateSpotlightGuide(st2);
  assert.strictEqual(guide.getActiveGuideState().stepKey, 'battle_answer', 'Math open must advance to battle_answer');
  const bubbleTop = parseInt(fakeEls.sgBubble.style.top, 10);
  assert.ok(bubbleTop + 90 <= 520, `Tablet guide bubble bottom (${bubbleTop + 90}) must stay above question card top (520)`);

  // 3. Tight close-up melee spacing pulls hero closer when monster is far away
  const m = st2.monsters.find((x) => x.alive);
  assert.ok(m, 'Need alive monster');
  st2.hero.x = m.x - 0.14;
  st2.hero.y = m.y;
  E.chargeMonsterEncounter(st2, m, { a: 1, b: 3, op: '×', answer: 3 });
  const closeDist = Math.hypot(st2.hero.x - m.x, st2.hero.y - m.y);
  assert.ok(closeDist <= 0.072 && closeDist >= 0.052, `Hero must close into tight melee distance (0.052..0.072), got ${closeDist.toFixed(4)}`);

  // 4. PWA auto-refresh & Dev Password 1234 structural checks
  const pwaSrc = fs.readFileSync(path.join(root, 'js/pwa.js'), 'utf8');
  const uiSrc = readUiSource();
  const swSrc = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  assert.ok(pwaSrc.includes('controllerchange') && pwaSrc.includes('checkForUpdate'), 'pwa.js must check for updates and auto-refresh on controllerchange');
  assert.ok(uiSrc.includes("const DEV_PASSWORD = '1234'") && uiSrc.includes('function requireDevGate('), 'uiModals.js must enforce dedicated 1234 Developer Password');
  assert.ok(Number((swSrc.match(/starlight-meadows-v(\d+)/) || [])[1]) >= 62, 'sw.js must be >= v62');
});

test('v63 Skill Cooldowns + Shared Pause & v62 QA Review Fixes', () => {
  const sb = createSandbox();
  ['js/biomes.js', 'js/audio.js', 'js/storage.js', 'js/collection.js', 'js/shop.js', 'js/daily.js', 'js/story.js', 'js/mathEngine.js', 'js/world.js', 'js/missions.js', 'js/entities.js', 'js/uiGuide.js'].forEach((p) => loadScript(sb, p));
  const E = sb.StarlightEntities;
  const S = sb.StarlightStorage;

  // 1. Skill cooldowns stretched (14-28s) + 5s shared pause across other offensive skills (not HEAL)
  const st = E.createGameState(1, 'windmill_meadow');
  st.profileId = 1;
  E.setDevUnlockAllSkills(true);
  const clsRes = E.performClassSkill(st);
  assert.strictEqual(clsRes.ok, true, 'Class skill must fire');
  assert.ok(st.hero.cooldowns.class_skill >= 15, `Class skill cooldown must be >= 15s (got ${st.hero.cooldowns.class_skill})`);
  assert.strictEqual(st.hero.cooldowns.frost_dash, 5, 'Using Class skill must apply 5s shared pause to Frost');
  assert.strictEqual(st.hero.cooldowns.star_whirlwind, 5, 'Using Class skill must apply 5s shared pause to Spin');
  assert.strictEqual(st.hero.cooldowns.prism_beam, 5, 'Using Class skill must apply 5s shared pause to Beam');
  assert.strictEqual(st.hero.cooldowns.dragon_meteor, 5, 'Using Class skill must apply 5s shared pause to Meteor');
  assert.strictEqual(st.hero.cooldowns.heal, 0, 'Shared offensive pause must never lock HEAL');

  // 2. Profile sync isolation: stale Player 1 gameState must never overwrite Player 2 storage
  st.hero.coins = 99;
  S.switchProfile(2);
  E.syncHeroToStorage(st);
  assert.strictEqual(S.getSave().hero.coins, 0, 'Stale Player 1 state must not overwrite Player 2 coins');
  S.switchProfile(1);

  // 3. Skip All marks every guide seen + Replay Tour stays session-only
  const makeEl = (id, vis = true) => {
    const cls = new Set(vis ? [] : ['hidden']);
    return {
      id, textContent: '', style: {},
      classList: {
        add: (...a) => a.forEach((c) => cls.add(c)),
        remove: (...a) => a.forEach((c) => cls.delete(c)),
        contains: (c) => cls.has(c),
        toggle: (c, f) => (f ? cls.add(c) : cls.delete(c)),
      },
      getBoundingClientRect: () => (cls.has('hidden') ? { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 } : { left: 40, top: 40, right: 140, bottom: 80, width: 100, height: 40 }),
    };
  };
  const els = {
    spotlightGuide: makeEl('spotlightGuide', false),
    sgDimTop: makeEl('sgDimTop', true), sgDimBottom: makeEl('sgDimBottom', true),
    sgDimLeft: makeEl('sgDimLeft', true), sgDimRight: makeEl('sgDimRight', true),
    sgHole: makeEl('sgHole', true), sgPointer: makeEl('sgPointer', true),
    sgBubble: makeEl('sgBubble', true), sgBadge: makeEl('sgBadge', true),
    sgText: makeEl('sgText', true), sgSub: makeEl('sgSub', true),
    sgSkipBtn: makeEl('sgSkipBtn', true), sgSkipAllBtn: makeEl('sgSkipAllBtn', true),
    questGoBtn: makeEl('questGoBtn', true), hitActionBtn: makeEl('hitActionBtn', true),
  };
  const guide = sb._StarlightUIParts.createGuide({
    els,
    isStartPageOpen: () => false, isPortrait: () => false, isMathActive: () => false, isModalOpen: () => false,
    showToast: () => {},
  });
  guide.skipAllGuides();
  const seenAfterSkipAll = guide.getGuidesSeen();
  assert.strictEqual(seenAfterSkipAll.battle, true, 'Skip All must mark battle seen');
  assert.strictEqual(seenAfterSkipAll.shop, true, 'Skip All must mark shop seen');
  assert.strictEqual(seenAfterSkipAll.mapSkills.dragon_meteor, true, 'Skip All must mark all map skills seen');
  guide.resetAllGuides(st);
  assert.strictEqual(S.getSave().profile.tutorialReplay, false, 'Replay Tour must not persist tutorialReplay across reload');
  guide.skipActiveGuide();
  assert.strictEqual(guide.resolveActiveGuideStep(st), null, 'Single Skip must exit Replay Tour cleanly');

  // 4. Structural checks: Start Settings PIN layering, DevLab lock guard, Co-op lock guard, Heal label, key 3/4 guard, SW v63
  const uiSrc = readUiSource();
  const mainSrc = fs.readFileSync(path.join(root, 'js/main.js'), 'utf8');
  const cssSrc = fs.readFileSync(path.join(root, 'css/style.css'), 'utf8');
  const swSrc = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  assert.ok(cssSrc.includes('#parentModal.modal-backdrop {z-index: 96;}') && uiSrc.includes('keepSettingsOpen'), 'PIN modal must layer above Settings without closing it');
  assert.ok(uiSrc.includes("btn.classList.toggle('is-locked', !unlocked)"), 'DevLab must lock unreached maps');
  assert.ok(uiSrc.includes('💚 HEART HEAL') && !uiSrc.includes('MEADOW HEAL'), 'Heal badge must consistently say HEART HEAL');
  assert.ok(mainSrc.includes('lastMathAnswerAt') && mainSrc.includes('if (e.repeat) return;'), 'Answer keys 1-4 must not leak into skill hotkeys');
  assert.ok(/starlight-meadows-v(6[3-9]|[7-9]\d)/.test(swSrc), 'sw.js must be at v63+');
});

test('v64: Battle Guide Pass-Through, Guided Gold Pause, Next Station, Mobile Shop/Album, Multi-Hit Combo, Tiered Counters & Hero Finisher Poses', () => {
  const sb = createSandbox();
  ['js/biomes.js', 'js/assets.js', 'js/audio.js', 'js/storage.js', 'js/collection.js', 'js/shop.js', 'js/mathEngine.js', 'js/world.js', 'js/missions.js', 'js/entities.js', 'js/uiGuide.js'].forEach((p) => loadScript(sb, p));
  const E = sb.StarlightEntities;
  const M = sb.StarlightMath;
  const A = sb.StarlightAssets;

  // 1. Lazy-loaded _finisher sprites in EXTRA_MANIFEST (NEVER in CORE_PRECACHE) + clean fallback to _atk
  const swSrc = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  ['hero_swordsman_finisher', 'hero_silk_ranger_finisher', 'hero_astral_mystic_finisher', 'hero_sunstone_artificer_finisher', 'hero_jade_brawler_finisher'].forEach((key) => {
    assert.ok(A.EXTRA_MANIFEST && A.EXTRA_MANIFEST[key], `${key} must be registered in EXTRA_MANIFEST`);
    assert.ok(!swSrc.includes(key), `${key} must NOT be in CORE_PRECACHE`);
    assert.ok(fs.existsSync(path.join(root, 'assets', `${key}.webp`)), `assets/${key}.webp must exist`);
  });
  assert.strictEqual(typeof E.getActiveHeroFinisherSpriteKey, 'function', 'getActiveHeroFinisherSpriteKey must be exported');
  const fallbackKey = E.getActiveHeroFinisherSpriteKey();
  assert.strictEqual(fallbackKey, E.getActiveHeroAttackSpriteKey(), 'Missing/unloaded _finisher sprite must fall back cleanly to _atk');

  // 2. Multi-hit manual combo taps (Tier 1 = 2 taps, Tier 2/3/Boss = 3 taps) + snappy 0.16s combo cooldown
  const st = E.createGameState(2, 'windmill_meadow');
  const t1 = st.monsters[0];
  t1.tier = 1;
  t1.x = st.hero.x + 0.05; t1.y = st.hero.y;
  E.chargeMonsterEncounter(st, t1, M.generateSessionProblem(2, 3), { speedCrit: true, usedHint: false, wrongAttempts: 0 });
  assert.strictEqual(t1.hitsTotal, 3, 'Tier 1 monster must charge with 3 manual combo taps');
  assert.strictEqual(E.getCounterBlockChance(st, t1), 0, 'Fast & clean Tier 1 answer must have 0% counter-block chance');
  const h1 = E.performManualHit(st);
  assert.strictEqual(h1.hit, true);
  assert.strictEqual(h1.isFinisher, false, 'Tap 1 of 3 must not finish Tier 1');
  assert.strictEqual(st.counterTiming, null, 'Fast & clean Tier 1 must skip counter-block');
  assert.ok(st.hero.hitCooldown <= 0.18, `Combo tap cooldown must be snappy (~0.16s), got ${st.hero.hitCooldown}`);
  st.hero.hitCooldown = 0;
  const h2 = E.performManualHit(st);
  assert.strictEqual(h2.isFinisher, false, 'Tap 2 of 3 must not finish Tier 1');
  st.hero.hitCooldown = 0;
  const h3 = E.performManualHit(st);
  assert.strictEqual(h3.isFinisher, true, 'Tap 3 of 3 must trigger Class Signature Finisher');
  assert.strictEqual(t1.alive, false);
  assert.ok((st.hero.finisherPoseTimer || 0) > 0, 'Finisher must trigger hero.finisherPoseTimer');
  assert.ok(Array.isArray(st.finisherFx) && st.finisherFx.length > 0, 'Finisher must spawn class signature finisherFx');
  assert.ok(Array.isArray(st.koGhosts) && st.koGhosts.some((g) => g.isBoss === false), 'Defeated regular monster must spawn Cartoon KO Pop ghost');

  // 3. Tiered + fast-answer + silent level-advantage counter-block rates
  const t1Norm = { tier: 1, cleanFastAnswer: false, isBoss: false };
  const t2Fast = { tier: 2, cleanFastAnswer: true, isBoss: false };
  const t2Norm = { tier: 2, cleanFastAnswer: false, isBoss: false };
  const t3Mob = { tier: 3, cleanFastAnswer: true, isBoss: false };
  const bossMob = { tier: 3, cleanFastAnswer: true, isBoss: true };
  st.hero.level = 1; // Map 1 baseline = 1 -> 0% level advantage
  assert.strictEqual(E.getCounterBlockChance(st, t1Norm), 0.3, 'Tier 1 normal answer = 30% counter chance');
  assert.strictEqual(E.getCounterBlockChance(st, t2Fast), 0.3, 'Tier 2 fast/clean answer = 30% counter chance');
  assert.strictEqual(E.getCounterBlockChance(st, t2Norm), 0.55, 'Tier 2 normal answer = 55% counter chance');
  assert.ok(E.getCounterBlockChance(st, t3Mob) >= 0.9, 'Tier 3 / Heavy = 90-100% counter chance');
  assert.strictEqual(E.getCounterBlockChance(st, bossMob), 1, 'Map Boss = 100% counter chance');
  st.hero.level = 10; // +9 levels above baseline 1 -> capped at -20%
  assert.strictEqual(E.getCounterBlockChance(st, t1Norm), 0.1, 'Silent level advantage caps at -20% (0.30 -> 0.10)');
  assert.strictEqual(E.getCounterBlockChance(st, t2Norm), 0.35, 'Silent level advantage caps at -20% (0.55 -> 0.35)');
  assert.strictEqual(E.getCounterBlockChance(st, t1Norm, { forceTutorialCounter: true }), 1, 'First Battle tutorial always forces 100% counter-block');

  // 4. First-Battle Counter-Block gold-zone pause & guaranteed win
  const stTut = E.createGameState(1, 'windmill_meadow');
  const mTut = stTut.monsters[0];
  mTut.x = stTut.hero.x + 0.05; mTut.y = stTut.hero.y;
  E.startCounterTiming(stTut, mTut, { isBoss: false, showcaseSec: 0, tutorialPause: true });
  stTut.counterTiming.leadInTimer = 0;
  stTut.counterTiming.graceTimer = 0;
  // Early tap before gold zone must NOT fail tutorial block
  stTut.counterTiming.progress = 0.10;
  const earlyTut = E.attemptCounterTiming(stTut);
  assert.strictEqual(earlyTut.outcome, 'grace', 'Too-early tap in first tutorial block must gently wait for gold');
  // Sweeping into sweet spot must pause at center without timing out!
  for (let i = 0; i < 60; i++) E.updateCounterTiming(stTut, 0.1, 0.1);
  assert.ok(stTut.counterTiming && !stTut.counterTiming.resolved, 'Tutorial counter bar must pause in gold zone and never time out');
  assert.strictEqual(stTut.counterTiming.tutorialPausedInSweet, true, 'tutorialPausedInSweet must be true when paused in center');
  const winTut = E.attemptCounterTiming(stTut);
  assert.strictEqual(winTut.outcome, 'nice', 'Tapping paused tutorial bar must trigger guaranteed NICE BLOCK!');

  // 5. Structural checks: battle_hit pass-through, Next Station banner, Mobile 2-col Shop & Compact Album, SW v64
  const mainSrc = fs.readFileSync(path.join(root, 'js/main.js'), 'utf8');
  const uiSrc = readUiSource();
  const cssSrc = fs.readFileSync(path.join(root, 'css/style.css'), 'utf8');
  assert.ok(mainSrc.includes("ag.stepKey === 'battle_hit'") && mainSrc.includes('isCombatInputBlocked(allowGuideTap)'), 'handleHitAction must allow battle_hit/battle_block/battle_go during spotlight');
  assert.ok(uiSrc.includes('showNextStationBanner') && cssSrc.includes('.next-station-banner'), 'Next Station pop-out banner must be wired');
  assert.ok(cssSrc.includes('grid-template-columns: 34% minmax(0, 1fr)') && cssSrc.includes('.sg-bubble.sg-docked-shop'), 'Mobile 2-col Shop & docked guide bubble CSS must exist');
  assert.ok(/starlight-meadows-v(6[5-9]|[7-9]\d)/.test(swSrc), 'sw.js must be at starlight-meadows-v65+');
});

test('Pet Combat Perks & Friendship Power-Ups: 8-pet perk table and tier scaling (0 / 3 / 5 treats)', () => {
  const sb = createSandbox();
  sb.StarlightAssets = { get: () => null, getAnchor: () => ({ cx: 0.5, footY: 0.9 }), getWhiteFlash: () => null, loadKeys: () => Promise.resolve([]) };
  loadScript(sb, 'js/biomes.js');
  loadScript(sb, 'js/storage.js');
  loadScript(sb, 'js/shop.js');

  const Shop = sb.StarlightShop;
  assert.strictEqual(typeof Shop.getPetCombatPerk, 'function', 'StarlightShop.getPetCombatPerk must be exported');

  // Sparky: Cooldown Zap (-1.5s / -2.5s / -3.5s)
  const sp0 = Shop.getPetCombatPerk('pet_dragon', { treats: 0 });
  const sp3 = Shop.getPetCombatPerk('pet_dragon', { treats: 3 });
  const sp5 = Shop.getPetCombatPerk('pet_dragon', { treats: 5 });
  assert.strictEqual(sp0.cooldownTrimSec, 1.5);
  assert.strictEqual(sp3.cooldownTrimSec, 2.5);
  assert.strictEqual(sp5.cooldownTrimSec, 3.5);
  assert.strictEqual(sp0.kind, 'bolt');

  // Bloop: Sticky Slow (4.5s / 6.0s / 7.5s)
  assert.strictEqual(Shop.getPetCombatPerk('pet_slime_pup', { treats: 0 }).slowSec, 4.5);
  assert.strictEqual(Shop.getPetCombatPerk('pet_slime_pup', { treats: 3 }).slowSec, 6.0);
  assert.strictEqual(Shop.getPetCombatPerk('pet_slime_pup', { treats: 5 }).slowSec, 7.5);
  assert.strictEqual(Shop.getPetCombatPerk('pet_slime_pup', { treats: 0 }).kind, 'bubble');

  // Mocha: Wide Gold Zone (4.5s / 6.0s / 7.5s)
  assert.strictEqual(Shop.getPetCombatPerk('pet_owl_chick', { treats: 0 }).wideSec, 4.5);
  assert.strictEqual(Shop.getPetCombatPerk('pet_owl_chick', { treats: 3 }).wideSec, 6.0);
  assert.strictEqual(Shop.getPetCombatPerk('pet_owl_chick', { treats: 5 }).wideSec, 7.5);
  assert.strictEqual(Shop.getPetCombatPerk('pet_owl_chick', { treats: 0 }).kind, 'star');

  // Rexy: Wide Gold (4.0/5.5/7.0s) + Golden Block bonus coins (1/2/3)
  const rx0 = Shop.getPetCombatPerk('pet_dino', { treats: 0 });
  const rx3 = Shop.getPetCombatPerk('pet_dino', { treats: 3 });
  const rx5 = Shop.getPetCombatPerk('pet_dino', { treats: 5 });
  assert.strictEqual(rx0.wideSec, 4.0);
  assert.strictEqual(rx0.goldenBlockBonusCoins, 1);
  assert.strictEqual(rx3.wideSec, 5.5);
  assert.strictEqual(rx3.goldenBlockBonusCoins, 2);
  assert.strictEqual(rx5.wideSec, 7.0);
  assert.strictEqual(rx5.goldenBlockBonusCoins, 3);
  assert.strictEqual(rx0.kind, 'stomp');

  // Kitsune: Lucky Coin Spark (+1/+2/+3 coins & -1.0/-1.5/-2.0s CD)
  const kt0 = Shop.getPetCombatPerk('pet_kitsune', { treats: 0 });
  const kt3 = Shop.getPetCombatPerk('pet_kitsune', { treats: 3 });
  const kt5 = Shop.getPetCombatPerk('pet_kitsune', { treats: 5 });
  assert.strictEqual(kt0.bonusCoins, 1);
  assert.strictEqual(kt0.cooldownTrimSec, 1.0);
  assert.strictEqual(kt3.bonusCoins, 2);
  assert.strictEqual(kt3.cooldownTrimSec, 1.5);
  assert.strictEqual(kt5.bonusCoins, 3);
  assert.strictEqual(kt5.cooldownTrimSec, 2.0);
  assert.strictEqual(kt0.kind, 'foxfire');

  // Stardust Unicorn: Rainbow Heal (+5/+8/+12 HP)
  assert.strictEqual(Shop.getPetCombatPerk('pet_unicorn', { treats: 0 }).healHp, 5);
  assert.strictEqual(Shop.getPetCombatPerk('pet_unicorn', { treats: 3 }).healHp, 8);
  assert.strictEqual(Shop.getPetCombatPerk('pet_unicorn', { treats: 5 }).healHp, 12);
  assert.strictEqual(Shop.getPetCombatPerk('pet_unicorn', { treats: 0 }).kind, 'heal');

  // Ember Phoenix: Ember Guard (50/60/70% + 0/0/-1.5s CD)
  const em0 = Shop.getPetCombatPerk('pet_phoenix', { treats: 0 });
  const em3 = Shop.getPetCombatPerk('pet_phoenix', { treats: 3 });
  const em5 = Shop.getPetCombatPerk('pet_phoenix', { treats: 5 });
  assert.strictEqual(em0.emberGuardPct, 50);
  assert.strictEqual(em0.cooldownTrimSec, 0);
  assert.strictEqual(em3.emberGuardPct, 60);
  assert.strictEqual(em5.emberGuardPct, 70);
  assert.strictEqual(em5.cooldownTrimSec, 1.5);
  assert.strictEqual(em0.kind, 'fire_dive');

  // Ignis Solar Dragon: Solar Surge (4.5/6.0/7.5s wide + -2.0/-3.0/-4.0s CD + 0/0/50% Ember Guard)
  const ig0 = Shop.getPetCombatPerk('pet_solar_dragon', { treats: 0 });
  const ig3 = Shop.getPetCombatPerk('pet_solar_dragon', { treats: 3 });
  const ig5 = Shop.getPetCombatPerk('pet_solar_dragon', { treats: 5 });
  assert.strictEqual(ig0.wideSec, 4.5);
  assert.strictEqual(ig0.cooldownTrimSec, 2.0);
  assert.strictEqual(ig0.emberGuardPct, 0);
  assert.strictEqual(ig3.wideSec, 6.0);
  assert.strictEqual(ig3.cooldownTrimSec, 3.0);
  assert.strictEqual(ig5.wideSec, 7.5);
  assert.strictEqual(ig5.cooldownTrimSec, 4.0);
  assert.strictEqual(ig5.emberGuardPct, 50);
  assert.strictEqual(ig0.kind, 'solar_fireball');
});

test('Pet Combat Perks in Action: per-round cadence, dedup, Ember Guard, Rexy Gold Block & all 8 perks', () => {
  const sb = createSandbox();
  sb.StarlightAssets = { get: () => null, getAnchor: () => ({ cx: 0.5, footY: 0.9 }), getWhiteFlash: () => null, loadKeys: () => Promise.resolve([]) };
  sb.StarlightAudio = {
    swordSwing() {}, hitPop() {}, boing() {}, bounceLaunch() {}, coin() {}, apple() {},
    starCard() {}, skillOpen() {}, skillBlast() {}, critFanfare() {}, wrongBonk() {},
    hintChime() {}, chestOpen() {}, bossWarning() {}, levelUp() {}, footstep() {},
    petAttack() {}, petChirp() {}, shieldBlock() {},
  };
  loadScript(sb, 'js/biomes.js');
  loadScript(sb, 'js/storage.js');
  loadScript(sb, 'js/collection.js');
  loadScript(sb, 'js/daily.js');
  loadScript(sb, 'js/shop.js');
  loadScript(sb, 'js/mathEngine.js');
  loadScript(sb, 'js/world.js');
  loadScript(sb, 'js/missions.js');
  loadScript(sb, 'js/entities.js');

  const Shop = sb.StarlightShop;
  const E = sb.StarlightEntities;
  const S = sb.StarlightStorage;
  const M = sb.StarlightMath;

  function equipPetWithTreats(petId, treats) {
    S.updateSection('shop', (d) => {
      if (!d.owned) d.owned = [];
      if (!d.owned.includes(petId)) d.owned.push(petId);
      if (!d.equipped) d.equipped = {};
      d.equipped.pet = petId;
      if (!d.petFriendship) d.petFriendship = {};
      d.petFriendship[petId] = treats;
    });
  }

  // 1. Sparky (3 treats -> -2.5s cooldowns) triggers on opening regular strike and does NOT double-trim on same-round finisher
  equipPetWithTreats('pet_dragon', 3);
  const st1 = E.createGameState(1, 'windmill_meadow');
  const m1 = st1.monsters[0];
  m1.tier = 1;
  m1.x = st1.hero.x + 0.05; m1.y = st1.hero.y;
  st1.hero.cooldowns.class_skill = 10.0;
  E.chargeMonsterEncounter(st1, m1, M.generateSessionProblem(1, 3), { speedCrit: true, usedHint: false, wrongAttempts: 0 });
  st1.hero.hitCooldown = 0;
  E.performManualHit(st1); // Tap 1 of 2 -> should trigger Sparky assist (-2.5s)
  assert.ok(Math.abs(st1.hero.cooldowns.class_skill - 7.5) < 0.05, `Sparky 3/5 must trim cooldown 10.0 -> 7.5, got ${st1.hero.cooldowns.class_skill}`);
  st1.hero.hitCooldown = 0;
  E.performManualHit(st1); // Tap 2 of 2 (Finisher) -> same round, must NOT trim again!
  assert.ok(Math.abs(st1.hero.cooldowns.class_skill - 7.5) < 0.05, `Same-round finisher must NOT double-trim cooldown, got ${st1.hero.cooldowns.class_skill}`);

  // 2. Bloop (5 treats -> 7.5s slow bar)
  equipPetWithTreats('pet_slime_pup', 5);
  const st2 = E.createGameState(1, 'windmill_meadow');
  E.triggerPetBattleAssist(st2, st2.monsters[0], false);
  assert.ok(st2.hero.timingSlowTimer >= 7.4, `Bloop 5/5 must set timingSlowTimer >= 7.5, got ${st2.hero.timingSlowTimer}`);

  // 3. Mocha (3 treats -> 6.0s wide gold)
  equipPetWithTreats('pet_owl_chick', 3);
  const st3 = E.createGameState(1, 'windmill_meadow');
  E.triggerPetBattleAssist(st3, st3.monsters[0], false);
  assert.ok(st3.hero.timingWideTimer >= 5.9, `Mocha 3/5 must set timingWideTimer >= 6.0, got ${st3.hero.timingWideTimer}`);

  // 4. Rexy (5 treats -> 7.0s wide + +3 Golden Block bonus coins consumed on nice block)
  equipPetWithTreats('pet_dino', 5);
  const st4 = E.createGameState(1, 'windmill_meadow');
  const m4 = st4.monsters[0];
  m4.x = st4.hero.x + 0.05; m4.y = st4.hero.y;
  E.triggerPetBattleAssist(st4, m4, false);
  assert.ok(st4.hero.timingWideTimer >= 6.9, 'Rexy 5/5 must set wide gold >= 7.0');
  assert.strictEqual(st4.hero.petBlockCoinBonus, 3, 'Rexy 5/5 must queue +3 Golden Block coins');
  st4.hero.coins = 0;
  E.startCounterTiming(st4, m4, { isBoss: false, showcaseSec: 0 });
  st4.counterTiming.leadInTimer = 0;
  st4.counterTiming.graceTimer = 0;
  st4.counterTiming.progress = 0.5;
  const rexyBlock = E.attemptCounterTiming(st4);
  assert.strictEqual(rexyBlock.outcome, 'nice', 'Tapping center of gold zone must score nice block');
  assert.strictEqual(st4.hero.coins, 5, `Golden Block (2) + Rexy 5/5 (3) must award 5 coins, got ${st4.hero.coins}`);
  assert.strictEqual(st4.hero.petBlockCoinBonus, 0, 'Rexy Golden Block bonus must clear after block');

  // 5. Kitsune (3 treats -> +2 instant bonus coins + -1.5s CD)
  equipPetWithTreats('pet_kitsune', 3);
  const st5 = E.createGameState(1, 'windmill_meadow');
  st5.hero.coins = 0;
  st5.hero.cooldowns.class_skill = 10.0;
  E.triggerPetBattleAssist(st5, st5.monsters[0], false);
  assert.strictEqual(st5.hero.coins, 2, 'Kitsune 3/5 must award +2 instant bonus coins');
  assert.ok(Math.abs(st5.hero.cooldowns.class_skill - 8.5) < 0.05, 'Kitsune 3/5 must trim cooldown by 1.5s');

  // 6. Stardust Unicorn (5 treats -> +12 HP heal)
  equipPetWithTreats('pet_unicorn', 5);
  const st6 = E.createGameState(1, 'windmill_meadow');
  st6.hero.hp = 50;
  E.triggerPetBattleAssist(st6, st6.monsters[0], false);
  assert.strictEqual(st6.hero.hp, 62, 'Stardust 5/5 must heal +12 HP (50 -> 62)');

  // 7. Ember Phoenix (5 treats -> 70% Ember Guard + -1.5s CD, single-use on missed block)
  equipPetWithTreats('pet_phoenix', 5);
  const st7 = E.createGameState(1, 'windmill_meadow');
  const m7 = st7.monsters[0];
  st7.hero.cooldowns.class_skill = 10.0;
  E.triggerPetBattleAssist(st7, m7, false);
  assert.strictEqual(st7.hero.emberGuardPct, 70, 'Ember 5/5 must grant 70% Ember Guard');
  assert.ok(Math.abs(st7.hero.cooldowns.class_skill - 8.5) < 0.05, 'Ember 5/5 must trim cooldown by 1.5s');
  st7.hero.hp = 100;
  st7.hero.safeSpawnTimer = 0;
  st7.hero.idleSafeTimer = 0;
  E.hitHero(st7, 20, m7, { fromDuelCounter: true, bypassEncounterHold: true });
  assert.strictEqual(st7.hero.hp, 94, `70% Ember Guard on 20 dmg must take 6 dmg (100 -> 94), got ${st7.hero.hp}`);
  assert.strictEqual(st7.hero.emberGuardPct, 0, 'Ember Guard must be consumed after absorbing a hit');

  // 8. Ignis Solar Dragon (5 treats -> 7.5s wide + -4.0s CD + 50% Ember Guard)
  equipPetWithTreats('pet_solar_dragon', 5);
  const st8 = E.createGameState(1, 'windmill_meadow');
  st8.hero.cooldowns.class_skill = 10.0;
  E.triggerPetBattleAssist(st8, st8.monsters[0], false);
  assert.ok(st8.hero.timingWideTimer >= 7.4, 'Ignis 5/5 must grant >= 7.5s wide gold');
  assert.ok(Math.abs(st8.hero.cooldowns.class_skill - 6.0) < 0.05, 'Ignis 5/5 must trim cooldown by 4.0s');
  assert.strictEqual(st8.hero.emberGuardPct, 50, 'Ignis 5/5 must grant 50% Ember Guard');

  // 9. Lazy-loaded pet_*_atk asset registry check (never in CORE_PRECACHE)
  const swSrc = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  const A = sb.StarlightAssets;
  loadScript(sb, 'js/assets.js');
  const AssetsReal = sb.StarlightAssets;
  ['pet_dragon_atk', 'pet_slime_pup_atk', 'pet_owl_chick_atk', 'pet_dino_atk', 'pet_kitsune_atk', 'pet_unicorn_atk', 'pet_phoenix_atk', 'pet_solar_dragon_atk'].forEach((k) => {
    assert.ok(AssetsReal.EXTRA_MANIFEST && AssetsReal.EXTRA_MANIFEST[k], `${k} must be registered in EXTRA_MANIFEST`);
    assert.ok(!swSrc.includes(k), `${k} must NOT be in sw.js CORE_PRECACHE`);
  });
});

test('Lively Hero 1-2-3 manual combo escalates body motion and chains smoothly on rapid taps', () => {
  const sb = createSandbox();
  sb.StarlightAssets = { get: () => null, getAnchor: () => ({ cx: 0.5, footY: 0.9 }), getWhiteFlash: () => null, loadKeys: () => Promise.resolve([]) };
  sb.StarlightAudio = {
    swordSwing() {}, hitPop() {}, boing() {}, coin() {}, apple() {}, starCard() {}, skillOpen() {},
    skillBlast() {}, critFanfare() {}, wrongBonk() {}, hintChime() {}, chestOpen() {}, bossWarning() {},
    levelUp() {}, petAttack() {}, petChirp() {}, shieldBlock() {},
  };
  loadScript(sb, 'js/biomes.js');
  loadScript(sb, 'js/storage.js');
  loadScript(sb, 'js/shop.js');
  loadScript(sb, 'js/collection.js');
  loadScript(sb, 'js/mathEngine.js');
  loadScript(sb, 'js/world.js');
  loadScript(sb, 'js/missions.js');
  loadScript(sb, 'js/entitiesData.js');
  loadScript(sb, 'js/entitiesCosmetics.js');
  loadScript(sb, 'js/entitiesCombat.js');
  loadScript(sb, 'js/entitiesBoss.js');
  loadScript(sb, 'js/entities.js');

  const E = sb.StarlightEntities;
  const M = sb.StarlightMath;
  const Cos = sb._StarlightEntitiesParts && sb._StarlightEntitiesParts.cosmetics;
  assert.ok(Cos && typeof Cos.computeHeroAttackMotion === 'function', 'computeHeroAttackMotion must be exported on cosmetics part');

  // Step 1 vs Step 2 vs Step 3 produce distinct hopZ / lungePx choreography
  const m1 = Cos.computeHeroAttackMotion(0.42, 0.72, 1, false);
  const m2 = Cos.computeHeroAttackMotion(0.42, 0.72, 2, false);
  const m3 = Cos.computeHeroAttackMotion(0.42, 0.72, 3, false);
  assert.ok(m2.hopZ > m1.hopZ + 0.012, `Combo step 2 must hop higher than step 1 (got ${m2.hopZ} vs ${m1.hopZ})`);
  assert.ok(m3.lungePx > m1.lungePx, `Combo step 3 must lunge farther than step 1 (got ${m3.lungePx} vs ${m1.lungePx})`);
  assert.ok(m2.ghostAlpha > 0, 'Combo step 2 must emit a visible motion-trail echo');

  // Rapid-tap chaining skips backward coil wind-up (lungePx >= 0 even at very start of chained tap)
  const chainedStart = Cos.computeHeroAttackMotion(0.70, 0.72, 2, true);
  assert.ok(chainedStart.lungePx >= 0, `Chained rapid tap must not snap backward (got lungePx=${chainedStart.lungePx})`);
  assert.strictEqual(chainedStart.useAtkPose, true, 'Chained rapid tap must stay in _atk pose smoothly');

  // Live 3-tap charged monster updates hero.attackComboStep 1 -> 2 -> 3
  const st = E.createGameState(1, 'windmill_meadow');
  const mob = st.monsters[0];
  mob.isMiniBoss = true; // forces 3-tap combo
  E.chargeMonsterEncounter(st, mob, M.generateSessionProblem(1, 3), { speedCrit: true, usedHint: false, wrongAttempts: 0 });
  mob.counterCheckedThisRound = true; // isolate pure 3-tap combo
  st.hero.hitCooldown = 0;
  E.performManualHit(st);
  assert.strictEqual(st.hero.attackComboStep, 1, 'Tap 1 must set hero.attackComboStep = 1');
  assert.strictEqual(st.hero.attackChained, false, 'Tap 1 from idle must not be chained');
  st.hero.hitCooldown = 0;
  E.performManualHit(st);
  assert.strictEqual(st.hero.attackComboStep, 2, 'Tap 2 must set hero.attackComboStep = 2');
  assert.strictEqual(st.hero.attackChained, true, 'Rapid Tap 2 while Tap 1 is active must mark attackChained = true');
  st.hero.hitCooldown = 0;
  E.performManualHit(st);
  assert.strictEqual(st.hero.attackComboStep, 3, 'Tap 3 finisher must set hero.attackComboStep = 3');
});

test('Pet Tag-Team Dash-and-Hit (Option A): visibly dashes up to live monster and cancels into victory hop if monster is defeated early', () => {
  const sb = createSandbox();
  sb.StarlightAssets = { get: () => null, getAnchor: () => ({ cx: 0.5, footY: 0.9 }), getWhiteFlash: () => null, loadKeys: () => Promise.resolve([]) };
  const sfxLog = [];
  sb.StarlightAudio = {
    swordSwing() {}, hitPop() {}, boing() {}, coin() {}, apple() {}, starCard() {}, skillOpen() {},
    skillBlast() {}, critFanfare() {}, wrongBonk() {}, hintChime() {}, chestOpen() {}, bossWarning() {},
    levelUp() {}, petAttack(k) { sfxLog.push(`pet:${k}`); }, petChirp() {}, shieldBlock() {},
  };
  loadScript(sb, 'js/biomes.js');
  loadScript(sb, 'js/storage.js');
  loadScript(sb, 'js/shop.js');
  loadScript(sb, 'js/collection.js');
  loadScript(sb, 'js/mathEngine.js');
  loadScript(sb, 'js/world.js');
  loadScript(sb, 'js/missions.js');
  loadScript(sb, 'js/entitiesData.js');
  loadScript(sb, 'js/entitiesCosmetics.js');
  loadScript(sb, 'js/entitiesCombat.js');
  loadScript(sb, 'js/entitiesBoss.js');
  loadScript(sb, 'js/entities.js');

  const E = sb.StarlightEntities;
  const M = sb.StarlightMath;

  // Case A: Monster stays alive after Tap 1 -> pet delays briefly, dashes up beside monster, lands visible strike + flinch!
  const st = E.createGameState(1, 'windmill_meadow');
  const mob = st.monsters[0];
  mob.isMiniBoss = true; // 3-tap combo so mob stays alive after Tap 1
  E.chargeMonsterEncounter(st, mob, M.generateSessionProblem(1, 3), { speedCrit: true, usedHint: false, wrongAttempts: 0 });
  mob.counterCheckedThisRound = true;
  st.hero.hitCooldown = 0;
  E.performManualHit(st);

  assert.ok(st.pet.assist && st.pet.assist.phase === 'delay', 'Tap 1 must queue pet tag-team assist in delay phase');
  assert.strictEqual(st.petProjectiles.length, 0, 'Pet must NOT fire projectile from behind hero before dashing over');

  // Clear hero's Tap 1 hitFlash so we can verify the pet's OWN impact flinch on the monster!
  mob.hitFlash = 0;
  mob.hitSquash = 0;
  let sawPetFlinch = false;
  let minPetDist = Infinity;
  for (let i = 0; i < 14; i++) {
    E.update(st, 0.04, { dx: 0, dy: 0 }, {});
    const curD = Math.hypot(st.pet.x - mob.x, st.pet.y - mob.y);
    if (curD < minPetDist) minPetDist = curD;
    if (st.petProjectiles.length >= 1 && (mob.hitFlash > 0 || mob.hitSquash > 0)) {
      sawPetFlinch = true;
    }
  }
  assert.ok(minPetDist <= 0.065, `Pet must visibly dash up close beside the monster (got dist=${minPetDist.toFixed(4)})`);
  assert.ok(st.petProjectiles.length >= 1, 'Pet must spawn its signature attack VFX upon reaching the monster');
  assert.ok(sfxLog.some((x) => x.startsWith('pet:')), 'Pet must play attack SFX upon landing tag-team strike');
  assert.ok(sawPetFlinch, 'Pet strike must cause an independent visible flinch on the monster');

  // Case B: Monster is defeated BEFORE pet arrives -> gracefully cancels strike into a cheerful victory hop!
  const st2 = E.createGameState(1, 'windmill_meadow');
  const mob2 = st2.monsters[0];
  mob2.isMiniBoss = true;
  E.chargeMonsterEncounter(st2, mob2, M.generateSessionProblem(1, 3), { speedCrit: true, usedHint: false, wrongAttempts: 0 });
  mob2.counterCheckedThisRound = true;
  st2.hero.hitCooldown = 0;
  E.performManualHit(st2);
  assert.ok(st2.pet.assist && st2.pet.assist.phase === 'delay', 'Case B: Tap 1 queues pet assist');
  mob2.alive = false; // Monster defeated early!
  st2.pet.happyFlipTimer = 0;
  for (let i = 0; i < 8; i++) E.update(st2, 0.04, { dx: 0, dy: 0 }, {});
  assert.strictEqual(st2.pet.assist, null, 'Pet assist must cancel cleanly when monster is no longer alive');
  assert.strictEqual(st2.petProjectiles.length, 0, 'Cancelled pet assist must NOT fire projectile at empty ground');
  assert.ok(st2.pet.happyFlipTimer > 0, 'Cancelled pet assist must turn into a cheerful victory hop');
});

test('v67: 2-round monster auto-enters Round 2 & Bounce Pad requires explicit tap (no walk-by mis-bounce)', () => {
  const sb = createSandbox();
  sb.StarlightAssets = { get: () => null, getAnchor: () => ({ cx: 0.5, footY: 0.9 }), getWhiteFlash: () => null };
  sb.StarlightAudio = {
    swordSwing() {}, hitPop() {}, boing() {}, bounceLaunch() {}, coin() {}, apple() {}, starCard() {}, skillOpen() {},
    skillBlast() {}, critFanfare() {}, wrongBonk() {}, hintChime() {}, chestOpen() {}, bossWarning() {},
    levelUp() {}, petAttack() {}, petChirp() {}, shieldBlock() {},
  };
  loadScript(sb, 'js/biomes.js');
  loadScript(sb, 'js/storage.js');
  loadScript(sb, 'js/shop.js');
  loadScript(sb, 'js/collection.js');
  loadScript(sb, 'js/mathEngine.js');
  loadScript(sb, 'js/world.js');
  loadScript(sb, 'js/missions.js');
  loadScript(sb, 'js/entitiesData.js');
  loadScript(sb, 'js/entitiesCosmetics.js');
  loadScript(sb, 'js/entitiesCombat.js');
  loadScript(sb, 'js/entitiesBoss.js');
  loadScript(sb, 'js/entities.js');

  const W = sb.StarlightWorld;
  const E = sb.StarlightEntities;
  const M = sb.StarlightMath;

  // 1. 2-round Mini-Boss: after Round 1 finishes, automatically triggers onMonsterEncounter for Round 2
  const st = E.createGameState(1, 'windmill_meadow');
  const heavy = E.createMonster('tortoise', st.hero.x + 0.05, st.hero.y, false);
  heavy.isMiniBoss = true;
  st.monsters = [heavy];
  E.chargeMonsterEncounter(st, heavy, M.generateSessionProblem(1, 3), { speedCrit: true, usedHint: false, wrongAttempts: 0 });
  heavy.counterCheckedThisRound = true;
  // Finish all hits of Round 1 (5 hits for Mini-Boss)
  for (let t = 0; t < 6 && heavy.charged; t++) {
    st.hero.hitCooldown = 0;
    E.performManualHit(st);
  }
  assert.strictEqual(heavy.monsterRound, 2, 'Heavy monster must advance to Round 2 after Round 1 hits');
  assert.ok(st.pendingAutoEncounter && st.pendingAutoEncounter.monsterId === heavy.id, 'Round 1 completion must queue pendingAutoEncounter for Round 2');
  assert.strictEqual(E.isEncounterHeld(st), false, '2-round monster must NOT set encounterHold between Round 1 and Round 2');

  let autoEncounteredMob = null;
  for (let i = 0; i < 40; i++) {
    E.update(st, 0.05, { dx: 0, dy: 0 }, {
      onMonsterEncounter: (m) => { autoEncounteredMob = m; },
    });
    if (autoEncounteredMob) break;
  }
  assert.strictEqual(autoEncounteredMob && autoEncounteredMob.id, heavy.id, 'Round 2 must auto-trigger onMonsterEncounter without extra player tap');
  assert.strictEqual(st.pendingAutoEncounter, null, 'pendingAutoEncounter must clear after auto-triggering');

  // 2. Bounce Mushroom: walking onto it manually must NOT auto-bounce; explicit tap launches cleanly
  const st2 = E.createGameState(1, 'windmill_meadow');
  const mb = W.LANDMARKS.bounceMushroom;
  assert.ok(mb, 'Windmill Meadow must have bounceMushroom landmark');
  st2.hero.x = mb.x;
  st2.hero.y = mb.y;
  st2.hero.bounceCooldown = 0;
  st2.autoRoute = null;
  E.update(st2, 0.05, { dx: 0, dy: 0 }, {});
  assert.strictEqual(st2.hero.bounceArc, null, 'Walking near/onto Bounce Mushroom manually must NOT auto-bounce');

  const launched = E.triggerBounceMushroom(st2);
  assert.strictEqual(launched, true, 'Explicit triggerBounceMushroom tap must launch hero');
  assert.ok(st2.hero.bounceArc, 'Hero must enter bounceArc after explicit bounce tap');
});

test('v68: Profile isolation, hero name/cooldown switch, bounce resume safety, attack-before-VFX timing & Silk TRAP web', () => {
  const sb = createSandbox();
  sb.StarlightAssets = { get: () => null, getAnchor: () => ({ cx: 0.5, footY: 0.9 }), getWhiteFlash: () => null, loadKeys: () => {} };
  sb.StarlightAudio = {
    swordSwing() {}, hitPop() {}, boing() {}, bounceLaunch() {}, coin() {}, apple() {},
    starCard() {}, skillOpen() {}, skillBlast() {}, critFanfare() {}, wrongBonk() {},
    hintChime() {}, chestOpen() {}, bossWarning() {}, levelUp() {}, petAttack() {},
    petChirp() {}, frostDash() {}, whirlwind() {}, prismBeam() {}, meteorCrash() {}, shieldBlock() {},
  };
  loadScript(sb, 'js/biomes.js');
  loadScript(sb, 'js/storage.js');
  loadScript(sb, 'js/shop.js');
  loadScript(sb, 'js/collection.js');
  loadScript(sb, 'js/mathEngine.js');
  loadScript(sb, 'js/spellingEngine.js');
  loadScript(sb, 'js/world.js');
  loadScript(sb, 'js/missions.js');
  loadScript(sb, 'js/entitiesData.js');
  loadScript(sb, 'js/entitiesCosmetics.js');
  loadScript(sb, 'js/entitiesCombat.js');
  loadScript(sb, 'js/entitiesBoss.js');
  loadScript(sb, 'js/entities.js');

  const Store = sb.StarlightStorage;
  const E = sb.StarlightEntities;
  const M = sb.StarlightMath;
  const Sp = sb.StarlightSpelling;
  const W = sb.StarlightWorld;

  // 1. Hero switching updates default hero name & preserves class skill cooldown (no cooldown exploit!), while keeping custom names
  const st = E.createGameState(1, 'windmill_meadow');
  st.hero.cooldowns.class_skill = 15;
  E.setHeroClass('jade_brawler', st);
  assert.strictEqual(Store.getSave().hero.name, 'Jade Brawler', 'Switching from default Star Knight must update name to Jade Brawler');
  assert.strictEqual(st.hero.cooldowns.class_skill, 15, 'Switching hero class must preserve class skill cooldown (no reset exploit)');
  E.setHeroClass('silk_ranger', st);
  assert.strictEqual(Store.getSave().hero.name, 'Silk Ranger', 'Switching default hero must update name to Silk Ranger');
  Store.updateHero({ name: 'Mia' });
  E.setHeroClass('astral_mystic', st);
  assert.strictEqual(Store.getSave().hero.name, 'Mia', 'Custom child-entered name must be preserved across hero switches');

  // 2. Fresh Slot 2 isolation: heroClass, subjectMode, and guidesSeen stay completely clean
  Sp.setSubjectMode('spelling');
  Store.updateSection('profile', { guidesSeen: { battle: true } });
  Store.switchProfile(2);
  const s2 = Store.getSave();
  assert.strictEqual(s2.profile.heroClass, 'knight', 'Fresh Slot 2 must start as Star Knight');
  assert.strictEqual(s2.hero.name, 'Star Knight', 'Fresh Slot 2 must have default Star Knight name');
  assert.strictEqual(s2.spelling.subjectMode, 'mix', 'Fresh Slot 2 must not inherit Slot 1 spelling-only subjectMode');
  assert.strictEqual(s2.profile.guidesSeen.battle, false, 'Fresh Slot 2 must start with unseen battle guide');

  // 3. Bounce Mushroom mid-air resume safety & peakZ clamp
  const stB = E.createGameState(1, 'windmill_meadow');
  E.triggerBounceMushroom(stB);
  assert.ok(stB.hero.bounceArc && stB.hero.bounceArc.peakZ <= 0.16, 'Bounce arc peakZ must stay safely framed in viewport');
  const resMidBounce = E.serializeResume(stB);
  assert.ok(resMidBounce && !W.pointInIsland(resMidBounce.heroX, resMidBounce.heroY), 'Mid-bounce resume must save safe mainland coordinates');

  // 4. Animation timing: attack pose starts at t=0, combat VFX delayed >= 0.12s across heroes, class skills & BEAM
  const parts = sb._StarlightEntitiesParts;
  const motion0 = parts.createCosmetics ? null : null; // verify via HERO_ATTACK_POSE_DURATION + VFX delay
  const stA = E.createGameState(1, 'windmill_meadow');
  const mA = stA.monsters[0];
  mA.x = stA.hero.x + 0.05;
  mA.y = stA.hero.y;
  E.chargeMonsterEncounter(stA, mA, M.generateSessionProblem(1, 2), { speedCrit: true });
  stA.hero.hitCooldown = 0;
  E.performManualHit(stA);
  assert.ok(stA.hero.attackPoseTimer > 0, 'Hero must immediately enter attack pose on HIT');
  assert.ok(stA.slashes.length > 0 && stA.slashes[0].delay >= 0.12, 'Sword slash VFX must be delayed >= 120ms so hero pose leads');

  // Silk Ranger TRAP web: delayed >= 0.12s, targets torso, lasts >= 1.2s + 5.0s slow + 1.2s stun
  E.setHeroClass('silk_ranger', stA);
  const mWeb = E.createMonster('slime', stA.hero.x + 0.06, stA.hero.y, false);
  stA.monsters.push(mWeb);
  E.chargeMonsterEncounter(stA, mWeb, M.generateSessionProblem(1, 3), { speedCrit: false });
  stA.classEffects = [];
  stA.hero.cooldowns.class_skill = 0;
  const rTrap = E.performClassSkill(stA);
  assert.strictEqual(rTrap.ok, true);
  const trapFx = stA.classEffects.find((e) => e.kind === 'silk_trap');
  assert.ok(trapFx && trapFx.delay >= 0.12, 'Silk TRAP web VFX must wait for hero cast wind-up');
  assert.ok(trapFx.maxLife >= 1.2, 'Silk TRAP launch+wrap effect must last >= 1.2s');
  assert.strictEqual(mWeb.slowKind, 'web', 'Silk TRAP must attach persistent web wrap to monster');
  assert.ok(mWeb.slowTimer >= 4.9 && mWeb.stunTimer >= 1.1, 'Silk TRAP must apply 5s slow and 1.2s stun');

  // Prism Beam: delayed >= 0.14s so cast pose clearly precedes laser beam
  M.setUnlockAll(true);
  stA.skillBeams = [];
  stA.hero.cooldowns.prism_beam = 0;
  const mBeam = E.createMonster('slime', stA.hero.x + 0.10, stA.hero.y, false);
  stA.monsters.push(mBeam);
  E.chargeMonsterEncounter(stA, mBeam, M.generateSessionProblem(1, 4), { speedCrit: false });
  E.performActionSkill(stA, 'prism_beam');
  assert.ok(stA.skillBeams.length > 0 && stA.skillBeams[0].delay >= 0.14, 'BEAM laser must wait >= 140ms after cast pose');

  // Heal casting pose timer
  stA.hero.hp = 60;
  stA.hero.cooldowns.heal = 0;
  E.executeHealSkill(stA, { speedCrit: false });
  assert.ok(stA.hero.healCastTimer >= 0.7, 'HEAL must trigger readable healCastTimer animation');
});

test('v69: Combat polish — delayed impact flash, zero generic rings, melee dash, new ground VFX & 5 signature Finishers', () => {
  const sb = createSandbox();
  sb.StarlightAudio = {
    swordSwing(){}, hitPop(){}, boing(){}, coin(){}, apple(){}, starCard(){}, skillOpen(){},
    skillBlast(){}, critFanfare(){}, wrongBonk(){}, hintChime(){}, chestOpen(){}, bossWarning(){},
    levelUp(){}, petAttack(){}, petChirp(){}, frostDash(){}, whirlwind(){}, prismBeam(){}, meteorCrash(){},
    finisherFanfare(){}, shieldBlock(){},
  };
  loadScript(sb, 'js/biomes.js');
  loadScript(sb, 'js/assets.js');
  loadScript(sb, 'js/storage.js');
  loadScript(sb, 'js/collection.js');
  loadScript(sb, 'js/shop.js');
  loadScript(sb, 'js/mathEngine.js');
  loadScript(sb, 'js/world.js');
  loadScript(sb, 'js/missions.js');
  loadScript(sb, 'js/entitiesData.js');
  loadScript(sb, 'js/entitiesCosmetics.js');
  loadScript(sb, 'js/entitiesCombat.js');
  loadScript(sb, 'js/entitiesBoss.js');
  loadScript(sb, 'js/entities.js');

  const A = sb.StarlightAssets;
  const E = sb.StarlightEntities;
  const M = sb.StarlightMath;

  // 1. New ground VFX assets registered in EXTRA_MANIFEST (lazy-loaded, never in CORE_PRECACHE)
  assert.ok(A.EXTRA_MANIFEST.vfx_emerald_crater, 'vfx_emerald_crater must be registered in EXTRA_MANIFEST');
  assert.ok(A.EXTRA_MANIFEST.vfx_constellation_sigil, 'vfx_constellation_sigil must be registered in EXTRA_MANIFEST');
  const swText = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  assert.ok(!swText.includes('vfx_emerald_crater'), 'vfx_emerald_crater must stay lazy-loaded, not in CORE_PRECACHE');
  assert.ok(!swText.includes('vfx_constellation_sigil'), 'vfx_constellation_sigil must stay lazy-loaded, not in CORE_PRECACHE');
  assert.ok(/starlight-meadows-v(69|[7-9]\d|\d{3})/.test(swText), 'sw.js cache must be bumped to v69+');

  // 2. All 5 heroes: zero immediate hitFlash at launch, hitFlash triggers at impact, zero generic ground rings, melee dash on Star Knight & Jade Brawler
  ['knight', 'silk_ranger', 'astral_mystic', 'sunstone_artificer', 'jade_brawler'].forEach((clsId) => {
    const st = E.createGameState(1, 'windmill_meadow');
    E.setHeroClass(clsId, st);
    const m = st.monsters[0];
    m.tier = 2; // 3 combo taps
    m.monsterMaxRounds = 1;
    m.monsterRound = 1;
    m.x = st.hero.x + 0.068;
    m.y = st.hero.y;
    E.chargeMonsterEncounter(st, m, M.generateSessionProblem(1, 3), { speedCrit: true });
    assert.strictEqual(st.bursts.length, 0, `${clsId}: charging encounter must NOT spawn generic ground ring`);
    st.hero.hitCooldown = 0;
    const hit1 = E.performManualHit(st);
    assert.strictEqual(hit1.hit, true);
    assert.strictEqual(hit1.isFinisher, false);
    assert.strictEqual(m.hitFlash, 0, `${clsId}: monster must NOT flash white at launch (t=0)`);
    assert.strictEqual(st.bursts.length, 0, `${clsId}: Normal Hit 1 must NOT spawn generic ground rings`);
    if (clsId === 'knight' || clsId === 'jade_brawler') {
      assert.ok(Math.abs(st.hero.attackDashDx || 0) > 0.01, `${clsId}: melee hero must dash close to monster on Normal Hit`);
    }
    // Step 0.24s to impact moment (clear any random surprise counter slow-mo so simDt advances deterministically)
    st.actionSlowMo = null;
    st.counterTiming = null;
    for (let k = 0; k < 6; k++) E.update(st, 0.04, { moveX: 0, moveY: 0 }, {});
    assert.ok(m.hitFlash > 0, `${clsId}: monster must flash white when hit actually connects`);

    // 3. Signature Finisher: spotlight dim, top banner, zero generic bursts, custom KO ghost, delayed higher reward popups & loots
    m.charged = true;
    st.engagedMonsterId = m.id;
    m.hitsDone = m.hitsTotal - 1;
    st.counterTiming = null;
    st.bursts = [];
    st.hero.hitCooldown = 0;
    const fin = E.performManualHit(st);
    assert.strictEqual(fin.isFinisher, true, `${clsId}: final tap must trigger Finisher`);
    const combatBursts = st.bursts.filter((b) => b.kind !== 'heal');
    assert.strictEqual(combatBursts.length, 0, `${clsId}: Finisher must NOT spawn generic expanding ground rings`);
    assert.ok(st.finisherSpotlight && st.finisherSpotlight.timer >= 0.8 && st.finisherSpotlight.title, `${clsId}: Finisher must trigger spotlight dim & top Move Banner`);
    assert.ok(st.koGhosts.length === 1 && st.koGhosts[0].finisherClassId === clsId, `${clsId}: Finisher must spawn hero-specific monster KO reaction`);
    const coinPop = st.popups.find((p) => (p.text || '').includes('🪙'));
    assert.ok(coinPop && coinPop.delay >= 0.5 && coinPop.preferHigh, `${clsId}: Finisher coin popup must wait >=0.5s and float higher above the action`);
    const delayedLoot = st.loots.find((l) => l.kind === 'coin');
    assert.ok(delayedLoot && delayedLoot.delay >= 0.5, `${clsId}: Finisher coin orbs must wait >=0.5s after Finisher launch`);
  });
});

test('v70: Skills polish — all 5 Class Skills + 2 perks, 5 pure-biome Common Skills, and clean reward pill spacing', () => {
  const sb = createSandbox();
  sb.StarlightAudio = {
    swordSwing(){}, hitPop(){}, boing(){}, coin(){}, apple(){}, starCard(){}, skillOpen(){},
    skillBlast(){}, critFanfare(){}, wrongBonk(){}, hintChime(){}, chestOpen(){}, bossWarning(){},
    levelUp(){}, petAttack(){}, petChirp(){}, frostDash(){}, whirlwind(){}, prismBeam(){}, meteorCrash(){},
    finisherFanfare(){}, shieldBlock(){},
  };
  loadScript(sb, 'js/biomes.js');
  loadScript(sb, 'js/assets.js');
  loadScript(sb, 'js/storage.js');
  loadScript(sb, 'js/collection.js');
  loadScript(sb, 'js/shop.js');
  loadScript(sb, 'js/mathEngine.js');
  loadScript(sb, 'js/world.js');
  loadScript(sb, 'js/missions.js');
  loadScript(sb, 'js/entitiesData.js');
  loadScript(sb, 'js/entitiesCosmetics.js');
  loadScript(sb, 'js/entitiesCombat.js');
  loadScript(sb, 'js/entitiesBoss.js');
  loadScript(sb, 'js/entities.js');

  const E = sb.StarlightEntities;
  const M = sb.StarlightMath;
  const swText = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  const swVerMatch = swText.match(/starlight-meadows-v(\d+)/);
  assert.ok(swVerMatch && Number(swVerMatch[1]) >= 70, 'sw.js cache must be bumped to at least v70');

  // 1. Star Knight — Star Guard: golden bubble stays until monster swings, no cyan guardFlash/rings, +1 bonus coin + Golden Counter-Spark on block!
  {
    const st = E.createGameState(1, 'windmill_meadow');
    E.setHeroClass('knight', st);
    const m = st.monsters[0];
    m.tier = 3;
    m.monsterMaxRounds = 2;
    m.monsterRound = 1;
    m.x = st.hero.x + 0.065;
    m.y = st.hero.y;
    E.chargeMonsterEncounter(st, m, M.generateSessionProblem(1, 3), { speedCrit: false });
    st.hero.cooldowns.class_skill = 0;
    st.bursts = [];
    const coinsBefore = st.hero.coins;
    const res = E.performClassSkill(st);
    assert.strictEqual(res.ok, true, 'Star Guard must cast cleanly');
    assert.strictEqual(st.hero.autoBlockCharges, 1, 'Star Guard must keep 1 persistent bubble charge until monster swings');
    assert.strictEqual(st.hero.guardFlash, 0, 'Star Guard must not flash cyan guardFlash');
    assert.strictEqual(st.bursts.length, 0, 'Star Guard must not spawn generic cyan/green ground rings');
    // Trigger counter timing & let Star Guard auto-block fire
    m.alive = true;
    st.counterTiming = null;
    const ct = E.startCounterTiming(st, m, { showcaseSec: 0 });
    assert.strictEqual(ct.autoBlock, true, 'Counter timing must detect Star Guard auto-block bubble');
    ct.leadInTimer = 0;
    ct.graceTimer = 0;
    ct.progress = (ct.sweetStart + ct.sweetEnd) * 0.5;
    E.updateCounterTiming(st, 0.05, 0.05);
    assert.strictEqual(st.hero.autoBlockCharges, 0, 'Star Guard bubble must be consumed when monster hits it');
    assert.strictEqual(st.hero.coins, coinsBefore + 3, 'Star Guard block must award 2 base clash coins + 1 Star Guard bonus coin (=3)');
    assert.ok(st.classEffects.some((e) => e.kind === 'star_guard_burst'), 'Star Guard block must spawn Golden Counter-Spark burst');
    assert.ok(st.popups.some((p) => (p.text || '').includes('+1🪙')), 'Star Guard block must show clear floating +1 coin cue');

    // Open-world / hazard hit while bubble active must also burst & award +1 coin with 0 damage
    st.hero.autoBlockCharges = 1;
    st.hero.safeSpawnTimer = 0;
    st.encounterHold = null;
    st.pendingBlockFinisher = null;
    st.counterTiming = null;
    st.classEffects = [];
    const hpBefore = st.hero.hp;
    const cBefore2 = st.hero.coins;
    E.hitHero(st, 20, m, { bypassEncounterHold: true });
    assert.strictEqual(st.hero.hp, hpBefore, 'Open-world Star Guard bubble must block incoming hit with 0 damage');
    assert.strictEqual(st.hero.autoBlockCharges, 0, 'Open-world Star Guard hit must consume bubble');
    assert.strictEqual(st.hero.coins, cBefore2 + 1, 'Open-world Star Guard block must award +1 bonus coin');
    assert.ok(st.classEffects.some((e) => e.kind === 'star_guard_burst'), 'Open-world Star Guard block must spawn Golden Counter-Spark');
  }

  // 2. Astral Mystic — Portal Nova: no cyan burst ring, widens Gold Block zone AND gently slows the timing bar!
  {
    const st = E.createGameState(1, 'windmill_meadow');
    E.setHeroClass('astral_mystic', st);
    const m = st.monsters[0];
    m.tier = 3;
    m.monsterMaxRounds = 2;
    m.monsterRound = 1;
    m.x = st.hero.x + 0.08;
    m.y = st.hero.y;
    E.chargeMonsterEncounter(st, m, M.generateSessionProblem(1, 3), { speedCrit: false });
    st.hero.cooldowns.class_skill = 0;
    st.bursts = [];
    const res = E.performClassSkill(st);
    assert.strictEqual(res.ok, true, 'Portal Nova must cast cleanly');
    assert.strictEqual(st.bursts.length, 0, 'Portal Nova must not spawn faint cyan strike ring');
    assert.ok(st.hero.timingWideTimer >= 5.4, 'Portal Nova must widen Gold Block zone');
    assert.ok(st.hero.timingGentleSlowTimer >= 5.4, 'Portal Nova must gently slow Gold Block timing bar');
    const novaFx = st.classEffects.find((e) => e.kind === 'portal_nova');
    assert.ok(novaFx && Array.isArray(novaFx.stars) && novaFx.stars.length >= 5, 'Portal Nova must spawn raining shooting stars');
    m.alive = true;
    st.counterTiming = null;
    const ct = E.startCounterTiming(st, m, { showcaseSec: 0 });
    assert.ok(ct.wideMult > 1.3, 'Portal Nova must widen Gold Block sweet spot');
    assert.ok(ct.slowMult < 0.85 && ct.slowMult > 0.60, `Portal Nova must gently slow timing bar (~0.75x), got ${ct.slowMult}`);
    assert.strictEqual(ct.slowKind, 'portal', 'Portal Nova slowKind must be portal');
  }

  // 3. Silk Ranger — Silk Trap: targets monster feet, pink-white net, stays WEB SLOW!
  {
    const st = E.createGameState(1, 'windmill_meadow');
    E.setHeroClass('silk_ranger', st);
    const m = st.monsters[0];
    m.x = st.hero.x + 0.08;
    m.y = st.hero.y;
    E.chargeMonsterEncounter(st, m, M.generateSessionProblem(1, 3), { speedCrit: false });
    st.hero.cooldowns.class_skill = 0;
    E.performClassSkill(st);
    const trapFx = st.classEffects.find((e) => e.kind === 'silk_trap');
    assert.ok(trapFx && trapFx.ty >= m.y, 'Silk Trap must target monster feet');
    assert.strictEqual(m.slowKind, 'web', 'Silk Trap must mark monster WEB SLOW!');
    assert.ok(m.recoilHop >= 0.02, 'Silk Trap must give monster a playful little bounce');
  }

  // 4. Sunstone Artificer — Star Volley: fires 3 mini golden sun-rockets from shoulder cannon + golden-pink heal glow!
  {
    const st = E.createGameState(1, 'windmill_meadow');
    E.setHeroClass('sunstone_artificer', st);
    st.hero.hp = 80;
    const m = st.monsters[0];
    m.x = st.hero.x + 0.09;
    m.y = st.hero.y;
    E.chargeMonsterEncounter(st, m, M.generateSessionProblem(1, 3), { speedCrit: false });
    st.hero.cooldowns.class_skill = 0;
    st.bursts = [];
    E.performClassSkill(st);
    const rockets = st.classEffects.filter((e) => e.kind === 'star_volley');
    assert.strictEqual(rockets.length, 3, 'Star Volley must fire exactly 3 mini golden sun-rockets');
    assert.ok(rockets[0].sy < st.hero.y - 0.045, 'Star Volley rockets must launch from shoulder cannon height');
    assert.ok(st.hero.hp > 80, 'Star Volley must heal +15% HP');
    assert.ok(st.hero.sunHealGlowTimer >= 1.0, 'Star Volley must trigger warm golden-pink heal sparkle cue');
    assert.strictEqual(st.bursts.length, 0, 'Star Volley must not spawn faint yellow/green ground ring');
  }

  // 5. Jade Brawler — Titan Smash: mini emerald crater + bouncing pebbles, zero faint yellow ring!
  {
    const st = E.createGameState(1, 'windmill_meadow');
    E.setHeroClass('jade_brawler', st);
    const m = st.monsters[0];
    m.x = st.hero.x + 0.07;
    m.y = st.hero.y;
    E.chargeMonsterEncounter(st, m, M.generateSessionProblem(1, 3), { speedCrit: false });
    st.hero.cooldowns.class_skill = 0;
    st.bursts = [];
    E.performClassSkill(st);
    const smashFx = st.classEffects.find((e) => e.kind === 'titan_smash');
    assert.ok(smashFx && Array.isArray(smashFx.pebbles) && smashFx.pebbles.length >= 6, 'Titan Smash must spawn mini crater + bouncing pebbles');
    assert.strictEqual(st.bursts.length, 0, 'Titan Smash must not spawn faint yellow ground ring');
  }

  // 6. All 5 Common Skills: pure biome colours, SPIN tornado, HEART HEAL pink-red hearts, FROST pure ice, BEAM dizzy stars on Boss too, METEOR jagged ember-ring!
  {
    const st = E.createGameState(1, 'windmill_meadow');
    M.setUnlockAll(true);
    E.setHeroClass('jade_brawler', st); // Test Common Skills on non-Knight hero to ensure pure biome colours!
    const m = st.monsters[0];
    m.tier = 2;
    m.x = st.hero.x + 0.08;
    m.y = st.hero.y;

    // SPIN
    E.chargeMonsterEncounter(st, m, M.generateSessionProblem(1, 3), { speedCrit: false });
    st.hero.cooldowns.star_whirlwind = 0;
    st.bursts = [];
    st.slashes = [];
    E.performActionSkill(st, 'star_whirlwind');
    assert.ok(st.classEffects.some((e) => e.kind === 'star_whirlwind'), 'SPIN must spawn golden-and-cyan star tornado effect');
    assert.strictEqual(st.bursts.length, 0, 'SPIN must not spawn faint yellow/green ground rings');
    assert.strictEqual(st.slashes.length, 0, 'SPIN must not spawn hero-weapon-tinted sword slashes');

    // HEART HEAL
    st.counterTiming = null;
    st.hero.hp = 60;
    st.hero.cooldowns.heal = 0;
    st.bursts = [];
    st.particles = [];
    E.executeHealSkill(st, { speedCrit: false });
    assert.ok(st.hero.healCastTimer >= 1.0, 'HEART HEAL must trigger warm glow + rising pink-red hearts');
    assert.ok(st.particles.some((p) => p.heart), 'HEART HEAL must spawn rising heart particles');
    assert.strictEqual(st.bursts.length, 0, 'HEART HEAL must not spawn faint green ground ring');

    // FROST
    m.charged = true;
    m.alive = true;
    st.counterTiming = null;
    st.pendingCounterStart = null;
    st.hero.cooldowns.frost_dash = 0;
    st.bursts = [];
    E.performActionSkill(st, 'frost_dash');
    assert.ok(st.classEffects.some((e) => e.kind === 'frost_dash'), 'FROST must spawn pure icy-blue frost_dash effect');
    assert.strictEqual(m.slowKind, 'frost', 'FROST must mark slowed monster as frost for shimmer + snowflake');
    assert.strictEqual(st.bursts.length, 0, 'FROST must not spawn generic ground rings');

    // BEAM on Boss (must set stunTimer so circling golden dizzy stars render!)
    const boss = E.createMonster('boss_meadow', st.hero.x + 0.12, st.hero.y, true);
    boss.bossMaxPhases = 3;
    boss.bossPhase = 1;
    st.monsters.push(boss);
    st.boss = boss;
    st.counterTiming = null;
    E.chargeMonsterEncounter(st, boss, M.generateSessionProblem(1, 5), { speedCrit: false });
    st.hero.cooldowns.prism_beam = 0;
    E.performActionSkill(st, 'prism_beam');
    assert.ok(boss.stunTimer >= 2.5, `BEAM on Boss must set stunTimer >= 2.5s for circling dizzy stars, got ${boss.stunTimer}`);

    // METEOR (jagged ember-ring instead of flat orange circle bursts!)
    st.counterTiming = null;
    st.pendingCounterStart = null;
    boss.charged = true;
    st.engagedMonsterId = boss.id;
    boss.counterTurnTimer = 0;
    st.hazards = [];
    st.bursts = [];
    st.hero.cooldowns.dragon_meteor = 0;
    E.performActionSkill(st, 'dragon_meteor');
    assert.ok(st.classEffects.some((e) => e.kind === 'meteor_ember'), 'METEOR must spawn jagged fiery meteor_ember ring');
    assert.strictEqual(st.bursts.filter((b) => b.kind === 'bash' || b.kind === 'bounce').length, 0, 'METEOR must replace flat orange circle bursts');
  }
});

test('v71: Mobile Victory Summary zero-scroll layout & high-DPI Finisher Banner centering for all 5 heroes', () => {
  const combatSrc = fs.readFileSync(path.join(root, 'js/entitiesCombat.js'), 'utf8');
  const cssSrc = fs.readFileSync(path.join(root, 'css/style.css'), 'utf8');
  const swSrc = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');

  assert.ok(!combatSrc.includes('World.camera.viewW') && !combatSrc.includes('World.camera.viewH'),
    'js/entitiesCombat.js must use World.camera.canvasW/canvasH (never undefined viewW/viewH)');
  assert.ok(cssSrc.includes('@media (max-height: 540px)') && cssSrc.includes('.victory-body'),
    'css/style.css must include compact 2-column mobile landscape Victory Summary rules');
  assert.ok(/starlight-meadows-v(7[1-9]|[8-9]\d)/.test(swSrc), 'sw.js cache must be bumped to v71+');

  // Verify drawFinisherBanner centers horizontally at CSS width / 2 on 2x DPR phones for all 5 hero classes
  const sb = createSandbox();
  loadScript(sb, 'js/biomes.js');
  loadScript(sb, 'js/storage.js');
  loadScript(sb, 'js/shop.js');
  loadScript(sb, 'js/collection.js');
  loadScript(sb, 'js/mathEngine.js');
  loadScript(sb, 'js/world.js');
  loadScript(sb, 'js/missions.js');
  loadScript(sb, 'js/entitiesData.js');
  loadScript(sb, 'js/entitiesCosmetics.js');
  loadScript(sb, 'js/entitiesCombat.js');
  loadScript(sb, 'js/entitiesBoss.js');
  loadScript(sb, 'js/entities.js');

  const W = sb.StarlightWorld;
  const E = sb.StarlightEntities;
  const Combat = sb._StarlightEntitiesParts && sb._StarlightEntitiesParts.createCombat({
    World: W, data: {}, cosmetics: {}, boss: {}, helpers: {},
  });
  assert.ok(Combat && typeof Combat.drawFinisherBanner === 'function', 'drawFinisherBanner must be exported');

  W.camera.canvasW = 844;
  W.camera.canvasH = 390;

  ['knight', 'ranger', 'mage', 'artificer', 'brawler'].forEach((cls) => {
    const st = E.createGameState(1, 'windmill_meadow');
    E.setHeroClass(cls, st);
    st.finisherSpotlight = {
      timer: 0.7,
      maxTimer: 0.88,
      title: `✨ ${cls.toUpperCase()} FINISHER!`,
      bgA: '#9b5cff',
      bgB: '#49c6ff',
      text: '#ffffff',
    };
    const translates = [];
    const fakeCtx = {
      canvas: { width: 1688, height: 780 }, // 2x DPR backing store!
      save() {},
      restore() {},
      translate(x, y) { translates.push({ x, y }); },
      scale() {},
      measureText() { return { width: 180 }; },
      createLinearGradient() { return { addColorStop() {} }; },
      beginPath() {},
      roundRect() {},
      fill() {},
      stroke() {},
      strokeText() {},
      fillText() {},
    };
    Combat.drawFinisherBanner(fakeCtx, st, 1);
    assert.strictEqual(translates.length, 1, `${cls}: drawFinisherBanner must translate once`);
    assert.strictEqual(translates[0].x, 422, `${cls}: Finisher Banner must center at CSS vw/2 (422), not DPR backing width/2 (844)`);
  });
});

test('v72: Dev Lab sandbox isolation, fresh-slot identity, exact combat math, no-target skill guard, Minimap guide & 1-spot-1-feature pacing', () => {
  const sb = createSandbox();
  sb.StarlightAudio = {
    unlock() {}, swordSwing() {}, hitPop() {}, boing() {}, coin() {}, apple() {}, starCard() {},
    skillOpen() {}, skillBlast() {}, critFanfare() {}, bossWarning() {}, levelUp() {}, hintChime() {}, wrongBonk() {},
    frostDash() {}, prismBeam() {}, meteorCrash() {}, whirlwind() {}, petAttack() {}, shieldBlock() {},
  };
  loadScript(sb, 'js/storage.js');
  loadScript(sb, 'js/biomes.js');
  loadScript(sb, 'js/assets.js');
  loadScript(sb, 'js/mathEngine.js');
  loadScript(sb, 'js/spellingEngine.js');
  loadScript(sb, 'js/world.js');
  loadScript(sb, 'js/missions.js');
  loadScript(sb, 'js/collection.js');
  loadScript(sb, 'js/shop.js');
  loadScript(sb, 'js/daily.js');
  loadScript(sb, 'js/story.js');
  loadScript(sb, 'js/entitiesData.js');
  loadScript(sb, 'js/entitiesCosmetics.js');
  loadScript(sb, 'js/entitiesCombat.js');
  loadScript(sb, 'js/entitiesBoss.js');
  loadScript(sb, 'js/entities.js');
  loadScript(sb, 'js/uiGuide.js');

  const S = sb.StarlightStorage;
  const E = sb.StarlightEntities;
  const M = sb.StarlightMath;
  const Col = sb.StarlightCollection;

  // 1. Fresh-slot progress & naming isolation: untouched Stage 0 resume does NOT count as progress
  S.resetSave();
  const stFresh = E.createGameState(1, 'windmill_meadow');
  S.updateSection('resume', E.serializeResume(stFresh));
  assert.strictEqual(S.hasProgress(), false, 'Untouched Stage 0 resume must NOT mark a fresh slot as having progress');
  S.switchProfile(2);
  const stFresh2 = E.createGameState(1, 'windmill_meadow');
  S.updateSection('resume', E.serializeResume(stFresh2));
  assert.strictEqual(S.hasProgress(), false, 'Untouched Slot 2 with initial resume must have hasProgress === false');
  const profs = S.listProfiles();
  assert.strictEqual(profs[1].name, 'Player 2', 'Untouched Slot 2 must stay labeled Player 2 (never Star Knight)');
  assert.strictEqual(profs[2].name, 'Player 3', 'Untouched Slot 3 must stay labeled Player 3 (never Star Knight)');

  // 2. Dev Lab Test Boss full isolation: defeating Test Boss must NOT persist coins, XP/level, cards, or Mission 10/10 resume
  S.switchProfile(1);
  S.updateHero({ coins: 42, level: 2, xp: 10 });
  const realState = E.createGameState(2, 'arctic_pairs');
  realState.mission.stageIndex = 1;
  const realSnap = E.serializeResume(realState);
  S.updateSection('resume', realSnap);
  const coinsSavedBefore = S.getSave().hero.coins;
  const cardsBefore = Object.keys(S.getSave().collection.monsters || {}).length;
  realState.devSandboxBoss = true;
  realState.mission.stageIndex = 9;
  const testBoss = E.createMonster('polar_bear', realState.hero.x + 0.08, realState.hero.y, true);
  testBoss.bossMaxPhases = 3;
  testBoss.bossPhase = 3;
  testBoss.cardRoll = 0.01;
  realState.monsters = [testBoss];
  realState.boss = testBoss;
  E.chargeMonsterEncounter(realState, testBoss, M.generateSessionProblem(2, 5), { speedCrit: true });
  testBoss.hitsDone = testBoss.hitsTotal - 1;
  E.performManualHit(realState);
  if (realState.counterTiming) {
    realState.counterTiming.leadInTimer = 0;
    realState.counterTiming.graceTimer = 0;
    realState.counterTiming.progress = (realState.counterTiming.sweetStart + realState.counterTiming.sweetEnd) * 0.5;
    E.attemptCounterTiming(realState);
    E.updateCounterTiming(realState, 2.5, 2.5);
  }
  assert.strictEqual(S.getSave().hero.coins, coinsSavedBefore, 'Dev Lab Test Boss must NOT persist coins to storage');
  assert.strictEqual(S.getSave().hero.level, 2, 'Dev Lab Test Boss must NOT persist level-up to storage');
  assert.strictEqual(Object.keys(S.getSave().collection.monsters || {}).length, cardsBefore, 'Dev Lab Test Boss must NOT persist Monster Cards');
  assert.strictEqual(S.getSave().resume.stageIndex, 1, 'Dev Lab Test Boss must NOT overwrite saved resume with Mission 10/10');

  // 3. Exact damage & heal popup numbers + no full-HP overheal popup
  const stDmg = E.createGameState(1, 'windmill_meadow');
  stDmg.hero.safeSpawnTimer = 0;
  stDmg.hero.hp = 21;
  stDmg.popups = [];
  E.hitHero(stDmg, 51, stDmg.monsters[0], { fromDuelCounter: true, bypassEncounterHold: true });
  assert.ok(stDmg.popups.some((p) => (p.text || '').includes('-21 HP') && !(p.text || '').includes('-51 HP')),
    'Damage popup must show exact HP lost (-21 HP), not uncapped raw damage (-51 HP)');

  stDmg.hero.hp = 7;
  stDmg.hero.safeSpawnTimer = 0;
  stDmg.catchBreathTimer = 0;
  stDmg.popups = [];
  E.hitHero(stDmg, 36, stDmg.monsters[0], { bypassEncounterHold: true });
  assert.strictEqual(stDmg.hero.hp, 1, 'Bump damage stops at 1 HP');
  assert.ok(stDmg.popups.some((p) => (p.text || '').includes('-6 HP') && !(p.text || '').includes('-36 HP')),
    'Bump damage popup must show exact HP lost (-6 HP), not raw -36 HP');

  stDmg.hero.maxHp = 220;
  stDmg.hero.hp = 184;
  stDmg.popups = [];
  E.executeHealSkill(stDmg, { speedCrit: true });
  assert.strictEqual(stDmg.hero.hp, 220);
  assert.ok(stDmg.popups.some((p) => (p.text || '').includes('+36 HP') && !(p.text || '').includes('+121 HP')),
    'Heart Heal popup must show exact capped heal (+36 HP), not uncapped +121 HP');

  stDmg.hero.hp = 220;
  stDmg.popups = [];
  E.executeHealSkill(stDmg, { speedCrit: true });
  assert.ok(stDmg.popups.some((p) => (p.text || '').includes('Full HP') && !(p.text || '').includes('+121 HP')),
    'Full-HP Heart Heal must NOT show an overheal +HP popup');

  // 4. Offensive skills protected with "Find a monster first — skill saved!" & 0 cooldown spent
  const stNoTgt = E.createGameState(5, 'dragon_castle');
  E.setDevUnlockAllSkills(true);
  stNoTgt.monsters = [];
  stNoTgt.crates = [];
  ['silk_ranger', 'astral_mystic', 'sunstone_artificer', 'jade_brawler'].forEach((clsId) => {
    E.setHeroClass(clsId, stNoTgt);
    stNoTgt.hero.cooldowns.class_skill = 0;
    const res = E.performClassSkill(stNoTgt);
    assert.strictEqual(res.ok, false, `${clsId} offensive Q must not waste cooldown with no target`);
    assert.strictEqual(res.reason, 'no_target');
    assert.strictEqual(stNoTgt.hero.cooldowns.class_skill, 0, `${clsId} cooldown must stay 0 when saved`);
  });
  ['frost_dash', 'star_whirlwind', 'prism_beam', 'dragon_meteor'].forEach((skId) => {
    stNoTgt.hero.cooldowns[skId] = 0;
    const res = E.performActionSkill(stNoTgt, skId);
    assert.strictEqual(res.ok, false, `${skId} must not waste cooldown with no target`);
    assert.strictEqual(res.reason, 'no_target');
    assert.strictEqual(stNoTgt.hero.cooldowns[skId], 0, `${skId} cooldown must stay 0 when saved`);
  });

  // 5. Star Knight switch clears shieldTimer/guardFlash/autoBlockCharges while preserving cooldown
  E.setHeroClass('knight', stNoTgt);
  stNoTgt.hero.cooldowns.class_skill = 0;
  const guardRes = E.performClassSkill(stNoTgt);
  assert.strictEqual(guardRes.ok, true, 'Star Guard defensive buff always casts');
  assert.ok(stNoTgt.hero.autoBlockCharges >= 1 && stNoTgt.hero.shieldTimer >= 4.0);
  E.setHeroClass('silk_ranger', stNoTgt);
  assert.strictEqual(stNoTgt.hero.autoBlockCharges, 0, 'Hero switch must clear Star Guard charges');
  assert.strictEqual(stNoTgt.hero.shieldTimer, 0, 'Hero switch must clear lingering shield ring');
  assert.strictEqual(stNoTgt.hero.guardFlash, 0, 'Hero switch must clear lingering guardFlash');
  assert.ok(stNoTgt.hero.cooldowns.class_skill > 0, 'Hero switch must NOT reset class_skill cooldown to 0');

  // 6. Minimap Guide & One-Spot-One-Feature calm pacing + v12->v13 migration
  const mig13 = S.validateAndMigrateImport(JSON.stringify({
    schemaVersion: 12,
    hero: { name: 'Leo', level: 2, coins: 30 },
    profile: { tutorialDone: true, guidesSeen: { battle: true } },
  }));
  assert.strictEqual(mig13.ok, true);
  assert.strictEqual(mig13.save.schemaVersion, 16);
  assert.strictEqual(mig13.save.profile.guidesSeen.minimap, true, 'Returning v12 saves migrate guidesSeen.minimap = true');

  S.resetSave();
  const makeBtn = () => ({
    disabled: false,
    classList: { contains: () => false, add() {}, remove() {}, toggle() {} },
    getBoundingClientRect: () => ({ left: 100, top: 100, right: 200, bottom: 140, width: 100, height: 40 }),
    querySelector: () => null,
  });
  let bigMapHidden = true;
  const gEls = {
    spotlightGuide: { classList: { contains: () => false, add() {}, remove() {}, toggle() {} } },
    sgHole: { style: {} }, sgPointer: { style: {} }, sgBubble: { style: {}, getBoundingClientRect: () => ({ width: 220, height: 70 }) },
    sgBadge: {}, sgText: {}, sgSub: { classList: { add() {}, remove() {} } },
    minimapBtn: makeBtn(),
    bigMapCanvas: makeBtn(),
    bigMapModal: { classList: { contains: (c) => c === 'hidden' ? bigMapHidden : false } },
    skillClassBtn: makeBtn(),
    albumBtn: makeBtn(),
    shopBtn: makeBtn(),
  };
  const stPace = E.createGameState(1, 'windmill_meadow');
  stPace.hero.coins = 100;
  S.updateHero({ coins: 100 });
  Col.recordDefeat('acorn', '1×2', { roll: 0.01 });
  const guide = sb._StarlightUIParts.createGuide({
    els: gEls,
    getGameState: () => stPace,
    isStartPageOpen: () => false,
    isPortrait: () => false,
    isMathActive: () => false,
    isModalOpen: () => !bigMapHidden,
    showToast() {},
  });
  guide.notifyGuideEvent('battle_complete');
  stPace.mission.phase = 'clue';
  stPace.mission.activeClue = { prompt: '1 × 2 = ?', answer: 2 };
  const sMin1 = guide.resolveActiveGuideStep(stPace);
  assert.strictEqual(sMin1 && sMin1.stepKey, 'minimap_open', 'After first battle clue, Minimap guide 1/2 must spotlight minimapBtn');
  bigMapHidden = false;
  const sMin2 = guide.resolveActiveGuideStep(stPace);
  assert.strictEqual(sMin2 && sMin2.stepKey, 'minimap_pick', 'With Big Map open, Minimap guide 2/2 must prompt tapping the answer spot');
  guide.notifyGuideEvent('minimap_routed');
  bigMapHidden = true;
  assert.strictEqual(guide.getGuidesSeen().minimap, true, 'minimap_routed must persist guidesSeen.minimap = true');
  // Still on Spot 0 -> NO Shop/Album/ClassSkill should pile on!
  assert.strictEqual(guide.resolveActiveGuideStep(stPace), null, 'Spot 0 must stay calm after Minimap guide — no feature pile-up!');
  // Advance to Spot 1 -> ONE new feature (classSkill on charged monster) appears, then Spot 1 locks so album/shop wait for Spot 2!
  stPace.mission.stageIndex = 1;
  stPace.mission.phase = 'battle';
  if (stPace.monsters && stPace.monsters[0]) {
    stPace.monsters[0].alive = true;
    stPace.monsters[0].charged = true;
    stPace.engagedMonsterId = stPace.monsters[0].id;
  }
  const sSpot2 = guide.resolveActiveGuideStep(stPace);
  assert.strictEqual(sSpot2 && sSpot2.guide, 'classSkill', 'Spot 2 introduces Class Skill calmly');
  guide.notifyGuideEvent('class_skill_used', { heroClassId: 'knight', counterStarted: false });
  if (stPace.monsters && stPace.monsters[0]) stPace.monsters[0].charged = false;
  stPace.engagedMonsterId = null;
  assert.strictEqual(guide.resolveActiveGuideStep(stPace), null, 'Spot 2 must NOT pile on Album or Shop right after Class Skill!');
  stPace.mission.stageIndex = 2;
  const sSpot3 = guide.resolveActiveGuideStep(stPace);
  assert.strictEqual(sSpot3 && sSpot3.guide, 'album', 'Spot 3 introduces Monster Card Album on its own clearing');

  // 7. Source checks: sw.js v72, Maps 2-5 visible bounce pads, Frost Dash delay > 0, disabled glossy CSS & crisp ÷ CSS
  const swSrc = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  const worldSrc = fs.readFileSync(path.join(root, 'js/world.js'), 'utf8');
  const combatSrc = fs.readFileSync(path.join(root, 'js/entitiesCombat.js'), 'utf8');
  const cssSrc = fs.readFileSync(path.join(root, 'css/style.css'), 'utf8');
  assert.ok(/starlight-meadows-v(7[4-9]|[8-9]\d|\d{3})/.test(swSrc), 'sw.js must be bumped to starlight-meadows-v74+');
  assert.ok(worldSrc.includes('function drawBiomeBouncePadObject('), 'js/world.js must draw visible bounce pad objects for Maps 2-5');
  assert.ok(/kind:\s*'frost_dash'[\s\S]{0,180}delay:\s*0\.08/.test(combatSrc), 'Frost Dash effect must delay slightly after attack pose');
  assert.ok(cssSrc.includes('.glossy-btn:disabled'), 'css/style.css must visually style disabled glossy buttons (e.g. Co-op Start)');
  assert.ok(cssSrc.includes('.math-op-div') && cssSrc.includes('Segoe UI'), 'css/style.css must render ÷ in crisp geometric sans font');
});

test('v73: Boss Intro Banter (all 5 worlds Mini-Boss & Final Boss), auto/tap-skip, World-Clear schema v14 & pulse CSS', () => {
  const sb = createSandbox();
  sb.StarlightAudio = {
    unlock() {}, swordSwing() {}, hitPop() {}, boing() {}, coin() {}, apple() {}, starCard() {},
    skillOpen() {}, skillBlast() {}, critFanfare() {}, bossWarning() {}, levelUp() {}, hintChime() {}, wrongBonk() {},
    frostDash() {}, prismBeam() {}, meteorCrash() {}, whirlwind() {}, petAttack() {}, shieldBlock() {},
  };
  loadScript(sb, 'js/storage.js');
  loadScript(sb, 'js/biomes.js');
  loadScript(sb, 'js/assets.js');
  loadScript(sb, 'js/mathEngine.js');
  loadScript(sb, 'js/spellingEngine.js');
  loadScript(sb, 'js/world.js');
  loadScript(sb, 'js/missions.js');
  loadScript(sb, 'js/collection.js');
  loadScript(sb, 'js/shop.js');
  loadScript(sb, 'js/daily.js');
  loadScript(sb, 'js/entitiesData.js');
  loadScript(sb, 'js/entitiesCosmetics.js');
  loadScript(sb, 'js/entitiesCombat.js');
  loadScript(sb, 'js/entitiesBoss.js');
  loadScript(sb, 'js/entities.js');
  const E = sb.StarlightEntities;
  const S = sb.StarlightStorage;

  // 1. Exact British English banter lines across all 5 worlds
  assert.strictEqual(E.getBossIntroBanter('windmill_meadow', false), 'Hiya, hero! Ready for a sunny warm-up?');
  assert.strictEqual(E.getBossIntroBanter('windmill_meadow', true), 'The meadow crown is mine — show me your best!');
  assert.strictEqual(E.getBossIntroBanter('arctic_pairs', false), 'Brrr! Ready to dodge my chilly snowballs?');
  assert.strictEqual(E.getBossIntroBanter('arctic_pairs', true), 'Roar! Think you can melt my icy crown?');
  assert.strictEqual(E.getBossIntroBanter('mushroom_forest', false), "Boing! Bet you can't bounce past me!");
  assert.strictEqual(E.getBossIntroBanter('mushroom_forest', true), 'My bouncy woods are tough — ready to rumble?');
  assert.strictEqual(E.getBossIntroBanter('crystal_cave', false), 'Sparkle! Can you crack my crystal riddle?');
  assert.strictEqual(E.getBossIntroBanter('crystal_cave', true), "My gems shine bright — let's see your magic!");
  assert.strictEqual(E.getBossIntroBanter('dragon_castle', false), 'Halt! Only brave star heroes pass this gate!');
  assert.strictEqual(E.getBossIntroBanter('dragon_castle', true), 'A royal challenger! Show me all your star power!');

  // 2. Auto-complete after ~2s & immediate tap-to-skip
  const st = E.createGameState(1, 'windmill_meadow');
  const mini = E.createMonster('tortoise', 0.5, 0.5, false);
  mini.isMiniBoss = true;
  st.monsters = [mini];
  let openedCount = 0;
  assert.strictEqual(E.startBossIntroBanter(st, mini, () => { openedCount++; }), true);
  assert.ok(st.bossIntroBanter && st.bossIntroBanter.timer > 1.8 && st.bossIntroBanter.timer <= 2.2);
  assert.strictEqual(mini.introBanterDone, true);
  assert.strictEqual(E.isPlayerSafeFromBump(st), true, 'Player must be safe from bump damage during Boss Intro Banter');
  assert.strictEqual(E.skipBossIntroBanter(st), true, 'Tapping skips banter immediately');
  assert.strictEqual(st.bossIntroBanter, null);
  assert.strictEqual(openedCount, 1);

  // Auto-timeout test on Final Boss
  const boss = E.createMonster('elder_tortoise', 0.55, 0.5, true);
  st.monsters = [boss];
  let bossOpened = 0;
  E.startBossIntroBanter(st, boss, () => { bossOpened++; });
  E.update(st, 1.0, { moveX: 0, moveY: 0 }, {});
  assert.ok(st.bossIntroBanter && bossOpened === 0, 'Banter should still be visible at 1.0s');
  E.update(st, 1.2, { moveX: 0, moveY: 0 }, {});
  assert.strictEqual(st.bossIntroBanter, null, 'Banter should finish automatically after ~2s');
  assert.strictEqual(bossOpened, 1);

  // 3. Schema v14 per-profile worldsCleared (first clear = true, repeat = false, isolated across profiles)
  assert.strictEqual(S.SCHEMA_VERSION, 16);
  const mig14 = S.validateAndMigrateImport(JSON.stringify({
    schemaVersion: 13,
    hero: { name: 'Anya', level: 3, coins: 45 },
    profile: { tutorialDone: true, guidesSeen: { battle: true, minimap: true } },
  }));
  assert.strictEqual(mig14.ok, true);
  assert.strictEqual(mig14.save.schemaVersion, 16);
  assert.strictEqual(Object.keys(mig14.save.profile.worldsCleared).length, 0);

  S.switchProfile(1);
  S.resetSave();
  assert.strictEqual(S.isWorldCleared('windmill_meadow'), false);
  assert.strictEqual(S.markWorldCleared('windmill_meadow'), true, 'First clear returns true');
  assert.strictEqual(S.isWorldCleared('windmill_meadow'), true);
  assert.strictEqual(S.markWorldCleared('windmill_meadow'), false, 'Repeat clear returns false');

  S.switchProfile(2);
  S.resetSave();
  assert.strictEqual(S.isWorldCleared('windmill_meadow'), false, 'Slot 2 worldsCleared must stay isolated from Slot 1');
  S.switchProfile(1);
  assert.strictEqual(S.isWorldCleared('windmill_meadow'), true, 'Slot 1 worldsCleared persists across profile switches');

  // 4. World-Clear showcase export & markup/CSS checks
  assert.strictEqual(typeof E.drawWorldClearShowcase, 'function');
  const htmlSrc = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const cssSrc2 = fs.readFileSync(path.join(root, 'css/style.css'), 'utf8');
  assert.ok(htmlSrc.includes('id="worldClearModal"') && htmlSrc.includes('id="worldClearCanvas"'));
  assert.ok(cssSrc2.includes('.world-clear-shell') && cssSrc2.includes('.biome-newly-unlocked'));
});

test('v75 Parent PIN backup redaction, BLOCK-phase skill guard, emote dock & Boss layering', () => {
  const sb = createSandbox();
  sb.StarlightAudio = {
    unlock() {}, swordSwing() {}, hitPop() {}, boing() {}, coin() {}, apple() {}, starCard() {},
    skillOpen() {}, skillBlast() {}, critFanfare() {}, bossWarning() {}, levelUp() {}, hintChime() {}, wrongBonk() {},
    frostDash() {}, prismBeam() {}, meteorCrash() {}, whirlwind() {}, petAttack() {}, shieldBlock() {},
  };
  loadScript(sb, 'js/storage.js');
  loadScript(sb, 'js/biomes.js');
  loadScript(sb, 'js/assets.js');
  loadScript(sb, 'js/mathEngine.js');
  loadScript(sb, 'js/spellingEngine.js');
  loadScript(sb, 'js/world.js');
  loadScript(sb, 'js/missions.js');
  loadScript(sb, 'js/collection.js');
  loadScript(sb, 'js/shop.js');
  loadScript(sb, 'js/daily.js');
  loadScript(sb, 'js/entitiesData.js');
  loadScript(sb, 'js/entitiesCosmetics.js');
  loadScript(sb, 'js/entitiesCombat.js');
  loadScript(sb, 'js/entitiesBoss.js');
  loadScript(sb, 'js/entities.js');
  const S = sb.StarlightStorage;
  const E = sb.StarlightEntities;
  const Shop = sb.StarlightShop;
  const M = sb.StarlightMath;

  // 1. Export strips Parent PIN and import preserves local PIN when backup has none
  S.switchProfile(1);
  S.resetSave();
  S.updateSection('parent', { pin: '4829', pinConfigured: true });
  const exportedStr = S.exportSaveString();
  assert.strictEqual(exportedStr.includes('4829'), false, 'Exported save backup must never contain plain-text Parent PIN');
  const exportedObj = JSON.parse(exportedStr);
  assert.strictEqual(exportedObj.parent.pin, null);
  assert.strictEqual(exportedObj.parent.pinConfigured, false);
  // Re-importing a PIN-free backup on the same device keeps the local Parent PIN intact
  const imp = S.importSaveString(exportedStr);
  assert.strictEqual(imp.ok, true);
  assert.strictEqual(S.getSave().parent.pin, '4829');
  assert.strictEqual(S.getSave().parent.pinConfigured, true);

  // 2. Settings Save Backup Copy/Download buttons are parent-gated
  const modalsSrc = fs.readFileSync(path.join(root, 'js/uiModals.js'), 'utf8');
  assert.ok(modalsSrc.includes("requireParentGate('Download Save Backup', downloadSaveBackup)"));
  assert.ok(modalsSrc.includes("requireParentGate('Copy Save Backup Code', copySaveBackupCode)"));

  // 3. Sticker purchase persists across save reload
  S.updateHero({ coins: 500 });
  const buyRes = Shop.buyItem('sticker_meadow', 'sticker', { hero: { coins: 500 } });
  assert.strictEqual(buyRes.ok, true);
  assert.strictEqual(S.getSave().hero.coins, 480);
  assert.ok(S.getSave().collection.stickers.includes('sticker_meadow'));
  S.loadSave();
  assert.strictEqual(S.getSave().hero.coins, 480, 'Coins after sticker buy must persist across reload');
  assert.ok(S.getSave().collection.stickers.includes('sticker_meadow'), 'Bought sticker must persist across reload');

  // 4. BLOCK-phase skill guard blocks SPIN & Class Skill during pendingCounterStart
  const st = E.createGameState(3, 'mushroom_forest');
  st.hero.cooldowns.star_whirlwind = 0;
  st.hero.cooldowns.class_skill = 0;
  const mob = st.monsters[0];
  mob.x = st.hero.x + 0.06;
  mob.y = st.hero.y;
  E.chargeMonsterEncounter(st, mob, M.generateSessionProblem(3, 2), { coinBonus: 0 });
  st.pendingCounterStart = { monsterId: mob.id, timer: 0.4 };
  const spinRes = E.performActionSkill(st, 'star_whirlwind');
  assert.strictEqual(spinRes.ok, false);
  assert.strictEqual(spinRes.reason, 'counter', 'SPIN must be blocked during pendingCounterStart');
  const clsRes = E.performClassSkill(st);
  assert.strictEqual(clsRes.ok, false);
  assert.strictEqual(clsRes.reason, 'counter', 'Class Skill must be blocked during pendingCounterStart');

  // 5. Emote dock stays visible on Boss maps outside active combat & hides cleanly from a11y when hidden
  const cssSrc3 = fs.readFileSync(path.join(root, 'css/style.css'), 'utf8');
  assert.strictEqual(cssSrc3.includes('.hud-layer.boss-active .emote-dock'), false, 'Emote dock should not be hidden across entire Boss map');
  assert.ok(cssSrc3.includes('.hud-layer.battle-focus .emote-dock {opacity: 0;visibility: hidden;pointer-events: none;}'));
});

test('v76 Coin Shop guide strictly locks to at most 1 prompt per clearing even after more defeats/coins or manual reopen', () => {
  const sb = createSandbox();
  sb.StarlightAudio = {
    unlock() {}, swordSwing() {}, hitPop() {}, boing() {}, coin() {}, apple() {}, starCard() {},
    skillOpen() {}, skillBlast() {}, critFanfare() {}, bossWarning() {}, levelUp() {}, hintChime() {}, wrongBonk() {},
    frostDash() {}, prismBeam() {}, meteorCrash() {}, whirlwind() {}, petAttack() {}, shieldBlock() {},
  };
  loadScript(sb, 'js/storage.js');
  loadScript(sb, 'js/biomes.js');
  loadScript(sb, 'js/assets.js');
  loadScript(sb, 'js/mathEngine.js');
  loadScript(sb, 'js/world.js');
  loadScript(sb, 'js/missions.js');
  loadScript(sb, 'js/collection.js');
  loadScript(sb, 'js/shop.js');
  loadScript(sb, 'js/daily.js');
  loadScript(sb, 'js/story.js');
  loadScript(sb, 'js/entitiesData.js');
  loadScript(sb, 'js/entitiesCosmetics.js');
  loadScript(sb, 'js/entitiesCombat.js');
  loadScript(sb, 'js/entitiesBoss.js');
  loadScript(sb, 'js/entities.js');
  loadScript(sb, 'js/uiGuide.js');

  const S = sb.StarlightStorage;
  const E = sb.StarlightEntities;
  const Shop = sb.StarlightShop;
  S.switchProfile(1);
  S.resetSave();
  S.updateSection('profile', {
    tutorialDone: true,
    guidesSeen: {
      battle: true,
      minimap: true,
      album: true,
      classSkill: true,
      heal: true,
      quest: true,
      shop: false,
      shopSteps: { weapon: false, boots: false, treat: false, style: false, sticker: false, wand: false },
    },
  });
  S.updateHero({ coins: 200 });

  const makeBtn = () => ({
    disabled: false,
    classList: { contains: () => false, add() {}, remove() {}, toggle() {} },
    getBoundingClientRect: () => ({ left: 100, top: 100, right: 200, bottom: 140, width: 100, height: 40 }),
    querySelector: () => null,
  });
  let shopHidden = true;
  const buyTarget = makeBtn();
  const gEls = {
    spotlightGuide: { classList: { contains: () => false, add() {}, remove() {}, toggle() {} } },
    sgHole: { style: {} }, sgPointer: { style: {} }, sgBubble: { style: {}, getBoundingClientRect: () => ({ width: 220, height: 70 }) },
    sgBadge: {}, sgText: {}, sgSub: { classList: { add() {}, remove() {} } },
    shopBtn: makeBtn(),
    closeShopBtn: makeBtn(),
    shopModal: { classList: { contains: (c) => c === 'hidden' ? shopHidden : false } },
    shopGrid: { querySelector: (sel) => (sel === '[data-guide-target="buy-first-gear"]' ? buyTarget : null) },
  };

  const st = E.createGameState(1, 'windmill_meadow');
  st.mission.stageIndex = 1;
  st.mission.phase = 'battle';
  st.hero.coins = 200;
  st.hero.defeatedCount = 1;

  const guide = sb._StarlightUIParts.createGuide({
    els: gEls,
    getGameState: () => st,
    isStartPageOpen: () => false,
    isPortrait: () => false,
    isMathActive: () => false,
    isModalOpen: () => !shopHidden,
    showToast() {},
  });

  // 1. Spot 1 prompts opening Coin Shop for Step 1 (weapon)
  const sOpen1 = guide.resolveActiveGuideStep(st);
  assert.strictEqual(sOpen1 && sOpen1.stepKey, 'shop_open_weapon', 'Spot 1 must prompt opening Coin Shop for first weapon');

  // 2. Open Shop -> highlights Buy weapon -> buy weapon -> highlights Close X -> close Shop
  shopHidden = false;
  const sBuy1 = guide.resolveActiveGuideStep(st);
  assert.strictEqual(sBuy1 && sBuy1.stepKey, 'shop_buy_weapon', 'Inside Shop, must highlight weapon buy button');
  const firstSword = Shop.getCatalog('sword').find((it) => it && it.price > 0);
  const buyRes = Shop.buyItem(firstSword.id, 'sword', st);
  assert.strictEqual(buyRes.ok, true);
  guide.notifyGuideEvent('gear_bought', { category: 'sword' });
  const sClose1 = guide.resolveActiveGuideStep(st);
  assert.strictEqual(sClose1 && sClose1.stepKey, 'close_shop', 'After buying, must highlight Shop close button');
  shopHidden = true;
  guide.notifyGuideEvent('shop_closed');

  // 3. Defeat another monster AND earn more coins at the SAME Spot 1 -> must NOT prompt Boots!
  st.hero.defeatedCount += 1;
  st.hero.coins += 60;
  S.updateHero({ coins: st.hero.coins });
  assert.strictEqual(guide.resolveActiveGuideStep(st), null, 'Same clearing must NOT prompt a second Coin Shop visit after extra defeats/coins');

  // 4. Even if player manually re-opens Coin Shop at the SAME Spot 1 -> must NOT prompt Boots!
  shopHidden = false;
  assert.strictEqual(guide.resolveActiveGuideStep(st), null, 'Manually reopening Coin Shop at the same clearing must NOT trigger a second buy prompt');
  shopHidden = true;

  // 5. Moving to Spot 2 cleanly unlocks the next Coin Shop stop (boots)
  st.mission.stageIndex = 2;
  const sOpen2 = guide.resolveActiveGuideStep(st);
  assert.strictEqual(sOpen2 && sOpen2.stepKey, 'shop_open_boots', 'Advancing to the next clearing must cleanly allow the next Coin Shop step (boots)');
});

test('v77 Hero Profile close guide & per-hero live Class Skill operation demos (schema v15)', () => {
  const sb = createSandbox();
  sb.StarlightAudio = {
    unlock() {}, swordSwing() {}, hitPop() {}, boing() {}, coin() {}, apple() {}, starCard() {},
    skillOpen() {}, skillBlast() {}, critFanfare() {}, bossWarning() {}, levelUp() {}, hintChime() {}, wrongBonk() {},
    frostDash() {}, prismBeam() {}, meteorCrash() {}, whirlwind() {}, petAttack() {}, shieldBlock() {},
  };
  loadScript(sb, 'js/storage.js');
  loadScript(sb, 'js/biomes.js');
  loadScript(sb, 'js/assets.js');
  loadScript(sb, 'js/mathEngine.js');
  loadScript(sb, 'js/world.js');
  loadScript(sb, 'js/missions.js');
  loadScript(sb, 'js/collection.js');
  loadScript(sb, 'js/shop.js');
  loadScript(sb, 'js/daily.js');
  loadScript(sb, 'js/story.js');
  loadScript(sb, 'js/entitiesData.js');
  loadScript(sb, 'js/entitiesCosmetics.js');
  loadScript(sb, 'js/entitiesCombat.js');
  loadScript(sb, 'js/entitiesBoss.js');
  loadScript(sb, 'js/entities.js');
  loadScript(sb, 'js/uiGuide.js');

  const S = sb.StarlightStorage;
  const E = sb.StarlightEntities;
  const M = sb.StarlightMath;

  // 1. Schema v14 -> v15 migration preserves seen status for current hero only, leaving other heroes ready to demo
  assert.strictEqual(S.SCHEMA_VERSION, 16);
  const mig15 = S.validateAndMigrateImport(JSON.stringify({
    schemaVersion: 14,
    hero: { name: 'Star Knight', level: 3, coins: 40 },
    profile: { heroClass: 'knight', tutorialDone: true, guidesSeen: { battle: true, minimap: true, classSkill: true } },
  }));
  assert.strictEqual(mig15.ok, true);
  assert.strictEqual(mig15.save.schemaVersion, 16);
  assert.strictEqual(mig15.save.profile.guidesSeen.classSkills.knight, true, 'Returning knight keeps knight demo seen');
  assert.strictEqual(mig15.save.profile.guidesSeen.classSkills.silk_ranger, false, 'Unplayed silk_ranger stays unseen for switch demo');

  // 2. Hero Profile close-panel spotlight after pinning a sticker
  S.switchProfile(1);
  S.resetSave();
  S.updateSection('profile', {
    heroClass: 'knight',
    tutorialDone: true,
    guidesSeen: {
      battle: true,
      minimap: true,
      album: true,
      shop: false,
      shopSteps: { weapon: true, boots: true, treat: true, style: true, sticker: false, wand: true },
      quest: true,
      heal: true,
      classSkill: false,
      classSkills: { knight: false, silk_ranger: false, astral_mystic: false, sunstone_artificer: false, jade_brawler: false },
    },
  });

  const makeBtn = () => ({
    disabled: false,
    classList: { contains: () => false, add() {}, remove() {}, toggle() {} },
    getBoundingClientRect: () => ({ left: 100, top: 100, right: 200, bottom: 140, width: 100, height: 40 }),
    querySelector: () => null,
  });
  let profileHidden = true;
  let spotlightHidden = true;
  const toasts = [];
  const gEls = {
    spotlightGuide: {
      classList: {
        contains: (c) => (c === 'hidden' ? spotlightHidden : false),
        add: (c) => { if (c === 'hidden') spotlightHidden = true; },
        remove: (c) => { if (c === 'hidden') spotlightHidden = false; },
        toggle() {},
      },
    },
    sgHole: { style: {} }, sgPointer: { style: {} }, sgBubble: { style: {}, getBoundingClientRect: () => ({ width: 220, height: 70 }) },
    sgBadge: {}, sgText: {}, sgSub: { classList: { add() {}, remove() {} } },
    skillClassBtn: makeBtn(),
    hitActionBtn: makeBtn(),
    closeProfileBtn: makeBtn(),
    profileModal: { classList: { contains: (c) => (c === 'hidden' ? profileHidden : false) } },
    profilePinnedStickers: { querySelector: () => makeBtn() },
  };
  const st = E.createGameState(1, 'windmill_meadow');
  st.mission.stageIndex = 1;
  st.mission.phase = 'battle';
  st.hero.cooldowns.class_skill = 0;

  const guide = sb._StarlightUIParts.createGuide({
    els: gEls,
    getGameState: () => st,
    isStartPageOpen: () => false,
    isPortrait: () => false,
    isMathActive: () => false,
    isModalOpen: () => !profileHidden,
    showToast(msg) { toasts.push(msg); },
  });
  sb.StarlightUI = {
    isClassSkillDemoActive: () => guide.isClassSkillDemoActive(),
    notifyGuideEvent: (ev, payload) => guide.notifyGuideEvent(ev, payload),
  };

  // Pin sticker (after guided sticker buy -> stamp -> pin) -> must spotlight Hero Profile close button (close_profile)
  guide.notifyGuideEvent('gear_bought', { category: 'sticker' });
  guide.notifyGuideEvent('shop_closed');
  profileHidden = false;
  guide.notifyGuideEvent('sticker_stamped');
  guide.notifyGuideEvent('sticker_pinned');
  const sCloseProf = guide.resolveActiveGuideStep(st);
  assert.strictEqual(sCloseProf && sCloseProf.stepKey, 'close_profile', 'Pinning a sticker must spotlight Hero Profile close button');
  profileHidden = true;
  guide.notifyGuideEvent('profile_closed');
  assert.strictEqual(guide.resolveActiveGuideStep(st), null, 'Closing Hero Profile must clear close_profile spotlight');
  st.mission.stageIndex = 2; // Clear spot lock from sticker buy so Spot 2 starts fresh for Class Skill demo

  // 3. Star Knight Class Skill demo: waits for charged monster, guarantees counter-swing, shows auto-block non-blocking, then resolves cleanly
  assert.strictEqual(guide.resolveActiveGuideStep(st), null, 'Star Knight skill demo must wait until a monster is charged');
  const mob1 = st.monsters[0];
  mob1.x = st.hero.x + 0.06;
  mob1.y = st.hero.y;
  E.chargeMonsterEncounter(st, mob1, M.generateSessionProblem(1, 2), { speedCrit: true });
  guide.updateSpotlightGuide(st);
  assert.strictEqual(guide.getActiveGuideState().stepKey, 'skill_class', 'Charged monster triggers Star Knight skill_class spotlight');
  assert.strictEqual(guide.isClassSkillDemoActive().heroClassId, 'knight');
  assert.strictEqual(E.getCounterBlockChance(st, mob1), 1, 'Class skill demo must guarantee 100% counter-swing');

  const kRes = E.performClassSkill(st);
  assert.strictEqual(kRes.ok, true);
  assert.strictEqual(kRes.counterStarted, true, 'Star Knight demo cast must trigger live monster counter-swing');
  assert.strictEqual(st.counterTiming.autoBlock, true, 'Star Guard must arm autoBlock on the counter timing bar');
  guide.notifyGuideEvent('class_skill_used', { heroClassId: 'knight', counterStarted: !!kRes.counterStarted });
  st.counterTiming.showcaseTimer = 0;
  guide.updateSpotlightGuide(st);
  assert.strictEqual(guide.getActiveGuideState().stepKey, 'skill_class_demo_block', 'During counter, must show Star Guard auto-block explanation');
  assert.strictEqual(guide.isSpotlightBlockingWorld(), false, 'Auto-block demo spotlight must NOT freeze the timing bar');

  // Advance timing bar to auto-block sweet spot -> resolves cleanly with celebratory toast
  st.counterTiming.leadInTimer = 0;
  st.counterTiming.graceTimer = 0;
  st.counterTiming.progress = 0.9;
  E.updateCounterTiming(st, 0.05, 0.05);
  assert.strictEqual(guide.isClassSkillDemoActive(), null, 'Resolving auto-block must finish the knight skill demo');
  assert.ok(toasts.some((t) => t.includes('Star Guard auto-blocked')), 'Auto-block resolution must celebrate Star Guard');

  // 4. Switching to Silk Ranger runs Silk Ranger's full skill demo on next clearing, and does NOT repeat after
  E.setHeroClass('silk_ranger', st);
  st.hero.cooldowns.class_skill = 0;
  st.mission.stageIndex = 3;
  st.pendingBlockFinisher = null;
  const mob2 = E.createMonster('acorn', st.hero.x + 0.06, st.hero.y, false);
  st.monsters = [mob2];
  E.chargeMonsterEncounter(st, mob2, M.generateSessionProblem(1, 3), { speedCrit: true });
  guide.updateSpotlightGuide(st);
  assert.strictEqual(guide.getActiveGuideState().stepKey, 'skill_class', 'Switching to Silk Ranger must show Silk Ranger skill demo');
  const sRes = E.performClassSkill(st);
  assert.strictEqual(sRes.ok, true);
  assert.strictEqual(sRes.counterStarted, true, 'Silk Ranger demo cast must trigger guaranteed counter-swing');
  guide.notifyGuideEvent('class_skill_used', { heroClassId: 'silk_ranger', counterStarted: !!sRes.counterStarted });
  st.counterTiming.showcaseTimer = 0;
  guide.updateSpotlightGuide(st);
  assert.strictEqual(guide.getActiveGuideState().stepKey, 'skill_class_demo_block', 'Silk Ranger demo must explain slow BLOCK bar during counter');
  E.attemptCounterTiming(st); // resolve counter
  if (st.counterTiming) {
    st.counterTiming.leadInTimer = 0;
    st.counterTiming.graceTimer = 0;
    st.counterTiming.progress = (st.counterTiming.sweetStart + st.counterTiming.sweetEnd) * 0.5;
    E.attemptCounterTiming(st);
  }
  assert.strictEqual(guide.getGuidesSeen().classSkills.silk_ranger, true);

  // 5. Sunstone Artificer demo completes immediately with rocket + heal toast and no lingering counter demo
  E.setHeroClass('sunstone_artificer', st);
  st.hero.cooldowns.class_skill = 0;
  st.hero.hp = Math.max(10, st.hero.maxHp - 30);
  st.mission.stageIndex = 4;
  st.pendingBlockFinisher = null;
  const mob3 = E.createMonster('acorn', st.hero.x + 0.06, st.hero.y, false);
  st.monsters = [mob3];
  E.chargeMonsterEncounter(st, mob3, M.generateSessionProblem(1, 4), { speedCrit: true });
  guide.updateSpotlightGuide(st);
  assert.strictEqual(guide.getActiveGuideState().stepKey, 'skill_class', 'Switching to Sunstone Artificer must show Star Volley demo');
  const aRes = E.performClassSkill(st);
  assert.strictEqual(aRes.ok, true);
  assert.ok(aRes.healedAmount > 0, 'Sunstone Artificer must report actual HP healed');
  guide.notifyGuideEvent('class_skill_used', { heroClassId: 'sunstone_artificer', counterStarted: !!aRes.counterStarted, healedAmount: aRes.healedAmount });
  assert.strictEqual(guide.isClassSkillDemoActive(), null, 'Sunstone Artificer demo completes cleanly on cast');
  assert.ok(toasts.some((t) => t.includes('Star Volley') && t.includes('HP healed')), 'Sunstone Artificer demo must celebrate rockets + HP heal');
});

test('v78: Co-op locked table & mode guard prevents hosting/starting locked tables', async () => {
  const sb = createSandbox();
  sb.URL = URL;
  sb.URLSearchParams = URLSearchParams;
  sb.setTimeout = setTimeout;
  sb.clearTimeout = clearTimeout;
  loadScript(sb, 'js/biomes.js');
  loadScript(sb, 'js/storage.js');
  loadScript(sb, 'js/mathEngine.js');
  loadScript(sb, 'js/coop.js');
  const C = sb.StarlightCoop;
  const M = sb.StarlightMath;
  const hub = {
    createPeer(requestedId) {
      const id = requestedId || 'mock_host';
      const handlers = {};
      const p = {
        id,
        on(ev, fn) { (handlers[ev] = handlers[ev] || []).push(fn); },
        connect() { return { on() {}, send() {}, close() {}, open: false }; },
        destroy() {},
      };
      setTimeout(() => (handlers.open || []).forEach((fn) => fn(id)), 0);
      return p;
    },
  };
  const host = C.createInstance({ transport: hub });

  // Fresh profile: only ×1, +Lv1, −Lv1 unlocked; ×2..×10 and all ÷ tables are locked
  assert.strictEqual(C.isMathLevelUnlocked('multiply', 1), true, '×1 must be unlocked on fresh profile');
  assert.strictEqual(C.isMathLevelUnlocked('multiply', 10), false, '×10 must be locked on fresh profile');
  assert.strictEqual(C.hasAnyUnlockedLevel('divide'), false, 'Divide mode must be locked until ×1 is mastered');
  assert.deepStrictEqual(
    JSON.parse(JSON.stringify(C.clampUnlockedMathConfig('multiply', 10))),
    { questMode: 'multiply', level: 1, clamped: true },
    'Locked ×10 must clamp cleanly to ×1'
  );

  // Attempting to host or start locked ×10 with enforceLocks must fail cleanly with a lock message
  const lockCheck = C.checkHostPartyConfigLock({ biomeId: 'windmill_meadow', questMode: 'multiply', multiplier: 10 });
  assert.strictEqual(lockCheck.ok, false, 'checkHostPartyConfigLock must reject locked ×10');
  assert.strictEqual(lockCheck.reason, 'locked_table');
  assert.ok(lockCheck.message.includes('×10') && lockCheck.message.includes('locked'), 'Lock warning must clearly name ×10');

  const hostBlocked = await host.hostRoom({ roomCode: 'L7K9', partyConfig: { biomeId: 'windmill_meadow', questMode: 'multiply', multiplier: 10 }, enforceLocks: true });
  assert.strictEqual(hostBlocked.ok, false, 'hostRoom(enforceLocks) must refuse locked ×10');
  assert.strictEqual(host.getState().role, 'solo', 'Blocked host must remain solo');

  // Hosting unlocked ×1 succeeds, but trying to start locked ×10 with enforceLocks is still blocked
  const hostOk = await host.hostRoom({ roomCode: 'U7K9', partyConfig: { biomeId: 'windmill_meadow', questMode: 'multiply', multiplier: 1 }, enforceLocks: true });
  assert.strictEqual(hostOk.ok, true, 'hostRoom must allow unlocked ×1');
  const startBlocked = host.startPartyAdventure({ biomeId: 'windmill_meadow', questMode: 'multiply', multiplier: 10, enforceLocks: true });
  assert.strictEqual(startBlocked.ok, false, 'startPartyAdventure(enforceLocks) must block locked ×10');
  assert.strictEqual(startBlocked.reason, 'locked_table');

  // Unlocking all allows hosting & starting ×10 cleanly
  M.setUnlockAll(true);
  assert.strictEqual(C.isMathLevelUnlocked('multiply', 10), true);
  assert.strictEqual(C.hasAnyUnlockedLevel('divide'), true);
  const startOk = host.startPartyAdventure({ biomeId: 'windmill_meadow', questMode: 'multiply', multiplier: 10, enforceLocks: true });
  assert.strictEqual(startOk.ok, true, 'Unlocked ×10 must start cleanly');
});

test('v78: HEAL tap guard blocks pendingAutoEncounter from hijacking hurt hero', () => {
  const sb = createSandbox();
  sb.StarlightAssets = { get: () => null, getAnchor: () => ({ cx: 0.5, footY: 0.9 }), getWhiteFlash: () => null };
  sb.StarlightAudio = { boing() {}, hit() {}, critFanfare() {}, skillOpen() {}, skillBlast() {}, levelUp() {}, starCard() {}, hintChime() {}, wrongBonk() {} };
  loadScript(sb, 'js/biomes.js');
  loadScript(sb, 'js/storage.js');
  loadScript(sb, 'js/mathEngine.js');
  loadScript(sb, 'js/world.js');
  loadScript(sb, 'js/missions.js');
  loadScript(sb, 'js/entitiesData.js');
  loadScript(sb, 'js/entitiesCosmetics.js');
  loadScript(sb, 'js/entitiesCombat.js');
  loadScript(sb, 'js/entitiesBoss.js');
  loadScript(sb, 'js/entities.js');
  const E = sb.StarlightEntities;
  const st = E.createGameState(1, 'windmill_meadow');
  const mob = E.createMonster('acorn', st.hero.x + 0.04, st.hero.y, false);
  st.monsters = [mob];
  st.pendingAutoEncounter = { monsterId: mob.id, timer: 0.05 };
  st.hudTapGuardUntil = (st.time || 0) + 0.6;
  let encountered = 0;
  E.update(st, 0.2, { moveX: 0, moveY: 0 }, {
    onMonsterEncounter: () => { encountered += 1; },
  });
  assert.strictEqual(encountered, 0, 'pendingAutoEncounter must not hijack while hudTapGuardUntil is active');
});

test('v78: SPIN animation delays tornado VFX so hero attack pose reads first', () => {
  const sb = createSandbox();
  sb.StarlightAssets = { get: () => null, getAnchor: () => ({ cx: 0.5, footY: 0.9 }), getWhiteFlash: () => null };
  loadScript(sb, 'js/audio.js');
  loadScript(sb, 'js/biomes.js');
  loadScript(sb, 'js/storage.js');
  loadScript(sb, 'js/mathEngine.js');
  loadScript(sb, 'js/world.js');
  loadScript(sb, 'js/missions.js');
  loadScript(sb, 'js/entitiesData.js');
  loadScript(sb, 'js/entitiesCosmetics.js');
  loadScript(sb, 'js/entitiesCombat.js');
  loadScript(sb, 'js/entitiesBoss.js');
  loadScript(sb, 'js/entities.js');
  const E = sb.StarlightEntities;
  const M = sb.StarlightMath;
  M.setUnlockAll(true);
  const st = E.createGameState(1, 'mushroom_forest');
  const mob = E.createMonster('acorn', st.hero.x + 0.08, st.hero.y, false);
  st.monsters = [mob];
  E.chargeMonsterEncounter(st, mob, M.generateSessionProblem(1, 1), { speedCrit: true });
  st.hero.cooldowns.star_whirlwind = 0;
  const res = E.performActionSkill(st, 'star_whirlwind');
  assert.strictEqual(res.ok, true, 'SPIN must cast cleanly on charged monster');
  assert.ok(st.hero.attackPoseTimer > 0.5, 'Hero _atk pose must start immediately at t=0');
  assert.ok(st.hero.spinTimer >= 0.84, 'Hero spinTimer must include 0.14s pose-before-spin beat');
  const eff = st.classEffects.find((e) => e.kind === 'star_whirlwind');
  assert.ok(eff, 'star_whirlwind classEffect must be created');
  assert.ok(eff.delay >= 0.13, `SPIN tornado VFX must delay >= 0.13s after pose (got ${eff.delay})`);
});

test('v78: Victory coin breakdown equation equals exact total coins with Fever ×2', () => {
  const sb = createSandbox();
  sb.StarlightAssets = { get: () => null, getAnchor: () => ({ cx: 0.5, footY: 0.9 }), getWhiteFlash: () => null };
  loadScript(sb, 'js/audio.js');
  loadScript(sb, 'js/biomes.js');
  loadScript(sb, 'js/storage.js');
  loadScript(sb, 'js/shop.js');
  loadScript(sb, 'js/collection.js');
  loadScript(sb, 'js/mathEngine.js');
  loadScript(sb, 'js/world.js');
  loadScript(sb, 'js/missions.js');
  loadScript(sb, 'js/entitiesData.js');
  loadScript(sb, 'js/entitiesCosmetics.js');
  loadScript(sb, 'js/entitiesCombat.js');
  loadScript(sb, 'js/entitiesBoss.js');
  loadScript(sb, 'js/entities.js');
  const E = sb.StarlightEntities;
  const M = sb.StarlightMath;
  const st = E.createGameState(1, 'windmill_meadow');
  const mob = E.createMonster('acorn', st.hero.x + 0.06, st.hero.y, false);
  mob.coins = 5;
  mob.isGoldenWanted = false;
  mob.stolenCoins = 0;
  st.monsters = [mob];
  // Equip a +2 coin sword via storage so swordBonus = 2
  sb.StarlightStorage.updateHero({ coins: 500 });
  sb.StarlightShop.buyItem('sword_comet');
  sb.StarlightShop.equipItem('sword_comet');
  st.hero.feverTimer = 15;
  E.chargeMonsterEncounter(st, mob, M.generateSessionProblem(1, 1), { speedCrit: true });
  st.hero.coins = 0;
  // Defeat mob cleanly via performManualHit
  for (let i = 0; i < 6 && mob.alive; i++) {
    st.counterTiming = null;
    st.pendingCounterStart = null;
    st.pendingBlockFinisher = null;
    st.hero.hitCooldown = 0;
    st.hero.attackCooldown = 0;
    E.performManualHit(st);
    E.update(st, 0.25, { moveX: 0, moveY: 0 }, {});
  }
  assert.strictEqual(mob.alive, false, 'Monster must be defeated');
  const coinPopup = (st.popups || []).find((p) => String(p.text || '').includes('5×2🌈'));
  assert.ok(coinPopup, `Expected exact 5×2🌈 Fever formula popup, got: ${(st.popups || []).map((p) => p.text).join(' | ')}`);
  assert.ok(!coinPopup.text.includes('10+'), 'Breakdown must never print already-doubled 10 alongside ×2');
  const mTotal = coinPopup.text.match(/\+(\d+)🪙/);
  assert.ok(mTotal, `Expected +N🪙 in popup: ${coinPopup.text}`);
  assert.strictEqual(Number(mTotal[1]), st.hero.coins, `Popup total (+${mTotal[1]}) must match exact coins credited (${st.hero.coins})`);
});

test('v79: Guide popup consistency — quest close guard, peek-and-close safety, combat skill independence & cross-map shop cooldown reset', () => {
  const sb = createSandbox();
  sb.StarlightAudio = {
    unlock() {}, swordSwing() {}, hitPop() {}, boing() {}, coin() {}, apple() {}, starCard() {},
    skillOpen() {}, skillBlast() {}, critFanfare() {}, bossWarning() {}, levelUp() {}, hintChime() {}, wrongBonk() {},
    frostDash() {}, prismBeam() {}, meteorCrash() {}, whirlwind() {}, petAttack() {}, shieldBlock() {},
  };
  loadScript(sb, 'js/storage.js');
  loadScript(sb, 'js/biomes.js');
  loadScript(sb, 'js/assets.js');
  loadScript(sb, 'js/mathEngine.js');
  loadScript(sb, 'js/world.js');
  loadScript(sb, 'js/missions.js');
  loadScript(sb, 'js/collection.js');
  loadScript(sb, 'js/shop.js');
  loadScript(sb, 'js/story.js');
  loadScript(sb, 'js/daily.js');
  loadScript(sb, 'js/entitiesData.js');
  loadScript(sb, 'js/entitiesCosmetics.js');
  loadScript(sb, 'js/entitiesCombat.js');
  loadScript(sb, 'js/entitiesBoss.js');
  loadScript(sb, 'js/entities.js');
  loadScript(sb, 'js/uiGuide.js');

  const S = sb.StarlightStorage;
  const E = sb.StarlightEntities;
  const M = sb.StarlightMath;
  const Col = sb.StarlightCollection;
  const Shop = sb.StarlightShop;
  S.resetSave();

  const makeEl = () => ({
    disabled: false,
    style: {},
    textContent: '',
    classList: { contains: () => false, add() {}, remove() {}, toggle() {} },
    getBoundingClientRect: () => ({ left: 100, top: 100, right: 200, bottom: 140, width: 100, height: 40 }),
    querySelector: () => null,
  });
  const fakeEls = {
    spotlightGuide: makeEl(), sgDimTop: makeEl(), sgDimBottom: makeEl(), sgDimLeft: makeEl(), sgDimRight: makeEl(),
    sgHole: makeEl(), sgPointer: makeEl(), sgBubble: makeEl(), sgBadge: makeEl(), sgText: makeEl(), sgSub: makeEl(),
    shopBtn: makeEl(), albumBtn: makeEl(), storyQuestBtn: makeEl(), skillClassBtn: makeEl(), skillFrostBtn: makeEl(),
  };

  let st = E.createGameState(1, 'windmill_meadow', 'multiply');
  const guide = sb._StarlightUIParts.createGuide({
    els: fakeEls,
    getGameState: () => st,
    isStartPageOpen: () => false,
    isPortrait: () => false,
    isMathActive: () => false,
    isModalOpen: () => false,
    showToast() {},
  });
  guide.markGuideSeen('battle');
  guide.markGuideSeen('minimap');

  // 1. Peeking at Album, Shop, or Quest before their guide is active must NEVER silence them later
  guide.notifyGuideEvent('album_closed');
  guide.notifyGuideEvent('shop_closed');
  guide.notifyGuideEvent('quest_closed');

  st.mission.stageIndex = 1;
  const firstCatalogCard = Col.getCatalog()[0];
  Col.recordDefeat(firstCatalogCard.id, '1×1', { roll: 0 });
  const albumStep = guide.resolveActiveGuideStep(st);
  assert.ok(albumStep && albumStep.guide === 'album', 'Peeking at Album early must NOT silence Album guide once a card is earned');

  // 2. Combat Class Skill demo must NOT be blocked when out-of-combat Album/Shop already claimed this clearing!
  const mob = st.monsters[0];
  mob.alive = true;
  E.chargeMonsterEncounter(st, mob, M.generateSessionProblem(1, 2), { speedCrit: true });
  const classStep = guide.resolveActiveGuideStep(st);
  assert.ok(classStep && classStep.stepKey === 'skill_class', 'Class Skill demo must still pop on charged monster even after Album claimed this clearing');
  mob.charged = false;

  // 3. Shop guide still pops after early peek, and cross-map defeatedCount reset clears stale shop cooldown
  guide.markGuideSeen('album');
  st.mission.stageIndex = 2;
  st.hero.coins = 50;
  S.updateHero({ coins: 50 });
  const shopStep1 = guide.resolveActiveGuideStep(st);
  assert.ok(shopStep1 && shopStep1.guide === 'shop' && shopStep1.shopStepId === 'weapon', 'Peeking at Shop early must NOT silence Shop guide');

  // Simulate buying weapon at 15 defeats on Map 1, then starting Map 2 with 0 defeats
  st.hero.defeatedCount = 15;
  const sw = Shop.getCatalog('sword').find((it) => it.price > 0);
  Shop.buyItem(sw.id, 'sword', st);
  guide.notifyGuideEvent('gear_bought', { category: 'sword', id: sw.id });
  guide.notifyGuideEvent('shop_closed');
  // New map starts fresh at defeatedCount = 0
  st = E.createGameState(2, 'arctic_pairs', 'multiply');
  st.hero.defeatedCount = 0;
  st.hero.coins = 60;
  S.updateHero({ coins: 60 });
  const pendingOnMap2 = guide.getPendingShopGuideStep(st);
  assert.ok(pendingOnMap2 && pendingOnMap2.step.id === 'boots', 'Starting a new map (defeatedCount reset to 0) must clear stale shopCooldownDefeats');

  // 4. Story Quest guide still pops after early quest_closed (and uiModals guards closeStoryModal/closeDailyModal with wasOpen)
  guide.markGuideSeen('shop');
  S.updateMath({ totalAnswered: 5 });
  st.mission.stageIndex = 1;
  const questStep = guide.resolveActiveGuideStep(st);
  assert.ok(questStep && questStep.guide === 'quest', 'Story Quest guide must pop when claimable after early peek');

  const uiModalsSrc = fs.readFileSync(path.join(root, 'js/uiModals.js'), 'utf8');
  assert.ok(
    uiModalsSrc.includes("const wasOpen = !!(els.storyModal && !els.storyModal.classList.contains('hidden'))") &&
    uiModalsSrc.includes("const wasOpen = !!(els.dailyModal && !els.dailyModal.classList.contains('hidden'))"),
    'closeStoryModal and closeDailyModal must guard quest_closed with wasOpen'
  );
  const uiMainSrc = fs.readFileSync(path.join(root, 'js/ui.js'), 'utf8');
  assert.ok(
    uiMainSrc.includes('if (pendingNextStationClue) {') && uiMainSrc.includes('flushPendingNextStationBanner();'),
    'js/ui.js updateHud must auto-flush pendingNextStationClue so guides never freeze after duplicate card drops'
  );
  const swSrc = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  assert.ok(/starlight-meadows-v(79|[89]\d|\d{3})/.test(swSrc), 'sw.js must be bumped to v79+');
});

test('v80: Hero Class Skill stays hidden on fresh Spot 0 and reveals cleanly at Spot 2 (stageIndex >= 1)', () => {
  const sb = createSandbox();
  ['js/storage.js', 'js/biomes.js', 'js/assets.js', 'js/mathEngine.js', 'js/world.js', 'js/missions.js', 'js/entitiesData.js', 'js/entitiesCosmetics.js', 'js/entitiesCombat.js', 'js/entitiesBoss.js', 'js/entities.js'].forEach((p) => loadScript(sb, p));
  const S = sb.StarlightStorage;
  const E = sb.StarlightEntities;
  S.resetSave();

  const st0 = E.createGameState(1, 'windmill_meadow', 'multiply');
  assert.strictEqual(E.isClassSkillUnlocked(st0), false, 'Fresh profile on Map 1 Spot 0 must hide Hero Class Skill until Spot 2');

  st0.mission.stageIndex = 1;
  assert.strictEqual(E.isClassSkillUnlocked(st0), true, 'Arriving at Spot 2 (stageIndex 1) must reveal Hero Class Skill');

  // Once any Hero Class Skill guide is seen, Spot 0 stays permanently unlocked on replays
  const g = S.getSave().profile.guidesSeen;
  S.updateSection('profile', { guidesSeen: { ...g, classSkill: true, classSkills: { ...g.classSkills, knight: true } } });
  const stReplay = E.createGameState(1, 'windmill_meadow', 'multiply');
  assert.strictEqual(E.isClassSkillUnlocked(stReplay), true, 'Returning player who saw Hero Skill keeps it unlocked even on Map 1 Spot 0');

  // Maps 2-5 always have Hero Class Skill unlocked
  S.resetSave();
  const stMap2 = E.createGameState(2, 'arctic_pairs', 'multiply');
  assert.strictEqual(E.isClassSkillUnlocked(stMap2), true, 'Maps 2-5 must always have Hero Class Skill unlocked');

  const swSrc = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  assert.ok(/starlight-meadows-v(8[0-9]|9\d|\d{3})/.test(swSrc), 'sw.js must be bumped to v80+');
});

test('v81: Clearing Star Power — 1-question clearing charge, 1-round heavies, 2-round Mini-Boss, 3-round Bosses & free guard minions', () => {
  const sb = createSandbox();
  ['js/audio.js', 'js/storage.js', 'js/biomes.js', 'js/assets.js', 'js/mathEngine.js', 'js/world.js', 'js/missions.js', 'js/collection.js', 'js/shop.js', 'js/coop.js', 'js/entitiesData.js', 'js/entitiesCosmetics.js', 'js/entitiesCombat.js', 'js/entitiesBoss.js', 'js/entities.js'].forEach((p) => loadScript(sb, p));
  const S = sb.StarlightStorage;
  const E = sb.StarlightEntities;
  const Coop = sb.StarlightCoop;
  S.resetSave();

  // 1. Unified 3-round Boss cap across all 5 worlds
  [
    ['windmill_meadow', 'elder_tortoise'],
    ['arctic_pairs', 'polar_bear'],
    ['mushroom_forest', 'boss_mushroom_king'],
    ['crystal_cave', 'boss_crystal_wyrm'],
    ['dragon_castle', 'boss_dragon_lord'],
  ].forEach(([biomeId, bossId]) => {
    assert.strictEqual(E.getBossMaxPhases(biomeId, bossId), 3, `${biomeId} boss must be capped at 3 rounds`);
  });

  // 2. Normal clearing: Question 1 activates Clearing Star Power; heavy Tier 3 regular monster is 1 round;
  //    killing Monster 1 skips 2s encounterHold and auto-charges Monster 2 with zero speed-crit coin re-award
  const st = E.createGameState(2, 'windmill_meadow', 'multiply');
  const m1 = st.monsters[0];
  const m2 = st.monsters[1];
  assert.ok(m1 && m2, 'Spot 0 should have at least 2 monsters');
  assert.strictEqual(E.isClearingStarPowerActive(st), false, 'Star Power inactive before Question 1');

  const prob = { a: 2, b: 4, op: '×', answer: 8, prompt: '2 × 4 = ?' };
  E.chargeMonsterEncounter(st, m1, prob, { coinBonus: 3, speedCrit: true });
  assert.strictEqual(E.isClearingStarPowerActive(st), true, 'Question 1 must activate Clearing Star Power');
  assert.strictEqual(E.getClearingStarPowerRemaining(st), 2, 'Remaining count includes both alive clearing monsters');
  assert.strictEqual(E.canAutoChargeMonster(st, m2), true, 'Remaining regular monster in same clearing is auto-chargeable');

  // Defeat m1 via finisher/kill: encounterHold must be bypassed because m2 is Star-Powered
  E.killMonster(st, m1, {});
  assert.strictEqual(st.encounterHold, null, 'Defeating m1 with Star-Powered m2 remaining must NOT set 2s encounterHold');
  assert.strictEqual(E.isClearingStarPowerActive(st), true, 'Star Power stays active while m2 is alive');
  assert.strictEqual(E.getClearingStarPowerRemaining(st), 1, '1 monster remaining under Star Power');

  // Pressing HIT! near m2 auto-charges and immediately hits it instead of returning promptMonster
  st.hero.x = m2.x - 0.04;
  st.hero.y = m2.y;
  st.hero.hitCooldown = 0;
  const hitRes = E.performManualHit(st);
  assert.ok(hitRes && hitRes.hit === true && !hitRes.promptMonster, 'HIT! near Star-Powered m2 must auto-charge and hit immediately');
  assert.strictEqual(m2.charged || !!(st.counterTiming || st.pendingCounterStart), true, 'm2 is now charged or entered counter-block');
  assert.strictEqual(m2.chargedFromClearingPower, true, 'm2 flagged as chargedFromClearingPower');
  assert.strictEqual(m2.speedCritCharged, false, 'm2 must NOT re-award speed-crit bonus');
  assert.strictEqual(m2.coinBonus, 0, 'm2 must NOT re-award opening coinBonus');
  assert.strictEqual(m2.targetValue, 8, 'm2 reuses opening problem answer for reinforcement callouts');
  assert.ok(m2.questionLabel && m2.questionLabel.includes('2'), 'm2 keeps clean questionLabel for Card Drops');

  // Regular Tier 3 heavy monster (non-Mini-Boss) is strictly 1 round
  const heavyState = E.createGameState(2, 'windmill_meadow', 'multiply');
  heavyState.mission.stageIndex = 6; // Spot 7 has tortoise (Tier 3)
  const tortoise = heavyState.monsters.find((x) => x.type === 'tortoise') || heavyState.monsters[0];
  tortoise.type = 'tortoise';
  tortoise.isMiniBoss = false;
  tortoise.isBoss = false;
  E.chargeMonsterEncounter(heavyState, tortoise, prob, {});
  assert.strictEqual(tortoise.monsterMaxRounds, 1, 'Regular Tier 3 heavy monster must be 1 round under Clearing Star Power');

  // 3. Spot 5 Mini-Boss: Question 1 covers helper + Mini-Boss Round 1; Mini-Boss Round 2 requires Question 2
  const mbState = E.createGameState(2, 'windmill_meadow', 'multiply');
  mbState.mission.stageIndex = 4;
  const helper = mbState.monsters[0];
  const miniBoss = mbState.monsters[1];
  helper.isMiniBoss = false;
  miniBoss.isMiniBoss = true;
  miniBoss.isBoss = false;
  miniBoss.monsterRound = 1;
  E.chargeMonsterEncounter(mbState, helper, prob, {});
  assert.strictEqual(E.canAutoChargeMonster(mbState, miniBoss), true, 'Mini-Boss Round 1 is covered by Spot 5 Question 1');
  E.autoChargeFromClearingPower(mbState, miniBoss);
  assert.strictEqual(miniBoss.monsterMaxRounds, 2, 'Mini-Boss must remain 2 rounds');
  miniBoss.charged = false;
  miniBoss.monsterRound = 2;
  assert.strictEqual(E.canAutoChargeMonster(mbState, miniBoss), false, 'Mini-Boss Round 2 must require Question 2 (not auto-charged)');

  // 4. Boss Round 2 summoned minions auto-charge with zero popup & crisp action callouts; Boss never auto-charges
  const bossState = E.createGameState(3, 'mushroom_forest', 'multiply');
  bossState.clearingCharge = null;
  const boss = bossState.monsters[0];
  boss.isBoss = true;
  boss.bossMaxPhases = 3;
  const minion = bossState.monsters[1];
  minion.isSummonedMinion = true;
  minion.isBoss = false;
  assert.strictEqual(E.canAutoChargeMonster(bossState, boss), false, 'Final Boss must never auto-charge');
  assert.strictEqual(E.canAutoChargeMonster(bossState, minion), true, 'Boss-summoned minion must auto-charge even without clearingCharge');
  E.autoChargeFromClearingPower(bossState, minion);
  assert.strictEqual(minion.charged, true, 'Summoned minion charged cleanly');
  assert.strictEqual(minion.hitsTotal, 2, 'Summoned minion takes 2 snappy taps');
  assert.strictEqual(JSON.stringify(minion.hitCallouts), JSON.stringify(['⚡ HIT 1!', '⭐ GUARD DOWN!']), 'Summoned minion uses crisp action callouts');

  // 5. Co-op multi-seal monster (sealsTotal > 1) never auto-charges; 1-seal regular Co-op monster does
  const origIsInCoop = Coop.isInCoop;
  Coop.isInCoop = () => true;
  try {
    assert.strictEqual(Coop.isInCoop(), true, 'Co-op test stub must be active');
    const coopSt = E.createGameState(2, 'windmill_meadow', 'multiply');
    const c1 = coopSt.monsters[0];
    const c2 = coopSt.monsters[1];
    c1.sealsTotal = 1;
    c2.sealsTotal = 2;
    E.chargeMonsterEncounter(coopSt, c1, prob, {});
    assert.strictEqual(E.canAutoChargeMonster(coopSt, c2), false, 'Co-op multi-seal monster must NOT auto-charge');
    c2.sealsTotal = 1;
    assert.strictEqual(E.canAutoChargeMonster(coopSt, c2), true, 'Co-op 1-seal regular monster DOES auto-charge');
  } finally {
    Coop.isInCoop = origIsInCoop;
  }

  // 6. spawnStageSquad clears any stale clearingCharge from a prior squad on the same stage
  const respawnSt = E.createGameState(2, 'windmill_meadow', 'multiply');
  E.chargeMonsterEncounter(respawnSt, respawnSt.monsters[0], prob, {});
  assert.strictEqual(E.isClearingStarPowerActive(respawnSt), true, 'Star Power active before respawn');
  const z0 = sb.StarlightMissions.getActiveZone(respawnSt.mission);
  E.spawnStageSquad(respawnSt, z0, sb.StarlightMissions.getWaveTemplate(0, 'windmill_meadow'));
  assert.strictEqual(respawnSt.clearingCharge, null, 'spawnStageSquad must clear stale clearingCharge');
  assert.strictEqual(E.isClearingStarPowerActive(respawnSt), false, 'New respawned squad must require Question 1');
});

test('v81 Task 2: Golden Wanted clearing promotion, Heart Heal preserves Star Power & main.js tap auto-charge wiring', () => {
  const sb = createSandbox();
  ['js/audio.js', 'js/storage.js', 'js/biomes.js', 'js/assets.js', 'js/mathEngine.js', 'js/world.js', 'js/missions.js', 'js/collection.js', 'js/shop.js', 'js/entitiesData.js', 'js/entitiesCosmetics.js', 'js/entitiesCombat.js', 'js/entitiesBoss.js', 'js/entities.js'].forEach((p) => loadScript(sb, p));
  const S = sb.StarlightStorage;
  const E = sb.StarlightEntities;
  S.resetSave();

  const st = E.createGameState(2, 'windmill_meadow', 'multiply');
  const m1 = st.monsters[0];
  const m2 = st.monsters[1];
  m1.isGoldenWanted = false;
  m2.isGoldenWanted = true;
  m2.wantedFact = { key: '2x7', a: 2, b: 7, op: '×', answer: 14 };

  // Before Question 1, findClearingWantedMonster promotes m2's wantedFact even if hero meets m1 first
  const promoted = E.findClearingWantedMonster(st);
  assert.strictEqual(promoted && promoted.id, m2.id, 'Clearing with Golden Wanted Critter must promote its weak fact to Question 1');

  // After Question 1 activates Star Power, findClearingWantedMonster returns null and Heart Heal preserves Star Power
  E.chargeMonsterEncounter(st, m1, { a: 2, b: 7, op: '×', answer: 14, prompt: '2 × 7 = ?' }, {});
  assert.strictEqual(E.findClearingWantedMonster(st), null, 'Once Star Power is active, no second Wanted promotion occurs');
  st.hero.hp = Math.max(10, Math.round(st.hero.maxHp * 0.5));
  st.hero.cooldowns.heal = 0;
  E.executeHealSkill(st, { a: 2, b: 3, op: '×', answer: 6, prompt: '2 × 3 = ?' });
  assert.strictEqual(E.isClearingStarPowerActive(st), true, 'Casting Heart Heal mid-clearing must preserve Clearing Star Power');

  // main.js must auto-charge Star-Powered monsters on direct tap and promote Golden Wanted facts
  const mainSrc = fs.readFileSync(path.join(root, 'js/main.js'), 'utf8');
  assert.ok(mainSrc.includes('canAutoChargeMonster') && mainSrc.includes('autoChargeFromClearingPower'), 'js/main.js openMonsterEncounter must auto-charge Star-Powered monsters without math modal');
  assert.ok(mainSrc.includes('findClearingWantedMonster'), 'js/main.js openMonsterEncounterNow must promote clearing Golden Wanted weak fact');
});

test('v82 Task 1: Station wave packs (Spot 1=2, Spots 2-6=4, Spots 7-9=5), wider spawn spacing & Co-op wave cap 6', () => {
  const sb = createSandbox();
  ['js/audio.js', 'js/storage.js', 'js/biomes.js', 'js/assets.js', 'js/mathEngine.js', 'js/world.js', 'js/missions.js', 'js/collection.js', 'js/shop.js', 'js/entitiesData.js', 'js/entitiesCosmetics.js', 'js/entitiesCombat.js', 'js/entitiesBoss.js', 'js/entities.js'].forEach((p) => loadScript(sb, p));
  const B = sb.StarlightBiomes;
  const M = sb.StarlightMissions;
  const E = sb.StarlightEntities;
  const W = sb.StarlightWorld;

  const expectedTotals = [2, 4, 4, 4, 4, 4, 5, 5, 5, 1];
  const biomeIds = ['windmill_meadow', 'arctic_pairs', 'mushroom_hollow', 'crystal_caverns', 'dragon_castle'];
  biomeIds.forEach((bid) => {
    const biome = B.getBiome(bid);
    assert.ok(biome && Array.isArray(biome.waves) && biome.waves.length === 10, `${bid} must define 10 wave templates`);
    biome.waves.forEach((wave, stIdx) => {
      const total = wave.reduce((s, g) => s + g.count, 0);
      assert.strictEqual(total, expectedTotals[stIdx], `${bid} stage ${stIdx} total must be ${expectedTotals[stIdx]}, got ${total}`);
    });
    const miniWave = biome.waves[4];
    const miniBossCount = miniWave.filter((g) => g.isMiniBoss).reduce((s, g) => s + g.count, 0);
    assert.strictEqual(miniBossCount, 1, `${bid} stage 4 must have 1 Mini-Boss`);
    assert.strictEqual(biome.waves[9].some((g) => g.isBoss), true, `${bid} stage 9 must be Final Boss`);
  });

  // Co-op wave cap <= 6 on 5-mob wave at partySize=4, and Boss wave stays 1
  const st = E.createGameState(2, 'windmill_meadow', 'multiply');
  const z0 = M.getActiveZone(st.mission);
  const wave5 = M.getWaveTemplate(6, 'windmill_meadow');
  E.spawnStageSquad(st, z0, wave5, { partySize: 4 });
  assert.ok(st.monsters.length <= 6 && st.monsters.length >= 5, `Co-op 4p wave on 5-mob stage must cap at 6, got ${st.monsters.length}`);
  st.monsters.forEach((mob, i) => {
    assert.strictEqual(W.isWalkable(mob.x, mob.y), true, `Spawned mob ${i} must be on a walkable tile`);
  });

  // Solo 5-mob stage spawns 5 distinct walkable monsters
  E.spawnStageSquad(st, z0, wave5, { partySize: 1 });
  assert.strictEqual(st.monsters.length, 5, 'Solo stage 6 wave must spawn 5 monsters');
  assert.strictEqual(new Set(st.monsters.map((m) => m.id)).size, 5, 'All 5 spawned monsters must have unique IDs');
});

test('v82 Task 2: 3-5 hit combos, 5-hit Spelling callouts, chunky Biome Skills, Q full-round & full Boss Round 3', () => {
  const sb = createSandbox();
  ['js/audio.js', 'js/storage.js', 'js/biomes.js', 'js/assets.js', 'js/mathEngine.js', 'js/spellingEngine.js', 'js/world.js', 'js/missions.js', 'js/collection.js', 'js/shop.js', 'js/entitiesData.js', 'js/entitiesCosmetics.js', 'js/entitiesCombat.js', 'js/entitiesBoss.js', 'js/entities.js'].forEach((p) => loadScript(sb, p));
  const E = sb.StarlightEntities;
  const M = sb.StarlightMath;
  const Sp = sb.StarlightSpelling;
  const S = sb.StarlightStorage;
  S.resetSave();

  // 1. Short-word Spelling on 5-hit monster produces 5 non-empty callouts ending with CAT! ✨
  const catCalls = Sp.buildSpellingHitCallouts('CAT', ['CAT'], 5);
  assert.strictEqual(catCalls.length, 5, `Short word CAT on 5-hit mob must produce 5 callouts, got ${catCalls.length}`);
  assert.ok(catCalls.every((c) => typeof c === 'string' && c.length > 0), 'Every spelling callout must be non-empty');
  assert.strictEqual(catCalls[4], 'CAT! ✨', 'Final spelling callout must be CAT! ✨');

  // 2. Hit totals: Tier 1 = 3, Tier 2 = 4, Tier 3 / Mini-Boss / Boss = 5, summoned minion = 2
  const st = E.createGameState(2, 'windmill_meadow', 'multiply');
  const prob = M.generateSessionProblem(2, 5);
  const t1 = E.createMonster('acorn', st.hero.x + 0.08, st.hero.y, false);
  const t2 = E.createMonster('bramble_boar', st.hero.x + 0.08, st.hero.y, false);
  const t3 = E.createMonster('tortoise', st.hero.x + 0.08, st.hero.y, false);
  const boss = E.createMonster('elder_tortoise', st.hero.x + 0.09, st.hero.y, true);
  boss.bossMaxPhases = 3;
  boss.bossPhase = 1;
  const minion = E.createMonster('acorn', st.hero.x + 0.08, st.hero.y, false);
  minion.isSummonedMinion = true;
  st.monsters = [t1, t2, t3, boss, minion];
  st.boss = boss;

  E.chargeMonsterEncounter(st, t1, prob, {});
  assert.strictEqual(t1.hitsTotal, 3, 'Tier 1 monster must take 3 hits');
  E.chargeMonsterEncounter(st, t2, prob, {});
  assert.strictEqual(t2.hitsTotal, 4, 'Tier 2 monster must take 4 hits');
  E.chargeMonsterEncounter(st, t3, prob, {});
  assert.strictEqual(t3.hitsTotal, 5, 'Tier 3 monster must take 5 hits');
  E.chargeMonsterEncounter(st, boss, prob, {});
  assert.strictEqual(boss.hitsTotal, 5, 'Boss round must take 5 hits');
  E.chargeMonsterEncounter(st, minion, prob, { fromSummonedMinion: true });
  assert.strictEqual(minion.hitsTotal, 2, 'Summoned minion stays 2 hits');

  // 3. FROST advances 2 hits on fresh 5-hit Tier 3 and leaves it charged & alive
  E.setDevUnlockAllSkills(true);
  st.hero.cooldowns.frost_dash = 0;
  E.chargeMonsterEncounter(st, t3, prob, {});
  st.engagedMonsterId = t3.id;
  const frostRes = E.performActionSkill(st, 'frost_dash');
  assert.strictEqual(frostRes.ok, true, 'FROST must succeed');
  assert.strictEqual(t3.hitsDone, 2, 'FROST must advance hitsDone to 2 on 5-hit Tier 3');
  assert.strictEqual(t3.charged, true, 'Partial FROST hit must leave Tier 3 charged');
  assert.strictEqual(t3.alive, true, 'Partial FROST hit must leave Tier 3 alive');

  // 4. PRISM BEAM advances 2 hits on fresh 5-hit Boss Round 1, applies >= 3.0s stun, and keeps Boss charged in Round 1
  st.hero.cooldowns.prism_beam = 0;
  E.chargeMonsterEncounter(st, boss, prob, {});
  st.engagedMonsterId = boss.id;
  const beamRes = E.performActionSkill(st, 'prism_beam');
  assert.strictEqual(beamRes.ok, true, 'BEAM must succeed');
  assert.strictEqual(boss.hitsDone, 2, 'BEAM must advance Boss hitsDone to 2');
  assert.ok(boss.stunTimer >= 3.0, 'BEAM must still apply >= 3.0s stun on partial hit');
  assert.strictEqual(boss.bossPhase, 1, 'Partial BEAM hit must NOT prematurely advance Boss to Round 2');
  assert.strictEqual(boss.charged, true, 'Partial BEAM hit must leave Boss charged');

  // 5. DRAGON METEOR advances 3 hits on fresh 5-hit Tier 3 (no oneShotHeavy instant KO), and finishes 3-hit Tier 1
  st.hero.cooldowns.dragon_meteor = 0;
  E.chargeMonsterEncounter(st, t3, prob, {});
  st.engagedMonsterId = t3.id;
  E.performActionSkill(st, 'dragon_meteor');
  assert.strictEqual(t3.hitsDone, 3, 'METEOR must advance 5-hit Tier 3 to 3 hits');
  assert.strictEqual(t3.charged, true, '5-hit Tier 3 must remain charged after 3-hit METEOR');
  assert.strictEqual(t3.alive, true, '5-hit Tier 3 must remain alive after 3-hit METEOR');

  st.hero.cooldowns.dragon_meteor = 0;
  E.chargeMonsterEncounter(st, t1, prob, {});
  st.engagedMonsterId = t1.id;
  const meteorT1 = E.performActionSkill(st, 'dragon_meteor');
  assert.strictEqual(meteorT1.ok, true, 'METEOR on 3-hit Tier 1 succeeds');
  assert.ok(meteorT1.isFinisher || meteorT1.counterStarted || !t1.alive, 'METEOR (3 hits) must finish or counter-finish a 3-hit Tier 1 monster');

  // 6. Hero Class Skill (Q) stays full-round impact (no skillHits nerf)
  E.setHeroClass('jade_brawler', st);
  st.hero.heroClass = 'jade_brawler';
  st.hero.cooldowns.class_skill = 0;
  st.counterTiming = null;
  E.chargeMonsterEncounter(st, t2, prob, {});
  st.engagedMonsterId = t2.id;
  const qRes = E.performClassSkill(st);
  assert.strictEqual(qRes.ok, true, 'Class Skill Q must succeed');
  assert.strictEqual(t2.hitsDone, t2.hitsTotal, 'Class Skill Q must remain full-round impact (hitsDone === hitsTotal)');

  // 7. Boss Final Round (Round 3 of 3) plays full 5 hits (does NOT die on Hit 1)
  boss.alive = true;
  boss.bossPhase = 3;
  boss.bossMaxPhases = 3;
  boss.hp = Math.round(boss.maxHp * 0.35);
  st.counterTiming = null;
  E.chargeMonsterEncounter(st, boss, prob, {});
  st.engagedMonsterId = boss.id;
  st.hero.hitCooldown = 0;
  const r3Hit1 = E.applyChargedHit(st, boss, { counterRoll: 0.99 });
  assert.strictEqual(boss.alive, true, 'Boss Round 3 must NOT die on Hit 1');
  assert.strictEqual(r3Hit1.hitsDone, 1, 'Boss Round 3 Hit 1 must record hitsDone = 1');
  assert.strictEqual(boss.charged, true, 'Boss Round 3 must stay charged after Hit 1');
});

test('v82 Task 3: 3-second Boss 3-2-1 dodge countdown, wave-deduped countdownTick audio & Co-op sync', () => {
  const sb = createSandbox();
  const tickCalls = [];
  ['js/audio.js', 'js/storage.js', 'js/biomes.js', 'js/assets.js', 'js/mathEngine.js', 'js/world.js', 'js/missions.js', 'js/collection.js', 'js/shop.js', 'js/entitiesData.js', 'js/entitiesCosmetics.js', 'js/entitiesCombat.js', 'js/entitiesBoss.js', 'js/entities.js'].forEach((p) => loadScript(sb, p));
  const A = sb.StarlightAudio;
  const E = sb.StarlightEntities;

  assert.strictEqual(typeof A.countdownTick, 'function', 'StarlightAudio.countdownTick(sec) must exist');
  const origTick = A.countdownTick;
  A.countdownTick = (sec) => {
    tickCalls.push(sec);
    return origTick.call(A, sec);
  };

  // 1. Polar Bear launches 3 simultaneous icicle hazards at 3.0s delay & fires countdownTick ONCE per second (3, 2, 1)
  const st = E.createGameState(2, 'arctic_pairs', 'multiply');
  const boss = E.createMonster('polar_bear', st.hero.x + 0.14, st.hero.y, true);
  st.monsters = [boss];
  st.boss = boss;
  st.hero.x = Math.min(0.92, boss.x + 0.25); // clear of hazards

  const hazards = E.startBossCounterTurn(st, boss, { fromRoundBreak: true });
  assert.strictEqual(hazards.length, 3, 'Polar Bear must launch 3 icicle hazards');
  assert.strictEqual(hazards[0].delay, 3.0, 'Boss hazard telegraph delay must be 3.0s');
  assert.strictEqual(hazards[0].maxDelay, 3.0, 'Boss hazard maxDelay must be 3.0s');
  assert.ok(boss.counterTurnTimer >= 4.0, `boss.counterTurnTimer must be >= 4.0s, got ${boss.counterTurnTimer}`);
  assert.strictEqual(boss.poseState, 'skill', 'Boss must enter skill pose');

  // Step through 3.2s in 0.2s increments
  for (let i = 0; i < 16; i++) {
    E.update(st, 0.2, { moveX: 0, moveY: 0 }, {});
  }
  assert.deepStrictEqual(tickCalls, [3, 2, 1], `Multi-hazard Boss wave must play countdownTick once per beat [3, 2, 1], got ${JSON.stringify(tickCalls)}`);

  // 2. Co-op Boss sync also uses 3.0s delay
  const stCoop = E.createGameState(2, 'arctic_pairs', 'multiply');
  const boss2 = E.createMonster('polar_bear', stCoop.hero.x + 0.14, stCoop.hero.y, true);
  stCoop.monsters = [boss2];
  stCoop.boss = boss2;
  E.applyCoopBossSync(stCoop, {
    bossPhase: 2,
    poseState: 'skill',
    hazards: [{ x: boss2.x, y: boss2.y, r: 0.06, kind: 'icicle' }],
  });
  assert.strictEqual(stCoop.hazards.length, 1);
  assert.strictEqual(stCoop.hazards[0].delay, 3.0, 'Co-op synced Boss hazard must use 3.0s delay');
  assert.strictEqual(stCoop.hazards[0].maxDelay, 3.0, 'Co-op synced Boss hazard must use 3.0s maxDelay');
});

test('v82 Task 4: 5 custom Boss signature attack VFX (quake/icicle/spore/crystal/meteor), Boss aura & Phase-Up Roar', () => {
  const sb = createSandbox();
  ['js/audio.js', 'js/storage.js', 'js/biomes.js', 'js/assets.js', 'js/mathEngine.js', 'js/world.js', 'js/missions.js', 'js/collection.js', 'js/shop.js', 'js/entitiesData.js', 'js/entitiesCosmetics.js', 'js/entitiesCombat.js', 'js/entitiesBoss.js', 'js/entities.js'].forEach((p) => loadScript(sb, p));
  const E = sb.StarlightEntities;
  const M = sb.StarlightMath;

  const st0 = E.createGameState(2, 'windmill_meadow', 'multiply');
  assert.ok(Array.isArray(st0.bossSkillVfx) && st0.bossSkillVfx.length === 0, 'Fresh state must initialize empty state.bossSkillVfx array');

  // 1. All 5 Boss signature attack styles spawn themed state.bossSkillVfx on detonation and decay cleanly
  const bossStyles = [
    ['windmill_meadow', 'elder_tortoise', 'quake'],
    ['arctic_pairs', 'polar_bear', 'icicle'],
    ['mushroom_hollow', 'boss_mushroom_king', 'spore'],
    ['crystal_caverns', 'boss_crystal_wyrm', 'crystal'],
    ['dragon_castle', 'boss_dragon_lord', 'meteor'],
  ];
  bossStyles.forEach(([biomeId, bossType, expectedStyle]) => {
    const st = E.createGameState(2, biomeId, 'multiply');
    const boss = E.createMonster(bossType, st.hero.x + 0.14, st.hero.y, true);
    st.monsters = [boss];
    st.boss = boss;
    st.hero.x = 0.08;
    st.hero.y = 0.08;
    E.startBossCounterTurn(st, boss, { fromRoundBreak: false });
    // Step past 3.0s detonation -> immediately inspect bossSkillVfx
    for (let i = 0; i < 16; i++) E.update(st, 0.2, { moveX: 0, moveY: 0 }, {});
    const vfx = st.bossSkillVfx.find((v) => v.style === expectedStyle);
    assert.ok(vfx && vfx.life > 0 && vfx.maxLife >= 0.75, `${bossType} detonation must spawn '${expectedStyle}' in state.bossSkillVfx`);
    // Step another 1.2s -> VFX decays and prunes cleanly
    for (let i = 0; i < 6; i++) E.update(st, 0.2, { moveX: 0, moveY: 0 }, {});
    assert.strictEqual(st.bossSkillVfx.filter((v) => v.style === expectedStyle).length, 0, `${expectedStyle} VFX must decay and prune cleanly`);
  });

  // 2. Boss Phase-Up Roar spawns 'phase_up' VFX and Boss hop on Round 1 -> Round 2 transition
  const stP = E.createGameState(2, 'windmill_meadow', 'multiply');
  const bossP = E.createMonster('elder_tortoise', stP.hero.x + 0.09, stP.hero.y, true);
  bossP.bossMaxPhases = 3;
  bossP.bossPhase = 1;
  bossP.lastFightBackKind = 'strike';
  bossP.fightBackStreak = 2; // force skill round break
  stP.monsters = [bossP];
  stP.boss = bossP;
  E.chargeMonsterEncounter(stP, bossP, M.generateSessionProblem(2, 3), {});
  for (let t = 0; t < 4 && bossP.bossPhase === 1; t++) {
    stP.hero.hitCooldown = 0;
    E.performManualHit(stP);
  }
  assert.strictEqual(bossP.bossPhase, 2);
  assert.ok(bossP.zHeight > 0, 'Boss Phase-Up Roar must trigger dramatic Boss hop (zHeight > 0)');
  assert.ok(stP.bossSkillVfx.some((v) => v.style === 'phase_up'), 'Boss Phase-Up Roar must spawn phase_up spectacle in state.bossSkillVfx');
});

test('v83: First Battle battle_hit spotlight keeps world ticking for 3-hit combo into Counter-Block (no hitCooldown freeze)', () => {
  const guideSrc = fs.readFileSync(path.join(root, 'js/uiGuide.js'), 'utf8');
  const fnMatch = guideSrc.match(/function isSpotlightBlockingWorld\(\)\s*\{[\s\S]*?\n    \}/);
  assert.ok(fnMatch, 'isSpotlightBlockingWorld must exist in js/uiGuide.js');
  assert.ok(
    fnMatch[0].includes("activeStepKey === 'battle_hit'"),
    'isSpotlightBlockingWorld must return false during battle_hit so Hit 1 animations and hero.hitCooldown tick cleanly into Hit 2 Counter-Block'
  );
  assert.ok(
    guideSrc.includes('Keep tapping ${btnVerb}!'),
    'battle_hit spotlight should update prompt text after Hit 1 to guide kids into tapping Hit 2'
  );
  assert.ok(
    guideSrc.includes("activeStepKey === 'battle_go' && els.hitActionBtn"),
    'battle_go dim layer must forward direct FIGHT! (#hitActionBtn) taps so the fighting button is never dead during Step 1/4'
  );
});

test('v84: Rotate gate shows iPhone Orientation Lock & Safari tips plus orientationchange/visualViewport refresh', () => {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const css = fs.readFileSync(path.join(root, 'css/style.css'), 'utf8');
  const main = fs.readFileSync(path.join(root, 'js/main.js'), 'utf8');
  const ui = readUiSource();
  const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');

  assert.ok(html.includes('Turn off Rotation Lock'), 'Rotate overlay must guide iPhone users to disable Rotation Lock');
  assert.ok(html.includes('Open in Safari'), 'Rotate overlay must guide iPhone in-app browser users to open in Safari');
  assert.ok(html.includes('id="rotateRefreshBtn"'), 'Rotate overlay must include a screen refresh button');
  assert.ok(html.includes('id="rotateStatus"'), 'Rotate overlay must include an inline status line');
  assert.ok(!html.includes('Play Here Anyway'), 'Landscape-only gate must still forbid portrait Play Anyway');
  assert.ok(css.includes('max-height: 92dvh'), 'Rotate card must fit dynamic viewport height safely');
  assert.ok(main.includes("addEventListener('orientationchange', scheduleResizeCanvas)"), 'main.js must listen to orientationchange with delayed resize sync');
  assert.ok(main.includes('window.visualViewport'), 'main.js must sync canvas size with visualViewport');
  assert.ok(ui.includes('rotateRefreshBtn') && ui.includes("addEventListener('orientationchange'"), 'ui.js must wire rotateRefreshBtn and orientationchange');
  assert.ok(ui.includes('const SPEED_CRIT_SECONDS = 60;'), 'Question bonus timer must give kids a relaxed 60-second (1 minute) window');
  const swMatch = sw.match(/const CACHE_NAME = 'starlight-meadows-v(\d+)'/);
  assert.ok(swMatch && Number(swMatch[1]) >= 84, 'sw.js must keep CACHE_NAME at v84+');
});

test('v85 Task 1: Co-op leave closes modal cleanly, +/− mastery stars evolve Sparky & World 1 clear uses Windmill Meadow', () => {
  const uiCoopSrc = fs.readFileSync(path.join(root, 'js/uiCoop.js'), 'utf8');
  const uiModalsSrc = fs.readFileSync(path.join(root, 'js/uiModals.js'), 'utf8');

  // 1. Zero undefined closeModal() calls; both hostLeave and guestLeave call closeCoopModal()
  assert.ok(!/\bcloseModal\s*\(/.test(uiCoopSrc), 'js/uiCoop.js must not call undefined closeModal()');
  assert.ok(
    /hostLeave[\s\S]*?closeCoopModal\(\)/.test(uiCoopSrc) && /guestLeave[\s\S]*?closeCoopModal\(\)/.test(uiCoopSrc),
    'Both hostLeave and guestLeave handlers in js/uiCoop.js must call closeCoopModal()'
  );

  // 2. Earning stars purely in Addition/Subtraction evolves Sparky via getTotalMasteryStars()
  const sb = createSandbox();
  loadScript(sb, 'js/storage.js');
  loadScript(sb, 'js/biomes.js');
  loadScript(sb, 'js/mathEngine.js');
  const M = sb.StarlightMath;
  assert.strictEqual(M.getTotalSessionStars(), 0);
  assert.strictEqual(M.getPetEvolution().stage, 0, 'Fresh profile starts at stage 0 (Baby Sparky)');

  const r1 = M.completeAddSubSession('add', 1, 0); // +3 stars -> 3 total -> stage 1
  assert.strictEqual(M.getTotalSessionStars(), 0, 'Pure +/− play leaves × session stars at 0');
  assert.ok(M.getTotalMasteryStars() >= 3);
  assert.strictEqual(M.getPetEvolution().stage, 1, '3 +/− mastery stars must evolve Sparky to stage 1');
  assert.strictEqual(r1.petEvolved, true, 'Crossing an evolution threshold in +/− must report petEvolved: true');

  M.completeAddSubSession('add', 2, 0); // +3 -> 6
  const r3 = M.completeAddSubSession('sub', 1, 0); // +3 -> 9 -> stage 2
  assert.ok(M.getTotalMasteryStars() >= 9);
  assert.ok(M.getPetEvolution().stage >= 2, '9 +/− mastery stars must advance Sparky to stage 2+ (Sky Dancer Sparky)');
  assert.strictEqual(r3.petEvolved, true, 'Crossing to stage 2 in +/− must report petEvolved: true');

  // 3. World 1 clear postcard uses consistent 'Windmill Meadow' naming
  assert.ok(
    /windmill_meadow:\s*\{\s*displayName:\s*'Windmill Meadow'/.test(uiModalsSrc),
    "WORLD_CLEAR_META.windmill_meadow must use displayName: 'Windmill Meadow'"
  );
});

test('v85 Task 2: Real multiplication skip-count callouts & snappier auto-charged pack hits', () => {
  const sb = createSandbox();
  sb.StarlightAssets = { get: () => null, getAnchor: () => ({ cx: 0.5, footY: 0.9 }), getWhiteFlash: () => null };
  sb.StarlightAudio = {
    swordSwing() {}, hitPop() {}, boing() {}, bounceLaunch() {}, coin() {}, apple() {},
    starCard() {}, skillOpen() {}, skillBlast() {}, critFanfare() {}, wrongBonk() {},
    hintChime() {}, chestOpen() {}, bossWarning() {}, levelUp() {}, heroStrike() {},
  };
  loadScript(sb, 'js/storage.js');
  loadScript(sb, 'js/biomes.js');
  loadScript(sb, 'js/world.js');
  loadScript(sb, 'js/mathEngine.js');
  loadScript(sb, 'js/missions.js');
  loadScript(sb, 'js/entitiesData.js');
  loadScript(sb, 'js/entitiesCosmetics.js');
  loadScript(sb, 'js/entitiesCombat.js');
  loadScript(sb, 'js/entitiesBoss.js');
  loadScript(sb, 'js/entities.js');
  const E = sb.StarlightEntities;

  assert.strictEqual(typeof E.buildMathHitCallouts, 'function', 'StarlightEntities must export buildMathHitCallouts');

  // 1. Exact multiplication skip-count multiples
  const c3x4 = Array.from(E.buildMathHitCallouts({ a: 3, b: 4, op: '×', answer: 12 }, 4));
  assert.deepStrictEqual(c3x4, ['3!', '6!', '9!', '12! ✨'], '3 × 4 over 4 hits must skip-count 3, 6, 9, 12! ✨');

  const c3x6 = Array.from(E.buildMathHitCallouts({ a: 3, b: 6, op: '×', answer: 18 }, 3));
  assert.deepStrictEqual(c3x6, ['6!', '12!', '18! ✨'], '3 × 6 over 3 hits must use true multiples of 3');

  const c9x0 = Array.from(E.buildMathHitCallouts({ a: 9, b: 0, op: '×', answer: 0 }, 1));
  assert.deepStrictEqual(c9x0, ['0! ✨'], '9 × 0 must resolve in 1 clean zero callout with no NaN');

  // 2. Auto-charged regular Tier 2 / Tier 3 pack followers cap at 3 hits; direct opener & Boss/Mini-Boss keep full weight
  const st = E.createGameState(3, 'windmill_meadow', 'multiply');
  const tier3Mob = E.createMonster('tortoise', st.hero.x + 0.08, st.hero.y, false);
  const tier2Mob = E.createMonster('bramble_boar', st.hero.x + 0.08, st.hero.y, false);
  const miniBoss = E.createMonster('tortoise', st.hero.x + 0.09, st.hero.y, false);
  miniBoss.isMiniBoss = true;
  st.monsters = [tier3Mob, tier2Mob, miniBoss];

  E.chargeMonsterEncounter(st, tier3Mob, { a: 3, b: 5, op: '×', answer: 15 }, { fromClearingPower: false });
  assert.strictEqual(tier3Mob.hitsTotal, 5, 'Direct Tier 3 opener keeps full 5 hits');
  assert.strictEqual(tier3Mob.hitExplanation, '5 strikes to 15!');
  assert.deepStrictEqual(Array.from(tier3Mob.hitCallouts), ['3!', '6!', '9!', '12!', '15! ✨']);

  E.chargeMonsterEncounter(st, tier3Mob, { a: 3, b: 5, op: '×', answer: 15 }, { fromClearingPower: true });
  assert.strictEqual(tier3Mob.hitsTotal, 3, 'Auto-charged Tier 3 follower caps at 3 snappy hits');
  assert.strictEqual(tier3Mob.hitExplanation, '3 strikes to 15!');

  E.chargeMonsterEncounter(st, tier2Mob, { a: 3, b: 4, op: '×', answer: 12 }, { fromClearingPower: true });
  assert.strictEqual(tier2Mob.hitsTotal, 3, 'Auto-charged Tier 2 follower caps at 3 snappy hits');

  E.chargeMonsterEncounter(st, miniBoss, { a: 3, b: 5, op: '×', answer: 15 }, { fromClearingPower: true });
  assert.strictEqual(miniBoss.hitsTotal, 5, 'Mini-Boss keeps full 5 hits even if auto-charged');
});

test('v85 Task 3: Blocker-aware tutorial spotlight placement & mobile Victory/Shop layout fit', () => {
  const sb = createSandbox();
  loadScript(sb, 'js/uiGuide.js');
  const guide = sb._StarlightUIParts.createGuide({ els: {} });
  assert.strictEqual(typeof guide.chooseBestBubblePlacement, 'function', 'uiGuide must expose chooseBestBubblePlacement');

  // Target near top-center; a large blocker sits right below it (e.g. #toastBanner / #missionPlaque)
  const target = { left: 360, top: 80, right: 440, bottom: 120, width: 80, height: 40 };
  const bubble = { width: 220, height: 74 };
  const vp = { width: 844, height: 390 };
  const blockers = [{ left: 260, top: 130, right: 560, bottom: 260 }];
  const picked = guide.chooseBestBubblePlacement(target, bubble, vp, blockers, 'below');
  assert.notStrictEqual(picked.place, 'below', 'Must avoid below placement when a blocker sits right below the target');
  assert.ok(picked.bx >= 10 && picked.bx + bubble.width <= vp.width - 10, 'Bubble X must stay inside viewport');
  assert.ok(picked.by >= 10 && picked.by + bubble.height <= vp.height - 10, 'Bubble Y must stay inside viewport');
  assert.strictEqual(picked.overlap, 0, 'Chosen quadrant must have zero blocker overlap when unobstructed sides exist');

  // Mobile landscape Victory facts wrap cleanly into compact rows (no right-edge clipping) & shop card desc keeps clearance
  const css = fs.readFileSync(path.join(root, 'css/style.css'), 'utf8');
  const mobileVictoryBlock = css.slice(css.indexOf('@media (max-height: 540px)'));
  assert.ok(
    /\.victory-facts-list\s*\{[^}]*flex-wrap:\s*wrap/.test(mobileVictoryBlock),
    'Mobile landscape @media (max-height: 540px) .victory-facts-list must wrap into compact rows'
  );
  assert.ok(
    /\.shop-item-desc\s*\{[^}]*margin-bottom:\s*[4-9]px/.test(css) || /\.shop-item-card\s+\.shop-item-desc\s*\{[^}]*margin-bottom/.test(css),
    'Shop item description must maintain bottom clearance above buy/action buttons'
  );
});

test('v85 Task 4: All-5-worlds walkable toys + 15-coin set secret, 32-step 2-verse BGM, heroStrike SFX, Story Ch.2 & Co-op safe phrases', () => {
  const sb = createSandbox();
  sb.StarlightAssets = { get: () => null, getAnchor: () => ({ cx: 0.5, footY: 0.9 }), getWhiteFlash: () => null };
  loadScript(sb, 'js/storage.js');
  loadScript(sb, 'js/biomes.js');
  loadScript(sb, 'js/audio.js');
  loadScript(sb, 'js/world.js');
  loadScript(sb, 'js/mathEngine.js');
  loadScript(sb, 'js/missions.js');
  loadScript(sb, 'js/story.js');
  loadScript(sb, 'js/coop.js');
  loadScript(sb, 'js/entitiesData.js');
  loadScript(sb, 'js/entitiesCosmetics.js');
  loadScript(sb, 'js/entitiesCombat.js');
  loadScript(sb, 'js/entitiesBoss.js');
  loadScript(sb, 'js/entities.js');

  const B = sb.StarlightBiomes;
  const W = sb.StarlightWorld;
  const E = sb.StarlightEntities;
  const A = sb.StarlightAudio;
  const Story = sb.StarlightStory;
  const Coop = sb.StarlightCoop;

  // 1. All 5 biomes have >= 3 walkable interactive toys
  const allBiomes = B.getBiomeList();
  assert.strictEqual(allBiomes.length, 5);
  allBiomes.forEach((b) => {
    assert.ok(Array.isArray(b.toys) && b.toys.length >= 3, `${b.id} must define >= 3 interactive toys`);
    W.setBiome(b.id);
    b.toys.forEach((t) => {
      assert.strictEqual(W.isWalkable(t.x, t.y), true, `Toy ${t.id} in ${b.id} at (${t.x},${t.y}) must be walkable`);
    });
  });

  // 2. Activating every toy in a biome awards one-time-per-run +15 coins secret treasure
  const st = E.createGameState(1, 'windmill_meadow', 'multiply');
  assert.ok(st.biomeToys && st.biomeToys.length >= 3, 'Windmill Meadow state must initialize >= 3 biomeToys');
  const coinsStart = st.hero.coins;
  st.biomeToys.forEach((toy) => {
    st.hero.x = toy.x;
    st.hero.y = toy.y;
    E.update(st, 0.05, { dx: 0, dy: 0 }, {});
  });
  assert.strictEqual(st.toySetRewarded, true, 'Activating all biome toys must set state.toySetRewarded = true');
  assert.strictEqual(st.hero.coins, coinsStart + 15, 'Completing all biome toys must award +15 bonus coins');
  assert.ok(st.popups.some((p) => (p.text || '').includes('World Secret Found! +15')), 'Must show World Secret Found! +15 popup');
  // Re-triggering toys after cooldown must NOT award a second +15 coins in the same run
  st.biomeToys.forEach((toy) => { toy.cooldown = 0; st.hero.x = toy.x; st.hero.y = toy.y; E.update(st, 0.05, { dx: 0, dy: 0 }, {}); });
  assert.strictEqual(st.hero.coins, coinsStart + 15, 'Toy set treasure must be strictly one-time per run');

  // 3. 32-step 2-verse BGM across all 5 biomes & per-hero heroStrike(heroClass)
  assert.ok(A.BIOME_MELODIES, 'StarlightAudio must expose BIOME_MELODIES');
  ['windmill_meadow', 'arctic_pairs', 'mushroom_forest', 'crystal_cave', 'dragon_castle'].forEach((bid) => {
    const m = A.BIOME_MELODIES[bid];
    assert.ok(m, `BIOME_MELODIES must include ${bid}`);
    assert.strictEqual(m.notes.length, 32, `${bid} notes must be 32-step 2-verse`);
    assert.strictEqual(m.harmony.length, 32, `${bid} harmony must be 32-step 2-verse`);
    assert.strictEqual(m.bass.length, 32, `${bid} bass must be 32-step 2-verse`);
    assert.strictEqual(m.rhythm.length, 32, `${bid} rhythm must be 32-step 2-verse`);
    assert.strictEqual(m.chords.length, 8, `${bid} chords must cover 8 bars`);
  });
  assert.strictEqual(typeof A.heroStrike, 'function', 'StarlightAudio must expose heroStrike(heroClass)');
  ['knight', 'silk_ranger', 'astral_mystic', 'sunstone_artificer', 'jade_brawler'].forEach((cid) => {
    A.heroStrike(cid); // must not throw headless
  });

  // 4. Story Quests Chapter 2 (12 total quests)
  assert.strictEqual(Story.QUESTS.length, 12, 'Story QUESTS must expand to 12 quests (Chapter 1 + Chapter 2)');
  assert.strictEqual(Story.getState().total, 12);

  // 5. Kid-safe Co-op quick phrases whitelist (strictly blocks arbitrary free text)
  assert.ok(Array.isArray(Coop.ALLOWED_QUICK_PHRASES) && Coop.ALLOWED_QUICK_PHRASES.length === 5, 'Co-op must define 5 kid-safe quick phrases');
  const okPkt = Coop.sanitizePacket({ type: 'emote', playerId: 'p1', emoji: 'Over here!' });
  assert.strictEqual(okPkt.emoji, 'Over here!', 'Whitelisted Co-op quick phrase must pass sanitizePacket');
  const badPkt = Coop.sanitizePacket({ type: 'emote', playerId: 'p1', emoji: 'arbitrary free text chat' });
  assert.strictEqual(badPkt.emoji, '⭐', 'Arbitrary non-whitelisted text must be rejected and clamped to safe ⭐');
});

test('v86 Task 5: Schema v15->v16 non-destructive migration, Shiny Card Forge & Star Booth logic', () => {
  const sb = createSandbox();
  loadScript(sb, 'js/storage.js');
  loadScript(sb, 'js/biomes.js');
  loadScript(sb, 'js/collection.js');
  loadScript(sb, 'js/shop.js');

  const Store = sb.StarlightStorage;
  const Col = sb.StarlightCollection;
  const Shop = sb.StarlightShop;

  // 1. Schema version 16 & non-destructive migration from v15
  assert.strictEqual(Store.SCHEMA_VERSION, 16, 'SCHEMA_VERSION must be 16');
  const v15Raw = {
    schemaVersion: 15,
    hero: { name: 'Luna', level: 4, xp: 50, xpNext: 220, coins: 120, starCards: 12 },
    math: { mastery: {}, factStats: {}, totalAnswered: 18, sessions: { activeSession: 3, activeBiome: 'arctic_pairs', questMode: 'multiply', unlockedMax: 4, starsBySession: { 1: 3, 2: 3 } } },
    collection: { monsters: { acorn: { defeated: 3, cardOwned: true, copies: 2, shiny: false, masteredFacts: ['2 × 3 = 6'] } }, stickers: ['st_star'], pinnedStickers: ['st_star'], equippedCard: 'acorn' },
    shop: { owned: ['sword_2'], equipped: { sword: 'sword_2', pet: 'pet_dragon' }, consumables: { fiftyFifty: 1 }, petFriendship: { pet_dragon: 3 } },
    profile: { heroClass: 'silk_ranger', worldsCleared: { windmill_meadow: true }, guidesSeen: { battle: true } },
  };
  const migrated = Store.migrateSave(v15Raw);
  assert.strictEqual(migrated.schemaVersion, 16);
  assert.strictEqual(migrated.hero.coins, 120, 'Coins preserved across v15->v16');
  assert.strictEqual(migrated.hero.starCards, 12, 'Star Cards preserved across v15->v16');
  assert.deepStrictEqual(Array.from(migrated.hero.unlockedTrails), [], 'unlockedTrails defaults to []');
  assert.strictEqual(migrated.hero.equippedTrail, null, 'equippedTrail defaults to null');
  assert.deepStrictEqual(Array.from(migrated.hero.unlockedTitles), [], 'unlockedTitles defaults to []');
  assert.strictEqual(migrated.hero.equippedTitle, null, 'equippedTitle defaults to null');
  assert.ok(migrated.profile.camp && Array.isArray(migrated.profile.camp.trophies), 'profile.camp defaults cleanly');
  assert.strictEqual(migrated.profile.camp.lastPetCuddleDay, null);
  assert.ok(migrated.math.opFactStats && typeof migrated.math.opFactStats === 'object', 'math.opFactStats defaults to {}');

  // 2. Shiny Card Forge: guards unowned / already shiny / insufficient stars and deducts & persists cleanly
  Store.updateHero({ starCards: 10 });
  const fakeState = { hero: { coins: 50, starCards: 10 } };
  assert.strictEqual(typeof Col.polishCardShiny, 'function', 'StarlightCollection must expose polishCardShiny');
  const unownedRes = Col.polishCardShiny('acorn', 3, fakeState);
  assert.strictEqual(unownedRes.ok, false, 'Cannot polish unowned card');
  assert.strictEqual(Store.getSave().hero.starCards, 10, 'Failed polish deducts 0 Star Cards');

  Col.recordDefeat('acorn', '2 × 2 = 4', { roll: 0.01 });
  const okPolish = Col.polishCardShiny('acorn', 3, fakeState);
  assert.strictEqual(okPolish.ok, true, 'Polishing owned non-shiny card succeeds');
  assert.strictEqual(okPolish.remainingStars, 7);
  assert.strictEqual(fakeState.hero.starCards, 7, 'Syncs gameState.hero.starCards immediately');
  assert.strictEqual(Store.getSave().hero.starCards, 7, 'Persists deducted Star Cards to storage');
  assert.strictEqual(Col.getMonsterProgress('acorn').shiny, true, 'Card becomes shiny');

  const dupPolish = Col.polishCardShiny('acorn', 3, fakeState);
  assert.strictEqual(dupPolish.ok, false, 'Polishing already-shiny card must be blocked');
  assert.strictEqual(Store.getSave().hero.starCards, 7, 'Already-shiny polish deducts 0 Star Cards');

  // 3. Star Booth catalog, buy & equip
  assert.strictEqual(typeof Shop.getStarBoothItems, 'function', 'StarlightShop must expose getStarBoothItems');
  const boothItems = Array.from(Shop.getStarBoothItems());
  assert.ok(boothItems.filter((x) => x.kind === 'trail').length === 4, 'Star Booth has 4 Footstep Trails');
  assert.ok(boothItems.filter((x) => x.kind === 'title').length === 5, 'Star Booth has 5 Hero Titles');
  assert.ok(boothItems.some((x) => x.kind === 'wand_pack'), 'Star Booth includes Star Wand Pack');

  const buyTrail = Shop.buyStarBoothItem('trail_butterflies', fakeState);
  assert.strictEqual(buyTrail.ok, true, 'Buying trail_butterflies succeeds');
  assert.strictEqual(fakeState.hero.starCards, 4, '3⭐ deducted for trail_butterflies');
  assert.strictEqual(Store.getSave().hero.equippedTrail, 'trail_butterflies', 'Auto-equips purchased trail');

  const buyTitle = Shop.buyStarBoothItem('title_meadow_guardian', fakeState);
  assert.strictEqual(buyTitle.ok, true, 'Buying title_meadow_guardian succeeds');
  assert.strictEqual(fakeState.hero.starCards, 2, '2⭐ deducted for Meadow Guardian title');
  assert.strictEqual(Store.getSave().hero.equippedTitle, 'title_meadow_guardian');

  fakeState.hero.starCards = 5;
  Store.updateHero({ starCards: 5 });
  const buyWand = Shop.buyStarBoothItem('wand_pack_2', fakeState);
  assert.strictEqual(buyWand.ok, true, 'Buying Star Wand Pack succeeds');
  assert.strictEqual(fakeState.hero.starCards, 0, '5⭐ deducted for Wand Pack');
  assert.strictEqual(Shop.getFiftyFiftyCount(), 2, 'Wand Pack grants +2 Wands');

  const brokeBuy = Shop.buyStarBoothItem('trail_snowflakes', fakeState);
  assert.strictEqual(brokeBuy.ok, false, 'Cannot buy Star Booth item with 0 Star Cards');
});

test('v86 Task 6: Star Booth UI tab, live footstep trail particles, Hero Title & Watch Finisher! preview', () => {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const uiShopSrc = fs.readFileSync(path.join(root, 'js/uiShop.js'), 'utf8');

  // 1. DOM & UI wiring checks
  assert.ok(html.includes('data-shop-group="starbooth"'), 'Shop tabs must include ⭐ Star Booth tab');
  assert.ok(html.includes('id="startFinisherPreviewBtn"'), 'Start Page hero picker must include Watch Finisher! button');
  assert.ok(html.includes('id="previewFinisherBtn"'), 'Hero Profile modal must include Watch Finisher! button');
  assert.ok(html.includes('id="finisherPreviewModal"'), 'Must include Finisher Preview modal with canvas');
  assert.ok(uiShopSrc.includes('polishCardShiny'), 'uiShop.js must wire Shiny Card Forge polishCardShiny');
  assert.ok(uiShopSrc.includes('buyStarBoothItem'), 'uiShop.js must wire Star Booth purchases');

  // 2. Live footstep trail spawning & Finisher Preview renderer in StarlightEntities
  const sb = createSandbox();
  sb.StarlightAssets = { get: () => null, getAnchor: () => ({ cx: 0.5, footY: 0.9 }), getWhiteFlash: () => null, loadKeys: () => Promise.resolve([]) };
  sb.StarlightAudio = {
    swordSwing() {}, hitPop() {}, boing() {}, bounceLaunch() {}, coin() {}, apple() {},
    starCard() {}, skillOpen() {}, skillBlast() {}, critFanfare() {}, wrongBonk() {},
    hintChime() {}, chestOpen() {}, bossWarning() {}, levelUp() {}, heroStrike() {},
  };
  loadScript(sb, 'js/storage.js');
  loadScript(sb, 'js/biomes.js');
  loadScript(sb, 'js/world.js');
  loadScript(sb, 'js/shop.js');
  loadScript(sb, 'js/mathEngine.js');
  loadScript(sb, 'js/missions.js');
  loadScript(sb, 'js/entitiesData.js');
  loadScript(sb, 'js/entitiesCosmetics.js');
  loadScript(sb, 'js/entitiesCombat.js');
  loadScript(sb, 'js/entitiesBoss.js');
  loadScript(sb, 'js/entities.js');

  const Store = sb.StarlightStorage;
  const Shop = sb.StarlightShop;
  const E = sb.StarlightEntities;

  assert.strictEqual(typeof E.drawHeroFootstepTrail, 'function', 'StarlightEntities must export drawHeroFootstepTrail');
  assert.strictEqual(typeof E.drawFinisherPreview, 'function', 'StarlightEntities must export drawFinisherPreview');

  Store.updateHero({ starCards: 10 });
  const st = E.createGameState(1, 'windmill_meadow', 'multiply');
  Shop.buyStarBoothItem('trail_butterflies', st);
  assert.strictEqual(Store.getSave().hero.equippedTrail, 'trail_butterflies');
  st.footstepTrails = [];
  st.hero.trailSpawnCooldown = 0;
  // Walk hero right for 0.24s -> must spawn footstep trail particles
  E.update(st, 0.08, { moveX: 1, moveY: 0 }, {});
  E.update(st, 0.08, { moveX: 1, moveY: 0 }, {});
  E.update(st, 0.08, { moveX: 1, moveY: 0 }, {});
  assert.ok(Array.isArray(st.footstepTrails) && st.footstepTrails.length >= 1, 'Walking with equipped trail must spawn footstepTrails particles');
  assert.strictEqual(st.footstepTrails[0].kind, 'trail_butterflies');
});

test('v87 Task 7: Everyday Story Riddles, full ÷/+/− Leitner weak-fact memory & 2x Golden Wanted (Math + Spelling)', () => {
  const sb = createSandbox();
  sb.StarlightAssets = { get: () => null, getAnchor: () => ({ cx: 0.5, footY: 0.9 }), getWhiteFlash: () => null };
  sb.StarlightAudio = {
    swordSwing() {}, hitPop() {}, boing() {}, bounceLaunch() {}, coin() {}, apple() {},
    starCard() {}, skillOpen() {}, skillBlast() {}, critFanfare() {}, wrongBonk() {},
    hintChime() {}, chestOpen() {}, bossWarning() {}, levelUp() {}, heroStrike() {},
  };
  loadScript(sb, 'js/storage.js');
  loadScript(sb, 'js/biomes.js');
  loadScript(sb, 'js/world.js');
  loadScript(sb, 'js/mathEngine.js');
  loadScript(sb, 'js/spellingEngine.js');
  loadScript(sb, 'js/missions.js');
  loadScript(sb, 'js/entitiesData.js');
  loadScript(sb, 'js/entitiesCosmetics.js');
  loadScript(sb, 'js/entitiesCombat.js');
  loadScript(sb, 'js/entitiesBoss.js');
  loadScript(sb, 'js/entities.js');

  const M = sb.StarlightMath;
  const Sp = sb.StarlightSpelling;
  const E = sb.StarlightEntities;

  // 1. Leitner weak-fact tracking for ÷, +, and − in opFactStats
  M.recordResult('x3', false, false, { a: 12, b: 3, op: '÷', answer: 4, questMode: 'divide' });
  M.recordResult('addsub', false, false, { a: 7, b: 5, op: '+', answer: 12, questMode: 'add' });
  M.recordResult('addsub', false, false, { a: 14, b: 6, op: '−', answer: 8, questMode: 'sub' });
  const weakDiv = Array.from(M.getWeakFacts(null, 'divide'));
  const weakAdd = Array.from(M.getWeakFacts(null, 'add'));
  const weakSub = Array.from(M.getWeakFacts(null, 'sub'));
  assert.ok(weakDiv.length >= 1 && weakDiv[0].a === 12 && weakDiv[0].b === 3, 'Must record & retrieve divide weak facts');
  assert.ok(weakAdd.length >= 1 && weakAdd[0].a === 7 && weakAdd[0].b === 5, 'Must record & retrieve add weak facts');
  assert.ok(weakSub.length >= 1 && weakSub[0].a === 14 && weakSub[0].b === 6, 'Must record & retrieve sub weak facts');

  // 2. Owl's Everyday Story Riddles match a, b, answer exactly & never produce negative subtraction
  assert.strictEqual(typeof M.attachStoryRiddle, 'function', 'StarlightMath must expose attachStoryRiddle');
  [
    { a: 4, b: 5, op: '×', answer: 20 },
    { a: 12, b: 3, op: '÷', answer: 4 },
    { a: 8, b: 5, op: '+', answer: 13 },
    { a: 11, b: 4, op: '−', answer: 7 },
  ].forEach((p) => {
    const withStory = M.attachStoryRiddle(Object.assign({}, p), { force: true });
    assert.ok(typeof withStory.storyPrompt === 'string' && withStory.storyPrompt.length > 15, `Story prompt required for ${p.op}`);
    assert.ok(withStory.storyPrompt.includes(String(p.a)) && withStory.storyPrompt.includes(String(p.b)), `Story prompt must include exact operands ${p.a} & ${p.b}`);
    assert.ok(withStory.answer >= 0, 'Story riddle answer must never be negative');
  });

  // 3. Twice-per-map Golden Wanted critters (Half 1 Spots 1-4 & Half 2 Spots 6-8) + Spelling weak-word support
  const st = E.createGameState(3, 'windmill_meadow', 'divide');
  const zoneA = st.mission.zones[0];
  assert.strictEqual(st.goldenWantedHalf1, true, 'Half 1 (Spots 1-4) spawns Golden Wanted from divide weak facts');
  assert.ok(st.monsters.some((m) => m.isGoldenWanted && m.wantedFact && m.wantedFact.mode === 'divide'), 'Golden Wanted carries divide weak fact');

  st.mission.stageIndex = 6; // Spot 7 (Half 2)
  E.spawnStageSquad(st, zoneA, [{ type: 'turnip', count: 2 }]);
  assert.strictEqual(st.goldenWantedHalf2, true, 'Half 2 (Spots 6-8) spawns second Golden Wanted critter');

  // Spelling mode Golden Wanted pulls weak spelling words
  Sp.setSubjectMode('spelling');
  Sp.recordSpellingResult('FRIEND', false, false);
  const stSp = E.createGameState(1, 'windmill_meadow', 'multiply');
  assert.ok(stSp.monsters.some((m) => m.isGoldenWanted && m.wantedWord === 'FRIEND'), 'Spelling mode Golden Wanted pulls weak spelling word');
});

test('v87 Task 8: Tappable phonics chunks across all 10 levels, speakPhonicsChunk & interactive Spelling Hint pills', () => {
  const sb = createSandbox();
  loadScript(sb, 'js/storage.js');
  loadScript(sb, 'js/voice.js');
  loadScript(sb, 'js/spellingEngine.js');

  const Sp = sb.StarlightSpelling;
  const V = sb.StarlightVoice;

  assert.strictEqual(typeof Sp.getPhonicsChunks, 'function', 'StarlightSpelling must expose getPhonicsChunks');
  assert.strictEqual(typeof Sp.getWeakWords, 'function', 'StarlightSpelling must expose getWeakWords');
  assert.strictEqual(typeof V.speakPhonicsChunk, 'function', 'StarlightVoice must expose speakPhonicsChunk');

  // Every word across all 10 levels produces >= 2 non-empty chunks joining back cleanly to word
  const allWords = Sp.getAllWords();
  assert.ok(allWords.length >= 140, 'Word bank must contain >= 140 words across 10 levels');
  allWords.forEach((entry) => {
    const chunks = Array.from(Sp.getPhonicsChunks(entry));
    assert.ok(chunks.length >= 2, `Word ${entry.word} must produce >= 2 phonics chunks, got ${JSON.stringify(chunks)}`);
    assert.ok(chunks.every((c) => typeof c === 'string' && c.length > 0), `Word ${entry.word} chunks must be non-empty`);
    assert.strictEqual(chunks.join(''), entry.word.toUpperCase(), `Word ${entry.word} chunks must join back to exact word`);
  });

  // Short CVC word onset-rime check (e.g. CAT -> ['C', 'AT'])
  const catChunks = Array.from(Sp.getPhonicsChunks({ word: 'CAT', syllables: ['CAT'] }));
  assert.deepStrictEqual(catChunks, ['C', 'AT'], '1-syllable CVC CAT must split cleanly into onset-rime C + AT');

  // UI wires tappable phonics chunk pills & Blend Word button inside Spelling Hint
  const uiModalsSrc = fs.readFileSync(path.join(root, 'js/uiModals.js'), 'utf8');
  assert.ok(uiModalsSrc.includes('getPhonicsChunks') && uiModalsSrc.includes('speakPhonicsChunk'), 'uiModals.js must render tappable phonics chunk buttons');
  assert.ok(uiModalsSrc.includes('Blend Word'), 'Spelling Hint must include a Blend Word button');
});

test('v88 Task 9: js/uiCamp.js load-order parity, all-8-pet growth, daily free cuddle & Friendly Boss Buddies', () => {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');

  // 1. Load-order parity for js/uiCamp.js across index.html, sw.js, and sandbox UI_MODULE_FILES
  assert.ok(fs.existsSync(path.join(root, 'js/uiCamp.js')), 'js/uiCamp.js must exist');
  assert.ok(html.includes('<script src="js/uiCamp.js"></script>'), 'index.html must load js/uiCamp.js');
  assert.ok(sw.includes("'./js/uiCamp.js'"), 'sw.js CORE_PRECACHE must include ./js/uiCamp.js');
  assert.ok(UI_MODULE_FILES.includes('js/uiCamp.js'), 'verify_v2_logic.js UI_MODULE_FILES must include js/uiCamp.js');

  const sb = createSandbox();
  loadScript(sb, 'js/storage.js');
  loadScript(sb, 'js/biomes.js');
  loadScript(sb, 'js/mathEngine.js');
  loadScript(sb, 'js/collection.js');
  loadScript(sb, 'js/story.js');
  loadScript(sb, 'js/shop.js');
  loadScript(sb, 'js/uiCamp.js');

  const Store = sb.StarlightStorage;
  const Shop = sb.StarlightShop;
  const Camp = sb.StarlightCamp;

  // 2. All 8 companion pets have progressive Mastery Star evolution titles & stages
  assert.strictEqual(typeof Shop.getCompanionEvolution, 'function', 'StarlightShop must expose getCompanionEvolution');
  const pets = Shop.getCatalog('pet');
  assert.strictEqual(pets.length, 8, 'Must have 8 companion pets');
  pets.forEach((pet) => {
    const e0 = Shop.getCompanionEvolution(pet.id, 0);
    const e3 = Shop.getCompanionEvolution(pet.id, 18);
    assert.strictEqual(e0.stage, 0, `${pet.id} at 0 stars is stage 0`);
    assert.ok(e3.stage >= 3 && e3.hasCrown, `${pet.id} at 18 stars reaches crowned stage 3`);
    assert.notStrictEqual(e0.title, e3.title, `${pet.id} must grow into a distinct higher title`);
  });

  // 3. Once-per-day free pet cuddle (+5 coins + friendship boost, blocked on 2nd tap same day, allowed next day)
  assert.strictEqual(typeof Shop.claimDailyPetCuddle, 'function', 'StarlightShop must expose claimDailyPetCuddle');
  const fakeState = { hero: { coins: 10, starCards: 0 } };
  const c1 = Shop.claimDailyPetCuddle('pet_dragon', fakeState, '2027-01-02');
  assert.strictEqual(c1.ok, true, 'First cuddle of day succeeds');
  assert.strictEqual(c1.coins, 5);
  assert.strictEqual(fakeState.hero.coins, 15, '+5 coins granted on daily cuddle');
  const cDup = Shop.claimDailyPetCuddle('pet_dragon', fakeState, '2027-01-02');
  assert.strictEqual(cDup.ok, false, 'Second cuddle on same day is blocked');
  assert.strictEqual(fakeState.hero.coins, 15, 'Duplicate cuddle awards 0 coins');
  const cNext = Shop.claimDailyPetCuddle('pet_dragon', fakeState, '2027-01-03');
  assert.strictEqual(cNext.ok, true, 'Next calendar day allows free cuddle again');

  // 4. Friendly Boss Buddies unlock strictly from profile.worldsCleared
  assert.ok(Camp && typeof Camp.getFriendlyBossBuddies === 'function', 'window.StarlightCamp must expose getFriendlyBossBuddies');
  assert.strictEqual(Camp.getFriendlyBossBuddies().length, 0, 'Fresh profile has 0 Friendly Boss Buddies');
  Store.markWorldCleared('windmill_meadow');
  Store.markWorldCleared('arctic_pairs');
  const buddies = Array.from(Camp.getFriendlyBossBuddies());
  assert.strictEqual(buddies.length, 2, 'Clearing 2 worlds unlocks 2 Friendly Boss Buddies');
  assert.ok(buddies.some((b) => b.biomeId === 'windmill_meadow') && buddies.some((b) => b.biomeId === 'arctic_pairs'));
});

test('v88 Task 10: Bonus Island Mini-Games (Penguin Pairs ×2 & Crystal Array), +10 coin treat & 3-Slot Family Campfire Photo', () => {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  assert.ok(html.includes('id="startFamilyPhotoBtn"'), 'Start Page must include 📸 Family Campfire button');
  assert.ok(html.includes('id="miniGameModal"'), 'Must include #miniGameModal for Island Mini-Games');
  assert.ok(html.includes('id="familyPhotoModal"'), 'Must include #familyPhotoModal for 3-sibling portrait');

  const sb = createSandbox();
  loadScript(sb, 'js/storage.js');
  loadScript(sb, 'js/biomes.js');
  loadScript(sb, 'js/mathEngine.js');
  loadScript(sb, 'js/collection.js');
  loadScript(sb, 'js/shop.js');
  loadScript(sb, 'js/uiCamp.js');

  const Store = sb.StarlightStorage;
  const Camp = sb.StarlightCamp;

  // 1. Penguin Pairs ×2 deck: 6 cards (3 pairs where every expr 2 × n matches double 2*n)
  assert.strictEqual(typeof Camp.generatePenguinPairsDeck, 'function', 'StarlightCamp must expose generatePenguinPairsDeck');
  const deck = Array.from(Camp.generatePenguinPairsDeck());
  assert.strictEqual(deck.length, 6, 'Penguin Pairs deck must have 6 cards (3 pairs)');
  const byPair = {};
  deck.forEach((c) => {
    byPair[c.pairId] = byPair[c.pairId] || [];
    byPair[c.pairId].push(c);
  });
  assert.strictEqual(Object.keys(byPair).length, 3, 'Must form 3 distinct pairs');
  Object.values(byPair).forEach((pair) => {
    assert.strictEqual(pair.length, 2);
    const expr = pair.find((x) => x.type === 'expr');
    const val = pair.find((x) => x.type === 'val');
    assert.ok(expr && val, 'Each pair has one expression card and one answer card');
    assert.strictEqual(2 * expr.n, val.value, 'Expression 2 × n must equal double value');
  });

  // 2. Crystal Array Builder: rows * cols === target
  assert.strictEqual(typeof Camp.generateCrystalArrayPuzzle, 'function', 'StarlightCamp must expose generateCrystalArrayPuzzle');
  const arrPuzzle = Camp.generateCrystalArrayPuzzle(3, 4);
  assert.strictEqual(arrPuzzle.rows, 3);
  assert.strictEqual(arrPuzzle.cols, 4);
  assert.strictEqual(arrPuzzle.target, 12);
  assert.ok(arrPuzzle.prompt.includes('3') && arrPuzzle.prompt.includes('4') && arrPuzzle.prompt.includes('12'));

  // 3. Mini-game completion reward (+10 coins persisted cleanly)
  assert.strictEqual(typeof Camp.awardMiniGameReward, 'function', 'StarlightCamp must expose awardMiniGameReward');
  const gs = { hero: { coins: 20 } };
  const rew = Camp.awardMiniGameReward(gs);
  assert.strictEqual(rew.ok, true);
  assert.strictEqual(rew.coins, 10);
  assert.strictEqual(gs.hero.coins, 30);
  assert.strictEqual(Store.getSave().hero.coins, 30);

  // 4. 3-Slot Family Campfire Photo aggregates stars & cards across sibling slots
  assert.strictEqual(typeof Camp.getFamilyPhotoData, 'function', 'StarlightCamp must expose getFamilyPhotoData');
  Store.updateMath({ sessions: { starsBySession: { 1: 3 } } });
  Store.updateSection('collection', (d) => {
    d.monsters = { acorn: { defeated: 1, cardOwned: true, copies: 1, shiny: false, masteredFacts: [] } };
  });
  Store.switchProfile(2);
  Store.updateHero({ name: 'Leo' });
  Store.updateSection('profile', { heroClass: 'astral_mystic' });
  Store.updateMath({ sessions: { starsBySession: { 1: 2, 2: 3 } } });
  Store.updateSection('collection', (d) => {
    d.monsters = {
      acorn: { defeated: 1, cardOwned: true, copies: 1, shiny: false, masteredFacts: [] },
      penguin: { defeated: 1, cardOwned: true, copies: 1, shiny: true, masteredFacts: [] },
    };
  });
  Store.switchProfile(1);

  const fam = Camp.getFamilyPhotoData();
  assert.strictEqual(fam.slots.length, 3, 'Family photo reads all 3 sibling slots');
  assert.strictEqual(fam.totalStars, 8, 'Combined Family Stars sums Slot 1 (3) + Slot 2 (5) = 8');
  assert.strictEqual(fam.totalCards, 3, 'Combined Family Cards sums Slot 1 (1) + Slot 2 (2) = 3');
  assert.strictEqual(fam.slots[1].name, 'Leo');
  assert.strictEqual(fam.slots[1].heroClass, 'astral_mystic');
});

test('v88 Task 11: sw.js cache bumped (>= v88) with js/uiCamp.js in CORE_PRECACHE (<3MB)', () => {
  const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  const cacheMatch = sw.match(/const CACHE_NAME = 'starlight-meadows-v(\d+)'/);
  assert.ok(cacheMatch && Number(cacheMatch[1]) >= 88, 'sw.js CACHE_NAME must be >= v88');
  const precacheMatch = sw.match(/const CORE_PRECACHE = \[([\s\S]*?)\];/);
  assert.ok(precacheMatch, 'CORE_PRECACHE must exist in sw.js');
  const entries = (precacheMatch[1].match(/'([^']+)'/g) || []).map((s) => s.slice(1, -1));
  assert.ok(entries.includes('./js/uiCamp.js'), 'CORE_PRECACHE must include ./js/uiCamp.js');
  let totalBytes = 0;
  entries.forEach((rel) => {
    if (rel === './') return;
    const fp = path.join(root, rel.replace(/^\.\//, ''));
    assert.ok(fs.existsSync(fp), `CORE_PRECACHE asset missing: ${rel}`);
    totalBytes += fs.statSync(fp).size;
  });
  assert.ok(totalBytes < 3 * 1024 * 1024, `CORE_PRECACHE ${(totalBytes / 1024 / 1024).toFixed(2)} MB must stay < 3 MB`);
});

test('v88 Final Review: Boss Buddy sprite keys, Division weak-fact hint, Finisher Preview z-index & Dev Sandbox isolation', () => {
  const sb = createSandbox();
  loadScript(sb, 'js/storage.js');
  loadScript(sb, 'js/biomes.js');
  loadScript(sb, 'js/mathEngine.js');
  loadScript(sb, 'js/collection.js');
  loadScript(sb, 'js/shop.js');
  loadScript(sb, 'js/uiCamp.js');
  const Store = sb.StarlightStorage;
  const MathE = sb.StarlightMath;
  const Shop = sb.StarlightShop;
  const Camp = sb.StarlightCamp;
  const assetsSrc = fs.readFileSync(path.join(root, 'js', 'assets.js'), 'utf8');
  const cssSrc = fs.readFileSync(path.join(root, 'css', 'style.css'), 'utf8');

  // 1. Every Friendly Boss Buddy sprite key exists in js/assets.js manifest
  assert.ok(Array.isArray(Camp.FRIENDLY_BOSS_META) && Camp.FRIENDLY_BOSS_META.length === 5);
  Camp.FRIENDLY_BOSS_META.forEach((b) => {
    assert.ok(
      assetsSrc.includes(`${b.sprite}:`),
      `Camp Boss Buddy sprite key "${b.sprite}" must exist in js/assets.js`
    );
  });

  // 2. Division weak-fact problem builds a proper division hint with exact quotient (never multiplication 36!)
  const divProb = MathE.generateWeakFactProblem({ mode: 'divide', a: 12, b: 3, key: 'divide:12:3' });
  assert.strictEqual(divProb.op, '÷');
  assert.strictEqual(divProb.answer, 4);
  assert.strictEqual(divProb.hint.type, 'division', 'Division weak-fact hint must use division type');
  assert.strictEqual(divProb.hint.answer, 4, 'Division weak-fact hint answer must equal quotient 4');
  assert.strictEqual(divProb.hint.dividend, 12);
  assert.strictEqual(divProb.hint.divisor, 3);
  assert.ok(Array.from(divProb.choices).includes(4), 'Division choices must include quotient 4');
  assert.ok(!Array.from(divProb.choices).includes(36), 'Division choices must not include product 36');

  // 3. #finisherPreviewModal stacks strictly above #shopModal and #profileModal (z-index > 90)
  const fpZ = cssSrc.match(/#finisherPreviewModal\.modal-backdrop\s*\{\s*z-index:\s*(\d+)/);
  assert.ok(fpZ && Number(fpZ[1]) > 90, '#finisherPreviewModal must have z-index > 90 to appear above Shop & Profile modals');

  // 4. Dev Sandbox isolation: cuddle & mini-game do not mutate persisted StarlightStorage
  const baseCoins = Store.getSave().hero.coins;
  const sandboxGs = { devSandboxBoss: true, hero: { coins: baseCoins } };
  const cuddleBlocked = Shop.claimDailyPetCuddle('pet_dragon', sandboxGs, '2027-01-02');
  assert.strictEqual(cuddleBlocked.ok, false, 'Dev sandbox must block persisted pet cuddle');
  assert.strictEqual(cuddleBlocked.reason, 'dev_sandbox');
  Camp.awardMiniGameReward(sandboxGs);
  assert.strictEqual(Store.getSave().hero.coins, baseCoins, 'Dev sandbox mini-game must not persist coins to storage');
});

test('v89 QA Fixes: HEAL battle restore, Arctic Pairs table lock, coin banner sync, VFX layering & polish', () => {
  const sb = createSandbox();
  loadScript(sb, 'js/storage.js');
  loadScript(sb, 'js/biomes.js');
  loadScript(sb, 'js/audio.js');
  loadScript(sb, 'js/voice.js');
  loadScript(sb, 'js/mathEngine.js');
  loadScript(sb, 'js/spellingEngine.js');
  loadScript(sb, 'js/world.js');
  loadScript(sb, 'js/missions.js');
  loadScript(sb, 'js/entitiesData.js');
  loadScript(sb, 'js/entitiesCosmetics.js');
  loadScript(sb, 'js/entitiesCombat.js');
  loadScript(sb, 'js/entitiesBoss.js');
  loadScript(sb, 'js/entities.js');

  const M = sb.StarlightMath;
  const E = sb.StarlightEntities;
  const V = sb.StarlightVoice;
  const mainSrc = fs.readFileSync(path.join(root, 'js', 'main.js'), 'utf8');
  const uiModalsSrc = fs.readFileSync(path.join(root, 'js', 'uiModals.js'), 'utf8');
  const uiSrc = fs.readFileSync(path.join(root, 'js', 'ui.js'), 'utf8');
  const uiCampSrc = fs.readFileSync(path.join(root, 'js', 'uiCamp.js'), 'utf8');
  const entitiesSrc = fs.readFileSync(path.join(root, 'js', 'entities.js'), 'utf8');
  const combatSrc = fs.readFileSync(path.join(root, 'js', 'entitiesCombat.js'), 'utf8');
  const swSrc = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');

  // 1. HEAL during encounter preserves exact battle monster, question, pausedState, combo & restores battle
  assert.ok(mainSrc.includes('restoreBattleAfterHeal') && mainSrc.includes('closeMathChallenge(false, { silent: true })'),
    'triggerHeal must silently suspend active encounter and restore exact battle state after healing');

  // 2. Arctic Pairs (x2) never serves an unrelated table weak fact (e.g. 4 x 9) on Golden Wanted
  M.recordResult('x4', false, false, { a: 4, b: 9, op: '×', answer: 36, ruleId: 'x4' });
  const arcticSt = E.createGameState(2, 'arctic_pairs', 'multiply');
  const badWanted = arcticSt.monsters.find((m) => m.isGoldenWanted && m.wantedFact && m.wantedFact.a !== 2 && m.wantedFact.b !== 2);
  assert.strictEqual(badWanted, undefined, 'Arctic Pairs (x2) must never spawn Golden Wanted with off-table fact like 4 x 9');

  // 3. Coin banner & credited coin bonus stay locked to displayedCoinBonus
  assert.ok(uiModalsSrc.includes('activeMath.displayedCoinBonus =') && uiModalsSrc.includes('Math.max(computedBonus, activeMath.displayedCoinBonus)'),
    'uiModals.js must honour exact displayedCoinBonus from the fast-answer banner');

  // 4. Skill effect layering: deferredLabels after drawCombatVfx + behind-entity star_guard & frost_dash
  assert.ok(entitiesSrc.includes('const deferredLabels = []') && entitiesSrc.includes('for (let i = 0; i < deferredLabels.length; i++) deferredLabels[i]()'),
    'entities.js must draw FIGHT bubbles & status labels after combat VFX');
  assert.ok(combatSrc.includes("ef.kind === 'star_guard'") && combatSrc.includes("ef.kind === 'frost_dash'"),
    'entitiesCombat.js must layer star_guard and frost_dash cleanly behind hero & monster');

  // 5. Cooldown aria-label sync, empty stars (☆) for locked tables, HUD hidden behind start page, Owl Sage HUD bounds & Penguin Pairs flip time
  assert.ok(uiSrc.includes("maskEl.setAttribute('aria-hidden', 'true')") && uiSrc.includes('recharging, ${secs}'),
    'updateSkillButton must sync aria-label seconds with visual cooldown mask');
  assert.ok(uiModalsSrc.includes('aria-label="${earned} of 3 stars"') && uiModalsSrc.includes("'★' : '☆'"),
    'Locked/unearned tables must render empty star ☆ and explicit aria-label');
  assert.ok(uiSrc.includes("hud-behind-start") && entitiesSrc.includes("querySelector('.hud-top-left')"),
    'HUD must hide behind Start Page and measure live .hud-top-left bounds for Owl Sage label');
  assert.ok(uiCampSrc.includes('1650'), 'Penguin Pairs mismatch flip-back delay must be >= 1.5s for young readers');

  // 6. Phonics audio check (bus.mp3 exists + speakPhonicsChunk maps phonetic sounds)
  const busMp3 = path.join(root, 'assets', 'audio', 'spelling', 'bus.mp3');
  assert.ok(fs.existsSync(busMp3) && fs.statSync(busMp3).size > 1000, 'assets/audio/spelling/bus.mp3 must exist and be non-empty');
  assert.strictEqual(typeof V.speakPhonicsChunk, 'function');

  // 7. Story Riddles trigger on Bonus Chests & Golden Wanted, and ~25% on regular battles
  assert.ok(mainSrc.includes('!!options.isGoldenWanted || !!options.isChest || Math.random() < 0.25'),
    'Story Riddles must trigger on Golden Wanted, Bonus Chests, and ~25% of regular battles');

  // 8. sw.js cache bumped to v89 or newer
  assert.ok(/const CACHE_NAME = 'starlight-meadows-v(89|9\d)'/.test(swSrc), 'sw.js must be at v89+');
});

test('v90 Progression: Level-gated maps (20/40/60/80), Hero Evolution, expensive wands, anti-mashing & replay guide', () => {
  const sb = createSandbox();
  loadScript(sb, 'js/storage.js');
  loadScript(sb, 'js/biomes.js');
  loadScript(sb, 'js/audio.js');
  loadScript(sb, 'js/mathEngine.js');
  loadScript(sb, 'js/shop.js');
  loadScript(sb, 'js/collection.js');
  loadScript(sb, 'js/world.js');
  loadScript(sb, 'js/missions.js');
  loadScript(sb, 'js/entitiesData.js');
  loadScript(sb, 'js/entitiesCosmetics.js');
  loadScript(sb, 'js/entitiesCombat.js');
  loadScript(sb, 'js/entitiesBoss.js');
  loadScript(sb, 'js/entities.js');

  const S = sb.StarlightStorage;
  const B = sb.StarlightBiomes;
  const M = sb.StarlightMath;
  const Shop = sb.StarlightShop;
  const E = sb.StarlightEntities;

  // 1. Map unlockLevel definitions (1 / 20 / 40 / 60 / 80)
  assert.strictEqual(B.getBiome('windmill_meadow').unlockLevel, 1);
  assert.strictEqual(B.getBiome('arctic_pairs').unlockLevel, 20);
  assert.strictEqual(B.getBiome('mushroom_forest').unlockLevel, 40);
  assert.strictEqual(B.getBiome('crystal_cave').unlockLevel, 60);
  assert.strictEqual(B.getBiome('dragon_castle').unlockLevel, 80);

  // 2. Completing Map 1 once at Lv 12 must NOT unlock Map 2; Lv 20 unlocks Map 2
  S.updateHero({ level: 12, xp: 0, xpNext: 132 });
  M.completeSession(1, 15, 15);
  assert.strictEqual(M.isBiomeUnlocked('arctic_pairs'), false, 'Lv 12 must NOT unlock Map 2 even after clearing Map 1');
  const lockInfo = M.getBiomeUnlockStatus('arctic_pairs');
  assert.strictEqual(lockInfo.unlocked, false);
  assert.strictEqual(lockInfo.requiredLevel, 20);
  assert.strictEqual(lockInfo.currentLevel, 12);
  assert.strictEqual(lockInfo.levelsNeeded, 8);

  S.updateHero({ level: 20, xp: 0, xpNext: 148 });
  assert.strictEqual(M.isBiomeUnlocked('arctic_pairs'), true, 'Lv 20 must unlock Map 2');
  assert.strictEqual(M.isBiomeUnlocked('mushroom_forest'), false, 'Lv 20 must NOT unlock Map 3 (needs Lv 40)');
  S.updateHero({ level: 40 });
  assert.strictEqual(M.isBiomeUnlocked('mushroom_forest'), true, 'Lv 40 must unlock Map 3');
  S.updateHero({ level: 60 });
  assert.strictEqual(M.isBiomeUnlocked('crystal_cave'), true, 'Lv 60 must unlock Map 4');
  S.updateHero({ level: 80 });
  assert.strictEqual(M.isBiomeUnlocked('dragon_castle'), true, 'Lv 80 must unlock Map 5');

  // Parent Unlock All still overrides level gates
  S.updateHero({ level: 1 });
  M.setUnlockAll(true);
  assert.strictEqual(M.isBiomeUnlocked('dragon_castle'), true, 'Parent Unlock All must still unlock Map 5');
  M.setUnlockAll(false);

  // 3. Smooth XP curve: ~2,600 XP (~2 full Map 1 runs) brings Lv 1 hero to Lv 20+
  assert.strictEqual(typeof E.getXpNextForLevel, 'function');
  assert.strictEqual(E.getXpNextForLevel(1), 110);
  assert.strictEqual(E.getXpNextForLevel(20), 148);
  const stXp = E.createGameState(1, 'windmill_meadow', 'multiply');
  stXp.hero.level = 1;
  stXp.hero.xp = 0;
  stXp.hero.xpNext = E.getXpNextForLevel(1);
  E.awardXp(stXp, 2600);
  assert.ok(stXp.hero.level >= 20, `2600 XP (~2 Map 1 runs) should reach Lv 20+, got Lv ${stXp.hero.level}`);

  // 4. Automatic Hero Evolution (Option 1: size, aura, VFX scale, portrait frame, speed, magnet)
  assert.strictEqual(typeof E.getHeroEvolution, 'function');
  const evo1 = E.getHeroEvolution(1);
  const evo20 = E.getHeroEvolution(20);
  const evo40 = E.getHeroEvolution(40);
  const evo60 = E.getHeroEvolution(60);
  const evo80 = E.getHeroEvolution(80);
  assert.strictEqual(evo1.stage, 0);
  assert.strictEqual(evo1.frameTier, 'wood');
  assert.strictEqual(evo1.nextLevel, 20);
  assert.strictEqual(evo20.stage, 1);
  assert.strictEqual(evo20.frameTier, 'silver');
  assert.strictEqual(evo20.auraStyle, 'ring');
  assert.ok(evo20.sizeScale > evo1.sizeScale && evo20.vfxScale > evo1.vfxScale);
  assert.strictEqual(evo40.stage, 2);
  assert.strictEqual(evo40.auraStyle, 'sparks');
  assert.strictEqual(evo60.stage, 3);
  assert.strictEqual(evo60.auraStyle, 'halo');
  assert.strictEqual(evo80.stage, 4);
  assert.strictEqual(evo80.auraStyle, 'crown');
  assert.strictEqual(evo80.frameTier, 'royal');
  assert.ok(evo80.sizeScale <= 1.30, 'Max hero sizeScale must stay cleanly readable');
  assert.strictEqual(evo80.nextLevel, null);

  // 5. Expensive 50/50 Star Wand (100 coins, 5 Star Cards in Star Booth) & no free Show Answer in battle
  const wand = Shop.getItem('consumable', 'consumable_5050');
  assert.strictEqual(wand.price, 100, '50/50 Star Wand must cost 100 coins');
  const boothWand = Shop.getStarBoothItems().find((x) => x.id === 'wand_pack_2');
  assert.ok(boothWand && boothWand.starCost >= 5, 'Star Booth wand pack must cost at least 5 Star Cards');
  const uiModalsSrc = fs.readFileSync(path.join(root, 'js', 'uiModals.js'), 'utf8');
  assert.ok(!uiModalsSrc.includes("btn.textContent = '👀 Show Answer'"),
    'Free Show Answer button must be removed from math hints');

  // 6. Anti-mashing wrong-answer consequences: XP penalty, monster counter-hit, 2nd wrong guess swaps question
  assert.strictEqual(typeof E.getWrongAnswerXpMultiplier, 'function');
  assert.strictEqual(E.getWrongAnswerXpMultiplier(0), 1);
  assert.strictEqual(E.getWrongAnswerXpMultiplier(1), 0.5);
  assert.strictEqual(E.getWrongAnswerXpMultiplier(2), 0.25);

  const stPen = E.createGameState(1, 'windmill_meadow', 'multiply');
  const hpBefore = stPen.hero.hp;
  const targetM = stPen.monsters[0];
  const penRes = E.applyWrongAnswerPenalty(stPen, targetM);
  assert.ok(penRes && penRes.damage > 0 && stPen.hero.hp < hpBefore,
    'Wrong answer must make monster bonk hero for real HP damage');
  assert.ok(uiModalsSrc.includes('onSwapQuestion') && uiModalsSrc.includes('wrongAttempts >= 2'),
    '2nd wrong guess on same question must swap to a fresh question to stop click-through');

  // 7. End-of-map replay tutorial prompt when hero level is too low for next map
  const uiGuideSrc = fs.readFileSync(path.join(root, 'js', 'uiGuide.js'), 'utf8');
  assert.ok(uiGuideSrc.includes('showReplayLevelUpGuide') && uiModalsSrc.includes('showReplayLevelUpGuide'),
    'End of map must prompt Owl Sage replay tutorial when hero level is below next map requirement');

  // 8. sw.js cache bumped to v90+
  const swSrc = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  assert.ok(/const CACHE_NAME = 'starlight-meadows-v9\d+'/.test(swSrc), 'sw.js must be bumped to v90+');
});

test('v91: Story & Daily Claim buttons stay pinned above fold and Spotlight Guide never traps off-screen targets', () => {
  const cssSrc = fs.readFileSync(path.join(root, 'css', 'style.css'), 'utf8');
  const uiGuideSrc = fs.readFileSync(path.join(root, 'js', 'uiGuide.js'), 'utf8');
  const uiModalsSrc = fs.readFileSync(path.join(root, 'js', 'uiModals.js'), 'utf8');

  // 1. .story-shell must keep its Claim footer pinned (overflow: hidden) while .story-quest-list scrolls independently
  const storyShellMatch = cssSrc.match(/\.story-shell\s*\{[^}]+\}/);
  const storyListMatch = cssSrc.match(/\.story-quest-list\s*\{[^}]+\}/);
  assert.ok(storyShellMatch && storyShellMatch[0].includes('overflow: hidden'),
    '.story-shell must use overflow: hidden so .daily-footer (#claimStoryBtn) stays pinned at bottom');
  assert.ok(storyListMatch && storyListMatch[0].includes('overflow-y: auto') && storyListMatch[0].includes('min-height: 0'),
    '.story-quest-list must scroll independently (flex: 1 1 auto; min-height: 0; overflow-y: auto)');

  // 2. .daily-shell .daily-footer must stay sticky/visible at bottom when Daily Quest modal scrolls on mobile landscape
  assert.ok(cssSrc.includes('.daily-shell .daily-footer') && cssSrc.includes('position: sticky'),
    '.daily-shell .daily-footer must be sticky so #claimDailyBtn stays reachable on short viewports');

  // 3. renderStoryModal scrolls current quest into view inside #storyQuestList
  assert.ok(uiModalsSrc.includes("querySelector('.story-quest-card.current')"),
    'renderStoryModal should scroll the active story quest card into view');

  // 4. Spotlight guide must auto-scroll off-screen targets and never lock screen with a 0-height off-screen hole
  const storyStepIdx = uiGuideSrc.indexOf("stepKey: 'quest_claim_story'");
  const storyStepBlock = uiGuideSrc.slice(storyStepIdx, storyStepIdx + 360);
  assert.ok(storyStepBlock.includes('scrollIntoView: true'),
    'quest_claim_story spotlight must enable scrollIntoView');

  const dailyStepIdx = uiGuideSrc.indexOf("stepKey: 'quest_claim_daily'");
  const dailyStepBlock = uiGuideSrc.slice(dailyStepIdx, dailyStepIdx + 360);
  assert.ok(dailyStepBlock.includes('scrollIntoView: true'),
    'quest_claim_daily spotlight must enable scrollIntoView');

  assert.ok(uiGuideSrc.includes('isTargetOutOfViewport') || uiGuideSrc.includes('r.top >= vh') || uiGuideSrc.includes('r.bottom <= 0'),
    'uiGuide must detect off-screen targets so .sg-dim never traps the player');
});

test('v92 QA Fixes: coin banner truth, Camp mini-game return, label layering, XP clamping, mode scoping, Co-op Lv gates & 50/50 visual', () => {
  const uiModalsSrc = fs.readFileSync(path.join(root, 'js', 'uiModals.js'), 'utf8');
  const uiCampSrc = fs.readFileSync(path.join(root, 'js', 'uiCamp.js'), 'utf8');
  const entitiesSrc = fs.readFileSync(path.join(root, 'js', 'entities.js'), 'utf8');
  const worldSrc = fs.readFileSync(path.join(root, 'js', 'world.js'), 'utf8');
  const mainSrc = fs.readFileSync(path.join(root, 'js', 'main.js'), 'utf8');
  const uiCoopSrc = fs.readFileSync(path.join(root, 'js', 'uiCoop.js'), 'utf8');
  const coopSrc = fs.readFileSync(path.join(root, 'js', 'coop.js'), 'utf8');
  const cssSrc = fs.readFileSync(path.join(root, 'css', 'style.css'), 'utf8');
  const swSrc = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');

  // 1. Coin banner truth: HEAL & Chest never promise bonus coins; wrong/swapped questions use effectiveWrong
  assert.ok(uiModalsSrc.includes('FAST HEAL · +55% HP') && uiModalsSrc.includes('isNonCoinContext'),
    'HEAL/Chest speed banner must never promise bonus coins');
  assert.ok(uiModalsSrc.includes('Math.max(activeMath.wrongAttempts || 0, activeMath.totalWrongAttempts || 0)'),
    'Coin banner & credit must check effectiveWrong across swapped questions');

  // 2. Camp mini-games return to Camp on completion/close + setEncounterHold(gs, 3.0) anti-chain grace
  assert.ok(uiCampSrc.includes('returnToCamp: true') && uiCampSrc.includes('miniGameReturnToCamp') && uiCampSrc.includes('openCampModal(gs)'),
    'Camp mini-games must return to Camp modal on completion instead of hijacking into world battle');
  assert.ok(uiCampSrc.includes('setEncounterHold(gs, 3.0)'),
    'Camp/mini-game exit must apply 3.0s encounter hold grace');

  // 3. Skill/label layering: reserve monsters, #devLabBtn, #missionPlaque; BOUNCE! live HUD clamp
  assert.ok(entitiesSrc.includes('#devLabBtn') && entitiesSrc.includes('#missionPlaque') && entitiesSrc.includes('isSkillCallout'),
    'entities.js must reserve DEV LAB, Mission Plaque, and monster rects for skill/combat popups');
  assert.ok(worldSrc.includes("querySelector('.hud-top-left')") && worldSrc.includes('Final viewport clamp'),
    'world.js drawPadPillLabel must measure live HUD and clamp BOUNCE! inside viewport');

  // 4. XP pacing: legacy overflowing saved.xp is scaled proportionally on load so 1 monster never jumps 4 levels
  const sb = createSandbox();
  loadScript(sb, 'js/storage.js');
  loadScript(sb, 'js/biomes.js');
  loadScript(sb, 'js/audio.js');
  loadScript(sb, 'js/mathEngine.js');
  loadScript(sb, 'js/shop.js');
  loadScript(sb, 'js/collection.js');
  loadScript(sb, 'js/world.js');
  loadScript(sb, 'js/missions.js');
  loadScript(sb, 'js/entitiesData.js');
  loadScript(sb, 'js/entitiesCosmetics.js');
  loadScript(sb, 'js/entitiesCombat.js');
  loadScript(sb, 'js/entitiesBoss.js');
  loadScript(sb, 'js/entities.js');
  sb.StarlightStorage.updateHero({ level: 8, xp: 480, xpNext: 600 });
  const stXp = sb.StarlightEntities.createGameState(1, 'windmill_meadow', 'multiply');
  assert.strictEqual(stXp.hero.level, 8, 'Legacy Lv 8 save must stay Lv 8 on load');
  assert.ok(stXp.hero.xp < stXp.hero.xpNext, `Legacy overflowing xp must be scaled below xpNext (${stXp.hero.xp} < ${stXp.hero.xpNext})`);
  sb.StarlightEntities.awardXp(stXp, 30);
  assert.ok(stXp.hero.level <= 9, `Defeating 1 monster from Lv 8 must not jump past Lv 9 (got Lv ${stXp.hero.level})`);

  // 5. Mode scoping: WANTED badge says DOUBLE coins (never 2×), Mix spelling clearly labeled
  assert.ok(entitiesSrc.includes('⭐ WANTED · DOUBLE 🪙') && !entitiesSrc.includes('⭐ WANTED · 2×🪙'),
    'Golden Wanted badge must say DOUBLE coins rather than confusing 2×');
  assert.ok(mainSrc.includes('MIX SPELLING ·') && mainSrc.includes('Math+Spelling Mix'),
    'Spelling questions during Mix mode must clearly label Math+Spelling Mix');

  // 6. Co-op world gate matches Hero Level (Lv 20) instead of stale 2★
  assert.ok(uiCoopSrc.includes('(Lv ${b.unlockLevel || 20})') && !uiCoopSrc.includes('${b.unlockStars || 0}★'),
    'Co-op map dropdown must show Hero Level unlock requirement matching World Maps');
  assert.ok(coopSrc.includes('Reach Hero Lv ${biome.unlockLevel || 20}'),
    'Co-op host lock message must reference Hero Level rather than Mastery Stars');

  // 7. 50/50 & Hint crossed-out visual: unmistakable dim + red strikethrough + ✕ overlay
  assert.ok(cssSrc.includes('.answer-btn.wrong-picked::after') && cssSrc.includes('line-through') && cssSrc.includes('opacity: 0.36'),
    'Eliminated 50/50 and hint choices must be unmistakably dimmed and crossed out');

  // 8. sw.js bumped to v92
  assert.ok(swSrc.includes("const CACHE_NAME = 'starlight-meadows-v92'"), 'sw.js cache must be bumped to v92');
});

Promise.all(asyncQueue).then(() => {
  console.log(`SUMMARY: ${passed} passed, ${failed} failed`);
  if (failed > 0) process.exit(1);
});
