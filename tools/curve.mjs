// Difficulty curve report for Dead Frequency.
// Usage:
//   node tools/curve.mjs              print the table, write reports/curve.csv and reports/curve.html
//   node tools/curve.mjs --check      also exit with code 1 if the targets in docs/BALANCE_TARGETS.md fail
//   node tools/curve.mjs --player=low|mid|high   player power model (default mid)
//
// This is a static model: it reads data/waves.js and enemyStats from game.js and estimates
// how hard each wave is for a modeled player. It does not play the game. The headless sim
// (roadmap Phase 8) replaces the player model with real runs.

import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = Object.fromEntries(process.argv.slice(2).map(a => {
const [k, v] = a.replace(/^--/, '').split('=');
return [k, v ?? true];
}));

function firstExisting(candidates) {
  return candidates.map(name => path.join(root, name)).find(file => fs.existsSync(file));
}

// Load data/waves.js (and data/armory.js if present) in a sandbox.
// Model the wave table served by the preview.
const sandbox = {globalThis: {}};
sandbox.globalThis = sandbox;
vm.runInNewContext(fs.readFileSync(firstExisting(['dist/data/waves.js', 'data/waves.js']), 'utf8'), sandbox);
const armoryPath = firstExisting(['data/armory.js', 'dist/data/armory.js']);
if (fs.existsSync(armoryPath)) vm.runInNewContext(fs.readFileSync(armoryPath, 'utf8'), sandbox);
const D = sandbox.DFWaves;
const A = sandbox.DFArmory;
const C = D.cycles || {hpMult:1, damageMult:1, budgetMult:1, eliteAdd:0, creditMult:1};
const cyclesModeled = Number(args.cycles ?? 3);
const totalWaves = D.total * cyclesModeled;

// Load enemyStats from game.js. Falls back to a copy of the shipped values if game.js is missing.
let enemyStats = {
volt:{hp:52}, squirrel:{hp:112}, inlaw:{hp:120}, sprinter:{hp:24}, guard:{hp:82}, shade:{hp:39},
brawler:{hp:94}, drifter:{hp:38}, runner:{hp:25}, spitter:{hp:52}, heavy:{hp:105},
gatekeeper:{hp:530}, choir:{hp:670}, ram:{hp:730}, warden:{hp:270}
};
let source = 'built-in copy';
const gamePath = firstExisting(['game.js', 'dist/game.js']);
if (gamePath) {
const match = fs.readFileSync(gamePath, 'utf8').match(/const enemyStats = (\{[\s\S]*?\n\});/);
if (match) { enemyStats = vm.runInNewContext('(' + match[1] + ')'); source = 'game.js'; }
}
const roleData = fs.readFileSync(path.join(root,'dist/data/enemies.js'),'utf8');
const roles = vm.runInNewContext(roleData+';({enemyRoles,swarmPack:roleRules.swarmPack})');
for (const [type, role] of Object.entries(roles.enemyRoles)) if (role.stats) enemyStats[type] = role.stats;
for (const [k, v] of Object.entries(D.newEnemies)) enemyStats[k] ??= v;

// Player power model. In a run, damage per shot grows with Hot load picks plus mastery.
// Across runs, the armory adds permanent damage (upgrade tracks): a deeper run implies a stronger armory.
const models = {low:4, mid:2, high:1}; // waves between Hot load picks
const every = models[args.player] ?? models.mid;
const armoryBonus = w => 1 + .1 * (D.cycle(w) - 1); // +10% permanent damage per cycle of depth reached
const playerDamage = w => (D.scaling.baseDamage + 8 * Math.floor((w - 1) / every) + Math.min(6, Math.floor(w / 4))) * armoryBonus(w);
const shotsPerSecond = 1 / .19;
const uptime = .6; // share of a wave spent actually firing on a target
const dps = w => playerDamage(w) * shotsPerSecond * uptime;

