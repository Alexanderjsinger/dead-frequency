'use strict';

const $ = id => document.getElementById(id);
const canvas = $('arena');
const ctx = canvas.getContext('2d');
const W = canvas.width;
const H = canvas.height;
const TAU = Math.PI * 2;
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const keys = new Set();
const aim = {x: 740, y: 310};
const touch = {move:null,fire:null,hold:false};
const events = [];
let inSim = false;
function emit(type, data) { events.push({type, data}); }
function makeRng(seed) {
  let state = (seed >>> 0) || 1;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}
function roll() { return run?.rng ? run.rng() : Math.random(); }
function blankIntent() {
  return {move:{x:0,y:0}, aim:null, fire:false, reload:false, dodge:false, barrel:false, throw:false, cycle:false, melee:false, overload:false, airdrop:false};
}
function normalizeMove(x, y) {
  const len = Math.hypot(x, y);
  if (len <= 1) return {x, y};
  return {x: x / len, y: y / len};
}
const arenas = [
  {name:'Relay Yard', floor:'#1a1d20', light:'#f0b45a55', cover:[[125,181,195,79],[780,386,187,76],[693,112,104,105],[346,455,91,75]]},
  {name:'Overgrown Jungle', floor:'#171c16', light:'#8ecf5a48', cover:[[140,110,185,110],[380,403,110,117],[716,160,225,66],[850,395,106,106],[173,380,100,80]]},
  {name:'Frozen Tundra', floor:'#2a343a', light:'#9fd4ef58', cover:[[165,200,120,96],[343,100,130,92],[673,407,222,85],[887,158,65,192]]},
  {name:'Broken Lab', floor:'#1c242a', light:'#6ec8ef52', cover:[[131,101,106,188],[337,394,147,91],[638,140,153,87],[840,352,131,153]]},
  {name:'Midnight Pizza', floor:'#241c1a', light:'#ff8f6a55', cover:[[130,106,245,72],[252,255,89,88],[350,420,146,85],[728,362,92,91],[884,192,71,251]]},
  {name:'Flooded Docks', kind:'docks', floor:'#172126',light:'#6aa8c258',cover:[[133,170,237,62],[328,427,177,64],[714,164,235,63],[798,405,192,69]]},
  {name:'Ashline Depot', kind:'rail', floor:'#1b1c1e',light:'#e0934a55',cover:[[122,252,231,70],[297,99,159,89],[682,361,145,118],[877,125,102,91],[866,511,142,65]]},
  {name:'St. Mercy Hospital',kind:'hospital',floor:'#1c2422',light:'#8ed6b852',
    cover:[[120,115,193,106],[332,131,82,144],[720,126,220,94],[163,414,210,98],[655,412,102,124],[906,315,84,154]]}
];
const regionSize = 5;
const regions = [
  {arena:arenas[1],name:'Jungle',sectors:['Overgrown Trail','Creek Crossing','Canopy Camp']},
  {arena:arenas[5],name:'Harbor',sectors:['Cargo Quay','Flooded Docks','Breakwater']},
  {arena:arenas[7],name:'Hospital',sectors:['Ambulance Bay','St. Mercy Ward','Surgical Wing']},
  {arena:arenas[2],name:'Tundra',sectors:['North Ridge','Frozen Lake','Snowbound Camp']},
  {arena:arenas[3],name:'Laboratory',sectors:['Loading Bay','Containment','Test Chambers']},
  {arena:arenas[4],name:'Midnight Pizza',sectors:['Service Hall','Dining Room','Arcade']},
  {arena:arenas[6],name:'Rail Depot',sectors:['Freight Yard','Ashline Platforms','Signal Shed']},
  {arena:arenas[0],name:'Relay Yard',sectors:['Supply Annex','Relay 09','Maintenance Lane']}
];
let arena = regions[0].arena;

function regionForWave(wave) {
  const act = DFWaves.act(wave);
  const cycle = DFWaves.cycle(wave);
  const region = regions[(act.region + cycle - 1) % regions.length];
  const first = (act.id - 1) * 5 + 1;
  return {...region, first, last: first + 4, act: act.id, hazard: act.hazard, cycle, absolute: wave};
}

function routesAfterWave(wave,seed) {
  const position = (wave-1)%regionSize+1;
  const open = position===4 ? 1 : position===2 ? 2 : 3;
  const first = ((seed>>>0)+Math.floor(wave/regionSize)+wave)%3;
  return Array.from({length:3},(_,i)=>(i+3-first)%3<open);
}
let obstacles = arena.cover.map(([x,y,w,h]) => ({x,y,w,h}));
// Operator IDs are shared by checkpoints, linked play, and Overloads.
const heroes = [
  {name:'Trainer'},
  {name:'Hood'},
  {name:'Toast'},
  {name:'Mack'}
];
const rosterOrder = [0,1,3,2];

function nextRosterHero(id) {
  return rosterOrder[(rosterOrder.indexOf(id)+1)%rosterOrder.length];
}

let selectedHero = 0;
const difficulty = 1.08;
const specials = ['volt','squirrel','inlaw','pumpkin'];
const guests = ['saint','wake','mile','carol'];
const bosses = ['gatekeeper','choir','ram','inlawBoss','raptor','broadcast'];
const enemyNames = {
  volt:'Spark Rat',squirrel:'Giant Squirrel',inlaw:'The Backseat Driver',
  saint:'The Static Saint',wake:'The Red Wake',mile:'The Quiet Mile',carol:'The Carol',
  drifter:'Drifter',runner:'Runner',spitter:'Spitter',warden:'Warden',
  sprinter:'Skitter',guard:'Riot Guard',shade:'Dracula',brawler:'Clown',cleaver:'Cleaver Zombie',pumpkin:'Pumpkin Head',
  gatekeeper:'Burning Bush',choir:'Cheeseburger',ram:'Bigfoot',inlawBoss:'Mother-in-Law',raptor:'Raptor',broadcast:'The Broadcast'
};
const guestLooks = {
  saint:{face:'#c8d0d4',hair:'#2c3844',coat:'#3e5160'},
  wake:{face:'#e7c2b4',hair:'#3a2428',coat:enemySignals.wakeCoat},
  mile:{face:'#d5cdc4',hair:'#241c1a',coat:'#2a3138'},
  carol:{face:'#e4d2ea',hair:'#3a2450',coat:'#6a4578'}
};
const powers = {
  frenzy:{name:'Rapid Fire',color:'#ffd06b',duration:9, glyph:'↯',detail:'Faster fire'},
  haste:{name:'Adrenaline',color:'#71edcc',duration:10, glyph:'»',detail:'Move faster'},
  shield:{name:'Ghost Shield',color:'#c4adff',duration:7, glyph:'◆',detail:'Ignore damage'}
};
const enemyStats = {
  volt:{r:12,hp:52,speed:125,damage:12,color:'#d69b45'},
  squirrel:{r:23,hp:112,speed:100,damage:21,color:'#957055'},
  inlaw:{r:19,hp:120,speed:64,damage:19,color:'#b16f93'},
  sprinter:{r:9,hp:24,speed:188,damage:11,color:'#d57a55'},
  guard:{r:16,hp:82,speed:68,damage:16,color:'#577d94'},
  shade:{r:12,hp:39,speed:108,damage:17,color:'#66538e'},
  brawler:{r:18,hp:94,speed:96,damage:25,color:'#d66e57'},
  drifter: {r:13, hp:38, speed:80, damage:13, color:'#747e55'},
  runner: {r:10, hp:25, speed:140, damage:10, color:'#b6654c'},
  spitter: {r:15, hp:52, speed:70, damage:12, color:'#89a95b'},
  heavy: {r:19, hp:105, speed:45, damage:23, color:'#867868'},
  gatekeeper: {r:33, hp:530, speed:87, damage:32, color:'#60566f'},
  choir: {r:31,hp:670,speed:61,damage:26,color:'#864e81'},
  ram: {r:34,hp:730,speed:96,damage:38,color:'#a35d3d'},
  warden: {r:26, hp:270, speed:70, damage:33, color:'#b34e3a'}
};
if (globalThis.DFWaves) {
  for (const [type, stats] of Object.entries(DFWaves.newEnemies)) enemyStats[type] ??= {...stats};
}
for (const type of guests) enemyStats[type] = {...enemyStats.drifter,color:guestLooks[type].coat};
for(const [id,role] of Object.entries(enemyRoles)){
  enemyNames[id]=role.name;
  if(role.stats) enemyStats[id]={...role.stats};
  if(role.lunge) enemyStats[id].lunge=role.lunge;
}
enemyStats.packRaptor=bossRules.pup;
enemyStats.sailor=rivalRules.sailor;enemyNames.sailor='Drunk Sailor';
enemyStats.phantom=rivalRules.phantom;enemyNames.phantom='The Phantom';
enemyNames.packRaptor='Raptor flanker';
const portalSeconds = 11;
const consumables = {
  z:{key:'KeyZ',name:'Field medkit',label:'Medkit',available:r=>r.squad.some(op=>op.p.hp>0 && op.p.hp<op.p.max),
    use:r=>{const op=r.squad.filter(actor=>actor.p.hp>0).sort((a,b)=>a.p.hp-b.p.hp)[0]; op.p.hp=Math.min(op.p.max,op.p.hp+40*(trained('lunch-break',r)?tuning.medkit:1));}},
  x:{key:'KeyX',name:'Armor plate',label:'Armor',available:r=>r.armor<60,
    use:r=>r.armor=Math.min(60,r.armor+30)},
  c:{key:'KeyC',name:'Ammo pack',label:'Ammo pack',available:r=>r.reserve<(r.reserveCapacity ?? Infinity),
    use:r=>addReserve(r,DFArmory.ammo.pack)}
};
const lamps = [{x: 115, y: 109}, {x: 894, y: 153}, {x: 247, y: 518}, {x: 1001, y: 490}];
const weapons = {
  ...DFCharacters.guns,
  'Service pistol': {extraMag:0, delay:1, damage:1, range:620, color:'#ffe0a0', style:'slug', trait:{reload:.6}, price:40},
  'Arc carbine': {extraMag:12, delay:1, damage:1, range:620, color:'#afe7ff', style:'arc', burst:true, trait:{chain:1, chainDamage:.5}, price:80},
  'Rivet SMG': {extraMag:18, delay:.56, damage:.49, range:425, color:enemySignals.playerShot, style:'spray', spread:[0], accuracy:.13, trait:{shred:.04, shredCap:1.4}, price:34},
  'Breach shotgun': {extraMag:-6, delay:2.8, damage:.64, range:300, color:'#ffc688', style:'pellet', spread:[-.24,-.16,-.08,0,.08,.16,.24], trait:{knockback:60, stagger:.25, staggerAt:3}, price:42},
  'Bazooka': {extraMag:-11,delay:8.5,damage:1,range:665,color:'#ffaf77', style:'shell', impact:{radius:143,damage:173,color:'#ffaf77'},speed:500},
  'Grenade launcher': {extraMag:-9,delay:5.2,damage:1,range:490,color:'#ffe0a1', style:'shell', throw:'launcher'},
  'Cat bomb catapult': {extraMag:-10,delay:7,damage:1,range:460,color:'#ffb8e7', style:'shell', throw:'cat'},
  'Scout rifle': {extraMag:-4, delay:1.85, damage:2.35, range:820, color:'#e5ffac', style:'lance', trait:{pierce:2, ignoresShield:true}, price:75}
};
function armFieldGuns() {
  const base = weapons['Service pistol'];
  for (const gun of globalThis.DFArmory?.guns || []) {
    if (weapons[gun.id] || !gun.stats) continue;
    weapons[gun.id] = {
      extraMag: gun.stats.extraMag ?? 0,
      delay: gun.stats.delay ?? 1,
      damage: gun.stats.damage ?? 1,
      range: gun.stats.range ?? base.range,
      color: gun.stats.color || '#d7c4a1',
      accuracy: gun.stats.accuracy ?? .08,
      spread: gun.stats.spread,
      style: gun.stats.impact ? 'shell' : (gun.stats.spread?.length > 2 ? 'pellet' : (gun.stats.delay ?? 1) < .7 ? 'spray' : (gun.stats.damage ?? 1) > 1.5 ? 'lance' : 'slug'),
      trait: gun.stats.trait || {}
    };
  }
}
armFieldGuns();
const treeLab = !globalThis.DF_HEADLESS && new URLSearchParams(location.search).has('tree-test');
if (treeLab) DFSessionStore.key = 'dead-frequency-tree-test-v1';
const queryFlags=new URLSearchParams(location.search);
const huntReview=!globalThis.DF_HEADLESS && queryFlags.has('debug') && queryFlags.has('hunt-test');
if(huntReview)DFSessionStore.key='dead-frequency-hunt-review-v1';
const freshProfile=queryFlags.has('debug') && queryFlags.has('fresh');
const scratch=new Map();
const profileStorage=freshProfile ? {
  getItem:key=>scratch.get(key) ?? null,
  setItem:(key,value)=>scratch.set(key,value)
} : localStorage;
const sessionSave = DFSessionStore.load(profileStorage);
if (treeLab) {
  sessionSave.careerMenuUnlocked = true;
  for (const slot of Object.values(sessionSave.operators)) slot.record.xp = Math.max(slot.record.xp,DFCharacters.xp.at(-1));
}
let record = DFSessionStore.read(sessionSave,selectedHero);
let mode = 'title';
let run;
let playMode = 'solo';
let barrelQueued2 = false;
let meleeQueued = false;
const guestInput = {active:false, move:[0,0], fire:false, barrel:false, seen:0};
let audio;
const samples = new Map();

function loadGunSamples() {
  return mixer?.preload();
}

function changeCredits(amount) {
  record.credits += amount;
  if(amount>0)rewardSound('coin',{delay:DFAudio.rewards.coinDelay});
  if (run && amount>0) run.creditsEarned = (run.creditsEarned || 0)+amount;
  saveRecord();
}

function saveRecord() {
  if (['title','bunker'].includes(mode) && DFNet.role !== 'guest') {
    DFSessionStore.commit(profileStorage,sessionSave,selectedHero,record);
  }
}

function livingOps() {
  return (run?.squad || []).filter(op => !op.dead && op.p.hp > 0);
}

function nearestOp(point) {
  const alive = livingOps();
  const pool = alive.length ? alive : (run?.squad || []);
  return pool.reduce((best, op) => !best || distance(point, op.p) < distance(point, best.p) ? op : best, null);
}

function makeOperator(slot, hero, max, speed, x) {
  return {
    slot, hero,
    p:{x, y:H/2, r:13, hp:max, max, speed, angle:slot ? Math.PI : 0},
    ammo:12, magazines:new Map([['Service pistol', 12]]),
    reload:0, fire:0, dodge:0, roll:0, rollX:1, rollY:0, invuln:0, flash:0, burst:0,
    powers:{frenzy:0, haste:0, shield:0}, glide:{x:0,y:0}, down:0, dead:false, target:null
  };
}

function grantContracts() {
  if (!run) return;
  const fresh = DF.review(record, run);
  if (!fresh.length) return;
  awardExperience(fresh.reduce((sum, contract) => sum + contract.xp, 0));
  run.perkNotice = fresh.map(contract => `${contract.name} · ${DF.relics[contract.relic].name}`).join('  ');
  run.perkTime = 7;
}
let sound = sessionSave.device.sound;
let menuMusic;
function paintSound() {
  const button = $('sound');
  button.textContent = sound ? 'Sound on' : 'Sound off';
  button.setAttribute('aria-pressed',String(sound));
}

async function unlockSound() {
  if (!sound) return;
  try {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    audio ??= new Audio();
    mixer ??= new DFAudioMixer(audio,DFAudio,samples);
    mixer.setEnabled(sound);
    if (audio.state !== 'running') await audio.resume();
    const threats=Promise.allSettled(['hound','zombie','houndPresence','zombiePresence'].map(name=>mixer.load(name)));
    if (sound && audio.state === 'running') void loadGunSamples();
    syncMenuMusic();
    await threats;
    if(sound && !document.hidden)stepEnemyAwareness(true);
  } catch {}
}

function syncMenuMusic() {
  if (globalThis.DF_HEADLESS) return;
  mixer?.setEnabled(sound);
  if (!menuMusic && (!sound || mode==='play')) return;
  if (!menuMusic) {
    menuMusic = document.createElement('audio');
    menuMusic.id = 'menuMusic';
    menuMusic.src = 'audio/menu-eerie.mp3';
    menuMusic.loop = true;
    menuMusic.preload = 'auto';
    menuMusic.volume = 1;
    document.body.append(menuMusic);
  }
  if(menuMusic && mixer && !menuMusic.audioNode){
    menuMusic.audioNode=audio.createMediaElementSource(menuMusic);
    menuMusic.audioNode.connect(mixer.groups.music);
  }
  if (sound && mixer && mode !== 'play' && !document.hidden) {
    const started = menuMusic.play();
    if (started?.catch) started.catch(() => {});
  } else menuMusic.pause();
}
let shotQueued = false;
let barrelQueued = false;
let animation = 0;
let lastTime = 0;

function tone(from, to, duration, volume, type = 'triangle') {
  if (inSim) { emit('sound', {kind:'tone', from, to, duration, volume, type}); return; }
  deliverSound({kind:'tone',from,to,duration,volume,type});
}

function screen(next, eyebrow, title, description, action) {
  mode = next;
  if (DFNet.role === 'host' && !run?.daily) DFNet.send({
    t:'phase', hunt:huntSummary(run?.rivalHunt), mode:next, label:eyebrow || 'IN THE FIELD', detail:description || '',
    radio:next === 'final-hit' ? currentRadio() : undefined
  });
  clearInput();
  const payload = {next, eyebrow, title, description, action};
  if (inSim) { emit('screen', payload); return; }
  if (globalThis.DF_HEADLESS) return;
  paintScreen(payload);
}

function paintScreen({next, eyebrow, title, description, action}) {
  const audioMode=next==='linked' ? run?.hostPhase:next;
  if(next!=='play')mixer?.stopAll(['pause','final-hit','dead','debrief'].includes(audioMode) ? 0:DFAudio.world.fade,
    DFAudio.rewardScreens.includes(audioMode));
  const choosingRoute = next === 'route';
  document.body.classList.toggle('map-layout',choosingRoute);
  $('routeScreen').hidden = !choosingRoute;
  $('gameShell').inert = choosingRoute;
  paintRadio();
  paintKillerFile(next);
  if (choosingRoute) {
    if (run?.pendingFight && run.route?.visit==='treasure' && DFNet.role!=='guest') mountCacheRoute();
    return;
  }
  document.body.classList.toggle('menu-layout',!['play','pause','final-hit'].includes(next));
  $('overlay').scrollTop = 0;
  $('intermission').hidden = next !== 'outpost';
  const browsing = next !== 'title';
  $('roster').hidden = browsing;
  $('operatorBrief').hidden=browsing;
  $('dropOptions').hidden = browsing;
  if ($('careerMenu')) $('careerMenu').hidden = browsing;
  if (browsing) $('dropOptions').open = false;
  $('squadPick').hidden = browsing;
  $('stylePick').hidden = browsing;
  $('linkRow').hidden = browsing || (playMode !== 'link' && playMode !== 'join');
  $('duoHint').hidden = browsing || playMode !== 'duo';
  $('overlay').hidden = next === 'play' || next === 'final-hit';
  const inRun = next === 'play' || next === 'pause';
  $('hud').hidden = !inRun;
  $('loadout').hidden = next !== 'play';
  document.body.classList.toggle('combat-layout',next==='play');
  document.body.classList.toggle('duo-field',(run?.squad.length || 0)>1);
  document.body.classList.toggle('field-cleared',next==='play' && !!run?.exit);
  document.body.dataset.screen = next;
  $('recordButton').disabled = inRun;
  $('visitAction').hidden = true;
  $('exitAction').hidden = true;
  $('combatKeys').hidden = next !== 'play' || !!run?.visit;
  $('openControls').disabled = DFNet.role === 'guest';
  document.body.classList.toggle('visit-layout',next === 'play' && !!run?.visit);
  $('pause').disabled = next !== 'play' && next !== 'pause';
  $('pause').textContent = next === 'pause' ? 'Resume [P]' : 'Pause [P]';
  document.body.classList.toggle('final-hit',next==='final-hit');
  if (next === 'play') canvas.focus({preventScroll:true});
  $('panel').classList.toggle('compact', next !== 'title');
  syncMenuMusic();
  if (next === 'play') return;
  $('eyebrow').textContent = eyebrow;
  $('title').textContent = title;
  $('description').textContent = description;
  $('action').hidden = !action;
  $('action').textContent = (next==='title') ? (playMode==='duo'?'Play local duo':playMode==='link'?'Start linked run':playMode==='join'?'Waiting on host':'Play Solo') : action || '';
  $('choices').hidden = next !== 'upgrade' && next !== 'bunker';
  if (next === 'upgrade') mountOffers();
  const bonus = Math.min(5, Math.floor(record.total / 25));
  $('records').textContent = next !== 'title' ? '' :
    `Best wave ${record.best} · Lifetime kills ${record.total} · Starting HP bonus +${bonus * 5}/25 · ${record.credits} credits · LV ${rankAt(record.xp)} · ${DF.styles.find(style => style.id === record.career.style)?.name || 'Field signal'} · Contracts ${Object.keys(record.career.contracts).length}/${DF.contracts.length}`;
  renderSessionExtras(next);
  if (next==='reward') $('title').focus({preventScroll:true});
  else if (next==='armory') ((run.pendingFight ? null : $('shop').querySelector('button[data-offer=ready]')) || $('action')).focus({preventScroll:true});
  else if (action) $('action').focus({preventScroll:true});
  else if (next==='outpost') focusOutpost();
}
function focusOutpost() {
  (run.wave===1 ? $('openArmory') : $('openRoutes')).focus({preventScroll:true});
}

let combatSpaceHeld = false;
let dodgeQueued = false;
let airdropQueued = false;
let overloadQueued = false;

function clearInput() {
  keys.clear();
  shotQueued = barrelQueued = dodgeQueued = airdropQueued = overloadQueued = meleeQueued = false;
  touch.move = touch.fire = null;
  touch.hold = false;
}

function practiceSettings() {
  if (globalThis.DF_HEADLESS) return null;
  const params = new URLSearchParams(location.search);
  return params.has('debug') && ['god','wave','boss','elite','cycle','route','nohazard','frenzied','role','field','audio'].some(flag=>params.has(flag)) ? params : null;
}

function begin(options = {}) {
  mixer?.stopAll();
  recentAudio.length=0;
  if (DFNet.role === 'guest') return;
  const practice = options.daily ? null : practiceSettings();
  if (options.daily || practice) {
    record = practice && treeLab ? DF.hydrate(DFSessionStore.clone(sessionSave.operators[selectedHero].record)) : DF.blankRecord();
    Object.assign(record.career,sessionSave.device);
  } else selectCareer(selectedHero);
  const max = 100 + Math.min(5, Math.floor(record.total / 25)) * 5;
  const speed = 235;
  const duo = !options.daily && (playMode === 'duo' || (playMode === 'link' && DFNet.linked()));
  const lead = makeOperator(0, selectedHero, max, speed, duo ? W/2-40 : W/2);
  const params = globalThis.DF_HEADLESS ? null : new URLSearchParams(location.search);
  const debug = params?.has('debug');
  const requestedSeed = debug && params.has('seed') ? Number(params.get('seed')) : globalThis.DF_SEED;
  run = {
    hero: selectedHero, daily:!!options.daily, practice:!!practice, god:!!practice?.has('god'), practiceParams:practice, creditsEarned:0, runStats:statsForRun(), weapon: 'Service pistol', owned: new Set(['Service pistol']),
    stock:{z:0,x:0,c:0}, spent:0, tripSpent:0, duoClears:0,
    armor:0, cleared:0,bestStreak:0,startXp:record.xp,
    seed: Number.isFinite(options.seed ?? requestedSeed) ? ((options.seed ?? requestedSeed) >>> 0) : (Math.random()*0xffffffff)>>>0,
    secondary:'grenade',throwStock:{grenade:2,molotov:0,brick:2,stink:0},
    thrown:[],zones:[],throwDelay:0,perkNotice:'',perkTime:0,
    bossStarted:false, barrels:[], stains:[], bodies:[], blastRings:[],
    squad:[lead], p:lead.p,
    wave: 0, kills: 0, score:0, streak:0, streakTime:0, powers:lead.powers, enemies: [], bullets: [], acid: [], target: null, particles: [], drops: [],
    ammo: 12, mag: 12, reserve: 84-(duo?12:0), damage: 26, fireDelay: .19,
    reloadSpeed: 1.12, reload: 0, fire: 0, dodge: 0, roll: 0, invuln: 0,
    flash: 0, spawn: 0, left: 0, elapsed: 0, tiers: {}, fuses: [], iceCracks: []
  };
  if (!globalThis.DF_HEADLESS) {
    $('speech').removeAttribute('data-call');
    $('speechText').textContent = $('radioLive').textContent = '';
    $('alert').textContent = '';
    $('alert').hidden = true;
    $('airdropNotice').textContent = '';
  }
  run.rng = makeRng(run.seed);
  if (duo) run.squad.push(makeOperator(1, nextRosterHero(selectedHero), max, speed, W/2+40));
  const start = globalThis.DF_WAVE || Math.max(1, Math.floor(Number(practice?.get('wave'))) || 1);
  run.wave = start - 1;
  if (globalThis.DFOverhaul) DFOverhaul.prepareRun(run, record);
  beginHunt();
  setLoadout(run,record.career.loadout);
  nextWave();
}

function seatGuest() {
  if (!run || run.daily || run.finalized) return;
  if (run.squad.length < 2) {
    const lead = run.squad[0];
    const partner = makeOperator(1, nextRosterHero(lead.hero), lead.p.max, lead.p.speed, clamp(lead.p.x+48, 40, W-40));
    partner.p.y = lead.p.y;
    partner.p.hp = lead.p.hp;
    partner.ammo = 0;
    fillMagazine(partner);
    run.squad.push(partner);
    if (run.wave !== 1) { run.budget += 8; run.maxAlive += 2; }
    syncLeft();
  }
  publishShell();
  if (DFNet.role === 'host' && mode !== 'play') {
    DFNet.send({t:'phase', hunt:huntSummary(run.rivalHunt), mode, label:$('eyebrow').textContent, detail:$('description').textContent});
  }
}

function rallySquad() {
  const [startX,startY] = (visitRoom() || jungleRoom())?.start || [W/2,H/2];
  const spots = run.squad.length > 1 ? [startX-40, startX+40] : [startX];
  run.squad.forEach((op, index) => {
    if (op.dead || op.p.hp <= 0) {
      op.dead = false;
      op.down = 0;
      op.p.hp = Math.max(1, Math.round(op.p.max * .55));
    }
    op.roll = op.dodgeWindow = op.priorProtection = 0;
    op.glide.x = op.glide.y = 0;
    op.p.x = spots[index] || W/2;
    op.p.y = startY;
    // Some generated Hospital corridors cross the default rally point.
    if(!openRolePoint(op.p,op.p.r)){
      const stride=op.p.r*2;
      for(let ring=1;ring*stride<=H;ring++){
        const point=[[0,1],[1,0],[-1,0],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]
          .map(([dx,dy])=>({x:spots[index]+dx*ring*stride,y:startY+dy*ring*stride}))
          .find(p=>openRolePoint(p,stride));
        if(point){Object.assign(op.p,point);break;}
      }
    }
  });
  run.p = run.squad[0].p;
  run.powers = run.squad[0].powers;
  run.ammo = run.squad[0].ammo;
}

function nextWave(sector = 1) {
  run.resumeAtRoute = false;
  run.wave++;
  run.exit = null;
  run.cacheReceiptUntil = 0;
  run.stallWatch=null;run.phantomCalled=false;run.sailorCalled=false;
  run.roomStartedAt = run.elapsed;
  run.airdropNotice = null;
  run.resupplyCalls = run.resupplyReadyAt = 0;
  run.dropsIncoming = [];
  run.unlockedArtifact = null;
  run.fightStats = statsForRun();
  run.meleeFuel = 100;
  run.bossStarted = false;
  run.region = regionForWave(run.wave);
  run.sector = sector;
  run.route = run.pendingRoute || DFWaves.routes[run.practiceParams?.get('route')] || DFWaves.routes.none;
  run.pendingRoute = null;
  guestInput.interact = false;
  run.pendingFight = !!run.route.visit && !DFWaves.wave(run.wave).boss;
  run.visit = run.pendingFight ? {kind:run.route.visit} : null;
  run.radioCall = null;
  prepareWaveRoom();
}

function startPendingFight() {
  if (!run.pendingFight) return;
  run.pendingFight = false;
  run.visit = null;
  run.shopSale = 1;
  run.route = DFOverhaul.routeFor('fight');
  run.roomStartedAt = run.elapsed;
  prepareWaveRoom();
}

function prepareWaveRoom() {
  run.audioFieldReady=false;run.pendingAudioArrivals=[];run.nextCreatureCall=0;
  arena = run.region.arena;
  obstacles = buildWaveCover();
  run.glide = {x:0,y:0};
  rallySquad();
  run.combatCues = [];
  run.bullets.length = run.drops.length = run.particles.length = run.thrown.length = run.zones.length = 0;
  run.acid.length = run.fuses.length = 0;
  run.target = null;
  run.arcs=[];run.mimeWalls=[];run.boxes=[];run.encounterSerial=0;run.bossRings=[];run.bossPoses=[];run.bossFerns=[];
  run.creep=[];run.fieldCues=[];run.fieldCover=[];run.wire=null;
  for(const op of run.squad){
    Object.assign(op.p,{onWire:false,burning:0,wet:0});
    op.audioStepDistance=0;
  }
  for (const op of run.squad) {op.hidden=false;op.still=0;op.slingCharge=0;}
  if (run.visit) {
    run.budget = run.left = 0;
    run.enemies.length = run.barrels.length = run.stains.length = run.bodies.length = run.blastRings.length = 0;
    run.bolt = null;
    run.pits = [];
    run.iceCracks = [];
    run.surgeIn = run.jam = run.flicker = 0;
    run.weather = 'clear';
    enterField();
    return;
  }
  layField();
  openDirector();
  prepareBattlefield();
  const practiceRoom = globalThis.DF_BOSS_NOW || run.practiceParams?.has('boss') ||
    (Object.hasOwn(enemyRoles,run.practiceParams?.get('role')) || Object.hasOwn(huntContacts,run.practiceParams?.get('role')));
  run.openings = practiceRoom ? [] : [...(DFWaves.openings[run.wave] || [])];
  run.openingActive = !practiceRoom;
  advanceOpening();
  if (globalThis.DF_BOSS_NOW || run.practiceParams?.has('boss')) {
    run.enemies.length = 0;
    run.budget = 0;
    run.spawn = 0;
  }
  if(run.practiceParams?.has('field'))startFieldPractice();
  else if (run.practiceParams?.has('role')) startRolePractice(run.practiceParams.get('role'));
  if(run.practiceParams?.has('audio'))startAudioPractice();
  syncLeft();
  addReserve(run,DFArmory.ammo.waveGrant[DFWaves.act(run.wave).id-1]);
  enterField();
}

function enterField() {
  mixer?.stopAll(0,true);
  buildYard();
  renderLoadout();
  run.streak = run.streakTime = run.comboKills = 0;
  screen('play');
  flushAudioArrivals();
  if (run.route?.unknown) reactOnRadio('lost');
  updateHud();
  tone(125,55,.65,.075,'sawtooth');
  publishShell();
}

