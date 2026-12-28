# Persistent On-Hero Equipment & Kid-Readable Hit Animations — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Codify and enforce persistent on-hero equipment visuals for all 5 hero classes (weapons + walking boots) and slow hero hit animations to a kid-readable 3-beat rhythm (`~0.62s`).

**Architecture:** Extend `js/entitiesCosmetics.js` with a unified `drawHeroWeaponOverlay(...)` dispatching class-matched `#4c2b1a`-outlined overlays for all 5 heroes (live world, Shop Preview, remote Co-op) and a per-leg boot renderer called inside `drawWalkingHeroSprite(...)` so boots stay locked to striding ankles. Centralize hero attack-pose duration (`HERO_ATTACK_POSE_DURATION = 0.62`) in `js/entitiesData.js` and propagate the 3-beat wind-up/lunge/hold motion curve + slowed hit VFX durations across `js/entitiesCombat.js`, `js/entitiesCosmetics.js`, and `js/uiShop.js`.

**Architecture Diagram:**

```mermaid
graph TD
    subgraph "Rules & Config"
        AGENTS[AGENTS.md]
        DATA[js/entitiesData.js<br/>HERO_ATTACK_POSE_DURATION = 0.62]
    end
    subgraph "Persistent On-Hero Rendering (js/entitiesCosmetics.js)"
        WEAP[drawHeroWeaponOverlay<br/>Knight / Ranger / Mystic / Artificer / Brawler]
        BOOTS[drawBootAnkleVisual + HERO_WALK_RIGS ankles<br/>Idle + Articulated Walk]
        HERO[drawHeroWorld / drawRemotePlayerWorld / drawShopPreview]
    end
    subgraph "Kid-Readable Hit Timing"
        COMBAT[js/entitiesCombat.js<br/>triggerHeroAttackPose, addClassHitVfx, addSlash, hitCooldown]
        SHOPUI[js/uiShop.js<br/>shopTestSwingTimer = 0.78]
    end
    DATA --> COMBAT
    DATA --> HERO
    WEAP --> HERO
    BOOTS --> HERO
    COMBAT --> HERO
    SHOPUI --> HERO
```

**Tech Stack:** Vanilla HTML/CSS/JS (`window.Starlight*`), Canvas 2D, Node.js test runner (`tests/verify_v2_logic.js`), Playwright/Chrome visual smoke (`tests/visual_smoke.js`).

