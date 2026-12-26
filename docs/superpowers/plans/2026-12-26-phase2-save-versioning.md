# Phase 2 Save Versioning & Export/Import Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a single schema-versioned `localStorage` save engine (`js/storage.js`) with legacy migration, hero + math persistence, `.json` + copy-paste export/import, and two-tap reset confirmation in Settings.

**Architecture:** Introduce `window.StarlightStorage` in `js/storage.js` (loaded before `js/mathEngine.js`) as the single source of truth for versioned persistence (`starlight_save_v1`, `schemaVersion: 1`). `StarlightMath` and hero state (`entities.js` / `main.js`) hydrate from and persist to `StarlightStorage`, while `#settingsModal` (`index.html`, `css/style.css`, `js/ui.js`) exposes `.json` file download/upload, copy-paste save code transfer, and two-tap reset confirmation.

**Architecture Diagram:**

```mermaid
graph TD
    LS["localStorage (starlight_save_v1 + legacy keys)"]
    ST["js/storage.js (StarlightStorage)"]
    ME["js/mathEngine.js (StarlightMath)"]
    EN["js/entities.js + js/main.js (Hero State)"]
    UI["js/ui.js + index.html (#settingsModal Export/Import/Reset)"]

    LS <--> ST
    ST <--> ME
    ST <--> EN
    UI --> ST
    ST -. "subscribe() on import/reset" .-> ME
    ST -. "subscribe() on import/reset" .-> EN
```

**Tech Stack:** Vanilla HTML5, CSS3, ES6+ IIFE modules (`window.Starlight*`), Node.js `vm` logic test harness (`tests/verify_v2_logic.js`).

