# Starlight Meadows — Ragnamath

A kid-friendly vanilla HTML/CSS/JavaScript action math RPG. Players clear guided
multiplier sessions from ×1 to ×10, follow number clues between meadow zones, and
use manual HIT skip-counting to defeat monsters. Session stars also help Sparky
the sky-dragon grow through evolution stages.

## Run locally

No build step or package installation is required.

```bash
python3 -m http.server 8765
```

Then open <http://localhost:8765>. Serving over HTTP is preferred over opening
`index.html` directly so browser asset loading behaves consistently.

## Test

Requires Node.js:

```bash
node tests/verify_v2_logic.js
```

For a quick syntax check of every JavaScript file:

```bash
for file in js/*.js tests/*.js; do node --check "$file"; done
```

## Project layout

- `index.html` — page structure and modals
- `css/style.css` — game and HUD styling
- `js/assets.js` — WebP-first asset loading with format fallbacks
- `js/mathEngine.js` — sessions, problems, stars, progress, Sparky evolution
- `js/missions.js` — guided zones, clues, and mission flow
- `js/world.js` — map, camera, landmarks, and walkability
- `js/entities.js` — hero, pet, monsters, combat, and rendering
- `js/ui.js` — HUD, modals, spellbook, and victory screen
- `js/main.js` — input and game loop
- `assets/` — optimized WebP sprites and map
- `tests/` — Node logic tests

## Collaboration workflow

1. Pull the latest `main` before starting.
2. Work on a separate branch for each feature or fix.
3. Run the logic tests and syntax checks before committing.
4. Commit with a short description of the player-visible change.
5. Push the branch for review; merge only after checking the game in a browser.
6. Do not edit the same files simultaneously in two tools. Hand off through Git
   so Antigravity and Muse always start from the same committed version.

Progress is stored in the browser's `localStorage`; clearing site data resets it.
