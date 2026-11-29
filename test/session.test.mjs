import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

function fixture(entries = {}) {
  const values = new Map(Object.entries(entries).map(([key,value])=>[key,JSON.stringify(value)]));
  const storage = {getItem:key=>values.get(key) ?? null, setItem:(key,value)=>values.set(key,value)};
  const context = vm.createContext({});
  for (const file of ['progression.js','session-store.js']) {
    vm.runInContext(fs.readFileSync(new URL('../dist/'+file,import.meta.url),'utf8'),context);
  }
  return {storage, api:vm.runInContext('DFSessionStore',context)};
}

const legacy = {best:8,total:54,credits:320,xp:88,career:{style:'noir',armory:{owned:['Service pistol'], blueprints:['Arc carbine']}}};
const mack = {version:'playtest-1',hero:3,wave:4,seed:123,squad:[{}]};
test('legacy wealth goes to Trainer while Mack keeps the active legacy run', () => {
  const {api,storage} = fixture({'dead-frequency-v2':legacy,'dead-frequency-run':mack});
  const own = api.load(storage);
  assert.equal(own.operators[0].record.credits,320);
  assert.equal(own.operators[0].record.career.armory.blueprints[0],'Arc carbine');
  assert.equal(own.operators[3].record.credits,0);
  assert.equal(own.operators[3].checkpoint.hero,3);
  assert.equal(api.read(own,2).career.style,'noir');
  assert.equal(api.load(storage).operators[0].record.credits,320);
});
test('working progress stays isolated until committed with its checkpoint', () => {
  const {api,storage} = fixture();
  const doc = api.load(storage);
  const record = api.read(doc,3);
  record.credits = 41;
  assert.equal(api.read(doc,3).credits,0);
  assert.equal(api.commit(storage,doc,3,record,mack),true);
  assert.equal(api.load(storage).operators[3].record.credits,41);
  record.credits += 80;
  assert.equal(api.load(storage).operators[3].record.credits,41);
  assert.equal(api.load(storage).operators[3].checkpoint.wave,4);
  assert.equal(api.load(storage).operators[0].record.credits,0);
  assert.equal(api.commit(storage,doc,3,record,null),true);
  assert.equal(api.load(storage).operators[3].checkpoint,null);
  assert.equal(api.load(storage).operators[3].record.credits,121);
});

test('saving another operator from a previously opened tab preserves the first operator', () => {
  const {api,storage} = fixture();
  const first = api.load(storage);
  const second = api.load(storage);
  const trainer = api.read(first,0);
  const mackCareer = api.read(second,3);
  trainer.credits = 17;
  mackCareer.credits = 25;
  api.commit(storage,first,0,trainer);
  api.commit(storage,second,3,mackCareer,mack);
  const saved = api.load(storage);
  assert.equal(saved.operators[0].record.credits,17);
  assert.equal(saved.operators[3].record.credits,25);
  assert.equal(saved.operators[3].checkpoint.wave,4);
});

test('sound defaults on and an explicit mute survives reloading and other saves', () => {
  const {api,storage} = fixture();
  const early = api.load(storage);
  assert.equal(early.device.sound,true);
  assert.equal(api.setSound(storage,api.load(storage),false),true);
  const record = api.read(early,0);
  record.credits = 22;
  assert.equal(api.commit(storage,early,0,record),true);
  const saved = api.load(storage);
  assert.equal(saved.device.sound,false);
  assert.equal(saved.operators[0].record.credits,22);
});
