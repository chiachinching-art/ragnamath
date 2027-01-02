---
description: Game development rules and mandatory session handoff workflow for Starlight Meadows (RagnaMath)
---

# Starlight Meadows — Game Development Rules

These rules apply to **every session** working in this repository.

## 0. Communication Style (User Preference)
- **Plain, layman-friendly language:** The project owner is not a coder. When reporting findings, issues, design options, or progress in chat, explain everything in terms of **what players actually see, feel, and experience in the game**. Skip deep coding jargon, raw filenames (`.js`, `.css`, `.webp`), function/variable names, and internal technical terms unless explicitly asked.
- **Test Results & Visual Proofs Folder (`testing result/`):** Whenever presenting verification results, visual proof sheets, or comparison screenshots to the user, always save the final result files inside the Google Drive project folder `testing result/` (`h:\My Drive\Game Development\Starlight Meadows\testing result\`) so the owner can open and review them directly in Drive.

## 1. Mandatory Session Continuity (`HANDOFF.md`)
- **At session start:** Read `HANDOFF.md` first for current branch, latest `sw.js` cache version, test counts, and next steps.
- **Before every commit:** Update `HANDOFF.md` with:
  1. The **top summary header** (current branch, latest `sw.js` cache version, test/smoke pass counts).
  2. Concise notes on what changed (with key file paths) and any remaining known issues / next steps.
- **Keep `HANDOFF.md` lean (< ~200 lines):** Summarize or archive older completed milestones so session-start context stays fast.
- **Sync live Google Doc for Gemini Notebook:** Whenever `HANDOFF.md` or `AGENTS.md` is updated for a new version or milestone, also refresh the plain-English **Starlight Meadows — Live Game Brief** Google Doc (`1ghWlShZV4n7LCtucI7QtsLd6oWWI7Sb-e2TRJIopzRk`) via `gdocs mutate import-md <brief.md> --update 1ghWlShZV4n7LCtucI7QtsLd6oWWI7Sb-e2TRJIopzRk --auto-fit-tables` so the owner's Gemini Notebook stays automatically up to date.
- **Always include `HANDOFF.md` in the commit.**

## 2. Architecture & Asset Hygiene
- **Vanilla stack only:** Pure HTML, CSS, and JS (`window.Starlight*` modules), **zero build step**, initial `CORE_PRECACHE` shell `< 3 MB`.
- **WebP sprites & budgets:** Convert all art/props to compressed, transparent `.webp` (`512×512`, `< 80 KB` per sprite/prop; `< 600 KB` per biome map) and delete raw source `.png`/`.jpg` files before committing.
- **Image generation workflow (User Preference):** Proactively suggest new hand-painted art or action poses whenever they will genuinely make the game feel livelier and more interesting (do not hold back out of habit). When generating new or edited art/sprites:
  1. **Primary (Built-in image generator first):** Use the built-in `image-generator` subagent quota first to generate/edit sprites (always matching the existing sprite's storybook style, transparent/clean background, and proportions).
  2. **Fallback (User's call once built-in quota is exhausted):** Only if built-in quota runs out or fails, ask the user whether they prefer to (a) generate in **Gemini web chat** (exporting temporary `.png` reference sprites to `assets/ref_png/` with ready-to-paste prompts and target filenames in `My Drive/ragnamath/assets/`), or (b) grant permission to call their `GEMINI_API_KEY` directly. Never call `GEMINI_API_KEY` without explicit user approval.
  3. **Mandatory visual QA & cleanup:** Always convert to compressed transparent `512×512` `.webp` (`< 80 KB` per sprite), visually inspect a side-by-side comparison against the original sprite before committing, and delete any temporary `assets/ref_png/` folder and raw `.jpg`/`.png` source files before committing.
- **Precache vs. lazy-load:** Keep only Map 1, `hero_swordsman.webp`, and core props in `sw.js` `CORE_PRECACHE`; lazy-load Maps 2–5, extra heroes, `_atk` poses, and extra pets via `StarlightAssets.EXTRA_MANIFEST`. Never precache external CDN scripts.
- **PWA cache freshness:** Bump `CACHE_NAME` and update `CORE_PRECACHE` in `sw.js` whenever core JS/CSS/WebP files are added or changed.
- **Save compatibility:** Preserve existing child progress and coins across updates; bump `SCHEMA_VERSION` and add a forward migration in `js/storage.js` whenever save shape changes.

## 3. Kid-Friendly Gameplay, Math Integrity & Visual Clarity
- **Math-first, zero punishment:** Wrong answers or wrong zones gently guide — never reset progress, punish, or add stressful timers by default. No ads, accounts, free-text chat, or IAP.
- **Math accuracy & parent privacy:** Unit-test any math generator or distractor change in `tests/verify_v2_logic.js` (exact answer present, unique choices, within level range, no negative subtraction). Never hardcode, display, or hint at a default Parent PIN. Keep all saves and Parent Reports 100% local on-device; optional Co-op uses structured P2P game packets only.
- **Parent-gated admin controls:** `F9` Dev Lab, Settings Dev Mode toggle, Unlock All, and Save Reset must require the Parent PIN (or adult math check if no PIN is configured).
- **Equipment & shop delight:** All hero equipment (weapons, shields, armour, boots, hats, capes, wings) must have a persistent, unmistakable visual effect directly on the hero — never relying solely on temporary combat or movement animations — across all 5 hero classes in both Shop Preview and live world (including while walking and in Co-op). Passive gear never skips skip-count math taps; active Biome Skills may condense HIT taps only after the math question is solved.
- **Storybook visual clarity:** Avoid additive `'lighter'` blending over bright sprites/backgrounds. Use crisp `#4c2b1a` storybook ink outlines, distinct silhouettes/emblems per tier, and clean Z-order (wings & capes behind hero; nothing obstructing hero face or pet body).
- **Clean controls & reserved hotkeys:** Never overload `WASD`/Arrows. Reserved keys: `WASD`/Arrows (move), `Space`/`Enter` (HIT), `Q` (Class Skill), `1–6` (skills/answers), `B` (Book), `C` (Album), `P` (Shop), `M` (Map), `J` (Daily), `H` (Hint), `V` (Voice), `F8` (Debug Overlay), `F9` (Dev Lab). Clear held keys on window `blur`.
- **Map & collision parity:** Verify via tests that spawns, all 6 mission zones, crates, toys, island return pads, and bridge paths are walkable and aligned with painted artwork.

## 4. Verification, Responsive Layout & Git Safety
- **Risk-based test tiers** (run the tier matching what changed; each tier includes the ones above it):
  - **Math / data / save / pure logic:** Run `node --check` on every modified JS file + `sw.js` and `node tests/verify_v2_logic.js` (adding regression tests for new features or bug fixes).
  - **CSS / layout / sprite / copy / UI tweaks:** Also run `node tests/visual_smoke.js` before committing, confirming `0 issue(s)` across **desktop (`1280×720`)**, **mobile landscape (`844×390`)**, and **portrait rotate gate (`390×844`)**. If a workspace lacks Chrome/Edge, explicitly note it as **unverified/blocked** in `HANDOFF.md`.
  - **New features, click/interaction flows, modals, movement, combat, or animations:** Also run an **interactive E2E test or live browser walkthrough** at `1280×720` and `844×390` exercising the actual clicks, transitions, and states (zero console errors, unobstructed layout, comfortable touch targets). For animations, verify trigger → transition → clean completion and capture/eyeball a mid-action screenshot to confirm timing and feel.
- **Git & diff hygiene:** Develop features/refactors on a feature branch (never commit unverified work directly to `main`), preserve existing line endings (`.gitattributes`), and never force-push `main`.

## 5. Locked Gameplay & UX Decisions
Do not regress or revert these without explicit user approval:
1. **No ground tap-to-walk:** Movement is strictly Joystick, WASD/Arrows, `GO` button, direct entity taps (Owl Sage / Bonus Chest / Return Pad / Monsters), Big Map taps, and tap-to-pet.
2. **Hero attack-pose swap (`_atk.webp`) & kid-readable hits:** `HIT!`, Class Skill (`Q`), Biome Skills, and Shop `Test Swing` play a clear 3-beat strike (`0.62s` total: brief `~0.10s` anticipation wind-up → smooth `~10px` forward lunge in `_atk.webp` → readable follow-through hold) with `0.56–0.60s` hand/weapon-origin VFX (`0.74–0.75s` finishers) and hidden idle weapon/shield overlays during `_atk.webp` frames so children can clearly visualize every attack movement.
3. **Dedicated Class Skill (`Q`) + distinct Biome Skills:** Map 1 Class Skill (`Q`, left of `HEAL`, per hero) + Biome Skills (`FROST` 2 HIT taps + chill, `SPIN` crate smash + bounce + `+2` coins, `BEAM` long-range 2 HIT taps, `METEOR` 3 HIT taps finisher).
4. **Shared Tier 1–5 weapon ownership with per-hero customization:** Shared ownership/stats across the profile, with dynamic per-hero Coin Shop Weapon tab, names, icons, descriptions, and VFX.
5. **Option B auto-battle hold:** Walk-up auto-battle stays seamless; post-defeat/post-pause hold lasts `2.0s` OR clears immediately on stepping `>= 0.055` away, showing `⚔️ Tap FIGHT!` while held.
6. **Math-first Mission Plaque hierarchy:** `Walk to Signpost: [equation]` stays large and bold; `GO` stays a compact helper pill beside `HINT` and `STORY`.
7. **Zero-interruption mid-run flow:** No Stage 1–4 clear pop-out modal (toast + floating banner only; Victory Modal on Stage 5 only) and no duplicate Monster Card pop-out modal (instant floating reward only; full flip modal for NEW or first-time `✨ SHINY` only).
8. **Mobile landscape always-visible compact minimap:** Keep the top-right minimap always visible on mobile landscape (`max-height: 520px` or `max-width: 960px`) at a compact `106×60px` size (tappable anytime to open the Big Map; hidden only while a math/spelling card is open).
9. **Floating Lucky Charm Medallion:** Equipped Lucky Monster Card floats beside the hero's upper shoulder (opposite Sparky) in live world & Shop Preview (`👑` for Boss, rainbow rim + trail for `✨ SHINY`) plus a mini-icon badge on the HUD portrait.
10. **Mobile landscape character-change visibility:** Keep `#hudPortraitBtn` clickable and `#hudProfileBtn` visible at `844×390`, with all 5 hero classes above the fold in 1 row inside `#profileModal`.
11. **Parent-gated admin controls:** `F9` Dev Lab, Settings Dev Mode toggle, Unlock All, and Save Reset require `requireParentGate()` (Parent PIN or adult math check when no PIN is configured).
12. **Start Page hero picker:** Keep the accessible 5-portrait `#startHeroPicker` + perk pill inside `.start-art` before `.start-menu`, with `_atk` flash sync and lazy-loaded hero sprites (never precached).
13. **Engaging Bosses:** Map-scaled Boss rounds (`3/3/4/4/5`), mandatory `~2.8s` `_skill` counter-turns with dodgeable `1.6s` signature hazards (`💨 DODGED!`), Maps 3–5 Round 2 minion summons (`🛡️ MINION GUARD`), Boss Biome Skill 2-tap cap, once-per-fight Round 2 heal apple, and `0.5s` Crown-Pop KO ghosts.
14. **Zero-Backend 4-Player Co-op:** Host-authoritative PeerJS star topology (max 4 players, lazy-loaded CDN only on demand, never precached), 4-char unambiguous Room Codes (`?room=XXXX`), per-player `Match Host | Pick My Own` math with aligned physical clearings, invincible Thinking Shield (`💭` + 2s grace), party-scaled waves + Maps 3–5 multi-seal heavy monsters & Boss raids, `✨ Team Assist!` (no wasted math), party-friendly `HEAL`/`Star Guard`/`Silk Trap`, and graceful solo fallback with zero lost loot.

## 6. Modularity & File Map
- Keep vanilla JS modules organized by feature; split into a new file when adding a distinct subsystem or a file becomes genuinely unwieldy (do not accumulate new subsystems inside `entities.js` or `ui.js` facades, and never minify or micro-trim readable code just to hit a byte target).
- Any newly added `js/*.js` file must be registered in the exact same load order in:
  1. `index.html` (`<script>` tags)
  2. `sw.js` (`CORE_PRECACHE`, keeping total shell `< 3 MB`)
  3. `tests/verify_v2_logic.js` (sandbox script loader)

### Current Load-Order File Map (`js/*.js`)
- **Core Data, Assets & Platform:**
  - `js/biomes.js` — 5 biome definitions, walkability masks, monsters/bosses, landmarks, and interactive toys.
  - `js/assets.js` — Core WebP preloader + `EXTRA_MANIFEST` lazy-loader (`img.decode()`, white-flash cache, sprite anchors).
  - `js/audio.js` — Web Audio SFX synthesizer and cozy biome BGM loop.
  - `js/voice.js` — Optional Web Speech API read-aloud wrapper.
  - `js/storage.js` — Schema v7 local persistence (`starlight_save_v1`), 3 sibling slots, migrations `v1 → v7`, export/import.
  - `js/collection.js` — Monster Card Album catalog, drop/pity rules, Shiny upgrades, and Lucky Charm Card perks.
  - `js/shop.js` — Coin Shop catalog, Gear Tiers 1–5, per-hero weapon theming, pet friendship, cosmetics, and pinned stickers.
  - `js/daily.js` — Daily Quest (6 spells), Daily Stars (`1/3/5`), and Grace Day streak logic.
  - `js/story.js` — Owl & Sparky 6-step Story Quest progression.
  - `js/parentReport.js` — Parent PIN / Adult Math Gate and local accuracy/weak-fact report builder.
  - `js/certificate.js` — Printable & downloadable SVG Achievement Certificate builder.
  - `js/pwa.js` — Service Worker registration & offline install prompt helper.
  - `js/coop.js` — Zero-backend Host-Authoritative 4-player P2P Co-op engine (lazy PeerJS loader, mock transport, room codes, multi-seal & state sync).
- **Math, World & Missions:**
  - `js/mathEngine.js` — `×1–×10`, `÷1–÷10`, and gentle `+`/`−` (`Lv 1–10`) generators, distractors, visual hints, and Leitner weak-fact queue.
  - `js/world.js` — Zoomed camera, collision polygons, footprint-aware fine A* (`96×54`), signposts, bridges, and biome toys.
  - `js/missions.js` — 5-stage mission state machine, signpost clues, wrong-zone detection, and wave templates.
- **Entities Subsystem (`window._StarlightEntitiesParts` → `window.StarlightEntities`):**
  - `js/entitiesData.js` — Static configs (`FINISHER_STYLES`, `ACTION_SKILLS`, `CLASS_SKILLS`, `HERO_CLASSES`, `HERO_EMOTES`, `BOSS_TAUNTS`), unlock getters, and pure math/session helpers.
  - `js/entitiesCosmetics.js` — Split-layer canvas cosmetic renderers (wings, capes, swords, hats, boots, armour, shields, pet auras/friendship, overhead emotes, Lucky Charm Medallion, hero world renderer, and Shop Preview).
  - `js/entitiesCombat.js` — Combat, Class Skills (`Q`), Biome Skills (`3–6`), Heal, crates, loot, pet battle assist, Starfall Surprise, and combat VFX simulation/rendering.
  - `js/entitiesBoss.js` — Epic Boss pose swaps (`_atk`/`_skill`), map-scaled rounds (`3/3/4/4/5`), mandatory `_skill` counter-turns, dodgeable signature hazards (`state.hazards`), Maps 3–5 minion summons, and Crown-Pop KO ghosts (`state.koGhosts`).
  - `js/entities.js` — Lean `StarlightEntities` facade: state lifecycle, resume serialization, squad spawning, Option B encounter hold, auto-route/island return, simulation loops, world `drawAll`, and public export.
- **UI Subsystem (`window._StarlightUIParts` → `window.StarlightUI`):**
  - `js/uiStart.js` — Start Page, 3-slot profile picker, New Game adult-check guard, Picture Guide Book, and 7-step Guided Tutorial coach.
  - `js/uiShop.js` — 5-tab Coin Shop, live Shop Preview RAF loop + `Test Swing` + equip bursts, Stickers & pinned stickers, Monster Card Album, and Card Drop flip modal.
  - `js/uiModals.js` — Math Challenge modal & 2-step visual hints, Owl Sage Spellbook & Practice fireworks, World Maps & Math Tables, Victory modal, Daily Quest, Story Quests, Hero Profile modal, Parent PIN & Report, Settings, Certificate, and Dev Lab.
  - `js/uiCoop.js` — Co-op Party Lobby modal (Host/Join tabs, 4-slot roster, per-player math override) & solo-hidden active `👥 N/4` HUD pill.
  - `js/ui.js` — Lean `StarlightUI` facade: `cacheElements`, `init`, `updateHud`, Mission Plaque & `GO` objective engine, Minimap & Big Map + mobile collapse toggle, Emote & Sticker Stamp tray, Toast & Boss Warning banners, Rotate gate, and public export.
- **Entrypoint:**
  - `js/main.js` — Game loop, input bindings (keyboard, joystick, direct entity taps), session switching, Co-op live sync wiring, and `window.__STARLIGHT__` debug bridge.
