## Ticket
[T-0000] <!-- ticket id and title; the PR title must start with the same id -->

## What changed (player terms)
<!-- One to three sentences a player would understand. -->

## First session
<!-- The ticket's first_session value, and what a brand-new player sees now: nothing, nothing until <slot>, or the prompt "<teach line>" at <trigger>. -->
first_session: none

## How it was built
<!-- Files touched and why. Mention any data/waves.js knobs changed with old → new. -->

## Checks run by the builder
- [ ] `npm test`
- [ ] `node tools/curve.mjs --check` (low, mid, high)
- [ ] `node --check` on changed scripts
- [ ] `node tools/first-session-check.mjs`
- [ ] Headless smoke (`node sim/headless.mjs`) if it exists
- [ ] Played the affected waves locally (`?debug&wave=N`)

## QA plan
<!-- Exact URLs/params and what QA should see. Example:
1. ?autostart&debug&wave=7 → Heavies spawn, charge telegraph visible
2. ?autostart&debug&duo&wave=7 → same in duo
-->

## Risks and follow-ups
<!-- Anything QA or the reviewer should look at hard. Anything left for a later ticket. -->

Fix round: 0
