import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import {createRun} from '../sim/headless.mjs';

test('pistol reloads without drawing on shared reserve, including after a weapon swap', () => {
  const game = createRun(48291,{wave:3});
  const exec = source=>vm.runInContext(source,game);
  exec(`{
    run.reserve = 0;
    run.enemies = [];
    run.squad[0].ammo = 1;
    run.heatLock = 1;
    shoot(run.squad[0],null);
  }`);
  assert.equal(exec('run.ammo'),0);
  assert(exec('run.squad[0].reload')>0);
  exec('stepOperators(1)');
  assert.equal(exec('run.ammo'),12);
  assert.equal(exec('run.reserve'),0);
  assert.equal(exec(`{
    obstacles = [];
    addEnemy('drifter',run.p.x+200,run.p.y);
    selectTarget()?.type;
  }`),'drifter');
  exec(`{
    run.owned.add('Rivet SMG');
    run.reserve = 7;
    slotWeapon('Rivet SMG');
  }`);
  assert.equal(exec('run.ammo'),7);
  assert.equal(exec('run.reserve'),0);
  exec(`equipWeapon('Service pistol'); run.squad[0].ammo=0; run.reserve=5; reload(); stepOperators(1);`);
  assert.equal(exec('run.ammo'),12);
  assert.equal(exec('run.reserve'),5);
});

test('a paid ammo drop is charged once, lands at the portal and cannot be bought during a safe stop', () => {
  const game = createRun(48291,{wave:3});
  const exec = source=>vm.runInContext(source,game);
  exec('record.credits=26; run.reserve=0; run.squad[0].ammo=0; requestAmmoDrop(); requestAmmoDrop();');
  assert.equal(exec('record.credits'),1);
  assert.equal(exec('run.dropsIncoming.length'),1);
  assert.equal(exec('run.reserve'),0);
  exec('openFieldExit(); openFieldExit();');
  assert.equal(exec('run.reserve'),60);
  assert.equal(exec('run.squad[0].ammo'),6);
  exec('record.credits=60; requestAmmoDrop();');
  assert.equal(exec('record.credits'),60);
  assert.equal(exec('run.dropsIncoming.length'),0);
});

test('ammo supply enforces funds, cooldown and the per-wave limit', () => {
  const game = createRun(48291,{wave:7});
  const exec = source=>vm.runInContext(source,game);
  exec('record.credits=24; requestAmmoDrop();');
  assert.equal(exec('record.credits'),24);
  assert.match(exec('run.airdropNotice.text'),/Need 1 more credit/);
  exec('record.credits=100; requestAmmoDrop(); requestAmmoDrop();');
  assert.equal(exec('record.credits'),75);
  exec('run.elapsed+=18; requestAmmoDrop(); run.elapsed+=18; requestAmmoDrop();');
  assert.equal(exec('record.credits'),50);
  assert.match(exec('run.airdropNotice.text'),/All ammo drops used/);
  game.DFSim.nextWave();
  exec('requestAmmoDrop()');
  assert.equal(exec('record.credits'),25);
});

test('extended magazine survives a checkpoint round trip and switching weapons', () => {
  const game = createRun(48291);
  const result = vm.runInContext(`{
    upgrades.find(([name])=>name==='Extended magazine')[2](run);
    const saved = {wave:1,magBonus:run.magBonus};
    run = DFOverhaul.restore(saved,makeOperator,W);
    setLoadout(run);
    const pistol = run.mag;
    run.owned.add('Rivet SMG');
    slotWeapon('Rivet SMG');
    [pistol,run.mag];
  }`,game);
  assert.deepEqual(Array.from(result),[16,34]);
});

test('in local duo both pistol magazines reload independently from unlimited reserve', () => {
  const game = createRun(48291,{wave:3});
  const result = vm.runInContext(`{
    setPlayMode('duo');
    begin();
    run.reserve = 8;
    const second = run.squad[1];
    run.squad[0].ammo = 3;
    second.ammo = 0;
    reload(second);
    stepOperators(1);
    [run.squad[0].ammo,second.ammo,run.reserve];
  }`,game);
  assert.deepEqual(Array.from(result),[3,12,8]);
});
