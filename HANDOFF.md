# Handoff — Starlight Meadows (`feat/spelling-mix-mode-v43`)

- **Current Branch:** `feat/spelling-mix-mode-v43` (isolated worktree from `main` `f183c87`: **v43 Phase 1 — Mix Mode: Math + British English Spelling Default**)
- **PWA Cache (`sw.js`):** `starlight-meadows-v43` (`CORE_PRECACHE`: `44 files, < 3 MB`, added `./js/spellingEngine.js` in exact 1:1 order with `index.html`; Maps 2–5, extra heroes/pets, hero `_atk` poses, and Boss sprites remain strictly lazy-loaded; PeerJS lazy-loaded on demand)
- **Save Schema (`js/storage.js`):** `schemaVersion: 9` (`starlight_save_v1`, 3 local player slots, forward migrations `v1 → v9`, per-profile `spelling: { subjectMode: 'mix', levelOverride: null, wordStats: {}, totalAnswered: 0 }`; all existing v1–v8 saves, coins, gear & math mastery preserved)
- **Live Public URL:** `https://chiachinching-art.github.io/ragnamath/` (GitHub Pages from `main`)
- **Tests:** `80/80` logic tests pass (plus 1 environment-only alert in `Asset & PWA budget guard` from two untracked `.jpg` files placed in the worktree's `assets/` folder outside this branch; not staged or committed) · `34 screenshots captured, 0 issue(s)` (`node tests/visual_smoke.js` across `1280×720`, `844×390`, and `390×844` portrait gate including missing-letter & Level 10 full-word Spelling battle modals) · `node --check` clean on all modified/added `js/*.js` + `sw.js` · Live headless Chrome E2E walkthrough passed at `1280×720` and `844×390` (`0` console errors, `0` page exceptions).

## Mix Mode: Math + British English Spelling (`v43` Phase 1)
- **Dedicated British English Spelling Engine (`js/spellingEngine.js` → `window.StarlightSpelling`):**
  - Curated 10-level British English word bank (`14` words/level = `140` words, including `COLOUR`, `GREY`, `BISCUIT`, `FAVOURITE`, `MUM`, `CENTRE`): Levels 1–5 missing 1–2 letters with real-word collision filtering (`COMMON_WORDS` prevents `COT`, `BAG/BIG`, `HOT/HIT`, `PAN/PIN`), Levels 6–10 4-choice full-word recognition with curated misspellings.
  - Smart Mix pacing (`pickNextSubject`) alternates naturally between Math and Spelling and never deals more than 2 identical subjects consecutively; per-word stats (`correct`, `misses`, `streak`) stay strictly isolated inside `save.spelling` so Spelling solves never pollute Math accuracy or Parent Report weak-facts while still awarding coins and Daily Quest credit.
- **Save Schema `v8 → v9` & Per-Player Settings (`js/storage.js`, `index.html`, `js/ui.js`, `js/uiModals.js`):**
  - Added per-profile `Subject Mode` (`Mix (Math + Spelling)` [Default] / `Math Only` / `Spelling Only`) and `Spelling Level` (`Auto (Match Math)` [Default] or `Level 1`–`Level 10`) in Settings; preserved across profile switches and export/import.
- **Spelling Battle Card, British Voice & Combat HIT! Callouts (`js/voice.js`, `js/uiModals.js`, `js/entitiesCombat.js`, `js/main.js`, `css/style.css`):**
  - Resolves Math vs. Spelling across monster encounters, Boss rounds, Bonus Chests, and `HEAL` spells (Map Signposts stay simple number navigation clues; Co-op remains 100% compatible with zero new packet types).
  - Crisp storybook Picture Clue Badge (game sprite with instant emoji fallback) + `🔊 Say Again` pill + auto-spoken British English (`en-GB`, works even when global Voice Read-Aloud is off, respects audio mute). Pressing `V` during a Spelling card triggers `Say Again` without toggling Voice Read-Aloud.
  - Abstract words (`DIFFERENT`, `FAVOURITE`, `ADVENTURE`, `MAGIC`, `WORLD`, etc.) show their kid-friendly clue sentence immediately; wrong guesses wobble gently and open the clue without auto-crossing out an extra choice; actively tapping `💡 HINT` (`H`) shows/speaks the clue and gently crosses out at most 1 wrong choice once per question (never removing the answer, always keeping ≥ 2 active choices).
  - Correct answers pop the completed word with sparkles (`✨ CAT! ✨`) and speak a cheerful confirmation (`"C, A, T — Cat!"`); HIT! taps preserve v40/v41 hit caps (2–4 taps) & Clash parries while spelling letters for 1-syllable words (`C! → A! → T! → CAT! ✨`) or cycling syllables (`DRAG! → ON! → DRAGON! ✨`).
  - Bumped `sw.js` `CACHE_NAME` to `starlight-meadows-v43`.

## Previous Milestones (`v33–v41`)
- **Combat Text Clarity, Fast-Tap Clash & Character Scale (`v41`)** · **Interactive Monster Combat & Co-op Team Clash (`v40`)** · **Unified Hand-Painted Hero Roster (`v39`)** · **Hero Sync & Battle-HUD Polish (`v38`)** · **Stage-5 Boss Idle Sprites (`v37`)** · **Surprise `+ / −` in Adventures (`v36`)** · **UI & Mobile Layout Polish (`v35`)** · **Fiercer Monster Sprites (`v34`)** · **Persistent On-Hero Equipment & 3-Beat Strikes (`v33`)**.

## Known Issues & Next Steps
- **Restrictive NAT / UDP-blocked networks:** Zero-backend P2P Co-op uses direct WebRTC DataChannels with Google + Cloudflare STUN; guests time out cleanly after `15s` when UDP/mDNS is blocked.
- **Next:** Ready for review and merge into `main` (coordinate with `feat/monster-atk-poses-all-maps-v42` when merging `sw.js` cache bump & `HANDOFF.md`).
