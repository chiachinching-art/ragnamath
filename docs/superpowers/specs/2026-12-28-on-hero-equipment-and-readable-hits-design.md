# Persistent On-Hero Equipment & Kid-Readable Hit Animations — Design

**Date:** 2026-12-28
**Size:** Small change
**Branch target:** Feature branch off `main` (e.g. `feat/on-hero-equipment-and-readable-hits`)

## 1. Intent & Why
Children playing **Starlight Meadows** should immediately see every piece of gear they earn and equip right on their hero — not just in a brief combat flash. Today, non-Knight weapons (Silk Ranger ribbons, Astral Mystic rings, Sunstone Artificer gauntlets, Jade Brawler fists) draw nothing on the hero's body and only tint a `0.28s` hit effect, while equipped boots disappear whenever the hero walks. At the same time, current hitting animations (`0.28s–0.35s`) flash by too quickly for young children to clearly visualize the hero's attack movement.

## 2. Goals, Non-Goals & Anti-Goals
- **Goals:**
  - Codify in `AGENTS.md` that **all hero equipment must have a persistent, unmistakable visual on the hero** (never relying solely on temporary combat/movement animations) across all 5 hero classes in live world, Shop Preview, and Co-op.
  - Render persistent, class-matched Tier 1–5 weapon visuals directly on all 5 heroes (`knight`, `silk_ranger`, `astral_mystic`, `sunstone_artificer`, `jade_brawler`).
  - Keep equipped boots visibly locked to both striding feet during articulated walking (all 5 heroes + remote Co-op players).
  - Slow down hero hitting animations (wind-up, `_atk.webp` pose/lunge, hit VFX, and Shop `Test Swing`) so children can clearly follow every attack movement.
- **Non-Goals:**
  - Creating new `.webp` sprite sheets or changing save schema (`schemaVersion: 7` stays unchanged).
  - Changing skip-count math rules, gear stat balance, or Boss round mechanics.
- **Anti-Goals:**
  - Sluggish or unresponsive 3-tap skip-count combat (must stay bouncy and fun).
  - Cluttered full-body glow auras or additive `'lighter'` blending that obscure faces, capes, wings, or pet bodies.
  - Double-stacking idle weapon/shield overlays on top of `_atk.webp` frames.

## 3. Constraints
- Pure vanilla HTML/CSS/JS, zero build step, `CORE_PRECACHE < 3 MB` (`sw.js` cache bump required).
- Crisp `#4c2b1a` storybook ink outlines and clean Z-order per `AGENTS.md`.
- Must pass `node --check`, `node tests/verify_v2_logic.js`, `node tests/visual_smoke.js` (`0 issue(s)`), and live browser verification at `1280×720` and `844×390`.

## 4. Approaches Considered
- **Approach A (Selected — Recommended):** Class-matched persistent canvas weapon overlays for all 5 heroes + boots rendered inside each striding leg transform + balanced `~0.60s` 3-beat hit animations (`0.62s` `_atk` pose, `0.56–0.60s` hit VFX, `0.38s` hit cooldown).
  - *Why chosen:* Zero extra asset weight, handcrafted look matched to each class's real art, boots move 1-to-1 with feet, and `~0.60s` strikes the sweet spot between kid-readable motion and lively skip-count combos.
- **Approach B (Rejected):** Extra-slow `~0.85s` cinematic hits + full-body elemental aura.
  - *Why not:* Makes rhythmic 3-tap battles feel sluggish and full-body auras crowd capes/wings/armour.
- **Approach C (Rejected):** Single generic floating hand emblem + modest `0.50s` timing bump.
  - *Why not:* Doesn't visibly upgrade each hero's signature weapon silhouette (ribbons, dual rings, gauntlets, crystal fists).

## 5. Design (Approach A)

### 5.1 Rules Update (`AGENTS.md`)
- **Section 3 (Equipment & shop delight):** Add explicit rule: *All hero equipment (weapons, shields, armour, boots, hats, capes, wings) must have a persistent, unmistakable visual effect directly on the hero — never relying solely on temporary combat or movement animations — across all 5 hero classes in both live world and Shop Preview.*
- **Section 5.2 (Hero attack-pose swap):** Update locked attack timing from `0.35s` to kid-readable `~0.62s` (`0.10s` anticipation wind-up + smooth lunge & hold) with `0.56–0.60s` regular hit VFX so children can clearly visualize the strike.

