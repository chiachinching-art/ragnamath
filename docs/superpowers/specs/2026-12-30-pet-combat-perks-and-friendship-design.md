# Pet Combat Perks, Custom Visuals & Friendship Power-Ups — Design

**Date:** 2026-12-30  
**Status:** Draft — awaiting user approval  
**Scope:** Medium gameplay, animation & art enhancement (8 new lazy-loaded pet `_atk` action sprites + custom combat VFX + 8 unique perks & Friendship Power-Ups; no save schema migration needed)

---

## 1. Intent & Why

Right now, Starlight Meadows has 8 collectible companion pets, but in battle most of them only fire a simple colored circle on skills/finishers and give passive defeat coins — only **Stardust Unicorn** has a real combat ability (+5 HP heal). Feeding Starlight Treats raises a pet's friendship meter (`0/5` → `3/5 Golden Buddy` → `5/5 Crowned Bestie`), but that bond is purely cosmetic.

**Goal:** Make every pet feel lively, visually unmistakable, and genuinely fun to swap in combat, while making pet friendship treats meaningfully power up your pet's battle move.

---

## 2. Approaches Considered

1. **Lively Battle Buddies (base perks only):** Custom animations + unique battle perks for all 8 pets, without friendship scaling. Fun, but leaves pet treats purely cosmetic.
2. **Lively Battle Buddies + Friendship Power-Up *(Selected)*:** Custom animations + unique battle perks for all 8 pets **plus** stronger perk tiers at **3/5 Golden Buddy** and **5/5 Crowned Bestie**, with a golden bestie visual flourish at 5/5. Makes both collecting pets and feeding treats rewarding.
3. **Visual Showstoppers Only:** Custom animations without gameplay perks. Simplest, but swapping pets wouldn't change how fights play.

---

## 3. Core Design & Constraints

