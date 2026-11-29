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
const radioMoments = {
  stray:{label:'Stray signal',once:true,priority:2,lines:['Good boy? That cat stole my job.']},
  gatekeeper:{label:'Boss sighted',priority:2,seconds:5,lines:[
    'I haven’t seen a bush burn like that since my sister… well… never mind.'
  ]},
  boss:{label:'Boss sighted',priority:2,seconds:4,lines:[
    'What’s eating this guy?', 'Funny killing you here.'
  ]},
  death:{label:'Signal lost',priority:3,seconds:4,lines:['Well, guess I’m dying.']},
  streak:{label:'Kill streak',lines:[
    'Gotta kill them all!', 'I hope I have bleach at home.', 'Funny killing you here.'
  ],operatorLines:{2:'Woof. Woof.',3:'Is Arby’s opening soon?'}},
  familiar:{label:'Friendly face?',once:true,lines:['Grandma? Is that you?!']},
  shade:{label:'Contact',once:true,seconds:4.5,lines:['Snake? Snake?! I think I see a Snaaaaaake!']},
  execution:{label:'Knife finish',once:true,lines:['I guess the silent treatment is gonna work this time.']},
  lost:{label:'Off course',once:true,seconds:5,lines:['This is like that show, Lost. You know, because I’m lost.']},
  barrel:{label:'Barrel chain',once:true,lines:['Boom goes the barrel, baby.']},
  ammo:{label:'Out of ammo',once:true,seconds:4.5,lines:['Did I fire six shots, or only five? Wait, am I high?']},
  portal:{label:'Exit found',priority:2,seconds:4.5,once:true,lines:['A portal. On the ground. I guess I go in it?']}
};
const radioGap = 14;

function rankAt(xp) {
  return DFCharacters.xp.filter(min=>min<=xp).length;
}

function awardExperience(amount) {
  const before = rankAt(record.xp);
  record.xp += amount;
  const level = rankAt(record.xp);
  if (level > before) {
    run.perkNotice = `LV ${level} · Growth point earned`;
    run.perkTime = 7;
    rewardSound('success');
  }
  saveRecord();
}

function currentRadio() {
  const call = run?.radioCall;
  return call && Object.hasOwn(radioMoments,call.event) && radioMoments[call.event].lines[call.index] &&
    (call.event === 'death' || call.until > run.elapsed) ? call : null;
}

function reactOnRadio(event) {
  if (mode !== 'play' || !run) return;
  const moment = radioMoments[event];
  const priority = moment.priority ?? 1;
  const memory = run.radioMemory ??= {counts:{}};
  const count = memory.counts[event] || 0;
  if (moment.once && count) return;
  const active = currentRadio();
  if (active && priority <= (radioMoments[active.event].priority ?? 1)) return;
  if (priority === 1 && (run.elapsed < 6 || memory.wave === run.wave ||
      run.elapsed - (memory.lastAt ?? -radioGap) < radioGap)) return;
  if (priority === 1) memory.wave = run.wave;
  memory.lastAt = run.elapsed;
  memory.counts[event] = count + 1;
  run.radioCall = {event,index:count % moment.lines.length,until:run.elapsed+(moment.seconds ?? 3.8)};
}

function paintRadio() {
  const dock = $('radioDock');
  const panel = $('speech');
  const call = currentRadio();
  const death = call?.event === 'death';
  dock.hidden = !['play','final-hit'].includes(mode);
  const visible = !dock.hidden && !attackPressure() && call && (mode === 'play' || death);
  panel.hidden = !visible;
  const live = $('radioLive');
  if (!visible) {
    if (live.textContent) live.textContent = '';
    return;
  }
  const hero = run.squad[DFNet.role === 'guest' ? 1 : 0]?.hero ?? run.hero;
  const name = heroes[hero].name;
  const moment = radioMoments[call.event];
  const line = moment.operatorLines?.[hero] ?? moment.lines[call.index];
  const key = `${hero}:${call.event}:${call.index}`;
  if (panel.dataset.call !== key) {
    panel.dataset.call = key;
    panel.dataset.event = call.event;
    $('speechPortrait').className = `roster-portrait ${heroes[hero].portrait || name.toLowerCase()}`;
    $('speechOperator').textContent = name;
    $('speechEvent').textContent = moment.label;
    $('speechText').textContent = line;
  }
  const announcement = `${name} · ${line}`;
  if (live.textContent !== announcement) live.textContent = announcement;
}

