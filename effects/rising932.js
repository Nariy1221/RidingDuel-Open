import {decodeBuffer} from './decode-buffer.mjs'
import {meet} from './punch942.js'
import * as T from 'three'
import {skin909} from './skin909.js'
import {drive932} from './drive932.js'

const V=(...p)=>new T.Vector3(...p),Q=()=>new T.Quaternion(),M=T.MathUtils
export async function load932(){
 const r=await fetch('/rising932.json',{signal:AbortSignal.timeout(6000)})
 if(!r.ok)throw Error('rising')
 const d=await r.json(),loader=new T.TextureLoader()
 for(const k of ["skin","slow","fast","liftPose"])d[k]=new Float32Array(decodeBuffer(d[k]))
 d.images=await Promise.all(d.images.map(async src=>{
  const m=await loader.loadAsync(src);m.flipY=false;m.colorSpace=T.SRGBColorSpace
  m.wrapS=m.wrapT=T.RepeatWrapping
  return m
 }))
 d.clips={idle:[null],enter:{length:11}}
 return d
}
import {heat932} from './heat932.js'
export function rising932(root,tracks){
 const {parents,bind,skin,marks,names}=root.actor
 const timing=drive932(),fx=heat932(root),width=12*bind.length
 const rig=skin909(tracks,skin,width),palette=new Float32Array(width),frames=[palette]
 const joint=bind.map(()=>V()),rot=bind.map(Q),delta=bind.map((p,i)=>V(...p).sub(parents[i]<0?V():V(...bind[parents[i]])))
 const e=new T.Euler(),matrix=new T.Matrix4(),one=V(1,1,1)
 let capture,power=0
 function reset(slot=0){timing.reset(slot);capture=null;power=0;if(root.rise)root.rise.rebound=0}
 // Frozen claw cap, vertex 1137 in the flattened stream. Read the animated surface.
 const [part,vertex]=root.actor.claw
 const tip=()=>V().fromBufferAttribute(tracks[part].pos,vertex)
 const leftFX=heat932(root)
 const {slow,fast,liftPose}=root.actor
 const work=Q(),temp=Q(),next=Q()
 let frame=0,blend=0,holding=0,gliding=0
 function read(q,frames,i){
  const j=Math.floor(frame)
  return q.fromArray(frames,4*(j*29+i)).slerp(temp.fromArray(frames,4*(((j+1)%308)*29+i)),frame-j)
 }
 function bone(i,x=0,y=0,z=0,w=0){
  const parent=parents[i],p=joint[i],q=rot[i]
  p.copy(delta[i])
  read(q,slow,i).slerp(read(next,fast,i),blend)
  const wingJoint=(i>=10&&i<=12)||(i>=19&&i<=21)
  const still=wingJoint?Math.max(holding,.65*gliding):holding
  if(still)q.slerp(temp.identity(),still)
  if(w)q.slerp(temp.fromArray(liftPose,i*4),w)
  q.premultiply(work.setFromEuler(e.set(x,y,z,'YXZ')))
  if(parent>=0){p.applyQuaternion(rot[parent]).add(joint[parent]);q.premultiply(rot[parent])}
 }
 function aim(i,src,dir,w){
  if(!w)return
  const q=rot[i],forward=src.clone().applyQuaternion(q).normalize()
  q.premultiply(work.identity().slerp(temp.setFromUnitVectors(forward,dir.normalize()),w))
 }
 function skeleton(s){
  const {load,turn,roll,lag,glide,wave,breath,fold,spread,coil,drive,snap,hit,fall,pay,guard,ready,cast}=s
  const f=Math.max(ready,cast),curl=Math.max(fold,guard,pay)
  frame=(s.phase/(8*Math.PI)*308)%308
  blend=s.v;gliding=glide
  holding=Math.max(f*.62,coil*.55,drive*.94,fall,spread*.61,curl*.82,hit*.31)
  bone(0,.14*load+.09*glide+.34*drive-.26*coil-.29*hit+.12*snap+.39*fold-.17*spread+.16*guard-.27*cast+.48*fall-.3*pay,
    .15*turn-.23*coil+.21*drive+.71*fall,-.35*roll-.11*coil+.1*drive+.48*hit+.97*fall)
  joint[0].y+=.023*breath-.025*load-.066*coil+.04*drive+.083*spread-.071*fold-.07*guard-.065*ready+.064*cast+.175*pay-.15*fall
  bone(1,.08*load-.12*coil+.1*drive-.21*hit+.17*guard,.08*turn-.33*coil+.21*drive-.14*snap,.06*wave(.3)-.11*hit,.71*f)
  bone(2,-.11*load+.18*coil-.16*drive-.19*hit+.3*fall,-.13*turn+.4*coil-.34*drive,.11*roll,.83*f)
  bone(3,.06*breath+.13*coil-.16*drive+.18*guard-.12*spread+.24*fall,.16*coil-.13*drive,.1*roll,.64*f)
  for(const side of [1,-1]){
   const i=side===1?4:13,lead=side===-1
   const reach=lead?M.smoothstep(drive,.28,1):0
   bone(i,-.1*wave(.4)+.26*coil-.56*guard+.29*hit-.27*spread-.1*snap,.11*side*turn,side*(.11*breath+.25*coil+.24*spread-.19*fold+.47*hit),f)
   if(lead)aim(i,delta[i+1],V(-.68,-.67,-.55),coil*.78)
   aim(i,delta[i+1],V(lead?.18:.62,-.06,lead?1:-.75),drive*.94)
   bone(i+1,-.42*coil-.33*guard-.23*spread+.23*hit,.18*side*cast,0,f)
   aim(i+1,delta[i+2],V(.12,-.32,1),reach)
   bone(i+2,.07*wave(1)+.12*coil-.15*cast,-.17*side*ready,0,f)
   aim(i+2,V().fromArray(marks['Palm.R'],1),V(.08,-.31,1),reach)
   bone(i+3,.15*wave(.4)+.19*load+.63*drive-.48*curl-.12*coil+.35*hit+.22*side*drive,-.15*side*drive,.16*side*spread)
   bone(i+4,.1*wave(1.1)+.34*curl+.21*coil+.14*drive-.22*hit)
   bone(i+5,.11*wave(1.6)+.21*drive-.22*guard)
   bone(i+6,.17*load+.11*wave(.5),side*(.69*curl+.71*drive-.17*coil+.33*hit+.15*fall),side*(.16*roll+.36*coil-.29*drive+.46*spread+.25*ready-.16*cast-.66*fall-.41*curl))
   bone(i+7,.08*wave(1.1),side*(.41*curl+.39*drive+.11*snap),side*(.14*coil-.24*drive-.21*curl+.18*cast-.31*hit))
   bone(i+8,.1*wave(1.9),side*(.2*curl+.19*drive),side*(.23*spread-.28*snap-.25*fall))
  }
  for(let j=0;j<7;j++){
   const w=j===0?1:.3
   bone(22+j,w*(-.21*load+.21*coil-.32*drive-.4*fold+.22*cast-.28*fall)+.043*wave(.53*j),
     -.13*M.lerp(turn,lag,j/6)+.078*coil-.14*drive+.09*snap+.11*fall,.05*lag)
  }
 }
 function point(name){
  const m=marks[name],j=m[0]
  return V().fromArray(m,1).applyQuaternion(rot[j]).add(joint[j])
 }
 function pose(u,clip){
  const s=timing.sample(u,clip,root.guard)
  const {v,load,turn,roll,lag,wing,glide,wave,breath,fold,spread,coil,drive,snap,hit,fall,pay,guard,ready,cast}=s
  // Preserve the advancing claw through impact. The hit folds into the follow-through.
  if(clip==='Attack'&&root.rise.rebound){
   s.hit=root.rise.rebound
   s.drive*=1-.72*s.hit
  }
  skeleton(s)
  if(clip==='Material'||clip==='Death')capture??=palette.slice()
  else capture=null
  for(let i=0;i<joint.length;i++){
   const m=matrix.compose(joint[i],rot[i],one).elements
   for(let y=0;y<3;y++)for(let x=0;x<4;x++)palette[i*12+y*4+x]=m[x*4+y]
  }
  if(capture){
   const w=M.smoothstep(u,0,clip==='Material'?.26:.18)
   for(let i=0;i<width;i++)palette[i]=M.lerp(capture[i],palette[i],w)
  }
  rig.sample(frames,0,1);rig.draw(null,clip)
  for(const t of tracks)t.geometry.boundingSphere=null
  power=cast
  const theta=performance.now()*.004
  fx.update(drive>.01?tip():point('Palm.R'),Math.max(.46*ready,cast,.52*drive),theta)
  leftFX.update(point('Palm.L'),Math.max(.46*ready,cast),-theta)
  return s.enter
 }
 return {pose,reset,step:timing.step,tip,dispose(){fx.dispose();leftFX.dispose()},get power(){return power},contact:(goal,t)=>meet(root,goal,tip(),t)}
}
