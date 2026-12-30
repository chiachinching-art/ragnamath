# Design: Always-Visible Compact Minimap, Kid-Friendly Skill Guides & Unrushed Combat Clarity

**Date:** 2026-12-30  
**Status:** Draft (pending user approval)  
**Target Version:** `starlight-meadows-v55` (save `schemaVersion: 11` with forward migration `v10 → v11`)

---

## 1. Intent & Why

Three player-experience improvements requested directly by the project owner after testing on mobile landscape:

1. **Always-Visible Compact Minimap:** Kids should never have to hunt inside the `☰` menu to see where they are on the map. Keeping a smaller minimap permanently visible in the top-right corner on mobile landscape — tappable anytime to enlarge into the full Big Map — makes navigation effortless while leaving the playfield open.
2. **Kid-Friendly Skill Explanations & "Try It Out!" Spotlights:** Kids currently have no explanation for their Hero's Class Skill (`Q`), no guidance on when to use `HEAL`, and no way on a touchscreen to re-read what any unlocked skill does once a Map Skill unlock popup is closed. Kids need simple, fun, kid-readable explanations, an interactive spotlight inviting them to test each skill when it becomes available, and a "My Skills" reference they can open anytime.
3. **Unrushed Combat Showcase & Unmistakable Skill Effects:** Right now, tapping `HIT!` or a Skill immediately pops up the `BLOCK!` Timing Bar on the very same frame, pulling the player's eyes away before the Hero's swing or skill VFX finishes playing. Meanwhile, Freeze/Chill, Stun, Wide-Gold, and Auto-Block effects are too brief or subtle in close-up duels for kids to clearly see that their skill worked.

---

## 2. Goals, Non-Goals & Anti-Goals

### Goals
- **Compact Minimap:** Always visible in top-right on mobile landscape (`106×60px` at `844×390`, ~30% smaller than the prior `146×84px` expanded box), tappable to open the full Big Map, never auto-hiding outside battle-focus/modals. Remove the redundant `🗺️` toggle button from `#hudMenuDrawer`. Update Locked UX Decision #8 in `AGENTS.md` to reflect this user-approved change.
- **Interactive Skill Spotlights (`js/uiGuide.js`):**
  - Teach **Hero Class Skill** (once the first battle guide is done and the player is in Map 1 with their Class Skill ready) — short kid-friendly bubble explaining what *their current hero's* skill does + `"Tap to try it!"`. Tapping the orb executes the skill and marks it learned.
  - Teach **HEAL** (the first time Hero HP drops below `75%` outside a question/timing bar) — friendly spotlight pointing to `HEAL +40%` explaining it solves 1 quick question to refill health.
  - Teach **Map Action Skills** (`FROST`, `SPIN`, `BEAM`, `METEOR`) — when unlocked on Maps 2–5, after closing the unlock popup (or immediately when first available in-world), spotlight the newly unlocked orb with a kid-friendly one-liner and invite the child to tap & test it!
  - All skill spotlights respect `Skip` / `✕`, pause roaming monsters while dimmed, never interrupt active questions/timing bars/Boss hazards/Co-op, and persist per profile (`guidesSeen.classSkill`, `guidesSeen.heal`, `guidesSeen.skillsSeen` / per-skill flags). Returning players (`v10` saves with progress) are migrated cleanly without spam, while `Replay Tour` resets them.
- **"My Skills" Reference Tab/Panel:**
  - Accessible anytime on phones and desktops from **Hero Profile** (`#profileModal`) AND the **Picture Guide Book** (`#guideBookModal` / `#spellbookModal` tab or button) — showing every unlocked skill (current Hero Class Skill + `HEAL` + unlocked Map Skills `FROST`, `SPIN`, `BEAM`, `METEOR`, with locked future skills gently previewed as `"Unlock in [World Name]"`), each with its big emoji, short kid-friendly explanation of *when to use it* and *what it does*, and a **"✨ Try It!"** button (outside active questions/duels) that closes the modal and lets them see/use it.
- **Unrushed Hero Action Showcase Beat (Before Timing Bar):**
  - When tapping `HIT!` or a Skill against a charged monster (where a fight-back Timing Bar will follow), insert a dedicated **Hero Showcase Beat** (`state.pendingCounterStart`, `0.55s` for normal `HIT!`, `0.72s` for Class/Map Skills) before `startCounterTiming()` opens the Timing Bar and before the monster starts its clash wind-up.
  - During this showcase beat: the Hero's full `_atk.webp` strike + lunge + skill VFX play out cleanly, roaming/dueling monsters stay frozen (world-damage immune, zero bump/cancel), the monster visibly recoils/flashes from the hit, and *then* the Timing Bar smoothly appears (`👀 GET READY...` → `🛡️ BLOCK NOW!`).
  - Slightly extend Hero attack pose (`0.62s → 0.72s`) and key skill VFX lifetimes (`0.60–0.72s → 0.85–0.98s`) so every sword arc, frost trail, whirlwind, beam, web, rune ring, volley, smash, and meteor reads clearly to young eyes.
