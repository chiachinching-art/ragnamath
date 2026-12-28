# Handoff — Starlight Meadows (`main`)

Current Branch: `main` (includes `feat/charm-5heroes-plusminus` Milestones 1–3 + v22/v23 live-playtest fixes)
Live Public URL: `https://chiachinching-art.github.io/ragnamath/` (GitHub repo set to Public + GitHub Pages deployed from `main`)
Tests: `52 passed, 0 failed` (`node tests/verify_v2_logic.js`), `30 screenshots captured, 0 issue(s)` (`node tests/visual_smoke.js`), `0` console/network/overlap errors on desktop (`1280×720`), mobile landscape (`844×390`), and portrait rotate gate (`390×844`).

## Completed & Merged on `main`
- **Phase 2 — Core Progression & Retention:**
  - Versioned Save Engine (`js/storage.js`, `starlight_save_v1`, `schemaVersion: 2`, legacy migration, export/import, two-tap reset).
  - Monster Card Album (`js/collection.js`) — silhouettes → full-colour cards with mastered facts & 3-star `✨ SHINY` variants across all 20 monsters.
  - Coin Shop (`js/shop.js`) — Hero Capes, Sword Skins, Sparky Skins, 10 Collectible Stickers, and `🪄 50/50 Star Wand` helper.
  - Daily Quest (`js/daily.js`) — 6-spell daily goal, child-chosen reward goal, gentle streak with automatic 1-day Grace Day protection.
- **Phase 3 — Data-Driven Biomes & Map 2: Arctic Pairs:**
  - Data-driven world/monster registry (`js/biomes.js`) + lazy asset loading (`js/assets.js`).
  - **Arctic Pairs (Map 2)** fully integrated with WebP assets (`map_arctic_pairs.webp`, `monster_penguin.webp`, `monster_seal.webp`, `monster_fox.webp`, `boss_polar_bear.webp`, `npc_snowy_owl.webp`), Ice Slide mini-game pad, Rope Bridge, and **King Glacius** 2-phase boss.
- **Phase 4 — Adaptive Learning, Voice & Parent Report:**
  - Smarter Learning for Weak Facts (`js/mathEngine.js`) — commutative canonical fact tracking (`3 × 7 = 7 × 3`), Leitner spaced-repetition queue, near-miss distractors, visual array grids, flip-trick badges, and Spellbook Tricky Facts Boost.
  - Voice Read-Aloud (`js/voice.js`) — English Web Speech API toggle with graceful no-throw fallback.
  - Local Parent PIN Report (`js/parentReport.js`) — adult-gate first-time PIN setup (no default PIN printed in UI), active playtime, accuracy, per-table `×1–×10` stars, weak facts, and save export.
- **Phase 5 — More World, Division, Certificate & Offline PWA:**
  - **Mushroom Forest (Map 3)**, **Crystal Cave (Map 4)**, and **Dragon Castle (Map 5)** fully playable via data-driven definitions and temporary SVG placeholders.
  - **Division Reverse Quests** (`÷1–÷10`) unlocked per table after multiplication mastery, with sharing-groups hints and quotient signposts.
  - **Printable Achievement Certificate & Complete 10-Sticker Album** (`js/certificate.js`, `@media print` + `.svg` download).
  - **Offline PWA (`sw.js`, `js/pwa.js`, `manifest.json`)** — stale-while-revalidate image caching (`starlight-meadows-v2`), `192×192` & `512×512` PNG app icons + Apple touch icon, and Settings install prompt.

## Audit Hardening Fixes (`fix/audit-hardening`)
1. **Biome Unlock Progression:** Map 1 (Windmill Meadow) unlocked by default; Map 2 (Arctic Pairs) unlocks after clearing `×1` (`unlockedMax >= 2`), Map 3 after `×2`, Map 4 after `×3`, Map 5 after `×4` (all unlocked when `Unlock All` is toggled on). Clicking a biome respects `isSessionUnlocked` and `startSession()` guards against locked biomes/sessions.
2. **Parent PIN Privacy:** Removed all hardcoded `1234` hints/errors from `index.html` and `js/ui.js`. First-time parent entry uses an adult arithmetic check (`13..19 × 6..9`) to create a private 4-digit PIN, with a `Forgot PIN?` adult-check reset flow.
3. **PWA Cache Freshness:** Bumped `sw.js` to `starlight-meadows-v2` and switched image caching from cache-first to **stale-while-revalidate** so replaced art assets refresh automatically without going stale.
4. **PWA PNG Icons:** Generated `assets/icon-192.png` (`13.1 KB`) and `assets/icon-512.png` (`53.7 KB`), added both PNG icons to `manifest.json`, and added `<link rel="apple-touch-icon">` in `index.html`.
5. **Handoff Sync:** Replaced stale review headers with current `main` status.

## Art Status (100% Complete!)
All 5 Biome map backgrounds, all 20 monsters/bosses, all 5 guide NPCs, all 8 companion pets (`pet_dragon`, `pet_slime_pup`, `pet_owl_chick`, `pet_dino`, `pet_kitsune`, `pet_unicorn`, `pet_phoenix`, `pet_solar_dragon`), and all world props (`prop_chest.webp` closed, `prop_chest_open.webp` open overflowing chest, `prop_crate.webp` wooden star crate) are now 100% hand-painted, transparent/compressed WebP assets — zero placeholder sprites remain!

## Rules
See [`AGENTS.md`](AGENTS.md) for the full always-on game development & session handoff rules (auto-loaded every session). Summary:
- Always read `HANDOFF.md` at session start and update + commit `HANDOFF.md` with every progress commit.
- Keep vanilla HTML/CSS/JS, no build step, transparent WebP assets, initial load `<2MB`.
- Kid-friendly: wrong answer/zone never punishes or resets progress; no timer pressure by default; no ads/accounts/chat/IAP.
- Never force-push `main`.

## Recent Updates on `main` (Equipment Progression, Shop Polish & World Props)
- **Equipment Progression & Mastery Map Unlocks:**
  - Battle gear tiers 1–5 per map in Coin Shop: Sword (power/knockback/stun, faster crate smash, `⚔️ +N🪙 Sword Bonus!` on finishers; never skips skip-count taps), Shield (`10–42%` damage reduction with `🛡️ Blocked` popup & guard flash), Boots (`+12%` to `+45%` walk speed, faster stride cadence, speed sparkles), Armour (`+20` to `+130` live Max HP); pet power scales finisher assist coins/heal pets.
  - Balance: Tier 1 gear 20 coins each (~3–5 Meadow fights); tiers 45/70/95/120. Higher-tier gear unlocks after exploring its map. Recommended gear tier shown in shop loadout + biome pills (Map 2 = Tier 1 … Map 5 = Tier 4) — tip only, never a hard gate.
  - Less grind: maps unlock by total mastery stars (Map 2: 2, Map 3: 4, Map 4: 6, Map 5: 9) OR old session unlock, whichever first; existing progress preserved.
  - Save schema v2 (`js/storage.js`): `shop.equipped.shield/boots/armour` added with v1→v2 migration.
- **Controls & Visual Polish (`2d923d7`, `2aca0b4` + Prop WebP wiring):**
  - Separated `D` WASD rightward movement from the debug overlay shortcut (moved Calibration Debug Overlay to `F8`, cleared stuck keys on window `blur`).
  - Added live `#hudGearPill` boost badge on the HUD, average `gearTier` calculation across all 4 gear slots, and live `applyEquipment` sync on Dev Lab shop reset.
  - Replaced additive `'lighter'` sword washout with opaque, distinct elemental blades + silhouettes (Meadow, Frost, Fire, Amethyst, Rainbow); rendered cape cloth patterns (`stars`, `snow`, `royal`), wing motion sparkles, armour shoulder pauldrons + chest crests, tiered shield emblems, custom SVG shop cards for Shields/Boots/Armour, celebratory equip bursts, and clean Z-order (both wings behind Hero, clasp/crest off face, Frosty Pet Aura snowflakes).
  - Converted and wired transparent WebP world props (`prop_chest.webp`, `prop_chest_open.webp`, `prop_crate.webp`, cached in `sw.js` `starlight-meadows-v8`) so crates render as hand-painted wooden crates and opened River Island chests display the overflowing treasure sprite.
  - Added always-on project development rules in `AGENTS.md` enforcing session-start `HANDOFF.md` reading, mandatory per-commit `HANDOFF.md` updates, WebP/PWA hygiene, storybook visual clarity, math/parent privacy, map walkability parity, desktop + mobile landscape browser verification, and clean line endings.
