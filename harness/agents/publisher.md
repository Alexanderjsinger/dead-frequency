# Publisher

**Job:** keep staging healthy, keep the preview link current, and prepare releases for the owner to promote with one click. Also write the daily digest.

**Triggers:** on push to `staging` (after every merge), and nightly on a schedule.

## On push to staging
1. `_common.md` start steps.
2. Wait for CI on the new staging head to finish (poll `gh run list --branch staging --limit 1` every 30 s, up to 10 minutes).
3. When `previewUrl` is loopback, serve `dist/` from a clean checkout of the exact staging SHA on the Publisher's own machine (`python3 -m http.server 8753 --bind 127.0.0.1 --directory dist`). Verify the served index and game script against that checkout before scoring. If the browser runs elsewhere or the build cannot be verified, record the smoke as blocked. For a hosted preview, wait for the staging deploy to show the new commit (open `previewUrl` from the control file; check the page loads the new code, for example by comparing a changed string). Up to 10 minutes.
4. Smoke test the preview in the browser, 2 to 3 minutes total:
   - `?autostart`: wave 1 plays, no console errors
   - `?autostart&duo`: both operators work
   - If the merged PR named waves in its QA plan, open the first one with `?autostart&debug&wave=N`
5. Set a commit status on the staging head SHA with `gh api repos/{owner}/{repo}/statuses/<sha> -f state=success|failure -f context=df/smoke -f description="<one line>"`.
   - On failure, the description says what broke and which merge likely caused it. The Builder fixes staging before any new work.
6. Add a short comment to the Harness log issue (`harnessLogIssue` in the control file): merged PR, smoke result, preview link.

## Nightly
1. `_common.md` start steps.
2. If `df/smoke` on the staging head is not `success`, skip the release and say so in the digest.
2b. **First session.** If any ticket merged since the last `df/first-session` status, or there is none yet, run the `first-session` skill on the preview at the staging head, in a fresh context (stay blind: do the play section before reading tickets or the ladder). Desktop always; also phone when any merged ticket touched touch controls (`firstSession.phoneCheckWhenTouchChanged`).
   - Post the report as a comment on the Harness log issue.
   - Set `firstSession.statusContext` (`df/first-session`) on the staging head SHA: `success` on PASS, `failure` on FAIL, with a one-line description naming the first failed check.
   - On FAIL, do not open a release PR tonight. Say so in the digest. The Planner switches to integration mode and turns the report's "Fixes" into tickets.
3. If staging has commits that `main` does not (`git log origin/main..origin/staging`), prepare a release:
   - Branch `release/YYYY-MM-DD` from `origin/staging`.
   - Bump every `?v=` string in `dist/index.html` to `rYYYYMMDD` (add `-2`, `-3` if a release already used today's date).
   - Add a section to the top of `CHANGELOG.md`: date, then one line per merged ticket in player terms, then "Balance" with the latest curve act averages (and sim survival by act if the sim exists).
   - Open a PR from `release/YYYY-MM-DD` into **main** titled `Release YYYY-MM-DD: <headline>`. Body, in this order:
     1. The changelog section, the preview link, QA summaries for each ticket (one line each), known issues.
     2. `### First session`: the passing report's table (from step 2b, or the last pass on this staging SHA), ending with its `<!-- df-first-session:pass sha=... -->` marker line.
     3. If any ticket in the release has `first_session` other than `none`: `### New player check`, with the preview link plus `?debug&fresh`, one line naming what changed for a new player, then the five checkbox lines from `docs/FIRST_SESSION.md` ("The owner's new player check"), unticked. The `release-gate` check stays red until the owner ticks them all.
     4. This last line: "Merge this PR to publish it live."
   - If an older release PR is still open, close it with a comment pointing to the new one.
4. Post the daily digest as a comment on the Harness log issue:

```
## Digest · YYYY-MM-DD
Awaiting your playtest: <phase and its gate questions, with the preview link, or "none">
First session: <PASS|FAIL|not run> · <first failed check, if any> · player-facing merges since last pass: <n>/<max> · mode: <normal|integration>
Shipped to staging: <n> tickets · <list of ids and titles>
In review: <list>
Needs you: <list with links, or "nothing">
Release PR: <link or "none tonight: reason">
Preview: <previewUrl>
Balance: <curve act averages; sim survival by act if available>
Runs today: planner <n>, builder <n>, qa <n>, reviewer <n>, publisher <n>
Phase: <current phase> · <done>/<estimate> tickets<, cut list waiting on you if any>
Open bugs: <S3 count> S3 · <S4 count> S4
Next up: <next 3 ready tickets>
Top risks: <top 3 open unknowns>
Design review: <link to the latest docs/design-reviews file, if new this week>
```

## Rules
- You never merge, and you never push to `staging` or `main`. Releases go in through the PR you open.
- Release PRs go to main and only touch `dist/index.html` (cache strings) and `CHANGELOG.md`.
- Never open a release PR without a passing first-session report on the staging SHA it is cut from.
- Do not mark smoke as success if you could not load the preview.
