# Roadmap: an endless horror descent

**Direction (owner, 2026-11-28):** a horror top-down shooter for keyboard and twin-stick mobile. Loop: survive the wave, pick a route, spend to grow stronger, go deeper. Death resets the run; unlocked items and wealth stay. The run never ends: depth is the leaderboard. Part 1 (Phases 0 to 12) builds the 25-wave cycle. Part 2 (Phases 13 to 22) builds the endless descent and the armory. Read `docs/DESIGN_CORE.md` and `docs/ARMORY.md`.

**Statuses:** much of Part 1 is already in the build. Before the loop starts, an agent audits the build against each phase's acceptance checks and marks the statuses (see the prompt in `APPLY.md`).

Work the phases in the priority order set by `harness/BLUEPRINT.md`; where it is silent, use the order below. Each phase has a goal, the work, acceptance checks, and a prompt to paste into Cursor Agent. Finish a phase with the `close-phase` skill before starting the next.

Status key: `[ ]` not started · `[~]` in progress · `[x]` done · `[g]` waiting on the owner's playtest gate

## Build status (audited 2026-11-28 against the cast build)

The 25-wave director, bosses, elites, scaling, routes, hazards, headless sim, twin-stick touch, and original cast are in `dist/game.js`. Wave budgets in this kit match that build. Wave 25's data reward is now `loop`, but the game still calls `victory()` when `run.wave >= DFWaves.total`, so a clear still ends the run until Phase 13 removes that check. `DFArmory` is loaded and unused.

- Phase 1 `[~]`: event bus, seeded rng, intents, and `sim/headless.mjs` exist. The frame loop still uses a variable `dt`. No replay, `?debug&hud`, or `?debug&hitbox`.
- Phase 2 `[~]`: five acts and five bosses exist. No death recap and no `cyclesCleared`. Do not treat the victory screen as the cycle milestone.
- Phase 3 `[~]`: budget director is in. The outpost does not yet preview the next wave's types.
- Phase 4 `[x]`: Gatekeeper, Choir, Ram, Choir+Ram, and the Broadcast, with phase changes sent in link motion.
- Phase 5 `[~]`: six elite modifiers, including a forced `?debug&elite=`. Outlines are color, not a second shape cue.
- Phase 6 `[x]`: HP coupling and act damage match the curve.
- Phase 7 `[~]`: traits and outpost Mk tiers exist. Boss data still pays a weapon on wave 15, not a free Mk II.
- Phase 10 `[~]`: `npm run sim` runs. The average bot circles and fires. It does not buy at the outpost.
- Phase 11 `[~]`: twin-stick touch exists. No gamepad and no installable web app.
- Phase 12 `[x]`: guests are Saint, Wake, Mile, and Carol. Operators are Harrow, Vesper, Nox, and Mack. Old score names remap on load. Cheeky originals (the Mother-in-Law, Poop, the cat bomb) stayed.
- Phases 6b, 7b, 10b, and 13 through 22 are not started. Gates on the already shipped waves do not block Phase 13.

## How work is judged
- Every ticket names the pillar it serves from `docs/DESIGN_CORE.md`.
- Tickets with a real design choice use the `design-decision` skill first.
- The riskiest open questions in `docs/UNKNOWNS.md` get cheap spike tickets before the phases they block.
- **The whole session, not just the ticket.** Every ticket declares its `first_session` impact, new systems ship hidden from fresh profiles until they have a ladder slot, and nothing goes live while the first session fails. See `docs/FIRST_SESSION.md`. Each phase below that adds a player-facing system also adds its ladder entries; a phase is not closed until the first session passes with it.

## Playtest gates
Some phases end with a **gate**: the owner plays the staging preview and answers the gate questions. Building on top of an unproven layer is the most expensive mistake an unattended loop can make, so:
1. When every ticket of a gated phase is merged, the Planner marks the phase `[g]`, puts the questions in `harness/STATE.md` under "Awaiting your playtest", and the Publisher puts them at the top of the digest.
2. While a gate is open, the Planner writes no tickets for phases that depend on it. Work that does not depend on it (tests, accessibility, tooling, spikes, other independent phases) continues.
3. The owner answers in `harness/BLUEPRINT.md` under "Gate answers": `Phase N: proceed`, `Phase N: tune: <notes>` or `Phase N: rethink: <notes>`.
4. **Proceed:** the phase is done. **Tune:** the Planner turns the notes into tickets in the same phase, then re-opens the gate. **Rethink:** the Planner writes a `design-decision` record with options and asks the owner to pick one.


---

## Phase 0 · Install the kit `[x]`

**Goal:** the new files are in the repo and wired up, and nothing about gameplay has changed yet.

**Work**
- Add `<script src="data/waves.js?v=...">` to `index.html` before `field-systems.js`. Bump the `?v=` string on every tag.
- Confirm `node tools/curve.mjs --check` passes and reads enemy stats from `game.js`.
- Add `reports/` to `.gitignore`.
- Add `"curve": "node tools/curve.mjs --check"` to `package.json` scripts.

**Acceptance**
- `npm test` passes. `npm run curve` passes and says "enemy stats from game.js".
- The game loads with no console errors and plays exactly as before. `DFWaves.total` is 25 in the console.

**Prompt**
> Read AGENTS.md and docs/ROADMAP.md. Do Phase 0 only. Wire data/waves.js into index.html before field-systems.js, bump the cache string on every script and style tag, add reports/ to .gitignore, and add an npm script "curve" that runs node tools/curve.mjs --check. Run npm test and npm run curve and report the results. Do not change gameplay.

---

## Phase 1 · Split simulation from rendering `[~]`

**Goal:** `step(dt)` can run in Node with no DOM. This unlocks the headless balance sim (Phase 10) and makes the mobile port safer.

