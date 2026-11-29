'use strict';

const DFSessionStore = {
  key: 'dead-frequency-v2',
  version: 3,
  clone(value) {
    return JSON.parse(JSON.stringify(value));
  },
  preferences(career = {}) {
    return {
      style: DF.styles.some(style => style.id === career.style) ? career.style : 'signal',
      reducedMotion: career.reducedMotion === true,
      friendlyFire: career.friendlyFire === true,
      sound: career.sound !== false
    };
  },
  load(storage) {
    const read = key => {
      try { return JSON.parse(storage.getItem(key)); }
      catch { return null; }
    };
    const live = this.key==='dead-frequency-v2';
    const source = read(this.key) || (live && read('dead-frequency-v1'));
    const doc = {
      version: this.version, operators: {}, device: this.preferences(source?.device || source?.career),
      dailyScores: [], firstDeathSeen: false, careerMenuUnlocked: false
    };
    for (let id=0; id<4; id++) doc.operators[id] = {record:DF.blankRecord(), checkpoint:null};
    if (source?.version === this.version && source.operators) {
      for (let id=0; id<4; id++) {
        const slot = source.operators[id];
        doc.operators[id] = {record:DF.hydrate(slot?.record), checkpoint:this.validCheckpoint(slot?.checkpoint,id)};
      }
      doc.dailyScores = Array.isArray(source.dailyScores) ? source.dailyScores.slice(0,10) : [];
      doc.relayRescued = source.relayRescued === true;
      doc.firstDeathSeen = source.firstDeathSeen === true;
      doc.careerMenuUnlocked = source.careerMenuUnlocked === true;
      return doc;
    }

    const shared = DF.hydrate(source);
    const used = [0,0,0,0];
    for (const entry of shared.career.runs) {
      if (entry?.finished && Number.isInteger(entry.hero) && entry.hero >= 0 && entry.hero < 4) used[entry.hero]++;
    }
    const owner = used.indexOf(Math.max(...used));
    const candidate = live && read('dead-frequency-run');
    const checkpoint = this.validCheckpoint(candidate,candidate?.hero);
    doc.operators[owner].record = shared;
    if (checkpoint) {
      if (checkpoint.hero !== owner) checkpoint.startXp = 0;
      doc.operators[checkpoint.hero].checkpoint = checkpoint;
    }
    doc.careerMenuUnlocked = shared.total > 0 || shared.scores.length > 0 || shared.career.runs.some(entry => entry?.finished);
    if (source || checkpoint) this.write(storage,doc);
    return doc;
  },
  validCheckpoint(value,id) {
    if (!value || value.version !== 'playtest-1' || !Number.isInteger(id) || id < 0 || id > 3 ||
        value.hero !== id || !Number.isSafeInteger(value.wave) || value.wave < 1 ||
        !Number.isFinite(value.seed) || !Array.isArray(value.squad) || !value.squad[0]) return null;
    const snap=this.clone(value);
    const h=snap.rivalHunt;
    if(h && (typeof h.id!=='string' || !h.rival || typeof h.rival.type!=='string' ||
        typeof h.rival.name!=='string' || typeof h.rival.id!=='string' || !Number.isInteger(h.seed) ||
        !Number.isSafeInteger(h.wave) || h.wave<1 || !['seeking','paid'].includes(h.state) ||
        ![h.fee,h.bounty,h.trackedBounty,h.paidFee].every(n=>Number.isSafeInteger(n) && n>=0)))snap.rivalHunt=null;
    return snap;
  },
  read(doc,id) {
    const record = this.clone(doc.operators[id].record);
    Object.assign(record.career,doc.device);
    return record;
  },
  latest(storage,doc) {
    try {
      const current = JSON.parse(storage.getItem(this.key));
      if (current?.version === this.version && current.operators) {
        return {...current,
          relayRescued:current.relayRescued || doc.relayRescued,
          firstDeathSeen:current.firstDeathSeen || doc.firstDeathSeen,
          careerMenuUnlocked:current.careerMenuUnlocked || doc.careerMenuUnlocked};
      }
    } catch {}
    return doc;
  },
  commit(storage,doc,id,record,checkpoint) {
    const current = this.latest(storage,doc);
    const slot = {record:this.clone(record),
      checkpoint:checkpoint === undefined ? current.operators[id].checkpoint : this.clone(checkpoint)};
    for (const key of Object.keys(doc.device)) delete slot.record.career[key];
    return this.update(storage,doc,{...current, operators:{...current.operators,[id]:slot}});
  },
  setStyle(storage,doc,style) {
    const current = this.latest(storage,doc);
    return this.update(storage,doc,{...current,device:{...current.device,style}});
  },
  setSound(storage,doc,sound) {
    const current = this.latest(storage,doc);
    return this.update(storage,doc,{...current,device:{...current.device,sound}});
  },
  saveDaily(storage,doc,entry) {
    const current = this.latest(storage,doc);
    const dailyScores = [...current.dailyScores,entry].sort((a,b)=>b.score-a.score).slice(0,10);
    return this.update(storage,doc,{...current,dailyScores});
  },
  update(storage,doc,next) {
    if (!this.write(storage,next)) return false;
    Object.assign(doc,next);
    return true;
  },
  write(storage,doc) {
    try { storage.setItem(this.key,JSON.stringify(doc)); return true; }
    catch { return false; }
  }
};
