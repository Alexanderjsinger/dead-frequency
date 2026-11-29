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
const touch = {move: null, fire: null};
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
  return {move:{x:0,y:0}, aim:null, fire:false, reload:false, dodge:false, barrel:false, throw:false, cycle:false};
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
  {name:'Flooded Docks', kind:'docks', floor:'#172126',light:'#6aa8c258',cover:[[133,157,211,80],[385,405,109,83],[715,164,115,102],[845,353,162,94]]},
  {name:'Ashline Depot', kind:'rail', floor:'#1b1c1e',light:'#e0934a55',cover:[[122,252,231,70],[297,99,159,89],[682,361,145,118],[877,125,102,91],[866,511,142,65]]},
  {name:'St. Mercy Hospital',kind:'hospital',floor:'#1c2422',light:'#8ed6b852',
    cover:[[119,116,153,97],[332,136,96,140],[735,131,183,77],[175,407,210,90],[671,407,116,117],[914,317,89,137]]}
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
  const clamped = Math.max(1, Math.min(DFWaves.total, wave));
  const act = DFWaves.act(clamped);
  const region = regions[act.region];
  const first = (act.id - 1) * 5 + 1;
  return {...region, first, last: first + 4, act: act.id, hazard: act.hazard};
}

function routesAfterWave(wave,seed) {
  const position = (wave-1)%regionSize+1;
  const open = position===4 ? 1 : position===2 ? 2 : 3;
  const first = ((seed>>>0)+Math.floor(wave/regionSize)+wave)%3;
  return Array.from({length:3},(_,i)=>(i+3-first)%3<open);
}
let obstacles = arena.cover.map(([x,y,w,h]) => ({x,y,w,h}));
const heroes = [
  {name:'Harrow', coat:'#233d55', skin:'#e3b283', accent:'#9eb0c4'},
  {name:'Vesper', coat:'#9e3040', skin:'#ecc5a8', accent:'#2a1c22'},
  {name:'Nox', coat:'#1c2430', skin:'#d7c4b0', accent:'#8aa0b8'},
  {name:'Mack', coat:'#f2e5ba', skin:'#e8a379', accent:'#55869d'}
];
let selectedHero = 0;
const difficulty = 1.08;
const specials = ['volt','squirrel','inlaw'];
const guests = ['saint','wake','mile','carol'];
const bosses = ['gatekeeper','choir','ram','broadcast'];
const enemyNames = {
  volt:'Spark Rat',squirrel:'Giant Squirrel',inlaw:'Mother-in-Law',
  saint:'The Static Saint',wake:'The Red Wake',mile:'The Quiet Mile',carol:'The Carol',
  sprinter:'Skitter',guard:'Riot Guard',shade:'Shade',brawler:'Maw',
  gatekeeper:'The Gatekeeper',choir:'Static Choir',ram:'Furnace Ram',broadcast:'The Broadcast'
};
const guestLooks = {
  saint:{face:'#c8d0d4',hair:'#2c3844',coat:'#3e5160'},
  wake:{face:'#e7c2b4',hair:'#3a2428',coat:'#8a3038'},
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
const weaponSlots = ['Service pistol','Rivet SMG','Breach shotgun','Scout rifle','Arc carbine','Bazooka','Grenade launcher','Cat bomb catapult'];
const consumables = {
  z:{key:'KeyZ',name:'Field medkit',label:'Medkit',available:r=>r.squad.some(op=>op.p.hp>0 && op.p.hp<op.p.max),
    use:r=>{const op=r.squad.filter(actor=>actor.p.hp>0).sort((a,b)=>a.p.hp-b.p.hp)[0]; op.p.hp=Math.min(op.p.max,op.p.hp+40);}},
  x:{key:'KeyX',name:'Armor plate',label:'Armor',available:r=>r.armor<60,
    use:r=>r.armor=Math.min(60,r.armor+30)},
  c:{key:'KeyC',name:'Ammo pack',label:'Ammo pack',available:()=>true,
    use:r=>r.reserve+=48}
};
const lamps = [{x: 115, y: 109}, {x: 894, y: 153}, {x: 247, y: 518}, {x: 1001, y: 490}];
const weapons = {
  'Service pistol': {extraMag:0, delay:1, damage:1, range:620, color:'#ffe0a0', trait:{reload:.6}, price:40},
  'Arc carbine': {extraMag:12, delay:1, damage:1, range:620, color:'#afe7ff', burst:true, trait:{chain:1, chainDamage:.5}, price:80},
  'Rivet SMG': {extraMag:18, delay:.56, damage:.49, range:425, color:'#aef4df', spread:[0], accuracy:.13, trait:{shred:.04, shredCap:1.4}, price:34},
  'Breach shotgun': {extraMag:-6, delay:2.8, damage:.64, range:300, color:'#ffc688', spread:[-.24,-.16,-.08,0,.08,.16,.24], trait:{knockback:60, stagger:.25, staggerAt:3}, price:42},
  'Bazooka': {extraMag:-11,delay:8.5,damage:1,range:665,color:'#ffaf77',impact:{radius:143,damage:173,color:'#ffaf77'},speed:500},
  'Grenade launcher': {extraMag:-9,delay:5.2,damage:1,range:490,color:'#ffe0a1',throw:'launcher'},
  'Cat bomb catapult': {extraMag:-10,delay:7,damage:1,range:460,color:'#ffb8e7',throw:'cat'},
  'Scout rifle': {extraMag:-4, delay:1.85, damage:2.35, range:820, color:'#e5ffac', trait:{pierce:2, ignoresShield:true}, price:75}
};
let record = DF.blankRecord();
try {
  const saved = JSON.parse(localStorage.getItem('dead-frequency-v2') || localStorage.getItem('dead-frequency-v1'));
  record = DF.hydrate(saved);
} catch {}
let mode = 'title';
let run;
let playMode = 'solo';
let barrelQueued2 = false;
const guestInput = {active:false, move:[0,0], fire:false, barrel:false, seen:0};
let audio;
let samplesReady;
const samples = new Map();

function loadGunSamples() {
  samplesReady ??= Promise.allSettled(['shot','casing','reload'].map(async name => {
    const response = await fetch(`audio/${name}.mp3`);
    if (!response.ok) throw new Error(`Audio unavailable: ${name}`);
    samples.set(name,await audio.decodeAudioData(await response.arrayBuffer()));
  })).then(results => {
    if (results.some(result => result.status === 'rejected')) samplesReady = undefined;
  });
  return samplesReady;
}

function gunSound(name, volume, delay = 0, duration) {
  if (inSim) { emit('sound', {kind:'gun', name, volume, delay, duration}); return; }
  playGun(name, volume, delay, duration);
}

function playGun(name, volume, delay = 0, duration) {
  const buffer = samples.get(name);
  if (!sound || audio?.state !== 'running' || !buffer) return;
  const source = audio.createBufferSource();
  const gain = audio.createGain();
  const start = audio.currentTime + delay;
  const length = Math.min(buffer.duration,duration ?? buffer.duration);
  source.buffer = buffer;
  gain.gain.setValueAtTime(volume,start);
  gain.gain.setValueAtTime(volume,start+Math.max(0,length-.035));
  gain.gain.linearRampToValueAtTime(0,start+length);
  source.connect(gain);
  gain.connect(audio.destination);
  source.start(start,0,length);
}

function changeCredits(amount) {
  record.credits += amount;
  saveRecord();
}

function saveRecord() {
  try { localStorage.setItem('dead-frequency-v2',JSON.stringify(record)); } catch {}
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
  mountRelics();
}
let sound = false;
let shotQueued = false;
let barrelQueued = false;
let animation = 0;
let lastTime = 0;

function tone(from, to, duration, volume, type = 'triangle') {
  if (inSim) { emit('sound', {kind:'tone', from, to, duration, volume, type}); return; }
  playTone(from, to, duration, volume, type);
}

function playTone(from, to, duration, volume, type = 'triangle') {
  if (!sound || !audio || audio.state !== 'running') return;
  const oscillator = audio.createOscillator();
  const gain = audio.createGain();
  const now = audio.currentTime;
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(from, now);
  oscillator.frequency.exponentialRampToValueAtTime(to, now + duration);
  gain.gain.setValueAtTime(volume, now);
  gain.gain.exponentialRampToValueAtTime(.001, now + duration);
  oscillator.connect(gain);
  gain.connect(audio.destination);
  oscillator.start();
  oscillator.stop(now + duration);
}

function screen(next, eyebrow, title, description, action) {
  mode = next;
  if (DFNet.role === 'host') DFNet.send({t:'phase', mode:next, label:eyebrow || 'IN THE FIELD', detail:description || ''});
  clearInput();
  const payload = {next, eyebrow, title, description, action};
  if (inSim) { emit('screen', payload); return; }
  if (globalThis.DF_HEADLESS) return;
  paintScreen(payload);
}

function paintScreen({next, eyebrow, title, description, action}) {
  $('intermission').hidden = next !== 'outpost';
  const browsing = next !== 'title' && next !== 'dead';
  $('roster').hidden = browsing;
  $('squadPick').hidden = browsing;
  $('stylePick').hidden = browsing;
  $('linkRow').hidden = browsing || (playMode !== 'link' && playMode !== 'join');
  $('duoHint').hidden = browsing || playMode !== 'duo';
  if (browsing) $('relicPick').hidden = true;
  else mountRelics();
  $('overlay').hidden = next === 'play';
  const inRun = next === 'play' || next === 'pause';
  $('hud').hidden = !inRun;
  $('loadout').hidden = !inRun;
  $('recordButton').disabled = inRun;
  $('radio').hidden = next !== 'play';
  $('pause').disabled = next !== 'play' && next !== 'pause';
  $('pause').textContent = next === 'pause' ? 'Resume [P]' : 'Pause [P]';
  if (next === 'play') canvas.focus({preventScroll:true});
  $('panel').classList.toggle('compact', next !== 'title');
  if (next === 'play') return;
  $('eyebrow').textContent = eyebrow;
  $('title').textContent = title;
  $('description').textContent = description;
  $('action').hidden = !action;
  $('action').textContent = action || '';
  $('choices').hidden = next !== 'upgrade';
  if (next === 'upgrade') mountOffers();
  const bonus = Math.min(5, Math.floor(record.total / 25));
  $('records').textContent = ['upgrade','pause','outpost','reward'].includes(next) ? '' :
    `Best wave ${record.best} · Lifetime kills ${record.total} · Starting HP bonus +${bonus * 5}/25 · ${record.credits} credits · LV ${rankAt(record.xp)} · ${DF.styles.find(style => style.id === record.career.style)?.name || 'Field signal'} · Contracts ${Object.keys(record.career.contracts).length}/${DF.contracts.length}`;
  if (action) $('action').focus({preventScroll:true});
}

function clearInput() {
  keys.clear();
  shotQueued = barrelQueued = false;
  touch.move = touch.fire = null;
}

function begin() {
  if (DFNet.role === 'guest') return;
  const rank = rankAt(record.xp);
  const max = 100 + Math.min(5, Math.floor(record.total / 25)) * 5+(rank>=4?12:0);
  const speed = 235*(rank>=7?1.08:1);
  const duo = playMode === 'duo' || (playMode === 'link' && DFNet.linked());
  const lead = makeOperator(0, selectedHero, max, speed, duo ? W/2-40 : W/2);
  run = {
    hero: selectedHero, weapon: 'Service pistol', owned: new Set(['Service pistol']),
    stock:{z:0,x:0,c:0}, spent:0, tripSpent:0, duoClears:0,
    armor:rank>=2?15:0, cleared:0,bestStreak:0,
    seed: Number.isFinite(globalThis.DF_SEED) ? (globalThis.DF_SEED >>> 0) : (Math.random()*0xffffffff)>>>0,
    secondary:'grenade',throwStock:{grenade:rank>=6?3:2,molotov:rank>=6?1:0,brick:2,stink:0},
    thrown:[],zones:[],throwDelay:0,dialogue:'',dialogueTime:0,perkNotice:'',perkTime:0,
    bossStarted:false, barrels:[], stains:[], bodies:[], blastRings:[],
    squad:[lead], p:lead.p,
    wave: 0, kills: 0, score:0, streak:0, streakTime:0, powers:lead.powers, enemies: [], bullets: [], acid: [], target: null, particles: [], drops: [],
    ammo: 12, mag: 12, reserve: (rank>=3?108:84)-(duo?12:0), damage: 26, fireDelay: .19,
    reloadSpeed: rank>=5?.9184:1.12, reload: 0, fire: 0, dodge: 0, roll: 0, invuln: 0,
    flash: 0, spawn: 0, left: 0, elapsed: 0, tiers: {}, fuses: [], iceCracks: []
  };
  run.rng = makeRng(run.seed);
  if (duo) run.squad.push(makeOperator(1, (selectedHero+1)%heroes.length, max, speed, W/2+40));
  DF.applyRelic(run, record.career);
  let start = globalThis.DF_WAVE || 1;
  if (!globalThis.DF_HEADLESS && !globalThis.DF_WAVE) {
    const params = new URLSearchParams(location.search);
    if (params.has('debug') && params.has('wave')) start = clamp(Number(params.get('wave')) || 1, 1, DFWaves.total);
  }
  run.wave = start - 1;
  nextWave();
}

function seatGuest() {
  if (!run || run.squad.length > 1 || mode === 'dead') return;
  const lead = run.squad[0];
  const partner = makeOperator(1, (lead.hero+1)%heroes.length, lead.p.max, lead.p.speed, clamp(lead.p.x+48, 40, W-40));
  partner.p.y = lead.p.y;
  partner.p.hp = lead.p.hp;
  partner.ammo = Math.min(run.mag, Math.max(0, run.reserve));
  run.reserve -= partner.ammo;
  run.squad.push(partner);
  run.budget += 8;
  run.maxAlive += 2;
  syncLeft();
  publishShell();
  if (DFNet.role === 'host' && mode !== 'play') {
    DFNet.send({t:'phase', mode, label:$('eyebrow').textContent, detail:$('description').textContent});
  }
}

function rallySquad() {
  const spots = run.squad.length > 1 ? [W/2-40, W/2+40] : [W/2];
  run.squad.forEach((op, index) => {
    if (op.dead || op.p.hp <= 0) {
      op.dead = false;
      op.down = 0;
      op.p.hp = Math.max(1, Math.round(op.p.max * .55));
    }
    op.roll = 0;
    op.glide.x = op.glide.y = 0;
    op.p.x = spots[index] || W/2;
    op.p.y = H/2;
  });
  run.p = run.squad[0].p;
  run.powers = run.squad[0].powers;
  run.ammo = run.squad[0].ammo;
}

function nextWave(sector = 1) {
  run.wave++;
  run.bossStarted = false;
  run.endBark = false;
  run.region = regionForWave(run.wave);
  run.sector = sector;
  arena = run.region.arena;
  obstacles = makeCover(arena,run.seed+run.wave*19013,sector);
  run.glide = {x:0,y:0};
  rallySquad();
  run.bullets.length = run.drops.length = run.particles.length = run.thrown.length = run.zones.length = 0;
  buildYard();
  run.acid.length = 0;
  run.target = null;
  openDirector();
  prepareBattlefield();
  if (run.wave >= 2) directorSpawn(guests[Math.floor(roll() * guests.length)], true);
  const params = globalThis.DF_HEADLESS ? null : new URLSearchParams(location.search);
  if (globalThis.DF_BOSS_NOW || (params && params.has('debug') && params.has('boss'))) {
    run.enemies.length = 0;
    run.budget = 0;
    run.spawn = 0;
  }
  syncLeft();
  renderLoadout();
  run.streak = run.streakTime = 0;
  run.reserve += 14;
  screen('play');
  updateHud();
  if (run.wave === 1) bark('opening',true);
  else if (run.wave % 3 === 0) bark('ambush',true);
  tone(125, 55, .65, .075, 'sawtooth');
  publishShell();
}

function reload(op = run?.squad?.[0]) {
  if (mode !== 'play' || !op || op.dead || op.p.hp <= 0 || op.reload || op.ammo === run.mag || !run.reserve) return;
  op.reload = run.reloadSpeed * (weapons[run.weapon].trait?.reload ?? 1);
  run.reload = op.reload;
  gunSound('reload',.7);
}

function dodge(op = run?.squad?.[0]) {
  if (mode !== 'play' || !op || op.dead || op.p.hp <= 0 || op.dodge || op.roll) return;
  const v = movement(op);
  op.rollX = v.x || v.y ? v.x : Math.cos(op.p.angle);
  op.rollY = v.x || v.y ? v.y : Math.sin(op.p.angle);
  op.roll = .19;
  op.dodge = 1.4;
  op.invuln = Math.max(op.invuln, .25);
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
        const dx = aim.x - op.p.x;
        const dy = aim.y - op.p.y;
        const len = Math.hypot(dx, dy) || 1;
        intent.aim = {x: dx / len, y: dy / len};
      }
      intent.fire = keys.has('Space') || shotQueued || touch.fire !== null;
      intent.barrel = keys.has('KeyF') || barrelQueued;
      intent.reload = keys.has('KeyR');
      intent.dodge = keys.has('ShiftLeft') || keys.has('ShiftRight');
      intent.throw = keys.has('KeyG');
      intent.cycle = keys.has('KeyE');
    } else if (remote) {
      intent.move = {x: guestInput.move[0] || 0, y: guestInput.move[1] || 0};
      intent.fire = !!guestInput.fire;
      intent.barrel = !!guestInput.barrel;
      intent.reload = !!guestInput.reloadHeld;
      intent.dodge = !!guestInput.dodgeHeld;
    } else {
      intent.move = normalizeMove(
        Number(keys.has('KeyL')) - Number(keys.has('KeyJ')),
        Number(keys.has('KeyK')) - Number(keys.has('KeyI'))
      );
      intent.fire = keys.has('KeyU');
      intent.barrel = keys.has('KeyY') || barrelQueued2;
      intent.reload = keys.has('KeyO');
      intent.dodge = keys.has('Semicolon');
    }
    intent.reloadEdge = intent.reload && !prev.reload;
    intent.dodgeEdge = intent.dodge && !prev.dodge;
    intent.throwEdge = intent.throw && !prev.throw;
    intent.cycleEdge = intent.cycle && !prev.cycle;
    op.intent = intent;
  }
  shotQueued = barrelQueued = barrelQueued2 = false;
}

