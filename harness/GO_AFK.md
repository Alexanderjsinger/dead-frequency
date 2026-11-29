# Go AFK: runbook

The path from "kit in hand" to "the loop builds Dead Frequency on its own". Cursor's agent follows this file. The owner only does the steps marked **OWNER**, which need a browser and the owner's accounts.

Rules for the agent running this runbook:
- Do the steps in order. After each step, write one line: done, skipped (why), or blocked (what the owner must do).
- Never paste or store tokens, keys or passwords. If a step needs one, it is an **OWNER** step.
- Never merge into `main` yourself. Open the PR and tell the owner it is ready to merge.
- If something fails twice, stop and report what failed, what you tried, and the smallest owner action that would unblock it.
- When you stop for the owner, end with a short checklist of exactly what they need to click, with links, then wait.

---

## Stage 1 · Install the kit (agent)

1. Confirm the working copy is the **GitHub** repo (`git remote -v`). If the Cursor-hosted remote is the default, follow `harness/SETUP.md` Step 1 to make GitHub the default remote and keep the other as `cursor`. Make sure both `main` branches point to the same commit. Never force-push.
2. Run every step of the prompt in `APPLY.md` (restore any of the owner's existing values, add `data/armory.js` to `index.html`, run all checks, audit the build against every roadmap phase and mark statuses, audit `docs/DEBUG.md`).
3. Commit on `kit/complete`, push, and open a PR into `main` titled "Complete build kit and agent harness: endless descent and armory". Wait for CI. If CI fails, fix and push until it passes.
4. **OWNER:** merge that PR on GitHub.

## Stage 2 · Prepare GitHub (agent first, then owner)

5. Create the `staging` branch from `main` if it does not exist (`git push origin main:staging`).
6. If the `gh` CLI is signed in, create the labels `needs-human` (red), `human-approved` (green) and `agent` (grey), and open the pinned issue "Harness log" (body: "Daily digests and merge notes from the build loop."). Note its number. If `gh` is not signed in, add these to the owner checklist instead.
7. Check that `.github/workflows/` on `main` contains `ci.yml`, `agent-gate.yml`, `sync-staging.yml`, `deploy-live.yml`, `deploy-server.yml` and `release-gate.yml`, and that the "Sync main into staging" workflow ran green after the Stage 1 merge.
8. Write the owner checklist for Stage 3 from `harness/SETUP.md` Steps 2 to 6, leaving out anything already done in steps 5 to 7. Include the exact values to use (`ownerLogin` is `Alexanderjsinger`). Then stop and wait.

## Stage 3 · Accounts and automations (OWNER, about 40 minutes, all in a browser)

Follow the checklist the agent wrote. In short, from `harness/SETUP.md`:
- GitHub: Actions read and write permissions; rulesets for `main` and `staging`; labels and the Harness log issue if the agent could not make them.
- GitHub fine-grained token for the agents (Step 4).
- Netlify site deploying `staging`, with deploy previews on (Step 3). Note the site address.
- Cursor: GitHub connected; spend limit $750 a month; secret `GH_TOKEN`; the five automations from Step 6, created **switched off**.
- Tell the agent: "Stage 3 done. Preview URL is `<address>`. Harness log issue is `#<number>`."

## Stage 4 · Fill in and test the guard rails (agent, automations still off)

9. Put the preview URL and issue number into `harness/control.json`, open a PR into `main` titled "Harness values", wait for CI, and ask the owner to merge it (**OWNER:** merge).
10. Run **Stage A** of `harness/TEST_PLAN.md` (tests A1 to A7) and report each result against its pass condition. For A6, open the pause and unpause PRs into `main` and ask the owner to merge each one.
11. If any A test fails, fix what you can in a PR (workflows are protected, so the owner merges), re-run the test, and report.
12. When Stage A passes, tell the owner: "Stage A passed. Switch on the QA and Reviewer automations, then tell me." Wait.

## Stage 5 · QA and Reviewer live (agent, after the owner switches them on)

13. Run **Stage B** of `harness/TEST_PLAN.md` (B1 to B4) using the `agent/test-normal` PR from Stage A. Report the results. If the bot login on the reviews differs from `trustedBotLogins`, open a PR into `main` to add it and ask the owner to merge.
14. When Stage B passes, open a PR into `main` setting `dailyRunCaps.builder` to `3` (supervised day) and ask the owner to merge it. Then tell the owner: "Stage B passed. Merge the caps PR, then switch on Planner, Builder and Publisher. The supervised day starts at the Planner's next run." Stop. The loop takes it from here.

## Stage 6 · Supervised day (the loop runs; owner checks in once or twice)

The automations do the work. The owner checks:
- The Planner's first `[PLAN]` PR merged and `harness/STATE.md` shows phase statuses and the next tickets (blueprint priority: finish Phase 1 first).
- One `[T-0001]` PR went through QA and review and merged.
- The Harness log issue has a digest, and a "Release" PR appeared in the evening.
- Cursor Dashboard → Spending for the day's cost.

If anything looks wrong: set `"paused": true` in `harness/control.json` on `main`, then ask the agent in Cursor to diagnose from the Actions logs and PR comments.

## Stage 7 · Go AFK

15. **OWNER**, next day, in Cursor: "Run Stage 7 of harness/GO_AFK.md."
16. Agent: read the last 24 hours (merged PRs, QA and review comments, the digest, gate runs) and write a short readiness report: what worked, anything that misfired, the day's run counts. If all is well, open a PR into `main` setting `dailyRunCaps.builder` back to `10` (or lower if the owner said spending was high) and ask the owner to merge it.
17. **OWNER:** merge it. The loop is now unattended.

## While AFK, the owner's only jobs
- On "Release" PRs with player-facing changes, play the preview with `?debug&fresh` for ten minutes and tick the New player check (or leave a note). Then merge the ones you like (this publishes to the live site through `Deploy live`).
- Answer playtest gates in `harness/BLUEPRINT.md` under "Gate answers".
- Answer questions in `harness/STATE.md` and handle `needs-human` PRs.
- Do Step 10 of `harness/SETUP.md` (Cloudflare) when the digest says Phase 22 is next.
- Pause any time with `"paused": true`.
