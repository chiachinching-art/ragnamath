# Clearing Star Power — Design Document

**Date:** 2026-12-31
**Project:** Starlight Meadows (RagnaMath)
**Status:** Draft (pending builder check & owner approval)

---

## 1. Intent & Why

Today, Starlight Meadows interrupts gameplay with a math/spelling question popup for **every single monster** (plus a second popup for heavy monsters, 3–5 popups for Bosses, and a Signpost equation between every spot). Across a 10-spot world, a child faces **~35–40 question interruptions** — stopping the action every 5–10 seconds.

The project owner noticed that this feels overwhelming and leaves too little uninterrupted play time. Kids barely get to enjoy their 2–3 tap combos, pet tag-team assists, Hero Class Skills, Biome Skills, and Signature Finishers before the screen freezes for another quiz popup.

**Core Goal:** Shift the game's rhythm from *"quiz worksheet with short battle breaks"* to *"real-time storybook action adventure powered by math/spelling"*, by making **one right answer power up the hero for the entire clearing**.

---

## 2. Goals, Non-Goals & Anti-Goals

### Goals
- **Cut battle question popups by >50%** per world (from ~35–40 total questions down to ~13 battle questions + 9 Signpost walking clues).
- **Give kids long, uninterrupted stretches of real combat** (20–40 seconds of continuous dashing, combos, blocks, skills, pet assists, and finishers per clearing).
- **Keep learning steady and unmistakable** — every clearing still starts with a meaningful math/spelling question, and Signpost clues between spots remain intact.
- **Keep big fights feeling special** — Mini-Bosses (Spot 5) take 2 questions, Final Bosses (Spot 10) take 3 questions.
- **Preserve all existing combat delight** — 2–3 tap manual combos, surprise counter-blocks, Pet Tag-Team Assists, Hero Class Skills (`Q`), Biome Skills (`3–6`), Signature Finishers, Coin Showers, Card Drops, and First Battle / Spot 2 onboarding guides.

### Non-Goals
- Do **not** remove or weaken Signpost clues between spots (owner explicitly wants to keep them).
- Do **not** add timers, penalties, or streak-breaking punishments (zero-punishment kid-friendly rule).
- Do **not** redesign the math/spelling question generator, Coin Shop, Monster Card Album, or Pet Perks.
- Do **not** remove voluntary questions for Heart Heal (`💚`), Bonus Treasure Chests, or Owl Sage Practice.

### Anti-Goals (What Would Make This Fail)
- Kids feeling confused about *why* a second monster didn't pop a question, or thinking the game is broken when they can attack immediately.
- Breaking the First Battle 4-step spotlight guide (`1/4`–`4/4`) or Spot 2 Hero Class Skill reveal (`v80`).
- Letting Boss fights in Maps 3–5 balloon back up to 5–6 questions because of summoned minions.
- Creating stuck combat states if a player pauses, heals, switches heroes, or leaves a clearing mid-fight.

---

## 3. Approaches Considered

1. **Clearing Star Power — "1 Question Powers Up the Whole Clearing" *(Chosen)***
   - *How it works:* Answer 1 question on the first monster in a clearing → Hero activates **Star Power** for that entire clearing → fight all remaining monsters in that clearing back-to-back with zero popups. Mini-Boss = 2 questions; Final Boss = 3 questions.
   - *Trade-off:* Slightly fewer total questions per world, while guaranteeing steady practice at every single spot and zero confusion for young kids.
2. **Star Energy Bar — "Fight Freely, Answer to Refill"**
   - *How it works:* Hero carries a Star Energy meter lasting 6–8 hits/monsters; answering 1 question refills it to 100%.
   - *Trade-off:* Adds an extra HUD meter for young kids to track, and popups can still interrupt mid-monster when energy runs out.
3. **Action-First, Big-Moment Math Only**
   - *How it works:* Regular monsters have zero questions at all; questions only appear for Signposts, Mini-Bosses, Final Bosses, Heal, and Chests.
   - *Trade-off:* Maximum action, but potentially too light on steady math/spelling practice for parents.

**Why #1 was chosen:** Cleanest mental model for kids (*"1 right answer = battle mode for this whole spot!"*), cuts question fatigue in half, preserves steady learning at every spot, and lets all existing combat animations and skills shine.

---

