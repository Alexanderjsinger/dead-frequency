import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import {createRun} from '../sim/headless.mjs';

const examples = new Map([
  [3,[['heavy'],['runner']]], [4,[['spitter'],['spitter']]], [5,[['office']]],
  [6,[['bloater','drifter','drifter']]], [7,[['cleaver']]], [8,[['screamer','drifter','drifter']]],
  [9,[['pumpkin'],['drifter']]], [10,[['brawler','drifter','drifter']]], [11,[['warden']]],
  [12,[['screamer','drifter','drifter']]], [13,[['runner']]], [14,[['guard'],['guard']]],
  [16,[['sprinter']]], [17,[['inlaw']]], [18,[['squirrel']]], [19,[['volt']]],
  [21,[['drifter']]], [22,[['drifter']]], [26,[['shade']]]
]);
const types = sim => Array.from(sim.run.enemies,e=>e.type);
function clearGroup(sim) {
  for (const enemy of sim.run.enemies) enemy.hp=0;
  sim.step(1/60);
  while (sim.run.fuses.some(fuse=>fuse.waitForExit)) sim.step(1/60);
}

test('scheduled groups finish before the pool, guests, bosses and modifiers enter',()=>{
  for (const [wave,groups] of examples) {
    const {DFSim:sim} = createRun(48291,{wave});
    for (const [index,group] of groups.entries()) {
      for (let i=0;i<60;i++) sim.step(1/60);
      assert.deepEqual(types(sim),group,'W'+wave);
      assert.equal(sim.run.bossStarted,false);
      for (const enemy of sim.run.enemies) {
        assert.equal(enemy.frenzied,wave===9 && index===1);
        assert.equal(enemy.elite,({21:'volatile',22:'shielded'})[wave] || null);
      }
      clearGroup(sim);
    }
    assert.equal(sim.run.openingActive,false);
  }
});

test('creek pack comes from one bank, then the Kennel Hound arrives alone',()=>{
  for (const seed of [1,2,3,48291]) {
    const {DFSim:sim}=createRun(seed,{wave:2});
    const pack=sim.run.enemies;
    assert(pack.length>=4 && pack.length<=6);
    assert(pack.every(e=>e.type==='swarm' && e.y<sim.run.p.y));
    assert.equal(new Set(pack.map(e=>e.y)).size,1);
    clearGroup(sim);
    assert.deepEqual(types(sim),['dog']);
  }
});

test('only the W4 Wild route adds a Warden and two runners after both shooter lessons',()=>{
  for (const kind of ['wild','fight']) {
    const game=createRun(48291,{wave:3});
    const sim=game.DFSim;
    sim.run.enemies=[];
    sim.run.pendingRoute=game.DFOverhaul.routeFor(kind);
    if (kind==='wild') sim.run.pendingRoute.clearReward='Scout rifle';
    sim.nextWave();
    for(let i=0;i<2;i++){
      assert.deepEqual(types(sim),['spitter']);
      clearGroup(sim);
    }
    assert.deepEqual(types(sim),kind==='wild' ? ['warden','runner','runner'] : []);
  }
});

test('Dracula debuts on W26 and returns in the second Broadcast escort',()=>{
  const game=createRun(48291);
  for(let w=1;w<=25;w++) assert.equal(game.DFWaves.wave(w).mix.shade,undefined);
  assert(game.DFWaves.wave(26).mix.shade>0);
  for (const wave of [25,50]){
    const scene=createRun(48291,{wave,boss:true});
    scene.DFSim.step(1/60);
    vm.runInContext("const boss=run.enemies.find(e=>e.type==='broadcast'); boss.hp=boss.maxHp*.6; advanceBoss(boss);",scene);
    assert.deepEqual(types(scene.DFSim).slice(-3),Array(3).fill(wave===25?'drifter':'shade'));
  }
});
