import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import vm from 'node:vm';
import {createRun} from '../sim/headless.mjs';

class Param {
  value=1;
  setValueAtTime(value){this.value=value;}
  linearRampToValueAtTime(value){this.value=value;}
  exponentialRampToValueAtTime(value){this.value=value;}
  setTargetAtTime(value){this.value=value;}
  cancelScheduledValues(){}
}
class Node {
  gain=new Param();
  pan=new Param();
  frequency=new Param();
  playbackRate=new Param();
  connect(){}
  disconnect(){}
  start(...args){this.started=args;}
  stop(...args){this.stopped=args;}
}
function fixture(){
  const sandbox={};
  vm.createContext(sandbox);
  for(const name of ['data/audio.js','audio-mixer.js'])
    vm.runInContext(fs.readFileSync(new URL('../dist/'+name,import.meta.url),'utf8'),sandbox);
  const context={
    currentTime:1,state:'running',destination:{},
    createGain:()=>new Node(),createDynamicsCompressor:()=>new Node(),
    createStereoPanner:()=>new Node(),createBufferSource:()=>new Node(),createOscillator:()=>new Node()
  };
  const buffers=new Map(Object.keys(sandbox.DFAudio.samples).map(name=>[name,{duration:12}]));
  return {mix:new sandbox.DFAudioMixer(context,sandbox.DFAudio,buffers),context,config:sandbox.DFAudio,sandbox};
}

test('mixer limits chains, deduplicates sustained fire and stops on release or mute',()=>{
  const {mix,context}=fixture();
  assert(mix.play('fuel'));assert.equal(mix.play('fuel'),false);
  assert(mix.play('minigun',{key:'weapon-0'}));
  assert(mix.play('minigun',{key:'weapon-0'}));
  assert.equal([...mix.voices].filter(v=>v.name==='minigun').length,1);
  context.currentTime+=.3;mix.update();
  assert.equal([...mix.voices].some(v=>v.name==='minigun'),false);
  mix.setEnabled(false);
  assert.equal(mix.voices.size,0);
  assert.equal(mix.master.gain.value,0);
  assert.equal(mix.play('shot'),false);
});

test('mixer ducks other groups for warnings and restores them, with spatial attenuation',()=>{
  const {mix,context,config}=fixture();
  mix.tone(150,75,.6,.04,'square');
  assert.equal(mix.groups.weapons.gain.value,config.groups.weapons*config.duck.gain);
  context.currentTime+=1;mix.update();
  assert.equal(mix.groups.weapons.gain.value,config.groups.weapons);
  assert.equal(mix.spatial({x:500,y:0},{x:0,y:0}).pan,1);
  assert.equal(mix.spatial({x:1101,y:0},{x:0,y:0}).volume,0);
});

test('muting cancels scheduled casings and reloads as well as playing sources',()=>{
  const {mix}=fixture();
  mix.play('casing',{delay:.2});
  mix.play('revolverReload',{duration:.7});
  mix.play('revolverCock',{delay:.9});
  const sources=[...mix.voices].map(v=>v.source);
  mix.setEnabled(false);
  assert(sources.every(source=>source.stopped));
});

test('discharge, reload and resolved props choose their specific samples',()=>{
  const game=createRun(48291,{wave:3});
  game.captured=[];
  vm.runInContext(`sampleSound=(name,point,options={})=>{if(name)captured.push({name,...options})};`,game);
  for(const [weapon,sample,casing] of [
    ['Service pistol','shot',true],['Rivet SMG','shot',true],['Widow revolver','heavyShot',false],
    ['Quill crossbow','arrow',false],['Breach shotgun','heavyShot',true],
    ['Scout rifle','rifle',true],['Grenade launcher','launcher',false],['Litany minigun','minigun',true]
  ]){
    game.testWeapon=weapon;
    vm.runInContext(`{
      run.owned.add(testWeapon);run.loadout[gunRole(testWeapon)]=testWeapon;equipWeapon(testWeapon);
      const op=run.squad[0];op.fire=op.reload=0;op.ammo=4;captured.length=0;
      shoot(op,{x:op.p.x+100,y:op.p.y});
    }`,game);
    assert.deepEqual(game.captured.map(e=>e.name),[sample,...(casing?['casing']:[])],weapon);
  }
  vm.runInContext(`{
    run.owned.add('Widow revolver');run.loadout.sidearm='Widow revolver';equipWeapon('Widow revolver');
    const op=run.squad[0];run.reserve=84;op.reload=0;op.ammo=0;captured.length=0;reload(op);
  }`,game);
  assert.deepEqual(game.captured.map(e=>e.name),['revolverReload','casing','revolverCock']);
  vm.runInContext(`{
    captured.length=0;run.barrels=[{x:100,y:100},{x:105,y:100}];
    explodeBarrel(run.barrels[0]);explodeBarrel(run.barrels[0]);
    const box={x:600,y:50,w:30,h:30,hp:1,material:'crate'};
    obstacles=[box];damageFieldCover(box,10);damageFieldCover(box,10);
    explodeBarrel({x:600,y:500,kind:'water'});
  }`,game);
  assert.deepEqual(game.captured.map(e=>e.name),['fuel','crate','water']);
});

