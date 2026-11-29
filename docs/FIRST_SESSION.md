# The first session

**Status: owner direction (2026-11-28). Protected: only the owner changes this file.**

Tickets ship one at a time. Each ticket can pass on its own while the first run gets harder to understand: melee, the route map and the armory each add a little, and nobody owns the sum. This file owns the sum. It defines what a brand-new player must get from their first session, and it is a gate: a release does not go live, and the loop does not keep adding features, while the first session fails.

## The promise
A new player, on a fresh profile, with no instructions from outside the game:

1. **Is playing within 15 seconds** and knows what to do: move, shoot, survive.
2. **Learns one thing at a time, when they need it.** No new input before the moment it is useful. No more than one new thing to learn per wave in the first run.
3. **Is never shown a system they cannot use yet.** Locked menus, empty tabs, pickers with one option and unexplained HUD stay hidden until their moment.
4. **Understands their first death:** what killed them, how deep they got, and what they keep.
5. **Starts a second run on purpose,** because something they earned is waiting for them, and can say what it is.

A session is the first run, the death screen, and the start of run 2 (about 10 to 15 minutes).

## The ladder
`data/onboarding.js` (`DFOnboarding.ladder`; in this repo it sits next to `waves.js`, in the folder the game loads) lists every player-facing system with:
- **when** a fresh profile can first meet it (a slot: start, a wave or break in run 1, the first death, the start of run N, a cycle)
- **trigger**, the moment of need inside that slot (first empty mag, first enemy in reach, first card found)
- **teach**, the single line that explains it, 12 words or fewer, with the input shown for the player's device

`DFOnboarding.budgets` caps how much a fresh player meets at once: per slot, one new verb, one new screen, one new bunker tab, one new rule, two new HUD elements; at most five HUD elements in wave 1. `tools/first-session-check.mjs` enforces the budgets in CI.

**Profiles that existed before the reveal system** count as veterans: everything is revealed for them, and nothing they own changes.

The ladder is a starting proposal. The owner tunes it from playtests, through the Planner, like any other balance data.

## Rules for every change
1. **Every ticket declares its first-session impact** in the front matter: `first_session: none | hidden | introduces: <ladder id> | changes: <ladder id>`.
2. **New systems ship hidden** (`first_session: hidden`) unless the ticket also gives them a ladder slot, a trigger and a teach line. Hidden means a fresh profile never sees it until its ladder entry is wired. Veterans and `?debug` see it.
3. **A ticket that introduces a system adds its ladder entry** in the same PR, within budget. If the slot is full, the ticket moves the system later; it does not raise the budget. Budgets are the owner's.
4. **No text walls.** Any screen a fresh profile sees for the first time has 40 words or fewer. Teach with a prompt at the moment, not a manual up front.
5. **Never color alone, never hide a threat** (pillar 1 still wins). A teach prompt never covers a telegraph or pauses a fight unless the game is already paused.

## The scorecard
The `first-session` skill (`.cursor/skills/first-session/SKILL.md`) plays a fresh profile on the preview and scores these. Every item is pass or fail.

| # | Check | Pass |
|---|---|---|
| F1 | Title to control | Moving within `titleToControlInputs` presses (2) and 15 seconds of the first page load |
| F2 | First kill | Within `firstKillSeconds` (20) of gaining control, playing normally |
| F3 | Wave 1 HUD | At most `hudAtStart` (5) HUD elements; none unexplained or locked |
| F4 | One thing at a time | Every new input, rule or screen in run 1 appeared at its ladder slot and trigger, with its teach line, once; never two in one wave |
| F5 | Nothing early | No hidden or later-slot system visible anywhere in the session (title, HUD, outpost, pause, bunker) |
| F6 | Readable screens | Every first-time screen has 40 words or fewer and one obvious primary action |
| F7 | First death | The death screen names the cause, the depth, and what is kept; back in control within `deathToRetryInputs` (3) presses |
| F8 | Reason to return | At the start of run 2 something new is waiting (an unlock, credits to spend), and it is the first thing shown |
| F9 | Fair dread | Every hit that cost real health in the session had a visible tell before it landed |
| F10 | Clean | No console errors; frame rate steady in waves 1 to 5 |
| F11 | Blind answers | From screen content alone, the tester can answer: what is the goal, what did I unlock, why play again |

Any fail is a first-session **FAIL**.

## The gate
- **Status:** the Publisher runs the scorecard nightly on staging and sets the commit status `df/first-session` on the staging head.
- **Circuit breaker:** when `df/first-session` is failing, or `firstSession.maxPlayerFacingMergesWithoutPass` player-facing tickets (any `first_session` other than `none`) have merged since the last pass, the Planner enters **integration mode**: it writes only `type: integration` tickets that fix scorecard failures or wire ladder entries, plus bugs. Feature work resumes after a pass.
- **Release:** a release PR into `main` must carry the Publisher's passing first-session report. If the release includes player-facing tickets, it also carries the owner's **New player check**, and the `release-gate` check stays red until every box is ticked.
- **Phase close:** a phase is not closed (`close-phase` skill) until the first session passes on the build that includes it.

## The owner's new player check
Ten minutes on the preview with `?debug&fresh` (a clean profile that leaves your real save alone), on a phone when the release touched touch controls:
- I knew what to do within 30 seconds without reading anything outside the game.
- New things arrived one at a time, when I needed them.
- Nothing on screen felt unexplained, locked or out of place.
- My first death told me what got me and what I keep.
- I wanted to start another run, and I knew why.

If any line is false, leave it unticked and write a note in the release PR. The Planner turns notes into integration tickets.
