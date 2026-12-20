import * as T from 'three'
const V=(...a)=>new T.Vector3(...a)

export function shards(parent,points){
 const mid=new T.Box3().setFromPoints(points).getCenter(V())
 const geo=new T.OctahedronGeometry(1),mat=new T.MeshBasicMaterial({color:0x86eeff,transparent:true,depthWrite:false,blending:T.AdditiveBlending})
 const chips=new T.InstancedMesh(geo,mat,points.length),tmp=new T.Object3D()
 chips.frustumCulled=false;chips.visible=false;parent.add(chips)
 const random=i=>Math.abs(Math.sin(i*78.233)*4783.3)%1
 points.forEach((p,i)=>chips.setColorAt(i,new T.Color().setHSL(.49+random(i)*.18,.9,.52+random(i+9)*.35)))
 const emit=(f,hit)=>{
  chips.visible=f>0&&f<1||hit>0&&hit<1
  if(!chips.visible)return
  chips.name=hit?'impact-sparks':'break-fragments'
  chips.count=hit?32:points.length
  mat.color.set(hit?0xffc275:0x97edff)
  for(let i=0;i<chips.count;i++){
   const p=points[i],r=random(i+12),ang=i*2.4
   const t=hit||T.MathUtils.clamp((f-.34*p.y-.34*r)*2.2,0,1)
   const scale=(hit?.013:.009)*(.5+r)*Math.sin(t*Math.PI)**.65
   tmp.position.copy(p)
   if(hit)tmp.position.set(mid.x+.32*t*Math.cos(ang),mid.y+.32*t*Math.sin(ang)-.16*t*t,mid.z+.12+.21*t*r)
   else tmp.position.add(V(.18*t*Math.cos(ang),t*(.12+.45*r),.19*t*Math.sin(ang)))
   tmp.rotation.set(i+t*6,t*9,hit?ang:i+t*7)
   tmp.scale.set(scale*(hit?4:1),scale*(hit?.34:1.9),scale*.48);tmp.updateMatrix();chips.setMatrixAt(i,tmp.matrix)
  }
  chips.instanceMatrix.needsUpdate=true
 }
 emit.dispose=()=>{chips.dispose();geo.dispose();mat.dispose();chips.removeFromParent()}
 return emit
}
