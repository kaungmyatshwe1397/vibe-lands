'use strict';
const assert=require('node:assert/strict');
const {db}=require('./balance.cjs');
const {land:L,bounds}=db,dt=1/60;
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const near=(x,y)=>assert(Math.abs(x-y)<1e-6,`${x} should equal ${y}`);
function game(id,duo=false,wave=0,hero=0,seed=123){
  const p=db.defaults(),events=[];
  if(duo)p.partner=(hero+1)%5;
  const r=id===5?db.rift.create(p,1,seed):db.newRun(p,hero,id,seed);
  if(id!==5)r.wave=wave;
  const b=new db.Battle(r,p.mastery,e=>events.push(e));
  b.events=events;return b;
}
function free(land,a,pad,margin=0){
  assert(a.x>=bounds.x+margin&&a.x<=bounds.right-margin,`Outside floor at x=${a.x}${a.name||''}${land.id}`);
  assert(a.y>=bounds.y+margin&&a.y<=bounds.bottom-margin,`Outside floor at y=${a.y}${a.name||''}${land.id}`);
  for(const o of land.rocks)assert(distance(o,a)+.001>=pad+o.r,`Overlap at ${a.x}, ${a.y} on board ${land.id}`);
}
function layouts(){
  for(let id=0;id<6;id++){
    const land=L.create(id);
    free(land,land.rune,65);
    for(const o of land.rocks){
      for(const p of land.rocks)if(p!==o)assert(distance(p,o)>o.r+p.r+88);
      assert(Math.min(o.y-bounds.y,bounds.bottom-o.y)>o.r+39+26,'A guardian must fit along the walls');
    }
    for(const duo of [false,true])for(let wave=0;wave<(id===5?1:3);wave++)for(let seed=1;seed<=20;seed++){
      const b=game(id,duo,wave,seed%5,seed*773);
      for(const a of b.team)free(b.land,a,a.r);
      for(const m of b.enemies)free(b.land,m,L.footprint(m),m.boss?26:0);
    }
  }
}
function navigation(){
  const rng={seed:132478};
  const random=(a,b)=>a+(b-a)*db.roll(rng);
  let count=0,bends=0;
  for(let id=0;id<6;id++){
    const b=game(id,false,0,4),p=b.player;
    b.enemies.length=0;
    const next=()=>L.resolve(b.land,{x:random(78,1202),y:random(136,598)},17);
    for(let i=0;i<220;i++){
      const o=b.land.rocks[i%b.land.rocks.length],angle=random(0,Math.PI*2);
      const tangent=(d)=>({x:o.x+d*Math.cos(angle),y:o.y+d*Math.sin(angle)});
      const start=i%4?next():tangent(o.r+16.1);
      const goal=i%4?next():tangent(-o.r-17);
      const path=L.route(b.land,start,goal);
      if(path.length>1)bends++;
      let prev=start;
      for(const v of path){
        assert(!L.blocked(b.land,prev,v,p.r),'A routed segment cuts through a prop');
        free(b.land,v,p.r);prev=v;
      }
      assert.deepEqual(prev,goal);
      Object.assign(p,start,{cloak:i%3===1?8:0});
      p.stats.speed=i%2===0?202:374;
      for(let t=0;t<550&&distance(p,goal)>6;t++){
        b.stepPlayer(dt,{point:goal});free(b.land,p,p.r);
      }
      assert(distance(p,goal)<=6,`Walk stalled on board ${id} from ${JSON.stringify(start)} to ${JSON.stringify(goal)} at ${p.x},${p.y}`);
      count++;
    }
    const o=b.land.rocks[0];
    Object.assign(p,{x:o.x-o.r-26,y:o.y});
    for(let i=0;i<40;i++)b.stepPlayer(dt,{x:1});
    near(Math.round(p.x),o.x-o.r-p.r);
    assert(b.cast(3,{x:1}));
    for(let i=0;i<14;i++)b.stepPlayer(dt,{});
    assert(p.x>o.x+o.r);free(b.land,p,p.r);
  }
  assert(bends>=330);
  console.log(count+' paths walked, including '+bends+' detours. Wall slides and dash crossings passed.');
}
function cover(){
  for(let id=0;id<6;id++){
    const b=game(id),p=b.player;
    b.enemies.length=0;
    const o=b.land.rocks[0],from={x:o.x-124,y:o.y};
    Object.assign(p,{x:o.x+104,y:o.y});
    const hp=p.hp;
    b.enemyShot(from,0,280,77);
    const arrow=b.shot(from,0,280,11,'arrow');
    for(let t=0;t<60;t++)b.stepBolts(dt);
    assert.deepEqual(b.bolts,[arrow]);assert(arrow.x>p.x);
    assert.equal(p.hp,hp);assert(b.events.some(e=>e.type==='coverHit'));
    const m=b.spawn(8,from.x,from.y);
    m.spawn=m.stun=0;m.cool=9;
    b.charge(m,300,.24,625);const warn=b.warnings[0];
    near(warn.end.x,o.x-o.r-L.footprint(m));
    near(warn.end.y,m.y);
    for(let t=0;t<40;t++){b.stepEnemies(dt);b.stepFields(dt)}
    near(warn.end.x,m.x);near(warn.end.y,m.y);
    assert(b.events.some(e=>e.type==='coverHit'&&e.crash));assert.equal(p.hp,hp);
    assert(m.wind>0);
    // A ground spell still lands even with cover between caster and target.
    b.danger(p,75,.2,20,'water',m);
    for(let t=0;t<14;t++)b.stepFields(dt);
    assert(p.hp<hp);
  }
}

