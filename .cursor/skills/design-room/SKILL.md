---
name: design-room
description: Design, add or validate a room or scrolling map template for Dead Frequency (walls, corridors, cover, doors, vents, lights, props, pits, objectives) in data/rooms.js so arenas differ in structure, not just skin. Use when adding or changing a level layout, arena, biome room, scrolling map, wave objective layout, or when building the room or map template system.
---

# Design a room

A room is one single-screen arena layout (1120 by 640 today), stored as data and reused across waves, rotated or mirrored by seed. Waves 1 to 3 of every run use rooms. From wave 4 on, waves use **maps**: the same format with a `size` larger than one screen (see Large maps below). Each biome needs 8 to 12 rooms so a run, and each cycle, feels like moving through different places. See `docs/ARMORY.md` section 9.

## Format (`data/rooms.js`, on `globalThis.DFRooms`)
Each room is a grid of 28 by 16 cells (40 px each) as an array of strings, plus metadata:

```
{id:'harbor-03', biome:'harbor', name:'Container stack', tags:['chokepoint','dark'],
objectives:['purge','hold'],
grid:[
'############################',
'#....v.......D........v....#',
'#..CCC....#######....CCC...#',
'#.........#.....#..........#',
'#...L.....#..P..#.....L....#',
...
]}
```

| Cell | Means |
|---|---|
| `#` | Wall: blocks movement, bullets and sight |
| `C` | Cover: blocks movement and bullets; low, does not block sight |
| `X` | Destructible cover (breaks after damage, leaves debris) |
| `.` | Floor |
| `~` | Slow ground (water, mud, snow): uses the biome's slow from `groundSlow` |
| `o` | Pit or ledge: enemies path around it; operators cannot enter |
| `D` | Door or gate: a fixed spawn entry for enemies |
| `v` | Vent: an interior spawn point (used when a wave's `interior` chance rolls) |
| `L` | Light source (shootable lamp) |
| `B` | Explosive barrel |
| `A` | Alarm prop (car or speaker): if shot or bumped, calls a horde from the nearest doors |
| `P` | Objective point (relay to hold, generator, nest) |
| `S` | Operator start (one or two; mirrored for duo) |

## Large maps (wave 4 on, Phase 16b)
- `size:[2,1]`, `[2,2]` or `[3,2]` screens; the grid is 28 by 16 cells per screen (a 2 by 2 map is 56 by 32).
- Structure across screens: a route through the map with two or three **zones** (for example a loading yard, a warehouse, a back lot), connected by chokepoints. Objectives (`P`) sit in a different zone from the start.
- The start zone is quiet for the first 3 s of a wave: no spawn within one screen of `S`.
- Every zone has a light source and at least two ways in or out, so a duo is never boxed into one corridor.
- Biome identity grows with the space: a harbor map can have a pier you can be cornered on; a hospital map, wards off a long corridor.
- The validator also checks that every zone is reachable and that the start zone rule holds.

## Design rules
1. **Readable at a glance.** The player should understand the room's shape in the first second of the wave. Big shapes, clear lanes.
2. **Every room has a shape:** at least one chokepoint, one open killing ground, and one risky shortcut. A box with scattered crates is not a room.
3. **Fair spawns.** Every `D` and `v` is at least 220 px from every `S`. No spawn point can see the start position at a distance under 180 px.
4. **Reachable everything.** Every floor cell is reachable from every `S`, and every spawn point can reach an operator. No sealed pockets.
5. **Room for the twin-stick.** Corridors are at least 3 cells (120 px) wide so phone players are never trapped by a thumb slip.
6. **Biome identity.** Harbor has containers and water, Hospital has wards and corridors, Tundra has ice and drifts, Jungle has creek and overgrowth, Relay Yard has machinery and pylons. Props and slow ground carry the theme.
7. **Darkness with purpose.** Dark rooms have at least two light sources the player can use or shoot out.
8. **Objective fit.** A room tagged for an objective has a `P` placed so defending it uses the room's chokepoint.

## Validator (required)
`tools/rooms-check.mjs` (create it with the first template) checks every room: grid size, legal cells, walls on the border, spawn distance rule, flood-fill reachability, corridor width, start points present. CI runs it. A room that fails never ships.

## Steps
1. Pick the biome and a one-line idea ("a hospital ward split by a long nurses' station; the chokepoint is the double doors").
2. Draw the grid. Mark tags and allowed objectives.
3. Run `node tools/rooms-check.mjs`.
4. Play it with `?autostart&debug&room=<id>` (add the flag to `docs/DEBUG.md` when the system lands) in solo and duo, at an early wave and a deep cycle.
5. Note in the PR what the room's chokepoint, killing ground and shortcut are.