function canInteractVisit(op) {
  const room = visitRoom();
  return mode === 'play' && room && !run.visit.claimed && op && !op.dead && op.p.hp > 0 &&
    distance(op.p,room.point) <= room.reach;
}

function interactVisit(op) {
  if (!canInteractVisit(op)) return;
  run.visit.claimed = true;
  if (run.visit.kind === 'treasure') {
    rewardSound('chest');
    if (run.route.mimic) {
      startPendingFight();
      run.route={...run.route,mimicFight:true};
      const at=entryPoint(enemyStats.brawler.r);
      addEnemy('brawler',at.x,at.y);
      run.airdropNotice={text:'Mimic ambush · Clear for 72 credits',until:run.elapsed+5};
      return;
    }
    changeCredits(run.route.cache || 36);
    run.cacheAudioPending=true;
    run.visit.settle = DFAudio.rewards.cacheSettle;
    DFOverhaul.saveCheckpoint(run,record);
  } else finishWave();
}

function stepVisit(dt) {
  if (run.route.mimic && trained('nose') && !run.visit.warned && distance(run.p,visitRoom().point)<150) {
    run.visit.warned=true;run.airdropNotice={text:'Toast growls at the chest.',until:run.elapsed+5};
    tone(90,46,.42,.12,'sawtooth');
  }
  if (run.visit.kind === 'treasure' && run.visit.claimed) {
    run.visit.settle -= dt;
    if (run.visit.settle <= 0) showCacheRoute();
    return;
  }
  for (const op of livingOps()) {
    const heading = op.intent?.move;
    if (!heading || !(heading.x || heading.y)) continue;
    const from={x:op.p.x,y:op.p.y};
    move(op.p,heading.x*op.p.speed*dt,heading.y*op.p.speed*dt);
    footstepSound(op,from);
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
  const x = canvas.offsetLeft+(point.x-camera.x)*canvas.clientWidth/(camera.viewWidth || W);
  const y = canvas.offsetTop+(point.y-camera.y)*canvas.clientHeight/H;
  const copy = `F · ${action}`;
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
  const points=level-1-Object.values(record.career.tree).reduce((a,b)=>a+b,0);
  $('profileRank').textContent += ' · '+points+' unspent Growth points';
  for (const [branch,section] of Object.entries(DFCharacters.roster[selectedHero].branches)) {
    const row=document.createElement('li');
    const rank=record.career.tree[branch];
    row.textContent=section.title+' · '+rank+'/4'+(rank?' · '+section.nodes[rank-1].name:'');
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
    if(!prop.stun && prop.zone!=='stink') roleBlast(enemy,damage*(1-.47*Math.min(1,d/radius)));
    hurtEnemy(enemy,damage*(1-.47*Math.min(1,d/radius)),trigger);
    if (trigger?.feedback && !trigger.arced) {
      trigger.arced=true;
      chainBullet(enemy,{chain:trigger.feedback,damage,trigger});
    }
    enemy.hit = .19;
    if (d < radius * .55) flay(enemy);
    if (prop.stun) enemy.stun = prop.stun;
  }
  const barrel = run.barrels.find(drum=>!drum.spent && distance(drum,spot)<radius && clearShot(spot,drum));
  if (barrel && radius>=85 && !prop.zone) explodeBarrel(barrel);
  if(!prop.stun && !prop.zone)sampleSound(prop===throwables.grenade || prop===throwables.launcher ? 'grenade':'heavyBlast',spot);
  else tone(95,34,.34,.135,'sawtooth');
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
      run.zones.push({x:shot.x,y:shot.y,r:spec.radius,color:spec.zone==='fire' ? enemySignals.fire : enemySignals.gas,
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
    ctx.fillStyle = enemySignals.playerShot;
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
