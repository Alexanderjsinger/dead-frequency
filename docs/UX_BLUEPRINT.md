# Dead Frequency: Screen Blueprint and Visual Style Guide

**Status:** First-session release, with the RC3 baseline and later screens retained for reference. Sections marked OPEN require an owner decision.
**For:** the game developer agents. Read this before adding or changing any screen, interstitial or menu.
**Lives at:** `docs/UX_BLUEPRINT.md` (protected: owner changes only).

Each screen is tagged:
- **BUILT**: in the game today. The spec describes what exists.
- **CHANGE**: built, but the owner wants it different. The spec lists the target and the gap.
- **PLANNED**: owner direction, not built yet.
- **OPEN**: needs an owner decision before anyone builds it.

---

## First-session release · jungle-ux-rc1

| Screens | Shipped flow |
| --- | --- |
| S-01 and S-12 | Select an operator. Play Solo deploys a fresh operator. Continue restores that operator’s checkpoint. Returning operators without checkpoints review their loadout, then deploy. New Run over an existing save needs confirmation. |
| S-03 | Wave 1 shows five readouts. Later combat can reveal the belt and an unsecured-blueprint count. Keep the RC3 arena treatment, operator dialogue, and muted combat cues. |
| S-05, S-06, S-07 and S-14 | The Outpost shows Last room, Status, and Loadout. Armory opens run-only offers. Follow the frequency opens the existing full-screen map. Merchant opens the Armory at 30% off and returns to the Outpost. Treasure pays 36 credits once and returns to the Outpost. |
| S-02 | Permanent shops share the Armory layout. Use Guns, Blades, Vitals, and Cards tabs. Confirm a purchase after its effect and slot change are visible. |
| S-10 and S-15 | Death locks input for one second before Signal lost. First death goes through Bunker and Prep. Later deaths offer Go again and Debrief. Confirmed Quit ends the run and opens its debrief. |
| S-19 | The first Gatekeeper clear saves a pending reward and offers Go deeper or Extract. Go deeper claims the reward for the run and opens the Harbor route map. Extract secures blueprints and ends the run. |

One durable save contains four isolated careers and checkpoints under the stable RC3 operator IDs. When legacy history has no operator IDs, Trainer receives the shared career. The active checkpoint keeps its recorded operator. An Outpost commit stores the career and checkpoint together. Closing a tab during combat rolls back that wave. A Daily uses a temporary career and keeps only its score.

First-session teach lines follow the five Jungle rooms. At 1280 × 800 and 390 × 844, check first shot within 30 seconds, a route explained before commitment, purchase and return without coaching, and what the player keeps at the end. First-death acceptance is three presses from Signal lost to the arena. Six independent players remain the live-promotion gate.

The portal timer and the visual style decisions below remain open. Full Settings, biome selection, later-biome and cycle extraction, replays, online scores, and signature unlocks remain later work.

## 1. How to use this guide
- Every screen has an ID (`S-01`). Tickets that add or change a screen name the ID.
- No new screen is built until it has a spec here (section 6 template).
- Every screen also follows the first-session checks above: when a brand-new player first sees it, and its one teach line.
- Every screen works with keyboard, gamepad and touch. Number keys pick list items where the build already does (characters 1 to 4).

## 2. World structure (as built)
- **Roster:** Trainer, Hood, Mack, Toast. Selected on the title screen with keys 1 to 4. (Harrow, Vesper and Nox remain only so old scores still load.)
- **Biomes = acts.** A cycle is 25 waves in five biomes of five waves each: **Jungle** (1 to 5), **Harbor** (6 to 10), **Hospital** (11 to 15), **Tundra** (16 to 20), **Relay Yard** (21 to 25). Each biome ends in a boss on floor 05 (Jungle: the Gatekeeper; clearing it gives a weapon and access to Harbor). After wave 25 the run loops into cycle 2 with a Distortion.
- **Jungle rooms** are hand-made, one per wave: Landing Clearing, Creek Crossing, Canopy Camp, Broken Listen Post, Gatekeeper Run. Other biomes use cover sets, and maps scroll from wave 4 outside the Jungle rooms.
- **Safe rooms** reached from the route map: Trading Post (merchant, 30% off) and Signal Cache (treasure, 36 credits). The player walks up to a point and presses to interact.
- **Saves today:** one shared career for all characters (credits, armory, vitals, cards, contracts) plus one mid-run checkpoint, saved at each Outpost (it records the character).
- **Saves target (owner, D-1):** fully separate per character. Each of the four has its own career (credits, armory, vitals, cards, contracts, mastery, best depth) and its own checkpoint. Nothing carries over between them. Old shared saves migrate to the character used most in `career.runs` (default Trainer).

