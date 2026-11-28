# The 25-wave cycle

Data lives in `data/waves.js`. This file explains intent. A run is endless: these 25 waves are one **cycle**, and the run loops into harder cycles (see the end of this file and `docs/ARMORY.md` section 1). If the two disagree, update both in the same change.

## Principles

1. **One new idea per wave.** A new enemy, an elite modifier, a spawn pattern, or a boss. Never two new enemy types in one wave.
2. **Five beats per act.** Waves 1 to 3 of an act teach, wave 4 tests, wave 5 is the boss.
3. **Difficulty climbs in steps, and breathes.** Budget rises inside an act, with at most one breather wave allowed. The boss wave has a smaller escort budget so the boss is the focus. The next act starts above the previous act's wave 4.
4. **Pressure comes from mix and space, not just HP.** More edges, interior spawns, more enemies alive at once, elites, then hazards. (On room templates and maps, `edges` means how many groups of doors spawn enemies.)
5. **Every act ends on a fight people remember.**
6. **No surprises that feel random.** The outpost previews the next wave: featured enemies, any new type, elite modifiers, spawn edges, boss.

## Act 1 · Jungle · "Learn the yard" · waves 1-5

| Wave | Budget | New | Mix | Notes |
|---|---|---|---|---|
| 1 | 12 | Drifter | drifters | One edge. Learn moving and shooting |
| 2 | 18 | Runner | drifters, runners | Two edges |
| 3 | 24 | Skitter | + sprinters | Zigzag teaches patience |
| 4 | 30 | Spitter | + spitters | Three edges. First ranged threat |
| 5 | 22 + boss | **Gatekeeper** | escort of basics | Reward: next weapon |

## Act 2 · Harbor · "Range and shields" · waves 6-10

| Wave | Budget | New | Mix | Notes |
|---|---|---|---|---|
| 6 | 38 | Riot Guard | drifters, runners, guards | Teaches flanking |
| 7 | 44 | Heavy | guards, heavies, spitter | Heavies finally spawn. Teaches sidestepping charges |
| 8 | 50 | Maw | runners, sprinters, brawlers | Melee arcs punish face-tanking |
| 9 | 58 | Spark Rat | mixed, 1 special alive | Four edges. First special |
| 10 | 44 + boss | **Static Choir** | guards, spitters | Reward: next weapon |

## Act 3 · Hospital · "You can't see them" · waves 11-15

| Wave | Budget | New | Mix | Notes |
|---|---|---|---|---|
| 11 | 66 | Shade | shades, basics | Flicker hazard starts |
| 12 | 74 | Warden | guards, heavies, 1 guaranteed Warden | Mid-wave elite |
| 13 | 82 | Giant Squirrel | fast mix, 2 specials alive | First special pack |
| 14 | 90 | Elite: Armored | mixed, 8% elites | First elite modifier |
| 15 | 60 + boss | **Furnace Ram** | shades, brawlers, sprinters | Reward: free Mk II |

## Act 4 · Tundra · "Elites everywhere" · waves 16-20

| Wave | Budget | New | Mix | Notes |
|---|---|---|---|---|
| 16 | 100 | Elite: Hasted | fast mix, 10% elites | Ice lake makes dodging slippery |
| 17 | 110 | Mother-in-Law, Elite: Regenerating | ranged mix, 12% elites | Focus fire matters |
| 18 | 120 | Elite: Splitting | crowd mix, 14% elites | Kills create runners |
| 19 | 130 | Interior ambushes | everything, 2 Wardens, 16% elites | Spawns inside the map |
| 20 | 80 + bosses | **Choir and Ram together** | guards, spitters, runners | Reward: pick a tier upgrade |

## Act 5 · Relay Yard · "The frequency answers" · waves 21-25

| Wave | Budget | New | Mix | Notes |
|---|---|---|---|---|
| 21 | 145 | Elite: Volatile | everything, 18% elites | Interference hazard starts |
| 22 | 160 | Elite: Shielded | everything, 20% elites | |
| 23 | 175 | Warden pack | 3 Wardens, 22% elites | |
| 24 | 190 | Gauntlet | everything, 25% elites | The peak of non-boss pressure |
| 25 | 150 + boss | **The Broadcast** | three phases with escorts | Cycle milestone, then a Distortion pick and cycle 2 |

## The Broadcast (cycle boss)

An original design: a towering relay mast that walks. It reuses existing attack code in three phases.

| Phase | HP | Pattern | Escort |
|---|---|---|---|
| 1 | 100% to 66% | Gatekeeper: five-shot cone volleys and charges | 40 points |
| 2 | 66% to 33% | Static Choir: 14-way radial bursts, summons Shades | 50 points |
| 3 | 33% to 0% | Furnace Ram: long charges, 25% faster | 60 points |

## After 25: the descent continues

Wave 26 is cycle 2, act 1. Each cycle replays this plan with `DFWaves.cycles` stacked on top (more HP with part of the previous cycle's growth carried over, more damage, bigger budgets, more elites, more credits), one more Distortion chosen by the player, and remixed rooms (Phase 16). A new cycle opens with a short breather but never falls back to beginner levels; `tools/curve.mjs` checks this for three cycles. Deep cycles should add new problems (Distortions, objectives, horror systems), not only bigger numbers.