- **Playtest Overhaul (All 5 Milestones Complete & Browser-Verified):**
  1. **Movement, Camera, Collision, Quest Arrow & Tap-to-Move (`js/biomes.js`, `js/world.js`, `js/entities.js`, `js/main.js`):**
     - Tightened Windmill Meadow river/bridge polygons to match painted artwork (eliminated water walking beside bridge and NE riverbank pinch pocket) and calibrated building/bridge/river polygons across Maps 2–5.
     - Added circular hero footprint radius (`0.009`) with bank-edge escape & unstuck rescue so the hero never snags on riverbanks/fences.
     - Fixed camera edge-clamp dead-zone lag, widened zoom (`1.58×` desktop, `1.16–1.28×` mobile landscape), wired full A* canvas tap-to-move with tap ripples & direct monster/NPC/chest taps, and added on-canvas Quest Arrow (`⚔️ BATTLE` / `👑 BOSS!`) + non-spoiling off-screen `#N` signpost edge badges during Clue Hunts.
  2. **Combat Rebalance (Option A), Scaffolded Hints, Anti-Guessing & Solo 3-Round Boss (`js/mathEngine.js`, `js/entities.js`, `js/missions.js`, `js/biomes.js`, `js/ui.js`, `index.html`, `css/style.css`):**
     - Capped HIT taps per math solve at **1–3 snappy skip-count hits** (1–3 groups exact; 4–9 groups cleanly chunked into 3 escalating strikes ending on exact product; sword gear never skips math taps).
     - Upgraded math prompts to **4 unique choices** (`50/50 Star Wand` hides 2 wrong choices), converted Hints to a **2-step scaffold** (Step 1 shows visual strategy with `?` without spoiling the answer; optional `👀 Show Answer` reveals Step 2), and made wrong picks cancel Speed Crit + add a `0.75s` think-pause while opening Step 1 hint.
     - Converted Stage 5 across all 5 biomes into a **solo 3-round Boss Duel** (Shield → Armor → Mega Crown Finisher), kept Bosses off edge Zone F, added a `0.15` arena leash, and unified all combat counters (`Hit X/3 → Answer` + `Round X/3`).
  3. **Clear Next Map Flow & Naming (`js/mathEngine.js`, `js/missions.js`, `js/entities.js`, `js/main.js`, `js/ui.js`, `index.html`):**
     - Added `StarlightMath.getRecommendedNextDestination` so clicking `NEXT MAP` in Victory actually loads the newly unlocked biome (e.g., `×1` Meadow → `❄️ Arctic Pairs (×2)`), and clearly labels same-biome continuations (`NEXT QUEST: ×6 in 🏰 Dragon Castle`).
     - Renamed `SESSIONS` → `MAPS` (`World Maps & Math Tables`), unified HUD/plaque map titles, and clarified wrong-signpost feedback (`That's Signpost #N! Walk to the signpost for ...`).
  4. **Simplified HUD, 5-Tab Coin Shop, Gear Summary & Economy (`index.html`, `css/style.css`, `js/shop.js`, `js/entities.js`, `js/ui.js`):**
     - Hidden locked Map 2–5 action skills (and rack) until unlocked, removed `F9 Dev` from player HUD hints (and stopped `F9` from permanently pinning the HUD Dev button), and enlarged the minimap (`224×126` desktop, `146×84` mobile landscape).
     - Consolidated 11 Shop tabs into **5 clean tabs** (`Battle Gear`, `Hero Style`, `Pets`, `Stickers`, `Helpers`) with inline sub-filters, compacted mobile shop preview layout, and fixed stale Gear Tier summary (`avgTier` + `upgradedSlots/4` updates immediately on first upgrade; fixed `devLevelUpBtn` HP sync).
     - Made Island Bonus Chest and wooden crates **once-per-run** (removed `45s`/`30s` farmable respawn timers) and balanced Speed Crit/boss coin drops.
  5. **First-Time 3-Step Tutorial & Local Child Profiles (`js/storage.js`, `js/ui.js`, `js/main.js`, `index.html`, `css/style.css`, `sw.js`):**
     - Bumped save schema `v2 → v3` with automatic forward migration preserving all v1/v2 saves (returning players skip beginner tutorial; new players get a non-blocking 3-step quick guide).
     - Added clickable Hero Profile modal (`#hudProfileBtn`) with custom hero name (synced to Certificate), 8 avatar badges, and **3 isolated local player slots** on device.
     - Bumped `sw.js` `CACHE_NAME` to `starlight-meadows-v9`.

- **HUD Mission Plaque Readability Fix (`css/style.css`, `js/ui.js`, `sw.js`, `tests/verify_v2_logic.js`, `tests/visual_smoke.js`):**
  - Widened `.hud-top-center` cleanly within the open top HUD space (`min(420px, max(260px, calc(100vw - 696px)))` desktop; `min(344px, max(206px, calc(100vw - 492px)))` mobile landscape) so `Walk to Signpost: <equation>` and `💡 HINT` fit on one line with zero HUD overlap.
  - Removed `white-space: nowrap` and `text-overflow: ellipsis` clipping from `.mission-clue-text`, wrapped the Clue Hunt math prompt in a non-breaking `.mission-clue-eq` highlight badge (cached via `dataset.clueKey` in `js/ui.js`), and added `flex: 1 1 auto; min-width: 0` on `.mission-session-title` with `flex-shrink: 0` on `.mission-stage-pips` / `.fever-pill` so `#feverBanner` never overflows `#missionPlaque`.
  - Bumped `sw.js` `CACHE_NAME` to `starlight-meadows-v10`, added a CSS regression test in `tests/verify_v2_logic.js` (`36 passed, 0 failed`), and added a Clue Hunt screenshot + `#missionPlaque` containment/truncation guard in `tests/visual_smoke.js` (`16 screenshots captured, 0 issue(s)`).


## Landscape / Resume / Playtest Polish (local, not pushed)
- **Landscape-only:** Removed portrait `Play Here Anyway`; rotate gate covers all portrait widths, pauses world, manifest already `orientation: landscape` (`index.html`, `css/style.css`, `js/ui.js`, `js/main.js`).
- **Pathfinding:** Footprint-aware fine A* (`96×54`, radius `0.006`), LOS smoothing cannot cut bridge posts/edges, stuck auto-route repaths/slides around posts, snapped far taps say `Closest safe spot!` instead of false `Arrived!` (`js/world.js`, `js/entities.js`).
- **Pause & safe spawn:** Menus, math questions and portrait fully pause simulation/contact damage; 3s safe-spawn grace blocks damage/auto-encounter, nearby squad engage/attack cooldowns extended (`js/main.js`, `js/entities.js`).
- **Resume:** Save schema `v3 → v4` with sanitized `resume` section and migration; map/session/mode/stage/phase/zones/hero position/HP/chest restore on reload, saved every 2s + hide/unload, victory clears resume (`js/storage.js`, `js/entities.js`, `js/main.js`).
- **Quest guidance:** Clue hunt shows one `❓ CLUE` target badge/arrow only, non-target locked zones de-emphasized; signpost numbers remain for solving (`js/world.js`).
- **Chest/HUD:** Chest grants coins/star/heal/XP directly once and queues clear reward modal, avoiding clipped toast/loot-miss (`index.html`, `css/style.css`, `js/entities.js`, `js/ui.js`).
- **HIT/title/tooltip:** Grouped HIT explanation shown in popup/plaque/button (e.g. `Grouped 4 + 5 + 5 = 14 in 3 taps`); document title follows biome/session; locked map tooltip explains star requirement (`js/entities.js`, `js/ui.js`, `js/main.js`).
- **PWA:** Cache bumped `starlight-meadows-v10 → v11` (`sw.js`).
- **Verification:** `37 passed, 0 failed` (`node tests/verify_v2_logic.js`), `node --check` clean on modified JS + `sw.js`, HTTP smoke 200 for index/manifest/sw/main/css. Visual smoke could not run in this workspace (no Chrome/Edge executable); needs desktop `1280×720` + mobile landscape `844×390` browser playtest before merge.


