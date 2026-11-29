'use strict';

const DFStyles = [
  {id:'signal', name:'Field signal', detail:'Wet asphalt and a hard flashlight.', filter:'contrast(1.08) saturate(0.92)', signal:'#e8a23a'},
  {id:'noir', name:'Noir broadcast', detail:'One lamp and no color.', filter:'grayscale(1) contrast(1.35) brightness(0.98)', signal:'#e7b15a'},
  {id:'neon', name:'Neon quay', detail:'Harbor glass and hot magenta.', filter:'saturate(1.55) hue-rotate(168deg) contrast(1.14)', signal:'#5dffe1'},
  {id:'pulp', name:'Pulp ink', detail:'Thick night on cheap paper.', filter:'contrast(1.45) saturate(0.72) brightness(0.97)', signal:'#ff5a36'},
  {id:'bone', name:'Bone church', detail:'Sick light through old glass.', filter:'sepia(0.55) hue-rotate(42deg) saturate(0.7) brightness(0.94)', signal:'#d6e38a'},
  {id:'vhs', name:'VHS relay', detail:'A tape that should have stayed blank.', filter:'saturate(0.62) contrast(1.22) hue-rotate(-10deg)', signal:'#ff6b8a'}
];

const DFContracts = [
  {id:'kills25', name:'First chorus', detail:'Drop 25 infected in one run.', need:25, metric:'kills', xp:40, relic:'medic'},
  {id:'wave8', name:'Past the quay', detail:'Reach wave 8 in one run.', need:8, metric:'wave', xp:70, relic:'scout'},
  {id:'boss', name:'Kill the broadcast', detail:'Drop a region boss.', need:1, metric:'bosses', xp:90, relic:'iron'},
  {id:'spend', name:'Outpost regular', detail:'Spend 100 credits in one run.', need:100, metric:'spent', xp:50, relic:'flare'},
  {id:'duo', name:'Two frequencies', detail:'Clear 3 waves with a partner in one run.', need:3, metric:'duoClears', xp:80, relic:'mags'}
];

const DFRelics = {
  medic:{name:'Medic pin', detail:'Start with a field medkit.'},
  scout:{name:'Spotter notes', detail:'+40 reserve rounds and +10 maximum HP.'},
  iron:{name:'Iron choir', detail:'+8 damage for the run.'},
  flare:{name:'Flare rig', detail:'Start with a Molotov.'},
  mags:{name:'Linked magazines', detail:'+20 reserve rounds.'}
};

const DFHeroNames = ['Trainer', 'Hood', 'Big Mac', 'Mack', 'Toast', 'Harrow', 'Vesper', 'Nox'];
const DFRetiredHeroes = {Popeye:'Harrow', 'Betty Boop':'Vesper', 'Felix the Cat':'Nox'};

