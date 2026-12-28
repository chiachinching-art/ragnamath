# Surprise `+ / −` in Adventures — Short Design Spec

- **Date:** 2026-12-28
- **Target Repo:** Starlight Meadows (`ragnamath`)
- **Size:** Small change (focused across math engine, save schema v8, encounter/Heal/Chest wiring, Settings UI, and tests)

## Intent & Why
During normal `×` (and `÷`) adventures — especially Map 1 (`×1`) where the mirror trick quickly becomes automatic — sprinkling occasional random `+` and `−` questions (such as `4 + 6 = ?` or `14 − 5 = ?`) keeps young kids engaged, reinforces addition/subtraction fluency alongside times tables, and builds the habit of checking the operator sign (`×`, `÷`, `+`, `−`) before answering.

## Goals, Non-Goals & Anti-Goals
- **Goals:**
  - Randomly mix `+` and `−` (~30% chance, ~50/50 `+` vs `−`, never negative) into regular monster fights, Boss non-final rounds, `HEAL`, and `Bonus Chest` during `×` and `÷` adventures.
  - Scale the `+ / −` cap gently by biome map: **Map 1 ≤ 20 → Map 2 ≤ 30 → Map 3 ≤ 50 → Map 4 ≤ 70 → Map 5 ≤ 100**.
  - Make operator signs visually distinct in the math prompt (`+`, `−`, `×`, `÷`) with a friendly surprise cue so kids immediately spot when a `+` or `−` spell appears.
  - Persist the toggle per sibling profile (**ON by default**) in **Settings**, so parents can switch any child to pure `×`-only drills anytime.
  - Fix the existing bug where `HEAL` and `Bonus Chest` always fell back to `×` multiplication even during dedicated `+`, `−`, `÷`, or Co-op custom-math runs.
