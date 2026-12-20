// Presentation only. Measure actual lane travel so automatic riding and both
// seats use the same turn signal, independent of keyboard and packet timing.
const clamp=(x,m)=>Math.max(-m,Math.min(m,x))
export function bikePose(p,x,kph,curvature,dt,stand){
 if(stand||p.x==null||dt>.24){
  p.x=x;p.speed=kph
  p.lateral=p.roll=p.yaw=p.turn=p.pitch=0
  return
 }
 if(!(dt>0))return
 const v=Math.max(0,kph/3.6),moving=Math.min(1,v/9)
 const fast=1-Math.exp(-dt*14),slow=1-Math.exp(-dt*8)
 const vx=clamp((x-p.x)/dt,7)
 const accel=clamp((kph-p.speed)/(3.6*dt),16)
 p.x=x;p.speed=kph
 p.lateral+=(vx-p.lateral)*fast
 const lane=p.lateral/6.8
 const heading=-Math.atan2(p.lateral,Math.max(22,v))*moving
 p.yaw+=(clamp(heading,.155)-p.yaw)*fast
 // Compress lateral acceleration to a readable bank even on tight Wii bends.
 const bank=.385*Math.tanh(curvature*v*v/23)
 const shift=moving*(.15*lane+.09*(vx-p.lateral)/6.8)
 p.roll+=(clamp(-bank-shift,.47)-p.roll)*slow
 p.turn=clamp(-p.roll*2.2+lane*.22,1)
 p.pitch+=(accel*.00115*moving-p.pitch)*slow
}
