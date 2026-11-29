'use strict';

function rollHead(enemy, angle) {
  if (enemy.headGone) return;
  enemy.headGone=true;
  const {fuse,radius,damage}=enemy.deathBlast;
  run.fuses.push({killer:threatOwner(enemy),x:enemy.x,y:enemy.y,r:enemy.r,angle,rolling:true,fuse,duration:fuse,
    radius,damage,waitForExit:true,source:'Pumpkin Head blast'});
}

function breakStrongArm(enemy){
  if(enemy.armsLost===2)return;
  enemy.armsLost=(enemy.armsLost||0)+1;
  enemy.damage*=fieldRules.damagedArmPower;
  if(enemy.armsLost===2 && (enemy.windup || enemy.charge)){
    enemy.windup=0;endCharge(enemy);
  }
  sampleSound('casing',enemy,{duration:.15,gain:.5});
  combatCue('block',enemy,enemy.angle);
}

function roleBulletDamage(enemy,bullet) {
  if (enemy.type==='pumpkin' && !enemy.headGone && ++enemy.headHits>=roleRules.pumpkinHits)
    rollHead(enemy,Math.atan2(bullet.dy,bullet.dx));
  if(enemy.type==='heavy' && (enemy.armsLost||0)<2){
    enemy.armHits=(enemy.armHits||0)+bullet.damage;
    while(enemy.armHits>=fieldRules.armBreakDamage && (enemy.armsLost||0)<2){
      enemy.armHits-=fieldRules.armBreakDamage;
      breakStrongArm(enemy);
    }
  }
  if (!enemy.plates){
    if(enemy.type!=='warden' || enemy.helmetGone)return 1;
    enemy.helmetHits=(enemy.helmetHits||0)+bullet.damage;
    if(enemy.helmetHits>=fieldRules.helmetBreakDamage){
      enemy.helmetGone=true;
      sampleSound('casing',enemy,{duration:.15,gain:.5});
      combatCue('block',enemy,enemy.angle);
    }
    return bullet.pierce || bullet.ignoresShield ? 1 : fieldRules.helmetTaken;
  }
  const reduction=(1-roleRules.plateDamage)*enemy.plates/roleRules.plateCount;
  enemy.chipped+=bullet.damage;
  while (enemy.plates && enemy.chipped>=roleRules.plateChip) {
    enemy.plates--;enemy.chipped-=roleRules.plateChip;
    sampleSound('casing',enemy,{duration:.15,gain:.5});
    fieldCue('plate',enemy,enemy.plates?'PLATE OFF · '+enemy.plates+' LEFT':'LAST PLATE OFF');
  }
  return bullet.pierce || bullet.ignoresShield ? 1 : 1-reduction;
}

function roleBlast(enemy,damage) {
  if(enemy.type==='ram' && enemy.bossPhase===2){
    enemy.stun=bossRules.stagger;enemy.windup=enemy.charge=0;enemy.intent=null;
    enemy.recovery=bossRules.recovery;
  }
  if (enemy.type==='guard' && !enemy.shieldGone && damage>=roleRules.shieldBreakDamage) {
    enemy.shieldGone=true;
    sampleSound('casing',enemy,{duration:.15,gain:.5});
    combatCue('block',enemy,enemy.angle);
  }
}

function openRolePoint(point,r) {
  const bounds=DFOverhaul.bounds(run,W,H);
  return point.x>=r && point.y>=r && point.x<=bounds.w-r && point.y<=bounds.h-r &&
    !obstacles.some(box=>overlaps(point.x,point.y,r,box));
}

function roleAttack(enemy,op,dt) {
  const spec=enemyRoles[enemy.type], p=op.p;
  enemy.cooldown=Math.max(0,enemy.cooldown-dt);
  if (enemy.recovery>0) {enemy.recovery=Math.max(0,enemy.recovery-dt);return;}
  if (enemy.windup>0) {
    enemy.windup=Math.max(0,enemy.windup-dt);
    if (enemy.windup) return;
    resolveRoleAction(enemy,op,spec);
    return;
  }
  if (enemy.cooldown || !clearShot(enemy,p)) return;
  const gap=distance(enemy,p);
  let action=spec.action,tell=spec.tell,range=spec.range;
  if(action==='honk' && gap<spec.swingRange) {
    action='swing';tell=spec.swingTell;range=spec.swingRange;
  } else if(action==='honk' && run.elapsed<(enemy.nextHonk || 0)) return;
  if (gap>range) return;
  let target={x:p.x,y:p.y};
  if(action==='blink'){
    target={x:p.x-Math.cos(p.angle)*roleRules.blinkBehind,y:p.y-Math.sin(p.angle)*roleRules.blinkBehind};
    if(!openRolePoint(target,enemy.r) || !clearShot(p,target)) return;
  }
  enemy.intent=action;enemy.marker=target;enemy.windup=tell;
  enemy.attackAngle=Math.atan2(p.y-enemy.y,p.x-enemy.x);
  enemyWarningSound(enemy,tell);
  const hz=roleRules.signalHz[action];
  tone(hz,hz/2,tell,.035,action==='blink' ? 'sawtooth' : action==='honk' ? 'square' : 'triangle');
}

