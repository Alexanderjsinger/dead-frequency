# Enemy Design Research

Nov 29, 2026 · @Alexander

## Summary and how to use this doc

The best enemies in this genre are designed as questions the player answers with their verbs, not as health bars with weight classes. Every memorable enemy in the set asks one clear question ("can you roll through this?", "can you kill the summoner first?", "which limb do you cut?"), shows the question before it asks it, and gets combined with other enemies so old answers stay fresh.

This is the second research assignment. It builds on [Top-Down Roguelite Shooter Design Research](https://claude.ai/artifact/Qs4u864rm1JMtgMamf8jGN), which covers loops, items, meta-progression and the build plan. This doc covers only enemies: roles, attack patterns, art, variety, fairness, introduction order, bosses, and ideas borrowed from outside the genre.

How to use it:

- **A designer** should read sections 1 to 8 for the reasoning and examples.
- **A build worker** should treat section 9 as the operating brief: the enemy spec template, the roster plan and the machine-readable block. Section 10 applies all of it to Dead Frequency's current asset drafts.
- Numbers marked as defaults are starting values to tune, not findings from the source games. Where a general section and section 10 differ, section 10 is the plan to build. Examples in sections 4.5, 5.3, 6.2 and 7 are inspiration, not build tasks.

The eight rules this research supports:

1. **Design the question, then the creature.** Dead Space decided on strategic dismemberment first, so every enemy had to be built around it.
2. **Roles, not weights.** Define each enemy by what it forces the player to do (move, prioritise, aim, wait), then give it a size.
3. **Variants are cheap, archetypes are expensive.** Gungeon's Bullet Kin family and Isaac's champions turn one rig into many enemies.
4. **Every attack has a readable wind-up.** Gungeon's patterns were built specifically to make the player roll; fairness comes from telegraph, not low damage.
5. **Introduce alone, then combine.** New enemies first appear in a safe room by themselves, then mixed with known ones, then twisted.
6. **Theme sets the roster.** Each biome's enemies should look and behave like they live there.
7. **Bosses are characters.** Cult of the Lamb's bishops carry story, transform mid-fight, and can join your cult after.
8. **Give the player a reason to look at enemies, not just shoot them.** Limbs, weak points, capture, and memory make enemies interesting to study.

## 1. Enemy roles: beyond light, medium, heavy, elite, boss

Weight classes describe how tough an enemy is; roles describe what it makes the player do. A good roster is planned by role first, then given a size, a look and a tier. One designer framing worth adopting: think of every enemy as the question it asks the player, and the tool the player has to answer it ([Game Developer: Enemy Attacks and Telegraphing](https://gamedeveloper.com/design/enemy-attacks-and-telegraphing)).

### 1.1 Twelve roles

| Role | The question it asks | Player answer | Example in the set |
| --- | --- | --- | --- |
| Fodder | Can you aim under pressure? | Shoot, don't get surrounded | Gungeon's Bullet Kin, the most common enemy, dangerous only in numbers ([Gameranx guide](https://gameranx.com/features/id/47565/article/fiends-and-foes-in-enter-the-gungeon)) |
| Rusher | Can you time a dodge? | Dodge, then punish | Hotline Miami's dogs, which charge and cannot be punched or door-slammed ([PCGamesN](https://pcgamesn.com/indie/problem-hotline-miamis-dogs)) |
| Shooter | Can you move through fire? | Strafe, use cover | Isaac's Horf, a stationary enemy that fires when you come in range ([Isaac wiki](https://bindingofisaacrebirth.wiki.gg/wiki/Monsters)) |
| Zoner | Can you fight with less floor? | Reposition, kill it fast | Gungeon's Mutant Bullet Kin spits poison creep ([wiki](https://enterthegungeon.fandom.com/wiki/Bullet_Hell)) |
| Summoner | Can you find the source? | Prioritise | Isaac monsters that spawn spiders while wandering (same Isaac wiki) |
| Support | Can you break the combo? | Kill the helper first | Hades' crystal enemy shields everyone nearby until killed ([Steam discussion](https://steamcommunity.com/app/1145360/discussions/2/3124866920645290540)) |
| Tank | Do you have the right tool? | Switch weapons or approach | Hotline Miami 2's Heavies are immune to melee and need guns ([HM wiki](https://hotlinemiami.fandom.com/wiki/Russian_Military)) |
| Skill check | Will your habit work here? | Break the habit | Gungeon's Veteran Bullet Kin predicts your movement (same Gungeon wiki); Hotline Miami 2's Dodgers dodge bullets ([HM wiki](https://hotlinemiami.fandom.com/wiki/Dodger)) |
| Ambusher | Were you paying attention? | Scan the room | Isaac's camouflage champion blends into the background until hit ([Isaac wiki: Champions](https://bindingofisaacrebirth.wiki.gg/wiki/champions)) |
| Hunter | Can you keep moving forward? | Don't stall | Gungeon's Lord of the Jammed chases you forever at high curse ([wiki: Curse](https://enterthegungeon.wiki.gg/wiki/Curse)); Voidigo's bosses hunt you if you wait |
| Elite | Can you handle a new rule? | Learn its pattern | Brotato's elites, each with its own attack and movement pattern ([Brotato wiki](https://brotato.wiki.spellsandguns.com/Elite_Wave)) |
| Harmless or reward | Will you notice something odd? | Curiosity | Gungeon's Red-Caped Bullet Kin never fires; leaving it alone five times unlocks a secret character ([wiki](https://enterthegungeon.wiki.gg/wiki/Red-Caped_Bullet_Kin)) |

### 1.2 Five independent axes

Treat each enemy as five separate choices. Changing one axis makes a new enemy without new art for the others.

| Axis | Options | Notes |
| --- | --- | --- |
| Role | The twelve above | One primary role; a second only for elites and bosses |
| Movement | Stationary, walker, charger, hopper, flyer, burrower, teleporter, orbiter | Hades gave every enemy in its lava biome its own way to cross magma ([Kotaku](https://kotaku.com/1845257684)) |
| Attack | Contact, melee arc, single shot, burst, spread, ring, beam, lob, mine, creep, summon | See the bullet vocabulary in section 4 |
| Defence and counter | Armour, shield facing, weak point, dodge, immunity to a damage type, limb targets | Every defence must have a visible counter |
| Tier modifier | Base, variant, champion or jammed, elite, boss | Modifiers are a separate layer applied on top |

### 1.3 Modifiers are a layer, not new enemies

The strongest variety trick in the set is a modifier that can sit on any base enemy:

- **Isaac's champions** recolour and resize a normal monster and change one rule. Examples: an enemy that explodes on death, one that is invincible until every other enemy dies, and one that pulls Isaac and his shots toward itself ([Isaac wiki: Champions](https://bindingofisaacrebirth.wiki.gg/wiki/champions)).
- **Gungeon's Jammed** enemies glow red and black, are more dangerous and drop more. They appear more often as the player's hidden curse stat rises ([wiki: Curse](https://enterthegungeon.wiki.gg/wiki/Curse)).
- **Bullet Kin family:** one silhouette with many variants, from Bandana (rapid fire) to Veteran (predicts movement) to Ashen (fast bullets) to Mutant (poison).

Design rule: a modifier must be readable from colour or silhouette alone, and must change one behaviour, not just add health.

### 1.4 Composing a room

Roles combine into rooms. Give every room up to four jobs rather than a pile of enemies of one weight.

&#91;embedded content: room composition · 4 jobs, 1 budget\]

Counts are starting defaults: build each room from these four jobs, then spend a threat budget that grows by floor.

## 2. Game-by-game enemy teardowns

Each game solves enemy variety differently: Gungeon with one silhouette and many variants, Isaac with a modifier layer, Brotato with wave scheduling, Hotline Miami with hard immunities, and Voidigo with one big roaming boss per world.

### 2.1 Cult of the Lamb

- **Art direction.** The team tried many looks for monsters and cult leaders and wanted them scary but not overly gruesome, and grounded in their natural environments rather than demonic ([Game Rant interview](https://gamerant.com/cult-of-the-lamb-interview-massive-monster-genres-art-style-replayability/)).
- **Roster structure.** Enemy cultists appear in every area in grey outfits with yellow accents, with stronger red variants ([CotL wiki](https://cultofthelamb.wiki.gg/wiki/Enemies)). Each region adds local wildlife, including scaled-up variants such as big bats ([TV Tropes](https://tvtropes.org/pmwiki/pmwiki.php/Characters/CultOfTheLambEnemies)).
- **Bosses as characters.** The creative director designed the four bishops and the art director drew their mini-boss versions ([DreadXP](https://www.dreadxp.com/?p=27832)). The bishops' look came from the art director's love of metal music ([Inverse](https://www.inverse.com/gaming/cult-of-the-lamb-concept-art-interview-massive-monster/amp)). You meet them more as you go deeper into each realm, to surprise players and build lore ([Game Rant](https://gamerant.com/cult-of-the-lamb-interview-massive-monster-genres-art-style-replayability/)).
- **After the fight.** Defeated bosses can join your cult in a cute follower form ([PC Gamer](https://www.pcgamer.com/games/roguelike/cult-of-the-lambs-devs-reveal-why-they-made-the-decision-to-not-let-marchosias-join-your-cult-in-woolhaven-im-really-really-glad-that-we-did-that)).
- **Tuning.** Enemy and boss health were balanced against the starting weapon ([Unity](https://blog.unity.com/en/games/recipe-behind-smash-hit-cult-of-the-lamb)).

**Lesson:** an enemy's fate after defeat (recruited, eaten, sacrificed) can be part of its design.

### 2.2 Enter the Gungeon

- **One family, many variants.** Bullet Kin variants each change one thing: rapid fire, predicted aim, fast bullets, poison spit ([wiki: Bullet Hell enemies](https://enterthegungeon.fandom.com/wiki/Bullet_Hell)).
- **Patterns built to force the roll.** The designer said many bullet patterns were designed specifically to make the player roll, and that one gameplay programmer owned all enemy and boss behaviours and patterns ([Gameranx interview](https://gameranx.com/features/id/48447/article/enter-the-gungeon-interview-with-dodge-rolls-dave-crooks-the-past-present-and-future/)).
- **Boss process.** The artist or designer pitched a boss, the team set the basics, then the programmer experimented with bullet patterns for team feedback ([Game Developer](https://gamedeveloper.com/design/q-a-the-guns-and-dungeons-of-i-enter-the-gungeon-i-)).
- **Bosses fit every character.** Character differences were kept minimal so bosses never had to be redesigned per character ([Game Developer](https://www.gamedeveloper.com/design/building-i-enter-the-gungeon-i-s-dungeon-climbing-spin-off-i-exit-the-gungeon-i-)).
- **Risk-reward modifier.** The Jammed layer (section 1.3) ties enemy danger to a player-controlled stat.
- **Bestiary.** The Ammonomicon is an in-game book with entries for guns, items, enemies and bosses ([wiki](https://enterthegungeon.wiki.gg/wiki/Ammonomicon)), each with a joke tagline, such as Bullet Kin's "Standard Issue" ([wiki](https://enterthegungeon.gamepedia.com/Confirmed)).
- **Cut work.** A bishop-style Bullet Kin appeared in the first trailer but not the final game ([TV Tropes](https://www.tvtropes.org/pmwiki/pmwiki.php/Trivia/EnterTheGungeon)).

**Lesson:** design the most common enemy as carefully as the boss. Players say the humble Bullet Kin's stray shot ends more runs than anything else ([WhatCulture](https://whatculture.com/gaming/10-most-dangerous-enemies-in-enter-the-gungeon?page=10)).

### 2.3 The Binding of Isaac: Rebirth

- **Scale.** With expansions the game has 102 bosses and 20 mini-bosses ([Isaac wiki: Bosses](https://bindingofisaacrebirth.wiki.gg/wiki/Bosses)).
- **Visual identity.** Originally every boss and enemy was meant to resemble Isaac in some way, and some still do (same source).
- **Categories.** Regular monsters, champions with a tint and changed rules, mini-bosses and bosses ([StrategyWiki](https://strategywiki.org/wiki/The_Binding_of_Isaac:_Repentance/Enemies_%26_Bosses)).
- **Mini-bosses as a theme set.** The Seven Deadly Sins appear as mini-bosses, with stronger "Super" variants that can replace them ([TV Tropes](https://www.tvtropes.org/pmwiki/pmwiki.php/Characters/TheBindingOfIsaacBosses)).
- **Cut ideas worth stealing.** A lantern-carrying ghost you had to sneak around, or it would scream and summon a wave; a worm that killed other enemies with its charge to buff itself ([TV Tropes](https://tvtropes.org/pmwiki/pmwiki.php/WhatCouldHaveBeen/TheBindingOfIsaac)).

**Lesson:** a cheap modifier layer (champions) plus a themed mini-boss set multiplies a modest base roster.

### 2.4 Voidigo

- **Structure.** Each level has a hub and connected spokes, with one corrupted boss per level whose health bar is padlocked until you destroy the monoliths ([GameSkinny](https://www.gameskinny.com/?p=68458)).
- **Behaviour.** Bosses may flee mid-fight, leaving you to choose whether to chase or regroup; wait too long and they hunt you ([Steam](https://store.steampowered.com/app/1304680/Voidigo/])).
- **Art.** The animator-led team spent months tuning colour for readability and kept even standing enemies moving ([Game Rant](https://gamerant.com/voidigo-developer-art-rogue-like-interview/)).
- **Example boss.** The first boss, the Matriarch, can burrow ([The Nerd Stash](https://thenerdstash.com/?p=169642)).

**Lesson:** a boss that lives in the level, not in an arena, turns the whole map into one encounter.

### 2.5 Hotline Miami

- **Roster.** Mostly mobsters with a melee weapon or gun, plus special types ([Critical Points review](https://critpoints.net/2016/04/23/hotline-miami-review/)). Both player and enemies die in one hit ([Giant Bomb](https://giantbomb.com/wiki/Games/Hotline_Miami)).
- **Specials defined by immunities.** Dogs patrol walls and cannot be door-slammed or punched ([PCGamesN](https://pcgamesn.com/indie/problem-hotline-miamis-dogs)). The sequel's Heavies are immune to melee ([HM wiki](https://hotlinemiami.fandom.com/wiki/Russian_Military)) and Dodgers dodge bullets and thrown items ([HM wiki](https://hotlinemiami.fandom.com/wiki/Dodger)).
- **Fixed placement.** Enemies don't react to bodies, because that would break each room's puzzle (see the first report).

**Lesson:** a hard immunity is the clearest possible enemy rule, but stacking opposite immunities in one spot reads as unfair (section 8).

### 2.6 OTXO

- **Roster.** Armed guards and lizard creatures in a mansion ([Rogueliker](https://rogueliker.com/otxo-review/)).
- **Art.** A greyscale-and-red palette, chosen because the developer wasn't confident with colour ([Film Stories](https://filmstories.co.uk/gaming/otxo-preview-living-out-the-john-wick-fantasy/)). Red is reserved for what matters.
- **Reaction.** Reviewers noted visual busyness when enemy density is at its highest ([Digital Chumps](https://digitalchumps.com/otxo-pc)).

**Lesson:** a two-colour rule makes threats pop, but density can still overwhelm it; cap simultaneous shooters.

### 2.7 Minishoot' Adventures

- **Reaction.** Reviewers found the enemies mechanically varied but visually generic, and called that the game's most visible shortcoming ([EGW](https://egw.news/gaming/news/33236/minishoot-adventures-is-the-zelda-inspired-twin-st-kDGphCVVg)).

**Lesson:** good patterns are not enough; enemies need a visual identity players can name.

### 2.8 Brotato

- **Wave scheduling.** Each enemy has a starting wave and gains health and damage per wave. Example: the Alien Farmer starts at wave 3 on most difficulties and charges very fast ([enemy guide](https://steamah.com/brotato-all-enemies-explained/)).
- **Elites.** On elite waves, one of three elites appears alongside the normal enemies, each with its own attack and movement pattern ([Brotato wiki](https://brotato.wiki.spellsandguns.com/Elite_Wave)).
- **Bosses.** Bosses appear only on wave 20 with 29,900 health; one spawns on most difficulties and both on the hardest ([Brotato wiki: Invoker](https://brotato.wiki.spellsandguns.com/Invoker)). The Invoker changes behaviour at set health and time thresholds, called mutations ([wiki: Enemies](https://brotato.wiki.spellsandguns.com/Enemies)).

**Lesson:** a spreadsheet of enemy start waves is a complete difficulty curve; elites should be previewed (section 8).

## 3. Fair challenge: making a new enemy feel beatable

A new enemy feels fair when the player could have known what it was about to do and had a tool to answer it. Damage numbers matter far less than readability: without telegraphs, a hit feels arbitrary because the player had no way to react ([Bugnet](https://bugnet.io/blog/how-to-design-enemy-attack-telegraphs)).

### 3.1 Anatomy of an attack

A classic breakdown of Dark Souls 3 splits every attack animation into three phases: anticipation, attack and recovery ([Game Developer](https://www.gamedeveloper.com/game-platforms/anatomy-of-an-enemy-attack-in-dark-souls-3)). For a top-down shooter, add a fourth beat at the start: the enemy has to be seen.

&#91;embedded content: attack anatomy · 4 phases, not to scale\]

The highlighted phases carry fairness: anticipation lets the player react, recovery rewards them for it. Timings are tunable defaults.

| Phase | Purpose | Default (tune) | Signals |
| --- | --- | --- | --- |
| Notice | Player sees the threat exists | Spawn marker 0.75 s before an enemy appears | Floor glyph, sound, screen-edge arrow |
| Anticipation | Player reads what is coming | At least 0.4 s; 0.6 to 1.0 s for big hits | Pose, glow, charge sound, aim line |
| Active | The attack happens | As short as feels good | Bright projectile colour, motion blur |
| Recovery | Player gets a window to punish | 0.3 to 1.0 s, longer after big attacks | Slumped pose, exposed weak point |

### 3.2 Readability rules

Readability has two halves: telegraphing (what happens before) and expectations (what happens after). Large gestures, colour-coded attacks, and voice and sound cues all count as telegraphs ([Game Developer: readability in ARPGs](https://www.gamedeveloper.com/game-platforms/designing-for-difficulty-readability-in-arpgs)).

- **Colour means rules.** Returnal colour-codes enemy blasts so you can tell how to dodge each type ([Play UK via PressReader](https://www.pressreader.com/australia/play-uk-1/20210528/289613947382329)). In Saros, blue bullets can be absorbed and red ones parried ([Creative Bloq](https://www.creativebloq.com/3d/video-game-design/modern-games-have-a-readability-problem-saros-shows-how-to-fix-it)).
- **Simplify near the player.** Saros tracks each bullet's distance from the player and gives nearby bullets a very simple shape and colour (same Creative Bloq source).
- **Mark the special attacks.** Sekiro adds a danger symbol and sound to attacks that need a specific counter ([Death's Gambit designer](https://medium.com/p/c3d04f642c9a)).
- **Show intent for slow games.** Slay the Spire puts an icon above each enemy showing its next action ([Game mechanics reference](https://saschb2b.github.io/game-mechanics/concepts/enemy-intent-telegraph)). Useful for elites and bosses even in action games.
- **Limit who attacks at once.** A Returnal review credits Housemarque with rules about what can attack you and when, so fights never feel unfair ([EGM](https://egmnow.com/?p=15585)).
- **Movement stays readable.** Voidigo keeps even idle enemies moving so they read against the floor ([Game Rant](https://gamerant.com/voidigo-developer-art-rogue-like-interview/)).

### 3.3 Fair surprises: feints and delays

Feints and delayed swings add depth, but they cost trust. Some designers deliberately over-telegraph an attack, then vary it so players can't rely on memorised timing alone ([Wayline](https://www.wayline.io/blog/the-art-of-the-fakeout-combat-design)). Players notice when this goes too far: one Elden Ring discussion complains that delayed attacks became more frequent and harder to predict with each Souls game ([Steam](https://steamcommunity.com/app/1245620/discussions/0/3719440044270966891)).

Rule: a feint must still be readable on first sight. Use it only on elites and bosses, and never on fodder.

### 3.4 Teaching a new enemy

1. **Show it before it can hurt you.** First sighting through a doorway, behind glass, or in a cutscene beat.
2. **First fight alone.** The first room with a new enemy holds only that enemy, or that enemy plus fodder the player already knows.
3. **Give it a name.** A bestiary entry on first kill (like Gungeon's Ammonomicon) turns a death into knowledge.
4. **Fail forward.** On death, name the killer on the death screen, ideally with a one-line tip.
5. **Then combine.** Section 5 covers the full introduce, develop, twist and combine cadence.

## 4. Enemy matrices

Five reference grids for planning and checking a roster. Use the first two to find gaps, the 2x2 to balance a room, the bullet vocabulary to vary patterns, and the generator grid to invent new enemies quickly.

### 4.1 Role versus player tool

Every role should be answered by at least one tool the player has, and every tool should be the best answer to at least one role. Otherwise the tool or the role is dead weight. ● = best answer, ○ = works.

| Role | Dodge | Burst damage | Pierce or area | Precision | Melee | Positioning | Panic button |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Fodder |  | ○ | ● |  | ○ | ○ |  |
| Rusher | ● | ○ |  |  | ● | ○ |  |
| Shooter | ○ | ● |  | ○ |  | ● | ○ |
| Zoner |  | ● |  | ○ |  | ● |  |
| Summoner |  | ● |  | ● |  | ○ |  |
| Support |  | ● |  | ● | ○ |  |  |
| Tank | ○ | ● | ○ |  |  | ○ |  |
| Skill check | ● |  | ○ |  | ● | ○ |  |
| Ambusher | ● |  | ○ |  |  | ○ | ○ |
| Hunter | ○ |  |  |  |  | ● | ● |
| Elite | ● | ● |  | ○ | ○ | ○ | ○ |

### 4.2 Role coverage across the set

Where each game puts its strongest example. Empty cells are roles the game leans on less.

| Role | Gungeon | Isaac | Hotline Miami | Brotato | Voidigo |
| --- | --- | --- | --- | --- | --- |
| Fodder | Bullet Kin | Flies | Mobsters | Baby Alien | Small void creatures |
| Rusher | Bullats (flying kamikaze) | Chargers | Dogs | Alien Farmer charge |  |
| Shooter | Shotgun Kin | Horf | Gunmen |  |  |
| Skill check | Veteran Kin |  | Dodgers |  |  |
| Tank |  |  | Heavies (melee-immune) |  |  |
| Support | Jammomancer | Healing champion |  | Healer enemy |  |
| Hunter | Lord of the Jammed |  |  |  | Roaming boss |
| Elite | Jammed variants | Champions, Sins |  | Elite waves |  |

Sources: Gungeon Jammomancers turn normal enemies into Jammed ([wiki](https://enterthegungeon.fandom.com/wiki/Jammomancer)); Brotato has an enemy that heals nearby enemies ([enemy guide](https://www.mejoress.com/en/brotato-all-enemies-explained/)); others are cited in sections 1 and 2.

### 4.3 Threat map

Place every enemy on two questions: how fast does it threaten me, and how long does it take to kill? The quadrant tells you what job it does in a room.

&#91;embedded content: threat map · roles by quadrant, placed by zone only\]

A balanced room draws from at least two quadrants. Support and summoners sit low on direct threat but become deadly when ignored, which is exactly their job.

### 4.4 Bullet-pattern vocabulary

| Pattern | What it tests | Telegraph | Use |
| --- | --- | --- | --- |
| Aimed shot | Basic strafing | Muzzle flash | Fodder, early floors |
| Leading shot | Changing direction | Aim line that tracks ahead | Skill-check variant (like Veteran Kin) |
| Spread or fan | Reading gaps | Wind-up pose | Shooters at mid range |
| Ring or nova | Finding the gap or rolling through | Body glow, swell | Elites, boss openers |
| Spiral | Circling movement | Slow start, speeds up | Bosses, turrets |
| Wall with gap | Spotting the hole | Gap visible early | Boss phases |
| Lob or artillery | Leaving a spot | Landing marker on floor | Zoners |
| Slow homing | Out-turning it | Distinct colour, slow speed | Support or elites; keep rare |
| Beam sweep | Reading direction | Thin aim line before full beam | Elites, bosses |
| Mines and creep | Floor awareness | Visible pool or glyph | Zoners |
| Bouncing | Reading angles | Wall-hit spark | Late floors |
| Splitting | Distance management | Shell visibly cracks | Late floors, bosses |

Rule: introduce no more than one new pattern per floor, and never two bullet colours that mean the same thing.

### 4.5 Enemy generator grid

Cross one movement with one attack to get a new enemy concept. These are original starting ideas, not taken from the source games.

| Movement \\ Attack | Contact | Spread shot | Lob or mine | Summon | Beam |
| --- | --- | --- | --- | --- | --- |
| Charger | Battering ram that stuns itself on walls | Charges, stops, fires a fan | Drops mines along its charge path | Charge leaves eggs that hatch | Charges, then sweeps a beam on stop |
| Hopper | Lands on you; shadow shows target | Fires a ring on landing | Each hop leaves a puddle | Hops spawn a small copy | Beam fired mid-air, straight down |
| Burrower | Erupts under you; ground cracks first | Surfaces, fires, dives | Leaves tunnels that collapse | Tunnels connect spawn holes | Surfaces as a turret |
| Orbiter | Circles the player, closing in | Fires inward while circling | Drops mines on its orbit | Orbits a summoner, shielding it | Beam from orbit through centre |
| Teleporter | Blinks behind you; sound cue first | Blinks then fires one spread | Blinks away, leaves a mine | Blinks to spawn points | Two blinkers link a beam between them |

## 5. Introducing enemies by progression and level theme

Introduce each enemy the way Nintendo introduces a level gimmick: alone, then developed, then twisted, then combined. Mario director Koichi Hayashida builds levels on kishōtenketsu, a four-panel structure of introduction, development, twist and conclusion ([MCV](https://www.mcvuk.com/development/video-nintendos-level-design-secrets-in-four-steps)). The same cadence works for an enemy across a run.

### 5.1 The four-beat cadence for one enemy

| Beat | What the player sees | Example with a hopping zoner |
| --- | --- | --- |
| Introduce | The enemy alone, or with familiar fodder, in a small room | One hopper; each landing leaves a puddle |
| Develop | More of it, or terrain that makes it matter | Three hoppers in a narrow corridor |
| Twist | A variant or an unexpected pairing | A hopper whose puddles ignite when shot |
| Conclude | A test that uses everything learned | Hoppers plus shooters, then a hopper elite |

### 5.2 Progression across a run

The drawn plan below spreads role introductions over six floors (three biomes of two floors each, matching the first report's blueprint). After a two-role starting set, each floor brings at most one new role and one twist on an old one. This is the general pattern; section 10.4.0 applies it to Dead Frequency's roster and is the version to build.

&#91;embedded content: introduction plan · 6 floors, 3 biomes\]

Rules behind the plan:

- **Simple roles first.** Fodder, rushers and shooters teach the basic verbs; support, skill checks and hunters arrive once those verbs are habits.
- **Escalate space too.** Hades puts smaller chambers early in a biome and larger ones later, so rooms match escalating encounters ([Kotaku](https://kotaku.com/hades-level-design-is-less-random-than-it-seems-1845254545)).
- **Schedule by data.** Brotato gives every enemy a starting wave and grows its health and damage each wave ([enemy guide](https://steamah.com/brotato-all-enemies-explained/)). Keep the same table for every enemy: first floor, last floor, weight per floor.
- **Bosses close a biome.** Elites preview the boss's rules; the boss tests them.
- **Content unlocks as difficulty.** Isaac adds harder content as the player progresses rather than using a difficulty menu (see the first report).

### 5.3 Theme drives behaviour

In Hades, level design shaped enemy design: in the lava biome, every enemy got its own way of crossing magma, so those enemies are more mobile than earlier ones ([Kotaku](https://kotaku.com/1845257684)). Recurring enemies can also adapt to each area, as Gungeon's Bullet Kin appear on every floor ([Gameranx guide](https://gameranx.com/features/id/47565/article/fiends-and-foes-in-enter-the-gungeon)).

Per biome, plan:

- one new enemy family whose movement fits the terrain,
- two or three regional variants of earlier enemies (new skin, one new rule),
- one elite that previews the boss,
- one boss whose personality comes from the biome's story.

Example theme sheet (original ideas for a horror setting):

| Biome theme | Terrain rule | New family | Regional variant | Elite | Boss idea |
| --- | --- | --- | --- | --- | --- |
| Flooded sewer | Shallow water slows you; deep water hides enemies | Burrowers that surface from water | Fodder that drags you into water on grab | A swimmer that shields others while submerged | A bloated thing that floods the arena in phases |
| Abandoned mall | Store aisles create lanes and cover | Ambushers posing as mannequins | Shooters behind shop counters | A security-guard elite with a flashlight cone | A mall-mascot boss with a cheerful announcer voice |
| Hospital | Corridors and doors; lights flicker | Support enemies that revive the fallen | Rushers on gurneys that roll in lanes | A surgeon that removes your buffs | A patient that splits into parts as limbs are cut |
| Suburb at night | Open yards, fences, streetlights as safe zones | Hunters that stalk outside the light | Fodder that throws garden tools | A barking dog-pack leader | A neighbourhood watch captain who calls reinforcements |
| Research lab | Hazards: gas vents, glass walls | Teleporters and beam emitters | Zoners leaking chemicals | A test subject that mutates mid-fight | A scientist who changes the room's rules each phase |

## 6. Bosses: personality, phases and tells

A boss is a character with a want, a signature move and a story beat at each phase change. The bosses players remember in this set either carry story (Cult of the Lamb's bishops), change form mid-fight, or teach the game's core skill under maximum pressure.

### 6.1 What the set and its neighbours show

- **Story first, then the arena.** For Returnal's Hyperion fight, the idea of the Musician came first and the whole biome was built around it. The music intensifies with each phase, adding layers ([PlayStation Blog](https://blog.playstation.com/?p=349605)).
- **Transformations.** Cult of the Lamb's art director names the bishops' transformations among his favourite moments ([Inverse](https://www.inverse.com/gaming/cult-of-the-lamb-concept-art-interview-massive-monster/amp)).
- **Phases as separate fights.** Gungeon's final Lich has three phases, each built as a separate boss ([Steam discussion](https://steamcommunity.com/app/311690/discussions/0/135509024341518826)).
- **Threshold mutations.** Brotato's Invoker shifts behaviour at 75% health or after 30 seconds ([Brotato wiki](https://brotato.wiki.spellsandguns.com/Enemies)).
- **Bosses that teach.** Doom Eternal's bosses are framed as teaching players to play the game properly ([PC Gamer](https://www.pcgamer.com/doom-eternals-bosses-are-here-to-teach-you-how-to-play-doom-properly)). Its director says the Marauder exists to teach weapon swapping and "steer you into the fun zone" ([PC Gamer](https://pcgamer.com/doom-eternals-director-says-the-marauder-is-good-actually)).
- **Rework the dull ones.** Gungeon's Resourceful Rat launched as a simple mirror fight that mostly spammed dodge rolls, before a later update reworked it ([TV Tropes](https://www.tvtropes.org/pmwiki/pmwiki.php/Trivia/EnterTheGungeon)).
- **Randomness costs trust.** Players single out Gungeon's Ammoconda because it fires randomly while other bosses telegraph ([TV Tropes](https://tvtropes.org/pmwiki/pmwiki.php/YMMV/EnterTheGungeon)).

### 6.2 Boss personality sheet

Fill this in before drawing a single sprite.

| Field | Question | Example (original) |
| --- | --- | --- |
| Want | What does it want from the player? | A mall mascot who wants one more customer |
| Voice | How does it talk or sound? | Cheerful PA announcements that turn sinister |
| Signature move | The one attack people describe afterward | Shopping carts sent down the aisles in waves |
| Tell | How every attack is announced | A chime before each announcement |
| Weak point | Where and when to hit | The costume head comes off in phase 2 |
| Phase story | What changes and why | Costume tears, the thing inside is revealed |
| After the fight | What the player gets or chooses | Recruit, extract, or loot its mask |

### 6.3 Phase structure

&#91;embedded content: boss phase structure · 3 phases, 2 health gates\]

Default rules (tune):

- **Three phases.** Phase 1 teaches two or three moves one at a time. Phase 2 remixes them and adds one new move. Phase 3 (desperation) is faster and shorter.
- **Health gates at about 65% and 30%.** Each transition is a short invulnerable beat (1 to 2 s) with a visual change, a line of voice and an arena change.
- **One new idea per phase.** Never add two unseen attacks at once.
- **Every attack keeps its tell** even when sped up; Gungeon's Jammed bosses speeding up attacks is one complaint players raise ([Steam](https://steamcommunity.com/app/1209490/discussions/0/1871749155209686858)).
- **No sponges.** If a phase lasts longer than about 45 seconds for a typical build, cut health or add a punish window.
- **Adds serve the fight.** Summoned minions should feed the player resources or open the boss up, not just pad time.

### 6.4 Classic boss techniques to borrow

- **The mirror.** A boss that uses the player's own verbs, such as dodging. Fun if it has a tell; dull if it just copies (the Resourceful Rat lesson).
- **The duel of two.** Two bosses at once, each with a different pattern, like Gungeon's Trigger Twins ([TV Tropes](https://tvtropes.org/pmwiki/pmwiki.php/YMMV/EnterTheGungeon)).
- **The flunky boss.** Summons helpers between attacks, like Isaac's Mom ([TV Tropes](https://tvtropes.org/pmwiki/pmwiki.php/Characters/TheBindingOfIsaacFinalBosses)).
- **The hunter.** Roams the level and comes to you, like Voidigo's bosses.
- **The rival.** A recurring named enemy who remembers you (section 7, Nemesis).

## 7. Inventive enemy mechanics from outside the genre

The most inventive enemy systems give the player a reason to study an enemy, not just shoot it: where to cut it, whether to capture it, whether it will remember you. Each entry below covers how it works, why it worked, and how to adapt it to a top-down shooter.

### 7.1 Dead Space: strategic dismemberment

- **How it works.** Players had to stop aiming for the head and instead shoot off limbs, using a weapon that fires vertical or horizontal lines ([GamesRadar](https://www.gamesradar.com/it-was-the-gory-dismemberments-that-helped-dead-space-become-a-true-survival-horror-classic)).
- **Why it worked.** It was decided first. The production designer said that knowing it early meant every enemy they created had to have it, because it was the core gameplay ([GamesRadar](https://gamesradar.com/how-to-make-a-monster/3)). Slashers have long arms above their heads specifically to create dismemberment opportunities, and each enemy's dismemberment was treated as a puzzle: shooting the legs creates a different challenge than shooting the arms ([GameRevolution](https://www.gamerevolution.com/originals/443251-dead-space-creative-director-necromorph-design)).
- **Adapt it.** Give mid-size enemies two or three breakable parts, each with a behaviour change when lost: legs gone means it crawls slower but lunges; arm gone means it can't shoot; head gone means it flails blindly. In top-down view, make limbs large and outlined, and use piercing or line weapons as the natural tool.
- **Risk.** Hitboxes per limb need clear visuals at small sprite sizes; test at phone resolution.

### 7.2 Metal Gear: Fulton extraction

- **How it works.** In Peace Walker and The Phantom Pain, a balloon device lets you capture and recruit enemy combatants and haul supplies, animals and vehicles back to your base. In The Phantom Pain it is not foolproof: alerted enemies can shoot it down and weather can lower the success chance ([Giant Bomb](https://giantbomb.com/wiki/Games/Metal_Gear_Solid_V_The_Phantom_Pain)). Captured soldiers join your base as troops ([Gamer Guides](https://gamerguides.com/metal-gear-solid-v-the-phantom-pain/guide/extras-22/trophiesachievements-10/guide-part-2)).
- **Why it worked.** It turns every enemy into a potential resource, so the player looks at enemies as people with value, and it ties combat to base-building.
- **Adapt it.** Downed elites (stunned, not killed) can be extracted with a limited-use item. Extraction takes a few seconds of exposure, can be interrupted, and sends the enemy to the hub as a worker, a vendor or a sparring dummy that unlocks its bestiary entry. Cult of the Lamb does a version of this with bosses who join your cult ([PC Gamer](https://www.pcgamer.com/games/roguelike/cult-of-the-lambs-devs-reveal-why-they-made-the-decision-to-not-let-marchosias-join-your-cult-in-woolhaven-im-really-really-glad-that-we-did-that)).
- **Risk.** Players will grind it if rewards are too high; cap extractions per run.

### 7.3 Shadow of Mordor: the Nemesis system

- **How it works.** Enemy captains remember earlier interactions with the player and react to them in later encounters ([Wikipedia](https://wikipedia.com/wiki/Nathan_Grigg)). Orcs deliver taunts like "You ran away last time" ([PC Gamer](https://www.pcgamer.com/uk/the-guy-who-designed-shadow-of-wars-orcs-is-super-proud-that-theyre-such-dicks)).
- **Why it worked.** It turned an ordinary enemy into a personal villain; one writer wanted a specific orc dead because it had killed him three times in a row ([GamesRadar](https://www.gamesradar.com/shadow-mordor-nemesis-system-amazing-how-works)). The early version was overcomplicated and was stripped down ([GameSpot](https://www.gamespot.com/articles/shadow-of-mordor-s-nemesis-system-was-inspired-by-/1100-6423740/)).
- **Legal note.** Warner Bros patented the Nemesis system, which may explain why few games copied it ([GamesRadar](https://www.gamesradar.com/au/middle-earth-shadow-of-mordors-nemesis-system-was-patented-by-warner-bros)). This is not legal advice; check before building anything close to it.
- **Adapt it (lightweight).** A "rival" slot: the enemy that killed you last run returns next run with a name, a scar, a one-line taunt and one upgrade. Kill it for a bonus. Keep it to one rival at a time.

### 7.4 Doom Eternal: combat chess

- **How it works.** Nearly every enemy has a specific weakness that lets you nullify its attacks and kill it faster ([NME](https://www.nme.com/features/how-doom-eternal-trains-you-to-be-a-relentless-killing-machine-3292131)). Weak spots on bigger enemies let players pick them apart chunk by chunk ([Game Developer](https://www.gamedeveloper.com/design/the-aggressive-resource-management-of-i-doom-eternal-i-)). Enemies are also resources: glory kills give health, the chainsaw gives ammo, the flamethrower gives armour ([Red Bull](https://www.redbull.com/ie-en/doom-eternal-beginner-tips)).
- **Adapt it.** Make some enemies drop specific resources depending on how they die (melee kill drops health, burning kill drops armour). This makes target choice a resource decision, not just a threat decision.

### 7.5 Hades and Returnal: environment and art as rules

- Hades gave every lava-biome enemy its own way of crossing magma, so terrain shaped the roster ([Kotaku](https://kotaku.com/1845257684)).
- Returnal modelled enemies on deep-sea creatures with bioluminescence and tentacles ([PlayStation Blog](https://blog.playstation.com/?p=353670)). Its projectiles inherit the enemy's glowing colour, tying art to gameplay ([PlayStation Blog](https://blog.playstation.com/?p=348148)), and the team designed enemy pairings so they work together ([Worthplaying](https://www.worthplaying.com/article/2021/4/14/news/125318/)).

### 7.6 More ideas worth prototyping

These are original concepts or combinations, not from sources:

| Idea | How it plays | Inspired by |
| --- | --- | --- |
| Infighting | Some enemies attack each other; lure them together | Isaac's cut worm that killed other enemies to buff itself ([TV Tropes](https://tvtropes.org/pmwiki/pmwiki.php/WhatCouldHaveBeen/TheBindingOfIsaac)) |
| Stealth threat | An enemy you must avoid, or it calls a wave | Isaac's cut lantern ghost (same source) |
| Morale | Fodder flees when its leader dies | Squad AI in shooters |
| Light and sound | Enemies react to your flashlight or gunfire noise | Hotline Miami's loud guns alerting rooms |
| Mimic | A pickup or prop that is an enemy | Gungeon's mimic chests |
| Evolving enemy | An enemy left alive too long upgrades itself | Brotato's Invoker mutations |
| Weak-point swap | The weak point moves when hit | Doom weak spots |
| Hostage or civilian | Don't hit the non-hostile in the crowd | Isaac's harmless flies, Gungeon's Red-Caped Kin |

## 8. How players reacted

Players forgive hard enemies and resent unclear ones. Almost every complaint below is about a surprise the player couldn't read, two rules colliding, or a fight that outlasted its ideas.

### 8.1 Complaints

| Game | Complaint | Root cause | Fix it implies |
| --- | --- | --- | --- |
| Hotline Miami 2 | A level opens with a melee-only samurai and a melee-immune heavy right at a stair exit ([Steam](https://steamcommunity.com/app/274170/discussions/0/598198173696235596)) | Opposite immunities stacked at a spawn point | Never pair opposite counters in a player's first second of sight |
| Brotato | Elites feel too strong around wave 12; players ask to see the elite before the wave so they can adjust their build ([Steam](https://steamcommunity.com/app/1942280/discussions/0/3714936444640473070?l=czech), [Steam](https://steamcommunity.com/app/1942280/discussions/0/6363075944119837726)) | Build-check with no warning | Preview elites one shop ahead |
| Brotato | One elite spawns far too many enemies on its own ([Steam](https://steamcommunity.com/app/1942280/discussions/0/6333797474854965125)) | Summoner with no cap | Cap summons alive at once |
| Hades | Elysium shield-bearers called unfun and as hard as mini-bosses; other players reply that changing playstyle is good design ([Steam](https://steamcommunity.com/app/1145360/discussions/2/3124866920645290540)) | Strong defence plus strong offence | Give tough enemies a clear punish window |
| Enter the Gungeon | Ammoconda fires randomly while other bosses telegraph ([TV Tropes](https://tvtropes.org/pmwiki/pmwiki.php/YMMV/EnterTheGungeon)) | Untelegraphed randomness | Random choice of move, never random tell |
| Voidigo | Review roundups note repetitive bosses, damage sponges and a final-boss difficulty spike ([Vaporlens summary](https://vaporlens.app/app/1304680/voidigo.md)) | Too few ideas per health bar | More moves or less health |
| Minishoot' | Enemies visually generic ([EGW](https://egw.news/gaming/news/33236/minishoot-adventures-is-the-zelda-inspired-twin-st-kDGphCVVg)) | Art identity lagged behind design | Silhouette pass before polish |
| OTXO | Visual busyness at peak enemy density ([Digital Chumps](https://digitalchumps.com/otxo-pc)) | Too many active threats | Cap simultaneous shooters |
| Elden Ring | Delayed attacks harder to predict with each game ([Steam](https://steamcommunity.com/app/1245620/discussions/0/3719440044270966891)) | Feints that break natural timing | Keep feints readable on first sight |
| Doom Eternal | The Marauder is a tipping point for many players; the director defends it as teaching weapon swapping ([PC Gamer](https://pcgamer.com/doom-eternals-director-says-the-marauder-is-good-actually)) | A hard rule that blocks most habits | Introduce gate enemies alone and explain the counter |

### 8.2 Praise

| Game | What players loved | Why it landed |
| --- | --- | --- |
| Returnal | A review says it never feels unfair because attacks are readable and telegraphed ([EGM](https://egmnow.com/?p=15585)) | Strict readability rules |
| Voidigo | Bosses that roam and chase, like Monster Hunter ([Niche Gamer](https://nichegamer.com/voidigo-spotlight)) | The boss is a living threat, not a room |
| Cult of the Lamb | A PC Gamer writer's favourite part of a boss fight is recruiting the boss's cute form ([PC Gamer](https://www.pcgamer.com/games/roguelike/cult-of-the-lambs-devs-reveal-why-they-made-the-decision-to-not-let-marchosias-join-your-cult-in-woolhaven-im-really-really-glad-that-we-did-that)) | Defeat has a consequence |
| Shadow of Mordor | Self-made villains created by the player's own actions ([GamesRadar](https://www.gamesradar.com/shadow-mordor-nemesis-system-amazing-how-works)) | Enemies remember |
| Dead Space | Feeling helpless and empowered at once thanks to dismemberment tools ([GamesRadar](https://www.gamesradar.com/it-was-the-gory-dismemberments-that-helped-dead-space-become-a-true-survival-horror-classic)) | Theme and mechanic are the same thing |
| Enter the Gungeon | The humble Bullet Kin as the game's most lethal resident ([WhatCulture](https://whatculture.com/gaming/10-most-dangerous-enemies-in-enter-the-gungeon?page=10)) | Fodder that stays relevant |

### 8.3 Patterns

1. **Unfair means unreadable,** not hard.
2. **Opposite counters at once** (melee-only plus melee-immune) feel like a trick.
3. **Build checks need warning** in build-driven games.
4. **Health without ideas** reads as a sponge.
5. **Consequences after defeat** (recruit, extract, remember) create the stories players retell.

## 9. Worker brief

Build every enemy from the spec template below, schedule it with the roster plan, and check it against the acceptance list before it ships. The YAML block at the end is the same brief in a form another system can read. Section 10 turns all of this into a Dead Frequency build plan with a build order; a worker on that game should start at 10.0.

### 9.1 Enemy spec template

One sheet per enemy. A worker should not start art or code until every field is filled.

| Field | What to write |
| --- | --- |
| Name and one-line pitch | "A hopping sewer rat that leaves acid puddles" |
| Role | One of the twelve in section 1 (elites and bosses may add a second) |
| Question it asks | The single thing it tests |
| Player answer | Which tool from section 4.1 beats it best |
| Movement | From section 1.2 |
| Attacks | Each with pattern (section 4.4), telegraph, active and recovery times |
| Defence and counter | Armour, weak point, immunity, limbs; each with a visible counter |
| Silhouette and colour | Readable at phone size; bullet colour follows the global colour rules |
| Sound set | Spawn, wind-up, attack, hurt, death |
| First floor, last floor, weight | For the spawn table |
| Variants | One rule change each; at most three |
| On death or defeat | Drops, resources, extraction, bestiary entry |
| Bestiary line | A short joke or lore line in the game's voice |

### 9.2 Roster plan for a vertical slice and 1.0

Defaults that match the first report's content targets.

| Content | Vertical slice | 1.0 |
| --- | --- | --- |
| Base enemy families | 4 | 12 to 15 |
| Variants per family | 1 | 2 to 3 |
| Global modifier layer (champion-style) | 2 modifiers | 6 to 8 |
| Elites | 1 | 3 to 6 (one or two per biome) |
| Bosses | 1 | 5 to 8 (one per biome plus a rotating pool) |
| Inventive system (section 7) | 1 prototyped | 2 shipped |

### 9.3 Acceptance checklist per enemy

- [ ] A new player can name what it does after one encounter.
- [ ] Every attack has a tell of at least 0.4 s and a recovery window.
- [ ] Its silhouette is distinct from every other enemy at phone resolution.
- [ ] Its first appearance follows the introduce beat (alone or with known fodder).
- [ ] It is never paired with an enemy whose counter is the opposite of its own on first sight.
- [ ] Death screen names it (plus a bestiary entry, if the game has a bestiary).
- [ ] For bosses: personality sheet complete, three phases, no phase over about 45 s on a typical build.

### 9.4 Two decisions to lock before building

1. **Breakable parts as a core verb.** If enemies lose parts (Dead Space style, section 7.1), every enemy must be drawn and coded around it from the start. Retrofitting later means redoing art.
2. **One colour language.** Decide what each colour means (section 3.2) before more enemy art is made. Section 10.1 shows why: the current drafts already use red for two different things.

### 9.5 Machine-readable brief

```yaml
enemy_design_brief:
  principle: every enemy asks one question the player answers with a verb
  roles: [fodder, rusher, shooter, zoner, summoner, support, tank, skill_check, ambusher, hunter, elite, harmless_or_reward]
  axes: [role, movement, attack, defence_and_counter, tier_modifier]
  movement_types: [stationary, walker, charger, hopper, flyer, burrower, teleporter, orbiter]
  attack_patterns: [aimed, leading, spread, ring, spiral, wall_with_gap, lob, slow_homing, beam_sweep, mines_creep, bouncing, splitting]
  attack_timing:
    spawn_warning_s: 0.75
    anticipation_min_s: 0.4
    anticipation_big_hit_s: [0.6, 1.0]
    recovery_s: [0.3, 1.0]
  readability:
    - player and enemy projectiles never share a colour family
    - one colour means one rule across the whole game
    - simplify bullets near the player
    - cap simultaneous active shooters per room (start at 3)
    - feints only on elites and bosses, readable on first sight
  introduction_cadence: [introduce_alone, develop, twist, combine]
  per_floor_limits: {new_roles: 1, new_bullet_patterns: 1}
  per_biome: {new_family: 1, regional_variants: [2, 3], elites: [1, 2], boss: 1}
  modifiers:
    layer: champion_style
    rule: change one behaviour, readable from colour or silhouette
  bosses:
    phases: 3
    health_gates: [0.65, 0.30]
    transition_beat_s: [1, 2]
    max_phase_length_s: 45
    new_ideas_per_phase: 1
    personality_fields: [want, voice, signature_move, tell, weak_point, phase_story, after_fight]
  pairing_rules:
    - never pair opposite counters on first sight
    - preview elites before the wave or room
    - cap summoner adds alive at once
  inventive_systems: see dead_frequency_roster in section 10.7
  legal_flags: [nemesis_style_systems_check_warner_bros_patent]
  spec_template_fields: [name, pitch, role, question, player_answer, movement, attacks, defence_counter, silhouette_colour, sound_set, first_floor, last_floor, weight, variants, on_defeat, bestiary_line]
  acceptance: [nameable_after_one_encounter, tell_and_recovery, distinct_silhouette_phone, intro_beat_followed, no_opposite_counter_pairing, death_screen_and_bestiary, boss_sheet_complete]
```

## 10. Dead Frequency roster plan (from the asset drafts)

The current asset drafts already hold more enemy variety than most early roguelites. The work is to give each enemy a clear role, tie them together with a few systems, and add six enemies that fill the missing roles: support, a true ranged shooter, a skill check, a summoner, a rival, and a tank you beat by flanking. Start at 10.0 for the build order. Source material: asset treatment sheets 02 and 03 and the enemy silhouette and obstacle sheet.

### 10.0 Build order

Work top to bottom. Each step is done when its check passes.

| Step | Work | Done when |
| --- | --- | --- |
| 1 | Asset cleanup and colour rule (10.1, 10.6) | Red appears only on telegraphs and enemy attacks |
| 2 | Frenzied modifier layer (10.3) | Any enemy can spawn Frenzied with the static outline |
| 3 | Role behaviours for existing enemies (10.2) | Each enemy passes the acceptance checklist in 9.3 |
| 4 | Spawn schedule (10.4.0) | Floors 1 and 2 play end to end; first session works for a new player |
| 5 | Barrels, obstacles and breakable parts (10.3) | Fuel, water and tripwire interactions work on all enemies |
| 6 | New enemies, in floor order (10.4.1 to 10.4.5) | Each passes 9.3 |
| 7 | Bosses with phases (10.5) | Each boss uses its four frames as phase markers |
| 8 | NPC hooks and the Rival (10.3, 10.4.6) | Assassin contract and Rival work across two runs |

### 10.1 Fix first: one meaning for red

Sheet 02 uses red for the variant version of each zombie. The silhouette sheet uses red for the aggressive state, and the dogs turn red during their attack telegraph. Players cannot tell "tougher enemy" from "about to hit me."

- **Rule:** red means "attacking now" and nothing else (telegraph and active phases only).
- **Tougher variants** get a different marker: a static or glitch outline in cyan or sickly green, matching the game's radio theme.
- **Bullets:** enemy projectiles are attacks, so they stay warm (orange and red); player projectiles stay bright yellow and white, with no red trails (section 3.2).

### 10.2 Role map for existing enemies

| Enemy on the sheets | Role | Behaviour to build | Best player answer |
| --- | --- | --- | --- |
| Walking Dead | Fodder | Slow shamble; groups of 4 to 8 | Any weapon; pierce for lines |
| Squirrel | Fodder (swarm) | Fast packs of 4 to 6 that zig-zag | Double-barrel spread |
| Strong Zombie | Rusher | Short charge after a shoulder-drop telegraph | Dodge, then punish |
| Office-worker heavy | Rusher (heavy) | Slow walk, then a belly-flop slam with a floor marker | Dodge out of the marker |
| Dogs | Rusher | Use the existing attack telegraph as the template for all rushers | Dodge, then punish |
| Machete Zombie | Rusher | Lunge that sticks the blade in the floor for 1 s | Punish during the stuck window |
| Armored Zombie | Tank | Armour plates break off one at a time | Crossbow or bolt rifle (pierce) |
| Riot Shield Zombie | Tank | Shield blocks bullets from the front | Lob over it (molotov, brick, grenade), flank it, or blast the shield off |
| Bloated green zombie | Zoner | Leaves puke creep; bursts on death and hurts other zombies | Kill it next to other zombies |
| Pumpkin Head | Zoner | Lit-fuse head; on death the pumpkin rolls and explodes | Shoot the head off early so it lands where you want |
| Dracula | Teleporter | Mists away, reappears behind you with a hiss; hits heal it | Turn on the hiss, burst it |
| Clown | Trickster | Honk pulls nearby zombies to its position | Kill first, or use it as a lure |
| Female Zombie | Support (Screamer) | Shriek with a visible wind-up calls zombies from nearby rooms toward you | Interrupt during wind-up |

Note: Female Zombie currently has no behaviour that differs from Walking Dead, so the Screamer role is the proposal; the name can change to match it.

### 10.3 Systems built on what exists

- **Frenzied modifier.** The current red variants become one modifier layer: +25% speed, more drops, the cyan static outline. Chance rises with descent depth, like Gungeon's Jammed (section 1.3). In the endless loop, each repeat of a biome also adds one corruption rule on top (for example, every zombie leaves creep, or Frenzied chance doubles), so the descent keeps introducing something new.
- **Breakable parts.** Helmets and plates (Armored), shield (Riot Shield), head (Pumpkin Head), arms (Strong Zombie). Each break changes behaviour, per section 7.1. Lock this decision before more enemy art is drawn (9.4).
- **Barrels and obstacles in combat.**
  - Fuel barrel plus fire (molotov, Exterminator) = explosion that sets zombies alight.
  - Water barrel = puts out fire on zombies, the player and the Bush Boss.
  - Tripwire spike lines hurt zombies too; lure rushers into them.
  - Sandbags and crates are destructible cover; tanks eventually break them.
- **NPC hostile states as encounters.**
  - The Assassin offers a contract on a named zombie (the Rival, 10.4.6).
  - A Drunk Sailor that turns hostile throws bottles (lob pattern).
  - The Phantom is the "don't stall" hunter if the player lingers on a floor (section 1.1).
- **Boss loot feeds the Archaeologist.** Fossilised bone and amber drop from the Raptor, Bigfoot and Bush Boss (10.5), and the Archaeologist buys them. This gives his trade UI a purpose.
- **Weapon pairings.** Every tool from section 4.1 has a clear best target in the roster:

| Weapon | Best against |
| --- | --- |
| Double-barrel shotgun | Squirrel swarms, Clown groups |
| Crossbow, bolt-action rifle | Armored Zombie, Exterminator tank |
| Molotov, brick, grenade launcher | Riot Shield Zombie, clustered fodder |
| Revolver | Influencer's phone, Pumpkin Head fuse |
| Gatling and chaingun | Swarms, Clown Car |

### 10.4 Six new enemies

Each uses the spec template from section 9.1. Floors follow the schedule in 10.4.0, which adapts section 5.2 to this roster.

#### 10.4.0 Introduction schedule

One new role per floor after a starting set; known roles return as twists. Biome names are placeholders.

| Floor | New role (enemy) | Twist on a known role | Elite | Boss |
| --- | --- | --- | --- | --- |
| 1 (Biome 1) | Fodder: Walking Dead, Squirrel. Rusher: Dogs | None | None | None |
| 2 (Biome 1) | Shooter: Pizza Delivery Zombie | Strong Zombie (heavier rusher) | Office-worker heavy (previews the slam) | Mother-in-Law or Cheeseburger |
| 3 (Biome 2) | Zoner: Bloated green zombie | Machete Zombie (rusher with a stuck window) | None | None |
| 4 (Biome 2) | Support: Screamer (Female Zombie) | Pumpkin Head (zoner); Frenzied layer begins | Clown Car (introduces the Clown) | Bush Boss or Bigfoot |
| 5 (Biome 3) | Tank: Armored Zombie | Influencer (support) | None | None |
| 6 (Biome 3) | Skill check: Mime | Riot Shield Zombie (tank) | Exterminator | Raptor (final) |
| Endless loop | Hunter: the Rival, the Phantom. Teleporter: Dracula | One corruption rule per repeat (10.3) | Elites rotate | All five bosses rotate |

#### 10.4.1 The Influencer

| Field | Spec |
| --- | --- |
| Pitch | A zombie livestreaming with a ring light; her "followers" power up the horde |
| Role | Support |
| Question | Can you find and kill the buffer first? |
| Movement | Walker; hangs back at mid range behind other zombies |
| Attack | None directly. Every 6 s she "goes live": ring light flares (0.8 s telegraph), then nearby zombies get +30% speed for 5 s, shown by heart icons above them |
| Counter | Shoot the phone (weak point) to end the stream and stun her 2 s |
| Look and sound | Ring light halo as the silhouette read; selfie-stick pose; shutter-click telegraph sound |
| First floor | 5 (support twist; the Screamer introduces support on floor 4) |
| Variant | Frenzied: buff also heals zombies 10% |
| On defeat | Drops the phone; picking it up "posts" for a small coin bonus |
| Bestiary line | "Smash that like button. Please. Smash it." |

#### 10.4.2 Pizza Delivery Zombie

| Field | Spec |
| --- | --- |
| Pitch | A delivery driver who still delivers, at speed, in a boomerang arc |
| Role | Shooter (first curved-projectile enemy) |
| Question | Can you read a curving shot on the way out and on the way back? |
| Movement | Walker; strafes at mid range |
| Attack | Throws a pizza box that curves out and returns (0.6 s wind-up with the box held high). Two boxes in flight at most |
| Counter | Shoot a box mid-air to drop a health slice; close the distance during the throw |
| Look and sound | Insulated bag, cap, box in hand; "pizza!" grunt on throw |
| First floor | 2 (introduces the shooter role) |
| Variant | Frenzied: throws two boxes that cross paths |
| On defeat | 20% chance to drop a full pizza (large heal); ties to the pizza place |
| Bestiary line | "Thirty minutes or less, or it's free. It's never free." |

#### 10.4.3 The Exterminator

| Field | Spec |
| --- | --- |
| Pitch | A pest-control zombie with a flamethrower and a very flammable backpack |
| Role | Tank with a rear weak point |
| Question | Can you get behind it? |
| Movement | Slow walker; turns slowly to track you |
| Attack | Flame cone in front, 1.5 s spray after a 0.7 s pilot-light flicker telegraph; leaves short-lived fire on the floor |
| Counter | Hit the backpack tank: it explodes after 1 s, damaging and igniting nearby zombies. Front armour shrugs off most shots |
| Look and sound | Hazmat suit, big tank on the back (readable from top-down); hiss and click telegraph |
| First floor | 6, as the floor elite (the Armored Zombie introduces tanks on floor 5) |
| Variant | Frenzied: turns faster |
| On defeat | Can ignite fuel barrels; water barrels put its floor fire out |
| Bestiary line | "Guaranteed to remove all pests. All of them." |

#### 10.4.4 The Mime

| Field | Spec |
| --- | --- |
| Pitch | A silent zombie that moves only when you aren't looking at it |
| Role | Skill check and ambusher |
| Question | Can you keep track of where you are aiming? |
| Movement | Freezes while inside your aim cone; dashes toward you when outside it |
| Attack | Builds an invisible wall (shimmer telegraph, 0.6 s) that blocks player bullets for 3 s; melee slap at close range |
| Counter | Keep it in your aim while handling others; shoot around its walls. With keyboard-only controls, the aim cone is the facing direction |
| Look and sound | White face paint, striped shirt, beret; total silence is its tell, plus a faint shimmer |
| First floor | 6 (skill-check introduction) |
| Variant | Frenzied: two mimes that freeze in turn |
| Family | Circus family with Clown and Clown Car |
| Bestiary line | "..." |

#### 10.4.5 Clown Car

| Field | Spec |
| --- | --- |
| Pitch | A tiny car that holds far too many clowns and never stops coming back |
| Role | Summoner and roaming hunter (elite) |
| Question | Can you deal with the source instead of the stream? |
| Movement | Drives a loop around the map; leaves and re-enters from the edges |
| Attack | Honk (audible before it is on screen) then a 1 s stop that unloads 3 clowns; rams in a straight line with skid marks shown 0.8 s ahead |
| Counter | Blow it up with a fuel barrel or sustained fire while it is stopped; cap of 6 clowns alive at once |
| Look and sound | Clown art on a small car; horn as the spawn warning |
| First floor | Elite from floor 4 (introduces the Clown); regular in the endless loop |
| On defeat | Drops a box of clown noses (coins) |
| Bestiary line | "Seats two. Carries nineteen." |

#### 10.4.6 Your Last Killer (the Rival)

| Field | Spec |
| --- | --- |
| Pitch | Whatever killed you last run comes back, with a name and a grudge |
| Role | Hunter (recurring rival); a modifier on any existing enemy |
| Question | Can you settle the score? |
| Rules | Next run, the killer type spawns once as a named version ("Gary from Accounting") with a scar, a one-line taunt, +50% health and one upgrade. Killing it gives a bounty; dying to it again levels it up (max 3) |
| Hook to NPCs | The Assassin sells the contract and marks the Rival on the map |
| Telegraph | Name plate and a radio-static sting when it enters a room |
| First floor | Any, from run 2 |
| Legal note | Keep it this light; see the Nemesis patent note in section 7.3 |
| Bestiary line | "He remembers. He kept your hat." |

### 10.5 Boss phase plans

Each boss already has four damage-state frames (0 to 3). Use them as phase markers: frame 0 for phase 1, frame 1 at the 65% gate, frame 2 at the 30% gate, frame 3 for the defeat pose. Add one new idea per phase (section 6.3). Biome assignment follows 10.4.0: Biome 1 picks the Mother-in-Law or Cheeseburger, Biome 2 the Bush Boss or Bigfoot, and Biome 3 ends with the Raptor; the endless loop rotates all five.

| Boss | Personality | Phase 1 | Phase 2 | Phase 3 | After the fight |
| --- | --- | --- | --- | --- | --- |
| Zombie Mother-in-Law | Wants to criticise you | Rolling-pin swings; nagging aura buffs nearby zombies | Throws casserole dishes (lob, floor markers) | Furious rolling-pin charge across the arena | Drops a rare passive card |
| Cheeseburger | Wants to be eaten | Top bun acts as a shield; shoot it off | Cheese drips as creep; patty exposed as weak point | Grease fire spreads; pickles fired as spread shots | Drops a full-heal "meal" |
| Bush Boss | Wants the forest to burn | Spreads fire to fern bushes | Fire wave rings outward | Heart exposed; douse it with a water barrel to open a damage window | Drops amber |
| Bigfoot | Wants to stay hidden | Stalks off-screen, throws logs (shadow marker) | Charges between cover | Rage: full-arena charges; explosives stagger him | Drops fossilised bone |
| Raptor | Wants to hunt you as a pack | Charges from the ferns (rustle telegraph) | Calls 2 small raptors to flank | Pack and boss attack together | Drops amber and fossils for the Archaeologist |

### 10.6 Asset cleanup checklist

- [ ] Fix typos: "Suartermaster", "Druated", "Blohete", "Barreles", "Silhouttes", "Bottom-down", "Muted Eairtte"
- [ ] Correct titles: silhouette sheet footer says "Jungle Shooter"; NPC sheet 03 header says "Asset Treatment Sheet 02"
- [ ] Replace the Raptor's top-view icon (currently a gun)
- [ ] Match NPC portraits in band 02 to the full-body designs in band 01 (Nurse and Merchant faces differ)
- [ ] Recolour tougher variants to the static outline; keep red for telegraphs and enemy attacks only (10.1)
- [ ] Recolour the SMG flechette's red trail to the player's yellow and white (10.1)
- [ ] Rename "Druated" to a name that says what it does (for example, Bloater) and "Blohete" to Machete Zombie
- [ ] Give Female Zombie a distinct Screamer silhouette (open mouth, raised arms)
- [ ] Draw sprites for the six new enemies in 10.4, plus a car for the Clown Car
- [ ] Check each enemy silhouette at phone size against the others (section 9.3)

### 10.7 Machine-readable additions

```yaml
dead_frequency_roster:
  colour_rules:
    red: telegraphs_and_enemy_attacks_only
    player_projectiles: yellow_and_white_no_red
    variant_marker: static_outline_cyan_or_green
  modifier_layer: {name: Frenzied, speed: 1.25, extra_drops: true, chance_scales_with: depth}
  endless_loop: {corruption_rules_per_repeat: 1}
  schedule:
    floor_1: {new: [walking_dead, squirrel, dog]}
    floor_2: {new: [pizza_delivery], twist: [strong_zombie], elite: office_worker_heavy, boss_pool: [mother_in_law, cheeseburger]}
    floor_3: {new: [bloated_zombie], twist: [machete_zombie]}
    floor_4: {new: [screamer], twist: [pumpkin_head, frenzied_layer], elite: clown_car, boss_pool: [bush, bigfoot]}
    floor_5: {new: [armored_zombie], twist: [influencer]}
    floor_6: {new: [mime], twist: [riot_shield_zombie], elite: exterminator, boss_pool: [raptor]}
    endless: {new: [rival, phantom, dracula], bosses: rotate_all}
  roles:
    fodder: [walking_dead, squirrel]
    rusher: [dog, strong_zombie, machete_zombie, office_worker_heavy]
    shooter: [pizza_delivery]
    zoner: [bloated_zombie, pumpkin_head]
    support: [screamer, influencer]
    tank: [armored_zombie, riot_shield_zombie, exterminator]
    skill_check: [mime]
    summoner: [clown_car]
    trickster: [clown]
    teleporter: [dracula]
    hunter: [rival, phantom]
  new_enemies:
    - {name: influencer, role: support, first_floor: 5, weak_point: phone}
    - {name: pizza_delivery, role: shooter, first_floor: 2, pattern: boomerang}
    - {name: exterminator, role: tank, first_floor: 6, slot: elite, weak_point: rear_tank}
    - {name: mime, role: skill_check, first_floor: 6, rule: freezes_in_aim_cone, keyboard_fallback: facing_direction}
    - {name: clown_car, role: summoner_hunter, first_floor: 4, slot: elite, clown_cap: 6}
    - {name: rival, role: hunter_modifier, from_run: 2, max_level: 3}
  boss_frames_to_phases: {frame_0: phase_1, frame_1: gate_65, frame_2: gate_30, frame_3: defeat}
  environment: {fuel_barrel: ignites, water_barrel: extinguishes, tripwire: hurts_zombies, cover: destructible}
  npc_hooks: {assassin: rival_contract, drunk_sailor: hostile_bottle_lobs, phantom: stall_hunter, archaeologist: buys_boss_fossils_and_amber}
```

## Sources

Key design sources (all others are linked inline):

- [Game Developer: Enemy Attacks and Telegraphing](https://gamedeveloper.com/design/enemy-attacks-and-telegraphing)
- [Game Developer: Anatomy of an Enemy Attack in Dark Souls 3](https://www.gamedeveloper.com/game-platforms/anatomy-of-an-enemy-attack-in-dark-souls-3)
- [Game Developer: Designing for Difficulty, Readability in ARPGs](https://www.gamedeveloper.com/game-platforms/designing-for-difficulty-readability-in-arpgs)
- [Gameranx: Dave Crooks interview (Enter the Gungeon)](https://gameranx.com/features/id/48447/article/enter-the-gungeon-interview-with-dodge-rolls-dave-crooks-the-past-present-and-future/)
- [Game Developer: Q&A, the guns and dungeons of Enter the Gungeon](https://gamedeveloper.com/design/q-a-the-guns-and-dungeons-of-i-enter-the-gungeon-i-)
- [Enter the Gungeon wiki: Curse and Jammed](https://enterthegungeon.wiki.gg/wiki/Curse)
- [Isaac Rebirth wiki: Champions](https://bindingofisaacrebirth.wiki.gg/wiki/champions) and [Bosses](https://bindingofisaacrebirth.wiki.gg/wiki/Bosses)
- [Game Rant: Massive Monster on art style and replayability](https://gamerant.com/cult-of-the-lamb-interview-massive-monster-genres-art-style-replayability/)
- [Inverse: Cult of the Lamb concept art interview](https://www.inverse.com/gaming/cult-of-the-lamb-concept-art-interview-massive-monster/amp)
- [Game Rant: Voidigo developer interview](https://gamerant.com/voidigo-developer-art-rogue-like-interview/)
- [Brotato wiki: Enemies](https://brotato.wiki.spellsandguns.com/Enemies) and [Elite waves](https://brotato.wiki.spellsandguns.com/Elite_Wave)
- [Hotline Miami wiki: Russian Military](https://hotlinemiami.fandom.com/wiki/Russian_Military) and [Dodger](https://hotlinemiami.fandom.com/wiki/Dodger)
- [GameRevolution: Dead Space necromorph design](https://www.gamerevolution.com/originals/443251-dead-space-creative-director-necromorph-design)
- [Giant Bomb: Metal Gear Solid V](https://giantbomb.com/wiki/Games/Metal_Gear_Solid_V_The_Phantom_Pain)
- [GameSpot: Nemesis system origins](https://www.gamespot.com/articles/shadow-of-mordor-s-nemesis-system-was-inspired-by-/1100-6423740/) and [GamesRadar: Nemesis patent](https://www.gamesradar.com/au/middle-earth-shadow-of-mordors-nemesis-system-was-patented-by-warner-bros)
- [Kotaku: Hades level design](https://kotaku.com/hades-level-design-is-less-random-than-it-seems-1845254545)
- [PlayStation Blog: Returnal's Hyperion fight](https://blog.playstation.com/?p=349605)
- [MCV: Nintendo's four-step level design](https://www.mcvuk.com/development/video-nintendos-level-design-secrets-in-four-steps)
