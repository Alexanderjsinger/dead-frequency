'use strict';

function statsForRun() {
  return {shots:0,hits:0,kills:0,streak:0,dealt:0,taken:0};
}

function trackCombat(key,amount=1) {
  if (!run?.fightStats || !amount) return;
  run.fightStats[key] += amount;
  run.runStats[key] += amount;
}

function hurtEnemy(enemy,damage,shot) {
  const lost = Math.min(Math.max(0,enemy.hp),Math.max(0,damage));
  enemy.hp -= damage;
  if (!lost) return;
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
    if (art && DFArt.ready) {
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
  DFSessionStore.setStyle(localStorage,sessionSave,id);
}

function checkpointFor(id = selectedHero) {
  return sessionSave.operators[id]?.checkpoint || null;
}

function selectCareer(id) {
  record = DFSessionStore.read(sessionSave,id);
}

function persistCheckpoint(snapshot,activeRecord) {
  if (!run?.daily && !run?.god && !globalThis.DF_HEADLESS && DFNet.role !== 'guest') {
    DFSessionStore.commit(localStorage,sessionSave,snapshot.hero,activeRecord,snapshot);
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
      `${checkpoint?'Continue · ':''}W${depth} · ${profile.credits} cr · LV ${rankAt(profile.xp)}` : '';
    button.setAttribute('aria-pressed',String(id===selectedHero));
  }
  if (mode !== 'title') return;
  const checkpoint = checkpointFor();
  $('continueButton').hidden = true;
  $('newRun').hidden = !checkpoint || playMode==='join';
  $('secondaryActions').hidden = $('newRun').hidden;
  $('newRun').textContent = 'New run';
  $('careerMenu').hidden = !sessionSave.careerMenuUnlocked;
  $('records').textContent = sessionSave.careerMenuUnlocked ? careerLine() : '';
  $('action').textContent = playMode === 'join' ? 'Waiting on host' : checkpoint ? 'Continue' :
    playMode === 'duo' ? 'Play local duo' : playMode === 'link' ? 'Start linked run' : 'Play Solo';
}

function resumeOperator() {
  const snap = checkpointFor();
  if (!snap) return;
  selectCareer(selectedHero);
  run = DFOverhaul.restore(snap,makeOperator,W);
  run.rng = makeRng(run.seed);
  run._vitals = record.career.vitals;
  run.meleeOwned = DFOverhaul.ownedBlades([...run.meleeOwned,...record.career.armory.owned]);
  setLoadout(run,snap.loadout ?? record.career.loadout);
  run.region = regionForWave(run.wave);
  arena = run.region.arena;
  obstacles = buildWaveCover();
  buildYard();
  if (snap.pendingBoss) showGatekeeperClear();
  else {
    openOutpost();
    if (snap.resumeAtRoute) openRouteScreen();
  }
}

function requestDeploy() {
  if (checkpointFor()) { resumeOperator(); return; }
  if (record.best || record.xp || record.total || record.credits) showPrep();
  else begin();
}

function showPrep() {
  screen('prep',heroes[selectedHero].name,'Ready to deploy','Check your kit before heading into the Jungle.','Deploy');
}

function showBunker(fromDebrief = false) {
  bunkerTab = 'guns';
  screen('bunker',heroes[selectedHero].name,'Bunker',fromDebrief ? 'The Relay got you back. Make the next drop count.' : '', 'Drop back in');
}

function confirmNewRun() {
  screen('confirm','NEW RUN','Abandon current run?',
    'You keep credits and unlocks. Unsecured blueprints and run gear are lost.','Keep checkpoint');
}

function confirmQuit() {
  screen('confirm','QUIT RUN','End this run?',
    run.daily ? 'Quitting ends the Daily.' : 'You keep credits and unlocks. Unsecured blueprints and run gear are lost.','Keep playing');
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
  const firstDeath = reason === 'death' && !run.daily && !sessionSave.firstDeathSeen;
  const unsecured = [...(run.unsecured || [])];
  const previousBest = record.best;
  if (!run.daily) grantContracts();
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
    DFSessionStore.saveDaily(localStorage,sessionSave,{hero:heroes[run.hero].name,score,wave:run.wave,kills:run.kills,seed:run.seed});
    selectCareer(selectedHero);
  } else {
    record.best = Math.max(record.best,run.wave);
    record.total += run.kills;
    saveRunResult();
    if (reason === 'extract') DFOverhaul.extract(run,record);
    else DFOverhaul.onDeath(run,record);
    sessionSave.careerMenuUnlocked = true;
    if (reason === 'death') sessionSave.firstDeathSeen = true;
    DFSessionStore.commit(localStorage,sessionSave,run.hero,record,null);
  }
  lastDebrief = {reason,firstDeath,unsecured,lost,depth,hint,credits,gained,previousBest,score,stats:accounted,
    seconds:Math.floor(run.elapsed || 0), wave:run.wave, daily, seed:run.seed,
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
    'barrel blast':'Step away from red barrels before firing.'
  }[killer] || DFWaves.intros?.[source] || 'Keep an exit open.';
  return {label,tip};
}

