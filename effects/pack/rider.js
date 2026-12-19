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
  g.setAttribute('position',pos);g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx)
  const obj=new T.Mesh(g,materials[k]);obj.frustumCulled=false;body.add(obj)
  if(wheel){obj.position.set(...wheel);wheels.push(obj)}
  if(kind)skin.push({kind,obj,pos,x,weights})
 }
 const rig=recoilRig(index),drive=driving[index]&&drivingRig(driving[index],anim,rig)
 let prev=-1,held=false,wasHit=false
 root.step=(dt,v,frame,release=false,spin=0,control)=>{
  for(const wheel of wheels)wheel.rotation.x+=dt*(v+(index||wheel.position.z<0?spin:0))/(index?1.37:.46)
  const motion=drive&&control&&drive(dt,v,control,root.recoil)
  if(motion){frame=motion.frame;release=motion.release}
  if(control?.draw!=null&&!control.cast&&frame>=drawCue(index)&&drawVisible(index,frame,release))control.onDraw?.(frame)
  const recoil=frame===0?root.recoil:null
  if(!motion&&prev===frame&&held===release&&!recoil&&!wasHit)return
  held=release;wasHit=!!recoil
  const pose=motion?.pose??rig(anim[frame],recoil)
  prev=frame
  for(const {kind,obj,pos,x,weights} of skin){
   if(kind===2){obj.visible=drawVisible(index,frame,release);if(!obj.visible)continue}
   const mats=kind===1?pose:card[frame],p=pos.array
   for(let j=0,i=0;j<weights.length;j++,i+=3){
    const w=weights[j];p[i]=p[i+1]=p[i+2]=0
    for(let h=0;h<w.length;h+=2){
     const m=mats[w[h]]
     for(let r=0;r<3;r++){const a=m[r];const v=a[0]*x[i]+a[1]*x[i+1]+a[2]*x[i+2]+a[3]
      p[i+r]+=w[h+1]*v}
    }
   }
   pos.needsUpdate=true
  }
 }
 return root
}
