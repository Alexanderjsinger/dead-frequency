# Build audit

## Current build (`?v=cast`, 2026-11-28)

Already built, judged from the live source: `data/waves.js` wired in; budget wave director (`run.budget`); event bus (`emit`) and a seeded generator (`makeRng`, `roll`), with a few `Math.random()` calls left; per-operator intents; elite modifiers; the Broadcast boss; a victory ending after wave 25; weapon traits (shred, pierce, chain, knockback, stagger) and Mk tiers; route modifiers; all four hazards (floodwater surges, flicker, interference, ice cracks); content renames for guests (Saint, Wake, Mile, Carol) and heroes (Harrow, Vesper, Nox, Mack).

Not built yet: fixed timestep and replays (Phase 1); feel pass (6b); persistent-wealth economy values (7b; credits still pay a flat 2 per kill, which is fine to keep persistent); balance sim (10) and run logs (10b); mobile and gamepad (11); everything in Part 2.

Misaligned with the owner's direction, to fix:
1. **Victory after wave 25.** The run should loop into cycle 2 (Phase 13).
2. **Limited arsenal:** 8 guns, 4 throwables, 3 consumables, 3 powerups, no melee beyond an automatic 13-damage swing when ammo runs out (Phases 14, 18, 20).
3. **Arenas share one structure:** a fixed set of 4 to 6 rectangles per arena, mirrored and nudged by `makeCover` (Phase 16).
4. **No persistent armory** beyond credits, perks, relics and mastery (Phase 17).
5. **No RPG growth for the operator** beyond 7 XP perks, a lifetime-kill HP bonus and one relic slot (Phase 17b adds vitals and cards).

Intentional, not issues: the Mother-in-Law zombie, busty zombies, overweight characters, the pizza place, cheeky dialogue, the poop throwable and the cat bomb (owner direction).

## Earlier audit (build `?v=nation`), kept for history

What the current build does, where it falls short for a 25-wave run, and where the code lives. Function names are given because line numbers move.

## Summary

The foundation is solid: 15+ enemy behaviors (shields, cloaking, kiting, charges, melee arcs, radial bursts), 8 weapons, 6 throwables, consumables, powers, barrels, terrain effects, career progression, duo and link play. The weak spot is **pacing**. Every enemy type is handed out by wave 5 and picked at random, and every difficulty limit stops growing early while the player keeps getting stronger. Late waves get easier.

## Difficulty limits

| Lever | Where | Behavior | Stops growing |
|---|---|---|---|
| Roster | `spawnEnemy()` | Three fixed lists, chosen by `run.wave >= 5 / >= 3 / === 2` | Wave 5 (Warden at 8) |
| Spawn interval | `step()` | `max(.13, .46 - wave*.035)` | Wave 10 |
| Enemy count | `nextWave()` | `min(75, 8 + wave*4)` | Wave 17 |
| Enemy speed | `addEnemy()` | `+ min(56, wave*2.5)` | Wave 23 |
| Enemy HP | `addEnemy()` | `(base + (wave-1)*3) * 1.08` | Never, but grows about 2.9x by wave 25 while player damage grows about 4.7x |
| Boss HP | `addEnemy()` | Same +3 per wave. Three bosses rotate | Wave 19 boss (631 HP) is weaker than wave 9 (750) |
| Enemy damage | `addEnemy()` | Flat `* 1.08` | Never grows |

Result with a player who takes "Hot load" every other wave: a drifter takes 2 shots at wave 1 and 1 shot at wave 25.

## Bugs and dead code

1. **Heavy never spawns.** `enemyStats.heavy` exists and its charge attack is wired in `enemyAttack()`, but `heavy` is in no roster list in `spawnEnemy()`.
2. **Boss sits on wave 4 of each region.** `bossWave = run.wave >= 4 && (run.wave-4)%5 === 0`. Regions are waves 1-5, 6-10 and so on, so each region ends on a filler wave after its boss.
3. **Only one post-boss reward.** `weaponReward()` is called only when `run.wave === 4`.
4. **Run length mismatch.** The README says 8 regions of 5 waves (40). The target is 25.
5. **Routes do nothing for gameplay.** `routesAfterWave()` and the sector choice only change the cover mirror and offset in `makeCover()`.
6. **Five arenas have no mechanic.** Only Jungle (creek), Tundra (ice lake) and Harbor (water) affect movement. Hospital, Lab, Midnight Pizza, Rail Depot and Relay Yard are visual only.
7. **Specials are rare and single.** At most one special alive, 8.5% per spawn from wave 2, so special waves never happen.
8. **Shop runs dry.** Heavy weapons unlock at waves 5, 7 and 9. After about wave 10 everything is owned and only consumables remain.
9. **Upgrades are universal.** "Hot load" adds to `run.damage`, which every weapon multiplies, so weapons never specialize.
10. **Credits never reset.** `changeCredits()` writes to `record.credits`, the saved career, so credits carry across runs. With a flat 2 per kill, a fresh run earns about 775 credits by the end of act 2, more than all six shop weapons together (472), and each later run starts richer. Roadmap Phase 7b fixes this.
11. **`Math.random()` everywhere.** Spawns, drops and upgrades are not seeded, so runs cannot be replayed or simulated deterministically even though `run.seed` exists.

## Structure

- `step()` calls `updateHud()`, `tone()`, `gunSound()`, `bark()` and screen changes directly. Simulation and DOM are mixed, which blocks a headless sim.
- Input is read from `keys` in `movement()`, `wantsFire()` and `wantsBarrel()` with per-slot branches. Touch already exists (left half moves, right half aims and fires) and auto-aim targets the nearest enemy, so twin-stick is mostly a UI layer once input runs through intents.
- Link mode serializes enemies in `publishMotion()` with a fixed field list. New enemy fields must be added there.

## Content risks before store release

- Guests are film and holiday characters: Jason, Freddy Krueger, Michael Myers, The Grinch.
- Heroes Popeye, Betty Boop and Felix the Cat have active trademark holders even where early versions are public domain.
- Combat barks in `field-systems.js` echo film lines, and one is profane, which affects the store age rating.
