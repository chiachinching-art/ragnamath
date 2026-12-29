# Design: Interactive Monster Combat, Back-and-Forth Clash, Close-Up Flinch & Co-op Team Clash (`v40`)

**Date:** 2026-12-29  
**Target Branch:** `feat/monster-hit-actions-v40` (branched from `main`, keeping the updated `AGENTS.md` cleanly committed or carried per user preference)  
**PWA Cache Bump:** `starlight-meadows-v39` → `starlight-meadows-v40` (`CORE_PRECACHE` unchanged — 43 files, `< 3 MB`, 0 KB new assets)  
**Save Schema:** Unchanged (`schemaVersion: 8`; all new combat/animation fields are transient runtime state)

---

## 1. Intent & Why
Make hero-vs-monster combat across all **15 regular monsters** and **5 bosses** feel lively, readable, and genuinely interactive for kids — both solo and in 4-player Co-op:
1. **Visible Monster Attacks:** Monsters actively swing with a clear 3-beat cartoon attack and bespoke storybook-ink VFX tied to each monster's bio, instead of only hitting instantaneously in rare off-modal moments.
2. **Close-Up Duel Feel:** Fix excessive hit knockback (currently sliding monsters up to ~20% of the map width on upgraded swords) so hero and monster stay toe-to-toe trading blows instead of chasing each other across clearings.
3. **Strength-Scaled Hit Counts:** Differentiate monster toughness so kids feel the difference between Light, Medium, Heavy, and Boss monsters instead of every critter taking the same flat 1–3 taps.
4. **Interactive Back-and-Forth Clash & Co-op Team Clash:** Give kids an exciting, forgiving timing moment between hits (`! ⚔️ CLASH!`) that rewards attention with sparks + bonus coins solo, and lets teammates protect the whole party together in 4-player Co-op.

---

## 2. Goals, Non-Goals & Anti-Goals

### Goals
- All 20 monsters (15 regular + 5 bosses) perform a readable 3-beat attack (`windup → strike → recover`) with unique `#4c2b1a`-outlined storybook VFX (`MONSTER_VFX_MAP`), zero `'lighter'` blending.
- Bosses swap into their `_atk.webp` pose **immediately on wind-up** (synced across Co-op host and guests at matching duration).
- Normal hits apply a crisp close-up flinch (short nudge + directional recoil tilt + mini-hop) so fights stay close-range.
- Hit tap cap scales by monster strength tier while preserving exact math skip-counting accuracy:
  - **Light** (Tier 1, lowest HP per biome): cap **2 hits**
  - **Medium** (Tier 2, mid HP per biome): cap **3 hits**
  - **Heavy** (Tier 3, highest regular HP per biome): cap **4 hits**
  - **Bosses**: keep multi-round duels (`3/3/4/4/5` rounds), cap **3 hits per round** (9–15 total hits across the boss fight)
- **Back-and-Forth Clash:** After a non-finisher hit on a Medium, Heavy, or Boss monster (with hits remaining), the monster shakes off the recoil and enters a generous `0.95s` **`!`** clash wind-up. Tapping `HIT!`, Class Skill (`Q`), or Biome Skill (`3–6`) during that wind-up triggers **`⚔️ CLASH! +2🪙`** (cancels the monster's swing, explodes clash sparks, and still counts the player's hit).
- **Co-op Team Clash:** In 4-player Co-op, any teammate landing a Clash broadcasts a `team_clash` packet that cancels that monster's swing across the party, plays clash sparks on everyone's screen, and rewards **`🤝 TEAM CLASH! +3🪙`**.

### Non-Goals
- No new `.webp` image assets or new precached files in Phase 1 (hand-painted regular `monster_*_atk.webp` sprites remain a future Phase 2).
- No save schema changes (`js/storage.js` untouched).
- No change to `meetRadius` walk-up math encounter trigger (`0.092` / `0.115` boss) or Option B auto-battle hold (`2.0s` / `0.055` step-away).