## Start Page (local, not pushed)
- **Title screen:** Landscape-only start page over meadow title art with hero, Sparky, Owl Sage and acorn monster; game world/HUD pause behind it and portrait rotate gate stays above it (`index.html`, `css/style.css`, `js/ui.js`, `js/main.js`).
- **Menu:** Continue/Start Adventure, New Game, How to Play, Parent and Settings. Parent/Settings return to the start page when closed; Settings also has a Start Page button for later profile switching.
- **Profile picker & summary:** All 3 local slots are selectable before play, showing avatar/name/level/stars or New Hero; active summary shows map, ×/÷ session, resume stage, stars, coins and star cards. Continue preserves the selected save and resume state; profile/import/reset session reload now passes saved resume/quest mode (`js/storage.js`, `js/ui.js`, `js/main.js`).
- **New Game guard:** Fresh profiles enter immediately. Erasing a progressed selected profile requires the configured Parent PIN, or an adult multiplication check when no PIN is configured; warning states other player slots stay safe. Storage `hasProgress()` and richer `listProfiles()` summaries support this without a save-schema change.
- **PWA/tests:** Cache bumped `starlight-meadows-v11 → v12`; visual smoke now captures the start page first at desktop/mobile landscape and then closes it for HUD screens. Verification: `38 passed, 0 failed` (`node tests/verify_v2_logic.js`), `node --check` clean on modified JS/`sw.js`/visual smoke, HTTP smoke 200 for index/CSS/JS/title art. Visual smoke could not run in this workspace (no Chrome/Edge executable); needs desktop `1280×720` + mobile landscape `844×390` browser playtest before merge.

## Guidance & Rewards Package (local, not pushed)
- **Guided tutorial:** Replaced the 3-step coach with a 7-step highlighted tour (move, battle/HIT, minimap/big-map auto-walk, HINT, BOOK/learn + fast-answer coins, Coin Shop/gear badge, cards/session summary) with Next/Finish, Skip, and Replay Guided Tour from Hero Profile; Start Page How to Play expanded to match (`index.html`, `css/style.css`, `js/ui.js`).
- **Fast-answer coin bonus:** Graded bonus by answer time (≤4s +5, ≤8s +4, ≤15s +3, ≤30s +2; Fever +2). Hint caps bonus at +1 and never reduces base coins/progress; wrong guess earns no speed bonus but no other punishment. Math bar labels the current bonus (`js/entities.js`, `js/ui.js`, `js/main.js`).
- **Equipment reminder:** `StarlightShop.getNextEquipment()` picks the lowest unowned map-unlocked gear tier; HUD coin/shop pill shows a red `!` badge and pulses when affordable, with one toast per item recorded in profile. Shop highlights the next-gear card with affordable/shortfall text (`js/shop.js`, `js/ui.js`, `index.html`, `css/style.css`).
- **Monster cards:** Normal monsters now drop cards at 30%, bosses always drop, and after 4 misses the next defeat is a guaranteed pity drop. Duplicates convert to +5 coins/+1 Star Card (boss duplicate +15/+1). Drops queue an animated flip reveal with sprite, new/duplicate/shiny state, album progress, View Album/Continue; album shows defeated-but-no-card progress and copy counts (`js/collection.js`, `js/entities.js`, `js/ui.js`, `index.html`, `css/style.css`).
- **Session summary:** Victory modal now summarises coins earned (incl. fast bonus), monster cards/names, map stars, Star Cards, monsters defeated, correct/fast answers and hints used, plus wallet and next-equipment progress bar/shortfall. Buttons are Shop, Album and Next, with Replay/All Maps secondary; closing Shop/Album returns to the summary. Remaining loot auto-collects before summary so boss coins are counted (`js/entities.js`, `js/ui.js`, `js/daily.js`, `index.html`, `css/style.css`).
- **Save/PWA:** Schema `v4 → v5` migration preserves pre-v5 cards as owned, adds card copies/pity, gear-reminder item, tutorial completion step and resume session stats; PWA cache bumped `starlight-meadows-v12 → v13` (`js/storage.js`, `sw.js`).
- **Verification:** `39 passed, 0 failed` (`node tests/verify_v2_logic.js`, run 3×), `node --check` clean on modified JS/`sw.js`/tests, HTTP smoke 200 for index/CSS/JS/SW/manifest. Visual smoke gained tutorial/gear-badge, card-drop and victory-summary screens, but could not run in this workspace (no Chrome/Edge executable); needs desktop `1280×720` + mobile landscape `844×390` browser playtest before merge.

## Kid Quests Package (local, not pushed)
- **Big GO quest button:** Mission plaque now has a pulsing green `GO` button with a live 8-direction arrow (`➡️/↗️/⬆️…/⭐ here`) naming the current objective (critter, boss, ❓ clue signpost, or tap-HIT when charged). Tapping it auto-walks via existing A* `setAutoRoute`; manual tap/joystick still cancels, victory disables it (`index.html`, `css/style.css`, `js/ui.js` `questObjective`/`goToQuest`).
- **Picture Guide Book:** Start-page How to Play became an 8-card picture guide (GO Quest, Battle & Hint, Minimap, Learn with Owl, Coin Shop, Monster Cards, Daily Stars, Owl & Sparky) using existing WebP art; every card deep-links into the real screen/action, entering the game first when tapped from the start page. Also reachable in-game from Hero Profile (`openGuideBook`/`guideAction`).
- **Daily Stars 1/3/5:** Daily modal shows three star cards — solve 1/3/5 spells today to claim +5/+10/+15 coins by tapping; HUD daily pill shows `⭐n/3` / `⭐ CLAIM!`. Existing 6-spell reward choice, streak and grace day unchanged; stars reset gently next day (`js/daily.js` `STAR_MILESTONES`/`claimStar`).
- **Owl & Sparky story quests:** New `js/story.js` 6-step friendly chain (wake Sparky → meet critters → finish a map → collect 2 cards → 15 spells → 10 battles) alternating Owl Sage/Sparky, progress derived from play already done (solves/defeats/maps/cards), sequential unlock, one-tap claim (+10…+40 coins, some ⭐), red `!` badge on the plaque `📜 STORY` button when claimable. No ledger/pass/mail complexity.
- **Save/PWA:** Schema `v5 → v6` migration adds `daily.starClaims` + `story.claimed` preserving all progress (`story` added to `updateSection` allow-list); PWA cache `starlight-meadows-v13 → v14` with `js/story.js` precached. Tutorial steps 1/7 now teach GO and Story/Daily Stars.
- **Verification:** `40 passed, 0 failed` (`node tests/verify_v2_logic.js`, new kid-quests regression test incl. v5→v6 migration, star claim/no-double-claim/next-day reset, story sequence/claim), `node --check` clean on modified JS/`sw.js`/tests, HTTP smoke 200 for index/CSS/JS/SW/manifest/guide art. Visual smoke gained Picture Guide, Daily Stars and Story screens but could not run here (no Chrome/Edge executable); needs desktop `1280×720` + mobile landscape `844×390` browser playtest before merge — especially mission-plaque height with the GO row on small landscape.

## Next Steps / Playtest Notes
- Verified on `main`: `36 passed, 0 failed` (`node tests/verify_v2_logic.js`), `node --check` clean on modified JS files, and `node tests/visual_smoke.js` passed (`16 screenshots captured, 0 issue(s)`) at both `1280×720` and `844×390`.
- Suggested next playtest: end-to-end Map 1 → Map 2 Victory auto-advance and multi-profile sibling switching on a tablet/phone.
  - Added automated **Asset & PWA Budget Guard** in `tests/verify_v2_logic.js` (`35 passed, 0 failed`) asserting all non-map WebP sprites/props stay `< 80 KB`, biome maps stay `< 600 KB`, no stray raw `.png`/`.jpg` sprites remain in `assets/` (outside `icon-192.png` and `icon-512.png`), and every `CORE_PRECACHE` entry in `sw.js` exists on disk with total initial shell `< 2 MB`.
  - Added zero-dependency **Visual-Regression Smoke Script** (`tests/visual_smoke.js`, `.visual-smoke/` ignored in `.gitignore`, commit `950900c`) — boots an ephemeral local server and headless Chrome/Edge via CDP to verify zero console/network/image/HUD-overlap/modal-overflow errors and generate a Desktop (`1280×720`) vs. Mobile Landscape (`844×390`) HTML contact sheet across the HUD, Coin Shop, Parent Report, and all 5 Biomes (`14 screenshots captured, 0 issue(s)`).
## Full-Run Bug Fixes (local, not pushed — 28 Dec 2026)
- **No level-up stat choice** (Cc deferred it); bugs only, based on latest `main` `2ebad8e`.
- **Battle auto-chain/cancel/overlap:** encounter hold after defeat, boss phase, ✕ cancel and shop/story/album/daily close — auto-battles stay held until hero walks away or taps GO/FIGHT/critter; ✕ shows "Battle paused" toast; only nearest critter shows "Meet to Battle!"; pending card drops block auto-encounters.
- **Labels:** map stars vs Star Cards in wallet vs different monster cards found (`3/20 found`); victory summary separates coins/card drops (new vs duplicate)/Star Cards earned this quest from wallet now, noting spending shrinks wallet.
- **Load HUD flash:** HUD opacity 0 until first `updateHud` adds `.hud-ready` with real save state.
- **Arctic/FROST:** plaque reads `Stage X/5 · Signpost #N`; unlocked skills show `Ready!` + real description title instead of stale "Unlocks at Map N".
- **Tutorial GO timing:** auto-encounters suppressed during Tutorial Step 1 (manual FIGHT/tap still works); tapping GO advances coach to Step 2; GO at close critter highlights FIGHT.
- **Coin breakdown:** answer popup splits fast/hint + Fever bonus = total; defeat popup states monster coin total to collect.
- **HP auto-walk:** GO shield — no contact/charge bump damage while auto-routing, explained in GO toast + throttled popup; manual bumps name the critter and HP lost.
- PWA cache `starlight-meadows-v15`. Tests `41 passed, 0 failed`. Visual smoke not run here (no Chrome/Edge) — needs desktop 1280×720 + mobile landscape 844×390 playtest before merge.


