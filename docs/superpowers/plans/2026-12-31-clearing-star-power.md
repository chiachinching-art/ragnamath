# Clearing Star Power Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Shift *Starlight Meadows* from per-monster math interruptions to **Clearing Star Power** — answering 1 question powers up the hero to fight all remaining regular monsters in that clearing back-to-back with zero popups, while Mini-Bosses take 2 questions, Final Bosses take 3 questions (with free-to-clear Round 2 guard minions), and Signpost walking clues stay intact.

**Architecture:** Add a runtime `state.clearingCharge` object in the Entities combat engine (`js/entitiesCombat.js`, `js/entities.js`) activated when the player solves Question 1 of a clearing. Eligible remaining monsters (and Boss Round 2 summoned minions) auto-charge seamlessly on walk-up, tap, `HIT!`, or Skill cast without opening a math popup; `js/main.js` promotes any clearing Golden Wanted weak fact to Question 1; `js/entitiesCosmetics.js`, `js/entities.js`, and `js/ui.js` render the hero Star Power aura, ready-monster ground rings, and a compact HUD pill.

**Architecture Diagram:**

```mermaid
graph TD
    subgraph "Encounter & Input (js/main.js)"
        A[Walk-up / Tap / HIT!] --> B{canAutoChargeMonster?}
        B -- Yes --> C[autoChargeFromClearingPower]
        B -- No --> D[openMonsterEncounterNow<br/>Golden Wanted promotion]
        D -->|onSuccess| E[chargeMonsterEncounter<br/>activates state.clearingCharge]
    end
    subgraph "Combat & Boss Engine (js/entitiesCombat.js, js/entitiesBoss.js, js/entities.js)"
        C --> F[Real-time 2-3 tap combo / Block / Skills / Finisher]
        E --> F
        F -->|killMonster| G{More eligible monsters<br/>in clearing?}
        G -- Yes --> H[Keep Star Power active<br/>Skip 2s encounterHold]
        G -- No --> I[Clear state.clearingCharge<br/>Trigger Signpost Clue]
    end
    subgraph "Visuals & HUD (js/entitiesCosmetics.js, js/entities.js, js/ui.js)"
        E --> J[Hero Golden Aura + Ready Monster Rings + Compact HUD Pill]
    end
```

**Tech Stack:** Vanilla ES6+ HTML/CSS/JS (`window.Starlight*` modules), zero build step, Node.js test harness (`tests/verify_v2_logic.js`), Puppeteer/Chrome visual smoke & live E2E (`tests/visual_smoke.js`).

