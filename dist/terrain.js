'use strict';

function jungleRoom() {
  return globalThis.DFRooms?.jungleRoom(run?.wave);
}

function visitRoom() {
  return globalThis.DFRooms?.visits[run?.visit?.kind];
}

function buildWaveCover() {
  const room = visitRoom() || jungleRoom();
  if (room) return room.cover.map(([x,y,w,h]) => ({x,y,w,h}));
  const boxes = makeCover(arena,run.seed+run.wave*19013,run.sector);
  if (globalThis.DFOverhaul) DFOverhaul.dressMap(run,boxes,W,H);
  return boxes;
}

function creekPointAt(p){
  if(arena!==arenas[1])return null;
  const room=jungleRoom();
  if(room){
    if(!room.creek)return null;
    const x=clamp(p.x,room.creek.from,room.creek.to);
    return {x,y:DFRooms.creekCenter(x)};
  }
  return {x:p.x,y:350-p.x*.065-Math.sin(p.x/W*Math.PI)*29};
}

function creekSlow(x,y){
  const point=creekPointAt({x,y});
  if(!point)return 1;
  const creek=jungleRoom()?.creek;
  if(creek && (x<creek.from || x>creek.to))return 1;
  return Math.abs(y-point.y)<(creek?.halfWidth ?? 32) ? (creek?.slow ?? .72) : 1;
}

function terrainSlowAt(p){
  return arena.kind==='docks' && (p.y<135 || p.y>495) ? .72 : creekSlow(p.x,p.y);
}

function paintJungleRoom() {
  const room = jungleRoom();
  if (room?.creek) {
    const {from,to,halfWidth} = room.creek;
    for (const [extra,color] of [[14,'#273a31'],[0,'#42695e'],[-16,'#51786a']]) {
      ctx.beginPath();
      ctx.lineWidth = (halfWidth+extra)*2;
      ctx.strokeStyle = color;
      for (let x=from; x<to; x+=8) {
        const y = DFRooms.creekCenter(x);
        if (x===from) ctx.moveTo(x,y);
        else ctx.lineTo(x,y);
      }
      ctx.stroke();
    }
    for (const x of [from-40,to+38]) {
      const y = DFRooms.creekCenter(x);
      ctx.fillStyle = '#3e3628';
      ctx.fillRect(x-25,y-67,50,134);
      for (let dy=-63; dy<=63; dy+=12) line(x-24,y+dy,x+24,y+dy,'#a78d5f',2);
    }
  }
  if (room?.chargeLane) {
    const {x,y,w,h} = room.chargeLane;
    ctx.fillStyle = '#6450342a';
    ctx.fillRect(x,y,w,h);
    ctx.strokeStyle = '#b79a6288';
    ctx.lineWidth = 3;
    ctx.setLineDash([13,15]);
    ctx.strokeRect(x,y,w,h);
    ctx.setLineDash([]);
    for (const side of [-1,1]) {
      const edge = x+w/2+w/2*side;
      for (let row=y+85; row<y+h; row+=100) {
        line(edge-6*side,row-13,edge+12*side,row,'#c5a869',3);
        line(edge+12*side,row,edge-6*side,row+13,'#c5a869',3);
      }
    }
  }
}

