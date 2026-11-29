// Headless balance runs. Writes reports/sim-<date>.json and reports/sim.html.
// Usage: node sim/run.mjs --runs=50 --policy=average|cautious|aggressive
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRun} from './headless.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const runs = Number(process.argv.find(arg => arg.startsWith('--runs='))?.split('=')[1] || 50);
const policy = process.argv.find(arg => arg.startsWith('--policy='))?.split('=')[1] || 'average';
const seeds = Array.from({length: runs}, (_, index) => 1000 + index * 17);
const started = Date.now();

function nearest(run) {
  const me = run.squad[0].p;
  return run.enemies.filter(enemy => enemy.hp > 0)
    .sort((a, b) => Math.hypot(a.x - me.x, a.y - me.y) - Math.hypot(b.x - me.x, b.y - me.y))[0];
}

function steer(run, policyName, turn) {
  const me = run.squad[0].p;
  const threat = nearest(run);
  let move = {x: Math.cos(turn * 0.8), y: Math.sin(turn * 0.8)};
  if (threat && policyName !== 'average') {
    const dx = threat.x - me.x;
    const dy = threat.y - me.y;
    const len = Math.hypot(dx, dy) || 1;
    const hold = policyName === 'cautious' ? 240 : policyName === 'aggressive' ? 80 : 150;
    if (policyName === 'aggressive') move = {x: dx / len, y: dy / len};
    else if (len < hold) move = {x: -dx / len, y: -dy / len};
    else move = {x: dx / len * .35, y: dy / len * .35};
    if (threat.windup && policyName !== 'aggressive') move = {x: -dy / len, y: dx / len};
    if (threat.type === 'spitter' && policyName !== 'aggressive') move = {x: dx / len, y: dy / len};
  }
  return {
    move,
    aim: null,
    fire: true,
    dodge: !!(threat && Math.hypot(threat.x - me.x, threat.y - me.y) < (policyName === 'cautious' ? 90 : 60))
  };
}

function one(seed) {
  const sandbox = createRun(seed);
  const dt = 1 / 60;
  const startHp = sandbox.DFSim.run.squad[0].p.max;
  let hpLost = 0;
  let lastHp = startHp;
  const waves = [];
  let waveStart = 0;
  let deaths = {};
  for (let frame = 0; frame < 60 * 150; frame++) {
    const sim = sandbox.DFSim;
    const run = sim.run;
    if (sim.mode === 'upgrade') {
      const offer = policy === 'cautious' ? run.offers?.[2] || run.offers?.[0] : run.offers?.[0];
      if (offer) offer[2](run);
      waves.push({wave: run.wave, seconds: (frame - waveStart) / 60, hp: Math.ceil(run.squad[0].p.hp)});
      waveStart = frame;
      sim.nextWave(1);
      continue;
    }
    if (sim.mode === 'reward') {
      if (run.rewardWeapon) {
        run.owned.add(run.rewardWeapon);
        run.reserve += run.rewardAmmo || 0;
      }
      sim.nextWave(1);
      continue;
    }
    if (sim.mode === 'biome-clear') {
      sandbox.continuePastGatekeeper(true);
      sim.nextWave(1);
      continue;
    }
    if (sim.mode === 'route' || sim.mode === 'outpost') {
      sim.nextWave(1);
      continue;
    }
    if (sim.mode !== 'play') break;
    sim.setIntent(0, steer(run, policy, frame * dt));
    sim.step(dt);
    if (sim.run.exit) sim.enterFieldExit();
    const hp = run.squad[0].p.hp;
    if (hp < lastHp) hpLost += lastHp - hp;
    lastHp = hp;
    if (sim.mode === 'dead' || sim.mode === 'victory') {
      waves.push({wave: run.wave, seconds: (frame - waveStart) / 60, hp: Math.ceil(hp)});
      break;
    }
  }
  const run = sandbox.DFSim.run;
  return {seed, xp:vm.runInContext("record.xp-run.startXp",sandbox), wave: run.wave, credits:run.creditsEarned, kills: run.kills, hpLost: Math.round(hpLost), won: sandbox.DFSim.mode === 'victory', waves};
}

const results = seeds.map(one);
const byWave = [];
for (let wave = 1; wave <= 25; wave++) {
  const reached = results.filter(result => result.wave >= wave);
  const samples = results.flatMap(result => result.waves.filter(row => row.wave === wave));
  const times = samples.map(row => row.seconds).sort((a, b) => a - b);
  byWave.push({
    wave,
    reached: reached.length / results.length,
    medianSeconds: times.length ? times[Math.floor(times.length / 2)] : null
  });
}
const report = {
  policy,
  runs: results.length,
  seeds,
  seconds: (Date.now() - started) / 1000,
  wins: results.filter(result => result.won).length,
  medianCredits: results.map(result=>result.credits).sort((a,b)=>a-b)[Math.floor(results.length/2)],
  medianWave: results.map(result => result.wave).sort((a, b) => a - b)[Math.floor(results.length / 2)],
  byWave,
  results: results.map(({waves, ...rest}) => rest)
};
fs.mkdirSync(path.join(root, 'reports'), {recursive: true});
const day = new Date().toISOString().slice(0, 10);
const jsonPath = path.join(root, 'reports', `sim-${day}.json`);
fs.writeFileSync(jsonPath, JSON.stringify(report, null, 2));
const rows = byWave.map(row => `<tr><td>${row.wave}</td><td>${Math.round(row.reached * 100)}%</td><td>${row.medianSeconds == null ? '—' : row.medianSeconds.toFixed(1)}</td></tr>`).join('');
fs.writeFileSync(path.join(root, 'reports', 'sim.html'), `<!doctype html><title>Dead Frequency sim</title><body style="font:14px sans-serif"><h1>${policy} · ${results.length} runs · median wave ${report.medianWave}</h1><p>${report.seconds.toFixed(1)}s · wins ${report.wins}</p><table><tr><th>Wave</th><th>Reached</th><th>Median seconds</th></tr>${rows}</table></body>`);
console.log(`sim ${policy}: ${results.length} runs in ${report.seconds.toFixed(1)}s, median wave ${report.medianWave}, wins ${report.wins}`);
console.log(`wrote reports/sim-${day}.json and reports/sim.html`);
