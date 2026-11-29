import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import {createRun} from '../sim/headless.mjs';

test('Jungle routes always offer Wild Wave and a safer alternative after wave three', () => {
  const {DFOverhaul:overhaul} = createRun(48291);
  let restricted = 0;
  for (let seed=1; seed<=200; seed++) {
    const map = overhaul.buildMap(seed,1);
    for (const [floor,nodes] of map.floors.entries()) {
      for (const node of nodes) {
        const targets = node.links.map(id => overhaul.mapNode(map,id));
        assert(targets.every(target => target?.floor === floor + 1));
        if (floor < 4) assert(targets.length > 0);
        if (floor === 1 && targets.length === 1) restricted++;
        if (floor !== 2) continue;
        assert.equal(targets.length,2);
        assert(targets.some(target => target.type === 'wild'));
        assert(targets.some(target => ['treasure','merchant'].includes(target.type)));
        const run = {wave:3,mapPath:[node.id],loadout:{primary:'Rivet SMG'}};
        const wild = targets.find(target => target.type === 'wild');
        assert.match(overhaul.routePreview(run,wild),/Warden.*Scout rifle.*replaces Rivet SMG/);
        overhaul.takeNode(run,wild,route => {
          assert.deepEqual(Array.from(route.extra),['warden']);
          assert.equal(route.clearReward,'Scout rifle');
        });
      }
    }
  }
  assert(restricted > 0);
});

test('all authored Jungle rooms keep their operator and entry lanes clear', () => {
  const sandbox = createRun(48291);
  const {DFSim:sim} = sandbox;
  for (let wave=1; wave<=5; wave++) {
    assert.equal(sim.run.wave,wave);
    assert.equal(vm.runInContext(`{
      const room = jungleRoom();
      const [x,y] = room.start;
      DFOverhaul.bounds(run,W,H).w === W &&
      !obstacles.some(box => overlaps(x-40,y,20,box) || overlaps(x+40,y,20,box)) &&
      room.entries.every(([x,y]) => !obstacles.some(box => overlaps(x,y,46,box)));
    }`,sandbox),true);
    sim.nextWave(0);
  }
  assert.equal(sim.run.region.name,'Harbor');
  assert.equal(vm.runInContext('DFOverhaul.bounds(run,W,H).w',sandbox),2240);
});

test('a dodge cue requires an actual attack stopped by dodge protection', () => {
  const sandbox = createRun(48291);
  const kinds = () => Array.from(sandbox.DFSim.run.combatCues, cue => cue.kind);
  vm.runInContext('dodge()',sandbox);
  assert.deepEqual(kinds(),[]);
  vm.runInContext("damagePlayer(20, run.squad[0], 'Spitter acid bolt')",sandbox);
  assert.deepEqual(kinds(),['dodge']);
  vm.runInContext("damagePlayer(20, run.squad[0], 'Spitter acid bolt')",sandbox);
  assert.deepEqual(kinds(),['dodge']);
  assert.equal(sandbox.DFSim.run.p.hp,100);
});

test('the Wild Wave rifle grant survives a checkpoint and cannot grant ammo twice', () => {
  const sandbox = createRun(48291,{wave:4});
  const codes = sandbox.DFSim;
  codes.run.route.clearReward = 'Scout rifle';
  codes.run.owned.add('Rivet SMG');
  codes.run.loadout.primary = 'Rivet SMG';
  vm.runInContext('finishWave()',sandbox);
  assert.equal(codes.run.loadout.primary,'Scout rifle');
  assert.equal(codes.run.jungleRifleAwarded,true);
  assert.equal(vm.runInContext("record.career.armory.owned.includes('Scout rifle')",sandbox),false);
  const before = codes.run.reserve;
  vm.runInContext(`
    DF_HEADLESS = false;
    DFOverhaul.saveCheckpoint(run,record);
    const saved = DFOverhaul.peekCheckpoint();
    run = DFOverhaul.restore(saved,makeOperator,W);
    setLoadout(run,saved.loadout);
    DF_HEADLESS = true;
    finishWave();
  `,sandbox);
  assert.equal(codes.run.reserve,before);
  assert.equal(codes.run.loadout.primary,'Scout rifle');
});

test('Treasure pays the advertised cache once and still starts the scheduled fight', () => {
  const sandbox = createRun(48291,{wave:3});
  const {DFSim:sim,DFOverhaul:overhaul} = sandbox;
  const balance = () => vm.runInContext('record.credits',sandbox);
  const startingCredits = balance();
  sim.run.pendingRoute = overhaul.routeFor('treasure');
  sim.nextWave();
  assert.equal(sim.run.visit.kind,'treasure');
  assert.equal(balance(),startingCredits);
  vm.runInContext('interactVisit(run.squad[0]); interactVisit(run.squad[0]); step(.7)',sandbox);
  assert.equal(sim.mode,'route');
  assert.equal(balance(),startingCredits+36);
  vm.runInContext('startPendingFight()',sandbox);
  assert.equal(sim.run.wave,4);
  assert.equal(sim.mode,'play');
  assert(sim.run.budget>0);
  assert.equal(balance(),startingCredits+36);
  vm.runInContext('step(1/60); interactVisit(run.squad[0])',sandbox);
  assert.equal(balance(),startingCredits+36);
});

