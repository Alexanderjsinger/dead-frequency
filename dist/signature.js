'use strict';

const talentIndex = new Map();
for (const [hero,design] of Object.entries(DFCharacters.roster)) {
  for (const [branch,{nodes}] of Object.entries(design.branches)) {
    nodes.forEach((node,index)=>talentIndex.set(node.id==='unlock' ? node.name : node.id,{hero:Number(hero),branch,rank:index+1}));
  }
}
const tuning = DFCharacters.tuning;
function trained(id,state=run) {
  const node = talentIndex.get(id);
  return !!node && state?.hero===node.hero && (state.tree?.[node.branch] || 0)>=node.rank;
}
function growthInventory(profile,hero) {
  const owned = profile.career.armory.owned.filter(name=>!DFCharacters.guns[name]);
  if (profile.career.tree?.weapon) owned.push(DFCharacters.roster[hero].branches.weapon.title);
  return owned;
}
function renderGrowth() {
  const design = DFCharacters.roster[selectedHero];
  const ranks = record.career.tree;
  const spent = Object.values(ranks).reduce((sum,n)=>sum+n,0);
  const level = rankAt(record.xp);
  const points = level-1-spent;
  const locked = !!checkpointFor();
  refreshShopStatus(true);
  $('catalogToggle').hidden = true;
  $('bunkerTabs').querySelectorAll('button').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.category==='growth')));
  $('bunkerSpotlight').textContent = [design.name+' · '+design.role,'Level '+level,points+' unspent',
    locked?'Finish this run to edit your tree.':level<13?(DFCharacters.xp[level]-record.xp)+' XP to next point':''].filter(Boolean).join(' · ');
  const shop = $('shop');
  shop.replaceChildren();
  for (const [branch,section] of Object.entries(design.branches)) {
    const column=document.createElement('section');
    column.className='growth-branch';
    const title=document.createElement('h3');
    title.textContent=section.title;
    const sub=document.createElement('small');
    sub.textContent=branch.toUpperCase()+' · '+ranks[branch]+'/4';
    column.append(sub,title);
    section.nodes.forEach((node,index)=>{
      const button=document.createElement('button');
      const name=document.createElement('strong');
      name.textContent=node.name;
      const detail=document.createElement('small');
      detail.textContent=branch==='weapon' && index===0 ? node.detail+' · '+design.slot+' slot'+(record.career.loadout[design.slot] && !ranks.weapon?' · replaces '+record.career.loadout[design.slot]:'') : node.detail;
      const status=document.createElement('span');
      const installed=index<ranks[branch];
      const next=index===ranks[branch];
      status.textContent=installed?'✓ Learned':!next?'Requires '+section.nodes[index-1].name:locked?'Run in progress':points?'Learn · 1 point':'Earn a level';
      button.disabled=installed || !next || locked || !points;
      button.dataset.node=node.id;
      button.dataset.branch=branch;
      button.append(name,detail,status);
      button.onclick=()=>{
        if (mode!=='bunker' || checkpointFor() || ranks[branch]!==index) return;
        ranks[branch]++;
        if (branch==='weapon' && index===0) record.career.loadout[design.slot]=section.title;
        saveRecord();
        renderGrowth();
        const target=shop.querySelector('button[data-branch="'+branch+'"]:not(:disabled)') || shop.querySelector('.growth-branch button:not(:disabled)') || $('respecTree');
        target.focus();
      };
      column.append(button);
    });
    shop.append(column);
  }
  const reset=document.createElement('button');
  reset.id='respecTree'; reset.textContent='Reset tree · Free'; reset.disabled=locked || spent===0;
  reset.onclick=()=>reviewOffer('Reset '+design.name+'’s tree','Free',`Return ${spent} points and unequip the signature weapon.`,()=>{
    if (checkpointFor()) return;
    for (const key of Object.keys(ranks)) ranks[key]=0;
    if (record.career.loadout[design.slot]===design.branches.weapon.title) record.career.loadout[design.slot]=design.slot==='sidearm'?'Service pistol':null;
    saveRecord();renderGrowth();
  });
  shop.append(reset);
}

