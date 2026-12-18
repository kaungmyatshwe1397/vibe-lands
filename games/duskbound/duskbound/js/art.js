'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const images = {}, pending = {};
  DB.image = name => images[name];
  DB.load = name => {
    if (!pending[name]) pending[name] = new Promise((ok,fail) => {
      const i = new Image();
      i.onload = () => {images[name] = i; ok(i)};
      i.onerror = () => {delete pending[name];fail(new Error('Unable to load '+name))};
      i.src = window.DUSK_ASSETS?.[name] || 'assets/'+name+'.webp';
    });
    return pending[name];
  };
  DB.face = (canvas,index) => {
    canvas.width=canvas.height=190;
    const ctx=canvas.getContext('2d');
    ctx.imageSmoothingQuality='high';
    ctx.drawImage(images.heroes,...DB.sprites[index].face,0,0,190,190);
  };
  DB.illustrate = (canvas,index) => {
    const {rect,pivot}=DB.sprites[index];
    const ratio=rect[2]/rect[3];
    canvas.width=562;canvas.height=500;
    const ctx=canvas.getContext('2d');
    ctx.imageSmoothingQuality='high';
    ctx.drawImage(images.heroes,...rect,281-500*ratio*pivot,0,500*ratio,500);
  };
  DB.paintPortraits = root => {
    if (images.heroes) root.querySelectorAll('canvas[data-face]').forEach(elem=>DB.face(elem,Number(elem.dataset.face)));
  };
  DB.restartClass = (el,name) => {
    el.classList.remove(name);
    void el.offsetWidth;
    el.classList.add(name);
  };
  // Ambient motion lives on two small independent surfaces. The painted sky never needs repainting.
  const sky=$('sky'),aura=$('aura');
  const s=sky.getContext('2d'),a=aura.getContext('2d');
  const glints=Array.from({length:65},()=>[Math.random(),Math.random(),Math.random()*10,Math.random()]);
  const motes=Array.from({length:72},()=>[Math.random(),Math.random(),Math.random()*10,.45+Math.random()*.8]);
  const twoPI=Math.PI*2;
  function glow(ctx,x,y,r,col) {
    const g=ctx.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,col);g.addColorStop(1,'transparent');
    ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r);
  }
  function sparkle(ctx,x,y,r,col) {
    x=Math.floor(x);y=Math.floor(y);
    ctx.fillStyle=col;
    ctx.fillRect(x-r*2,y-r/2,r*4,r);
    ctx.fillRect(x-r/2,y-r*2,r,r*4);
    ctx.fillRect(x-r,y-r,r*2,r*2);
  }
  aura.width=315;aura.height=280;
  sky.width=1200;sky.height=675;
  let time=0, last=0, newHero=0, index=0;
  DB.setArt = i => {
    index=i;
    newHero=time;
    if(images.heroes) DB.illustrate($('heroSprite'),i);
    DB.restartClass($('heroSprite'),'summon');
    a.clearRect(0,0,315,280);
  };
  const constellation=[[488,76],[545,54],[596,84],[648,56],[704,66]];
  let still=-1;
  DB.skyTick = (ms,motion,clears) => {
    if(ms-last<40) return;
    const count=clears.filter(Boolean).length;
    if(!motion && still===count)return;
    still=motion?-1:count;
    time+=Math.min(0.1,(ms-last)*.001);last=ms;
    const t=time;
    s.clearRect(0,0,1200,675);a.clearRect(0,0,315,280);
    // Each rescued beacon adds one permanent star to the home sky.
    for(let i=0;i<count;i++){
      const [x,y]=constellation[i];
      if(i){
        const [px,py]=constellation[i-1];
        s.strokeStyle='#ffe09255';s.beginPath();s.moveTo(px,py);s.lineTo(x,y);s.stroke();
      }
      const pulse=motion?Math.sin(t*2.5+i*2.2)*.65:0;
      glow(s,x,y,17+pulse*4,'#f9a534');sparkle(s,x,y,3+pulse,'#ffdaa0');
      sparkle(s,x,y,1.5,'#ffffce');
    }
    if(!motion)return;
    for(const [px,py,k,f] of glints){
      const x=500+px*680,y=py*125;
      const flash=(Math.sin(t*(1+f)+k)+1)*.47;
      s.globalAlpha=flash;
      if (flash>.83 && f>.78) sparkle(s,x,y,1.4,'#fff8ed');
      else {s.fillStyle='#fff';s.fillRect(x,y,2,2)}
    }
    s.globalAlpha=1;
    for(const [px,py,k,f] of motes){
      const h=(py+t*.035*f)%1;
      const x=px*1200+Math.sin(t*.65+k)*17+h*54,y=695-h*445;
      if(x<460&&y<600)continue;
      s.globalAlpha=Math.sin(h*Math.PI)*(.55+.37*Math.sin(t*2+k));
      if(f>.8)glow(s,x,y,9,'#ff7f11');
      s.fillStyle=f>.8?'#ffdd66':'#fff7b5';
      s.fillRect(x,y,2*f,3*f);
    }
    s.globalAlpha=1;
    // Pinpoints sliding along the glowing inlay in the stone dais.
    for (let i=0;i<3;i++) {
      const b=t*.58+i*twoPI/3;
      const x=836+175*Math.cos(b),y=476+21*Math.sin(b);
      glow(s,x,y,12,'#ffb224');
      sparkle(s,x,y,1.9,'#fff8ad');
    }
    const burst=1-DB.clamp((t-newHero)/.74,0,1);
    const color=DB.heroes[index].color;
    for(let i=0;i<29;i++){
      const [seed,py,k,f]=motes[i],h=(py+t*.34*f)%1;
      const x=158+(i%2?-1:1)*(39+seed*66+Math.cos(t*1.3+k)*8);
      const y=242-h*157;
      a.globalAlpha=Math.sin(h*Math.PI)*(.63+Math.sin(t*3+k)*.35);
      glow(a,x,y,6*f,color);a.fillStyle='#fff8b8';
      a.fillRect(Math.round(x),Math.round(y),1.6*f,2.4*f);
      if (burst>0){
        a.globalAlpha=burst;
        const b=seed*twoPI,d=(1-burst*burst)*145;
        sparkle(a,158+Math.sin(b)*d*f,157+Math.cos(b)*d*f,1.6,color);
      }
    }
    a.globalAlpha=1;
    const gleam=Math.max(0,Math.sin(t*1.65)-.83)*5.7;
    if(gleam){
      const [x,y]=[[104,168],[136,107],[89,77],[89,78],[92,188]][index];
      a.globalAlpha=gleam;glow(a,x,y,17,color);sparkle(a,x,y,2.4*gleam,'#fffae3');
      a.globalAlpha=1;
    }
  };
})();

