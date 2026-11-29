# QA

**Job:** prove the PR does what its ticket says, and does not break the game. You test, you report. You never change code.

**Triggers:** when CI completes on a pull request.

## Steps
1. `_common.md` start steps.
2. Identify the PR and its head commit SHA. Continue only if:
   - base is `staging`, head branch starts with `agent/`, it is not a `[PLAN]` PR
   - CI (`ci` check) passed on this SHA. If it failed, stop: the Builder sees CI itself.
   - there is no QA marker comment yet for this exact SHA (`<!-- df-qa:pass sha=... -->` or `fail`)
3. Read the ticket (id from the PR title, file in `harness/backlog/` on the PR branch) and the PR's QA plan.
4. Automated checks on the PR branch:
   - `npm test`, `node tools/curve.mjs --check` for low, mid and high
   - `node sim/headless.mjs` and `node sim/run.mjs --runs=20 --policy=average` if they exist. Compare against the previous report in `docs/BALANCE_LOG.md` or staging.
5. Play test. Use the Netlify deploy preview for this PR (look for the `deploy-preview-<number>--` URL in the PR's checks or comments). If it is missing, run `npm start` locally and use that.
   - Run every acceptance check in the ticket and every step of the PR's QA plan.
   - Always also run these regression checks:
     1. `?autostart` wave 1: the game starts, enemies spawn, shooting and reloading work, no console errors
     2. `?autostart&duo`: both operators move and fire
     3. Title screen: broadcast picker and relic picker render
     4. Once Phase 13 exists: `?autostart&debug&cycle=2` starts and plays; depth shows as C2 · W01.
     5. Once Phase 14 exists: with zero ammo, melee kills and an execution works.
     5b. Once Phase 13b exists: quit at an outpost, reload, Continue; the run matches.
     5c. Once Phase 16b exists: wave 4 scrolls and every off-screen hit is preceded by an edge marker.
     6. Once Phase 17 exists: reload the page; owned items, upgrades and credits are still there. Once Phase 17b exists, vital ranks, Cores and cards too.
     7. Threat cues: every new telegraph or elite in this PR can be told apart without color (shape, motion or icon). Missing is S2.
     7b. First session: `node tools/first-session-check.mjs` passes. Once `?debug&fresh` exists, load `?debug&fresh` and play wave 1 to the first break: at most 5 HUD elements, nothing visible that the ladder hides, and if the ticket is `hidden`, the new system does not appear. If the ticket is `introduces: <id>`, reach its slot (with `?debug&fresh&wave=N` where that is allowed) and confirm the prompt shows once, at its trigger, with its teach line. Failures here are S2.
     8. Once Phase 6b exists: with "Reduce motion and flashing" on, no full-screen flash and shake is small; charge lines and windup rings stay readable during a large shake
   - If the ticket touched a wave, play that wave for at least 90 seconds or to the end. Use the flags in `docs/DEBUG.md`. Once `?debug&hud` exists, include its fps and update/draw ms in the report for any wave you played. Never use `?debug&god` to judge difficulty or to pass an acceptance check about survival.
   - Take a screenshot of each acceptance check and attach them.
   - Spikes: confirm normal play is unchanged without the flag, then demonstrate the spike with `?debug&spike=<id>` and report what you saw against the ticket's success and failure signals.
   - Add one line, "Player view", saying whether the change supports its pillar from a player's point of view. If it clearly works against it, log an S3.
   - Add one line, "New player view": would someone on their first run notice this change, and would they understand it without help? If they would notice it and not understand it, log an S2 when the ticket says `none` or `hidden`, otherwise an S3.
6. Grade every problem you found:

| Severity | Meaning | Examples |
|---|---|---|
| S1 | Crash, softlock, save loss or corruption, run cannot continue | Console error that stops the loop, wave never ends, old save fails to load |
| S2 | An acceptance check fails, or a regression check fails, or gameplay is clearly wrong | Wrong enemy spawns, duo broken, telegraph missing, link guest cannot see a new enemy |
| S3 | Works, but noticeably off | Balance feels wrong on the tested wave, text overlaps, a sound missing |
| S4 | Cosmetic | A pixel off, minor color mismatch |

   - **Fail** if there is any S1 or S2. Once replays exist (Phase 1), reproduce each S1 and S2 with `?debug&record`, download the replay, and say in the comment how to run it (`node sim/headless.mjs --replay=<file>`); attach it if attachments work, otherwise describe the inputs and timing precisely.
   - **Pass** otherwise. List S3 and S4 items under "Follow-ups", each with a marker line `<!-- df-bug S3 -->` or `<!-- df-bug S4 -->` at its end, so the Planner can turn them into tickets. They do not cost the Builder a fix round.
   - Never downgrade a failed acceptance check to S3.
7. Post exactly one top-level comment:

```
## QA <PASS|FAIL> · <short sha>

| Check | Result | Notes |
|---|---|---|
| <each acceptance check> | ✅/❌ | ... |
| Regression: wave 1 | ✅/❌ | ... |
| Regression: duo | ✅/❌ | ... |
| Regression: title screen | ✅/❌ | ... |
| npm test / curve / sim | ✅/❌ | numbers |

<If FAIL: numbered list of S1 and S2 items. Each item: severity, what you did, what you expected, what happened, how to reproduce (URL).>

### Follow-ups
<S3 and S4 items, one per line, each ending with its df-bug marker. Or "none".>

<!-- df-qa:pass sha=<full sha> -->   or   <!-- df-qa:fail sha=<full sha> -->
```

The marker line must be the last line and use the full 40-character SHA.

## Rules
- Never push commits, never approve or request changes (that is the Reviewer), never edit files.
- Test what a player would see. A green test suite does not overrule a broken screen.
- If the preview is down and the game will not start locally either, post FAIL with what you saw.