### Anti-Goals (Must Never Happen)
- **Zero punishment:** Missing a Clash timing window never resets `m.hitsDone`, never uncharges the monster, never drops the hero below `1 HP`, and never triggers while the hero is protected (`isThinking`, `thinkingShieldTimer`, `bounceArc`, `safeSpawnTimer`, `idleSafeTimer >= 1.8`, `autoRoute`, `goShieldUntil`, `pendingCardDrops`, `pausedProblem`, or `isEncounterHeld` for world attacks).
- **No math distortion:** Small problems (e.g. `1 × 2`, `0`, `1`, `2 × 2`) never invent artificial extra taps or fractional milestones — hit count is `min(exactGroups, tierCap)`. Passive gear (`swordPower`) still never skips math taps.
- **No frozen/clipped sprites:** Logical `(m.x, m.y)` never moves during visual lunge (`lungeX/Y` is draw-only), sibling monsters never attack or freeze mid-lunge while another monster is charged, and `startBossCounterTurn` / `cancelMonsterAttack` reset all 8 attack transform fields (`atkState`, `atkTimer`, `atkApplied`, `lungeX`, `lungeY`, `atkRot`, `atkScaleX`, `atkScaleY`) plus boss `'atk'` pose.

---

## 3. Approaches Considered

| Approach | Summary | Trade-offs | Decision |
|---|---|---|---|
| **A. Passive 3-Beat World Attacks Only** | Keep original prompt scope: 3-beat animations only on rare close contact (`triggerR < meetRadius`), flat 1–3 hits, existing knockback. | Kids almost never see regular monster attacks because math modal opens at `0.092` first; monsters still fly across clearing and stand idle during `HIT!` taps. | Rejected |
| **B. Cartoon Back-and-Forth Clash + Co-op Team Clash + Strength Hits + Close-Up Flinch** | Add close-up flinch, 2/3/4 strength-scaled hit caps, mid-combo `!` Clash wind-up on Medium/Heavy/Bosses with generous `0.95s` window (`⚔️ CLASH! +2🪙`), gentle non-punishing bonk if missed, and `team_clash` party save in Co-op. | Best balance of lively cartoon dueling, kid-friendly timing reward, zero frustration, and real Co-op teamwork. | **Selected** |
| **C. Active Dodge & Strike** | Force movement dodging between hits instead of tapping `HIT!` to clash. | Fun on desktop keyboard, but busier and harder for young kids on mobile touchscreens mid-combo. | Rejected |
| **D. Playful Auto-Clash (Zero Timing)** | Monsters swing back purely visually with automatic spark clash and zero timing interaction. | Very gentle, but misses the exciting interactive skill moment kids love. | Rejected |

---

## 4. Detailed Functional Design

### 4.1 Monster Strength Tiers & Math-Accurate Hit Scaling
Map each of the 20 monsters in `js/biomes.js` (or via a clean helper in `js/entitiesData.js` keyed by `monsterId` / `isBoss` / `behavior`) to a strength tier:
- **Light (`tier: 1`, `maxTaps: 2`):** `acorn`, `penguin`, `firefly`, `cave_bat`, `knight_slime`
- **Medium (`tier: 2`, `maxTaps: 3`):** `turnip`, `seal`, `frog`, `crystal_mole`, `baby_wyvern`
- **Heavy (`tier: 3`, `maxTaps: 4`):** `tortoise`, `fox`, `snail`, `crystal_golem`, `stone_guardian`
- **Boss (`isBoss: true`, `maxTaps: 3` per round):** `elder_tortoise`, `polar_bear`, `boss_mushroom_king`, `boss_crystal_wyrm`, `boss_dragon_lord` (keeping 3–5 multi-phase rounds = 9–15 hits total)

