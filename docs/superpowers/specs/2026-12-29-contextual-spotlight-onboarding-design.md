# Contextual Spotlight Onboarding ("Learn As You Unlock") — Design Spec

**Date:** 2026-12-29
**Branch:** `fix/combat-timing-block-zoom-v50` (bundled with v50 combat pacing, block feel & closer duel zoom before publishing to `main`)

## 1. Intent & Why
Young players (ages 6–9) do not read a multi-step bottom text banner before playing, and clicking "Next ▶" 7 times teaches nothing about where buttons actually live—especially on phone screens where several buttons sit inside collapsible drawers (`🎒 Bag`, `▾ Mission`).

This design replaces the passive text-only tutorial with a **classic game-style interactive spotlight walkthrough** that teaches each feature **at the exact moment the child unlocks or earns it**, by dimming the screen around the target button, pointing a bouncing hand (`👇`) directly at it, and waiting for the child to tap it themselves.

## 2. Goals, Non-Goals & Anti-Goals
- **Goals:**
  - Teach the core battle loop immediately by doing it (4 live taps: `GO!` → answer → `HIT!` → `🛡️ BLOCK!` in gold).
  - Teach secondary RPG systems **just-in-time** when they first matter:
    1. **Card Album** (when the child earns their very first Monster Card): open Album → see uncollected dark silhouettes → tap **Equip** to see the floating Lucky Charm Medallion on the hero.
    2. **Coin Shop** (when the child can first afford a gear item): open Shop → highlight the affordable item → buy/equip it and see it live on the hero preview.
    3. **Quests** (when the child's first Story or Daily Quest reward is ready): open Quest → tap **Claim** to collect their prize.
  - Work seamlessly on both **Desktop (`1280×720`)** and **Mobile Landscape (`844×390`)**, automatically chaining through mobile drawers (`🎒 Bag` or `▾` expand) whenever the target button is inside a collapsed drawer.
  - Always include a gentle **Skip** button so neither child nor parent ever feels stuck.
  - Persist completion per player profile so experienced players (and existing v1–v9 saves) are never spammed, while still allowing **Replay Tour** from Hero Profile.
- **Non-Goals:**
  - No voiceover audio recordings required (short, kid-friendly 4–8 word callout captions with icons).
  - No forced math question changes or Co-op protocol changes (guides pause automatically while in Co-op or during Boss fights).
- **Anti-Goals:**
  - Never block the target button from receiving clicks/taps (the spotlight cutout must pass pointer events cleanly to the highlighted element).
  - Never point at an invisible/collapsed button or leave a stuck dimmed backdrop if a modal closes unexpectedly.
  - Never interrupt mid-battle or mid-Boss fight with a Shop/Album/Quest tour.

## 3. Approaches Considered
1. **Approach A (Selected): Gentle Interactive Spotlight with Skip Escape**
   - A dedicated lightweight spotlight overlay (`#spotlightGuide`) positions a glowing cutout frame + bouncing hand pointer + compact storybook caption bubble right next to the live DOM element, softly dimming the rest of the screen while keeping the target element 100% tappable, plus a small `Skip` pill in the top corner.
   - *Why chosen:* Classic RPG onboarding feel, zero frustration, works inside both the live HUD and open modals (Album, Shop, Story/Daily), and safely handles mobile drawers.
2. **Approach B (Rejected): Strict Lock-In Spotlight (No Skip)**
   - Same spotlight, but hides `Skip` until every tap is completed.
   - *Why rejected:* Risks trapping a child or parent who already knows the game or is replaying on a new device.

## 4. The 4 Contextual Mini-Guides
Each mini-guide is tracked independently in `save.profile.guidesSeen` (`{ battle, album, shop, quest }`, all booleans):
- **Existing players (migration `v9 → v10`):** If `profile.tutorialDone === true` or the player already has progress (`defeatedCount > 0` / stars > 0), mark already-experienced guides as `true` so returning kids aren't interrupted. Fresh profiles start with all 4 `false`.

### Guide 1: First Battle (`battle`) — Triggers immediately on a brand-new adventure
1. **Step 1 — Move:** Spotlight `#questGoBtn` (`GO!`) → *"Tap **GO!** to walk to your first monster!"* Advances when the child taps `GO!` (or walks to a monster themselves).
2. **Step 2 — Answer:** While the math/spelling card is open for the very first time, show a subtle non-blocking top pointer (`👇 Pick the right answer!`) without dimming the answer cards. Advances automatically on correct answer.
3. **Step 3 — Strike:** Spotlight `#hitActionBtn` (`HIT!`) → *"Awesome! Tap **HIT!** to strike!"* Advances when they tap `HIT!`.
4. **Step 4 — Block:** When the Timing Bar opens, spotlight `#hitActionBtn` (`🛡️ BLOCK!`) with a brief caption above the bar → *"Wait for the gold zone, then tap **BLOCK!**"* Completes `battle` guide as soon as the first counter resolves (win or miss — zero punishment!).

### Guide 2: First Monster Card (`album`) — Triggers right after closing the first Monster Card Drop modal (out of active battle)
1. *(Mobile only, if `#albumBtn` is tucked inside `#hudBagDrawer`):* Spotlight `#hudBagBtn` (`🎒`) → *"You got a card! Tap your **Bag**!"*
2. **Open Album:** Spotlight `#albumBtn` → *"Tap **Album** to see your Monster Cards!"*
3. **Inspect & Equip:** Inside `#albumModal`, spotlight the newly collected card's **Equip** button (with a friendly note pointing out the shadowy silhouettes waiting to be collected!) → *"Tap **Equip** to wear your card as a Lucky Charm! Shadow cards are waiting to be found!"*
4. **Show It Off:** After equipping, brief celebratory toast/caption (*"✨ Look! Your Lucky Charm floats right beside your hero!"*) and mark `album: true`.

### Guide 3: First Affordable Gear (`shop`) — Triggers out of battle once the player can afford their first Coin Shop item (after `battle` is done)
1. **Open Shop:** Spotlight `#shopBtn` (Coins button, visible on both desktop and mobile!) → *"You have enough coins! Tap here to open the **Coin Shop**!"*
2. **Buy & Preview:** Inside `#shopModal`, spotlight the first affordable gear button → *"Tap to buy your first gear and see it on your hero!"* Marks `shop: true` once tapped (or closed/skipped).

### Guide 4: First Claimable Quest (`quest`) — Triggers out of battle when a Story Quest or Daily Quest reward is ready to claim (after `battle` is done)
1. *(Mobile only, if target is inside a collapsed drawer/canopy):* Spotlight `#missionExpandBtn` (`▾`) for Story or `#hudBagBtn` (`🎒`) for Daily first.
2. **Open Quest:** Spotlight `#storyQuestBtn` or `#dailyBtn` → *"A quest prize is ready! Tap **Quest** to open it!"*
3. **Claim Reward:** Inside the modal, spotlight `#claimStoryBtn` or `#claimDailyBtn` → *"Tap **Claim** to grab your reward!"* Marks `quest: true` once claimed.

## 5. Architecture & Module Placement
- Create a clean, focused module **`js/uiGuide.js`** (`window._StarlightUIParts.createGuide`, registered in `index.html`, `sw.js`, and `tests/verify_v2_logic.js`) so `js/uiStart.js` stays lean and focused on the Start Page & Picture Guide.
- **Spotlight Overlay Positioning:** Uses a fixed SVG/CSS cutout or 4-panel backdrop around the target element's `getBoundingClientRect()` (updated via `requestAnimationFrame` while active so it tracks moving/resizing buttons cleanly!), with `pointer-events: none` over the target hole so clicks/taps go straight through to the real button.
- **Bouncing Pointer & Bubble:** Automatically flips above/below/left/right based on viewport bounds so it never clips off-screen on `844×390` phones or `1280×720` desktops.
- **Save Schema (`js/storage.js`):** Bump `SCHEMA_VERSION` from `9` to `10` with a lossless forward migration `v9 → v10` adding `profile.guidesSeen: { battle, album, shop, quest }`. Keep `profile.tutorialDone` synced for backwards compatibility and existing tests.
- **Replay Tour:** Tapping "Replay Tour" in Hero Profile resets `guidesSeen` (and `tutorialDone = false`) so the player can experience the interactive spotlight guides again.

## 6. Verification Plan
- `node --check` on all modified/added JS files + `sw.js`.
- `node tests/verify_v2_logic.js`: add unit tests for `v9 → v10` migration, per-guide trigger conditions, mobile drawer chaining, and Skip/Replay persistence.
- `node tests/visual_smoke.js`: confirm `0 issue(s)` across `1280×720`, `844×390`, and `390×844`.
- Live Chrome CDP walkthrough at `1280×720` and `844×390` exercising all 4 interactive guides (First Battle → First Card Album Equip → First Coin Shop Buy → First Quest Claim) with screenshots verifying zero clipping and zero console errors.
