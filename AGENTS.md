---
description: Game development rules and mandatory session handoff workflow for Starlight Meadows (RagnaMath)
---

# Starlight Meadows — Game Development Rules

These rules apply to **every session** working in this repository.

## 1. Mandatory Session Continuity (`HANDOFF.md`)
- **At session start:** Read `HANDOFF.md` first for current branch, latest `sw.js` cache version, test counts, and next steps.
- **Before every commit:** Update `HANDOFF.md` with:
  1. The **top summary header** (current branch, latest `sw.js` cache version, test/smoke pass counts).
  2. Concise notes on what changed (with key file paths) and any remaining known issues / next steps.
- **Keep `HANDOFF.md` lean (< ~200 lines):** Summarize or archive older completed milestones so session-start context stays fast.
- **Always include `HANDOFF.md` in the commit.**

## 2. Architecture & Asset Hygiene
- **Vanilla stack only:** Pure HTML, CSS, and JS (`window.Starlight*` modules), **zero build step**, initial `CORE_PRECACHE` shell `< 2 MB`.
- **WebP sprites & budgets:** Convert all art/props to compressed, transparent `.webp` (`512×512`, `< 80 KB` per sprite/prop; `< 600 KB` per biome map) and delete raw source `.png` files before committing.
- **Precache vs. lazy-load:** Keep only Map 1, `hero_swordsman.webp`, and core props in `sw.js` `CORE_PRECACHE`; lazy-load Maps 2–5, extra heroes, `_atk` poses, and extra pets via `StarlightAssets.EXTRA_MANIFEST`. Never precache external CDN scripts.
- **PWA cache freshness:** Bump `CACHE_NAME` and update `CORE_PRECACHE` in `sw.js` whenever core JS/CSS/WebP files are added or changed.
- **Save compatibility:** Preserve existing child progress and coins across updates; bump `SCHEMA_VERSION` and add a forward migration in `js/storage.js` whenever save shape changes.

## 3. Kid-Friendly Gameplay, Math Integrity & Visual Clarity
- **Math-first, zero punishment:** Wrong answers or wrong zones gently guide — never reset progress, punish, or add stressful timers by default. No ads, accounts, free-text chat, or IAP.
- **Math accuracy & parent privacy:** Unit-test any math generator or distractor change in `tests/verify_v2_logic.js` (exact answer present, unique choices, within level range, no negative subtraction). Never hardcode, display, or hint at a default Parent PIN. Keep all saves and Parent Reports 100% local on-device; optional Co-op uses structured P2P game packets only.
- **Parent-gated admin controls:** `F9` Dev Lab, Settings Dev Mode toggle, Unlock All, and Save Reset must require the Parent PIN (or adult math check if no PIN is configured).
- **Equipment & shop delight:** Every equippable item must have unmistakable visuals in both Shop Preview and live world. Passive gear never skips skip-count math taps; active Biome Skills may condense HIT taps only after the math question is solved.
- **Storybook visual clarity:** Avoid additive `'lighter'` blending over bright sprites/backgrounds. Use crisp `#4c2b1a` storybook ink outlines, distinct silhouettes/emblems per tier, and clean Z-order (wings & capes behind hero; nothing obstructing hero face or pet body).
- **Clean controls & reserved hotkeys:** Never overload `WASD`/Arrows. Reserved keys: `WASD`/Arrows (move), `Space`/`Enter` (HIT), `Q` (Class Skill), `1–6` (skills/answers), `B` (Book), `C` (Album), `P` (Shop), `M` (Map), `J` (Daily), `H` (Hint), `V` (Voice), `F8` (Debug Overlay), `F9` (Dev Lab). Clear held keys on window `blur`.
- **Map & collision parity:** Verify via tests that spawns, all 6 mission zones, crates, toys, island return pads, and bridge paths are walkable and aligned with painted artwork.

