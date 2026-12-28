# Roadmap

Read STRATEGY.md first. Work in order; do not skip to later maps before playtest gates.

## Phase 1 — Polish and playtest (Antigravity current)
- [ ] Checkout muse/asset-sparky-evolution, playtest Session 1 desktop + phone
- [ ] Fix WebP/HUD/top-bar/Sparky label or aura regressions
- [ ] Boss phases: taunt, skip-count shield break, phase change, kid-friendly
- [ ] Tests pass, update HANDOFF.md, push

Gate: Eeson completes Session 1 in 8-12 min, no adult help after first run.

## Phase 2 — Collection and shop
- [x] Monster card album (silhouette -> card, mastered fact)
- [x] Coin shop cosmetics: cape, sword skin, Sparky skin, stickers
- [x] Daily quest + gentle streak with grace day
- [x] Save versioning + export/import

Gate: child chooses a reward goal and returns next day.

## Phase 3 — Map 2: Arctic Pairs
- [x] Data-driven map/monster definitions refactor
- [x] Arctic background WebP, penguin/seal/fox monsters, boss
- [x] Ice slide mini-game, x2 doubles focus, NPC dialogue
- [x] Lazy-load map assets

Gate: new map added mostly by data, not engine rewrite.

## Phase 4 — Adaptive learning and parent report
- [x] Spaced repetition queue for missed facts
- [x] Visual array hint, strategy hints, near-miss distractors
- [x] Parent PIN report: weak facts, stars per table, accuracy, time
- [x] Voice read-aloud EN, then BM/Chinese if needed

Gate: weak fact accuracy improves over 3 short sessions.

## Phase 5 — More world
- [x] Mushroom Forest, Crystal Cave, Dragon Castle
- [x] Division reverse quests
- [x] Printable certificate, sticker album complete set
- [x] PWA offline install prompt

## Phase 6 — Equipment progression & less grind
- [x] Gear tiers per map: sword/shield/boots/armour affecting gameplay (not cosmetics only)
- [x] First upgrade affordable in 3-5 fights (20 coins); recommended gear tip, never hard gate
- [x] Map unlock by total mastery stars (2/4/6/9), old session unlock preserved
- [x] Save schema v2 migration for equipment slots
- [ ] Playtest gate: Eeson buys first gear in one session and wants next map

## Rules for Muse / Antigravity
- Pull latest before editing; one agent edits a branch at a time
- Update HANDOFF.md every handoff: done, tests, next task, files touched
- Vanilla JS, no build step, WebP assets, initial load <2MB
- Wrong answer never punishes, no timer pressure default, no ads/accounts/chat/IAP
- Commit small, push branch, never force-push main


## Phase 7 — Landscape, resume & playtest polish
- [x] Landscape-only rotate gate, no portrait Play Anyway
- [x] Footprint-aware pathfinding, stuck repath/slide, honest snapped-tap arrival
- [x] Pause damage in menus/math/portrait, safe-spawn grace
- [x] Save v4 resume map/stage/position/chest after reload
- [x] One-target clue arrow, chest reward modal, HIT grouping explanation
- [ ] Browser playtest desktop + mobile landscape before merge

## Phase 8 — Start page
- [x] Landscape title art with hero, Sparky, Owl Sage and monster
- [x] Continue, New Game, How to Play, Parent and Settings
- [x] 3-profile picker with map/session/level/stars/coins summary
- [x] New Game reset requires Parent PIN or adult math check; other profiles preserved
- [ ] Browser playtest desktop + mobile landscape before merge

## Phase 9 — Guidance & rewards
- [x] 7-step guided tutorial: minimap, hint, learn/book, shop, cards; skip/replay
- [x] Graded fast-answer coin bonus; hint caps bonus only, no punishment
- [x] Next-equipment affordable badge + one toast per item; shop next-gear highlight
- [x] Monster card 30% drop, boss guarantee, 4-miss pity, duplicate reward, flip reveal
- [x] Session summary: coins/cards/stars/monsters/correct/fast/next-gear progress, Shop/Album/Next
- [x] Save v5 migration preserving old cards; PWA cache v13
- [ ] Browser playtest desktop + mobile landscape before merge

## Phase 10 — Kid quests (Lantern-inspired, kid-simple)
- [x] Big GO quest button with live arrow, auto-walk to current objective
- [x] Picture Guide Book with deep-link cards (quest/battle/map/book/shop/cards/daily/story)
- [x] Daily Stars at 1/3/5 spells with tap-to-claim coin treats; 6-spell prize + streak kept
- [x] Short Owl & Sparky story quest chain (6 steps, derived progress, sequential claim)
- [x] Save v6 migration; PWA cache v14
- [ ] Browser playtest desktop + mobile landscape before merge (plaque GO row height)

## Full-run bug fixes (28 Dec 2026, local)
- [x] Encounter hold/cancel exit, label clarity, HUD flash, stage/signpost + skill text, tutorial GO timing, coin breakdown, GO shield
- [ ] Level-up stat choice (deferred by Cc — do not build yet)
- [ ] Landscape playtest desktop + phone before merge

## Remaining full-run bugs (28 Dec 2026, local)
- [x] ✕ Pause label + cancel stops auto-route/holds, FROST Arctic unlock, tutorial replay Step 1 + highlight fallback
- [x] Popup lanes/coin collect wording, GO arrival shield grace, signpost radius/solve confirm, resume zone identity
- [x] Shop tip higher tiers, GO row immediate visibility, pet label/cheer overlap; PWA cache v16; tests 42/42
- [x] Landscape playtest desktop + phone verified via visual smoke (`30/30, 0 issues`)

## Live-verified bug fixes (28 Dec 2026, `main`)
- [x] Arctic lake island soft-lock after Bonus Chest pause: slide-back route, GO auto-walk, tap-to-move & manual movement reliably return to Rope Bridge / safe land
- [x] Tutorial replay starts at Step 1/7, shows Steps 1–2 (`tutorialReplay` persisted), moves highlight across all 7 distinct targets, clears highlight on Finish, keeps GO & STORY visible below toast
- [x] Battle pause/resume keeps exact same math question; FIGHT and GO both reopen paused battle cleanly
- [x] Grouped HIT counter progresses Hit 0 of 3 → Hit 1 of 3 → Hit 2 of 3 · FINISH without jumping to bare FINAL!
- [x] Screen-space anti-overlap & safe-viewport clamping for Bonus Chest, Sparky, SLIDE BACK, Owl, victory floating text, signpost clue, new card, sword coin, Sparky assist & Coin HUD; mobile landscape HUD overlap fixed; PWA cache v17; 43/43 logic tests + 30/30 visual smoke + live Chrome E2E verified
- [ ] Level-up stat choice (still deferred — not added)