- **Unmistakable Skill Effects in Close-Up Duels:**
  - **Freeze / Chill (`FROST`, `SILK TRAP`):** Draw translucent storybook ice crystals / frost shards (or glowing pink silk web strands for `SILK TRAP`) directly around the monster's body + an overhead `❄️ FROZEN!` / `🕸️ WEBBED!` status badge for the full duration (boosted to `5.0s`), plus an unmistakable icy-blue glow + persistent `"❄️ SLOWED! Easy Block!"` buff pill on the Timing Bar.
  - **Stun (`BEAM`, `TITAN SMASH`, `STAR GUARD` shockwave):** Boost `PRISM BEAM` stun to `2.6s` (and `TITAN SMASH` / `STAR GUARD` nearby stun to `1.8s`), and draw **orbiting golden dizzy stars (`⭐`) + `💫 STUNNED!` badge** over any monster with `stunTimer > 0` (not just during `tumbleTimer`).
  - **Wide Gold Sweet Spot (`SPIN`, `PORTAL NOVA`, `TITAN SMASH`):** Show a persistent golden sparkle pill `"✨ WIDE GOLD!"` on the Timing Bar and bright golden shimmer on the expanded sweet spot zone.
  - **Auto-Block Shield (`STAR GUARD`):** Show a persistent golden barrier aura around the Hero while `autoBlockCharges > 0` AND a clear `"🛡️ AUTO-BLOCK READY!"` pill on the Timing Bar, then trigger a joyful `"🛡️ STAR GUARD BLOCKED IT!"` callout + shield burst when it automatically parries.
  - **Mini Heal Star (`STAR VOLLEY`):** Always show a visible flying green/gold healing star rising into the Hero (`+15% HP!` or `✨ FULL HP!`) so kids see the healing perk even at full HP.

### Non-Goals
- No changes to math/spelling question difficulty, distractor logic, or Co-op network packet schemas.
- No new heavy image assets (all new ice crystals, silk webs, stun stars, and buff pills use crisp storybook Canvas/CSS drawing with `#4c2b1a` outlines, zero `'lighter'` blending, keeping `CORE_PRECACHE < 3 MB`).
- No removal of the desktop minimap size (`224×126px`) — desktop keeps its comfortable size; only mobile landscape gets the always-visible compact thumbnail.

### Anti-Goals
- Do **not** make combat feel sluggish or tedious (the showcase beat is `0.55s–0.72s`, crisp and punchy, not a 2-second cutscene).
- Do **not** spam kids with multiple spotlights back-to-back in one turn; show at most one spotlight at a time, and never block active questions, `BLOCK!` bars, or Boss ground hazards.
- Do **not** crowd the mobile landscape top-right corner — the compact minimap must sit cleanly under the 4 utility buttons without overlapping the Mission Plaque or combat orbs.

---

## 3. Approaches Considered

- **Option A (Selected — All-in-One "Kid Clarity & Feel" Upgrade):** Deliver the compact always-visible minimap, interactive skill spotlights (Class Skill + HEAL + Map Skills) + "My Skills" reference panel, and unrushed Hero Showcase beat + unmistakable duel skill visuals together in a single cohesive release.
  - *Why chosen:* All three pieces directly reinforce each other — kids immediately see the map, learn what each skill does by testing it, and *clearly see* the skill's animation and effect pay off in close-up duels.
- **Option B (Split into Two Passes):** Ship Minimap + Skill Spotlights first, then Combat Pacing & Skill Visuals later.
  - *Why not chosen:* Testing new skills during spotlights would still feel rushed/subtle until the combat showcase and status visuals landed.

---

## 4. Technical Architecture & Key Design Decisions

### A. Always-Visible Compact Minimap (`index.html`, `css/style.css`, `js/ui.js`, `js/entities.js`, `AGENTS.md`)
- **Mobile Landscape (`max-height: 520px` / `max-width: 960px`):**
  - Remove the `.hud-top-right:not(.minimap-expanded) .minimap-frame { display: none !important; }` rule so `#minimapBtn` stays visible by default.
  - Size `#minimapBtn` to `106px × 60px` (border `2.5px`, radius `10px`, crisp compact pill label `🗺️ 🔍` or biome short name `8px`) at `844×390` — ~30% smaller than the previous `146×84px`, keeping the upper-right battlefield spacious while still clearly showing the hero dot and signpost pins.
  - Hide `#minimapBtn` only during `.hud-layer.math-active` (when a math/spelling card is open) so cards stay clean, and restore it immediately when the card closes.
  - Remove `#minimapToggleBtn` from `#hudMenuDrawer` (keep safe null checks in `js/ui.js`).
  - Keep `js/entities.js` label-reservation aware of the live `#minimapBtn` bounding box so floating world labels never collide with the compact minimap.
  - Update `AGENTS.md` Locked Decision #8 to record the user's approval of the always-visible compact mobile minimap.

