import * as T from 'three'

// Distance is in race metres. Only the flat scrolling courses stretch Z.
// Keep the rigid crossbar and checkerboard separate from the flexible approach.
export function sprintGate(scene,cube,part){
 const arch=new T.Group(),frame=new T.Group()
 scene.add(arch)
 arch.add(frame)
 for(const side of [-1,1])part(frame,side*8,3.4,0,.26,6.8,.3,0x8bfcff,true)
 for(let i=0;i<32;i++)for(let j=0;j<2;j++)
  part(frame,-7.75+.5*i,.064,j*.5,.5,.03,.5,(i+j)%2?0xffffff:0x141a34,true)
 part(frame,0,6.6,0,16,.27,.4,0x85f5ff,true)
 const pieces=frame.children.slice()
 frame.clear()
 for(const material of new Set(pieces.map(p=>p.material))){
  const batch=pieces.filter(p=>p.material===material)
  const mesh=new T.InstancedMesh(cube,material,batch.length)
  batch.forEach((p,i)=>{p.updateMatrix();mesh.setMatrixAt(i,p.matrix)})
  frame.add(mesh)
 }
 const lines=new T.InstancedMesh(cube,new T.MeshBasicMaterial({color:0xffb550}),28)
 lines.instanceMatrix.setUsage(T.DynamicDrawUsage)
 lines.frustumCulled=false
 arch.add(lines)
 const pose=new T.Matrix4(),box=new T.Matrix4(),size=new T.Vector3(.45,.05,1.8)
 frame.matrixAutoUpdate=false
 function place(distance,scale,curve,district,wii,world,meters){
  const native=wii?.enabled
  const z=distance*(native||world?1:scale)
  arch.visible=z<18&&z>-(native?390:650)
  if(!arch.visible)return
  function sample(at){
   if(native){
    pose.copy(wii.surface(at))
    return wii.widthAt(meters-at)+1.05
   }
   if(world){
    world.gatePose(at,pose)
    return 8
   }
   // The district vertex shader widens both shoulders by 4.25. All
   // vertices in a cross-section share one Z and one lateral translation.
   pose.makeTranslation(curve(at),0,at)
   return district?12.15:8
  }
  const half=sample(z)
  frame.matrix.copy(pose).scale(size.set(half/8,1,1))
  frame.matrixWorldNeedsUpdate=true
  size.set(.45,.05,1.8)
  for(let i=0;i<14;i++){
   const at=z-3+i*3
   const edge=sample(at)-.3
   if(!native&&!world)pose.multiply(box.makeRotationY(Math.atan2(curve(at+1)-curve(at-1),2)))
   for(let j=0;j<2;j++){
    box.makeTranslation(j?edge:-edge,.09,0).scale(size).premultiply(pose)
    lines.setMatrixAt(2*i+j,box)
   }
  }
  lines.instanceMatrix.needsUpdate=true
 }
 return {arch,place}
}
