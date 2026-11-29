# Art test: Jungle slice

**Status:** owner direction (2026-11-28). A test, not a rollout. Visual reference: `art/ART_TEST_BOARD.png`.

## Goal
Find out whether the new art direction reads well in play, at desktop and phone size, without changing anything for players. The new art shows only with `?debug&art=new`. Without the flag, the game looks exactly as it does today.

## What is in the pack
| Path | What it is |
|---|---|
| `art/source/` | The three draft sheets, untouched. Reference only. Never loaded by the game. |
| `art/ART_TEST_BOARD.png` | What to use, regenerate, park and ignore. If this doc and the board disagree, ask the owner. |
| `assets/art/jungle-test.atlas.png` | One atlas with every sprite in the test (rough cut from the sheets). Goes in the folder the game serves, next to `index.html`. |
| `assets/art/manifest.json` | Sprite ids, frame rectangles, size and fps. |
| `art/test-slice/sprites/` | The same sprites as single PNGs, for review only. |

## Sprites in the test (board section 1)
| Sprite id | Size | Replaces in the game |
|---|---|---|
| `prop.crate`, `prop.crate.broken` | 48 | Crate cover; broken frame after its first hit (if crates take hits; if not, solid only) |
| `prop.fern` | 48 | Jungle cover pieces (`DFRooms` Jungle cover) |
| `prop.barrel.fuel` | 48 | Red barrels (the F interaction) |
| `wpn.pistol.held` | 32 | Service pistol drawn in the operator's hand |
| `ui.credit` | 32 | Credits icon in the HUD and Outpost |
| `ui.core` | 32 | Cores icon in the Bunker |
| `enemy.drifter` | 32, 3 frames, 6 fps | Drifter body (keep its hit flash, health and elite glow drawn on top) |
| `npc.merchant` | 64 | Trader at the Trading Post interaction point |
| `boss.gatekeeper.bush` | 128 | Gatekeeper body, wave 5 only (keep its telegraph lines, charge lane and health bar) |

**Anchor:** each frame box is anchored at bottom center (the feet). Draw it so that point sits on the entity's ground position.

## How to wire it
1. **Loader.** Add `art.js` (classic script, loaded before `game.js`, same `?v=` value). With `?debug&art=new` it loads `assets/art/manifest.json` and the atlas. Otherwise it does nothing.
2. **One draw call.** `DFArt.draw(ctx, id, x, y, {frame, scale, flipX, alpha})` returns `true` if it drew and `false` if the art is off, still loading, or the id is missing. Each existing draw site calls it first and keeps its current drawing as the fallback: `if (!DFArt.draw(...)) { /* current code */ }`.
3. **Change nothing else.** Hitboxes, collision, telegraphs, health bars, elite glows, damage numbers, the flashlight and the broadcast style filters stay exactly as they are. The art sits under the existing overlays.
4. **Register the flag.** Add `art` to `docs/DEBUG.md`. The ticket is `first_session: none`, since players never see it.
5. **Provenance.** Add `art/README.md`: which tool generated the sheets, the date, and the terms of use. Add `art/source/**` and `art/README.md` to the protected paths in `harness/control.json`.

## Rules for this test
- **Heroes do not change.** The four heroes keep their current art. The "enemy silhouettes" on sheet 1 are the heroes and are not used.
- **Two currencies only:** credits (gold coin) and cores (amber battery). Ignore the other currency art.
- **No NPC expression frames.** Expression rows on the NPC sheet show the wrong faces.
- **Never color alone.** If a sprite replaces something whose threat state was shown by color, keep the existing shape or line telegraph on top.
- **Nothing from sections 2 to 4 of the board** is wired in this test.

## How it is judged
Play waves 1 to 5 of the Jungle twice on the same seed (`?debug&seed=<n>`): once without `art`, once with `art=new`. Desktop 1280×720 and phone 390×844. Screenshots at the same five moments: wave 1 start, first barrel, Trading Post, the Gatekeeper's first charge, the Outpost. Record:
1. **Read:** can you pick out every enemy from the ground at phone size within half a second?
2. **Telegraphs:** is every attack tell still clear, including in grayscale (screenshot desaturated)?
3. **Player stands out:** is the operator the easiest thing to find on screen?
4. **Frame rate:** steady in wave 5 with the most enemies on screen.
5. **Mismatch:** does anything look out of style next to the current hero art and ground?

The result goes in a PR comment with the screenshots side by side. The owner decides: roll out, regenerate assets first, or change direction.

## After the test
If it passes: regenerate the board's section 2 assets one by one on transparent backgrounds at the listed sizes, replace the rough cuts, then one ticket per biome. Each enemy, boss and NPC beyond this slice gets its own ticket.
