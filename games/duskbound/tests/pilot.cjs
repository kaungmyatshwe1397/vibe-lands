'use strict';
async function play(p) {
  await p.evaluate(()=>{
    let state,prev=new Set(),otherKeys=new Set(),lastFight;
    const base=DB.Battle.prototype.step;
    DB.Battle.prototype.step=function(dt,input,second) {
      state=this;
      if(lastFight!==state){prev=new Set();otherKeys=new Set();lastFight=state;window.meter={times:[],last:performance.now(),secondMoved:false}}
      if(second?.x||second?.y)window.meter.secondMoved=true;
      return base.call(this,dt,input,second);
    };
    const range=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
    function key(code,down){
      window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,key:code.startsWith('Key')?code[3].toLowerCase():code,bubbles:true}));
    }
    // On Save & Exit a battle object still exists in the test observer.
    // Stop sending movement keys before they can select a different hero.
    const fighting=()=>state&&!state.outcome&&!document.getElementById('arena').hidden&&document.getElementById('overlay').hidden;
    function monitor(t){
      requestAnimationFrame(monitor);
      if(!fighting())return;
      window.meter.times.push(t-window.meter.last);window.meter.last=t;
    }
    requestAnimationFrame(monitor);
    window.setInterval(()=>{
      if(!fighting())return;
      if(state.duo){
        const q=state.team[1],buddy=state.team[0];
        const enemy=state.enemies.filter(m=>m.hp>0).sort((a,b)=>range(q,a)-range(q,b))[0];
        const next=new Set();
        if(q.hp>0&&(buddy.hp<=0||enemy)){
          const target=buddy.hp>0?enemy:buddy;
          const dist=range(q,target);
          let d=Math.atan2(target.y-q.y,target.x-q.x);
          const reach=DB.heroes[q.id].reach;
          if(dist<reach*.72+target.r&&enemy===target)d-=Math.PI*.52;
          if(dist>60||enemy===target){
            if(Math.abs(Math.cos(d))>.38)next.add(Math.cos(d)<0?'ArrowLeft':'ArrowRight');
            if(Math.abs(Math.sin(d))>.38)next.add(Math.sin(d)<0?'ArrowUp':'ArrowDown');
          }
          if(state.clock>.6 && enemy===target){
            for(let j=0;j<3;j++){
              if((j===2||dist<(reach>200?500:132)+target.r)&&q.cool[j]===0){
                const k=['KeyJ','KeyK','KeyL'][j];key(k,true);key(k,false);
              }
            }
            if(!q.cool[3]&&state.warnings.some(w=>range(q,w)<w.r&&w.left<.4)){
              key('ShiftRight',true);key('ShiftRight',false);
            }
          }
        }
        for(const k of otherKeys)if(!next.has(k))key(k,false);
        for(const k of next)if(!otherKeys.has(k))key(k,true);
        otherKeys=next;
      }
      const p=state.player,melee=state.hero.reach<200;
      const m=state.enemies.filter(m=>m.hp>0).sort((a,b)=>range(p,a)-range(p,b))[0];
      const next=new Set();
      if(m){
        const d=range(p,m);
        let dir=Math.atan2(m.y-p.y,m.x-p.x);
        if(d<=state.hero.reach*.72+m.r)dir+=Math.PI*.54;
        if(!melee&&d<141)dir=Math.atan2(p.y-m.y,p.x-m.x);
        const hazard=state.warnings.find(w=>range(w,p)<w.r+20&&w.left<.5);
        if(hazard)dir=Math.atan2(p.y-hazard.y,p.x-hazard.x);
        const dx=Math.cos(dir),dy=Math.sin(dir);
        if(Math.abs(dx)>.36)next.add(dx>0?'KeyD':'KeyA');
        if(Math.abs(dy)>.36)next.add(dy>0?'KeyS':'KeyW');
        for(const k of prev)if(!next.has(k))key(k,false);
        for(const k of next)if(!prev.has(k))key(k,true);
        prev=next;
        function use(slot){
          const code=['KeyQ','KeyE','KeyR','Space'][slot];
          if(!p.cool[slot]){key(code,true);key(code,false)}
        }
        if(state.clock>.4){
          if(d<(melee?133:509)+m.r)use(0);
          if(state.idx===3?p.hp<state.stats.maxHp*.72:d<(melee?120:503)+m.r)use(1);
          if(state.boss||state.enemies.length>=3)use(2);
          if(hazard&&hazard.left<.32&&d>52)use(3);
        }
      }else{
        for(const k of prev)key(k,false);
        prev.clear();
      }
    },95);
  });
}
module.exports={play};
