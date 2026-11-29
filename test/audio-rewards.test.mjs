import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import {createRun} from '../sim/headless.mjs';

function room(wave=1,options={}){
  const game=createRun(48291,{wave,...options});
  game.heard=[];
  vm.runInContext('sampleSound=(name,point,options={})=>heard.push({name,...options})',game);
  return {game,read:script=>vm.runInContext(script,game),sim:game.DFSim};
}

test('treasure opens, pays once and confirms once, including repeated route rendering',()=>{
  const {game,read}=room(3);
  read(`run.pendingRoute=DFOverhaul.routeFor('treasure');run.enemies=[];nextWave();
    const startingCredits=record.credits;
    interactVisit(run.squad[0]);interactVisit(run.squad[0]);`);
  assert.equal(read('record.credits-startingCredits'),36);
  assert.deepEqual(game.heard.map(e=>e.name),['chest','coin']);
  read('step(.7);showCacheRoute()');
  assert.equal(game.heard.filter(e=>e.name==='success').length,1);
  read('run.cacheAudioPending=undefined;showCacheRoute()');
  assert.equal(game.heard.filter(e=>e.name==='success').length,1);
});

test('failed purchases stay silent and successful purchases and reward claims confirm once',()=>{
  const {game,read}=room(1);
  read(`mode='armory';record.credits=0;
    const item=shop.find(item=>item.name==='Ammo pack');purchaseFieldOffer(item);`);
  assert.equal(game.heard.length,0);
  read('record.credits=100;purchaseFieldOffer(item)');
  assert.deepEqual(game.heard.map(e=>e.name),['success']);
  read("heard.length=0;run.rewardWeapon='Scout rifle';run.rewardAmmo=32;claimRunWeaponReward();claimRunWeaponReward()");
  assert.equal(game.heard.filter(e=>e.name==='success').length,1);
});

test('death collapses once on fatal resolution and quit stays silent',()=>{
  const {game,read}=room(2);
  read("damagePlayer(999,run.squad[0],'Spitter acid bolt',run.p);endRun('death')");
  assert.deepEqual(game.heard.map(e=>e.name),['death']);
  assert.equal(game.heard[0].menu,true);
  const quit=room(2);
  quit.read("endRun('quit')");
  assert.equal(quit.game.heard.some(e=>e.name==='death'),false);
});

test('all boss rooms confirm on portal appearance, once, without replay on result rendering',()=>{
  for(const wave of [5,10,15,20,25]){
    const {game,read,sim}=room(wave,{boss:true});
    sim.step(1/60);
    game.heard.length=0;
    read('run.budget=0;for(const enemy of run.enemies)enemy.hp=0;run.god=true');
    sim.step(1/60);
    assert(sim.run.exit,'W'+wave);
    assert.equal(game.heard.filter(e=>e.name==='victory').length,1,'W'+wave);
    read('bossClearRewardSound();enterFieldExit()');
    assert.equal(game.heard.filter(e=>e.name==='victory').length,1,'W'+wave);
    if(wave===5)read('showGatekeeperClear()');
    assert.equal(game.heard.filter(e=>e.name==='victory').length,1,'W'+wave);
  }
});

test('the first W20 boss defeat leaves the victory cue for the complete paired encounter',()=>{
  const {game,read,sim}=room(20,{boss:true});sim.step(1/60);game.heard.length=0;
  read("run.enemies.find(e=>e.type==='inlawBoss').hp=0;run.budget=0;run.god=true");sim.step(1/60);
  assert.equal(game.heard.filter(e=>e.name==='victory').length,0);
  assert.equal(sim.run.exit,null);
  read('for(const enemy of run.enemies)enemy.hp=0');sim.step(1/60);
  assert.equal(game.heard.filter(e=>e.name==='victory').length,1);
});

test('terminal audio reaches linked peers outside gameplay exactly once',()=>{
  const {game,read}=room(2);game.sent=[];
  read(`DFNet.role='host';DFNet.send=packet=>sent.push(packet);
    mode='final-hit';deliverSound({kind:'sample',name:'death',menu:true});`);
  const packet=game.sent.at(-1);
  assert.equal(packet.audioOnly,true);
  assert.equal(packet.sounds[0].name,'death');
  game.packet=packet;game.received=[];
  read('renderSound=event=>received.push(event.name);DFNet.role="guest";receiveSounds(packet,true);receiveSounds(packet,true)');
  assert.deepEqual(game.received,['death']);
});
