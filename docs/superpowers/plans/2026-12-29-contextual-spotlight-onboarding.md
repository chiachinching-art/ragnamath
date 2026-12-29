# Contextual Spotlight Onboarding ("Learn As You Unlock") Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the passive 7-step text banner with an interactive, game-style spotlight guide that dims the screen around each target button with a bouncing hand pointer and teaches features step-by-step as the player unlocks them (First Battle, First Card Album, First Coin Shop Upgrade, First Quest Reward).

**Architecture:** Add a dedicated `js/uiGuide.js` module (`window._StarlightUIParts.createGuide`) wired into `js/ui.js`, backed by a `v9 → v10` save migration adding `profile.guidesSeen: { battle, album, shop, quest }` in `js/storage.js`. A lightweight fixed overlay (`#spotlightGuide`) uses 4 translucent backdrop panels around the target element's bounding rect (tracked via `requestAnimationFrame`) so clicks pass natively to the real button, paired with an auto-flipped bouncing pointer + caption card and a gentle `Skip` pill. Mobile landscape drawers (`#hudBagBtn`, `#missionExpandBtn`) are automatically chained before targeting buttons inside them.

**Architecture Diagram:**

```mermaid
graph TD
    subgraph "Persistence (js/storage.js)"
        S["SCHEMA_VERSION = 10<br/>profile.guidesSeen {battle, album, shop, quest}"]
    end
    subgraph "Spotlight Engine (js/uiGuide.js)"
        G["updateSpotlightGuide(state)"] -->|"evaluates triggers"| T1["Guide 1: First Battle<br/>GO → Answer → HIT → BLOCK"]
        G -->|"first card owned"| T2["Guide 2: Card Album<br/>(Bag) → Album → Equip Card"]
        G -->|"first affordable gear"| T3["Guide 3: Coin Shop<br/>Coins → Buy First Gear"]
        G -->|"first claimable quest"| T4["Guide 4: Quests<br/>(Drawer) → Quest → Claim"]
        T1 & T2 & T3 & T4 --> R["Spotlight Renderer<br/>4-panel cutout + bouncing hand + Skip"]
    end
    subgraph "UI Integration"
        U["js/ui.js & js/uiStart.js"] --> G
        SH["js/uiShop.js (Album & Shop targets)"] --> G
        MD["js/uiModals.js (Story & Daily targets)"] --> G
    end
    S <--> G
```

**Tech Stack:** Vanilla HTML/CSS/JS (`window.Starlight*` modules), zero build step, `tests/verify_v2_logic.js`, `tests/visual_smoke.js`, Service Worker (`sw.js`).

