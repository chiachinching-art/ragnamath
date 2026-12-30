# Lively Hero Combo, Storybook Slash VFX & Pet Tag-Team Assist — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make Hero manual 1-2-3 tap combos lively and escalating, replace the plain pale sword arc with bold outlined storybook hit effects for all 5 heroes, and turn the companion pet's assist into an unmistakable tag-team dash-and-hit right beside the monster (with live-monster safety).

**Architecture:** Three focused visual/choreography upgrades inside the existing vanilla JS Entities subsystem (`js/entitiesCosmetics.js`, `js/entitiesCombat.js`, `js/entities.js`) using the already-loaded hand-painted Hero (`_atk`/`_finisher`) and Pet (`_atk`) WebP sprites. No new assets, no save schema changes, and no balance/timing-bar changes.

**Architecture Diagram:**

```mermaid
graph TD
    A["performManualHit / applyChargedHit (entitiesCombat.js)"] --> B["Hero Combo State: comboStep 1..3 + comboGhost"]
    B --> C["computeHeroAttackMotion + drawHeroWorld (entitiesCosmetics.js)"]
    A --> D["addClassHitVfx / addSlash -> drawCombatVfx (entitiesCombat.js)"]
    A --> E["triggerPetBattleAssist -> pet.assistState (entitiesCombat.js)"]
    E --> F["updatePet: delay -> dash -> strike -> return (entities.js)"]
    F --> G["Live-Monster Guard -> Impact Flinch / Early-KO Victory Hop"]
```

**Tech Stack:** Vanilla HTML5 Canvas / JS (`window.Starlight*` modules), Node logic tests (`tests/verify_v2_logic.js`), Playwright visual smoke (`tests/visual_smoke.js`), Service Worker (`sw.js`).