function paintVisitRoom(random) {
  const merchant = run.visit.kind === 'merchant';
  const floor = merchant ? '#20261e' : '#20282c';
  const glowColor = merchant ? '#f6ac5548' : '#73cade37';
  ctx.fillStyle = '#0b1213';
  ctx.fillRect(0,0,W,H);
  ctx.fillStyle = floor;
  ctx.fillRect(99,60,W-198,H-120);
  ctx.lineWidth = 5;
  ctx.strokeStyle = merchant ? '#534a31' : '#465758';
  ctx.strokeRect(99,60,W-198,H-120);

  if (merchant) {
    for (let y=76;y<H-66;y+=19) line(105,y,W-105,y,'#382e23',2);
    ctx.fillStyle = '#5d4632';
    ctx.fillRect(390,135,340,333);
    ctx.fillStyle = '#252a21';
    ctx.fillRect(413,156,294,290);
    ctx.strokeStyle = '#9c734b';
    ctx.lineWidth = 4;
    ctx.strokeRect(401,144,318,314);
    for(const x of [113,1007]) for(let y=90;y<=530;y+=77) {
      block(ctx,x-15,y-9,30,22,'#373c2a','#7d6a48','#131814',5);
      glow(x,y,58,glowColor);
    }
  } else {
    for (let y=76;y<H-65;y+=39) for(let x=106;x<W-100;x+=73) {
      ctx.fillStyle = random()<.42 ? '#2c383a' : '#263033';
      ctx.fillRect(x,y,69,35);
    }
    ctx.fillStyle = '#111e20';
    ctx.fillRect(435,153,250,387);
    for(const x of [445,675]) {
      line(x,162,x,532,'#6a8f83',4);
      for(let y=185;y<533;y+=39) line(x-10,y,x+10,y,'#a0ac7d',3);
    }
    ctx.fillStyle = '#455956';
    ctx.fillRect(475,176,170,100);
    ctx.strokeStyle = '#8ca593';
    ctx.lineWidth = 3;
    ctx.strokeRect(475,176,170,100);
    for (const x of [321,799]) {
      line(x,132,x,461,'#465d5a',8);
      for(let y=150;y<450;y+=62) glow(x,y,46,glowColor);
    }
  }

  for (let i=0;i<1200;i++) {
    ctx.fillStyle = random()<.65 ? '#00000019' : '#c0b89b12';
    ctx.fillRect(103+random()*909,66+random()*503,1+random()*7,1+random()*3);
  }
  obstacles.forEach(({x,y,w,h}) => {
    if (merchant && jungleRoom() && w < 150 &&
        DFArt.draw(ctx, 'prop.crate', x+w/4, y+h, {scale:w/96})) {
      DFArt.draw(ctx, 'prop.crate', x+w*.75, y+h, {scale:w/96});
    } else {
      block(ctx,x,y,w,h,merchant?'#624d32':'#3e5051',merchant?'#a68151':'#7b9892','#111618',8);
      for(let px=x+12;px<x+w-8;px+=19) line(px,y+9,px,y+h-5,'#11191c56',2);
    }
  });
  for (const x of [416,704]) glow(x,188,97,glowColor);
  glow(W/2,255,143,glowColor);
}

function drawVisitLandmark() {
  const visit = run.visit;
  const {x,y} = visitRoom().point;
  if (visit.kind === 'merchant') {
    glow(x,y-85,120,'#ffca7260');
    block(ctx,x-125,y-140,250,31,'#573c2a','#b97a4f','#291c1a',7);
    for(let ix=x-116;ix<x+114;ix+=26) block(ctx,ix,y-139,13,28,'#b17d55','#f0b076','#573d27',2);
    if (!(jungleRoom() && DFArt.draw(ctx, 'npc.merchant', x, y-64))) {
      block(ctx,x-27,y-88,54,24,'#344b3d','#71816a','#24352d',6);
      dot(x,y-91,17,'#dfa96f');
      dot(x,y-99,18,'#292e29');
      line(x-18,y-92,x+15,y-92,'#495348',5);
    }
    block(ctx,x-113,y-68,226,21,'#846447','#d1a271','#32291f',7);
    for(const dx of [-87,-51,55,88]) block(ctx,x+dx-10,y-73,20,13,'#758c65','#b8bb7d','#313d34',3);
  } else {
    glow(x,y-30,116,visit.claimed ? '#fbda8190' : '#e8bd635d');
    block(ctx,x-46,y-45,92,27,'#927038','#e6ba64','#3a2b20',7);
    if (visit.claimed) {
      block(ctx,x-43,y-62,86,17,'#6c512f','#d4ac57','#392b20',6);
      for (let i=0;i<7;i++) {
        const rise = (1-visit.settle/.65)*54;
        dot(x+(i-3)*9,y-52-rise-(i%3)*9,4,'#ffdf83');
      }
    } else {
      block(ctx,x-43,y-55,86,18,'#86662e','#e0ad57','#48331c',6);
      block(ctx,x-8,y-48,16,17,'#dbb765','#ffd989','#4c391d',3);
    }
  }
  if (run.route.mimic && !visit.claimed) {
    const fangY=y-45+Math.sin(run.elapsed*3)*2;
    ctx.fillStyle='#efe6be';ctx.beginPath();ctx.moveTo(x+14,fangY);ctx.lineTo(x+21,fangY);ctx.lineTo(x+17,fangY+7);ctx.fill();
  }
  if (visit.claimed) return;
  const near = livingOps().some(op => distance(op.p,visitRoom().point) <= visitRoom().reach);
  ctx.strokeStyle = near ? '#ffe6a9' : '#d5b276';
  ctx.lineWidth = near ? 4 : 3;
  ctx.beginPath();
  ctx.ellipse(x,y+4,23,9,0,0,TAU);
  ctx.stroke();
  line(x-7,y-8,x,y-1,'#ffe6a9',4);
  line(x,y-1,x+7,y-8,'#ffe6a9',4);
}