**Spec:** [2026-12-29-contextual-spotlight-onboarding-design.md](file:///h:/My%20Drive/ragnamath/docs/superpowers/specs/2026-12-29-contextual-spotlight-onboarding-design.md)

## Global Constraints
- Vanilla HTML/CSS/JS only; zero build step; `CORE_PRECACHE` in `sw.js` stays `< 3 MB`.
- Register `js/uiGuide.js` in exact load order in `index.html`, `sw.js`, and `tests/verify_v2_logic.js`.
- Preserve all existing v1–v9 child saves via lossless `v9 → v10` migration (`profile.guidesSeen`).
- Keep `profile.tutorialDone` synced for backwards compatibility and existing tests.
- Spotlight cutout must never swallow clicks meant for the target button; always show a gentle `Skip` button.
- Works cleanly on Desktop (`1280×720`) and Mobile Landscape (`844×390`) with zero off-screen clipping and automatic drawer chaining.

## Review Focus
1. **Returning players (v1–v9 saves):** Existing saves with `tutorialDone: true` or prior progress must migrate with `guidesSeen` marked `true` so returning kids aren't interrupted.
2. **Hidden/collapsed mobile targets:** On `844×390`, `#albumBtn` and `#dailyBtn` live inside `#hudBagDrawer` and `#storyQuestBtn` lives inside `#missionPlaque` (`▾` expand); the guide must chain through `#hudBagBtn` / `#missionExpandBtn` first and never spotlight a `0×0` hidden element.
3. **Mid-battle & Co-op safety:** Secondary guides (`album`, `shop`, `quest`) must never fire during an active battle, Boss fight, Counter Timing Bar, Card Drop modal, or active Co-op session.
4. **Modal dismissal / Escape:** Closing Album, Shop, or Quest modal before tapping the inner target must cleanly hide the spotlight (never leaving a dimmed screen behind).
5. **Replay Tour:** Tapping "Replay Tour" in Hero Profile must reset `guidesSeen` to all `false` and `tutorialDone = false`.

---

### Task 1: Save Schema `v9 → v10` (`profile.guidesSeen`)

**Files:**
- Modify: `js/storage.js`
- Test: `tests/verify_v2_logic.js`

**Interfaces:**
- Produces: `SCHEMA_VERSION = 10`, `profile.guidesSeen = { battle: false, album: false, shop: false, quest: false }`, lossless migration `MIGRATIONS[9]`.

- [ ] **Step 1: Add failing `v9 → v10` migration & persistence test in `tests/verify_v2_logic.js`**
  Assert `SCHEMA_VERSION === 10`, fresh profile has `guidesSeen: { battle: false, album: false, shop: false, quest: false }`, v9 save with `tutorialDone: true` migrates with all 4 guides `true`, and `updateSection('profile', { guidesSeen: { battle: true } })` merges cleanly.
- [ ] **Step 2: Run `node tests/verify_v2_logic.js` to confirm failure**
- [ ] **Step 3: Update `js/storage.js`**
  Bump `SCHEMA_VERSION` to `10`, add `guidesSeen` to `createDefaultSave()`, sanitize `profile.guidesSeen` in `sanitizeSave()`, and add `MIGRATIONS[9]` (`migrateV9ToV10`) preserving existing saves and marking already-completed players' guides as `true`.
- [ ] **Step 4: Run `node --check js/storage.js` and `node tests/verify_v2_logic.js` to confirm PASS**

---

### Task 2: Spotlight Overlay Markup & Storybook CSS

**Files:**
- Modify: `index.html`
- Modify: `css/style.css`

**Interfaces:**
- Produces: `#spotlightGuide` overlay container with 4 backdrop panels (`.sg-dim-top/bottom/left/right`), glowing cutout ring (`#sgHole`), bouncing pointer (`#sgPointer`), storybook caption bubble (`#sgBubble`, `#sgText`, `#sgSub`), and `#sgSkipBtn`.

- [ ] **Step 1: Add `#spotlightGuide` markup to `index.html` (outside `#hudLayer` so it can spotlight both HUD and open modals cleanly at `z-index: 95`) and register `<script src="js/uiGuide.js"></script>` right after `js/uiStart.js`**
- [ ] **Step 2: Add responsive storybook styles for `#spotlightGuide` in `css/style.css`**
  Include smooth cutout transition, warm golden pulsing ring, bouncing hand keyframe, readable wood-panel caption bubble, compact `Skip` pill, and mobile landscape (`max-height: 520px` / `max-width: 960px`) sizing.

---

### Task 3: Contextual Spotlight Guide Engine (`js/uiGuide.js`) & Wiring

**Files:**
- Create: `js/uiGuide.js`
- Modify: `js/ui.js`
- Modify: `js/uiStart.js`
- Modify: `sw.js`
- Test: `tests/verify_v2_logic.js`

**Interfaces:**
- Consumes: `StarlightStorage` (`profile.guidesSeen`), `StarlightEntities`, `StarlightCollection`, `StarlightShop`, `StarlightStory`, `StarlightDaily`, `ctx.els`, `ctx.isModalOpen`, `ctx.isMathActive`, `ctx.showToast`.
- Produces: `window._StarlightUIParts.createGuide(ctx)` returning `{ updateSpotlightGuide, notifyGuideEvent, resetAllGuides, skipActiveGuide, getActiveGuideState }`.

- [ ] **Step 1: Create `js/uiGuide.js`**
  Implement:
  - **Guide 1 (`battle`):** Step 0 (`#questGoBtn` → tap GO!), Step 1 (math/spelling modal open → subtle top pointer without dimming choices), Step 2 (`#hitActionBtn` → tap HIT!), Step 3 (`#hitActionBtn` during `counterTiming` → wait for gold & tap BLOCK!). Marks `battle: true` when first counter resolves or first monster is defeated.
  - **Guide 2 (`album`):** Triggers out of battle once player owns `>= 1` Monster Card and hasn't equipped a card yet (or hasn't seen `album` guide). Chains `#hudBagBtn` on mobile if `#albumBtn` is hidden, then `#albumBtn`, then `[data-guide-target="equip-first-card"]` inside `#albumModal` (explaining dark mystery silhouettes & Lucky Charm equip!). Marks `album: true` on equip (with celebratory toast) or skip.
  - **Guide 3 (`shop`):** Triggers out of battle once `battle` is done and `StarlightShop.getNextEquipment(state)` is affordable. Spotlights `#shopBtn` (Coins), then `[data-guide-target="buy-first-gear"]` inside `#shopModal`. Marks `shop: true` on buy or skip.
  - **Guide 4 (`quest`):** Triggers out of battle once `battle` is done and either Story Quest or Daily Quest has a claimable reward. Chains `#missionExpandBtn` / `#hudBagBtn` on mobile if needed, then `#storyQuestBtn` or `#dailyBtn`, then `#claimStoryBtn` or `#claimDailyBtn`. Marks `quest: true` on claim or skip.
  - **Positioning & Safety:** `requestAnimationFrame` rect tracker positioning the 4 dim panels around the target element (with `6px` padding), auto-flipping the bouncing hand + caption bubble inside viewport bounds, auto-hiding during Co-op / Boss / Catch Your Breath, and cleanly resetting if a modal closes.
