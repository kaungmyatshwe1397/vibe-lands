'use strict';
const {db,pilot}=require('./balance.cjs');
const assert=require('node:assert/strict');
function make(a,b,level=0,wave=0,seed=43){
  const p=db.defaults();p.partner=b;
  const r=db.newRun(p,a,level,seed);
  r.wave=wave;
  return new db.Battle(r,p.mastery);
}
function simTest(){
  const arena=make(0,2),[kael,lune]=arena.team;
  assert.equal(arena.idx,0);assert.equal(arena.hero.name,'Kael');assert.equal(arena.team.length,2);
  assert(kael.stats.maxHp!==lune.stats.maxHp);
  assert(arena.cast(1,{},0));assert(kael.shield>0);assert(!lune.shield);assert(!lune.cool[1]);
  assert(arena.cast(1,{},1));assert(arena.fields.some(f=>f.kind==='vortex'&&f.seat===1));
  assert(arena.cast(0,{},1));assert(!kael.cool[0]);
  assert(arena.cast(3,{x:-1},1));assert(!kael.dash);assert(lune.dash);
  for(let i=0;i<18;i++)arena.step(1/60,{x:1},{x:-1});
  assert(kael.x>602);assert(lune.x<526);
  assert(arena.bolts.every(b=>b.seat===1));
  assert.equal(arena.active,0);
  const a=make(0,1);
  a.packs=[];a.enemies.splice(1);a.enemies[0].stun=20;
  a.as(1,()=>a.hurt(1e4));
  assert.equal(a.team[1].hp,0);assert.equal(a.outcome,'');
  assert(!a.cast(0,{},1));assert(!a.cast(3,{},1));
  a.team[0].x=a.team[1].x;
  for(let i=0;i<99;i++)a.step(1/60);
  assert(a.team[1].hp>0&&a.team[1].inv>0);
  a.team[1].inv=0;
  a.forLiving(()=>a.hurt(1e3));
  assert.equal(a.outcome,'defeat');
  const b=make(2,4);b.team[1].x=b.team[0].x+2;
  b.danger(b.player,97,.09,84);for(let i=0;i<7;i++)b.step(1/60);
  assert(b.team.every(p=>p.hp<=p.stats.maxHp-60));
  assert.equal(make(1,1).team.length,1);
}
function sweep(){
  let fights=0,clears=0;
  // Isolated fights without permanent upgrades.
  for(let a=0;a<5;a++)for(let b=a+1;b<5;b++)for(let l=0;l<5;l++)for(let wave=0;wave<3;wave++){
    const battle=make(a,b,l,wave,100+a*41+b*17+l);
    if(wave>0)battle.run.boons[0]++;
    if(wave===2||l>1)battle.run.items.push(8);
    let input,other;
    for(let i=0;i<60*100&&!battle.outcome;i++){
      if(i%10===0){
        input=pilot(battle,'dodge',i);
        other=battle.as(1,()=>otherPilot(battle,i));
      }
      battle.step(1/60,input,other);
      assert.equal(battle.active,0);
      if(i%40===0){
        for(const e of [...battle.team,...battle.enemies,...battle.bolts])assert(Number.isFinite(e.x+e.y));
      }
    }
    fights++;
    if(battle.outcome==='victory')clears++;
    else console.log('loss', a,b,l,wave,battle.outcome);
    assert(battle.outcome);
  }
  console.log('Co-op',clears,'/',fights,'wins');
  assert(clears>fights*.90);
}
function otherPilot(b,i){
  const actor=b.player,target=b.enemies[0];
  if(!target||actor.hp<=0)return {};
  const d=Math.hypot(target.y-actor.y,target.x-actor.x);
  let a=Math.atan2(target.y-actor.y,target.x-actor.x);
  if(d<b.hero.reach*.78)a+=1.45;
  const move={x:Math.cos(a),y:Math.sin(a)};
  if(i%20===0&&i>12){
    for(let k=0;k<3;k++)if(k>0||d<160||b.hero.reach>200)b.cast(k,move,1);
    if(b.warnings.some(z=>Math.hypot(z.x-actor.x,z.y-actor.y)<z.r&&z.left<.41))b.cast(3,move,1);
  }
  return move;
}
// Cross every loadout with every two-hero team and difficulty. Keep the
// simulation deterministic and check both P1 and P2 after delayed attacks.
function riftTeams(){
  for(let difficulty=0;difficulty<3;difficulty++){
    let attempts=0,wins=0;
    for(let a=0;a<5;a++)for(let b=a+1;b<5;b++)for(let kit=0;kit<3;kit++){
      const p=db.defaults();
      p.hero=a;p.partner=b;p.settings.difficulty=difficulty;
      const original=db.newRun(p,0,0,565);
      p.checkpoint=structuredClone(original);
      const run=db.rift.create(p,kit,1707+b*274+a*191+kit);
      const battle=new db.Battle(run,p.mastery);
      let one,two,best=0;
      for(let i=0;i<5400&&!battle.outcome;i++){
        if(i%10===0){
          one=pilot(battle,'dodge',i);
          two=battle.as(1,()=>otherPilot(battle,i));
        }
        battle.step(1/60,one,two);
        if(i%30===0){
          assert.equal(battle.active,0);
          assert(battle.rush.score>=best);
          best=battle.rush.score;
          for(const unit of [...battle.team,...battle.enemies,...battle.bolts]){
            assert(Number.isFinite(unit.x+unit.y));
          }
          assert(battle.enemies.length<=20);
        }
      }
      assert(battle.outcome);
      if(battle.outcome==='victory'){
        assert.equal(battle.rush.frame,5400);wins++;
      }
      assert(db.rift.record(p,battle));
      const recovered=db.readProfile(p);
      assert.deepEqual(recovered.checkpoint,original);
      assert.equal(recovered.records[3+difficulty].score,battle.rush.score);
      attempts++;
    }
    console.log('Rift co-op',db.difficulties[difficulty].name,wins,'/',attempts,'survived');
    if(difficulty<2)assert(wins>=attempts*.9);
  }
}
simTest();sweep();riftTeams();