**Milestone Builder (`buildHitMilestones(step, totalGroups, targetValue, maxTaps = 3)`):**
- Default `maxTaps = 3` preserves backwards compatibility for any direct caller.
- If `groups <= maxTaps`: exact 1-to-1 skip-count taps (`1*step, 2*step, ..., targetValue`).
- If `groups > maxTaps`: distribute `groups` evenly across `maxTaps` strictly ascending integer-group milestones ending at `targetValue` (e.g., for `maxTaps = 4` and `groups = 7`, group cuts are `[2, 4, 6, 7]` → `[2*step, 4*step, 6*step, 7*step]`).
- For `+`/`−` mode (`isAddSub`): if `ans <= maxTaps`, exact `[1..ans]` (or `[0]` for 0); if `ans > maxTaps`, split into `maxTaps` strictly ascending integer milestones ending at `ans`.
- Note: Existing tests in `tests/verify_v2_logic.js` that charge a Light monster (`acorn`, `penguin`) and asserted `hitsTotal === 3` must be updated (either test on a Medium monster or assert the new tier-based count `2 / 3 / 4`), while keeping the sword-never-skips-math-taps invariant intact.

### 4.2 Close-Up Flinch Knockback Fix
- In `js/entitiesCombat.js` (`applyChargedHit`):
  - Replace `const knock = opts.knockScale || 0.032 + swordPower * 0.01;` with a tight, close-up flinch impulse:
    `const knock = opts.knockScale != null ? opts.knockScale : 0.009;` (bosses even steadier: `0.006`).
  - Cap skill `knockScale` on charged targets to `0.012–0.018` (down from `0.042–0.07`) so Class Skills (`Q`) and Biome Skills (`3–6`) feel punchy without shoving monsters across the clearing.
  - Add directional recoil tilt `m.hitTilt = -0.22 * (m.x >= h.x ? -1 : 1)` and mini-hop `m.recoilHop = 0.016` on both non-finisher hits (`applyChargedHit`) and boss round breaks (`advanceBossRound`).
  - Stronger swords (`swordPower`) still give richer sparkles, bigger slash arcs, and louder/snappier hit feedback — just not excessive pushback.

### 4.3 Monster 3-Beat Attack State Machine & 20 Biome Comic VFX
Owned inside `js/entitiesCombat.js` and wired into `js/entities.js`:

**Timing Config (`MONSTER_ATK_TIMING`):**
- `windupSec`: `0.38` (world close-contact attack)
- `clashWindupSec`: `0.95` (generous kid-readable mid-combo Clash window)
- `clashDelaySec`: `0.50` *(builder-check call: set `> hero.hitCooldown` of `0.38s` so blind button-mashing lands a normal hit before the `!` appears, while watching for `!` and tapping `HIT!` earns the interactive `⚔️ CLASH!` reward)*
- `strikeSec`: `0.16`
- `recoverSec`: `0.34`
- `totalSec`: `0.88` (world) / `1.45` (clash)
- `hitCooldownSec`: `2.4`

**Transient Monster Fields (initialized in `createMonster`):**
- `atkState: 'idle'` (`'idle' | 'windup' | 'strike' | 'recover'`)
- `atkMode: 'world'` (`'world' | 'clash'`)
- `atkTimer: 0`, `atkWindupDur: 0.38`, `atkDirX: 1`, `atkDirY: 0`, `atkApplied: false`
- `lungeX: 0`, `lungeY: 0`, `atkScaleX: 1`, `atkScaleY: 1`, `atkRot: 0`
- `hitTilt: 0`, `recoilHop: 0`
- `pendingClashTimer: 0`, `clashesUsed: 0`

