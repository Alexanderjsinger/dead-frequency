---
name: add-enemy
description: Add a new enemy type, boss or elite modifier to Dead Frequency, wired through stats, AI, drawing, wave data, link mode and the curve check. Use when asked to add, revive or redesign an enemy, boss or elite.
---

# Add an enemy

Enemies touch six places. Miss one and the enemy is invisible to link guests, never spawns, or breaks the curve tool.

## Before you start
- Write a one-line design: **what problem does this enemy pose, and what is the counter?** ("Charges in a straight line; sidestep it.") If the counter is "shoot it more", redesign.
- Check it is not a borrowed character (`.cursor/rules/40-content-and-ip.mdc`).
- Pick its first wave from `docs/WAVE_PLAN.md`. Never introduce two new types in one wave.

## Steps

1. **Stats.** Add to `enemyStats` in `game.js`: `{r, hp, speed, damage, color}`. Keep HP in line with similar enemies. Final HP comes from the scaling formula, so do not pre-scale.
2. **Name.** Add to `enemyNames`.
3. **Cost.** Add to `cost` in `data/waves.js`. Rough guide: cost ≈ (hp / 38) × threat, where threat is 1 for walkers, 1.5 to 2 for ranged or fast, 2.5+ for charges, area attacks or summons.
4. **Intro line.** Add a one-sentence counter hint to `intros` in `data/waves.js`.
5. **Behavior.** Reuse existing patterns before writing new ones:
   - Ranged single shot: the spitter path in `enemyAttack()`
   - Radial burst: the `radial` path (inlaw, choir)
   - Cone volley: the `cone` or `boss` path
   - Charge: add the type to `charges` and set charge speed in `step()`
   - Melee arc: the brawler block in `step()`
   - Cloak: `isCloaked()`
   - Front shield: `shieldBlocks()`
   Put new pattern parameters (ranges, cooldowns, windups) in the enemy's `enemyStats` entry, not inline.
6. **Drawing.** Add a distinctive silhouette in `drawEnemy()`. It must read at a glance at radius 10 to 20. Windups and charges must be telegraphed (dashed line, ring or glow) at least .3 s before they hit.
7. **Waves.** Add it to the `mix` of its intro wave with `intro:'<type>'`, then to later waves.
8. **Link mode.** If the enemy has any state the drawing needs (phase, shield, charge), add it to the enemy fields in `publishMotion()`.
9. **Sim-safe.** No DOM calls in its logic. Use `run.rng()` for randomness.

## Bosses
Also:
- Add a `boss` entry on the act's wave 5 in `data/waves.js` with `type`, `hpMult`, `arriveAt`, `reward`.
- Add the type to `bosses` in `game.js`.
- Give it a phase change below 50% HP (faster cooldowns plus one escort burst), and for the Broadcast (the cycle boss), the `phases` array. Bosses in deeper cycles get more HP from `DFWaves.cycles`, but should also gain a new pattern by cycle 3, not only numbers.
- Boss bar must show its name and HP. For pairs (`partner`) show both.

## Elite modifiers
1. Add the modifier to `elites` in `data/waves.js` with `name`, `hpMult`, `color` and its specific fields.
2. Implement its effect once, keyed on `enemy.elite`, near the existing logic it extends (damage taken in the bullet hit code, death effects in the enemy cleanup filter in `step()`).
3. Draw: outline and glow in the modifier color. Prefix the name on the target lock.
4. Elites pay 3x credits and XP.
5. Add `elite` to `publishMotion()`.
6. Add it to `eliteTypes` on the first wave it should appear.

## Done when
- `node tools/curve.mjs --check` passes.
- With `?debug&wave=<intro wave>` the enemy spawns, its intro line shows, its attack is telegraphed, and it dies cleanly.
- A link guest sees it draw correctly.
- `npm test` passes. Log the addition in `docs/BALANCE_LOG.md`.
