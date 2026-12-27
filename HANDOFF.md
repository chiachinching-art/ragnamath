# Handoff — Overnight Autonomous Run (`overnight/phase-3`)

## Ready for Review on `feat/phase4-5-completion`
### Package 10: Parent PIN Report (`js/parentReport.js`)
- **Features:** Local 4-digit PIN gate (default `1234`, changeable inside), live active study-time tracking, 5 KPI overview cards (Study Time, Accuracy, Table Stars, Daily Streak, Monster Cards), Weak Facts focus list, Per-Table `×1–×10` mastery/accuracy grid, and one-tap Save Export.
- **Verification:** `23 passed, 0 failed` (`node tests/verify_v2_logic.js`), syntax clean, browser smoke check passed (`0` console errors, `0` failed requests, PIN gate + dashboard verified on desktop `1280×720` & mobile `844×390`).

### Package 11: Division Reverse Quests (`js/mathEngine.js`, `js/missions.js`, `js/entities.js`, `js/ui.js`)
- **Features:** Mastery-gated `÷M` Reverse Quests (unlocked once Session `×M` has `1+` star or via `Unlock All`), quotient signposts (`1..10`), division Path Clues, Sharing-Groups visual hint (`What × M = dividend?`), and 1-tap-per-group combat hits.
- **Verification:** `24 passed, 0 failed` (`node tests/verify_v2_logic.js`), syntax clean, browser smoke check passed (`0` console errors, `0` failed requests, `16 ÷ 2 = 8` + sharing-groups hint + Sessions modal verified on desktop & mobile `844×390`).

### Package 12: Printable Certificate & Complete Sticker Album (`js/certificate.js`, `js/shop.js`, `js/ui.js`)
- **Features:** Expanded Complete Sticker Set to 10 collectible stickers with a dedicated `⭐ Stickers` Album tab, editable persisted hero name (`hero.name`), Printable Achievement Certificate modal (`@media print` clean paper output), and standalone `.svg` download for devices without a printer.
- **Verification:** `25 passed, 0 failed` (`node tests/verify_v2_logic.js`), syntax clean, browser smoke check passed (`0` console errors, `0` failed requests, 10 stickers + live `"Eeson"` name update verified on desktop & mobile `844×390`).

### Package 13: PWA Offline Service Worker & Install Prompt (`sw.js`, `js/pwa.js`, `manifest.json`)
- **Features:** Offline app-shell precache (`<2MB` initial budget verified in tests) + runtime caching for lazy-loaded biome WebPs, `beforeinstallprompt` install button in Settings, iOS Add-to-Home-Screen hint, and live offline cache status (`✅ Offline cache active — works even without Wi-Fi!`).
- **Verification:** `26 passed, 0 failed` (`node tests/verify_v2_logic.js`), `sw.js` + all `js/*.js` pass `node --check`, browser smoke check passed (`0` console errors, `0` failed requests, `manifest.json` & `sw.js` HTTP 200 on desktop `1280×720` & mobile `844×390`).

## Merged on `main` (Safe & Pushed — `726292c`)
- **Phase 2 — Save Versioning & Export/Import** (`01323e4` on `origin/main`):
  - `js/storage.js` (`starlight_save_v1`, `schemaVersion: 1`, legacy migration, strict clamping, atomic import/export, two-tap reset confirm).
  - Baseline verified: `13 passed, 0 failed`.

## Ready for Review on `overnight/phase-3`
### Package 1: Data-Driven Biome Engine + Arctic Pairs (Map 2)
- **Assets converted to WebP & cleaned up:**
  - `assets/map_arctic_pairs.webp` (2688×1512, 503.8 KB)
  - `assets/monster_penguin.webp` (512×512, 24.1 KB, alpha preserved)
  - `assets/monster_seal.webp` (512×512, 22.2 KB, alpha preserved)
  - `assets/monster_fox.webp` (512×512, 28.3 KB, alpha preserved)
  - `assets/boss_polar_bear.webp` (512×512, 36.4 KB, alpha preserved)
  - `assets/npc_snowy_owl.webp` (512×512, 27.3 KB, alpha preserved)
  - Removed the 6 raw `Gemini_Generated_Image_*` files from `assets/`.