const DF = {
  styles: DFStyles,
  contracts: DFContracts,
  relics: DFRelics,
  artifactLimit: 3,
  fieldArtifacts: new Set(['quickdraw','abr','foodfight','resurrection','boom','steppedinit','goodboy',
    'medic','scout','iron','flare','mags','cardio','nightlight','packrat','leftovers']),
  artifactRank(career,id) {
    const rank = career.cards?.[id];
    return Number.isInteger(rank) && rank > 0 ? Math.min(3,rank) : this.relicOwned(career,id) ? 1 : 0;
  },
  selectedArtifacts(career, ids = career.loadout.cards) {
    return [...new Set(ids)].filter(id => this.fieldArtifacts.has(id) && this.artifactRank(career,id)).slice(0,this.artifactLimit);
  },
  blankCareer() {
    return {bosses:0, wins:0, cyclesCleared:0, contracts:{}, style:'signal', relic:null, mastery:{},
      armory:{owned:['Service pistol','Combat knife'], tracks:{}, blueprints:[]},
      loadout:{sidearm:'Service pistol', primary:null, heavy:null, melee:'Combat knife', cards:[]},
      tree:{ability:0,equipment:0,weapon:0}, seenControls:[],completedSessions:0,rival:null,rivalReceipt:null,coreMilestone:0,bossReceipt:null, commission:null, vitals:{}, cores:0, cards:{}, runs:[], bestDepth:0, friendlyFire:false, reducedMotion:false};
  },
  blankRecord() {
    return {best:0, total:0, credits:0, xp:0, scores:[], career:this.blankCareer()};
  },
  relicOwned(career, id) {
    return !!id && DFContracts.some(contract => contract.relic === id && career?.contracts?.[contract.id]);
  },
  masteryBonus(career, weapon) {
    const kills = career?.mastery?.[weapon] || 0;
    return Math.min(6, Math.floor(kills / 40));
  },
  hydrate(saved) {
    const blank = this.blankRecord();
    if (!saved || typeof saved !== 'object') return blank;
    if (!Number.isFinite(saved.best) || !Number.isFinite(saved.total)) return blank;
    const scores = Array.isArray(saved.scores) ? saved.scores.filter(row => row &&
      Number.isSafeInteger(row.score) && Number.isSafeInteger(row.wave) &&
      Number.isSafeInteger(row.kills)).map(row => ({...row, hero: DFRetiredHeroes[row.hero] || row.hero}))
      .filter(row => DFHeroNames.includes(row.hero)).slice(0, 10) : [];
    const career = this.blankCareer();
    const incoming = saved.career;
    if (incoming && typeof incoming === 'object') {
      if (incoming.tree && globalThis.DFCharacters) {
        let budget = DFCharacters.xp.filter(min=>min<=saved.xp).length-1;
        for (const key of Object.keys(career.tree)) {
          const value = incoming.tree[key];
          career.tree[key] = Number.isInteger(value) ? Math.max(0,Math.min(4,value,budget)) : 0;
          budget -= career.tree[key];
        }
      }
      if (typeof incoming.bossReceipt?.serial==='string' && Number.isSafeInteger(incoming.bossReceipt.count) && incoming.bossReceipt.count>0) career.bossReceipt=incoming.bossReceipt;
      if (typeof incoming.commission?.serial==='string' && Number.isSafeInteger(incoming.commission.kills)) career.commission=incoming.commission;
      career.bosses = Number.isSafeInteger(incoming.bosses) && incoming.bosses >= 0 ? incoming.bosses : 0;
      career.wins = Number.isSafeInteger(incoming.wins) && incoming.wins >= 0 ? incoming.wins : 0;
      career.cyclesCleared = Number.isSafeInteger(incoming.cyclesCleared) && incoming.cyclesCleared >= 0 ? incoming.cyclesCleared : career.wins;
      career.seenControls=Array.isArray(incoming.seenControls) ? [...new Set(incoming.seenControls.filter(id=>typeof id==='string'))] : [];
      const rival=incoming.rival;
      if(rival && typeof rival.id==='string' && typeof rival.name==='string' && typeof rival.origin==='string' &&
          /^[a-zA-Z]+$/.test(rival.type) && Number.isSafeInteger(rival.wave) && rival.wave>0 &&
          Number.isInteger(rival.seed) && Number.isInteger(rival.level) && rival.level>=1 && rival.level<=3 &&
          rival.upgrade==='heavy hitter')career.rival={...rival};
      const receipt=incoming.rivalReceipt;
      if(receipt && typeof receipt.id==='string' && Number.isSafeInteger(receipt.amount) && receipt.amount>=0)
        career.rivalReceipt={id:receipt.id,amount:receipt.amount};
      career.completedSessions=Number.isSafeInteger(incoming.completedSessions) ? Math.max(0,incoming.completedSessions) :
        (Array.isArray(incoming.runs)?incoming.runs.filter(row=>row?.finished).length:0);
      career.coreMilestone=Number.isSafeInteger(incoming.coreMilestone) && incoming.coreMilestone>=0 ? incoming.coreMilestone : Math.floor((incoming.bestDepth || 0)/5);
      career.cores = Number.isSafeInteger(incoming.cores) && incoming.cores >= 0 ? incoming.cores : 0;
      career.bestDepth = Number.isSafeInteger(incoming.bestDepth) && incoming.bestDepth >= 0 ? incoming.bestDepth : 0;
      career.friendlyFire = incoming.friendlyFire === true;
      career.reducedMotion = incoming.reducedMotion === true;
      if (incoming.armory && Array.isArray(incoming.armory.owned)) {
        career.armory.owned = incoming.armory.owned.filter(id => typeof id === 'string' && id.length < 48).slice(0, 80);
        if (!career.armory.owned.includes('Service pistol')) career.armory.owned.unshift('Service pistol');
      }
      if (incoming.armory && typeof incoming.armory === 'object') {
        if (Array.isArray(incoming.armory.blueprints)) career.armory.blueprints = incoming.armory.blueprints.filter(id=>typeof id==='string');
        if (incoming.armory.tracks && typeof incoming.armory.tracks === 'object') career.armory.tracks = incoming.armory.tracks;
      }
      if (incoming.loadout && typeof incoming.loadout === 'object') {
        career.loadout = {...career.loadout, ...incoming.loadout, cards: Array.isArray(incoming.loadout.cards) ? incoming.loadout.cards : []};
      }
      if (incoming.vitals && typeof incoming.vitals === 'object') career.vitals = incoming.vitals;
      if (incoming.cards && typeof incoming.cards === 'object') career.cards = incoming.cards;
      if (Array.isArray(incoming.runs)) career.runs = incoming.runs.slice(-20);
      career.style = DFStyles.some(style => style.id === incoming.style) ? incoming.style : 'signal';
      if (incoming.contracts && typeof incoming.contracts === 'object') {
        for (const contract of DFContracts) {
          if (incoming.contracts[contract.id] === true) career.contracts[contract.id] = true;
        }
      }
      if (incoming.mastery && typeof incoming.mastery === 'object') {
        for (const [weapon, kills] of Object.entries(incoming.mastery)) {
          if (weapon.length < 48 && Number.isSafeInteger(kills) && kills >= 0 && kills < 1000000) {
            career.mastery[weapon] = kills;
          }
        }
      }
      const legacy = this.relicOwned(career,incoming.relic) ? [incoming.relic] : [];
      career.loadout.cards = this.selectedArtifacts(career,[...career.loadout.cards,...legacy]);
    }
    return {
      best: saved.best,
      total: saved.total,
      credits: Number.isSafeInteger(saved.credits) && saved.credits >= 0 ? saved.credits : 0,
      xp: Number.isSafeInteger(saved.xp) && saved.xp >= 0 ? saved.xp : 0,
      scores,
      career
    };
  },
  review(record, run) {
    const career = record.career;
    const metrics = {
      kills: run?.kills || 0,
      wave: run?.wave || 0,
      bosses: career.bosses || 0,
      spent: run?.spent || 0,
      duoClears: run?.duoClears || 0
    };
    const fresh = [];
    for (const contract of DFContracts) {
      if (career.contracts[contract.id]) continue;
      if ((metrics[contract.metric] || 0) >= contract.need) {
        career.contracts[contract.id] = true;
        fresh.push(contract);
      }
    }
    return fresh;
  },
  noteKill(career, weapon, boss) {
    if (!career.mastery) career.mastery = {};
    career.mastery[weapon] = (career.mastery[weapon] || 0) + 1;
    if (boss) career.bosses = (career.bosses || 0) + 1;
  },
  applyRelic(run, career, id = career.relic) {
    const rank = this.artifactRank(career,id);
    if (!rank) return;
    if (id === 'iron') run.damage += [8,10,12][rank-1];
    if (id === 'mags') run.reserve += [20,30,40][rank-1];
    if (id === 'medic') run.stock.z += [1,1,2][rank-1];
    if (id === 'flare') run.throwStock.molotov += [1,2,2][rank-1];
    if (id === 'scout') {
      run.reserve += [40,50,60][rank-1];
      for (const op of run.squad) {
        op.p.max += [10,12,15][rank-1];
        op.p.hp += [10,12,15][rank-1];
      }
    }
  }
};

