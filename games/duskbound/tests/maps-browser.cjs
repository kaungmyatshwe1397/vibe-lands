'use strict';
// Browser checks for the illustrated campaign and the full-floor planner.
// The test observes movement in the live battle. Setup uses regular saves.
const {launch,url,offline,inspect}=require('./browser.cjs');
const assert=require('node:assert/strict');
const {db}=require('./balance.cjs');
const fs=require('node:fs');
const out=process.argv[2];
if(out)fs.mkdirSync(out,{recursive:true});
(async()=>{
  const browser=await launch();
  const p=await browser.newPage({viewport:{width:1440,height:900}});
  const check=inspect(p),network=await offline(p);
  p.setDefaultTimeout(8000);
  const button=(a,i='')=>p.locator('button:visible[data-action="'+a+'"]'+(i===''?'':'[data-i="'+i+'"]')).first();
  const click=(a,i)=>button(a,i).click(),key=k=>p.keyboard.press(k);
  const ready=cls=>p.locator('#dialog.'+cls+':visible').waitFor();
  const saved=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('duskbound-v1')));
  const screen=async name=>{
    if(!out)return;
    await p.waitForTimeout(280);await p.mouse.move(1,1);
    await p.screenshot({path:out+'/'+name+'.png'});
  };
  const watch=()=>p.evaluate(()=>{
    const original=DB.Battle.prototype.step;
    window.bent=[false,false];
    DB.Battle.prototype.step=function(...args){
      window.state=this;
      const result=original.apply(this,args);
      for(const q of this.team)if(q.route?.length>1)window.bent[q.seat]=true;
      return result;
    };
  });
  const load=async data=>{
    await p.evaluate(data=>localStorage.setItem('duskbound-v1',JSON.stringify(data)),data);
    await p.reload();await p.evaluate(()=>document.fonts.ready);await watch();
  };
  const mapReady=async i=>{
    await p.locator('.chart-land[data-ready]').waitFor();
    await p.locator('[data-ready][data-arena="'+i+'"]').waitFor();
    assert.equal(await p.locator('.chart-title h3').innerText(),db.levels[i].name);
  };
  const planReady=()=>p.locator('#floorMap[data-ready]').waitFor();
  const mark=async(x,y)=>{
    const r=await p.locator('#floorMap').boundingBox();
    await p.mouse.click(r.x+r.width*x/1280,r.y+r.height*y/720);
  };
  try{
    await p.goto(url);await p.evaluate(()=>document.fonts.ready);
    await key('1');const initial=await saved();
    await key('g');await mapReady(0);
    await screen('world-new');
    assert.equal(await p.locator('.chart-node.sealed').count(),4);
    await key('ArrowLeft');await mapReady(4);
    await key('Enter');await ready('stage');
    assert.match(await p.locator('.chart-locked').innerText(),/Clear Frostpeak/);
    await p.locator('.chart-arena').click();await planReady();
    assert(!await button('goToPin').count());await key('Escape');
    await mapReady(4);await key('Escape');assert.deepEqual(await saved(),initial);
    await p.locator('#levelPreview').click();await key('1');await key('Enter');await ready('intro');
    await key('g');await mapReady(0);await click('close');await ready('intro');
    await key('Escape');
    console.log('World map keyboard, locked previews, no accidental progress and story return passed');
    const rich=db.defaults();
    Object.assign(rich,{hero:2,level:2,shards:35,unlocked:4,clears:[1,1,1,1,0],runes:[true,true,true,false,false]});
    await load(rich);await p.locator('#worldBtn').click();await mapReady(2);await screen('world-lit');
    await key('4');await mapReady(3);await p.waitForTimeout(760);await screen('world-frost');
    await click('chooseLevel');assert.equal((await saved()).level,3);
    rich.settings.motion=false;
    await load(rich);await key('g');await mapReady(2);
    const frame=()=>p.locator('.chart-sky').evaluate(c=>c.toDataURL());
    const still=await frame();await p.waitForTimeout(350);assert.equal(await frame(),still);
    for(let i=4;i>=0;i--){await key(String(i+1));await mapReady(i)}
    await key('g');
    console.log('All five landmarks, stage selection and reduced motion passed');
    const save=db.defaults();save.partner=1;
    const r=save.checkpoint=db.newRun(save,0,0,76);
    Object.assign(r,{phase:'battle',hp:65,hp2:85});
    for(let pass=0;pass<2;pass++){
      await load(pass?await saved():save);
      await click('start');await ready('resume');await click('fight');
      await p.waitForFunction(()=>window.state?.clock>0);
      await key('g');await planReady();
      const frozen=await p.evaluate(()=>state.clock);
      await key('ArrowUp');assert(await button('removePin').isEnabled());await key('Delete');
      assert(!await button('removePin').isEnabled());
      await mark(475,493);await key('2');await mark(1160,195);await screen('plan-rune');
      assert.equal(await p.evaluate(()=>state.clock),frozen);
      await click('goToPin');
      await p.waitForFunction(()=>state.land.rune.uses===1);
      await key('g');await planReady();
      assert.match(await p.locator('.plan-rune').innerText(),/1[4-8]s/);
      const data=await saved();
      assert.deepEqual(data.runes,[true,false,false,false,false]);assert.equal(data.shards,1);
      assert.equal(data.checkpoint.shards,1);assert.equal(await p.evaluate(()=>state.run.shards),1);
      await key('g');await key('p');await ready('pause');await click('stage');
      await mapReady(0);assert.match(await p.locator('.chart-stage').innerText(),/In battle/);
      await p.locator('.chart-arena').click();await planReady();
      await key('Escape');await mapReady(0);await key('Escape');await ready('pause');
      await click('leave');
    }
    console.log('Campaign rune awarded just once after replay, cooldown, nested pause and checkpoint accounting passed');
    await load(save);await key('g');await mapReady(0);await click('travel');await ready('resume');await click('fight');
    await p.waitForFunction(()=>window.state?.clock>0);
    await key('g');await planReady();await mark(115,183);await key('2');await mark(1160,195);
    await screen('plan-duo');
    await click('goToPin');
    await p.waitForFunction(()=>bent.every(Boolean));
    await key('g');await planReady();assert(await button('removePin').isEnabled());await key('Escape');
    await p.waitForFunction(()=>Math.hypot(state.team[0].x-115,state.team[0].y-183)<11&&Math.hypot(state.team[1].x-1160,state.team[1].y-195)<11);
    await key('p');await click('leave');
    const before=await saved();
    await key('t');await key('Enter');await p.waitForFunction(()=>window.state?.rush?.frame>10);
    await click('survey');await planReady();
    const paused=await p.evaluate(()=>state.rush.frame);
    await mark(648,195);await screen('rift-plan');assert.equal(await p.evaluate(()=>state.rush.frame),paused);
    await click('goToPin');await p.waitForFunction(()=>state.land.rune.uses===1);
    await key('p');await ready('pause');await click('leave');
    assert.deepEqual((await saved()).checkpoint,before.checkpoint);
    assert.equal((await saved()).shards,before.shards);
    console.log('Both planned detours, re-opening the map, Rift timer and separate campaign save passed');
    const remap=db.defaults();
    remap.settings.keys[9]='KeyG';remap.checkpoint=db.newRun(remap,0,0,76);
    remap.checkpoint.phase='battle';
    await load(remap);await click('start');await ready('resume');await click('fight');
    await p.waitForFunction(()=>window.state?.clock>0);
    await p.keyboard.down('g');await p.waitForFunction(()=>state.player.x<600);await p.keyboard.up('g');
    await click('survey');await planReady();await click('goToPin');await key('p');await ready('pause');
    console.log('Remapped G keeps its movement action and the map button still works');
    check();network?.();
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

