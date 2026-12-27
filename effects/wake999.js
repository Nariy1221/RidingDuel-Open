const clip=(x,a,b)=>Math.max(a,Math.min(b,x))
const mix=(a,b,t)=>a+(b-a)*t
export function wakeMotion(){
 // Time-stamped lane samples, independent of camera and formation offsets.
 const lanes=new Float64Array(128),times=new Float64Array(128),trail=new Float64Array(9)
 let now=0,lastV=0,lastX=0,index=0,count=0,side=0,bend=0,stop=0
 function reset(){
  now=lastV=lastX=index=count=side=bend=stop=0
  trail.fill(0)
 }
 function update(x,v,dt,brake,curvature=0){
  if(!(v>0)||!Number.isFinite(x)||dt>.24){reset();return}
  if(!(dt>0))return
  if(count&&Math.abs(x-lastX)>1.5+9*dt)reset()
  const loss=count&&brake?clip((lastV-v)/dt/40,0,1):0
  stop=mix(stop,loss,1-Math.exp(-dt*(loss>stop?19:10)))
  const vx=count?clip((x-lastX)/dt,-7,7):0
  side=mix(side,vx/6.4,1-Math.exp(-dt*17))
  bend=mix(bend,clip(curvature*175,-1,1)*clip(v/180,0,1),1-Math.exp(-dt*12))
  now+=dt;lastX=x;lastV=v
  index=(index+1)%128;count=Math.min(128,count+1)
  times[index]=now;lanes[index]=x
  let n=0
  for(let i=1;i<=8;i++){
   const at=now-i*.031
   while(n<count-1&&times[(index-n+128)%128]>at)n++
   const a=(index-n+128)%128,b=(a+1)%128
   const old=at<=times[a]?lanes[a]:mix(lanes[a],lanes[b],(at-times[a])/(times[b]-times[a]))
   const u=i/8
   trail[i]=mix(trail[i],clip((old-x)*.79-bend*.26*u*u,-1.3,1.3),1-Math.exp(-dt*30))
  }
 }
 function drift(z){
  const p=clip((z+1.7)*1.29,0,7.999),i=Math.floor(p)
  const weight=clip((z+.45)/3.6,0,1)
  return mix(trail[i],trail[i+1],p-i)*(.17+.83*weight)
 }
 return {update,reset,drift,get brake(){return stop},get turn(){return clip(side+bend*.32,-1,1)}}
}
