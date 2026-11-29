'use strict';
// One screen of extra cover per biome, plus a second cluster used on scrolling maps.
(function () {
  const wall = (x, y, w, h) => [x, y, w, h];
  const biomes = {
    Jungle: [
      [wall(480, 80, 36, 200), wall(180, 300, 160, 34), wall(700, 420, 40, 150)],
      [wall(300, 140, 220, 32), wall(860, 200, 34, 220)]
    ],
    Harbor: [
      [wall(520, 60, 28, 240), wall(140, 360, 180, 30)],
      [wall(760, 300, 200, 28), wall(400, 480, 36, 100)]
    ],
    Hospital: [
      [wall(560, 40, 30, 280), wall(200, 250, 140, 28), wall(780, 400, 30, 160)],
      [wall(340, 120, 30, 180), wall(640, 360, 180, 28)]
    ],
    Tundra: [
      [wall(450, 160, 240, 30), wall(900, 80, 30, 200)],
      [wall(160, 420, 200, 28), wall(700, 200, 30, 180)]
    ],
    'Relay Yard': [
      [wall(500, 90, 28, 220), wall(250, 340, 160, 30), wall(820, 280, 28, 180)],
      [wall(380, 480, 220, 26)]
    ]
  };
  // Coordinates are in the 1120 × 640 arena. Side entries are kept clear of cover.
  const jungle = [
    {name:'Landing Clearing', start:[560,320], entries:[[280,56],[560,56],[840,56],[75,480],[1045,480]],
      cover:[wall(190,168,105,60),wall(822,398,114,68)]},
    {name:'Creek Crossing', start:[560,425], entries:[[280,56],[560,56],[840,56],[75,150],[1045,150]],
      creek:{from:134,to:986,halfWidth:42,slow:.72},
      cover:[wall(225,170,126,38),wall(785,425,126,48)]},
    {name:'Canopy Camp', footsteps:'leaves', start:[560,340], entries:[[220,55],[560,55],[880,55],[75,410],[1045,350],[575,579]],
      cover:[wall(270,230,155,50),wall(666,280,56,125),wall(786,142,148,44),wall(356,463,140,42)]},
    {name:'Broken Listen Post', footsteps:'leaves', start:[560,420], entries:[[210,55],[560,55],[910,55],[60,317],[1060,320],[845,581]],
      featured:[560,170],
      cover:[wall(320,230,48,174),wall(743,230,48,174),wall(444,256,74,41),wall(602,256,74,41)]},
    {name:'Burning Bush Clearing', start:[560,424], entries:[[210,66],[560,66],[910,66],[61,355],[1059,355],[920,571]],
      bossEntry:[560,66], chargeLane:{x:420,y:90,w:280,h:450},
      cover:[wall(186,167,128,63),wall(806,433,128,63)]}
  ];
  // Ordered entry groups preserve each wave’s intended attack directions.
  const entryGroups = [[3,2],[3,2],[3,3],[3,2,1],[3,2,1]];
  for (const [i,room] of jungle.entries()) {
    let cursor = 0;
    room.entryGroups = entryGroups[i].map(count=>room.entries.slice(cursor,cursor+=count));
  }
  const jungleRoom = wave => jungle[wave - 1];
  const creekCenter = x => 313 + Math.sin((x - 110) / 157) * 22;
  const visits = {
    merchant:{name:'Trading Post', start:[560,478], point:{x:560,y:273}, reach:76, action:'Trade',
      cover:[wall(424,194,272,53),wall(232,315,112,80),wall(773,308,116,95)]},
    treasure:{name:'Signal Cache', start:[560,309], point:{x:560,y:263}, reach:72, action:'Open cache',
      cover:[wall(514,215,92,40),wall(196,162,92,259),wall(832,162,92,259)]}
  };
  globalThis.DFRooms = {biomes, jungleRoom, creekCenter, visits};
})();