**Work**
- Add a tiny event bus: `const events = []; function emit(type, data) { events.push({type, data}); }`. The browser frame loop drains it each frame and does the DOM work.
- Replace direct calls inside simulation code: `updateHud()` → `emit('hud')`, `tone(...)`/`gunSound(...)` → `emit('sound', {...})`, `bark(e)` → `emit('bark', e)`, `screen(...)` from `salvage`, `weaponReward`, `die`, `openOutpost` → `emit('screen', {...})`.
- Add `run.rng`, a seeded generator from `run.seed` (reuse the LCG already in `buildYard`). Replace `Math.random()` in spawning, enemy setup, drops, upgrade picks and AI with `run.rng()`. Visual-only randomness (particles) may stay on `Math.random()`.
- Route all input through per-operator intents (see `.cursor/rules/30-input-mobile-ready.mdc`). `stepOperators` reads `op.intent`, never `keys`.
- Switch the frame loop to a fixed 60 Hz simulation tick with an accumulator (see `.cursor/rules/20-sim-render-split.mdc`). Speeds already scale by `dt`, so feel should not change; compare wave 1 before and after.
- Record intents per tick into `run.replay`, and add `?debug&record` with a "Download replay" button.
- Debug tools from `docs/DEBUG.md`: `?debug&hud` (fps, ticks per frame, update versus draw time, entity counts, seed), `?debug&hitbox` (collision shapes and line-of-sight rays) and `?debug&seed=<n>`.
- Add `sim/headless.mjs`: loads the game scripts into a Node `vm` context with stubbed `document`, `canvas` and `localStorage`, starts a run with a scripted intent (move in a slow circle, fire always) and steps 60 seconds of ticks. With `--replay=<file>` it replays a downloaded replay instead.

**Acceptance**
- `node sim/headless.mjs` runs 60 simulated seconds without throwing and prints kills, wave reached and HP.
- Two runs with the same seed and the same scripted input produce the same kills and wave.
- A replay recorded in the browser (30 s of wave 1) replays in `sim/headless.mjs --replay` to the same wave, kills, HP and credits.
- Movement and fire rate feel the same as before on a 60 Hz and a 120 Hz display.
- The browser game plays the same as before, including duo and link mode. `npm test` passes.

**Prompt**
> Read AGENTS.md, docs/ROADMAP.md and .cursor/rules/20-sim-render-split.mdc. Do Phase 1. Work in small commits: event bus first, then seeded rng, then input intents, then the fixed timestep, then sim/headless.mjs, then replays. After each commit run npm test and load the game to check duo still works. Report the headless run output twice with the same seed to prove it is deterministic.

---

## Phase 1b · First-session foundation `[ ]`

**Goal:** the loop can see the game the way a new player does, and a fresh profile meets one thing at a time. This comes before more features: everything after it is checked against it.

**Work**
- Load `data/onboarding.js` in `index.html` after `data/armory.js`, with the current `?v=` value.
- `?debug&fresh` and `?debug&onboard` from `docs/DEBUG.md`. `fresh` swaps the save store for an in-memory one for that page load only.
- A reveal registry: `DFOnboarding.revealed(id)` and a once-only teach prompt (`emit('teach', {id})`, drawn by the frame loop, never over a telegraph). Add `onboarding: {seen: []}` to `DF.blankCareer()` with a hydrate check and a test. Saves that existed before this phase are veterans: on first load, every `live` ladder id is marked seen.
- Gate every `live` ladder system on its slot for fresh profiles: title screen shows one Start action (solo), with duo and link one step away; broadcast, relic and contract pickers hidden until their run; reload, dodge, barrel, weapon swap, throwable and item prompts at their triggers; the route map from its slot.
- Sim events for the triggers the ladder names (`magEmpty`, `firstTelegraph`, `nearBarrel`, `secondWeapon`, `firstThrowable`, `firstElite`, `firstItem`), emitted once per run.
- A first death screen with cause, depth and what you keep (the Phase 2 death recap, pulled forward; keep it under 40 words).

**Acceptance**
- `node tools/first-session-check.mjs` passes. `npm test` passes, including the veteran migration test.
- The `first-session` skill passes on the preview with `?debug&fresh` (desktop), and the Publisher has set `df/first-session` to success on staging.
- An existing save loads with everything visible as before.

**Playtest gate:** the owner plays `?debug&fresh` for ten minutes. Questions: did you know what to do within 30 seconds? Did anything appear before you needed it? Did your first death tell you what you keep?

**Prompt**
> Do Phase 1b from docs/ROADMAP.md using docs/FIRST_SESSION.md and data/onboarding.js. Start with ?debug&fresh and the reveal registry with its save field and test, then gate the live ladder systems one slot at a time, then the death screen. Run the first-session skill at the end and report the scorecard.

---

## Phase 2 · 25-wave cycle structure `[~]`

**Goal:** a cycle is 5 acts of 5 waves, and each act ends with its boss on wave 5. Wave 25 is a milestone, not the end: Phase 13 makes the run continue into the next cycle.

**Work**
- `regionForWave(wave)` reads `DFWaves.act(wave).region` instead of cycling 8 regions.
- Boss waves come from `DFWaves.wave(n).boss`. Delete the `(run.wave-4)%5` check and the `run.wave === 4` weapon reward. Boss `reward` drives what happens after the boss: `weapon` (current carbine screen, generalized to the next unowned weapon), `tier` (a Mk II pick, Phase 7), `loop` (the cycle milestone; until Phase 13 lands it may end the run with a milestone screen).
- Milestone after wave 25: "Signal broken · Cycle 2", then (from Phase 13) the run continues. Add a `cyclesCleared` count to the career (update `DF.blankCareer` and `DF.hydrate`, with a test). If the build already has a victory screen and a `wins` field, keep `wins` readable for old saves and migrate it into `cyclesCleared`.
- Death recap: the death screen shows the wave reached, what downed each operator, the run's best moment (top streak or boss kill), and one tip drawn from `DFWaves.intros` for the enemy that killed you, then "Run it back" as the default action. Pillar 4, one more run.
- Update the README: 5 regions of 5 waves.

**Acceptance**
- Waves 1-5 are Jungle, 6-10 Harbor, 11-15 Hospital, 16-20 Tundra, 21-25 Relay Yard. Bosses spawn on 5, 10, 15, 20 and 25.
- Clearing wave 25 shows the cycle milestone and saves. Old saves still load.
- Dying shows the recap with the right cause of death, and "Run it back" starts a new run in one keypress or tap.
- Use `?autostart` plus a temporary debug `?wave=N` option to jump to a wave and confirm each boss.

**Prompt**
> Do Phase 2 from docs/ROADMAP.md. Read data/waves.js for the act and boss data. Add the debug URL options ?wave=N and ?god from docs/DEBUG.md (only when ?debug is also present; god blocks score saving) and add them to docs/DEBUG.md. Add a test for the new career field cyclesCleared in the existing test setup. Report which boss spawned on each boss wave when you jump to it.

---

## Phase 3 · Wave director (budget spawning) `[~]`

**Goal:** each wave spends a point budget on a weighted mix, so every wave has its own character.

