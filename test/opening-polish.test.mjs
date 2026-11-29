import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import {createRun} from '../sim/headless.mjs';

test('the opening spawns only on the north edge and a stationary operator has time to react', () => {
  const game = createRun(48291);
  const {DFSim:sim} = game;
  const tick = count=>{for (let i=0;i<count;i++) sim.step(1/60);};
  for (let frame=0;frame<120;frame++) sim.step(1/60);
  assert.equal(sim.run.enemies.length,0);
  tick(15);
  assert(sim.run.enemies[0].y < 80);
  tick(585);
  assert.equal(sim.mode,'play');
  assert(sim.run.p.hp>=35);
  assert(sim.run.enemies.length<=3);
  tick(480);
  assert.equal(sim.mode,"play");
  assert(sim.run.p.hp>=1);
});

test('god protection applies to contact, pits and shield math', () => {
  const game = createRun(48291,{wave:6});
  const exec = code=>vm.runInContext(code,game);
  exec(`{
    run.god = true;
    run.armor = 5;
    run.pits = [{x:run.p.x,y:run.p.y,r:50}];
    damagePlayer(120,run.squad[0],'drifter contact');
    stepField(2);
  }`);
  assert.deepEqual(Array.from(exec('[run.p.hp,run.armor,run.fightStats.taken]')),[100,5,0]);
  exec('run.god=false; stepField(1);');
  assert.deepEqual(Array.from(exec('[run.p.hp,run.armor,run.fightStats.taken]')),[87,0,18]);
});

test('the exit portal pauses its timer and settles nearby field loot when it expires', () => {
  const game = createRun(48291);
  const exec = code=>vm.runInContext(code,game);
  exec(`{
    run.p.hp=70;
    run.reserve=0;
    run.drops=[{x:70,y:70,heal:true},{x:90,y:100,heal:false}];
    openFieldExit();
    mode='pause';
    step(6);
  }`);
  assert.equal(exec('run.exit.remaining'),11);
  exec("mode='play'; step(10);");
  assert.equal(exec('run.exit.remaining'),1);
  exec('step(1);');
  assert.equal(game.DFSim.mode,'outpost');
  assert.equal(game.DFSim.run.p.hp,92);
  assert.equal(game.DFSim.run.reserve,20);
  assert.equal(game.DFSim.run.cleared,1);
});

test('credit and score combos reset when a streak expires and between rooms', () => {
  const game = createRun(48291,{wave:4});
  const exec = code=>vm.runInContext(code,game);
  exec('run.streak=16; run.comboKills=30; run.streakTime=.01; step(1/60);');
  assert.deepEqual(Array.from(exec('[run.streak,run.comboKills]')),[0,0]);
  exec('run.streak=16; run.comboKills=30; run.streakTime=2; nextWave();');
  assert.deepEqual(Array.from(exec('[run.streak,run.comboKills]')),[0,0]);
});

test('operators stay inside the painted safe floor on all four sides', () => {
  const game = createRun(48291);
  for (const kind of ['treasure','merchant']) {
    game.DFSim.run.pendingRoute = game.DFOverhaul.routeFor(kind);
    game.DFSim.nextWave();
    for (const [dx,dy] of [[-2000,0],[0,-2000],[2000,0],[0,2000]]) {
      vm.runInContext(`move(run.p,${dx},${dy})`,game);
      const {x,y,r} = game.DFSim.run.p;
      assert(x >= 99+r && x <= 1120-99-r);
      assert(y >= 60+r && y <= 640-60-r);
    }
  }
});
