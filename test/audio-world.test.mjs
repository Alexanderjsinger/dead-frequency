import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import {createRun} from '../sim/headless.mjs';

function room(wave=1){
  const game=createRun(48291,{wave});
  game.heard=[];
  vm.runInContext("sampleSound=(name,point,options={})=>heard.push({name,...options});",game);
  return {game,read:source=>vm.runInContext(source,game)};
}

test('footsteps require actual movement and skip blocked movement, rolls and teleports',()=>{
  const {game,read}=room();
  read(`run.enemies=[];run.budget=100;run.openingActive=false;
    const p=run.p;
    obstacles=[{x:p.x+p.r+1,y:p.y-60,w:50,h:120}];
    DFSim.setIntent(0,{move:{x:1,y:0}});
    for(let i=0;i<60;i++)step(1/60);`);
  assert.equal(game.heard.length,0);
  read('obstacles=[];for(let i=0;i<40;i++)step(1/60)');
  assert(game.heard.some(event=>event.name==='grass'));
  read(`heard.length=0;DFSim.setIntent(0,{});
    for(let i=0;i<60;i++)step(1/60);
    const from={x:run.p.x,y:run.p.y};
    run.p.x+=200;footstepSound(run.squad[0],from);
    run.squad[0].roll=1;run.p.x-=80;footstepSound(run.squad[0],{x:run.p.x+80,y:run.p.y});`);
  assert.equal(game.heard.filter(event=>['grass','waterSteps','leaves','gravel'].includes(event.name)).length,0);
});

test('steps follow creek water, canopy leaves, dry Harbor ground and safe-room floors',()=>{
  for(const [wave,setup,expected] of [
    [1,'','grass'],[2,'run.p.y=DFRooms.creekCenter(run.p.x)','waterSteps'],
    [3,'','leaves'],[6,'run.p.y=80','waterSteps'],[6,'run.p.y=320','gravel'],
    [2,"run.visit={kind:'merchant'};run.p.y=DFRooms.creekCenter(run.p.x)",'gravel']
  ]){
    const {game,read}=room(wave);
    read(`${setup};footstepSound(run.squad[0],{x:run.p.x-70,y:run.p.y});`);
    assert.equal(game.heard[0]?.name,expected,'W'+wave);
  }
});

test('hound bark and zombie call start once with their actual wind-up',()=>{
  for(const [type,call] of [['dog','hound'],['drifter','zombie']]){
    const {game,read}=room();game.family=type;
    read(`obstacles=[];run.enemies=[];addEnemy(family,run.p.x+25,run.p.y);
      const enemy=run.enemies[0];enemy.cooldown=0;
      if(family==='dog'){
        enemyAttack(enemy,25,0,1/60);enemyAttack(enemy,25,0,1/60);
      }else{
        roleAttack(enemy,run.squad[0],1/60);roleAttack(enemy,run.squad[0],1/60);
      }`);
    assert.equal(game.heard.length,1);
    assert.equal(game.heard[0].name,call);
    assert(game.heard[0].warning>=.4);
  }
});

test('a squirrel pack announces once and a later pack can announce again',()=>{
  const {game,read}=room();
  read("for(let n=0;n<6;n++)addEnemy('swarm',100+n*15,100)");
  assert.equal(game.heard.filter(e=>e.name==='squirrel').length,1);
  read("run.elapsed+=DFAudio.world.packGap;addEnemy('squirrel',150,150)");
  assert.equal(game.heard.filter(e=>e.name==='squirrel').length,2);
});

test('local ambience follows the region and creek proximity and stops refreshing on pause',()=>{
  for(const wave of [1,2,6,11]){
    const {game,read}=room(wave);
    read(`audio={currentTime:3};document.hidden=false;
      mixer={voices:new Set(),stop(){},play:(name,options)=>heard.push({name,...options})};
      if(run.wave===2)run.p.y=DFRooms.creekCenter(run.p.x);
      updateWorldAudio();`);
    const names=game.heard.map(e=>e.name);
    assert.deepEqual(names,wave===2?['creek']:wave===6?['harbor','ship']:[]);
    read("heard.length=0;mode='pause';updateWorldAudio()");
    assert.equal(game.heard.length,0);
  }
});

test('distant barking waits for a quiet interval and holds back near an enemy',()=>{
  const {game,read}=room(1);
  read(`audio={currentTime:1};document.hidden=false;run.enemies=[];
    mixer={voices:new Set(),stop(){},play:name=>heard.push({name})};
    updateWorldAudio();audio.currentTime=47;updateWorldAudio();`);
  assert.deepEqual(game.heard.map(e=>e.name),['distantDog']);
  read("heard.length=0;addEnemy('drifter',run.p.x+50,run.p.y);audio.currentTime=100;updateWorldAudio()");
  assert.equal(game.heard.length,0);
});

test('Toast companion greeting happens once and Last Bark uses the friendly recording',()=>{
  const {game,read}=room();
  read(`run.hero=2;run.squad[0].hero=2;
    run.dog={x:run.p.x,y:run.p.y};run.enemies=[];
    DFOverhaul.act(run,1/60,livingOps());DFOverhaul.act(run,1/60,livingOps());`);
  assert.equal(game.heard.filter(e=>e.name==='friendlyDog').length,1);
  assert(read(`trained=id=>id==='last-bark';run.treeState={};barkRevive(run.squad[0])`));
  assert.equal(game.heard.filter(e=>e.name==='friendlyDog').length,2);
});


test('room-entry cleanup runs before the squirrel pack arrival is played',()=>{
  const {game,read}=room();
  read("run.enemies=[];DFSim.nextWave()");
  assert.equal(game.heard.filter(e=>e.name==='squirrel').length,1);
  assert(read('run.audioFieldReady && run.pendingAudioArrivals.length===0'));
});

test('approaching enemies call before attack range without movement or firing',()=>{
  for(const [family,sound] of [['drifter','zombiePresence'],['dog','houndPresence']]){
    const {game,read}=room();game.family=family;
    read(`obstacles=[];run.enemies=[];run.budget=100;run.openingActive=false;
      addEnemy(family,run.p.x+350,run.p.y);run.enemies[0].speed=0;
      DFSim.setIntent(0,{});step(1/60);`);
    assert.equal(game.heard[0]?.name,sound);
    assert(read('run.enemies[0].windup===0 && run.fightStats.shots===0'));
    read('heard.length=0;for(let n=0;n<90;n++)step(1/60)');
    assert.equal(game.heard.length,0);
  }
});

test('awareness respects range and population limits and keeps the Mime silent',()=>{
  const {game,read}=room();
  read(`obstacles=[];run.enemies=[];
    addEnemy('drifter',run.p.x+DFAudio.presence.range+50,run.p.y);
    addEnemy('mime',run.p.x+80,run.p.y);stepEnemyAwareness();`);
  assert.equal(game.heard.length,0);
  read(`run.enemies=[];for(let n=0;n<6;n++)addEnemy('drifter',run.p.x+120+n*10,run.p.y);
    for(let n=0;n<60;n++){run.elapsed+=1/60;stepEnemyAwareness();}`);
  assert.equal(game.heard.length,1);
  read("run.elapsed+=DFAudio.presence.interval;stepEnemyAwareness()");
  assert.equal(game.heard.length,2);
});