const S = D.scaling;
const coupling = w => 1 + S.powerCoupling * (playerDamage(w) / S.baseDamage - 1);
// Per-wave growth uses the wave's position inside its cycle; cycles multiply on top.
const inCycle = w => (w - 1) % D.total + 1;
const cyc = (w, base) => base ** (D.cycle(w) - 1);
const carried = w => (inCycle(w) - 1) + (C.hpCarry ?? 0) * D.total * (D.cycle(w) - 1);
const enemyHp = (type, w) => enemyStats[type].hp * S.difficulty * (1 + S.hpPerWave * carried(w)) * coupling(w) * cyc(w, C.hpMult);
const bossHp = (type, w, mult) => enemyStats[type].hp * S.difficulty * (1 + S.bossHpPerWave * carried(w)) * coupling(w) * mult * cyc(w, C.hpMult);

const rows = Array.from({length: totalWaves}, (_, i) => i + 1).map(w => {
const entry = D.wave(w);
const cycle = D.cycle(w);
const budget = Math.round(entry.budget * cyc(w, C.budgetMult) + (C.budgetAdd ?? 0) * (cycle - 1));
const eliteChance = Math.min(.6, entry.eliteChance + C.eliteAdd * (cycle - 1));
const mixTotal = Object.values(entry.mix).reduce((a, b) => a + b, 0);
let avgCost = 0, avgHp = 0;
for (const [type, weight] of Object.entries(entry.mix)) {
avgCost += D.costOf(type) * weight / mixTotal;
avgHp += enemyHp(type, w) * weight / mixTotal;
}
const eliteHp = entry.eliteTypes.length
? entry.eliteTypes.reduce((a, k) => a + D.elites[k].hpMult, 0) / entry.eliteTypes.length : 1;
const hpFactor = 1 + eliteChance * (entry.eliteTypes.length ? eliteHp - 1 : .6);
const opening = (D.openings[w] || []).flat().flatMap(member => {
  if (typeof member === 'string') return [member];
  const count = member.pack ? Math.round((roles.swarmPack[0]+roles.swarmPack[1])/2) : 1;
  return Array(count).fill(member.type);
});
const guaranteed = [...opening,...entry.guaranteed];
const guaranteedCost = guaranteed.reduce((a, t) => a + D.costOf(t), 0);
const count = Math.round((budget - guaranteedCost) / avgCost) + guaranteed.length;
const pool = (count - guaranteed.length) * avgHp * hpFactor + guaranteed.reduce((a, t) => a + enemyHp(t, w), 0);
let boss = 0;
if (entry.boss) {
boss = bossHp(entry.boss.type, w, entry.boss.hpMult);
if (entry.boss.partner) boss += bossHp(entry.boss.partner, w, entry.boss.hpMult);
}
// Credits a fresh run earns on this wave (see docs/BALANCE_TARGETS.md, Economy).
const wardens = entry.guaranteed.filter(t => t === 'warden').length;
const bossCount = entry.boss ? (entry.boss.partner ? 2 : 1) : 0;
const E = D.economy;
const perKill = E.creditsPerKill[entry.act - 1];
const clearPay = w===1 ? E.openingClear : E.waveClear[entry.act - 1];
const credits = Math.round((count * (perKill + E.streakBonusPerKill) + E.specialBonus + wardens * (E.wardenBonus - perKill)
+ eliteChance * count * perKill * (E.eliteMult - 1) + clearPay + bossCount * E.bossBonus) * cyc(w, C.creditMult));
return {
wave: w, cycle, act: entry.act, budget, count, credits,
playerDamage: playerDamage(w),
drifterHp: Math.round(enemyHp('drifter', w)),
drifterShots: +(enemyHp('drifter', w) / playerDamage(w)).toFixed(2),
pressure: +(pool / dps(w)).toFixed(1), // seconds of focused fire to clear the wave
elitePct: Math.round(eliteChance * 100),
bossHp: Math.round(boss),
bossTtk: boss ? +(boss / (playerDamage(w) * shotsPerSecond * .5)).toFixed(1) : 0
};
});

