# Dead Frequency MVP: critique and next-phase improvements

**Build reviewed:** `market-expansion-rc2` (local, 2026-11-29)
**Paths played:**
- Title, Loadout and Field notes
- A fresh wave 1 run that ended in death, then the Bunker
- A debug run (`?debug&god&seed=7`) through the Jungle: fight, Signal Cache, fight, wild wave, Burning Bush boss, Go deeper
- Harbor wave 6, death, Debrief

**Limits:** input was scripted and the debug run's kills were forced, so shots, accuracy and damage numbers from that run are not real. Sound and phone layout were not tested.
**Status:** owner-reviewed 2026-11-29. Decisions D-2 and D-6 to D-13 are recorded in `docs/UX_BLUEPRINT.md` section 8, and D-8 (the three layers) is specced at the end of this file. Items become work when they move into `docs/ROADMAP.md` or a ticket.

## What already works
- **The route map** is the best screen in the game: clear icons, a readable path, and two-step selection.
- **Harbor** looks great: the cargo, the water and the telegraphs all read well. Use it as the visual bar.
- **The Outpost** now has a results band, a status band, a loadout band, and Armory and route-map actions, as planned.
- **The death loop exists:** Signal lost, Go again, Debrief with Kept and Run ended columns, then the Bunker.
- **Biome cleared** offers Extract or Go deeper. Character cards show per-character progress.
- **The title screen is clean:** four characters, Play Solo, Loadout, Field notes.

## The hard part
The loop is complete, but it isn't yet fair or clear for a new player. Wave 1 kills a hesitant player in seconds. The first death leads to a shop where nothing is affordable. Six controls are on screen before the first shot. Two shops sell the same gun at different prices. And the main debug tool for testing (`god`) doesn't stop deaths, so the agents can't test the late game reliably.

## Summary

| # | Improvement | Priority | Size |
|---|---|---|---|
| 1 | Wave 1 grace: a hesitant new player should not die in seconds | P0 | M |
| 2 | Fix `?debug&god` | P0 | S |
| 3 | First death must leave a reason to return | P0 | M |
| 4 | Reveal controls one at a time | P0 | S |
| 5 | Resolve the E key conflict | P0 | S |
| 6 | One price per gun, and a clear split between the two shops | P1 | M |
| 7 | One ammo story | P1 | S |
| 8 | Biome cleared as reward cards, plus the biome title card | P1 | M |
| 9 | Make safe rooms feel like a reward, not a detour | P1 | M |
| 10 | Fewer menu hops: one action bar, no empty Prep screen | P1 | M |
| 11 | Copy and grammar pass on end-of-run text | P1 | S |
| 12 | Enemy readability in the dark | P1 | M |
| 13 | Portal timer and pickup collection | P2 | S |
| 14 | Economy check: credits from one run vs Bunker prices | P1 | S |
| 15 | Route map art for every biome | P2 | S |
| 16 | Stale death line carries into the next run | P0 | S |
| 17 | Operator can leave the Signal Cache room bounds | P1 | S |

---

## P0: fairness and testability

### 1. Wave 1 grace
- **Evidence:** a fresh profile that pressed nothing died in wave 1 at about 8 seconds, from 100 HP, "Downed by Drifter close attack". Four seconds in, eight Drifters were on screen from several sides, although `waves.js` sets wave 1 to one edge.
- **Change:**
  - Check that wave 1 really spawns from one edge.
  - For the first 15 seconds of a fresh profile's first run, spawn a slow trickle with lower contact damage.
  - Once per fresh profile, the Relay saves you at 1 HP with a line ("Not yet. Move.").
- **Done when:** a fresh player who stands still survives at least 20 seconds of wave 1, and first-session check F2 (first kill within 20 seconds) passes.

### 2. `?debug&god` must prevent death
- **Evidence:** with `?debug&god` the operator lost health in Harbor and died at wave 6.
- **Change:** in god mode, skip all damage and all death paths. Show a small "GOD" tag in the HUD so screenshots can't be mistaken for real play.
- **Done when:** a scripted god run survives 25 waves standing still. Add this to the QA regression list, since agents rely on it to reach late waves.

### 3. The first death must leave a reason to return
- **Evidence:**
  - The first death says "Kept 0 credits, XP and unlocks", then opens a Bunker with 0 credits and 20 guns, none affordable.
  - The first death screen only offers the Bunker. Go again appears only from the second death.
  - First-session promise 5 fails.