function showDeathCard() {
  const d = lastDebrief;
  if (!d || !['dead','final-hit','debrief'].includes(mode)) return;
  const loss = d.unsecured.length ? `Lost run gear and ${d.unsecured.length} blueprints.` : 'Run gear lost.';
  const body = d.firstDeath ? `Downed by ${d.hint.label}. ${d.hint.tip} Kept ${d.credits} credits, XP and unlocks. ${loss}` :
    `Downed by ${d.hint.label}. ${d.hint.tip}`;
  screen('dead',d.depth,'Signal lost',body,d.firstDeath?'Bunker':'Go again');
}

function showDebrief() {
  const d = lastDebrief;
  const title = d.reason === 'extract' ? 'Signal secured' : d.reason === 'quit' ? 'Run ended' : 'Debrief';
  screen('debrief',d.depth,title,'',d.daily?'Daily leaderboard':'Bunker');
}

function showGatekeeperClear() {
  const name = run.rewardWeapon;
  const primary = run.loadout?.[gunRole(name)];
  const reward = run.owned.has(name) ? `${run.rewardAmmo} rounds for ${name}` : `${name} and ${run.rewardAmmo} rounds for this run`;
  const swap = primary && primary !== name ? ` Equip your reward at the Armory to replace ${primary}.` : '';
  const artifact = run.unlockedArtifact ? ` ${run.unlockedArtifact} is now available in your starting loadout.` : '';
  screen('biome-clear','JUNGLE CLEARED','Burning Bush down',`Earned ${reward}.${swap}${artifact} Harbor brings long lanes and shields.`,'Go deeper');
}

function continuePastGatekeeper() {
  claimRunWeaponReward();
  run.pendingBoss = false;
  run.resumeAtRoute = true;
  DFOverhaul.onOutpost(run,record);
  screen('biome-title','WAVE 06','Harbor','Long lanes and shields.');
  if (!globalThis.DF_HEADLESS) setTimeout(() => {
    if (mode !== 'biome-title') return;
    mode = 'outpost';
    openRouteScreen();
  },2000);
}

function startDaily(seed = Number(new Date().toISOString().slice(0,10).replaceAll('-',''))) {
  begin({daily:true,seed});
}

function loadoutSummary(loadout) {
  return [...gunRoles.map(role=>loadout?.[role]),loadout?.melee].filter(Boolean).map(bladeName).join(' · ') || 'Service pistol · Combat knife';
}