function hasUnlimitedReserve(name = run.weapon) {
  return name === 'Service pistol' || !!weapons[name]?.unlimited;
}

function fillMagazine(op, weapon = run.weapon) {
  const missing = Math.max(0,run.mag-op.ammo);
  const unlimited = hasUnlimitedReserve(weapon);
  const count = unlimited ? missing : Math.min(missing,run.reserve);
  op.ammo += count;
  if (!unlimited) run.reserve -= count;
}

function reload(op = run?.squad?.[0]) {
  if (mode !== 'play' || !op || op.dead || op.p.hp <= 0 || op.reload || op.ammo >= run.mag || (!hasUnlimitedReserve() && !run.reserve)) return;
  if (run.cards?.abr && !heatSpec()) {
    fillMagazine(op);
    if (op.slot === 0) run.ammo = op.ammo;
    return;
  }
  op.reload = run.reloadSpeed * (weapons[run.weapon].trait?.reload ?? 1);
  run.reload = op.reload;
  weaponReloadSound(op);
}

function dodge(op = run?.squad?.[0]) {
  if (mode !== 'play' || !op || op.dead || op.p.hp <= 0 || op.roll) return;
  const second=run._vitals?.footwork>=DFArmory.vitals.footwork.ranks;
  if (op.dodge && (!second || op.secondDodge)) return;
  const v = movement(op);
  op.rollX = v.x || v.y ? v.x : Math.cos(op.p.angle);
  op.rollY = v.x || v.y ? v.y : Math.sin(op.p.angle);
  dodgeTalents(op);
  op.roll = .19*(op.hero===run.hero && trained('slip') ? tuning.slip : 1);
  const cooldown=1.4*(1-DFOverhaul.vitalBonus(run,'footwork'))*(1-([0,.25,.3,.35][run.cards?.cardio] || 0));
  if (op.dodge) op.secondDodge=op.dodge+cooldown;
  else op.dodge=cooldown;
  op.dodgeWindow = .25;
  op.priorProtection = op.invuln;
  op.dodgeConfirmed = false;
  op.invuln = Math.max(op.invuln, op.dodgeWindow);
  run.dodge = op.slot === 0 ? op.dodge : run.dodge;
}

function movement(op = run?.squad?.[0]) {
  return op?.intent?.move || {x:0, y:0};
}

function captureIntents() {
  if (!run) return;
  const remote = guestInput.active && performance.now() - guestInput.seen < 800;
  for (const op of run.squad) {
    const prev = op.intent || blankIntent();
    const intent = blankIntent();
    if (op.slot === 0) {
      if (touch.move) {
        const dx = touch.move.x - touch.move.startX;
        const dy = touch.move.y - touch.move.startY;
        const len = Math.hypot(dx, dy);
        const divisor = Math.max(36, len || 1);
        intent.move = {x: dx / divisor, y: dy / divisor};
      } else {
        intent.move = normalizeMove(
          Number(keys.has('KeyD') || keys.has('ArrowRight')) - Number(keys.has('KeyA') || keys.has('ArrowLeft')),
          Number(keys.has('KeyS') || keys.has('ArrowDown')) - Number(keys.has('KeyW') || keys.has('ArrowUp'))
        );
      }
      if (touch.fire !== null) {
        const camera=battlefieldCamera();
        const dx = aim.x/camera.zoom+camera.x - op.p.x;
        const dy = aim.y+camera.y - op.p.y;
        const len = Math.hypot(dx, dy) || 1;
        intent.aim = {x: dx / len, y: dy / len};
      }
      intent.fire = keys.has('Space') || shotQueued || touch.hold || touch.fire !== null;
      intent.barrel = keys.has('KeyF') || barrelQueued;
      intent.reload = keys.has('KeyR');
      intent.dodge = keys.has('ShiftLeft') || keys.has('ShiftRight');
      intent.throw = keys.has('KeyG');
      intent.cycle = keys.has('KeyE');
      intent.melee = keys.has('KeyV');
      intent.overload = keys.has('KeyT');
      intent.airdrop = keys.has('KeyQ');
      if (globalThis.DFOverhaul) DFOverhaul.readPad(intent, 0);
    } else if (remote) {
      intent.move = {x: guestInput.move[0] || 0, y: guestInput.move[1] || 0};
      intent.fire = !!guestInput.fire;
      intent.barrel = !!guestInput.barrel;
      intent.reload = !!guestInput.reloadHeld;
      intent.dodge = !!guestInput.dodgeHeld;
      intent.melee = !!guestInput.melee;
    } else {
      intent.move = normalizeMove(
        Number(keys.has('KeyL')) - Number(keys.has('KeyJ')),
        Number(keys.has('KeyK')) - Number(keys.has('KeyI'))
      );
      intent.fire = keys.has('KeyU');
      intent.barrel = keys.has('KeyY') || barrelQueued2;
      intent.reload = keys.has('KeyO');
      intent.dodge = keys.has('Semicolon');
      intent.melee = keys.has('KeyB');
      intent.overload = keys.has('KeyN');
      if (globalThis.DFOverhaul) DFOverhaul.readPad(intent, 1);
    }
    intent.reloadEdge = intent.reload && !prev.reload;
    intent.dodgeEdge = (intent.dodge && !prev.dodge) || (op.slot === 0 && dodgeQueued);
    intent.throwEdge = intent.throw && !prev.throw;
    intent.cycleEdge = intent.cycle && !prev.cycle;
    intent.meleeEdge = (intent.melee && !prev.melee) || (op.slot===0 && meleeQueued);
    intent.overloadEdge = (intent.overload && !prev.overload) || (op.slot===0 && overloadQueued);
    intent.airdropEdge = (intent.airdrop && !prev.airdrop) || (op.slot===0 && airdropQueued);
    op.intent = intent;
  }
  dodgeQueued = airdropQueued = overloadQueued = meleeQueued = false;
}

function overlaps(x, y, r, box) {
  return Math.hypot(x - clamp(x, box.x, box.x + box.w), y - clamp(y, box.y, box.y + box.h)) < r;
}

function move(body, dx, dy) {
  const bounds = globalThis.DFOverhaul ? DFOverhaul.bounds(run, W, H) : {w: W, h: H};
  const insetX = run.visit ? 99 : 22;
  const insetY = run.visit ? 60 : 22;
  const x = clamp(body.x + dx,insetX+body.r,bounds.w-insetX-body.r);
  const y = clamp(body.y + dy,insetY+body.r,bounds.h-insetY-body.r);
  if (!obstacles.some(box => overlaps(x, body.y, body.r, box))) body.x = x;
  if (!obstacles.some(box => overlaps(body.x, y, body.r, box))) body.y = y;
}

function openDirector() {
  const entry = DFWaves.wave(run.wave);
  const scaling = DFWaves.scaling;
  const duo = run.squad.length > 1;
  const scaled = globalThis.DFOverhaul ? DFOverhaul.scaleDirector(run, entry) : null;
  run.budgetStart = scaled ? scaled.budget : entry.budget * (run.route.budgetMult || 1) * (duo ? 1.4 : 1);
  run.budget = run.budgetStart;
  run.maxAlive = scaled ? scaled.alive : Math.round(entry.maxAlive * (duo ? 1.25 : 1));
  run.spawn = run.wave === 1 ? entry.firstSpawn : entry.interval;
  run.spawnWarning = null;
  run.guaranteed = [...(entry.guaranteed || [])];
  if (run.distortions?.includes('hunted') && !entry.boss) run.guaranteed.push('warden');

  if (run.route.extraBarrels) run.extraBarrels = run.route.extraBarrels;
  if (run.route.cache) {
    changeCredits(run.route.cache);
    run.cacheReceiptUntil = run.elapsed+4;
  }
}

function advanceOpening() {
  if (!run.openingActive || run.enemies.length || run.fuses.some(fuse=>fuse.waitForExit)) return;
  const group = run.openings.shift();
  if (!group) {
    run.openingActive = false;
    if(scheduledHunt() && run.budget<=0)directorSpawn(null,true);
    for (const type of run.route.extra || []) directorSpawn(type,true);
    if (run.wave === 4 && run.route.clearReward === 'Scout rifle') {
      for (let i=0;i<roleRules.wildRunners;i++) {
        if (directorSpawn('runner',true)) run.budget=Math.max(0,run.budget-DFWaves.cost.runner);
      }
    }
    if (run.wave > 5) directorSpawn(guests[Math.floor(roll()*guests.length)],true);
    return;
  }
  const room = jungleRoom();
  let anchor = room?.featured;
  for (const member of group) {
    const spec = typeof member === 'string' ? {type:member} : member;
    const radius = enemyStats[spec.type].r;
    const [low,high] = spec.pack ? roleRules.swarmPack : [1,1];
    const count = low === high ? low : low + Math.floor(roll()*(high-low+1));
    if (spec.pack) anchor = room.entries[1];
    if (!anchor) {
      const entry = spawnPoint(DFWaves.wave(run.wave),radius) || entryPoint(radius);
      anchor = [entry.x,entry.y];
    }
    for (let i=0;i<count;i++) {
      const offset = spec.pack ? i-(count-1)/2 : run.enemies.length;
      const point = {x:anchor[0]+offset*roleRules.openingSpacing,y:anchor[1]};
      const safe = openRolePoint(point,radius) && livingOps().every(op=>distance(point,op.p)>=roleRules.openingClearance);
      if (directorSpawn(spec.type,true,safe ? [point.x,point.y] : null,spec)) {
        run.budget=Math.max(0,run.budget-DFWaves.costOf(spec.type,guests));
      }
    }
  }
}

function syncLeft() {
  const entry = DFWaves.wave(run.wave);
  const mix = Object.entries(entry.mix);
  const weight = mix.reduce((sum, [, value]) => sum + value, 0) || 1;
  const average = mix.reduce((sum, [type, value]) => sum + DFWaves.costOf(type, guests) * value, 0) / weight;
  run.left = run.budget > 0 ? Math.ceil(run.budget / Math.max(average, .5)) : 0;
}

function mixWeights(entry) {
  const weights = {...entry.mix};
  const boost = run.route?.weightBoost || {};
  for (const [type, mult] of Object.entries(boost)) if (weights[type]) weights[type] *= mult;
  if (run.distortions?.includes('swarm')) {
    if (weights.runner) weights.runner *= 1.25;
    if (weights.sprinter) weights.sprinter *= 1.25;
  }
  const aliveSpecials = run.enemies.filter(enemy => enemy.hp > 0 && specials.includes(enemy.type)).length;
  if (aliveSpecials >= (entry.specials || 0)) for (const type of specials) delete weights[type];
  return weights;
}

function pickMix(entry) {
  const weights = mixWeights(entry);
  const types = Object.keys(weights);
  if (!types.length) return null;
  let cursor = roll() * types.reduce((sum, type) => sum + weights[type], 0);
  for (const type of types) {
    cursor -= weights[type];
    if (cursor <= 0) return type;
  }
  return types.at(-1);
}

function spawnPoint(entry, radius) {
  const room = jungleRoom();
  if (room) {
    const entries = room.entryGroups.slice(0,entry.edges).flat();
    const offset = Math.floor(roll()*entries.length);
    for (let i=0; i<entries.length; i++) {
      const [x,y] = entries[(offset+i)%entries.length];
      const point = {x:x+(roll()-.5)*22,y:y+(roll()-.5)*18};
      if (livingOps().every(op => distance(point,op.p) >= 150) &&
          !obstacles.some(box => overlaps(point.x,point.y,radius+8,box))) return point;
    }
    return null;
  }
  if (entry.interior && roll() < entry.interior) {
    for (let attempt = 0; attempt < 8; attempt++) {
      const point = {x: 90 + roll() * (W - 180), y: 90 + roll() * (H - 180)};
      const clear = livingOps().every(op => distance(point, op.p) >= 220) && !obstacles.some(box => overlaps(point.x, point.y, radius, box));
      if (clear) return point;
    }
  }
  const edges = Math.max(1, Math.min(4, entry.edges || 1));
  const shift = (run.wave - 1) % 4;
  const side = (shift + Math.floor(roll() * edges)) % 4;
  const horizontal = side < 2;
  const margin = 46;
  const along = margin + roll() * ((horizontal ? W : H) - margin * 2);
  const point = {
    x: horizontal ? along : side === 2 ? margin : W - margin,
    y: horizontal ? side === 0 ? margin : H - margin : along
  };
  if (livingOps().some(op => distance(point, op.p) < 150) || obstacles.some(box => overlaps(point.x, point.y, radius + 8, box))) return null;
  return point;
}

function directorSpawn(forced, freePoint, authoredPoint, variant) {
  const entry = DFWaves.wave(run.wave);
  const rolled = forced || ((run.budgetStart - run.budget) >= run.budgetStart * .5 && run.guaranteed.length ? run.guaranteed.shift() : pickMix(entry));
  const hunt=!forced && scheduledHunt();
  const sailor=!forced && !hunt && !run.openingActive && run.wave===rivalRules.sailorWave && !run.sailorCalled;
  const type=hunt ? hunt.rival.type : sailor?'sailor':rolled;
  if (!type || !enemyStats[type]) return false;
  const cost = DFWaves.costOf(rolled, guests);
  if (!forced && !hunt && cost > run.budget + .001) { run.budget = 0; return false; }
  const point = authoredPoint ? {x:authoredPoint[0],y:authoredPoint[1]} :
    spawnPoint(entry, enemyStats[type].r) || (freePoint ? entryPoint(enemyStats[type].r) : null);
  if (!point) return false;
  if(hunt){
    const rng=run.rng;
    try{
      run.rng=makeRng(hunt.seed);
      const anchor=spawnPoint(entry,enemyStats[type].r) || point;
      addEnemy(type,anchor.x,anchor.y,false,{rivalBase:true});
    }finally{run.rng=rng;}
  }else addEnemy(type, point.x, point.y,false,variant);
  if(type==='sailor')run.sailorCalled=true;
  if(type==='phantom')run.phantomCalled=true;
  if (!forced || guests.includes(type)) run.budget = Math.max(0, run.budget - cost);
  return true;
}

function maybeBoss() {
  const entry = DFWaves.wave(run.wave);
  if (run.openingActive || !entry.boss || run.bossStarted) return;
  const spent = run.budgetStart - run.budget;
  if (spent >= run.budgetStart * (entry.boss.arriveAt ?? .4) || run.budget <= 0) startBoss();
}

function spawnEnemy() {
  const entry = DFWaves.wave(run.wave);
  const alive = run.enemies.filter(enemy => enemy.hp > 0).length;
  if (run.budget > 0 && alive < run.maxAlive && run.spawnWarning &&
      livingOps().every(op=>distance(op.p,run.spawnWarning)>=100)) {
    directorSpawn(null,false,[run.spawnWarning.x,run.spawnWarning.y]);
  }
  run.spawnWarning = null;
  maybeBoss();
  syncLeft();
}

function forcedElite() {
  if (globalThis.DF_ELITE && DFWaves.elites[globalThis.DF_ELITE]) return globalThis.DF_ELITE;
  if (globalThis.DF_HEADLESS) return null;
  const key = run.practiceParams?.get('elite');
  return key && DFWaves.elites[key] ? key : null;
}

function addEnemy(type,x,y,splitChild = false,variant) {
  const stats = enemyStats[type];
  const scaling = DFWaves.scaling;
  const entry = DFWaves.wave(run.wave);
  const boss = bosses.includes(type);
  const bossSpec = boss ? entry.boss : null;
  const growth = boss ? scaling.bossHpPerWave : scaling.hpPerWave;
  const named=variant?.rivalBase || (boss && run.rivalHunt?.rival.type===type && run.rivalHunt.wave===run.wave);
  const eliteKey = boss || splitChild || named ? null : (forcedElite() || variant?.elite || ((!run.openingActive && entry.eliteChance && entry.eliteTypes.length && roll() < entry.eliteChance) ? entry.eliteTypes[Math.floor(roll() * entry.eliteTypes.length)] : null));
  const elite = eliteKey ? DFWaves.elites[eliteKey] : null;
  const chance = frenziedChance(run.wave);
  const isFrenzied = !named && (!!run.practiceParams?.has('frenzied') || !!variant?.frenzied || (!run.openingActive && chance > 0 && roll() < chance));
  const power = 1 + scaling.powerCoupling * (run.damage / scaling.baseDamage - 1);
  let hp = stats.hp * scaling.difficulty * (1 + growth * (run.wave - 1)) * power * (elite?.hpMult || 1);
  if (bossSpec?.hpMult) hp *= bossSpec.hpMult;
  const act = DFWaves.act(run.wave).id;
  const damage = stats.damage * scaling.difficulty * scaling.damagePerAct[act - 1];
  const speed = (stats.speed + Math.min(scaling.speedCap, run.wave * scaling.speedPerWave)) * (elite?.speedMult || 1);
  const guest = guests.includes(type);
  run.enemies.push({...stats, damage, x, y, type, hp, maxHp: hp, angle: 0, hit: 0, windup: 0, charge: 0,
    frenzied:isFrenzied, speed:speed * (isFrenzied ? frenzied.speedMultiplier : 1), cooldown: .6 + roll(),
    female: !guest && !boss && roll() < .45,
    steer: roll() < .5 ? 1 : -1, phase: roll() * TAU,
    elite: eliteKey || null, splitChild: !!splitChild, regenDelay: 0, shieldFront: !!elite?.frontShield,
    bossPhase: 0, enraged: false, pattern: bossSpec?.phases?.[0]?.pattern || (boss ? stats.pattern || type : null),
    bulletTaken: elite?.bulletTaken ?? 1, explosiveTaken: elite?.explosiveTaken ?? 1});
  const enemy = run.enemies.at(-1);
  if(type==='warden'){enemy.plates=roleRules.plateCount;enemy.chipped=0;}
  if(type==='pumpkin') enemy.headHits=0;
  setupEncounter(enemy);
  enemyArrivalSound(enemy);
  if(boss){enemy.actorId=++run.encounterSerial;enemy.pattern=bossSheets[type]?.moves?.[0] || enemy.pattern;}
  enemy.actorId ??= ++run.encounterSerial;
  if (globalThis.DFOverhaul) DFOverhaul.scaleEnemy(enemy, run);
  if(named || type==='packRaptor' || type==='phantom')markHuntedEnemy(enemy);
  if (run.wave === 1) {
    enemy.speed *= entry.speedMult;
    enemy.damage *= entry.damageMult;
  }
}

function entryPoint(radius, awayFrom) {
  const bounds = globalThis.DFOverhaul ? DFOverhaul.bounds(run, W, H) : {w: W, h: H};
  const options = [{x:bounds.w/2,y:66},{x:bounds.w/2,y:bounds.h-57},{x:58,y:bounds.h/2},{x:bounds.w-58,y:bounds.h/2}];
  const near = point => {
    const alive = livingOps();
    return alive.length ? Math.min(...alive.map(op => distance(point, op.p))) : distance(point, run.p);
  };
  const clear = options.filter(point=>!obstacles.some(box=>overlaps(point.x,point.y,radius,box)))
    .sort((a,b)=>near(b)-near(a));
  return (awayFrom && clear.find(point=>distance(point,awayFrom)>=130)) || clear[0];
}

function startBoss() {
  const spec = DFWaves.wave(run.wave).boss;
  if (!spec) return;
  run.bossStarted = true;
  run.acid.length = 0;
  const spawnAt = (type,awayFrom) => {
    const entry = jungleRoom()?.bossEntry;
    const gate = entry && livingOps().every(op => distance({x:entry[0],y:entry[1]},op.p) >= 160)
      ? {x:entry[0],y:entry[1]} : entryPoint(enemyStats[type].r,awayFrom);
    addEnemy(type, gate.x, gate.y);
    return gate;
  };
  if(spec.type==='gatekeeper'){
    const gap=bossRules.fernSpacing;
    for(const [dx,dy] of [[0,0],[-1,0],[1,0],[-1,-2],[1,-2],[0,-3]]){
      const fern={x:run.p.x+dx*gap,y:run.p.y+dy*gap};
      if(openRolePoint(fern,8))run.bossFerns.push(fern);
    }
  }
  const primary = spawnAt(spec.type);
  if (spec.partner) spawnAt(spec.partner,primary);
  for (const op of livingOps()) op.p.hp = Math.min(op.p.max, op.p.hp + 25);
  addReserve(run,42);
  reactOnRadio(spec.type === 'gatekeeper' ? 'gatekeeper' : 'boss');
  tone(65,30,1.1,.15,'sawtooth');
}

function nextUnlock(includeHeavy) {
  const names = includeHeavy
    ? ['Rivet SMG','Breach shotgun','Scout rifle','Arc carbine','Bazooka','Grenade launcher','Cat bomb catapult']
    : ['Rivet SMG','Breach shotgun','Scout rifle','Arc carbine'];
  return names.find(name => !run.owned.has(name)) || null;
}

function weaponReward() {
  const openingBoss = run.wave === 5;
  const name = nextUnlock(run.wave >= 10) || (openingBoss ? run.weapon : null);
  if (!name) { salvage(); return; }
  const ammo = {'Service pistol':36,'Rivet SMG':84,'Breach shotgun':24,'Scout rifle':32,'Arc carbine':90,'Bazooka':8,'Grenade launcher':12,'Cat bomb catapult':10}[name];
  run.rewardWeapon = name;
  run.rewardAmmo = ammo ?? Math.max(12,3*run.mag);
  const detail = shop.find(item => item.name === name)?.detail || 'A new weapon for the next act.';
  if (openingBoss) {
    run.pendingBoss = true;
    DFOverhaul.saveCheckpoint(run,record);
    showGatekeeperClear();
  } else screen('reward','BOSS DOWN · +1 core',`${name} unlocked`, detail, 'Equip and visit outpost');
  tone(225,530,.5,.08);
}

function tierReward() {
  run.tiers = run.tiers || {};
  const names = [...run.owned].filter(name=>!DFCharacters.guns[name]).slice(0,3);
  run.offers = names.map(name => [`${name} tier`, `Raise ${name} one tier`, runState => {
    runState.tiers = runState.tiers || {};
    runState.tiers[name] = Math.min(2, (runState.tiers[name] || 0) + 1);
  }]);
  screen('upgrade', 'BOSS DOWN · +1 core', 'Pick a tier', 'One weapon comes back stronger.');
  tone(225,530,.5,.08);
}

function victory() {
  grantContracts();
  record.career.wins = (record.career.wins || 0) + 1;
  record.best = Math.max(record.best, run.wave);
  record.total += run.kills;
  const score = saveRunResult();
  saveRecord();
  screen('victory','RELAY RESTORED','Relay restored',`Cleared all ${DFWaves.total} waves · ${run.kills} kills · ${score.toLocaleString()} score · Wins ${record.career.wins}`, 'Begin another run');
  tone(180,520,.8,.08,'triangle');
}

function bladeName(id) {
  return DFArmory.melee.find(item=>item.id===id)?.name || id;
}

const gunRoles = ['sidearm','primary','heavy'];
function gunRole(name) {
  return DFCharacters.guns[name]?.slot || DFArmory.guns.find(gun=>gun.id===name)?.slot;
}
function equippedGuns(state) {
  return gunRoles.map(role=>state.loadout?.[role]).filter(Boolean);
}
function setLoadout(state,preferred = {}) {
  state.owned.add('Service pistol');
  const fallback = state.weapon;
  state.loadout = Object.fromEntries(gunRoles.map(role=>{
    const valid = name=>state.owned.has(name) && Object.hasOwn(weapons,name) && gunRole(name)===role;
    if (role !== 'sidearm' && preferred[role] === null && gunRole(fallback) !== role) return [role,null];
    return [role,[preferred[role],fallback,...state.owned].find(valid) ?? null];
  }));
  const name = equippedGuns(state).includes(fallback) ? fallback : state.loadout.sidearm;
  state.weapon = name;
  state.mag = 12 + weapons[name].extraMag + (state.magBonus || 0);
  for (const op of state.squad) op.ammo = Math.min(op.ammo,state.mag);
  state.ammo = state.squad[0].ammo;
}

function slotWeapon(name) {
  const role = gunRole(name);
  if (!role || !weapons[name] || !run.owned.has(name)) return;
  run.loadout[role] = name;
  equipWeapon(name);
}
function equipWeapon(name) {
  if (!run || !equippedGuns(run).includes(name) || run.weapon === name) return;
  const previous = run.weapon;
  run.mag += weapons[name].extraMag - weapons[previous].extraMag;
  for (const op of run.squad) {
    op.magazines.set(previous, op.ammo);
    if (op.magazines.has(name)) op.ammo = Math.min(run.mag,op.magazines.get(name));
    else {
      op.ammo = 0;
      fillMagazine(op,name);
    }
    op.slingCharge=0;
    op.reload = op.burst = 0;
  }
  for(const op of run.squad){
    stopWeaponLoop(op);
    for(const key of ['reload-','cock-'])deliverSound({kind:'stop',key:key+op.slot});
    sampleSound(DFAudio.weapons[name]?.equip,op.p);
  }
  run.weapon = name;
  run.ammo = run.squad[0].ammo;
  run.reload = run.burst = 0;
  updateHud();
}

function useItem(key) {
  const item = consumables[key];
  if (mode !== 'play' || !run.stock[key] || !item.available(run)) return;
  run.stock[key]--;
  item.use(run);
  updateHud();
  tone(350,610,.16,.05);
}

function renderLoadout() {
  const belt = $('belt');
  belt.replaceChildren();
  for (const [i,role] of gunRoles.entries()) {
    const name = run.loadout?.[role];
    if (!name) continue;
    const button = document.createElement('button');
    paintEquipmentIcon(button,name,String(i+1));
    button.setAttribute('aria-label',`${i+1} ${role}: ${name}`);
    button.dataset.weapon = name;
    button.disabled = DFNet.role==='guest';
    button.setAttribute('aria-keyshortcuts',String(i+1));
    button.onclick = () => { if (mode === 'play') { equipWeapon(name); canvas.focus({preventScroll:true}); } };
    belt.append(button);
  }
}

function equipCarbine() {
  run.rewardWeapon = 'Arc carbine';
  run.rewardAmmo = 90;
  equipReward();
}

function equipReward() {
  claimRunWeaponReward();
  openOutpost();
}

function claimRunWeaponReward(equip = true) {
  if (run?.rewardWeapon) {
    const name = run.rewardWeapon;
    run.owned.add(name);
    addReserve(run,run.rewardAmmo || 0);
    if (run.wave === 5) run.jungleBossReward = name;
    if (equip) slotWeapon(name);
    run.rewardWeapon = null;
    run.rewardAmmo = 0;
    rewardSound('success');
  }
}

function coverEntry(from,to,box){
  let entry=0,exit=1;
  for(const [axis,size] of [['x','w'],['y','h']]){
    const delta=to[axis]-from[axis],low=box[axis]-2,high=box[axis]+box[size]+2;
    if(!delta){
      if(from[axis]<low || from[axis]>high)return Infinity;
      continue;
    }
    const a=(low-from[axis])/delta,b=(high-from[axis])/delta;
    entry=Math.max(entry,Math.min(a,b));exit=Math.min(exit,Math.max(a,b));
    if(entry>exit)return Infinity;
  }
  return entry;
}

function clearShot(from,to){
  return !obstacles.some(box=>coverEntry(from,to,box)!==Infinity);
}

function selectTarget(op = run.squad[0]) {
  let target = null;
  let best = Infinity;
  const melee = !hasUnlimitedReserve() && op.ammo + run.reserve === 0;
  const limit = melee ? 52 : weapons[run.weapon].range;
  for (const enemy of run.enemies) {
    if(enemy.away>0)continue;
    const gap = distance(op.p, enemy);
    const score = gap - (enemy === op.target ? 32 : 0);
    if (enemy.hp > 0 && !isCloaked(enemy) && (melee ? gap < limit : gap <= limit) && score < best && (weapons[run.weapon].throw || clearShot(op.p,enemy))) {
      target = enemy;
      best = score;
    }
  }
  op.target = target;
  if (op.slot === 0) run.target = target;
  return target;
}

function isCloaked(enemy) {
  if (enemy.type !== 'shade' || enemy.hit || enemy.windup || enemy.recovery>0) return false;
  const quarry = nearestOp(enemy);
  const lamp = [1,1.4,1.5,1.6][run.cards?.nightlight] || 1;
  if (lamp > 1 && quarry) {
    const angle = Math.atan2(enemy.y-quarry.p.y,enemy.x-quarry.p.x);
    if (Math.cos(angle-quarry.p.angle) >= Math.cos(.42) && distance(enemy,quarry.p) < 420*lamp &&
        clearShot(quarry.p,enemy)) return false;
  }
  return quarry && distance(enemy,quarry.p)>105 &&
    Math.sin(run.elapsed*2.7+enemy.phase)<.72;
}

function chainBullet(from, bullet) {
  const seen = new Set([from]);
  for (let i=0;i<bullet.chain;i++) {
    const next=run.enemies.filter(e=>e.hp>0 && !seen.has(e) && distance(e,from)<tuning.jumpRange)
      .sort((a,b)=>distance(a,from)-distance(b,from))[0];
    if (!next) break;
    hurtEnemy(next,bullet.damage*(bullet.chainDamage || .5)*(next.bulletTaken || 1),bullet.trigger);
    next.stun=Math.max(next.stun||0,bullet.jumpStun||0);
    next.hit=.11;markHole(next);
    (run.arcs ||= []).push({x:from.x,y:from.y,toX:next.x,toY:next.y,life:.16});
    seen.add(next);from=next;
  }
  bullet.chained = true;
}

function detonate(blast) {
  run.blastRings.push({x: blast.x, y: blast.y, life: .36});
  for (const enemy of run.enemies) {
    if (enemy.hp <= 0 || (enemy.elite === 'volatile' && blast.source==='Volatile enemy blast') || distance(blast, enemy) > blast.radius) continue;
    if(blast.ignite)igniteBody(enemy);
    roleBlast(enemy,blast.damage);
    enemy.hp -= blast.damage * (enemy.explosiveTaken || 1);
    enemy.hit = .14;
    if (distance(blast, enemy) < blast.radius * .55) flay(enemy);
  }
  for (const op of livingOps()) {
    if (distance(blast, op.p) < blast.radius) damagePlayer(blast.damage*.6,op,blast.source || 'explosion',blast);
  }
  for (const barrel of run.barrels) {
    if (!barrel.spent && distance(blast, barrel) < blast.radius) explodeBarrel(barrel,blast.killer);
  }
  sampleSound('grenade',blast);
}

function advanceBoss(enemy) {
  const spec = DFWaves.wave(run.wave).boss;
  if (!spec || enemy.bossPhase == null) return;
  if(bossSheets[enemy.type]?.moves){
    const next=bossGate(enemy);
    if(next>enemy.bossPhase)bossPhaseChange(enemy,next);
    return;
  }
  const ratio = enemy.hp / enemy.maxHp;
  if (spec.phases) {
    const phase=bossGate(enemy);
    if (phase > enemy.bossPhase) {
      enemy.charge=enemy.windup=0;enemy.recovery=bossRules.recovery;enemy.nextCharge=false;
      enemy.bossPhase = phase;
      enemy.pattern = spec.phases[phase].pattern;
      enemy.enrage = spec.phases[phase].enrage || 1;
      telegraphBoss(enemy, spec.phases[phase].pattern);
      const escort = bossRules.broadcastEscort[phase];
      run.budget += escort;
      const summon = (run.wave === DFWaves.total && spec.phases[phase].firstCycleSummon) || spec.phases[phase].summon;
      if (summon) {
        for (let i = 0; i < 3; i++) directorSpawn(summon,true);
      }
    }
    return;
  }
  if (!enemy.enraged && ratio < .5) {
    enemy.enraged = true;
    telegraphBoss(enemy, enemy.type);
    const burst = Math.min(run.budget, 8);
    run.budget += burst ? 0 : 6;
    if (run.budget < 6) run.budget += 6;
  }
}

