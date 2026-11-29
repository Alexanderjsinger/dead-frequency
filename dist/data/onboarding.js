// Dead Frequency: the first-session ladder.
// When a brand-new profile first meets each player-facing system, and the one line that teaches it.
// The contract and the scorecard live in docs/FIRST_SESSION.md. tools/first-session-check.mjs validates this file in CI.
//
// Starting proposal (2026-11-28). The owner tunes it from playtests. Change it in the same PR as the feature it describes.
//
// when (the earliest slot a fresh profile can meet the system):
//   'start'           the first run, before wave 1
//   'run1.wave:N'     during wave N of the first run
//   'run1.break:N'    in the break after wave N of the first run (outpost, route map)
//   'firstDeath'      the first death screen
//   'run:N'           the start of the Nth run (title screen and bunker), N >= 2
//   'cycle:N'         the first time a run reaches cycle N
// trigger: the moment of need inside that slot (a sim event name). The prompt shows then, once, never earlier.
// kind:
//   core    move and fire. Taught at start, exempt from budgets.
//   verb    a new input the player must press
//   screen  a new screen or menu, or a new section on the title screen
//   tab     a new tab inside the bunker
//   hud     a new HUD element
//   system  a new rule the player must understand (elites, cards found in a run, bands)
// status: 'live' = in the build today; 'planned' = arrives with its roadmap phase.
// Live systems that a fresh profile sees too early are integration debt until the reveal is wired (Phase 1b).

