// Duskbound • design data. The same descriptions drive the roster, field guide and HUD.
'use strict';
const DB = {};
(() => {
  DB.dash = {name:'Dash', key:'Space', icon:3, cd:2.6,
    text:'Dash in your movement direction. Dodge a hit to unleash a counter and cut skill cooldowns by 2 seconds.'};

  const talent = (key, name, icon, cd, text) => ({key,name,icon,cd,text});
  DB.heroes = [
    {name:'Kael', role:'Vanguard', symbol:'swords', color:'#ff844a', glow:'#b73620',
     text:'A frontline knight who cuts through hordes with a blazing sword and a shield of fire.',
     quote:'I once swore to guard that tower. Today I’ll have to break in.',
     hp:165, speed:228, reach:105, power:24, attack:0.55, armor:0.12,
     skills:[
       talent('Q','Flame Cleave',0,4,'Swing a wide arc of fire. The burning edge travels forward through enemies.'),
       talent('E','Sun Guard',1,11,'Gain a shield for 5 seconds and push back nearby enemies with a fiery blast.'),
       talent('R','Sunfall',2,22,'Call down three blazing meteors. Each hunts a target and explodes on impact.')
     ]},
    {name:'Sylva', role:'Ranger', symbol:'bow',color:'#81ed87',glow:'#24814c',
     text:'An elven sharpshooter who snares her prey in briars and rains arrows from afar.',
     quote:'The oaks haven’t shed a leaf in seven years. Even the forest is holding its breath.',
     hp:132,speed:247,reach:410,power:18,attack:0.50,armor:0,
     skills:[
       talent('Q','Split Shot',4,4,'Loose a fan of seven arrows that pierce every foe in their path.'),
       talent('E','Briar Snare',5,10,'Grow a ring of thorns that traps foes, deals damage and restores your health.'),
       talent('R','Arrow Rain',6,22,'Rain volleys of enchanted arrows over clusters of enemies for 5 seconds.')
     ]},
    {name:'Lune',role:'Arcanist',symbol:'staff',color:'#ca95ff',glow:'#6f37b8',
     text:'A star mage who draws enemies into a vortex and calls down pillars of starlight.',
     quote:'The stars should have moved by now. Let’s give them a little push.',
     hp:130,speed:232,reach:365,power:24,attack:0.77,armor:0,
     skills:[
       talent('Q','Star Bolts',8,4.8,'Release five seeking stars. Each explodes in a small burst of magic.'),
       talent('E','Gravity Well',9,10,'Open a vortex under your target, pulling foes together for 4 seconds.'),
       talent('R','Eclipse',10,23,'Strike every enemy on the field with two waves of searing astral light.')
     ]},
    {name:'Brann',role:'Guardian',symbol:'shield',color:'#ffcf61',glow:'#af6328',
     text:'A stalwart guardian who wields a thunderous hammer and heals with a mighty roar.',
     quote:'Orin built my hammer. I owe the old man a visit.',
     hp:205,speed:202,reach:115,power:32,attack:0.78,armor:0.18,
     skills:[
       talent('Q','Earthshaker',7,5,'Smash the ground, stunning enemies in a wide circle around you.'),
       talent('E','Heart Roar',11,13,'Roar to recover health and halve incoming damage for 5 seconds.'),
       talent('R','Stormcall',15,23,'Summon a storm of lightning that leaps between enemies six times.')
     ]},
    {name:'Vex',role:'Rogue',symbol:'dagger',color:'#67e9ff',glow:'#1265a1',
     text:'A swift assassin who slips into shadow and strikes with a flurry of twin blades.',
     quote:'Five locks and a missing key? That’s my kind of job.',
     hp:132,speed:263,reach:104,power:14,attack:0.30,armor:0.06,
     skills:[
       talent('Q','Twin Fangs',12,3.6,'Throw two volleys of piercing daggers. Hits leave a trail of frost.'),
       talent('E','Smoke Veil',13,11,'Vanish for 3 seconds. Evade all hits, move faster and double basic attack damage.'),
       talent('R','Phantom Rush',14,21,'Dash between targets, striking eight times while invulnerable.')
     ]}
  ];
  // Sprite atlas rectangles. All positions are in original sheet pixels.
  DB.sprites = [
    {rect:[0,4,512,488], face:[122,1,255,255], pivot:0.533},
    {rect:[535,3,485,489], face:[623,3,255,255], pivot:0.456},
    {rect:[1041,0,495,492], face:[1166,12,278,278], pivot:0.548},
    {rect:[0,515,518,487], face:[156,514,252,252], pivot:0.51},
    {rect:[519,515,517,487], face:[600,515,255,255], pivot:0.484},
    {rect:[1118,615,385,388], face:[1105,611,244,244], pivot:0.36},
  ];

  DB.levels = [
    {name:'Emberwood', boss:'The Briar King', tint:'#94e866', seed:407, hazard:'thorns',
     story:'For seven years the sun has hung above the valley, one minute from dusk. Tonight, it begins to fade. A fox named Pip brings you a brass clock hand and runs toward the first of five unlit beacons.',
     task:'Free the forest beacon from the Briar King.',
     tip:'Step out of the red circles before the roots burst.',
     victory:'The first beacon burns. Under the fallen vines you find five tiny paw prints stamped into a brass plate. Pip presses his paw into the first one. Far away, a bell rings.',
     short:'The first light'},
    {name:'Tidefall Ruins',boss:'The Drowned Oracle',tint:'#51e1ed',seed:622,hazard:'tide',
     story:'A silver river runs uphill, spilling into the broken halls of Tidefall. In the still water you see a memory. Orin, keeper of the Sunspire, is winding a tiny brass heart inside a fox.',
     task:'Break the Oracle’s spell over the river beacon.',
     tip:'Dash through the waves of blue fire. Watch for the gaps.',
     victory:'The river runs toward the sea again. A note slips from the beacon. “Pip’s heart has one dawn left. I will find a way.” The ink is seven years old.',
     short:'A clockwork heart'},
    {name:'Cinder Forge',boss:'The Iron Maw',tint:'#ff8b49',seed:821,hazard:'embers',
     story:'Deep below the mountain, the forge still burns. Five empty molds lie beside the anvil. Orin cast the locks that hold the sun in place right here, then gave each to a guardian.',
     task:'Survive the forge and take back the third flame.',
     tip:'The Iron Maw charges in a straight line. Dodge sideways.',
     victory:'Pip pulls a little gear from the ashes. A spare heart, unfinished. Orin tried to save his friend before he stopped the sun. The hills above the forge have gone completely dark.',
     short:'What the keeper made'},
    {name:'Frostpeak',boss:'The Pale Wyrm',tint:'#adcfff',seed:920,hazard:'frost',
     story:'Above the clouds, the last light is turning to ice. The brass clock hand begins to tick. Each second it counts steals a beat from Pip. Still, he climbs.',
     task:'Thaw the summit beacon and open the Sunspire.',
     tip:'Ice rings slow you down. Dash clear before the next strike.',
     victory:'The fourth beacon opens the tower gates. Its flame burns inside the little gear. Pip nudges it toward you. One spark from the final beacon might finish what Orin started.',
     short:'One beat left'},
    {name:'The Sunspire',boss:'Orin, Keeper of Dusk',tint:'#d5a2ff',seed:1038,hazard:'void',
     story:'“If the sun moves, I lose him,” Orin whispers. Darkness pours from his armor. Pip trots to the clock, lays the brass hand at its feet and barks, just once. Orin raises his staff.',
     task:'Defeat the keeper and restart the great clock.',
     tip:'Orin combines the other guardians’ attacks. Save a dash for his final phase.',
     victory:'The clock turns. Orin catches Pip as his last beat fades. Together you fit the glowing gear into his chest. For a long second there is silence. Then a tick. A second tick. A sneeze.',
     short:'The last minute'}
  ];

  // Each companion has a personal reaction to each discovery.
  DB.reactions=[
    DB.heroes.map(h=>h.quote),
    [
      'Orin always carried a little red toolbox. Now I know what he kept inside.',
      'Pip has a heartbeat. What does it matter what it’s made of?',
      'That’s no winding key. It’s a sliver of the same brass as the clock hand.',
      'I held that lantern for Orin. He’d tell me only that the patient was very small.',
      'Look at him sleeping in Orin’s hat. They trusted each other.'
    ],
    [
      'I stood watch outside these doors. I never thought to ask why.',
      'This forge used to light up the valley. Now even the birds have left.',
      'Five locks for one minute. What could frighten a man that much?',
      'Feel that dent in the anvil? My first swing. He hung a frame around it.',
      'There’s a sixth mold under the bench. Pip, show me what you’ve found.'
    ],
    [
      'You’ve led us far enough, little knight. My turn to carry you.',
      'I can hear it too, Pip. A whole forest waiting for morning.',
      'Hold on, little star. I have an idea for that gear.',
      'Tuck into my cloak, lad. I’ve got room enough for two.',
      'Here. Ride in my hood. No one has to know.'
    ],
    [
      'You taught me to guard this valley, Orin. Help me keep that oath.',
      'Let him choose, Orin. He’s come such a long way to tell you.',
      'The gear is warm. It only needs a spark, Orin. Give us one minute.',
      'Old friend, you already made the answer. Look what Pip brought you.',
      'I can open the lock. I need you to trust me with the rest.'
    ]
  ];

  DB.masteries = [
    {name:'Vitality',icon:'heart',color:'#ff707a',text:'+12 starting health',max:5},
    {name:'Might',icon:'swords',color:'#ffac62',text:'+5% to all damage',max:5},
    {name:'Swiftness',icon:'boot',color:'#74ecb6',text:'+4% movement speed',max:5},
    {name:'Focus',icon:'hourglass',color:'#89ceff',text:'−4% ability cooldowns',max:5},
    {name:'Fortune',icon:'coin',color:'#ffe080',text:'+15 starting gold',max:5},
    {name:'Instinct',icon:'spark',color:'#d799ff',text:'+3% critical chance',max:5}
  ];
  DB.rankCost = rank => [2,3,5,7,10][rank];
  DB.num = value => String(value).padStart(2,'0');
  DB.clamp = (n,min,max) => Math.min(max,Math.max(min,n));
  // Key codes are physical positions. Each row is four slots, first the two
  // skill rows, then two movement rows. The second movement row also works
  // as an alternate control scheme for a solo player.
  const original=['KeyQ','KeyE','KeyR','Space','KeyJ','KeyK','KeyL','Shift',
    'KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowLeft','ArrowDown','ArrowRight'];
  const named={ArrowUp:'↑',ArrowLeft:'←',ArrowDown:'↓',ArrowRight:'→',Space:'Space',Shift:'Shift',
    Semicolon:';',Comma:',',Period:'.',Slash:'/',Minus:'−',Equal:'=',BracketLeft:'[',BracketRight:']'};
  const labels=['Strike','Defense','Ultimate','Dash','Move up','Move left','Move down','Move right'];
  const allow=code=>typeof code==='string'&&(Object.hasOwn(named,code)||/^(Key[A-OQ-Z]|Digit[0-9]|Numpad[0-9])$/.test(code));
  const label=code=>named[code]||code.replace(/^Key|^Digit/,'').replace('Numpad','N');
  const valid=keys=>Array.isArray(keys)&&keys.length===16&&new Set(keys).size===16&&keys.every(allow);
  const at=(row,seat)=>(row<4?0:8)+4*seat+row%4;
  const keyName=(p,i,seat=0)=>label(p.settings.keys[at(i,seat)]);
  const movement=(p,seat=0)=>{
    const keys=[4,5,6,7].map(i=>keyName(p,i,seat));
    const word=keys.join('');
    return word==='↑←↓→'?'Arrows':word.length===4?word:keys.join(' ');
  };
  function assign(keys,index,code){
    if(!Number.isInteger(index)||index<0||index>=16||!allow(code))return false;
    const old=keys.indexOf(code);
    if(old!==-1)keys[old]=keys[index];
    keys[index]=code;return true;
  }
  DB.keyboard={defaults:()=>original.slice(),at,labels,allow,label,valid,keyName,movement,assign,
    normalize:code=>code==='ShiftRight'||code==='ShiftLeft'?'Shift':code};
  DB.defaults = () => ({
    version:1, hero:0, partner:null, level:0, unlocked:0, shards:0,
    mastery:DB.masteries.map(()=>0), clears:[0,0,0,0,0], runes:DB.levels.map(()=>false), wins:0, best:0,
    settings:{sound:true, music:true, volume:0.5, shake:true, numbers:true, motion:true, quality:'auto', difficulty:1, keys:DB.keyboard.defaults()},
    checkpoint:null, kit:0, records:Array(6).fill(null)
  });
})();

