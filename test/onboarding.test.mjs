import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {createRun} from '../sim/headless.mjs';

test('a nearby runner teaches dodge once, only to this operator, without banking combat earnings', () => {
  const game=createRun(7781);
  const read=source=>vm.runInContext(source,game);
  read("run.enemies=[{type:'runner',x:run.p.x+60,y:run.p.y}];");
  assert.equal(read("discoverControls().includes('dodge')"),false);
  read('run.wave=2; record.credits+=50');
  assert.equal(read("discoverControls().includes('dodge')"),true);
  assert.equal(read("DFSessionStore.load(profileStorage).operators[run.hero].record.credits"),read('record.credits-50'));
  assert.equal(read("DFSessionStore.load(profileStorage).operators[(run.hero+1)%4].record.career.seenControls.length"),0);
  read('selectCareer(run.hero); run.lesson=null; discoverControls()');
  assert.equal(read("record.career.seenControls.includes('dodge')"),true);
  assert.equal(read('run.lesson'),null);
});
