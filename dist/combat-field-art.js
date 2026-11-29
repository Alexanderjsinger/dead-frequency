'use strict';

const fieldArtRegions = new Set(['Jungle', 'Harbor', 'Hospital', 'Tundra', 'Laboratory', 'Midnight Pizza', 'Rail Depot']);

function usesFieldArt(){
  return !run?.visit && fieldArtRegions.has(run?.region?.name);
}

const fieldGunLengths={'Service pistol':19,'Rivet SMG':27,'Breach shotgun':42};
const fieldPowerShapes={
 frenzy:[[-1,-20],[14,-20],[5,-4],[17,-5],[-8,22],[-3,4],[-15,5]],
 haste:[[-19,-13],[-9,-16],[0,-3],[11,-9],[20,1],[18,10],[0,14],[-15,9],[-9,3]],
 shield:[[-16,-15],[0,-20],[16,-15],[15,3],[10,13],[0,21],[-10,13],[-15,3]]
};
function fillFieldShape(points,fill,edge,width=3,surface=ctx){
  surface.beginPath();points.forEach(([x,y],i)=>i?surface.lineTo(x,y):surface.moveTo(x,y));surface.closePath();
  surface.fillStyle=fill;surface.fill();if(edge){surface.strokeStyle=edge;surface.lineWidth=width;surface.stroke();}
}
function drawFieldPower(type,x,y,scale=1){
  ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);ctx.lineJoin='round';
  const points=fieldPowerShapes[type];fillFieldShape(points,'#182528','#102526',10);fillFieldShape(points,powers[type].color,'#f6f1cf',3);
  if(type==='shield')fillFieldShape([[0,-13],[10,-10],[9,3],[0,14]],'#7962ac');
  if(type==='haste'){line(-13,6,14,8,'#194c48',3);line(-20,-5,-12,-5,'#edffe6',3);}
  ctx.restore();
}
function drawFieldWeapon(name,x,y,pump=0,surface=ctx){
  const poly=(points,fill,outline)=>fillFieldShape(points,fill,outline,3,surface);
  const grip=(x,y,r)=>{surface.fillStyle="#c89167";surface.beginPath();surface.arc(x,y,r,0,TAU);surface.fill();};
  surface.save();surface.translate(x,y);
  const shotgun=name==='Breach shotgun',smg=name==='Rivet SMG';
  if(shotgun){
    poly([[-9,1],[0,-4],[15,-4],[15,4],[2,7],[-8,13]],'#a26e43','#28272a');
    block(surface,8,-5,34,7,'#728086','#dce2d6','#27363a',2);
    block(surface,13-pump,2,17,7,'#bd8452','#f1b67a','#714b36',2);
    surface.fillStyle="#654634";for(let i=0;i<3;i++)surface.fillRect(16+i*4-pump,4,2,4);
  }else if(smg){
    poly([[-6,-3],[18,-3],[20,4],[9,6],[13,17],[5,18],[1,7],[-6,8]],'#627676','#172a2f');
    block(surface,16,-3,11,6,'#84a6a3','#cfdfca','#263a40',2);
    block(surface,-9,-5,6,8,'#b29454','#e6cd88','#594c36',2);
  }else{
    poly([[-3,-3],[17,-3],[17,3],[5,4],[2,13],[-5,12]],'#52646c','#192428');
    block(surface,-3,-6,22,7,'#87979d','#e6e9d4','#3f5157',2);
  }
  grip(-1,7,4);if(smg||shotgun)grip(shotgun?18-pump:12,8,3.6);
  surface.restore();
}
function drawJungleDrum(barrel){
  const water=barrel.kind==='water';ctx.save();ctx.translate(barrel.x,barrel.y);
  block(ctx,-16,-19,32,34,water?'#397a93':'#aa6934',water?'#a0dbe0':'#efb56d','#273437',4);
  for(const y of [-13,9])block(ctx,-17,y,34,4,'#464e4b','#a2a99a','#253133',1);
  if(water){
    fillFieldShape([[0,-10],[7,0],[5,6],[0,8],[-6,5],[-7,0]],'#cef4ef');
    block(ctx,14,2,9,5,'#9bb8b7','#e0e4cc','#4b6465',1);ctx.fillStyle='#bcd7d0';ctx.fillRect(20,4,4,7);
  }else{
    ctx.fillStyle='#efc661';ctx.fillRect(-15,-5,30,10);
    for(const x of [-12,-2,8])fillFieldShape([[x,-5],[x+5,-5],[x,5],[x-5,5]],'#3e3e32');
    block(ctx,6,-23,7,4,'#79553d','#d9b073','#383633',1);
  }
  ctx.restore();
}
function drawJungleWire(w){
  const half=fieldRules.wireHalfWidth,sprung=w.sprungUntil>run.elapsed;
  line(w.x-half,w.y,w.x+half,w.y,'#332c21',6);
  line(w.x-half,w.y-1,w.x+half,w.y-1,sprung?'#fff4bd':'#d8c47e',3);
  for(let i=-half+7;i<half;i+=14){
    const x=w.x+i,y=w.y;fillFieldShape([[x-4,y+4],[x+2,y-(sprung?19:6)],[x+4,y+4]],sprung?'#fff2c4':'#9aada6','#394842',2);
  }
  for(const side of [-1,1]){
    const x=w.x+side*half;block(ctx,x-5,w.y-9,10,21,'#8b7154','#daa86a','#483f35',2);
    ctx.fillStyle='#efc661';ctx.fillRect(x-5,w.y-6,10,4);
  }
}

