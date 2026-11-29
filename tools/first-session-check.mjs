#!/usr/bin/env node
// Static half of the first-session gate (docs/FIRST_SESSION.md).
// 1. Validates the ladder in data/onboarding.js against its own budgets.
// 2. Checks every open ticket in harness/backlog/ declares its first-session impact.
// Exit code 1 on any failure. Run in CI on every PR.
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';

const root = process.cwd();
const firstExisting = (list) => list.find((p) => fs.existsSync(path.join(root, p)));
const errors = [];
const warnings = [];

// ---------- ladder ----------
const file = firstExisting(['dist/data/onboarding.js', 'data/onboarding.js']);
if (!file) {
  console.error('first-session: data/onboarding.js not found (looked in dist/data and data)');
  process.exit(1);
}
const sandbox = { globalThis: {} };
sandbox.globalThis = sandbox;
vm.runInNewContext(fs.readFileSync(path.join(root, file), 'utf8'), sandbox);
const O = sandbox.DFOnboarding;
if (!O || !Array.isArray(O.ladder) || !O.budgets) {
  console.error(`first-session: ${file} must define globalThis.DFOnboarding with budgets and ladder`);
  process.exit(1);
}

const KINDS = ['core', 'verb', 'screen', 'tab', 'hud', 'system'];
const SLOT = /^(start|firstDeath|run1\.wave:\d+|run1\.break:\d+|run:\d+|cycle:\d+)$/;
const words = (s) => (s ? String(s).trim().split(/\s+/).length : 0);
const ids = new Set();
const bySlot = new Map();

for (const e of O.ladder) {
  const where = `ladder "${e.id}"`;
  if (!e.id || typeof e.id !== 'string') { errors.push('ladder entry without an id'); continue; }
  if (ids.has(e.id)) errors.push(`${where}: duplicate id`);
  ids.add(e.id);
  if (!KINDS.includes(e.kind)) errors.push(`${where}: kind must be one of ${KINDS.join(', ')}`);
  if (!SLOT.test(e.when || '')) errors.push(`${where}: when "${e.when}" is not a valid slot`);
  if (/^run:(\d+)$/.test(e.when) && Number(e.when.split(':')[1]) < 2) errors.push(`${where}: run:N needs N >= 2 (run 1 uses run1.wave or run1.break)`);
  if (!['live', 'planned'].includes(e.status)) errors.push(`${where}: status must be live or planned`);
  if (e.kind !== 'hud' && !e.teach) errors.push(`${where}: needs a teach line`);
  if (words(e.teach) > O.budgets.wordsPerPrompt) errors.push(`${where}: teach line is ${words(e.teach)} words (max ${O.budgets.wordsPerPrompt})`);
  if (e.kind === 'core' && e.when !== 'start') errors.push(`${where}: core entries must be at start`);
  if (e.kind !== 'core') {
    const key = `${e.when}|${e.kind}`;
    bySlot.set(key, (bySlot.get(key) || []).concat(e.id));
  }
}

for (const [key, list] of bySlot) {
  const [slot, kind] = key.split('|');
  if (slot === 'start' && kind === 'hud') continue; // start uses hudAtStart
  const max = O.budgets.perSlot[kind];
  if (max != null && list.length > max) {
    errors.push(`slot ${slot}: ${list.length} new ${kind} entries (${list.join(', ')}), budget is ${max}. Move one to a later slot.`);
  }
}

const hudAtStart = O.ladder.filter((e) => e.when === 'start' && e.kind === 'hud').length;
if (hudAtStart > O.budgets.hudAtStart) errors.push(`start: ${hudAtStart} HUD elements, budget is ${O.budgets.hudAtStart}`);

// Run 1 waves: at most one verb or system the player must learn per wave, counted together.
const run1Waves = new Map();
for (const e of O.ladder) {
  const m = /^run1\.wave:(\d+)$/.exec(e.when || '');
  if (m && (e.kind === 'verb' || e.kind === 'system')) run1Waves.set(m[1], (run1Waves.get(m[1]) || []).concat(e.id));
}
for (const [wave, list] of run1Waves) {
  if (list.length > 1) errors.push(`run 1 wave ${wave}: ${list.length} things to learn (${list.join(', ')}). One per wave.`);
}

// ---------- tickets ----------
const backlog = path.join(root, 'harness/backlog');
const FIELD = /^first_session:\s*(\S.*?)\s*(#.*)?$/m;
const VALID = /^(none|hidden|introduces:\s*[\w-]+|changes:\s*[\w-]+)$/;
if (fs.existsSync(backlog)) {
  for (const name of fs.readdirSync(backlog)) {
    if (!/^T-\d+.*\.md$/.test(name)) continue;
    const text = fs.readFileSync(path.join(backlog, name), 'utf8');
    const front = /^---\n([\s\S]*?)\n---/.exec(text);
    if (!front) { warnings.push(`${name}: no front matter`); continue; }
    const status = /^status:\s*(\w+)/m.exec(front[1])?.[1];
    if (status && status !== 'ready') continue; // done and cancelled tickets predate the field
    const type = /^type:\s*(\w+)/m.exec(front[1])?.[1];
    const m = FIELD.exec(front[1]);
    if (!m) {
      if (type === 'feature' || type === 'integration') errors.push(`${name}: missing first_session (none | hidden | introduces: <ladder id> | changes: <ladder id>)`);
      continue;
    }
    const value = m[1].replace(/\s+/g, ' ');
    if (!VALID.test(value)) { errors.push(`${name}: first_session "${value}" is not valid`); continue; }
    const ref = /^(introduces|changes):\s*([\w-]+)/.exec(value);
    if (ref && !ids.has(ref[2]) && ref[1] === 'changes') errors.push(`${name}: changes "${ref[2]}", which is not in the ladder`);
    if (ref && ref[1] === 'introduces' && !ids.has(ref[2])) warnings.push(`${name}: introduces "${ref[2]}"; the PR that builds it must add it to the ladder`);
  }
}

// ---------- report ----------
const planned = O.ladder.filter((e) => e.status === 'planned').length;
console.log(`first-session: ${O.ladder.length} ladder entries (${O.ladder.length - planned} live, ${planned} planned) from ${file}`);
for (const w of warnings) console.log(`  note: ${w}`);
if (errors.length) {
  for (const e of errors) console.error(`::error::first-session: ${e}`);
  process.exit(1);
}
console.log('first-session: ladder within budget, tickets declare their impact');
