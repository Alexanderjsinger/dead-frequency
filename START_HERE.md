# Start here

> Already applied an earlier version of this kit? Use `APPLY.md` instead of the steps below.

This folder is a kit for building Dead Frequency in Cursor. It gives Cursor's agent the plan, the rules and step-by-step procedures, so each session picks up where the last one left off. No terminal needed. The agent runs the commands itself.

## 1. Add the kit to your project

1. Unzip this folder.
2. In Cursor, open your `dead-frequency` project.
3. Drag everything inside the unzipped folder (`AGENTS.md`, `.cursor`, `data`, `docs`, `tools`, this file) onto the top level of the project in Cursor's file panel. If Cursor asks about replacing an existing `.cursor` folder, choose to merge or keep both. Do not delete anything you already have there.
   - The `.cursor` folder starts with a dot, so your computer may hide it. On a Mac, press Cmd + Shift + . in Finder to show hidden files. On Windows, turn on "Hidden items" in File Explorer's View menu.
4. Check that Cursor sees the kit: open **Cursor Settings → Rules**. The six rules (`00-project-core` through `40-content-and-ip`, including `35-accessibility`) and the eleven skills should be listed.

## 2. Run the first phase

Open a new Agent chat and paste:

> Read AGENTS.md and docs/ROADMAP.md. Do Phase 0 only. Wire data/waves.js into index.html before field-systems.js, bump the cache string on every script and style tag, add reports/ to .gitignore, and add an npm script "curve" that runs node tools/curve.mjs --check. Run npm test and npm run curve and report the results. Do not change gameplay.

## 3. Keep going

Each phase in `docs/ROADMAP.md` ends with a ready-made prompt. Paste them one at a time, in the priority order in `harness/BLUEPRINT.md`. When the agent says a phase is done, it should have run the `close-phase` checklist. If it did not, ask it to: "Run the close-phase skill."

Useful things to say to Cursor at any point:

| You want | Say |
|---|---|
| See how hard the run is | "Run the balance loop, one iteration, and show me the curve report." |
| Change a wave | "Use the design-wave skill to make wave 14 feel more like an ambush." |
| Add an enemy | "Use the add-enemy skill to add an enemy that does X. Propose the design first." |
| Add a weapon effect | "Use the add-weapon skill to give the shotgun knockback." |
| Check in | "Run the close-phase skill and tell me where we are." |

## What is in the kit

| Path | What it does |
|---|---|
| `AGENTS.md` | The short guide Cursor reads every session |
| `.cursor/rules/` | Rules: architecture, where tuning lives, keeping the game ready for a headless sim and mobile, accessibility, content rules |
| `.cursor/skills/` | Procedures: add an enemy, design a wave, add a weapon, run the balance loop, add an arena hazard, game feel, design room, design decision, design audit, first-session check, close a phase |
| `docs/DESIGN_CORE.md` | What the game is for: identity, fantasy, loop, pillars, player, mood. Approved |
| `docs/CONTROLS.md` | Every binding for keyboard, duo keyboard, touch and gamepad |
| `docs/UNKNOWNS.md` | Open risks and the cheap experiments that answer them |
| `data/waves.js` | The 25-wave cycle, endless cycles and economy as data. Every difficulty number lives here |
| `data/armory.js` | Every gun, blade, throwable, airdrop, band and Overload as data |
| `docs/ARMORY.md` | The armory and endless descent: each system and the game it borrows from |
| `tools/curve.mjs` | Checks the difficulty curve and draws charts in `reports/curve.html` |
| `docs/ROADMAP.md` | Part 1 (Phases 0 to 12, plus 6b, 7b, 10b) and Part 2 (Phases 13 to 22), each with a goal, checks and a prompt |
| `docs/AUDIT.md` | What is wrong in the current build and where |
| `docs/WAVE_PLAN.md` | The 25 waves explained |
| `docs/BALANCE_TARGETS.md` | The numbers the run should hit |
| `docs/WEAPONS.md` | Weapon roles, traits, tiers and boss rewards |
| `docs/BALANCE_LOG.md` | A running record of every tuning change |
| `THIRD_PARTY_NOTICES.md` | Attribution for material adapted from outside (Apache-2.0) |
| `docs/DEBUG.md` | Every debug URL flag, which phase adds it |
| `docs/EXTERNAL_REVIEWS.md` | Outside skill sets reviewed so far and what was decided |
