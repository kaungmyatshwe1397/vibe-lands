'use strict';
const assert=require('node:assert/strict');
const {db,pilot}=require('./balance.cjs');
const speed=1/60;
function create({hero=0,partner=null,level=0,wave=2,items=[],boons=[0,0,0,0,0,0],seed=123,observe}={}){
  const p=db.defaults();
  p.partner=partner;
  const r=db.newRun(p,hero,level,seed);
  Object.assign(r,{wave,items,boons});
  db.eachMember(r,(id,key)=>{r[key]=db.stats(r,p.mastery,id).maxHp});
  return new db.Battle(r,p.mastery,observe);
}
function tick(b,n,input={},second={}){
  for(let i=0;i<n;i++)b.step(speed,input,second);
}
function near(x,y){assert(Math.abs(x-y)<1e-7,x+' should equal '+y)}
function effects(){
  const basis=create().stats;
  const gear=id=>create({items:[id]});
  near(gear(0).stats.multiplier,basis.multiplier*1.25);
  near(gear(1).stats.speed,basis.speed*1.15);
  near(gear(1).stats.cooldown[3],basis.cooldown[3]*.75);
  near(1-gear(2).stats.armor,(1-basis.armor)*.82);
  let b=gear(3);
  b.player.hp-=20;
  b.hit(b.boss,100,0,b.player,{flat:true});
  near(b.player.hp,basis.maxHp-16);
  for(let j=0;j<3;j++)near(gear(4).stats.cooldown[j],basis.cooldown[j]*.82);
  near(gear(5).stats.attack,basis.attack/1.3);
  assert.equal(gear(6).stats.maxHp,basis.maxHp+50);
  near(gear(7).stats.crit,basis.crit+.2);
  const events=[];
  b=create({items:[8],observe:e=>events.push(e.type)});
  b.player.x=b.boss.x-56;
  for(let i=0;i<2;i++)b.basic(b.boss);
  assert(!events.includes('lightning'));
  b.basic(b.boss);assert(events.includes('lightning'));
  b=gear(9);b.hurt(1e4);
  assert(b.run.revived&&b.player.inv>0);assert.equal(b.player.hp,Math.ceil(basis.maxHp/2));
  b.player.inv=0;b.hurt(1e4);assert.equal(b.outcome,'defeat');
  b=gear(10);b.hit(b.boss,12);assert.equal(b.boss.slow,2);
  b=gear(11);b.player.x=b.boss.x-149;b.player.solar=.005;b.player.attack=1;
  tick(b,1);assert(b.boss.hp<b.boss.max);near(b.player.solar,3);
  console.log('Verified all 12 gear effects');
}
function actions(){
  for(let id=0;id<5;id++){
    assert.equal(db.heroes[id].skills.length,3);
    for(let j=0;j<4;j++){
      const events=[];
      const b=create({hero:id,level:4,observe:e=>events.push(e)});
      b.player.x=b.boss.x-79;
      const p=b.player;
      assert(b.cast(j,{x:-1}));
      assert(!b.cast(j,{}));
      near(p.cool[j],b.stats.cooldown[j]);
      if(j===3){
        const hp=p.hp;
        b.hurt(1e4);assert.equal(p.hp,hp);
        const x=p.x;tick(b,13);assert(p.x<x-180);
      }else{
        assert(events.some(e=>e.type==='cast'&&e.slot===j&&e.id===id));
        const upgraded=create({hero:id,boons:[1,1,1,0,0,0]});
        near(upgraded.stats.cooldown[j],b.stats.cooldown[j]*.92);
      }
      tick(b,55);
      assert(p.cool[j]<b.stats.cooldown[j]);
      assert(Number.isFinite(p.x+p.y+p.hp));
    }
  }
  const a=create({boons:[0,0,0,1,1,1]});
  assert(a.friend);a.cast(3,{x:1});tick(a,6);assert(a.fields.some(f=>f.kind==='burn'));
  a.player.x=a.boss.x-67;a.player.attacks=3;a.basic(a.boss);
  assert(a.delayed.some(z=>z.time<=a.clock+.121));
  const two=create({partner:4}),[first,last]=two.team;
  first.hp-=60;last.hp-=60;last.x=first.x;last.y=first.y;
  const old=last.hp;two.drops.push({x:first.x,y:first.y,life:12});tick(two,1);
  assert(first.hp>first.stats.maxHp-60);assert.equal(last.hp,old);assert.equal(two.drops.length,0);
  console.log('Verified skills, cooldowns, invulnerability, passives and single-use healing');
}
function bosses(){
  for(let l=0;l<5;l++){
    const b=create({level:l});
    b.boss.hp=b.boss.max*.51;tick(b,33);
    assert.equal(b.boss.phase,1);
    assert(b.warnings.some(w=>w.kind==='spawn'||w.type==='spawn'));
    const saved=b.boss.hp;b.hit(b.boss,1e4);assert.equal(b.boss.hp,saved);
    tick(b,65);assert(b.enemies.length>1);
    if(l===4){
      b.boss.hp=b.boss.max*.2;tick(b,93);assert.equal(b.boss.phase,2);
    }
    b.hit(b.boss,1e5);
    assert.equal(b.outcome,'victory');assert(b.enemies.every(m=>m.hp<=0));
    assert.equal(b.run.gold,l*84+45+l*10);
    const state=JSON.stringify(b.run);tick(b,4);b.hit(b.boss,1);assert.equal(JSON.stringify(b.run),state);
  }
  console.log('Verified five guardians, extra phases, summons and one-time rewards');
}
function saves(){
  for(let hero=0;hero<5;hero++)for(let i=0;i<5;i++){
    const p=db.defaults();
    p.hero=hero;p.partner=(hero+1)%5;p.unlocked=4;p.level=i;
    p.mastery=[3,0,0,2,5,1];
    const r=p.checkpoint=db.newRun(p,hero,i,123);
    for(const phase of ['intro','battle','boon','shop','victory','ending']){
      if(phase==='ending'&&i!==4)continue;
      r.phase=phase;
      if(phase==='boon')r.choices=db.choices(r);
      if(phase==='shop'){r.wave=1;r.offers=db.offers(r);r.rerolls=2;r.offers[2]=-1}
      if(phase==='victory')r.wave=2;
      const reloaded=db.readProfile(JSON.parse(JSON.stringify(p)));
      assert.equal(reloaded.checkpoint?.phase,phase);assert.equal(reloaded.checkpoint.partner,p.partner);
      assert.equal(reloaded.checkpoint.hp2,r.hp2);assert.deepEqual(reloaded.mastery,p.mastery);
      if(phase==='shop')assert.deepEqual(reloaded.checkpoint.offers,r.offers);
    }
    p.checkpoint.items=[0,0,0];
    const fixed=db.readProfile(p);assert.equal(fixed.checkpoint,null);
    assert.equal(fixed.unlocked,4);assert.deepEqual(fixed.mastery,p.mastery);
  }
  for(let seed=1;seed<=100;seed++){
    const r=db.newRun(db.defaults(),seed%5,0,seed);
    for(let i=0;i<5;i++){
      r.level=i;
      const a=db.choices(r);assert.equal(a.length,3);assert.equal(new Set(a).size,3);
      r.boons[a[seed%3]]++;
      r.gold=70;
      const offers=db.offers(r);
      assert(!offers.some(v=>r.items.includes(v)));
      assert.equal(new Set(offers).size,4);
      if(!r.items.includes(1))assert(offers.includes(1));
      r.items.push(offers[0]);
    }
  }
  console.log('Verified local profiles, checkpoints, choices, inventory and shop prices');
}
function deterministic(){
  function simulate(){
    const b=create({hero:1,level:3,seed:734,items:[0,8]});
    let axes={};
    for(let i=0;i<7200&&!b.outcome;i++){
      if(i%10===0)axes=pilot(b,'dodge',i);
      b.step(speed,axes);
    }
    assert.equal(b.outcome,'victory');return b.run;
  }
  assert.deepEqual(simulate(),simulate());
  console.log('Identical starting seeds and input produced identical runs');
}
effects();actions();bosses();saves();deterministic();
