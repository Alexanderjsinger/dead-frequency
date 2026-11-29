'use strict';

function setupEncounter(e){
  const s=newEncounters[e.type];
  if(!s)return;
  e.actorId=++run.encounterSerial;
  e.attackAngle=e.angle;
  if(e.type==='car'){e.away=s.away;e.cooldown=0;tone(s.sound,s.sound*.75,s.tell,.05,'square');}
  if(e.type==='mime' && e.frenzied && !e.splitChild){
    const side=openRolePoint({x:e.x+e.r*2,y:e.y},e.r)?1:-1;
    addEnemy('mime',e.x+side*e.r*2,e.y,true);
    const twin=run.enemies.at(-1);
    twin.frenzied=true;twin.twinPhase=1;e.twinPhase=0;
  }
}

function approachEncounter(e,angle,speed,dt){
  const from={x:e.x,y:e.y};
  move(e,Math.cos(angle)*speed*dt,Math.sin(angle)*speed*dt);
  if(distance(e,from)<speed*dt*.25){
    const side=angle+e.steer*Math.PI/2;
    move(e,Math.cos(side)*speed*dt,Math.sin(side)*speed*dt);
  }
  crossFieldWire(e,from);
}

function startTell(e,action,time,angle){
  e.intent=action;e.windup=time;e.attackAngle=angle;
  const hz=newEncounters[e.type].sound;
  if(hz)tone(hz,hz*.65,time,.045,e.type==='car'?'square':'triangle');
}
function endAct(e){
  const s=newEncounters[e.type];
  e.intent=null;e.windup=0;e.active=0;e.recovery=s.recover;
}
function mimeWatched(e){
  const s=newEncounters.mime;
  if(e.twinPhase!=null && Math.floor(run.elapsed/s.swap)%2!==e.twinPhase)return false;
  return livingOps().some(op=>Math.cos(Math.atan2(e.y-op.p.y,e.x-op.p.x)-op.p.angle)>=Math.cos(s.aimArc) && clearShot(op.p,e));
}
function phonePoint(e){
  const scale=e.r/16;return {x:e.x+(Math.cos(e.angle)<0?-1:1)*16*scale,y:e.y-10*scale};
}
function phoneExposed(e){
  return e.intent==='stream' || e.liveUntil>run.elapsed;
}
function endStream(e){
  for(const other of run.enemies)if(other.streamOwner===e.actorId)other.streamUntil=0;
  e.liveUntil=0;
}

function resolveEncounter(e,op){
  const s=newEncounters[e.type],a=e.attackAngle;
  switch(e.intent){
  case 'deliver':{
    const speech = !inSim && sound && window.speechSynthesis;
    const voice = speech && speech.getVoices().find(v => v.localService && v.lang.startsWith('en'));
    if (voice && !speech.speaking && !speech.pending) {
      const grunt = new SpeechSynthesisUtterance('Pizza!');
      grunt.voice = voice;
      grunt.volume = .35;
      speech.speak(grunt);
    } else {
      tone(s.sound,s.sound*.6,.14,.04,'sawtooth');
    }
    const count=run.boxes.filter(b=>b.owner===e.actorId).length;
    const reach=Math.min(s.range,distance(e,op.p));
    for(let i=0;i<Math.min(e.frenzied?2:1,s.maxBoxes-count);i++){
      run.boxes.push({killer:threatOwner(e),x:e.x,y:e.y,ox:e.x,oy:e.y,a,reach,side:i?-1:1,age:0,owner:e.actorId,damage:e.damage});
    }
    break;
  }
  case 'unload':{
    const alive=run.enemies.filter(other=>other.hp>0 && other.type==='brawler').length;
    for(let i=0;i<Math.min(s.batch,s.cap-alive);i++){
      const point={x:e.x+(i-1)*e.r,y:e.y+e.r};
      if(openRolePoint(point,enemyStats.brawler.r)){addEnemy('brawler',point.x,point.y);run.enemies.at(-1).passenger=true;run.enemies.at(-1).killer=threatOwner(e);}
    }
    e.nextRam=true;break;
  }
  case 'ram':e.active=s.pass;return;
  case 'stream':
    e.liveUntil=run.elapsed+s.duration;
    for(const other of run.enemies){
      if(other===e || other.hp<=0 || distance(other,e)>s.range)continue;
      other.streamUntil=e.liveUntil;other.streamOwner=e.actorId;
      if(e.frenzied)other.hp=Math.min(other.maxHp,other.hp+other.maxHp*s.heal);
    }
    e.cooldown=s.period-s.tell-s.recover;break;
  case 'wall':{
    const x=e.x+Math.cos(a)*s.wallOffset,y=e.y+Math.sin(a)*s.wallOffset;
    run.mimeWalls.push({x,y,a,time:s.wallLife});break;
  }
  case 'slap':
    if(distance(e,op.p)<=s.reach && clearShot(e,op.p))damagePlayer(e.damage,op,'The Mime slap',e);
    break;
  case 'spray':e.active=s.spray;e.nextPatch=0;return;
  }
  endAct(e);
}

