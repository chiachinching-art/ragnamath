# Close-Up Action Combat, Timed Counter & Boss Fight-Back (Phase 1) — Design Document

**Date:** 2026-12-29
**Status:** Approved (2026-12-29)
**Scope:** Phase 1 of a 2-phase combat & campaign upgrade (Phase 2 — 10 Missions per Map + 5 New Monsters — is planned for a separate follow-up session and summarized in the Roadmap section below).

---

## 1. Intent & Why

Currently in Starlight Meadows, regular monster fights happen at normal exploration zoom, kids tap `HIT!` 2–4 times in a row after answering a question, and the monster's Back-and-Forth Clash is a brief `⚔️!` flash. In addition, the hero's HP bar silently auto-heals at 18% HP, so kids never feel real excitement from blocking or dodging.

The goal of Phase 1 is to make every single battle feel like a **lively, easy-to-read storybook duel**:
- Zooming in close on the hero and monster so kids can clearly see every expression, attack, and block.
- Replacing rapid multi-taps with a clear **Answer → 1 Big Hero Hit → Monster Fights Back → Timed Counter** rhythm.
- Making **Boss fights** constantly interactive by having the Boss fight back after *every* hit (mixing counterable close-up strikes with dodgeable Boss skills).
- Making the **Health Bar** genuinely exciting (visible HP drops on missed blocks/dodges, with a gentle, zero-punishment **"Catch Your Breath!"** retry of only the current fight at 0 HP).

---

## 2. Goals, Non-Goals & Anti-Goals

### Goals
- **Close-up combat framing** on both desktop (`1280×720`) and mobile landscape (`844×390`) that keeps hero, monster, timing bar, and touch buttons completely unobstructed.
- **Readable visual timing bar** for countering monster and boss strikes, using the existing `HIT!` button / `Space` / `Enter` (no new controls to learn).
- **Clear hero block & monster tumble-back** payoff when the kid hits the nice timing window (using 5 new lazy-loaded Hero Block poses + animated monster knockback with dizzy stars).
- **Tier-based snappy pacing:** Small/light monsters take 1 round; heavy/bigger monsters take 2 rounds; Bosses keep map-scaled 3/3/4/4/5 rounds.
- **Active Boss fight-back after every hit:** Bosses alternate/mix between counterable close-up strikes and dodgeable signature Boss skills (with the camera easing back slightly during skill dodges so kids have room to run).
- **Exciting, zero-punishment Health Bar:** Missed counters and missed skill dodges visibly reduce hero HP; reaching 0 HP triggers a cheerful **"Catch Your Breath!"** refill that resets *only* the current monster/boss combat while preserving all coins, cards, XP, and mission progress.

### Non-Goals (Deferred to Phase 2 — Separate Session)
- Expanding maps from 5 stages to 10 missions per map.
- Adding the 5 new biome monsters (Bramble Boar, Yeti Cub, Moss Beetle, Quartz Crab, Ember Hound).
- Redrawing or enlarging the 5 biome map backgrounds.

### Anti-Goals (Must Never Happen)
- **No punishment or progress loss:** Never reset the map stage, deduct coins, lock progress, or show a scary "Game Over / Dead" screen.
- **No stressful timers on math/spelling questions:** The timing bar applies *only* to the fun physical counter-block action after the math/spelling question is already solved.
- **No obstructed controls or clipped sprites** on `844×390` mobile landscape.
- **No core precache bloat:** All 5 new Hero Block sprites must be lazy-loaded via `StarlightAssets.EXTRA_MANIFEST`, keeping `sw.js` `CORE_PRECACHE` strictly `< 3 MB`.

---

## 3. Constraints

- **Stack:** Vanilla HTML, CSS, and JS (`window.Starlight*` modules), zero build step.
- **Existing Locked UX & Modes:**
  - Must work cleanly with **Mix Mode** (Math + British English Spelling) — single big Hero Strike displays the solved answer or completed spelling word cleanly on impact (`12! 💥` or `CAT! ✨`).
  - Must preserve **all 5 hero classes**, equipped gear visibility (weapons, shields, hats, capes, wings, Lucky Charm medallion), Class Skill (`Q`), Biome Skills (`3–6`), and `HEAL`.
  - Must preserve **Zero-Backend 4-Player Co-op** without breaking existing P2P packet formats (close-up camera and timing bar run smoothly for the local player; teammates still see attack/block sync and Team Assist).
  - Must preserve **Option B auto-battle hold** (`2.0s` or step away) and **Maps 3–5 Boss Round 2 minion summons** & **Round 2 heal apple**.
  - Must pass `node --check`, `node tests/verify_v2_logic.js`, `node tests/visual_smoke.js` (`0 issue(s)` across `1280×720`, `844×390`, `390×844`), and live interactive browser walkthrough.

