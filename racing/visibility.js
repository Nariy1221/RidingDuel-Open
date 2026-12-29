import {courseWindow} from './course-window.js'
import * as T from 'three'
// Pack only visible map instances, keeping the route generator's source arrays untouched.
export function visibility(){
 const memory=new WeakMap(),matrix=new T.Matrix4(),clip=new T.Matrix4(),frustum=new T.Frustum(),sphere=new T.Sphere(),swap=[]
 const view=new T.Matrix4(),box=new T.Box3()
 function blocksPass(geometry,camera,depth){
  if(!geometry.boundingBox)geometry.computeBoundingBox()
  // A long road slab can span the whole view-space depth range even
  // when it lies below the shot. Reject low scenery before projection.
  box.copy(geometry.boundingBox).applyMatrix4(matrix)
  if(box.max.y<camera.position.y-1)return false
  box.copy(geometry.boundingBox).applyMatrix4(view.multiplyMatrices(camera.matrixWorldInverse,matrix))
  // Only foreground scenery between the lens and the subject. Keep the
  // deck, low rail and distant architecture. Use the full width so posts
  // do not pop into view as they sweep past the edge of a wing.
  const far=-box.min.z,near=-box.max.z
  if(far<=camera.near||near>=depth||near+far>=2*depth)return false
  const projection=camera.projectionMatrix.elements
  return box.max.y*projection[5]>=-.76*far && box.min.y*projection[5]<=far &&
   box.max.x*projection[0]>=-far && box.min.x*projection[0]<=far
 }
 function filter(root,camera,height,depth=0,regular=true){
  camera.updateMatrixWorld()
  clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
  frustum.setFromProjectionMatrix(clip)
  const pixels=height*camera.projectionMatrix.elements[5]
  let removed=0
  function visit(o){
   if(!o.isInstancedMesh||(!depth&&o.count<8)||o.geometry.attributes.position===undefined||o.morphTexture)return
   const m=o.instanceMatrix,c=o.instanceColor
   let tmp=memory.get(o)
   if(!tmp){tmp=[new Float32Array(m.array.length),c&&new Float32Array(c.array.length)];memory.set(o,tmp)}
   if(!o.geometry.boundingSphere)o.geometry.computeBoundingSphere()
   let n=0
   for(let i=0;i<o.count;i++){
    matrix.fromArray(m.array,i*16).premultiply(o.matrixWorld)
    sphere.copy(o.geometry.boundingSphere).applyMatrix4(matrix)
    if(regular&&o.count>=8&&(!frustum.intersectsSphere(sphere)||sphere.radius*pixels<1.4*camera.position.distanceTo(sphere.center)))continue
    if(depth&&blocksPass(o.geometry,camera,depth))continue
    for(let j=0;j<16;j++)tmp[0][16*n+j]=m.array[16*i+j]
    if(c)for(let j=0;j<3;j++)tmp[1][3*n+j]=c.array[3*i+j]
    n++
   }
   if(n===o.count)return
   removed+=o.count-n
   swap.push([o,o.count,m.array,c?.array])
   o.count=n;m.array=tmp[0];m.needsUpdate=true
   if(c){c.array=tmp[1];c.needsUpdate=true}
  }
  if(Array.isArray(root)){for(const {obj} of root)if(obj.visible)visit(obj)}
  else root.traverseVisible(visit)
  return removed
 }
 function restore(){
  for(const [o,n,m,c] of swap){
   o.count=n;o.instanceMatrix.array=m;o.instanceMatrix.needsUpdate=true
   if(c){o.instanceColor.array=c;o.instanceColor.needsUpdate=true}
  }
  swap.length=0
 }
 return {filter,restore}
}

// Filter after the riding camera has settled, and only touch scenery.
// Restore original instance buffers even if the renderer aborts the frame.
export function mapPass(renderer,world,root,course){
 const aperture=courseWindow()
 const cull=visibility(),before=world.onBeforeRender
 let active=false,drawing=false
 const shifted=[],overhead=[]
 function rear(root,c){
  const rear=Math.max(0,c.position.z-20)
  const objects=Array.isArray(root)?root.map(b=>b.obj):[root]
  for(const o of objects){
   if(rear){
    shifted.push([o,o.position.z])
    o.position.z+=rear;o.updateMatrix();o.updateMatrixWorld(true)
   }
   o.traverseVisible(m=>{
    if(!m.isInstancedMesh)return
    const a=m.instanceMatrix.array
    for(let i=0;i<m.count*16;i+=16){
     if(Math.abs(a[i+12])>3||a[i+13]<8||Math.abs(a[i])<10||Math.abs(a[i+14]+m.matrixWorld.elements[14]-c.position.z)>37)continue
     overhead.push([m,i+13,a[i+13]]);a[i+13]=180;m.instanceMatrix.needsUpdate=true
    }
   })
  }
 }
 // The animation circuit keeps depth across passes. Resolve all gameplay
 // camera hooks before projecting the road, once per main view.
 let prepared=null
 world.userData??={}
 world.userData.prepareRoadView=c=>{
  world.updateMatrixWorld()
  c.updateMatrixWorld()
  before?.call(world,renderer,world,c)
  prepared=c
 }
 const stats={enabled:true,removed:0}
 world.onBeforeRender=function(r,s,c,...args){
  if(prepared===c)prepared=null
  else before?.call(this,r,s,c,...args)
  if(drawing&&c.userData.pathCamera)rear(root(),c)
  const depth=drawing&&(c.userData?.incomingShot?c.userData.incomingDepth:world.userData.passDepth?.(c))
  if(depth&&course){
   const {model,root:district}=course()
   aperture.open(model??district,c,depth,r)
  }
  if(active||depth)stats.removed+=cull.filter(root(),c,r.domElement.height,depth,active)
 }
 const sky={
  setClearColor:(...args)=>renderer.setClearColor(...args),
  clear:(...args)=>renderer.clear(...args),
  render(s,c){
  if(!stats.enabled)return renderer.render(s,c)
  try{
   s.updateMatrixWorld()
   stats.removed+=cull.filter(s,c,renderer.domElement.height)
   renderer.render(s,c)
  }finally{cull.restore()}
 }}
 return {stats,sky,draw(s,c){
  drawing=true;active=stats.enabled
  try{renderer.render(s,c)}finally{aperture.close();prepared=null;active=false;drawing=false;cull.restore()
   for(const [m,i,y] of overhead){m.instanceMatrix.array[i]=y;m.instanceMatrix.needsUpdate=true}
   for(const [o,z] of shifted){o.position.z=z;o.updateMatrix();o.updateMatrixWorld(true)}
   shifted.length=overhead.length=0
  }
 }}
}