- **Change:**
  - Bank each wave's clear bonus the moment the wave is cleared, so dying in wave 2 still keeps something.
  - On the first death, the Bunker opens on one spotlight item the player can afford or is close to ("Rivet SMG · 120 · you have 64 · reach wave 3"), and offers Go again.
- **Done when:** every first death ends with at least one concrete next goal shown, and first-session check F8 passes.

### 4. Reveal controls one at a time
- **Evidence:** at wave 1 the strip under the arena shows Move, Fire, Reload, Dodge, Melee and Barrel, plus throwable select (E) and Throw (G). By Harbor it also shows weapon slots 1 and 2, Ammo drop (Q) and Overload (T).
- **Change:** the strip shows only what the ladder (`data/onboarding.js`) has revealed for this profile. Each new key appears at its trigger, with its one-line prompt, then joins the strip. Veterans see the full strip.
- **Done when:** a fresh profile sees only Move and Fire at the start of wave 1.

### 5. Resolve the E key conflict
- **Evidence:** E selects the throwable, and the Signal Cache prompt says "E · Open cache". The same key does two things.
- **Change (decided, D-9):** F means "use" everywhere (barrels already use F near an object; caches, traders and portals join it). E stays throwable select. Update `docs/CONTROLS.md` and the gamepad mapping.
- **Done when:** no key has two meanings in the same context.

## P1: clarity of the loop

### 6. One price per gun, and a clear split between the shops
- **Evidence:**
  - The Armory sells Rivet SMG for 30 credits "for this run". The Bunker sells it for 120 to own.
  - The Armory's Firearms tab lists about 15 guns marked "Available after wave N".
  - The Armory has six tabs; Field kit holds three items.
- **Change (decided, D-12):**
  - The Armory sells run-only things: supplies, throwables, and one trial gun per stop, labelled **Rent · this run**. Owned guns are equipped from the Loadout panel, not bought.
  - The Bunker sells **Own · every run**.
  - When a gun appears in both, its card shows both prices side by side.
  - Cut the Armory to two or three tabs.
- **Done when:** a player can say, without help, what a rented gun is and what owning one means.

### 7. One ammo story
- **Evidence:** the HUD shows the pistol as 12 / ∞, while the inventory line says "102 shared reserve". The Scout rifle shows 8 / 326.
- **Change:**
  - The sidearm is always infinite.
  - Other guns draw from one shared reserve, which the HUD shows with an ammo icon and number next to the gun.
  - The inventory line names it the same way ("Rifle ammo 326").
- **Done when:** the same ammo number appears in the HUD, the Outpost and the Armory.

### 8. Biome cleared as reward cards, plus the biome title card
- **Evidence:**
  - "Burning Bush down" is a 45-word paragraph mixing three rewards (Rivet SMG and rounds, an Armory trip to swap out the Scout rifle, Quick draw unlocked) with a Harbor preview.
  - Go deeper jumps straight to the Harbor route map. There's no title card.
- **Change:**
  - Show reward cards with icons. The gun card has **Equip now** and **Keep current** buttons, so there's no Armory trip.
  - Extract lists exactly what you keep.
  - Add the two-second biome title card from blueprint S-19.
- **Done when:** the screen has 40 words or fewer and every reward can be acted on there.

### 9. Safe rooms as a reward, not a detour
- **Evidence:** the Signal Cache is a walk to a chest and one press, then a cut to a second Outpost in a row (Cache secured). It also takes a wave number ("Wave 02 Signal Cache").
- **Change:**
  - Open the cache with a payoff: coins burst out and a reward card appears in the room.
  - Then go straight to the route map, with an Armory button on that card if there's something to spend.
  - Label stops as "Stop 02", not "Wave 02", unless they hold a fight.
- **Done when:** a safe room takes two inputs and leads straight to the next choice.

### 10. Fewer menu hops
- **Evidence:**
  - A returning character goes Title → Ready to deploy (which only shows "Service pistol · Combat knife") → Deploy.
  - The Armory stacks three buttons above its content: Back to Outpost, Loadout, Continue to route map.
  - The Loadout button appears on five screens.
- **Change:**
  - Put Deploy on the character card and remove the Prep screen until it has real choices (S-12).
  - Use one bottom action bar on every menu: Back on the left, the primary action on the right.
  - Make the Loadout band clickable to edit, instead of a separate button.
- **Done when:** a returning player is in a run within two presses of the title screen.