**Work**
- Replace `spawnEnemy()` roster logic and `run.left = 8 + wave*4` with a director that reads the wave entry:
  - `run.budget = entry.budget * routeModifier.budgetMult` (route modifiers come in Phase 8; use 1 for now).
  - Each spawn tick (every `entry.interval` seconds), if alive count is under `entry.maxAlive` and budget remains, pick a type by `entry.mix` weights (via `run.rng`), subtract `DFWaves.costOf(type, guests)` and spawn it.
  - Spawn side picks from the first `entry.edges` edges (rotate which ones per wave). With chance `entry.interior`, spawn at an interior point at least 220 px from every operator and not inside cover.
  - `entry.guaranteed` types spawn once each when half the budget is spent.
  - `entry.specials` caps specials alive at once. Specials only spawn if the mix includes them.
  - Boss waves: spend `boss.arriveAt` of the budget, spawn the boss (and `partner`), then keep spending the rest during the fight.
- Wave ends when budget is spent and nothing is alive (and the boss is dead on boss waves).
- First time a type appears in a run, show `DFWaves.intros[type]` as a short callout in the radio line.
- Keep the one guest per wave for now (the content phase replaces them).
- HUD "remaining" shows enemies left, estimated as alive plus budget divided by average mix cost.
- **Next-wave intel at the outpost.** Show the next wave's featured types (silhouettes from `drawEnemy`), any new type with its intro line, elite modifiers in play, number of spawn edges, and the boss if it is a boss wave. Special enemies should never feel random.

**Acceptance**
- Wave 1 only spawns drifters from one edge. Wave 6 introduces Riot Guards with a callout. Wave 7 spawns Heavies (they never spawned before).
- `npm run curve` passes. Play waves 1 to 10 and note in `docs/BALANCE_LOG.md` how long each wave took and HP lost.

**Prompt**
> Do Phase 3 from docs/ROADMAP.md using the design-wave skill. Replace the random roster in spawnEnemy and the run.left formula with the budget director described there. All numbers come from data/waves.js. Then play waves 1 to 10 with ?debug&wave=N and log wave length and HP lost per wave in docs/BALANCE_LOG.md.

**Gate (owner plays waves 1 to 12 on staging)**
1. Does each wave feel different from the one before?
2. Is the climb from act 1 to act 2 noticeable but fair?
3. Did any wave spike unfairly or drag?
4. Does the next-wave preview set you up for what came?

---

## Phase 4 · Bosses that escalate `[x]`

**Goal:** five distinct boss fights, each harder than the last.

**Work**
- Wave 5 Gatekeeper, wave 10 Static Choir, wave 15 Furnace Ram: existing patterns, HP from the scaling formula times `boss.hpMult`.
- Each boss gets a second phase below 50% HP: faster cooldowns (Gatekeeper already does this; add it to Choir and Ram) and one escort burst from `entry.mix`.
- Wave 20: Choir and Ram together (`partner`). Share one boss bar showing combined HP, or show two bars.
- Wave 25: The Broadcast (`DFWaves.newEnemies.broadcast`). Three phases from `boss.phases`: Gatekeeper volleys, then Choir radials with shade summons, then Ram charges with the enrage multiplier. Each phase starts by spawning its escort budget. New original look, no borrowed designs.
- Boss HP must use the scaling formula, not `stats.hp + (wave-1)*3`.

**Acceptance**
- The bosses' time to kill rises across the run (`npm run curve` reports boss TTK and checks it).
- Each phase change is telegraphed (bark, flash and a sound event) and readable in duo and link mode (send boss phase in `publishMotion`).

**Prompt**
> Do Phase 4 from docs/ROADMAP.md. Use the add-enemy skill for The Broadcast. Keep all boss numbers in data/waves.js and enemyStats. Make sure the guest in link mode sees boss phase changes. Run npm run curve and play each boss with ?debug&wave=N, then log time to kill and HP lost per boss in docs/BALANCE_LOG.md.

**Gate (owner plays each boss: `?autostart&debug&wave=5`, then 10, 15, 20 and 25)**
1. Does every boss fight feel like an event, and harder than the last?
2. Are phase changes clear without reading text?
3. Does the Broadcast feel like the peak of a cycle, and make you want to see cycle 2?

---

## Phase 5 · Elite modifiers `[~]`

**Goal:** acts 3 to 5 stay fresh by putting modifiers on enemies the player already knows.

**Work**
- On spawn, roll `entry.eliteChance`. On success pick from `entry.eliteTypes` and apply `DFWaves.elites[key]`: HP and speed multipliers, regen, split on death, volatile death blast (telegraphed ring, fuse time), front shield (reuse `shieldBlocks`), bullet versus explosive damage taken.
- Elites draw with a colored outline and glow from the modifier color, **plus a distinct outline pattern or icon per modifier** (see `.cursor/rules/35-accessibility.mdc`), and their name shows on the target lock ("ARMORED RUNNER").
- Elites pay 3x credits and 3x XP. Send `elite` in `publishMotion`.

**Acceptance**
- Every modifier can be forced with `?debug&elite=<key>` for testing, and works in solo, duo and link mode.
- Split children do not themselves split. Volatile blasts can chain barrels but not other volatile elites.

**Prompt**
> Do Phase 5 from docs/ROADMAP.md using the "Elite modifiers" section of the add-enemy skill. Add ?debug&elite=<key> to force a modifier on every spawn. Test each modifier and list what you checked.

---

## Phase 6 · Scaling formula and act damage `[x]`

**Goal:** enemy HP keeps pace with the player so the late game is the hardest part of the run.

**Work**
- `addEnemy` HP: use the formula in `.cursor/rules/10-balance-in-data.mdc`. Remove `(run.wave - 1) * 3`.
- Enemy damage (contact and projectiles) multiplies by `scaling.damagePerAct[act-1]`.
- Speed growth keeps the current numbers, read from `scaling`.

**Acceptance**
- `npm run curve` passes for `--player=low`, `mid` and `high`.
- Taking every Hot load should still feel stronger than skipping them. The coupling is 0.6, not 1.

**Prompt**
> Do Phase 6 from docs/ROADMAP.md. Implement the HP formula exactly as written in .cursor/rules/10-balance-in-data.mdc and the act damage multiplier. Run node tools/curve.mjs --check with --player=low, mid and high, and paste the act averages for each.

---

## Phase 6b · Feel pass `[ ]`

**Goal:** hits, kills and bosses feel heavy, without hiding telegraphs or breaking the sim. Use the `game-feel` skill.

