'use strict';

const throwables = {
  grenade:{name:'Grenade',color:'#e5bc69',glyph:'●',range:385,radius:105,damage:108},
  molotov:{name:'Molotov cocktail',color:'#ff8b56',glyph:'✹',range:360,radius:91,damage:31,zone:'fire'},
  brick:{name:'Brick',color:'#d99679',glyph:'▰',range:325,radius:34,damage:82,stun:1.15},
  stink:{name:'Poop',color:'#a5bf64',glyph:'≋',range:320,radius:116,damage:12,zone:'stink'},
  launcher:{name:'Launcher shell',color:'#ffba68',glyph:'●',range:490,radius:108,damage:112},
  cat:{name:'Cat bomb',color:'#ffb8e7',glyph:'✦',range:460,radius:123,damage:86,zone:'fire'}
};
const secondarySlots = ['grenade','molotov','brick','stink'];
const perks = [
  {xp:0,name:'Survivor kit',detail:'Two grenades and two bricks at the start of a run.'},
  {xp:100,name:'Flak jacket',detail:'Start with 15 armor.'},
  {xp:260,name:'Ammo mule',detail:'Start with 24 extra reserve rounds.'},
  {xp:500,name:'Hard to kill',detail:'Start with 12 more maximum HP.'},
  {xp:850,name:'Speed loader',detail:'Reload 18% faster.'},
  {xp:1300,name:'Demolition kit',detail:'Start with a Molotov and an extra grenade.'},
  {xp:1900,name:'Quick feet',detail:'Move 8% faster.'}
];
const combatLines = {
  opening:'Relay is live. They heard us.',
  streak:'Keep the channel open. They keep coming.',
  boss:'That one is the broadcast. Do not stand still.',
  ambush:'Something just stepped off the frequency.',
  break:'Outpost in sight. Count your rounds.'
};

function rankAt(xp) {
  return perks.filter(perk=>perk.xp<=xp).length;
}

function awardExperience(amount) {
  const before = rankAt(record.xp);
  record.xp += amount;
  const level = rankAt(record.xp);
  if (level > before) {
    run.perkNotice = `LV ${level} · ${perks[level-1].name}`;
    run.perkTime = 7;
    tone(250,880,.45,.08);
  }
  saveRecord();
}

function bark(event,force = false) {
  if (!force && run.dialogueTime > 0) return;
  run.dialogue = combatLines[event];
  run.dialogueTime = event === 'boss' ? 6.5 : 4.2;
  run.dialogueEvent = event;
  run.dialogueSpeaker = 'operator';
}

function positionSpeech(camera) {
  const speech = $('speech');
  const text = $('speechText');
  if (mode !== 'play' || !(run?.dialogueTime > 0) || !run.dialogue) {
    speech.hidden = true;
    return;
  }
  const actor = run.dialogueSpeaker === 'trader' && visitRoom()
    ? {...visitRoom().point,y:visitRoom().point.y-85,r:18,angle:0}
    : run.squad.find(op => !op.dead && op.p.hp > 0)?.p || run.p;
  const sx = canvas.clientWidth / W;
  const sy = canvas.clientHeight / H;
  const left = canvas.offsetLeft;
  const top = canvas.offsetTop;
  const right = left + canvas.clientWidth;
  const bottom = top + canvas.clientHeight;
  const x = left + (actor.x-camera.x)*sx;
  const y = top + (actor.y-camera.y)*sy;
  const gap = Math.max(13,(actor.r+7)*sx);
  const speaker = {relay:'Relay',trader:'Trader'}[run.dialogueSpeaker];
  const copy = speaker ? `${speaker} · ${run.dialogue}` : run.dialogue;
  if (text.textContent !== copy) text.textContent = copy;
  speech.hidden = false;
  const available = Math.max(right-x,x-left) - gap - 7;
  speech.style.maxWidth = `${clamp(available,124,230)}px`;
  const width = speech.offsetWidth;
  const height = speech.offsetHeight;
  const toRight = x-left < width+gap+7 || (Math.cos(actor.angle)<0 && right-x >= width+gap+7);
  speech.classList.toggle('speech-right',toRight);
  speech.style.left = `${clamp(toRight ? x+gap : x-gap-width,left+7,right-width-7)}px`;
  speech.style.top = `${clamp(y-height-5,top+7,bottom-height-7)}px`;
}