### 11. Copy and grammar pass
- **Evidence:**
  - "Kept 0 credits, XP and unlocks." reads as if all three are zero.
  - The Relay says "Well, guess I'm dying." after the death.
  - "1 cards".
  - "magazines.." with a double period.
  - "0 available" on a Bunker spotlight line.
- **Change:** a pluralization helper; Relay death lines in the past tense; one line per kept item.
- **Done when:** all end-of-run and shop text passes a copy check.

### 12. Enemy readability in the dark
- **Evidence:** in the Jungle, Drifters are grey-green on dark ground. Outside the flashlight cone they nearly disappear, even at desktop size. Harbor reads much better because its ground is lighter and has more texture.
- **Change:**
  - Add a faint rim light or outline to enemies outside the cone.
  - Add a spawn tell at the map edge.
  - Lighten the Jungle ground one step.
  - Check at phone size and in grayscale (pillar 1, fair dread).
- **Done when:** every enemy can be found within half a second at 390 px wide.

### 14. Economy check
- **Evidence:** the wave 6 debug run kept 1,077 credits (81 kills, some forced). Bunker guns cost 120 to 600, so one run could buy several permanent guns. The target armory cadence is 0.3 to 3 runs per unlock.
- **Change:** measure credits per run from real (unforced) runs with the curve tool. If one run funds more than one unlock, lower per-kill pay or raise Bunker prices in `data/`.
- **Done when:** `tools/curve.mjs --check` passes on real run data, and the median run funds about one unlock.

## P2: polish

### 13. Portal timer and pickups
- **Evidence:** the portal is labelled "EXIT", and an "Enter portal" button sits below the arena. After more than 18 seconds there was no countdown, and pickups stayed on the floor.
- **Change:** implement the S-04 defaults: an 11-second ring countdown around the portal that stops while paused, pickups pulled to the player when the wave clears, and the label "Portal".
- **Done when:** walking away from the portal sends the player on after 11 seconds with everything collected.

### 15. Route map art for every biome
- **Evidence:** the Jungle route map has an illustrated canopy background; Harbor uses a plain grid.
- **Change:** one background per biome, in the same style as the Jungle's.
- **Done when:** all five biomes have one.

---

### 16. Stale death line
- **Evidence:** after Go again, the Relay bubble kept showing "Well, guess I'm dying." through the whole new wave 1.
- **Change:** clear dialogue, alerts and perk notices when a run starts.
- **Done when:** a new run starts with an empty or fresh line.

### 17. Signal Cache bounds
- **Evidence:** in the Signal Cache, the operator ended up at y = 35, above the room's top wall, in the dark border.
- **Change:** clamp movement to the room's walls in safe rooms (they use a smaller box than the arena).
- **Done when:** the operator can't leave a safe room's floor.

## Suggested order
1. **First:** items 2, 1, 3, 4 and 5. Fair, testable and learnable come before anything new.
2. **Then:** items 6, 7, 8, 10 and 11. One pass over the shops and menus.
3. **Then:** items 12, 14 and 9, which need playtests and measurement.
4. **Last:** items 13 and 15.


---

# Part 2: system reviews

These answer the owner's questions from 2026-11-29. The evidence comes from the same build, plus its live data (`DFArmory`, `enemyStats`) and a second scripted run as Hood. Each section ends with numbered recommendations, each tagged **Quick win** or **Bigger**.

## A. What carries over after a run
**The rule (D-1):** each character has its own save, and nothing carries over between characters.

**Kept per character**

| Kept | Why |
|---|---|
| Credits | Persistent wealth, the core promise of the loop |
| Owned guns and blades, and their Mk tiers | The armory is the long-term goal |
| Vital ranks (health, armor and 8 others) and cores | The DOOM-style RPG layer |
| Artifacts found, and card slots (1, then 2, then 3) | A collection to complete |
| Operator level and signature unlocks (D-6) | What makes each character different |
| Weapon mastery | Rewards sticking with a gun |
| Contracts, relics, best depth, personal leaderboard | Goals and bragging rights |

**Lost at the end of a run:** run weapons (rented or found), consumables, bands, Distortions, the combo, unsecured blueprints (unless extracted), and the checkpoint.

**Shared across the account (decided, D-7):** settings, the Field notes threat codex, broadcast styles and the global leaderboard.
- **Why:** these are knowledge and options, not economy, so sharing them keeps the spirit of D-1. Re-learning which enemy does what because you switched character would feel like a punishment, not a fresh start.