**Work**
- Event-driven feel: `emit('feel', {tier, x, y})` from sim code, drawn by the browser layer.
- Trauma-based screen shake, hit-stop on medium and large tiers, large-tier flash, spawn and big-hit pops.
- "Reduce motion and flashing" setting, defaulting from `prefers-reduced-motion`, saved in the career.
- `?debug&nofeel`.

**Acceptance**
- The tier table in the skill is followed. Telegraphs stay readable at full shake. Headless sim results are identical with feel on and off.

**Prompt**
> Do Phase 6b from docs/ROADMAP.md using the game-feel skill. Start with the event plumbing and screen shake, then hit-stop, then flashes and pops, then the reduced-motion setting. Show me a before and after on wave 1 and on a boss phase change.

**Gate (owner plays wave 1 and one boss, with feel on and off via `?debug&nofeel`)**
1. Do hits and kills feel better with feel on?
2. Is anything nauseating, too much, or hiding a telegraph?
3. Is "Reduce motion and flashing" comfortable?

---

## Phase 7 · Weapon roles and tiers `[~]`

**Goal:** each gun has a job, and the shop has something worth buying in every act. See `docs/WEAPONS.md`.

**Work**
- Add per-weapon traits in the `weapons` table: SMG `shred`, shotgun `knockback` and `stagger`, scout rifle `pierce` and `ignoresShield`, carbine `chain`. Implement each trait once in the bullet hit code.
- Add Mk II and Mk III tiers as outpost purchases per owned weapon (`tiers` array in `weapons`). Tiers unlock by act. (Already built this way. From Phase 17 the tiers become permanent armory upgrades and outposts stop selling them; owner decision.)
- Boss rewards: wave 5 next unowned base weapon, wave 10 next unowned weapon, wave 15 free Mk II on the equipped weapon, wave 20 choose one of three tier upgrades.
- Mastery stays as is (+1 per 40 kills, up to +6).

**Acceptance**
- Each weapon has a situation where it is clearly the best choice (write the situation in `docs/WEAPONS.md` and check it in play).
- Outpost always shows at least one useful purchase in every act.

**Prompt**
> Do Phase 7 from docs/ROADMAP.md using the add-weapon skill and docs/WEAPONS.md. Implement traits first, then tiers, then boss rewards. For each weapon, test its best-use situation in a debug wave and report what you saw.

**Gate (owner plays waves 1 to 12 trying different weapons)**
1. Does each weapon have a moment where it is clearly the right pick?
2. Do you switch weapons on purpose, not just to the newest one?
3. Are the tiers worth buying?

---

## Phase 7b · Persistent wealth economy `[ ]`

**Goal:** credits are lasting wealth (owner direction): they survive death and buy both run supplies and permanent armory items, at a pace where something meaningful unlocks every 1 to 3 runs.

**Why:** the shipped game pays a flat 2 credits per kill. With enemy counts growing about 7x across a cycle, late waves flood the player with credits and the shop runs dry. Persistent wealth is right; the earning rate and the sinks need shaping.

**Work**
- Credits come from `DFWaves.economy` (pay per kill by act, streak bonus, special, Warden and elite bonuses, wave clear by act, boss bonus) and grow per cycle with `DFWaves.cycles.creditMult`. They stay in the career save, as today.
- Sinks: run supplies at outposts, airdrop calls (Phase 19), armory unlocks and permanent upgrade tracks (Phase 18), deep insertion fees (Phase 18).
- Do **not** add a run wallet or bank share. An earlier plan proposed one; the owner overruled it.
- Combo multiplier credit bonus (Phase 15) applies at half strength.

**Acceptance**
- `npm run curve` economy checks pass: in-run sinks per act, and armory cadence (0.3 to 3 runs per unlock).
- An old save loads with its credits intact.

**Prompt**
> Do Phase 7b from docs/ROADMAP.md. Credits stay persistent in the career save. Wire the economy values from data/waves.js and report the curve tool's credits per act and armory cadence lines.

---

## Phase 8 · Route modifiers `[x]`

**Goal:** choosing a route at the outpost becomes a risk and reward decision.

**Work**
- After each non-boss wave, each open route gets a modifier from `DFWaves.routes` (seeded by `run.seed` and wave). Show name and detail on the route button.
- Apply: `budgetMult`, `creditMult`, `dropMult`, `weightBoost`, `extraBarrels`, `noHeal`, `noPowers`, `extra`, `darkness` (shrink the flashlight cone and darken the night overlay).
- Boss waves always use `none`.

**Acceptance**
- Each modifier visibly changes the next wave. Credits earned match `creditMult`.

**Prompt**
> Do Phase 8 from docs/ROADMAP.md. Route modifiers come from data/waves.js. Add ?debug&route=<key> to force one. Test each and report the credits earned on a forced route compared with a clear route on the same seed.

---

## Phase 9 · Arena hazards `[x]`

**Goal:** every act plays differently, not just looks different. Use the `add-arena-hazard` skill.

| Act | Hazard | Behavior |
|---|---|---|
| Jungle | Creek | Exists. Slows wading. Add: enemies also slow in the creek |
| Harbor | Floodwater | Exists. Add: waves surge across one dock edge every 20 s, pushing operators and enemies |
| Hospital | Flicker | Lights cut out for 2 s every 12 to 18 s. Shades are fully visible only in the flashlight cone |
| Tundra | Ice | Exists on the lake. Add: thin ice cracks under heavy charges, leaving a slow zone |
| Relay Yard | Interference | Every 25 s the radio jams for 4 s: the target lock is lost and auto-aim is off, so the player aims by facing |

**Acceptance**
- Each hazard is telegraphed at least 1 s before it hits, works in duo and link mode, and can be disabled with `?debug&nohazard`.

**Prompt**
> Do Phase 9 from docs/ROADMAP.md using the add-arena-hazard skill, one hazard per commit. Telegraph each hazard and send its state to link guests.

**Gate (owner plays two routes with modifiers, and one act with its hazard)**
1. Do route choices feel like real risk and reward?
2. Does each act's hazard change how you play, and is it fair?

---

## Phase 10 · Headless balance sim and graphs `[~]`

**Goal:** an automated loop that plays the run many times and graphs how hard each wave is.

**Work**
- Extend `sim/headless.mjs` into `sim/run.mjs`: a bot with three policies (`cautious`, `average`, `aggressive`) that moves away from the nearest threat, keeps distance from spitters, dodges telegraphed charges, picks upgrades by policy and buys from the outpost by policy.
- `node sim/run.mjs --runs=50 --policy=average` writes `reports/sim-<date>.json` and `reports/sim.html` with per-wave survival rate, median wave time, HP lost, credits, deaths by enemy type and boss time to kill.
- Add `npm run sim`. Targets in `docs/BALANCE_TARGETS.md` become checks.

