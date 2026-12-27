import {MathUtils as M,Matrix4,Euler} from 'three'
const S=(a,b,x)=>M.smoothstep(x,a,b),rad=Math.PI/180,pi=Math.PI
export async function readWeights(actor){
 const response=await fetch('/stardust905.json',{signal:AbortSignal.timeout(4000)})
 if(!response.ok)throw Error('星尘龙权重缺失')
 const {bones,weights,pivots,lips}=await response.json()
 if(pivots?.length!==11340||!pivots.every(Number.isFinite)||bones.length!==42||bones[14]!=='Head'||bones[41]!=='Tail5'||actor.parts.reduce((n,p)=>n+p[1].length/2,0)!==weights.length)throw Error('星尘龙骨架不匹配')
 if(lips?.length!==2||lips.some(([p,i])=>!Number.isInteger(i)||i<0||!(i<actor.parts[p]?.[1].length/2)))throw Error('口部映射不匹配')
 const offsets=[0],ids=[],values=[]
 for(const row of weights){
  let sum=0
  for(let j=0;j<row.length;j+=2){
   if(!(Number.isInteger(row[j])&&row[j]>=0&&row[j]<42&&row[j+1]>0))throw Error('星尘龙权重异常')
   ids.push(row[j]);values.push(row[j+1]);sum+=row[j+1]
  }
  if(Math.abs(sum-1)>.001)throw Error('未归一化')
  offsets.push(ids.length)
 }
 return {lips,pivots,offsets:new Uint32Array(offsets),ids:new Uint8Array(ids),values:new Float32Array(values)}
}

