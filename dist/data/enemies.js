'use strict';

// Shared by the normal renderer, procedural fallback and linked clients.
const enemySignals = Object.freeze({
  playerShot: '#ffe260',
  playerCore: '#fffceb',
  hostileShot: '#ff882e',
  hostileHeavy: '#ff5438',
  attack: '#ff614c',
  variant: '#73e6dc',
  fire: '#ffb536',
  gas: '#aac35c',
  blood: '#71252b',
  wakeCoat: '#545963',
  wakeTrim: '#b7bac266',
  outlineWidth: 2,
  outlineDash: [4, 3]
});

const frenzied = Object.freeze({
  firstWave: 9,
  initialChance: 0.05,
  chancePerWave: 0.01,
  maximumChance: 0.30,
  speedMultiplier: 1.25,
  bonusAmmoDrops: 1,
  outlineColor: '#73e6dc',
  outlineWidth: 2.5
});

function frenziedChance(wave) {
  if (wave < frenzied.firstWave) return 0;
  return Math.min(frenzied.maximumChance,
    frenzied.initialChance + (wave - frenzied.firstWave) * frenzied.chancePerWave);
}

// Actions use seconds and world pixels. The director and practice rooms share these role settings.
const roleRules = {
  sparkWindup:.45, puffArm:.48, creepRadius:25, creepLife:3,
  creepDamage:8, creepSpacing:34, burst:{radius:83,fuse:.65,damage:38},
  plateCount:3, plateDamage:.62, plateChip:22, shieldBreakDamage:50,
  pumpkinRoll:60, pumpkinHits:2, blinkBehind:45, biteHeal:.5,
  lureRadius:280,lureSeconds:2.2,callCount:2,callCue:1.6, honkInterval:5,
  swarmWeave:.65, swarmFrequency:8, swarmPack:[4,6], walkers:[4,8],
  openingSpacing:38, openingClearance:150, wildRunners:2,
  labSpacing:37, labDistance:220, labFodder:2,
  signalHz:{call:530,honk:187,blink:1850,slam:95,swing:115,bite:95}
};
const enemyRoles = {
  drifter:{role:'Fodder',name:'Drifter',sprite:'drifter',action:'swing',range:39,tell:.45,recover:.42,tip:'Backstep the reaching hands. Line the group up for a shot.'},
  swarm:{role:'Swarm fodder',name:'Squirrel Swarm',sprite:'squirrel',action:'bite',range:35,tell:.4,recover:.55,stats:{r:9,hp:14,speed:132,damage:7,color:'#a98452'},tip:'Back up to spread the pack. Fire through the gaps.'},
  heavy:{role:'Rusher',name:'Strong Zombie',sprite:'strong',recovery:.85,lunge:{range:182,windup:.64,seconds:.38,speed:300,cooldown:2},tip:'Dodge across the lowered shoulder. Fire while it catches its breath.'},
  office:{role:'Heavy rusher',name:'Office Heavy',action:'slam',range:113,radius:62,tell:.82,recover:1.15,stats:{r:21,hp:104,speed:49,damage:23,color:'#87948c'},tip:'Leave the marked landing circle, then shoot the grounded heavy.'},
  dog:{role:'Rusher',name:'Kennel Hound',recovery:.8,lunge:{range:155,windup:.54,seconds:.36,speed:308,cooldown:1.8},stats:{r:12,hp:31,speed:109,damage:11,color:'#877864'},tip:'The hound crouches before it springs. Step sideways and fire.'},
  cleaver:{role:'Rusher',name:'Machete Zombie',sprite:'cleaver',recovery:1,tip:'Step off the two dashed lines. The blade sticks for one second.'},
  warden:{role:'Tank',name:'Warden',sprite:'armored',action:'swing',range:50,tell:.65,recover:.9,tip:'Each plate chips away under pistol fire. Piercing shots bypass the plates.'},
  guard:{role:'Tank',name:'Riot Guard',sprite:'guard',action:'swing',range:45,tell:.57,recover:.8,tip:'Circle the shield while it swings, or blast it off.'},
  bloater:{role:'Zoner',name:'Bloater',sprite:'spitter',action:'swing',range:44,tell:.58,recover:.85,stats:{r:20,hp:61,speed:58,damage:11,color:'#a4bb75'},tip:'Step around the slime. Kill it beside the horde for a delayed burst.'},
  pumpkin:{role:'Zoner',name:'Pumpkin Head',sprite:'pumpkin',action:'swing',range:42,tell:.52,recover:.7,tip:'Shoot twice to send the head rolling. Leave its marked blast radius.'},
  shade:{role:'Teleporter',name:'Dracula',sprite:'shade',action:'blink',range:320,tell:.75,recover:1.1,biteRange:51,biteTell:.5,tip:'Watch for mist behind you. Sidestep the bite to deny its heal.'},
  brawler:{role:'Trickster',name:'Clown',sprite:'clown',action:'honk',range:280,tell:.64,recover:.68,swingRange:73,swingReach:66,swingTell:.43,swingArc:.38,tip:'The horn gathers nearby zombies. Use the crowd, or shoot the clown first.'},
  screamer:{role:'Support',name:'Screamer',action:'call',range:345,tell:1.05,recover:1.6,stats:{r:14,hp:41,speed:72,damage:0,color:'#76877e'},tip:'Shoot or knife her while her arms are raised to interrupt the call.'}
};