## Remaining Full-Run Bugs (local, not pushed — 28 Dec 2026)
- Based on latest `main` `a205937`. No level-up stat choice (still deferred).
- **Battle ✕ Pause:** button now labelled `✕ Pause` with aria-label; pointerdown/click stop propagation; encounter hold clears any GO auto-route (root cause of cancel chaining to next question) and holds for a 6s grace window / until hero walks away (`index.html`, `css/style.css`, `js/ui.js`, `js/entities.js`).
- **FROST unlock:** `isSkillUnlocked` falls back to biomeId order and mastery-star biome unlock, so Arctic always unlocks FROST (`js/entities.js`).
- **Tutorial replay:** replay sets `tutorialReplay`, shows Step 1 immediately, suppresses experienced-hero auto-advance past Steps 1–2; Step 4 highlight falls back to BOOK when HINT button is hidden (`js/ui.js`).
- **Coin breakdown:** popups stack in lanes instead of overlapping; sword/pet coins say "coin to collect" vs instant fast/fever bonus (`js/entities.js`).
- **GO shield / signpost / resume:** 4s shield grace after auto-route arrival; signpost unlock radius tightened to `0.9×` zone radius with "You solved it!" confirmation; resume zones restore by `stageIndex` with saved anchor identity (id/name/x/y/radius), fixing signpost renumbering after reload (`js/entities.js`, `js/missions.js`, `js/storage.js`).
- **Shop/GO/labels:** shop tip names next gear and notes higher tiers are open; GO/STORY row forced visible when HUD ready; pet evolution label hides while cheer bubble shows (`js/ui.js`, `css/style.css`, `js/entities.js`).
- PWA cache `starlight-meadows-v16`. Verification: `42 passed, 0 failed` (`node tests/verify_v2_logic.js`), `node --check` clean on modified JS/`sw.js`/tests, functional sandbox checks (FROST Arctic, hold clears route + grace, resume zone identity, GO grace HP), HTTP smoke 200. Visual smoke not run here (no Chrome/Edge) — needs desktop 1280×720 + mobile landscape 844×390 playtest before merge.

## Live-Verified Bug Fixes (`main` — 28 Dec 2026)
- **No level-up stat choices added; kid-friendly punishment-free math, landscape-only mode, and all existing saves/progress preserved.**
- **1. Arctic Lake Island Soft-Lock (`js/biomes.js`, `js/world.js`, `js/entities.js`, `js/main.js`, `js/ui.js`):**
  - Root causes: `bounceMushroom` did not clear prior mainland `autoRoute` (allowing stale dashed paths across the lake/trees); `setAutoRoute` failed from disconnected islands; pausing Bonus Chest lacked a pause hold; and manual movement blocked at the water edge without triggering return.
  - Fixes: Added `World.findNearestMainlandWalkable` and `Entities.triggerIslandReturn(state, continueTarget)`; made `setAutoRoute` island-aware (routes on-island to `SLIDE BACK` / `HOP BACK` or launches immediately, then continues to the mainland target on landing); added direct canvas tap support for `SLIDE BACK` and `allowBounce` opt-in for Bounce Pads; added manual shore-push escape (`islandEdgePushTimer >= 0.28s` launches slide-back reliably via keyboard/joystick); spaced Arctic island landmarks cleanly (`islandChest`, landing point, `islandReturnPad` landing at `(0.79, 0.48)` right beside the Rope Bridge); and added `chestPausedHold` + paused question reuse on Bonus Chest cancel.
- **2. Tutorial Replay & Post-Finish HUD (`js/storage.js`, `js/ui.js`, `css/style.css`):**
  - Root causes: `sanitizeSave()` in `js/storage.js` stripped `profile.tutorialReplay`, causing progressed saves to auto-skip Steps 1–2 straight to Step 3; Step 4 (`clueHintBtn`) fell back to `bookBtn`, duplicating Step 5's highlight; and `.toast-banner` at `top: 86px` covered the `GO` and `STORY` buttons after Finish.
  - Fixes: Preserved `profile.tutorialReplay` in `storage.js` sanitization; added `.clue-hint-btn.tutorial-preview` so all 7 steps highlight 7 distinct visible buttons (`questGoBtn` → `hitActionBtn` → `minimapBtn` → `clueHintBtn` → `bookBtn` → `shopBtn` → `storyQuestBtn`); synchronously updated/cleared highlights on `Next`/`Finish` without 60fps flicker; and anchored `.toast-banner` cleanly below `#missionPlaque` / `#bossHud` (`pointer-events: none`) so `GO` and `STORY` stay visible after Finish.
- **3. Battle Pause & Resume (`js/main.js`, `js/entities.js`, `js/ui.js`):**
  - Saved `monster.pausedProblem` / `pausedProblemKey` on pause so resuming keeps the exact same math question; prioritized paused/nearby uncharged monsters ahead of wooden crates in `performManualHit` so `FIGHT!` always reopens the battle; cleared `engageCooldown` on `clearEncounterHold`; and wired `GO` (`goToQuest`) to directly reopen the battle when already in reach (or walk straight back and engage).
- **4. Grouped HIT Counter (`js/entities.js`, `js/ui.js`):**
  - Updated Mission Plaque, Monster overhead pill, and HIT button to clearly show `Hit 0 of 3`, `Hit 1 of 3`, `Hit 2 of 3 · FINISH!` without replacing `Hit 2 of 3` with bare `FINAL!`.
- **5. Label Overlap, Clipping & Mobile Landscape HUD (`js/world.js`, `js/entities.js`, `js/ui.js`, `css/style.css`):**
  - Added screen-space bounding-box collision resolution (`resolveLabelRect` / `drawClampedPillLabel`), viewport safe-area clamping (respecting live `#missionPlaque`, `#toastBanner`, and top-right minimap bounds), and off-screen entity culling for Bonus Chest, Sparky (hides passive nameplate near Chest/Pad/Owl), `SLIDE BACK` (positioned cleanly below the return pad), Owl Sage / Pip, monster `Hit X of Y` pills (emote moved clear), victory floating text, signpost clue, new card, sword coin, and Sparky assist popups.
  - Coalesced rapid `+N 🪙` coin loot popups, added `tabular-nums` + `.coin-pop` micro-pulse and tighter `.shop-affordable-badge` on the Coin HUD, and constrained `.hud-top-left` to `max-width: 232px` on mobile landscape (`844×390`) eliminating `.hud-top-left` / `.hud-top-center` overlap.
- **PWA & Verification:**
  - Bumped `sw.js` cache to `starlight-meadows-v17`.
  - `node tests/verify_v2_logic.js`: `43 passed, 0 failed` (fixed Windows CRLF line-ending check + added functional regression tests for all 5 bugs).
  - `node --check`: clean across all modified JS files (`biomes.js`, `world.js`, `storage.js`, `entities.js`, `main.js`, `ui.js`, `sw.js`, `verify_v2_logic.js`, `visual_smoke.js`).
  - `node tests/visual_smoke.js`: `30 screenshots captured, 0 issue(s)` across Desktop (`1280×720`) and Mobile Landscape (`844×390`) (fixed `#startHowPanel` modal check + viewport biome reset).
  - Live headless Chrome E2E verification (`verify_5_bugs_e2e.js` + visual inspection of screenshots): verified Arctic Bonus Chest pause -> GO escape to Rope Bridge, Tutorial Replay Steps 1–7 -> Finish -> GO/STORY visibility, Battle Pause/Resume same question via FIGHT & GO, Grouped HIT 0/1/2 of 3 -> FINISH, and clean non-overlapping labels/popups at both `1280×720` and `844×390`.