- **Data-Driven Architecture (`js/biomes.js`, `js/assets.js`, `js/world.js`, `js/missions.js`, `js/entities.js`, `js/ui.js`, `js/main.js`):**
  - Added `window.StarlightBiomes` defining Windmill Meadow + Arctic Pairs (monsters, bosses, taunts, NPCs, polygons, bridges, Ice Slide ramp, waves, palettes).
  - Added lazy biome asset loading (`StarlightAssets.ensureBiomeLoaded`) plus SVG placeholder support for future biomes.
  - Added World Map selector bar inside the Sessions modal so kids can enter Arctic Pairs (×2 Doubles focus) directly.
- **Verification:** `14 passed, 0 failed` (`node tests/verify_v2_logic.js`), all `js/*.js` pass `node --check`, browser smoke check passed on desktop (`1280×720`) & mobile landscape (`844×390`) with `0` console errors and `0` failed requests.

### Package 2: Monster Collection Album (`js/collection.js`)
- **Features:** Data-driven Monster Card Album pulling automatically from `StarlightBiomes`; silhouettes (`???`) unlock to full-colour cards after first defeat, recording defeated counts and mastered multiplication facts; 3-star biome clears or Boss Speed Crits unlock holographic `✨ SHINY` cards.
- **UI & Persistence:** Top-left `🃏 0/8` HUD pill (and hotkey `C`), biome filter tabs, live discovery popups/toasts, saved in `StarlightStorage` (`collection.monsters`).
- **Verification:** `15 passed, 0 failed` (`node tests/verify_v2_logic.js`), syntax clean, browser smoke check passed (`0` console errors, `0` failed requests, live discovery `0/8 → 1/8` verified on desktop & mobile `844×390`).

### Package 3: Coin Shop (`js/shop.js`)
- **Features:** Kid-friendly cosmetics shop (Hero Capes with animated fluttering cloak on canvas, Sword Skins styling slash arcs, Sparky Skins with custom halo/particles, Collectible Stickers tray) plus `🪄 50/50 Star Wand` helper consumable usable in `#mathBar` to hide 1 wrong choice gently.
- **UI & Persistence:** Top-left clickable `🪙 0 🛍️` pill (and hotkey `P`), 5 category tabs, live coin balance & equip state persisted in `StarlightStorage` (`shop.owned`, `shop.equipped`, `shop.consumables.fiftyFifty`, `collection.stickers`).
- **Verification:** `16 passed, 0 failed` (`node tests/verify_v2_logic.js`), syntax clean, browser smoke check passed (`0` console errors, `0` failed requests, verified cape purchase/equip + wand purchase on desktop & mobile `844×390`).

### Package 4: Daily Quest & Gentle Streak (`js/daily.js`)
- **Features:** 6-spell Daily Quest (`5–10 min`), child-chosen reward goal (`Treasure Pouch +50🪙`, `Helper Wands +2🪄/+15🪙`, or `Star Collector +3⭐/+25🪙`), and gentle daily streak with automatic 1-day Grace Day protection (never punishes missed days).
- **UI & Persistence:** Top-left `🎯 0/6` / `CLAIM!` pill (and hotkey `Q`), Daily Quest modal with progress bar & reward selector, persisted in `StarlightStorage` (`daily`).
- **Verification:** `17 passed, 0 failed` (`node tests/verify_v2_logic.js`), syntax clean, browser smoke check passed (`0` console errors, `0` failed requests, verified reward selection + progress `0/6 → 1/6` + `🔥 1-Day Streak` on desktop & mobile `844×390`).

### Package 5: Smarter Learning for Weak Facts (`js/mathEngine.js`, `js/storage.js`, `js/ui.js`)
- **Features:** Canonical commutative fact tracking (`3 × 7` & `7 × 3` share `'3x7'`), Leitner spaced-repetition queue (`box 0..4`, resurfacing due missed facts in flipped order with positive `🌟 Practice Boost!` banner), upgraded pedagogical near-miss distractors, visual array grids + `🔄 Flip trick` badges in hint cards, and a `Tricky Facts Boost` practice mode in Owl Sage's Spellbook.
- **Layout Polish:** Fixed desktop `.hud-top-center` width (`43.8px` clear gap from `#sessionsBtn`) and mobile landscape `#hintCard` scrolling/spacing.
- **Verification:** `18 passed, 0 failed` (`node tests/verify_v2_logic.js`), syntax clean, browser smoke check & layout re-verification passed (`0` console errors, `0` failed requests on desktop `1280×720` & mobile `844×390`).

