'use strict';

function statsForRun() {
  return {shots:0,hits:0,kills:0,streak:0,dealt:0,taken:0};
}

function trackCombat(key,amount=1) {
  if (!run?.fightStats || !amount) return;
  run.fightStats[key] += amount;
  run.runStats[key] += amount;
}

function hurtEnemy(enemy,damage,shot,deadAirMultiplier=2) {
  if(enemy.type==='gatekeeper' && enemy.bossPhase===2)damage*=enemy.wet>0?bossRules.wetTaken:bossRules.heartTaken;
  if(enemy.type==='choir' && shot)damage*=enemy.bossPhase===0?bossRules.bunTaken:bossRules.pattyTaken;
  if(enemy.stalking>0)return;
  if(enemy.type==='broadcast' && enemy.bossPhase===2 && enemy.recovery>0)damage*=bossRules.broadcastRecoveryTaken;
  damage*=shot?.ambush || 1;
  if (enemy.elite && trained('scouting-report') && shot?.owner!==1) damage*=tuning.eliteDamage;
  if (run.overload?.name==='Dead air' && enemy.stun>0) damage*=deadAirMultiplier;
  const lost = Math.min(Math.max(0,enemy.hp),Math.max(0,damage));
  enemy.hp -= damage;
  if (!lost) return;
  if(enemy.type==='screamer' && enemy.intent==='call' && enemy.windup>0){
    enemy.intent=null;enemy.windup=0;enemy.recovery=enemyRoles.screamer.recover;
    enemy.silencedUntil=run.elapsed+roleRules.callCue;
  }
  if (enemy.hp<=0 && enemy.elite && shot?.closer && trained('deal-closed')) enemy.dealOwner=shot.owner;
  trackCombat('dealt',lost);
  if (shot && !shot.hit) {
    shot.hit = true;
    trackCombat('hits');
  }
}

function formatFight(stats = statsForRun()) {
  return [
    ['Shots',stats.shots],['Kills',stats.kills],['Best streak',stats.streak],
    ['Accuracy',stats.shots ? Math.round(stats.hits/stats.shots*100)+'%' : '—'],
    ['Damage dealt',Math.round(stats.dealt)],['Damage taken',Math.round(stats.taken)]
  ];
}

function showMetrics(host,rows) {
  host.replaceChildren(...rows.map(([label,value,art]) => {
    const tile = document.createElement('div');
    const name = document.createElement('dt');
    const data = document.createElement('dd');
    name.textContent = label;
    if (art?.startsWith('gun:')) data.append(shopArt(art.slice(4)), String(value));
    else if (art && DFArt.ready) {
      const icon = document.createElement('canvas');
      icon.width = icon.height = 32;
      if (DFArt.draw(icon.getContext('2d'), art, 16, 32)) {
        icon.className = 'station-art';
        icon.setAttribute('aria-hidden', 'true');
        data.append(icon, String(value));
      }
    }
    if (!data.childElementCount) data.textContent = value;
    tile.append(name,data);
    return tile;
  }));
}

function setDeviceStyle(id) {
  record.career.style = id;
  DFSessionStore.setStyle(profileStorage,sessionSave,id);
}

function checkpointFor(id = selectedHero) {
  return sessionSave.operators[id]?.checkpoint || null;
}

function selectCareer(id) {
  record = DFSessionStore.read(sessionSave,id);
}

function persistCheckpoint(snapshot,activeRecord) {
  if (!run?.daily && !run?.practice && !run?.god && !globalThis.DF_HEADLESS && DFNet.role !== 'guest') {
    DFSessionStore.commit(profileStorage,sessionSave,snapshot.hero,activeRecord,snapshot);
  }
}

function showTitle() {
  selectCareer(selectedHero);
  screen('title','JUNGLE / WAVES 1–5','DEAD FREQUENCY','The relay went dark. Something answered.','Play Solo');
}

function refreshRoster() {
  for (const button of rosterButtons) {
    const id = Number(button.dataset.hero);
    const profile = sessionSave.operators[id].record;
    const checkpoint = checkpointFor(id);
    const depth = Math.max(profile.best,checkpoint?.wave || 0);
    button.querySelector('.operator-progress').textContent = depth || profile.xp || profile.credits || sessionSave.careerMenuUnlocked ?
      `${checkpoint?'Continue · ':''}W${depth} · ${profile.credits} cr · LV ${rankAt(profile.xp)}` : id===3?DFOnboarding.ladder.find(entry=>entry.id==='starter-mack').teach:'';
    button.setAttribute('aria-pressed',String(id===selectedHero));
  }
  if (mode !== 'title') return;
  showOperatorBrief($('operatorBrief'),selectedHero,record.career.tree);
  if (treeLab) $('eyebrow').textContent='TREE TEST · Separate practice careers';
  const checkpoint = checkpointFor();
  $('continueButton').hidden = true;
  $('newRun').hidden = !checkpoint || playMode==='join';
  $('secondaryActions').hidden = $('newRun').hidden;
  $('newRun').textContent = 'New run';
  $('careerMenu').hidden = !sessionSave.careerMenuUnlocked;
  const points=rankAt(record.xp)-1-Object.values(record.career.tree).reduce((n,v)=>n+v,0);
  if ($('bunkerButton')) $('bunkerButton').textContent=points && !checkpoint ? 'Bunker · '+points+' Growth point'+(points===1?'':'s') : 'Bunker';
  $('records').textContent = sessionSave.careerMenuUnlocked ? careerLine() : '';
  $('action').textContent = playMode === 'join' ? 'Waiting on host' : practiceSettings() ? 'Start practice' : checkpoint ? 'Continue' :
    playMode === 'duo' ? 'Play local duo' : playMode === 'link' ? 'Start linked run' : 'Play Solo';
}

