const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
 try{
 const p=await browser.newPage({viewport:{width:1366,height:768}});
 p.setDefaultTimeout(6500);
 p.on('pageerror',e=>console.error('page',e));
 p.on('console',m=>{if(m.type()==='error')console.error('console',m.text())});
 const click=async a=>p.locator('button[data-action="'+a+'"]:visible').first().click();
 const shot=async name=>{await p.waitForTimeout(265);await p.screenshot({path:'scratch/'+name+'.jpg',quality:93})};
 await p.goto(process.env.GAME_URL||'http://127.0.0.1:3000/');await p.evaluate(()=>document.fonts.ready);
 await shot('home');
 for(const act of ['guide','settings','mastery','stage']){
   await click(act);await shot(act);await p.keyboard.press('Escape');
 }
 await click('start');await p.locator('.pane.intro').waitFor();await shot('intro');
 await click('fight');await shot('play1');
 await p.waitForTimeout(1200);await p.keyboard.down('d');await p.waitForTimeout(400);await p.keyboard.up('d');await p.keyboard.press('q');await p.waitForTimeout(60);await p.screenshot({path:'scratch/play2.jpg',quality:96});
 await p.keyboard.press('r');await shot('play3');await p.keyboard.press('Escape');await shot('pause');
 await click('resume');await p.waitForTimeout(1347);await shot('play4');
 }finally{await browser.close()}
})();