**Spec:** [2026-12-26-phase2-save-versioning-design.md](file:///c:/Users/PME%20PC58/Desktop/BaiduSyncdisk/ragnamath/docs/superpowers/specs/2026-12-26-phase2-save-versioning-design.md)

## Global Constraints

- Vanilla HTML/CSS/JS only; no build step, no external libraries.
- Initial asset load remains `<2MB` (no new image assets).
- Storage key: `'starlight_save_v1'`, `SCHEMA_VERSION = 1`; legacy keys: `'starlight_math_mastery_v1'`, `'starlight_session_progress_v2'`.
- All `localStorage` access wrapped in `try/catch` (must never throw when storage is disabled or full).
- Non-punishing, kid-friendly UX: bad imports never overwrite an existing save; Reset requires two taps.
- Existing tests in `tests/verify_v2_logic.js` must remain passing (including when `js/mathEngine.js` is loaded without `js/storage.js`).

## Review Focus

- **Reset resurrection bug:** After `resetSave()`, reloading the page must NOT re-migrate old data from legacy keys (`starlight_math_mastery_v1` / `starlight_session_progress_v2`) — `resetSave()` must remove legacy keys too. (Pinned in Task 1)
- **Future schema version import:** Importing JSON with `schemaVersion: 99` must return `{ ok: false, error }` and leave the existing save untouched. (Pinned in Task 1)
- **Corrupted / partial / negative-value payloads:** Importing malformed JSON, `{}` (unrecognized object), or negative/NaN numbers (`coins: -50`, `activeSession: 99`, `starsBySession: { 1: 9 }`) must either reject cleanly (malformed/unrecognized) or clamp/sanitize safely. (Pinned in Task 1)
- **Quota / disabled `localStorage`:** When `localStorage.setItem` or `getItem` throws, `StarlightStorage` must continue working in memory without crashing. (Pinned in Task 1)
- **Live state sync after Import / Reset:** Importing a save or confirming Reset must immediately update both `StarlightMath` and the active `gameState.hero` (coins, starCards, level, xp, session) rather than waiting for a page refresh. (Pinned in Task 2 & Task 3)

---

### Task 1: Versioned Save Engine (`js/storage.js`)

**Files:**
- Create: `js/storage.js`
- Modify: `index.html:360-375` (load `js/storage.js` before `js/mathEngine.js`)
- Test: `tests/verify_v2_logic.js`

**Interfaces:**
- Consumes: `window.localStorage` (optional/fallible)
- Produces: `window.StarlightStorage` with:
  - Constants: `STORAGE_KEY = 'starlight_save_v1'`, `LEGACY_MASTERY_KEY = 'starlight_math_mastery_v1'`, `LEGACY_SESSION_KEY = 'starlight_session_progress_v2'`, `SCHEMA_VERSION = 1`
  - `createDefaultSave() -> SaveV1`
  - `loadSave() -> SaveV1`
  - `getSave() -> SaveV1`
  - `saveNow() -> boolean`
  - `updateHero(patch: Partial<HeroSave>) -> HeroSave`
  - `updateMath(patch: { mastery?: object, sessions?: object }) -> MathSave`
  - `updateSection(section: 'collection' | 'shop' | 'daily', patchOrFn) -> object`
  - `exportSaveString() -> string`
  - `validateAndMigrateImport(jsonText: string) -> { ok: true, save: SaveV1 } | { ok: false, error: string }`
  - `importSaveString(jsonText: string) -> { ok: true, save: SaveV1 } | { ok: false, error: string }`
  - `resetSave() -> SaveV1`
  - `subscribe(listener: (save: SaveV1, reason: 'import' | 'reset') => void) -> () => void`

- [ ] **Step 1: Write failing tests for `StarlightStorage` in `tests/verify_v2_logic.js`**

Add a `Storage Versioning` test block covering:
1. Default save has `schemaVersion === 1`, `hero` (`level: 1, xp: 0, xpNext: 100, coins: 0, starCards: 0`), `math.sessions` (`activeSession: 1, unlockedMax: 1, unlockAll: false, starsBySession: {}`), `collection`, `shop`, and `daily`.
2. Legacy migration: seeding `localStorage` with `starlight_math_mastery_v1` (`{ x2: { correct: 8, misses: 1, stars: 2 } }`) and `starlight_session_progress_v2` (`{ activeSession: 3, unlockedMax: 4, unlockAll: false, starsBySession: { 1: 3, 2: 2 } }`) migrates into `starlight_save_v1` with `schemaVersion === 1` and preserves all mastery + session stars.
3. Export/Import round-trip: `updateHero({ coins: 75, starCards: 4, level: 3, xp: 40, xpNext: 182 })`, `exportSaveString()`, `resetSave()`, then `importSaveString(exported)` restores `coins === 75`, `level === 3`, and notifies `subscribe` listener with reason `'import'`.
4. Invalid/future/corrupted imports: `importSaveString('{bad')`, `importSaveString('{}')`, and `importSaveString(JSON.stringify({ schemaVersion: 99 }))` all return `ok === false` with a non-empty `error`, and leave `coins === 75` intact.
5. Sanitization on import: negative/out-of-range values (`coins: -20`, `level: 0`, `activeSession: 99`, `starsBySession: { 1: 8 }`) clamp safely (`coins === 0`, `level === 1`, `activeSession === 10`, `starsBySession[1] === 3`).
6. Reset removes legacy keys: calling `resetSave()` removes `starlight_math_mastery_v1` and `starlight_session_progress_v2`, so a fresh `loadSave()` stays at default (`unlockedMax === 1`, `coins === 0`).
7. Throwing `localStorage`: when `getItem`/`setItem` throw, `loadSave()`, `updateHero({ coins: 10 })`, and `saveNow()` do not throw and keep `getSave().hero.coins === 10`.

- [ ] **Step 2: Run tests to verify RED**

Run: `node tests/verify_v2_logic.js`
Expected: FAIL because `js/storage.js` does not exist yet.

- [ ] **Step 3: Implement `js/storage.js` and add `<script src="js/storage.js"></script>` in `index.html`**

Create `js/storage.js` implementing `window.StarlightStorage` with:
- `MIGRATIONS` map (supporting `0 -> 1` for legacy payloads and ready for `1 -> 2` later).
- `sanitizeSave(raw)` clamping all numeric/enum fields and filling default `hero`, `math`, `collection`, `shop`, `daily` sections.
- Non-destructive legacy detection on first load; full legacy + primary cleanup in `resetSave()`.
- Subscriber notification on `importSaveString` (success) and `resetSave()`.

Add `<script src="js/storage.js"></script>` right before `<script src="js/mathEngine.js"></script>` in [index.html](file:///c:/Users/PME%20PC58/Desktop/BaiduSyncdisk/ragnamath/index.html#L365-L374).

- [ ] **Step 4: Run tests and syntax check to verify GREEN**

Run: `node tests/verify_v2_logic.js` and `node --check js/storage.js`
Expected: All tests PASS (`11 passed, 0 failed`), `exit 0`.

- [ ] **Step 5: Commit Task 1**

```bash
git add js/storage.js index.html tests/verify_v2_logic.js
git commit -m "feat: add versioned StarlightStorage save engine with legacy migration"
```

---

### Task 2: Wire `StarlightMath` and Hero Progress Persistence (`js/mathEngine.js`, `js/entities.js`, `js/main.js`)

**Files:**
- Modify: `js/mathEngine.js:1-125,215-245,500-546`
- Modify: `js/entities.js:33-65,320-335,695-740,1285-1310`
- Modify: `js/main.js:45-70,380-463`
- Test: `tests/verify_v2_logic.js`

**Interfaces:**
- Consumes: `window.StarlightStorage` (`getSave`, `updateHero`, `updateMath`, `subscribe`, `resetSave`)
- Produces:
  - `StarlightMath.reloadFromStorage() -> void`
  - `StarlightEntities.syncHeroToStorage(state) -> void`
  - `StarlightEntities.applySavedHero(state) -> void`
  - `window.__STARLIGHT__.storage` reference for debugging

- [ ] **Step 1: Write failing integration tests in `tests/verify_v2_logic.js`**

Add a `Hero & Math Storage Integration` test verifying:
1. Loading `js/storage.js`, `js/mathEngine.js`, `js/world.js`, `js/missions.js`, `js/entities.js` into one sandbox:
   - `MathEngine.completeSession(1, 0)` persists stars to `StarlightStorage.getSave().math.sessions.starsBySession[1] === 3`.
   - Creating a game state, adding `coins`, `starCards`, and calling `awardXp` / `syncHeroToStorage(state)` persists `hero.coins`, `hero.starCards`, `hero.level`, `hero.xp`, `hero.xpNext` in `StarlightStorage`.
   - Creating a fresh `Entities.createGameState(2)` hydrates those persisted `coins`, `starCards`, `level`, `xp`, `xpNext`, and scaled `maxHp`/`hp` automatically.
   - Calling `StarlightStorage.importSaveString(modifiedJson)` automatically refreshes `MathEngine.getSessionProgress()` via subscription (no manual reload needed).

- [ ] **Step 2: Run tests to verify RED**

Run: `node tests/verify_v2_logic.js`
Expected: FAIL because `mathEngine.js` and `entities.js` are not wired to `StarlightStorage` yet.

- [ ] **Step 3: Wire `js/mathEngine.js`, `js/entities.js`, and `js/main.js`**

1. In `js/mathEngine.js`:
   - If `window.StarlightStorage` is present, read `mastery` and `sessionProgress` from `StarlightStorage.getSave().math` and write changes via `StarlightStorage.updateMath({ mastery, sessions: sessionProgress })`.
   - Keep direct `localStorage` fallback when `window.StarlightStorage` is absent so standalone `mathEngine.js` tests keep passing unchanged.
   - Expose `reloadFromStorage()` and auto-subscribe to `StarlightStorage.subscribe(...)`.
   - In `resetMastery()`, clear in-memory `mastery`/`sessionProgress` and persist via `StarlightStorage.updateMath(...)` (full reset including hero/coins is triggered via `StarlightStorage.resetSave()`).
2. In `js/entities.js`:
   - Add `applySavedHero(state)` (called inside `createGameState` when `window.StarlightStorage` exists) to hydrate `level`, `xp`, `xpNext`, `coins`, `starCards`, and `maxHp = 120 + (level - 1) * 20`, `hp = maxHp`.
   - Add `syncHeroToStorage(state)` to write `{ level, xp, xpNext, coins, starCards }` via `StarlightStorage.updateHero(...)`.
   - Call `syncHeroToStorage(state)` whenever hero currency/XP changes (coin/starCard loot pickup, `awardXp`, boss shield break bonus coins, chest reward, and Spellbook practice coin reward in `js/ui.js`).
3. In `js/main.js`:
   - In `startSession(multiplier)`, persist current hero stats first if `gameState` exists (not on reset), then `createGameState(multiplier)` hydrates cleanly from `StarlightStorage`.
   - Subscribe to `StarlightStorage.subscribe((save, reason) => ...)` so any import or reset immediately restarts on `save.math.sessions.activeSession` with hydrated hero stats.
   - Expose `storage: window.StarlightStorage` on `window.__STARLIGHT__`.

- [ ] **Step 4: Run tests and syntax checks to verify GREEN**

Run: `node tests/verify_v2_logic.js` and `node --check` on all `js/*.js`
Expected: All tests PASS (`12 passed, 0 failed`), `0` syntax errors.

- [ ] **Step 5: Commit Task 2**

```bash
git add js/mathEngine.js js/entities.js js/ui.js js/main.js tests/verify_v2_logic.js
git commit -m "feat: persist hero stats and math progress through StarlightStorage"
```

---

### Task 3: Settings Export/Import & Two-Tap Reset UI (`index.html`, `css/style.css`, `js/ui.js`)

**Files:**
- Modify: `index.html:337-363`
- Modify: `css/style.css:1724-1820`
- Modify: `js/ui.js:135-150,705-725,1045-1075`

**Interfaces:**
- Consumes: `window.StarlightStorage` (`exportSaveString`, `importSaveString`, `resetSave`, `SCHEMA_VERSION`)
- Produces: Settings modal UI controls:
  - `#exportSaveFileBtn` (downloads `starlight-meadows-save-v1-YYYY-MM-DD.json`)
  - `#importSaveFileBtn` + hidden `#importSaveFileInput` (`accept=".json,application/json"`)
  - `#saveCodeInput` (`<textarea>`) + `#copySaveCodeBtn` + `#importSaveCodeBtn`
  - `#saveStatusText` (inline status message with `.is-ok` / `.is-error`)
  - `#resetProgressBtn` two-tap confirmation (`data-confirm="true"` with 4s timeout, cleared on `closeSettings()`)

- [ ] **Step 1: Add Save Backup & Transfer markup to `#settingsModal` in `index.html`**

Inside `.settings-shell`, between `.settings-toggles` and `.settings-footer`, add a `.settings-backup` section with:
- Section heading `💾 Save Backup & Transfer (v1)`
- File row: `Download .json` (`#exportSaveFileBtn`), `Load .json` (`#importSaveFileBtn`), hidden `<input type="file" id="importSaveFileInput" accept=".json,application/json" hidden />`
- Text transfer row: `<textarea id="saveCodeInput" rows="2" placeholder="Paste save code here to import, or tap Copy Code…"></textarea>` with `Copy Code` (`#copySaveCodeBtn`) and `Import Code` (`#importSaveCodeBtn`)
- Status line: `<p id="saveStatusText" class="save-status-text" aria-live="polite"></p>`

- [ ] **Step 2: Style `.settings-backup` cleanly in `css/style.css` (desktop + short phone landscape)**

Ensure `.settings-shell` scrolls smoothly (`max-height: 90vh; overflow-y: auto;`) on short phone viewports (`844×390`) without clipping the footer buttons, and add compact, warm wooden/parchment styling for `.settings-backup`, `.backup-btn-row`, `.save-code-input`, `.save-status-text`, and `#resetProgressBtn.confirm-armed`.

- [ ] **Step 3: Wire Export, Import, Copy, and Two-Tap Reset in `js/ui.js`**

- Cache the new elements in `cacheDom()`.
- On `openSettings()`: clear `#saveStatusText`, populate `#saveCodeInput.value = ''`, and disarm `#resetProgressBtn` (reset label to `'Reset Progress & Stars'`, clear confirm timer).
- On `closeSettings()`: disarm `#resetProgressBtn` and clear timer.
- `#exportSaveFileBtn`: build Blob from `StarlightStorage.exportSaveString()`, trigger `<a download="starlight-meadows-save-v1-YYYY-MM-DD.json">`, show green status `'✅ Save file downloaded!'`.
- `#copySaveCodeBtn`: put `StarlightStorage.exportSaveString()` into `#saveCodeInput`, try `navigator.clipboard.writeText(...)` with `select()` + `document.execCommand('copy')` fallback, show green status `'📋 Save code copied! Paste it on another device.'`.
- `#importSaveFileBtn` / `#importSaveFileInput`: read selected file with `FileReader.readAsText`, pass to `StarlightStorage.importSaveString(text)`, show green status + toast on success or orange error message on failure, reset `input.value = ''`.
- `#importSaveCodeBtn`: pass `#saveCodeInput.value.trim()` to `StarlightStorage.importSaveString(...)`, show friendly feedback without clearing good save on error.
- `#resetProgressBtn`:
  - Tap 1: arm button (`confirmArmed = true`, text `'Tap Again to Confirm Reset'`, `.confirm-armed` class, 4000ms timer to revert).
  - Tap 2 (while armed): disarm, call `StarlightStorage.resetSave()` (or `MathEngine.resetMastery()` fallback), close Settings, and show toast `'✨ Progress reset! Back to Session ×1!'`.
- Also call `StarlightEntities.syncHeroToStorage(practiceState.gameState)` in Spellbook practice reward (`js/ui.js:671`) so Spellbook gold coins persist too.

- [ ] **Step 4: Run unit tests, syntax checks, and live browser verification (Desktop `1280×720` + Phone `844×390`)**

1. Run `node tests/verify_v2_logic.js` and `node --check` on all `js/*.js`.
2. Start local HTTP server and verify in browser (`1280×720` & `844×390`):
   - Open Settings (`⚙️`), verify clean layout & no clipped footer buttons on phone landscape.
   - Verify Copy Code populates valid v1 JSON, importing bad JSON shows friendly error without wiping state, importing a modified v1 JSON with `coins: 123` immediately updates `#hudCoins` to `123` (and survives page reload!).
   - Verify Reset first tap arms `"Tap Again to Confirm Reset"` without wiping; second tap resets coins to `0` and stars to `0`.
   - Zero console errors.

- [ ] **Step 5: Update `HANDOFF.md` and commit Task 3**

```bash
git add index.html css/style.css js/ui.js HANDOFF.md
git commit -m "feat: add save export/import and two-tap reset confirm in Settings"
```