### B. Kid-Friendly Skill Spotlights & "My Skills" Guide (`js/entitiesData.js`, `js/storage.js`, `js/uiGuide.js`, `js/uiModals.js`, `js/ui.js`, `index.html`, `css/style.css`)
- **Kid-Friendly Copy (`js/entitiesData.js`):** Add short, playful `kidTip` and `effectTag` fields to every entry in `CLASS_SKILLS` and `ACTION_SKILLS` (plus a `HEAL_SKILL_INFO` constant), written for 6–9 year olds (e.g., `"Freezes the monster so the BLOCK bar moves super slow!"`, `"Spins like a tornado! Extra coins + huge gold BLOCK zone!"`).
- **Save Schema `v10 → v11` (`js/storage.js`):**
  - Exact persisted shape: `profile.guidesSeen = { battle: false, album: false, shop: false, quest: false, classSkill: false, heal: false, mapSkills: { frost_dash: false, star_whirlwind: false, prism_beam: false, dragon_meteor: false } }`.
  - Migration `v10 → v11` (builder call): preserves all existing coins, gear, cards, math/spelling stats, and prior `guidesSeen` flags. Uses the existing persisted returning-player check (`tutorialDone || coins > 0 || level > 1 || unlockedMax > 1`) to set `classSkill: true, heal: true`, and marks `mapSkills[sk.id] = true` for any map skill already unlocked (`unlockedMax >= sk.unlockMap`) or already recorded in `profile.skillsSeen` — so returning players aren't nagged, while newly unlocked future map skills still trigger their "Try it!" spotlight.
- **Interactive Spotlights (`js/uiGuide.js`):**
  - Strictly silent until `guidesSeen.battle === true` and never fires in Co-op, active questions, Timing Bars, or Boss hazards.
  - Priority order (strictly 1 spotlight at a time):
    1. `battle` (existing 4-step first fight)
    2. `heal` — triggers once when `battle` is seen, `h.hp < h.maxHp * 0.75`, and `heal` not yet seen: highlights `#skillHealBtn` (`"💚 Need a Boost? Tap HEAL to answer 1 quick question and refill your hearts!"`). Tapping `#skillHealBtn` runs the real Heal flow and marks `heal` seen.
    3. `classSkill` — triggers once when `battle` is seen, hero is in world (or charged duel), `class_skill` cooldown is ready, and `classSkill` not yet seen: highlights `#skillClassBtn` with the active hero's exact skill name + `kidTip` (`"🛡️ Try Star Guard! Tap here to test your hero's special power!"`). Tapping `#skillClassBtn` fires the real skill (with normal cooldown) and marks `classSkill` seen.
    4. `mapSkill` — triggers once per unlocked Map Skill (`frost_dash`, `star_whirlwind`, `prism_beam`, `dragon_meteor`) when its orb is visible & ready and `guidesSeen.mapSkills[id]` is false: highlights that exact orb with its emoji, name, and `kidTip` (`"❄️ Try Frost Dash! Tap here to freeze monsters & slow the BLOCK bar!"`). Tapping the orb fires the real skill and marks `guidesSeen.mapSkills[id] = true`.
    5. Existing `album`, `shop`, `quest` spotlights follow in order.
