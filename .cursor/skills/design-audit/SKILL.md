---
name: design-audit
description: Run a structured design audit of the current Dead Frequency staging build against docs/DESIGN_CORE.md (pillar support, core loop dead steps, fairness, run ending, session length, one thing to remove, one bold move) and write proposals for the owner. Use for the Planner's weekly audit, before a playtest gate, or when the owner asks how the game is shaping up.
---

# Design audit

A design audit looks at the game as a player would, against the design core, and turns what it finds into **proposals**. It never changes the game. The owner decides.

## Inputs
- `docs/DESIGN_CORE.md`, `docs/WAVE_PLAN.md`, `docs/UNKNOWNS.md`, the latest `docs/design-reviews/` file
- The staging preview, played for 10 to 15 minutes: wave 1, the newest act's first wave (`?debug&wave=N`), and the newest boss
- The latest curve report, sim report and any run logs in `reports/playtests/`
- PRs merged since the last audit

## The audit, in order

1. **Pillar scorecard.** For each of the five pillars: score 1 to 5 for how well the current build supports it, one line of evidence from play or reports, and the biggest thing working against it.
2. **Core loop check.** Walk the five loop steps (read, move and shoot, survive the spike, scavenge, escalate). Name any dead or weak step: a step where the player has no real decision, waits, or does the same thing every time.
3. **Fairness check.** List the last 5 ways you went down. For each: was it telegraphed? Could you have avoided it? Was it readable without color? Any "no" is a finding.
4. **The ending.** Look at the death screen and the cycle milestone. People remember a run by its peak and its end (here, usually a death): does the end show what happened, what killed you, and a reason to go again?
5. **Session check.** How long did a run take in the sim and run logs, and does it fit the persona's tolerance profile?
6. **One thing to remove.** Name the single removal (a mechanic, step, rule, reward type, UI step or feature) that would most improve clarity, pacing or focus. Say what improves and why, what is lost, a way to keep the value, and a verdict: remove now, prototype without it, or keep and cut only if testing confirms.
7. **One bold move.** Where is the design timid or forgettable? Pitch one retellable moment that fits the core fantasy ("the relay goes silent and you hear them before you see them"), then its smallest buildable version and what it would cost. Check it against the pillars' sacrifices and say honestly if it is over-scoped.
8. **Unknowns.** Update `docs/UNKNOWNS.md`: anything resolved, anything new from play.

## Output
Write `docs/design-reviews/YYYY-MM-DD.md` with the eight sections above, then a **Proposals** list. Each proposal has a one-line summary, the pillar it serves, a size (S or M), and "ticket if approved". Add the top three proposals to "Questions for the owner" in `harness/STATE.md`.

## Rules
- Do not open tickets for proposals until the owner approves them in the blueprint. Bug-level findings (an unfair death, an unreadable telegraph) are the exception: they become S2 or S3 bug tickets right away.
- Be specific. "Combat feels flat" is not a finding. "Wave 7 Heavies die before their charge telegraph finishes, so the charge never matters" is.
- Keep it to one page plus the proposals.