## 4. Detailed Gameplay Design

### 4.1 Normal Clearings (Spots 1–4 and 6–9)
- **Triggering Star Power:** When the hero approaches or taps any monster in a clearing that does not yet have active Star Power, the standard math/spelling encounter popup opens as usual.
- **Activation:** Answering correctly activates **Clearing Star Power** for the current stage (`stageIndex`) and immediately charges the engaged monster.
- **Fighting the First Monster:** Plays out identically to today (2–3 tap combos, Pet Tag-Team Assist, optional Surprise Block, Skills, Finisher, Coin Shower, Card Drop).
- **Heavy Monsters (Tier 3) in Regular Clearings:** Regular Tier 3 monsters in Spots 7–9 (e.g., Tortoise, Arctic Fox, Snail) now take **1 round** (3 taps + high surprise-block rate + medium finisher) instead of 2 rounds, so a normal clearing is *always* strictly 1 question.
- **Seamless Flow to Remaining Monsters:**
  - When Monster 1 is defeated and 1+ alive regular monsters remain in the same clearing, Clearing Star Power stays active.
  - **No post-defeat hold during Star Power *(Designer call)*:** After defeating Monster 1 while Star Power is active, bypass the 2.0s post-defeat Option B `encounterHold` so walking into range of, tapping, or pressing `HIT!` / Skill near the next monster **immediately charges and engages it with zero question popup and zero `Tap FIGHT!` delay**. Keep Option B `encounterHold` for explicit Pause/Cancel and non-Star-Powered encounters.
  - If the player taps `HIT!` or a Skill while standing in the clearing with no monster currently locked as `charged`, and another alive monster in that clearing is within reasonable reach, the hero automatically targets/steps toward the nearest alive clearing monster and charges it cleanly so combat never stalls.
  - **Hit Callouts & Card Labels *(Designer call)*:** Subsequent monsters in a Star-Powered clearing reuse a snapshot of the clearing's opening `problem` so each strike playfully reinforces the just-solved answer/word (e.g., `4! → 8! → 12!` or `AP... → APPLE! ✨`) and supplies a clean `questionLabel` for any dropped Monster Card, **without** double-counting `recordSessionAnswer`, streak/combo counters, or opening speed-crit coin bonuses (subsequent monsters award standard coins + gear/card/rainbow bonuses).
  - **Golden Wanted Critters *(Designer call)*:** When a clearing contains a Golden Wanted Critter (`isGoldenWanted` with a `wantedFact`), Question 1 of that clearing automatically serves the Golden Wanted Critter's weak-fact review question regardless of which monster the player approaches first — preserving both gentle weak-fact review and the strict "1 question per clearing" rule.
- **Ending Star Power:** Clears automatically when the clearing is finished (all monsters in the stage defeated → Signpost clue appears), when switching maps/profiles, or when starting a new stage.

### 4.2 Spot 5 Mini-Boss Clearing
- Spot 5 contains 1 Mini-Boss (`isMiniBoss: true`) + 1 small helper monster.
- **Question 1** activates Clearing Star Power for the helper monster AND **Mini-Boss Round 1** (in whichever order the player fights them — defeating the helper does not require another question before fighting Mini-Boss Round 1, and vice versa).
- **Mini-Boss Round 2:** After completing Mini-Boss Round 1, the Mini-Boss enters Round 2 (`monsterMaxRounds = 2`) and triggers **Question 2** (auto-entering after the brief post-Round-1 beat, matching existing behavior) to power the final round and big Finisher.
- **Total for Spot 5:** **2 questions** (down from 3).

### 4.3 Spot 10 Final Boss (All 5 Worlds)
- **Unified 3-Round Cap:** All 5 worlds' Final Bosses use **3 rounds** (`bossMaxPhases = 3`, down from `3/3/4/4/5`) so late-world Bosses remain exciting and dramatic without feeling tedious.
- **Boss-Summoned Minions (Maps 3–5 Round 2 `🛡️ MINION GUARD`):**
  - When a Boss summons guard minions in Round 2, those summoned minions are **immediately fightable under Star Power with zero extra question popups** (2 taps each, standard hits/skills/pet assist) using crisp action hit callouts (e.g., `⚡ HIT 1!`, `⭐ GUARD DOWN!` — *(Designer call)*) so kids can thrillingly smash through the guards to crack `🛡️ MINION GUARD` and keep the Boss fight cleanly at **3 questions**.