function stepEncounter(e,op,dt){
  const s=newEncounters[e.type],gap=distance(e,op.p),a=Math.atan2(op.p.y-e.y,op.p.x-e.x);
  const boost=e.streamUntil>run.elapsed?newEncounters.influencer.boost:1;
  const speed=e.speed*boost*(e.nagUntil>run.elapsed?bossRules.auraBoost:1);
  if(e.away>0){
    e.away=Math.max(0,e.away-dt);
    if(!e.away){
      // Re-enter through the next clear side of the operator's viewport.
      const bounds=DFOverhaul.bounds(run,W,H);
      const sides=[[1,0],[0,1],[-1,0],[0,-1]];
      const start=e.lapSide||0;
      for(let i=0;i<sides.length;i++){
        const [dx,dy]=sides[(start+i)%sides.length];
        const gate={x:clamp(op.p.x+dx*W/2,40,bounds.w-40),y:clamp(op.p.y+dy*H/2,40,bounds.h-40)};
        if(openRolePoint(gate,e.r) && distance(gate,op.p)>s.ramSpeed*s.pass/2){
          Object.assign(e,gate);e.lapSide=(start+i+1)%sides.length;break;
        }
      }
      e.cooldown=0;
    }
    return;
  }
  if(e.active>0){
    if(e.intent==='ram'){
      approachEncounter(e,e.attackAngle,s.ramSpeed,dt);
      for(const target of livingOps())if(distance(target.p,e)<target.p.r+e.r)damagePlayer(e.damage,target,'Clown Car ram',e);
    }else if(e.intent==='spray'){
      for(const target of livingOps()){
        const dir=Math.atan2(target.p.y-e.y,target.p.x-e.x);
        if(distance(e,target.p)<=s.range && Math.cos(dir-e.attackAngle)>=Math.cos(s.cone) && clearShot(e,target.p))
          damagePlayer(e.damage*dt,target,'The Exterminator flame spray',e,true);
      }
      e.nextPatch-=dt;
      if(e.nextPatch<=0){
        const d=s.range*(1-e.active/s.spray);
        const point={x:e.x+Math.cos(e.attackAngle)*d,y:e.y+Math.sin(e.attackAngle)*d};
        if(clearShot(e,point))run.zones.push({...point,r:s.patchRadius,time:s.patchLife,phase:0,kind:'fire',color:enemySignals.fire,hostile:true,killer:threatOwner(e),ownerId:e.actorId});
        e.nextPatch=s.patchInterval;
      }
    }
    e.active=Math.max(0,e.active-dt);
    if(!e.active){
      if(e.intent==='ram'){e.nextRam=false;e.cruising=s.lap;}
      endAct(e);
    }
    return;
  }
  if(e.windup>0){
    e.windup=Math.max(0,e.windup-dt);
    if(!e.windup)resolveEncounter(e,op);
    return;
  }
  if(e.recovery>0){e.recovery=Math.max(0,e.recovery-dt);return;}
  e.cooldown=Math.max(0,e.cooldown-dt);
  const sight=clearShot(e,op.p);
  if(e.type==='car'){
    if(e.cruising>0){
      const bounds=DFOverhaul.bounds(run,W,H);
      const gate=e.x<bounds.w/2?Math.PI:0;
      approachEncounter(e,gate,speed,dt);
      e.cruising-=dt;
      if(e.cruising<=0){e.cruising=0;e.away=s.away;tone(s.sound,s.sound*.75,s.tell,.05,'square');}
    }else if(gap>s.ramSpeed*s.pass || !sight){
      e.angle=a;approachEncounter(e,a,speed,dt);
    }else startTell(e,e.nextRam?'ram':'unload',e.nextRam?s.tell:s.unload,a);
    return;
  }
  if(e.type==='exterminator'){
    const turn=Math.atan2(Math.sin(a-e.angle),Math.cos(a-e.angle));
    const limit=s.turn*dt*(e.frenzied?s.frenzyTurn:1);
    e.angle+=clamp(turn,-limit,limit);
    if(!e.packGone && !e.cooldown && sight && gap<=s.range && Math.abs(turn)<s.cone)
      startTell(e,'spray',s.tell,e.angle);
    else approachEncounter(e,e.angle,speed,dt);
    return;
  }
  e.angle=a;
  if(e.type==='mime'){
    const watched=mimeWatched(e);
    if(watched!==e.watched)e.gazeUntil=run.elapsed+s.gazeCue;
    e.watched=watched;
    if(gap<=s.reach && sight && !e.cooldown)startTell(e,'slap',s.slapTell,a);
    else if(!e.cooldown && sight && gap<s.range && !run.mimeWalls.length)startTell(e,'wall',s.tell,a);
    else if(!watched)approachEncounter(e,a,speed,dt);
    return;
  }
  if(!e.cooldown && gap<=s.range && sight){
    if(e.type==='pizza' && run.boxes.filter(b=>b.owner===e.actorId).length>=s.maxBoxes)return;
    startTell(e,e.type==='pizza'?'deliver':'stream',s.tell,a);
  }else{
    const heading=!sight || gap>s.hold ? a : e.type==='pizza' ? a+e.steer*Math.PI/2 : a+Math.PI;
    approachEncounter(e,heading,speed,dt);
  }
}

