# Handoff — Starlight Meadows (`feat/hardening-bosses-coop`)

- **Current Branch:** `feat/hardening-bosses-coop` (Milestone 1 committed; ready for Milestones 2 & 3 in a fresh chat)
- **PWA Cache (`sw.js`):** `starlight-meadows-v27` (`CORE_PRECACHE`: `40 files, 1972.7 KB / 1.926 MB`, `< 2 MB` with `75.3 KB` headroom)
- **Save Schema (`js/storage.js`):** `schemaVersion: 7` (`starlight_save_v1`, 3 local player slots, forward migrations `v1 → v7`, all existing v7 saves preserved)
- **Live Public URL:** `https://chiachinching-art.github.io/ragnamath/` (GitHub Pages from `main`)
- **Tests:** `56 passed, 0 failed` (`node tests/verify_v2_logic.js`) · `30 screenshots captured, 0 issue(s)` (`node tests/visual_smoke.js`) · `node --check` clean on all 25 `js/*.js` + `sw.js` · Live browser walkthrough passed (`1280×720`, `844×390`, `390×844` portrait rotate gate, `0` console errors).

## Project & Art Summary
- **Phases 2–5 & Modular Split (Complete):** Versioned local save engine, Monster Card Album (20 monsters + `✨ SHINY`), Coin Shop (gear tiers 1–5, per-hero weapons, cosmetics, stickers, `50/50 Star Wand`, `Starlight Treat`), Daily Quest (6-spell goal, Daily Stars `1/3/5`, Grace Day streak), **Owl & Sparky** 6-step Story Quest (`js/story.js`), 5 data-driven Biomes (**Windmill Meadow**, **Arctic Pairs**, **Mushroom Forest**, **Crystal Cave**, **Dragon Castle**), adaptive Leitner weak-fact math (`×1–×10`, `÷1–÷10`, `+`/`−` `Lv 1–10`), Voice Read-Aloud, local Parent PIN Report, printable Certificate, Offline PWA (`sw.js`), and modular entities/UI architecture (`entitiesData`, `entitiesCosmetics`, `entitiesCombat`, `entitiesBoss`, `entities` + `uiStart`, `uiShop`, `uiModals`, `ui`).
- **Art Status (100% Complete):** All 5 Biome maps, 20 monsters/bosses, **10 Boss `_atk`/`_skill` WebP pose sprites** (`52–77 KB` each, lazy-loaded in `EXTRA_MANIFEST`), 5 guide NPCs, 8 companion pets, 5 hero classes + 5 `_atk.webp` poses, and world props are compressed transparent WebP assets — zero raw PNGs left in `assets/`.

## Milestone 1 Completed (`feat/hardening-bosses-coop`, `v27`)
1. **Mid-Stage Defeat & Scaled Boss Phase Resume (`js/storage.js`, `js/entities.js`, `js/entitiesCombat.js`):**
   - Persists `aliveIndices` & `defeatedInStage` in `serializeResume()`/`sanitizeResume()` (and immediately on `killMonster()`), restoring already-defeated stage critters on reload so `1/2 cleared` resumes as `1/2` instead of `0/2`.
   - Expanded `bossPhase` clamp in `sanitizeResume()` from `0..3` to `0..5` to support map-scaled Boss rounds.
2. **Battle Pause State Preservation (`js/main.js`, `js/uiModals.js`):**
   - `✕ Pause` saves `{ usedHint, hintRevealed, wrongAttempts, elapsedSeconds, usedFiftyFifty, wrongIndices }` alongside `monster.pausedProblem` and `gameState.chestPausedProblem`, restoring them on reopen so pausing cannot reset fast-answer bonuses or hint/wrong caps.
3. **Parent-Gated Admin Controls (`js/uiModals.js`, `js/ui.js`):**
   - Added reusable `requireParentGate()` backed by `#parentModal` (4-digit Parent PIN when configured, or Adult Math Check without forced PIN creation when no PIN is configured).
   - Gates `F9` / `openDevModal()`, Settings `Developer Mode` toggle, Sessions/Settings `Unlock All` toggles, and Settings `Reset Progress & Stars`.
4. **Collection, Shop, Math & Copy Fixes (`js/collection.js`, `js/shop.js`, `js/uiShop.js`, `js/entitiesCombat.js`, `js/entities.js`, `js/mathEngine.js`, `index.html`):**
   - Fixed `CARD_PERK_MAP` keys (`crystal_golem`, `knight_slime`, `baby_wyvern`, `stone_guardian`); required `entry.cardOwned === true` in `markBiomeShiny()` and guarded Album `✨ SHINY` UI with `prog.cardOwned && prog.shiny`.
   - Aligned `consumable_5050` copy (`2 wrong choices`), rejected 4th pinned sticker with `{ ok: false, error: '3 stickers max — unpin one first!' }` + gentle toast, removed `"bigger knockback"` & Knight-only default gear copy, updated `.start-eyebrow` to `"A math RPG adventure"`, cleared `addSubProgress` in `resetMastery()`, routed Boss `m.taunt` bubbles through `drawClampedPillLabel()`, swapped Boss phase transitions to `addClassHitVfx()`, and used saved hero name (fallback to active class name) in `awardXp()`.
