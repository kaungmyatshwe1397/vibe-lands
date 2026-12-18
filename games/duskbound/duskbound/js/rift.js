'use strict';
// A self-contained timed challenge. It never reads or writes the campaign
// checkpoint. Random spawns use the combat seed, independent of the renderer.
(() => {
  const seconds=90, stepCount=seconds*60;
  const kits=[
    {name:'Wildfire',color:'#ffac60',items:[0,5,8],passive:3,skill:0,
      effect:'Faster attacks, chain lightning and a burning dash trail.'},
    {name:'Windrunner',color:'#70eaff',items:[1,4,7],passive:5,skill:2,
      effect:'Shorter cooldowns, more crits and a bonus hit every fourth attack.'},
    {name:'Foxguard',color:'#92eda0',items:[2,3,6],passive:4,skill:1,
      effect:'Life steal, extra health and armor. Pip fights beside you.'}
  ];
  const index=run=>run.difficulty+(DB.hasPartner(run)?3:0);
  function create(profile,kit=profile.kit,seed){
    const options=kits[kit];
    const r=DB.newRun(profile,profile.hero,2,seed);
    r.mode='rift';r.phase='rift';r.gold=0;r.kit=kit;
    r.items=options.items.slice();
    r.boons[options.passive]=1;
    r.boons[options.skill]=1;
    DB.eachMember(r,(id,key)=>{r[key]=DB.stats(r,profile.mastery,id).maxHp});
    return r;
  }
  function record(profile,b){
    const run=b.run, stats=b.rush;
    const slot=index(run),prior=profile.records[slot];
    const row={hero:run.hero,partner:run.partner,score:stats.score,kit:run.kit,
      kills:run.kills,chain:stats.longest,dodges:run.dodges,time:Math.floor(stats.frame/60)};
    if(stats.score>0&&(!prior||row.score>prior.score)){
      profile.records[slot]=row;
      return true;
    }
    return false;
  }
  // Rotate the wave's spawn points until they have a safe approach. The
  // first pack is visible immediately. Later arrivals get a portal tell.
  const pools=[[0,1,1,0,2,4],[1,3,4,5,0,2,4],[1,7,5,8,6,4,3,5]];
  function portal(b,id,theta,elite=false,first=false){
    const r=b.rush;
    let x,y;
    for(let k=0;k<11;k++){
      const d=theta+k*.579;
      x=640+Math.cos(d)*(first?309:516);
      y=367+Math.sin(d)*(first?177:211);
      if(b.team.every(q=>!q.hp||Math.hypot(q.x-x,q.y-y)>157))break;
    }
    const arrive=()=>{
      if(b.outcome)return;
      const m=b.spawn(id,x,y);
      const time=r.frame/stepCount;
      m.hp=m.max=Math.ceil(m.max*(.79+.52*time));
      m.speed*=.96+.26*time;
      m.dmg*=.83+.29*time;
      m.gold=0;
      if(elite)b.promote(m,elite);
    };
    if(first)arrive();
    else b.warn('spawn',{x,y},elite?48:32,elite?1.12:.72,arrive,{portal:true,elite});
  }
  function pack(b,first=false){
    const r=b.rush,pool=pools[r.phase];
    const available=18-b.enemies.length-b.warnings.filter(z=>z.portal).length;
    const count=Math.min(available,(first?5:4+r.phase)+(b.duo?1:0)+Math.floor(b.random()*2));
    const theta=b.random()*Math.PI*2;
    for(let i=0;i<count;i++){
      const id=pool[Math.floor(b.random()*pool.length)];
      portal(b,id,theta+i*2*Math.PI/count,false,first);
    }
    r.nextPack=r.frame+Math.round((5.2-.6*r.phase)*60);
  }
  function start(b){
    b.rush={frame:0,nextPack:0,nextElite:10*60,phase:0,score:0,chain:0,
      longest:0,multiplier:1,expires:0,elites:0,eliteIndex:0};
    pack(b,true);
  }
  function onKill(b,m){
    const r=b.rush;
    r.chain++;
    r.longest=Math.max(r.longest,r.chain);
    r.multiplier=1+Math.min(4,Math.floor(r.chain/4));
    r.expires=r.frame+4*60;
    const points=(m.elite?500:100)*r.multiplier;
    r.score+=points;
    if(m.elite){
      r.elites++;
      b.drops.push({x:m.x,y:m.y,life:9,kind:'hourglass'});
      b.event('timeDrop',m);
    }
  }
  function advance(b){
    const r=b.rush;
    if(++r.frame>=stepCount){
      r.score+=1500;
      b.outcome='victory';b.run.time=seconds;
      b.event('riftClosed',b.player);
      return;
    }
    const phase=Math.floor(r.frame/(30*60));
    if(phase>r.phase){
      r.phase=phase;
      b.event('riftPhase',b.player,{phase});
    }
    if(r.expires&&r.frame>=r.expires){
      r.chain=0;r.multiplier=1;r.expires=0;
    }
    if(!b.enemies.length&&!b.warnings.some(w=>w.portal))r.nextPack=Math.min(r.nextPack,r.frame+26);
    if(r.frame>=r.nextPack && r.frame<stepCount-64)pack(b);
    if(r.frame>=r.nextElite&&r.frame<stepCount-180){
      const i=r.eliteIndex++;
      const kind=['fire','ice','void'][i%3];
      portal(b,[4,3,5,6,7,8][i%6],b.random()*Math.PI*2,kind);
      r.nextElite+=15*60;
    }
  }
  const timeLeft=r=>Math.ceil((stepCount-r.frame)/60);
  const medals=[['Bronze',8000],['Silver',25000],['Gold',48000],['Prismatic',72000]];
  const medal=score=>medals.reduce((title,[name,need])=>score>=need?name:title,'Unranked');
  const colors=['#ffb681','#d9e4fd','#ffe084','#92fff0'];
  function progress(score){
    const next=medals.findIndex(([,threshold])=>score<threshold);
    if(next<0)return {name:medals[3][0],goal:0,percent:1,color:colors[3]};
    const [name,goal]=medals[next],start=next?medals[next-1][1]:0;
    return {name,goal,percent:(score-start)/(goal-start),color:colors[next]};
  }
  DB.rift={seconds,kits,create,record,index,start,advance,onKill,timeLeft,medal,medals,colors,progress};
})();
