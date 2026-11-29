# Audio pass one

Built from staging after the Step 6 merge. Use `/audio-review.html` to compare weapons against the same seeded field setup. The `audio` parameter requires `debug` and opens a temporary practice career.

## Mixer

`dist/data/audio.js` owns sample paths, gains, start offsets, durations, pitch and overlap limits. It also maps weapons to shots, reloads and casing behaviour.

The render-side `DFAudioMixer` uses weapon, threat, world, reward, ambience and music gain buses feeding a master gain and compressor. Synthesized cues use the threat bus. Square/sawtooth cues duck weapons, world and music briefly. Panning and distance attenuation use the local operator, including the guest operator in linked play. Future ambience and reward passes can use their existing buses.

One minigun source per operator renews its lease with resolved shots. Release, reload, weapon swap, pause, room transition, tab hiding and mute stop it. Delayed casings and reload clicks stop on mute and pause. Swapping weapons cancels the previous reload sound. The sound preference remains the device's existing saved toggle.

Audio loads after a browser interaction. A missing sample uses a short synthesized cue, retries its load on a later attempt and never replays an old event when loading completes.

The host sends recent resolved audio events inside motion snapshots using monotonic IDs and a stream ID. Guests consume each event once, drop stale events and apply their own sound preference.

## Weapons and props

Pistol and SMG retain the existing samples. Revolver, shotgun, rifle, crossbow, launcher and minigun select supplied recordings. Shotgun and revolver pitches distinguish their shared source recording. Revolver casings play on reload. Launchers and crossbows emit no firearm casing.

Fuel chains play one limited blast cue per resolved chain. Water uses its own splash. Crates emit their break sound once, when destroyed. Grenades/launcher shells and heavy explosive impacts have different recordings. Spike crossings use a short synthesized hit and plates, shields and arms use a restrained metallic tick.

## Verification

The automated audio tests cover loop leases, voice limits, scheduled-source cancellation, warning ducking and recovery, spatial attenuation, weapon/casing selection, resolved prop events and linked event deduplication. Browser checks use actual decoded clips at 1280 × 800 and 390 × 844. Listen to the preview for final balance and loop-seam review.


The candidate passed 109 automated tests and all three difficulty curve checks. A scripted keyboard starter-pistol run cleared Burning Bush. Both review widths passed first-shot, purchase/resume, retry, field-audio and mute/pause checks. Two real browser clients verified event delivery and independent mute. All twelve review links equip their intended weapon without writing career data. Subjective loudness and loop-seam judgments remain for the owner's listening review.

## Audio pass two

Built on the approved audio pass one merge into staging. The review page now links Hound, squirrel pack, Drifter, creek, canopy and Harbor practices.

Hounds bark at the start of their crouch. Selected zombie melee attacks get rotating vocal excerpts on wind-up. Swarms announce once per pack interval, and Giant Squirrel uses the same arrival family. Toast's companion greeting and Last Bark use the friendly recording. Distant barking waits for a quiet Jungle interval and uses the ambience bus.

Footsteps use distance actually travelled. Standing still, pushing into cover, dodging and room repositioning produce no walking sounds. Jungle uses grass, Canopy Camp and Broken Listen Post use leaves, and creek/flooded edges use water steps. Dry Harbor and depot ground use restrained gravel excerpts. Hospital has no added dry footstep assignment. Safe rooms use dry footsteps.

Creek volume follows distance to the same water geometry that slows movement. Harbor has a main wave bed with intermittent ship texture. Ambient buffers load on demand and their sources fade at transitions. Pause, death, hiding and mute stop them immediately, including sources already fading out. Failed loads wait two seconds before retrying.

Enemy and footstep events use the existing once-only linked sound stream. Each client derives ambience from its own operator position. Sampled threat cues duck other groups for the warning duration. Original samples and all tuning live in the existing audio configuration.

Final loudness and environmental loop seams need the owner's listening review.

The pass-two candidate passed 118 automated tests and all three difficulty curves. Chrome verified both 1280 × 800 and 390 × 844, including late buffer loading, audible pack arrival after room cleanup, pausing, mute during an ambience fade, and stationary silence. Two actual linked clients checked deduplication, new warning events and independent mute. The scripted starter-pistol Jungle run cleared Burning Bush. The 20-seed average-policy simulation reached median W7.

## Awareness and mix refinement

Approaching Hounds and zombies now call automatically within 460 world pixels, before melee range or player fire. Calls are spaced globally by 1.8 seconds and individually by 7 seconds. The actual attack warning keeps its original wind-up timing. The Mime retains its silence. Critical enemy samples load first, and unlocking sound announces a nearby living threat after those buffers are ready.

Weapon-fire gain is reduced from 0.8 to 0.36, approximately 7 dB. Reload and cocking sounds use the world bus to retain their readability, and casing gain is lower. The first distant Jungle bark can occur after eight seconds, with a quiet interval, while later calls retain the longer spacing.

Chrome verified a stationary first-time player hears a loaded approach call roughly 2.1–2.3 seconds after Play Solo at both widths, without firing or movement. It also verified an autostart Hound announces after the first audio-unlock gesture without further interaction.

## Audio pass three

Branched from staging after PR #17 passed CI and merged at 0f270eb. The approved audio was first reconciled with the current boss-phase update.

Chest opening, coin payout and a short reward confirmation form the cache sequence. The confirmation occurs only after the cache settles and carries through the route transition. Reloading a previously claimed cache shows its receipt quietly. Positive credit changes emit a restrained coin cue with a cooldown, so simultaneous earnings coalesce.

Completed purchases, band/weapon claims, level gains and extraction use the confirmation cue. Locked or unaffordable offers stay silent. Boss-clear music starts when all enemies and required fuses are resolved and the portal appears. Both W20 bosses must fall. This cue carries through the reward screen and suppresses smaller reward jingles until it finishes. Restoring a pending boss choice does not replay it.

The collapse plays once on resolved run death during the existing one-second fatal-hit hold. It ends before the death card. Quit uses its existing flow. Pause, mute and a fresh run cancel reward sources, including scheduled sounds. Short reward tails can continue through ordinary route/outpost transitions, and attack warnings duck them.

Linked players receive menu and terminal cues through dedicated audio-only phase messages with the same stream IDs and monotonic event IDs as combat audio. They consume those messages once, including after the simulation has stopped. The relay protocol still gives the host control of gameplay. Guests preserve a boss-clear tail through the host's reward screen and apply their own mute.

The audio review page includes five listening buttons and Stop preview. They use the game mixer and configured sample excerpts. Final musical balance remains for owner listening review.

Verification passed with 137 automated tests and all three difficulty curves. Chrome exercised cache sequencing, claimed-cache reload, immediate death, retry, all listening buttons and boss-clear carry at 1280 × 800 and 390 × 844. Two real linked clients checked terminal cue delivery, duplicate packets, boss-clear carry and fresh-run cancellation. A scripted starter-pistol run cleared the current Burning Bush encounter with 20 HP. The 20-seed average-policy simulation reached median W6 in both this candidate and its pre-pass staging baseline. Boss timing checks remained within the existing targets.
