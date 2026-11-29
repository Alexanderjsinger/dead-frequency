'use strict';
// Playtest layer for the endless descent. Loaded before game.js.
// Game.js calls these with the live run. Numbers come from DFWaves and DFArmory.

const DFOverhaul = {
  version: 'playtest-1',

  ensureCareer(career) {
    career.cyclesCleared = career.cyclesCleared || career.wins || 0;
    career.armory = career.armory || {owned: ['Service pistol', 'Combat knife'], tracks: {}, blueprints: []};
    if (!career.armory.owned.includes('Service pistol')) career.armory.owned.unshift('Service pistol');
    if (!career.armory.owned.includes('Combat knife')) career.armory.owned.push('Combat knife');
    career.loadout = career.loadout || {sidearm: 'Service pistol', primary: null, heavy: null, melee: 'Combat knife', cards: []};
    career.vitals = career.vitals || {};
    career.cores = career.cores || 0;
    career.cards = career.cards || {};
    career.runs = Array.isArray(career.runs) ? career.runs.slice(-20) : [];
    career.bestDepth = career.bestDepth || 0;
    career.friendlyFire = !!career.friendlyFire;
    career.reducedMotion = !!career.reducedMotion;
    if (globalThis.DFArmory && career.totalKillsForVitals == null) {
      const bonus = Math.min(5, Math.floor((career._lifetimeKills || 0) / 25));
      if (bonus && !career.vitals.vitality) career.vitals.vitality = bonus;
    }
    return career;
  },

  cycleFactor(wave) {
    const C = DFWaves.cycles || {};
    const n = Math.max(0, DFWaves.cycle(wave) - 1);
    return {
      hp: (C.hpMult || 1) ** n,
      carry: 1 + (C.hpCarry || 0) * DFWaves.total * n / Math.max(1, wave),
      damage: (C.damageMult || 1) ** n,
      credits: (C.creditMult || 1) ** n,
      n
    };
  },

  bounds(run, width, height) {
    if (!run || run.visit || run.wave < 4 || globalThis.DFRooms?.jungleRoom(run.wave)) return {w: width, h: height};
    return {w: width * 2, h: height};
  },

  camera(run, width, height) {
    const bounds = this.bounds(run, width, height);
    const player = run?.squad?.[0]?.p || {x: width / 2, y: height / 2};
    return {
      x: Math.max(0, Math.min(bounds.w - width, player.x - width / 2)),
      y: Math.max(0, Math.min(bounds.h - height, player.y - height / 2)),
      w: bounds.w,
      h: bounds.h
    };
  },

  dressMap(run, obstacles, width, height) {
    const rooms = globalThis.DFRooms;
    if (!run || !rooms || run.wave < 4) return;
    const list = rooms.biomes[run.region?.name] || rooms.biomes.Jungle;
    const pick = list[Math.abs(run.seed + run.wave) % list.length];
    for (const box of pick) obstacles.push({x: box[0], y: box[1], w: box[2], h: box[3]});
    if (run.wave >= 4) {
      for (const box of pick) obstacles.push({x: box[0] + width * .5, y: box[1], w: box[2], h: box[3]});
      obstacles.push({x: width - 30, y: height * .35, w: 36, h: height * .3});
    }
  },

  scaleDirector(run, entry) {
    const C = DFWaves.cycles || {};
    const n = Math.max(0, DFWaves.cycle(run.wave) - 1);
    const duo = run.squad.length > 1;
    const budget = (entry.budget * ((C.budgetMult || 1) ** n) + (C.budgetAdd || 0) * n) * (run.route?.budgetMult || 1) * (duo ? 1.4 : 1);
    const alive = Math.min(40, Math.round(entry.maxAlive * (duo ? 1.25 : 1) + (C.maxAliveAdd || 0) * n));
    return {budget, alive};
  },

  scaleEnemy(enemy, run) {
    const factor = this.cycleFactor(run.wave);
    const inCycle = ((run.wave - 1) % DFWaves.total);
    const carried = 1 + (DFWaves.cycles?.hpCarry || 0) * inCycle / DFWaves.total * 0;
    enemy.hp *= factor.hp * (1 + (DFWaves.cycles?.hpCarry || 0) * factor.n * .35);
    enemy.maxHp = enemy.hp;
    enemy.damage *= factor.damage;
    if (run.distortions?.includes('rush')) enemy.speed *= 1.1;
    if (run.distortions?.includes('armor') && enemy.elite && enemy.elite !== 'armored') {
      enemy.hp *= DFWaves.elites.armored?.hpMult || 1.4;
      enemy.maxHp = enemy.hp;
    }
    enemy.hp = Math.round(enemy.hp);
    enemy.maxHp = enemy.hp;
    void carried;
  },

  payKill(run, enemy, bosses, guests, specials) {
    const econ = DFWaves.economy || {};
    const act = DFWaves.act(run.wave).id;
    let pay = (econ.creditsPerKill || [2])[act - 1] ?? 1;
    if (bosses.includes(enemy.type)) pay += econ.bossBonus || 35;
    else if (enemy.type === 'warden') pay += econ.wardenBonus || 15;
    else if (guests.includes(enemy.type) || specials.includes(enemy.type)) pay += econ.specialBonus || 6;
    if (enemy.elite) pay *= econ.eliteMult || 3;
    if (run.streak && run.streak % 5 === 0) pay += 5;
    const combo = this.comboMult(run);
    const creditMult = 1 + (combo - 1) * (DFArmory.combo?.creditsUseMultiplier ?? .5);
    return Math.max(1, Math.round(pay * creditMult * this.cycleFactor(run.wave).credits * (run.route?.creditMult || 1)));
  },

  payClear(run) {
    const econ = DFWaves.economy || {};
    const act = DFWaves.act(run.wave).id;
    const base = run.wave === 1 ? econ.openingClear : (econ.waveClear || [12])[act - 1] ?? 12;
    return Math.round(base * this.cycleFactor(run.wave).credits * (run.route?.creditMult || 1));
  },

  comboMult(run) {
    const tiers = DFArmory.combo?.tiers || [1];
    const per = DFArmory.combo?.killsPerTier || 6;
    const index = Math.min(tiers.length - 1, Math.floor((run.comboKills || 0) / per));
    return tiers[index];
  },

  noteKill(run, enemy, melee) {
    run.comboKills = (run.comboKills || 0) + (melee ? 2 : 1);
    run.streakTime = DFArmory.combo?.window || 2.7;
    const meter = DFArmory.combo?.meterPerKill || {base: 1, elite: 4, boss: 15, melee: 2};
    const gain = (enemy.bossPhase != null && enemy.maxHp > 200 ? meter.boss : enemy.elite ? meter.elite : meter.base) * (melee ? meter.melee : 1);
    const conduit = 1 + (run._vitals?.conduit || 0) * (DFArmory.vitals?.conduit?.perRank || 0);
    const huddle=trained('huddle',run) && this.comboMult(run)>=3 ? tuning.huddle : 1;
    const pep=trained('pep-talk',run) && run.p.hp<run.p.max*tuning.pepHealth ? tuning.pepGain : 1;
    const pack=melee && trained('pack-sense',run) ? 3/meter.melee : 1;
    run.meter = Math.min(DFArmory.combo.meterFull,run.meter+gain*conduit*huddle*pep*pack);
  },

  onHurt(run) {
    const per = DFArmory.combo?.killsPerTier || 6;
    const drop = DFArmory.combo?.dropOnHit || 1;
    run.comboKills = Math.max(0, (run.comboKills || 0) - drop * per);
  },

  incoming(damage, run, op, closeAttack=false) {
    let amount = damage;
    const reduction=!closeAttack && run.cards?.foodfight ? [1,.7,.65,.6][run.cards.foodfight] : 1;
    const close=closeAttack && trained('thick-skin',run) && op.hero===run.hero;
    amount*=Math.min(reduction,close?tuning.closeReduction:1);
    if (run.overload?.name==='Last stand') {run.blockedDamage=(run.blockedDamage||0)+amount;return 0;}
    if (amount>=op.p.hp+run.armor && barkRevive(op)) return 0;
    if (run.cards?.resurrection && !run.resurrected && op.p.hp + run.armor - amount <= 0) {
      run.resurrected = true;
      op.p.hp = Math.max(1, Math.round(op.p.max * ([.5, .5, .6, .7][run.cards.resurrection] || .5)));
      op.invuln = 2;
      return 0;
    }
    return amount;
  },

  ownedBlades(ids) {
    return DFArmory.melee.filter(item=>item.id==='Combat knife' || ids.includes(item.id)).map(item=>item.id);
  },

  implementedVitals: new Set(['vitality','plating','bandolier','grenadier','footwork','conduit','uplink','knuckles','lifeline','beam']),
  vitalBonus(run,id) {
    return (run?._vitals?.[id] || 0)*DFArmory.vitals[id].perRank;
  },
  buyVital(record,id) {
    const career=record.career, spec=DFArmory.vitals[id];
    if (!this.implementedVitals.has(id) || !spec) return false;
    const rank=career.vitals[id] || 0;
    const price=Math.round(spec.baseCredits*spec.growth**rank);
    if (rank>=spec.ranks || career.cores<1 || record.credits<price) return false;
    record.credits-=price;
    career.cores--;
    career.vitals[id]=rank+1;
    return true;
  },
  prepareRun(run, record) {
    const career = this.ensureCareer(record.career);
    const params = run.practiceParams;
    if (params?.has('debug') && params.has('cycle')) {
      const cycle = Math.max(1, Number(params.get('cycle')) || 1);
      run.wave = (cycle - 1) * DFWaves.total;
    }
    run.owned = new Set(career.armory.owned.filter(id => DFArmory.guns.some(gun => gun.id === id) || id === 'Service pistol'));
    run.owned.add('Service pistol');
    run.tree = {...career.tree};
    const signature = DFCharacters.roster[run.hero].branches.weapon.title;
    if (run.tree.weapon) run.owned.add(signature);
    const slot = run.tree.weapon && Object.values(career.loadout).includes(signature) ? signature : career.loadout.primary || career.loadout.sidearm || 'Service pistol';
    if (run.owned.has(slot)) run.weapon = slot;
    run.meleeOwned = this.ownedBlades(career.armory.owned);
    run.meleeId = run.meleeOwned.includes(career.loadout.melee) ? career.loadout.melee : 'Combat knife';
    run.meleeFuel = 100;
    run.comboKills = 0;
    run.meter = 0;
    run.heat = 0;
    run.heatLock = 0;
    run.distortions = [];
    run.unsecured = [];
    const artifacts = DF.selectedArtifacts(career);
    run.cards = Object.fromEntries(artifacts.map(id=>[id,DF.artifactRank(career,id)]));
    run._vitals = career.vitals;
    const vit = DFArmory.vitals || {};
    const rank = career.vitals.vitality || 0;
    const plate = career.vitals.plating || 0;
    for (const op of run.squad) {
      op.p.max = Math.round(op.p.max * (1 + rank * (vit.vitality?.perRank || .05)));
      op.p.hp = op.p.max;
    }
    run.armor += Math.round((run.squad[0].p.max) * plate * (vit.plating?.perRank || .05));
    if (run.cards.quickdraw) run.fireDelay *= 1 - ([0, .2, .25, .3][run.cards.quickdraw] || 0);
    for (const id of artifacts) if (DF.relics[id]) DF.applyRelic(run,career,id);
    if (run.cards.cardio) for (const op of run.squad) op.p.speed *= 1 + [.12,.15,.18][run.cards.cardio-1];
    if (run.cards.packrat) {
      addReserve(run,Math.round(run.reserve * [.5,.6,.75][run.cards.packrat-1]));
      for (const key of ['grenade','molotov','brick','stink']) run.throwStock[key] += [1,1,2][run.cards.packrat-1];
    }
    const bandolier=this.vitalBonus(run,'bandolier');
    run.reserveCapacity=Math.round(DFArmory.ammo.baseReserveCapacity*(1+bandolier));
    run.reserve=Math.min(run.reserveCapacity,Math.round(run.reserve*(1+bandolier)));
    for (const kind of Object.keys(run.throwStock)) run.throwStock[kind]+=this.vitalBonus(run,'grenadier');
    applyStartingTalents(run);
    run.scoreMult = 1;
    run.dog = run.cards.goodboy ? {hp: 40, x: run.p.x, y: run.p.y} : null;
    run.log = {seed: run.seed, waves: []};
  },

  act(run, dt, living) {
    run.heatLock = Math.max(0, (run.heatLock || 0) - dt);
    if (!run.heatLock) run.heat = Math.max(0, (run.heat || 0) - dt * 18);
    if (run.overload) {
      run.overloadTime-=dt;
      if (run.overloadTime<=0) finishOverload(run);
    }
    if (run.cards?.steppedinit && living[0]) {
      const drain = [0, .5, .5, .4][run.cards.steppedinit] || .5;
      if (living[0].p.hp > living[0].p.max * .25) living[0].p.hp = Math.max(living[0].p.max * .25, living[0].p.hp - drain * dt);
      const aura = [0, 110, 125, 140][run.cards.steppedinit] || 110;
      for (const enemy of run.enemies) {
        if (enemy.hp > 0 && Math.hypot(enemy.x - living[0].p.x, enemy.y - living[0].p.y) < aura) {
          hurtEnemy(enemy,enemy.maxHp*.03*dt*(enemy.maxHp>400?.1:1));
        }
      }
    }
    if (run.dog && living[0]) {
      if(run.hero===2 && !run.companionSoundPlayed){
        run.companionSoundPlayed=true;sampleSound('friendlyDog',run.dog);
      }
      if (run.hero===2 && !run.radioMemory?.counts?.stray) reactOnRadio('stray');
      const dx = living[0].p.x - run.dog.x;
      const dy = living[0].p.y - run.dog.y;
      run.dog.x += dx * Math.min(1, dt * 3);
      run.dog.y += dy * Math.min(1, dt * 3);
      const prey = run.enemies.find(enemy => enemy.hp > 0 && Math.hypot(enemy.x - run.dog.x, enemy.y - run.dog.y) < 36);
      if (prey) {
        hurtEnemy(prey,18*dt*8);
        prey.stun = Math.max(prey.stun || 0, .2);
      }
    }
    for (const drop of run.dropsIncoming || []) {
      drop.t -= dt;
      if (drop.t <= 0) this.landDrop(run, drop, living);
    }
    run.dropsIncoming = (run.dropsIncoming || []).filter(drop => drop.t > 0);
    if (run.sentry?.time > 0) {
      run.sentry.time -= dt;
      run.sentry.cool = (run.sentry.cool || 0) - dt;
      if (run.sentry.cool <= 0) {
        const target = run.enemies.find(enemy => enemy.hp > 0 && Math.hypot(enemy.x - run.sentry.x, enemy.y - run.sentry.y) < 420);
        if (target) {
          hurtEnemy(target,8);
          target.hit = .08;
          run.sentry.cool = .22;
        }
      }
    }
    for (const enemy of run.enemies) {
      if ((enemy.burn || 0) > 0 && enemy.hp > 0) {
        enemy.burn -= dt;
        hurtEnemy(enemy,10*dt);
      }
    }
    if (run.noise > 0 && run.noiseAt && typeof move === 'function') {
      run.noise -= dt;
      const player = living[0]?.p;
      for (const enemy of run.enemies) {
        if (enemy.hp <= 0 || enemy.stun>0 || newEncounters[enemy.type] || enemy.speed >= 160) continue;
        const dx = run.noiseAt.x - enemy.x;
        const dy = run.noiseAt.y - enemy.y;
        const len = Math.hypot(dx, dy) || 1;
        if (len < 70) continue;
        if (player && Math.hypot(enemy.x - player.x, enemy.y - player.y) < player.r + enemy.r + 36) continue;
        move(enemy, dx / len * 42 * dt, dy / len * 42 * dt);
      }
    }
  },

  swing(run, op, enemies) {
    const blade = DFArmory.melee.find(item => item.id === run.meleeId) || DFArmory.melee[0];
    if (op.dead || op.p.hp <= 0 || op.meleeWait > 0 || (blade.fuel && run.meleeFuel <= 0)) return;
    if (blade.fuel) {
      run.meleeFuel = Math.max(0,run.meleeFuel-(blade.fuelCost || 8));
      run.noise = .4;
      run.noiseAt = op.p;
    }
    if (run.overload?.name==='Blackout' && trained('pounce',run) && op.hero===run.hero) {
      const closest=enemies.filter(e=>e.hp>0 && distance(e,op.p)<=tuning.pounce+blade.reach && clearShot(op.p,e))
        .sort((a,b)=>distance(a,op.p)-distance(b,op.p))[0];
      if (closest) pushAlong(op.p,Math.atan2(closest.y-op.p.y,closest.x-op.p.x),Math.min(tuning.pounce,Math.max(0,distance(op.p,closest)-closest.r-op.p.r)));
    }
    op.meleeWait = blade.rate;
    const p = op.p;
    const motion = op.intent?.move;
    const aim = op.intent?.aim;
    const halfArc = blade.arc * Math.PI / 360;
    const pAngle = Math.atan2(aim?.y ?? motion?.y ?? 0,aim?.x ?? motion?.x ?? 0);
    const moving = Math.hypot(motion?.x || 0,motion?.y || 0) > .15;
    const targets = enemies.filter(enemy=>enemy.hp > 0 && distance(p,enemy) <= blade.reach+enemy.r && clearShot(p,enemy))
      .sort((a,b)=>distance(p,a)-distance(p,b));
    const inArc = (enemy, angle, width) =>
      Math.cos(Math.atan2(enemy.y-p.y,enemy.x-p.x)-angle) >= Math.cos(width) - .00001;
    const assist = !aim && targets.find(enemy=>!moving || inArc(enemy,pAngle,Math.min(Math.PI,halfArc+.3)));
    const angle = assist ? Math.atan2(assist.y-p.y,assist.x-p.x) : aim || moving ? pAngle : p.angle;
    combatCue('slash',{...p,r:blade.reach,arc:halfArc,color:blade.color},angle);
    for(const box of run.fieldCover || []){
      if(box.hp<=0)continue;
      const edge={x:clamp(p.x,box.x,box.x+box.w),y:clamp(p.y,box.y,box.y+box.h)};
      if(distance(p,edge)<=blade.reach && inArc(edge,angle,halfArc)){
        const reach=distance(p,edge);
        const near={x:edge.x+(p.x-edge.x)*4/Math.max(1,reach),y:edge.y+(p.y-edge.y)*4/Math.max(1,reach)};
        if(clearShot(p,near))damageFieldCover(box,blade.damage);
      }
    }
    let hits = 0;
    for (const enemy of targets) {
      if (!inArc(enemy,angle,halfArc)) continue;
      const boss = bosses.includes(enemy.type);
      const flank = Math.atan2(p.y-enemy.y,p.x-enemy.x);
      const shield = shieldBlocks(enemy,{dx:enemy.x-p.x,dy:enemy.y-p.y});
      const staggered = enemy.stun > 0 || enemy.hit > 0;
      if (shield && !blade.breaksShield && run.overload?.name!=='Blackout') { combatCue('block',enemy,flank); continue; }
      const execute = run.overload?.name==='Blackout' || !boss && (staggered || (blade.id === 'Combat knife' && Math.cos(flank-enemy.angle)<-.6 &&
        enemy.hp <= blade.damage*1.5));
      const recovery = boss && enemy.recovery > 0 ? 1.6 : 1;
      hurtEnemy(enemy,execute ? enemy.hp : blade.damage*recovery*(1+(run._vitals?.knuckles || 0)*.08),null,trained('sudden-death',run)?3:2);
      if (!boss) {
        enemy.stun = Math.max(enemy.stun || 0,blade.stun ?? .23);
        if (blade.bleed) enemy.bleed = Math.max(enemy.bleed || 0,blade.bleed);
        if (blade.push && enemy.hp > 0) {
          const steps = Math.ceil(blade.push/12);
          const dx = -Math.cos(flank)*blade.push/steps;
          const dy = -Math.sin(flank)*blade.push/steps;
          for (let step=0; step<steps; step++) move(enemy,dx,dy);
        }
      }
      enemy.hit = .12;
      if (enemy.hp <= 0) {
        enemy.meleeKill = true;
        const ammo = (execute ? 8 : 0)+(blade.ammoOnKill || 0);
        if (ammo) {
          addReserve(run,ammo);
          combatCue('execute',{...enemy,amount:ammo},angle);
        }
        if (execute) reactOnRadio('execution');
      } else combatCue('hit',enemy);
      if (++hits >= (blade.maxHits || Infinity)) break;
    }
    if (hits && !record.career.reducedMotion) run.shake = (run.shake || 0) + 3;
    tone(hits ? 150 : 270,hits ? 74 : 125,.09,hits ? .045 : .021,'triangle');
  },

  overload(run) {
    const full = DFArmory.combo?.meterFull || 60;
    if ((run.meter || 0) < full) return;
    const spec = DFArmory.overloads?.[run.hero] || DFArmory.overloads?.[0];
    run.meter = 0;
    run.overload = spec;
    run.overloadTime = {Feedback:trained('long-feedback',run)?tuning.feedback:8,
      Blackout:trained('long-night',run)?tuning.blackout:6,'Last stand':trained('long-shift',run)?tuning.lastStand:8,
      'Dead air':trained('long-timeout',run)?tuning.timeout:3}[spec.name];
    run.blockedDamage=0;
    if (spec?.name === 'Dead air') {
      for (const enemy of run.enemies) if (enemy.hp > 0) enemy.stun = Math.max(enemy.stun || 0, run.overloadTime);
    }
    if (spec.name==='Last stand') for (const op of run.squad) { op.ammo=run.mag;op.reload=0; }
  },

  landDrop(run, drop, living) {
    if (drop.id === 'resupply') {
      const rounds = DFArmory.airdrops.find(spec=>spec.id==='resupply').rounds;
      addReserve(run,rounds);
      for (const op of living) op.ammo = Math.min(run.mag, op.ammo + 6);
      run.ammo = run.squad[0].ammo;
      run.airdropNotice = {until:run.elapsed+3,text:`Ammo delivered · +${rounds} reserve`};
    } else if (drop.id === 'medstation') {
      for (const op of living) if (Math.hypot(op.p.x - drop.x, op.p.y - drop.y) < 90) op.p.hp = Math.min(op.p.max, op.p.hp + 36);
    } else if (drop.id === 'sentry') {
      run.sentry = {x: drop.x, y: drop.y, time: 25};
    } else if (drop.id === 'bomb') {
      for (const enemy of run.enemies) {
        if (Math.hypot(enemy.x - drop.x, enemy.y - drop.y) < 180) hurtEnemy(enemy,Math.min(enemy.maxHp*.2,220));
      }
      if (living[0]) living[0].p.hp = Math.max(1, living[0].p.hp - 25);
    } else if (drop.id === 'reinforce' && run.squad[1]?.dead) {
      run.squad[1].dead = false;
      run.squad[1].p.hp = run.squad[1].p.max * .5;
    } else {
      for (const enemy of run.enemies) {
        if (Math.hypot(enemy.x - drop.x, enemy.y - drop.y) < 120) hurtEnemy(enemy,40);
      }
    }
  },

  onBandHit(run, enemy, bullet) {
    if (!run.bands?.length || !enemy || enemy.hp <= 0) return;
    if (run.bands.includes('static')) enemy.stun = Math.max(enemy.stun || 0, .15);
    if (run.bands.includes('ember')) enemy.burn = Math.max(enemy.burn || 0, 2);
    if (run.bands.includes('hollow') && Math.random() < .15) hurtEnemy(enemy,bullet?.damage || 0,bullet?.trigger);
  },

  onBandKill(run) {
    if (!run.bands?.length) return;
    if (run.bands.includes('ward')){
      const before=run.armor || 0;
      run.armor=Math.min(60,before+2);
      if(run.armor>before)combatCue('ward',{...run.p,amount:run.armor-before});
    }
    if (run.bands.includes('signal')) run.streakTime = Math.max(run.streakTime || 0, 3.4);
  },

  resupplyStatus(run, record) {
    const spec = DFArmory.airdrops.find(item=>item.id==='resupply');
    const remaining = Math.ceil((run.resupplyReadyAt || 0) - run.elapsed);
    let blocked = '';
    if ((run.resupplyCalls || 0) >= spec.limitPerWave) blocked = 'All ammo drops used for this wave';
    else if (remaining > 0) blocked = `Next ammo drop in ${remaining}s`;
    else if (record.credits < spec.cost) blocked = `Need ${spec.cost-record.credits} more credits for ammo`;
    return {spec,blocked,remaining};
  },

  callResupply(run, record) {
    const {spec,blocked} = this.resupplyStatus(run,record);
    if (blocked) return blocked;
    const op = livingOps()[0];
    if (!op) return '';
    const bounds = this.bounds(run,W,H);
    record.credits -= spec.cost;
    run.resupplyCalls = (run.resupplyCalls || 0) + 1;
    run.resupplyReadyAt = run.elapsed + spec.cooldown*(1-(run._vitals?.uplink || 0)*DFArmory.vitals.uplink.perRank);
    run.dropsIncoming.push({id:spec.id,x:clamp(op.p.x+40,28,bounds.w-28),y:op.p.y,t:spec.delay});
    run.noise = 2;
    run.noiseAt = {x:op.p.x,y:op.p.y};
    return `Ammo inbound · −${spec.cost} cr`;
  },

  offerCycle(run) {
    const picked = new Set(run.distortions || []);
    const pool = DFWaves.distortions.filter(item => !picked.has(item.id));
    const rng = run.rng || Math.random;
    const offers = [];
    const bag = [...pool];
    while (offers.length < 3 && bag.length) {
      const index = Math.floor((typeof rng === 'function' ? rng() : Math.random()) * bag.length);
      offers.push(bag.splice(index, 1)[0]);
    }
    run.offers = offers.map(item => [item.name, item.detail, state => {
      state.distortions = state.distortions || [];
      state.distortions.push(item.id);
      state.scoreMult = 1 + state.distortions.length * (DFWaves.cycles?.scoreMultPerDistortion || .25);
    }]);
    run.cycleBreak = true;
  },

  afterDistortion(run, record) {
    record.career.cyclesCleared = Math.max(record.career.cyclesCleared || 0, DFWaves.cycle(run.wave));
    record.career.bestDepth = Math.max(record.career.bestDepth || 0, run.wave);

    run.cycleBreak = false;
  },

  onOutpost(run, record) {
    run.meleeFuel = 100;
    const clearedWave = run.wave-Number(!!run.pendingFight);
    if (!run.resumingOutpost || run.trial === undefined) {
      const guns = DFArmory.guns.filter(gun=>gun.market && clearedWave >= gun.market.wave &&
        (!gun.market.merchant || run.shopSale < 1) && (!gun.market.blueprint || record.career.armory.blueprints.includes(gun.id)) &&
        !run.owned.has(gun.id));
      run.trial = guns.length ? guns[Math.abs(run.seed+run.wave)%guns.length].id : null;
    }
    const families = Object.keys(DFArmory.bandFamilies || {});
    run.bandOffer = null;
    if (clearedWave === 2 && !run.bands?.includes('ward')) run.bandOffer = 'ward';
    if (run.wave > 5 && families.length && !run.pendingRoute?.boss) {
      const family = families[Math.abs(run.seed + run.wave * 3) % families.length];
      run.bandOffer = family;
    }
    if (run.treeState?.bandWave===run.wave) run.bandOffer=null;
    if (!run.resumingOutpost && !run.pendingFight) this.pushLog(run, record);
    this.saveCheckpoint(run, record);
  },

  takeBand(run,choice=run.bandOffer) {
    if (!run.bandOffer) return;
    run.bands = run.bands || [];
    if (!bandChoices(run).includes(choice)) return;
    run.treeState ||= {};
    run.treeState.bandWave=run.wave;
    run.treeState.bandBiome=Math.floor((run.wave-1)/5);
    if (!run.bands.includes(choice)) run.bands.push(choice);
    else run.armor=Math.min(60,run.armor+10);
    run.bandOffer = null;
    rewardSound('success');
  },

  saveCheckpoint(run, record) {
    if (globalThis.DF_HEADLESS || run.practice || run.god || run.daily) return;
    const snap = {
      version: this.version, tree:{...run.tree}, treeState:{...run.treeState},
      rivalHunt:run.rivalHunt,findsReceipt:run.findsReceipt,
      wave: run.wave,
      seed: run.seed,
      sector: run.sector,
      runStats: run.runStats,
      lastRoom: run.lastRoom,
      elapsed: run.elapsed,
      radioMemory: run.radioMemory,
      cleared: run.cleared,
      bestStreak: run.bestStreak,
      duoClears: run.duoClears,
      damage: run.damage,
      fireDelay: run.fireDelay,
      reloadSpeed: run.reloadSpeed,
      tiers: run.tiers,
      pendingExit:run.exit ? {drops:run.drops} : null,
      paidClearWave:run.paidClearWave,
      pendingBoss: !!run.pendingBoss,
      pendingFight: !!run.pendingFight, trial:run.trial,
      resumeAtRoute: !!run.resumeAtRoute,
      rewardWeapon: run.rewardWeapon,
      rewardAmmo: run.rewardAmmo,
      startXp: run.startXp,
      creditsEarned: run.creditsEarned,
      spent: run.spent,
      tripSpent: run.tripSpent,
      jungleRifleAwarded: !!run.jungleRifleAwarded,
      jungleBossReward: run.jungleBossReward,
      unlockedArtifact: run.unlockedArtifact,
      weapon: run.weapon,
      meleeId: run.meleeId,
      meleeOwned: run.meleeOwned,
      reserveCapacity:run.reserveCapacity, reserve: run.reserve,
      magBonus: run.magBonus || 0,
      armor: run.armor,
      score: run.score || 0,
      kills: run.kills,
      distortions: run.distortions || [],
      bands: run.bands || [],
      owned: [...run.owned],
      loadout: run.loadout,
      stock: run.stock,
      throwStock: run.throwStock,
      secondary: run.secondary,
      mapPath: run.mapPath,
      route: run.route,
      unsecured: run.unsecured || [],
      meter: run.meter || 0,
      cards: run.cards || {},
      resurrected: !!run.resurrected,
      hero: run.hero,
      squad: run.squad.map(op => ({hero: op.hero, hp: op.p.hp, max: op.p.max, ammo: op.ammo, speed:op.p.speed, magazines:[...op.magazines], dead: !!op.dead}))
    };
    persistCheckpoint(snap,record);
  },

  peekCheckpoint() {
    return typeof checkpointFor === 'function' ? checkpointFor() : null;
  },

  restore(snap, makeOperator, width) {
    const lead = makeOperator(0, snap.hero || 0, snap.squad?.[0]?.max || 100, snap.squad?.[0]?.speed || 235, width / 2);
    lead.p.hp = snap.squad?.[0]?.hp ?? lead.p.max;
    lead.ammo = snap.squad?.[0]?.ammo ?? 12;
    lead.magazines = new Map(snap.squad?.[0]?.magazines || []);
    const squad = [lead];
    const companion = snap.squad?.[1];
    if (companion) {
      const partner = makeOperator(1,companion.hero,companion.max,companion.speed || 235,width/2+40);
      partner.p.hp = companion.hp;
      partner.ammo = companion.ammo;
      partner.magazines = new Map(companion.magazines || []);
      partner.dead = companion.dead;
      squad.push(partner);
    }
    const run = {
      rivalHunt:snap.rivalHunt?DFSessionStore.clone(snap.rivalHunt):null,findsReceipt:snap.findsReceipt,
      tree:snap.tree || {}, treeState:snap.treeState || {}, hero: snap.hero || 0, weapon: snap.weapon || 'Service pistol', owned: new Set(snap.owned || ['Service pistol']),
      stock: {z: 0, x: 0, c: 0, ...snap.stock}, spent: snap.spent || 0, tripSpent: snap.tripSpent || 0, duoClears: snap.duoClears || 0,
      unlockedArtifact: snap.unlockedArtifact,
      startXp: snap.startXp, creditsEarned:snap.creditsEarned, jungleRifleAwarded: !!snap.jungleRifleAwarded, jungleBossReward: snap.jungleBossReward,
      armor: snap.armor || 0, cleared: snap.cleared ?? snap.wave, bestStreak: snap.bestStreak || 0, seed: snap.seed,
      sector: snap.sector ?? 1, paidClearWave:snap.paidClearWave, pendingBoss:!!snap.pendingBoss, pendingFight:!!snap.pendingFight, trial:snap.trial, resumeAtRoute:!!snap.resumeAtRoute, rewardWeapon:snap.rewardWeapon, rewardAmmo:snap.rewardAmmo,
      runStats:snap.runStats || {shots:0,hits:0,kills:snap.kills || 0,streak:0,dealt:0,taken:0}, lastRoom:snap.lastRoom,
      secondary: snap.secondary || 'grenade', throwStock: {grenade: 2, molotov: 0, brick: 2, stink: 0, ...snap.throwStock},
      thrown: [], zones: [], throwDelay: 0, radioMemory: snap.radioMemory, perkNotice: '', perkTime: 0,
      bossStarted: false, barrels: [], stains: [], bodies: [], blastRings: [],
      squad, p: lead.p, mapPath:snap.mapPath, route:snap.route, wave: snap.wave, kills: snap.kills || 0, score: snap.score || 0,
      streak: 0, streakTime: 0, powers: lead.powers, enemies: [], bullets: [], acid: [], target: null,
      particles: [], drops: [], ammo: lead.ammo, mag: 12, magBonus: snap.magBonus || 0, reserveCapacity:snap.reserveCapacity ?? Math.max(DFArmory.ammo.baseReserveCapacity,snap.reserve || 0), reserve: snap.reserve ?? 40, damage: snap.damage ?? 26,
      fireDelay: snap.fireDelay ?? .19, reloadSpeed: snap.reloadSpeed ?? 1.12, reload: 0, fire: 0, dodge: 0, roll: 0, invuln: 0, flash: 0,
      spawn: 0, left: 0, elapsed: snap.elapsed || 0, tiers: snap.tiers || {}, fuses: [], iceCracks: [],
      distortions: snap.distortions || [], bands: snap.bands || [], unsecured: snap.unsecured || [],
      cards: snap.cards || {}, resurrected: !!snap.resurrected,
      meter: snap.meter || 0, meleeId: snap.meleeId || 'Combat knife',
      meleeOwned: this.ownedBlades(snap.meleeOwned || [snap.meleeId]), meleeFuel:100,
      comboKills: 0, resumingOutpost: true
    };
    if (!run.meleeOwned.includes(run.meleeId)) run.meleeId = 'Combat knife';
    if (run.cards.goodboy) run.dog = {hp:40,x:lead.p.x,y:lead.p.y};
    return run;
  },

  extract(run, record) {
    const career = this.ensureCareer(record.career);
    career.armory.blueprints = career.armory.blueprints || [];
    for (const id of run.unsecured || []) {
      if (!career.armory.blueprints.includes(id)) career.armory.blueprints.push(id);
      if (!career.armory.owned.includes(id)) career.armory.owned.push(id);
    }
    const kept = (run.unsecured || []).length;
    run.unsecured = [];
    career.bestDepth = Math.max(career.bestDepth || 0, run.wave);
    this.pushLog(run, record, true);
    const depth = `C${DFWaves.cycle(run.wave)} · W${String(((run.wave - 1) % DFWaves.total) + 1).padStart(2, '0')}`;
    return `Extracted at ${depth}. ${kept} blueprint${kept === 1 ? '' : 's'} secured. Credits stay in the bunker.`;
  },

  onDeath(run, record) {
    record.career.bestDepth = Math.max(record.career.bestDepth || 0, run.wave);
    record.career.unsecuredLost = (run.unsecured || []).length;
    run.unsecured = [];
    this.pushLog(run, record, true);
    const killer = (run.lastHit || 'an arena hazard').replace(/^Gatekeeper /,'Burning Bush ');
    const contact = killer.endsWith(' contact') && enemyNames[killer.slice(0,-8)];
    const label = contact ? `${contact} close attack` : enemyNames[killer] || killer;
    const clues = {
      'Burning Bush charge':'Dodge sideways across the marked lane, then fire while it recovers.',
      'Burning Bush shock bolt':'Move between the lines of the fan or put solid cover between you and Burning Bush.',
      'Spitter acid bolt':'Break line of sight as soon as the dotted aim line appears.',
      'Cleaver Zombie lunge':'Step sideways when the two dashed lines appear.',
      'barrel blast':'Step away from red barrels before shooting them.',
      'lightning strike':'Leave the marked circle before the strike lands.'
    };
    const intro = clues[killer] || DFWaves.intros?.[killer.replace(/ contact$/, '')] ||
      'Keep a way out and move before the horde closes in.';
    return `Reached wave ${run.wave} · ${run.kills} kills. Downed by ${label}. ${intro}`;
  },

  pushLog(run, record, finished) {
    const row = {hero:run.hero, seed: run.seed, wave: run.wave, kills: run.kills, finished: !!finished, weapon: run.weapon};
    record.career.runs = [...(record.career.runs || []), row].slice(-20);
  },

  readPad(intent, slot) {
    const pads = navigator.getGamepads?.() || [];
    const pad = [...pads].filter(Boolean)[slot] || null;
    if (!pad) return;
    const dead = .2;
    const ax = Math.abs(pad.axes[0] || 0) < dead ? 0 : pad.axes[0];
    const ay = Math.abs(pad.axes[1] || 0) < dead ? 0 : pad.axes[1];
    if (ax || ay) intent.move = {x: ax, y: ay};
    const rx = pad.axes[2] || 0;
    const ry = pad.axes[3] || 0;
    if (Math.hypot(rx, ry) > dead) intent.aim = {x: rx, y: ry};
    if (pad.buttons[7]?.pressed || pad.buttons[0]?.pressed) intent.fire = true;
    if (pad.buttons[1]?.pressed) intent.melee = true;
    if (pad.buttons[0]?.pressed && pad.buttons[5]?.pressed === false && pad.buttons[10]?.pressed && pad.buttons[11]?.pressed) intent.overload = true;
    if (pad.buttons[2]?.pressed && !run.visit && !run.exit) intent.barrel = true;
    if (pad.buttons[4]?.pressed) intent.reload = true;
    if (pad.buttons[3]?.pressed) intent.dodge = true;
  },

  belt(run) {
    const career = run._careerLoadout;
    const names = [run.weapon, ...run.owned].filter((name, index, list) => list.indexOf(name) === index).slice(0, 3);
    void career;
    return names.map((name, index) => ({name, key: index + 1}));
  },

  nodeKinds: {
    fight: {name: 'Fight', detail: 'A straight wave.'},
    wild: {name:'Wild wave',detail:'More runners and a Warden · 25% more credits.'},
    treasure: {name:'Treasure',detail:'Collect 36 credits, then fight the next wave.'},
    merchant: {name:'Merchant',detail:'Trade at 30% off before the next fight.'},
    random: {name:'Random',detail:'Unknown encounter · can roll a cash reward or a shop discount.'},
    boss: {name: 'Super boss', detail: 'The broadcast is waiting. One way in.'}
  },

  routeFor(kind) {
    if (kind === 'wild') return {name: 'Wild wave', detail: this.nodeKinds.wild.detail, budgetMult: 1.28, creditMult: 1.25, weightBoost: {runner: 2, sprinter: 2}, extra: ['warden']};
    if (kind === 'treasure') return {name: 'Treasure', detail: this.nodeKinds.treasure.detail, visit:'treasure', cache:36};
    if (kind === 'merchant') return {name: 'Merchant', detail: this.nodeKinds.merchant.detail, visit:'merchant', merchant:true};
    if (kind === 'boss') return {name: 'Super boss', detail: this.nodeKinds.boss.detail, budgetMult: 1, creditMult: 1.2};
    return {name: 'Fight', detail: this.nodeKinds.fight.detail, budgetMult: 1, creditMult: 1};
  },

  buildMap(seed, actStart) {
    let state = (seed + actStart * 97) >>> 0;
    const rng = () => {
      state = Math.imul(state ^ 0x9e3779b9, 1664525) + 1013904223 >>> 0;
      return state / 4294967296;
    };
    const bag = ['fight', 'fight', 'wild', 'treasure', 'merchant', 'random'];
    const floors = [];
    for (let floor = 0; floor < 5; floor++) {
      const boss = floor === 4;
      const count = boss ? 1 : 2 + (rng() < .55 ? 1 : 0);
      const nodes = [];
      for (let column = 0; column < count; column++) {
        let type = boss ? 'boss' : bag[Math.floor(rng() * bag.length)];
        if (actStart===1 && floor<4) {
          const opening = floor===0 ? ['fight'] : floor===1 ? ['fight','treasure','merchant'] :
            floor===2 ? ['merchant','fight','treasure'] : ['wild','merchant','treasure'];
          type = opening[column%opening.length];
        }
        nodes.push({id: `${actStart}:${floor}:${column}`, floor, column, type, links: []});
      }
      floors.push(nodes);
    }
    for (let floor = 0; floor < 4; floor++) {
      const here = floors[floor];
      const next = floors[floor + 1];
      for (let index = 0; index < here.length; index++) {
        const span = Math.max(1, here.length - 1);
        const aim = Math.round(index * (next.length - 1) / span);
        const pick = new Set([aim]);
        if (next.length > 1 && rng() < .6) pick.add(Math.max(0, Math.min(next.length - 1, aim + (rng() < .5 ? -1 : 1))));
        here[index].links = [...pick].map(column => next[column].id);
      }
      for (const node of next) {
        if (here.some(from => from.links.includes(node.id))) continue;
        here[Math.floor(rng() * here.length)].links.push(node.id);
      }
    }
    if (actStart === 1) {
      const [wild,...safer] = floors[3];
      for (const from of floors[2]) {
        const safe = safer.find(node => from.links.includes(node.id)) || safer[from.column % safer.length];
        from.links = [wild.id, safe.id];
      }
    }
    return {actStart, floors};
  },

  mapNode(map, id) {
    for (const floor of map.floors) {
      const found = floor.find(node => node.id === id);
      if (found) return found;
    }
    return null;
  },

  ensureMap(run) {
    const next = run.wave + 1;
    const actStart = Math.floor((next - 1) / 5) * 5 + 1;
    if (!run.descentMap || run.descentMap.actStart !== actStart) {
      run.descentMap = this.buildMap(run.seed || 1, actStart);
      const sameMap = id => typeof id === 'string' && id.startsWith(`${actStart}:`);
      run.mapPath = (run.mapPath || []).filter(sameMap);
    }
    run.mapPath = run.mapPath || [];
    const floor = (next - 1) % 5;
    if (floor > 0 && !run.mapPath.length) {
      const opening = run.descentMap.floors[0];
      run.mapPath = [opening[Math.floor((opening.length - 1) / 2)].id];
    }
    while (run.mapPath.length > floor) run.mapPath.pop();
    if (floor > 0 && run.mapPath.length < floor) {
      let cursor = run.mapPath.length ? this.mapNode(run.descentMap, run.mapPath[run.mapPath.length - 1]) : null;
      while (run.mapPath.length < floor) {
        const pool = run.descentMap.floors[run.mapPath.length];
        const nextId = cursor?.links?.find(id => pool.some(node => node.id === id)) || pool[0].id;
        run.mapPath.push(nextId);
        cursor = this.mapNode(run.descentMap, nextId);
      }
    }
    return run.descentMap;
  },

  choicesFrom(run) {
    const map = this.ensureMap(run);
    const floor = run.wave % 5;
    const row = map.floors[floor];
    if (!run.mapPath.length) return row;
    const from = this.mapNode(map, run.mapPath[run.mapPath.length - 1]);
    return row.filter(node => from?.links?.includes(node.id));
  },

  routePreview(run, node) {
    if (run.wave === 4 && node.type === 'boss') return 'Burning Bush · Burning ferns, fire rings and a vulnerable heart · Weapon and access to Harbor on clear.';
    if (run.wave === 3 && node.type === 'wild') {
      const primary = run.loadout?.primary;
      const slot = primary && primary !== 'Scout rifle' ? `replaces ${primary}` :
        primary ? 'resupplies your rifle' : 'fills the primary slot';
      return `Runners and a Warden. Clear for a Scout rifle + 32 rounds (${slot}) and 25% more credits.`;
    }
    return this.nodeKinds[node.type].detail;
  },

  mountRouteMap(run, host, onPick, cacheNode = null) {
    const map = this.ensureMap(run);
    let choices = this.choicesFrom(run);
    if (cacheNode) choices = [choices.find(node=>node.id===cacheNode) || choices[0]];
    const open = new Set(choices.map(node => node.id));
    const walked = new Set(run.mapPath);
    const here = run.mapPath.at(-1);
    let selected;
    let committed = false;
    const canvas = document.createElement('canvas');
    const width = canvas.width = 900;
    const height = canvas.height = 580;
    canvas.className = 'route-lines';
    canvas.setAttribute('aria-hidden', 'true');
    const ctx = canvas.getContext('2d');
    const layout = new Map();
    const buttons = new Map();
    host.dataset.region = regionForWave(run.wave+1).name.toLowerCase();
    host.replaceChildren(canvas);

    for (const row of map.floors) for (const node of row) {
      const x = .085 + (node.column + 1) / (row.length + 1) * .83;
      const y = .86 - node.floor * .183;
      layout.set(node.id, {x:x*width, y:y*height});
      const selectable = open.has(node.id);
      const marker = document.createElement(selectable ? 'button' : 'span');
      const name = node.type === 'boss' && map.actStart === 1 ? 'Burning Bush' : this.nodeKinds[node.type].name;
      marker.className = 'route-node';
      marker.dataset.kind = node.type;
      const safe=safetyMark(run,node);
      marker.dataset.state = selectable ? 'open' : node.id === here ? 'current' : walked.has(node.id) ? 'visited' : 'closed';
      marker.style.left = `${x*100}%`;
      marker.style.top = `${y*100}%`;
      const icon = document.createElement('canvas');
      icon.width = icon.height = 64;
      icon.setAttribute('aria-hidden', 'true');
      const ink = icon.getContext('2d');
      ink.scale(2.5,2.5);
      this.drawNodeIcon(ink,12.8,12.8,node.type,selectable || walked.has(node.id));
      marker.append(icon);
      const hunt=run.rivalHunt;
      if(hunt?.tracked && hunt.state==='seeking' && map.actStart+node.floor===hunt.wave){
        const badge=document.createElement('span');badge.className='nose-mark';badge.textContent='◎';marker.append(badge);
      }
      if (selectable && safe) {
        const paw=document.createElement('span');paw.className='nose-mark';paw.textContent='🐾';marker.append(paw);
      }
      if (selectable) {
        marker.type = 'button';
        marker.setAttribute('aria-label',cacheNode ? 'Continue to fight' : name+(safe?' · safe stop':''));
        marker.setAttribute('aria-pressed','false');
        const caption = document.createElement('span');
        caption.className = 'route-caption';
        caption.textContent = cacheNode ? 'Continue' : name;
        marker.append(caption);
        marker.onclick = () => activate(node);
        buttons.set(node.id, marker);
      } else {
        marker.setAttribute('aria-hidden','true');
      }
      if (node.id === here) {
        const tag = document.createElement('span');
        tag.className = 'route-here';
        tag.textContent = 'YOU';
        marker.append(tag);
      }
      host.append(marker);
    }

    for (const row of map.floors) {
      const badge = document.createElement('span');
      badge.className = 'route-depth';
      badge.style.top = `${(layout.get(row[0].id).y / height)*100}%`;
      badge.textContent = String(map.actStart + row[0].floor).padStart(2,'0');
      badge.setAttribute('aria-hidden','true');
      host.append(badge);
    }

    const paintPaths = () => {
      ctx.clearRect(0,0,width,height);
      for (const row of map.floors) {
        const y = layout.get(row[0].id).y;
        ctx.setLineDash([3,8]);
        ctx.strokeStyle = '#cab98832';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(width*.07,y);
        ctx.lineTo(width*.945,y);
        ctx.stroke();
      }
      for (const row of map.floors) for (const node of row) for (const id of node.links) {
        const from = layout.get(node.id);
        const to = layout.get(id);
        const taken = walked.has(node.id) && walked.has(id);
        const reachable = node.id === here && open.has(id);
        const active = reachable && selected?.id === id;
        ctx.strokeStyle = active ? '#ffdc91' : reachable ? '#c99d62' : taken ? '#91c19f' : '#91a98469';
        ctx.lineWidth = active ? 5 : reachable || taken ? 3.4 : 1.6;
        ctx.setLineDash(active || taken ? [] : reachable ? [11,6] : [2,8]);
        ctx.beginPath();
        ctx.moveTo(from.x,from.y);
        const bend = (from.y+to.y)/2;
        ctx.bezierCurveTo(from.x,bend,to.x,bend,to.x,to.y);
        ctx.stroke();
      }
      ctx.setLineDash([]);
    };
    const name = document.getElementById('routeName');
    const detail = document.getElementById('routeDetail');
    const hint = document.getElementById('routeHint');
    name.textContent = 'Choose your next stop';
    detail.textContent = run.rivalHunt?.tracked && run.rivalHunt.state==='seeking' ? '◎ '+run.rivalHunt.rival.name+' · Wave '+run.rivalHunt.wave : 'Highlight a route to see its encounter and reward.';
    hint.textContent = 'Select twice to travel';
    const select = node => {
      selected = node;
      for (const [id,button] of buttons) button.setAttribute('aria-pressed',String(id===node.id));
      name.textContent = buttons.get(node.id).getAttribute('aria-label');
      detail.textContent = this.routePreview(run,node)+(run.rivalHunt?.tracked && run.rivalHunt.state==='seeking' && map.actStart+node.floor===run.rivalHunt.wave?' · ◎ '+run.rivalHunt.rival.name+' · '+huntPayout(run.rivalHunt)+' cr':'');
      hint.textContent = 'Select again to enter';
      paintPaths();
    };
    const activate = node => {
      if (committed) return;
      if (selected?.id !== node.id) { select(node); return; }
      committed = true;
      if (cacheNode) onPick();
      else this.takeNode(run,node,onPick);
    };
    host.onkeydown = event => {
      if (event.repeat && ['Enter','Space'].includes(event.code)) {
        event.preventDefault();
        return;
      }
      const step = ['ArrowRight','ArrowDown'].includes(event.code) ? 1 :
        ['ArrowLeft','ArrowUp'].includes(event.code) ? -1 : 0;
      if (!step || !choices.length) return;
      event.preventDefault();
      const index = choices.findIndex(node => buttons.get(node.id) === document.activeElement);
      const node = choices[(Math.max(index,0)+step+choices.length)%choices.length];
      buttons.get(node.id).focus({preventScroll:true});
      select(node);
    };
    paintPaths();
    if (cacheNode) {
      select(choices[0]);
      name.textContent = 'Cache secured · +36 credits';
      detail.textContent = `Next fight · ${DFRooms.jungleRoom(run.wave+1)?.name || regionForWave(run.wave+1).name}`;
      hint.textContent = 'Continue or browse the Armory';
    } else if (choices.length === 1) select(choices[0]);
    buttons.get(choices[0]?.id)?.focus({preventScroll:true});
  },

  takeNode(run, node, onPick) {
    let kind = node.type;
    if (kind === 'random') {
      kind=randomEncounter(run,node);
    }
    run.mapPath = [...(run.mapPath || []), node.id];
    const route = this.routeFor(kind);
    if (node.type==='random') {
      route.unknown=true;
      if (kind==='treasure' && run.wave>=5 && sessionSave.careerMenuUnlocked) {
        route.mimic=mimicCache(run,node);
        run.treeState ||= {};
        run.treeState.randomCaches=(run.treeState.randomCaches||0)+1;
      }
    }
    if (run.wave === 3 && node.type === 'wild') {
      route.clearReward = 'Scout rifle';
      route.detail = 'Extra runners and a Warden · Clear for a Scout rifle and 32 rounds.';
    }
    onPick(route,node.column%3);
  },

  drawNodeIcon(ctx, x, y, type, lit) {
    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = lit ? '#fff6ea' : '#8d8680';
    ctx.fillStyle = ctx.strokeStyle;
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    if (type === 'fight') {
      ctx.beginPath();
      ctx.moveTo(-8, -7);
      ctx.lineTo(7, 8);
      ctx.moveTo(8, -7);
      ctx.lineTo(-7, 8);
      ctx.moveTo(3, 8);
      ctx.lineTo(8, 3);
      ctx.moveTo(-8, 3);
      ctx.lineTo(-3, 8);
      ctx.stroke();
    } else if (type === 'wild') {
      for (const dx of [-6, 0, 6]) {
        ctx.beginPath();
        ctx.arc(dx, -2, 2.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(dx - 1.2, 1, 2.4, 5);
      }
    } else if (type === 'treasure') {
      ctx.fillStyle = lit ? '#edb851' : '#8d8680';
      ctx.beginPath();
      ctx.moveTo(-9,7);
      ctx.lineTo(-9,-2);
      ctx.quadraticCurveTo(-9,-7,-5,-7);
      ctx.lineTo(5,-7);
      ctx.quadraticCurveTo(9,-7,9,-2);
      ctx.lineTo(9,7);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#39291b';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-8,-1);
      ctx.lineTo(8,-1);
      ctx.stroke();
      ctx.fillStyle = '#39291b';
      ctx.fillRect(-1.7,-2.5,3.4,5);
    } else if (type === 'merchant') {
      ctx.beginPath();
      ctx.moveTo(-8,-1);
      ctx.lineTo(-5,-7);
      ctx.lineTo(5,-7);
      ctx.lineTo(8,-1);
      ctx.closePath();
      ctx.moveTo(-6,-1);
      ctx.lineTo(-6,7);
      ctx.lineTo(6,7);
      ctx.lineTo(6,-1);
      ctx.moveTo(0,-1);
      ctx.lineTo(0,3);
      ctx.stroke();
    } else if (type === 'boss') {
      ctx.beginPath();
      ctx.ellipse(0, 0, 7, 4, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, 2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.font = 'bold 14px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('?', 0, 1);
    }
    ctx.restore();
  },

  boot(record, hooks) {
    if (globalThis.DF_HEADLESS) return;
    const panel = document.getElementById('panel');
    if (!panel || document.getElementById('bunkerButton')) return;
    const row = document.createElement('div');
    row.className = 'picker';
    row.id = 'careerMenu';
    const bunker = document.createElement('button');
    bunker.id = 'bunkerButton';
    bunker.type = 'button';
    bunker.textContent = 'Bunker';
    bunker.onclick = () => hooks.openBunker();
    const cont = document.createElement('button');
    cont.id = 'continueButton';
    cont.type = 'button';
    cont.textContent = 'Continue run';
    cont.hidden = !this.peekCheckpoint();
    cont.onclick = () => hooks.continueRun();
    const daily = document.createElement('button');
    daily.type = 'button';
    daily.textContent = 'Daily broadcast';
    daily.onclick = () => hooks.daily();
    row.append(bunker, cont, daily);
    panel.append(row);
    const wire = (id, label, action) => {
      const button = document.getElementById(id) || document.createElement('button');
      button.id = id;
      button.type = 'button';
      if (!button.textContent) button.textContent = label;
      button.onclick = action;
      if (!button.parentElement) document.querySelector('.touch')?.append(button);
    };
    wire('touchMelee', 'Melee', () => hooks.melee());
    wire('touchOverload', 'Overload', () => hooks.overload());
    void record;
  }
};

globalThis.DFOverhaul = DFOverhaul;
