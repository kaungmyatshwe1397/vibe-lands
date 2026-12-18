'use strict';
const {db,pilot}=require('./balance.cjs');
const assert=require('node:assert/strict');
const speed=1/60;
const times=Number(process.argv[2]||2);
const s=db.defaults();
function setup(difficulty=1,hero=0,kit=0,seed=7654,partner=null){
  s.settings.difficulty=difficulty;s.hero=hero;s.partner=partner;
  const r=db.rift.create(s,kit,seed);
  return new db.Battle(r,s.mastery);
}
function events(){
  const b=setup();
  for(let i=0;i<24;i++){
    const m=b.spawn(0,353,451);
    b.hit(m,10000);
  }
  assert.equal(b.rush.multiplier,5);
  assert.equal(b.rush.chain,24);
  assert.equal(b.rush.longest,24);
  const sc=b.rush.score;
  for(let i=0;i<241;i++)db.rift.advance(b);
  assert.equal(b.rush.chain,0);assert.equal(b.rush.multiplier,1);
  assert.equal(b.rush.score,sc);
  b.player.cool[2]=18;
  b.cast(3,{x:1});
  b.hurt(8);b.hurt(8);b.hurt(12);
  assert.equal(b.run.dodges,1);
  assert.equal(b.rush.score,sc+150);assert.equal(b.player.hp,b.player.stats.maxHp);
  assert.equal(b.player.cool[2],16);
  const duo=setup(1,0,2,5,3);
  const elite=duo.spawn(3,duo.player.x,duo.player.y);
  duo.promote(elite,'ice');duo.hit(elite,10000);
  assert.equal(duo.rush.score,500);assert.equal(duo.rush.elites,1);
  assert(duo.drops.some(d=>d.kind==='hourglass'));
  duo.team.forEach(q=>q.cool[2]=19);
  duo.step(speed);
  assert(duo.team.every(q=>!q.cool[2]));
  assert(db.rift.record(s,duo));assert(!db.rift.record(s,duo));
  const saved=db.readProfile(JSON.parse(JSON.stringify(s)));
  assert.deepEqual(saved.records,s.records);
  assert.equal(saved.records[4].score,500);
  assert.equal(saved.checkpoint,null);
  assert.equal(saved.wins,0);
  console.log('Combo timeout, perfect dash, elite reward, shared recovery and records passed');
}
function checkItems(){
  const r=db.newRun(db.defaults(),2,0);
  const base=db.stats(r,s.mastery);
  r.items.push(6);r.gold=0;r.hp+=50;
  assert(!db.forge(r,6));r.gold=300;
  const expected=db.items[6].forgeCost;
  assert(db.forge(r,6));assert.equal(r.gold,300-expected);
  assert(!db.forge(r,6));assert(!db.forge(r,0));
  assert.equal(db.stats(r,s.mastery).maxHp,base.maxHp+90);
  assert.equal(r.hp,base.maxHp+90);assert.equal(db.sellValue(r,6),Math.floor(.6*(expected+75)));
  const save=db.defaults();save.checkpoint=r;r.phase='battle';
  assert.deepEqual(db.readProfile(save).checkpoint.forged,[6]);
  delete r.forged;delete r.dodges;delete save.records;delete save.kit;
  const old=db.readProfile(save);
  assert.deepEqual(old.checkpoint.forged,[]);assert.equal(old.checkpoint.dodges,0);assert.equal(old.records.length,6);
  for(let id=0;id<12;id++){
    const p=db.defaults(),r=db.newRun(p,0,0);r.wave=2;r.gold=300;r.items=[id];
    const stats=db.stats(r,p.mastery);assert(db.forge(r,id));
    const b=new db.Battle(r,p.mastery),u=b.stats;
    const attr=['multiplier','speed','armor',null,'cooldown','attack','maxHp','crit'][id];
    if(attr)assert.notDeepEqual(stats[attr],u[attr]);
    if(id===3){b.player.hp-=30;b.hit(b.boss,100,0,b.player,{flat:true});assert.equal(b.player.hp,u.maxHp-24)}
    if(id===8){
      b.player.attacks=2;b.player.x=b.boss.x-61;
      let args;b.chain=(...a)=>args=a;b.basic(b.boss);
      assert.equal(args[1],6);assert.equal(args[2],52);
    }
    if(id===9){b.hurt(1e4);assert.equal(b.player.hp,Math.ceil(u.maxHp*.8))}
    if(id===10){b.hit(b.boss,1);assert.equal(b.boss.slow,3)}
    if(id===11){b.player.solar=.001;b.step(speed);assert.equal(b.player.solar,2)}
  }
  console.log('All twelve forging effects and original save migration passed');
}
function sweep(){
  const byKit=[[],[],[]];
  for(let diff=0;diff<3;diff++){
    const results=[];
    for(let hero=0;hero<5;hero++){
      const row={Hero:db.heroes[hero].name};
      for(let kit=0;kit<3;kit++){
        let wins=0,seconds=0,score=0;
        for(let i=0;i<times;i++){
          const b=setup(diff,hero,kit,11431+i*517+hero);
          let input={};
          for(let f=0;f<5450&&!b.outcome;f++){
            if(f%10===0)input=pilot(b,'dodge',f);
            b.step(speed,input);
            if(f%53===0){
              for(const a of [...b.enemies,...b.bolts,b.player])assert(Number.isFinite(a.x+a.y));
              assert(b.enemies.length<=20);
            }
          }
          assert(b.outcome);
          const victory=b.outcome==='victory';
          if(victory){
            assert.equal(b.rush.frame,5400);assert.equal(db.rift.timeLeft(b.rush),0);assert.equal(b.run.time,90);
            assert(b.rush.eliteIndex>=5&&b.rush.phase===2);wins++;
          }
          score+=b.rush.score;seconds+=b.clock;
          if(diff===1)byKit[kit].push(b.rush.score);
        }
        row[db.rift.kits[kit].name]=wins+'/'+times+' · '+Math.round(seconds/times)+'s · '+Math.round(score/times);
      }
      results.push(row);
    }
    console.log(db.difficulties[diff].name);
    console.table(results);
  }
  console.log('Average points, normal',byKit.map(a=>Math.round(a.reduce((v,x)=>v+x,0)/a.length)));
}
function controlsAndScores(){
  const s=db.defaults(),keys=db.keyboard.defaults();
  assert(db.keyboard.valid(keys));
  for(const [slot,code] of [[9,'KeyZ'],[0,'Shift'],[15,'Space'],[6,'Numpad1'],[2,'ArrowLeft']]){
    assert(db.keyboard.assign(keys,slot,code));
    assert.equal(keys[slot],code);assert(db.keyboard.valid(keys));
  }
  s.settings.keys=keys.slice();
  assert.deepEqual(db.readProfile(s).settings.keys,keys);
  for(const bad of ['ShiftLeft','KeyP','Escape','Enter','Tab','Backspace','<b>',0,{},null]){
    assert(!db.keyboard.assign(keys,0,bad));
    s.settings.keys[0]=bad;
    assert.deepEqual(db.readProfile(s).settings.keys,db.keyboard.defaults());
  }
  s.settings.keys=keys.fill('KeyZ');
  assert.deepEqual(db.readProfile(s).settings.keys,db.keyboard.defaults());
  assert.equal(db.rift.progress(4000).percent,.5);
  for(const [name,min] of db.rift.medals){
    assert.notEqual(db.rift.medal(min-1),name);
    assert.equal(db.rift.progress(min-1).name,name);
    assert.equal(db.rift.medal(min),name);
  }
  assert.equal(db.rift.progress(72000).percent,1);
  const records=db.defaults();
  for(let i=0;i<6;i++){
    const b=setup(i%3,0,1,255,i>=3?2:null);b.rush.score=(1+i)*1000;
    assert(db.rift.record(records,b));
    assert.equal(records.records[i].score,(1+i)*1000);
    b.rush.score--;assert(!db.rift.record(records,b));
  }
  assert.deepEqual(db.readProfile(records).records,records.records);
  console.log('Custom key validation, medal boundaries and six separate personal records passed');
}
events();checkItems();controlsAndScores();sweep();
