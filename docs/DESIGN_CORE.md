# Dead Frequency: design core

**Status: APPROVED by the owner (2026-11-28).** Agents follow it as the design brief. This file is protected. Only the owner changes it.

Keep it short. If a line here is not about what the game is for, it belongs in another doc.

---

## The game in one line
A horror top-down shooter for keyboard and twin-stick mobile: hold the dark against an endless broadcast, choose your route, spend to grow stronger, and see how deep you can go before the signal takes you.

## Identity: horror that thumbs its nose
The core is horror: dark, tense, hostile. Running through it, on purpose, is an irreverent streak that sets Dead Frequency apart and speaks to its audience: the Mother-in-Law zombie, busty zombies, overweight characters, the pizza place, cheeky dialogue, the poop throwable, the cat bomb. These are **intended style elements, not mistakes**. Agents keep them, extend them in the same spirit, and never "clean them up" for tone.

## Core fantasy
**You are the last operator on a frequency that never ends. Every wave you survive, the signal gets louder and you get more dangerous.**

Supporting layers:
- **The Holdout:** you read the dark, pick your ground and make a stand.
- **The Collector:** across runs you build an armory (guns, blades, gear, airdrops), a tougher operator (health and armor ranks), and a deck of cards that bend the rules.
- **The Showoff:** play fast and aggressive, chain kills, and unleash an Overload when the multiplier peaks.
- **The Partner:** someone is on the line with you, on the same keyboard or across the link.

## The loop
**In a run:** survive the wave → pick a route (and its reward and risk) → spend at the outpost → go deeper. Every fifth wave is a boss. After wave 25 the signal loops into the next **cycle**: the same five regions, remixed and harder, with one more Distortion stacked on. It never ends.

**On death:** the run resets (wave, in-run upgrades, bands, belt). **Your armory, operator and wealth stay:** unlocked weapons, melee weapons, throwables, airdrops, permanent upgrades, health and armor ranks, discovered cards and card slots, blueprints, credits, mastery and career unlocks. You start again stronger, and aim to go deeper.

**The long game:** depth is the score. The leaderboard ranks how deep a run reached (cycle, then wave), then score. Persistent power lets you go deeper; depth scaling always eventually wins.

**Loop drivers:** escalation you can feel; route choices with visible rewards; spending that matters right now (supplies, airdrops) and forever (armory); the combo multiplier and Overload; one more unlock away.

## Pillars

| Pillar | Means | Prioritizes | Sacrifices |
|---|---|---|---|
| **1. Fair dread** | Dark, tense and overwhelming, yet every threat is telegraphed and readable | Flashlight and darkness, sound cues, silhouettes, shape-plus-color cues, deaths that teach | Unreadable clutter, cheap one-shots from off screen, effects that hide threats |
| **2. The endless descent** | Each act is harder than the last, and each cycle is harder again, forever | Act and cycle escalation, Distortions, one new idea per wave, breathers between waves | A finite ending, flat difficulty, difficulty from HP alone |
| **3. Build the armory and the operator** | Runs reset, but your arsenal and your operator grow across runs, and every tool has a job | Permanent unlocks, blueprints, weapon roles, RPG vitals (health and armor ranks), cards, loadout choices, builds that differ | One best weapon or card for everything, unlocks that are only bigger numbers with no choice |
| **4. Aggression pays** | Fast, close and stylish play is rewarded | Melee, the combo multiplier, Overload, execution kills that refill ammo | Hiding in a corner as the best strategy, slow attrition |
| **5. Better on the same frequency** | Duo and link play are first-class | Revives, shared airdrops, duo bands and Overloads, roles for two players | Solo-only mechanics, balance that ignores duo |

**Tensions to manage:**
- Fair dread vs the endless descent: deep cycles add elites, Distortions and crowds, and readability still wins. When they conflict, cut pressure, never telegraphs.
- Build the armory vs the endless descent: persistent power must widen choices and push depth, never make early cycles boring. Deep insertion (starting at a later act) keeps veterans out of the shallows.
- Aggression pays vs fair dread: rushing in must be rewarded and survivable, not suicide. Telegraphs give the aggressive player their openings.

## Player
**Persona: the Descent Chaser.** Plays Dead Nation, Hades, Helldivers and Hotline Miami. Loves building a loadout, chasing a high score, and stories worth retelling ("I called the bomb on the Choir with one HP left"). Plays on a laptop with a keyboard, with a friend on one keyboard, and on a phone with twin sticks.

| Tolerance | Level |
|---|---|
| Difficulty | High, if deaths feel fair |
| Randomness | Medium: random spawns and drops are fine, random unfairness is not |
| Repetition | Medium: each act and each cycle must feel different |
| Session length | Phone: 10 to 25 minutes, so a run can be resumed at an outpost. Laptop: long runs welcome |
| Reward delay | Short in a run (something every 1 to 2 waves), medium across runs (a meaningful unlock every 1 to 3 runs) |

**Anti-personas (not designing for):**
- The story completionist who wants a finite ending
- The precision purist who rejects auto-aim on phones

## Emotional target
**Dread that breaks into power, with a smirk.** Cramped, radio-dark and hostile, then the release of a perfect combo, an Overload or an airdrop landing. The humor is crude, cheeky and confident, and it never makes a threat harder to read.
- Visual: flashlight cones, lamp pools, static and scanlines, broadcast color grades, blood and scorch that stay on the floor
- Audio: radio squelch, the Broadcast's voice between waves, weapon crunch, the hush before a horde
- Anti-patterns: jokes or gags that hide a telegraph or slow the action, gore with no gameplay reason, borrowed jokes or quotes (the humor must be original)

## Inspirations (borrow mechanics and feel, never names, art or text)
Dead Nation (darkness, hordes, persistent upgrades), Hotline Miami (lethal speed, combo multiplier, melee), Cult of the Lamb (crusade route map, runs that feed a base), Hades (rewarded route choices, boon families, heat-style difficulty, meta progression), Helldivers (airdrops called by input codes, resupply, orbital strikes, difficulty tiers), Escape from Duckov (stash, loadout, risk to your haul), The Ascent (twin-stick feel, varied arenas, tactical gear and augments), Doom (permanent health and armor growth earned in play), Balatro and Hades keepsakes (passive cards that bend the rules and rank up).

## Use this page to judge work
- Every ticket names the pillar it serves.
- A feature that serves no pillar, or breaks what a pillar sacrifices, needs the owner's approval.
- Content must fit the core fantasy, the emotional target and the identity above, including the irreverent style elements.
