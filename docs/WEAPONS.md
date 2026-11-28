# Weapons: roles, traits and tiers

The full catalog (20 guns, 7 melee weapons, 10 throwables, 9 airdrops) is in `data/armory.js`, with design intent in `docs/ARMORY.md`. Tiers below become permanent upgrade tracks in the armory (Phase 17). This file keeps the role and best-use situation for each weapon.

Today every weapon is `run.damage × multiplier`, so the +8 damage card boosts all of them equally and nothing specializes. The plan gives each weapon a job that matches an enemy problem.

## Roles

| Weapon | Role | Trait (new) | Best against | Weak against |
|---|---|---|---|---|
| Service pistol | Reliable fallback | Reloads 40% faster than other guns | Early waves, cleanup | Crowds, armor |
| Rivet SMG | Armor shredder | `shred`: each hit adds +4% damage taken for 2 s, stacks to +40% | Armored elites, bosses, Heavies | Long range |
| Breach shotgun | Crowd control | `knockback` 60 px and `stagger` .25 s on 3+ pellet hits | Runners, Skitters, Maws up close | Spitters, range |
| Scout rifle | Precision | `pierce` 2 targets, `ignoresShield` (Riot Guards and Shielded elites) | Guards, lines of enemies, Spitters | Swarms at close range |
| Arc carbine | Chain | `chain`: each burst's third round arcs to 1 nearby enemy for 50% | Mixed packs, Spark Rats | Single tough targets |
| Bazooka | Burst clear | Splash (exists) | Clusters, Wardens | Fast enemies, ammo cost |
| Grenade launcher | Over cover | Lob (exists) | Enemies behind cover, Spitters | Close range |
| Cat bomb catapult | Area denial | Lob plus fire zone (exists) | Chokepoints, Choir summons | Fast single targets |

Implement each trait once in the bullet hit code and read it from the `weapons` table. No weapon-name checks in logic.

## Tiers

Each owned weapon can be upgraded. **Today** (as built in Phase 7) tiers are bought at the outpost per run and unlock by act. **From Phase 17** (owner decision) they are permanent: bought once in the bunker as the armory's trait track, unlocked by depth reached, and outposts stop selling them.

| Tier | Unlocks | Cost | Effect |
|---|---|---|---|
| Mk II | Act 3 | 60% of base weapon price | +20% weapon damage multiplier, trait strengthened (see below) |
| Mk III | Act 5 | 100% of base weapon price | +20% more, trait strengthened again |

| Weapon | Mk II | Mk III |
|---|---|---|
| Pistol | +4 magazine | Every 6th shot pierces |
| SMG | Shred cap +60% | +25% fire rate |
| Shotgun | +2 pellets | Stagger .4 s |
| Scout rifle | Pierce 3 | Headshot: 15% chance of 2x |
| Carbine | Chain to 2 | Chain at 70% |
| Bazooka | Radius +20% | 2 rounds per reload |
| Grenade launcher | Cluster: 3 small blasts | Fire zone on impact |
| Cat bomb | Fire lasts 50% longer | Two cats per shot |

## Boss rewards

Until the armory exists (Phase 17), bosses give the run rewards below. **From Phase 17 on**, each boss also drops a **blueprint** for an armory item you do not own yet, and its kill secures every unsecured blueprint from the run (haul at risk). The weapon or tier it gives still applies for the rest of the run.


| Boss | Reward |
|---|---|
| Wave 5 Gatekeeper | Next unowned base weapon, free, with ammo |
| Wave 10 Static Choir | Next unowned weapon, free, with ammo |
| Wave 15 Furnace Ram | Free Mk II on the equipped weapon (from Phase 17: for the rest of the run, if not owned permanently) |
| Wave 20 Choir and Ram | Choose 1 of 3 tier upgrades |
| Wave 25 The Broadcast | Cycle milestone, a blueprint drop, then a Distortion pick and cycle 2 |

## Upgrade cards

Keep the 7 existing cards. Add weapon-specific cards that only appear when that weapon is owned, for example "Hollow points: SMG shred +2% per hit" or "Choke: shotgun spread 20% tighter". This is how a run starts to have a build.