### Package 6: Voice Reading Toggle (`js/voice.js`)
- **Features:** Kid-friendly English read-aloud (`What is 3 times 7?`) via Web Speech API (`SpeechSynthesis`), Settings toggle (`#settingsVoiceToggle`), hotkey `V`, repeat-aloud speaker buttons (`#voiceSpeakBtn`, `#practiceVoiceBtn`), and graceful no-throw fallback when `SpeechSynthesis` is unavailable.
- **Verification:** `19 passed, 0 failed` (`node tests/verify_v2_logic.js`), syntax clean, browser smoke check passed (`0` console errors, `0` failed requests on desktop `1280×720` & mobile `844×390`).

### Package 7: Content Expansion — Mushroom Forest (Map 3)
- **Data-Driven Biome (`js/biomes.js`, `js/assets.js`):** Added `mushroom_forest` (×3 Triple-Star focus, Firefly Pond Island, Mega Bounce Cap trampoline, Log Bridge, glowing spore ambient weather, Puffcap Guide NPC, Lantern Firefly, Bouncy Bog-Frog, Swirl-Shell Snail, and **King Sporecap** 2-phase boss) using clean styled SVG placeholders.
- **Verification:** `20 passed, 0 failed` (`node tests/verify_v2_logic.js`), syntax clean, browser smoke check passed (`0` console errors, `0` failed requests, `12/12` album images loaded, combat + discovery verified on desktop `1280×720` & mobile `844×390`).

### Package 8: Content Expansion — Crystal Cave (Map 4)
- **Data-Driven Biome (`js/biomes.js`, `js/assets.js`):** Added `crystal_cave` (×4 Double-Double focus, Geode Island, Crystal Warp pad, Crystal Bridge, crystal-glint ambient weather, Professor Geode NPC, Echo Star-Bat, Gem-Miner Mole, Prism Golem, and **Emperor Prism-Golem** 2-phase boss) using clean styled SVG placeholders.
- **Verification:** `21 passed, 0 failed` (`node tests/verify_v2_logic.js`), syntax clean, browser smoke check passed (`0` console errors, `0` failed requests, `16/16` album images loaded, combat + discovery verified on desktop `1280×720` & mobile `844×390`).

### Package 9: Content Expansion — Dragon Castle (Map 5)
- **Data-Driven Biome (`js/biomes.js`, `js/assets.js`):** Added `dragon_castle` (×5 High-Five focus, Castle Moat Island, Dragon Lift pad, Royal Drawbridge, golden ember ambient weather, Sir Ember Mentor NPC, Sir Squishy Slime, Sparkling Baby Wyvern, Castle Stone Guardian, and **Grand Dragon Ignis** 2-phase finale boss) using clean styled SVG placeholders.
- **Verification:** `22 passed, 0 failed` (`node tests/verify_v2_logic.js`), all 14 `js/*.js` files pass `node --check`, end-to-end browser smoke check passed (`0` console errors, `0` failed requests, `20/20` album images loaded across all 5 biomes & 6 filter tabs, combat + discovery verified on desktop `1280×720` & mobile `844×390`).

## Needed Art (To Generate Next)
All new biomes below are 100% playable right now using temporary SVG placeholders. Once generated, drop compressed `.webp` files into `assets/` and remove `placeholderOnly: true` in `js/assets.js`.

