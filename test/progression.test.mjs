import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const context = {console, Math, globalThis: null};
context.globalThis = context;
vm.createContext(context);
vm.runInContext(fs.readFileSync(new URL('../dist/progression.js', import.meta.url), 'utf8'), context);
const {DF} = context;

test('an older save starts at zero wins', () => {
  const record = DF.hydrate({best: 2, total: 4, credits: 0, xp: 10, scores: []});
  assert.equal(record.career.wins, 0);
  const kept = DF.hydrate({best: 25, total: 400, credits: 3, xp: 10, scores: [], career: {wins: 2, style: 'signal', contracts: {}, mastery: {}}});
  assert.equal(kept.career.wins, 2);
  assert.equal(kept.xp, 10);
});

test('a fresh record keeps the field signal and no relics', () => {
  const record = DF.hydrate(null);
  assert.equal(record.career.style, 'signal');
  assert.equal(record.career.relic, null);
  assert.equal(DF.masteryBonus(record.career, 'Service pistol'), 0);
});

test('an older save keeps xp, credits, and scores', () => {
  const record = DF.hydrate({
    best: 4,
    total: 30,
    credits: 12,
    xp: 80,
    scores: [
      {score: 400, wave: 4, kills: 10, hero: 'Popeye'},
      {score: 300, wave: 3, kills: 8, hero: 'Betty Boop'},
      {score: 200, wave: 2, kills: 4, hero: 'Felix the Cat'},
      {score: 1, wave: 1, kills: 1, hero: 'Nobody'}
    ]
  });
  assert.equal(record.xp, 80);
  assert.equal(record.credits, 12);
  assert.equal(record.scores.length, 3);
  assert.deepEqual(record.scores.map(row => row.hero), ['Harrow', 'Vesper', 'Nox']);
  assert.equal(record.career.style, 'signal');
});

test('contracts unlock their relic once and only once', () => {
  const record = DF.blankRecord();
  const run = {kills: 25, wave: 3, spent: 0, duoClears: 0};
  const first = DF.review(record, run);
  assert.equal(JSON.stringify(first.map(contract => contract.id)), JSON.stringify(['kills25']));
  assert.equal(DF.relicOwned(record.career, 'medic'), true);
  assert.equal(DF.review(record, run).length, 0);
});

test('a boss kill, a spending spree, and a duo run open the rest of the kit', () => {
  const record = DF.blankRecord();
  record.career.bosses = 1;
  const run = {kills: 4, wave: 8, spent: 100, duoClears: 3};
  const fresh = DF.review(record, run).map(contract => contract.relic).sort();
  assert.equal(JSON.stringify(fresh), JSON.stringify(['flare', 'iron', 'mags', 'scout']));
});

test('weapon mastery adds one damage per 40 kills and stops at 6', () => {
  const career = DF.blankCareer();
  career.mastery['Scout rifle'] = 39;
  assert.equal(DF.masteryBonus(career, 'Scout rifle'), 0);
  career.mastery['Scout rifle'] = 80;
  assert.equal(DF.masteryBonus(career, 'Scout rifle'), 2);
  career.mastery['Scout rifle'] = 10000;
  assert.equal(DF.masteryBonus(career, 'Scout rifle'), 6);
});

test('a relic that was never earned is dropped on load', () => {
  const record = DF.hydrate({best: 1, total: 1, credits: 0, xp: 0, career: {relic: 'iron', contracts: {}}});
  assert.equal(record.career.relic, null);
});

test('applyRelic changes the run only for an owned relic', () => {
  const record = DF.blankRecord();
  record.career.contracts.boss = true;
  record.career.relic = 'iron';
  const run = {damage: 26, reserve: 84, stock: {z: 0}, throwStock: {molotov: 0}, squad: [{p: {hp: 100, max: 100}}]};
  DF.applyRelic(run, record.career);
  assert.equal(run.damage, 34);
  DF.applyRelic(run, {...record.career, relic: 'medic'});
  assert.equal(run.stock.z, 0);
});

test('leaderboard hydration keeps scores for the new and retired operators', () => {
  const saved = DF.blankRecord();
  const names = ['Trainer','Hood','Big Mac','Mack','Toast','Harrow','Vesper','Nox'];
  saved.scores = names.map((hero,index) => ({hero, score:100-index, wave:2, kills:12}));
  assert.deepEqual(DF.hydrate(saved).scores.map(row => row.hero),names);
});

test('artifact migration keeps a valid legacy selection and caps the chosen slots at three', () => {
  const saved = DF.blankRecord();
  saved.career.relic = 'iron';
  saved.career.contracts.boss = true;
  saved.career.loadout.cards = ['medic','medic','invalid','scout'];
  saved.career.cards = {medic:1,scout:2,mags:1};
  const career = DF.hydrate(saved).career;
  assert.deepEqual(Array.from(career.loadout.cards),['medic','scout','iron']);
  assert.equal(career.relic,null);
  assert.equal(DF.artifactRank(career,'mags'),1);
  assert.equal(DF.artifactRank(career,'iron'),1);
  assert.deepEqual(Array.from(DF.selectedArtifacts(career,['iron','medic','scout','mags'])),['iron','medic','scout']);
});
