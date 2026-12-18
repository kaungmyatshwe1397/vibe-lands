'use strict';
// Common browser harness. STANDALONE runs the release file with networking
// disabled. Only the initial HTML and reloads are supplied from memory.
const fs=require('node:fs');
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const url=process.env.GAME_URL||'http://127.0.0.1:3000/';
const file=process.env.STANDALONE;
async function launch(){
  const fallback='/usr/bin/chromium';
  const executablePath=process.env.CHROMIUM||(fs.existsSync(fallback)?fallback:undefined);
  return chromium.launch({executablePath,headless:true});
}
async function offline(p){
  if(!file)return;
  const data=fs.readFileSync(file);
  const unexpected=[];
  await p.context().setOffline(true);
  await p.route('**/*',route=>{
    const req=route.request();
    if(req.url()===url&&req.resourceType()==='document')return route.fulfill({status:200,contentType:'text/html; charset=UTF-8',body:data});
    unexpected.push(req.url().slice(0,100));return route.abort();
  });
  return ()=>assert.deepEqual(unexpected,[],'No network resources required');
}
function inspect(p){
  const errors=[];
  p.on('pageerror',e=>{errors.push(e.message);console.error(e)});
  p.on('console',m=>{if(m.type()==='error'){console.error(m.text());errors.push(m.text())}});
  return ()=>assert.deepEqual(errors,[]);
}
module.exports={launch,url,offline,inspect};
