'use strict';

const bossRushes = new Set(['cover','rage','pin','rustle','hunt','pounce']);
const bossCircles = new Set(['fern','heart','cheese','log','dish']);

function bossGate(e) {
  const [middle,last]=bossRules.gates;
  return e.hp<=e.maxHp*last ? 2 : e.hp<=e.maxHp*middle ? 1 : 0;
}

function bossPhaseChange(e,phase) {
  e.bossPhase=phase;
  e.windup=e.charge=0;
  e.intent=null;
  e.recovery=bossRules.recovery;
  e.away=e.stalking=0;
  telegraphBoss(e,bossSheets[e.type].moves[phase]);
  if(e.type==='raptor' && !e.packCalled && livingOps().length)tellBossMove(e,'call',nearestOp(e).p);
  if(e.type==='gatekeeper' && phase===2 && !run.barrels.some(b=>b.kind==='water' && !b.spent && distance(b,e)<=fieldRules.splash && clearShot(b,e))){
    const site=nearBossPoint(e,0,e.r+bossRules.patchRadius);
    run.barrels.push({...site,r:15,kind:'water',spent:false});
  }
}

function nearBossPoint(e,angle,range){
  for(const turn of [0,Math.PI/2,-Math.PI/2,Math.PI]){
    const p={x:e.x+Math.cos(angle+turn)*range,y:e.y+Math.sin(angle+turn)*range};
    if(openRolePoint(p,bossRules.pup.r) && clearShot(e,p))return p;
  }
  return {x:e.x,y:e.y};
}

function bossPatch(e,point,kind,delay=0) {
  run.zones.push({x:point.x,y:point.y,r:bossRules.patchRadius,time:bossRules.patchLife,phase:e.phase,
    kind:delay?'ember':kind,delay,color:kind==='fire'?enemySignals.fire:'#dbc25e',hostile:true,killer:threatOwner(e),ownerId:e.actorId,
    source:enemyNames[e.type]+(kind==='fire'?' ground fire':' cheese creep'),dps:bossRules.fireDps});
}

function bossStrike(e,point,radius,source) {
  for(const op of livingOps())if(distance(op.p,point)<=radius+op.p.r && clearShot(point,op.p))
    damagePlayer(e.damage,op,enemyNames[e.type]+' '+source,{x:point.x,y:point.y,killer:threatOwner(e)});
}

function tellBossMove(e,move,p) {
  e.intent=move;e.windup=bossRules.tell;
  const hz=bossRules.cueHz[e.type];
  if(hz)tone(hz,hz*.72,.15,.032,'triangle');
  e.attackAngle=Math.atan2(p.y-e.y,p.x-e.x);
  e.marker={x:p.x,y:p.y};
  if(move==='cover'){
    const far={x:e.x+Math.cos(e.attackAngle)*bossRules.coverReach,y:e.y+Math.sin(e.attackAngle)*bossRules.coverReach};
    const fraction=Math.min(1,...obstacles.map(b=>coverEntry(e,far,b)));
    e.coverRun=bossRules.coverReach*fraction/bossRules.chargeSpeed;
  }
  if(move==='swing' || move==='bun')e.marker=nearBossPoint(e,e.attackAngle,e.r);
  if(move==='fern'){
    const plants=(run.bossFerns||[]).filter(f=>!run.zones.some(z=>z.kind==='fire' && distance(f,z)<bossRules.patchRadius));
    if(plants.length)e.marker={...plants.sort((a,b)=>distance(a,p)-distance(b,p))[0]};
  }
  if(move==='call'){
    e.flankSites=Array.from({length:bossRules.packCount},(_,i)=>
      nearBossPoint(e,e.attackAngle+(i%2?1:-1)*Math.PI/2,bossRules.flank));
  }
  if(move==='rustle')e.fern={x:e.x,y:e.y};
}

