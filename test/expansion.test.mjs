import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import {createRun} from '../sim/headless.mjs';

test('the Cleaver Zombie locks its lunge direction at the start of its warning', () => {
  const game = createRun(48291,{wave:3});
  const enemy = vm.runInContext(`{
    obstacles = [];
    run.enemies = [];
    addEnemy('cleaver',run.p.x+105,run.p.y);
    const enemy = run.enemies[0];
    enemy.cooldown = 0;
    enemyAttack(enemy,105,Math.PI,1/60);
    enemy;
  }`,game);
  assert.equal(enemy.windup,enemy.lunge.windup);
  assert.equal(enemy.charge,0);
  vm.runInContext("enemyAttack(run.enemies[0],105,0,1)",game);
  assert.equal(enemy.attackAngle,Math.PI);
  assert.equal(enemy.charge,enemy.lunge.seconds);
});

test('the final Pumpkin Head warns and explodes before opening the portal', () => {
  const game = createRun(48291,{wave:9,nohazard:true});
  const {DFSim:sim} = game;
  vm.runInContext(`{
    obstacles = [];
    run.budget = 0;
    run.openingActive = false;
    run.enemies = [];
    addEnemy('pumpkin',run.p.x+16,run.p.y);
    run.enemies[0].hp = 0;
  }`,game);
  sim.step(1/60);
  assert.equal(sim.run.exit,null);
  assert.equal(sim.run.fuses[0].source,'Pumpkin Head blast');
  for (let frame=0; frame<46; frame++) sim.step(1/60);
  assert(sim.run.p.hp < 100);
  assert.equal(sim.run.fuses.length,0);
  assert(sim.run.exit);
});

test('the Trading Post applies its discount once and checkpoints the equipped trial blade', () => {
  const game = createRun(48291,{wave:4});
  const result = vm.runInContext(`{
    record.credits = 100;
    mode = 'armory';
    const revolver = shop.find(item=>item.name==='Widow revolver');
    const blade = shop.find(item=>item.name==='Golf club');
    run.shopSale = 1;
    const outside = currentFieldOffer(revolver).lock;
    run.shopSale = .7;
    const price = currentFieldOffer(blade).price;
    purchaseFieldOffer(blade);
    purchaseFieldOffer(blade);
    const restored = DFOverhaul.restore({wave:4,meleeOwned:run.meleeOwned,meleeId:run.meleeId},makeOperator,W);
    [outside,price,record.credits,restored.meleeId,restored.meleeOwned.includes('Combat knife')];
  }`,game);
  assert.deepEqual(Array.from(result),['Trading Post exclusive',39,61,'Golf club',true]);
});

test('Mother-in-Law and Raptor start on different sides of the wave 20 arena', () => {
  const game = createRun(48291,{wave:20});
  vm.runInContext('startBoss()',game);

  const threats = game.DFSim.run.enemies;
  const mother = threats.find(enemy=>enemy.type==='inlawBoss');
  const raptor = threats.find(enemy=>enemy.type==='raptor');
  assert(mother && raptor);
  assert.equal(mother.pattern,'swing');
  assert.equal(raptor.pattern,'rustle');
  assert(Math.hypot(mother.x-raptor.x,mother.y-raptor.y)>=130);
});
