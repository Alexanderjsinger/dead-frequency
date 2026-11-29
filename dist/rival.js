'use strict';

function careerHunt(){
  return run && !run.daily && !run.practice && !run.god && DFNet.role!=='guest';
}

function threatOwner(enemy){
  return enemy.killer || {type:enemy.type,actorId:enemy.actorId,rivalId:enemy.rival?.id || null};
}

function creditedKiller(threat){
  if(threat?.killer)return threat.killer;
  return threat && Object.hasOwn(enemyStats,threat.type) ? threatOwner(threat) : null;
}

function huntWave(type,deathWave){
  if(type==='drifter')return 2;
  if(guests.includes(type))return 6;
  if(type==='packRaptor')return 20;
  if(type==='sailor')return rivalRules.sailorWave;
  if(type==='phantom')return rivalRules.phantomWave;
  const boss=DFWaves.waves.find(entry=>entry.boss && [entry.boss.type,entry.boss.partner].includes(type));
  if(boss)return boss.wave;
  const intro=Object.entries(DFWaves.openings).find(([,groups])=>groups.flat().some(spec=>(spec.type || spec)===type));
  if(intro)return Number(intro[0]);
  const first=DFWaves.waves.find(entry=>entry.mix[type]);
  return Math.max(2,first?.wave || deathWave);
}

function beginHunt(){
  const rival=record.career.rival;
  if(!careerHunt() || !rival || !Object.hasOwn(enemyStats,rival.type))return;
  const serial=run.treeState.serial;
  run.rivalHunt={id:serial+'/'+rival.id,runId:serial,rival:{...rival},seed:(rival.seed^run.seed)>>>0,
    wave:huntWave(rival.type,rival.wave),state:'seeking',tracked:false,paidFee:0,
    fee:rivalRules.fee,bounty:rivalRules.bounty,trackedBounty:rivalRules.trackedBounty};
}

function noteRivalDeath(reason){
  if(reason!=='death' || !careerHunt() || !run.killer || !Object.hasOwn(enemyStats,run.killer.type))return;
  const career=record.career,previous=career.rival;
  if(previous && previous.id===run.killer.rivalId){
    previous.level=Math.min(rivalRules.maxLevel,previous.level+1);
  }else{
    // A dead Rival's lingering attack cannot create a duplicate of a paid target.
    if(run.killer.rivalId && run.rivalHunt?.state==='paid')return;
    const serial=run.treeState.serial || ('legacy-'+run.hero+'-'+run.seed);
    const seed=(run.seed ^ Math.imul(run.wave+career.completedSessions,2654435761))>>>0;
    career.rival={id:serial+'/'+run.killer.type,type:run.killer.type,seed,level:1,wave:run.wave,
      actorId:run.killer.actorId,name:rivalRules.names[seed%rivalRules.names.length],upgrade:'heavy hitter',origin:serial};
  }
  run.rivalEpilogue=career.rival.name+' remembers you · Lv '+career.rival.level;
}

function markHuntedEnemy(e){
  const h=run.rivalHunt;
  if(!h || h.state!=='seeking' || h.wave!==run.wave || h.rival.type!==e.type)return;
  // Debut groups teach the ordinary version first. The scheduled director slot follows.
  if(run.openingActive && !bosses.includes(e.type))return;
  h.state='alive';e.rival={...h.rival};
  e.hp=e.maxHp=Math.ceil(e.maxHp*rivalRules.hp);
  huntNotice(e.rival.name+' · Heavy hitter Lv '+e.rival.level);
  e.tauntUntil=run.elapsed+rivalRules.notice;
  tone(138,48,.24,.06,'sawtooth');
}

function rivalDefeated(e){
  const h=run.rivalHunt;
  if(!h || !e.rival || e.rival.id!==h.rival.id || h.state!=='alive')return;
  h.state='earned';
  huntNotice('Bounty earned · '+huntPayout(h)+' credits');
}

