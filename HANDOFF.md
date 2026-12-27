# Handoff — Starlight Meadows (`main`)

Current Branch: `main` (Phases 2–5 + Audit Hardening + Playtest UX Polish merged & verified)
Live Public URL: `https://chiachinching-art.github.io/ragnamath/` (GitHub repo set to Public + GitHub Pages deployed from `main`)
Tests: `28 passed, 0 failed` (`node tests/verify_v2_logic.js`), `0` console/network errors on desktop (`1280×720`) & mobile landscape (`844×390`).

## Completed & Merged on `main`
- **Phase 2 — Core Progression & Retention:**
  - Versioned Save Engine (`js/storage.js`, `starlight_save_v1`, `schemaVersion: 1`, legacy migration, export/import, two-tap reset).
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

## Needed Art (To Generate Next)
Maps 3–5 are 100% playable right now using temporary SVG placeholders. Once generated, drop compressed `.webp` files into `assets/` and remove `placeholderOnly: true` in `js/assets.js`.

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

## Rules
- Keep vanilla HTML/CSS/JS, no build step, WebP assets, initial load `<2MB`.
- Kid-friendly: wrong answer/zone never punishes or resets progress; no timer pressure by default; no ads/accounts/chat/IAP.
- Never force-push `main`.