function resolveRoleAction(e,op,spec) {
  const action=e.intent,p=op.p;
  e.intent=null;e.recovery=spec.recover;
  if(action==='call'){
    // Draw reinforcements from the remaining room budget; the call cannot farm kills.
    const budget=run.practiceParams?.get('role')==='screamer' ? 'callStock' : 'budget';
    for(let i=0;i<roleRules.callCount && run[budget]>=DFWaves.cost.drifter && run.enemies.length<run.maxAlive;i++)
      if (directorSpawn('drifter',true)){
        run[budget]-=DFWaves.cost.drifter;
        const arrival=run.enemies.at(-1);
        arrival.callEntry={x:arrival.x,y:arrival.y,until:run.elapsed+roleRules.callCue};
        e.answeredUntil=arrival.callEntry.until;
      }
  } else if(action==='honk'){
    e.nextHonk=run.elapsed+roleRules.honkInterval;
    for(const other of run.enemies){
      if(other===e || other.hp<=0 || bosses.includes(other.type) || guests.includes(other.type) || distance(e,other)>roleRules.lureRadius) continue;
      if(!newEncounters[other.type] && !huntContacts[other.type])e.gatherUntil=run.elapsed+roleRules.lureSeconds;
      other.lure={x:e.x,y:e.y,until:run.elapsed+roleRules.lureSeconds};
    }
  } else if(action==='blink'){
    if(!e.marker || !openRolePoint(e.marker,e.r)) return;
    Object.assign(e,e.marker);
    e.intent='bite';e.windup=spec.biteTell;e.recovery=0;
    e.attackAngle=Math.atan2(p.y-e.y,p.x-e.x);
  } else if(action==='slam'){
    if(openRolePoint(e.marker,e.r) && clearShot(e,e.marker)) Object.assign(e,e.marker);
    for(const target of livingOps()) if(distance(e,target.p)<=spec.radius && clearShot(e,target.p))
      damagePlayer(e.damage,target,'Office Heavy slam',e);
  } else {
    const reach=action==='bite' && spec.biteRange ? spec.biteRange : spec.swingReach || spec.range;
    if(distance(e,p)>reach || !clearShot(e,p)) return;
    if(action==='swing' && Math.cos(Math.atan2(p.y-e.y,p.x-e.x)-e.attackAngle)<=(spec.swingArc ?? 0)) return;
    const before=p.hp+run.armor;
    damagePlayer(e.damage,op,spec.name+' '+action,e);
    if(e.type==='shade') e.hp=Math.min(e.maxHp,e.hp+Math.max(0,before-p.hp-run.armor)*roleRules.biteHeal);
  }
}

function leaveCreep(e){
  if(e.lastCreep && distance(e,e.lastCreep)<roleRules.creepSpacing) return;
  e.lastCreep={x:e.x,y:e.y};
  run.creep.push({killer:threatOwner(e),...e.lastCreep,age:0});
}

function stepCreep(dt){
  if(!run.creep?.length) return;
  for(const pool of run.creep){
    pool.age+=dt;
    if(pool.age<roleRules.puffArm || pool.age>=roleRules.creepLife) continue;
    for(const op of livingOps()) if(distance(pool,op.p)<roleRules.creepRadius && clearShot(pool,op.p))
      damagePlayer(roleRules.creepDamage,op,'Bloater slime',pool);
  }
  run.creep=run.creep.filter(pool=>pool.age<roleRules.creepLife);
}