function applyStartingTalents(state) {
  state.treeState={serial:globalThis.crypto?.randomUUID?.() || String(Date.now())+'-'+state.seed};
  const extra=state.cards.packrat ? [1,1,2][state.cards.packrat-1] : 0;
  if (trained('ball-bucket',state)) state.throwStock.brick+=Math.max(0,2-extra);
  if (trained('drawstring',state)) state.throwStock.stink+=Math.max(0,1-extra);
  const p=state.p;
  if (trained('pressed-suit',state)) state.armor=Math.max(state.armor,Math.round(p.max*tuning.suit));
  if (trained('thick-coat',state)) {
    const scoutBonus=[0,10,12,15][state.cards.scout || 0];
    const gain=Math.round((p.max-scoutBonus)*(tuning.coat-1));
    p.max+=Math.max(0,gain-scoutBonus);
    p.hp=p.max;
  }
}
function pushAlong(body,angle,length,onStep) {
  for (let left=length;left>0;left-=6) {
    const step=Math.min(left,6),x=body.x,y=body.y;
    move(body,Math.cos(angle)*step,Math.sin(angle)*step);
    if (distance(body,{x,y}) < step*.7) return true;
    if (onStep?.()) return false;
  }
  return false;
}
function fieldPulse(point,radius,effect,color) {
  run.blastRings.push({x:point.x,y:point.y,life:.36,radius,color});
  for (const enemy of run.enemies) if (enemy.hp>0 && distance(enemy,point)<=radius) effect(enemy);
}
function dodgeTalents(op) {
  if (op.hero!==run.hero) return;
  if (trained('quick-whistle')) fieldPulse(op.p,tuning.whistleRadius,e=>{e.stun=Math.max(e.stun||0,tuning.whistleStun);},'#ffd59a');
  if (trained('charged-step')) run.meter=Math.min(DFArmory.combo.meterFull,run.meter+tuning.chargedStep);
  if (trained('ground-loop') && run.overload?.name==='Feedback') fieldPulse(op.p,tuning.pulseRadius,e=>hurtEnemy(e,tuning.pulseDamage),'#92e5ff');
}
function finishOverload(state) {
  if (state.overload?.name==='Last stand' && trained('long-shift',state)) {
    state.p.hp=Math.min(state.p.max,state.p.hp+tuning.shiftHeal);
    if (trained('clock-out',state)) fieldPulse(state.p,tuning.shockRadius,e=>{
      pushAlong(e,Math.atan2(e.y-state.p.y,e.x-state.p.x),50);
      hurtEnemy(e,Math.min(tuning.shockCap,state.blockedDamage||0));
    },'#ffe399');
  }
  state.overload=null;state.overloadTime=0;
}
function barkRevive(op) {
  if (!trained('last-bark') || op.hero!==run.hero) return false;
  const biome=Math.floor((run.wave-1)/5);
  if (run.treeState.barkBiome===biome) return false;
  run.treeState.barkBiome=biome;
  op.p.hp=Math.max(1,Math.round(op.p.max*tuning.barkHealth));
  op.invuln=2;
  run.armor=0;
  if (run.cards.resurrection && !run.resurrected) {
    run.resurrected=true;
    run.armor+=tuning.barkArmor;
  }
  fieldPulse(op.p,140,e=>{pushAlong(e,Math.atan2(e.y-op.p.y,e.x-op.p.x),70);e.stun=.65;},'#ffe2a0');
  sampleSound('friendlyDog',op.p);
  tone(220,80,.25,.09,'sawtooth');
  return true;
}
function treeWeaponSpec(op,weapon) {
  const state=run.treeState ||= {};
  const shots=state.shots ||= {};
  shots[weapon.style]=(shots[weapon.style]||0)+1;
  const count=shots[weapon.style];
  switch(weapon.style) {
    case 'fastball': {
      const perfect=trained('perfect-game') && count%tuning.ballPeriod===0;
      return {bounces:trained('curveball')?2:1,homing:trained('curveball'),heater:trained('heater'),perfect,
        pierce:perfect?999:0,ignoresShield:perfect,stagger:tuning.bounceStun,staggerAt:1};
    }
    case 'sling':
      return {chain:trained('storm-cell') && count%tuning.stormPeriod===0 ? 4:1,chainDamage:.5,
        jumpStun:trained('grounded')?tuning.grounded:0,pierce:trained('overcharge') && op.slingCharge>=tuning.chargeTime?2:0};
    case 'closer':
      return {slug:trained('upsell') && count%2===0,closer:true,pierce:trained('upsell') && count%2===0?3:0};
    case 'bone':
      return {bone:true,range:weapon.range,travel:0,turn:1,radius:trained('big-bone')?8*tuning.boneSize:8,
        bounces:trained('rebound')?1:0,pierce:999,ignoresShield:true};
    default:return {};
  }
}
function hitWithCloser(hit,bullet) {
  const shoved=bullet.trigger.shoved ||= new Set();
  if (shoved.has(hit)) return;
  shoved.add(hit);
  const angle=Math.atan2(bullet.dy,bullet.dx);
  const wall=pushAlong(hit,angle,tuning.shove,()=>{
    if (!trained('hard-sell')) return false;
    const other=run.enemies.find(e=>e!==hit && e.hp>0 && distance(e,hit)<=e.r+hit.r);
    if (!other) return false;
    other.stun=Math.max(other.stun||0,.55);
    hit.stun=Math.max(hit.stun||0,.55);
    return true;
  });
  if (wall) fieldPulse(hit,tuning.crashRadius,e=>hurtEnemy(e,tuning.crashDamage,bullet.trigger),'#e6bc87');
}
function steerBone(b,dt) {
  const op=run.squad[b.owner];
  if (!op || op.dead || op.p.hp<=0) {b.life=0;return;}
  const speed=Math.hypot(b.dx,b.dy);
  b.travel+=speed*dt;
  if (!b.returning && b.travel>=b.range) {b.returning=true;b.seen=new Set();}
  const angle=b.returning ? Math.atan2(op.p.y-b.y,op.p.x-b.x) : Math.atan2(b.dy,b.dx)+b.turn*dt*1.65;
  if (b.returning && distance(b,op.p)<speed*dt+op.p.r) {b.life=0;return;}
  if (b.bounceTime>0) {b.bounceTime-=dt;return;}
  b.dx=Math.cos(angle)*speed;b.dy=Math.sin(angle)*speed;
}
function wallResponse(b,old,world) {
  if (b.perfect) return true;
  if (b.bone && !b.returning) {b.x=old.x;b.y=old.y;b.returning=true;b.seen=new Set();return true;}
  if (b.bone && !b.bounces) return true;
  if (!b.bounces || b.bounceTime>0) return !!b.bone;
  b.bounces--;
  const xBlocked=b.x<19 || b.x>world.w-19 || obstacles.some(box=>overlaps(b.x,old.y,2,box));
  b.x=old.x;b.y=old.y;
  if (xBlocked) b.dx*=-1; else b.dy*=-1;
  if (b.homing) {
    const next=run.enemies.filter(e=>e.hp>0 && clearShot(old,e)).sort((a,c)=>distance(a,old)-distance(c,old))[0];
    if(next){const a=Math.atan2(next.y-old.y,next.x-old.x),v=Math.hypot(b.dx,b.dy);b.dx=Math.cos(a)*v;b.dy=Math.sin(a)*v;}
  }
  if (b.bone) b.bounceTime=.14;
  else b.life=Math.max(b.life,.65);
  return true;
}

