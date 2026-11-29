import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,headless:true,args:['--no-sandbox']});
try{
for(const width of [1280,390]){
 const context=await browser.newContext({viewport:{width,height:width===390?844:800},serviceWorkers:'block'});
 await context.addInitScript(()=>{window.requestAnimationFrame=()=>0;});
 await context.route('https://fonts.googleapis.com/**',route=>route.abort());
 const p=await context.newPage(),errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 const slot=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('dead-frequency-v2')).operators[0]);
 const query=new URL('/?debug&seed=48291',process.env.PREVIEW_URL || 'http://127.0.0.1:8741').href;
 await p.goto(query);await p.locator('#action').click();
 // Idle through the first-run rescue and let a W1 Drifter cause a real death.
 await p.evaluate(()=>{for(let i=0;i<10000&&mode==='play';i++)DFSim.step(1/60);});
 await p.waitForFunction(()=>mode==='dead',{},{polling:50});
 const identity=(await slot()).record.career.rival;assert.equal(identity.type,'drifter');
 assert((await p.locator('#description').innerText()).includes(identity.name));
 await p.locator('#action').click();if(await p.evaluate(()=>mode!=='play'))await p.locator('#action').click();
 await p.keyboard.down('Space');
 await p.evaluate(()=>{for(let i=0;i<12000&&mode==='play'&&!run.exit;i++)DFSim.step(1/60);});
 await p.keyboard.up('Space');assert(await p.evaluate(()=>!!run.exit));
 await p.keyboard.press('f');await p.locator('#trackRival').waitFor();
 const initial=(await slot()).record.credits;
 await p.locator('#trackRival').click();const paid=await slot();
 assert.equal(initial-paid.record.credits,10);assert.equal(paid.checkpoint.rivalHunt.paidFee,10);
 async function resume(){await p.reload();await p.locator('#action').click();assert.equal(await p.evaluate(()=>mode),'outpost');}
 async function findTarget(){
   await p.locator('#openRoutes').click();
   const pick=p.locator('#routeGraph button[data-kind="fight"]:not([disabled])').first();
   const button=await pick.count()?pick:p.locator('#routeGraph button:not([disabled])').first();
   await button.click();if(await p.evaluate(()=>mode==='route'))await button.click();
   // Advance the two authored tutorials. Leave ordinary fodder alive during the bounty kill.
   return p.evaluate(()=>{
     if(run.visit)startPendingFight();
     for(let i=0;i<3000 && !run.enemies.some(e=>e.rival);i++){
       if(run.openingActive)for(const e of run.enemies)e.hp=0;
       DFSim.step(1/60);
     }
     const e=run.enemies.find(e=>e.rival);if(!e)throw Error(JSON.stringify({wave:run.wave,h:run.rivalHunt,m:mode,opening:run.openingActive,budget:run.budget}));
     draw();
     return {name:e.rival.name,id:e.rival.id,hp:e.hp,seed:run.rivalHunt.seed};
   });
 }
 await resume();assert(await p.locator('#trackRival').isDisabled());const first=await findTarget();assert.equal(first.id,identity.id);
 await p.evaluate(()=>{const e=run.enemies.find(e=>e.rival);hurtEnemy(e,e.hp+1);DFSim.step(1/60);});
 assert.equal(await p.evaluate(()=>run.rivalHunt.state),'earned');assert(!(await slot()).record.career.rivalReceipt);
 await resume();assert.deepEqual(await findTarget(),first);
 const checkpoint=await p.evaluate(()=>{
   const e=run.enemies.find(e=>e.rival);hurtEnemy(e,e.hp+1);DFSim.step(1/60);
   const bank=bankHunt;
   let increment=0,twice=0;
   bankHunt=()=>{
     const before=record.credits;
     bank();increment=record.credits-before;
     bank();twice=record.credits-before;
   };
   for(let i=0;i<6000 && !run.exit;i++){for(const e of run.enemies)e.hp=0;DFSim.step(1/60);}
   return {increment,twice,portal:!!run.exit};
 });
 assert.deepEqual(checkpoint,{increment:40,twice:40,portal:true});
 const done=await slot();assert.equal(done.record.career.rival,null);assert.equal(done.record.career.rivalReceipt.amount,40);
 await resume();const after=await slot();assert.equal(after.record.career.rivalReceipt.id,done.record.career.rivalReceipt.id);
 assert.equal(after.record.credits,done.record.credits);
 assert.deepEqual(errors,[]);console.log(width,identity.name,'one fee',initial-paid.record.credits,'one bounty',checkpoint.increment,'resume OK');
 await context.close();
}
}finally{await browser.close();}
