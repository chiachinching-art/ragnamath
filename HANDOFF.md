# Handoff — Starlight Meadows (`feat/combat-clarity-clash-scale-v41`)

- **Current Branch:** `feat/combat-clarity-clash-scale-v41` (cut from `main` at `0397629`: **v41 Combat Text Clarity, Fast-Tap Clash & Bigger Character Scale**)
- **PWA Cache (`sw.js`):** `starlight-meadows-v41` (`CORE_PRECACHE`: `43 files, < 3 MB`, 0 KB added; Maps 2–5, extra heroes/pets, all hero `_atk` poses, and all 5 Boss idle/`_atk`/`_skill` sprites strictly lazy-loaded via `EXTRA_MANIFEST`; PeerJS strictly lazy-loaded on demand)
- **Save Schema (`js/storage.js`):** `schemaVersion: 8` (`starlight_save_v1`, 3 local player slots, forward migrations `v1 → v8`, per-profile `math.sessions.mixAddSub: true`; all existing v1–v7 saves & progress preserved; v41 adds zero save schema changes)
- **Live Public URL:** `https://chiachinching-art.github.io/ragnamath/` (GitHub Pages from `main`)
- **Tests:** `76/76` logic tests pass (`node tests/verify_v2_logic.js`) · `30 screenshots captured, 0 issue(s)` (`node tests/visual_smoke.js` across `1280×720`, `844×390`, and `390×844` portrait gate) · `node --check` clean on all modified `js/*.js` + `sw.js` · Live headless Chrome E2E walkthrough passed at `1280×720` and `844×390` (`0` console errors, `0` page exceptions; mid-action Clash burst, unobstructed popups, equipped hero/gear alignment & Stage 5 Boss framing visually verified).

## Combat Text Clarity, Fast-Tap Clash & Character Scale (`v41`)
- **Unobstructed Floating Combat Text & Stage-Clear Deduplication (`js/entitiesCombat.js`, `js/entities.js`, `js/entitiesBoss.js`):**
  - Replaced length-based dark pill backgrounds on floating popups with an explicit `banner: true` opt-in reserved strictly for key milestones (`LEVEL UP!`, `⚔️ CLASH! Tap HIT!`, `⚔️ CLASH! +2🪙`, `⚔️/🤝 TEAM CLASH! +3🪙`); standard hit steps, finishers, and coin drops now render as crisp `#3b1907`-outlined storybook text.
  - Added a max-3 concurrent popup cap that preserves `banner: true` popups over plain combat/coin popups (with coalesced coin updates remaining in-place), tightened popup lifetimes (`1.15s` default / `1.35s` banner), and removed the duplicate `Stage X/5 Clear!` hero popup so only the top toast strip announces Stage 1–4 clears.
- **Fast-Tap Friendly Back-and-Forth Clash (`js/entitiesCombat.js`, `tests/verify_v2_logic.js`):**
  - Lowered `MONSTER_ATK_TIMING.clashDelaySec` from `0.50s` to `0.14s` (`< 0.38s` hero `hitCooldown`) so rapid kid `HIT!` tapping on Medium, Heavy, and Boss monsters naturally meets the monster's pulsing `⚔️!` wind-up and triggers golden `⚔️ CLASH! +2🪙` (`+3🪙` Co-op) parries; Light monsters remain Clash-free (`maxClashes = 0`).
- **Bigger, Bolder Hero, Pet & Monster Scale (`js/world.js`, `js/entitiesCosmetics.js`, `js/entities.js`, `js/entitiesBoss.js`):**
  - Added `World.getCharacterScaleMultiplier(isBoss)` (`1.28×` desktop / `1.34×` compact / `1.46×` phone for heroes, pets, and regular monsters; capped at `1.20×` / `1.22×` / `1.26×` for Bosses) plus a gentle phone landscape zoom boost (`1.30–1.38`).
  - Applied uniformly across local & Co-op heroes, all equipment/cosmetic layers (wings, capes, armour, boots, shields, weapons, hats, Lucky Charm Medallion), Sparky & Co-op pets, monsters, Boss KO ghosts, and the hero's reserved popup clearance box, while keeping Shop Preview fixed at `heroSize = 98`.
  - Bumped `sw.js` `CACHE_NAME` to `starlight-meadows-v41`.

## Previous Milestones (`v33–v40`)
- **Interactive Monster Combat, Back-and-Forth Clash & Co-op Team Clash (`v40`)** · **Unified Hand-Painted Hero Roster (`v39`)** · **Hero Sync, Elder Tortoise Idle & Battle-HUD Polish (`v38`)** · **Stage-5 Boss Idle Sprites & Battle-Focus Base (`v37`)** · **Surprise `+ / −` in Adventures (`v36`)** · **UI & Mobile Layout Polish (`v35`)** · **Fiercer Monster Sprite Upgrade (`v34`)** · **Persistent On-Hero Equipment & 3-Beat Strikes (`v33`)**.

## Known Issues & Next Steps
- **Restrictive NAT / UDP-blocked networks (environmental limit of zero-backend P2P):** Co-op uses direct WebRTC DataChannels with Google + Cloudflare STUN; guests time out cleanly after `15s` when UDP/mDNS is blocked.
- **Next:** Ready to review/merge `feat/combat-clarity-clash-scale-v41` into `main` (and push to GitHub Pages whenever you're ready).
