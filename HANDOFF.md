# Handoff — Starlight Meadows (`main`)

Current Branch: `main` (Phases 2–5 + Audit Hardening + Playtest UX Polish merged & verified)
Live Public URL: `https://chiachinching-art.github.io/ragnamath/` (GitHub repo set to Public + GitHub Pages deployed from `main`)
Tests: `34 passed, 0 failed` (`node tests/verify_v2_logic.js`), `0` console/network errors on desktop (`1280×720`) & mobile landscape (`844×390`).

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
All 5 Biome map backgrounds, all 20 monsters/bosses, all 5 guide NPCs, and all 8 companion pets (`pet_dragon`, `pet_slime_pup`, `pet_owl_chick`, `pet_dino`, `pet_kitsune`, `pet_unicorn`, `pet_phoenix`, `pet_solar_dragon`) are now 100% hand-painted, transparent/compressed WebP assets — zero placeholder sprites remain!

## Rules
- Keep vanilla HTML/CSS/JS, no build step, WebP assets, initial load `<2MB`.
- Kid-friendly: wrong answer/zone never punishes or resets progress; no timer pressure by default; no ads/accounts/chat/IAP.
- Never force-push `main`.

## Equipment Progression (Muse, local — not pushed yet)
- Battle gear tiers 1–5 per map in Coin Shop: Sword (power/knockback/stun + bonus finisher coins, never skips skip-count taps), Shield (10–42% less damage), Boots (+6–22% walk speed), Armour (+20–130 max HP); pet power scales finisher assist coins/heal pets.
- Balance: Tier 1 gear 20 coins each (~3–5 Meadow fights); tiers 45/70/95/120. Higher-tier gear unlocks after exploring its map. Recommended gear tier shown in shop loadout + biome pills (Map 2 = Tier 1 … Map 5 = Tier 4) — tip only, never a hard gate/paywall.
- Less grind: maps unlock by total mastery stars (Map 2: 2, Map 3: 4, Map 4: 6, Map 5: 9) OR old session unlock, whichever first; existing progress preserved. Improving/replaying sessions counts.
- Save schema v2: `shop.equipped.shield/boots/armour` added with v1→v2 migration; progress/coins/owned items preserved.
- Files touched: `js/shop.js`, `js/entities.js`, `js/biomes.js`, `js/mathEngine.js`, `js/storage.js`, `js/ui.js`, `index.html`, `css/style.css`, `tests/verify_v2_logic.js`.
- Next: Eeson playtest — can he afford first gear in one short session, does gear tip read clearly, is map unlock pace fun? Then push branch.