**Spec:** [2026-12-28-on-hero-equipment-and-readable-hits-design.md](file:///h:/My%20Drive/ragnamath/docs/superpowers/specs/2026-12-28-on-hero-equipment-and-readable-hits-design.md)

## Global Constraints
- Pure vanilla HTML, CSS, and JS (`window.Starlight*`), zero build step, `CORE_PRECACHE < 3 MB`.
- Crisp `#4c2b1a` storybook ink outlines, no additive `'lighter'` blending over bright sprites/backgrounds, clean Z-order (wings & capes behind hero; nothing obstructing hero face or pet body).
- Idle weapon and shield overlays stay hidden during `_atk.webp` frames so nothing double-stacks.
- `schemaVersion: 7` unchanged; bump `sw.js` `CACHE_NAME` to `starlight-meadows-v33`.
- Develop on feature branch, run `node --check`, `node tests/verify_v2_logic.js`, `node tests/visual_smoke.js` (`0 issue(s)`), and live browser walkthrough (`1280×720` & `844×390`).

## Review Focus
1. **Default/unequipped gear (`sword === 'default'` or `boots === 'default'`):** `drawHeroWeaponOverlay` and walking-boot leg overlays must be strict no-ops when default starter gear is equipped.
2. **Left-facing (`facing === -1`) mirroring:** All 5 hero weapon overlays and both striding ankle boots must mirror cleanly when walking or facing left without flipping off-body.
3. **Co-op remote hero rendering:** Remote players in `drawRemotePlayerWorld` must render both per-class equipped weapons and striding walking boots using `rp.cosmetics` + `cls.id`, and use `HERO_ATTACK_POSE_DURATION` (`0.62s`) for remote lunge progress.
4. **Rapid HIT tapping during `0.62s` pose:** `hitCooldown` (`0.38s`) lets kids finish 3-tap combos cleanly while preventing instant frame-cutoffs; `attackPoseTimer` resets cleanly on each new swing without getting stuck or NaN.
5. **Shop Preview `Test Swing` alignment:** `shopTestSwingTimer = 0.78` must align `_atk` pose (`0.62s`), 3-beat lunge, and full class swing VFX so kids clearly see the full strike inside the Coin Shop.

---

### Task 1: Update `AGENTS.md` Rules
**Files:**
- Modify: `AGENTS.md`

- [ ] **Step 1:** Update Section 3 (`Equipment & shop delight`) to require persistent, unmistakable visual effects directly on the hero for all hero equipment across all 5 hero classes (never relying solely on temporary combat or movement animations).
- [ ] **Step 2:** Update Section 5.2 (`Hero attack-pose swap`) to reflect kid-readable `0.62s` `_atk.webp` pose with brief `0.10s` anticipation wind-up, smooth forward lunge & follow-through hold, and `0.56–0.60s` readable strike VFX.
- [ ] **Step 3:** Verify `AGENTS.md` diff is concise and preserves CRLF line endings.

---

### Task 2: Persistent On-Hero Weapons for All 5 Classes & Leg-Locked Walking Boots
**Files:**
- Modify: `js/entitiesCosmetics.js`
- Test: `tests/verify_v2_logic.js`

**Interfaces:**
- Produces:
  - `parts.cosmetics.drawHeroWeaponOverlay(ctx, x, y, size, scale, facing, rot, time, swordVis, classId)`
  - `parts.cosmetics.drawBootAnkleVisual(ctx, ax, ay, scale, time, bootsVis)`
  - Updated `HERO_WALK_RIGS[spriteKey]` with `ankleL: [nx, ny]`, `ankleR: [nx, ny]`
  - `drawWalkingHeroSprite(ctx, nx, ny, baseSizePx, walkPhase, opts)` accepting `opts.bootsVis` and `opts.time`

- [ ] **Step 1:** Add `ankleL` / `ankleR` normalized coordinates to all 5 entries in `HERO_WALK_RIGS` (`hero_swordsman`, `hero_silk_ranger`, `hero_astral_mystic`, `hero_sunstone_artificer`, `hero_jade_brawler`).
- [ ] **Step 2:** Extract `drawBootAnkleVisual(ctx, ax, ay, scale, time, bootsVis)` and call it from both `drawHeroBootsOverlay` (idle / Shop Preview, using class ankle coords) and inside `drawWalkingHeroSprite`'s `drawLeg` (after restoring clip, inside the exact same leg `translate`/`rotate`/`scale` transform!) so equipped boots stride seamlessly with both feet on local and remote heroes.
- [ ] **Step 3:** Implement `drawHeroWeaponOverlay(ctx, x, y, size, scale, facing, rot, time, swordVis, classId)`:
  - No-op if `!swordVis || !swordVis.bladeColor`.
  - `'knight'` → delegates to `drawSwordOverlay`.
  - `'silk_ranger'` → glowing elemental Star-Silk Ribbon looping across left wrist & raised right hand with `#4c2b1a` outline, bright silk core, and shimmering star clasp/tip.
  - `'astral_mystic'` → dual elemental Astral Rune Rings (outer crisp halo, rotating 6-point rune star, glowing center orb, `#4c2b1a` framing rim) over both open palms.
  - `'sunstone_artificer'` → faceted elemental crystal gauntlet plates + glowing center power cores anchored over both Solar Gauntlets.
  - `'jade_brawler'` → chunky faceted elemental crystal knuckles + jagged crystal spikes anchored over both Crystal Fists.
- [ ] **Step 4:** Wire `drawHeroWeaponOverlay` (for all 5 classes when `!usingAtkPose && hasCustomSword`) and `bootsVis` walking pass in `drawHeroWorld`, `drawRemotePlayerWorld`, and `drawShopPreview`. Export `drawHeroWeaponOverlay` and `HERO_WALK_RIGS` on `parts.cosmetics`.

---

### Task 3: Kid-Readable 3-Beat Hit Animations (`0.62s` Pose + Slowed VFX)
**Files:**
- Modify: `js/entitiesData.js`
- Modify: `js/entitiesCombat.js`
- Modify: `js/entitiesCosmetics.js`
- Modify: `js/uiShop.js`

**Interfaces:**
- Produces: `data.HERO_ATTACK_POSE_DURATION = 0.62` and `computeHeroAttackMotion(timer, duration)` returning `{ windup: number, lunge: number, rot: number, useAtkPose: boolean }` in `js/entitiesCosmetics.js` (or `js/entitiesData.js`).

- [ ] **Step 1:** Export `HERO_ATTACK_POSE_DURATION = 0.62` in `js/entitiesData.js`.
- [ ] **Step 2:** Update `triggerHeroAttackPose(state, duration = HERO_ATTACK_POSE_DURATION)` in `js/entitiesCombat.js` and update all callers (`performManualHit`, `performClassSkill`, `performActionSkill`, `awardTeamAssist`) to use `HERO_ATTACK_POSE_DURATION` (`0.62s`).
- [ ] **Step 3:** Slow combat VFX & tap pacing in `js/entitiesCombat.js`:
  - `addClassHitVfx`: regular `maxLife` `0.28s` → `0.56s`; finisher `0.42s` → `0.74s`.
  - `addSlash`: regular `0.32s` → `0.58s`; big/finisher `0.44s` → `0.75s`.
  - `performManualHit`: `hitCooldown` `0.22s` → `0.38s` (monster), `0.28s` → `0.42s` (crate), `0.30s` → `0.42s` (dry swing); `attackWindup` `0.05s` → `0.10s`.
  - Brief Class Skill / Biome Skill VFX (`star_guard`: `0.55` → `0.68`, `star_volley`: `0.44` → `0.60`, `titan_smash`: `0.56` → `0.70`, `prism_beam`: `0.48` → `0.64`, `dragon_meteor`: `0.54` → `0.68`).
- [ ] **Step 4:** Add 3-beat readable attack motion helper in `js/entitiesCosmetics.js` used by `drawHeroWorld`, `drawRemotePlayerWorld`, and `drawShopPreview`:
  - Progress `p = 1 - timer / 0.62` (`0..1`):
    - `0.00..0.16` (`~0.10s`): wind-up lean back (`-0.14 rad`) and slight pull back (`-3px`), idle sprite briefly coiling back before snapping into `_atk.webp` at `p >= 0.14`.
    - `0.16..0.58`: smooth ease-out forward lunge (`+9px`) and forward tilt (`+0.12 rad`) in `_atk.webp`.
    - `0.58..1.00`: clear readable follow-through hold and gentle ease back to neutral.
- [ ] **Step 5:** Update `shopTestSwingTimer` in `js/uiShop.js` from `0.48` → `0.78`, and align `drawShopPreview` (`swingU = testSwingTimer / 0.78`, `_atk` window matching `0.62s` 3-beat motion and full VFX visibility).

---

### Task 4: Regression Tests, Cache Bump, Verification & Live Visual Walkthrough
**Files:**
- Modify: `tests/verify_v2_logic.js`
- Modify: `sw.js`
- Modify: `HANDOFF.md`

- [ ] **Step 1:** Update existing `0.35` & Knight-only assertions in `tests/verify_v2_logic.js`, and add a dedicated regression test verifying:
  - `AGENTS.md` contains the persistent on-hero equipment rule.
  - All 5 hero classes execute `drawHeroWeaponOverlay` without throwing (both default no-op and upgraded Tier 1–5 + rainbow, both `facing = 1` and `facing = -1`).
  - All 5 `HERO_WALK_RIGS` define `ankleL`/`ankleR` and `drawWalkingHeroSprite` renders boots when walking.
  - `HERO_ATTACK_POSE_DURATION === 0.62`, charged HIT / dry swing / Class Skills set `attackPoseTimer === 0.62`, `hitCooldown >= 0.35`, and hit VFX (`classEffects`/`slashes`) live `>= 0.55s`.
  - Co-op remote players render with `drawHeroWeaponOverlay` + walking boots and decay `atkPoseTimer` from `0.62s`.
- [ ] **Step 2:** Bump `CACHE_NAME` in `sw.js` from `starlight-meadows-v32` → `starlight-meadows-v33`.
- [ ] **Step 3:** Run `node --check` on all modified JS files + `sw.js`, `node tests/verify_v2_logic.js`, and `node tests/visual_smoke.js` (`0 issue(s)`).
- [ ] **Step 4:** Perform a live browser visual walkthrough at `1280×720` and `844×390` inspecting all 5 hero classes with equipped weapons & boots (idle, walking, Shop Preview + `Test Swing`, and live combat HIT), capturing screenshots to inspect exact visual alignment and fix any pixel offsets immediately.
- [ ] **Step 5:** Update `HANDOFF.md` with branch, `sw.js` `v33`, test/smoke pass counts, and summary, then commit on the feature branch.