globalThis.DFOnboarding = {
  version: 1,

  budgets: {
    perSlot: { verb: 1, screen: 1, tab: 1, hud: 2, system: 1 },
    hudAtStart: 5,             // HUD elements visible in wave 1 of a fresh profile, including core ones
    wordsPerPrompt: 12,        // one teach line
    wordsPerScreen: 40,        // any screen a fresh profile sees for the first time
    titleToControlInputs: 2,   // presses from first page load to moving the operator
    firstKillSeconds: 20,      // from gaining control to the first kill, playing normally
    deathToRetryInputs: 3      // presses from the death screen to moving again
  },

  ladder: [
    { id:'starter-mack', kind:'system', when:'start', teach:'Recommended for a first run', status:'live' },
    { id:'bunker-growth', kind:'tab', when:'run:2', teach:'Spend level points to train this operator', status:'live' },
    { id:'signature-weapon', kind:'system', when:'run:3', trigger:'weaponNode', teach:'Learn a weapon node to equip your signature', status:'live' },
    { id: 'move',           kind: 'core',   when: 'start',          teach: 'Move with WASD or the left stick',                   phase: 'shipped', status: 'live' },
    { id: 'fire',           kind: 'core',   when: 'start',          teach: 'Hold Space or the right stick to fire',             phase: 'shipped', status: 'live' },
    { id: 'hud-health',     kind: 'hud',    when: 'start',          teach: null,                                                 phase: 'shipped', status: 'live' },
    { id: 'hud-ammo',       kind: 'hud',    when: 'start',          teach: null,                                                 phase: 'shipped', status: 'live' },
    { id: 'hud-wave',       kind: 'hud',    when: 'start',          teach: null,                                                 phase: 'shipped', status: 'live' },

    { id: 'reload',         kind: 'verb',   when: 'run1.wave:1',    trigger: 'magEmpty',        teach: 'Press R to reload',                       phase: 'shipped', status: 'live' },
    { id: 'outpost',        kind: 'screen', when: 'run1.break:1',   teach: 'Spend credits here before the next wave',            phase: 'shipped', status: 'live' },
    { id: 'hud-credits',    kind: 'hud',    when: 'run1.break:1',   teach: null,                                                 phase: 'shipped', status: 'live' },
    { id: 'dodge',          kind: 'verb',   when: 'run1.wave:2',    trigger: 'firstTelegraph',  teach: 'Press Shift to dodge through an attack',  phase: 'shipped', status: 'live' },
    { id: 'route-map',      kind: 'screen', when: 'run1.break:2',   teach: 'Pick the next route. Each shows its reward and risk', phase: '8',     status: 'live' },
    { id: 'melee',          kind: 'verb',   when: 'run1.wave:3',    trigger: 'enemyClose',      teach: 'Press V to strike up close',              phase: '14',      status: 'live' },
    { id: 'barrel',         kind: 'verb',   when: 'run1.wave:4',    trigger: 'nearBarrel',      teach: 'Press F near a barrel to use it',         phase: 'shipped', status: 'live' },
    { id: 'hud-combo',      kind: 'hud',    when: 'run1.wave:4',    trigger: 'chain5',          teach: 'Chain kills to raise the multiplier',     phase: '15',      status: 'live' },
    { id: 'hud-boss',       kind: 'hud',    when: 'run1.wave:5',    teach: null,                                                 phase: 'shipped', status: 'live' },
    { id: 'weapon-swap',    kind: 'verb',   when: 'run1.wave:6',    trigger: 'secondWeapon',    teach: 'Press 1, 2 or 3 to swap guns',            phase: 'shipped', status: 'live' },
    { id: 'throwable',      kind: 'verb',   when: 'run1.wave:7',    trigger: 'firstThrowable',  teach: 'Press G to throw, E to pick which',       phase: 'shipped', status: 'live' },
    { id: 'elites',         kind: 'system', when: 'run1.wave:8',    trigger: 'firstElite',      teach: 'Marked enemies carry an extra power. Read the icon', phase: '5', status: 'live' },
    { id: 'overload',       kind: 'verb',   when: 'run1.wave:9',    trigger: 'comboPeak',       teach: 'Press T when the Overload meter is full',   phase: '15',      status: 'live' },
    { id: 'items',          kind: 'verb',   when: 'run1.wave:10',   trigger: 'firstItem',       teach: 'Press Z, X or C to use an item',          phase: 'shipped', status: 'live' },

    { id: 'death-recap',    kind: 'screen', when: 'firstDeath',     teach: 'What got you, how deep you went, what you keep', phase: '2',     status: 'live' },

    { id: 'bunker-armory',  kind: 'tab',    when: 'firstDeath',          teach: 'Credits buy gear that stays between runs',           phase: '17',     status: 'live' },
    { id: 'card-found',     kind: 'system', when: 'run:2',          trigger: 'firstCard',       teach: 'Cards bend the rules. Equip one in the bunker', phase: '17b', status: 'live' },
    { id: 'broadcast-pick', kind: 'screen', when: 'run:3',          teach: 'Pick a broadcast: a new look for the run',           phase: 'shipped', status: 'live' },
    { id: 'bunker-vitals',  kind: 'tab',    when: 'run:3',          teach: 'Spend Cores on health and armor that stay',          phase: '17b',    status: 'live' },
    { id: 'airdrop',        kind: 'verb',   when: 'run:3',          trigger: 'firstAirdropOwned', teach: 'Press Q to buy an ammo drop', phase: '19',     status: 'live' },
    { id: 'artifact-loadout',     kind: 'screen', when: 'run:4',          teach: 'Equip up to three artifacts in your loadout',                 phase: 'shipped', status: 'live' },
    { id: 'bunker-loadout', kind: 'tab',    when: 'run:4',          trigger: 'secondGunOwned',  teach: 'Choose three guns to carry',             phase: '17',      status: 'live' },
    { id: 'bands',          kind: 'system', when: 'run1.break:2',          trigger: 'firstBand',       teach: 'Pick a band for this run', phase: '20',  status: 'live' },
    { id: 'contracts',      kind: 'screen', when: 'run:5',          teach: 'Contracts pay extra for a challenge',                phase: 'shipped', status: 'live' },
    { id: 'bunker-board',   kind: 'tab',    when: 'run:5',          teach: 'Your deepest runs',                                  phase: '17',     status: 'planned' },

    { id: 'distortions',    kind: 'screen', when: 'cycle:2',        teach: 'The signal loops. Pick a Distortion to go deeper',   phase: '13',     status: 'live' }
  ]
};
