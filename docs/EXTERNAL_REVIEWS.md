# External sources reviewed

Outside skills, libraries and catalogs that were evaluated for this project, and what was decided. Check here before evaluating something again. Agents never install outside skills, MCP servers or packages; they propose them to the owner through `harness/STATE.md`.

| Date | Source | License | Decision | Taken |
|---|---|---|---|---|
| 2026-11-28 | gamedev-skills/awesome-gamedev-agent-skills | Apache-2.0 | Adapt selected ideas; do not install (most skills are for other engines) | `game-feel` skill (adapted), radial dead zone and input buffering, next-wave preview, "almost afford" economy check, pacing breathers. Credited in `THIRD_PARTY_NOTICES.md` |
| 2026-11-28 | skilldb.dev (Game Design and Game Production packs) | None stated, paid content | Do not install or copy. Used the topic list only as a gap checklist | Original work prompted by gaps: accessibility rule, local run log (Phase 10b), QA severity levels, scope control |
| 2026-11-28 | github/awesome-copilot `skills/game-engine` | MIT, with text compiled from MDN | Do not install (triggers on every game task, pushes frameworks and ECS) | Ideas only: fixed timestep, replays, Gamepad API |
| 2026-11-28 | Stanislav Stankovic game-design-skills-bundle and 4 Medium articles | PolyForm Noncommercial (commercial license required for a shipped game) | Do not install or copy. Owner may use the skills personally in design chats, or buy a commercial license | Methods only, in our own words: design core (fantasy, loop, pillars, persona, emotion), playtest gates, unknowns register and spikes, design-decision skill (GROW plus options), weekly design-audit skill, death recap, session-length decision |
| 2026-11-28 | skills-hub.ai `web-game` | Not stated | Do not install (scaffolds a new Phaser, PixiJS or Three.js project with Vite and TypeScript; conflicts with no-build plain JS) | Ideas only: debug HUD and hitbox overlays (`docs/DEBUG.md`); PWA install listed as an owner decision |

## Corrections after the owner's direction (2026-11-28)
- The run is endless (cycles), not 25 waves with a victory. Fixed in the design core, wave data, roadmap Phases 2 and 13, and the curve tool.
- Wealth persists. The run wallet and 10% bank share (our own earlier plan) are dropped, and the "almost afford" check (from the tower-defense skill) is replaced by in-run sinks and armory cadence.
- The persona and pillar 4 no longer treat persistent power as a problem; amassing an armory is the core of the game.
- The irreverent style elements were wrongly flagged as tone clashes. They are intentional; the content rule now protects them. The only content limits are original material (no borrowed names or quotes) and a Teen or 12+ range.

## How to evaluate the next one
1. What does it assume about the project (engine, framework, build step, language)? If it conflicts with `AGENTS.md`, it is ideas-only at best.
2. When would it trigger? Broad triggers ("any game task") mean it loads constantly and steers every ticket. Narrow ones are safer.
3. License: only MIT, Apache-2.0, BSD or CC0 material may be adapted, with a line in `THIRD_PARTY_NOTICES.md`. No license or paid content means ideas only.
4. Does it run commands, write outside the repo, phone home, or need credentials? If so, never in the unattended loop.
5. What does it add that we lack? Write only that, in our own words, through a ticket or an owner-approved update.