**Recommendations**
1. **Quick win.** Show the Kept and Lost rules on the Bunker screen once ("Stays with Trainer" and "This run only" labels on cards), so nobody learns them by losing.
2. **Bigger.** Give operator level a purpose. The Debrief shows "+915 XP · Level 5", but level only gives auto-assigned perks during a run. Make each level grant one point in that character's signature tree (see D).

## B. Enemy variety
**Verdict:** the roster is wide but plays narrow. Most enemies walk at you and hit on contact, and four of them are placeholders.

**Evidence (from `enemyStats`)**
- 15 regular types, 7 boss or mini-boss types, and 4 "guests" (saint, wake, mile, carol) with stats identical to the Drifter (38 HP, speed 80, damage 13). The guests are filler.

| Attack type | Who has it |
|---|---|
| Contact | Drifter, Runner, Skitter, Cleaver, Pumpkin |
| Charge | Heavy, Gatekeeper, Ram, Raptor |
| Ranged bolt | Spitter, Spark Rat |
| Wide arc | Maw |
| Cloak | Shade |
| Front shield | Riot Guard |
| Radial spray | Mother-in-Law |
| Lunge | Cleaver |

- Elites add modifiers: armored, hasted, regenerating, splitting, volatile, shielded.

**Missing attack types**, each of which forces a different movement decision:
- **Area denial:** a lobber that leaves acid or fire pools you have to path around.
- **Summoner:** something that raises the dead from corpses, so it becomes the target.
- **Ambusher:** burrows and pops up near the player. Its tell is a dirt mound.
- **Grabber:** pins you until you mash melee or a partner frees you. Strong in duo.
- **Thief:** grabs a dropped blueprint or credit pile and runs for the edge. A direct haul-at-risk moment.
- **Bomber:** a slow exploder that you shoot early or dodge. It also chains with barrels.

**Recommendations**
1. **Quick win.** Turn the four guests into real variants by giving each a single verb (for example, Wake = slow exploder, Carol = summoner). The art sheet's clown, pumpkin head, Dracula and bloated zombie can carry them.
2. **Quick win.** Give every biome one signature enemy that only appears there and teaches that biome's lesson. The Harbor Guard already does this; Hospital and Tundra need theirs.
3. **Bigger.** Add one enemy per missing attack type, one ticket each, each with a telegraph that works without color.

## C. Dialogue frequency
**Verdict:** dialogue is too sparse to give the characters personality, and when it does appear it sometimes lands at the wrong moment.

**Evidence**
- In 30 seconds of wave 2 as Hood, the only line was "A portal. On the ground. I guess I go in it?", plus a level-up notice.
- The dying line carried into the next run (item 16).
- The Merchant has one bark, and new-enemy intros are text lines.

**Target:** one line roughly every 20 to 40 seconds of play, never during a boss telegraph, and never the same line twice in a run.

**Recommendations**
1. **Quick win.** Add a bark table in `data/` keyed by trigger and character. Triggers: wave start, first kill, low health, near death and survived, multi-kill, elite killed, boss intro, boss phase change, airdrop called, Overload, picking up a new gun, entering each biome, Outpost arrival. Write 3 or more lines per trigger for each of the four characters. Use a cooldown and no-repeat rule.
2. **Quick win.** Give the Relay a voice of its own between waves: one line at the Outpost reacting to the last room ("Twelve down. Your aim is bad but enthusiastic.").
3. **Bigger.** Character-to-character lines in duo, and NPC lines from the asset sheet's Quartermaster (Bunker) and Nurse (medkit shop).

All lines follow the content rule: original, cheeky, Teen.

## D. Temporary buffs, artifacts and RPG layers
**Decision (owner, 2026-11-29): the three-layer merge is approved.** See "Approved: three-layer merge" at the end of this file.

**Verdict:** too many systems that overlap and mostly can't be seen. There are 8 layers:
- **Level-up perks:** automatic, no choice.
- **Bands:** offered at some Outposts.
- **Artifacts (cards):** 27, with 1 to 3 slots.
- **Relics:** 5, from contracts.
- **Vitals:** 10 tracks, costing credits plus cores.
- **Mastery:** automatic.
- **Mk tiers.**
- **Contracts.**

A player can't name what most of them do, and none of them gives a choice in the middle of a fight.

**Recommendations**
1. **Bigger. Merge into three layers with clear jobs:**
   - **This run (choices):** bands become Hades-style picks, choosing 1 of 3 after each fight or boss, with an icon and a one-line effect. Level-up perks merge into this pick.
   - **This character (growth):** vitals plus a small signature tree per character (D-6). Operator level gives points.
   - **Collection (identity):** artifacts. Relics merge into artifacts, so contracts reward an artifact.