function canInteractVisit(op) {
  const room = visitRoom();
  return mode === 'play' && room && !run.visit.claimed && op && !op.dead && op.p.hp > 0 &&
    distance(op.p,room.point) <= room.reach;
}

function interactVisit(op) {
  if (!canInteractVisit(op)) return;
  run.visit.claimed = true;
  if (run.visit.kind === 'merchant') {
    tone(260,415,.14,.046);
    finishWave();
  } else {
    run.visit.settle = .65;
    tone(320,670,.25,.06,'triangle');
  }
}

function stepVisit(dt) {
  if (run.visit.claimed) {
    run.visit.settle -= dt;
    if (run.visit.settle <= 0) finishWave();
    return;
  }
  for (const op of livingOps()) {
    const heading = op.intent?.move;
    if (!heading || !(heading.x || heading.y)) continue;
    move(op.p,heading.x*op.p.speed*dt,heading.y*op.p.speed*dt);
    op.p.angle = Math.atan2(heading.y,heading.x);
  }
  if (guestInput.interact) {
    guestInput.interact = false;
    interactVisit(run.squad[1]);
  }
}

function positionVisitAction(camera) {
  const button = $('visitAction');
  const op = run?.squad?.[DFNet.role === 'guest' ? 1 : 0];
  const available = canInteractVisit(op);
  button.hidden = !available;
  if (!available) return;
  const {point,action} = visitRoom();
  const x = canvas.offsetLeft+(point.x-camera.x)*canvas.clientWidth/W;
  const y = canvas.offsetTop+(point.y-camera.y)*canvas.clientHeight/H;
  const copy = `E · ${action}`;
  if (button.textContent !== copy) button.textContent = copy;
  button.style.left = `${x}px`;
  button.style.top = `${y}px`;
}

function saveRunResult() {
  const score = (run.score || 0) + run.cleared*1000 + run.bestStreak*10;
  if (score > 0) {
    record.scores.push({score,wave:run.wave,kills:run.kills,hero:heroes[run.hero].name});
    record.scores.sort((a,b)=>b.score-a.score || b.wave-a.wave || b.kills-a.kills);
    record.scores.length = Math.min(10,record.scores.length);
  }
  return score;
}

function openRecords(daily = false) {
  const scores = daily ? sessionSave.dailyScores : record.scores;
  $('recordsHeading').textContent = daily ? 'Daily leaderboard' : `${heroes[selectedHero].name} · Local leaderboard`;
  for (const section of $('recordsDialog').querySelectorAll('section')) section.hidden = daily;
  const rows = $('scoreRows');
  rows.replaceChildren();
  $('scoreEmpty').hidden = scores.length > 0;
  for (const [index,entry] of scores.entries()) {
    const row = document.createElement('tr');
    for (const value of [index+1,entry.hero,entry.wave,entry.kills,entry.score.toLocaleString()]) {
      const cell = document.createElement('td');
      cell.textContent = value;
      row.append(cell);
    }
    rows.append(row);
  }
  const list = $('perkList');
  list.replaceChildren();
  const level = rankAt(record.xp);
  $('profileRank').textContent = `Level ${level} · ${record.xp.toLocaleString()} lifetime XP`;
  for (const [i,perk] of perks.entries()) {
    const row = document.createElement('li');
    row.textContent = `Level ${i+1} · ${perk.name} · ${perk.detail} ${level>i ? 'Unlocked' : perk.xp+' XP required'}`;
    list.append(row);
  }
  if (typeof fillCareerLists === 'function') fillCareerLists();
  $('recordsDialog').showModal();
}

function cycleThrowable() {
  if (mode !== 'play') return;
  const current = secondarySlots.indexOf(run.secondary);
  for (let i=1;i<=secondarySlots.length;i++) {
    const key = secondarySlots[(current+i)%secondarySlots.length];
    if (run.throwStock[key]) { run.secondary = key; break; }
  }
  updateHud();
}

function throwSecondary() {
  if (mode !== 'play' || run.throwDelay || !run.throwStock[run.secondary]) return;
  const range = throwables[run.secondary].range;
  const target = run.enemies.filter(enemy=>enemy.hp>0 && !isCloaked(enemy) && distance(run.p,enemy)<=range)
    .sort((a,b)=>distance(run.p,a)-distance(run.p,b))[0];
  launchThrowable(run.secondary,target,.32);
  run.throwStock[run.secondary]--;
  run.throwDelay = .52;
  if (!run.throwStock[run.secondary]) cycleThrowable();
  updateHud();
}

