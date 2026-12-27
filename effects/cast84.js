import * as T from 'three'
import {stance} from './fighters67.js'
export const cast84={}
const V=(...p)=>new T.Vector3(...p)
function about(m,p,q){
 const pivot=p.clone().applyMatrix4(m),r=new T.Matrix4().makeRotationFromQuaternion(q)
 r.setPosition(pivot.clone().applyMatrix4(r).negate().add(pivot))
 m.premultiply(r)
}
function align(m,axis,dir,a,p){
 if(a<=0)return
 const r=new T.Quaternion().setFromUnitVectors(axis.normalize(),dir.normalize())
 about(m,p,new T.Quaternion().slerp(r,a))
}
export function axis84(k,n,m,p,x,S,marks){
 const w=(a,b,c,d)=>S(a,b,x)*(1-S(c,d,x))
 if(k===3429238&&n==='Forearm.R')align(m,V(0,-1,0).transformDirection(m),V(.015,.033,1),w(.32,.58,.67,.866),p)
 if(k===26593852&&n.startsWith('Claw0.')){
  const right=n.endsWith('R'),side=right?-1:1
  const blade=V().fromArray(marks.points[right?'Blade0.R':'Blade0.L'].p)
  const axis=blade.sub(p).transformDirection(m)
  align(m,axis,V(-side*.48,right?.06:-.27,1),w(.49,.599,.658,.816),p)
 }
 if(k===23693634&&n==='Forearm.R'){
  const axis=V().fromArray(marks.points['Fist.R'].p).sub(p).transformDirection(m)
  align(m,axis,V(.03,-.145,1),w(.445,.599,.653,.82),p)
 }
 if(k===97204936&&n==='Hand.R'){
  const axis=V().fromArray(marks.points['Tip.R'].p).sub(V().fromArray(marks.points['Grip.R'].p)).transformDirection(m)
  align(m,axis,V(.09,-.095,1),w(.27,.583,.694,.89),p)
 }
}
// Only the rigid helix detaches on a direct attack. Rebuild from this frame's
// wrist pose so the return always meets the current moving socket.
export function launch84(o,point,pos,idx,names,mats,S){
 const index=names.indexOf('Drill.R'),verts=[]
 for(let i=0;i<pos.count;i++)if(idx[4*i]===index)verts.push(i)
 return (goal,age,own)=>{
  const a=S(-.548,0,age)*(1-S(.018,.712,age))
  if(!a)return
  const home=point('Tip'),base=point('Base'),axis=home.clone().sub(base)
  const origin=o.localToWorld(home.clone()),dest=origin.clone().lerp(goal,a)
  const arc=Math.sin(Math.PI*a)
  dest.y=T.MathUtils.lerp(dest.y,.56,arc)
  const direction=goal.clone().sub(origin)
  direction.y+=a*2.3-1
  const up=V(0,1,0),tangent=direction.clone().cross(up).normalize()
  dest.addScaledVector(tangent,arc*(age<0?.42:-.87))
  // In a parallel pass, curve ahead of the rider before descending.
  const beside=1-S(1.7,5.8,Math.abs(own.position.z-goal.z))
  dest.z-=beside*arc*3.55
  direction.z+=beside*arc*3.55
  const local=o.worldToLocal(dest),q=new T.Quaternion().setFromUnitVectors(axis.normalize(),direction.applyQuaternion(o.quaternion.clone().invert()).normalize())
  const r=new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().slerp(q,Math.min(1,a*3.6)))
  r.setPosition(local.sub(home.applyMatrix4(r)))
  const tmp=V()
  for(const i of verts)tmp.fromBufferAttribute(pos,i).applyMatrix4(r).toArray(pos.array,3*i)
  mats[index].premultiply(r);pos.needsUpdate=true
  o.localLight?.follow84?.()
 }
}
cast84[3429238]=c=>{
 const {p,v,x,t,l,a,d,h,m,f,brace,beat,stride,crouch,open,start,pull,swing,after,recover,S,w}=stance(c,.634,-1,.92)
 const wind=w(.08,.32,.43,.59),send=w(.46,.624,.661,.837),snap=w(.624,.71,.74,.921)
 const home=c.clip==='Back'?1-S(.07,.94,c.u):0,out=c.clip==='Away'?S(.08,.82,c.u):0
 v[1]+=.065*send+.16*open+.186*home-.08*m+.12*out
 p('Root',-7*wind+10*send+15*m+6*d,12*open-22*out+33*home-21*send,6*wind-10*send+11*home)
 p('Hips',7*pull-6*send+8*home,-14*pull+9*send,7*m)
 p('Spine',-13*wind+9*send-13*snap-5*open,-17*wind+4*send,9*wind+6*after)
 p('Chest',-11*wind-8*open+15*m-6*snap,-8*wind+9*send,-9*open+5*m)
 p('Head',8*wind-15*m-12*send,17*wind-21*send,-4*beat)
 p('Arm.R',-13-26*open-15*brace-77*send+21*wind+11*snap+18*out-28*m,3*send-16*wind,-19-53*open-19*pull+14*send-27*home)
 p('Forearm.R',-23-77*wind-23*brace-12*m+16*send+13*f,-12*wind-8*m,16*pull-8*start)
 p('Arm.L',-22-23*brace-48*open-43*wind+67*send-32*m+12*stride,18*wind,20+49*open+22*send+19*out)
 p('Forearm.L',-30-43*pull-21*send-57*brace+19*f,-16*wind,-8*send-27*m)
 p('Hand.L',-15*m+22*open,16*send,-16*start)
 // A complete number of turns allows recovery without a backward spin.
 p('Drill.R',0,2160*S(.16,.85,x)+720*S(.04,.95,c.enter)+360*S(0,1,out)+360*S(0,1,1-home))
 for(const z of [-1,1]){
  const n=z>0?'.L':'.R'
  p('Shoulder'+n,z*720*S(.24,.8,x));p('Rotor'+n,0,z*360*S(.33,.77,x))
  p('Thigh'+n,z*18*send-12*wind-17*home+7*m,4*z*m,8*z*open)
  p('Shin'+n,11*wind+13*home+z*8*send)
  p('Scarf'+n,-13*open+15*d+22*wind-9*send+9*Math.sin(t*6+z)+26*crouch,11*l+5*z*after,8*z*beat)
  p('Stream'+n,9*Math.sin(t*6+z-1.6)+17*a-24*snap+19*send+14*m,17*l+11*z*wind,12*z*home)
 }
}
cast84[26593852]=c=>{
 const {put:p,move:v,x,t,speed,turn,accel,guard:g,idle,enter,magic:m,fall:f,hurt:h,S}=c
 const w=(a,b,d,e)=>S(a,b,x)*(1-S(d,e,x))
 const pull=w(.07,.33,.44,.589),cut=w(.453,.608,.649,.824),drag=w(.606,.704,.74,.93)
 const open=S(.05,.51,enter)*(1-S(.57,1,enter)),coil=1-S(.06,.41,enter),d=speed*idle,l=turn*idle,b=Math.sin(4*t)*idle
 v[1]=.022*b-.061*pull+.125*cut+.17*open-.055*coil-.124*f+.06*m
 v[2]=.084*cut-.074*pull-.099*h;v[0]=.038*l
 p('Root',6*d+6*accel*idle-9*pull+13*cut-18*h+29*f,-12*pull+8*cut,-19*l+9*drag-6*pull+24*f)
 p('Hips',-8*cut+11*drag+3*b,11*l,-6*pull)
 p('Spine',8*pull-14*open+7*cut,-8*pull+4*cut,6*h)
 p('Chest',7*m-6*drag+5*g,7*pull,-4*b)
 p('Neck',-6*d-8*m+9*coil+5*h,6*l,-5*cut)
 p('Head',-5*cut-8*drag+5*pull-4*m,11*pull-10*cut,7*l)
 p('Rotor',0,0,360*S(.05,.84,x)+180*m+8*b)
 p('Panel',12*m-8*cut);p('Rear',19*cut-14*drag+9*b+21*m,12*l,11*h)
 for(const z of [-1,1]){
  const n=z>0?'.L':'.R',delay=z>0?.033:0
  p('Fin'+n,9*d+10*drag,6*z*m,z*(12*open+6*b+14*pull))
  const slash=S(.436+delay,.602+delay,x)*(1-S(.661,.841,x))
  for(let i=0;i<3;i++){
   const step=Math.sin(12*t+i*Math.PI+z*1.57)*d,front=i===0,mid=i===1
   const lift=front?33*pull+24*slash+18*g+18*m:mid?8*pull-5*cut:13*drag-14*cut
   p('Leg'+i+n,-lift+14*step-9*open+15*f,z*(front?18*pull-29*slash:mid?8*cut:14*cut),z*(11*open-17*coil+7*lift/22-11*f+5*l*z))
   p('Shin'+i+n,front?21*pull+24*slash+13*m:11*step+6*drag,z*(front?-13*slash:4*b),z*(9*coil-16*open-7*step))
   p('Claw'+i+n,front?-42*pull-85*slash-31*g-19*m-11*drag:8*step+11*coil-15*open-8*cut,z*(front?32*pull-19*slash:6*drag),z*(front?19*pull-26*slash-11*drag:8*coil-8*open))
  }
 }
}
cast84[23693634]=c=>{
 const {p,v,t,x,l,d,a,beat,stride,start,open,crouch,pull,swing,after,recover,f,h,brace,S,w}=stance(c,.61,-1,1.17)
 const intro=c.clip==='Summon'?1-S(.49,.91,c.enter):c.clip==='Back'?1-S(.09,.87,c.u):0
 const set=1-intro,blow=w(.456,.61,.664,.81),cock=w(.04,.32,.444,.563),shock=w(.613,.712,.779,.948)
 const fist=set*(.78+.22*w(.08,.34,.77,.92))*(1-f)
 v[1]+=.118*set+.049*blow+.06*shock-.065*open
 v[2]+=.074*blow
 p('Root',-6*set+5*crouch+8*blow+4*d,-12*blow+13*intro,-4*shock)
 p('Hips',7*set-15*intro-9*blow+4*shock,-5*cock+9*blow,3*stride)
 p('Spine',-6*set+9*intro-8*cock+9*blow-8*shock,-1*cock+5*blow,7*cock+11*intro)
 p('Chest',-3*open+7*blow,-2*cock+9*blow+5*after,8*shock)
 p('Neck',-8*intro+8*set-9*blow,18*cock-7*blow,-9*intro)
 p('Head',6*beat-5*open,7*cock-5*blow,5*start-4*shock)
 p('Shoulder.R',-8*set-8*blow,-10*cock+8*blow,-4*set)
 p('Arm.R',-9*set+16*cock-49*blow+8*shock+13*stride+18*f,23*cock-16*blow,-9*set-4*cock+9*blow)
 p('Forearm.R',-43*set-51*cock+17*blow-19*shock-21*brace,21*cock,12*set-8*blow)
 p('Hand.R',5*set-5*blow,9*set,-7*set)
 p('Shoulder.L',-9*open,11*cock,-4*blow)
 p('Arm.L',-35-21*cock+32*blow-13*stride-21*brace,-23+8*blow,5+14*blow)
 p('Forearm.L',-43-9*shock-17*brace+21*blow+26*f,-24*cock,-28+8*open)
 p('Hand.L',-9*set,6*after,8*beat)
 for(const z of [-1,1]){
  const n=z<0?'.R':'.L'
  p('Fingers'+n,0,0,-z*78*fist);p('Curl'+n,0,0,-z*73*fist);p('Thumb'+n,19*fist,z*31*fist,-z*18*fist)
  p('Thigh'+n,z*16*set-13*open+z*7*blow+13*d,-6*z*set,-9*z*set)
  p('Shin'+n,-29*set+14*shock+9*open)
  p('Foot'+n,z*9*set-9*after)
 }
 if(c.cast>=0&&!c.clip){const flex=S(.06,.48,c.cast)*(1-S(.63,1.36,c.cast));p("Chest",-12*flex);p("Arm.R",16*flex,0,-17*flex);p("Arm.L",14*flex,0,13*flex);p("Forearm.R",-38*flex);p("Forearm.L",-25*flex)}
 if(intro){
  for(const angles of Object.values(c.body))for(let j=0;j<3;j++)angles[j]*=set
  for(let j=0;j<3;j++)v[j]*=set
  p('Head',12*intro)
  p('Forearm.L',-13*intro)
 }
}
cast84[97204936]=c=>{
 const {put:p,move:v,t,x,enter,idle,turn,accel,guard:g,hurt:h,fall:f,speed,S}=c
 const w=(a,b,d,e)=>S(a,b,x)*(1-S(d,e,x))
 const lift=S(.04,.33,enter)*(1-S(.39,.72,enter)),land=S(.39,.66,enter)*(1-S(.68,.96,enter))
 const rise=w(.03,.28,.39,.55),dash=w(.39,.60,.68,.834),pierce=w(.474,.636,.69,.806),brace=w(.642,.786,.805,.972)
 const run=speed*idle,l=turn*idle,a=accel*idle
 const beat=Math.sin(3*t)*idle,clock=c.gait,cycle=Math.sin(clock)
 const push=(run+.38*rise+.65*brace)*(1-f)
 v[1]=.012*beat+.044*push*(1+cycle)+.072*lift-.032*land+.085*dash-.021*brace-.08*f
 v[2]=.09*pierce-.062*rise-.08*h
 p('Root',0,6*l,-14*l+11*h+24*f)
 p('Horse',-18*lift-8*rise+4*dash+7*brace-9*h+4*cycle*push,-6*rise+4*dash,3*cycle*push)
 p('HorseNeck',7*lift-8*rise+9*dash+7*run+3*beat-4*brace-7*h,12*l,-3*cycle*push)
 p('HorseHead',-8*lift+8*rise-3*dash-8*brace+5*Math.sin(clock-.8)*push+13*h+12*f,7*l,3*beat)
 p('Tail',-24*run-15*dash+10*brace-9*a+7*beat,21*l+7*rise,4*push)
 p('TailEnd',9*Math.sin(clock-1.5)*push-11*dash+9*land,23*l+8*Math.sin(4*t),-7*h)
 for(const z of [-1,1]){
  const n=z>0?'.L':'.R',step=clock+z*.71,front=Math.sin(step),hind=Math.sin(step+2.64)
  const curl=.5+.5*Math.cos(step),back=.5+.5*Math.cos(step+2.64)
  p('Front'+n,(-36*front-22*curl)*push-43*lift-22*rise-31*dash+9*brace+11*z*l-14*f,0,z*(5*lift+4*dash))
  p('Knee'+n,46*curl*push+54*lift+41*rise+18*dash+22*brace+19*f)
  p('Pastern'+n,12*curl*push-15*lift+3*brace)
  p('Hoof'+n,12*front*push-13*brace+16*lift-16*dash)
  p('Hind'+n,(-27*hind-16*back)*push-21*rise+34*dash-28*brace-12*lift+7*z*l)
  p('Hock'+n,44*back*push+18*rise-16*dash+26*brace+27*f)
  p('RearPastern'+n,-15*back*push+11*dash-12*brace)
  p('RearHoof'+n,12*hind*push+9*dash-15*brace)
  p('Thigh'+n,4*cycle*push-7*lift-6*dash,0,z*4*brace)
  p('Shin'+n,-5*cycle*push+7*lift+8*dash)
  p('Foot'+n,-9*dash+3*rise)
  p('Pauldron'+n,0,0,z*(9*lift+8*rise+5*g))
 }
 p('Hips',4*lift-5*cycle*push+8*run+5*dash,-8*rise+5*dash,-7*l)
 p('Spine',8*run+6*a-11*rise+15*dash-12*brace-12*h+21*f,-12*rise+11*pierce,-5*l-7*rise)
 p('Chest',-4*beat-7*rise+6*pierce+5*g,-9*rise+6*pierce,4*brace)
 p('Neck',-11*run-15*dash+11*rise,10*rise-9*pierce,3*l)
 p('Head',-6*run-6*dash+8*brace,11*rise-13*pierce,-4*beat)
 p('Arm.R',-14-29*lift+27*rise-66*pierce+14*brace-5*beat,-11*rise-6*pierce,-9-8*rise-6*dash)
 p('Forearm.R',8-9*lift-11*rise+47*pierce-12*brace,8*rise,4*lift)
 p('Hand.R',-21-14*lift-16*rise+17*brace-6*g,-11+9*rise)
 p('Arm.L',-9-22*lift-18*rise+36*dash-18*brace,7*rise+12*dash,14+17*dash)
 p('Forearm.L',-6-11*rise-9*lift+6*brace,-6*dash)
 p('Hand.L',-13-9*lift-70*dash-16*brace+5*beat,13+33*dash+12*rise)
}
