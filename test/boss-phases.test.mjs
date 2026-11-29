import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import {createRun} from '../sim/headless.mjs';

function room(wave){
  const ctx=createRun(48291,{wave,boss:true});
  ctx.DFSim.step(1/60);
  return code=>vm.runInContext(code,ctx);
}

for(const [wave,ids] of [[5,['gatekeeper']],[10,['choir']],[15,['ram']],[20,['inlawBoss','raptor']],[25,['broadcast']]]){
  test('W'+wave+' scheduled bosses have independent 65% and 30% gates and a defeat frame',()=>{
    const r=room(wave);
    for(const id of ids){
      r(`globalThis.e=run.enemies.find(e=>e.type==='${id}')`);
      assert.equal(r('e.bossPhase'),0);
      for(const [ratio,phase] of [[.651,0],[.65,1],[.301,1],[.30,2]]){
        r(`e.hp=e.maxHp*${ratio};advanceBoss(e)`);assert.equal(r('e.bossPhase'),phase);
      }
      r('bossDefeat(e)');assert.equal(r('run.bossPoses.at(-1).type'),id);
    }
  });
}

test('Bush burns ferns, emits an expanding ring and can be doused after the original water is spent',()=>{
  const r=room(5);r('const e=run.enemies[0],p=run.p;run.barrels=[];obstacles=[];tellBossMove(e,"fern",p);launchBossMove(e);');
  assert.equal(r('run.zones.at(-1).kind'),'fire');
  r('bossPhaseChange(e,1);tellBossMove(e,"ring",p);launchBossMove(e);stepBossField(.1)');
  assert(r('run.bossRings[0].r>0'));
  r('bossPhaseChange(e,2);const before=e.hp;hurtEnemy(e,1);const dry=before-e.hp; splashWater(run.barrels.at(-1));const soaked=e.hp;hurtEnemy(e,1)');
  assert(r('e.stun>0 && soaked-e.hp>dry && dry>0'));
});

test('Cheeseburger loses its shield, drips cheese, spreads fire and drops a full heal',()=>{
  const r=room(10);r('const e=run.enemies[0],p=run.p;let hp=e.hp;hurtEnemy(e,10,{hit:true});const shield=hp-e.hp;bossPhaseChange(e,1);hp=e.hp;hurtEnemy(e,10,{hit:true});');
  assert(r('hp-e.hp>shield'));
  r('tellBossMove(e,"cheese",p);launchBossMove(e);bossPhaseChange(e,2);tellBossMove(e,"pickles",p);launchBossMove(e)');
  r('stepBossField(bossRules.greaseSpread*bossRules.spreadDelay)');
  assert(r('run.zones.some(z=>z.kind==="cheese") && run.zones.filter(z=>z.kind==="fire").length>1 && run.acid.length===bossRules.pickleAngles.length'));
  r('bossDefeat(e);p.hp=1;collectFieldDrops(0,true)');assert(r('p.hp===p.max'));
});

test('explosions interrupt a raging Bigfoot, and the W20 pair drop their own rewards',()=>{
  const r=room(15);r('const e=run.enemies[0];bossPhaseChange(e,2);e.charge=1;roleBlast(e,10);bossDefeat(e);collectFieldDrops(0,true)');
  assert(r('e.stun>0 && !e.charge && run.stock.fossil===1'));
  const w=room(20);w('const mother=run.enemies.find(e=>e.type==="inlawBoss"),raptor=run.enemies.find(e=>e.type==="raptor");bossDefeat(mother);bossDefeat(raptor);collectFieldDrops(0,true)');
  assert(w('record.career.cards.iron && run.stock.amber===1 && run.stock.fossil===1'));
});

test('Raptor calls exactly two flankers, then telegraphs a coordinated pack charge',()=>{
  const r=room(20);r('const e=run.enemies.find(e=>e.type==="raptor"),op=run.squad[0];obstacles=[];op.p.x=e.x-90;op.p.y=e.y;bossPhaseChange(e,1);const announced=e.flankSites.map(p=>({...p}));e.recovery=0;stepBossMove(e,op,.01);hurtEnemy(e,1);stepBossMove(e,op,1);');
  assert.equal(r('run.enemies.filter(p=>p.packId===e.actorId).length'),2);
  assert(r('!e.flankSites && announced.every(site=>run.enemies.some(p=>p.packId===e.actorId && p.x===site.x && p.y===site.y))'));
  r('bossPhaseChange(e,2);e.recovery=0;stepBossMove(e,op,.01)');
  assert(r('e.intent==="hunt" && run.enemies.filter(p=>p.packId===e.actorId).every(p=>p.intent==="pounce" && p.windup>=.4)'));
});