function refreshShopStatus(isBunker = false) {
  const baseHp = 100 + Math.min(5,Math.floor(record.total/25))*5 + (rankAt(record.xp)>=4?12:0);
  const hp = isBunker ? `${Math.round(baseHp*(1+(record.career.vitals.vitality || 0)*.05))} starting` :
    run.squad.map(op=>`${Math.ceil(op.p.hp)}/${op.p.max}`).join(' · ');
  const loadout = isBunker ? record.career.loadout : {...run.loadout,melee:run.meleeId};
  const stock = isBunker ? `${record.career.armory.owned.length} unlocked` :
    `${run.reserve} rounds · ${run.stock.z} medkits · ${run.stock.x} plates · ${run.stock.c} ammo packs · ${Object.values(run.throwStock || {}).reduce((sum,n)=>sum+n,0)} throwables`;
  showMetrics($('stationStatus'),[['Credits',record.credits,isBunker || jungleRoom() ? 'ui.credit' : null],['Health',hp],
    ['Armor',isBunker?`Rank ${record.career.vitals.plating || 0}`:Math.ceil(run.armor || 0)],
    [isBunker?'Cores':'Inventory', isBunker ? record.career.cores : stock,isBunker?'ui.core':null]]);
  $('outpostSlots').textContent = loadoutSummary(loadout);
  $('stationOwned').textContent = isBunker ? stock : '';
}

