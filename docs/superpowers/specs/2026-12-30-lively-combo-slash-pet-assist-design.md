# Lively Hero Manual Combo, Storybook Slash VFX & Pet Tag-Team Assist — Design

## Intent & Why
Playtesting showed three combat-feel gaps during manual 2–3 tap combos:
1. Hero manual taps replay the same small horizontal slide and reset to wind-up on fast taps, making rapid combos look stiff/twitchy.
2. Star Knight's regular sword swing is a thin, faded translucent arc that overshoots past the monster (and other classes' regular hits lack crisp storybook punch).
3. Companion pets fire at the exact same millisecond as Hero Tap 1 while tucked behind the hero, moving only halfway to the monster, so players cannot see the pet move over and attack.

## Goals
- **Escalating 1 → 2 → 3 Hero Combo Choreography:** Distinct body motion per tap (Tap 1 snappy forward dash-strike + foot dust, Tap 2 springy upward hop-strike + motion-trail echo, Tap 3 bold heroic leap-in into `_finisher.webp` pose) with smooth chaining on rapid taps (no backward wind-up snap).
- **Bold Storybook Weapon Swing & Hit VFX (All 5 Heroes):** Replace Star Knight's plain arc with a dynamically sweeping, tapered crescent blade swipe with `#4c2b1a` storybook ink outline, rich weapon-tier color + bright core shine, alternating down-slash / up-slash / cross-slash angles anchored across the monster, plus crisp 4-point impact stars. Give the other 4 classes matching storybook outline & impact polish on regular taps.
- **Unmistakable Pet Tag-Team Attack (Option A, Live-Monster Guarded):** ~0.18s after Hero Tap 1, if the target monster is still alive, the pet visibly dashes/bounds all the way beside the monster leaving a glowing speed trail, pops slightly larger in its `_atk.webp` pose, lands its signature attack causing a visible independent monster flinch + flash + clean overhead callout (not covering hero feet), then bounces back to the hero. If the monster is already defeated before arrival, gracefully convert into a happy victory hop instead of striking empty ground.

## Non-Goals & Constraints
- No new `.webp` art assets, no save schema changes, no balance/math/timing-bar changes, no camera cuts on regular taps.
- Vanilla JS only (`window.Starlight*`), keep `sw.js` cache bumped and precache `< 3 MB`.
- Preserve all locked gameplay decisions (Option B auto-battle hold, 3-beat readable strikes, Co-op parity, Shop `Test Swing!` compatibility).

## Approaches Considered
1. **Choreography + Storybook Canvas VFX + Pet Tag-Team State Machine (Picked):** Uses existing hand-painted `_atk.webp` and `_finisher.webp` sprites for all 5 heroes and 8 pets; zero asset weight, instant responsiveness on fast taps.
2. **New Mid-Combo Sprite Frames:** Heavier asset budget and slower iteration without fixing slash VFX or pet travel/timing.
3. **Per-Tap Camera Cuts / Pet-Only Finisher:** Slows rapid tapping or hides pet attacks on early hits.

## Builder Scope
- `js/entitiesCosmetics.js`: Upgrade `computeHeroAttackMotion` to accept `comboStep` (`1 | 2 | 3`) with distinct lunge/hop/tilt/squash + smooth rapid-tap chaining, add subtle motion-trail echo on Tap 2/3, and pass `comboStep` through `drawHeroWorld` & Shop Preview.
- `js/entitiesCombat.js`:
  - Track `h.comboStep` (`1 | 2 | 3`) and `h.comboGhost` on manual taps in `performManualHit` / `applyChargedHit`.
  - Upgrade `addSlash` + slash rendering in `drawCombatVfx` to draw an animated, tapered crescent swipe with `#4c2b1a` outline, alternating down/up/big-cross directions, centered between hero and monster, plus impact cross-stars; polish the other 4 classes' regular hit VFX with crisp storybook outlines & impact glints.
  - Upgrade `triggerPetBattleAssist` into a 3-phase tag-team sequence (`delay -> dash -> strike -> return`) with live-monster check (`monster.alive && !monster.finishingFromBlock`), independent monster flinch/flash on impact, glowing pet dash trail, and clean overhead callout placement.
- `js/entities.js`: Update pet simulation loop (`updatePet`) to drive the `dash → strike → return` positions all the way up beside the monster, emit bright dash-trail particles, handle early-KO victory-hop fallback cleanly, and enhance pet attack pose scale/bob in `drawAll`.
- `sw.js`, `tests/verify_v2_logic.js`, `HANDOFF.md`: Bump cache version, add logic regression tests for combo steps & pet tag-team live-monster guard, run full visual smoke + live browser verification.