---

## 4. Approaches Considered & Chosen

1. **Two-Phase Rollout Across Separate Sessions (CHOSEN):**
   - **Phase 1 (This Design):** Close-Up Action Combat, Timing Bar Counter (with 5 Hero Block poses), Tiered 1-hit/2-hit monsters, Boss Fight-Back after every hit, and Exciting Health Bar with "Catch Your Breath!" combat-only retry.
   - **Phase 2 (Next Session):** 10 Missions per Map (reusing the 6 clearings in two halves) + 5 New Monsters (1 per biome, idle + `_atk.webp`).
   - *Why chosen:* Lets us playtest and tune the new close-up combat feel immediately without waiting for all 15 art assets, while keeping each session focused and low-risk.
2. **All-in-One Big Update (Rejected):** Waiting for all 15 sprites and shipping combat + 10 missions together delays playtesting the core combat feel and mixes two large subsystems in one risky diff.
3. **Gameplay First, Art Second (Rejected):** Shipping Phase 1 without the 5 Hero Block poses weakens the signature visual moment of blocking a monster strike; 5 hero poses are small enough to generate in one Gemini batch.

---

## 5. Phase 1 Detailed Design

### 5.1 Close-Up Battle Camera
- **When it activates:** When a hero engages a monster or Boss (entering the active combat exchange after the question is answered, or during the active duel).
- **Framing:** Smoothly zooms in and centers on the midpoint between the Hero and the active Monster/Boss, clamped safely inside map bounds and framed clear of the top HUD plaque and bottom action buttons.
- **Boss Skill Dodge Ease-Out:** Whenever a Boss chooses a **Signature Skill** fight-back (ground hazards), the camera smoothly eases back out slightly so the kid can clearly see all glowing danger zones and has comfortable space to run and dodge. Once the skill finishes, combat resumes in close-up.
- **Exit:** Smoothly returns to normal exploration zoom when the monster is defeated, when the hero steps away, or when "Catch Your Breath!" resets the encounter.

### 5.2 Tiered Snappy Combat Rhythm (1-Hit vs. 2-Hit)
- **Player-Triggered Big Strike *(builder-review call)*:** Answering the math/spelling question charges the duel and zooms into close-up; the player taps **`HIT!`** (or Class Skill `Q` / Biome Skill `3–6`) **once** to unleash the big strike, which immediately triggers the monster's fight-back + Timing Bar. This preserves the tactile joy of pressing `HIT!` and keeps Class/Biome Skills fully usable.
- **Small / Light Monsters (Tier 1 & 2, e.g., Acorn Rascal, Grumpy Turnip, Waddle Penguin, Snowball Seal, Lantern Firefly, Bouncy Bog-Frog, Echo Star-Bat, Gem-Miner Mole, Sir Squishy Slime, Sparkling Baby Wyvern):**
  - **1 Round** to defeat: Answer 1 question → Tap `HIT!` for **1 big strike** (showing the solved answer/word burst) → Monster immediately **fights back** → Kid uses the **Timing Bar** to Block & Counter.
  - On **Nice Timing**: Hero blocks & counters, monster tumbles/falls back with dizzy stars (`+2` coins) and is **knocked out**!
  - On **Missed Timing**: Monster lands a hit (dropping Hero HP); monster stays at sliver HP so the hero finishes it cleanly on one quick follow-up `HIT!` tap (never forcing a whole extra question on a tiny monster).
- **Bigger / Heavy Monsters (Tier 3, e.g., Crystal Pebble-Shell, Frost Fox, Swirl-Shell Snail, Prism Golem, Castle Stone Guardian):**
  - **2 Rounds** to defeat: Round 1 (Question → 1 Big Hero Hit → Monster Fight-Back → Timing Bar Counter) leaves the monster visibly cracked/shaken at ~50% HP; Round 2 finishes it off!
  - **Round 1 → Round 2 Transition *(builder-review call)*:** After Round 1's counter resolves, the duel stays in close-up with a brief `⚔️ ROUND 2!` hold (`Tap FIGHT!` — or walk away to exit) so the player can tap `💚 HEAL` if needed before starting Question #2. If the player misses the Timing Bar on Round 2, the monster stays at sliver HP for 1 quick follow-up `HIT!` tap (never forcing a surprise 3rd question).
  - *(Note: If the player uses a high-power Biome Skill finisher like Meteor or Beam, it still lands a dramatic bonus strike without breaking the counter rhythm.)*

