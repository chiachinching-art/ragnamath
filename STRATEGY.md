# Ragnamath / Starlight Meadows — Overall Strategy

## Positioning
Malaysia Year 1-2 (age 6-8), 10-minute daily sifir adventure. Year 1: repeated addition and skip-counting in 2s, 5s, 10s, 4s. Year 2: basic multiplication facts one-digit x one-digit plus x10, commutative rule, matching division facts later. KP2027 starts Standard 1 in 2027; do not claim official alignment without checking current DSKP.

Learning order (patterns first, not straight 1-10):
1. x1, x2, x5, x10 — easy patterns, confidence
2. x3, x4 — build from doubling / repeated addition
3. x6, x7, x8, x9 — hard facts, strategies and spaced repetition
4. x11, x12 — bonus only

Keep existing session unlocks, but present recommended path and allow parent free-select.

## Core loop
Explore map -> read clue -> find numbered zone -> charge monster with math -> manual HIT skip-count -> FINISH -> collect monster card/star/coins -> unlock shop item, Sparky evolution, next zone/map -> parent sees weak facts.

Learning must be the action, not a quiz with decoration. Wrong answer/zone: gentle hint, retry, never lose status/progress, no timer pressure by default.

## World plan (5 maps first)
1. Windmill Meadow (existing) — Acorn, Turnip, Tortoise, Elder Pebble-Shell boss
2. Arctic Pairs — penguin pairs, doubles x2, ice slide mini-game
3. Mushroom Forest — fireflies, frog, snail, bounce timing
4. Crystal Cave — bat, crystal golem, mole, array-building mini-game
5. Dragon Castle — knight slime, baby wyvern, stone guardian, final boss phases

Each map: 3 monster families, 1 boss, 1 NPC, 1 mini-game, 1 collectible set, distinct palette/music. Reuse engine; data-driven map/monster definitions before adding map 3.

Later maps if retention proven: River Rapids, Volcano, Sky Islands, Pirate Cove, Moon Garden.

## Monsters and collection
- Monster card album: silhouette -> coloured card after first defeat, fact mastered shown on card
- Shiny variant for 3-star replay, friendly monster joins village after boss
- Boss phases: shield break by skip-count HIT, taunt dialogue, phase change at half HP, finisher choice
- No random paid/gacha mechanics. Collection earned through progress.

## Features
- Coin shop: cosmetics only (hero cape/sword skins, Sparky skins, stickers), hint/50-50 consumable
- Daily quest: 5-10 minutes, gentle streak with grace day, reward chosen by child
- Sticker album and certificate printable
- Voice read-aloud question (EN first, BM/Chinese later), large text, colour-blind safe numbers
- Parent report (PIN): per-table stars, weak facts, accuracy, time, last played, reset/export save
- Adaptive practice: spaced repetition queue for missed facts, near-miss distractors, visual arrays/groups, commutative pairs 3x7=7x3, strategy hints (double, half, x5+x2)
- Division as reverse quest after multiplication mastery, not before

## Tech strategy
- Vanilla HTML/CSS/JS, no build step, PWA offline
- Data-driven JSON/JS definitions for maps, monsters, items, quests before content scale
- WebP assets, sprites 512px, total initial load target <2MB, lazy-load later maps
- localStorage save with version + export/import; cloud only if multi-device demand proven
- Tests for math/mission/evolution/adaptive logic; phone + desktop playtest checklist each release
- No accounts, multiplayer, chat, ads, or in-app purchases for kids

## References checked 2026-12-26
- Number Ninja (GitHub): belts per topic, monster/boss, coin shop, journey map, parent report
- Prodigy: zones, pets, gear, quests, parent dashboard, adaptive questions
- Times Table Animals: habitat per topic, badges
- PokeMath: evolution, collection, local save
- Area Model Farm: rows x columns visual array
- Malaysia KSSR guides: Standard 1 repeated addition, Standard 2 basic facts + x10

Do not copy code/art from references; use patterns only, check licences if reusing anything.

## Success metrics (family playtest)
- Eeson asks to play again without prompting
- Session completed in 8-12 minutes, no adult help after first run
- Weak facts repeat and improve over 3 days
- No frustration quit from wrong answers, controls, or loading