function drawFieldPowerTimers(op){
  const active = Object.entries(op.powers || {}).filter(([type,time])=>fieldPowerShapes[type] && time>0);
  active.forEach(([type,time],i)=>{
    const x=(i-(active.length-1)/2)*28;
    dot(x,-37,14,'#182526');
    drawFieldPower(type,x,-37,.43);
    ctx.beginPath();
    ctx.lineWidth=3;
    ctx.strokeStyle=powers[type].color;
    ctx.arc(x,-37,13,-Math.PI/2,-Math.PI/2+TAU*Math.min(1,time/powers[type].duration));
    ctx.stroke();
  });
}

// The same hazard stripe and water drop identify the contents in both regions.
function drawHarborDrum(barrel){
  const water=barrel.kind==='water';
  ctx.save();
  ctx.translate(barrel.x,barrel.y);
  ctx.lineJoin='round';
  block(ctx,-18,10,36,6,'#454e51','#83918f','#233236',2);
  if(water){
    // A squat deck tank in a galvanized frame, with a gooseneck tap.
    block(ctx,-16,-17,31,30,'#317e98','#a4d9df','#244659',4);
    for(const x of [-16,11])block(ctx,x,-17,5,32,'#79989c','#c7d5c9','#364d53',2);
    block(ctx,-17,-20,34,5,'#7e9da0','#d6e1d5','#405556',2);
    block(ctx,-6,-24,10,4,'#53727b','#b1cac4','#37505d',1);
    fillFieldShape([[0,-12],[6,-3],[6,2],[2,6],[-3,6],[-7,2],[-6,-3]],'#dafff6');
    line(13,2,22,2,'#d2d8b8',5);
    line(22,1,22,9,'#d2d8b8',5);
  }else{
    // A marine fuel drum with rolled rims, a lifting eye and worn hazard tape.
    block(ctx,-15,-18,30,32,'#9d5737','#d78c52','#50372f',4);
    for(const y of [-17,9])block(ctx,-17,y,34,5,'#637174','#b4c1b7','#334246',2);
    ctx.fillStyle='#f6bd50';
    ctx.fillRect(-14,-7,28,12);
    for(const x of [-12,-2,8])fillFieldShape([[x,-7],[x+6,-7],[x,5],[x-5,5]],'#30393a');
    ctx.strokeStyle='#d6ba85';ctx.lineWidth=3;
    ctx.beginPath();ctx.arc(5,-19,5,Math.PI,0);ctx.stroke();
  }
  ctx.restore();
}

function drawHarborWire(wire){
  const {x,y}=wire,half=fieldRules.wireHalfWidth;
  const sprung=wire.sprungUntil>run.elapsed;
  line(x-half,y,x+half,y,'#152429',7);
  line(x-half,y-1,x+half,y-1,sprung?'#fff3c0':'#dfd3a3',3);
  for(let dx=-half+8;dx<half;dx+=14){
    const px=x+dx;
    fillFieldShape([[px-4,y+4],[px+2,y-(sprung?19:6)],[px+5,y+4]],
      sprung?'#fff2c4':'#b4c3bb','#34444a',2);
  }
  for(const side of [-1,1]){
    const px=x+side*half;
    block(ctx,px-9,y+4,18,7,'#475d61','#899e9b','#263237',2);
    block(ctx,px-5,y-10,10,17,'#476169','#93a9a5','#273a40',2);
    block(ctx,px-8,y-13,16,6,'#596d71','#c1c9b9','#32464a',2);
    for(const dy of [-1,3])line(px-6,y+dy,px+6,y+dy-2,'#d4a86b',3);
  }
}

