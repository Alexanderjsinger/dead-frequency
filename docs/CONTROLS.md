# Controls

In Jungle UX RC2, **P → Field guide & controls** shows the current operator’s Overload and the next affordable Airdrop. A single **Q** press uses the current paid drop prototype. The directional entry in Phase 19 is the planned flow. **T** spends a full 60-point meter. Trainer and Mack have implemented effects. Hood and Toast still have placeholder activations.

One map for every device. Any new action gets a row here in the same change, with a binding for **every** column. A key may only appear once per player.

Existing bindings are in the current build; new ones arrive with the phase shown.

| Action | Player 1 keyboard | Player 2 keyboard (local duo) | Touch | Gamepad (standard mapping) | Phase |
|---|---|---|---|---|---|
| Move | WASD or arrows | IJKL | Left stick (floats where the thumb lands) | Left stick | shipped |
| Aim | Auto-aim (nearest target) | Auto-aim | Right stick (auto-aim when released) | Right stick (auto-aim when released) | shipped / 11 |
| Fire | Space (hold, or toggle in settings) | U | Right stick past the dead zone, or fire button | Right trigger | shipped / 11 |
| Reload | R | O | Reload button | X / Square | shipped |
| Dodge | Shift | ; | Dodge button | A / Cross | shipped |
| Shoot barrel | F | Y | Tap a barrel | Left trigger | shipped |
| Weapon | 1 to 8 today; 1 to 3 from Phase 17 (sidearm, primary, heavy) | . (period) cycles | Tap the belt | Y / Triangle cycles | shipped / 17 |
| Cycle throwable | E | (none: P2 uses its first stocked throwable) | Cycle button | D-pad up | shipped |
| Throw | G | (shared: see note) | Throw button | Right bumper | shipped |
| Medkit / Armor / Ammo pack | Z / X / C | (shared belt, used by P1) | Item tray | D-pad left / right / down | shipped |
| Melee | V | B | Melee button | B / Circle | 14 |
| Overload | T | N | Overload button (glows when full) | Both sticks clicked (L3 + R3) | 15 |
| Airdrop | Hold Q, then enter the code with WASD or arrows; the operator stands still while Q is held | Hold M, then enter the code with IJKL | Hold the airdrop button: radial wheel, slide to a drop | Hold left bumper, enter the code with the d-pad | 19 |
| Pause | P | (P1 pauses) | Pause button | Start / Options | shipped |
| Interact (extract, objectives) | Hold E for 0.6 s while standing at an interact point (a tap still cycles throwables) | Hold , (comma) for 0.6 s | Hold the interact button | Hold A / Cross | 16, 17 |

Notes:
- Gamepad face-button names show both layouts (Xbox / PlayStation).
- Holding Q (or M) never fires a weapon and never moves the operator, so codes cannot be entered by accident while moving.
- Player 2 keyboard has fewer keys by design; anything P2 cannot reach on the keyboard is either automatic or shared. A second gamepad gives P2 the full set.
- Touch targets are at least 44 px and respect safe areas. No action needs two simultaneous taps.
- Remapping (accessibility rule) works per player and rejects a key already used by that player.