function advanceEncounterObjects(dt){
  const s=newEncounters.pizza;
  run.mimeWalls=run.mimeWalls.filter(w=>(w.time-=dt)>0);
  run.boxes=run.boxes.filter(b=>{
    const old={x:b.x,y:b.y};
    b.age+=dt;
    const t=Math.min(1,b.age/s.flight);
    const along=Math.sin(t*Math.PI)*b.reach,side=Math.sin(t*Math.PI*2)*s.bend*b.side;
    b.x=b.ox+Math.cos(b.a)*along-Math.sin(b.a)*side;
    b.y=b.oy+Math.sin(b.a)*along+Math.cos(b.a)*side;
    const owner=run.enemies.find(e=>e.actorId===b.owner && e.hp>0);
    if(t>.5 && owner){
      const blend=(t-.5)*2;
      b.x+=(owner.x-b.ox)*blend;b.y+=(owner.y-b.oy)*blend;
    }
    if(!clearShot(old,b))return false;
    for(const op of livingOps())if(distance(op.p,b)<op.p.r+s.boxRadius)damagePlayer(b.damage,op,'Pizza Delivery Zombie returning box',b);
    return t<1;
  });
  for(const zone of run.zones.filter(z=>z.hostile && z.kind!=='ember')){
    for(const op of livingOps())if(!op.p.wet && distance(op.p,zone)<zone.r && clearShot(zone,op.p))
      damagePlayer((zone.dps ?? newEncounters.exterminator.stats.damage)*dt,op,zone.source || 'The Exterminator floor fire',zone,true);
  }
}
function encounterBullet(b){
  const s=newEncounters.mime;
  for(const w of run.mimeWalls){
    const dx=b.x-w.x,dy=b.y-w.y;
    if(Math.abs(dx*Math.cos(w.a)+dy*Math.sin(w.a))<=s.wallWidth &&
       Math.abs(-dx*Math.sin(w.a)+dy*Math.cos(w.a))<=s.wallLength/2)return true;
  }
  const index=run.boxes.findIndex(box=>distance(b,box)<=newEncounters.pizza.boxRadius);
  if(index<0)return false;
  const [box]=run.boxes.splice(index,1);
  run.drops.push({x:box.x,y:box.y,heal:true,food:'slice',amount:newEncounters.pizza.slice});
  return true;
}
function primePack(e){
  if(e.packGone)return;
  const s=newEncounters.exterminator;
  e.packGone=true;e.ventUntil=run.elapsed+s.fuse;endAct(e);
  run.fuses.push({killer:threatOwner(e),x:e.x,y:e.y,r:e.r,radius:s.blast,fuse:s.fuse,duration:s.fuse,damage:s.blastDamage,ignite:true,waitForExit:true,source:'The Exterminator backpack'});
}
function encounterHit(e,b){
  if(e.type==='influencer' && phoneExposed(e) && distance(b,phonePoint(e))<=newEncounters.influencer.phoneRadius){
    endStream(e);endAct(e);e.stun=newEncounters.influencer.stun;
    e.cutUntil=run.elapsed+newEncounters.influencer.stun;
  }
  if(e.type==='exterminator' && !e.packGone){
    const rear=Math.cos(Math.atan2(b.dy,b.dx)-e.angle);
    if(rear>=Math.cos(newEncounters.exterminator.rearArc)){primePack(e);return 1;}
    if(rear<0){
      e.armorUntil=run.elapsed+newEncounters.exterminator.armorCue;
      return newEncounters.exterminator.frontTaken;
    }
  }
  return 1;
}
function encounterDefeat(e){
  const drop={x:e.x,y:e.y};
  if(e.type==='exterminator')primePack(e);
  if(e.type==='pizza' && roll()<newEncounters.pizza.pizzaChance)
    run.drops.push({...drop,food:'pizza',heal:true,amount:newEncounters.pizza.pizza});
  if(e.type==='influencer'){
    endStream(e);run.drops.push({...drop,loot:'phone',coins:newEncounters.influencer.phoneCoins});
  }
  if(e.type==='car')run.drops.push({...drop,loot:'noses',coins:newEncounters.car.noses});
}