function resumeOperator() {
  const snap = checkpointFor();
  if (!snap) return;
  selectCareer(selectedHero);
  run = DFOverhaul.restore(snap,makeOperator,W);
  run.rng = makeRng(run.seed);
  run.tree = snap.tree || {...record.career.tree};
  run._vitals = record.career.vitals;
  run.meleeOwned = DFOverhaul.ownedBlades([...run.meleeOwned,...record.career.armory.owned]);
  setLoadout(run,snap.loadout ?? record.career.loadout);
  run.region = regionForWave(run.wave);
  arena = run.region.arena;
  obstacles = buildWaveCover();
  buildYard();
  if (snap.pendingExit) {
    run.drops = snap.pendingExit.drops || [];
    run.fightStats = run.lastRoom || statsForRun();
    run.resumingOutpost = false;
    collectFieldDrops(0,true);
    finishWave();
  } else if (snap.pendingBoss) showGatekeeperClear();
  else if (snap.pendingFight) {
    run.visit = {kind:run.route?.visit || 'merchant',claimed:true};
    if (run.visit.kind==='treasure') showCacheRoute();
    else openOutpost(true);
  } else {
    openOutpost();
    if (snap.resumeAtRoute) openRouteScreen();
  }
}

function requestDeploy() {
  if (!practiceSettings() && checkpointFor()) resumeOperator();
  else begin();
}

function showBunker(fromDebrief = false) {
  selectCareer(selectedHero);
  bunkerTab = 'guns';
  $('bunkerCatalog').checked = false;
  if (treeLab && !checkpointFor()) bunkerTab = 'growth';
  const action = checkpointFor() ? 'Continue run' : 'Go again';
  screen('bunker',heroes[selectedHero].name,'Bunker',
    fromDebrief ? 'Keep playing or spend credits on permanent upgrades.' : 'Gear and credits belong to '+heroes[selectedHero].name+'.', action);
}

function confirmNewRun() {
  screen('confirm','NEW RUN','Abandon current run?',
    'You keep credits and unlocks. Unsecured blueprints and run gear are lost.','Keep checkpoint');
}

function confirmQuit() {
  screen('confirm','QUIT RUN','End this run?',
    run.practice ? 'Practice progress is discarded.' : run.daily ? 'Quitting ends the Daily.' : 'You keep credits and unlocks. Unsecured blueprints and run gear are lost.','Keep playing');
}

function cancelConfirm() {
  if ($('eyebrow').textContent === 'NEW RUN') showTitle();
  else showPause();
}

function acceptConfirm() {
  if ($('eyebrow').textContent !== 'NEW RUN') { endRun('quit'); return; }
  const snap = checkpointFor();
  if (!snap) { showTitle(); return; }
  selectCareer(selectedHero);
  run = DFOverhaul.restore(snap,makeOperator,W);
  endRun('abandon');
  begin();
}

function showPause() {
  const depth = `${run.region.name} · Wave ${run.wave}`;
  const unsecured = run.unsecured?.length ? ` · ${run.unsecured.length} unsecured` : '';
  screen('pause','RELAY 09','Paused',`${depth}${unsecured}. ${loadoutSummary(run.loadout)}.`,'Resume');
}

let lastDebrief;
let hitTimer;
function endRun(reason) {
  if (!run || run.finalized || DFNet.role === 'guest') return;
  run.finalized = true;
  const firstDeath = reason === 'death' && !run.daily && !run.practice && !sessionSave.firstDeathSeen;
  const unsecured = [...(run.unsecured || [])];
  const previousBest = record.best;
  if (!run.daily && !run.practice) grantContracts();
  for(const e of run.enemies || [])if(e.hp<=0)rivalDefeated(e);
  bankHunt();noteRivalDeath(reason);
  const credits = record.credits;
  const gained = Math.max(0,record.xp-(run.startXp ?? record.xp));
  const gear = [...(run.owned || [])].filter(name=>!record.career.armory.owned.includes(name));
  const trials = (run.meleeOwned || []).filter(id=>!record.career.armory.owned.includes(id));
  const lost = [...gear,...trials.map(bladeName),...(run.bands || []).map(band=>DFArmory.bandFamilies[band]?.name+' band'),
    ...(run.distortions || []).map(id=>DFWaves.distortions.find(spec=>spec.id===id)?.name || id)];
  if (Object.values(run.stock || {}).some(Boolean)) lost.push('belt items');
  if (reason !== 'extract' && unsecured.length) lost.push(`${unsecured.length} unsecured blueprint${unsecured.length===1?'':'s'}`);
  const depth = `${regionForWave(run.wave).name} · W${String((run.wave-1)%DFWaves.total+1).padStart(2,'0')} · C${DFWaves.cycle(run.wave)}`;
  const hint = deathClue(run.lastHit);
  const daily = run.daily;
  const accounted = run.runStats || statsForRun();
  const score = liveScore();
  if (daily) {
    DFSessionStore.saveDaily(profileStorage,sessionSave,{hero:heroes[run.hero].name,score,wave:run.wave,kills:run.kills,seed:run.seed});
    selectCareer(selectedHero);
  } else if (run.practice) {
    selectCareer(selectedHero);
  } else {
    record.best = Math.max(record.best,run.wave);
    record.total += run.kills;
    record.career.completedSessions++;
    saveRunResult();
    if (reason === 'extract') DFOverhaul.extract(run,record);
    else DFOverhaul.onDeath(run,record);
    sessionSave.careerMenuUnlocked = true;
    if (reason === 'death') sessionSave.firstDeathSeen = true;
    DFSessionStore.commit(profileStorage,sessionSave,run.hero,record,null);
  }
  lastDebrief = {bounty:run.rivalHunt?.state==='paid'?huntPayout(run.rivalHunt):0,reason,firstDeath,unsecured,lost,depth,hint,credits,gained,previousBest,score,stats:accounted,
    seconds:Math.floor(run.elapsed || 0), wave:run.wave, daily, practice:run.practice, seed:run.seed,
    creditsEarned:run.creditsEarned,
    rank:rankAt(record.xp), contracts:Object.keys(record.career.contracts).length,
    mastery:Object.values(record.career.mastery).reduce((sum,kills)=>sum+kills,0),
    vitals:Object.values(record.career.vitals).reduce((sum,value)=>sum+value,0),cards:Object.keys(record.career.cards).length};
  if (reason === 'abandon') return;
  if (reason === 'death') reactOnRadio('death');
  if (reason === 'death' && !globalThis.DF_HEADLESS) {
    screen('final-hit','SIGNAL LOST','','');
    clearTimeout(hitTimer);
    hitTimer = setTimeout(showDeathCard,1000);
  } else if (reason === 'death') screen('dead');
  else showDebrief();
  if(reason==='death')sampleSound('death',null,{menu:true});
  else if(reason==='extract')rewardSound('success');
}

