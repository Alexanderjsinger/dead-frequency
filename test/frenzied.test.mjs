import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import {createRun} from '../sim/headless.mjs';

test('Frenzied applies to every type without changing health, damage or other modifiers',()=>{
  const game=createRun(711);
  const types=vm.runInContext('Object.keys(enemyStats)',game);
  for(const type of types){
    const spawn=force=>{
      game.force=force;
      game.kind=type;
      return vm.runInContext(`run.practiceParams=new URLSearchParams(force?'frenzied':'');
        addEnemy(kind,100,100);run.enemies.at(-1)`,game);
    };
    const normal=spawn(false), marked=spawn(true);
    assert.equal(normal.frenzied,false,type);
    assert.equal(marked.frenzied,true,type);
    assert(Math.abs(marked.speed-normal.speed*1.25)<1e-8,type);
    assert.equal(marked.damage,normal.damage,type);
    assert.equal(marked.hp,normal.hp,type);
  }
});

test('natural odds start late, scale through endless cycles, cap, and replay by seed',()=>{
  function sample(){
    return vm.runInContext(`[1,8,9,10,25,26,100].map(wave=>{
      run.wave=wave;
      const flags=[];
      for(let i=0;i<100;i++){addEnemy('drifter',100,100);flags.push(run.enemies.pop().frenzied);}
      return {chance:frenziedChance(wave),flags};
    })`,createRun(90210));
  }
  const a=sample();assert.equal(JSON.stringify(a),JSON.stringify(sample()));
  assert.equal(a[1].flags.some(Boolean),false);
  assert.equal(a[2].chance,.05);
  assert(a[3].chance>a[2].chance && a[5].chance>a[4].chance);
  assert.equal(a[6].chance,.30);
  assert(a[6].flags.some(Boolean) && a[6].flags.includes(false));
});

test('a Frenzied splitting elite drops one bonus pickup once and its children survive',()=>{
  const game=createRun(111);
  vm.runInContext(`run.enemies=[];run.practiceParams=new URLSearchParams('frenzied');
    addEnemy('drifter',120,120);Object.assign(run.enemies[0],{hp:0,elite:'splitting'});`,game);
  game.DFSim.step(1/60);
  const run=game.DFSim.run;
  assert.equal(run.drops.length,1);
  assert.equal(run.drops[0].heal,false);
  assert.equal(run.enemies.filter(e=>e.splitChild && e.frenzied && !e.elite).length,2);
  game.DFSim.step(1/60);assert.equal(run.drops.length,1);
});
