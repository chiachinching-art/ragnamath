# Handoff — Starlight Meadows (`main`)

- **Current Branch:** `main` (merged `feat/ux-combat-mobile-polish-v44` (v44) + `feat/spelling-mix-mode-v43` (v43) + `feat/monster-atk-poses-all-maps-v42` (v42))
- **PWA Cache (`sw.js`):** `starlight-meadows-v44` (`CORE_PRECACHE`: `44 files, < 3 MB`, added `./js/spellingEngine.js` in exact 1:1 order with `index.html`; all 15 regular monster `_atk.webp` sprites, Maps 2–5, extra heroes/pets, all hero `_atk` poses, and all 5 Boss idle/`_atk`/`_skill` sprites strictly lazy-loaded via `EXTRA_MANIFEST`; PeerJS strictly lazy-loaded on demand)
- **Save Schema (`js/storage.js`):** `schemaVersion: 9` (`starlight_save_v1`, 3 local player slots, forward migrations `v1 → v9`, per-profile `spelling: { subjectMode: 'mix', levelOverride: null, wordStats: {}, totalAnswered: 0 }`; all existing v1–v8 saves, coins, gear & math mastery preserved)
- **Live Public URL:** `https://chiachinching-art.github.io/ragnamath/` (GitHub Pages from `main`)
- **Tests:** `83/83` logic tests pass (`node tests/verify_v2_logic.js`) · `34 screenshots captured, 0 issue(s)` (`node tests/visual_smoke.js` across `1280×720`, `844×390`, and `390×844` portrait gate) · `node --check` clean on all modified `js/*.js` + `sw.js` · Live browser walkthrough (`1280×720`, `844×390`) + headless CDP `844×320` E2E verification passed (`0` console errors, `0` page exceptions).

