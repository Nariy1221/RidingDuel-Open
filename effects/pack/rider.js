import {deform,refreshNormals} from '../../racing/deform.js'
import {riderArt,active858,buildWorkshop} from '../../racing/art-style.js'
import {drawVisible,drawCue} from '../../racing/beats.mjs'
import * as T from 'three'
import {recoilRig} from '../recoil.js'
import {drivingRig} from './driving.js'
import driving from './driving.json'
import assets from './riders.json'
export function rider(index){
 const {parts,tex,anim,card}=assets[index],root=new T.Group(),body=new T.Group(),wheels=[],skin=[]
 body.rotation.y=Math.PI;body.scale.setScalar(.137);root.add(body)
 const materials={}
 for(const [k,url] of Object.entries(tex)){
  const map=new T.TextureLoader().load(url);map.flipY=false;map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping
  materials[k]=new T.MeshBasicMaterial({map,side:T.DoubleSide,alphaTest:.22})
 }
 for(const [kind,k,x,uv,idx,weights,wheel] of parts){
  const g=new T.BufferGeometry(),pos=new T.Float32BufferAttribute(x,3)
  g.setAttribute('position',pos);g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals()
  const obj=new T.Mesh(g,materials[k]);obj.frustumCulled=false;body.add(obj)
  if(wheel){obj.position.set(...wheel);wheels.push(obj)}
  if(kind)skin.push({kind,obj,pos,x,weights})
 }
 riderArt(body,index)
 const refresh=index?buildWorkshop(T,root,index):null
 const old=body.children.slice(0,parts.length).map(o=>o.geometry),fineSkin=[]
 const fine=index?null:window.riderMesh?.map(([kind,k,x,u,idx,weights,hub,n,c],i)=>{
  const g=new T.BufferGeometry(),pos=new T.Float32BufferAttribute(x,3),obj=body.children[i]
  g.setAttribute('position',pos);g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setIndex(idx)
  if(n)g.setAttribute('normal',new T.Float32BufferAttribute(n,3))
  g.setAttribute('pilotTint',new T.Float32BufferAttribute(c?c.map((v,i)=>i%4===3?v*2:v):new Float32Array(pos.count*4),4))
  if(kind)fineSkin.push({kind,obj,pos,x,weights,bindNormal:n})
  return g
 })
 let last858
 const rig=recoilRig(index),drive=driving[index]&&drivingRig(driving[index],anim,rig)
 let prev=-1,held=false,wasHit=false
 root.step=(dt,v,frame,release=false,spin=0,control)=>{
  for(const wheel of wheels)wheel.rotation.x+=dt*(v+(index||wheel.position.z<0?spin:0))/(index?1.37:body.scale.x<.13?.41:.46)
  const motion=drive&&control&&drive(dt,v,control,root.recoil)
  if(motion){frame=motion.frame;release=motion.release}
  if(control?.draw!=null&&!control.cast&&frame>=drawCue(index)&&drawVisible(index,frame,release))control.onDraw?.(frame)
  const recoil=frame===0?root.recoil:null
  const now=active858()
  if(last858!==now){
   if(fine)(now?fine:old).forEach((g,i)=>body.children[i].geometry=g)
   last858=now;prev=-1
  }
  if(!motion&&prev===frame&&held===release&&!recoil&&!wasHit)return
  held=release;wasHit=!!recoil
  const pose=motion?.pose??rig(anim[frame],recoil)
  prev=frame
  for(const {kind,obj,pos,x,weights,bindNormal} of (fine&&now?fineSkin:skin)){
   if(kind===2){obj.visible=drawVisible(index,frame,release);if(!obj.visible)continue}
   const mats=kind===1?pose:card[frame],p=pos.array
   deform(mats,p,x,weights,bindNormal,bindNormal&&kind===1?obj.geometry.attributes.normal:null)
   pos.needsUpdate=true
   if(index&&now&&kind===1&&obj.geometry.attributes.position===pos)refreshNormals(obj.geometry)
  }
  refresh?.()
 }
 return root
}