## 2b. How a run can end (outcome table)
Every way a run stops, what the character keeps, and where the player lands. Agents build against this table; any new exit is added here first.

| Outcome | Trigger | Kept (this character) | Lost | Lands on |
|---|---|---|---|---|
| Death | Health 0 (both down in duo) | Credits, XP and level, armory unlocks, vitals, cards, contract and mastery progress | Unsecured blueprints, belt items, bands, run weapons, Distortions, checkpoint | S-10 death loop, then Bunker |
| Quit | Pause → Quit run (confirmed) | Same as death | Same as death | S-10 death loop, then Bunker |
| Abandon | Starting a new run with a character that has a checkpoint (confirmed) | Same as death | Same as death | New run |
| Tab closed or crash | Page closes without Quit | The last Outpost checkpoint | The wave in progress | S-01 with Continue run on that character |
| Extract | S-19 Biome cleared → Extract | Everything above, plus unsecured blueprints become owned | Belt items, bands, run weapons, checkpoint | S-10 extraction variant, then Bunker |
| Go deeper | S-19 Biome cleared → Go deeper | Run continues | Nothing | Next biome title card, then S-06 |
| Cycle cleared | Broadcast defeated at wave 25 | Run continues, or extract | Nothing | S-20 Cycle cleared |
| Daily broadcast ends | Death or quit in a Daily | Score only | Everything else (Daily runs use no save) | Debrief and leaderboard |
| Duo partner leaves | Disconnect | Run continues solo | The partner | Next wave rebalances for solo |

## 3. The player's path (UX tree)

Solid lines are built. Dashed lines are planned.

```mermaid
flowchart TD
  S01[S-01 Title and character select] -- Play Solo --> S03
  S01 -- Continue run --> S05
  S01 -- Bunker --> S02[S-02 Bunker] --> S01
  S01 -- Leaderboard --> S11[S-11 Records] --> S01
  S01 -. returning character .-> S12[S-12 Prep: loadout]
  S12 -. any biome completed .-> S13[S-13 Biome select]
  S12 -.-> S03
  S13 -.-> S03
  S03[S-03 Level and HUD] -- wave cleared --> S05[S-05 Outpost]
  S03 -. wave cleared .-> S04[S-04 Portal, 11 s]
  S04 -.-> S05
  S05 -- Open route map --> S06[S-06 Route map]
  S05 -. Armory .-> S14[S-14 Outpost Armory] -.-> S05
  S06 -- Outpost --> S05
  S06 -- fight, wild, boss --> S03
  S06 -- merchant, treasure --> S07[S-07 Safe room] --> S05
  S03 -- boss cleared --> S19[S-19 Biome cleared]
  S19 -- Go deeper --> S06
  S19 -- Extract --> S10
  S03 -- wave 25 cleared --> S20[S-20 Cycle cleared]
  S20 -- Go deeper --> S09[S-09 Distortion pick] --> S03
  S20 -- Extract --> S10
  S03 -- Pause --> S15[S-15 Pause]
  S15 -- Quit run --> S10
  S03 -- death --> S10[S-10 Death loop] -- Go again --> S03
  S10 -- Drop back in --> S12
  S10 -- Title --> S01
```

## 4. Screen inventory

