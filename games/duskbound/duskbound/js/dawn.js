'use strict';
(() => {
  // The epilogue uses the actors from the completed run. Static scenery is
  // painted once at half resolution to match the scale of the sprite art.
  const W=400,H=112,horizon=73;
  const makeSurface=()=>{
    const el=document.createElement('canvas');el.width=W;el.height=H;
    return el.getContext('2d');
  };
  const {clamp}=DB;
  function span(c,col,x,y,w,h){
    c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
  }
  function glow(c,x,y,r,col){
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,col);g.addColorStop(1,'rgba(255,173,64,0)');
    c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
  }
  function pine(c,x,y,size,color,edge){
    span(c,color,x-1,y-size,2,size+2);
    for(let j=0;j<4;j++){
      const w=Math.max(1,Math.round(size*(.075+j*.027)));
      for(let a=0;a<=w;a++){
        const Y=y-size+size*.18*j+a*1.55;
        span(c,color,x-a,Y,1+a*2,2);
        span(c,edge,x+a,Y,1,1);
      }
    }
  }
  function palette(c,n,stops){
    const g=c.createLinearGradient(0,0,0,n);
    for(let i=0;i<stops.length;i++)g.addColorStop(i/(stops.length-1),stops[i]);
    return g;
  }
  function hillside(x){return Math.floor(91+Math.sin(x*.014-1.1)*3+Math.cos(x*.032)*2+clamp((x-190)*.33,0,32))}
  function forest(random,towers){
    const far=makeSurface(),front=makeSurface();
    // Distant mountain ridges break up the horizon on either side of the lake.
    for(let i=0;i<3;i++){
      let noise=0;
      for(let x=0;x<W;x++){
        noise=noise*.92+random()*2-1;
        const y=Math.round(44+12*i+17*Math.sin(x*.018+i*.33-3.6)+8*Math.cos(x*.048-i*.73)+4*Math.cos(x*.082+i)+noise);
        const h=clamp(y,30,horizon);
        span(far,['#c67688','#925788','#5b4875'][i],x,h,1,horizon-h);
        if(i>0&&h<horizon-2&&random()<.22)pine(far,x,h+1,random()*5+3,['','#925788','#5b4875'][i],'#ffbd8a55');
        if(i===0&&h<46&&random()<.9)span(far,'#ffdba5b0',x,h,1,1+random()*3);
      }
    }
    // Five little copper towers carry the light into the valley.
    for(const [x,y] of towers){
      const h=horizon-y;
      span(far,'#6a4067',x-3,y+6,7,h-6);
      span(far,'#fba574',x+3,y+6,1,h-6);
      for(let i=0;i<3;i++)span(far,'#724369',x-i*2-2,horizon-8+i*2,5+i*4,8-i*2);
      span(far,'#553667',x-5,y+5,11,2);
      span(far,'#ffb264',x-4,y+5,9,1);
      span(far,'#633159',x-3,y+1,1,4);
      span(far,'#633159',x+3,y+1,1,4);
    }
    for(let x=0;x<W;x++){
      const left=x<190?27-x*.14:0;
      const right=x>332?(x-332)*.41:0;
      const y=horizon+7-left-right-2*Math.sin(x*.07);
      if(y<horizon+5)span(far,'#41436b',x,y,1,horizon+6-y);
      if((left||right)&&random()<.28&&y<horizon+1)pine(far,x,y+1,4+(left+right)*random()*.4,'#41436b','#f1a1778a');
    }
    for(let i=0;i<36;i++){
      const x=300+random()*110;
      pine(front,x,H+5,6+(x-300)*.48*random(),'#292e4c','#d66457a0');
    }
    for(let i=0;i<24;i++){
      const x=-5+random()*60;
      pine(front,x,98,17+random()*(62-x*.42),'#252a4c','#d87c5480');
    }
    for(let x=0;x<W;x++){
      const y=hillside(x);
      span(front,'#302039',x,y,1,H-y);
      span(front,'#59414a',x,y,1,5+random()*4);
      span(front,'#916242',x,y,1,2+random()*2);
      span(front,'#edb34b',x,y,1,random()>.8?2:1);
      if((x<60||x>164)&&random()<.64){
        span(front,'#d18c36',x,y-random()*4,1,5);
        if(random()<.18)span(front,'#fff1c4',x,y-5,2,2);
      }
    }
    for(let j=0;j<140;j++){
      const x=Math.floor(random()*245),y=hillside(x)+2+random()*18;
      span(front,y>101?'#594051':random()<.6?'#ffc664':'#534052',x,y,1+random()*5,1);
    }
    return [far.canvas,front.canvas];
  }

  DB.dawn=(canvas,r,motion)=>{
    canvas.width=W*2;canvas.height=H*2;
    const c=canvas.getContext('2d'),sky=makeSurface(),seed={seed:473};
    const random=()=>DB.roll(seed);
    const towers=[[68,37],[130,28],[192,39],[243,47],[338,34]];
    const [far,front]=forest(random,towers);
    const stars=Array.from({length:65},()=>[random()*W,random()*48,random()*6]);
    const ripples=Array.from({length:58},()=>[random()*W,horizon+random()*31,random()*12]);
    const clouds=Array.from({length:15},()=>[random()*W,random()*42+4,random()*28+8]);
    const gold=palette(sky,horizon,['#4d5096','#eb8390','#ffb05e','#ffeaa0']);
    const violet=palette(sky,horizon,['#1c1f53','#50316e','#a84b71']);
    const water=palette(sky,108,['#ffc390','#ffce81','#f08763','#734878']);
    c.imageSmoothingEnabled=false;
    let start=performance.now(),last=0;
    function draw(ms){
      if(!canvas.isConnected)return;
      if(motion)requestAnimationFrame(draw);
      if(ms-last<36&&motion)return;
      last=ms;
      const t=motion?Math.max(0,(ms-start)/1000):5;
      const light=clamp(t/3.8,0,1),rise=1-(1-light)**2;
      sky.fillStyle=gold;sky.fillRect(0,0,W,H);
      sky.globalAlpha=.75*(1-light);sky.fillStyle=violet;sky.fillRect(0,0,W,H);sky.globalAlpha=1;
      for(const [x,y,k] of stars){
        sky.globalAlpha=(1-rise)*(.57+.42*Math.sin(k+t*3));span(sky,'#fffadc',x,y,1,1);
      }
      sky.globalAlpha=1;
      const sunX=286,sunY=Math.round(86-46*rise);
      glow(sky,sunX,sunY,97,'#ffec70ea');
      for(let j=-17;j<=17;j++){
        const w=Math.round(Math.sqrt(17*17-j*j));
        span(sky,'#fffbd2',sunX-w,sunY+j,w*2+1,1);
      }
      for(const [px,y,w] of clouds){
        const x=((px+t*1.8)%(W+48))-33;
        span(sky,'#ffdfaa69',x,y,w,1);span(sky,'#ffc2a360',x+w*.25,y-2,w*.52,2);
        span(sky,'#fff2bb88',x+w*.4,y+1,w*.75,1);
      }
      sky.fillStyle=water;sky.fillRect(0,horizon,W,H-horizon);
      for(let j=0;j<39;j++){
        const half=5+7*Math.sin(j*9.2+t*3)+j*.38;
        span(sky,'#ffee9b',sunX-half,horizon+j,half*2,1);
      }
      for(const [x,y,k] of ripples)span(sky,'#ffeaaa8f',x+3*Math.sin(t+k),y,k+2,1);
      sky.drawImage(far,0,0);
      for(let i=0;i<towers.length;i++){
        const [x,y]=towers[i],lit=clamp((t-i*.46)*3,0,1);
        if(!lit)continue;
        const a=Math.sin(t*4+i)*.5+.5;
        glow(sky,x,y+2,lit*(12+a*5),'#ff9a14');
        span(sky,'#ffeb69',x-1,y-4,3,8);span(sky,'#fff6ac',x-4,y,9,1);
        span(sky,'#ffffe5',x,y-5-a*3,1,10+a*3);
      }
      for(let j=0;j<6;j++){
        const x=367-(t*16+j*8)%360,y=15+j*2+Math.sin(t+j*.65)*6;
        const wing=Math.cos(t*5+j)*1.5;
        span(sky,'#523c5b',x,y,3,1);span(sky,'#523c5b',x-2,y+wing,2,1);span(sky,'#523c5b',x+3,y+wing,2,1);
      }
      sky.drawImage(front,0,0);c.drawImage(sky.canvas,0,0,W*2,H*2);
      function walker(id,stop,offset){
        const u=Math.max(0,t-offset),x=Math.min(stop,6+u*125);
        const moving=x<stop,y=hillside(x/2)*2+2;
        const frame=moving?[0,1,2,1][Math.floor(u*10)%4]:5;
        c.fillStyle='#24152b9e';c.beginPath();c.ellipse(x,y+1,33,6,0,0,Math.PI*2);c.fill();
        DB.drawFrame(c,DB.getFrame('player',id,frame),x,y-(moving?Math.abs(Math.sin(u*16))*4:0),true);
      }
      if(DB.hasPartner(r)&&t>.73)walker(r.partner,128,.73);
      walker(r.hero,237,0);
      const foxX=Math.min(339,100+t*121),foxY=2*hillside(foxX/2);
      const hop=foxX<339?Math.abs(Math.sin(t*9))*7:Math.max(0,1-Math.abs(t-2.54)*4)*12;
      DB.drawFrame(c,DB.getFrame('fox'),foxX,foxY-hop,t<2.26);
    }
    draw(start);
  };
})();
