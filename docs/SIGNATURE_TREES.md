# Dead Frequency: Signature trees

**Status:** approved by the owner (2026-11-29), all four characters as written. Decision D-6 sets the shape: 3 branches (Ability, Equipment, Signature weapon) of 4 nodes each, 12 per character.
**Lives at:** `docs/SIGNATURE_TREES.md` (protected). The numbers move to `data/characters.js` when built. The data file is the source of truth for tuning; this doc is the source of truth for intent.

## Rules for every tree
- **Points:** one point per operator level, starting at level 2, so a full tree is level 13.
- **Order:** nodes unlock in order inside a branch (1, then 2, then 3, then 4). Branches can be mixed freely.
- **Respec:** free, in the Bunker's Growth tab, between runs only.
- **Signature weapon:** node 1 of the weapon branch unlocks the weapon in its slot for that character. Its upgrades come from the branch, not from Mk tiers.
- **Overload:** each character keeps the Overload already in `DFArmory.overloads`. The Ability branch upgrades it.
- **Layer (D-8):** the tree is layer 2, character growth. It never stacks with an artifact of the same effect; if both apply, the stronger one wins.
- **XP pace:** a full tree should take about 15 to 20 runs, not 3. The current build gives level 5 after one wave-6 run. Retune XP in data so level 13 lands around run 15.
- **Balance:** every capstone should change how you play, not just add numbers. No node gives more than about 15% raw power on its own.

---

## Trainer · "The coach"
**Identity:** reads the field, stops the play, and punishes the stunned. Best for players who like control and timing.
**Overload:** Dead air. Every enemy on screen is stunned for 3 s and takes double damage.
**Art note (D-13):** the cap becomes a youth baseball cap with an original team logo (the "Relay Rats"), which ties into the Fastball Cannon and moves him away from any existing character.

| Branch | 1 | 2 | 3 | 4 · capstone |
|---|---|---|---|---|
| **Ability · Timeout** | **Quick whistle:** dodging lets out a whistle that staggers enemies within 80 px for 0.5 s | **Huddle:** +15% Overload meter gain while the combo is tier 3 or higher | **Long timeout:** Dead air lasts 4.5 s | **Sudden death:** during Dead air, melee does triple damage to stunned enemies and every kill refunds 1 s of dodge cooldown |
| **Equipment · Kit bag** | **Ball bucket:** start each run with 2 extra Bricks | **Scouting report:** elite icons show from twice as far, and elites take +15% damage from you | **Clipboard:** the Outpost Armory shows one extra item | **Game plan:** the first band pick in each biome offers 4 choices instead of 3 |
| **Signature weapon · Fastball Cannon** (primary) | **Unlock:** a pitching machine. Heavy balls (40 damage, one every 0.45 s) ricochet once and stagger | **Curveball:** ricochets twice, and each ricochet turns toward the nearest enemy | **Heater:** balls that hit a staggered enemy do double damage | **Perfect game:** every 10th ball is a heater that pierces everything in a line |

**Playstyle check:** stun with Dead air or the whistle, stagger with the Cannon, finish with melee (V). It feeds the melee loop from critique item H.

---

## Hood · "The ghost"
**Identity:** never where the enemy thinks. Dodges through crowds and fights with electricity. Best for players who like speed and risk.
**Overload:** Feedback. For 8 s, every shot chains lightning.
**Art note (D-13):** change the parka's cut and color (shorter, an open drawstring hood, a patch with the Relay's signal mark) so it no longer reads like a well-known cartoon parka.

| Branch | 1 | 2 | 3 | 4 · capstone |
|---|---|---|---|---|
| **Ability · Static** | **Slip:** dodge goes 20% farther and passes through enemies | **Charged step:** each dodge adds 3 Overload meter | **Long feedback:** Feedback lasts 10 s and chains to one more target | **Ground loop:** dodging during Feedback releases a lightning pulse around you (radius 90 px) |
| **Equipment · Pockets** | **Drawstring:** start each run with 1 Stink bomb. Enemies in the cloud lose track of you | **Soft soles:** your shots make 30% less noise | **Pickpocket:** melee kills drop 2 extra credits | **Hood up:** stand still for 1 s and you are unseen until you fire. Your first shot from hiding does triple damage |
| **Signature weapon · Static Sling** (sidearm) | **Unlock:** a slingshot with infinite ammo that replaces the Service pistol. Charged pellets jump to one more enemy at 50% damage | **Overcharge:** hold fire to charge. A full charge pierces 2 | **Grounded:** enemies hit by a jump are stunned for 0.3 s | **Storm cell:** every 6th pellet jumps to 4 enemies |

