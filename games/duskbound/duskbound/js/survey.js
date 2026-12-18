'use strict';
// A static, full-floor view. All navigation coordinates are in simulation
// space. No frame loop, timers or physics run while the player is planning.
(() => {
  const {icon,clamp,bounds}=DB;
  const {button}=DB.views;
  const colors=['#ffdf85','#72ddff'];
  const active=ctx=>ctx.sim&&!ctx.sim.outcome&&ctx.sim.land.id===ctx.mapFocus?ctx.sim:null;
  function panel(ctx){
    const id=ctx.mapFocus,name=DB.levels[id]?.name||'Rift Rush',sim=active(ctx);
    const s=DB.land.places[id],left=sim?.land.rune.left||0;
    const title=sim?'Battle paused':'Arena preview';
    const seats=sim?.duo?`<div class="plan-team" role="group" aria-label="Select hero to move">
      ${sim.team.map(p=>`<button data-action="mapSeat" data-i="${p.seat}" style="--marker:${colors[p.seat]}" ${p.hp<=0?'disabled':''}>
        P${p.seat+1} · ${DB.heroes[p.id].name}${p.hp<=0?' (fallen)':''}</button>`).join('')}</div>`:'';
    return `<header class="chart-head">
       <div class="plan-name"><div class="eyebrow">${title}</div><h2 id="dialogTitle">${name}</h2></div>
       <div class="chart-rule"></div>
       <div class="plan-rune" style="color:${s.color}">${icon(s.symbol)} ${s.name} <small>${left?Math.ceil(left)+'s':sim?'Ready':'18s recharge'}</small></div>
       <button class="close" data-action="close" aria-label="Close">${icon('close')}</button>
      </header>
      <div class="plan-floor">
        <canvas id="floorMap" width="1280" height="720" role="img" aria-label="${name} with ${s.cover.toLowerCase()} and the ${s.name} rune" ${sim?'tabindex="0" aria-describedby="planHint"':''}></canvas>
      </div>
      <div class="plan-bar">
        <div class="plan-info">${seats}
          <p id="planHint">${sim?'Click the map or use arrow keys to set a destination.':s.cover+' block shots and charges. '+(id===0?'Step on the heart rune to heal.':s.hint||s.effect)}</p>
        </div>
        <div class="plan-actions">
          ${sim?button('removePin','Clear pin','',false,'disabled')+button('goToPin','Resume','play',true,'data-default'):button('close','Back to Map','map',true,'data-default')}
        </div>
      </div>`;
  }
  function circle(c,x,y,r,color,outline='#090d1e',line=4){
    c.beginPath();c.arc(x,y,r,0,Math.PI*2);
    c.fillStyle=color;c.fill();
    if(line){c.lineWidth=line;c.strokeStyle=outline;c.stroke()}
  }
  function symbol(c,key,x,y,w,color){
    c.save();c.translate(x-w/2,y-w/2);c.scale(w/24,w/24);
    c.fillStyle=color;c.fill(new Path2D(DB.glyphPath(key)),'evenodd');
    c.restore();
  }
  function label(c,text,x,y,col,size=28){
    c.font=size+'px Jersey, monospace';c.textAlign='center';c.textBaseline='middle';
    c.strokeStyle='#0c0e25';c.lineWidth=7;c.lineJoin='round';c.strokeText(text,x,y);c.fillStyle=col;c.fillText(text,x,y);
  }
  function marker(c,p,selected){
    const col=colors[p.seat],im=DB.image('heroes');
    const r=selected?34:29;
    circle(c,p.x,p.y,r,col);
    if(!p.hp||!im){symbol(c,'plus',p.x,p.y,31,'#813024');return}
    c.save();c.beginPath();c.arc(p.x,p.y,r-5,0,Math.PI*2);c.clip();
    c.drawImage(im,...DB.sprites[p.id].face,p.x-r,p.y-r,2*r,2*r);
    c.restore();
    label(c,'P'+(p.seat+1),p.x,p.y-r-16,col);
  }
  function route(c,land,p,goal){
    const col=colors[p.seat];
    c.save();c.beginPath();c.moveTo(p.x,p.y);
    const origin=DB.land.resolve(land,{x:p.x,y:p.y},p.r);
    for(const point of DB.land.route(land,origin,goal))c.lineTo(point.x,point.y);
    c.lineWidth=10;c.strokeStyle='#08091fc9';c.lineCap='round';c.stroke();
    c.lineWidth=5;c.setLineDash([8,13]);c.strokeStyle=col;c.stroke();
    c.setLineDash([]);
    circle(c,goal.x,goal.y,14,'#0a0e24',col,5);
    circle(c,goal.x,goal.y,5,col,'',0);
    symbol(c,'flag',goal.x-1,goal.y-32,32,col);
    c.restore();
  }
  function draw(canvas,back,land,sim,seat,goals,low){
    const c=canvas.getContext('2d'),art=DB.boardArt;
    c.drawImage(back,0,0,1280,720);
    c.fillStyle='#04072328';c.fillRect(0,0,1280,720);
    for(const o of land.rocks)art.floorAt(c,o,land,0,low);
    if(sim){
      for(const w of sim.warnings)DB.Renderer.prototype.warning(c,w);
      for(const item of sim.drops){
        const time=item.kind==='hourglass';
        circle(c,item.x,item.y,20,time?'#ffec7c':'#8affae');
        symbol(c,time?'hourglass':'plus',item.x,item.y,22,'#19253b');
      }
    }
    for(const o of land.rocks)art.coverAt(c,o,land,sim,0,low);
    art.runeAt(c,land,0,null,low);
    const {x,y}=land.rune;
    label(c,land.spec.name,x,y+49,land.spec.color);
    if(!sim)return;
    for(const m of sim.enemies)if(m.hp>0){
      const r=m.boss?32:m.elite?24:16;
      circle(c,m.x,m.y,r,m.boss||m.elite?'#ffac5a':'#ff6d67');
      symbol(c,m.boss||m.elite?'crown':'skull',m.x,m.y,r*1.25,'#470e1f');
    }
    for(const b of sim.bolts)if(b.foe){
      circle(c,b.x,b.y,Math.max(6,b.r), '#ff9d51','#542031',3);
    }
    for(const p of sim.team)if(goals[p.seat])route(c,land,p,goals[p.seat]);
    for(const p of sim.team)if(p.seat!==seat)marker(c,p,false);
    marker(c,sim.team[seat],true);
  }
  function mount(root,ctx){
    const sim=active(ctx),id=ctx.mapFocus,land=sim?.land||DB.land.create(id);
    const canvas=root.querySelector('#floorMap'),goals=ctx.pausedAims.slice();
    let seat=sim?.team[0].hp===0?1:0;
    const redraw=()=>{
      const back=DB.image(id===5?'rift':'map'+id);
      if(!back||!DB.image('cover')||!canvas.isConnected)return;
      draw(canvas,back,land,sim,seat,goals,ctx.profile.settings.quality==='low');
      canvas.dataset.ready='true';
    };
    const refresh=()=>{
      redraw();
      if(!sim)return;
      const goal=goals[seat],unit=sim.team[seat];
      root.querySelector('[data-action=removePin]').disabled=!goal;
      root.querySelector('[data-action=goToPin] span').textContent=goals.some(Boolean)?'Move & Resume':'Resume';
      for(const el of root.querySelectorAll('[data-action=mapSeat]')){
        el.setAttribute('aria-pressed',String(+el.dataset.i===seat));
        el.classList.toggle('pinned',!!goals[+el.dataset.i]);
      }
      const hint=root.querySelector('#planHint');
      const touch=matchMedia('(pointer: coarse)').matches;
      hint.textContent=goal?(DB.heroes[unit.id].name+' will move to the flag. Steering cancels the route.'):
        touch?'Tap the map to set a destination.':sim.duo?'Pick P1 or P2, then mark a destination.':'Click the map or use arrow keys to set a destination.';
    };
    if(DB.image(id===5?'rift':'map'+id)&&DB.image('cover'))refresh();
    else Promise.all([DB.load(id===5?'rift':'map'+id),DB.load('cover')]).then(()=>{
      if(canvas.isConnected)refresh();
    }).catch(()=>{if(canvas.isConnected)canvas.parentElement.textContent='Preview unavailable'});
    if(!sim)return;
    const mark=(x,y)=>{
      const a={x:clamp(x,bounds.x,bounds.right),y:clamp(y,bounds.y,bounds.bottom)};
      goals[seat]=DB.land.resolve(land,a,DB.land.clearance+1);
      refresh();
    };
    canvas.addEventListener('click',e=>{
      const b=canvas.getBoundingClientRect();
      mark((e.clientX-b.left)*1280/b.width,(e.clientY-b.top)*720/b.height);
    });
    function pick(i){
      if(!sim.team[i]?.hp)return;
      seat=i;refresh();
    }
    function reset(){goals[seat]=null;refresh()}
    function key(e){
      if(e.code==='Delete'||e.code==='Backspace'){reset();return true}
      if(sim.duo&&(e.key==='1'||e.key==='2')){pick(+e.key-1);return true}
      const dx=+(e.code==='ArrowRight')-+(e.code==='ArrowLeft');
      const dy=+(e.code==='ArrowDown')-+(e.code==='ArrowUp');
      if(!dx&&!dy)return false;
      const from=goals[seat]||sim.team[seat],step=e.shiftKey?90:31;
      // A single arrow press should clear the far side of an obstacle,
      // even when the last cursor position was flush with its footprint.
      let x=from.x+step*dx,y=from.y+step*dy;
      for(let i=0;i<4&&land.rocks.some(o=>Math.hypot(x-o.x,y-o.y)<o.r+DB.land.clearance+1);i++){
        x+=step*dx;y+=step*dy;
      }
      mark(x,y);
      canvas.focus({preventScroll:true});return true;
    }
    return {key,goals,pick,reset};
  }
  DB.survey={panel,mount};
})();