function startRolePractice(id){
  if(!Object.hasOwn(enemyRoles,id) && !Object.hasOwn(huntContacts,id)) return;
  run.enemies=[];run.guaranteed=[];run.budget=0;run.bossStarted=true;
  const p=run.p;
  const pack=id==='swarm' ? roleRules.swarmPack : id==='drifter' ? roleRules.walkers : [1,1];
  const total=pack[0]+Math.floor(roll()*(pack[1]-pack[0]+1));
  const anchor=[0,Math.PI,-Math.PI/2,Math.PI/2].map(angle=>({
    x:p.x+Math.cos(angle)*roleRules.labDistance,y:p.y+Math.sin(angle)*roleRules.labDistance
  })).find(point=>openRolePoint(point,enemyStats[id].r) && clearShot(point,p)) || entryPoint(enemyStats[id].r);
  function spawn(type,i){
    const pos={x:anchor.x+(i%3-1)*roleRules.labSpacing,y:anchor.y+Math.floor(i/3)*roleRules.labSpacing};
    if(id==='brawler' && type==='drifter'){
      // Enter from opposite sides so the practice room shows the change of course.
      const side=i%2?1:-1;
      pos.x=anchor.x+(anchor.y===p.y?0:side)*roleRules.labSpacing*3;
      pos.y=anchor.y+(anchor.y===p.y?side:0)*roleRules.labSpacing*3;
    }
    const point=openRolePoint(pos,enemyStats[type].r) && distance(pos,p)>roleRules.labDistance-roleRules.labSpacing*2 ? pos : anchor;
    addEnemy(type,point.x,point.y);
  }
  for(let i=0;i<total;i++) spawn(id,i);
  if(['brawler','bloater','influencer'].includes(id)) for(let i=0;i<roleRules.labFodder;i++) spawn('drifter',total+i);
  run.callStock=roleRules.callCount;
}

function drawRoleGround(){
  for(const pool of run.creep || []){
    ctx.save();
    ctx.translate(pool.x,pool.y);
    ctx.scale(1,.8);
    ctx.globalAlpha=Math.min(1,(roleRules.creepLife-pool.age)/roleRules.puffArm);
    if(pool.age<roleRules.puffArm){
      ctx.strokeStyle='#a4bc73';ctx.setLineDash([3,4]);
      ctx.beginPath();ctx.arc(0,0,roleRules.creepRadius,0,TAU);ctx.stroke();
    } else dot(0,0,roleRules.creepRadius,'#79994777');
    dot(-6,4,4,'#c5df75');
    dot(8,-5,2,'#d7e9a4');
    ctx.restore();
  }
}

function drawRoleTell(e){
  const spec=enemyRoles[e.type];
  if(e.intent==='call' || e.intent==='honk'){
    const k=H/(canvas.clientHeight || H), horn=e.intent==='honk';
    const radius=e.r*(horn?2.4:2);
    ctx.save();ctx.translate(e.x,e.y-e.r*.6);
    for(const side of [-1,1]){
      for(const step of [0,1]){
        const x=side*(radius+step*7);
        if(horn)roleChevron(x,0,side<0?0:Math.PI,4*k,'#ffce76',2*k);
        else{
          ctx.beginPath();ctx.strokeStyle=enemySignals.attack;ctx.lineWidth=2*k;
          const a=side<0?Math.PI:0;
          ctx.arc(0,0,radius+step*10,a-.6,a+.6);ctx.stroke();
        }
      }
    }
    ctx.restore();return;
  }
  const landing=e.intent==='slam' || e.intent==='blink';
  const point=landing && e.marker ? e.marker : e;
  const radius=e.intent==='slam' ? spec.radius : e.intent==='blink' ? e.r*2 :
    e.intent==='swing' ? spec.swingReach || spec.range : e.intent==='bite' ? spec.biteRange || spec.range : e.r*3;
  ctx.save();
  ctx.strokeStyle=enemySignals.attack;ctx.lineWidth=2;
  ctx.setLineDash(landing?[5,3]:[]);
  ctx.beginPath();ctx.arc(point.x,point.y,radius,0,TAU);ctx.stroke();
  if(landing) line(e.x,e.y,point.x,point.y,enemySignals.attack,1);
  if(e.intent==='blink'){
    for(const side of [-1,1]) dot(point.x+side*e.r*.6,point.y,e.r*.65,'#bac4d68c');
  }
  ctx.restore();
}

