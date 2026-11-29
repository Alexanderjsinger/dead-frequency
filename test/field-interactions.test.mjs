import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import {createRun} from '../sim/headless.mjs';

function room(wave=3){
  const context=createRun(48291,{wave});
  return script=>vm.runInContext(script,context);
}

test('Molotov ignition, lingering burn, water and spike crossings reach every registered enemy',()=>{
  const read=room();
  for(const id of read('Object.keys(enemyStats)')){
    const result=read(`{
      obstacles=[];run.enemies=[];run.zones=[];run.fuses=[];
      addEnemy('${id}',560,320);
      const e=run.enemies[0], op=run.squad[0];
      // Enough HP to observe all transitions, including on a swarm member.
      e.hp=e.maxHp=1000;op.p.x=550;op.p.y=320;op.invuln=0;
      Object.assign(op.p,{hp:100,burning:0,wet:0});
      const fuel={x:560,y:320,r:15},water={x:565,y:325,r:15,kind:'water'};
      run.barrels=[fuel,water];launchThrowable('molotov',e,.32);
      updateThrowables(.33); stepFieldFire(.01);
      const lit=fuel.spent && !water.spent && e.burning>0 && op.p.burning>0;
      const start=e.hp;stepFieldFire(.1);
      const burned=e.hp<start;explodeBarrel(water);const quenched=e.hp;
      stepFieldFire(.1);
      const wet=op.p.burning===0 && e.burning===0 && e.wet>0 && e.hp===quenched && run.zones.length===0;
      run.wire={x:e.x,y:e.y};crossFieldWire(e,{x:e.x,y:e.y-80});
      const first=e.hp;crossFieldWire(e,e);
      const single=first===e.hp && first===quenched-fieldRules.wireDamage;
      e.y+=90;crossFieldWire(e,{x:e.x,y:e.y-90});
      const off=e.hp;e.y-=180;crossFieldWire(e,{x:e.x,y:e.y+180});
      [lit,burned,wet,single,e.hp===off-fieldRules.wireDamage,e.type!=='gatekeeper'||e.doused];
    }`);
    assert.deepEqual(Array.from(result),Array(6).fill(true),id);
  }
});

test('parts change attacks and mitigation, including both Strong Zombie arms',()=>{
  const r=room();
  assert(r(`{
    run.enemies=[];addEnemy('heavy',100,100);const e=run.enemies[0],power=e.damage;
    roleBulletDamage(e,{damage:fieldRules.armBreakDamage});
    const weak=e.damage<power; e.charge=1;e.attackAngle=0; roleBulletDamage(e,{damage:fieldRules.armBreakDamage});
    e.cooldown=e.recovery=0;enemyAttack(e,90,0,1/60);
    weak && e.armsLost===2 && !e.charge && !e.windup;
  }`));
  assert(r(`{
    addEnemy('warden',200,100);const w=run.enemies.at(-1);
    roleBulletDamage(w,{damage:roleRules.plateChip*roleRules.plateCount});
    const helmet=roleBulletDamage(w,{damage:fieldRules.helmetBreakDamage});
    w.helmetGone && !w.plates && helmet<1 && roleBulletDamage(w,{damage:1})===1;
  }`));
});

test('crate and sandbag block sight until a tank breaks them, then collision and sight open',()=>{
  for(const type of ['warden','guard'])for(const material of ['crate','sandbag']){
    const r=room();
    const result=r(`{
      run.budget=0;run.openingActive=false;run.enemies=[];run.wire=null;run.god=true;
      const box={x:400,y:250,w:35,h:100,material:'${material}',hp:fieldRules.${material}Hp};
      obstacles=[box];run.fieldCover=[box];run.p.x=475;run.p.y=300;
      addEnemy('${type}',365,300);const e=run.enemies[0];
      const blocked=!clearShot(e,run.p);
      for(let i=0;i<240 && box.hp;i++)step(1/60);
      blocked && box.hp===0 && !obstacles.includes(box) && clearShot(e,run.p);
    }`);
    assert(result,type+' / '+material);
  }
});


test('breaking both arms before the first charge keeps the Strong Zombie in the arena',()=>{
  const r=room();
  assert(r(`{
    const e=run.enemies[0];
    roleBulletDamage(e,{damage:fieldRules.armBreakDamage*2});
    for(let i=0;i<60;i++)step(1/60);
    Number.isFinite(e.x) && Number.isFinite(e.y);
  }`));
});

test('keyboard fire can open a covered lane and leaves a solid wall intact',()=>{
  const r=room();
  assert(r(`{
    run.god=true;run.openingActive=false;run.budget=0;run.enemies=[];run.barrels=[];
    run.p.x=400;run.p.y=320;run.wire=null;
    addEnemy('drifter',510,320);const enemy=run.enemies[0];enemy.speed=0;
    const wall={x:440,y:295,w:20,h:50};
    const crate={...wall,material:'crate',hp:fieldRules.crateHp};
    run.fieldCover=[crate];obstacles=[wall];
    const blocked=aimThroughFieldCover(run.squad[0])===null;
    obstacles=[crate];const aim=aimThroughFieldCover(run.squad[0])===enemy;
    DFSim.setIntent(0,{fire:true});
    for(let n=0;n<240 && crate.hp;n++)step(1/60);
    blocked && aim && crate.hp===0 && clearShot(run.p,enemy);
  }`));
});

test('water respects cover and quenches both operators in reach',()=>{
  const game=createRun(11,{wave:5});
  assert(vm.runInContext(`{
    playMode='duo';begin();const [a,b]=run.squad;
    a.p.x=400;a.p.y=320;b.p.x=490;b.p.y=320;
    igniteBody(a.p);igniteBody(b.p);
    obstacles=[{x:450,y:250,w:20,h:130}];splashWater({x:400,y:320});
    const screened=!a.p.burning && b.p.burning>0;
    obstacles=[];splashWater({x:400,y:320});
    screened && !b.p.burning && b.p.wet>0;
  }`,game));
});

test('field feedback distinguishes a splash, an extinguish and actual spike damage',()=>{
  const r=room();
  r("obstacles=[];run.enemies=[];run.zones=[];run.fieldCues=[];const drum={x:400,y:300};splashWater(drum)");
  assert.equal(r('run.fieldCues.at(-1).text'),'WATER SPLASH');
  r("run.zones.push({...drum,kind:'fire'});splashWater(drum)");
  assert.equal(r('run.fieldCues.at(-1).text'),'FIRE OUT');
  r('run.wire=drum;const op=run.squad[0];Object.assign(op.p,drum);op.invuln=1;crossFieldWire(op.p,drum,op)');
  assert.equal(r("run.fieldCues.filter(c=>c.kind==='wire').length"),0);
  r("addEnemy('warden',400,300);const w=run.enemies.at(-1);crossFieldWire(w,drum);crossFieldWire(w,drum)");
  assert.equal(r("run.fieldCues.filter(c=>c.text==='SPIKES · WARDEN').length"),1);
  r('roleBulletDamage(w,{damage:1})');
  assert.equal(r("run.fieldCues.filter(c=>c.kind==='plate').length"),0);
  r('roleBulletDamage(w,{damage:roleRules.plateCount*roleRules.plateChip})');
  assert.equal(r("run.fieldCues.filter(c=>c.kind==='plate').length"),r('roleRules.plateCount'));
  assert.equal(r('run.fieldCues.at(-1).text'),'LAST PLATE OFF');
});