| ID | Screen | Kind | Tag |
|---|---|---|---|
| S-01 | Title and character select | Menu | CHANGE |
| S-02 | Bunker (between runs) | Shop | CHANGE |
| S-03 | Level and HUD | Gameplay | CHANGE |
| S-04 | Portal | Interstitial | PLANNED |
| S-05 | Outpost | Hub | CHANGE |
| S-06 | Route map ("Follow the frequency") | Choice | BUILT |
| S-07 | Safe room (Trading Post, Signal Cache) | Gameplay | BUILT |
| S-08 | Boss intro | Interstitial | OPEN |
| S-09 | Distortion pick (cycle loop) | Choice | BUILT |
| S-10 | Death and run over | Interstitial | CHANGE (spec ready) |
| S-11 | Records (leaderboard, contracts, mastery) | Dialog | BUILT |
| S-12 | Prep (loadout for a returning character) | Menu | PLANNED |
| S-13 | Biome select | Menu | PLANNED |
| S-14 | Outpost Armory | Shop | PLANNED |
| S-15 | Pause | Overlay | BUILT, CHANGE (spec ready) |
| S-16 | Settings | Menu | PLANNED (spec ready) |
| S-17 | Airdrop code entry | Overlay | OPEN |
| S-18 | Duo, link and tune in | Menu | BUILT, spec OPEN |
| S-19 | Biome cleared (boss reward, Extract or Go deeper) | Interstitial | PLANNED (spec ready) |
| S-20 | Cycle cleared | Interstitial | PLANNED (spec ready) |

## 5. Screens

### S-01 Title and character select · CHANGE
**Built:**
- Top bar: Dead Frequency, Leaderboard, Sound, Pause (disabled).
- Eyebrow "JUNGLE / WAVES 1–5", logo, tagline "The relay went dark. Something answered."
- Four character cards with portraits: 1 Trainer, 2 Hood, 3 Mack, 4 Toast. One is highlighted.
- Primary button: **Play Solo**.
- Disclosure "Co-op & broadcast styles": Solo, Local duo, Open a link, Tune in, plus six broadcast styles (Field signal, Noir broadcast, Neon quay, Pulp ink, Bone church, VHS relay).
- Career line: best wave, lifetime kills, starting HP bonus, credits, level, style, contracts.
- Buttons: Bunker, Continue run (only with a checkpoint), Daily broadcast.
- Controls footer: move, fire, reload, pause.

**Target (owner):**
- Each character card shows that character's own progress: best depth, credits, level. A character with a checkpoint shows **Continue** on its card.
- Picking a character with a checkpoint offers **Continue** (default) or **New run**. New run asks for confirmation: "This ends your current run. Unsecured blueprints are lost." (It counts as a death.)
- Picking a character with no progress starts the run. A returning character with no checkpoint goes to S-12 Prep.
- The four saves never touch each other, so switching characters needs no warning.

**Gaps:**
- The build has one shared career and one checkpoint, not one per character.
- "Continue run" already resumes at the last Outpost. It becomes the per-character Resume.
- A brand-new player also sees Bunker, Daily broadcast and the career line. Per the first-session ladder, these wait until after the first death.

### S-02 Bunker · CHANGE
**Built:** "Between runs. Unlock guns, blades and vital ranks. Then drop back in." Back button, then one long list of about 80 buttons with no sections: 20 guns, 7 blades, 10 vital ranks (credits plus a core), 27 cards (unowned ones say "Find …" and are disabled), then "Back to the relay" with credits and cores.
**Gaps:**
- No sections or tabs.
- The current loadout isn't shown.
- Nothing shows what a purchase changes.
- Locked items look like affordable ones.

**Target (owner, D-3):** the Bunker sells **permanent** things for the selected character: guns and blades unlocked for good, vital ranks, card equips. Sections as tabs (Guns, Blades, Vitals, Cards), the character's current loadout always visible, a HUD strip (credits, cores, health, armor), locked items visibly locked with what unlocks them, and a preview of what a purchase changes. Same layout as the Outpost Armory (S-14).

### S-03 Level and HUD · CHANGE
**Built, wave 1:**
- Credits, health and mobility bars, HP number, level and XP.
- Wave title with room name ("WAVE 01 Jungle · Landing Clearing"), control prompt, cycle and depth, enemies remaining.
- New-enemy card (Drifter), Relay speech bubble.
- Weapon name, ammo, magazine pips, weapon trait line.
- Belt (1 sidearm), item slots Z, X and C.

**Gaps:**
- About 14 HUD elements in wave 1, against a first-session budget of 5.
- HUD layout and style are OPEN (section 7).