- **Math-first, zero math skipping:** Pets never skip math/spelling questions or skip-count taps. They enhance the *action* side of combat (blocking, healing, skill cooldowns, defense, and bonus coins).
- **Lively combat cadence (with anti-spam guard):**
  - Pets jump in with their signature attack on **the first regular charged strike of a combat round** (so block-bar and shield perks actually help *before* the monster's Block timing bar opens!), on **Skill strikes**, on **Finishers / KOs**, and on **Co-op hits**.
  - **Per-round perk guard:** A pet's gameplay perk (heal, cooldown trim, bonus coin drop, shield) applies at most **once per combat round** (resetting on each new round/monster) so multi-hit combos or a strike-into-finisher sequence cannot double-stack heals or cooldown trims. Visual attacks and victory cheers still play freely on finishers.
- **Zero save schema migration:** Uses the existing saved `petFriendship` counts (`0..5`).
- **8 New Hand-Painted Pet Attack Poses (`_atk.webp`, strictly lazy-loaded):** Every pet swaps from its idle sprite into a lively hand-painted action pose during its attack beat (for example: Sparky breathing lightning, Bloop puffing up to toss a bubble, Mocha spreading wings to cast stars, Rexy mid-stomp roar, Kitsune fanning tails for fox-fire, Stardust rearing with a glowing rainbow horn, Ember diving with blazing wings, Ignis roaring a solar fireball). All 8 new sprites are strictly lazy-loaded on demand (never bloating initial app load) and follow our Gemini web chat + PNG reference workflow, with automatic fallback to the idle sprite if a pose isn't loaded yet.
- **Custom storybook combat VFX:** Paired with crisp canvas animations (`#4c2b1a` outlines, zero `'lighter'` additive blending, clear Z-order) and a golden star-trail flourish at 5/5 Crowned Bestie.
- **Shop clarity:** Each pet card in the Coin Shop shows its **Battle Move**, **current perk** (reflecting its live friendship tier), and **next Friendship Power-Up** (`3/5` or `5/5`).

---

## 4. The 8-Pet Combat Lineup & Friendship Power-Ups

| Pet | Price | Custom Storybook Visual | Battle Perk | Base (0–2 ❤️) | ✨ Golden Buddy (3–4 ❤️) | 👑 Crowned Bestie (5/5 ❤️) |
| :--- | :---: | :--- | :--- | :--- | :--- | :--- |
| **Sparky Sky-Dragon** | Free | Jagged cyan-gold **lightning bolt** zig-zag + electric sparks | **Cooldown Zap** (trims offensive skill cooldowns) | `-1.5s` cooldowns | `-2.5s` cooldowns | `-3.5s` cooldowns |
| **Bloop Crown Slime** | 45 🪙 | Wobbling translucent **aqua bubble** that pops into splashes | **Sticky Slow** (slows the Block timing bar) | `4.5s` slow | `6.0s` slow | `7.5s` slow |
| **Mocha Owlet** | 60 🪙 | 3 spinning **5-point golden stars** with stardust trails | **Wide Gold Zone** (widens the gold Block sweet spot) | `4.5s` wide gold | `6.0s` wide gold | `7.5s` wide gold |
| **Rexy Baby Dino** | 70 🪙 | Dino hop + multi-ring **green ground shockwave** + pebbles & dizzy stars | **Daze & Coin Stomp** (widens gold Block zone + bonus coins on next Golden Block) | `4.0s` wide + `+1 🪙` on Golden Block | `5.5s` wide + `+2 🪙` on Golden Block | `7.0s` wide + `+3 🪙` on Golden Block |
| **Starlight Kitsune** | 85 🪙 | 3 swirling **lavender-pink fox-fire flames** spiraling to target | **Lucky Coin Spark** (pops bonus coins + trims cooldowns) | `+1 🪙` + `-1.0s` CD | `+2 🪙` + `-1.5s` CD | `+3 🪙` + `-2.0s` CD |
| **Stardust Unicorn** | 95 🪙 | 3-band **pastel rainbow horn beam** + rising hero hearts | **Rainbow Heal** (restores hero HP) | `+5 HP` | `+8 HP` | `+12 HP` |
| **Ember Phoenix** | 115 🪙 | Blazing **orange-gold fire dive arc** with ember sparks | **Ember Guard** (softens next missed-block/monster hit) | `50%` less next hit | `60%` less next hit | `70%` less next hit + `-1.5s` CD |
| **Ignis Solar Dragon** | 130 🪙 | Large **crimson-gold solar fireball** with flame corona & starburst | **Solar Surge** (widens gold Block zone + trims cooldowns; Crowned adds Ember Guard) | `4.5s` wide + `-2.0s` CD | `6.0s` wide + `-3.0s` CD | `7.5s` wide + `-4.0s` CD + `50%` Ember Guard |

*All 8 pets also keep their existing defeat coin bonus (`+1` to `+5 🪙` via `petPower`).*  
*At **5/5 Crowned Bestie**, every pet's attack gains a crisp golden star-trail flourish so kids can visually see their bestie power!*

---

## 5. Feedback Players See in Combat & Shop

- **Floating perk callout:** When a pet's perk triggers, a brief, readable floating tag pops above the hero or monster (e.g., `⚡ -2.5s Skills!`, `🫧 Slow Bar!`, `⭐ Wide Gold!`, `🦖 +2🪙 Block!`, `🦊 +2🪙 Lucky!`, `🦄 +8 ❤️`, `🔥 Ember Guard!`, `🐲 Solar Surge!`).
- **Ember Guard visual:** While Ember Guard is active on the hero, a subtle warm amber spark ring orbits the hero's waist (never covering the face) and shows `🔥 EMBER GUARD!` when it absorbs part of a hit.
- **Timing Bar buff pills:** Existing `#counterTimingBuff` pills automatically reflect Bloop's slow bar and Mocha/Rexy/Ignis's wide gold zone so kids immediately see their pet helping!
- **Coin Shop Pet cards & preview:** Each pet card displays its battle perk and current friendship tier bonus; feeding a treat in the shop immediately updates the displayed perk tier.

---

## 6. Verification Plan

- Unit tests in `tests/verify_v2_logic.js` covering all 8 pets' combat perks, friendship tier scaling (`0`, `3`, `5` treats), per-round anti-spam guard, Ember Guard damage reduction, and Rexy's Golden Block coin bonus.
- Visual smoke test (`node tests/visual_smoke.js`) across desktop (`1280×720`), mobile landscape (`844×390`), and portrait gate (`390×844`) with `0 issue(s)`.
- Live browser walkthrough verifying Coin Shop pet cards/treat upgrades and live combat pet assists with `0` console errors.
