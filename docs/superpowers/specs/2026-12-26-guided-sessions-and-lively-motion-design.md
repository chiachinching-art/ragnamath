# Starlight Meadows v2 Design: Guided Multiplier Sessions, Numbered Zones & Lively Movement

**Date:** 2026-12-26  
**Scope:** Project milestone (builds on v1 Windmill Meadow vanilla HTML5 Canvas Action Math RPG)

---

## 1. Intent & Why

Playtesting v1 revealed three core gaps:
1. **The world felt too small and static at `1.06×` desktop zoom:** the entire 16:9 meadow and every monster were visible at once, turning combat into an aimless free-for-all instead of an adventure.
2. **Math learning needed structured session-by-session mastery:** mixing random tables immediately is less focused than letting a child spend Session 1 mastering **`×1`**, Session 2 mastering **`×2`**, Session 3 mastering **`×3`**, and so on up to **`×10`**.
3. **Character movement felt stiff:** the single-pose Hero PNG only bobbed slightly while sliding across the ground.

**Success looks like:**
- Kids pick a **Multiplier Session** (starting with **Session 1: `×1` Mirror Meadow**, unlocking **`×2`**, **`×3`**, … **`×10`** as they finish missions—with an optional parent/teacher toggle or free-select so any session can also be previewed).
- The camera zooms into the high-res `2688×1512` Windmill Meadow (`~1.95×` desktop / `~2.15×` phone) with scaled-down characters so the meadow feels ~3× larger to explore.
- Instead of random wandering, each session is a **5-stage guided mission** across **6 numbered meadow zones** marked by wooden number signposts and glowing magic circles. Clearing a zone's monster squad reveals a **Path Clue** (e.g., `1 × 4 = ?`), whose answer tells the child **which numbered zone** to find next.
- If a child walks to the **wrong numbered zone**, **Owl Sage** swoops in at the signpost with a glowing barrier and live **Visual Hint** to guide them gently—never punishing them—until they follow the right order and defeat the session's final Boss squad.
- Moving and fighting feel energetic and tactile: multi-frame Hero run cycle + squash-and-stretch hops, footstep dust puffs, sprint/cape trails, snappy turn-squish, and combat wind-up/follow-through across all creatures.

**Non-goals & Anti-goals:**
- No build step or framework migration—remains pure static HTML/CSS/JS running directly in any browser.
- No punishing failure loops (wrong zone or wrong math answer never kills the player or resets mission progress).
- No blurry upscaling (existing map is `2688×1512`, so `~2.0×` zoom stays sharp at native desktop resolution).

---

## 2. Approaches Considered

