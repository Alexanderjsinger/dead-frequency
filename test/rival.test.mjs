import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import {createRun} from '../sim/headless.mjs';

function fixture(){
  const ctx=createRun(48291);
  const exec=script=>vm.runInContext(script,ctx);
  exec(`const firstOwner=()=>sessionSave.operators[0].record;
    function loseTo(killer){
      sessionSave.relayRescued=true;
      const op=run.squad[0];op.invuln=0;run.armor=0;op.p.hp=1;
      damagePlayer(100,op,'test attack',killer);
    }
    function encounter(){
      run.openingActive=false;run.wave=run.rivalHunt.wave;run.budget=40;
      run.enemies=[];directorSpawn(null,true,[400,220]);return run.enemies[0];
    }
    addEnemy('drifter',200,200);loseTo(run.enemies.at(-1));begin();
  `);
  return exec;
}

test('Rival defeat replays from the paid checkpoint and settles once at the portal',()=>{
  const r=fixture();
  r(`mode='outpost';record.credits=50;DF_HEADLESS=false;buyHunt();buyHunt();DF_HEADLESS=true;`);
  assert.equal(r('firstOwner().credits'),40);
  assert.equal(r('checkpointFor().rivalHunt.paidFee'),10);
  r(`const named=encounter();const health=named.maxHp;const name=named.rival.name;
    rivalDefeated(named);const paidStop=DFSessionStore.clone(checkpointFor());`);
  assert.equal(r('paidStop.rivalHunt.state'),'seeking');
  assert.equal(r('firstOwner().career.rivalReceipt'),null);
  r(`resumeOperator();const replay=encounter();`);
  assert(r('name===replay.rival.name && replay.hp===health && run.rivalHunt.tracked'));
  r(`rivalDefeated(replay);const before=record.credits;bankHunt();bankHunt();`);
  assert.equal(r('record.credits-before'),40);
  r('DF_HEADLESS=false;DFOverhaul.saveCheckpoint(run,record);DF_HEADLESS=true;resumeOperator();bankHunt()');
  assert.equal(r('record.credits-before'),40);
  assert.equal(r('run.rivalHunt.state'),'paid');
  assert.equal(r('record.career.rival'),null);
});

for(const reason of ['death','quit','abandon']){
  test('pending untracked bounty banks once on '+reason,()=>{
    const r=fixture();
    r(`const named=encounter();rivalDefeated(named);const before=record.credits;endRun('${reason}');endRun('${reason}');`);
    assert.equal(r('firstOwner().credits-before'),20);
    assert.equal(r('firstOwner().career.rivalReceipt.amount'),20);
    assert.equal(r('checkpointFor()'),null);
  });
}

test('posthumous projectile credits its individual, caps level three and keeps operator slots isolated',()=>{
  const r=fixture();
  for(const level of [2,3,3]){
    r(`{const enemy=encounter(),bolt={x:0,y:0,killer:threatOwner(enemy)};run.enemies=[];loseTo(bolt);}`);
    assert.equal(r('firstOwner().career.rival.level'),level);
    r('begin()');
  }
  r('const survivor=record.career.rival.id;loseTo({x:1,y:1})');
  assert.equal(r('firstOwner().career.rival.id'),r('survivor'));
  assert.equal(r('sessionSave.operators[1].record.career.rival'),null);
  r('begin();run.daily=true;loseTo({type:"ram",x:2,y:2});');
  assert.equal(r('firstOwner().career.rival.id'),r('survivor'));
  r('begin();run.practice=true;loseTo({type:"ram",x:2,y:2});');
  assert.equal(r('firstOwner().career.rival.id'),r('survivor'));
});

test('both W20 bosses keep their own IDs and only the recorded boss is marked',()=>{
  const r=fixture();
  r(`loseTo({type:'raptor',x:300,y:300});begin();run.wave=20;run.enemies=[];run.openingActive=false;startBoss();`);
  assert.equal(r('run.rivalHunt.wave'),20);
  assert.equal(r('run.enemies.find(e=>e.rival).type'),'raptor');
  assert.equal(r('run.enemies.filter(e=>e.rival).length'),1);
});

test('Sailor telegraphs at the locked position, Phantom responds once to stalling, Archaeologist settles a sale once',()=>{
  const r=fixture();
  r(`run.wave=7;run.openingActive=false;run.enemies=[];run.budget=30;directorSpawn(null,true,[400,250]);
    const sailor=run.enemies[0],op=run.squad[0];obstacles=[];Object.assign(op.p,{x:440,y:250});op.invuln=0;
    stepContactEnemy(sailor,op,.01);stepContactEnemy(sailor,op,2);stepContactEnemy(sailor,op,.01);`);
  assert(r('sailor.type==="sailor" && sailor.intent==="bottle" && sailor.windup>=.4'));
  r('op.p.x+=160;const hp=op.p.hp;stepContactEnemy(sailor,op,1)');
  assert.equal(r('op.p.hp'),r('hp'));
  r('run.wave=26;stepContacts(20);op.p.x-=80;stepContacts(20)');
  assert(!r('run.phantomCalled'));
  r('stepContacts(15);stepContacts(100)');
  assert.equal(r('run.enemies.filter(e=>e.type==="phantom").length'),1);
  r("mode='outpost';run.stock.amber=2;run.stock.fossil=1;const wallet=record.credits;sellFinds();sellFinds()");
  assert.equal(r('record.credits-wallet'),46);
});

test('legacy checkpoint hydration retains the stop and discards malformed optional hunt data',()=>{
  const r=fixture();
  assert(r(`DFSessionStore.validCheckpoint({hero:0,wave:1,version:'playtest-1',squad:[{}],seed:1,rivalHunt:{wave:1}},0).rivalHunt===null`));
  assert(r('DF.hydrate({career:{rival:{wave:1}}}).career.rival===null'));
});

test('an owned fire chain preserves its killer, while a player-fired barrel has no Rival owner',()=>{
  const r=fixture();
  r(`const enemy=encounter();const owner=threatOwner(enemy);
    const op=run.squad[0];obstacles=[];Object.assign(op.p,{x:180,y:180,hp:1});op.invuln=0;run.armor=0;
    const drum={x:180,y:180,r:15};run.barrels=[drum];
    run.zones=[{x:180,y:180,r:25,kind:'fire',killer:owner}];stepFieldFire(.01);`);
  assert.equal(r('firstOwner().career.rival.level'),2);
  r(`begin();obstacles=[];const barrel={x:run.p.x,y:run.p.y,r:15};run.barrels=[barrel];run.p.hp=1;run.squad[0].invuln=0;explodeBarrel(barrel)`);
  assert.equal(r('firstOwner().career.rival.level'),2);
});
