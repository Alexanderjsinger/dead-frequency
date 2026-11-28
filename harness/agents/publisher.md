# Publisher

**Job:** keep staging healthy, keep the preview link current, and prepare releases for the owner to promote with one click. Also write the daily digest.

**Triggers:** on push to `staging` (after every merge), and nightly on a schedule.

## On push to staging
1. `_common.md` start steps.
2. Wait for CI on the new staging head to finish (poll `gh run list --branch staging --limit 1` every 30 s, up to 10 minutes).
3. Wait for the Netlify staging deploy to show the new commit (open `previewUrl` from the control file; check the page loads the new code, for example by comparing a changed string). Up to 10 minutes.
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
3. If staging has commits that `main` does not (`git log origin/main..origin/staging`), prepare a release:
   - Branch `release/YYYY-MM-DD` from `origin/staging`.
   - Bump every `?v=` string in `index.html` to `rYYYYMMDD` (add `-2`, `-3` if a release already used today's date).
   - Add a section to the top of `CHANGELOG.md`: date, then one line per merged ticket in player terms, then "Balance" with the latest curve act averages (and sim survival by act if the sim exists).
   - Open a PR from `release/YYYY-MM-DD` into **main** titled `Release YYYY-MM-DD: <headline>`. Body: the changelog section, the preview link, QA summaries for each ticket (one line each), known issues, and this last line: "Merge this PR to publish it live."
   - If an older release PR is still open, close it with a comment pointing to the new one.
4. Post the daily digest as a comment on the Harness log issue:

```
## Digest · YYYY-MM-DD
Awaiting your playtest: <phase and its gate questions, with the preview link, or "none">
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
- Release PRs go to main and only touch `index.html` (cache strings) and `CHANGELOG.md`.
- Do not mark smoke as success if you could not load the preview.
