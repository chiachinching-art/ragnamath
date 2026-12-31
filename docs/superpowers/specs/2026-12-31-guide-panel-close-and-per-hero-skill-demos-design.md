# Design: Consistent Panel-Close Guides & Per-Hero Full Skill Operation Demos (`v77`)

## Intent & Why
1. **Consistent panel-close guidance:** Every onboarding guide that opens a modal/panel must teach kids where to tap the red `✕` close button to return to the world — including **Hero Profile** after pinning a sticker.
2. **Full skill operation demos per hero:** Teaching a hero's Class Skill (`Q`) shouldn't stop the instant the skill button is tapped. Kids should see the skill's actual combat payoff on a live monster (auto-block + bonus coin for Star Knight, slowed/widened BLOCK bar for Silk Ranger / Astral Mystic / Jade Brawler, and 3-rocket strike + HP heal for Sunstone Artificer). Switching to a different hero later should also demo that new hero's skill the first time they fight with them.

## Goals
- Add a `close_profile` spotlight on `#closeProfileBtn` after `sticker_pinned` in `js/uiGuide.js`, and ensure `emoteTray` closes cleanly after stamping a sticker.
- Track `guidesSeen.classSkills` per hero class (`knight`, `silk_ranger`, `astral_mystic`, `sunstone_artificer`, `jade_brawler`) with schema migration `v14 → v15` in `js/storage.js` (preserving existing saves: if legacy `guidesSeen.classSkill` was `true`, mark the player's current `heroClass` as seen while leaving unplayed heroes ready to demo on switch).
- Trigger every hero's first-time Class Skill guide **only when a monster is charged in battle** (including Star Knight), respecting `featureSpotLock` ("One Spot, One New Feature").
- Guarantee a live counter-swing on the next strike during a Class Skill demo for the 4 block/counter-modifying heroes (`knight`, `silk_ranger`, `astral_mystic`, `jade_brawler`), and show a clear follow-up spotlight/callout explaining the live operation:
  - **Star Knight (`star_guard`):** Tap `GUARD` → tap `HIT!` → guaranteed monster swing → Star Guard **auto-blocks** with Golden Counter-Spark + `+1🪙` → celebratory demo-complete callout.
  - **Silk Ranger (`silk_trap`):** Tap `TRAP` → tap `HIT!` → guaranteed monster swing → spotlight on the **slowed BLOCK bar** highlighting the web slow effect.
  - **Astral Mystic (`portal_nova`):** Tap `NOVA` → tap `HIT!` → guaranteed monster swing → spotlight on the **widened, slowed gold BLOCK zone**.
  - **Jade Brawler (`titan_smash`):** Tap `SMASH` → tap `HIT!` → guaranteed monster swing → spotlight on the **dizzy wide BLOCK bar + bonus coins**.
  - **Sunstone Artificer (`star_volley`):** Tap `VOLLEY` → 3 golden sun-rockets strike + warm `+15% HP` heal glow (clear celebratory callout for both the 3 rockets and the heal/full-HP shield).
- Safe cleanup: `Skip` / `Skip All` works at any step; if a monster is KO'd before swinging back or the player switches heroes mid-demo, the demo state resets cleanly without locking the player.

## Non-Goals
- No separate fake cutscene, modal tutorial, or simulated combat arena.
- No changes to skill balance, cooldowns, or damage values outside the one-time demo guaranteed counter-swing flag.

## Approaches Considered
1. **Live-battle integrated demo (Chosen):** Reuse the existing `js/uiGuide.js` spotlight system + a lightweight `state.skillDemo` flag in `js/entitiesCombat.js` that guarantees the next strike triggers the monster's counter-swing during the demo. Kids learn by doing in real gameplay with zero extra UI clutter.
2. **Popup video/diagram modal (Rejected):** Breaks flow, adds heavy assets, and kids learn much better by pressing the button and watching their hero do it.

## Constraints
- Vanilla JS (`window.Starlight*`), zero build step, `sw.js` `CORE_PRECACHE < 3 MB` (bump to `starlight-meadows-v77`).
- Preserve existing saves via `SCHEMA_VERSION` `14 → 15` forward migration in `js/storage.js`.
- Verify with `node --check`, `node tests/verify_v2_logic.js`, and `node tests/visual_smoke.js`.
