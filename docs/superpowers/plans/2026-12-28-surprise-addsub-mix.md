# Surprise `+ / −` in Adventures Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Sprinkle map-scaled random `+` and `−` questions (~30% chance, Map 1 ≤ 20 → Map 5 ≤ 100) into `×` and `÷` adventures (monster battles, Boss non-final rounds, HEAL, and Bonus Chest), align HEAL and Bonus Chest with all active quest modes, add color-coded operator highlights + a per-profile Settings toggle (`Schema v8`).

**Architecture:** `js/storage.js` bumps `SCHEMA_VERSION` from `7` to `8` with a forward migration adding `math.sessions.mixAddSub: true` per profile. `js/mathEngine.js` keeps `generateSessionProblem(m)` pure `×M` and adds `generateAdventureProblem(opts)` plus biome-cap mapping (`4/5/7/8/10` → caps `20/30/50/70/100`). `js/main.js` routes monster encounters, HEAL, and Bonus Chest through `generateAdventureProblem`, while `js/uiModals.js` + `css/style.css` highlight the operator sign, show a friendly surprise cue, and expose the per-profile Settings checkbox.

**Architecture Diagram:**

```mermaid
graph TD
    subgraph "Persistence & Math Core"
        S["js/storage.js (Schema v8 · mixAddSub)"] --> M["js/mathEngine.js"]
        B["js/biomes.js (order 1..5)"] --> M
        M -->|"pure ×M (Signposts, Spellbook)"| SP["generateSessionProblem(m)"]
        M -->|"~30% +/− or core mode"| AP["generateAdventureProblem(opts)"]
    end

    subgraph "Gameplay & UI"
        AP -->|"Battles, Boss R1..N-1, HEAL, Chest"| MAIN["js/main.js"]
        MAIN --> UIM["js/uiModals.js (styled op + surprise cue)"]
        UIM -->|"Settings toggle"| M
        MAIN --> COMBAT["js/entitiesCombat.js (op-aware 1-3 HIT)"]
    end
```

**Tech Stack:** Vanilla HTML5, CSS3, ES6 JavaScript (`window.Starlight*` IIFEs), Node.js test harness (`tests/verify_v2_logic.js`), Headless Chrome visual smoke (`tests/visual_smoke.js`), Service Worker (`sw.js`).

