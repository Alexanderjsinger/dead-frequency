'use strict';

let mixer;
let audioSerial=0;
let audioRunSerial=0;
const audioStream=String(Date.now());
const recentAudio=[];
let receivedAudioStream=null,receivedAudioId=0;

function audioListener(){
  const op=DFNet.role==='guest' ? run?.squad[1] : run?.squad[0];
  return op?.p;
}

function sampleSound(name,point,options={}){
  if(!DFAudio.samples[name])return;
  const payload={kind:'sample',name,...options,point:point && {x:point.x,y:point.y}};
  if(inSim)emit('sound',payload);
  else deliverSound(payload);
}

function stopWeaponLoop(op){
  if(!op.audioFiring)return;
  op.audioFiring=false;
  const payload={kind:'stop',key:'weapon-'+op.slot};
  if(inSim)emit('sound',payload);
  else deliverSound(payload);
}

function deliverSound(data){
  if(DFNet.role==='host' && data.menu){
    const event={...data,id:++audioSerial,at:run?.elapsed || 0};
    DFNet.send({t:'phase',audioOnly:true,audioStream,sounds:[event],elapsed:event.at});
  }else if(DFNet.role==='host' && mode==='play'){
    recentAudio.push({...data,id:++audioSerial,at:run.elapsed});
    if(recentAudio.length>DFAudio.eventLimit)recentAudio.shift();
  }
  renderSound(data);
}

function renderSound(data){
  if(!sound || !mixer || document.hidden)return;
  if(data.kind==='stop'){mixer.stopKey(data.key);return;}
  if(data.kind==='tone'){
    mixer.tone(data.from,data.to,data.duration,data.volume,data.type);
    return;
  }
  const wasLoaded=samples.has(data.name);
  mixer.play(data.name,data,audioListener());
  if(!wasLoaded && mode==='play')mixer.tone(120,55,.09,.025);
}

function receiveSounds(packet,allowMenu=false){
  if(!packet.audioStream || !packet.sounds)return;
  if(packet.audioStream!==receivedAudioStream){
    receivedAudioStream=packet.audioStream;receivedAudioId=0;
  }
  for(const event of packet.sounds){
    if(event.id<=receivedAudioId)continue;
    receivedAudioId=event.id;
    if(packet.elapsed-event.at<=DFAudio.eventAge && (mode==='play' || allowMenu))renderSound(event);
  }
}

function weaponShotSound(op,weapon){
  const spec=DFAudio.weapons[run.weapon] || DFAudio.fallback;
  const quiet=weapon.trait?.quiet;
  op.audioFiring=spec.shot==='minigun';
  sampleSound(spec.shot,op.p,{
    gain:(spec.gain??1)*(quiet ? .35:1),
    duration:spec.duration,rate:spec.rate,
    key:spec.shot==='minigun' ? 'weapon-'+op.slot : undefined
  });
  if(spec.casing && !weapon.impact && !weapon.throw){
    sampleSound('casing',op.p,{delay:DFAudio.casingDelay,gain:quiet ? .4:1});
  }
}

function weaponReloadSound(op){
  const spec=DFAudio.weapons[run.weapon] || DFAudio.fallback;
  stopWeaponLoop(op);
  sampleSound(spec.reload,op.p,{duration:Math.min(.7,op.reload),key:'reload-'+op.slot});
  if(spec.reloadCasing){
    sampleSound('casing',op.p,{delay:DFAudio.reloadCasingDelay,duration:DFAudio.reloadCasingLength});
    sampleSound('revolverCock',op.p,{delay:Math.max(0,op.reload-.18),duration:.18,key:'cock-'+op.slot});
  }
}


function startAudioPractice(){
  const name=run.practiceParams?.get('audio');
  if(!DFAudio.weapons[name] || !weapons[name])return;
  run.owned.add(name);
  run.loadout[gunRole(name)]=name;
  run.reserve=300;
  equipWeapon(name);
}


function rewardSound(name,options={}){
  sampleSound(name,null,{carry:true,menu:mode!=='play',...options});
}

function bossClearRewardSound(){
  if(!DFWaves.wave(run.wave).boss || !run.bossStarted || run.audioBossClearWave===run.wave ||
    run.enemies.some(enemy=>enemy.hp>0 && bosses.includes(enemy.type)))return;
  run.audioBossClearWave=run.wave;
  rewardSound('victory',{menu:true});
}