### Biome 3 — Mushroom Forest (storybook hand-painted RPG style, matching Windmill Meadow / Arctic Pairs)
- `assets/map_mushroom_forest.webp` — `2688×1512` (16:9, RGB, `<550KB`), top-down twilight mushroom forest with giant toadstool house NW (`0.08–0.30, 0.05–0.24`), glowing firefly pond & island NE (`cx: 0.77, cy: 0.20`), brook flowing south-east, log bridge (`0.56–0.80, 0.45–0.58`), and spacious clearings.
- `assets/monster_firefly.webp` — `512×512` RGBA transparent WebP (`<60KB`), cute glowing emerald-gold lantern firefly creature.
- `assets/monster_frog.webp` — `512×512` RGBA transparent WebP (`<60KB`), cute bouncy leaf-green tree frog wearing a tiny mushroom cap or scarf.
- `assets/monster_snail.webp` — `512×512` RGBA transparent WebP (`<60KB`), cute smiling forest snail with a glowing purple spiral shell.
- `assets/boss_mushroom_king.webp` — `512×512` RGBA transparent WebP (`<80KB`), cheerful giant spotted toadstool monarch wearing a golden crown.
- `assets/npc_mushroom_sprite.webp` — `512×512` RGBA transparent WebP (`<60KB`), friendly Puffcap mushroom guide NPC holding a glowing lantern.

### Biome 4 — Crystal Cave (storybook hand-painted RPG style)
- `assets/map_crystal_cave.webp` — `2688×1512` (16:9, RGB, `<550KB`), top-down amethyst & sapphire crystal cavern with crystal spire cluster NW (`0.08–0.30, 0.05–0.24`), subterranean geode lake & island NE (`cx: 0.77, cy: 0.20`), glowing stream east, crystal bridge (`0.56–0.80, 0.45–0.58`), and open cavern clearings.
- `assets/monster_bat.webp` — `512×512` RGBA transparent WebP (`<60KB`), cute friendly violet Echo Star-Bat with glowing ear tufts.
- `assets/monster_mole.webp` — `512×512` RGBA transparent WebP (`<60KB`), cute Gem-Miner Mole wearing a golden lantern helmet holding a crystal.
- `assets/monster_crystal_golem.webp` — `512×512` RGBA transparent WebP (`<60KB`), friendly chunky blue-violet Prism Golem with sparkling quartz shoulders.
- `assets/boss_crystal_wyrm.webp` — `512×512` RGBA transparent WebP (`<80KB`), crowned giant Emperor Prism-Golem boss with amethyst & rainbow crystal aura.
- `assets/npc_gem_gnome.webp` — `512×512` RGBA transparent WebP (`<60KB`), friendly Professor Geode wizard-gnome with crystal spectacles.

### Biome 5 — Dragon Castle (storybook hand-painted RPG style)
- `assets/map_dragon_castle.webp` — `2688×1512` (16:9, RGB, `<550KB`), top-down warm fairytale stone castle courtyard with castle keep tower NW (`0.08–0.30, 0.05–0.24`), glowing golden moat & island NE (`cx: 0.77, cy: 0.20`), royal drawbridge (`0.56–0.80, 0.45–0.58`), banners, and spacious courtyards.
- `assets/monster_knight_slime.webp` — `512×512` RGBA transparent WebP (`<60KB`), cute cheerful royal-blue Sir Squishy Slime wearing a shiny toy knight helmet.
- `assets/monster_baby_wyvern.webp` — `512×512` RGBA transparent WebP (`<60KB`), cute friendly orange-gold Sparkling Baby Wyvern puffing tiny stars.
- `assets/monster_stone_guardian.webp` — `512×512` RGBA transparent WebP (`<60KB`), friendly rounded Castle Stone Guardian golem with glowing golden runes.
- `assets/boss_dragon_lord.webp` — `512×512` RGBA transparent WebP (`<80KB`), cheerful crowned Grand Dragon Ignis monarch with golden scales and royal cape.
- `assets/npc_castle_knight.webp` — `512×512` RGBA transparent WebP (`<60KB`), friendly Sir Ember Mentor knight NPC holding a glowing starlight scroll.

## Next Steps After Review
1. Review & merge `feat/phase4-5-completion` into `main` once ready.
2. Generate the Needed Art packs above (Mushroom Forest, Crystal Cave, Dragon Castle) when ready, compress to WebP (`2688×1512` maps, `512×512` RGBA sprites), drop into `assets/`, and remove `placeholderOnly: true` in `js/assets.js`.
3. Family playtest across desktop + phone/tablet (Phase 1 gate: Eeson completes a session in 8–12 min with zero frustration!).

## Rules
- Keep vanilla HTML/CSS/JS, no build step, WebP assets, initial load `<2MB`.
- Kid-friendly: wrong answer/zone never punishes or resets progress; no timer pressure by default; no ads/accounts/chat/IAP.
- Never force-push `main`.
