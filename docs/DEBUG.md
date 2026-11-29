# Debug flags

Every debug option in one place. Flags only work when `?debug` is also in the URL, except `autostart`, `style` and `duo`, which already exist for normal use. **Any change that adds a flag must add a row here in the same PR.**

| Flag | Example | Does | Added in | In this build |
|---|---|---|---|---|
| `autostart` | `?autostart` | Starts a run immediately (exists) | shipped | yes |
| `style=<id>` | `?autostart&style=noir` | Picks a broadcast style (exists) | shipped | yes |
| `duo` | `?autostart&duo` | Starts in local duo (exists) | shipped | yes |
| `boss` | `?autostart&debug&boss` | Starts the current wave's boss immediately | shipped | yes, not in the kit's original table |
| `hud` | `?autostart&debug&hud` | Overlay: fps, sim ticks per frame, ms in update vs draw, enemies alive, bullets, particles, budget left, seed | Phase 1 | no |
| `hitbox` | `?autostart&debug&hitbox` | Draws enemy, player, bullet and cover collision shapes, and `clearShot` rays for the target lock | Phase 1 | no |
| `record` | `?autostart&debug&record` | "Download replay" on pause and death screens | Phase 1 | no |
| `seed=<n>` | `?autostart&debug&seed=1234` | Fixed run seed, for comparing builds | Phase 1 | headless `DF_SEED` only, no URL flag |
| `wave=<n>` | `?autostart&debug&wave=12` | Starts the run at wave n | Phase 2 | yes |
| `elite=<key>` | `?autostart&debug&wave=14&elite=volatile` | Every spawn gets that elite modifier | Phase 5 | yes |
| `nofeel` | `?autostart&debug&nofeel` | Disables shake, flashes, pops and hit-stop | Phase 6b | no |
| `route=<key>` | `?autostart&debug&wave=7&route=dark` | Forces a route modifier on the next wave | Phase 8 | yes |
| `nohazard` | `?autostart&debug&wave=11&nohazard` | Disables arena hazards | Phase 9 | yes |
| `spike=<id>` | `?autostart&debug&spike=U-01` | Turns on a spike experiment from `docs/UNKNOWNS.md` | when the spike lands | no |
| `cycle=<n>` | `?autostart&debug&cycle=2` | Starts at cycle n, wave 1 | Phase 13 | no |
| `room=<id>` | `?autostart&debug&room=harbor-03` | Forces a room template | Phase 16 | no |
| `map=<id>` | `?autostart&debug&wave=4&map=harbor-yard` | Forces a scrolling map template | Phase 16b | no |
| `resume` | `?debug&resume` | Shows the saved-run snapshot in the console and offers Continue even on an old version | Phase 13b | no |
| `credits=<n>` | `?autostart&debug&credits=5000` | Sets credits for testing the armory and airdrops; blocks score saving | Phase 17 | no |
| `ranks=<n>` | `?autostart&debug&ranks=10` | Sets every vital track to rank n for testing; blocks score saving | Phase 17b | no |
| `cards=<ids>` | `?autostart&debug&cards=boom,abr,goodboy` | Equips these cards regardless of slots or ownership; blocks score saving | Phase 17b | no |
| `fresh` | `?debug&fresh` | Plays on a temporary empty profile: the first-session ladder starts from zero and nothing is revealed. Your real save is not read or changed, and the run saves no score. Combines with `wave=<n>` for QA of a later ladder slot | Phase 1b | no |
| `onboard` | `?debug&onboard` | Logs every ladder reveal to the console (id, slot, trigger, teach line) and lists hidden systems on the pause screen | Phase 1b | no |
| `god` | `?autostart&debug&god` | Operators take no damage (for checking long waves and bosses quickly; QA never uses it for pass or fail on difficulty) | Phase 2 | no |

## Rules
- Debug code never runs without `?debug`. It must not change balance numbers or saves (except `god`, which also blocks the run from saving a score).
- The HUD overlay is the first stop for performance questions: if a frame is slow, it shows whether update or draw is the cause before anyone optimizes.
- Keep flags combinable. `?autostart&debug&seed=7&wave=19&hud&hitbox` should just work.
