---
name: design-wave
description: Design, edit or rebalance a wave in Dead Frequency's 25-wave plan using data/waves.js, including budget, mix, spawn edges, elites and bosses. Use when asked to change what a wave contains, make a wave harder or easier, or build the wave director.
---

# Design or edit a wave

All wave content lives in `data/waves.js`. The intent for each wave is in `docs/WAVE_PLAN.md`. Change both together.

## Wave entry fields

| Field | Meaning | Typical range |
|---|---|---|
| `budget` | Points spent on enemies | 12 (wave 1) to 190 (wave 24) |
| `maxAlive` | Cap on enemies on screen | 8 to 30 |
| `interval` | Seconds between spawn ticks | .55 to .21 |
| `edges` | Spawn sides (1 to 4); on room templates and maps, the number of door groups that spawn | 1 early, 4 from wave 9 |
| `interior` | Chance a spawn appears inside the map | 0 until wave 19, then .1 to .18 |
| `mix` | Relative weights per enemy type | 2 to 8 types |
| `intro` | Type this wave teaches (gets a callout) | One per wave at most |
| `specials` | Max specials alive at once | 0 to 3 |
| `eliteChance`, `eliteTypes` | Elite roll and allowed modifiers | 0 to .25 |
| `guaranteed` | Types spawned once each, mid-wave | Wardens mostly |
| `boss` | Boss entry (act wave 5 only) | See add-enemy skill |

## Which lever to pull

Want the wave to feel... | Change
---|---
Longer, not harder | `budget` up, `interval` up
More frantic | `maxAlive` up, `interval` down
Surrounded | `edges` up, then `interior`
Tactically different | `mix` (this is the main lever)
Spikier | `guaranteed` Warden or a higher-cost type in `mix`
Fresh without new art | `eliteTypes`

Prefer `mix` and space (edges, interior, maxAlive) over raw budget. HP is global, so leave the scaling knobs alone when fixing one wave.

## Rules
- One new idea per wave (`docs/WAVE_PLAN.md` principle 1).
- Budget grows wave over wave inside an act. Boss waves have a smaller escort budget.
- Act N's wave 1 budget should be above act N-1's wave 4.
- Do not add a type to a mix before its intro wave.

## Steps
1. State the goal in one line ("Wave 14 should feel like a shooting gallery that turns on you").
2. Edit the entry in `data/waves.js` and the row in `docs/WAVE_PLAN.md`.
3. Run `node tools/curve.mjs --check`.
4. Play it: `?debug&wave=<n>`. Note length, HP lost and what killed you.
5. Log it in `docs/BALANCE_LOG.md`.

## Building the director (Phase 3)
If the director does not exist yet, follow Phase 3 in `docs/ROADMAP.md`. Key details:
- Pick types with `run.rng()` weighted by `mix`. Skip types that would break `specials`.
- Track `run.budget` and subtract `DFWaves.costOf(type, guests)` on each spawn.
- Wave clear requires budget spent and nothing alive. Boss waves also require the boss dead.
- Duo: budget × 1.4 and maxAlive × 1.25 (round).
