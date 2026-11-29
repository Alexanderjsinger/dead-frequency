'use strict';

// Gains are linear. Clip boundaries are seconds into the owner-supplied recordings.
globalThis.DFAudio = {
  master:.8, maxVoices:24, fade:.035, attack:.004, panDistance:500, audibleDistance:1100,
  groups:{weapons:.8, threats:1, world:.75, rewards:.65, ambience:.4, music:.42},
  duck:{gain:.4, seconds:.24},
  samples:{
    shot:{url:'audio/shot.mp3',group:'weapons',gain:.52,duration:.48,max:5},
    casing:{url:'audio/casing.mp3',group:'world',gain:.35,max:3,cooldown:.09},
    reload:{url:'audio/reload.mp3',group:'weapons',gain:.65,max:2},
    launcher:{url:'audio/pass-one/launcher.mp3',group:'weapons',gain:.7,max:2},
    heavyShot:{url:'audio/pass-one/heavy-shot.mp3',group:'weapons',gain:1.1,duration:.7,max:3},
    rifle:{url:'audio/pass-one/rifle.mp3',group:'weapons',gain:.6,duration:.8,max:3},
    arrow:{url:'audio/pass-one/arrow.mp3',group:'weapons',gain:.6,max:3},
    revolverReload:{url:'audio/pass-one/revolver-reload.mp3',group:'weapons',gain:.65,offset:.45,max:2},
    revolverCock:{url:'audio/pass-one/revolver-cock.mp3',group:'weapons',gain:.65,offset:.8,duration:.35,max:2},
    minigun:{url:'audio/pass-one/minigun.mp3',group:'weapons',gain:.38,offset:.3,loopStart:.3,loopEnd:1.4,lease:.16,max:2},
    crate:{url:'audio/pass-one/crate.mp3',group:'world',gain:.7,max:2,cooldown:.05},
    water:{url:'audio/pass-one/water.mp3',group:'world',gain:.7,offset:.25,duration:1.5,max:2,cooldown:.08},
    fuel:{url:'audio/pass-one/fuel.mp3',group:'world',gain:.23,duration:1.4,max:2,cooldown:.08},
    grenade:{url:'audio/pass-one/grenade.mp3',group:'world',gain:.65,duration:1.2,max:2,cooldown:.06},
    heavyBlast:{url:'audio/pass-one/heavy-blast.mp3',group:'world',gain:.75,duration:1.5,max:2,cooldown:.08}
  },
  weapons:{
    'Service pistol':{shot:'shot',reload:'reload',casing:true},
    'Rivet SMG':{shot:'shot',gain:.6,duration:.22,reload:'reload',casing:true},
    'Widow revolver':{shot:'heavyShot',rate:1.08,reload:'revolverReload',reloadCasing:true,equip:'revolverCock'},
    'Breach shotgun':{shot:'heavyShot',rate:.8,reload:'reload',casing:true},
    'Saltline auto-shotgun':{shot:'heavyShot',gain:.8,rate:.88,duration:.35,reload:'reload',casing:true},
    'Scout rifle':{shot:'rifle',reload:'reload',casing:true},
    'Hymn rail':{shot:'rifle',gain:.8,reload:'reload'},
    'Quill crossbow':{shot:'arrow',reload:'reload'},
    'Grenade launcher':{shot:'launcher',reload:'reload'},
    'Bazooka':{shot:'launcher',gain:.85,reload:'reload'},
    'Cat bomb catapult':{shot:'launcher',gain:.7,reload:'reload'},
    'Litany minigun':{shot:'minigun',reload:'reload',casing:true}
  },
  fallback:{shot:'shot',reload:'reload',casing:true},
  casingDelay:.2, reloadCasingDelay:.05, reloadCasingLength:.25,
  eventLimit:48, eventAge:.7
};