function telegraphBoss(enemy, pattern) {
  enemy.flashPhase = .6;
  tone(90, 40, .4, .1, 'sawtooth');
  emit('hud');
  enemy.pattern = pattern;
}

function shieldBlocks(enemy, bullet) {
  if ((!enemy.shieldFront && (enemy.type !== 'guard' || enemy.shieldGone)) || enemy.stun) return false;
  const incoming = Math.atan2(-bullet.dy,-bullet.dx);
  return Math.cos(incoming-enemy.angle)>.36;
}

const combatCueLife = {ward:.6,hit:.24, kill:.5, block:.32, dodge:.42, slash:.18, execute:.6};

function combatCue(kind, point, angle = 0) {
  const cues = run.combatCues ??= [];
  const {x,y} = point;
  if (cues.some(cue => cue.kind === kind && distance(cue, point) < 10 && cue.life > combatCueLife[kind] * .67)) return;
  cues.push({kind,x,y,r:point.r || 15,angle,arc:point.arc,color:point.color,amount:point.amount,life:combatCueLife[kind]});
  if (cues.length > 32) cues.shift();
}

function damagePlayer(damage, op = run.squad?.[0], source = 'arena hazard', threat = op?.p, continuous = false) {
  if (run.god || !op || op.dead || op.p.hp <= 0 || damage <= 0 || op.powers.shield) return;
  const attacker=creditedKiller(threat);
  if(attacker?.rivalId && attacker.rivalId===run.rivalHunt?.rival.id)damage*=1+rivalRules.damagePerLevel*run.rivalHunt.rival.level;
  if (op.invuln) {
    if (op.dodgeWindow > 0 && !op.priorProtection && !op.dodgeConfirmed) {
      op.dodgeConfirmed = true;
      combatCue('dodge', op.p);
    }
    return;
  }
  if (globalThis.DFOverhaul) {
    damage = DFOverhaul.incoming(damage,run,op,run.enemies.includes(threat));
    if (!continuous) DFOverhaul.onHurt(run);
  }
  if (damage <= 0) return;
  const p = op.p;
  const absorbed = Math.min(run.armor,damage);
  const hpBefore = p.hp;
  run.armor -= absorbed;
  p.hp = Math.max(0,p.hp-damage+absorbed);
  if (p.hp === 0 && run.wave === 1 && !run.daily && !run.practice && run.squad.length === 1 &&
      !sessionSave.careerMenuUnlocked && !sessionSave.firstDeathSeen && !sessionSave.relayRescued) {
    p.hp = 1;
    op.invuln = Math.max(4,21-run.elapsed);
    sessionSave.relayRescued = true;
    if (!globalThis.DF_HEADLESS) DFSessionStore.update(profileStorage,sessionSave,DFSessionStore.latest(profileStorage,sessionSave));
    run.perkNotice = 'RELAY · Not yet. Move.';
    run.perkTime = 4;
  }
  trackCombat('taken',absorbed+hpBefore-p.hp);
  if (!continuous) {
    op.invuln = Math.max(op.invuln || 0,.68);
    if (op.slot === 0) run.invuln = op.invuln;
    burst(p.x,p.y,enemySignals.blood,12);
    tone(73,35,.2,.13,'square');
  }
  if (p.hp > 0) return;
  if(threat?.streamUntil>run.elapsed)source+=' (boosted by The Influencer)';
  if(threat?.passenger)source+=' (Clown Car passenger)';
  op.killer=attacker;
  op.lastHit = source;
  op.lastThreat = {x:threat.x,y:threat.y,r:threat.r ?? 15};
  if (!livingOps().length) { run.killer=op.killer;run.lastHit = source; run.finalThreat = op.lastThreat; die(); }
  else op.down = 10;
}

function endCharge(enemy) {
  enemy.charge = 0;
  if(enemy.type==='broadcast'){enemy.recovery=bossRules.recovery;return;}
  if(enemyRoles[enemy.type]?.recovery){
    enemy.recovery=enemyRoles[enemy.type].recovery;
    return;
  }
  if (enemy.type !== 'gatekeeper' || run.wave !== 5) return;
  enemy.recovery = DFWaves.wave(run.wave).boss.chargeRecovery;
  enemy.cooldown = Math.max(enemy.cooldown,enemy.recovery);
}

function enemyAttack(enemy, gap, direct, dt) {
  enemy.cooldown = Math.max(0,enemy.cooldown-dt);
  if (enemy.recovery > 0) {
    enemy.recovery = Math.max(0,enemy.recovery-dt);
    return;
  }
  if (enemy.charge > 0) {
    enemy.charge -= dt;
    if (enemy.charge <= 0) endCharge(enemy);
    return;
  }
  const pattern = enemy.pattern || enemy.type;
  const boss = pattern === 'gatekeeper';
  const electric = enemy.type === 'volt';
  const choir = pattern === 'choir';
  const radial = enemy.type === 'inlaw' || enemy.type === 'carol' || choir;
  const cone = enemy.type === 'wake';
  const ranged = electric || radial || cone || enemy.type === 'spitter' || (boss && !enemy.nextCharge);
  const lunge = enemy.lunge;
  const charges = (lunge && enemy.armsLost!==2) || (enemy.type === 'heavy' && enemy.armsLost!==2) || enemy.type === 'warden' || enemy.type === 'squirrel' || enemy.type === 'saint' || pattern === 'ram' || boss;
  const attackRange = lunge?.range ?? {choir:395,ram:410,inlaw:182,carol:182}[enemy.type] ??
    (boss ? (ranged ? 382 : 275) : ranged ? 320 : 235);
  if (enemy.windup) {
    enemy.windup = Math.max(0,enemy.windup-dt);
    if (enemy.windup) return;
    const rushed = enemy.enraged || (enemy.enrage || 1) > 1;
    enemy.cooldown = lunge?.cooldown ?? (boss ? (rushed ? .85 : 1.35) : electric ? 1.35 : choir ? 1.65 : pattern === 'ram' ? 1.25 : ranged ? 2.5 : 3.4) * (rushed && (choir || pattern === 'ram') ? .7 : 1) / (enemy.enrage || 1);
    if (boss) enemy.nextCharge = !enemy.nextCharge;
    if(enemy.type==='broadcast' && ranged)enemy.recovery=bossRules.recovery;
    if (ranged) {
      const {x,y,attackAngle} = enemy;
      const source = enemy.type === 'gatekeeper' ? 'Burning Bush shock bolt' : enemy.type==='broadcast'?'The Broadcast '+bossSheets.broadcast.beats[enemy.bossPhase]+' bolt':
        enemy.type === 'spitter' ? 'Spitter acid bolt' : `${enemyNames[enemy.type] || enemy.type} projectile`;
      for (const offset of radial ? Array.from({length:choir ? 14 : 8},(_,i)=>i*TAU/(choir ? 14 : 8)) : boss ? [-.38,-.19,0,.19,.38] : cone ? [-.22,0,.22] : [0]) {
        const angle = attackAngle + offset;
        const speed = electric ? 385 : radial ? (choir ? 240 : 175) : boss ? 315 : 245;
        const actMult = DFWaves.scaling.damagePerAct[DFWaves.act(run.wave).id - 1];
        run.acid.push({killer:threatOwner(enemy),x,y,dx:Math.cos(angle)*speed,dy:Math.sin(angle)*speed,life:radial && !choir ? 1.17 : 1.7,boss:boss||choir,electric,radial,source,damage:(boss||choir ? 18 : electric ? 13 : radial ? 16 : 14)*difficulty*actMult*(guests.includes(enemy.type) ? 1.2 : 1)});
      }
      tone(180,95,.25,.045,'sawtooth');
    } else enemy.charge = lunge?.seconds ?? (pattern === 'ram' ? .76 : boss ? .58 : .43);
  } else if (!enemy.cooldown && (ranged || charges) && gap < attackRange &&
      (radial || enemy.lunge || gap > 55) && clearShot(enemy,nearestOp(enemy)?.p || run.p)) {
    enemy.attackAngle = direct;
    enemy.windup = lunge?.windup ?? (electric ? roleRules.sparkWindup : radial ? .78 : ranged ? .56 : .68);
    enemyWarningSound(enemy,enemy.windup);
  }
}

function heatSpec() {
  return run?.cards?.abr ? globalThis.DFArmory?.heat?.weapons?.[run.weapon] : null;
}

function shoot(op, target) {
  if (!op || op.fire || op.p.hp <= 0) return;
  if (run.overload?.name==='Last stand') {op.reload=0;op.ammo=run.mag;}
  if (op.reload) return;
  if (weapons[run.weapon].style==='bone' && run.bullets.some(b=>b.bone && b.owner===op.slot && b.life>0)) return;
  const heated = heatSpec();
  if (heated && run.heatLock > 0) return;
  if (heated && (run.reserve || 0) <= 0 && op.ammo <= 0) {
    reactOnRadio('ammo');
    op.fire = .25;
    return;
  }
  if (!op.ammo && !heated) {
    reload(op);
    if (!hasUnlimitedReserve() && !run.reserve) {
      reactOnRadio('ammo');
      op.fire = .25;
      const p = op.p;
      for (const enemy of run.enemies) {
        if (distance(p, enemy) < 52) {
          hurtEnemy(enemy,13);
          enemy.hit = .12;
          burst(enemy.x, enemy.y, enemySignals.blood, 4);
        }
      }
      tone(100, 59, .09, .07, 'square');
    }
    return;
  }
  const p = op.p;
  const weapon = weapons[run.weapon];
  const a = p.angle + (roll() - .5) * (weapon.accuracy ?? .045);
  const x = p.x + Math.cos(a) * 8;
  const y = p.y + Math.sin(a) * 8;
  op.shots = (op.shots || 0) + 1;
  trackCombat('shots');
  const signature=DFCharacters.guns[run.weapon];
  const traits=signature ? treeWeaponSpec(op,weapon) : {};
  const trigger = {hit:false,owner:op.slot,closer:!!traits.closer};
  trigger.ambush=op.hidden?3:1;
  trigger.feedback=run.overload?.name==='Feedback' ? (trained('long-feedback')?2:1) : 0;
  if (!weapon.trait?.quiet) {
    run.noise=.55*(trained('soft-soles')?tuning.noise:1);
    run.noiseAt={x:p.x,y:p.y};
  }
  op.hidden=false;op.still=0;
  run.triggerSerial = (run.triggerSerial || 0)+1;
  const spread=traits.slug ? [0] : traits.bone && trained('two-bones') ? [-tuning.boneAngle,tuning.boneAngle] : weapon.spread || [0];
  if (weapon.throw) launchThrowable(weapon.throw,target,.44,p,trigger);
  else for (const offset of spread) {
    const angle = a + offset;
    const speed = weapon.speed ?? 810;
    const bonus = signature ? 0 : DF.masteryBonus(record.career, run.weapon);
    const tier = signature ? 0 : run.tiers?.[run.weapon] || 0;
    const trait = weapon.trait || {};
    run.bullets.push({x,y,dx:Math.cos(angle)*speed,dy:Math.sin(angle)*speed,
      life:traits.bone?3600:(weapon.range+25)/speed,damage:(Math.round(run.damage*weapon.damage*(1+tier*.2))+bonus)*
        (traits.slug?4:1)*(traits.bone && trained('big-bone')?tuning.boneDamage:1),color:weapon.color,impact:weapon.impact,
      pierce:(trait.pierce || 0) + (trait.pierce ? tier : 0), ignoresShield:!!trait.ignoresShield,
      shred:trait.shred ? trait.shred + tier*.02 : 0, shredCap:(trait.shredCap || 1.4) + tier*.1,
      knockback:trait.knockback || 0, stagger:trait.stagger ? trait.stagger + tier*.05 : 0, staggerAt:trait.staggerAt || 0,
      chain: trait.chain && (!weapon.burst || op.burst === 2) ? trait.chain + tier : 0,
      chainDamage:(trait.chainDamage || .5) + tier*.1, shot:run.triggerSerial, trigger, quiet:!!trait.quiet, style: weapon.style || 'slug',owner:op.slot,...traits,turn:offset<0?-1:1});
    const bullet=run.bullets.at(-1);
    if (trigger.feedback) bullet.chain=Math.max(1,bullet.chain||0)+trigger.feedback-1;
  }
  weaponShotSound(op,weapon);
  if (weapon.style==='bone' || run.overload?.name==='Last stand') {
    op.ammo=run.mag;
  } else if (heated) {
    if (run.reserve > 0) run.reserve--;
    else op.ammo--;
    const rank = [1, .85, .7][run.cards.abr] || 1;
    run.heat = (run.heat || 0) + heated.perShot * rank;
    if (run.heat >= DFArmory.heat.cap) {
      run.heat = DFArmory.heat.cap;
      run.heatLock = DFArmory.heat.lockout;
    }
  } else {
    op.ammo--;
    if (op.slot === 0) run.ammo = op.ammo;
    if (!op.ammo) reload(op);
  }
  if (op.slot === 0) run.ammo = op.ammo;
  if (weapon.burst) {
    op.burst = (op.burst + 1) % 3;
    op.fire = op.burst ? .067 : Math.max(run.fireDelay, .15);
  } else op.fire = Math.max(.1,run.fireDelay*weapon.delay);
  if (run.overload?.name==='Last stand') op.fire*=.5;
  if (op.powers.frenzy) op.fire *= .58;
  op.flash = .07;
  if (op.slot === 0) run.flash = op.flash;
  burst(x,y,'#ffc283',4);
  const audioSpec=DFAudio.weapons[run.weapon] || DFAudio.fallback;
  if(!audioSpec.casing || audioSpec.reloadCasing || weapon.impact || weapon.throw)return;
  const shellAngle = p.angle + Math.PI*.58;
  run.particles.push({x,y,dx:Math.cos(shellAngle)*85,dy:Math.sin(shellAngle)*85,life:.39,color:'#e3bd5b',casing:true});
}

function burst(x, y, color, count) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * TAU;
    const speed = 20 + Math.random() * 150;
    run.particles.push({x,y,dx:Math.cos(angle)*speed,dy:Math.sin(angle)*speed,life:.2+Math.random()*.35,color});
  }
}

const upgrades = [
  ['Hot load', '+8 damage per shot', r => r.damage += 8],
  ['Quick hands', 'Reload 18% faster', r => r.reloadSpeed = Math.max(.28, r.reloadSpeed * .82)],
  ['Field dressing', '+15 max HP and heal 35 HP', r => { for (const op of r.squad) { op.p.max += 15; op.p.hp = Math.min(op.p.max, op.p.hp + 35);} }],
  ['Extended magazine', '+4 magazine capacity and 22 rounds', r => {r.magBonus = (r.magBonus || 0) + 4; r.mag += 4; addReserve(r,22);}],
  ['Trigger spring', 'Fire 13% faster', r => r.fireDelay = Math.max(.065, r.fireDelay * .87)],
  ['Light kit', '+18 movement speed', r => { for (const op of r.squad) op.p.speed += 18; }],
  ['Supply cache', '+60 rounds and heal 15 HP', r => {addReserve(r,60); r.p.hp = Math.min(r.p.max, r.p.hp + 15);}]
];

function salvage() {
  const pool = [...upgrades];
  run.offers = [];
  for (let i = 0; i < 3; i++) run.offers.push(pool.splice(Math.floor(roll() * pool.length), 1)[0]);
  screen('upgrade', `WAVE ${run.wave} CLEARED`, 'Scavenge', 'Take one upgrade before the next wave.');
  tone(130, 310, .35, .055);
}

function mountOffers() {
  if (!run?.offers || globalThis.DF_HEADLESS) return;
  $('choices').replaceChildren();
  run.offers.forEach(([name, description, apply], i) => {
    const button = document.createElement('button');
    const title = document.createElement('strong');
    const detail = document.createElement('small');
    title.textContent = `${i + 1} · ${name}`;
    button.setAttribute('aria-keyshortcuts', String(i + 1));
    detail.textContent = description;
    button.append(title, detail);
    button.onclick = () => {
      apply(run);
      if (run.cycleBreak && globalThis.DFOverhaul) DFOverhaul.afterDistortion(run, record);
      openOutpost();
    };
    $('choices').append(button);
  });
  $('choices').firstElementChild?.focus({preventScroll:true});
}

const shop = [
  {name:'Medic bundle',detail:'Two medkits for this run',cost:36,item:'z',qty:2,clipboard:true},
  ...DFArmory.guns.filter(item=>item.market).map(item=>({name:item.id,weapon:true,...item.market})),
  ...DFArmory.melee.filter(item=>item.market).map(item=>({name:item.id,blade:true,detail:item.trait,...item.market})),
  {name:'Ammo pack', detail:`+${DFArmory.ammo.pack} reserve rounds · C to use`, cost:18, item:'c'},
  {name:'Field medkit', detail:'Restores up to 40 HP · Z to use', cost:22, item:'z'},
  {name:'Armor plate', detail:'+30 armor, up to 60 · X to use', cost:28, item:'x'},
  {name:'Grenade',detail:'Blast a group · pack of 2',cost:16,throwable:'grenade'},
  {name:'Molotov cocktail',detail:'Leave a patch of fire · pack of 2',cost:19,throwable:'molotov'},
  {name:'Brick',detail:'Stagger a nearby enemy · pack of 2',cost:9,throwable:'brick'},
  {name:'Poop',detail:'Leave a slowing stink cloud · pack of 2',cost:11,throwable:'stink'}
];

function currentFieldOffer(item) {
  const {name,weapon,blade,merchant,blueprint,wave=0,cost} = item;
  const clearedWave = run.wave-Number(!!run.pendingFight);
  const owned = weapon ? run.owned.has(name) : blade && run.meleeOwned.includes(name);
  const equipped = owned && (weapon ? run.weapon : run.meleeId) === name;
  const base = name === 'Rivet SMG' && clearedWave === 1 ? 30 : cost;
  const price = owned ? 0 : Math.max(1,Math.round(base*(run.shopSale || 1)*(trained('company-card')?tuning.discount:1)));
  const depth = Math.max(1,wave);
  const atMerchant = run.shopSale < 1;
  let lock = '';
  if (equipped) lock = 'Already equipped';
  else if (!owned && clearedWave < wave) lock = `Available after wave ${depth}`;
  else if (!owned && merchant && !atMerchant) lock = 'Trading Post exclusive';
  else if (!owned && blueprint && !record.career.armory.blueprints.includes(name)) lock = 'Requires a secured blueprint';
  else if (record.credits < price) lock = `Need ${price-record.credits} more credits`;
  return {owned,equipped,price,lock};
}

function shopArt(name) {
  const icon = document.createElement('canvas');
  icon.width = 64;
  icon.height = 34;
  icon.setAttribute('aria-hidden','true');
  icon.className = 'shop-art';
  const g = icon.getContext('2d');
  if(usesFieldArt() && fieldGunLengths[name]){
    drawFieldWeapon(name,12,11,0,g);
    return icon;
  }
  if (DFCharacters.guns[name]) {
    drawSignatureIcon(g,DFCharacters.guns[name].style);return icon;
  }
  if (weapons[name]) {
    if (name === 'Cat bomb catapult') {
      block(g,10,21,39,7,'#695340','#dab185','#47362d',4);
      block(g,25,11,8,16,'#aa7c69','#ffd0ba','#563a3a',3);
      g.strokeStyle = '#d3a387';g.lineWidth = 3;
      g.beginPath();g.moveTo(26,23);g.lineTo(48,8);g.stroke();
      g.fillStyle = '#ffb8e7';g.fillRect(45,8,11,7);g.fillRect(45,5,3,4);g.fillRect(53,5,3,4);
      return icon;
    }
    if (weapons[name].impact || weapons[name].throw) {
      const tube = name === 'Bazooka';
      block(g,8,9,tube?49:42,tube?10:8,'#6d765f',weapons[name].color,'#3a4338',4);
      block(g,17,19,8,8,'#947253','#d2b082','#593e35',2);
      block(g,tube?51:35,10,tube?7:11,tube?8:13,'#272f2c','#a08c6f','#18251f',2);
      return icon;
    }
    if (name === 'Widow revolver') {
      block(g,10,10,40,5,'#837c6d','#d9c4a4','#3b3432',2);
      block(g,21,10,13,9,'#756c64','#bab0a2','#393230',3);
      block(g,13,16,9,11,'#815846','#ce9d6c','#4e3429',2);
      return icon;
    }
    if (name === 'Quill crossbow') {
      g.strokeStyle = '#bf9270';
      g.lineWidth = 3;
      g.beginPath(); g.moveTo(39,5); g.quadraticCurveTo(55,16,39,28); g.stroke();
      g.strokeStyle = '#ded6bd';
      g.lineWidth = 1;
      g.beginPath(); g.moveTo(39,5); g.lineTo(34,16); g.lineTo(39,28); g.stroke();
      block(g,12,14,36,5,'#6b472e','#cb9e74','#332a25',2);
      g.fillStyle = '#ddcea7';
      g.fillRect(34,15,21,2);
      return icon;
    }
    if (name === 'Hush twins') {
      for (const offset of [0,10]) {
        block(g,9+offset,7+offset,33,5,'#607883','#a6bfca','#2d3d43',2);
        block(g,15+offset,12+offset,7,6,'#53646d','#9fadb4','#2e373c',2);
      }
      return icon;
    }
    const long = ['Scout rifle','Breach shotgun','Mourner LMG','Nailer'].includes(name);
    const length = name === 'Service pistol' ? 28 : long ? 48 : 38;
    block(g,7,10,length,7,'#778c82',weapons[name].color,'#243a35',3);
    block(g,15,17,8,name === 'Rivet SMG' ? 12 : 8,'#7b5743','#c79e69','#4f3a30',2);
    if (long) block(g,28,15,18,5,'#a26c47','#dfaa78','#643b33',2);
    if (name === 'Scout rifle') block(g,25,4,14,4,'#a2b08d','#e6f5b9','#314637',2);
    if (name === 'Mourner LMG') block(g,28,17,12,9,'#69746e','#bbc59f','#2e4031',2);
    if (name === 'Nailer') block(g,35,10,20,3,'#4d6055','#d6d2a3','#25312a',2);
  } else if (DFArmory.melee.some(item=>item.id===name || item.name===name)) {
    const blade = DFArmory.melee.find(item=>item.id===name || item.name===name);
    g.save();
    g.translate(12,26);
    g.rotate(-.34);
    block(g,0,-4,13,6,'#79554a','#b99b82','#362c26',2);
    if (blade.id==='Foam finger') {
      block(g,12,-10,16,14,'#c16d9c',blade.color,'#74405b',3);
      block(g,25,-12,16,5,'#cf7fab',blade.color,'#693e58',2);
    } else if (blade.id==='Inflatable sword') {
      block(g,9,-8,7,13,'#6cab97','#ccfff0','#35695d',2);
      block(g,16,-7,34,10,'#72c8ae',blade.color,'#337d68',4);
    } else if (blade.id==='Chainsaw') {
      block(g,8,-12,15,15,'#bc6240','#ffd18a','#553426',3);
      block(g,23,-9,24,7,'#7d9184','#bdcab4','#343e38',2);
      g.fillStyle = '#d1d6c1';
      for (let x=24;x<46;x+=4) g.fillRect(x,-11,2,2);
    } else {
      block(g,11,-6,blade.id==='Combat knife' ? 19 : 34,blade.id==='Machete' ? 8 : 4,blade.color,'#fbebbf','#685a47',2);
      if (blade.id==='Golf club') block(g,43,-9,5,9,'#a8b6b0','#f0f7ec','#625d53',2);
      if (blade.id==='Ball bat') block(g,24,-8,20,7,'#b6754a','#eac48c','#6b4330',3);
    }
    g.restore();
  } else if (secondarySlots.some(key=>throwables[key].name===name)) {
    const item = throwables[secondarySlots.find(key=>throwables[key].name===name)];
    g.fillStyle = item.color;
    g.font = 'bold 25px monospace';
    g.fillText(item.glyph,23,25);
  } else if (name === 'Armor plate') {
    block(g,20,6,23,22,'#597e9d','#9bbcca','#314a62',4);
    g.fillStyle = '#97b7c3';
    g.fillRect(24,12,14,2);
    g.fillRect(24,18,14,2);
  } else {
    const med = name === 'Field medkit';
    block(g,14,9,34,19,med?'#dcdbbb':'#877846',med?'#faf1d1':'#cfc48c','#33423a',4);
    g.fillStyle = med?'#bf514b':'#e7cf83';
    if (med) { g.fillRect(28,12,6,13); g.fillRect(24,16,14,5); }
    else for(let x=20;x<=40;x+=7) g.fillRect(x,14,4,10);
  }
  return icon;
}

function showOutpostScreen() {
  const label = run.wave < 1 ? 'THE DESCENT' : run.route?.visit === 'treasure' ? 'CACHE SECURED' :
    run.route?.merchant ? 'TRADING POST' : `WAVE ${run.wave} CLEARED`;
  screen('outpost',label,'Outpost','');
}

function openRouteScreen() {
  if (mode !== 'outpost') return;
  if (run.pendingFight) { startPendingFight(); return; }
  const next = regionForWave(run.wave+1);
  screen('route','ROUTE MAP','','The host is choosing the next stop.');
  $('backToOutpost').textContent = '← Outpost';
  $('routeRegion').textContent = next.name;
  $('routeWave').textContent = `WAVE ${String(run.wave+1).padStart(2,'0')}`;
  DFOverhaul.mountRouteMap(run,$('routeGraph'),(route,sector) => {
    if (mode !== 'route') return;
    run.pendingRoute = route;
    nextWave(sector);
  });
}

function showCacheRoute() {
  screen('route','CACHE SECURED','','The host is choosing the next stop.');
  if(run.cacheAudioPending){run.cacheAudioPending=false;rewardSound('success');}
}

function mountCacheRoute() {
  $('backToOutpost').textContent = 'Browse Armory';
  $('routeRegion').textContent = run.region.name;
  $('routeWave').textContent = `STOP ${String(run.wave).padStart(2,'0')}`;
  const preview = {...run,wave:run.wave-1,mapPath:(run.mapPath || []).slice(0,-1)};
  DFOverhaul.mountRouteMap(preview,$('routeGraph'),startPendingFight,run.mapPath?.at(-1) || true);
}

function closeRouteScreen() {
  if (mode !== 'route') return;
  if (run.pendingFight) { openOutpost(true); return; }
  showOutpostScreen();
  $('openRoutes').focus({preventScroll:true});
}

function openOutpost(openTradingPost = false) {
  if (!run.resumingOutpost) run.tripSpent = 0;
  run.shopSale = run.route?.merchant ? .7 : 1;
  DFOverhaul.onOutpost(run,record);
  run.resumingOutpost = false;
  if (globalThis.DF_HEADLESS) { showOutpostScreen(); return; }
  $('shopTabs').dataset.filter = 'kit';
  $('shopStatus').textContent = run.wave===4 && run.jungleRifleAwarded ? 'Scout rifle and 32 rounds claimed.' : '';
  if (openTradingPost) openArmory();
  else showOutpostScreen();
}

function renderShop(focusName) {
  refreshShopStatus();
  const list = $('shop');
  const filter = $('shopTabs').dataset.filter ?? 'kit';
  for (const button of $('shopTabs').children) button.setAttribute('aria-pressed',String(button.dataset.filter===filter));
  const band = $('bandOffer');
  band.hidden = !run.bandOffer;
  band.replaceChildren();
  for (const id of bandChoices(run)) {
    const family=DFArmory.bandFamilies[id];
    const held=run.bands?.includes(id);
    const effect=held?'Already held · gain 10 armor':{ward:'Kills give 2 armor',signal:'Kills extend your combo',static:'Hits briefly stun',ember:'Hits burn',hollow:'Hits can deal bonus damage'}[id];
    const button=document.createElement('button');
    button.textContent=`Free ${family.name} band · ${effect}`;
    button.onclick=()=>reviewOffer(family.name+' band','Free',effect,()=>{
      if (!run.bandOffer || mode!=='armory') return;
      DFOverhaul.takeBand(run,id);DFOverhaul.saveCheckpoint(run,record);
      $('shopStatus').textContent=family.name+(held?' · Armor restored.':' equipped for this run.');
      renderShop();$('action').focus();
    });band.append(button);
  }
  const items = shop.filter(item=>filter === 'throwables' ? !!item.throwable : (item.name===run.trial && !run.owned.has(item.name)) || (!!item.item && (!item.clipboard || trained('clipboard'))))
    .map(item=>({item,...currentFieldOffer(item)}));
  list.replaceChildren();
  for (const {item,owned,equipped,price:cost,lock} of items) {
    const {name,weapon,blade,item:slot,throwable,ammo} = item;
    const detail=item.item==='z' && trained('lunch-break') ? (item.qty?'Two medkits · ':'')+'Restores up to 60 HP per medkit · Z to use' : item.detail;
    const label = bladeName(name);
    const button = document.createElement('button');
    const title = document.createElement('strong');
    const copy = document.createElement('small');
    const status = document.createElement('span');
    const price = document.createElement('span');
    button.type = 'button';
    title.textContent = label;
    status.className = 'offer-status';
    status.textContent = lock || (owned ? 'In your kit' : blade || weapon ? 'Trial' : 'Supply');
    price.className = 'price';
    price.textContent = equipped ? 'Equipped' : owned ? 'Equip · free' : `${cost} credits${weapon || blade ? ' · This run' : ''}`;
    const count = slot ? run.stock[slot] : throwable ? run.throwStock[throwable] : null;
    const slotName = weapon ? gunRole(name) : blade ? 'blade' : null;
    const current = weapon ? run.loadout[slotName] : blade ? run.meleeId : null;
    const swap = slotName && current!==name ? (current ? `Replaces ${bladeName(current)} in your ${slotName} slot.` : `Fills your ${slotName} slot.`) : '';
    const description = run.wave === 1 && name === 'Rivet SMG' ?
      'Dodge in, tag an isolated enemy, then finish with V while it staggers.' : detail;
    const fallback = slotName === 'sidearm' && current === 'Service pistol' && name !== current ? 'Uses finite reserve ammo.' : '';
    const fitting = [description, fallback, count!==null ? `Carrying ${count}.` : '', !owned && ammo ? `Includes ${ammo} rounds.` : '', swap].filter(Boolean).join(' ');
    const permanent = weapon && DFArmory.guns.find(gun=>gun.id===name);
    copy.textContent = (permanent ? `Rent for this run · Own every run for ${permanent.cost} at the Bunker. ` : '')+fitting;
    button.append(shopArt(name),title,price,status,copy);
    button.dataset.offer = lock ? 'preview' : 'ready';
    button.setAttribute('aria-disabled','false');
    button.onclick = () => {
      if (mode !== 'armory') return;
      reviewOffer(label,price.textContent,[lock,fitting].filter(Boolean).join(' · '),
        lock ? null : ()=>purchaseFieldOffer(item));
    };
    list.append(button);
    if (name === focusName) button.focus({preventScroll:true});
  }
  if (!items.length) {
    const empty = document.createElement('p');
    empty.textContent = 'No gear on this shelf. Choose another category or continue to the route map.';
    list.append(empty);
  }
}