### 5.3 Visual Timing Bar & Counter Payoff
- **Trigger:** Immediately after the Hero's 1 big strike lands (following a brief readable beat), the monster winds up its `_atk.webp` lunge and a **Storybook Timing Bar** appears clearly above the battle pair (or anchored cleanly in the center-bottom above the `HIT!` button — builder to choose exact placement so it never overlaps the HUD or hero face on `844×390`).
- **How it works:**
  - A bright marker sweeps smoothly across the bar toward a generous, glowing green/gold **`★ BLOCK! ★`** sweet-spot zone (kid-friendly width, never frustratingly tiny).
  - The circular `HIT!` button pulses and relabels to **`🛡️ BLOCK!`** during the window; tapping `BLOCK!` (or pressing `Space`/`Enter`) locks in the timing.
  - **Nice Timing (inside the glowing zone):**
    - Brief impact freeze-frame (`hit-stop`), golden parry ring + starburst sparks.
    - Hero swaps into their **`_block.webp`** pose (with fallback to braced shield/aura pose if a sprite is still loading).
    - Monster visibly **tumbles / slides backward** with a short bounce arc and spinning dizzy stars (`🛡️ NICE COUNTER! +2🪙`).
    - Hero takes **0 damage**.
  - **Missed Timing (too early, too late, or timer expires):**
    - Monster completes its strike; Hero takes visible HP damage (see 5.5) with a playful bonk sound and a brief `"Oops! Try tapping in the gold zone!"` floating cue.

### 5.4 Boss Fight-Back After Every Hit
- Bosses keep their map-scaled round counts (**Maps 1–2: 3 rounds, Maps 3–4: 4 rounds, Map 5: 5 rounds**).
- **After every single Hero Hit** (except the final KO hit that defeats the Boss), the Boss immediately fights back with **one of two moves**:
  1. **Close-Up Boss Strike (`_atk.webp`):** Stays in close-up view and opens the **Timing Bar** so the kid can Block & Counter the Boss's strike! A Nice Counter knocks the Boss back slightly, awards bonus coins, and protects the hero's HP.
  2. **Signature Boss Skill (`_skill.webp`):** Camera gently eases back slightly so the arena is clear, glowing ground hazard zones telegraph for ~1.6s, and the kid freely runs around with Joystick/WASD to dodge (`💨 DODGED!`).
- **Variety Rule:** Bosses alternate or mix Strikes and Skills (never repeating the same move 3 times in a row) so every Boss fight blends timed blocking and active dodging.
- **Preserved Boss Features:** Maps 3–5 Round 2 minion summons (`🛡️ MINION GUARD`), Round 2 heal apple drop, and Crown-Pop KO ghosts stay intact.

### 5.5 Exciting Health Bar & "Catch Your Breath!" Retry
- **Real HP Tension:** Remove the silent automatic 18% HP rescue-heal. Missed monster counters deal noticeable HP damage (~20–25% of max HP), and missed Boss strikes/skills deal ~25–30% of max HP.
- **Visual Feedback:** Whenever HP drops, the top-left Health Bar flashes warm red, wobbles slightly, and floats a `-HP` pop. When HP falls below 40%, the **`💚 HEAL`** button gently pulses as a helpful reminder that solving a quick question heals the hero!
- **At 0 HP — "Catch Your Breath!" (Never Dead, Never Punished):**
  - Hero does a brief dizzy wobble (`💫`), Sparky swoops over with sparkles, and a cheerful banner says **"💫 Catch Your Breath! Try this fight again!"** (~1.6s).
  - Hero's HP refills to **100%**.
  - **Only the current monster or Boss resets** (restores to full HP / Boss Round 1, clears active hazards/timing bar, resets encounter hold cleanly so the kid can walk right back in or tap `FIGHT!`).
  - **100% of coins, XP, Monster Cards, cleared stages, and mission progress are kept.**
- **World Bumps & Co-op Safety *(builder-review calls)*:**
  - Wandering/uncharged monsters outside an active duel can never drop the hero below 1 HP — only missed counters or Boss skills during active combat can trigger **"Catch Your Breath!"**.
  - In **4-Player Co-op**, if one player hits 0 HP, **"Catch Your Breath!"** refills only *that* player's HP and exits their local close-up without resetting the shared Boss or monster for teammates. Co-op multi-seal heavy monsters keep their existing seal count (1 round per seal rather than doubling).