**Acceptance**
- 50 runs finish in under 2 minutes. The same seed list gives the same report.
- The report flags any wave that breaks a target.

**Prompt**
> Do Phase 10 from docs/ROADMAP.md, then run the balance-loop skill once and stop after one iteration so I can review the report.

---

## Phase 10b · Run log from real play `[ ]`

**Goal:** your own playtests feed the balance loop, not just bots.

**Work**
- At the end of every run, save a compact run log in the career (last 20 runs): seed, mode (solo, duo, link), hero, weapon per wave, and per wave: duration, HP lost, credits earned, kills by type, elites seen, and the enemy type or hazard that caused each down or death.
- Records dialog: "Export runs" downloads the logs as a JSON file. "Clear runs" deletes them.
- Local only. Nothing is sent anywhere. Validate the log in `DF.hydrate()` and cap its size, with a test.
- `sim/run.mjs` and `tools/curve.mjs` accept `--playtests=reports/playtests/` and print real-play numbers next to the model's, by act: survival, HP lost per wave, wave length, top death causes.

**Acceptance**
- After two runs the export contains both, and an old save still loads.
- The balance report shows real-play and bot numbers side by side when playtest files are present.

**Prompt**
> Do Phase 10b from docs/ROADMAP.md. Keep the log local, small (cap it) and validated in DF.hydrate with a test. Then add the --playtests option to the sim and curve reports.

---

## Phase 11 · Twin-stick mobile and gamepad `[~]`

**Goal:** the same game, playable on a phone in landscape and with a gamepad on any device.

**Work**
- Virtual left stick (move) and right stick (aim and fire) drawn on the canvas, both floating where the thumb lands. Auto-aim on by default, with a settings toggle for manual aim.
- Buttons: dodge, reload, throw, cycle throwable, barrel, item tray. Weapon swap by tapping the belt.
- Fit the canvas to the screen with the safe area, and lock to landscape where supported. Pause on `visibilitychange`.
- Resume at the outpost is built in Phase 13b; check it works on phones (backgrounding the app at an outpost and coming back).
- **Installable web app** (owner decision): a web app manifest (name, icons, landscape, full screen), home-screen install prompt, and a service worker. Use network-first for `index.html` and scripts so new releases always load, cache by the release's `?v=` value, and allow offline play from the last cached release. Confirm the Cursor-hosted live site serves the manifest and service worker correctly.
- Performance: cap particles, cache gradients, pool bullets, particles and acid shots to avoid garbage-collection stutter, target 60 fps on a mid-range phone. Profile first: find out whether a frame is slow in update or in drawing before optimizing.
- Use the radial deadzone and input buffering from `.cursor/rules/30-input-mobile-ready.mdc`.
- Gamepad support through the Gamepad API, writing the same intents (see the Gamepad section of that rule), with button prompts that follow the last device used. A second pad can drive local duo player 2.
- Respect safe areas (`env(safe-area-inset-*)`) for every on-screen control and HUD element. Handle resize and orientation changes without restarting the run.
- Accessibility settings from `.cursor/rules/35-accessibility.mdc`: key remapping, hold or toggle fire, telegraph boost, edge markers for off-screen threats.
- References: `performance-optimization`, `game-ui-ux` and `input-systems` skills in gamedev-skills/awesome-gamedev-agent-skills (read for guidance; their code samples are for other engines).

**Acceptance**
- A full run is playable on a phone with no keyboard. All actions have touch equivalents.
- A full run is playable with only a standard gamepad, solo and as duo player 2.
- The game installs to a phone's home screen, opens full screen in landscape, updates to a new release on the next launch, and plays offline.

**Prompt**
> Do Phase 11 from docs/ROADMAP.md following .cursor/rules/30-input-mobile-ready.mdc. Touch and gamepad input write the same intents as the keyboard. Test with Chrome device emulation in landscape and report the ?debug&hud numbers (fps, update ms, draw ms) with 30 enemies on screen.

**Gate (owner plays a full run on a phone, and with a gamepad)**
1. Would you play this on a phone in a 15-minute break?
2. Do the controls ever fight you?
3. Is anything on screen too small or under your thumbs?

---

## Phase 12 · Original content pass `[x]`

**Goal:** no third-party names or quotes anywhere, and the irreverent horror identity is sharpened, not sanded down.

**Work**
- Already done in the build: guests are Saint, Wake, Mile and Carol; heroes are Harrow, Vesper, Nox and Mack. Check that no old names remain anywhere (code, saves, tests, README), and migrate saved scores with old hero names in `DF.hydrate`.
- Replace combat lines that echo film dialogue with original lines of the same cheek. Mild swearing can stay within the Teen or 12+ range.
- Keep every intentional style element (`docs/DESIGN_CORE.md`, Identity, and `docs/ARMORY.md` section 13). Do not rename or remove them.
- Propose new content in the same spirit (Bloater, Pizza night, radio banter) for the owner's approval.

**Acceptance**
- A repo search finds no third-party names or quotes. Old saves load and their scores show the new hero names.

**Prompt**
> Do Phase 12 from docs/ROADMAP.md following .cursor/rules/40-content-and-ip.mdc. List every remaining third-party name or film line you find and propose original replacements with the same attitude for my approval before writing them in. Do not touch the intentional style elements.

---

# Part 2 · The endless descent and the armory

Design for every phase below is in `docs/ARMORY.md` (section numbers in brackets) and the numbers are in `data/armory.js` and `data/waves.js`. New controls must work on keyboard, local duo, touch and gamepad in the same change (`.cursor/rules/30-input-mobile-ready.mdc`).

---

## Phase 13 · Endless cycles, Distortions and depth `[ ]`

**Goal:** the run never ends. After wave 25 the signal loops into a harder cycle, and depth becomes the score. [1]

**Work**
- `run.wave` counts on forever. Use `DFWaves.cycle(n)` and `DFWaves.wave(n)` (they wrap). Apply `DFWaves.cycles`: HP with `hpCarry` and `hpMult`, damage, budget (`budgetMult`, `budgetAdd`), elite chance, max alive, credits.
- Replace the victory ending with the cycle milestone, then a Distortion pick (three from `DFWaves.distortions`, seeded). Distortions stack for the run and raise the score multiplier.
- Each new cycle rotates which biome hosts which act (until Phase 16 adds room template remixes).
- HUD and records show depth as `C2 · W07`. Local leaderboard ranks by deepest absolute wave, then score. Contracts that say "reach wave N" count absolute waves.
- Add `?debug&cycle=N` (start at cycle N, wave 1) to `docs/DEBUG.md`.