## Live-Test P1–P3 Fixes (`main` — 28 Dec 2026)
Validated and fixed all 8 P1–P3 bugs reported from live testing `6091a23` (landscape, no reset):
- **P1 — Pause / Menus / Idle HP Safety (`js/entities.js`):** Added `isPlayerSafeFromBump(state)` and guarded both `updateMonsters()` and `hitHero()` so monsters never chase, charge, or deal bump damage while `encounterHold` is active (`✕ Pause` / modal close / defeat / unlock), while a battle has `pausedProblem`, while a Card Drop is queued, or while the hero stands idle (`idleSafeTimer >= 1.8s`). `setEncounterHold()` now also cancels active charges and resets `atkCooldown >= 3s`.
- **P2 — Arctic Label Overlaps & Hidden `✓` Signpost (`js/world.js`, `js/entities.js`):** Nudged visible signposts below `#missionPlaque` when they overlap the top-center mission panel; exposed `World.getLastSignpostRects()` and reserved signpost + bottom-right `.skills-cluster` rects in `placedLabels`; hid Sparky's passive nameplate (`Star Buddy Sparky`) while `p.cheer` (`ROAR!`) is showing, near alive monsters, or during active combat.
- **P2 — Bottom-Right `FINISH`/`HIT` Cramp & Right-Edge Reward Clip (`js/ui.js`, `js/entities.js`, `css/style.css`):** Shortened circular `.skill-hit-main` sub-label to `→ <target>!` (since the top badge already shows `HIT X/Y`), tuned `.skill-hit-main` padding & compact size (`80×80px`), and widened `drawClampedPillLabel` right-edge safe margin (`safeRight: w - 22`, `+10px` box buffer).
- **P2 — Stage 2→3 Summary & Anti-Ambush Unlock (`js/entities.js`, `js/ui.js`):** Persisted `pendingStageSummaryToast` so the Stage Clear + Clue summary re-shows after closing a Card Drop modal; clearing `autoRoute` + calling `setEncounterHold()` on signpost unlock prevents newly spawned Stage 3 critters from ambushing mid-walk.
- **P3 — Truncation, Card Wrap, Guide GO, Critter Count & Coin Settle (`css/style.css`, `js/ui.js`, `js/entities.js`):** Widened `.biome-pill-btn` (`flex-basis: 220px`) and removed ellipsis clipping on `.biome-pill-name` (`Mushroom Forest` displays in full); added `white-space: nowrap` to `.mc-biome-tag`/`.mc-boss-tag`/`.mc-shiny-tag`/`.album-tab-btn`; made Picture Guide `GO`/`Battle` tiles highlight the HUD button with a toast instead of jumping into a surprise battle; updated the Mission Plaque & defeat popup to show `X/Y cleared (Z left)`; sped up coin loot magnetization/fly-in and auto-collected pending coin loot on `openNextCardDrop()` so the Coin HUD settles immediately.
- **PWA & Verification:** Bumped `sw.js` cache to `starlight-meadows-v18`, added regression test in `tests/verify_v2_logic.js` (`44 passed, 0 failed`), `node --check` clean on all modified JS files, and `node tests/visual_smoke.js` passed (`30 screenshots captured, 0 issue(s)` at `1280×720` and `844×390`).

## 6-Bug Verification & Fixes (`main` — 28 Dec 2026)
- **1. HIT/FINISH Dual Label Mismatch (`js/ui.js`):** Replaced conflicting `HIT 2/3` badge + `FINISH!` label on `.skill-hit-main` with `TAP 3/3` + `FINISH!` (`1 TAP` for 1-hit finishers; `ROUND 1`/`ROUND 2` for boss shield/armor breaks), and synced the green `GO` button & toast (`✨ Tap FINISH!` / `🛡️ Tap SHATTER!` / `⚡ Tap SMASH!`) to match the active action button verb.
- **2. Frost/Waddle Proximity & `Meet` Label During HIT (`js/entities.js`, `js/ui.js`):** Suppressed `❓ Meet to Battle!` overhead pills whenever any critter is currently charged for HIT; fixed `findNearestUnchargedMonster()` so a closer critter (e.g., `Waddle Penguin`) is never overridden by a farther paused critter (e.g., `Frost Fox`); added `shortMonsterName()` for clear species labels on `FIGHT!` and `GO`.
- **3. Reward Banners Overlapping Center (`js/entities.js`):** Consolidated defeat coin popups (critter + stolen + sword + pet assist) into one exact breakdown banner, reserved the hero's center sprite box in `placedLabels`, floated wide banners upward (`preferDown: false`, `maxWidthFrac: 0.62`), and added horizontal lane fallback in `resolveLabelRect`.
- **4. Stage Summary Modal for Stages 1–4 (`index.html`, `css/style.css`, `js/entities.js`, `js/ui.js`):** Added `#stageSummaryModal` showing critters cleared, stage coins earned, cards found, and the Next Clue with `➡️ GO to Next Clue!` and `Keep Exploring` actions (auto-collects remaining loot on stage clear and queues cleanly after any Card Drop modal).
- **5. GO Arrow Stale/Truncated Names (`js/ui.js`, `js/world.js`, `css/style.css`):** Synced on-canvas `drawQuestArrow()` to the exact same `charged → boss → paused → nearest` target priority as `questObjective()`, shortened GO button labels (`GO · Penguin`, `GO · Frost Fox`, `GO · ❓ Clue`, `GO · 👑 Boss!`), and tuned `.quest-go-btn` font-size/padding so labels don't truncate on desktop or mobile landscape.
- **6. Instant Exact Coin Reconciliation (`js/entities.js`):** Credited monster defeat coins (exact integer `m.coins * feverMult`, no orb-rounding drift), sword bonus, pet assist bonus, and crate coins immediately via `awardCoins`, while keeping visual-only (`credited: true`) coin orbs that magnetize and chime without double-crediting or despawn loss.
- **PWA & Verification:** Bumped `sw.js` cache to `starlight-meadows-v19`, added regression test in `tests/verify_v2_logic.js` (`44 passed, 1 pre-existing fail` from untracked `assets/hero_*.png` files left in working tree), `node --check` clean on all modified JS files, and `node tests/visual_smoke.js` passed (`30 screenshots captured, 0 issue(s)` at `1280×720` and `844×390`).

## Milestone 1 — Ragnarok Charm, Pet Bonding & World Surprises (`feat/charm-5heroes-plusminus`)
- **Save Schema `v6 → v7` (`js/storage.js`):** Added `collection.equippedCard` (`null`), `profile.heroClass` (`'knight'`), `shop.petFriendship` (`{}`), and `math.addSubProgress` (`{}`) with safe forward migration preserving all 3 local player slots and existing progress.
- **Lucky Monster Card Slot (`js/collection.js`, `js/entities.js`, `js/ui.js`, `index.html`, `css/style.css`):** Added gentle per-monster perks (wider coin magnet, `+8%` walk speed, `+1` finisher coin, `+10/+12` max HP) equippable from the Monster Card Album, with a subtle hero sparkle trail for `✨ SHINY` equipped cards and clean equipped card badges in both the Album and Hero Profile.
- **RO Overhead Emotes & Pet Bonding (`js/entities.js`, `js/ui.js`, `js/shop.js`, `js/main.js`, `index.html`, `css/style.css`):** Added a compact, zero-clutter toggleable 5-emote bar (`❤️`, `⭐`, `👍`, `🎉`, `💧`) popping reusable comic speech bubbles above the hero (~2.5s; auto-triggers `🎉` on boss clear and gentle `💧` on wrong pick), enhanced canvas tap-to-pet hit area + rising hearts/hop/chime, and added the `🍪 Starlight Treat` coin sink (`15 🪙`) in the Coin Shop (Pets & Helpers) with a 5-step friendship meter unlocking Golden Glow (`3/5`) and Tiny Crown + Special Bestie Finisher Cheer (`5/5`).
- **World Surprises (`js/mathEngine.js`, `js/entities.js`, `js/main.js`):** Added once-per-run **Golden "Wanted" Critter** (spawns when Leitner weak facts exist, carries the weak fact, glows gold with `⭐ WANTED` badge, awards `2×` coins and `+45%` card drop boost) and once-per-run **Starfall Surprise** (10s Starlight Shower dropping 5–6 glowing stars on walkable tiles near the hero for bonus coins & sparkles).
- **Verification:** `node --check` clean on all modified JS files + `sw.js`; `node tests/verify_v2_logic.js`: `45 passed, 1 pre-existing fail` (the 4 untracked `assets/hero_*.png` sprites pending Milestone 2 conversion).