function deathClue(killer = 'arena hazard') {
  killer = killer.replace(/^Gatekeeper /,'Burning Bush ');
  const source = killer.replace(/ contact$/,'');
  const label = enemyNames[source] && killer.endsWith(' contact') ? enemyNames[source]+' close attack' : enemyNames[killer] || killer;
  const tip = {
    'Burning Bush charge':'Dodge sideways when the charge lane lights up.',
    'Burning Bush shock bolt':'Move between the bolts or get behind cover.',
    'Spitter acid bolt':'Break line of sight when the aim line appears.',
    'Cleaver Zombie lunge':'Step sideways when the two dashed lines appear.',
    'Raptor lunge':'Dodge across its path when the lane lights up.',
    'Pumpkin Head blast':'Leave the marked circle as soon as it drops.',
    'barrel blast':'Step away from red barrels before firing.',
    'pit damage':'Stay outside the lit rim of the pit.'
  }[killer] || Object.values(huntContacts).find(c=>label.toLowerCase().includes(c.name.replace(/^The /,'').toLowerCase()))?.tip || Object.entries(bossSheets).find(([id])=>label.startsWith(enemyNames[id]))?.[1].tip || Object.values(enemyRoles).filter(role=>label.startsWith(role.name)).sort((a,b)=>b.name.length-a.name.length)[0]?.tip || DFWaves.intros?.[source] || 'Keep an exit open.';
  return {label,tip};
}

function showDeathCard() {
  const d = lastDebrief;
  if (!d || !['dead','final-hit','debrief'].includes(mode)) return;
  const loss = d.lost.length ? 'Run gear expires.' : '';
  const gain = [d.creditsEarned ? `${d.creditsEarned} credits earned` : '',d.gained ? `+${d.gained} XP` : ''].filter(Boolean).join(' · ');
  const body = d.firstDeath ? `Downed by ${d.hint.label}. ${d.hint.tip} ${gain ? `Kept: ${gain}. ` : ''}${loss}`.trim() :
    `Downed by ${d.hint.label}. ${d.hint.tip}`;
  screen('dead',d.depth,'Signal lost',body+(run.rivalEpilogue?' '+run.rivalEpilogue: d.firstDeath?` Next goal: reach wave ${d.wave+1}.`:''),'Go again');
}

function showDebrief() {
  const d = lastDebrief;
  const title = d.reason === 'extract' ? 'Signal secured' : d.reason === 'quit' ? 'Run ended' : 'Debrief';
  screen('debrief',d.depth,title,'',d.daily?'Daily leaderboard':'Go again');
}

function showGatekeeperClear() {
  const name = run.rewardWeapon;
  const equipped = run.loadout?.[gunRole(name)];
  const canEquip = name !== equipped;
  screen('biome-clear','JUNGLE CLEARED','Burning Bush down','',canEquip?'Equip & go deeper':'Go deeper');
}

function continuePastGatekeeper(equip) {
  const reward = run.rewardWeapon;
  claimRunWeaponReward(equip && reward !== run.loadout?.[gunRole(reward)]);
  run.pendingBoss = false;
  run.resumeAtRoute = true;
  DFOverhaul.onOutpost(run,record);
  screen('biome-title','WAVE 06','Harbor','Long sightlines. Flank shields.','Open Harbor routes');
  if (!globalThis.DF_HEADLESS) setTimeout(openHarborRoutes,2000);
}

function openHarborRoutes() {
  if (mode !== 'biome-title') return;
  mode = 'outpost';
  openRouteScreen();
}

function startDaily(seed = Number(new Date().toISOString().slice(0,10).replaceAll('-',''))) {
  begin({daily:true,seed});
}

function loadoutSummary(loadout) {
  return [...gunRoles.map(role=>loadout?.[role]),loadout?.melee].filter(Boolean).map(bladeName).join(' · ') || 'Service pistol · Combat knife';
}

function magazineReadout() {
  const loaded = run.squad.map(op=>op.ammo).join(' · ');
  return `${loaded} / ${hasUnlimitedReserve() ? '∞' : run.reserve}`;
}

function refreshShopStatus(isBunker = false) {
  const baseHp = 100 + Math.min(5,Math.floor(record.total/25))*5;
  const vitalHp=Math.round(baseHp*(1+(record.career.vitals.vitality || 0)*.05));
  const scout=record.career.loadout.cards.includes('scout') ? [0,10,12,15][DF.artifactRank(record.career,'scout')] : 0;
  const coat=selectedHero===2 && record.career.tree.equipment>=2 ? Math.round(vitalHp*(tuning.coat-1)) : 0;
  const hp = isBunker ? (vitalHp+Math.max(scout,coat))+' starting' :
    run.squad.map(op=>`${Math.ceil(op.p.hp)}/${op.p.max}`).join(' · ');
  const loadout = isBunker ? record.career.loadout : {...run.loadout,melee:run.meleeId};
  const stock = isBunker ? `${record.career.armory.owned.length} unlocked` :
    `${run.stock.z} medkits · ${run.stock.x} plates · ${run.stock.c} ammo packs · ${Object.values(run.throwStock || {}).reduce((sum,n)=>sum+n,0)} throwables`;
  showMetrics($('stationStatus'),[['Credits',record.credits,isBunker || jungleRoom() ? 'ui.credit' : null],['Health',hp],
    ['Armor',isBunker?`Rank ${record.career.vitals.plating || 0}`:Math.ceil(run.armor || 0)],
    ...(!isBunker ? [['Ammo · loaded / reserve',magazineReadout()]] : []),
    ...(!isBunker && hasUnlimitedReserve() && !equippedGuns(run).every(hasUnlimitedReserve) ? [['Other guns’ reserve',run.reserve]] : []),
    [isBunker?'Cores':'Inventory', isBunker ? record.career.cores : stock,isBunker?'ui.core':null]]);
  showOperatorBrief($('stationBuild'),isBunker?selectedHero:run.hero,isBunker?record.career.tree:run.tree,isBunker?null:run);
  const kit=$('outpostSlots');
  kit.replaceChildren();
  for(const name of [...gunRoles.map(slot=>loadout[slot]),loadout.melee].filter(Boolean)){
    const chip=document.createElement('span');chip.className='build-chip';
    chip.append(shopArt(name),document.createTextNode((Object.hasOwn(weapons,name)?(gunRoles.indexOf(gunRole(name))+1)+' · ':'V · ')+bladeName(name)));
    kit.append(chip);
  }
  kit.title='Change equipment · three gun slots and one melee weapon';
  $('stationOwned').textContent = isBunker ? stock : '';
}