function huntPayout(h){return h.tracked?h.trackedBounty:h.bounty;}
function huntNotice(text){
  run.huntNotice={text,until:run.elapsed+rivalRules.notice};
}

function bankHunt(){
  const h=run.rivalHunt;
  if(!careerHunt() || h?.state!=='earned')return;
  h.state='paid';h.paidWave=run.wave;
  if(record.career.rivalReceipt?.id===h.id)return;
  const amount=huntPayout(h);
  record.credits+=amount;
  run.creditsEarned=(run.creditsEarned||0)+amount;
  record.career.rivalReceipt={id:h.id,amount};
  if(record.career.rival?.id===h.rival.id)record.career.rival=null;
  huntNotice('Bounty banked · +'+amount+' credits');
}

function buyHunt(){
  const h=run?.rivalHunt;
  if(mode!=='outpost' || !careerHunt() || h?.state!=='seeking' || h.tracked || record.credits<h.fee)return;
  record.credits-=h.fee;run.spent+=h.fee;run.tripSpent+=h.fee;
  h.tracked=true;h.paidFee=h.fee;
  DFOverhaul.saveCheckpoint(run,record);
  refreshShopStatus();renderContacts();
  if(DFNet.role==='host')DFNet.send({t:'phase',mode,label:'OUTPOST',hunt:huntSummary(h),detail:'Host is preparing for the next room.'});
}

function sellFinds(){
  if(mode!=='outpost' || !run || DFNet.role==='guest')return;
  const price=findsValue();
  if(!price)return;
  run.stock.amber=run.stock.fossil=0;
  changeCredits(price);
  run.findsReceipt={wave:run.wave,price};
  DFOverhaul.saveCheckpoint(run,record);
  refreshShopStatus();renderContacts();
}
function findsValue(){
  return (run.stock.amber||0)*rivalRules.sale.amber+(run.stock.fossil||0)*rivalRules.sale.fossil;
}

function huntSummary(h){
  if(!h || (!h.tracked && h.state!=='paid'))return '';
  return h.state==='paid'?'Bounty banked · +'+huntPayout(h)+' cr':'◎ '+h.rival.name+' · W'+h.wave+' · '+huntPayout(h)+' cr';
}

function renderContacts(){
  const h=run.rivalHunt,track=$('trackRival'),sale=$('sellFinds');
  track.hidden=!h || (h.state!=='seeking' && !(h.state==='paid' && h.paidWave===run.wave));
  if(!track.hidden){
    track.textContent=h.state==='paid'?'Bounty banked · '+huntPayout(h)+' cr':
      (h.tracked?'Tracked':'Assassin · Track')+' '+h.rival.name+' · W'+h.wave+' · '+
      (h.tracked?h.paidFee+' cr paid':h.fee+' cr fee')+' · '+h.trackedBounty+' cr bounty'+(h.tracked?'':' ('+h.bounty+' untracked)');
    track.title='Heavy hitter Lv '+h.rival.level+' · Untracked kill pays '+h.bounty+' credits';
    track.disabled=h.tracked || h.state==='paid' || record.credits<h.fee || !careerHunt();
  }
  const value=findsValue();
  sale.hidden=!value && run.findsReceipt?.wave!==run.wave;
  sale.disabled=!value || DFNet.role==='guest';
  sale.textContent=value?'Archaeologist · Sell '+(run.stock.amber||0)+' amber and '+(run.stock.fossil||0)+' fossils · '+value+' cr':
    'Finds sold · +'+(run.findsReceipt?.price||0)+' cr';
}

function scheduledHunt(){
  const h=run.rivalHunt;
  if(h?.state!=='seeking' || run.wave!==h.wave || run.openingActive || bosses.includes(h.rival.type) || h.rival.type==='packRaptor')return null;
  return h;
}