**State Rules:**
1. **`startMonsterAttack(state, m, hero, opts)`:**
   - Guard: skip if `!m || !m.alive || m.chargeState !== 'idle' || (m.isBoss && (m.counterTurnTimer || 0) > 0)`. For `mode === 'world'`, also skip if `m.stunTimer > 0`. *(Builder-check call: `mode === 'clash'` is decoupled from hit-stun `m.stunTimer` so Tier 2–5 swords and skills never silently block Clash; additionally, `updateMonsters` always ticks `m.stunTimer` down even while `m.charged` is true, and chilled `m.slowTimer > 0` widens `clashWindupSec` by `+0.25s` to reward Frost Dash / Silk Trap.)*
   - `mode = (opts && opts.mode) === 'clash' ? 'clash' : 'world'`.
   - Locks `(atkDirX, atkDirY)` unit vector toward `hero`, sets `m.facing = atkDirX >= 0 ? 1 : -1`, `m.atkMode = mode`, `m.atkState = 'windup'`, `m.atkWindupDur = mode === 'clash' ? (MONSTER_ATK_TIMING.clashWindupSec + (m.slowTimer > 0 ? 0.25 : 0)) : MONSTER_ATK_TIMING.windupSec`, `m.atkTimer = m.atkWindupDur`, `m.atkApplied = false`, `m.atkCooldown = MONSTER_ATK_TIMING.hitCooldownSec`.
   - Emote glint: if no active taunt, set `m.emote = { text: mode === 'clash' ? '⚔️!' : '!', timer: Math.min(0.95, m.atkWindupDur), color: mode === 'clash' ? '#ff9800' : '#ff5252' }`. For `clash` mode, also float a crisp mini prompt popup `'⚔️ CLASH! Tap HIT!'` above the monster.
   - Anticipation dust puff at `(m.x, m.y)`.
   - If `m.isBoss`: call `setBossPose(m, 'atk', m.atkWindupDur + MONSTER_ATK_TIMING.strikeSec + MONSTER_ATK_TIMING.recoverSec, true)` immediately on wind-up (passing `poseDuration` in `boss_sync` so co-op guests mirror the exact duration).
   - If `mode === 'clash'` in Co-op (`StarlightCoop.isInCoop()`): emit lightweight `monster_windup` sync (`{ monsterUid, monsterId, duration: m.atkWindupDur }`) so teammates also see the monster's `!` wind-up and can intercept it!
2. **`cancelMonsterAttack(m)`:**
   - Resets `atkState = 'idle'`, `atkMode = 'world'`, `atkTimer = 0`, `atkApplied = false`, `lungeX = 0`, `lungeY = 0`, `atkRot = 0`, `atkScaleX = 1`, `atkScaleY = 1`, `pendingClashTimer = 0`.
   - If `m.isBoss && m.poseState === 'atk'`: resets `m.poseState = 'idle'` and `m.poseTimer = 0` so aborted swings never linger in `_atk.webp`.
3. **`updateMonsterAttack(state, m, simDt, hitHeroFn, bumpSafe, activeCharged)`:**
   - **Cancellation check:**
     - World attack (`atkMode === 'world'`): cancel if `bumpSafe || !m.alive || m.charged || !!activeCharged || m.stunTimer > 0 || m.chargeState !== 'idle' || (m.isBoss && (m.counterTurnTimer || 0) > 0)`.
     - Clash attack (`atkMode === 'clash'`): cancel if `!m.alive || !m.charged || (activeCharged && activeCharged.id !== m.id) || (m.isBoss && (m.counterTurnTimer || 0) > 0)` OR if hero is modal/shield-protected (`h.bounceArc || h.safeSpawnTimer > 0 || h.isThinking || (h.thinkingShieldTimer || 0) > 0 || (state.pendingCardDrops && state.pendingCardDrops.length > 0) || m.pausedProblem`). *(Note: `m.stunTimer` does NOT cancel `atkMode === 'clash'`, `isEncounterHeld` does not apply during an active charged combo, and `idleSafeTimer` does not cancel a clash mid-combo.)*
   - **`windup` phase:** Visual pull-back (`lungeX/Y`), squash wide, lean back. In `clash` mode, add a lively pulsing anticipation shimmer/ring around the monster so kids clearly spot the Clash timing window. On expire → `'strike'`, kick up dust puff, call `spawnMonsterAttackVfx(state, m, impactX, impactY)`.
   - **`strike` phase:** Visual forward lunge (`lungeX/Y` up to `0.025` regular / `0.032` boss), stretch, lean forward. At peak (`u >= 0.45 && !m.atkApplied`): set `m.atkApplied = true`.
     - Check live reach (`dist(m.x, m.y, h.x, h.y) <= (m.isBoss ? 0.072 : 0.056)` for world; `<= 0.115` for clash since hero is standing in duel range) and hero not protected.
     - If in reach: call `hitHeroFn(state, dmg, m, { fromMonsterStrike: true, bypassEncounterHold: m.atkMode === 'clash' })` where clash miss uses gentle half-strength damage (`Math.max(1, Math.round(m.atk * 0.5))`) so missed timing feels like a playful bonk rather than punishment.
     - If hero stepped clear (world mode): spawn a small miss puff + subtle `'💨 MISS!'` popup.
   - **`recover` phase:** Smooth elastic settle back to `0` / `1`, then `cancelMonsterAttack(m)`.
