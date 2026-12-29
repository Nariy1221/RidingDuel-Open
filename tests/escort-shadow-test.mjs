import assert from 'node:assert/strict'
import * as T from 'three'
import {roadSpace,groundAnchor} from '../effects/road-space.js'
import {escortShadows} from '../effects/escort-shadows.js'
const scene=new T.Scene(),shadow=escortShadows(scene),mesh=scene.children[0]
for(const grade of [-.28,0,.28]){
 const surface=z=>new T.Matrix4().makeTranslation(0,grade*z,z)
 const space=roadSpace({course:{surface,widthAt:()=>9}}, {})
 const o={position:new T.Vector3(0,3-30*grade,-30),scale:new T.Vector3(1,1,1),dimensions:{x:22,y:12,z:20}}
 assert.ok(Math.abs(groundAnchor(o,space,-26).y-3)<1e-6)
 // Procedural stand-ins have a road anchor but no measured 3D bounds.
 assert.equal(shadow.cast({...o,dimensions:undefined},space,{x:0,z:1}),false)
 assert.ok(shadow.cast(o,space,{x:0,z:1}))
 shadow.finish()
 const a=mesh.geometry.attributes.position
 assert.equal(mesh.geometry.drawRange.count,960)
 for(let i=0;i<189;i++)assert.ok(Math.abs(a.getY(i)-grade*a.getZ(i)-.036)<1e-5)
 shadow.finish()
 assert.equal(mesh.visible,false)
}
console.log('PASS: escort shadows on slopes and empty frame')
