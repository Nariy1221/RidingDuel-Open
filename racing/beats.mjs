import {destructionMs} from './tempo.mjs'
import {styles,ranged} from '../effects/profiles.js'
export function paymentPlan(e,game,prior){
 if(e.kind!=='chain'||e.code!==511600374||e.zone!==8||e.i!==10)return null
 const from=prior?.sides[e.p].sp,to=game.sides[e.p].sp,count=from-to
 if(![4,7,10].includes(count))return null
 const interval={4:320,7:205,10:155}[count],lead=e.p===1?1960:510
 return {from,to,count,interval,lead,duration:lead+(count-1)*interval+335}
}
export const castRelease=.62
export function castFrame(t){
 return Math.round(t<castRelease?140*t/castRelease:Math.min(195,140+55*(t-castRelease)/.42))
}
// Keep the initial reach under the last 350 ms of the board.
export const turnBoardMs=Math.round(37*1000/24)
export const turnDrawDelay=turnBoardMs-350
export const drawRate=60*1.6
// Wrist velocity peaks relative to frame 180. Last audible 10 ms window at -35 dB relative to peak RMS, excluding trailing silence.
export const drawPeak=seat=>seat?135:130
// Seat 0 sounds late in play. Move only that line 100 ms earlier.
export const drawVoiceLead=seat=>seat ? .530 : .340+.100
export const drawCue=seat=>Math.round(drawPeak(seat)-drawRate*drawVoiceLead(seat))
export const drawFrame=seat=>seat?61:54
export function drawVisible(seat,frame,release=false){
 return !release&&frame>=drawFrame(seat)&&frame<=160
}
let profiles902=false
export function enableNova(){profiles902=true}
export const impactMs=dragon=>dragon?1480:810
export const hitRecovery=1450
export const strikeRecovery=900

// A non-targeting effect may destroy a whole row. Only actual moves count.
const destroyed=e=>e.kind==='leave'&&(e.why==='destroy'||e.visual?.kind==='destroy')
export const hasDestruction=events=>events?.some(destroyed)??false

// CPU pacing is a standard-speed estimate, not permission to advance the view.
// Simultaneous exits overlap. The client owns tempo, loaded models and completion.
export function departureBeat(events,fields,actors){
 let ms=0
 for(const e of events){
  if(e.kind!=='leave'||e.why==='material')continue
  let exit=930
  if(destroyed(e)){
   const c=fields?.[e.p]?.[e.i]
   exit=destructionMs(e.i,(c?.position&5)&&actors.has(c.code),c?.position&4)
  }
  ms=Math.max(ms,exit)
 }
 return ms
}
const caster=code=>ranged.has(styles[code])&&styles[code]!==162
export function soloMs(code){
 if(code===24696097)return 1260
 if(styles[code]===162)return 2052
 if(styles[code]===189)return 2100
 return caster(code)?1850:styles[code]!=null?2100:impactMs(false)
}
export function clashMs(code,other,guard){
 if(styles[code]==null||styles[other]==null||code===24696097)return null
 if(styles[code]!==162){
  if(guard||styles[other]!==162)return 2100
  other=code
 }
 // Settle damage on the fourth wave. The first punch lands at 2.1 s.
 const span=guard?1840:other===24696097?2860:caster(other)?2050:styles[other]===162?1840:1860
 return 2100+Math.round(span*(.848-.274))
}

// Use the field before settlement: the attacker can leave in the same batch.
export function beats(game,prior,cues=[],chainMs={}){
 return game.events.map((e,j)=>{
  if(e.onSummon)return 0
  switch(e.kind){
   case 'declare':return e.redirect?510:760
   case 'strike':case 'block':{
    const card=prior?.sides[e.p].field[e.i]??game.sides[e.p].field[e.i]
    if(e.kind==='strike'&&card?.code===99585850&&profiles902)return 2490
    if(e.kind==='strike'&&e.j>=0){
     const other=prior?.sides[1-e.p]?.field[e.j]??game.sides[1-e.p]?.field[e.j]
     const clash=clashMs(card?.code,other?.code,other?.position&12)
     if(clash)return clash
    }
    if(e.kind==='strike'&&e.j<0)return soloMs(card?.code)
    if(e.kind==='strike'&&styles[card?.code]===162)return 2052
    if(e.kind==='strike'&&card?.code===24696097)return 1260
    return impactMs([0,5].includes(styles[card?.code]))
   }
   case 'draw':return 1700
   case 'phase':return e.phase===8?1000:1160
   case 'reveal':return e.adjust?2450:game.handMoves?.some(m=>m.at===j&&m.items.some(a=>a.public))?920:1350
   case 'chain':{
    const payment=paymentPlan(e,game,prior)
    if(payment)return payment.duration
    if(e.zone===8&&e.i<10){
     const before=prior?.sides[e.p].field[e.i]
     // First link has no centre-stage build or dock. Cover the actual
     // hand release (.62 + .42), flip (.59 + glow), or face-up pulse.
     if(e.link===1)return !before?1080:before.position&5?510:890
     return before?1200:1280
    }
    return chainMs[cues[j]]??650
   }
   default:return 0
  }
 })
}

// One deadline per event, so late frames and asset fetches do not accumulate.
export function clock(now,wait){
 let deadline=now()
 return ms=>{
  deadline+=ms
  return wait(Math.max(0,deadline-now()))
 }
}

// Long stacks keep time for decisions and impacts, compressing repeated misses and transitions.
export function layerTime(e){
 const src=e.stack.at(-1)
 if(e.denials?.length)return 1170
 if(src.lostSource)return 790
 if(src.targets.length&&src.targets.every(t=>t.gone))return e.link>=6?1030:610
 if(src.code===97268402)return 1080
 return src.targets.length?760:650
}
export const handoff=95, exitTime=335, summonTime=1220
export function stackTime(events){
 let ms=0,move=0
 for(const e of events){
  if(e.kind==='solving')ms+=layerTime(e)+handoff
  if(e.kind==='arrival')move=Math.max(move,e.extra?3300:summonTime)
  if(e.kind==='leave')move=Math.max(move,exitTime)
  if(e.viaCall)ms+=1000
  if(e.kind==='resolve'){ms+=move;move=0}
 }
 return ms+move
}
