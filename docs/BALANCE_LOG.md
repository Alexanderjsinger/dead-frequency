# Balance log

One entry per tuning change or play test. Newest first. Keep entries short.

Template:

```

## 2026-11-29 · Signature Trees RC1

The four operator trees use one point per level starting at level 2. The level-13 threshold is 18,000 XP. A 50-seed average-policy run of the playable simulation produced median wave 7 and 1,178 XP per run. Dividing the threshold by that median gives 15.3 runs. At the critique's 915-XP wave-6 reference, the same threshold takes 19.7 runs. Both are estimates for player testing.

The previous 14,300-XP candidate implied 12.1 median simulated runs. The final curve keeps early thresholds and spreads the last six levels. All three difficulty models passed the existing targets. A signature's damage and projectile upgrades come from its own branch. [Verification details](QA_SIGNATURE_TREES_RC1.md)

## YYYY-MM-DD · Phase N · short title
Changed: <knob> <old> → <new> (file)
Why: <what the test or report showed>
Measured: <curve act averages, or sim survival by act, or play notes per wave>
Result: <kept / reverted / needs another pass>
```

---

## 2026-11-29 · First-session polish RC1

Wave 1 uses eight Drifters, at most three alive, with north-edge entrances. The first arrives at 2.1 seconds. Opening enemies move at 82% speed and deal 40% contact damage. A first-profile rescue holds at 1 HP once. Clearing the opening pays 22 credits plus kill earnings and funds the 30-credit SMG rental. The seeded Chrome pilot scored its first kill at 2.6 seconds. An idle operator survived 20 seconds.

Expired streaks and room transitions reset both combo counters. Thirty average-policy simulations with normal combat had median wave 7 and earned 383 credits before purchases. The median non-starter gun or blade costs 260. Low, mid and high curve checks passed. The model assumes half of income goes toward supplies. See [the acceptance report](QA_FIRST_SESSION_POLISH.md) for the limits of the economy comparison.

## 2026-11-29 · Market Expansion RC2

The Service pistol has unlimited reserve with its original reload timing. Shared wave grants are 18–26 rounds across the five acts, field pickups give 20 rounds or 12 under Scarcity, and a resupply delivers 60 rounds for 25 credits. The low, mid and high curve checks passed. See [RC2 verification](QA_MARKET_EXPANSION_RC2.md) for the progression and browser sweep.

## 2026-11-29 · Market Expansion RC1

The Cleaver enters on wave 3. Pumpkin Heads arrive on wave 9 with a 0.75-second fuse. Mother-in-Law and Raptor enter the wave-20 fight from separate points. The Trading Post prices run trials separately from the Bunker's permanent unlocks and retains the 30-credit first-wave Rivet SMG.

The mid-model pressure across acts was 8.7, 19.1, 33.8, 63.0 and 101.5 seconds. Boss time to kill was 14.8, 22.0, 30.6, 39.8 and 60.6 seconds. The permanent Armory median was 1.01 runs per item across 42 items. Low, mid and high curve targets passed. Trial prices are recorded in `data/armory.js`.

## 2026-11-28 · Endless cycles and persistent wealth
Changed: `data/waves.js` gains `cycles` (hpMult 1.1, hpCarry .45, damageMult 1.12, budgetMult 1.3, budgetAdd 70, eliteAdd .06, creditMult 1.25) and `distortions`; economy `runWallet` and `careerBankShare` removed (owner: wealth persists); Broadcast reward `victory` → `loop`. New `data/armory.js` catalog. Curve tool now models 3 cycles and checks armory cadence.
Why: owner direction is an endless loop with persistent wealth. First cycle settings made wave 26 easier than wave 9 (HP growth reset): a cliff, not a breather.
Measured (all models pass): cycle pressure 45 → 130 → 285 s (mid). Cycle 1 numbers unchanged. Armory cadence: 39 items, median 0.89 runs per unlock, range 0.43 to 2.14.
Result: kept. Deep-cycle wave length is open (U-12).

## 2026-11-28 · Economy and pacing checks added
Changed: new `economy` block in `data/waves.js` (pay per kill by act 1.2 / .9 / .6 / .45 / .22, wave clear 8 to 16, streak .25 per kill, run wallet with 10% banked). Curve tool now checks economy and allows one breather wave per act.
Why: modeling the shipped economy (flat 2 per kill plus a 12-credit wave clear) gave 4x to 10x the intended spend per act, and credits persist across runs.
Measured (curve, all models): credits per act 234 / 252 / 284 / 401 / 404, ratios 1.26x to 1.55x. Other targets unchanged.
Result: kept as the plan. Not wired into the game until Phase 7b.

## 2026-11-28 · Kit install · starting values
Changed: new `data/waves.js` with the 25-wave plan. Boss hpMult 1.7 / 1.75 / 2.0 / 1.2 (pair) / 1.65.
Why: first static pass had boss time to kill 8.7 s at wave 5 and 36.7 s at wave 25, below target.
Measured (curve, mid): drifter shots 1.66 → 1.89 → 2.18 → 2.51 → 2.85. Pressure 8.5 → 19.9 → 34.0 → 63.0 → 101.5 s. Boss TTK 14.8 → 22.0 → 30.6 → 39.8 → 60.6 s.
Result: kept. Not play-tested yet. Data is not wired into gameplay until Phases 2 to 6.
