# Handoff — Starlight Meadows (`refactor/split-entities-ui`)

- **Current Branch:** `refactor/split-entities-ui` (branched from `main` `70356c0`, Checkpoints 1 & 2 complete)
- **PWA Cache (`sw.js`):** `starlight-meadows-v26` (`CORE_PRECACHE` `< 2 MB`)
- **Save Schema (`js/storage.js`):** `schemaVersion: 7` (`starlight_save_v1`, 3 local player slots, forward migrations `v1 → v7`)
- **Live Public URL:** `https://chiachinching-art.github.io/ragnamath/` (GitHub Pages from `main`)
- **Tests:** `52 passed` (`tests/verify_v2_logic.js` — all logic, API parity, and modular split sanity checks pass; asset guard currently notes 10 untracked raw `assets/boss_*_*.png` files newly dropped in workspace) · `30 screenshots captured, 0 issue(s)` (`node tests/visual_smoke.js`) · `node --check` clean on all 24 `js/*.js` + `sw.js` · Live browser walkthrough passed (`1280×720`, `844×390`, `390×844` rotate gate, `0` console/page errors).

## Project & Art Summary
- **Phases 2–5 (Complete):** Versioned local save engine, Monster Card Album (20 monsters + `✨ SHINY`), Coin Shop (gear tiers 1–5, cosmetics, stickers, `50/50 Star Wand`, `Starlight Treat`), Daily Quest (6-spell goal, Daily Stars `1/3/5`, streak + Grace Day), **Owl & Sparky** 6-step Story Quest (`js/story.js`), 5 data-driven Biomes (**Windmill Meadow**, **Arctic Pairs**, **Mushroom Forest**, **Crystal Cave**, **Dragon Castle**), adaptive Leitner weak-fact math (`×1–×10`, `÷1–÷10`, and gentle `+`/`−` `Lv 1–10`), Voice Read-Aloud, local Parent PIN Report (no hardcoded default PIN), printable Certificate, and Offline PWA (`sw.js`, `manifest.json`, `icon-192.png`, `icon-512.png`).
- **Art Status (100% Complete):** All 5 Biome maps, 20 monsters/bosses, 5 guide NPCs, 8 companion pets, 5 hero classes + 5 `_atk.webp` attack poses, and world props (`prop_chest.webp`, `prop_chest_open.webp`, `prop_crate.webp`) are compressed transparent WebP assets — zero placeholder sprites remain.

## Recent Milestones on `main` (Condensed)
- **Playtest Overhaul & Landscape UX (`v9–v19`):**
  - Tightened collision polygons & footprint-aware fine A* (`96×54`), Arctic island soft-lock escape (`SLIDE BACK` / `HOP BACK`), 3s safe-spawn grace, landscape-only rotate gate, and Start Page with 3-slot profile picker.
  - Capped HIT taps to `1–3` snappy strikes, 4 unique math choices, 2-step scaffolded hints, solo 3-round Stage 5 Boss Duels, `GO` quest button + 8-card Picture Guide Book, 7-step Guided Tutorial with clean replay, `✕ Pause` with paused-question reuse, and instant exact coin reconciliation.
  - Consolidated Coin Shop into 5 tabs, added `nextEquipment` `!` badge, card-drop pity (30% normal / 100% boss / guaranteed after 4 misses), Stage 1–4 non-blocking clear toast, and Stage 5 Victory Summary modal.
- **Charm, 5 Heroes & `+`/`−` Mode (`v20–v22`, `f442921`..`3e66959`):**
  - **Schema v7 (`js/storage.js`):** Added `collection.equippedCard`, `profile.heroClass`, `shop.petFriendship`, and `math.addSubProgress`.
  - **5 Hero Classes (`js/entities.js`, `js/assets.js`):** Star Knight (`knight`), Silk Ranger (`silk_ranger`), Astral Mystic (`astral_mystic`), Sunstone Artificer (`sunstone_artificer`), and Jade Brawler (`jade_brawler`), lazy-loaded via `EXTRA_MANIFEST`.
  - **Ragnarok Charm & Surprises:** Lucky Monster Card slot, toggleable 5-emote overhead bar, pet bonding (`Starlight Treat` + 5-step meter), Golden `"Wanted"` weak-fact critter, Starfall Surprise, and Maps 3–5 interactive toys (`spore_pad`, `crystal_chime`, `castle_brazier`).
  - **Gentle `+` / `−` Mode:** 10 scaling levels (`Within 10` to `Within 100`), strictly non-negative subtraction, Ten-Frame / Number-Line scaffolded hints, and Parent Report `+`/`−` row.
  - **Live QA Fixes (`v22`):** Guarded `World.getScale()` and `islandReturnPad` radial gradient against non-finite values; tightened `#profileModal`, mobile `.shop-shell`, and `921–1120px` `#missionPlaque` spacing.
