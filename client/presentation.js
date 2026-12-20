import {beats,clock,drawRate,drawPeak,drawVoiceLead,hitRecovery,strikeRecovery} from '../racing/beats.mjs'

export function createPresentation({seat,names,assets,view,sound,current,
 now=()=>performance.now(),wait=ms=>new Promise(resolve=>setTimeout(resolve,ms)),later=setTimeout}){
 const {loadCards,ensureModel,name,codes,draw}=assets
 const {voice,tone}=sound
 const {say,info,announce}=view
 let materials=null

 async function present(s,old,g,version){
  try{await run(s,old,g,version)}
  catch(error){
   if(!current(g,version))return
   materials=null
   s.cast=s.flip=s.onDraw=null
   s.action=s.drawTime=-1
   try{view.lock(false)}finally{view.failed(error)}
  }
 }
 async function run(s,old,g,version){
  s.phase='plan';view.lock(true)
  let duration=0
  const valid=()=>current(g,version)
  const lines=g.lines,timing=lines?.timing??beats(g,old,lines?.events)
  s.action=-1;s.drawTime=-1;s.onDraw=null
  const timed=g.events.some(e=>['draw','strike','block','damage'].includes(e.kind))
  for(const e of g.events)if(e.kind==='chain')loadCards([e.code]).catch(()=>{})
  // Only a revealed monster can delay the entrance. Never fetch hidden opponents.
  const visible=g.sides.flatMap(row=>row.field.slice(0,5).filter(c=>c?.position&5).map(c=>c.code))
  const needed=visible.map(ensureModel).filter(Boolean)
  for(const code of g.sides[seat].hand)ensureModel(code)
  if(needed.length&&!timed)await Promise.race([Promise.all(needed),wait(1500)])
  if(!valid())return
  const step=clock(now,wait),afterEntrance=[]
  for(const [j,e] of g.events.entries()){
   if(!valid())return
   const p=e.p^seat,i=e.i
   const cue=lines?.events[j]
   // Keep simultaneous chain links behind the mandatory summon trigger.
   if(e.kind==='chain'&&(e.onSummon||afterEntrance.length)){
    if(cue)afterEntrance.push(cue)
    if(e.onSummon)continue
   }else if(e.kind!=='draw'){
    const reaction=['block','leave','damage'].includes(e.kind)
    const routine=e.kind==='phase'||/^(YOU|JAK)(32|3[4-9]|fx[1-3])$/.test(cue)
    voice(cue,reaction?'reaction':routine?'routine':false)
   }
   if(e.kind==='phase'){
    const battle=e.phase===8
    say(names[e.p]+(battle?' · 战斗阶段':' · 回合结束'))
    await step(timing[j])
    if(!valid())return
   }
   if(e.kind==='draw'){
    if(cue)sound.prepare(cue,true)
    s.cast=null;s.active=p;s.drawOwner=p;s.drawId=(s.drawId||0)+1;s.drawTime=0
    const id=s.drawId
    s.onDraw=frame=>{
     if(!valid()||s.drawId!==id||!s.onDraw)return
     s.onDraw=null
     const lead=(drawPeak(e.p)-frame)/drawRate-drawVoiceLead(e.p)
     if(cue)sound.draw(cue,lead,()=>valid()&&s.drawId===id&&s.drawTime>=0)
     tone()
    }
    await step(timing[j])
    if(!valid())return
    s.onDraw=null
   }
   if(e.kind==='reveal'){say('公开手牌 · '+e.codes.map(name).join(' / '));await step(timing[j])}
   if(e.kind==='declare'){
    say(names[e.p]+' 宣言攻击')
   }
   if(e.kind==='chain'){
    info(e.code)
    say(names[e.p]+' 发动 '+name(e.code));tone(800)
    if(e.zone===8&&i<10&&s.fields[p][i]===8){
     s.flip={p,i,age:0,face:codes.indexOf(e.code),draw}
    }else if(e.zone===8&&i<10){
     s.cast={p,i,age:0,id:codes.indexOf(e.code),spell:true}
     view.showCards(s)
    }
    await step(timing[j])
   }
   if(e.kind==='strike'||e.kind==='block'){
    const id=s.fields[p][i]
    if(id!=null){
     s.strike=assets.strike(id,e.kind==='block');s.action=p*10+i;s.attackTime=0;s.target=e.j<0?-1:(1-p)*10+e.j
     say(name(codes[id])+(e.kind==='block'?' · 攻击被无效':e.j<0?' · 直接攻击':' · 攻击'))
     s.strike.impact=timing[j]/1000
     tone(275)
    }
    await step(timing[j])
    if(id!=null){
     if(!valid())return
     s.attackTime=Math.max(s.attackTime,s.strike.impact);s.strike.hit=true;duration=Math.max(duration,strikeRecovery)
    }
   }
   if(e.kind==='damage'&&e.n>0){
    const kind=e.hit,n=e.n,force=({direct:1,battle:.59,effect:.36})[kind]*(.52+.55*Math.min(1,n/3000))
    s.hits[p]={amount:n,age:0,kind,force,side:p?1:-1};if(!p)s.stun=1.35
    view.hit(p,e.p,g.sides[e.p])
    tone(125);duration=Math.max(duration,hitRecovery)
   }
   if(e.kind==='leave'){
    s.departures.set(10*p+i,e.why)
    if(e.why==='material'&&g.summoning&&!materials)materials=old
   }
  }
  if(!valid())return
  if(lines?.tuning){
   const ms=await Promise.race([new Promise(resolve=>voice(lines.tuning,false,resolve,valid)),wait(5000).then(()=>0)])
   if(!valid())return
   if(ms>1490)await wait(ms-1490)
   if(!valid())return
  }
  if(materials&&g.summoning){
   view.lock(false);return
  }
  if(materials){old=materials;materials=null}
  s.cast=null;s.flip=null
  if(old)for(let p=0;p<2;p++){
   const row=g.sides[p^seat]
   row.field.forEach((c,i)=>{
    const was=old.sides[p^seat].field[i]
    if(c&&(!was||was.code!==c.code&&s.departures.has(10*p+i))){
     const arrival=i<5&&g.events.findLast(e=>e.kind==='arrival'&&e.p===(p^seat)&&e.i===i)
     const sync=!!arrival?.extra
     const cue=lines?.field[p^seat][i]
     if(sync&&cue){
      sound.prepare(cue)
      later(()=>{if(valid())voice(cue)},1490)
     }else voice(cue,i>=5||/^(YOU|JAK)1[6-9]$/.test(cue)?'routine':false)
     if(i<5&&(c.position&5)){
      announce(c,name(c.code),c.level??assets.level(c.code),sync?1490:510,sync?1780:1460)
     }
     s.cast={p,i,age:0,id:i>=5?8:codes.indexOf(c.code),sync}
     duration=Math.max(duration,sync?3300:i>=5?1150:2010)
     say(names[p^seat]+(i>=5?' 盖放卡片':sync?' 同调召唤 '+name(c.code):c.position&5?' 召唤 '+name(c.code):' 里侧守备'))
    }else if(was&&(!c||c.position!==was.position)){
     const reveal=i<5&&c&&(c.position&5)
     if(reveal)announce(c,name(c.code),c.level??assets.level(c.code),0,1230,was)
     duration=Math.max(duration,reveal?1250:900)
    }
   })
  }
  view.commit(g)
  for(const key of lines?.finale??[])voice(key)
  if(duration)await wait(duration)
  if(!valid())return
  const triggered=g.events.find(e=>e.onSummon)
  if(triggered){
   view.trigger(triggered.code,old,g)
   for(const cue of afterEntrance)voice(cue)
  }
  s.cast=null;s.action=-1;s.drawTime=-1;view.lock(false)
 }
 return {present,reset(){materials=null}}
}
