// Server times, not receipt times. A seek uses the same pair of samples as live playback.
export function recordedRide(path,seat){
 let i=0
 function pair(ms){
  while(i>0&&path[i][0]>ms)i--
  while(i+1<path.length&&path[i+1][0]<=ms)i++
  const a=path[i],b=path[i+1]??a
  const u=Math.max(0,Math.min(1,(ms-a[0])/(b[0]-a[0]||1)))
  return [1,2].map(n=>{
   const r=a[n],mix=k=>r[k]+(b[n][k]-r[k])*u
   return {meters:mix(0),speed:mix(1),x:mix(2),steer:r[3],brake:!!r[4],contact:r[5],impact:r[6],kick:r[7],change:r[8],gas:r.length>9?!!r[9]:undefined,manual:!!r[10]}
  })
 }
 function read(ms){
  const riders=pair(ms)
  const own=riders[seat],other=riders[1-seat]
  return {own,other,meters:own.meters,x:own.x,otherX:other.x,v:own.speed,otherV:other.speed,gap:own.meters-other.meters}
 }
 return {pair,read}
}