### 5.2 Persistent On-Hero Weapons for All 5 Classes (`js/entitiesCosmetics.js`)
Replace the Knight-only `drawSwordOverlay` call with a unified `drawHeroWeaponOverlay(ctx, x, y, size, scale, facing, rot, time, swordVis, classId)` used in `drawHeroWorld`, `drawRemotePlayerWorld`, and `drawShopPreview` (hidden during `_atk` frames so nothing double-stacks, while `_atk` frames show the clearly timed elemental strike VFX):
- **Star Knight (`knight`):** Existing custom elemental broadblade / flame-wave / crystal-shard sword (`drawSwordOverlay`).
- **Silk Ranger (`silk_ranger`):** Flowing elemental Star-Silk Ribbon streamer with `#4c2b1a` outline, bright inner silk core, and glowing star-gem clasp looping cleanly across both wrists/hands.
- **Astral Mystic (`astral_mystic`):** Dual crisp elemental Astral Rune Rings (outer inscribed ring + rotating 6-point star glyph + core orb) floating right over both open palms, distinct per tier (meadow gold, frost cyan, fire ember, amethyst violet, prismatic rainbow).
- **Sunstone Artificer (`sunstone_artificer`):** Faceted elemental crystal plates + glowing center power cores anchored over both Solar Gauntlets (left & right forearm).
- **Jade Brawler (`jade_brawler`):** Chunky faceted elemental crystal knuckles & forearm ridge spikes anchored over both Crystal Fists (left & right hand).

### 5.3 Leg-Locked Persistent Walking Boots (`js/entitiesCosmetics.js`)
- Extend `HERO_WALK_RIGS` with normalized ankle coordinates (`ankleL`, `ankleR`) matched to each of the 5 hero sprites.
- Add a shared boot-cuff + heel-winglet helper called both by `drawHeroBootsOverlay` (idle / Shop Preview) and inside `drawWalkingHeroSprite`'s `drawLeg` transform (local hero + remote Co-op heroes), so boots stay visibly attached to both feet while walking and stride smoothly with each step.

### 5.4 Kid-Readable 3-Beat Hit Animations (`js/entitiesCombat.js`, `js/entitiesCosmetics.js`, `js/entities.js`, `js/uiShop.js`)
- **Attack pose & lunge duration:** `HERO_ATTACK_POSE_DURATION = 0.62` (up from `0.35s`) in `triggerHeroAttackPose`, `drawHeroWorld`, `drawRemotePlayerWorld`, and Co-op sync.
- **3-beat readable motion curve** (replacing instant linear lunge):
  1. **Anticipation wind-up (first ~16% / `0.10s`):** Brief lean back (`-0.14 rad`) and slight back-shift (`-3px`) so children notice the hero preparing to strike.
  2. **Forward strike lunge (~16%–58%):** Smooth ease-out lunge forward (`~9px`) + forward lean (`+0.12 rad`) into the `_atk.webp` strike pose.
  3. **Clear follow-through hold & return (~58%–100%):** Hold the pose visibly before easing cleanly back to idle.
- **Hit VFX durations:**
  - Non-Knight regular `classEffects`: `0.28s` → **`0.56s`** (finisher `0.42s` → **`0.74s`**).
  - Knight regular `slashes`: `0.32s` → **`0.58s`** (finisher `0.44s` → **`0.75s`**).
  - Class Skill (`Q`) & Biome Skill (`FROST`/`BEAM`/`METEOR`) VFX: nudge brief `0.44–0.56s` effects to `0.62–0.76s` where needed so the strike arc is easy to follow.
  - Shop `Test Swing`: `shopTestSwingTimer` from `0.48s` → **`0.78s`** (`_atk` pose active for `0.62s` with matching 3-beat lunge and full VFX visibility).
- **Tap rhythm (`hitCooldown`):** `0.22s` → **`0.38s`** on charged monster hits (`0.28–0.30s` → **`0.42s`** on crates/dry swings) so rapid taps don't cut off the strike before kids see it, while 3-tap skip-count combos remain energetic.

## 6. Left to the Builder
- Fine-tune exact normalized hand/gauntlet/fist/ankle coordinates per hero class during live browser verification (`1280×720` and `844×390`) across idle, walking, attacking, and Shop Preview (`Test Swing`).
- Add regression assertions in `tests/verify_v2_logic.js` covering all 5 classes' on-hero weapon rendering, walking-boot persistence, and updated attack-pose/VFX timing constants.
- Bump `sw.js` `CACHE_NAME` to `starlight-meadows-v33` and update `HANDOFF.md` on the feature branch.
