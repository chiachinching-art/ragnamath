# Handoff — Starlight Meadows (`feat/hardening-bosses-coop`)

- **Current Branch:** `feat/hardening-bosses-coop` (Milestones 1 & 2 committed & pushed; ready for Milestone 3 in a fresh chat)
- **PWA Cache (`sw.js`):** `starlight-meadows-v28` (`CORE_PRECACHE`: `42 files, 2038.9 KB / 2048.0 KB` on Windows CRLF disk / `2009.6 KB` LF-normalized, `< 2 MB`; PeerJS strictly lazy-loaded on demand)
- **Save Schema (`js/storage.js`):** `schemaVersion: 7` (`starlight_save_v1`, 3 local player slots, forward migrations `v1 → v7`, all existing v7 saves preserved)
- **Live Public URL:** `https://chiachinching-art.github.io/ragnamath/` (GitHub Pages from `main`)
- **Tests:** `58 passed, 0 failed` (`node tests/verify_v2_logic.js`) · `30 screenshots captured, 0 issue(s)` (`node tests/visual_smoke.js`) · `node --check` clean on all modified `js/*.js` + `sw.js` · Live browser Co-op walkthrough passed (`1280×720`, `844×390`, `390×844` portrait rotate gate, `0` console errors, `0` page exceptions).

## Project & Art Summary
- **Phases 2–5 & Modular Split (Complete):** Versioned local save engine, Monster Card Album (20 monsters + `✨ SHINY`), Coin Shop (gear tiers 1–5, per-hero weapons, cosmetics, stickers, `50/50 Star Wand`, `Starlight Treat`), Daily Quest (6-spell goal, Daily Stars `1/3/5`, Grace Day streak), **Owl & Sparky** 6-step Story Quest (`js/story.js`), 5 data-driven Biomes (**Windmill Meadow**, **Arctic Pairs**, **Mushroom Forest**, **Crystal Cave**, **Dragon Castle**), adaptive Leitner weak-fact math (`×1–×10`, `÷1–÷10`, `+`/`−` `Lv 1–10`), Voice Read-Aloud, local Parent PIN Report, printable Certificate, Offline PWA (`sw.js`), and modular entities/UI/co-op architecture (`entitiesData`, `entitiesCosmetics`, `entitiesCombat`, `entitiesBoss`, `entities` + `coop` + `uiStart`, `uiShop`, `uiModals`, `uiCoop`, `ui`).
- **Art Status (100% Complete):** All 5 Biome maps, 20 monsters/bosses, **10 Boss `_atk`/`_skill` WebP pose sprites** (`52–77 KB` each, lazy-loaded in `EXTRA_MANIFEST`), 5 guide NPCs, 8 companion pets, 5 hero classes + 5 `_atk.webp` poses, and world props are compressed transparent WebP assets — zero raw PNGs left in `assets/`.

## Milestone 1 Completed (`feat/hardening-bosses-coop`, `v27`, `23a06df`)
- **Solo Hardening & Parent Gates (`js/storage.js`, `js/entities.js`, `js/uiModals.js`, `js/main.js`, `js/collection.js`, `js/shop.js`):** Mid-stage defeat & scaled Boss phase resume (`aliveIndices`, `bossPhase` 0..5), battle pause hint/wrong/elapsed preservation, `requireParentGate()` on `F9` Dev Lab / Dev Mode / Unlock All / Save Reset, fixed `CARD_PERK_MAP` keys & `cardOwned` Shiny guards, 3-sticker cap enforcement, and clean copy fixes.
- **Start Page Hero Picker (`index.html`, `css/style.css`, `js/uiStart.js`):** Accessible 5-portrait hero strip + perk pill inside `.start-art` with `_atk` flash sync.
- **Epic Boss Overhaul (`js/entitiesBoss.js`, `js/entitiesCombat.js`, `js/assets.js`, `assets/boss_*_{atk,skill}.webp`):** 10 lazy-loaded Boss pose WebPs, map-scaled rounds (`3/3/4/4/5`), mandatory `~2.8s` `_skill` counter-turns with dodgeable `1.6s` signature hazards (`💨 DODGED!`), Maps 3–5 Round 2 minion summons + `🛡️ MINION GUARD`, Boss Biome Skill 2-tap cap, once-per-fight Round 2 heal apple, and `0.5s` Crown-Pop KO ghosts.

