import {Vector3,MathUtils} from 'three'
import {makeFX} from './weapon.js'
const V=(...v)=>new Vector3(...v),S=(a,b,t)=>MathUtils.smoothstep(t,a,b)
const red=0xff2612,gold=0xffb126,white=0xffffda
// Two opposed rings repeat the pair of tuners. Their centers follow the current lane.
export function vortex919(scene){
 const fx=makeFX(scene,red)
 function run(o,u,back){
  fx.clear()
  const open=S(.01,.21,u)*(1-S(.71,1,u))
  const v=back?1-u:u,center=o.position.clone().add(V(0,o.height*o.scale.y*.51,0))
  for(const side of [-1,1]){
   const axis=V(side*.17,1,side*.32).normalize()
   const radius=(3.7+1.3*Math.cos(v*Math.PI))*open
   const h=side*(1-v)*3.4
   const c=center.clone().add(V(0,h,0))
   fx.piece('ring',c,V(radius,radius,radius),side>0?red:gold,.89*open,axis)
   for(let j=0;j<16;j++){
    const a=side*(Math.PI*j/8+v*4),r=radius*(1+.16*Math.sin(j*8+v*10))
    const x=r*Math.cos(a),z=r*Math.sin(a)
    const p=c.clone().add(V(x,-side*(x*.17+z*.32),z))
    fx.piece('trail',p,V(.094,.094,.72+.25*Math.cos(a)),j%4?red:white,.82*open,V(-z,.22*side,x).normalize())
   }
  }
  fx.glow(center,1.2,open*S(.25,.81,v),gold)
 }
 return {run,dispose:fx.dispose}
}
export function line919(o,goal,u){
 const r=S(.05,.305,u)*(1-S(.68,.95,u))
 const local=o.worldToLocal(goal.clone())
 const gap=Math.max(0,.91-local.z)*r
 o.position.addScaledVector(V(0,0,-1).applyQuaternion(o.quaternion),gap*o.scale.x)
 o.redFlight.aim(o.worldToLocal(goal.clone()))
}
export function inferno919(parent){
 const fx=makeFX(parent,red)
 function draw(dst,spread,u,[p]){
  fx.clear();fx.root.visible=true
  const dir=dst.clone().sub(p).normalize()
  const x=V(0,1,0).cross(dir).normalize(),y=dir.clone().cross(x)
  const charge=S(.12,.305,u)*(1-S(.32,.43,u))
  const fire=S(.316,.375,u)*(1-S(.54,.686,u))
  const reach=S(.329,.425,u),end=p.clone().lerp(dst,reach)
  fx.glow(p,.016+.023*charge,charge+.61*fire,gold)
  for(let j=0;j<12;j++){
   const a=j*Math.PI/6+u*12,r=.164-.117*((u*6+j*.38)%1)
   const v=x.clone().multiplyScalar(Math.cos(a)).addScaledVector(y,Math.sin(a))
   const q=p.clone().addScaledVector(dir,.042).addScaledVector(v,r)
   fx.ray(q,q.clone().addScaledVector(v,-.041),.004,j%2?gold:red,charge)
  }
  if(fire<=0)return
  const width=(.84+.16*Math.cos(u*87))*fire
  const throat=Math.min(.144,p.distanceTo(end)*.57)
  const lip=p.clone().addScaledVector(dir,throat)
  for(const [radius,color,alpha] of [[.094,red,.19],[.058,red,.74],[.038,gold,.87],[.021,white,1]])
  {
   if(throat>.0001)fx.piece('trail',p.clone().lerp(lip,.5),V(radius*width,radius*width,throat),color,fire*alpha,dir)
   fx.ray(lip,end,radius*width,color,fire*alpha)
  }
  for(let i=0;i<22;i++){
   const t=(i*.618+u*4.5)%1,a=i*2.4+u*16,r=(.03+t*.12)*width
   const c=p.clone().lerp(end,t).addScaledVector(x,r*Math.cos(a)).addScaledVector(y,r*Math.sin(a))
   fx.piece('trail',c,V(.012,.012,Math.min(.16,p.distanceTo(end)*.3)),i%3?red:gold,.8*fire,dir)
  }
  for(let i=0;i<3;i++){
   const t=(u*8+i/3)%1,r=(.05+.14*t)*fire
   fx.piece('ring',p.clone().lerp(end,t),V(r,r,r),i===1?gold:red,(1-t)*fire,dir)
  }
  if(u>=.425){fx.burst(dst,(u-.425)*4.8);fx.glow(dst,.11,fire,gold)}
 }
 return {draw,dispose:fx.dispose,root:fx.root}
}
import {Euler,Matrix4,Quaternion} from 'three'
export function wings919(period){
 const out=Array.from({length:39},()=>new Matrix4()),r=new Euler(),tail=Array(7)
 let goal
 let phase,speed,pace,roll,head,tilt,press,legs,cue
 function reset(slot=0){
  speed=cue=goal=undefined;phase=(slot*.193)%1;pace=roll=head=tilt=press=legs=0;tail.fill(0)
 }
 reset()
 function step(dt,input,start){
  if(start!=null)cue=start
  const v=input.speed,accel=dt?MathUtils.clamp((v-(speed??v))/(dt*60),-1,1):0
  speed=v
  const turn=MathUtils.clamp(input.steer+Math.tanh(input.bend*136),-1,1)
  const damp=(v,target,k)=>MathUtils.damp(v,target,k,dt)
  pace=damp(pace,S(40,250,v),5)
  head=damp(head,turn,11);roll=damp(roll,head,6)
  tilt=damp(tilt,accel,8);press=damp(press,tilt,6);legs=damp(legs,press,4)
  for(let i=6;i>=0;i--)tail[i]=damp(tail[i],i?tail[i-1]:roll,10)
  phase=(phase+dt*(1.28-.31*pace+.46*Math.abs(tilt))/period)%1
 }
 function apply(p,guard,u,clip,fade){
  const lost=clip==='Death'
  const weight=lost?1:(1-guard)*(clip==='Attack'?1-S(0,.17,u)+S(.79,1,u):clip==='Summon'?fade:clip==='Hit'?1-S(0,.19,u)+S(.39,.78,u):1)
  const age=performance.now()/1000-(cue??-10)
  const surge=S(.0,.26,age)*(1-S(.51,1.2,age))
  const twist=clip==='Away'?S(0,.6,u):clip==='Return'?1-S(.16,.84,u):0
  const burst=clip==='Return'?Math.sin(u*Math.PI):0
  function at(i,parent,x=0,y=0,z=0){
   const m=out[i],k=i*12,a=p[k+3],b=p[k+7],c=p[k+11]
   m.makeRotationFromEuler(r.set(x*weight,y*weight,z*weight,'YXZ'))
   const e=m.elements
   m.setPosition(a-e[0]*a-e[4]*b-e[8]*c,b-e[1]*a-e[5]*b-e[9]*c,c-e[2]*a-e[6]*b-e[10]*c)
   if(parent)m.premultiply(out[parent])
  }
  if(lost){
   // The palette has already captured the last live pose. Stagger the loss of support.
   const shock=S(.01,.135,u),fall=S(.13,.74,u),lag=S(.22,.87,u)
   at(17,0,-.36*shock+.81*fall,.23*fall,-.72*fall)
   at(18,17,-.14*shock+.21*fall);at(19,18,-.12*shock)
   at(1,17,-.32*fall,0,.14*fall)
   for(const sign of [-1,1]){
    const leg=sign>0?2:6,arm=sign>0?20:32,wing=arm+3
    at(leg,1,.23*fall,.1*sign*lag)
    at(leg+1,leg,-.33*lag)
    at(leg+2,leg+1,-.18*lag);at(leg+3,leg+2)
    at(arm,19,.31*fall,0,sign*(.29*shock-.74*fall))
    at(arm+1,arm,-.46*lag);at(arm+2,arm+1,.31*lag)
    at(wing,19,0,sign*.4*lag,sign*(.36*shock-.82*S(sign>0?.14:.26,.66,u)))
    at(wing+1,wing,0,sign*.47*lag);at(wing+2,wing+1)
    out[wing+3].copy(out[wing])
   }
   for(let j=27;j<=30;j++)at(j,j===27?19:j-1,-.118*shock+.19*lag)
   at(31,30,.28*shock-.24*lag)
   for(let j=10;j<=16;j++)at(j,j===10?1:j-1,.12*S(.12+.055*(j-10),.75,u),-.11*lag)
   return out
  }
  const pitch=.25*pace+.24*tilt-.27*surge-.22*twist
  at(17,0,pitch,-.1*roll,.43*roll)
  at(18,17,.11*press);at(19,18,-.08*burst)
  at(1,17,-.14*press,0,-.12*roll)
  for(const sign of [-1,1]){
   const l=sign>0?2:6,a=sign>0?20:32,w=a+3
   at(l,1,-.31*pace-.19*legs+.21*twist,.06*sign*roll,.08*roll)
   at(l+1,l,.2*pace+.16*press);at(l+2,l+1,-.14*legs);at(l+3,l+2)
   at(a,19,.22*legs-.31*surge,sign*.25*twist,sign*(.19*surge+.28*burst))
   at(a+1,a,-.29*twist-.21*surge);at(a+2,a+1,.12*press)
   at(w,19,.12*tilt,sign*(.16*pace+.45*twist),sign*(.2*burst-.24*twist)-.09*roll)
   at(w+1,w,0,sign*(.12*press+.24*twist))
   at(w+2,w+1,0,0,sign*.15*legs)
   out[w+3].copy(out[w])
  }
  for(let j=27;j<=30;j++)at(j,j===27?19:j-1,-pitch*.21,.095*head,-.066*roll)
  at(31,30,.13*surge)
  for(let j=10;j<=16;j++)at(j,j===10?1:j-1,.033*legs+.055*twist,-.095*tail[j-10],0)
  if(clip==='Attack'&&goal){
   const fire=S(.305,.419,u)*(1-S(.564,.721,u))
   const pivot=i=>V(p[12*i+3],p[12*i+7],p[12*i+11])
   const base=pivot(30),dir=pivot(31).sub(base).normalize()
   const target=goal.clone().sub(base).normalize()
   const aim=new Quaternion().slerp(new Quaternion().setFromUnitVectors(dir,target),fire)
   const hinge=(v,q)=>new Matrix4().makeTranslation(v.x,v.y,v.z).multiply(new Matrix4().makeRotationFromQuaternion(q)).multiply(new Matrix4().makeTranslation(-v.x,-v.y,-v.z))
   const lift=hinge(pivot(29),new Quaternion().slerp(aim,.42))
   out[29].premultiply(lift)
   out[30].premultiply(hinge(base,new Quaternion().slerp(aim,.58))).premultiply(lift)
   const open=new Quaternion().setFromAxisAngle(V(1,0,0),.46*S(.18,.32,u)*(1-S(.54,.72,u)))
   out[31].copy(out[30]).multiply(hinge(pivot(31),open))
  }
  return out
 }
 return {aim(q){goal=q},step,apply,reset,get phase(){return phase}}
}
