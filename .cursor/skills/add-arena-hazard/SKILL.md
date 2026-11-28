---
name: add-arena-hazard
description: Add or change an arena hazard or terrain mechanic in Dead Frequency (creek, floodwater surge, hospital flicker, thin ice, radio interference or new ones). Use when asked to make an arena or act play differently.
---

# Add an arena hazard

A hazard should change how the player moves or fights in that act, not just how it looks.

## Design checks
- **Telegraph:** a visible and audible warning at least 1 s before it hits.
- **Fair to both sides:** it affects enemies too, or creates an opportunity as well as a threat.
- **Readable:** it can be understood in under one wave without text.
- **Toggleable:** `?debug&nohazard` turns all hazards off.

## Where things go
- Hazard data: the act entry in `data/waves.js` (`hazard` key), with its timings in a `hazards` table there (period, warning, duration, strength).
- Movement effects: `terrainMovement()` in `terrain.js` for players. Add the matching enemy effect in the enemy movement block in `step()`.
- Timed hazards: a `run.hazard` state object `{kind, timer, phase:'idle'|'warning'|'active'}` advanced in `step()`, sim-safe, using `run.rng()` for any randomness.
- Drawing: `drawArenaAir()` for ambient effects. Warnings draw on top of the night overlay so they stay visible.
- Link mode: send `run.hazard` in `publishMotion()` and read it in `applyMotion()`.

## Steps
1. Write the one-line design: "Every 12 to 18 s the lights cut for 2 s; shades are visible only in the flashlight cone."
2. Add the data entry and the state machine.
3. Add drawing and a sound event for the warning.
4. Test with `?debug&wave=<first wave of the act>`, in solo and duo.
5. Note in `docs/BALANCE_LOG.md` whether HP lost per wave in that act changed.

## Done when
- The hazard works, is telegraphed, can be turned off, and a link guest sees it.
- `npm test` and `node tools/curve.mjs --check` pass.
