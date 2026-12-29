# Mobile Landscape HUD Trim Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Trim the mobile landscape HUD (`max-height: 520px` or `max-width: 960px`) into a slim single-pill top mission bar (`Option B` style) with collapsible top-left Bag (`🎒`) and top-right Menu (`☰`) drawers and tighter bottom-right skill orbs (`Option A` style), while keeping desktop (`1280×720`) 100% unchanged.

**Architecture:** Use non-invasive HTML drawer wrappers (`.hud-bag-drawer`, `.hud-menu-drawer`) that use `display: contents` on desktop so zero desktop flex/grid layout changes occur, paired with 3 mobile-only toggle buttons (`#hudBagToggleBtn`, `#missionExpandBtn`, `#hudMenuToggleBtn`) wired in `js/ui.js` with mutual exclusion, notification badge mirroring, and outside-tap/Escape dismissal.

**Architecture Diagram:**

```mermaid
graph TD
    subgraph "Mobile Landscape HUD (<=520px H or <=960px W)"
        TL[Top-Left: Slim Hero Card + Coins + Bag Toggle] --> BD[Bag Drawer: Stars, Album, Daily, Gear]
        TC[Top-Center: Single-Pill Clue + GO + Expand Toggle] --> MD[Mission Drawer: Stage Pips, Fever, HINT, STORY]
        TR[Top-Right: Maps + Book + Menu Toggle] --> RD[Menu Drawer: Minimap, Settings, BGM, Mute, Fullscreen, Dev Lab]
        BR[Bottom-Right: Tighter Steady Skill Orbs]
    end
    UI[js/ui.js Drawer Controller] --> TL
    UI --> TC
    UI --> TR
    UI -. mutual exclusion & outside tap .-> BD
    UI -. mutual exclusion & outside tap .-> MD
    UI -. mutual exclusion & outside tap .-> RD
```

**Tech Stack:** Vanilla HTML, CSS (`css/style.css`), ES6 JS (`js/ui.js`), Service Worker (`sw.js`), Node verification (`tests/verify_v2_logic.js`, `tests/visual_smoke.js`).