## Milestone 2 Completed (`feat/hardening-bosses-coop`, `v28`)
1. **Zero-Backend P2P Co-op Engine (`js/coop.js`, `32.4 KB`):**
   - Built `window.StarlightCoop` using Host-Authoritative star topology (1 Host + up to 3 Guests = max 4 players; 5th player rejected with `room_full` / `"Party is full (4/4)!"`).
   - Lazy-loads PeerJS (`unpkg.com/peerjs@1.5.4` with automatic fallback to `cdn.jsdelivr.net/npm/peerjs@1.5.4`) strictly on demand when opening Co-op or visiting `?room=XXXX` — never loaded on solo boot and never precached in `sw.js`.
   - Injectable mock transport (`setTransport()` + `createInstance()`) enables full offline Node testing of room lifecycle, 4-player cap, state/thinking/multi-seal combat sync (`seal_break`, `team_combo`), and Guest/Host disconnect recovery (`HOST_ENDED_MSG`).
   - Unambiguous 4-char uppercase Room Codes (`ABCDEFGHJKLMNPQRSTUVWXYZ23456789`, excluding `I/O/0/1`) mapped to `ragnamath-slm-<CODE>`, `?room=XXXX` parsing/auto-fill, and strict structured-packet allowlist sanitization (zero free-text chat, lobbies, or accounts).
2. **Co-op Party Lobby Modal, Per-Player Math Override & Active HUD Pill (`js/uiCoop.js` `18.5 KB`, `index.html`, `css/style.css`, `js/uiStart.js`, `js/ui.js`, `js/main.js`, `sw.js`):**
   - Kept `js/uiModals.js` untouched at `119.0 KB` by isolating all Co-op UI in `js/uiCoop.js`.
   - Added compact `👥 Co-op` entry buttons on the Start Page, World Maps modal (`#sessionsModal`), and Settings modal (`#settingsModal`), plus a solo-hidden `👥 N/4` HUD pill (`#hudCoopPill`) shown ONLY while connected in Co-op with zero overlap at `1280×720` and `844×390`.
   - `#coopModal` implements accessible Host Party & Join Party tabs (`role="tablist"` + keyboard navigation), Room Code + `📋 Copy Join Link` with live `role="status"` feedback, Host Biome/Mode/Level pickers, `▶ Start Party Adventure!`, Join code input + Ready toggle, live 4-slot Party Roster (portraits, cosmetics, Lucky Charm, math badge, Ready status), and Per-Player Math Override (`Match Host | Pick My Own` across `+`, `−`, `×`, `÷` levels `1–10`, wired into `main.js` `openMonsterEncounter` & Co-op `startSession`).
3. **Registration & Regression Tests (`sw.js`, `index.html`, `tests/verify_v2_logic.js`):**
   - Registered `js/coop.js` and `js/uiCoop.js` in exact 1:1 load order across `index.html`, `sw.js` (`starlight-meadows-v28`), and `tests/verify_v2_logic.js` (`UI_MODULE_FILES`), plus 2 comprehensive Milestone 2 unit test suites (now `58 passed, 0 failed`).

## Budget Guardrails for Next Session (Milestone 3)
- **Module `< 120 KB` budget:** `js/uiModals.js` is `119.0 KB` (`1.0 KB` margin), `js/entities.js` is `107.5 KB` (`12.5 KB` margin), `js/coop.js` is `32.4 KB`, `js/uiCoop.js` is `18.5 KB` (`50.9 KB` combined).
- **PWA `CORE_PRECACHE < 2 MB` budget:** Currently `2038.9 KB / 2048.0 KB` on Windows CRLF disk (`9.1 KB` disk headroom; `2009.6 KB` LF-normalized = `38.4 KB` LF headroom). Keep Milestone 3 additions across `entities*.js`, `world.js`, `missions.js`, `coop.js`, and `main.js` concise (or compact verbose comments/whitespace in `coop.js`/`uiCoop.js`/`style.css` as needed so disk `CORE_PRECACHE` remains strictly `< 2048 KB`).

## Known Issues & Minor Polish Left
- On mobile `844×390` Coin Shop, `"Test Swing!"` still slightly grazes the top of hero hair/Sparky crown inside the compact preview box.
- At `1029px` width, `#missionPlaque` title trims `−≤10` behind ellipsis (still visible in top-left pill).

## Next Steps (Continue on `feat/hardening-bosses-coop`)
1. **Milestone 3 (Separate Session):** Implement live remote players (`state.remotePlayers` interpolation, cosmetics/Lucky Charm/pet/emotes/stickers, Minimap & Big Map dots), invincible Thinking Shield (`💭` + immune to bumps/boss hazards + 2s grace), party-scaled waves + Maps 3–5 multi-seal heavy monsters & Boss raid sync + `✨ Team Assist!` + party-friendly `HEAL`/`Star Guard`/`Silk Trap`, personal-level Signpost clues & graceful disconnect handling, update `AGENTS.md` §5/§6, bump `sw.js` to `v29`, run full `verify_v2_logic.js` + `visual_smoke.js` + live 2-tab Co-op browser walkthrough, update `HANDOFF.md`, and commit.
