---
name: game-feel
description: Add or tune game feel in Dead Frequency (screen shake, hit-stop, flashes, squash and stretch, knockback, impact tiers, reduced-motion settings) for the canvas renderer without breaking the headless sim. Use when asked to make hits, kills, explosions, bosses or the player feel more impactful, or to add accessibility options for motion and flashing.
---

# Game feel

Adapted for Dead Frequency's plain canvas renderer from the `game-feel` skill in gamedev-skills/awesome-gamedev-agent-skills (Apache-2.0). See `THIRD_PARTY_NOTICES.md`. The numbers below are starting points to tune by playing, not final values.

## Principle
Feedback is layered. One impact stacks several small responses inside about 100 ms: a sound event, a flash, particles, a little shake, maybe a hit-stop. No single effect should carry the moment on its own.

## Keep the sim clean
- **Drawing-only effects** (shake, flashes, squash, particles, number pops) live in a `feel` object outside `run` and are applied in `draw()` only. The headless sim never reads them.
- **Hit-stop changes game time**, so it is sim state: `run.timeScale` and `run.hitStop` (seconds of real time left). `step(dt)` multiplies `dt` by `run.timeScale`. Trigger it from sim events so the sim stays deterministic. The sim may run with `run.feel = false`, which makes hit-stop a no-op.
- Simulation code requests feel through events: `emit('feel', {tier:'medium', x, y})`. The browser layer turns that into shake, flash and particles.

## Impact tiers

| Tier | Use for | Trauma added | Particles | Hit-stop | Extra |
|---|---|---|---|---|---|
| small | Bullet hits, drifter kills | .15 | 3 to 4 | none | 1-frame white tint on the enemy (exists as `enemy.hit`) |
| medium | Elite kills, barrel blasts, shotgun point-blank, player hurt | .4 | 6 | .05 s | |
| large | Boss phase change, boss kill, Warden kill, volatile chain | .8 | 30 | .12 s | .06 s full-screen white flash |

Fire each tier once per impact, never once per pellet or per tick of fire damage.

## Screen shake (trauma model)
- `feel.trauma` is clamped to 0 to 1 and decays at 1.2 per second.
- Shake strength is `trauma * trauma`.
- Offset: up to 12 px horizontally and 8 px vertically. Roll: up to .1 rad (keep roll at 0 by default; top-down games read roll as nausea quickly).
- Sample smooth noise (sum of two sines with different frequencies per axis), not a new random value per frame, which buzzes.
- Apply it as a `ctx.translate` at the start of `draw()`, after drawing nothing else. Draw the HUD outside the shaken transform.

## Hit-stop
- `run.timeScale = .05` for the hit-stop duration, counted down in real time (frame `dt` before scaling), then back to 1.
- Never stack: a new hit-stop replaces the old one if longer, otherwise it is ignored.
- Input is still read during hit-stop and queued, so the player never feels input eaten.

## Squash and stretch, knockback, number pops
- Pop on spawn or on a big hit: scale `(1.3, .7)` then ease back to 1 over .18 s with a back-out curve. Draw-only.
- Knockback is gameplay (sim) and belongs to weapon traits (see `add-weapon`). Feel adds only the visual skid particles.
- Damage numbers: optional, off by default. If added, cap at 12 on screen.

## Accessibility (required)
Add a settings toggle, saved in the career, named "Reduce motion and flashing":
- Shake strength × .25, no roll
- No full-screen flashes; use a border glow instead
- Hit-stop unchanged (it is timing, not motion)
Respect `prefers-reduced-motion` as the default for new players. Add the setting to `DF.blankCareer()` and `DF.hydrate()` with a test.

## Pitfalls
- Shake applied to the player position instead of the camera. It must not move gameplay.
- Per-frame random shake (buzzing). Use smooth noise.
- Hit-stop on every bullet. The game turns to syrup.
- Effects that never decay back to neutral.
- Effects that hide telegraphs. Charge lines, windup rings and spitter glows must stay readable at full shake.
- Feel that only fires for the slot 0 operator. Duo and link guest both need it; send `feel` events in `publishMotion()`.

## Debug
- `?debug&nofeel` disables all feel effects, for comparing before and after.
- QA compares a 30 s clip of wave 1 and a boss phase change with feel on and off.

## Done when
- Every tier fires where the table says and nowhere else.
- The reduced-motion toggle works and persists. Telegraphs stay readable at full shake.
- `node sim/headless.mjs` gives the same result with feel on and off for the same seed.
- `npm test` and `node tools/curve.mjs --check` pass.
