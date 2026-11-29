'use strict';

// Stable game IDs: Trainer 0, Hood 1, Toast 2, Big Mac 3.
const operatorTrees = {
  "0": {
    "name": "Trainer",
    "role": "The coach",
    "slot": "primary",
    "branches": {
      "ability": {
        "title": "Timeout",
        "nodes": [
          {
            "id": "quick-whistle",
            "name": "Quick whistle",
            "detail": "dodging lets out a whistle that staggers enemies within 80 px for 0.5 s"
          },
          {
            "id": "huddle",
            "name": "Huddle",
            "detail": "+15% Overload meter gain while the combo is tier 3 or higher"
          },
          {
            "id": "long-timeout",
            "name": "Long timeout",
            "detail": "Dead air lasts 4.5 s"
          },
          {
            "id": "sudden-death",
            "name": "Sudden death",
            "detail": "during Dead air, melee does triple damage to stunned enemies and every kill refunds 1 s of dodge cooldown"
          }
        ]
      },
      "equipment": {
        "title": "Kit bag",
        "nodes": [
          {
            "id": "ball-bucket",
            "name": "Ball bucket",
            "detail": "start each run with 2 extra Bricks"
          },
          {
            "id": "scouting-report",
            "name": "Scouting report",
            "detail": "elite icons show from twice as far, and elites take +15% damage from you"
          },
          {
            "id": "clipboard",
            "name": "Clipboard",
            "detail": "the Outpost Armory shows one extra item"
          },
          {
            "id": "game-plan",
            "name": "Game plan",
            "detail": "the first band pick in each biome offers 4 choices instead of 3"
          }
        ]
      },
      "weapon": {
        "title": "Fastball Cannon",
        "nodes": [
          {
            "id": "unlock",
            "name": "Fastball Cannon",
            "detail": "a pitching machine. Heavy balls (40 damage, one every 0.45 s) ricochet once and stagger"
          },
          {
            "id": "curveball",
            "name": "Curveball",
            "detail": "ricochets twice, and each ricochet turns toward the nearest enemy"
          },
          {
            "id": "heater",
            "name": "Heater",
            "detail": "balls that hit a staggered enemy do double damage"
          },
          {
            "id": "perfect-game",
            "name": "Perfect game",
            "detail": "every 10th ball is a heater that pierces everything in a line"
          }
        ]
      }
    }
  },
  "1": {
    "name": "Hood",
    "role": "The ghost",
    "slot": "sidearm",
    "branches": {
      "ability": {
        "title": "Static",
        "nodes": [
          {
            "id": "slip",
            "name": "Slip",
            "detail": "dodge goes 20% farther and passes through enemies"
          },
          {
            "id": "charged-step",
            "name": "Charged step",
            "detail": "each dodge adds 3 Overload meter"
          },
          {
            "id": "long-feedback",
            "name": "Long feedback",
            "detail": "Feedback lasts 10 s and chains to one more target"
          },
          {
            "id": "ground-loop",
            "name": "Ground loop",
            "detail": "dodging during Feedback releases a lightning pulse around you (radius 90 px)"
          }
        ]
      },
      "equipment": {
        "title": "Pockets",
        "nodes": [
          {
            "id": "drawstring",
            "name": "Drawstring",
            "detail": "start each run with 1 Stink bomb. Enemies in the cloud lose track of you"
          },
          {
            "id": "soft-soles",
            "name": "Soft soles",
            "detail": "your shots make 30% less noise"
          },
          {
            "id": "pickpocket",
            "name": "Pickpocket",
            "detail": "melee kills drop 2 extra credits"
          },
          {
            "id": "hood-up",
            "name": "Hood up",
            "detail": "stand still for 1 s and you are unseen until you fire. Your first shot from hiding does triple damage"
          }
        ]
      },
      "weapon": {
        "title": "Static Sling",
        "nodes": [
          {
            "id": "unlock",
            "name": "Static Sling",
            "detail": "a slingshot with infinite ammo that replaces the Service pistol. Charged pellets jump to one more enemy at 50% damage"
          },
          {
            "id": "overcharge",
            "name": "Overcharge",
            "detail": "hold fire to charge. A full charge pierces 2"
          },
          {
            "id": "grounded",
            "name": "Grounded",
            "detail": "enemies hit by a jump are stunned for 0.3 s"
          },
          {
            "id": "storm-cell",
            "name": "Storm cell",
            "detail": "every 6th pellet jumps to 4 enemies"
          }
        ]
      }
    }
  },
  "3": {
    "name": "Big Mac",
    "role": "The closer",
    "slot": "heavy",
    "branches": {
      "ability": {
        "title": "Overtime",
        "nodes": [
          {
            "id": "thick-skin",
            "name": "Thick skin",
            "detail": "close attacks do 15% less damage to you"
          },
          {
            "id": "pep-talk",
            "name": "Pep talk",
            "detail": "below 30% health, the Overload meter fills 50% faster"
          },
          {
            "id": "long-shift",
            "name": "Long shift",
            "detail": "Last stand lasts 10 s and ends by healing 20 HP"
          },
          {
            "id": "clock-out",
            "name": "Clock out",
            "detail": "Last stand ends in a shockwave that knocks back everything within 140 px and deals the damage you blocked (capped at 200)"
          }
        ]
      },
      "equipment": {
        "title": "Briefcase",
        "nodes": [
          {
            "id": "lunch-break",
            "name": "Lunch break",
            "detail": "medkits heal 50% more"
          },
          {
            "id": "company-card",
            "name": "Company card",
            "detail": "10% off in the Outpost Armory"
          },
          {
            "id": "pressed-suit",
            "name": "Pressed suit",
            "detail": "start each run with armor equal to 15% of max health"
          },
          {
            "id": "commission",
            "name": "Commission",
            "detail": "every 25th kill in a run banks 10 credits on the spot, so they're kept even if you die"
          }
        ]
      },
      "weapon": {
        "title": "The Closer",
        "nodes": [
          {
            "id": "unlock",
            "name": "The Closer",
            "detail": "a double-barrel with huge knockback. Enemies knocked into walls take splash damage"
          },
          {
            "id": "upsell",
            "name": "Upsell",
            "detail": "the second barrel fires a slug that pierces"
          },
          {
            "id": "hard-sell",
            "name": "Hard sell",
            "detail": "enemies knocked into other enemies stagger both"
          },
          {
            "id": "deal-closed",
            "name": "Deal closed",
            "detail": "killing an elite with The Closer drops an ammo pack and resets your reload"
          }
        ]
      }
    }
  },
  "2": {
    "name": "Toast",
    "role": "Good dog",
    "slot": "primary",
    "branches": {
      "ability": {
        "title": "Instincts",
        "nodes": [
          {
            "id": "zoomies",
            "name": "Zoomies",
            "detail": "+10% move speed while a combo is active"
          },
          {
            "id": "pack-sense",
            "name": "Pack sense",
            "detail": "melee kills add triple Overload meter (instead of double)"
          },
          {
            "id": "long-night",
            "name": "Long night",
            "detail": "Blackout lasts 8 s"
          },
          {
            "id": "pounce",
            "name": "Pounce",
            "detail": "during Blackout, melee lunges up to 120 px to the nearest enemy"
          }
        ]
      },
      "equipment": {
        "title": "Collar",
        "nodes": [
          {
            "id": "fetch",
            "name": "Fetch",
            "detail": "pickups within 150 px fly to you"
          },
          {
            "id": "thick-coat",
            "name": "Thick coat",
            "detail": "+5% max health"
          },
          {
            "id": "nose",
            "name": "Nose",
            "detail": "\"?\" route nodes show a paw print if they are safe, and mimic caches growl as you approach"
          },
          {
            "id": "last-bark",
            "name": "Last bark",
            "detail": "once per biome, when downed, get back up at 50% health with a howl that scatters nearby enemies (if the Resurrection artifact also applies, it gives armor instead)"
          }
        ]
      },
      "weapon": {
        "title": "Bone Boomerang",
        "nodes": [
          {
            "id": "unlock",
            "name": "Bone Boomerang",
            "detail": "a thrown bone that arcs out and returns. It pierces and never runs out of ammo, and you can't throw again until you catch it"
          },
          {
            "id": "big-bone",
            "name": "Big bone",
            "detail": "30% larger and more damage"
          },
          {
            "id": "rebound",
            "name": "Rebound",
            "detail": "the bone bounces off one wall on the way back"
          },
          {
            "id": "two-bones",
            "name": "Two bones",
            "detail": "throw two in a V"
          }
        ]
      }
    }
  }
};