### S-04 Portal · PLANNED
- **Built today:** when the last enemy dies, the game cuts straight to the Outpost.
- **Target:** a portal opens in the middle of the map. The player walks in to continue. An 11-second timer continues automatically if they don't.
- **Proposed defaults (D-2, owner may override):** the portal leads to the Outpost (or to S-19 after a boss). The timer starts once the last enemy is dead and pickups have landed, shows as a ring around the portal with the seconds, and stops while the game is paused. Remaining pickups are pulled to the player when the timer ends.

### S-05 Outpost · CHANGE
**Built:**
- "WAVE N CLEARED", "Outpost".
- Three tiles: Available credits, Spent this stop, Spent this run.
- Slot line: "Sidearm · Primary · Heavy".
- Offer cards: a trial gun that fills an empty slot, Ammo pack, Field medkit, and a band offer on wave 2 and after wave 5. Each card shows price, effect and how many are carried.
- One button: **Open route map**.

**Target (owner):** three bands, top to bottom:
1. **Results of the last level:** bullets shot, kills, streak, accuracy, damage dealt, damage taken.
2. **Status:** inventory, credits, health, armor.
3. **Loadout** for the next round.

Actions: **Armory** and **Follow the frequency** (renames "Open route map").

**Gaps:**
- No results band. Kills and streak are tracked. Bullets shot, accuracy, damage dealt and damage taken may need new counters (agent to check).
- No health or armor shown.
- The shop sits inline rather than behind an Armory button.

### S-06 Route map ("Follow the frequency") · BUILT
- **Header:** "← Outpost" button, biome name ("JUNGLE"), "WAVE 02".
- **Map:** five floors per biome labeled 01 to 05, two or three nodes per floor, a single boss node on 05. A "YOU" marker sits on the current node. Paths drawn between nodes: walked paths solid, reachable paths dashed and lit, the rest faint.
- **Node types and icons:** Fight (crossed swords), Wild wave (three figures), Treasure (chest), Merchant (stall), Random (?), Boss (eye; shows "Gatekeeper" in the Jungle).
- **Choosing:** select once to preview (name and detail in the bar below), select again to enter. Arrow keys move between reachable nodes.
- **Jungle opening is scripted:** fight, then fight, treasure or merchant, and a Wild Wave on floor 04 that pays a Scout rifle.
- **Follows from it:** fight, wild and boss nodes go to S-03. Merchant and treasure nodes go to S-07.
- **Open:** whether Random shows what it rolled before you commit.

### S-07 Safe room · BUILT
A small room with cover and one interaction point: **Trading Post** ("Trade", 30% off) or **Signal Cache** ("Open cache", 36 credits). Each has a bark line. The Trading Post opens the Armory. The Signal Cache returns to the Outpost.

### S-09 Distortion pick · BUILT
After wave 25, pick one of three Distortions. Each one adds score multiplier, and the run continues as cycle 2.

### S-10 Death and run over · CHANGE
**Built today:** one line: "Reached wave N · K kills. Downed by <cause>. <tip>", with a tip for the common killers. An extract path also exists ("Extracted at C1 · W05. N blueprints secured. Credits stay in the bunker."). Where extraction is offered in the flow still needs checking.

**Target: death is a pull back to the Bunker, not a game over.** The entering loop ends at a save (the Outpost checkpoint). The death loop ends in the same place, the Bunker, with a reason to drop back in already in hand.

```mermaid
flowchart TD
  H[1 The hit: 1 s, input locked] --> L[2 Signal lost]
  L -- Go again --> R[New run, same character, last loadout]
  L -- Debrief --> D[3 Debrief: results]
  D --> K[4 Ledger: kept and lost]
  K --> B[5 Bunker: Relay reacts, one spotlight unlock]
  B -- Drop back in --> P[S-12 Prep] --> R
  B -- Title --> T[S-01 Title]
```

**Beats**
1. **The hit** (about 1 s, input locked): slow motion, then freeze on whatever killed you with its tell highlighted (pillar 1, fair dread). The input lock stops a panicked press from skipping the screen. Reduced motion: no slow motion, just a 1 s still with the highlight.
2. **Signal lost** (one card):
   - Cause ("Downed by Gatekeeper charge"), depth ("Harbor · W07 · C1"), and the tip the build already writes.
   - Buttons: **Go again** (default focus; R, A or tap) and **Debrief**.
   - Go again restarts with the same character and last loadout, skipping beats 3 to 5.
