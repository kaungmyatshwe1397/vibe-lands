'use strict';
(() => {
  const {clamp,drawFrame,getFrame}=DB;
  const tau=2*Math.PI;
  const ease=f=>1-(1-f)*(1-f);
  const rng=(min,max)=>min+Math.random()*(max-min);
  const dark='#0a0d20';
  const sparks=new Map();
  function glow(c,x,y,r,color,alpha=1){
    let s=sparks.get(color);
    if(!s){
      s=document.createElement('canvas');s.width=s.height=96;
      const p=s.getContext('2d'),g=p.createRadialGradient(48,48,0,48,48,48);
      g.addColorStop(0,color);g.addColorStop(.35,color+'88');g.addColorStop(1,color+'00');
      p.fillStyle=g;p.fillRect(0,0,96,96);sparks.set(color,s);
    }
    const old=c.globalAlpha;
    c.globalAlpha*=alpha;
    c.drawImage(s,x-r,y-r,r*2,r*2);
    c.globalAlpha=old;
  }
  function oval(c,x,y,rx,ry,color,width=0){
    c.beginPath();c.ellipse(x,y,Math.abs(rx),Math.abs(ry),0,0,tau);
    if(width){c.strokeStyle=color;c.lineWidth=width;c.stroke()}
    else{c.fillStyle=color;c.fill()}
  }
  function star(c,x,y,r,color){
    c.fillStyle=color;
    const a=Math.max(1,Math.round(r*.2));
    c.fillRect(x-a,y-r,a*2,2*r);c.fillRect(x-r,y-a,r*2,a*2);
    c.fillRect(x-a*2,y-a*2,a*4,a*4);
  }
  function poly(c,color,...points){
    c.fillStyle=color;c.beginPath();c.moveTo(points[0],points[1]);
    for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
    c.closePath();c.fill();
  }
  function caption(c,text,x,y,size,color='#fff6da',align='center'){
    c.font=size+'px Jersey, monospace';c.textAlign=align;c.textBaseline='middle';
    c.lineJoin='round';c.lineWidth=size*.155;c.strokeStyle=dark;
    c.strokeText(text,x,y);c.fillStyle=color;c.fillText(text,x,y);
  }
  function stroke(c,x,y,xx,yy,color,w){
    c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(xx,yy);c.stroke();
  }
  function hpbar(c,x,y,w,h,f,color){
    c.fillStyle='#120d1c';c.fillRect(x-2,y-2,w+4,h+4);
    c.fillStyle='#51384c';c.fillRect(x,y,w,h);
    c.fillStyle=color;c.fillRect(x,y,Math.ceil(w*f),h);
    c.fillStyle='#ffffff7a';c.fillRect(x,y,Math.ceil(w*f),1);
  }
  function arcRibbon(c,inner,outer,start,end,color,tip=false){
    c.beginPath();
    c.arc(0,0,outer,start,end);
    const steps=18;
    for(let i=steps;i>=0;i--){
      const f=i/steps,b=start+(end-start)*f;
      const r=outer-(outer-inner)*(tip?Math.pow(f,.6):Math.sin(Math.PI*f));
      c.lineTo(Math.cos(b)*r,Math.sin(b)*r);
    }
    c.closePath();c.fillStyle=color;c.fill();
  }
  // Both the arena and the atlas preview use the same real cover footprints.
  // The pictures rise off the floor. Sorting their bases with the actors keeps
  // depth consistent, including when a partner stands behind a column.
  const crop=[[67,97,409,348],[577,65,374,393],[1043,115,434,325],
              [69,566,385,392],[566,550,396,424],[1068,579,403,363]];
  const glyphs=new Map();
  function floorAt(c,o,land,t,low){
    const {id,x,y,r}=o,s=land.spec.color;
    c.save();c.translate(x,y+5);
    if(!low){
      const size=r*1.9;
      if(id===1){
        for(let j=0;j<2;j++){
          const f=(t*.42+o.i*.18+j*.5)%1;
          c.globalAlpha=.42*(1-f);
          oval(c,0,0,size*(f*.51+.68),r*(f*.3+.52),s,1.8);
        }
      }else if(id===4||id===5){
        oval(c,0,0,size*.86,r*.79,s+'44',2);
        for(let j=0;j<12;j++){
          const d=(j/12+t*.012)*tau;
          stroke(c,Math.cos(d)*r*1.52,Math.sin(d)*r*.72,Math.cos(d)*r*1.68,Math.sin(d)*r*.84,s+'79',2);
        }
      }else if(id===3||id===2){
        for(let j=0;j<8;j++){
          const a=j*2.399+o.i,xx=Math.cos(a),yy=Math.sin(a)*.63;
          const len=size*(.9+.18*Math.cos(j*81));
          c.globalAlpha=.34+.16*Math.sin(t*1.8+j);
          stroke(c,xx*r,yy*r,xx*len,yy*len+7,s,1.6);
          stroke(c,xx*len,yy*len+7,xx*(len+13),yy*(len+13),s,1.2);
        }
      }else{
        for(let j=0;j<17;j++){
          const a=j*2.4+o.i,offset=1.36+.39*Math.cos(j*41);
          const xx=Math.cos(a)*r*offset,yy=Math.sin(a)*r*offset*.58;
          const lean=Math.sin(t*1.7+j*.13)*2;
          poly(c,'#204029bf',xx-6,yy,xx-10+lean,yy-11,xx,yy-3,xx+7+lean,yy-15,xx+5,yy);
          stroke(c,xx,yy,xx+lean+3,yy-10,j%4?'#87b04c':'#ffb23f',2);
        }
      }
    }
    c.globalAlpha=1;
    oval(c,3,r*.18,r*1.47,r*.71,'#060a224f');
    oval(c,1,r*.15,r*1.18,r*.57,'#06091ca8');
    c.restore();
  }
  function coverAt(c,o,land,sim,t,low){
    const sheet=DB.image('cover');
    if(!sheet)return;
    const {id,x,y,r}=o,[sx,sy,w,h]=crop[id];
    const k=sheet.naturalWidth/1536,sw=r*(id===2?3.14:2.67),sh=sw*h/w;
    const base=y+r*.64,top=base-sh;
    const behind=a=>a.y<=y&&a.y>top-14&&Math.abs(x-a.x)<sw*.58;
    c.save();
    if(sim&&(sim.team.some(behind)||sim.enemies.some(behind)))c.globalAlpha=.43;
    const shift=o.flash&&sim?Math.sin(o.flash*69)*o.flash*15:0;
    c.drawImage(sheet,sx*k,sy*k,w*k,h*k,Math.round(x-sw/2+shift),Math.round(top),sw,sh);
    if(o.flash>0)glow(c,x,y-13,sw*.88,'#fff2b5',o.flash*3);
    if(!low){
      const s=land.spec.color;
      if(id===4||id===5){
        glow(c,x,y-sh*(id===4?.39:.07),sw*.46,s,.13+.09*Math.cos(t*3+o.i));
      }
      if(id===3||id===4||id===1){
        const a=Math.max(0,Math.sin(t*1.45+o.i*4.2)-.79)*4.7;
        star(c,x+(id===1?-15:8),top+sh*.22,7*a,'#fffdde');
      }
      if(id===2){
        glow(c,x,y-15,sw*.47,'#ff6a24',.15+.05*Math.cos(t*6+o.i));
        for(let j=0;j<4;j++){
          const f=(t*.78+j*.29+o.i*.3)%1;
          c.fillStyle='#ffbe57';c.fillRect(x+Math.sin(f*6+j*4)*24,y-24-f*63,3*(1-f),5*(1-f));
        }
      }
    }
    c.restore();
  }
  function runeAt(c,land,t,sim,low){
    const {rune,spec,id}=land,{x,y,left}=rune,color=spec.color,ready=left===0;
    const pulse=Math.sin(t*3),height=ready?20+3*pulse:2;
    c.save();c.translate(x,y+5);
    if(sim&&ready&&id===2&&sim.team.some(p=>Math.hypot(x-p.x,y-p.y)<202)){
      c.save();c.setLineDash([5,9]);c.lineDashOffset=-t*24;
      oval(c,0,0,282,282,color+'91',2);c.restore();
    }
    if(ready)glow(c,0,-6,102+6*pulse,color,.25);
    oval(c,0,3,46,25,'#070d22c9');
    oval(c,0,0,45,24,ready?color+'71':'#44516c86',3);
    oval(c,0,0,38,20,ready?color:'#99a1b6',2.4);
    c.save();c.scale(1,.54);
    if(!ready){
      c.lineWidth=5;c.strokeStyle=color;c.beginPath();
      c.arc(0,0,43,-Math.PI/2,-Math.PI/2+tau*(1-left/DB.land.cooldown));c.stroke();
    }else{
      for(let j=0;j<8;j++){
        const a=t*.48+tau*j/8;
        arcRibbon(c,41,47,a,a+.51,color);
      }
      if(!low)for(let j=0;j<6;j++){
        const a=-t*.63+tau*j/6;
        star(c,31*Math.cos(a),31*Math.sin(a),4.8,'#fff4c5');
      }
    }
    c.restore();
    if(ready){
      if(!low)for(let j=0;j<7;j++){
        const f=(j*.149+t*.54)%1,dx=Math.sin(j*224.1)*31;
        c.globalAlpha=1-f;
        c.fillStyle=color;c.fillRect(dx,-f*50,3,6);
      }
      c.globalAlpha=1;
      glow(c,0,-height,41,color,.66);
      poly(c,'#0d153a',0,-height-24,24,-height,0,24-height,-24,-height);
      poly(c,color,0,-height-22,22,-height,0,22-height,-22,-height);
      poly(c,'#111b36',0,-height-19,19,-height,0,19-height,-19,-height);
      if(!glyphs.has(id))glyphs.set(id,new Path2D(DB.glyphPath(spec.symbol)));
      c.translate(-11,-height-11);c.scale(22/24,22/24);
      c.fillStyle=color;c.fill(glyphs.get(id),'evenodd');
    }else caption(c,Math.ceil(left)+'s',0,0,22,'#c8daef');
    c.restore();
  }
  DB.boardArt={floorAt,coverAt,runeAt};


  // Reusable small effects. The world uses a fixed timestep, while particle
  // interpolation and camera motion follow real frame time.
  class Renderer{
    constructor(canvas,settings,run){
      this.canvas=canvas;this.c=canvas.getContext('2d',{alpha:false});
      this.settings=settings;
      this.land=DB.land.create(DB.land.idFor(run));
      this.run=run;this.stage=run.level;this.rift=run.mode==='rift';
      this.fx=[];this.particles=[];this.labels=[];this.frame=0;
      this.time=0;this.shake=0;this.red=0;this.pulse=0;this.banner=null;
      this.low=false;this.slowFrames=0;this.resize();
      this.dust=Array.from({length:74},()=>[Math.random()*1280,Math.random()*720,rng(.35,1.4),Math.random()*tau]);
    }
    resize(){
      const pref=this.settings.quality;
      this.low=pref==='low'||(pref==='auto'&&this.slowFrames>=40);
      const w=this.low?960:pref==='high'?1600:1280;
      if(this.canvas.width!==w)this.canvas.width=w;
      if(this.canvas.height!==w*9/16)this.canvas.height=w*9/16;
    }
    add(e,duration){
      this.fx.push({...e,age:0,duration});
    }
    particlesAt(x,y,color,count,speed=115,up=0){
      if(this.particles.length>370)return;
      if(this.low||!this.settings.motion)count=Math.ceil(count*.36);
      for(let i=0;i<count;i++){
        const a=Math.random()*tau,force=rng(.2,1)*speed;
        this.particles.push({x,y,vx:Math.cos(a)*force,vy:Math.sin(a)*force-up,
          color:i%4===0?'#fffae1':color,size:rng(2,5),age:0,life:rng(.18,.45)});
      }
    }
    label(e,text,color,size=22,important=false){
      if(!this.settings.numbers && !important)return;
      // Spread near-simultaneous hits across a short arc. Without this, fast
      // multi-hit attacks draw several numbers in exactly the same spot.
      const row=this.labels.filter(n=>n.age<.32 && Math.abs(n.fromX-e.x)<56 && Math.abs(n.fromY-e.y)<47).length;
      const lane=[0,-1,1,-2,2][row%5];
      const x=clamp(e.x+lane*31+rng(-6,6),34,1246);
      const y=Math.max(133,e.y-(e.r||20)-18-(row%2)*12);
      this.labels.push({fromX:e.x,fromY:e.y,x,y,drift:lane*13+rng(-12,12),color,size,text,age:0});
    }
    shock(power){if(this.settings.motion&&this.settings.shake)this.shake=Math.max(this.shake,power)}
    event(e){
      const color=e.color||'#fff28f',x=e.x,y=e.y;
      const sound=(name)=>DB.audio?.play(name);
      switch(e.type){
        case 'spawn':this.add(e,.41);break;
        case 'hit':
          this.label(e,e.n,e.crit?'#ffe451':'#fff8df',e.crit?35:e.tiny?20:25);
          this.particlesAt(x,y,color,e.crit?10:5,e.crit?181:94,59);
          if(!e.tiny)this.add(e,.14);
          if(e.crit)this.shock(2.5);
          sound(e.crit?'crit':'hit');
          break;
        case 'hurt':
          this.shock(7);this.red=.45;
          this.label(e,'−'+e.n,'#ff8376',34);
          this.particlesAt(x,y,'#ff532e',11,132,43);sound('hurt');break;
        case 'block':
          this.label(e,'Guard','#ffdf78',22);
          this.particlesAt(x,y,'#ffb816',12);sound('block');break;
        case 'heal':
          this.label(e,'+'+e.n,'#89ffb5',29);
          this.particlesAt(x,y,'#46ff8a',14,134,155);
          this.add(e,.57);sound('heal');break;
        case 'down':
          this.particlesAt(x,y,e.boss?'#ffb92e':'#ffc15c',e.boss?78:13,e.boss?326:138,58);
          this.add(e,e.boss?.68:.25);
          if(e.gold)this.add({...e,type:'coin'},.64);
          sound(e.boss?'crash':'down');
          if(e.boss){this.shock(10);this.pulse=.4}
          break;
        case 'loose': sound(e.magic?'magic':'arrow');break;
        case 'slash':
          this.add(e,e.flame?.32:.215);
          if(!e.enemy)sound('swing');
          break;
        case 'cast':
          this.particlesAt(x,y,color,e.slot===2?38:16,171,110);
          if(e.slot===2){
            this.shock(4.1);this.pulse=.15;
            this.banner={text:DB.heroes[e.id].skills[e.slot].name,age:0,color};
          }
          this.add(e,.35);
          sound(e.slot===2?'ultimate':e.slot===1?'guard':'strike');break;
        case 'wave':
          this.add(e,e.duration);
          this.particlesAt(x,y,color,e.r>100?23:7,e.r*2.25,80);
          if(e.r>=110){this.shock(3.2);sound('boom')}
          break;
        case 'coverHit':
          this.particlesAt(x,y,color,e.crash?24:9,e.crash?192:107,60);
          if(e.crash){this.shock(3.2);this.label(e,'Stagger!',color,26,true)}
          sound('cover');break;
        case 'rune':
          this.add(e,.85);
          this.particlesAt(x,y,color,30,172,110);
          this.banner={text:e.name+(e.discovered?'  +1 shard':''),color,age:0};
          sound('rune');break;
        case 'perfect':
          this.add(e,.75);
          this.particlesAt(x,y,'#87fff1',32,192,47);
          sound('counter');break;
        case 'elite':
          this.add(e,.65);this.particlesAt(x,y,color,22,92,114);
          sound('warn');break;
        case 'timeDrop':
          this.particlesAt(x,y,'#ffe994',26,170,42);sound('reward');break;
        case 'recharge':
          this.banner={text:'Ultimate ready!',color:'#95fff4',age:0};
          this.particlesAt(x,y,'#95fff4',23,130,155);sound('master');break;
        case 'riftPhase':
          this.banner={text:e.phase===1?'Surge!':'Overload!',color:e.phase===1?'#73ffe1':'#ffb757',age:0};
          sound('boss');this.shock(4);break;
        case 'riftClosed':
          this.shock(6);this.pulse=.28;
          this.add({...e,type:'wave',r:930,color:'#7fffea',kind:'counter'},.84);
          sound('crash');break;
        case 'dash':this.particlesAt(x,y,color,17);sound('dash');break;
        case 'trail':this.add(e,.22);break;
        case 'meteor':this.add(e,.48);sound('fall');break;
        case 'rain':this.add(e,.4);sound('arrow');break;
        case 'pillar':
          this.add(e,.58);
          this.particlesAt(x,y,color,15,142,236);this.shock(5.5);sound('beam');break;
        case 'beam':
          this.add(e,.4);
          this.shock(4.2);sound('beam');break;
        case 'streak':
          this.add(e,.19);this.particlesAt(x,y,color,10);break;
        case 'lightning':
          this.add({...e,seed:Math.random()*814},.26);
          this.particlesAt(e.to.x,e.to.y,color,10);
          if(e.thunder)this.shock(4);
          sound('zap');break;
        case 'enrage':
          this.banner={text:e.x && this.stage===4?'Time fractures!':'Enraged!',color:'#ff8c65',age:0};
          this.shock(7);sound('crash');break;
        case 'warning':sound('warn');break;
        case 'shoot':sound('shoot');break;
        case 'lunge':sound('rush');break;
        case 'scorch':this.particlesAt(x,y,'#ff6f13',2,87,88);break;
        case 'fallen':
          this.banner={text:'Stand near your ally to revive',color:'#ffcc78',age:0};
          this.particlesAt(x,y,'#ffd78a',22,153,70);sound('hurt');break;
        case 'rescued':
          this.banner={text:e.name+' revived!',color:'#84f7b5',age:0};
          this.particlesAt(x,y,'#84ffc6',32,172,88);sound('revive');break;
        case 'revive':
          this.banner={text:'Phoenix Feather',color:'#ffbf52',age:0};this.pulse=.38;
          this.particlesAt(x,y,'#ff9126',44,248,175);sound('revive');break;
        case 'death':this.shock(9);this.particlesAt(x,y,'#ff603a',44,214,78);break;
        case 'spark':this.particlesAt(x,y,color,7);break;
      }
    }
    advance(dt){
      this.frame++;
      this.time+=dt;
      this.shake=Math.max(0,this.shake-dt*36);
      this.red=Math.max(0,this.red-dt*1.6);
      this.pulse=Math.max(0,this.pulse-dt*1.3);
      if(this.banner&&(this.banner.age+=dt)>1.13)this.banner=null;
      for(const p of this.particles){
        p.age+=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=380*dt;
      }
      this.particles=this.particles.filter(f=>f.age<f.life);
      this.fx=this.fx.filter(f=>(f.age+=dt)<f.duration);
      this.labels=this.labels.filter(f=>(f.age+=dt)<.72);
    }
    ground(c){
      const {time:t,stage:s}=this;
      const map=DB.image(this.rift?'rift':'map'+s);
      c.drawImage(map,-2,-2,1284,724);
      if(!this.settings.motion)return;
      if(this.rift){
        const pulse=Math.sin(t*2.3);
        glow(c,640,60,83+pulse*13,'#11ffcc',.49);
        for(const [x,y] of [[443,62],[835,62],[49,192],[1230,193],[35,446],[1242,445]]){
          glow(c,x,y,39+6*Math.sin(t*4+x),'#47ffdc',.4);
        }
        if(!this.low){
          c.save();c.translate(640,60);c.rotate(-t*.7);
          for(let i=0;i<5;i++){
            c.rotate(tau/5);
            arcRibbon(c,25,28,.2,.9,'#dcfff9ba');
            star(c,14,19,3.4,'#fcffde');
          }
          c.restore();
          for(const [ox,oy,a,b] of this.dust){
            const y=(oy+720-t*31*a%720)%720;
            const x=ox+Math.sin(b+t*1.2)*16;
            if(x>140&&x<1140&&y>107&&y<621&&a<.96)continue;
            c.globalAlpha=(.33+.28*Math.sin(b+t*2.8));
            star(c,x,y,a*3.8,'#87feec');
          }
          c.globalAlpha=1;
        }
        return;
      }
      const lamps=[
        [[530,42],[767,42],[106,593],[1171,595]],
        [[519,40],[768,40],[35,337],[1251,186]],
        [[632,72],[443,49],[827,49]],
        [[469,39],[808,43],[117,597],[1161,600]],
        [[58,462],[1228,462],[641,52],[106,648],[1162,639]]
      ][s];
      const light=['#ff9b34','#52faff','#ff6320','#ffb02c','#e466ff'][s];
      for(const [x,y] of lamps){
        glow(c,x,y,(s===2?103:66)+9*Math.sin(t*6+x)+6*Math.sin(t*13+x),light,.34+.08*Math.sin(t*8+x));
        if(s===1)continue;
        for(let j=0;j<5;j++){
          c.fillStyle=j%2?'#fff598':light;
          const f=(t*1.3+x+j*.2)%1;
          c.globalAlpha=1-f;
          c.fillRect(x+Math.sin(x*.5+j*12+t*5)*8,y-f*46,2,4);
        }
        c.globalAlpha=1;
      }
      if(this.low)return;
      if(s===1){
        for(const x of [181,271,359,914,1002,1096]){
          c.fillStyle='#9cffff88';
          for(let i=0;i<9;i++)c.fillRect(x+i*3+(i%2)*4,20+((t*100+i*17)%61),2,7);
        }
      }
      const weather=['#ffce70','#8ffeff','#ff932d','#d7edff','#f8bbff'][s];
      for(const [ox,oy,scale,offset] of this.dust){
        const x=(ox+Math.sin(t+offset)*18+t*(s===3?-38:9)*scale+1280*500)%1280;
        const y=(oy+(s===3?66:-26)*scale*t+720*500)%720;
        c.globalAlpha=.35+.22*Math.sin(t*2.5+offset);
        c.fillStyle=weather;
        if(s===0&&scale>1.2)glow(c,x,y,7,weather);
        if(s===4&&scale>1)star(c,x,y,scale*3,weather);
        else if(s===1)oval(c,x,y,scale*3,scale*3,weather,1.3);
        else c.fillRect(x,y,scale*2.5,scale*(s===2?5:2.5));
      }
      c.globalAlpha=1;
    }
    warning(c,w){
      const a=1-w.left/w.delay;
      const light=a>.77?'#ffe79d':'#ff8362',color=w.kind==='spawn'?'#ce86ff':'#ff4539';
      c.save();c.translate(w.x,w.y+6);
      if(w.portal){
        const col=w.elite?'#ffcc68':'#5effdc',rad=w.r*(.45+a*.55);
        oval(c,0,0,rad,rad*.56,'#051428cc');oval(c,0,0,rad,rad*.56,col,2);
        for(let i=0;i<5;i++){
          const d=tau*i/5+a*3, u=rad*Math.cos(d);
          stroke(c,u,rad*.55*Math.sin(d),u,rad*.55*Math.sin(d)-a*34,col+'88',2);
        }
      }else if(w.end){
        const d=Math.atan2(w.end.y-w.y,w.end.x-w.x),length=Math.hypot(w.end.y-w.y,w.end.x-w.x);
        c.rotate(d);
        c.fillStyle='#57061e55';c.fillRect(0,-w.r,length,w.r*2);
        c.fillStyle=color+'4d';c.fillRect(0,-w.r,length*a,w.r*2);
        c.lineWidth=3;c.strokeStyle=color;
        c.strokeRect(0,-w.r,length,2*w.r);
        for(let i=20;i<length-5;i+=55){
          const x=i+((a*45)%28);
          if(x<length)poly(c,light+'aa',x-10,-10,x+2,0,x-10,10,x-5,0);
        }
      }else if(w.kind==='swipe'){
        c.rotate(w.d);c.beginPath();c.moveTo(0,0);c.arc(0,0,w.r,-1.6,1.6);
        c.fillStyle='#ff491057';c.fill();c.strokeStyle=color;c.lineWidth=3;c.stroke();
        arcRibbon(c,w.r*a-3,w.r*a,-1.6,1.6,light);
      }else{
        const r=w.r;
        oval(c,0,0,r,r,color+'2b');
        oval(c,0,0,r,r,'#350d2575',5);
        oval(c,0,0,r,r,color,3);
        oval(c,0,0,r*a,r*a,color+'42');
        oval(c,0,0,r*a,r*a,light,2);
        if(w.kind!=='spawn'){
          for(let i=0;i<4;i++){
            c.rotate(Math.PI*.5);
            poly(c,light,-6,-r+2,6,-r+2,0,-r+11);
          }
          caption(c,'!',0,-1,29,light);
        }
      }
      c.restore();
    }
    field(c,f){
      const k=f.kind,t=this.time,r=f.r;
      const color=k==='vortex'?'#af75ff':k==='burn'?'#ff9246':'#74f877';
      c.save();c.translate(f.x,f.y+4);c.globalAlpha=clamp(f.life*3,0,1);
      if(k==='vortex'){
        glow(c,0,0,r,'#7129db',.93);
        oval(c,0,0,r*.3,r*.28,'#1f0934');
        c.rotate(t*2.51);
        for(let i=0;i<6;i++){
          c.rotate(tau/6);
          const radius=r*(.5+Math.sin(t*4+i)*.21);
          arcRibbon(c,radius*.6,radius,0,1.92,'#aa60ffb2');
          arcRibbon(c,radius-5,radius,.3,1.67,'#ffe0ff');
          arcRibbon(c,r-3,r,.1,.9,'#dc91ff');
        }
      }else if(k==='thorns'){
        oval(c,0,0,r,r,color+'30');
        oval(c,0,0,r,r,color,3);
        for(let i=0;i<23;i++){
          c.rotate(tau/23);
          const h=15+Math.sin(t*5+i)*7;
          poly(c,'#205d43',-10,r,0,r+3,10,r,7,r-h);
          poly(c,color,-9,r,-1,r+2,7,r-h);
        }
        for(let i=0;i<16;i++){
          const a=i*2.399+t*.23;
          const x=Math.cos(a)*r*Math.sqrt(i/18),y=Math.sin(a)*r*Math.sqrt(i/18);
          star(c,x,y,4,color);
        }
      }else{
        glow(c,0,0,r,color,.64);
        for(let i=0;i<4;i++){
          const x=Math.cos(t*2+i*4)*23,y=Math.sin(t*3+i*2)*12;
          poly(c,'#ff662db6',x-7,y,x+6,y,x+2,y-19-Math.sin(t*12+i)*9);
          poly(c,'#ffdf66',x-4,y,x+2,y,x+2,y-11);
        }
      }
      c.restore();
    }
    pickup(c,d){
      const t=this.time*4,x=d.x,y=d.y-5+Math.sin(t)*3;
      c.save();c.globalAlpha=d.life<2?.68+.3*Math.cos(t*3):1;
      if(d.kind==='hourglass'){
        glow(c,x,y,48,'#ffc338',.83);
        oval(c,x,y,21,21,'#30223c');oval(c,x,y,21,21,'#ffda74',2.6);
        poly(c,'#93fff5',x-8,y-9,x+8,y-9,x-7,y+8,x+7,y+8);
        for(const dy of [-12,9]){
          c.fillStyle='#ffe68f';c.fillRect(x-11,y+dy,22,4);
        }
        star(c,x+17*Math.cos(t),y+17*Math.sin(t),5,'#fffbc4');c.restore();return;
      }
      glow(c,x,y,32,'#59ff9c',.64);
      oval(c,x,y,14,14,'#174f44');oval(c,x,y,13,13,'#68ffab',2);
      c.fillStyle='#d4ffcd';c.fillRect(x-3,y-8,6,16);c.fillRect(x-8,y-3,16,6);c.restore();
    }
    monster(c,m){
      const t=this.time,air=(!m.boss&&[1,3,7].includes(m.id))||(m.boss&&[1,4].includes(m.id));
      const jump=m.kind==='hop'&&m.dash>0?Math.sin(Math.PI*m.dash/m.dashDuration)*33:0;
      const walk=m.moving?Math.abs(Math.sin(m.walk))*(m.boss?4:5):0;
      const hovering=air?Math.sin(t*4+m.offset)*4+5:0;
      const x=m.x,y=m.y+m.r*.74;
      const attack=m.wind>.03||m.dash>0||m.swing>.01;
      const alternate=!m.boss && (
        (m.id===1 && Math.sin(t*19+m.offset)>.02)
        ||(m.id===0&&m.dash>0)
        ||(m.moving&&[4,8].includes(m.id)&&Math.sin(m.walk+.3)>.18)
      );
      const action=Number(m.boss?attack||m.shifting>0:alternate||attack&&m.id!==0);
      const frame=getFrame(m.boss?'boss':'foes',m.id,action);
      const lift=walk+hovering+jump;
      const top=y-lift-frame.h*(m.elite?1.24:1);
      oval(c,x,y,m.w*.38,m.r*.38,'#0f0d236f');
      if(m.boss){
        const aura=m.phase?'#fb2858':'#ffac4b';
        glow(c,x,y-40,m.r*2.3,aura,.24);
        oval(c,x,y,m.r*1.32,m.r*.46,aura+'a8',2);
      }
      if(m.wind>.04&&!m.spawn){
        glow(c,x,y-m.r,m.w*.72,'#ff5729',.4);
      }
      if(m.slow>0)oval(c,x,y,m.w*.36,m.r*.4,'#65dfff',2);
      c.save();
      c.globalAlpha=clamp(1-m.spawn*2.4,.16,1);
      if(m.elite){
        glow(c,x,y-25,71,m.color,.51);
        oval(c,x,y,m.r*1.65,m.r*.63,m.color,2.5);
        c.save();c.translate(x,y-lift);c.scale(1.24,1.24);
        drawFrame(c,frame,0,0,m.face===-1,m.hit>0?.67:0,true);c.restore();
        const yy=top-17+Math.sin(t*4)*2;
        poly(c,'#4b2315',x-14,yy-12,x-6,yy-6,x,yy-14,x+6,yy-6,x+14,yy-12,x+11,yy+3,x-11,yy+3);
        poly(c,'#ffd058',x-11,yy-8,x-5,yy-3,x,yy-10,x+5,yy-3,x+11,yy-8,x+9,yy+1,x-9,yy+1);
        star(c,x,yy-3,3,m.color);
      }else drawFrame(c,frame,x,y-lift,m.face===-1,m.hit>0?.68:m.shifting>0?.42:0);
      c.restore();
      if(m.stun>0){
        for(let i=0;i<3;i++){
          const a=t*5.2+i*tau/3;
          star(c,x+Math.cos(a)*20,top-14+Math.sin(a)*6,5,'#ffe760');
        }
      }
      if(m.boss && m.shifting>0) {
        glow(c,x,m.y,94,'#ffd460',.28);
        oval(c,x,m.y-15,84,85,'#ffdf88',3);
      }
      if(m.elite)hpbar(c,Math.round(x)-25,Math.round(top)-8,50,5,m.hp/m.max,'#ffb54a');
      else if(!m.boss&&m.spawn<=0 && m.hp<m.max)hpbar(c,Math.round(x)-17,Math.round(top)-7,34,4,m.hp/m.max,'#ff6156');
    }
    actor(c,sim,p){
      const id=p.id,t=this.time,x=p.x,y=p.y+21;
      const marker=p.seat?'#65efff':'#ffdc6a';
      if(!p.hp&&sim.duo){
        c.save();
        c.globalAlpha=.53;
        drawFrame(c,getFrame('player',id,5),x,y,p.facing===1,.58);
        c.restore();
        oval(c,x,p.y,81,81,'#77ffae22');oval(c,x,p.y,81,81,'#75f5bd',2);
        c.strokeStyle='#a7ffae';c.lineWidth=6;c.beginPath();
        c.arc(x,p.y,47,-Math.PI/2,p.revive*tau-Math.PI/2);c.stroke();
        caption(c,p.revive>0?'Reviving':'Revive P'+(p.seat+1),x,y<205?y+36:y-89,22,'#a9ffc3');
        c.fillStyle='#9bffb4';c.fillRect(x-4,p.y-15,8,30);c.fillRect(x-15,p.y-4,30,8);
        return;
      }
      const walking=p.walking&&p.blink<=0;
      const frameCycle=[0,1,2,1][Math.floor(p.move*2.15)%4];
      let idx=walking?frameCycle:5;
      const action=Math.max(p.swing,p.casting);
      if(action>0)idx=action>.175?3:4;
      if(p.dash>0)idx=0;
      const frame=getFrame('player',id,idx);
      const raise=p.dash>0?6:action?2:walking&&idx!==1?5:Math.round((Math.sin(t*4)+1)*.88);
      const lift=raise+(id===2?4+Math.sin(t*5)*3:0);
      oval(c,x,y,35,10,'#10132099');
      glow(c,x,p.y-13,65,DB.heroes[id].color,.22);
      oval(c,x,y,36,11,'#163237',4);
      oval(c,x,y,36,11,sim.duo?marker:'#81ffdc',2);
      if(p.slow>0)oval(c,x,y,42,14,'#82dfff',2);
      if(p.cloak>0||p.fury>0){
        glow(c,x,y-28,70,p.cloak>0?'#37d8fa':'#ffb434',.6);
        for(let i=0;i<4;i++){
          const d=i*1.57+t*6;
          star(c,x+Math.cos(d)*45,y-11-Math.sin(d*2)*10,5,p.cloak>0?'#55f4ff':'#ffde7b');
        }
      }
      c.save();
      if(p.cloak>0)c.globalAlpha=.71;
      drawFrame(c,frame,x,y-lift,p.facing===1,p.hit>0?.72:0,true);
      c.restore();
      if(p.guard>0&&p.shield>0){
        const r=56+Math.sin(t*5)*2;
        oval(c,x,y-36,r,r,'#ffba3726');
        oval(c,x,y-36,r,r,'#ffdd74',3);
        oval(c,x,y-36,r*.92,r*.92,'#fff6b6',1.5);
        for(let i=0;i<4;i++)star(c,x+Math.cos(i*tau/4+t)*r,y-36+Math.sin(i*tau/4+t)*r,5,'#fffaca');
      }
      const flip=p.y<=(sim.duo?211:192);
      const top=Math.round(y+(flip?25:-103)-2*Math.sin(t*4)),sign=flip?-1:1;
      poly(c,dark,x-9,top-2*sign,x+9,top-2*sign,x,top+9*sign);
      poly(c,marker,x-6,top,x+6,top,x,top+6*sign);
      if(sim.duo)caption(c,'P'+(p.seat+1),x,top-24*sign,21,marker);
      if(sim.duo||p.hp<p.stats.maxHp||p.shield>0){
        hpbar(c,Math.round(x-23),top-(flip?-5:10),46,5,p.hp/p.stats.maxHp,p.seat?'#55dcff':'#57e898');
        if(p.shield>0)hpbar(c,Math.round(x-23),top-(flip?-12:15),46,3,Math.min(1,p.shield/p.stats.maxHp),'#ffd863');
      }
    }
    bolt(c,b){
      c.save();c.translate(b.x,b.y-3);c.rotate(b.d);
      if(b.foe){
        const color={ice:'#a1efff',seed:'#d8ee5e',red:'#ff372c',fire:'#ff9a32',water:'#39beff',void:'#f568fa'}[b.kind]||'#ff6552';
        const r=b.r;
        if(!this.low)glow(c,0,0,r*2.65,color,.85);
        poly(c,color+'96',-r*3,0,-3,-r*.8,2,r*.8);
        oval(c,0,0,r+2,r+2,'#421531');
        oval(c,0,0,r,r,'#ff6259');
        oval(c,0,0,r*.8,r*.8,color);
        oval(c,0,0,r*.47,r*.47,'#fffdcf');
        oval(c,0,0,r*1.36,r*1.36,'#fff1cead',1);
      }else if(b.kind==='flame'){
        c.scale(.67,1);
        arcRibbon(c,26,85,-1.59,1.59,'#fc4318cc');
        arcRibbon(c,48,81,-1.56,1.56,'#ff9f10');
        arcRibbon(c,66,82,-1.45,1.45,'#fff398');
        arcRibbon(c,77,83,-1.2,1.2,'#fff');
        for(let i=0;i<18;i++){
          const f=(this.time*3+i*.21)%1;
          c.fillStyle=i%2?'#ffdd63':'#ff6f33';c.fillRect(8-f*126,Math.sin(i*11+f)*66,15*(1-f),4);
        }
      }else if(b.kind==='arrow'||b.kind==='knife'){
        const knife=b.kind==='knife';
        const color=knife?'#22ecff':b.skill?'#8fff58':'#dde983';
        if(!this.low)glow(c,9,0,20,color,.63);
        poly(c,color+'9e',-71,0,-4,-4,-4,4);
        if(knife){
          poly(c,'#2866cf',15,-4,-12,8,-12,-3);
          poly(c,'#b7ffff',17,-5,-8,5,-10,-4);
          c.fillStyle='#81faff';c.fillRect(-12,-7,3,15);
        }else{
          stroke(c,-18,0,7,0,'#a16020',5);
          stroke(c,-18,-1,9,-1,'#f6ff92',2);
          poly(c,'#fff9d6',17,0,2,-6,5,0,2,6);
          poly(c,color,-13,0,-22,-5,-20,0,-22,6);
        }
      }else{
        const color=b.kind==='fox'?'#ff8f2b':'#ba65ff';
        glow(c,0,0,31,color,.93);
        poly(c,color,-40,0,0,8,0,-8);oval(c,0,0,9,9,color);
        c.rotate(this.time*8);star(c,0,0,12,'#fff8ee');
      }
      c.restore();
    }
    effect(c,e){
      const u=e.age/e.duration,f=ease(u), inv=1-u;
      const r=e.r||46,color=e.color||'#ffd264';
      c.save();c.translate(e.x,e.y);
      switch(e.type){
        case 'rune':{
          const radius=[146,360,282,370,165,150][e.id];
          c.globalAlpha=inv;
          glow(c,0,0,65+110*f,color,.63);
          if(e.id!==2)c.scale(1,.68);
          const size=34+(radius-34)*f;
          oval(c,0,0,size,size,color,8*inv+1);
          oval(c,0,0,size*.87,size*.87,'#fffbe8',3*inv+1);
          for(let i=0;i<10;i++){
            c.rotate(tau/10);
            star(c,size,0,inv*9+1,'#ffffe5');
            if(!this.low)arcRibbon(c,size*.75,size*.91,u*.48,u*.48+.35,color,true);
          }
          break;
        }
        case 'perfect':{
          c.globalAlpha=Math.min(1,inv*3);
          caption(c,'Perfect!',0,e.y<204?60:-74-f*36,31,'#99fff2');
          c.globalAlpha=inv;
          for(let i=0;i<6;i++){
            c.rotate(tau/6);star(c,f*109,0,inv*12+2,'#99fff2');
          }
          break;
        }
        case 'elite':{
          c.globalAlpha=inv;
          glow(c,0,-25,110,color,.55);
          for(let i=0;i<5;i++){
            c.rotate(tau/5);
            arcRibbon(c,55+f*42,57+f*42,f,f+.93,color);
          }
          break;
        }
        case 'trail':
          c.globalAlpha=inv*.35;drawFrame(c,getFrame('player',e.id,0),0,20,e.facing===1,.58);break;
        case 'spawn':
          c.globalAlpha=inv;oval(c,0,12,r*2*f,r*f,color,4);glow(c,0,0,65,color,.66);
          for(let i=0;i<7;i++){
            c.fillStyle='#fff9be';
            c.fillRect(Math.sin(i*12)*r,15-f*66*Math.cos(i*3.8)**2,2,-13);
          }
          break;
        case 'down':{
          const frame=getFrame(e.boss?'boss':'foes',e.id);
          c.globalAlpha=inv*.89;
          drawFrame(c,frame,0,12-u*17,e.face===-1,inv*.89);
          if(e.boss)glow(c,0,0,204,'#ffbf34',inv);
          break;
        }
        case 'coin':{
          const y=-30-Math.sin(Math.PI*u)*32-u*12;
          c.globalAlpha=Math.min(1,inv*4);
          const w=3+Math.abs(Math.sin(u*10))*4;
          oval(c,11,y,w+1,9,'#703e1f');
          oval(c,11,y,w,8,'#ffd54a');oval(c,11,y,w*.52,5,'#c77817');
          c.fillStyle='#fffea1';c.fillRect(9,y-6,3,6);break;
        }
        case 'hit':{
          c.rotate(.4);
          const size=(e.crit?28:18)*inv;
          glow(c,0,0,size*1.45,color,.74);
          poly(c,'#fff7d4',0,-size,4,-3,size,0,3,4,0,size,-4,3,-size,0,-3,-3);
          break;
        }
        case 'heal':
          c.globalAlpha=inv;
          glow(c,0,0,55,'#76ff99',.73);c.fillStyle='#d2ffba';
          for(let i=0;i<4;i++){
            const x=i*18-28,y=-f*(49+i*6)+i%2*24;
            c.fillRect(x-6,y-2,12,4);c.fillRect(x-2,y-6,4,12);
          }break;
        case 'slash':{
          c.rotate(e.d);if(e.alt)c.scale(1,-1);
          const edge=(2*f-1)*e.arc;
          const start=Math.max(-e.arc,edge-2.8);
          c.globalAlpha=clamp(1.65-1.65*u,0,1);
          const length=r*(.76+.2*f);
          arcRibbon(c,length*.47,length,start,edge,color+'66',true);
          arcRibbon(c,length*.66,length*.98,start,edge,color,true);
          arcRibbon(c,length*.82,length,start,edge,'#fff5cb',true);
          arcRibbon(c,length*.96,length+.5,start,edge,'#fffdf4',true);
          arcRibbon(c,length*.63,length*.65,start-.16,edge-.16,'#fffac4');
          star(c,Math.cos(edge)*length*.88,Math.sin(edge)*length*.88,12*inv,'#fffbd4');break;
        }
        case 'cast':
          c.globalAlpha=inv;
          glow(c,0,0,e.slot===2?122:75,color,.42);
          for(let i=0;i<12;i++){
            c.rotate(tau/12);c.fillStyle=color;c.fillRect(38+35*f,-2,5+inv*22,3);
          }break;
        case 'wave':{
          const rad=r*(.27+.73*f);
          c.globalAlpha=Math.min(1,inv*1.8);
          if(e.kind==='thorns'||e.kind==='ice'||e.kind==='fire'||e.kind==='void'||e.kind==='water'){
            oval(c,0,6,rad,rad,color+'44');
            for(let i=0;i<13;i++){
              const b=tau*i/13;
              const x=Math.cos(b)*rad*.75,y=Math.sin(b)*rad*.75;
              const h=(45+Math.sin(i*8)*19)*Math.sin(Math.PI*u)**.55;
              poly(c,color,x-10,y,x+10,y,x+Math.cos(b)*11,y-h);
              poly(c,'#fffbc0',x,y,x+8,y,x+Math.cos(b)*11,y-h);
            }
          }else if(e.kind==='counter'){
            for(let i=0;i<9;i++){
              c.rotate(tau/9);
              arcRibbon(c,rad*.8,rad*.865,2*f,2*f+.45,'#85fff3b6');
              star(c,0,rad,7*inv+1,'#fffaad');
            }
          }else if(e.kind==='slam'||e.kind==='blast'){
            glow(c,0,0,rad*1.24,color,.5);
            for(let i=0;i<9;i++){
              c.rotate(tau/9);
              poly(c,color,0,rad*.42,6,rad*.67,0,rad*.89,-6,rad*.64);
              stroke(c,0,rad*.63,0,rad*.86,'#fff5a5',3);
            }
          }
          oval(c,0,3,rad,rad,color,inv*11+1);
          oval(c,0,3,rad*.96,rad*.96,'#fff9e7',inv*4+1);
          if(e.kind!=='magic'&&!this.low)oval(c,0,3,rad*.66,rad*.66,color+'b2',3);
          break;
        }
        case 'meteor':{
          const x=174*(1-u*u),y=-478*(1-u*u);
          oval(c,0,7,r,r,'#ffdb5248');oval(c,0,7,r,r,'#ffe575',2);
          c.translate(x,y);
          glow(c,0,0,99,'#ff6316',.91);
          poly(c,'#ff4623',-26,-15,61,-188,29,5);
          poly(c,'#ffb52d',-20,-5,35,-133,21,5);
          oval(c,0,0,25,25,'#ffd337');oval(c,-3,2,18,18,'#fffeed');
          break;
        }
        case 'rain':
          c.globalAlpha=clamp(inv*4,0,1);
          oval(c,0,0,r,r*.68,'#80ff714a');
          for(let i=0;i<15;i++){
            const h=Math.max(0,1-u*1.6+i*.017)*308;
            const x=Math.sin(i*25.8)*r*.82+h*.27,y=Math.sin(i*8.5)*r*.64-h;
            stroke(c,x,y,x+20,y-76,'#82ff62',4);stroke(c,x,y,x+10,y-38,'#fffda2',2);
            poly(c,'#fffbb9',x-5,y+6,x-3,y-9,x+6,y-6);
          }break;
        case 'pillar':{
          const w=Math.sin(u*Math.PI)**.58*r*.7;
          c.globalAlpha=inv;
          glow(c,0,0,r*1.9,color);
          c.fillStyle=color;c.fillRect(-w,-800,2*w,800);
          c.fillStyle='#fff8ff';c.fillRect(-w*.46,-800,w*.92,800);
          oval(c,0,0,r*1.75*f,r*f,'#f7affe',6);break;
        }
        case 'lightning':{
          const dx=e.to.x-e.x,dy=e.to.y-e.y;
          c.globalAlpha=inv;
          const steps=Math.max(5,Math.floor(Math.hypot(dx,dy)/17));
          c.beginPath();c.moveTo(0,0);
          for(let j=1;j<steps;j++){
            const v=j/steps,k=Math.floor(e.age*24)*87+e.seed;
            c.lineTo(v*dx+Math.cos(k+j*313)*17,v*dy+Math.sin(k-j*173)*14);
          }
          c.lineTo(dx,dy);c.lineJoin='bevel';c.lineWidth=e.thunder?10:7;c.strokeStyle=color;c.stroke();
          c.lineWidth=3;c.strokeStyle='#ffffff';c.stroke();
          star(c,dx,dy,17,'#fffed8');break;
        }
        case 'beam':case 'streak':{
          const dx=e.to.x-e.x,dy=e.to.y-e.y,w=e.type==='beam'?e.r:15;
          c.globalAlpha=inv;
          stroke(c,0,0,dx,dy,color+'6b',w*2.4*inv);
          stroke(c,0,0,dx,dy,color,w*1.75*inv);stroke(c,0,0,dx,dy,'#f8ffff',w*.85*inv);
          break;
        }
      }
      c.restore();
    }
    draw(sim,firstGoal,secondGoal){
      const c=this.c;
      const scale=this.canvas.width/1280;
      c.setTransform(scale,0,0,scale,0,0);
      c.imageSmoothingEnabled=true;
      c.save();
      if(this.shake>0){
        c.translate(rng(-this.shake,this.shake),rng(-this.shake,this.shake));
      }
      this.ground(c);
      const land=sim?.land||this.land,t=this.settings.motion?this.time:0;
      for(const o of land.rocks)floorAt(c,o,land,t,this.low);
      runeAt(c,land,t,sim,this.low);
      if(!sim){
        for(const o of land.rocks)coverAt(c,o,land,null,t,this.low);
        c.restore();return;
      }
      for(const p of sim.team){
        const target=p.seat?secondGoal:firstGoal;
        if(!target)continue;
        const tint=p.seat?'#72ddff':sim.duo?'#ffdf85':'#a7f4ee';
        if(p.goal===target&&p.route?.length>1){
          c.save();c.strokeStyle=tint+'c9';c.lineWidth=2.5;c.setLineDash([6,7]);
          c.lineDashOffset=-t*36;c.beginPath();c.moveTo(p.x,p.y+7);
          for(const q of p.route)c.lineTo(q.x,q.y);
          c.stroke();c.restore();
        }
        oval(c,target.x,target.y,17,7,tint+'ce',2);
        star(c,target.x,target.y,5,tint);
      }
      for(const d of sim.drops)this.pickup(c,d);
      for(const f of sim.fields)this.field(c,f);
      for(const w of sim.warnings)this.warning(c,w);
      for(const e of this.fx)if(['spawn','trail','down'].includes(e.type))this.effect(c,e);
      const list=sim.enemies.concat(sim.team,land.rocks).sort((a,b)=>a.y-b.y);
      if(sim.friend){
        const {x,y}=sim.friend;
        oval(c,x,y+15,22,6,'#0d0f2d7d');
        drawFrame(c,getFrame('fox'),x,y+12+Math.sin(this.time*10)*3,sim.player.facing===1);
      }
      for(const unit of list){
        if(unit.cover)coverAt(c,unit,land,sim,t,this.low);
        else if(unit.seat!==undefined)this.actor(c,sim,unit);
        else if(unit.hp>0)this.monster(c,unit);
      }
      for(const b of sim.bolts)this.bolt(c,b);
      for(const e of this.fx)if(!['spawn','trail','down'].includes(e.type))this.effect(c,e);
      for(const p of this.particles){
        const d=p.size*(1-p.age/p.life);
        c.fillStyle=p.color;c.fillRect(p.x,p.y,d,d*1.2);
      }
      for(const e of this.labels){
        c.globalAlpha=clamp((.72-e.age)*4,0,1);
        const f=ease(e.age/.72);
        caption(c,e.text,e.x+e.drift*e.age,e.y-45*f,e.size*(1+Math.max(0,1-e.age*7)*.3),e.color);
      }
      c.restore();
      if(this.viewWidth<1279){
        const rx=land.rune.x,ry=land.rune.y;
        if(!land.rune.left&&(rx<this.cameraLeft||rx>this.cameraLeft+this.viewWidth)){
          const side=rx<this.cameraLeft?-1:1;
          const x=side===-1?this.cameraLeft+33:this.cameraLeft+this.viewWidth-33;
          c.save();c.translate(x,ry);
          poly(c,'#101631',0,-18,18,0,0,18,-18,0);
          poly(c,land.spec.color,0,-16,16,0,0,16,-16,0);
          poly(c,'#101631',0,-13,13,0,0,13,-13,0);
          poly(c,land.spec.color,28*side,0,19*side,6,19*side,-6);
          c.translate(-8,-8);c.scale(16/24,16/24);c.fillStyle=land.spec.color;
          c.fill(glyphs.get(land.id),'evenodd');c.restore();
        }
        for(const m of sim.enemies){
          const left=m.x<this.cameraLeft, right=m.x>this.cameraLeft+this.viewWidth;
          if(!left&&!right)continue;
          const x=left?this.cameraLeft+17:this.cameraLeft+this.viewWidth-17;
          const r=left?-1:1;
          poly(c,'#070a18',x+r*11,m.y,x-r*10,m.y-14,x-r*10,m.y+14);
          poly(c,m.boss?'#ffda4a':'#ff7658',x+r*7,m.y,x-r*7,m.y-10,x-r*7,m.y+10);
        }
      }
      if(this.red>0){
        const v=c.createRadialGradient(640,360,200,640,360,700);
        v.addColorStop(0,'#ff261400');v.addColorStop(1,'#ff2614');
        c.globalAlpha=this.red;c.fillStyle=v;c.fillRect(0,0,1280,720);c.globalAlpha=1;
      }
      if(this.pulse>0&&this.settings.motion){
        c.globalAlpha=this.pulse*.5;c.fillStyle='#fff1bc';c.fillRect(0,0,1280,720);c.globalAlpha=1;
      }
      if(this.banner){
        const banner=this.banner;
        c.globalAlpha=clamp((1.13-banner.age)*3,0,1);
        caption(c,banner.text,(this.cameraLeft||0)+(this.viewWidth||1280)/2,133-11*banner.age,35,banner.color);
        c.globalAlpha=1;
      }
    }
  }
  DB.Renderer=Renderer;
})();
