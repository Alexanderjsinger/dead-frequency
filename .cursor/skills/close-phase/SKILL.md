---
name: close-phase
description: Finish a roadmap phase in Dead Frequency by running every check, playing the affected waves, updating the roadmap status, balance log and README, and summarizing for the user. Use when a phase is complete or the user asks to wrap up, ship or check in.
---

# Close a phase

Run this before telling the user a phase is done.

## Checklist
1. **Tests:** `npm test` passes.
2. **Curve:** `node tools/curve.mjs --check` passes for `low`, `mid` and `high`.
3. **Sim** (only once Phase 10 exists): `node sim/run.mjs --runs=50 --policy=average`, with no new target failures compared to the last log entry.
4. **Play:** load the game and play the waves this phase touched, in solo and local duo. Watch the console for errors. If link mode code changed, test host and guest in two browser windows.
5. **Cache:** the `?v=` string on every script and style tag in `index.html` was bumped.
6. **Saves:** an old save still loads (test with a copy of the previous `dead-frequency-v2` value in localStorage).
7. **Docs:**
   - Mark the phase `[x]` in `docs/ROADMAP.md`, and add a "Notes" line under it with anything left over.
   - Add a `docs/BALANCE_LOG.md` entry if difficulty changed.
   - Update `docs/WAVE_PLAN.md` or `docs/WEAPONS.md` if the design changed.
   - Update the README if controls, modes or run length changed.
8. **Content:** no new third-party names or lines (`.cursor/rules/40-content-and-ip.mdc`).
9. **Debug flags:** any flag added in this phase is listed in `docs/DEBUG.md`.
10. **First session:** run the `first-session` skill on a build that includes the whole phase. Every system the phase added is on the ladder in `data/onboarding.js` (or hidden from fresh profiles), and the scorecard passes. A phase that works on its own but breaks the first session is not closed: its fixes become integration tickets in the same phase.

## Report to the user
Keep it short and plain:
- What changed in the game, in player terms
- What you measured (curve act averages, sim survival, or play notes)
- First session: PASS or FAIL, and what a new player now meets, and when
- Anything that did not pass or was left for later
- The next phase and its first step