let bunkerTab = 'guns';
function renderBunkerOffers() {
  const career = record.career;
  const stock = career.armory.owned;
  const equip = (slot,id) => { career.loadout[slot] = id; };
  const unlocked = item=> (record.best >= (item.depth || 1) || item.unlock==='start') &&
    (item.unlock!=='blueprint' || career.armory.blueprints.includes(item.id));
  const change = (price,apply) => {
    record.credits -= price;
    apply();
    saveRecord();
    renderBunkerOffers();
    $('action').focus();
  };
  const offers = [];
  const add = (name,price,preview,lock,onClick) => offers.push({name,price,preview,lock,onClick});
  if (bunkerTab === 'guns' || bunkerTab === 'blades') {
    const items = bunkerTab==='guns' ? DFArmory.guns : DFArmory.melee;
    for (const item of items) {
      const slot = item.slot || 'melee';
      const owned = stock.includes(item.id);
      const equipped = career.loadout[slot]===item.id;
      const price = owned ? 0 : item.cost;
      const pending = item.unlock==='blueprint' && !career.armory.blueprints.includes(item.id) ? 'Secure its blueprint' : `Reach wave ${item.depth}`;
      const lock = equipped ? 'Equipped' : !owned && !unlocked(item) ? pending : record.credits < price ? 'More credits needed' : '';
      const detail = `${item.trait}.${!equipped && career.loadout[slot] ? ` Replaces ${career.loadout[slot]}.` : ''}`;
      add(item.name || item.id,owned?(equipped?'Equipped':'Equip'):`${price} credits`,detail,lock,
        ()=>change(price,()=>{ if (!owned) stock.push(item.id); equip(slot,item.id); }));
    }
  } else if (bunkerTab==='vitals') {
    for (const [id,spec] of Object.entries(DFArmory.vitals)) {
      const rank = career.vitals[id] || 0;
      const price = Math.round(spec.baseCredits*spec.growth**rank);
      add(spec.name,`${price} credits + 1 core`,`${spec.detail} Rank ${rank} → ${Math.min(rank+1,spec.ranks)}.`,
        rank>=spec.ranks?'Max rank':!career.cores?'A core is required':record.credits<price?'More credits needed':'',
        ()=>change(price,()=>{ career.cores--; career.vitals[id] = rank+1; }));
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
    button.dataset.offer = offer.lock ? 'preview' : 'ready';
    button.onclick = () => reviewOffer(offer.name,offer.price,[offer.lock,offer.preview].filter(Boolean).join(' · '),
      offer.lock ? null : offer.onClick);
    return button;
  }));
  const unlock = DFArmory.guns.filter(item=>item.unlock==='credits' && !stock.includes(item.id))
    .sort((a,b)=>a.cost-b.cost);
  const spotlight = unlock.find(item=>unlocked(item) && item.cost<=record.credits) || unlock[0];
  $('bunkerSpotlight').textContent = bunkerTab === 'cards'
    ? `${career.loadout.cards.length} of ${DF.artifactLimit} artifacts equipped. Changes apply on your next deployment.`
    : spotlight ? `${spotlight.id} · ${spotlight.cost} credits · ${record.credits} available` +
      (unlocked(spotlight)?'':` · Reach wave ${spotlight.depth}`) : '';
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
  $('pauseTools').hidden = next!=='pause';
  $('editKit').hidden = !['title','prep','bunker','outpost','armory','pause'].includes(next);
  $('openFieldNotes').hidden = !['title','prep','pause'].includes(next);
  $('routeFromArmory').hidden = next !== 'armory';
  if (next==='pause') {
    showMetrics($('pauseMetrics'),[['Credits',record.credits],['Score',liveScore().toLocaleString()],
      ['Career level',rankAt(record.xp)],['Overload',`${Math.floor(run.meter || 0)} / ${DFArmory.combo.meterFull}`]]);
    $('overloadHelp').textContent = `Kills fill the ${DFArmory.combo.meterFull}-point meter. ${fieldOverloads[run.hero]}`;
    const drop = DFOverhaul.nextDrop(run,record);
    const effects = {
      resupply:'Adds reserve ammo and tops off magazines.',
      medstation:'Heals nearby operators on landing.',
      sentry:'Deploys a sentry for 25 seconds.',
      bomb:'Damages nearby enemies and hurts the lead operator.',
      reinforce:'Revives an eliminated partner.'
    };
    $('airdropHelp').textContent = drop ? `Next: ${drop.name} · ${drop.cost} credits · ${drop.delay}s. ${effects[drop.id] || 'Its named effect is unfinished.'}` :
      'No affordable drop with your current credits.';
  }
  const station = ['outpost','armory','bunker'].includes(next);
  $('intermission').hidden = !station;
  $('stationResults').hidden = next !== 'outpost';
  $('stationActions').hidden = next !== 'outpost';
  $('shop').hidden = !['armory','bunker'].includes(next);
  $('bunkerTabs').hidden = next !== 'bunker';
  $('bunkerSpotlight').hidden = next !== 'bunker';
  $('shopTabs').hidden = next !== 'armory';
  $('shopStatus').hidden = next === 'bunker';
  if (next !== 'armory') $('bandOffer').hidden = true;
  if (station) refreshShopStatus(next==='bunker');
  if (next==='outpost') {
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
  $('prepLoadout').hidden = next !== 'prep';
  if (next==='prep') $('prepLoadout').textContent = loadoutSummary(record.career.loadout);
  $('secondaryActions').hidden = !['title','pause','confirm','dead','debrief','biome-clear','bunker','prep'].includes(next);
  $('newRun').hidden = next !== 'title';
  $('quitRun').hidden = next !== 'pause';
  $('confirmEnd').hidden = next !== 'confirm';
  $('confirmEnd').textContent = $('eyebrow').textContent==='NEW RUN'?'Abandon run':'Quit run';
  $('showDebrief').hidden = next !== 'dead' || !!lastDebrief?.firstDeath;
  $('extractRun').hidden = next !== 'biome-clear';
  $('returnTitle').hidden = !['debrief','bunker','prep'].includes(next);
  $('debriefPanel').hidden = next !== 'debrief';
  if (next==='debrief') {
    const d = lastDebrief;
    showMetrics($('debriefStats'),[...formatFight(d.stats),['Run time',`${Math.floor(d.seconds/60)}m ${d.seconds%60}s`],
      ['Personal best',d.wave > d.previousBest ? `New · W${d.wave}` : `W${d.previousBest}`],['Score',d.score]]);
    $('ledger').hidden = !!d.daily;
    $('kept').textContent = `${d.credits} credits · +${d.gained} XP · Level ${d.rank} · ${d.contracts} contracts · ${d.mastery} mastery kills · ${d.vitals} vital ranks · ${d.cards} cards` +
      (d.reason==='extract' ? ` · ${d.unsecured.length} blueprint${d.unsecured.length===1?'':'s'} secured` : '');
    $('lost').textContent = d.lost.join(' · ') || 'Run gear expires';
  }
  if (next==='title') refreshRoster();
}