3. **Debrief** (Helldivers-style summary):
   - The Outpost results band: kills, streak, accuracy, bullets shot, damage dealt, damage taken.
   - Plus run time, depth versus personal best, and leaderboard change (personal now, online from Phase 22).
   - Once replays exist (Phase 1): "Watch the last 10 seconds".
4. **Ledger** (what you keep, what you lost), two columns:
   - **Kept:** credits, XP and level, contract and mastery progress, vitals, cards.
   - **Lost:** unsecured blueprints, belt items, bands, run weapons, Distortions.
   - Icons and strikethrough carry the meaning, never color alone.
5. **Bunker** (Hades-style return):
   - The Relay gives one line reacting to how you died.
   - One spotlight item at the top: the cheapest useful unlock you can afford now, or the next one with how far you are from it ("Rivet SMG · 120 · you have 134").
   - **Drop back in** goes to S-12 Prep with the same character; **Title** goes to S-01.

**Inputs:** Go again and Drop back in sit on the same key and button (R, gamepad A), so a returning player can chain death to the next run in two presses. Back (Esc, gamepad B) steps back one beat. Every beat after 1 can be skipped with the same confirm button.

**Variants**
- **First death on a fresh profile:** beats 2 and 4 only, under 40 words total, Go again hidden. Then straight to the Bunker with the spotlight item (first-session promises 4 and 5).
- **Extraction:** the same beats 2 to 5, titled "Signal secured", with the blueprint haul secured and run-only gear listed under Run ended.
- **Daily broadcast:** beats 1 to 3 only. The debrief and leaderboard are the destination; Go again replays the same seed.
- **Duo:** a downed player gets a revive window first (the Lifeline vital speeds it up). The death loop starts only when both are down. Both players see the same beats; either can press Go again, the other confirms.
- **Resurrection card:** fires before beat 1, so the death loop never starts.
- **Quit mid-run:** confirmed Quit ends the run and clears this checkpoint. Only closing the tab or crashing restores the last Outpost checkpoint.

**Supporting change (S-03 HUD):** if blueprints can be lost, show "Unsecured: N" in the HUD during the run, so the Lost column is never a surprise.

**Inspirations:**
- Hotline Miami: one press to go again.
- Hades: the house reacts to the death, and you spend right away.
- Helldivers: the mission summary.
- Escape from Duckov: the carried haul is at risk, the stash is safe.
- Cult of the Lamb: the base is never at risk.
- Dead Nation: score and comparison.

**First session:** the death recap sits at ladder slot `firstDeath`, teach line "What got you, how deep you went, what you keep". It must pass the first-session return check above: cause, depth and what you keep, back in control within 3 presses.

### S-11 Records · BUILT
Dialog from Leaderboard: score rows, profile rank, perks, contracts and mastery. Spec OPEN for personal versus online boards (Phase 22).

### S-12 Prep · PLANNED
Equipment, items and loadout for a returning character, then S-13 if any biome is completed, otherwise straight into the Jungle.

