# Minimap, Kid Skill Guides & Unrushed Combat Clarity Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the mobile landscape minimap always visible in a compact tappable size, add kid-friendly interactive skill spotlights (Hero Class Skill, HEAL, and Map Skills) plus a "My Skills" reference panel, and add an unrushed Hero Action Showcase beat with unmistakable duel skill visuals (ice crystals, web strands, orbiting stun stars, and Timing Bar buff pills).

**Architecture:** All changes stay within the existing vanilla JS module architecture (`window.Starlight*` + `index.html` + `css/style.css`) with zero build steps and zero new image files. Save schema bumps `v10 → v11` in `js/storage.js` to persist new skill spotlight flags; `js/entitiesCombat.js` and `js/entities.js` introduce `state.pendingCounterStart` to hold a crisp Hero Showcase beat before Timing Bar / Boss Skill fight-backs and freeze buff decay during the showcase; `js/uiGuide.js`, `js/uiModals.js`, and `js/ui.js` wire the spotlights, the 2-tab Hero Profile (`Heroes | My Skills`), Timing Bar buff pills, and compact always-visible mobile minimap.

**Architecture Diagram:**

```mermaid
graph TD
    subgraph "1. Minimap & HUD"
        CSS[css/style.css + index.html] --> UI[js/ui.js]
        UI --> ENT_L[js/entities.js label reserve]
    end
    subgraph "2. Skill Guides & My Skills"
        ED[js/entitiesData.js kidTip/HEAL_SKILL_INFO] --> ST[js/storage.js v10->v11]
        ST --> GUIDE[js/uiGuide.js spotlights]
        ED --> MOD[js/uiModals.js Heroes / My Skills tabs]
        GUIDE --> UI
    end
    subgraph "3. Combat Showcase & Visuals"
        ED --> CMB[js/entitiesCombat.js pendingCounterStart]
        CMB --> ENT[js/entities.js showcase tick + ice/web/stun draw]
        CMB --> COS[js/entitiesCosmetics.js auto-block shield ring]
        CMB --> UI_TB[js/ui.js #counterTimingBuff pills]
    end
```

**Tech Stack:** Vanilla HTML5, CSS3, Canvas 2D, ES6+ (`window.Starlight*` modules), Node.js (`tests/verify_v2_logic.js`, `tests/visual_smoke.js`), Service Worker (`sw.js`).