**Spec:** [2026-12-30-lively-combo-slash-pet-assist-design.md](file:///h:/My%20Drive/ragnamath/docs/superpowers/specs/2026-12-30-lively-combo-slash-pet-assist-design.md)

## Global Constraints
- Vanilla stack only, zero build step, no new `.webp` assets, `CORE_PRECACHE < 3 MB`.
- Avoid additive `'lighter'` blending; use crisp `#4c2b1a` storybook ink outlines.
- Preserve all locked gameplay decisions (3-beat readable strikes, Option B auto-battle hold, Shop `Test Swing!`, Co-op parity, zero punishment).
- Keep `js/*.js` syntax clean (`node --check`), pass `tests/verify_v2_logic.js`, pass `tests/visual_smoke.js` (`0 issue(s)`), and verify live in headless browser at `1280×720` and `844×390`.
- Bump `CACHE_NAME` in `sw.js` to `starlight-meadows-v66` and update `HANDOFF.md` before committing.

## Review Focus
1. **Rapid double/triple tap before Hit 1 finishes:** Hero must chain smoothly into Step 2/3 without snapping backward to negative coil wind-up.
2. **Monster defeated before pet arrives (fast tapper):** Pending pet dash/delay must cancel its attack and play a cheerful victory hop instead of striking empty air or crashing on a dead monster.
3. **Shop `Test Swing!` and Co-op remote heroes:** `computeHeroAttackMotion` must remain backward-compatible when `comboStep` is omitted (`default 1`) and `triggerPetBattleAssist` must still work cleanly for Finisher/Co-op calls.
4. **Pet speech/cheer bubble placement:** Must appear cleanly above the pet's head without covering the hero's feet or colliding with combat damage popups.
5. **Sword slash placement at close-up duel distance:** Tapered crescent arc must center across the hero-to-monster strike zone (not overshoot behind the monster's back).

---

### Task 1: Escalating 1 → 2 → 3 Hero Manual Combo Motion & Smooth Chaining

**Files:**
- Modify: [js/entitiesCosmetics.js](file:///h:/My%20Drive/ragnamath/js/entitiesCosmetics.js#L293-L345), [js/entitiesCosmetics.js](file:///h:/My%20Drive/ragnamath/js/entitiesCosmetics.js#L2050-L2248)
- Modify: [js/entitiesCombat.js](file:///h:/My%20Drive/ragnamath/js/entitiesCombat.js#L389-L396), [js/entitiesCombat.js](file:///h:/My%20Drive/ragnamath/js/entitiesCombat.js#L1485-L1545), [js/entitiesCombat.js](file:///h:/My%20Drive/ragnamath/js/entitiesCombat.js#L1774-L1796)
- Modify: [js/entities.js](file:///h:/My%20Drive/ragnamath/js/entities.js#L365-L410)
- Test: [tests/verify_v2_logic.js](file:///h:/My%20Drive/ragnamath/tests/verify_v2_logic.js)

**Interfaces:**
- Produces: `computeHeroAttackMotion(timer, duration, comboStep = 1)` returning `{ active, useAtkPose, lungePx, hopZ, rot, scaleX, scaleY, progress, ghostAlpha }`
- Produces: `triggerHeroAttackPose(state, duration, comboStep)` setting `hero.attackComboStep`, `hero.attackPoseDuration`, and `hero.attackPoseTimer` (skipping wind-up coil when chaining mid-combo).

- [ ] **Step 1: Add failing logic test in `tests/verify_v2_logic.js`**
  Assert that `performManualHit` on a 3-tap charged monster sets `hero.attackComboStep` to `1` on Tap 1, `2` on Tap 2, and `3` on Tap 3, and that `computeHeroAttackMotion` (or exposed motion helper) produces distinct hop/lunge values for Step 2 vs Step 1.
- [ ] **Step 2: Run `node tests/verify_v2_logic.js` to confirm new test fails**
- [ ] **Step 3: Implement escalating `computeHeroAttackMotion` and `drawHeroWorld` motion-trail echo in `js/entitiesCosmetics.js`**
  - Step 1: snappy forward step-in (`lungePx: 18`, slight forward lean, crisp squash-stretch).
  - Step 2: springy upward hop-strike (`hopZ` arc up to `0.032`, upward tilt, `lungePx: 22`, translucent colored motion-trail echo drawn slightly behind the hero).
  - Step 3 / Finisher: bold heroic leap-in (`hopZ` up to `0.044`, `lungePx: 26`, crisp scale pop + motion-trail echo).
  - When chaining (`wasAlreadyAttacking`), start progress at `0.16` (skipping the backward `-3.5px` coil) so rapid taps flow forward smoothly without twitching.
- [ ] **Step 4: Wire `comboStep` through `triggerHeroAttackPose`, `performManualHit`, and `applyChargedHit` in `js/entitiesCombat.js` and initialize hero fields in `js/entities.js`**
- [ ] **Step 5: Run `node --check` and `node tests/verify_v2_logic.js` — expect PASS**

---

### Task 2: Bold Storybook Sword Swing & All-5-Heroes Regular Hit VFX

**Files:**
- Modify: [js/entitiesCombat.js](file:///h:/My%20Drive/ragnamath/js/entitiesCombat.js#L397-L435), [js/entitiesCombat.js](file:///h:/My%20Drive/ragnamath/js/entitiesCombat.js#L2416-L2430), [js/entitiesCombat.js](file:///h:/My%20Drive/ragnamath/js/entitiesCombat.js#L3438-L3560)

**Interfaces:**
- Consumes: `comboStep` (`1 | 2 | 3`) from Task 1.
- Produces: `addClassHitVfx(state, classId, hx, hy, tx, ty, angle, isBig, comboStep)` and `addSlash(state, x, y, angle, radius, isRainbow, isBig, opts)` with `tx, ty, swingDir` (`1` downward, `-1` upward).

- [ ] **Step 1: Upgrade `addSlash` and `addClassHitVfx` in `js/entitiesCombat.js`**
  - Anchor Star Knight's slash cleanly on the hero-to-monster midpoint (`mx = hx + (tx - hx) * 0.55`, tight radius `0.056` regular / `0.082` big) so the crescent sweeps *across* the monster instead of overshooting behind it.
  - Alternate `swingDir` (`1` down-slash on Tap 1, `-1` rising up-slash on Tap 2, twin cross-slash on Tap 3/big) and pass target coordinates `(tx, ty)` for an impact star burst.
- [ ] **Step 2: Upgrade Star Knight crescent slash + other 4 hero regular hit VFX in `drawCombatVfx`**
  - Draw a dynamic animated **tapered crescent blade shape** (outer arc + tighter inner arc closed into a sharp crescent tip that sweeps open as `u` progresses) with a `#4c2b1a` storybook ink outline, rich golden/weapon-tier fill (`#ffd84d` default, or equipped weapon color/rainbow), bright white inner highlight crescent, trailing micro-sparks, and a crisp 4-point impact star right on `(tx, ty)`.
  - Add crisp `#4c2b1a` storybook ink outlines + impact star glints to `silk_ranger` ribbon snap, `astral_mystic` star orb + rune burst, `sunstone_artificer` solar lance, and `jade_brawler` emerald shockwave.
- [ ] **Step 3: Run `node --check js/entitiesCombat.js` and `node tests/verify_v2_logic.js` — expect PASS**

---

### Task 3: Unmistakable Pet Tag-Team Attack (Option A, Live-Monster Guarded)

**Files:**
- Modify: [js/entitiesCombat.js](file:///h:/My%20Drive/ragnamath/js/entitiesCombat.js#L675-L855), [js/entitiesCombat.js](file:///h:/My%20Drive/ragnamath/js/entitiesCombat.js#L1520-L1545)
- Modify: [js/entities.js](file:///h:/My%20Drive/ragnamath/js/entities.js#L415-L440), [js/entities.js](file:///h:/My%20Drive/ragnamath/js/entities.js#L1747-L1850), [js/entities.js](file:///h:/My%20Drive/ragnamath/js/entities.js#L3415-L3480)
- Test: [tests/verify_v2_logic.js](file:///h:/My%20Drive/ragnamath/tests/verify_v2_logic.js)

**Interfaces:**
- Produces: `pet.assist = { phase: 'delay' | 'dash' | 'strike' | 'return', timer, monsterId, isFinisher, perkApplied }` driven by `updatePet(state, simDt)` and `executePetStrikeImpact(state, monster, isFinisher)`.

- [ ] **Step 1: Add failing logic tests in `tests/verify_v2_logic.js`**
  - Test A (Live monster): After Hero Tap 1 on a 2–3 tap monster, `pet.assist` enters `'delay'`, advances to `'dash'` moving the pet within `<= 0.045` of the monster, then enters `'strike'` triggering `monster.hitFlash > 0`, `petProjectiles.length > 0`, and `'return'`.
  - Test B (Early KO guard): If the monster is defeated (`monster.alive = false`) while `pet.assist.phase` is `'delay'` or `'dash'`, stepping `updatePet` cancels the strike cleanly (no projectile spawned, `pet.assist === null`, `pet.happyFlipTimer > 0`).
- [ ] **Step 2: Run `node tests/verify_v2_logic.js` to confirm new tests fail**
- [ ] **Step 3: Implement 3-phase tag-team pet assist in `js/entitiesCombat.js` and `js/entities.js`**
  - **Delay (`0.16s`):** Brief tag-team beat after Hero Tap 1 so the player's eye naturally shifts from Hero strike → Pet launch. (Immediate on Finisher/Co-op assists.)
  - **Dash (`~0.22s`, fast speed `0.62`):** Pet visibly zooms/bounds all the way to the monster's near flank (`monster.x - side * 0.036, monster.y - 0.012`), emitting bright glowing trail sparkles in the pet's signature color and popping up in height (`zHeight`).
  - **Live-monster check:** If `!monster || !monster.alive || monster.finishingFromBlock` during delay or dash, cancel immediately and trigger a cheerful victory hop (`happyFlipTimer = 0.52`).
  - **Strike (`0.52s`):** Pet pops `+24%` larger in its `_atk.webp` pose right beside the monster, fires its signature attack VFX + audio, causes an independent monster flinch (`hitFlash = 0.20`, `hitSquash = 0.24`, `recoilHop = 0.020`, micro-shake), applies its once-per-round perk, and places its callout cleanly above the pet (raised above the sprite, never covering the hero's feet).
  - **Return (`~0.30s`):** Pet cheerfully hops back to its idle escort spot beside the hero.
- [ ] **Step 4: Run `node --check` and `node tests/verify_v2_logic.js` — expect PASS**

---

### Task 4: Cache Bump, Full Verification, Live Browser Mid-Action QA & Handoff

**Files:**
- Modify: [sw.js](file:///h:/My%20Drive/ragnamath/sw.js#L8)
- Modify: [HANDOFF.md](file:///h:/My%20Drive/ragnamath/HANDOFF.md)

- [ ] **Step 1: Bump `CACHE_NAME` in `sw.js` to `starlight-meadows-v66`**
- [ ] **Step 2: Run full test suite & visual smoke**
  - `node --check js/entitiesCosmetics.js js/entitiesCombat.js js/entities.js sw.js`
  - `node tests/verify_v2_logic.js`
  - `node tests/visual_smoke.js` (`0 issue(s)` across `1280×720`, `844×390`, `390×844`)
- [ ] **Step 3: Run live headless browser interactive E2E check (`1280×720` and `844×390`)**
  - Trigger a charged battle, tap `HIT!` 1 → 2 → 3, capture mid-action screenshots of the new outlined crescent sword swipe and of Sparky visibly dashing up beside the monster in `_atk.webp`, and visually inspect both screenshots via `read_file` to confirm clarity, timing, and zero console errors.
- [ ] **Step 4: Update `HANDOFF.md` and commit cleanly on a feature branch**
