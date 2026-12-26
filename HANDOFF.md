# Handoff — Overnight Autonomous Run (`overnight/phase-3`)

## Merged on `main` (Safe & Pushed)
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

## Needed Art (To Generate Next)
*(Will be populated as new placeholder biomes/content are added below.)*

## Rules
- Keep vanilla HTML/CSS/JS, no build step, WebP assets, initial load `<2MB`.
- Kid-friendly: wrong answer/zone never punishes or resets progress; no timer pressure by default; no ads/accounts/chat/IAP.
- Never force-push `main`.