function bankCommission() {
  const serial=run.treeState.serial;
  const stamp=record.career.commission;
  if (stamp?.serial===serial && stamp.kills>=run.kills) return;
  const receipt={serial,kills:run.kills};
  changeCredits(tuning.commission);
  record.career.commission=receipt;
  if (globalThis.DF_HEADLESS || run.daily || run.practice || DFNet.role==='guest') return;
  const doc=DFSessionStore.latest(profileStorage,sessionSave);
  const bank=DFSessionStore.clone(doc.operators[run.hero].record);
  if (bank.career.commission?.serial===serial && bank.career.commission.kills>=run.kills) return;
  bank.credits+=tuning.commission;
  bank.career.commission=receipt;
  DFSessionStore.commit(profileStorage,sessionSave,run.hero,bank);
}

function bandChoices(state) {
  if (!state.bandOffer) return [];
  const ids=Object.keys(DFArmory.bandFamilies);
  const start=ids.indexOf(state.bandOffer);
  const first=state.treeState?.bandBiome!==Math.floor((state.wave-1)/5);
  const count=first && trained('game-plan',state)?4:3;
  return Array.from({length:count},(_,i)=>ids[(i+start)%ids.length]);
}
function randomEncounter(state,node) {
  let hash=state.seed>>>0;
  for (const ch of node.id) hash=Math.imul(hash^ch.charCodeAt(0),16777619)>>>0;
  return ['fight','wild','treasure','merchant'][hash%4];
}
function mimicCache(state,node) {
  return state.wave>=5 && sessionSave.careerMenuUnlocked && node.type==='random' &&
    randomEncounter(state,node)==='treasure' && ((state.treeState?.randomCaches||0)+(state.seed>>>0)%5)%5===0;
}
function safetyMark(state,node) {
  return trained('nose',state) && node.type==='random' && !mimicCache(state,node) &&
    ['merchant','treasure'].includes(randomEncounter(state,node));
}
function drawSignatureIcon(g,style) {
  g.save();
  g.lineCap='round';g.lineJoin='round';
  const stroke=(color,width,points)=>{
    g.strokeStyle=color;g.lineWidth=width;g.beginPath();g.moveTo(...points[0]);
    for(const point of points.slice(1))g.lineTo(...point);
    g.stroke();
  };
  const disc=(x,y,r,color)=>{g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();};
  if(style==='fastball'){
    stroke('#aa7555',5,[[18,28],[25,16],[40,27]]);
    stroke('#42776e',11,[[20,13],[45,13]]);
    disc(23,12,8,'#94b3a0');disc(23,12,4,'#223b38');disc(45,12,6,'#fff1cd');
    stroke('#bd5751',1.6,[[43,7],[45,11],[44,16]]);
  }else if(style==='sling'){
    stroke('#b98554',5,[[29,28],[31,15],[19,6]]);
    stroke('#cbab75',5,[[31,15],[43,4]]);
    stroke('#84d9ea',2,[[19,6],[29,9],[43,4]]);
    disc(29,9,3,'#c8fcff');
  }else if(style==='closer'){
    stroke('#9a6244',8,[[12,26],[23,15],[32,15]]);
    stroke('#6d8581',5,[[24,12],[52,7]]);
    stroke('#bac9bd',4,[[25,17],[53,12]]);
    stroke('#eab654',3,[[27,12],[28,17]]);
  }else{
    stroke('#d7c2a0',7,[[16,8],[30,22],[51,10]]);
    for (const [x,y] of [[15,6],[12,10],[50,7],[53,12]]) disc(x,y,4,'#fae8c8');
  }
  g.restore();
}

function drawCompanion(pet,cat) {
  const x=pet.x-13,y=pet.y+11;
  const coat=cat?'#cb9867':'#a5abb1';
  ctx.save();
  dot(x,y,6,coat);
  dot(x+4,y-4,4.5,coat);
  ctx.fillStyle=coat;
  ctx.beginPath();
  ctx.moveTo(x+1,y-7);
  ctx.lineTo(x+1,y-(cat?13:9));
  ctx.lineTo(x+4,y-8);
  ctx.lineTo(x+8,y-(cat?12:9));
  ctx.lineTo(x+8,y-5);
  ctx.fill();
  line(x-4,y+2,x-9,y-(cat?6:1),coat,2);
  dot(x+6,y-4,1,'#202329');
  ctx.restore();
}
