# Dead Frequency: Screen Blueprint and Visual Style Guide

**Status:** v1.0. Every owner decision is made (section 8). The signature trees (D-6) are in `docs/SIGNATURE_TREES.md`. Screens were first reviewed on `jungle-rc3` (2026-11-28). For what changed in `market-expansion-rc2`, see `docs/MVP_CRITIQUE.md`. Every screen in the inventory has a spec.
**For:** the game developer agents. Read this before adding or changing any screen, interstitial or menu.
**Lives at:** `docs/UX_BLUEPRINT.md` (protected: owner changes only).

Each screen is tagged:
- **BUILT**: in the game today. The spec describes what exists.
- **CHANGE**: built, but the owner wants it different. The spec lists the target and the gap.
- **PLANNED**: owner direction, not built yet.
- **OPEN**: no spec yet. Write one with the section 6 template before building.

---

## 1. How to use this guide
- Every screen has an ID (`S-01`). Tickets that add or change a screen name the ID.
- No new screen is built until it has a spec here (section 6 template).
- Every screen also follows `docs/FIRST_SESSION.md`: when a brand-new player first sees it, and its one teach line.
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
  S06 -- merchant, treasure --> S07[S-07 Safe room] --> S06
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
| S-03 | Level and HUD | Gameplay | CHANGE (spec ready) |
| S-04 | Portal | Interstitial | PLANNED |
| S-05 | Outpost | Hub | CHANGE |
| S-06 | Route map ("Follow the frequency") | Choice | BUILT |
| S-07 | Safe room (Trading Post, Signal Cache) | Gameplay | BUILT |
| S-08 | Boss intro | Interstitial | PLANNED (spec ready) |
| S-09 | Distortion pick (cycle loop) | Choice | BUILT |
| S-10 | Death and run over | Interstitial | CHANGE (spec ready) |
| S-11 | Records (leaderboard) | Dialog | BUILT, CHANGE (spec ready) |
| S-12 | Prep (loadout for a returning character) | Menu | PLANNED |
| S-13 | Biome select | Menu | PLANNED |
| S-14 | Outpost Armory | Shop | PLANNED |
| S-15 | Pause | Overlay | BUILT, CHANGE (spec ready) |
| S-16 | Settings | Menu | PLANNED (spec ready) |
| S-17 | Airdrop code entry | Overlay | CHANGE (spec ready) |
| S-18 | Duo, link and tune in | Menu | BUILT, CHANGE (spec ready) |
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
- HUD layout and style: see the target below and section 7.

**Target HUD (desktop, arena 1120 × 640):**

| Zone | Contents | First shown (ladder) |
|---|---|---|
| Top bar, left | Health bar with number. Armor shows as a grey segment on the same bar. Buff icons with timers in a row underneath | Health: start. Armor: first plate. Buffs: first band |
| Top bar, center | "Wave 03 · Canopy Camp", enemies left, one prompt line (teach prompts and wave state) | Start |
| Top bar, right | Weapon name, magazine and reserve (∞ for the sidearm), heat bar for rapid-fire guns with ABR | Start (heat: first heat weapon) |
| Under the top bar | Combo multiplier ("×3") and its timer bar, centered | run1.wave:4 (hud-combo) |
| Arena top | Boss name and health bar, sliding in with S-08 | run1.wave:5 |
| Arena top right | New-enemy card, 3 s, then fades | Per enemy intro |
| Bottom strip, left | Revealed control hints only (critique item 4) | Grows with the ladder |
| Bottom strip, right | Belt (weapon slots 1 to 3), throwable and count, items Z X C with counts, airdrop chip, Overload meter (a bar that pulses when full) | Each at its ladder slot |
| Top bar, far right | Credits and "Unsecured: N" (blueprints at risk) | Credits: run1.break:1. Unsecured: first blueprint |

**Phone (390 × 844, landscape play area):**
- **Thumbs:** left stick in the bottom-left, aim-and-fire stick in the bottom-right. Dodge, melee and Overload sit in an arc above the right stick, and reload is automatic.
- **Top corners:** health and wave top-left; ammo and pause top-right.
- **Elsewhere:** throwables and the airdrop button sit above the left stick. Nothing goes in the center 60% of the screen.