function overlaps(x, y, r, box) {
  return Math.hypot(x - clamp(x, box.x, box.x + box.w), y - clamp(y, box.y, box.y + box.h)) < r;
}

function move(body, dx, dy) {
  const x = clamp(body.x + dx, 22 + body.r, W - 22 - body.r);
  const y = clamp(body.y + dy, 22 + body.r, H - 22 - body.r);
  if (!obstacles.some(box => overlaps(x, body.y, body.r, box))) body.x = x;
  if (!obstacles.some(box => overlaps(body.x, y, body.r, box))) body.y = y;
}

function openDirector() {
  const entry = DFWaves.wave(run.wave);
  const scaling = DFWaves.scaling;
  const duo = run.squad.length > 1;
  run.route = run.pendingRoute || DFWaves.routes.none;
  run.pendingRoute = null;
  run.budgetStart = entry.budget * (run.route.budgetMult || 1) * (duo ? 1.4 : 1);
  run.budget = run.budgetStart;
  run.maxAlive = Math.round(entry.maxAlive * (duo ? 1.25 : 1));
  run.spawn = entry.interval;
  run.guaranteed = [...(entry.guaranteed || [])];
  run.introShown = run.introShown || {};
  if (run.route.extra) for (const type of run.route.extra) directorSpawn(type, true);
  if (run.route.extraBarrels) run.extraBarrels = run.route.extraBarrels;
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

function announce(type) {
  const line = DFWaves.intros[type];
  if (!line || run.introShown[type]) return;
  run.introShown[type] = true;
  run.dialogue = line;
  run.dialogueTime = 4.2;
  run.dialogueEvent = 'intro';
  const text = `Relay: “${line}”`;
  if (inSim) emit('bark', {line: text});
  else showBark(text);
}

function directorSpawn(forced, freePoint) {
  const entry = DFWaves.wave(run.wave);
  const type = forced || ((run.budgetStart - run.budget) >= run.budgetStart * .5 && run.guaranteed.length ? run.guaranteed.shift() : pickMix(entry));
  if (!type || !enemyStats[type]) return false;
  const cost = DFWaves.costOf(type, guests);
  if (!forced && cost > run.budget + .001) { run.budget = 0; return false; }
  const point = spawnPoint(entry, enemyStats[type].r) || (freePoint ? entryPoint(enemyStats[type].r) : null);
  if (!point) return false;
  addEnemy(type, point.x, point.y);
  if (!forced || guests.includes(type)) run.budget = Math.max(0, run.budget - cost);
  announce(type);
  return true;
}

function maybeBoss() {
  const entry = DFWaves.wave(run.wave);
  if (!entry.boss || run.bossStarted) return;
  const spent = run.budgetStart - run.budget;
  if (spent >= run.budgetStart * (entry.boss.arriveAt ?? .4) || run.budget <= 0) startBoss();
}

function spawnEnemy() {
  const entry = DFWaves.wave(run.wave);
  const alive = run.enemies.filter(enemy => enemy.hp > 0).length;
  if (run.budget > 0 && alive < run.maxAlive) directorSpawn();
  maybeBoss();
  syncLeft();
}

function forcedElite() {
  if (globalThis.DF_ELITE && DFWaves.elites[globalThis.DF_ELITE]) return globalThis.DF_ELITE;
  if (globalThis.DF_HEADLESS) return null;
  const params = new URLSearchParams(location.search);
  const key = params.has('debug') ? params.get('elite') : null;
  return key && DFWaves.elites[key] ? key : null;
}

function addEnemy(type,x,y,splitChild = false) {
  const stats = enemyStats[type];
  const scaling = DFWaves.scaling;
  const entry = DFWaves.wave(run.wave);
  const boss = bosses.includes(type);
  const bossSpec = boss ? entry.boss : null;
  const growth = boss ? scaling.bossHpPerWave : scaling.hpPerWave;
  const eliteKey = boss || splitChild ? null : (forcedElite() || ((entry.eliteChance && entry.eliteTypes.length && roll() < entry.eliteChance) ? entry.eliteTypes[Math.floor(roll() * entry.eliteTypes.length)] : null));
  const elite = eliteKey ? DFWaves.elites[eliteKey] : null;
  const power = 1 + scaling.powerCoupling * (run.damage / scaling.baseDamage - 1);
  let hp = stats.hp * scaling.difficulty * (1 + growth * (run.wave - 1)) * power * (elite?.hpMult || 1);
  if (bossSpec?.hpMult) hp *= bossSpec.hpMult;
  const act = DFWaves.act(run.wave).id;
  const damage = stats.damage * scaling.difficulty * scaling.damagePerAct[act - 1];
  const speed = (stats.speed + Math.min(scaling.speedCap, run.wave * scaling.speedPerWave)) * (elite?.speedMult || 1);
  const guest = guests.includes(type);
  run.enemies.push({...stats, damage, x, y, type, hp, maxHp: hp, angle: 0, hit: 0, windup: 0, charge: 0,
    speed, cooldown: .6 + roll(),
    female: !guest && !boss && roll() < .45,
    steer: roll() < .5 ? 1 : -1, phase: roll() * TAU,
    elite: eliteKey || null, splitChild: !!splitChild, regenDelay: 0, shieldFront: !!elite?.frontShield,
    bossPhase: 0, enraged: false, pattern: bossSpec?.phases?.[0]?.pattern || (boss ? type : null),
    bulletTaken: elite?.bulletTaken ?? 1, explosiveTaken: elite?.explosiveTaken ?? 1});
}

function entryPoint(radius) {
  const options = [{x:W/2,y:66},{x:W/2,y:H-57},{x:58,y:315},{x:W-58,y:315}];
  const near = point => {
    const alive = livingOps();
    return alive.length ? Math.min(...alive.map(op => distance(point, op.p))) : distance(point, run.p);
  };
  return options.filter(point=>!obstacles.some(box=>overlaps(point.x,point.y,radius,box)))
    .sort((a,b)=>near(b)-near(a))[0];
}

function startBoss() {
  const spec = DFWaves.wave(run.wave).boss;
  if (!spec) return;
  run.bossStarted = true;
  run.acid.length = 0;
  const spawnAt = type => {
    const gate = entryPoint(enemyStats[type].r);
    addEnemy(type, gate.x, gate.y);
  };
  spawnAt(spec.type);
  if (spec.partner) spawnAt(spec.partner);
  for (const op of livingOps()) op.p.hp = Math.min(op.p.max, op.p.hp + 25);
  run.reserve += 42;
  bark('boss',true);
  tone(65,30,1.1,.15,'sawtooth');
}

function nextUnlock(includeHeavy) {
  const names = includeHeavy
    ? ['Rivet SMG','Breach shotgun','Scout rifle','Arc carbine','Bazooka','Grenade launcher','Cat bomb catapult']
    : ['Rivet SMG','Breach shotgun','Scout rifle','Arc carbine'];
  return names.find(name => !run.owned.has(name)) || null;
}

function weaponReward() {
  const name = nextUnlock(run.wave >= 10);
  if (!name) { salvage(); return; }
  const ammo = {'Rivet SMG':84,'Breach shotgun':24,'Scout rifle':32,'Arc carbine':90,'Bazooka':8,'Grenade launcher':12,'Cat bomb catapult':10}[name];
  run.rewardWeapon = name;
  run.rewardAmmo = ammo;
  screen('reward','BOSS DOWN',`${name} unlocked`, shop.find(item => item.name === name)?.detail || 'A new weapon for the next act.', 'Equip and visit outpost');
  tone(225,530,.5,.08);
}

function tierReward() {
  run.tiers = run.tiers || {};
  const names = [...run.owned].slice(0, 3);
  while (names.length < 3) names.push(run.weapon);
  run.offers = names.map(name => [`${name} tier`, `Raise ${name} one tier`, runState => {
    runState.tiers = runState.tiers || {};
    runState.tiers[name] = Math.min(2, (runState.tiers[name] || 0) + 1);
  }]);
  screen('upgrade', 'BOSS DOWN', 'Pick a tier', 'One weapon comes back stronger.');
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

function equipWeapon(name) {
  if (!run?.owned.has(name) || run.weapon === name) return;
  const previous = run.weapon;
  run.mag += weapons[name].extraMag - weapons[previous].extraMag;
  for (const op of run.squad) {
    op.magazines.set(previous, op.ammo);
    if (op.magazines.has(name)) op.ammo = op.magazines.get(name);
    else {
      op.ammo = Math.min(run.mag, run.reserve);
      run.reserve -= op.ammo;
    }
    op.reload = op.burst = 0;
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
  for (const [i,name] of weaponSlots.entries()) {
    if (!run.owned.has(name)) continue;
    const button = document.createElement('button');
    button.textContent = `${i+1} ${name}`;
    button.dataset.weapon = name;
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
  if (run?.rewardWeapon) {
    run.owned.add(run.rewardWeapon);
    run.reserve += run.rewardAmmo || 0;
    equipWeapon(run.rewardWeapon);
  }
  openOutpost();
}

function clearShot(from, to) {
  return !obstacles.some(box => {
    let entry = 0;
    let exit = 1;
    for (const [axis, size] of [['x','w'], ['y','h']]) {
      const delta = to[axis] - from[axis];
      const low = box[axis] - 2;
      const high = box[axis] + box[size] + 2;
      if (!delta) {
        if (from[axis] < low || from[axis] > high) return false;
        continue;
      }
      const a = (low - from[axis]) / delta;
      const b = (high - from[axis]) / delta;
      entry = Math.max(entry, Math.min(a,b));
      exit = Math.min(exit, Math.max(a,b));
      if (entry > exit) return false;
    }
    return true;
  });
}

function selectTarget(op = run.squad[0]) {
  let target = null;
  let best = Infinity;
  const melee = op.ammo + run.reserve === 0;
  const limit = melee ? 52 : weapons[run.weapon].range;
  for (const enemy of run.enemies) {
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
  const quarry = nearestOp(enemy);
  return enemy.type === 'shade' && !enemy.hit && quarry && distance(enemy,quarry.p)>105 &&
    Math.sin(run.elapsed*2.7+enemy.phase)<.72;
}

function chainBullet(from, bullet) {
  const next = run.enemies.filter(enemy => enemy !== from && enemy.hp > 0 && distance(enemy, from) < 170)
    .sort((a, b) => distance(a, from) - distance(b, from))[0];
  if (!next) return;
  next.hp -= bullet.damage * (bullet.chainDamage || .5) * (next.bulletTaken || 1);
  next.hit = .11;
  bullet.chained = true;
}

function detonate(blast) {
  run.blastRings.push({x: blast.x, y: blast.y, life: .36});
  for (const enemy of run.enemies) {
    if (enemy.hp <= 0 || enemy.elite === 'volatile' || distance(blast, enemy) > blast.radius) continue;
    enemy.hp -= blast.damage * (enemy.explosiveTaken || 1);
    enemy.hit = .14;
  }
  for (const op of livingOps()) {
    if (distance(blast, op.p) < blast.radius) damagePlayer(blast.damage * .6, op);
  }
  for (const barrel of run.barrels) {
    if (!barrel.spent && distance(blast, barrel) < blast.radius) explodeBarrel(barrel);
  }
  tone(70, 30, .3, .12, 'sawtooth');
}

function advanceBoss(enemy) {
  const spec = DFWaves.wave(run.wave).boss;
  if (!spec || enemy.bossPhase == null) return;
  const ratio = enemy.hp / enemy.maxHp;
  if (spec.phases) {
    let phase = 0;
    spec.phases.forEach((entry, index) => { if (ratio <= entry.at) phase = index; });
    if (phase !== enemy.bossPhase) {
      enemy.bossPhase = phase;
      enemy.pattern = spec.phases[phase].pattern;
      enemy.enrage = spec.phases[phase].enrage || 1;
      telegraphBoss(enemy, spec.phases[phase].pattern);
      const escort = spec.phases[phase].escort || 0;
      run.budget += escort;
      if (spec.phases[phase].summon) {
        for (let i = 0; i < 3; i++) directorSpawn(spec.phases[phase].summon, true);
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
  bark('boss', true);
  tone(90, 40, .4, .1, 'sawtooth');
  emit('hud');
  enemy.pattern = pattern;
}

function shieldBlocks(enemy, bullet) {
  if ((!enemy.shieldFront && enemy.type !== 'guard') || enemy.stun) return false;
  const incoming = Math.atan2(-bullet.dy,-bullet.dx);
  return Math.cos(incoming-enemy.angle)>.36;
}

function damagePlayer(damage, op = run.squad?.[0]) {
  if (!op || op.dead || op.p.hp <= 0 || op.invuln || op.powers.shield) return;
  const p = op.p;
  const absorbed = Math.min(run.armor,damage);
  run.armor -= absorbed;
  p.hp = Math.max(0,p.hp-damage+absorbed);
  op.invuln = .68;
  if (op.slot === 0) run.invuln = op.invuln;
  burst(p.x,p.y,'#e26b53',12);
  tone(73,35,.2,.13,'square');
  if (p.hp > 0) return;
  if (!livingOps().length) die();
  else op.down = 10;
}

function enemyAttack(enemy, gap, direct, dt) {
  enemy.cooldown = Math.max(0,enemy.cooldown-dt);
  enemy.charge = Math.max(0,enemy.charge-dt);
  if (enemy.charge) return;
  const pattern = enemy.pattern || enemy.type;
  const boss = pattern === 'gatekeeper';
  const electric = enemy.type === 'volt';
  const choir = pattern === 'choir';
  const radial = enemy.type === 'inlaw' || enemy.type === 'carol' || choir;
  const cone = enemy.type === 'wake';
  const ranged = electric || radial || cone || enemy.type === 'spitter' || (boss && !enemy.nextCharge);
  const charges = enemy.type === 'heavy' || enemy.type === 'warden' || enemy.type === 'squirrel' || enemy.type === 'saint' || pattern === 'ram' || boss;
  const attackRange = {choir:395,ram:410,inlaw:182,carol:182}[enemy.type] ??
    (boss ? (ranged ? 382 : 275) : ranged ? 320 : 235);
  if (enemy.windup) {
    enemy.windup = Math.max(0,enemy.windup-dt);
    if (enemy.windup) return;
    const rushed = enemy.enraged || (enemy.enrage || 1) > 1;
    enemy.cooldown = (boss ? (rushed ? .85 : 1.35) : electric ? 1.35 : choir ? 1.65 : pattern === 'ram' ? 1.25 : ranged ? 2.5 : 3.4) * (rushed && (choir || pattern === 'ram') ? .7 : 1) / (enemy.enrage || 1);
    if (boss) enemy.nextCharge = !enemy.nextCharge;
    if (ranged) {
      const {x,y,attackAngle} = enemy;
      for (const offset of radial ? Array.from({length:choir ? 14 : 8},(_,i)=>i*TAU/(choir ? 14 : 8)) : boss ? [-.38,-.19,0,.19,.38] : cone ? [-.22,0,.22] : [0]) {
        const angle = attackAngle + offset;
        const speed = electric ? 385 : radial ? (choir ? 240 : 175) : boss ? 315 : 245;
        const actMult = DFWaves.scaling.damagePerAct[DFWaves.act(run.wave).id - 1];
        run.acid.push({x,y,dx:Math.cos(angle)*speed,dy:Math.sin(angle)*speed,life:radial && !choir ? 1.17 : 1.7,boss:boss||choir,electric,radial,damage:(boss||choir ? 18 : electric ? 13 : radial ? 16 : 14)*difficulty*actMult*(guests.includes(enemy.type) ? 1.2 : 1)});
      }
      tone(180,95,.25,.045,'sawtooth');
    } else enemy.charge = pattern === 'ram' ? .76 : boss ? .58 : .43;
  } else if (!enemy.cooldown && (ranged || charges) && gap < attackRange &&
      (radial || gap > 55) && clearShot(enemy,nearestOp(enemy)?.p || run.p)) {
    enemy.attackAngle = direct;
    enemy.windup = electric ? .31 : radial ? .78 : ranged ? .56 : .68;
  }
}

function shoot(op, target) {
  if (!op || op.fire || op.reload || op.p.hp <= 0) return;
  if (!op.ammo) {
    reload(op);
    if (!run.reserve) {
      op.fire = .25;
      const p = op.p;
      for (const enemy of run.enemies) {
        if (distance(p, enemy) < 52) {
          enemy.hp -= 13;
          enemy.hit = .12;
          burst(enemy.x, enemy.y, '#9f4939', 4);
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
  if (weapon.throw) launchThrowable(weapon.throw,target,.44,p);
  else for (const offset of weapon.spread ?? [0]) {
    const angle = a + offset;
    const speed = weapon.speed ?? 810;
    const bonus = DF.masteryBonus(record.career, run.weapon);
    const tier = run.tiers?.[run.weapon] || 0;
    const trait = weapon.trait || {};
    run.bullets.push({x,y,dx:Math.cos(angle)*speed,dy:Math.sin(angle)*speed,
      life:(weapon.range+25)/speed,damage:Math.round(run.damage*weapon.damage*(1+tier*.2))+bonus,color:weapon.color,impact:weapon.impact,
      pierce:(trait.pierce || 0) + (trait.pierce ? tier : 0), ignoresShield:!!trait.ignoresShield,
      shred:trait.shred ? trait.shred + tier*.02 : 0, shredCap:(trait.shredCap || 1.4) + tier*.1,
      knockback:trait.knockback || 0, stagger:trait.stagger ? trait.stagger + tier*.05 : 0, staggerAt:trait.staggerAt || 0,
      chain: trait.chain && (!weapon.burst || op.burst === 2) ? trait.chain + tier : 0,
      chainDamage:(trait.chainDamage || .5) + tier*.1, shot: op.shots || 0});
  }
  op.ammo--;
  if (op.slot === 0) run.ammo = op.ammo;
  if (!op.ammo) reload(op);
  if (weapon.burst) {
    op.burst = (op.burst + 1) % 3;
    op.fire = op.burst ? .067 : Math.max(run.fireDelay, .15);
  } else op.fire = Math.max(.1,run.fireDelay*weapon.delay);
  if (op.powers.frenzy) op.fire *= .58;
  op.flash = .07;
  if (op.slot === 0) run.flash = op.flash;
  burst(x,y,'#ffc283',4);
  if (weapon.impact || weapon.throw) {
    tone(110,45,.19,.11,'square');
    return;
  }
  const shellAngle = p.angle + Math.PI*.58;
  run.particles.push({x,y,dx:Math.cos(shellAngle)*85,dy:Math.sin(shellAngle)*85,life:.39,color:'#e3bd5b',casing:true});
  gunSound('shot',run.weapon === 'Rivet SMG' ? .31 : .52,0,run.weapon === 'Rivet SMG' ? .25 : .48);
  gunSound('casing',.49,.2);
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
  ['Extended magazine', '+4 magazine capacity and 22 rounds', r => {r.mag += 4; r.reserve += 22;}],
  ['Trigger spring', 'Fire 13% faster', r => r.fireDelay = Math.max(.065, r.fireDelay * .87)],
  ['Light kit', '+18 movement speed', r => { for (const op of r.squad) op.p.speed += 18; }],
  ['Supply cache', '+60 rounds and heal 15 HP', r => {r.reserve += 60; r.p.hp = Math.min(r.p.max, r.p.hp + 15);}]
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
    button.onclick = () => { apply(run); openOutpost(); };
    $('choices').append(button);
  });
  $('choices').firstElementChild?.focus({preventScroll:true});
}

const shop = [
  {name:'Rivet SMG', detail:'Rapid automatic fire · 30-round base magazine · 84 rounds', cost:34, weapon:true, ammo:84},
  {name:'Breach shotgun', detail:'Seven-pellet spread · 24 rounds', cost:42, weapon:true, ammo:24},
  {name:'Scout rifle', detail:'Hard hits and longer targeting range · 32 rounds', cost:75, weapon:true, ammo:32},
  {name:'Ammo pack', detail:'+48 reserve rounds · C to use', cost:18, item:'c'},
  {name:'Field medkit', detail:'Restores up to 40 HP · Z to use', cost:22, item:'z'},
  {name:'Armor plate', detail:'+30 armor, up to 60 · X to use', cost:28, item:'x'},
  {name:'Grenade',detail:'Blast a group · pack of 2',cost:16,throwable:'grenade'},
  {name:'Molotov cocktail',detail:'Leave a patch of fire · pack of 2',cost:19,throwable:'molotov'},
  {name:'Brick',detail:'Stagger a nearby enemy · pack of 2',cost:9,throwable:'brick'},
  {name:'Poop',detail:'Leave a slowing stink cloud · pack of 2',cost:11,throwable:'stink'},
  {name:'Bazooka',detail:'Direct-fire splash damage · 8 rounds',cost:92,weapon:true,ammo:8,wave:5},
  {name:'Grenade launcher',detail:'Lob shells over cover · 12 rounds',cost:104,weapon:true,ammo:12,wave:7},
  {name:'Cat bomb catapult',detail:'Lob a cat-shaped bomb that leaves fire · 10 rounds',cost:125,weapon:true,ammo:10,wave:9}
];

function shopArt(name) {
  const icon = document.createElement('canvas');
  icon.width = 64;
  icon.height = 34;
  icon.setAttribute('aria-hidden','true');
  icon.className = 'shop-art';
  const g = icon.getContext('2d');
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
    const long = name === 'Scout rifle' || name === 'Breach shotgun';
    const length = name === 'Service pistol' ? 28 : long ? 48 : 38;
    block(g,7,10,length,7,'#778c82',weapons[name].color,'#243a35',3);
    block(g,15,17,8,name === 'Rivet SMG' ? 12 : 8,'#7b5743','#c79e69','#4f3a30',2);
    if (long) block(g,28,15,18,5,'#a26c47','#dfaa78','#643b33',2);
    if (name === 'Scout rifle') block(g,25,4,14,4,'#a2b08d','#e6f5b9','#314637',2);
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

function openOutpost() {
  run.tripSpent = 0;
  $('shopTabs').dataset.filter = 'weapons';
  if (run.wave % 3 === 2) bark('break',true);
  screen('outpost',`WAVE ${run.wave} CLEARED`,'Outpost','Buy gear for the next fight, then choose a route. Supplies go on your belt for use in combat.');
  $('shopStatus').textContent = '';
  const routes = $('routes');
  routes.replaceChildren();
  const next = regionForWave(run.wave+1);
  const open = routesAfterWave(run.wave,run.seed);
  const nextEntry = DFWaves.wave(Math.min(DFWaves.total, run.wave + 1));
  const routeKeys = Object.keys(DFWaves.routes).filter(key => key !== 'none');
  const forcedRoute = !globalThis.DF_HEADLESS && new URLSearchParams(location.search).has('debug')
    ? new URLSearchParams(location.search).get('route') : globalThis.DF_ROUTE;
  const directions = [['ArrowLeft','Left','←'],['ArrowUp','Ahead','↑'],['ArrowRight','Right','→']];
  $('routeHeading').textContent = `${next.name} · Waves ${next.first}–${next.last} · ${open.filter(Boolean).length} open`;
  for (const [sector,[key,label,arrow]] of directions.entries()) {
    const destination = next.arena;
    const modifier = nextEntry.boss ? DFWaves.routes.none
      : DFWaves.routes[forcedRoute] || DFWaves.routes[routeKeys[Math.floor(makeRng(run.seed + run.wave * 97 + sector)() * routeKeys.length)]];
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = `${arrow} ${label} · ${next.sectors[sector]} · ${modifier.name}`;
    button.disabled = !open[sector];
    const condition = !open[sector] ? 'Blocked' : modifier.detail || (destination===arenas[2]?'Ice reduces traction':destination===arenas[1]?'Creek slows movement':
      destination.kind==='docks'?'Floodwater slows movement':'');
    if (condition) {
      const subtitle = document.createElement('small');
      subtitle.textContent = condition;
      button.append(subtitle);
    }
    button.setAttribute('aria-keyshortcuts',key);
    button.onclick = () => { if (mode === 'outpost' && open[sector]) { run.pendingRoute = modifier; nextWave(sector); } };
    routes.append(button);
  }
  renderShop();
  routes.children[open.indexOf(true)].focus({preventScroll:true});
}

function renderShop(focusName) {
  paintCredits('balance', record.credits);
  $('spent').textContent = run.tripSpent;
  $('totalSpent').textContent = run.spent;
  const list = $('shop');
  const filter = $('shopTabs').dataset.filter ?? 'weapons';
  for (const button of $('shopTabs').children) button.setAttribute('aria-pressed',String(button.dataset.filter===filter));
  $('outpostBark').textContent = run.dialogueEvent==='break' ? `${heroes[run.hero].name}: “${run.dialogue}”` : '';
  list.replaceChildren();
  for (const item of shop) {
    const {name,detail,cost,weapon,item:slot,throwable,wave} = item;
    const category = wave ? 'heavy' : weapon ? 'weapons' : throwable ? 'throwables' : 'supplies';
    if (category !== filter) continue;
    const owned = weapon && run.owned.has(name);
    const equipped = owned && run.weapon === name;
    const locked = !owned && run.wave<(wave ?? 0);
    const unavailable = locked || equipped || (!owned && record.credits < cost);
    const button = document.createElement('button');
    const label = document.createElement('strong');
    const copy = document.createElement('small');
    button.type = 'button';
    label.textContent = name;
    const price = document.createElement('span');
    price.className = 'price';
    price.textContent = locked ? `After wave ${wave}` : equipped ? 'Equipped' : owned ? 'Owned · Equip' : `${cost} credits`;
    const count = slot ? run.stock[slot] : throwable ? run.throwStock[throwable] : null;
    copy.textContent = `${detail}${count===null?'':' · Carrying '+count}`;
    button.append(shopArt(name),label,price,copy);
    button.setAttribute('aria-disabled',String(Boolean(unavailable)));
    button.onclick = () => {
      if (mode !== 'outpost' || unavailable) return;
      if (!owned) {
        changeCredits(-cost);
        run.spent += cost;
        run.tripSpent += cost;
      }
      if (weapon) {
        if (!owned) run.reserve += item.ammo;
        run.owned.add(name);
        equipWeapon(name);
      } else if (throwable) {
        run.throwStock[throwable] += 2;
        if (!run.throwStock[run.secondary]) run.secondary = throwable;
      } else run.stock[slot]++;
      const result = weapon ? 'equipped' : 'added to your belt';
      $('shopStatus').textContent = owned ? `${name} equipped.` :
        `${name} ${result} · paid ${cost} credits · ${record.credits} left.`;
      tone(270,470,.13,.045);
      renderShop(name);
    };
    list.append(button);
    if (name === focusName) button.focus({preventScroll:true});
  }
  const act = run ? DFWaves.act(Math.min(DFWaves.total, run.wave + 1)).id : 1;
  if (filter === 'weapons') {
    for (const name of run.owned) {
      const tier = run.tiers?.[name] || 0;
      const nextTier = tier + 1;
      if (nextTier > 2 || (nextTier === 1 && act < 3) || (nextTier === 2 && act < 5)) continue;
      const cost = Math.round((weapons[name].price || 40) * (nextTier === 1 ? .6 : 1));
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = `${name} Mk ${nextTier === 1 ? 'II' : 'III'} · ${cost} credits`;
      button.setAttribute('aria-disabled', String(record.credits < cost));
      button.onclick = () => {
        if (record.credits < cost || mode !== 'outpost') return;
        changeCredits(-cost);
        run.spent += cost;
        run.tiers = run.tiers || {};
        run.tiers[name] = nextTier;
        $('shopStatus').textContent = `${name} is now Mk ${nextTier === 1 ? 'II' : 'III'}.`;
        renderShop(name);
      };
      list.append(button);
    }
  }
  for (const name of filter==='weapons' ? ['Service pistol','Arc carbine'] : []) {
    if (!run.owned.has(name)) continue;
    const button = document.createElement('button');
    button.type = 'button';
    button.append(shopArt(name),document.createTextNode(run.weapon === name ? `${name} equipped` : `Equip ${name}`));
    button.setAttribute('aria-disabled',String(run.weapon === name));
    button.onclick = () => {
      if (mode !== 'outpost' || run.weapon === name) return;
      equipWeapon(name);
      $('shopStatus').textContent = `${name} equipped.`;
      renderShop(name);
    };
    list.append(button);
    if (name === focusName) button.focus({preventScroll:true});
  }
}

function die() {
  if (mode === 'dead') return;
  grantContracts();
  record.best = Math.max(record.best, run.wave);
  record.total += run.kills;
  const score = saveRunResult();
  saveRecord();
  screen('dead', 'RELAY OFFLINE', 'Signal lost', `Reached wave ${run.wave} · ${run.kills} kills · ${score.toLocaleString()} score`, 'Begin another run');
  tone(210, 31, .8, .1, 'triangle');
}

function stepOperators(dt) {
  for (const op of run.squad) {
    for (const key of Object.keys(op.powers)) op.powers[key] = Math.max(0, op.powers[key]-dt);
    for (const timer of ['fire','dodge','roll','invuln','flash']) op[timer] = Math.max(0, op[timer]-dt);
    if (op.flash <= 0 && op.slot === 0) run.flash = 0;
    if (op.reload > 0) {
      op.reload = Math.max(0, op.reload-dt);
      if (!op.reload) {
        const count = Math.min(run.mag - op.ammo, run.reserve);
        op.ammo += count;
        if (run.weapon === 'Arc carbine') op.burst = 0;
        run.reserve -= count;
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
    if (intent.reloadEdge) reload(op);
    if (intent.dodgeEdge) dodge(op);
    if (op.slot === 0 && intent.cycleEdge) cycleThrowable();
    if (op.slot === 0 && intent.throwEdge) throwSecondary();
    if (op.p.hp <= 0) {
      const ally = run.squad.find(other => other !== op && other.p.hp > 0 && distance(other.p, op.p) < 52);
      op.down -= dt * (ally ? 2.6 : .35);
      if (op.down <= 0) {
        if (ally) {
          op.p.hp = Math.max(1, Math.round(op.p.max * .45));
          op.invuln = 1.4;
          op.down = 0;
        } else {
          op.dead = true;
          if (!livingOps().length) die();
        }
      }
      continue;
    }
    const v = intent.move;
    const vector = terrainMovement(v, dt, op);
    const stride = op.p.speed*dt*(op.powers.haste ? 1.42 : 1);
    if (op.roll) move(op.p, op.rollX*530*dt, op.rollY*530*dt);
    else move(op.p, vector.x*stride, vector.y*stride);
    const barrel = intent.barrel ? findBarrel(op) : null;
    const jammed = run.jam > 0 && !intent.aim;
    op.target = intent.aim || jammed ? null : selectTarget(op);
    const facing = {x: op.p.x + Math.cos(op.p.angle) * 480, y: op.p.y + Math.sin(op.p.angle) * 480};
    const target = barrel ?? (intent.aim ? {x: op.p.x + intent.aim.x * 480, y: op.p.y + intent.aim.y * 480} : jammed ? facing : op.target);
    if (target) op.p.angle = Math.atan2(target.y-op.p.y, target.x-op.p.x);
    else if (v.x || v.y) op.p.angle = Math.atan2(v.y, v.x);
    if (target && (intent.fire || op.burst) && !op.roll) shoot(op, target);
    else if (!target && run.weapon === 'Arc carbine' && !op.reload) op.burst = 0;
  }
  shotQueued = barrelQueued = barrelQueued2 = false;
}

function hazardsOff() {
  if (globalThis.DF_NOHAZARD) return true;
  if (!globalThis.DF_HEADLESS) {
    const params = new URLSearchParams(location.search);
    if (params.has('debug') && params.has('nohazard')) return true;
  }
  return false;
}

function groundSlow(x, y) {
  if (!run || hazardsOff()) return 1;
  let slow = 1;
  if (arena === arenas[1]) {
    const creek = 350 - x * .065 - Math.sin(x / W * Math.PI) * 29;
    if (Math.abs(y - creek) < 32) slow = .72;
  }
  if (arena.kind === 'docks' && (y < 135 || y > 495)) slow = .72;
  for (const crack of run.iceCracks || []) if (distance(crack, {x, y}) < crack.r) slow = .55;
  return slow;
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
      for (const op of livingOps()) op.p.y = clamp(op.p.y + push, 40, H - 40);
      for (const enemy of run.enemies) if (enemy.hp > 0) enemy.y = clamp(enemy.y + push, 40, H - 40);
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
      run.dialogue = 'The radio jams. Aim by facing.';
      run.dialogueTime = 2.4;
      if (inSim) emit('bark', {line: 'Relay: “The radio jams. Aim by facing.”'});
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
}

function drainEvents() {
  const batch = events.splice(0, events.length);
  if (globalThis.DF_HEADLESS) return;
  for (const event of batch) {
    if (event.type === 'hud') paintHud();
    else if (event.type === 'bark') showBark(event.data.line);
    else if (event.type === 'screen') paintScreen(event.data);
    else if (event.type === 'sound') {
      const data = event.data;
      if (data.kind === 'tone') playTone(data.from, data.to, data.duration, data.volume, data.type);
      else playGun(data.name, data.volume, data.delay, data.duration);
    }
  }
}

function step(dt) {
  inSim = true;
  try {
  if (mode !== 'play' || !run) return;
  if (!globalThis.DF_LOCK_INTENT) captureIntents();
  run.elapsed += dt;
  run.dialogueTime = Math.max(0,run.dialogueTime-dt);
  run.perkTime = Math.max(0,run.perkTime-dt);
  updateThrowables(dt);
  if (mode === 'dead') return;
  run.streakTime = Math.max(0,run.streakTime-dt);
  if (!run.streakTime) run.streak = 0;
  run.spawn = Math.max(0, run.spawn-dt);
  stepOperators(dt);
  stepHazards(dt);
  if (mode === 'dead') return;
  if (!run.spawn) {
    spawnEnemy();
    run.spawn = DFWaves.wave(run.wave).interval;
  }
  for (const blast of run.fuses || []) {
    blast.fuse -= dt;
    if (blast.fuse <= 0) detonate(blast);
  }
  run.fuses = (run.fuses || []).filter(blast => blast.fuse > 0);
  for (const enemy of run.enemies) {
    if (enemy.hp <= 0) continue;
    enemy.hit = Math.max(0, enemy.hit-dt);
    if (enemy.elite === 'regenerating' && enemy.hp < enemy.maxHp) {
      const spec = DFWaves.elites.regenerating;
      if (enemy.hit > 0) enemy.regenDelay = spec.regenDelay;
      else if ((enemy.regenDelay || 0) > 0) enemy.regenDelay -= dt;
      else enemy.hp = Math.min(enemy.maxHp, enemy.hp + enemy.maxHp * spec.regenPerSec * dt);
    }
    if (bosses.includes(enemy.type)) advanceBoss(enemy);
    enemy.stun = Math.max(0,(enemy.stun ?? 0)-dt);
    const activeZone = run.zones.filter(zone=>distance(zone,enemy)<zone.r && clearShot(zone,enemy));
    if (activeZone.some(zone=>zone.kind==='fire')) {
      enemy.hp -= 32*dt;
      if (enemy.hp<=0) continue;
    }
    if (enemy.stun) continue;
    const slowing = activeZone.some(zone=>zone.kind==='stink') ? .58 : 1;
    const quarry = nearestOp(enemy) || run.squad.find(op => !op.dead);
    if (!quarry) continue;
    const p = quarry.p;
    const direct = Math.atan2(p.y-enemy.y,p.x-enemy.x);
    const gapToPlayer = distance(p,enemy);
    if (enemy.type === 'brawler') {
      enemy.cooldown = Math.max(0,enemy.cooldown-dt);
      if (enemy.windup) {
        enemy.windup = Math.max(0,enemy.windup-dt);
        if (!enemy.windup) {
          enemy.cooldown = 1.05;
          if (gapToPlayer<66 && Math.cos(direct-enemy.attackAngle)>.38 && clearShot(enemy,p)) damagePlayer(enemy.damage, quarry);
        }
      } else if (gapToPlayer<73 && !enemy.cooldown && clearShot(enemy,p)) {
        enemy.attackAngle = direct;
        enemy.windup = .43;
      }
    } else enemyAttack(enemy,gapToPlayer,direct,dt);
    if (mode === 'dead') return;
    let a = direct;
    if (enemy.type === 'runner' || enemy.type === 'sprinter') {
      a += Math.sin(run.elapsed*8+enemy.phase)*(enemy.type==='sprinter' ? .66 : .32);
    }
    const holdRange = enemy.type === 'spitter' && gapToPlayer < 255 && clearShot(enemy,p);
    if (holdRange && gapToPlayer < 145) a += Math.PI;
    if (enemy.charge || enemy.windup) a = enemy.attackAngle;
    const look = enemy.r + 21;
    if (!enemy.charge && !enemy.windup && obstacles.some(box => overlaps(enemy.x + Math.cos(a)*look, enemy.y + Math.sin(a)*look, enemy.r,box))) {
      a += enemy.steer * 1.32;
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
    const speed = (enemy.windup || (holdRange && gapToPlayer >= 145) ? 0 :
      groundSlow(enemy.x, enemy.y) * (enemy.charge ? (enemy.type === 'ram' ? 475 : enemy.type === 'squirrel' ? 365 : enemy.type === 'gatekeeper' ? 315 : 260) : enemy.speed*(enemy.type === 'mile' && gapToPlayer < 120 ? 1.48 : 1)));
    const {x,y} = enemy;
    move(enemy,(enemy.charge?Math.cos(a):dx)*speed*dt*slowing,
      (enemy.charge?Math.sin(a):dy)*speed*dt*slowing);
    if (speed && enemy.x === x && enemy.y === y) {
      enemy.steer *= -1;
      enemy.charge = 0;
    }
    if (enemy.type !== 'brawler' && distance(p,enemy) < p.r + enemy.r + 2) damagePlayer(enemy.damage, quarry);
    if (mode === 'dead') return;
  }
  run.acid = run.acid.filter(shot => {
    const previous = {x:shot.x,y:shot.y};
    shot.x += shot.dx * dt;
    shot.y += shot.dy * dt;
    shot.life -= dt;
    if (shot.life <= 0 || !clearShot(previous,shot)) return false;
    const struck = livingOps().find(op => distance(op.p, shot) < op.p.r + 7);
    if (struck) {
      damagePlayer(shot.damage, struck);
      burst(shot.x,shot.y,shot.boss ? '#9cdcff' : '#acde61',8);
      return false;
    }
    return true;
  });
  if (mode === 'dead') return;
  for (const bullet of run.bullets) {
    for (let i = 0; i < 4 && bullet.life > 0; i++) {
      const previous = {x:bullet.x,y:bullet.y};
      bullet.x += bullet.dx * dt / 4;
      bullet.y += bullet.dy * dt / 4;
      bullet.life -= dt / 4;
      if (bullet.x < 19 || bullet.x > W-19 || bullet.y < 19 || bullet.y > H-19 ||
          obstacles.some(box => overlaps(bullet.x,bullet.y,2,box))) {
        bullet.life = 0;
        if (bullet.impact) projectileBlast(previous,bullet.impact);
        else burst(bullet.x,bullet.y,'#c9ac83',4);
        break;
      }
      const drum = run.barrels.find(barrel=>!barrel.spent && distance(barrel,bullet)<barrel.r);
      if (drum) {
        bullet.life = 0;
        if (bullet.impact) projectileBlast(bullet,bullet.impact);
        else explodeBarrel(drum);
        break;
      }
      const hit = run.enemies.find(enemy => enemy.hp > 0 && !bullet.seen?.has(enemy) && distance(enemy,bullet) < enemy.r + 2);
      if (hit) {
        if (bullet.impact) projectileBlast(bullet,bullet.impact);
        else if (shieldBlocks(hit,bullet) && !bullet.ignoresShield) {
          hit.hp -= bullet.damage*.22*(hit.bulletTaken || 1);
          burst(hit.x,hit.y,'#b7ecff',5);
        } else {
          const taken = bullet.explosive ? (hit.explosiveTaken || 1) : (hit.bulletTaken || 1);
          hit.hp -= bullet.damage * taken * (hit.shred || 1);
          if (bullet.shred) hit.shred = Math.min(bullet.shredCap || 1.4, (hit.shred || 1) + bullet.shred);
          if (bullet.knockback) move(hit, bullet.dx * bullet.knockback * .001, bullet.dy * bullet.knockback * .001);
          if (bullet.staggerAt) {
            if (hit.pelletShot !== bullet.shot) { hit.pelletShot = bullet.shot; hit.pelletHits = 0; }
            hit.pelletHits++;
            if (hit.pelletHits >= bullet.staggerAt) hit.stun = Math.max(hit.stun || 0, bullet.stagger);
          }
          if (bullet.chain && !bullet.chained) chainBullet(hit, bullet);
        }
        hit.hit = .11;
        move(hit,bullet.dx*.009,bullet.dy*.009);
        bullet.seen = bullet.seen || new Set();
        bullet.seen.add(hit);
        if (bullet.pierce > 0) bullet.pierce--;
        else bullet.life = 0;
        burst(hit.x,hit.y,'#ad523f',7);
      }
      if (bullet.impact && bullet.life<=0) projectileBlast(bullet,bullet.impact);
    }
  }
  run.bullets = run.bullets.filter(bullet => bullet.life > 0);
  run.blastRings = run.blastRings.filter(ring=>(ring.life-=dt)>0);
  if (mode === 'dead') return;
  run.enemies = run.enemies.filter(enemy => {
    if (enemy.hp > 0) return true;
    run.kills++;
    run.streak++;
    run.bestStreak = Math.max(run.bestStreak,run.streak);
    run.score = (run.score || 0) + 25 * Math.max(1, run.streak) + (bosses.includes(enemy.type) ? 500 : guests.includes(enemy.type) || specials.includes(enemy.type) ? 80 : 0);
    if (run.streak===5) bark('streak');
    if (enemy.female && run.streak===3 && run.wave%2===0) bark('ambush');
    const bossKill = bosses.includes(enemy.type);
    DF.noteKill(record.career, run.weapon, bossKill);
    awardExperience((bossKill?85:guests.includes(enemy.type)||specials.includes(enemy.type)?15:6) * (enemy.elite ? 3 : 1));
    grantContracts();
    run.streakTime = 2.7;
    if (run.streak % 5 === 0) {
      changeCredits(Math.round(5 * (run.route?.creditMult || 1)));
      tone(270,610,.17,.04,'square');
    }
    const pay = enemy.elite ? 3 : 1;
    changeCredits(Math.round((bosses.includes(enemy.type) ? 35 : enemy.type === 'warden' ? 15 : guests.includes(enemy.type) || specials.includes(enemy.type) ? 6 : 2) * pay * (run.route?.creditMult || 1)));
    if (enemy.elite === 'splitting' && !enemy.splitChild) {
      const spec = DFWaves.elites.splitting;
      for (let i = 0; i < spec.splitCount; i++) addEnemy(spec.splitInto, enemy.x + (i - .5) * 16, enemy.y, true);
    }
    if (enemy.elite === 'volatile') {
      const spec = DFWaves.elites.volatile.deathBlast;
      run.fuses = run.fuses || [];
      run.fuses.push({x: enemy.x, y: enemy.y, fuse: spec.fuse, radius: spec.radius, damage: spec.damage, volatile: true});
    }
    leaveRemains(enemy);
    burst(enemy.x,enemy.y,'#88473b',15);
    if (!run.route?.noPowers && (run.kills % 7 === 0 || specials.includes(enemy.type)) && run.left + run.enemies.length > 1) {
      const options = Object.keys(powers);
      run.drops.push({x:enemy.x,y:enemy.y,power:options[Math.floor(roll()*options.length)],ttl:15});
    }
    if (run.kills % 4 === 0 || enemy.type === 'warden') {
      const heal = run.kills % 12 === 0 && !run.route?.noHeal;
      run.drops.push({x:enemy.x,y:enemy.y,heal});
    }
    return false;
  });
  run.drops = run.drops.filter(drop => {
    const reach = drop.power ? 29 : 27;
    const op = livingOps().find(actor => distance(actor.p, drop) <= reach);
    if (drop.power) {
      drop.ttl -= dt;
      if (drop.ttl <= 0) return false;
      if (!op) return true;
      op.powers[drop.power] = powers[drop.power].duration;
      burst(drop.x,drop.y,powers[drop.power].color,15);
      tone(300,800,.25,.075);
      return false;
    }
    if (!op || (drop.heal && op.p.hp === op.p.max)) return true;
    if (drop.heal) op.p.hp = Math.min(op.p.max, op.p.hp + 22);
    else run.reserve += 16;
    tone(420,690,.12,.04);
    return false;
  });
  if (run.drops.length > 60) run.drops.splice(0, run.drops.length - 60);
  run.particles = run.particles.filter(part => {
    part.x += part.dx * dt;
    part.y += part.dy * dt;
    part.life -= dt;
    return part.life > 0;
  });
  maybeBoss();
  syncLeft();
  const remaining = run.left+run.enemies.length;
  if (!run.endBark && run.wave%3===2 && remaining>0 && remaining<=4 && !run.dialogueTime) {
    run.endBark = true;
    bark('break');
  }
  updateHud();
  const entry = DFWaves.wave(run.wave);
  if (run.budget <= 0 && !run.enemies.length && (!entry.boss || run.bossStarted)) finishWave();
  } finally {
    inSim = false;
    drainEvents();
  }
}

function finishWave() {
  run.cleared++;
  if (run.squad.length > 1) run.duoClears = (run.duoClears || 0) + 1;
  awardExperience(35+run.wave*3);
  grantContracts();
  changeCredits(Math.round(12 * (run.route?.creditMult || 1)));
  const reward = DFWaves.wave(run.wave).boss?.reward;
  if (reward === 'victory' || run.wave >= DFWaves.total) victory();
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
  if (!op || (!op.ammo && !run.reserve)) return null;
  for (const barrel of run.barrels) {
    const d = distance(op.p,barrel);
    if (!barrel.spent && d<gap && clearShot(op.p,barrel)) {
      chosen = barrel;
      gap = d;
    }
  }
  return chosen;
}

function explodeBarrel(first) {
  const queue = [first];
  first.spent = true;
  const hurt = new Set();
  for (const barrel of queue) {
    run.blastRings.push({x:barrel.x,y:barrel.y,life:.36});
    run.stains.push({x:barrel.x,y:barrel.y,r:36,angle:0,scorch:true});
    burst(barrel.x,barrel.y,'#ff9e53',24);
    burst(barrel.x,barrel.y,'#574734',12);
    for (const enemy of run.enemies) {
      const gap = distance(barrel,enemy);
      if (enemy.hp>0 && gap<115 && clearShot(barrel,enemy)) {
        enemy.hp -= 145*(1-gap/190);
        enemy.hit = .14;
      }
    }
    for (const op of livingOps()) {
      if (distance(barrel, op.p)<95 && clearShot(barrel, op.p)) hurt.add(op);
    }
    for (const other of run.barrels) {
      if (!other.spent && distance(barrel,other)<115 && clearShot(barrel,other)) {
        other.spent = true;
        queue.push(other);
      }
    }
  }
  tone(78,28,.38,.18,'sawtooth');
  for (const op of hurt) damagePlayer(28, op);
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
  for (const barrel of run.barrels) {
    if (barrel.spent) continue;
    const {x,y} = barrel;
    if (!(arena === arenas[1] && DFArt.draw(ctx, 'prop.barrel.fuel', x, y+11, {scale:.7}))) {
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
    glow(ring.x,ring.y,48+(1-fade)*75,'#ff953d'+Math.round(fade*165).toString(16).padStart(2,'0'));
    ctx.strokeStyle = '#ffd687'+Math.round(fade*210).toString(16).padStart(2,'0');
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(ring.x,ring.y,24+(1-fade)*95,0,TAU);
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

const creditBadges = new Map();
let creditArtLoaded = false;

function paintCredits(id, value) {
  const target = $(id);
  let badge = creditBadges.get(id);
  if (!badge && creditArtLoaded && arena === arenas[1]) {
    const icon = document.createElement('canvas');
    icon.width = icon.height = 32;
    if (DFArt.draw(icon.getContext('2d'), 'ui.credit', 16, 32)) {
      icon.className = 'art-credit';
      icon.setAttribute('aria-hidden', 'true');
      badge = {icon, value:document.createTextNode('')};
      creditBadges.set(id, badge);
    }
  }
  if (badge && arena === arenas[1]) {
    badge.value.nodeValue = value;
    if (badge.icon.parentNode !== target) target.replaceChildren(badge.icon, badge.value);
    target.classList.add('has-art-credit');
  } else {
    if (badge) target.classList.remove('has-art-credit');
    target.textContent = value;
  }
}

function paintHud() {
  const {p, wave, left, enemies, ammo, reserve, dodge} = run;
  const boss = enemies.find(enemy => bosses.includes(enemy.type));
  $('boss').hidden = !boss;
  if (boss) {
    $('bossName').textContent = enemyNames[boss.type];
    $('bossHealth').max = boss.maxHp;
    $('bossHealth').value = boss.hp;
  }
  $('weapon').textContent = run.weapon;
  const level = rankAt(record.xp);
  const nextPerk = perks[level];
  $('xpStatus').title = run.perkTime>0 ? 'Perk unlocked for future runs' : '';
  $('xpStatus').textContent = run.perkTime>0 ? run.perkNotice :
    nextPerk ? `LV ${level} · XP ${record.xp}/${nextPerk.xp}` : `LV ${level} · ${record.xp} XP`;
  $('radio').classList.toggle('speaking',run.dialogueTime>0);
  if (!run.dialogueTime && $('dialogue').textContent) $('dialogue').textContent = '';
  const secondary = throwables[run.secondary];
  $('secondaryCycle').textContent = `E ${secondary.name} ×${run.throwStock[run.secondary]}`;
  $('secondaryThrow').disabled = !run.throwStock[run.secondary];
  const squad = run.squad || [{p}];
  $('health').textContent = squad.length > 1
    ? squad.map((op, index) => `P${index+1} ${op.dead ? 'OUT' : Math.ceil(op.p.hp)}`).join(' · ')
    : Math.ceil(p.hp) + ' / ' + p.max;
  $('hp').max = Math.max(...squad.map(op => op.p.max));
  $('hp').value = Math.max(0, ...squad.map(op => op.dead ? 0 : op.p.hp));
  paintCredits('credits', `${record.credits.toLocaleString()}${run.armor ? ' · '+Math.ceil(run.armor)+' ARM' : ''}`);
  $('score').textContent = liveScore().toLocaleString();
  $('combo').textContent = run.streak >= 2 ? `${run.streak}X` : '';
  $('streak').textContent = '';
  $('powers').textContent = squad.flatMap((op, index) => Object.entries(op.powers || {}).filter(([,seconds])=>seconds>0)
    .map(([key,seconds])=>`${squad.length>1?'P'+(index+1)+' ':''}${powers[key].name} ${Math.ceil(seconds)}s`)).join(' · ');
  $('map').textContent = `${run.region.name} · ${run.region.sectors[run.sector]}`;
  $('regionRange').textContent = `Waves ${run.region.first}–${run.region.last}`;
  $('wave').textContent = String(wave).padStart(2,'0');
  $('remaining').textContent = `${left + enemies.length} remaining`;
  $('ammo').textContent = (squad.length > 1 ? squad.map(op => op.ammo).join(' · ') : ammo) + ' / ' + reserve;
  $('status').textContent = squad.some(op => op.reload) ? 'Reloading' : ammo + reserve === 0 ? 'Melee only' : '';
  const partner = squad[1];
  $('partner').textContent = !partner ? '' : partner.dead ? 'Partner is out until the next route' :
    partner.p.hp <= 0 ? 'Stand on your partner to revive' : `Partner ${heroes[partner.hero].name}`;
  $('mobility').textContent = dodge ? 'Dodge '+dodge.toFixed(1)+'s' : '';
  $('mobilityBar').value = dodge ? 0 : 1;
  const guest = enemies.find(enemy=>guests.includes(enemy.type));
  const locked = run.squad?.[0]?.target;
  $('guest').textContent = locked?.elite && DFWaves.elites[locked.elite]
    ? `${DFWaves.elites[locked.elite].name.toUpperCase()} ${(enemyNames[locked.type] || locked.type).toUpperCase()}`
    : guest ? enemyNames[guest.type] : '';
  for (const button of $('belt').children) button.setAttribute('aria-pressed',String(button.dataset.weapon === run.weapon));
  for (const [key,item] of Object.entries(consumables)) {
    const button = $('item'+key);
    button.textContent = `${key.toUpperCase()} ${item.label} ×${run.stock[key]}`;
    button.disabled = !run.stock[key] || !item.available(run);
  }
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
// Paint static details once. A fixed seed keeps the yard consistent across runs.
function buildYard() {
  let seed = (run?.seed ?? 382979)+(run?.wave ?? 0)*19727+(run?.sector ?? 1)*8419;
  const random = () => {
    seed = (Math.imul(seed,1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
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
    glow(0,0,width,random() < .3 ? '#3a101488' : '#080c10cc');
    if (random() < .4) glow(-width*.1,-width*.08,width*.5,'#6a2a2230');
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
  scenery.getContext('2d').drawImage(canvas,0,0);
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
      if (DFArt.draw(ctx, 'prop.fern', x+cell/2, y+h*.8, {scale:cell/48})) {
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
  scenery.getContext('2d').drawImage(canvas,0,0);
}
buildYard();
DFArt.ready?.then(loaded => {
  creditArtLoaded = loaded;
  if (!loaded || arena !== arenas[1]) return;
  buildYard();
  if (run) paintHud();
  if (mode === 'outpost') paintCredits('balance', record.credits);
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

let hitSprite;
function drawDrifterFlash(frame, scale, flipX, ground) {
  if (!hitSprite) {
    const layer = document.createElement('canvas');
    layer.width = layer.height = 32;
    hitSprite = layer.getContext('2d');
  }
  hitSprite.clearRect(0, 0, 32, 32);
  DFArt.draw(hitSprite, 'enemy.drifter', 16, 32, {frame, flipX});
  hitSprite.globalCompositeOperation = 'source-in';
  hitSprite.fillStyle = '#fff0c9';
  hitSprite.fillRect(0, 0, 32, 32);
  hitSprite.globalCompositeOperation = 'source-over';
  ctx.save();
  ctx.globalAlpha *= .65;
  ctx.drawImage(hitSprite.canvas, -16*scale, ground-32*scale, 32*scale, 32*scale);
  ctx.restore();
}

function drawEnemy(enemy) {
  const {x,y,r,angle,type,hit,phase,windup} = enemy;
  const guest = guestLooks[type];
  const boss = bosses.includes(type);
  const shock = type === 'gatekeeper' && !enemy.nextCharge;
  if (specials.includes(type)) glow(x,y,r*2.5,type === 'volt' ? '#ffdc634c' : '#ff94b350');
  if (boss) glow(x,y,90,'#9475fa64');
  if (enemy.elite && DFWaves.elites[enemy.elite]) glow(x,y,r*2.4,DFWaves.elites[enemy.elite].color+'99');
  if (type === 'shade' && run?.flicker > 0 && livingOps().every(op => distance(enemy, op.p) > 170)) return;
  if (windup) {
    if (type==='brawler') {
      ctx.fillStyle = '#ff68514f';
      ctx.beginPath();
      ctx.moveTo(x,y);
      ctx.arc(x,y,66,angle-1.16,angle+1.16);
      ctx.closePath();
      ctx.fill();
    }
    if (type === 'choir') {
      for (let i=0;i<14;i++) {
        const a=enemy.attackAngle+i*TAU/14;
        line(x+Math.cos(a)*35,y+Math.sin(a)*35,x+Math.cos(a)*128,y+Math.sin(a)*128,'#c994ba94',1.6);
      }
    }
    if (type === 'inlaw' || type === 'choir' || type === 'carol') {
      ctx.strokeStyle = '#ff9dc8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x,y,35+(1-windup/.78)*62,0,TAU);
      ctx.stroke();
    }
    const color = shock ? '#a3ddff' : type === 'spitter' ? '#c0ee80' : '#ff9d6e';
    const length = shock ? 355 : type === 'spitter' ? 320 : boss ? 182 : 111;
    ctx.save();
    ctx.setLineDash([5,7]);
    if (type === 'ram') {
      const angle = enemy.attackAngle;
      const ax = Math.cos(angle), ay = Math.sin(angle);
      for (const side of [-1,1]) {
        const x0 = x-ay*r*side, y0 = y+ax*r*side;
        line(x0,y0,x0+ax*360,y0+ay*360,'#ffae6e',2);
      }
    }
    for (const offset of shock ? [-.38,-.19,0,.19,.38] : type === 'wake' ? [-.22,0,.22] : [0]) {
      line(x,y,x+Math.cos(angle+offset)*length,y+Math.sin(angle+offset)*length,color,boss ? 2 : 1.5);
    }
    ctx.restore();
    glow(x,y,r*2.5,type === 'spitter' ? '#a8de6477' : '#ef744968');
  }
  ctx.save();
  ctx.translate(x,y);
  if (type === 'shade' && run && isCloaked(enemy)) ctx.globalAlpha = .19;
  ctx.fillStyle = '#10171496';
  ctx.fillRect(-r*.62,r*.62,r*1.8,r*.62);
  const jungleArt = DFArt.ready && arena === arenas[1] && run?.wave <= 5;
  const ground = r*.96;
  const frame = Math.floor(animation*6 + phase);
  const scale = r*2.9/32;
  const flipX = jungleArt && Math.cos(angle) < 0;
  if (jungleArt && type === 'drifter' && DFArt.draw(ctx, 'enemy.drifter', 0, ground, {frame, scale, flipX})) {
    if (hit) drawDrifterFlash(frame, scale, flipX, ground);
  } else if (!(jungleArt && run.wave === 5 && type === 'gatekeeper' &&
      DFArt.draw(ctx, 'boss.gatekeeper.bush', 0, ground, {scale:r*3.5/128}))) {
    drawEnemyBody(enemy, guest, boss);
  }
  ctx.restore();
}

function drawEnemyBody({r,angle,type,hit,phase,female}, guest, boss) {
  const stride = Math.sin(animation * (type === 'runner' ? 16 : 11) + phase) * r*.2;
  const skin = hit ? '#fff0c9' : guest ? guest.face : boss ? '#a999ce' : type === 'spitter' ? '#a8cb70' : '#a2a77a';
  const coat = female ? '#a45f79' : enemyStats[type].color;
  for (const side of [-1,1]) {
    const arm = side*r*.78 - r*.18;
    block(ctx,arm,r*.02+side*stride,r*.32,r*.72,skin,'#c2c597','#52614f',2);
    block(ctx,side*r*.32-r*.18,r*.54+side*stride,r*.35,r*.45,'#343637','#53524a','#232429',2);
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
  if (type === 'guard') {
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
    for (const side of [-1,1]) block(ctx,side*r*.86-r*.22,-r*.38,r*.48,r*.49,
      boss ? '#6a527f' : '#4e4b48','#ab91bf','#342b42',r*.16);
  }
  if (guest) {
    block(ctx,-r*.66,-r*.99,r*1.32,r*.28,guest.hair,guest.face,'#221f1e',2);
    if (type === 'saint') {
      block(ctx,-r*.5,-r*.72,r,r*.34,'#d5dee4','#f4f7f8','#1c242c',2);
      line(-r*.2,-r*.62,r*.2,-r*.62,'#243038',2);
    }
    if (type === 'wake') {
      ctx.fillStyle = '#ffb0a866';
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
  if (type === 'inlaw' || type === 'choir' || type === 'carol') {
    block(ctx,-r*.57,-r*1.02,r*1.1,r*.29,'#c9bdab','#f0e5cb','#786b6c',3);
    line(-r*.45,-r*.48,r*.48,-r*.48,'#e497da',3);
  }
  if (type === 'spitter') glow(0,0,19,'#b8fb6548');
}

function drawPlayer(op) {
  const p = op.p || op;
  ctx.save();
  ctx.translate(p.x,p.y);
  const flickering = op.invuln && Math.floor(animation*21)%2;
  ctx.globalAlpha = op.dead ? .35 : flickering ? .52 : 1;
  dot(-3,8,20,'#0a0b09a0');
  const index = op.hero ?? (mode === 'title' || mode === 'dead' ? selectedHero : run.hero);
  paintHero(ctx,index);
  if (op.down && p.hp <= 0 && !op.dead) {
    ctx.strokeStyle = '#ffb067';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0,0,22,0,TAU);
    ctx.stroke();
  }
  ctx.rotate(p.angle);
  const weaponName = run?.weapon ?? 'Service pistol';
  const length = {'Service pistol':15,'Arc carbine':23,'Rivet SMG':21,'Breach shotgun':27,'Scout rifle':31,'Bazooka':39,'Grenade launcher':28,'Cat bomb catapult':31}[weaponName];
  const heavy = weapons[weaponName].impact || weapons[weaponName].throw;
  let pistolArt = false;
  if (DFArt.ready && arena === arenas[1] && run && weaponName === 'Service pistol') {
    ctx.save();
    ctx.translate(12, 8.5);
    ctx.rotate(Math.PI/2);
    pistolArt = DFArt.draw(ctx, 'wpn.pistol.held', 0, 0, {scale:length/32});
    ctx.restore();
  }
  if (!pistolArt) {
    block(ctx,12,5,length,heavy?11:7,'#10171b',weapons[weaponName].color,'#172830',heavy?4:2);
  }
  if (op.flash) {
    ctx.fillStyle = '#ffe0a0';
    ctx.fillRect(12+length,3,11,9);
    ctx.fillRect(10+length,5,17,4);
  }
  ctx.restore();
}

function paintHero(surface,index) {
  const disc = (x,y,rx,ry,color) => {
    surface.fillStyle = color;
    surface.beginPath();
    surface.ellipse(x,y,rx,ry,0,0,TAU);
    surface.fill();
  };
  const poly = (points,color) => {
    surface.fillStyle = color;
    surface.beginPath();
    surface.moveTo(...points[0]);
    for (const point of points.slice(1)) surface.lineTo(...point);
    surface.closePath();
    surface.fill();
  };
  const hero = heroes[index];
  const broad = index === 3;
  const torso = broad ? 21 : 13;
  block(surface,-torso,6,torso*2,17,hero.coat,hero.accent,'#363c42',3);
  if (index === 1) block(surface,-14,-22,28,12,'#2a1c22','#6a4038','#140c10',2);
  if (index === 2) block(surface,-15,-24,30,14,'#121820','#4a5c70','#0c1016',2);
  const head = broad ? 15 : 12;
  block(surface,-head,-19,head*2,23,hero.skin,'#ffe4ae','#90705c',4);
  for (const side of [-1,1]) {
    disc(side*(broad ? 5 : 4.5),-10,broad ? 4.8 : 3.4,4.6,'#fff7dc');
    disc(side*(broad ? 5 : 4.5),-9.5,1.5,2.1,'#1c1e22');
  }
  disc(0,-2,broad ? 5 : 3.5,2.2,'#7b463b');
  if (index === 0) {
    block(surface,-13,-24,26,8,hero.coat,'#9eb0c4','#1a2838',2);
    surface.strokeStyle = '#8d4a3a';
    surface.lineWidth = 1.5;
    surface.beginPath();
    surface.moveTo(-4,-6);
    surface.lineTo(4,-1);
    surface.stroke();
  }
  if (broad) {
    disc(0,2,9,5,hero.skin);
    disc(0,1,4,1.4,'#7b463b');
    disc(0,-19,13,4,'#72412f');
    poly([[-4,5],[4,5],[2,10],[5,18],[-5,18],[-2,10]],'#596993');
  }
}

function draw() {
  ctx.drawImage(scenery,0,0);
  for (let x=24;x<W-20;x+=54) line(x,23,x,H-23,'#111a1724',2);
  for (let y=24;y<H-20;y+=54) line(23,y,W-23,y,'#111a1724',2);
  for (const box of obstacles) {
    const {x,y,w,h} = box;
    line(x,y+h,x+w,y+h,'#111719',6);
    line(x+w,y,x+w,y+h,'#101719a2',5);
    line(x+2,y+2,x+w-2,y+2,'#fce5b262',3);
  }
  const theme = arenas.indexOf(arena);
  for (let i = 0; i < 54 && theme <= 2; i++) {
    const x = (i*173 + animation*(theme === 2 ? 29 : 105))%W;
    const y = (i*307 + animation*(theme === 2 ? 49 : 275))%H;
    if (theme === 2) dot(x,y,1.5,'#e2f6ff9c');
    else line(x,y,x-3,y-11,'#bfd7df20');
  }
  const p = run?.p ?? {x:W*.67,y:H*.52,angle:-.35};
  if (run) {
    drawBattlefield();
    drawThrowables();
    for (const drop of run.drops) {
      if (drop.power) {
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
      ctx.fillStyle = drop.heal ? '#b6e6ae' : '#efd28c';
      ctx.fillRect(drop.x-5,drop.y-5,10,10);
      line(drop.x-3,drop.y,drop.x+3,drop.y,'#283326',2);
      if (drop.heal) line(drop.x,drop.y-3,drop.x,drop.y+3,'#283326',2);
    }
    run.enemies.forEach(drawEnemy);
    for (const shot of run.acid) {
      glow(shot.x,shot.y,shot.boss ? 34 : 26,shot.electric ? '#ffd86988' : shot.radial ? '#ee83c977' : shot.boss ? '#79caff7a' : '#a5e86064');
      line(shot.x,shot.y,shot.x-shot.dx*.06,shot.y-shot.dy*.06,shot.boss ? '#92cfff' : '#9bcc59',3);
      dot(shot.x,shot.y,5,shot.electric ? '#fff2a5' : shot.radial ? '#ffbfe4' : shot.boss ? '#e4f3ff' : '#d9fda5');
    }
    for (const b of run.bullets) line(b.x,b.y,b.x-b.dx*.022,b.y-b.dy*.022,b.color,2);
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
    const beam = run?.route?.darkness ? 220 : 420;
    ctx.arc(body.x,body.y,beam,body.angle-.42,body.angle+.42);
    ctx.closePath();
    ctx.clip();
    glow(body.x + Math.cos(body.angle)*90, body.y + Math.sin(body.angle)*90, 210, '#9ec8ff55');
    glow(body.x + Math.cos(body.angle)*40, body.y + Math.sin(body.angle)*40, 110, '#e8f3ff66');
    ctx.restore();
    if (mode === 'play' && op.powers?.shield) glow(body.x,body.y,45,'#ac88ff88');
    drawPlayer(op.p ? op : {p, hero:selectedHero});
  }
  const anchors = run ? (livingOps().length ? livingOps() : run.squad) : [{p}];
  const cx = anchors.reduce((sum, op) => sum + (op.p?.x ?? p.x), 0) / anchors.length;
  const cy = anchors.reduce((sum, op) => sum + (op.p?.y ?? p.y), 0) / anchors.length;
  const night = ctx.createRadialGradient(cx,cy,55,cx,cy,Math.max(W,H)*.82);
  night.addColorStop(0,'#05070a00');
  night.addColorStop(.38, run?.route?.darkness ? '#040608d0' : '#04060888');
  night.addColorStop(1,'#020305f2');
  ctx.fillStyle = night;
  ctx.fillRect(0,0,W,H);
  for (const [i,lamp] of lamps.entries()) {
    const drift = Math.sin(animation*.42+i*2)*18;
    glow(lamp.x+drift,lamp.y+36,160,'#e0a65a33');
    glow(lamp.x,lamp.y,58,arena.light);
    glow(lamp.x,lamp.y,18,'#ffe2a888');
  }
  drawArenaAir();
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
    for (const drop of run.drops) {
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
    const {x,y,r,hp,maxHp,type} = lock;
    const edge = r + 7;
    const color = '#ffe0a2';
    for (const signX of [-1,1]) {
      for (const signY of [-1,1]) {
        const left = x+signX*edge;
        const top = y+signY*edge;
        line(left,top,left-signX*6,top,color,1.5);
        line(left,top,left,top-signY*6,color,1.5);
      }
    }
    line(x-edge,y-edge-5,x+edge,y-edge-5,'#141710',4);
    line(x-edge,y-edge-5,x-edge+2*edge*hp/maxHp,y-edge-5,color,2);
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.font = 'bold 11px monospace';
    const plate = lock.elite && DFWaves.elites[lock.elite] ? `${DFWaves.elites[lock.elite].name} ${enemyNames[type] ?? type}` : (enemyNames[type] ?? type);
    ctx.fillText(plate.toUpperCase(),x,y-edge-11);
    ctx.textAlign = 'start';
  }
  if (run) {
    for (const blast of run.fuses || []) {
      ctx.strokeStyle = '#ff8b56cc';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(blast.x, blast.y, Math.max(8, blast.radius * (1 - blast.fuse / .6)), 0, TAU);
      ctx.stroke();
    }
    if (run.surgeIn != null && run.surgeIn < 1 && run.surgeIn > 0) {
      ctx.fillStyle = '#6aa8c255';
      ctx.fillRect(0, run.wave % 2 ? 0 : H - 90, W, 90);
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
  }
  paintBroadcast();
}

function pause() {
  if (DFNet.role === 'guest') return;
  if (mode === 'play') screen('pause','RELAY 09','Paused','Your run is on hold.','Resume');
  else if (mode === 'pause') screen('play');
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
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  if (DFNet.role === 'guest') {
    if (['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(event.code)) event.preventDefault();
    keys.add(event.code);
    return;
  }
  if (event.code === 'KeyP' && !event.repeat) {
    pause();
    return;
  }
  if ((mode === 'title' || mode === 'dead') && !event.repeat && /^[1-4]$/.test(event.key)) {
    selectHero(Number(event.key)-1);
    return;
  }
  if (mode === 'outpost' && !event.repeat && ['ArrowLeft','ArrowUp','ArrowRight'].includes(event.code)) {
    event.preventDefault();
    $('routes').children[['ArrowLeft','ArrowUp','ArrowRight'].indexOf(event.code)]?.click();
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
  if (event.code === 'KeyY' && !event.repeat) barrelQueued2 = true;
  if (!event.repeat && /^Digit[1-8]$/.test(event.code)) equipWeapon(weaponSlots[Number(event.code.at(-1))-1]);
  if (!event.repeat) {
    const item = Object.keys(consumables).find(key=>consumables[key].key === event.code);
    if (item) useItem(item);
  }
  if ((event.code === 'ShiftLeft' || event.code === 'ShiftRight') && !event.repeat) dodge();
});
window.addEventListener('keyup', event => keys.delete(event.code));
window.addEventListener('blur', () => { if (mode === 'play' && DFNet.role !== 'guest') pause(); });
function selectHero(index) {
  selectedHero = index;
  for (const [i,button] of [...$('roster').querySelectorAll('button')].entries()) {
    button.setAttribute('aria-pressed', String(index === i));
  }
}
for (const [i,button] of [...$('roster').querySelectorAll('button')].entries()) {
  button.onclick = () => {
    selectHero(i);
    $('action').focus({preventScroll:true});
  };
  const portrait = button.querySelector('canvas');
  const surface = portrait.getContext('2d');
  surface.translate(28,30);
  paintHero(surface,i);
}
$('action').onclick = () => {
  if (DFNet.role === 'guest') return;
  if (mode === 'pause') pause();
  else if (mode === 'reward') equipReward();
  else begin();
};
$('pause').onclick = pause;
$('recordButton').onclick = openRecords;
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
$('touchReload').onclick = () => { const op = run?.squad?.[0]; if (op) op.intent = {...(op.intent||blankIntent()), reload:true, reloadEdge:true}; reload(); };
$('touchDodge').onclick = () => dodge();
$('touchThrow').onclick = () => throwSecondary();
$('touchCycle').onclick = () => cycleThrowable();
$('touchBarrel').onclick = () => { barrelQueued = true; };
document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'play') pause(); });
globalThis.screen?.orientation?.lock?.('landscape')?.catch?.(() => {});
$('sound').onclick = async () => {
  if (sound) sound = false;
  else {
    try {
      const Audio = window.AudioContext || window.webkitAudioContext;
      audio ??= new Audio();
      await audio.resume();
      sound = audio.state === 'running';
      if (sound) void loadGunSamples();
    } catch {}
  }
  $('sound').textContent = sound ? 'Sound on' : 'Sound off';
  $('sound').setAttribute('aria-pressed',String(sound));
  tone(280,400,.1,.04);
};
function careerLine() {
  const bonus = Math.min(5, Math.floor(record.total / 25));
  const style = DF.styles.find(row => row.id === record.career.style)?.name || 'Field signal';
  return `Best wave ${record.best} · Lifetime kills ${record.total} · Starting HP bonus +${bonus * 5}/25 · ${record.credits} credits · LV ${rankAt(record.xp)} · ${style} · Contracts ${Object.keys(record.career.contracts).length}/${DF.contracts.length}`;
}
$('records').textContent = careerLine();

function publishShell() {
  if (DFNet.role !== 'host' || !run) return;
  DFNet.send({
    t:'shell', seed:run.seed, wave:run.wave, sector:run.sector, weapon:run.weapon, hero:run.hero,
    owned:[...run.owned], mag:run.mag, reserve:run.reserve, armor:run.armor, damage:run.damage,
    squad:run.squad.map(op => ({
      slot:op.slot, hero:op.hero, x:op.p.x, y:op.p.y, hp:op.p.hp, max:op.p.max,
      speed:op.p.speed, angle:op.p.angle, ammo:op.ammo, dead:op.dead, down:op.down
    }))
  });
}

function publishMotion() {
  if (DFNet.role !== 'host' || mode !== 'play' || !run) return;
  const now = performance.now();
  if (now - DFNet.lastSnap < 40) return;
  DFNet.lastSnap = now;
  DFNet.send({
    t:'motion', seed:run.seed, wave:run.wave, weapon:run.weapon, reserve:run.reserve,
    left:run.left, streak:run.streak, score:run.score || 0, cleared:run.cleared || 0,
    dialogue:run.dialogueTime > 0 ? `${heroes[run.hero].name}: “${run.dialogue}”` : '',
    squad:run.squad.map(op => ({
      x:Math.round(op.p.x), y:Math.round(op.p.y), hp:op.p.hp, angle:op.p.angle,
      ammo:op.ammo, dead:op.dead, down:op.down, flash:op.flash, invuln:op.invuln, powers:op.powers
    })),
    enemies:run.enemies.filter(enemy => enemy.hp > 0).slice(0, 80).map(enemy => ({
      x:Math.round(enemy.x), y:Math.round(enemy.y), hp:enemy.hp, maxHp:enemy.maxHp, type:enemy.type,
      angle:enemy.angle, r:enemy.r, hit:enemy.hit, female:!!enemy.female, phase:enemy.phase, windup:enemy.windup || 0,
      elite:enemy.elite || null, bossPhase:enemy.bossPhase || 0, pattern:enemy.pattern || null
    })),
    bullets:run.bullets.slice(0, 60).map(bullet => ({x:Math.round(bullet.x), y:Math.round(bullet.y), dx:bullet.dx, dy:bullet.dy, color:bullet.color})),
    acid:run.acid.slice(0, 40).map(shot => ({x:Math.round(shot.x), y:Math.round(shot.y), dx:shot.dx, dy:shot.dy, boss:!!shot.boss, electric:!!shot.electric, radial:!!shot.radial})),
    drops:run.drops.slice(0, 20).map(drop => ({x:Math.round(drop.x), y:Math.round(drop.y), heal:!!drop.heal, power:drop.power || null})),
    barrels:run.barrels.map(barrel => ({x:barrel.x, y:barrel.y, spent:barrel.spent})),
    hazard:{flicker:run.flicker || 0, jam:run.jam || 0, surge:run.surgeIn, cracks:run.iceCracks || []}
  });
}

function ghostFromShell(msg) {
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
    hero:msg.hero, weapon:msg.weapon, owned:new Set(msg.owned),
    stock:{z:0,x:0,c:0}, spent:0, tripSpent:0, duoClears:0,
    armor:msg.armor, cleared:0, bestStreak:0, seed:msg.seed,
    secondary:'grenade', throwStock:{grenade:0,molotov:0,brick:0,stink:0},
    thrown:[], zones:[], throwDelay:0, dialogue:'', dialogueTime:0, perkNotice:'', perkTime:0,
    bossStarted:false, barrels:[], stains:[], bodies:[], blastRings:[],
    squad, p:squad[0].p, wave:msg.wave, sector:msg.sector, region,
    kills:0, score:0, streak:0, streakTime:0, powers:squad[0].powers,
    enemies:[], bullets:[], acid:[], target:null, particles:[], drops:[],
    ammo:squad[0].ammo, mag:msg.mag, reserve:msg.reserve, damage:msg.damage,
    fireDelay:.19, reloadSpeed:1, reload:0, fire:0, dodge:0, roll:0, invuln:0,
    flash:0, spawn:0, left:0, elapsed:0, glide:{x:0,y:0}
  };
  run.rng = makeRng(run.seed);
  obstacles = makeCover(arena, run.seed+run.wave*19013, run.sector);
  buildYard();
  screen('play');
  updateHud();
}

function applyMotion(msg) {
  if (!run || msg.seed !== run.seed || msg.wave !== run.wave) return;
  msg.squad.forEach((snap, index) => {
    const op = run.squad[index];
    if (!op) return;
    Object.assign(op.p, {x:snap.x, y:snap.y, hp:snap.hp, angle:snap.angle});
    Object.assign(op, {ammo:snap.ammo, dead:snap.dead, down:snap.down, flash:snap.flash, invuln:snap.invuln, powers:snap.powers});
  });
  run.p = run.squad[0].p;
  run.powers = run.squad[0].powers;
  run.ammo = run.squad[0].ammo;
  run.weapon = msg.weapon;
  run.reserve = msg.reserve;
  run.left = msg.left;
  run.streak = msg.streak;
  if (msg.score != null) run.score = msg.score;
  if (msg.cleared != null) run.cleared = msg.cleared;
  run.enemies = msg.enemies.map(enemy => ({...enemyStats[enemy.type], ...enemy}));
  if (msg.hazard) {
    run.flicker = msg.hazard.flicker || 0;
    run.jam = msg.hazard.jam || 0;
    run.surgeIn = msg.hazard.surge;
    run.iceCracks = msg.hazard.cracks || [];
  }
  run.bullets = msg.bullets;
  run.acid = msg.acid;
  run.drops = msg.drops.map(drop => ({...drop, ttl:8}));
  run.barrels = msg.barrels.map(barrel => ({...barrel, r:15}));
  if (msg.dialogue) {
    run.dialogueTime = .4;
    $('dialogue').textContent = msg.dialogue;
  }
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
    fire:keys.has('Space'),
    reload:keys.has('KeyR'),
    dodge:keys.has('ShiftLeft') || keys.has('ShiftRight'),
    barrel:keys.has('KeyF')
  });
}

function showLinked(label, detail, dead = false) {
  mode = dead ? 'dead' : 'linked';
  $('overlay').hidden = false;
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
  $('relicPick').hidden = true;
  $('hud').hidden = !run || dead;
  $('loadout').hidden = true;
}

function setPlayMode(next) {
  if (DFNet.role === 'guest') return;
  playMode = next;
  for (const button of $('squadPick').querySelectorAll('[data-play]')) {
    button.setAttribute('aria-pressed', String(button.dataset.play === next));
  }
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
};
DFNet.onShell = ghostFromShell;
DFNet.onMotion = applyMotion;
DFNet.onPhase = msg => {
  if (msg.mode === 'play') {
    if (run && mode !== 'play') screen('play');
    return;
  }
  showLinked(msg.label, msg.detail, msg.mode === 'dead');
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
  setIntent(slot, intent) {
    const op = run?.squad?.[slot];
    if (!op) return;
    const prev = op.intent || blankIntent();
    const next = {...blankIntent(), ...intent};
    next.reloadEdge = !!next.reload && !prev.reload;
    next.dodgeEdge = !!next.dodge && !prev.dodge;
    next.throwEdge = !!next.throw && !prev.throw;
    next.cycleEdge = !!next.cycle && !prev.cycle;
    op.intent = next;
  }
};

mountCareerControls();
const boot = new URLSearchParams(location.search);
if (boot.has('autostart')) {
  if (DF.styles.some(style => style.id === boot.get('style'))) {
    record.career.style = boot.get('style');
    applyBroadcast(record.career.style);
  }
  if (boot.has('duo')) setPlayMode('duo');
  begin();
}

function frame(time) {
  const dt = Math.min((time-lastTime)/1000,.034);
  lastTime = time;
  animation += dt;
  if (DFNet.role === 'guest') publishGuestInput();
  else if (mode === 'play') step(dt);
  if (DFNet.role === 'host') publishMotion();
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