function launchBossMove(e) {
  const action=e.intent;
  e.intent=null;
  e.recovery=bossRules.recovery;
  if(bossRushes.has(action)){
    e.charge=action==='rage'?bossRules.rageCharge:action==='pounce'?bossRules.packCharge:
      action==='cover'?Math.min(e.coverRun,bossRules.coverCharge):bossRules.chargeTime;
    e.rushName=action;
  }else if(action==='ring'){
    run.bossRings.push({killer:threatOwner(e),x:e.x,y:e.y,r:0,damage:e.damage});
  }else if(action==='call'){
    for(let i=0;i<bossRules.packCount;i++){
      const pos=e.flankSites[i];
      addEnemy('packRaptor',pos.x,pos.y,true);
      const pup=run.enemies.at(-1);pup.packId=e.actorId;if(e.rival)pup.killer=threatOwner(e);pup.flankSide=i%2?1:-1;
    }
    e.flankSites=null;
    e.packCalled=true;
  }else if(action==='pickles'){
    bossPatch(e,e,'fire');
    for(let i=1;i<=bossRules.greaseSpread;i++){
      const point=nearBossPoint(e,e.attackAngle,bossRules.patchRadius*i);
      bossPatch(e,point,'fire',i*bossRules.spreadDelay);
    }
    for(const offset of bossRules.pickleAngles){
      const a=e.attackAngle+offset;
      run.acid.push({killer:threatOwner(e),x:e.x,y:e.y,dx:Math.cos(a)*bossRules.shotSpeed,dy:Math.sin(a)*bossRules.shotSpeed,
        life:bossRules.shotLife,boss:true,source:'Cheeseburger pickle spread',damage:e.damage});
    }
  }else if(['fern','heart','cheese'].includes(action)){
    bossPatch(e,e.marker,action==='cheese'?'cheese':'fire');
  }else{
    if(action==='log')e.logCount=(e.logCount||0)+1;
    bossStrike(e,e.marker,bossRules.impact,{dish:'casserole',log:'falling log',swing:'rolling-pin swing',bun:'bun bash'}[action]);
  }
}

// A large boss needs clearance at both corners of a cargo stack. Cache the
// first waypoint so a stationary player cannot strand it on the far side.
function approachBoss(e,p,dt){
  const margin=e.r+3;
  const bounds=DFOverhaul.bounds(run,W,H);
  const boxes=obstacles.map(b=>({x:b.x-margin,y:b.y-margin,w:b.w+2*margin,h:b.h+2*margin}));
  const free=(a,b)=>boxes.every(box=>!Number.isFinite(coverEntry(a,b,box)));
  let goal=p;
  if(!free(e,p)){
    if(!e.waypoint || distance(e,e.waypoint)<4 || !free(e,e.waypoint)){
      const nodes=[e];
      for(const b of boxes)for(const x of [b.x-4,b.x+b.w+4])for(const y of [b.y-4,b.y+b.h+4]){
        if(x>=22+e.r && x<=bounds.w-22-e.r && y>=22+e.r && y<=bounds.h-22-e.r && openRolePoint({x,y},e.r+1))nodes.push({x,y});
      }
      const queue=[{at:e,cost:0}],visited=new Set();
      let best=null,nearest=Infinity;
      while(queue.length){
        queue.sort((a,b)=>a.cost-b.cost);
        const route=queue.shift();
        if(visited.has(route.at))continue;
        visited.add(route.at);
        if(route.first && distance(route.at,p)<nearest){nearest=distance(route.at,p);best=route.first;}
        if(free(route.at,p)){best=route.first;break;}
        for(const node of nodes)if(!visited.has(node) && free(route.at,node))
          queue.push({at:node,first:route.first||node,cost:route.cost+distance(route.at,node)});
      }
      e.waypoint=best;
    }
    goal=e.waypoint || p;
  }else e.waypoint=null;
  approachEncounter(e,Math.atan2(goal.y-e.y,goal.x-e.x),e.speed*bossRules.pace,dt);
}