### 5.6 Meaningful Class & Biome Skills in Close-Up Combat
Every skill has a distinct tactical role tied directly to the Timing Bar, Monster Fight-Back, and Health Bar:
- **4 Biome Skills (Maps 2–5):**
  - **❄️ Frost Dash (Map 2):** Chills the monster → slows the Timing Bar marker (~0.55× speed) so blocking & countering is much easier.
  - **🌪️ Star Whirlwind (Map 3):** Spins through monster & nearby crates → pops `+3` bonus coins AND widens the glowing `★ BLOCK! ★` sweet spot (~1.4× width).
  - **💎 Prism Beam (Map 4):** Heavy laser blast → stuns the monster so it **skips its fight-back** (safe free hit when HP is low or in a tough Boss round).
  - **☄️ Dragon Meteor (Map 5):** Double-power sky finisher → **one-shots a 2-round Heavy Monster** in a single round, or blasts a Boss with extra fireworks.
- **5 Hero Class Skills (`Q`):**
  - **🛡️ Star Guard (Knight):** Golden shield that **auto-blocks & counters** the next monster/boss strike automatically.
  - **🕸️ Silk Trap (Silk Ranger):** Star-silk net that **slows the Timing Bar** and pulls nearby coins.
  - **🌀 Portal Nova (Astral Mystic):** Magic rune burst that **widens the `★ BLOCK! ★` sweet spot** and hits nearby crates/critters.
  - **🌟 Star Volley (Sunstone Artificer):** Homing star-missiles that also drop a **mini healing star (+15% HP)**.
  - **💥 Titan Smash (Jade Brawler):** Ground-pound shockwave that **dizzies the monster** (wider/easier counter + bonus coins on Nice Counter).
- **Counter-Charges-Skills Loop:** Every **Nice Counter (`🛡️`)** shaves **2.0s** off active Class/Biome Skill cooldowns with a sparkle flash on the skill buttons.

### 5.7 Phase 1 Art Assets (5 Hero Block Poses)
- **5 new lazy-loaded sprites** (`512×512`, transparent `.webp`, `< 80 KB` each, registered in `StarlightAssets.EXTRA_MANIFEST`, never in `CORE_PRECACHE`):
  1. `assets/hero_swordsman_block.webp`
  2. `assets/hero_astral_mystic_block.webp`
  3. `assets/hero_jade_brawler_block.webp`
  4. `assets/hero_silk_ranger_block.webp`
  5. `assets/hero_sunstone_artificer_block.webp`
- **Reference files** will be exported as `.png` into temporary `assets/ref_png/` for Gemini web chat, visually QA'd side-by-side, compressed to `.webp`, and `assets/ref_png/` deleted before commit.
- **Monster Fall-Back Visual:** Animated in code (backward slide + tilt + small hop + spinning stars) so all 20 existing monsters work immediately without needing 20 extra sprites.

---

## 6. Phase 2 Roadmap (Next Session — Separate Design & Build)

- **10 Missions per Map:** Expand each biome run from 5 stages to 10 missions by running the existing 6 clearings in two halves (Missions 1–5 ending with a Mid-Map Bonus/Mini-Boss clearing, then refreshing signpost numbers for Missions 6–9 leading to the Final Boss on Mission 10). No map redraws required.
- **5 New Monsters (1 per biome, idle + `_atk.webp` = 10 lazy-loaded sprites):**
  1. Windmill Meadow: **Bramble Boar**
  2. Arctic Pairs: **Yeti Cub**
  3. Mushroom Forest: **Moss Beetle**
  4. Crystal Cave: **Quartz Crab**
  5. Dragon Castle: **Ember Hound**

---

## 7. Left to the Builder

- Exact close-up camera zoom multipliers for desktop (`1280×720`) vs. mobile landscape (`844×390`) and Boss skill ease-out factor.
- Exact timing bar sweep duration (e.g., ~1.1s–1.3s), sweet-spot zone width (e.g., ~28–34% of bar width), and DOM vs. Canvas rendering choice for crispness on mobile.
- Exact per-tier HP damage numbers and brief invulnerability grace after a missed hit so a player cannot be double-hit in one frame.
- Exact integration of Class Skill (`Q`) and Biome Skills (`3–6`) with the 1-hit rhythm (e.g., landing as an instant empowered hit that still flows cleanly into the fight-back or finisher).
- Full regression tests in `tests/verify_v2_logic.js`, visual smoke check in `tests/visual_smoke.js`, and interactive browser walkthrough across desktop and mobile landscape.