// Targets. Keep in sync with docs/BALANCE_TARGETS.md.
const failures = [];
const first = rows.filter(x => x.cycle === 1);
const actAvg = key => [1, 2, 3, 4, 5].map(a => {
const r = first.filter(x => x.act === a && !x.bossHp);
return r.reduce((s, x) => s + x[key], 0) / r.length;
});
for (const r of first) {
if (r.drifterShots < 1.5 || r.drifterShots > 4) failures.push(`Wave ${r.wave}: drifter takes ${r.drifterShots} shots (target 1.5 to 4)`);
}
for (const r of rows.filter(x => x.cycle > 1)) {
if (r.drifterShots < 1.5 || r.drifterShots > 6) failures.push(`Wave ${r.wave} (cycle ${r.cycle}): drifter takes ${r.drifterShots} shots (target 1.5 to 6 in later cycles)`);
}
// The endless descent: every cycle is harder than the one before.
const cycleAvg = key => Array.from({length: cyclesModeled}, (_, k) => {
const r = rows.filter(x => x.cycle === k + 1 && !x.bossHp);
return r.reduce((s, x) => s + x[key], 0) / r.length;
});
const cyclePressure = cycleAvg('pressure');
for (let k = 1; k < cyclesModeled; k++) if (cyclePressure[k] <= cyclePressure[k - 1] * 1.1) failures.push(`Cycle ${k + 1} pressure ${cyclePressure[k].toFixed(1)}s is not at least 10% above cycle ${k} (${cyclePressure[k - 1].toFixed(1)}s)`);
// No cliff: a new cycle may open with a breather, but its act 1 must not be easier than the previous cycle's act 3.
const actOf = (k, a, key) => { const r = rows.filter(x => x.cycle === k && x.act === a && !x.bossHp); return r.reduce((s, x) => s + x[key], 0) / r.length; };
for (let k = 2; k <= cyclesModeled; k++) {
for (const key of ['pressure', 'drifterShots']) {
if (actOf(k, 1, key) < actOf(k - 1, 3, key)) failures.push(`Cycle ${k} act 1 ${key} (${actOf(k, 1, key).toFixed(2)}) falls below cycle ${k - 1} act 3 (${actOf(k - 1, 3, key).toFixed(2)}): the new cycle is a cliff, not a breather`);
}
}
const shots = actAvg('drifterShots');
for (let i = 1; i < 5; i++) if (shots[i] + .05 < shots[i - 1]) failures.push(`Act ${i + 1} drifter shots average ${shots[i].toFixed(2)} is below act ${i} (${shots[i - 1].toFixed(2)})`);
const pressure = actAvg('pressure');
for (let i = 1; i < 5; i++) if (pressure[i] <= pressure[i - 1]) failures.push(`Act ${i + 1} pressure ${pressure[i].toFixed(1)}s does not exceed act ${i} (${pressure[i - 1].toFixed(1)}s)`);
const bosses = first.filter(r => r.bossHp);
for (let i = 1; i < bosses.length; i++) if (bosses[i].bossTtk <= bosses[i - 1].bossTtk) failures.push(`Boss at wave ${bosses[i].wave} (${bosses[i].bossTtk}s) is not longer than wave ${bosses[i - 1].wave} (${bosses[i - 1].bossTtk}s)`);
const last = bosses.at(-1);
if (last && (last.bossTtk < 45 || last.bossTtk > 120)) failures.push(`Cycle 1 Broadcast time to kill ${last.bossTtk}s is outside 45 to 120s`);
const allBosses = rows.filter(r => r.bossHp);
for (const b of allBosses.filter(x => x.cycle > 1)) {
const prior = allBosses.find(x => x.cycle === b.cycle - 1 && inCycle(x.wave) === inCycle(b.wave));
if (prior && b.bossTtk <= prior.bossTtk) failures.push(`Cycle ${b.cycle} boss at wave ${b.wave} is not longer than its cycle ${b.cycle - 1} version`);
if (b.bossTtk > 180) failures.push(`Boss at wave ${b.wave} (cycle ${b.cycle}) takes ${b.bossTtk}s, over the 180 s cap; deep cycles should add mechanics, not only HP`);
}
// Pacing: inside an act, budgets climb, with at most one breather (a dip) allowed,
// and the act's last non-boss wave must be its hardest. Acts still climb act over act (pressure check above).
for (const a of [1, 2, 3, 4, 5]) {
const r = first.filter(x => x.act === a && !x.bossHp);
const dips = r.filter((x, i) => i > 0 && x.budget < r[i - 1].budget);
if (dips.length > 1) failures.push(`Act ${a} has ${dips.length} budget dips; allow at most one breather wave per act`);
const peak = Math.max(...r.map(x => x.budget));
if (r.at(-1).budget !== peak) failures.push(`Act ${a}: wave ${r.at(-1).wave} should be the act's hardest non-boss wave (budget ${r.at(-1).budget} < ${peak})`);
}

