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
export const impactMs=dragon=>dragon?1480:810
export const hitRecovery=1450
export const strikeRecovery=900

// Use the field before settlement: the attacker can leave in the same batch.
export function beats(game,prior,cues=[]){
 return game.events.map((e,j)=>{
  if(e.onSummon)return 0
  switch(e.kind){
   case 'strike':case 'block':{
    const card=prior?.sides[e.p].field[e.i]??game.sides[e.p].field[e.i]
    return impactMs([44508094,70902743].includes(card?.code))
   }
   case 'draw':return 1700
   case 'phase':return e.phase===8?1000:1160
   case 'reveal':return 1350
   case 'chain':{
    const payment=paymentPlan(e,game,prior)
    if(payment)return payment.duration
    if(e.zone===8&&e.i<10)return prior?.sides[e.p].field[e.i]?1200:1280
    return ({JAKfx1:1770,YOUfx1:875,YOUfx2:1290,YOUfx3:780})[cues[j]]??650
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