let bunkerTab = 'guns';
function renderBunkerOffers() {
  if (bunkerTab==='growth') { renderGrowth(); return; }
  const career = record.career;
  const stock = career.armory.owned;
  const equip = (slot,id) => { career.loadout[slot] = id; };
  const unlocked = item=> (record.best >= (item.depth || 1) || item.unlock==='start') &&
    (item.unlock!=='blueprint' || career.armory.blueprints.includes(item.id));
  const change = (price,apply) => {
    record.credits -= price;
    apply();
    if(price)rewardSound('success');
    saveRecord();
    renderBunkerOffers();
    $('action').focus();
  };
  const offers = [];
  const add = (name,price,preview,lock,onClick) => offers.push({name,price,preview,lock,onClick});
  if (bunkerTab === 'guns' || bunkerTab === 'blades') {
    const catalog = bunkerTab==='guns' ? DFArmory.guns : DFArmory.melee;
    const items = $('bunkerCatalog').checked ? catalog : catalog.filter(item=>stock.includes(item.id) || unlocked(item));
    if (items.length < 2 && !$('bunkerCatalog').checked) {
      const next = catalog.filter(item=>!stock.includes(item.id)).sort((a,b)=>a.depth-b.depth || a.cost-b.cost)[0];
      if (next && !items.includes(next)) items.push(next);
    }
    for (const item of items) {
      const slot = item.slot || 'melee';
      const owned = stock.includes(item.id);
      const equipped = career.loadout[slot]===item.id;
      const price = owned ? 0 : item.cost;
      const pending = item.unlock==='blueprint' && !career.armory.blueprints.includes(item.id) ? 'Secure its blueprint' : `Reach wave ${item.depth}`;
      const lock = equipped ? 'Equipped' : !owned && !unlocked(item) ? pending : record.credits < price ? 'More credits needed' : '';
      const detail = `${item.trait.replace(/[.]+$/,'')}.${!equipped && career.loadout[slot] ? ` Replaces ${career.loadout[slot]}.` : ''}`;
      add(item.name || item.id,owned?(equipped?'Equipped':'Equip'):`${price} credits · Own`,!owned && item.market && slot!=='melee' ? `${detail} Own every run. Field rental from ${item.id==='Rivet SMG'?30:item.market.cost} before discounts.` : detail,lock,
        ()=>change(price,()=>{ if (!owned) stock.push(item.id); equip(slot,item.id); }));
    }
  } else if (bunkerTab==='vitals') {
    for (const [id,spec] of Object.entries(DFArmory.vitals)) {
      const rank = career.vitals[id] || 0;
      const price = Math.round(spec.baseCredits*spec.growth**rank);
      add(spec.name,`${price} credits + 1 core`,`${spec.detail} Rank ${rank} → ${Math.min(rank+1,spec.ranks)}.`,
        !DFOverhaul.implementedVitals.has(id)?'Field effect pending':rank>=spec.ranks?'Max rank':!career.cores?'A core is required':record.credits<price?'More credits needed':'',
        ()=>{ if (DFOverhaul.buyVital(record,id)) { rewardSound('success'); saveRecord(); renderBunkerOffers(); $('action').focus(); } });
    }
  } else {
    for (const card of DFArmory.cards) {
      const active = career.loadout.cards.includes(card.id);
      add(card.name,active?'Unequip':'Equip',card.effect,artifactLock(card),()=>change(0,()=>toggleArtifact(card.id)));
    }
  }
  refreshShopStatus(true);
  $('bunkerTabs').querySelectorAll('button').forEach(button=>{
    button.setAttribute('aria-pressed',String(button.dataset.category===bunkerTab));
  });
  $('shop').replaceChildren(...offers.map(offer=>{
    const button = document.createElement('button');
    const label = document.createElement('strong');
    const price = document.createElement('span');
    const detail = document.createElement('small');
    label.textContent = offer.name;
    price.className = 'price';
    price.textContent = offer.price;
    detail.textContent = [offer.preview,offer.lock].filter(Boolean).join(' · ');
    button.append(shopArt(offer.name),label,price,detail);
    if (bunkerTab==='vitals' && offer.lock) button.disabled=true;
    button.dataset.offer = offer.lock ? 'preview' : 'ready';
    button.onclick = () => reviewOffer(offer.name,offer.price,[offer.lock,offer.preview].filter(Boolean).join(' · '),
      offer.lock ? null : offer.onClick);
    return button;
  }));
  const unlock = DFArmory.guns.filter(item=>item.unlock==='credits' && !stock.includes(item.id))
    .sort((a,b)=>a.cost-b.cost);
  const spotlight = unlock.find(item=>unlocked(item) && item.cost<=record.credits) || unlock.find(item=>item.id==='Rivet SMG') || unlock[0];
  $('catalogToggle').hidden = !['guns','blades'].includes(bunkerTab);
  $('bunkerSpotlight').textContent = bunkerTab === 'cards'
    ? `${career.loadout.cards.length} of ${DF.artifactLimit} artifacts equipped. Changes apply on your next deployment.`
    : spotlight && record.credits >= spotlight.cost ? `${spotlight.name || spotlight.id} · ${spotlight.cost} credits to own · Wallet ${record.credits}.` : spotlight ? `${spotlight.name || spotlight.id} · ${spotlight.cost} credits to own · ${spotlight.cost-record.credits} to go · Reach wave ${spotlight.depth}.` : '';
}

let offerAction;
let offerButton;
function reviewOffer(name,price,detail,commit) {
  offerAction = commit;
  offerButton = document.activeElement;
  $('offerTitle').textContent = name;
  $('offerDetail').textContent = `${price} · ${detail}`;
  $('confirmOffer').hidden = !commit;
  $('cancelOffer').textContent = commit ? 'Back' : 'Done';
  $('offerDialog').showModal();
  $(commit ? 'confirmOffer' : 'cancelOffer').focus();
}

function closeOffer(commit = false) {
  const action = offerAction;
  const previous = offerButton;
  offerAction = offerButton = null;
  $('offerDialog').close();
  if (commit) action?.();
  else previous?.focus();
}