// Field objects start after the first two movement lessons. All times are seconds.
const fieldRules = {
  firstWave:3, waterSlot:1, splash:155, wetSeconds:3,
  burnSeconds:3, burnDps:10, operatorBurnDps:4,
  wireHalfWidth:48, wireDamage:27, wireSnap:.45, cueSeconds:1.15, wirePlayerDamage:12,
  crateHp:75, sandbagHp:110, coverMaxSide:165, tankBreachDps:65,
  armBreakDamage:30, damagedArmPower:.72, helmetBreakDamage:38,
  helmetTaken:.78, practiceMolotovs:3, practiceFireSeconds:20
};

// Section 10.4 encounters. Distances are world pixels, times are seconds.
const newEncounters = {
  pizza:{name:'Pizza Delivery Zombie',role:'Curved shooter',wave:4,stats:{r:16,hp:48,speed:83,damage:13,color:'#ac895b'},
    tell:.6,recover:.9,range:320,hold:210,flight:1.7,bend:87,boxRadius:11,maxBoxes:2,slice:8,pizza:36,pizzaChance:.2,sound:430,
    tip:'Shoot the returning box for a slice, or rush the thrower.',line:"Thirty minutes or less, or it’s free. It’s never free."},
  car:{name:'Clown Car',role:'Summoner and roaming hunter',wave:10,stats:{r:24,hp:150,speed:133,damage:20,color:'#788dab'},
    tell:.8,recover:1,unload:1,pass:.85,ramSpeed:355,away:1.1,lap:3,cap:6,batch:3,noses:8,sound:235,
    tip:'Step off the skid lines. Shoot the car when it parks to unload.',line:'Seats two. Carries nineteen.'},
  influencer:{name:'The Influencer',role:'Support',wave:12,stats:{r:15,hp:62,speed:70,damage:0,color:'#94799b'},
    tell:.8,recover:1,period:6,range:260,hold:190,boost:1.3,duration:5,heal:.1,stun:2,phoneCoins:5,phoneRadius:10,sound:1050,
    tip:'Shoot the lit phone to stun her and cut the speed boost to linked enemies.',line:'Smash that like button. Please. Smash it.'},
  mime:{name:'The Mime',role:'Ambusher',wave:13,stats:{r:15,hp:54,speed:165,damage:15,color:'#d6d9c9'},
    tell:.6,recover:.9,slapTell:.45,reach:52,range:295,wallLife:3,wallLength:90,wallOffset:36,wallWidth:7,aimArc:.67,gazeCue:1.6,swap:1.65,
    tip:'Face the Mime to freeze it. Flank the shimmering wall or use your knife.',line:'...'},
  exterminator:{name:'The Exterminator',role:'Tank',wave:14,stats:{r:20,hp:120,speed:62,damage:14,color:'#afaa68'},
    tell:.7,recover:1.2,spray:1.5,range:170,cone:.48,turn:.94,frenzyTurn:1.6,frontTaken:.22,armorCue:1.2,rearArc:.85,fuse:1,blast:112,blastDamage:80,
    patchRadius:25,patchLife:2.4,patchInterval:.32,sound:145,
    tip:'Front armor absorbs most shots. Circle the flame cone, shoot the gold tank from behind, then clear the blast.',line:'Guaranteed to remove all pests. All of them.'}
};
Object.assign(enemyRoles,newEncounters);