**Spec:** [2026-12-31-clearing-star-power-design.md](file:///h:/My%20Drive/ragnamath/docs/superpowers/specs/2026-12-31-clearing-star-power-design.md)

## Global Constraints

- Vanilla JS/HTML/CSS only, zero build step, `CORE_PRECACHE < 3 MB` in `sw.js`, bump `CACHE_NAME` to `starlight-meadows-v81`.
- No save schema migration (`state.clearingCharge` is runtime session state; resets safely on reload).
- Preserve all locked UX decisions: no ground tap-to-walk, `_atk.webp` 3-beat strikes, Signpost clues between spots, Heart Heal (`💚`) / Chests / Owl Sage voluntary questions, First Battle 4-step guide (`1/4`–`4/4`), Spot 2 Hero Class Skill reveal (`v80`), mobile landscape `844×390` unobstructed layout, and Parent-gated Dev Lab.
- Storybook visual clarity: crisp `#4c2b1a` outlines, no `'lighter'` blending over bright sprites, hero aura drawn behind hero without obstructing hero face or overlapping Star Guard / Heal / Shield rings.

## Review Focus

1. **Heart Heal (`💚`) mid-clearing:** Casting Heart Heal during a Star-Powered clearing must preserve `state.clearingCharge` so remaining monsters still auto-charge with zero popup. (Pinned in Task 2.)
2. **Mini-Boss Round 1 vs. Round 2 ordering:** Defeating Spot 5's helper first or Mini-Boss Round 1 first must both be covered by Question 1, while Mini-Boss Round 2 must ALWAYS require Question 2. (Pinned in Task 1.)
3. **Boss-summoned minions vs. Boss Round 2:** Boss Round 2 summoned minions (`isSummonedMinion`) must auto-charge with zero popup and crisp action callouts (`⚡ HIT 1!`, `⭐ GUARD DOWN!`), while the Boss itself still requires Question 2 once `minionShieldActive` drops. (Pinned in Task 1.)
4. **Co-op multi-seal monsters (`sealsTotal > 1`):** Multi-seal heavy monsters in Co-op must NOT auto-charge via Clearing Star Power (preserving team seal-breaking), while 1-seal regular Co-op monsters DO auto-charge. (Pinned in Task 1.)
5. **No double-counted rewards/stats:** Subsequent monsters auto-charged via Clearing Star Power must NOT re-award opening speed-crit coin bonuses (`coinBonus`) and must still populate a clean `questionLabel` for Monster Card drops. (Pinned in Task 1.)

---

### Task 1: Core Clearing Star Power State, Boss/Heavy Round Caps & Auto-Charge Engine

**Files:**
- Modify: [js/entitiesBoss.js](file:///h:/My%20Drive/ragnamath/js/entitiesBoss.js#L11-L55)
- Modify: [js/entitiesCombat.js](file:///h:/My%20Drive/ragnamath/js/entitiesCombat.js#L546-L650), [js/entitiesCombat.js](file:///h:/My%20Drive/ragnamath/js/entitiesCombat.js#L2053-L2540), [js/entitiesCombat.js](file:///h:/My%20Drive/ragnamath/js/entitiesCombat.js#L2973-L3075)
- Modify: [js/entities.js](file:///h:/My%20Drive/ragnamath/js/entities.js#L435-L460), [js/entities.js](file:///h:/My%20Drive/ragnamath/js/entities.js#L1705-L1765), [js/entities.js](file:///h:/My%20Drive/ragnamath/js/entities.js#L4320-L4370)
- Test: [tests/verify_v2_logic.js](file:///h:/My%20Drive/ragnamath/tests/verify_v2_logic.js)

**Interfaces:**
- Produces (exported on `window.StarlightEntities`):
  - `isClearingStarPowerActive(state) -> boolean` — returns `true` when `state.clearingCharge` is active for the current `stageIndex` and at least 1 alive monster in `state.monsters` is eligible (`canAutoChargeMonster`).
  - `getClearingStarPowerRemaining(state) -> number` — count of alive monsters in `state.monsters` eligible for auto-charge (including currently charged regular/helper/Mini-Boss-R1 monster if `clearingCharge` is active).
  - `canAutoChargeMonster(state, monster) -> boolean` — returns `true` if:
    - `monster.alive && !monster.charged && !monster.finishingFromBlock`, AND either:
      - `monster.isSummonedMinion === true` (Boss Round 2 guard minion — always free-clear with action callouts), OR
      - `state.clearingCharge && state.clearingCharge.active && state.clearingCharge.stageIndex === (state.mission ? state.mission.stageIndex : 0)` AND `!monster.isBoss` AND `!(monster.isMiniBoss && (monster.monsterRound || 1) >= 2)` AND `!(inCoop && (monster.sealsTotal || 1) > 1)`.
  - `autoChargeFromClearingPower(state, monster) -> object|null` — charges `monster` immediately without opening a math modal, passing `{ fromClearingPower: true, coinBonus: 0, speedCrit: false }` (or `{ fromSummonedMinion: true, coinBonus: 0, speedCrit: false }` for Boss-summoned minions using `['⚡ HIT 1!', '⭐ GUARD DOWN!']`, 2 taps, and `questionLabel: 'Minion Guard'`).
  - `clearClearingCharge(state) -> void` — sets `state.clearingCharge = null`.

- [ ] **Step 1: Write failing tests in `tests/verify_v2_logic.js`**

Add a new `// === Clearing Star Power (v81) ===` test section covering:
- `getBossMaxPhases` returns `3` for all 5 biomes (`meadow`, `snow`, `forest`, `crystal`, `castle`) and all 5 boss IDs.
- Tier 3 regular monster (non-Mini-Boss, non-Boss) charges with `monsterMaxRounds === 1`; Mini-Boss (`isMiniBoss: true`) charges with `monsterMaxRounds === 2`.
- Charging Monster #1 in a 3-monster normal clearing sets `isClearingStarPowerActive(state) === true`; killing Monster #1 skips `state.encounterHold` (`state.encounterHold === null`); `canAutoChargeMonster(state, m2) === true`; `autoChargeFromClearingPower(state, m2)` charges `m2` with `m2.charged === true`, reuses opening `problem.answer`/`word` and `questionLabel`, and sets `coinBonus === 0` / `speedCritCharged === false`.
- Spot 5 Mini-Boss + helper: Question 1 covers helper + Mini-Boss Round 1 (`canAutoChargeMonster` is `true` for both); once Mini-Boss advances to `monsterRound === 2`, `canAutoChargeMonster(state, miniBoss) === false`.
- Boss Round 2 summoned minion (`isSummonedMinion: true`): `canAutoChargeMonster(state, minion) === true` even when `state.clearingCharge` is `null`; `autoChargeFromClearingPower` charges it with `hitsTotal === 2` and `hitCallouts` containing `'⚡ HIT 1!'` and `'⭐ GUARD DOWN!'`; Boss itself has `canAutoChargeMonster(state, boss) === false`.
- Co-op multi-seal monster (`sealsTotal: 2` while in Co-op): `canAutoChargeMonster(state, heavyCoop) === false`; 1-seal regular monster in Co-op: `canAutoChargeMonster(state, lightCoop) === true`.
- `performManualHit(state)` when no monster is currently `charged` and an eligible Star-Powered monster is in reach immediately auto-charges and hits it (returns `{ hit: true }` instead of `{ promptMonster }`).
- Update any existing assertions in `tests/verify_v2_logic.js` that explicitly pinned Tier 3 regular `monsterMaxRounds === 2` or Maps 3–5 `bossMaxPhases === 4/5` to match the new spec (`Tier 3 regular = 1`, `isMiniBoss = 2`, `all Bosses = 3`).

- [ ] **Step 2: Run `node tests/verify_v2_logic.js` to verify new tests fail**

Run: `node tests/verify_v2_logic.js`
Expected: FAIL (new helpers undefined / old round counts).

- [ ] **Step 3: Implement unified 3-round Boss cap in `js/entitiesBoss.js`**

Update `BOSS_MAX_PHASES_BY_BIOME` and `BOSS_MAX_PHASES_BY_ID` in `js/entitiesBoss.js:11-30` so all 5 worlds and all 5 Final Bosses return `3`.

- [ ] **Step 4: Implement Clearing Star Power helpers, round rules, `killMonster`, and skill/hit auto-charging in `js/entitiesCombat.js`**

1. In `chargeMonsterEncounter(state, monster, problem, opts = {})`:
   - Change `monsterMaxRounds`:
     ```js
     const monsterMaxRounds = monster.isBoss
       ? (monster.bossMaxPhases || 3)
       : (monster.isMiniBoss && !(inCoopCharge && (monster.sealsTotal || 1) > 1) ? 2 : 1);
     ```
   - Support `opts.fromSummonedMinion`: set `hitsTotal = 2`, `hitCallouts = ['⚡ HIT 1!', '⭐ GUARD DOWN!']`, `hitMilestones = [1, 2]`, `questionLabel = 'Minion Guard'`, `coinBonus = 0`, `speedCrit = false`, `monsterMaxRounds = 1`.
   - When `!monster.isBoss && !opts.fromClearingPower && !opts.fromSummonedMinion && !(monster.isMiniBoss && (monster.monsterRound || 1) >= 2)`:
     activate `state.clearingCharge = { active: true, stageIndex: state.mission ? state.mission.stageIndex : 0, problem, label: monster.questionLabel }` (saving a shallow snapshot of `problem` so subsequent charges reuse callouts/labels cleanly without mutating the original).
   - When `opts.fromClearingPower`: force `coinBonus = 0`, `speedCrit = false`, and tag `monster.chargedFromClearingPower = true`.
2. Add `clearClearingCharge(state)`, `canAutoChargeMonster(state, monster)`, `isClearingStarPowerActive(state)`, `getClearingStarPowerRemaining(state)`, and `autoChargeFromClearingPower(state, monster)` and export them via `StarlightEntities`.
3. In `killMonster(state, m, bonusOpts)`:
   - Only call `setEncounterHold(state)` when there are NO remaining `canAutoChargeMonster(state, other)` monsters alive in `state.monsters`.
   - When `isClearingStarPowerActive(state)` still has alive auto-chargeable monsters remaining (and `!m.isBoss`), emit a brief floating cue `⚡ STAR POWER! Keep fighting!` (delayed cleanly past `rewardDelay` if from a finisher).
4. In `performManualHit(state)` (and `performClassSkill` / `performActionSkill` where they look for a charged monster):
   - When `getChargedMonster(state)` is `null`, check `findNearestUnchargedMonster(state, reach)`; if `canAutoChargeMonster(state, nearby)` is `true`, call `autoChargeFromClearingPower(state, nearby)` and immediately proceed with the hit/skill instead of returning `promptMonster` / `no_target`!

- [ ] **Step 5: Wire `state.clearingCharge` lifecycle and walk-up auto-charging in `js/entities.js`**

1. Initialize `clearingCharge: null` on `createInitialState` (`js/entities.js:446`).
2. In the walk-up auto-encounter loop (`js/entities.js:1732-1751`):
   - When `canAutoChargeMonster(state, m)` is `true`, allow walk-up auto-charge even if `isEncounterHeld(state)` is false (and note `killMonster` already skipped `setEncounterHold`), calling `autoChargeFromClearingPower(state, m)` directly instead of `callbacks.onMonsterEncounter(m)`.
3. Clear `state.clearingCharge = null` when a stage clears (`aliveCount === 0`), when spawning a new stage squad, or when switching maps/profiles.
4. Export `isClearingStarPowerActive`, `getClearingStarPowerRemaining`, `canAutoChargeMonster`, `autoChargeFromClearingPower`, and `clearClearingCharge` on `window.StarlightEntities`.

- [ ] **Step 6: Run verification tests**

Run: `node --check js/entitiesBoss.js; node --check js/entitiesCombat.js; node --check js/entities.js; node tests/verify_v2_logic.js`
Expected: `0` syntax errors, all logic tests PASS.

- [ ] **Step 7: Commit Task 1**

```powershell
git add js/entitiesBoss.js js/entitiesCombat.js js/entities.js tests/verify_v2_logic.js
git commit -m "feat(v81): add Clearing Star Power engine, 1-round heavies, 2-round mini-boss, and 3-round bosses"
```

---

### Task 2: Golden Wanted Clearing Promotion & Main Flow Wiring

**Files:**
- Modify: [js/main.js](file:///h:/My%20Drive/ragnamath/js/main.js#L305-L445)
- Test: [tests/verify_v2_logic.js](file:///h:/My%20Drive/ragnamath/tests/verify_v2_logic.js)

**Interfaces:**
- Consumes: `Entities.canAutoChargeMonster(state, monster)`, `Entities.autoChargeFromClearingPower(state, monster)`, `Entities.isClearingStarPowerActive(state)`.
- Produces: Clearing-level Golden Wanted promotion helper `findClearingWantedMonster(state, engagedMonster)` (in `js/main.js` / exported or testable via `Entities.findClearingWantedMonster(state)` so `verify_v2_logic.js` can test it directly).

- [ ] **Step 1: Write failing tests in `tests/verify_v2_logic.js`**

Add tests pinning:
- `Entities.findClearingWantedMonster(state)`: when a normal clearing has `[acorn, goldenTurnip]` (where `goldenTurnip.isGoldenWanted === true` and `goldenTurnip.wantedFact` is set), returns `goldenTurnip` even when the player approaches `acorn` first; returns `null` when `isClearingStarPowerActive(state)` is already true or no alive Golden Wanted monster exists.
- Heart Heal (`executeHealSkill`) during an active Star-Powered clearing preserves `state.clearingCharge` (`isClearingStarPowerActive(state)` stays `true`).

- [ ] **Step 2: Run `node tests/verify_v2_logic.js` to verify new tests fail**

Run: `node tests/verify_v2_logic.js`
Expected: FAIL (`findClearingWantedMonster` undefined).

- [ ] **Step 3: Implement `findClearingWantedMonster` and wire `openMonsterEncounter` / `openMonsterEncounterNow` in `js/main.js`**

1. Export `findClearingWantedMonster(state)` on `StarlightEntities` (`js/entities.js`): returns the alive `m.isGoldenWanted && m.wantedFact` monster in `state.monsters` if `!isClearingStarPowerActive(state)`, else `null`.
2. At the top of `openMonsterEncounter(monster, opts)` in `js/main.js`:
   - If `Entities.canAutoChargeMonster && Entities.canAutoChargeMonster(gameState, monster)` is `true`, call `Entities.autoChargeFromClearingPower(gameState, monster)` and return immediately (zero math popup, even on direct tap or `FIGHT!` tap!).
3. In `openMonsterEncounterNow(monster, opts)` in `js/main.js:334-354`:
   - If `!monster.isBoss && !isAddSub`, check `const wantedMob = (monster.isGoldenWanted && monster.wantedFact) ? monster : (Entities.findClearingWantedMonster ? Entities.findClearingWantedMonster(gameState) : null);`
   - Use `wantedMob` for `isGoldenWanted` and `wantedFact` so Question 1 of a clearing with a Golden Wanted Critter always serves its weak-fact review!
4. Confirm `executeHealSkill` (`js/entitiesCombat.js`) does not clear `state.clearingCharge`.

- [ ] **Step 4: Run verification tests**

Run: `node --check js/entities.js; node --check js/main.js; node tests/verify_v2_logic.js`
Expected: `0` syntax errors, all logic tests PASS.

- [ ] **Step 5: Commit Task 2**

```powershell
git add js/entities.js js/main.js tests/verify_v2_logic.js
git commit -m "feat(v81): auto-charge Star-Powered taps and promote clearing Golden Wanted facts"
```

---

### Task 3: Storybook Star Power Aura, Ready-Monster Rings & Compact HUD Pill

**Files:**
- Modify: [js/entitiesCosmetics.js](file:///h:/My%20Drive/ragnamath/js/entitiesCosmetics.js#L2835-L2935)
- Modify: [js/entities.js](file:///h:/My%20Drive/ragnamath/js/entities.js#L3550-L3615)
- Modify: [index.html](file:///h:/My%20Drive/ragnamath/index.html)
- Modify: [css/style.css](file:///h:/My%20Drive/ragnamath/css/style.css)
- Modify: [js/ui.js](file:///h:/My%20Drive/ragnamath/js/ui.js#L923-L1020)

**Interfaces:**
- Consumes: `Entities.isClearingStarPowerActive(state)`, `Entities.getClearingStarPowerRemaining(state)`, `Entities.canAutoChargeMonster(state, m)`.

- [ ] **Step 1: Add Hero Golden Star Power Aura in `js/entitiesCosmetics.js`**

In `drawHeroWorld` (drawn behind the hero, suppressed when `(h.autoBlockCharges || 0) > 0` or `(h.healCastTimer || 0) > 0` so rings never clash):
- When `window.StarlightEntities && window.StarlightEntities.isClearingStarPowerActive && window.StarlightEntities.isClearingStarPowerActive(state)`, draw a warm golden ground halo (`rgba(255, 224, 92, 0.32)` fill + crisp `#4c2b1a`/`#ffcf33` dashed/twinkling star ring with 3 gently orbiting 4-point golden sparkles at the hero's feet).

- [ ] **Step 2: Add Subtle "Battle-Ready!" Ground Ring on Remaining Monsters in `js/entities.js`**

In the monster world renderer (`js/entities.js`), when `!m.charged && canAutoChargeMonster(state, m)`:
- Draw a soft pulsing golden ground ring (`#ffe066` with crisp `#4c2b1a` outer stroke) underneath the monster so kids immediately recognize it is ready to bash without another question popup.

- [ ] **Step 3: Add Compact `⚡ STAR POWER` HUD Pill (`index.html`, `css/style.css`, `js/ui.js`)**

- Add `<div id="starPowerPill" class="star-power-pill hidden" aria-live="polite"></div>` inside the top HUD stack (anchored cleanly below `#missionPlaque` or inside the battle header row so it never touches `#minimapBtn` or `#hudProfileBtn` at `844×390`).
- Style `.star-power-pill` in storybook gold-and-cream with `#4c2b1a` border, compact font on `@media (max-height: 520px), (max-width: 960px)`.
- Update `UI.updateHud(state)` in `js/ui.js` to show `⚡ STAR POWER · N left` while `Entities.isClearingStarPowerActive(state)` is `true` (and hide it during math modals or when `N === 0`).

- [ ] **Step 4: Run syntax check + logic tests + visual smoke**

Run: `node --check js/entitiesCosmetics.js; node --check js/entities.js; node --check js/ui.js; node tests/verify_v2_logic.js; node tests/visual_smoke.js`
Expected: `0` syntax errors, all logic tests PASS, `visual_smoke.js` reports `0 issue(s)`.

- [ ] **Step 5: Commit Task 3**

```powershell
git add js/entitiesCosmetics.js js/entities.js index.html css/style.css js/ui.js
git commit -m "feat(v81): add Clearing Star Power hero aura, ready-monster rings, and compact HUD pill"
```

---

### Task 4: PWA Cache Bump, Live Chrome E2E Walkthrough, Visual Proof & Session Handoff

**Files:**
- Modify: [sw.js](file:///h:/My%20Drive/ragnamath/sw.js)
- Modify: [HANDOFF.md](file:///h:/My%20Drive/ragnamath/HANDOFF.md)
- Output proof: `testing result/v81_clearing_star_power_proof.png` (git-ignored Drive folder)

- [ ] **Step 1: Bump `sw.js` cache to `starlight-meadows-v81`**

Update `CACHE_NAME` in `sw.js` from `starlight-meadows-v80` to `starlight-meadows-v81`.

- [ ] **Step 2: Run full verification suite**

Run:
- `node --check sw.js`
- `node tests/verify_v2_logic.js`
- `node tests/visual_smoke.js`
Expected: All logic tests PASS, `visual_smoke.js` `0 issue(s)` across `1280×720`, `844×390`, and `390×844`.

- [ ] **Step 3: Run live Chrome E2E walkthrough (`1280×720` and `844×390`)**

Verify interactively in a live local browser:
1. Fresh profile Spot 1: Question 1 → First Battle Guide `1/4`–`4/4` → Acorn #1 defeated → `⚡ STAR POWER` active → Acorn #2 auto-engages with **zero popup** and crisp hero aura + ready ring → Spot 1 clears → Signpost clue + Minimap guide appear cleanly.
2. Spot 5 Mini-Boss: 2 questions total (helper + Round 1 on Question 1, Round 2 on Question 2).
3. Spot 10 Final Boss (e.g. Map 3 Mushroom King): 3 rounds total, Round 2 summoned minions bashable immediately with zero extra popups.
4. Capture visual proof sheet to `h:\My Drive\ragnamath\testing result\v81_clearing_star_power_proof.png` with zero console errors and zero mobile HUD overlap.

- [ ] **Step 4: Update `HANDOFF.md`, sync Live Game Brief Google Doc, and commit**

Update `HANDOFF.md` top header (`v81`, updated test counts, concise summary), sync the plain-English Live Game Brief Google Doc (`1ghWlShZV4n7LCtucI7QtsLd6oWWI7Sb-e2TRJIopzRk`) via `gdocs`, and commit `sw.js` + `HANDOFF.md`.
