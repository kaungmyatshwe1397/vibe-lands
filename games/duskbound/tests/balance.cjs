const {readFileSync}=require('node:fs');
const assert=require('node:assert/strict');
const db=new Function(['data','rift','land','sim'].map(f=>readFileSync((process.env.SOURCE||'duskbound')+'/js/'+f+'.js','utf8')).join('\n')+'\nreturn DB')();
const {newRun,defaults,Battle,stats}=db;
const range=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function pilot(sim,style,step,phase) {
 const p=sim.player;
 if(!sim.enemies.length||style==='idle')return {};
 let [m]=sim.enemies.filter(e=>e.hp>0).sort((a,b)=>range(p,a)-range(p,b));
 if(!m)return {};
 const d=range(m,p),melee=sim.hero.reach<200;
 let dir=Math.atan2(m.y-p.y,m.x-p.x);
 let go=d>sim.hero.reach*.77+m.r;
 if(!melee&&d<140){dir+=Math.PI;go=true}
 if(style==='dodge'){
   if(!go&&d>86) {dir+=Math.PI*.54;go=true}
   const w=sim.warnings.find(w=>range(w,p)<w.r+24&&w.left<.45);
   if(w){dir=Math.atan2(p.y-w.y,p.x-w.x);go=true}
 }
 const input=go?{x:Math.cos(dir),y:Math.sin(dir)}:{};
 if(style!=='auto') {
   if(step%18===0&&sim.clock>.33){
     if(d<(melee?138:500)+m.r)sim.cast(0,input);
     if(sim.hero.role==='Guardian'?p.hp<sim.stats.maxHp*.8:d<(melee?134:500)+m.r)sim.cast(1,input);
     if(sim.boss||sim.enemies.length>=3)sim.cast(2,input);
   }
   if(style==='dodge'&&step%6===0&&((d<100&&!melee)||sim.warnings.some(w=>w.left<.32&&range(w,p)<w.r+10))){
     sim.cast(3,input);
   }
 }
 return input;
}
function fight(run,profile,style='basic',inspect){
 const sim=new Battle(run,profile.mastery,inspect);
 let input={};
 for(let i=0;i<60*123&&!sim.outcome;i++){
   if(i%10===0) input=pilot(sim,style,i);
   sim.step(1/60,input);
   if(i%33===0)for(const m of [sim.player,...sim.enemies,...sim.bolts])assert(Number.isFinite(m.x+m.y));
 }
 return sim;
}
function sweep(style='basic',count=4,difficulty=1){
 const profile=defaults();
 profile.settings.difficulty=difficulty;
 const scores={};
 for(let h=0;h<5;h++){
   for(let s=0;s<5;s++){
     let seconds=0,wins=0,hp=0;
     const runs=Array.from({length:3},()=>({n:0,sec:0,hp:0,w:0}));
     for(let seed=1;seed<=count;seed++){
       let run=newRun(profile,h,s,seed*33);
       for(let w=0;w<3;w++){
         run.wave=w;
         let sim=fight(run,profile,style);
         const r=runs[w];
         r.sec+=sim.clock;r.hp+=sim.player.hp/sim.stats.maxHp;r.n++;
         const win=sim.outcome==='victory';
         if(!win)break;
         r.w++;run=sim.run;
         run.hp=Math.min(sim.stats.maxHp,run.hp+.25*sim.stats.maxHp);
         if(w===0)run.boons[0]++;
         if(w===1){
           run.items.push(0);
           run.gold-=85;
           if(run.gold>=80)run.items.push(5);
           if(run.gold>=240)run.items.push(3);
         }
         if(w===2)wins++;
       }
       seconds+=run.time;
     }
     const out=scores[db.heroes[h].name] ||= {};
     out[s+1]=Math.round(100*wins/count)+'% | '+runs.map(r=>r.n?Math.round(r.sec/r.n)+'s/'+Math.round(r.hp*100/r.n):'--').join(' ');
   }
 }
 console.table(scores);
}
if(require.main===module)sweep(process.argv[2],Number(process.argv[3]||4),Number(process.argv[4]||1));
module.exports={db,pilot,fight};
