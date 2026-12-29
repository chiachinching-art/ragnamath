# Handoff — Starlight Meadows (`main`)

- **Current Branch:** `main` (merged `feat/monster-hit-actions-v40`: **v40 Interactive Monster Combat, Back-and-Forth Clash, Close-Up Flinch, Strength-Scaled Hit Caps & Co-op Team Clash**)
- **PWA Cache (`sw.js`):** `starlight-meadows-v40` (`CORE_PRECACHE`: `43 files, < 3 MB`, 0 KB added; Maps 2–5, extra heroes/pets, all hero `_atk` poses, and all 5 Boss idle/`_atk`/`_skill` sprites strictly lazy-loaded via `EXTRA_MANIFEST`; PeerJS strictly lazy-loaded on demand)
- **Save Schema (`js/storage.js`):** `schemaVersion: 8` (`starlight_save_v1`, 3 local player slots, forward migrations `v1 → v8`, per-profile `math.sessions.mixAddSub: true`; all existing v1–v7 saves & progress preserved; v40 adds transient runtime combat fields only)
- **Live Public URL:** `https://chiachinching-art.github.io/ragnamath/` (GitHub Pages from `main`)
- **Tests:** `73/73` logic tests pass (`node tests/verify_v2_logic.js`) · `30 screenshots captured, 0 issue(s)` (`node tests/visual_smoke.js` across `1280×720`, `844×390`, and `390×844` portrait gate) · `node --check` clean on all modified `js/*.js` + `sw.js` · Live headless Chrome E2E walkthrough passed at `1280×720` and `844×390` (`0` console errors, `0` page exceptions, mid-action Clash wind-up & spark burst visually verified).

## Interactive Monster Combat, Clash & Co-op Team Clash (`v40`)
- **Strength-Scaled Hit Caps & Close-Up Flinch (`js/entitiesData.js`, `js/entitiesCombat.js`, `js/entities.js`):**
  - Hit tap caps now scale by monster toughness while preserving exact math skip-counting: **Light = 2 hits**, **Medium = 3 hits**, **Heavy = 4 hits**, **Bosses = 3 hits/round** (across 3–5 rounds). Small math answers never invent artificial extra taps, and swords never skip math steps.
  - Tightened normal hit knockback from `0.032 + swordPower * 0.01` down to crisp close-up flinch (`0.009` regular / `0.006` boss; skill knockback trimmed to `0.012–0.018`) plus directional `hitTilt` + `recoilHop` so hero and monster stay toe-to-toe.
- **Monster 3-Beat Attacks, 20 Biome Comic VFX & Early Boss `_atk` (`js/entitiesCombat.js`, `js/entitiesBoss.js`, `js/entities.js`):**
  - Added `MONSTER_ATK_TIMING`, `MONSTER_VFX_MAP` (all 20 monsters with `#4c2b1a` storybook outlines and `source-over` blending, zero `'lighter'`), `startMonsterAttack`, `cancelMonsterAttack`, `spawnMonsterAttackVfx`, and `updateMonsterAttack` (`windup → strike → recover`) with visual-only lunge offset so logical `(m.x, m.y)` never clips into obstacles, grounded status pills & pale frost/Clash rings, and early Boss `_atk` pose sync on wind-up.
  - Safe-state guards cleanly cancel in-flight swings on `bumpSafe`, `setEncounterHold`, sibling `activeCharged`, `stunTimer` (world mode), and `startBossCounterTurn` (resetting all 8 transform fields + lingering Boss `'atk'` pose).
- **Back-and-Forth Clash & 4-Player Co-op Team Clash (`js/entitiesCombat.js`, `js/coop.js`, `js/entitiesBoss.js`, `js/main.js`, `sw.js`, `tests/verify_v2_logic.js`):**
  - Medium (`1×`), Heavy (`2×`), and Boss (`2×/round`) monsters schedule a `0.50s` beat (`> 0.38s` hitCooldown so blind mashing lands normal hits) followed by a generous `0.95s` (`+0.25s` when chilled) pulsing amber-gold `⚔️!` Clash wind-up; tapping `HIT!` or any skill triggers a golden 8-point `⚔️ CLASH! +2🪙` spark burst (`+3🪙` in Co-op) while missing lands only a gentle half-strength bonk without resetting `hitsDone`.
  - Added Co-op `team_clash` (symmetric `+3🪙` payout + `2.0s` per-monster Host anti-farm throttle), `monster_windup` cross-screen cue, and `boss_sync.poseDuration` alignment; bumped `sw.js` to `starlight-meadows-v40` and updated `AGENTS.md` with plain-language reporting preference.

## Previous Milestones (`v33–v39`)
- **Unified Hand-Painted Hero Roster (`v39`)** · **Hero Sync, Elder Tortoise Idle & Battle-HUD Polish (`v38`)** · **Stage-5 Boss Idle Sprites & Battle-Focus Base (`v37`)** · **Surprise `+ / −` in Adventures (`v36`)** · **UI & Mobile Layout Polish (`v35`)** · **Fiercer Monster Sprite Upgrade (`v34`)** · **Persistent On-Hero Equipment & 3-Beat Strikes (`v33`)**.

## Known Issues & Next Steps
- **Restrictive NAT / UDP-blocked networks (environmental limit of zero-backend P2P):** Co-op uses direct WebRTC DataChannels with Google + Cloudflare STUN; guests time out cleanly after `15s` when UDP/mDNS is blocked.
- **Next:** Merged locally on `main` (`starlight-meadows-v40`, ready to push to GitHub Pages whenever you're ready); optional Phase 2 next step is adding hand-painted Map 1 `monster_*_atk.webp` sprites.
