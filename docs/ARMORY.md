# The armory and the endless descent

Part 2 of the game: the systems that turn Dead Frequency into an endless loop a player builds toward over many runs. Numbers live in `data/armory.js` and `data/waves.js` (cycles, distortions). This file explains intent. Each system names the game it borrows from: we take the **mechanic and the feel**, never names, art, text or UI.

Roadmap phases: 13 to 22 (see `docs/ROADMAP.md`). Pillars refer to `docs/DESIGN_CORE.md`.

---

## 1 · Endless cycles and Distortions · Phase 13
*Borrowed from: Hades (Heat and the Pact), Helldivers (difficulty tiers), Cult of the Lamb (repeating crusades that deepen).* Pillar 2.

- After the Broadcast on wave 25, the signal loops: wave 26 is cycle 2, act 1. There is no last wave and no victory screen. The Broadcast's defeat is a milestone ("Signal broken · Cycle 2"), then the descent continues.
- Each cycle: more HP, damage, budget, elites and credits (`DFWaves.cycles`). HP growth carries over partly, so a new cycle opens with a short breather but never falls back to beginner levels (checked by `tools/curve.mjs`).
- At each cycle start, the player picks **one Distortion from three** (`DFWaves.distortions`). They stack for the rest of the run. Each adds +25% to the score multiplier.
- Each cycle remixes the world: different room templates (system 9) and a rotated biome order, so cycle 2 is not a replay of cycle 1.
- **Depth is the score.** Leaderboard rank: deepest absolute wave, then score. HUD shows `C2 · W07` style depth.

## 2 · The bunker and the loadout · Phase 17
*Borrowed from: Hades (the House between runs), Cult of the Lamb (the base your runs feed), Escape from Duckov (stash and loadout), Helldivers (picking stratagems before a drop).* Pillar 3.

