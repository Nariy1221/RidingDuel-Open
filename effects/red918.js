import {Euler,Matrix4,MathUtils as M} from 'three'
const S=(a,b,u)=>M.smoothstep(u,a,b)
export function redFlight(period){
 const matrices=Array.from({length:41},()=>new Matrix4()),angles=new Euler()
 let speed,bank,load,fast,look,phase,tail,cue
 function reset(i=0){
  speed=cue=undefined;bank=load=fast=look=0;phase=i*.137%1;tail=Array(5).fill(0)
 }
 reset()
 function step(dt,input,event){
  if(event)cue=event
  const v=input.speed,rate=dt>0?M.clamp((v-(speed??v))/dt/65,-1,1):0
  speed=v
  fast=M.damp(fast,S(30,255,v),4,dt)
  phase=(phase+dt*(1.06-.34*fast+.21*Math.abs(load))/period)%1
  load=M.damp(load,rate,6,dt)
  look=M.damp(look,M.clamp(input.steer+Math.tanh(input.bend*120),-1,1),10,dt)
  bank=M.damp(bank,look,5,dt)
  for(let i=4;i>=0;i--)tail[i]=M.damp(tail[i],i?tail[i-1]:bank,9,dt)
 }
 function apply(p,guard,u,clip,fade){
  const w=(1-guard)*(clip==='Attack'?1-S(0,.17,u)+S(.79,1,u):clip==='Summon'?fade:clip==='Hit'?1-S(0,.24,u)+S(.55,1,u):clip?0:1)
  if(!w)return null
  function turn(i,parent,x,y,z){
   const m=matrices[i],k=i*12,a=p[k+3],b=p[k+7],c=p[k+11]
   m.makeRotationFromEuler(angles.set(x*w,y*w,z*w,'YXZ'))
   const e=m.elements
   m.setPosition(a-e[0]*a-e[4]*b-e[8]*c,b-e[1]*a-e[5]*b-e[9]*c,c-e[2]*a-e[6]*b-e[10]*c)
   if(parent)m.premultiply(matrices[parent])
  }
  const now=performance.now()/1000,t=now-(cue?.start??-10),release=now-(cue?.end??Infinity)
  const coil=S(0,.34,t)*(1-S(.65,1.6,t))*(1-S(0,.22,release))
  const flare=cue?.denied?0:S(0,.13,release)*(1-S(.13,.62,release))
  const pitch=.13*fast+.18*load-.17*coil+.11*flare
  turn(29,0,pitch*.56,.07*bank,.27*bank)
  turn(3,29,pitch*.44,0,.11*bank)
  turn(4,3,-.2*coil+.08*flare,0,0)
  for(const k of [5,15,19,24,30,33]){
   const side=[5,19,30].includes(k)?1:-1,leg=k>=30,wing=k>=19&&!leg
   turn(k,leg?29:4,leg?-.21*fast-.14*load:wing?.1*load:.28*coil-.13*flare,wing?side*.13*fast:0,side*(wing?.18*coil-.31*flare:leg?.07*load:.22*flare)-.07*bank)
   const last=leg?k+2:wing?k+4:k+3
   for(let j=k+1;j<=last;j++)matrices[j].copy(matrices[k])
  }
  for(let j=9;j<=13;j++)turn(j,j===9?4:j-1,-pitch*.15-.042*coil,.062*look,-.054*bank)
  turn(14,13,.17*flare,0,0)
  for(let j=36;j<=40;j++)turn(j,j===36?29:j-1,.043*load,-.115*tail[j-36],0)
  return matrices
 }
 return {step,reset,apply,get phase(){return phase}}
}
