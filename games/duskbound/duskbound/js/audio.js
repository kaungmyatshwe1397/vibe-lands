'use strict';
(() => {
  // Small Web Audio score and sound bank. No network requests, samples or
  // autoplay. Voices are scheduled by the audio clock and end on their own.
  let ctx,out,fx,music,echo,white,prefs,clock;
  let scene='menu',stage=0,beat=0,next=0,hidden=false;
  const fired={};
  const freq=n=>440*Math.pow(2,(n-69)/12);
  const gain=(dest,volume)=>{
    const node=ctx.createGain();
    node.gain.value=volume;node.connect(dest);return node;
  };
  function set(node,v){
    node.gain.setTargetAtTime(v,ctx.currentTime,.035);
  }
  function unlock(){
    if(!prefs?.sound||hidden)return;
    if(!ctx){
      const Engine=window.AudioContext||window.webkitAudioContext;
      if(!Engine)return;
      try{ctx=new Engine({latencyHint:'interactive'})}catch{return}
      const comp=ctx.createDynamicsCompressor();
      comp.threshold.value=-14;comp.knee.value=14;comp.ratio.value=4;
      comp.connect(ctx.destination);
      out=gain(comp,0);fx=gain(out,.84);music=gain(out,.72);
      echo=ctx.createDelay(.7);echo.delayTime.value=.32;
      echo.connect(gain(music,.23));
      const feedback=gain(echo,.27);
      echo.connect(feedback);
      white=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);
      const a=white.getChannelData(0);
      for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;
      clock=setInterval(schedule,90);
      sync(prefs);
    }
    if(ctx.state==='suspended')ctx.resume().catch(()=>{});
  }
  function sync(settings){
    prefs=settings;
    if(ctx){
      set(out,prefs.sound&&!hidden?prefs.volume*.77:0);
      set(music,prefs.music?(scene==='rest'?.42:.72):0);
      if(prefs.sound&&!hidden&&ctx.state==='suspended')ctx.resume().catch(()=>{});
    }
  }
  function tone(at,type,from,to,duration,level,attack=.005,dest=fx,delay=false){
    const source=ctx.createOscillator(),envelope=gain(dest,0);
    if(delay)envelope.connect(echo);
    source.type=type;source.frequency.setValueAtTime(from,at);
    if(to && to!==from)source.frequency.exponentialRampToValueAtTime(to,at+duration);
    envelope.gain.setValueAtTime(.0001,at);
    envelope.gain.exponentialRampToValueAtTime(level,at+attack);
    envelope.gain.exponentialRampToValueAtTime(.0001,at+duration);
    source.connect(envelope);source.start(at);source.stop(at+duration+.012);
  }
  function noise(at,duration,from,to,level,dest=fx){
    const source=ctx.createBufferSource(),band=ctx.createBiquadFilter(),env=gain(dest,0);
    source.buffer=white;
    band.type='bandpass';band.Q.value=.68;
    band.frequency.setValueAtTime(from,at);band.frequency.exponentialRampToValueAtTime(to,at+duration);
    env.gain.setValueAtTime(.0001,at);env.gain.exponentialRampToValueAtTime(level,at+.012);
    env.gain.exponentialRampToValueAtTime(.0001,at+duration);
    source.connect(band);band.connect(env);
    source.start(at);source.stop(at+duration+.01);
  }
  function bell(at,n,level=.13,duration=.65,dest=fx,verb=false){
    const f=freq(n);
    tone(at,'sine',f,f,duration,level,.008,dest,verb);
    tone(at,'sine',2.005*f,2*f,duration*.42,level*.3,.003,dest);
    tone(at,'triangle',.5*f,.5*f,duration*.53,level*.23,.004,dest);
  }
  const throttles={boom:.13,hit:.058,down:.05,warning:.16,warn:.23,shoot:.15,beam:.15,master:.05,zap:.1};
  function play(name){
    if(!ctx||!prefs.sound||!prefs.volume||hidden)return;
    const t=ctx.currentTime+.003;
    if(fired[name]!=null&&t-fired[name]<(throttles[name]||.036))return;
    fired[name]=t;
    const line=(notes,delay=.08,level=.15,duration=.72)=>notes.forEach((n,i)=>bell(t+i*delay,n,level,duration));
    const curve=(from,to,d,v,type='sine',offset=0)=>tone(t+offset,type,from,to,d,v);
    const air=(from,to,d,v)=>noise(t,d,from,to,v);
    switch(name){
      case 'click':curve(510,317,.068,.115,'triangle');curve(1140,811,.069,.048);break;
      case 'select':line([67+stage,74+stage],.057,.088,.28);break;
      case 'start':line([50,57,62,65,69,74],.064,.12,.94);break;
      case 'swing':air(2388,215,.18,.36);curve(340,66,.16,.075,'triangle');break;
      case 'hit':air(1604,95,.106,.38);curve(153+Math.random()*35,55,.095,.16,'triangle');break;
      case 'crit':air(3700,213,.16,.47);curve(236,66,.15,.19);bell(t,83,.06,.31);break;
      case 'forge':air(5700,660,.28,.26);curve(231,63,.19,.143);line([74,81,86],.12,.14,.77);break;
      case 'cover':air(2330,150,.13,.18);curve(160,65,.16,.07,'triangle');break;
      case 'rune':line([64,71,76,83],.077,.115,.68);air(640,4100,.31,.18);break;
      case 'map':line([62,69,73],.08,.08,.6);break;
      case 'counter':air(250,3200,.21,.2);curve(278,1100,.18,.12,'triangle');bell(t+.09,84,.09,.52);break;
      case 'dash':air(334,2600,.225,.34);curve(280,94,.23,.09);break;
      case 'hurt':curve(165,47,.25,.23,'triangle');curve(213,63,.17,.085,'sawtooth');air(608,155,.12,.45);break;
      case 'block':bell(t,72,.13,.4);curve(513,382,.13,.1,'square');break;
      case 'heal':line([72,76,79,84],.06,.079,.5);break;
      case 'down':curve(186,51,.1,.24);bell(t+.06,79+Math.floor(Math.random()*2)*5,.069,.22);break;
      case 'strike':air(560,3600,.33,.31);curve(138,641,.22,.109,'triangle');break;
      case 'guard':line([62,69,74],.055,.095,.58);curve(120,264,.39,.086);break;
      case 'ultimate':air(80,3200,.73,.34);line([50,62,65,69,74],.06,.12,1.24);curve(52,38,.68,.29);break;
      case 'arrow':air(4080,936,.13,.24);curve(822,305,.12,.061,'triangle');break;
      case 'magic':curve(474,1225,.2,.083);bell(t,74,.057,.22);break;
      case 'warn':curve(263,172,.25,.06,'triangle');break;
      case 'rush':air(910,207,.2,.23);break;
      case 'shoot':curve(366,157,.18,.081);break;
      case 'beam':air(4600,363,.45,.235);curve(1046,160,.35,.087,'triangle');break;
      case 'fall':air(192,1550,.46,.42);curve(561,64,.49,.15);break;
      case 'boom':air(880,50,.46,.53);curve(129,39,.42,.36);break;
      case 'crash':air(1800,44,.91,.49);curve(142,28,1.15,.29);break;
      case 'zap':air(4787,315,.125,.38);curve(1090,147,.132,.079,'sawtooth');break;
      case 'buy':line([79,83,86],.062,.099,.44);break;
      case 'master':line([60,67,72,76,79],.055,.1,.7);break;
      case 'revive':case 'reward':line([62,69,72,74,77],.094,.145,.94);break;
      case 'boss':curve(154,73,1,.22,'triangle');curve(78,36,1.3,.34);air(820,98,.74,.24);break;
      case 'defeat':line([58,53,50,45,38],.23,.17,1.68);break;
      case 'victory':line([50,57,62,66,69,74,78,81],.12,.16,1.55);break;
    }
  }
  // Eight bars. The same motif is reharmonized for quiet rooms and boss rounds.
  const patterns=[[50,53,57,62],[46,50,53,57],[48,52,55,60],[45,48,52,55],
                  [46,50,53,58],[41,45,48,53],[43,46,50,55],[45,49,52,57]];
  const tune=[74,0,77,0,76,0,69,0, 70,0,0,69,65,0,0,0, 67,0,72,0,76,74,72,0, 69,0,0,0,64,0,0,0,
              65,0,69,0,70,0,74,0, 72,0,69,0,65,0,0,0, 67,0,70,0,74,0,79,0, 76,0,73,0,69,0,0,0];
  function note(t,i){
    const hard=scene==='boss', active=hard||scene==='fight';
    const pos=i%8,shift=active?[0,2,-2,3,0][stage]:0;
    const chord=patterns[Math.floor(i/8)%8],root=chord[0]+shift;
    if(!pos){
      tone(t,'sine',freq(root-12),null,2.9,.124,.074,music);
      for(const n of chord.slice(1,3))tone(t,'sine',freq(n+shift),null,2.9,.047,.24,music,true);
    }
    if(active){
      const n=chord[[0,1,2,1,3,2,1,2][pos]]+shift;
      tone(t,'triangle',freq(n),null,.39,.051,.012,music);
      if(pos===0||pos===4||hard&&(pos===3||pos===6))tone(t,'sine',119,43,.32,.18,.005,music);
      if(pos===2||pos===6)noise(t,.15,1400,304,.064,music);
      if(pos%2)noise(t,.075,6053,3800,.042,music);
    }else if(!(pos%2))bell(t,chord[[0,2,1,3][pos/2]],.075,1.38,music,true);
    let lead=tune[i%64];
    if(i%128>=64&&pos===3)lead=chord[3]+12;
    if(lead && (scene!=='rest'||i%4===0))bell(t,lead+shift,.046,active?.49:1.42,music,true);
  }
  function schedule(){
    if(!ctx||ctx.state!=='running'||hidden||!prefs.music||!prefs.sound||prefs.volume===0)return;
    if(next<ctx.currentTime)next=ctx.currentTime+.05;
    const bpm=scene==='boss'?144:scene==='fight'?116:scene==='market'?94:78;
    while(next<ctx.currentTime+.22){note(next,beat++);next+=30/bpm}
  }
  DB.audio={
    sync,play,unlock,
    scene(name,id=0){
      if(name!==scene){beat=0;next=ctx?ctx.currentTime+.13:0}
      scene=name;stage=id;if(ctx)sync(prefs);
    },
    hidden(value){
      hidden=value;if(!ctx)return;
      sync(prefs);
      if(hidden)ctx.suspend().catch(()=>{});
    }
  };
  document.addEventListener('pointerdown',unlock,true);
  document.addEventListener('keydown',unlock,true);
  document.addEventListener('click',unlock);
  window.addEventListener('pagehide',e=>{if(!e.persisted&&clock)clearInterval(clock)});
})();