- [ ] **Step 2: Wire `createGuide` into `js/ui.js` and `js/uiStart.js`**
  Replace the old passive bottom banner rendering in `updateTutorialCoach` with `guide.updateSpotlightGuide(state)` (keeping `#tutorialCoachBanner` hidden and preserving `replayTutorial` -> `guide.resetAllGuides()` + existing API compatibility).
- [ ] **Step 3: Register `js/uiGuide.js` in `sw.js` (`CORE_PRECACHE`) and `tests/verify_v2_logic.js` (`UI_PARTS`)**

---

### Task 4: Modal Target Markers & Completion Hooks (`js/uiShop.js`, `js/uiModals.js`)

**Files:**
- Modify: `js/uiShop.js`
- Modify: `js/uiModals.js`

**Interfaces:**
- Consumes: `ctx.notifyGuideEvent(eventName)`.
- Produces: `data-guide-target="equip-first-card"` on the first owned card's equip button in `#albumModal`, `data-guide-target="buy-first-gear"` on the first affordable item's buy button in `#shopModal`, and `notifyGuideEvent('card_equipped' | 'gear_bought' | 'quest_claimed')` calls.

- [ ] **Step 1: Add `data-guide-target="equip-first-card"` and `notifyGuideEvent('card_equipped')` in `js/uiShop.js` (`openAlbumModal`)**
- [ ] **Step 2: Add `data-guide-target="buy-first-gear"` and `notifyGuideEvent('gear_bought')` in `js/uiShop.js` (`openShopModal`)**
- [ ] **Step 3: Add `notifyGuideEvent('quest_claimed')` in `js/uiModals.js` (Story & Daily claim handlers)**

---

### Task 5: Tests, Visual Smoke, Live Desktop + Mobile Walkthrough & Handoff

**Files:**
- Modify: `tests/verify_v2_logic.js`
- Modify: `HANDOFF.md`

- [ ] **Step 1: Add comprehensive unit tests in `tests/verify_v2_logic.js` for all 5 Review Focus items (`v9 → v10` migration, all 4 contextual triggers, mobile drawer chaining, mid-battle/Co-op guard, Skip & Replay Tour)**
- [ ] **Step 2: Run `node --check` on all modified/added JS + `sw.js`, `node tests/verify_v2_logic.js`, and `node tests/visual_smoke.js` (`0 issue(s)`)**
- [ ] **Step 3: Run live Chrome CDP interactive walkthrough at `1280×720` and `844×390` exercising all 4 spotlight guides (and eyeball mid-action screenshots for zero clipping / zero console errors)**
- [ ] **Step 4: Update `HANDOFF.md` and commit cleanly on `fix/combat-timing-block-zoom-v50`**
