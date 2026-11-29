# Enemy rollout decisions

The owner's Step 1 approval amends section 10 of the [verbatim report](enemy-design-research.md). Every step gets a separate preview PR and owner approval.

1. Red enemy tint, glow and flash identify wind-up or active attacks. Hostile projectiles use orange/red, player projectiles yellow/white. Ground hazards use their own non-red colours and silhouettes. Blood is dark red without glow. Retain HUD health/damage red and ordinary prop and costume colours. Red Wake uses neutral clothing. Preserve original sheets. A separate missing silhouette-sheet footer is nonblocking.
2. Keep all IDs and characters. Keep the ranged Spitter and Giant Squirrel. Add Bloater and the squirrel swarm separately. Pizza Delivery introduces curved throws. Clown gains the lure and keeps its swing. In Step 3, distinguish the regular Mother-in-Law's display name and raise Spark Rat's wind-up to at least 0.4 seconds. Guests otherwise retain their existing behaviour. Every mandatory fight must allow a movement, pistol or melee answer.
3. Before Step 4, present the exact encounter-tier-to-wave mapping for approval. Keep Burning Bush W5, Cheeseburger W10, Bigfoot W15, Mother-in-Law with Raptor W20 and The Broadcast W25. Apply section 10.5's fights in their current slots at Step 7.
4. At Step 8, propose storage for Rival killer and bounty information before adding any durable state.

## Step 4 encounter schedule

The director spends the existing wave budget on each opening group. Each group clears before the next one enters. Guests, regular spawns and route extras wait until the opening ends. An interrupted Screamer spends nothing and a completed call spends the room's remaining budget. Safe visits still lead to the scheduled fight.

| Tier and region | First-cycle encounters |
| --- | --- |
| 1 · Jungle, W1–2 | W1 Drifters on one edge. W2 a pack of 4–6 squirrels crosses the creek, then one Kennel Hound. |
| 2 · Jungle, W3–5 | W3 Strong Zombie, then Runner. W4 two successive Spitters teach ranged warnings. Wild adds two runners and a Warden after the second Spitter. W5 Office Heavy before Burning Bush. |
| 3 · Harbor, W6–7 | W6 Bloater with Drifters. W7 isolated Machete Zombie. |
| 4 · Harbor, W8–10 | W8 Screamer with Drifters. W9 ordinary Pumpkin Head, then a Frenzied Drifter after the blast. W10 Clown with Drifters before Cheeseburger. |
| 5 · Hospital, W11–12 | W11 mandatory Warden. W12 Screamer and fodder revisit the support role. |
| 6 · Hospital, W13–15 | W13 Runner around cover. W14 two successive Riot Guards, then Armored can roll. W15 Bigfoot with familiar escorts. |
| Tundra, W16–20 | W16 Skitter before Hasted, W17 Backseat Driver before Regenerating, W18 Giant Squirrel before Splitting. W19 Spark Rat and returning Wardens. W20 Mother-in-Law with Raptor. |
| Relay Yard, W21–25 | W21 Volatile Drifter. W22 Shielded Drifter. W23 Warden-heavy fight. W24 mixed fight. W25 The Broadcast summons Drifters in its middle phase. |
| Endless, W26 onward | W26 Dracula shows its blink alone, then joins the regular pool. Later cycles keep the boss rotation and The Broadcast summons Dracula again. |

Pizza Delivery, Clown Car, Influencer, Mime and Exterminator have reserved encounters at W4, W10, W12, W13 and W14 respectively. Step 6 fills those encounters as recorded below.

## Step 5 field interactions

Fuel drums burst on gunfire, explosions or contact with a Molotov fire patch. The blast ignites actors in sight. A blue water drum extinguishes nearby actors and fire patches, including Burning Bush. Fuel chains between fuel drums and leaves nearby water available for a deliberate shot. A spike line hits each body on entry and rearms for that body after it leaves. Water, wire and destructible cover enter the normal schedule from W3 where the room has space.

A Warden loses protection as each plate comes off. Its helmet absorbs the next hits before its head is exposed. The Strong Zombie loses contact damage with each broken arm and loses its shoulder charge with the second. Riot shields still break under blasts, and the Pumpkin Head still releases one rolling head. Crates and sandbags block movement and fire until broken. A tank can push through either, and keyboard auto-aim can shoot through breakable cover when it screens a target.

Use the field practice link in DEBUG.md to compare the fuel blast and water splash with the same target.

## Step 6 encounter review

| Wave | First sight | Tell, counter and reward |
| --- | --- | --- |
| 4 | Pizza Delivery after the Spitter lesson | Raised box, 0.6 s. Shoot the returning box for a healing slice. |
| 10 | Clown Car before Cheeseburger | Horn and skid lane, 0.8 s. Sidestep the ram and shoot the stopped car during its 1 s unload. Collect the noses for coins. |
| 12 | Influencer with two familiar Drifters | Ring light flares for 0.8 s. Shoot the phone to interrupt the stream and stun her. Collect the phone for coins. |
| 13 | Mime alone | A 0.6 s shimmer precedes the bullet wall. Face the Mime to freeze it and walk around the wall. Its close slap has a separate 0.45 s tell. |
| 14 | Exterminator alone after the guard lesson | Pilot light flickers for 0.7 s. Flank during the spray, hit the tank and move clear of the delayed blast. |

