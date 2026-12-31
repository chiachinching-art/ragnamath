# Consistent Panel-Close Guides & Per-Hero Full Skill Demos Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ensure every modal-opening guide teaches kids where to close the panel (`✕`), and upgrade the Hero Class Skill (`Q`) guide so every hero class runs a one-time full live-battle operation demo (including when switching to a new hero).

**Architecture:** Save schema bumps `v14 → v15` in `js/storage.js` to track per-hero `guidesSeen.classSkills` (`knight`, `silk_ranger`, `astral_mystic`, `sunstone_artificer`, `jade_brawler`). `js/uiGuide.js` adds `close_profile` after pinning a sticker, requires a live charged monster for all 5 heroes' first-time Class Skill guide, tracks an in-memory `activeClassSkillDemo` through the live counter-block follow-up, and exposes `isClassSkillDemoActive()` so `js/entitiesCombat.js` guarantees a 100% counter-swing for the 4 block-modifying heroes (`knight`, `silk_ranger`, `astral_mystic`, `jade_brawler`) during their demo.

**Architecture Diagram:**

```mermaid
flowchart TD
    S["js/storage.js (Schema v15)\nguidesSeen.classSkills[heroId]"] --> G["js/uiGuide.js\nPer-hero Class Skill Demo\n+ close_profile on Pin Sticker"]
    G -->|"isClassSkillDemoActive(heroId)"| C["js/entitiesCombat.js\ngetCounterBlockChance -> 1.0\nfor knight/silk/astral/jade demo"]
    C -->|"counterTiming + autoBlock/slow/wide"| G
    G -->|"skill_class_demo_watch / block"| UI["Spotlight Guide + Toasts"]
```

**Tech Stack:** Vanilla HTML/CSS/JS (`window.Starlight*`), Service Worker (`sw.js` → `starlight-meadows-v77`), Node logic tests (`tests/verify_v2_logic.js`), Headless Edge visual smoke (`tests/visual_smoke.js`).

