'use strict';
// Dead Frequency armory: everything a player can own, carry, call in or pick up.
// Classic script, loaded before game.js (after data/waves.js). Also loaded by tools/curve.mjs in Node.
// Numbers are starting values to tune by play and by the balance loop, not final balance.
// Design intent and sources of inspiration: docs/ARMORY.md. Names are original.
//
// Persistence (owner direction): unlocks, permanent upgrades, blueprints and credits survive death.
// The run belt (in-run purchases, bands, salvage upgrades) resets on death.

(function () {

// unlock: how a player gets it into the armory for good.
//   start: owned from the first run
//   credits: buy in the bunker once `depth` is reached in any run
//   blueprint: drops from bosses, elite dens or armory-cache routes; then build it for `cost`
// depth: deepest wave ever reached before it can be unlocked (1-based, cycles continue past 25)
// slot: primary | sidearm | heavy (one of each in the loadout)
const guns = [
// Existing eight (already in game.js). Role and trait are what Phase 7 built or planned.
{id:'Service pistol', slot:'sidearm', role:'Reliable fallback', trait:'Unlimited reserve. Reload between magazines.', unlock:'start', cost:0, depth:1, market:{cost:0, wave:0, ammo:0, detail:'Fast reload and unlimited reserve ammo.'}},
{id:'Rivet SMG', slot:'primary', role:'Armor shredder', trait:'shred', unlock:'credits', cost:120, depth:3, market:{cost:34, wave:1, ammo:84, detail:'Rapid fire shreds armor.'}},
{id:'Breach shotgun', slot:'primary', role:'Crowd control', trait:'knockback, stagger', unlock:'credits', cost:160, depth:5, market:{cost:42, wave:2, ammo:24, detail:'Seven pellets can stagger a group at close range.'}},
{id:'Scout rifle', slot:'primary', role:'Precision', trait:'pierce, ignores shields', unlock:'credits', cost:240, depth:8, market:{cost:75, wave:5, ammo:32, detail:'Pierces targets and ignores front shields.'}},
{id:'Arc carbine', slot:'primary', role:'Chain', trait:'chain', unlock:'blueprint', cost:200, depth:5, market:{cost:104, wave:7, ammo:90, blueprint:true, detail:'Three-shot burst. Every third round can arc to another enemy.'}},
{id:'Bazooka', slot:'heavy', role:'Burst clear', trait:'splash', unlock:'credits', cost:320, depth:10, market:{cost:92, wave:6, ammo:8, detail:'Single rocket with wide splash damage.'}},
{id:'Grenade launcher', slot:'heavy', role:'Over cover', trait:'lob', unlock:'credits', cost:360, depth:12, market:{cost:104, wave:8, ammo:12, detail:'Lobs shells over cover.'}},
{id:'Cat bomb catapult', slot:'heavy', role:'Area denial', trait:'lob, fire zone', unlock:'blueprint', cost:420, depth:15, market:{cost:125, wave:9, ammo:10, blueprint:true, detail:'Lobs cat bombs that leave a fire zone.'}},
// New
{id:'Widow revolver', slot:'sidearm', role:'Heavy sidearm', trait:'pierce 1, high damage, slow fire', unlock:'credits', cost:140, depth:4, stats:{damage:2.6, delay:2.4, extraMag:-6, color:'#ffd18b', trait:{pierce:1}}, market:{cost:62, wave:3, ammo:24, merchant:true, detail:'Slow six-shot sidearm. Shots pierce once.'}},
{id:'Hush twins', slot:'sidearm', role:'Close panic', trait:'akimbo, very fast, wide spread', unlock:'credits', cost:180, depth:7, stats:{damage:.38, delay:.42, extraMag:12, accuracy:.22, color:'#a8e1d2', spread:[-.12,.12], trait:{quiet:true}}, market:{cost:82, wave:6, ammo:70, merchant:true, detail:'Fast paired shots, wide spread and low noise.'}},
{id:'Flare pistol', slot:'sidearm', role:'Light and burn', trait:'ignites, lights an area for 6 s, lures', unlock:'blueprint', cost:160, depth:9, stats:{damage:.8, delay:3.2, extraMag:-10}},
{id:'Mourner LMG', slot:'primary', role:'Suppression', trait:'huge magazine, slower movement while firing', unlock:'credits', cost:300, depth:11, stats:{damage:.55, delay:.5, extraMag:58, color:'#eda86f', trait:{firingSpeed:.78}}, market:{cost:148, wave:10, ammo:110, merchant:true, detail:'Deep magazine. Firing slows movement.'}},
{id:'Lantern flamer', slot:'primary', role:'Cone fire', trait:'short cone, burns, lights its cone', unlock:'blueprint', cost:340, depth:14, stats:{range:220, damage:.22, delay:.12}},
{id:'Nailer', slot:'primary', role:'Pin and stun', trait:'nails briefly stagger', unlock:'credits', cost:260, depth:13, stats:{damage:.7, delay:.6, extraMag:18, color:'#8bdaf1', trait:{stagger:.2,staggerAt:1}}, market:{cost:110, wave:8, ammo:66, merchant:true, detail:'Nails briefly stagger targets.'}},
{id:'Quill crossbow', slot:'primary', role:'Silent hunter', trait:'silent (no noise), bolts pierce 2', unlock:'blueprint', cost:280, depth:16, stats:{damage:2.1, delay:1.9, extraMag:-7, color:'#c9dc86', trait:{pierce:2,quiet:true}}, market:{cost:151, wave:12, ammo:24, merchant:true, blueprint:true, detail:'Silent bolts pierce two targets.'}},
{id:'Saltline auto-shotgun', slot:'primary', role:'Brawler', trait:'fast pellets, stagger', unlock:'credits', cost:380, depth:18, stats:{damage:.42, delay:1.1, extraMag:0}},
{id:'Hymn rail', slot:'heavy', role:'Line breaker', trait:'charge shot pierces everything in a line', unlock:'blueprint', cost:520, depth:22, stats:{damage:6, delay:6}},
{id:'Litany minigun', slot:'heavy', role:'Sustained wall', trait:'spin-up, extreme fire rate, slow movement', unlock:'blueprint', cost:560, depth:26, stats:{damage:.4, delay:.18, extraMag:140}},
{id:'Frost projector', slot:'heavy', role:'Freeze and shatter', trait:'slows to frozen; frozen enemies shatter on heavy hits', unlock:'blueprint', cost:480, depth:20, stats:{range:260, damage:.15, delay:.12}},
{id:'Swarm caster', slot:'heavy', role:'Seekers', trait:'fires 6 small homing charges', unlock:'blueprint', cost:600, depth:32, stats:{damage:.9, delay:4.5}}
];

// Melee is always available on its own button (V; partner B; touch button). Melee is quiet:
// it makes no noise (see horror systems) and executes staggered or stunned enemies.
const melee = [
{id:'Combat knife', role:'Quick and quiet', trait:'Fast slashes. Finishes wounded enemies from behind.', unlock:'start', cost:0, depth:1, damage:34, arc:70, reach:46, rate:.32, color:'#ffe2a6'},
{id:'Foam finger', role:'Personal space', trait:'Quick shove with low damage. Make room to reload.', unlock:'credits', cost:36, depth:1, damage:14, arc:88, reach:48, rate:.26, stun:.18, push:24, maxHits:1, color:'#e79ac4',market:{wave:1,cost:16}},
{id:'Inflatable sword', role:'Wide sweep', trait:'Wide, soft swipe. Stagger a group without charging in.', unlock:'credits', cost:64, depth:2, damage:20, arc:145, reach:54, rate:.45, stun:.35, push:30, color:'#8bddc2',market:{wave:2,cost:37}},
{id:'Golf club', role:'Keep your distance', trait:'Long, narrow swing that sends one enemy back.', unlock:'credits', cost:94, depth:3, damage:40, arc:48, reach:75, rate:.51, stun:.26, push:56, maxHits:1, color:'#d9ece9',market:{wave:3,cost:55}},
{id:'Machete', role:'Wide cuts', trait:'Wide arc that leaves enemies bleeding.', unlock:'credits', cost:110, depth:4, damage:42, arc:120, reach:52, rate:.45, bleed:2, color:'#e4d8bd',market:{wave:4,cost:75}},
{id:'Ball bat', name:'Baseball bat', role:'Stunner', trait:'Staggers and shoves small enemies. Sets up a follow-up.', unlock:'credits', cost:150, depth:6, damage:50, arc:90, reach:54, rate:.55, stun:.6, push:42,color:'#f5ba71',market:{wave:4,cost:85}},
{id:'Fire axe', role:'Shield breaker', trait:'Heavy swing that breaks frontal guards.', unlock:'credits', cost:180, depth:9, damage:78, arc:80, reach:56, rate:.8, breaksShield:true,push:54,color:'#fa8c63'},
{id:'Shock baton', role:'Stunner', trait:'Electric hit that holds a target in place.', unlock:'blueprint', cost:220, depth:12, damage:30, arc:80, reach:48, rate:.4, stun:.68, color:'#92e7ff'},
{id:'Chainsaw', role:'Ammo engine', trait:'Hold melee to cut. Kills give ammo. Fuel refills between waves.', unlock:'blueprint', cost:320, depth:17, damage:120, arc:50, reach:50, rate:.1, fuel:100, fuelCost:8, ammoOnKill:5, color:'#ffa44b',market:{wave:10,cost:150,merchant:true}},
{id:'Grave sledge', role:'Ground slam', trait:'Wide slam that stops nearby enemies.', unlock:'blueprint', cost:380, depth:24, damage:95, arc:360, reach:70, rate:1.1, stun:.85, color:'#dccfff'}
];

// Throwables. Existing four, plus new.
const throwables = [
{id:'grenade', name:'Grenade', unlock:'start', cost:0, depth:1},
{id:'molotov', name:'Molotov cocktail', unlock:'start', cost:0, depth:1},
{id:'brick', name:'Brick', unlock:'start', cost:0, depth:1},
{id:'stink', name:'Poop', unlock:'start', cost:0, depth:1},
{id:'flare', name:'Flare', role:'Light and lure', trait:'lights an area for 10 s; enemies are drawn to it', unlock:'credits', cost:80, depth:3},
{id:'flashbang', name:'Flashbang', role:'Stun and reveal', trait:'stuns, uncloaks Shades', unlock:'credits', cost:120, depth:7},
{id:'sticky', name:'Sticky charge', role:'Boss damage', trait:'sticks to the first enemy, big single-target blast', unlock:'credits', cost:160, depth:9},
{id:'mine', name:'Proximity mine', role:'Trap', trait:'arms after 1 s, triggers on the first enemy', unlock:'credits', cost:140, depth:11},
{id:'cryo', name:'Cryo grenade', role:'Freeze', trait:'freezes a group for 2.5 s', unlock:'blueprint', cost:200, depth:14},
{id:'decoy', name:'Decoy radio', role:'Horde lure', trait:'plays a loud signal; pulls enemies for 6 s, then pops', unlock:'blueprint', cost:220, depth:16}
];

// Airdrops (stratagem-style). Called by a direction code on the keyboard (hold Q, then WASD or arrows; see docs/CONTROLS.md),
// or from a radial wheel on touch. A beacon is thrown, a telegraphed beam shows where it lands, and the
// drop crushes anything under it on arrival. Cost is paid from credits per call.
// limitPerWave caps calls; cooldown is seconds between calls of the same drop.
const airdrops = [
{id:'resupply', name:'Resupply crate', code:'↓↓↑→', delay:3, cost:25, cooldown:18, limitPerWave:2, unlock:'start', depth:1, rounds:60, effect:'shared reserve ammo and six loaded rounds per operator'},
{id:'medstation', name:'Med station', code:'↓↓←→', delay:3, cost:60, cooldown:90, limitPerWave:1, unlock:'credits', price:200, depth:6, effect:'heals operators standing near it for 8 s'},
{id:'sentry', name:'Sentry gun', code:'↓↑→←', delay:4, cost:80, cooldown:90, limitPerWave:1, unlock:'credits', price:300, depth:10, effect:'auto-turret for 25 s'},
{id:'floodlight', name:'Floodlight tower', code:'↓→↑↑', delay:3, cost:50, cooldown:90, limitPerWave:1, unlock:'credits', price:220, depth:12, effect:'lights a wide area for 30 s; Shades cannot cloak in it; light-averse enemies slow'},
{id:'shield', name:'Shield dome', code:'↓↓←↑→', delay:2, cost:90, cooldown:120, limitPerWave:1, unlock:'blueprint', price:360, depth:14, effect:'blocks projectiles for 10 s'},
{id:'napalm', name:'Napalm run', code:'↑→↓↓↓', delay:4, cost:110, cooldown:120, limitPerWave:1, unlock:'blueprint', price:420, depth:16, effect:'a line of fire across the arena'},
{id:'support', name:'Support weapon drop', code:'↓←↓↑↑', delay:4, cost:120, cooldown:150, limitPerWave:1, unlock:'blueprint', price:480, depth:20, effect:'drops a Litany minigun or Lantern flamer with limited ammo, even if not owned'},
{id:'bomb', name:'Broadcast bomb', code:'↑→↓↓↓↓', delay:5, cost:180, cooldown:240, limitPerWave:1, unlock:'blueprint', price:700, depth:25, effect:'huge blast; can hurt the caller, and the partner when friendly fire is on; bosses take capped damage'},
{id:'reinforce', name:'Reinforce', code:'↑↓→←↑', delay:3, cost:100, cooldown:60, limitPerWave:1, unlock:'credits', price:250, depth:5, duoOnly:true, effect:'brings a dead partner back mid-wave at half health'}
];

// Bands: in-run powers offered as route rewards, in themed families (one of each slot at most).
// Slots: gun, melee, throw, dodge, overload. Duo bands need two families and two operators.
const bandFamilies = {
static:{name:'Static', theme:'shock', color:'#9fd4ef', examples:{gun:'hits chain 1 jolt', melee:'hits stun 0.4 s', throw:'throwables leave a shock field', dodge:'dodge leaves a jolt', overload:'Overload arcs to every enemy on screen'}},
ember:{name:'Ember', theme:'burn', color:'#ff8b56', examples:{gun:'hits ignite', melee:'kills explode into fire', throw:'throwables leave fire', dodge:'dodge trail burns', overload:'Overload sets the arena alight'}},
hollow:{name:'Hollow', theme:'crit and bleed', color:'#c4adff', examples:{gun:'+15% crit chance', melee:'executes at 25% HP', throw:'blasts cause bleed', dodge:'next shot after a dodge crits', overload:'Overload crits always'}},
ward:{name:'Ward', theme:'defense', color:'#67ffa9', examples:{gun:'kills give 2 armor', melee:'hits block one projectile', throw:'throwables drop a small shield', dodge:'dodge is invulnerable twice as long', overload:'Overload grants full armor'}},
signal:{name:'Signal', theme:'combo and economy', color:'#e8a23a', examples:{gun:'combo decays 30% slower', melee:'melee kills add 2 combo', throw:'throw kills pay double credits', dodge:'dodging through enemies adds combo', overload:'Overload refunds half its meter on 20 kills'}}
};
const duoBands = [
{families:['static','ember'], name:'Arc furnace', effect:'burning enemies conduct shock to each other'},
{families:['hollow','signal'], name:'Bounty', effect:'crits on elites pay credits'},
{families:['ward','ember'], name:'Hearth', effect:'standing in your own fire heals slowly'}
];

// Combo multiplier and Overload.
const combo = {
window:2.7, // seconds to land the next kill (matches the current streak window)
tiers:[1, 2, 3, 4, 6, 8], // multiplier steps
killsPerTier:6,
dropOnHit:1, // tiers lost when hurt
scoreUsesMultiplier:true, creditsUseMultiplier:.5, // credits gain half the multiplier bonus
meterPerKill:{base:1, elite:4, boss:15, melee:2},
meterFull:60
};
const overloads = {
0:{hero:'Trainer', name:'Dead air', effect:'silence: every enemy on screen is stunned 3 s and takes double damage'},
1:{hero:'Hood', name:'Feedback', effect:'8 s of chain lightning on every shot'},
2:{hero:'Toast', name:'Blackout', effect:'6 s invisible to enemies, melee executes anything'},
3:{hero:'Big Mac', name:'Last stand', effect:'8 s invulnerable, infinite ammo, double fire rate'},
duo:{name:'Duet', effect:'both meters full at once: both Overloads trigger together and last 50% longer'}
};

// Permanent upgrade tracks per weapon, bought in the bunker. They persist across runs.
const upgradeTracks = {
damage:{levels:5, step:.08, baseCost:60, costGrowth:1.6},
magazine:{levels:3, step:.15, baseCost:50, costGrowth:1.6},
handling:{levels:3, step:.07, baseCost:50, costGrowth:1.6}, // reload and swap speed
trait:{levels:2, baseCost:150, costGrowth:2} // Mk II and Mk III: permanent from Phase 17 (owner decision); outposts stop selling tiers
};

// Deep insertion: start a run at a later act you have already reached, for a fee.
// Score counts from where you start; the leaderboard records true depth.
const insertion = {costPerAct:60, costGrowthPerCycle:1.5, beltCreditPerAct:40}; // beltCreditPerAct: in-run credit granted per skipped act

// Operator progression (RPG layer, Doom-style permanent growth). Ranks persist across runs.
// Each rank costs 1 Core plus credits (cost = baseCredits x growth^(rank-1)).
// All ten tracks confirmed by the owner (2026-11-28) for testing; the owner will trim after playtests.
const vitals = {
vitality:{name:'Vitality', detail:'+5% maximum health per rank', perRank:.05, ranks:10, baseCredits:100, growth:1.3, status:'confirmed'},
plating:{name:'Plating', detail:'Start every run with armor equal to 5% of maximum health per rank', perRank:.05, ranks:10, baseCredits:100, growth:1.3, status:'confirmed'},
bandolier:{name:'Bandolier', detail:'+10% reserve ammo capacity per rank', perRank:.1, ranks:5, baseCredits:80, growth:1.35, status:'confirmed'},
grenadier:{name:'Grenadier', detail:'+1 throwable carried per rank', perRank:1, ranks:3, baseCredits:120, growth:1.5, status:'confirmed'},
footwork:{name:'Footwork', detail:'-8% dodge cooldown per rank; rank 5 adds a second dodge charge', perRank:.08, ranks:5, baseCredits:100, growth:1.35, status:'confirmed'},
conduit:{name:'Conduit', detail:'+8% Overload meter gain per rank', perRank:.08, ranks:5, baseCredits:120, growth:1.35, status:'confirmed'},
uplink:{name:'Uplink', detail:'-6% airdrop cooldown per rank', perRank:.06, ranks:5, baseCredits:120, growth:1.35, status:'confirmed'},
knuckles:{name:'Brass knuckles', detail:'+8% melee damage per rank', perRank:.08, ranks:5, baseCredits:90, growth:1.35, status:'confirmed'},
lifeline:{name:'Lifeline', detail:'+15% revive speed per rank (duo)', perRank:.15, ranks:3, baseCredits:80, growth:1.4, status:'confirmed'},
beam:{name:'High beam', detail:'+8% flashlight range per rank', perRank:.08, ranks:3, baseCredits:80, growth:1.4, status:'confirmed'}
};
// Cores: the earned resource for vital ranks. Never bought with credits.
const cores = {
levelUp:1, // every operator level from level 8 on (levels 1 to 7 keep their existing perks)
xpCurve:{after:1900, growth:1.18}, // next level XP = previous threshold x growth, continuing the existing perk ladder
bossFirstKill:1, // first kill of each boss at each cycle depth (5 per cycle)
contract:1, // each contract completed
depthRecord:1 // each new personal best of 5 more waves
};
// Migration of existing career bonuses into ranks, so no player loses power:
// lifetime-kill HP bonus (+5 per 25 kills, max +25) and the "Hard to kill" perk (+12) convert at 5 HP per Vitality rank, rounded up;
// the "Flak jacket" perk (15 armor) converts to 3 Plating ranks. Those perks then grant ranks instead of flat bonuses.
const vitalsMigration = {hpPerVitalityRank:5, flakJacketPlating:3};

// Cards: passive artifacts discovered across runs. Equip in the bunker before a run.
// Slots: 1 at the start, 2 after the first cycle is cleared (Broadcast beaten), 3 after cycle 2 is cleared.
// Finding a card you already own ranks it up (I, II, III); `ranks` lists the value at each rank.
// Sources: first kill of each boss type at each cycle depth (a card you do not own, if any remain), elite dens,
// contracts, a rare elite drop, and card packs in the bunker black market (credits).
const cardSlots = {start:1, afterCycle1:2, afterCycle2:3};
const cards = [
// Owner's cards
{id:'quickdraw', name:'Quick draw', rarity:'common', effect:'Fire faster and swap weapons faster', ranks:{fireRate:[.2,.25,.3], swap:[.3,.4,.5]}, source:'owner'},
{id:'abr', name:'ABR', rarity:'rare', effect:'Always Be Reloaded: reloads are instant (reserve ammo is still used). Rapid-fire weapons overheat instead (see heat)', ranks:{heatMult:[1,.85,.7]}, source:'owner', note:'owner asked to try overheating as the drawback for rapid-fire weapons'},
{id:'foodfight', name:'Foodfight', rarity:'common', effect:'Projectiles hurt you less', ranks:{projectileTaken:[.7,.65,.6]}, source:'owner'},
{id:'resurrection', name:'Resurrection', rarity:'legendary', effect:'Cheat death once per run: revive instantly with half health, a shove that knocks enemies back, 2 s invulnerable', ranks:{health:[.5,.6,.7]}, source:'owner'},
{id:'boom', name:'Boom bullets', rarity:'legendary', effect:'Every bullet explodes on hit (small radius, splash share of the hit; never hurts you)', ranks:{radius:[34,40,46], splash:[.35,.45,.55]}, source:'owner', note:'does not stack with weapons that already explode'},
{id:'steppedinit', name:'Stepped in it', rarity:'rare', effect:'You stink. Health slowly drains, but enemies near you choke on the smell', ranks:{drainPerSec:[.5,.5,.4], aura:[110,125,140], auraPctMaxHpPerSec:[.03,.04,.05]}, source:'owner', note:'the drain stops at 25% health so the card never kills you; bosses take a tenth of the aura damage'},
{id:'goodboy', name:'Good boy', rarity:'rare', effect:'An attack dog joins you. It bites, briefly stuns small enemies and fetches nearby drops. If it dies, it is back next wave', ranks:{dogHpPctOfMax:[.4,.55,.7], biteDamageMult:[.6,.75,.9]}, source:'owner'},
// Existing relics become cards (same unlocks via contracts)
{id:'medic', name:'Medic pin', rarity:'common', effect:'Start with a field medkit', ranks:{medkits:[1,1,2]}, source:'relic'},
{id:'scout', name:'Spotter notes', rarity:'common', effect:'+40 reserve rounds and +10 maximum health', ranks:{reserve:[40,50,60], hp:[10,12,15]}, source:'relic'},
{id:'iron', name:'Iron choir', rarity:'rare', effect:'+8 damage for the run', ranks:{damage:[8,10,12]}, source:'relic'},
{id:'flare', name:'Flare rig', rarity:'common', effect:'Start with a Molotov', ranks:{molotovs:[1,2,2]}, source:'relic'},
{id:'mags', name:'Linked magazines', rarity:'common', effect:'+20 reserve rounds', ranks:{reserve:[20,30,40]}, source:'relic'},
// More, in the same spirit
{id:'leftovers', name:'Leftovers', rarity:'common', effect:'Health drops are pizza slices and heal more', ranks:{healMult:[1.6,1.8,2]}, source:'new'},
{id:'allyoucaneat', name:'All you can eat', rarity:'rare', effect:'More maximum health, a little slower on your feet', ranks:{hp:[.3,.35,.4], speed:[-.1,-.08,-.06]}, source:'new'},
{id:'guilttrip', name:'Guilt trip', rarity:'rare', effect:'The first hit you take each wave is cancelled (she called ahead)', ranks:{blocks:[1,1,2]}, source:'new'},
{id:'lastcall', name:'Last call', rarity:'rare', effect:'Below 30% health: more damage and speed', ranks:{damage:[.4,.5,.6], speed:[.15,.15,.2]}, source:'new'},
{id:'tipjar', name:'Tip jar', rarity:'common', effect:'Your combo multiplier survives one hit per wave, and credits pay a little more', ranks:{credits:[.1,.15,.2]}, source:'new'},
{id:'glassjaw', name:'Glass jaw', rarity:'rare', effect:'Deal much more damage, take much more damage', ranks:{dealt:[.5,.6,.7], taken:[.5,.5,.45]}, source:'new'},
{id:'butterfingers', name:'Butterfingers', rarity:'rare', effect:'Every reload drops a live grenade at your feet (it never hurts you)', ranks:{grenadeDamageMult:[.6,.8,1]}, source:'new', note:'at most one grenade every 2 s, so ABR plus Butterfingers is wild but capped'},
{id:'nightlight', name:'Night light', rarity:'common', effect:'Longer flashlight cone; Shades are always visible in it', ranks:{beam:[.4,.5,.6]}, source:'new'},
{id:'packrat', name:'Pack rat', rarity:'common', effect:'More reserve ammo and one more of each throwable', ranks:{reserve:[.5,.6,.75], throwables:[1,1,2]}, source:'new'},
{id:'bloodbank', name:'Blood bank', rarity:'rare', effect:'Healing above maximum health becomes armor', ranks:{conversion:[.5,.75,1]}, source:'new'},
{id:'handmedown', name:'Hand-me-down', rarity:'rare', effect:'Start each run with a random owned heavy weapon', ranks:{ammoShare:[.5,.75,1]}, source:'new'},
{id:'couchpotato', name:'Couch potato', rarity:'common', effect:'After standing still for 1 s, deal more damage until you move', ranks:{damage:[.35,.45,.55]}, source:'new'},
{id:'loosechange', name:'Loose change', rarity:'common', effect:'More credits, but getting hit spills some on the floor to grab back', ranks:{credits:[.25,.3,.35], spill:[.1,.08,.06]}, source:'new'},
{id:'extracheese', name:'Extra cheese', rarity:'common', effect:'Every explosion is bigger', ranks:{radius:[.3,.4,.5]}, source:'new'},
{id:'cardio', name:'Cardio', rarity:'common', effect:'Faster movement and shorter dodge cooldown', ranks:{speed:[.12,.15,.18], dodge:[.25,.3,.35]}, source:'new'}
];

// Heat (ABR's drawback, owner request). With ABR equipped, these rapid-fire weapons skip magazines and
// draw straight from reserve, but every shot adds heat. At `cap` the weapon locks for `lockout` seconds
// while it vents; heat falls at `ventPerSec` whenever it is not firing. perShot is set so each weapon can
// fire about 4 s continuously from cold (the Mourner and Litany about 6 s). ABR ranks scale perShot by heatMult.
// Other weapons keep ABR's instant reload with no heat. A native heat mechanic for the flamer and minigun
// can reuse this later if playtests like it.
const heat = {
cap:100, ventPerSec:35, lockout:1.5,
weapons:{
'Rivet SMG':{perShot:2.7}, 'Hush twins':{perShot:2}, 'Mourner LMG':{perShot:1.6}, 'Nailer':{perShot:2.8},
'Litany minigun':{perShot:.57}, 'Lantern flamer':{perShot:.57}, 'Frost projector':{perShot:.57}
},
hud:'a heat bar replaces the magazine count; it pulses and the weapon hisses near the cap'
};

const ammo = {
  baseReserveCapacity:500,
  waveGrant:[18,20,22,24,26], pickup:20, scarcePickup:12, pack:48};

globalThis.DFArmory = {ammo, guns, melee, throwables, airdrops, bandFamilies, duoBands, combo, overloads, upgradeTracks, insertion, vitals, cores, vitalsMigration, cardSlots, cards, heat};
})();
