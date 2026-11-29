import fs from 'node:fs';
import os from 'node:os';
const output=fs.mkdtempSync(os.tmpdir()+'/df-battlefield-');
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,headless:true,args:['--no-sandbox']});
const base=process.env.PREVIEW_URL || 'http://127.0.0.1:8780/';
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






try{
for(const width of [1280,390]){
const p=await page(width,{query:'?debug&god&autostart&boss&wave=20&seed=48291'});
await p.locator('#sound').click();await p.evaluate(async()=>{await DFArt.ready;DFSim.step(1/60);record.career.reducedMotion=innerWidth===390;});
const size=await p.locator('#arena').boundingBox();console.log(width,size);
assert(size.height>(width===390?380:300));
await p.evaluate(()=>{const m=run.enemies.find(e=>e.type==='inlawBoss');const r=run.enemies.find(e=>e.type==='raptor');
m.hp=m.maxHp*.2;r.hp=r.maxHp*.2;bossPhaseChange(m,2);bossPhaseChange(r,2);
tellBossMove(m,'pin',run.p);tellBossMove(r,'hunt',run.p);});
await p.evaluate(()=>draw());assert(await p.locator('#speech').isHidden());
await p.screenshot({path:output+'/'+width+'-warning.png'});
const cam=await p.evaluate(()=>battlefieldCamera());assert(Number.isFinite(cam.x+cam.zoom));
await p.keyboard.down('d');await tick(p,12);await p.keyboard.up('d');
assert(await p.evaluate(()=>run.p.hp===100));
if(width===390){const a=await p.evaluate(()=>battlefieldCamera());assert(a.zoom>1);}
await p.context().close();
for(const role of ['influencer','exterminator','mime']){
 const q=await page(width,{query:'?autostart&debug&god&seed=48291&role='+role+'&wave='+({influencer:12,exterminator:14,mime:13}[role])});
 await q.locator('#sound').click();await q.evaluate(async()=>{await DFArt.ready;record.career.reducedMotion=innerWidth===390;});
 await q.keyboard.down('Space');await tick(q,45);await q.keyboard.up('Space');
 await q.evaluate(()=>draw());await q.screenshot({path:output+'/'+width+'-'+role+'.png'});
 await q.context().close();
}
}
const q=await page(390,{query:'?debug&fresh&seed=48291'});
await q.locator('#action').click();await tick(q,1);
assert.equal(await q.evaluate(()=>mode),'play');
await q.evaluate(()=>{
 const cam=battlefieldCamera();
 aim.x=(run.p.x+80-cam.x)*cam.zoom;aim.y=run.p.y-cam.y;
 touch.fire=2;captureIntents();
 const intent=run.squad[0].intent;
 if(Math.abs(intent.aim.x-1)>.001 || Math.abs(intent.aim.y)>.001)throw Error('touch projection failed');
 touch.fire=null;
});
await q.context().close();
assert.deepEqual(errors,[]);
}finally{await browser.close();}