5. **Compact Start Page Hero Picker (`index.html`, `css/style.css`, `js/uiStart.js`, `js/ui.js`):**
   - Moved `aria-hidden="true"` off `.start-art` onto `.start-art-scene` so `#startHeroPicker` stays accessible.
   - Anchored 5-portrait chibi strip + 1-line perk pill cleanly under `#startHeroArt` inside `.start-art` (unobstructed at `1280×720` and `844×390`), syncing `profile.heroClass`, `#startHeroArt` (brief `_atk` flash when cached), `#startProfileGrid` slot portraits, and in-game `#profileClassGrid`. Only `hero_swordsman.webp` stays in `CORE_PRECACHE`.
6. **Epic Boss Overhaul (`assets/boss_*_{atk,skill}.webp`, `js/assets.js`, `js/biomes.js`, `js/entitiesBoss.js`, `js/entitiesCombat.js`, `js/entities.js`, `js/world.js`, `js/ui.js`, `js/main.js`):**
   - Converted all 10 Boss `_atk`/`_skill` PNGs into white-halo de-matted, foot-anchored `512×512` WebPs (`52.8–75.2 KB`), deleted all 10 source PNGs, registered them in `EXTRA_MANIFEST` (lazy-loaded per biome; explicit `elder_tortoise` mapping).
   - Map-scaled Boss rounds (`3/3/4/4/5`: Meadow 3, Arctic 3, Forest 4, Cave 4, Castle 5) with dynamic Boss HUD & encounter copy.
   - Mandatory `~2.8s` invulnerable `_skill` counter-turns after every non-final round break (+ periodic ~5.5s when hero is active nearby; never during math, charged battles, `GO` auto-walk, encounter hold, or Co-op Thinking Shield), launching boss-specific `1.6s` red-and-gold warning zones (`Pebble Quake`, `Frost Icicle`, `Bouncy Spore Ring`, `Prism Crystal Burst`, `Starfire Meteor`). Stepping clear awards `💨 DODGED!`; hits deal 18% Max HP (mitigated by Shields/Armour/`Star Guard` + Sparky rescue).
   - Maps 3–5 Round 2 Minion Summon (`firefly` / `cave_bat` / `baby_wyvern`) with `_atk` roar, glowing `🛡️ MINION GUARD` shield, and `GO`/quest arrow targeting summoned helpers first.
   - Capped Biome Skills (`FROST`/`BEAM`/`METEOR`) on Bosses at max `2` HIT taps (+ bonus coins + shake), limited mid-fight Boss `+30 HP` apple to once after Round 2, added `hitSquash` + biome hit particles, and added `0.5s` `state.koGhosts` Boss Crown-Pop KO.

## Budget Guardrails for Next Session (Milestones 2 & 3)
- **Module `< 120 KB` budget:** `js/uiModals.js` is currently **`119.0 KB`** (`1.0 KB` margin) and `js/entities.js` is **`107.4 KB`**. Put Co-op Lobby UI in a dedicated **`js/uiCoop.js`** (do NOT grow `uiModals.js` past `120 KB`), and keep Co-op engine logic in **`js/coop.js`**.
- **PWA `CORE_PRECACHE < 2 MB` budget:** Currently **`1972.7 KB` (`75.3 KB` headroom)**. Keep `js/coop.js` + `js/uiCoop.js` + CSS/HTML concise (~40–55 KB combined), NEVER precache external PeerJS CDN scripts in `sw.js`, and register new `js/*.js` files in exact 1:1 order in `index.html`, `sw.js`, and `tests/verify_v2_logic.js`.

## Known Issues & Minor Polish Left
- On mobile `844×390` Coin Shop, `"Test Swing!"` still slightly grazes the top of hero hair/Sparky crown inside the compact preview box.
- At `1029px` width, `#missionPlaque` title trims `−≤10` behind ellipsis (still visible in top-left pill).

## Next Steps (Continue on `feat/hardening-bosses-coop`)
1. **Milestone 2:** Build Zero-Backend 4-Player Room-Code Co-op Engine (`js/coop.js` with lazy-loaded PeerJS + injectable mock transport) and Co-op Party Lobby Modal (`js/uiCoop.js`, per-player math override, compact `👥 Co-op` entry & `👥 N/4` HUD pill), bump `sw.js` to `v28`, add tests, update `HANDOFF.md`, and commit.
2. **Milestone 3:** Implement live remote players + Thinking Shield + Map markers, Maps 3–5 multi-seal heavy critters & Boss raid scaling + `✨ Team Assist!`, personal-level Signpost clues, graceful disconnects, `AGENTS.md` §5/§6 updates, bump `sw.js` to `v29`, full `verify_v2_logic.js` + `visual_smoke.js` + live 2-tab Co-op browser walkthrough, update `HANDOFF.md`, and commit.
