# Interactive Monster Combat, Back-and-Forth Clash & Co-op Team Clash (`v40`) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Deliver kid-readable 3-beat monster attacks with 20 biome comic VFX, close-up flinch knockback, strength-scaled 2/3/4 hit caps, interactive Back-and-Forth Clash (`⚔️ CLASH!`), and 4-player Co-op `TEAM CLASH!` + synced boss `_atk` timing (`v40`).

**Architecture:** All monster attack state transitions (`MONSTER_ATK_TIMING`, `MONSTER_VFX_MAP`, `startMonsterAttack`, `cancelMonsterAttack`, `spawnMonsterAttackVfx`, `updateMonsterAttack`) live inside `js/entitiesCombat.js`, keeping `js/entities.js` a lean simulation/rendering facade. Strength-tier hit-cap data (`getMonsterStrengthTier`, `getMonsterHitCap`, extended `buildHitMilestones`) lives in `js/entitiesData.js`. Co-op `team_clash`, `monster_windup`, and `boss_sync.poseDuration` flow through `js/coop.js` → `js/main.js` → `js/entitiesBoss.js` (`applyCoopTeamClash`, `applyCoopMonsterWindup`, `applyCoopBossSync`).

**Architecture Diagram:**

```mermaid
graph TD
    subgraph "Data & Math Scaling"
        ED["js/entitiesData.js<br/>getMonsterStrengthTier, getMonsterHitCap, buildHitMilestones"]
    end
    subgraph "Combat & 3-Beat Attack Engine"
        EC["js/entitiesCombat.js<br/>MONSTER_ATK_TIMING, MONSTER_VFX_MAP,<br/>startMonsterAttack, cancelMonsterAttack,<br/>updateMonsterAttack, applyChargedHit, Clash"]
    end
    subgraph "World Loop & Rendering Facade"
        EN["js/entities.js<br/>createMonster, updateMonsters, hitHero, drawAll"]
    end
    subgraph "Boss & 4-Player Co-op Sync"
        EB["js/entitiesBoss.js<br/>setBossPose, startBossCounterTurn,<br/>applyCoopTeamClash, applyCoopMonsterWindup"]
        CO["js/coop.js<br/>team_clash, monster_windup, boss_sync"]
        MN["js/main.js<br/>Co-op event wiring"]
    end
    ED --> EC
    EC --> EN
    EB --> EN
    EC -->|"setBossPose / sendTeamClash / sendMonsterWindup"| CO
    CO --> MN --> EB
```

**Tech Stack:** Vanilla HTML5 Canvas / ES6 JS (`window.Starlight*` IIFE modules, zero build step), Node `vm` unit suite (`tests/verify_v2_logic.js`), Playwright/Chrome visual smoke (`tests/visual_smoke.js`), PWA Service Worker (`sw.js`).