- **"My Skills" Reference Panel (`index.html`, `js/uiModals.js`, `css/style.css`):**
  - Implemented as a clean 2-tab switch inside **Hero Profile (`#profileModal`)**: `🦸 Heroes | ⚡ My Skills` (builder call — guarantees all 5 hero class cards remain above the fold in 1 row at `844×390`, preserving Locked Decision #10).
  - Add a quick **"⚡ My Skills"** shortcut button inside the **Owl Sage Spellbook (`#spellbookModal`)** that opens `#profileModal` directly onto the **My Skills** tab.
  - Each skill card shows: big icon, name, key/button badge, simple kid-friendly explanation (`What it does` + `Effect badge`), and for unlocked skills outside questions/timing bars, a **"✨ Try It!"** button that closes the modal and fires the real skill immediately (or shows `⏳ Recharging...` if currently on cooldown). Locked future skills show `🔒 Reach [World Name]`.

### C. Unrushed Hero Showcase Beat & Clear Duel Skill Visuals (`js/entitiesData.js`, `js/entitiesCombat.js`, `js/entities.js`, `js/entitiesCosmetics.js`, `js/ui.js`, `css/style.css`)
- **Hero Action Showcase Beat (`state.pendingCounterStart`):**
  - Instead of calling `startCounterTiming()` (or `advanceBossRound()` for Boss `'skill'` fight-backs) on frame 0 inside `applyChargedHit()`, store `state.pendingCounterStart = { kind: 'counter' | 'boss_skill', monsterId: m.id, isBoss: !!m.isBoss, timer: isSkill ? 0.72 : 0.55, maxTimer: isSkill ? 0.72 : 0.55, bossRoundOpts }`.
  - **Pacing & Lead-in coordination (builder call):** When `startCounterTiming()` launches from `pendingCounterStart`, use a crisp `leadInSec = 0.42` (down from `0.65`) so total time from tap to moving needle is `~0.97s` (normal hit) / `~1.14s` (skill) — giving the Hero's full strike/skill animation center stage while keeping the `👀 GET READY...` cue clear and punchy.
  - **Status timer freeze during showcase (builder call):** Pause decay of `m.slowTimer`, `m.stunTimer`, `h.timingSlowTimer`, and `h.timingWideTimer` while `state.pendingCounterStart` is active, and raise `h.timingSlowTimer` / `h.timingWideTimer` to `5.5s` (with `m.slowTimer = 5.0s`) so Timing Bar buff pills and monster ice/web visuals never expire mid-bar.
  - While `state.pendingCounterStart` is active:
    - All roaming and dueling monsters are frozen & world-damage immune (just like during `counterTiming` / `pendingBlockFinisher`), so nothing can interrupt or bump the Hero during their showcase.
    - The Hero's attack pose (`0.72s`) and skill VFX (`0.85–0.98s`) play out in full close-up zoom while the monster visibly flashes, squashes, and recoils.
    - When `pendingCounterStart.timer` reaches `0`, either `startCounterTiming()` opens `#counterTimingHud` (for `kind: 'counter'`) or `advanceBossRound()` triggers the Boss's signature skill turn (for `kind: 'boss_skill'`).
  - Note: Fast-paths that skip fight-back (`Prism Beam` stun, `Dragon Meteor` heavy one-shot, Final Boss KO) do NOT queue a counter timing bar; instead, `Prism Beam` holds the close-up stun showcase cleanly so the kid sees the beam + orbiting stun stars.
- **Unmistakable Status Visuals on Monsters (`js/entities.js`, `js/entitiesCosmetics.js`):**
  - **Frost / Chill (`m.slowTimer > 0`):** Increase duration to `5.0s` (`FROST` / `SILK TRAP`). Draw 3 crisp storybook ice crystals around the monster's lower body + a floating `❄️` / `🕸️` badge above the monster (using `m.slowKind = 'frost' | 'web'`), using `#4c2b1a` outlines and normal `'source-over'` blending.
  - **Stun (`m.stunTimer > 0`):** Increase `Prism Beam` stun to `2.6s` (and AoE stuns to `1.8s`). Draw 3 orbiting golden dizzy stars (`⭐`) + a pulsing `💫 STUNNED!` mini-pill above the monster whenever `m.stunTimer > 0`.
  - **Auto-Block Shield (`h.autoBlockCharges > 0`):** Draw a glowing golden hexagonal/star storybook barrier ring around the Hero while active so the kid sees the shield waiting to protect them.
  - **Mini Heal Star (`STAR VOLLEY`):** Always spawn the rising green-gold healing star sparkle + popup (`🌟 +X HP!` or `🌟 +HP Star!`) so the perk is always visible.
- **Skill Buff Pills on the Timing Bar (`index.html`, `css/style.css`, `js/ui.js`):**
  - Add a compact `#counterTimingBuff` pill row right on `#counterTimingHud` that lights up whenever a skill buff is active:
    - `❄️ FROST SLOW!` / `🕸️ WEB SLOW!` (frosty cyan border/glow on the bar)
    - `✨ WIDE GOLD!` (extra-bright golden shimmer on the expanded sweet spot)
    - `🛡️ AUTO-BLOCK READY!` (golden shield glow on the bar)
  - Supports stacking (e.g., `❄️ SLOWED! · ✨ WIDE GOLD!`) so kids immediately connect the skill they tapped to why blocking just got easier.

---

## 5. What's Left to the Builder
- Exact CSS spacing/typography adjustments for the `106×60px` mobile minimap and `#counterTimingBuff` pill so `visual_smoke.js` reports `0 issue(s)` across `1280×720`, `844×390`, and `390×844`.
- Unit tests in `tests/verify_v2_logic.js` covering `v10 → v11` save migration, `pendingCounterStart` showcase beat timing & world-damage immunity, `slowKind` / `stunTimer` durations, and new skill spotlight triggers.
- Live CDP E2E walkthrough on both `1280×720` and `844×390` capturing screenshots of the compact minimap, My Skills panel, skill spotlight, mid-action Hero showcase, and active Timing Bar buff pills.
