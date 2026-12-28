---
description: Game development rules and mandatory session handoff workflow for Starlight Meadows (RagnaMath)
---

# Starlight Meadows — Game Development Rules

These rules apply to **every session** working in this repository.

## 1. Mandatory Session Continuity (`HANDOFF.md`)
- **At the start of a session:** Read `HANDOFF.md` first to see the latest completed features, recent commits, test counts, and pending playtest/next steps before making changes.
- **Before every commit (or at the end of a session):** Update `HANDOFF.md` with a concise record of:
  1. What was built, fixed, or changed (with key file paths).
  2. Current verification/test status (e.g., `node tests/verify_v2_logic.js` pass count and browser checks).
  3. Any remaining known issues, playtest notes, or next steps for the following session.
- **Always include `HANDOFF.md` in the commit** whenever progress is committed so the next session can immediately pick up from the exact state of `main`.

## 2. Architecture & Asset Hygiene
- **Vanilla stack only:** Keep pure HTML, CSS, and JS (`window.Starlight*` modules) with **no build step** and initial app-shell load `< 2 MB`.
- **WebP sprites only:** Convert all new art/props to compressed, transparent `.webp` (`512×512` for sprites/props, `< 80 KB` each) and remove raw source `.png` files before committing.
- **PWA cache freshness:** Whenever core JS/CSS/WebP assets are added or replaced, bump `CACHE_NAME` and update `CORE_PRECACHE` in `sw.js`.
- **Save compatibility:** Preserve existing child progress and coins across updates; bump `SCHEMA_VERSION` and add a forward migration in `js/storage.js` whenever save shape changes.

## 3. Kid-Friendly Gameplay, Math Integrity & Visual Clarity
- **Math-first, zero punishment:** Wrong answers or wrong zones must gently guide — never reset progress, punish, or add stressful timers by default. No ads, accounts, chat, or IAP.
- **Math accuracy & parent privacy:** Unit-test any math generator or distractor change in `tests/verify_v2_logic.js` (exact answer present, no duplicate choices, no impossible prompts). Never hardcode, display, or hint at a default Parent PIN in UI/code, and keep all data 100% local.
- **Equipment & shop delight:** Every equippable shop item must have an unmistakable visual appearance (both in the Coin Shop preview and in-world) and/or clear, gratifying feedback. Gear boosts must feel noticeable without ever skipping skip-count math taps.
- **Storybook visual clarity:** Avoid additive `'lighter'` blending over bright sprites/backgrounds (it clips colors to white). Use crisp `#4c2b1a` storybook ink outlines, distinct silhouettes/emblems per tier, and clean Z-order (wings & capes behind hero; nothing obstructing the hero's face or pet body).
- **Clean controls:** Keep `WASD` and Arrow keys strictly for instant movement — never overload `W`, `A`, `S`, or `D` with debug or modal hotkeys (Debug Calibration Overlay is `F8`; Dev Lab is `F9`). Clear held keys on window `blur`.
- **Map & collision parity:** Whenever adding or editing a biome map, landmark, or collision polygon (`js/biomes.js` / `js/world.js`), verify via tests that spawns, all 6 mission zones, crates, island return pads, and bridge paths are walkable and aligned with the painted artwork.

## 4. Verification, Responsive Layout & Git Safety
- Run `node tests/verify_v2_logic.js` and `node --check` on every modified JS file before committing, and add regression assertions for new features or bug fixes.
- Run `node tests/visual_smoke.js` before committing any milestone or UI/HUD/shop/canvas/map change, and confirm `0 issue(s)` across both **desktop (`1280×720`)** and **mobile landscape (`844×390`)**. If a workspace lacks Chrome/Edge, explicitly note it as **unverified/blocked** in `HANDOFF.md` rather than silently skipping it.
- Perform a **live browser walkthrough** of every newly added/changed feature **and** every UI, HUD, movement, collision, modal, or battle-flow bug fix (reproduce first when possible, then verify after the fix — not just existing smoke screens) at both desktop (`1280×720`) and mobile landscape (`844×390`) to confirm unobstructed layouts, working interactions, zero console errors, and comfortable touch targets.
- **Clean diffs & line endings:** Preserve existing file line endings (respect `.gitattributes`) to avoid noisy full-file CRLF/LF rewrites.
- Never force-push `main`.

## 5. Locked Gameplay & UX Decisions
These gameplay and UX decisions are permanently locked — do not regress or revert them in future sessions without explicit user approval:
1. **No ground tap-to-walk:** Never re-enable open-ground canvas `setAutoRoute` taps. Movement is strictly **Joystick**, **WASD/Arrows**, **`GO`** button, direct entity taps (Owl Sage / Bonus Chest / Return Pad / Monsters), Big Map taps, and **tap-to-pet** on the companion pet.
2. **Hero attack-pose swap (`_atk.webp`):** Executing `HIT!`, Class Skill (`Q`), Biome Skills, or Coin Shop `Test Swing` swaps the hero sprite to their `_atk.webp` pose for `0.35s` with a crisp `~6–8px` forward lunge, originates VFX from the raised hand/gauntlet/weapon tip, and hides idle sword/shield overlays during `_atk` frames.
3. **Dedicated Class Skill (`Q`) + distinct Biome Skills:** Keep the dedicated Map 1 Class Skill button (`Q`, left of `HEAL`, switching icon/name/color/effect per hero) and the distinct multi-tap/utility Biome Skills (`FROST` 2 HIT taps + chill, `SPIN` crate smash + bounce + `+2` coins, `BEAM` long-range 2 HIT taps, `METEOR` 3 HIT taps finisher).
4. **Shared Tier 1–5 weapon ownership with per-hero customization:** Tier 1–5 weapon ownership and stats stay shared across the profile (kids never re-buy gear), while the Coin Shop dynamically adapts Weapon sub-tab label, names, icons, descriptions, and VFX per active hero (`Swords`, `Star-Silk Ribbons`, `Astral Rings`, `Solar Gauntlets`, `Crystal Fists`).
5. **Option B auto-battle hold:** Keep walk-up auto-battle seamless, hold post-defeat/post-pause auto-encounters for `2.0s` **or** clear immediately once the hero walks `>= 0.055` away (not requiring both), and show `⚔️ Tap FIGHT!` above the nearest critter while held.
6. **Math-first Mission Plaque hierarchy:** Keep `Walk to Signpost: [equation]` large and bold as the centerpiece of `#missionPlaque`, with `GO` as a compact secondary helper pill beside `HINT` and `STORY`.
7. **Zero-interruption mid-run flow:** Never open a Stage 1–4 clear pop-out modal (use crisp toast + floating banner only; reserve full Victory Modal for Stage 5 Boss Clear) and never open a duplicate Monster Card pop-out modal (award duplicate coins/Star Card immediately via floating popup; show full flip modal only for brand-new cards or first-time `✨ SHINY` upgrades).
8. **Mobile landscape minimap collapsed by default:** On mobile landscape (`max-height: 500px` or `max-width: 960px`), collapse the top-right minimap card by default into a compact `🗺️` toolbar toggle button so the upper-right playfield stays unobstructed.
9. **Floating Lucky Charm Medallion:** An equipped Lucky Monster Card renders as a small floating circular medallion (`~18–22px`) bobbing beside the hero's upper shoulder (opposite Sparky, never covering face/hats/weapons) in both the live world and Shop Preview (with `👑` glint for Boss cards, rainbow rim + trail for `✨ SHINY` cards, and a mini-icon badge on the HUD portrait).
