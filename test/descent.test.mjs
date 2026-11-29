import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

function load() {
  const context = {console, Math, globalThis: null};
  context.globalThis = context;
  vm.createContext(context);
  for (const file of ['dist/data/waves.js', 'dist/data/armory.js', 'dist/overhaul.js']) {
    vm.runInContext(fs.readFileSync(new URL('../' + file, import.meta.url), 'utf8'), context);
  }
  return context.DFOverhaul;
}

test('a kill pays from the act economy and the combo only counts half', () => {
  const overhaul = load();
  const run = {wave: 1, streak: 5, comboKills: 6, route: {}, distortions: []};
  const pay = overhaul.payKill(run, {type: 'drifter', elite: null, maxHp: 40}, ['broadcast'], ['saint'], ['volt']);
  assert.equal(pay > 0, true);
  const quiet = overhaul.payKill({...run, comboKills: 0, streak: 1}, {type: 'drifter', elite: null, maxHp: 40}, ['broadcast'], ['saint'], ['volt']);
  assert.equal(pay > quiet, true);
});

test('a checkpoint restore keeps the wave and the distortions', () => {
  const overhaul = load();
  const snap = overhaul.restore({
    version: overhaul.version, wave: 7, seed: 99, weapon: 'Service pistol', hero: 0,
    reserve: 40, armor: 10, score: 500, kills: 20, distortions: ['hunger'], bands: ['ember'],
    owned: ['Service pistol'], squad: [{hero: 0, hp: 70, max: 100, ammo: 8}]
  }, () => ({hero: 0, p: {hp: 100, max: 100, x: 10, y: 10, r: 14, speed: 200, angle: 0}, ammo: 12, powers: {}, intent: {}}), 1120);
  assert.equal(snap.wave, 7);
  assert.deepEqual(snap.distortions, ['hunger']);
  assert.equal(snap.squad[0].p.hp, 70);
});

test('old wins become cleared cycles and the pistol stays owned', () => {
  const overhaul = load();
  const career = overhaul.ensureCareer({wins: 2});
  assert.equal(career.cyclesCleared, 2);
  assert.equal(career.armory.owned.includes('Service pistol'), true);
  assert.equal(career.cores, 0);
});

test('a crusade map only opens the roads that leave the room you are in', () => {
  const overhaul = load();
  const run = {wave: 0, seed: 48291};
  const map = overhaul.ensureMap(run);
  assert.equal(map.floors.length, 5);
  assert.equal(map.floors[4].length, 1);
  assert.equal(map.floors[4][0].type, 'boss');
  for (const floor of map.floors.slice(0, 4)) {
    for (const node of floor) assert.equal(node.links.length > 0, true);
  }
  const opening = overhaul.choicesFrom(run);
  assert.equal(opening.length, map.floors[0].length);
  run.mapPath = [opening[0].id];
  run.wave = 1;
  const next = overhaul.choicesFrom(run);
  assert.deepEqual(next.map(node => node.id), opening[0].links);
  const wild = overhaul.routeFor('wild');
  assert.deepEqual([...wild.extra], ['warden']);
  assert.equal(overhaul.routeFor('treasure').cache, 36);
  assert.equal(overhaul.routeFor('merchant').merchant, true);
});