// Temporary silhouettes use one oversized identifying prop per family.
function drawEncounterBody(e,surface=ctx){
  const stroke=(x1,y1,x2,y2,color,width)=>{
    surface.strokeStyle=color;surface.lineWidth=width;surface.beginPath();
    surface.moveTo(x1,y1);surface.lineTo(x2,y2);surface.stroke();
  };
  const circle=(x,y,r,color)=>{
    surface.fillStyle=color;surface.beginPath();surface.arc(x,y,r,0,TAU);surface.fill();
  };
  const r=e.r;
  surface.save();surface.scale((Math.cos(e.angle)<0?-1:1)*r/16,r/16);
  if(e.type==='car'){
    for(const x of [-16,10])block(surface,x,2,9,11,'#263338','#758589','#192021',2);
    block(surface,-21,-6,42,14,'#9080a2','#c5aeca','#504e68',4);
    block(surface,-10,-17,22,12,'#83c0ba','#d3dfcc','#49606a',2);
    circle(0,-18,7,'#f1d3a4');circle(2,-17,3,'#de9655');
    for(const x of [-16,16])circle(x,1,3,'#f0d79e');
  }else{
    const color=newEncounters[e.type].stats.color;
    block(surface,-8,-3,16,15,color,'#c7c0a4','#4b504c',3);
    block(surface,-7,-16,14,13,e.type==='mime'?'#f3f0e1':'#a5ae90','#d5d2b6','#545c50',2);
    if(e.type==='pizza'){
      block(surface,-14,-18,19,4,'#628578','#a3b8a2','#3c6059',2);
      block(surface,-14,1,19,11,'#ac7147','#dbb27f','#62492d',3);
      block(surface,5,e.windup?-24:-9,22,7,'#cd965d','#f1ce93','#76533a',2);
    }else if(e.type==='influencer'){
      surface.lineWidth=4;surface.strokeStyle=e.windup?enemySignals.attack:'#efe2bd';surface.beginPath();surface.arc(-2,-23,13,0,TAU);surface.stroke();
      stroke(6,4,17,-12,'#a6c5bd',3);block(surface,13,-20,8,13,'#283737','#b3d9cc','#465e58',2);
    }else if(e.type==='mime'){
      for(const y of [0,5,10])stroke(-8,y,8,y,'#323743',3);
      block(surface,-10,-19,17,4,'#39354b','#75697c','#332e3b',1);
      const frozen=e.watched && !e.intent;
      for(const side of [-1,1]){
        const x=frozen?side*17:side*12+8,y=frozen?-20:side*5+2;
        stroke(side*6,-3,x,y,'#343541',5);
        block(surface,x-4,y-4,9,frozen?12:7,'#fff3dc','#fffbea','#a8acac',2);
        if(frozen)stroke(x-6,y+1,x-3,y+5,'#fff3dc',3);
      }
      if(!frozen){stroke(-6,10,-13,16,'#494955',5);stroke(4,10,13,13,'#494955',5);}
    }else{
      block(surface,-10,-18,20,17,'#b0a556','#d9cc87','#695f38',3);
      block(surface,-7,-14,14,6,'#374e50','#7e9792','#26393a',1);
      // The rear cylinder is drawn in world space so north/south flanks also read.
      block(surface,7,-12,7,21,'#536470','#cadae1','#313f49',2);
      stroke(4,2,20,-1,'#beb58d',5);
    }
  }
  surface.restore();
  if(e.type==='exterminator' && !e.packGone){
    const a=e.angle, offset=r*1.03;
    surface.save();surface.translate(-Math.cos(a)*offset,-Math.sin(a)*offset);
    surface.rotate(a);surface.scale(r/16,r/16);
    block(surface,-8,-12,14,24,'#dda740','#ffea94','#805222',3);
    for(const y of [-7,5])block(surface,-9,y,16,3,'#303c40','#5b6561','#20282b',1);
    surface.restore();
  }
}

