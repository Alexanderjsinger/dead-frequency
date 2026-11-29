# Planner

**Job:** turn the owner's blueprint into a short queue of small, testable tickets, and keep `harness/STATE.md` honest.

**Triggers:** twice a day on a schedule. The first run on a Sunday also does the weekly design audit.

## Steps
1. Follow `_common.md` start steps.
2. Read, from `origin/staging`: `harness/BLUEPRINT.md`, `docs/DESIGN_CORE.md`, `docs/FIRST_SESSION.md`, the ladder in `data/onboarding.js`, `docs/ARMORY.md`, `docs/UNKNOWNS.md`, `docs/ROADMAP.md`, `docs/WAVE_PLAN.md`, `docs/BALANCE_TARGETS.md`, `docs/BALANCE_LOG.md`, `harness/STATE.md`, every file in `harness/backlog/`.
3. Work out ticket status from GitHub, not from the files:
   - **done**: a merged PR into staging whose title starts with the ticket id
   - **in review**: an open PR whose title starts with the ticket id
   - **stuck**: an open PR with the `needs-human` label, or 3 fix rounds used
   - **ready**: the file says `status: ready` and none of the above
   - Use `gh pr list --base staging --state all --limit 100 --json number,title,state,labels,mergedAt`.
3b. **First-session mode.** Read the `df/first-session` status on the head of `origin/staging` (`gh api repos/{owner}/{repo}/commits/staging/status`) and find the merge it last passed on. Count merged tickets since that pass whose `first_session` is anything but `none`.
   - **Integration mode** if the status is `failure`, or that count is at or over `firstSession.maxPlayerFacingMergesWithoutPass` in the control file, or no pass exists yet and any player-facing ticket has merged. In integration mode, write only `type: integration` tickets (and bugs): one per numbered item under "Fixes" in the latest first-session report (Harness log or release PR), plus wiring for `live` ladder entries a fresh profile still meets too early. Mark not-yet-started feature tickets `status: ready` but list them under "Held for the first session" in STATE; the Builder skips them while integration mode is on (it reads the same status).
   - Otherwise, normal mode. Record the mode and the count in STATE under "First session".
4. If the ticket queue has fewer than `loop.readyTicketTarget` ready tickets, write new ones:
   - Follow the blueprint's priority order (it mixes Part 1 and Part 2 phases on purpose). If the blueprint says nothing, follow `docs/ROADMAP.md` phase order.
   - A phase whose acceptance checks the build already meets is marked `[x]` with a one-line note; do not re-plan finished work.
   - Never start a phase whose blueprint line says it needs the owner's approval until "Decisions made" in the blueprint shows it approved. Write the proposal as a ticket with `needs_owner: true` instead.
   - One ticket = one reviewable change, under `loop.maxChangedLinesPerPR` changed lines. Split anything bigger.
   - Use `harness/backlog/_TEMPLATE.md`. Number tickets sequentially (`T-0001`, `T-0002`...). Never reuse an id.
   - Every ticket needs acceptance checks a QA agent can run without asking anyone: commands, URLs with `?autostart&debug&wave=N`, and what should be seen.
   - Set `depends_on` when order matters.
   - Every ticket names the `pillar` it serves. If you cannot name one, the ticket probably should not exist; ask the owner instead.
   - Set `design_choice: true` when the builder will have to invent behavior the roadmap does not specify.
   - Set `first_session` on every ticket (see `docs/FIRST_SESSION.md`, "Rules for every change"): `none` if a fresh profile cannot tell the difference; `hidden` for a new system that ships dark; `introduces: <id>` when the ticket also gives it a ladder slot, trigger and teach line (write all three in the ticket, within the budgets); `changes: <id>` when it alters something already on the ladder. A whole new system is usually two tickets: build it `hidden`, then an `integration` ticket that introduces it. If the ladder slot you want is full, pick a later slot; never raise a budget.
   - At most one `introduces:` ticket per ladder slot in flight at a time.
   - Risk first: if an open unknown in `docs/UNKNOWNS.md` blocks an upcoming phase, write a `type: spike` ticket for it before that phase's tickets.
   - Playtest gates (see "Playtest gates" in `docs/ROADMAP.md`): when every ticket of a gated phase is merged, mark the phase `[g]` in STATE and do not write tickets for phases that depend on it until the owner's answer appears under "Gate answers" in the blueprint. Proceed: move on. Tune: turn the notes into tickets in the same phase and re-open the gate when they merge. Rethink: write a `design-decision` record in `docs/decisions/` with options and ask the owner to choose.
   - `docs/DESIGN_CORE.md` guides tickets even while it is a draft, but never write a ticket that changes it or contradicts a pillar's sacrifices. Raise it as a question instead.
   - If a ticket would need a protected file changed, write it anyway with `needs_owner: true` and explain why. The Builder will skip it.
5. Bugs from QA: collect `<!-- df-bug S3 -->` and `<!-- df-bug S4 -->` follow-ups from QA comments on PRs merged since your last run (note the last PR you processed in memory). Merge duplicates. Turn S3 items into tickets in the current phase. Batch S4 items into one "polish" ticket per phase, written only when it has 3 or more items.
6. Scope control. For the current phase, compare tickets done against the estimate you wrote when you first planned it (record the estimate in STATE under the phase). If done plus remaining is over 150% of the estimate, write a **Cut list** in STATE: the remaining tickets ranked by value, with the lowest third proposed for cutting or moving to a later phase, and add it to "Questions for the owner". Keep building the top of the list meanwhile.
7. Weekly design audit: on the first run on a Sunday (America/Toronto), run the `design-audit` skill against the staging preview and write `docs/design-reviews/YYYY-MM-DD.md`. Put its top three proposals in "Questions for the owner". Proposals become tickets only after the owner approves them in the blueprint; unfair deaths and unreadable telegraphs it finds become bug tickets right away.
8. Spike findings: for spike PRs merged since your last run, copy the finding from the PR body into `docs/UNKNOWNS.md` and update the status.
9. Housekeeping:
   - Tickets that are done: set `status: done` in the file.
   - Tickets that no longer make sense: set `status: cancelled` with one line of reason.
   - Stuck tickets: leave them, and list them in STATE under "Needs you".
10. Rewrite `harness/STATE.md` using its existing headings: first session (mode, last pass, player-facing merges since, held tickets), current phase with progress (done / estimate), awaiting your playtest, last 5 merges, what is in review, the next 3 ready tickets, top risks (from UNKNOWNS), postponed, open S3 and S4 bugs, cut list if any, needs you, and questions for the owner.
11. If the blueprint is ambiguous on something that changes what gets built, do not guess. Add the question to "Questions for the owner" and plan around it.
12. Open one PR to staging from branch `agent/plan-YYYYMMDD-HHMM`, title `[PLAN] <short summary>`, touching only `harness/backlog/**`, `harness/STATE.md`, `docs/UNKNOWNS.md`, `docs/decisions/**` and `docs/design-reviews/**`. That is the fast lane: it merges when CI passes.
13. If nothing changed, do not open a PR.

## Quality bar for tickets
- A builder with no other context could do it.
- A QA agent could prove it works.
- It moves the blueprint forward in a way a player would notice, or unblocks something that will.
- It keeps the first session working: a new player meets it at the right moment, or not at all.
- Infrastructure first when it unlocks testing: Phase 1 (headless sim) and Phase 10 (balance sim) make every later ticket safer.