4. **All 20 Biome Comic VFX (`MONSTER_VFX_MAP`):**
   - Exact 20 IDs matching `js/biomes.js`: `acorn`, `turnip`, `tortoise`, `elder_tortoise`, `penguin`, `seal`, `fox`, `polar_bear`, `firefly`, `frog`, `snail`, `boss_mushroom_king`, `cave_bat`, `crystal_mole`, `crystal_golem`, `boss_crystal_wyrm`, `knight_slime`, `baby_wyvern`, `stone_guardian`, `boss_dragon_lord`.
   - Stored in `state.monsterEffects` (capped `<= 16`, life `0.36–0.46s`), ticked in `updateVfx`, drawn in `drawCombatVfx` with crisp `#4c2b1a` outlines and `source-over` blending only (never `'lighter'`).
   - Also spawn the monster's signature comic VFX when a `charge` monster finishes its telegraph and dashes, so charge monsters show off their bespoke VFX too!

### 4.4 Back-and-Forth Clash Trigger & Resolution
- **Scheduling a Clash counter-swing (inside `applyChargedHit`, non-finisher branch):**
  - Monster tier `>= 2` (Medium, Heavy, or Boss) AND `m.hitsTotal - m.hitsDone >= 1` AND `m.atkState === 'idle'` AND `m.clashesUsed < maxClashesForMonster` (Medium: `1`, Heavy: `2`, Boss: `2` per round).
  - Schedule `m.pendingClashTimer = MONSTER_ATK_TIMING.clashDelaySec` (`0.50s`), so the hero's hit + recoil flinch lands cleanly first (and blind rapid mashing lands a normal hit rather than auto-clashing), then `updateMonsters` pops `startMonsterAttack(state, m, h, { mode: 'clash' })` and increments `m.clashesUsed`.
  - When `chargeMonsterEncounter` starts a fresh combo (or `advanceBossRound` starts a new boss round), reset `m.clashesUsed = 0` and `m.pendingClashTimer = 0` and call `cancelMonsterAttack(m)`.