**HUD rules:**
- At most 5 elements on screen in wave 1 of a fresh profile.
- Nothing covers the center 60% of the arena, except a teach prompt for up to 2 s.
- Numbers are 14 px or larger on phone.
- Low health is signaled by a red vignette, a heartbeat sound and the health icon cracking, never by color alone.
- Everything not yet on the ladder is hidden.

### S-04 Portal · PLANNED (decided)
- **Built today:** when the last enemy dies, the game cuts straight to the Outpost.
- **Target:** a portal opens in the middle of the map. The player walks in to continue. An 11-second timer continues automatically if they don't.
- **Decided (D-2):** the portal leads to the Outpost (or to S-19 after a boss). The timer starts once the last enemy is dead and pickups have landed, shows as a ring around the portal with the seconds, and stops while the game is paused. Remaining pickups are pulled to the player when the timer ends.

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
- **Jungle opening is scripted:** fight, then fight, treasure or merchant, and a Wild wave on floor 03 that pays a Scout rifle.
- **Follows from it:** fight, wild and boss nodes go to S-03. Merchant and treasure nodes go to S-07.
- **Random nodes:** may roll a mimic cache (D-10). What Random rolled is shown after you commit, never before.

### S-07 Safe room · BUILT
A small room with cover and one interaction point: **Trading Post** ("Trade", 30% off) or **Signal Cache** ("Open cache", 36 credits). Each has a bark line. You leave back to the route map.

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
- **Extraction:** the same beats 2 to 5, titled "Signal secured", with nothing in the Lost column.
- **Daily broadcast:** beats 1 to 3 only. The debrief and leaderboard are the destination; Go again replays the same seed.
- **Duo:** a downed player gets a revive window first (the Lifeline vital speeds it up). The death loop starts only when both are down. Both players see the same beats; either can press Go again, the other confirms.
- **Resurrection card:** fires before beat 1, so the death loop never starts.
- **Quit mid-run:** no death loop. The checkpoint from the last Outpost stays, and the title screen offers Continue run.

**Supporting change (S-03 HUD):** if blueprints can be lost, show "Unsecured: N" in the HUD during the run, so the Lost column is never a surprise.

**Inspirations:**
- Hotline Miami: one press to go again.
- Hades: the house reacts to the death, and you spend right away.
- Helldivers: the mission summary.
- Escape from Duckov: the carried haul is at risk, the stash is safe.
- Cult of the Lamb: the base is never at risk.
- Dead Nation: score and comparison.

**First session:** the death recap sits at ladder slot `firstDeath`, teach line "What got you, how deep you went, what you keep". It must pass F7 in `docs/FIRST_SESSION.md`: cause, depth and what you keep, back in control within 3 presses.

### S-11 Records · BUILT
Dialog from Leaderboard: score rows, profile rank, perks, contracts and mastery.
**Target:**
- **Tabs:** Personal, Online, Duo and Daily.
- **Personal:** your best runs across all characters (the leaderboard is shared, D-7), with a filter per character. Each row shows depth (C1 · W12), score, character, date, and Extracted or Died.
- **Online (Phase 22):** global depth rankings, with your own row pinned at the bottom.
- **Duo and Daily:** their own boards.
- **Moved out of Records:** contracts and mastery go to the Bunker's Growth tab (D-8).

### S-12 Prep · PLANNED
Equipment, items and loadout for a returning character, then S-13 if any biome is completed, otherwise straight into the Jungle.

