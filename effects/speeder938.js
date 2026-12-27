import * as T from 'three'
import {skin909} from './skin909.js'
import {rhythm} from './rhythm928.js'
import {meet} from './overtone928.js'
const V=(...p)=>new T.Vector3(...p),Q=()=>new T.Quaternion(),M=T.MathUtils
export async function load938(code){
 const r=await fetch('/speed938-'+code+'.json',{signal:AbortSignal.timeout(6000)})
 if(!r.ok)throw Error('speeder')
 const d=await r.json(),loader=new T.TextureLoader()
 d.skin=new Float32Array(Uint8Array.from(atob(d.skin),c=>c.charCodeAt(0)).buffer)
 d.images=await Promise.all(d.images.map(async src=>{
  const m=await loader.loadAsync(src);m.flipY=false;m.colorSpace=T.SRGBColorSpace
  m.wrapS=m.wrapT=T.RepeatWrapping
  return m
 }))
 for(const k of Object.keys(d.motions))d.motions[k]=new Float32Array(Uint8Array.from(atob(d.motions[k]),x=>x.charCodeAt(0)).buffer)
 d.clips={idle:[null],enter:{length:3}}
 return d
}
export function speeder938(root,tracks){
 const {code,parents,bind,skin,marks,names}=root.actor
 const timing=rhythm(true),fx=boostLights(root)
 const width=12*bind.length,rig=skin909(tracks,skin,width),palette=new Float32Array(width),frames=[palette]
 const joint=bind.map(()=>V()),rot=bind.map(Q),delta=bind.map((p,i)=>V(...p).sub(parents[i]<0?V():V(...bind[parents[i]])))
 const ids=Object.fromEntries(names.map((n,i)=>[n,i]))
 const e=new T.Euler(),matrix=new T.Matrix4(),one=V(1,1,1)
 const point=name=>{const [i,x,y,z]=marks[name];return V(x,y,z).applyQuaternion(rot[i]).add(joint[i])}

 const tip=V(),origin=V()
 let capture=null,energy=0,bank=0,boost=0,command=null
 function reset(slot=0){
  timing.reset(slot+.43);capture=command=null;energy=bank=boost=0
  if(root.speeder)root.speeder.rebound=0
  fx.hide()
 }
 function step(dt,input,cmd,bonus=0){
  timing.step(dt,input,cmd)
  if(cmd)command=cmd
  boost=M.damp(boost,bonus>0&&command?.power&&!command.denied?1:0,12,dt)
  bank=M.damp(bank,input.tight||0,6,dt)
 }

 const local=bind.map(Q)
 const tmp=Q(),other=Q(),adjust=Q(),motions=root.actor.motions
 function sample(q,a,i,f){
  const j=Math.floor(f),count=bind.length*4
  return q.fromArray(a,j*count+i*4).slerp(other.fromArray(a,((j+1)%80)*count+i*4),f-j)
 }
 function pose(u,clip){
  const enter=clip==='Summon'?M.clamp(u/.635,0,1):u
  const s=timing.read(enter,clip,root.guard)
  const {rate,load,steer,lean,drag,breath,sway,lag,coil,snap,open,close,fall,transfer,guard,phase}=s
  const hit=s.recoil+fall+(clip==='Attack'?root.speeder.rebound||0:0)+s.deny*.55

  const drive=s.strike*(1-.79*hit),charge=s.charge,release=s.release
  const battle=command?.battle,call=battle?0:charge,brace=battle?charge:0
  const openArms=call+.7*open+.42*release
  const stepWave=Math.sin(phase*1.8)

  const attack=clip==='Attack',ease=M.smoothstep
  const kick=attack?ease(u,.08,.38)*(1-ease(u,.843,1)):0
  const frame=attack?u<.51?u*44:u<.68?22.44+17.56*(u-.51)/.17:40+39*(u-.68)/.32:0
  const cycle=phase*80/(2*Math.PI)%80
  const free=1-kick,show=Math.min(1,.58*open+.37*call+.45*release)
  if(clip==='Death'||clip==='Material'||clip==='Hit')capture??={q:local.map(q=>q.clone()),height:joint[0].y}
  else capture=null
  const keep=capture?1-ease(u,0,clip==='Material'?.24:.135):0
  for(let j=0;j<names.length;j++){
   const name=names[j],p=joint[j],q=rot[j],parent=parents[j]
   sample(q,motions.Slow,j,cycle).slerp(sample(tmp,motions.Bench,j,cycle),rate)
   if(show&&[2,3,4,5,6,7,12,13,14,15,16,17,22,23,24].includes(j))q.slerp(tmp.fromArray(motions.Card,j*4),show)
   if(kick)q.slerp(sample(tmp,motions.Kick,j,frame),kick)
   const k=name.endsWith('.L')?1:-1
   let x=0,y=0,z=0
   switch(name.split('.')[0]){
    case 'Root':
     x=free*(.1*load-.17*brace-.11*open+.15*guard-.24*transfer)+.14*close-.37*hit
     y=free*(.19*steer-.18*brace)+.55*fall
     z=free*(.42*lean+.032*sway)+.29*hit+.8*fall;break
    case 'Pelvis':x=free*(-.1*load-.11*brace)+.18*hit;y=free*.07*drag;break
    case 'Chest':
     x=free*(.04*breath+.11*close-.13*call-.13*brace)+.23*hit
     y=free*(.13*steer+.22*brace);z=free*.07*lean;break
    case 'Helmet':x=free*(-.11*load+.09*brace-.07*guard)+.18*hit
     y=free*(.17*steer-.07*drag);z=-.25*lean*free;break
    case 'Shoulder':
     x=free*(.15*load-.41*guard-.28*brace+.13*k*lag-.28*release-(k<0?.61:.12)*call)+.4*hit
     z=k*(free*(.09*rate+.15*open-.14*close+.18*release+.28*call)+.38*hit);break
    case 'Elbow':x=free*(-.34*brace-.43*guard+.11*k*lag-.09*open)+.22*hit;break
    case 'Fist':y=k*(free*.24*brace+.13*hit);break
    case 'Hip':x=free*(.14*k*stepWave+.14*load-.26*guard-.23*brace+.24*k*call+.19*transfer)+.19*k*hit;break
    case 'Knee':x=free*(.28*guard+.35*brace+.16*close+.17*transfer+.21*call)+.38*hit;break
    case 'Boot':x=free*(.09*k*lag-.17*guard-.23*brace)+.24*fall;break
    case 'Vane':y=k*free*(.14*rate+.15*close+.13*bank);z=k*free*(.31*open+.22*call+.08*breath)-.13*drag;break
    case 'Blade':z=k*(free*(.12*lag-.16*close+.2*release)+.13*hit);break
   }
   q.multiply(adjust.setFromEuler(e.set(x,y,z,'YXZ')))
   if(keep)q.slerp(capture.q[j],keep)
   local[j].copy(q)
   p.copy(delta[j])
   if(parent>=0){p.applyQuaternion(rot[parent]).add(joint[parent]);q.premultiply(rot[parent])}
   else p.y+=free*(.021*breath-.044*brace+.11*open+.14*transfer)-.096*fall
  }
  if(keep)joint[0].y=M.lerp(joint[0].y,capture.height,keep)
  for(let i=0;i<bind.length;i++){
   const m=matrix.compose(joint[i],rot[i],one).elements
   for(let y=0;y<3;y++)for(let x=0;x<4;x++)palette[i*12+y*4+x]=m[x*4+y]
  }
  rig.sample(frames,0,1);rig.draw(null,clip)
  for(const t of tracks)t.geometry.boundingSphere=null

  // TIP
  tip.copy(point('Toe.L'));origin.copy(point('Fist.R'))
  energy=M.clamp(.16*rate+.33*boost+.45*charge+release+.53*drive+.21*open,0,1)*(1-M.clamp(hit+transfer+close,0,1))
  fx.draw(origin,tip,energy,boost,drive)
  return s.enter
 }
 return {pose,step,reset,fade:fx.fade,dispose:fx.dispose,origin:()=>root.localToWorld(origin.clone()),tip:()=>tip.clone(),contact:(goal,t)=>meet(root,goal,tip,t),get energy(){return energy}}
}
function boostLights(root){
 const hub=new T.Group(),geo=new T.SphereGeometry(1,12,8)
 root.add(hub)
 const lights=[0x74ecff,0xffbc4d,0xfff6de].map(color=>{
  const o=new T.Mesh(geo,new T.MeshBasicMaterial({color,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
  hub.add(o);return o
 })
 function fade(a){for(const m of lights)m.material.opacity=a*(m.userData.power||0)}
 return {fade,hide(){hub.visible=false},dispose(){geo.dispose();for(const m of lights)m.material.dispose();hub.removeFromParent()},
 draw(hand,tip,power,boost,drive){
  hub.visible=power>.015&&root.visible
  for(const [i,m] of lights.entries()){
   m.position.copy(i?tip:hand)
   m.scale.setScalar([.036+.068*power,.052+.055*power,.03+.036*drive][i])
   m.material.opacity=m.userData.power=power*[.7*(1-boost),boost*.71+drive*.23,.83][i]
  }
 }}
}