function purchaseFieldOffer(item) {
  if (mode !== 'armory') return;
  const {name,weapon,blade,throwable,ammo} = item;
  const {owned,price,lock} = currentFieldOffer(item);
  if (lock) return;
  if (price) {
    changeCredits(-price);
    run.spent += price;
    run.tripSpent += price;
  }
  if (weapon) {
    if (!owned) addReserve(run,ammo || 0);
    run.owned.add(name);
    slotWeapon(name);
  } else if (blade) {
    if (!owned) run.meleeOwned.push(name);
    run.meleeId = name;
  } else if (throwable) {
    run.throwStock[throwable] += 2;
    if (!run.throwStock[run.secondary]) run.secondary = throwable;
  } else run.stock[item.item]+=item.qty || 1;
  const result = blade || weapon ? 'equipped for this run' : 'added to your belt';
  $('shopStatus').textContent = `${bladeName(name)} ${result}${price ? ` · Paid ${price} credits · ${record.credits} left` : ''}.`;
  DFOverhaul.saveCheckpoint(run,record);
  rewardSound('success');
  renderShop(name);
  $(run.pendingFight ? 'action' : 'routeFromArmory').focus({preventScroll:true});
}

function die() {
  endRun('death');
}

function requestAmmoDrop() {
  if (mode !== 'play' || run.exit || run.visit || DFNet.role === 'guest') return;
  const text = DFOverhaul.callResupply(run,record);
  if (text) run.airdropNotice = {until:run.elapsed+4,text};
  updateHud();
}

function stepOperators(dt) {
  for (const op of run.squad) {
    for (const key of Object.keys(op.powers)) op.powers[key] = Math.max(0, op.powers[key]-dt);
    for (const timer of ['fire','dodge','secondDodge','roll','invuln','flash','dodgeWindow','priorProtection','meleeWait']) op[timer] = Math.max(0, (op[timer] || 0)-dt);
    if (op.flash <= 0 && op.slot === 0) run.flash = 0;
    if (op.reload > 0) {
      op.reload = Math.max(0, op.reload-dt);
      if (!op.reload) {
        fillMagazine(op);
        if (run.weapon === 'Arc carbine') op.burst = 0;
      }
    }
    if (op.slot === 0) {
      run.ammo = op.ammo;
      run.reload = op.reload;
      run.dodge = op.dodge;
      run.invuln = op.invuln;
      run.powers = op.powers;
    }
    if (op.dead) continue;
    const intent = op.intent || blankIntent();
    if(!intent.fire && !intent.barrel)stopWeaponLoop(op);
    if (intent.reloadEdge) reload(op);
    if (!op.dodge && op.secondDodge) {op.dodge=op.secondDodge;op.secondDodge=0;}
    if (intent.dodgeEdge) dodge(op);
    if (intent.melee || intent.meleeEdge) DFOverhaul.swing(run, op, run.enemies);
    if (intent.overloadEdge && globalThis.DFOverhaul) DFOverhaul.overload(run);
    if (intent.airdropEdge && op.slot === 0) requestAmmoDrop();
    if (op.slot === 0 && intent.cycleEdge) cycleThrowable();
    if (op.slot === 0 && intent.throwEdge) throwSecondary();
    if (op.p.hp <= 0) {
      const ally = run.squad.find(other => other !== op && other.p.hp > 0 && distance(other.p, op.p) < 52);
      op.down -= dt * (ally ? 2.6*(1+DFOverhaul.vitalBonus(run,'lifeline')) : .35);
      if (op.down <= 0) {
        if (ally) {
          op.p.hp = Math.max(1, Math.round(op.p.max * .45));
          op.invuln = 1.4;
          op.down = 0;
        } else {
          op.dead = true;
          if (!livingOps().length) { run.killer=op.killer;run.lastHit = op.lastHit; run.finalThreat = op.lastThreat; die(); }
        }
      }
      continue;
    }
    const v = intent.move;
    const vector = terrainMovement(v, dt, op);
    const pace = intent.fire ? (weapons[run.weapon].trait?.firingSpeed ?? 1) : 1;
    if (op.hero===run.hero && trained('hood-up')) {
      op.still=(v.x || v.y || op.roll || intent.fire) ? 0 : (op.still||0)+dt;
      if (op.still>=tuning.stealthTime) op.hidden=true;
    }
    const zoom=trained('zoomies') && op.hero===run.hero && run.streak && !run.cards?.cardio ? tuning.zoom : 1;
    const stride = op.p.speed*zoom*dt*(op.powers.haste ? 1.42 : 1)*pace;
    const from={x:op.p.x,y:op.p.y};
    if (op.roll) move(op.p, op.rollX*530*dt, op.rollY*530*dt);
    else move(op.p, vector.x*stride, vector.y*stride);
    footstepSound(op,from);
    crossFieldWire(op.p,from,op);
    if(mode!=='play')return;
    const barrel = intent.barrel ? findBarrel(op) : null;
    const jammed = run.jam > 0 && !intent.aim;
    op.target = intent.aim || jammed ? null : selectTarget(op);
    const facing = {x: op.p.x + Math.cos(op.p.angle) * 480, y: op.p.y + Math.sin(op.p.angle) * 480};
    const coverAim=intent.fire && !op.target && !intent.aim && !jammed ? aimThroughFieldCover(op) : null;
    const box=!intent.aim && intent.fire && run.boxes?.find(b=>distance(op.p,b)<distance(op.p,op.target||facing) && clearShot(op.p,b));
    const phone=op.target?.type==='influencer' && phoneExposed(op.target);
    const target = barrel ?? (box || null) ?? (intent.aim ? {x: op.p.x + intent.aim.x * 480, y: op.p.y + intent.aim.y * 480} :
      jammed ? facing : (phone ? phonePoint(op.target) : op.target) ?? coverAim ?? (op.slot === 0 && shotQueued && run.wave === 1 ? facing : null));
    const trackingMime=run.enemies.some(e=>e.type==='mime' && e.hp>0);
    if(target && (!trackingMime || intent.aim || intent.fire || barrel))op.p.angle=Math.atan2(target.y-op.p.y,target.x-op.p.x);
    else if(v.x || v.y)op.p.angle=Math.atan2(v.y,v.x);
    if (weapons[run.weapon].style==='sling' && trained('overcharge') && !barrel) {
      if (intent.fire && !op.roll && !op.reload) {
        op.slingCharge=Math.min(tuning.chargeTime,(op.slingCharge||0)+dt);
        if (op.slingCharge>=tuning.chargeTime && !op.fire) {shoot(op,target || facing);op.slingCharge=0;}
      } else if (op.slingCharge>0) {if (!op.roll) shoot(op,target || facing);op.slingCharge=0;}
    } else if (target && (intent.fire || barrel || op.burst) && !op.roll) shoot(op, target);
    else if (!target && run.weapon === 'Arc carbine' && !op.reload) op.burst = 0;
  }
  shotQueued = barrelQueued = barrelQueued2 = false;
}

function hazardsOff() {
  if (globalThis.DF_NOHAZARD) return true;
  return !!run?.practiceParams?.has('nohazard');
}

function groundSlow(x, y) {
  if (!run || hazardsOff()) return 1;
  let slow = creekSlow(x,y);
  if (arena.kind === 'docks' && (y < 135 || y > 495)) slow = .72;
  for (const crack of run.iceCracks || []) if (distance(crack, {x, y}) < crack.r) slow = .55;
  return slow;
}

function layField() {
  run.pits = [];
  run.bolt = null;
  run.fieldClock = 0;
  run.nextBolt = 5.5;
  const name = run.region?.name || '';
  if (run.wave<=3 && name==='Jungle') { run.weather='clear'; return; }
  run.weather = name === 'Jungle' || name === 'Harbor' ? 'storm' : name === 'Tundra' ? 'snow' : 'clear';
  if (hazardsOff()) { run.weather = 'clear'; return; }
  const layouts = {
    Jungle: {
      blocks: [{x: 150, y: 128, w: 300, h: 24}],
      pits: [{x: 250, y: 450, r: 44}, {x: 880, y: 210, r: 40}, {x: 700, y: 520, r: 34}]
    },
    Harbor: {
      blocks: [{x: 210, y: 168, w: 36, h: 190}],
      pits: [{x: 160, y: 100, r: 38}, {x: 960, y: 520, r: 42}]
    },
    Hospital: {
      blocks: [{x: 620, y: 188, w: 210, h: 30}],
      pits: [{x: 280, y: 430, r: 48}]
    },
    Tundra: {
      blocks: [{x: 180, y: 168, w: 260, h: 22}],
      pits: [{x: 820, y: 470, r: 50}]
    }
  };
  const layout = layouts[name] || {blocks: [{x: 240, y: 150, w: 180, h: 26}], pits: [{x: 860, y: 470, r: 36}]};
  for (const block of layout.blocks) obstacles.push({...block});
  run.pits = layout.pits.map(pit => ({...pit}));
}

function pitUnder(x, y, slack = 0) {
  return (run?.pits || []).find(pit => Math.hypot(x - pit.x, y - pit.y) < pit.r - slack);
}

function stepField(dt) {
  if (!run || hazardsOff()) return;
  run.fieldClock = (run.fieldClock || 0) + dt;
  for (const pit of run.pits || []) {
    for (const op of livingOps()) {
      if (Math.hypot(op.p.x - pit.x, op.p.y - pit.y) < pit.r - 8) {
        damagePlayer(18*dt,op,'pit damage',pit,true);
      }
    }
    for (const enemy of run.enemies) {
      if (enemy.hp <= 0) continue;
      if (Math.hypot(enemy.x - pit.x, enemy.y - pit.y) >= pit.r - 4) continue;
      enemy.hp -= 16 * dt;
      const aim = Math.atan2(enemy.y - pit.y, enemy.x - pit.x);
      move(enemy, Math.cos(aim) * 22 * dt, Math.sin(aim) * 22 * dt);
    }
  }
  if (run.weather !== 'storm') { run.bolt = null; return; }
  const bolt = run.bolt;
  if (!bolt && run.fieldClock > (run.nextBolt || 5.5)) {
    run.bolt = {x: 90 + roll() * (W - 180), y: 90 + roll() * (H - 180), warn: 1.2, hit: false};
    run.fieldClock = 0;
    run.nextBolt = 7 + roll() * 4;
  } else if (bolt && !bolt.hit) {
    bolt.warn -= dt;
    if (bolt.warn <= 0) {
      bolt.hit = true;
      bolt.flash = .22;
      run.stains = run.stains || [];
      run.stains.push({x: bolt.x, y: bolt.y, r: 30, angle: 0, scorch: true});
      for (const op of livingOps()) if (Math.hypot(op.p.x - bolt.x, op.p.y - bolt.y) < 46) damagePlayer(24,op,'lightning strike',bolt);
      for (const enemy of run.enemies) {
        if (enemy.hp > 0 && Math.hypot(enemy.x - bolt.x, enemy.y - bolt.y) < 50) {
          enemy.hp -= 36;
          enemy.hit = .2;
        }
      }
      tone(1400, 70, .18, .07, 'square');
    }
  } else if (bolt?.hit) {
    bolt.flash -= dt;
    if (bolt.flash <= 0) run.bolt = null;
  }
}

function markHole(enemy) {
  if (!enemy || enemy.hp <= 0) return;
  enemy.holes = enemy.holes || [];
  if (enemy.holes.length > 6) enemy.holes.shift();
  const spin = enemy.holes.length * 1.7 + (enemy.phase || 0);
  enemy.holes.push({x: Math.cos(spin) * enemy.r * .28, y: Math.sin(spin) * enemy.r * .2});
  enemy.bleed = Math.max(enemy.bleed || 0, 2.4);
}

function flay(enemy) {
  if (!enemy || enemy.hp <= 0 || enemy.flayed) return;
  enemy.flayed = true;
  const pick = Math.floor(((enemy.phase || 0) * 10) % 3);
  enemy.lost = ['left', 'right', 'leg'][pick];
  if (enemy.lost === 'leg') enemy.speed *= .8;
  else if(enemy.type==='heavy'){enemy.lost=null;breakStrongArm(enemy);}
}

