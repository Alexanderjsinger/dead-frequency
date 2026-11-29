# Signature Trees RC1

This release extends the critique candidate at `31878d6`. Open `?tree-test` for four separate level-13 test careers. Choose an operator, open **Bunker → Growth**, learn a weapon, and choose **Go again**. Open the same origin without the query to play an ordinary career.

## Acceptance record

All rows apply to `signature-trees-rc1`. The approved text and ordering are in [SIGNATURE_TREES.md](SIGNATURE_TREES.md). The browser checks exercise purchase, persistence and firing. The combat assertions below use the same scripts loaded by the browser.

| Operator | Branch | Nodes in order | Evidence |
| --- | --- | --- | --- |
| Trainer | Timeout | Quick whistle, Huddle, Long timeout, Sudden death | Range check with two targets, meter multiplier and 4.5-second stun checked in the combat harness. The melee resolver uses triple damage during the stun. |
| Trainer | Kit bag | Ball bucket, Scouting report, Clipboard, Game plan | Starting bricks and non-stacking checked. Four band choices on the first pick, three on the next, four again in Harbor. The kit tab includes an additional two-medkit offer. |
| Trainer | Fastball Cannon | Unlock, Curveball, Heater, Perfect game | Fired from the primary slot in Chrome. Combat check measured a 40-damage ball, 0.45-second cooldown, hit on a staggered target, ricochet, and tenth-shot pierce. |
| Hood | Static | Slip, Charged step, Long feedback, Ground loop | Combat check measured dodge meter gain, 10-second Feedback duration and damage from the dodge pulse. |
| Hood | Pockets | Drawstring, Soft soles, Pickpocket, Hood up | Starting Stink bomb checked. Standing still produced concealment. The next shot cleared concealment and carried triple damage. |
| Hood | Static Sling | Unlock, Overcharge, Grounded, Storm cell | Fired by holding Space in Chrome. Full charge pierces two. The sixth pellet reached four other enemies and stunned each for 0.3 seconds. |
| Mack | Overtime | Thick skin, Pep talk, Long shift, Clock out | Tested close-hit reduction, low-health meter gain, 10-second Last stand, 20 HP heal and the 200-damage shockwave limit. |
| Mack | Briefcase | Lunch break, Company card, Pressed suit, Commission | Checked a 60 HP medkit, 10% Armory discount and a 10-credit bank receipt that survived storage reload. Replaying its milestone produced one payment. |
| Mack | The Closer | Unlock, Upsell, Hard sell, Deal closed | Fired from the heavy slot in Chrome. Combat tests cover a piercing second barrel, collision stagger on both targets, an elite kill dropping an ammo pack and immediate barrel refill. |
| Toast | Instincts | Zoomies, Pack sense, Long night, Pounce | Tested an 8-second Blackout, a lunge into execution range, and triple meter from a melee kill. |
| Toast | Collar | Fetch, Thick coat, Nose, Last bark | Tested attraction at 145 px, max-health overlap, safe destination previews, growl before a mimic fight, a 50% revive and Resurrection armor. A second rescue became available in the next biome. |
| Toast | Bone Boomerang | Unlock, Big bone, Rebound, Two bones | Fired from the primary slot in Chrome. Tests cover two diverging bones, 30% larger hit radius, a return bounce allowance, blocked rethrow in flight, and the return to an empty field. |

## Save and input checks

- At 1280 × 800 and 390 × 844, Chrome selected each operator, learned every branch by keyboard, reloaded, deployed, and fired the equipped signature with Space. Both widths passed the free respec flow.
- A checkpoint retained the Fastball shot counter and equipped weapon across reload. The Bunker locked the tree while the checkpoint was active. Daily started with an empty tree and the Service pistol.
- The ordinary career and tree sandbox have separate browser storage. A fresh ordinary career still starts at level 1. Hydration accepts older saves without trees and bounds branch ranks to XP earned.
- The regression suite passed 56 tests including the two-client relay. Low, mid and high difficulty curves passed. The seeded smoke run reached wave 5 with 77 kills.

## Balance and player testing

Level 13 costs 18,000 lifetime XP per operator. Levels 1–7 keep the original XP thresholds. Normal level-ups grant spendable Growth points. The first levels of a branch can be mixed with those from another branch.

The tuning target is 15–20 runs. A 915-XP session reaches the cap in 20 such runs. The 50-seed average-policy simulation provides a second reference in the balance log. It starts a fresh career for each seed and stops at 150 seconds. It does not model a player's entire career.

Human playtesting remains open for progression pace and feel, especially whether players prefer to tap or hold the Sling and whether they can read the Boomerang's return through cover. Touch ergonomics and four independent long-running human careers were outside the automated checks.
