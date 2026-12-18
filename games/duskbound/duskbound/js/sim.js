'use strict';
(() => {
  // All coordinates are in a 1280 x 720 logical arena. Physics is independent of
  // the display, input device, audio clock, sprite resolution and graphics quality.
  const {heroes,levels,enemies,clamp}=DB;
  const tau=Math.PI*2, dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const angle=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x);
  const spot=(a,d,r)=>({x:a.x+Math.cos(d)*r,y:a.y+Math.sin(d)*r});
  const point=a=>({x:a.x,y:a.y});
  const bounds={x:78,y:136,right:1202,bottom:598};
  const confine=(a,pad=0)=>{
    a.x=clamp(a.x,bounds.x+pad,bounds.right-pad);
    a.y=clamp(a.y,bounds.y+pad,bounds.bottom-pad);
    return a;
  };
  const nearest=(from,pool,range=Infinity,except=null)=>{
    let near,d=range;
    for(const other of pool){
      if(other.hp<=0 || except?.has(other)) continue;
      const space=dist(from,other)-other.r;
      if(space<=d){near=other;d=space}
    }
    return near;
  };
  DB.bounds=bounds;
  class Battle {
    constructor(run,mastery,emit){
      this.run={...run};
      this.stage=run.level;
      this.land=DB.land.create(DB.land.idFor(run));
      this.difficulty=DB.difficulties[run.difficulty];
      this.boost=run.boons;
      this.duo=DB.hasPartner(run);
      this.team=[];this.active=0;
      this.clock=0;this.outcome='';this.saveTime=0;
      this.emit=emit||(()=>{});
      this.enemyId=0;this.enemies=[];this.boss=null;this.bolts=[];
      this.fields=[];this.warnings=[];this.drops=[];this.delayed=[];
      DB.eachMember(run,(id,key,i)=>{
        const stats=DB.stats(run,mastery,id);
        this.team.push({
          id,stats,seat:i,revive:0,
          x:run.wave===2?402:this.duo?(i===0?561:719):640,
          y:this.duo&&run.wave===2?(i===0?283:457):370, r:16,
          hp:clamp(run[key],1,stats.maxHp),facing:1,aim:0,direction:0,attack:0,
          attacks:0,swing:0,casting:0,dash:0,move:0,walking:false,inv:0,hit:0,
          shield:0,guard:0,slow:0,fury:0,cloak:0,blink:0,cool:[0,0,0,0],trail:0,solar:1.5
        });
      });
      this.friend=this.boost[4]?{x:this.player.x-60,y:380,attack:.5}:null;
      this.initialKills=run.kills;
      this.formation=0;this.nextPack=0;this.hazardTime=7.3;this.spawnCount=0;
      this.packs=DB.waves[run.level][run.wave]||[];
      this.total=run.wave===2?1:this.packs.flat().length;
      if(run.mode==='rift')DB.rift.start(this);
      else if(run.wave===2) this.summonBoss();
      else this.pack();
    }
    // Attacks, projectiles, damage over time and delayed casts retain the
    // original caster. The default input and public player always refer to P1.
    get player(){return this.team[this.active]}
    get idx(){return this.player.id}
    get hero(){return heroes[this.idx]}
    get stats(){return this.player.stats}
    as(seat,fn){
      const old=this.active;this.active=seat;
      try{return fn(this.player)}finally{this.active=old}
    }
    forLiving(fn){
      for(const p of this.team)if(p.hp>0)this.as(p.seat,fn);
    }
    target(from){
      return this.duo?(nearest(from,this.team)?.seat??0):0;
    }
    has(i){return this.run.items.includes(i)}
    forged(i){return DB.isForged(this.run,i)}
    event(type,where,info={}){
      this.emit({type,seat:this.active,x:where.x,y:where.y,...info});
    }
    later(seconds,fn){this.delayed.push({time:this.clock+seconds,fn,seat:this.active})}
    random(){return DB.roll(this.run)}
    spawn(id,x,y){
      const row=enemies[id];
      const health=Math.round(row.hp*(1+.15*this.stage)*this.difficulty.hp*(this.duo?1.64:1));
      const m={
        ...row,uid:++this.enemyId,x,y,hp:health,max:health,
        speed:row.speed*this.difficulty.speed, dmg:row.dmg*(1+.09*this.stage),
        hit:0,face:x>this.player.x?1:-1,walk:0,moving:false,stun:0,slow:0,stop:0,wind:0,
        pushX:0,pushY:0,dash:0,spawn:.33,cool:.45+this.random()*.7,swing:0,
        offset:this.random()*tau, burn:0
      };
      DB.land.resolve(this.land,m,DB.land.footprint(m));
      this.enemies.push(m);this.event('spawn',m,{color:levels[this.stage].tint,r:m.r});
      this.spawnCount++;
      return m;
    }
    promote(m,kind){
      m.elite=kind;m.special=1.34;
      m.max=m.hp=Math.ceil(m.max*(this.rush?2.6:1.82));
      m.r+=4;m.w*=1.24;
      DB.land.resolve(this.land,m,DB.land.footprint(m));
      m.color={fire:'#ff9551',ice:'#8ceeff',void:'#e394ff'}[kind];
      if(!this.rush)m.gold+=20;
      this.event('elite',m,{color:m.color,kind});
    }
    eliteAttack(m,p){
      m.wind=.8;m.special=4.3;m.cool=Math.max(1.2,m.cool);
      if(m.elite==='void'){
        this.beam(m,angle(m,p),.88,'void',22);
      }else if(m.elite==='fire'){
        this.danger(p,90,.88,m.dmg,'fire',m);
        this.later(.69,()=>{
          if(m.hp>0&&!m.stun)this.fan(m,6,tau/6,186,m.dmg*.74,'fire');
        });
      }else{
        this.danger(p,84,.87,m.dmg,'ice',m);
        this.danger(confine(spot(p,p.direction,130)),76,1.24,m.dmg*.82,'ice',m);
      }
    }
    summonBoss(){
      const [max,speed,dmg,r,w]=DB.bossStats[this.stage];
      const hp=Math.round(max*this.difficulty.hp*(this.duo?1.85:1)*(1+Math.max(0,this.run.items.length-2)*.05));
      const m=this.spawn(0,899,354);
      Object.assign(m,{boss:true,id:this.stage,name:levels[this.stage].boss,
        r,w,max:hp,hp,dmg,speed:speed*this.difficulty.speed,gold:45+this.stage*10,
        attack:'boss',phase:0,pattern:0,special:1.85,cool:1.15,spawn:.45});
      DB.land.resolve(this.land,m,DB.land.footprint(m));
      this.boss=m;
    }
    pack(){
      const group=this.packs[this.formation];
      if(!group)return;
      const p=this.player;
      const open=this.formation===0&&this.stage===0&&!this.run.wave;
      const start=this.random()*tau;
      for(let k=0;k<group.length;k++){
        const d=start+(k/group.length)*tau;
        let x=640+Math.cos(d)*(open?271:524),y=365+Math.sin(d)*(open?159:209);
        if(Math.hypot(p.x-x,p.y-y)<181){x=1280-x;y=734-y}
        if(this.duo&&this.team.some(p=>p.hp>0&&dist(p,{x,y})<135)){
          // Find an unoccupied edge, even when players split up.
          for(let attempt=1;attempt<=8;attempt++){
            const a=d+attempt*tau/8;
            x=640+Math.cos(a)*520;y=365+Math.sin(a)*212;
            if(this.team.every(p=>p.hp<=0||dist(p,{x,y})>=135))break;
          }
        }
        const mob=this.spawn(group[k],x,y);
        if(this.stage>0&&this.run.wave===1&&this.formation===this.packs.length-1&&k===0){
          this.promote(mob,['','ice','fire','ice','void'][this.stage]);
        }
      }
      this.formation++;this.nextPack=6.5;
    }
    heal(n){
      const p=this.player;
      if(p.hp<=0)return;
      n=Math.min(this.stats.maxHp-p.hp,n);
      if(n<=0)return;
      p.hp+=n;
      if(n>=2) this.event('heal',p,{n:Math.round(n)});
    }
    hurt(value,type){
      const p=this.player;
      if(this.outcome||p.hp<=0)return false;
      // Only a real hit during the movement part of the dash counts. A
      // multi-hit beam or a fan of projectiles grants a single counter.
      if(p.dash>0&&p.canCounter){
        p.canCounter=false;
        this.run.dodges=(this.run.dodges||0)+1;
        for(let i=0;i<3;i++)p.cool[i]=Math.max(0,p.cool[i]-2);
        if(this.rush)this.rush.score+=150;
        this.event('perfect',p,{color:this.hero.color});
        this.later(p.dash,()=>{
          if(p.hp>0){
            this.waveFx('counter',p,159,'#79fbec',.38);
            this.area(p,159,40,135,{color:'#79fbec',stun:.35,flat:true});
          }
        });
      }
      if(p.dash>0||p.inv>0||p.cloak>0||p.blink>0)return false;
      let n=Math.max(1,Math.round(value*this.difficulty.dmg*(1-this.stats.armor)*(p.fury>0?.5:1)));
      if(p.shield>0){
        const take=Math.min(p.shield,n);
        p.shield-=take;n-=take;
        this.event('block',p,{n:take});
      }
      p.inv=.43;
      if(n<=0)return false;
      if(type==='ice')p.slow=1.7;
      p.hp=Math.max(0,p.hp-n);
      p.hit=.14;
      this.event('hurt',p,{n});
      if(p.hp<=0){
        const charge=this.active===0?'revived':'revived2';
        if(this.has(9)&&!this.run[charge]){
          this.run[charge]=true;p.inv=2;
          p.hp=Math.ceil(this.stats.maxHp*(this.forged(9)?.8:.5));
          this.event('revive',p);
        }else{
          p.shield=0;p.revive=0;
          if(this.team.every(q=>q.hp<=0)){
            this.outcome='defeat';this.event('death',p);
          }else this.event('fallen',p);
        }
      }
      return true;
    }
    hit(m,base,force=0,from=this.player,opts={}){
      if(m.hp<=0||this.outcome||m.boss&&m.shifting>0) return;
      const crit=!opts.flat && this.random()<this.stats.crit;
      const n=Math.max(1,Math.round(base*this.stats.multiplier*(crit?2:1)*(opts.basic&&this.player.cloak>0?2:1)));
      const actual=Math.min(n,m.hp);
      this.run.damage+=actual;
      m.hp-=actual;m.hit=.085;
      if(this.has(3))this.heal(actual*(this.forged(3)?.06:.04));
      if(this.has(10)||opts.ice)m.slow=Math.max(m.slow,this.forged(10)?3:2);
      if(opts.stun&&!m.boss)m.stun=Math.max(m.stun,opts.stun);
      if(!m.boss&&force>0){
        const d=angle(from,m);
        m.pushX+=Math.cos(d)*force;m.pushY+=Math.sin(d)*force;
      }
      this.event('hit',m,{n,crit,color:opts.color||this.hero.color,r:m.r,tiny:opts.tiny});
      if(m.hp>0)return;
      this.run.kills++;
      this.run.gold+=m.gold;
      if(this.rush)DB.rift.onKill(this,m);
      this.event('down',m,{gold:m.gold,boss:m.boss,id:m.id,w:m.w,face:m.face,elite:m.elite});
      if(!m.boss && (this.run.kills-this.initialKills)%6===0 && this.drops.length<3) {
        this.drops.push({...point(m),life:12});
        this.event('drop',m);
      }
      if(m.boss){
        this.outcome='victory';
        this.enemies.forEach(e=>{if(!e.boss&&e.hp>0){e.hp=0;this.event('down',e,{id:e.id,w:e.w,face:e.face,gold:0})}});
      }
    }
    area(center,r,damage,force=0,opts={}){
      for(const m of this.enemies) if(m.hp>0&&dist(center,m)<=r+m.r){
        this.hit(m,damage,force,center,opts);
      }
    }
    shot(from,d,speed,damage,kind,extra={}){
      const b={...point(from),seat:this.active,d,speed,damage,kind,life:3.7,r:8,foe:false,...extra};
      this.bolts.push(b);return b;
    }
    field(kind,at,r,duration,damage,step=.5){
      this.fields.push({seat:this.active,kind,...point(at),r,duration,life:duration,damage,step,tick:0});
    }
    waveFx(kind,at,r,color,duration=.42){
      this.event('wave',at,{kind,r,color,duration});
    }
    basic(target,bonus=false){
      const p=this.player,h=this.hero,d=angle(p,target);
      p.aim=d;p.swing=.25;
      if(!bonus)p.attacks++;
      p.facing=target.x>=p.x?1:-1;
      const dmg=h.power*(bonus?.86:1);
      if(this.idx===1 || this.idx===2) {
        const magic=this.idx===2;
        this.shot(p,d,magic?556:803,dmg,magic?'star':'arrow',{target,homing:true,r:magic?10:6,blast:magic?58:0});
        this.event('loose',p,{magic});
      } else{
        const sweep=this.idx===3?1.95:1.43;
        this.event('slash',p,{d,r:h.reach+7,arc:sweep,color:h.color,alt:(p.attacks%2)===1});
        for(const m of this.enemies) {
          const space=dist(p,m);
          if(space<=h.reach+m.r && (space<51||Math.cos(angle(p,m)-d)>Math.cos(sweep))){
            this.hit(m,dmg,45,p,{basic:true});
          }
        }
      }
      if(!bonus&&this.has(8)&&p.attacks%3===0)this.chain(p,this.forged(8)?6:4,this.forged(8)?52:37,'#80d4ff');
      if(!bonus&&this.boost[5]&&p.attacks%4===0)this.later(.12,()=>{
        const other=nearest(p,this.enemies,h.reach+25);
        if(other)this.basic(other,true);
      });
    }
    chain(from,count,damage,color){
      const struck=new Set();
      let origin=from;
      for(let i=0;i<count;i++){
        const m=nearest(origin,this.enemies,i?290:650,struck);if(!m)break;
        this.event('lightning',origin,{to:point(m),color});
        this.hit(m,damage,33,origin,{color});
        struck.add(m);origin=m;
      }
    }
    // Active abilities target the nearest enemy. Aim is recalculated between
    // strikes so a multi-hit skill can jump to a new target after a kill.
    cast(slot,input={},seat=0){
      if(!this.team[seat]||this.team[seat].hp<=0)return false;
      return this.as(seat,()=>this.useSkill(slot,input));
    }
    useSkill(slot,input){
      const p=this.player;
      if(slot<0||slot>3||this.outcome||p.cool[slot]>.001||p.blink>0||p.dash>0) return false;
      const target=nearest(p,this.enemies);
      // Self-cast defenses also work in the brief gaps between packs.
      const selfCast=slot===1&&(this.idx===0||this.idx===3||this.idx===4);
      if(!target&&slot!==3&&!selfCast)return false;
      const d=target?angle(p,target):p.aim;
      if(slot===3){
        const x=input.x||0,y=input.y||0;
        p.dashDir=x||y?Math.atan2(y,x):input.point?angle(p,input.point):p.direction;
        p.goal=null;p.route=null;
        p.canCounter=p.inv===0&&p.cloak===0&&p.blink===0;
        p.dash=.205;p.inv=Math.max(p.inv,.32);p.trail=0;
        p.facing=Math.cos(p.dashDir)>=0?1:-1;
        this.event('dash',p,{d:p.dashDir,color:this.hero.color});
      }else{
        p.facing=Math.cos(d)>=0?1:-1;p.aim=d;
        p.casting=.28;
        this.event('cast',p,{id:this.idx,slot,color:this.hero.color});
        const rank=this.boost[slot];
        if(slot===0)this.strike(p,target,d,rank);
        else if(slot===1)this.guard(p,target,rank);
        else this.ultimate(p,rank);
      }
      p.cool[slot]=this.stats.cooldown[slot];
      if(this.outcome)this.end();
      return true;
    }
    strike(p,target,d,rank){
      const color=this.hero.color;
      switch(this.idx){
        case 0:
          this.event('slash',p,{d,r:164,arc:1.93,color,flame:true});
          this.area(p,145,36+14*rank,160);
          this.shot(p,d,537,58+23*rank,'flame',{pierce:new Set(),r:74,life:.69+.16*rank});
          break;
        case 1:
          for(let i=-3-rank;i<=3+rank;i++){
            this.shot(p,d+i*.151,727,30,'arrow',{pierce:new Set(),r:11,life:1.32,skill:true});
          }
          break;
        case 2:
          for(let i=0;i<5+2*rank;i++){
            this.later(i*.075,()=>{
              const t=nearest(p,this.enemies);if(!t)return;
              this.shot(p,angle(p,t)+(i%2?1:-1)*1.24,566,26,'star',
                {homing:true,target:t,blast:74,skill:true,turn:6,r:11});
            });
          }
          break;
        case 3:{
          const r=190+rank*22;
          this.waveFx('slam',p,r,color,.52);
          this.area(p,r,95+38*rank,173,{stun:1.5});
          break;
        }
        case 4:
          for(let i=0;i<2+rank;i++){
            this.later(i*.14,()=>{
              const target=nearest(p,this.enemies);if(!target)return;
              const face=angle(p,target);
              for(const off of [-.08,.08]){
                this.shot(p,face+off,868,26,'knife',{pierce:new Set(),r:14,ice:true,life:.8});
              }
            });
          }
          break;
      }
    }
    guard(p,target,rank){
      const color=this.hero.color;
      switch(this.idx){
        case 0:
          p.guard=5;p.shield=Math.round(this.stats.maxHp*(.28+rank*.112));
          this.waveFx('guard',p,154,'#ffcf54');
          this.area(p,154,48+20*rank,475,{stun:.5});
          break;
        case 1:
          this.field('thorns',target,154+rank*31,4.3,12,.5);
          this.heal(this.stats.maxHp*(.15+rank*.06));
          break;
        case 2:
          this.field('vortex',target,186+rank*45,4,13,.44);break;
        case 3:
          p.fury=5+rank;
          this.waveFx('roar',p,190,color,.55);this.area(p,190,35,250);
          this.heal(this.stats.maxHp*(.2+rank*.08));break;
        case 4:
          p.cloak=3+rank;
          this.waveFx('mist',p,141,color,.56);this.area(p,141,35,60);break;
      }
    }
    ultimate(p,rank){
      const color=this.hero.color;
      switch(this.idx){
        case 0:
          for(let i=0;i<3+rank;i++)this.later(i*.48,()=>{
            const t=nearest(p,this.enemies);if(!t)return;
            const at=point(t);
            this.event('meteor',at,{color,r:143});
            this.later(.45,()=>{
              this.waveFx('blast',at,143,'#ff882b',.48);
              this.area(at,143,96,160,{stun:.45});
            });
          });
          break;
        case 1:
          for(let i=0;i<10+rank*2;i++)this.later(i*.5,()=>{
            const t=nearest(p,this.enemies);if(!t)return;
            const at=point(t);
            this.event('rain',at,{r:158});
            this.later(.26,()=>this.area(at,158,32,0,{tiny:true}));
          });break;
        case 2:
          for(let i=0;i<2+rank;i++)this.later(i*.67,()=>{
            for(const m of this.enemies)if(m.hp>0){
              this.event('pillar',m,{color,r:m.r+30});
              this.hit(m,115,45,p,{stun:.7});
            }
          });break;
        case 3:
          for(let i=0;i<6+2*rank;i++)this.later(i*.42,()=>{
            const t=nearest(p,this.enemies);if(!t)return;
            this.event('lightning',{x:t.x+30,y:-80},{to:point(t),color:'#fff889',thunder:true});
            this.hit(t,32,55,p,{stun:.35});
            this.chain(t,3,24,'#ffde77');
          });break;
        case 4:{
          const n=8+3*rank;
          p.blink=n*.137;p.inv=p.blink+.3;
          for(let i=0;i<n;i++)this.later(i*.137,()=>{
            const target=nearest(p,this.enemies);if(!target)return;
            const start=point(p);
            const end=DB.land.resolve(this.land,confine(spot(target,angle(p,target),target.r+35)),p.r);
            p.goal=null;p.route=null;
            this.event('streak',start,{to:end,color});
            p.x=end.x;p.y=end.y;p.aim=angle(p,target);p.facing=p.x>target.x?-1:1;p.swing=.12;
            this.event('slash',p,{d:p.aim,r:124,arc:1.8,color,alt:i%2});
            this.area(target,115,32,20);
          });
          break;
        }
      }
    }
    stepPlayer(dt,input){
      const p=this.player;
      for(const k of ['attack','inv','guard','fury','cloak','blink','slow','hit','casting','swing']){
        if(p[k]>0)p[k]=Math.max(0,p[k]-dt);
      }
      if(p.guard===0)p.shield=0;
      for(let i=0;i<4;i++)p.cool[i]=Math.max(0,p.cool[i]-dt);
      let dx=input.x||0,dy=input.y||0,remaining=Infinity;
      if(!dx&&!dy&&input.point&&p.dash<=0&&p.blink<=0&&dist(p,input.point)>6){
        const target=DB.land.waypoint(this.land,p,input.point);
        dx=target.x-p.x;dy=target.y-p.y;remaining=Math.hypot(dx,dy);
      }else{p.goal=null;p.route=null}
      p.walking=!!(dx||dy);
      if(p.walking)p.direction=Math.atan2(dy,dx);
      if(p.dash>0){
        const delta=Math.min(p.dash,dt)*917;
        p.x+=Math.cos(p.dashDir)*delta;p.y+=Math.sin(p.dashDir)*delta;
        p.dash=Math.max(0,p.dash-dt);confine(p);
        if(!p.dash)DB.land.resolve(this.land,p,p.r,p.dashDir);
        p.trail-=dt;
        if(p.trail<=0){
          this.event('trail',p,{id:this.idx,facing:p.facing,color:this.hero.color});p.trail=.04;
          if(this.boost[3])this.field('burn',p,45,1.7,9,.38);
        }
      }else if(p.blink===0){
        if(p.walking){
          const velocity=this.stats.speed*(p.slow>0?.66:1)*(p.cloak>0?1.35:1);
          p.move+=dt*velocity*.057;
          const step=Math.min(dt*velocity,remaining);
          p.x+=Math.cos(p.direction)*step;p.y+=Math.sin(p.direction)*step;
          if(Math.abs(dx)>.05&&p.swing===0&&p.casting===0)p.facing=dx>0?1:-1;
          confine(p);
          DB.land.resolve(this.land,p,p.r);
        }
        if(p.attack<=0){
          const m=nearest(p,this.enemies,this.hero.reach);
          if(m){this.basic(m);p.attack=this.stats.attack}
        }
      }
      if(this.has(11)&&(p.solar-=dt)<=0){
        const hot=this.forged(11), radius=hot?238:203;
        p.solar=hot?2:3;
        this.waveFx('blast',p,radius,'#ff9441');
        this.area(p,radius,hot?75:53,35,{color:'#ffbd42'});
      }
      if(this.friend&&this.active===(this.team[0].hp>0?0:1)){
        const f=this.friend;
        f.x+=dt*6*(p.x-46*p.facing-f.x);
        f.y+=dt*6*(p.y+18-f.y);confine(f);
        if((f.attack-=dt)<=0){
          const t=nearest(f,this.enemies,525);
          if(t){
            this.shot(f,angle(f,t),515,25,'fox',{target:t,homing:true,r:8,blast:47});
            this.event('loose',f,{magic:true});f.attack=1.22;
          }
        }
      }
      for(const item of this.drops) {
        if(item.life<=0||dist(p,item)>=66)continue;
        if(item.kind==='hourglass'){
          item.life=0;
          // The hourglass is a shared reward even when just one hero touches it.
          this.forLiving(q=>{q.cool[2]=0});
          this.event('recharge',p);
        }else if(p.hp<this.stats.maxHp){
          item.life=0;this.heal(Math.ceil(this.stats.maxHp*.16));
        }
      }
    }
    rescue(dt){
      const fallen=this.team.find(a=>a.hp<=0);
      if(!fallen)return;
      const ally=this.team[1-fallen.seat];
      if(ally.hp<=0)return;
      fallen.revive=clamp(fallen.revive+(dist(fallen,ally)<=81?dt/1.5:-dt*.4),0,1);
      if(fallen.revive>=1){
        fallen.hp=Math.ceil(fallen.stats.maxHp*.42);fallen.inv=1.75;fallen.revive=0;
        this.event('rescued',fallen,{name:heroes[fallen.id].name});
      }
    }
    // Enemy attacks always advertise a target or visibly wind up before impact.
    warn(kind,where,r,delay,hit,extra={}){
      const zone={...point(where),seat:this.active,kind,r,delay,left:delay,hit,...extra};
      this.warnings.push(zone);
      if(delay>.64 && kind!=='spawn')this.event('warning',where,{kind});
      return zone;
    }
    danger(where,r,delay,dmg,kind='thorns',source){
      const at=point(where);
      this.warn(kind,at,r,delay,()=>{
        const color={ice:'#8ee6ff',fire:'#ff6733',void:'#de74ff',water:'#57cfff',thorns:'#c2f557',slam:'#ffae5b'}[kind];
        this.waveFx(kind,at,r,color,.42);
        this.forLiving(q=>{if(dist(at,q)<r+7)this.hurt(dmg,kind)});
      },{source});
    }
    enemyShot(from,d,speed,dmg,kind='red',r=10){
      this.shot(from,d,speed*this.difficulty.speed,dmg,kind,{foe:true,r,life:6});
    }
    fan(m,count,spread,speed,dmg,kind='red',base=angle(m,this.player)){
      for(let i=0;i<count;i++){
        const offset=(i-(count-1)/2)*spread;
        this.enemyShot(m,base+offset,speed,dmg,kind);
      }
      this.event('shoot',m,{kind});
    }
    charge(m,length,delay,speed,kind='rush'){
      const d=angle(m,this.player), end=confine(spot(m,d,length),m.boss?26:0);
      const r=m.boss?m.r+11:m.r+3;
      const obstruction=DB.land.blocked(this.land,m,end,DB.land.footprint(m));
      if(obstruction){end.x=obstruction.x;end.y=obstruction.y}
      m.wind=delay+.01;
      const start=point(m);
      this.warn(kind,m,r,delay,()=>{
        if(m.stun>0)return;
        // A strong knockback cancels the rush. A glancing hit can shift
        // the launch point slightly, so sweep again before committing.
        if(dist(start,m)>18)return;
        const hit=DB.land.blocked(this.land,m,end,DB.land.footprint(m));
        m.dash=Math.max(.001,dist(m,hit||end)/speed);m.dashDir=angle(m,end);
        m.crash=hit||obstruction;
        m.dashSpeed=speed;m.dashDuration=m.dash;m.dashHit=0;m.kind=kind;
        m.swing=.24;
        this.event('lunge',m,{kind});
      },{source:m,end,d});
    }
    hitLine(start,end,r,dmg,kind){
      const dx=end.x-start.x,dy=end.y-start.y;
      this.forLiving(p=>{
      const t=clamp(((p.x-start.x)*dx+(p.y-start.y)*dy)/(dx*dx+dy*dy||1),0,1);
      if(Math.hypot(p.x-start.x-t*dx,p.y-start.y-t*dy)<r+8)this.hurt(dmg,kind);
      });
    }
    beam(m,d,delay,kind='void',r=29){
      const start=point(m),end=spot(m,d,1290);
      this.warn('beam',start,r,delay,()=>{
        this.event('beam',start,{to:end,r,color:kind==='ice'?'#91eaff':'#e894ff'});
        this.hitLine(start,end,r,m.dmg,kind);
      },{end,d,source:m,element:kind});
    }
    enemyAttack(m,d,range){
      const p=this.player,attack=m.attack;
      if(attack==='leap'||attack==='lunge'||attack==='charge'){
        const leap=attack==='leap';
        const reach=leap?129:attack==='charge'?274:190;
        if(range>reach)return;
        m.cool=leap?2.1:attack==='charge'?2.55:1.92;
        this.charge(m,Math.min(reach+50,range+(leap?10:66)),leap?.48:.46,leap?347:529,leap?'hop':'rush');
      } else if(attack==='spore'||attack==='bolt'||attack==='eye'){
        if(range>449)return;
        m.wind=.56;m.cool=attack==='eye'?2.9:attack==='bolt'?2.55:3;
        const at=point(p);
        if(attack==='spore')this.danger(at,72,.95,m.dmg,'thorns',m);
        else this.later(.45,()=>{
          if(m.hp<=0||m.stun>0)return;
          m.swing=.2;
          if(attack==='bolt')this.fan(m,2,.21,235,m.dmg,'water',angle(m,at));
          else this.fan(m,5,.236,210,m.dmg,'void',angle(m,at));
        });
      } else if(attack==='slam' || attack==='swipe'||attack==='boss'){
        const reach=m.boss?95:attack==='slam'?87:56;
        if(range>reach)return;
        const wind=m.boss?.55:attack==='slam'?.67:.37;
        m.cool=m.boss?1.73:attack==='slam'?2.2:1.32;
        m.wind=wind+.25;
        if(attack==='slam'||(m.boss&&m.id===0)){
          this.danger(m,m.boss?132:114,wind,m.dmg,'slam',m);
        }else {
          const origin=point(m);
          this.warn('swipe',origin,reach+32,wind,()=>{
            if(m.stun>0)return;
            m.swing=.25;
            this.event('slash',origin,{d,r:reach+32,arc:1.6,color:'#ff655b',enemy:true});
            this.forLiving(q=>{
              if(dist(origin,q)<=reach+39&&(dist(origin,q)<34||Math.cos(angle(origin,q)-d)>-.08))this.hurt(m.dmg);
            });
          },{source:m,d});
        }
      }
    }
    phaseChange(m){
      m.phase=1;m.special=.6;m.wind=.9;m.shifting=.88;
      this.waveFx('roar',m,202,'#ff697a',.72);
      const group=DB.bossStats[m.id][5];
      for(let j=0;j<group.length;j++){
        const at=DB.land.resolve(this.land,confine(spot(m,j*tau/group.length+.5,210)),22);
        this.warn('spawn',at,37,.9,()=>this.spawn(group[j],at.x,at.y),{source:m});
      }
      this.event('enrage',m);
    }
    pattern(m){
      const p=this.player, dir=angle(m,p), angry=m.phase, damage=m.dmg;
      const move=m.pattern++%3;
      if(angry===2)this.danger(p,112,1.29,damage,'ice',m);
      m.wind=.85;
      m.cool=Math.max(m.cool,1.25);
      m.special=(m.id===4?(angry===2?2.86:3.35):3.75)-(angry?.61:0);
      const pulse=(n,kind,speed,offset=0,delay=.61)=>{
        this.later(delay,()=>{
          if(m.hp<=0)return;
          this.fan(m,n,tau/n,speed,damage*.72,kind,dir+offset);
        });
      };
      const rain=(n,type)=>{
        for(let i=0;i<n;i++)this.later(i*.28,()=>{
          if(m.hp<=0)return;
          const at=i%3===0?p:confine(spot(p,this.random()*tau,76+this.random()*100));
          this.danger(at,86,.86,damage,type,m);
        });
      };
      switch(m.id){
        case 0:
          if(move===0){
            this.danger(p,95,1.05,damage,'thorns',m);
            for(let i=0;i<4+angry;i++){
              const at=spot(p,i*tau/(4+angry)+dir,156);
              this.danger(at,68,1.42,damage*.87,'thorns',m);
            }
          }else if(move===1)pulse(10+angry*3,'seed',181);
          else rain(4+angry,'thorns');
          break;
        case 1:
          if(move===0){
            pulse(12+angry*3,'water',178);
            pulse(12+angry*3,'water',178,.23,1.18);
          }else if(move===1)this.tide(m);
          else{
            this.danger(p,118,.86,damage,'water',m);
            for(let i=-1;i<=1;i++)this.later(.6+.29*(i+1),()=>this.fan(m,4,.27,255,damage*.8,'water',dir+i*.21));
          }
          break;
        case 2:
          if(move===0 || move===2){
            this.charge(m,845,.86,793);
            if(move===2)this.later(1.99,()=>{if(m.hp>0)this.charge(m,755,.72,861)});
          }else rain(6+angry*2,'fire');
          break;
        case 3:
          if(move===0){
            for(let i=-1;i<=1;i++)this.beam(m,dir+i*.32,.99,'ice',26);
          }else if(move===1){
            for(let i=0;i<5;i++)pulse(5+angry*2,'ice',209,.22*i,.49+i*.35);
          }else rain(6+angry,'ice');
          break;
        case 4:
          if(move===0){
            const beams=5+angry*2;
            for(let i=0;i<beams;i++)this.beam(m,dir+tau*i/beams,1.03,'void',22);
            if(angry)this.later(1.19,()=>{for(let i=0;i<beams;i++)this.beam(m,dir+tau*(i+.5)/beams,.94,'void',22)});
          }else if(move===1){
            rain(5,'void');pulse(12,'void',182,.07,1.36);
          }else{
            this.tide(m);
            if(angry)this.later(1.1,()=>this.danger(p,114,.97,damage,'fire',m));
          }
          break;
      }
    }
    tide(m){
      // Broken curtains leave a two-orb gap. The second curtain reverses direction.
      const left=this.player.x>640;
      for(let wave=0;wave<2;wave++)this.later(.25+wave*1.66,()=>{
        if(m.hp<=0)return;
        const dir=(wave? !left:left)?0:Math.PI;
        const gap=1+Math.floor(this.random()*7);
        for(let j=0;j<10;j++)if(j!==gap&&j!==gap+1){
          const from={x:dir===0?54:1226,y:143+j*50};
          this.event('spawn',from,{color:'#70e1ff',r:17});
          this.later(.44,()=>this.enemyShot(from,dir,244,m.dmg*.77,m.id===4?'void':'water',14));
        }
      });
    }
    terrain(){
      const s=this.stage;
      if(!s || this.run.wave!==1)return;
      if(this.clock<this.hazardTime)return;
      this.hazardTime=this.clock+6.7;
      const living=this.team.filter(q=>q.hp>0);
      if(!living.length)return;
      const at=point(living[this.duo?Math.floor(this.random()*living.length):0]);
      this.danger(at,82,1.21,10+3*s,['thorns','water','fire','ice','void'][s]);
      if(s>=3)this.danger(spot(at,this.random()*tau,136),69,1.48,10+3*s,s===3?'ice':'void');
    }
    stepEnemies(dt){
      for(const m of this.enemies){
        if(m.hp<=0)continue;
        this.active=this.target(m);
        const p=this.player;
        for(const k of ['spawn','hit','stun','slow','stop','wind','cool','swing'])if(m[k]>0)m[k]=Math.max(0,m[k]-dt);
        m.moving=false;
        if(m.shifting>0)m.shifting=Math.max(0,m.shifting-dt);
        if(m.spawn>0)continue;
        if(m.dash>0){
          const step=Math.min(m.dash,dt)*m.dashSpeed;
          m.dash=Math.max(0,m.dash-dt);
          m.x+=Math.cos(m.dashDir)*step;m.y+=Math.sin(m.dashDir)*step;
          this.forLiving(q=>{
            const flag=1<<q.seat;
            if(!(m.dashHit&flag)&&dist(m,q)<m.r+q.r+6){
              this.hurt(m.dmg);m.dashHit|=flag;
            }
          });
          if(m.boss&&m.id===2)this.event('scorch',m);
          if(m.dash===0){
            m.wind=m.crash?.67:.28;
            if(m.crash){
              DB.land.contact(this,m.crash.rock,m,true);
              m.crash=null;
            }
            if(m.boss)this.waveFx('slam',m,86,'#ff9958');
          }
          confine(m,m.boss?26:0);continue;
        }
        if(!m.boss){
          m.x+=m.pushX*dt;m.y+=m.pushY*dt;
          m.pushX*=.84;m.pushY*=.84;
          confine(m);
        }
        if(m.stun>0||m.wind>0)continue;
        let d=angle(m,p);
        const range=dist(m,p);
        m.face=m.x>p.x?1:-1;
        if(m.boss){
          if(!m.phase&&m.hp<=m.max*.52){this.phaseChange(m);continue}
          if(m.id===4&&m.phase===1&&m.hp<m.max*.25){
            m.phase=2;m.special=.1;
            this.event('enrage',m);
            this.waveFx('roar',m,245,'#e8aaff',.68);
          }
          m.special-=dt;
          if(m.special<=0){this.pattern(m);continue}
        }
        if(m.elite&&(m.special-=dt)<=0){
          this.eliteAttack(m,p);
          continue;
        }
        if(m.cool<=0){
          this.enemyAttack(m,d,range);
          if(m.wind>0)continue;
        }
        if(m.stop>0)continue;
        const ranged=['spore','eye','bolt'].includes(m.attack);
        const min=m.boss?70:m.r+10;
        let speed=m.speed*(m.slow>0?(this.forged(10)?.50:.65):1);
        if(ranged&&range<315&&!DB.land.blocked(this.land,m,p,5)){
          if(range<159){d+=Math.PI;speed*=.73}
          else{d+=Math.sign(Math.sin(m.offset))*1.57;speed*=.52}
        }else if(range<=min) speed=0;
        if(m.id===1&&!m.boss)d+=.28*Math.sin(this.clock*5+m.offset);
        if(speed>0)d=DB.land.steer(this.land,m,p,d,Math.min(range,84),DB.land.footprint(m));
        m.x+=Math.cos(d)*speed*dt;
        m.y+=Math.sin(d)*speed*dt;
        m.moving=speed>0;
        m.walk+=dt*speed*.093;
        confine(m,m.boss?26:0);
      }
      this.active=0;
      // Separate bodies without letting large crowds push the player into scenery.
      for(let i=0;i<this.enemies.length;i++){
        const a=this.enemies[i];
        if(a.hp<=0)continue;
        for(let j=i+1;j<this.enemies.length;j++){
          const b=this.enemies[j];
          if(b.hp<=0)continue;
          const r=(a.r+b.r)*.9, dx=b.x-a.x,dy=b.y-a.y;
          if(Math.abs(dx)>r||Math.abs(dy)>r)continue;
          const d=Math.hypot(dx,dy)||.01;
          if(d>=r)continue;
          const t=(r-d)/d*.34;
          if(!b.boss&&!b.wind&&!b.dash){b.x+=dx*t;b.y+=dy*t}
          if(!a.boss&&!a.wind&&!a.dash){a.x-=dx*t;a.y-=dy*t}
        }
        for(const p of this.team){
          if(p.hp>0&&dist(a,p)<a.r+10&&!a.wind&&!a.dash&&!p.dash&&!a.boss){
            const next=spot(p,angle(p,a),a.r+10);
            a.x=next.x;a.y=next.y;
          }
        }
        confine(a,a.boss?26:0);
        DB.land.resolve(this.land,a,DB.land.footprint(a));
      }
    }
    stepBolts(dt){
      for (const b of this.bolts){
        this.active=b.seat;
        if(b.homing){
          if(!b.target||b.target.hp<=0)b.target=nearest(b,this.enemies);
          if(b.target){
            const d=angle(b,b.target);
            if(b.turn){
              const turn=Math.atan2(Math.sin(d-b.d),Math.cos(d-b.d));
              b.d+=clamp(turn,-dt*b.turn,dt*b.turn);b.turn+=dt*18;
            }else b.d=d;
          }
        }
        b.life-=dt;
        const x=b.x+dt*b.speed*Math.cos(b.d),y=b.y+dt*b.speed*Math.sin(b.d);
        if(b.foe){
          const cover=DB.land.blocked(this.land,b,{x,y},b.r*.72);
          if(cover){
            DB.land.contact(this,cover.rock,cover);
            b.life=0;continue;
          }
        }
        b.x=x;b.y=y;
        if(b.x < -70||b.y < -70||b.x>1350||b.y>790){b.life=0;continue}
        if(b.foe){
          const target=nearest(b,this.team,b.r-4);
          if(target){
            this.as(target.seat,()=>this.hurt(b.damage,b.kind));b.life=0;
            this.event('spark',b,{color:'#f97a72'});
          }
        }else for(const m of this.enemies){
          if(m.hp<=0||b.pierce?.has(m)||dist(b,m)>m.r+b.r)continue;
          this.hit(m,b.damage,b.pierce?94:33,b,{ice:b.ice});
          if(b.blast){
            const color=b.kind==='fox'?'#ffb042':'#ce8cff';
            this.waveFx('magic',b,b.blast,color,.22);
            for(const m2 of this.enemies)if(m2!==m&&dist(b,m2)<b.blast+m2.r)this.hit(m2,b.damage*.56,74,b,{color});
          }
          if(b.pierce)b.pierce.add(m);
          else{b.life=0;break}
        }
      }
      this.active=0;
      this.bolts=this.bolts.filter(b=>b.life>0);
    }
    stepFields(dt){
      for(const zone of this.warnings){
        if(zone.source?.hp<=0){zone.left=0;continue}
        zone.left-=dt;
        if(zone.left<=0)this.as(zone.seat,zone.hit);
      }
      this.warnings=this.warnings.filter(zone=>zone.left>0);
      for(const field of this.fields){
        this.active=field.seat;
        field.life-=dt;field.tick-=dt;
        for(const m of this.enemies){
          if(m.hp<=0||dist(m,field)>field.r+m.r)continue;
          if(field.kind==='vortex'){
            if(!m.boss&&!m.wind&&!m.dash) {
              const force=dt*(1.75+this.boost[1]*.4);
              m.x+=(field.x-m.x)*force;m.y+=(field.y-m.y)*force;
              DB.land.resolve(this.land,m,DB.land.footprint(m));
            }
            m.slow=Math.max(m.slow,.64);
          }
          if(field.kind==='thorns'){
            if(m.boss)m.slow=Math.max(m.slow,.65);else m.stop=.42;
          }
          if(field.tick<=0)this.hit(m,field.damage,0,field,{tiny:true});
        }
        if(field.tick<=0)field.tick+=field.step;
      }
      this.active=0;
      this.fields=this.fields.filter(f=>f.life>0);
    }
    end(){
      this.run.hp=this.team[0].hp;
      if(this.duo)this.run.hp2=this.team[1].hp;
      this.event('end',this.player,{outcome:this.outcome});
    }
    step(dt,input={},second={}){
      if(this.outcome)return;
      this.clock+=dt;this.run.time+=dt;
      for(let i=this.delayed.length-1;i>=0;i--){
        if(this.delayed[i].time<=this.clock){
          const {fn,seat}=this.delayed[i];
          this.delayed.splice(i,1);this.as(seat,fn);
        }
      }
      for(const item of this.drops)item.life-=dt;
      this.forLiving(actor=>this.stepPlayer(dt,actor.seat?second:input));
      this.drops=this.drops.filter(d=>d.life>0);
      if(this.duo)this.rescue(dt);
      DB.land.tick(this,dt);
      this.stepEnemies(dt);
      this.terrain();
      this.stepFields(dt);
      this.stepBolts(dt);
      this.enemies=this.enemies.filter(e=>e.hp>0);
      if(this.rush&&!this.outcome)DB.rift.advance(this);
      else if(!this.boss&&!this.outcome){
        this.nextPack-=dt;
        if(!this.enemies.length){
          if(this.formation>=this.packs.length)this.outcome='victory';
          else this.nextPack=Math.min(this.nextPack,.8);
        }
        if(this.nextPack<=0)this.pack();
      }
      if(this.outcome)this.end();
    }
  }
  DB.Battle=Battle;
})();
