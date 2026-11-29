import fs from 'node:fs';
import os from 'node:os';
const output=fs.mkdtempSync(os.tmpdir()+'/df-build-review-');
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,headless:true,args:['--no-sandbox']});
const base=process.env.PREVIEW_URL || 'http://127.0.0.1:8781/';
const errors=[];
const id=(p,name)=>p.locator('#'+name);
const mode=p=>p.evaluate(()=>DFSim.mode);
const tick=(p,n)=>p.evaluate(n=>{for(let i=0;i<n&&mode==='play';i++)DFSim.step(1/60);draw();},n);
const waitMode=(p,m)=>p.waitForFunction(m=>DFSim.mode===m,m,{polling:30,timeout:5000});
async function page(width=1280, opts={}) {
  const context=await browser.newContext({viewport:{width,height:width===390?844:800},hasTouch:width===390,isMobile:width===390,serviceWorkers:'block'});
  await context.route('https://fonts.googleapis.com/**',route=>route.abort());
  if(!opts.realtime) await context.addInitScript(()=>{window.requestAnimationFrame=()=>0;});
  const p=await context.newPage();
  p.on('pageerror',error=>errors.push(error.stack));
  await p.goto(base+(opts.query||'?debug&seed=48291'));
  return p;
}

try {
for(const width of [1280,390])for(const build of ['ranged','close']){
 const p=await page(width,{query:'?debug&fresh&seed=11'});
 await p.locator('[data-hero="'+(build==='close'?2:0)+'"]').click();
 assert((await p.locator('#operatorBrief').innerText()).includes(build==='close'?'Blackout':'Dead air'));
 await p.screenshot({path:output+'/'+width+'-'+build+'-title.png'});
 await p.locator('#action').click();
 for(let wave=1;wave<=5;wave++) {
  await p.keyboard.down('Space');
  let last='',prev=null,escape=0;
  for(let turn=0;turn<480;turn++) {
   const state=await p.evaluate(()=>({exit:!!run.exit,hp:run.p.hp,mode,nearest:run.enemies.filter(e=>e.hp>0).map(e=>({x:e.x-run.p.x,y:e.y-run.p.y,d:distance(e,run.p)})).sort((a,b)=>a.d-b.d)[0],x:run.p.x,y:run.p.y}));
   if(state.exit || state.mode!=='play')break;
   const t=state.nearest;
   let key='';
   if(wave>=3 && t) {
    if(t.d<145) key=Math.abs(t.x)>Math.abs(t.y)?(t.y>0?'w':'s'):(t.x>0?'a':'d');
    else if(t.d>260) key=Math.abs(t.x)>Math.abs(t.y)?(t.x>0?'d':'a'):(t.y>0?'s':'w');
    else if(turn%6<3) key=t.x>0?'w':'s';
    if(state.y<80&&key==='w')key='d';
    if(state.y>515&&key==='s')key='a';
    if(wave===5){
     const points=[[395,210],[705,210],[705,440],[395,440]];
     const [x,y]=points[Math.floor(turn/3)%4];
     key=Math.abs(x-state.x)>Math.abs(y-state.y)?(x>state.x?'d':'a'):(y>state.y?'s':'w');
    }
    if(t.d<145 && turn%2===0) await p.keyboard.press('Shift');
   }
   if(prev && Math.hypot(state.x-prev.x,state.y-prev.y)<2 && key)escape=4;
   if(escape>0){key=['w','d','s','a'][Math.floor(turn/4)%4];escape--;}
   prev={x:state.x,y:state.y};
   if(last!==key){if(last)await p.keyboard.up(last);if(key)await p.keyboard.down(key);last=key;}
   if(wave>=4 && turn%8===0 && await p.evaluate(()=>run.meter>=DFArmory.combo.meterFull && !run.overloadTime)){
    await p.keyboard.press('t');await tick(p,1);
    assert(await p.evaluate(build=>run.overload?.name===(build==='close'?'Blackout':'Dead air'),build));
    console.log(build,'Overload',await p.evaluate(()=>run.overload?.name));
   }
   if(build==='close' && t?.d<105){await p.keyboard.press('v');}
   await tick(p,30);
  }
  if(last)await p.keyboard.up(last);
  await p.keyboard.up('Space');
  console.log(width,build,await p.evaluate(()=>({wave:run.wave,hp:Math.round(run.p.hp),kills:run.kills,shot:run.fightStats.shots,pos:[run.p.x,run.p.y],alive:run.enemies.map(e=>[e.type,Math.round(e.hp),Math.round(distance(e,run.p))]),mode})));
  if(await p.evaluate(()=>mode!=='outpost'))assert(await p.evaluate(()=>!!run.exit));
  if(await p.evaluate(()=>mode==='play'))await p.keyboard.press('f');
  if(wave===5){await waitMode(p,'biome-clear');break;}
  if((wave===1 && build==='close') || (wave===2 && build==='ranged')){
   await p.locator('#openArmory').click();
   if(wave===1){
    const offer=p.locator('#shop button').filter({hasText:'Rivet SMG'});await offer.click();
    assert((await p.locator('#offerDetail').innerText()).includes('primary'));await p.locator('#confirmOffer').click();
    assert(await p.evaluate(()=>run.loadout.primary==='Rivet SMG'));
   }else{await p.locator('#bandOffer button').filter({hasText:'Ward'}).click();await p.locator('#confirmOffer').click();assert(await p.evaluate(()=>run.bands.includes('ward')));}
   await p.screenshot({path:output+'/'+width+'-'+build+'-purchase.png'});
   await p.locator('#action').click();
  }
  assert((await p.locator('#stationBuild').innerText()).includes(build==='close'?'Toast':'Trainer'));
  if(wave===4){
   assert(await p.evaluate(build=>build==='ranged'?run.loadout.primary==='Scout rifle'&&run.bands.includes('ward'):run.loadout.primary==='Rivet SMG',build));
   const action=await p.locator('#openRoutes').boundingBox();assert(action.y+action.height<=(width===390?844:800));
  }
  if(wave===4)await p.screenshot({path:output+'/'+width+'-'+build+'-kit.png'});
  await id(p,'openRoutes').click();
  const opts=p.locator('#routeGraph button:not([disabled])');
  let opt=p.locator('#routeGraph button[data-kind="'+(wave===3 && build==='ranged'?'wild':'fight')+'"]:not([disabled])').first();
  if(!await opt.count())opt=p.locator('#routeGraph button[data-kind="merchant"], #routeGraph button[data-kind="treasure"]').first();
  if(!await opt.count())opt=opts.first();
  await opt.click();if(await mode(p)==='route')await opt.click();
  const visit=await p.evaluate(()=>run.visit?.kind);
  if(visit){
   await p.keyboard.down('w');await tick(p,65);await p.keyboard.up('w');await p.keyboard.press('f');
   if(visit==='merchant')await id(p,'action').click();
   else {await tick(p,60);await p.locator('#routeGraph button').first().click();}
  }
 }
 await p.context().close();}
 assert.deepEqual(errors,[]);
} finally {await browser.close();}
