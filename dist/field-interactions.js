'use strict';

function prepareFieldObjects(sites) {
  run.fieldCover=[];
  run.wire=null;
  if(run.wave<fieldRules.firstWave) return;
  const water=run.barrels[fieldRules.waterSlot];
  if(water) water.kind='water';
  const half=fieldRules.wireHalfWidth;
  const site=sites.find(p=>openRolePoint(p,half) &&
    run.barrels.every(b=>distance(b,p)>half+b.r));
  if(site) run.wire={x:site.x,y:site.y};
  const boxes=obstacles.filter(b=>Math.max(b.w,b.h)<=fieldRules.coverMaxSide).slice(0,2);
  for(const [i,box] of boxes.entries()){
    box.material=i===0?'crate':'sandbag';
    box.hp=i===0?fieldRules.crateHp:fieldRules.sandbagHp;
    run.fieldCover.push(box);
  }
}

// Auto-aim can open a firing lane when the first obstruction is breakable.
function aimThroughFieldCover(op){
  if(!run.fieldCover?.some(box=>box.hp>0))return null;
  let target=null,best=weapons[run.weapon].range;
  for(const enemy of run.enemies){
    const gap=distance(op.p,enemy);
    if(enemy.hp<=0 || gap>best || isCloaked(enemy))continue;
    let first=null,entry=Infinity;
    for(const box of obstacles){
      const t=coverEntry(op.p,enemy,box);
      if(t<entry){entry=t;first=box;}
    }
    if(first?.material){target=enemy;best=gap;}
  }
  return target;
}

function damageFieldCover(box,damage) {
  if(!box?.material || box.hp<=0) return;
  box.hp=Math.max(0,box.hp-damage);
  if(box.hp) return;
  sampleSound(box.material==='crate' ? 'crate':null,{x:box.x+box.w/2,y:box.y+box.h/2});
  obstacles=obstacles.filter(b=>b!==box);
  burst(box.x+box.w/2,box.y+box.h/2,'#c5a579',9);
  buildYard();
}

function igniteBody(body,killer=null){
  if(body.wet>0) return;
  body.burnKiller=killer;body.burning=fieldRules.burnSeconds;
  if(body.type==='gatekeeper') body.doused=false;
}

function splashWater(drum){
  sampleSound('water',drum);
  const inSplash=p=>distance(p,drum)<=fieldRules.splash && clearShot(drum,p);
  for(const body of [...run.enemies,...livingOps().map(op=>op.p)]){
    if(!inSplash(body))continue;
    body.burning=0;
    body.wet=fieldRules.wetSeconds;
    if(body.type==='gatekeeper'){
      body.doused=true;
      if(body.bossPhase===2){body.windup=0;body.intent=null;body.stun=fieldRules.wetSeconds;}
    }
  }
  run.zones=run.zones.filter(zone=>!['fire','ember'].includes(zone.kind) || !inSplash(zone));
  run.blastRings.push({...drum,life:.36,radius:fieldRules.splash,color:'#83dfff'});
  burst(drum.x,drum.y,'#83dfff',16);
}

function stepFieldFire(dt){
  for(const zone of run.zones){
    if(zone.kind!=='fire')continue;
    for(const drum of run.barrels){
      if(!drum.spent && drum.kind!=='water' && distance(zone,drum)<=zone.r+drum.r && clearShot(zone,drum))
        explodeBarrel(drum,zone.killer);
    }
  }
  function tick(body,op){
    body.wet=Math.max(0,(body.wet||0)-dt);
    if(!body.burning)return;
    const time=Math.min(dt,body.burning);
    body.burning-=time;
    if(op)damagePlayer(time*fieldRules.operatorBurnDps,op,'burning fuel',{x:body.x,y:body.y,killer:body.burnKiller},true);
    else hurtEnemy(body,time*fieldRules.burnDps);
  }
  for(const op of livingOps()) tick(op.p,op);
  for(const enemy of run.enemies) if(enemy.hp>0)tick(enemy);
}