### S-13 Biome select · PLANNED
Any completed biome can be the starting point. With none completed, the run starts in the Jungle and this screen is skipped. (The kit's "deep insertion" idea; it stays off for the Daily broadcast.)

### S-14 Outpost Armory · PLANNED
**Owner target:** a simple marketplace that sells **this run only**: ammo, medkits, throwables, and one rental gun per stop ("Rent · this run", with the Bunker's own price beside it, D-12). Bands are no longer sold here; they are picked after fights (D-8). It shows the player HUD (credits, health, armor, inventory) so the player sees what they have, what things cost and what a purchase changes, and the run loadout so the player can equip and move on. Same layout as the Bunker (S-02). Opened from the Outpost's **Armory** button; the Merchant safe room opens it at 30% off.

### S-15 Pause · CHANGE
- **Built:** a Pause button and the P key.
- **Target:** Resume (default focus), Controls, Settings (S-16), Quit run.
- **Quit run** asks first: "Quitting counts as a death. You keep credits and unlocks. Unsecured blueprints are lost." Confirm goes to the S-10 death loop. Daily broadcast: "Quitting ends the Daily."
- Shows depth, unsecured blueprints and current loadout, so the cost of quitting is visible.
- In local duo, pause stops the game for both. In a link, the menu opens but the game keeps running (S-18). Only the host can quit the run.

### S-16 Settings · PLANNED
The minimum for a full playthrough: sound volume, music volume, reduced motion and flashing, friendly fire (default off, duo only), touch layout (left or right handed), and a controls reference (keyboard, gamepad, touch). Saved on the device, not per character.

### S-08 Boss intro · PLANNED
**Purpose:** introduce the boss and teach its one most important tell.
**Entry:** the boss arrives on its node (at `arriveAt` in waves.js).
**Exit:** back to normal play.
**Layout (1.5 s):**
- Letterbox bars slide in, and the game runs at 20% speed (it never fully pauses).
- A name card shows the boss name in display type, with the biome under it ("BURNING BUSH · Jungle").
- One tell line, 12 words or fewer ("Watch the root line. Step sideways.").
- The boss health bar slides in at the top of the arena.

**Phase changes:** a 0.6 s flash on the health bar, the new phase name, and a one-line tell for the new attack.
**Inputs:** fire or confirm skips it, but only after the first time this character has met this boss. The first meeting always plays in full.
**Reduced motion:** no slow motion or letterbox animation; the card and bar just appear.
**Duo:** both players see it; either can skip after the first meeting.
**First session:** slot run1.wave:5 (hud-boss).
**Words:** 12 or fewer on the card.

### S-17 Airdrop code entry · CHANGE
**Built today:** Q calls the next affordable drop at once ("Ammo drop [Q] · 25 cr").
**Target (Helldivers-style codes):**
- **Entry:** hold Q (gamepad LB; P2 hold M).
- **Exit:** finish a code, release Q, or get hit with the cancel-on-hit setting on.
- **Layout:** a small strip above the operator lists each equipped drop (up to 4 in the Loadout) with its icon, code as arrows (3 to 5 inputs), cost and cooldown ring. Unaffordable drops are dimmed and show their price in red, plus a lock icon.
- **Entering:** type the code with WASD or arrows (d-pad; P2 IJKL). Matching drops highlight as the prefix grows. A wrong input shakes the strip and resets it.
- **Risk:** while Q is held the operator can't move or shoot but can still be hit. That's the point.
- **Result:** a finished code throws a beacon toward the aim direction. The cost is charged then, and the drop lands after its delay with a visible landing circle (it also hurts players if friendly fire is on).
- **Limits:** `limitPerWave` and the cooldown come from `DFArmory.airdrops`.
- **Touch:** tap the airdrop button to open a radial of the equipped drops (no codes), then hold still for 1 s to call it.
- **Accessibility:** a "Simple airdrops" setting uses the radial on every device.

**First session:** slot run:3, trigger firstAirdropOwned. The teach line is "Hold Q and enter the code to call it in".
**Words:** names and prices only.

### S-18 Duo, link and tune in · CHANGE
**Entry:** the title's "Co-op & broadcast styles" disclosure.

**Modes:**
1. **Local duo (same device).**
   - **Joining:** player 2 presses U (or A on a second gamepad) to join, then picks a different character.
   - **Saves:** each player plays from their own character's save, and both characters earn their full rewards.
   - **Controls:** P2 uses IJKL, U, O, ; and Y (docs/CONTROLS.md).
2. **Open a link (host).**
   - **Lobby:** the host gets a 5-character room code and a copyable link. The lobby shows both characters, a Ready toggle, and the host's settings (friendly fire, broadcast style).
   - **The run:** the run uses the host's seed and route.
   - **Route votes:** on the route map, the guest's choice shows as a second marker, and the host confirms.
3. **Join a link (guest):** enter the code or open the link, pick a character, then Ready.
4. **Tune in (watch):** enter a code to watch a linked run live, read-only. Spectators don't count toward duo rewards.

**Rules in play:**
- **Revive:** a downed partner has 15 s. Hold F next to them for 3 s to revive (Lifeline vital shortens it). The S-10 death loop starts only when both are down.
- **Pause:**
  - Local duo: pause stops the game for both.
  - Link: the menu opens, but the game keeps running, with a banner saying so.
  - Only the host can quit or extract. Extract needs the guest to confirm, or a 10 s timer.
- **Disconnect:** 10 s to reconnect while the run continues. After that, the run continues solo and the guest keeps their rewards for the waves they cleared.
- **Friendly fire:** off by default (owner decision). Shown in the lobby.
- **Leaderboard:** duo runs post to a separate duo board.

**First session:** the whole disclosure stays hidden until after the first death (ladder run:2).
**Words:** 40 or fewer per state.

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

## 7. Visual style guide
The rules every screen and sprite follows. The tokens live in CSS custom properties, plus one `data/style.js` for canvas colors, so both use the same values.

### 7.1 Color tokens
| Token | Value | Use |
|---|---|---|
| `--ink` | `#161816` | Page and arena background |
| `--panel` | `#202320` | Cards and bands |
| `--line` | `#464c44` | Borders and dividers |
| `--cream` | `#f0e4c8` | Titles and key numbers |
| `--text` | `#c9c6b8` | Body text |
| `--muted` | `#8f8c80` | Secondary text and disabled states |
| `--signal` | `#e8a23a` | Primary actions, eyebrows, selection. Each broadcast style may swap it |
| `--threat` | `#d9534a` | Enemy attacks, damage, lost items |
| `--safe` | `#78c882` | Kept items, healing, success |
| `--portal` | `#5ec8d8` | Portals, Relay, interactables |
| `--credit` | `#f2c14e` | Credits (gold coin) |
| `--core` | `#f08a24` | Cores (amber battery) |
| `--rare` | `#a77be0` | Artifacts and Overload |

**Never color alone.** Every state that uses color also has a shape, icon or text:
- **Threat:** red plus a telegraph shape.
- **Kept or lost:** ✓ or strikethrough.
- **Affordable:** price, plus a lock icon when it can't be bought.

### 7.2 Threat language
- **Neutral to aggressive:** enemies are drawn desaturated. When they wind up an attack, they turn red **and** change pose: lean back, raise arms, crouch.
- **Telegraph shapes:**
  - dashed line: a charge lane
  - ring: an area strike
  - cone: a spray
  - dotted line: a ranged aim
  - shaking ground: a spawn or burrow

  Shapes appear at least 0.5 s before the hit (0.8 s in waves 1 to 5).
- **Elites:** a glow plus their modifier icon above the head.
- **Bosses:** phase color steps from white to red, and the phase number shows on the health bar.

### 7.3 Type
- **Display:** condensed caps (the current title font) for screen titles, wave names and boss cards.
- **Body:** the current sans at 14 to 16 px (15 px minimum on phone).
- **Labels:** small caps, 11 to 12 px, letter-spaced, for eyebrows like "WAVE 1 CLEARED".
- **Mono:** room codes and airdrop codes.
- **Copy voice:** short and cheeky, Teen. Death lines are past tense. Teach prompts are 12 words or fewer; first-time screens are 40 words or fewer.

### 7.4 Sprites and scale
- **View:** chunky top-down 3/4 cartoon, matching the hero portraits and the art test board.
- **Sizes:**
  - 32 px: small enemies, items, icons
  - 48 px: props
  - 64 px: heroes, NPCs, heavy enemies
  - 128 px: bosses

  Anchor every sprite at bottom center.
- **Outline:** a 2 px dark outline on characters and pickups, so they read against any ground.
- **Light:** the flashlight is the main light. Enemies outside the cone keep a faint rim light (critique item 12).
- **Ground contrast:** ground stays at least one step lighter than enemy bodies in every biome (Harbor is the reference).

### 7.5 Layout
- **Panels:** framed dark cards: icon on the left, title, price badge on the right, one line of detail.
- **Menus:** title at the top, content bands in the middle, and one action bar at the bottom. Back sits on the left, the primary action on the right in `--signal`.
- **Spacing:** an 8 px grid. Cards use a 12 px padding and a 6 px radius.
- **Focus:** a 2 px `--signal` outline on the focused element for keyboard and gamepad. Every menu is fully usable without a mouse.

### 7.6 Motion
| Moment | Duration |
|---|---|
| Screen change | 200 ms fade |
| Reward pop and card reveal | 300 ms |
| Hit-stop | 40 to 80 ms (from the game-feel skill) |
| Freeze frame on Overload or a boss kill | 120 to 300 ms |
| Portal countdown ring | Linear over 11 s |

With "Reduce motion and flashing" on: no screen shake, no slow motion, no flashes, and fades replace movement.

### 7.7 Icons
- **Line icons:** 2 px stroke, used on the route map and in menus.
- **Filled icons:** items, currencies and artifacts.
- **One icon per concept everywhere:** credits are always the coin and cores always the battery.

### 7.8 Sound cues per screen
| Screen or moment | Cue |
|---|---|
| Title | Low radio hum |
| Portal opening | Rising tone |
| Outpost | Room tone, plus a till click on each purchase |
| Route map | A radio tuning sweep when you select a node |
| Boss intro | A heavy hit, then the Relay's static |
| Signal lost | The radio cuts out |
| Debrief | A quiet tape hiss |
| Overload ready | A pulse |
| Overload activated | A burst |

Every cue has a visual equivalent, so the game is playable muted.

## 8. Decisions
All made by the owner. No open decisions remain in this blueprint except the content of D-6.

| ID | Decision | Date |
|---|---|---|
| D-1 | **Saves:** fully separate per character. Each has its own economy, armory, unlocks and checkpoint. | 2026-11-28 |
| D-2 | **Portal:** it leads to the Outpost (or S-19 after a boss). An 11-second ring countdown starts after the last kill and stops while paused. Pickups are pulled to the player when it ends. The label is "Portal". | 2026-11-29 |
| D-3 | **Shops:** two, clearly split. The Bunker sells permanent things; the Outpost Armory sells run-only things. Same layout and HUD. | 2026-11-28 |
| D-4 | **Extraction:** after each biome boss (S-19) and at cycle end (S-20). | 2026-11-28 |
| D-5 | **Quit:** quitting from pause, or starting a new run over a checkpoint, counts as a death. A closed tab or crash resumes from the last Outpost. | 2026-11-28 |
| D-6 | **Signature tree shape:** 3 branches (Ability, Equipment, Signature weapon) of 4 nodes each, 12 per character, one point per operator level. All four trees approved as written in `docs/SIGNATURE_TREES.md`. | 2026-11-29 |
| D-7 | **Shared across characters:** knowledge and options only (settings, the Field notes threat list, broadcast styles, the leaderboard). Everything else is per character. | 2026-11-29 |
| D-8 | **RPG layers:** three only. Run picks, character growth and collection (see MVP_CRITIQUE.md). | 2026-11-29 |
| D-9 | **Interact key:** F means "use" everywhere (barrels, caches, traders, portal; gamepad X). E stays throwable select. Update docs/CONTROLS.md. | 2026-11-29 |
| D-10 | **Mimic caches:** yes. A visible tell, double payout for winning, never on a fresh profile's first run or in the Jungle opening, at most 1 in 5 caches, mostly from the "?" Random node. | 2026-11-29 |
| D-11 | **Band pool:** about 18 bands in 6 families of 3, each with an icon. | 2026-11-29 |
| D-12 | **Rent and own:** the Armory rents one trial gun per Outpost ("Rent · this run"), with the Bunker's own price shown beside it. Everything else in the Armory is supplies and throwables. | 2026-11-29 |
| D-13 | **Hero look:** before any public build (shared link, online leaderboard), revise two or three signature details per hero (cap colors and logo, parka cut, shirt and tie) so none sits close to an existing cartoon character. | 2026-11-29 |
