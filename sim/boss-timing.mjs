// Isolate encounter pacing from deaths. No enemy HP, cooldown or spawn overrides.
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {createRun} from './headless.mjs';

const seed=48291;
const dt=1/60;
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);

function firingLane(player,target,cover,visible,bounds){
  const grid=28,queue=[{x:player.x,y:player.y}],seen=new Set();
  for(let index=0;index<queue.length;index++){
    const point=queue[index];
    if(index && distance(point,target)<270 && visible(point,target))return point.first;
    for(const [dx,dy] of [[0,1],[0,-1],[1,0],[-1,0]]){
      const x=point.x+dx*grid,y=point.y+dy*grid;
      const key=Math.round(x/grid)+','+Math.round(y/grid);
      if(seen.has(key)||x<36||y<36||x>bounds.w-36||y>bounds.h-36)continue;
      seen.add(key);
      if(cover.some(b=>b.hp!==0 && x>=b.x-17 && x<=b.x+b.w+17 && y>=b.y-17 && y<=b.y+b.h+17))continue;
      queue.push({x,y,first:point.first||{x,y}});
    }
  }
}

for(const wave of [5,10,15,20,25]){
  const context=createRun(seed,{wave,boss:true});
  const read=code=>vm.runInContext(code,context);
  // Same mid-power damage as tools/curve.mjs. The pistol still reloads normally.
  read('run.god=true;run.damage=DFWaves.scaling.baseDamage+8*Math.floor((run.wave-1)/2)+Math.min(6,Math.floor(run.wave/4))');
  const sim=context.DFSim,run=sim.run,bosses=read('bosses');
  const visible=read('clearShot'),cover=read('obstacles'),bounds=read('DFOverhaul.bounds(run,W,H)');
  const times={};
  let waypoint=null;
  for(let frame=0;frame<150/dt && sim.mode==='play' && !run.exit;frame++){
    const player=run.p;
    const target=run.enemies.filter(e=>e.hp>0 && !e.away).sort((a,b)=>distance(a,player)-distance(b,player))[0];
    const gap=target?distance(target,player):Infinity;
    let move={x:0,y:0};
    if(target && (!visible(player,target) || gap>280)){
      if(frame%8===0 || !waypoint)waypoint=firingLane(player,target,cover,visible,bounds);
      if(waypoint){
        const length=distance(waypoint,player)||1;
        move={x:(waypoint.x-player.x)/length,y:(waypoint.y-player.y)/length};
      }
    }else if(gap>0 && gap<115)move={x:(target.y-player.y)/gap,y:(player.x-target.x)/gap};
    sim.setIntent(0,{move,fire:true,melee:gap<50,dodge:gap<80 && frame%90===0});
    sim.step(dt);
    for(const enemy of run.enemies)if(bosses.includes(enemy.type)){
      const row=times[enemy.type]||=[0,0,0];
      row[enemy.bossPhase]+=dt;
    }
  }
  assert(run.exit,'W'+wave+' did not clear');
  for(const [type,phases] of Object.entries(times)){
    console.log('W'+wave,type,phases.map(n=>n.toFixed(1)+'s').join(' / '));
    assert(phases.every(n=>n>0 && n<=45),type+' phase outside target');
  }
}