function stepContacts(dt){
  if(run.visit || run.openingActive || run.wave<rivalRules.phantomWave || run.phantomCalled || DFWaves.wave(run.wave).boss)return;
  if(!run.stallWatch || run.kills!==run.stallWatch.kills || livingOps().some((op,i)=>!run.stallWatch.points[i] || distance(op.p,run.stallWatch.points[i])>rivalRules.progressDistance)){
    run.stallWatch={points:livingOps().map(op=>({x:op.p.x,y:op.p.y})),kills:run.kills,time:0};
  }
  run.stallWatch.time+=dt;
  if(run.stallWatch.time<rivalRules.stall || !run.enemies.some(e=>e.hp>0))return;
  const point=entryPoint(rivalRules.phantom.r);
  if(point){addEnemy('phantom',point.x,point.y,true);run.phantomCalled=true;huntNotice('Dead air · The Phantom heard you');}
}

function stepContactEnemy(e,op,dt){
  const sailor=e.type==='sailor',gap=distance(e,op.p);
  const range=sailor?rivalRules.bottleRange:rivalRules.phantomReach;
  const angle=Math.atan2(op.p.y-e.y,op.p.x-e.x);
  if(sailor && !e.hostile){
    if(e.hp<e.maxHp || gap<rivalRules.bottleRange){
      e.hostile=true;e.recovery=rivalRules.bottleRecovery;huntNotice('Drunk Sailor · Last call');
    }else approachBoss(e,op.p,dt);
    return;
  }
  if(e.windup>0){
    e.windup=Math.max(0,e.windup-dt);
    if(e.windup)return;
    for(const other of livingOps())if(distance(e.marker,other.p)<(sailor?rivalRules.bottleRadius:rivalRules.phantomReach) && clearShot(e.marker,other.p))
      damagePlayer(e.damage,other,sailor?'Drunk Sailor bottle':'Phantom grasp',e);
    e.intent=null;e.recovery=sailor?rivalRules.bottleRecovery:rivalRules.phantomRecovery;return;
  }
  if(e.recovery>0){e.recovery=Math.max(0,e.recovery-dt);return;}
  if(gap>range || !clearShot(e,op.p)){approachBoss(e,op.p,dt);return;}
  e.angle=e.attackAngle=angle;e.intent=sailor?'bottle':'grasp';
  e.marker=sailor?{x:op.p.x,y:op.p.y}:{x:e.x,y:e.y};
  e.windup=sailor?rivalRules.bottleTell:rivalRules.phantomTell;
}

function drawContactTell(e){
  const sailor=e.type==='sailor',p=e.marker;
  ctx.save();ctx.strokeStyle=enemySignals.attack;ctx.lineWidth=3;
  ctx.beginPath();ctx.arc(p.x,p.y,sailor?rivalRules.bottleRadius:rivalRules.phantomReach,0,TAU);ctx.stroke();
  if(sailor){
    const t=1-e.windup/rivalRules.bottleTell;
    const x=e.x+(p.x-e.x)*t,y=e.y+(p.y-e.y)*t-60*Math.sin(Math.PI*t);
    line(x-3,y+5,x+3,y-5,'#9dc796',6);
  }
  ctx.restore();
}

// The review URL owns a separate persistent profile so reload exercises the real
// checkpoint code. Seed one post-loss stop only on the first visit.
function openHuntReview(){
  if(checkpointFor()){resumeOperator();return;}
  if(sessionSave.careerMenuUnlocked)return;
  const demo=DFSessionStore.read(sessionSave,selectedHero);
  demo.credits=30;demo.career.completedSessions=1;
  demo.career.rival={id:'review/drifter',origin:'review',type:'drifter',wave:1,seed:32,level:1,
    name:rivalRules.names[0],upgrade:'heavy hitter'};
  sessionSave.careerMenuUnlocked=true;
  DFSessionStore.commit(profileStorage,sessionSave,selectedHero,demo,null);
  begin({seed:48291});run.cleared=1;run.stock.amber=1;run.stock.fossil=1;
  openOutpost();
}
