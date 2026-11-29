import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import {createRun} from '../sim/headless.mjs';

function arena(hero) {
  const sandbox=createRun(48291);
  const evaluate=code=>vm.runInContext(code,sandbox);
  evaluate(`
    selectedHero=${hero};
    const profile=sessionSave.operators[selectedHero].record;
    const design=DFCharacters.roster[selectedHero];
    profile.xp=DFCharacters.xp.at(-1);profile.career.tree={ability:4,equipment:4,weapon:4};
    profile.career.loadout[design.slot]=design.branches.weapon.title;
    begin();
    const op=run.squad[0], p=op.p;
    obstacles=[];run.enemies=[];run.barrels=[];run.left=10;
    function foe(x,y=0) {
      addEnemy('drifter',p.x+x,p.y+y);
      const e=run.enemies.at(-1);e.hp=e.maxHp=100;e.speed=0;return e;
    }
    function fire(){op.fire=op.reload=0;op.ammo=run.mag;shoot(op,{x:p.x+500,y:p.y});}
    function overload(){run.meter=60;DFOverhaul.overload(run);}
  `);
  return evaluate;
}

test('the shipped tree data mirrors the source, and saves enforce the earned point budget',()=>{
  assert.equal(readFileSync('data/characters.js','utf8'),readFileSync('dist/data/characters.js','utf8'));
  const q=arena(0);
  assert.equal(q('talentIndex.size'),48);
  assert.equal(q('rankAt(0)'),1);
  assert.equal(q('rankAt(18000)'),13);
  assert.equal(q("Object.values(DF.hydrate({...record,xp:260}).career.tree).reduce((a,b)=>a+b,0)"),2);
  assert.equal(q("DF.hydrate({...record,career:{}}).career.tree.weapon"),0);
});

test('Trainer earns a fourth band choice once per biome and his whistle, heater and ricochets resolve on the field',()=>{
  const q=arena(0);
  assert.equal(q('run.throwStock.brick'),4);
  assert.equal(q("run.bandOffer='ward';bandChoices(run).length"),4);
  assert.equal(q("DFOverhaul.takeBand(run,'ward');run.bandOffer='signal';bandChoices(run).length"),3);
  assert.equal(q('run.wave=6;bandChoices(run).length'),4);
  q('const near=foe(55),far=foe(160);dodge(op);');
  assert.equal(q('near.stun'),.5);assert.ok(!q('far.stun'));
  q('op.roll=0;fire()');assert.equal(q('run.bullets[0].damage'),40);assert.ok(Math.abs(q('op.fire')-.45)<1e-9);
  q('for(let i=0;i<10;i++) DFSim.step(1/60)');
  assert.ok(q('near.hp<=20'));assert.ok(q('run.bullets.some(b=>b.bounces===1)'));
  q("run.treeState.shots.fastball=9;fire();");
  assert.equal(q('run.bullets.at(-1).pierce'),999);
  q('overload()');assert.equal(q('run.overloadTime'),4.5);
  q('run.comboKills=30;run.meter=0;DFOverhaul.noteKill(run,near,false)');
  assert.equal(q('run.meter'),1.15);
});

test('Hood has the extra bomb, a stealth opener, charged pierce, four jump stuns and the Feedback dodge pulse',()=>{
  const q=arena(1);assert.equal(q('run.throwStock.stink'),1);
  q('for(let i=0;i<64;i++) DFSim.step(1/60)');
  assert.equal(q('op.hidden'),true);
  q('const pack=[foe(55),foe(95),foe(125),foe(155),foe(185)];op.slingCharge=tuning.chargeTime;run.treeState.shots={sling:5};fire();const shot=run.bullets.at(-1);');
  assert.equal(q('shot.trigger.ambush'),3);assert.equal(q('op.hidden'),false);
  assert.equal(q('shot.pierce'),2);assert.equal(q('shot.chain'),4);
  q('chainBullet(pack[0],shot)');
  assert.equal(q('pack.slice(1).every(e=>e.stun===.3 && e.hp<100)'),true);
  q('overload();dodge(op)');assert.equal(q('run.overloadTime'),10);assert.equal(q('run.meter'),3);assert.equal(q('pack[0].hp'),76);
});

test('Mack gets the Armory discount, heals, banks commission once and unloads blocked damage on expiry',()=>{
  const q=arena(3);
  assert.equal(q("currentFieldOffer({name:'Trial',cost:100}).price"),90);
  q("p.hp=10;consumables.z.use(run)");assert.equal(q('p.hp'),70);
  q('const near=foe(90);near.hp=400;p.hp=20;run.meter=0;DFOverhaul.noteKill(run,near,false)');
  assert.equal(q('run.meter'),1.5);assert.equal(q('DFOverhaul.incoming(10,run,op,true)'),8.5);
  q('overload();DFOverhaul.incoming(250,run,op);');
  assert.equal(q('run.overloadTime'),10);q('finishOverload(run)');
  assert.equal(q('near.hp'),200);assert.equal(q('p.hp'),40);
  q('DF_HEADLESS=false;run.kills=25;const before=record.credits;bankCommission();bankCommission()');
  assert.equal(q('record.credits-before'),10);
  assert.equal(q('DFSessionStore.load(localStorage).operators[3].record.credits-before'),10);
});