- Between runs the player is in the **bunker**: armory, loadout, upgrade bench, airdrop terminal, mastery wall, records and leaderboard, and the radio operator. Start as menu screens; a walkable bunker can come later.
- **Loadout** before every run: sidearm, primary, heavy, melee, two throwables, airdrop slots (2 to start, 3 after the first cycle is cleared, 4 after cycle 2 is cleared), and card slots (1 to 3, section 15; the old relic slot becomes card slot 1). Only owned items can be equipped. **Three guns only** (owner decision): at outposts you can swap a slot for another owned gun of that type, a boss reward, or the black-market trial.
- The radio operator reacts to how you died, what you unlocked and how deep you went. Short original lines that replace the old film-quote barks (Hades's idea of a story that advances by dying).

## 3 · Armory: unlocks, blueprints, upgrades, aspects · Phases 17 and 18
*Borrowed from: Dead Nation (persistent weapon upgrades), Escape from Duckov (stash growth), Hades (weapon aspects unlocked over time).* Pillar 3.

- Everything persistent lives in the career save: owned items, upgrade levels, blueprints, credits, and (section 14 and 15) vital ranks, Cores and cards.
- **Unlock routes** (`unlock` in `data/armory.js`): start items; credit purchases once a depth is reached; **blueprints** that drop from bosses, elite dens and armory-cache routes, then get built for credits.
- **Upgrade tracks** per weapon (damage, magazine, handling, trait) bought in the bunker, persistent. The trait track is where the Mk II and Mk III tiers now live (owner decision: permanent, no longer sold at outposts). In-run upgrades (Hot load and friends) stay run-only.
- **Aspects:** weapon mastery (already in the game, one point per 40 kills up to +6) also unlocks one alternate form per weapon at max mastery, for example a Scout rifle aspect that marks targets for the partner. One aspect per weapon to start.
- Pacing target: a meaningful unlock every 1 to 3 runs (`tools/curve.mjs` armory cadence check).
- Weapons: 8 existing plus 12 new (`DFArmory.guns`), each with a role. Outposts offer swaps among owned guns plus one rotating "black market" gun to try for the run before it is unlocked.

## 4 · Melee · Phase 14
*Borrowed from: Hotline Miami (lethal close combat), Hades (attack and dash flow), Doom (kills that refill resources).* Pillars 4 and 1.

- A dedicated melee button, always available: V on the keyboard (partner B), a touch button on mobile, B / Circle on a gamepad (`docs/CONTROLS.md`). Replaces the current automatic 13-damage swing when out of ammo.
- Default **combat knife**, plus six melee weapons (`DFArmory.melee`): machete, fire axe, ball bat, shock baton, chainsaw, grave sledge. Each has damage, arc, reach and rate, and one trait.
- **Executions:** melee on a staggered, stunned or frozen enemy kills it instantly (bosses take a big hit instead) and drops ammo. Running dry is a playstyle, not a dead end.
- **Quiet:** melee makes no noise (system 10), so it pairs with stealth in the dark.
- The chainsaw uses fuel that refills between waves, and its kills drop extra ammo.

## 5 · Combo multiplier and Overload · Phase 15
*Borrowed from: Hotline Miami (combo score), Hades (the god gauge and Call), fighting-game supers.* Pillar 4.

- Kills inside a 2.7 s window build a combo. Every 6 kills step the multiplier ×1 → ×2 → ×3 → ×4 → ×6 → ×8 (`DFArmory.combo`). Getting hurt drops one tier.
- The multiplier scales score fully and credits by half, so style pays without breaking the economy.
- Kills also fill the **Overload meter** (melee and elites fill faster). When full, press Overload (T, partner N, a touch button, L3 + R3 on a gamepad; see `docs/CONTROLS.md`) for the operator's ultimate: Harrow "Dead air", Vesper "Feedback", Nox "Blackout", Mack "Last stand" (`DFArmory.overloads`).
- **Duet:** in duo, if both meters are full, both Overloads trigger together and last longer.
- Telegraphs and audio still play during an Overload. It must feel huge and stay readable.

## 6 · Airdrops · Phase 19

**RC2 resupply.** Q or the combat tray button buys 60 shared reserve rounds for 25 credits. The delivery takes three seconds with an 18-second base cooldown and a limit of two calls per combat wave. It also loads up to six rounds per active operator. A paid crate delivers immediately if the portal opens before it lands. The other drop types and directional inputs below describe the Phase 19 plan.

*Borrowed from: Helldivers (stratagems called with direction codes, resupply, orbital strikes, support weapons, reinforcing fallen teammates), Call of Duty (support calls as a reward).* Pillars 3, 4 and 5.

- Hold the airdrop key (Q, partner M) and enter the direction code with WASD or the arrows (`code` in `DFArmory.airdrops`); the operator stands still while the key is held. Touch: a radial wheel. Gamepad: hold the left bumper and use the d-pad. See `docs/CONTROLS.md`.
- A beacon is thrown like a throwable (reuses the throwable system). A beam marks the landing spot and counts down; the drop crushes whatever is under it.
- Each call costs credits from your persistent wealth (a sink that matters) with a cooldown and a per-wave limit. Airdrops are unlocked in the armory and slotted in the loadout.
- Nine drops: resupply, med station, sentry gun, floodlight tower, shield dome, napalm run, support weapon (a heavy you may not own yet; it takes the heavy slot until its ammo runs out, then your own heavy returns), Broadcast bomb (huge; it can always hurt the operator who called it, and the partner too when friendly fire is on), and Reinforce (duo only: bring your partner back mid-wave).
- Bosses take capped damage from the bomb, so it helps without skipping the fight.

## 7 · Bands: in-run powers · Phase 20
*Borrowed from: Hades (boon families, one per slot, duo boons).* Pillars 3 and 4.

- **Bands** are run-only powers in five families: Static (shock), Ember (burn), Hollow (crit and bleed), Ward (defense), Signal (combo and economy). See `DFArmory.bandFamilies`.
- Each band takes a **slot**: gun, melee, throw, dodge or Overload. One band per slot, so choosing is building.
- **Duo bands** appear when you hold bands from two specific families (`DFArmory.duoBands`).
- Bands come from route rewards (system 8) and sometimes from bosses, offered as a pick of three, with rarity raising their strength.
- The existing salvage cards stay as the common reward between waves; bands are the special ones.
- Powerups dropped in waves grow from 3 to 8, adding Overcharge (meter fill), Double tap, Ammo surge, Phantom (brief invisibility), and Magnet (pulls drops).

## 8 · Route map with rewards · Phase 20
*Borrowed from: Hades (doors that show their reward), Cult of the Lamb (the crusade map), Slay the Spire (seeing paths ahead).* Pillar 2.

- The outpost shows a small map of the next two waves. Each route shows its **reward icon** and its modifier (existing route modifiers stay).
- Rewards: Band (pick of 3), Armory cache (a blueprint), Wealth haul (+credits), Supply depot (free resupply), Safehouse (heal and repair), Elite den (harder wave, rare drop), Static shrine (take a curse for a big reward).
- Boss waves have one fixed path. The next-wave preview from Phase 3 stays.

## 9 · Rooms and objectives · Phase 16
*Borrowed from: Hades (handcrafted chambers sequenced at random), Dead Nation (streets, car alarms, chokepoints), The Ascent (varied arenas), Helldivers (objectives beyond "kill everything").* Pillars 1 and 2.

- Today every arena is a box with 4 to 6 blocks, mirrored and nudged, so levels look the same structurally. Replace that with **room templates**: 8 to 12 handcrafted layouts per biome, written as data grids, each rotated or mirrored, sequenced by seed. See the `design-room` skill.
- Templates add real structure: walls and corridors, doorways and chokepoints, dark rooms, destructible cover, shootable lights, explosive and alarm props (an alarm car pulls a horde), spawn vents and doors in fixed places, pits and ledges that enemies avoid.
- **Wave objectives** beyond survival, one per wave when the wave plan calls for it: Purge the nests (destroy spawners), Hold the relay (stay in a zone), Restore power (activate 3 generators under fire), Blackout (survive with lights out and flares), Escort the signal (a slow drone crosses the map).
- Waves 1 to 3 of every run use single-screen rooms. From wave 4 on, maps are larger and scroll (owner decision; Phase 16b).

## 10 · Horror systems · Phase 21
*Borrowed from: Dead Nation (darkness and hordes drawn to noise), survival horror (light as a resource).* Pillar 1.

- **Noise:** gunfire and explosions make noise that draws nearby enemies and wakes sleeping ones. Melee, the crossbow and knife executions are quiet.
- **Light:** flashlight cone, lamps that can be shot out, flares, the flare pistol, floodlight airdrops. Some enemies avoid light; Shades only uncloak in it.
- **New horror enemies:** a Stalker that hunts in the dark and retreats from light; a Screamer that calls a horde unless killed fast; sleeping clusters you can sneak past or set off. All telegraphed (pillar 1).
- **The Broadcast's voice** between waves and at cycle breaks: short, unsettling, original lines.

## 11 · Deep insertion · Phase 17
*Borrowed from: Helldivers (choosing where to drop), Hades (starting stronger as the house grows).* Pillars 2 and 3.

- Once you have reached a later act, you can start a new run there for a credit fee (`DFArmory.insertion`), with some starting belt credit. Score counts from where you start, and the leaderboard records true depth.
- This keeps veterans out of the easy waves without making them boring. Deep insertion is off for the Daily Broadcast.

## 12 · Decided by the owner (2026-11-28)
- **Haul at risk** *(Escape from Duckov)* · Phase 17: blueprints found in a run are **unsecured** until you beat the next boss, or **extract** at an outpost (end the run on purpose, keeping everything). Dying first loses unsecured blueprints. The HUD shows the unsecured haul. Credits, owned items, ranks and cards are never at risk.
- **Leaderboards** *(Spelunky's daily, Hades)* · Phases 17 and 22: a personal leaderboard in the bunker, and an online board for everyone (vitals and cards count) with a Daily Broadcast board. The online board runs on Cloudflare (Worker and D1) and verifies submitted replays headless (Phase 1) to stop cheating. Online link mode moves to a Cloudflare Durable Object in the same phase.
- **Friendly fire** *(Helldivers)* · Phase 19: a player setting, on or off, default off. It only governs damage between duo partners (airdrops, explosives and bullets). Your own explosives can always hurt you, as today with barrels. In link mode the host's setting applies.
- **Scrolling maps after wave 3** *(Dead Nation, The Ascent)* · Phase 16b: waves 1 to 3 of each run stay single-screen rooms, so the start of every run is fast and readable. From wave 4 on, maps are larger than the screen and the camera follows.
- **Resume at the outpost** · Phase 13b: the run is saved at every outpost; "Continue run" on the title screen picks it up.
- **Mk tiers permanent** · Phase 17, and **three-gun loadout** · Phase 17 (see sections 2 and 3).
- **Installable phone web app** · Phase 11.

## 13 · Style elements (intentional)
The horror core carries an irreverent streak on purpose (`docs/DESIGN_CORE.md`, Identity): the Mother-in-Law zombie, busty zombies, overweight characters, the pizza place, cheeky dialogue, the poop throwable, the cat bomb. Keep them. When adding content, extend the same spirit, for example:
- An overweight **Bloater** that waddles in, then bursts into a slowing cloud when killed (a cousin of the poop gag)
- **Pizza night**, an event wave at Midnight Pizza where health drops are slices and delivery drones bring the horde
- The radio operator and the Broadcast trading insults between waves
- Cards with a grin: Leftovers, Guilt trip, All you can eat, Stepped in it (section 15)

Rules that still apply: original jokes only (no borrowed quotes), a Teen or 12+ rating range (`.cursor/rules/40-content-and-ip.mdc`), and never a gag that hides a telegraph.

## 14 · Operator progression: vitals and Cores · Phase 17b
*Borrowed from: Doom (permanent upgrades earned in play), Rogue Legacy (a character that grows across lives), Hades (the Mirror of Night).* Pillar 3.

- **Vitals** are permanent RPG ranks for the operator (`DFArmory.vitals`). Confirmed by the owner:
  - **Vitality:** +5% maximum health per rank, 10 ranks, up to +50%.
  - **Plating:** start every run with armor equal to 5% of maximum health per rank, 10 ranks, up to 50%.
- **Also confirmed for testing** (the owner will trim after playtests): Bandolier (reserve ammo), Grenadier (throwables carried), Footwork (dodge cooldown, a second dodge charge at max), Conduit (Overload gain), Uplink (airdrop cooldown), Brass knuckles (melee damage), Lifeline (duo revive speed), High beam (flashlight range).
- **Cores** are the earned resource (never sold): one per operator level from level 8 on (the XP ladder continues past the existing 7 perks), first kill of each boss at each cycle depth, each contract, and each new personal best of 5 more waves (`DFArmory.cores`). Each rank costs 1 Core plus credits, rising per rank.
- **Fold the old bonuses in:** the lifetime-kill HP bonus and the "Hard to kill" perk convert into Vitality ranks, and "Flak jacket" into Plating ranks (`DFArmory.vitalsMigration`), so nobody loses power and nothing stacks twice.
- **Applied per operator:** in duo, each operator uses their own player's ranks. With one save on one keyboard, both operators share the career's ranks.
- Pacing target: maxing Vitality and Plating takes an average player roughly 40 to 60 runs. The sim checks this once Phase 10 exists.

## 15 · Cards · Phase 17b
*Borrowed from: Hades (keepsakes that rank up), Balatro (jokers that bend the rules), The Binding of Isaac (wild item synergies).* Pillars 3 and 4.

- **Cards** are passive artifacts discovered across runs and equipped in the bunker before a run (`DFArmory.cards`).
- **Slots:** 1 at the start, 2 once the first cycle is cleared, 3 once cycle 2 is cleared (`DFArmory.cardSlots`).
- **Discovery:** first kill of each boss type at each cycle depth (a card you do not own, while any remain), elite dens, contracts, a rare elite drop, and card packs in the bunker black market (a credit sink).
- **Ranks:** finding a card you already own ranks it up from I to III, with the values in its `ranks`.
- **The existing relics become cards** (Medic pin, Spotter notes, Iron choir, Flare rig, Linked magazines) with the same contract unlocks, so the current relic slot becomes card slot 1.
- **The owner's seven:** Quick draw, ABR, Foodfight, Resurrection, Boom bullets, Stepped in it, Good boy. Each has starting values and notes in the data:
  - Stepped in it stops draining at 25% health so the card never kills you.
  - Boom bullets never hurts you.
  - Good boy fetches drops and comes back next wave.
  - Resurrection works once per run.
- **Fifteen more in the same spirit:** Leftovers, All you can eat, Guilt trip, Last call, Tip jar, Glass jaw, Butterfingers, Night light, Pack rat, Blood bank, Hand-me-down, Couch potato, Loose change, Extra cheese, Cardio.
- **ABR overheats (owner request):** with ABR, rapid-fire weapons (Rivet SMG, Hush twins, Mourner LMG, Nailer, Litany minigun, Lantern flamer, Frost projector) skip magazines and fire straight from reserve, but build heat. At the cap they lock up for 1.5 s and vent; heat drains whenever you stop firing. Each weapon gets about 4 s of continuous fire from cold (6 s for the Mourner and Litany). Higher ABR ranks build heat more slowly. Other weapons keep ABR's plain instant reload. Values in `DFArmory.heat`. If the heat bar feels good, the flamer and minigun could use it natively later.
- Combos are the point: ABR with Butterfingers, Boom bullets with Extra cheese, Stepped in it with Couch potato. Caps in the data keep the wildest ones from breaking the game; the sim and playtests decide the rest.
- Each operator equips their own cards in duo. Two Good boys is two dogs.