// Dress the existing destructible cover within its collision footprint.
function drawDockLashings(box){
  const {x,y,w,h}=box;
  if(box.material==='crate'){
    for(const dx of [w*.22,w*.78]){
      block(ctx,x+dx-3,y,6,h,'#587176','#abb5a9','#38494e',1);
      block(ctx,x+dx-4,y+h*.65,8,5,'#727e77','#d0c5a2','#34444a',1);
    }
    return;
  }
  for(const dy of [h*.27,h*.72]){
    line(x+2,y+dy,x+w-2,y+dy,'#564e40',4);
    line(x+2,y+dy-1,x+w-2,y+dy-1,'#c3a577',2);
  }
}

function drawHospitalCanister(barrel){
  const {x,y}=barrel;
  ctx.save();
  ctx.translate(x,y);
  // Both units are wheeled. The tall blue reservoir and squat amber fuel can
  // retain their field symbols even when the ward lights flicker.
  for(const dx of [-10,10])dot(dx,15,4,'#26343b');
  if(barrel.kind==='water'){
    block(ctx,-13,-19,26,32,'#4088a2','#bce9eb','#2b5365',4);
    block(ctx,-8,-23,16,5,'#d4e0d7','#f3efe1','#617875',2);
    fillFieldShape([[0,-14],[7,-4],[7,0],[3,4],[-2,5],[-7,1],[-7,-4]],'#e4fffa');
    for(const level of [-11,-5,1])line(-11,level,-8,level,'#c0e2df',1.5);
    block(ctx,-14,8,28,5,'#abc6bf','#e7ece2','#637d7b',2);
    line(12,4,19,4,'#c8d6c8',4);
    line(19,3,19,10,'#c8d6c8',4);
  }else{
    block(ctx,-17,-15,34,28,'#ad633a','#de9b60','#523d36',4);
    block(ctx,-7,-21,15,6,'#354349','#b8c9c4','#293236',2);
    block(ctx,9,-19,6,4,'#5e6462','#c9c6b4','#424543',1);
    ctx.fillStyle='#f7bf4f';ctx.fillRect(-15,-5,30,11);
    for(const dx of [-11,-1,9])fillFieldShape([[dx,-5],[dx+5,-5],[dx,6],[dx-5,6]],'#353c3a');
  }
  ctx.restore();
}

function drawHospitalWire(wire){
  const {x,y}=wire,half=fieldRules.wireHalfWidth,sprung=wire.sprungUntil>run.elapsed;
  line(x-half,y,x+half,y,'#253337',7);
  line(x-half,y-1,x+half,y-1,sprung?'#fff5ba':'#d9d7b4',3);
  for(let dx=-half+8;dx<half;dx+=14){
    fillFieldShape([[x+dx-4,y+4],[x+dx+2,y-(sprung?19:6)],[x+dx+5,y+4]],
      sprung?'#fff1bb':'#c2cfcc','#38464c',2);
  }
  // Rolling IV stands, with the cable clipped just above their weighted bases.
  for(const sign of [-1,1]){
    const px=x+sign*half;
    block(ctx,px-8,y+4,16,5,'#668185','#c6d0c5','#344a50',2);
    line(px,y+4,px,y-19,'#d6dcd6',3);
    line(px-6,y-18,px+6,y-18,'#d6dcd6',3);
    block(ctx,px-6,y-16,5,8,'#89aaa6','#d9e6d8','#526e70',1);
    block(ctx,px-4,y-4,8,5,'#dbb054','#f8d680','#745d35',1);
  }
}