## UX, Equipment, Android Mobile & Combat Polish (`v44`)
- **Equipped Gear Reflected During Hero Actions (`js/entitiesCosmetics.js`):** Kept equipped Shields mounted during `_atk` frames (braced cleanly so face/hand stay unobstructed) and added `drawHeroAttackWeaponAura` (elemental blade arc / gauntlet-orb ring + 4-point star crest + orbiting sparks in the equipped weapon's tier colors) across all 5 hero classes in both Shop `Test Swing!` and live combat `HIT!`.
- **Android Chrome Settings & Parent Report Stability (`css/style.css`, `index.html`, `js/ui.js`, `js/uiModals.js`):** Switched all modal shells to `max-height: min(90vh, calc(100dvh - 16px))` with `overscroll-behavior: contain`, disabled `backdrop-filter` on touch/compact viewports with `translateZ(0)` layer isolation so Android Chrome never blanks scrolled `.glossy-btn` buttons, pinned sticky `✕` close buttons on Settings & Parent Report, added `#closeParentDoneBtn` at the bottom of Parent Report, and removed a stray `}` in `css/style.css`.
- **Anchored Signposts & Slimmer Top Mobile HUD (`js/world.js`, `css/style.css`):** Removed the `plaqueRect` downward-push hack that detached Signpost `7` from its ground circle on phone landscape; compacted `#missionPlaque` (`~75px` tall at `844×390`) and `.toast-banner` (`top: 76px` / `44px` in battle focus) so the upper playfield stays open.
- **Livelier All-Tier Combat & Tappable Top `Tap HIT!` Pill (`js/entitiesCombat.js`, `js/entities.js`, `js/ui.js`):** Enabled 1 Back-and-Forth Clash on Stage 1 Light monsters (`maxClashes = 1` for tiers 1–2, `2` for Heavy/Boss), cleared post-modal `thinkingShieldTimer` and `safeSpawnTimer` when actively hitting a charged monster so Clash wind-up triggers promptly at `0.14s`, made `hitStopTimer` frame-rate-independent with punchier recoil/shake, and wired `#questGoBtn` (`Tap HIT!`) to execute hits directly during combat.
- Bumped `sw.js` `CACHE_NAME` to `starlight-meadows-v44`.

## Mix Mode: Math + British English Spelling (`v43` Phase 1)
- **Dedicated British English Spelling Engine (`js/spellingEngine.js` → `window.StarlightSpelling`):**
  - Curated 10-level British English word bank (`14` words/level = `140` words, including `COLOUR`, `GREY`, `BISCUIT`, `FAVOURITE`, `MUM`, `CENTRE`): Levels 1–5 missing 1–2 letters with real-word collision filtering (`COMMON_WORDS` avoids `COT`, `BAG/BIG`, `HOT/HIT`, `PAN/PIN`), Levels 6–10 4-choice full-word recognition with curated misspellings.
  - Smart Mix pacing (`pickNextSubject`) alternates naturally between Math and Spelling and never deals more than 2 identical subjects consecutively; per-word stats (`correct`, `misses`, `streak`) stay strictly isolated inside `save.spelling` so Spelling solves never pollute Math accuracy or Parent Report weak-facts while still awarding coins and Daily Quest credit.
- **Save Schema `v8 → v9` & Per-Player Settings (`js/storage.js`, `index.html`, `js/ui.js`, `js/uiModals.js`):**
  - Added per-profile `Subject Mode` (`Mix (Math + Spelling)` [Default] / `Math Only` / `Spelling Only`) and `Spelling Level` (`Auto (Match Math)` [Default] or `Level 1`–`Level 10`) in Settings; preserved across profile switches and export/import.
- **Spelling Battle Card, British Voice & Combat HIT! Callouts (`js/voice.js`, `js/uiModals.js`, `js/entitiesCombat.js`, `js/main.js`, `css/style.css`):**
  - Resolves Math vs. Spelling across monster encounters, Boss rounds, Bonus Chests, and `HEAL` spells (Map Signposts stay simple number navigation clues; Co-op remains 100% compatible with zero new packet types).
  - Storybook Picture Clue Badge (game sprite with instant emoji fallback) + `🔊 Say Again` pill + auto-spoken British English (`en-GB`, works even when global Voice Read-Aloud is off, respects audio mute). Pressing `V` during a Spelling card triggers `Say Again` without toggling Voice Read-Aloud.
  - Abstract words (`DIFFERENT`, `FAVOURITE`, `ADVENTURE`, `MAGIC`, `WORLD`, etc.) show their clue sentence immediately; wrong guesses wobble gently and open the clue without auto-crossing out an extra choice; actively tapping `💡 HINT` (`H`) shows/speaks the clue and crosses out at most 1 wrong choice once per question (never removing the answer, always keeping ≥ 2 active choices).
  - Correct answers pop the completed word with sparkles (`✨ CAT! ✨`) and speak a cheerful confirmation (`"C, A, T — Cat!"`); HIT! taps preserve v40/v41/v42 hit caps (2–4 taps), `_atk` poses & Clash parries while spelling letters (`C! → A! → T! → CAT! ✨`) or cycling syllables (`DRAG! → ON! → DRAGON! ✨`).
  - Bumped `sw.js` `CACHE_NAME` to `starlight-meadows-v43`.

## Combat Phase 2 — All 15 Regular Monster Attack Poses Across 5 Maps (`v42`)
- **15 Hand-Painted Regular Monster Attack Sprites (`assets/monster_*_atk.webp`, `js/assets.js`):**
  - Compressed transparent `512×512` (`< 80 KB` each, `36–56 KB`) `_atk.webp` sprites for every regular monster across Maps 1–5 (`acorn`, `turnip`, `tortoise`, `penguin`, `seal`, `fox`, `firefly`, `frog`, `snail`, `bat`, `mole`, `crystal_golem`, `knight_slime`, `baby_wyvern`, `stone_guardian`), registered in `StarlightAssets.EXTRA_MANIFEST` with exact `{ cx, footY }` anchors (strictly lazy-loaded, never in `CORE_PRECACHE`).
- **Combat Attack-Pose Swap & Wave Lazy-Preload (`js/entitiesBoss.js`, `js/entities.js`, `AGENTS.md`):**
  - `getMonsterDrawSpriteKey` swaps regular monsters into `${sprite}_atk` during `windup`, `strike`, `recover`, and `chargeState === 'charge'` with safe fallback to idle art; `preloadBossPoses(m)` lazy-preloads wave `_atk` sprites on spawn for flicker-free combat swaps. Documented the zero-drag-and-drop Gemini API sprite workflow in `AGENTS.md`.

## Previous Milestones (`v33–v41`)
- **Combat Text Clarity, Fast-Tap Clash & Character Scale (`v41`)** · **Interactive Monster Combat & Co-op Team Clash (`v40`)** · **Unified Hand-Painted Hero Roster (`v39`)** · **Hero Sync & Battle-HUD Polish (`v38`)** · **Stage-5 Boss Idle Sprites (`v37`)** · **Surprise `+ / −` in Adventures (`v36`)** · **UI & Mobile Layout Polish (`v35`)** · **Fiercer Monster Sprites (`v34`)** · **Persistent On-Hero Equipment & 3-Beat Strikes (`v33`)**.

## Known Issues & Next Steps
- **Restrictive NAT / UDP-blocked networks (environmental limit of zero-backend P2P):** Co-op uses direct WebRTC DataChannels with Google + Cloudflare STUN; guests time out cleanly after `15s` when UDP/mDNS is blocked.
- **Next:** Merged and pushed to `main` (`starlight-meadows-v43`, live on GitHub Pages) with both v42 monster attack poses and v43 Mix Mode (Math + British English Spelling) active together.