function makeCover(destination,seed,sector = 1) {
  const mirror = ((seed>>>7)&1) ^ Number(sector===0);
  const flip = ((seed>>>19)&1) ^ Number(sector===2);
  return destination.cover.map(([left,top,w,h],i)=>{
    const x = mirror ? W-left-w : left;
    const y = flip ? H-top-h : top;
    const noise = Math.imul(seed^(i+1)*134813,1664525)>>>0;
    const dx = ((noise>>>6)%57)-28;
    const dy = ((noise>>>17)%49)-24;
    const next = {x:clamp(x+dx,95,W-w-95),y:clamp(y+dy,95,H-h-95),w,h};
    const lanes = [{x:W/2,y:H/2},{x:W/2,y:66},{x:W/2,y:H-57},{x:58,y:315},{x:W-58,y:315}];
    return lanes.some(point=>overlaps(point.x,point.y,47,next)) ? {x,y,w,h} : next;
  });
}

function terrainMovement(motion,dt,op) {
  const p = op?.p || run.p;
  const glide = op?.glide || run.glide;
  if (arena === arenas[2] && Math.hypot((p.x-562)/242,(p.y-313)/129)<1) {
    const responsiveness = Math.min(1,dt*4.8);
    glide.x += (motion.x-glide.x)*responsiveness;
    glide.y += (motion.y-glide.y)*responsiveness;
    return glide;
  }
  glide.x = motion.x;
  glide.y = motion.y;
  const slow=terrainSlowAt(p);
  return slow < 1 ? {x:motion.x*slow,y:motion.y*slow} : motion;
}

