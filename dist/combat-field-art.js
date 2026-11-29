'use strict';

function usesFieldArt(){
  return !run?.visit && (run?.region?.name==='Jungle' || run?.region?.name==='Harbor');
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
