# Close-Up Action Combat, Timed Counter & Boss Fight-Back (Phase 1) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Upgrade Starlight Meadows combat to a zoomed-in close-up duel with a snappy tiered 1-hit/2-hit rhythm, a visual Timing Bar Counter with 5 lazy-loaded Hero Block poses, Boss fight-back after every hit, meaningful Class/Biome skills, and an exciting Health Bar with a zero-punishment "Catch Your Breath!" combat-only retry.

**Architecture:** We extend the existing modular vanilla JS architecture (`window.Starlight*`) without adding new files or build steps: `js/world.js` gains a persistent duel close-up camera mode with Boss-skill ease-out; `js/entitiesCombat.js` and `js/entitiesBoss.js` host the 1-hit/2-hit round engine, `state.counterTiming` sweep state machine, Boss fight-back alternation, and upgraded Class/Biome skill effects; `js/entities.js` & `js/entitiesCosmetics.js` handle real HP drops, "Catch Your Breath!" combat-only resets, Hero `_block.webp` rendering, and monster tumble-back animation; and `js/ui.js` + `css/style.css` render the unobstructed Timing Bar HUD, `🛡️ BLOCK!` button state, and HP drop/low-HP `HEAL` feedback.

**Architecture Diagram:**

```mermaid
graph TD
    subgraph "Combat Flow (Phase 1)"
        Q[Math / Spelling Solved] --> C[chargeMonsterEncounter<br/>js/entitiesCombat.js]
        C --> Z[setCombatCamera<br/>js/world.js]
        C --> H[Player taps HIT! or Skill<br/>1 Big Strike]
        H --> FB{Regular or Boss?}
        FB -->|Regular / Boss Strike| TB[state.counterTiming<br/>Timing Bar Sweep]
        FB -->|Boss Skill| SK[Boss Skill Hazards<br/>Camera Ease-Out + Dodge]
        TB -->|Nice Timing / Guard| BLK[Hero _block.webp + Monster Tumble<br/>+2 Coins + -2s Skill CD]
        TB -->|Missed Timing| DMG[hitHero HP Drop<br/>js/entities.js]
        SK -->|Hit by Hazard| DMG
        DMG -->|HP == 0| CYB[Catch Your Breath!<br/>Refill HP + Reset Current Fight Only]
    end
```

**Tech Stack:** Vanilla HTML, CSS, JavaScript (`window.Starlight*`), Node.js logic & Playwright/Chromium visual smoke test suite.