**Spec:** [2026-12-30-minimap-skill-guides-combat-clarity-design.md](file:///h:/My%20Drive/ragnamath/docs/superpowers/specs/2026-12-30-minimap-skill-guides-combat-clarity-design.md)

## Global Constraints
- Vanilla HTML/CSS/JS only, zero build step, `CORE_PRECACHE < 3 MB`, no new image assets.
- All new Canvas visuals use crisp `#4c2b1a` storybook outlines and normal `'source-over'` blending (no `'lighter'`).
- Preserve all existing v1–v10 saves, coins, gear, cards, math & spelling stats via forward migration `v10 → v11`.
- Mobile landscape (`844×390`) Hero Profile must keep all 5 hero class cards above the fold in 1 row (Locked Decision #10).
- All spotlights remain strictly silent during Co-op, active questions, Timing Bars, Boss hazards, and Start Page/Rotate Gate.
- Bump `sw.js` `CACHE_NAME` to `starlight-meadows-v55` and update `HANDOFF.md` + `AGENTS.md` Locked Decision #8.
- Develop on feature branch `feat/minimap-skill-guides-combat-clarity`; verify with `node --check`, `node tests/verify_v2_logic.js`, `node tests/visual_smoke.js` (`0 issue(s)`), and live CDP E2E at `1280×720` and `844×390`.

## Review Focus
1. **World damage / monster cancel during `pendingCounterStart`:** If a roaming or dueling monster hits the hero during the `0.55–0.72s` Hero Showcase beat, the hero takes unfair damage or loses the Timing Bar; verify `isPlayerSafeFromBump`, `hitHero`, and monster simulation freeze while `state.pendingCounterStart` is active.
2. **Buff expiration during showcase beat:** If `m.slowTimer`, `h.timingSlowTimer`, or `h.timingWideTimer` tick down during `pendingCounterStart`, Timing Bar buff pills and monster ice/web visuals desync or vanish early; verify timers pause during `pendingCounterStart` and last `>= 5.0s`.
3. **Co-op / Catch-Your-Breath / Reset cleanup:** If a player triggers Catch-Your-Breath, switches maps, or enters Co-op while `pendingCounterStart` is queued, stale timers must never fire a ghost Timing Bar; verify `state.pendingCounterStart = null` on reset/catch-breath/map-switch.
4. **Returning v10 saves vs. fresh profiles:** Returning players must NOT be spammed by `classSkill`/`heal`/already-unlocked `mapSkills` spotlights, while newly unlocked future map skills and `Replay Tour` MUST show them.
5. **Mobile landscape (`844×390`) HUD & Profile layout:** Always-visible `106×60px` minimap must not overlap `#missionPlaque`, top-right utility buttons, or combat orbs, and `#profileModal` 2-tab switch must keep all 5 hero cards in 1 row above the fold with `0 issue(s)` in `visual_smoke.js`.

---

### Task 1: Always-Visible Compact Mobile Minimap & `AGENTS.md` Update

**Files:**
- Modify: [index.html](file:///h:/My%20Drive/ragnamath/index.html) (remove `#minimapToggleBtn` from `#hudMenuDrawer`)
- Modify: [css/style.css](file:///h:/My%20Drive/ragnamath/css/style.css) (remove mobile hide rule, size `.minimap-frame` to `106px × 60px` on mobile landscape, hide only during `.math-active`)
- Modify: [js/ui.js](file:///h:/My%20Drive/ragnamath/js/ui.js) (safe cleanup of `minimapToggleBtn` references & keep minimap live)
- Modify: [AGENTS.md](file:///h:/My%20Drive/ragnamath/AGENTS.md) (update Locked Decision #8 to always-visible compact mobile minimap)
- Test: [tests/verify_v2_logic.js](file:///h:/My%20Drive/ragnamath/tests/verify_v2_logic.js) + `node tests/visual_smoke.js`

**Interfaces:**
- Consumes: `#minimapBtn`, `openBigMapModal()`, `drawMapToCanvas()`.
- Produces: Always-visible compact `#minimapBtn` (`106×60px`) on mobile landscape (`<= 960px` width or `<= 520px` height), hidden only during `.hud-layer.math-active`.

- [ ] **Step 1: Update `index.html`, `css/style.css`, `js/ui.js`, and `AGENTS.md`**
  - In `index.html`: remove `<button id="minimapToggleBtn" ...>` from `#hudMenuDrawer`.
  - In `css/style.css`: remove `.hud-top-right:not(.minimap-expanded) .minimap-frame { display: none !important; }` and `.minimap-toggle-btn` display overrides; inside the mobile landscape media query (`max-height: 520px`, `max-width: 960px`), style `.minimap-frame` as `width: 106px; height: 60px; border-width: 2.5px; outline-width: 2px; border-radius: 10px;` and `.minimap-label` as `font-size: 7.5px; padding: 1px 5px; bottom: 2px;`; hide `.minimap-frame` when `.hud-layer.math-active`.
  - In `js/ui.js`: remove the `minimap-expanded` auto-collapse on battle focus while keeping `minimapBtn` click → `openBigMapModal` intact and null-safe.
  - In `AGENTS.md`: update Locked Decision #8 to document the user-approved always-visible compact mobile landscape minimap (`106×60px`, tappable to open Big Map).
- [ ] **Step 2: Verify syntax and visual layout**
  - Run `node --check js/ui.js` and `node tests/visual_smoke.js`.
  - Expected: `0 issue(s)` across `1280×720`, `844×390`, and `390×844`, with minimap visible and unobstructed on `844×390`.
- [ ] **Step 3: Commit**
  - `git commit -m "feat(v55): always-visible compact minimap on mobile landscape"`

---

### Task 2: Save Schema `v10 → v11`, Kid-Friendly Skill Copy & "My Skills" Reference Panel

**Files:**
- Modify: [js/entitiesData.js](file:///h:/My%20Drive/ragnamath/js/entitiesData.js) (add `kidTip`, `effectTag` to `CLASS_SKILLS` & `ACTION_SKILLS`; add and export `HEAL_SKILL_INFO`)
- Modify: [js/storage.js](file:///h:/My%20Drive/ragnamath/js/storage.js) (bump `SCHEMA_VERSION = 11`, extend `guidesSeen`, add `v10 → v11` migration)
- Modify: [index.html](file:///h:/My%20Drive/ragnamath/index.html) (add 2-tab switch `🦸 Heroes | ⚡ My Skills` in `#profileModal`, `#profileSkillsPanel`, and `⚡ My Skills` shortcut button in `#spellbookModal`)
- Modify: [css/style.css](file:///h:/My%20Drive/ragnamath/css/style.css) (compact styles for `#profileModal` tabs & `#profileSkillsGrid`)
- Modify: [js/uiModals.js](file:///h:/My%20Drive/ragnamath/js/uiModals.js) (render `renderMySkillsPanel()`, wire tab switching, `"✨ Try It!"` action, and Spellbook shortcut)
- Modify: [js/ui.js](file:///h:/My%20Drive/ragnamath/js/ui.js) (cache new modal elements)
- Test: [tests/verify_v2_logic.js](file:///h:/My%20Drive/ragnamath/tests/verify_v2_logic.js)

**Interfaces:**
- Produces:
  - `StarlightEntities.HEAL_SKILL_INFO` (`{ id: 'heal', name, fullName, emoji, key: '2', effectTag, kidTip, desc }`)
  - `CLASS_SKILLS[id].kidTip`, `CLASS_SKILLS[id].effectTag`, `ACTION_SKILLS[i].kidTip`, `ACTION_SKILLS[i].effectTag`
  - `SCHEMA_VERSION === 11` with `profile.guidesSeen = { battle, album, shop, quest, classSkill, heal, mapSkills: { frost_dash, star_whirlwind, prism_beam, dragon_meteor } }`
  - `openProfileModal(initialTab)` accepting `'heroes'` (default) or `'skills'`

- [ ] **Step 1: Write failing unit tests in `tests/verify_v2_logic.js`**
  - Assert `SCHEMA_VERSION === 11`, fresh profiles have `guidesSeen.classSkill === false`, `guidesSeen.heal === false`, and all 4 `guidesSeen.mapSkills[id] === false`.
  - Assert `v10 → v11` migration for a returning save (`tutorialDone: true, unlockedMax: 3`) sets `classSkill: true, heal: true`, `mapSkills.frost_dash === true`, `mapSkills.star_whirlwind === true`, and leaves `mapSkills.prism_beam === false`, `mapSkills.dragon_meteor === false`.
  - Assert every `CLASS_SKILLS` entry, `ACTION_SKILLS` entry, and `HEAL_SKILL_INFO` defines non-empty `kidTip` and `effectTag`.
- [ ] **Step 2: Run `node tests/verify_v2_logic.js` to confirm failure**
- [ ] **Step 3: Implement `js/entitiesData.js`, `js/storage.js`, `index.html`, `css/style.css`, `js/ui.js`, and `js/uiModals.js`**
  - Export `HEAL_SKILL_INFO` from `js/entitiesData.js` and `js/entities.js`.
  - Implement `SCHEMA_VERSION = 11` sanitization & `v10 → v11` migration in `js/storage.js`.
  - Add `🦸 Heroes | ⚡ My Skills` tabs in `#profileModal` (defaulting to `Heroes` so 5 hero cards stay in 1 row above the fold at `844×390`), render all unlocked + locked skills with emoji, kid-friendly tip, effect badge, and `"✨ Try It!"` button (fires real skill via `onUseClassSkill` / `onUseActionSkill` / `onHealSkill` after closing modal, or shows `⏳ Recharging...` on cooldown, or disabled during active math/counter).
  - Add `⚡ My Skills` button in `#spellbookModal` header/footer calling `openProfileModal('skills')`.
- [ ] **Step 4: Run `node --check` and `node tests/verify_v2_logic.js`**
  - Expected: All tests pass.
- [ ] **Step 5: Commit**
  - `git commit -m "feat(v55): schema v11 skill guide flags, kid-friendly skill copy & My Skills tab"`

---

### Task 3: Interactive Skill Spotlights (Class Skill, HEAL & Map Skills)

**Files:**
- Modify: [js/uiGuide.js](file:///h:/My%20Drive/ragnamath/js/uiGuide.js) (extend `GUIDE_KEYS`, add `heal`, `classSkill`, and per-map-skill `mapSkill` spotlight resolvers + event handlers)
- Modify: [js/main.js](file:///h:/My%20Drive/ragnamath/js/main.js) (notify guide on `class_skill_used`, `heal_used`, `map_skill_used`)
- Modify: [js/ui.js](file:///h:/My%20Drive/ragnamath/js/ui.js) (ensure closing `#skillUnlockOverlay` immediately refreshes guide so the newly unlocked Map Skill orb spotlights cleanly)
- Test: [tests/verify_v2_logic.js](file:///h:/My%20Drive/ragnamath/tests/verify_v2_logic.js)

**Interfaces:**
- Consumes: `profile.guidesSeen.{classSkill, heal, mapSkills}`, `CLASS_SKILLS`, `ACTION_SKILLS`, `HEAL_SKILL_INFO`.
- Produces: Guide events `'class_skill_used'`, `'heal_used'`, `'map_skill_used'` (with `skillId` payload) handled by `notifyGuideEvent(eventName, payload)`.

- [ ] **Step 1: Write failing unit tests in `tests/verify_v2_logic.js`**
  - Verify `getGuidesSeen()` / `resetAllGuides()` include `classSkill`, `heal`, and `mapSkills`.
  - Verify `notifyGuideEvent('class_skill_used')`, `notifyGuideEvent('heal_used')`, and `notifyGuideEvent('map_skill_used', { skillId: 'frost_dash' })` persist the exact flags without disturbing other flags.
- [ ] **Step 2: Run `node tests/verify_v2_logic.js` to confirm failure**
- [ ] **Step 3: Implement skill spotlights in `js/uiGuide.js`, `js/main.js`, and `js/ui.js`**
  - In `js/uiGuide.js`:
    - Strictly gate `heal`, `classSkill`, and `mapSkill` behind `guides.battle === true` and non-Co-op / non-math / non-counter / non-Boss-hazard.
    - Priority: `battle` → `heal` (when `h.hp < h.maxHp * 0.75`) → `classSkill` (when `class_skill` cooldown `<= 0.05`) → `mapSkill` (first unlocked map skill with `!guides.mapSkills[id]` and cooldown `<= 0.05`) → `album` → `shop` → `quest`.
    - Use each skill's exact emoji, `fullName`, and `kidTip` in the spotlight bubble (`"Tap here to try it!"`).
    - Wire `Skip` / `✕` to dismiss the current skill spotlight cleanly without nag-looping.
  - In `js/main.js`: call `UI.notifyGuideEvent('class_skill_used')`, `UI.notifyGuideEvent('heal_used')`, and `UI.notifyGuideEvent('map_skill_used', { skillId })` when those actions execute.
- [ ] **Step 4: Run `node --check` and `node tests/verify_v2_logic.js`**
  - Expected: All tests pass.
- [ ] **Step 5: Commit**
  - `git commit -m "feat(v55): interactive Try-It spotlights for Class Skill, HEAL & Map Skills"`

---

### Task 4: Unrushed Hero Showcase Beat, Clearer Skill Durations & Duel Visuals

**Files:**
- Modify: [js/entitiesData.js](file:///h:/My%20Drive/ragnamath/js/entitiesData.js) (`HERO_ATTACK_POSE_DURATION = 0.72`)
- Modify: [js/entitiesCombat.js](file:///h:/My%20Drive/ragnamath/js/entitiesCombat.js) (queue `state.pendingCounterStart` for `0.55s` normal / `0.72s` skill before `startCounterTiming` and Boss `'skill'` rounds; `leadInSec = 0.42` when from showcase; add brief mini impact slow-motion `0.48×` for `0.38–0.45s` on Hero strike/skill impact, Nice Block parry, and missed-block Monster strike without overriding Final Boss `0.24× / 1.15s` KO slow-mo; extend skill VFX lifetimes to `0.85–0.98s`; bump `m.slowTimer = 5.0`, `m.slowKind = 'frost' | 'web'`, `h.timingSlowTimer = 5.5`, `h.timingWideTimer = 5.5`, `Prism Beam` stun `2.6s`, AoE stun `1.8s`; always show `Star Volley` rising heal star; export `tickPendingCounterStart`)
- Modify: [js/entities.js](file:///h:/My%20Drive/ragnamath/js/entities.js) (tick `state.pendingCounterStart`, freeze monsters + world damage + buff decay during showcase, clear on reset/catch-breath/map-switch, draw storybook ice crystals / pink silk web + `❄️`/`🕸️` badge on `m.slowTimer > 0`, draw orbiting golden dizzy stars + `💫 STUNNED!` badge on `m.stunTimer > 0`)
- Modify: [js/entitiesCosmetics.js](file:///h:/My%20Drive/ragnamath/js/entitiesCosmetics.js) (draw persistent golden barrier ring around Hero while `h.autoBlockCharges > 0`)
- Modify: [index.html](file:///h:/My%20Drive/ragnamath/index.html), [css/style.css](file:///h:/My%20Drive/ragnamath/css/style.css), [js/ui.js](file:///h:/My%20Drive/ragnamath/js/ui.js) (add `#counterTimingBuff` pill row & `.buff-slow` / `.buff-wide` / `.buff-autoblock` visual states on `#counterTimingHud`)
- Test: [tests/verify_v2_logic.js](file:///h:/My%20Drive/ragnamath/tests/verify_v2_logic.js)

**Interfaces:**
- Produces:
  - `state.pendingCounterStart`: `{ kind: 'counter' | 'boss_skill', monsterId, isBoss, timer, maxTimer, bossRoundOpts? } | null`
  - `m.slowKind`: `'frost' | 'web' | null`
  - `startCounterTiming(state, m, { isBoss, fromShowcase })` (`leadInSec = fromShowcase ? 0.42 : 0.65`)
  - `#counterTimingBuff` element inside `#counterTimingHud`

- [ ] **Step 1: Write failing unit tests in `tests/verify_v2_logic.js`**
  - Verify `applyChargedHit` on a regular monster queues `state.pendingCounterStart` (`0.55s` normal hit, `0.72s` skill hit) with `state.counterTiming === null` initially.
  - Verify while `state.pendingCounterStart` is active: `isPlayerSafeFromBump(state)` is `true`, `hitHero` is blocked, and `m.slowTimer` / `h.timingSlowTimer` / `h.timingWideTimer` do not decay.
  - Verify ticking simulation past `pendingCounterStart.timer` launches `state.counterTiming` with `leadInTimer === 0.42` and clears `state.pendingCounterStart`.
  - Verify `frost_dash` sets `m.slowTimer >= 5.0`, `m.slowKind === 'frost'`, `h.timingSlowTimer >= 5.5`; `silk_trap` sets `m.slowKind === 'web'`; `prism_beam` sets `m.stunTimer >= 2.6`.
  - Verify Catch-Your-Breath / map switch clears `state.pendingCounterStart = null`.
- [ ] **Step 2: Run `node tests/verify_v2_logic.js` to confirm failure**
- [ ] **Step 3: Implement showcase beat, extended durations, Canvas status visuals, and Timing Bar buff pills**
  - Update `js/entitiesData.js`, `js/entitiesCombat.js`, `js/entities.js`, `js/entitiesCosmetics.js`, `index.html`, `css/style.css`, and `js/ui.js` per the spec.
- [ ] **Step 4: Run `node --check` and `node tests/verify_v2_logic.js`**
  - Expected: All tests pass.
- [ ] **Step 5: Commit**
  - `git commit -m "feat(v55): Hero action showcase beat, clearer skill durations & duel buff visuals"`

---

### Task 5: PWA Cache Bump, Full Verification & Live Browser E2E Walkthrough

**Files:**
- Modify: [sw.js](file:///h:/My%20Drive/ragnamath/sw.js) (bump `CACHE_NAME` to `starlight-meadows-v55`)
- Modify: [HANDOFF.md](file:///h:/My%20Drive/ragnamath/HANDOFF.md) (update top summary header and v55 notes)

- [ ] **Step 1: Bump `sw.js` to `starlight-meadows-v55`**
- [ ] **Step 2: Run full test suite**
  - `node --check` on all modified `js/*.js` + `sw.js`
  - `node tests/verify_v2_logic.js`
  - `node tests/visual_smoke.js` (`0 issue(s)` across `1280×720`, `844×390`, `390×844`)
- [ ] **Step 3: Run live interactive CDP E2E walkthrough (`1280×720` and `844×390`)**
  - Verify compact minimap always visible on `844×390` and tapping opens Big Map.
  - Verify Hero Profile `Heroes | My Skills` tabs (5 hero cards in 1 row above the fold on `844×390`) + `"✨ Try It!"` fires skill + Spellbook shortcut works.
  - Verify Class Skill / HEAL / Map Skill spotlights appear & complete cleanly.
  - Verify Hero Showcase beat plays before Timing Bar appears, and capture mid-action screenshots showing ice crystals + `"❄️ FROST SLOW!"`, orbiting stun stars, `"✨ WIDE GOLD!"`, and `"🛡️ AUTO-BLOCK READY!"` with `0` console errors.
- [ ] **Step 4: Update `HANDOFF.md` and commit**
  - `git commit -m "chore(v55): bump sw cache and update HANDOFF.md"`
