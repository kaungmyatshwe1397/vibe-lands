'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const {icon, heroes, levels, masteries, num, clamp} = DB;
  const storageKey='duskbound-v1';
  let stored=null,canSave=true,loadWarning='';
  try {
    stored=JSON.parse(localStorage.getItem(storageKey));
  } catch(e){
    if(e instanceof SyntaxError)loadWarning='The saved game was unreadable. Starting a fresh profile.';
    else {canSave=false;loadWarning='Storage is unavailable. Progress will last for this session.'}
  }
  const profile=DB.readProfile(stored,matchMedia('(prefers-reduced-motion: reduce)').matches);
  if(stored?.checkpoint && !profile.checkpoint)loadWarning='Checkpoint unreadable. Your available mastery and stages are still here.';
  const settings=profile.settings;
  let hero=profile.hero,level=profile.level, screen='home', modal='', run=null, sim=null;
  const actions={};
  const save=()=>{
    if(!canSave)return;
    try {
      localStorage.setItem(storageKey,JSON.stringify(profile));
    } catch(e){
      if(canSave) toast('Storage is unavailable. Progress will last for this session.');
      canSave=false;
    }
  };
  let toastTimer;
  function toast(msg){
    clearTimeout(toastTimer);$('toast').textContent=msg;
    $('toast').hidden=false;toastTimer=setTimeout(()=>$('toast').hidden=true,3100);
  }
  if(loadWarning)toast(loadWarning);
  const sound = name=>DB.audio?.play(name);
  const pos=i=>(i%4*100/3)+'% '+(Math.floor(i/4)*100/3)+'%';
  const skillImg = i=>'<span class="skill-art" style="--pos:'+pos(i)+'"></span>';
  const skillButton=(item,i,play=false,seat=0)=>{
    const name=DB.keyboard.keyName(profile,i,seat);
    return '<button data-seat="'+seat+'" class="skill" aria-label="'+item.name+' ('+name+')" data-action="'+(play?'cast':'info')+'" data-i="'+i+'" data-skill="'+i+'">'+skillImg(item.icon)+(play?'<span class="cooldown"></span><span class="timer"></span>':'')+'<span class="keycap">'+name+'</span></button>';
  };
  const allSkills=i=>[...heroes[i].skills,DB.dash];
  const tip=$('tip');
  let tipTarget=null;
  function hideTip(){tip.hidden=true;tipTarget=null}
  function showTip(el){
    if(!el || el.disabled) return;
    let msg=el.dataset.tip;
    if(el.hasAttribute('data-skill')){
      const seat=Number(el.dataset.seat||0);
      const info={...allSkills(screen==='home'?hero:seat?run.partner:run.hero)[el.dataset.skill]};
      info.key=DB.keyboard.keyName(profile,Number(el.dataset.skill),seat);
      const slot=Number(el.dataset.skill);
      if(screen==='arena'&&sim){
        info.cd=+sim.team[seat].stats.cooldown[slot].toFixed(1);
        if(slot<3&&run.boons[slot]){
          info.name+=' · Rank '+run.boons[slot];
          info.text+=' '+DB.boon(sim.team[seat].id,slot).text;
        }
      }else if(slot<3)info.cd=+(info.cd*(1-profile.mastery[3]*.04)).toFixed(1);
      msg='<h3>'+info.name+'</h3><p>'+info.text+'</p><small>'+info.key+' &nbsp; / &nbsp; '+info.cd+'s cooldown</small>';
    }
    if(!msg)return;
    tipTarget=el;
    tip.innerHTML=msg;tip.hidden=false;
    const r=el.getBoundingClientRect();
    const x=r.x+r.width/2-tip.offsetWidth/2;
    tip.style.left=clamp(x,8,innerWidth-tip.offsetWidth-8)+'px';
    const above=r.top-tip.offsetHeight-13;
    tip.style.top=(above<6?r.bottom+14:above)+'px';
  }
  document.addEventListener('pointerover',e=>{
    if(e.pointerType==='touch')return;
    const el=e.target.closest('[data-tip],[data-skill]');
    if(el!==tipTarget){hideTip();if(el)showTip(el)}
  });
  document.addEventListener('focusin',e=>{
    if(e.target.matches(':focus-visible'))showTip(e.target);
  });
  document.addEventListener('focusout',hideTip);
  document.addEventListener('pointerout',e=>{if(tipTarget&&!tipTarget.contains(e.relatedTarget))hideTip()});
  document.addEventListener('click',e=>{
    const btn=e.target.closest('button');
    if(!btn || btn.disabled)return;
    const cmd=btn.dataset.action;
    if(!cmd) return;
    hideTip();
    if(cmd!=='cast' && cmd!=='sound') sound('click');
    actions[cmd]?.(Number(btn.dataset.i||0),btn);
    if(e.detail && btn===document.activeElement)btn.blur();
  });
  document.querySelectorAll('[data-icon]').forEach(el=>el.outerHTML=icon(el.dataset.icon));
  function buildRoster(){
    $('roster').innerHTML=heroes.map((h,i)=>'<button class="portrait" style="--glow:'+h.glow+'" aria-label="'+h.name+', '+h.role+'" data-action="hero" data-i="'+i+'"><span class="crop"><canvas data-face="'+i+'"></canvas></span></button>').join('');
    DB.paintPortraits($('roster'));
  }
  function showHero(i){
    const next=(i+heroes.length)%heroes.length;
    if(profile.partner===next)profile.partner=hero;
    hero=next;
    const current=heroes[hero];
    Array.from($('roster').children).forEach((btn,j)=>{
      btn.setAttribute('aria-pressed',j===hero);
      btn.classList.toggle('selected',j===hero);
      btn.classList.toggle('partner',j===profile.partner);
    });
    $('heroName').textContent=current.name;
    $('role').innerHTML=icon(current.symbol)+current.role;
    $('heroText').textContent=current.text;
    $('skillList').innerHTML=allSkills(hero).map((skill,j)=>(j===3?'<div class="divide"></div>':'')+skillButton(skill,j)).join('');
    DB.setArt(hero);
    DB.restartClass($('profile'),'reveal');
    profile.hero=hero;
    refreshMenu();
  }
  function refreshMenu(){
    const locked=level>profile.unlocked;
    $('stageIndex').innerHTML=(locked?icon('lock')+' ':'')+'Stage '+num(level+1);
    $('levelName').textContent=levels[level].name;
    $('levelPips').innerHTML=levels.map((_,i)=>'<span class="pip '+(i===level?'active':profile.clears[i]?'done':'')+'"></span>').join('');
    $('shardCount').textContent=profile.shards>=10000?Math.floor(profile.shards/1000)+'k':profile.shards;
    $('shards').setAttribute('aria-label',profile.shards+' mastery shards');
    const selected=heroes[hero];
    const hp=selected.hp+profile.mastery[0]*12+level*12;
    const attack=Math.round(selected.power*(1+profile.mastery[1]*.05+level*.105));
    $('heroStats').innerHTML=`<span data-tip="Starting health on this stage">${icon('heart')} ${hp} HP</span>
      <span data-tip="Basic attack damage before critical hits">${icon('swords')} ${attack} per hit</span>
      <span data-tip="Basic attack interval">${icon('hourglass')} ${selected.attack}s</span>
      <span class="range">${selected.reach>200?'Ranged':'Melee'}</span>`;
    const duo=DB.hasPartner(profile);
    $('partyBtn').classList.toggle('paired-up',duo);
    $('partyBtn').querySelector('span').textContent=duo?'2 Players':'Co-op';
    const resume=profile.checkpoint?.hero===hero && profile.checkpoint.level===level &&
      (profile.checkpoint.partner??null)===profile.partner;
    $('start').innerHTML=icon(locked?'lock':resume?'play':'swords')+'<span>'+(locked?'Locked':resume?'Continue':'Start Run')+'</span>';
    $('start').classList.toggle('locked',locked);
    syncAudio();
  }
  function switchLevel(i){
    level=(i+levels.length)%levels.length;
    DB.restartClass($('levelPreview'),'reveal');
    if(level<=profile.unlocked)profile.level=level;
    refreshMenu();save();
  }
  function syncAudio(){
    $('soundBtn').innerHTML=icon(settings.sound?'sound':'mute');
    $('soundBtn').setAttribute('aria-label',$('soundBtn').dataset.tip=settings.sound?'Mute sound':'Enable sound');
    DB.audio?.sync(settings);
  }
  Object.assign(actions,{
    hero:i=>{showHero(i);save();sound('select')},
    prev:()=>switchLevel(level-1),next:()=>switchLevel(level+1),
    sound:()=>{settings.sound=!settings.sound;syncAudio();DB.audio?.unlock();save();sound('click')},
    fullscreen:async()=>{
      try {
        if(document.fullscreenElement) await document.exitFullscreen();
        else await document.documentElement.requestFullscreen();
      } catch {toast('Full screen is unavailable in this window. Try F11.')}
    },
    info:(i,btn)=>showTip(btn)
  });
  document.addEventListener('fullscreenchange',()=>{
    const full=!!document.fullscreenElement;
    $('fullBtn').innerHTML=icon(full?'minimize':'fullscreen');
    $('fullBtn').setAttribute('aria-label',$('fullBtn').dataset.tip=full?'Exit full screen':'Full screen');
    hideTip();
  });
  window.addEventListener('resize',hideTip);
  const {panels,slots,face,art}=DB.views;
  const overlay=$('overlay'),dialog=$('dialog'),arena=$('arena'),field=$('field'),hud=$('hud');
  let renderer=null, last=0, elapsed=0, transition=0, resultDelay=0;
  let mapFocus=level,tab=0, chapter=0, sell=0, chosen=1, parents=[], activeButton=null, pointer=null;
  let stick=null,held=new Set(),incoming=null,survey=null;
  const aims=[null,null];
  let pausedAims;
  const mapKeyFree=()=>!settings.keys.includes('KeyG');
  const exitAllowed=['pause','mastery','settings','guide','intro','replace','stage','survey','sell','resume','restart','chapter','refund','party','files','restore','rushMenu','keys','records'];
  let binding=-1;
  const isDown=code=>code==='Shift'?(held.has('ShiftLeft')||held.has('ShiftRight')):held.has(code);
  function applyKeys(){
    binding=-1;
    clearInput();save();
    const shortcut=hud.querySelector('.hud-survey');
    if(shortcut)shortcut.dataset.tip='Arena map'+(mapKeyFree()?' · G':'');
    document.querySelectorAll('button[data-skill]').forEach(el=>{
      const i=+el.dataset.skill,seat=+el.dataset.seat;
      const key=DB.keyboard.keyName(profile,i,seat);
      el.querySelector('.keycap').textContent=key;
      el.setAttribute('aria-label',el.getAttribute('aria-label').replace(/\([^)]*\)/,'('+key+')'));
    });
    drawPanel();
  }
  const buffered=Array(8).fill(0);
  function clearInput(){
    buffered.fill(0);
    aims.fill(null);held.clear();pointer=null;stick=null;$('stick').hidden=true;
  }
  function drawPanel(){
    hideTip();
    const focus=dialog.contains(document.activeElement)?document.activeElement:null;
    const focusKey=focus?.dataset?.key,focusAction=focus?.dataset?.action, focusIndex=focus?.dataset?.i;
    const name=modal;
    dialog.className='pane '+modal+(screen==='arena'&&DB.hasPartner(run)?' duo':'');
    const context={profile,hero,level,screen,run,sim,tab,chapter,sell,chosen,canSave,incoming,binding,
      mapFocus,pausedAims,mapFrom:parents[parents.length-1],riftGuide:parents.includes('rushMenu')};
    DB.atlas.clear();survey=null;
    dialog.innerHTML=panels[modal](context);
    if(name==='stage')DB.atlas.mount(dialog,context);
    if(name==='survey')survey=DB.survey.mount(dialog,context);
    DB.paintPortraits(dialog);
    dialog.querySelectorAll('canvas[data-entity]').forEach(el=>DB.entityPortrait(el,+el.dataset.entity,+el.dataset.frame));
    if(name==='ending')DB.dawn($('morning'),run,settings.motion);
    // Challenge banners reuse the battle art and load when needed.
    dialog.querySelectorAll('[data-scene]').forEach(el=>{
      DB.load(el.dataset.scene).then(im=>{
        if(!el.isConnected)return;
        el.width=900;el.height=160;
        const c=el.getContext('2d'),scale=im.naturalWidth/900;
        c.imageSmoothingQuality='high';
        c.drawImage(im,0,0,im.naturalWidth,Math.round(160*scale),0,0,900,160);
      }).catch(()=>{});
    });
    if((name==='chapter'||name==='stage')&&!DB.image('boss')) DB.load('boss').then(()=>{
      if(modal===name)dialog.querySelectorAll('canvas[data-entity]').forEach(el=>DB.entityPortrait(el,+el.dataset.entity,+el.dataset.frame));
    }).catch(()=>{});
    if(dialog.querySelector('canvas[data-entity="-1"]')&&!DB.image('heroes')){
      DB.load('heroes').then(()=>{if(modal===name)drawPanel()});
    }
    const next=focusAction&&Array.from(dialog.querySelectorAll('button')).find(b=>
      b.dataset.action===focusAction&&b.dataset.i===focusIndex&&b.dataset.key===focusKey&&!b.disabled);
    (next||dialog).focus({preventScroll:true});
  }
  function panel(name,nest=false){
    if(name==='loading'||name==='stage'||!modal)$('toast').hidden=true;
    if(!modal)activeButton=document.activeElement;
    if(nest && modal)parents.push(modal);
    else parents=[];
    modal=name;
    overlay.hidden=false;
    $('home').inert=arena.inert=true;
    clearInput();
    drawPanel();
    dialog.scrollTop=0;
    DB.restartClass(dialog,'reveal');
    DB.audio?.scene(name==='pause'||parents.includes('pause')?'rest':screen==='home'?'menu':name==='shop'?'market':'rest');
  }
  function dismiss(){
    modal='';parents=[];hideTip();DB.atlas.clear();survey=null;
    overlay.hidden=true;dialog.innerHTML='';
    $('home').inert=arena.inert=false;
    if(activeButton?.isConnected&&activeButton!==document.body)activeButton.focus({preventScroll:true});
    activeButton=null;
    elapsed=0;last=performance.now();clearInput();
  }
  function close(){
    if(parents.length){
      modal=parents.pop();drawPanel();DB.restartClass(dialog,'reveal');
    }else if(modal==='survey'){
      resume();aims[0]=pausedAims[0];aims[1]=pausedAims[1];
    }else if(modal==='pause')resume();
    else if(screen==='arena'&&(modal==='intro'||modal==='resume'))leave();
    else if(screen==='home'){dismiss();refreshMenu()}
  }
  function leave(){
    transition++;resultDelay=0;
    dismiss();screen='home';arena.hidden=true;$('home').hidden=false;
    renderer=null;sim=null;run=null;hud.innerHTML='';
    showHero(profile.hero);switchLevel(profile.level);
    DB.audio?.scene('menu');
  }
  function checkpoint(phase){
    run.phase=phase;
    profile.level=run.level;profile.hero=run.hero;profile.partner=run.partner??null;
    profile.checkpoint=JSON.parse(JSON.stringify(run));save();
  }
  async function prepare(data){
    const token=++transition;
    run=data;sim=null;resultDelay=0;
    panel('loading');
    try{
      await DB.loadStage(run.mode==='rift'?'rift':run.level,run.hero,run.partner);
    }catch(error){
      if(token===transition){leave();toast('Couldn’t load this arena. You can try again with your save intact.')}
      console.error(error);return;
    }
    if(token!==transition)return;
    screen='arena';$('home').hidden=true;arena.hidden=false;hud.innerHTML='';
    arena.classList.toggle('shared',DB.hasPartner(run));
    if(run.mode==='rift'){fight();return}
    renderer=new DB.Renderer(field,settings,run);layoutMap();renderer.draw(null);
    if(run.phase==='battle')panel('resume');
    else panel(run.phase);
  }
  function fresh(h,l){prepare(DB.newRun(profile,h,l))}
  function start(){
    if(level>profile.unlocked){
      actions.stage();return;
    }
    const cp=profile.checkpoint;
    if(cp){
      if(cp.hero===hero&&cp.level===level&&(cp.partner??null)===profile.partner)actions.continueRun();
      else panel('replace');
    }else fresh(hero,level);
  }
  function onEvent(event){
    if(event.type==='rune'&&event.id<levels.length&&!profile.runes[event.id]){
      profile.runes[event.id]=event.discovered=true;
      profile.shards++;run.shards++;sim.run.shards=run.shards;
      if(profile.checkpoint)profile.checkpoint.shards=run.shards;
      save();
    }
    renderer.event(event);
    if(event.type==='riftPhase'&&event.phase===2)DB.audio?.scene('boss',3);
    if(event.type==='end')resultDelay=event.outcome==='defeat'?.84:sim.boss||sim.rush?1.23:.84;
  }
  function fight(){
    if(!run)return;
    if(run.mode!=='rift')checkpoint('battle');
    dismiss();resultDelay=0;elapsed=0;$('toast').hidden=true;
    renderer=new DB.Renderer(field,settings,run);
    sim=new DB.Battle(run,profile.mastery,onEvent);
    buildHUD();layoutMap();updateHUD(true);renderer.draw(sim);
    DB.audio?.scene(run.wave===2||sim.rush?.phase===2?'boss':'fight',sim.rush?3:run.level);
    sound(run.wave===2?'boss':'start');
  }
  function resume(){
    dismiss();
    DB.audio?.scene(run.wave===2||sim.rush?.phase===2?'boss':'fight',sim.rush?3:run.level);
  }
  function pause(){
    if(screen==='arena' && !modal && sim && !sim.outcome)panel('pause');
  }
  function award(){
    resultDelay=0;
    if(sim.rush){
      run=sim.run;
      // One bonus for each complete 30 seconds plus a clear bonus.
      run.shards=Math.floor(sim.rush.frame/1800)*2+(sim.outcome==='victory'?3:0);
      profile.shards+=run.shards;
      sim.rush.best=DB.rift.record(profile,sim);
      save();sound(sim.outcome==='victory'?'victory':'defeat');
      panel('rushResult');return;
    }
    if(sim.outcome==='defeat'){
      sound('defeat');panel('defeat');return;
    }
    run=sim.run;
    const reward=run.wave===2?5+run.level:2;
    profile.shards+=reward;run.shards+=reward;
    DB.eachMember(run,(id,key)=>{
      const max=DB.stats(run,profile.mastery,id).maxHp;
      run[key]=Math.min(max,Math.ceil(run[key]+max*(run[key]>0?.25:.45)));
    });
    sound(run.wave===2?'victory':'reward');
    if(run.wave===0){
      run.choices=DB.choices(run);checkpoint('boon');panel('boon');
    }else if(run.wave===1){
      run.rerolls=0;run.offers=DB.offers(run);checkpoint('shop');panel('shop');
    }else{
      profile.clears[run.level]++;
      profile.unlocked=Math.max(profile.unlocked,Math.min(levels.length-1,run.level+1));
      if(run.level===4){
        profile.wins++;
        if(run.startingLevel===0&&(!profile.best||run.time<profile.best))profile.best=run.time;
      }
      checkpoint('victory');panel('victory');
    }
  }
  function advance(){
    if(run.level>=4)return;
    run.level++;run.wave=0;run.revived=false;
    restoreTeam();run.revived2=false;
    delete run.offers;delete run.choices;
    checkpoint('intro');prepare(run);
  }
  function finish(){
    profile.checkpoint=null;profile.level=0;save();leave();
    toast('Dawn restored! All stages are available for replay.');
  }
  function trade(){
    checkpoint('shop');drawPanel();sound('buy');
  }
  function restoreTeam(){
    DB.eachMember(run,(id,key)=>{run[key]=DB.stats(run,profile.mastery,id).maxHp});
  }
  function setPartner(id){
    profile.partner=id;
    if(screen==='arena'){
      run.partner=id;
      if(DB.hasPartner(run)){
        run.hp2=DB.stats(run,profile.mastery,id).maxHp;
        DB.prepareActor(id);
      }else delete run.hp2;
      arena.classList.toggle('shared',DB.hasPartner(run));
      layoutMap();
    }else showHero(hero);
    save();close();
  }
  function masterUpdate(fn){
    const prior=profile.checkpoint;
    const oldRanks=profile.mastery.slice();
    fn();
    if(prior)DB.eachMember(prior,(id,key)=>{
      const oldHp=DB.stats(prior,oldRanks,id).maxHp;
      const nextHp=DB.stats(prior,profile.mastery,id).maxHp;
      prior[key]=clamp(prior[key]+nextHp-oldHp,1,nextHp);
      if(run)run[key]=prior[key];
    });
    save();refreshMenu();
  }
  Object.assign(actions,{
    start,close,leave,pause,resume,fight,advance,finish,
    rushMenu:()=>panel('rushMenu'),
    records:()=>{tab=DB.hasPartner(profile)?1:0;panel('records',true)},
    startRush:()=>prepare(DB.rift.create(profile)),
    switchKit:()=>{leave();panel('rushMenu')},
    kit:i=>{if(DB.rift.kits[i]){profile.kit=i;save();drawPanel();sound('select')}},
    guide:()=>{tab=0;panel('guide',true)},
    chapter:i=>{chapter=i;panel('chapter',true)},
    settings:()=>panel('settings',true),
    keys:()=>{binding=-1;panel('keys',true)},
    resetKeys:()=>{settings.keys=DB.keyboard.defaults();applyKeys();sound('select')},
    bindKey:i=>{binding=binding===i?-1:i;drawPanel()},
    files:()=>panel('files',true),
    exportFile:()=>{
      const file=new Blob([JSON.stringify({game:'Duskbound',profile},null,2)],{type:'application/json'});
      const link=document.createElement('a');
      link.href=URL.createObjectURL(file);link.download='Duskbound-save.json';
      document.body.append(link);link.click();link.remove();
      setTimeout(()=>URL.revokeObjectURL(link.href),30000);
    },
    pickFile:()=>{$('restoreFile').value='';$('restoreFile').click()},
    restoreFile:()=>{
      if(!incoming||screen!=='home'||modal!=='restore')return;
      Object.assign(settings,incoming.settings);
      Object.assign(profile,incoming,{settings});
      incoming=null;
      hero=profile.hero;level=profile.level;
      dismiss();showHero(hero);save();
      toast(canSave?'Save imported. Welcome back!':'Imported for this session. Export your save before closing.');
    },
    party:()=>{chosen=DB.hasPartner(profile)?profile.partner:(profile.hero+1)%heroes.length;panel('party',true)},
    pickPartner:i=>{if(i!==profile.hero){chosen=i;drawPanel();sound('select')}},
    solo:()=>setPartner(null),
    duo:()=>setPartner(chosen),
    mastery:()=>panel('mastery',true),
    survey:()=>{
      if(!modal&&sim&&!sim.outcome)mapFocus=sim.land.id;
      else if(modal!=='stage')return;
      pausedAims=aims.slice();
      panel('survey',true);sound('map');
    },
    removePin:()=>survey?.reset(),
    mapSeat:i=>survey?.pick(i),
    goToPin:()=>{
      if(!survey||!sim||sim.outcome)return;
      const goals=survey.goals;
      resume();
      for(const p of sim.team)if(p.hp>0)aims[p.seat]=goals[p.seat];
    },
    stage:()=>{
      if(screen==='arena'&&(run.mode==='rift'||!['pause','intro','victory'].includes(modal)))return;
      mapFocus=screen==='home'?level:Math.min(run.level+(modal==='victory'?1:0),levels.length-1);
      panel('stage',true);sound('map');
    },
    tab:i=>{tab=i;drawPanel()},
    pickLevel:i=>{
      if(modal!=='stage'||!levels[i]||i===mapFocus)return;
      mapFocus=i;DB.atlas.select(i);sound('select');
    },
    chooseLevel:()=>{
      if(modal!=='stage'||screen!=='home'||mapFocus>profile.unlocked)return;
      close();switchLevel(mapFocus);
    },
    travel:()=>{
      if(modal!=='stage'||mapFocus>profile.unlocked)return;
      if(screen==='home'){actions.chooseLevel();start()}
      else if(parents[parents.length-1]==='victory'&&mapFocus===run.level+1)advance();
    },
    newRun:()=>fresh(hero,level),
    continueRun:()=>{
      const cp=profile.checkpoint;
      profile.hero=cp.hero;profile.partner=cp.partner??null;profile.level=cp.level;
      prepare(JSON.parse(JSON.stringify(cp)));
    },
    restartPrompt:()=>panel('restart',true),
    restart:()=>fresh(run.hero,run.startingLevel),
    choose:id=>{
      if(modal!=='boon'||!run.choices.includes(id))return;
      run.boons[id]++;run.wave=1;delete run.choices;
      fight();
    },
    boss:()=>{run.wave=2;delete run.offers;fight()},
    retry:()=>{run.attempts++;restoreTeam();fight()},
    ending:()=>{checkpoint('ending');panel('ending');sound('victory')},
    buy:id=>{
      const item=DB.items[id];
      if(modal!=='shop'||!item||!run.offers.includes(id)||run.items.includes(id))return;
      if(run.items.length>=6){toast('Bag full. Sell an item to make room.');return}
      if(run.gold<item.price){toast('You need '+(item.price-run.gold)+' more gold.');return}
      run.gold-=item.price;
      run.items.push(id);if(id===6)DB.eachMember(run,(i,key)=>{run[key]+=50});
      run.offers[run.offers.indexOf(id)]=-1;
      trade();
    },
    roll:()=>{
      const price=run.rerolls===0?0:15;
      if(run.gold<price)return;
      run.rerolls++;run.gold-=price;
      run.offers=DB.offers(run);trade();
    },
    sellPrompt:i=>{sell=i;panel('sell',true)},
    forge:()=>{
      if(modal!=='sell'||!DB.forge(run,sell))return;
      close();trade();
      sound('forge');
      const gear=dialog.querySelector('[data-action=sellPrompt][data-i="'+sell+'"]');
      if(gear&&settings.motion)DB.restartClass(gear,'tempered');
      toast('Forged '+DB.items[sell].name+'!');
    },
    sell:()=>{
      const idx=run.items.indexOf(sell);
      if(idx<0)return;
      run.gold+=DB.sellValue(run,sell);
      run.items.splice(idx,1);
      run.forged=run.forged.filter(id=>id!==sell);
      DB.eachMember(run,(id,key)=>{run[key]=Math.min(run[key],DB.stats(run,profile.mastery,id).maxHp)});
      close();trade();
    },
    slot:(i,btn)=>showTip(btn),
    heal:()=>{
      if(run.gold<25)return;
      let needed=false;
      DB.eachMember(run,(id,key)=>{if(run[key]<DB.stats(run,profile.mastery,id).maxHp)needed=true});
      if(!needed)return;
      restoreTeam();run.gold-=25;trade();
    },
    upgrade:i=>{
      const cost=DB.rankCost(profile.mastery[i]);
      if(!cost){toast('This mastery is at its highest rank.');return}
      if(profile.shards<cost){toast('Earn '+(cost-profile.shards)+' more shard'+(cost-profile.shards===1?'':'s')+' to upgrade.');return}
      masterUpdate(()=>{profile.shards-=cost;profile.mastery[i]++});
      drawPanel();sound('master');
    },
    refundPrompt:()=>panel('refund',true),
    refund:()=>{
      masterUpdate(()=>{
        profile.mastery.forEach(n=>{for(let i=0;i<n;i++)profile.shards+=DB.rankCost(i)});
        profile.mastery.fill(0);
      });close();
    },
    toggle:(i,el)=>{
      const key=el.dataset.key;
      settings[key]=!settings[key];syncAudio();
      if(key==='sound')DB.audio?.unlock();
      save();drawPanel();
    },
    quality:i=>{settings.quality=['low','auto','high'][i];save();drawPanel();renderer?.resize();renderer?.draw(sim)},
    difficulty:i=>{settings.difficulty=i;save();drawPanel()},
    cast:(i,el)=>cast(i,Number(el.dataset.seat||0))
  });
  $('restoreFile').addEventListener('change',async e=>{
    const file=e.target.files[0];
    if(!file||modal!=='files')return;
    try{
      if(file.size>32768)throw new Error();
      const data=JSON.parse(await file.text());
      if(modal!=='files'||screen!=='home')return;
      if(data?.game!=='Duskbound'||data.profile?.version!==1)throw new Error();
      const raw=data.profile,p=DB.readProfile(raw);
      if(p.hero!==raw.hero||p.shards!==raw.shards||p.unlocked!==raw.unlocked||
         p.level!==raw.level||p.partner!==(raw.partner??null)||
         !Array.isArray(raw.mastery)||raw.mastery.length!==p.mastery.length||
         p.mastery.some((rank,i)=>raw.mastery[i]!==rank)||
         (raw.checkpoint&&!p.checkpoint))throw new Error();
      incoming=p;panel('restore',true);
    }catch{
      incoming=null;toast('Couldn’t read this file. Choose an exported Duskbound save.');
    }
  });
  dialog.addEventListener('input',e=>{
    if(e.target.id==='volume'){
      settings.volume=Number(e.target.value)/100;syncAudio();save();
    }
  });
  overlay.addEventListener('click',e=>{if(e.target===overlay&&exitAllowed.includes(modal))close()});
  let dom={};
  // On a tall display the map is cropped horizontally. Use the very same
  // transform for pointer targets, camera movement and offscreen indicators.
  let viewWidth=1280, cameraLeft=0;
  function layoutMap(){
    const rect=field.getBoundingClientRect();
    viewWidth=rect.height>0?Math.min(1280,720*rect.width/rect.height):1280;
    followHero();
  }
  function followHero(){
    const focus=sim?.player.x||640;
    cameraLeft=clamp(focus-viewWidth/2,0,1280-viewWidth);
    if(viewWidth<1279){
      field.style.objectPosition=(100*cameraLeft/(1280-viewWidth))+'% 50%';
    }else if(field.style.objectPosition)field.style.objectPosition='';
    if(renderer){renderer.cameraLeft=cameraLeft;renderer.viewWidth=viewWidth}
  }
  window.addEventListener('resize',layoutMap);
  function buildHUD(){
    const h=heroes[run.hero],l=levels[run.level];
    hud.classList.toggle('duo',sim.duo);
    hud.classList.toggle('rush-hud',!!sim.rush);
    hud.innerHTML=`<div class="hud-player hud-block">
        ${face(run.hero)}
        <div><div class="hud-name"><span>${h.name}</span><small id="hpText"></small></div>
          <div class="meter"><i id="hpBar"></i><i id="shieldBar"></i></div>
          <div class="effects" id="status"></div></div>
      </div>
      <div class="hud-center ${sim.boss?'boss':''}">
        <div class="hud-stage">${sim.boss?'Guardian': 'Stage '+num(run.level+1)+' &nbsp;·&nbsp; '+l.name}</div>
        <h3>${sim.boss?l.boss:'Wave '+(run.wave+1)+' <small>/ 3</small>'}</h3>
        ${sim.boss?'<div class="meter"><i id="bossBar"></i></div>':'<div id="waveProgress"></div>'}
      </div>
      <div class="hud-top">
        <div class="hud-block tally">${icon('skull')}<span id="killCount"></span><i></i>${icon('coin','gold')}<span id="battleGold"></span></div>
        <button data-action="survey" class="top-button hud-survey" aria-label="Arena map" data-tip="Arena map${mapKeyFree()?' · G':''}">${icon('map')}</button>
        <button data-action="pause" class="top-button" aria-label="Pause" data-tip="Pause · Esc">${icon('pause')}</button>
      </div>
      <div class="hud-items"><div class="eyebrow">${icon('bag')} Items</div>
        <div class="inventory">${slots(run)}</div></div>
      <div class="hud-skills skills">${allSkills(run.hero).map((s,i)=>(i===3?'<div class="divide"></div>':'')+skillButton(s,i,true)).join('')}</div>
      <button class="hud-help" data-action="pause" aria-label="Controls and pause"><span>${icon('book')} Controls</span><kbd>Esc</kbd></button>
      <div class="wave-flash" aria-hidden="true">${sim.boss?'Guardian Awakened':'Wave '+(run.wave+1)}<span>${sim.boss?l.boss:'Defeat all enemies'}</span></div>`;
    if(sim.duo){
      hud.insertAdjacentHTML('beforeend',`<div class="hud-player hud-second hud-block">
        ${face(run.partner)}
        <div><div class="hud-name"><span>${heroes[run.partner].name}</span><small id="hpText2"></small></div>
          <div class="meter"><i id="hpBar2"></i><i id="shieldBar2"></i></div>
          <div class="effects" id="status2"></div></div></div>
          <div class="hud-skills hud-second skills">${allSkills(run.partner).map((s,i)=>(i===3?'<div class="divide"></div>':'')+skillButton(s,i,true,1)).join('')}</div>`);
    }
    if(sim.rush){
      hud.querySelector('.hud-center').innerHTML=`<div class="hud-stage" id="riftPhase">Rift Rush</div>
          <h3 id="riftClock">1:30</h3>
          <div class="chain-line"><span id="comboLabel">1×</span>
            <div class="chain-meter"><i id="comboMeter"></i></div>
            <small id="comboCount"></small></div>`;
      hud.querySelector('.tally').innerHTML=`${icon('skull')}<span id="killCount"></span><i></i>${icon('crown','gold')}<span id="battleScore"></span><div id="medalGoal"><div id="medalFill"></div><div id="medalName"></div></div>`;
      hud.querySelector('.wave-flash').innerHTML='Rift Rush<span>Survive for 90 seconds</span>';
      hud.querySelector('.hud-items .eyebrow').innerHTML=icon('bag')+DB.rift.kits[run.kit].name;
      hud.querySelectorAll('.slot.empty').forEach(n=>n.remove());
    }
    DB.paintPortraits(hud);
    dom={};
    for(const el of hud.querySelectorAll('[id]'))dom[el.id]=el;
    dom.skills=Array.from(hud.querySelectorAll('.skill'),el=>{
      const i=Number(el.dataset.skill);
      if(i<3&&run.boons[i]){
        el.dataset.rank='◆'.repeat(run.boons[i]);
        el.setAttribute('aria-label',el.getAttribute('aria-label')+', rank '+run.boons[i]);
      }
      return {el,cool:el.querySelector('.cooldown'),timer:el.querySelector('.timer')};
    });
  }
  function setText(el,value){if(el.textContent!==String(value))el.textContent=value}
  function updateHUD(force=false){
    if(!sim||!dom.hpText)return;
    for(const p of sim.team){
      const max=p.stats.maxHp,suffix=p.seat?'2':'';
      setText(dom['hpText'+suffix],Math.ceil(p.hp)+' / '+max);
      dom['hpBar'+suffix].style.width=(p.hp/max*100)+'%';
      dom['hpBar'+suffix].classList.toggle('low',p.hp<max*.27);
      dom['shieldBar'+suffix].style.width=(p.shield/max*100)+'%';
      const statuses=[];
      if(p.hp<=0)statuses.push('Fallen');
      else{
        if(p.shield>0)statuses.push('Guard +'+p.shield);
        if(p.slow>0)statuses.push('Chilled');
        if(p.cloak>0)statuses.push('Hidden');
        if(p.fury>0)statuses.push('Fortified');
      }
      setText(dom['status'+suffix],statuses.join(' · '));
    }
    setText(dom.killCount,sim.run.kills);
    if(sim.rush){
      const a=sim.rush,left=DB.rift.timeLeft(a);
      if(dom.battleScore.dataset.score!==String(a.score)){
        dom.battleScore.dataset.score=a.score;
        setText(dom.battleScore,a.score.toLocaleString('en-US'));
        const progress=DB.rift.progress(a.score);
        setText(dom.medalName,progress.goal?progress.name+' · '+progress.goal/1000+'k':progress.name+' ★');
        dom.medalFill.style.transform='scaleX('+progress.percent+')';
        dom.medalGoal.style.color=progress.color;
        const medal=DB.rift.medal(a.score);
        if(medal!==dom.medalGoal.dataset.medal){
          if(dom.medalGoal.dataset.medal&&settings.motion)DB.restartClass(dom.battleScore,'earned');
          dom.medalGoal.dataset.medal=medal;
        }
      }
      setText(dom.riftClock,DB.views.time(left));
      setText(dom.riftPhase,['Rift Rush','Rift Rush · Surge','Rift Rush · Overload'][a.phase]);
      setText(dom.comboCount,a.chain+' chain');
      setText(dom.comboLabel,a.multiplier+'×');
      dom.riftClock.classList.toggle('urgent',left<=10);
      dom.comboMeter.style.transform='scaleX('+Math.max(0,(a.expires-a.frame)/240)+')';
    }else setText(dom.battleGold,sim.run.gold);
    if(sim.boss)dom.bossBar.style.width=(sim.boss.hp/sim.boss.max*100)+'%';
    else if(!sim.rush)setText(dom.waveProgress,Math.min(sim.total,sim.run.kills-sim.initialKills)+' / '+sim.total+' slain');
    for(const p of sim.team)for(let i=0;i<4;i++){
      const remaining=p.cool[i], maximum=p.stats.cooldown[i];
      const obj=dom.skills[i+p.seat*4];
      if(!force&&remaining===0&&!obj.active)continue;
      if(obj.active && remaining===0 && settings.motion){
        obj.el.animate([{filter:'brightness(2.1)'},{filter:'brightness(1)'}],{duration:290,easing:'ease-out'});
      }
      obj.active=remaining>0;
      obj.el.classList.toggle('cooling',obj.active);
      obj.cool.style.height=(100*remaining/maximum)+'%';
      setText(obj.timer,remaining ? remaining<=1?Math.max(.1,remaining).toFixed(1):Math.ceil(remaining) : '');
    }
  }

  const axes=(seat=0)=>{
    const keys=settings.keys;
    const dir=i=>Number(isDown(keys[8+seat*4+i])||(!sim.duo&&isDown(keys[12+i])));
    const x=dir(3)-dir(1),y=dir(2)-dir(0);
    return seat?{x,y,point:aims[seat]}:{x:x||stick?.dx||0,y:y||stick?.dy||0,point:aims[0]};
  };
  function cast(i,seat=0){
    if(!sim||screen!=='arena'||modal||sim.outcome)return;
    const index=seat*4+i,p=sim.team[seat];
    if(!p||p.hp<=0)return;
    if(sim.cast(i,axes(seat),seat)){
      if(i===3&&(seat||pointer===null))aims[seat]=null;
      buffered[index]=0;updateHUD();
    }else if(p.cool[i]<=.2 && Math.max(p.blink,p.dash)<=.22){
      // Accept presses made a fraction before recovery or the end of a dash.
      buffered[index]=sim.clock+.235;
    }
  }
  function flushCasts(){
    for(const p of sim.team){
      if(p.dash>0||p.blink>0||p.hp<=0)continue;
      for(let i=0;i<4;i++){
        const k=i+4*p.seat;
        if(p.cool[i]<=.001&&(buffered[k]>sim.clock||(i<3&&isDown(settings.keys[k])))){
          buffered[k]=0;
          if(sim.cast(i,axes(p.seat),p.seat)&&i===3&&(p.seat||pointer===null))aims[p.seat]=null;
        }
      }
    }
  }
  window.addEventListener('keydown',e=>{
    if(e.metaKey||e.ctrlKey||e.altKey)return;
    if(modal){
      if(modal==='keys'&&binding>=0){
        if(e.code==='Tab'){binding=-1;drawPanel()}
        else{
          e.preventDefault();
          if(e.repeat)return;
          if(e.code==='Escape'){binding=-1;drawPanel();return}
          if(DB.keyboard.assign(settings.keys,binding,DB.keyboard.normalize(e.code))){
            sound('select');applyKeys();
          }else{
            dialog.querySelector('[role=status]').textContent='That key is reserved. Try another key or press Esc to cancel.';
          }
          return;
        }
      }
      if(e.code==='Escape'&&['boon','shop','victory','defeat','rushResult'].includes(modal)){
        e.preventDefault();if(!e.repeat)leave();return;
      }
      if((e.code==='Escape'||(e.code==='KeyP'&&modal==='pause'))&&exitAllowed.includes(modal)){e.preventDefault();if(!e.repeat)close();return}
      if(e.code==='Tab'){
        const buttons=Array.from(dialog.querySelectorAll('button:enabled,input'));
        const idx=buttons.indexOf(document.activeElement);
        if(buttons.length && (idx<0||(!e.shiftKey&&idx===buttons.length-1)||(e.shiftKey&&idx===0))){
          buttons[e.shiftKey?buttons.length-1:0].focus();e.preventDefault();
        }
      }
      if(e.target.matches('input,select,textarea'))return;
      if(modal==='survey'){
        if(e.code==='KeyG'&&mapKeyFree()){e.preventDefault();if(!e.repeat)close();return}
        if(survey?.key(e)){e.preventDefault();return}
      }
      if(modal==='stage'){
        const d=({ArrowLeft:-1,ArrowUp:-1,ArrowRight:1,ArrowDown:1})[e.code];
        if(d||/^[1-5]$/.test(e.key)){
          e.preventDefault();
          if(!e.repeat){
            actions.pickLevel(d?(mapFocus+d+levels.length)%levels.length:+e.key-1);
            dialog.querySelector('.chart-node[aria-pressed=true]')?.focus({preventScroll:true});
          }
          return;
        }
        if(e.code==='Enter'&&e.target.matches('.chart-node')){
          e.preventDefault();
          if(!e.repeat){
            if(+e.target.dataset.i!==mapFocus)actions.pickLevel(+e.target.dataset.i);
            else dialog.querySelector('[data-default]:enabled')?.click();
          }
          return;
        }
        if(e.code==='KeyG'){e.preventDefault();if(!e.repeat)close();return}
      }
      if(e.code==='KeyG'&&['pause','intro','victory'].includes(modal)&&run.mode!=='rift'){
        e.preventDefault();if(!e.repeat)actions.stage();return;
      }
      if(modal==='party'&&['1','2','3','4','5'].includes(e.key)&&!e.repeat){actions.pickPartner(+e.key-1);e.preventDefault()}
      if(modal==='rushMenu'&&['1','2','3'].includes(e.key)&&!e.repeat){actions.kit(+e.key-1);e.preventDefault()}
      if(modal==='boon'&&['1','2','3'].includes(e.key)&&!e.repeat){actions.choose(run.choices[+e.key-1]);e.preventDefault()}
      if(e.code==='Enter'&&!e.repeat&&!e.target.matches('button')){e.preventDefault();dialog.querySelector('[data-default]')?.click()}
      return;
    }
    if(screen==='home'){
      if(e.repeat)return;
      if(e.code==='ArrowLeft'||e.code==='ArrowRight')actions.hero(hero+(e.code==='ArrowLeft'?-1:1));
      else if(['1','2','3','4','5'].includes(e.key))actions.hero(+e.key-1);
      else if(e.key==='Enter'&&!e.repeat&&!e.target.matches('button'))start();
      else if(e.code==='KeyM'&&!e.repeat)actions.mastery();
      else if(e.code==='KeyT'&&!e.repeat)actions.rushMenu();
      else if(e.code==='KeyG'&&!e.repeat)actions.stage();
      else return;
    }else{
      if(e.code==='Escape'||e.code==='KeyP'){if(!e.repeat)pause()}
      else if(e.code==='KeyG'&&mapKeyFree()){if(!e.repeat)actions.survey()}
      else {
        const k=settings.keys.indexOf(DB.keyboard.normalize(e.code));
        if(k<0||(!sim?.duo&&k>=4&&k<8))return;
        if(k>=8){
          held.add(e.code);aims[sim?.duo&&k>=12?1:0]=null;
        }else if(!e.repeat){
          held.add(e.code);cast(k%4,k<4?0:1);
        }
      }
    }
    e.preventDefault();
  });
  window.addEventListener('keyup',e=>held.delete(e.code));
  const autoPause=()=>{
    clearInput();
    if(!modal&&sim&&screen==='arena')pause();
    DB.audio?.hidden(document.hidden);
  };
  window.addEventListener('blur',autoPause);
  document.addEventListener('visibilitychange',autoPause);
  field.addEventListener('contextmenu',e=>e.preventDefault());
  function locate(e){
    const box=field.getBoundingClientRect();
    return DB.land.resolve(sim.land,{
      x:clamp(cameraLeft+(e.clientX-box.left)*viewWidth/box.width,DB.bounds.x,DB.bounds.right),
      y:clamp((e.clientY-box.top)*720/box.height,DB.bounds.y,DB.bounds.bottom)
    },DB.land.clearance+1);
  }
  field.addEventListener('pointerdown',e=>{
    if(!sim||modal||sim.outcome)return;
    field.setPointerCapture(e.pointerId);
    pointer=e.pointerId;
    aims[0]=locate(e);
    if(e.pointerType==='touch'){
      stick={x:e.clientX,y:e.clientY,dx:0,dy:0};
    }
    e.preventDefault();
  });
  field.addEventListener('pointermove',e=>{
    if(e.pointerId!==pointer||!sim||modal)return;
    if(stick){
      const x=e.clientX-stick.x,y=e.clientY-stick.y;
      const len=Math.hypot(x,y);
      if(len>10||stick.drag){
        stick.drag=true;aims[0]=null;
        const pad=$('stick'),rect=arena.getBoundingClientRect();
        pad.style.left=(stick.x-rect.left)+'px';pad.style.top=(stick.y-rect.top)+'px';pad.hidden=false;
        stick.dx=len>6?x/len:0;stick.dy=len>6?y/len:0;
        pad.firstElementChild.style.transform='translate('+stick.dx*21+'px,'+stick.dy*21+'px)';
      }
    }else aims[0]=locate(e);
  });
  const release=e=>{
    if(e.pointerId===pointer){
      if(stick?.drag||e.type==='pointercancel')aims[0]=null;
      pointer=null;stick=null;$('stick').hidden=true;
    }
  };
  field.addEventListener('pointerup',release);field.addEventListener('pointercancel',release);
  const tick=ms=>{
    requestAnimationFrame(tick);
    if(document.hidden)return;
    const delta=last?Math.min((ms-last)/1000,.1):0;
    last=ms;
    if(modal==='stage'){DB.atlas.tick(ms);return}
    if(screen==='home'){
      if(!modal)DB.skyTick(ms,settings.motion,profile.clears);
      return;
    }
    if(!sim||modal||!renderer)return;
    if(!sim.outcome){
      elapsed+=Math.max(0,delta);
      while(elapsed>=1/60&&!sim.outcome){
        flushCasts();
        sim.step(1/60,axes(),sim.duo?axes(1):undefined);elapsed-=1/60;
      }
      for(const p of sim.team){
        const aim=aims[p.seat];
        if(aim&&(p.hp<=0||Math.hypot(aim.x-p.x,aim.y-p.y)<7))aims[p.seat]=null;
      }
    }
    if(sim.outcome){
      if(!resultDelay)resultDelay=sim.boss?1.2:.82;
      resultDelay-=delta;
    }
    renderer.advance(Math.max(0,delta));
    if(viewWidth<1279)followHero();
    renderer.draw(sim,aims[0],aims[1]);
    if(renderer.frame%2===0||sim.outcome)updateHUD();
    if(settings.quality==='auto'&&!renderer.low){
      renderer.slowFrames=clamp(renderer.slowFrames+(delta>.027?2:-1),0,40);
      if(renderer.slowFrames>=40)renderer.resize();
    }
    if(sim.outcome&&resultDelay<=0)award();
  };
  buildRoster();showHero(hero);
  DB.load('heroes').then(()=>{
    DB.paintPortraits(document);
    DB.setArt(hero);
    // The first screen needs just one sheet. Fetch stage art while the player chooses.
    const preload=()=>DB.loadStage(level,hero).catch(()=>{});
    if('requestIdleCallback' in window)requestIdleCallback(preload,{timeout:1300});
    else setTimeout(preload,550);
  }).catch(()=>toast('The hero artwork could not load. Reopen the game to retry.'));
  requestAnimationFrame(tick);
})();
