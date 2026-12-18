'use strict';
// Browser-only interactions and recovery checks. Use controlled save data to
// isolate each flow. The separate campaign test plays through all encounters.
const {launch,url,offline,inspect}=require('./browser.cjs');
const {db}=require('./balance.cjs');
const assert=require('node:assert/strict');

async function run(){
 const browser=await launch();
 try{
   const page=await browser.newPage({viewport:{width:1280,height:720},hasTouch:true});
   const verifyNetwork=await offline(page),verifyBrowser=inspect(page);
   page.setDefaultTimeout(6000);
   // Read samples from the actual Web Audio output bus without adding sound.
   await page.addInitScript(()=>{
     const original=AudioNode.prototype.connect;
     AudioNode.prototype.connect=function(to,...args){
       if(to===this.context.destination){
         const a=window.signal=this.context.createAnalyser();
         a.fftSize=2048;original.call(this,a);
       }
       return original.call(this,to,...args);
     };
     window.amplitude=()=>{
       if(!window.signal)return 0;
       const data=new Float32Array(signal.fftSize);
       signal.getFloatTimeDomainData(data);
       return Math.max(...data.map(Math.abs));
     };
   });
   const btn=(action,i='')=>page.locator('button:visible[data-action="'+action+'"]'+(i!==''?'[data-i="'+i+'"]':'')).first();
   const click=(a,i)=>btn(a,i).click();
   const key=k=>page.keyboard.press(k);
   const panel=name=>page.locator('#dialog.'+name+':visible').waitFor();
   const profile=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('duskbound-v1')));
   const load=async data=>{
     await page.evaluate(data=>localStorage.setItem('duskbound-v1',typeof data==='string'?data:JSON.stringify(data)),data);
     await page.reload();await page.evaluate(()=>document.fonts.ready);
   };
   const track=()=>page.evaluate(()=>{
     const step=DB.Battle.prototype.step;
     DB.Battle.prototype.step=function(...args){
       window.arenaState=this;
       return step.apply(this,args);
     };
   });
   await page.goto(url);await page.evaluate(()=>document.fonts.ready);
   assert.equal(await page.locator('#roster button').count(),5);
   assert.equal(await page.locator('#skillList button').count(),4);
   await click('hero',1);await page.waitForFunction(()=>window.amplitude()>.00001);
   await click('sound');await page.waitForTimeout(510);
   assert((await page.evaluate(()=>amplitude()))<.000002,'Audio should fade out');
   assert.equal((await profile()).settings.sound,false);
   await page.reload();await click('sound');await page.waitForFunction(()=>window.amplitude()>.00001);
   await click('settings');await click('difficulty',2);await click('quality',0);
   await page.locator('[data-action=toggle][data-key=music]').click();
   await page.locator('#volume').focus();await key('End');await key('Escape');
   const config=(await profile()).settings;
   assert.equal(config.volume,1);assert.equal(config.music,false);assert.equal(config.quality,'low');assert.equal(config.difficulty,2);
   await page.reload();assert.deepEqual((await profile()).settings,config);
   console.log('Sound, volume, music, quality and difficulty passed');
   await click('next');await click('start');await panel('stage');
   assert.equal(await page.locator('.chart-node.sealed').count(),4);
   await click('pickLevel',4);await panel('stage');assert.equal(await page.locator('.chart-title h3').innerText(),'The Sunspire');
   await click('pickLevel',0);await click('chooseLevel');
   await key('4');assert.equal(await page.locator('#heroName').innerText(),'Brann');
   await key('Enter');await panel('intro');await click('party');await panel('party');await key('2');await click('duo');
   await panel('intro');assert.equal(await page.locator('.team-controls').count(),1);
   await click('guide');await click('tab',4);
   assert((await page.locator('.guide-inner').innerText()).includes('Split Shot'));
   await key('Escape');await panel('intro');
   await track();await key('Enter');await page.waitForFunction(()=>window.arenaState?.clock>.1);
   const position=()=>page.evaluate(()=>arenaState.team.map(q=>[q.x,q.y]));
   const start=await position();
   await page.keyboard.down('w');await page.keyboard.down('ArrowDown');
   await page.waitForTimeout(300);await page.keyboard.up('w');await page.keyboard.up('ArrowDown');
   const moved=await position();
   assert(moved[0][1]<start[0][1]-12 && moved[1][1]>start[1][1]+12);
   await key('e');await key('j');await key('Shift');await key('Space');
   assert.equal(await page.locator('.hud-skills .cooling').count(),4);
   assert.equal(await page.locator('#field').getAttribute('width'),'960');
   await key('Escape');await panel('pause');
   const now=await page.evaluate(()=>arenaState.clock);
   await click('settings');await click('quality',2);
   assert.equal(await page.locator('#field').getAttribute('width'),'1600');
   await key('Escape');await panel('pause');
   assert.equal(await page.evaluate(()=>arenaState.clock),now);
   await key('Escape');await page.waitForFunction(t=>arenaState.clock>t+.05,now);
   await page.evaluate(()=>window.dispatchEvent(new Event('blur')));await panel('pause');
   await click('leave');await page.reload();
   assert.equal((await profile()).checkpoint.partner,1);
   await click('hero',4);await click('start');await panel('replace');
   await click('continueRun');await panel('resume');await click('restartPrompt');await panel('restart');
   await click('close');await click('fight');
   assert.equal(await page.locator('.hud-skills .skill').count(),8);
   await key('Escape');await click('leave');
   console.log('Stage locks, party setup, simultaneous input, blur pause, resume and replacement passed');

   const prefs=db.defaults();prefs.shards=172;prefs.unlocked=4;prefs.clears=[1,1,1,1,1];
   const shop=db.newRun(prefs,0,0,23341);
   Object.assign(shop,{gold:1250,phase:'shop',wave:1,hp:33,rerolls:0,offers:[6,0,3,8]});
   prefs.checkpoint=shop;
   await load(prefs);await key('m');await panel('mastery');
   for(let i=0;i<6;i++)for(let j=0;j<5;j++)await click('upgrade',i);
   let data=await profile();
   assert.deepEqual(data.mastery,[5,5,5,5,5,5]);assert.equal(data.shards,10);assert.equal(data.checkpoint.hp,93);
   assert(await btn('upgrade',4).isDisabled());await btn('upgrade',4).click({force:true});assert.equal((await profile()).shards,10);
   await click('refundPrompt');await click('refund');await panel('mastery');
   data=await profile();assert.equal(data.shards,172);assert.deepEqual(data.mastery,prefs.mastery);assert.equal(data.checkpoint.hp,33);
   await key('Escape');await click('start');await panel('shop');await click('buy',6);
   let r=(await profile()).checkpoint;
   assert.equal(r.gold,1175);assert.equal(r.hp,83);assert.deepEqual(r.items,[6]);
   await click('heal');r=(await profile()).checkpoint;assert.equal(r.hp,215);assert.equal(r.gold,1150);
   await click('sellPrompt',6);await click('sell');r=(await profile()).checkpoint;
   assert.equal(r.gold,1195);assert.equal(r.hp,165);assert.equal(r.items.length,0);
   await click('roll');assert.equal((await profile()).checkpoint.gold,1195);
   await click('roll');assert.equal((await profile()).checkpoint.gold,1180);
   await click('leave');assert.equal(await btn('start').innerText(),'Continue');
   await page.reload();await click('start');await panel('shop');
   assert.equal((await profile()).checkpoint.rerolls,2);
   for(let k=0;k<6;k++){
     if(k===4)await click('roll');
     await click('buy');
   }
   const full=(await profile()).checkpoint;assert.equal(full.items.length,6);
   assert(await btn('buy').isDisabled());await btn('buy').click({force:true});assert.deepEqual((await profile()).checkpoint,full,'Enforce six-slot inventory');
   await click('boss');await key('Escape');await click('leave');
   console.log('All 30 mastery ranks, full refund, health item, selling, healing, shop refresh and capacity passed');

   const danger=db.defaults();danger.unlocked=4;danger.level=4;danger.settings.difficulty=2;
   const ready=db.newRun(danger,0,4,123);
   danger.checkpoint=Object.assign(ready,{phase:'battle',wave:2,hp:1,items:[6]});
   await load(danger);await click('start');await panel('resume');await click('fight');
   await page.locator('#dialog.defeat:visible').waitFor({timeout:17000});
   const lost=await profile();assert.equal(lost.shards,0);assert.deepEqual(lost.clears,[0,0,0,0,0]);
   await click('retry');const next=await profile();
   assert.equal(next.checkpoint.attempts,1);assert.deepEqual(next.checkpoint.items,[6]);
   assert.equal(next.checkpoint.hp,db.stats(next.checkpoint,next.mastery).maxHp);
   await key('Escape');await click('leave');
   console.log('Defeat and full-health retry with retained equipment passed');
   await click('settings');await click('files');await panel('files');
   const original=await profile();
   const transfer=page.waitForEvent('download');
   await click('exportFile');
   const download=await transfer;
   assert.equal(download.suggestedFilename(),'Duskbound-save.json');
   const bytes=require('node:fs').readFileSync(await download.path());
   assert.deepEqual(JSON.parse(bytes.toString()).profile,original);
   const fresh=db.defaults();fresh.hero=4;fresh.shards=10;
   await load(fresh);await click('settings');await click('files');
   const choose=async buffer=>{
     const wait=page.waitForEvent('filechooser');await click('pickFile');
     await (await wait).setFiles({name:'save.json',mimeType:'application/json',buffer});
   };
   await choose(Buffer.from('{"game":"Duskbound","profile":{"version":1,"hero":"bad"}}'));
   await page.locator('#toast:visible').waitFor();
   assert.deepEqual(await profile(),fresh);
   await choose(bytes);await panel('restore');await click('close');await panel('files');
   assert.deepEqual(await profile(),fresh);
   await choose(bytes);await panel('restore');await click('restoreFile');
   const imported=await profile();
   assert.equal(imported.hero,original.hero);assert.equal(imported.level,4);
   assert.deepEqual(imported.checkpoint.items,original.checkpoint.items);
   assert.equal(imported.settings.difficulty,original.settings.difficulty);
   await page.reload();await click('start');await panel('resume');await click('close');
   console.log('Save export, invalid import, confirmation, cancellation and restore passed');

   // A corrupt checkpoint must not prevent a new run or damage permanent ranks.
   const corrupt=db.defaults();corrupt.shards=13;corrupt.mastery=[1,2,3,1,0,1];
   corrupt.checkpoint={...ready,phase:'battle',hero:'text',items:[83]};
   await load(corrupt);assert.equal(await page.locator('#shardCount').innerText(),'13');
   await click('start');await panel('intro');await click('fight');
   assert.deepEqual((await profile()).mastery,corrupt.mastery);await key('Escape');await click('leave');
   await load('{');await click('hero',2);assert.equal((await profile()).hero,2);
   await page.emulateMedia({reducedMotion:'reduce'});
   await load({});await click('hero',0);assert.equal((await profile()).settings.motion,false);
   await page.setViewportSize({width:390,height:844});
   await track();await btn('start').tap();await panel('intro');await btn('fight').tap();
   await page.waitForFunction(()=>window.arenaState?.clock>.06);
   const old=await position();
   const f=await page.locator('#field').boundingBox();
   await page.touchscreen.tap(f.x+f.width*.84,f.y+f.height*.53);
   await page.waitForFunction(x=>arenaState.player.x>x+41,old[0][0]);
   await btn('cast',0).tap();assert.equal(await page.locator('.skill.cooling').count(),1);
   await btn('pause').tap();await btn('leave').tap();await page.setViewportSize({width:1280,height:720});
   await page.addInitScript(()=>{
     Object.defineProperty(window,'localStorage',{get(){throw new DOMException('Storage disabled','SecurityError')}});
   });
   await page.reload();assert((await page.locator('#toast').innerText()).includes('session'));
   await key('5');await key('Enter');await panel('intro');await key('Enter');
   await key('Escape');await click('leave');assert.equal(await btn('start').innerText(),'Continue');
   console.log('Recovery, reduced motion, touch movement, touch casting and session-only saves passed');
   verifyNetwork?.();verifyBrowser();
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
