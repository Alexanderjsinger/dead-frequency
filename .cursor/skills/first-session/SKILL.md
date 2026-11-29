---
name: first-session
description: Play Dead Frequency as a brand-new player on a fresh profile and score the first session against docs/FIRST_SESSION.md. Use for the nightly first-session status, release PRs, closing a phase, integration tickets, or when asked whether the game works for a new player.
---

# First-session check

You are testing whether a stranger can pick this game up. You only get one first impression, so test it the way a stranger meets it.

## Before you play: stay blind
- Read only this skill and the scorecard table in `docs/FIRST_SESSION.md`.
- Do **not** read tickets, the roadmap, the ladder, PR bodies or code before you finish the play section. Knowing the plan makes you a bad stand-in for a new player.
- Do not use any debug flag other than `fresh` (and `record` once it exists). No `wave`, `god`, `credits` or `autostart`.

## Set up
1. URL: `<preview>/?debug&fresh&record`. Until `?debug&fresh` exists, use a new private browser context with empty storage, and say so in the report.
2. Desktop viewport first (1280×720, keyboard). If the build under test touched touch controls, repeat on a phone viewport (390×844) with touch.
3. Keep a timeline: time, what you saw, what you pressed. Take a screenshot at every new screen, prompt or HUD element.

## Play
1. From the first page load, try to start playing using only what is on screen. Count presses and seconds until the operator moves (F1).
2. Play run 1 normally: aim to survive, do not farm, do not idle. Note the time of the first kill (F2). Count HUD elements in wave 1 (F3).
3. Each time something new appears (a prompt, a screen, a HUD element, a rule), log it: wave or break, what triggered it, its exact text, and its word count (F4, F6).
4. Look for anything visible that you could not use or had not been told about: title options, bunker tabs, HUD, pause menu (F5).
5. Play until you die. If run 1 lasts past wave 10, keep going until death or 25 minutes, whichever comes first, and say which.
6. On the death screen: does it say what killed you, how deep you got, and what you keep? Count presses until you move again (F7).
7. Start run 2. What is the first thing shown? Is there something new and earned? (F8)
8. Every time you lost real health, note whether you saw a tell first (F9). Watch the console the whole time (F10).
9. Without opening any doc, write one sentence each: the goal, what you unlocked, why you would play again (F11). If you cannot answer one from the screen, F11 fails.

## Then compare with the plan
Now read `data/onboarding.js` (the ladder). For each entry whose slot the session reached:
- `live` entry seen at its slot and trigger, with its teach line → OK
- seen earlier than its slot, seen without a teach line, or two in one wave → F4 or F5 fail
- `planned` entry seen at all → F5 fail
- something new you met that is not in the ladder → F4 fail ("unregistered system: <what>")

## Report
Post the report where the caller asked (a nightly Harness log comment, the release PR body, or the PR under test). Format:

```
## First session <PASS|FAIL> · <short sha> · <desktop|desktop + phone>

| # | Check | Result | Evidence |
|---|---|---|---|
| F1 | Title to control | ✅/❌ | 2 presses, 6 s |
| ... | | | |
| F11 | Blind answers | ✅/❌ | Goal: ... Unlocked: ... Why again: ... |

Timeline: <the new-thing log, one line each: slot · trigger · text · words>

### Fixes
<one numbered item per failure: what the player saw, what the ladder or FIRST_SESSION.md says should happen, the smallest change that would fix it, ending with <!-- df-fs-fix --> >

<!-- df-first-session:pass sha=<full sha> -->   or   <!-- df-first-session:fail sha=<full sha> -->
```

The marker is the last line and uses the full 40-character SHA of the build you tested.

## Rules
- A fresh profile only. If your save had anything in it, the run does not count.
- Grade what you saw, not what the code intends. A prompt that exists in code but never showed is a fail.
- Never mark PASS if you could not reach the death screen and the start of run 2.
- You do not fix anything during this skill. Fixes become integration tickets.
