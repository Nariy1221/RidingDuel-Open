import {cueEvent,cueChanges} from '../effects/event-layer.js'
import {meteorEvent} from '../effects/meteor.js'
import {exchange} from '../effects/combat.js'
import {tempo,entrance} from '../racing/tempo.mjs'
const voiceGroups=typeof PACK_VOICE==='undefined'?{routine:[],special:[],summon:[]}:PACK_VOICE
import {paymentPlan,layerTime,handoff,exitTime,summonTime,beats,clock,drawRate,drawFrame,drawPeak,drawVoiceLead,hitRecovery,strikeRecovery} from '../racing/beats.mjs'

export function createPresentation({seat,names,assets,view,sound,current,
 now=()=>performance.now(),wait=ms=>new Promise(resolve=>setTimeout(resolve,ms)),later=setTimeout}){
 const {loadCards,ensureModel,name,codes,draw}=assets
 const {voice,tone}=sound
 const chainTone=hz=>{if(!globalThis.document?.hidden)tone(hz)}
 const {say,info,announce}=view
 let materials=null,depth=0
 const denied=new Set(),genericAt=new Map()

 async function present(s,old,g,version){
  try{
   if(!g.frames?.length||!old||!g.events.length){await run(s,old,g,version);return}
   let start=0
   // A lower link can start in the same engine step as an extra-deck arrival.
   // Show the actual intermediate board before moving on to that link.
   const frames=[]
   for(const f of g.frames){
    if(g.events[f.at]?.kind==='solving'&&g.events[f.at-1]?.kind==='arrival'&&g.events[f.at-1].extra&&frames.at(-1)?.at!==f.at-1)
     frames.push({...f,at:f.at-1,entrance:true})
    frames.push(f)
   }
   for(const {at,sides,entrance} of [...frames,{at:g.events.length,sides:g.sides}]){
    if(!current(g,version))return
    const end=at+1,lines=g.lines,final=at===g.events.length
    const field=[{},{}]
    // Only the arrivals in this slice may speak, including the synthetic
    // entrance before a lower link. Never reuse the final slot's cue.
    for(let j=start;j<end;j++){
     const e=g.events[j]
     if(e?.kind==='arrival')field[e.p][e.i]=lines?.arrivals?.[j]
    }
    const partial={...g,sides,events:g.events.slice(start,end),
     lines:lines&&{...(final?lines:{}),field,events:lines.events?.slice(start,end),timing:lines.timing?.slice(start,end)}}
    await run(s,old,partial,version,g,final)
    if(!current(g,version))return
    if(entrance){
     const step=g.events[end]
     if(step?.missedEffects?.length)view.missed?.(step)
     else if(step?.stack.at(-1)?.code===53582587&&sides[g.events[at].p].field[g.events[at].i]?.code===24696097)view.lateResponse?.()
     await wait(700)
     if(!current(g,version))return
    }
    if(g.events[at]?.kind==='resolve'){
     view.chain?.('pop',g.events[at],partial);await wait(g.events[at].depth>=6?handoff:245)
    }
    old=partial;start=end
   }
  }
  catch(error){
   if(!current(g,version))return
   materials=null
   s.arrivals=s.cast=s.flip=s.onDraw=null
   s.action=s.drawTime=-1
   try{view.lock(false)}finally{view.failed(error)}
  }
 }
 async function run(s,old,g,version,source=g,final=true){
  s.phase='plan';view.lock(true)
  const mode=s.tempo,pace=tempo(mode)
  const fast=source.events.some(e=>e.kind==='solving'&&e.depth>=6)
  let duration=0
  const valid=()=>current(source,version)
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
  // Live play has no future event list. Let independent actions overlap,
  // then wait only for the outstanding part of a dependent appearance.
  if(s.entryEnds?.size){
   const at=now()
   let end=at
   for(const [key,until] of s.entryEnds){
    const p=(Math.floor(key/10)^seat),i=key%10
    if(until<=at){s.entryEnds.delete(key);continue}
    const was=old?.sides[p].field[i],next=g.sides[p].field[i]
    if(!was||was.code!==next?.code||was.position!==next?.position||
      g.events.some(e=>['strike','declare','block','reveal','damage'].includes(e.kind)||e.kind==='leave'&&e.p===p&&e.i===i))end=Math.max(end,until)
   }
   if(end>at){await wait(Math.ceil(end-at));if(!valid())return}
  }
  let step=clock(now,wait)
  const afterEntrance=[]
  let deferChain=false
  const knockout=view.skid&&(g.winner===0||g.winner===1)&&g.events.some(e=>
   e.kind==='damage'&&e.n>0&&e.p!==g.winner&&g.sides[e.p].lp===0)
  for(const [j,e] of g.events.entries()){
   if(!valid())return
   const p=e.p^seat,i=e.i
   meteorEvent(s,e,seat,old)
   cueEvent(s,e,seat,old)
   for(const move of e.visual?.swaps??[]){
    const owner=move.p^seat
    ;(s.transfers??=new Map()).set((1-owner)*10+move.to,owner*10+move.i)
    s.departures.set(owner*10+move.i,'control')
    duration=Math.max(duration,910)
   }
   if(e.missedEffects?.length){
    const prior=source.events[source.events.indexOf(e)-1]
    if(!(prior?.kind==='arrival'&&prior.extra&&source.frames?.some(f=>source.events[f.at]===e)))view.missed?.(e)
   }
   const cue=lines?.events[j]
   if(sound.cue){
    if(e.kind==='chain'){
     if(e.link===1)denied.clear()
     depth=e.link
     if(depth>1&&!fx('chaincatch',145))chainTone(800)
    }
    if(e.kind==='negate'&&!denied.has(e.link)){
     denied.add(e.link)
     if(!fx('chaincut'))chainTone(173)
     // A spent frame deadline must not collapse cut and release into one hit.
     await wait(340)
    }
    if(e.kind==='resolve'&&(e.depth??depth)>1&&!denied.has(e.link)){
     if(fx('chainfree'))await step(340)
     else chainTone(570+e.link*60)
    }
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
     const lead=e.kind==='declare'?timing[j]+(timing[g.events.findIndex(x=>x.kind==='strike')]||0):timing[j]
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
    // Start inside the existing draw beat, even without a rider model or voice.
    if(old&&e.p===seat&&view.drawHand&&!g.events.slice(j+1).some(x=>x.kind==='draw'&&x.p===seat)){
     later(()=>{
      if(valid()&&s.drawId===id&&s.drawTime>=0)view.drawHand(g.sides[seat].hand)
     },Math.round(1000*drawFrame(seat)/drawRate)+110)
    }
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
   if(e.kind==='reveal'&&e.adjust){
    const grant=Object.values(s.layers??{}).find(l=>l.code===24696097&&!l.denied)
    const flight=s.stars?.[grant?.key]
    if(flight)flight.revealing=true
    const close=view.revealTuners?.(e)
    try{await wait(timing[j]||2450)}finally{if(flight)delete flight.revealing;close?.()}
   }else if(e.kind==='reveal'){say('公开手牌 · '+e.codes.map(name).join(' / '));await step(timing[j])}
   if(e.kind==='declare'){
    say('')
    view.battle?.('declare',e,old)
    await step(timing[j])
    if(!valid())return
   }
   if(e.kind==='standDown'){
    view.battle?.('stop',e,old)
    await wait(640)
    if(!valid())return
   }
   if(e.kind==='target'&&!source.frames?.length)view.chain?.('target',e,g)
   if(e.kind==='solving'&&e.stack.at(-1)?.negated==='发动无效'){
    view.chain?.('skip',e,g)
    await wait(250)
    if(!valid())return
    continue
   }
   if(e.kind==='solving'&&(e.depth>1||e.stack.at(-1)?.targets.length>1||e.denials?.length)){
    say('')
    view.cost?.(g)
    view.chain?.('resolve',e,g)
    // With samples, decide once at resolve/negate, even across frame boundaries.
    // A single multi-target layer has no release sample.
    if(!sound.cue||e.depth===1)chainTone(570+e.link*60)
    const long=e.depth>=4,src=e.stack.at(-1)
    const failed=src.lostSource||src.targets.length&&src.targets.every(t=>t.gone)
    if(e.denials?.length){
     const lead=src.targets.length?550:315
     await wait(lead)
     if(!valid())return
     for(const denied of e.denials)view.chain?.('deny',denied,g)
     if(!sound.cue)chainTone(173)
     await wait(fast?layerTime(e)-lead:820)
    }else await wait(e.stopTune?1800:e.missedEffects?.length?1480:e.stack.at(-1)?.code===53582587&&e.link===1&&source.events.some(x=>x.extra&&x.kind==='arrival')?1480:fast?layerTime(e):long?(failed?970:src.targets.length?1110:820):src.targets.length?1250:610)
    if(!valid())return
    const tail=source.events.slice(source.events.indexOf(e)+1)
    const next=tail.find(x=>x.kind==='solving'||x.kind==='chain')
    const pass=next?.kind==='solving'&&next.link===e.link-1&&view.chain?.('hold',e)
    const finish=long&&e.link===1&&!tail.some(x=>x.kind==='arrival')&&tail.some(x=>x.kind==='resolve'&&x.link===1)
    if(e.link>1&&e.stack.at(-1)?.code===50091196&&source.prompt?.accel)view.chain?.('pending',e,g)
    else if(!pass&&!finish&&!source.events.some(x=>x.kind==='arrival'&&x.extra&&source.events.indexOf(x)+1===source.events.indexOf(e)))view.chain?.('dock',e)
    await wait(pass||finish?(fast?0:85):src.targets.length?530:250)
    if(!valid())return
    if(e.depth===1&&!source.frames?.length)view.chain?.('pop',e,g)
   }
   if(e.kind==='chain'){
    view.battle?.('chain',e,old)
    if(view.chain)view.chain('build',e,source)
    else info(e.code)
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
      s.fields[p][i]=8
      s.revealed[p][i]=codes.indexOf(e.code)
      s.cast={p,i,age:0,id:s.revealed[p][i],spell:true,started:now(),onLight:light}
      view.showCards(s)
     }else light()
     if(zone)activated.add(slot)
    }
    if(!sound.cue)chainTone(800)
    const lead=e.link===1?560:e.link===2?675:480
    const cueWait=timed?step:ms=>wait(Math.round(ms*pace.chain))
    const buildTime=timed?Math.min(lead,timing[j]||0):lead
    await cueWait(buildTime)
    if(!valid())return
    view.chain?.('dock',e,source)
    await cueWait(Math.max(timed?0:260,(timing[j]||0)-buildTime))
    continue
   }
   if(e.kind==='block'){
    view.battle?.('block',e,old);fx('block')
    await step(timing[j])
    if(!valid())return
    continue
   }
   if(e.kind==='strike'){
    view.battle?.('strike',e,old)
    const id=s.fields[p][i]
    if(id!=null){
     s.strike=assets.strike(id,false);s.action=p*10+i;s.attackTime=0;s.target=e.j<0?-1:(1-p)*10+e.j
     say(name(codes[id])+(e.j<0?' · 直接攻击':' · 攻击'))
     s.strike.impact=timing[j]/1000
     const from=old?.sides?.[e.p]?.field?.[i]
     const target=e.j>=0?old?.sides?.[1-e.p]?.field?.[e.j]:null
     s.strike.exchange=exchange(from,target)
     const grant=s.stars?.[s.action]
     if(from?.code===24696097&&grant?.used>0&&grant.used<grant.count)s.strike.echo=grant.used-1
     s.strike.began=now()
     if(!fx('attack',Math.max(0,timing[j]-490)))tone(275)
    }
    await step(timing[j])
    if(id!=null){
     if(!valid())return
     if(s.strike.returnTime)duration=Math.max(duration,Math.ceil(1000*s.strike.returnTime))
     if(!g.events.some(ev=>ev.kind==='damage'&&ev.n>0))fx('damage')
     if(e.visual?.protected?.length)cueEvent(s,{kind:'impact',visual:e.visual},seat)
     s.attackTime=Math.max(s.attackTime,s.strike.impact);s.strike.hit=true;duration=Math.max(duration,codes[id]===24696097&&s.strike.echo==null?2740:codes[id]===24696097?990:strikeRecovery)
    }
   }
   if(e.kind==='damage'&&e.n>0){
    const kind=e.hit,n=e.n,force=({direct:1,battle:.59,effect:.36})[kind]*(.52+.55*Math.min(1,n/3000))
    const fatal=(g.winner===0||g.winner===1)&&g.winner!==e.p&&g.sides[e.p].lp===0&&
     !g.events.slice(j+1).some(x=>x.kind==='damage'&&x.p===e.p&&x.n>0)
    view.skid?.(e.p,fatal)
    s.hits[p]={amount:n,age:0,kind,force:Math.max(.79,force),side:p?-1:1};if(!p)s.stun=1.35
    view.hit(p,e.p,g.sides[e.p])
    if(!view.skid)tone(125)
    duration=Math.max(duration,hitRecovery)
   }
   if(e.kind==='leave'){
    if(!fast&&e.why==='destroy')duration=Math.max(duration,i<5?Math.round(910*pace.release):1180)
    if(e.binding&&source.events[source.events.indexOf(e)+1]?.viaCall)view.chain?.('bond',e)
    if(e.viaCall){view.chain?.('follow',e,old);await wait(1000);if(!valid())return}
    if(e.why==='destroy'&&i<5&&g.events.find(x=>x.kind==='resolve')?.code===44095762){
     view.shield?.(p,i)
    }
    const kind=e.visual?.kind??e.why
    s.departures.set(10*p+i,kind)
    if(i<5&&e.visual&&kind!=='material'){
     duration=Math.max(duration,Math.round(910*pace.release))
     if(kind==='control')(s.transfers??=new Map()).set((e.visual.p^seat)*10+e.visual.i,10*p+i)
    }
    if(e.why==='material'&&g.summoning&&!materials)materials=old
   }
  }
  if(!valid())return
  if(g.events.some(e=>e.kind==='resolve'&&e.code===44095762)&&g.events.some(e=>e.kind==='leave'&&e.why==='destroy'&&e.i<5)){
   view.battle?.('shield',null,old)
   say('神圣防护罩 · 破坏攻击表示怪兽');await wait(490)
   if(!valid())return
  }
  if(lines?.tuning){
   const ms=await Promise.race([new Promise(resolve=>voice(lines.tuning,false,resolve,valid)),wait(5000).then(()=>0)])
   if(!valid())return
   if(ms>1490*pace.gate)await wait(ms-1490*pace.gate)
   if(!valid())return
  }
  if(materials&&g.summoning){
   view.lock(false);return
  }
  if(materials){old=materials;materials=null}
  s.cast=null;s.flip=null
  s.arrivals=new Map()
  const sets=[],rings=new Map(),setOwners=new Set(),entrances=new Set()
  s.onRing=(p,i)=>{const key=rings.get(p*10+i);if(key&&valid())fx(key)}
  s.onBreak=()=>{if(valid())fx('shatter')}
  if(old)for(let p=0;p<2;p++){
   const row=g.sides[p^seat]
   row.field.forEach((c,i)=>{
    const was=old.sides[p^seat].field[i]
    if(s.transfers?.has(10*p+i))return
    // Face-up spell/trap placement is already animated by the chain above.
    if(i>=5&&c&&(c.position&5)){
     if(was&&!(was.position&5)&&!activated.has(10*p+i))fx('open')
     return
    }
    const arrival=c&&g.events.findLast(e=>e.kind==='arrival'&&e.p===(p^seat)&&e.i===i)
    if(c&&(!was||s.departures.has(10*p+i)&&(arrival||was.code!==c.code))){
     const sync=i<5&&!arrival?.revived&&!!arrival?.extra&&assets.synchro?.(c.code)!==false
     const plan=entrance(mode,sync,s.actors?.[codes.indexOf(c.code)]?.red)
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
      later(()=>{if(valid())voice(cue,false,undefined,valid)},plan.voice)
     }else if(!(c.position&5))voice(cue,false,undefined,valid)
     else voice(cue,voiceGroups.summon.includes(cue)?'routine':false,undefined,valid)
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
      announce(c,name(c.code),c.level??assets.level(c.code),fast&&!sync?270:plan.title,Math.round((sync?1530:fast?980:1460)*plan.rate),undefined,sync)
     }
     if(i>=5||!(c.position&5))sets.push(i)
     s.cast={p,i,age:0,id:i>=5?8:codes.indexOf(c.code),sync}
     if(i<5&&(c.position&5))s.arrivals.set(10*p+i,{sync,plan,counts:sync?s.syncCounts:null})
     duration=Math.max(duration,i>=5?1150:fast&&!sync?summonTime:plan.duration)
     say(names[p^seat]+(i>=5?' 盖放卡片':sync?' 同调召唤 '+name(c.code):arrival?.revived&&c.position&5?' 复活 '+name(c.code):c.position&5?(arrival?.special?' 特殊召唤 ':c.position===4?' 守备召唤 ':' 召唤 ')+name(c.code):' 未公开怪兽'))
    }else if(was&&(!c||c.position!==was.position)){
     const reveal=i<5&&c&&(c.position&5)
     if(c&&i<5)fx('change')
     if(reveal)announce(c,name(c.code),c.level??assets.level(c.code),0,1230,was)
     duration=Math.max(duration,reveal?1250:fast?exitTime:900)
    }
   })
  }
  if(sets.length)fx(sets.length>1?'pair':'set',980)
  cueChanges(s,old,g,seat)
  view.commit(final?source:g)
  if(fast&&g.events.some(e=>e.kind==='resolve'))view.chain?.('result',g.events.find(e=>e.kind==='resolve'),g)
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
  s.arrivals=null
  if(duration)await wait(duration)
  if(!valid())return
  const triggered=g.events.find(e=>e.onSummon)
  if(triggered){
   view.trigger(triggered.code,old,g)
   for(const cue of afterEntrance)voice(cue,'explain',undefined,valid)
  }
  // The core can go straight to Main Phase 2 without emitting a phase cue.
  if(final&&(g.phase===256||g.phase===512||g.winner!=null))s.stars=null
  s.cast=null;s.action=-1;s.drawTime=-1;if(final)view.lock(false)
 }
 return {present,reset(){materials=null;depth=0;denied.clear();genericAt.clear()}}
}