2. **Quick win.** Show active buffs in the HUD as small icons with timers (Overload, bands, artifact effects that trigger). Today they're invisible.
3. **Quick win.** Make cores easier to earn. One core every 5 waves of best depth means a new player waits a long time for the first vital rank. Give one core per boss kill as well.
4. **Quick win.** Add synergy text. When two bands of a family are held, show "Duo: <name>" on screen. The duo bands exist in data but aren't visible.

## E. Map and level design: quick wins
**Verdict:** the Jungle's five hand-made rooms and Harbor's docks look good. After that, rooms are cover clusters on scrolling maps, which read as samey.

**Quick wins**
1. **One landmark per room:** a wreck, a radio mast, a crashed truck. It helps orientation and screenshots.
2. **Spawn tells at the edges:** rustling bushes, a door banging, water splashing, one second before a spawn (pillar 1).
3. **Barrel layouts on purpose:** place them in chains near chokepoints, so they become a tactic rather than clutter.
4. **Destructible cover:** use the asset sheet's broken crate, sandbags and barrier states. Cover that wears down pushes the player to move.
5. **A light-source rule:** lamps and flares make safe pockets in dark biomes, and some enemies avoid light.
6. **Room shapes:** each biome gets at least one corridor room, one open arena and one room with a choke, chosen by the route map node type.
7. **Objective rooms (Phase 16):** hold a point, protect the radio, escort the Archaeologist. One per biome breaks up "kill everything".

**Bigger:** hand-make five rooms per biome, the way the Jungle has, before adding more procedural variety.

## F. Treasure rooms, and the fake one
**Verdict:** today the cache is a dark room, a chest, one press and a cut to the Outpost. There's no payoff moment.

**Make it look cooler**
1. **Light reveal:** the room starts dark, the chest glows, and lights flicker on in sequence as you approach.
2. **Rarity glow:** the chest's color and particles hint at what's inside. Pair the glow with an icon so it never relies on color alone.
3. **The open:** a short freeze, the lid opens, and coins and items burst out and get vacuumed to the player. A reward card appears with the Relay's or the Archaeologist's line.
4. **Choose 1 of 3 chests**, sometimes, so it's a decision rather than a button.

**The fake treasure room (mimic): approved (D-10), with three conditions**
1. **Fair dread.** A real tell for players who look: the chest breathes, its shadow is wrong, or there's a tooth at the seam. The Field notes add it to known threats after the first encounter.
2. **Worth it.** Beating the ambush pays more than a real cache (double credits, or a blueprint), so it's a gamble, not a punishment.
3. **Not too early.** Never on a fresh profile's first run, and never in the Jungle's scripted opening. At most 1 in 5 caches after that. The route map's "?" Random node is the natural home: it can roll a mimic.

## G. Do the limit breaks (Overload) matter?
**Verdict:** on paper they're strong. In play they aren't felt.

**Evidence**
- **Effects:**
  - Trainer's Dead air stuns everything for 3 seconds with double damage.
  - Hood's Feedback chains lightning for 8 seconds.
  - Toast's Blackout makes you invisible and melee executes.
  - Mack's Last stand gives 8 seconds invulnerable with infinite ammo.
- **Charge:** the meter needs 60 points: 1 per kill, 4 per elite, 15 per boss, double for melee. The first Overload arrives around wave 3 or 4.
- **Visibility:** the only sign is a small "T · Overload ready" chip under the arena. There's no visible meter while it charges, and no activation moment.

**Recommendations**
1. **Quick win.** Show a meter that fills around the health bar or portrait, pulses when full, and plays a sound cue.
2. **Quick win.** Make activation a moment: a 0.3-second freeze frame, a screen flash (with a reduced-motion version), the character's line, and the effect's name on screen.
3. **Quick win.** Show the remaining duration as a draining ring.
4. **Bigger.** Tie it to the combo. Reaching combo tier 4 or higher fills the meter faster, and the Overload ends with a score bonus for kills during it. That way it pays off the "aggression pays" pillar.
5. **Check:** the hero order in code (Trainer, Hood, Toast, Mack) differs from the title screen (Trainer, Hood, Mack, Toast). Confirm Mack gets Last stand and Toast gets Blackout.