function drawHospitalCover({x,y,w,h,material}){
  if(material==='crate'){
    block(ctx,x,y,w,h,'#7b9592','#c1d0c1','#495f60',3);
    // A teal pharmacy badge distinguishes the cabinet from fixed ward lockers.
    const badge=Math.min(16,w*.28,h*.24);
    ctx.fillStyle='#27645e';
    ctx.fillRect(x+4,y+3,badge,badge);
    ctx.fillStyle='#dcefe4';
    ctx.fillRect(x+4+badge*.4,y+3+badge*.18,badge*.2,badge*.64);
    ctx.fillRect(x+4+badge*.18,y+3+badge*.4,badge*.64,badge*.2);
    for(const fraction of [.34,.67]){
      const top=y+h*fraction;
      line(x+3,top,x+w-3,top,'#455e61',2);
      line(x+w*.42,top-3,x+w*.58,top-3,'#e4e7d8',3);
    }
  }else{
    block(ctx,x,y,w,h,'#839e9b','#d0d9ca','#536e6e',4);
    for(let dx=16;dx<w-4;dx+=19)line(x+dx,y+4,x+dx-2,y+h-4,'#526f72',3);
    for(const fraction of [.25,.75])line(x+2,y+h*fraction,x+w-2,y+h*fraction,'#c2c6aa',3);
  }
}

function drawTundraDrum(barrel){
  ctx.save();
  ctx.translate(barrel.x,barrel.y);
  if(barrel.kind==='water'){
    // Insulated field flask with a snow collar and external drain.
    block(ctx,-13,-17,26,30,'#24677f','#6eaeb9','#172f42',4);
    block(ctx,-9,-22,18,6,'#4b707b','#ecf4e9','#213c49',2);
    block(ctx,-15,-16,30,5,'#bcd4d4','#edf6eb','#618591',2);
    block(ctx,-14,10,28,5,'#506976','#a7babb','#253442',2);
    fillFieldShape([[0,-10],[6,-2],[7,2],[4,6],[0,8],[-5,6],[-7,2],[-5,-3]],'#dcfff7');
    line(12,3,20,3,'#d2baa0',5);
    line(20,2,20,10,'#d2baa0',5);
  }else{
    // A squat heater-fuel drum lashed to a runner sled.
    for(const y of [10,17]){
      line(-18,y,16,y,'#303e46',4);
      line(16,y,21,y-4,'#52616b',4);
    }
    block(ctx,-16,-15,32,27,'#a45032','#e99550','#442c2c',4);
    block(ctx,-12,-19,24,5,'#88999b','#e9f2e8','#4a5960',2);
    block(ctx,7,-22,6,5,'#59646a','#d1dad3','#34414d',1);
    ctx.fillStyle='#ffca5b';ctx.fillRect(-14,-5,28,10);
    for(const x of [-10,0,10])fillFieldShape([[x,-5],[x+4,-5],[x,5],[x-5,5]],'#393c39');
  }
  ctx.restore();
}

function drawTundraWire(wire){
  const {x,y}=wire,half=fieldRules.wireHalfWidth,sprung=wire.sprungUntil>run.elapsed;
  line(x-half,y,x+half,y,'#172b38',7);
  line(x-half,y-1,x+half,y-1,sprung?'#fff2ac':'#e9bb70',3);
  for(let dx=-half+7;dx<half;dx+=14){
    fillFieldShape([[x+dx-4,y+4],[x+dx+2,y-(sprung?19:6)],[x+dx+4,y+4]],
      sprung?'#fff2bd':'#97b5bb','#29404d',2);
  }
  for(const side of [-1,1]){
    const px=x+side*half;
    line(px+side*3,y+7,px,y-16,'#263c48',5);
    line(px,y-15,px,y-4,'#e5a151',3);
    fillFieldShape([[px,y-17],[px+side*11,y-14],[px,y-9]],'#f1ab52','#403e39',1);
  }
}

function drawTundraCover({x,y,w,h,material}){
  const crate=material==='crate';
  block(ctx,x,y,w,h,crate?'#745945':'#677873',crate?'#bc9970':'#a5b7aa','#354447',3);
  if(crate){
    line(x+4,y+h-4,x+w-4,y+4,'#af8760',5);
    for(const fraction of [.19,.81])block(ctx,x+w*fraction-2,y,4,h,'#47555a','#91a1a1','#303d43',1);
  }else{
    for(let dx=18;dx<w-4;dx+=21)line(x+dx,y+4,x+dx-4,y+h-3,'#455854',3);
    line(x+2,y+h*.65,x+w-2,y+h*.65,'#b8aa88',3);
  }
  const lip=Math.min(7,h*.2);
  fillFieldShape([[x+2,y],[x+w-2,y],[x+w-2,y+lip*.5],[x+w*.72,y+lip],
    [x+w*.51,y+lip*.6],[x+w*.25,y+lip*1.2],[x+2,y+lip*.65]],'#dae6dd');
}