**Acceptance**
- Beating the Broadcast leads to a Distortion pick and wave 26, which is cycle 2 act 1. A run can reach cycle 3 with `?debug&god` and nothing breaks.
- `npm run curve` passes (it models 3 cycles: no cliff at cycle starts, each cycle harder).
- Old saves and old leaderboard rows still load.

**Gate (owner plays the end of cycle 1 into cycle 2, then `?autostart&debug&cycle=2`)**
1. Does crossing into cycle 2 feel like going deeper, not starting over?
2. Was the Distortion choice interesting?
3. Does cycle 2 act 1 open with a short breather and then bite?

**Prompt**
> Do Phase 13 from docs/ROADMAP.md using docs/ARMORY.md section 1. The run must continue past wave 25 with DFWaves.cycle and the cycles settings. Remove the victory ending, keep old saves and leaderboard rows loading, and report npm run curve's cycle lines.

---

## Phase 13b · Resume at the outpost `[ ]`

**Goal:** an endless run can be put down and picked up later, especially on a phone. (Owner decision.)

**Work**
- At every outpost, save the run state to local storage: wave, cycle, Distortions, seed and RNG state, squad (health, armor, ammo, magazines, belt, throwables, powers), bands, owned-this-run items, unsecured haul, score, combo, route choice pending.
- Title and bunker show "Continue run" while a saved run exists. Starting a new run asks before discarding it. A saved run from an older game version is discarded with a message, not migrated.
- One saved run at a time. Dying or extracting deletes it. The save only updates at outposts, so quitting mid-wave and resuming puts you back at the last outpost with that outpost's state (no save-scumming a bad wave).
- Link mode: the host's run saves; the guest rejoins by link.
- The replay (Phase 1) continues across sessions so a resumed run can still be verified by the online leaderboard.

**Acceptance**
- Quit at the wave 7 outpost, reload the page, Continue: same wave, health, ammo, belt, bands, score and seed-driven next wave. The leaderboard records the run once, at its end.

**Prompt**
> Do Phase 13b from docs/ROADMAP.md. Write the run snapshot and restore functions first with a test that round-trips a run, then the Continue button, then version handling.

---

## Phase 14 · Melee `[ ]`

**Goal:** a real melee option, always available, that makes running dry a playstyle. [4]

**Work**
- Melee intent and button: V (partner B), touch button, B / Circle on a gamepad (`docs/CONTROLS.md`). Replaces the automatic 13-damage swing.
- Combat knife by default; the six melee weapons from `DFArmory.melee` as data (damage, arc, reach, rate, trait). Until Phase 17, melee weapons can be bought at the outpost.
- Swing arc telegraph and hit-stop on hits (medium tier from the `game-feel` skill when it exists).
- Executions on staggered, stunned or frozen enemies: instant kill (bosses take 25% of max HP, once per stagger) and an ammo drop.
- Chainsaw fuel, refilled between waves.
- Melee kills count double for combo (Phase 15) and are quiet (Phase 21).

**Acceptance**
- With no ammo, the knife clears wave 1. A shotgun stagger into a knife execution works on a Heavy. Each melee weapon's trait is visible in play. Works in duo and link mode.

**Prompt**
> Do Phase 14 from docs/ROADMAP.md using docs/ARMORY.md section 4 and data/armory.js melee. Start with the melee intent and the combat knife, then executions, then the other melee weapons in batches of two per ticket.

---

## Phase 15 · Combo multiplier and Overload `[ ]`

**Goal:** aggressive, stylish play builds a multiplier and unleashes an operator ultimate. [5]

**Work**
- Combo from `DFArmory.combo`: window, tiers, kills per tier, tier drop on hit. HUD shows the multiplier prominently.
- Score uses the multiplier; credits get half of it.
- Overload meter and the four operator Overloads from `DFArmory.overloads`, plus Duet in duo. Overload input on every device: T (partner N), touch button, L3 + R3 (`docs/CONTROLS.md`).
- Telegraphs stay readable during Overloads (pillar 1).

**Acceptance**
- Reaching ×8 is possible but hard on wave 10. Getting hit drops a tier. Each Overload works and is distinct. Duet triggers when both meters are full.

**Gate (owner plays waves 1 to 10 with melee and combos)**
1. Is melee fun enough that you use it with ammo left?
2. Do combos make you play more aggressively?
3. Does each Overload feel like a payoff?

**Prompt**
> Do Phase 15 from docs/ROADMAP.md using docs/ARMORY.md section 5 and data/armory.js combo and overloads. Use the design-decision skill for each Overload's exact behavior and keep each one under the PR line cap.

---

## Phase 16 · Room templates and objectives `[ ]`

**Goal:** levels differ in structure, not just skin. [9]

**Work**
- Use the `design-room` skill. `data/rooms.js`: 8 to 12 templates per biome as grids (walls, cover, doors, vents, lights, props, pits), rotated and mirrored by seed. `makeCover` gives way to template loading; the current cover boxes become the first template per biome.
- Collision, line of sight (`clearShot`) and enemy steering work with walls and corridors, not just boxes.
- Props: destructible cover, shootable lights, explosive barrels (existing), alarm cars that pull a horde.
- Objectives from section 9 (Purge the nests, Hold the relay, Restore power, Blackout, Escort the signal), set per wave in `data/waves.js` with an `objective` field. Start with Purge and Hold.
- Each cycle uses a different template set order (the remix from Phase 13).

**Acceptance**
- Two runs on different seeds show different layouts in every biome. Every template is checked by a validator (all spawn points reachable, no sealed areas, operator start clear).
- Purge and Hold work in solo, duo and link.

**Gate (owner plays one act per biome)**
1. Does each room feel like a different place to fight?
2. Do walls, corridors and props create tactical choices?
3. Are these rooms ready to grow into the scrolling maps that start at wave 4 (Phase 16b)?

**Prompt**
> Do Phase 16 from docs/ROADMAP.md using the design-room skill. First move the existing cover into data/rooms.js as one template per biome with a validator and a test, with no change to play. Then add templates in batches of three per ticket, then walls and corridors, then objectives.

---

## Phase 16b · Scrolling maps from wave 4 `[ ]`

**Goal:** from wave 4 on, every map is bigger than the screen and the camera follows, while waves 1 to 3 stay quick single-screen rooms. (Owner decision.) [9]

