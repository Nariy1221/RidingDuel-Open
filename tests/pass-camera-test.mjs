import './sync-pillar-test.mjs'
import './pass-visibility-test.mjs'
import './course-window-test.mjs'
import * as T from 'three'
import assert from 'node:assert/strict'
import {passCamera} from '../effects/pass-camera.js'
let count=0
for(const aspect of [9/16,4/3,16/9])for(const side of [-1,1])for(const widths of [[1],[30],[15,1],[5,4,3]]){
 const group=new T.Group(),cam=new T.PerspectiveCamera(45,aspect,.1,1000)
 group.position.set(-side*5,0,20)
 const actors=widths.map((w,j)=>{
  const root=new T.Group(),body=new T.Group(),size=new T.Vector3(w,w*.45,w*.7)
  root.position.set(j,6,-15+j*3)
  root.add(body);group.add(root)
  body.add(new T.Mesh(new T.BoxGeometry(...size.toArray())))
  return {root,size}
 })
 const shot={}
 for(const slope of [0,.25,-.25])for(let i=0;i<=20;i++){
  actors[0].root.rotation.y=i*.03
  passCamera(cam,shot,group,actors,side,i/20,3,z=>slope*z,1/60)
  const eye=cam.getWorldDirection(new T.Vector3()).negate()
  assert(Math.abs(eye.y+Math.sin(Math.PI/60))<1e-6)
  const angle=Math.atan2(eye.x,-eye.z)+Math.atan(slope)
  assert(Math.abs(angle-side*76*Math.PI/180)<1e-6)
  for(const a of actors){
   const m=a.root.children[0].children[0],pos=m.geometry.attributes.position
   for(let j=0;j<pos.count;j++){
    const v=new T.Vector3().fromBufferAttribute(pos,j).applyMatrix4(m.matrixWorld).project(cam)
    assert(Math.abs(v.x)<=.891&&Math.abs(v.y)<=.761&&Math.abs(v.z)<1)
   }
  }
  count++
 }
}
console.log('PASS',count,'camera frames')
