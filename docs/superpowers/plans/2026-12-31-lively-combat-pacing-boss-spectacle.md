# Lively Combat Pacing & Boss Fight Spectacle (`v82`) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make regular station combat feel meatier and more rewarding (4–5 monsters in Spots 2–9, 3–5 hit combos, chunky Biome Skills) while upgrading all 5 Final Boss fights with a readable 3-second `3… 2… 1!` dodge countdown, custom animated signature attacks, and dramatic phase-up energy.

**Architecture:** All changes stay within the existing vanilla JS module architecture (`window.Starlight*`) with zero build steps and zero new `.webp` assets. Wave templates and spawn spacing live in `js/biomes.js`, `js/missions.js`, `js/entities.js`, and `js/entitiesBoss.js`; combo hit counts, Spelling callout scaling, and Biome Skill chunking live in `js/spellingEngine.js` and `js/entitiesCombat.js`; and the 3-second Boss countdown, tick chimes, Boss charge-up aura, 5 bespoke detonation animations (`state.bossSkillVfx`), and phase-up roars live in `js/audio.js`, `js/entitiesBoss.js`, `js/entitiesCombat.js`, and `js/entities.js`.

**Architecture Diagram:**

```mermaid
graph TD
    subgraph "Wave Pacing & Spawning"
        B["js/biomes.js & js/missions.js<br/>(Spot 1: 2 mobs, Spots 2-9: 4-5 mobs)"] --> E1["js/entities.js<br/>spawnStageSquad (0.054 spacing)"]
        B --> EB1["js/entitiesBoss.js<br/>scaleWaveForCoop (cap 6)"]
    end

    subgraph "3-5 Hit Combos & Chunky Skills"
        SE["js/spellingEngine.js<br/>buildSpellingHitCallouts (up to 5)"] --> EC["js/entitiesCombat.js<br/>chargeMonsterEncounter (3/4/5 hits)<br/>applyChargedHit (skillHits 2/3, full Round 3)"]
    end

    subgraph "Boss 3-2-1 Countdown & 5 Custom VFX"
        A["js/audio.js<br/>countdownTick(3/2/1)"] --> EB2["js/entitiesBoss.js<br/>3.0s hazard delay, 3-2-1 badge,<br/>charge aura & state.bossSkillVfx"]
        EC -->|"advanceBossRound<br/>Phase-Up Roar"| EB2
        EB2 --> E2["js/entities.js<br/>drawAll (Boss aura, hazards, skill VFX)"]
    end
```

**Tech Stack:** Vanilla HTML5 Canvas, CSS3, ES2020 JavaScript (`window.Starlight*`), Web Audio API, Node.js test runners (`tests/verify_v2_logic.js`, `tests/visual_smoke.js`).

