import {moveBikes} from './pace.mjs'
import {raceStep} from './race.mjs'

// Resolve the first crossing between consecutive collision-corrected poses.
// Finish integrating the tick as usual, even when the gate was reached early.
export function sprintTick(race,keys,dt,track,cpu,draw){
 const gate=track.sprint.gateMeters
 let result=null
 const meters=race.map(r=>r.meters),lanes=race.map(r=>r.x)
 moveBikes(race,dt,h=>{
  race.forEach((r,p)=>{
   const k=keys[p]
   if(cpu===p)k.gas=r.meters>4
   raceStep(r,h,k.gas,k.brake,k.steer||0,track)
  })
 },(step,count)=>{
  if(result)return
  if(race[0].meters>=gate||race[1].meters>=gate){
   const times=race.map((r,p)=>meters[p]>=gate?0:r.meters<gate?Infinity:
    (gate-meters[p])/(r.meters-meters[p]))
   const first=times[0]===times[1]?draw(2):Number(times[1]<times[0])
   const t=times[first]
   const atGate=race.map((r,p)=>({
    ...r,x:lanes[p]+(r.x-lanes[p])*t,
    meters:times[p]===t?gate:meters[p]+(r.meters-meters[p])*t,
    steer:keys[p].steer||0,brake:!!keys[p].brake
   }))
   result={first,fraction:(step+t)/count,atGate}
  }else{
   for(let p=0;p<2;p++){meters[p]=race[p].meters;lanes[p]=race[p].x}
  }
 })
 return result
}