// Residual joint rotations over the Wii Wait sample. Its own wing stroke is the sole oscillator.
export function stardust({pivots,offsets,ids,values}){
 const bones=Array.from({length:42},()=>new Matrix4()),angles=new Euler()
 let coil=0,bloom=0
 let prev,clock,phase,fast,load,bank,look,hips,leg,glide,hold,tail,tuck
 function reset(slot=0){
  coil=bloom=0;prev=undefined;clock=slot*.41;phase=(.12+slot*.173)%1
  load=fast=bank=look=hips=leg=glide=hold=tuck=0;tail=Array(5).fill(0)
 }
 reset()
 function step(dt,{speed,bend,steer,tight}){
  const thrust=dt>0?M.clamp((speed-(prev??speed))/dt/54,-1,1):0
  prev=speed
  const n=Math.max(1,Math.ceil(dt*90)),h=dt/n
  const damp=(a,b,r)=>M.damp(a,b,r,h)
  for(let i=0;i<n;i++){
   clock+=h
   fast=damp(fast,S(55,218,speed),4)
   load=damp(load,thrust,8)
   hips=damp(hips,load,5);leg=damp(leg,hips,5)
   look=damp(look,M.clamp(Math.tanh(bend*130)+steer*.7,-1,1)*S(20,90,speed),10)
   bank=damp(bank,look,5)
   tuck=damp(tuck,tight,6)
   for(let j=0;j<5;j++)tail[j]=damp(tail[j],j?tail[j-1]:bank,8)
   // Glide on the extended upper stroke. Braking and acceleration break the hold.
   if(hold>0)hold=Math.max(0,hold-h*(1+Math.abs(load)*6+Math.abs(look)*1.3))
   glide=damp(glide,hold>0?1:0,hold>0?11:6)
   const old=phase
   phase=(phase+h*(.34+.17*fast+.28*Math.abs(load)+.06*Math.abs(bank))*(1-.97*glide))%1
   if(old<.105&&phase>=.105&&fast>.22&&Math.abs(load)<.3)hold=.72+fast*1.3
  }
 }
 function apply(tracks,guard,u,clip,fade){
  // Use the same phase on both sides of the baked Wii transition. Never re-skin a captured death pose.
  let gain=(1-guard)
  if(clip==='Summon')gain*=fade||0
  else if(clip==='Attack')gain*=1-S(0,.17,u)+S(.79,1,u)
  else if(clip==='Hit')gain*=1-.7*Math.sin(pi*u)
  else if(u!=null)return
  if(gain<.0001)return
  const frame=phase*89,base=Math.floor(frame),next=Math.min(89,base+1)
  const pivot=k=>M.lerp(pivots[base*126+k],pivots[next*126+k],frame-base)
  const rot=(i,parent,rx,ry,rz)=>{
   const x=pivot(3*i),y=pivot(3*i+1),z=pivot(3*i+2)
   const m=bones[i],a=m.makeRotationFromEuler(angles.set(rx*gain*rad,ry*gain*rad,rz*gain*rad,'ZYX')).elements
   m.setPosition(x-x*a[0]-y*a[4]-z*a[8],y-x*a[1]-y*a[5]-z*a[9],z-x*a[2]-y*a[6]-z*a[10])
   if(parent!=null)m.premultiply(bones[parent])
  }
  const wave=Math.sin(phase*2*pi-.5),breath=Math.sin(clock*2.2)
  rot(30,null,3+11*coil-12*bloom+fast*8+load*14+hips*4+1.8*wave,bank*6,bank*17)
  bones[30].elements[13]+=gain*(.008*wave-.012*load+.003*breath)
  rot(3,30,2*hips,3*bank,0)
  rot(4,3,-16*coil-5*bloom+3*load,2*look,0)
  for(let j=0;j<5;j++)rot(9+j,j?8+j:4,-3.4*coil+1.4*bloom-1.2*fast-3.2*load+.45*breath,2.6*look,-2.7*bank)
  rot(14,13,-3*hips-1.6*wave,5*look,-3*bank)
  bones[15].copy(bones[14])
  for(const q of [1,-1]){
   const wing=q>0?20:25,arm=q>0?5:16,knee=q>0?31:34
   rot(wing,4,3*load,q*(22*coil-18*bloom+10*hips+6*fast+8*tuck),q*(31*coil-24*bloom+3*glide-5*load-6*tuck)+3*look)
   rot(wing+1,wing,0,q*6*leg,-q*3*hips)
   for(let j=2;j<5;j++)bones[wing+j].copy(bones[wing+1])
   rot(arm,4,-28*coil+13*bloom+12*hips,0,-q*(6*fast+9*load))
   for(let j=1;j<=3;j++)bones[arm+j].copy(bones[arm])
   rot(knee,30,21*coil-12*bloom+17*hips+8*fast+4*q*bank,0,q*4*leg)
   rot(knee+1,knee,-12*leg,4*bank,0)
   rot(knee+2,knee+1,11*leg,0,0)
  }
  for(let j=0;j<5;j++)rot(37+j,j?36+j:30,
   (6*coil-5*bloom)*(1-j*.17)-2*fast-3*leg+1.1*Math.sin(clock*3-j*.6),-5*tail[j]-7*(bank-tail[j]),-2*tail[j])
  if(!tracks)return bones
  let index=0
  for(const {pos} of tracks){
   const p=pos.array
   for(let k=0;k<p.length;k+=3,index++){
    const x=p[k],y=p[k+1],z=p[k+2]
    let X=0,Y=0,Z=0
    for(let j=offsets[index];j<offsets[index+1];j++){
     const a=bones[ids[j]].elements,w=values[j]
     X+=w*(x*a[0]+y*a[4]+z*a[8]+a[12])
     Y+=w*(x*a[1]+y*a[5]+z*a[9]+a[13])
     Z+=w*(x*a[2]+y*a[6]+z*a[10]+a[14])
    }
    p[k]=X;p[k+1]=Y;p[k+2]=Z
   }
  }
 }
 return {reset,step,apply,gesture(a,b){coil=a;bloom=b},get phase(){return phase},get glide(){return glide},get bank(){return bank}}
}