const operatorXP = [0,100,260,500,850,1300,1900,3400,5600,8200,11200,14500,18000];
const signatureGuns = {
  'Fastball Cannon': {slot:'primary', style:'fastball', extraMag:-4, delay:.45/.19, damage:40/26, range:610, speed:560, color:'#f4ce95'},
  'Static Sling': {slot:'sidearm', style:'sling', unlimited:true, extraMag:0, delay:1.5, damage:.94, range:520, speed:650, color:'#8ce1ff'},
  'The Closer': {slot:'heavy', style:'closer', extraMag:-10, delay:2.4, damage:.6, range:370, spread:[-.17,-.085,0,.085,.17], color:'#ffd890'},
  'Bone Boomerang': {slot:'primary', style:'bone', unlimited:true, extraMag:-11, delay:1, damage:1.1, range:270, speed:570, color:'#f6e2bb'}
};
const treeTuning = {
  whistleRadius:80, whistleStun:.5, huddle:1.15, timeout:4.5, dodgeRefund:1, eliteDamage:1.15,
  slip:1.2, chargedStep:3, feedback:10, pulseRadius:90, pulseDamage:24, noise:.7, stealthTime:1,
  closeReduction:.85, pepHealth:.3, pepGain:1.5, lastStand:10, shiftHeal:20, shockRadius:140, shockCap:200,
  medkit:1.5, discount:.9, suit:.15, commissionKills:25, commission:10,
  zoom:1.1, blackout:8, pounce:120, fetch:150, coat:1.05, barkHealth:.5, barkArmor:25,
  bounceStun:.35, ballPeriod:10, chargeTime:.65, jumpRange:170, jumpDamage:.5, grounded:.3,
  stormPeriod:6, shove:56, crashRadius:58, crashDamage:20, boneSize:1.3, boneDamage:1.15, boneAngle:.26
};
globalThis.DFCharacters = {roster:operatorTrees,xp:operatorXP,guns:signatureGuns,tuning:treeTuning};
