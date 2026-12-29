# Mobile Landscape HUD Trim — Short Design

## Intent & Why
On phone landscape screens (`844×390` and similar), the current HUD covers too much of the playfield: the 3-row top-center mission box overlaps the hero's head near the upper map, the top-left corner stacks 3 layers deep, and the top-right shows 7 buttons plus Dev Lab. Trimming the mobile HUD opens up ~55% more upper screen space while keeping every core action 1–2 taps away and leaving desktop (`1280×720`) untouched.

## Goals, Non-Goals & Constraints
- **Goals:**
  - Open up the top-center, top-left, top-right, and bottom-right edges on phone landscape (`max-height: 520px` or `max-width: 960px`).
  - Keep the math clue, `GO`, hero switcher, coins, maps, book, and combat skills immediately visible and comfortable to tap.
  - Keep every tucked item (Stars, Monster Album, Daily Quest, Gear Bonus, Minimap toggle, Settings, Music, Sound, Fullscreen, Dev Lab, Stage dots, Fever, Hint, Story) 1 tap away inside clean wooden drawers that close when tapping outside or opening another drawer.
- **Non-Goals:**
  - No changes to desktop (`1280×720`) layout or portrait rotate gate (`390×844`).
  - No changes to gameplay logic, math engine, save schema, or combat button behavior.
- **Constraints:**
  - Preserve hero portrait & profile switcher visibility on mobile landscape.
  - Preserve minimap collapsed by default on mobile landscape.
  - Preserve zero-clutter battle focus / Boss HUD behavior.
  - Zero console errors and `0 issue(s)` in `tests/visual_smoke.js` across `1280×720`, `844×390`, and `390×844`.

## Approaches Considered
1. **Option A (Slim Top Strip + Corner Drawers):** Short 2-line mission bar + top-left `🎒` Bag drawer + top-right `☰` Menu drawer + tighter bottom-right orbs.
2. **Option B (Ultra-Clean Explorer):** Single-pill top mission bar (`▾` expand) + corner drawers + shrunk/faded bottom-right skills while exploring.
3. **Option C (Gentle Trim):** Keep all buttons visible with tighter spacing and shorter labels.
- **Chosen Hybrid (User Selection):** **Option A + Option B's single-pill mission bar** — maximum breathing room above the hero's head, tidy corner drawers, and steady full-clarity bottom-right combat buttons.

## Design Summary (Mobile Landscape Only)
1. **Top-Center Mission Pill (Option B style):**
   - Collapses to a single slim floating pill showing the math clue (e.g., `🧭 2 × 7 = ?`), compact green `➡️ GO`, and an expand toggle (`▾`, showing a red `!` dot when a Story reward/step is ready).
   - Tapping `▾` pops open a compact drawer right below with stage dots (`1 2 3 4 👑`), Fever (`★ 0/3`), `💡 HINT`, and `📜 STORY`.
2. **Top-Left Hero & Bag (Option A style):**
   - Slimmer hero card (hiding the thin MP bar on phones; portrait, level, hero name, map/table pill, and HP bar stay visible and clickable).
   - Single row below with **Coins (`🪙`)** and **🎒 Bag (`▾`)** (with a red `!` dot when Daily Quest is ready to claim). Tapping `🎒` opens a wooden drawer with Stars, Monster Album, Daily Quest, and active Gear Bonus.
3. **Top-Right Buttons & Menu (Option A style):**
   - Keeps **🗺️ Maps**, **🦉 Book**, and **☰ Menu** in one tight row.
   - Tapping `☰` opens a wooden drawer containing Minimap toggle, Settings, Music, Sound, Fullscreen, and Dev Lab (when Dev Mode is enabled).
4. **Bottom-Right Skills (Option A style):**
   - Steady, always-clear combat orbs (`SMASH`, `HEAL`, `HIT!`, plus unlocked biome skills) scaled ~12–15% tighter and tucked closer to the bottom-right corner.
5. **Mutual Exclusion & Outside-Tap Dismiss:**
   - Opening any mobile HUD drawer (`🎒`, `▾`, or `☰`) closes the other two; tapping anywhere on the game canvas or pressing `Escape` closes open drawers.

## Left to the Builder
- Exact CSS spacing/sizing tokens, z-index layering above the canvas and below modals, touch-target ergonomics (`>= 30px`), and `sw.js` cache bump (`starlight-meadows-v46`).
