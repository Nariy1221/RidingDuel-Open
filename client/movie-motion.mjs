// A recording contains decision snapshots, not the live stream of pace packets.
// Integrate in playback time. A new decision changes targets, never distance.
export function movieMotion(seat){
 let at,base,targets
 const gap=pair=>pair[0].meters-pair[1].meters
 function sample(now){
  if(!base)return
  const dt=Math.max(0,(now-at)/1000)
  const blend=1-Math.exp(-dt*3)
  return base.map((r,i)=>{
   const t=targets[i]
   // Exact integral of the exponential speed transition, independent of frame rate.
   const travel=t.speed*dt+(r.speed-t.speed)*blend/3
   return {...t,meters:r.meters+travel/3.6,speed:r.speed+(t.speed-r.speed)*blend,x:r.x+(t.x-r.x)*blend}
  })
 }
 function add({race,still,origin},now){
  base=still?(origin||race):sample(now)||race
  at=now
  // Compressed decision time can leave the two riders too far apart.
  // Ease the gap back towards the recording without snapping either bike.
  const correction=Math.max(-24,Math.min(24,(gap(race)-gap(base))*1.5))
  targets=race.map((r,i)=>({...r,speed:Math.max(0,r.speed+(i?-correction:correction))}))
 }
 function read(now){
  const pair=sample(now)
  if(!pair)return
  const own=pair[seat],other=pair[1-seat]
  return {meters:own.meters,gap:own.meters-other.meters,v:own.speed,otherV:other.speed,x:own.x,otherX:other.x,own,other}
 }
 return {add,read,origin:()=>base.map(({meters,speed,x})=>({meters,speed,x}))}
}
export function decodeRide(value){
 if(typeof value!=='string'||value.length>160||!/^[-0-9.,]+$/.test(value))return
 const a=value.split(',')
 if(a.length!==6||a.some(s=>!s||!Number.isFinite(Number(s))))return
 const pair=[0,3].map(i=>({meters:+a[i],speed:+a[i+1],x:+a[i+2]}))
 if(pair.every(r=>r.meters>=0&&r.meters<=1e8&&r.speed>=0&&r.speed<=500&&Math.abs(r.x)<=12))return pair
}
export const encodeRide=pair=>pair.flatMap(r=>[r.meters,r.speed,r.x]).map(v=>+v.toFixed(4)).join(',')
