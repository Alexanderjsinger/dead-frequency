# Unknowns

Risks and open questions, sorted by how much they could change the plan. The Planner keeps this current and schedules **spike** tickets for the riskiest ones before the phases that depend on them. A spike is a cheap experiment to learn one thing, not a feature.

Quadrants:
- **Known unknowns:** we know the question, not the answer. Test them.
- **Unknown knowns:** things we assume without checking. Write them down, then check.
- **Unknown unknowns:** found in playtests and run logs. Add them here when they show up.

| Id | Question | Type | Blocks | Cheapest test | Success signal | Failure signal | Status |
|---|---|---|---|---|---|---|---|
| U-01 | Does twin-stick on a phone feel good, with auto-aim on by default? | Known unknown | Phase 11 | Spike after Phase 1: floating left stick for move, auto-aim on, fire button, playable in emulation and on the owner's phone | Owner plays wave 1 to 3 on a phone and wants to keep going | Thumbs cover the action, or aiming feels like fighting the game | open |
| U-02 | Endless runs can last an hour or more. How do phone players fit that into short sessions? | Decided | Phase 13b | Owner: build resume at the outpost | Owner resumes a run on the phone the next day without friction | Saved runs break or feel like cheating | building |
| U-03 | Can elites and late-act crowds stay readable? | Known unknown | Phases 5, 9 | Spike: wave 21 mix with all six elite markers, screenshot in all six broadcast styles and in grayscale | Every elite is identifiable in grayscale at a glance | Owner or QA misidentifies an elite or misses a telegraph | open |
| U-04 | Is budget-and-mix pacing more fun than the current random roster? | Known unknown | Phases 3 onward | Playtest gate after Phase 3 | Waves 1 to 10 feel distinct and the climb is noticeable | Waves blur together, or one wave spikes unfairly | open |
| U-05 | We assume auto-aim stays the default on desktop too | Unknown known | Phase 11 | Owner decides after the Phase 6b gate | | | open |
| U-06 | We assume duo balance follows solo at 1.4x budget | Unknown known | Phases 3, 10 | Duo runs in the sim and one owner duo playtest | Duo survival within 10 points of solo | Duo far easier or harder | open |
| U-07 | Do the irreverent style elements clash with the horror core? | Resolved | | Owner: intentional, keep and extend them | | | resolved |
| U-13 | Do some card combos (ABR plus big magazines, Boom bullets plus Extra cheese) dominate or break deep cycles? Should the leaderboard separate builds? | Known unknown | Phases 10, 17b, 22 | Sim each card alone and the top 10 pairs at cycle 2; owner playtest at the 17b gate | No card is in more than 40% of the best runs | One card or pair is always taken, or deep cycles become trivial | open |
| U-08 | Are airdrop codes usable on a phone? | Known unknown | Phase 19 | Spike: radial wheel versus a short swipe code, tested in emulation and on the owner's phone | Owner calls a resupply mid-fight without dying | Owner avoids airdrops on mobile | open |
| U-09 | Do walls and corridors stay readable on a phone screen? | Known unknown | Phase 16 | Spike: one corridor-heavy template, screenshots at phone size | Every lane is clear at a glance | Owner gets stuck or loses track of enemies behind walls | open |
| U-10 | Does persistent power make the shallow waves boring for veterans? | Known unknown | Phase 17 | Sim a mid-armory player through cycle 1; owner plays a run with `?debug&credits=` | Veterans use deep insertion and enjoy it | Veterans drag through 15 easy waves every run | open |
| U-11 | Single-screen rooms or larger scrolling maps? | Decided | Phase 16b | Owner: single-screen rooms for waves 1 to 3, scrolling maps from wave 4 | | | building |
| U-14 | Does a shared duo camera work on scrolling maps, or does one player drag the other? | Known unknown | Phase 16b | Spike: shared camera with zoom-out and soft tether on one 2 by 2 map | Duo players stay together naturally | Constant tug of war; consider split screen or a bigger zoom range | open |
| U-15 | Is ABR's overheat fun, or just a nerf? | Known unknown | Phase 17b | Owner plays the SMG and LMG with ABR at the 17b gate | Players manage heat on purpose (bursts, swapping) | It feels like a broken gun | open |
| U-12 | Deep-cycle waves may run very long (the static model shows pressure rising about 2.2x per cycle) | Known unknown | Phases 10, 13 | Sim cycles 2 and 3 with an average armory; measure wave length | Cycle 2 waves under about 3 minutes | Waves drag; tune budgets down and difficulty into mechanics | open |

## Spike rules
- One question per spike. Write the learning goal, what is out of scope, and the success and failure signals in the ticket.
- Spikes are merged like any ticket, but everything they add runs only behind `?debug&spike=<id>`, so they never change normal play. They are removed or promoted into a real ticket later.
- The Builder writes the finding (what was tried, what was seen, proceed, tune or rethink) in the PR body. The Planner copies it here and asks the owner if the finding needs a decision.
