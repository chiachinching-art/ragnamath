# Starlight Meadows v2: Guided Multiplier Sessions, Numbered Zones & Lively Movement Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Upgrade Starlight Meadows from a single-screen free-for-all meadow into a ~3× larger zoomed-in scrolling adventure featuring a 10-session multiplier campaign (`×1` through `×10`), 6 numbered meadow zones with Owl Sage gatekeeping + visual hints, and a multi-frame animated Hero run cycle with lively procedural motion across all characters.

**Architecture:** The vanilla HTML5 Canvas/JS architecture adds one focused mission orchestration module ([js/missions.js](file:///c:/Users/PME%20PC58/Desktop/BaiduSyncdisk/ragnamath/js/missions.js)) that owns the 10-session definitions, ordered 5-stage numbered-zone layout, active clue state, and Owl Sage wrong-zone gatekeeping. [js/mathEngine.js](file:///c:/Users/PME%20PC58/Desktop/BaiduSyncdisk/ragnamath/js/mathEngine.js) locks prompts to the active session multiplier (`×M`) and persists session stars/unlocks; [js/world.js](file:///c:/Users/PME%20PC58/Desktop/BaiduSyncdisk/ragnamath/js/world.js) zooms the camera (`~1.95×`/`~2.15×`) with look-ahead and renders numbered signposts/barriers; [js/entities.js](file:///c:/Users/PME%20PC58/Desktop/BaiduSyncdisk/ragnamath/js/entities.js) adds multi-frame Hero running, dust puffs, turn-squish, trails, and stage-driven monster squads; [js/ui.js](file:///c:/Users/PME%20PC58/Desktop/BaiduSyncdisk/ragnamath/js/ui.js) renders the Mission Clue Plaque, Session Selector, Mission Complete modal, and numbered minimap pins.

**Architecture Diagram:**

```mermaid
graph TD
    subgraph "Data & State"
        M[js/mathEngine.js<br/>Session ×M lock & stars]
        MS[js/missions.js<br/>10 Sessions, 6 Zones, Clues & Owl Gatekeeper]
    end
    subgraph "World & Entities"
        A[js/assets.js<br/>+ hero_swordsman_run strip]
        W[js/world.js<br/>2x Camera + Look-Ahead + Signposts]
        E[js/entities.js<br/>Multi-Frame Run, Dust/Trails, Stage Squads]
    end
    subgraph "UI & Loop"
        U[js/ui.js<br/>Clue Plaque, Session Map, Victory Modal, Numbered Minimap]
        L[js/main.js<br/>60fps Loop, Signpost Tap, Session Switching]
    end

    M --> MS
    M --> U
    A --> E
    W --> MS
    W --> E
    MS --> E
    MS --> U
    L --> W
    L --> E
    L --> MS
    L --> U
```

**Tech Stack:** Vanilla HTML5 Canvas, CSS3, ES6 JavaScript (no build step), Node.js (for unit checks & local static server), .NET `System.Drawing` (chroma-key transparency extraction for generated sprite sheet).

**Spec:** [2026-12-26-guided-sessions-and-lively-motion-design.md](file:///c:/Users/PME%20PC58/Desktop/BaiduSyncdisk/ragnamath/docs/superpowers/specs/2026-12-26-guided-sessions-and-lively-motion-design.md)

## Global Constraints

- Zero build step: pure static HTML/CSS/JS running directly via any static HTTP server.
- Zero console errors and zero HTTP 404s on asset load (`assets/`).
- Strictly non-punishing for kids: wrong zone or wrong math answer never kills the hero, never locks progress, and always opens Owl Sage's Visual Hint.
- Main map launches directly into **Session 1 (`×1 Mirror Meadow`)** on first load; during Session `M` (`1..10`), every path clue, combat skill, and chest lock uses multiplier `×M`.
- River Island remains dedicated to the Giant Bounce Mushroom + Bonus Math Chest + Return Pad (all 6 numbered mission zones sit on spacious walkable meadow clearings).
- Existing `assets/` sprites preserve clean alpha transparency; subagents use Gemini Helium when dispatched.

## Review Focus

- **Wrong-zone bounce loop:** Hero walks repeatedly into a locked/wrong numbered signpost; Owl Sage must gently nudge the hero outside the barrier with a short cooldown so the hint card doesn't spam-reopen every frame.
- **Session switching mid-combat / mid-math:** Switching from Session `×1` to `×2` while a math bar, boss fight, or Owl Sage hint is open must cleanly reset active monsters, clues, barriers, and overlays without stale callbacks firing.
- **Multi-frame sprite sheet framing:** Generated 4-frame `hero_swordsman_run.png` frames must be uniformly sliced into 4 clean, centered cells with transparent backgrounds and aligned foot anchors (no jitter or clipped edges).
- **Camera boundary clamping with look-ahead:** At `~1.95×–2.15×` zoom, directional look-ahead near map edges (`x ≈ 0` or `x ≈ 1`) must remain strictly clamped inside `[0, 1]` so no black/green void outside `map_windmill_meadow.jpg` ever appears.
- **Mobile landscape (`844×390`) HUD fit:** Adding the Top-Center Mission Clue Plaque + Stage pips must not collide with the Hero card, Minimap, or `#hintCard` + `#mathBar` stack.

---

### Task 1: Generate 4-Frame Transparent Hero Run Strip & Extend Asset Loader

**Files:**
- Create: `assets/hero_swordsman_run.png`
- Modify: `js/assets.js`

**Interfaces:**
- Consumes: Existing `assets/hero_swordsman.png` visual identity (blue tunic/cape, winged headband with blue gem, sparkling sword, facing right).
- Produces:
  - `StarlightAssets.get('hero_swordsman_run')` -> loaded `HTMLImageElement`
  - `StarlightAssets.getSpriteSheetMeta('hero_swordsman_run')` -> `{ frames: 4, frameWidth, frameHeight, anchor: { cx, footY } }`
  - `StarlightAssets.getWhiteFlash('hero_swordsman_run')` -> matching white silhouette strip canvas

- [ ] **Step 1: Generate 4-frame Hero run-cycle sprite sheet**
  Invoke `image-generator` (with `hero_swordsman.png` style match) to create a horizontal 4-frame cel-shaded chibi Star Knight running sprite sheet facing right on solid `#FF00FF` chroma-key background (4 equal-width columns: stride contact left, mid-air push, stride contact right, mid-air push; consistent scale and baseline across all 4 frames).
- [ ] **Step 2: Chroma-key & normalize frame alignment into `assets/hero_swordsman_run.png`**
  Run a .NET `System.Drawing` script that removes the `#FF00FF` background cleanly, defringes edges, detects the 4 character blobs horizontally, and packs them into an exact `1024×256` (`4 × 256×256` uniform frames) transparent PNG with aligned bottom feet (`footY ≈ 0.90`) and centered horizontal anchors (`cx = 0.5`).
- [ ] **Step 3: Extend `js/assets.js` to load `hero_swordsman_run`**
  Add `hero_swordsman_run` (`exts: ['png', 'webp', 'jpg', 'jpeg']`, `frames: 4`) to `ASSET_MANIFEST`, compute `frameWidth = naturalWidth / frames`, build a proportional white hit-flash canvas (`512×128`), and expose `getSpriteSheetMeta(key)`.
- [ ] **Step 4: Verify sprite dimensions, transparency, and syntax**
  Run PowerShell check confirming `assets/hero_swordsman_run.png` is `1024×256`, `Format32bppArgb`, corner alpha `0`, all 4 quadrants non-empty, and `node --check js/assets.js` exits `0`.

---

### Task 2: Session Multiplier Lock & Campaign Progress in `js/mathEngine.js`

**Files:**
- Modify: `js/mathEngine.js`
- Create (test): `tests/verify_v2_logic.js`

**Interfaces:**
- Consumes: Existing `SPELL_RULES`, `buildChoices`, `buildHintPayload`, `mastery`.
- Produces:
  - `StarlightMath.SESSIONS` — Array of 10 session metadata objects (`multiplier: 1..10`, `ruleId: 'x1'..'x10'`, `title`, `subtitle`, `icon`, `tintColor`)
  - `StarlightMath.getActiveSession()` -> `number` (`1..10`, defaults to `1`)
  - `StarlightMath.setActiveSession(m)` -> `number`
  - `StarlightMath.getSessionProgress()` -> `{ unlockedMax, unlockAll, starsBySession: { [1..10]: 0..3 } }`
  - `StarlightMath.setUnlockAll(flag)` -> `boolean`
  - `StarlightMath.completeSession(m, retries)` -> `{ starsEarned, bestStars, unlockedMax }` (`★★★` for `<=1`, `★★☆` for `2..3`, `★☆☆` for `4+`; always unlocks `Math.min(10, m + 1)`)
  - `StarlightMath.generateSessionProblem(multiplier, forcedOtherFactor?)` -> problem strictly using `×multiplier` (`a === multiplier || b === multiplier`), with visual hint keyed to `x{multiplier}`

- [ ] **Step 1: Write unit assertions in `tests/verify_v2_logic.js` for Session math & stars**
  Assert default active session is `1`, `generateSessionProblem(1)` always has factor `1` and `ruleId === 'x1'`, `generateSessionProblem(3, 4)` returns `answer === 12` with `hint.type === 'x3'`, `completeSession(1, 0)` awards `3` stars and unlocks session `2`, `completeSession(2, 5)` still awards `1` star and unlocks session `3`, and `setUnlockAll(true)` exposes all 10 sessions.
- [ ] **Step 2: Run `node tests/verify_v2_logic.js` and verify it fails**
  Expected: FAIL (missing `SESSIONS` / `generateSessionProblem`).
- [ ] **Step 3: Implement Session campaign config, `generateSessionProblem`, and `localStorage` persistence in `js/mathEngine.js`**
  Preserve existing `generateForRule` for Owl Sage's Spellbook while routing `generateProblem()` (when no forced rule is passed) to `generateSessionProblem(activeSession)`.
- [ ] **Step 4: Run `node tests/verify_v2_logic.js` and verify Task 2 assertions pass**
  Expected: PASS (`0` failures).

---

### Task 3: Guided 5-Stage Mission Engine & Owl Sage Gatekeeper (`js/missions.js`)

**Files:**
- Create: `js/missions.js`
- Modify: `tests/verify_v2_logic.js`

**Interfaces:**
- Consumes: `StarlightMath.SESSIONS`, `StarlightMath.generateSessionProblem`, `StarlightWorld.MISSION_ZONES`
- Produces:
  - `StarlightMissions.createMissionState(multiplier)` -> `{ multiplier, stageIndex: 0..4, totalStages: 5, phase: 'battle' | 'clue' | 'victory', zones: [...6 zones], activeZoneId, activeClue, retries, owlBlock: null, owlCooldown: 0 }`
  - `StarlightMissions.onSquadCleared(mission)` -> transitions `'battle'` → `'clue'` (generating next stage's `×M` clue whose answer equals the next zone's signpost number) or `'victory'` after Stage 5
  - `StarlightMissions.checkHeroZoneEntry(mission, hx, hy)` -> returns `{ event: 'none' | 'unlock' | 'wrong', zone, clue, message }` with anti-spam cooldown when blocked at a wrong zone
  - `StarlightMissions.recordWrongMath(mission)` -> increments `mission.retries`

- [ ] **Step 1: Extend `tests/verify_v2_logic.js` with Mission flow & Owl Gatekeeper tests**
  Assert `createMissionState(1)` produces 6 zones with distinct multiples of `1`, Stage 1 starts in `'battle'` at Zone `A`, `onSquadCleared` produces a clue whose `answer` matches Stage 2's zone number, entering a wrong unvisited zone returns `event: 'wrong'` + increments `retries` + sets cooldown (re-entering immediately returns `'none'` so no spam loop!), entering the matching zone returns `event: 'unlock'` and advances `stageIndex`, and clearing Stage 5 returns `phase === 'victory'`.
- [ ] **Step 2: Run `node tests/verify_v2_logic.js` and verify new assertions fail**
  Expected: FAIL (`StarlightMissions` missing).
- [ ] **Step 3: Implement `js/missions.js`**
  Define 5 escalating wave templates (Stage 1: 2 Acorn; Stage 2: 3 Turnip; Stage 3: 2 Acorn + 1 Tortoise; Stage 4: 2 Turnip + 1 Tortoise; Stage 5: Crowned Elder Pebble-Shell Boss + 2 Acorn helpers), assign 5 ordered factors (`[1, 2/3, 4/5, 6/7, 8/9]`) + 1 distinct distractor across the 6 clearings (Zone `A` is always Stage 1 so hero starts right beside it), and implement gentle Owl Sage wrong-zone knock-back & hint payload delivery.
- [ ] **Step 4: Run `node tests/verify_v2_logic.js` and verify all assertions pass**
  Expected: PASS.

---

### Task 4: Zoomed-In Scrolling Meadow, Look-Ahead Camera & Numbered Signposts (`js/world.js`)

**Files:**
- Modify: `js/world.js`
- Modify: `tests/verify_v2_logic.js`

**Interfaces:**
- Consumes: `mission.zones`, `mission.activeZoneId`, `mission.owlBlock`, `session.tintColor`
- Produces:
  - `StarlightWorld.MISSION_ZONES` — 6 verified walkable clearing anchors (`A..F`), all strictly outside Windmill polygon, outside River polygon, and off River Island
  - `StarlightWorld.updateCamera(canvasW, canvasH, targetX, targetY, rawDt, lookX?, lookY?)` — `~1.95×` desktop / `~2.15×` compact zoom with smooth velocity look-ahead strictly clamped to `[0, 1]`
  - `StarlightWorld.drawMissionZones(ctx, mission, time)` — draws ground magic rings (`unvisited`, `active`, `cleared ✓`), cel-shaded wooden numbered signposts, and shimmering Owl Sage magic barrier when blocked
  - `StarlightWorld.drawSessionTint(ctx, tintColor)` — subtle lighting overlay per session

- [ ] **Step 1: Add walkability & camera-clamp assertions to `tests/verify_v2_logic.js`**
  Verify every anchor in `MISSION_ZONES` has `isWalkable(z.x, z.y) === true` and `pointInIsland(z.x, z.y) === false`, and `updateCamera(1280, 720, 0.01, 0.01, 0.016, -1, -1)` keeps `viewX <= 0` and `viewY <= 0` (zero out-of-bounds void!).
- [ ] **Step 2: Update `js/world.js` camera zoom, look-ahead, `MISSION_ZONES`, signpost/barrier renderer, and Debug Overlay zone labels**
  Add the 6 zone circles/labels to `drawDebugOverlay` as well so `D` key shows mission zones cleanly.
- [ ] **Step 3: Run `node tests/verify_v2_logic.js` & `node --check js/world.js`**
  Expected: PASS.

---

### Task 5: Lively Multi-Frame Movement, Dust/Trails & Stage-Driven Squads (`js/entities.js`)

**Files:**
- Modify: `js/entities.js`

**Interfaces:**
- Consumes: `StarlightAssets.getSpriteSheetMeta('hero_swordsman_run')`, `StarlightMissions`
- Produces:
  - `Entities.createGameState(multiplier)` — initializes hero, Sparky, Owl NPC, chest, crates, `mission`, and spawns ONLY Stage 1's squad
  - `Entities.spawnStageSquad(state, zone, waveTemplate)` — spawns that zone's monster squad around `zone.x, zone.y` with sparkle pop-in
  - `Entities.triggerOwlGatekeeper(state, zone)` — animates Owl Sage swooping to `zone` beside the signpost and gently nudging Hero back out of the barrier
  - Hero & creature lively motion: 4-frame animated run strip when moving (`hero.runFrame`), elastic `turnSquish` when reversing facing, landing squash-stretch, footstep `dustPuffs`, movement/Fever `afterimages`, attack wind-up anticipation + lunge, and `hitStopTimer` micro-freeze on crits/skills.

- [ ] **Step 1: Upgrade Hero & Monster animation state + VFX layers in `js/entities.js`**
  Add `dustPuffs` and `afterimages` pools, `turnSquish` (`0.76 -> 1.0`), `runFrame` cycling on `hero_swordsman_run`, slightly tighter zoomed-in sprite sizes (`hero: 74`, `pet: 52`, `acorn: 58`, `turnip: 62`, `tortoise: 70`, `boss: 122`, `owl: 68`, `chest: 54`), and Owl Sage swoop interpolation when blocking a wrong zone.
- [ ] **Step 2: Replace endless random monster spawns with Mission stage-squad spawning**
  Spawn Stage 1 squad at session start; when all active squad monsters are defeated, call `StarlightMissions.onSquadCleared`, notify UI of the new Path Clue (or Mission Victory), and spawn the next stage's squad only when the Hero walks into the right numbered zone!
- [ ] **Step 3: Run `node --check js/entities.js`**
  Expected: exit `0`.

---

### Task 6: Mission Clue Plaque, Session Campaign Selector, Victory Modal, Minimap & Main Loop (`index.html`, `css/style.css`, `js/ui.js`, `js/main.js`)

**Files:**
- Modify: `index.html`
- Modify: `css/style.css`
- Modify: `js/ui.js`
- Modify: `js/main.js`

**Interfaces:**
- Consumes: `StarlightMath.SESSIONS`, `StarlightMissions`, `Entities.createGameState`, `World.drawMissionZones`
- Produces:
  - Top-center **Mission Clue Plaque** (`Stage 1/5` pips + battle count OR `🧭 Find Zone 1 × 4 = ?` + `💡 HINT` button)
  - **Session Selector Modal** (`×1`–`×10` grid with stars/locks + `"Unlock All"` toggle) opened from top-left `Session ×1` button or `SESSIONS` button
  - **Mission Complete Modal** (`★★★`, facts practiced, coins/stars earned, `NEXT SESSION: ×(M+1) ▶`, `Replay`, `Sessions`)
  - **Numbered Minimap** showing all 6 signpost numbers (`✓` when cleared)
  - Full `js/main.js` integration including clean session-switching reset (closing any open math bar/hint before switching) and `js/missions.js` script tag in `index.html`.

- [ ] **Step 1: Add Mission Clue Plaque, Session Selector Modal, Mission Complete Modal, and `<script src="js/missions.js">` to `index.html` + responsive styles in `css/style.css`**
  Ensure compact `844×390` mobile landscape keeps the Clue Plaque compact above the meadow without colliding with `#hintCard` + `#mathBar` or Hero/Minimap HUD.
- [ ] **Step 2: Implement Session Selector, Clue Plaque, Owl Wrong-Zone Hint Trigger, Victory Modal, and Numbered Minimap in `js/ui.js`**
  Clicking `💡 HINT` on the Clue Plaque (or getting blocked by Owl Sage at a wrong zone) opens the Cream-Parchment Visual Hint Card cleanly without needing a combat skill active!
- [ ] **Step 3: Wire `StarlightMissions`, look-ahead camera, clean session switching, and signpost tap-to-walk in `js/main.js`**
- [ ] **Step 4: Syntax check + full unit suite + live browser verification (using Gemini Helium)**
  - Run `node --check` on all 8 JS files + `node tests/verify_v2_logic.js`
  - Verify live on `http://localhost:8765` at `1280×720` and `844×390`:
    1. Zero console errors & zero HTTP 404s (all 9 assets including `hero_swordsman_run.png` return HTTP 200).
    2. Zoomed-in meadow scrolls smoothly with animated multi-frame Hero running + dust puffs.
    3. Session 1 (`×1`) spawns Stage 1 squad only; clearing Stage 1 displays a `×1` Path Clue; walking to a **wrong** numbered zone summons Owl Sage + opens Visual Hint + nudges hero gently without spam; walking to the **right** numbered zone unlocks Stage 2 squad!
    4. Session Selector switches cleanly to Session 2 (`×2`) with `×2` prompts and numbered zones (`2, 4, 6...`), and `844×390` mobile landscape has zero overlap!