function drawEncounterTell(e){
  if(e.intent==='stream')return; // The phone and its recipients show who the cast affects.
  const s=newEncounters[e.type], a=e.attackAngle;
  ctx.save();ctx.translate(e.x,e.y);ctx.rotate(a);
  ctx.strokeStyle=e.intent==='wall'?'#d4e5dc':enemySignals.attack;
  ctx.lineWidth=2;ctx.setLineDash([6,5]);
  ctx.beginPath();
  if(e.intent==='ram')for(const y of [-e.r,e.r]){ctx.moveTo(0,y);ctx.lineTo(s.pass*s.ramSpeed,y);}
  else if(e.intent==='spray'){ctx.moveTo(0,0);ctx.arc(0,0,s.range,-s.cone,s.cone);ctx.closePath();}
  else if(e.intent==='wall'){ctx.moveTo(s.wallOffset,-s.wallLength/2);ctx.lineTo(s.wallOffset,s.wallLength/2);}
  else if(e.intent==='deliver'){
    for(const side of e.frenzied?[1,-1]:[1]){
      ctx.moveTo(0,0);ctx.quadraticCurveTo(s.range/2,s.bend*side,s.range,0);
    }
  }
  else ctx.arc(0,0,e.intent==='stream'?s.range:e.r*2,0,TAU);
  if(e.active>0 && e.intent==='spray'){ctx.fillStyle='#ffa84667';ctx.fill();}
  ctx.stroke();ctx.restore();
}

function drawEncounterObjects(){
  for(const w of run.mimeWalls||[]){
    ctx.save();ctx.translate(w.x,w.y);ctx.rotate(w.a);
    const len=newEncounters.mime.wallLength;
    ctx.fillStyle='#bfdfd939';ctx.fillRect(-3,-len/2,6,len);
    line(0,-len/2,0,len/2,'#bde5d7',2);ctx.restore();
  }
  for(const b of run.boxes||[]){
    ctx.save();ctx.translate(b.x,b.y);ctx.rotate(b.age*4);
    block(ctx,-9,-7,18,14,'#c47b39','#ffbf70','#855127',2);
    line(-5,-3,4,2,'#ffda93',2);ctx.restore();
  }
}

