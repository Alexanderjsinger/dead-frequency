# Blueprint

The owner writes this. The Planner turns it into tickets. Edit it any time (GitHub's web editor is fine): changes reach the Planner on its next run. This file is protected, so agents cannot change it.

Write goals, not tasks. Say what should be true when it is done, and what matters most. Leave the how to the agents unless you care.

---

## North star
Dead Frequency is a horror top-down shooter for keyboard and twin-stick mobile. Survive the wave, pick a route, spend to grow stronger, go deeper. Death resets the run; the armory and wealth stay. The descent never ends, and depth is the leaderboard. Inspired by Dead Nation, Hotline Miami, Cult of the Lamb, Hades, Helldivers, Escape from Duckov and The Ascent (mechanics and feel only).

## Goals, in priority order
1. **Make the loop safe.** Finish Phase 1: fixed timestep and replays (needed for QA, for the sim, and later for a cheat-resistant leaderboard).
1b. **A first session that works.** Phase 1b: fresh-profile testing, one thing at a time, a first death that explains what you keep. Do this before any new player-facing system. From then on it is a standing gate (`docs/FIRST_SESSION.md`): new systems arrive hidden until they have a place on the ladder, and nothing goes live while the first session fails.
2. **Endless descent.** Phase 13: the run continues past wave 25 into harder cycles with Distortions; depth on the leaderboard. Then Phase 13b: resume a run at the outpost.
3. **Melee and style.** Phases 14 and 15: a real melee option, the combo multiplier and Overloads.
4. **Wealth and an operator that keep building.** Phase 7b (persistent credits, earning shaped by act and cycle), then Phase 17 (bunker, armory, loadout, blueprints, upgrade tracks, deep insertion), then Phase 17b (Vitality and Plating ranks earned with Cores, and passive cards with 1 to 3 slots).
5. **Levels with structure.** Phase 16: room templates and objectives, then Phase 16b: scrolling maps from wave 4 on.
6. **Airdrops.** Phase 19.
7. **Feel.** Phase 6b, any time a feel ticket fits between the above.
8. **Collectable arsenal and build variety.** Phases 18 and 20: new guns and throwables, bands, route rewards, more powerups.
9. **Phone and gamepad.** Phase 11.
10. **Measure it for real.** Phases 10 and 10b.
11. **Horror systems.** Phase 21.
12. **Original content.** Phase 12: replace borrowed film lines with original cheeky ones, and add new content in the same irreverent spirit (Bloater, Pizza night, radio banter) as you approve it.
13. **Leaderboards.** Personal leaderboard in the bunker (Phase 17) and the global leaderboard with Daily Broadcast (Phase 22, approved).

## Constraints
- Keep solo, local duo and frequency link working at every merge.
- Old saves must keep loading; persistent items and credits are never lost in a migration.
- No new third-party names, characters, art or lines. Inspirations are for mechanics only.
- Persistent progress (armory, vitals, cards, credits) is never lost or reset by a change.
- Keep the game a static site plus the existing Node relay. No build step.

## Taste notes
- Telegraph every attack. Deaths should feel fair, including for colorblind players: never color alone.
- Dark humor is fine. Keep it original.
- Prefer one strong idea per wave over many small ones.
- The irreverent style is intentional: the Mother-in-Law zombie, busty zombies, overweight characters, the pizza place, cheeky dialogue. Keep it and extend it. Original jokes only, Teen or 12+ range.
- Reward aggression: melee, combos and Overloads should beat hiding in a corner.
- Persistent power widens choices and pushes depth; it never makes the shallows the whole game.
- Climb act over act, but let each act breathe. Preview the next wave so nothing feels random.

## Gate answers
Write one line per gate when you have played it, for example:
`Phase 3: proceed` or `Phase 3: tune: wave 8 drags, Maws feel unfair in duo` or `Phase 3: rethink: waves feel samey`
- (none yet)

## Decisions made (owner, 2026-11-28)
- **Design core approved.**
- **Style elements are intentional:** keep the Mother-in-Law zombie, busty zombies, overweight characters, the pizza place, cheeky dialogue, the poop throwable and the cat bomb. No renames.
- **Haul at risk: yes.** Blueprints found in a run are secured when you beat the next boss or extract at an outpost. Dying first loses unsecured blueprints. Credits and everything already owned are never at risk.
- **Global leaderboard: yes** (Phase 22), plus a **personal leaderboard in the bunker**. One online board for everyone (vitals and cards count), with a Daily Broadcast board.
- **Friendly fire in duo:** a player setting, on or off. Default off.
- **Scrolling maps: yes, after wave 3.** Waves 1 to 3 of each run stay single-screen rooms; from wave 4 on, maps are larger and the camera scrolls (Phase 16b).
- **Resume at the outpost: yes** (Phase 13b).
- **Vital tracks:** add all ten (Vitality, Plating and the eight proposed). The owner will test and trim.
- **Cards:** all approved: the owner's seven, the five relic cards and the fifteen new ones (27 in total).
- **Server: Cloudflare.** The online leaderboard runs on Cloudflare Workers with a D1 database (free tier). Link mode's realtime relay moves to Cloudflare Durable Objects, which need the Workers Paid plan (about $5 a month). Set up from the Cloudflare dashboard; deploys run from GitHub Actions (`harness/SETUP.md` Step 10).
- **Mk tiers are permanent** armory upgrades bought once in the bunker. Outposts stop selling tiers once the armory exists.
- **First-session release gate (2026-11-28):** the whole first session is a gate, not just each ticket. A new player must be playing in 15 seconds, learn one thing at a time when they need it, understand their first death, and want a second run. Agents score it nightly; I tick the New player check on any release with player-facing changes. The ladder in `data/onboarding.js` is a starting proposal; I tune it from playtests.
- **Loadout of 3 guns only:** sidearm, primary, heavy (plus melee). Swap a slot at outposts with another owned gun, a boss reward or the black-market trial. No extra slots.
- **Installable phone web app: yes**, in Phase 11.
- **ABR drawback:** try overheating. With ABR equipped, rapid-fire weapons build heat instead of reloading and lock up briefly when they overheat (Phase 17b).

## Decisions still open
- None right now. New questions from the agents appear in `harness/STATE.md`.

## Changelog of this blueprint
- 2026-11-28: first-session release gate (goal 1b, Phase 1b, `docs/FIRST_SESSION.md`).
- 2026-11-28: owner decisions: Cloudflare server, permanent Mk tiers, 3-gun loadout, phone web app.
- 2026-11-28: owner decisions recorded (design core approved; haul at risk; global and personal leaderboards; friendly fire setting; scrolling maps after wave 3; resume at outpost; all vital tracks; all cards; ABR overheat).
- 2026-11-28: first version.
- 2026-11-28: added feel (6b) and run economy (7b); pacing note.
- 2026-11-28: added accessibility rule, run log (10b), QA severity levels and scope control.
- 2026-11-28: added fixed timestep and replays (Phase 1), gamepad (Phase 11).
- 2026-11-28: added debug HUD and hitbox overlays, debug flag registry, external review log, PWA decision.
- 2026-11-28: added design core (draft), playtest gates, unknowns and spikes, design decision and audit skills, death recap, session decision.
- 2026-11-28: style elements confirmed intentional; RPG vitals (Vitality, Plating) and cards added (Phase 17b).
- 2026-11-28: realigned to the owner's direction: horror genre, endless cycles, persistent wealth and armory; Part 2 goals (melee, combo and Overload, rooms, bunker and armory, airdrops, bands, horror systems, leaderboard).