- **Live-Playtest Polish (`v23`, `c43d15d`):**
  - Parent Report renders `—` (never `100%`) when `attempts === 0`; exact Boss Round / shield reload persistence; non-group `+`/`−` HIT wording + realistic near-miss distractors; biome warp table sync (`sessionLoadSeq` race guard); mid-run `#sessionsConfirmBar` on mode switch; biome toy battle/auto-route guard; per-class `getHeroCosmeticSpread()` shop layering + non-Knight Test Swing; raised emote bubble offset; tall iron Dragon Castle braziers; `img.decode()` pre-decoding.
- **Checkpoints A & B — Action Poses, Skills & Learning UX (`v24`, `4646be1`, `997bd1f`):**
  - **Attack Poses:** Converted 5 `_atk.webp` sprites (lazy-loaded), `0.35s` swap + `~7px` lunge + hand/weapon-tip VFX + hidden idle overlays.
  - **Class Skill (`Q`) & Biome Skills:** Added `#skillClassBtn` (`Q`: `Star Guard`, `Silk Trap`, `Portal Nova`, `Star Volley`, `Titan Smash`), moved Daily Quest shortcut to `J`, and differentiated Biome Skills (`FROST` 2 taps + chill, `SPIN` crates + `+2` coins, `BEAM` sniper 2 taps, `METEOR` 3-tap finisher).
  - **Per-Hero Weapon Shop:** Shared Tier 1–5 ownership with hero-adapted tab label, names, SVGs, descriptions, and VFX.
  - **Learning UX & Boss Signs:** Removed open-ground tap-to-walk, tuned Option B `encounterHold` (`2.0s` or `>= 0.055` away + `⚔️ Tap FIGHT!`), math-first `#missionPlaque`, zero-interruption Stage 1–4 clears & duplicate card popups, 2s `"⚠️ BOSS APPROACHING!"` banner + pulsing ring + crown minimap, lively `pinnedStickers` (max 3), floating Lucky Charm Medallion + HUD portrait badge, mobile landscape minimap collapsed by default (`🗺️` toggle), `maxSum` distractor cap, and `World.drawBiomeToy()` camera culling fix.
- **Mobile Landscape Character Change Fix (`v25`, `74cdeea`):**
  - Converted `.hero-portrait-wrap` into clickable `<button id="hudPortraitBtn">` (`openProfileModal`), kept `#hudProfileBtn` visible on mobile landscape (`844×390`, `12px` clean gap to `#missionPlaque`), moved `🌟 Hero Class` (`#profileClassGrid`) above `.profile-edit-card` in `#profileModal`, and kept all 5 hero classes above the fold in 1 row.
- **Modular Refactor Checkpoints 1 & 2 (`v26`, `refactor/split-entities-ui`):**
  - **Checkpoint 1 (`7ebda1b`):** Zero-behavior-change split of `js/entities.js` into 4 modules via `window._StarlightEntitiesParts`: `js/entitiesData.js`, `js/entitiesCosmetics.js`, `js/entitiesCombat.js`, and lean `js/entities.js` facade (`window.StarlightEntities` API 100% preserved).
  - **Checkpoint 2:** Zero-behavior-change split of `js/ui.js` into 4 modules via `window._StarlightUIParts`: `js/uiStart.js`, `js/uiShop.js`, `js/uiModals.js`, and lean `js/ui.js` facade (`window.StarlightUI` API 100% preserved). Registered all 8 modules in exact load order across `index.html`, `sw.js` (`starlight-meadows-v26`), and `tests/verify_v2_logic.js` (with new script-order, `< 120 KB` module-budget, and API parity sanity test), and filled in the completed Section 6 file map in `AGENTS.md`.

## Known Issues & Minor Polish Left
- On mobile `844×390` Coin Shop, `"Test Swing!"` still slightly grazes the top of hero hair/Sparky crown inside the compact preview box (consider placing it outside the canvas).
- At `1029px` width, `#missionPlaque` title trims `−≤10` behind ellipsis (still visible in top-left pill `Meadow · −Lv1 ▾`).
- `assets/hero_astral_mystic_atk.webp` was reconstructed from the lossless contact sheet after an interrupted write; if the original 1024px PNG is restored from Drive Trash later, it can optionally be re-converted at source resolution.

## Next Steps
- **Playtest:** End-to-end Map 1 → Map 2 Victory auto-advance and multi-profile sibling switching on a physical tablet/phone.
- **Upcoming Architecture:** Follow `AGENTS.md` §6 (Modularity & File Map) when splitting `js/entities.js` / `js/ui.js` or adding `js/coop.js`, and keep `HANDOFF.md` under `~200` lines.
- **Rules:** Always consult [`AGENTS.md`](AGENTS.md) (including all 10 Locked Gameplay & UX Decisions in §5) before editing gameplay/UI. Never force-push `main`.