test('linked audio consumes each event once and discards stale events',()=>{
  const game=createRun(48291);
  game.heard=[];
  vm.runInContext(`renderSound=data=>heard.push(data.id);
    receiveSounds({audioStream:'a',elapsed:10,sounds:[{id:1,at:8},{id:2,at:10}]});
    receiveSounds({audioStream:'a',elapsed:10,sounds:[{id:2,at:10},{id:3,at:10}]});
    receiveSounds({audioStream:'b',elapsed:1,sounds:[{id:1,at:1}]});
  `,game);
  assert.deepEqual(game.heard,[2,3,1]);
});

test('all configured audio files exist in the served tree',()=>{
  const {config}=fixture();
  for(const sample of Object.values(config.samples))
    assert(fs.existsSync(new URL('../dist/'+sample.url,import.meta.url)),sample.url);
});


test('failed samples retry and loading completion never replays a muted event',async()=>{
  const {mix,context,sandbox}=fixture();
  mix.buffers.delete('shot');
  sandbox.fetch=async()=>({ok:false});
  assert.equal(mix.play('shot'),false);
  await assert.rejects(mix.load('shot'));
  context.currentTime+=mix.config.retrySeconds;
  sandbox.fetch=async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(0)});
  context.decodeAudioData=async()=>({duration:1});
  mix.setEnabled(false);
  await mix.load('shot');
  assert.equal(mix.voices.size,0);
  mix.setEnabled(true);
  assert(mix.play('shot'));
});

test('sampled attack warnings duck ambience and ambience can fade during transitions',()=>{
  const {mix,context,config}=fixture();
  mix.play('harbor',{key:'ambient-harbor'});
  const sea=[...mix.voices].find(v=>v.name==='harbor');
  mix.play('hound',{warning:.54});
  assert.equal(mix.groups.ambience.gain.value,config.groups.ambience*config.duck.gain);
  context.currentTime+=.6;mix.update();
  assert.equal(mix.groups.ambience.gain.value,config.groups.ambience);
  mix.stopAll(.65);
  assert(sea.source.stopped[0]>context.currentTime);
  mix.setEnabled(false);
  assert.equal(mix.fading.size,0);
  assert.equal(sea.source.stopped[0],context.currentTime);
  assert.equal(mix.voices.size,0);
});

test('reward tails survive continuation while mute and retry cancel them',()=>{
  const {mix}=fixture();
  mix.play('success',{carry:true});
  mix.stopAll(0,true);
  assert.equal(mix.voices.size,1);
  mix.setEnabled(false);
  assert.equal(mix.voices.size,0);
  mix.setEnabled(true);mix.play('victory',{carry:true});mix.stopAll();
  assert.equal(mix.voices.size,0);
});

test('coins coalesce and terminal stingers suppress smaller reward cues',()=>{
  const {mix}=fixture();
  for(let n=0;n<10;n++)mix.play('coin',{delay:.33,carry:true});
  assert.equal(mix.voices.size,1);
  mix.play('victory',{carry:true});
  assert.equal([...mix.voices].filter(v=>v.group==='rewards').length,1);
  assert.equal(mix.play('success'),false);
});
