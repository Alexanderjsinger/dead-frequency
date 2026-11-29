// Headless run: load the browser scripts with stubbed DOM and step a scripted operator.
// Usage: node sim/headless.mjs [seed]
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';

const seed = Number(process.argv[2] ?? 48291) >>> 0;
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function makeContext() {
  const ctx = {fillStyle:'', strokeStyle:'', font:'', lineWidth:1, globalAlpha:1};
  const proxy = new Proxy(ctx, {
    get(target, prop) {
      if (typeof prop === 'symbol') return undefined;
      if (prop in target) return target[prop];
      return () => proxy;
    },
    set(target, prop, value) {
      target[prop] = value;
      return true;
    }
  });
  return proxy;
}

function element(tag = 'div') {
  const node = {
    tag,
    style: {setProperty() {}, getPropertyValue() { return ''; }, filter:''},
    dataset: {}, hidden: false, textContent: '', innerHTML: '',
    disabled: false, value: '', max: 100, className: '', id: '', type: 'button',
    width: tag === 'canvas' ? 1120 : 64, height: tag === 'canvas' ? 640 : 34,
    children: [],
    classList: {toggle() {}, add() {}, remove() {}, contains() { return false; }},
    setAttribute() {},
    getAttribute() { return ''; },
    addEventListener() {},
    removeEventListener() {},
    append(...nodes) { node.children.push(...nodes); },
    appendChild(child) { node.children.push(child); return child; },
    replaceChildren(...nodes) { node.children = [...nodes]; },
    focus() {}, click() {}, close() {}, showModal() {},
    getContext() { return makeContext(); },
    querySelector() { return element('canvas'); },
    querySelectorAll() { return [0, 1, 2, 3].map(() => element('button')); }
  };
  Object.defineProperty(node, 'childElementCount', {get() { return node.children.length; }});
  Object.defineProperty(node, 'firstElementChild', {get() { return node.children[0] || null; }});
  return node;
}

export function createRun(seedValue, options = {}) {
  const store = new Map();
  const ids = new Map();
  const sandbox = {
    console,
    Math,
    Number,
    String,
    JSON,
    Object,
    Array,
    Set,
    Map,
    Promise,
    URLSearchParams,
    performance: {now: () => sandbox.clock || 0},
    clock: 0,
    DF_HEADLESS: true,
    DF_LOCK_INTENT: true,
    DF_SEED: seedValue,
    DF_WAVE: options.wave || 0,
    DF_BOSS_NOW: !!options.boss,
    DF_ELITE: options.elite || '',
    DF_ROUTE: options.route || '',
    DF_NOHAZARD: !!options.nohazard,
    setTimeout,
    clearTimeout,
    addEventListener() {},
    removeEventListener() {}
  };
  sandbox.globalThis = sandbox;
  sandbox.window = sandbox;
  sandbox.location = {protocol:'http:', host:'127.0.0.1', search:`?seed=${seedValue}`};
  sandbox.localStorage = {
    getItem: key => store.has(key) ? store.get(key) : null,
    setItem: (key, value) => store.set(key, String(value)),
    removeItem: key => store.delete(key)
  };
  sandbox.document = {
    body: element('body'),
    documentElement: element('html'),
    getElementById(id) {
      if (!ids.has(id)) {
        const node = element(id === 'arena' ? 'canvas' : 'div');
        node.id = id;
        if (id === 'arena') { node.width = 1120; node.height = 640; }
        ids.set(id, node);
      }
      return ids.get(id);
    },
    createElement: tag => element(tag),
    createTextNode: text => ({textContent: text}),
    addEventListener() {},
    querySelectorAll: () => []
  };
  sandbox.WebSocket = class {
    constructor() { this.readyState = 3; }
    addEventListener() {}
    send() {}
    close() {}
  };
  sandbox.requestAnimationFrame = () => 0;
  sandbox.cancelAnimationFrame = () => {};
  vm.createContext(sandbox);
  const files = [
    'dist/data/audio.js',
    'dist/audio-mixer.js',
    'dist/audio-events.js',
    'dist/audio-world.js',
    'dist/data/enemies.js',
    'dist/data/waves.js',
    'dist/data/armory.js',
    'dist/data/onboarding.js',
    'dist/data/characters.js',
    'dist/signature.js',
    'dist/data/rooms.js',
    'dist/overhaul.js',
    'dist/rival.js',
    'dist/boss-phases.js',
    'dist/encounters.js',
    'dist/enemy-roles.js',
    'dist/field-interactions.js',
    'dist/field-systems.js',
    'dist/terrain.js',
    'dist/progression.js',
    'dist/net.js',
    'dist/session-store.js',
    'dist/first-session.js',
    'dist/art.js',
    'dist/jungle-field-art.js',
    'dist/game.js'
  ];
  for (const file of files) {
    vm.runInContext(fs.readFileSync(path.join(root, file), 'utf8'), sandbox, {filename: file});
  }
  sandbox.DFSim.begin();
  return sandbox;
}

