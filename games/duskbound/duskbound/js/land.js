'use strict';
// Geometry is in the same 1280 × 720 space as combat. Each obstacle has a
// circular footprint. Its sprite is independent of its collision shape.
(() => {
  const places=[
    {cover:'Mossy stumps',color:'#93f498',symbol:'heart',name:'Wildbloom',
     hint:'Hide behind stumps to block shots. Step on the heart rune to heal.',
     effect:'Restore 18% health to each hero.',position:[475,493],
     rocks:[[297,268,36],[983,253,35],[795,492,33]]},
    {cover:'Broken columns',color:'#66f2ff',symbol:'tide',name:'Undertow',
     hint:'Step on the wave rune to wash away enemy shots and push foes back.',
     effect:'Wash away enemy shots and push nearby foes back.',position:[918,493],
     rocks:[[304,244,32],[511,491,33],[775,246,33],[1061,406,31]]},
    {cover:'Iron anvils',color:'#ffac5a',symbol:'fire',name:'Fireheart',
     hint:'Draw foes close to the flame rune, then step on it for a fiery blast.',
     effect:'Blast nearby foes with fire. Lure them into the ring.',position:[277,444],
     rocks:[[314,247,34],[638,249,38],[636,486,38],[1018,484,34]]},
    {cover:'Ice crystals',color:'#99e8ff',symbol:'snow',name:'Cold Snap',
     hint:'Cross the snowflake rune to slow foes and freeze ordinary enemies.',
     effect:'Chill all foes for 4s and freeze ordinary enemies for 1.5s.',position:[941,483],
     rocks:[[246,418,33],[499,244,32],[773,486,35],[1022,278,35]]},
    {cover:'Brass orreries',color:'#ebadff',symbol:'hourglass',name:'Clockturn',
     hint:'Cast your skills, then step on the hourglass rune to recharge them faster.',
     effect:'Reduce active cooldowns by 6s for every hero.',position:[754,510],
     rocks:[[248,369,32],[528,243,32],[842,244,32],[1054,409,33],[541,493,31]]},
    {cover:'Rift stones',color:'#89ffe3',symbol:'shield',name:'Rift Ward',
     effect:'Give each hero a 24-point shield for 6s.',position:[648,195],
     rocks:[[330,247,31],[941,490,31]]}
  ];
  const idFor=run=>run.mode==='rift'?5:run.level;
  const cooldown=18;
  function create(id){
    const spec=places[id],[x,y]=spec.position;
    const rocks=spec.rocks.map(([x,y,r],i)=>({x,y,r,i,cover:true,id,flash:0}));
    return {id,rocks,rune:{x,y,left:0,uses:0},spec};
  }
  function distance(a,b){return Math.hypot(b.x-a.x,b.y-a.y)}
  // Return the distance along a segment to the first contact. A parallel
  // slide or an outward step on the boundary must be left unobstructed.
  function blocked(land,a,b,pad=0){
    const x=b.x-a.x,y=b.y-a.y,len=Math.hypot(x,y);
    if(len<.001)return null;
    const vx=x/len,vy=y/len;
    let best=len,hit=null;
    for(const rock of land.rocks){
      const dx=rock.x-a.x,dy=rock.y-a.y,r=rock.r+pad;
      const ahead=dx*vx+dy*vy;
      if(ahead<=0||ahead-r>best)continue;
      const side=dx*vy-dy*vx,disc=r*r-side*side;
      if(disc<=.001)continue;
      const d=Math.max(0,ahead-Math.sqrt(disc));
      if(d<best-.01){
        best=d;hit={rock,d,x:a.x+vx*d,y:a.y+vy*d};
      }
    }
    return hit;
  }
  function resolve(land,unit,pad,forward){
    for(const rock of land.rocks){
      const dx=unit.x-rock.x,dy=unit.y-rock.y,min=rock.r+pad;
      if(Math.abs(dx)>=min||Math.abs(dy)>=min||dx*dx+dy*dy>=min*min)continue;
      const angle=forward??Math.atan2(dy,dx);
      unit.x=rock.x+Math.cos(angle)*(min+.06);
      unit.y=rock.y+Math.sin(angle)*(min+.06);
    }
    return unit;
  }
  function contact(b,rock,at,crash=false){
    if(rock.flash<.09||crash)b.event('coverHit',at,{color:b.land.spec.color,crash});
    rock.flash=.17;
  }
  function footprint(m){return m.boss?Math.min(m.r,39):Math.min(m.r,22)}
  // Follow the clear tangent on the side nearest to the target. Keep the
  // chosen side while passing a prop so a pursuing enemy won't oscillate.
  function steer(land,m,target,heading,reach,pad){
    const end={x:m.x+Math.cos(heading)*reach,y:m.y+Math.sin(heading)*reach};
    const hit=blocked(land,m,end,pad+2);
    if(!hit){m.passing=null;return heading}
    const o=hit.rock,dx=o.x-m.x,dy=o.y-m.y;
    const base=Math.atan2(dy,dx),angle=Math.asin(Math.min(1,(o.r+pad+2)/Math.hypot(dx,dy)));
    if(m.passing!==o){
      const cross=dx*(target.y-m.y)-dy*(target.x-m.x);
      m.side=cross===0?(m.uid%2?1:-1):Math.sign(cross);
      m.passing=o;
    }
    return base+(angle+.028)*m.side;
  }

  // The visibility graph is built lazily on the first obstructed mouse walk,
  // reused by all later clicks on this board and never used for keyboard input.
  const clearance=16;
  function navigation(land){
    if(land.graph)return land.graph;
    const nodes=[];
    for(const o of land.rocks)for(let i=0;i<12;i++){
      const a=i*Math.PI/6,r=(o.r+clearance+4)/Math.cos(Math.PI/12);
      const x=o.x+Math.cos(a)*r,y=o.y+Math.sin(a)*r;
      if(x<DB.bounds.x||x>DB.bounds.right||y<DB.bounds.y||y>DB.bounds.bottom)continue;
      const node={x,y,edges:[],id:nodes.length};
      for(const other of nodes){
        if(blocked(land,node,other,clearance+.6))continue;
        const cost=distance(node,other);
        node.edges.push({id:other.id,cost});other.edges.push({id:node.id,cost});
      }
      nodes.push(node);
    }
    return land.graph=nodes;
  }
  function route(land,start,end){
    if(!blocked(land,start,end,clearance))return [end];
    const nodes=navigation(land);
    const costs=nodes.map(n=>blocked(land,start,n,clearance)?Infinity:distance(start,n));
    const prev=nodes.map(()=>-1),seen=new Set();
    let winner=-1,best=Infinity;
    for(let i=0;i<nodes.length;i++){
      let v=-1,score=best;
      for(const n of nodes){
        if(costs[n.id]>=score||seen.has(n.id))continue;
        score=costs[n.id];v=n.id;
      }
      if(v<0)break;
      const cur=nodes[v];seen.add(v);
      const total=costs[v]+distance(cur,end);
      if(total<best&&!blocked(land,cur,end,clearance)){
        winner=v;best=total;
      }
      for(const e of cur.edges)if(score+e.cost<costs[e.id]){
        costs[e.id]=score+e.cost;prev[e.id]=v;
      }
    }
    const path=[end];
    for(let k=winner;k>=0;k=prev[k])path.unshift({x:nodes[k].x,y:nodes[k].y});
    return path;
  }
  function waypoint(land,p,goal){
    if(p.goal!==goal||p.goalX!==goal.x||p.goalY!==goal.y){
      p.goal=goal;p.goalX=goal.x;p.goalY=goal.y;
      p.route=route(land,p,goal);
    }
    const path=p.route;
    if(path.length>1&&distance(p,path[0])<4)path.shift();
    if(path.length>1&&!blocked(land,p,goal,clearance))path.splice(0,path.length-1);
    return path[0];
  }

  function activate(b,q){
    const {rune,spec,id}=b.land;
    switch(id){
      case 0:
        if(!b.team.some(a=>a.hp>0&&a.hp<a.stats.maxHp))return;
        b.forLiving(a=>b.heal(Math.ceil(a.stats.maxHp*.18)));break;
      case 1:
        if(!b.bolts.some(bolt=>bolt.foe)&&!b.enemies.some(m=>!m.boss&&m.hp>0&&distance(m,rune)<360+m.r))return;
        for(const bolt of b.bolts)if(bolt.foe)b.event('spark',bolt,{color:spec.color});
        b.bolts=b.bolts.filter(bolt=>!bolt.foe);
        for(const m of b.enemies)if(!m.boss&&m.hp>0&&distance(m,rune)<360+m.r){
          const a=Math.atan2(m.y-rune.y,m.x-rune.x);
          m.pushX+=Math.cos(a)*1320;m.pushY+=Math.sin(a)*1320;
          m.stun=Math.max(m.stun,.65);
        }
        break;
      case 2:
        if(!b.enemies.some(m=>m.hp>0&&!(m.shifting>0)&&distance(m,rune)<=282+m.r))return;
        b.area(rune,282,88,320,{flat:true,color:spec.color,stun:.48});break;
      case 3:
        if(!b.enemies.some(m=>m.hp>0))return;
        for(const m of b.enemies){
          m.slow=Math.max(m.slow,4);
          if(!m.boss&&!m.elite)m.stun=Math.max(m.stun,1.5);
        }
        break;
      case 4:
        if(!b.team.some(a=>a.hp>0&&a.cool.some(cd=>cd>0)))return;
        b.forLiving(a=>{for(let i=0;i<4;i++)a.cool[i]=Math.max(0,a.cool[i]-6)});break;
      case 5:
        b.forLiving(a=>{a.shield=Math.max(a.shield,24);a.guard=Math.max(a.guard,6)});break;
    }
    rune.left=cooldown;rune.uses++;
    b.event('rune',rune,{id,name:spec.name,color:spec.color,seat:q.seat});
  }
  function tick(b,dt){
    const {rune,rocks}=b.land;
    for(const rock of rocks)if(rock.flash>0)rock.flash=Math.max(0,rock.flash-dt);
    rune.left=Math.max(0,rune.left-dt);
    if(rune.left>0||b.outcome)return;
    for(const q of b.team)if(q.hp>0&&q.blink<=0&&distance(q,rune)<43){
      b.as(q.seat,()=>activate(b,q));break;
    }
  }
  DB.land={places,create,idFor,resolve,footprint,blocked,contact,steer,waypoint,route,clearance,cooldown,tick};
})();