function paintDistrict(random) {
  const dock = arena.kind === 'docks';
  ctx.fillStyle = arena.floor;
  ctx.fillRect(0,0,W,H);
  if (dock) {
    ctx.fillStyle = '#254550';
    ctx.fillRect(0,0,W,137);
    ctx.fillRect(0,493,W,147);
    ctx.fillStyle = '#574238';
    ctx.fillRect(0,137,W,356);
    for (let y=141;y<494;y+=17) line(0,y,W,y,'#312d2a',2);
    for (const y of [130,494]) for (let x=32;x<W;x+=84) {
      block(ctx,x,y,11,13,'#645045','#c49b73','#2d2c2c',4);
      line(x+5,y+3,x+89,y+3,'#b8a58a9c',1);
    }
    for (const [x,y] of [[226,72],[946,563]]) {
      ctx.save();
      ctx.translate(x,y);
      ctx.fillStyle = '#152b36';
      ctx.beginPath();
      ctx.moveTo(-83,-17); ctx.lineTo(59,-17); ctx.lineTo(88,0); ctx.lineTo(59,17); ctx.lineTo(-83,17);
      ctx.closePath(); ctx.fill();
      line(-81,-14,59,-14,'#74969e',2);
      line(-81,13,59,13,'#6c8b92',2);
      block(ctx,-43,-11,43,22,'#596870','#8b9fa5','#2b454d',3);
      for (let i=-12;i<=43;i+=14) line(i,-12,i,12,'#456775',1.4);
      ctx.restore();
      glow(x-37,y,56,'#9adae42f');
    }
    for (let i=0;i<410;i++) {
      const x=random()*W;
      const y=random()<.5?random()*130:506+random()*124;
      line(x,y,x+3+random()*35,y,'#6ca2a244',1);
    }
  } else {
    for (const y of [124,291,467]) {
      ctx.fillStyle = '#1b252b';
      ctx.fillRect(0,y-26,W,54);
      for (let x=6;x<W;x+=24) line(x,y-18,x,y+18,'#89695a',5);
      line(0,y-11,W,y-11,'#ae9b87',3);
      line(0,y+10,W,y+10,'#ae9b87',3);
    }
    for (const y of [52,H-53]) {
      ctx.fillStyle = '#775c4c';
      ctx.fillRect(34,y-16,W-68,32);
      for (let x=34;x<W-33;x+=25) line(x,y+14,x+12,y+3,'#d6a663',3);
    }
  }
  for (let i=0;i<4200;i++) {
    const x=random()*W, y=random()*H;
    ctx.fillStyle = i%3===0 ? '#aba89435' : '#12151a45';
    ctx.fillRect(x,y,2+random()*6,1+random()*2);
  }
  for (const {x,y,w,h} of obstacles) {
    ctx.fillStyle = '#08151abd';
    ctx.fillRect(x+10,y+12,w,h);
    block(ctx,x,y,w,h,dock?'#625447':'#595e62',dock?'#a99678':'#8b9291','#273135',9);
    ctx.strokeStyle = dock?'#a18463':'#7f8781';
    ctx.lineWidth = 2;
    ctx.strokeRect(x+5,y+5,w-11,h-11);
    for (let px=x+13;px<x+w-5;px+=13) line(px,y+7,px,y+h-7,'#17232663',2);
    if (dock) {
      for (const px of [x+7,x+w-20]) {
        block(ctx,px,y+9,12,h-19,'#806550','#bb9464','#473c34',3);
      }
      line(x+8,y+h*.73,x+w-11,y+h*.18,'#ac88668d',3);
    } else {
      for (const px of [x+21,x+w-26]) {
        dot(px,y+h+4,8,'#22282b');
        dot(px,y+h+4,4,'#868681');
      }
      ctx.fillStyle = '#373c3e';
      ctx.fillRect(x+15,y+h*.33,w-30,h*.32);
      for (let px=x+22;px<x+w-13;px+=15) {
        line(px,y+h*.36,px,y+h*.61,'#717c78',2);
      }
      line(x+9,y+h-10,x+w-9,y+h-10,'#c69465',2.5);
    }
    ctx.fillStyle = dock?'#c2aa82':'#e1c182';
    ctx.font = 'bold 13px monospace';
    ctx.fillText(dock?'CARGO':'ASHLINE',x+11,y+21);
  }
  ctx.strokeStyle = '#101418c9';
  ctx.lineWidth = 13;
  ctx.strokeRect(8,8,W-16,H-16);
  cacheScenery();
}

function drawArenaAir() {
  const theme = arenas.indexOf(arena);
  if (theme===1) {
    for (let i=0;i<6;i++) {
      const x=(154+i*223+animation*31)%(W+190)-85;
      const y=75+(i*107)%540;
      glow(x,y,92,'#aed69426');
    }
  } else if (theme===2) {
    for (let i=0;i<62;i++) {
      const x=(i*173+animation*91)%W;
      const y=(i*193+animation*38)%H;
      line(x,y,x-12,y+2,'#e7f6ff45',1.4);
    }
  } else if (theme===3 || theme===4) {
    const sign = theme===3 ? {x:744,y:327,color:'#8fdfce39'} : {x:560,y:103,color:'#a696ce6e'};
    glow(sign.x,sign.y,146+Math.sin(animation*2)*16,sign.color);
  } else if (arena.kind==='docks') {
    for (let i=0;i<7;i++) {
      const x=(i*194+animation*42)%(W+200)-95;
      glow(x,i%2?115:H-109,126,'#90c4d342');
    }
  } else if (arena.kind==='hospital') {
    for (const y of [104,530]) {
      glow(566,y,155,'#a9ecd85e');
      glow(960,y,85,'#fa685731');
    }
  } else if (arena.kind==='rail') {
    for (const [x,y] of [[215,135],[895,472],[475,291]]) {
      glow(x,y,67,'#ee9f443e');
      for (let i=0;i<7;i++) {
        const t=(animation*.49+i*.23)%1;
        line(x+Math.sin(i*3)*t*41,y-t*56,x+Math.sin(i*3)*t*42+2,y-t*62,'#ffd07878',1.3);
      }
    }
  }
}