### S-13 Biome select · PLANNED
Any completed biome can be the starting point. With none completed, the run starts in the Jungle and this screen is skipped. (The kit's "deep insertion" idea; it stays off for the Daily broadcast.)

### S-14 Outpost Armory · PLANNED
**Owner target:** a simple marketplace that sells **this run only**: ammo, medkits, throwables, trial guns, bands. It shows the player HUD (credits, health, armor, inventory) so the player sees what they have, what things cost and what a purchase changes, and the run loadout so the player can equip and move on. Same layout as the Bunker (S-02). Opened from the Outpost's **Armory** button; the Merchant safe room opens it at 30% off.

### S-15 Pause · CHANGE
- **Built:** a Pause button and the P key.
- **Target:** Resume (default focus), Controls, Settings (S-16), Quit run.
- **Quit run** asks first: "Quitting counts as a death. You keep credits and unlocks. Unsecured blueprints are lost." Confirm goes to the S-10 death loop. Daily broadcast: "Quitting ends the Daily."
- Shows depth, unsecured blueprints and current loadout, so the cost of quitting is visible.
- In duo, either player can pause; only the host can quit the run.

### S-16 Settings · PLANNED
The minimum for a full playthrough: sound volume, music volume, reduced motion and flashing, friendly fire (default off, duo only), touch layout (left or right handed), and a controls reference (keyboard, gamepad, touch). Saved on the device, not per character.

### S-19 Biome cleared · PLANNED
After a biome boss (waves 5, 10, 15 and 20 of each cycle):
1. **Boss down** (1 s): the boss's name and "Signal cleared".
2. **Reward card**: the boss reward (a weapon, or a tier), with what it replaces.
3. **The choice**:
   - **Extract**: secure the haul and end the run. It lists what will be kept, including unsecured blueprints becoming owned, and goes to the S-10 extraction variant.
   - **Go deeper**: continue to the next biome. It shows the next biome's name and one line on what changes ("Harbor: range and shields").
   - Default focus is Go deeper. Extract asks for no confirmation; it is never a loss.
4. **Biome title card** (Go deeper only, 2 s): the biome name in display type over its art, then the S-06 route map for that biome.

### S-20 Cycle cleared · PLANNED
After the Broadcast falls at wave 25 (and each later 25):
1. **The ending beat** (skippable): a short Relay exchange that closes the cycle's story, and the depth reached.
2. **Cycle summary**: the Outpost results band for the whole cycle, time, personal best and leaderboard entry.
3. **The choice**: **Extract** (as in S-19) or **Go deeper**, which opens S-09 to pick one of three Distortions and starts cycle N+1 in the next biome rotation.

## 6. Screen spec template
Copy this for every new screen.

```
### S-XX Name · TAG
Purpose: one sentence.
Entry: from which screens, on what event.
Exit: to which screens, on what input.
Layout: zones top to bottom (or left to right), what sits in each.
Content: every value shown, and where it comes from (data file or save field).
Inputs: keyboard / gamepad / touch for every action. Default focus.
Timers: any countdown, what happens at zero, and whether pause stops it.
First session: ladder slot and teach line (docs/FIRST_SESSION.md).
Empty and edge states: nothing owned, can't afford, save missing, duo partner left.
Words: 40 or fewer on first view.
```

## 7. Visual style guide (OPEN, starting from what is built)
**Already established in the build:**
- **Type:** condensed display caps for titles and eyebrows (DEAD FREQUENCY, OUTPOST, JUNGLE). Small caps labels on buttons.
- **Color:**
  - signal amber for primary actions, eyebrows and highlights (Play Solo, Open route map, "WAVE 1 CLEARED")
  - cream for titles
  - dark green-black panels with thin borders
  - jungle green on the route map
  - each broadcast style swaps the signal color and applies a filter
- **Panels:** framed dark cards with an icon, title, price badge and one detail line (Outpost offers).
- **Route map:** grid paper with contour lines, dashed paths, line icons that light up when reachable.
- **Portraits:** chunky cartoon character art on the title screen.

**To plan together:**
- Palette tokens and threat colors. Rarity tiers. Never color alone.
- HUD layout on desktop and phone (thumb zones for twin stick).
- Icon set for weapons, items, elites, bands and cards.
- Transitions: portal, screen changes, timers, reduced-motion versions.
- Sound cues per screen.

## 8. Decisions
**Made (owner, 2026-11-28):**
- **D-1 Saves:** fully separate per character. Each character has its own economy, armory, unlocks and checkpoint. Nothing carries over.
- **D-3 Shops:** two, clearly split. The Bunker sells permanent things between runs; the Outpost Armory sells run-only things. Same layout and HUD.
- **D-4 Extraction:** after each biome boss (S-19) and at cycle end (S-20).
- **D-5 Quit:** quitting from the pause menu, or starting a new run over a checkpoint, counts as a death. A closed tab or crash resumes from the last Outpost.

**Open:**
- **D-2 Portal and timer:** proposed defaults are in S-04. Confirm or change.
- **D-6 Per-character signature unlocks:** which abilities, equipment and special weapons belong to each character, and how they unlock.