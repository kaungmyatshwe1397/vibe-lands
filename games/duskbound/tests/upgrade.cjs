'use strict';
// Existing profiles, shop transactions, and held/buffered input across both modes.
const {launch,url,offline,inspect}=require('./browser.cjs');
const {db}=require('./balance.cjs');
const assert=require('node:assert/strict');

(async()=>{
  const browser=await launch();
  const p=await browser.newPage({viewport:{width:1280,height:720},hasTouch:true});
  const verifyBrowser=inspect(p),verifyNetwork=await offline(p);
  const btn=(cmd,i='')=>p.locator('button:visible[data-action="'+cmd+'"]'+(i!==''?'[data-i="'+i+'"]':'')).first();
  const click=(cmd,i)=>btn(cmd,i).click(),key=k=>p.keyboard.press(k);
  const ready=cls=>p.locator('#dialog.'+cls+':visible').waitFor();
  const data=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('duskbound-v1')));
  const load=async s=>{
    await p.evaluate(s=>localStorage.setItem('duskbound-v1',JSON.stringify(s)),s);
    await p.reload();await p.evaluate(()=>document.fonts.ready);
  };
  p.setDefaultTimeout(8500);
  try{
    await p.goto(url);
    const s=db.defaults();
    s.partner=4;s.level=s.unlocked=2;s.shards=17;s.clears=[1,1,0,0,0];s.mastery=[1,1,0,0,0,0];
    const r=s.checkpoint=db.newRun(s,0,2,71);
    Object.assign(r,{wave:1,kills:85,time:118,phase:'shop',gold:300,items:[0,6,3],hp:117,hp2:76,offers:[1,7,8,10]});
    delete s.runes;delete s.records;delete s.kit;delete s.settings.keys;delete r.forged;delete r.dodges;delete r.rerolls;
    await load(s);
    assert.equal(await btn('start').innerText(),'Continue');
    await click('stage');await ready('stage');
    await p.waitForSelector('.chart-land[data-ready]');
    assert.equal(await p.locator('.chart-node').count(),5);
    for(let i=0;i<5;i++){
      await click('pickLevel',i);await p.waitForSelector('[data-arena="'+i+'"][data-ready]');
      assert.equal(await p.locator('.chart-title h3').innerText(),db.levels[i].name);
    }
    await key('Escape');await click('start');await ready('shop');
    const before=await data();
    await click('sellPrompt',6);await ready('sell');
    assert((await p.locator('.forge-show').innerText()).includes(db.items[6].forgedText));
    await click('forge');await ready('shop');
    const f=(await data()).checkpoint;
    assert.equal(f.gold,r.gold-db.items[6].forgeCost);
    assert.equal(f.hp,r.hp+40);assert.equal(f.hp2,r.hp2+40);
    assert.deepEqual(f.forged,[6]);assert.equal(f.dodges,0);
    await p.reload();await click('start');await ready('shop');
    assert.equal(await p.locator('.slot.forged').count(),1);
    await click('sellPrompt',6);assert.equal(await btn('forge').count(),0);await click('close');
    await click('sellPrompt',0);await click('forge');await ready('shop');
    const both=(await data()).checkpoint;
    assert.deepEqual(both.forged,[6,0]);
    await click('sellPrompt',3);
    assert(await btn('forge').isDisabled());
    await click('close');await click('sellPrompt',6);await click('sell');
    const sold=(await data()).checkpoint;
    assert.equal(sold.gold,both.gold+db.sellValue(both,6));
    assert.deepEqual(sold.forged,[0]);assert.deepEqual(sold.items,[0,3]);
    assert.equal((await data()).shards,before.shards);
    await key('Escape');
    console.log('Legacy profile, map previews, co-op health, forging, resale, insufficient gold and reload passed');
    await key('t');await ready('rushMenu');await key('2');
    assert.equal(await btn('kit',1).getAttribute('aria-pressed'),'true');
    await p.locator('#dialog [data-action=guide]').click();await ready('guide');
    assert((await p.locator('.lesson').innerText()).includes('Chain your kills'));
    for(const i of [1,4]){
      await click('tab',i);
      assert((await p.locator('.guide-skills').innerText()).includes('Rank 1'));
    }
    await key('Escape');await ready('rushMenu');
    await key('3');
    await p.evaluate(()=>{
      const old=DB.Battle.prototype.step,cast=DB.Battle.prototype.cast;
      window.casts=[0,0,0,0,0,0,0,0];
      DB.Battle.prototype.step=function(...args){window.battle=this;return old.apply(this,args)};
      DB.Battle.prototype.cast=function(slot,input,seat=0){
        const fired=cast.call(this,slot,input,seat);
        if(fired)window.casts[slot+4*seat]++;
        return fired;
      };
    });
    await key('Enter');await p.waitForFunction(()=>window.battle?.rush?.frame>0);
    assert.deepEqual(await p.evaluate(()=>battle.run.items),db.rift.kits[2].items);
    await p.keyboard.down('q');await p.keyboard.down('j');
    await p.waitForFunction(()=>casts[0]>=2&&casts[4]>=2);
    await p.keyboard.up('q');await p.keyboard.up('j');
    await key('p');await ready('pause');
    const frozen=await p.evaluate(()=>battle.rush.frame);
    await p.waitForTimeout(320);
    assert.equal(await p.evaluate(()=>battle.rush.frame),frozen);
    await key('p');await p.waitForFunction(frame=>battle.rush.frame>frame+2,frozen);
    await p.evaluate(()=>{
      // Put both commands into the same input frame. E should be accepted
      // during the dash and resolved as soon as the hero can cast again.
      for(const code of ['Space','KeyE']){
        for(const type of ['keydown','keyup'])window.dispatchEvent(new KeyboardEvent(type,{code,key:code,bubbles:true}));
      }
    });
    await p.waitForFunction(()=>casts[3]===1&&casts[1]===1);
    await p.evaluate(()=>window.dispatchEvent(new Event('blur')));
    await ready('pause');await click('leave');
    assert.deepEqual((await data()).checkpoint,sold);
    assert.equal((await data()).records.filter(Boolean).length,0);
    assert.equal((await data()).shards,17);
    await p.reload();await click('start');await ready('shop');
    assert.equal(await p.locator('.slot.forged').count(),1);
    console.log('Rift guide, both players holding skills, buffered dash follow-up, pause, abandoned run and checkpoint passed');

    // Exercise every elite effect directly in the high quality renderer,
    // including the orange bolt fan, even when the pilot would kill it early.
    await key('Escape');await key('t');await click('startRush');
    await p.locator('#riftClock:visible').waitFor();
    await p.evaluate(()=>{
      const run=DB.rift.create(DB.defaults(),0,19);
      const canvas=document.createElement('canvas');
      const renderer=new DB.Renderer(canvas,{...DB.defaults().settings,quality:'high'},run);
      const sim=new DB.Battle(run,DB.defaults().mastery,e=>renderer.event(e));
      for(const [i,kind] of ['fire','ice','void'].entries()){
        const m=sim.enemies[i];sim.promote(m,kind);sim.eliteAttack(m,sim.player);
      }
      let sawFire=false;
      for(let i=0;i<90;i++){
        sim.step(1/60);renderer.advance(1/60);
        if(sim.bolts.some(b=>b.kind==='fire'))sawFire=true;
        if(i%5===0)renderer.draw(sim);
      }
      if(!sawFire)throw Error('Fire bolts were never emitted');
    });
    await key('Escape');await click('leave');
    console.log('All three elite attacks rendered with high quality effects');
    await click('settings');await click('keys');await ready('keys');
    const bind=async(i,k)=>{await click('bindKey',i);await key(k)};
    await bind(1,'p');
    assert((await p.locator('#dialog [role=status]').innerText()).includes('reserved'));
    await key('Escape');await ready('keys');
    await bind(0,'j');await bind(9,'z');await bind(12,'i');await bind(7,'x');
    const settings=(await data()).settings;
    assert.equal(settings.keys[0],'KeyJ');assert.equal(settings.keys[4],'KeyQ');
    assert.equal(new Set(settings.keys).size,16);
    await key('Escape');await key('Escape');
    assert.equal(await p.locator('#skillList .keycap').first().innerText(),'J');
    await p.reload();assert.deepEqual((await data()).settings.keys,settings.keys);
    await key('t');await key('1');
    assert.equal(await btn('kit',0).locator('kbd').first().innerText(),'J');
    await key('Enter');await p.locator('#riftClock:visible').waitFor();
    assert.deepEqual(await p.locator('#hud .keycap').allTextContents(),['J','E','R','Space','Q','K','L','X']);
    await p.evaluate(()=>{
      const old=DB.Battle.prototype.step;
      DB.Battle.prototype.step=function(...args){window.match=this;return old.apply(this,args)};
    });
    await p.keyboard.down('z');await p.keyboard.down('i');
    await p.waitForFunction(()=>window.match?.player.x<530&&window.match.team[1].y<338);
    await p.keyboard.up('z');await p.keyboard.up('i');
    await key('q');await key('j');
    assert(await p.evaluate(()=>window.match.team.every(a=>a.cool[0]>0)));
    await key('x');assert(await p.evaluate(()=>window.match.team[1].cool[3]>0&&window.match.team[0].cool[3]===0));
    await key('Escape');await ready('pause');await click('settings');await click('keys');await click('resetKeys');
    await key('Escape');await key('Escape');await ready('pause');await key('Escape');
    assert.deepEqual(await p.locator('#hud .keycap').allTextContents(),['Q','E','R','Space','J','K','L','Shift']);
    assert.deepEqual((await data()).settings.keys,db.keyboard.defaults());
    await key('Escape');await click('leave');
    console.log('Key cancellation, conflicts, movement, both sets of skills, reload and reset during a fight passed');
    const veteran=await data();veteran.settings.difficulty=2;veteran.partner=null;veteran.hero=2;
    await load(veteran);await key('t');await key('2');await key('Enter');
    await p.locator('#riftClock:visible').waitFor();
    // Without player input a Veteran Windrunner should fall even though
    // basic attacks still fire automatically.
    await p.locator('#dialog.rushResult:visible').waitFor({timeout:65000});
    assert.equal(await p.locator('#dialogTitle').innerText(),'Rift Overrun');
    const overrun=await data(),record=overrun.records[2];
    assert(record.score>0&&record.time<90);
    assert.equal(overrun.shards,veteran.shards+Math.floor(record.time/30)*2);
    assert.deepEqual(overrun.checkpoint,sold);
    await key('Enter');await p.locator('#riftClock:visible').waitFor();
    assert.equal(await p.locator('#battleScore').innerText(),'0');
    await key('Escape');await click('leave');await key('t');await click('records');
    await ready('records');
    assert.equal(await p.locator('.record-value').count(),1);
    assert.equal(await p.locator('.record-value strong').innerText(),record.score.toLocaleString('en-US'));
    await click('tab',1);assert.equal(await p.locator('.record-value').count(),0);
    await key('Escape');await key('Escape');
    const transfer=p.waitForEvent('download');
    await click('settings');await click('files');await click('exportFile');
    const buffer=require('node:fs').readFileSync(await (await transfer).path());
    await load(db.defaults());await click('settings');await click('files');
    const picker=p.waitForEvent('filechooser');await click('pickFile');
    await (await picker).setFiles({name:'dusk.json',mimeType:'application/json',buffer});
    await ready('restore');await click('restoreFile');
    const restored=await data();
    assert.deepEqual(restored.records,overrun.records);assert.deepEqual(restored.checkpoint,sold);
    assert.deepEqual(restored.settings,overrun.settings);assert.equal(restored.kit,1);
    console.log('Veteran defeat, shard payout, retry, records, exported and restored challenge profile passed');
    verifyBrowser();verifyNetwork?.();
  }catch(err){
    require('node:fs').mkdirSync('scratch',{recursive:true});
    await p.screenshot({path:'scratch/upgrade-failed.jpg'});throw err;
  }finally{await browser.close()}
})();
