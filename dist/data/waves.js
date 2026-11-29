'use strict';
// Dead Frequency wave plan: the single source of truth for difficulty.
// Loaded as a classic script before game.js. Also loaded by tools/curve.mjs in Node.
// Every tuning number for the 25-wave run lives here. See docs/WAVE_PLAN.md for intent.

(function () {

// Point cost per enemy. A wave spends its budget on these.
// Keys must match enemyStats in game.js.
const cost = {
drifter:1, runner:1, cleaver:1.5, sprinter:1.5, spitter:2.5, shade:2.5, guard:3, brawler:3.5, heavy:4,
pizza:2.5, car:9, influencer:3, mime:3, exterminator:6, swarm:.5, dog:1, office:4, bloater:3, screamer:2.5, volt:4, pumpkin:3.5, squirrel:5, inlaw:5, warden:9,
guest:6 // any entry in `guests` (to be replaced in the content phase)
};

// Combat clues for the field guide and death recap.
const intros = {
drifter:'Drifters shamble in. Keep moving.',
runner:'Runners close fast. Back off and fire.',
sprinter:'Skitters zigzag. Wait for them to commit.',
cleaver:'Machete Zombies lunge and stick their blade. Sidestep, then strike.',
spitter:'Spitters keep their distance. Push them or break line of sight.',
guard:'Riot Guards block from the front. Flank them or use explosives.',
heavy:'Heavies wind up and charge. Sidestep the dashed line.',
brawler:'The Clown gathers the horde with a honk. Dodge its close swing.',
volt:'Spark Rats fire fast bolts. Kill them first.',
pumpkin:'Pumpkin Heads pop after they fall. Leave the marked circle.',
shade:'Dracula fades out at range. Watch for the shimmer near your light.',
warden:'Warden plates chip under pistol fire. Piercing shots bypass them.',
squirrel:'Something big is in the trees.',
inlaw:'The Backseat Driver fires in every direction. Stay mobile.'
};

// Elite modifiers. Applied on top of a normal enemy. Elites glow and pay 3x credits.
const elites = {
armored:{name:'Armored', hpMult:1.6, bulletTaken:.7, explosiveTaken:1, color:'#9fb6c8'},
hasted:{name:'Hasted', hpMult:.85, speedMult:1.35, color:'#71edcc'},
regenerating:{name:'Regenerating', hpMult:1.1, regenPerSec:.04, regenDelay:2, color:'#67ffa9'},
splitting:{name:'Splitting', hpMult:1, splitInto:'runner', splitCount:2, color:'#d6e38a'},
volatile:{name:'Volatile', hpMult:1, deathBlast:{radius:70, damage:20, fuse:.6}, color:'#ff8b56'},
shielded:{name:'Shielded', hpMult:1.15, frontShield:true, color:'#afe7ff'}
};

// Route modifiers offered at the outpost. A route may carry one.
const routes = {
none:{name:'Clear', detail:'', budgetMult:1, creditMult:1},
dark:{name:'Blackout', detail:'Flashlight only · +50% credits', budgetMult:1, creditMult:1.5, darkness:.85},
swarm:{name:'Swarm', detail:'Double runners · double drops', budgetMult:1.15, creditMult:1, dropMult:2, weightBoost:{runner:2, sprinter:2}},
scrap:{name:'Scrap field', detail:'+8 barrels · no health drops', budgetMult:1, creditMult:1.2, extraBarrels:8, noHeal:true},
quiet:{name:'Quiet road', detail:'-25% enemies · no power drops', budgetMult:.75, creditMult:.8, noPowers:true},
hunted:{name:'Hunted', detail:'One extra Warden · +80% credits', budgetMult:1, creditMult:1.8, extra:['warden']}
};

// Global scaling knobs. See .cursor/rules/10-balance-in-data.mdc for the formula.
const scaling = {
difficulty:1.08, // matches the existing global in game.js
baseDamage:26, // run.damage at the start of a run
hpPerWave:.075, // enemy HP growth per wave
bossHpPerWave:.06, // boss HP growth per wave
powerCoupling:.6, // share of the player's damage growth that enemy HP tracks (0 = none, 1 = all)
speedPerWave:2.5, speedCap:56, // matches current behavior
damagePerAct:[1, 1.1, 1.2, 1.32, 1.45] // enemy contact and projectile damage by act
};

// Economy. Credits are persistent wealth (owner direction): they survive death, along with unlocks.
// Pay per kill falls by act because enemy counts grow about 7x across a cycle. Deeper cycles pay more
// (cycles.creditMult) so the armory keeps unlocking. tools/curve.mjs models income per run from these.
const economy = {
creditsPerKill:[1.2, .9, .6, .45, .22], // by act; enemy counts grow about 7x across the run, so pay per kill falls
streakBonusPerKill:.25, // average of the +5 every 5-kill streak
specialBonus:6, wardenBonus:15, eliteMult:3,
openingClear:22,
waveClear:[8, 10, 12, 14, 16], // by act
bossBonus:35,
persistent:true // credits are career wealth; spent on the run belt, airdrops and the armory
};

// Acts. Each act is 5 waves in one region. `region` indexes the regions array in game.js.
const acts = [
{id:1, name:'Jungle', region:0, theme:'Learn the yard', hazard:'creek'},
{id:2, name:'Harbor', region:1, theme:'Range and shields', hazard:'floodwater'},
{id:3, name:'Hospital', region:2, theme:'You cannot see them', hazard:'flicker'},
{id:4, name:'Tundra', region:3, theme:'Elites everywhere', hazard:'ice'},
{id:5, name:'Relay Yard', region:7, theme:'The frequency answers', hazard:'interference'}
];

// The 25 waves.
// budget: points to spend. maxAlive: cap on enemies on screen at once.
// interval: seconds between spawn ticks. edges: how many map edges spawn (1-4). interior: spawns from inside the map.
// mix: weights for the regular pool after the authored opening.
// specials: max special enemies alive at once. eliteChance: chance a spawn rolls an elite.
// eliteTypes: which modifiers may roll. guaranteed: spawned once each, mid-wave.
// boss: boss entry; escort budget is spent before and during the fight.
const W = (o) => Object.assign({specials:0, eliteChance:0, eliteTypes:[], interior:0, guaranteed:[], boss:null}, o);
const waves = [
// Act 1: Jungle. One edge, then two, then three. One new type per wave.
W({wave:1, act:1, budget:8, maxAlive:3, interval:1.45, firstSpawn:2.1, speedMult:.82, damageMult:.40, edges:1, mix:{drifter:1}}),
W({wave:2, act:1, budget:18, maxAlive:10, interval:.5, edges:2, mix:{drifter:4,dog:1}}),
W({wave:3, act:1, budget:24, maxAlive:12, interval:.46, edges:2, mix:{drifter:3,runner:2,heavy:1}}),
W({wave:4, act:1, budget:30, maxAlive:14, interval:.42, edges:3, mix:{drifter:3,runner:2,spitter:2}}),
W({wave:5, act:1, budget:22, maxAlive:12, interval:.42, edges:3, mix:{drifter:3,runner:2,dog:1,spitter:1},
boss:{type:'gatekeeper', chargeRecovery:.54, hpMult:1.7, arriveAt:.4, reward:'weapon'}}),

// Act 2: Harbor. Slime, interruptible calls and the first Frenzied encounter.
W({wave:6, act:2, budget:38, maxAlive:15, interval:.4, edges:3, mix:{drifter:3,runner:2,bloater:2}}),
W({wave:7, act:2, budget:44, maxAlive:16, interval:.38, edges:3, mix:{pizza:1,drifter:2,bloater:2,heavy:2,spitter:1,cleaver:1}}),
W({wave:8, act:2, budget:50, maxAlive:17, interval:.36, edges:3, mix:{runner:2,dog:2,screamer:1,drifter:3}}),
W({wave:9, act:2, budget:58, maxAlive:18, interval:.34, edges:4, mix:{drifter:2,runner:2,bloater:1,heavy:1,spitter:1,pumpkin:3}, specials:1}),
W({wave:10, act:2, budget:44, maxAlive:16, interval:.34, edges:4, mix:{bloater:2,spitter:2,drifter:3,pumpkin:1}, specials:1,
boss:{type:'choir', hpMult:1.75, arriveAt:.35, reward:'weapon'}}),

// Act 3: Hospital. Armor plates, cover, riot shields and Armored enemies.
W({wave:11, act:3, budget:66, maxAlive:19, interval:.32, edges:4, mix:{office:2,drifter:3,runner:2}, specials:1}),
W({wave:12, act:3, budget:74, maxAlive:20, interval:.31, edges:4, mix:{bloater:2,heavy:2,drifter:3,cleaver:1,screamer:1}, specials:1}),
W({wave:13, act:3, budget:82, maxAlive:21, interval:.3, edges:4, mix:{runner:3,dog:2,brawler:1,office:1,spitter:1}, specials:2}),
W({wave:14, act:3, budget:90, maxAlive:22, interval:.29, edges:4, mix:{drifter:2,guard:2,cleaver:2,brawler:1,spitter:1}, specials:2,
eliteChance:.08, eliteTypes:['armored']}),
W({wave:15, act:3, budget:60, maxAlive:20, interval:.29, edges:4, mix:{cleaver:2,brawler:2,runner:2}, specials:1,
eliteChance:.08, eliteTypes:['armored'], boss:{type:'ram', hpMult:2, arriveAt:.3, reward:'weapon'}}),

// Act 4: Tundra. One new elite modifier per wave. Interior ambushes start.
W({wave:16, act:4, budget:100, maxAlive:23, interval:.28, edges:4, mix:{mime:1,runner:3, sprinter:2, heavy:2, drifter:2}, specials:2,
eliteChance:.1, eliteTypes:['armored','hasted']}),
W({wave:17, act:4, budget:110, maxAlive:24, interval:.27, edges:4, mix:{influencer:1,drifter:2, guard:2, spitter:2, inlaw:1, cleaver:1}, specials:2,
eliteChance:.12, eliteTypes:['armored','hasted','regenerating']}),
W({wave:18, act:4, budget:120, maxAlive:25, interval:.26, edges:4, mix:{drifter:3, brawler:2, heavy:1, squirrel:1, spitter:1}, specials:2,
eliteChance:.14, eliteTypes:['hasted','regenerating','splitting']}),
W({wave:19, act:4, budget:130, maxAlive:26, interval:.25, edges:4, interior:.1, mix:{drifter:2, runner:2, guard:1, heavy:1, brawler:1, cleaver:1, spitter:1}, specials:2,
guaranteed:['warden','warden'], eliteChance:.16, eliteTypes:['armored','hasted','regenerating','splitting']}),
W({wave:20, act:4, budget:80, maxAlive:22, interval:.26, edges:4, mix:{guard:2, spitter:2, runner:2, drifter:2}, specials:1,
eliteChance:.12, eliteTypes:['armored','hasted'],
boss:{type:'inlawBoss', partner:'raptor', hpMult:1.2, arriveAt:.3, reward:'tier'}}),

// Act 5: Relay Yard. Everything, more elites, more interior spawns. The Broadcast ends the cycle.
W({wave:21, act:5, budget:145, maxAlive:27, interval:.24, edges:4, interior:.12, mix:{drifter:2, runner:2, sprinter:1, guard:1, heavy:1, brawler:1, cleaver:1, spitter:1}, specials:2,
eliteChance:.18, eliteTypes:['armored','hasted','regenerating','splitting','volatile']}),
W({wave:22, act:5, budget:160, maxAlive:28, interval:.23, edges:4, interior:.15, mix:{exterminator:1,drifter:2, guard:2, heavy:1, brawler:1, cleaver:1, spitter:1, sprinter:1}, specials:2,
eliteChance:.2, eliteTypes:['armored','regenerating','volatile','shielded']}),
W({wave:23, act:5, budget:175, maxAlive:29, interval:.22, edges:4, interior:.15, mix:{runner:2, sprinter:2, brawler:1, heavy:1, cleaver:1, drifter:2}, specials:3,
guaranteed:['warden','warden','warden'], eliteChance:.22, eliteTypes:['hasted','splitting','volatile','shielded']}),
W({wave:24, act:5, budget:190, maxAlive:30, interval:.21, edges:4, interior:.18, mix:{pizza:1,drifter:2, runner:2, guard:1, heavy:1, brawler:1, volt:1, spitter:1, sprinter:1}, specials:3,
eliteChance:.25, eliteTypes:['armored','hasted','regenerating','splitting','volatile','shielded']}),
W({wave:25, act:5, budget:150, maxAlive:26, interval:.24, edges:4, interior:.15, mix:{drifter:2, runner:2, guard:1, brawler:1, spitter:1, cleaver:1}, specials:2,
eliteChance:.2, eliteTypes:['armored','hasted','volatile','shielded'],
boss:{type:'broadcast', hpMult:1.65, arriveAt:.25, reward:'loop', phases:[
{at:1, pattern:'gatekeeper', escort:40},
{at:.66, pattern:'choir', escort:50, summon:'shade', firstCycleSummon:'drifter'},
{at:.33, pattern:'ram', escort:60, enrage:1.25}
]}})
];

// Each inner array is one encounter. Clear it before the next group or the regular pool.
const openings = {
  2: [[{type:'swarm', pack:true}], ['dog']],
  3: [['heavy'], ['runner']],
  4: [['spitter'], ['pizza']],
  5: [['office']],
  6: [['bloater','drifter','drifter']],
  7: [['cleaver']],
  8: [['screamer','drifter','drifter']],
  9: [['pumpkin'], [{type:'drifter',frenzied:true}]],
  10: [['car']],
  11: [['warden']],
  12: [['influencer','drifter','drifter']],
  13: [['mime']],
  14: [['guard'], ['exterminator']],
  16: [['sprinter']],
  17: [['inlaw']],
  18: [['squirrel']],
  19: [['volt']],
  21: [[{type:'drifter',elite:'volatile'}]],
  22: [[{type:'drifter',elite:'shielded'}]],
  26: [['shade']]
};

// Endless cycles. After wave 25 the run continues: wave 26 is cycle 2, act 1, wave 1, and so on.
// Each cycle replays the 25-wave plan with these multipliers stacked, plus one more Distortion
// chosen by the player from three (score multiplier per Distortion). There is no final wave.
const cycles = {
hpMult:1.1, // per cycle, multiplies enemy and boss HP on top of the per-wave formula
hpCarry:.45, // share of a full cycle's per-wave HP growth carried into the next cycle, so a new cycle dips (a breather) but never falls back to beginner levels
damageMult:1.12, // per cycle, enemy damage
budgetMult:1.3, // per cycle, wave budgets
budgetAdd:70, // per cycle, flat points added to every wave's budget, so early acts of a deep cycle are never sparse
eliteAdd:.06, // per cycle, added to every wave's eliteChance (capped at .6)
creditMult:1.25, // per cycle, credits earned
maxAliveAdd:2, // per cycle, cap +2 (capped at 40 on screen)
scoreMultPerDistortion:.25,
remix:'each cycle uses different room templates and rotates which biome hosts which act' // see Phase 16
};
const distortions = [
{id:'hunger', name:'Hunger', detail:'Health drops heal half as much'},
{id:'static', name:'Static', detail:'Radio jams twice as often in every region'},
{id:'swarm', name:'Swarm', detail:'+25% runners and Skitters'},
{id:'armor', name:'Iron skin', detail:'Every elite is also Armored'},
{id:'dark', name:'Long night', detail:'Flashlight cone 30% shorter'},
{id:'rush', name:'Rush', detail:'Enemies 10% faster'},
{id:'scarce', name:'Scarcity', detail:'Ammo drops 30% smaller'},
{id:'hunted', name:'Hunted', detail:'A Warden joins every non-boss wave'}
];

// The Broadcast's stats (cycle boss). Already in game.js enemyStats in the current build.
const newEnemies = {
cleaver:{r:12,hp:31,speed:92,damage:12,color:'#945d45',
  lunge:{range:146,windup:.5,seconds:.31,speed:282,cooldown:2.25}},
pumpkin:{r:13,hp:46,speed:88,damage:10,color:'#c77534',deathBlast:{radius:65,fuse:.75,damage:16}},
inlawBoss:{r:33,hp:670,speed:62,damage:29,color:'#c27565',pattern:'choir'},
raptor:{r:34,hp:730,speed:96,damage:38,color:'#9b6a44',
  lunge:{range:315,windup:.56,seconds:.49,speed:470,cooldown:1.4}},
broadcast:{r:40, hp:1400, speed:78, damage:40, color:'#3a6a8a'}
};

const endlessWaves = waves.map(base => ({...base, mix:{...base.mix, shade:1,car:1}}));
const api = {openings, cost, intros, elites, routes, scaling, economy, cycles, distortions, acts, waves, newEnemies,
total: waves.length,
// n is the absolute wave (1, 2, ... forever). cycle(n) is 1 for waves 1-25, 2 for 26-50, and so on.
cycle(n) { return Math.floor((Math.max(1, n) - 1) / waves.length) + 1; },
wave(n) { const table = n > waves.length ? endlessWaves : waves; return table[(Math.max(1,n)-1) % table.length]; },
act(n) { return acts[this.wave(n).act - 1]; },
costOf(type, guests) { return guests && guests.includes(type) ? cost.guest : (cost[type] ?? 1); }
};

globalThis.DFWaves = api;
})();