**Spec:** [2026-12-31-lively-combat-pacing-boss-spectacle-design.md](file:///h:/My%20Drive/ragnamath/docs/superpowers/specs/2026-12-31-lively-combat-pacing-boss-spectacle-design.md)

## Global Constraints
- Vanilla stack only (`window.Starlight*`), zero build step, zero new `.webp` assets, `CORE_PRECACHE` `< 3 MB`.
- Preserve `v81` 1-Question Clearing Star Power (no extra math/spelling popups per clearing) and all 14 locked gameplay/UX decisions in `AGENTS.md`.
- Storybook visual clarity: crisp `#4c2b1a` outlines, zero additive `'lighter'` washout over bright sprites/backgrounds, hero never obscured during Boss dodge countdowns.
- All 5 worlds (`windmill_meadow`, `arctic_pairs`, `mushroom_hollow`, `crystal_caverns`, `dragon_castle`) stay consistent; Boss round cap stays `3` across all 5 worlds.
- Save compatibility preserved (`schemaVersion: 15`, no migration needed); bump `sw.js` to `starlight-meadows-v82`.

## Review Focus
1. **Short-word Spelling on 5-hit Boss/Heavy monsters:** A 3-letter word like `CAT` on a 5-hit monster must still produce 5 non-empty callouts (`callouts.length === totalTaps`) so hits 4 and 5 never show `undefined` or blank popups. *(Pinned in Task 2)*
2. **Co-op 4-player wave crowding:** With base waves now at 4–5 monsters, 4-player Co-op `scaleWaveForCoop` must cap total non-Boss monsters at `6` instead of spawning 8–9 crowded critters. *(Pinned in Task 1)*
3. **Prism Beam (`skipFightBack: true`) partial hit:** Casting `BEAM` (`skillHits: 2`, `skipFightBack: true`) on a fresh 5-hit Boss or Heavy monster must advance 2 hits, apply `3.0s` stun, and leave the monster charged — NOT short-circuit Fast-path 4 into an instant round clear. *(Pinned in Task 2)*
4. **Hero Class Skill (`Q`) live demo preservation:** Casting a `Q` Class Skill (no `skillHits`) must remain a full-round strike so all 5 `v77` per-hero Class Skill demos still trigger their counter-block showcase cleanly. *(Pinned in Task 2)*
5. **Multi-hazard wave countdown audio dedup:** Bosses that spawn 3–4 simultaneous hazards (Polar Bear, Mushroom King, Crystal Wyrm, Dragon Lord) must play `Audio.countdownTick(sec)` **once** per wave per second (`3`, `2`, `1`), not 3–4 overlapping chimes on the same frame. *(Pinned in Task 3)*

---

### Task 1: Station Wave Packs, Clearing Spawn Spacing & Co-op Wave Cap

**Files:**
- Modify: [js/biomes.js](file:///h:/My%20Drive/ragnamath/js/biomes.js#L602-L1198)
- Modify: [js/missions.js](file:///h:/My%20Drive/ragnamath/js/missions.js#L14-L25)
- Modify: [js/entities.js](file:///h:/My%20Drive/ragnamath/js/entities.js#L895-L910)
- Modify: [js/entitiesBoss.js](file:///h:/My%20Drive/ragnamath/js/entitiesBoss.js#L429-L441)
- Test: [tests/verify_v2_logic.js](file:///h:/My%20Drive/ragnamath/tests/verify_v2_logic.js)

**Interfaces:**
- Produces:
  - Updated 10-stage `waves` arrays across all 5 biomes and `DEFAULT_WAVES`: Spot 1 (`stageIndex 0`) = `2` mobs, Spots 2–6 (`stageIndex 1..5`) = `4` mobs (Spot 5 = 1 Mini-Boss + 3 helpers), Spots 7–9 (`stageIndex 6..8`) = `5` mobs, Spot 10 (`stageIndex 9`) = `1` Boss.
  - `scaleWaveForCoop(waveTemplate, biomeId, partySize)` returning non-Boss scaled waves capped at total count `<= 6`.
  - `spawnStageSquad` using outer ring radius `0.054` (fallback `0.042` then `zone.x/y`) when `totalCount >= 4`.

- [ ] **Step 1: Write failing regression tests in `tests/verify_v2_logic.js`**
  Add a `v82` wave-pack test block asserting:
  - Across all 5 biomes, stage 0 total count === `2`, stages 1–5 total count === `4` (stage 4 has 1 `isMiniBoss` + 3 helpers), stages 6–8 total count === `5`, stage 9 total count === `1` (`isBoss: true`).
  - `scaleWaveForCoop` on a 5-mob wave with `partySize = 4` returns total count `<= 6` (and `>= 5`), and never adds mobs to Boss waves.
  - `spawnStageSquad` with a 5-mob wave spawns 5 distinct monsters all on walkable tiles.

- [ ] **Step 2: Run `node tests/verify_v2_logic.js` to verify new assertions fail**
  Run: `node tests/verify_v2_logic.js`
  Expected: FAIL on stage 1–8 wave counts (currently 2–3) and Co-op cap.

- [ ] **Step 3: Update all 5 biome `waves` in `js/biomes.js` and `DEFAULT_WAVES` in `js/missions.js`**
  Apply the exact composition pattern from Spec §4.1 to every biome (`windmill_meadow`, `arctic_pairs`, `mushroom_hollow`, `crystal_caverns`, `dragon_castle`) and `DEFAULT_WAVES`:
  - Stage 0: `2 × T1A`
  - Stage 1: `2 × T1B + 2 × T1A`
  - Stage 2: `2 × T2 + 2 × T1A`
  - Stage 3: `2 × T1B + 2 × T2`
  - Stage 4: `1 × T2 (isMiniBoss: true) + 2 × T1A + 1 × T1B`
  - Stage 5: `3 × T2 + 1 × T1A`
  - Stage 6: `2 × T1A + 2 × T1B + 1 × T3`
  - Stage 7: `2 × T2 + 2 × T1A + 1 × T3`
  - Stage 8: `1 × T1B + 2 × T2 + 2 × T3`
  - Stage 9: `1 × Boss (isBoss: true)`

- [ ] **Step 4: Widen spawn ring in `js/entities.js` (`spawnStageSquad`) & cap Co-op waves in `js/entitiesBoss.js` (`scaleWaveForCoop`)**
  - In `spawnStageSquad`: when `!group.isBoss && totalCount >= 4`, try `r = 0.054` first; if `!World.isWalkable(sx, sy)`, try `r = 0.042`; if still unwalkable, fall back to `zone.x, zone.y`.
  - In `scaleWaveForCoop`: compute `baseTotal` and clamp `extra = Math.min(extra, Math.max(0, 6 - baseTotal))` so total non-Boss monsters never exceed `6`.

- [ ] **Step 5: Run verification & commit**
  Run: `node --check js/biomes.js && node --check js/missions.js && node --check js/entities.js && node --check js/entitiesBoss.js && node tests/verify_v2_logic.js`
  Expected: All syntax checks clean and all tests pass.
  Commit: `git commit -m "feat(v82): expand station waves to 4-5 monsters with wider spacing and Co-op cap"`

---

### Task 2: Escalating 3–5 Hit Combos, Spelling Callouts, Chunky Biome Skills & Boss Round 3 Finale

**Files:**
- Modify: [js/spellingEngine.js](file:///h:/My%20Drive/ragnamath/js/spellingEngine.js#L599-L622)
- Modify: [js/entitiesCombat.js](file:///h:/My%20Drive/ragnamath/js/entitiesCombat.js#L624-L660)
- Modify: [js/entitiesCombat.js](file:///h:/My%20Drive/ragnamath/js/entitiesCombat.js#L1834-L2066)
- Modify: [js/entitiesCombat.js](file:///h:/My%20Drive/ragnamath/js/entitiesCombat.js#L2155-L2170)
- Modify: [js/entitiesCombat.js](file:///h:/My%20Drive/ragnamath/js/entitiesCombat.js#L2685-L2882)
- Test: [tests/verify_v2_logic.js](file:///h:/My%20Drive/ragnamath/tests/verify_v2_logic.js)

**Interfaces:**
- Produces:
  - `StarlightSpelling.buildSpellingHitCallouts(word, syllables, maxTaps)` supporting up to `5` taps and always returning `callouts.length === cap` (never shorter on short words like `CAT`).
  - `chargeMonsterEncounter` setting `hitsTotal`: `2` (summoned minion), `1` (zero-answer), `3` (Tier 1), `4` (Tier 2), `5` (Tier 3 / Mini-Boss / Golden Wanted / Boss).
  - `applyChargedHit(state, m, opts)` supporting optional `opts.skillHits` (`2` for `FROST`/`SPIN`/`BEAM`, `3` for `METEOR` non-Boss, `2` for `METEOR` Boss), keeping `Q` Class Skills (no `skillHits`) full-round, keeping partial `BEAM` hits charged + stunned, and playing all 5 hits on Boss Round 3.

- [ ] **Step 1: Write failing regression tests in `tests/verify_v2_logic.js`**
  Add `v82` combo & skill tests asserting:
  - `buildSpellingHitCallouts('CAT', ['CAT'], 5)` returns length `5`, every entry is a non-empty string, and last entry ends with `CAT! ✨`.
  - `chargeMonsterEncounter` sets `hitsTotal === 3` (Tier 1), `4` (Tier 2), `5` (Tier 3 / Mini-Boss / Boss), `2` (summoned minion).
  - `performActionSkill(state, 'frost_dash')` on a fresh 5-hit Tier 3 monster advances `hitsDone` to `2` and leaves `m.charged === true` and `m.alive === true`.
  - `performActionSkill(state, 'prism_beam')` on a fresh 5-hit Boss Round 1 advances `hitsDone` to `2`, sets `m.stunTimer >= 3.0`, and leaves `m.charged === true` (does not skip straight to Round 2).
  - `performActionSkill(state, 'dragon_meteor')` on a fresh 5-hit Tier 3 monster advances `hitsDone` to `3` (no `oneShotHeavy` instant kill) and leaves `m.charged === true`; on a 3-hit Tier 1 monster it finishes cleanly (`isFinisher: true`).
  - `performClassSkill` (`Q`, e.g., `titan_smash` / `silk_trap`) still finishes a charged regular round in 1 cast (preserving `v77` Class Skill demo behavior).
  - Final Boss Round 3 (`bossPhase === bossMaxPhases`) does NOT die on Hit 1 — it takes 5 hits (or finishes on hit 5 / Gold Block counter-finisher).

- [ ] **Step 2: Run `node tests/verify_v2_logic.js` to verify new assertions fail**
  Run: `node tests/verify_v2_logic.js`
  Expected: FAIL on hit counts, short-word 5-hit spelling callouts, skill chunking, and Boss Round 3.

- [ ] **Step 3: Upgrade `buildSpellingHitCallouts` in `js/spellingEngine.js`**
  - Raise `cap = Math.max(2, Math.min(5, Math.round(Number(maxTaps) || 3)))`.
  - Always build `cap` callouts (`preSlots = cap - 1`): when `units.length >= preSlots`, distribute `units` across `preSlots` as before; when `units.length < preSlots` (e.g., 3-letter `CAT` across 4 pre-slots), reveal letters/syllables first and fill remaining pre-slots with energetic building reveals (`${cleanWord}!`, `${cleanWord}!!`) before the final `${cleanWord}! ✨`.

- [ ] **Step 4: Update `chargeMonsterEncounter`, `applyChargedHit`, `performManualHit`, and `performActionSkill` in `js/entitiesCombat.js`**
  - In `chargeMonsterEncounter`:
    - `totalTaps`: `fromSummonedMinion ? 2 : isZeroAnswer ? 1 : (monster.isBoss || mobTier >= 3 || monster.isMiniBoss || monster.isGoldenWanted) ? 5 : mobTier === 2 ? 4 : 3`.
    - Ensure `milestones` length always equals `totalTaps` (and in Spelling fallback also builds `totalTaps` entries).
  - In `applyChargedHit`:
    - Remove Fast-path 2 (`oneShotHeavy`) and Fast-path 3 (`m.isBoss && (m.bossPhase || 1) >= bossMaxP`).
    - Compute `isSkillStrike = !!opts.label`, `totalHits = Math.max(1, Number(m.hitsTotal) || 1)`, `skillChunk = Number(opts.skillHits) > 0 ? Math.round(Number(opts.skillHits)) : 0`, `nextHitNum = skillChunk > 0 ? Math.min(totalHits, (m.hitsDone || 0) + skillChunk) : isSkillStrike ? totalHits : Math.min(totalHits, (m.hitsDone || 0) + 1)`, `isFinalTap = nextHitNum >= totalHits`.
    - Move Fast-path 4 (`if (opts.skipFightBack)`) so it applies `m.stunTimer = Math.max(m.stunTimer || 0, 3.0)` on every hit, and ONLY completes/advances the round when `isFinalTap` is true (if `!isFinalTap`, fall into the partial-hit branch keeping `m.charged = true` and skipping counter-block!).
    - Handle partial Biome Skill hits (`skillChunk > 0 && !isFinalTap`): set `m.hitsDone = nextHitNum`, schedule impact + skill popup (`${opts.label} ${stepCallout}`), drop HP proportionally, keep `m.charged = true`, and return `{ hit: true, isFinisher: false, counterStarted: false, ... }` without ending the round or triggering Boss round-advance.
    - For manual non-final hits (`!isSkillStrike && !isFinalTap`): cycle visual beat `const visualBeat = ((nextHitNum - 1) % 3) + 1` so hits 4–5 stay lively (`isHit2 = visualBeat >= 2`), and check surprise Counter-Block (`!m.counterCheckedThisRound`) on the penultimate hit (`nextHitNum === totalHits - 1`) — so Spot 1's 3-hit tutorial triggers Gold Block on Hit 2 (right before Hit 3 Finisher) and 4–5 hit fights build up to a dramatic climax before the Finisher! (Also check Boss Round 3: when `m.isBoss && (m.bossPhase || 1) >= bossMaxP`, if Boss rolls a counter on hit 4, always use `'strike'` Gold Block timing bar rather than `advanceBossRound` since it's already the final round!).
    - In `performManualHit`: cycle `nextStep = ((m.hitsDone || 0) % 3) + 1`.
  - In `performActionSkill`:
    - `frost_dash`: pass `skillHits: 2`.
    - `star_whirlwind`: pass `skillHits: 2`.
    - `prism_beam`: pass `skillHits: 2` (keep `skipFightBack: true`).
    - `dragon_meteor`: remove `oneShotHeavy: !m.isBoss`, pass `skillHits: m.isBoss ? 2 : 3`.

- [ ] **Step 5: Update any existing tests in `tests/verify_v2_logic.js` whose old tap counts changed, verify & commit**
  Run: `node --check js/spellingEngine.js && node --check js/entitiesCombat.js && node tests/verify_v2_logic.js`
  Expected: All syntax checks clean and 100% of logic tests pass.
  Commit: `git commit -m "feat(v82): add 3-5 hit combos, 5-hit spelling callouts, chunky Biome Skills, and full Boss Round 3"`

---

### Task 3: 3-Second Boss `3… 2… 1!` Countdown, Audio Tick Chimes & Boss Charge-Up Aura

**Files:**
- Modify: [js/audio.js](file:///h:/My%20Drive/ragnamath/js/audio.js#L833-L853)
- Modify: [js/entitiesBoss.js](file:///h:/My%20Drive/ragnamath/js/entitiesBoss.js#L165-L276)
- Modify: [js/entitiesBoss.js](file:///h:/My%20Drive/ragnamath/js/entitiesBoss.js#L306-L343)
- Modify: [js/entitiesBoss.js](file:///h:/My%20Drive/ragnamath/js/entitiesBoss.js#L407-L423)
- Modify: [js/entitiesBoss.js](file:///h:/My%20Drive/ragnamath/js/entitiesBoss.js#L821-L923)
- Test: [tests/verify_v2_logic.js](file:///h:/My%20Drive/ragnamath/tests/verify_v2_logic.js)

**Interfaces:**
- Produces:
  - `StarlightAudio.countdownTick(sec)` (`sec` in `3, 2, 1`) playing a gentle ascending bell chime.
  - Boss hazard telegraph `delay = 3.0` (`maxDelay = 3.0`), `counterTurnTimer = 4.2`, `engageCooldown >= 4.2`, `setBossPose(boss, 'skill', 3.35)` (and synced in `applyCoopBossSync`).
  - Per-wave countdown tick tracking (`state.hazardWaveTicks` or wave-level `lastTickSec`) firing `Audio.countdownTick(sec)` once per wave at `3`, `2`, `1`.
  - Upgraded `drawBossHazards(ctx, state, scale)` drawing the radial perimeter countdown sweep, bouncy storybook `3 / 2 / 1` countdown badge, Boss charge-up swirling aura, and overhead Boss countdown pill (`⏳ 3… STEP CLEAR!` / `⏳ 2… RUN!` / `⏳ 1… JUMP CLEAR!`).

- [ ] **Step 1: Write failing regression tests in `tests/verify_v2_logic.js`**
  Add `v82` Boss countdown tests asserting:
  - `startBossCounterTurn` creates hazards with `delay === 3.0`, `maxDelay === 3.0`, `boss.counterTurnTimer >= 4.0`, and `boss.poseState === 'skill'`.
  - `applyCoopBossSync` with hazards creates hazards with `delay === 3.0`, `maxDelay === 3.0`.
  - Advancing `updateBossSystems` across `3.0s` on a multi-hazard Boss wave (e.g. Polar Bear with 3 icicles) calls `Audio.countdownTick` once for `3`, once for `2`, and once for `1` (total 3 calls, NOT 9).

- [ ] **Step 2: Run `node tests/verify_v2_logic.js` to verify new assertions fail**
  Run: `node tests/verify_v2_logic.js`
  Expected: FAIL (`delay` is `1.6`, `countdownTick` undefined).

- [ ] **Step 3: Add `countdownTick(sec)` to `js/audio.js`**
  Implement `countdownTick(sec)` right next to `bossWarning()` using `tone(...)`: ascending warm triangle+sine chimes (`3` -> `440Hz`, `2` -> `554Hz`, `1` -> `698Hz`, crisp `0.14s` envelope).

- [ ] **Step 4: Upgrade Boss telegraph timing, wave-deduped countdown ticks, Boss charge aura & `3… 2… 1!` visuals in `js/entitiesBoss.js`**
  - Set `delay = 3.0` in `launchBossSignatureAttack` and `applyCoopBossSync`; set `boss.counterTurnTimer = 4.2`, `boss.engageCooldown = Math.max(..., 4.2)`, `setBossPose(boss, 'skill', 3.35)`.
  - In `updateBossSystems`: track `secLeft = Math.max(1, Math.ceil(hz.delay))` per `waveId` so each wave fires `Audio.countdownTick(secLeft)` once when `secLeft` drops to `3`, `2`, `1` (initializing on launch at `3`).
  - In `drawBossHazards`:
    - Draw a clean radial countdown arc around each hazard perimeter (`0 → 2π * progress`).
    - Draw a bold, bouncy storybook countdown number (`3`, `2`, `1`) with `#4c2b1a` outline and golden/white fill + pop-scale ease on each new second, positioned cleanly beside the hazard icon.
    - When active undetonated hazards exist for an alive Boss, draw a swirling **Boss Charge-Up Aura** (orbiting energy arcs + rising sparks around the Boss) and a clear overhead countdown pill (`⏳ 3… STEP CLEAR!`, `⏳ 2… RUN!`, `⏳ 1… JUMP CLEAR!`).

- [ ] **Step 5: Run verification & commit**
  Run: `node --check js/audio.js && node --check js/entitiesBoss.js && node tests/verify_v2_logic.js`
  Expected: All syntax checks clean and all tests pass.
  Commit: `git commit -m "feat(v82): add 3-second Boss 3-2-1 dodge countdown, tick chimes, and charge aura"`

---

### Task 4: 5 Custom Boss Signature Attack Animations & Boss Phase-Up Drama

**Files:**
- Modify: [js/entities.js](file:///h:/My%20Drive/ragnamath/js/entities.js#L125-L135)
- Modify: [js/entities.js](file:///h:/My%20Drive/ragnamath/js/entities.js#L462-L472)
- Modify: [js/entities.js](file:///h:/My%20Drive/ragnamath/js/entities.js#L3095-L3100)
- Modify: [js/entitiesBoss.js](file:///h:/My%20Drive/ragnamath/js/entitiesBoss.js#L825-L923)
- Modify: [js/entitiesBoss.js](file:///h:/My%20Drive/ragnamath/js/entitiesBoss.js#L1140-L1171)
- Modify: [js/entitiesCombat.js](file:///h:/My%20Drive/ragnamath/js/entitiesCombat.js#L2072-L2137)
- Test: [tests/verify_v2_logic.js](file:///h:/My%20Drive/ragnamath/tests/verify_v2_logic.js)

**Interfaces:**
- Consumes: `state.hazards` detonation in `js/entitiesBoss.js` from Task 3.
- Produces:
  - `state.bossSkillVfx` array (initialized in `createState` in `js/entities.js`, populated on every hazard detonation in `updateBossSystems`, aged & pruned cleanly, rendered via `drawBossSkillVfx(ctx, state, scale)` exported from `js/entitiesBoss.js` and called in `js/entities.js` `drawAll`).
  - `drawBossAura(ctx, state, scale)` (called inside `drawBossHazards` or `drawAll` before entities) drawing a pulsing phase-escalating ground magic ring beneath any alive Final Boss.
  - Phase-Up Roar drama in `advanceBossRound` (`m.zHeight = 0.05`, `boss_phase_up` shockwave in `state.bossSkillVfx`, bold `"🔥 ROUND 2 — BOSS POWERS UP!"` / `"⚡ FINAL ROUND — GIVE IT EVERYTHING!"` callout).

- [ ] **Step 1: Write failing regression tests in `tests/verify_v2_logic.js`**
  Add `v82` Boss VFX tests asserting:
  - Fresh state initializes `Array.isArray(state.bossSkillVfx)` with length `0`.
  - When a Boss hazard detonates for each of the 5 styles (`quake`, `icicle`, `spore`, `crystal`, `meteor`), `state.bossSkillVfx` receives an entry matching that `style` with `life > 0` and `maxLife >= 0.75`, and decays to `0` (removed) after `1.2s` of `updateBossSystems`.
  - `advanceBossRound` pushes a `'phase_up'` spectacle entry into `state.bossSkillVfx` and sets `boss.zHeight > 0`.

- [ ] **Step 2: Run `node tests/verify_v2_logic.js` to verify new assertions fail**
  Run: `node tests/verify_v2_logic.js`
  Expected: FAIL (`state.bossSkillVfx` undefined).

- [ ] **Step 3: Wire `state.bossSkillVfx` in `js/entities.js` and add all 5 custom Boss animations + Boss aura in `js/entitiesBoss.js`**
  - In `js/entities.js`: add `bossSkillVfx: []` to `createState`, pull `drawBossSkillVfx` from `bossPart`, and call `drawBossSkillVfx(ctx, state, scale)` in `drawAll` right after entities/combat VFX (so rising boulders, plunging icicles, toadstools, crystal pillars, and meteors pop vividly over the arena with `#4c2b1a` storybook ink outlines, never using `'lighter'` washout).
  - In `js/entitiesBoss.js`:
    - On hazard detonation (`hz.delay <= 0`), push a themed `bossSkillVfx` object (`style: hz.style`, `x`, `y`, `radius`, `color`, `life: 0.85`, `maxLife: 0.85`, deterministic seed for boulders/shards/spores/crystals/fissures).
    - Age & prune `state.bossSkillVfx` inside `updateBossSystems(state, simDt, hooks)`.
    - Implement `drawBossSkillVfx(ctx, state, scale)` with bespoke storybook-outlined vector art for all 5 styles (`quake`, `icicle`, `spore`, `crystal`, `meteor`) plus `phase_up` (expanding golden/crimson shockwave + star sparks).
    - Draw the subtle pulsing **Boss Persistent Aura** beneath any alive Final Boss (gold Round 1, amber-orange Round 2, glowing crimson-violet Round 3) inside `drawBossHazards` (pre-entity ground layer).
  - In `js/entitiesCombat.js` (`advanceBossRound`):
    - Trigger Boss Phase-Up hop (`m.zHeight = Math.max(m.zHeight || 0, 0.052)`), push `{ style: 'phase_up', x: m.x, y: m.y, radius: 0.14, color: nextPhase >= bossMaxP ? '#ff6b9d' : '#ffae38', life: 0.85, maxLife: 0.85 }` into `state.bossSkillVfx`, and show bold phase-up comic banner (`🔥 ROUND 2 — BOSS POWERS UP!` / `⚡ FINAL ROUND — GIVE IT EVERYTHING!`).

- [ ] **Step 4: Run verification & commit**
  Run: `node --check js/entities.js && node --check js/entitiesBoss.js && node --check js/entitiesCombat.js && node tests/verify_v2_logic.js`
  Expected: All syntax checks clean and all tests pass.
  Commit: `git commit -m "feat(v82): add 5 custom Boss signature attack animations, Boss aura, and phase-up roars"`

---

### Task 5: Full Verification, Visual Proofs (`testing result/`), PWA Cache Bump (`v82`), `HANDOFF.md` & Live Game Brief Sync

**Files:**
- Modify: [sw.js](file:///h:/My%20Drive/ragnamath/sw.js#L1-L5)
- Modify: [HANDOFF.md](file:///h:/My%20Drive/ragnamath/HANDOFF.md#L1-L20)
- Artifacts/Proofs: `testing result/v82_desktop_boss_countdown.png`, `testing result/v82_mobile_boss_countdown.png`, `testing result/v82_boss_vfx_proof.png`

- [ ] **Step 1: Bump `CACHE_NAME` in `sw.js` to `'starlight-meadows-v82'`**
  Verify `node --check sw.js` passes.

- [ ] **Step 2: Run full automated logic & visual smoke suites**
  Run: `node tests/verify_v2_logic.js` and `node tests/visual_smoke.js`
  Expected: All logic tests pass and `visual_smoke.js` reports `0 issue(s)` across `1280×720`, `844×390`, and `390×844`.

- [ ] **Step 3: Run live Chrome E2E verification at `1280×720` and `844×390` & save visual proofs to `testing result/`**
  Exercise:
  - Spot 2 wave pack (4 spaced monsters) + 3–5 hit combo + Biome Skill chunking with zero console errors.
  - Boss fight `3… 2… 1!` dodge countdown + charge-up aura + custom detonation VFX (capture mid-countdown and mid-detonation screenshots into `testing result/` and visually inspect them!).

- [ ] **Step 4: Update `HANDOFF.md` (`v82`), sync the Live Game Brief Google Doc, and commit**
  - Update `HANDOFF.md` top summary header and add concise `v82` section.
  - Refresh the **Starlight Meadows — Live Game Brief** Google Doc (`1ghWlShZV4n7LCtucI7QtsLd6oWWI7Sb-e2TRJIopzRk`) via `gdocs`.
  - Commit all verified changes (`git add ... && git commit -m "chore(v82): bump PWA cache, update HANDOFF, and verify v82"`).
