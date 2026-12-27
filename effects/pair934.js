import {decodeBuffer} from './decode-buffer.mjs'
import * as T from 'three'
import {skin909} from './skin909.js'
import {rhythm} from './rhythm928.js'
import {meet,overtones} from './overtone928.js'
const V=(...p)=>new T.Vector3(...p),Q=()=>new T.Quaternion(),M=T.MathUtils
export async function load934(code){
 const r=await fetch('/res934-'+code+'.json',{signal:AbortSignal.timeout(6000)})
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
export function pair934(root,tracks){
 const {code,parents,bind,skin,marks,names}=root.actor,chain=code===13764881
 const timing=rhythm(chain),fx=overtones(root,chain)
 const width=12*bind.length,rig=skin909(tracks,skin,width),palette=new Float32Array(width),frames=[palette]
 const joint=bind.map(()=>V()),rot=bind.map(Q),delta=bind.map((p,i)=>V(...p).sub(parents[i]<0?V():V(...bind[parents[i]])))
 const ids=Object.fromEntries(names.map((n,i)=>[n,i]))
 const e=new T.Euler(),matrix=new T.Matrix4(),one=V(1,1,1)
 const point=name=>{const [i,x,y,z]=marks[name];return V(x,y,z).applyQuaternion(rot[i]).add(joint[i])}
 const fork=V().fromArray(marks.ForkCenter,1),bell=V().fromArray(marks.BellCenter,1)
 const side=chain?1:-1,fs=chain?'L':'R',bs=chain?'R':'L'
 const fa=ids['Sleeve.'+fs],fh=ids['Grip.'+fs],ba=ids['Sleeve.'+bs],bh=ids['Grip.'+bs]
 const origin=V(),tip=V(),axis=V()
 let capture,energy=0,gap=0
 function reset(slot=0){
  timing.reset(slot+ (chain?1.37:2.72));capture=null;energy=0
  if(root.resonator)root.resonator.rebound=0
 }
 function bone(i,x=0,y=0,z=0){
  const parent=parents[i],p=joint[i],q=rot[i]
  p.copy(delta[i]);q.setFromEuler(e.set(x,y,z,'YXZ'))
  if(parent>=0){p.applyQuaternion(rot[parent]).add(joint[parent]);q.premultiply(rot[parent])}
 }
 function aim(i,src,toward,w){
  if(w<=0)return
  const q=rot[i],from=src.clone().applyQuaternion(q).normalize()
  const turn=Q().setFromUnitVectors(from,toward.clone().normalize())
  q.premultiply(Q().slerp(turn,Math.min(1,w)))
 }
 function pose(u,clip){
  const leave=clip==='Material'||clip==='Death'
  const s=timing.read(clip==='Summon'?M.clamp(u/(.1+16/30),0,1):u,clip,root.guard)
  const recoil=clip==='Attack'?root.resonator.rebound||0:0
  const {rate,load,steer,lean,drag,breath,sway,lag,coil,snap,open,close,fall,transfer,guard}=s
  const strike=s.strike*(1-.72*recoil),play=chain?s.release:0,raise=chain?s.charge*(1-play):0
  const shock=s.recoil+s.deny*.55+fall+recoil
  const turn=.33*lean+.063*sway,step=Math.sin(s.phase*2.18)*rate
  bone(ids.Root,.16*rate+.12*load-.21*shock-.17*coil+.14*strike-.11*snap-.27*transfer,
    .13*lean-.32*coil+.29*strike+fall*.54+side*.2*close,turn+.21*shock+.57*fall-.13*open-.16*coil+.12*strike)
  joint[ids.Root].y+=.022*breath+.034*rate+.08*raise+.07*play-.07*coil+.08*strike+.11*open+.19*transfer-.085*fall-.033*guard
  bone(ids.Chest,.045*rate-.16*raise-.12*shock+.065*play,.074*sway-.21*coil+.16*strike+.12*play,.04*lag)
  bone(ids.Mask,-.12*rate+.16*shock-.14*open+.09*play,.19*steer-.06*sway+.33*coil-.25*strike,-turn*.5+.076*raise)
  bone(ids.Mantle,-.2*rate-.11*load+.14*shock+.12*strike,.17*drag,-.17*drag+.052*lag)
  if(chain)bone(ids.Chain,.09*lag-.13*load+.18*coil-.17*strike,.08*drag+.21*play,.17*lag-.12*steer+.26*shock)
  else{
   bone(ids.Generator,.036*lag-.069*load,.05*drag,.043*lag)
   for(const k of [-1,1])bone(ids[k===1?'Terminal.L':'Terminal.R'],.11*lag+.27*shock-.13*load,.03*sway,k*(.08*breath+.18*open))
  }
  for(const k of [-1,1])bone(ids[k===1?'Foot.L':'Foot.R'],.54*k*step+.27*rate-.24*close+.22*k*strike-.28*transfer,.05*k,-k*.08*open)
  const spread=.16*open+.08*guard+.092*shock+.09*transfer
  bone(fa,.053*lag-.13*play,.08*rate-.08*open,side*(spread+.05*breath))
  bone(ba,-.046*breath-.21*raise-.12*coil,-.09*rate+.16*open,-side*(spread+.055*lag))
  aim(fa,delta[fh],V(side*.33,-.16,1),strike*(chain?.24:1)+play*.85)
  aim(ba,delta[bh],V(-side*.32,.07,1),strike*(chain?1:.28)+play*.86)
  bone(fh,.07*lag-.1*raise+.15*open,.06*sway,.067*lag+.1*coil)
  bone(bh,-.08*breath-.21*raise-.19*coil,-.09*open,.09*lag-.17*raise)
  if(chain){
   aim(bh,bell,V(-.7,.9,-.31),coil)
   aim(bh,bell,V(.05,-.23,1),strike)
   aim(fh,fork,V(.62,.86,-.31),strike)
  }else{
   aim(fh,fork,V(-.53,-.9,.35),coil)
   aim(fh,fork,V(.08,-.13,1),strike)
   aim(bh,bell,V(.64,.8,-.32),strike)
  }
  if(play>0){
   const between=joint[bh].clone().sub(joint[fh]),len=between.length()
   between.normalize()
   const a=fork.length(),b=bell.length()+.059,t=(a*a-b*b+len*len)/(2*len)
   const up=V(0,-.07,1);up.addScaledVector(between,-up.dot(between)).normalize()
   const hit=joint[fh].clone().addScaledVector(between,t).addScaledVector(up,Math.sqrt(Math.max(0,a*a-t*t)))
   aim(fh,fork,hit.clone().sub(joint[fh]),play)
   aim(bh,bell,hit.clone().sub(joint[bh]),play)
  }
  bone(ids['Fork.'+fs]);bone(ids['Hammer.'+bs])
  if(leave)capture??=palette.slice()
  else capture=null
  for(let i=0;i<bind.length;i++){
   const m=matrix.compose(joint[i],rot[i],one).elements
   for(let y=0;y<3;y++)for(let x=0;x<4;x++)palette[i*12+y*4+x]=m[x*4+y]
  }
  if(capture){
   const w=M.smoothstep(u,0,transfer?.26:.18)
   for(let i=0;i<width;i++)palette[i]=M.lerp(capture[i],palette[i],w)
  }
  rig.sample(frames,0,1);rig.draw(null,clip)
  for(const t of tracks)t.geometry.boundingSphere=null
  const tine=point('ForkCenter'),orb=point('BellCenter')
  gap=tine.distanceTo(orb)-.059
  axis.copy(chain?orb:tine).sub(point(chain?'BellGrip':'ForkGrip')).normalize()
  // Frozen mesh vertices on the mallet face and leading fork prong.
  tip.fromBufferAttribute(tracks[chain?0:4].pos,chain?224:94)
  origin.copy(chain?point('ChainTop'):point('Terminal.L').lerp(point('Terminal.R'),.5))
  energy=s.energy
  fx.update(clip==='Attack'?tip:play?tine:origin,axis,s,clip)
  return s.enter
 }
 return {pose,step:timing.step,reset,dispose:fx.dispose,origin:()=>root.localToWorld(origin.clone()),tip:()=>tip.clone(),
  contact:(goal,t)=>meet(root,goal,tip,t),get energy(){return energy},get gap(){return gap}}
}