// Draw after the flashlight and weather. Limit coaching to the closest relevant
// enemy; every exposed part still gets its own visible marker.
function drawEncounterSignals(cam){
  let label=null, nearest=Infinity;
  const scale=H/(canvas.clientHeight || H);
  ctx.save();
  for(const e of run.enemies){
    if(e.hp<=0)continue;
    if(e.callEntry || e.lure)drawRoleResponse(e,cam,scale);
    if(e.x<cam.x || e.x>cam.x+W || e.y<cam.y || e.y>cam.y+H)continue;
    const phone=e.type==='influencer';
    let ink=phone?'#b2ffeb':'#ffe293';
    let message='';
    if(e.type==='brawler'){
      ink='#ffce76';
      if(e.intent==='honk')message='LURING HORDE';
      else if(e.gatherUntil>run.elapsed)message='HORDE DRAWN IN';
    }else if(e.type==='screamer'){
      ink='#fbacd0';
      if(e.intent==='call')message='INTERRUPT CALL';
      else if(e.silencedUntil>run.elapsed)message='CALL CUT';
      else if(e.answeredUntil>run.elapsed)message='BACKUP INBOUND';
    }else if(e.type==='mime'){
      ink='#ecede2';
      if(!e.intent && !e.recovery && !e.stun && e.gazeUntil>run.elapsed)message=e.watched?'WATCHED · FROZEN':'UNWATCHED · CREEPING';
    }else if(phone && e.cutUntil>run.elapsed)message='STREAM CUT';
    else if(phone && phoneExposed(e)){
      const p=phonePoint(e);
      if(e.liveUntil>run.elapsed){
        for(const ally of run.enemies){
          if(ally.streamOwner!==e.actorId || !(ally.streamUntil>run.elapsed) || ally.hp<=0)continue;
          const end={x:ally.x,y:ally.y-ally.r};
          line(p.x,p.y,end.x,end.y,'#6be6c4a8',2*scale);
          const t=record.career.reducedMotion ? .65 : (run.elapsed*1.6)%1;
          dot(p.x+(end.x-p.x)*t,p.y+(end.y-p.y)*t,2*scale,ink);
        }
      }
      ctx.fillStyle='#152c30';ctx.strokeStyle=ink;ctx.lineWidth=2*scale;
      const w=Math.max(13,6*scale),h=w*1.5;
      ctx.fillRect(p.x-w/2,p.y-h/2,w,h);ctx.strokeRect(p.x-w/2,p.y-h/2,w,h);
      dot(p.x,p.y,1.5*scale,ink);
      message=e.liveUntil>run.elapsed?'CUT THE FEED':'SHOOT PHONE';
    }else if(e.type==='exterminator'){
      const rearX=e.x-Math.cos(e.angle)*e.r, rearY=e.y-Math.sin(e.angle)*e.r;
      if(e.ventUntil>run.elapsed){
        for(const side of [-1,0,1])line(rearX+side*4,rearY,rearX+side*12,rearY-17,ink,2*scale);
        message='TANK RUPTURED';
      }else if(!e.packGone && (e.intent==='spray' || e.armorUntil>run.elapsed)){
        ctx.save();ctx.translate(rearX,rearY);ctx.rotate(e.angle);
        ctx.strokeStyle=ink;ctx.lineWidth=2.2*scale;ctx.beginPath();
        ctx.moveTo(-4,-9);ctx.lineTo(-12,0);ctx.lineTo(-4,9);ctx.stroke();ctx.restore();
        message=e.armorUntil>run.elapsed?'ARMORED · FLANK':'HIT REAR TANK';
      }
    }
    if(!message)continue;
    const gap=distance(run.p,e);
    if(gap<nearest){label={e,message,ink,scale};nearest=gap;}
  }
  if(label){
    const {e,message,ink,scale}=label;
    drawSignalLabel(cam,e,message,ink,scale);
  }
  ctx.restore();
}

function drawSignalLabel(cam,e,message,ink,scale){
  if(attackPressure())return;
  ctx.font='bold '+Math.max(13,10*scale)+'px monospace';ctx.textAlign='center';ctx.textBaseline='top';
  const w=ctx.measureText(message).width+8*scale;
  const x=clamp(e.x,cam.x+w/2,cam.x+(cam.viewWidth || W)-w/2);
  const above=e.y-e.r*3.1-25-14*scale;
  const y=above>=cam.y ? above : e.y+e.r+4*scale;
  ctx.fillStyle='#10171bed';ctx.fillRect(x-w/2,y,w,14*scale);
  ctx.fillStyle=ink;ctx.fillText(message,x,y+scale);
}
