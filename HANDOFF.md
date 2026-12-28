# Handoff — Starlight Meadows (`fix/hero-sync-hud-polish`)

- **Current Branch:** `fix/hero-sync-hud-polish` (branched from `art/boss-idle-and-cleanup` `0a9bbaa`; Hero VFX/color & idle→`_atk`/shield/prop anchor sync, Stage-5 Boss Elder Tortoise idle WebP + painted-crown cleanup, offline Picture Guide + dead placeholder removal + storybook manifest copy, battle-HUD declutter + `#storyQuestBtn` badge + `1029px` plaque fit + canvas pill collision safety, `sw.js` v38 bump)
- **PWA Cache (`sw.js`):** `starlight-meadows-v38` (`CORE_PRECACHE`: `42 files, < 3 MB`; Maps 2–5, extra heroes/pets, and all 5 Boss idle/`_atk`/`_skill` sprites strictly lazy-loaded via `EXTRA_MANIFEST`; PeerJS strictly lazy-loaded on demand)
- **Save Schema (`js/storage.js`):** `schemaVersion: 8` (`starlight_save_v1`, 3 local player slots, forward migrations `v1 → v8`, per-profile `math.sessions.mixAddSub: true`; all existing v1–v7 saves & progress preserved)
- **Live Public URL:** `https://chiachinching-art.github.io/ragnamath/` (GitHub Pages from `main`)
- **Tests:** `69/69` logic tests pass (`node tests/verify_v2_logic.js`) · `30 screenshots captured, 0 issue(s)` (`node tests/visual_smoke.js` across `1280×720`, `844×390`, and `390×844` portrait gate) · `node --check` clean on all modified `js/*.js` + `sw.js` · Live headless Chrome walkthrough passed at `1280×720`, `844×390`, and `1029×720` (`0` console errors, `0` page exceptions).

## Hero Sync, Elder Tortoise Idle & Battle-HUD Polish (`v38`)
- **Boss Elder Tortoise Idle WebP & Crown Cleanup (`assets/boss_elder_tortoise.webp`, `js/assets.js`, `js/biomes.js`, `js/entities.js`):**
  - Converted uploaded `assets/boss_elder_tortoise.png` into a de-matted, right-facing transparent `512×512` `.webp` (`70.4 KB`, `q=92`), synced `anchor: { cx: 0.5, footY: 0.91 }` in `EXTRA_MANIFEST` (lazy-loaded, never in `CORE_PRECACHE`) matching `_atk`/`_skill`, wired `elder_tortoise.sprite = 'boss_elder_tortoise'` in `js/biomes.js` + `js/entities.js`, and deleted the raw `.png`.
  - Removed redundant floating `'👑'` emoji above living bosses in `js/entities.js` now that all 5 Stage-5 bosses wear hand-painted crowns (preserving the `0.5s` Crown-Pop KO ghost in `js/entitiesBoss.js`).
- **Hero VFX/Color Sync, Shield & Anchor Alignment (`js/entitiesData.js`, `js/entitiesCosmetics.js`, `js/entitiesCombat.js`, `js/assets.js`):**
  - Retinted Silk Ranger (`accentColor`, `CLASS_SKILLS.silk_ranger.color`, ribbon whip, Silk Trap net/popups, and Shop `Test Swing`) from washed-out cyan (`#9be7ff`/`#78eeff`) to Star-Silk Rose (`#f272ad`/`#ff8ac4`) to harmonize with her sprites and distinguish her from Star Knight; synced Knight's default Shop `Test Swing` arc to `#6ed2ff` to match `hero_swordsman_atk.webp`.
  - Unified Star Knight `shieldX: 0.23, shieldY: -0.26` across both live World and Shop Preview (no more world-vs-preview flip) and tightened anchors for `hero_swordsman` (`0.5, 0.922`), `hero_silk_ranger_atk` (`0.38, 0.922`), `hero_astral_mystic_atk` (`0.45, 0.914`), `hero_sunstone_artificer` (`0.512, 0.922`), `hero_sunstone_artificer_atk` (`0.39, 0.922`), `hero_jade_brawler_atk` (`0.42, 0.922`), `prop_chest` (`0.498, 0.879`), `prop_chest_open` (`0.499, 0.882`), and `npc_owl` (`0.485, 0.929`).