function renderSessionExtras(next) {
  const bar = $('menuActions');
  const shortcuts = document.querySelector('.menu-shortcuts');
  const secondary = $('secondaryActions');
  $('panel').insertBefore(secondary,$('intermission'));
  secondary.append($('returnTitle'));
  shortcuts.append($('routeFromArmory'));
  const decision = ['armory','bunker','dead','debrief','pause','confirm','biome-clear','biome-title','reward'].includes(next);
  bar.hidden = !decision;
  if (next==='armory') bar.append($('action'),$('routeFromArmory'));
  else if (next==='bunker') bar.append($('returnTitle'),$('action'));
  else if (decision) bar.append(secondary,$('action'));
  else $('panel').insertBefore($('action'),$('dropOptions'));
  $('pauseTools').hidden = next!=='pause';
  $('editKit').hidden = !['title','pause'].includes(next);
  $('openFieldNotes').hidden = !['title','pause'].includes(next);
  $('routeFromArmory').hidden = next !== 'armory' || !!run.pendingFight;
  if (next==='pause') {
    showMetrics($('pauseMetrics'),[['Credits',record.credits],['Score',liveScore().toLocaleString()],
      ['Career level',rankAt(record.xp)],['Overload',`${Math.floor(run.meter || 0)} / ${DFArmory.combo.meterFull}`]]);
    $('overloadHelp').textContent = `Kills fill the ${DFArmory.combo.meterFull}-point meter. ${describeOverload()}`;
    const {spec,blocked} = DFOverhaul.resupplyStatus(run,record);
    $('airdropHelp').textContent = `Buy ${spec.rounds} reserve rounds for ${spec.cost} credits. They arrive in ${spec.delay}s and top up loaded magazines. ${blocked || 'Ready to call.'}`;
  }
  $('operatorBrief').hidden=next!=='title';
  const station = ['outpost','armory','bunker'].includes(next);
  $('intermission').hidden = !station;
  $('stationResults').hidden = next !== 'outpost';
  $('stationActions').hidden = next !== 'outpost';
  $('shop').hidden = !['armory','bunker'].includes(next);
  $('bunkerTabs').hidden = next !== 'bunker';
  $('bunkerSpotlight').hidden = next !== 'bunker';
  $('catalogToggle').hidden = next !== 'bunker';
  $('shopTabs').hidden = next !== 'armory';
  $('shopStatus').hidden = next === 'bunker';
  if (next !== 'armory') $('bandOffer').hidden = true;
  if (station) refreshShopStatus(next==='bunker');
  if (next==='outpost') {
    renderContacts();
    $('nextStop').textContent = `${regionForWave(run.wave+1).name} · Wave ${run.wave+1}`;
    const stat = run.lastRoom || run.fightStats;
    const receipt = run.route?.visit === 'treasure' ? 'Cache recovered · 36 credits' :
      run.route?.merchant ? 'Trading Post · 30% off at the Armory' : '';
    $('roomReceipt').textContent = receipt || (run.unlockedArtifact ? `Artifact unlocked · ${run.unlockedArtifact}` : '');
    $('roomMetrics').hidden = !!receipt;
    showMetrics($('roomMetrics'),formatFight(stat));
  }
  if (next==='armory') renderShop();
  if (next==='bunker') renderBunkerOffers();

  $('secondaryActions').hidden = !['title','pause','confirm','dead','debrief','biome-clear','bunker'].includes(next);
  $('newRun').hidden = next !== 'title';
  $('quitRun').hidden = next !== 'pause';
  $('confirmEnd').hidden = next !== 'confirm';
  $('confirmEnd').textContent = $('eyebrow').textContent==='NEW RUN'?'Abandon run':'Quit run';
  $('showDebrief').hidden = next !== 'dead' || !!lastDebrief?.firstDeath;
  $('visitBunker').hidden = !['dead','debrief'].includes(next) || !!lastDebrief?.daily || !!lastDebrief?.practice;
  $('keepBossKit').hidden = next !== 'biome-clear' || run.rewardWeapon === run.loadout?.[gunRole(run.rewardWeapon)];
  $('bossLoot').hidden = next !== 'biome-clear';
  if (next==='biome-clear') {
    const name = run.rewardWeapon;
    const swapped = run.loadout?.[gunRole(name)];
    showMetrics($('bossLoot'),[['Boss kill','+1 core','ui.core'],['Run reward',name,'gun:'+name],['Reserve ammo',`+${run.rewardAmmo} rounds`],
      ...(swapped && swapped!==name ? [['If equipped',`Replaces ${swapped}`]] : []),
      ...(run.unlockedArtifact ? [['New artifact',run.unlockedArtifact]] : [])]);
  }
  $('extractRun').hidden = next !== 'biome-clear';
  if (next==='biome-clear') $('extractRun').title = 'Secure blueprints and end this run';
  $('returnTitle').hidden = !['debrief','bunker'].includes(next);
  $('debriefPanel').hidden = next !== 'debrief';
  if (next==='debrief') {
    const d = lastDebrief;
    showMetrics($('debriefStats'),[...formatFight(d.stats),['Run time',`${Math.floor(d.seconds/60)}m ${d.seconds%60}s`],
      ['Personal best',d.wave > d.previousBest ? `New · W${d.wave}` : `W${d.previousBest}`],['Score',d.score]]);
    $('ledger').hidden = !!d.daily;
    $('keptTitle').textContent = d.practice ? 'Practice results' : 'Kept by '+heroes[run.hero].name;
    const count = (amount, singular) => `${amount} ${singular}${amount===1?'':'s'}`;
    $('kept').textContent = d.practice ? 'Practice does not change your career.' : [
      d.bounty?'Rival bounty banked · +'+d.bounty+' credits':'',
      d.creditsEarned == null ? '' : `${count(d.creditsEarned,'credit')} earned`, `${count(d.credits,'credit')} in bank`,
      `+${d.gained} XP`, `Level ${d.rank}`, count(d.contracts,'contract'), count(d.mastery,'mastery kill'),
      count(d.vitals,'vital rank'), count(d.cards,'artifact'),
      d.reason==='extract' ? `${count(d.unsecured.length,'blueprint')} secured` : ''
    ].filter(Boolean).join(' · ');
    $('lost').textContent = d.lost.join(' · ') || 'Run gear expires';
  }
  if (next==='title') refreshRoster();
}

