---
name: add-weapon
description: Add or change anything in Dead Frequency's armory (a gun, melee weapon, throwable, airdrop, band, powerup, weapon trait, tier, upgrade track or upgrade card) from data/armory.js. Use when asked to add or change weapons, melee, throwables, airdrops, bands, powerups, or shop and armory items.
---

# Add or change a weapon

Read `docs/ARMORY.md` and `docs/WEAPONS.md` first. Every item needs a role: a problem it solves better than the others. Its numbers start from its entry in `data/armory.js`; add the entry there first if it is new.

## Persistence
Armory items, upgrade levels and credits persist across runs (owner direction). Any change to how items are stored needs a `DF.hydrate()` migration and a test, and must never lose an owned item or credits.

## Other item kinds
- **Melee:** reads damage, arc, reach and rate from `DFArmory.melee`; draws a swing arc telegraph; executions per `docs/ARMORY.md` section 4.
- **Throwables:** extend the `throwables` table in `field-systems.js`; reuse `launchThrowable`, `projectileBlast` and zones.
- **Airdrops:** reuse the throwable beacon; landing beam and countdown at least 2 s; crush on landing; cost, cooldown and per-wave limit from data.
- **Bands and powerups:** one band per slot; effects implemented once and keyed by id; duo bands check both operators.

## Places a weapon touches
1. `weapons` table in `game.js`: `extraMag`, `delay`, `damage`, `range`, `color`, plus optional `spread`, `accuracy`, `burst`, `impact`, `throw`, `speed`, and new trait fields (`shred`, `knockback`, `stagger`, `pierce`, `ignoresShield`, `chain`) and `tiers`.
2. `weaponSlots`: order sets the number key (1 to 8) until Phase 17. From Phase 17 the run carries three guns by slot type (`slot` in `data/armory.js`: sidearm, primary, heavy) on keys 1 to 3, so new weapons need a `slot`, not a key.
3. `shop`: name, detail, cost, ammo, unlock `wave` (use the act's first wave).
4. `drawPlayer()`: barrel length in the length map.
5. `shopArt()`: icon.
6. Mastery works automatically by weapon name. Do not rename existing weapons, because mastery is saved by name.

## Traits
- Implement each trait once in the bullet hit code in `step()`, reading `bullet.<trait>` copied from the weapon in `shoot()`.
- No `if (run.weapon === 'Name')` checks in logic. If you need one, it should be a trait.
- Traits must be sim-safe and work for both operators.

## Tiers
- `tiers: [{name:'Mk II', act:3, costMult:.6, damageMult:1.2, ...traitChanges}, {name:'Mk III', act:5, costMult:1, ...}]`.
- Today tiers live on the run as `run.tiers[weaponName] = 0|1|2`. From Phase 17 they are permanent: read `career.armory.upgrades[weaponName].trait` (0, 1, 2), plus any run-only tier from a boss reward. Apply tier effects when building the bullet, not by editing the `weapons` table at runtime.
- Outpost shows a tier button under each owned weapon once its act is reached.

## Upgrade cards
- Weapon-specific cards go in `upgrades` with a `requires:'Weapon name'` field. `salvage()` filters the pool by owned weapons.

## Done when
- The weapon's best-use situation from `docs/WEAPONS.md` works in a debug wave, and you have described what you saw.
- Switching weapons keeps per-weapon magazines (`op.magazines`) correct for both operators.
- `npm test` passes, including mastery tests. `node tools/curve.mjs --check` passes.
