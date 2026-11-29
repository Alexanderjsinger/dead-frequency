# Market Expansion RC2 verification

## Original requests

| Request | Verified in RC2 |
|---|---|
| Default sound | Fresh profiles show Sound on. Audio unlocks on interaction. Mute survives reload. |
| Burning Bush | Wave 5 map, encounter, radio, clear screen and death recap use the new name. |
| Enemy art and encounter variety | The owner’s draft drives the atlas. Play checks covered Cleavers, Pumpkin Heads and the draft bosses. The older drawing remains available as a fallback. |
| Merchant weapons and teasers | Widow revolver, Hush twins, Nailer, Mourner LMG and Quill crossbow appear with depth, price or blueprint requirements. The 30% discount, replacement preview and wallet receipt were verified. |
| All six melee weapons | Baseball bat, golf club, chainsaw, machete, inflatable sword and foam finger appear in Melee. A trial purchase can be equipped and resumed from a checkpoint. |
| Menus | Field notes, loadout, shop previews, back paths and the focused route action were checked at both widths. |

## Regression sweep

- Chromium at 1280 × 800 and 390 × 844 covered Jungle combat, both Burning Bush exits, route choices, shop purchase and resume, touch, keyboard, simulated gamepad menu controls, Daily isolation, legacy migration, quit and restart, and a two-browser frequency link.
- Boss health follows the visible enemy, including when two bosses share the encounter. The HUD contains only the player's health bar. Keyboard and touch could order ammo, and the Service pistol reloaded with zero shared reserve.
- A controlled browser progression pass reached wave 26 through 20 combat rooms and five safe visits, selected the cycle-end Distortion, and resumed from the wave 25 checkpoint. Combat rooms ran spawns, hazards and attacks before the test resolved the remaining enemies to exercise the portal and rewards.
- A headless sweep exercised 400 seeded encounters across waves 1–50. It checked loading, routes, simulation, drawing and finite ammo state across six region variants and 23 enemy types. All 42 automated tests and the low, mid and high balance checks passed.

## Fixes found in the sweep

- Extended Magazine disappeared after resume because the checkpoint stored the loaded rounds without the capacity upgrade. It now saves the capacity bonus separately.
- The shared heat lock prevented a switch to the Service pistol from providing an immediate fallback. Venting now blocks firing only on heat-enabled weapons.
- An ammo drop purchased just before a clear could land in the wrong room. A paid drop now settles when the portal opens.

## Review limits

The full-cycle pass is controlled progression coverage. The Jungle had separate combat playthroughs. Physical gamepads and a new human playtest were outside this pass. Hood and Toast still have placeholder Overloads from the prior build.