- **Triggering a Successful Clash (inside `applyChargedHit` — works for `HIT!`, Class Skill `Q`, AND Biome Skills `3–6`!):**
  - If `m.atkState === 'windup'` (whether `clash` or `world` mode!):
    - Cancel the monster's swing (`cancelMonsterAttack(m)`).
    - Spawn a dramatic **Clash Spark Burst** (`kind: 'clash_parry'` in `state.monsterEffects` + golden/white star burst + `addBurst(state, midX, midY, 'bounce', 0.11)`).
    - Play crisp clash audio (`Audio.critFanfare` or `Audio.swordSwing` + `Audio.coin`) + gentle hit-stop (`0.05s`) + micro screen shake (`5`, `0.18s`).
    - **Symmetric Solo vs. Co-op Payout (builder-check call — no double-dipping):**
      - Solo: award **`+2` bonus coins** (`awardCoins(state, 2, 'clash')`) and show **`⚔️ CLASH! +2🪙`** popup.
      - Co-op (`StarlightCoop.isInCoop()`): award **`+3` bonus coins** (`awardCoins(state, 3, 'team_clash')`) + **`⚔️ TEAM CLASH! +3🪙`** locally on the triggerer (replacing solo `+2🪙`), and call `StarlightCoop.sendTeamClash({ monsterUid: m.coopUid || String(m.id), monsterId: m.monsterId || m.type, x: m.x, y: m.y, bonusCoins: 3 })` so remote teammates (never echoed back to the originating player) receive the same `+3🪙` + visual spark burst + local swing cancel!
    - Return `clashed: true` in the `applyChargedHit` result object.

### 4.5 4-Player Co-op Integration (`js/coop.js`, `js/entitiesBoss.js`, `js/main.js`)
- **`js/coop.js`:**
  - Add `'team_clash'` and `'monster_windup'` to allowed packet types & `sanitizePacket`:
    - `team_clash`: `{ type: 'team_clash', playerId, monsterUid, monsterId, x, y, bonusCoins }` (`bonusCoins` clamped `1..5`).
    - `monster_windup`: `{ type: 'monster_windup', playerId, monsterUid, monsterId, duration }` (`duration` clamped `0.3..2.0`).
  - **Symmetric Host/Guest relay & throttle (builder-check call):**
    - Host enforces a `2.0s` per-`monsterUid` cooldown on `team_clash` payouts (matching existing `team_combo` anti-farm throttle).
    - When Host triggers `sendTeamClash`, Host broadcasts to all Guests (Host already applied local payout/VFX). When a Guest triggers `sendTeamClash`, Host applies `emit('team_clash', pkt)` locally and forwards to all *other* Guests (skipping the originating Guest). Same exclude-sender symmetry for `monster_windup`.
  - Expose `sendTeamClash(payload)` and `sendMonsterWindup(payload)` on `StarlightCoop`.
- **`js/entitiesBoss.js`:**
  - Add `applyCoopTeamClash(state, pkt)`: finds matching alive monster by `coopUid` (or boss), calls `deps.cancelMonsterAttack(m)`, spawns clash sparks + burst, awards remote teammates `pkt.bonusCoins || 3` coins, and shows **`🤝 TEAM CLASH! +3🪙`** popup + toast + fanfare!
  - Add `applyCoopMonsterWindup(state, pkt)`: finds matching alive monster by `coopUid` (or boss); if it's currently idle (not in boss counter-turn), kicks off a visual wind-up glint (`startMonsterAttack` in `clash` mode if charged, or visual `'!'` wind-up cue) so teammates see the monster telegraphing across screens!
  - Extend `boss_sync` with optional `poseDuration` (`0.3..2.5`, sanitized in `js/coop.js`); in `applyCoopBossSync`, use `pkt.poseDuration || (pkt.poseState === 'skill' ? 1.95 : 0.90)` so co-op guests stay aligned with host `_atk` timing for both `0.88s` world swings and `1.45s` clash wind-ups.
  - In `startBossCounterTurn`: call `deps.cancelMonsterAttack(boss)` before setting `'skill'` pose so all 8 attack transform fields reset cleanly.
- **`js/main.js`:**
  - Wire `team_clash` and `monster_windup` listeners in Co-op event setup to call `Entities.applyCoopTeamClash(gameState, pkt)` and `Entities.applyCoopMonsterWindup(gameState, pkt)`.

