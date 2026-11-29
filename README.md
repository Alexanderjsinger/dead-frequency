# Dead Frequency

A wave-based zombie roguelite played in the browser. You hold a yard through five regions of five waves each. Wave 25 restores the relay. Credits spent at the outpost and the career carry between runs.

Drop in three ways:

- **Solo.** One operator, the original run.
- **Local duo.** A second operator on the same keyboard. Shared credits, armor, reserve ammo, and throwables. Separate health and magazines. Stand on a downed partner to revive them. If both of you go down, the run ends. A partner who bleeds out comes back at the next route.
- **Frequency link.** One player opens a four-character room. The other tunes in from a second browser. The host runs the field. The guest sends movement and fire. Both browsers need to be pointed at the same `npm start` address. The static pages do not include that relay.

## Play

```bash
npm install
npm start
```

Open the printed address. The default port is 8741. Choose **Play Solo** to enter the Jungle, or open **Co-op & broadcast styles** for the other drop-in modes. See [PLAYTEST.md](PLAYTEST.md) for the first-session release checks.

### Controls

| Key | You | Partner on this keyboard | Partner over a link |
| --- | --- | --- | --- |
| Move | WASD or arrows | IJKL | WASD or arrows |
| Fire | Space | U | Space |
| Reload | R | O | R |
| Dodge | Shift | ; | Shift |
| Barrel | F | Y | F |
| Pause | P | — | — |

`1`–`3` select the sidearm, primary, or heavy slot. `V` swings your melee weapon. `E` cycles throwables, `G` throws. `Z`, `X`, and `C` use the medkit, armor, and ammo. The medkit goes to whoever is hurt worse. The host handles the outpost and upgrades. In safe rooms, press `E` beside the cache or trader, or tap the interaction. Local player two can interact with `H`.

## Routes

Open the map from the outpost. Choose a route icon once to preview the encounter and payoff, then choose that icon again to enter. With a keyboard, use the arrow keys and Enter. Escape brings you back to the outpost. Merchant and Treasure are safe rooms with a trader or a cache to interact with.

## Broadcasts, contracts, relics

Six broadcasts are on the title screen from the first run: Field signal, Noir, Neon quay, Pulp ink, Bone church, and VHS relay. They change the color of the yard and the interface. Pick one before you begin.

Contracts sit on top of the existing level perks:

- First chorus — 25 kills in a run. Unlocks the Medic pin.
- Past the quay — reach wave 8. Unlocks Spotter notes.
- Kill the broadcast — drop a region boss. Unlocks Iron choir.
- Outpost regular — spend 100 credits in a run. Unlocks the Flare rig.
- Two frequencies — clear 3 waves with a partner in one run. Unlocks Linked magazines.

Equip one owned relic on the title screen. Kills with a firearm also raise that gun’s damage permanently, one point per 40 kills, up to +6.

Careers save in this browser under `dead-frequency-v2`. An older `dead-frequency-v1` save is picked up the first time you play.

## Tests

```bash
npm test
```

The tests cover contract unlocks, save hydration, weapon mastery, and a two-client frequency room.
