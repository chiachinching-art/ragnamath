# Handoff — Starlight Meadows (`feat/monster-atk-poses-all-maps-v42`)

- **Current Branch:** `feat/monster-atk-poses-all-maps-v42` (**v42 Combat Phase 2: All 15 Hand-Painted Regular Monster Attack Poses Across Maps 1–5**)
- **PWA Cache (`sw.js`):** `starlight-meadows-v42` (`CORE_PRECACHE`: `43 files, < 3 MB`, 0 KB added; all 15 regular monster `_atk.webp` sprites, Maps 2–5, extra heroes/pets, all hero `_atk` poses, and all 5 Boss idle/`_atk`/`_skill` sprites strictly lazy-loaded via `EXTRA_MANIFEST`; PeerJS strictly lazy-loaded on demand)
- **Save Schema (`js/storage.js`):** `schemaVersion: 8` (`starlight_save_v1`, 3 local player slots, forward migrations `v1 → v8`; v42 adds zero save schema changes)
- **Live Public URL:** `https://chiachinching-art.github.io/ragnamath/` (GitHub Pages from `main`)
- **Tests:** `77/77` logic tests pass (`node tests/verify_v2_logic.js`) · `30 screenshots captured, 0 issue(s)` (`node tests/visual_smoke.js` across `1280×720`, `844×390`, and `390×844` portrait gate) · `node --check` clean on all modified `js/*.js` + `sw.js` · Live headless Chrome E2E walkthrough passed at `1280×720` and `844×390` (`0` console errors, `0` page exceptions; mid-action Clash wind-up `_atk.webp` pose swap visually verified).

## Combat Phase 2 — All 15 Regular Monster Attack Poses Across 5 Maps (`v42`)
- **15 Hand-Painted Regular Monster Attack Sprites (`assets/monster_*_atk.webp`, `js/assets.js`):**
  - Created compressed transparent `512×512` (`< 80 KB` each, `36–56 KB`) attack-pose WebP sprites matching every regular monster across all 5 biomes:
    - **Map 1 (Windmill Meadow):** `monster_acorn_atk`, `monster_turnip_atk`, `monster_tortoise_atk`
    - **Map 2 (Arctic Pairs):** `monster_penguin_atk`, `monster_seal_atk`, `monster_fox_atk`
    - **Map 3 (Mushroom Forest):** `monster_firefly_atk`, `monster_frog_atk`, `monster_snail_atk`
    - **Map 4 (Crystal Cave):** `monster_bat_atk`, `monster_mole_atk`, `monster_crystal_golem_atk`
    - **Map 5 (Dragon Castle):** `monster_knight_slime_atk`, `monster_baby_wyvern_atk`, `monster_stone_guardian_atk`
  - Side-by-side visual audit confirmed 100% character/color/outline consistency across all 15 regular monsters (plus all 5 Heroes and all 5 Bosses), with interior chroma-green pockets cleaned on Arctic Seal & Frost Fox.
  - Registered all 15 entries in `StarlightAssets.EXTRA_MANIFEST` with exact computed `{ cx, footY }` sprite anchors (strictly lazy-loaded, never in `CORE_PRECACHE`).
- **Combat Attack-Pose Swap & Wave Lazy-Preload (`js/entitiesBoss.js`, `js/entities.js`, `tests/verify_v2_logic.js`, `sw.js`):**
  - Updated `getMonsterDrawSpriteKey` so regular monsters swap into their `${sprite}_atk` pose during `windup`, `strike`, `recover`, and `chargeState === 'charge'`, with safe fallback to idle artwork and automatic on-demand `Assets.loadKeys` if not yet loaded.
  - Updated wave spawning in `js/entities.js` (`preloadBossPoses(m)`) to lazy-preload regular monsters' `_atk` poses as soon as a wave spawns so combat pose swaps happen instantaneously with zero flicker.
  - Bumped `sw.js` `CACHE_NAME` to `starlight-meadows-v42` and added v42 regression test covering all 15 `_atk` sprites, budget checks, lazy-load isolation, and draw-key transitions.
- **Workflow Rule Update (`AGENTS.md`):**
  - Documented the zero-drag-and-drop Gemini API sprite workflow (`GEMINI_API_KEY` + `google-genai` `gemini-nano-banana-2.1` + mandatory side-by-side QA + auto-cleanup).

## Previous Milestones (`v33–v41`)
- **Combat Text Clarity, Fast-Tap Clash & Bigger Character Scale (`v41`)** · **Interactive Monster Combat, Back-and-Forth Clash & Co-op Team Clash (`v40`)** · **Unified Hand-Painted Hero Roster (`v39`)** · **Hero Sync, Elder Tortoise Idle & Battle-HUD Polish (`v38`)** · **Stage-5 Boss Idle Sprites & Battle-Focus Base (`v37`)** · **Surprise `+ / −` in Adventures (`v36`)** · **UI & Mobile Layout Polish (`v35`)** · **Fiercer Monster Sprite Upgrade (`v34`)** · **Persistent On-Hero Equipment & 3-Beat Strikes (`v33`)**.

## Known Issues & Next Steps
- **Restrictive NAT / UDP-blocked networks (environmental limit of zero-backend P2P):** Co-op uses direct WebRTC DataChannels with Google + Cloudflare STUN; guests time out cleanly after `15s` when UDP/mDNS is blocked.
- **Next:** Ready to merge `feat/monster-atk-poses-all-maps-v42` into `main` (and then merge concurrent `feat/spelling-mix-mode-v43` once complete).