- **Non-Goals:**
  - Do not mix `+ / −` into Signpost clues (Signposts stay tied to the map's core table/mode).
  - Do not add a separate 4th tab in World Maps & Math Tables (keep existing `×/÷`, `+`, `−` tabs clean).
  - Do not change Golden Wanted weak-fact `×` targeting or Boss Final Round core-table finishers.
- **Anti-Goals:**
  - Never generate negative subtraction answers or out-of-range distractors.
  - Never break existing v1–v7 child saves, coins, stars, or pure `MathEngine.generateSessionProblem(m)` unit tests.
  - Never feel like a "gotcha" trick — the `+` / `−` sign must be unmistakable at a glance.

## Constraints
- Vanilla HTML/CSS/JS, zero build step, `sw.js` `CORE_PRECACHE < 3 MB` (bump `starlight-meadows-v35` → `v36`).
- Forward-compatible save migration `v7 → v8` in `js/storage.js` (defaulting `math.sessions.mixAddSub = true` for existing v7 saves; update Settings backup label to `(v8)`).
- Must pass `node --check`, `node tests/verify_v2_logic.js` (with new regression tests), `node tests/visual_smoke.js` (`0 issue(s)`), and live browser verification at `1280×720` and `844×390`.
- Develop on a feature branch (`feat/surprise-addsub-mix`), never committing unverified work directly to `main`.

## Approaches Considered
1. **Approach 1 — Dedicated `generateAdventureProblem` + Per-Profile Setting (`Schema v8`) *(Selected)*:**
   - Keeps `generateSessionProblem(m)` strictly pure `×M`, adds a clean unit-testable `generateAdventureProblem(opts)` in `js/mathEngine.js`, and stores `mixAddSub: true` per profile inside `save.math.sessions` (`v7 → v8`).
   - *Trade-off:* Adds a small `v7 → v8` migration in `js/storage.js`, in exchange for per-sibling independence, Save Backup/Transfer portability, and clean separation of math logic from `main.js`.
2. **Approach 2 — Device-Wide `localStorage` Toggle (Keep Schema v7) + Inline Roll in `main.js`:**
   - Avoids a schema bump by using a raw `localStorage` flag and rolling the 30% chance directly in `js/main.js`.
   - *Trade-off:* Leaks across all 3 sibling profiles on a shared device, doesn't travel in Save Backups, and scatters math logic outside `js/mathEngine.js`.

**Why Approach 1 won:** Matches how sibling slots and save backups work across the rest of Starlight Meadows and keeps all math generation centralized and unit-testable in `js/mathEngine.js`.

## Decided Design
- **Map-Scaled `+ / −` Levels (`js/mathEngine.js`):**
  - Map biome order `1..5` (via `StarlightBiomes.getBiome(biomeId).order`, falling back to `1`) maps to existing `ADDSUB_LEVELS` caps:
    - Map 1 (`windmill_meadow`): Level 4 (`maxSum = 20`)
    - Map 2 (`arctic_pairs`): Level 5 (`maxSum = 30`)
    - Map 3 (`mushroom_forest`): Level 7 (`maxSum = 50`)
    - Map 4 (`crystal_cave`): Level 8 (`maxSum = 70`)
    - Map 5 (`dragon_castle`): Level 10 (`maxSum = 100`)
- **Adventure Generator (`MathEngine.generateAdventureProblem(opts)`):**
  - Inputs: `{ questMode, multiplier, biomeId, allowMix = true, mixChance = 0.3, rng }`.
  - If `questMode` is `'add'` or `'sub'`: always calls `generateAddSubProblem(questMode, multiplier)`.
  - If `questMode` is `'multiply'` or `'divide'`:
    - When `allowMix && isMixAddSubEnabled()` and `rng() < mixChance`: picks `'add'` or `'sub'` (50/50) at the biome's mapped level, returns the problem marked with `isMixSurprise: true` (preserving valid `hint`, unique `choices`, `answer >= 0`).
    - Otherwise returns `generateDivisionProblem(multiplier)` (for `'divide'`) or `generateSessionProblem(multiplier)` (for `'multiply'`).
  - Records results cleanly into `mastery.add` / `mastery.sub` (already handled by `MathEngine.recordResult` via `problem.op`) so Parent Report accuracy tracks them accurately.
- **Encounter, Heal & Bonus Chest Wiring (`js/main.js`):**
  - `openMonsterEncounter`: uses `generateAdventureProblem` with `allowMix: !isGoldenWanted && !isBossFinal`. (Golden Wanted stays on its targeted weak `×` fact; Boss Final Round stays on the core table; Co-op respects `getEffectiveMathConfig()`.)
  - `triggerHeal` & `triggerChestLock`: use `generateAdventureProblem` with the active mission/Co-op `questMode`, `multiplier`, and `biomeId` (`allowMix: true`), fixing the current bug where Heal/Chest always ask `×` during `+`, `−`, or `÷` runs.
  - Combat hit grouping in `js/entitiesCombat.js` already checks `problem.op === '+' || problem.op === '−'` and builds 1–3 kid-readable hit milestones automatically.
- **Operator Visual Clarity & Settings (`index.html`, `js/uiModals.js`, `css/style.css`):**
  - Render `#mathPromptText` with a styled `<span class="math-op math-op-add|sub|mul|div">` around the operator so `+` (warm green) and `−` (coral-orange) stand out immediately from `×` (gold) and `÷` (sky blue).
  - When `problem.isMixSurprise` is true, prepend a warm `✨ Surprise + / − Spell!` cue to `#mathSubHintLine` (and keep `StarlightVoice.speakProblem` reading `"plus"` / `"minus"` naturally).
  - Add a per-profile checkbox in **Settings**: `➕➖ Surprise + / − in Adventures` synced to `MathEngine.getMixAddSub()` / `MathEngine.setMixAddSub(flag)`.

## Left to the Builder
- Exact CSS hex tones and pill padding for `.math-op-*` so contrast stays crisp on the wood math bar across desktop (`1280×720`) and mobile landscape (`844×390`).
- Exact wording of the Settings toggle row and toast confirmation.
- Exact test assertions in `tests/verify_v2_logic.js` covering: `v7 → v8` migration, default-ON per-profile toggle, biome cap mapping (`20/30/50/70/100`), non-negative subtraction, pure `generateSessionProblem` preservation, and Heal/Chest mode alignment.