test('Merchant offers a discount before the scheduled fight without marking a wave clear', () => {
  const sandbox = createRun(48291,{wave:6});
  const {DFSim:sim,DFOverhaul:overhaul} = sandbox;
  const credits = vm.runInContext('record.credits',sandbox);
  sim.run.pendingRoute = overhaul.routeFor('merchant');
  sim.nextWave();
  assert.equal(sim.run.visit.kind,'merchant');
  assert.equal(vm.runInContext('DFOverhaul.bounds(run,W,H).w',sandbox),1120);
  assert.equal(sim.run.enemies.length,0);
  sim.setIntent(0,{move:{x:0,y:-1}});
  for (let frame=0;frame<60;frame++) sim.step(1/60);
  vm.runInContext('interactVisit(run.squad[0])',sandbox);
  assert.equal(sim.mode,'outpost');
  assert.equal(sim.run.shopSale,.7);
  assert.equal(sim.run.cleared,0);
  assert.equal(vm.runInContext('record.credits',sandbox),credits);
  vm.runInContext('startPendingFight()',sandbox);
  assert.equal(sim.mode,'play');
  assert.equal(sim.run.wave,7);
  assert.equal(sim.run.pendingFight,false);
  assert.equal(sim.run.shopSale,1);
  assert(sim.run.budget>0);
});

test('regenerating a map from a checkpoint preserves the selected route', () => {
  const {DFOverhaul:overhaul} = createRun(48291);
  const save = {wave:2,seed:48291,mapPath:['1:0:0','1:1:1']};
  overhaul.ensureMap(save);
  assert.deepEqual(Array.from(save.mapPath),['1:0:0','1:1:1']);
  assert.deepEqual(Array.from(overhaul.choicesFrom(save), node=>node.id),
    Array.from(overhaul.mapNode(save.descentMap,save.mapPath.at(-1)).links).sort());
});

test('hit accuracy counts each trigger once while damage counts all resolved impacts', () => {
  const sandbox = createRun(48291);
  vm.runInContext(`{
    const trigger = {hit:false};
    const first = {hp:8};
    const second = {hp:16};
    trackCombat('shots');
    hurtEnemy(first,20,trigger);
    hurtEnemy(first,20,trigger);
    hurtEnemy(second,4,trigger);
  }`,sandbox);
  assert.equal(sandbox.DFSim.run.fightStats.shots,1);
  assert.equal(sandbox.DFSim.run.fightStats.hits,1);
  assert.equal(sandbox.DFSim.run.fightStats.dealt,12);
});

test('a wave four barrel chain resolves each operator hit once and records the actual blast', () => {
  const sandbox = createRun(1,{wave:4});
  const hit = vm.runInContext(`{
    const first = {x:460,y:420,r:15,spent:false};
    const second = {x:550,y:420,r:15,spent:false};
    run.barrels = [first,second];
    run.p.x = 640;
    run.p.y = 420;
    run.p.hp = 20;
    explodeBarrel(first);
    ({threat:run.finalThreat, source:run.lastHit, taken:run.fightStats.taken, spent:second.spent});
  }`,sandbox);
  assert.equal(hit.spent,true);
  assert.equal(hit.threat.x,550);
  assert.equal(hit.source,'barrel blast');
  assert.equal(hit.taken,20);
});

test('the portal blocks stray threats until a single entry completes the room', () => {
  const sandbox = createRun(48291);
  const {DFSim:sim} = sandbox;
  const previous = sim.run.cleared;
  vm.runInContext(`{
    run.budget = 0;
    run.enemies.length = 0;
    run.fuses = [{x:run.p.x,y:run.p.y,fuse:8,radius:95,damage:100}];
  }`,sandbox);
  sim.step(1/60);
  assert(sim.run.exit);
  assert.equal(sim.run.fuses.length,0);
  assert.equal(sim.run.cleared,previous);
  sim.enterFieldExit();
  sim.enterFieldExit();
  assert.equal(sim.mode,'outpost');
  assert.equal(sim.run.cleared,previous+1);
});

test('melee respects cover and pays ammo only for a resolved stagger finish', () => {
  const sandbox = createRun(48291);
  vm.runInContext(`{
    const op = run.squad[0];
    run.enemies = [{x:op.p.x+40,y:op.p.y,r:13,hp:50,maxHp:50,angle:0,type:'drifter',hit:.12}];
    obstacles = [{x:op.p.x+18,y:op.p.y-16,w:10,h:32}];
    DFOverhaul.swing(run,op,run.enemies);
  }`,sandbox);
  const state = sandbox.DFSim.run;
  assert.equal(state.enemies[0].hp,50);
  const ammo = state.reserve;
  vm.runInContext('obstacles=[]; run.squad[0].meleeWait=0; DFOverhaul.swing(run,run.squad[0],run.enemies)',sandbox);
  assert.equal(state.enemies[0].hp,0);
  assert.equal(state.reserve,ammo+8);
  assert(state.combatCues.some(cue=>cue.kind==='execute'));
});
