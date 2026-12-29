import assert from 'node:assert/strict'
import {PerspectiveCamera,OrthographicCamera,Vector3} from 'three'
import {expandCamera} from '../racing/expand-camera.js'
import {viewport,stagePoint} from '../client/viewport.js'

let count=0
for(const camera of [new PerspectiveCamera(55,16/9,.1,640),new OrthographicCamera(-16/9,16/9,1,-1,.1,20)]){
 const original=camera.clone()
 for(const [width,height] of [[1600,900],[1280,800],[800,600],[2520,1080],[820,630],[700,500],[1600,900]]){
  globalThis.innerWidth=width
  globalThis.innerHeight=height
  for(let frame=0;frame<100;frame++){
   expandCamera(camera)
   for(const c of [camera,original]){
    c.fov=35+frame*.46
    c.zoom=1-.21*Math.sin(frame*.04)
    c.updateProjectionMatrix()
   }
   const p=new Vector3(.74,-.58,-4)
   const ref=p.clone().project(original),ndc=p.clone().project(camera)
   const {x,y}=stagePoint(ndc)
   assert.ok(Math.abs(x-800-800*ref.x)<1e-9)
   assert.ok(Math.abs(y-450+450*ref.y)<1e-9)
   assert.ok(ndc.unproject(camera).distanceTo(p)<1e-10)
   const m=camera.projectionMatrix.elements
   assert.ok(Math.abs(m[5]/m[0]-viewport().aspect)<1e-10)
   count++
  }
 }
}
console.log('PASS dynamic frusta and projection round trips',count)

import {damageOverlay} from '../effects/recoil.js'
import {Matrix4} from 'three'
const camera=new PerspectiveCamera(55,16/9,.1,640)
const body={matrixWorld:new Matrix4()}
let label
const noop=()=>{}
const ctx={save:noop,restore:noop,translate:(x,y)=>label=[x,y],scale:noop,transform:noop,strokeText:noop,fillText:noop}
for(const width of [1600,1200,2100]){
 globalThis.innerWidth=width
 globalThis.innerHeight=900
 expandCamera(camera)
 body.matrixWorld.makeTranslation(0,-2.14,-10)
 damageOverlay(ctx,camera,body,{age:0,force:1,amount:500,kind:'effect'},0)
 assert.deepEqual(label,[705,450])
 body.matrixWorld.makeTranslation(30,-30,-10)
 damageOverlay(ctx,camera,body,{age:.4,force:1,amount:500,kind:'effect'},1)
 assert.deepEqual(label,[1458,828])
}
console.log('PASS damage positions and safe edges')
