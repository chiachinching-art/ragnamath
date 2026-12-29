# Handoff — Starlight Meadows (`fix/hero-sync-hud-polish`)

- **Current Branch:** `fix/hero-sync-hud-polish` (branched from `art/boss-idle-and-cleanup` `6fb4398`; **v39 Unified Hand-Painted Hero Sprite Overhaul** for all 5 hero classes + `HERO_WALK_RIGS`/anchor sync + **v38** Hero VFX/shield/anchor sync, Boss Elder Tortoise idle WebP + crown cleanup, offline Picture Guide + dead placeholder removal + storybook manifest copy, battle-HUD declutter + `#storyQuestBtn` badge + `1029px` plaque fit + canvas pill collision safety)
- **PWA Cache (`sw.js`):** `starlight-meadows-v39` (`CORE_PRECACHE`: `42 files, < 3 MB`; Maps 2–5, extra heroes/pets, all hero `_atk` poses, and all 5 Boss idle/`_atk`/`_skill` sprites strictly lazy-loaded via `EXTRA_MANIFEST`; PeerJS strictly lazy-loaded on demand)
- **Save Schema (`js/storage.js`):** `schemaVersion: 8` (`starlight_save_v1`, 3 local player slots, forward migrations `v1 → v8`, per-profile `math.sessions.mixAddSub: true`; all existing v1–v7 saves & progress preserved)
- **Live Public URL:** `https://chiachinching-art.github.io/ragnamath/` (GitHub Pages from `main`)
- **Tests:** `69/69` logic tests pass (`node tests/verify_v2_logic.js`) · `30 screenshots captured, 0 issue(s)` (`node tests/visual_smoke.js` across `1280×720`, `844×390`, and `390×844` portrait gate) · `node --check` clean on all modified `js/*.js` + `sw.js` · Live headless Chrome walkthrough passed at `1280×720` and `844×390` (`0` console errors, `0` page exceptions).

## Unified Hand-Painted Hero Roster (`v39`)
- **6 Replaced Hero WebPs (`assets/hero_*.webp`, `js/assets.js`, `js/entitiesCosmetics.js`, `sw.js`):**
  - Replaced `hero_swordsman.webp` (`47.6 KB`), `hero_silk_ranger.webp` (`56.7 KB`), `hero_silk_ranger_atk.webp` (`59.7 KB`), `hero_astral_mystic.webp` (`60.6 KB`), `hero_sunstone_artificer_atk.webp` (`52.5 KB`), and `hero_jade_brawler_atk.webp` (`68.6 KB`) — all chroma-keyed, spill-suppressed, crisp transparent `512×512` WebPs at `q=92` (`< 80 KB`).
  - Eliminated all `idle → _atk` character/outfit/scale mismatches and gave all 5 hero classes distinct, well-separated silhouettes on `#startHeroPicker` & 4-Player Co-op: **Royal Blue/Gold** (Star Knight), **Berry-Rose/Silver** (Silk Ranger), **Indigo-Violet/Gold** (Astral Mystic), **Crimson/Solar Gold** (Sunstone Artificer), and **Emerald/Olive** (Jade Brawler).
  - Synced all 10 hero anchors in `js/assets.js`, refined `HERO_WALK_RIGS` (`hero_swordsman`, `hero_silk_ranger`, `hero_astral_mystic`) & knight sword hilt `hy` in `js/entitiesCosmetics.js`, bumped `sw.js` to `starlight-meadows-v39`, and added `< 80 KB` + lazy-load regression checks in `tests/verify_v2_logic.js`.

## Hero Sync, Elder Tortoise Idle & Battle-HUD Polish (`v38`)
- **Boss Elder Tortoise Idle WebP & Crown Cleanup (`assets/boss_elder_tortoise.webp`, `js/assets.js`, `js/biomes.js`, `js/entities.js`):** Converted `boss_elder_tortoise.png` → de-matted transparent `512×512` `.webp` (`< 80 KB`, lazy-loaded), synced `footY: 0.91`, and hid redundant floating `'👑'` above living painted-crown bosses (preserving `0.5s` Crown-Pop KO ghost).
- **VFX, Shield & Asset Hygiene (`js/entitiesData.js`, `js/entitiesCosmetics.js`, `js/entitiesCombat.js`, `index.html`, `manifest.json`):** Retinted Silk Ranger VFX to Star-Silk Rose (`#f272ad`/`#ff8ac4`), synced Knight default `Test Swing` arc to `#6ed2ff`, unified Knight `shieldX: 0.23, shieldY: -0.26` across world & Shop Preview, aligned `prop_chest_open` & `npc_owl` anchors, swapped Picture Guide `"Owl & Sparky"` to precached `npc_owl.webp`, removed dead SVG placeholder helpers from `js/assets.js`, and updated `manifest.json` to `"hand-painted storybook"`.
- **Battle-HUD Declutter & Label Safety (`css/style.css`, `js/ui.js`, `js/uiStart.js`, `js/world.js`, `js/entities.js`):** Added `.boss-active` + refined `.battle-focus` to keep `#bossHud` at top and fold secondary `#missionPlaque` rows while keeping `GO` + `MAPS`/`Settings` reachable, fixed `#storyQuestBadge` `!` clipping and `1029px` `#missionPlaque` title fit (`−≤10` untruncated), and reserved joystick, hero body, `#bossHud`, and `World.getLastPadLabelRects()` in `placedLabels`.

## Recent Milestones (`v33–v37`)
- **Stage-5 Boss Idle Sprites & Battle-Focus Base (`v37`)** · **Surprise `+ / −` in Adventures (`v36`)** · **UI & Mobile Layout Polish (`v35`)** · **Fiercer Monster Sprite Upgrade (`v34`)** · **Persistent On-Hero Equipment & 3-Beat Strikes (`v33`)**.

## Known Issues & Next Steps
- **Restrictive NAT / UDP-blocked networks (environmental limit of zero-backend P2P):** Co-op uses direct WebRTC DataChannels with Google + Cloudflare STUN; guests time out cleanly after `15s` when UDP/mDNS is blocked.
- **Next:** Ready to review & merge `fix/hero-sync-hud-polish` (`v39`) into `main`.
