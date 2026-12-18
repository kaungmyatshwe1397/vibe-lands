'use strict';
// This test plays to the end of a real-time Rift attempt using only the
// browser's keyboard controls. The pilot observes positions and cooldowns.
const {launch,url,offline,inspect}=require('./browser.cjs');
const {play}=require('./pilot.cjs');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const other=Number(process.env.SECOND);
const second=Number.isInteger(other)?other:null;
const hero=Number(process.argv[2]||2),dir=process.argv[3]||'scratch/rush';
const kit=Number(process.env.KIT||0);
fs.mkdirSync(dir,{recursive:true});
(async()=>{
  const browser=await launch();
  const p=await browser.newPage({viewport:{width:1280,height:720}});
  p.setDefaultTimeout(8000);
  const verifyBrowser=inspect(p),verifyNetwork=await offline(p);
  const data=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('duskbound-v1')));
  const click=cmd=>p.locator('button:visible[data-action="'+cmd+'"]').first().click();
  const ready=cls=>p.locator('#dialog.'+cls+':visible').waitFor();
  const shot=async name=>{
    await p.waitForTimeout(225);
    if(!process.env.NO_SHOTS)await p.screenshot({path:dir+'/'+name+'.jpg',quality:91});
  };
  try{
    await p.goto(url);
    await p.evaluate(()=>{
      const s=DB.defaults();s.level=1;s.unlocked=1;s.shards=13;s.clears[0]=1;
      s.checkpoint=DB.newRun(s,0,1,512712);
      const r=s.checkpoint;
      r.wave=1;r.kills=30;r.rerolls=0;r.phase='shop';r.gold=117;r.items=[6,8];r.forged=[8];r.offers=[0,1,2,7];
      localStorage.setItem('duskbound-v1',JSON.stringify(s));
    });
    await p.reload();await p.evaluate(()=>document.fonts.ready);
    const initially=await data();
    await p.keyboard.press(String(hero+1));
    if(second!==null){
      assert.notEqual(hero,second);
      await click('party');await p.keyboard.press(String(second+1));await click('duo');
    }
    await play(p);await p.keyboard.press('t');await ready('rushMenu');
    await p.keyboard.press(String(kit+1));await shot('menu');
    await p.keyboard.press('Enter');
    await p.locator('#riftClock:visible').waitFor();
    assert.equal(await p.locator('.hud-items .slot').count(),3);
    for(const [n,phase] of ['Rift Rush','Rift Rush · Surge','Rift Rush · Overload'].entries()){
      await p.waitForFunction(phase=>document.getElementById('riftPhase')?.textContent===phase,phase,{timeout:45000});
      await p.waitForTimeout(n===0?11400:5220);
      await shot('phase'+n);
      console.log('Rift wave',phase,await p.locator('#battleScore').innerText());
      assert.deepEqual((await data()).checkpoint,initially.checkpoint);
    }
    await p.locator('#dialog.rushResult:visible').waitFor({timeout:45000});
    assert.equal(await p.locator('#dialogTitle').innerText(),'Rift Sealed');
    const profile=await data(),slot=second!==null?4:1;
    const record=profile.records[slot];
    assert.equal(record.hero,hero);assert.equal(record.partner,second);assert.equal(record.kit,kit);
    assert(record.score>0&&record.kills>1);assert.equal(record.time,90);
    assert.equal(profile.records.filter(Boolean).length,1);
    assert.equal(profile.shards,initially.shards+9);
    for(const k of ['checkpoint','wins','unlocked','clears','best','mastery'])assert.deepEqual(profile[k],initially[k]);
    const stats=await p.evaluate(()=>{
      const a=window.meter.times.slice(6).sort((a,b)=>a-b);
      return {frames:a.length,fps:Math.round(1000/(a.reduce((u,v)=>u+v,0)/a.length)),p95:Math.round(a[Math.floor(a.length*.95)]),moved:window.meter.secondMoved};
    });
    if(second!==null)assert(stats.moved);
    for(const [width,height] of [[1280,720],[390,844],[320,568],[844,390]]){
      await p.setViewportSize({width,height});await shot('result'+width);
      const [dx,dy]=await p.locator('#dialog').evaluate(d=>[d.scrollWidth-d.clientWidth,d.scrollHeight-d.clientHeight]);
      assert(dx<=2&&dy<=3,'Scroll on results '+[width,height,dx,dy]);
    }
    await p.setViewportSize({width:1280,height:720});
    await click('switchKit');await ready('rushMenu');
    await shot('best');
    assert((await p.locator('.rush-best').innerText()).includes(record.score.toLocaleString('en-US')));
    await p.keyboard.press('3');await click('startRush');
    await p.locator('#riftClock:visible').waitFor();await p.keyboard.press('p');await ready('pause');
    await click('leave');await p.reload();
    assert.deepEqual((await data()).records,profile.records);
    assert.deepEqual((await data()).checkpoint,initially.checkpoint);
    await click('start');if(hero!==0||second!==null){await ready('replace');await click('continueRun')}await ready('shop');
    assert.equal(await p.locator('.inventory .forged').count(),1);
    verifyBrowser();verifyNetwork?.();
    console.log('Passed full Rift Rush with retained campaign',record,stats);
  }catch(e){await p.screenshot({path:dir+'/failure.jpg'});throw e}
  finally{await browser.close()}
})();
