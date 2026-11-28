# Balance targets

The numbers the run must hit. `node tools/curve.mjs --check` enforces the static ones today. The headless sim (roadmap Phase 10) enforces the play ones.

## Static curve (checked by tools/curve.mjs)

| Metric | Target |
|---|---|
| Shots to kill a drifter | Between 1.5 and 4 on every wave. Act averages never go down |
| Wave pressure (seconds of focused fire to clear the wave) | Each act's average is higher than the previous act's |
| Pacing inside an act | Budgets climb, with at most one breather wave (a dip) per act. The act's last non-boss wave is its hardest |
| In-run sinks | Credits earned per act in cycle 1 are 0.9x to 2.2x the act's in-run spend (supplies, airdrops): 160, 200, 200, 300, 260. The rest is banked for the armory |
| Armory cadence | Each armory item costs 0.3 to 3 runs of banked credits for a run that reaches its unlock depth (half of a run's income is assumed spent in the run) |
| Boss time to kill | Longer for each boss than the one before. Cycle 1 Broadcast between 45 and 120 s. Each boss is longer than its version one cycle earlier, never over 180 s |
| Endless descent | Each cycle's average pressure is at least 10% above the cycle before. A new cycle's act 1 is never easier than the previous cycle's act 3 (pressure and shots). Later-cycle drifters take 1.5 to 6 shots |
| Data integrity | Every enemy type, boss and elite named in `data/waves.js` exists |

Current values (player model `mid`):

| | Act 1 | Act 2 | Act 3 | Act 4 | Act 5 |
|---|---|---|---|---|---|
| Drifter shots | 1.66 | 1.89 | 2.18 | 2.51 | 2.85 |
| Pressure (s) | 8.5 | 19.9 | 34.0 | 63.0 | 101.5 |
| Boss TTK (s) | 14.8 | 22.0 | 30.6 | 39.8 | 60.6 |
| Credits (ratio) | 234 (1.46x) | 252 (1.26x) | 284 (1.42x) | 401 (1.34x) | 404 (1.55x) |

Credits are persistent wealth (owner direction). The economy values are in `data/waves.js` and wired into the game in roadmap Phase 7b. Current model: armory cadence median about 0.9 runs per unlock, range 0.4 to 2.1, cycle pressure 45 → 130 → 285 s (mid model).

The static model cannot see airdrops, bands, Overloads or new weapons, so it underestimates deep-cycle player power. Deep-cycle wave length is the sim's job (Phase 10) and an open unknown (U-12).

## Play targets (checked by the sim from Phase 10)

Measured with the `average` bot policy over 50 seeded runs.

| Metric | Act 1 | Act 2 | Act 3 | Act 4 | Act 5 |
|---|---|---|---|---|---|
| Runs that survive the act (new player, cycle 1) | 95%+ | 80 to 90% | 60 to 75% | 40 to 55% | 20 to 35% beat the Broadcast |
| HP lost per wave (% of max) | 5 to 20 | 15 to 30 | 20 to 35 | 30 to 45 | 35 to 60 |
| Wave length (s) | 25 to 50 | 45 to 75 | 60 to 90 | 75 to 110 | 90 to 140 |
| Boss fight length (s) | 20 to 40 | 30 to 50 | 40 to 60 | 50 to 75 | 75 to 120 |
| Credits earned per act | Enough for 1 weapon | 1 weapon + supplies | 1 tier + supplies | 1 tier + supplies | Supplies |

Depth over a career (once Phase 17 exists, measured with the sim's armory-progression mode and real run logs):
- A new player's first 5 runs: deepest wave climbs from about 8 to about 20.
- A player with a mid armory (around half the items): regularly reaches cycle 2.
- No armory state makes cycle 1 act 1 to 3 dangerous for a veteran; deep insertion exists for that.
- Vitality and Plating both maxed after roughly 40 to 60 runs for an average player; a new rank every 1 to 2 runs early on.
- Cards: no single card in more than 40% of the top runs; first card slot upgrade (2 slots) around the first cycle clear.

Also watch for:
- **Spikes.** No single wave should kill more than 25% of the runs that reach it, except boss waves (35%).
- **Dead ends.** No death cause should account for more than 30% of deaths in an act (that usually means one enemy is unfair).
- **Duo.** Duo survival should land within 10 points of solo at every act. The budget for duo is `budget * 1.4`.

## Pacing, not a ramp
Difficulty climbs act over act, but each act should breathe: the outpost between waves, a smaller escort on boss waves, and optionally one easier wave mid-act. A run that only ever ramps is tiring. A run that dips across acts feels broken.

## When targets conflict

Real play (exported run logs, Phase 10b) wins over the bot, and survival rate wins over static curve shape. If the sim shows a wave is too hard while the static curve looks fine, fix the wave (mix, maxAlive, interval) before touching global scaling knobs.
