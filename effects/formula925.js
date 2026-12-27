import {decodeBuffer} from './decode-buffer.mjs'
import * as T from 'three'
import {gearbox} from './gear925.js'
const M=T.MathUtils,S=(a,b,u)=>M.smoothstep(u,a,b)
export async function load925(){
 const r=await fetch('/formula925.json',{signal:AbortSignal.timeout(6000)})
 if(!r.ok)throw Error('925')
 const d=await r.json(),loader=new T.TextureLoader()
 d.images=await Promise.all(d.images.map(async src=>{
  const m=await loader.loadAsync(src)
  m.flipY=false;m.colorSpace=T.SRGBColorSpace;m.generateMipmaps=false;m.minFilter=T.LinearFilter
  return m
 }))
 d.rigid=d.parts.map(p=>new Float32Array(decodeBuffer(p.pop())))
 d.clips={idle:[null],enter:{length:11}}
 return d
}
export function formula925(root,tracks){
 const {bind,parents,rigid,vents}=root.actor,gear=gearbox()
 const mats=bind.map(()=>new T.Matrix4()),unit=new T.Vector3(1,1,1)
 const axis=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),32*Math.PI/180),inv=axis.clone().invert()
 const q=new T.Quaternion(),e=new T.Euler(),p=new T.Vector3(),tmp=new T.Vector3()
 const tint=new T.MeshBasicMaterial({color:0x66efff,transparent:true,depthWrite:false,blending:T.AdditiveBlending})
 const cone=new T.ConeGeometry(.023,1,10).translate(0,.5,0).rotateX(-Math.PI/2)
 const jets=vents.map(v=>{
  const m=new T.Mesh(cone,tint);root.add(m);return {m,v:new T.Vector3(...v)}
 })
 const end=new T.Vector3()
 for(const t of tracks){
  t.norm=new T.BufferAttribute(new Float32Array(t.pos.array.length),3).setUsage(T.DynamicDrawUsage)
  t.geometry.setAttribute('normal',t.norm)
 }
 let capture,back=0,front=0
 function reset(i){
  gear.reset(i);capture=null;back=front=0
  for(const {m} of jets)m.visible=false
 }
 function step(dt,input,cue){
  gear.step(dt,input,cue)
  const advance=Math.max(0,input.speed)/3.6*dt/Math.max(1,root.scale.x)
  front=(front+advance/.111)%(Math.PI*2)
  back=(back+advance/.122)%(Math.PI*2)
 }
 function turn(i,x=0,y=0,z=0,local=false){
  const parent=parents[i]
  p.fromArray(bind[i])
  if(parent>=0)p.sub(tmp.fromArray(bind[parent]))
  q.setFromEuler(e.set(x,y,z,'ZXY'))
  if(local)q.premultiply(axis).multiply(inv)
  mats[i].compose(p,q,unit)
  if(parent>=0)mats[i].premultiply(mats[parent])
 }
 function pose(u,clip){
  const death=clip==='Death',material=clip==='Material'
  const progress=clip==='Summon'?S(0,11/30+16/30,u):u
  const {rate,steer,lag,bank,load,spring,summon,coil,drive,hit,wreck,recoil,transfer,brace,quick,pulseDraw,focus,flare,spin,phase}=gear.read(progress,clip,root.guard)
  const loss=hit+wreck,burst=drive+transfer
  const ride=M.clamp(.87*rate+.92*burst+.31*quick+.37*loss+.27*pulseDraw+.52*(1-summon),0,1)
  const pitch=-.39*rate+.11*load-.36*burst+.12*coil-.18*recoil-.5*loss-.18*quick-.22*pulseDraw+.08*focus-.12*brace-.36*(1-summon)
  const lean=.32*bank-.21*loss-.93*wreck+.09*pulseDraw+.12*coil-.16*transfer
  turn(0)
  turn(1,.04*load-.15*loss,.085*lag+.17*coil-.27*loss,lean)
  turn(2,pitch,.045*steer-.13*coil,.07*(bank-lag))
  turn(3,-pitch*.28+.1*spring-.12*loss,.22*steer,-.19*bank)
  for(const [i,s] of [[4,1],[13,-1]]){
   const reach=M.clamp(.26*rate+.33*burst+.47*loss+.62*quick+.23*brace+.18*s*bank+.98*pulseDraw*(s===1?1:.25)+.26*spring+.37*focus,0,1)
   turn(i,-reach*(s===1?1.01:.56)+.1*coil,s*.35*reach,s*.66*reach,true)
   turn(i+1,-.21*reach-.13*coil,0,0,true)
   turn(i+2,0,-s*.24*(brace+focus+pulseDraw),0,true)
   turn(i+3,.52*ride-.29*coil-.19*brace+.12*s*lag,0,s*(.36*ride+.1*loss))
   turn(i+4,.44*ride+.47*coil+.39*brace+.23*spring+.14*recoil)
   turn(i+5,.31*ride-.18*coil-.2*brace-.14*spring)
   const tangent=Math.tan(-.245*steer)
   turn(i+6,0,Math.atan(.596*tangent/(.596-s*.23*tangent)),0,true)
   turn(i+7,front)
   turn(i+8,back)
  }
  if(death||material)capture??=tracks.map(t=>t.pos.array.slice())
  else capture=null
  const blend=death?S(0,.21,u):material?S(0,.35,u):1
  let floor=Infinity
  for(const [i,t] of tracks.entries()){
   const a=rigid[i],xyz=t.pos.array,n=t.norm.array
   for(let j=0,k=0;j<xyz.length;j+=3,k+=7){
    const m=mats[a[k+6]].elements
    for(let b=0;b<3;b++){
     xyz[j+b]=m[b]*a[k]+m[4+b]*a[k+1]+m[8+b]*a[k+2]+m[12+b]
     n[j+b]=m[b]*a[k+3]+m[4+b]*a[k+4]+m[8+b]*a[k+5]
    }
    floor=Math.min(floor,xyz[j+1])
   }
   t.norm.needsUpdate=t.pos.needsUpdate=true
   t.geometry.boundingSphere=null
  }
  const lift=Math.max(0,.16*rate+.11*ride+.022*spin*rate+.15*quick+.18*pulseDraw+.17*recoil-.1*spring-.11*coil-.17*wreck)-floor
  for(const [i,t] of tracks.entries()){
   const xyz=t.pos.array
   for(let j=1;j<xyz.length;j+=3)xyz[j]+=lift
   if(capture)for(let j=0;j<xyz.length;j++)xyz[j]=M.lerp(capture[i][j],xyz[j],blend)
  }
  end.set(0,-.20624,.38289).applyMatrix4(mats[2]);end.y+=lift
  tint.color.setHex(pulseDraw>0?0xffdb58:0x70efff)
  tint.opacity=Math.min(.9,.42*rate+.8*flare)
  for(const {m,v} of jets){
   m.visible=!death&&!material&&tint.opacity>.02
   m.position.copy(v).applyMatrix4(mats[2]);m.position.y+=lift
   m.quaternion.setFromRotationMatrix(mats[2]).multiply(axis)
   m.scale.set(1+flare,1+flare,(.24*rate+.54*flare)*(1+.08*Math.sin(phase*9)))
  }
  return summon
 }
 function contact(goal,t){
  const w=S(-.39,-.01,t)*(1-S(.025,.41,t))
  if(!w)return
  const reserve=1-S(-.22,0,t)+S(.055,.32,t)
  const a=M.clamp(Math.atan2(end.y,end.z)-Math.asin(M.clamp((goal.y-.16)/root.scale.x/end.length(),0,1)),-.18,.64)
  root.rotateX(w*a)
  const pt=end.clone();pt.z+=.53*reserve
  root.position.lerp(goal.clone().sub(pt.multiplyScalar(root.scale.x).applyQuaternion(root.quaternion)),w)
  root.clearRoad(.02)
 }
 function dispose(){cone.dispose();tint.dispose()}
 return {reset,step,pose,contact,dispose,tip:()=>end.clone()}
}
