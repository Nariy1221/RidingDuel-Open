import * as T from 'three'

// Follow the live meshes. The scene, ring axes and material scales stay untouched.
export function passCamera(cam,shot,root,actors,side,travel,radius,curve,dt){
 const center=new T.Vector3()
 for(const actor of actors)center.add(actor.root.position)
 center.multiplyScalar(1/actors.length)
 if(shot.layout){
  const {middle,axisHeight}=shot.layout
  center.lerp(new T.Vector3(curve(-middle),axisHeight,-middle),.48+.52*travel)
 }
 const target=center.clone().add(root.position)
 const up=new T.Vector3(0,1,0),point=new T.Vector3(),delta=new T.Matrix4()
 const fov=46-4*travel,sy=Math.tan(fov*Math.PI/360),sx=sy*cam.aspect
 const lateral=Math.max(3,7.5-side*(target.x-curve(center.z)))
 const estimate=Math.max(...actors.map(o=>o.size.clone().multiply(o.root.scale).length()))
 const angle=Math.min(1.08,Math.atan2(lateral,Math.max(radius*1.4,estimate*.83)))+.08*(travel-.5)
 const back=new T.Vector3(side*Math.sin(angle),-.10+.09*travel,-Math.cos(angle)).normalize()
 const right=new T.Vector3().crossVectors(up,back).normalize()
 const vertical=new T.Vector3().crossVectors(back,right)
 let distance=Math.max(2,radius/(sy*.86))
 // Keep the center plane in frame even when the material is still approaching.
 if(shot.layout){
  const {middle,axisHeight}=shot.layout
  for(let i=0;i<16;i++){
   const a=i*Math.PI/8
   point.set(curve(-middle)+radius*Math.cos(a),axisHeight+radius*Math.sin(a),-middle).sub(center)
   distance=Math.max(distance,point.dot(back)+Math.max(Math.abs(point.dot(right))/(sx*.9),Math.abs(point.dot(vertical))/(sy*.88)))
  }
 }
 root.updateWorldMatrix(true,true)
 for(const actor of actors)for(const mesh of actor.root.children[0].children){
  delta.copy(mesh.matrixWorld)
  const pos=mesh.geometry.attributes.position
  for(let i=0;i<pos.count;i++){
   point.fromBufferAttribute(pos,i).applyMatrix4(delta).sub(target)
   const reach=point.dot(back)+Math.max(Math.abs(point.dot(right))/(sx*.89),Math.abs(point.dot(vertical))/(sy*.76))
   distance=Math.max(distance,reach)
  }
 }
 // Move out immediately for a spreading wing, ease in after it folds.
 distance=Math.max(distance,T.MathUtils.lerp(shot.distance??distance,distance,1-Math.exp(-4*dt)))
 shot.distance=distance
 cam.position.copy(target).addScaledVector(back,distance)
 cam.lookAt(target)
 cam.fov=fov
 cam.updateProjectionMatrix()
 cam.updateMatrixWorld()
}
