'use strict';
(() => {
  const {icon,heroes,items,levels,num}=DB;
  const art=(i,skill=false)=>`<span class="${skill?'skill-art':'item-art'}" style="--pos:${i%4*100/3}% ${Math.floor(i/4)*100/3}%"></span>`;
  const key=k=>`<kbd>${k}</kbd>`;
  const face=i=>`<span class="face" style="--glow:${heroes[i].glow}"><canvas data-face="${i}"></canvas></span>`;
  const entity=(n,cls='',action=0)=>`<canvas data-entity="${n}" data-frame="${action}" class="entity ${cls}" aria-hidden="true"></canvas>`;
  const title=(pre,head,exit=false)=>`${exit?closeButton:''}<div class="eyebrow dialog-kicker">${pre}</div><h2 id="dialogTitle">${head}</h2>`;
  const closeButton=`<button class="close" aria-label="Close" data-action="close">${icon('close')}</button>`;
  const worldButton=`<button class="close world-shortcut" data-action="stage" data-tip="World Map · G" aria-label="World Map" aria-keyshortcuts="G">${icon('map')}</button>`;
  const saveExit=`<button class="close save-exit" aria-label="Save and exit to heroes" data-action="leave" data-tip="Save & exit · Esc">${icon('exit')}</button>`;
  const button=(action,label,sym='',primary=false,attr='')=>`<button class="pixel-button${primary?' primary':''}" data-action="${action}" ${attr}>${sym?icon(sym):''}<span>${label}</span></button>`;
  const gem=n=>`<span class="amount violet">${icon('gem')}${n}</span>`;
  const gold=n=>`<span class="amount gold">${icon('coin')}${n}</span>`;
  const time=t=>Math.floor(t/60)+':'+num(Math.floor(t%60));
  const number=n=>Math.floor(n).toLocaleString('en-US');
  const stats=r=>`<div class="results">
    <div>${icon('skull')}<strong>${r.kills}</strong><span>Slain</span></div>
    <div>${icon('swords')}<strong>${number(r.damage)}</strong><span>Damage</span></div>
    <div>${icon('hourglass')}<strong>${time(r.time)}</strong><span>Time</span></div>
    <div>${icon('gem')}<strong>${r.shards}</strong><span>Shards</span></div></div>`;
  const tabs=(names,idx,cmd='tab')=>`<div class="tabs">${names.map((name,i)=>`<button data-action="${cmd}" data-i="${i}" aria-pressed="${idx===i}">${name}</button>`).join('')}</div>`;
  const {keyName,movement}=DB.keyboard;
  function instructions(r,p){
    if(!DB.hasPartner(r))return `<div class="controls">
      <div>${key(movement(p))}<span>Move</span></div>
      <div>${[0,1,2].map(i=>key(keyName(p,i))).join('')}<span>Abilities</span></div>
      <div>${key(keyName(p,3))}<span>Dash</span></div>
      <div>${key('Esc')}<span>Pause</span></div>
    </div>`;
    return `<div class="team-controls">${[r.hero,r.partner].map((id,seat)=>
      `<div><b>P${seat+1} · ${heroes[id].name}</b>${key(movement(p,seat))} Move ${key([0,1,2].map(i=>keyName(p,i,seat)).join(' '))} Skills ${key(keyName(p,3,seat))} Dash</div>`).join('')}</div>`;
  }
  const slots=(run,sell=false)=>Array.from({length:6},(_,i)=>{
    const id=run.items[i], item=items[id];
    if(!item)return '<span class="slot empty"></span>';
    const forged=DB.isForged(run,id),name=(forged?'Forged ':'')+item.name;
    const extra=sell?' '+(forged?'':'Forge for '+item.forgeCost+' gold. ')+'Sell for '+DB.sellValue(run,id)+' gold.':'';
    return `<button class="slot${forged?' forged':''}" data-tip="${name} · ${forged?item.forgedText:item.text}${extra}" data-action="${sell?'sellPrompt':'slot'}" data-i="${id}" aria-label="${sell?'Manage ':''}${name}">${art(id)}${forged?icon('spark'):''}</button>`;
  }).join('');
  const stageName=(r)=>r.mode==='rift'?'Rift Rush · '+DB.rift.kits[r.kit].name:levels[r.level].name+' &nbsp;·&nbsp; '+(r.wave===2?'Boss':'Wave '+(r.wave+1));
  const panels = {
    rushMenu:({profile:p})=>{
      const duo=DB.hasPartner(p),diff=p.settings.difficulty;
      const best=p.records[diff+(duo?3:0)];
      const team=heroes[p.hero].name+(duo?' & '+heroes[p.partner].name:'');
      return `<div class="rift-sky" aria-hidden="true"><canvas data-scene="rift"></canvas></div>
        ${title(DB.difficulties[diff].name+' · '+(duo?'Local co-op':'Solo')+' · '+team,'Rift Rush',true)}
        <p class="muted">Survive 90 seconds. Chain kills within 4s for up to 5× points.</p>
        <div class="rift-kits">${DB.rift.kits.map((kit,i)=>`<button style="--accent:${kit.color}" data-action="kit" data-i="${i}" aria-pressed="${p.kit===i}">
           <div class="kit-art">${kit.items.map(id=>art(id)).join('')}</div>
           <div><h3>${kit.name}</h3><p>${kit.effect}</p>
             <small>${key(keyName(p,kit.skill))}${duo?key(keyName(p,kit.skill,1)):''} Skill upgraded</small></div>
           <span>${p.kit===i?icon('check'):''} ${p.kit===i?'Equipped':'Select'}</span>
        </button>`).join('')}</div>
        <div class="rush-detail">${icon('hourglass')}<span>Collect the hourglass from a crowned enemy to recharge your ultimate.</span></div>
        <button class="rush-best" data-action="records">${icon('crown')} Personal best &nbsp;<b>${best?number(best.score):'—'}</b> ${best?'<span>'+heroes[best.hero].name+(duo?' & '+heroes[best.partner].name:'')+' · '+DB.rift.medal(best.score)+'</span>':''}<strong>Records ${icon('right')}</strong></button>
        <div class="actions">${button('guide','Controls','book')}${button('startRush','Enter Rift','rift',true,'data-default')}</div>
        <p class="hint">Rift Rush keeps your campaign checkpoint safe.</p>`;
    },
    records:({profile:p,tab})=>{
      const entries=p.records.slice(3*tab,3*tab+3);
      return `<div class="rift-sky" aria-hidden="true"><canvas data-scene="rift"></canvas></div>
        ${title('Rift Rush','Personal Records',true)}
        ${tabs(['Solo','Local co-op'],tab)}
        <div class="record-list">${entries.map((entry,i)=>{
          const heading=DB.difficulties[i].name;
          if(!entry)return `<div class="record-row vacant"><h3>${heading}</h3><span>No score yet</span></div>`;
          const hero=heroes[entry.hero].name+(tab?' & '+heroes[entry.partner].name:'');
          const medal=DB.rift.medal(entry.score);
          const color=DB.rift.colors[DB.rift.medals.findIndex(m=>m[0]===medal)]||'var(--quiet)';
          return `<div class="record-row">
            <h3>${heading}</h3>
            <div class="record-portraits">${face(entry.hero)}${tab?face(entry.partner):''}</div>
            <div class="record-detail"><b>${hero} · ${DB.rift.kits[entry.kit].name}</b>
              <small>${time(entry.time)} · ${entry.kills} kills · ${entry.chain} chain · ${entry.dodges} counters</small></div>
            <div class="record-value" style="color:${color}"><strong>${number(entry.score)}</strong>${medal}</div>
          </div>`;
        }).join('')}</div>
        <div class="medals">${DB.rift.medals.map(([name,value],i)=>`<div style="color:${DB.rift.colors[i]}">${icon('crown')} ${name}<b>${number(value)}</b></div>`).join('')}</div>
        <p class="hint">Kills earn 100 points each or 500 for a crowned enemy, multiplied by your chain bonus. Perfect dashes earn 150. Survive 90 seconds for 1,500 more.</p>
        <div class="actions">${button('close','Back to Rift','left',true,'data-default')}</div>`;
    },
    rushResult:({profile:p,run:r,sim})=>{
      const a=sim.rush,survived=sim.outcome==='victory';
      const later=DB.rift.medals.find(m=>m[1]>a.score),titleText=DB.rift.medal(a.score);
      const old=p.records[DB.rift.index(r)];
      return `<div class="rift-sky" aria-hidden="true"><canvas data-scene="rift"></canvas></div>
        ${title('Rift Rush · '+DB.difficulties[r.difficulty].name+' · '+DB.rift.kits[r.kit].name,survived?'Rift Sealed':'Rift Overrun')}
        <div class="rift-total">${icon('crown')} ${number(a.score)}</div>
        <div class="rift-medal">${titleText} ${a.best?' · New personal best':' · Best '+number(old?.score||0)}</div>
        <div class="results">
          <div>${icon('skull')}<strong>${r.kills}</strong><span>Slain</span></div>
          <div>${icon('swords')}<strong>${a.longest}</strong><span>Best chain</span></div>
          <div>${icon('boot')}<strong>${r.dodges}</strong><span>Perfect dashes</span></div>
          <div>${icon('hourglass')}<strong>${time(r.time)}</strong><span>Time</span></div>
        </div>
        <p class="copy">${survived?'The rift closes. You earned 1,500 survival points.':'Dash through hits to trigger a counter and earn 150 points.'} ${later?number(later[1]-a.score)+' more points for '+later[0]+'.':'You earned the highest medal!'}</p>
        <p class="muted">${gem('+'+r.shards)} mastery shards earned</p>
        <div class="actions">${button('leave','Heroes')}${button('switchKit','Change Kit','bag')}${button('startRush','Try Again','reroll',true,'data-default')}</div>`;
    },
    party:({profile:p,chosen})=>{
      const selected=heroes[chosen];
      return `${title('Two players · One keyboard','Local Co-op',true)}
        <p class="muted">Player 1 is ${heroes[p.hero].name}. Pick a second hero to team up.</p>
        <div class="party-portraits">${heroes.map((h,i)=>`<button data-action="pickPartner" data-i="${i}" ${p.hero===i?'disabled':''} aria-pressed="${chosen===i}">
         ${face(i)}<span>${p.hero===i?'P1':h.name}</span></button>`).join('')}</div>
        <div class="party-detail"><h3>${selected.name} <span>${selected.role}</span></h3>
          <div class="party-skills">${selected.skills.map((a,i)=>`<div><span class="tile">${art(a.icon,true)}</span>${key(keyName(p,i,1))}${a.name}</div>`).join('')}</div>
        </div>
        ${instructions({hero:p.hero,partner:chosen},p)}
        <p class="hint">Share gear and upgrades. Stay close to a fallen partner for 1.5 seconds to revive them.</p>
        <div class="actions">${button('solo','Play Solo')}${button('duo','Team Up','party',true,'data-default')}</div>`;
    },
    loading:({run:r})=>`${r.mode==='rift'?title('Rift Rush',DB.rift.kits[r.kit].name):title('Stage '+num(r.level+1),levels[r.level].name)}<div class="loading-spark">${icon('spark')}</div>`,
    intro:({run:r,profile:p})=>{
      const l=levels[r.level];
      return `${title('Stage '+num(r.level+1)+' &nbsp;·&nbsp; '+l.short,l.name,true)}${worldButton}
        <div class="story"><div class="art-spot">${entity(-1,'fox')}</div>
          <div><p>${l.story}</p><p class="quote">“${DB.reactions[r.level][r.hero]}” <span>— ${heroes[r.hero].name}</span></p></div></div>
        <div class="mission">${icon('flag')} ${l.task}</div>
        <div class="map-tip" style="--rune:${DB.land.places[r.level].color}">${icon(DB.land.places[r.level].symbol)}
          <span>${DB.land.places[r.level].hint}</span></div>
        ${instructions(r,p)}
        <p class="hint">${DB.hasPartner(r)?'Attacks aim automatically. Stay near a fallen hero to revive them. Esc pauses.':matchMedia('(pointer: coarse)').matches?'Drag to move, tap a skill to cast. Get close to attack automatically.':'Your hero attacks automatically. Click to move or use '+movement(p,1)+' for alternate movement.'}</p>
        <div class="actions">${button('guide','How to play','book')}${r.kills===0?button('party',DB.hasPartner(r)?'Co-op On':'Co-op','party'):''}${button('fight','Enter Arena','swords',true,'data-default')}</div>`;
    },
    resume:({run:r,profile:p})=>{
      const l=levels[r.level];
      return `${title('Checkpoint',stageName(r),true)}
        <div class="resume-hero">${face(r.hero)}<span>${heroes[r.hero].name}<br><small>${DB.difficulties[r.difficulty].name} difficulty</small></span>${gold(r.gold)}</div>
        <p class="copy">${r.wave===2?l.boss+' awaits. '+l.tip:'Your progress is safe. Continue from the start of this wave.'}</p>
        ${instructions(r,p)}
        <div class="actions">${button('restartPrompt','New Run','reroll')}${button('fight','Continue','play',true,'data-default')}</div>`;
    },
    stage:context=>DB.atlas.panel(context),
    survey:context=>DB.survey.panel(context),
    replace:({profile:p})=>{
      const r=p.checkpoint;
      return `${title('Saved checkpoint','Start a New Run?',true)}
        <p class="copy">Your saved run with ${heroes[r.hero].name} in ${levels[r.level].name} will be replaced. You keep your unlocked stages, shards and mastery.</p>
        <div class="actions">${button('continueRun','Resume '+heroes[r.hero].name,'play')}${button('newRun','New Run','swords',true)}</div>`;
    },
    restart:({run:r})=>`${title('Start over','Restart this run?',true)}<p class="copy">Return to ${levels[r.startingLevel].name} with ${heroes[r.hero].name}. Your current items, gold and ability upgrades will be lost. Mastery and unlocked stages stay.</p><div class="actions">${button('close','Cancel')}${button('restart','Restart','reroll',true)}</div>`,
    pause:({run:r,sim,profile:p})=>{
      const h=heroes[r.hero], s=sim.stats;
      return `${title(stageName(r),'Game Paused',true)}${sim.rush?'':worldButton}
        <div class="build">
          <div class="resume-hero">${face(r.hero)}<b>${h.name}</b>${sim.duo?face(r.partner)+'<b>'+heroes[r.partner].name+'</b>':'<small>'+h.role+'</small>'}${sim.rush?'<span class="amount gold">'+icon('crown')+number(sim.rush.score)+'</span>':gold(sim.run.gold)}</div>
          <div class="stat-pills">
            <span data-tip="Health">${icon('heart')} ${Math.ceil(sim.player.hp)} / ${s.maxHp}</span>
            ${sim.duo?`<span data-tip="Player 2 health">${icon('heart')} ${Math.ceil(sim.team[1].hp)} / ${sim.team[1].stats.maxHp}</span>`:''}
            <span data-tip="Damage multiplier">${icon('swords')} ${Math.round(s.multiplier*100)}%</span>
            ${sim.duo?'':`<span data-tip="Damage reduction">${icon('shield')} ${Math.round(s.armor*100)}%</span><span data-tip="Movement speed">${icon('boot')} ${Math.round(s.speed)}</span>`}
          </div>
          <div class="inventory">${slots(r)}</div>
        </div>
        ${instructions(r,p)}
        <div class="actions pause-options">${button('guide','Guide','book')}${button('settings','Settings','settings')}${button('leave',sim.rush?'End Attempt':'Save & Exit')}</div>
        <div class="actions">${button('resume','Resume','play',true,'data-default')}</div>
        <p class="hint">${sim.rush?'Leaving ends this attempt without a score. Your campaign is safe.':'Saving returns you to the start of this '+(r.wave===2?'boss fight':'wave')+'.'}</p>`;
    },
    boon:({run:r,profile:p})=>`${saveExit}${title('Wave 1 cleared &nbsp;·&nbsp; '+levels[r.level].name,'Choose an Upgrade')}
      <p class="muted">${DB.hasPartner(r)?'Both heroes gain the selected upgrade.':'Upgrades last for this run.'} You earned ${gem('2')} mastery shards.</p>
      <div class="cards boon-cards">${r.choices.map((id,i)=>{
        const b=DB.boon(r.hero,id), b2=DB.hasPartner(r)&&id<3?DB.boon(r.partner,id):null;
        return `<button class="card" data-action="choose" data-i="${id}">
          <span class="paired"><span class="tile big">${art(b.icon,!b.item)}</span>${b2?`<span class="tile big">${art(b2.icon,true)}</span>`:''}</span>
          <span class="eyebrow">${b.key?(b2?keyName(p,id)+' + '+keyName(p,id,1):keyName(p,id))+' &nbsp;·&nbsp; Rank '+(1+r.boons[id]):'Passive'}</span>
          <h3>${b.name}</h3><p>${b.text}</p>${b2?`<h3>${b2.name}</h3><p>${b2.text}</p>`:''}
          <span class="choose">${key(i+1)} Choose</span>
        </button>`;
      }).join('')}</div><p class="hint">Choose a card to start wave 2. Health restored by up to 25%.</p>`,
    shop:({run:r,profile:p})=>{
      const price=r.rerolls===0?0:15,full=r.items.length>=6;
      const max=DB.stats(r,p.mastery).maxHp;
      const max2=DB.hasPartner(r)?DB.stats(r,p.mastery,r.partner).maxHp:0;
      return `${title('Wave 2 cleared &nbsp;·&nbsp; '+levels[r.level].name,'Pip’s Market')}
        <div class="market-head">${entity(-1)}<span>${gem('+2')} mastery shards</span>${gold(r.gold)}${saveExit}</div>
        <div class="cards market-cards">${r.offers.map(id=>{
          if(id===-1)return `<div class="card sold">${icon('check')}<h3>Equipped</h3></div>`;
          const item=items[id], locked=full||r.gold<item.price;
          return `<button class="card" data-action="buy" data-i="${id}" ${locked?'aria-disabled="true"':''}>
            <span class="tile">${art(id)}</span>
            <h3>${item.name}</h3><p>${item.text}</p><span class="price">${gold(item.price)}</span>
          </button>`;
        }).join('')}</div>
        <div class="market-bottom">
          <div><div class="inventory">${slots(r,true)}</div><p class="hint">${full?'Bag full. ':''}Select gear to forge or sell.</p></div>
          <div class="shop-tools">
            <button data-action="heal" ${(r.hp>=max&&(!max2||r.hp2>=max2))||r.gold<25?'disabled':''}>${art(12)} Heal &nbsp;${gold(25)}</button>
            <button data-action="roll" ${r.gold<price?'disabled':''}>${icon('reroll')} Refresh ${price?gold(15):'<span class="green">Free</span>'}</button>
          </div>
        </div>
        <div class="boss-line"><div>${entity(r.level)}<div><small>Next opponent</small><h3>${levels[r.level].boss}</h3>
          <span class="hint">${levels[r.level].tip}</span></div></div>
          <div><div class="health-list"><span class="health">${icon('heart')}${Math.ceil(r.hp)} / ${max}</span>${max2?`<span class="health">${icon('heart')}${Math.ceil(r.hp2)} / ${max2}</span>`:''}</div>${button('boss','Fight Boss','swords',true,'data-default')}</div>
        </div>`;
    },
    sell:({sell:id,run:r})=>{
      const item=items[id],forged=DB.isForged(r,id);
      const price=item.forgeCost,need=price-r.gold;
      return `${title('Pip’s Forge',item.name,true)}
      <div class="forge-show">
        <span class="tile big${forged?' forged':''}">${art(id)}</span>
        ${forged?'':`<div><h3>Equipped</h3><p>${item.text}</p></div>`}
        <div><h3 class="gold">${icon('spark')} ${forged?'Forged':'After forging'}</h3><p>${item.forgedText}</p></div>
      </div>
      <p class="muted">${gold(r.gold)} available ${forged?' · Fully upgraded':need>0?' · Earn '+need+' more to forge':' · Upgrade lasts for this run'}</p>
      <div class="actions">${button('close','Keep')}${button('sell','Sell '+gold(DB.sellValue(r,id)))}${forged?'':button('forge','Forge '+gold(price),'hammer',true,need>0?'disabled':'')}</div>`;
    },
    victory:({run:r})=>{
      const l=levels[r.level],end=r.level===4;
      return `${title('Stage '+num(r.level+1)+' cleared &nbsp;·&nbsp; '+l.name,end?'The Clock Turns':'Beacon Lit')}${worldButton}
        <div class="story"><div class="art-spot">${entity(5,'chest',1)}</div><div><p>${l.victory}</p><p class="reward-line">${gem('+'+(5+r.level))} Mastery shards &nbsp; ${gold('+'+(45+r.level*10))} Gold</p></div></div>
        ${stats(r)}
        <div class="actions">${button('leave','Heroes')}${button('mastery','Mastery','tree')}${button(end?'ending':'advance',end?'Watch Ending':'Next Stage','right',true,'data-default')}</div>`;
    },
    defeat:({run:r,sim})=>`${title(stageName(r),'Fallen in Battle')}
      <p class="copy">${r.wave===2?levels[r.level].tip:'Keep moving and dash through red warning zones.'} Retry this fight with full health and your current equipment.</p>
      ${stats(sim.run)}
      <div class="actions">${button('leave','Heroes')}${button('mastery','Mastery','tree')}${button('retry','Try Again','reroll',true,'data-default')}</div>`,
    ending:({run:r})=>`${title('Epilogue','The First Morning')}
      <canvas id="morning" aria-label="Dawn breaks over five beacons. Pip and the heroes meet on the hillside."></canvas>
      <p class="copy">Sunlight reaches Emberwood for the first time in seven years. Orin sets the clock a minute slow. It gives him and Pip time for a walk before the morning bell.</p>
      ${stats(r)}<div class="actions">${button('finish','Return to Heroes','crest',true,'data-default')}</div>`,

    mastery:({profile:p})=>`${title('Permanent upgrades','Mastery',true)}
      <p class="muted">${gem(p.shards)} available &nbsp;·&nbsp; Clear waves to earn shards for all five heroes.</p>
      <div class="mastery-grid">${DB.masteries.map((m,i)=>{
        const count=p.mastery[i],cost=DB.rankCost(count),maxed=count>=m.max;
        return `<button class="node" data-action="upgrade" data-i="${i}" style="--color:${m.color}" aria-disabled="${maxed||p.shards<cost}">
          <span class="node-icon">${icon(m.icon)}</span>
          <div><h3>${m.name}</h3><span>${m.text} / rank</span>
            <div class="ticks">${Array.from({length:m.max},(_,k)=>`<i class="${k<count?'on':''}"></i>`).join('')}</div>
          </div>
          <div class="cost">${maxed?'Max':gem(cost)+icon('plus')}</div>
        </button>`;
      }).join('')}</div>
      <div class="actions">
        ${p.mastery.some(n=>n)?button('refundPrompt','Refund Ranks','reroll'):''}
        ${button('close','Done','check',true,'data-default')}
      </div>`,
    refund:()=>`${title('Mastery','Refund all ranks?',true)}
      <p class="copy">Recover every shard you’ve spent and choose new ranks. Your unlocked stages and equipped items will stay.</p>
      <div class="actions">${button('close','Cancel')}${button('refund','Refund All','reroll',true)}</div>`,
    guide:({hero,run:r,screen,tab,profile:p,riftGuide})=>{
      if(riftGuide)r=DB.rift.create(p,p.kit,1);
      const inRun=screen==='arena'||riftGuide;
      const group=screen==='home'?p:r,duo=DB.hasPartner(group);
      const second=duo&&tab===4;
      const passives=inRun?[3,4,5].filter(i=>r.boons[i]).map(i=>DB.boon(r.hero,i)):[];
      const index=second?group.partner:group.hero,h=heroes[index];
      const pages=[
        `<div class="lesson">
          ${instructions(group,p)}
          <div class="lesson-row">${icon('swords')}<div><h3>Keep moving</h3><p>${duo?'Stand near a fallen partner for 1.5 seconds to revive them.':'Use '+movement(p)+' or '+movement(p,1)+', click to move, or drag to steer.'} Your hero attacks the nearest enemy in reach. Melee heroes need to get close.</p></div></div>
          <div class="lesson-row">${icon('spark')}<div><h3>Cast and dodge</h3><p>${duo?'Both heroes aim automatically. Use '+keyName(p,3)+' for P1 or '+keyName(p,3,1)+' for P2 to dash.':'Press a skill key or tap its icon. Spells aim for you. Use '+keyName(p,3)+' to dash.'} Dash through a hit to counter and cut skill cooldowns by 2 seconds. Green crosses heal you.</p></div></div>
          <div class="lesson-row">${icon('crown')}<div><h3>${r?.mode==='rift'?'Chain your kills':'Light five beacons'}</h3><p>${r?.mode==='rift'?'Orin’s broken clock has opened a rift. Survive 90 seconds to seal it. Every fourth kill raises your multiplier up to 5×. Four seconds without a kill breaks the chain. Hourglasses recharge your ultimate.':'Pick a skill upgrade after wave 1. Buy gear after wave 2, then select it to forge or sell. Crowned foes drop extra gold. Defeat the guardian to move on.'}</p></div></div>
          <p class="hint">Esc or P pauses. Hold a skill key to cast again when ready. ${r?.mode==='rift'?'Your campaign stays safe.':'Campaign fights save automatically.'}</p>
        </div>`,
        `<div class="guide-skills">${[...h.skills,DB.dash].map((ability,i)=>{
          const rank=inRun&&i<3&&r.boons[i];
          const cd=inRun?DB.stats(r,p.mastery,index).cooldown[i]:ability.cd*(i===3?1:1-p.mastery[3]*.04);
          return `<div class="lesson-row"><span class="tile">${art(ability.icon,true)}</span>
            <div><h3>${ability.name} ${key(keyName(p,i,second?1:0))} <small>${+cd.toFixed(1)}s cooldown</small></h3><p>${ability.text}${rank?' Rank '+r.boons[i]+' · '+DB.boon(index,i).text:''}</p></div></div>`;
        }).join('')}
         ${passives.length?`<div class="active-perks">${passives.map(b=>`<p><b>${b.name}</b> · ${b.text}</p>`).join('')}</div>`:''}
        </div>`,
        `<div class="guide-items">${items.map(item=>`<div>${art(item.icon)}<div><b>${item.name}</b><p>${item.text}</p></div></div>`).join('')}</div>`,
        `<div class="lore"><div class="story"><div class="art-spot">${entity(-1,'fox')}</div><div><h3>${levels[0].short}</h3><p>${levels[0].story}</p></div></div>
         <div class="chapters">${levels.map((l,i)=>`<button data-action="chapter" data-i="${i}" ${p.clears[i]?'':'disabled'}>${icon(p.clears[i]?'book':'lock')}<span>${num(i+1)} &nbsp; ${l.name}</span>${p.clears[i]?p.clears[i]+' '+(p.clears[i]===1?'clear':'clears')+icon('right'):'Unfinished'}</button>`).join('')}</div>
         ${p.wins?`<p class="hint">Dawns restored &nbsp; ${p.wins}${p.best?' &nbsp; · &nbsp; Best full run &nbsp; '+time(p.best):''}</p>`:''}
        </div>`
      ];
      const terrain=DB.land.places;
      pages.push(`<div class="terrain-guide">
        <div class="lesson-row">${icon('map')}<div><h3>Plan a route</h3><p>${p.settings.keys.includes('KeyG')?'Tap the map':'Press G or tap the map'} to pause and set a destination. Cover blocks enemy shots and charges. You can dash across it. Dodge beams and red circles.</p></div></div>
        <p>Step on a glowing rune to use it. Runes recharge in 18 seconds. The first use in each campaign stage earns a mastery shard.</p>
        <div class="terrain-list">${terrain.map((s,i)=>`<div style="--rune:${s.color}">${icon(s.symbol)}<div><h3>${s.name} ${p.runes[i]?icon('check'):''}</h3><b>${levels[i]?.name||'Rift Rush'}</b><p>${s.effect}</p></div></div>`).join('')}</div></div>`);
      const names=['How to play',duo?'P1 · '+heroes[group.hero].name:h.name+'’s skills','Items','Story'];
      if(duo){names.push('P2 · '+heroes[group.partner].name);pages.splice(4,0,pages[1])}
      names.push('Terrain');
      return `${title('Duskbound','Field Guide',true)}${tabs(names,tab)}
        <div class="guide-inner">${pages[tab]}</div>`;
    },
    chapter:({chapter})=>{
      const l=levels[chapter];
      return `${title('Stage '+num(chapter+1)+' &nbsp;·&nbsp; '+l.name,l.short,true)}
        <div class="story"><div class="art-spot">${entity(chapter)}</div><div><p>${l.story}</p><p>${l.victory}</p></div></div>
        <div class="actions">${button('close','Back to Guide','book',true)}</div>`;
    },
    files:({profile:p,canSave})=>`${title('Duskbound','Save File',true)}
      <div class="resume-hero">${face(p.hero)}<span>${heroes[p.hero].name}<br><small>${p.unlocked+1} of 5 stages unlocked</small></span>${gem(p.shards)}</div>
      <p class="copy">${canSave?'Progress saves automatically in this browser.':'Browser storage is unavailable. Export your progress before closing this window.'} To move to another browser or the offline game, export your save and import it there.</p>
      <div class="actions">${button('pickFile','Import','open')}${button('exportFile','Export Save','download',true,'data-default')}</div>`,
    restore:({incoming:q})=>`${title('Import save','Replace Progress?',true)}
      <div class="resume-hero">${face(q.hero)}<span>${heroes[q.hero].name}<br><small>${q.unlocked+1} of 5 stages unlocked</small></span>${gem(q.shards)}</div>
      <p class="copy">This save has ${q.mastery.reduce((a,b)=>a+b,0)} mastery ranks${q.checkpoint?' and a checkpoint in '+levels[q.checkpoint.level].name:''}. Importing it will replace the progress, checkpoint and settings in this browser.</p>
      <div class="actions">${button('close','Cancel')}${button('restoreFile','Replace Save','open',true)}</div>`,
    keys:({profile:p,binding})=>{
      const {labels,at}=DB.keyboard;
      return `${title('Settings · Keyboard','Combat Keys',true)}
        <p class="muted">Select an action and press a new key. Choosing a key already in use swaps the two bindings.</p>
        <div class="key-grid">${[0,1].map(seat=>`<div>
          <h3>Player ${seat+1}</h3>
          ${[4,5,6,7,0,1,2,3].map(i=>{
            const slot=at(i,seat),active=binding===slot;
            const name=keyName(p,i,seat);
            return `<button data-action="bindKey" data-i="${slot}" aria-pressed="${active}" aria-label="Player ${seat+1}, ${labels[i]}, ${name}"><span>${labels[i]}</span>${key(active?'…':name)}</button>`;
          }).join('')}
        </div>`).join('')}</div>
        <p role="status" class="hint">${binding<0?'P and Esc pause the game. Solo players can also use Player 2’s movement keys.':'Press a letter, number, arrow, punctuation key, Space or Shift. Esc cancels.'}</p>
        <div class="actions">${button('resetKeys','Reset Keys','reroll')}${button('close','Done','check',true,'data-default')}</div>`;
    },
    settings:({profile:p,screen})=>{
      const s=p.settings;
      const toggle=(label,name)=>`<button class="toggle" role="switch" aria-checked="${s[name]}" data-action="toggle" data-key="${name}"><span>${label}</span><i></i></button>`;
      return `${title('Game options','Settings',true)}
        <div class="setting"><div class="eyebrow">Difficulty</div>
          ${tabs(DB.difficulties.map(d=>d.name),s.difficulty,'difficulty')}
          <p class="hint">${DB.difficulties[s.difficulty].desc} Applies to new runs.</p>
        </div>
        <div class="setting two">${toggle('Master sound','sound')}${toggle('Music','music')}
          <label class="volume">Volume<input type="range" aria-label="Volume" min="0" max="100" value="${Math.round(s.volume*100)}" id="volume"></label>
        </div>
        <div class="setting two">${toggle('Screen shake','shake')}${toggle('Damage numbers','numbers')}${toggle('Ambient motion','motion')}</div>
        <div class="setting"><div class="eyebrow">Graphics</div>${tabs(['Low','Auto','High'],['low','auto','high'].indexOf(s.quality),'quality')}</div>
        <div class="actions">${screen==='home'?button('files','Save File','open'):''}${button('keys','Keys','keys')}${button('close','Done','check',true,'data-default')}</div>`;
    }
  };
  DB.views={panels,face,slots,time,art,gold,gem,button};
})();