**Work**
- A world coordinate system and a camera: world size per map, camera follows the operator with a small lead toward the aim direction (and toward the move direction on touch). Drawing culls what is off screen. The pre-rendered scenery canvas becomes the map size.
- **Map templates** in `data/rooms.js` with a `size` of 2 by 1, 2 by 2 or 3 by 2 screens, built with the `design-room` skill (it covers large maps). Absolute waves 1 to 3 (the opening of a fresh run) pick single-screen rooms; every later wave picks a large map, including later cycles and runs started by deep insertion.
- Spawning: enemies come from doors and vents anywhere on the map. Anything that can hit you within 1.5 s and is off screen gets an edge marker (`.cursor/rules/35-accessibility.mdc`).
- Move every screen-fixed coordinate to map space: the creek line, the tundra lake, dock water, lamps, hazards, barrels, sites in `prepareBattlefield`, the touch joystick stays in screen space.
- **Duo:** one shared camera that keeps both operators in frame; if they drift apart it zooms out to a limit, then a soft tether slows the operator moving away. **Link mode:** the guest's camera follows the guest's operator inside the same rules.
- Flashlight and night overlay work in world space. A small threat compass or minimap is a `design-decision` choice.
- Performance: hold 60 fps with 40 enemies on a 3 by 2 map on a mid-range phone (`?debug&hud`).

**Acceptance**
- Waves 1 to 3 are single-screen, wave 4 on scroll, in every biome. Hazards, objectives and airdrops work on large maps. Duo keeps both players visible. No off-screen hit lands without an edge marker first.

**Gate (owner plays waves 1 to 10 solo, then in duo)**
1. Does the jump from rooms to scrolling maps at wave 4 feel like going deeper into the dark?
2. Do you always know where the threats are?
3. Does the duo camera work, or does one player get dragged?

**Prompt**
> Do Phase 16b from docs/ROADMAP.md. First add world coordinates and a camera with no visible change on single-screen rooms, then move each screen-fixed system to map space one per ticket, then the first large map per biome with the design-room skill, then the duo camera.

---

## Phase 17 · Bunker, armory and loadout `[ ]`

**Goal:** runs build a lasting armory. [2, 3, 11]

**Work**
- Career save gains `armory`: owned items by id, upgrade track levels, blueprints, aspects unlocked. Migrate old saves: everything already bought counts as owned. Tests for hydrate and migration.
- Bunker screens between runs: armory (unlock and build), upgrade bench (`DFArmory.upgradeTracks`), loadout, records and leaderboard. Title flow becomes title → bunker → drop in.
- Loadout from section 2 (card slots arrive in Phase 17b; until then the existing relic slot stays). **Three guns only** (sidearm, primary, heavy) plus melee (owner decision). Weapon keys become 1 to 3. At an outpost the player can swap any slot for another owned gun of that slot type, or for the rotating black-market gun (a trial for this run). Boss weapon rewards offer a swap into their slot.
- **Mk tiers become permanent** (owner decision): the per-run outpost tiers from Phase 7 move into the armory's trait upgrade track, bought once in the bunker. Outposts stop selling tiers. Boss tier rewards (waves 15 and 20) grant the tier for the rest of the run when it is not owned permanently.
- Outposts sell consumables, throwables, melee weapons the player owns, and the black-market trial.
- Blueprint drops from bosses and elite dens. A boss kill also secures the run's unsecured blueprints. Boss run rewards from Phase 7 (a weapon or tier for the rest of the run) stay.
- Weapon aspects at max mastery (one per existing weapon to start, designed with the `design-decision` skill).
- Deep insertion from `DFArmory.insertion`.
- **Haul at risk** (owner decision): blueprints found in a run are unsecured until the next boss dies or the player extracts at an outpost (a new "Extract" action that ends the run and keeps everything). Dying first loses unsecured blueprints only. HUD shows the unsecured haul.
- **Personal leaderboard** in the bunker (owner decision): best runs by depth, then score, with operator, loadout and cards used.

**Acceptance**
- A run carries exactly the three loadout guns plus melee; outpost swaps work and are limited to owned guns plus the black-market trial.
- Unlocking, upgrading and equipping persist across runs and page reloads. An old save keeps its credits and unlocks. `npm run curve` armory cadence passes.
- Dying before the next boss loses only the unsecured blueprints; extracting keeps them. The personal leaderboard shows past runs.

**Gate (owner plays three runs in a row)**
1. Do you feel stronger and more varied each run?
2. Is there always something you want to save up for?
3. Is the bunker quick to get through when you just want to drop back in?

**Prompt**
> Do Phase 17 from docs/ROADMAP.md using docs/ARMORY.md sections 2, 3 and 11. Do the save format and migration first with tests, then the bunker screens, then loadout, then blueprints, aspects and insertion.

---

## Phase 17b · Operator vitals and cards `[ ]`

**Goal:** the operator grows like an RPG character across runs, and cards bend the rules of a run. [14, 15]

**Work**
- Career save gains `vitals` (rank per track), `cores`, `cards` (owned, rank) and `cardSlots`. Migrate the lifetime-kill HP bonus, "Hard to kill" and "Flak jacket" into ranks (`DFArmory.vitalsMigration`). Convert owned relics into owned cards, and the equipped relic into card slot 1. Tests for every migration.
- Vitality and Plating first, then the other eight tracks (`DFArmory.vitals`; all ten confirmed by the owner for testing).
- Cores from `DFArmory.cores`: the XP ladder continues past level 7, plus boss first kills per cycle depth, contracts and depth records.
- Bunker screens: Vitals (spend Cores and credits), Cards (collection, equip, rank).
- Cards from `DFArmory.cards`: build the owner's seven first (Quick draw, ABR, Foodfight, Resurrection, Boom bullets, Stepped in it, Good boy), then the relic cards, then the rest in batches of three. Good boy needs a small companion AI (follow, bite, fetch, respawn next wave): use the `add-enemy` skill's steps for a friendly unit.
- Card discovery sources and card packs in the black market.
- **ABR heat** (owner request): with ABR, the rapid-fire weapons in `DFArmory.heat` skip magazines, build heat per shot, lock up at the cap and vent. A heat bar replaces the magazine count on the HUD for those weapons.
- Each new effect works for both operators and in link mode (send the dog and card visuals in `publishMotion()`).

