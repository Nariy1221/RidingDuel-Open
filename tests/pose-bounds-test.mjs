import assert from 'node:assert/strict'
import {BufferGeometry,Float32BufferAttribute,Mesh,Raycaster,Vector3,DoubleSide,MeshBasicMaterial} from 'three'
import {poseBounds} from '../effects/pose-bounds.js'

const pos=new Float32BufferAttribute([-1,-1,0,1,-1,0,0,1,0],3)
const make=()=>new BufferGeometry().setAttribute('position',pos)
const ref=make(),main=make(),fx=make()
poseBounds(main)
fx.computeBoundingSphere=main.computeBoundingSphere
const mesh=new Mesh(main,new MeshBasicMaterial({side:DoubleSide}))
for(let frame=0;frame<100;frame++){
 const x=frame*2
 pos.setXYZ(0,x-1,-1,0);pos.setXYZ(1,x+1,-1,0);pos.setXYZ(2,x,1,Math.sin(frame))
 pos.needsUpdate=true
 main.boundingSphere=fx.boundingSphere=null
 ref.computeBoundingSphere()
 fx.computeBoundingSphere()
 assert.equal(new Raycaster(new Vector3(x,0,5),new Vector3(0,0,-1)).intersectObject(mesh).length,1)
 assert.ok(ref.boundingSphere.equals(main.boundingSphere))
 assert.equal(main.boundingSphere,fx.boundingSphere)
}
console.log('PASS 100 animated poses with shared vertices, exact bounds and picking')