function drawFieldGround() {
  if (!run) return;
  for (const pit of run.pits || []) {
    ctx.save();
    ctx.translate(pit.x, pit.y);
    ctx.scale(1, .72);
    ctx.fillStyle = '#07080c';
    ctx.beginPath();
    ctx.arc(0, 0, pit.r, 0, TAU);
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#3a2a22';
    ctx.stroke();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#a9884b';
    ctx.beginPath();
    ctx.arc(0, 0, pit.r - 6, 0, TAU);
    ctx.stroke();
    ctx.fillStyle = '#140c10';
    ctx.beginPath();
    ctx.arc(0, 4, pit.r * .45, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
  if (run.weather === 'storm') {
    ctx.save();
    ctx.strokeStyle = '#c5d4e244';
    ctx.lineWidth = 1;
    for (let i = 0; i < 48; i++) {
      const x = (i * 97 + animation * 220) % (W + 40) - 20;
      const y = (i * 53 + animation * 340) % (H + 30) - 10;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 7, y + 16);
      ctx.stroke();
    }
    ctx.restore();
  } else if (run.weather === 'snow') {
    for (let i = 0; i < 30; i++) {
      const x = (i * 131 + animation * 28) % W;
      const y = (i * 89 + animation * 40) % H;
      dot(x, y, 1.6, '#e7f4ffaa');
    }
  }
}

function drawFieldSky() {
  const bolt = run?.bolt;
  if (!bolt) return;
  ctx.save();
  ctx.translate(bolt.x, bolt.y);
  if (!bolt.hit) {
    const pulse = .45 + Math.sin(animation * 18) * .25;
    ctx.globalAlpha = pulse;
    ctx.strokeStyle = '#d6ecff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 46, 0, TAU);
    ctx.stroke();
    ctx.globalAlpha = .35;
    line(0, -220, 0, 0, '#e7f4ff', 2);
  } else {
    ctx.globalAlpha = Math.max(0, bolt.flash / .22);
    line(-8, -260, 6, -40, '#f4fbff', 3);
    line(6, -40, -4, 8, '#fff', 4);
    glow(0, 0, 70, '#d6ecff88');
  }
  ctx.restore();
}

function stepHazards(dt) {
  if (!run) return;
  if (hazardsOff()) { run.flicker = run.jam = 0; return; }
  const hazard = run.region?.hazard;
  run.hazardClock = (run.hazardClock || 0) + dt;
  if (hazard === 'floodwater') {
    run.surgeIn = (run.surgeIn ?? 20) - dt;
    if (run.surgeIn <= 0 && run.surgeIn > -1.2) {
      const push = (run.wave % 2 ? 1 : -1) * 90 * dt;
      const inWater = body => body.y<135 || body.y>495;
      for (const op of livingOps()) if (inWater(op.p)) move(op.p,0,push);
      for (const enemy of run.enemies) if (enemy.hp>0 && inWater(enemy)) move(enemy,0,push);
    }
    if (run.surgeIn <= -1.2) run.surgeIn = 20;
  } else run.surgeIn = null;
  if (hazard === 'flicker') {
    run.flicker = Math.max(0, (run.flicker || 0) - dt);
    if (!run.flicker && run.hazardClock > (run.nextFlicker || 14)) {
      run.flicker = 2;
      run.hazardClock = 0;
      run.nextFlicker = 12 + roll() * 6;
    }
  } else run.flicker = 0;
  if (hazard === 'interference') {
    run.jam = Math.max(0, (run.jam || 0) - dt);
    if (!run.jam && run.hazardClock > 25) {
      run.jam = 4;
      run.hazardClock = 0;
    }
  } else run.jam = 0;
  if (hazard === 'ice') {
    run.iceCracks = run.iceCracks || [];
    for (const enemy of run.enemies) {
      if (!enemy.charge || enemy.cracked) continue;
      const onLake = arena === arenas[2] && Math.hypot((enemy.x - 562) / 242, (enemy.y - 313) / 129) < 1;
      if (onLake && (enemy.type === 'heavy' || enemy.type === 'ram' || enemy.type === 'warden')) {
        enemy.cracked = true;
        run.iceCracks.push({x: enemy.x, y: enemy.y, r: 54});
      }
    }
  }
  stepField(dt);
}

function drainEvents() {
  const batch = events.splice(0, events.length);
  if (globalThis.DF_HEADLESS) return;
  for (const event of batch) {
    if (event.type === 'hud') paintHud();
    else if (event.type === 'screen') paintScreen(event.data);
    else if (event.type === 'sound') {
      deliverSound(event.data);
    }
  }
}

function step(dt) {
  inSim = true;
  try {
  if (mode !== 'play' || !run) return;
  if (!globalThis.DF_LOCK_INTENT) captureIntents();
  run.elapsed += dt;
  if (run.exit) {
    run.bossPoses=(run.bossPoses||[]).filter(p=>(p.life-=dt)>0);
    run.bossRings=[];stepExit(dt);return;
  }
  if (run.visit) { stepVisit(dt); return; }
  if (globalThis.DFOverhaul) DFOverhaul.act(run, dt, livingOps());
  run.combatCues = (run.combatCues || []).filter(cue => (cue.life -= dt) > 0);
  run.perkTime = Math.max(0,run.perkTime-dt);
  updateThrowables(dt);
  stepFieldFire(dt);
  stepBossField(dt);
  if(mode==='play')advanceEncounterObjects(dt);
  if (mode !== 'play') return;
  run.streakTime = Math.max(0,run.streakTime-dt);
  if (!run.streakTime) run.streak = run.comboKills = 0;
  run.spawn = Math.max(0, run.spawn-dt);
  stepOperators(dt);
  if(mode!=='play')return;
  stepHazards(dt);
  if (mode !== 'play') return;
  if (!run.openingActive && run.spawn <= 1 && !run.spawnWarning && run.budget > 0 &&
      run.enemies.filter(enemy=>enemy.hp>0).length < run.maxAlive) {
    run.spawnWarning = spawnPoint(DFWaves.wave(run.wave),22);
  }
  if (!run.spawn) {
    spawnEnemy();
    run.spawn = DFWaves.wave(run.wave).interval;
  }
  stepContacts(dt);
  stepCreep(dt);
  if(mode!=='play') return;
  stepEnemyAwareness();
  for (const blast of run.fuses || []) {
    if(blast.rolling) move(blast,Math.cos(blast.angle)*roleRules.pumpkinRoll*dt,Math.sin(blast.angle)*roleRules.pumpkinRoll*dt);
    blast.fuse -= dt;
    if (blast.fuse <= 0) detonate(blast);
  }
  run.fuses = (run.fuses || []).filter(blast => blast.fuse > 0);
  for (const enemy of run.enemies) {
    if (enemy.hp <= 0) continue;
    enemy.hit = Math.max(0, enemy.hit-dt);
    if (enemy.bleed > 0) {
      hurtEnemy(enemy,7*dt);
      enemy.bleed -= dt;
    }
    if (enemy.elite === 'regenerating' && enemy.hp < enemy.maxHp) {
      const spec = DFWaves.elites.regenerating;
      if (enemy.hit > 0) enemy.regenDelay = spec.regenDelay;
      else if ((enemy.regenDelay || 0) > 0) enemy.regenDelay -= dt;
      else enemy.hp = Math.min(enemy.maxHp, enemy.hp + enemy.maxHp * spec.regenPerSec * dt);
    }
    if (bosses.includes(enemy.type)) advanceBoss(enemy);
    enemy.stun = Math.max(0,(enemy.stun ?? 0)-dt);
    const activeZone = run.zones.filter(zone=>distance(zone,enemy)<zone.r && clearShot(zone,enemy));
    if (!enemy.wet && activeZone.some(zone=>zone.kind==='fire' && !(zone.hostile && zone.ownerId===enemy.actorId))) {
      hurtEnemy(enemy,32*dt,activeZone.find(zone=>zone.kind==='fire')?.trigger);
      if (enemy.hp<=0) continue;
    }
    if (enemy.stun) continue;
    const slowing = activeZone.some(zone=>zone.kind==='stink') ? .58 : 1;
    const concealed=run.overload?.name==='Blackout' || (trained('drawstring') && activeZone.some(zone=>zone.kind==='stink'));
    const quarry=livingOps().filter(op=>!op.hidden && !(concealed && op.hero===run.hero))
      .sort((a,b)=>distance(a.p,enemy)-distance(b.p,enemy))[0];
    if (!quarry) {enemy.windup=0;enemy.intent=null;enemy.charge=0;continue;}
    if(['sailor','phantom'].includes(enemy.type)){stepContactEnemy(enemy,quarry,dt);if(mode!=='play')return;continue;}
    if(bossSheets[enemy.type]?.moves || enemy.type==='packRaptor'){stepBossMove(enemy,quarry,dt);if(mode!=='play')return;continue;}
    if(newEncounters[enemy.type]){stepEncounter(enemy,quarry,dt);if(mode!=='play')return;continue;}
    const p = quarry.p;
    const direct = Math.atan2(p.y-enemy.y,p.x-enemy.x);
    const gapToPlayer = distance(p,enemy);
    if(enemy.type==='broadcast' && !enemy.windup && !enemy.charge && (gapToPlayer>bossRules.chargeRange || !clearShot(enemy,p))){
      approachBoss(enemy,p,dt);
      continue;
    }
    const lured=enemy.lure?.until>run.elapsed && !enemy.windup && !enemy.charge;
    if(!lured){
      if(enemyRoles[enemy.type]?.action) roleAttack(enemy,quarry,dt);
      else enemyAttack(enemy,gapToPlayer,direct,dt);
    }
    if (mode !== 'play') return;
    let a = lured ? Math.atan2(enemy.lure.y-enemy.y,enemy.lure.x-enemy.x) : direct;
    if(enemy.type==='bloater') leaveCreep(enemy);
    if(enemy.type==='swarm') a+=Math.sin(run.elapsed*roleRules.swarmFrequency+enemy.phase)*roleRules.swarmWeave;
    if (enemy.type === 'runner' || enemy.type === 'sprinter') {
      a += Math.sin(run.elapsed*8+enemy.phase)*(enemy.type==='sprinter' ? .66 : .32);
    }
    const holdRange = enemy.type === 'spitter' && gapToPlayer < 255 && clearShot(enemy,p);
    if (holdRange && gapToPlayer < 145) a += Math.PI;
    if (enemy.charge || enemy.windup || enemy.recovery>0) a = enemy.attackAngle;
    const look = enemy.r + 21;
    const cover=!enemy.charge && !enemy.windup && obstacles.find(box=>overlaps(enemy.x+Math.cos(a)*look,enemy.y+Math.sin(a)*look,enemy.r,box));
    if (cover) {
      if(cover?.material && enemyRoles[enemy.type]?.role==='Tank') {
        damageFieldCover(cover,fieldRules.tankBreachDps*dt);
        if(cover.hp>0)continue;
      } else a += enemy.steer * 1.32;
    }
    let dx = Math.cos(a);
    let dy = Math.sin(a);
    for (const other of run.enemies) {
      if (other === enemy || other.hp <= 0) continue;
      const gap = distance(enemy, other);
      if (gap > 0 && gap < enemy.r + other.r) {
        dx += (enemy.x-other.x)/gap*.55;
        dy += (enemy.y-other.y)/gap*.55;
      }
    }
    enemy.angle = a;
    const chargeSpeed = enemy.lunge?.speed ?? {ram:475,squirrel:365,gatekeeper:315}[enemy.type] ?? 260;
    const speed = (enemy.windup || enemy.recovery > 0 || (holdRange && gapToPlayer >= 145) ? 0 :
      groundSlow(enemy.x, enemy.y) * (enemy.nagUntil>run.elapsed ? bossRules.auraBoost : 1) * (enemy.streamUntil>run.elapsed ? newEncounters.influencer.boost : 1) * (enemy.charge ? chargeSpeed * (enemy.frenzied ? frenzied.speedMultiplier : 1) : enemy.speed*(enemy.type === 'mile' && gapToPlayer < 120 ? 1.48 : 1)));
    const {x,y} = enemy;
    const charging = enemy.charge > 0;
    move(enemy,(enemy.charge?Math.cos(a):dx)*speed*dt*slowing,
      (enemy.charge?Math.sin(a):dy)*speed*dt*slowing);
    crossFieldWire(enemy,{x,y});
    if(enemy.hp<=0)continue;
    if (speed && enemy.x === x && enemy.y === y) {
      enemy.steer *= -1;
      if (enemy.charge > 0) endCharge(enemy);
    }
    if (!lured && (!enemyRoles[enemy.type] || charging || enemy.armsLost===2) && distance(p,enemy) < p.r + enemy.r + 2) {
      const source = speed > 0 && charging && enemy.type === 'gatekeeper' ? 'Burning Bush charge' :
        speed > 0 && charging && enemy.lunge ? `${enemyNames[enemy.type]} lunge` : `${enemy.type==='broadcast'?'The Broadcast':enemy.type} contact`;
      damagePlayer(enemy.damage,quarry,source,enemy);
    }
    if (mode !== 'play') return;
  }
  run.acid = run.acid.filter(shot => {
    const previous = {x:shot.x,y:shot.y};
    shot.x += shot.dx * dt;
    shot.y += shot.dy * dt;
    shot.life -= dt;
    if (shot.life <= 0 || !clearShot(previous,shot)) return false;
    const struck = livingOps().find(op => distance(op.p, shot) < op.p.r + 7);
    if (struck) {
      damagePlayer(shot.damage,struck,shot.source,shot);
      burst(shot.x,shot.y,shot.boss ? enemySignals.hostileHeavy : enemySignals.hostileShot,8);
      return false;
    }
    return true;
  });
  if (mode !== 'play') return;
  run.arcs=(run.arcs||[]).filter(arc=>(arc.life-=dt)>0);
  for (const bullet of run.bullets) {
    if (bullet.bone) steerBone(bullet,dt);
    for (let i = 0; i < 4 && bullet.life > 0; i++) {
      const previous = {x:bullet.x,y:bullet.y};
      bullet.x += bullet.dx * dt / 4;
      bullet.y += bullet.dy * dt / 4;
      bullet.life -= dt / 4;
      const world = globalThis.DFOverhaul ? DFOverhaul.bounds(run, W, H) : {w: W, h: H};
      const struckCover=obstacles.find(box=>overlaps(bullet.x,bullet.y,2,box));
      if (bullet.x < 19 || bullet.x > world.w-19 || bullet.y < 19 || bullet.y > world.h-19 ||
          struckCover) {
        damageFieldCover(struckCover,bullet.damage);
        if (wallResponse(bullet,previous,world)) continue;
        bullet.life = 0;
        if (bullet.impact) projectileBlast(previous,bullet.impact,bullet.trigger);
        else burst(bullet.x,bullet.y,'#c9ac83',4);
        break;
      }
      if(encounterBullet(bullet)){bullet.life=0;break;}
      const drum = !bullet.bone && !bullet.perfect && run.barrels.find(barrel=>!barrel.spent && distance(barrel,bullet)<barrel.r);
      if (drum) {
        bullet.life = 0;
        if (bullet.impact) projectileBlast(bullet,bullet.impact,bullet.trigger);
        if(!drum.spent)explodeBarrel(drum);
        break;
      }
      const hit = run.enemies.find(enemy => enemy.hp > 0 && !(enemy.away>0) && !bullet.seen?.has(enemy) && (distance(enemy,bullet) < enemy.r + (bullet.radius || 2) || (enemy.type==='influencer' && distance(bullet,phonePoint(enemy))<=newEncounters.influencer.phoneRadius)));
      if (hit) {
        const blocked = !bullet.impact && !bullet.ignoresShield && shieldBlocks(hit,bullet);
        if (bullet.impact) projectileBlast(bullet,bullet.impact,bullet.trigger);
        else if (blocked) {
          combatCue('block', bullet, Math.atan2(bullet.dy,bullet.dx));
          hurtEnemy(hit,bullet.damage*.22*(hit.bulletTaken || 1),bullet.trigger);
          burst(hit.x,hit.y,'#b7ecff',5);
        } else {
          const taken = bullet.explosive ? (hit.explosiveTaken || 1) : (hit.bulletTaken || 1);
          hurtEnemy(hit,bullet.damage*encounterHit(hit,bullet)*roleBulletDamage(hit,bullet)*taken*(hit.shred || 1)*(bullet.heater && (bullet.perfect || hit.stun>0)?2:1),bullet.trigger);
          if (bullet.closer) hitWithCloser(hit,bullet);
          if (bullet.shred) hit.shred = Math.min(bullet.shredCap || 1.4, (hit.shred || 1) + bullet.shred);
          if (bullet.knockback) move(hit, bullet.dx * bullet.knockback * .001, bullet.dy * bullet.knockback * .001);
          if (bullet.staggerAt) {
            if (hit.pelletShot !== bullet.shot) { hit.pelletShot = bullet.shot; hit.pelletHits = 0; }
            hit.pelletHits++;
            if (hit.pelletHits >= bullet.staggerAt) hit.stun = Math.max(hit.stun || 0, bullet.stagger);
          }
          if (bullet.chain && !bullet.chained) chainBullet(hit, bullet);
          markHole(hit);
        }
        if (run.cards?.boom && !bullet.impact) {
          const rank = run.cards.boom;
          const radius = [34, 40, 46][rank - 1] || 34;
          const splash = [0.35, 0.45, 0.55][rank - 1] || 0.35;
          for (const other of run.enemies) {
            if (other === hit || other.hp <= 0) continue;
            if (distance(other, hit) < radius) hurtEnemy(other,bullet.damage*splash,bullet.trigger);
          }
        }
        if (globalThis.DFOverhaul) DFOverhaul.onBandHit(run, hit, bullet);
        if (hit.hp <= 0 && bullet.quiet) hit.quietKill = true;
        if (!blocked && hit.hp > 0 && !bullet.impact) combatCue('hit',bullet);
        if (!blocked) hit.hit = .11;
        move(hit,bullet.dx*.009,bullet.dy*.009);
        bullet.seen = bullet.seen || new Set();
        bullet.seen.add(hit);
        if (bullet.pierce > 0) bullet.pierce--;
        else if (bullet.style==='fastball' && bullet.bounces>0) {
          bullet.bounces--;
          const target=bullet.homing && run.enemies.filter(e=>e.hp>0 && !bullet.seen.has(e) && clearShot(bullet,e))
            .sort((a,b)=>distance(a,bullet)-distance(b,bullet))[0];
          const heading=target ? Math.atan2(target.y-bullet.y,target.x-bullet.x) : Math.atan2(-bullet.dy,-bullet.dx);
          const speed=Math.hypot(bullet.dx,bullet.dy);
          bullet.dx=speed*Math.cos(heading);bullet.dy=speed*Math.sin(heading);
          bullet.life=Math.max(.65,bullet.life);
        } else bullet.life = 0;
        if (!blocked) burst(hit.x,hit.y,enemySignals.blood,4);
      }
      if (bullet.impact && bullet.life<=0) projectileBlast(bullet,bullet.impact,bullet.trigger);
    }
  }
  run.bullets = run.bullets.filter(bullet => bullet.life > 0);
  run.blastRings = run.blastRings.filter(ring=>(ring.life-=dt)>0);
  if (mode !== 'play') return;
  const splitSpawns = [];
  run.enemies = run.enemies.filter(enemy => {
    if (enemy.hp > 0) return true;
    encounterDefeat(enemy);
    bossDefeat(enemy);rivalDefeated(enemy);
    run.kills++;
    if (trained('sudden-death') && run.overload?.name==='Dead air') run.squad[0].dodge=Math.max(0,run.squad[0].dodge-tuning.dodgeRefund);
    if (trained('pickpocket') && enemy.meleeKill) changeCredits(2);
    if (trained('commission') && run.kills%tuning.commissionKills===0) bankCommission();
    if (enemy.dealOwner!=null) {
      run.drops.push({x:enemy.x,y:enemy.y,ammoPack:true});
      const op=run.squad[enemy.dealOwner];
      if (weapons[run.weapon].style==='closer') {op.reload=0;op.ammo=run.mag;}
      else op.magazines.set('The Closer',2+(run.magBonus||0));
    }
    trackCombat('kills');
    run.streak++;
    run.fightStats.streak = Math.max(run.fightStats.streak,run.streak);
    run.runStats.streak = Math.max(run.runStats.streak,run.streak);
    run.bestStreak = Math.max(run.bestStreak,run.streak);
    const combo = globalThis.DFOverhaul ? DFOverhaul.comboMult(run) : 1;
    run.score = (run.score || 0) + Math.round((25 * Math.max(1, run.streak) + (bosses.includes(enemy.type) ? 500 : guests.includes(enemy.type) || specials.includes(enemy.type) ? 80 : 0)) * combo * (run.scoreMult || 1));
    if (globalThis.DFOverhaul) DFOverhaul.noteKill(run, enemy, !!enemy.meleeKill);
    if (enemy.type === 'inlaw') reactOnRadio('familiar');
    if (enemy.type === 'shade') reactOnRadio('shade');
    if (run.streak === 5) reactOnRadio('streak');
    const bossKill = bosses.includes(enemy.type);
    if (bossKill) bankBossCore();
    DF.noteKill(record.career, run.weapon, bossKill);
    awardExperience((bossKill?85:guests.includes(enemy.type)||specials.includes(enemy.type)?15:6) * (enemy.elite ? 3 : 1));
    grantContracts();
    run.streakTime = 2.7;
    if (run.streak % 5 === 0) tone(270,610,.17,.04,'square');
    changeCredits(globalThis.DFOverhaul ? DFOverhaul.payKill(run, enemy, bosses, guests, specials) : Math.round((bosses.includes(enemy.type) ? 35 : 2) * (run.route?.creditMult || 1)));
    if (!enemy.meleeKill && !enemy.quietKill) { run.noise = 1.2*(trained('soft-soles')?tuning.noise:1); run.noiseAt = {x: enemy.x, y: enemy.y}; }
    if (globalThis.DFOverhaul) DFOverhaul.onBandKill(run, enemy);
    if (globalThis.DFArmory && (enemy.elite || bosses.includes(enemy.type)) && roll() < .28) {
      const collection = record.career.armory;
      const locked = [...DFArmory.guns,...DFArmory.melee].find(item =>
        item.unlock === 'blueprint' && item.depth <= run.wave+2 &&
        !collection.owned.includes(item.id) && !collection.blueprints.includes(item.id) &&
        !run.owned.has(item.id) && !(run.unsecured || []).includes(item.id));
      if (locked) {
        run.unsecured = run.unsecured || [];
        run.unsecured.push(locked.id);
      }
    }
    if (enemy.elite === 'splitting' && !enemy.splitChild) {
      const spec = DFWaves.elites.splitting;
      for (let i = 0; i < spec.splitCount; i++) splitSpawns.push({type:spec.splitInto, x:enemy.x + (i - .5) * 16, y:enemy.y});
    }
    if(enemy.type==='pumpkin') rollHead(enemy,enemy.angle);
    const deathBlast = (enemy.type==='bloater' ? roleRules.burst : !enemy.headGone && enemy.deathBlast) || (enemy.elite === 'volatile' && DFWaves.elites.volatile.deathBlast);
    if (deathBlast) {
      const {fuse,radius,damage} = deathBlast;
      run.fuses.push({killer:threatOwner(enemy),x:enemy.x,y:enemy.y,fuse,duration:fuse,radius,damage,waitForExit:enemy.type === 'bloater',
        source:enemy.type === 'bloater' ? 'Bloater burst' : 'Volatile enemy blast'});
    }
    leaveRemains(enemy);
    combatCue('kill',enemy,enemy.angle);
    burst(enemy.x,enemy.y,'#88473b',10);
    if (!run.route?.noPowers && (run.kills % 7 === 0 || specials.includes(enemy.type)) && run.left + run.enemies.length > 1) {
      const options = Object.keys(powers);
      run.drops.push({x:enemy.x,y:enemy.y,power:options[Math.floor(roll()*options.length)],ttl:15});
    }
    if (enemy.frenzied) {
      for (let i=0; i<frenzied.bonusAmmoDrops; i++) run.drops.push({x:enemy.x,y:enemy.y,heal:false});
    }
    if (run.kills % 4 === 0 || enemy.type === 'warden') {
      const heal = run.kills % 12 === 0 && !run.route?.noHeal;
      run.drops.push({x:enemy.x,y:enemy.y,heal});
    }
    return false;
  });
  for (const child of splitSpawns) addEnemy(child.type,child.x,child.y,true);
  collectFieldDrops(dt);
  if (run.drops.length > 60) run.drops.splice(0, run.drops.length - 60);
  run.particles = run.particles.filter(part => {
    part.x += part.dx * dt;
    part.y += part.dy * dt;
    part.life -= dt;
    return part.life > 0;
  });
  advanceOpening();
  maybeBoss();
  syncLeft();
  updateHud();
  const entry = DFWaves.wave(run.wave);
  if (!run.openingActive && run.budget <= 0 && !run.enemies.length && !run.fuses.some(blast=>blast.waitForExit) && (!entry.boss || run.bossStarted)) openFieldExit();
  } finally {
    inSim = false;
    drainEvents();
  }
}

function collectFieldDrops(dt, attract = false) {
  const operators = livingOps();
  run.drops = run.drops.filter(drop => {
    if (trained('fetch') && run.p.hp>0 && distance(run.p,drop)<=tuning.fetch) {
      const t=Math.min(1,dt*9);drop.x+=(run.p.x-drop.x)*t;drop.y+=(run.p.y-drop.y)*t;
    }
    const reach = drop.power ? 29 : 27;
    const eligible = drop.loot==='meal' && attract ? operators : drop.heal ? operators.filter(op=>op.p.hp<op.p.max) : operators;
    const op = attract ? eligible[0] : eligible.find(actor=>distance(actor.p,drop)<=reach);
    if (drop.power) {
      drop.ttl -= dt;
      if (drop.ttl <= 0) return false;
      if (!op) return true;
      op.powers[drop.power] = powers[drop.power].duration;
      burst(drop.x,drop.y,powers[drop.power].color,15);
      tone(300,800,.25,.075);
      return false;
    }
    if (!op) return true;
    if(drop.loot && collectBossLoot(drop,op))return false;
    if(drop.coins){changeCredits(drop.coins);return false;}
    if (drop.ammoPack) {run.stock.c++;return false;}
    if (drop.heal) {
      const heal = (drop.amount || 22)*(run.distortions?.includes('hunger') ? .5 : 1) * ([1,1.6,1.8,2][run.cards?.leftovers] || 1);
      op.p.hp = Math.min(op.p.max,op.p.hp+Math.round(heal));
    }
    else addReserve(run,run.distortions?.includes('scarce') ? DFArmory.ammo.scarcePickup : DFArmory.ammo.pickup);
    tone(420,690,.12,.04);
    return false;
  });
}

function openFieldExit() {
  const origin = livingOps()[0]?.p;
  if (!origin) return;
  const {w,h} = DFOverhaul.bounds(run,W,H);
  const p = {x:origin.x,y:origin.y};
  for (const [dx,dy] of [[0,-110],[110,0],[-110,0],[0,110],[75,-75],[-75,-75],[75,75],[-75,75]]) {
    const point = {x:clamp(p.x+dx,58,w-58),y:clamp(p.y+dy,62,h-58)};
    if (distance(p,point)<70 || !clearShot(p,point) ||
        obstacles.some(box=>overlaps(point.x,point.y,30,box))) continue;
    Object.assign(p,point);
    break;
  }
  run.exit = {...p,remaining:portalSeconds};
  run.boxes=[];run.mimeWalls=[];
  bankHunt();
  bankClearBonus();
  for (const drop of run.dropsIncoming || []) DFOverhaul.landDrop(run,drop,livingOps());
  run.dropsIncoming = [];
  shotQueued = barrelQueued = barrelQueued2 = dodgeQueued = meleeQueued = airdropQueued = overloadQueued = false;
  run.target = null;
  run.bullets.length = run.acid.length = run.thrown.length = run.fuses.length = run.zones.length = 0;
  run.bolt = null;
  run.lastRoom = {...run.fightStats};
  DFOverhaul.saveCheckpoint(run,record);
  reactOnRadio('portal');
  tone(250,540,.28,.065,'triangle');
  bossClearRewardSound();
  updateHud();
}

function stepExit(dt) {
  run.exit.remaining = Math.max(0,(run.exit.remaining ?? portalSeconds)-dt);
  if (!run.exit.remaining) {
    collectFieldDrops(0,true);
    enterFieldExit();
    return;
  }
  collectFieldDrops(dt);
  syncExitClock();
  for (const op of livingOps()) {
    const v = op.intent?.move;
    if (!v || !(v.x || v.y)) continue;
    move(op.p,v.x*op.p.speed*dt,v.y*op.p.speed*dt);
    op.p.angle = Math.atan2(v.y,v.x);
    if (distance(op.p,run.exit) <= 31) { enterFieldExit(); return; }
  }
}

function syncExitClock() {
  const clock = $('exitTimer');
  const label = run.exit ? `${Math.ceil(run.exit.remaining ?? portalSeconds)}s` : '';
  if (clock.textContent !== label) clock.textContent = label;
}

function enterFieldExit() {
  if (mode !== 'play' || !run?.exit || DFNet.role === 'guest') return;
  collectFieldDrops(0,true);
  run.exit = null;
  finishWave();
}

function bankBossCore() {
  const state=run.treeState;
  const serial=state.serial || (state.serial='legacy-'+run.hero+'-'+run.seed);
  state.bossKills=(state.bossKills || 0)+1;
  const receipt={serial,count:state.bossKills};
  const paid=career=>career.bossReceipt?.serial===serial && career.bossReceipt.count>=receipt.count;
  if (paid(record.career)) return;
  record.career.cores++;
  record.career.bossReceipt=receipt;
  if (run.daily || run.practice || run.god || DFNet.role==='guest' || globalThis.DF_HEADLESS) return;
  const saved=DFSessionStore.latest(profileStorage,sessionSave);
  const bank=DFSessionStore.clone(saved.operators[run.hero].record);
  if (paid(bank.career)) return;
  bank.career.cores++;
  bank.career.bossReceipt=receipt;
  DFSessionStore.commit(profileStorage,sessionSave,run.hero,bank);
}

function bankClearBonus() {
  if (run.paidClearWave === run.wave) return;
  changeCredits(DFOverhaul.payClear(run)+(run.route?.mimicFight?72:0));
  const milestone=Math.floor(run.wave/5);
  if (milestone>record.career.coreMilestone) {
    record.career.cores+=milestone-record.career.coreMilestone;
    record.career.coreMilestone=milestone;
  }
  record.career.bestDepth=Math.max(run.wave,record.career.bestDepth);
  run.paidClearWave = run.wave;
}

function finishWave() {
  if (run.visit?.kind === 'merchant') {
    openOutpost(true);
    return;
  }
  run.lastRoom = {...run.fightStats};
  run.cleared++;
  if (run.squad.length > 1) run.duoClears = (run.duoClears || 0) + 1;
  awardExperience(35+run.wave*3);
  grantContracts();
  bankClearBonus();
  const boss = DFWaves.wave(run.wave).boss;
  const reward = boss?.reward;
  const artifact = {gatekeeper:'quickdraw',choir:'foodfight',ram:'cardio',broadcast:'nightlight'}[boss?.type];
  if (artifact && !run.daily && !record.career.cards[artifact]) {
    record.career.cards[artifact] = 1;
    run.unlockedArtifact = DFArmory.cards.find(card=>card.id===artifact).name;
  }
  if (run.wave === 4 && run.route?.clearReward === 'Scout rifle' && !run.jungleRifleAwarded) {
    run.jungleRifleAwarded = true;
    run.owned.add('Scout rifle');
    addReserve(run,32);
    slotWeapon('Scout rifle');
    rewardSound('success');
  }
  if (run.wave<5 && globalThis.DFOverhaul) { openOutpost(); return; }
  if (reward === 'loop' && globalThis.DFOverhaul) {
    DFOverhaul.offerCycle(run);
    screen('upgrade', `CYCLE ${DFWaves.cycle(run.wave)} CLEARED`, 'Signal broken', '+1 core · The relay loops. Pick one Distortion. It stays for the rest of the descent.');
    return;
  }
  if (reward === 'victory' || (!globalThis.DFOverhaul && run.wave >= DFWaves.total)) victory();
  else if (reward === 'weapon') weaponReward();
  else if (reward === 'tier') tierReward();
  else salvage();
}

function prepareBattlefield() {
  const sites = [
    [170,110],[423,178],[902,235],[713,566],[514,446],[260,468],
    [1010,342],[368,278],[836,308],[596,148],[100,348],[653,477]
  ];
  const candidates = sites.map(([x,y])=>({x,y})).filter(point=>
    livingOps().every(op => distance(point, op.p)>125) && !obstacles.some(box=>overlaps(point.x,point.y,40,box)));
  const offset = (run.wave+arenas.indexOf(arena)) % candidates.length;
  const ordered = candidates.slice(offset).concat(candidates.slice(0,offset));
  run.barrels = ordered.slice(0,4).map(point=>({...point,r:15,spent:false}));
  prepareFieldObjects(ordered.slice(4));
  run.bodies = ordered.slice(4,7).map((point,i)=>({...point,angle:i*2+run.wave,
    color:['#5f7180','#8b7060','#556b68'][i]}));
  run.stains = run.bodies.map(({x,y})=>({x,y,r:22,angle:y}));
  run.blastRings = [];
}

function leaveRemains(enemy) {
  run.stains.push({x:enemy.x,y:enemy.y,r:Math.min(25,enemy.r),angle:enemy.angle});
  if (run.stains.length>64) run.stains.shift();
  if (run.kills%4===0 || bosses.includes(enemy.type) || guests.includes(enemy.type)) {
    run.bodies.push({x:enemy.x,y:enemy.y,angle:enemy.angle,color:enemy.color});
    if (run.bodies.length>24) run.bodies.shift();
  }
}

function findBarrel(op = run.squad?.[0]) {
  let chosen = null;
  let gap = Math.min(540,weapons[run.weapon].range);
  if (!op || (!op.ammo && !run.reserve && !hasUnlimitedReserve())) return null;
  for (const barrel of run.barrels) {
    const d = distance(op.p,barrel);
    if (!barrel.spent && d<gap && clearShot(op.p,barrel)) {
      chosen = barrel;
      gap = d;
    }
  }
  return chosen;
}

function explodeBarrel(first,killer=null) {
  if(first.spent)return;
  const queue = [first];
  first.spent = true;
  const hurt = new Map();
  for (const barrel of queue) {
    if(barrel.kind==='water'){splashWater(barrel);continue;}
    run.blastRings.push({x:barrel.x,y:barrel.y,life:.36});
    run.stains.push({x:barrel.x,y:barrel.y,r:36,angle:0,scorch:true});
    burst(barrel.x,barrel.y,'#ff9e53',24);
    burst(barrel.x,barrel.y,'#574734',12);
    for (const enemy of run.enemies) {
      const gap = distance(barrel,enemy);
      if (enemy.hp>0 && gap<115 && clearShot(barrel,enemy)) {
        igniteBody(enemy);
        roleBlast(enemy,145*(1-gap/190));
        hurtEnemy(enemy,145*(1-gap/190));
        enemy.hit = .14;
        if (gap < 80) flay(enemy);
      }
    }
    for (const op of livingOps()) {
      if (!hurt.has(op) && distance(barrel, op.p)<95 && clearShot(barrel, op.p)) {igniteBody(op.p,killer);hurt.set(op, {...barrel,killer});}
    }
    for (const other of run.barrels) {
      if (!other.spent && other.kind!=='water' && distance(barrel,other)<115 && clearShot(barrel,other)) {
        other.spent = true;
        queue.push(other);
      }
    }
  }
  if(first.kind!=='water')sampleSound('fuel',first);
  for (const [op,barrel] of hurt) damagePlayer(28,op,'barrel blast',barrel);
  if (queue.length > 1) reactOnRadio('barrel');
}

function drawBattlefield() {
  for (const stain of run.stains) {
    const {x,y,r,angle,scorch} = stain;
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(angle);
    ctx.fillStyle = scorch ? '#0c0d0fd0' : '#6a1218c8';
    ctx.beginPath();
    ctx.ellipse(0,0,r*1.15,r*.62,0,0,TAU);
    ctx.fill();
    ctx.fillStyle = scorch ? '#1a1c18b0' : '#8a1e28aa';
    ctx.beginPath();
    ctx.ellipse(-r*.2,r*.1,r*.7,r*.28,0.4,0,TAU);
    ctx.fill();
    dot(-r*.84,r*.28,r*.28,scorch ? '#292822ad' : '#a12a349a');
    dot(r*.93,-r*.34,r*.18,'#7a1c2681');
    if (!scorch) {
      line(-r*.4,r*.05,r*.55,-r*.15,'#4a0e1490',2);
      line(r*.1,r*.2,r*.7,r*.05,'#5c121890',1.5);
    }
    ctx.restore();
  }
  for (const {x,y,angle,color} of run.bodies) {
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(angle);
    block(ctx,-13,-7,21,13,color,'#888076','#252722',2);
    line(-13,-4,-22,-7,'#48514f',4);
    line(-12,4,-22,7,'#48514f',4);
    line(-5,-7,4,-12,'#9d8b81',3);
    line(-3,6,7,10,'#9d8b81',3);
    block(ctx,8,-5,9,10,'#a58d79','#bd9f87','#53413b',2);
    ctx.restore();
  }
  drawFieldObjects();
  for (const barrel of run.barrels) {
    if (barrel.spent) continue;
    const {x,y} = barrel;
    if(usesFieldArt()){
      if(run.region.name==='Rail Depot')drawRailDrum(barrel);
      else if(run.region.name==='Midnight Pizza')drawPizzaCanister(barrel);
      else if(run.region.name==='Laboratory')drawLabCanister(barrel);
      else if(run.region.name==='Tundra')drawTundraDrum(barrel);
      else if(run.region.name==='Hospital')drawHospitalCanister(barrel);
      else if(run.region.name==='Harbor')drawHarborDrum(barrel);
      else drawJungleDrum(barrel);
      continue;
    }
    if(barrel.kind==='water'){
      block(ctx,x-12,y-12,24,23,'#3f8198','#9cdaea','#2b505f',4);
      ctx.fillStyle='#cfedf1';ctx.beginPath();ctx.moveTo(x,y-7);ctx.lineTo(x+4,y+2);ctx.arc(x,y+2,4,0,Math.PI);ctx.fill();continue;
    }
    if (!(jungleRoom() && DFArt.draw(ctx, 'prop.barrel.fuel', x, y+11, {scale:.7}))) {
      block(ctx,x-12,y-12,24,23,'#ad5136','#fbbb75','#69382d',4);
      ctx.fillStyle = '#3a3530';
      ctx.fillRect(x-12,y-7,24,3);
      ctx.fillRect(x-12,y+5,24,3);
    }
    ctx.fillStyle = '#ffd57f';
    ctx.font = 'bold 13px monospace';
    ctx.fillText('!',x-3,y+4);
  }
  for (const ring of run.blastRings) {
    const fade = ring.life/.36;
    glow(ring.x,ring.y,(ring.radius || 123)*(.4+(1-fade)*.6),(ring.color || '#ff953d')+Math.round(fade*165).toString(16).padStart(2,'0'));
    ctx.strokeStyle = (ring.color || '#ffd687')+Math.round(fade*210).toString(16).padStart(2,'0');
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(ring.x,ring.y,(ring.radius || 119)*(.2+(1-fade)*.8),0,TAU);
    ctx.stroke();
  }
}

function liveScore() {
  return (run.score || 0) + run.cleared * 1000 + run.bestStreak * 10;
}

function updateHud() {
  if (inSim) { emit('hud'); return; }
  paintHud();
}

function describeOverload() {
  switch (run.hero) {
    case 0:return `Dead air stuns the field for ${trained('long-timeout')?4.5:3} s. Stunned enemies take double damage.`;
    case 1:return `Feedback chains every shot for ${trained('long-feedback')?10:8} s.`;
    case 2:return `Blackout hides you for ${trained('long-night')?8:6} s. Melee executes on contact.`;
    case 3:return `Last stand grants invulnerability, unlimited ammo and double fire rate for ${trained('long-shift')?10:8} s.`;
  }
}

function paintEquipmentIcon(button,name,key,amount) {
  const signature = `${name}:${key}:${amount ?? ''}`;
  if (button.dataset.icon === signature) return;
  button.dataset.icon = signature;
  const icon = shopArt(name);
  icon.className = 'equipment-icon';
  const binding = document.createElement('kbd');
  binding.textContent = key;
  binding.setAttribute('aria-hidden','true');
  button.replaceChildren(binding,icon);
  if (amount !== undefined) {
    const count = document.createElement('span');
    count.textContent = `×${amount}`;
    button.append(count);
  }
  button.title = amount === undefined ? name : `${name} ×${amount}`;
  button.setAttribute('aria-label',button.title);
}

function paintMagazine(ammo) {
  const pips = $('ammoPips');
  const heat = !!heatSpec();
  const capacity = heat ? 10 : Math.min(12,Math.max(1,run.mag));
  const filled = heat ? Math.ceil((run.heat || 0)/10) :
    Math.ceil(capacity * clamp(ammo,0,run.mag)/run.mag);
  if (pips.dataset.capacity !== String(capacity)) {
    pips.replaceChildren(...Array.from({length:capacity},()=>document.createElement('i')));
    pips.dataset.capacity = capacity;
  }
  pips.classList.toggle('heat',heat);
  if (pips.dataset.filled === String(filled) && pips.dataset.paintCapacity === String(capacity)) return;
  pips.dataset.filled = filled;
  pips.dataset.paintCapacity = capacity;
  [...pips.children].forEach((pip,i)=>pip.classList.toggle('is-loaded',i<filled));
}

function paintHud() {
  const {p,wave,left,enemies,ammo,reserve} = run;
  const squad = run.squad;
  $('health').textContent = squad.length>1
    ? squad.map((op,index)=>`P${index+1} ${op.dead?'OUT':Math.ceil(op.p.hp)}`).join(' · ')
    : `${Math.ceil(p.hp)} / ${p.max}`;
  $('hp').max = p.max;
  $('hp').value = p.hp;
  $('armorStatus').textContent = wave>1 && run.armor ? `+${Math.ceil(run.armor)} armor` : '';
  const partner = squad[1];
  $('partner').textContent = partner && !partner.dead && partner.p.hp<=0 ? 'Stand near partner to revive' : '';
  $('wave').textContent = String((wave-1)%DFWaves.total+1).padStart(2,'0');
  $('depthUnit').textContent = run.visit ? 'Stop' : 'Wave';
  $('map').textContent = visitRoom()?.name ?? jungleRoom()?.name ?? run.region.name;
  $('remaining').textContent = run.visit ? '' : `${left+enemies.length} left`;
  const unsecured = run.unsecured?.length ?? run.unsecuredCount ?? 0;
  $('unsecured').hidden = !unsecured;
  $('unsecured').textContent = unsecured ? `${unsecured} unsecured` : '';
  const touchGuide = globalThis.matchMedia?.('(pointer:coarse)').matches;
  const seen=discoverControls();
  const drum=mode==='play' && !run.exit && !run.visit && findBarrel(run.squad?.[DFNet.role==='guest'?1:0]);
  const barrelAction=drum?.kind==='water'?'Douse fire':drum?'Shoot fuel':'Shoot barrel';
  $('touchBarrel').textContent=barrelAction;
  const bindings={reload:'R reload',dodge:'Shift dodge',melee:'V melee',barrel:'F '+barrelAction.toLowerCase(),
    'weapon-swap':'1–3 equip',throwable:'E select · G throw',overload:'T Overload',items:'Z/X/C supplies',airdrop:'Q ammo'};
  $('learnedKeys').textContent=['WASD move · Space fire',...seen.map(id=>bindings[id]).filter(Boolean)].join(' · ');
  $('learnedKeys').hidden=touchGuide;
  const firstShot=wave===1 && !run.fightStats?.shots;
  const teach=run.lesson?.until>run.elapsed ? run.lesson : null;
  $('combatPrompt').textContent=run.visit ? (run.visit.kind==='merchant'?'Approach the trader':'F · Open the cache') :
    run.perkTime>0 && run.perkNotice?.startsWith('RELAY') ? run.perkNotice :
    teach ? (touchGuide ? ({reload:'Tap Reload',dodge:'Tap Dodge',melee:'Tap Melee',barrel:'Tap '+barrelAction, 'weapon-swap':'Tap a gun on the belt', throwable:'Select a throwable, then tap Throw', overload:'Tap Overload', items:'Tap a supply on the belt', airdrop:'Tap the ammo drop to buy'})[teach.id] || teach.text : teach.id==='barrel'?'F · '+barrelAction:teach.text) :
    run.huntNotice?.until>run.elapsed ? run.huntNotice.text : firstShot ? (touchGuide?'Hold Fire to shoot':'Hold Space to fire') : wave===1 && run.elapsed<8 ? (touchGuide?'Drag the move stick':'WASD or arrows to move') : '';
  for (const [button,id] of [['touchReload','reload'],['touchDodge','dodge'],['touchMelee','melee'],['touchBarrel','barrel']]) {
    $(button).hidden=DFNet.role!=='guest' && !seen.includes(id) && !(id==='barrel' && drum?.kind==='water');
  }
  document.body.classList.toggle('field-cleared',mode==='play' && !!run.exit);
  $('exitAction').hidden = mode !== 'play' || !run.exit || DFNet.role === 'guest';
  syncExitClock();
  const standing = pitUnder(p.x,p.y,8);
  const striking = run.bolt && !run.bolt.hit;
  $('alert').hidden = !!run.exit || !(standing || striking || run.flicker>0 || run.jam>0);
  $('alert').textContent = striking?'Strike incoming':standing?'In a pit':run.flicker>0?'Lights out · Find a lamp':run.jam>0?'Aim jammed · Face your target':'';
  $('weapon').textContent = run.weapon;
  const unlimited = hasUnlimitedReserve();
  $('ammo').textContent = magazineReadout();
  const loaded = squad.length > 1 ? squad.map((op,i)=>`Player ${i+1} has ${op.ammo} loaded`).join(', ') : `${ammo} loaded`;
  $('ammo').setAttribute('aria-label',`${loaded}, ${unlimited ? 'unlimited' : reserve} reserve`);
  paintMagazine(ammo);
  $('practiceBadge').textContent = run.god ? 'Practice · GOD · Invincible' : run.practice ? 'Practice' : '';
  $('practiceBadge').hidden = !run.practice;
  $('status').textContent = run.exit ? '' : heatSpec() && run.heatLock ? 'Venting' : squad.some(op=>op.reload) ? 'Reloading' : !unlimited && ammo+reserve===0 ? 'Out of ammo' : '';
  $('belt').hidden = equippedGuns(run).length<2;
  for (const button of $('belt').children) button.setAttribute('aria-pressed',String(button.dataset.weapon===run.weapon));

  let carried = false;
  for (const [key,item] of Object.entries(consumables)) {
    const button = $('item'+key);
    const amount = run.stock[key];
    button.hidden = !amount;
    button.disabled = !amount || !item.available(run);
    if (amount) { carried = true; paintEquipmentIcon(button,item.name,key.toUpperCase(),amount); }
  }
  $('combatSupplies').hidden = !carried;
  const secondary = throwables[run.secondary];
  const amount = run.throwStock[run.secondary];
  $('secondaryControls').hidden = !seen.includes('throwable') || !Object.values(run.throwStock).some(Boolean);
  if (!$('secondaryControls').hidden) paintEquipmentIcon($('secondaryCycle'),secondary.name,'E',amount);
  $('secondaryThrow').disabled = !amount;

  $('powers').textContent = squad.flatMap((op,index)=>Object.entries(op.powers || {}).filter(([,seconds])=>seconds>0)
    .map(([key,seconds])=>`${squad.length>1?'P'+(index+1)+' ':''}${powers[key].name} ${Math.ceil(seconds)}s`)).join(' · ');
  const ammoDrop = $('callAmmoDrop');
  ammoDrop.hidden = !seen.includes('airdrop') || mode !== 'play' || !!(run.exit || run.visit) || DFNet.role === 'guest' || equippedGuns(run).every(hasUnlimitedReserve);
  if (!ammoDrop.hidden) {
    const {spec,blocked,remaining} = DFOverhaul.resupplyStatus(run,record);
    const exhausted = (run.resupplyCalls || 0) >= spec.limitPerWave;
    const label = exhausted ? 'Ammo drops used' : remaining > 0 ? `Ammo drop in ${remaining}s` : `Ammo drop [Q] · ${spec.cost} cr`;
    if (ammoDrop.textContent !== label) ammoDrop.textContent = label;
    ammoDrop.title = blocked || `Buy ${spec.rounds} reserve rounds`;
    ammoDrop.setAttribute('aria-disabled',String(!!blocked));
  }
  const notice = run.airdropNotice && run.elapsed<run.airdropNotice.until ? run.airdropNotice.text :
    run.cacheReceiptUntil > run.elapsed ? `Signal Cache · +${run.route.cache} credits` : '';
  if ($('airdropNotice').textContent !== notice) $('airdropNotice').textContent = notice;
  const overload = $('touchOverload');
  const active = run.overload && run.overloadTime>0;
  const ready = run.meter>=DFArmory.combo.meterFull;
  overload.hidden = !seen.includes('overload') || (!active && !ready);
  overload.disabled = !!active || DFNet.role==='guest';
  overload.textContent = active ? `${run.overload.name} · ${Math.ceil(run.overloadTime)}s` : 'T · Overload ready';
  $('loadout').hidden = mode!=='play' || run.visit || (
    $('belt').hidden && $('combatSupplies').hidden && $('secondaryControls').hidden && overload.hidden &&
    ammoDrop.hidden && !$('powers').textContent && !notice
  );
}

function line(x,y,toX,toY,color,width=1) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x,y);
  ctx.lineTo(toX,toY);
  ctx.stroke();
}

function glow(x,y,radius,color) {
  const light = ctx.createRadialGradient(x,y,0,x,y,radius);
  light.addColorStop(0,color);
  light.addColorStop(1,'transparent');
  ctx.fillStyle = light;
  ctx.fillRect(x-radius,y-radius,radius*2,radius*2);
}

function dot(x,y,r,color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x,y,r,0,TAU);
  ctx.fill();
}