function runes(){
  for(let id=0;id<6;id++){
    const b=game(id,true),r=b.land.rune,p=b.team[0],q=b.team[1];
    b.enemies.length=0;
    Object.assign(q,{x:r.x,y:r.y});
    if(id!==5){L.tick(b,dt);assert.equal(r.uses,0,'Leave an unusable rune ready')}
    const m=b.spawn(8,r.x-82,r.y),enemyHp=m.hp,far=b.spawn(1,r.x>600?101:1179,r.y);
    let arrow;
    switch(id){
      case 0: p.hp=q.hp=33;break;
      case 1: b.enemyShot(far,0,200,25);arrow=b.shot(p,0,100,10,'arrow');break;
      case 4: p.cool=[4,7,16,2];q.cool=[4,5,8,1];break;
    }
    L.tick(b,dt);
    assert.equal(r.uses,1);
    near(r.left,L.cooldown);assert.equal(b.active,0);
    const log=b.events.filter(e=>e.type==='rune');
    assert.equal(log.length,1);assert.equal(log[0].seat,1);
    switch(id){
      case 0:
        for(const a of b.team)assert.equal(a.hp,33+Math.ceil(a.stats.maxHp*.18));
        break;
      case 1:
        assert.deepEqual(b.bolts,[arrow]);assert(m.stun>0);assert.equal(far.stun,0);break;
      case 2: assert(m.hp<enemyHp);assert.equal(far.hp,far.max);break;
      case 3: near(m.slow,4);near(far.stun,1.5);break;
      case 4: assert.deepEqual(p.cool,[0,1,10,0]);assert.deepEqual(q.cool,[0,0,2,0]);break;
      case 5: near(p.guard,6);near(q.shield,24);break;
    }
    Object.assign(p,{x:r.x,y:r.y});
    for(let t=0;t<1079;t++)L.tick(b,dt);
    assert.equal(r.uses,1);
    if(id===2)m.hp=enemyHp;
    L.tick(b,.03);
    assert.equal(r.uses,2,'A single shared recharge per team');
  }
  const b=game(0,true);b.team[1].hp=0;b.player.hp-=20;
  Object.assign(b.player,{x:b.land.rune.x,y:b.land.rune.y});L.tick(b,dt);
  assert.equal(b.team[1].hp,0,'Healing cannot bypass revival');
}
function pursuit(){
  const rng={seed:284};
  let count=0;
  for(let id=0;id<6;id++){
    const b=game(id);
    for(let i=0;i<256;i++){
      const o=b.land.rocks[i%b.land.rocks.length],a=db.roll(rng)*Math.PI*2;
      const pos=d=>({
        x:db.clamp(o.x+Math.cos(a)*d,bounds.x+26,bounds.right-26),
        y:db.clamp(o.y+Math.sin(a)*d,bounds.y+26,bounds.bottom-26)
      });
      const start=pos(o.r+65+db.roll(rng)*75);
      b.enemies.length=0;
      const m=b.spawn(4,start.x,start.y);
      // Disable attacks to test pursuit in isolation on either side of the prop.
      m.cool=999;m.spawn=0;
      if(id<5&&i%2)Object.assign(m,{boss:true,r:43,special:999,speed:80,phase:1});
      L.resolve(b.land,m,L.footprint(m));
      const goal=pos(-o.r-16-db.roll(rng)*140);
      Object.assign(b.player,L.resolve(b.land,goal,b.player.r));
      const close=m.boss?78:39;
      for(let t=0;t<480&&distance(m,b.player)>close;t++){
        b.stepEnemies(dt);b.clock+=dt;
        free(b.land,m,L.footprint(m),m.boss?26:0);
      }
      assert(distance(m,b.player)<=close,'A pursuer became stuck on cover');
      count++;
    }
  }
  console.log(count+' pursuit routes checked for wall traps and blocked guardians.');
}
function saves(){
  const old=db.defaults();delete old.runes;
  assert.deepEqual(db.readProfile(old).runes,[false,false,false,false,false]);
  old.runes=[1,false,true,null,5,true];
  assert.deepEqual(db.readProfile(old).runes,[false,false,true,false,false]);
  old.runes=[true,true,false,false,true];
  assert.deepEqual(db.readProfile(old).runes,old.runes);
}
layouts();navigation();pursuit();cover();runes();saves();
console.log('Six arena layouts, spawn safety, projectile cover, telegraphed charges, co-op runes and save migration passed.');

