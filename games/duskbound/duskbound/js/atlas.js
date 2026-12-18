'use strict';
// Atlas coordinates use the original painting's 1536 × 1024 frame. Buttons
// and the paths beneath them share anchors at any canvas or window size.
(() => {
  const {icon,levels,num}=DB;
  const {button}=DB.views;
  const anchors=[[288,740],[454,386],[810,748],[1008,291],[1293,523]];
  const roads=[
    'C394 794 516 741 480 648 S355 568 454 386',
    'C554 377 680 407 662 484 S539 571 591 671 S713 715 810 748',
    'C871 816 1122 785 1141 692 S1006 582 934 457 S898 369 1008 291',
    'C1185 262 1130 421 1212 438 Q1320 463 1293 523'
  ].map((curve,i)=>{
    const d='M'+anchors[i].join(' ')+' '+curve;
    const line=document.createElementNS('http://www.w3.org/2000/svg','path');
    line.setAttribute('d',d);
    return {path:new Path2D(d),line};
  });
  const lights=[[291,685],[452,258],[840,661],[1017,219],[1344,395]];
  const atCheckpoint=(p,i)=>p.checkpoint?.level===i;
  const state=(p,i)=>i>p.unlocked?'Locked':atCheckpoint(p,i)?'Checkpoint':p.clears[i]?'Beacon lit':'Ready';
  let live=null;
  function panel(ctx){
    const {profile:p,mapFocus}=ctx,n=p.clears.filter(Boolean).length;
    return `<header class="chart-head">
      <h2 id="dialogTitle">${icon('map')} World Map</h2>
      <div class="chart-rule"></div>
      <div class="chart-tally"><span aria-hidden="true">${levels.map((_,i)=>`<i class="pip ${p.clears[i]?'done':''}"></i>`).join('')}</span>
        <b>${n} / 5</b> Beacons lit</div>
      <button class="close" aria-label="Close" data-action="close">${icon('close')}</button></header>
      <div class="chart-layout">
        <div class="chart-board" role="group" aria-label="Campaign stages">
          <canvas class="chart-land" width="1152" height="768" aria-hidden="true"></canvas>
          <canvas class="chart-sky" width="864" height="576" aria-hidden="true"></canvas>
          ${levels.map((l,i)=>{
            const [x,y]=anchors[i],locked=i>p.unlocked,cleared=p.clears[i]>0;
            const sign=atCheckpoint(p,i)?'flag':locked?'lock':cleared?'check':'';
            return `<button data-action="pickLevel" data-i="${i}" aria-pressed="${i===mapFocus}"
              style="left:${100*x/1536}%;top:${100*y/1024}%"
              aria-label="Stage ${i+1}, ${l.name}, ${state(p,i)}" aria-keyshortcuts="${i+1}"
              class="chart-node ${locked?'sealed':cleared?'cleared':'available'}">
              <span class="waypoint">${i+1}${sign?'<i>'+icon(sign)+'</i>':''}</span>
              <span class="place-name">${l.name}</span></button>`;
          }).join('')}
        </div>
        <aside class="chart-detail" aria-live="polite" aria-atomic="true">${detail(ctx,mapFocus)}</aside>
      </div>
      <footer class="chart-foot">
        <span>${icon('gem')} ${p.runes.filter(Boolean).length} / 5 Runes found</span>
        <span class="chart-keys"><kbd>1 – 5</kbd> Preview stage <kbd>Enter</kbd> Confirm <kbd>Esc</kbd> Back</span>
      </footer>`;
  }
  function detail(ctx,i){
    const {profile:p,hero,screen,run,mapFrom,sim}=ctx;
    const l=levels[i],s=DB.land.places[i],locked=i>p.unlocked,cp=p.checkpoint;
    const resume=atCheckpoint(p,i)&&cp.hero===hero&&(cp.partner??null)===p.partner;
    const active=mapFrom==='pause'&&run.level===i;
    const next=mapFrom==='victory'&&run.level+1===i;
    let action,notice='';
    if(locked){
      notice='Clear '+levels[i-1].name+' to unlock';
      action=button('close','Back','left');
    }else if(screen==='home'){
      action=button('chooseLevel','Select','check')+button('travel',resume?'Continue':'Start Run',resume?'play':'swords',true,'data-default');
    }else if(next){
      action=button('travel','Next Stage','right',true,'data-default');
    }else action=button('close',mapFrom==='pause'?'Back to Pause':mapFrom==='intro'?'Back to Story':'Back to Results','left',true,'data-default');
    const status=active?'In battle':next?'Up next':state(p,i);
    const recharge=active&&sim.land.rune.left>0;
    return `<div class="chart-title">
        <div class="chart-stage"><span class="eyebrow">Stage ${num(i+1)}</span><b class="${locked?'sealed':''}">${icon(locked?'lock':atCheckpoint(p,i)?'flag':p.clears[i]?'check':'spark')} ${status}</b></div>
        <h3>${l.name}</h3></div>
      <button class="chart-arena" data-action="survey" aria-label="Enlarge ${l.name} arena map" data-tip="Enlarge arena map">
        <canvas width="640" height="360" data-arena="${i}" role="img" aria-label="${l.name} arena with ${s.cover.toLowerCase()} and the ${s.name} rune"></canvas>
        <span>${icon('fullscreen')}</span>
      </button>
      <div class="chart-boss"><canvas class="entity" data-entity="${i}" data-frame="0" aria-hidden="true"></canvas>
        <div><small>Guardian</small><strong>${l.boss}</strong></div></div>
      <div class="chart-rune" style="--rune:${s.color}">
        <div>${icon(s.symbol)} <strong>${s.name}</strong>
          <span>${recharge?Math.ceil(sim.land.rune.left)+'s':p.runes[i]?icon('check')+' Found':icon('gem')+' +1 on first use'}</span></div>
        <p>${s.effect}</p>
      </div>
      <p class="chart-cover">${icon('shield')} ${s.cover} stop enemy shots and charges.</p>
      <div class="chart-go ${locked?'chart-locked':''}">${notice?'<span>'+notice+'</span>':''}${action}</div>`;
  }
  function preview(ctx,root,i){
    const canvas=root.querySelector('[data-arena]'),low=ctx.profile.settings.quality==='low';
    // If the player opens the atlas while paused, show the team's positions
    // and the real rune countdown. Previewing another floor never moves them.
    const sim=ctx.mapFrom==='pause'&&ctx.run.level===i?ctx.sim:null;
    const land=sim?.land||DB.land.create(i);
    Promise.all([DB.load('map'+i),DB.load('cover')]).then(([back])=>{
      if(!canvas.isConnected)return;
      const c=canvas.getContext('2d'),art=DB.boardArt;
      c.imageSmoothingQuality='high';c.setTransform(.5,0,0,.5,0,0);
      c.drawImage(back,0,0,1280,720);
      for(const o of land.rocks)art.floorAt(c,o,land,0,low);
      for(const o of land.rocks)art.coverAt(c,o,land,null,0,low);
      const {x,y}=land.rune;
      c.save();c.translate(x,y);c.scale(1.55,1.55);c.translate(-x,-y);
      art.runeAt(c,land,0,null,low);c.restore();
      if(sim){
        for(const unit of [...sim.enemies,...sim.team]){
          const player=unit.seat!==undefined;
          if(!player&&unit.hp<=0)continue;
          c.fillStyle=player?(unit.seat?'#65c2ff':'#ffffbf'):'#fb525e';
          c.strokeStyle='#0a1128';c.lineWidth=6;
          c.beginPath();c.arc(unit.x,unit.y,player?24:unit.boss?21:12,0,2*Math.PI);c.fill();c.stroke();
          if(player){
            c.font='39px Jersey, monospace';c.fillStyle='#12172c';c.textAlign='center';c.textBaseline='middle';
            c.fillText(unit.hp<=0?'×':String(unit.seat+1),unit.x,unit.y);
          }
        }
      }
      canvas.dataset.ready='true';
    }).catch(()=>{if(canvas.isConnected)canvas.parentElement.textContent='Preview unavailable'});
  }
  function paintRoads(c,p){
    c.lineCap='round';c.lineJoin='round';
    for(let i=0;i<roads.length;i++){
      const road=roads[i].path,open=i<p.unlocked;
      c.setLineDash([5,18]);
      c.lineWidth=13;c.strokeStyle='#100e24db';c.stroke(road);
      c.lineWidth=7;c.strokeStyle=open?'#ffdb67':'#fff2cc';c.stroke(road);
    }
    c.setLineDash([]);
  }
  function mount(root,ctx){
    const land=root.querySelector('.chart-land'),sky=root.querySelector('.chart-sky');
    const p=ctx.profile,low=p.settings.quality==='low';
    live={root,ctx,canvas:sky,low,clock:0,ready:false};
    preview(ctx,root,ctx.mapFocus);
    DB.load('valley').then(im=>{
      if(!land.isConnected)return;
      const c=land.getContext('2d');
      c.scale(.75,.75);
      c.drawImage(im,0,0,1536,1024);
      const shade=c.createRadialGradient(770,500,210,770,500,907);
      shade.addColorStop(0,'#110f2b0f');shade.addColorStop(.75,'#08092822');shade.addColorStop(1,'#050723ab');
      c.fillStyle=shade;c.fillRect(0,0,1536,1024);
      paintRoads(c,p);
      land.dataset.ready='true';live.ready=true;
      animate(live,0);
    }).catch(()=>{
      if(land.isConnected)land.parentElement.classList.add('chart-missing');
    });
  }
  function select(i){
    const {root,ctx}=live;
    if(ctx.profile.settings.motion&&!live.low&&ctx.mapFocus<=ctx.profile.unlocked&&i<=ctx.profile.unlocked){
      live.trip={from:ctx.mapFocus,to:i,start:performance.now()};
    }else live.trip=null;
    ctx.mapFocus=i;
    for(const b of root.querySelectorAll('.chart-node'))b.setAttribute('aria-pressed',String(+b.dataset.i===i));
    const card=root.querySelector('.chart-detail');
    card.innerHTML=detail(ctx,i);
    DB.entityPortrait(card.querySelector('.entity'),i,0);
    preview(ctx,root,i);
    if(live.ready)animate(live,ctx.profile.settings.motion?performance.now()*.001:0);
  }
  function clear(){live=null}
  function tick(ms){
    if(!live?.ready||!live.ctx.profile.settings.motion||ms-live.clock<(live.low?99:47))return;
    live.clock=ms;animate(live,ms*.001);
  }
  DB.atlas={panel,mount,select,tick,clear};


  const tau=2*Math.PI;
  function shine(c,x,y,r,color){
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color);g.addColorStop(1,color+'00');
    c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
  }
  function sparkle(c,x,y,r,color){
    if(r<1.3)return;
    c.fillStyle=color;
    c.fillRect(x-1.7,y-r,3.4,r*2);
    c.fillRect(x-r,y-1.7,r*2,3.4);
    c.fillRect(x-3,y-3,6,6);
  }
  // Pip takes the actual connecting road, with a little hop at the gate.
  function foxPosition(map,index,t){
    const journey=map.trip;
    const [x,y]=anchors[index];
    const atRest={x:x+90,y:y-17,right:false};
    if(!journey)return atRest;
    const {start,from,to}=journey,n=Math.abs(to-from),dir=Math.sign(to-from);
    const u=Math.max(0,(t*1000-start)/(520+170*n));
    if(u>=1){map.trip=null;return atRest}
    const travel=(.5-.5*Math.cos(Math.PI*u))*n;
    const at=Math.min(n-1,Math.floor(travel));
    const road=roads[from+at*dir-(dir===1?0:1)];
    const length=road.length??(road.length=road.line.getTotalLength());
    const f=dir===1?travel-at:1-travel+at;
    const pos=road.line.getPointAtLength(length*f);
    const prev=road.line.getPointAtLength(length*DB.clamp(f-.02*dir,0,1));
    return {x:pos.x+90*Math.pow(2*u-1,6),y:pos.y-17-24*Math.abs(Math.sin(u*Math.PI*4)),right:pos.x>prev.x};
  }
  function animate(map,t){
    const {ctx,canvas,low}=map;
    const c=canvas.getContext('2d'),{profile:p,mapFocus}=ctx;
    c.setTransform(canvas.width/1536,0,0,canvas.height/1024,0,0);
    c.clearRect(0,0,1536,1024);
    const wave=Math.sin(3*t);
    // The hands stay at dusk until the player restores the clock.
    if(p.wins){
      for(const length of [18,13]){
        const a=t*(length===18?1.1:1.1/12)+Math.PI/2;
        c.lineWidth=3;c.strokeStyle='#6b2f27';
        c.beginPath();c.moveTo(1344,246);c.lineTo(1344+Math.cos(a)*length,246+Math.sin(a)*length);c.stroke();
      }
    }
    if(!low){
      // Water crests, sparks from the forge, snow and autumn leaves.
      for(const [x,y,w,h] of [[417,323,18,56],[456,441,22,51],[539,440,9,32],[587,201,10,47],[957,334,7,44],[1049,775,11,30],[172,156,10,30]]){
        for(let j=0;j<7;j++){
          const f=(j*.182+t*1.62)%1;
          c.globalAlpha=.29+.35*f;
          c.fillStyle='#d1fcff';c.fillRect(x+Math.sin(j*19.5)*w,y+h*f,3,9);
        }
      }
      c.globalAlpha=1;
      for(let i=0;i<28;i++){
        const f=(t*.28+i*.109)%1;
        const x=Math.sin(i*41.8),u=Math.cos(i*57.2);
        sparkle(c,480+159*u,317+60*x,9*Math.sin(i+t*2.1),'#edffff');
        sparkle(c,766+710*x,931+52*u,9*Math.cos(i+t*2.7),'#edffff');
        sparkle(c,1010+208*u,161+135*x,8*Math.sin(i+t*1.5),'#ffffff');
        c.globalAlpha=Math.sin(f*Math.PI);
        c.fillStyle=i%2?'#ffd330':'#ff8527';
        c.fillRect(280+x*165+f*39+20*Math.cos(t+i),530+u*39+f*180,7,5);
        c.fillRect(835+x*92+9*Math.cos(t*4+i),702-159*f+u*30,4,6);
        c.fillStyle='#ffffff';
        c.fillRect(990+x*261+19*Math.sin(t+i),31+f*232+u*31,5,5);
        c.globalAlpha=1;
      }
      shine(c,840,671,71+wave*7,'#ffbe39');
      shine(c,1344,246,45+wave*10,'#ffdf78');
    }
    for(let i=0;i<5;i++){
      if(!p.clears[i])continue;
      const [x,y]=lights[i];
      c.globalAlpha=.74+.12*Math.sin(t*2.65+i);
      shine(c,x,y,89,'#ffb025');
      c.fillStyle='#fff4c4a1';c.fillRect(x-3,y-93,6,95);
      c.fillStyle='#ffbc259c';c.fillRect(x-9,y-83,18,83);
      c.globalAlpha=1;
      sparkle(c,x,y-94,18+wave*5,'#fff59e');
      for(let j=0;j<6;j++){
        const f=(t*.57+j*.183)%1;
        sparkle(c,x+Math.cos(j+i+t)*29,y-91*f,8*(1-f),'#ffe666');
      }
    }
    const [x,y]=anchors[mapFocus];
    c.globalAlpha=.68;
    shine(c,x,y,101+wave*6,'#ffba46');c.globalAlpha=1;
    c.beginPath();c.arc(x,y,53+wave*4,0,tau);
    c.lineWidth=4;c.strokeStyle='#ffec99';c.stroke();
    if(mapFocus<=p.unlocked){
      const im=DB.image('heroes');
      if(!im)return;
      const k=im.naturalWidth/1536;
      const at=foxPosition(map,mapFocus,t);
      c.save();c.translate(at.x,at.y);
      c.fillStyle='#0c10247d';c.beginPath();c.ellipse(1,14,35,10,0,0,tau);c.fill();
      if(at.right)c.scale(-1,1);
      const bob=Math.pow(Math.max(0,Math.sin(t*2.8)),6)*8;
      c.drawImage(im,1113*k,617*k,395*k,383*k,-42,-65-bob,84,82);
      c.restore();
    }
  }
})();