function stepBossMove(e,op,dt) {
  const p=op.p,angle=Math.atan2(p.y-e.y,p.x-e.x),gap=distance(e,p);
  if(e.stalking>0){
    e.stalking=Math.max(0,e.stalking-dt);
    if(!e.stalking){
      const entrance=[Math.PI/2,-Math.PI/2,Math.PI,0].map(turn=>({
        x:p.x+Math.cos(angle+turn)*bossRules.stalkFlank,y:p.y+Math.sin(angle+turn)*bossRules.stalkFlank
      })).find(site=>openRolePoint(site,e.r) && clearShot(site,p)) || entryPoint(e.r,e);
      if(entrance)Object.assign(e,entrance);
      e.away=0;
    }
    return;
  }
  if(e.charge>0){
    const from={x:e.x,y:e.y};
    move(e,Math.cos(e.attackAngle)*bossRules.chargeSpeed*dt,Math.sin(e.attackAngle)*bossRules.chargeSpeed*dt);
    crossFieldWire(e,from);
    bossStrike(e,e,e.r,e.rushName+' charge');
    e.charge=distance(e,from)<.1 ? 0 : Math.max(0,e.charge-dt);
    return;
  }
  if(e.windup>0){
    e.windup=Math.max(0,e.windup-dt);
    if(!e.windup)launchBossMove(e);
    return;
  }
  if(e.recovery>0){
    if(e.type==='ram' && e.bossPhase===0 && gap>bossRules.stalkFlank)approachBoss(e,p,dt);
    e.recovery=Math.max(0,e.recovery-dt);
    if(!e.recovery && e.type==='ram' && e.bossPhase===0 && e.logCount && e.logCount%bossRules.stalkChanceEvery===0){
      e.stalking=e.away=bossRules.stalkTime;
      e.logCount=0;
    }
    return;
  }
  let action=bossSheets[e.type]?.moves[e.bossPhase] || 'pounce';
  if(action==='hunt' && !e.packCalled)action='call';
  if(action==='call' && e.packCalled)action='rustle';
  if(e.type==='packRaptor'){
    const leader=run.enemies.find(b=>b.actorId===e.packId && b.hp>0);
    if(leader?.bossPhase===2 && gap<bossRules.chargeRange)return;
    if(gap>bossRules.flank){
      approachEncounter(e,angle+e.flankSide*.5,e.speed*(e.nagUntil>run.elapsed?bossRules.auraBoost:1),dt);
      return;
    }
  }
  if(action==='swing'){
    for(const ally of run.enemies)if(!bosses.includes(ally.type) && distance(e,ally)<bossRules.auraRadius)
      ally.nagUntil=run.elapsed+bossRules.tell+bossRules.recovery;
  }
  const range=['swing','bun'].includes(action)?bossRules.reach:action==='ring'?bossRules.ringRange-bossRules.ringWidth:bossRules.chargeRange;
  if(action!=='log' && (gap>range || !clearShot(e,p))){
    approachBoss(e,p,dt);
    return;
  }
  e.angle=angle;
  tellBossMove(e,action,p);
  if(action==='hunt')for(const pup of run.enemies)
    if(pup.packId===e.actorId && pup.hp>0 && !pup.stun)tellBossMove(pup,'pounce',p);
}

function stepBossField(dt){
  for(const z of run.zones){
    if(z.kind!=='ember')continue;
    z.delay-=dt;
    if(z.delay<=0)z.kind='fire';
  }
  for(const wave of run.bossRings){
    const before=wave.r;wave.r+=bossRules.ringSpeed*dt;
    for(const op of livingOps()){
      const d=distance(op.p,wave);
      if(d>=before-bossRules.ringWidth && d<=wave.r+bossRules.ringWidth && clearShot(wave,op.p))
        damagePlayer(wave.damage,op,'Burning Bush fire ring',wave);
    }
  }
  run.bossRings=run.bossRings.filter(w=>w.r<bossRules.ringRange);
  run.bossPoses=run.bossPoses.filter(p=>(p.life-=dt)>0);
}

function bossDefeat(e){
  if(!bossSheets[e.type])return;
  run.bossPoses.push({x:e.x,y:e.y,type:e.type,r:e.r,life:bossRules.defeatSeconds});
  for(const loot of bossSheets[e.type].loot||[])
    run.drops.push({x:e.x,y:e.y,loot,heal:loot==='meal'});
}

function collectBossLoot(drop,op){
  if(drop.loot==='meal'){op.p.hp=op.p.max;return true;}
  if(drop.loot==='card'){
    if(!run.daily)record.career.cards[bossRules.rareCard]=Math.max(1,record.career.cards[bossRules.rareCard]||0);
    return true;
  }
  if(!['amber','fossil'].includes(drop.loot))return false;
  run.stock[drop.loot]=(run.stock[drop.loot]||0)+1;
  run.perkNotice='Salvaged '+(drop.loot==='amber'?'amber':'fossilised bone')+' ×'+run.stock[drop.loot];
  run.perkTime=bossRules.defeatSeconds;
  return true;
}

function drawBossMarker(type,frame,x,y,size){
  if(DFArt.draw(ctx,'boss.marker.'+type,x,y,{frame,scale:size/64}))return;
  ctx.save();ctx.fillStyle='#eed6a0';ctx.font='bold '+Math.round(size*.65)+'px monospace';
  ctx.textAlign='center';ctx.fillText(['Ⅰ','Ⅱ','Ⅲ','×'][frame],x,y);ctx.restore();
}

