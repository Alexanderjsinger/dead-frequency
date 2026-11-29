'use strict';

function prepareFieldObjects(sites) {
  run.fieldCues=[];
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
  let extinguished=false;
  for(const body of [...run.enemies,...livingOps().map(op=>op.p)]){
    if(!inSplash(body))continue;
    extinguished ||= body.burning>0 || (body.type==='gatekeeper' && !body.doused);
    body.burning=0;
    body.wet=fieldRules.wetSeconds;
    if(body.type==='gatekeeper'){
      body.doused=true;
      if(body.bossPhase===2){body.windup=0;body.intent=null;body.stun=fieldRules.wetSeconds;}
    }
  }
  const previousZones=run.zones.length;
  run.zones=run.zones.filter(zone=>!['fire','ember'].includes(zone.kind) || !inSplash(zone));
  fieldCue('water',drum,extinguished || previousZones>run.zones.length?'FIRE OUT':'WATER SPLASH');
  run.blastRings.push({...drum,life:.36,radius:fieldRules.splash,color:'#83dfff'});
  burst(drum.x,drum.y,'#83dfff',16);
}

function stepFieldFire(dt){
  if(run.fieldCues?.length)run.fieldCues=run.fieldCues.filter(c=>c.until>run.elapsed);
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
    wire.sprungUntil=run.elapsed+fieldRules.wireSnap;
    const before=body.hp+(op?run.armor:0);
    if(op)damagePlayer(fieldRules.wirePlayerDamage,op,'tripwire spikes',wire);
    else hurtEnemy(body,fieldRules.wireDamage);
    if(body.hp+(op?run.armor:0)<before){
      fieldCue('wire',body,op?'SPIKES · '+heroes[op.hero].name.toUpperCase():'SPIKES · '+(enemyNames[body.type] || body.type).toUpperCase());
    }
    tone(650,180,.065,.035);
    burst(body.x,body.y,'#dfce8a',5);
  }
  body.onWire=near;
}

function drawFieldObjects(){
  const wire=run.wire;
  if(wire && usesFieldArt()){
    if(run.region.name==='Rail Depot')drawRailWire(wire);
    else if(run.region.name==='Midnight Pizza')drawPizzaWire(wire);
    else if(run.region.name==='Laboratory')drawLabWire(wire);
    else if(run.region.name==='Tundra')drawTundraWire(wire);
    else if(run.region.name==='Hospital')drawHospitalWire(wire);
    else if(run.region.name==='Harbor')drawHarborWire(wire);
    else drawJungleWire(wire);
  }
  else if(wire){
    const half=fieldRules.wireHalfWidth;
    line(wire.x-half,wire.y,wire.x+half,wire.y,'#e7dba3',2);
    const sprung=wire.sprungUntil>run.elapsed;
    for(let x=-half;x<=half;x+=12)line(wire.x+x-2,wire.y+3,wire.x+x+2,wire.y-(sprung?19:5),sprung?'#fff3ba':'#aaa89b',3);
    for(const s of [-1,1])dot(wire.x+s*half,wire.y,4,'#ffbc63');
  }
  for(const box of run.fieldCover||[]){
    if(box.hp<=0)continue;
    const {x,y,w,h}=box;
    if(run.region?.name==='Rail Depot' && !run.visit)drawRailCover(box);
    else if(run.region?.name==='Midnight Pizza' && !run.visit)drawPizzaCover(box);
    else if(run.region?.name==='Laboratory' && !run.visit)drawLabCover(box);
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
  const wireSites=[{x:p.x+dir*125,y:p.y-42},{x:p.x+dir*80,y:p.y},{x:p.x,y:p.y-45}];
  run.wire=wireSites.find(site=>openRolePoint(site,fieldRules.wireHalfWidth)) || {x:p.x,y:p.y};
  addEnemy('warden',p.x+dir*140,p.y);
  if(run.practiceParams?.get('field')==='water'){
    const drum=run.barrels[1];
    run.zones.push({x:drum.x,y:drum.y+22,r:22,time:fieldRules.practiceFireSeconds,phase:0,kind:'fire',color:enemySignals.fire});
  }
}


function fieldCue(kind,body,text){
  const cues=run.fieldCues ??= [];
  cues.push({kind,text,x:body.x,y:body.y,r:body.r || 15,until:run.elapsed+fieldRules.cueSeconds});
  if(cues.length>16)cues.shift();
}

function drawFieldCues(cam){
  const k=H/(canvas.clientHeight || H);
  ctx.save();
  const op=run.squad?.[DFNet.role==='guest'?1:0];
  const target=op && !run.exit && !run.visit && findBarrel(op);
  if(target?.kind==='water'){
    const {x,y}=target;
    ctx.strokeStyle='#b3f2ff';ctx.lineWidth=2*k;
    ctx.beginPath();ctx.moveTo(x,y-20-9*k);ctx.lineTo(x-4*k,y-20-3*k);
    ctx.quadraticCurveTo(x,y-20+4*k,x+4*k,y-20-3*k);ctx.closePath();
    ctx.fillStyle='#255f78';ctx.fill();ctx.stroke();
  }
  let label=null;
  for(const cue of run.fieldCues || []){
    if(cue.until<=run.elapsed || cue.x<cam.x || cue.x>cam.x+W || cue.y<cam.y || cue.y>cam.y+H)continue;
    const {kind,x,y,r}=cue;
    const progress=record.career.reducedMotion ? .65 : clamp(1-(cue.until-run.elapsed)/fieldRules.cueSeconds,0,1);
    if(kind==='plate'){
      const dx=(r+13*k)*(.4+progress),dy=(progress*progress-progress)*25*k;
      ctx.save();ctx.translate(x+dx,y+dy);ctx.rotate(progress*1.2);
      block(ctx,-4*k,-4*k,8*k,7*k,'#778da4','#e5eff5','#253443',k);ctx.restore();
    }else if(kind==='wire'){
      for(const side of [-1,1]){
        const dx=side*(r+2*k);
        line(x+dx,y+3*k,x+dx+side*2*k,y-5*k,'#ffdb81',2*k);
      }
    }else{
      ctx.strokeStyle='#a7ecff';ctx.lineWidth=2*k;
      ctx.beginPath();ctx.ellipse(x,y,12*k+progress*r,4*k+progress*r*.35,0,0,TAU);ctx.stroke();
    }
    label=cue;
  }
  if(label){
    drawSignalLabel(cam,label,label.text,{plate:'#e3efff',water:'#b3f2ff',wire:'#ffdb81'}[label.kind],k);
  }else if(target?.kind==='water' && !globalThis.matchMedia?.('(pointer:coarse)').matches){
    drawSignalLabel(cam,target,'F · DOUSE FIRE','#b3f2ff',k);
  }
  ctx.restore();
}
