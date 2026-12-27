const clamp=x=>Math.min(1,Math.max(0,x))
const clearance=dx=>Math.max(0,Math.abs(dx)-1.85)
const proximity=d=>clamp(1-(Math.max(0,d-.4)/6.6))**2
// Positions are from the simultaneous physics sample, not the camera-compressed duel shot.
export function encounter(r,t,prev){
 const v=r.speed||0, other=r.enemySpeed||0
 const gap=(r.enemyMeters??1000)-(r.meters||0),dx=(r.foeX||0)-(r.x||0)
 const relative=other-v,delta=Math.abs(relative),contact=r.contact||0
 const dt=t-prev.t
 const continuous=dt>0&&dt<.25&&Math.abs(gap-prev.gap)<1.1+dt*(delta+10)/3.6
 const hit=continuous&&contact!==prev.contact
 const quiet=hit?t+.48:(prev.quiet||0)
 const far=Math.abs(gap),dist=Math.hypot(gap,dx)
 const air=clamp(((v+other)*.5-30)/155)
 const near=1/(1+dist/7)
 const closing=-relative*gap/Math.max(1,dist)
 const pan=.91*dx/Math.hypot(dx,1.55,.26*gap)
 const pitch=1+.102*Math.tanh(closing/58)
 const motor=near*(.152+.042*clamp(closing/60))*(1-.22*clamp(-closing/55))
 const flank=proximity(clearance(dx))
 const wash=t<quiet?0:air*flank*(.132/(1+(far/2.65)**2)+.12*clamp(delta/72)/(1+(far/5)**2))
 // Arm only after a real separation. Count exact zero once, including across a dropped frame.
 let armed=continuous?prev.armed:0,pass=null
 if(t<quiet)armed=0
 else if(armed&&gap*armed<=0){
  if(relative*armed<0&&delta>5&&Math.max(v,other)>35){
   const f=clamp(prev.gap/(prev.gap-gap))
   const crossing=prev.dx+f*(dx-prev.dx)
   const speed=clamp((delta-5)/75)
   const gain=proximity(clearance(crossing))*Math.pow(speed,.68)*(.66+.34*air)
   if(gain>.018)pass={pan:.93*Math.tanh(crossing/2.1),volume:gain*1.48,rate:.82+.66*speed}
  }
  armed=0
 }
 if(t>=quiet&&far>=1.15)armed=Math.sign(gap)
 return {gap,dx,contact,armed,quiet,pan,motor,pitch,wash,pass}
}
