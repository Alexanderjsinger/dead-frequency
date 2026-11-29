# Dead Frequency: agent guide

Read this first in every session. It is the short version. Detail lives in `docs/` and `.cursor/`.

## What this game is

A **horror** top-down shooter that runs in the browser, built for keyboard now and twin-stick mobile next. Plain JavaScript, canvas 2D, no build step, no framework. Solo, local duo on one keyboard, and a two-browser "frequency link" mode through the Node relay.

**The loop:** survive the wave, pick a route, spend at the outpost to grow stronger, go deeper. Every fifth wave is a boss; after wave 25 the run loops into a harder cycle, forever. **Death resets the run; the armory, the operator and wealth stay** (unlocks, upgrades, blueprints, credits, mastery, health and armor ranks, cards). Depth is the leaderboard.

**The current goal:** finish Part 1 (the 25-wave cycle, feel, mobile) and build Part 2 (endless cycles, melee, combo and Overload, room templates, the armory and bunker, operator vitals and cards, airdrops, bands, horror systems). The irreverent style (Mother-in-Law zombie, busty zombies, overweight characters, the pizza place, cheeky dialogue) is intentional: keep it. See `docs/DESIGN_CORE.md`, `docs/ARMORY.md` and `docs/ROADMAP.md`.

## Files

| File | Owns |
|---|---|
| `index.html` | DOM, HUD, dialogs, script tags (load order matters) |
| `game.js` | Everything else: data tables, run state, spawning, enemy AI, combat, outpost, drawing, input, net glue |
| `field-systems.js` | Throwables, perks, combat barks, records dialog |
| `terrain.js` | Cover generation, terrain movement (creek, ice, water), district and hospital painting |
| `progression.js` | `DF`: broadcasts (visual styles), contracts, relics, save hydration, mastery |
| `net.js` | `DFNet` relay client (host/guest) |
| `data/waves.js` | The 25-wave cycle, enemy costs, elites, scaling, economy, endless cycles and Distortions. Single source of truth for difficulty |
| `data/onboarding.js` | The first-session ladder: when a fresh profile first meets each system, and the line that teaches it. Budgets are checked by `tools/first-session-check.mjs` |
| `data/armory.js` | Everything ownable: guns, melee, throwables, airdrops, bands, combo, Overloads, upgrade tracks, insertion, vitals, Cores, cards |
| `tools/curve.mjs` | Checks and charts the difficulty curve over three cycles, and the economy and armory pacing |
| `docs/` | Roadmap, audit, wave plan, balance targets, balance log |

All scripts share one global scope. Shared helpers (`$`, `clamp`, `distance`, `W`, `H`, `run`, `arena`, `obstacles`) are globals defined at the top of `game.js`.

## Commands

The agent runs these itself. Do not ask the user to run terminal commands.

- `npm install` then `npm start`: serves the game on port 8741
- `npm test`: existing tests (contracts, save hydration, mastery, two-client room). Must stay green.
- `node tools/curve.mjs`: difficulty curve report. Writes `reports/curve.csv` and `reports/curve.html`.
- `node tools/curve.mjs --check`: fails if the curve breaks the targets in `docs/BALANCE_TARGETS.md`.

## Golden rules

1. **Tuning lives in data, not in logic.** Any number that changes difficulty goes in `data/waves.js` (or the existing tables at the top of `game.js`). No new magic numbers inside `step()`, `spawnEnemy()` or `addEnemy()`.
2. **One phase at a time, in the blueprint's order.** `harness/BLUEPRINT.md` sets the priority (it mixes Part 1 and Part 2 on purpose). Use `docs/ROADMAP.md`'s order only where the blueprint is silent. Finish a phase's acceptance checks before starting the next.
3. **Keep the save compatible.** The save key is `dead-frequency-v2`. Never rename it. New career fields must be added to `DF.blankCareer()` and validated in `DF.hydrate()`.
4. **Keep the link mode working.** Anything a guest must see (new enemy types, elite modifiers, hazards) must be sent in `publishMotion()` and read in `applyMotion()`.
5. **Bump the cache string.** Script and style tags use `?v=<name>`. When any JS or CSS file changes, change the version string on every tag in `index.html`.
6. **No new third-party characters, logos or film quotes.** See `.cursor/rules/40-content-and-ip.mdc`.
7. **Serve the design.** Every change serves a pillar in `docs/DESIGN_CORE.md`. Real design choices go through the `design-decision` skill. Changing what the game is about is the owner's call.
8. **Prove it.** After each change: `npm test`, `node tools/curve.mjs --check`, `node tools/first-session-check.mjs`, then load the game and play the affected waves (`?autostart` works).
9. **Protect the first session.** A feature that passes on its own can still make the first run harder to understand. Every ticket declares its `first_session` impact; new systems ship hidden from fresh profiles until they have a slot on the ladder (`data/onboarding.js`) and a one-line teach prompt. See `docs/FIRST_SESSION.md`. Nothing goes live while the first session fails.

## Where to look next

- `docs/ROADMAP.md`: the phases, with a ready-to-paste prompt for each
- `docs/AUDIT.md`: what is wrong today, with code locations
- `docs/WAVE_PLAN.md`: the 25 waves, act by act
- `docs/BALANCE_TARGETS.md`: the numbers the curve must hit
- `.cursor/skills/`: step-by-step procedures (add an enemy, add a weapon, design a wave, run the balance loop, add an arena hazard, game feel, close a phase)
- `THIRD_PARTY_NOTICES.md`: attribution for adapted material. Keep it updated when you adapt anything from outside the repo.
- `docs/ARMORY.md`: Part 2 systems and where each is borrowed from
- `docs/FIRST_SESSION.md`: what a brand-new player must get from their first session, the scorecard, and the release gate
- `docs/DESIGN_CORE.md`: what the game is for (fantasy, core loop, pillars, player, emotional target). Read it before any design work
- `docs/UNKNOWNS.md`: open risks and the spikes that test them
- `docs/decisions/`: design decision records; `docs/design-reviews/`: weekly design audits
- `docs/CONTROLS.md`: every binding for every device and both keyboard players
- `docs/DEBUG.md`: every debug URL flag
- `docs/EXTERNAL_REVIEWS.md`: outside skills and libraries already evaluated, and the decision on each