function drawLabCanister(barrel){
  ctx.save();
  ctx.translate(barrel.x,barrel.y);
  if(barrel.kind==='water'){
    // A fractured sight glass above the reservoir's drain tap.
    block(ctx,-14,-19,27,32,'#34687c','#98c3c9','#213846',4);
    block(ctx,-10,-15,18,23,'#3388a6','#a5dde0','#1e566e',2);
    fillFieldShape([[-2,-11],[4,-3],[4,1],[0,4],[-4,3],[-6,-1]],'#d8faf3');
    line(8,-14,3,-9,'#d0e6df',2);
    line(3,-9,6,-6,'#d0e6df',2);
    block(ctx,-15,-22,29,5,'#717c85','#c2c9c2','#32434a',2);
    block(ctx,-16,10,31,6,'#52616b','#a9b7b4','#2f414a',2);
    line(11,5,19,5,'#b6bbb1',5);line(19,4,19,10,'#b6bbb1',4);
  }else{
    // Bent feed neck and split housing on a striped solvent can.
    block(ctx,-16,-14,32,28,'#9f603d','#c79165','#473530',4);
    block(ctx,-9,-19,10,6,'#576471','#b9bbb3','#303a44',2);
    line(-4,-19,-8,-24,'#acb3ae',4);line(-8,-24,-14,-23,'#acb3ae',4);
    ctx.fillStyle='#ebbc4c';ctx.fillRect(-14,-5,28,11);
    for(const dx of [-10,0,10])fillFieldShape([[dx,-5],[dx+5,-5],[dx,6],[dx-5,6]],'#333738');
    fillFieldShape([[6,-14],[13,-14],[8,-8],[9,-11],[5,-9]],'#272d32');
    block(ctx,-15,10,30,4,'#5a6468','#9ba49e','#374044',1);
  }
  ctx.restore();
}

function drawLabWire(wire){
  const {x,y}=wire,half=fieldRules.wireHalfWidth,sprung=wire.sprungUntil>run.elapsed;
  line(x-half,y,x+half,y,'#202533',7);
  line(x-half,y-1,x+half,y-1,sprung?'#fff2b6':'#d4b678',3);
  for(let dx=-half+7;dx<half;dx+=14){
    fillFieldShape([[x+dx-4,y+4],[x+dx+2,y-(sprung?19:6)],[x+dx+4,y+4]],
      sprung?'#fff0b2':'#b0bfc6','#353b49',2);
  }
  for(const sign of [-1,1]){
    const px=x+sign*half,tilt=sign===1?4:0;
    block(ctx,px-8,y+2,16,7,'#59626e','#a9b6b5','#303943',2);
    line(px,y+2,px+tilt,y-15,'#46505c',5);
    for(const dy of [-6,-11])block(ctx,px-5+tilt, y+dy,10,4,'#b1ada1','#dfded1','#6f7377',1);
    block(ctx,px-2+tilt,y-17,5,4,'#a87c55','#e0bd84','#68534a',1);
  }
}

function drawLabCover({x,y,w,h,material}){
  if(material==='crate'){
    block(ctx,x,y,w,h,'#62676f','#9ba8ac','#39414a',4);
    block(ctx,x+w*.1,y+h*.15,w*.49,h*.6,'#273842','#829395','#192934',2);
    line(x+w*.12,y+h*.2,x+w*.32,y+h*.41,'#b0c7c2',2);
    line(x+w*.32,y+h*.41,x+w*.27,y+h*.65,'#9eb5b4',2);
    for(const dy of [.3,.5,.7])line(x+w*.69,y+h*dy,x+w*.87,y+h*dy,'#333e48',3);
  }else{
    block(ctx,x,y,w,h,'#756f7d','#aaa4aa','#393b47',4);
    for(let dx=18;dx<w-4;dx+=20)line(x+dx,y+3,x+dx-3,y+h-3,'#575260',3);
    fillFieldShape([[x+w*.22,y+h*.32],[x+w*.56,y+h*.56],[x+w*.43,y+h*.54],
      [x+w*.55,y+h*.76],[x+w*.3,y+h*.56]],'#343842');
    line(x+3,y+h*.8,x+w-4,y+h*.8,'#aaa498',2);
  }
}

