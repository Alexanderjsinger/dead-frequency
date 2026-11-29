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