function play(seedValue, options = {}) {
  const sandbox = createRun(seedValue, options);
  const dt = 1 / 60;
  const frames = options.frames || 60 * 60;
  for (let frame = 0; frame < frames; frame++) {
    sandbox.clock = frame * dt * 1000;
    const turn = frame * dt;
    if (sandbox.DFSim.mode === 'play') {
      sandbox.DFSim.setIntent(0, {
        move: {x: Math.cos(turn * 0.8), y: Math.sin(turn * 0.8)},
        aim: null,
        fire: true
      });
      sandbox.DFSim.step(dt);
      if (sandbox.DFSim.run.exit) sandbox.DFSim.enterFieldExit();
    } else if (sandbox.DFSim.mode === 'upgrade') {
      const offer = sandbox.DFSim.run.offers?.[0];
      if (offer) offer[2](sandbox.DFSim.run);
      sandbox.DFSim.nextWave(1);
    } else if (sandbox.DFSim.mode === 'reward') {
      sandbox.DFSim.run.owned.add('Arc carbine');
      sandbox.DFSim.nextWave(1);
    } else if (sandbox.DFSim.mode === 'outpost') {
      sandbox.DFSim.nextWave(1);
    } else break;
  }
  const run = sandbox.DFSim.run;
  const hp = Math.ceil(run.squad[0].p.hp);
  return {seed: seedValue, kills: run.kills, wave: run.wave, hp, mode: sandbox.DFSim.mode, sandbox};
}

function probe(wave) {
  const result = play(seed, {wave, boss: true, frames: 2});
  return result.sandbox;
}

const isCli = process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1]);
if (!isCli) {
  // imported by sim/run.mjs
} else if (process.argv.includes('--sample')) {
  for (const wave of [1, 6, 7]) {
    const sample = play(seed, {wave, frames: 60 * 20});
    const run = sample.sandbox.DFSim.run;
    const alive = {};
    for (const enemy of run.enemies) alive[enemy.type] = (alive[enemy.type] || 0) + 1;
    console.log(`wave ${wave} ${run.region.name} alive ${JSON.stringify(alive)}`);
  }
  process.exit(0);
} else if (process.argv.includes('--bosses')) {
  for (const wave of [5, 10, 15, 20, 25]) {
    const sandbox = probe(wave);
    const names = sandbox.DFSim.run.enemies.map(enemy => enemy.type).join(', ');
    const region = sandbox.DFSim.run.region.name;
    console.log(`wave ${wave} ${region}: ${names}`);
  }
  const win = play(seed, {wave: 25, boss: true, frames: 1});
  for (const enemy of win.sandbox.DFSim.run.enemies) enemy.hp = 0;
  win.sandbox.DFSim.step(1 / 60);
  win.sandbox.DFSim.enterFieldExit();
  console.log(`wave 25 clear mode: ${win.sandbox.DFSim.mode} wins ${win.sandbox.DFSim.run ? '' : ''}`);
  process.exit(win.sandbox.DFSim.mode === 'victory' ? 0 : 1);
} else {
const first = play(seed);
const second = play(seed);
console.log(`headless seed ${first.seed}: kills ${first.kills}, wave ${first.wave}, hp ${first.hp}, mode ${first.mode}`);
console.log(`headless seed ${second.seed}: kills ${second.kills}, wave ${second.wave}, hp ${second.hp}, mode ${second.mode}`);
if (first.kills !== second.kills || first.wave !== second.wave || first.hp !== second.hp) {
  console.error('same seed produced different results');
  process.exit(1);
}
}