function drawPizzaCanister(barrel){
  ctx.save();
  ctx.translate(barrel.x,barrel.y);
  if(barrel.kind==='water'){
    // The cracked counter dispenser retains the reservoir's blue drop and tap.
    block(ctx,-15,-14,29,23,'#327889','#a0c9c5','#264651',3);
    block(ctx,-16,-19,31,5,'#888982','#ddd5bc','#414648',2);
    fillFieldShape([[-1,-11],[5,-3],[5,0],[1,4],[-3,4],[-7,0],[-6,-4]],'#d5fff0');
    line(8,-13,5,-9,'#bdd9cf',2);
    block(ctx,10,1,10,4,'#bbac86','#e3d8ba','#4c5050',1);
    line(19,3,19,9,'#d5ceb6',4);
    block(ctx,-16,9,32,6,'#524a47','#b5a99a','#353034',2);
    for(const dx of [-12,-3,6])block(ctx,dx,10,4,3,'#d2c5a7','#e1d2b4','#776f66',1);
  }else{
    // Grease-blackened oven fuel bottle with a bent hose.
    block(ctx,-7,-21,13,6,'#656367','#b9aa93','#343239',2);
    line(4,-19,13,-21,'#bc9f72',3);
    line(13,-21,18,-15,'#554847',4);
    fillFieldShape([[-15,-8],[-10,-16],[8,-16],[15,-9],[15,10],[10,15],[-11,15],[-15,10]],
      '#9c5536','#3e3230',3);
    ctx.fillStyle='#efba47';ctx.fillRect(-13,-4,26,10);
    for(const dx of [-9,0,9])fillFieldShape([[dx,-4],[dx+4,-4],[dx-1,6],[dx-5,6]],'#393635');
    block(ctx,-11,12,22,4,'#534744','#84746a','#322e31',1);
  }
  ctx.restore();
}

function drawPizzaWire(wire){
  const {x,y}=wire,half=fieldRules.wireHalfWidth,sprung=wire.sprungUntil>run.elapsed;
  line(x-half,y,x+half,y,'#2c2729',7);
  line(x-half,y-1,x+half,y-1,sprung?'#fff3b5':'#d4b684',3);
  for(let dx=-half+7;dx<half;dx+=14){
    fillFieldShape([[x+dx-4,y+4],[x+dx+2,y-(sprung?19:6)],[x+dx+4,y+4]],
      sprung?'#fff1bf':'#b2b5ae','#403d40',2);
  }
  // Two jammed pizza peels hold the cable at the trigger line.
  for(const side of [-1,1]){
    const px=x+side*half;
    line(px,y+6,px+side*3,y-16,'#885f40',5);
    fillFieldShape([[px-7,y-18],[px+7,y-18],[px+6,y-10],[px,y-6],[px-6,y-10]],
      '#aeb1a6','#474749',2);
    line(px-4,y-1,px+4,y-3,'#dfb657',3);
  }
}

function drawPizzaCover({x,y,w,h,material}){
  if(material==='crate'){
    // Water-stained delivery boxes. The lid carries a faded slice stamp.
    block(ctx,x,y,w,h,'#aa8060','#d3ab82','#57443a',3);
    for(const row of [.64,.82])line(x+2,y+h*row,x+w-2,y+h*row,'#624c41',2);
    const cx=x+w*.49,cy=y+h*.32,size=Math.min(w*.24,h*.38);
    fillFieldShape([[cx-size,cy-size*.45],[cx+size,cy-size*.45],[cx-size*.28,cy+size*.67]],
      '#c29659','#815039',2);
    line(cx-size,cy-size*.45,cx+size,cy-size*.45,'#87523f',3);
    dot(cx-size*.25,cy,size*.16,'#8d543b');
    fillFieldShape([[x+w-12,y],[x+w-2,y],[x+w-2,y+10]],'#725644');
  }else{
    block(ctx,x,y,w,h,'#b2a58c','#d8cab0','#6a5c50',3);
    for(let dx=20;dx<w-3;dx+=23)line(x+dx,y+3,x+dx-4,y+h-3,'#887b69',3);
    for(const dy of [.24,.36])line(x+2,y+h*dy,x+w-2,y+h*dy,'#79624f',2);
    fillFieldShape([[x+w*.58,y+h*.53],[x+w*.83,y+h*.63],[x+w*.72,y+h*.66],
      [x+w*.8,y+h*.78],[x+w*.61,y+h*.68]],'#6a5c51');
  }
}