test('The Closer shoves into enemies, fires a piercing second barrel, and pays an elite kill in ammunition',()=>{
  const q=arena(3);
  q('const front=foe(60),back=foe(100);fire();const buck=run.bullets[0];hitWithCloser(front,buck);');
  assert.ok(q('front.stun>0 && back.stun>0'));q('fire()');
  assert.ok(q('run.bullets.at(-1).slug && run.bullets.at(-1).pierce>0'));
  q("front.elite='armored';hurtEnemy(front,200,buck.trigger);op.ammo=0;op.reload=1;DFSim.step(1/60);");
  assert.equal(q('op.ammo'),2);assert.equal(q('op.reload'),0);assert.ok(q('run.drops.some(d=>d.ammoPack)'));
});

test('Toast lunges, fetches, throws and catches a pair of bones, and gets one rescue per biome',()=>{
  const q=arena(2);q('const victim=foe(110);overload();DFOverhaul.swing(run,op,run.enemies)');
  assert.equal(q('run.overloadTime'),8);assert.ok(q('victim.hp<=0 && victim.meleeKill'));
  q('DFOverhaul.noteKill(run,victim,true)');assert.equal(q('run.meter'),3);
  q('run.drops=[{x:p.x+145,y:p.y}];collectFieldDrops(.1)');assert.equal(q('run.drops.length'),0);
  q('fire();fire()');assert.equal(q('run.bullets.length'),2);assert.ok(q('run.bullets[0].dy*run.bullets[1].dy<0'));
  assert.equal(q('run.bullets[0].radius'),10.4);assert.equal(q('run.bullets[0].bounces'),1);
  q('for(let i=0;i<150;i++) DFSim.step(1/60)');
  assert.equal(q('run.bullets.filter(b=>b.bone).length'),0);
  q("run.cards.resurrection=1;run.armor=0;const saved=barkRevive(op);");assert.equal(q('saved'),true);
  assert.equal(q('p.hp'),q('Math.round(p.max*.5)'));assert.equal(q('run.armor'),25);
  assert.equal(q('barkRevive(op)'),false);assert.equal(q('run.wave=6;barkRevive(op)'),true);
});

test('Toast previews the resolved safe destination and warns about a real mimic',()=>{
  const q=arena(2);
  q("run.wave=6;sessionSave.careerMenuUnlocked=true;const cache=Array.from({length:32},(_,i)=>({type:'random',id:'choice'+i,column:0})).find(n=>randomEncounter(run,n)==='treasure');");
  assert.equal(q('safetyMark(run,cache)'),true);
  assert.equal(q('run.treeState.randomCaches=(5-(run.seed>>>0)%5)%5;safetyMark(run,cache)'),false);
  q("DFOverhaul.takeNode(run,cache,r=>{run.pendingRoute=r});nextWave();const room=visitRoom();p.x=room.point.x;p.y=room.point.y;stepVisit(.01);");
  assert.equal(q('run.visit.warned'),true);
  q('interactVisit(op)');assert.equal(q('run.route.mimicFight'),true);
});

test('gear and artifacts use the stronger overlapping effect, and points can be mixed across branches',()=>{
  const q=arena(2);
  q("op.p.max=110;run.cards.scout=1;applyStartingTalents(run)");
  assert.equal(q('op.p.max'),110);
  assert.equal(q("run.tree={ability:1,weapon:1,equipment:2};trained('thick-coat') && trained('zoomies') && !trained('nose') && !trained('big-bone')"),true);
  const t=arena(0);
  t("run.throwStock.brick=4;run.cards.packrat=3;applyStartingTalents(run)");
  assert.equal(t('run.throwStock.brick'),4);
});

test('every eligible group of five Random caches contains one mimic and the first Jungle excludes them',()=>{
  const q=arena(2);
  assert.equal(q(`sessionSave.careerMenuUnlocked=true;
    const cache=Array.from({length:16},(_,i)=>({type:'random',id:'r'+i})).find(n=>randomEncounter(run,n)==='treasure');
    mimicCache(run,cache)`),false);
  assert.equal(q('run.wave=7;Array.from({length:15},(_,i)=>{run.treeState.randomCaches=i;return mimicCache(run,cache)}).filter(Boolean).length'),3);
});
