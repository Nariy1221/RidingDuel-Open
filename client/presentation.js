const voiceGroups=typeof PACK_VOICE==='undefined'?{routine:[],special:[],summon:[]}:PACK_VOICE
import {paymentPlan,beats,clock,drawRate,drawPeak,drawVoiceLead,hitRecovery,strikeRecovery} from '../racing/beats.mjs'

export function createPresentation({seat,names,assets,view,sound,current,
 now=()=>performance.now(),wait=ms=>new Promise(resolve=>setTimeout(resolve,ms)),later=setTimeout}){
 const {loadCards,ensureModel,name,codes,draw}=assets
 const {voice,tone}=sound
 const {say,info,announce}=view
 let materials=null,depth=0
 const denied=new Set(),genericAt=new Map()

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
  const activated=new Set()
  const fx=(key,delay=0)=>sound.cue?.(key,delay,valid)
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
  let step=clock(now,wait)
  const afterEntrance=[]
  let deferChain=false
  const knockout=view.skid&&(g.winner===0||g.winner===1)&&g.events.some(e=>
   e.kind==='damage'&&e.n>0&&e.p!==g.winner&&g.sides[e.p].lp===0)
  for(const [j,e] of g.events.entries()){
   if(!valid())return
   const p=e.p^seat,i=e.i
   const cue=lines?.events[j]
   if(sound.cue){
    if(e.kind==='chain'){
     if(e.link===1)denied.clear()
     depth=e.link
     if(depth>1)fx('chaincatch',145)
    }
    if(e.kind==='negate'&&!denied.has(e.link)){
     denied.add(e.link)
     if(fx('chaincut'))await step(340)
    }
    if(e.kind==='resolve'&&depth>1&&!denied.has(e.link)&&fx('chainfree'))await step(340)
    if(!valid())return
   }
   // Keep simultaneous chain links behind the mandatory summon trigger.
   if(e.kind==='chain'&&(e.onSummon||deferChain)){
    deferChain=true
    if(cue)afterEntrance.push(cue)
    if(e.onSummon)continue
   }else if(e.kind!=='draw'&&!(view.skid&&e.kind==='damage')&&!s.fall){
    const reaction=['block','leave','damage'].includes(e.kind)
    const routine=e.kind==='phase'||voiceGroups.routine.includes(cue)
    if(knockout&&cue&&(e.kind==='declare'||e.kind==='chain')){
     // The crash already contains the losing rider's voice. Let the last
     // attack call reach its final syllable before starting that track.
     const ms=await Promise.race([new Promise(resolve=>voice(cue,false,resolve,valid)),wait(5000).then(()=>0)])
     if(!valid())return
     const lead=e.kind==='declare'?timing[g.events.findIndex(x=>x.kind==='strike')]||0:timing[j]
     if(ms>lead)await wait(Math.min(5000,ms-lead))
     if(!valid())return
     step=clock(now,wait)
    }else if(e.kind==='chain')voice(cue,'effect',undefined,valid)
    else voice(cue,reaction?'reaction':routine?'routine':false)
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
     if(!fx('draw'))tone()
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
    const cost=paymentPlan(e,g,old)
    say(names[e.p]+' 发动 '+name(e.code)+(cost?' · 支付 '+cost.count+' SPC':''))
    if(cost)view.paySP?.(p,cost,valid)
    if(!e.monster){
     const slot=10*p+i,zone=e.zone===8&&i>=5&&i<10
     const before=zone&&old?.sides[e.p].field[i]
     const light=()=>{if(valid())fx('glow')}
     if(zone&&!activated.has(slot)&&before&&!(before.position&5)){
      s.flip={p,i,age:0,face:codes.indexOf(e.code),draw,onTurn:()=>{if(valid())fx('open')},onLight:light}
     }else if(zone&&!activated.has(slot)&&!before){
      s.cast={p,i,age:0,id:codes.indexOf(e.code),spell:true,onLight:light}
      view.showCards(s)
     }else light()
     if(zone)activated.add(slot)
    }
    if(!sound.cue)tone(800)
    await step(timing[j])
   }
   if(e.kind==='strike'||e.kind==='block'){
    const id=s.fields[p][i]
    if(id!=null){
     s.strike=assets.strike(id,e.kind==='block');s.action=p*10+i;s.attackTime=0;s.target=e.j<0?-1:(1-p)*10+e.j
     say(name(codes[id])+(e.kind==='block'?' · 攻击被无效':e.j<0?' · 直接攻击':' · 攻击'))
     s.strike.impact=timing[j]/1000
     if(!fx('attack',Math.max(0,timing[j]-490)))tone(275)
    }
    await step(timing[j])
    if(id!=null){
     if(!valid())return
     if(e.kind==='block')fx('block')
     else if(!g.events.some(ev=>ev.kind==='damage'&&ev.n>0))fx('damage')
     s.attackTime=Math.max(s.attackTime,s.strike.impact);s.strike.hit=true;duration=Math.max(duration,strikeRecovery)
    }
   }
   if(e.kind==='damage'&&e.n>0){
    const kind=e.hit,n=e.n,force=({direct:1,battle:.59,effect:.36})[kind]*(.52+.55*Math.min(1,n/3000))
    const fatal=(g.winner===0||g.winner===1)&&g.winner!==e.p&&g.sides[e.p].lp===0
    view.skid?.(e.p,fatal)
    s.hits[p]={amount:n,age:0,kind,force:Math.max(.79,force),side:p?-1:1};if(!p)s.stun=1.35
    view.hit(p,e.p,g.sides[e.p])
    if(!view.skid)tone(125)
    duration=Math.max(duration,hitRecovery)
   }
   if(e.kind==='leave'){
    if(e.why==='destroy')duration=Math.max(duration,i<5?910:1180)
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
  const sets=[],rings=new Map(),setOwners=new Set(),entrances=new Set()
  s.onRing=(p,i)=>{const key=rings.get(p*10+i);if(key&&valid())fx(key)}
  s.onBreak=()=>{if(valid())fx('shatter')}
  if(old)for(let p=0;p<2;p++){
   const row=g.sides[p^seat]
   row.field.forEach((c,i)=>{
    const was=old.sides[p^seat].field[i]
    // Face-up spell/trap placement is already animated by the chain above.
    if(i>=5&&c&&(c.position&5)){
     if(was&&!(was.position&5)&&!activated.has(10*p+i))fx('open')
     return
    }
    if(c&&(!was||was.code!==c.code&&s.departures.has(10*p+i))){
     const arrival=i<5&&g.events.findLast(e=>e.kind==='arrival'&&e.p===(p^seat)&&e.i===i)
     const sync=!!arrival?.extra&&assets.synchro?.(c.code)!==false
     let cue=lines?.field?.[p^seat]?.[i]
     // One call per simultaneous group. Never queue a row of stale card names.
     const group=c.position&5?entrances:setOwners
     if(cue&&!sync){
      if(group.has(p))cue=undefined
      else group.add(p)
     }
     const generic=voiceGroups.special.includes(cue)
     const repeat=generic&&now()-(genericAt.get(cue)??-Infinity)<4500
     if(generic)genericAt.set(cue,now())
     if(repeat)cue=undefined
     if(sync&&cue){
      sound.prepare(cue)
      later(()=>{if(valid())voice(cue)},1490)
     }else if(!(c.position&5))voice(cue,false,undefined,valid)
     else voice(cue,voiceGroups.summon.includes(cue)?'routine':false)
     if(i<5&&(c.position&5)){
      if(sync){
       const prior=old.sides[p^seat].field
       const tuner=prior.find((m,j)=>m&&j<5&&assets.tuner?.(m.code)&&s.departures.get(10*p+j)==='material')
       const level=c.level||assets.level(c.code)||5
       const count=Math.max(1,Math.min(12,level-1,tuner?.level||assets.level?.(tuner?.code)||3))
       s.syncCounts={count,stars:Math.max(1,level-count)}
       fx('sync:'+count+':'+s.syncCounts.stars)
      }else{
       rings.set(10*p+i,repeat?'followup':'summon')
      }
      announce(c,name(c.code),c.level??assets.level(c.code),sync?1740:880,sync?1530:1460,undefined,sync)
     }
     if(i>=5||!(c.position&5))sets.push(i)
     s.cast={p,i,age:0,id:i>=5?8:codes.indexOf(c.code),sync}
     duration=Math.max(duration,sync?3300:i>=5?1150:2010)
     say(names[p^seat]+(i>=5?' 盖放卡片':sync?' 同调召唤 '+name(c.code):c.position&5?' 召唤 '+name(c.code):' 里侧守备'))
    }else if(was&&(!c||c.position!==was.position)){
     const reveal=i<5&&c&&(c.position&5)
     if(c&&i<5)fx('change')
     if(reveal)announce(c,name(c.code),c.level??assets.level(c.code),0,1230,was)
     duration=Math.max(duration,reveal?1250:900)
    }
   })
  }
  if(sets.length)fx(sets.length>1?'pair':'set',980)
  view.commit(g)
  if(g.winner!=null&&s.fall){
   const fall=s.fall
   say(names[fall.owner]+' · LP 0')
   await wait(Math.max(0,10650-(performance.now()-fall.start)))
   if(!valid()||fall!==s.fall)return
   const victory=g.lines?.finale?.[1]
   if(victory)voice(victory,false,undefined,valid)
   duration=0
  }else if(!s.fall){
   if(g.winner!=null&&old?.winner==null)fx('finish',1300)
   for(const key of lines?.finale??[])voice(key)
  }
  if(duration)await wait(duration)
  if(!valid())return
  const triggered=g.events.find(e=>e.onSummon)
  if(triggered){
   view.trigger(triggered.code,old,g)
   for(const cue of afterEntrance)voice(cue,'explain',undefined,valid)
  }
  s.cast=null;s.action=-1;s.drawTime=-1;view.lock(false)
 }
 return {present,reset(){materials=null;depth=0;denied.clear();genericAt.clear()}}
}