**Spec:** [2026-12-31-guide-panel-close-and-per-hero-skill-demos-design.md](file:///h:/My%20Drive/ragnamath/docs/superpowers/specs/2026-12-31-guide-panel-close-and-per-hero-skill-demos-design.md)

## Global Constraints
- Vanilla JS (`window.Starlight*`), zero build step, `sw.js` `CORE_PRECACHE < 3 MB`, bump `CACHE_NAME` to `starlight-meadows-v77`.
- Preserve all existing v1–v14 saves via forward migration `v14 → v15` in `js/storage.js`.
- Every modified JS file + `sw.js` must pass `node --check`, `node tests/verify_v2_logic.js`, and `node tests/visual_smoke.js` (`0 issue(s)` across `1280×720`, `844×390`, `390×844`).
- British English copy (`armour`, `centre`, `favourite`), kid-friendly wording, zero punishment.

## Review Focus
1. **Returning v14 player migration:** A returning player with `guidesSeen.classSkill: true` on `knight` must NOT be nagged again on `knight`, but switching to `silk_ranger` MUST trigger Silk Ranger's full skill demo once.
2. **Hero switch or Skip mid-demo:** Switching heroes, pressing `Skip`, or pressing `Skip All` while `activeClassSkillDemo` is waiting for the counter-block must cleanly clear `activeClassSkillDemo` and mark that hero's demo seen without locking combat or blocking world input.
3. **Star Knight Auto-Block non-blocking:** During Star Knight's `skill_class_demo_block` beat, the counter timing bar MUST keep sweeping live (`isSpotlightBlockingWorld() === false`) so `ct.autoBlock` automatically triggers at `sweetMid` without freezing!
4. **Hero Profile close step after Pin Sticker:** Pinning a sticker during the Sticker 3/3 guide must highlight `#closeProfileBtn` (`close_profile`) and clear cleanly when Hero Profile is closed or `Skip` is tapped.
5. **Monster KO before counter or Sunstone Artificer full HP:** If a monster is defeated before a counter starts (or Sunstone Artificer casts Star Volley at full HP), the demo completes gracefully with a clear celebratory toast and never lingers into the next fight.

---

### Task 1: Save Schema `v14 → v15` Per-Hero `guidesSeen.classSkills`

**Files:**
- Modify: [js/storage.js](file:///h:/My%20Drive/ragnamath/js/storage.js#L12-L15), [js/storage.js](file:///h:/My%20Drive/ragnamath/js/storage.js#L130-L150), [js/storage.js](file:///h:/My%20Drive/ragnamath/js/storage.js#L515-L550), [js/storage.js](file:///h:/My%20Drive/ragnamath/js/storage.js#L760-L790)
- Test: [tests/verify_v2_logic.js](file:///h:/My%20Drive/ragnamath/tests/verify_v2_logic.js)

**Interfaces:**
- Produces: `save.profile.guidesSeen.classSkills` = `{ knight: bool, silk_ranger: bool, astral_mystic: bool, sunstone_artificer: bool, jade_brawler: bool }` with `SCHEMA_VERSION = 15`.

- [ ] **Step 1: Update `SCHEMA_VERSION` to `15`, default `guidesSeen.classSkills`, `sanitizeSave`, and `MIGRATIONS[14]` in `js/storage.js`**
  - Default save: `classSkills: { knight: false, silk_ranger: false, astral_mystic: false, sunstone_artificer: false, jade_brawler: false }`.
  - `sanitizeSave`: normalize `raw.profile.guidesSeen.classSkills` for all 5 `HERO_CLASSES`; if `raw.profile.guidesSeen.classSkills` is missing and legacy `raw.profile.guidesSeen.classSkill` is `true`, set `normClassSkills[base.profile.heroClass] = true` (leaving other heroes `false`). Keep `classSkill` synced as `!!normClassSkills[base.profile.heroClass] || !!raw.profile.guidesSeen.classSkill`.
  - `MIGRATIONS[14]`: bump `schemaVersion: 15`, preserve existing `guidesSeen` and seed `classSkills` with `[heroClass]: !!prevSeen.classSkill` (other 4 heroes `false`).
  - Update existing v14 schema assertions in `tests/verify_v2_logic.js` if any hardcode `schemaVersion === 14`.

- [ ] **Step 2: Verify syntax & existing tests**
  - Run: `node --check js/storage.js`

---

### Task 2: Panel-Close Guide for Hero Profile + Per-Hero Full Skill Demo Flow

**Files:**
- Modify: [js/uiGuide.js](file:///h:/My%20Drive/ragnamath/js/uiGuide.js)
- Modify: [js/entitiesCombat.js](file:///h:/My%20Drive/ragnamath/js/entitiesCombat.js#L1216-L1230), [js/entitiesCombat.js](file:///h:/My%20Drive/ragnamath/js/entitiesCombat.js#L1550-L1665)
- Modify: [js/ui.js](file:///h:/My%20Drive/ragnamath/js/ui.js#L533-L546)
- Modify: [js/main.js](file:///h:/My%20Drive/ragnamath/js/main.js#L480-L490)

**Interfaces:**
- Produces on `window.StarlightUI` (via `js/uiGuide.js` → `js/ui.js`):
  - `isClassSkillDemoActive()` → returns `{ heroClassId, stage }` or `null`
  - `notifyGuideEvent('class_skill_used', { heroClassId, counterStarted, healedAmount, fullHp })`
  - `notifyGuideEvent('class_skill_demo_resolved', { heroClassId, autoBlocked, outcome })`
  - `notifyGuideEvent('profile_closed')`
- Consumes in `js/entitiesCombat.js`:
  - `getCounterBlockChance(state, m, opts)` returns `1` when `StarlightUI.isClassSkillDemoActive()` is active for `knight`, `silk_ranger`, `astral_mystic`, or `jade_brawler`.
  - `resolveCounterTiming(state, outcome)` notifies `StarlightUI.notifyGuideEvent('class_skill_demo_resolved', { heroClassId, autoBlocked, outcome })` so the demo finishes cleanly with a celebratory hero-specific toast.

- [ ] **Step 1: Add `close_profile` spotlight & `profile_closed` event in `js/uiGuide.js` & `js/uiModals.js`**
  - Add `profile: { open: profileOpen, el: els.closeProfileBtn }` to `closeMap` in `js/uiGuide.js`.
  - In `notifyGuideEvent('sticker_pinned')`: when `pendingStickerPin` was active (or `activeGuide === 'sticker'`), set `pendingCloseGuide = { modal: 'profile', guide: 'sticker', badge: '📌 STICKER PINNED!', text: 'Awesome! Tap ✕ to close Hero Profile!', sub: 'Your favourite sticker is now pinned on your Start Page!' }`.
  - Handle `profile_closed` in `notifyGuideEvent` to clear `pendingCloseGuide` if `modal === 'profile'`.
  - Call `notifyGuideEvent('profile_closed')` when closing `#profileModal` in `js/uiModals.js` (or `closeAllOverlays` guard matching `closeShopModal`/`closeAlbumModal`).

- [ ] **Step 2: Upgrade Class Skill guide to per-hero full live-battle demo in `js/uiGuide.js`**
  - Track `guidesSeen.classSkills` per hero in `getGuidesSeen()`, `markGuideSeen('classSkill', { heroClassId })`, and `skipAllGuides()`.
  - Require `!!charged` for ALL 5 heroes (including `knight`) so every hero's skill is demonstrated on a live charged monster.
  - When `skill_class` spotlight is active and the player casts their Class Skill (`notifyGuideEvent('class_skill_used', payload)`):
    - Mark that hero's `classSkills[heroClassId] = true`.
    - For `sunstone_artificer`: show celebratory toast explaining both halves (`🌟 Star Volley! 3 golden sun-rockets + ${healedAmount > 0 ? `+${healedAmount} HP healed!` : 'Full hearts warm glow!'}`) and complete immediately.
    - For `knight`, `silk_ranger`, `astral_mystic`, `jade_brawler`: if `counterStarted` is true, set `activeClassSkillDemo = { heroClassId, stage: 'counter' }` so the spotlight stays active during the counter-block beat (`skill_class_demo_block`):
      - `knight`: badge `🛡️ STAR GUARD · AUTO-BLOCK!`, text `Watch your golden shield AUTO-BLOCK!`, sub `No tap needed — your shield blocks the swing & pops +1 bonus coin!` (spotlight on `#hitActionBtn`, `nodim: true`, `isSpotlightBlockingWorld() === false` so the timing bar sweeps live into auto-block!).
      - `silk_ranger`: badge `🕸️ SILK TRAP · SLOW BAR!`, text `See how slow it is? Tap BLOCK! in GOLD!`, sub `Silk Trap tangled the monster's feet to slow the bar way down!`
      - `astral_mystic`: badge `🌀 PORTAL NOVA · WIDE GOLD!`, text `Huge slow GOLD zone! Tap BLOCK!`, sub `Portal Nova widened & slowed the gold zone for an easy block!`
      - `jade_brawler`: badge `💥 TITAN SMASH · DIZZY!`, text `Monster is dizzy! Tap BLOCK! in GOLD!`, sub `Titan Smash gives you a wide gold zone + bonus coins!`
    - Keep `isSpotlightBlockingWorld()` returning `false` for `skill_class_demo_block`, and allow `Space`/`Enter`/`1` in `isKeyAllowedDuringSpotlight()` (and timing-bar tap on dim click) for `skill_class_demo_block`.
    - Clear `activeClassSkillDemo` cleanly on `class_skill_demo_resolved` (showing a short hero-specific celebration toast), `skipActiveGuide()`, `skipAllGuides()`, `resetGuideSession()`, or whenever `!activeCounter && !state.pendingCounterStart && !state.pendingBlockFinisher` (safety net so a KO'd monster never leaves stale demo state).

- [ ] **Step 3: Wire `isClassSkillDemoActive()` into `js/entitiesCombat.js`, `js/ui.js`, and `js/main.js`**
  - In `js/entitiesCombat.js`:
    - `getCounterBlockChance`: return `1` when `StarlightUI.isClassSkillDemoActive && StarlightUI.isClassSkillDemoActive()` is truthy for `knight`, `silk_ranger`, `astral_mystic`, or `jade_brawler` (both before casting while `skill_class` is spotlighted on a charged monster, and during `performClassSkill`!).
    - In `performClassSkill` for `sunstone_artificer`: include `healedAmount: actualVolleyHeal` in the returned object.
    - In `resolveCounterTiming`: call `StarlightUI.notifyGuideEvent('class_skill_demo_resolved', { heroClassId: hc.id, autoBlocked: !!ct.autoBlock, outcome })`.
  - In `js/main.js`: pass `{ heroClassId: hc.id, counterStarted: !!res.counterStarted, healedAmount: res.healedAmount || 0 }` to `UI.notifyGuideEvent('class_skill_used', ...)`.
  - Bump `CACHE_NAME` in `sw.js` to `starlight-meadows-v77`.

---

### Task 3: Regression Tests, Full Verification & Handoff

**Files:**
- Modify: [tests/verify_v2_logic.js](file:///h:/My%20Drive/ragnamath/tests/verify_v2_logic.js)
- Modify: [HANDOFF.md](file:///h:/My%20Drive/ragnamath/HANDOFF.md)

- [ ] **Step 1: Add comprehensive `v77` regression test in `tests/verify_v2_logic.js`**
  - Verify `v14 → v15` migration: returning player with `guidesSeen.classSkill: true` on `knight` migrates to `classSkills.knight === true` and `classSkills.silk_ranger === false`.
  - Verify `sticker_pinned` → `close_profile` spotlight on `#closeProfileBtn` → clears on `profile_closed`.
  - Verify Star Knight Class Skill guide waits for a charged monster (does NOT fire in empty field), guarantees counter-swing (`getCounterBlockChance === 1`), shows `skill_class_demo_block` with `isSpotlightBlockingWorld() === false`, and completes cleanly on `class_skill_demo_resolved`.
  - Verify switching to Silk Ranger triggers Silk Ranger's Class Skill demo once, shows `skill_class_demo_block` with slow-bar copy, and does NOT repeat for Silk Ranger after completion.
  - Verify Sunstone Artificer completes cleanly with full-HP or healed-HP callout and no dangling demo state.

- [ ] **Step 2: Run all checks**
  - `node --check` on `js/storage.js`, `js/uiGuide.js`, `js/entitiesCombat.js`, `js/ui.js`, `js/uiModals.js`, `js/main.js`, `sw.js`
  - `node tests/verify_v2_logic.js` (`122 passed, 0 failed`)
  - `node tests/visual_smoke.js` (`34 screenshots captured, 0 issue(s)`)

- [ ] **Step 3: Update `HANDOFF.md`, commit on feature branch, merge to `main`, and push**