// Economy, part 1 (in-run sinks): credits a fresh run earns per act should cover that act's in-run
// spending (supplies, airdrops) with room left to bank for the armory.
const inRunSpend = [160, 200, 200, 300, 260];
const actCredits = [1, 2, 3, 4, 5].map(a => first.filter(x => x.act === a).reduce((s, x) => s + x.credits, 0));
actCredits.forEach((c, i) => {
const ratio = c / inRunSpend[i];
if (ratio < .9 || ratio > 2.2) failures.push(`Act ${i + 1} earns ${c} credits for ${inRunSpend[i]} in-run spend (ratio ${ratio.toFixed(2)}, target 0.9 to 2.2)`);
});

// Economy, part 2 (armory cadence): a run that reaches an item's unlock depth should bank enough to
// buy it in 0.3 to 3 runs. Half of a run's income is assumed spent in the run.
const banked = d => rows.filter(x => x.wave <= d).reduce((s, x) => s + x.credits, 0) * .5;
const cadence = [];
if (A) {
const items = [
...A.guns.map(g => ({kind:'gun', id:g.id, cost:g.cost, depth:g.depth, unlock:g.unlock})),
...A.melee.map(m => ({kind:'melee', id:m.id, cost:m.cost, depth:m.depth, unlock:m.unlock})),
...A.throwables.map(t => ({kind:'throwable', id:t.name, cost:t.cost, depth:t.depth, unlock:t.unlock})),
...A.airdrops.map(a => ({kind:'airdrop', id:a.name, cost:a.price ?? 0, depth:a.depth, unlock:a.unlock}))
].filter(x => x.unlock !== 'start' && x.cost > 0);
for (const item of items) {
if (item.depth > totalWaves) { failures.push(`${item.id}: unlock depth ${item.depth} is beyond the ${totalWaves} modeled waves (raise --cycles)`); continue; }
const runs = item.cost / Math.max(1, banked(item.depth));
cadence.push({...item, runs:+runs.toFixed(2)});
if (runs < .3 || runs > 3) failures.push(`${item.kind} ${item.id}: ${runs.toFixed(2)} runs at depth ${item.depth} to afford ${item.cost} (target 0.3 to 3)`);
}
}
for (const entry of D.waves) {
for (const type of [...Object.keys(entry.mix), ...entry.guaranteed, ...(entry.boss ? [entry.boss.type] : [])]) {
if (!enemyStats[type]) failures.push(`Wave ${entry.wave}: unknown enemy type "${type}"`);
}
for (const k of entry.eliteTypes) if (!D.elites[k]) failures.push(`Wave ${entry.wave}: unknown elite "${k}"`);
}