Section 9.3 coverage for each row includes timed warning and recovery tests, the first group and its counter, a named lethal action (including an Influencer assist), and a Field Notes entry. Boss criteria do not apply to these five. Each room was cleared separately using the starting pistol and knife. Chrome rendered each tell at 1280 × 800 and 390 × 844. Compare the [phone silhouettes](qa/step-6-phone.png) or play the five scheduled rooms from role-review.html. The silhouettes are placeholders. First-time players naming each role after one encounter is still a human acceptance check.

Enemy definitions and gameplay tuning are in dist/data/enemies.js under newEncounters. The focused test is test/five-encounters.test.mjs and wave order is covered by test/encounter-tiers.test.mjs.

## Step 7 boss phase review

The first five fights keep their scheduled waves. Each boss changes at 65% and 30% of its **own** health. The chip beside its health bar uses Band 04 frames 0, 1 and 2. Frame 3 remains on the floor briefly after defeat. The 20 neutral silhouettes in the served marker atlas are cuts of the owner's sheet in art/source/sheet-02-currency-weapons-enemies-bosses.png. The Broadcast has no Band 04 row and uses numbered signal markers.

| Wave and personality | Phase story and tells | Opening and reward |
| --- | --- | --- |
| 5 · Burning Bush wants the forest to burn. Low crackle. | A marked fern ignites. The burn spreads into an expanding ring. Its heart shines through the branches. | Cross the ring with dodge. Splash the heart for a longer, stronger damage window. Pistol and knife also work while it is dry. Drops amber. |
| 10 · Cheeseburger wants to be eaten. A short, falling chirp. | The top bun absorbs shots and threatens a bash. With the bun gone the patty takes extra bullet damage and cheese pools form. Grease ignites outward under a fan of pickle shots. | Step between the fan lines. Collect the meal for a full heal. |
| 15 · Bigfoot wants to stay hidden. Low knock. | Log shadows mark its throws from concealment. It returns on the flank and charges between cover. Rage carries the charge across open ground. | Shoot during recovery or interrupt rage with an explosion. Drops fossilised bone. |
| 20 · Mother-in-Law wants to criticise you. Sharp two-pitch nag. | The pin swing and aura give way to marked casserole lobs, then a committed pin charge. | Leave the marker, sidestep, then fire. Drops the rare Iron Choir passive card. |
| 20 · Raptor wants a pack hunt. High answering calls. | Rustling ferns mark its charge. It calls two smaller raptors to flank. The surviving pack lines up a simultaneous pounce. | Eliminate flankers or dodge across the intersecting lanes. Drops amber and fossil. |
| 25 · The Broadcast wants to keep transmitting. Signal sting. | The carrier fan gives way to the chorus and its escorts, then the overdriven ram. The first cycle summons Drifters, later cycles summon Dracula. | Use the gaps, then punish the ram recovery. The existing cycle reward follows the clear. |

Amber and fossils use the existing run inventory. The Archaeologist trade belongs to a later step. The ordinary boss core and route/extraction flow still apply.

### Verification

- Use **Boss practice** in role-review.html for the five rooms. Move with WASD, fire with Space, dodge with Shift. F uses a nearby barrel. The two W20 health bars advance independently.
- The focused boss tests cover the health gates, defeat frames, field interactions, pair summons and rewards. The existing field tests cover fixed spike damage across the roster.
- Chrome checked each phase at 1280 × 800 and 390 × 844. The fresh keyboard Jungle check reached the W5 clear screen with the starting pistol.
- Run `node sim/boss-timing.mjs` for a repeatable first-cycle timing sample. It uses seed 48291, the mid-power damage model, pistol fire, movement and melee. Incoming player damage is disabled for the measurement. All six bosses cleared. The longest phase was The Broadcast's chorus at 40.3 seconds. This measures scripted pacing. First-time player recognition, perceived fairness of the W20 overlap, and typical human clear times still need playtesting.

## Step 8 · Rival and contacts

An operator's killer can return in their next career run with a name, a scar, 50% more health and Heavy Hitter (+10% damage per level). Dying to that same Rival raises its level up to three. Its species determines the encounter wave. Rival bosses keep their scheduled fight.

At the Outpost, the Assassin offers tracking for 10 credits. Tracking marks the map and raises the bounty from 20 to 40 credits. The fee is saved immediately. The kill earns the bounty; the portal or run-ending save pays it. Reloading mid-fight restores the last stop and the same target. Reloading after banking restores the receipt and settled wallet. Daily and practice runs leave career hunts alone. In linked play the host owns the contract.

The Archaeologist buys amber for 14 credits and fossils for 18. From W7, watch the Drunk Sailor's bottle landing marker. From W26, a stalled combat floor can call the Phantom after 32 seconds without a kill or 70 pixels of movement from the tracked position. Tuning lives in `rivalRules` in `dist/data/enemies.js`.

Run `node --test test/rival.test.mjs` for the lifecycle, damage ownership, NPC interactions and save compatibility checks. With the preview running, set `PREVIEW_URL` and run `node sim/rival-resume.mjs` with Playwright and Chromium installed. The browser check exercises two runs and reloads on both sides of a portal at laptop and phone widths. It accelerates enemy clears to isolate the transaction. Human recognition of the scar and fairness of the Phantom timing remain playtest questions.