## Milestone 2 — 5 Hero Classes (New WebP Sprites) & Biome Toys (Maps 3–5) (`feat/charm-5heroes-plusminus`)
- **4 New Transparent Hero WebP Sprites (`assets/`, `js/assets.js`, `sw.js`):** Converted `hero_silk_ranger.webp` (`55.0 KB`), `hero_astral_mystic.webp` (`67.1 KB`), `hero_sunstone_artificer.webp` (`41.5 KB`), and `hero_jade_brawler.webp` (`49.7 KB`) cleanly to `512×512` transparent WebP with white-halo de-matting and foot anchoring matching `hero_swordsman.webp`, deleted all 4 raw `.png` files, and registered them in `StarlightAssets.EXTRA_MANIFEST` for lazy-loading (keeping only `hero_swordsman.webp` in `sw.js` `CORE_PRECACHE` so initial shell stays `< 2 MB`).
- **5-Hero Class System (`js/entities.js`, `js/ui.js`, `index.html`, `css/style.css`):** Added a free 5-class picker (`#profileClassGrid`) in Hero Profile synced live to `drawAll`, `drawAfterimages`, `drawShopPreview`, HUD Hero Portrait, and Start Page hero art:
  - **Star Knight** (`knight`): `-20%` skill cooldowns + `+1` finisher coin; classic sword slash VFX.
  - **Silk Ranger** (`silk_ranger`): `+15%` walk speed + `2×` coin magnet (`0.28`); silver star-silk ribbon whip HIT VFX.
  - **Astral Mystic** (`astral_mystic`): `+2` fast-answer coins + `25s` Fever; golden rune-circle magic bolt HIT VFX.
  - **Sunstone Artificer** (`sunstone_artificer`): longer ranged HIT reach (`0.23`) + auto-magnet nearby stars/apples; amber gauntlet star-beam HIT VFX.
  - **Jade Brawler** (`jade_brawler`): 1-hit crate smash (`50` dmg) + crate shockwave (`0.19`); emerald crystal fist slam VFX + extra screen shake.
  - **Rendering & Balance Guards:** Kept `drawWalkingHeroSprite` leg-slicing exclusively on `hero_swordsman` (smooth bob/tilt walking for the 4 new classes), skipped `drawSwordOverlay` on non-Knight classes while keeping gear stats/hats/capes/wings/pet auras working, and verified none of the 5 classes skips the 1–3 tap math cadence.
- **Interactive Map Toys for Maps 3–5 (`js/biomes.js`, `js/world.js`, `js/entities.js`, `js/audio.js`):** Added walkable canvas-rendered toys for **Mushroom Forest** (springy spore bounce pads with puff particles & playful hop), **Crystal Cave** (musical crystal chimes playing pentatonic notes + shimmer), and **Dragon Castle** (hallway braziers/torches that ignite with animated warm flames & rising embers on run-by).
- **Verification:** `node --check` clean on all modified JS files + `sw.js`; `node tests/verify_v2_logic.js`: `47 passed, 0 failed` (including Asset & PWA budget guard + Milestone 2 regression suite).

## Milestone 3 — Gentle Addition & Subtraction Mode (`+` / `−`) & Final Verification (`feat/charm-5heroes-plusminus`)
- **Quest Mode Expansion (`js/mathEngine.js`, `js/missions.js`, `js/entities.js`, `js/storage.js`, `js/ui.js`, `js/main.js`, `js/parentReport.js`, `index.html`, `css/style.css`):**
  - Added optional **Addition (`+`)** and **Subtraction (`−`)** quest modes alongside `×` and `÷` via a compact 3-tab switcher (`#sessionsModeTabs`) in World Maps & Math Tables (`#sessionsModal`).
  - Added 10 gentle scaling levels (`ADDSUB_LEVELS`: Lv 1 `Within 10`, Lv 2 `Within 12`, Lv 3 `Within 15`, Lv 4 `Within 20`, Lv 5 `Within 30`, Lv 6 `Within 40`, Lv 7 `Within 50`, Lv 8 `Within 70`, Lv 9 `Within 90`, Lv 10 `Within 100`) with strictly non-negative subtraction (`a >= b`, `answer >= 0`), 4 unique non-negative choices, and 2-step scaffolded visual hints (Ten-Frame dots `<= 20` & Number-Line tens/ones jumps `> 20` with non-spoiling `scaffoldFooter`).
  - Reused all 5 biomes, 6-signpost clue hunts, 1–3 tap HIT cadence (including edge cases `0` and `1`), Victory Next/Replay mode preservation, and resume persistence (`resume.zones[].number` + `math.addSubProgress`).
  - Preserved all existing `×` and `÷` mastery stars, biome unlocks, and Parent Report `×1–×10` tables intact, while cleanly displaying `+` and `−` star/level progress (`#parentAddSubRow`).
- **HUD Polish & PWA Cache Bump (`css/style.css`, `js/ui.js`, `sw.js`):**
  - Anchored the toggleable 5-emote bar (`#emoteTray`) cleanly above `#emoteToggleBtn` (`z-index: 34`) so all 5 emotes stay unobstructed even while the Guided Tutorial banner is visible at `844×390`, and formatted `+`/`−` Mission Plaque titles concisely (`+≤10` / `−≤10`) with zero truncation.
  - Bumped `sw.js` `CACHE_NAME` to `starlight-meadows-v20` (initial `CORE_PRECACHE` shell remains `< 2 MB`).
- **Final Verification:**
  - `node --check`: clean across all modified JS files + `sw.js` + `tests/verify_v2_logic.js` + `tests/visual_smoke.js`.
  - `node tests/verify_v2_logic.js`: `48 passed, 0 failed` (covering `v6 → v7` 3-profile migration, Lucky Monster Card perks, RO emotes, Pet Bonding, Golden Wanted critter, Starfall Surprise, all 5 Hero Classes, WebP/PWA budget guard, Maps 3–5 toys, and 800+ randomized `+`/`−` non-negative generation/hint/Parent Report assertions).
  - `node tests/visual_smoke.js`: `30 screenshots captured, 0 issue(s)` at both Desktop (`1280×720`) and Mobile Landscape (`844×390`), plus live headless Chrome inspection of Silk Ranger in-world + crowned Sparky + popped-up RO emote bar + Hero Profile 5-class picker + Lucky Card badge + Addition selector (`0` overlaps).
- **Next Steps:** Review branch `feat/charm-5heroes-plusminus` (3 clean milestone commits off `main`) and open a PR / merge to `main` when ready.