function exitArmory() {
  if (run.pendingFight) { startPendingFight(); return; }
  showOutpostScreen();
  $('openRoutes').focus();
}

function openArmory() {
  const atMerchant = run.shopSale < 1;
  screen('armory',heroes[run.hero].name,atMerchant?'Trading Post':'Armory',
    atMerchant?'30% off gear for this run.':'Trials and supplies for this run.', run.pendingFight ? `Start wave ${run.wave}` : 'Back to Outpost');
  if (globalThis.DF_HEADLESS) return;
  if (run.pendingFight) $('action').focus({preventScroll:true});
  else $('shop').querySelector('button[data-offer=ready]')?.focus({preventScroll:true});
}

function bindFirstSession() {
  $('editKit').onclick = openKit;
  $('trackRival').onclick=buyHunt; $('sellFinds').onclick=sellFinds;
  $('outpostSlots').onclick = openKit;
  $('openFieldNotes').onclick = openFieldNotes;
  $('closeFieldNotes').onclick = () => $('fieldNotes').close();
  $('routeFromArmory').onclick = () => {
    if (mode !== 'armory') return;
    showOutpostScreen();
    openRouteScreen();
  };
  $('closeKit').onclick = closeKit;
  $('kitDialog').addEventListener('cancel',event=>{event.preventDefault(); closeKit();});
  $('openControls').onclick = () => { pause(); $('fieldGuide').open = true; $('fieldGuide').querySelector('summary').focus(); };
  $('newRun').onclick = confirmNewRun;
  $('quitRun').onclick = confirmQuit;
  $('confirmEnd').onclick = acceptConfirm;
  $('showDebrief').onclick = showDebrief;
  $('extractRun').onclick = () => endRun('extract');
  $('returnTitle').onclick = showTitle;
  $('openArmory').onclick = openArmory;
  $('visitBunker').onclick = ()=>showBunker(true);
  $('keepBossKit').onclick = ()=>continuePastGatekeeper(false);
  $('bunkerCatalog').onchange = renderBunkerOffers;
  $('confirmOffer').onclick = () => closeOffer(true);
  $('cancelOffer').onclick = () => closeOffer();
  $('offerDialog').addEventListener('cancel',event=>{ event.preventDefault(); closeOffer(); });
  for (const button of $('bunkerTabs').querySelectorAll('button')) button.onclick = () => {
    bunkerTab = button.dataset.category;
    renderBunkerOffers();
  };
}

function backFromMenu() {
  if (mode==='route') closeRouteScreen();
  else if (mode==='armory' && !run.pendingFight) exitArmory();
  else if (mode==='confirm') cancelConfirm();
  else if (mode==='pause') pause();
  else if (mode==='debrief' && lastDebrief?.reason==='death') showDeathCard();
  else if (['bunker','debrief'].includes(mode)) showTitle();
}

let padNavigation = {};
function readMenuPad() {
  const pad = [...(navigator.getGamepads?.() || [])].find(Boolean);
  if (!pad || DFNet.role === 'guest') return;
  const buttons = [0,1,2,9,12,13,14,15];
  const pressed = Object.fromEntries(buttons.map(i=>[i,!!pad.buttons[i]?.pressed]));
  const just = i=>pressed[i] && !padNavigation[i];
  if ((mode==='play' || mode==='pause') && just(9)) pause();
  else if (mode==='play' && run?.exit && (just(2) || just(0))) enterFieldExit();
  else if (mode==='play' && run?.visit && (just(2) || just(0))) interactVisit(run.squad[0]);
  else if (!['play','final-hit'].includes(mode)) {
    const active = document.activeElement;
    const dialog = document.querySelector('dialog[open]');
    const root = dialog || (mode==='route'?$('routeScreen'):$('overlay'));
    const available = [...root.querySelectorAll('button,summary,input[type=checkbox]')].filter(el=>!el.disabled && el.getClientRects().length);
    if (just(1)) {
      if (dialog?.id==='offerDialog') closeOffer();
      else if (dialog?.id==='kitDialog') closeKit();
      else if (dialog) dialog.close();
      else backFromMenu();
    } else if (just(0)) {
      (available.includes(active) ? active : available[0])?.click();
    } else if ([12,13,14,15].some(just) && available.length) {
      const direction = just(12) || just(14) ? -1 : 1;
      if (mode==='route' && active?.classList.contains('route-node'))
        active.dispatchEvent(new KeyboardEvent('keydown',{code:direction<0?'ArrowLeft':'ArrowRight',bubbles:true}));
      else {
        const index = available.indexOf(active);
        available[(Math.max(index,0)+direction+available.length)%available.length].focus();
      }
    }
  }
  padNavigation = pressed;
}

const kitSlotNames = {sidearm:'Sidearm',primary:'Primary',heavy:'Heavy',melee:'Blade',
  throwable:'Throwable',active:'In hand',artifacts:'Artifacts'};
let kitTab = 'sidearm';

function artifactLock(card) {
  if (!DF.fieldArtifacts.has(card.id)) return 'Field effect pending';
  if (!DF.artifactRank(record.career,card.id)) return 'Undiscovered';
  const selected = record.career.loadout.cards;
  return !selected.includes(card.id) && selected.length >= DF.artifactLimit ? 'All three slots are full' : '';
}

function toggleArtifact(id) {
  const selected = record.career.loadout.cards;
  record.career.loadout.cards = DF.selectedArtifacts(record.career,
    selected.includes(id) ? selected.filter(card=>card!==id) : [...selected,id]);
}

function openKit() {
  if (DFNet.role === 'guest') return;
  kitTab = mode === 'pause' ? 'active' : 'sidearm';
  $('kitStatus').textContent = '';
  renderKit();
  $('kitDialog').showModal();
  $('closeKit').focus();
}

function closeKit() {
  $('kitDialog').close();
  $(['bunker','outpost','armory'].includes(mode)?'outpostSlots':'editKit').focus({preventScroll:true});
}

