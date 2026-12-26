# Phase 2 Save Versioning & Export/Import — Design Spec

**Date:** 2026-12-26  
**Branch:** `feat/phase2-save-versioning`  
**Roadmap Item:** Phase 2 — Save versioning + export/import (foundation for Monster Card Album, Coin Shop, and Daily Quest)

## Intent & Why
Today, progress is split across two separate unversioned `localStorage` keys in `js/mathEngine.js` (`starlight_math_mastery_v1` and `starlight_session_progress_v2`), while hero `coins`, `starCards`, `level`, and `xp` exist only in memory and vanish on reload. Phase 2 features (Coin Shop cosmetics, Monster Card Album, Daily Quest + streak) require persistent coins and a single schema-versioned save envelope so future additions migrate safely and parents can back up or transfer Eeson's progress between devices.

## Goals, Non-Goals & Anti-Goals
- **Goals:**
  - Single versioned `localStorage` save envelope (`starlight_save_v1`, `schemaVersion: 1`) with a forward migration runner.
  - Seamless one-time auto-migration from legacy `starlight_math_mastery_v1` and `starlight_session_progress_v2` keys so existing players lose nothing.
  - Persist hero stats (`level`, `xp`, `xpNext`, `coins`, `starCards`), math mastery/sessions, and initialized Phase 2 sections (`collection`, `shop`, `daily`).
  - Export & Import inside Settings (`#settingsModal`) supporting **both `.json` file download/upload and copy-paste text code**.
  - Two-tap confirmation on `Reset Progress & Stars` so young kids cannot wipe progress with a single accidental tap.
- **Non-Goals:** Cloud sync, user accounts, encryption/anti-cheat obfuscation, or implementing Album/Shop/Daily UI yet.
- **Anti-Goals:** Corrupting or overwriting a valid save when importing bad/future-version data; breaking existing unit tests or requiring a build step.

## Constraints
- Vanilla HTML/CSS/JS, zero build step, zero external dependencies.
- Keep initial asset load `<2MB` (no new images needed).
- Kid-friendly & non-punishing: invalid import or storage quota failure must degrade gracefully with friendly feedback and never crash gameplay.
- Offline/PWA-safe (`localStorage` access wrapped in `try/catch`).

## Approaches Considered
1. **Dedicated `js/storage.js` (`window.StarlightStorage`) owning a single versioned key** *(Selected)* — Keeps persistence, migrations, sanitization, and export/import in one focused module loaded before `js/mathEngine.js`. Upcoming Phase 2/4 modules (`collection`, `shop`, `daily`, parent report) plug into `StarlightStorage.updateSection(...)` without fragmenting `localStorage`.
2. **Extend `js/mathEngine.js` with hero/shop/export logic** *(Rejected)* — Couples unrelated domains (coins, cosmetics, daily streaks, file I/O) into the math engine and makes future Phase 2/4 modules harder to isolate.
3. **Keep separate `localStorage` keys per feature and bundle them only on export** *(Rejected)* — Makes cross-feature migrations and atomic import/reset error-prone.

## Decisions Made
- **Storage key & version:** `starlight_save_v1` with `schemaVersion: 1`, `updatedAt` ISO timestamp, and `hero`, `math`, `collection`, `shop`, `daily` sections.
- **Legacy migration:** If `starlight_save_v1` is absent on load, read `starlight_math_mastery_v1` + `starlight_session_progress_v2`, migrate into v1, and persist. On explicit `resetSave()`, clear both `starlight_save_v1` and legacy keys so reloading cannot resurrect wiped data.
- **Import safety:** Reject invalid JSON, non-Starlight payloads, or `schemaVersion > 1` with a clear friendly message without touching the active save.
- **Transfer UX (user-selected):** Both `.json` file download/upload AND copy-paste text box inside `#settingsModal`, plus two-tap confirm on Reset (auto-reverts after 4s or when closing Settings).

## Left to the Builder
- Exact CSS layout polish for the Settings backup/transfer controls on desktop (`1280×720`) and phone landscape (`844×390`).
- Exact helper decomposition inside `js/storage.js` (migration table, field clamping/sanitization, clipboard fallback).
