import {elapsed} from '../effects/time20.js'
import {summonLines} from './summon-lines.js'
import {cueEvent,cueChanges} from '../effects/event-layer.js'
import {meteorEvent} from '../effects/meteor.js'
import {exchange} from '../effects/combat.js'
import {tempo,entrance,destructionMs} from '../racing/tempo.mjs'
const voiceGroups=typeof PACK_VOICE==='undefined'?{routine:[],special:[],summon:[]}:PACK_VOICE
import {paymentPlan,layerTime,handoff,exitTime,summonTime,beats,clock,turnDrawDelay,drawRate,drawFrame,drawPeak,drawVoiceLead,hitRecovery,strikeRecovery} from '../racing/beats.mjs'

const sliceMoves=(moves,start,end)=>moves?.filter(m=>m.at>=start&&m.at<end).map(m=>({...m,at:m.at-start}))
export function createPresentation({seat,names,assets,view,sound,current,
 now=()=>performance.now(),wait=ms=>new Promise(resolve=>setTimeout(resolve,ms)),later=setTimeout}){
 const {loadCards,ensureModel,name,codes,draw}=assets
 const {voice,tone}=sound
 const chainTone=hz=>{if(!globalThis.document?.hidden)tone(hz)}
 const {say,info,announce}=view
 let materials=null,depth=0,placement=null
 const dialogue=summonLines()
 const denied=new Set(),genericAt=new Map()

 // The core decides simultaneity. Only render and audio callbacks are
 // queued here, never responses, state commits or the interaction lock.
 let batch,dialGroup
 const member=e=>e.visual?.summonGroup?.[0]??e.visual?.speedWave?.[0]
 function cancelWave(){
  const b=batch
  batch=null
  if(!b)return
  sound.stopWave?.()
  for(const ticket of b.pending)ticket.release?.(false)
  b.pending.clear()
 }
 function speakWave(s,g,lines,wave,done){
  const id=wave.group??[wave.p,wave.i,wave.link].join('/')
  if(batch?.id!==id||batch.done){
   cancelWave()
   batch={id,seen:new Set(),pending:new Set(),tail:Promise.resolve()}
  }
  const b=batch
  b.done=done
  for(const e of g.events){
   if(e.kind!=='arrival'||!member(e)||e.i>=5)continue
   const c=g.sides[e.p].field[e.i],slot=e.p*10+e.i
   const entry=s.arrivals.get((e.p^seat)*10+e.i)
   if(!(c?.position&5)||!entry||b.seen.has(slot))continue
   b.seen.add(slot)
   // Empty position prompts between arrivals can end a voice batch.
   // Keep only the current engine group, independently of that audio queue.
   if(dialGroup?.id!==id||member(e).order===0)dialGroup={id,cards:new Map()}
   const group=dialGroup
   group.cards.set(slot,{p:e.p^seat,i:e.i,c})
   const showGroup=()=>{
    // A group can span several position prompts. Wait for its last actual
    // entrance, not the first engine snapshot or the start of the voice queue.
    if(!member(e).last&&!(wave.group==null&&done))return
    if(dialGroup!==group)return
    dialGroup=null
    let quiet=false
    for(const {p,i,c} of group.cards.values()){
     announce(c,name(c.code),c.level??assets.level(c.code),400,
      s.tempo==='fast'?1000:1540,undefined,false,{p,i,quiet})
     quiet=true
    }
   }
   let key=lines?.field?.[e.p]?.[e.i]
   if(voiceGroups.summon.includes(key)||voiceGroups.special.includes(key)){
    if(b.generic)key=undefined
    b.generic=true
   }
   if(key&&typeof PACK_SOUNDS!=='undefined'&&PACK_SOUNDS.includes(key+'Wave'))key+='Wave'
   if(key)sound.prepare?.(key)
   const live=()=>batch===b
   // Replays recorded before group metadata retain the original voice queue.
   if(wave.group==null){
    if(done&&e===g.events.findLast(member))showGroup()
    if(key)b.tail=b.tail.then(()=>live()&&voice(key,'wave',undefined,live))
    continue
   }
   const ticket=entry.ticket={}
   b.pending.add(ticket)
   const gap=s.tempo==='fast'?480:s.tempo==='full'?940:730
   b.tail=b.tail.then(async()=>{
    if(!live())return
    let started,expired=false
    const open=()=>{
     if(!live()||started!=null)return
     started=now()
     b.pending.delete(ticket)
     ticket.release?.(true)
     showGroup()
     sound.cue?.(member(e).last?'summon':'followup',0,live)
    }
    // A muted client or failed decode still enters on a consistent beat.
    // Ignore stale decodes rather than playing a name over the next card.
    if(key){
     let timer
     const timeout=new Promise(resolve=>{timer=later(()=>{expired=true;resolve()},4000)})
     try{
      await Promise.race([timeout,voice(key,'wave',ms=>{
       if(ms>0){clearTimeout(timer);open()}
      },()=>live()&&!expired)])
     }catch{}finally{clearTimeout(timer)}
    }
    if(!live())return
    open()
    const left=gap-(now()-started)
    if(left>0&&!member(e).last)await new Promise(resolve=>later(resolve,left))
   })
  }
 }
 let generation=0
 async function present(s,old,g,version){
  const ticket=++generation
  const active=()=>ticket===generation&&current(g,version)
  dialogue.begin(version,g.summoning)
  if(batch&&!g.events.some(member)){
   // The optional trigger of a just-arrived tuner belongs to the entrance.
   // Keep the controls live and defer only that explanation, never a new action.
   const trigger=batch.done&&!batch.trigger&&old?.prompt?.kind==='SELECT_EFFECTYN'&&
    g.events.find(e=>e.kind==='chain'&&e.monster&&e.link===1&&
     batch.seen.has(e.p*10+e.i)&&old.sides[e.p].field[e.i]?.code===e.code)
   if(trigger)batch.trigger=trigger
   else cancelWave()
  }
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
    if(!active())return
    const end=at+1,lines=g.lines,final=at===g.events.length
    const field=[{},{}]
    // Only the arrivals in this slice may speak, including the synthetic
    // entrance before a lower link. Never reuse the final slot's cue.
    for(let j=start;j<end;j++){
     const e=g.events[j]
     if(e?.kind==='arrival')field[e.p][e.i]=lines?.arrivals?.[j]
    }
    const partial={...g,sides,events:g.events.slice(start,end),
     handMoves:sliceMoves(g.handMoves,start,end),zoneMoves:sliceMoves(g.zoneMoves,start,end),
     lines:lines&&{...(final?lines:{}),field,events:lines.events?.slice(start,end),timing:lines.timing?.slice(start,end)}}
    await run(s,old,partial,version,g,final)
    if(!active())return
    if(entrance){
     const step=g.events[end]
     if(step?.missedEffects?.length)view.missed?.(step)
     else if(step?.stack.at(-1)?.code===53582587&&sides[g.events[at].p].field[g.events[at].i]?.code===24696097)view.lateResponse?.()
     await wait(700)
     if(!active())return
    }
    if(g.events[at]?.kind==='resolve'){
     view.chain?.('pop',g.events[at],partial);await wait(g.events[at].depth>=6?handoff:245)
    }
    old=partial;start=end
   }
  }
  catch(error){
   if(!active())return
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
  // Auto-placement can settle in the very next packet. Carry only the
  // unspent part of the highlight across that exact board transition.
  const prev=placement
  placement=null
  let duration=0,recoverUntil=0,targetUntil=0
  if(prev&&prev.board===old&&source.closedChain?.length===1&&!source.links?.length&&
     source.closedChain[0].code===prev.code&&!source.events.some(e=>e.kind==='chain'))targetUntil=prev.until
  const wave=g.events.map(member).find(Boolean)
  const waveDone=wave?.group!=null?g.events.some(e=>member(e)?.last):wave&&g.events.some(e=>e.kind==='resolve'&&e.link===wave.link&&e.code===77075360)
  const battleStats=new Map()
  const combatant=(p,i)=>{
   const c=old?.sides?.[p]?.field?.[i],attack=battleStats.get(p*10+i)
   return c?.code===77075360&&attack!=null?{...c,attack}:c
  }
  const ticket=generation
  const valid=()=>ticket===generation&&current(source,version)
  const activated=new Set()
  const fx=(key,delay=0)=>sound.cue?.(key,delay,valid)
  const lines=g.lines,timing=lines?.timing??beats(g,old,lines?.events)
  s.action=-1;s.drawTime=-1;s.onDraw=null
  const timed=g.events.some(e=>['draw','strike','block','damage'].includes(e.kind))
  for(const e of g.events)if(e.kind==='chain')loadCards([e.code]).catch(()=>{})
  // Only a revealed monster can delay the entrance. Never fetch hidden opponents.
  const visible=g.sides.flatMap(row=>row.field.slice(0,5).filter(c=>c?.position&5).map(c=>c.code))
  const needed=visible.map(ensureModel).filter(Boolean)
  if(assets.warmModels)assets.warmModels(g.sides[seat].hand)
  else for(const code of g.sides[seat].hand)ensureModel(code)
  if(needed.length&&!timed)await Promise.race([Promise.all(needed),wait(1500)])
  if(!valid())return
  let step=clock(now,wait)
  const afterEntrance=[]
  let deferChain=false
  const knockout=view.skid&&(g.winner===0||g.winner===1)&&g.events.some(e=>
   e.kind==='damage'&&e.n>0&&e.p!==g.winner&&g.sides[e.p].lp===0)
  // Only this slice owns these movements. Never use the final hand to animate an earlier link.
  const moves=old?g.handMoves||[]:[]
  const zones=old?g.zoneMoves||[]:[]
  const flights=[]
  const deliver=at=>{
   const batch=zones.filter(m=>m.at===at&&m.from.slot==null)
   if(batch.length)flights.push(view.transfer?.(batch,fast))
   // Preserve order within one engine tick. Adjacent costs leave together.
   let landed
   const pending=moves.filter(m=>m.at===at&&!m.from.draw&&!m.items.some(a=>a.public))
   for(let i=0;i<pending.length;){
    const first=i++,out=pending[first].out
    while(i<pending.length&&pending[i].out===out)i++
    const batch=pending.slice(first,i)
    if(out){
     const next=g.events[at]
     const turnEnd=at===0&&next?.kind==='draw'&&next.turnDraw&&old.phase===512
     landed=view.handExit?.(batch,old,turnEnd)
     if(landed)flights.push(landed)
    }else view.gain?.(batch,old,false)?.land(380)
   }
   return landed
  }
  for(const [j,e] of g.events.entries()){
   if(!valid())return
   // Announce links immediately. Only the motion using an entering actor
   // needs its final pose. Keep adjacent departures in a single batch.
   let entering
   if(e.kind==='leave'&&g.events[j-1]?.kind!=='leave'){
    const slots=new Set()
    for(let k=j;g.events[k]?.kind==='leave';k++){
     const {p,i}=g.events[k]
     slots.add((p^seat)*10+i)
    }
    entering=s.waitForEntries?.((p,i)=>slots.has(p*10+i))
   }else if(e.kind==='declare'||e.kind==='strike'||e.kind==='block'){
    entering=s.waitForEntries?.((p,i)=>i===((p^seat)===e.p?e.i:e.j))
   }
   if(entering){
    await entering
    if(!valid())return
    step=clock(now,wait)
   }
   const landed=deliver(j)
   if(landed&&e.kind==='draw'){
    await landed
    if(!valid())return
    step=clock(now,wait)
   }
   const p=e.p^seat,i=e.i
   if(e.kind==='chain'&&[62991792,34761841,13764881].includes(e.code)&&e.zone===4){
    const cue={start:now()/1000,code:e.code}
    ;(s.resCues??=new Map()).set((e.sourceP^seat)*10+i,cue)
    ;(s.resLinks??=new Map()).set(e.link,cue)
   }
   for(const mark of [...e.visual?.resonate??[],...e.visual?.soulSearch??[],...e.visual?.chainCall??[]]){
    if(mark.field===false)continue
    const cue=s.resCues?.get((mark.p^seat)*10+mark.i)
    if(cue&&!cue.denied&&(mark.link==null||s.resLinks?.get(mark.link)===cue)){cue.fire=now()/1000;cue.count=(cue.count??0)+1}
   }
   if(e.kind==='resolve'||e.kind==='negate'){
    const cue=s.resLinks?.get(e.link)
    if(cue){cue.end=now()/1000;cue.denied=e.kind==='negate';s.resLinks.delete(e.link)}
   }
   if(e.kind==='chain'&&e.code===50091196&&e.zone===4){
    const where=(e.sourceP^seat)*10+e.i
    if(s.actors?.[s.fields[Math.floor(where/10)]?.[e.i]]?.formula925){
     const cue={start:now()/1000,quick:e.slot===1}
     ;(s.formulaCues??=new Map()).set(where,cue)
     ;(s.formulaLinks??=new Map()).set(e.link,cue)
    }
   }
   for(const mark of e.visual?.formulaDraw??[]){
    const cue=s.formulaCues?.get((mark.p^seat)*10+mark.i)
    if(cue)cue.draw=now()/1000
   }
   if(e.kind==='resolve'||e.kind==='negate'){
    const cue=s.formulaLinks?.get(e.link)
    if(cue){
     cue.end=now()/1000
     cue.denied=e.kind==='negate'||!!e.stopTune
     s.formulaLinks.delete(e.link)
    }
   }
   for(const gain of e.visual?.junkGain??[]){
    (s.junkGains??=new Map()).set((gain.p^seat)*10+gain.i,gain.amount)
   }
   if(e.kind==='chain'&&e.zone===4&&e.code===99585850&&s.actors?.[s.fields[p]?.[i]]?.nova){
    const cue={start:now()/1000}
    ;(s.novaSkills??=new Map()).set(p*10+i,cue)
    ;(s.novaLinks??=new Map()).set(e.link,cue)
   }
   if(e.kind==='resolve'||e.kind==='negate'){
    const cue=s.novaLinks?.get(e.link)
    if(cue){cue.end=now()/1000;s.novaLinks.delete(e.link)}
   }
   if(e.kind==='chain'&&e.code===44508094&&e.zone===4&&e.slot===0&&source.events.some(x=>x.visual?.starCost&&x.i===i&&x.p===e.sourceP))
    (s.dustStart??=new Map()).set(10*(e.sourceP^seat)+i,{charge:now()})
   if(e.kind==='chain'&&e.zone===4&&e.code===70902743){
    const slot=(e.sourceP^seat)*10+i,cue={start:performance.now()/1000,slot}
    ;(s.redSkills??=new Map()).set(slot,cue)
    ;(s.redLinks??=new Map()).set(e.link,cue)
   }
   if(e.kind==='resolve'||e.kind==='negate'){
    const cue=s.redLinks?.get(e.link)
    if(cue){cue.end=performance.now()/1000;cue.denied=e.kind==='negate';s.redLinks.delete(e.link)}
   }
   if(e.kind==='chain'&&e.zone===4&&e.code===97489701)
    (s.redSkills??=new Map()).set((e.sourceP^seat)*10+i,performance.now()/1000)
   if(e.kind==='chain'&&e.code===35952884&&e.zone===4){
    const cue={start:performance.now()/1000,link:e.link}
    ;(s.qCues??=new Map()).set((e.sourceP^seat)*10+i,cue)
    ;(s.qLinks??=new Map()).set(e.link,cue)
   }
   if(e.kind==='negate'||e.kind==='resolve'){
    const hit=s.qLinks?.get(e.link+1)
    if(hit&&e.kind==='negate')hit.flash=performance.now()/1000
    const self=s.qLinks?.get(e.link)
    if(self){self.end=performance.now()/1000;s.qLinks.delete(e.link)}
   }
   for(const stat of e.visual?.speedBattle??[]){
    const {p:owner,i:slot,attack}=stat,key=owner^seat
    battleStats.set(owner*10+slot,attack)
    if(s.values?.[key]&&old?.sides[owner].field[slot]?.code===77075360){
     const before=old.sides[owner].field[slot]
     if(before.position&1&&before.attack!==attack)
      announce({...before,attack},name(before.code),before.level??assets.level(before.code),0,1200,before,false,{p:key,i:slot})
     s.values[key][slot]=attack
     s.buffs[key][slot]+=attack-old.sides[owner].field[slot].attack
     view.showCards(s)
    }
   }
   meteorEvent(s,e,seat,old)
   cueEvent(s,e,seat,old,g)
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
   const spoken=lines?.events[j]
   // The material prelude and the extra-deck arrival own these lines.
   const cue=spoken&&(spoken===lines?.tuning||
    e.kind==='arrival'&&e.extra&&spoken===lines?.field?.[e.p]?.[e.i])?undefined:spoken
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
    }else if(e===batch?.trigger){
     const b=batch
     b.tail.then(()=>{if(batch===b&&valid())voice(cue,'effect',undefined,valid)})
    }else if(e.kind==='chain')voice(cue,'effect',undefined,valid)
    else voice(cue,reaction?'reaction':routine?'routine':false)
   }
   if(e.kind==='phase'){
    if(lines?.turnBoard?.cue)sound.prepare(lines.turnBoard.cue,true)
    const battle=e.phase===8
    say(names[e.p]+(battle?' · 战斗阶段':' · 回合结束'))
    await step(timing[j])
    if(!valid())return
   }
   if(e.kind==='draw'){
    if(cue)sound.prepare(cue,true)
    const board=e.turnDraw&&!lines?.turnBoard?.afterMs&&lines?.turnBoard
    if(board){
     if(board.cue){
      const start=now()
      voice(board.cue,'handoff',undefined,()=>valid()&&now()-start<400)
      await step(board.lead)
      if(!valid())return
     }
     view.turnBoard?.(board,g,valid,now,old)
     await step(turnDrawDelay)
     if(!valid())return
    }
    s.cast=null;s.active=p;s.drawOwner=p;s.drawId=(s.drawId||0)+1;s.drawTime=0
    const id=s.drawId
    // Keep the original rider, sound and draw beat. Effect gains start with
    // the rider's reach. A normal turn draw still follows the wrist cue.
    const move=moves.find(m=>m.at===j&&m.from.draw&&m.p===seat)
    if(move&&!e.turnDraw)view.gain?.([move],old,false)?.land(0)
    else if(old&&e.p===seat&&view.drawHand&&(move||!g.events.slice(j+1).some(x=>x.kind==='draw'&&x.p===seat))){
     later(()=>{
      if(valid()&&s.drawId===id&&s.drawTime>=0){
       if(move)view.gain?.([move],old,false)?.land(0)
       else view.drawHand(g.sides[seat].hand)
      }
     },Math.round(1000*drawFrame(seat)/drawRate)+110)
    }
    s.onDraw=frame=>{
     if(!valid()||s.drawId!==id||!s.onDraw)return
     s.onDraw=null
     const lead=(drawPeak(e.p)-frame)/drawRate-drawVoiceLead(e.p)
     if(cue)sound.draw(cue,lead,()=>valid()&&s.drawId===id&&s.drawTime>=0)
     if(!fx('draw'))tone()
    }
    await step(timing[j]-(board?board.lead+turnDrawDelay:0))
    if(!valid())return
    s.onDraw=null
   }
   if(e.kind==='reveal'&&e.adjust){
    const grant=Object.values(s.layers??{}).find(l=>l.code===24696097&&!l.denied)
    const flight=s.stars?.[grant?.key]
    if(flight)flight.revealing=true
    const close=view.revealTuners?.(e)
    try{await wait(timing[j]||2450)}finally{if(flight)delete flight.revealing;close?.()}
   }else if(e.kind==='reveal'){
    say('公开手牌 · '+e.codes.map(name).join(' / '))
    const shown=moves.filter(m=>m.at===j&&m.items.some(a=>a.public))
    const flight=shown.length&&view.gain?.(shown,old,true)
    if(!flight)await step(timing[j])
    else try{
     const travel=Math.min(350,timing[j])
     await step(timing[j]-travel)
     if(!valid())return
     flight.land(travel)
     // A delayed reveal frame must not consume the flight into the hand.
     await wait(travel)
     step=clock(now,wait)
    }finally{flight.close()}
   }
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
   if(e.kind==='target'&&!source.frames?.length){
    // Some actions target and finish in one update. Share the effect's time
    // instead of adding another pause after it, never wait on a live prompt.
    if(view.chain?.('target',e,g)){
     targetUntil=now()+530*pace.chain
     if(source.prompt?.kind==='SELECT_PLACE'&&source.links?.length===1)
      placement={board:source,code:source.links[0].code,until:targetUntil}
    }
   }
   if(e.kind==='solving')view.detail?.(e.stack.at(-1),e.depth)
   if(e.kind==='solving'&&e.stack.at(-1)?.negated==='发动无效'){
    view.chain?.('skip',e,g)
    await wait(250)
    if(!valid())return
    continue
   }
   if(e.kind==='solving'&&(e.depth>1||e.stack.at(-1)?.targets.length>1||e.denials?.length)){
    say('')
    view.cost?.(old??g)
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
    view.detail?.(e,e.link)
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
      s.flip={p,i,age:0,started:now(),face:codes.indexOf(e.code),draw,onTurn:()=>{if(valid())fx('open')},onLight:light}
     }else if(zone&&!activated.has(slot)&&!before){
      s.fields[p][i]=8
      s.revealed[p][i]=codes.indexOf(e.code)
      s.cast={p,i,age:0,id:s.revealed[p][i],spell:true,started:now(),onLight:light}
      view.showCards(s)
     }else light()
     if(zone)activated.add(slot)
    }
    if(e.link===1&&!e.monster){
     // No synthetic dock delay. Keep the motion clock and recorded cue
     // lengths intact, including SPC payments and old movies.
     const duration=timing[j]??650
     if(timed)await step(duration)
     else await wait(duration)
     continue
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
     s.strike.turn921=g.turn
     s.strike.impact=timing[j]/1000
     if(s.actors?.[id]?.nova)s.strike.actorStrike=true
     const from=combatant(e.p,i)
     const target=e.j>=0?combatant(1-e.p,e.j):null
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
    if(fatal&&s.action>=0&&s.actors?.[s.fields[Math.floor(s.action/10)]?.[s.action%10]]?.nova&&s.strike?.hit){
     await wait(530)
     if(!valid())return
    }
    view.skid?.(e.p,fatal)
    s.hits[p]={amount:n,age:0,kind,force:Math.max(.79,force),side:p?-1:1};if(!p)s.stun=1.35
    view.hit(p,e.p,g.sides[e.p])
    const report=source.lines?.damageBoard
    if(report&&!fatal)view.damageBoard?.(report,g.active,valid,now)
    if(!view.skid)tone(125)
    // Damage and the gain can share the same beat (e.g. a spell LP cost).
    if(moves.length)recoverUntil=now()+hitRecovery
    else duration=Math.max(duration,hitRecovery)
   }
   if(e.kind==='leave'){
    if(!fast&&e.why==='destroy')duration=Math.max(duration,i<5?Math.round(destructionMs(i)*pace.release):destructionMs(i))
    if(e.binding&&source.events[source.events.indexOf(e)+1]?.viaCall)view.chain?.('bond',e)
    if(e.viaCall){view.chain?.('follow',e,old);await wait(1000);if(!valid())return}
    if(e.why==='destroy'&&i<5&&g.events.find(x=>x.kind==='resolve')?.code===44095762){
     view.shield?.(p,i)
    }
    const kind=e.visual?.novaAway919&&s.actors?.[s.fields[p]?.[i]]?.code===97489701?'evade919':e.visual?.meteorAway&&s.actors?.[s.fields[p]?.[i]]?.shooting?'evade913':e.visual?.starCost&&s.actors?.[s.fields[p]?.[i]]?.refined?'dust':e.visual?.kind??e.why
    if(kind==='dust'){
     const cue=s.dustStart?.get(p*10+i)
     if(cue){cue.start=now();cue.len=mode==='fast'?1.4:2.19}
    }
    if(e.visual?.removed936)(s.redirect936??=new Map()).set(10*p+i,e.visual.removed936)
    s.departures.set(10*p+i,kind)
    if(i<5&&e.visual&&kind!=='material'){
     duration=Math.max(duration,Math.round(destructionMs(i)*pace.release))
     if(kind==='control')(s.transfers??=new Map()).set((e.visual.p^seat)*10+e.visual.i,10*p+i)
    }
    if(e.why==='material'&&g.summoning&&!materials)materials=old
   }
  }
  if(!valid())return
  // A position change or replacement can arrive without a leave event.
  const changing=old&&s.waitForEntries?.((p,i)=>{
   const was=old.sides[p^seat].field[i],next=g.sides[p^seat].field[i]
   return was&&(was.code!==next?.code||was.position!==next?.position)
  })
  if(changing){
   await changing
   if(!valid())return
  }
  const lastExit=deliver(g.events.length)
  // A cost may be the entire answer, before the placement prompt.
  if(lastExit&&!g.events.length){await lastExit;if(!valid())return}
  if(g.events.some(e=>e.kind==='resolve'&&e.code===44095762)&&g.events.some(e=>e.kind==='leave'&&e.why==='destroy'&&e.i<5)){
   view.battle?.('shield',null,old)
   say('神圣防护罩 · 破坏攻击表示怪兽');await wait(490)
   if(!valid())return
  }
  if(lines?.tuning&&dialogue.claim(lines.tuning)){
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
     const sync=i<5&&!arrival?.visual?.quasarSpawn&&!arrival?.revived&&!!arrival?.extra&&assets.synchro?.(c.code)!==false
     const plan=entrance(mode,sync,s.actors?.[codes.indexOf(c.code)]?.red)
     if(sync&&assets.tuner&&![24696097,97489701,35952884].includes(c.code)){
      const all=old.sides[p^seat].field.slice(0,5).flatMap((m,j)=>m&&s.departures.get(10*p+j)==='material'?[{j,code:m.code,level:m.level||assets.level(m.code)||1,tuner:assets.tuner(m.code)}]:[])
      const tuners=all.filter(m=>m.tuner),others=all.filter(m=>!m.tuner)
      if(tuners.length&&others.length){
       const allow=!p||document.getElementById('op20').getAttribute('aria-checked')==='true'
       const choice=allow?document.getElementById('sync20').value:'ride'
       const anime=choice==='blue'
       const jump=choice==='ride'||choice==='close'||anime
       const lead=jump?.36:0,seconds=elapsed(8,anime)+lead
       plan.stage20={result:c.code,tuners,others,choice,seconds,anime,lead}
       plan.start=seconds;plan.title=seconds*1000;plan.voice=seconds*1000-310
       plan.duration=Math.max(plan.duration,seconds*1000+260)
      }
     }
     const squad=arrival&&member(arrival)
     const shadow=arrival?.special&&s.actors?.[codes.indexOf(c.code)]?.token930
     let cue=shadow||squad?undefined:lines?.field?.[p^seat]?.[i]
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
     if(sync&&cue&&!dialogue.claim(cue))cue=undefined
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
       if(plan.stage20){
        const {tuners,others,seconds}=plan.stage20
        s.syncCounts={count:tuners.reduce((a,m)=>a+m.level,0),stars:others.reduce((a,m)=>a+m.level,0)}
        fx('sync20:'+s.syncCounts.count+':'+s.syncCounts.stars+':'+seconds+':'+Number(plan.stage20.anime)+(plan.stage20.anime&&others.length>1?':1':''))
       }else fx('sync:'+count+':'+s.syncCounts.stars)
      }else{
       rings.set(10*p+i,squad&&!waveDone||repeat?'followup':'summon')
      }
      if(!squad)announce(c,name(c.code),c.level??assets.level(c.code),fast&&!sync?270:Math.round(plan.title+(sync?380:165)*plan.rate),Math.round((sync?1530:fast?980:1460)*plan.rate),undefined,sync,{p,i})
     }
     if(i>=5||!(c.position&5))sets.push(i)
     s.cast={p,i,age:0,id:i>=5?8:codes.indexOf(c.code),sync}
     if(i<5&&(c.position&5))s.arrivals.set(10*p+i,{sync,plan,revived:arrival?.revived,quasarSpawn:arrival?.visual?.quasarSpawn,novaBack919:arrival?.visual?.novaBack919,meteorBack:arrival?.visual?.meteorBack,starBack:arrival?.visual?.starBack,returned:arrival?.visual?.returned,counts:sync?s.syncCounts:null})
     // The next slot is an immediate decision, even when other squad members are entering.
     duration=Math.max(duration,squad?(waveDone?Math.min(shadow?460:950,plan.duration):0):shadow?460:i>=5?1150:fast&&!sync?summonTime:plan.duration)
     say(names[p^seat]+(i>=5?' 盖放卡片':sync?' 同调召唤 '+name(c.code):arrival?.revived&&c.position&5?' 复活 '+name(c.code):c.position&5?(arrival?.special?' 特殊召唤 ':c.position===4?' 守备召唤 ':' 召唤 ')+name(c.code):' 未公开怪兽'))
    }else if(i<5&&c&&was&&was.code===c.code&&c.position===was.position&&(c.position&5)){
     const stat=c.position&4?'defense':'attack'
     if(Number.isFinite(was[stat])&&Number.isFinite(c[stat])&&was[stat]!==c[stat]&&!battleStats.has((p^seat)*10+i))
      announce(c,name(c.code),c.level??assets.level(c.code),0,fast?910:1400,was,false,{p,i})
    }else if(was&&(!c||c.position!==was.position)){
     const reveal=i<5&&c&&(c.position&5)
     if(c&&i<5)fx('change')
     if(reveal)announce(c,name(c.code),c.level??assets.level(c.code),0,1230,was,false,{p,i})
     // Formation silently clears a spent spell/trap. There is no exit to wait for.
     if(!c&&s.departures.get(10*p+i)==='resolved')return
     duration=Math.max(duration,reveal?1250:fast?exitTime:900)
    }
   })
  }
  if(wave&&old)speakWave(s,g,lines,wave,waveDone)
  if(sets.length)fx(sets.length>1?'pair':'set',980)
  // Start a field return at the same commit as the original 3D departure.
  const returns=zones.filter(m=>m.from.slot!=null)
  const returning=returns.length?view.transfer?.(returns,fast):null
  cueChanges(s,old,g,seat)
  const snapshot=final?source:g
  view.commit(snapshot,old)
  // commit creates the exits for this slice, including back-row losses.
  // Capture them now so their clock runs alongside narration and recovery.
  const retiring=s.waitForDestruction?.()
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
  if(recoverUntil&&!s.fall)duration=Math.max(duration,recoverUntil-now())
  const closed=final&&!source.links?.length&&source.closedChain?.length
  if(closed&&targetUntil)duration=Math.max(duration,targetUntil-now())
  if(closed&&duration>0)view.chain?.('fade',duration)
  if(duration)await wait(duration)
  if(retiring&&valid())await retiring
  if(returning&&valid())await returning
  if(flights.length&&valid())await Promise.all(flights)
  if(!valid())return
  // Single-target links may have no frame to pop, and selecting an equip
  // slot can separate solving from resolution. Close only at the real end.
  if(closed)view.chain?.('finish')
  // Publish just this slice, after its concurrent actors and flights have landed.
  // A reset or seek while waiting must never publish a superseded board.
  view.settle?.(snapshot,old)
  const delayedBoard=final&&lines?.turnBoard
  if(delayedBoard?.afterMs){
   const start=now()
   if(delayedBoard.cue){
    voice(delayedBoard.cue,'handoff',undefined,()=>valid()&&now()-start<400)
    await wait(delayedBoard.lead)
    if(!valid())return
   }
   view.turnBoard?.(delayedBoard,source,valid,now,source)
   await wait(delayedBoard.afterMs-delayedBoard.lead)
   if(!valid())return
  }
  const triggered=g.events.find(e=>e.onSummon)
  if(triggered){
   view.trigger(triggered.code,old,g)
   for(const cue of afterEntrance)voice(cue,'explain',undefined,valid)
  }
  // The core can go straight to Main Phase 2 without emitting a phase cue.
  if(final&&(g.phase===256||g.phase===512||g.winner!=null))s.stars=null
  s.cast=null;s.action=-1;s.drawTime=-1;if(final)view.lock(false)
 }
 return {present,cancelWave,reset(){generation++;placement=null;dialGroup=null;cancelWave();dialogue.reset();materials=null;depth=0;denied.clear();genericAt.clear()}}
}