function drawRoleDetails(e){
  const r=e.r;
  ctx.save();
  if(e.type==='brawler' && e.intent==='honk'){
    ctx.scale(Math.cos(e.angle)<0?-1:1,1);
    block(ctx,0,-r*.6,r*.95,r*.35,'#c17b35','#ffdc82','#503324',2);
    ctx.fillStyle='#ffce76';ctx.beginPath();ctx.moveTo(r*.6,-r*.43);ctx.lineTo(r*1.65,-r*1.1);ctx.lineTo(r*1.65,r*.2);ctx.fill();
  }else if(e.type==='dog'){
    ctx.scale(Math.cos(e.angle)<0?-1:1,1);
    ctx.scale(1,e.windup > 0 ? .72 : 1);
    ctx.beginPath();ctx.moveTo(-r,0);ctx.lineTo(-2*r,-r);ctx.lineTo(-r,r*.42);ctx.fillStyle='#927655';ctx.fill();
    block(ctx,-r,-r*.48,2*r,r,'#76624c','#ad9370','#423b32',3);
    for(const x of [-r*.8,r*.65]) line(x,r*.3,x+r*.2,r,'#b6a485',3);
    block(ctx,r*.4,-r,r,r*.85,'#988971','#ccb793','#493e35',2);
    line(r,-r*.45,r*1.75,-r*.45,'#c1ad84',4);
    ctx.beginPath();ctx.moveTo(r*.55,-r*.92);ctx.lineTo(r*.5,-r*1.6);ctx.lineTo(r,-r);ctx.fill();
  } else if(e.type==='office'){
    block(ctx,-r,-r*.25,r*2,r*1.1,'#b1b9af','#d7d8c9','#515752',3);
    line(0,-r*.22,r*.12,r*.52,'#3e5066',5);
    for(const x of [-r*.36,r*.11]) ctx.strokeRect(x,-r*.7,r*.3,r*.18);
  } else if(e.type==='screamer'){
    for(const s of [-1,1]){
      line(s*r*.6,-r*.1,s*r*1.25,-r*.8,'#8b977a',5);
      line(s*r*1.25,-r*.8,s*r*1.12,-r*1.8,'#cad4a8',4);
    }
    dot(0,-r*.25,r*.26,'#171820');
  } else if(e.type==='warden'){
    if(!e.helmetGone)block(ctx,-r*.52,-r*1.18,r*1.04,r*.32,'#7a8990','#c3d2ce','#45545b',2);
    if(e.plates<roleRules.plateCount){
      block(ctx,-r*.86,-r*.49,r*1.72,r*.86,'#724b37','#c38c61','#322e2b',2);
      for(let i=e.plates;i<roleRules.plateCount;i++){
        const x=(i-1.5)*r*.5;line(x,-r*.22,x+r*.27,r*.03,'#f2c48c',3);
      }
    }
    for(let i=0;i<(e.plates||0);i++) block(ctx,(i-1.5)*r*.5,-r*.42,r*.44,r*.65,'#8798a1','#c6d3d1','#35434a',2);
  } else if(e.type==='bloater'){
    dot(0,r*.12,r*.7,'#788f4f');dot(-r*.27,r*.04,r*.16,'#c1cd7d');
  } else if(e.type==='pumpkin'){
    if(!e.headGone) line(0,-r*1.72,r*.35,-r*2,e.windup?enemySignals.attack:'#f6ce64',3);
    else block(ctx,-r*.65,-r,r*1.3,r*.9,'#475143','#5e6758','#30392e',2);
  } else if(e.type==='cleaver' && e.recovery>0){
    line(r*.65,0,r*1.25,r*1.25,'#d6d9cf',4);
    line(r*.81,r*1.27,r*1.55,r*1.27,'#9d896f',2);
  } else if(e.type==='heavy' && e.windup){
    block(ctx,r*.1,-r,r*1.05,r*.75,'#8b8468','#bdad86','#524b40',2);
  }
  ctx.restore();
}


function roleChevron(x,y,angle,size,color,width){
  ctx.save();ctx.translate(x,y);ctx.rotate(angle);
  ctx.beginPath();ctx.moveTo(-size,-size);ctx.lineTo(0,0);ctx.lineTo(-size,size);
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();ctx.restore();
}

function drawRoleResponse(e,cam,k){
  if(e.lure?.until>run.elapsed && !newEncounters[e.type] && !huntContacts[e.type] && !e.windup && !e.charge && !e.recovery && !e.stun){
    const a=Math.atan2(e.lure.y-e.y,e.lure.x-e.x);
    roleChevron(e.x+Math.cos(a)*(e.r+3*k),e.y+Math.sin(a)*(e.r+3*k),a,4*k,'#ffce76',2*k);
  }
  const entry=e.callEntry;
  if(entry?.until>run.elapsed){
    const x=clamp(entry.x,cam.x+9*k,cam.x+W-9*k),y=clamp(entry.y,cam.y+9*k,cam.y+H-9*k);
    const a=Math.atan2(entry.y-run.p.y,entry.x-run.p.x);
    roleChevron(x,y,a,5*k,'#fbacd0',2*k);
    roleChevron(x-6*k*Math.cos(a),y-6*k*Math.sin(a),a,5*k,'#fbacd0',2*k);
  }
}
