# Third-party notices

## gamedev-skills/awesome-gamedev-agent-skills

Source: https://github.com/gamedev-skills/awesome-gamedev-agent-skills
License: Apache License 2.0 (https://www.apache.org/licenses/LICENSE-2.0)

Used in this repo:
- `.cursor/skills/game-feel/SKILL.md`: adapted from `skills/disciplines/game-feel/SKILL.md`. Changed: rewritten for a plain canvas JavaScript renderer, split into draw-only and simulation-safe effects, tied to Dead Frequency's event bus, duo and link mode, debug flags and checks. Starting values (trauma decay, shake limits, hit-stop durations, tier presets) come from the original.
- `.cursor/rules/30-input-mobile-ready.mdc`: radial deadzone and input buffering values adapted from `skills/disciplines/input-systems/SKILL.md`.
- `docs/WAVE_PLAN.md` and `tools/curve.mjs`: the "preview the next wave" idea, adapted from `skills/genres/tower-defense/SKILL.md`. Its "almost afford" economy idea was used at first and later replaced (persistent wealth makes armory pacing the right measure).

Copyright and trademark notes for the original project are in its `NOTICE` file.

## github/awesome-copilot, `skills/game-engine`

Source: https://github.com/github/awesome-copilot/tree/main/skills/game-engine
License: MIT (repository). Parts of its reference text are compiled from MDN Web Docs, which carry MDN's own license, so nothing was copied.

Consulted only, nothing copied: the fixed-timestep accumulator loop and Gamepad API guidance informed `.cursor/rules/20-sim-render-split.mdc` (Fixed timestep, Replays) and `.cursor/rules/30-input-mobile-ready.mdc` (Gamepad), written in our own words.

## Stanislav Stankovic, game design skill bundle and Medium articles

Source: https://github.com/Stanestane/game-design-skills-bundle and four Medium articles by the author (bundle overview, creative ideas, prototyping, concept clarity).
License: PolyForm Noncommercial 1.0.0 for the skills; commercial use needs a separate license from the author.

Not copied or adapted. No skill files are in this repo. The ideas we use are drawn from the articles' public descriptions and from established, widely published methods, written in our own words:
- The GROW model (Goal, Reality, Options, Way forward), originally from coaching (John Whitmore and colleagues): `.cursor/skills/design-decision/SKILL.md`
- One-page design documents (Stone Librande, GDC): `docs/DESIGN_CORE.md`
- Design pillars, core loops, player fantasy, personas: `docs/DESIGN_CORE.md`
- Known and unknown unknowns, learning prototypes, playtest gates: `docs/UNKNOWNS.md`, roadmap gates
- The peak-end rule (Daniel Kahneman and colleagues): `.cursor/skills/design-audit/SKILL.md`

## Do not install as a skill
Broad, general-purpose game skills (like the one above) trigger on nearly every task and pull in framework, ECS or genre-template advice that conflicts with this project's architecture. Borrow specific ideas through a ticket instead.

## Operator portraits

The Trainer, Hood, Mack, and Toast portraits use the character sheet supplied by the game owner for this update. The sheet carries the KIRA and Studio Kodama marks. The game also includes original canvas sprites drawn from that reference.

## Audio pass one

The owner supplied twelve additional royalty-free recordings for weapon discharge, revolver handling, explosions, crate destruction and water. Original filenames, creator handles as supplied, SHA-256 hashes and playback treatment are recorded in [the audio provenance file](dist/audio/pass-one/README.md). Original MP3 bytes are preserved. Runtime excerpts and mixing are configured in `dist/data/audio.js`.

## Audio pass two

Twelve additional owner-supplied recordings provide dog and squirrel calls, zombie vocals, surface footsteps, creek water and Harbor ambience. [The pass-two provenance table](dist/audio/pass-two/README.md) records original filenames, supplied creator handles and hashes. Playback excerpts and gain adjustments use the original MP3 bytes.

## Audio pass three

Five owner-supplied recordings provide chest opening, coin payout, reward confirmation, player collapse and boss-clear music. [The pass-three provenance table](dist/audio/pass-three/README.md) records original filenames, supplied creator handles and hashes. The game selects excerpts from the original MP3 bytes at runtime.