// Output.
const cols = Object.keys(rows[0]);
console.log(`Dead Frequency curve · player model: ${args.player ?? 'mid'} · ${cyclesModeled} cycles · enemy stats from ${source}\n`);
console.log(cols.map(c => c.padStart(12)).join(''));
for (const r of (args.all ? rows : first)) console.log(cols.map(c => String(r[c]).padStart(12)).join(''));
if (!args.all) console.log(`  (cycle 1 shown; --all prints all ${totalWaves} waves)`);
console.log('\nAct averages (non-boss waves)');
console.log('  drifter shots: ' + shots.map(x => x.toFixed(2)).join(' → '));
console.log('  pressure (s):  ' + pressure.map(x => x.toFixed(1)).join(' → '));
console.log('  boss TTK (s):  ' + bosses.map(b => `w${b.wave} ${b.bossTtk}`).join(' → '));
console.log('  credits/act:   ' + actCredits.map((c, i) => `${c} (${(c / inRunSpend[i]).toFixed(2)}x)`).join(' → '));
console.log('  cycle pressure (s): ' + cyclePressure.map(x => x.toFixed(1)).join(' → '));
if (cadence.length) {
const r = cadence.map(c => c.runs).sort((a, b) => a - b);
console.log(`  armory cadence: ${cadence.length} items, runs to afford min ${r[0]} · median ${r[Math.floor(r.length / 2)]} · max ${r.at(-1)}`);
}

fs.mkdirSync(path.join(root, 'reports'), {recursive: true});
fs.writeFileSync(path.join(root, 'reports/curve.csv'), [cols.join(','), ...rows.map(r => cols.map(c => r[c]).join(','))].join('\n'));

const chart = (key, label, color) => {
const max = Math.max(...rows.map(r => r[key])) || 1;
const step = 740 / Math.max(1, rows.length - 1);
const pts = rows.map((r, i) => `${40 + i * step},${220 - r[key] / max * 190}`).join(' ');
const dots = rows.map((r, i) => r[key] ? `<circle cx="${40 + i * step}" cy="${220 - r[key] / max * 190}" r="2.5" fill="${color}"><title>Wave ${r.wave} (cycle ${r.cycle}): ${r[key]}</title></circle>` : '').join('');
const ticks = rows.filter(r => r.wave % 5 === 0).map(r => `<text x="${40 + (r.wave - 1) * step}" y="238" font-size="10" text-anchor="middle" fill="#888">${r.wave}</text>`).join('');
return `<h2>${label}</h2><svg viewBox="0 0 800 250" width="800" height="250"><line x1="30" y1="220" x2="780" y2="220" stroke="#444"/>` +
`<polyline points="${pts}" fill="none" stroke="${color}" stroke-width="2"/>${dots}${ticks}<text x="30" y="20" font-size="11" fill="#888">max ${max}</text></svg>`;
};
const html = `<!doctype html><meta charset="utf-8"><title>Dead Frequency curve</title>
<body style="background:#111;color:#ddd;font:14px system-ui;padding:24px">
<h1>Difficulty curve · player model ${args.player ?? 'mid'}</h1>
<p>${failures.length ? `<b style="color:#ff7a6a">${failures.length} target(s) failing</b>` : '<b style="color:#7be38f">All targets pass</b>'}</p>
<ul>${failures.map(f => `<li>${f}</li>`).join('')}</ul>
${chart('pressure', 'Wave pressure: seconds of focused fire to clear the wave', '#e8a23a')}
${chart('drifterShots', 'Shots to kill a drifter', '#5dffe1')}
${chart('bossTtk', 'Boss time to kill (seconds)', '#ff6b8a')}
${chart('count', 'Enemies per wave', '#d6e38a')}
${chart('credits', 'Credits earned per wave (fresh run)', '#c4adff')}
</body>`;
fs.writeFileSync(path.join(root, 'reports/curve.html'), html);
console.log('\nWrote reports/curve.csv and reports/curve.html');

if (failures.length) {
console.log(`\n${failures.length} target(s) failing:`);
for (const f of failures) console.log('  - ' + f);
if (args.check) process.exit(1);
} else console.log('\nAll targets pass.');
