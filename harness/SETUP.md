# Setup (browser only, about 50 minutes)

Everything here is done in GitHub, Netlify and Cursor web pages, plus one prompt you paste into Cursor. No terminal.

Do the steps in order. Menu names may move a little as these sites update. If a label does not match, look for the closest one.

---

## Step 1 · Make GitHub the source of truth

Today you push to the Cursor-hosted repo first and copy to GitHub. The agents can only work on GitHub, so the order has to flip: **GitHub first, the Cursor repo becomes the live deploy target only.**

Why it matters: if you keep pushing your own changes to the Cursor repo first, GitHub falls behind. The agents then build on old code, and the next release either gets blocked or misses your change.

1. In Cursor, paste:

> Compare the main branch on the GitHub remote and the Cursor-hosted remote (origin.cursor.com). If the Cursor remote has commits GitHub does not, push them to GitHub main. Then set this local repo so plain git push and pull use the GitHub remote by default, and keep the Cursor remote under the name "cursor". Do not force push anywhere. Show me both remotes and confirm both mains point to the same commit.

2. From now on, your own changes go to GitHub. The easy way is to ask Cursor to "open a PR to staging" for anything you change yourself, so the agents see it too.
3. Make sure your Phase 0 work (the Cursor kit) is on GitHub `main`.

## Step 2 · GitHub settings

On github.com, open the repo.

1. **Create the `staging` branch.** Click the branch dropdown (it says `main`), type `staging`, click "Create branch staging from main".
2. **Labels.** Issues → Labels → New label. Create three: `needs-human` (red), `human-approved` (green), `agent` (grey).
3. **Merge settings.** Settings → General → Pull Requests: tick "Allow squash merging". Tick "Automatically delete head branches".
4. **Actions permissions.** Settings → Actions → General → Workflow permissions: choose "Read and write permissions". Tick "Allow GitHub Actions to create and approve pull requests". Save.
5. **Protect `main`.** Settings → Rules → Rulesets → New branch ruleset. Name `main`. Target: default branch. Turn on "Restrict deletions", "Block force pushes", "Require a pull request before merging" (0 approvals is fine, since you are the one merging) and "Require status checks to pass" with the checks `ci` and `release-gate`. Save. (Each check appears in the list after it has run once; `release-gate` runs on the first release PR. Come back and add it after Step 6 if it is not there yet.)
6. **Protect `staging` lightly.** Another ruleset named `staging` targeting the `staging` branch. Turn on only "Restrict deletions" and "Block force pushes". Do not require pull requests here: the sync workflow needs to update staging directly.
7. **Harness log issue.** Issues → New issue, title `Harness log`, body "Daily digests and merge notes from the build loop." Create it, then click "Pin issue". Note its number (for example `#12`).

## Step 3 · Netlify preview site

This gives QA and you a link to every PR and to staging. Free tier is enough.

1. On app.netlify.com: Add new project → Import an existing project → GitHub → pick the repo.
2. Branch to deploy: **staging**. Build command: leave empty. Publish directory: `.` (a single dot). Deploy.
3. Project configuration → Build & deploy → Branches and deploy contexts: make sure "Deploy Previews" is on for any pull request.
4. Copy the site address (for example `https://dead-frequency-staging.netlify.app`). That is your preview link.

Previews are static: solo and local duo work, frequency link mode will not connect there (it needs the `npm start` relay).

## Step 4 · GitHub token for the agents

The agents use this to read PRs and post notes. It cannot merge.

1. github.com → your avatar → Settings → Developer settings → Personal access tokens → **Fine-grained tokens** → Generate new token.
2. Name `dead-frequency-agents`. Expiration 90 days (put a reminder in your calendar).
3. Repository access: **Only select repositories** → this repo.
4. Repository permissions:
   - Contents: **Read-only**
   - Pull requests: **Read and write**
   - Issues: **Read and write**
   - Commit statuses: **Read and write**
   - Actions: **Read-only**
   - Metadata: Read-only (automatic)
5. Generate, then copy the token. You will paste it into Cursor in Step 6.

## Step 5 · Add the harness to the repo

1. Unzip this kit.
2. Open `harness/control.json` in any text editor and fill in:
   - `ownerLogin`: your GitHub username
   - `previewUrl`: the Netlify address from Step 3
   - `harnessLogIssue`: the issue number from Step 2 (just the number, no `#`)
