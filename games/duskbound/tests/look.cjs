const {chromium}=require('playwright');
const path=require('node:path');
const target=process.env.GAME_URL || 'http://127.0.0.1:3000/';
(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
 try{
 const p=await browser.newPage();
 p.on('pageerror',e=>console.error('page',e));
 p.on('console',m=>{if(m.type()==='error')console.error('console',m.text())});
 for(const v of process.argv.slice(2)){
   const [width,height,hero=1]=v.split('x').map(Number);
   await p.setViewportSize({width,height});
   await p.goto(target);await p.evaluate(()=>document.fonts.ready);
   await p.keyboard.press(String(hero));
   await p.waitForTimeout(620);
   await p.screenshot({path:'scratch/home'+v+'.png'});
 }
 }finally{await browser.close()}
})();
