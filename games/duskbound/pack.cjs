'use strict';
// Run "node pack.cjs" from the project root. No bundler or packages required.
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const source=path.resolve(process.argv[2]||'duskbound');
const dest=path.resolve(process.argv[3]||'Duskbound.html');
const read=name=>fs.readFileSync(path.join(source,name),'utf8');
const packed=new Set();
function dataURL(name){
  packed.add(name);
  const mime={'.webp':'image/webp','.woff2':'font/woff2'}[path.extname(name)];
  assert(mime,'Unexpected media type '+name);
  return 'data:'+mime+';base64,'+fs.readFileSync(path.join(source,name)).toString('base64');
}
function script(js){
  assert(!/<\/script/i.test(js),'Unexpected closing script tag');
  return '<script>\n'+js+'\n</script>';
}
let html=read('index.html');
const css=read('style.css').replace(/url\(["']?(assets\/[\w.]+)["']?\)/g,(_,name)=>'url("'+dataURL(name)+'")');
html=html.replace(/<link rel="stylesheet" href="style\.css[^"]*">/,()=>'<style>\n'+css+'\n</style>');
const atlas={};
for(const filename of fs.readdirSync(path.join(source,'assets')).sort()){
  if(!filename.endsWith('.webp')||packed.has('assets/'+filename))continue;
  atlas[path.basename(filename,'.webp')]=dataURL('assets/'+filename);
}
assert(atlas.heroes&&atlas.bossAction&&atlas.map4&&atlas.rift&&atlas.cover&&atlas.valley);
const notices=read('assets/font-licenses.txt');
assert(!/<\/script/i.test(notices));
html=html.replace(/<script src="(js\/[\w-]+\.js)[^"]*"><\/script>/g,(_,name)=>{
  const assetCode=name==='js/data.js'?script('window.DUSK_ASSETS='+JSON.stringify(atlas)+';')+'\n  ':'';
  return assetCode+script(read(name));
});
html=html.replace('</body>',()=>'<script type="text/plain" id="font-licenses">\n'+notices+'\n</script>\n</body>');
assert(!/<script src=|<link rel="stylesheet"|url\(["']?assets\//.test(html),'Unbundled resource');
fs.mkdirSync(path.dirname(dest),{recursive:true});
fs.writeFileSync(dest,html);
console.log('Single file game written to',dest,'with',packed.size,'media files and',fs.statSync(dest).size,'bytes.');