// Boss cues share the same timing contract as ordinary attacks. Distances are world pixels.
const bossRules = {
  gates:[.65,.30], defeatSeconds:1.6, tell:.85, recovery:1.05, pace:.74,
  reach:82, impact:47, chargeSpeed:415, chargeTime:.86, chargeRange:390,
  patchRadius:35, patchLife:4, fireDps:12, ringSpeed:153, ringRange:345, ringWidth:12,
  bunTaken:.88, pattyTaken:1.55, heartTaken:1.25, wetTaken:2.6,
  pickleAngles:[-.44,-.22,0,.22,.44], shotSpeed:215, shotLife:2,
  coverCharge:.72, rageCharge:2.6, stalkFlank:195, broadcastEscort:[40,50,44], broadcastRecoveryTaken:1.5, stalkTime:.85, stalkChanceEvery:2, coverReach:310, greaseSpread:3, spreadDelay:.34, fernSpacing:94, stagger:1.7,
  auraRadius:155, auraBoost:1.28, packCount:2, flank:85, packCharge:.55,
  cueHz:{gatekeeper:142,choir:190,ram:74,inlawBoss:290,raptor:460,packRaptor:380},
  pup:{r:14,hp:34,speed:124,damage:12,color:'#998455'},
   rareCard:'iron'
};
const bossSheets = {
  gatekeeper:{want:'Burn the forest.',beats:['Kindling','Fire ring','Open heart'],moves:['fern','ring','heart'],loot:['amber'],tip:'Leave the burning fern. Dodge across the ring and splash the exposed heart with water.'},
  choir:{want:'Be eaten.',beats:['Top bun','Exposed patty','Grease fire'],moves:['bun','cheese','pickles'],loot:['meal'],tip:'Shoot the bun away, then hit the exposed patty. Step between the pickle shots.'},
  ram:{want:'Stay hidden.',beats:['Log shadow','Cover charge','Rage'],moves:['log','cover','rage'],loot:['fossil'],tip:'Leave the log shadow. Dodge across its charge. Explosions interrupt its rage.'},
  inlawBoss:{want:'Criticise you.',beats:['Nagging aura','Casserole','Rolling pin'],moves:['swing','dish','pin'],loot:['card'],tip:'Back out of the swing, leave the casserole marker, and dodge across the rolling-pin charge.'},
  raptor:{want:'Hunt as a pack.',beats:['Fern ambush','Flanking pair','Pack hunt'],moves:['rustle','call','hunt'],loot:['amber','fossil'],tip:'Move across the fern lane. Take out the flankers before the pack charges together.'},
  broadcast:{want:'Keep the signal alive.',beats:['Carrier','Chorus','Overdrive'],tip:'Break sight on the carrier, move through the chorus gaps, then sidestep the ram.'}
};

// Step 8. Contract amounts are copied into each hunt when it starts.
const rivalRules={
  fee:10, bounty:20, trackedBounty:40, hp:1.5, damagePerLevel:.10, maxLevel:3,
  names:['Gary from Accounting','Linda on Line Two','Uncle Static','Janet After Hours'],
  taunts:['Still on hold?','We got disconnected.','Your call is important to me.','Miss me?'],
  sale:{amber:14,fossil:18}, sailorWave:7, phantomWave:26, stall:32, progressDistance:70,
  sailor:{r:16,hp:68,speed:59,damage:16,color:'#899baf'}, phantom:{r:15,hp:88,speed:127,damage:19,color:'#b8accc'},
  bottleRange:235,bottleRadius:45,bottleTell:.88,bottleRecovery:1.25,
  phantomReach:54,phantomTell:.6,phantomRecovery:1, notice:4
};
const huntContacts={
  sailor:{name:'Drunk Sailor',wave:rivalRules.sailorWave,role:'Lobber',tip:'Leave the bottle marker before it lands.'},
  phantom:{name:'The Phantom',wave:rivalRules.phantomWave,role:'Hunter',tip:'Keep moving on endless floors. Step outside its grasp when the circle appears.'}
};
