import assert from 'node:assert/strict'
import * as T from 'three'
import {mapPass} from '../racing/visibility.js'

const world=new T.Scene(),cam=new T.PerspectiveCamera(45,16/9,.1,100)
const mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),6)
world.add(mesh)
for(const [i,[x,y,z,h]] of [[0,0,-4,8],[0,0,-14,8],[0,-4,-5,.2],[12,0,-3,6],[0,0,4,6],[0,-3,-5,.4]].entries()){
 mesh.setMatrixAt(i,new T.Matrix4().makeScale(.25,h,i===5?18:.25).setPosition(x,y,z))
 mesh.setColorAt(i,new T.Color(i/5,0,0))
}
const matrices=mesh.instanceMatrix.array,colors=mesh.instanceColor.array
let depth=10,abort=false
world.userData.passDepth=c=>cam===c?depth:0
const pass=mapPass({domElement:{height:720},render(s,c){
 s.updateMatrixWorld()
 s.onBeforeRender(this,s,c)
 const hide=c===cam&&depth>0
 assert.equal(mesh.count,hide?5:6)
 assert.equal(mesh.instanceMatrix.array[14],hide?-14:-4)
 assert.equal(mesh.instanceColor.array[0],colors[hide?3:0])
 if(abort)throw Error('interrupted')
}},world,()=>world)
for(const enabled of [true,false]){
 pass.stats.enabled=enabled
 depth=10
 pass.draw(world,cam)
 pass.draw(world,cam.clone())
 abort=true
 assert.throws(()=>pass.draw(world,cam),/interrupted/)
 abort=false
 assert.equal(mesh.count,6)
 assert.equal(mesh.instanceMatrix.array,matrices)
 assert.equal(mesh.instanceColor.array,colors)
 depth=0
 pass.draw(world,cam)
}
console.log('PASS foreground, background, low deck, offscreen, alternate camera, interruption and recovery')