function renderKit() {
  const career = ['title','bunker'].includes(mode);
  const pauseKit = mode === 'pause';
  const owned = career ? growthInventory(record,selectedHero) : [...run.owned];
  const slots = career ? record.career.loadout : run.loadout;
  $('kitScope').textContent = career ? `${heroes[selectedHero].name} · Next deployment` : 'Current run';
  $('kitTitle').textContent = career ? 'Starting loadout' : 'Field loadout';
  showOperatorBrief($('kitBrief'),career?selectedHero:run.hero,career?record.career.tree:run.tree,career?null:run);
  const values = pauseKit ? {active:run.weapon,throwable:throwables[run.secondary].name} :
    {...Object.fromEntries(gunRoles.map(role=>[role,slots[role] ?? 'Empty'])),
      melee:bladeName(career ? slots.melee : run.meleeId),
      ...(career ? {artifacts:`${slots.cards.length} / ${DF.artifactLimit}`} : {active:run.weapon,throwable:throwables[run.secondary].name})};
  function button(label,detail,select,pressed,disabled = false) {
    const el = document.createElement('button');
    el.type = 'button';
    const title = document.createElement('strong');
    const copy = document.createElement('small');
    title.textContent = label;
    copy.textContent = detail;
    el.append(title,copy);
    el.setAttribute('aria-pressed',String(pressed));
    el.disabled = disabled;
    el.onclick = select;
    return el;
  }
  const tabs = Object.entries(values).map(([id,value]) => {
    const tab = button(kitSlotNames[id],value,()=>{
      kitTab = id;
      $('kitStatus').textContent = '';
      renderKit();
      $('kitSlots').querySelector(`[data-slot="${id}"]`).focus();
    },kitTab===id);
    tab.dataset.slot = id;
    return tab;
  });
  $('kitSlots').replaceChildren(...tabs);
  const choices = [];
  function add(label,detail,pressed,commit,lock) {
    const choose = button(label,lock || detail,()=>{
      commit();
      if (career) {
        saveRecord();
        if (mode === 'bunker') renderBunkerOffers();
      } else {
        renderLoadout();
        updateHud();
        if (mode !== 'pause') {
          DFOverhaul.saveCheckpoint(run,record);
          if (mode === 'armory') renderShop();
          else refreshShopStatus();
        }
      }
      renderKit();
      $('kitStatus').textContent = `${label} · ${pressed && kitTab==='artifacts' ? 'unequipped' : 'set'}`;
      $('kitChoices').children[choices.indexOf(choose)]?.focus({preventScroll:true});
    },pressed,!!lock);
    if(Object.hasOwn(weapons,label) || DFArmory.melee.some(item=>(item.name || item.id)===label)){
      choose.prepend(shopArt(label));
    }
    choices.push(choose);
  }
  if (kitTab === 'artifacts') {
    const artifacts = DFArmory.cards.filter(card=>DF.fieldArtifacts.has(card.id));
    for (const card of artifacts) {
      add(card.name,card.effect,slots.cards.includes(card.id),()=>toggleArtifact(card.id),artifactLock(card));
    }
  } else if (kitTab === 'throwable') {
    for (const [id,item] of Object.entries(throwables).filter(([id])=>run.throwStock[id]>0)) {
      add(item.name,`${run.throwStock[id]} on belt · G to throw`,run.secondary===id,()=>{run.secondary=id;});
    }
  } else if (kitTab === 'active') {
    for (const name of equippedGuns(run)) add(name,weaponChoiceDetail(name,run.weapon,true),run.weapon===name,()=>equipWeapon(name));
  } else if (kitTab === 'melee') {
    const collection = career ? owned : run.meleeOwned;
    for (const item of DFArmory.melee.filter(item=>item.id==='Combat knife' || collection.includes(item.id))) {
      const label = item.name || item.id;
      add(label,item.trait,values.melee===label,()=>{
        if (career) slots.melee = item.id;
        else run.meleeId = item.id;
      });
    }
  } else {
    const apply = name=>{
      slots[kitTab] = name;
      if (!career && !equippedGuns(run).includes(run.weapon)) equipWeapon(name || run.loadout.sidearm);
    };
    const design=DFCharacters.roster[career ? selectedHero : run.hero];
    const sig=design.branches.weapon.title;
    if (kitTab===design.slot && owned.includes(sig)) add(sig,weaponChoiceDetail(sig,slots[kitTab]),slots[kitTab]===sig,()=>apply(sig));
    for (const item of DFArmory.guns.filter(item=>item.slot===kitTab && owned.includes(item.id) && Object.hasOwn(weapons,item.id))) {
      add(item.id,weaponChoiceDetail(item.id,slots[kitTab]),slots[kitTab]===item.id,()=>apply(item.id));
    }
    if (kitTab !== 'sidearm') add('Empty slot','Keep the weapon in storage',!slots[kitTab],()=>apply(null));
  }
  if (!choices.length) {
    const empty = document.createElement('p');
    empty.textContent = 'Nothing stocked here yet.';
    choices.push(empty);
  }
  $('kitChoices').replaceChildren(...choices);
}

function openFieldNotes() {
  const dialog = $('fieldNotes');
  const fill = () => {
    const rows = [...Object.entries(enemyRoles).map(([id,role])=>[id,role.sprite && 'enemy.field.'+role.sprite]),['spitter','enemy.field.spitter'],['volt',null],['inlaw','enemy.field.inlaw'],['sailor',null],['phantom',null],['rival',null],...Object.keys(bossSheets).map(id=>[id,'boss.marker.'+id])];
    $('fieldThreats').replaceChildren(...rows.map(([type,sprite])=>{
      const row = document.createElement('li');
      const icon = document.createElement('canvas');
      icon.width = icon.height = 52;
      icon.setAttribute('aria-hidden','true');
      const surface=icon.getContext('2d');
      if(type==='rival')row.append(killerPortrait(record.career.rival?.type || 'drifter'));
      else if(huntContacts[type])row.append(contactIcon(type));
      else if(newEncounters[type]){
        surface.translate(26,31);drawEncounterBody({type,r:15,angle:0},surface);row.append(icon);
      }else if (DFArt.draw(surface,sprite,26,51,{scale:.53})) row.append(icon);
      const label = document.createElement('strong');
      const copy = document.createElement('small');
      label.textContent = type==='rival'?'Your Last Killer':enemyNames[type];
      copy.textContent = type==='rival'?'He remembers. He kept your hat. The Assassin tracks the individual who killed this operator.':huntContacts[type]?.tip || (newEncounters[type] ? newEncounters[type].tip+' '+newEncounters[type].line : enemyRoles[type]?.tip || bossSheets[type]?.tip || DFWaves.intros[type]);
      row.append(label,copy);
      return row;
    }));
  };
  fill();
  DFArt.ready?.then(()=>{ if (dialog.open) fill(); });
  dialog.showModal();
  $('closeFieldNotes').focus();
}

