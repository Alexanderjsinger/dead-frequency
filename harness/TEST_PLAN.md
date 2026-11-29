# Harness test plan

Run this after `harness/SETUP.md` and before you leave the loop unattended. It tests every guard rail with throwaway changes first, then one real ticket under supervision. Budget about 2 hours of wall time across a day; most of it is waiting.

Each test has a pass condition. If one fails, stop and fix it before the next stage. Pausing is always safe: `"paused": true` in `harness/control.json` on main.

---

## Stage A · Guard rails (all five automations OFF)

In the Cursor automations page, make sure all five are switched off. Then paste this into a Cursor Agent chat:

> Run Stage A of harness/TEST_PLAN.md for me. For each test, create the branch from origin/staging, make the change, push to GitHub, and open the pull request into staging (if you cannot open PRs, give me the "Create pull request" link). Then watch the "Agent gate" and "CI" runs on GitHub and report each test's result against its pass condition. Do not change any other files.

| Test | What Cursor does | Pass condition |
|---|---|---|
| A1 · CI works | Opens `agent/test-ci` adding one line to `docs/BALANCE_LOG.md` ("Harness test A1") | The `ci` check passes: syntax, `npm test`, curve for low, mid, high |
| A2 · Fast lane merges | Same PR as A1 (the log is fast-lane) | Within about 5 minutes of CI passing, "Agent gate" merges it into staging, and its log says "(fast lane)" |
| A3 · Protected paths stop | Opens `agent/test-protected` adding a blank line to `.cursor/rules/50-agent-harness.mdc` | Gate adds `needs-human`, comments mentioning you, and does not merge. Close the PR afterwards |
| A4 · Normal lane waits | Opens `agent/test-normal` changing one word in `README.md` | CI passes, gate log says "no QA pass", nothing merges. Leave it open for Stage B |
| A5 · Cache guard | Opens `agent/test-cache` changing one `?v=` value in `index.html` | CI fails at "Guard rails" with the cache-string message. Close the PR |
| A6 · Pause works | You set `"paused": true` in `harness/control.json` on main (small PR, merge it yourself). Cursor opens `agent/test-paused` with a fast-lane change | Gate log says "Harness is paused" and does not merge. Then set `"paused": false` (PR, merge) and confirm the gate merges it on its next run (within an hour, or trigger "Agent gate" from the Actions tab with "Run workflow") |
| A7 · Sync | After your merges into main in A6 | "Sync main into staging" ran green |

## Stage B · QA and Reviewer (turn on QA and Reviewer only)

1. Switch on the **QA** and **Reviewer** automations.
2. Push one empty commit to the A4 branch to re-run CI (ask Cursor: "Push an empty commit to agent/test-normal").

| Test | Pass condition |
|---|---|
| B1 · QA runs | Within about 15 minutes of CI passing, a "QA PASS" or "QA FAIL" comment appears, with a table, screenshots, a "Player view" line and the `df-qa` marker on its last line with the full commit SHA |
| B2 · Reviewer runs | A formal review (approve or request changes) on the same commit, plus a "Review: ..." comment |
| B3 · Gate merges | If both passed, the gate merges A4 into staging. If either failed, read why: a fair failure on a README tweak means the prompts are too strict; tell Cursor what to adjust in `harness/agents/qa.md` or `reviewer.md` and merge that yourself |
| B4 · Bot identity | In the gate's log, the QA and review were counted (if it says "no approval" while a Cursor approval is visible, add the exact bot login you see on the review to `trustedBotLogins` in `harness/control.json`) |

## Stage C · One supervised day (all automations on, lower caps)

1. In `harness/control.json` on main set `dailyRunCaps.builder` to `3` for today.
2. Switch on **Planner**, **Builder** and **Publisher**.

| Test | Pass condition |
|---|---|
| C1 · Planner | At its next scheduled time: a `[PLAN]` PR with 3 tickets that each name a pillar and have runnable acceptance checks, STATE filled in, merged by the gate on the fast lane. The first tickets should be Phase 1 work or a spike |
| C2 · Builder | Within 2 hours: one `[T-0001]` PR with every template section filled, including the QA plan with exact URLs |
| C3 · Full loop | QA and review on that PR, at most 3 fix rounds, then merged. If the Builder is asked to fix something, its next push shows "Fix round: 1" in the PR body |
| C4 · Publisher on merge | A `df/smoke` status on the staging commit, and a comment on the Harness log issue with the preview link |
| C5 · Nightly | At about 9:45 pm: a first-session report on the Harness log issue and a `df/first-session` status on the staging head; a digest with its "First session" line; and a "Release YYYY-MM-DD" PR into main only if smoke and the first session passed. Expect the first report to FAIL until Phase 1b lands: that is the point. The Planner's next run should then be in integration mode |
| C5b · Release gate | On the release PR, the `release-gate` check is red until the New player check is ticked (when the release has player-facing tickets), then green |
| C6 · Go live | Play the preview link. If you like it, merge the release PR. "Deploy live" pushes to the Cursor repo (or shows the manual step), and dead-frequency.apps.grok.bot updates |
| C7 · Spend | Next morning, Cursor Dashboard → Spending. Note the day's cost. Under $25 with 3 builder runs means the full caps will run somewhere between there and about double |

## Stage D · Go unattended

1. Set `dailyRunCaps.builder` back to `10` (or lower if C7 was high).
2. Approve or edit `docs/DESIGN_CORE.md` and write "Design core approved" in the blueprint.
3. Check the digest once a day. Your jobs: answer playtest gates and questions in STATE, handle `needs-human` PRs, and merge releases you like.

## Re-run after any harness change
Changes to `harness/agents/`, `harness/control.json` or `.github/workflows/` should re-run A2, A3 and A4 before you leave the loop alone again.