**Spec:** [2026-12-29-closeup-action-combat-design.md](file:///h:/My%20Drive/ragnamath/docs/superpowers/specs/2026-12-29-closeup-action-combat-design.md)

## Global Constraints

- Vanilla HTML/CSS/JS only (`window.Starlight*`), zero build step, `sw.js` `CORE_PRECACHE` strictly `< 3 MB`.
- All 5 new Hero Block sprites (`assets/hero_*_block.webp`, `512×512`, `< 80 KB` each) MUST be lazy-loaded via `StarlightAssets.EXTRA_MANIFEST` and NEVER added to `CORE_PRECACHE`.
- Zero punishment: never reset map stages, deduct coins, lose Monster Cards, or show "Game Over / Dead".
- Mix Mode (Math + British English Spelling) compatibility: single big Hero Strike displays solved answer or completed word cleanly (`12! 💥` or `CAT! ✨`).
- 4-Player Co-op compatibility: zero breaking changes to P2P packet schemas; Co-op "Catch Your Breath!" only refills local player HP without resetting shared Boss/monster; Co-op multi-seals stay 1 round per seal.
- Responsive clarity: `0 issue(s)` in `node tests/visual_smoke.js` across desktop (`1280×720`), mobile landscape (`844×390`), and portrait rotate gate (`390×844`).
- Reserved hotkeys preserved (`WASD`/Arrows, `Space`/`Enter`, `Q`, `1–6`, `B`, `C`, `P`, `M`, `J`, `H`, `V`, `F8`, `F9`).

## Review Focus

1. **Rapid double-tap during Timing Bar:** Tapping `HIT!` twice in quick succession during the strike-to-timing-bar transition must not immediately register as an early miss before the Timing Bar becomes interactive (enforce a brief `0.16s` input grace on bar start).
2. **Missing Timing Bar on Tier 1–2 or Tier 3 Round 2:** Must leave the monster at sliver HP (`sliverFinish = true`) for 1 quick follow-up `HIT!` tap instead of forcing an extra math/spelling question or soft-locking the duel.
3. **Catch Your Breath! mid-Boss skill or Timing Bar:** Reaching 0 HP while hazards or a Timing Bar are active must cleanly clear `state.counterTiming`, `state.hazards`, close-up camera, and Boss round state without leaving stale UI bars or ghost damage.
4. **Wandering monster bump outside an active duel:** Non-duel bump damage must clamp Hero HP at `>= 1` so walking between fights never triggers "Catch Your Breath!" with no active monster to reset.
5. **Missing `_block.webp` sprite fallback:** If a Hero's `_block.webp` image hasn't been added or finished loading yet, `drawHeroWorld` must fall back cleanly to the idle sprite + golden shield/brace aura without throwing or drawing blank space.

---

### Task 1: Close-Up Combat Camera with Boss Skill Ease-Out

**Files:**
- Modify: `js/world.js` (`camera` state, `updateCamera`, exports)
- Modify: `js/entities.js` (wire combat camera focus/clear during update loop)
- Test: `tests/verify_v2_logic.js`

**Interfaces:**
- Produces (on `window.StarlightWorld`):
  - `setCombatCamera(opts: { heroX: number, heroY: number, targetX: number, targetY: number, easeOut?: boolean }) => void`
  - `clearCombatCamera(immediate?: boolean) => void`
  - `getCombatCameraState() => { active: boolean, easeOut: boolean, mult: number }`

- [ ] **Step 1: Write failing unit tests in `tests/verify_v2_logic.js`**
  - Assert `StarlightWorld.setCombatCamera` activates close-up zoom (`mult > 1.15` desktop, `> 1.10` mobile) centered on midpoint `(heroX+targetX)/2, (heroY+targetY)/2`.
  - Assert `setCombatCamera({ ..., easeOut: true })` lowers target zoom multiplier for Boss skill dodging.
  - Assert `clearCombatCamera(true)` resets `active` to `false` and `mult` to `1.0`.

- [ ] **Step 2: Run tests to verify failure**
  - Run: `node tests/verify_v2_logic.js`
  - Expected: FAIL (`setCombatCamera is not a function`).

- [ ] **Step 3: Implement `setCombatCamera`, `clearCombatCamera`, `getCombatCameraState` in `js/world.js` and wire in `js/entities.js`**
  - Add `combatCam: { active: false, easeOut: false, focusX: 0.5, focusY: 0.5, mult: 1.0 }` in `js/world.js`.
  - Target multipliers: desktop close-up `1.24`, mobile landscape (`canvasW <= 960 || canvasH <= 500`) `1.16`; when `easeOut: true`, target `1.04` desktop / `1.02` mobile.
  - Blend smoothly inside `updateCamera` (`mult` and `focusX/Y` lerp, clamped strictly within map bounds so edges never show black bars).
  - In `js/entities.js` (`update`), call `World.setCombatCamera` whenever a monster/Boss is actively charged, in `state.counterTiming`, or in a Boss counter-turn (setting `easeOut: true` whenever `state.hazards.length > 0` or `boss.counterTurnTimer > 0 && !state.counterTiming`), and `World.clearCombatCamera()` otherwise.

- [ ] **Step 4: Run verification**
  - Run: `node --check js/world.js js/entities.js; node tests/verify_v2_logic.js`
  - Expected: All tests pass.

- [ ] **Step 5: Commit**
  - `git add js/world.js js/entities.js tests/verify_v2_logic.js`
  - `git commit -m "feat(combat): add close-up duel camera with boss skill ease-out"`

---

### Task 2: Tiered 1-Hit / 2-Hit Rhythm & Timing Bar Counter Engine

**Files:**
- Modify: `js/entitiesCombat.js` (`chargeMonsterEncounter`, `executeHeroHit`, new `startCounterTiming`, `updateCounterTiming`, `attemptCounterTiming`)
- Modify: `js/entities.js` (expose `attemptCounterTiming` and tick `updateCounterTiming` in main loop)
- Test: `tests/verify_v2_logic.js`

**Interfaces:**
- Consumes: `StarlightWorld.setCombatCamera`, `hitHeroFn`
- Produces (on `state` and `window.StarlightEntities`):
  - `state.counterTiming`: `null | { monsterId, progress, duration, sweetStart, sweetEnd, graceTimer, resolved, outcome, slowMult, wideMult }`
  - `attemptCounterTiming(state) => { handled: boolean, outcome: 'nice' | 'miss' | 'grace', bonusCoins: number }`
  - Monster fields: `monsterRound`, `monsterMaxRounds` (`1` for Tier 1–2, `2` for Tier 3, `1` per seal in Co-op), `sliverFinish: boolean`, `tumbleTimer: number`
  - Hero field: `blockTimer: number`

- [ ] **Step 1: Write failing unit tests in `tests/verify_v2_logic.js`**
  - Tier 1–2 monster charges with `hitsTotal === 1`, `monsterMaxRounds === 1`; Tier 3 heavy monster charges with `hitsTotal === 1`, `monsterMaxRounds === 2` (and stays `1` round per seal in Co-op).
  - Executing the 1 big Hero Hit triggers `state.counterTiming` with `graceTimer >= 0.14` and `sweetStart < sweetEnd`.
  - Calling `attemptCounterTiming` during `graceTimer > 0` returns `{ handled: true, outcome: 'grace' }` (prevents accidental double-tap miss).
  - Calling `attemptCounterTiming` inside `[sweetStart, sweetEnd]` returns `{ outcome: 'nice', bonusCoins: 2 }`, sets `hero.blockTimer > 0`, `monster.tumbleTimer > 0`, deals `0` damage to hero, and finishes Tier 1–2 (or Tier 3 Round 2) monster.
  - Calling `attemptCounterTiming` outside `[sweetStart, sweetEnd]` (or letting `progress >= 1`) returns `{ outcome: 'miss' }`, drops hero HP, and sets `monster.sliverFinish = true` on Tier 1–2 / Tier 3 Round 2 so 1 follow-up `HIT!` defeats it without a new question.

- [ ] **Step 2: Run tests to verify failure**
  - Run: `node tests/verify_v2_logic.js`
  - Expected: FAIL.

- [ ] **Step 3: Implement tiered 1-hit/2-hit & `state.counterTiming` in `js/entitiesCombat.js` and wire in `js/entities.js`**
  - Default Timing Bar: `duration = 1.22` s, `sweetStart = 0.54`, `sweetEnd = 0.86`, `graceTimer = 0.16` s.
  - On single big strike impact, display solved answer (`${m.targetValue}! 💥`) or completed spelling word (`${m.spellingWord}! ✨`) cleanly.
  - On Tier 3 Round 1 completion, leave monster at ~50% HP with `monsterRound = 2` and a brief close-up `ROUND 2! Tap FIGHT!` encounter hold so the player can tap `HEAL` or `FIGHT!`.
  - Wire `HIT!` / `Space` / `Enter` in `js/main.js` (or `executeHeroHit`) so pressing it while `state.counterTiming` is active calls `attemptCounterTiming(state)` first.

- [ ] **Step 4: Run verification**
  - Run: `node --check js/entitiesCombat.js js/entities.js js/main.js; node tests/verify_v2_logic.js`
  - Expected: All tests pass.

- [ ] **Step 5: Commit**
  - `git add js/entitiesCombat.js js/entities.js js/main.js tests/verify_v2_logic.js`
  - `git commit -m "feat(combat): tiered 1-hit/2-hit duels and timing bar counter engine"`

---

### Task 3: Boss Fight-Back After Every Hit (Strike vs. Skill Alternation)

**Files:**
- Modify: `js/entitiesBoss.js` (`pickBossFightBackKind`, `advanceBossRound`)
- Modify: `js/entitiesCombat.js` (connect Boss 1-hit round resolution to `pickBossFightBackKind`)
- Test: `tests/verify_v2_logic.js`

**Interfaces:**
- Consumes: `startCounterTiming` (Task 2), `launchBossSignatureAttack` (existing), `StarlightWorld.setCombatCamera` (Task 1)
- Produces (on Boss entity & `entitiesBoss.js`):
  - `pickBossFightBackKind(boss) => 'strike' | 'skill'` (never repeats same kind 3 times in a row)
  - Boss fields: `lastFightBackKind`, `fightBackStreak`

- [ ] **Step 1: Write failing unit tests in `tests/verify_v2_logic.js`**
  - Assert `pickBossFightBackKind` never returns `'strike'` or `'skill'` 3 times consecutively across 20 iterations.
  - Assert every non-final Boss hit triggers either `state.counterTiming` (when `'strike'`) or `state.hazards` + `boss.counterTurnTimer > 0` (when `'skill'`), while preserving Maps 3–5 Round 2 minion summons and Round 2 heal apple.

- [ ] **Step 2: Run tests to verify failure**
  - Run: `node tests/verify_v2_logic.js`
  - Expected: FAIL.

- [ ] **Step 3: Implement Boss fight-back alternation in `js/entitiesBoss.js` and `js/entitiesCombat.js`**
  - On non-final Boss hit: call `pickBossFightBackKind(boss)`.
  - If `'strike'`: trigger Boss `_atk.webp` wind-up + `startCounterTiming(state, boss, { isBoss: true })` in close-up view.
  - If `'skill'`: trigger `launchBossSignatureAttack(state, boss)` with `setCombatCamera({ ..., easeOut: true })` so the kid can freely run and dodge.
  - Keep Boss Round 2 minion summons (Maps 3–5) and Round 2 heal apple drop intact.

- [ ] **Step 4: Run verification**
  - Run: `node --check js/entitiesBoss.js js/entitiesCombat.js; node tests/verify_v2_logic.js`
  - Expected: All tests pass.

- [ ] **Step 5: Commit**
  - `git add js/entitiesBoss.js js/entitiesCombat.js tests/verify_v2_logic.js`
  - `git commit -m "feat(boss): fight back after every hit with strike-or-skill alternation"`

---

### Task 4: Meaningful Class & Biome Skills + Counter Cooldown Recharge

**Files:**
- Modify: `js/entitiesData.js` (update skill descriptions for Kid-Friendly Guide/HUD)
- Modify: `js/entitiesCombat.js` (wire skill effects into `state.counterTiming`, monster fight-back, and `shaveSkillCooldowns`)
- Test: `tests/verify_v2_logic.js`

**Interfaces:**
- Consumes: `state.counterTiming` (Task 2)
- Produces:
  - `shaveSkillCooldowns(state, seconds: number) => void` (called with `2.0` on every Nice Counter)
  - Active combat modifiers on `state.hero` / `monster`: `autoBlockCharges`, `timingSlowTimer`, `timingWideTimer`, `skipNextFightBack`

- [ ] **Step 1: Write failing unit tests in `tests/verify_v2_logic.js`**
  - `FROST` (`frost_dash`) and `TRAP` (`silk_trap`) apply `slowMult <= 0.6` to the next `state.counterTiming`.
  - `SPIN` (`star_whirlwind`), `NOVA` (`portal_nova`), and `SMASH` (`titan_smash`) widen `[sweetStart, sweetEnd]` by `~1.4×` (and `SPIN` awards `+3` coins).
  - `BEAM` (`prism_beam`) sets `skipNextFightBack = true` so the monster skips its fight-back.
  - `METEOR` (`dragon_meteor`) defeats a 2-round Tier 3 monster in 1 round.
  - `GUARD` (`star_guard`) auto-resolves the next `state.counterTiming` as `'nice'` without manual tap.
  - `VOLLEY` (`star_volley`) restores `+15%` max HP (or drops a mini healing star).
  - Landing a Nice Counter shaves `2.0s` off active skill cooldowns (`>= 0`).

- [ ] **Step 2: Run tests to verify failure**
  - Run: `node tests/verify_v2_logic.js`
  - Expected: FAIL.

- [ ] **Step 3: Implement skill upgrades & `shaveSkillCooldowns` in `js/entitiesCombat.js` and update copy in `js/entitiesData.js`**
  - Apply each Class Skill and Biome Skill effect cleanly during combat and update `ACTION_SKILLS` / `CLASS_SKILLS` descriptions in `js/entitiesData.js`.

- [ ] **Step 4: Run verification**
  - Run: `node --check js/entitiesData.js js/entitiesCombat.js; node tests/verify_v2_logic.js`
  - Expected: All tests pass.

- [ ] **Step 5: Commit**
  - `git add js/entitiesData.js js/entitiesCombat.js tests/verify_v2_logic.js`
  - `git commit -m "feat(skills): tie class and biome skills to timing counter and cooldown recharge"`

---

### Task 5: Exciting Health Bar, "Catch Your Breath!" Retry & Hero `_block.webp` Rendering

**Files:**
- Modify: `js/entities.js` (`hitHero`, new `triggerCatchYourBreath`)
- Modify: `js/assets.js` (register 5 lazy-loaded `hero_*_block` sprites in `EXTRA_MANIFEST`)
- Modify: `js/entitiesData.js` (`getActiveHeroBlockSpriteKey`)
- Modify: `js/entitiesCosmetics.js` (render `_block.webp` with safe fallback during `h.blockTimer > 0`; render monster tumble-back + dizzy stars during `m.tumbleTimer > 0`)
- Test: `tests/verify_v2_logic.js`

**Interfaces:**
- Consumes: `StarlightWorld.clearCombatCamera` (Task 1), `state.counterTiming` (Task 2)
- Produces:
  - `getActiveHeroBlockSpriteKey() => string`
  - `triggerCatchYourBreath(state, sourceMonster) => void`
  - `state.hero.hpFlashTimer: number`, `state.catchBreathTimer: number`

- [ ] **Step 1: Write failing unit tests in `tests/verify_v2_logic.js`**
  - Removing 18% auto-heal: taking 3 missed Boss hits drops `hero.hp` to `0` and triggers `catchBreathTimer > 0`, refilling `hero.hp === hero.maxHp`, clearing `state.counterTiming` & `state.hazards`, resetting ONLY `sourceMonster` HP/round, and preserving `coins`, `xp`, `stageIndex`, and `factsMastered`.
  - Wandering bump damage (`!opts.fromDuelCounter && !opts.fromBossHazard`) clamps `hero.hp >= 1` and never triggers `catchBreathTimer`.
  - In Co-op (`StarlightCoop.isActive()`), `triggerCatchYourBreath` refills local `hero.hp` without resetting the shared Boss HP/phase.
  - All 5 `hero_*_block` keys exist in `StarlightAssets.EXTRA_MANIFEST` and NONE appear in `sw.js` `CORE_PRECACHE`.

- [ ] **Step 2: Run tests to verify failure**
  - Run: `node tests/verify_v2_logic.js`
  - Expected: FAIL.

- [ ] **Step 3: Implement `hitHero` HP tension, `triggerCatchYourBreath`, `EXTRA_MANIFEST` entries, and `_block.webp` / tumble-back rendering**
  - Register `hero_swordsman_block`, `hero_astral_mystic_block`, `hero_jade_brawler_block`, `hero_silk_ranger_block`, `hero_sunstone_artificer_block` in `js/assets.js` `EXTRA_MANIFEST` (lazy-loaded on hero select / combat start).
  - In `js/entitiesCosmetics.js`, when `h.blockTimer > 0`, draw `blockKey` if loaded, otherwise fall back cleanly to idle hero + golden shield/brace rim aura.
  - When `m.tumbleTimer > 0`, draw monster sliding backward with slight tilt, hop arc, and 3 orbiting yellow stars.

- [ ] **Step 4: Run verification**
  - Run: `node --check js/entities.js js/assets.js js/entitiesData.js js/entitiesCosmetics.js; node tests/verify_v2_logic.js`
  - Expected: All tests pass.

- [ ] **Step 5: Commit**
  - `git add js/entities.js js/assets.js js/entitiesData.js js/entitiesCosmetics.js tests/verify_v2_logic.js`
  - `git commit -m "feat(combat): real HP tension, catch-your-breath retry, and hero block pose rendering"`

---

### Task 6: Timing Bar HUD, `🛡️ BLOCK!` Button, Low-HP `HEAL` Pulse, `sw.js` Bump & Full QA

**Files:**
- Modify: `index.html` (add `#counterTimingHud` DOM bar)
- Modify: `css/style.css` (storybook Timing Bar styling, HP bar red flash/wobble, low-HP `HEAL` pulse, mobile `844×390` safe placement)
- Modify: `js/ui.js` (update Timing Bar marker/sweet-spot, relabel `HIT!` to `🛡️ BLOCK!` during `state.counterTiming`, toggle HP flash & low-HP `HEAL` pulse)
- Modify: `sw.js` (bump `CACHE_NAME` to `starlight-meadows-v46`)
- Modify: `HANDOFF.md` (update top header & Phase 1 summary)
- Test: `tests/verify_v2_logic.js`, `tests/visual_smoke.js`, live browser walkthrough

- [ ] **Step 1: Implement `#counterTimingHud` in `index.html`, styles in `css/style.css`, and HUD wiring in `js/ui.js`**
  - Position `#counterTimingHud` centered cleanly above the bottom action bar (safe on both `1280×720` and `844×390`, zero overlap with `#missionPlaque`, hero face, or touch buttons).
  - Show glowing green/gold `★ BLOCK! ★` sweet-spot zone sized dynamically from `[sweetStart, sweetEnd]`, crisp moving star-needle marker, and pulsing `🛡️ BLOCK!` on the main action button.
  - Add `.hp-hit-flash` wobble on `#hpBarFill` when `hero.hpFlashTimer > 0` and `.heal-low-pulse` on `#healBtn` when `hero.hp / hero.maxHp < 0.4`.

- [ ] **Step 2: Bump `sw.js` cache version & update `HANDOFF.md`**
  - Bump `CACHE_NAME` in `sw.js` (`starlight-meadows-v46`), verifying `CORE_PRECACHE` stays `< 3 MB`.
  - Update `HANDOFF.md` with Phase 1 summary and test results.

- [ ] **Step 3: Run full verification suite**
  - Run: `node --check js/world.js js/entitiesData.js js/entitiesCombat.js js/entitiesBoss.js js/entities.js js/entitiesCosmetics.js js/assets.js js/ui.js js/main.js sw.js`
  - Run: `node tests/verify_v2_logic.js`
  - Run: `node tests/visual_smoke.js` (confirm `0 issue(s)` across `1280×720`, `844×390`, and `390×844`)
  - Run live interactive browser walkthrough at `1280×720` and `844×390` verifying: close-up zoom, 1-hit + Timing Bar Nice Counter (hero block + monster tumble + cooldown shave), Missed Counter HP drop + sliver finish, Boss strike-vs-skill fight-back + camera ease-out dodge, and 0 HP "Catch Your Breath!" combat-only reset with `0` console errors.

- [ ] **Step 4: Commit**
  - `git add index.html css/style.css js/ui.js sw.js HANDOFF.md`
  - `git commit -m "feat(ui): timing bar counter HUD, low-HP heal pulse, and v46 cache bump"`