const scenery = document.createElement('canvas');
scenery.width = W;
scenery.height = H;
// Apply the broadcast grade once to the backdrop. Combat signals retain their palette.
function cacheScenery() {
  const surface = scenery.getContext('2d');
  const style = DFStyles.find(style=>style.id===document.documentElement.dataset.broadcast) || DFStyles[0];
  surface.filter = style.filter;
  surface.drawImage(canvas,0,0);
}
// Paint static details once. A fixed seed keeps the yard consistent across runs.
function buildYard() {
  let seed = (run?.seed ?? 382979)+(run?.wave ?? 0)*19727+(run?.sector ?? 1)*8419;
  const random = () => {
    seed = (Math.imul(seed,1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  if (run?.visit) {
    paintVisitRoom(random);
    cacheScenery();
    return;
  }
  if (arena !== arenas[0]) {
    if (arena.kind==='hospital') paintHospital(random);
    else if (arena.kind) paintDistrict(random);
    else buildThemedArena(random);
    return;
  }
  ctx.fillStyle = arena.floor;
  ctx.fillRect(0,0,W,H);
  for (let i = 0; i < 14000; i++) {
    const x = random()*W;
    const y = random()*H;
    ctx.fillStyle = random() < .45 ? '#2a2e3228' : random() < .7 ? '#0a0c0e80' : '#3a342830';
    ctx.fillRect(x,y,random()*6+1,random()*2+1);
  }
  for (let i = 0; i < 70; i++) {
    let x = random()*W;
    let y = random()*H;
    for (let j = 0; j < 8; j++) {
      const dx = (random()-.5)*34;
      const dy = (random()-.5)*26;
      line(x,y,x+dx,y+dy,random() < .25 ? '#4a1a2088' : '#0d1014b0');
      x += dx;
      y += dy;
    }
  }
  for (let i = 0; i < 28; i++) {
    const x = 40 + random()*(W-80);
    const y = 36 + random()*(H-72);
    const width = 14 + random()*70;
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(random()*.4-.2);
    ctx.scale(1,.34);
    dot(0,0,width,random() < .3 ? '#3a101488' : '#080c1088');
    if (random() < .4) dot(-width*.1,-width*.08,width*.5,'#6a2a2230');
    ctx.restore();
  }
  for (let i = 0; i < 40; i++) {
    const x = random()*W;
    const y = random()*H;
    ctx.fillStyle = '#1a1e2288';
    ctx.fillRect(x,y,3+random()*9,2+random()*4);
  }
  ctx.strokeStyle = '#566053';
  ctx.lineWidth = 2;
  ctx.strokeRect(17,17,W-34,H-34);
  for (const [x,y] of [[W/2,29],[W/2,H-29],[29,H/2],[W-29,H/2]]) {
    ctx.save();
    ctx.translate(x,y);
    if (x !== W/2) ctx.rotate(Math.PI/2);
    ctx.fillStyle = '#131914';
    ctx.fillRect(-46,-14,92,28);
    for (let stripe=-40;stripe<40;stripe+=12) {
      line(stripe-2,10,stripe+5,-10,'#967448',4);
    }
    dot(-43,0,2,'#e8a76d');
    dot(43,0,2,'#e8a76d');
    ctx.restore();
  }
  ctx.strokeStyle = '#0d1510';
  ctx.lineWidth = 10;
  ctx.strokeRect(9,9,W-18,H-18);
  for (let x=28; x<W-20; x+=35) {
    line(x,7,x+9,23,'#72796c',2);
    line(x,H-7,x+9,H-23,'#72796c',2);
  }
  for (let y=29; y<H-20; y+=35) {
    line(7,y,23,y+9,'#72796c',2);
    line(W-7,y,W-23,y+9,'#72796c',2);
  }
  ctx.globalAlpha = .42;
  ctx.setLineDash([23,19]);
  line(55,322,1065,322,'#9f9267',3);
  line(540,38,540,602,'#787d67');
  ctx.setLineDash([]);
  ctx.globalAlpha = 1;
  for (const [i,box] of obstacles.entries()) {
    const {x,y,w,h} = box;
    ctx.fillStyle = '#05070acc';
    ctx.fillRect(x+10,y+14,w+8,h+10);
    ctx.fillStyle = ['#3a3834','#2f3432','#34383c','#403830'][i];
    ctx.fillRect(x,y,w,h);
    ctx.fillStyle = '#4a4e52';
    ctx.fillRect(x,y,w,7);
    ctx.strokeStyle = '#6a6e72';
    ctx.strokeRect(x+2,y+2,w-4,h-4);
    for (let px=x+8; px<x+w-4; px+=10) line(px,y+8,px,y+h-4,'#1a1e2275',2);
    ctx.fillStyle = '#c9b07a';
    ctx.font = 'bold 12px monospace';
    ctx.fillText(['SUPPLY','SUPPLY','RELAY 09','TOOLS'][i],x+10,y+h-11);
    line(x+4,y+h-4,x+w-4,y+h-4,'#080b08bd',3);
    for (let n = 7; n < w - 5; n += 14) {
      line(x+n,y+9,x+n+4,y+4,'#a8884899',2);
    }
    if (i === 2) {
      ctx.fillStyle = '#12161a';
      ctx.fillRect(x+23,y+25,58,38);
      for (let n = 0; n < 6; n++) line(x+29,y+31+n*4,x+74,y+31+n*4,'#3a4a48',2);
      dot(x+75,y+56,2,'#ff7754');
    }
  }
  for (const lamp of lamps) {
    glow(lamp.x,lamp.y,190,'#e0a45a55');
    ctx.fillStyle = '#1a1c18';
    ctx.fillRect(lamp.x-3,lamp.y-18,6,22);
    dot(lamp.x,lamp.y,8,'#141914');
    dot(lamp.x,lamp.y,3,'#ffe5a9');
  }
  cacheScenery();
}
function buildThemedArena(random) {
  const theme = arenas.indexOf(arena);
  ctx.fillStyle = arena.floor;
  ctx.fillRect(0,0,W,H);
  if (theme === 3 || theme === 4) {
    const tile = theme === 4 ? 39 : 72;
    for (let y=0; y<H; y+=tile) for (let x=0; x<W; x+=tile) {
      ctx.fillStyle = theme === 4 && (x/tile+y/tile)%2 ? '#303637' : theme === 4 ? '#816d5b' : '#49606a';
      ctx.fillRect(x,y,tile-2,tile-2);
    }
  }
  if (theme === 1) {
    paintJungleRoom();
    if (!jungleRoom()) {
      ctx.save();
      ctx.lineCap = 'round';
      for (const [color,width] of [['#162f2a',92],['#254941',72],['#3b6051',51]]) {
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.beginPath();
        ctx.moveTo(0,371);
        ctx.bezierCurveTo(330,213,588,373,1120,272);
        ctx.stroke();
      }
      ctx.restore();
    }
    for (let i=0;i<80;i++) {
      const x=random()*W;
      const edge = random()<.5 ? 22 : H-22;
      const y=edge+(random()-.5)*50;
      dot(x,y,9+random()*22,['#15392a','#28553a','#45673b','#69824a'][i%4]);
      line(x-6,y+4,x+6,y-5,'#7197516f',2);
    }
  } else if (theme === 2) {
    ctx.fillStyle = '#6c9bb5';
    ctx.beginPath();
    ctx.ellipse(562,313,242,129,-.17,0,TAU);
    ctx.fill();
    for (let i=0;i<39;i++) {
      const angle=random()*TAU;
      const r=random();
      const x=562+Math.cos(angle)*222*r;
      const y=313+Math.sin(angle)*109*r;
      line(x,y,x+28,y+6,'#e7faff8e',2);
      line(x+19,y+4,x+28,y-7,'#d2e9f398',1);
    }
    for (const x of [108,277,581,738,1010]) {
      for (const y of [60,H-55]) {
        ctx.fillStyle = '#315775';
        ctx.beginPath();
        ctx.moveTo(x-19,y+19);ctx.lineTo(x,y-28);ctx.lineTo(x+18,y+19);
        ctx.closePath();ctx.fill();
        line(x-12,y+4,x,y-26,'#e4f4f8',4);
      }
    }
  } else if (theme === 3) {
    for (const y of [70,330,560]) {
      line(34,y,1086,y,'#233743',15);
      line(34,y-3,1086,y-3,'#73aaba6b',2);
      for (let x=55; x<W-30; x+=44) line(x,y-7,x,y+7,'#91c0c066',2);
    }
    for (const [x,y] of [[365,191],[739,316],[1008,243]]) {
      glow(x,y,100,'#6de6b826');
      for (let i=0;i<15;i++) {
        const px=x+(random()-.5)*121, py=y+(random()-.5)*87;
        line(px,py,px+9,py-8,'#a6e1dbaa',2);
      }
    }
    ctx.fillStyle = '#9ec6c0';
    ctx.font = 'bold 19px monospace';
    ctx.fillText('CONTAINMENT / 03',470,67);
  } else {
    ctx.fillStyle = '#692c37';
    ctx.fillRect(418,37,284,105);
    for (let x=424;x<698;x+=14) line(x,39,x,102,'#b35b6963',5);
    ctx.fillStyle = '#dfad83';
    ctx.font = 'bold 21px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('MIDNIGHT PIZZA',560,105);
    ctx.textAlign = 'start';
    ctx.strokeStyle = '#c98e6780';
    ctx.lineWidth = 6;
    ctx.strokeRect(420,39,280,102);
    for (const [x,y] of [[146,535],[232,529],[954,95],[1027,94]]) {
      block(ctx,x,y,31,40,'#41416d','#ce699b','#292b48',5);
      ctx.fillStyle = '#80efd2';
      ctx.fillRect(x+7,y+7,17,11);
      dot(x+21,y+26,3,'#ffba65');
    }
  }
  for (let i=0; i<3000; i++) {
    const x=random()*W, y=random()*H;
    ctx.fillStyle = theme === 2 ? '#e1f5fa51' : '#05100c30';
    ctx.fillRect(x,y,random()*7+1,random()*3+1);
  }
  for (let i=0; i<90; i++) {
    const x=random()*W, y=random()*H;
    if (theme === 1) {
      glow(x,y,30+random()*35,'#a6bb4227');
      for (let n=0;n<5;n++) line(x,y,x+(random()-.5)*27,y-random()*15,'#63864b',2);
    } else if (theme === 2) {
      line(x,y,x+25,y-5,'#c6ece4',1.1);
      line(x+9,y-2,x+17,y+6,'#dff7f6',1);
    } else {
      const color = theme === 3 ? '#8fc8bd62' : '#3a242cb2';
      line(x,y,x+8,y+4,color,2);
    }
  }
  for (const {x,y,w,h} of obstacles) {
    ctx.fillStyle = '#080f13a8';
    ctx.fillRect(x+9,y+10,w,h);
    if (theme === 1) {
      ctx.fillStyle = '#38462b';
      ctx.fillRect(x,y,w,h);
      const columns = Math.ceil(w/39);
      const rows = Math.ceil(h/27);
      const cell = w/columns;
      if (jungleRoom() && DFArt.draw(ctx, 'prop.fern', x+cell/2, y+h*.8, {scale:cell/48})) {
        for (let row=0;row<rows;row++) {
          for (let col=0;col<columns;col++) {
            const scale = cell/48*(.82+random()*.26);
            const fernX = x+(col+.5+(random()-.5)*.32)*cell;
            const fernY = y+Math.max(32*scale,(row+.85+random()*.15)*h/rows);
            DFArt.draw(ctx, 'prop.fern', fernX, fernY,
              {scale, flipX:(row+col)%2 === 1, alpha:.76+random()*.24});
          }
        }
      } else {
        for (let i=0;i<90;i++) {
          dot(x+random()*w,y+random()*h,4+random()*14,['#43562b','#55713c','#698849','#293e29'][i%4]);
        }
      }
    } else if (theme === 2) {
      ctx.fillStyle = '#456484';
      ctx.fillRect(x,y,w,h);
      ctx.fillStyle = '#b9dbea';
      ctx.fillRect(x+3,y+3,w-6,h-13);
      for (let i=8;i<w-8;i+=17) line(x+i,y+5,x+i+8,y+h-12,'#e6fbff70',2);
    } else if (theme === 3) {
      ctx.fillStyle = '#253139';
      ctx.fillRect(x,y,w,h);
      ctx.strokeStyle = '#749ca2';
      ctx.strokeRect(x+3,y+3,w-6,h-6);
      for (let i=14;i<w-7;i+=13) {
        line(x+i,y+12,x+i,y+h-12,'#93c2bc55',2);
        dot(x+i,y+8,2,'#a6ffd1');
      }
      glow(x+w/2,y+h/2,Math.min(w,h)*.48,'#70eab451');
    } else {
      ctx.fillStyle = '#732d36';
      ctx.fillRect(x,y,w,h);
      ctx.fillStyle = '#c28d69';
      ctx.fillRect(x+5,y+5,w-10,h-10);
      for (let i=21;i<w-10;i+=30) {
        dot(x+i,y+h/2,11,'#e6c8a2');
        dot(x+i,y+h/2,7,'#b5603c');
        dot(x+i-2,y+h/2+2,2,'#793934');
      }
    }
  }
  ctx.strokeStyle = '#121a1ed0';
  ctx.lineWidth = 12;
  ctx.strokeRect(8,8,W-16,H-16);
  cacheScenery();
}
buildYard();
DFArt.ready?.then(loaded => {
  if (!loaded) return;
  if (jungleRoom()) buildYard();
  if (['outpost','armory','bunker'].includes(mode)) refreshShopStatus(mode === 'bunker');
});

function block(surface,x,y,w,h,front,top,side,depth) {
  surface.fillStyle = side;
  surface.fillRect(x+depth,y-depth,w,h);
  surface.fillStyle = front;
  surface.fillRect(x,y,w,h);
  surface.fillStyle = top;
  surface.beginPath();
  surface.moveTo(x,y);
  surface.lineTo(x+depth,y-depth);
  surface.lineTo(x+w+depth,y-depth);
  surface.lineTo(x+w,y);
  surface.closePath();
  surface.fill();
}

function drawAttackWarning(enemy) {
  const {x,y,r,type,windup,attackAngle:angle} = enemy;
  const boss = bosses.includes(type);
  const shock = (type === 'gatekeeper' || enemy.pattern==='gatekeeper') && !enemy.nextCharge;
  const radialBoss = type === 'choir' || type === 'inlawBoss' || enemy.pattern==='choir';
  if ((!windup && !enemy.active) || !Number.isFinite(angle)) return;
  if((type==='sailor' || type==='phantom') && enemy.intent){drawContactTell(enemy);return;}
  if(bossSheets[type]?.moves || type==='packRaptor'){drawBossTell(enemy);return;}
  if(newEncounters[enemy.type] && enemy.intent){drawEncounterTell(enemy);return;}
  if(enemy.intent){drawRoleTell(enemy);return;}
  if (type==='brawler') {
    ctx.fillStyle = '#ff68514f';
    ctx.beginPath();
    ctx.moveTo(x,y);
    ctx.arc(x,y,66,angle-1.16,angle+1.16);
    ctx.closePath();
    ctx.fill();
  }
  if (radialBoss) {
    for (let i=0;i<14;i++) {
      const a=enemy.attackAngle+i*TAU/14;
      line(x+Math.cos(a)*35,y+Math.sin(a)*35,x+Math.cos(a)*128,y+Math.sin(a)*128,enemySignals.attack+'94',1.6);
    }
  }
  if (type === 'inlaw' || radialBoss || type === 'carol') {
    ctx.strokeStyle = enemySignals.attack;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x,y,35+(1-windup/.78)*62,0,TAU);
    ctx.stroke();
  }
  const color = enemySignals.attack;
  const chargeScale = enemy.frenzied ? frenzied.speedMultiplier : 1;
  const length = enemy.lunge ? enemy.lunge.speed*enemy.lunge.seconds*chargeScale+r : (shock ? 355 : type === 'spitter' ? 320 : boss ? 205*chargeScale : 111*chargeScale);
  if ((type === 'gatekeeper' || enemy.pattern==='gatekeeper' || enemy.pattern==='ram') && !shock) {
    const ax = Math.cos(angle), ay = Math.sin(angle);
    ctx.fillStyle = '#e85a2940';
    ctx.beginPath();
    ctx.moveTo(x - ay*r,y + ax*r);
    ctx.lineTo(x + ay*r,y - ax*r);
    ctx.lineTo(x + ax*length + ay*r,y + ay*length - ax*r);
    ctx.lineTo(x + ax*length - ay*r,y + ay*length + ax*r);
    ctx.closePath();
    ctx.fill();
  }
  ctx.save();
  ctx.setLineDash([5,7]);
  if (type === 'ram' || enemy.lunge) {
    const angle = enemy.attackAngle;
    const ax = Math.cos(angle), ay = Math.sin(angle);
    for (const side of [-1,1]) {
      const x0 = x-ay*r*side, y0 = y+ax*r*side;
      const span = enemy.lunge ? length : 360*chargeScale;
      line(x0,y0,x0+ax*span,y0+ay*span,'#ffae6e',2);
    }
  }
  for (const offset of shock ? [-.38,-.19,0,.19,.38] : type === 'wake' ? [-.22,0,.22] : [0]) {
    line(x,y,x+Math.cos(angle+offset)*length,y+Math.sin(angle+offset)*length,color,boss ? 3.6 : 3);
  }
  ctx.restore();
  dot(x,y,4,color);
}

function drawCombatCue(cue) {
  const {kind,x,y,r,angle,life} = cue;
  ctx.save();
  ctx.translate(x,y);
  const reduced = record.career?.reducedMotion;
  ctx.globalAlpha = reduced ? 1 : Math.min(1,life * 7);
  if(kind==='ward'){
    if(!attackPressure()){
      ctx.strokeStyle='#9be9c2';ctx.lineWidth=3;
      ctx.beginPath();ctx.moveTo(-8,-r-18);ctx.lineTo(8,-r-18);ctx.lineTo(7,-r-8);ctx.lineTo(0,-r-2);ctx.lineTo(-7,-r-8);ctx.closePath();ctx.stroke();
      ctx.fillStyle='#d0ffe4';ctx.font='bold 12px monospace';ctx.textAlign='center';ctx.fillText('+'+cue.amount,0,-r-23);
    }
  }else if (kind === 'slash') {
    ctx.strokeStyle = '#171c20';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(0,0,r,angle-cue.arc,angle+cue.arc);
    ctx.stroke();
    ctx.strokeStyle = cue.color || '#ffe2a6';
    ctx.lineWidth = 4;
    ctx.stroke();
  } else if (kind === 'execute') {
    ctx.textAlign = 'center';
    ctx.font = 'bold 18px monospace';
    ctx.strokeStyle = '#151a14';
    ctx.lineWidth = 4;
    const reward = `+${cue.amount ?? 8} AMMO`;
    ctx.strokeText(reward,0,-r-17);
    ctx.fillStyle = '#fff0b1';
    ctx.fillText(reward,0,-r-17);
  } else if (kind === 'kill') {
    ctx.rotate(angle);
    ctx.fillStyle = '#1c1518';
    const scale = reduced ? .75 : .55 + life * .55;
    ctx.scale(scale,scale);
    ctx.fillRect(-r,-r*.52,r*1.42,r*1.04);
    ctx.fillRect(r*.45,-r*.4,r*.55,r*.8);
    line(-r,r*.51,r,r*.51,'#ebaa90',3);
    line(-r,-r*.51,-r,r*.51,'#ebaa90',3);
  } else if (kind === 'dodge') {
    ctx.strokeStyle = '#b7f9fd';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(0,0,r+8,r+5,0,0,TAU);
    ctx.stroke();
  } else if (kind === 'block') {
    ctx.rotate(angle);
    line(-8,-11,5,0,'#9fe1ff',4);
    line(5,0,-8,11,'#9fe1ff',4);
    line(-12,-6,-4,0,'#f1faff',3);
    line(-4,0,-12,6,'#f1faff',3);
  } else {
    line(-5,-5,5,5,'#fff0c4',4);
    line(5,-5,-5,5,'#fff0c4',4);
  }
  ctx.restore();
}

let enemyFlash;
function drawEnemySprite(id, frame, size, scale, flipX, ground, hit) {
  const options = {frame, scale, flipX};
  if (!DFArt.draw(ctx, id, 0, ground, options)) return false;
  if (!hit) return true;

  if (!enemyFlash) enemyFlash = document.createElement('canvas').getContext('2d');
  const layer = enemyFlash.canvas;
  if (layer.width !== size) layer.width = layer.height = size;
  else enemyFlash.clearRect(0, 0, size, size);
  DFArt.draw(enemyFlash, id, size/2, size, {frame, flipX});
  enemyFlash.globalCompositeOperation = 'source-in';
  enemyFlash.fillStyle = '#fff0c9';
  enemyFlash.fillRect(0, 0, size, size);
  enemyFlash.globalCompositeOperation = 'source-over';
  ctx.save();
  ctx.globalAlpha *= .65;
  const length = size * scale;
  ctx.drawImage(layer, -length/2, ground-length, length, length);
  ctx.restore();
  return true;
}

function drawEnemy(enemy) {
  if(enemy.away>0)return;
  const {x,y,r,angle,type,hit,phase,female} = enemy;
  const guest = guestLooks[type];
  const boss = bosses.includes(type);
  if (enemy.windup > 0 || enemy.charge > 0) glow(x,y,r*2.4,enemySignals.attack+'80');
  else if (specials.includes(type)) glow(x,y,r*2.5,enemySignals.variant+'38');
  if (boss) glow(x,y,90,enemy.recovery > 0 ? '#ffd59480' : '#9475fa64');
  if (enemy.elite && DFWaves.elites[enemy.elite]) {
    ctx.save();
    ctx.strokeStyle = enemySignals.variant;
    ctx.lineWidth = enemySignals.outlineWidth;
    ctx.setLineDash(enemySignals.outlineDash);
    ctx.beginPath();
    ctx.ellipse(x,y-r*.3,r*1.6,r*1.9,0,0,TAU);
    ctx.stroke();
    ctx.restore();
    if (distance(enemy,run.p) <= (trained('scouting-report')?520:260)) {
      ctx.save();ctx.fillStyle='#ffe394';ctx.font='bold 15px monospace';ctx.textAlign='center';ctx.fillText('◆',x,y-r*2-9);ctx.restore();
    }
  }
  if (type === 'shade' && run?.flicker > 0 && livingOps().every(op => distance(enemy, op.p) > 170)) return;
  ctx.save();
  ctx.translate(x,y);
  if (!boss) ctx.scale(1.26,1.26);
  if (type === 'shade' && run && isCloaked(enemy)) ctx.globalAlpha = .19;
  ctx.fillStyle = '#10171496';
  ctx.fillRect(-r*.62,r*.62,r*1.8,r*.62);
  const canDraw = DFArt.ready && run && !enemy.armsLost && !enemy.helmetGone && !enemy.doused && !enemy.lost && !enemy.flayed;
  const ground = r*.96;
  if (enemy.frenzied) {
    // A broken, angular contour stays legible with motion and sound disabled.
    ctx.save();
    ctx.strokeStyle = frenzied.outlineColor;
    ctx.lineWidth = frenzied.outlineWidth;
    ctx.beginPath();
    for (const side of [-1,1]) {
      ctx.moveTo(side*r*.45,-r*2.45);
      ctx.lineTo(side*r*1.1,-r*2.1);
      ctx.lineTo(side*r*1.36,-r*.97);
      ctx.lineTo(side*r*1.13,-r*.9);
      ctx.moveTo(side*r*1.46,-r*.72);
      ctx.lineTo(side*r*1.26,r*.7);
      ctx.lineTo(side*r*.55,r);
    }
    ctx.stroke();
    ctx.restore();
  }
  if (!boss && type !== 'shade') {
    ctx.strokeStyle = '#829a8652';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0,r*.83,r*.91,r*.29,0,0,TAU);
    ctx.stroke();
  }
  const family = enemyRoles[type]?.stats && enemyRoles[type].sprite ? enemyRoles[type].sprite : female && ['drifter','runner'].includes(type) ? 'female' :
    {runner:'drifter',sprinter:'drifter',brawler:'clown',warden:'armored',heavy:'strong',
      choir:'cheeseburger',ram:'bigfoot',inlawBoss:'inlaw',packRaptor:'raptor'}[type] || type;
  const bob = record.career.reducedMotion || enemy.windup ? 0 : Math.sin(animation*12+phase)*1.15;
  const openPatty=type==='choir' && enemy.bossPhase>0;
  if(openPatty){ctx.save();ctx.beginPath();ctx.rect(-r*2,-r*.78,r*4,r*3);ctx.clip();}
  const painted = canDraw && !enemy.shieldGone && !enemy.headGone && drawEnemySprite(`enemy.field.${family}`,0,96,
    r*(boss?3.75:3.4)/96,Math.cos(angle)<0,ground+bob,hit);
  if(openPatty)ctx.restore();
  const bush = canDraw && type === 'gatekeeper' &&
    drawEnemySprite('boss.gatekeeper.bush',0,128,r*3.5/128,false,ground,hit);
  if(huntContacts[type])paintContact(ctx,type,0,r*.88,r*3.1);
  else if(newEncounters[type])drawEncounterBody(enemy);
  else if(type==='gatekeeper' && enemy.doused){
    block(ctx,-r*.6,-r*.2,r*1.2,r,'#47372c','#6a594b','#342923',5);
    for(const side of [-1,1]){line(0,0,side*r,-r*1.6,'#554638',9);line(side*r*.6,-r,side*r*1.35,-r*1.16,'#796452',5);}
  } else if (!painted && !bush && type!=='dog') drawEnemyBody(enemy,guest,boss);
  drawBossDetails(enemy);
  if(enemy.rival){
    ctx.save();ctx.strokeStyle="#ffe394";ctx.lineWidth=3;ctx.beginPath();
    for(const side of [-1,1]){ctx.moveTo(side*r*1.1,-r);ctx.lineTo(side*r*1.5,-r*.6);ctx.lineTo(side*r*1.1,-r*.2);}
    ctx.stroke();ctx.restore();
    line(-r*.6,-r*1.5,r*.4,-r*.6,'#eac3a3',3);
    if(!attackPressure() && enemy.tauntUntil>run.elapsed){
      ctx.font='bold 15px monospace';ctx.textAlign='center';ctx.fillStyle='#f3dec0';
      ctx.fillText(rivalRules.taunts[enemy.rival.seed%rivalRules.taunts.length],0,r*2.4);
    }
  }
  drawRoleDetails(enemy);
  if(enemy.streamUntil && enemy.streamUntil>run?.elapsed){
    ctx.fillStyle='#deb7e7';ctx.font='bold 16px monospace';ctx.fillText('♥',-5,-r*2);
  }
  // Two fast families share a Drifter base. A trailing scarf and swept quills
  // distinguish them even when the movement cue is paused or reduced.
  if (type === 'runner' || type === 'sprinter') {
    ctx.save();
    ctx.scale(Math.cos(angle)<0 ? -1 : 1,1);
    ctx.fillStyle = type==='runner' ? '#ceb572' : '#adc0af';
    ctx.beginPath();
    if (type==='runner') {
      ctx.moveTo(-r*.3,-r); ctx.lineTo(-r*1.5,-r*1.5);
      ctx.lineTo(-r*1.1,-r*.6); ctx.lineTo(0,-r*.7);
    } else {
      ctx.moveTo(0,-r*.7); ctx.lineTo(-r*1.6,-r*1.8);
      ctx.lineTo(-r*.7,-r*.5); ctx.lineTo(-r*1.65,-r*.8); ctx.lineTo(-r*.6,r*.1);
    }
    ctx.closePath();ctx.fill();ctx.restore();
  }
  if (painted && type==='guard' && !enemy.shieldGone && !enemy.stun) {
    ctx.strokeStyle = '#a4deef';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0,0,r*1.17,angle-1,angle+1);
    ctx.stroke();
  }
  if (enemy.flayed) {
    ctx.fillStyle = enemySignals.blood+'cc';
    ctx.fillRect(-r*.5, -r*.02, r, r*.5);
    ctx.strokeStyle = '#f3d5c8';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-r*.15, r*.08);
    ctx.lineTo(r*.2, r*.32);
    ctx.stroke();
  }
  for (const hole of enemy.holes || []) {
    ctx.fillStyle = '#0c0404';
    ctx.strokeStyle = '#2a0808';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(hole.x, hole.y, Math.max(2.2, r * .18), Math.max(1.5, r * .12), 0, 0, TAU);
    ctx.fill();
    ctx.stroke();
    if (enemy.bleed > 0) {
      ctx.fillStyle = enemySignals.blood;
      ctx.fillRect(hole.x - 1, hole.y + r * .08, 2, r * .35);
    }
  }
  ctx.restore();
}