- **Offline Picture Guide & Asset Hygiene (`index.html`, `js/assets.js`, `manifest.json`, `sw.js`):**
  - Swapped Picture Guide `"Owl & Sparky"` card from lazy-loaded `pet_owl_chick.webp` to precached `npc_owl.webp`, removed dead SVG placeholder helpers (`svgSpecs`, `buildPlaceholderDataUrl`, `loadSvgPlaceholder`) from `js/assets.js`, updated `manifest.json` description from `"cel-shaded"` to `"hand-painted storybook"`, and bumped `sw.js` to `starlight-meadows-v38`.
- **Battle-HUD Declutter, Badge & Label Collision Fixes (`css/style.css`, `js/ui.js`, `js/uiStart.js`, `js/world.js`, `js/entities.js`):**
  - Added `.boss-active` + refined `.battle-focus` to lift `#bossHud` to the top edge, fold secondary `#missionPlaque` rows/chips while keeping `GO` and top-right `MAPS`/`Settings` reachable, auto-collapse `#emoteTray`, and pause `#tutorialCoachBanner` during active `HIT!`/finisher combat and Boss duels.
  - Fixed `#storyQuestBadge` `!` clipping (`overflow: visible` + compact `18px`/`16px` badge sizing) and eliminated `1029px` `#missionPlaque` title ellipsis clipping (`−≤10` fully visible, `scrollW === clientW`).
  - Exported `World.getLastPadLabelRects()` and reserved joystick, top-left hero card, pad labels (`SLIDE!`/`BOUNCE!`), `#bossHud`, and hero body rects in `Entities.drawAll()` `placedLabels` (drawing charged `FINISH!` pills before boss taunts) so canvas pills never stack over the hero or joystick.

## Recent Milestones (`v33–v37`)
- **Stage-5 Boss Idle Sprites & Battle-Focus Base (`v37` — `assets/boss_*.webp`, `js/assets.js`, `js/biomes.js`, `js/ui.js`, `js/uiStart.js`):** Upgraded Maps 2–5 Boss idle WebPs (`43.4–72.3 KB`), removed dead `STORYBOOK_SVGS`, refreshed Monster Card Album bios, aligned Start Page `_atk` flash to `620ms`, and added initial `.battle-focus` HUD auto-hide.
- **Surprise `+ / −` in Adventures & Mode Alignment (`v36` — `js/storage.js`, `js/mathEngine.js`, `js/main.js`, `js/uiModals.js`, `css/style.css`):** Schema `v8` per-profile `mixAddSub` toggle, `generateAdventureProblem` (~30% map-scaled `+`/`−` in `×`/`÷` runs), and color-coded `.math-op-*` badges.
- **UI, Settings & Mobile Layout Polish (`v35`)** · **Fiercer Monster Sprite Upgrade (`v34`, 15 regular monsters)** · **Persistent On-Hero Equipment & 3-Beat Strikes (`v33`)**.

## Archived Earlier Milestones (`v27–v32`)
- Core Game, 5 Data-Driven Biomes, Schema `v1–v8` Saves (3 sibling slots), Monster Card Album + Shiny + Lucky Medallion, 5-Tab Coin Shop, Daily Stars (`1/3/5`) + Grace Day, Story Quests, Adaptive Leitner Math, Voice Read-Aloud, Parent PIN Gate & Report, SVG Certificate, Offline PWA, Epic Boss Overhaul (10 Boss `_atk`/`_skill` WebPs + hazards + minions + Crown-Pop KO), 4-Player Zero-Backend P2P Co-op (`js/coop.js`, `js/uiCoop.js`), All-Hero Walk Rigs, and Skill Unlock Overlay.

## Known Issues & Next Steps
- **Restrictive NAT / UDP-blocked networks (environmental limit of zero-backend P2P):** Co-op uses direct WebRTC DataChannels with Google + Cloudflare STUN; guests time out cleanly after `15s` when UDP/mDNS is blocked.
- **Art follow-up candidates (no art edited in code pass):** See PR/session summary table for idle-vs-`_atk` character/outfit mismatches (`hero_swordsman`, `hero_silk_ranger`, `hero_astral_mystic`, `hero_sunstone_artificer_atk` body scale) and warm-red hero palette overlap on `#startHeroPicker`.
- **Next:** Review & merge `fix/hero-sync-hud-polish` (`v38`) into `main`.