function launchThrowable(kind,target,travel,origin = run.p,trigger) {
  const p = origin;
  const spec = throwables[kind];
  const targetAngle = target ? Math.atan2(target.y-p.y,target.x-p.x) : p.angle;
  const range = target ? Math.min(spec.range,distance(p,target)) : 205;
  const x = clamp(p.x+Math.cos(targetAngle)*range,24,W-24);
  const y = clamp(p.y+Math.sin(targetAngle)*range,24,H-24);
  run.thrown.push({kind,fromX:p.x,fromY:p.y,x,y,time:travel,travel,trigger});
  tone(280,95,.13,.035);
}

function projectileBlast(spot,prop,trigger) {
  const {radius,damage,color} = prop;
  run.blastRings.push({x:spot.x,y:spot.y,life:.36,radius,color});
  burst(spot.x,spot.y,color,24);
  for (const enemy of run.enemies) {
    const d = distance(enemy,spot);
    if (enemy.hp <= 0 || d>radius+enemy.r || !clearShot(spot,enemy)) continue;
    hurtEnemy(enemy,damage*(1-.47*Math.min(1,d/radius)),trigger);
    enemy.hit = .19;
    if (d < radius * .55) flay(enemy);
    if (prop.stun) enemy.stun = prop.stun;
  }
  const barrel = run.barrels.find(drum=>!drum.spent && distance(drum,spot)<radius && clearShot(spot,drum));
  if (barrel && radius>=85 && !prop.zone) explodeBarrel(barrel);
  tone(95,34,.34,.135,'sawtooth');
}

function updateThrowables(dt) {
  run.throwDelay = Math.max(0,run.throwDelay-dt);
  run.thrown = run.thrown.filter(shot=>{
    shot.time -= dt;
    if (shot.time>0) return true;
    const spec = throwables[shot.kind];
    // An arc can clear cover, but its effect must start on open ground.
    let fraction = 1;
    while (fraction>.02 && obstacles.some(box=>overlaps(shot.x,shot.y,3,box))) {
      fraction -= .08;
      shot.x = shot.fromX+(shot.x-shot.fromX)*fraction;
      shot.y = shot.fromY+(shot.y-shot.fromY)*fraction;
    }
    projectileBlast(shot,spec,shot.trigger);
    if (spec.zone) {
      run.zones.push({x:shot.x,y:shot.y,r:spec.radius,color:spec.color,
        kind:spec.zone,time:spec.zone==='fire'?4.8:5.8,phase:roll()*TAU,trigger:shot.trigger});
    }
    return false;
  });
  run.zones = run.zones.filter(zone=>(zone.time-=dt)>0);
}

function drawThrowables() {
  for (const zone of run.zones) {
    glow(zone.x,zone.y,zone.r,zone.color+'60');
    ctx.strokeStyle = zone.color+'82';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(zone.x,zone.y,zone.r,0,TAU);
    ctx.stroke();
    for (let i=0;i<9;i++) {
      const a = zone.phase+i*TAU/9+animation*.3;
      const r = zone.r*(.4+.42*Math.sin(i*1.9+animation)*Math.sin(i*1.9+animation));
      dot(zone.x+Math.cos(a)*r,zone.y+Math.sin(a)*r,3+Math.sin(animation*9+i)*1.4,zone.color);
    }
  }
  for (const shot of run.thrown) {
    const f = 1-shot.time/shot.travel;
    const x = shot.fromX+(shot.x-shot.fromX)*f;
    const y = shot.fromY+(shot.y-shot.fromY)*f;
    dot(x,y,5,'#0c131299');
    ctx.fillStyle = throwables[shot.kind].color;
    ctx.font = 'bold 19px monospace';
    const top = y-Math.sin(f*Math.PI)*38;
    if (shot.kind === 'cat') {
      ctx.fillRect(x-7,top-5,14,10);
      ctx.fillRect(x-7,top-9,4,5);
      ctx.fillRect(x+3,top-9,4,5);
      ctx.fillStyle = '#47304d';
      ctx.fillRect(x-4,top-2,2,2);
      ctx.fillRect(x+2,top-2,2,2);
    } else ctx.fillText(throwables[shot.kind].glyph,x-5,top);
  }
}
