# Lively Combat Pacing & Boss Fight Spectacle — Design Spec (`v82`)

## 1. Intent & Why
With `v81` (**Clearing Star Power**), kids now answer **1 question** per regular clearing and stay powered up to fight the rest of the clearing without extra popups. Because stations currently only hold 2–3 monsters and each monster takes just 2–3 taps (or 1 skill press), a clearing finishes in a few seconds before kids really get to enjoy swinging, comboing, and using skills. Meanwhile, Boss fights give kids only `1.6s` to dodge with no countdown numbers and mostly plain coloured ground flashes when Boss skills land.

This update (`v82`) makes combat feel meaty, playful, and kid-readable across all 5 worlds:
1. **Bigger, livelier monster packs** in Spots 2–9 (while keeping Spot 1 gentle for brand-new players).
2. **More satisfying multi-hit combos** (3–5 hits depending on monster toughness) with chunky Biome Skills that knock off 2–3 hits without instantly deleting tougher monsters in one tap.
3. **Readable 3-second Boss `3… 2… 1!` dodge countdown** with tick chimes and Boss charge-up energy, **5 unique animated Boss signature attacks**, and **livelier Boss phase-up drama** between rounds.

---

## 2. Goals, Non-Goals & Anti-Goals

### Goals
- **Gentle Spot 1, lively Spots 2–9:** Spot 1 stays welcoming at 2 small monsters (3 hits each). Spots 2–9 scale to **4–5 monsters** per clearing across all 5 worlds (Spot 5 Mini-Boss brings 2–3 helpers instead of 1).
- **Escalating 3–5 hit combos:** Small (Tier 1) = **3 hits**, Medium (Tier 2) = **4 hits**, Heavy (Tier 3) / Mini-Boss rounds / Golden Wanted / Boss rounds = **5 hits** (zero-answer edge case stays 1 hit; Boss Round 2 summoned helpers stay 2 hits for snappy guard-breaking).
- **Chunky, balanced Biome Skills:** `FROST`, `SPIN`, and `BEAM` advance **2 hits** per cast; `METEOR` advances **3 hits** (still capped at **2 hits** against Bosses, preserving locked rule #13). Skills trigger the Finisher when they reach or exceed `hitsTotal`.
- **Kid-friendly 3.0s Boss Dodge Countdown:** All 5 Final Bosses give **3.0 seconds** to step out of warning zones, with a bold **`3… 2… 1!`** countdown badge on the warning zones and above the Boss, a gentle audio tick chime once per wave at `3`, `2`, and `1`, and a glowing energy charge-up aura around the Boss while counting down.
- **5 Custom Animated Boss Attacks:** Every Boss unleashes a distinct, storybook-outlined canvas animation on detonation (not just a coloured ground circle):
  1. **Elder Tortoise (`quake`):** Erupting jagged earth boulders popping up around the ring + concentric cracked-earth shockwave rings + flying pebbles.
  2. **Frost Polar Bear (`icicle`):** Giant translucent ice spears dropping from above into each target zone + frosty starburst shards & swirling snow puffs.
  3. **Mushroom King (`spore`):** Bouncy glowing toadstools popping out of each zone + rising rainbow spore bubbles & twinkling fairy dust.
  4. **Crystal Wyrm (`crystal`):** Tall faceted amethyst crystal pillars erupting upward + shimmering cyan-violet prism rays & diamond sparkles.
  5. **Dragon Lord (`meteor`):** Blazing dragon fire-meteors streaking down + glowing molten lava cracks & rising ember sparks.
- **Livelier Boss Arena & Phase-Up Drama:** Add a subtle pulsing energy ring beneath active Bosses (intensifying in Rounds 2–3) and a dramatic Phase-Up Roar burst (expanding shockwave + Boss hop + bold `"🔥 ROUND 2!"` / `"⚡ FINAL ROUND!"` comic callout) when advancing between Boss rounds.

### Non-Goals
- Do **not** add extra math/spelling popups per clearing (preserve `v81` 1-Question Clearing Star Power).
- Do **not** generate or add new `.webp` image files (Option 1 uses crisp procedural canvas VFX & Web Audio — zero extra download weight, instant mobile loading).
- Do **not** change `CORE_PRECACHE` asset budgets or break save compatibility (no save schema bump needed).
- Do **not** alter Boss round counts (keep `v81` 3-round cap for all 5 Final Bosses).

### Anti-Goals (Failure Conditions)
- **Crowded / overlapping monsters:** Spawning 4–5 monsters (or Co-op scaled waves) must never stack monsters on top of each other or spawn them on unwalkable tiles.
- **Overcrowded Co-op waves:** Co-op wave scaling must cap total monsters per clearing (max 6) so 4-player rooms remain fun and readable on mobile landscape (`844×390`).
- **Stalled Spelling or Math callouts:** 4-hit and 5-hit monsters must always display clean, distinct hit callouts in both Math (`×`, `÷`, `+`, `−`) and Spelling modes without blank popups or mismatched milestone lengths.
- **Obscured Hero or Unreadable Hazards:** Boss VFX must stay crisp with `#4c2b1a` storybook ink outlines, never use additive `'lighter'` washout, and never hide the hero's position during the `3… 2… 1!` dodge window.
- **Regression of First Battle Guide:** Spot 1's 4-step First Battle spotlight guide (`1/4` through `4/4` Gold Block) must continue working seamlessly with 3-hit Tier 1 monsters.

---

## 3. Approaches Considered

| Approach | Summary | Trade-offs | Decision |
|---|---|---|---|
| **Option 1 — Full Lively Combat & 5 Custom Boss Spectacles** | 4–5 monsters (Spots 2–9), 3–5 hit combos, chunky Biome Skills, `3.0s` Boss `3… 2… 1!` countdown + tick chimes + charge aura, 5 bespoke animated Boss attacks, and Boss phase-up drama — all in pure crisp canvas VFX. | Instant loading, zero extra assets, memorable Bosses across all 5 worlds; requires thorough visual QA across desktop & mobile. | **Selected** |
| **Option 2 — Pacing & Boss Countdown First** | Same monster/hit scaling and `3.0s` countdown, but generic bright explosion bursts for Boss skills. | Faster to build, but Bosses still feel visually similar across worlds. | Rejected |
| **Option 3 — Full Spectacle + New Hand-Painted Boss Art** | Option 1 plus generating new `.webp` ground/impact sprites for Bosses. | Extra storybook art texture, but slower turnaround and extra lazy-loaded assets. | Rejected |

---

## 4. Detailed Design

### 4.1 Station Wave Packs (`js/biomes.js`, `js/missions.js`, `js/entities.js`, `js/entitiesBoss.js`)
Update the 10-stage wave templates consistently across all 5 worlds (`windmill_meadow`, `arctic_pairs`, `mushroom_hollow`, `crystal_caverns`, `dragon_castle`) and the fallback `DEFAULT_WAVES` in `js/missions.js`:

| Stage (Spot) | Current Total | New Total | Composition Pattern (per biome's Tier 1A / Tier 1B / Tier 2 / Tier 3 / Boss) |
|---|---|---|---|
| Spot 1 (`stageIndex 0`) | 2 | **2** | 2 × Tier 1A *(kept gentle for First Battle & new players)* |
| Spot 2 (`stageIndex 1`) | 3 | **4** | 2 × Tier 1B + 2 × Tier 1A |
| Spot 3 (`stageIndex 2`) | 2 | **4** | 2 × Tier 2 + 2 × Tier 1A |
| Spot 4 (`stageIndex 3`) | 3 | **4** | 2 × Tier 1B + 2 × Tier 2 |
| Spot 5 (`stageIndex 4`) | 2 | **4** | 1 × Mini-Boss (Tier 2) + 2 × Tier 1A + 1 × Tier 1B |
| Spot 6 (`stageIndex 5`) | 2 | **4** | 3 × Tier 2 + 1 × Tier 1A |
| Spot 7 (`stageIndex 6`) | 3 | **5** | 2 × Tier 1A + 2 × Tier 1B + 1 × Tier 3 |
| Spot 8 (`stageIndex 7`) | 2 | **5** | 2 × Tier 2 + 2 × Tier 1A + 1 × Tier 3 |
| Spot 9 (`stageIndex 8`) | 3 | **5** | 1 × Tier 1B + 2 × Tier 2 + 2 × Tier 3 |
| Spot 10 (`stageIndex 9`) | 1 | **1** | 1 × Final Boss *(+2 summoned helpers in Maps 3–5 Round 2)* |

- **Clearing Spawn Spacing (`js/entities.js` `spawnStageSquad`):** When `totalCount >= 4` (non-Boss), widen the spawn ring radius from `0.042` to `0.054` (with `0.042` fallback if an outer point is unwalkable, then `zone.x / zone.y`) so 4–5 monsters spread cleanly around the clearing without overlapping.
- **Co-op Wave Cap (`js/entitiesBoss.js` `scaleWaveForCoop`):** Keep Co-op scaling fun without crowding by capping total spawned monsters in a non-Boss clearing at **`6`** (adding `+1` for 2 players, `+1`–`+2` for 3–4 players up to cap 6).

### 4.2 Escalating 3–5 Hit Combos & Chunky Biome Skills (`js/entitiesCombat.js`, `js/spellingEngine.js`)
- **Hit Counts (`chargeMonsterEncounter`):**
  - Summoned Boss Minions (`fromSummonedMinion`): **2 hits** (unchanged — keeps Minion Guard snappy).
  - Zero-answer Math edge case (`isZeroAnswer`): **1 hit** (unchanged).
  - Tier 1 small monsters: **3 hits** (was 2).
  - Tier 2 medium monsters: **4 hits** (was 3).
  - Tier 3 heavy monsters, Mini-Boss rounds, Golden Wanted critters, and Boss rounds: **5 hits** (was 3).
- **Spelling Hit Callouts (`js/spellingEngine.js` `buildSpellingHitCallouts`):**
  - Raise `cap` clamp from `4` to `5`.
  - Ensure the returned callout array length always matches `totalTaps` cleanly: if a short word has fewer letters/syllables than `totalTaps`, build progressive prefix reveals (e.g., `C...`, `CA...`, `CAT!`, `CAT!!`, `CAT! ✨` or playful cheer beats) so every single hit up to 5 shows a crisp, readable callout and `monster.hitMilestones.length === monster.hitsTotal`.
- **Math Hit Milestones (`chargeMonsterEncounter`):**
  - Existing linear milestone formula `Array.from({ length: totalTaps }, ...)` naturally scales to 3, 4, and 5 hits, ending on the exact `problem.answer`.
- **Hero Combo Motion & Surprise Counter-Block Timing (`js/entitiesCombat.js`):**
  - Cycle hero manual combo motion across 3 lively beats (`((m.hitsDone || 0) % 3) + 1`, with the final hit always launching the signature Finisher) so hits 4 and 5 stay energetic without clamping flat on step 3.
  - Keep surprise Counter-Block (`BLOCK!`) checking **once per round** (`monster.counterCheckedThisRound`) on the penultimate hit (`nextHitNum === totalHits - 1`, or for 5-hit fights optionally on hit 3 or 4 — **builder's call:** penultimate hit `totalHits - 1` keeps the dramatic crescendo right before the Finisher and guarantees First Battle's 3-hit Spot 1 monster triggers Gold Block on hit 2, right before hit 3 Finisher!).
- **Biome Skill Hit Chunks vs. Class Skills (`performActionSkill` & `applyChargedHit`):**
  - **Biome Skills (`3–6`):** Pass explicit `skillHits` in `applyChargedHit` options: `FROST: 2`, `SPIN: 2`, `BEAM: 2`, `METEOR: 3` (capped at `2` on Bosses, keeping locked rule #13). Remove `oneShotHeavy: !m.isBoss` from `dragon_meteor` so `METEOR`'s `skillHits: 3` genuinely applies: it still finishes 3-hit small monsters in one fiery blast, leaves 4-hit medium monsters at 1 Finisher tap, and leaves 5-hit heavies/Mini-Bosses at 2 taps.
  - **Hero Class Skills (`Q`):** Keep all 5 Hero Class Skills (`TRAP`, `NOVA`, `VOLLEY`, `SMASH`, plus `Star Guard` buff) as full-round impacts (do **not** pass `skillHits` on `Q` skills) so each hero's 20-second signature skill feels awesome and all 5 `v77` per-hero live Class Skill demos keep working identically.
  - **Partial Biome Skill Hits (`nextHitNum < totalHits`):** In `applyChargedHit`, use `opts.skillHits` only when provided: `nextHitNum = opts.skillHits ? Math.min(totalHits, (m.hitsDone || 0) + opts.skillHits) : isSkillStrike ? totalHits : Math.min(totalHits, (m.hitsDone || 0) + 1)`. When a Biome Skill leaves hits remaining (`nextHitNum < totalHits`), it deals proportional HP damage, applies its status effect (`chill`/`stun`/etc.), pops its bold skill label + sparkles, and keeps `m.charged = true` without triggering a Boss round-advance or ending the round early (skipping counter/round-advance logic until the round's finishing/penultimate beat, while honoring `BEAM`'s `skipFightBack` stun protection). When `nextHitNum >= totalHits`, it completes the round / triggers the Finisher normally.
  - **Final Boss Round 3 (`advanceBossRound` / Fast-path 3):** Remove the 1-tap Final Round shortcut (`(m.bossPhase || 1) >= bossMaxP`) in `applyChargedHit` so Round 3 plays a full, exciting **5-hit finale** (with a final Gold Block counter opportunity before the Finisher) instead of ending in a single click.
  - Co-op 1-seal single-tap resolution remains intact.

### 4.3 Boss 3-Second `3… 2… 1!` Countdown & Charge-Up (`js/entitiesBoss.js`, `js/audio.js`)
- **Timing:**
  - Increase hazard telegraph `delay` from `1.6s` to **`3.0s`** (`maxDelay = 3.0`).
  - Increase `boss.counterTurnTimer` from `2.8s` to **`4.2s`**, `boss.engageCooldown` to **`>= 4.2s`**, and `setBossPose(boss, 'skill', 3.35)` so the Boss stays in its dramatic `_skill` casting pose through the full `3… 2… 1!` wind-up and detonation beat.
  - Sync Co-op `applyCoopBossSync` to the same `3.0s` hazard delay, `4.0s` counter-turn timer, and `3.35s` skill pose duration.
- **Visual Countdown (`drawBossHazards` & Boss overhead):**
  - Compute `secLeft = Math.max(1, Math.ceil(hz.delay))` (`3`, `2`, `1`).
  - On each warning zone: draw a crisp, bouncy storybook countdown badge (`3`, `2`, `1`) right beside/below the hazard icon with a thick `#4c2b1a` outline, bright white/gold fill, and a pop-scale pulse on each second change (`0.3s` pop ease), plus a smooth radial progress sweep around the perimeter so kids see *both* the number and the shrinking time!
  - Above the Boss during active hazards: draw a prominent, kid-readable floating callout pill (`⏳ 3… STEP CLEAR!`, `⏳ 2… RUN!`, `⏳ 1… JUMP CLEAR!`) and a **Boss Charge-Up Aura** (swirling biome-coloured energy rings & rising charge sparks converging toward the Boss, intensifying as `delay → 0`).
- **Audio Countdown Tick (`js/audio.js`):**
  - Add a clean `countdownTick(num)` helper in `StarlightAudio` (gentle ascending wooden-bell / marimba-style chime: soft on `3`, brighter on `2`, alert high chime on `1`) triggered once per hazard wave as `Math.ceil(hz.delay)` transitions `3 → 2 → 1`.

### 4.4 5 Custom Boss Signature Attack Animations & Phase-Up Drama (`js/entitiesBoss.js`, `js/entitiesCombat.js`)
- **Bespoke Detonation VFX (`state.bossSkillVfx`, `0.75s`–`0.95s` duration):**
  When each hazard detonates (`hz.delay <= 0`), push a themed entry into `state.bossSkillVfx` rendered cleanly with `#4c2b1a` storybook ink outlines:
  1. **`quake` (Elder Tortoise):** 6–8 chunky polygon boulders bursting upward along the ring perimeter with gravity arcs, radial cracked-earth lines on the ground, and dusty amber shockwave rings.
  2. **`icicle` (Frost Polar Bear):** 3 gleaming faceted sky-blue icicle spears plunging downward from above the zone into an icy floor starburst, scattering crystalline snow shards.
  3. **`spore` (Mushroom King):** 3 bouncy cartoon toadstools popping up with squash-and-stretch + a billowing ring of pastel purple/pink/gold spore bubbles drifting upward.
  4. **`crystal` (Crystal Wyrm):** A cluster of tall jagged amethyst & cyan crystal spires erupting from the ground with rotating diamond prism glints.
  5. **`meteor` (Dragon Lord):** Existing falling comet streak upgraded with a blazing fire-tail, glowing molten lava fissure cracks on impact, and rising orange-gold embers.
- **Boss Persistent Aura & Phase-Up Roar:**
  - **Boss Aura:** Draw a soft pulsing ground magic ring beneath any alive Final Boss (warm gold in Round 1, vibrant amber-orange in Round 2, glowing crimson-violet in Round 3) so Bosses always feel larger-than-life.
  - **Phase-Up Roar (`advanceBossRound`):** On transitioning from Round 1 → 2 or Round 2 → 3, trigger a `0.6s` Boss hop + expanding ring shockwave + screen shake + bold comic phase banner (`🔥 ROUND 2 — BOSS POWERS UP!` / `⚡ FINAL ROUND — GIVE IT EVERYTHING!`) right before the Boss launches its counter-turn.

---

## 5. What's Left to the Builder
- Exact numeric colour hexes, particle counts, and easing curves for the 5 custom Boss VFX (must use `#4c2b1a` storybook ink outlines and avoid `'lighter'` washout).
- Exact audio frequencies/durations for `Audio.countdownTick(num)`.
- Updating `tests/verify_v2_logic.js` assertions for the new wave counts, 3–5 hit totals, Biome Skill hit chunks, Co-op cap, and 3.0s Boss hazard delay, plus adding targeted `v82` regression tests.
- Running the full verification suite (`node --check`, `node tests/verify_v2_logic.js`, `node tests/visual_smoke.js`, and live Chrome E2E at `1280×720` and `844×390` with visual proofs saved to `testing result/`), updating `HANDOFF.md`, bumping `sw.js` to `starlight-meadows-v82`, and syncing the Live Game Brief Google Doc.