(() => {
  DB.items = [
    ['Emberbrand',85,'+25% damage to attacks and abilities.'],
    ['Windwalkers',70,'Move 15% faster. Dash recharges 25% faster.'],
    ['Moonplate',85,'Reduce incoming damage by 18%.'],
    ['Crimson Cup',105,'Recover 4% of damage dealt as health.'],
    ['Duskglass',95,'Abilities recharge 18% faster.'],
    ['Tempest Ring',85,'Basic attacks strike 30% faster.'],
    ['Heart of Moss',75,'Gain 50 max health and heal for 50.'],
    ['Falcon Hood',80,'+20% chance to deal double damage.'],
    ['Storm Scepter',120,'Every third attack sends lightning through up to four foes.'],
    ['Phoenix Feather',125,'Return with half health after a fatal hit, once per stage.'],
    ['Frost Bell',90,'Attacks and abilities slow foes by 35% for 2 seconds.'],
    ['Solar Flare',110,'Scorch all enemies around you every 3 seconds.']
  ].map(([name,price,text],icon)=>({name,price,text,icon}));
  // Equipment has one permanent tier within a run. Stored item IDs never
  // change, so old campaigns and shop offer generation use the same inventory.
  const forgedDescriptions=[
    '+40% damage to attacks and abilities.',
    'Move 22% faster. Dash cooldown is 40% shorter.',
    'Reduce incoming damage by 28%.',
    'Recover 6% of damage dealt as health.',
    'Reduce ability cooldowns by 27%.',
    'Basic attacks strike 45% faster.',
    'Gain 90 max health in total. Forging heals 40.',
    '+32% chance to deal double damage.',
    'Every third attack chains stronger lightning through up to six foes.',
    'Return with 80% health after a fatal hit, once per stage.',
    'Slow foes by 50% for 3 seconds with attacks and abilities.',
    'Scorch a wider area for more damage every 2 seconds.'
  ];
  DB.items.forEach((item,i)=>{
    item.forgedText=forgedDescriptions[i];
    item.forgeCost=5*Math.ceil(item.price*.28);
  });
  DB.isForged=(run,id)=>!!run.forged?.includes(id);
  DB.sellValue=(run,id)=>Math.floor((DB.items[id].price+(DB.isForged(run,id)?DB.items[id].forgeCost:0))*.6);
  DB.forge=(run,id)=>{
    const item=DB.items[id];
    if(!item||!run.items.includes(id)||DB.isForged(run,id)||run.gold<item.forgeCost)return false;
    run.gold-=item.forgeCost;
    (run.forged??=[]).push(id);
    if(id===6)DB.eachMember(run,(_,key)=>{run[key]+=40});
    return true;
  };
  const personal = [
    ['The fire wave travels farther and hits 40% harder.','Shield strength and blast damage increase by 40%.','Call down one extra meteor.'],
    ['Fire two more arrows with every volley.','Grow a wider circle of thorns and heal 6% more health.','Rain two additional volleys of arrows.'],
    ['Summon two more homing stars.','Widen the vortex and increase its pull.','Add a wave of starlight.'],
    ['Expand the shockwave and deal 40% more damage.','Roar restores 8% more health and lasts 1 second longer.','Call down two extra lightning bolts.'],
    ['Throw an extra wave of daggers.','Stay cloaked for 1 second longer.','Make three extra strikes.']
  ];
  const universal=[
    ['Firestep',3,'Every dash leaves a burning trail behind you.'],
    ['Foxfire',15,'Pip joins the fight, casting bolts of fire at nearby foes.'],
    ['Quickdraw',5,'Every fourth basic attack triggers a bonus strike.']
  ];
  DB.boon = (hero,id) => {
    const skill=DB.heroes[hero].skills[id];
    if(skill) return {name:skill.name,icon:skill.icon,text:personal[hero][id]+' Cooldown −8%.',key:skill.key};
    const [name,icon,text]=universal[id-3];
    return {name,icon,text,item:id>3};
  };
  DB.difficulties = [
    {name:'Story',hp:0.8,dmg:0.56,speed:0.82,desc:'Fewer hits to win and gentler enemy attacks.'},
    {name:'Normal',hp:1,dmg:1,speed:1,desc:'The original five-stage adventure.'},
    {name:'Veteran',hp:1.4,dmg:1.32,speed:1.16,desc:'Faster enemies with more health and damage.'}
  ];
  // Enemy rows are [name, health, movement, damage, reward, collision radius, sprite width, attack type].
  DB.enemies=[
    ['Dewdrop',37,77,10,5,18,53,'leap'],
    ['Duskbat',26,117,8,5,15,59,'lunge'],
    ['Sporecap',54,53,11,7,20,60,'spore'],
    ['Rill Wisp',51,66,12,7,17,49,'bolt'],
    ['Hollow Guard',68,87,13,7,18,62,'swipe'],
    ['Cinder Hound',58,134,15,7,20,72,'lunge'],
    ['Frostbound',104,56,18,10,26,79,'slam'],
    ['Watchful Eye',66,66,15,8,19,60,'eye'],
    ['Gear Knight',94,93,16,9,22,79,'charge']
  ].map(([name,hp,speed,dmg,gold,r,w,attack],id)=>({id,name,hp,speed,dmg,gold,r,w,attack}));
  // Each level contains two waves of short encounters, then a two-phase guardian.
  DB.waves=[
    [[[0,0,1,0],[0,1,0,1],[2,0,1,0]], [[2,0,0,1],[1,0,2,0,1],[2,0,1,1,0]]],
    [[[0,3,4,1],[3,4,1,4],[3,0,3,4,1]], [[1,3,3,4,4],[4,3,4,1,4],[1,3,3,4,4,1]]],
    [[[4,5,2,5],[2,5,4,4,5],[5,4,2,5,2]], [[5,3,4,4,5],[4,2,5,2,4],[5,5,4,5,3,4]]],
    [[[1,6,1,3,6],[4,3,6,1,1],[6,3,3,4,6]], [[6,4,6,1,3],[6,3,3,5,4],[6,5,3,6,5,1]]],
    [[[8,4,7,1,1],[1,8,7,5,8],[8,6,7,3,5,5]], [[8,7,3,5,6,1],[7,1,8,5,4,8],[8,7,6,4,1,5,5]]]
  ];
  DB.bossStats = [
    [1210,68,17,43,148, [0,0,1]],
    [1690,80,20,40,140,[4,3]],
    [2250,94,23,47,165,[5,5,2]],
    [2750,97,25,43,164,[3,6,1]],
    [3580,89,27,45,141,[7,8,8]]
  ];
  DB.roll = object => {
    // Mulberry32. Run-state RNG is separate from cosmetic random numbers.
    let t=object.seed=(object.seed+0x6D2B79F5)>>>0;
    t=Math.imul(t^(t>>>15),t|1);
    t^=t+Math.imul(t^(t>>>7),t|61);
    return ((t^(t>>>14))>>>0)/4294967296;
  };
  DB.sample = (run,options,n) => {
    const pool=options.slice(),out=[];
    for(let i=0;i<n&&pool.length;i++) out.push(pool.splice(Math.floor(DB.roll(run)*pool.length),1)[0]);
    return out;
  };
  DB.offers = run => {
    const all=DB.items.map(i=>i.icon).filter(i=>!run.items.includes(i));
    const offer=DB.sample(run,all,4);
    if(!offer.some(i=>DB.items[i].price<=run.gold)){
      const budget=all.filter(i=>DB.items[i].price<=run.gold);
      if(budget.length)offer[0]=DB.sample(run,budget,1)[0];
    }
    return offer;
  };
  DB.choices = run => {
    const personal=[0,1,2].filter(i=>run.boons[i]<3);
    const shared=[3,4,5].filter(i=>run.boons[i]===0);
    if(!run.level || !shared.length) return personal;
    return [...DB.sample(run,personal,2),...DB.sample(run,shared,1)];
  };
  DB.stats = (run,mastery,hero=run.hero) => {
    const h=DB.heroes[hero];
    const bonus=(id,normal,forged)=>run.items.includes(id)?(DB.isForged(run,id)?forged:normal):0;
    const [life,force,swift,focus,,luck]=mastery;
    return {
      maxHp:h.hp+life*12+run.level*12+bonus(6,50,90),
      speed:h.speed*(1+swift*.04+bonus(1,.15,.22)),
      multiplier:(1+force*.05+run.level*.105)*(1+bonus(0,.25,.4)),
      crit:.05+luck*.03+bonus(7,.2,.32),
      armor:1-(1-h.armor)*(1-bonus(2,.18,.28)),
      cooldown:h.skills.map((s,i)=>s.cd*(1-focus*.04)*(1-bonus(4,.18,.27))*(1-run.boons[i]*.08)).concat(DB.dash.cd*(1-bonus(1,.25,.4))),
      attack:h.attack/(1+bonus(5,.3,.45))
    };
  };
  DB.hasPartner = run => Number.isInteger(run?.partner)&&run.partner>=0&&run.partner<5&&run.partner!==run.hero;
  DB.eachMember = (run,fn) => {
    fn(run.hero,'hp',0);
    if(DB.hasPartner(run))fn(run.partner,'hp2',1);
  };
  DB.newRun = (profile,hero,level,seed=(Math.random()*4294967296)>>>0) => {
    const run={
      hero,partner:profile.partner??null,level,seed,startingLevel:level, difficulty:profile.settings.difficulty, wave:0, phase:'intro',
      kills:0,damage:0,time:0,shards:0, gold:level*84+profile.mastery[4]*15, items:[], forged:[], dodges:0,
      boons:[0,0,0,0,0,0], hp:0, revived:false, revived2:false, attempts:0
    };
    if(!DB.hasPartner(run))run.partner=null;
    DB.eachMember(run,(id,key)=>{run[key]=DB.stats(run,profile.mastery,id).maxHp});
    return run;
  };
})();