function discoverControls() {
  const seen=record.career.seenControls;
  if (mode!=='play' || run.visit || run.exit || DFNet.role==='guest' || run.lesson?.until>run.elapsed) return seen;
  const op=run.squad[0];
  const triggers={
    magEmpty:()=>op.reload>0 || op.ammo===0,
    firstTelegraph:()=>run.enemies.some(e=>e.windup>0 || (e.type==='runner' && distance(e,op.p)<220)),
    enemyClose:()=>run.enemies.some(e=>distance(e,op.p)<100),
    nearBarrel:()=>run.barrels.some(e=>!e.spent && distance(e,op.p)<200),
    secondWeapon:()=>equippedGuns(run).length>1,
    firstThrowable:()=>Object.values(run.throwStock).some(Boolean),
    comboPeak:()=>run.meter>=DFArmory.combo.meterFull,
    firstItem:()=>Object.values(run.stock).some(Boolean),
    firstAirdropOwned:()=>equippedGuns(run).some(name=>!hasUnlimitedReserve(name))
  };
  for (const entry of DFOnboarding.ladder) {
    if (entry.kind!=='verb' || entry.status!=='live' || seen.includes(entry.id)) continue;
    const [slot,number]=entry.when.split(':');
    const reached=slot==='run1.wave' ? run.wave>=Number(number) : slot==='run' && record.career.completedSessions+1>=Number(number);
    if (!reached || !triggers[entry.trigger]?.()) continue;
    seen.push(entry.id);
    run.lesson={id:entry.id,text:entry.teach,until:run.elapsed+4};
    if (!run.practice && !run.daily && !run.god) {
      const latest=DFSessionStore.latest(profileStorage,sessionSave);
      const saved=DFSessionStore.clone(latest.operators[run.hero].record);
      saved.career.seenControls=[...new Set([...(saved.career.seenControls || []),entry.id])];
      DFSessionStore.commit(profileStorage,sessionSave,run.hero,saved);
    }
    break;
  }
  return seen;
}


const operatorApproaches={
  0:{verb:'Control the crowd',ability:'Dead air stuns the field. Use the opening to move or finish enemies.',growth:'Dodge whistles and staggered-target finishes'},
  1:{verb:'Move and chain hits',ability:'Feedback makes shots chain between nearby enemies.',growth:'Lightning dodges and a hidden opening shot'},
  2:{verb:'Get close and get out',ability:'Blackout hides you and turns melee hits into executions.',growth:'Melee lunges and collecting loot on the move'},
  3:{verb:'Hold your ground',ability:'Last stand grants invulnerability and unlimited firing.',growth:'Close-range defense and knockback'}
};
const weaponApproaches={
  'Service pistol':'Keep moving and fire between attacks. Infinite reserve; reload the magazine.',
  'Rivet SMG':'Work close to an isolated enemy. Sustained hits build damage; use the knife to finish.',
  'Scout rifle':'Line enemies up for a piercing shot. Break line of sight while reloading.',
  'Breach shotgun':'Let a group close, fire the spread, then disengage to reload.'
};
function weaponChoiceDetail(name,current,active=false){
  const gun=DFArmory.guns.find(item=>item.id===name);
  const signature=Object.values(DFCharacters.roster).find(d=>d.branches.weapon.title===name);
  const effect=weaponApproaches[name] || gun?.trait || signature?.branches.weapon.nodes[0].detail || '';
  const ammo=hasUnlimitedReserve(name)?'Infinite reserve':'Shared reserve';
  const swap=current && current!==name ? 'Replaces '+current+'. ' : '';
  return swap+effect+' '+ammo+(active?' · Switch now.':' · '+gunRole(name)+' slot.');
}

function showOperatorBrief(container,hero,tree,state=null){
  if(!container)return;
  const design=DFCharacters.roster[hero],approach=operatorApproaches[hero];
  const face=document.createElement('span');
  face.className='roster-portrait '+heroes[hero].name.toLowerCase();face.setAttribute('aria-hidden','true');
  const copy=document.createElement('div');
  const heading=document.createElement('strong');heading.textContent=design.name+' · '+approach.verb;
  const ability=document.createElement('p');ability.textContent=approach.ability+' Kills charge your Overload.';
  copy.append(heading,ability);
  if(state){
    const plan=document.createElement('p');plan.className='build-plan';
    const gun=state.loadout.primary || state.loadout.heavy || state.loadout.sidearm;
    plan.textContent=weaponApproaches[gun] || weaponChoiceDetail(gun,null);
    copy.append(plan);
    const perks=document.createElement('p');
    perks.textContent=(state.bands || []).map(id=>DFArmory.bandFamilies[id]?.name+' band · '+({ward:'Kills give 2 armor, up to 60',signal:'Kills extend your combo',static:'Hits briefly stun',ember:'Hits burn',hollow:'Hits can deal bonus damage'})[id]).join(' · ');
    if(perks.textContent)copy.append(perks);
    const artifacts=Object.keys(state.cards || {}).filter(id=>state.cards[id]).map(id=>DFArmory.cards.find(card=>card.id===id)?.name).filter(Boolean);
    if(artifacts.length){
      const active=document.createElement('p');active.textContent='Artifacts · '+artifacts.join(' · ');copy.append(active);
    }
  }
  const learned=[];
  for(const [branch,section] of Object.entries(design.branches)){
    learned.push(...section.nodes.slice(0,tree?.[branch] || 0));
  }
  const training=document.createElement('details');
  const title=document.createElement('summary');
  title.textContent=learned.length?learned.length+' learned talents':'Growth path · '+approach.growth;
  training.append(title);
  if(learned.length){
    for(const node of learned){
      const line=document.createElement('p');line.textContent=node.name+' · '+node.detail;training.append(line);
    }
  }else{
    const hint=document.createElement('p');hint.textContent='Earn a level for a Growth point. Spend it in the Bunker between runs.';training.append(hint);
  }
  copy.append(training);container.replaceChildren(face,copy);
}
