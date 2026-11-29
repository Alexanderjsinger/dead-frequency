import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {createRun} from '../sim/headless.mjs';

const probes={
  vitality:'run.p.max',
  plating:'run.armor',
  bandolier:'addReserve(run,9999);run.reserve',
  grenadier:'run.throwStock.brick',
  footwork:'dodge();-op.dodge',
  lifeline:'run.squad[1].p.hp=0;run.squad[1].down=10;Object.assign(run.squad[1].p,{x:op.p.x,y:op.p.y});stepOperators(.1);10-run.squad[1].down',
  beam:'flashlightScale(run)',
  conduit:'DFOverhaul.noteKill(run,{},false);run.meter',
  uplink:'DFOverhaul.callResupply(run,record);-run.resupplyReadyAt',
  knuckles:"obstacles=[];addEnemy('drifter',op.p.x+20,op.p.y);const enemy=run.enemies.at(-1);enemy.hp=500;DFOverhaul.swing(run,op,[enemy]);500-enemy.hp"
};
function game(){
  const sandbox=createRun(48291);
  return code=>vm.runInContext(code,sandbox);
}
const keys=game()('Object.keys(DFArmory.vitals)');
for(const key of keys) test('buying '+key+' changes its named field effect',()=>{
  assert.ok(probes[key],'missing effect check');
  function measure(buy){
    const q=game();
    q("playMode='duo';record.credits=10000;record.career.cores=1;mode='bunker'");
    if(buy){
      assert.equal(q('DFOverhaul.buyVital(record,'+JSON.stringify(key)+')'),true);
      assert.equal(q('record.career.cores'),0);
      assert.equal(q('record.credits'),10000-q('DFArmory.vitals.'+key+'.baseCredits'));
    }
    q('saveRecord();begin();const op=run.squad[0]');
    return q(probes[key]);
  }
  assert.ok(measure(true)>measure(false));
});
test('rank five grants two dodges and recharges them in sequence',()=>{
  const q=game();
  q('run._vitals.footwork=5;const op=run.squad[0];dodge();op.roll=0;dodge();op.roll=0;dodge()');
  assert.equal(q('op.roll'),0);
  assert.ok(q('op.secondDodge>op.dodge'));
  q('stepOperators(op.dodge+.001);dodge()');
  assert.ok(q('op.roll>0'));
});
test('a boss payout survives replay from before and after the kill; depth pays separately',()=>{
  const q=game();
  q("DF_HEADLESS=false;run.wave=5;DFOverhaul.saveCheckpoint(run,record);const before=checkpointFor();bankBossCore()");
  assert.equal(q('DFSessionStore.load(localStorage).operators[0].record.career.cores'),1);
  q('selectCareer(0);run=DFOverhaul.restore(before,makeOperator,W);bankBossCore();bankClearBonus();DFOverhaul.saveCheckpoint(run,record)');
  assert.equal(q('record.career.cores'),2);
  q('selectCareer(0);run=DFOverhaul.restore(checkpointFor(),makeOperator,W);bankClearBonus()');
  assert.equal(q('record.career.cores'),2);
  q('bankBossCore()');assert.equal(q('record.career.cores'),3);
});