// Validate each part of a local save independently. An interrupted trade or a
// damaged checkpoint should never lose the other permanent unlocks.
(() => {
  const int=(n,low=0,high=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(n)&&n>=low&&n<=high;
  const count=n=>int(n)?n:0;
  const ids=(a,n,cap)=>Array.isArray(a)&&a.length===n&&a.every(x=>int(x,0,cap));
  const distinct=a=>new Set(a).size===a.length;
  function checkpoint(profile,c){
    if(!c||!int(c.hero,0,4)||!int(c.level,0,profile.unlocked)||!int(c.startingLevel,0,c.level))return null;
    if(!int(c.seed,0,0xffffffff)||!int(c.difficulty,0,2)||!int(c.wave,0,2))return null;
    if(!Array.isArray(c.items)||c.items.length>6||!ids(c.items,c.items.length,11)||!distinct(c.items))return null;
    if(!ids(c.boons,6,3)||c.boons.slice(3).some(x=>x>1))return null;
    if(c.partner!=null&&!DB.hasPartner(c))return null;
    if(!['intro','battle','boon','shop','victory','ending'].includes(c.phase))return null;
    if((c.phase==='intro'||c.phase==='boon')&&c.wave!==0)return null;
    if(c.phase==='shop'&&c.wave!==1)return null;
    if(['victory','ending'].includes(c.phase)&&c.wave!==2)return null;
    if(c.phase==='ending'&&c.level!==4)return null;
    if(!Number.isFinite(c.time)||c.time<0||!int(c.gold))return null;
    if(!Number.isFinite(c.hp)||(DB.hasPartner(c)&&!Number.isFinite(c.hp2)))return null;
    const run=DB.newRun(profile,c.hero,c.level,c.seed);
    Object.assign(run,{partner:c.partner??null,startingLevel:c.startingLevel,difficulty:c.difficulty,
      phase:c.phase,wave:c.wave,items:c.items.slice(),boons:c.boons.slice(),time:c.time,gold:c.gold,
      kills:count(c.kills),shards:count(c.shards),damage:count(c.damage),attempts:count(c.attempts),
      revived:c.revived===true,revived2:c.revived2===true});
    if(Array.isArray(c.forged))run.forged=run.items.filter(id=>c.forged.includes(id));
    run.dodges=count(c.dodges);
    DB.eachMember(run,(id,key)=>{run[key]=DB.clamp(c[key],1,DB.stats(run,profile.mastery,id).maxHp)});
    if(!DB.hasPartner(run))delete run.hp2;
    if(c.phase==='boon'){
      if(!ids(c.choices,3,5)||!distinct(c.choices)||c.choices.some(i=>c.boons[i]>=(i<3?3:1)))return null;
      run.choices=c.choices.slice();
    }
    if(c.phase==='shop'){
      if(!Array.isArray(c.offers)||c.offers.length!==4||!c.offers.every(i=>int(i,-1,11)))return null;
      const available=c.offers.filter(i=>i!==-1);
      if(!distinct(available)||available.some(i=>c.items.includes(i)))return null;
      run.offers=c.offers.slice();run.rerolls=count(c.rerolls);
    }
    return run;
  }
  DB.readProfile=(saved,reducedMotion=false)=>{
    const profile=DB.defaults(),s=profile.settings;
    if(reducedMotion)s.motion=s.shake=false;
    if(!saved||saved.version!==1)return profile;
    if(int(saved.hero,0,4))profile.hero=saved.hero;
    if(DB.hasPartner({hero:profile.hero,partner:saved.partner}))profile.partner=saved.partner;
    if(int(saved.unlocked,0,4))profile.unlocked=saved.unlocked;
    if(int(saved.level,0,profile.unlocked))profile.level=saved.level;
    profile.shards=count(saved.shards);
    if(Array.isArray(saved.runes))profile.runes=DB.levels.map((_,i)=>saved.runes[i]===true);
    if(ids(saved.mastery,6,5))profile.mastery=saved.mastery.slice();
    if(ids(saved.clears,5,Number.MAX_SAFE_INTEGER))profile.clears=saved.clears.slice();
    profile.wins=count(saved.wins);
    if(int(saved.kit,0,2))profile.kit=saved.kit;
    if(Array.isArray(saved.records))profile.records=profile.records.map((_,i)=>{
      const row=saved.records[i];
      if(!row||!int(row.hero,0,4)||!int(row.score,1,99999999)||!int(row.kit,0,2))return null;
      if((i>=3)!==DB.hasPartner(row))return null;
      return {hero:row.hero,partner:i>=3?row.partner:null,score:row.score,kit:row.kit,kills:count(row.kills),
        chain:count(row.chain),dodges:count(row.dodges),time:DB.clamp(count(row.time),0,90)};
    });
    if(Number.isFinite(saved.best)&&saved.best>0)profile.best=saved.best;
    const settings=saved.settings||{};
    for(const key of ['sound','music','shake','numbers','motion']){
      if(typeof settings[key]==='boolean')s[key]=settings[key];
    }
    if(int(settings.difficulty,0,2))s.difficulty=settings.difficulty;
    if(DB.keyboard.valid(settings.keys))s.keys=settings.keys.slice();
    if(Number.isFinite(settings.volume))s.volume=DB.clamp(settings.volume,0,1);
    if(['low','auto','high'].includes(settings.quality))s.quality=settings.quality;
    profile.checkpoint=checkpoint(profile,saved.checkpoint);
    return profile;
  };
})();