**Acceptance**
- An old save loads with its HP bonus and Flak jacket turned into ranks, and its relics turned into cards, with no loss of power.
- Ranks and cards persist across runs and reloads. Slots open at the right milestones (use `?debug&cycle=` and `?debug&credits=`).
- Each of the owner's seven cards behaves as described, including the safety caps (Stepped in it stops at 25%; Boom bullets never hurts you; Resurrection once per run). With ABR, the Rivet SMG overheats after about 4 s of fire and locks for 1.5 s; the Scout rifle reloads instantly with no heat.

**Gate (owner plays three runs with different card sets)**
1. Do vitals make you feel tougher run over run without making early waves trivial?
2. Did a card combo make a run feel different?
3. Is any card a must-pick that crowds out the rest?

**Prompt**
> Do Phase 17b from docs/ROADMAP.md using docs/ARMORY.md sections 14 and 15 and data/armory.js vitals, cores, cards and cardSlots. Do the save format and migrations first with tests, then Vitality and Plating, then Cores, then the card system with the owner's seven cards, then the rest three per ticket.

---

## Phase 18 · New arsenal `[ ]`

**Goal:** the armory has enough to collect. [3]

**Work**
- Add the new guns and throwables from `data/armory.js` in batches of three per ticket, using the `add-weapon` skill. Each gets its trait, a silhouette in the player's hands, shop art and an outpost entry.
- Each new item's best-use situation goes in `docs/WEAPONS.md`.

**Acceptance**
- Every item in `data/armory.js` exists in the game, can be unlocked, and has a situation where it is the right pick (QA checks the listed situation).

**Prompt**
> Do Phase 18 from docs/ROADMAP.md with the add-weapon skill, three items per ticket, in the order they appear in data/armory.js.

---

## Phase 19 · Airdrops `[ ]`

**Goal:** call in help with codes, paid from your wealth. [6]

**Work**
- Airdrop intent: hold Q (partner M) and enter the code from `DFArmory.airdrops` with WASD or arrows (keyboard; the operator stands still while held), radial wheel (touch), left bumper plus d-pad (gamepad). Show the code on the HUD while held. Bindings in `docs/CONTROLS.md`.
- Beacon throw, landing beam and countdown, crush on landing, then the drop's effect. Cost, cooldown and per-wave limit from data.
- Start with Resupply, Sentry and Broadcast bomb; then the rest. Reinforce only in duo.
- Airdrop slots in the loadout (Phase 17); before that, all unlocked drops are available.
- **Friendly fire setting** (owner decision): on or off, default off, saved per player. When on, airdrops, explosives and bullets can hurt your duo partner; when off they cannot. Your own blasts can always hurt you, as barrels do today. In link mode the host's setting applies. Add it to settings and the pause menu.

**Acceptance**
- Each drop works in solo, duo and link mode, telegraphs its landing, and charges credits. The bomb caps boss damage.

**Gate (owner plays a boss with airdrops)**
1. Are the codes fun on a keyboard and usable on a phone?
2. Do the costs feel worth it?
3. Does the bomb feel huge without trivializing the boss?

**Prompt**
> Do Phase 19 from docs/ROADMAP.md using docs/ARMORY.md section 6 and data/armory.js airdrops. Start with the input and the Resupply crate end to end, then Sentry and the Broadcast bomb, then the rest two per ticket.

---

## Phase 20 · Bands, route rewards and more powerups `[ ]`

**Goal:** every route choice is a build choice. [7, 8]

**Work**
- Bands in five families with five slots from `DFArmory.bandFamilies`, picked from three with rarity. Duo bands from `DFArmory.duoBands`.
- Route map at the outpost showing the next two waves with reward icons (Band, Armory cache, Wealth haul, Supply depot, Safehouse, Elite den, Static shrine) next to the existing route modifiers.
- Five new wave powerups (section 7).

**Acceptance**
- Two runs with different band families play differently. Reward icons match what you get. Works in duo.

**Gate (owner plays two runs going for different families)**
1. Did you plan routes around rewards?
2. Did the two builds feel different?

**Prompt**
> Do Phase 20 from docs/ROADMAP.md using docs/ARMORY.md sections 7 and 8. Start with the band system and one family, then the route map with reward icons, then the other families one per ticket.

---

## Phase 21 · Horror systems `[ ]`

**Goal:** the dark is a mechanic. [10]

**Work**
- Noise from gunfire and explosions draws and wakes enemies; melee and silent weapons do not.
- Light: shootable lamps, flares and the flare pistol, light-averse enemies, Shades uncloak in light.
- New enemies with the `add-enemy` skill: Stalker, Screamer, sleeping clusters. All telegraphed and readable without color.
- The Broadcast's voice between waves and at cycle breaks, original lines approved by the owner.

**Acceptance**
- A quiet approach with melee can clear a sleeping cluster. Shooting a lamp changes how a room plays. New enemies pass the accessibility rule.

**Prompt**
> Do Phase 21 from docs/ROADMAP.md using docs/ARMORY.md section 10. Start with noise, then light, then each new enemy as its own ticket. Propose the Broadcast's lines for my approval before adding them.

---

## Phase 22 · Global leaderboard, Daily Broadcast and online relay `[ ]` (approved by the owner)

**Goal:** climb a shared leaderboard. [12]

**Work** (one online board for everyone; vitals and cards count; the personal board lives in the bunker from Phase 17)
- **On Cloudflare** (owner decision). The code lives in `server/` (a Worker plus Wrangler config), deployed by the `Deploy server` workflow when the owner has added the Cloudflare secrets (`harness/SETUP.md` Step 10).
- Leaderboard: a Worker with a D1 database. Submit depth, score, seed, version and the replay; the Worker replays it headless (the Phase 1 sim code, bundled with the Worker) within its CPU limits, or queues it for a verification Worker, before accepting.
- **Link mode relay:** port `net.js`'s relay to a Durable Object with WebSockets (one object per four-character room), so online duo works from the live site. Needs the Workers Paid plan. Keep `npm start` working for local play.
- Daily Broadcast: one fixed seed per day with its own board, starting at wave 1 (no deep insertion).
- Resumed runs (Phase 13b) submit one replay covering every session of the run.
- Privacy: a chosen display name only, no accounts, no tracking.

**Acceptance**
- A tampered score is rejected. A real run appears on the board. The game still works offline with the local leaderboard.
- Two browsers on the live site can open and join a frequency link room.

**Prompt**
> Do Phase 22 from docs/ROADMAP.md (approved in harness/BLUEPRINT.md). Propose the API, the Cloudflare layout (Worker, D1, Durable Object) and the replay verification first, then build the leaderboard, then move the link relay. Never put Cloudflare keys in the repo.