function drawEnemyBody(enemy, guest, boss) {
  const {r,angle,type,hit,phase,female} = enemy;
  if (type === 'cleaver') {
    const skin = hit ? '#fff0c9' : '#a28d66';
    block(ctx,-r,-r*.34,2*r,r*.82,'#794c38','#d89767','#392622',3);
    for (const side of [-1,1]) {
      line(side*r*.7,0,side*r*1.45,r*.62,skin,4);
      line(side*r*.65,-r*.1,side*r*1.2,-r*.55,skin,4);
    }
    block(ctx,-r*.41,-r*.72,r*.82,r*.72,skin,'#d5bf92','#514940',2);
    block(ctx,r*.8,-r*.75,r*.64,r*.37,'#9eaba9','#edf0e1','#374143',2);
    return;
  }
  const stride = Math.sin(animation * (type === 'runner' ? 16 : 11) + phase) * r*.2;
  const skin = hit ? '#fff0c9' : guest ? guest.face : boss ? '#a999ce' : type === 'spitter' ? '#a8cb70' : '#a2a77a';
  const coat = female ? '#a45f79' : enemyStats[type].color;
  for (const side of [-1,1]) {
    const armGone = (enemy.armsLost && (side<0 || enemy.armsLost===2)) || (enemy.lost === 'left' && side < 0) || (enemy.lost === 'right' && side > 0);
    if (!armGone) {
      const arm = side*r*.78 - r*.18;
      block(ctx,arm,r*.02+side*stride,r*.32,r*.72,enemy.flayed ? '#6e221c' : skin,'#c2c597','#52614f',2);
    } else {
      ctx.fillStyle = '#4a1210';
      ctx.fillRect(side*r*.55, r*.05, r*.22, r*.2);
    }
    if (!(enemy.lost === 'leg' && side > 0)) block(ctx,side*r*.32-r*.18,r*.54+side*stride,r*.35,r*.45,'#343637','#53524a','#232429',2);
  }
  block(ctx,-r*.62,-r*.02,r*1.24,r*.73,coat,'#b4979c','#42353c',r*.19);
  if (female) {
    for (const side of [-1,1]) {
      const chest = side*r*.33;
      dot(chest,r*.35,r*.43,'#5e374b');
      dot(chest,r*.30,r*.38,'#c77896');
      line(chest-r*.17,r*.12,chest+r*.11,r*.09,'#efb0b9',2.4);
    }
    ctx.fillStyle = '#673948';
    ctx.fillRect(-r*.33,r*.64,r*.66,r*.21);
  }
  const width = boss ? r*1.36 : r*1.13;
  block(ctx,-width/2,-r*.91,width,r*.98,skin,'#ccd09a','#647451',r*.25);
  const eyes = boss ? '#ebdbff' : '#ff9a6b';
  const look = Math.cos(angle)*r*.13;
  for (const side of [-1,1]) {
    ctx.fillStyle = '#392d36';
    ctx.fillRect(look+side*r*.25-r*.13,-r*.57,r*.25,r*.24);
    ctx.fillStyle = eyes;
    ctx.fillRect(look+side*r*.25-r*.08,-r*.52,r*.13,r*.1);
  }
  ctx.fillStyle = '#3c3430';
  ctx.fillRect(look-r*.18,-r*.18,r*.38,r*.14);
  if (type === 'guard' && !enemy.shieldGone) {
    ctx.save();
    ctx.rotate(angle);
    block(ctx,r*.45,-r*.86,r*.48,r*1.62,'#497c98','#b7e7f3','#263f55',3);
    ctx.restore();
  }
  if (type === 'sprinter') {
    for (const i of [-1,1]) line(-r*.9,i*r*.55,-r*1.65,i*r*.38,'#f39263',3);
  }
  if (type === 'brawler') {
    for (const i of [-1,1]) block(ctx,i*r*.75-r*.22,r*.31,r*.46,r*.45,'#b6523e','#ff9374','#63392c',3);
  }
  if (type === 'choir') {
    for (const x of [-.43,0,.43]) block(ctx,x*r-r*.13,-r*1.2,r*.25,r*.45,'#754b83','#e9b4ea','#422948',3);
  }
  if (type === 'ram') {
    for (const side of [-1,1]) block(ctx,side*r*.61-r*.14,-r*1.25,r*.32,r*.69,'#c38461','#ffe0a0','#8f4d3e',4);
  }
  if (boss || type === 'heavy' || type === 'warden') {
    for (const side of [-1,1]) {
      if(enemy.armsLost && (side<0 || enemy.armsLost===2))continue;
      block(ctx,side*r*.86-r*.22,-r*.38,r*.48,r*.49,boss ? '#6a527f' : '#4e4b48','#ab91bf','#342b42',r*.16);
    }
  }
  if (guest) {
    block(ctx,-r*.66,-r*.99,r*1.32,r*.28,guest.hair,guest.face,'#221f1e',2);
    if (type === 'saint') {
      block(ctx,-r*.5,-r*.72,r,r*.34,'#d5dee4','#f4f7f8','#1c242c',2);
      line(-r*.2,-r*.62,r*.2,-r*.62,'#243038',2);
    }
    if (type === 'wake') {
      ctx.fillStyle = enemySignals.wakeTrim;
      ctx.beginPath();
      ctx.moveTo(0,-r*.2);
      ctx.lineTo(r*.9,r*.55);
      ctx.lineTo(-r*.9,r*.55);
      ctx.closePath();
      ctx.fill();
    }
    if (type === 'mile') line(-r*.7,r*.2,r*.7,r*.95,'#1a1e24',4);
    if (type === 'carol') {
      ctx.strokeStyle = '#d7b4ea';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0,0,r*.85,0,TAU);
      ctx.stroke();
    }
  }
  if (type === 'volt' || type === 'squirrel') {
    const fur = type === 'volt' ? '#f0b24e' : '#9d6c49';
    for (const side of [-1,1]) block(ctx,side*r*.48-r*.15,-r*1.31,r*.31,r*.46,fur,'#f5ce82','#4b372d',2);
    if (type === 'squirrel') block(ctx,r*.64,-r*.84,r*.68,r*1.35,'#885e48','#d5986a','#553c30',4);
  }
  if (type === 'inlaw' || type === 'inlawBoss' || type === 'choir' || type === 'carol') {
    block(ctx,-r*.57,-r*1.02,r*1.1,r*.29,'#c9bdab','#f0e5cb','#786b6c',3);
    line(-r*.45,-r*.48,r*.48,-r*.48,'#e497da',3);
  }
  if (type === 'spitter') glow(0,0,19,'#b8fb6548');
}

function flashlightScale(state) {
  return ([1,1.4,1.5,1.6][state?.cards?.nightlight] || 1)*(1+DFOverhaul.vitalBonus(state,'beam'));
}

function addReserve(state,rounds) {
  state.reserve=Math.min(state.reserveCapacity ?? Infinity,state.reserve+rounds);
}

function drawPlayer(op) {
  const p = op.p || op;
  ctx.save();
  ctx.translate(p.x,p.y);
  const flickering = op.invuln && Math.floor(animation*21)%2;
  ctx.globalAlpha = op.dead ? .35 : flickering ? .52 : 1;
  const concealed=op.hidden || (run?.overload?.name==='Blackout' && op.hero===run.hero);
  if (concealed) ctx.globalAlpha*=.55;
  dot(-3,8,20,'#0a0b09a0');
  if (op.slingCharge>0) {
    ctx.strokeStyle='#a3edff';ctx.lineWidth=2;ctx.beginPath();
    ctx.arc(0,1,25,-Math.PI/2,-Math.PI/2+TAU*op.slingCharge/tuning.chargeTime);ctx.stroke();
  }
  const index = op.hero ?? (mode === 'title' || mode === 'dead' ? selectedHero : run.hero);
  ctx.save();
  ctx.scale(Math.cos(p.angle) < 0 ? -1 : 1,1);
  paintHero(ctx,index);
  ctx.restore();
  if (op.down && p.hp <= 0 && !op.dead) {
    ctx.strokeStyle = '#ffb067';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0,0,22,0,TAU);
    ctx.stroke();
  }
  if(usesFieldArt())drawFieldPowerTimers(op);
  ctx.rotate(p.angle);
  const weaponName = run?.weapon ?? 'Service pistol';
  const length = {'Service pistol':15,'Arc carbine':23,'Rivet SMG':21,'Breach shotgun':27,'Scout rifle':31,'Bazooka':39,'Grenade launcher':28,'Cat bomb catapult':31}[weaponName] ?? (gunRole(weaponName)==='sidearm' ? 18 : 28);
  const heavy = weapons[weaponName].impact || weapons[weaponName].throw;
  const mount = index === 2 ? 8 : 12;
  const fieldGunLength=usesFieldArt() && fieldGunLengths[weaponName];
  let pistolArt = false;
  if (fieldGunLength){
    drawFieldWeapon(weaponName,mount,7,Math.min(6,(op.fire || 0)*20));
    pistolArt=true;
  } else if (DFArt.ready && jungleRoom() && weaponName === 'Service pistol') {
    ctx.save();
    ctx.translate(mount, 8.5);
    ctx.rotate(Math.PI/2);
    pistolArt = DFArt.draw(ctx, 'wpn.pistol.held', 0, 0, {scale:length/32});
    ctx.restore();
  }
  if (DFCharacters.guns[weaponName]) {
    ctx.save();ctx.translate(mount,3);ctx.scale(.62,.62);ctx.translate(-10,-13);
    drawSignatureIcon(ctx,weapons[weaponName].style);ctx.restore();
  } else if (!pistolArt) {
    block(ctx,mount,5,length,heavy?11:7,'#10171b',weapons[weaponName].color,'#172830',heavy?4:2);
  }
  if (op.flash) {
    ctx.fillStyle = '#ffe0a0';
    ctx.fillRect(mount+(fieldGunLength || length),3,11,9);
    ctx.fillRect(mount+(fieldGunLength || length)-2,5,17,4);
  }
  ctx.restore();
}

function paintHero(surface,id) {
  const disc = (x,y,rx,ry,color) => {
    surface.fillStyle = color;
    surface.beginPath();
    surface.ellipse(x,y,rx,ry,0,0,TAU);
    surface.fill();
  };
  const facet = (points,color) => {
    surface.fillStyle = color;
    surface.beginPath();
    surface.moveTo(...points[0]);
    for (const point of points.slice(1)) surface.lineTo(...point);
    surface.closePath();
    surface.fill();
  };
  const plate = (x,y,w,h,fill,light,shadow) => block(surface,x,y,w,h,fill,light,shadow,3);
  const eyes = (span,y) => {
    for (const side of [-1,1]) disc(side*span,y,1.7,2.6,'#232127');
  };

  if (id === 0) {
    plate(-15,13,30,10,'#283849','#5a6471','#171f2b');
    plate(-13,3,26,15,'#25364a','#586980','#141d2d');
    plate(-4,4,8,11,'#c0b6a0','#e1d4b8','#625d54');
    for (const side of [-1,1]) {
      disc(side*15,6,5,5,'#bb805e');
      disc(side*16,11,4.7,4,'#202c42');
      plate(side*11-4,15,8,7,'#9a352e','#c15c46','#522621');
    }
    plate(-12,-18,24,21,'#d5a078','#f0c19a','#86573f');
    plate(-14,-25,28,12,'#a62f37','#d85a56','#50252a');
    facet([[-8,-24],[7,-24],[11,-14],[-10,-14]],'#f1e9d6');
    // Relay Rats cap badge, ears over a diamond.
    facet([[-5,-20],[0,-23],[5,-20],[0,-16]],'#235754');
    disc(-2,-22,1.4,1.3,'#235754');disc(2,-22,1.4,1.3,'#235754');
    facet([[-13,-15],[16,-15],[19,-11],[5,-9],[-14,-11]],'#ce514d');
    eyes(4.6,-6);
    facet([[-8,-9],[-3,-7],[-3,-5],[-8,-7]],'#3a2e29');
    facet([[8,-9],[3,-7],[3,-5],[8,-7]],'#3a2e29');
    for (const x of [-9,0,9]) {
      disc(x,16,4,4,'#153e49');
      disc(x,15.5,2.7,2.7,'#66e8ec');
      disc(x-.8,14.6,.8,.8,'#edffff');
    }
    return;
  }

  if (id === 1) {
    plate(-11,17,9,8,'#62402e','#947254','#362822');
    plate(2,17,9,8,'#62402e','#947254','#362822');
    plate(-13,3,26,12,'#297874','#63bbb1','#21484b');
    for (const side of [-1,1]) disc(side*14,11,5,4.4,'#69442e');
    const shell = [[-14,-20],[-7,-26],[7,-26],[16,-20],[20,-10],[18,1],[11,8],[-10,8],[-19,0],[-20,-10]];
    facet(shell,'#24484b');
    facet([[-14,-19],[-7,-25],[7,-25],[16,-18],[18,-10],[16,0],[11,6],[-10,6],[-17,-1],[-18,-10]],'#4e948f');
    facet([[-14,-19],[-7,-25],[7,-25],[12,-21],[5,-18],[-7,-19],[-16,-9],[-18,-10]],'#9ad5bd');
    facet([[16,-18],[18,-10],[16,0],[11,6],[3,6],[11,-1],[13,-14]],'#36716d');
    disc(0,-8,12,13,'#803b24');
    disc(0,-7,9.6,10,'#e9b18b');
    facet([[-7,-14],[-2,-16],[6,-14],[4,-9],[0,-12],[-3,-10]],'#553327');
    eyes(3.7,-7);
    disc(0,-2,2.3,1.25,'#a45643');
    surface.fillStyle = '#f4c88f';
    surface.fillRect(-4,5,1,7);surface.fillRect(3,5,1,6);
    facet([[7,9],[10,7],[13,9],[10,12]],'#f5d570');
    return;
  }

  if (id === 2) {
    facet([[-12,9],[-24,4],[-26,-4],[-21,0],[-12,1]],'#5d6977');
    facet([[-24,4],[-26,-4],[-21,0],[-20,4]],'#e8e2d2');
    disc(-4,8,15,10,'#3f4855');
    disc(-7,6,11,7,'#697789');
    disc(-13,9,4,4,'#343d4a');
    disc(2,9,3.2,4.2,'#303847');
    for (const x of [-13,-5,4,12]) {
      disc(x,15,4.1,5.1,'#b0825a');
      disc(x+1,17,3.8,3.4,'#e8e0d1');
    }
    facet([[-10,-10],[-8,-26],[0,-18],[4,-10]],'#343c4a');
    facet([[6,-11],[15,-27],[19,-24],[20,-10]],'#343c4a');
    facet([[-7,-22],[-1,-15],[-5,-12]],'#ae766a');
    facet([[16,-22],[17,-13],[12,-15]],'#ae766a');
    disc(5,-7,14,12,'#8995a5');
    disc(-4,-7,6,6,'#424d61');
    disc(13,-10,6,7,'#546174');
    disc(2,-10,7,5,'#b0b9bd');
    for (const x of [-1,11]) {
      disc(x,-10,2.8,1.8,'#d6a16c');
      disc(x,-6.1,1.9,2.5,'#261f23');
    }
    disc(7,2,10.4,6.8,'#e3ddcf');
    disc(11,6,2.8,4.3,'#b96267');
    disc(9,0,4.5,3.1,'#262a30');
    return;
  }

  plate(-16,15,32,10,'#26374d','#52617a','#151d2b');
  disc(0,11,22,14,'#795848');
  plate(-19,3,38,16,'#98beae','#c3dcc9','#547c71');
  for (const side of [-1,1]) {
    disc(side*19,10,4.8,6.2,'#e1a681');
    disc(side*15,-8,3.7,5,'#ca8b69');
  }
  plate(-14,-20,28,23,'#dda281','#f5c5a1','#946148');
  facet([[-15,-17],[-13,-24],[-3,-25],[7,-23],[13,-24],[16,-19],[14,-12],[10,-18],[-1,-18],[-8,-16]],'#69452f');
  for (const side of [-1,1]) {
    const x = side*6.1;
    facet([[x-5,-12],[x+4,-12],[x+5.5,-9],[x+3,-5],[x-3,-5],[x-6,-9]],'#304249');
    disc(x,-8.2,3.7,2.65,'#f7e6cf');
    disc(x+.2,-8.4,1.45,2,'#272329');
  }
  surface.fillStyle = '#33383b';
  surface.fillRect(-2,-9.5,4,1.9);
  disc(0,-1.5,4.5,1.9,'#743f35');
  disc(0,2,4.7,2.2,'#86523c');
  facet([[-3,4],[3,4],[2.3,9],[5,16],[0,19],[-5,16],[-2.3,9]],'#ab4756');
  for(const y of [8,12,16]) facet([[-2,y],[1,y-1],[2,y],[-1,y+2]],'#f1ca67');
  facet([[5,4],[8,12],[14,4],[10,14],[7,14]],'#34595c');
  surface.fillStyle='#f4ead0';surface.fillRect(6,13,8,5);
  surface.font='2px monospace';surface.fillStyle='#293b38';surface.fillText('MACK',6,15);surface.fillText('SALES',6,17);
}

function drawShot(b) {
  const style = b.style || 'slug';
  if (style==='bone') {
    ctx.save();ctx.translate(b.x,b.y);ctx.rotate(Math.atan2(b.dy,b.dx)+animation*8);ctx.scale((b.radius||8)/20,(b.radius||8)/20);
    ctx.translate(-32,-16);drawSignatureIcon(ctx,'bone');ctx.restore();return;
  }
  if (style==='fastball') {dot(b.x,b.y,5,'#fff0d2');line(b.x-2,b.y-3,b.x+2,b.y+3,'#806f37',1.5);return;}
  if (style==='sling') {glow(b.x,b.y,9,enemySignals.playerShot);dot(b.x,b.y,3,enemySignals.playerCore);return;}
  if (style === 'shell') {
    glow(b.x, b.y, 14, enemySignals.playerShot);
    dot(b.x, b.y, 4.5, '#fff3d4');
    return;
  }
  if (style === 'pellet') {
    line(b.x, b.y, b.x - b.dx * .008, b.y - b.dy * .008, enemySignals.playerShot, 4);
    return;
  }
  if (style === 'lance') {
    line(b.x, b.y, b.x - b.dx * .05, b.y - b.dy * .05, enemySignals.playerCore, 1.5);
    return;
  }
  if (style === 'spray') {
    dot(b.x, b.y, 2.1, enemySignals.playerShot);
    return;
  }
  if (style === 'arc') {
    glow(b.x, b.y, 9, enemySignals.playerShot+'77');
    line(b.x, b.y, b.x - b.dx * .02, b.y - b.dy * .02, enemySignals.playerCore, 2);
    return;
  }
  line(b.x, b.y, b.x - b.dx * .016, b.y - b.dy * .016, enemySignals.playerShot, 3);
}

function drawEnemyHealth(enemy, cam, boss = false) {
  const {x,y,r,hp,maxHp,type,elite} = enemy;
  if (hp <= 0 || x < cam.x || x > cam.x+W || y < cam.y || y > cam.y+H) return;
  const width = boss ? Math.max(92,r*2.8) : r*2.52+14;
  const top = Math.max(cam.y+(boss?28:22),y - (boss ? r*2.85+8 : r*3.08+6));
  const height = boss ? 8 : 4;
  const left = x-width/2;
  const color = boss ? '#f1a970' : '#ffe0a2';
  ctx.fillStyle = '#131719';
  ctx.fillRect(left-2,top-2,width+4,height+4);
  ctx.fillStyle = color;
  ctx.fillRect(left,top,width*clamp(hp/maxHp,0,1),height);
  if(boss){
    for(const gate of bossRules.gates)line(left+width*gate,top,left+width*gate,top+height,'#261e1a',2);
    drawBossMarker(type,enemy.bossPhase||0,left-14,top+height,22);
  }
  if(attackPressure())return;
  const name = enemy.rival ? enemy.rival.name+' · '+enemyNames[type]+' L'+enemy.rival.level : enemyNames[type] ?? type;
  const label = [enemy.frenzied && 'Frenzied', DFWaves.elites[elite]?.name, name,boss && bossSheets[type]?.beats[enemy.bossPhase||0]].filter(Boolean).join(' ');
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = `bold ${boss ? (canvas.clientWidth < 550 ? 24 : 17) : 11}px monospace`;
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#101615';
  ctx.strokeText(label.toUpperCase(),x,top-6);
  ctx.fillStyle = '#ffe7c6';
  ctx.fillText(label.toUpperCase(),x,top-6);
  ctx.restore();
}

function battlefieldCamera(){
  const cam=DFOverhaul.camera(run,W,H);
  const rect=canvas.getBoundingClientRect();
  const narrow=rect.width>0 && rect.width<=640 && ['play','pause','final-hit'].includes(mode);
  if(!narrow || (run?.squad.length || 0)>1)return {...cam,viewWidth:W,zoom:1};
  const width=narrow?Math.min(W,H*rect.width/rect.height):W;
  const alive=livingOps();
  const group=alive.length?alive:run?.squad || [];
  const center=group.length?group.reduce((n,op)=>n+op.p.x,0)/group.length:W/2;
  // Widen for separated co-op operators so neither is cropped away.
  const span=group.length>1?W:0;
  cam.viewWidth=Math.min(W,Math.max(width,span));
  cam.x=clamp(center-cam.viewWidth/2,0,Math.max(0,cam.w-cam.viewWidth));
  cam.zoom=W/cam.viewWidth;
  return cam;
}

function attackPressure(){
  return mode==='play' && run?.enemies.some(e=>e.hp>0 && (e.windup>0 || e.charge>0 || e.active>0)) ||
    mode==='play' && ((run?.acid.length || 0)>0 || (run?.fuses.length || 0)>0);
}

function draw() {
  updateWorldAudio();
  mixer?.update();
  const cam=battlefieldCamera();
  ctx.save();
  ctx.scale(cam.zoom,1);
  ctx.translate(-cam.x, -cam.y);
  if (run?.shake > 0.4 && !record.career?.reducedMotion) {
    const mag = Math.min(7, run.shake);
    ctx.translate((Math.random() - .5) * mag, (Math.random() - .5) * mag);
    run.shake *= .84;
  }
  if (cam.w > W || cam.h > H) {
    ctx.fillStyle = arena.floor || '#121416';
    ctx.fillRect(0, 0, cam.w, cam.h);
  }
  ctx.drawImage(scenery,0,0);
  drawFieldGround();
  if (!run?.visit) {
    for (let x=24;x<W-20;x+=54) line(x,23,x,H-23,'#111a1724',2);
    for (let y=24;y<H-20;y+=54) line(23,y,W-23,y,'#111a1724',2);
  }
  for (const box of obstacles) {
    const {x,y,w,h} = box;
    line(x,y+h,x+w,y+h,'#111719',6);
    line(x+w,y,x+w,y+h,'#101719a2',5);
    line(x+2,y+2,x+w-2,y+2,'#fce5b262',3);
  }
  const theme = arenas.indexOf(arena);
  for (let i = 0; i < 54 && theme <= 2 && !run?.visit; i++) {
    const x = (i*173 + animation*(theme === 2 ? 29 : 105))%W;
    const y = (i*307 + animation*(theme === 2 ? 49 : 275))%H;
    if (theme === 2) dot(x,y,1.5,'#e2f6ff9c');
    else line(x,y,x-3,y-11,'#bfd7df20');
  }
  const p = run?.p ?? {x:W*.67,y:H*.52,angle:-.35};
  if (run) {
    drawBattlefield();
    for(const fern of run.bossFerns||[])drawFern(fern,1.6);
    drawThrowables();
    drawRoleGround();
    for (const drop of run.drops) {
      if(drop.food || drop.loot){
        const glyph={slice:'◢',pizza:'●',phone:'▣',noses:'•••',amber:'◆',fossil:'🦴',card:'♧',meal:'🍔'}[drop.food||drop.loot];
        ctx.fillStyle=drop.food?'#ffc978':'#d9b0e9';ctx.font='bold 18px monospace';ctx.fillText(glyph,drop.x-7,drop.y+5);continue;
      }
      if (drop.ammoPack) {
        block(ctx,drop.x-9,drop.y-5,18,11,'#557464','#c8d7b1','#374d47',2);
        for (const dx of [-4,0,4]) line(drop.x+dx,drop.y-3,drop.x+dx,drop.y+1,'#ffe08c',2);
        continue;
      }
      if (drop.power) {
        if(usesFieldArt()){drawFieldPower(drop.power,drop.x,drop.y);continue;}
        const {color,glyph} = powers[drop.power];
        glow(drop.x,drop.y,36,color+'64');
        ctx.fillStyle = color;
        ctx.fillRect(drop.x-11,drop.y-11,22,22);
        ctx.fillStyle = '#162026';
        ctx.textAlign = 'center';
        ctx.font = 'bold 19px monospace';
        ctx.fillText(glyph,drop.x,drop.y+7);
        ctx.textAlign = 'start';
        continue;
      }
      glow(drop.x,drop.y,22,drop.heal ? '#67ffa962' : '#ffb97162');
      if (drop.heal && run.cards?.leftovers) {
        ctx.fillStyle = '#f3be6f';
        ctx.beginPath();
        ctx.moveTo(drop.x-8,drop.y-5);
        ctx.lineTo(drop.x+8,drop.y-5);
        ctx.lineTo(drop.x,drop.y+9);
        ctx.fill();
        dot(drop.x,drop.y,2,'#b74934');
        continue;
      }
      if (drop.heal) {
        ctx.fillStyle = '#b6e6ae';
        ctx.fillRect(drop.x-5,drop.y-5,10,10);
        line(drop.x-3,drop.y,drop.x+3,drop.y,'#283326',2);
        line(drop.x,drop.y-3,drop.x,drop.y+3,'#283326',2);
      } else {
        ctx.fillStyle = '#212821';
        ctx.fillRect(drop.x-10,drop.y-7,20,14);
        ctx.fillStyle = '#f5ce77';
        for (const offset of [-6,-1,4]) ctx.fillRect(drop.x+offset,drop.y-4,3,8);
      }
    }
    for(const enemy of run.enemies){drawEnemy(enemy);drawFieldStatus(enemy);}
    for (const arc of run.arcs||[]) {
      line(arc.x,arc.y,(arc.x+arc.toX)/2+4,(arc.y+arc.toY)/2-3,enemySignals.playerShot,2);
      line((arc.x+arc.toX)/2+4,(arc.y+arc.toY)/2-3,arc.toX,arc.toY,enemySignals.playerCore,2);
    }
    if (run.dog) drawCompanion(run.dog,run.hero===2);
    for (const b of run.bullets) drawShot(b);
    for (const pt of run.particles) {
      ctx.globalAlpha = clamp(pt.life*3,0,1);
      if (pt.casing) {
        ctx.fillStyle = pt.color;
        ctx.fillRect(pt.x,pt.y,5,2);
      } else dot(pt.x,pt.y,2,pt.color);
    }
    ctx.globalAlpha = 1;
  } else {
    [{x:102,y:330,angle:0},{x:486,y:150,angle:.6},{x:1021,y:265,angle:2.8},
      {x:650,y:495,angle:-1.5},{x:307,y:423,angle:-.2},{x:855,y:550,angle:-2}].forEach((e,i) => {
      drawEnemy({...e,r:15,type:i%2 ? 'drifter' : 'runner',phase:i,female:i%2 === 1});
    });
  }
  const operators = run?.squad?.length ? run.squad : [{p, hero:selectedHero, powers:{}}];
  for (const op of operators) {
    const body = op.p || p;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.beginPath();
    ctx.moveTo(body.x,body.y);
    const boost = flashlightScale(run);
    const beam = (run?.route?.darkness ? 220 : 420) * boost;
    ctx.arc(body.x,body.y,beam,body.angle-.42,body.angle+.42);
    ctx.closePath();
    ctx.clip();
    glow(body.x + Math.cos(body.angle)*90, body.y + Math.sin(body.angle)*90, 210*boost, '#9ec8ff55');
    glow(body.x + Math.cos(body.angle)*40, body.y + Math.sin(body.angle)*40, 110, '#e8f3ff66');
    ctx.restore();
    if (mode === 'play' && op.powers?.shield) glow(body.x,body.y,45,'#ac88ff88');
    drawPlayer(op.p ? op : {p, hero:selectedHero});drawFieldStatus(body);
  }
  const anchors = run ? (livingOps().length ? livingOps() : run.squad) : [{p}];
  const cx = anchors.reduce((sum, op) => sum + (op.p?.x ?? p.x), 0) / anchors.length;
  const cy = anchors.reduce((sum, op) => sum + (op.p?.y ?? p.y), 0) / anchors.length;
  const lightsOut = run?.flicker>0;
  const jungleLight = run?.region.name==='Jungle' && !run.route?.darkness;
  const night = ctx.createRadialGradient(cx,cy,55,cx,cy,Math.max(W,H)*(lightsOut ? .53 : .82));
  night.addColorStop(0,'#05070a00');
  night.addColorStop(.38, run?.route?.darkness ? '#040608d0' : jungleLight ? '#04060855' : '#04060888');
  night.addColorStop(1,jungleLight?'#020305bf':'#020305f2');
  ctx.fillStyle = night;
  ctx.fillRect(0,0,W,H);
  for (const [i,lamp] of lamps.entries()) {
    const drift = Math.sin(animation*.42+i*2)*18;
    glow(lamp.x+drift,lamp.y+36,160,'#e0a65a33');
    glow(lamp.x,lamp.y,58,arena.light);
    glow(lamp.x,lamp.y,18,'#ffe2a888');
  }
  if (mode==='play' && run?.spawnWarning && !run.exit && !run.visit) {
    const {x,y}=run.spawnWarning;
    ctx.save();
    ctx.setLineDash([7,5]);
    ctx.strokeStyle='#f0d39f';
    ctx.lineWidth=3;
    ctx.beginPath();ctx.ellipse(x,y,19,9,0,0,TAU);ctx.stroke();
    ctx.restore();
  }
  if (run?.exit) drawFieldExit(run.exit);
  if (run?.visit) drawVisitLandmark();
  else {
    drawArenaAir();
    drawFieldSky();
  }
  for (const op of operators) if (op.flash) {
    const body = op.p || p;
    glow(body.x,body.y,130,'#ff9c5266');
    glow(body.x + Math.cos(body.angle)*28, body.y + Math.sin(body.angle)*28, 55, '#ffe0a088');
  }
  if (mode === 'play' && touch.move) {
    const {startX,startY,x,y} = touch.move;
    dot(startX,startY,36,'#e6e8d629');
    dot(startX+clamp(x-startX,-32,32),startY+clamp(y-startY,-32,32),12,'#e6e8d677');
  }
  if (mode === 'play') {
    if (run.region.name==='Jungle') {
      for (const enemy of run.enemies) {
        if (enemy.hp<=0 || isCloaked(enemy) || !anchors.some(op=>clearShot(op.p,enemy))) continue;
        ctx.strokeStyle = '#a9c1a59c';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.ellipse(enemy.x,enemy.y+enemy.r*.85,enemy.r*1.05,4,0,0,TAU);
        ctx.stroke();
      }
    }
    // One nearby caption per operator leaves clustered pickup silhouettes visible.
    let captionDrops=attackPressure()?[]:run.drops;
    if(usesFieldArt() && !attackPressure()){
      const nearest=new Set();
      for(const op of operators){
        if(!op.p || op.dead)continue;
        let best=null,reach=140;
        for(const drop of run.drops){
          if(!drop.power)continue;
          const gap=distance(drop,op.p);
          if(gap<reach){best=drop;reach=gap;}
        }
        if(best)nearest.add(best);
      }
      captionDrops=nearest;
    }
    for (const drop of captionDrops) {
      if (!drop.power || !operators.some(op => op.p && distance(drop, op.p)<=195)) continue;
      const power = powers[drop.power];
      const x = clamp(drop.x,82,W-82);
      const y = drop.y-18;
      ctx.font = 'bold 13px monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#111b1ef2';
      ctx.fillRect(x-79,y-34,158,34);
      ctx.fillStyle = power.color;
      ctx.fillText(power.name,x,y-19);
      ctx.font = '12px monospace';
      ctx.fillStyle = '#e3e9dc';
      ctx.fillText(`${power.detail} · ${power.duration}s`,x,y-5);
      ctx.textAlign = 'start';
    }
    const barrel = keys.has('KeyF') ? findBarrel() : null;
    if (barrel) {
      ctx.strokeStyle = '#ffc672';
      ctx.lineWidth = 2;
      ctx.strokeRect(barrel.x-18,barrel.y-18,36,36);
    }
  }
  const lock = mode === 'play' && run.target;
  if (lock && lock.hp > 0) {
    const {x,y,r,type} = lock;
    const edge = r*(bosses.includes(type)?1:1.26) + 7;
    const color = '#ffe0a2';
    for (const signX of [-1,1]) {
      for (const signY of [-1,1]) {
        const left = x+signX*edge;
        const top = y+signY*edge;
        line(left,top,left-signX*6,top,color,1.5);
        line(left,top,left,top-signY*6,color,1.5);
      }
    }
    if (!lock.rival && !bosses.includes(type) && !isCloaked(lock)) drawEnemyHealth(lock,cam);
  }
  if (mode === 'play') {
    for (const enemy of run.enemies) {
      if (bosses.includes(enemy.type) || enemy.rival) drawEnemyHealth(enemy,cam,bosses.includes(enemy.type));
    }
  }
  if (run) {
    for (const drop of run.dropsIncoming || []) {
      ctx.save();
      ctx.strokeStyle = '#a8e9ee';
      ctx.lineWidth = 2;
      ctx.setLineDash([6,6]);
      ctx.beginPath();
      ctx.arc(drop.x,drop.y,19,0,TAU);
      ctx.stroke();
      ctx.restore();
      line(drop.x,drop.y-62,drop.x,drop.y-22,'#a8e9eea8',2);
    }
    for (const blast of run.fuses || []) {
      if(blast.rolling) dot(blast.x,blast.y,9,'#ea993a');
      ctx.strokeStyle = '#ffa164d9';
      ctx.lineWidth = 2;
      ctx.save();
      ctx.setLineDash([5,5]);
      ctx.beginPath();
      ctx.arc(blast.x,blast.y,blast.radius,0,TAU);
      ctx.stroke();
      ctx.restore();
      ctx.beginPath();
      ctx.arc(blast.x,blast.y,Math.max(8,blast.radius*(1-blast.fuse/(blast.duration || .6))),0,TAU);
      ctx.stroke();
    }
    if (run.surgeIn != null && run.surgeIn < 1 && run.surgeIn > 0) {
      ctx.fillStyle = '#6aa8c255';
      ctx.fillRect(0, run.wave % 2 ? 0 : H - 90, W, 90);
    }
    for (const cue of run.combatCues || []) drawCombatCue(cue);
    drawEncounterObjects();
    drawBossField();
    drawFieldCues(cam);
    drawEncounterSignals(cam);
    if(DFWaves.wave(run.wave).boss?.partner==='raptor')drawPairWarnings(cam);
    else for(const enemy of run.enemies)drawAttackWarning(enemy);
    drawThreatEdges(cam);
    for (const shot of run.acid) {
      const tailX = shot.x-shot.dx*.048;
      const tailY = shot.y-shot.dy*.048;
      const color = shot.boss || shot.radial ? enemySignals.hostileHeavy : enemySignals.hostileShot;
      line(shot.x,shot.y,tailX,tailY,'#111922',8);
      line(shot.x,shot.y,tailX,tailY,color,4);
      dot(shot.x,shot.y,8,'#111922');
      dot(shot.x,shot.y,5.5,color);
    }
    if (touch.move || touch.fire !== null) {
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
    }
    if (touch.move) {
      ctx.strokeStyle = '#e8a23aaa';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(touch.move.startX, touch.move.startY, 48, 0, TAU);
      ctx.stroke();
      ctx.fillStyle = '#e8a23acc';
      ctx.beginPath();
      ctx.arc(touch.move.x, touch.move.y, 18, 0, TAU);
      ctx.fill();
    }
    if (touch.fire !== null) {
      ctx.strokeStyle = '#ffb07aaa';
      ctx.beginPath();
      ctx.arc(aim.x, aim.y, 28, 0, TAU);
      ctx.stroke();
    }
    if (touch.move || touch.fire !== null) ctx.restore();
  }
  if (mode === 'final-hit' && run?.finalThreat) {
    const {x,y,r} = run.finalThreat;
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#ffe1a6';
    ctx.beginPath();
    ctx.arc(x,y,r+8,0,TAU);
    ctx.stroke();
  }
  ctx.restore();
  paintBroadcast();
  paintRadio();
  positionVisitAction(cam);
}

