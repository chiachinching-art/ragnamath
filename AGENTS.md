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
