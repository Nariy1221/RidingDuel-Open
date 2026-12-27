import {decodeBuffer} from './decode-buffer.mjs'
import * as T from 'three'
import {styles} from './profiles.js'
import {skin909} from './skin909.js'
import {rhythm} from './rhythm928.js'
import {meet} from './overtone928.js'
const V=(...p)=>new T.Vector3(...p),Q=()=>new T.Quaternion(),M=T.MathUtils,S=(a,b,t)=>M.smoothstep(t,a,b)
export async function load930(code,decode){
 const r=await fetch('/pair930-'+code+'.json',{signal:AbortSignal.timeout(8000)})
 if(!r.ok)throw Error('930')
 const d=await r.json(),loader=new T.TextureLoader()
 if(code===63977008)decode(d,code)
 else{
  d.skin=new Float32Array(decodeBuffer(d.skin))
  d.clips={idle:[null],enter:{length:3}}
 }
 d.images=await Promise.all(d.images.map(async src=>{
  const m=await loader.loadAsync(src);m.flipY=false;m.colorSpace=T.SRGBColorSpace
  m.wrapS=m.wrapT=T.RepeatWrapping
  return m
 }))
 if(d.dual930)for(const id of [53855409,53855410,53855411])styles[id]=8
 return d
}
export function fist930(root,tracks){
 const fingers=root.actor.fist930.map(i=>{
  for(const t of tracks){if(i<t.pos.count)return [t.pos,i];i-=t.pos.count}
 })
 function tip(){
  const p=V(),v=V()
  for(const [a,i] of fingers)p.add(v.fromBufferAttribute(a,i))
  return p.divideScalar(fingers.length)
 }
 return {tip,contact:(goal,t)=>meet(root,goal,tip(),t)}
}
export function doppel930(root,tracks){
 const {parents,bind,skin,marks}=root.actor
 const timing=rhythm(false),rig=skin909(tracks,skin,156),palette=new Float32Array(156)
 const joint=bind.map(()=>V()),rot=bind.map(Q),delta=bind.map((p,i)=>V(...p).sub(parents[i]<0?V():V(...bind[parents[i]])))
 const e=new T.Euler(),matrix=new T.Matrix4(),one=V(1,1,1)
 const muzzle=V().fromArray(marks.Muzzle,1),rear=V().fromArray(marks.Rear,1)
 const point=p=>p.clone().applyQuaternion(rot[3]).add(joint[3])
 let capture
 function bone(i,x=0,y=0,z=0){
  const parent=parents[i],p=joint[i],q=rot[i]
  p.copy(delta[i]);q.setFromEuler(e.set(x,y,z,'YXZ'))
  if(parent>=0){p.applyQuaternion(rot[parent]).add(joint[parent]);q.premultiply(rot[parent])}
 }
 function pose(u,clip){
  const s=timing.read(clip==='Summon'?M.clamp(u/.63,0,1):u,clip,root.guard)
  const {rate,load,lean,phase,breath,sway,lag,fall,transfer,guard,open,close}=s
  const aim=clip==='Attack'?S(.04,.39,u)*(1-S(.57,.94,u)):0
  const kick=clip==='Attack'?S(.47,.51,u)*(1-S(.51,.69,u)):0
  const hit=s.recoil+fall,run=(1-aim)*(1-guard)*(1-transfer)*(1-fall)*S(.02,.73,rate)
  const stride=Math.sin(phase*2.3)*run,low=.055*guard+.045*aim+.13*fall+.067*close
  bone(0,.07*rate+.09*load-.22*hit-.1*kick-.13*transfer,-.74*aim+.1*stride+.6*fall,lean*.24-.42*fall)
  joint[0].y+=.008*breath+.026*Math.abs(stride)-low+.13*transfer+.096*open
  bone(1,.1*rate-.085*hit-.09*kick+.18*guard,-.42*aim-.15*stride+.25*open,.07*sway-.24*hit)
  bone(2,-.13*rate+.15*hit+.11*kick,1.02*aim+.11*sway,-.17*lean)
  bone(3,-.07*lag,-.19*aim,.09*sway-.13*aim+.21*kick-.48*guard-.38*close-.52*hit+.45*transfer)
  joint[3].y+=.059*aim+.045*open-.042*guard-.061*close
  joint[3].z-=.042*kick
  for(const side of [-1,1]){
   const i=side<0?6:9,beat=stride*side,fold=.85*Math.max(0,beat)+low*6
   bone(i===6?4:5,.06*stride-.15*aim,-.09*aim,side*(.13*aim+.15*open))
   bone(i,-.62*beat-.46*fold+.26*side*aim,.21*side,-.15*side*(aim+guard+open))
   bone(i+1,fold)
   bone(i+2,-.49*fold+.29*beat)
  }
  bone(12,.16*lag+.37*rate,.25*lean)
  if(clip==='Material'||clip==='Death')capture??=palette.slice()
  else capture=null
  for(let i=0;i<13;i++){
   const m=matrix.compose(joint[i],rot[i],one).elements
   for(let y=0;y<3;y++)for(let x=0;x<4;x++)palette[i*12+y*4+x]=m[x*4+y]
  }
  if(capture)for(let i=0;i<156;i++)palette[i]=M.lerp(capture[i],palette[i],S(0,.22,u))
  rig.sample([palette],0,1);rig.draw(null,clip)
  for(const t of tracks)t.geometry.boundingSphere=null
  return s.enter
 }
 const tip=()=>point(muzzle),axis=()=>tip().sub(point(rear)).normalize()
 function align(goal,t){
  const w=S(-.79,-.17,t)*(1-S(.05,.5,t))
  if(!w)return
  const q=root.quaternion.clone(),p=tip().multiplyScalar(root.scale.x),dir=axis()
  for(let j=0;j<8;j++){
   const toward=goal.clone().sub(root.position).sub(p.clone().applyQuaternion(q)).normalize()
   q.premultiply(Q().setFromUnitVectors(dir.clone().applyQuaternion(q),toward))
  }
  root.quaternion.slerp(q,w)
 }
 return {pose,step:timing.step,reset:i=>{capture=null;timing.reset(i)},tip,axis,align}
}
export function tracers(root,goal,t,light){
 if(t<=-.122||t>=.024||root.dual==null)return
 const p=root.localToWorld(root.dual.tip()),dir=goal.clone().sub(p)
 const a=S(-.122,0,t),b=S(-.09,.024,t),w=S(-.13,-.102,t)*(1-S(.01,.062,t))
 const start=p.clone().addScaledVector(dir,b),end=p.clone().addScaledVector(dir,a)
 light.glow(p,.23,w*(1-a),0xffb35e)
 light.ray(start,end,.048,0xff8c31,w*.76)
 light.ray(start,end,.019,0xfff2c9,w)
}