function exitArmory() {
  showOutpostScreen();
  $('openRoutes').focus();
}

function openArmory() {
  const atMerchant = run.shopSale < 1;
  screen('armory',heroes[run.hero].name,atMerchant?'Trading Post':'Armory',
    atMerchant?'30% off new gear. Browse the stock or head straight to the route map.':'Gear and supplies for this run.', 'Back to Outpost');
  if (globalThis.DF_HEADLESS) return;
  $('shop').querySelector('button[data-offer=ready]')?.focus({preventScroll:true});
}

function bindFirstSession() {
  $('editKit').onclick = openKit;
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
  else if (mode==='armory') exitArmory();
  else if (mode==='confirm') cancelConfirm();
  else if (mode==='pause') pause();
  else if (mode==='debrief' && lastDebrief?.reason==='death') showDeathCard();
  else if (['bunker','prep','debrief'].includes(mode)) showTitle();
}

let padNavigation = {};
function readMenuPad() {
  const pad = [...(navigator.getGamepads?.() || [])].find(Boolean);
  if (!pad || DFNet.role === 'guest') return;
  const buttons = [0,1,9,12,13,14,15];
  const pressed = Object.fromEntries(buttons.map(i=>[i,!!pad.buttons[i]?.pressed]));
  const just = i=>pressed[i] && !padNavigation[i];
  if ((mode==='play' || mode==='pause') && just(9)) pause();
  else if (mode==='play' && run?.exit && just(0)) enterFieldExit();
  else if (mode==='play' && run?.visit && just(0)) interactVisit(run.squad[0]);
  else if (!['play','final-hit','biome-title'].includes(mode)) {
    const active = document.activeElement;
    const dialog = document.querySelector('dialog[open]');
    const root = dialog || (mode==='route'?$('routeScreen'):$('overlay'));
    const available = [...root.querySelectorAll('button,summary')].filter(el=>!el.disabled && el.getClientRects().length);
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
  $('editKit').focus({preventScroll:true});
}

function renderKit() {
  const career = ['title','prep','bunker'].includes(mode);
  const pauseKit = mode === 'pause';
  const owned = career ? record.career.armory.owned : [...run.owned];
  const slots = career ? record.career.loadout : run.loadout;
  $('kitScope').textContent = career ? `${heroes[selectedHero].name} · Next deployment` : 'Current run';
  $('kitTitle').textContent = career ? 'Starting loadout' : 'Field loadout';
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
        if (mode === 'prep') $('prepLoadout').textContent = loadoutSummary(record.career.loadout);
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
    for (const name of equippedGuns(run)) add(name,'Select as active weapon',run.weapon===name,()=>equipWeapon(name));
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
    for (const item of DFArmory.guns.filter(item=>item.slot===kitTab && owned.includes(item.id) && Object.hasOwn(weapons,item.id))) {
      add(item.id,item.trait,slots[kitTab]===item.id,()=>apply(item.id));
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
    const rows = [
      ['cleaver','enemy.field.cleaver'],
      ['spitter','enemy.field.spitter'],
      ['guard','enemy.field.guard'],
      ['pumpkin','enemy.field.pumpkin']
    ];
    $('fieldThreats').replaceChildren(...rows.map(([type,sprite])=>{
      const row = document.createElement('li');
      const icon = document.createElement('canvas');
      icon.width = icon.height = 52;
      icon.setAttribute('aria-hidden','true');
      if (DFArt.draw(icon.getContext('2d'),sprite,26,51,{scale:.53})) row.append(icon);
      const label = document.createElement('strong');
      const copy = document.createElement('small');
      label.textContent = enemyNames[type];
      copy.textContent = DFWaves.intros[type];
      row.append(label,copy);
      return row;
    }));
  };
  fill();
  DFArt.ready?.then(()=>{ if (dialog.open) fill(); });
  dialog.showModal();
  $('closeFieldNotes').focus();
}
