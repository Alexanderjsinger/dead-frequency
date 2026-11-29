import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import {createRun} from '../sim/headless.mjs';

function encounter(type){
  const game=createRun(48291);
  const exec=source=>vm.runInContext(source,game);
  game.family=type;
  exec(`obstacles=[];run.enemies=[];run.budget=0;
    const op=run.squad[0];op.p.angle=0;addEnemy(family,op.p.x+30,op.p.y);
    const target=run.enemies[0];target.cooldown=0;`);
  return exec;
}

test('all role practice rooms start with their subject and only familiar fodder',()=>{
  const run=encounter('drifter');
  for(const id of run('Object.keys(enemyRoles)')){
    run(`startRolePractice('${id}')`);
    assert(run(`run.enemies.some(e=>e.type==='${id}') && run.enemies.every(e=>e.type==='drifter' || e.type==='${id}')`),id);
  }
  run("startRolePractice('swarm')");
  assert(run('run.enemies.length>=4 && run.enemies.length<=6'));
  run("startRolePractice('drifter')");
  assert(run('run.enemies.length>=4 && run.enemies.length<=8'));
});

test('ordinary close attacks warn first; slam lands at its original marker',()=>{
  for(const type of ['drifter','swarm','office','warden','guard','bloater','pumpkin','brawler']){
    const run=encounter(type);
    run('roleAttack(target,op,.01)');
    assert(run('target.windup>=.4 && op.p.hp===op.p.max'),type);
    run('op.p.x-=130;roleAttack(target,op,target.windup)');
    assert(run('op.p.hp===op.p.max && target.recovery>0'),type);
  }
});

test('rusher recoveries lock movement, and Spark Rat has a readable wind-up',()=>{
  for(const type of ['heavy','dog','cleaver']){
    const r=encounter(type);
    r('enemyAttack(target,100,Math.PI,.01)');
    assert(r('target.windup>=.4'));
    r('enemyAttack(target,100,Math.PI,target.windup);enemyAttack(target,100,Math.PI,target.charge)');
    assert(r('target.recovery>0'));if(type==='cleaver')assert.equal(r('target.recovery'),1);
  }
  const r=encounter('volt');r('enemyAttack(target,100,Math.PI,.01)');assert(r('target.windup>=.4'));
});

test('shots chip Warden plates, piercing bypasses them, and a blast opens the riot shield',()=>{
  const r=encounter('warden');
  assert(r('roleBulletDamage(target,{damage:roleRules.plateChip})<1'));
  assert.equal(r('target.plates'),2);
  assert.equal(r('roleBulletDamage(target,{damage:5,pierce:1})'),1);
  const g=encounter('guard');
  assert(g('shieldBlocks(target,{dx:-1,dy:0})'));assert(!g('shieldBlocks(target,{dx:1,dy:0})'));
  g('roleBlast(target,roleRules.shieldBreakDamage)');assert(!g('shieldBlocks(target,{dx:-1,dy:0})'));
});

test('Bloater slime arms before hurting; its burst damages another zombie',()=>{
  const r=encounter('bloater');
  r("target.x=op.p.x;leaveCreep(target);stepCreep(.1)");
  assert(r('op.p.hp===op.p.max'));
  r("stepCreep(roleRules.puffArm);addEnemy('drifter',target.x,target.y);target.hp=0;DFSim.step(1/60)");
  assert(r("op.p.hp<op.p.max && run.fuses[0].source==='Bloater burst'"));
  assert(r('run.enemies[0].hp===run.enemies[0].maxHp'));
  r('detonate(run.fuses[0])');assert(r('run.enemies[0].hp<run.enemies[0].maxHp'));
});

test('pistol tags detach one rolling pumpkin before death; killing its body cannot duplicate it',()=>{
  const r=encounter('pumpkin');
  r('const bullet={dx:1,dy:0,damage:10};roleBulletDamage(target,bullet);roleBulletDamage(target,bullet)');
  assert(r('target.headGone && target.hp>0 && run.fuses.length===1'));
  r('const x=run.fuses[0].x;target.hp=0;DFSim.step(1/60)');
  assert(r('run.fuses.length===1 && run.fuses[0].x>x'));
});

test('Dracula marks the arrival, can bite after emerging and heals only on damage',()=>{
  const r=encounter('shade');
  r('target.hp-=20;const hurt=target.hp;roleAttack(target,op,.01)');
  assert(r("target.intent==='blink' && target.marker.x<op.p.x"));
  r('roleAttack(target,op,target.windup)');
  assert(r("target.intent==='bite' && target.x<op.p.x && target.windup>=.4"));
  r('roleAttack(target,op,target.windup)');assert(r('op.p.hp<op.p.max && target.hp>hurt'));
});

test('Clown honks pull nearby fodder; screamer calls are interruptible and budgeted',()=>{
  const c=encounter('brawler');
  c("target.x+=130;addEnemy('drifter',target.x+55,target.y);roleAttack(target,op,.01);roleAttack(target,op,target.windup)");
  assert(c('run.enemies[1].lure.x===target.x && target.gatherUntil===run.enemies[1].lure.until && target.gatherUntil>run.elapsed'));
  const s=encounter('screamer');
  s('run.budget=2;roleAttack(target,op,.01);hurtEnemy(target,1)');
  assert(s('!target.windup && target.silencedUntil>run.elapsed && !target.answeredUntil && run.budget===2 && run.enemies.length===1'));
  s('roleAttack(target,op,target.recovery);roleAttack(target,op,.01);roleAttack(target,op,target.windup)');
  assert(s('run.budget===0 && run.enemies.length===3 && run.enemies.slice(1).every(e=>e.callEntry.x===e.x && e.callEntry.y===e.y && e.callEntry.until===target.answeredUntil)'));
});