**Spec:** [2026-12-29-mobile-hud-trim-design.md](file:///h:/My%20Drive/ragnamath/docs/superpowers/specs/2026-12-29-mobile-hud-trim-design.md)

## Global Constraints

- Desktop (`1280×720`) layout, styling, and button visibility must remain 100% unchanged.
- Hero portrait (`#hudPortraitBtn`) and profile button (`#hudProfileBtn`) must remain visible and clickable on mobile landscape (`844×390`).
- Minimap remains collapsed by default on mobile landscape (`844×390`).
- Battle-focus and Boss HUD compact behavior remains clean and unobstructed.
- `#missionClueText` must never truncate with `text-overflow: ellipsis` or clip horizontally.
- Vanilla JS/CSS only, zero build step, `sw.js` `CACHE_NAME` bumped to `starlight-meadows-v46`.

## Review Focus

1. **Opening one drawer while another is open:** Opening `🎒`, `▾`, or `☰` (or the emote tray) must immediately close any other open mobile HUD drawer so drawers never overlap on a narrow screen.
2. **Tapping an item inside a drawer:** Tapping Album, Daily Quest, Settings, Minimap toggle, Hint, Story, or Dev Lab inside a drawer must execute the action AND close the drawer cleanly (while Music/Sound toggles can stay responsive without blocking).
3. **Notification badge visibility while collapsed:** When Daily Quest is claimable (`CLAIM!`) or Story Quest has `canClaim`, the red `!` badge must appear on `#hudBagToggleBtn` / `#missionExpandBtn` so kids never miss rewards.
4. **Battle-focus & Boss transitions:** Entering combat or a Boss fight while `#missionPlaque` is expanded must auto-close `.mission-expanded` so the Boss bar and battle pill never stack awkwardly.
5. **Dev Mode off vs. on:** `#devToolsBtn` inside the `☰` drawer must stay `.hidden` when Dev Mode is off and appear cleanly inside the drawer when Dev Mode is on.

---

### Task 1: Create Feature Branch & Add Mobile HUD Drawer Markup (`index.html`)

**Files:**
- Modify: [index.html](file:///h:/My%20Drive/ragnamath/index.html#L131-L246)

**Interfaces:**
- Produces DOM IDs consumed by `js/ui.js` and `css/style.css`:
  - `#hudBagToggleBtn`, `#hudBagBadge`, `#hudBagDrawer`
  - `#missionExpandBtn`, `#missionExpandBadge`, `#missionDrawer`
  - `#hudMenuToggleBtn`, `#hudMenuDrawer`

- [ ] **Step 1: Create feature branch `feat/mobile-hud-trim-v46` from `main`**
  Run: `git checkout -b feat/mobile-hud-trim-v46`
- [ ] **Step 2: Update `#hudLayer` top-left, top-center, and top-right markup in `index.html`**
  - In `.hud-top-left .currency-row`: keep `#shopBtn` first, add mobile-only `#hudBagToggleBtn` (`🎒 ▾` + `<span id="hudBagBadge" class="shop-affordable-badge hidden">!</span>`), and wrap Stars pill, `#albumBtn`, `#dailyBtn`, `#hudGearPill` inside `<div id="hudBagDrawer" class="hud-bag-drawer">...</div>`.
  - In `#missionPlaque`: keep `.mission-top-row`, `.mission-clue-row`, `.quest-go-row`, and `.fever-timer-track` cleanly structured so desktop flex layout is identical, and add mobile-only `#missionExpandBtn` (`▾` + `<span id="missionExpandBadge" class="story-quest-badge hidden">!</span>`) inside `.quest-go-row` (or top pill bar) so mobile CSS can display `.mission-clue-row` + `#questGoBtn` + `#missionExpandBtn` in one slim row and reveal `.mission-top-row`, `#clueHintBtn`, `#storyQuestBtn` when `#missionPlaque.mission-expanded` is active.
  - In `.hud-top-right`: keep `#sessionsBtn` and `#bookBtn` in `.utility-buttons`, add mobile-only `#hudMenuToggleBtn` (`☰`), and wrap `#minimapToggleBtn`, `#settingsBtn`, `#bgmBtn`, `#muteBtn`, `#fullscreenBtn`, and `#devToolsBtn` inside `<div id="hudMenuDrawer" class="hud-menu-drawer">...</div>`.
- [ ] **Step 3: Verify desktop HTML structure has zero broken IDs**
  Run: `node tests/verify_v2_logic.js`
  Expected: `85/85` pass.

---

### Task 2: Style Slim Mobile Landscape HUD & Corner Drawers (`css/style.css`)

**Files:**
- Modify: [css/style.css](file:///h:/My%20Drive/ragnamath/css/style.css#L1165-L1190)

**Interfaces:**
- Consumes: `.hud-bag-drawer`, `.hud-menu-drawer`, `#hudBagToggleBtn`, `#missionExpandBtn`, `#hudMenuToggleBtn`, `.mission-clue-prefix`, `.bag-open`, `.mission-expanded`, `.menu-open`

- [ ] **Step 1: Add desktop-neutral defaults in `css/style.css`**
  - `.hud-bag-toggle-btn, .mission-expand-btn, .hud-menu-toggle-btn { display: none; }`
  - `.hud-bag-drawer, .hud-menu-drawer { display: contents; }`
  - `.mission-clue-prefix { display: inline; }`
- [ ] **Step 2: Add mobile landscape (`@media (max-height: 520px), (max-width: 960px)`) slim HUD & drawer styles**
  - **Top-left:** Slim `.hero-card` (`padding: 2px 6px 2px 3px`, hide `.mp-bar`, keep portrait `30px`, `#hudProfileBtn`, `#hudSessionPill`, HP bar `10px`, XP bar `3px`). Show `#hudBagToggleBtn` beside `#shopBtn` on a single nowrap row. Hide `#hudBagDrawer` unless `.hud-top-left.bag-open`, where it floats below as a wooden popover (`flex-direction: column`, `z-index: 42`).
  - **Top-center:** Hide `.mission-clue-prefix` so `#missionClueText` displays `🧭 [equation]` without ellipsis. Collapse `#missionPlaque` into a single slim pill (`max-width`, `padding: 3px 6px`, `border-radius: 999px`) showing `.mission-clue-row`, `#questGoBtn`, and `#missionExpandBtn` on one horizontal row, hiding `.mission-top-row`, `#clueHintBtn`, and `#storyQuestBtn` until `#missionPlaque.mission-expanded` is toggled (when expanded, switch to `border-radius: 14px` and reveal the extra rows neatly below). Adjust `.toast-banner` `top: 48px` on mobile landscape so toasts sit cleanly below the slimmer pill.
  - **Top-right:** Show `#sessionsBtn`, `#bookBtn`, and `#hudMenuToggleBtn` in `.utility-buttons`. Hide `#hudMenuDrawer` unless `.hud-top-right.menu-open`, where it opens as a neat wooden popover right-aligned below (`z-index: 42`) with clearly labeled or icon-grid buttons (`Minimap`, `Settings`, `Music`, `Sound`, `Fullscreen`, and `#devToolsBtn` when visible).
  - **Bottom-right:** Tighten `.skills-cluster` on mobile landscape (`right: max(8px, env(safe-area-inset-right))`, `bottom: max(8px, env(safe-area-inset-bottom))`, `gap: 6px`; `.core-skills-row { gap: 7px; }`; `.skill-orb { width: 48px; height: 48px; }`; `.skill-hit-main { width: 68px; height: 68px; }`; `.action-skills-rack { padding: 3px 5px; gap: 5px; }`).

---

### Task 3: Wire Mobile Drawer Controller & Badge Sync (`js/ui.js`)

**Files:**
- Modify: [js/ui.js](file:///h:/My%20Drive/ragnamath/js/ui.js#L100-L215)
- Modify: [js/ui.js](file:///h:/My%20Drive/ragnamath/js/ui.js#L620-L635)
- Modify: [js/ui.js](file:///h:/My%20Drive/ragnamath/js/ui.js#L935-L1035)
- Modify: [js/ui.js](file:///h:/My%20Drive/ragnamath/js/ui.js#L1840-L1860)

**Interfaces:**
- Consumes: DOM IDs from Task 1.
- Produces: `closeMobileHudDrawers()` helper inside `StarlightUI`.

- [ ] **Step 1: Cache new elements in `cacheElements()`** (`hudTopLeft`, `hudBagToggleBtn`, `hudBagBadge`, `hudBagDrawer`, `missionPlaque`, `missionExpandBtn`, `missionExpandBadge`, `hudMenuToggleBtn`, `hudMenuDrawer`).
- [ ] **Step 2: Sync notification badges & clue prefix in `updateHud()` / `updateQuestGo()`**
  - Mirror Daily claimable state onto `#hudBagBadge`.
  - Mirror Story `canClaim` state onto `#missionExpandBadge`.
  - Wrap `"Walk to Signpost: "` in `<span class="mission-clue-prefix">Walk to Signpost: </span>` inside `#missionClueText` during clue phase.
  - Auto-close `.mission-expanded` when `battle-focus` or `boss-active` activates.
- [ ] **Step 3: Wire toggle clicks, mutual exclusion, auto-close on item click, outside `pointerdown`, and `Escape` key in `init()`**
  - Clicking `#hudBagToggleBtn` toggles `.bag-open` on `.hud-top-left` and closes Mission/Menu/Emote drawers.
  - Clicking `#missionExpandBtn` toggles `.mission-expanded` on `#missionPlaque` and closes Bag/Menu/Emote drawers.
  - Clicking `#hudMenuToggleBtn` toggles `.menu-open` on `.hud-top-right` and closes Bag/Mission/Emote drawers.
  - Clicking action buttons inside `#hudBagDrawer`, `#hudMenuDrawer` (including `#minimapToggleBtn`, `#settingsBtn`, `#devToolsBtn`), or `#clueHintBtn`/`#storyQuestBtn` closes the drawer cleanly.
- [ ] **Step 4: Run syntax & logic tests**
  Run: `node --check js/ui.js && node tests/verify_v2_logic.js`
  Expected: clean syntax and `85/85` pass.

---

### Task 4: Bump PWA Cache, Update Visual Smoke & Run Full Verification

**Files:**
- Modify: [sw.js](file:///h:/My%20Drive/ragnamath/sw.js#L1-L10)
- Modify: [tests/visual_smoke.js](file:///h:/My%20Drive/ragnamath/tests/visual_smoke.js#L365-L405)
- Modify: [HANDOFF.md](file:///h:/My%20Drive/ragnamath/HANDOFF.md#L1-L25)

- [ ] **Step 1: Bump `CACHE_NAME` in `sw.js` to `starlight-meadows-v46`**
- [ ] **Step 2: Update `tests/visual_smoke.js` for mobile compact mission pill & drawer checks**
  - On desktop (`vw > 960 && vh > 520`), keep existing `#clueHintBtn` visibility check on `hud_clue`.
  - On mobile landscape (`844×390`), assert `#missionExpandBtn`, `#hudBagToggleBtn`, `#hudMenuToggleBtn` are visible, `#missionPlaque` height is `<= 48px` when collapsed, and `#missionClueText` shows the full equation without clipping.
- [ ] **Step 3: Run full verification suite**
  - `node --check js/ui.js` and `node --check sw.js`
  - `node tests/verify_v2_logic.js`
  - `node tests/visual_smoke.js` (confirm `0 issue(s)` across `1280×720`, `844×390`, `390×844`)
  - Interactive live browser walkthrough at `844×390` verifying tapping `🎒`, `▾`, `☰`, outside-tap dismiss, and clean visual capture.
- [ ] **Step 4: Update `HANDOFF.md` and commit on `feat/mobile-hud-trim-v46`**