## 4. Verification, Responsive Layout & Git Safety
- Run `node --check` on every modified JS file + `sw.js` and `node tests/verify_v2_logic.js` before committing, adding regression tests for new features or bug fixes.
- Run `node tests/visual_smoke.js` before committing any milestone or UI/HUD/shop/canvas/map change, confirming `0 issue(s)` across **desktop (`1280×720`)**, **mobile landscape (`844×390`)**, and **portrait rotate gate (`390×844`)**. If a workspace lacks Chrome/Edge, explicitly note it as **unverified/blocked** in `HANDOFF.md`.
- Perform a **live browser walkthrough** of every new feature and UI/HUD/movement/collision/modal/battle-flow fix at `1280×720` and `844×390` (zero console errors, unobstructed layout, comfortable touch targets).
- **Git & diff hygiene:** Develop features/refactors on a feature branch (never commit unverified work directly to `main`), preserve existing line endings (`.gitattributes`), and never force-push `main`.

## 5. Locked Gameplay & UX Decisions
Do not regress or revert these without explicit user approval:
1. **No ground tap-to-walk:** Movement is strictly Joystick, WASD/Arrows, `GO` button, direct entity taps (Owl Sage / Bonus Chest / Return Pad / Monsters), Big Map taps, and tap-to-pet.
2. **Hero attack-pose swap (`_atk.webp`):** `HIT!`, Class Skill (`Q`), Biome Skills, and Shop `Test Swing` swap to `_atk.webp` for `0.35s` with `~6–8px` forward lunge, hand/weapon-origin VFX, and hidden idle sword/shield overlays.
3. **Dedicated Class Skill (`Q`) + distinct Biome Skills:** Map 1 Class Skill (`Q`, left of `HEAL`, per hero) + Biome Skills (`FROST` 2 HIT taps + chill, `SPIN` crate smash + bounce + `+2` coins, `BEAM` long-range 2 HIT taps, `METEOR` 3 HIT taps finisher).
4. **Shared Tier 1–5 weapon ownership with per-hero customization:** Shared ownership/stats across the profile, with dynamic per-hero Coin Shop Weapon tab, names, icons, descriptions, and VFX.
5. **Option B auto-battle hold:** Walk-up auto-battle stays seamless; post-defeat/post-pause hold lasts `2.0s` OR clears immediately on stepping `>= 0.055` away, showing `⚔️ Tap FIGHT!` while held.
6. **Math-first Mission Plaque hierarchy:** `Walk to Signpost: [equation]` stays large and bold; `GO` stays a compact helper pill beside `HINT` and `STORY`.
7. **Zero-interruption mid-run flow:** No Stage 1–4 clear pop-out modal (toast + floating banner only; Victory Modal on Stage 5 only) and no duplicate Monster Card pop-out modal (instant floating reward only; full flip modal for NEW or first-time `✨ SHINY` only).
8. **Mobile landscape minimap collapsed by default:** Collapse top-right minimap into a compact `🗺️` toggle button on mobile landscape (`max-height: 500px` or `max-width: 960px`).
9. **Floating Lucky Charm Medallion:** Equipped Lucky Monster Card floats beside the hero's upper shoulder (opposite Sparky) in live world & Shop Preview (`👑` for Boss, rainbow rim + trail for `✨ SHINY`) plus a mini-icon badge on the HUD portrait.
10. **Mobile landscape character-change visibility:** Keep `#hudPortraitBtn` clickable and `#hudProfileBtn` visible at `844×390`, with all 5 hero classes above the fold in 1 row inside `#profileModal`.

## 6. Modularity & File Map
- Keep vanilla JS modules focused (`~< 100 KB` each); do not accumulate new subsystems inside `entities.js` or `ui.js` facades once split.
- Any newly added `js/*.js` file must be registered in the exact same load order in:
  1. `index.html` (`<script>` tags)
  2. `sw.js` (`CORE_PRECACHE`, keeping total shell `< 2 MB`)
  3. `tests/verify_v2_logic.js` (sandbox script loader)
- *(Update this file map after the `entities.js` / `ui.js` modular split and when `js/coop.js` lands.)*
