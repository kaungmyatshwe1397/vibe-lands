'use strict';
const {launch,url,offline,inspect}=require('./browser.cjs');
const fs=require('node:fs'),assert=require('node:assert/strict');
const target=process.argv[2]||'scratch/layout';
const sizes=(process.env.SIZES||'1280x720 1024x768 844x390 390x844 320x568 768x1024 912x912 1920x850').split(' ');
fs.mkdirSync(target,{recursive:true});
(async()=>{
 const browser=await launch();
 try{
   const p=await browser.newPage({hasTouch:true});
   const verifyNetwork=await offline(p),verifyBrowser=inspect(p);
   p.setDefaultTimeout(4500);
   let vp='';
   const failures=[];
   const tap=async (action,index='')=>p.locator('button:visible[data-action="'+action+'"]'+(index!==''?'[data-i="'+index+'"]':'')).first().tap();
   const check=async name=>{
     await p.waitForTimeout(240);
     const problems=await p.evaluate(()=>{
       const dialog=document.getElementById('dialog'),overlay=dialog.parentElement;
       const root=overlay.hidden?document.getElementById('home').hidden?document.getElementById('hud'):document.getElementById('home'):dialog;
       const issues=[];
       if(root.clientWidth<root.scrollWidth-2)issues.push(['scroll-x',root.scrollWidth-root.clientWidth]);
       if((root!==dialog||root.matches('.keys,.rushMenu,.rushResult,.records,.sell,.stage,.survey'))&&root.clientHeight<root.scrollHeight-3)issues.push(['scroll-y',root.scrollHeight-root.clientHeight]);
       const rr=root.getBoundingClientRect();
       const list=[...root.querySelectorAll('button, input')];
       for(const el of list){
         const r=el.getBoundingClientRect();
         if(r.width===0||r.height===0)continue;
         const id=el.id||el.dataset.action;
         if(r.left<rr.left-1||r.right>rr.right+2)issues.push(['off-x',id,Math.round(r.left-rr.left),Math.round(r.right-rr.right)]);
         if(root!==dialog&&(r.bottom>innerHeight+2||r.top<-2))issues.push(['off-y',id]);
         if(el.clientWidth+3<el.scrollWidth&&id!=='cast'&&id!=='info'&&id!=='hero'&&id!=='pickLevel')issues.push(['overflow',id,el.scrollWidth-el.clientWidth]);
       }
       for(const label of root.querySelectorAll('.place-name')){
         const r=label.getBoundingClientRect(),board=label.closest('.chart-board').getBoundingClientRect();
         if(r.right>board.right||r.left<board.left||r.bottom>board.bottom||r.top<board.top)issues.push(['label clipped',label.textContent]);
       }
       const groups=root.id==='hud'?['.hud-player:not(.hud-second)','.hud-player.hud-second','.hud-center h3','.hud-center .meter','.hud-center .chain-line','.hud-top [data-action=pause]','.hud-survey','.tally','#medalGoal','.hud-skills:not(.hud-second)','.hud-skills.hud-second','.hud-help','.hud-items']:
        root.id==='home'?['.brand','#levelSelect','#roster','#heroText','#heroStats','#skillList','#menuActions','#worldBtn','#rushBtn','#shards','#partyBtn','#home [data-action=guide]','#soundBtn','#home [data-action=settings]','#fullBtn']:[];
       for(let i=0;i<groups.length;i++)for(let j=i+1;j<groups.length;j++){
         const r=root.querySelector(groups[i])?.getBoundingClientRect(),s=root.querySelector(groups[j])?.getBoundingClientRect();
         if(!r||!s||!r.height||!s.height)continue;
         const w=Math.min(r.right,s.right)-Math.max(r.left,s.left),h=Math.min(r.bottom,s.bottom)-Math.max(r.top,s.top);
         if(w>1&&h>1)issues.push(['overlap',groups[i],groups[j],Math.round(w),Math.round(h)]);
       }
       return issues;
     });
     if(problems.length){
       failures.push([vp,name,problems]);console.log('layout warning',vp,name,JSON.stringify(problems));
     }
     if(problems.length||process.env.ALL_SHOTS||['390x844','1280x720'].includes(vp)){
       await p.screenshot({path:target+'/'+vp+'-'+name+'.jpg',quality:89});
     }
   };
   async function setStage(phase,team=false){
     await p.evaluate(({phase,team})=>{
       const s=DB.defaults();s.hero=3;s.level=4;s.unlocked=4;s.shards=176;s.clears=[1,1,1,1,1];s.best=260.15;s.wins=1;
       s.mastery=[0,2,3,1,2,3];if(team)s.partner=1;
       const r=DB.newRun(s,s.hero,s.level,100);
       r.phase=phase;r.hp=69;r.time=189;r.damage=37025;r.kills=198;r.gold=1027;r.shards=42;r.items=[6,3,0,9,10,2];r.boons=[1,1,1,0,1,0];
       r.wave=phase==='boon'?0:phase==='shop'?1:2;
       if(phase==='boon')r.choices=DB.choices(r);
       if(phase==='shop'){r.rerolls=1;r.offers=[1,4,8,11]}
       s.checkpoint=r;localStorage.setItem('duskbound-v1',JSON.stringify(s));
     },{phase,team});
     await p.reload();await p.evaluate(()=>document.fonts.ready);
     await tap('start');await p.locator('#dialog.'+(phase==='battle'?'resume':phase)+':visible').waitFor();
   }
   for(vp of sizes){
     const [width,height]=vp.split('x').map(Number);
     await p.setViewportSize({width,height});
     await p.goto(url);
     await p.evaluate(()=>localStorage.clear());await p.reload();await p.evaluate(()=>document.fonts.ready);
     await check('home');
     for(const a of ['mastery','guide','settings','party','stage','rushMenu']){
       await tap(a);await check(a);
       if(a==='guide'){await tap('tab',2);await check('items');await tap('tab',4);await check('terrain')}
       if(a==='stage'){
         await tap('pickLevel',4);await check('spire');
         assert.equal(await p.locator('.chart-title h3').innerText(),'The Sunspire');
         await tap('survey');await check('preview');await tap('close');
       }
       if(a==='rushMenu'){await tap('records');await check('records');await tap('close')}
       if(a==='settings'){await tap('keys');await check('keys');await tap('close')}
       await tap('close');
     }
     await tap('rushMenu');await tap('kit',1);await tap('startRush');
     await p.locator('#riftClock:visible').waitFor();await check('rushPlay');await tap('survey');await check('rift-map');await tap('close');
     await tap('pause');await tap('leave');
     await tap('start');await p.locator('#dialog.intro:visible').waitFor();await check('intro');
     await tap('fight');await check('play');
     await tap('cast',1);
     assert(await p.locator('.skill.cooling').count()>0,'Tapping an ability starts a cooldown');
     await tap('pause');await check('pause');await tap('leave');
     for(const phase of ['boon','shop','battle','victory','ending']){
       await setStage(phase,true);await check('duo-'+phase);
       if(phase==='shop'){
         await tap('sellPrompt',6);await check('forge');
         await tap('forge');await check('forged');
       }
       if(phase==='battle'){
         await tap('fight');await check('duo-play');
         await tap('survey');await p.locator('#floorMap').tap();await check('duo-map');await tap('goToPin');
         await tap('pause');await check('duo-pause');
       }
     }
     await tap('finish');
     await p.evaluate(()=>{
       const s=JSON.parse(localStorage.getItem('duskbound-v1'));
       for(let n=0;n<6;n++)s.records[n]={hero:3,partner:n>=3?1:null,score:(n+1)*14600,kit:1,kills:141,chain:140,dodges:3,time:90};
       localStorage.setItem('duskbound-v1',JSON.stringify(s));
     });
     await p.reload();await tap('rushMenu');await check('duo-rushMenu');
     await tap('records');await check('duo-records');await tap('tab',0);await check('solo-records');await tap('close');
     await tap('startRush');await p.locator('#riftClock:visible').waitFor();await check('duo-rushPlay');
     await tap('pause');await tap('leave');
     console.log('Checked',vp);
   }
   verifyBrowser();verifyNetwork?.();assert.deepEqual(failures,[]);console.log('Layout and control checks passed');
 }finally{await browser.close()}
})();
