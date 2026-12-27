import {decodeBuffer} from './decode-buffer.mjs'
import * as T from 'three'
import {skin909} from './skin909.js'
import {rhythm} from './rhythm928.js'
import {meet,overtones} from './overtone928.js'
const V=(...p)=>new T.Vector3(...p),Q=()=>new T.Quaternion(),M=T.MathUtils
export async function load928(code){
 const r=await fetch('/res928-'+code+'.json',{signal:AbortSignal.timeout(6000)})
 if(!r.ok)throw Error('resonator')
 const d=await r.json(),loader=new T.TextureLoader()
 d.skin=new Float32Array(decodeBuffer(d.skin))
 d.images=await Promise.all(d.images.map(async src=>{
  const m=await loader.loadAsync(src);m.flipY=false;m.colorSpace=T.SRGBColorSpace
  m.wrapS=m.wrapT=T.RepeatWrapping
  return m
 }))
 d.clips={idle:[null],enter:{length:3}}
 return d
}
export function resonator928(root,tracks){
 const {code,parents,bind,skin,marks}=root.actor,soul=code===62991792
 const timing=rhythm(soul),fx=overtones(root,soul)
 const rig=skin909(tracks,skin,132),palette=new Float32Array(132),frames=[palette]
 const joint=bind.map(()=>V()),rot=bind.map(Q),delta=bind.map((p,i)=>V(...p).sub(parents[i]<0?V():V(...bind[parents[i]])))
 const e=new T.Euler(),matrix=new T.Matrix4(),one=V(1,1,1)
 const mark=name=>V().fromArray(marks[name],1)
 const fork=mark('ForkCenter'),tine=mark('TineA'),bell=mark('BellCenter')
 const tip=V(),center=V(),orb=V(),axis=V()
 let capture,energy=0
 function reset(slot=0){timing.reset(slot);capture=null;energy=0}
 function jointAt(i,x=0,y=0,z=0){
  const parent=parents[i],p=joint[i],q=rot[i]
  p.copy(delta[i]);q.setFromEuler(e.set(x,y,z,'YXZ'))
  if(parent>=0){
   p.applyQuaternion(rot[parent]).add(joint[parent]);q.premultiply(rot[parent])
  }
 }
 function aim(i,src,toward,w){
  if(w<=0)return
  const q=rot[i],from=src.clone().applyQuaternion(q).normalize()
  const turn=Q().setFromUnitVectors(from,toward.clone().normalize())
  q.premultiply(Q().slerp(turn,w))
 }
 function pose(u,clip){
  const leave=clip==='Material'||clip==='Death'
  const s=timing.read(clip==='Summon'?M.clamp(u/(.1+16/30),0,1):u,clip,root.guard)
  const {rate,load,steer,lean,drag,breath,sway,lag,coil,strike,snap,open,close,fall,transfer,guard}=s
  const play=s.release,raise=s.charge*(1-play),shock=s.recoil+s.deny*.6+fall
  const side=soul?1:-1,roll=lean*.31+sway*(soul?.038:.071)
  jointAt(0,.14*rate+.15*load-.23*shock-.12*coil+.19*strike-.17*snap-.27*transfer,
   .13*lean+.26*side*coil-.18*side*strike+fall*.57+side*.21*close,
   roll+side*(.14*shock+.72*fall-.11*open+.19*coil-.11*strike))
  joint[0].y+=.035*breath+.046*rate+.08*raise+.12*play-.062*coil+.095*strike+.145*open+.24*transfer-.12*fall
  jointAt(1,.06*rate-.13*raise-.13*shock+.08*play,.1*sway+.19*side*(coil-strike),.049*lag)
  jointAt(2,-.13*rate+.12*shock-.15*open+.1*play,.18*steer-.07*sway+.09*raise,-roll*.43+.09*side*raise)
  jointAt(9,-.24*rate-.18*load+.19*shock+.11*strike,.17*drag,-.16*drag+.065*lag)
  jointAt(10,.04*lag-.07*load,0,.05*sway)
  const spread=.15*open+.085*guard+.12*shock+.11*transfer
  jointAt(3,.046*lag+.11*coil-.17*play,-.053*rate-.14*open+.05*steer,-spread-.038*breath)
  jointAt(6,-.046*breath-.13*raise-.07*coil,.09*rate+.14*open-.09*play,spread+.038*lag)
  aim(3,delta[4],V(-.39,-.24,1),strike*(soul?1:.38)+play*.8)
  aim(6,delta[7],V(.32,-.16,1),strike*(soul?.32:1)+play*.92)
  jointAt(4,.07*lag-.1*raise+.21*open,.05*sway,.075*lag+side*.09*coil)
  jointAt(7,-.09*breath-.28*raise-.43*coil,-.11*open,.11*lag-.28*raise)
  if(soul){
   aim(4,fork,V(-.43,1,.49),coil)
   aim(4,fork,V(-.03,.07,1),strike)
   aim(7,bell,V(.49,.78,-.45),strike)
  }else{
   aim(4,fork,V(-.35,-.8,.54),strike)
   aim(7,bell,V(.8,.88,-.1),coil)
   aim(7,bell,V(-.14,-.2,1),strike)
  }
  // Both implements pivot at their grips. Intersect the two reach
  // spheres so the mallet surface can touch an actual tine.
  if(play>0){
   const between=joint[7].clone().sub(joint[4]),length=between.length()
   between.normalize()
   const r=tine.length(),h=bell.length()+.06
   const offset=(r*r-h*h+length*length)/(2*length)
   const up=V(0,soul?.08:-.23,1)
   up.addScaledVector(between,-up.dot(between)).normalize()
   const point=joint[4].clone().addScaledVector(between,offset).addScaledVector(up,Math.sqrt(Math.max(0,r*r-offset*offset)))
   aim(4,tine,point.clone().sub(joint[4]),play)
   aim(7,bell,point.clone().sub(joint[7]),play)
  }
  jointAt(5);jointAt(8)
  center.copy(tine).applyQuaternion(rot[5]).add(joint[5])
  orb.copy(bell).applyQuaternion(rot[8]).add(joint[8])
  axis.copy(fork).applyQuaternion(rot[5]).normalize()
  tip.copy(soul?center:orb)
  if(!soul)tip.z+=.06
  if(leave)capture??=palette.slice()
  else capture=null
  for(let i=0;i<11;i++){
   const m=matrix.compose(joint[i],rot[i],one).elements
   for(let y=0;y<3;y++)for(let x=0;x<4;x++)palette[i*12+y*4+x]=m[x*4+y]
  }
  if(capture){
   const w=M.smoothstep(u,0,transfer?.25:.18)
   for(let i=0;i<132;i++)palette[i]=M.lerp(capture[i],palette[i],w)
  }
  rig.sample(frames,0,1);rig.draw(null,clip)
  for(const t of tracks)t.geometry.boundingSphere=null
  energy=s.energy
  fx.update(clip==='Attack'?tip:center,axis,s,clip)
  return s.enter
 }
 return {pose,step:timing.step,reset,dispose:fx.dispose,tip:()=>tip.clone(),contact:(goal,t)=>meet(root,goal,tip,t),
  get energy(){return energy},get gap(){return center.distanceTo(orb)-.06}}
}
