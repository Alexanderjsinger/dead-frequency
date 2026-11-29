---
id: T-0000
title: Short imperative title
status: ready            # ready | done | cancelled  (in review and stuck are read from GitHub)
phase: 3                 # roadmap phase
size: S                  # S (< 150 lines) | M (< 450 lines). Never L: split it.
depends_on: []           # e.g. [T-0003]
needs_owner: false       # true if a protected file must change
skills: [design-wave]    # skills in .cursor/skills/ the builder should follow
type: feature            # feature | integration | spike | bug | polish
first_session: none      # none | hidden | introduces: <ladder id> | changes: <ladder id>  (docs/FIRST_SESSION.md)
pillar: 2                # pillar number from docs/DESIGN_CORE.md this serves (1-5)
design_choice: false     # true if the builder must choose a design (use the design-decision skill)
unknown: null            # for spikes: the UNKNOWNS.md id this answers, e.g. U-01
---

## Goal
One or two sentences in player terms. What will feel different? How does it serve the pillar?

For spikes: the one question it answers, what is out of scope, and the success and failure signals.

## First session
For `introduces` or `changes`: the ladder slot (`run1.wave:3`), the trigger (`enemyClose`), and the teach line (12 words or fewer). For `hidden`: where a fresh profile could have seen it, and how it stays hidden. For `none`: one line on why a new player would not notice.

## Scope
- What to change, file by file, as specifically as you can.
- Data changes go in `data/waves.js` with old → new values.

## Out of scope
- Things a builder might be tempted to do that belong in another ticket.

## Acceptance checks
Each one must be checkable by the QA agent alone.
1. `npm test`, `node tools/curve.mjs --check` and `node tools/first-session-check.mjs` pass.
2. `?autostart&debug&wave=N` → what should be seen, concretely.
3. ...

## Notes
Links to the roadmap section, design docs, earlier tickets or balance log entries.