- **Boss Signature Moves:** Existing mandatory `_skill` counter-turns, dodgeable signature hazards (`💨 DODGED!`), once-per-fight Round 2 Heal Apple, and Crown-Pop KO ghosts remain intact.

### 4.4 Visual & Audio Feedback for Kids
- **Hero Star Power Aura:** While Clearing Star Power is active (and at least 1 monster remains in the clearing), the hero displays a gentle, unmistakable golden sparkle aura at their feet/around them (drawn cleanly behind the hero, never obscuring their face or overlapping badly with Star Guard/Heal/Shield rings).
- **Subtle Target Readiness on Remaining Monsters:** Remaining alive monsters in a Star-Powered clearing display a light golden "battle-ready" ground ring/glow so kids immediately see they can run over and fight them without another popup.
- **Compact Status Cue:** A light, non-intrusive floating cue when Monster 1 falls and more remain (e.g., `⚡ STAR POWER! Keep fighting!`) plus a tiny compact indicator while active (never crowding mobile landscape `844×390` HUD).

### 4.5 Onboarding Guides, Skills & Edge Cases
- **First Battle Guide (`1/4`–`4/4` on Spot 1):**
  - Acorn #1 runs the exact existing 4-step guided battle (`Walk up → Answer 1 question → Tap HIT! → Tap BLOCK! → Finisher!`).
  - Once Acorn #1 is defeated, Clearing Star Power stays active for Acorn #2 so the child immediately experiences the joy of bashing Acorn #2 freely without a second popup; the 2-step Minimap guide then triggers once Spot 1 is cleared.
- **Spot 2 Hero Class Skill Reveal (`v80`):**
  - Unchanged: unlocks on reaching Spot 2 and demos on the first charged monster after answering Spot 2's question.
- **Heart Heal (`💚`) During a Star-Powered Clearing:**
  - Tapping `💚 HEART HEAL` still asks 1 quick heal question and heals the hero, **without erasing** active Clearing Star Power.
- **Pause / Step Away / Reload:**
  - Walking away from a monster pauses the duel cleanly without losing Clearing Star Power for that stage.
  - On full page reload (`resume`), Clearing Star Power resets safely to inactive (player simply answers 1 question for the remaining monsters in that clearing — zero risk of stale save schema complexity).
- **Co-op (2–4 Players):**
  - Regular 1-seal monsters in a clearing use Clearing Star Power for the local player once they answer 1 question in that clearing, keeping Co-op breezy and fun.
  - Multi-seal heavy monsters (`sealsTotal > 1`) and Bosses preserve Co-op's multi-seal teamwork (`✨ Team Assist!`) so party members still collaborate to break seals together.

---

## 5. Constraints
- **Vanilla JS/HTML/CSS, zero build step**, `CORE_PRECACHE < 3 MB`, bump `sw.js` cache version.
- **No save schema migration needed** (Clearing Star Power is runtime session state).
- **No regression on locked UX decisions** (no ground tap-to-walk, `_atk.webp` 3-beat strikes, Option B encounter hold where applicable, mobile landscape `844×390` unobstructed layout, Parent-gated Dev Lab).
- **Verification:** `node --check`, `node tests/verify_v2_logic.js` (with new regression tests for Clearing Star Power, Tier 3 1-round, Mini-Boss 2-round, Final Boss 3-round, Boss summoned minions free-clear, and Heal preservation), `node tests/visual_smoke.js` (`0 issue(s)`), and live Chrome E2E walkthrough at `1280×720` and `844×390`.

---

## 6. Left to the Builder
- Exact visual tuning of the Hero Star Power ground aura and remaining-monster readiness ring (ensuring crisp `#4c2b1a` storybook contrast and zero overlap with existing Star Guard / Heal / Frost visuals).
- Exact auto-target reach radius when pressing `HIT!` between monsters in a Star-Powered clearing.
- Exact wording/placement of the brief `⚡ STAR POWER!` transition cue and any compact HUD badge (keeping `844×390` mobile landscape clean and zero-overlap).
- Exact internal state shape and helper naming inside `js/entitiesCombat.js`, `js/entitiesBoss.js`, `js/entities.js`, and `js/ui.js`.
