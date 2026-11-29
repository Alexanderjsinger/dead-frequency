'use strict';

let worldAudioRun;
let quietSince=0;
let lastDistantBark=0;
let activeAmbience=new Set();

function footstepSound(op,from){
  const travelled=distance(from,op.p);
  if(op.roll || travelled>DFAudio.footsteps.maxMove){op.audioStepDistance=0;return;}
  if(!travelled)return;
  op.audioStepDistance=(op.audioStepDistance||0)+travelled;
  if(op.audioStepDistance<DFAudio.footsteps.stride)return;
  op.audioStepDistance%=DFAudio.footsteps.stride;
  const surface=run.visit ? 'gravel' : terrainSlowAt(op.p)<1 ? 'waterSteps' :
    jungleRoom()?.footsteps || DFAudio.surfaces[run.region.name];
  const offsets=DFAudio.footsteps.offsets[surface];
  if(!offsets)return;
  const count=op.audioSteps||0;
  op.audioSteps=count+1;
  sampleSound(surface,op.p,{offset:offsets[count%offsets.length]});
}

function stepEnemyAwareness(force=false){
  if(!run || mode!=='play' || run.visit || run.exit)return;
  const rules=DFAudio.presence;
  if(!force && run.elapsed<(run.nextCreatureCall||0))return;
  const listeners=livingOps();
  const candidates=run.enemies.filter(enemy=>enemy.hp>0 && rules.families[enemy.type] &&
    (force || run.elapsed>=(enemy.audioPresenceAt||0)));
  let closest=null,nearest=rules.range;
  for(const enemy of candidates){
    const gap=Math.min(...listeners.map(op=>distance(op.p,enemy)));
    if(gap<nearest){closest=enemy;nearest=gap;}
  }
  if(!closest)return;
  const offsets=DFAudio.world.zombieOffsets;
  const index=closest.audioPresenceCalls||0;
  closest.audioPresenceCalls=index+1;
  closest.audioPresenceAt=run.elapsed+rules.perEnemy;
  run.nextCreatureCall=run.elapsed+rules.interval;
  sampleSound(rules.families[closest.type],closest,{
    offset:closest.type==='dog' ? 0:offsets[index%offsets.length],rate:rules.rate
  });
}

function enemyWarningSound(enemy,tell){
  if(enemy.type==='dog'){
    sampleSound('hound',enemy,{warning:tell});
  }else if(enemyRoles[enemy.type]?.action==='swing' || enemy.type==='heavy' || enemy.type==='cleaver'){
    const offsets=DFAudio.world.zombieOffsets;
    const index=enemy.audioCalls||0;
    enemy.audioCalls=index+1;
    sampleSound('zombie',enemy,{offset:offsets[index%offsets.length],warning:tell});
  }
}

function enemyArrivalSound(enemy){
  if(!['swarm','squirrel'].includes(enemy.type))return;
  if(run.elapsed<(run.squirrelSoundAt??-Infinity))return;
  run.squirrelSoundAt=run.elapsed+DFAudio.world.packGap;
  if(run.audioFieldReady)sampleSound('squirrel',enemy);
  else (run.pendingAudioArrivals??=[]).push({x:enemy.x,y:enemy.y});
}

function flushAudioArrivals(){
  run.audioFieldReady=true;
  for(const point of run.pendingAudioArrivals || [])sampleSound('squirrel',point);
  run.pendingAudioArrivals=[];
}

function updateWorldAudio(){
  if(!mixer)return;
  const now=audio.currentTime;
  if(worldAudioRun!==run){
    worldAudioRun=run;quietSince=now;
    lastDistantBark=now-DFAudio.world.barkGap+DFAudio.world.firstBarkDelay;
  }
  const listener=audioListener();
  const desired=new Map();
  const outside=mode==='play' && !run?.visit && sound && !document.hidden && listener?.hp>0;
  if(outside){
    if(run.region.name==='Harbor'){
      desired.set('harbor',1);
      desired.set('ship',Math.max(0,Math.sin(now*Math.PI*2/DFAudio.world.shipCycle)));
    }else if(run.region.name==='Jungle'){
      const point=creekPointAt(listener);
      if(point)desired.set('creek',Math.max(0,1-distance(listener,point)/DFAudio.world.creekReach));
    }
    const threatened=run.enemies.some(enemy=>enemy.hp>0 && distance(listener,enemy)<DFAudio.world.nearThreat);
    if(threatened || run.region.name!=='Jungle')quietSince=now;
    if(now-quietSince>=DFAudio.world.quietSeconds && now-lastDistantBark>=DFAudio.world.barkGap){
      if(mixer.play('distantDog',{},listener))lastDistantBark=now;
    }
  }else quietSince=now;
  for(const name of activeAmbience){
    if((desired.get(name)||0)>.01)continue;
    for(const voice of mixer.voices)if(voice.key==='ambient-'+name)mixer.stop(voice,DFAudio.world.fade);
  }
  activeAmbience=new Set();
  for(const [name,gain] of desired){
    if(gain<=.01)continue;
    mixer.play(name,{key:'ambient-'+name,gain},listener);
    activeAmbience.add(name);
  }
}
