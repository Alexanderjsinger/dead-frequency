import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {createRun} from '../sim/headless.mjs';

function lab(type){
  const context=createRun(48291,{wave:14});
  const read=code=>vm.runInContext(code,context);
  context.subject=type;
  read(`obstacles=[];run.enemies=[];run.wire=null;run.barrels=[];run.zones=[];
    const op=run.squad[0];op.p.x=540;op.p.y=250;op.p.angle=Math.PI;
    addEnemy(subject,400,250,false,{});const e=run.enemies[0];e.angle=0;e.away=0;e.cooldown=0;
    const s=newEncounters[subject];`);
  return read;
}

for(const [type,action] of Object.entries({pizza:'deliver',car:'unload',influencer:'stream',mime:'wall',exterminator:'spray'})){
  test(type+' gives a full first tell, a recovery, and a named counter in the recap',()=>{
    const r=lab(type);
    r('stepEncounter(e,op,.01)');
    assert.equal(r('e.intent'),action);
    const tell=r('e.windup');assert(tell>=.4);
    r('stepEncounter(e,op,e.windup-.01)');assert(r('e.windup>0 && !e.recovery'));
    r('stepEncounter(e,op,.02);if(e.active)stepEncounter(e,op,e.active)');
    assert(r('e.recovery>=.4'));
    assert(r("deathClue(s.name).label===s.name && deathClue(s.name).tip===s.tip"));
  });
}

test('a Frenzied delivery throws two crossing boxes, and shooting one leaves an edible slice',()=>{
  const r=lab('pizza');
  r("e.frenzied=true;e.intent='deliver';resolveEncounter(e,op);e.intent='deliver';resolveEncounter(e,op);advanceEncounterObjects(.22)");
  assert.equal(r('run.boxes.length'),2);
  assert(r('run.boxes[0].y>e.y && run.boxes[1].y<e.y'));
  assert(r('encounterBullet(run.boxes[0]) && run.drops.at(-1).food==="slice"'));
  assert(r("op.p.hp=50;collectFieldDrops(.01,true);op.p.hp===50+s.slice"));
  r('advanceEncounterObjects(s.flight)');
  assert.equal(r('run.boxes.length'),0);
});

test('Clown Car caps living passengers, telegraphs the ram, exits and gives audible re-entry time',()=>{
  const r=lab('car');
  r("for(let i=0;i<4;i++){e.intent='unload';resolveEncounter(e,op)}");
  assert.equal(r("run.enemies.filter(c=>c.passenger).length"),6);
  r('e.recovery=0;stepEncounter(e,op,.01)');
  assert(r("e.intent==='ram' && e.windup===s.tell"));
  r('stepEncounter(e,op,s.tell);stepEncounter(e,op,s.pass);stepEncounter(e,op,s.recover);stepEncounter(e,op,s.lap)');
  assert(r('e.away>0'));
  r('encounterDefeat(e)'); assert.equal(r('run.drops.at(-1).coins'),8);
});

test('stream boosts, Frenzied healing, phone interruption and phone pickup',()=>{
  const r=lab('influencer');
  r("addEnemy('drifter',445,250);const ally=run.enemies.at(-1);ally.hp=20;e.frenzied=true;e.intent='stream';resolveEncounter(e,op)");
  assert(r('ally.hp>20 && ally.streamUntil===run.elapsed+5 && ally.streamOwner===e.actorId'));
  r('encounterHit(e,phonePoint(e))');assert(r('e.stun===2 && ally.streamUntil===0 && e.cutUntil>run.elapsed && !phoneExposed(e)'));
  assert(r("const balance=record.credits;encounterDefeat(e);collectFieldDrops(.01,true);record.credits===balance+s.phoneCoins"));
});

test('Mime freezes in view, pursues outside view, blocks bullets temporarily and warns before a slap',()=>{
  const r=lab('mime');
  r('const origin=e.x;e.cooldown=10;stepEncounter(e,op,.1)');assert(r('e.watched && e.gazeUntil>run.elapsed && e.x===origin'));
  r('op.p.angle=0;stepEncounter(e,op,.1)');assert(r('!e.watched && e.gazeUntil>run.elapsed && e.x>origin'));
  r("e.intent='wall';resolveEncounter(e,op)");assert(r('encounterBullet(run.mimeWalls[0])'));
  r('advanceEncounterObjects(s.wallLife)');assert.equal(r('run.mimeWalls.length'),0);
  r('op.p.x=e.x+25;e.recovery=e.cooldown=0;stepEncounter(e,op,.01)');
  assert(r("e.intent==='slap' && e.windup>=.4"));
  r('stepEncounter(e,op,e.windup)');assert(r('op.p.hp<op.p.max && e.recovery>0'));
  r("run.enemies=[];addEnemy('mime',410,250,false,{frenzied:true});op.p.x=510;op.p.angle=Math.PI");
  assert(r('run.enemies.length===2 && run.enemies.filter(mimeWatched).length===1'));
  const first=r('run.enemies.find(mimeWatched).actorId');r('run.elapsed+=s.swap');
  assert.notEqual(r('run.enemies.find(mimeWatched).actorId'),first);
});

test('Exterminator fire lights fuel, water clears it, rear shots prime one delayed blast',()=>{
  const r=lab('exterminator');
  r("e.intent='spray';resolveEncounter(e,op);stepEncounter(e,op,.1);run.barrels=[{x:e.x,y:e.y,r:15}];stepFieldFire(.01)");
  assert(r('run.barrels[0].spent && run.zones.some(z=>z.hostile)'));
  r('splashWater(e)');assert.equal(r('run.zones.length'),0);
  assert.equal(r('encounterHit(e,{dx:-1,dy:0})'),.22);
  assert(r('e.armorUntil>run.elapsed && !e.packGone'));
  r("addEnemy('drifter',e.x+15,e.y);const other=run.enemies.at(-1);other.hp=150;encounterHit(e,{dx:1,dy:0});encounterDefeat(e)");
  assert(r('e.packGone && e.ventUntil===run.elapsed+s.fuse && run.fuses.length===1 && run.fuses[0].fuse===1'));
  r('detonate(run.fuses[0])');assert(r('other.burning>0 && other.hp<150'));
});

test('Hospital introductions leave the keyboard operator clear of generated cover',()=>{
  for(const wave of [12,13,14])for(const seed of [1,11,48291]){
    const scene=createRun(seed,{wave});
    assert(vm.runInContext('openRolePoint(run.p,run.p.r)',scene),'W'+wave+' seed '+seed);
  }
});

test('lethal actions report their own names, including an Influencer-assisted kill',()=>{
  const cases={
    pizza:"e.intent='deliver';resolveEncounter(e,op);op.p.x=e.x;advanceEncounterObjects(.001)",
    car:"e.intent='ram';e.attackAngle=0;e.active=s.pass;op.p.x=e.x;stepEncounter(e,op,.001)",
    influencer:"addEnemy('drifter',e.x+15,e.y);const ally=run.enemies.at(-1);e.intent='stream';resolveEncounter(e,op);damagePlayer(ally.damage,op,'Drifter swing',ally)",
    mime:"e.intent='slap';op.p.x=e.x;resolveEncounter(e,op)",
    exterminator:"e.intent='spray';resolveEncounter(e,op);stepEncounter(e,op,.1)"
  };
  for(const [type,act] of Object.entries(cases)){
    const r=lab(type);
    r("op.p.hp=.1;op.invuln=run.armor=0;"+act);
    assert(r('op.p.hp===0 && deathClue(run.lastHit).label.includes(s.name)'),type);
  }
});