## H. Is melee working?
**Verdict:** the mechanics work in code, but players have no reason to use them.

**Evidence**
- **The knife:** 34 damage, reach 46, swinging every 0.32 seconds.
- **The pistol:** 26 per shot, firing every 0.19 seconds, with infinite reserve. That's about 137 damage per second from range, against about 106 up close while taking 13-damage contact hits.
- **The payoff:** meleeing a stunned enemy executes it and refunds 8 rounds. With an infinite sidearm, that refund is worth nothing early.
- **In the scripted run** with fire held, enemies died before they got within reach. Zero melee swings fired across a full wave.
- **The intent is there:** the Rivet SMG's tip says "Dodge in, tag an isolated enemy, then finish with V while it staggers," which is a DOOM-style finisher loop. But nothing on screen marks a staggered enemy as ready to finish.

**Recommendations**
1. **Quick win.** Mark staggered enemies: a "V" glyph and a pulse over enemies that can be finished.
2. **Quick win.** Give the finisher a payoff the pistol can't: a little health (DOOM's glory kill), a dodge refresh, and extra Overload meter. Drop the ammo refund, or keep it for non-sidearm ammo only.
3. **Quick win.** Add a short lunge (about 40 px) on V with a few frames of invulnerability, so committing to melee isn't the same as standing in a crowd.
4. **Bigger.** Give every gun a stagger value, so the loop becomes "shoot to stagger, V to finish" across the arsenal. Blades then differ by how they finish (the bat launches, the baton chains, the sledge clears a ring).

## Additions to the order
- **With the P0 items:** items 16 and 17, and A1, which is cheap and prevents confusion.
- **Next tier:** H1 to H3 and G1 to G3, which are small and make two existing systems felt. Then C1 and C2, the bark table.
- **Then:** D1, the three-layer merge, which is the biggest design change and needs owner sign-off. Then B1 and B2, and E1 to E4.
- **Later:** B3, E6 and E7, F3 and F4, and the mimic once the first session passes.


---

# Approved: three-layer merge (D-8, owner, 2026-11-29)

Every buff, perk and upgrade belongs to exactly one of three layers. A system that doesn't fit is cut or folded in.

| Layer | Job | Lasts | Contains | How you get it |
|---|---|---|---|---|
| **1 · Run picks** | Choices in the middle of a run | This run only | Bands (families, plus duo bonuses when two of a family are held). The old level-up perks fold into the band pool | Pick 1 of 3 after each fight room and each boss |
| **2 · Character growth** | Make this character stronger | Forever, this character only | Vitals (10 tracks), the signature tree (D-6), weapon Mk tiers, weapon mastery | Vitals: credits + cores. Tree: one point per operator level. Mk tiers: credits. Mastery: kills |
| **3 · Collection** | Identity and build style | Forever, this character only | Artifacts: the 27 cards plus the 5 relics, 32 in all. Equip 1, then 2, then 3 slots as cycles are cleared | Found in runs, caches and mimics, and rewarded by contracts |

**What changes in the build**
1. **Level-up perks** stop applying automatically during a run. XP becomes operator level (layer 2), and each level gives one signature tree point.
2. **Band offers** move from some Outposts to a pick of 1 of 3 after every fight room and boss. Each band shows an icon, a one-line effect and its family. A duo bonus announces itself on screen when it triggers.
3. **Relics** become artifacts. The title screen relic picker goes away; artifacts are equipped in the Loadout. Contracts award artifacts.
4. **Cores:** +1 per boss kill, in addition to the depth rule.
5. **HUD:** active run picks and timed effects show as small icons with timers. Equipped artifacts show in the Loadout and the pause screen.
6. **The Bunker's tabs** follow the layers: Armory (guns, blades, Mk tiers), Growth (vitals, tree), Artifacts.

**Remaining**
- **D-6:** all four signature trees are approved in `docs/SIGNATURE_TREES.md`. Until they're built, operator level points bank up unspent and the UI says "Signature tree coming".
- **Band pool (decided, D-11):** about 18 bands in 6 families of 3 (the existing families plus the folded-in perks), every one with an icon.

**Files to update in the same PR (all protected, so they need the owner's approval):** `docs/ARMORY.md` (sections 7, 14 and 15), `harness/BLUEPRINT.md` (decisions), `data/armory.js` (relics into cards, band pool, cores per boss), and `data/onboarding.js`. On the ladder, the band pick goes after the first fight's break in run 1, and the Artifacts tab and growth tab go at the start of runs 2 to 3.
