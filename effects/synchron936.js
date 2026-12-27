import {decodeBuffer} from './decode-buffer.mjs'
import * as T from 'three'
import {skin909} from './skin909.js'
import {rhythm} from './rhythm928.js'
import {meet} from './overtone928.js'
const V=(...p)=>new T.Vector3(...p),Q=()=>new T.Quaternion(),M=T.MathUtils
export async function load936(code){
 const r=await fetch('/sync936-'+code+'.json',{signal:AbortSignal.timeout(6000)})
 if(!r.ok)throw Error('synchron')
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
export function synchron936(root,tracks){
 const {code,parents,bind,skin,marks,names}=root.actor,jet=code===9742784
 const timing=rhythm(jet),fx=driveLights(root,jet)
 const width=12*bind.length,rig=skin909(tracks,skin,width),palette=new Float32Array(width),frames=[palette]
 const joint=bind.map(()=>V()),rot=bind.map(Q),delta=bind.map((p,i)=>V(...p).sub(parents[i]<0?V():V(...bind[parents[i]])))
 const ids=Object.fromEntries(names.map((n,i)=>[n,i]))
 const e=new T.Euler(),matrix=new T.Matrix4(),one=V(1,1,1)
 const point=name=>{const [i,x,y,z]=marks[name];return V(x,y,z).applyQuaternion(rot[i]).add(joint[i])}
 const axis=V(0,-.148,1).normalize(),tip=V(),origin=V(),aft=V()
 let spin=0,capture=null,energy=0,bank=0
 function reset(slot=0){
  timing.reset(slot+.53);capture=null;energy=bank=0;spin=slot*1.87
  if(root.tuner936)root.tuner936.rebound=0
  fx.hide()
 }
 function step(dt,input,cmd){
  timing.step(dt,input,cmd)
  spin=(spin+dt*(2.1+2.2*M.smoothstep(input.speed,20,225)))%(2*Math.PI)
  bank=M.damp(bank,input.tight||0,6,dt)
 }
 function bone(name,x=0,y=0,z=0){
  const i=ids[name],parent=parents[i],p=joint[i],q=rot[i]
  p.copy(delta[i]);q.setFromEuler(e.set(x,y,z,'YXZ'))
  if(name==='Rotor')q.setFromAxisAngle(axis,spin)
  if(parent>=0){p.applyQuaternion(rot[parent]).add(joint[parent]);q.premultiply(rot[parent])}
 }
 function pose(u,clip){
  const enter=clip==='Summon'?M.clamp(u/.635,0,1):u
  const s=timing.read(enter,clip,root.guard)
  const {rate,load,steer,lean,drag,breath,sway,lag,coil,snap,open,close,fall,transfer,guard,phase}=s
  const hit=s.recoil+fall+(clip==='Attack'?root.tuner936.rebound||0:0)+s.deny*.55
  const drive=s.strike*(1-.83*hit),charge=s.charge,release=s.release
  const spool=drive+.53*coil+.52*open,roll=(jet?.53:.39)*lean+.038*lag+.31*hit+.6*fall
  const pitch=jet?-.05-.1*rate+.065*load-.37*coil-.099*drive-.37*hit+.19*guard+.24*close-.21*transfer:
    .18+.51*rate+.104*load-.29*coil+.52*drive-.34*hit+.19*guard-.13*charge-.2*open-.32*transfer
  bone('Root',pitch,.12*steer-.18*coil+.15*drive+.36*fall,roll-.14*coil+.11*drive)
  joint[0].y+=.024*breath+.03*rate+.095*open+.17*transfer-.065*fall+.05*charge-(jet?.073:.018)*coil
  if(jet){
   bone('Intake',-.014*load,.019*steer)
   bone('Rotor')
   bone('Exhaust',.049*lag-.061*load-.09*coil,-.105*drag,.027*breath)
  }else{
   bone('Thorax',-.065*load-.155*coil+.13*drive-.16*charge-.1*hit+.13*release,.13*steer+.05*sway,-.058*drag)
   bone('Helm',-.48*pitch+.012*breath+.09*coil-.81*drive+.15*hit+.13*charge,.2*steer+.046*sway,-.48*roll)
   bone('Core')
  }
  for(const k of [1,-1]){
   const side=k>0?'.L':'.R',beat=Math.sin(phase-.41*k),stride=k*.12*beat
   const fold=(jet?.59:.33)*rate+.26*load+.62*drive+.23*open+.37*transfer
   bone('Hip'+side,fold+stride-.35*coil-.43*hit-.27*guard,.083*k*lean,k*(.067*breath+.16*hit+.14*coil))
   bone('Shin'+side,.33*fold+.21*coil-.12*load+.18*hit+.3*guard)
   bone('Foot'+side,-.13*fold+.14*lag+.22*drive+.32*fall,-.065*drag)
   bone('Arm'+side,.21*rate+.18*load-.47*coil+.46*drive-.38*guard-.45*charge+.12*hit+.07*k*sway,
    .06*k-.14*lean,k*(.04*breath+.35*coil+.25*hit+.22*open+.38*release+.09*rate-.14*transfer))
   bone('Forearm'+side,-.18*rate-.35*coil-.34*guard-.31*charge+.28*drive+.17*hit,-k*(.28*guard+.23*charge),.05*lag)
   bone((jet?'Fist':'Claw')+side,.1*breath-.17*coil+.26*drive+.34*fall,k*.17*release)
   if(jet)bone('Fin'+side,-.15*load+.25*coil+.18*k*steer,k*(-.21*rate-.29*drive),k*(.1*beat+.17*open-.22*hit)+.19*steer)
   else{
    const flap=.24*Math.cos(phase)+.56*open+.42*coil-.29*drive+.33*charge-.24*release
    const foldWing=.16*rate+.21*drive+.31*transfer+.26*guard+.13*bank+.28*fall
    bone('Yoke'+side,.08*load+.2*hit,k*(foldWing-.19*coil),k*(.12+.48*flap-.27*close)+.17*steer)
    bone('Wing'+side,.07*lag+.16*drive,k*(foldWing*.43+.055*beat),k*(.12+.19*Math.cos(phase-.56)+.18*coil-.26*hit-.13*drive)+.09*lean)
    bone('Blade'+side,.1*sway-.15*hit,k*(.14*lag+.18*transfer),k*(-.23+.21*Math.cos(phase-1.08)-.13*drive-.2*close-.1*bank))
   }
  }
  if(!jet)for(let j=0;j<7;j++){
   const t=phase-j*.55
   bone('Tail.'+j,(j===0?-.91*pitch:0)+.043*Math.sin(t)+.028+.086*hit*(1-j/7)-.065*coil,
    .103*Math.sin(t-.78)-.14*drag*(1-j*.1)+.055*drive*Math.cos(j*.43),j===0?-.42*roll:0)
  }
  if(clip==='Death'||clip==='Material'||clip==='Hit')capture??=palette.slice()
  else capture=null
  for(let i=0;i<bind.length;i++){
   const m=matrix.compose(joint[i],rot[i],one).elements
   for(let y=0;y<3;y++)for(let x=0;x<4;x++)palette[i*12+y*4+x]=m[x*4+y]
  }
  if(capture){
   const w=M.smoothstep(u,0,clip==='Material'?.24:.135)
   for(let i=0;i<width;i++)palette[i]=M.lerp(capture[i],palette[i],w)
  }
  rig.sample(frames,0,1);rig.draw(null,clip)
  for(const t of tracks)t.geometry.boundingSphere=null
  // Leading surface of the nose cone or helmet on the frozen Shell mesh.
  tip.fromBufferAttribute(tracks.at(-1).pos,jet?1251:3640)
  origin.copy(point(jet?'Exhaust':'Core'))
  if(jet)aft.copy(origin).sub(point('Upstream')).normalize()
  energy=jet?(.19+.32*rate+.13*load+.65*spool):(.1+.51*charge+.82*release+.56*spool)
  energy=M.clamp(energy,0,1)*(1-M.clamp(hit+transfer+close,0,1))
  fx.draw(origin,aft,energy,spin,tip,drive)
  return s.enter
 }
 return {pose,step,reset,fade:fx.fade,dispose:fx.dispose,origin:()=>root.localToWorld(origin.clone()),tip:()=>tip.clone(),contact:(goal,t)=>meet(root,goal,tip,t),get energy(){return energy}}
}
function driveLights(root,jet){
 const hub=new T.Group(),geo=new T.SphereGeometry(1,12,8),up=V(0,0,1)
 root.add(hub)
 function glow(color){
  const m=new T.Mesh(geo,new T.MeshBasicMaterial({color,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
  hub.add(m);return m
 }
 const outer=glow(jet?0x248cff:0x993eff),inner=glow(jet?0x94fcff:0xffaaff),flash=glow(0xdbfaff)
 function fade(amount){
  for(const o of hub.children)o.material.opacity=amount*(o.userData.brightness||0)
 }
 return {fade,hide(){hub.visible=false},dispose(){geo.dispose();for(const m of hub.children)m.material.dispose();hub.removeFromParent()},
 draw(p,dir,power,t,tip,drive){
  hub.visible=power>.01&&root.visible&&root.actor.sync936&&!root.mute936
  if(!hub.visible)return
  const size=jet?.12+.05*power:.071+.061*power
  for(const m of [outer,inner]){
   const f=m===outer?1:.54,len=jet?(.082+power*(.41+.04*Math.sin(t*8)))*f:size*f
   m.position.copy(p)
   if(jet){m.position.addScaledVector(dir,len*.81);m.quaternion.setFromUnitVectors(up,dir)}
   m.scale.set(size*f,size*f,len)
   m.userData.brightness=m.material.opacity=power*(m===outer?.58:.93)
  }
  flash.position.copy(tip);flash.scale.setScalar(.024+.091*drive);flash.userData.brightness=flash.material.opacity=drive*.64
 }}
}
