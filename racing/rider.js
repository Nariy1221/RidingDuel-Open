import {drawVisible,drawCue} from './beats.mjs'
import * as T from 'three'

// Coordinates are in metres, forward is -Z. Use the same chassis for both seats.
export function rider(index){
 const root=new T.Group(),wheels=[],accent=index?0xff662e:0x14caff,light=index?0xffc084:0x96ffff
 const dark=0x121829,steel=0x354159
 function part(parent,geo,x,y,z,color,lit=false){
  const mat=lit?new T.MeshBasicMaterial({color}):new T.MeshStandardMaterial({color,metalness:.34,roughness:.54})
  const obj=new T.Mesh(geo,mat)
  obj.position.set(x,y,z);parent.add(obj);return obj
 }
 function shell(parent,x,y,z,w,h,d,color,tilt=0,lit=false){
  const m=part(parent,new T.IcosahedronGeometry(1,1),x,y,z,color,lit)
  m.scale.set(w,h,d);m.rotation.x=tilt;return m
 }
 function rod(parent,a,b,r,color){
  const v=new T.Vector3(...a),end=new T.Vector3(...b),mid=v.clone().lerp(end,.5)
  const m=part(parent,new T.CylinderGeometry(r,r*.84,v.distanceTo(end),8),...mid.toArray(),color)
  m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),end.sub(v).normalize())
 }
 for(const z of [-.92,.92]){
  const hub=new T.Group();root.add(hub);hub.position.set(0,.425,z);wheels.push(hub)
  part(hub,new T.TorusGeometry(.315,.113,10,36),0,0,0,dark).rotation.y=Math.PI/2
  for(const s of [-1,1]){
   part(hub,new T.TorusGeometry(.28,.022,6,32),s*.107,0,0,light,true).rotation.y=Math.PI/2
   rod(root,[s*.14,.425,z],[s*.18,.72,z*.32],.047,steel)
  }
  for(let j=0;j<5;j++){
   const t=j*Math.PI*2/5
   rod(hub,[0,0,0],[0,.31*Math.cos(t),.31*Math.sin(t)],.045,steel)
  }
 }
 shell(root,0,.56,0,.33,.33,.74,steel)
 shell(root,0,.88,-.52,.38,.33,.66,accent,.22)
 shell(root,0,.91,.5,.34,.15,.54,dark,.18)
 shell(root,0,1.08,-.78,.27,.26,.35,0x182944,.55)
 for(const s of [-1,1]){
  shell(root,s*.265,.84,.36,.13,.155,.76,accent,-.23)
  shell(root,s*.21,1.012,.96,.155,.046,.17,light,-.2,true)
  rod(root,[s*.23,.91,.22],[s*.29,.67,-.16],.105,dark)
  rod(root,[s*.29,.67,-.16],[s*.28,.46,.26],.09,steel)
  shell(root,s*.29,.45,.23,.1,.075,.2,dark)
  rod(root,[s*.21,1.32,-.23],[s*.37,1.09,-.08],.087,accent)
  rod(root,[s*.37,1.09,-.08],[s*.33,1.035,-.51],.079,dark)
 }
 const torso=new T.Group();root.add(torso);torso.position.set(0,.95,.22)
 shell(torso,0,.19,-.21,.245,.39,.21,dark,-.84)
 shell(torso,0,.35,-.34,.294,.18,.2,accent,-.75)
 shell(torso,0,.31,-.15,.155,.061,.08,light,0,true)
 shell(torso,0,.57,-.46,.196,.223,.222,steel)
 shell(torso,0,.56,-.5,.204,.076,.224,light,0,true)
 shell(torso,0,.67,-.46,.19,.132,.22,accent)
 root.step=(dt,v,frame,release,spin=0,control)=>{
  if(control?.draw!=null&&!control.cast&&frame>=drawCue(index)&&drawVisible(index,frame,release))control.onDraw?.(frame)
  for(const wheel of wheels)wheel.rotation.x-=dt*(v+spin)/.425
  torso.rotation.x=(root.recoil?.back||0)*.3
  torso.rotation.z=(root.recoil?.bend||0)*.35+Math.sin(Math.min(1,frame/150)*Math.PI)*.12
 }
 return root
}
