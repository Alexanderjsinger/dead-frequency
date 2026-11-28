---
name: balance-loop
description: Run Dead Frequency's balance loop of measuring the difficulty curve, comparing to targets, changing one knob and re-measuring, then logging the result. Use when asked to balance, tune difficulty, check the curve, make the run harder or easier, or produce balance graphs.
---

# Balance loop

The loop: **measure → compare → change one knob → re-measure → log.** Never skip the log.

## 1. Measure
- Always: `node tools/curve.mjs --check` for `--player=low`, `mid` and `high`. Open `reports/curve.html` for the charts.
- When the sim exists (Phase 10): `node sim/run.mjs --runs=50 --policy=average`, plus `cautious` and `aggressive` if the change is large. Open `reports/sim.html`.
- If neither applies (early phases), play the affected waves with `?debug&wave=N` and record wave length, HP lost and cause of death for each.
- Real play: if the owner has dropped exported run logs into `reports/playtests/` (Phase 10b), include them (`--playtests=reports/playtests/`). When real play and the bot disagree, trust real play and say so in the log entry.

## 2. Compare
Check results against `docs/BALANCE_TARGETS.md`. Write down the **single biggest miss**: the act or wave furthest outside its target. Fix that first.

## 3. Change one knob
Pick the narrowest lever that addresses the miss:

| Miss | First try | Then |
|---|---|---|
| One wave too hard | That wave's `mix` or `maxAlive` | `interval`, then `budget` |
| One wave too easy | That wave's `mix` (higher-cost types) | `edges` or `interior` |
| A whole act off | That act's budgets, all waves, same % | `scaling.damagePerAct` for the act |
| Late game flat | `scaling.hpPerWave` | `scaling.powerCoupling` (small steps, .05) |
| Bosses too short or long | Boss `hpMult` | `scaling.bossHpPerWave` |
| One enemy causes most deaths | That enemy's stats or telegraph | Its cost (so fewer spawn) |
| Duo too easy or hard | Duo budget multiplier | Duo maxAlive multiplier |

Change by 10 to 20% per step. Only one knob per iteration.

## 4. Re-measure
Run the same measurements with the same seeds and settings. Compare against step 1.

## 5. Log
Add an entry to `docs/BALANCE_LOG.md` with the template there: knob, old → new, why, measured before and after, kept or reverted.

## Stopping
- Stop when every target passes, or after 5 iterations, whichever comes first, and report what still misses.
- If the user asked for one iteration, stop after one and show the report.
- Never change `scaling.powerCoupling` above .8 or below .3 without asking.
