import {meet} from './punch942.js'
import * as T from 'three'
import {skin909} from './skin909.js'
import {rhythm} from './rhythm928.js'
import {tuck70} from './escort70.js'
const S=(a,b,t)=>T.MathUtils.smoothstep(t,a,b)
const V=(...p)=>new T.Vector3(...p),Q=()=>new T.Quaternion(),M=T.MathUtils
export async function load940(code){
 const r=await fetch('/scar940-'+code+'.json',{signal:AbortSignal.timeout(6000)})
 if(!r.ok)throw Error('scar')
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
export function scar940(root,tracks){
 const {code,parents,bind,skin,marks,names}=root.actor
 const timing=rhythm(true),fx=boostLights(root)
 const width=12*bind.length,rig=skin909(tracks,skin,width),palette=new Float32Array(width),frames=[palette]
 const joint=bind.map(()=>V()),rot=bind.map(Q),delta=bind.map((p,i)=>V(...p).sub(parents[i]<0?V():V(...bind[parents[i]])))
 const ids=Object.fromEntries(names.map((n,i)=>[n,i]))
 const e=new T.Euler(),matrix=new T.Matrix4(),one=V(1,1,1)
 const point=name=>{const [i,x,y,z]=marks[name];return V(x,y,z).applyQuaternion(rot[i]).add(joint[i])}

 const tip=V(),origin=V()
 let tucked=false,capture=null,energy=0,bank=0,boost=0,command=null
 function reset(slot=0){
  timing.reset(slot+.43);tucked=false;capture=command=null;energy=bank=boost=0
  if(root.scar)root.scar.rebound=0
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
  return q.fromArray(a,j*count+i*4).slerp(other.fromArray(a,((j+1)%90)*count+i*4),f-j)
 }
 function pose(u,clip){
  const foldArm=clip==='Attack' ? .65*S(.568,.647,u)*(1-S(.666,.829,u)) : 0
  // rush reaches contact at .54. Keep the frozen fist apex (Strike 45)
  // there, with a short compression before the return.
  if(clip==='Attack'){
   if(u<.401)u*=.49/.401
   else if(u<.54)u=.49+.19*((u-.401)/.139)**1.38
   else u=.68+.32*S(.557,.941,u)
  }
  const enter=clip==='Summon'?M.clamp(u/.635,0,1):u
  const s=timing.read(enter,clip,root.guard)
  const {rate,load,steer,lean,drag,breath,sway,lag,coil,snap,open,close,fall,transfer,guard,phase}=s
  const hit=s.recoil+fall+(clip==='Attack'?root.scar.rebound||0:0)+s.deny*.55

  const drive=s.strike*(1-.79*hit),charge=s.charge,release=s.release
  const attack=clip==='Attack',ease=M.smoothstep
  const swing=attack?ease(u,.07,.36)*(1-ease(u,.815,1)):0
  const frame=attack?u<.49?u*16:u<.68?7.84+37.16*(u-.49)/.19:45+44*(u-.68)/.32:0
  const cycle=phase*90/(2*Math.PI)%90
  const free=1-swing,raise=charge*(1-release),show=Math.max(raise,open*.65)
  if(clip==='Death'||clip==='Material'||clip==='Hit')capture??={q:local.map(q=>q.clone()),height:joint[0].y}
  else capture=null
  const keep=capture?1-ease(u,0,clip==='Material'?.24:.135):0
  for(let j=0;j<names.length;j++){
   const name=names[j],p=joint[j],q=rot[j],parent=parents[j]
   sample(q,motions.Slow,j,cycle).slerp(sample(tmp,motions.Bench,j,cycle),rate)
   if(show)q.slerp(tmp.fromArray(motions.Lift,j*4),show)
   if(release)q.slerp(tmp.fromArray(motions.Sweep,j*4),release)
   if(swing)q.slerp(sample(tmp,motions.Strike,j,frame),swing)
   if(foldArm&&(j===13||j===14||j===15))q.slerp(sample(tmp,motions.Strike,j,7),foldArm)
   const k=name.endsWith('.L')?1:-1
   let x=0,y=0,z=0
   switch(name.split('.')[0]){
    case 'Root':
     x=free*(.086*load-.11*open+.14*guard-.18*transfer)+.14*close-.27*hit-.16*coil
     y=free*(.16*steer)+.41*fall-.22*coil
     z=free*(.39*lean+.021*sway)+.26*hit+.7*fall-.13*coil;break
    case 'Chest':x=free*(.036*breath-.065*load)+.17*hit-.11*coil;y=-.26*coil;break
    case 'Neck':x=-.11*load+.13*hit+.15*coil;y=.12*steer-.24*coil;break
    case 'Skull':x=.037*lag+.17*hit;y=.09*steer-.13*coil;z=-.16*lean;break
    case 'Shoulder':
     x=free*(.13*load-.42*guard+.08*k*lag)+.19*hit+(k<0?.61:-.34)*coil
     z=k*(free*(.16*open-.1*close+.13*release)+.24*hit+.13*coil);break
    case 'Elbow':x=-.27*guard-(k<0?.6:.12)*coil+.12*hit;break
    case 'Gauntlet':y=.11*k*release-.14*coil;break
    case 'Hip':x=.13*load+.13*k*lag-.23*guard-.22*k*coil+.17*transfer+.17*k*hit;break
    case 'Knee':x=.22*guard+.16*close+.24*transfer+.23*hit+.27*coil;break
    case 'Ankle':x=.09*k*lag-.14*guard-.17*coil+.27*fall;break
    case 'WingBase':y=k*free*(.15*close+.12*bank);z=k*(.22*open+.13*coil)-.12*drag;break
    case 'WingFold':z=k*(.09*lag-.18*close+.19*release)+.1*lean;break
    case 'WingTip':z=k*(-.1*load+.13*hit);break
    case 'Tail':y=-drag*(.117-.006*(j-22))+.04*hit*Math.sin(j);x=.025*lag+.023*coil;break
   }
   if(foldArm)x+=j===13?.61*foldArm:j===14?-.6*foldArm:0
   q.multiply(adjust.setFromEuler(e.set(x,y,z,'YXZ')))
   if(keep)q.slerp(capture.q[j],keep)
   local[j].copy(q)
   p.copy(delta[j])
   if(parent>=0){p.applyQuaternion(rot[parent]).add(joint[parent]);q.premultiply(rot[parent])}
   else {p.y+=free*(.021*breath-.044*coil+.11*open+.14*transfer)-.096*fall
    if(keep)p.y=M.lerp(p.y,capture.height,keep)
   }
  }
  for(let i=0;i<bind.length;i++){
   const m=matrix.compose(joint[i],rot[i],one).elements
   for(let y=0;y<3;y++)for(let x=0;x<4;x++)palette[i*12+y*4+x]=m[x*4+y]
  }
  rig.sample(frames,0,1);rig.draw(null,clip)
  for(const t of tracks)t.geometry.boundingSphere=null

  if(!capture)tucked=u==null
  if(root.slot70&&tucked)tuck70(root,tracks)
  // Frozen Engraving 1064 = Fist.R, Armor 5926 = Cuff.R, after deformation.
  tip.fromBufferAttribute(tracks[1].pos,1064)
  origin.fromBufferAttribute(tracks[0].pos,5926)
  energy=M.clamp(.1*rate+.63*charge+release+.88*drive+.18*open+.42*coil,0,1)*(1-M.clamp(hit+transfer+close,0,1))
  fx.draw(origin,tip,energy,1,drive)
  return s.enter
 }
 return {pose,step,reset,fade:fx.fade,dispose:fx.dispose,origin:()=>root.localToWorld(tip.clone()),tip:()=>tip.clone(),contact:(goal,t)=>meet(root,goal,tip,t),get energy(){return energy}}
}
function boostLights(root){
 const hub=new T.Group(),geo=new T.SphereGeometry(1,12,8)
 root.add(hub)
 const lights=[0xff2710,0xff6417,0xfff6de].map(color=>{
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
   m.material.opacity=m.userData.power=power*[ .62,boost*.71+drive*.23,.83][i]
  }
 }}
}