1. **Zoomed-In Scrolling Windmill Meadow + Session Campaign + Multi-Frame Hero Run (Chosen)**
   - Uses the existing `2688×1512` painted map at `~1.95×` zoom with `~0.76×` sprite sizing for ~3× larger exploration feel, smooth camera look-ahead, and 6 distinct numbered clearings.
   - Adds a Session Campaign Selector (**Session 1: `×1`** through **Session 10: `×10`**) where each session customizes the zone numbers, clues, monster waves, lighting mood tint, and Boss. (Individual rule drills remain inside Owl Sage's Spellbook `BOOK`.)
   - Generates a matching multi-frame Hero run-cycle sprite sheet (`hero_swordsman_run.png`) combined with rich procedural motion (dust puffs, squash-stretch, dash trails, wind-up).
   - *Why chosen:* Zero terrain seam artifacts, immediate 3× exploration scale, crisp native resolution, and reusable architecture when new painted biome maps are added later.

2. **Seamless 2× Wider Stitched Panoramic Meadow**
   - Generate a painted expansion stitched onto Windmill Meadow.
   - *Trade-off:* Higher risk of visible terrain seams, double texture memory, and extra polygon calibration before validating the new mission loop.

3. **Connected Multi-Room Trail Maps**
   - Separate screen per numbered zone connected by portals.
   - *Trade-off:* Breaks the joy of scanning one continuous meadow to locate numbered signposts and route between them.

---

## 3. Core System Design

### 3.1 Bigger Scrolling Meadow & 6 Numbered Zones (`js/world.js`)
- **Camera Zoom & Look-Ahead:**
  - Desktop zoom `~1.95×` (mobile/compact `~2.15×`), smoothly interpolating toward the Hero with subtle velocity look-ahead (`+0.035` normalized units in movement direction) so kids always see ahead along the trail.
  - Sprite base sizes scaled cleanly (~`72px` Hero, `50px` Sparky, `56–68px` field monsters, `118px` Boss) so trails, bridges, and clearings feel spacious.
- **6 Meadow Zone Anchors (Spacious Walkable Clearings with Wooden Signposts & Magic Rings):**
  - `A`: **South Crossroads Clearing** `(0.44, 0.72)` — Mission Start Zone (always Stage 1!)
  - `B`: **Mushroom Hollow** `(0.21, 0.50)` — Above the Giant Bounce Mushroom
  - `C`: **Windmill Path** `(0.35, 0.42)` — Below Owl Sage & the windmill fence
  - `D`: **South-West Flower Clearing** `(0.22, 0.80)` — Lower-left meadow clearing
  - `E`: **South-East Stone Trail** `(0.76, 0.78)` — Lower-right meadow clearing
  - `F`: **East Bridge Overlook** `(0.86, 0.19)` — Across the wooden bridge!
  - *(Note: **River Island Oasis** stays cleanly dedicated to the Giant Bounce Mushroom + Bonus Math Treasure Chest + Return Pad so a locked signpost barrier can never trap a player landing from the mushroom!)*
- **Dynamic Zone Numbering Per Session (Multiplier `M` ∈ `1..10`):**
  - Every session picks 5 ordered factors (Stage 1: `M×1`, Stage 2: `M×2` or `M×3`, Stage 3: `M×4` or `M×5`, Stage 4: `M×6` or `M×7`, Stage 5 Boss: `M×8` or `M×9` — spatially distributed across the 6 clearings so kids must read the numbers and follow the answer, not just walk in a fixed circle!).
  - The 6th clearing gets a plausible distractor multiple (e.g. `M×10` or an unused `M×k`) so there is always an extra signpost on the field.
  - Each zone renders on the canvas:
    - A cel-shaded **wooden signpost plaque** displaying its bold golden number (e.g., **`4`**, **`12`**, **`18`**).
    - A **ground magic ring** showing its state:
      - *Unvisited / Locked:* warm amber ring + floating number (all unvisited zones look equally mysterious—even after Owl Sage gives a hint, since the Visual Hint already reveals the answer and lets the child spot that number on the field/minimap themselves!).
      - *Active Battle Zone:* pulsing blue/gold combat ring while clearing that zone's squad.
      - *Cleared:* bright emerald checkmark `✓` banner + soft petals!

### 3.2 Guided Mission Flow & Owl Sage Gatekeeper (`js/missions.js` + `js/entities.js`)
1. **Session Start (`Session M` — defaults to Session 1: `×1 Mirror Meadow`):**
   - Hero spawns at Crossroads `(0.46, 0.56)` beside **Zone #1** (already unlocked and glowing: `"Stage 1/5: Clear Zone [M×1]!"`).
   - Only the **active stage's monster squad** spawns and fights (e.g., 2–3 Acorn Rascals in Stage 1, 3 Grumpy Turnips in Stage 2, 2 Acorn + 1 Tortoise in Stage 3, Pack Ambush in Stage 4, Crowned Elder Pebble-Shell Boss + minions in Stage 5). No chaotic random monster swarms across the whole map!
   - All math skill prompts (`STRIKE`, `BASH`, `HEAL`) and Island Chest lock during Session `M` draw **100% from multiplier `×M`** (with occasional gentle review of `×1` only if unlocked? No—strictly `×M` as requested: "First map is all about 1, everything about 1 multiplier. Then the next game can be 2 etc."!).
2. **Post-Squad Path Clue (Leads to Next Zone):**
   - The moment the last monster in Stage `k` falls, a celebratory chime plays and a **Clue Banner / Scroll** slides in (and stays pinned neatly in the top-center HUD as the **Active Clue Plaque**):
     - Example in Session `×1`: *"Scroll Clue: Find Zone **`1 × 4 = ?`**!"*
     - Example in Session `×2`: *"Scroll Clue: Find Zone **`2 × 3 = ?`**!"*
     - Kids can either:
       - Walk directly to the signpost matching their mental calculation (e.g., signpost **`4`** or **`6`**) — rewarding true spatial + math thinking!
       - OR tap **`💡 HINT`** on the Clue Plaque anytime to open Owl Sage's Visual Hint diagram for that clue!
   - When the next zone is on **River Island**, the clue badge also includes a tiny friendly note (`"Hint: Try the Bounce Mushroom if it's on the island!"`) once they've seen the map.
3. **Wrong Zone -> Owl Sage Blocks with Hint:**
   - If the Hero walks into an unvisited zone whose signpost number does **not** match the current clue's answer:
     - A soft translucent golden-blue **Owl Magic Barrier** shimmers around the signpost, gently bouncing the hero back a few pixels (no damage!).
     - **Owl Sage (`npc_owl`) swoops down right beside that signpost** with a cheerful speech bubble (`"Hoo-hoo! This is Zone 6, not the answer yet!"`) and automatically opens the **Cream-Parchment Visual Hint Card** for the active clue (e.g., showing `1 × 4` mirror hint or `2 × 3` twin apple baskets!) so the child discovers the exact target number (`4` or `6`) and heads to the right signpost!
4. **Right Zone -> Unlock & Battle:**
   - Walking into the **correct numbered zone** shatters its lock with golden stars (`"✨ Zone 4 Unlocked! Stage 2/5!"`), updates the HUD progress pips (`● ● ○ ○ ○`), and spawns that zone's monster squad!
5. **Mission Victory & Next Session Unlock:**
   - Clearing Stage 5 (the Session's Crowned Boss squad) triggers a celebratory **Mission Complete Modal**:
     - Always unlocks the next session `×(M+1)` (non-punishing) and awards `1–3` stars based on gentle accuracy (`★★★` for ≤ 1 wrong answer/wrong zone, `★★☆` for 2–3 retries, `★☆☆` for 4+ retries; best star count saved per session in `localStorage`).
     - Shows total gold & Star Cards earned, summary of the `×M` facts mastered, and a glossy **`NEXT SESSION: ×(M+1) ▶`** button alongside **`Replay`** and **`Sessions`**.

### 3.3 Session Selector & World Map UI (`js/ui.js`, `index.html`, `css/style.css`)
- Replaces the generic mode selector with a prominent **Session Campaign Selector** (`SESSIONS` button / clickable `×1 Mirror Meadow` badge in top-left HUD):
  - 10 visual Session Cards (`Session 1: ×1` through `Session 10: ×10`) showing:
    - Multiplier badge (`×1`, `×2`, … `×10`), themed subtitle (e.g., *Mirror Meadow*, *Twin Trail*, *Triple Star Glade*, *Double-Double Woods*, *High-Five Ridge*, etc.), subtle meadow lighting tint (sunny morning, golden afternoon, sunset, twilight fireflies, etc.), 3-star completion badge, and Lock/Unlock state (with a small `"Unlock All (Parent/Teacher)"` toggle so adults can jump straight to any multiplier for playtesting or practice!).
  - Keeps **Owl Sage's Spellbook (`BOOK`)** intact and synced with the session mastery stars.
- **Top-Center Mission Clue Plaque:**
  - Compact wooden scroll banner showing Stage progress (`Stage 2/5`) + current goal:
    - During battle: `"⚔️ Clear Zone 4 Squad (2 left)"`
    - Between zones: `"🧭 Clue: Walk to Zone  1 × 4 = ?"` + clickable **`💡 HINT`** button!
- **Minimap Upgrade (`#minimapCanvas`):**
  - Displays all 6 numbered zone markers (with tiny crisp numbers `1`, `4`, `6`... and green checkmarks for cleared zones) so kids can scan the bigger scrolling meadow like a real treasure map and navigate toward the number they calculated!

### 3.4 Lively Character Movement & Multi-Frame Hero Run (`js/assets.js`, `js/entities.js`)
- **Generated Multi-Frame Hero Run Sprite (`assets/hero_swordsman_run.png`):**
  - Generate a clean 4-frame horizontal sprite strip (`hero_swordsman_run.png`, matching our chibi Star Knight's exact blue tunic, winged headband, and sparkling sword on `#FF00FF` chroma-key, keyed to crisp transparent PNG) showing 4 energetic run stride poses (contact left, mid-air leap, contact right, mid-air leap) so Star Knight's legs, cape, and sword actually pump dynamically when running!
  - Keep `hero_swordsman.png` for crisp idle breathing stance, portrait, and attack lunge pose, automatically blending into the 4-frame run strip whenever moving (`speed > threshold`)!
- **Lively Procedural Motion Across ALL Characters (Hero, Sparky, Monsters):**
  - **Footstep Dust Puffs:** Soft warm cream/grass dust clouds puffing behind Hero's and charging monsters' feet on every stride contact frame.
  - **Dynamic Squash & Stretch:** Snappy landing squash (`scaleX: 1.18, scaleY: 0.84` decaying smoothly back to `1.0`), lively stride bounce (`zHeight` arc synced with stride cycle), and **turn-around flip squish** (brief horizontal squeeze `0.78 -> 1.0` when reversing left/right so turns feel elastic instead of instant paper-flipping!).
  - **Motion & Dash Trails:** Soft blue/gold afterimage ghost silhouettes when moving fast, during Fever Combo, or during sword lunges & bounce mushroom arcs.
  - **Attack Anticipation & Follow-Through:** Brief `0.07s` draw-back tilt before each sword swing, followed by a snappy forward dash lunge + glowing crescent slash arc + brief `0.03s` hit-stop impact feel on crits/skills.
  - **Livelier Idle & Emotes:** Gentle head-bob/breathing, floating sparkle motes, Owl Sage wing-hop animation when swooping in to block a wrong zone, and energetic monster telegraph trembles before charging!

---

## 4. File-Level Architecture Plan (Preview)
- `assets/hero_swordsman_run.png` — New 4-frame transparent Hero run-cycle sprite sheet.
- `js/assets.js` — Add `hero_swordsman_run` loader (with frame slicing metadata) & white hit-flash support.
- `js/mathEngine.js` — Add `sessionMultiplier` lock (`1..10`) so every combat skill, chest lock, and mission clue uses `×M` exclusively during Session `M`, plus Session unlock/star persistence.
- `js/world.js` — Increase camera zoom (`~1.95×` desktop / `~2.15×` phone) with look-ahead, add 6 numbered meadow zone anchors, session atmosphere tint, wooden number signposts, Owl Sage magic barrier rendering, and numbered minimap support.
- `js/missions.js` *(new module)* — Encapsulates the 10-session campaign definitions (`×1`..`×10`), 5-stage ordered zone layout generator, active clue state, wrong-zone Owl Sage swoop & hint trigger, and Mission Victory progression.
- `js/entities.js` — Multi-frame Hero run animation, turn-squish, dust puffs, afterimage trails, attack anticipation, wave-based zone monster spawning (replacing endless random spawns), and Owl Sage swoop-to-signpost animation.
- `js/ui.js`, `index.html`, `css/style.css` — Top-center Mission Clue Plaque (`Clue: Walk to Zone 1 × 4 = ?` + `💡 HINT`), Session Selector modal (`×1`..`×10` + Unlock All toggle), Mission Victory modal, and numbered zone pins on Minimap.
- `js/main.js` — Wire `StarlightMissions` into the 60fps loop, click/tap signpost interactions, and session switching.

---

## 5. Calls Made by Builder (For Your Check)
1. **Main map = strictly Session `×1`–`×10` Guided Campaign:** Launches directly into **Session 1 (`×1 Mirror Meadow`)** on first load, with a top-left `Session ×1` button opening all 10 sessions (plus an `"Unlock All"` switch for quick playtesting of `×2`, `×3`, etc.). Individual rule drills stay inside Owl Sage's **Spellbook (`BOOK`)**.
2. **Clue flow without spoiling the target:** Unvisited signposts look equally mysterious on both the meadow and circular minimap; when Owl Sage gives a Visual Hint, kids see the visual breakdown (`1 × 4 = 4`) and still enjoy spotting and walking to signpost **`4`** themselves.
3. **5 stages per session + 1 distractor signpost (6 spacious meadow clearings):** River Island stays dedicated to the Giant Bounce Mushroom + Bonus Math Treasure Chest so a locked signpost barrier never traps a player landing on the island.
4. **Gentle 1–3 Star Rating:** Finishing Stage 5 always unlocks `×(M+1)` (`★★★` for ≤ 1 retry, `★★☆` for 2–3 retries, `★☆☆` for 4+ retries).