**Playstyle check:** dodge in, chain lightning through the pack, slip out. The highest skill ceiling of the four.

---

## Mack · "The closer"
**Identity:** a big guy in a shirt and tie who sells you the hard way. Soaks hits, knocks things over, and makes money doing it. Best for players who like to stand their ground.
**Overload:** Last stand. 8 s invulnerable, with infinite ammo and double fire rate.
**Art note (D-13):** swap the white shirt and narrow tie for a short-sleeve shirt with a loud patterned tie, a lanyard and a name badge ("MACK · SALES"). Change the glasses shape. That keeps the big friendly salesman and drops the resemblance.

| Branch | 1 | 2 | 3 | 4 · capstone |
|---|---|---|---|---|
| **Ability · Overtime** | **Thick skin:** close attacks do 15% less damage to you | **Pep talk:** below 30% health, the Overload meter fills 50% faster | **Long shift:** Last stand lasts 10 s and ends by healing 20 HP | **Clock out:** Last stand ends in a shockwave that knocks back everything within 140 px and deals the damage you blocked (capped at 200) |
| **Equipment · Briefcase** | **Lunch break:** medkits heal 50% more | **Company card:** 10% off in the Outpost Armory | **Pressed suit:** start each run with armor equal to 15% of max health | **Commission:** every 25th kill in a run banks 10 credits on the spot, so they're kept even if you die |
| **Signature weapon · The Closer** (heavy) | **Unlock:** a double-barrel with huge knockback. Enemies knocked into walls take splash damage | **Upsell:** the second barrel fires a slug that pierces | **Hard sell:** enemies knocked into other enemies stagger both | **Deal closed:** killing an elite with The Closer drops an ammo pack and resets your reload |

**Playstyle check:** hold a choke, knock the line back, cash in. Commission ties into persistent wealth without breaking the economy (10 credits per 25 kills).

---

## Toast · "Good dog"
**Identity:** fast, loyal and nose-first. Finds what others miss and bites what others shoot. Best for melee players and explorers.
**Overload:** Blackout. 6 s invisible, and melee executes anything.
**Note:** Toast plays like the others (carries guns in a harness), with the strongest melee kit. Toast and the "Good boy" artifact: if both apply, the dog the artifact summons is replaced by a stray cat that does the same job. A cheeky line, same effect.

| Branch | 1 | 2 | 3 | 4 · capstone |
|---|---|---|---|---|
| **Ability · Instincts** | **Zoomies:** +10% move speed while a combo is active | **Pack sense:** melee kills add triple Overload meter (instead of double) | **Long night:** Blackout lasts 8 s | **Pounce:** during Blackout, melee lunges up to 120 px to the nearest enemy |
| **Equipment · Collar** | **Fetch:** pickups within 150 px fly to you | **Thick coat:** +5% max health | **Nose:** "?" route nodes show a paw print if they are safe, and mimic caches growl as you approach | **Last bark:** once per biome, when downed, get back up at 50% health with a howl that scatters nearby enemies (if the Resurrection artifact also applies, it gives armor instead) |
| **Signature weapon · Bone Boomerang** (primary) | **Unlock:** a thrown bone that arcs out and returns. It pierces and never runs out of ammo, and you can't throw again until you catch it | **Big bone:** 30% larger and more damage | **Rebound:** the bone bounces off one wall on the way back | **Two bones:** throw two in a V |

**Playstyle check:** dash in during Blackout, execute with melee, fetch everything. Nose makes Toast the safe pick for mimic-heavy routes (D-10).

---

## What each character is for
| | Trainer | Hood | Mack | Toast |
|---|---|---|---|---|
| Fantasy | Control | Speed | Tank | Melee and loot |
| Overload | Stun all | Chain lightning | Invulnerable | Invisible executes |
| Signature weapon | Fastball Cannon (primary) | Static Sling (sidearm) | The Closer (heavy) | Bone Boomerang (primary) |
| Capstones | Stun punish, extra band choice, piercing heater | Lightning dodge, stealth opener, mass chain | Shockwave, banked credits, elite resets | Lunge, self-revive, double bone |
| Difficulty | Medium | Hard | Easy | Medium |

**Starter recommendation for new players:** Mack (forgiving). The title screen can say so once, in the first session.