function paintHospital(random) {
  ctx.fillStyle = arena.floor;
  ctx.fillRect(0,0,W,H);
  for (let y=0;y<H;y+=40) for (let x=0;x<W;x+=40) {
    const hall = y>=240 && y<400;
    ctx.fillStyle = hall ? '#81918a' : (x/40+y/40)%2 ? '#526760' : '#65786d';
    ctx.fillRect(x,y,39,39);
  }
  for (const y of [239,399]) {
    line(17,y,W-17,y,'#334d4e',7);
    line(17,y+5,W-17,y+5,'#73a7aa',2);
  }
  for (let i=0;i<3200;i++) {
    ctx.fillStyle = i%2?'#a3b9b02a':'#26322f35';
    ctx.fillRect(random()*W,random()*H,2+random()*5,1+random()*2);
  }
  for (const [x,y,sign] of [[174,188,'TRIAGE'],[952,184,'SURGERY'],[167,468,'WARD A'],[961,467,'ISOLATION']]) {
    ctx.fillStyle = '#243b3d';
    ctx.fillRect(x-61,y-13,122,26);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#cde7d4';
    ctx.font = 'bold 13px monospace';
    ctx.fillText(sign,x,y+5);
    ctx.textAlign = 'start';
  }
  for (const {x,y,w,h} of obstacles) {
    ctx.fillStyle = '#1623279f';
    ctx.fillRect(x+8,y+9,w,h);
    block(ctx,x,y,w,h,'#596769','#a7aaa4','#3a4a4d',5);
    for (let i=13;i<w-28;i+=49) {
      block(ctx,x+i,y+9,31,h-18,'#c2cdba','#edf0d7','#829895',3);
      ctx.fillStyle = '#f5ead3';
      ctx.fillRect(x+i+3,y+11,25,14);
      ctx.fillStyle = '#779d9b';
      ctx.fillRect(x+i+3,y+28,25,h-41);
      line(x+i-2,y+23,x+i-2,y+h-12,'#a1bfc0',2);
    }
  }
  for (const x of [28,W-52]) for (const y of [241,382]) {
    ctx.fillStyle = '#334b49';
    ctx.fillRect(x,y,24,20);
    ctx.fillStyle = '#dd6a63';
    ctx.fillRect(x+9,y+3,6,14);
    ctx.fillRect(x+5,y+7,14,6);
  }
  ctx.strokeStyle = '#1b2a2b';
  ctx.lineWidth = 12;
  ctx.strokeRect(8,8,W-16,H-16);
  cacheScenery();
}

function drawFieldExit({x,y,remaining=portalSeconds}) {
  const steady = record.career.reducedMotion;
  const pulse = steady ? 0 : Math.sin(animation*3)*3;
  ctx.save();
  ctx.translate(x,y);
  glow(0,-18,80,'#8ce9c87d');
  ctx.fillStyle = '#102823';
  ctx.fillRect(-28,-34,56,37);
  ctx.strokeStyle = '#b6ffe1';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(-28,5);
  ctx.lineTo(-28,-19);
  ctx.ellipse(0,-19,28,29,0,Math.PI,TAU);
  ctx.lineTo(28,5);
  ctx.stroke();
  ctx.strokeStyle = '#58bd9b';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(0,5,34+pulse,12,0,0,TAU);
  ctx.stroke();
  for (const j of [0,9]) {
    line(-8,-7+j,0,-15+j,'#ebffed',3);
    line(0,-15+j,8,-7+j,'#ebffed',3);
  }
  ctx.font = 'bold 16px monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#e6ffeb';
  ctx.fillText(`PORTAL · ${Math.ceil(remaining)}s`,0,-56);
  ctx.restore();
  ctx.save();
  ctx.strokeStyle = '#ffe0a0';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x,y,36,-Math.PI/2,-Math.PI/2+TAU*(remaining/portalSeconds));
  ctx.stroke();
  ctx.restore();
}
