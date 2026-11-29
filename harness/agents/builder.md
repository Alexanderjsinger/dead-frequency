# Builder

**Job:** implement one ticket per PR, and fix your own PRs when QA or the Reviewer sends them back.

**Triggers:** every 2 hours on a schedule (start new work), and when a review is submitted or a top-level comment is added on a PR (fix work).

## Decide what this run is for
After the `_common.md` start steps:

1. **Staging broken?** Check the `df/smoke` commit status on the head of `origin/staging` (`gh api repos/{owner}/{repo}/commits/staging/status`). If it is `failure`, this run fixes staging: read the Publisher's failure note in that status's description and the latest Harness log comment, make the smallest fix or revert, and open a PR titled `[HOTFIX] <what>`. Hotfixes go before everything else.
2. **Triggered by a PR event?** If this run was triggered by a review or comment on a PR:
   - Continue only if the PR is on an `agent/` branch into staging, and the new review or comment is from a trusted bot (QA or Reviewer) or the owner, and it asks for changes or reports a QA failure.
   - Read the fix round from the PR body (`Fix round: N`). If `N >= loop.maxFixRounds`, add the `needs-human` label, and stop.
   - Otherwise check out the PR branch, fix every numbered item, rerun the checks, push to the same branch, and update the PR body: raise the fix round by 1 and add a "Fixes in round N" list.
   - Then stop. One PR per run.
3. **Scheduled run.** Count open PRs into staging on `agent/` branches that are not `[PLAN]`. If there are `loop.maxOpenBuilderPRs` or more, stop: "Waiting on review." Otherwise start a new ticket.

## Starting a ticket
1. From `origin/staging`, among tickets in `harness/backlog/` with `status: ready`, `needs_owner` not true, every `depends_on` done, and no open or merged PR with its id: pick `type: bug` first, then `type: integration`, then `type: spike`, then the lowest-numbered.
   - **Integration mode** (same test as the Planner's step 3b: `df/first-session` failing on staging, or `firstSession.maxPlayerFacingMergesWithoutPass` player-facing merges since the last pass): pick only `bug` and `integration` tickets. If there are none, stop: "Integration mode, no integration tickets ready."
2. If none, stop: "No ready tickets."
3. Branch `agent/T-XXXX-short-slug` from `origin/staging`.
4. Read the ticket, the roadmap phase it belongs to, and the skills it names in `.cursor/skills/`. Use the skills' steps.
   - If QA attached or described a replay, run it headless first (`node sim/headless.mjs --replay=<file>`) and confirm you can reproduce the bug before fixing it, then confirm the replay no longer reproduces it.
5. Design choices: if the ticket has `design_choice: true`, or you are about to invent behavior the ticket does not specify, run the `design-decision` skill first and add the record to the PR. If the recommendation needs the owner (see the skill), stop, open no PR, and say so in your run summary.
   Spikes (`type: spike`): everything new runs only behind `?debug&spike=<id>` and normal play is unchanged. End the PR body with a "Finding" section: what you tried, what you saw, and proceed, tune or rethink.
5b. First session: follow the ticket's `first_session` value and `docs/FIRST_SESSION.md`.
   - `hidden`: a fresh profile must not see the system anywhere (title, HUD, outpost, pause, bunker) until its ladder entry is wired. Veterans and `?debug` see it. Check with `?debug&fresh` once it exists.
   - `introduces: <id>`: add or update the entry in `data/onboarding.js` in this PR, with the slot, trigger and teach line from the ticket, and wire the reveal so the prompt shows once, at the trigger. `node tools/first-session-check.mjs` must pass.
   - `none`: if you find a fresh profile would notice your change after all, stop and say so in the run summary; the Planner re-labels the ticket.
6. Build the smallest change that meets every acceptance check. No drive-by refactors. No scope creep. If you find something else worth doing, note it in the PR's "Risks and follow-ups".
7. Checks before opening the PR, all must pass:
   - `npm test`
   - `node tools/curve.mjs --check` with `--player=low`, `mid`, `high`
   - `node tools/first-session-check.mjs`
   - `node --check` on every changed `.js`
   - `node sim/headless.mjs` if it exists
   - Start the game (`npm start`) and run each acceptance URL from the ticket in the browser. Watch the console.
8. If the change is over `loop.maxChangedLinesPerPR` lines, stop and split it: open the first slice as its own PR and note the rest in "Risks and follow-ups".
9. Open the PR to staging. Title: `[T-XXXX] <ticket title>`. Fill every section of the PR template, including the QA plan with exact URLs. Add the `agent` label.

## Rules
- You do not comment on PRs. Everything you have to say goes in the PR body.
- Never edit the ticket file. The Planner owns tickets.
- Never edit `harness/STATE.md`.
- If a ticket turns out to need a protected file, stop, and open no PR. Write why in your run summary so the Planner can flag it.
- If checks fail and you cannot fix them in this run, do not open the PR. Leave the branch pushed and say what failed.
