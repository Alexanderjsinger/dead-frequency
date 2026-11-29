# Debug flags

Every debug option in one place. Flags only work when `?debug` is also in the URL, except `autostart`, `style` and `duo`, which already exist for normal use. **Any change that adds a flag must add a row here in the same PR.**

| Flag | Example | Does | Added in | In this build |
|---|---|---|---|---|
| `autostart` | `?autostart` | Starts a run immediately (exists) | shipped | yes |
| `style=<id>` | `?autostart&style=noir` | Picks a broadcast style (exists) | shipped | yes |
| `duo` | `?autostart&duo` | Starts in local duo (exists) | shipped | yes |
| `art=new` | `?debug&art=new` | Adds the Jungle art-test props and icons to the default enemy atlas. | Jungle art test | yes |
| `art=old` | `?debug&art=old` | Uses the procedural drawing in place of both atlases. | Market Expansion | yes |
| `boss` | `?autostart&debug&boss` | Starts the current wave's boss immediately | shipped | yes, not in the kit's original table |
| `hud` | `?autostart&debug&hud` | Overlay: fps, sim ticks per frame, ms in update vs draw, enemies alive, bullets, particles, budget left, seed | Phase 1 | no |
| `hitbox` | `?autostart&debug&hitbox` | Draws enemy, player, bullet and cover collision shapes, and `clearShot` rays for the target lock | Phase 1 | no |
| `record` | `?autostart&debug&record` | "Download replay" on pause and death screens | Phase 1 | no |
| `seed=<n>` | `?autostart&debug&seed=1234` | Fixed run seed, for comparing builds | Phase 1 | yes |
| `wave=<n>` | `?autostart&debug&wave=12` | Starts the run at wave n | Phase 2 | yes |
| `audio=<weapon>` | `?autostart&debug&wave=3&field&audio=Widow%20revolver` | Equips a run-only weapon for audio comparison. Open /audio-review.html for links. | Audio pass one | yes |
| `field` | `?autostart&debug&wave=3&field` | Practice with a Warden, a selected Molotov, paired fuel and water drums, and a spike line. G throws and F shoots the nearest visible drum. Use `field=water` to start with a fire beside the water drum. | Enemy step 5 | yes |
| `role=<id>` | `?autostart&debug&role=office` | Isolated role practice with the equipped starting kit. Open /role-review.html for the encounter roster, including the five Step 6 practice fights at their introduction waves. | Enemy step 3 | yes |
| `frenzied` | `?autostart&debug&wave=4&frenzied` | Force Frenzied on every spawn in an isolated practice run, including bosses and split children. | Enemy step 2 | yes |
| `elite=<key>` | `?autostart&debug&wave=14&elite=volatile` | Every spawn gets that elite modifier | Phase 5 | yes |
| `nofeel` | `?autostart&debug&nofeel` | Disables shake, flashes, pops and hit-stop | Phase 6b | no |
| `route=<key>` | `?autostart&debug&wave=7&route=dark` | Forces a route modifier on the next wave | Phase 8 | yes |
| `nohazard` | `?autostart&debug&wave=11&nohazard` | Disables arena hazards | Phase 9 | yes |
| `spike=<id>` | `?autostart&debug&spike=U-01` | Turns on a spike experiment from `docs/UNKNOWNS.md` | when the spike lands | no |
| `cycle=<n>` | `?autostart&debug&cycle=2` | Starts at cycle n, wave 1 in practice | Phase 13 | yes |
| `room=<id>` | `?autostart&debug&room=harbor-03` | Forces a room template | Phase 16 | no |
| `map=<id>` | `?autostart&debug&wave=4&map=harbor-yard` | Forces a scrolling map template | Phase 16b | no |
| `resume` | `?debug&resume` | Shows the saved-run snapshot in the console and offers Continue even on an old version | Phase 13b | no |
| `credits=<n>` | `?autostart&debug&credits=5000` | Sets credits for testing the armory and airdrops; blocks score saving | Phase 17 | no |
| `ranks=<n>` | `?autostart&debug&ranks=10` | Sets every vital track to rank n for testing; blocks score saving | Phase 17b | no |
| `cards=<ids>` | `?autostart&debug&cards=boom,abr,goodboy` | Equips these cards regardless of slots or ownership; blocks score saving | Phase 17b | no |
| `god` | `?autostart&debug&god` | Operators and armor take no damage. Opens a temporary practice run, marked in the HUD. | First-session polish | yes |
| `hunt-test` | `/?debug&hunt-test` | Opens an isolated, persistent W1 Outpost with a named Drifter due at W2, 30 credits and two dig finds. Reload resumes the last saved stop. | preview | separate review profile |

## Rules
- Debug options require `?debug`. The `god`, `wave`, `boss`, `elite`, `cycle`, `route` and `nohazard` options open a temporary practice run. It never writes career progress, scores or a checkpoint. `seed` alone keeps the normal save flow for reproducible tests.
- The HUD overlay is the first stop for performance questions: if a frame is slow, it shows whether update or draw is the cause before anyone optimizes.
- Keep flags combinable. `?autostart&debug&seed=7&wave=19&hud&hitbox` should just work.

## Character tree test careers

Append `?tree-test` to open four level-13 sandbox careers. Select an operator and open **Bunker → Growth** to allocate points. Reloading preserves sandbox choices. A plain URL opens normal career storage. Daily broadcasts always use a temporary career.

Boss practice links at /role-review.html open each scheduled fight on seed 48291 with the normal keyboard controls. W20 starts both bosses. For cue inspection, append &god to a practice URL.
