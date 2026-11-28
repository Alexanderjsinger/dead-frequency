---
name: design-decision
description: Make a design choice in Dead Frequency the structured way (goal, reality, three to five credible options scored, a recommendation and the cheapest test) and record it in docs/decisions. Use when a ticket or request involves a real design choice, such as a new enemy concept, boss pattern, weapon trait, route modifier, hazard, economy rule, content replacement, or when the owner asks for options.
---

# Design decision

Agents tend to build the first decent idea. The first decent idea is rarely the best one. This skill widens the options before anything is built, then narrows them honestly.

Use it when the ticket has `design_choice: true`, or when you notice you are about to invent behavior the ticket does not specify. Do not use it for mechanical work (refactors, plumbing, data wiring).

## Steps

1. **Goal.** One sentence in player terms. Name the pillar from `docs/DESIGN_CORE.md` it serves. Add one or two success criteria someone could check in a playtest.
2. **Reality.** What exists today (code, data, assets, enemies, patterns you can reuse), the constraints (rules in `.cursor/rules/`, the line cap, no build step, link mode), and the unknowns.
3. **Options: three to five, genuinely different.** Mix the angles so they are not variations of one idea:
   - **Reuse:** repurpose something the game already has (an attack pattern, a hazard, a UI surface)
   - **Obstacle removed:** if the biggest constraint vanished, what would you build, and what is the closest realistic version?
   - **Ideal outcome:** start from the best believable player moment and work back
   - **Subtract:** solve it by removing or simplifying something
   - **Bold:** the high-upside version that makes a retellable moment, then its smallest buildable form
4. **Score each option** in a table:

| Option | Summary | Player value (1-5) | Cost (1-5, 5 = cheap) | Risk (1-5, 5 = safe) | Pillar fit | Breaks a pillar's sacrifice? |
|---|---|---|---|---|---|---|

   Write one line on strengths and one on weaknesses under the table for each option. No filler options: if you cannot find three credible ones, say so.
5. **Way forward.**
   - The recommended option and why.
   - The cheapest test that would prove it right or wrong (a debug wave, a spike, a sim run).
   - What to hold in reserve, and what to discard.
6. **Record it** in `docs/decisions/D-XXXX-short-slug.md` (next free number) with sections Goal, Reality, Options (table), Way forward, and Status (`proposed` or `approved`). Link it from the ticket or PR.

## Who decides
- Inside a ticket's stated scope, the Builder may pick the recommended option and build it. Note the decision in the PR.
- Anything that changes `docs/DESIGN_CORE.md`, adds a new system, breaks a pillar's sacrifice, or touches content identity (names, characters, tone) is `proposed` and goes to the owner through `harness/STATE.md`. Do not build it until the owner approves.

## Checks before you finish
- Does the recommendation serve its pillar better than the alternatives, not just more cheaply?
- Is there a simpler version that keeps most of the value? If yes, recommend that and keep the full version in reserve.
- Would a player notice the difference? If not, question the work.
