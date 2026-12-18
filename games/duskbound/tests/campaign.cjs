// A keyboard pilot plays through the public UI. It observes coordinates in the
// test browser, but never changes hero stats, health, rewards or simulation time.
const {launch,url,offline,inspect}=require('./browser.cjs');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const hero=Number(process.argv[2]||0);
const partner=Number(process.env.SECOND);
const dir=process.argv[3]||'scratch/campaign'+hero;
fs.mkdirSync(dir,{recursive:true});
const {play}=require('./pilot.cjs');
(async()=>{
 const browser=await launch();
 const p=await browser.newPage({viewport:{width:1280,height:720}});
 try{
   p.setDefaultTimeout(9000);
   const verifyNetwork=await offline(p),verifyBrowser=inspect(p);
   const click=cmd=>p.locator('button:visible[data-action="'+cmd+'"]').first().click();
   const shot=async name=>{if(process.env.NO_SHOTS)return;await p.waitForTimeout(220);await p.screenshot({path:dir+'/'+name+'.jpg',quality:92})};
   const data=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('duskbound-v1')));
   const ready=cls=>p.locator('#dialog.'+cls+':visible').waitFor();
   const checks=async()=>{
     const dims=await p.locator('#dialog').evaluate(d=>[d.scrollWidth-d.clientWidth,d.scrollHeight-d.clientHeight]);
     if(dims[0]>2||dims[1]>2)console.warn('panel scroll',dims);
     assert(dims[0]<=2);
   };
   await p.goto(url);await p.evaluate(()=>document.fonts.ready);
   await play(p);await p.keyboard.press(String(hero+1));
   if(Number.isInteger(partner)){
     await click('party');await ready('party');await p.keyboard.press(String(partner+1));
     await checks();await shot('team');await click('duo');
     assert.equal((await data()).partner,partner);
   }
   await click('start');
   for(let l=0;l<5;l++){
     await ready('intro');await checks();await shot(l+'-intro');await click('fight');
     if(!l){
       await p.keyboard.press('Escape');await ready('pause');await click('leave');
       await p.reload();await play(p);
       assert.equal((await data()).hero,hero);
       assert.equal((await data()).checkpoint.wave,0);await click('start');await ready('resume');await shot('checkpoint');await click('fight');
     }
     for(let w=0;w<3;w++){
       const want=['boon','shop','victory'][w];
       let tries=0;
       do{
         await p.waitForTimeout(w===2?3650:2200);
         await shot(l+'-'+w+'-action');
         if(w===2){await p.waitForTimeout(3020);await shot(l+'-'+w+'-action2')}
         await p.locator('#dialog:is(.boon,.shop,.victory,.defeat):visible').waitFor({timeout:68000});
         const log=await p.evaluate(()=>{
           const a=window.meter.times.slice(5).sort((a,b)=>a-b);
           return [document.querySelector('#dialog').className, Math.round(1000/(a.reduce((a,b)=>a+b,0)/a.length)),Math.round(a[Math.floor(a.length*.95)])];
         });
         console.log('stage',l+1,'wave',w+1,log);
         if(Number.isInteger(partner))assert(await p.evaluate(()=>window.meter.secondMoved),'P2 did not receive movement inputs');
         if(log[0].includes('defeat')){
           tries++;assert(tries<4);await shot('failure'+l+w);await click('retry');
         }else break;
       }while(true);
       await ready(want);await checks();await shot(l+'-'+want);
       let state=await data();
       assert.equal(state.checkpoint.phase,want);
       assert.equal(state.checkpoint.hero,hero);
       if(Number.isInteger(partner))assert.equal(state.checkpoint.partner,partner);
       if(w===0){
         await p.keyboard.press('1');
       }else if(w===1){
         if(l===0){
           await click('roll');await p.reload();await play(p);await click('start');await ready('shop');
           assert.equal((await data()).checkpoint.rerolls,1);
         }
         const offers=await p.locator('[data-action="buy"]:not([aria-disabled=true])').evaluateAll(btns=>btns.map(n=>n.dataset.i));
         const chosen=[0,3,5,8,11,4,7,6,2,9,10,1].find(i=>offers.includes(String(i)));
         if(chosen!==undefined){
           await p.locator('[data-action=buy][data-i="'+chosen+'"]').click();
           const next=(await data()).checkpoint;
           assert(next.items.includes(chosen));assert(next.gold<state.checkpoint.gold);
           if(!l){await click('sellPrompt');await ready('sell');await click('close');await ready('shop')}
         }
         if(await p.locator('button[data-action=heal]').isEnabled())await click('heal');
         await shot(l+'-equipped');await click('boss');
       }else{
         assert.equal(state.unlocked,Math.min(l+1,4));
         assert.equal(state.clears[l],1);
         await click('mastery');
         await p.locator('[data-action=upgrade][data-i="'+l+'"]').click();await click('close');
         assert((await data()).mastery[l]===1);
         if(l===1||l===3){
           await p.keyboard.press('g');await ready('stage');
           await p.locator('.chart-land[data-ready]').waitFor();
           assert.equal(await p.locator('.chart-node[aria-pressed=true]').getAttribute('data-i'),String(l+1));
           await shot(l+'-world');await click('travel');
           const next=(await data()).checkpoint;
           assert.equal(next.level,l+1);assert.deepEqual(next.items,state.checkpoint.items);
           assert.deepEqual(next.boons,state.checkpoint.boons);
         }else if(l!==4)await click('advance');
       }
     }
   }
   await click('ending');await ready('ending');await checks();await shot('ending');
   await click('finish');const state=await data();
   assert.equal(state.wins,1);assert(!state.checkpoint);
   assert.deepEqual(state.clears,[1,1,1,1,1]);
   await p.reload();assert.deepEqual(await data(),state);await click('guide');await p.locator('[data-action=tab][data-i="3"]').click();
   await p.locator('[data-action=chapter][data-i="4"]').click();await shot('lore');await checks();
   console.log('Passed full campaign',JSON.stringify(state));
   verifyNetwork?.();verifyBrowser();
 }catch(err){
   await p.screenshot({path:dir+'/failed.jpg'});throw err;
 }finally{await browser.close()}
})();