// Swept horizontal trip line: one hit on entry, rearmed for that body on leaving.
function crossFieldWire(body,from,op){
  const wire=run.wire;
  if(!wire)return;
  const r=body.r,half=fieldRules.wireHalfWidth+r;
  const near=Math.abs(body.y-wire.y)<=r && Math.abs(body.x-wire.x)<=half;
  const dy=body.y-from.y;
  const t=dy ? (wire.y-from.y)/dy : -1;
  const crosses=t>=0 && t<=1 && Math.abs(from.x+(body.x-from.x)*t-wire.x)<=half;
  if(!body.onWire && (near || crosses)){
    if(usesFieldArt())wire.sprungUntil=run.elapsed+.36;
    if(op)damagePlayer(fieldRules.wirePlayerDamage,op,'tripwire spikes',wire);
    else hurtEnemy(body,fieldRules.wireDamage);
    tone(650,180,.065,.035);
    burst(body.x,body.y,'#dfce8a',5);
  }
  body.onWire=near;
}

function drawFieldObjects(){
  const wire=run.wire;
  if(wire && usesFieldArt()){
    if(run.region.name==='Laboratory')drawLabWire(wire);
    else if(run.region.name==='Tundra')drawTundraWire(wire);
    else if(run.region.name==='Hospital')drawHospitalWire(wire);
    else if(run.region.name==='Harbor')drawHarborWire(wire);
    else drawJungleWire(wire);
  }
  else if(wire){
    const half=fieldRules.wireHalfWidth;
    line(wire.x-half,wire.y,wire.x+half,wire.y,'#e7dba3',2);
    for(let x=-half;x<=half;x+=12)line(wire.x+x-2,wire.y+3,wire.x+x+2,wire.y-5,'#aaa89b',3);
    for(const s of [-1,1])dot(wire.x+s*half,wire.y,4,'#ffbc63');
  }
  for(const box of run.fieldCover||[]){
    if(box.hp<=0)continue;
    const {x,y,w,h}=box;
    if(run.region?.name==='Laboratory' && !run.visit)drawLabCover(box);
    else if(run.region?.name==='Tundra' && !run.visit)drawTundraCover(box);
    else if(run.region?.name==='Hospital' && !run.visit)drawHospitalCover(box);
    else if(box.material==='crate'){
      block(ctx,x,y,w,h,'#886a45','#b39060','#4d3b2b',3);
      line(x+3,y+3,x+w-3,y+h-3,'#c09c6c',5);
      line(x+w-3,y+3,x+3,y+h-3,'#ad8658',5);
    }else{
      block(ctx,x,y,w,h,'#6e7053','#989571','#484a39',4);
      for(let dx=18;dx<w;dx+=22)line(x+dx,y+2,x+dx-3,y+h-2,'#50543f',3);
    }
    if(run.region?.name==='Harbor' && !run.visit)drawDockLashings(box);
    if(box.hp<(box.material==='crate'?fieldRules.crateHp:fieldRules.sandbagHp))
      line(x+w*.4,y,x+w*.55,y+h*.7,'#322d26',3);
  }
}

function drawFieldStatus(body){
  if(body.burning>0 || (body.type==='gatekeeper' && !body.doused)){
    for(const side of [-1,1]){
      const x=body.x+side*body.r*.65,y=body.y-body.r*.5;
      line(x,y,x+side*2,y-body.r*.65,'#ec913b',5);
      line(x,y,x,y-body.r*.28,'#ffe292',3);
    }
  }else if(body.wet>0 || body.doused){
    line(body.x-6,body.y+body.r,body.x+6,body.y+body.r,'#83dfff',3);
  }
}

// Deterministic practice setup. The ordinary combat, collision and input paths drive it.
function startFieldPractice(){
  run.openingActive=false;run.enemies=[];run.budget=0;run.bossStarted=true;
  run.secondary='molotov';run.throwStock.molotov=fieldRules.practiceMolotovs;
  const p=run.p;
  const dir=[1,-1].find(side=>[60,120,180].every(dx=>openRolePoint({x:p.x+side*dx,y:p.y},26))) || 1;
  run.barrels=[
    {x:p.x+dir*80,y:p.y,r:15,kind:'fuel',spent:false},
    {x:p.x+dir*55,y:p.y+45,r:15,kind:'water',spent:false}
  ];
  run.wire={x:p.x+dir*125,y:p.y-42};
  addEnemy('warden',p.x+dir*140,p.y);
}