function drawBossDetails(e){
  if(!bossSheets[e.type])return;
  if(e.type==='gatekeeper' && e.bossPhase===2){
    dot(0,-e.r*.55,e.r*.42,'#342625');dot(0,-e.r*.55,e.r*.31,e.wet?'#a4faff':'#ffd67d');
  }
  if(e.type==='choir' && e.bossPhase>=1){
    ctx.fillStyle='#532a1c';ctx.fillRect(-e.r*.76,-e.r*.72,e.r*1.52,e.r*.42);
    line(-e.r*.6,-e.r*.60,e.r*.6,-e.r*.60,'#ffbd76',3);
  }
  if(e.type==='inlawBoss' && e.bossPhase===0){
    ctx.strokeStyle='#cabe9b66';ctx.setLineDash([5,11]);ctx.beginPath();ctx.arc(0,0,bossRules.auraRadius,0,TAU);ctx.stroke();ctx.setLineDash([]);
  }
}

function drawFern(point,scale){
  for(let i=-2;i<=2;i++)line(point.x,point.y,point.x+i*6*scale,point.y-(16-Math.abs(i)*3)*scale,'#91b87d',3);
}

function drawBossTell(e){
  if(!e.intent || !e.marker)return;
  const color=enemySignals.attack;
  ctx.save();ctx.strokeStyle=color;ctx.lineWidth=3;
  if(bossRushes.has(e.intent)){
    if(e.intent==='rustle')drawFern(e,1.6);
    const reach=bossRules.chargeSpeed*(e.intent==='rage'?bossRules.rageCharge:bossRules.chargeTime);
    for(const side of [-1,1]){
      const x=e.x-Math.sin(e.attackAngle)*e.r*side,y=e.y+Math.cos(e.attackAngle)*e.r*side;
      line(x,y,x+Math.cos(e.attackAngle)*reach,y+Math.sin(e.attackAngle)*reach,color+'aa',2);
    }
  }else if(e.intent==='pickles'){
    for(const offset of bossRules.pickleAngles){
      const a=e.attackAngle+offset;
      line(e.x,e.y,e.x+Math.cos(a)*110,e.y+Math.sin(a)*110,color,2);
    }
  }else{
    const p=bossCircles.has(e.intent)?e.marker:e;
    if(e.intent==='fern')drawFern(p,1.6);
    if(e.intent==='dish' || e.intent==='log'){
      const t=clamp(1-e.windup/bossRules.tell,0,1);
      const x=e.x+(p.x-e.x)*t,y=e.y+(p.y-e.y)*t-48*Math.sin(Math.PI*t);
      line(x-10,y+3,x+10,y-3,e.intent==='log'?'#b48d62':'#f1e3aa',8);
    }
    if(e.intent==='log')line(p.x-20,p.y+8,p.x+20,p.y-8,'#291e16b0',14);
    if(e.intent==='dish'){ctx.fillStyle='#f7e9bc';ctx.fillRect(p.x-10,p.y-4,20,8);}
    ctx.beginPath();ctx.arc(p.x,p.y,e.intent==='ring'?e.r+12:bossRules.impact,0,TAU);ctx.stroke();
  }
  ctx.restore();
}

function drawBossField(){
  for(const wave of run.bossRings||[]){
    ctx.strokeStyle=enemySignals.fire;ctx.lineWidth=5;ctx.beginPath();ctx.arc(wave.x,wave.y,wave.r,0,TAU);ctx.stroke();
  }
  for(const pose of run.bossPoses||[])drawBossMarker(pose.type,3,pose.x,pose.y+pose.r,pose.r*2.4);
}

// The W20 pair shares a floor. Paint the broad impact footprint first, then
// overlay open tracks so the flank direction survives where both shapes cross.
function drawPairWarnings(cam){
  const active=e=>e.hp>0 && (e.windup>0 || e.charge>0);
  const k=Math.max(1,H/(canvas.clientHeight || H));
  ctx.save();
  for(const e of run.enemies){
    if(e.type==='inlawBoss'){
      if(active(e))drawKitchenTell(e,k);
    }else if(e.type!=='raptor' && e.type!=='packRaptor')drawAttackWarning(e);
  }
  for(const e of run.enemies){
    if((e.type==='raptor' || e.type==='packRaptor') && active(e))drawPackTell(e,cam,k);
  }
  ctx.restore();
}

