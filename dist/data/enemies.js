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
  lureRadius:280,lureSeconds:2.2,callCount:2, honkInterval:5,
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
  wireHalfWidth:48, wireDamage:27, wirePlayerDamage:12,
  crateHp:75, sandbagHp:110, coverMaxSide:165, tankBreachDps:65,
  armBreakDamage:30, damagedArmPower:.72, helmetBreakDamage:38,
  helmetTaken:.78, practiceMolotovs:3
};