function pause() {
  if (DFNet.role === 'guest') return;
  if (mode === 'play') showPause();
  else if (mode === 'pause') { screen('play'); updateHud(); }
}

function point(event) {
  const rect = canvas.getBoundingClientRect();
  return {x:(event.clientX-rect.left)*W/rect.width,y:(event.clientY-rect.top)*H/rect.height};
}

canvas.addEventListener('pointerdown', event => {
  if (mode !== 'play' || event.pointerType !== 'touch' || event.button !== 0) return;
  const pos = point(event);
  canvas.setPointerCapture(event.pointerId);
  if (!touch.move) touch.move = {id:event.pointerId,startX:pos.x,startY:pos.y,...pos};
  else if (touch.fire === null) {
    touch.fire = event.pointerId;
    Object.assign(aim,pos);
  }
});
canvas.addEventListener('pointermove', event => {
  const pos = point(event);
  if (touch.fire === event.pointerId) Object.assign(aim,pos);
  if (touch.move?.id === event.pointerId) Object.assign(touch.move,pos);
});
for (const type of ['pointerup','pointercancel','lostpointercapture']) {
  canvas.addEventListener(type, event => {
    if (touch.move?.id === event.pointerId) touch.move = null;
    if (touch.fire === event.pointerId) touch.fire = null;
  });
}
window.addEventListener('keydown', event => {
  if (event.code==='Space' && mode==='play') combatSpaceHeld = true;
  if (event.code==='Space' && combatSpaceHeld && mode!=='play') {
    event.preventDefault();
    return;
  }
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  if (DFNet.role === 'guest') {
    if (['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(event.code)) event.preventDefault();
    keys.add(event.code);
    return;
  }
  if (mode==='final-hit') { event.preventDefault(); return; }
  if (event.code==='Escape' && !document.querySelector('dialog[open]') && ['route','armory','pause','confirm','bunker','debrief'].includes(mode)) {
    event.preventDefault(); backFromMenu(); return;
  }
  if (mode==='dead' && event.code==='KeyR' && !event.repeat) { $('action').click(); return; }
  if (mode==='reward' && event.code==='Enter' && !event.repeat && event.target===$('title')) {
    event.preventDefault();
    $('action').click();
    return;
  }
  if (document.querySelector('dialog[open]')) return;
  if (event.code === 'KeyP' && !event.repeat) {
    pause();
    return;
  }
  if (mode === 'title' && !event.repeat && /^[1-4]$/.test(event.key)) {
    selectHero(rosterOrder[Number(event.key)-1]);
    return;
  }
  if (mode === 'play' && run?.exit && !event.repeat && ['Enter','KeyF'].includes(event.code)) {
    event.preventDefault();
    enterFieldExit();
    return;
  }
  if (mode === 'play' && run?.visit && !event.repeat && (event.code === 'KeyF' || event.code === 'KeyH')) {
    event.preventDefault();
    interactVisit(run.squad[event.code === 'KeyH' ? 1 : 0]);
    return;
  }
  if (mode === 'outpost' && !event.repeat && event.code === 'ArrowUp') {
    event.preventDefault();
    openRouteScreen();
    return;
  }
  if (mode === 'upgrade' && !event.repeat && /^[1-3]$/.test(event.key)) {
    $('choices').children[Number(event.key)-1]?.click();
    return;
  }
  if (mode !== 'play' || (event.repeat && !keys.has(event.code))) return;
  if (['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(event.code)) event.preventDefault();
  keys.add(event.code);
  if (event.code === 'Space' && !event.repeat) shotQueued = true;
  if (event.code === 'KeyF' && !event.repeat) barrelQueued = true;
  if (event.code === 'KeyQ' && !event.repeat) airdropQueued = true;
  if (event.code === 'KeyT' && !event.repeat) overloadQueued = true;
  if (event.code === 'KeyV' && !event.repeat) meleeQueued = true;
  if (event.code === 'KeyY' && !event.repeat) barrelQueued2 = true;
  if (!event.repeat && /^Digit[1-3]$/.test(event.code)) equipWeapon(run.loadout?.[gunRoles[Number(event.code.at(-1))-1]]);
  if (!event.repeat) {
    const item = Object.keys(consumables).find(key=>consumables[key].key === event.code);
    if (item) useItem(item);
  }
  if ((event.code === 'ShiftLeft' || event.code === 'ShiftRight') && !event.repeat) dodgeQueued = true;
});
window.addEventListener('keyup', event => {
  if (event.code==='Space' && combatSpaceHeld) {
    combatSpaceHeld = false;
    event.preventDefault();
  }
  keys.delete(event.code);
});
window.addEventListener('blur', () => { if (mode === 'play' && DFNet.role !== 'guest') pause(); });
const rosterButtons = [...$('roster').querySelectorAll('button')];

function selectHero(id) {
  selectedHero = id;
  selectCareer(id);
  refreshRoster();
}

for (const button of rosterButtons) {
  button.onclick = () => {
    selectHero(Number(button.dataset.hero));
    $('action').focus({preventScroll:true});
  };
}
$('action').onclick = () => {
  if (DFNet.role === 'guest') return;
  if (mode==='title' || mode==='bunker') requestDeploy();
  else if (mode==='pause') pause();
  else if (mode==='confirm') cancelConfirm();
  else if (mode==='armory') exitArmory();
  else if (mode==='reward') equipReward();
  else if (mode==='biome-clear') continuePastGatekeeper(true);
  else if (mode==='biome-title') openHarborRoutes();
  else if (mode==='dead') {
    if (lastDebrief.daily) startDaily(lastDebrief.seed);
    else begin();
  } else if (mode==='debrief') {
    if (lastDebrief.daily) openRecords(true);
    else showBunker(true);
  } else if (mode==='victory') begin();
};
if (globalThis.DFOverhaul) DFOverhaul.boot(record, {
  openBunker: () => showBunker(),
  continueRun: resumeOperator,
  daily: () => startDaily(),
  melee() {
    if (mode !== 'play' || run?.exit || run?.visit) return;
    if (DFNet.role === 'guest') { DFNet.send({t:'input',melee:true}); return; }
    DFOverhaul.swing(run,run.squad[0],run.enemies);
  },
  overload() {
    if (mode!=='play' || DFNet.role==='guest') return;
    DFOverhaul.overload(run);
    canvas.focus({preventScroll:true});
    updateHud();
  }
});
bindFirstSession();
$('pause').onclick = pause;
$('openRoutes').onclick = openRouteScreen;
$('exitAction').onclick = enterFieldExit;
$('callAmmoDrop').onclick = () => { requestAmmoDrop(); if (mode === 'play') canvas.focus({preventScroll:true}); };
$('backToOutpost').onclick = closeRouteScreen;
$('visitAction').onclick = () => {
  if (DFNet.role === 'guest') DFNet.send({t:'input',interact:true});
  else interactVisit(run?.squad?.[0]);
  if (mode === 'play') canvas.focus({preventScroll:true});
};
$('recordButton').onclick = () => openRecords(false);
for (const button of $('shopTabs').children) button.onclick = () => {
  $('shopTabs').dataset.filter = button.dataset.filter;
  renderShop();
};
$('closeRecords').onclick = () => $('recordsDialog').close();
$('secondaryCycle').onclick = () => { cycleThrowable(); if (mode==='play') canvas.focus({preventScroll:true}); };
$('secondaryThrow').onclick = () => { throwSecondary(); if (mode==='play') canvas.focus({preventScroll:true}); };
for (const key of Object.keys(consumables)) {
  $('item'+key).onclick = () => { useItem(key); if (mode === 'play') canvas.focus({preventScroll:true}); };
}
const fireButton = $('touchFire');
fireButton.addEventListener('pointerdown',event=>{
  if (mode!=='play' || run.exit || run.visit) return;
  event.preventDefault();
  fireButton.setPointerCapture(event.pointerId);
  touch.hold = shotQueued = true;
});
for (const event of ['pointerup','pointercancel','lostpointercapture']) {
  fireButton.addEventListener(event,()=>{touch.hold = false;});
}
$('touchReload').onclick = () => { const op = run?.squad?.[0]; if (op) op.intent = {...(op.intent||blankIntent()), reload:true, reloadEdge:true}; reload(); };
$('touchDodge').onclick = () => dodge();
$('touchBarrel').onclick = () => { barrelQueued = true; };
document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'play') pause(); });
globalThis.screen?.orientation?.lock?.('landscape')?.catch?.(() => {});
if (!globalThis.DF_HEADLESS) {
  for (const event of ['pointerdown','click','keydown']) {
    document.addEventListener(event, input => {
      if (input.target !== $('sound') && audio?.state !== 'running') void unlockSound();
    },{capture:true});
  }
  paintSound();
}
$('sound').onclick = () => {
  sound = !sound;
  DFSessionStore.setSound(profileStorage,sessionSave,sound);
  paintSound();
  mixer?.setEnabled(sound);
  if (sound) void unlockSound();
  else syncMenuMusic();
};
function careerLine() {
  const bonus = Math.min(5, Math.floor(record.total / 25));
  const style = DF.styles.find(row => row.id === record.career.style)?.name || 'Field signal';
  return `Best wave ${record.best} · Lifetime kills ${record.total} · Starting HP bonus +${bonus * 5}/25 · ${record.credits} credits · LV ${rankAt(record.xp)} · ${style} · Contracts ${Object.keys(record.career.contracts).length}/${DF.contracts.length}`;
}
$('records').textContent = careerLine();

function publishShell() {
  if (DFNet.role !== 'host' || !run || run.daily) return;
  run.audioRunToken??=audioStream+':'+(++audioRunSerial);
  DFNet.send({
    audioRunToken:run.audioRunToken,
    t:'shell', rivalHunt:run.rivalHunt,seed:run.seed, wave:run.wave, sector:run.sector, weapon:run.weapon, hero:run.hero,
    owned:[...run.owned], loadout:run.loadout, mag:run.mag, reserve:run.reserve, armor:run.armor, damage:run.damage,
    visit:run.visit, vitals:run._vitals, tree:run.tree, cards:run.cards, god:run.god, practice:run.practice,
    squad:run.squad.map(op => ({
      slot:op.slot, hero:op.hero, x:op.p.x, y:op.p.y, hp:op.p.hp, max:op.p.max,
      speed:op.p.speed, angle:op.p.angle, ammo:op.ammo, dead:op.dead, down:op.down
    }))
  });
}

function publishMotion() {
  if (DFNet.role !== 'host' || mode !== 'play' || !run || run.daily) return;
  const now = performance.now();
  if (now - DFNet.lastSnap < 40) return;
  DFNet.lastSnap = now;
  DFNet.send({
    audioStream,sounds:recentAudio.filter(e=>run.elapsed-e.at<=DFAudio.eventAge),
    t:'motion', seed:run.seed, wave:run.wave, weapon:run.weapon, reserve:run.reserve,
    shots:run.fightStats?.shots, left:run.left, armor:run.armor, unsecuredCount:run.unsecured?.length || 0, elapsed:run.elapsed, roomStartedAt:run.roomStartedAt, meter:run.meter, overload:run.overload, overloadTime:run.overloadTime, streak:run.streak, score:run.score || 0, cleared:run.cleared || 0,
    dog:run.dog,arcs:run.arcs || [],radio:currentRadio(), spawnWarning:run.spawnWarning, visit:run.visit, exit:run.exit, mag:run.mag, heat:run.heat, heatLock:run.heatLock,
    squad:run.squad.map(op => ({
      x:Math.round(op.p.x), y:Math.round(op.p.y), hp:op.p.hp, angle:op.p.angle,
      burning:op.p.burning,wet:op.p.wet,hidden:!!op.hidden,slingCharge:op.slingCharge,ammo:op.ammo, reload:op.reload, dead:op.dead, down:op.down, flash:op.flash, invuln:op.invuln, powers:op.powers
    })),
    rivalHunt:run.rivalHunt,huntNotice:run.huntNotice,
    enemies:run.enemies.filter(enemy => enemy.hp > 0).slice(0, 80).map(enemy => ({
      x:Math.round(enemy.x), y:Math.round(enemy.y), hp:enemy.hp, maxHp:enemy.maxHp, type:enemy.type,
      rival:enemy.rival,tauntUntil:enemy.tauntUntil,angle:enemy.angle, r:enemy.r, hit:enemy.hit, female:!!enemy.female, phase:enemy.phase, windup:enemy.windup || 0,
      lure:enemy.lure,callEntry:enemy.callEntry,gatherUntil:enemy.gatherUntil,answeredUntil:enemy.answeredUntil,silencedUntil:enemy.silencedUntil,watched:enemy.watched,gazeUntil:enemy.gazeUntil,
      actorId:enemy.actorId,streamOwner:enemy.streamOwner,cutUntil:enemy.cutUntil,armorUntil:enemy.armorUntil,ventUntil:enemy.ventUntil,liveUntil:enemy.liveUntil,streamUntil:enemy.streamUntil,packGone:enemy.packGone,away:enemy.away,active:enemy.active,
      burning:enemy.burning,wet:enemy.wet,doused:enemy.doused,helmetGone:enemy.helmetGone,armsLost:enemy.armsLost,
      fern:enemy.fern,flankSites:enemy.flankSites,rushName:enemy.rushName,nagUntil:enemy.nagUntil, intent:enemy.intent, marker:enemy.marker, plates:enemy.plates, shieldGone:enemy.shieldGone, headGone:enemy.headGone,
      attackAngle:enemy.attackAngle, nextCharge:enemy.nextCharge, recovery:enemy.recovery, stun:enemy.stun,
      frenzied:!!enemy.frenzied, charge:enemy.charge, elite:enemy.elite || null, bossPhase:enemy.bossPhase || 0, pattern:enemy.pattern || null,
      holes:enemy.holes || [], flayed:!!enemy.flayed, lost:enemy.lost || null, bleed:enemy.bleed || 0
    })),
    combatCues:run.combatCues || [],
    dropsIncoming:run.dropsIncoming || [], airdropNotice:run.airdropNotice, cacheReceiptUntil:run.cacheReceiptUntil, cacheCredits:run.route.cache,
    creep:run.creep, fuses:(run.fuses || []).map(({x,y,fuse,duration,radius,rolling})=>({x,y,fuse,duration,radius,rolling})),
    bullets:run.bullets.slice(0, 60).map(bullet => ({x:Math.round(bullet.x), y:Math.round(bullet.y), dx:bullet.dx, dy:bullet.dy, color:bullet.color, style:bullet.style || 'slug',radius:bullet.radius})),
    acid:run.acid.slice(0, 40).map(shot => ({x:Math.round(shot.x), y:Math.round(shot.y), dx:shot.dx, dy:shot.dy, boss:!!shot.boss, electric:!!shot.electric, radial:!!shot.radial})),
    drops:run.drops.slice(0, 20).map(drop => ({x:Math.round(drop.x), y:Math.round(drop.y), heal:!!drop.heal,food:drop.food,loot:drop.loot, ammoPack:!!drop.ammoPack, power:drop.power || null})),
    bossFerns:run.bossFerns,bossRings:run.bossRings,bossPoses:run.bossPoses,boxes:run.boxes,mimeWalls:run.mimeWalls,wire:run.wire,fieldCues:run.fieldCues,fieldCover:run.fieldCover,blastRings:run.blastRings,
    zones:run.zones.map(({x,y,r,kind,color,time,phase})=>({x,y,r,kind,color,time,phase})),
    barrels:run.barrels.map(barrel => ({x:barrel.x, y:barrel.y, spent:barrel.spent,kind:barrel.kind})),
    hazard:{flicker:run.flicker || 0, jam:run.jam || 0, surge:run.surgeIn, cracks:run.iceCracks || [], pits:run.pits || [], bolt:run.bolt || null, weather:run.weather || 'clear'}
  });
}

function ghostFromShell(msg) {
  mixer?.stopAll(0,!!msg.audioRunToken && run?.audioRunToken===msg.audioRunToken);
  const region = regionForWave(msg.wave);
  arena = region.arena;
  const squad = msg.squad.map(snap => {
    const op = makeOperator(snap.slot, snap.hero, snap.max, snap.speed, snap.x);
    op.p.y = snap.y;
    op.p.hp = snap.hp;
    op.p.angle = snap.angle;
    op.ammo = snap.ammo;
    op.dead = !!snap.dead;
    op.down = snap.down || 0;
    return op;
  });
  run = {
    audioRunToken:msg.audioRunToken,rivalHunt:msg.rivalHunt,hero:msg.hero, _vitals:msg.vitals, tree:msg.tree || {}, god:!!msg.god, practice:!!msg.practice, weapon:msg.weapon, owned:new Set(msg.owned), loadout:msg.loadout,
    stock:{z:0,x:0,c:0}, spent:0, tripSpent:0, duoClears:0,
    armor:msg.armor, cleared:0, bestStreak:0, seed:msg.seed,
    secondary:'grenade', throwStock:{grenade:0,molotov:0,brick:0,stink:0},
    thrown:[], zones:[], throwDelay:0, perkNotice:'', perkTime:0,
    bossStarted:false, barrels:[], stains:[], bodies:[], blastRings:[],
    squad, p:squad[0].p, wave:msg.wave, sector:msg.sector, region, visit:msg.visit || null, cards:msg.cards || {},
    kills:0, score:0, streak:0, streakTime:0, powers:squad[0].powers,
    enemies:[], bullets:[], acid:[], target:null, particles:[], drops:[],
    ammo:squad[0].ammo, mag:msg.mag, reserve:msg.reserve, damage:msg.damage,
    fireDelay:.19, reloadSpeed:1, reload:0, fire:0, dodge:0, roll:0, invuln:0,
    flash:0, spawn:0, left:0, elapsed:0, glide:{x:0,y:0}
  };
  run.rng = makeRng(run.seed);
  if (!run.loadout) setLoadout(run);
  obstacles = buildWaveCover();
  buildYard();
  renderLoadout();
  screen('play');
  updateHud();
}

function applyMotion(msg) {
  if (!run || msg.seed !== run.seed || msg.wave !== run.wave) return;
  msg.squad.forEach((snap, index) => {
    const op = run.squad[index];
    if (!op) return;
    Object.assign(op.p, {x:snap.x, y:snap.y, hp:snap.hp, burning:snap.burning,wet:snap.wet,angle:snap.angle});
    Object.assign(op, {hidden:!!snap.hidden,slingCharge:snap.slingCharge,ammo:snap.ammo, reload:snap.reload, dead:snap.dead, down:snap.down, flash:snap.flash, invuln:snap.invuln, powers:snap.powers});
  });
  run.p = run.squad[0].p;
  run.powers = run.squad[0].powers;
  run.ammo = run.squad[0].ammo;
  run.weapon = msg.weapon;
  run.reserve = msg.reserve;
  run.mag = msg.mag ?? run.mag;
  run.heat = msg.heat;
  run.heatLock = msg.heatLock;
  run.exit = msg.exit || null;
  run.left = msg.left;
  run.fightStats = {...run.fightStats,shots:msg.shots};
  run.armor = msg.armor ?? run.armor;
  run.unsecuredCount = msg.unsecuredCount ?? 0;
  run.streak = msg.streak;
  run.elapsed = msg.elapsed ?? run.elapsed;
  run.roomStartedAt = msg.roomStartedAt ?? run.roomStartedAt;
  run.meter = msg.meter;
  run.overload = msg.overload;
  run.overloadTime = msg.overloadTime;
  run.dog=msg.dog;run.arcs=msg.arcs;
  run.spawnWarning = msg.spawnWarning || null;
  run.visit = msg.visit || null;
  if (msg.score != null) run.score = msg.score;
  if (msg.cleared != null) run.cleared = msg.cleared;
  run.rivalHunt=msg.rivalHunt;run.huntNotice=msg.huntNotice;
  run.enemies = msg.enemies.map(enemy => ({...enemyStats[enemy.type], ...enemy}));
  if (msg.hazard) {
    run.flicker = msg.hazard.flicker || 0;
    run.jam = msg.hazard.jam || 0;
    run.surgeIn = msg.hazard.surge;
    run.iceCracks = msg.hazard.cracks || [];
    run.pits = msg.hazard.pits || [];
    run.bolt = msg.hazard.bolt || null;
    run.weather = msg.hazard.weather || 'clear';
  }
  run.combatCues = msg.combatCues || [];
  run.dropsIncoming = msg.dropsIncoming || [];
  run.airdropNotice = msg.airdropNotice || null;
  run.cacheReceiptUntil = msg.cacheReceiptUntil || 0;
  run.route = {...run.route,cache:msg.cacheCredits};
  run.fuses = msg.fuses || [];
  run.creep = msg.creep || [];
  run.bullets = msg.bullets;
  run.acid = msg.acid;
  run.drops = msg.drops.map(drop => ({...drop, ttl:8}));
  run.bossFerns=msg.bossFerns||[];
  run.bossRings=msg.bossRings||[];run.bossPoses=msg.bossPoses||[];
  run.boxes=msg.boxes||[];run.mimeWalls=msg.mimeWalls||[];
  run.wire=msg.wire;run.fieldCues=msg.fieldCues || [];run.fieldCover=msg.fieldCover || [];
  run.blastRings=msg.blastRings || [];run.zones=msg.zones || [];
  const destroyed=run.fieldCover.filter(b=>b.hp===0);
  const remaining=obstacles.filter(b=>!destroyed.some(d=>d.x===b.x && d.y===b.y));
  if(remaining.length!==obstacles.length){obstacles=remaining;buildYard();}
  run.barrels = msg.barrels.map(barrel => ({...barrel, r:15}));
  receiveSounds(msg);
  run.radioCall = msg.radio || null;
  paintRadio();
  updateHud();
}

function publishGuestInput() {
  if (DFNet.role !== 'guest' || DFNet.socket?.readyState !== 1) return;
  const x = Number(keys.has('KeyD') || keys.has('ArrowRight')) - Number(keys.has('KeyA') || keys.has('ArrowLeft'));
  const y = Number(keys.has('KeyS') || keys.has('ArrowDown')) - Number(keys.has('KeyW') || keys.has('ArrowUp'));
  const len = Math.hypot(x, y) || 1;
  DFNet.send({
    t:'input',
    move:x || y ? [x/len, y/len] : [0, 0],
    fire:keys.has('Space') || touch.hold,
    reload:keys.has('KeyR'),
    dodge:keys.has('ShiftLeft') || keys.has('ShiftRight'),
    barrel:!run?.visit && !run?.exit && keys.has('KeyF'),
    melee:keys.has('KeyV'),
    interact:!!run?.visit && keys.has('KeyF')
  });
}

function showLinked(label, detail, dead = false) {
  mode = dead ? 'dead' : 'linked';
  $('overlay').hidden = false;
  $('visitAction').hidden = true;
  $('exitAction').hidden = true;
  $('panel').classList.add('compact');
  $('eyebrow').textContent = label || 'LINKED';
  $('title').textContent = dead ? 'Signal lost' : 'Hold';
  $('description').textContent = detail || 'The host has the relay.';
  $('action').hidden = true;
  $('choices').hidden = true;
  $('intermission').hidden = true;
  $('roster').hidden = true;
  $('squadPick').hidden = true;
  $('stylePick').hidden = true;
  $('hud').hidden = !run || dead;
  $('loadout').hidden = true;
  document.body.classList.remove('combat-layout');
}

function setPlayMode(next) {
  if (DFNet.role === 'guest') return;
  playMode = next;
  $('action').textContent = next==='solo' ? 'Play Solo' : next==='duo' ? 'Play local duo' :
    next==='link' ? 'Start linked run' : 'Waiting on host';
  $('action').disabled = next==='join';
  for (const button of $('squadPick').querySelectorAll('[data-play]')) {
    button.setAttribute('aria-pressed', String(button.dataset.play === next));
  }
  if (mode==='title') refreshRoster();
  $('linkRow').hidden = next !== 'link' && next !== 'join';
  $('joinForm').hidden = next !== 'join';
  $('duoHint').hidden = next !== 'duo';
  if (next === 'link' && DFNet.role !== 'host') DFNet.host();
}

DFNet.onStatus = text => { $('linkStatus').textContent = text; };
DFNet.onGuest = () => {
  if (run && mode !== 'dead') seatGuest();
  else if (playMode === 'link') $('linkStatus').textContent = `Partner tuned to ${DFNet.code}. Begin the run when you are ready.`;
};
DFNet.onLeft = () => {};
DFNet.onJoined = () => {
  playMode = 'join';
  $('action').disabled = true;
  $('action').textContent = 'Waiting on the host';
};
DFNet.onInput = msg => {
  if (!run || mode !== 'play' || run.squad.length < 2) return;
  guestInput.active = true;
  guestInput.seen = performance.now();
  guestInput.move = Array.isArray(msg.move) ? msg.move : [0, 0];
  guestInput.fire = !!msg.fire;
  guestInput.barrel = !!msg.barrel;
  guestInput.reloadHeld = !!msg.reload;
  guestInput.dodgeHeld = !!msg.dodge;
  guestInput.melee = !!msg.melee;
  if (msg.interact && run.visit) guestInput.interact = true;
};
DFNet.onShell = ghostFromShell;
DFNet.onMotion = applyMotion;
DFNet.onPhase = msg => {
  if(run && !msg.audioOnly)run.hostPhase=msg.mode;
  if(msg.audioOnly){receiveSounds(msg,true);return;}
  if (msg.mode === 'play') {
    if (run && mode !== 'play') screen('play');
    return;
  }
  if (run) run.radioCall = msg.radio || null;
  if (msg.mode === 'final-hit') { screen('final-hit'); paintRadio(); return; }
  showLinked(msg.label, [msg.detail,msg.hunt].filter(Boolean).join(' · '), msg.mode === 'dead' || msg.mode === 'debrief');
  paintRadio();
};
for (const button of $('squadPick').querySelectorAll('[data-play]')) {
  button.onclick = () => setPlayMode(button.dataset.play);
}
$('joinForm').onsubmit = event => {
  event.preventDefault();
  setPlayMode('join');
  DFNet.join($('roomCode').value);
};
globalThis.DFSim = {
  get run() { return run; },
  get mode() { return mode; },
  step,
  begin,
  nextWave,
  enterFieldExit,
  setIntent(slot, intent) {
    const op = run?.squad?.[slot];
    if (!op) return;
    const prev = op.intent || blankIntent();
    const next = {...blankIntent(), ...intent};
    next.reloadEdge = !!next.reload && !prev.reload;
    next.dodgeEdge = !!next.dodge && !prev.dodge;
    next.throwEdge = !!next.throw && !prev.throw;
    next.cycleEdge = !!next.cycle && !prev.cycle;
    next.meleeEdge = !!next.melee && !prev.melee;
    next.airdropEdge = !!next.airdrop && !prev.airdrop;
    op.intent = next;
  }
};

mountCareerControls();
if (!globalThis.DF_HEADLESS) refreshRoster();
document.addEventListener('visibilitychange',()=>{
  if(document.hidden)mixer?.stopAll();
  syncMenuMusic();
});
const boot = new URLSearchParams(location.search);
if(huntReview)openHuntReview();
else if (boot.has('autostart')) {
  if (DF.styles.some(style => style.id === boot.get('style'))) {
    record.career.style = boot.get('style');
    applyBroadcast(record.career.style);
  }
  if (boot.has('duo')) setPlayMode('duo');
  begin();
}

let tickBank = 0;
function frame(time) {
  const frameDt = Math.min((time-lastTime)/1000,.25);
  lastTime = time;
  if (mode !== 'final-hit') animation += frameDt;
  if (document.hidden) { requestAnimationFrame(frame); return; }
  if (!globalThis.DF_HEADLESS) readMenuPad();
  if (DFNet.role === 'guest') publishGuestInput();
  else if (mode === 'play') {
    tickBank = Math.min(tickBank + frameDt, 4 / 60);
    const stepDt = 1 / 60;
    let ticks = 0;
    while (tickBank >= stepDt && ticks < 4) {
      step(stepDt);
      tickBank -= stepDt;
      ticks++;
    }
  }
  if (DFNet.role === 'host') publishMotion();
  if (mode !== 'route') draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);


function drawThreatEdges(cam){
  if(cam.zoom<=1)return;
  const k=H/(canvas.clientHeight || H);
  const edges=new Map();
  for(const e of run.enemies){
    if(e.hp<=0 || e.away>0 || (e.x>=cam.x && e.x<=cam.x+cam.viewWidth))continue;
    const side=e.x<cam.x?'left':'right',prior=edges.get(side);
    const active=e.windup>0 || e.charge>0 || e.active>0;
    const priority=(active?0:10000)+distance(run.p,e);
    if(!prior || priority<prior.priority)edges.set(side,{e,priority});
  }
  for(const {e} of edges.values()){
    const x=clamp(e.x,cam.x+10*k,cam.x+cam.viewWidth-10*k),y=clamp(e.y,cam.y+10*k,cam.y+H-10*k);
    const active=e.windup>0 || e.charge>0 || e.active>0;
    const color=active?enemySignals.attack:'#cebfa0';
    roleChevron(x,y,e.x<cam.x?Math.PI:0,4*k,'#10181b',5*k);
    roleChevron(x,y,e.x<cam.x?Math.PI:0,4*k,color,2*k);
  }
}