(() => {
  // Atlas rectangles use the coordinates of the original pixel sheets. The
  // optional fifth column is the body pivot (absolute X on that sheet).
  const poses=[
    [[1,19,263,240,125],[272,15,491,242,379],[500,12,751,237,628],[761,0,982,240,865],[982,48,1254,240,1120]],
    [[9,264,254,490,118],[280,261,484,491,374],[500,262,746,491,618],[760,243,981,490,859],[993,260,1254,490,1125]],
    [[0,507,259,736,119],[261,505,485,749,374],[485,501,747,738,613],[767,496,971,733,865],[971,524,1254,740,1131]],
    [[0,763,260,968,115],[260,764,491,973,375],[492,759,744,969,613],[750,732,970,975,862],[975,793,1254,974,1134]],
    [[14,1005,253,1219,106],[280,987,490,1227,361],[497,989,733,1223,616],[737,977,974,1227,854],[972,1021,1254,1226,1116]]
  ];
  const mobs=[
    [[35,39,378,371],[405,84,840,354],[852,34,1232,374],
     [36,411,383,797],[397,417,825,785],[832,419,1247,778],
     [0,806,404,1216],[420,810,803,1213],[771,807,1247,1216,1044]],
    [[102,1,365,391],[418,25,805,364],[873,32,1214,388],
     [31,397,386,798],[420,397,791,795],[798,408,1249,780],
     [14,800,394,1224],[407,797,803,1223],[838,794,1238,1224]]
  ];
  const bosses=[
    [[0,3,508,470],[516,0,1019,486],[1026,27,1536,448],
     [0,511,511,983],[516,490,1020,1003],[1049,573,1536,955]],
    [[25,0,489,483],[465,78,1033,485,792],[1056,0,1520,486,1293],
     [6,523,524,1001],[525,462,1035,1018],[1074,516,1534,980]]
  ];
  const cache=new Map();
  function surface(w,h) {
    const canvas=document.createElement('canvas');
    canvas.width=Math.ceil(w);canvas.height=Math.ceil(h);
    return canvas;
  }
  // Pre-bake animation frames and hit silhouettes once, outside the render loop.
  function frame(sheet,rect,designScale,srcWidth){
    const image=DB.image(sheet);
    const [x,y,x2,y2,px=(x+x2)*.5]=rect;
    const res=image.naturalWidth/srcWidth;
    const w=Math.round((x2-x)*designScale),h=Math.round((y2-y)*designScale);
    const color=surface(w,h),ctx=color.getContext('2d');
    ctx.imageSmoothingQuality='high';
    ctx.drawImage(image,x*res,y*res,(x2-x)*res,(y2-y)*res,0,0,w,h);
    const white=surface(w,h), mask=white.getContext('2d');
    mask.drawImage(color,0,0);
    mask.globalCompositeOperation='source-in';
    mask.fillStyle='#fffcec';mask.fillRect(0,0,w,h);
    return {color,white,w,h,pivot:Math.round((px-x)*designScale)};
  }
  const mobScale=[.137,.143,.157,.162,.145,.17,.19,.16,.18];
  function cacheActors(hero){
    if(!cache.has('foes')){
      cache.set('foes',mobs.map((rows,i)=>rows.map((r,id)=>frame(i?'enemyAction':'enemies',r,mobScale[id],1254))));
      cache.set('boss',bosses.map((rows,i)=>rows.map((r,id)=>frame(i?'bossAction':'boss',r,[.31,.294,.327,.323,.283,.27][id],1536))));
    }
    if(!cache.has(hero)){
      const {rect:[x,y,w,h],pivot}=DB.sprites[hero];
      const scale=[.367,.357,.364,.425,.367][hero];
      const frames=poses[hero].map(r=>frame('poses',r,scale,1254));
      frames.push(frame('heroes',[x,y,x+w,y+h,x+pivot*w],(hero===3?87:80)/h,1536));
      cache.set(hero,frames);
    }
    if(!cache.has('fox'))cache.set('fox',frame('heroes',[1113,617,1508,1000],.126,1536));
  }
  // The two player sheets are already resident by the time the stage intro opens.
  DB.prepareActor=cacheActors;
  DB.loadStage=async (id,hero,partner=null)=>{
    const names=['heroes','poses','enemies','enemyAction','boss','bossAction','cover',id==='rift'?id:'map'+id];
    await Promise.all(names.map(DB.load));
    cacheActors(hero);
    if(Number.isInteger(partner))cacheActors(partner);
  };
  DB.getFrame=(family,id,action=0)=>family==='player'?cache.get(id)[action]:family==='fox'?cache.get('fox'):cache.get(family)[action][id];
  DB.drawFrame=(ctx,frame,x,y,mirror=false,flash=0,outline=false)=>{
    const {color,white,pivot,h}=frame;
    ctx.save();ctx.translate(Math.round(x),Math.round(y));
    if(mirror)ctx.scale(-1,1);
    if(outline){
      ctx.save();
      ctx.globalAlpha*=.7;
      ctx.drawImage(white,-pivot+1,-h);
      ctx.drawImage(white,-pivot-1,-h);
      ctx.drawImage(white,-pivot,-h-1);
      ctx.restore();
    }
    ctx.drawImage(color,-pivot,-h);
    if(flash>0){
      ctx.globalAlpha*=flash;ctx.drawImage(white,-pivot,-h);
    }
    ctx.restore();
  };
  DB.entityPortrait=(canvas,id,action=0)=>{
    const ch=id===-1;
    const rect=ch?[1112,610,1509,1002]:bosses[action][id];
    const [x,y,end,bottom]=rect;
    const im=DB.image(ch?'heroes':action?'bossAction':'boss');
    if(!im)return;
    const k=im.naturalWidth/1536;
    canvas.width=end-x;canvas.height=bottom-y;
    canvas.getContext('2d').drawImage(im,x*k,y*k,(end-x)*k,(bottom-y)*k,0,0,end-x,bottom-y);
  };
})();
