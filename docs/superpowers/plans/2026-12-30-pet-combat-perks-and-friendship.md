# Pet Combat Perks, Custom Visuals & Friendship Power-Ups Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give all 8 companion pets hand-painted lazy-loaded `_atk` action poses, distinct storybook combat animations, unique battle perks, and 3-tier Friendship Power-Ups (`0–2`, `3–4 Golden Buddy`, `5/5 Crowned Bestie`).

**Architecture:** Pet perk tables and friendship-tier resolution live in `js/shop.js` (`getPetCombatPerk`) and surface on Coin Shop pet cards in `js/uiShop.js`. Combat assist triggers once per round on opening regular strikes plus skill strikes, finishers, and Co-op hits inside `js/entitiesCombat.js`, applying per-round deduplicated perks (cooldown trims, Block bar slow/wide buffs, Rexy Golden Block bonus coins, Kitsune field coins, Stardust heals, and Ember Guard damage reduction in `js/entities.js`). All 8 new `assets/pet_*_atk.webp` sprites are strictly lazy-loaded via `js/assets.js` `EXTRA_MANIFEST` and paired with 8 custom storybook canvas VFX in `js/entitiesCombat.js` and `js/entities.js`.

**Architecture Diagram:**

```mermaid
graph TD
    subgraph "Shop & Data (js/shop.js, js/uiShop.js)"
        A[8 Pet Definitions + Perk Tiers] --> B[getPetCombatPerk]
        B --> C[Coin Shop Pet Cards & Live Treat Upgrade]
    end
    subgraph "Assets (js/assets.js)"
        D[EXTRA_MANIFEST: 8 pet_*_atk.webp] --> E[Lazy Preload on Equip / World Draw]
    end
    subgraph "Combat & Visuals (js/entitiesCombat.js, js/entities.js, js/entitiesCosmetics.js)"
        B --> F[triggerPetBattleAssist]
        F --> G[Per-Round Perk Application + Floating Callout]
        G --> H[Cooldowns / Block Bar / Heal / Coins / Ember Guard]
        F --> I[Custom Storybook VFX + Crowned Bestie Trail]
        E --> J[Pet World Draw: _atk Pose Swap]
    end
```

**Tech Stack:** Vanilla HTML, CSS, JavaScript (`window.Starlight*` modules), HTML5 Canvas 2D, Node.js test harness (`tests/verify_v2_logic.js`, `tests/visual_smoke.js`), WebP (`512×512`, `< 80 KB`).