function drawRailDrum(barrel){
  ctx.save();
  ctx.translate(barrel.x,barrel.y);
  if(barrel.kind==='water'){
    // Trackside water tower on splayed trestle legs, with a swing spout.
    for(const side of [-1,1])line(side*8,6,side*14,18,'#937653',4);
    line(-10,7,12,15,'#574737',3);
    block(ctx,-14,-15,28,24,'#397788','#9eb9bd','#2c454a',3);
    fillFieldShape([[-18,-15],[-4,-23],[12,-20],[17,-15]],'#687475','#263b41',2);
    fillFieldShape([[0,-12],[6,-4],[6,0],[1,4],[-4,3],[-6,-1]],'#d2fcf4');
    line(13,0,21,2,'#acada0',5);
    line(21,1,20,9,'#acada0',4);
  }else{
    // A horizontal diesel bowser on a rusted, two-wheel service trolley.
    for(const dx of [-11,11]){dot(dx,12,5,'#292d31');dot(dx,12,2,'#ac9981');}
    block(ctx,-18,7,36,4,'#766453','#ac9480','#423936',2);
    fillFieldShape([[-18,-6],[-13,-14],[12,-14],[18,-8],[18,3],[13,7],[-14,7],[-18,3]],
      '#9c5639','#4b3530',3);
    block(ctx,-7,-18,8,4,'#645b52','#ab9980','#403a35',1);
    ctx.fillStyle='#e9b747';ctx.fillRect(-14,-6,28,9);
    for(const dx of [-10,0,10])fillFieldShape([[dx,-6],[dx+4,-6],[dx,3],[dx-5,3]],'#383735');
    line(17,8,23,3,'#94816c',3);
  }
  ctx.restore();
}

function drawRailWire(wire){
  const {x,y}=wire,half=fieldRules.wireHalfWidth,sprung=wire.sprungUntil>run.elapsed;
  line(x-half,y,x+half,y,'#20262a',7);
  line(x-half,y-1,x+half,y-1,sprung?'#fff1b9':'#d9b779',3);
  for(let dx=-half+7;dx<half;dx+=14){
    fillFieldShape([[x+dx-4,y+4],[x+dx+2,y-(sprung?19:6)],[x+dx+4,y+4]],
      sprung?'#fff0ba':'#aab7b6','#384046',2);
  }
  // Switch stands with opposing semaphore paddles frame the actual trigger line.
  for(const side of [-1,1]){
    const px=x+side*half;
    block(ctx,px-7,y+2,14,6,'#715544','#ae8c66','#3e3831',2);
    line(px,y+3,px,y-15,'#68737a',4);
    line(px,y-11,px+side*10,y-17,'#d19a46',5);
    dot(px,y-11,3,'#c7c7af');
  }
}

function drawRailCover({x,y,w,h,material}){
  if(material==='crate'){
    block(ctx,x,y,w,h,'#856447','#b89167','#493b32',3);
    for(let dx=16;dx<w-4;dx+=18)line(x+dx,y+2,x+dx,y+h-2,'#624a37',2);
    line(x+3,y+h-4,x+w-4,y+3,'#b68d5f',5);
    for(const fraction of [.18,.82])block(ctx,x+w*fraction-2,y,5,h,'#5b6569','#a6a7a0','#374044',2);
    ctx.fillStyle='#e2cca2';ctx.fillRect(x+w*.42,y+h*.3,Math.min(13,w*.22),Math.min(8,h*.25));
  }else{
    block(ctx,x,y,w,h,'#625247','#95806e','#362e2a',3);
    for(let dy=10;dy<h-3;dy+=12)line(x+2,y+dy,x+w-3,y+dy,'#392f29',3);
    for(const fraction of [.22,.77]){
      const px=x+w*fraction;
      line(px,y+2,px,y+h-2,'#97a2a1',4);
      block(ctx,px-3,y+h*.5,7,5,'#806e51','#c5ae83','#4a453b',1);
    }
  }
}