3. In Cursor, open the project and drag the kit's contents onto the top level (`harness/`, `.github/`, `.cursor/rules/50-agent-harness.mdc`, `netlify.toml`, `CHANGELOG.md`). Merge folders; do not replace your existing `.cursor` folder.
4. Paste this into a Cursor Agent chat:

> Create a branch setup/harness from main with the new harness files (harness/, .github/, .cursor/rules/50-agent-harness.mdc, netlify.toml, CHANGELOG.md). Check that harness/control.json is valid JSON and that the three workflow files are valid YAML. Commit, push to GitHub, and open a pull request into main titled "Add build loop harness". Tell me when CI has finished on it.

5. When CI is green, open the PR on GitHub and click **Merge**. Then open Actions → "Sync main into staging" and confirm it ran (it copies the harness onto staging).

## Step 6 · Cursor setup

On cursor.com in your browser.

1. **GitHub connection.** Dashboard → Integrations → GitHub: connect, and give Cursor access to this repo.
2. **Spend limit.** Dashboard → Spending: on-demand usage must be on. Set a monthly limit of **$750** (about $25 a day). This is the hard stop. The daily caps in `control.json` keep each day near budget.
3. **Secret.** Open the Cloud Agents settings for this repo's environment (cursor.com/agents → settings or environment → Secrets). Add a secret named `GH_TOKEN` with the token from Step 4.
4. **Five automations.** Go to cursor.com/automations/new and create each one below. For every automation:
   - Repository: this repo. Branch: `staging` (for schedule and push triggers; PR triggers use the PR's branch automatically).
   - Run as: Me.
   - Memories: on.
   - Slack: off (unless you want digests there too).
   - Model: the strongest model available for Planner, Builder and Reviewer. A faster, cheaper one is fine for QA and Publisher.

### Planner
- **Triggers:** Scheduled, cron `47 10,18 * * *` (5:47 am and 1:47 pm Toronto in winter; the cron runs on UTC, so it shifts an hour in summer). If the form offers a time zone, choose America/Toronto and use 5:47 and 13:47.
- **Tools:** Pull request creation **on**. Comment on pull request **off**. Computer use **off**.
- **Prompt:**
  > You are the Dead Frequency Planner. Run `git fetch origin main staging`, then follow `git show origin/main:harness/agents/_common.md` and `git show origin/main:harness/agents/planner.md` exactly.

### Builder
- **Triggers:** Scheduled, cron `17 */2 * * *` (every two hours). Plus GitHub: "Pull request review submitted" and "Top-level comment added to a pull request".
- **Tools:** Pull request creation **on**. Comment on pull request **off**. Computer use **on**.
- **Prompt:**
  > You are the Dead Frequency Builder. Run `git fetch origin main staging`, then follow `git show origin/main:harness/agents/_common.md` and `git show origin/main:harness/agents/builder.md` exactly. If this run came from a pull request event, that PR is the one to consider.

### QA
- **Triggers:** GitHub "CI completed".
- **Tools:** Pull request creation **off**. Comment on pull request **on**, approvals **off**. Computer use **on**.
- **Prompt:**
  > You are the Dead Frequency QA agent. Run `git fetch origin main staging`, then follow `git show origin/main:harness/agents/_common.md` and `git show origin/main:harness/agents/qa.md` exactly. The pull request is the one whose CI just completed.

### Reviewer
- **Triggers:** GitHub "CI completed".
- **Tools:** Pull request creation **off**. Comment on pull request **on**, with **approvals on**. Computer use **off**.
- **Prompt:**
  > You are the Dead Frequency Reviewer. Run `git fetch origin main staging`, then follow `git show origin/main:harness/agents/_common.md` and `git show origin/main:harness/agents/reviewer.md` exactly. The pull request is the one whose CI just completed.

### Publisher
- **Triggers:** GitHub "Push to a specific branch": `staging`. Plus Scheduled, cron `43 2 * * *` (9:43 pm Toronto in winter).
- **Tools:** Pull request creation **on**. Comment on pull request **off**. Computer use **on**.
- **Prompt:**
  > You are the Dead Frequency Publisher. Run `git fetch origin main staging`, then follow `git show origin/main:harness/agents/_common.md` and `git show origin/main:harness/agents/publisher.md` exactly. If this run came from a push to staging, do the "On push to staging" steps; if it came from the schedule, do the "Nightly" steps.

Only the Reviewer has approvals turned on. That matters: the gate trusts approvals from the Cursor bot, so no other agent should be able to give one.

## Step 7 · Test before you leave it alone

Follow `harness/TEST_PLAN.md`. It checks every guard rail with throwaway pull requests, then runs one real ticket under supervision. The steps below are the short version of its Stage C.

### First run (watch this one)

1. Edit `harness/BLUEPRINT.md` on GitHub if you want to change priorities (it starts with the 25-wave roadmap). Editing on `main` needs a small PR: use "Commit changes" → "Create a new branch and start a pull request", then merge it yourself.
2. Wait for the Planner's next scheduled run, or use a run-now button on its automation page if there is one. It should open a `[PLAN]` PR that the gate merges within a few minutes of CI passing.
3. On the Builder's next run it takes the first ticket and opens a `[T-0001]` PR. Within about 15 minutes of CI finishing you should see a QA comment and a review.
4. If both pass, the Agent gate merges it (Actions tab → "Agent gate" shows why it merged or waited). Then the Publisher smoke-tests staging and comments on the Harness log issue.
5. That evening, the Publisher posts a digest and opens a release PR. Try the preview link, then merge the release PR if you like it.

## Step 8 · First 48 hours

- Check Dashboard → Spending on Cursor once a day. If a day goes well over $25, lower `dailyRunCaps.builder` in `control.json` (for example to 6) or change the Builder schedule to every 3 hours.
- Read the first few QA and review comments. If they are too picky or too lax, tell Cursor (in the editor) what to change in `harness/agents/qa.md` or `reviewer.md`, and merge that PR yourself.
- If anything goes sideways: set `"paused": true` in `harness/control.json` on main.

---

## Step 9 · Live deploy (GitHub main to the Cursor repo)

The live site at dead-frequency.apps.grok.bot deploys from the Cursor-hosted repo. The `Deploy live` workflow pushes GitHub `main` there every time you merge a release, so one click on the release PR is still all it takes.

It needs a way to push to the Cursor repo. I could not confirm how Cursor's git hosting issues push credentials, so check this first:

1. Look in Cursor's dashboard (or the settings for the dead-frequency app or repo) for an HTTPS git access token, deploy key or app password that allows pushing to `origin.cursor.com/alexander-singer-singer/dead-frequency.git`.
2. **If there is one:** on GitHub, Settings → Secrets and variables → Actions → New repository secret. Name `CURSOR_REMOTE_URL`. Value: `https://<username>:<token>@origin.cursor.com/alexander-singer-singer/dead-frequency.git` (use whatever username format Cursor's instructions give). Save. Then Actions → "Deploy live" → Run workflow, and check it says "Pushed main to the Cursor remote".
3. **If there is not:** leave the secret unset. After you merge a release PR, paste this into Cursor:

> Pull main from GitHub and push it to the cursor remote's main. Do not force push. If the push is rejected, show me what differs.

The workflow never force-pushes. If the Cursor repo has something GitHub does not, it opens a `needs-human` issue instead of overwriting it.

## Step 10 · Cloudflare server (only when Phase 22 starts)

The online leaderboard, Daily Broadcast and online link mode run on Cloudflare (owner decision). Do this when the Planner says Phase 22 is next; nothing needs it before then.

1. **Account.** Sign in at dash.cloudflare.com (the free account is enough for the leaderboard).
2. **Workers Paid plan** (about $5 a month): Workers & Pages → Plans. Needed for the Durable Object that runs online link rooms. Skip it if you only want the leaderboard for now; link mode will wait.
3. **Account ID.** On the Workers & Pages overview page, copy the Account ID from the right-hand side.
4. **API token.** Your profile (top right) → API Tokens → Create Token → use the "Edit Cloudflare Workers" template. Account resources: your account. Zone resources: all zones (or none if offered). Create, then copy the token.
5. **GitHub secrets.** In the GitHub repo: Settings → Secrets and variables → Actions → New repository secret. Add `CLOUDFLARE_API_TOKEN` (the token) and `CLOUDFLARE_ACCOUNT_ID` (the ID).
6. **Database.** The Phase 22 PR will say if it needs you to create the D1 database in the dashboard (Workers & Pages → D1 → Create) and what to name it; paste the database ID into the PR comment it asks for.
7. After you merge the Phase 22 release into main, the **Deploy server** workflow publishes the Worker. Actions → Deploy server shows the result and the Worker's address.

Never paste the token into a chat, a ticket or a file in the repo; only into GitHub secrets.