**Spec:** [2026-12-30-pet-combat-perks-and-friendship-design.md](file:///h:/My%20Drive/ragnamath/docs/superpowers/specs/2026-12-30-pet-combat-perks-and-friendship-design.md)

## Global Constraints

- Vanilla stack only (`window.Starlight*`), zero build step, `CORE_PRECACHE` `< 3 MB`.
- All 8 new `assets/pet_*_atk.webp` sprites must be compressed transparent `512×512` WebP (`< 80 KB` each), visually QA'd side-by-side against their idle sprite, strictly lazy-loaded in `EXTRA_MANIFEST` (never in `sw.js` `CORE_PRECACHE`), with clean fallback to the idle sprite when unloaded.
- Image generation workflow: use built-in `image-generator` subagent quota first; only if quota runs out or fails, pause and ask the user whether to use Gemini web chat (`.png` refs in `assets/ref_png/`) or `GEMINI_API_KEY`. Clean up any temporary source files before commit.
- Math-first, zero math skipping: pets never skip math/spelling questions or skip-count taps.
- Storybook visual clarity: crisp `#4c2b1a` outlines, zero `'lighter'` additive blending, nothing obstructing hero face or pet body.
- No save schema migration (`petFriendship` already persists `0..5` treats per pet).

## Review Focus

1. **Multi-hit / Strike-then-Finisher double-triggering:** A pet assisting on an opening strike and then on the same round's finisher must NOT double-heal, double-trim cooldowns, or double-drop Kitsune coins; visual attack + cheer still play on finisher.
2. **Ember Guard + Catch Your Breath / Zero-damage edge:** Ember Guard must clamp damage to `>= 1` on normal hits, consume its single charge cleanly when triggered, never activate during GO-shield/invincible frames, and clear on fight reset.
3. **Rexy Golden Block bonus expiration & stacking:** Rexy's bonus Golden Block coin charge must apply on the next `'nice'` counter block (stacking cleanly with `dizzyBonus` and base `+2` coins), and clear cleanly after resolution or on miss/new monster.
4. **Unloaded `_atk` pet sprite fallback:** If a player switches pets and immediately strikes before `pet_*_atk.webp` finishes lazy-loading, the pet must render its idle sprite cleanly without flicker or broken images.
5. **Shop Preview & Treat Feed live update:** Feeding a Starlight Treat in the Coin Shop that crosses `3/5` or `5/5` must immediately refresh the displayed perk tier on the Pets tab without reopening the modal.

---

### Task 1: Generate & QA 8 Pet Attack Poses (`assets/pet_*_atk.webp`) & Register Lazy-Loading

**Files:**
- Create: `assets/pet_dragon_atk.webp`, `assets/pet_slime_pup_atk.webp`, `assets/pet_owl_chick_atk.webp`, `assets/pet_dino_atk.webp`, `assets/pet_kitsune_atk.webp`, `assets/pet_unicorn_atk.webp`, `assets/pet_phoenix_atk.webp`, `assets/pet_solar_dragon_atk.webp`
- Modify: [js/assets.js](file:///h:/My%20Drive/ragnamath/js/assets.js#L64-L101), [js/shop.js](file:///h:/My%20Drive/ragnamath/js/shop.js#L840-L855)

**Interfaces:**
- Produces: 8 lazy-loaded asset keys (`pet_dragon_atk`, `pet_slime_pup_atk`, `pet_owl_chick_atk`, `pet_dino_atk`, `pet_kitsune_atk`, `pet_unicorn_atk`, `pet_phoenix_atk`, `pet_solar_dragon_atk`) in `StarlightAssets.EXTRA_MANIFEST`, automatically preloaded by `StarlightShop.preloadPetAsset(itemId)`.

- [ ] **Step 1: Generate the 8 pet attack-pose sprites using built-in `image-generator` quota first**
  - Match each pet's exact storybook hand-painted art style, colors, proportions, and facing direction against its existing idle `assets/pet_*.webp` sprite on a pure solid chroma/white background for clean alpha removal.
  - Poses:
    - `pet_dragon_atk`: Sparky rearing up with open mouth breathing crackling blue-gold starfire sparks
    - `pet_slime_pup_atk`: Bloop puffed up bouncing forward launching a shiny aqua bubble
    - `pet_owl_chick_atk`: Mocha spreading wings wide with glowing golden eyes casting golden stars
    - `pet_dino_atk`: Rexy leaping mid-air with raised clawed feet ready for a playful dino stomp roar
    - `pet_kitsune_atk`: Kitsune fanning its fluffy tails forward summoning swirling lavender fox-fire wisps
    - `pet_unicorn_atk`: Stardust rearing forward with its horn glowing brightly in pastel rainbow magic
    - `pet_phoenix_atk`: Ember swooping forward with blazing outstretched fiery wings
    - `pet_solar_dragon_atk`: Ignis spreading royal crimson wings roaring with a glowing solar flame
  - If built-in quota runs out mid-batch, pause and ask the user whether to finish via Gemini web chat (`assets/ref_png/` + prompts) or `GEMINI_API_KEY`.

- [ ] **Step 2: Post-process to transparent `512×512` WebP (`< 80 KB`) & side-by-side visual QA**
  - Strip background cleanly with flood-fill alpha + soft edge feathering, resize/center to `512×512` matching idle anchor (`cx: 0.5, footY: 0.898`), save as compressed `.webp` (`< 80 KB`), inspect side-by-side comparison against each idle sprite, and delete temporary raw files.

- [ ] **Step 3: Register all 8 `pet_*_atk` keys in `js/assets.js` `EXTRA_MANIFEST` and preload in `js/shop.js`**
  - Add all 8 `pet_*_atk` entries to `EXTRA_MANIFEST` in [js/assets.js](file:///h:/My%20Drive/ragnamath/js/assets.js#L64-L101) (never in `CORE_PRECACHE`).
  - Update `preloadPetAsset(itemId)` in [js/shop.js](file:///h:/My%20Drive/ragnamath/js/shop.js#L840-L855) to load `[petItem.sprite, `${petItem.sprite}_atk`]`.

- [ ] **Step 4: Verify syntax and asset budgets**
  - Run: `node --check js/assets.js; node --check js/shop.js` and verify all 8 `assets/pet_*_atk.webp` files exist and are `< 80 KB`.

---

### Task 2: Pet Combat Perk & Friendship Scaling Catalog (`js/shop.js`) + Coin Shop Display (`js/uiShop.js`, `css/style.css`)

**Files:**
- Modify: [js/shop.js](file:///h:/My%20Drive/ragnamath/js/shop.js#L338-L510), [js/shop.js](file:///h:/My%20Drive/ragnamath/js/shop.js#L1215-L1248), [js/uiShop.js](file:///h:/My%20Drive/ragnamath/js/uiShop.js#L735-L785), [css/style.css](file:///h:/My%20Drive/ragnamath/css/style.css)
- Test: [tests/verify_v2_logic.js](file:///h:/My%20Drive/ragnamath/tests/verify_v2_logic.js)

**Interfaces:**
- Produces: `StarlightShop.getPetCombatPerk(petId, friendshipOverride)` returning `{ petId, moveName, kind, color, tier, isGolden, isCrowned, summary, nextUpgradeText, cooldownTrimSec, slowSec, wideSec, goldenBlockBonusCoins, bonusCoins, healHp, emberGuardPct }`.

- [ ] **Step 1: Write failing unit tests in `tests/verify_v2_logic.js` for `getPetCombatPerk`**
  - Assert exact perk values for all 8 pets at `treats = 0` (Base), `treats = 3` (Golden Buddy), and `treats = 5` (Crowned Bestie), matching the spec table verbatim (Sparky `-1.5/-2.5/-3.5s`, Bloop `4.5/6.0/7.5s` slow, Mocha `4.5/6.0/7.5s` wide, Rexy `4.0/5.5/7.0s` wide + `1/2/3` Golden Block coins, Kitsune `1/2/3` coins + `-1.0/-1.5/-2.0s` CD, Stardust `5/8/12` HP, Ember `50/60/70%` Ember Guard + `0/0/-1.5s` CD, Ignis `4.5/6.0/7.5s` wide + `-2.0/-3.0/-4.0s` CD + `0/0/50%` Ember Guard).

- [ ] **Step 2: Run `node tests/verify_v2_logic.js` to confirm failure**
  - Expected: FAIL (`getPetCombatPerk is not a function`).

- [ ] **Step 3: Implement `getPetCombatPerk` and update 8 pet entries in `js/shop.js`**
  - Update each pet's `attackKind` (`bolt`, `bubble`, `star`, `stomp`, `foxfire`, `heal`, `fire_dive`, `solar_fireball`) and concise kid-friendly `desc`.
  - Implement and export `getPetCombatPerk(petId, friendshipOverride)` using `getPetFriendship(petId)` when `friendshipOverride` is omitted.

- [ ] **Step 4: Render live pet battle perk & next Friendship Power-Up badge in `js/uiShop.js` + `css/style.css`**
  - On `it.category === 'pet'` cards in `js/uiShop.js`, show a compact `.shop-pet-perk-pill` with the active perk summary and next upgrade hint (`✨ 3/5:` or `👑 5/5:` or `👑 MAX BESTIE POWER!`).
  - Ensure feeding a treat refreshes the shop cards immediately so upgraded tiers appear live.

- [ ] **Step 5: Run `node --check js/shop.js; node --check js/uiShop.js; node tests/verify_v2_logic.js`**
  - Expected: PASS.

---

### Task 3: Combat Pet Assist Perks, Per-Round Cadence, Ember Guard & Rexy Golden Block Bonus

**Files:**
- Modify: [js/entitiesCombat.js](file:///h:/My%20Drive/ragnamath/js/entitiesCombat.js#L668-L765), [js/entitiesCombat.js](file:///h:/My%20Drive/ragnamath/js/entitiesCombat.js#L1070-L1150), [js/entitiesCombat.js](file:///h:/My%20Drive/ragnamath/js/entitiesCombat.js#L1420-L1545), [js/entities.js](file:///h:/My%20Drive/ragnamath/js/entities.js#L2175-L2245), [js/entitiesCosmetics.js](file:///h:/My%20Drive/ragnamath/js/entitiesCosmetics.js)
- Test: [tests/verify_v2_logic.js](file:///h:/My%20Drive/ragnamath/tests/verify_v2_logic.js)

**Interfaces:**
- Consumes: `StarlightShop.getPetCombatPerk(petId, friendship)`.
- Produces: Hero combat buff fields `h.emberGuardPct` (0..0.7), `h.petBlockCoinBonus` (0..3), and per-round monster dedup tag `m._petPerkRoundKey`.

- [ ] **Step 1: Write failing unit tests in `tests/verify_v2_logic.js` for combat perks & Review Focus edge cases**
  - Test Sparky cooldown trim on strike + dedup so finisher in the same round does not double-trim.
  - Test Bloop slow bar (`timingSlowTimer`), Mocha wide gold (`timingWideTimer`), Rexy wide gold + Golden Block bonus coin (`resolveCounterTiming('nice')` adds `+1/+2/+3` coins and clears `petBlockCoinBonus`).
  - Test Kitsune instant bonus coin + cooldown trim, Stardust scaled heal (`5/8/12` HP), Ember Phoenix `emberGuardPct` halving/softening `hitHero` damage (clamped `>= 1`, single-use, ignored during GO shield), and Ignis dual wide + cooldown (+ Crowned Ember Guard at 5/5).

- [ ] **Step 2: Run `node tests/verify_v2_logic.js` to confirm failure**
  - Expected: FAIL on new pet combat perk assertions.

- [ ] **Step 3: Implement pet combat perks and per-round cadence in `js/entitiesCombat.js` and `js/entities.js`**
  - In `applyChargedHit`: trigger `triggerPetBattleAssist(state, m, false)` on the first regular charged strike of each combat round (in addition to `isSkillStrike`, finishers, and Co-op hits).
  - In `triggerPetBattleAssist(state, monster, isFinisher)`: compute `roundKey = `${monster.id}:${monster.isBoss ? (monster.bossPhase || 1) : (monster.monsterRound || 1)}``; only apply gameplay perks when `monster._petPerkRoundKey !== roundKey` (setting `monster._petPerkRoundKey = roundKey`), while always playing visual attack + sound + finisher cheer.
  - Apply each perk from `StarlightShop.getPetCombatPerk` with crisp floating callouts (`⚡ -2.5s Skills!`, `🫧 Slow Bar!`, `⭐ Wide Gold!`, `🦖 +2🪙 Block!`, `🦊 +2🪙 Lucky!`, `🦄 +8 ❤️`, `🔥 Ember Guard!`, `🐲 Solar Surge!`).
  - In `resolveCounterTiming('nice')`: add `h.petBlockCoinBonus || 0` to `bonusCoins` and reset `h.petBlockCoinBonus = 0` (also clear on `'miss'`).
  - In `hitHero` (`js/entities.js`): if `h.emberGuardPct > 0`, reduce `finalDmg = Math.max(1, Math.round(finalDmg * (1 - h.emberGuardPct)))`, consume `h.emberGuardPct = 0`, spawn warm amber sparkles, and pop `🔥 EMBER GUARD!`.
  - In `drawHeroWorld` (`js/entitiesCosmetics.js`): draw a subtle orbiting warm amber spark ring around the hero's waist when `h.emberGuardPct > 0` (zero `'lighter'` blending, unobstructed face).

- [ ] **Step 4: Run `node --check js/entitiesCombat.js; node --check js/entities.js; node --check js/entitiesCosmetics.js; node tests/verify_v2_logic.js`**
  - Expected: PASS.

---

### Task 4: Pet `_atk` Pose Swap & 8 Custom Storybook Attack Animations

**Files:**
- Modify: [js/entities.js](file:///h:/My%20Drive/ragnamath/js/entities.js#L3400-L3450), [js/entitiesCombat.js](file:///h:/My%20Drive/ragnamath/js/entitiesCombat.js#L685-L745), [js/entitiesCombat.js](file:///h:/My%20Drive/ragnamath/js/entitiesCombat.js#L3105-L3160), [js/entitiesCosmetics.js](file:///h:/My%20Drive/ragnamath/js/entitiesCosmetics.js#L1715-L1755)
- Test: [tests/verify_v2_logic.js](file:///h:/My%20Drive/ragnamath/tests/verify_v2_logic.js)

**Interfaces:**
- Consumes: `EXTRA_MANIFEST` `pet_*_atk` keys from Task 1, `attackKind` from Task 2, `p.attackTimer` from Task 3.

- [ ] **Step 1: Wire pet `_atk` pose swap with graceful fallback in `js/entities.js` & `js/entitiesCosmetics.js`**
  - Extend `p.attackTimer` to `0.62s` on assist with a small lively forward lunge/hop toward the monster.
  - In `js/entities.js` pet world draw (and `js/entitiesCosmetics.js` Shop Preview during `Test Swing!`): lazy-request `${petSpriteKey}_atk` when equipped, and draw `${petSpriteKey}_atk` while `p.attackTimer > 0` if loaded, cleanly falling back to `petSpriteKey` if still loading.

- [ ] **Step 2: Render 8 distinct storybook attack animations + 5/5 Crowned Bestie golden star-trail in `js/entitiesCombat.js`**
  - `bolt` (Sparky): jagged cyan-and-gold zig-zag lightning bolt with `#4c2b1a` storybook outline + electric impact sparks.
  - `bubble` (Bloop): wobbling translucent aqua bubble with white crescent shine that bursts into droplets on impact.
  - `star` (Mocha): 3 spinning 5-point golden stars (`#ffe070` fill, `#4c2b1a` outline) arcing with stardust trail.
  - `stomp` (Rexy): dino hop + multi-ring green ground shockwave (`#7cf272`) + flying pebble sparks + dizzy stars on monster.
  - `foxfire` (Kitsune): 3 swirling lavender-pink teardrop fox-fire flames orbiting in a spiral path.
  - `heal` (Stardust): vibrant 3-band pastel rainbow beam (pink, gold, aqua) + rising heart particles on the hero.
  - `fire_dive` (Ember): blazing orange-gold teardrop flame comet arcing onto the monster with trailing ember sparks.
  - `solar_fireball` (Ignis): large crimson-gold solar sphere with rotating flame corona and golden starburst impact.
  - When `friendship.hasCrown` (5/5 Crowned Bestie), add a crisp golden 4-point star-trail flourish along the attack!

- [ ] **Step 3: Verify unloaded `_atk` sprite fallback in `tests/verify_v2_logic.js` & syntax checks**
  - Run: `node --check js/entities.js; node --check js/entitiesCombat.js; node --check js/entitiesCosmetics.js; node tests/verify_v2_logic.js`
  - Expected: PASS.

---

### Task 5: Full Verification, `sw.js` Cache Bump & `HANDOFF.md` Update

**Files:**
- Modify: [sw.js](file:///h:/My%20Drive/ragnamath/sw.js), [HANDOFF.md](file:///h:/My%20Drive/ragnamath/HANDOFF.md)

- [ ] **Step 1: Bump `CACHE_NAME` in `sw.js` (keeping all `pet_*_atk.webp` out of `CORE_PRECACHE`)**
- [ ] **Step 2: Run full test suite**
  - Run: `node --check sw.js; node tests/verify_v2_logic.js; node tests/visual_smoke.js`
  - Expected: all logic tests pass + `0 issue(s)` across `1280×720`, `844×390`, and `390×844`.
- [ ] **Step 3: Run live headless browser E2E walkthrough (`1280×720` and `844×390`)**
  - Verify Coin Shop Pets tab displays live perks + updates immediately on feeding treats (`3/5` and `5/5`), Shop `Test Swing!` shows pet `_atk` pose, and live combat triggers pet assist perk + custom VFX + `0` console errors.
- [ ] **Step 4: Update `HANDOFF.md` with summary, test counts, and commit**