**Spec:** [2026-12-28-surprise-addsub-mix-design.md](file:///h:/My%20Drive/ragnamath/docs/superpowers/specs/2026-12-28-surprise-addsub-mix-design.md)

## Global Constraints
- Vanilla HTML/CSS/JS only, zero build step, `sw.js` `CORE_PRECACHE < 3 MB` (bump `starlight-meadows-v35` → `starlight-meadows-v36`).
- Develop on a feature branch (`feat/surprise-addsub-mix`); never commit unverified work directly to `main`.
- Preserve all existing v1–v7 child saves, coins, stars, cards, and sibling slots via forward migration `v7 → v8` in `js/storage.js`.
- Keep `MathEngine.generateSessionProblem(m)` strictly pure `×M` (Signpost clues & existing unit tests unaffected).
- Every generated `+` / `−` question must include the exact answer in unique `choices`, stay within the biome cap (`20/30/50/70/100`), and never produce negative subtraction (`answer >= 0`).
- Maintain `0 issue(s)` in `node tests/visual_smoke.js` across `1280×720`, `844×390`, and `390×844`, and `0` console/page errors in live Chrome verification.

## Review Focus
1. **v7 → v8 migration preserves `mixAddSub: false` and all existing progress:** Legacy v1–v7 saves default to `mixAddSub: true` across all 3 sibling slots, while an explicit `mixAddSub: false` in a v8 save or JSON import stays `false` (pinned in Task 1).
2. **Pure `×M` & non-negative biome-capped bounds:** `generateSessionProblem(m)` never returns `+`/`−`, and 200+ surprise rolls across Maps 1–5 never exceed `20/30/50/70/100` or produce negative answers (pinned in Task 1).
3. **Golden Wanted & Boss Final Round protection:** Even with `mixAddSub: true` and `rng = () => 0`, Golden Wanted critters stay on their targeted weak `×` fact and Boss Final Round stays on the core table/mode (pinned in Task 2).
4. **HEAL & Bonus Chest mode alignment:** In dedicated `add`, `sub`, `divide`, or Co-op `Pick My Own` runs, HEAL and Bonus Chest generate matching-mode problems rather than leaking `×` (pinned in Task 2).
5. **Paused battle stability & safe styled prompt rendering:** Resuming a paused surprise `+`/`−` battle restores the exact paused problem, and styled operator HTML escapes operands safely without wrapping/overflowing `#mathBar` at `844×390` (pinned in Task 3).

---

### Task 1: Save Schema v8 (`mixAddSub` per profile) & Math Engine Adventure Generator

**Files:**
- Modify: [js/storage.js](file:///h:/My%20Drive/ragnamath/js/storage.js#L12-L70), [js/storage.js](file:///h:/My%20Drive/ragnamath/js/storage.js#L310-L321), [js/storage.js](file:///h:/My%20Drive/ragnamath/js/storage.js#L515-L535)
- Modify: [js/mathEngine.js](file:///h:/My%20Drive/ragnamath/js/mathEngine.js#L70-L155), [js/mathEngine.js](file:///h:/My%20Drive/ragnamath/js/mathEngine.js#L880-L905), [js/mathEngine.js](file:///h:/My%20Drive/ragnamath/js/mathEngine.js#L1065-L1159)
- Test: [tests/verify_v2_logic.js](file:///h:/My%20Drive/ragnamath/tests/verify_v2_logic.js)

**Interfaces:**
- Consumes: `window.StarlightBiomes.getBiome(biomeId)` (`.order` `1..5`), existing `generateAddSubProblem`, `generateDivisionProblem`, `generateSessionProblem`, `StarlightStorage.updateMath`.
- Produces:
  - `StarlightStorage.SCHEMA_VERSION === 8` with `save.math.sessions.mixAddSub` (`boolean`, default `true`) and `MIGRATIONS[7]` (`v7 → v8`).
  - `StarlightMath.BIOME_MIX_ADDSUB_LEVELS` (`{ 1: 4, 2: 5, 3: 7, 4: 8, 5: 10 }` → caps `20, 30, 50, 70, 100`).
  - `StarlightMath.getMixAddSub() -> boolean` and `StarlightMath.setMixAddSub(flag: boolean) -> boolean` (persisted per profile via `saveState()`).
  - `StarlightMath.getMixAddSubLevelForBiome(biomeId: string) -> number` (`4, 5, 7, 8, or 10`).
  - `StarlightMath.generateAdventureProblem(opts?: { questMode?, multiplier?, biomeId?, allowMix?, mixChance?, rng? }) -> Problem` (sets `isMixSurprise: true` only when a surprise `+`/`−` roll fires in `multiply`/`divide` mode).

- [ ] **Step 1: Create feature branch and commit approved design spec + plan**

Run: `git checkout -b feat/surprise-addsub-mix`

- [ ] **Step 2: Write failing tests in `tests/verify_v2_logic.js`**

Update existing schema version assertions (`7 → 8` where latest `SCHEMA_VERSION` is checked, keeping legacy migration tests intact) and add a new test block `Surprise + / - in Adventures: Schema v8 migration, biome caps & generateAdventureProblem` asserting:
- `S.SCHEMA_VERSION === 8`, fresh save has `math.sessions.mixAddSub === true`.
- Migrating a v7 save across all 3 profile slots upgrades to `schemaVersion === 8`, preserves coins/stars/cards/`unlockAll`, and defaults `mixAddSub` to `true`; importing a v8 save with `mixAddSub: false` keeps `mixAddSub === false`.
- `getMixAddSubLevelForBiome` returns `4` (`≤20`), `5` (`≤30`), `7` (`≤50`), `8` (`≤70`), `10` (`≤100`) for `windmill_meadow`, `arctic_pairs`, `mushroom_forest`, `crystal_cave`, `dragon_castle`, and defaults to `4` for unknown biome IDs.
- With `mixAddSub: true` and `rng: () => 0`, `generateAdventureProblem({ questMode: 'multiply', multiplier: 1, biomeId: 'windmill_meadow', allowMix: true, rng: () => 0 })` returns `op` in `['+', '−']`, `isMixSurprise === true`, `answer >= 0`, `answer <= 20`, exact answer in unique `choices`, and valid `hint`.
- Over 200 samples per biome (`Maps 1–5`, `mixChance: 1`), every `+`/`−` problem stays within `20/30/50/70/100` (`a <= cap`, `answer >= 0`, `answer <= cap`) and hits both `+` and `−`.
- With `setMixAddSub(false)` OR `allowMix: false`, `generateAdventureProblem` never returns `isMixSurprise` and stays strictly `×` / `÷`.
- `generateAdventureProblem({ questMode: 'add', multiplier: 2, biomeId: 'dragon_castle' })` returns pure `+` (`isMixSurprise` falsy, `answer <= 12`), and `'sub'` returns pure `−` (`answer >= 0`).
- `generateSessionProblem(1)` remains strictly `op === '×'` even when `mixAddSub === true`.

- [ ] **Step 3: Run logic tests to verify new test fails**

Run: `node tests/verify_v2_logic.js`
Expected: FAIL (`SCHEMA_VERSION` mismatch / `generateAdventureProblem is not a function`).

- [ ] **Step 4: Implement Schema v8 in `js/storage.js` and `generateAdventureProblem` in `js/mathEngine.js`**

In [js/storage.js](file:///h:/My%20Drive/ragnamath/js/storage.js):
- Bump `SCHEMA_VERSION = 8`.
- Add `mixAddSub: true` to `createDefaultSave().math.sessions`.
- In `sanitizeSave`: `base.math.sessions.mixAddSub = typeof raw.math.sessions.mixAddSub === 'boolean' ? raw.math.sessions.mixAddSub : true;`.
- Add `MIGRATIONS[7]` setting `next.math.sessions.mixAddSub = true` (if not already boolean) and `next.schemaVersion = 8`.

In [js/mathEngine.js](file:///h:/My%20Drive/ragnamath/js/mathEngine.js):
- Add `mixAddSub: true` to `sessionProgress` default, `loadState()`, `resetMastery()`, and `getSessionProgress()`.
- Add `BIOME_MIX_ADDSUB_LEVELS = { 1: 4, 2: 5, 3: 7, 4: 8, 5: 10 }`.
- Implement `getMixAddSub()`, `setMixAddSub(flag)`, `getMixAddSubLevelForBiome(biomeId)`, and `generateAdventureProblem(opts)`.
  - For surprise `+`/`−` roll (`rng() < mixChance`): pick `'add'` vs `'sub'` using `rng() < 0.5` (use a second `rng()` call or `Math.random()` if caller passed a constant `rng` — use `const opRoll = opts && typeof opts.opRng === 'function' ? opts.opRng() : Math.random();` so `rng: () => 0` triggers the mix reliably while still exercising both `+` and `−` over repeated rolls!), call `generateAddSubProblem(subMode, level)`, and return `Object.assign({}, prob, { isMixSurprise: true })`.
  - Avoid repeating `recentPromptKeys` (up to 4 tries, pushing to `recentPromptKeys` max 5).
- Export `BIOME_MIX_ADDSUB_LEVELS`, `getMixAddSub`, `setMixAddSub`, `getMixAddSubLevelForBiome`, `generateAdventureProblem`.

- [ ] **Step 5: Run tests to verify Task 1 passes**

Run: `node --check js/storage.js; node --check js/mathEngine.js; node tests/verify_v2_logic.js`
Expected: `0` syntax errors, all logic tests PASS.

- [ ] **Step 6: Commit Task 1**

```powershell
git add docs/superpowers/specs/2026-12-28-surprise-addsub-mix-design.md docs/superpowers/plans/2026-12-28-surprise-addsub-mix.md js/storage.js js/mathEngine.js tests/verify_v2_logic.js
git commit -m "feat: add Schema v8 mixAddSub setting and adventure +/− generator"
```

---

### Task 2: Wire Monster Battles, Boss Rounds, HEAL & Bonus Chest in `js/main.js`

**Files:**
- Modify: [js/main.js](file:///h:/My%20Drive/ragnamath/js/main.js#L185-L245), [js/main.js](file:///h:/My%20Drive/ragnamath/js/main.js#L312-L366)
- Test: [tests/verify_v2_logic.js](file:///h:/My%20Drive/ragnamath/tests/verify_v2_logic.js)

**Interfaces:**
- Consumes: `MathEngine.generateAdventureProblem({ questMode, multiplier, biomeId, allowMix })` from Task 1, `StarlightCoop.getEffectiveMathConfig()`.
- Produces:
  - `openMonsterEncounter`: uses `generateAdventureProblem` for non-Golden-Wanted encounters with `allowMix: !isBossFinal`; adjusts `stepText` / `badgeText` cleanly when `problem.isMixSurprise` is true; preserves `monster.pausedProblem` on `✕ Pause` + resume.
  - `triggerHeal` & `triggerChestLock`: generate their problem via `generateAdventureProblem` using active mission / Co-op `questMode`, `multiplier`, and `biomeId` (`allowMix: true`).

- [ ] **Step 1: Write failing source/behavior test in `tests/verify_v2_logic.js`**

Add assertions to `tests/verify_v2_logic.js` verifying:
- `js/main.js` uses `MathEngine.generateAdventureProblem` in `openMonsterEncounter`, `triggerHeal`, and `triggerChestLock` (no bare `MathEngine.generateProblem()` fallback in `triggerChestLock` or missing `problem` in `triggerHeal`).
- `openMonsterEncounter` passes `allowMix: !isBossFinal` (keeping Golden Wanted on `generateFactProblem` and Boss Final Round on core table).
- `triggerHeal` passes a generated `problem` to `UI.openMathChallenge` matching active `questMode`/`multiplier`/`biomeId` (and Co-op `getEffectiveMathConfig()` when active).

- [ ] **Step 2: Run logic tests to verify new assertions fail**

Run: `node tests/verify_v2_logic.js`
Expected: FAIL on the new `js/main.js` wiring assertions.

- [ ] **Step 3: Update `openMonsterEncounter`, `triggerHeal`, and `triggerChestLock` in `js/main.js`**

- Add a small local helper `getActiveMathContext()` in `js/main.js` returning `{ questMode, multiplier, biomeId }` (checking `StarlightCoop.getEffectiveMathConfig()` first, falling back to `gameState.mission`).
- In `openMonsterEncounter`:
  - Compute `bossMaxP`, `bossPh`, `isBossFinal` before generating `problem`.
  - When not `reusePaused` and not `isGoldenWanted`, call `MathEngine.generateAdventureProblem({ questMode: qMode, multiplier: mult, biomeId: gameState.biomeId, allowMix: !isBossFinal })`.
  - When `problem.isMixSurprise` is true, set a clear `stepText` (`✨ Surprise ${problem.op === '+' ? 'Addition (+)' : 'Subtraction (−)'} Spell! Watch the sign and charge a 1–3 Hit Star Finisher!`).
- In `triggerHeal`:
  - Generate `healProblem` via `MathEngine.generateAdventureProblem({ questMode, multiplier, biomeId, allowMix: true })` and pass `problem: healProblem` to `UI.openMathChallenge`.
- In `triggerChestLock`:
  - Generate `chestProblem` via `gameState.chestPausedProblem || MathEngine.generateAdventureProblem({ questMode, multiplier, biomeId, allowMix: true })`.

- [ ] **Step 4: Run tests to verify Task 2 passes**

Run: `node --check js/main.js; node tests/verify_v2_logic.js`
Expected: `0` syntax errors, all logic tests PASS.

- [ ] **Step 5: Commit Task 2**

```powershell
git add js/main.js tests/verify_v2_logic.js
git commit -m "feat: wire adventure +/− mix into battles, Boss rounds, Heal & Chest"
```

---

### Task 3: Color-Coded Operator Sign, Surprise Cue & Settings Toggle

**Files:**
- Modify: [index.html](file:///h:/My%20Drive/ragnamath/index.html#L780-L805)
- Modify: [css/style.css](file:///h:/My%20Drive/ragnamath/css/style.css#L178-L195)
- Modify: [js/ui.js](file:///h:/My%20Drive/ragnamath/js/ui.js#L340-L355)
- Modify: [js/uiModals.js](file:///h:/My%20Drive/ragnamath/js/uiModals.js#L315-L345), [js/uiModals.js](file:///h:/My%20Drive/ragnamath/js/uiModals.js#L1175-L1190), [js/uiModals.js](file:///h:/My%20Drive/ragnamath/js/uiModals.js#L1365-L1390), [js/uiModals.js](file:///h:/My%20Drive/ragnamath/js/uiModals.js#L2505-L2590)
- Test: [tests/verify_v2_logic.js](file:///h:/My%20Drive/ragnamath/tests/verify_v2_logic.js)

**Interfaces:**
- Consumes: `MathEngine.getMixAddSub()`, `MathEngine.setMixAddSub(flag)`, `problem.isMixSurprise`, `problem.op`.
- Produces:
  - `#settingsMixAddSubToggle` checkbox in Settings (`index.html`, cached in `js/ui.js`, synced in `openSettings` + `Storage.subscribe` in `js/uiModals.js`).
  - Save Backup heading updated to `💾 Save Backup & Transfer (v8)`.
  - `renderStyledMathPrompt(el, problem)` in `js/uiModals.js` (DOM-safe `textContent` / `createElement` — zero raw `innerHTML` injection!) wrapping `+`, `−`, `×`, `÷` in `<span class="math-op math-op-add|sub|mul|div">`.
  - `.math-op` / `.math-op-add` / `.math-op-sub` / `.math-op-mul` / `.math-op-div` styles in `css/style.css` with crisp storybook contrast on desktop & mobile landscape (`844×390`).

- [ ] **Step 1: Write failing tests in `tests/verify_v2_logic.js`**

Add assertions checking:
- `index.html` contains `id="settingsMixAddSubToggle"` and `Save Backup & Transfer (v8)`.
- `css/style.css` defines `.math-op-add` and `.math-op-sub`.
- `js/uiModals.js` renders styled operator spans safely (`renderStyledMathPrompt`) and handles `problem.isMixSurprise` in `#mathSubHintLine` and syncs `#settingsMixAddSubToggle` with `MathEngine.getMixAddSub()` / `setMixAddSub()`.

- [ ] **Step 2: Run logic tests to verify new assertions fail**

Run: `node tests/verify_v2_logic.js`
Expected: FAIL on the new UI assertions.

- [ ] **Step 3: Implement Settings toggle, `(v8)` label, and styled operator prompt**

- In [index.html](file:///h:/My%20Drive/ragnamath/index.html):
  - Add checkbox row inside `.settings-toggles` right after `#settingsVoiceRow`:
    ```html
    <label class="toggle-row">
    <span>➕➖ Surprise + / − in Adventures</span>
    <input type="checkbox" id="settingsMixAddSubToggle" checked />
    </label>
    ```
  - Update `Save Backup &amp; Transfer (v7)` → `Save Backup &amp; Transfer (v8)`.
- In [css/style.css](file:///h:/My%20Drive/ragnamath/css/style.css):
  - Add compact, high-contrast inline badge styles for `.math-op` (`display: inline-block; padding: 0 5px; border-radius: 8px; line-height: 1.08; margin: 0 2px; border: 2px solid #4c2b1a;`) with distinct storybook colors:
    - `.math-op-add`: `#d8ffd4` bg, `#146b24` text (warm green)
    - `.math-op-sub`: `#ffe0d1` bg, `#b53214` text (bright coral-orange)
    - `.math-op-mul`: `#fff0b3` bg, `#7a4300` text (golden amber)
    - `.math-op-div`: `#d6f3ff` bg, `#0b588a` text (sky blue)
- In [js/ui.js](file:///h:/My%20Drive/ragnamath/js/ui.js):
  - Cache `settingsMixAddSubToggle: document.getElementById('settingsMixAddSubToggle')`.
- In [js/uiModals.js](file:///h:/My%20Drive/ragnamath/js/uiModals.js):
  - Add `renderStyledMathPrompt(el, problem)` using `document.createTextNode` + `document.createElement('span')` (safe against HTML injection, falls back cleanly to `el.textContent = problem.prompt` if `a`/`b`/`op` missing). Use it in `openMathChallenge` and `nextPracticeQuestion`.
  - In `openMathChallenge`, when `problem.isMixSurprise` is true, ensure `#mathSubHintLine` visibly announces `✨ Surprise + / − Spell!` (combining cleanly with `opts.subHintText` if provided).
  - In `openSettings` and `Storage.subscribe`, sync `els.settingsMixAddSubToggle.checked = MathEngine.getMixAddSub ? MathEngine.getMixAddSub() : true`.
  - In `bindEvents`, wire `change` listener on `els.settingsMixAddSubToggle` calling `MathEngine.setMixAddSub(els.settingsMixAddSubToggle.checked)` + friendly toast (`➕➖ Surprise + / − in Adventures ON` / `✖️ Pure Table Mode ON (Surprise + / − OFF)`).

- [ ] **Step 4: Run tests to verify Task 3 passes**

Run: `node --check js/ui.js; node --check js/uiModals.js; node tests/verify_v2_logic.js`
Expected: `0` syntax errors, all logic tests PASS.

- [ ] **Step 5: Commit Task 3**

```powershell
git add index.html css/style.css js/ui.js js/uiModals.js tests/verify_v2_logic.js
git commit -m "feat: add styled +/− operator cues and Settings toggle"
```

---

### Task 4: PWA Cache Bump (`v36`), Visual Smoke, Live Browser Walkthrough & `HANDOFF.md`

**Files:**
- Modify: [sw.js](file:///h:/My%20Drive/ragnamath/sw.js#L8)
- Modify: [HANDOFF.md](file:///h:/My%20Drive/ragnamath/HANDOFF.md)

- [ ] **Step 1: Bump `CACHE_NAME` in `sw.js`**

```diff
-const CACHE_NAME = 'starlight-meadows-v35';
+const CACHE_NAME = 'starlight-meadows-v36';
```

- [ ] **Step 2: Run full syntax, logic, and visual smoke verification**

Run:
- `node --check` on `js/storage.js`, `js/mathEngine.js`, `js/main.js`, `js/ui.js`, `js/uiModals.js`, `sw.js`
- `node tests/verify_v2_logic.js` (Expected: `64+ passed, 0 failed`)
- `node tests/visual_smoke.js` (Expected: `30 screenshots captured, 0 issue(s)`)

- [ ] **Step 3: Perform live headless Chrome walkthrough at `1280×720` and `844×390`**

Verify in a real browser session (`0` console errors, `0` page exceptions):
1. Settings modal shows `➕➖ Surprise + / − in Adventures` checked by default, aligned with other toggles, and `Save Backup & Transfer (v8)`.
2. Triggering a surprise `+` / `−` encounter on Map 1 (`×1`) renders `.math-op-add` / `.math-op-sub` cleanly with zero overlap at `1280×720` and `844×390`, answering charges 1–3 HIT milestones properly, and `✕ Pause` + resume restores the exact same surprise question.
3. Turning the Settings toggle OFF keeps Map 1 encounters strictly `×1` and persists across profile switching.
4. Triggering `HEAL` during pure `Addition Lv 1` produces a `+` question (not `×`).

- [ ] **Step 4: Update `HANDOFF.md` and commit**

Update top summary header (`feat/surprise-addsub-mix`, `starlight-meadows-v36`, `schemaVersion: 8`, exact test counts) and add concise notes on the Surprise `+ / −` feature and Heal/Chest alignment fix. Keep `HANDOFF.md < 200` lines.

```powershell
git add sw.js HANDOFF.md
git commit -m "chore: bump sw.js to v36 and update HANDOFF.md"
```