function pairRushLength(e,action){
  const duration=e.charge>0?e.charge:action==='pounce'?bossRules.packCharge:bossRules.chargeTime;
  const length=duration*bossRules.chargeSpeed;
  const end={x:e.x+Math.cos(e.attackAngle)*length,y:e.y+Math.sin(e.attackAngle)*length};
  let fraction=1;
  for(const box of obstacles){
    const hit=coverEntry(e,end,box);
    if(Number.isFinite(hit))fraction=Math.min(fraction,Math.max(0,hit-e.r/length));
  }
  return length*fraction;
}

function drawKitchenTell(e,k){
  const action=e.charge>0?e.rushName:e.intent;
  if(!e.marker || !['pin','swing','dish'].includes(action))return;
  const ink='#ff9675',rim='#391e23';
  ctx.save();
  if(action==='pin'){
    const len=pairRushLength(e,action);
    ctx.translate(e.x,e.y);ctx.rotate(e.attackAngle);
    ctx.fillStyle='#ff84552e';ctx.fillRect(0,-e.r,len,2*e.r);
    for(const side of [-1,1]){
      line(0,side*e.r,len,side*e.r,rim,4*k);
      line(0,side*e.r,len,side*e.r,ink,1.6*k);
    }
    for(let x=e.r;x<len;x+=14*k)line(x,-e.r,x,e.r,ink,1.3*k);
  }else{
    ctx.translate(e.marker.x,e.marker.y);
    ctx.beginPath();ctx.arc(0,0,bossRules.impact,0,TAU);
    ctx.fillStyle='#ff765939';ctx.fill();
    ctx.strokeStyle=rim;ctx.lineWidth=5*k;ctx.stroke();
    ctx.strokeStyle=ink;ctx.lineWidth=2*k;ctx.stroke();
  }
  // A handled casserole dish or rolling pin stays legible with motion disabled.
  if(action==='dish'){
    line(-9*k,0,9*k,0,rim,6*k);
    ctx.fillStyle='#ffb690';ctx.fillRect(-6*k,-3*k,12*k,6*k);
    line(-5*k,-4*k,5*k,-4*k,'#fff0d0',1.6*k);
  }else{
    if(action==='swing')ctx.rotate(e.attackAngle-.65);
    line(-9*k,0,9*k,0,rim,4*k);line(-9*k,0,9*k,0,ink,1.8*k);
    line(-5*k,0,5*k,0,'#ffd1a0',5*k);
  }
  ctx.restore();
}

function drawPackTell(e,cam,k){
  const action=e.charge>0?e.rushName:e.intent;
  const grass='#d6eb9b',dark='#202d25';
  if(action==='call'){
    for(const site of e.flankSites || []){
      const x=clamp(site.x,cam.x+9*k,cam.x+W-9*k),y=clamp(site.y,cam.y+9*k,cam.y+H-9*k);
      const spread=record.career.reducedMotion ? 1 : 1+.15*Math.sin(run.elapsed*23);
      for(const side of [-1,0,1]){
        line(x,y,x+side*6*k*spread,y-(side?5:8)*k,dark,4*k);
        line(x,y,x+side*6*k*spread,y-(side?5:8)*k,grass,1.8*k);
      }
    }
    return;
  }
  if(!['hunt','rustle','pounce'].includes(action))return;
  const len=pairRushLength(e,action);
  ctx.save();ctx.translate(e.x,e.y);ctx.rotate(e.attackAngle);
  ctx.save();ctx.translate(0,-e.r*.72);
  for(const toe of [-1,0,1]){
    const x=(toe===0?7:5)*k,y=toe*4*k;
    line(-2*k,0,x,y,dark,4*k);line(-2*k,0,x,y,grass,1.8*k);
  }
  ctx.restore();
  for(const side of [-1,1]){
    ctx.setLineDash([4*k,4*k]);
    line(0,side*e.r,len,side*e.r,dark,3*k);
    line(0,side*e.r,len,side*e.r,grass,1.3*k);
  }
  ctx.setLineDash([]);
  for(let x=Math.min(e.r,len);x<=len && len>0;x+=20*k){
    roleChevron(x,0,0,4*k,dark,4*k);
    roleChevron(x,0,0,4*k,grass,1.8*k);
  }
  ctx.restore();
}
