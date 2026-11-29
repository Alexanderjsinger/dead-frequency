# The build loop

Five Cursor automations keep building Dead Frequency, a horror top-down shooter with an endless descent and a persistent armory, while you are away. You write the blueprint and promote releases. They do the rest.

```
 You                     Agents (Cursor automations)                      GitHub
 ───                     ───────────────────────────                      ──────
 BLUEPRINT.md ──────▶ PLANNER  (2x/day) writes tickets ──▶ [PLAN] PR ──▶ gate: CI only ──▶ staging
                         │
                         ▼
                      BUILDER  (every 2h) takes 1 ticket ──▶ [T-0007] PR into staging
                         ▲                                         │
                         │                                    CI runs
                         │                         ┌───────────────┴───────────────┐
                         │                         ▼                               ▼
                         │                   QA (on CI done)                REVIEWER (on CI done)
                         │                   plays the preview,             reads the diff,
                         │                   posts PASS/FAIL                approves or requests changes
                         │                         └───────────────┬───────────────┘
                         └──── fixes (up to 3 rounds) ◀── fail ────┤
                                                                   │ pass + approved
                                                                   ▼
                                                     AGENT GATE (GitHub workflow) merges ──▶ staging
                                                                                                 │
                      PUBLISHER (on every merge) smoke-tests the staging preview ◀────────────────┘
                      PUBLISHER (nightly) opens a release PR into main + daily digest
                                                                   │
 You ◀── one click: merge the release PR ──────────────────────────┘ ──▶ main ──▶ live
```

## Who does what

| Role | Runs | Does | Never |
|---|---|---|---|
| **Planner** | 2x a day | Turns the blueprint into small tickets with acceptance checks. Keeps `STATE.md` current. Asks you questions in STATE when the blueprint is unclear | Writes game code |
| **Builder** | Every 2 h, and when its PR gets feedback | Takes one ready ticket, builds it, runs every check, opens a PR. Fixes its PR when QA or the Reviewer sends it back (3 rounds max) | Comments, merges, edits tickets |
| **QA** | When CI finishes on a PR | Runs tests and the sim, plays the PR's preview link in a browser, checks every acceptance item plus regressions, posts PASS or FAIL with screenshots | Changes code |
| **Reviewer** | When CI finishes on a PR | Reads the diff against the ticket and the rules. Approves or requests changes with a numbered list | Changes code |
| **Publisher** | On every merge, and nightly | Smoke-tests staging and marks it healthy or broken. Opens a release PR into `main` with the changelog. Posts the daily digest | Merges |
| **Agent gate** | GitHub workflow | Merges a PR into staging only when CI is green, QA passed and the Reviewer approved, all on the same commit. Plan PRs need only CI | Merges into main |

## Design layer
- `docs/DESIGN_CORE.md` says what the game is for: fantasy, core loop, five pillars (with what each sacrifices), player, mood. Every ticket names a pillar, and the Reviewer checks it.
- **Playtest gates** on six phases. When one finishes, the loop asks you to play and answer proceed, tune or rethink in the blueprint, and holds work that depends on it. Everything else keeps going.
- **The first session is a gate.** Every ticket says whether a new player would notice it. New systems ship hidden until they have a slot on the ladder (`data/onboarding.js`) and a one-line teach prompt. Every night an agent plays a fresh profile blind and scores the session (`docs/FIRST_SESSION.md`). A failing score, or four player-facing merges without a pass, switches the loop to integration work only, and a release cannot go live without a pass plus your New player check.
- **Spikes** test the riskiest unknowns cheaply before the phases they could derail.
- A **weekly design audit** (Sunday) scores the pillars, names one thing to remove and one bold move, and sends them to you as proposals. Agents never act on them without your approval.

## Guard rails

- **Agents cannot change their own rules.** The role prompts, control file, gate, rules and skills in `.cursor/`, the judge (`tools/curve.mjs`), balance targets, notices and blueprint are protected paths. A PR touching them stops and waits for your `human-approved` label.
- **The gate runs from `main`.** A PR cannot edit the workflow that judges it.
- **Only you merge into `main`.** The live site only changes when you merge a release PR. `Deploy live` then pushes main to the Cursor-hosted repo, never with force.
- **One builder PR at a time**, under 450 changed lines, so reviews stay sharp and nothing piles up.
- **Broken staging stops new work.** If the Publisher's smoke test fails, the Builder's next run is a hotfix.
- **Daily run caps** per role in `control.json`, plus a monthly spend limit in Cursor.
- **Pause switch:** set `"paused": true` in `harness/control.json` on main. Every agent and the gate stop on their next run.

## Where you look

| You want to | Go to |
|---|---|
| See today's progress | The Harness log issue on GitHub (daily digest) |
| Try the latest build | The staging preview link (in the digest and release PR) |
| Publish to live | The open "Release ..." PR → **Merge** (the Deploy live workflow then pushes main to the Cursor repo that hosts the live site) |
| Answer agent questions | `harness/STATE.md` → "Questions for the owner" |
| Unblock something | PRs labeled `needs-human` |
| Change direction | Edit `harness/BLUEPRINT.md` |
| Stop everything | `harness/control.json` → `"paused": true` |
| Answer a playtest gate | `harness/BLUEPRINT.md` → "Gate answers" |
| Test the loop | `harness/TEST_PLAN.md` |
| Set up the server (Phase 22) | `harness/SETUP.md` Step 10 |

GitHub emails you for PRs and labels by default, and the GitHub mobile app can merge a release from your phone.
