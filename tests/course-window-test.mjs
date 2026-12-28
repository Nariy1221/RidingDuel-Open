import * as T from 'three'
import assert from 'node:assert/strict'
import {mapPass} from '../racing/visibility.js'

const world=new T.Scene(),cam=new T.PerspectiveCamera(42,16/9,.1,14000)
cam.position.set(16,3,0)
cam.lookAt(0,4,-3)
cam.updateMatrixWorld()
const root=new T.Group(),wall=new T.MeshBasicMaterial()
root.add(new T.Mesh(new T.BoxGeometry(),wall))
let phase=0,uniform,clipped=0,reads=0
world.userData.passDepth=c=>phase&&c===cam?16:0
const renderer={
 domElement:{height:900},
 getDrawingBufferSize:v=>v.set(1600,900),
 render(s,c){
  s.onBeforeRender(this,s,c)
  if(phase&&c===cam){
   const shader={uniforms:{},fragmentShader:'void main(){}'}
   wall.onBeforeCompile(shader)
   assert.equal(shader.fragmentShader.match(/uniform vec4 passWindow/g)?.length,1)
   uniform=shader.uniforms.passWindow
   const p=uniform.value
   assert.equal(p.x,16*.91)
   for(const y of [0,1.25,5]){
    const point=new T.Vector3(7,y,0)
    const pixel=(1+point.clone().project(cam).y)*450
    const depth=-point.applyMatrix4(cam.matrixWorldInverse).z
    assert.ok(Math.abs((pixel*p.y+p.z)*depth+p.w-(y-.85))<1e-5)
   }
   clipped++
   if(phase===2)throw Error('stop')
  }else assert.equal(uniform?.value.x??0,0)
 }
}
const pass=mapPass(renderer,world,()=>[],()=>{reads++;return {model:root}})
pass.draw(world,cam)
phase=1
pass.draw(world,cam)
assert.equal(uniform.value.x,0)
pass.draw(world,cam.clone())
phase=2
assert.throws(()=>pass.draw(world,cam),/stop/)
assert.equal(uniform.value.x,0)
phase=0
pass.draw(world,cam)
assert.equal(reads,2)
assert.equal(clipped,2)
console.log('PASS projection, other cameras, material reuse, interrupted and normal restoration')