function applyBroadcast(id) {
  const style = DFStyles.find(row => row.id === id) || DFStyles[0];
  document.documentElement.dataset.broadcast = style.id;
  document.documentElement.style.setProperty('--signal', style.signal);
  if (typeof buildYard==='function') buildYard();
}

function paintBroadcast() {
  const id = document.documentElement.dataset.broadcast || 'signal';
  if (id === 'signal' || typeof ctx === 'undefined') return;
  ctx.save();
  if (id === 'noir') {
    for (let i = 0; i < 18; i++) {
      ctx.fillStyle = '#ffffff16';
      ctx.fillRect((i * 197 + animation * 12) % W, (i * 131) % H, 2, 2);
    }
  } else if (id === 'neon') {
    ctx.fillStyle = '#7dfff028';
    ctx.fillRect(0, (animation * 42) % H, W, 3);
  } else if (id === 'pulp') {
    ctx.strokeStyle = '#140c0c';
    ctx.lineWidth = 10;
    ctx.strokeRect(14, 14, W - 28, H - 28);
    ctx.strokeStyle = '#f4efe2';
    ctx.lineWidth = 2;
    ctx.strokeRect(20, 20, W - 40, H - 40);
  } else if (id === 'bone') {
    for (let i = 0; i < 12; i++) {
      ctx.fillStyle = '#d6e38a22';
      ctx.beginPath();
      ctx.arc((i * 223 + Math.sin(animation + i) * 20) % W, (i * 97 + animation * 8) % H, 10, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (id === 'vhs') {
    ctx.fillStyle = '#ffffff1c';
    ctx.fillRect(0, (animation * 70) % (H + 40) - 20, W, 8);
    ctx.fillStyle = '#ff4d6a14';
    ctx.fillRect(3, 0, 7, H);
  }
  ctx.restore();
}

function mountCareerControls() {
  const styles = document.getElementById('stylePick');
  if (!styles || styles.childElementCount) return;
  for (const style of DFStyles) {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.style = style.id;
    button.innerHTML = `<strong>${style.name}</strong><small>${style.detail}</small>`;
    button.onclick = () => {
      setDeviceStyle(style.id);
      applyBroadcast(style.id);
      for (const peer of styles.children) peer.setAttribute('aria-pressed', String(peer === button));
    };
    styles.append(button);
  }
  applyBroadcast(record.career.style || 'signal');
  const current = [...styles.children].find(button => button.dataset.style === (record.career.style || 'signal'));
  if (current) current.setAttribute('aria-pressed', 'true');
}

function fillCareerLists() {
  const contracts = document.getElementById('contractList');
  const mastery = document.getElementById('masteryList');
  if (contracts) {
    contracts.replaceChildren();
    for (const contract of DFContracts) {
      const row = document.createElement('li');
      const done = !!record.career.contracts[contract.id];
      row.textContent = `${done ? 'Cleared' : 'Open'} · ${contract.name} · ${contract.detail} Unlocks ${DFRelics[contract.relic].name}.`;
      contracts.append(row);
    }
  }
  if (mastery) {
    mastery.replaceChildren();
    const entries = Object.entries(record.career.mastery || {});
    if (!entries.length) {
      const row = document.createElement('li');
      row.textContent = 'Kills with a firearm raise its damage for good, up to +6.';
      mastery.append(row);
    }
    for (const [weapon, kills] of entries) {
      const row = document.createElement('li');
      row.textContent = `${weapon} · ${kills} kills · +${DF.masteryBonus(record.career, weapon)} damage`;
      mastery.append(row);
    }
  }
}

globalThis.DF = DF;