### 4.6 Rendering, Grounded Overlays & Exports (`js/entities.js`)
- In `drawAll`:
  - Compute grounded screen anchor `basePos = World.worldToScreen(m.x, m.y)` for grounded rings (Golden Wanted aura, Charged ring, new pale frost ring `#8ef4ff` when `m.slowTimer > 0`, and new pulsing amber-gold Clash warning ring when `m.atkState === 'windup' && m.atkMode === 'clash'`).
  - Pass visual-only `drawXPos = m.x + (m.lungeX || 0)`, `drawYPos = m.y + (m.lungeY || 0)`, `drawZ = (m.zHeight || 0) + (m.recoilHop || 0)` to `drawAnimatedSprite(...)`, multiplying `sx *= (m.atkScaleX || 1)`, `sy *= (m.atkScaleY || 1)`, `rot += (m.atkRot || 0) + (m.hitTilt || 0)` (plus subtle shiver when `m.slowTimer > 0` and cheeky micro-wiggle when `m.charged && m.atkState === 'idle'`).
  - Keep floating status pills (`Hit X of Y`, `WANTED`, `Seals`, `Tap FIGHT!`) anchored cleanly to `basePos.x` so pills never jitter horizontally when the monster lunges, while `m.emote` tracks `info.pos` on the sprite.
- Export additive helpers on `window.StarlightEntities` (zero breaking changes) for clean unit testing:
  `MONSTER_ATK_TIMING`, `MONSTER_VFX_MAP`, `getMonsterHitCap`, `startMonsterAttack`, `cancelMonsterAttack`, `isPlayerSafeFromBump`, `applyChargedHit`, `applyCoopTeamClash`.

---

## 5. Verification Plan
Following `AGENTS.md` §4 (all 3 tiers — combat & animations):
1. **Tier 1 (Syntax & Unit Tests):** `node --check` on all modified JS files + `sw.js`, and `node tests/verify_v2_logic.js` with new unit tests covering:
   - 3-beat lifecycle (`idle → windup → strike → recover → idle`) keeping logical `(m.x, m.y)` untouched
   - Reach-checked impact timing (no damage during wind-up, single hit at strike peak, miss if hero steps away)
   - Safe-state cancellation (`bumpSafe`, `setEncounterHold`, `activeCharged` sibling cancellation, `stunTimer`, boss `counterTurnTimer`) + resetting all 8 transform fields & boss `'atk'` pose
   - Boss early `_atk` pose on wind-up & clean override in `startBossCounterTurn`
   - All 20 monsters covered in `MONSTER_VFX_MAP`
   - Strength-scaled hit caps (`Light = 2`, `Medium = 3`, `Heavy = 4`, `Boss = 3/round`) preserving exact math skip-counting
   - Close-up flinch knockback (`<= 0.015` regardless of `swordPower`) + `hitTilt` / `recoilHop` on hit & boss round break
   - Back-and-Forth Clash scheduling, clash parry reward (`+2` coins, swing cancelled, hit counted), and gentle half-dmg bonk on missed timing without uncharging monster
   - Co-op `team_clash` packet sanitization, relay, and `applyCoopTeamClash` party cancel + reward
2. **Tier 2 (Visual Smoke):** `node tests/visual_smoke.js` confirming `0 issue(s)` across `1280×720`, `844×390`, and `390×844`.
3. **Tier 3 (Interactive Browser Walkthrough):** Live headless/browser verification at `1280×720` and `844×390` exercising actual combat (monster recoil flinch, mid-combo `!` Clash wind-up → `⚔️ CLASH!` trigger → clean completion, comic VFX rendering, zero console errors) with mid-action screenshot inspection.

---

## 6. Left to the Builder
- Exact canvas stroke/curve geometry for each of the 20 comic VFX kinds in `drawCombatVfx` (matching the `#4c2b1a` storybook ink palette and `MONSTER_VFX_MAP` descriptors).
- Exact easing curves for anticipation pull-back, forward lunge snap, and elastic recovery settle.
- Exact ordering of updating existing `hitsTotal === 3` assertions in `tests/verify_v2_logic.js` that happen to spawn a Light monster (`acorn`/`penguin`).
