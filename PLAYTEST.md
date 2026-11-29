# Combat HUD · First-session UX RC2

In-combat information sits above the arena. The gear tray sits below it, with illustrated slots for equipped weapons and carried items. The pause panel holds score, credits, level, and the field guide. The guide explains the implemented Overloads and previews the next affordable Airdrop with its price and arrival time.

Chrome checks used the comment viewport (874 × 985), a laptop (1280 × 800), and a narrow touch profile (390 × 844). They verified the HUD and gear tray do not cover the arena, the weapon slots switch correctly, and quick Q and T presses work. The independent first-time-player gate remains pending.

---

# First-session UX RC1

The latest candidate is `jungle-ux-rc1`. The [screen blueprint](docs/UX_BLUEPRINT.md) identifies the first-session changes and the open design decisions.

- Browser automation at 1280 × 800 and 390 × 844 completed the first Armory purchase and verified that an in-combat reload rolled back provisional gains while retaining that purchase.
- At 1280 × 800, the SMG and knife run cleared the Gatekeeper and entered Harbor. At 390 × 844, a Ward and Scout rifle run cleared the Gatekeeper and extracted. These used keyboard input and the normal combat simulation, stepped by the test harness.
- Separate targeted tests reloaded the pending Gatekeeper reward, resumed the Harbor map without a duplicate reward, secured an eligible blueprint, verified the first-death return in three presses, and checked quit, abandon, and the Daily score-only flow.
- The older shared career migrated to Trainer while the existing Mack checkpoint stayed with Mack. Separate tests covered short keyboard and touch flows, simulated Gamepad API confirm and back, and a linked guest opening the Merchant stop.
- The six-person first-time-player test still needs real participants. The automated first-shot timing is a technical check. RC3 and the live version remain separate from this candidate.

---

# Jungle RC3 roster check

Trainer, Hood, Mack, and Toast use the supplied selection artwork and distinct canvas sprites in the arena. The keyboard keys follow the display order. Existing checkpoint operator IDs and historical score labels still load.

All four operators were selected and fired a shot in Chrome at 1280 × 800 and 390 × 844. An older Mack checkpoint and historical leaderboard entries loaded in the updated build. Mack and Toast also appeared correctly on the linked guest's screen.

---

## Jungle RC2 playtest

From the outpost, open the full-screen map. Select an icon once to preview and again to enter. Arrow keys and Enter work on the map, and Escape returns to the outpost. Dialogue sits beside the operator or trader.

- At 390 × 844 in Chrome, a touch-profile browser tapped Treasure twice, walked to the cache with touch input, and tapped to claim 36 credits. Reloading from the outpost kept the credits and the chosen route.
- At 1280 × 800, keyboard input previewed and entered Merchant, opened the trader, and confirmed the 30% discount in the shop. Both rooms had zero spawns. Moving the operator also moved the dialogue blurb.
- Linked Chrome clients loaded the same trading-post layout. The guest approached and interacted with the trader, and the host received the discount.
- Keyboard test runs with the starter pistol, SMG and knife, and Ward and Scout rifle cleared the Gatekeeper and entered Harbor. The six-person first-time-player release gate below is still pending.

---

## Jungle RC1 baseline

The candidate covers Play Solo through the first Gatekeeper clear or death. The source ZIP and local preview use the same `jungle-rc1` build. Open **Play Solo** from a fresh browser profile. Seed 48291 reproduces the technical playthroughs at `/?debug&seed=48291`.

## Findings and fixes

| Observation | Change |
| --- | --- |
| Space before the first enemy arrived produced no shot. | A deliberate Space press can fire immediately in wave 1. Held Space still waits for an aimable target. |
| Blood, lighting, and pickup labels competed with incoming bolts. | Hit, kill, block, and successful dodge have separate shapes. Warnings and hostile bolts draw above those effects. The cues also draw in reduced-motion mode. |
| A stationary keyboard knife swing could lose its facing. | The knife now uses the operator’s facing when standing still. The close-range test landed knife attacks in Canopy Camp. |
| After a purchase, focus stayed on the just-bought offer. | The first purchase moves keyboard focus to the route action. Up continues from anywhere in the outpost. A sole route has one Continue button. |
| Wild Wave could be unreachable or obscure the value of the extra fight. | After wave 3, every path offers Wild Wave and one safer road. The preview names the Warden, the rifle and ammo, and any primary slot replacement. |
| The recap did not consistently distinguish attacks and run earnings. | The recap gives the final attack, a relevant tip, XP earned during the run, and what carries over. Enter deliberately starts the next run. |

## Technical playthroughs

- Fresh keyboard starts at 1280 × 800 and 390 × 844 fired in under one second in real-time Chrome automation. These are automated timings from the ready title screen.
- Full keyboard-input runs used fixed simulation steps with normal health and damage. The Service pistol baseline, Rivet SMG with Combat knife, and Ward with Scout rifle all cleared the Gatekeeper and entered Harbor. The baseline used ordinary supplies with no permanent upgrades or added gun. The close-range and ranged routes were tested on separate fresh saves.
- The muted, reduced-motion combat fixture exercised an actual hit, lethal hit, shield block, empty dodge, and a dodge that negated a hostile projectile. It was checked at both sizes. The test also drew a hostile projectile over particles.
- The Wild Wave rifle and reserve survived outpost reload. An older save and outpost checkpoint retained the saved credit balance, XP, broadcast style, health, and equipment. A real death at both widths left the recap open on Space and resumed with the retained XP on Enter.
- Two Chrome clients joined a frequency and exchanged guest keyboard movement and host state. Both loaded the same authored room.
- The automated suite includes relay coverage, 200 Jungle route seeds, authored spawn clearance, dodge confirmation, and an idempotent reward check.

## First-time-player release gate

Recruit six first-time keyboard players, three at each width. Use fresh saves and normal play. On the first run, record time to first shot, the risk and payoff they expect before committing to a route, their first purchase and continuation, and what they can explain at the clear or death. Record pauses, missed warnings, and requests for help. On a second run, have them try the other build and describe what changed in their play.

Pass when each player fires within 30 seconds, explains the route choice, completes a purchase and continues without coaching, and understands the outcome and what carried over. At least one player should knowingly pick Wild Wave for the rifle. The muted cues also need first-time recognition checks at both widths. Fix missed gates and repeat those steps with fresh players before live promotion. This independent session is pending.