**Spec:** [2026-12-29-interactive-monster-combat-v40-design.md](file:///h:/My%20Drive/ragnamath/docs/superpowers/specs/2026-12-29-interactive-monster-combat-v40-design.md)

## Global Constraints
- Vanilla JS only, zero build step, no new `.webp` assets, `sw.js` `CORE_PRECACHE` unchanged (`43` files, `< 3 MB`), `CACHE_NAME = 'starlight-meadows-v40'`.
- Do NOT modify `js/storage.js` (`schemaVersion: 8`; all new monster fields are transient runtime state).
- Zero `ctx.globalCompositeOperation = 'lighter'`; all comic VFX outlines use crisp `#4c2b1a` with `source-over` blending.
- Preserve Option B auto-battle hold (`2.0s` / `>= 0.055` step-away), no ground tap-to-walk, all kid-safe shields (`isThinking`, `thinkingShieldTimer`, `idleSafeTimer >= 1.8`, `autoRoute`, `goShieldUntil`, `bounceArc`, `pendingCardDrops`, `pausedProblem`), and all existing `window.Starlight*` public APIs.
- Missing a Clash timing window never resets `m.hitsDone`, never uncharges the monster, and never drops hero HP below `1`.

## Review Focus
1. **Tier 2–5 Sword / Skill Stun Blocking Clash:** Upgraded swords and skills set `m.stunTimer > 0`; `updateMonsters` must tick `m.stunTimer` while charged AND `mode === 'clash'` must NOT be cancelled by `m.stunTimer`, while chilled `m.slowTimer > 0` widens `clashWindupSec` by `+0.25s` (pinned in Task 2).
2. **Sibling Monster Freezing Mid-Lunge When Another Monster Charges:** If Monster A is in `'windup'`/`'strike'` and Monster B becomes `activeCharged`, Monster A must immediately call `cancelMonsterAttack(m)` resetting all 8 transform fields instead of continuing to hit or freezing tilted (pinned in Task 2).
3. **Boss Interrupted Mid-Windup Stuck in `_atk.webp` or Tilted in `_skill.webp`:** `cancelMonsterAttack` must clear boss `poseState = 'idle'`/`poseTimer = 0` when `poseState === 'atk'`, and `startBossCounterTurn` must call `cancelMonsterAttack(boss)` before setting `'skill'` (pinned in Task 2).
4. **Blind Rapid `HIT!` Mashing Auto-Winning Clash:** Because `clashDelaySec` (`0.50s`) `>` `hero.hitCooldown` (`0.38s`), tapping `HIT!` at `t = 0.40s` must land a normal hit (`clashed: false`) rather than auto-clashing, while tapping during `t = 0.50s–1.45s` wins `⚔️ CLASH!` (pinned in Task 2).
5. **Co-op Host/Guest `team_clash` Double-Dip & Coin Farming:** Triggerer in Co-op must earn `+3🪙` once (not `+2` + `+3`), remote teammates earn `+3🪙`, Host never echoes back to the sender, and a `2.0s` per-`monsterUid` Host throttle blocks rapid coin farming (pinned in Task 3).

---

### Task 1: Strength-Scaled Hit Caps & Close-Up Flinch Knockback

**Files:**
- Modify: [js/entitiesData.js](file:///h:/My%20Drive/ragnamath/js/entitiesData.js#L349-L475)
- Modify: [js/entitiesCombat.js](file:///h:/My%20Drive/ragnamath/js/entitiesCombat.js#L115-L185), [js/entitiesCombat.js](file:///h:/My%20Drive/ragnamath/js/entitiesCombat.js#L410-L645), [js/entitiesCombat.js](file:///h:/My%20Drive/ragnamath/js/entitiesCombat.js#L745-L1160)
- Test: [tests/verify_v2_logic.js](file:///h:/My%20Drive/ragnamath/tests/verify_v2_logic.js)

**Interfaces:**
- Consumes: `window.StarlightBiomes` monster IDs (`acorn`, `turnip`, `tortoise`, etc.).
- Produces on `window._StarlightEntitiesParts.data` (and re-exported on `StarlightEntities`):
  - `MONSTER_STRENGTH_TIERS`: map of all 20 monster IDs → `1 | 2 | 3` (bosses resolve to tier `3` / `isBoss`).
  - `getMonsterStrengthTier(monsterOrId, isBoss)` → `1 | 2 | 3`.
  - `getMonsterHitCap(monsterOrId, isBoss)` → `2` (Light), `3` (Medium or Boss), `4` (Heavy).
  - `buildHitMilestones(step, totalGroups, targetValue, maxTaps = 3)` → ascending integer array of length `<= maxTaps` ending at `targetValue`.

- [ ] **Step 1: Write failing unit tests in `tests/verify_v2_logic.js`**
  Add test `'Strength-scaled hit caps (Light 2 / Medium 3 / Heavy 4 / Boss 3) & close-up flinch knockback'`:
  - Assert `E.getMonsterHitCap('acorn') === 2`, `E.getMonsterHitCap('turnip') === 3`, `E.getMonsterHitCap('tortoise') === 4`, `E.getMonsterHitCap('elder_tortoise', true) === 3`.
  - Assert all 20 monsters from `StarlightBiomes.getAllMonsters()` have valid strength caps (`2`, `3`, or `4`).
  - Charge a Light (`acorn`), Medium (`turnip`), and Heavy (`tortoise`) monster with `2 × 7 = 14`: assert `hitsTotal` is `2`, `3`, `4` respectively, each `hitMilestones` is strictly ascending and ends at `14`, and `2 × 2 = 4` on Heavy (`tortoise`) stays exact `2` taps (`[2, 4]`) without inventing fake taps.
  - Equip Tier 5 sword (`sword_castle`, `swordPower === 5`), hit a charged Medium monster (`turnip`): assert `Math.hypot(m.knockX, m.knockY) <= 0.015` (close-up flinch, not `0.082`), `Math.abs(m.hitTilt) > 0`, and `m.recoilHop > 0`.

- [ ] **Step 2: Run test suite to confirm new test fails**
  Run: `node tests/verify_v2_logic.js`
  Expected: FAIL (`E.getMonsterHitCap is not a function`).

- [ ] **Step 3: Implement strength tiers & milestone cap in `js/entitiesData.js`**
  - Define `MONSTER_STRENGTH_TIERS` covering all 20 IDs:
    - Tier 1 (Light, cap `2`): `acorn`, `penguin`, `firefly`, `cave_bat`, `knight_slime`
    - Tier 2 (Medium, cap `3`): `turnip`, `seal`, `frog`, `crystal_mole`, `baby_wyvern`
    - Tier 3 (Heavy, cap `4`): `tortoise`, `fox`, `snail`, `crystal_golem`, `stone_guardian`
    - Bosses (`elder_tortoise`, `polar_bear`, `boss_mushroom_king`, `boss_crystal_wyrm`, `boss_dragon_lord`): `getMonsterHitCap` returns `3` per round.
  - Update `buildHitMilestones(step, totalGroups, targetValue, maxTaps = 3)` to distribute `groups > maxTaps` evenly across `maxTaps` strictly ascending integer group cuts (`Math.round((groups * i) / maxTaps)`, clamping each cut strictly `> prev` and `< groups` for `i < maxTaps`, last cut `= targetValue`).
  - Export `MONSTER_STRENGTH_TIERS`, `getMonsterStrengthTier`, `getMonsterHitCap` from `entitiesData.js` and re-export `getMonsterHitCap` on `StarlightEntities` in `js/entities.js`.

- [ ] **Step 4: Wire `getMonsterHitCap`, close-up knockback & recoil into `js/entitiesCombat.js`**
  - In `chargeMonsterEncounter`: compute `maxTaps = getMonsterHitCap(monster, monster.isBoss)`. For `isAddSub`, split `ans > maxTaps` into `maxTaps` strictly ascending integer milestones ending at `ans`; for multiply/divide, call `buildHitMilestones(step, totalGroups, problem.answer, maxTaps)`.
  - In `applyChargedHit` (non-finisher): set `const knock = opts.knockScale != null ? opts.knockScale : (m.isBoss ? 0.006 : 0.009);`, set `m.hitTilt = -0.22 * (m.x >= h.x ? -1 : 1)` and `m.recoilHop = 0.016`.
  - In `advanceBossRound`: also set `m.hitTilt = -0.24 * (m.x >= h.x ? -1 : 1)` and `m.recoilHop = 0.018`.
  - Trim charged-target skill `knockScale` in `performClassSkill` and `performActionSkill` (`0.042–0.07` → `0.012–0.018`; uncharged AoE knock `0.05–0.08` → `0.022–0.032`).
  - Update any pre-existing assertions in `tests/verify_v2_logic.js` that specifically spawned a Light monster (`acorn`/`penguin`) and hardcoded `hitsTotal === 3` so they reflect Light = `2` (or test Medium/Heavy where 3/4 is intended), keeping sword-never-skips-math-taps intact.

- [ ] **Step 5: Verify syntax & logic tests**
  Run: `node --check js/entitiesData.js js/entitiesCombat.js js/entities.js; node tests/verify_v2_logic.js`
  Expected: `0` syntax errors, all logic tests PASS.

- [ ] **Step 6: Commit Task 1**
  ```bash
  git add AGENTS.md docs/superpowers/specs/2026-12-29-interactive-monster-combat-v40-design.md docs/superpowers/plans/2026-12-29-interactive-monster-combat-v40.md js/entitiesData.js js/entitiesCombat.js js/entities.js tests/verify_v2_logic.js
  git commit -m "feat: add strength-scaled hit caps and close-up flinch knockback (v40)"
  ```

---

### Task 2: Monster 3-Beat Attack Engine, 20 Biome Comic VFX, Boss Early `_atk` & Back-and-Forth Clash

**Files:**
- Modify: [js/entitiesCombat.js](file:///h:/My%20Drive/ragnamath/js/entitiesCombat.js)
- Modify: [js/entitiesBoss.js](file:///h:/My%20Drive/ragnamath/js/entitiesBoss.js#L76-L310)
- Modify: [js/entities.js](file:///h:/My%20Drive/ragnamath/js/entities.js#L54-L195), [js/entities.js](file:///h:/My%20Drive/ragnamath/js/entities.js#L260-L360), [js/entities.js](file:///h:/My%20Drive/ragnamath/js/entities.js#L685-L760), [js/entities.js](file:///h:/My%20Drive/ragnamath/js/entities.js#L1650-L1905), [js/entities.js](file:///h:/My%20Drive/ragnamath/js/entities.js#L3000-L3081)
- Test: [tests/verify_v2_logic.js](file:///h:/My%20Drive/ragnamath/tests/verify_v2_logic.js)

**Interfaces:**
- Consumes: `getMonsterStrengthTier`, `setBossPose`, `hitHero`, `isPlayerSafeFromBump`.
- Produces on `combat` (and re-exported on `StarlightEntities`):
  - `MONSTER_ATK_TIMING = { windupSec: 0.38, clashWindupSec: 0.95, clashDelaySec: 0.50, strikeSec: 0.16, recoverSec: 0.34, totalSec: 0.88, hitCooldownSec: 2.4 }`
  - `MONSTER_VFX_MAP` (all 20 monster IDs → `{ kind, color, accent, icon, label }`)
  - `startMonsterAttack(state, m, hero, opts)` → `boolean`
  - `cancelMonsterAttack(m)` → `void`
  - `spawnMonsterAttackVfx(state, m, impactX, impactY, overrideKind)` → `object | null`
  - `updateMonsterAttack(state, m, simDt, hitHeroFn, bumpSafe, activeCharged)` → `boolean`
  - Exports on `StarlightEntities`: `MONSTER_ATK_TIMING`, `MONSTER_VFX_MAP`, `startMonsterAttack`, `cancelMonsterAttack`, `isPlayerSafeFromBump`, `applyChargedHit`.

- [ ] **Step 1: Write failing unit tests in `tests/verify_v2_logic.js`**
  Add tests covering every item in Review Focus 1–4 plus all Phase 1 requirements:
  1. **Monster 3-beat lifecycle:** `startMonsterAttack` steps `idle → windup → strike → recover → idle` over `~0.88s`, locks `(atkDirX, atkDirY)`, produces non-zero `lungeX/Y`, spawns `state.monsterEffects`, and leaves logical `(m.x, m.y)` untouched.
  2. **Reach-checked impact:** `hitHero` does NOT fire during `windup`, fires **once** at peak `strike` when hero stays in reach (`<= 0.056` / `0.072` boss), and deals **0** damage if hero steps outside reach before peak `strike`.
  3. **Safe-state & sibling cancellation:** `bumpSafe`, `setEncounterHold`, `m.charged = true` (cancelling `'world'` attack), `activeCharged` (cancelling sibling monster mid-lunge!), `m.stunTimer > 0` (world mode), and boss `counterTurnTimer > 0` all reset all 8 fields (`atkState`, `atkTimer`, `atkApplied`, `lungeX`, `lungeY`, `atkRot`, `atkScaleX`, `atkScaleY`) and clear boss `'atk'` pose.
  4. **Boss early `_atk` timing:** Boss wind-up immediately sets `boss.poseState === 'atk'` and `boss.poseTimer > 0` *before* `hitHero` fires; `startBossCounterTurn` cleanly resets `atkState = 'idle'` + all transforms and sets `poseState === 'skill'`.
  5. **20-monster VFX coverage:** Every monster in `StarlightBiomes.getAllMonsters()` exists in `E.MONSTER_VFX_MAP` with non-empty `{ kind, color, accent, icon, label }`.
  6. **Back-and-Forth Clash (including Review Focus #1 & #4):**
     - Charge a Medium monster (`turnip`, 3 hits) with Tier 5 sword equipped (`swordPower === 5`); land Hit 1 → assert `pendingClashTimer === 0.50`.
     - Step `0.40s` (blind rapid mash right after `0.38s` hitCooldown) and tap `performManualHit` → assert `res.clashed` is falsy (no auto-clash from mashing!).
     - Reset and step `0.55s` → assert `m.atkState === 'windup'` and `m.atkMode === 'clash'` even though Tier 5 sword applied `stunTimer`!
     - Tap `performManualHit` during `'windup'` → assert `res.clashed === true`, `m.atkState === 'idle'`, hero coins increased by `+2`, and `m.hitsDone` incremented.
     - Test missed Clash timing (let full `0.95s + 0.16s` elapse): hero takes gentle half-strength bonk (`>= 1` HP loss, hero stays `>= 1` HP), `m.charged` remains `true`, and `m.hitsDone` is NOT reset.
     - Test chilled Clash (`m.slowTimer = 2.0`): assert `m.atkWindupDur` is widened by `+0.25s` (`1.20s`).

- [ ] **Step 2: Run test suite to verify new tests fail**
  Run: `node tests/verify_v2_logic.js`
  Expected: FAIL (`MONSTER_VFX_MAP` / `startMonsterAttack` undefined).

- [ ] **Step 3: Implement 3-beat engine, `MONSTER_VFX_MAP`, Clash scheduling & Clash parry in `js/entitiesCombat.js`**
  - Add `MONSTER_ATK_TIMING` and all 20 entries of `MONSTER_VFX_MAP` (matching `js/biomes.js` IDs and spec colors/themes).
  - Implement `startMonsterAttack`, `cancelMonsterAttack`, `spawnMonsterAttackVfx`, and `updateMonsterAttack` (using exact guards from Spec §4.3, including `activeCharged` sibling cancel and `mode === 'clash'` decoupling from `m.stunTimer`).
  - In `applyChargedHit`:
    - Check Clash parry BEFORE cancelling: if `m.atkState === 'windup'`, trigger Clash (`cancelMonsterAttack(m)`, spawn `'clash_parry'` effect + burst + sparkles + `Audio.critFanfare`, `hitStopTimer = 0.05`, `World.triggerShake(5, 0.18)`, solo `+2🪙` / Co-op `+3🪙` + `sendTeamClash`, set `wasClashed = true`).
    - Otherwise call `cancelMonsterAttack(m)` on any hit/interruption.
    - On non-finisher hit when `m.hitsTotal - m.hitsDone >= 1`: if tier `>= 2` (Medium/Heavy/Boss) and `m.clashesUsed < maxClashes` (Medium `1`, Heavy `2`, Boss `2`), schedule `m.pendingClashTimer = MONSTER_ATK_TIMING.clashDelaySec` (`0.50s`).
    - Include `clashed: wasClashed` in return object.
  - In `chargeMonsterEncounter` and `advanceBossRound`: reset `m.clashesUsed = 0`, `m.pendingClashTimer = 0`, and call `cancelMonsterAttack(m)`.
  - In `updateVfx`: tick & splice `state.monsterEffects` (capped `<= 16`).

- [ ] **Step 4: Wire transient fields, `updateMonsters`, `setEncounterHold`, `hitHero`, and Boss counter-turn cancel in `js/entities.js` & `js/entitiesBoss.js`**
  - `js/entities.js`:
    - Pass `setBossPose: (...a) => bossMod.setBossPose(...a)` into `parts.createCombat(...)`, and `cancelMonsterAttack: (...a) => combat.cancelMonsterAttack(...a)` into `parts.createBoss(...)`.
    - Add `monsterEffects: []` in `createGameState`, and initialize all transient fields on `createMonster` (`atkState: 'idle'`, `atkMode: 'world'`, `atkTimer: 0`, `atkWindupDur: 0.38`, `atkDirX: 1`, `atkDirY: 0`, `atkApplied: false`, `lungeX: 0`, `lungeY: 0`, `atkScaleX: 1`, `atkScaleY: 1`, `atkRot: 0`, `hitTilt: 0`, `recoilHop: 0`, `pendingClashTimer: 0`, `clashesUsed: 0`).
    - In `setEncounterHold`: call `cancelMonsterAttack(m)` on every alive monster.
    - In `updateMonsters`:
      - Decay `m.hitTilt` (`Math.pow(0.002, simDt)`), `m.recoilHop` (`Math.pow(0.001, simDt)`), and **always** tick `m.stunTimer` down (even while `m.charged`!).
      - In `if (m.charged)` branch: if `m.atkState !== 'idle' && m.atkMode === 'world'`, cancel it; if `m.pendingClashTimer > 0`, decrement and trigger `startMonsterAttack(state, m, h, { mode: 'clash' })` + `m.clashesUsed += 1` when it hits `0`; if `m.atkState !== 'idle'`, run `updateMonsterAttack(state, m, simDt, hitHero, bumpSafe, activeCharged)`; keep cheeky idle bob/animPhase and `continue`.
      - In `if (activeCharged)` branch (sibling monster): call `cancelMonsterAttack(m)` if `m.atkState !== 'idle'`, then `continue`.
      - Before patrol/charge logic: run `updateMonsterAttack(...)`; if active, `continue`. Ensure `chargeState === 'telegraph'` doesn't trigger while `atkState !== 'idle'`, and when `chargeState` transitions `'telegraph' → 'charge'`, call `spawnMonsterAttackVfx(state, m, m.x + m.chargeDirX * 0.03, m.y + m.chargeDirY * 0.02)`.
      - Replace instant melee hit block (`contactR`) with `triggerR = m.isBoss ? 0.068 : 0.052` calling `startMonsterAttack(state, m, h, { mode: 'world' })`.
    - In `hitHero`: guard duplicate `setBossPose(sourceMonster, 'atk', 0.4)` with `&& !o.fromMonsterStrike`.
    - Export `MONSTER_ATK_TIMING`, `MONSTER_VFX_MAP`, `startMonsterAttack`, `cancelMonsterAttack`, `isPlayerSafeFromBump`, `applyChargedHit` on `window.StarlightEntities`.
  - `js/entitiesBoss.js`:
    - Update `setBossPose` to include `poseDuration: dur` in `sendBossSync`.
    - In `startBossCounterTurn`: call `if (deps.cancelMonsterAttack) deps.cancelMonsterAttack(boss);` before `setBossPose(boss, 'skill', 1.95)`.

- [ ] **Step 5: Verify syntax & logic tests**
  Run: `node --check js/entitiesCombat.js js/entitiesBoss.js js/entities.js; node tests/verify_v2_logic.js`
  Expected: `0` syntax errors, all logic tests PASS.

- [ ] **Step 6: Commit Task 2**
  ```bash
  git add js/entitiesCombat.js js/entitiesBoss.js js/entities.js tests/verify_v2_logic.js
  git commit -m "feat: add 3-beat monster attacks, 20 VFX map, early boss _atk and Clash (v40)"
  ```

---

### Task 3: 4-Player Co-op `team_clash`, `monster_windup`, & Synced Boss `_atk` Duration

**Files:**
- Modify: [js/coop.js](file:///h:/My%20Drive/ragnamath/js/coop.js#L34-L42), [js/coop.js](file:///h:/My%20Drive/ragnamath/js/coop.js#L220-L355), [js/coop.js](file:///h:/My%20Drive/ragnamath/js/coop.js#L510-L556)
- Modify: [js/entitiesBoss.js](file:///h:/My%20Drive/ragnamath/js/entitiesBoss.js#L353-L384), [js/entitiesBoss.js](file:///h:/My%20Drive/ragnamath/js/entitiesBoss.js#L535-L565), [js/entitiesBoss.js](file:///h:/My%20Drive/ragnamath/js/entitiesBoss.js#L875-L903)
- Modify: [js/entities.js](file:///h:/My%20Drive/ragnamath/js/entities.js#L69-L115), [js/entities.js](file:///h:/My%20Drive/ragnamath/js/entities.js#L3020-L3081)
- Modify: [js/main.js](file:///h:/My%20Drive/ragnamath/js/main.js#L1002-L1024)
- Test: [tests/verify_v2_logic.js](file:///h:/My%20Drive/ragnamath/tests/verify_v2_logic.js)

**Interfaces:**
- Produces on `StarlightCoop`: `sendTeamClash(payload)`, `sendMonsterWindup(payload)`, sanitized `'team_clash'`, `'monster_windup'`, and `boss_sync.poseDuration`.
- Produces on `StarlightEntities`: `applyCoopTeamClash(state, pkt)`, `applyCoopMonsterWindup(state, pkt)`.

- [ ] **Step 1: Write failing Co-op unit tests in `tests/verify_v2_logic.js`**
  Add test `'Co-op Team Clash, synced monster wind-up, anti-farm throttle & boss _atk poseDuration'` (using existing mock transport pattern in `verify_v2_logic.js`):
  - Verify `sanitizePacket` accepts/clamps `team_clash`, `monster_windup`, and `boss_sync.poseDuration`.
  - Spin up mock Host + Guest pair:
    - Guest lands Clash → Host receives `team_clash` once (Guest does NOT receive echo back); Host's `applyCoopTeamClash` cancels monster wind-up, awards `+3🪙`, and adds `TEAM CLASH!` popup.
    - Second `team_clash` for the same `monsterUid` within `2.0s` is throttled by Host (no duplicate coin farm).
    - Host sends `boss_sync` with `{ poseState: 'atk', poseDuration: 1.45 }` → Guest's `applyCoopBossSync` sets `boss.poseState === 'atk'` and `boss.poseTimer >= 1.4`.
    - Host triggers `sendMonsterWindup` → Guest receives `monster_windup` and `applyCoopMonsterWindup` shows wind-up cue on matching alive monster.

- [ ] **Step 2: Run test suite to confirm new Co-op test fails**
  Run: `node tests/verify_v2_logic.js`
  Expected: FAIL (`sendTeamClash` / `applyCoopTeamClash` undefined).

- [ ] **Step 3: Implement Co-op packets, Host throttle & relay in `js/coop.js`**
  - Add `'team_clash'` and `'monster_windup'` to `ALLOWED_PACKET_TYPES` and `applyGamePkt`.
  - Sanitize `team_clash` (`monsterUid`, `monsterId`, `x`, `y`, `bonusCoins` clamped `1..5`), `monster_windup` (`monsterUid`, `monsterId`, `duration` clamped `0.3..2.0`), and add optional `poseDuration` (`0.3..2.5`) to `boss_sync`.
  - Add `lastClashByUid = {}` map in `createInstance` (cleared on `resetToSolo`); in `sendPacket` (Host) and `onGuestData` (Guest), drop `team_clash` if `Date.now() - (lastClashByUid[uid] || 0) < 2000`, else stamp `lastClashByUid[uid] = Date.now()` and forward symmetrically (never echoing back to sender).
  - Expose `sendTeamClash` and `sendMonsterWindup`.

- [ ] **Step 4: Implement `applyCoopTeamClash`, `applyCoopMonsterWindup`, & `poseDuration` in `js/entitiesBoss.js`, `js/entities.js`, and `js/main.js`**
  - Wire `startMonsterAttack` and `spawnMonsterAttackVfx` into `createBoss` deps in `js/entities.js`; re-export `applyCoopTeamClash` and `applyCoopMonsterWindup`.
  - In `js/entitiesBoss.js`: implement `applyCoopTeamClash` (cancel swing, spawn `'clash_parry'` + burst + sparkles, `+3🪙`, `'🤝 TEAM CLASH! +3🪙'` popup + toast + fanfare), `applyCoopMonsterWindup` (match alive monster by `coopUid`/boss; if idle and not in counter-turn, trigger visual wind-up glint/pose), and use `pkt.poseDuration || (pkt.poseState === 'skill' ? 1.95 : 0.90)` in `applyCoopBossSync`.
  - In `js/main.js`: subscribe `team_clash` → `Entities.applyCoopTeamClash(gameState, pl)` and `monster_windup` → `Entities.applyCoopMonsterWindup(gameState, pl)`.

- [ ] **Step 5: Verify syntax & logic tests**
  Run: `node --check js/coop.js js/entitiesBoss.js js/entities.js js/main.js; node tests/verify_v2_logic.js`
  Expected: `0` syntax errors, all logic tests PASS.

- [ ] **Step 6: Commit Task 3**
  ```bash
  git add js/coop.js js/entitiesBoss.js js/entities.js js/main.js tests/verify_v2_logic.js
  git commit -m "feat: wire Co-op Team Clash, monster wind-up sync and boss _atk poseDuration (v40)"
  ```

---

### Task 4: Comic VFX Renderer, Visual Lunge Offset, Grounded Overlays, Frost & Clash Rings

**Files:**
- Modify: [js/entitiesCombat.js](file:///h:/My%20Drive/ragnamath/js/entitiesCombat.js#L1760-L2170) (`drawCombatVfx`)
- Modify: [js/entities.js](file:///h:/My%20Drive/ragnamath/js/entities.js#L2520-L2790) (`drawAll`)

**Interfaces:**
- Consumes: `state.monsterEffects`, `m.lungeX`, `m.lungeY`, `m.atkScaleX`, `m.atkScaleY`, `m.atkRot`, `m.hitTilt`, `m.recoilHop`, `m.slowTimer`, `m.atkState`, `m.atkMode`.
- Produces: Storybook-outlined canvas rendering of all 20 comic VFX kinds + `'clash_parry'` cross-spark burst + grounded rings/pills + lunge-transformed monster sprites.

- [ ] **Step 1: Add `state.monsterEffects` renderer in `drawCombatVfx` (`js/entitiesCombat.js`)**
  - Render each active `state.monsterEffects` entry using crisp `#4c2b1a` ink outlines and `source-over` blending only (zero `'lighter'`):
    - Arc/swipe/slash kinds (`bonk_arc`, `icicle_swipe`, `claw_dash`, `sonic_arc`, `iron_scratch`, `starfire_slash`)
    - Ring/stomp/slam/shockwave kinds (`vine_stomp`, `horn_ram`, `paw_slam`, `belly_ring`, `spore_ring`, `cap_slam`, `amethyst_crack`, `shield_bash`, `warhammer_wave`)
    - Puff/spark/flame kinds (`snowball_puff`, `lantern_zap`, `flame_puff`)
    - Dramatic `'clash_parry'` 8-point golden-white cross-star + shock ring with `#4c2b1a` ink rim.

- [ ] **Step 2: Upgrade monster rendering & grounded overlays in `drawAll` (`js/entities.js`)**
  - Compute grounded `basePos = World.worldToScreen(m.x, m.y)`.
  - Draw grounded rings at `basePos`: Golden Wanted aura, Charged ring, new pale frost ring (`#8ef4ff` with `#4c2b1a` outer contrast) when `m.slowTimer > 0`, and pulsing amber-gold Clash ring (`#ffb300` / `#fff3a6`) when `m.atkState === 'windup' && m.atkMode === 'clash'`.
  - Compute `drawXPos = m.x + (m.lungeX || 0)`, `drawYPos = m.y + (m.lungeY || 0)`, `drawZ = (m.zHeight || 0) + (m.recoilHop || 0)`.
  - Multiply `sx *= (m.atkScaleX || 1)`, `sy *= (m.atkScaleY || 1)`, add `rot += (m.atkRot || 0) + (m.hitTilt || 0)`, add subtle chill shiver when `m.slowTimer > 0`, and subtle cheeky ready-wiggle when `m.charged && m.atkState === 'idle'`.
  - Pass `drawXPos, drawYPos, drawZ` into `drawAnimatedSprite(...)`. Keep floating status pills (`WANTED`, `Seals`, `Hit X of Y`, `Meet to Battle! / Tap FIGHT!`, boss `taunt`) horizontally anchored to `basePos.x` so pills stay rock-steady during lunges, while `m.emote` tracks `info.pos`.

- [ ] **Step 3: Syntax & unit check**
  Run: `node --check js/entitiesCombat.js js/entities.js; node tests/verify_v2_logic.js`
  Expected: `0` syntax errors, all logic tests PASS.

- [ ] **Step 4: Commit Task 4**
  ```bash
  git add js/entitiesCombat.js js/entities.js
  git commit -m "feat: render 20 storybook monster comic VFX, Clash burst, frost ring and grounded overlays (v40)"
  ```

---

### Task 5: PWA Cache Bump (`v40`), Full 3-Tier Verification & `HANDOFF.md` Update

**Files:**
- Modify: [sw.js](file:///h:/My%20Drive/ragnamath/sw.js#L8)
- Modify: [HANDOFF.md](file:///h:/My%20Drive/ragnamath/HANDOFF.md)

- [ ] **Step 1: Bump `CACHE_NAME` in `sw.js`**
  ```diff
  -const CACHE_NAME = 'starlight-meadows-v39';
  +const CACHE_NAME = 'starlight-meadows-v40';
  ```
  Keep `CORE_PRECACHE` untouched (`43` files, `< 3 MB`).

- [ ] **Step 2: Run Tier 1 & Tier 2 automated checks**
  Run:
  ```powershell
  node --check js/entitiesData.js js/entitiesCombat.js js/entitiesBoss.js js/entities.js js/coop.js js/main.js sw.js
  node tests/verify_v2_logic.js
  node tests/visual_smoke.js
  ```
  Expected: `0` syntax errors, all logic tests PASS, `visual_smoke.js` reports `0 issue(s)` across `1280×720`, `844×390`, and `390×844`.

- [ ] **Step 3: Run Tier 3 interactive browser E2E walkthrough (`1280×720` & `844×390`)**
  - Start local static server + run headless Playwright/Chrome interactive check (or `browser` subagent) verifying:
    1. Start game → charge a Medium (`turnip`) or Heavy (`tortoise`) monster → land Hit 1 → verify close-up flinch (monster stays nearby), wait `~0.55s` for `!` Clash wind-up ring + emote → capture mid-action screenshot and inspect it!
    2. Tap `HIT!` during Clash wind-up → verify `⚔️ CLASH!` spark burst + `+2🪙` + hit advances cleanly → finish combo with `0` console errors and `0` page exceptions.
    3. Trigger Boss `_atk` early pose + `startBossCounterTurn` clean transition at both `1280×720` and `844×390`.

- [ ] **Step 4: Update `HANDOFF.md` (< 200 lines) and commit**
  Update top summary header (`feat/monster-hit-actions-v40`, `starlight-meadows-v40`, `43 files, < 3 MB`, exact logic test pass count, `visual_smoke.js` count, live walkthrough results) and concise changelog bullets + next optional step (Phase 2: hand-painted Map 1 `monster_*_atk.webp` sprites).
  ```bash
  git add sw.js HANDOFF.md
  git commit -m "chore: bump PWA cache to v40 and update HANDOFF.md after full verification"
  ```