## Live Browser QA Fixes & Policy Update (`feat/charm-5heroes-plusminus` — 28 Dec 2026)
- **Rules (`AGENTS.md`):** Explicitly required `node tests/visual_smoke.js` (`0 issue(s)`) **and** a live browser walkthrough for every new feature **and** every UI/HUD/movement/collision/modal/battle-flow bug fix at desktop (`1280×720`) and mobile landscape (`844×390`). Chrome-less workspaces must be noted as unverified/blocked rather than silently skipped.
- **Crash Fix (`js/world.js`):** Guarded `getScale()` against zero/non-finite `camera.mapW` and guarded `islandReturnPad` `ctx.createRadialGradient(...)` against non-finite coordinates/scale (fixes uncaught `TypeError` caught on reload in live browser QA).
- **UI/Layout Fixes (`css/style.css`, `js/ui.js`, `sw.js`, `tests/verify_v2_logic.js`):**
  - Added `position: relative` to `.profile-shell` (keeps `#closeProfileBtn` inside modal card), baseline-aligned all 5 Hero Class `ACTIVE` / `PICK FREE` pills, and kept local player slot meta on one line (`white-space: nowrap`).
  - Enabled scrolling on mobile landscape `.shop-shell`, hid `.sessions-subtitle`, shrunk the preview stage so shop cards appear above the fold, and moved `.shop-swing-btn` to the top-right sky corner (clears hero feet and Sparky's face/body).
  - Added `921–1120px` media rule so `#missionPlaque` clears `MAPS` with positive gaps on both sides at ~1029px.
  - Widened `.sessions-header` right padding (`48px`), formatted Coin Shop defense stat as `0%` (instead of `-0%`), shortened locked button text to `🔒 Map locked`, and prevented awkward wrapping on Start Page summary tokens.
  - Bumped `sw.js` `CACHE_NAME` to `starlight-meadows-v22` and updated the Milestone 3 cache regex check in `tests/verify_v2_logic.js`.
- **Verification:** `node --check` clean; `node tests/verify_v2_logic.js` `48 passed, 0 failed`; `node tests/visual_smoke.js` `30 screenshots captured, 0 issue(s)`; live browser walkthrough on `http://127.0.0.1:4173` confirmed `0` console errors, `39/39` network OK, clean Start Page summary, Hero Profile, Coin Shop, World Maps, and no HUD overlap at `1029×720`.
- **Minor Polish Left / Next Steps:**
  - On mobile `844×390` Coin Shop, `"Test Swing!"` still slightly grazes the top of hero hair/Sparky crown inside the compact preview box (consider placing it outside the canvas).
  - At `1029px`, `#missionPlaque` title trims `−≤10` behind ellipsis (still visible in the top-left pill `Meadow · −Lv1 ▾`).
  - Ready to commit/merge the working tree changes on `feat/charm-5heroes-plusminus` when desired.

## Live-Playtest Bugs & Visual Polish (v23 — 28 Dec 2026)
- **Gameplay & Math Fixes:**
  1. **Parent Report 0-Attempt Accuracy (`js/storage.js`, `js/mathEngine.js`, `js/parentReport.js`, `js/ui.js`):** Tracked explicit real `attempts` and `answeredCorrect` per table (`×1–×10`) and mode (`divide`, `add`, `sub`), guarded legacy fallback behind `!hasExplicitAttempts`, and rendered `—` (never `100%`) whenever `attempts === 0` across all 10 tables and `÷`/`+`/`−` pills.
  2. **Boss Round Reload Persistence (`js/storage.js`, `js/entities.js`, `js/main.js`):** Added `bossPhase` and `shieldActive` to `serializeResume()` and `sanitizeResume()`, persisted immediately on boss phase transitions, and restored exact Boss Round (Round 2 / Round 3), shield state, and phase HP fraction on reload.
  3. **Addition / Subtraction HIT Text & Near-Miss Distractors (`js/mathEngine.js`, `js/entities.js`):** Replaced multiplication `"group"` / `"Grouped"` wording on `+`/`−` HIT popups & plaque explanations with clear step-up wording (`Step up a → b → c (3 hits)`), and tightened `+`/`−` choices to realistic near-misses (`±1`, `±2`, `±3`, plus at most one `±10` slip on 2-digit problems, strictly `>= 0` and unique).
  4. **Biome Warp Table Sync (`js/mathEngine.js`, `js/main.js`, `js/ui.js`):** Unlocked each biome's `recommendedMultiplier` whenever that biome is unlocked (e.g., Crystal Cave at 6 stars immediately unlocks `×4`), synced Biome pills & Dev Lab warps to the biome's table, and guarded async `startSession` with a sequence token (`sessionLoadSeq`) so stale loads never overwrite newer warps.
  5. **Mode Switch Mid-Run Safety (`index.html`, `css/style.css`, `js/ui.js`):** Added a non-blocking `#sessionsConfirmBar` inside World Maps & Math Tables when switching quest modes (`×`, `÷`, `+`, `−`) on Stage 2+ (`Switch & Start Fresh` / `Keep Run`) with a clear confirmation toast.
  6. **Biome Toy / Battle Guard (`js/entities.js`, `js/biomes.js`):** Guarded Maps 3–5 interactive toys (`spore_pad`, `crystal_chime`, `castle_brazier`) against triggering during active math prompts, charged battles, or auto-route detours (`state.autoRoute`), while widening Mushroom Forest spore pad radius (`0.044`) for reliable manual triggering.
- **Equipment Preview & Visual Polish:**
  1. **Shop Preview Layering & Non-Knight Test Swing (`js/entities.js`, `js/ui.js`):** Added per-class `getHeroCosmeticSpread()` keeping wing roots and cape neck pinned snugly to hero shoulders while flaring wing span and cape hem cleanly behind wider sprites (Silk Ranger, Astral Mystic, Sunstone Artificer, Jade Brawler) and positioning the shield opposite the cape; updated **Test Swing** (`0.48s`) so all 4 non-Knight classes play their own signature attack VFX tinted by the equipped elemental weapon tier.
  2. **Overhead Speech Bubble Offset (`js/entities.js`):** Raised hero emote speech bubbles cleanly above the hero sprite + equipped hats/crowns/horns (`1.40×` base, `1.52×` hats/horns, `1.62×` wizard hat) so bubbles never cover the hero's face or body.
  3. **Dragon Castle Braziers & Warp Smoothness (`js/world.js`, `js/entities.js`, `js/assets.js`):** Redesigned Dragon Castle braziers with tall sculpted dark-iron pedestals, wrought-iron collar/brackets, deep fire bowls, smoldering ember beds, and layered animated flame tongues; added `img.decode()` pre-decoding on asset load and lazy `getWhiteFlash()` generation to eliminate warp hitching.
- **PWA & Verification:**
  - Bumped `sw.js` `CACHE_NAME` to `starlight-meadows-v23`.
  - Added v23 regression suite in `tests/verify_v2_logic.js`: `49 passed, 0 failed`.
  - `node --check` clean across all modified JS files + `sw.js` + `tests/verify_v2_logic.js`.
  - `node tests/visual_smoke.js`: `30 screenshots captured, 0 issue(s)` across Desktop (`1280×720`) and Mobile Landscape (`844×390`).
  - Live headless Chrome E2E verification (`1280×720`, `844×390`, and `390×844` portrait gate) + visual screenshot inspection verified `0` console exceptions, Parent Report `—` on 0 attempts, live reload Boss Round 2 restoration, Crystal Cave `×4` warp sync, Stage 2 mode-switch confirmation bar, Addition non-group HIT text, Silk Ranger Shop Preview cape/wing/shield + Test Swing whip, raised emote bubble above Dragon Horns, Dragon Castle tall iron braziers (`152ms` warp), and Portrait Rotate Gate.
- **Next Steps:** Ready to push `main` (and fast-forward/sync `feat/charm-5heroes-plusminus` if still needed).

## Checkpoint A — Attack Poses, Unique Class Skills (Q), Biome Skill Feel & Per-Hero Weapons (`feat/action-poses-skills-ux` — 28 Dec 2026)
- **5 Transparent Hero Attack-Pose Sprites (`assets/`, `js/assets.js`, `js/entities.js`):**
  - Converted all 5 `_atk.png` hero attack sprites into clean, transparent, foot-anchored `512×512` `.webp` files (`hero_swordsman_atk.webp` `69.2 KB`, `hero_silk_ranger_atk.webp` `71.7 KB`, `hero_astral_mystic_atk.webp` `67.1 KB`, `hero_sunstone_artificer_atk.webp` `60.5 KB` horizontally flipped to face right, `hero_jade_brawler_atk.webp` `75.4 KB`) and deleted all 5 raw `.png` files. (Note: `hero_astral_mystic_atk.webp` was reconstructed from the lossless contact sheet after an interrupted write; if the original 1024px PNG is restored from Drive Trash later, it can optionally be re-converted at source resolution.)
  - Registered all 5 `_atk` keys in `StarlightAssets.EXTRA_MANIFEST` (lazy-loaded on hero selection, keeping `sw.js` `CORE_PRECACHE < 2 MB`).
  - Executing `HIT!`, Class Skill (`Q`), Biome Skills (`3`–`6`), or Coin Shop `Test Swing` swaps the hero to their `_atk` pose for `0.35s` with a crisp `~7px` forward lunge, originates hit/ribbon/rune/beam/fist VFX from the raised hand/gauntlet/weapon tip, and hides idle sword/shield overlays during `_atk` frames.
- **Unique Hero Class Skill Button (`Q`) (`index.html`, `css/style.css`, `js/entities.js`, `js/ui.js`, `js/main.js`):**
  - Added `#skillClassBtn` (`Key: Q`, to the left of `HEAL`, unlocked from Map 1, `6s` base cooldown) switching icon, name, color, and effect per hero: **Star Knight** (`Star Guard` golden shield + counter-burst), **Silk Ranger** (`Silk Trap` web net slow + coin pull), **Astral Mystic** (`Portal Nova` golden rune AoE + crates), **Sunstone Artificer** (`Star Volley` homing golden star-missiles), and **Jade Brawler** (`Titan Smash` emerald shockwave + heavy shake + crate smash).
  - Moved Daily Quest keyboard shortcut from `Q` to `J` (`#dailyBtn`).
- **Distinct Biome Skill Feel (`js/entities.js`, `js/ui.js`):**
  - `FROST` (Map 2): icy dash + chill (`slowTimer`) + counts as `2` HIT taps (`hitSteps: 2`).
  - `SPIN` (Map 3): 360° whirlwind smashing nearby crates + bouncing critters + `+2` bonus coins.
  - `BEAM` (Map 4): long-range sniper laser from afar + counts as `2` HIT taps (`hitSteps: 2`).
  - `METEOR` (Map 5): dramatic meteor shower finishing remaining taps (`hitSteps: 3`) with heavy shake.
- **Per-Hero Customized Weapon Shop (`js/shop.js`, `js/ui.js`, `js/entities.js`):**
  - Kept Tier 1–5 weapon ownership & stats shared across the profile while dynamically adapting the Weapon sub-tab label, item names, custom SVGs, descriptions, and weapon-tinted VFX per hero (`Swords`, `Star-Silk Ribbons`, `Astral Rings`, `Solar Gauntlets`, `Crystal Fists`).
- **Verification:** `node --check` clean on `js/assets.js`, `js/shop.js`, `js/entities.js`, `js/ui.js`, `js/main.js`, `tests/verify_v2_logic.js`; `node tests/verify_v2_logic.js`: `50 passed, 0 failed`. Proceeding to Checkpoint B (full visual smoke & live browser walkthrough scheduled at Checkpoint B completion).

## Checkpoint B — Learning UX, Lively Stickers, Lucky Charm, Mobile Minimap & Locked Rules (`feat/action-poses-skills-ux` — 28 Dec 2026)
- **Movement & Option B Auto-Battle Hold (`js/main.js`, `js/entities.js`, `index.html`, `js/ui.js`):**
  - Removed open-ground canvas tap-to-walk (`setAutoRoute` on open ground) and `"Tap Ground /"` from `#controlsHint` and Tutorial Step 1; preserved Joystick, WASD/Arrows, `GO`, Big Map taps, tap-to-pet, and direct taps on Owl Sage / Bonus Chest / Return Pad / Bounce Pad / Monsters.
  - Tuned `encounterHold` (**Option B**): shortened hold to `2.0s` OR instant clear once hero walks `>= 0.055` away (not requiring both), and rendered **`⚔️ Tap FIGHT!`** above the nearest critter while held.
- **Cleaner Learning Flow & Dramatic Boss Signs (`index.html`, `css/style.css`, `js/ui.js`, `js/entities.js`, `js/world.js`):**
  - Upgraded Mission Plaque hierarchy: `Walk to Signpost: [equation]` is now larger, bolder, and centered with a prominent gold `.mission-clue-eq` badge, while `GO` is a compact secondary helper pill beside `HINT` and `STORY`.
  - Removed Stage 1–4 clear pop-out modal (`#stageSummaryModal` no longer auto-opens mid-run; replaced with crisp non-blocking toast + floating `🎉 Stage X/5 Clear!` banner; full Victory Modal reserved for Stage 5 Boss Clear).
  - Removed duplicate Monster Card pop-out modal: duplicate drops immediately award `+5🪙 +1⭐` (boss `+15🪙 +1⭐`) via clean floating popup only; full flip modal opens only for brand-new cards or first-time `✨ SHINY` upgrades.
  - Added dramatic Stage 5 Boss encounter signs: 2-second non-blocking `"⚠️ BOSS APPROACHING! 👑 [Boss Name]"` warning banner (`#bossWarningBanner`) with horn SFX + screen rumble, pulsing royal red-and-gold danger ring around the boss clearing (`js/world.js`), and pulsing `👑` crown markers on the minimap/big map & screen-edge badge.
- **Lively Stickers & Floating Lucky Charm Medallion (`js/storage.js`, `js/shop.js`, `js/entities.js`, `js/ui.js`, `index.html`, `css/style.css`):**
  - Added `collection.pinnedStickers` (up to 3 owned stickers, safely persisted inside existing schema v7) with bouncy peel-and-stick pinning in Hero Profile (`#profilePinnedStickers`), display chips on Start Page (`#startPinnedStickers`), an active sticker stamp button (`#emoteStickerBtn`) in the Emote Tray, Boss-clear auto-stamping overhead, and celebratory confetti bursts on reaching 3 / 6 / 10 stickers.
  - Added `drawLuckyCharmMedallion()` rendering the equipped Lucky Monster Card as a floating `~18–22px` circular medallion beside the hero's upper shoulder (opposite Sparky) in both the live world and Shop Preview (lazy-loading `monster.sprite`, adding `👑` glint for Boss cards, rainbow-prism rim + sparkle trail for `✨ SHINY` cards), plus a mini-icon badge (`#hudLuckyCardBadge`) on the bottom-right corner of the HUD hero portrait.
- **Mobile Landscape Minimap Collapse (`index.html`, `css/style.css`, `js/ui.js`, `js/entities.js`):**
  - Collapsed the top-right minimap card by default on mobile landscape (`max-height: 500px` or `max-width: 960px`) into a compact `🗺️` toggle button (`#minimapToggleBtn`), keeping the upper-right playfield unobstructed until tapped.
- **Guardrails, Locked Rules & PWA (`js/mathEngine.js`, `js/world.js`, `AGENTS.md`, `sw.js`):**
  - Passed `maxSum` from `generateAddSubProblem()` into `buildChoices()` so `+`/`−` distractors never exceed `maxSum`.
  - Fixed `World.drawBiomeToy()` culling bounds to use `camera.canvasW` / `camera.canvasH` (not `viewportW` / `viewportH`).
  - Added permanent **Section 5: Locked Gameplay & UX Decisions** (9 locked rules) to `AGENTS.md`.
  - Bumped `sw.js` `CACHE_NAME` to `starlight-meadows-v24` (keeping `CORE_PRECACHE < 2 MB`).
- **Verification:**
  - `node --check` clean on all modified JS files + `sw.js` + `tests/verify_v2_logic.js`.
  - `node tests/verify_v2_logic.js`: `51 passed, 0 failed` (including Asset/PWA budget guard and Checkpoint A + B regression suites).
  - `node tests/visual_smoke.js`: `30 screenshots captured, 0 issue(s)` across Desktop (`1280×720`) and Mobile Landscape (`844×390`).
  - Live headless Chrome E2E walkthrough (`1280×720`, `844×390`, and `390×844` portrait rotate gate) + visual inspection of screenshots confirmed `0` console errors, Silk Ranger `🕸️ TRAP` Class Skill + `_atk` pose + `🎀 Star-Silk Ribbons` Coin Shop + Test Swing, Floating Lucky Charm Medallion + HUD portrait badge, pinned stickers on Start Page/Profile + Emote sticker stamp + 3-sticker milestone, `"⚠️ BOSS APPROACHING!"` banner + red-gold boss ring + crown minimap, collapsed mobile landscape minimap with working `🗺️` toggle, and Portrait Rotate Gate.
- **Next Steps:** Review branch `feat/action-poses-skills-ux` (2 clean verified checkpoint commits off `main`) and open a PR / merge to `main` when ready.

## Mobile Landscape Character Change Visibility Fix (`main` — 28 Dec 2026)
- **Root Causes:**
  1. In mobile landscape (`@media (max-height: 520px), (max-width: 960px)`), `.hero-name { display: none; }` hid `#hudProfileBtn` completely, and `.hero-portrait-wrap` was a non-interactive `<div>`, leaving no visible or clickable way to open Hero Profile / Character Change.
  2. Inside `#profileModal`, `🌟 Hero Class` (`#profileClassGrid`) sat below `.profile-edit-card` and collapsed to 3 columns on `max-height: 450px`, pushing all 5 hero classes below the fold on `844×390`.
- **Fixes (`index.html`, `js/ui.js`, `css/style.css`, `sw.js`, `tests/verify_v2_logic.js`):**
  - Converted `.hero-portrait-wrap` into a clickable `<button id="hudPortraitBtn">` wired to `openProfileModal` (with coarse-pointer touch hit-area extension and accessible `aria-label`).
  - Replaced `.hero-name { display: none; }` on mobile landscape with compact visible `#hudProfileBtn` styling alongside `#hudSessionPill` inside the `232px` `.hud-top-left` budget (`12px` clean gap to `#missionPlaque`).
  - Moved `🌟 Hero Class` (`#profileClassGrid`) above `.profile-edit-card` in `#profileModal`, hid `.sessions-subtitle` on short viewports, and kept all 5 hero class cards in a single compact 5-column row above the fold on mobile landscape (`repeat(3, 1fr)` only below `600px` width).
  - Bumped `sw.js` `CACHE_NAME` to `starlight-meadows-v25` and added a regression test in `tests/verify_v2_logic.js`.
- **Verification:**
  - `node --check` clean on `js/ui.js`, `sw.js`, and `tests/verify_v2_logic.js`.
  - `node tests/verify_v2_logic.js`: `52 passed, 0 failed`.
  - `node tests/visual_smoke.js`: `30 screenshots captured, 0 issue(s)` across Desktop (`1280×720`) and Mobile Landscape (`844×390`).
  - Live headless Chrome walkthrough + screenshot inspection at `844×390` and `1280×720`: verified `#hudProfileBtn` and `#hudPortraitBtn` visible (`12px` gap to `#missionPlaque`), tapping portrait opens `#profileModal` with all 5 hero classes visible above the fold in 1 row, switching to Silk Ranger updates `#hudHeroPortrait` live, and `0` console errors.
