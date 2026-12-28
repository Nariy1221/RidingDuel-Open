import {escortStep} from '../effects/escort.js'
import {Object3D} from 'three'
import assert from 'node:assert/strict'

const road={xAt:z=>.08*z,yawAt:()=>.08}
const plain=new Object3D(),managed=new Object3D(),legacy=new Object3D()
managed.perform983={cruiseManaged:true}
legacy.perform983={cruiseManaged:false}
for(let i=0;i<720;i++){
 const t=i/60,acc=9*Math.sin(t),turn=Math.cos(t)
 const rider={x:1,z:2,v:42,acc,dx:.4,bank:turn*.2}
 for(const o of [plain,managed,legacy]){
  escortStep(o,rider,road,turn,0,-1,10,3,true,t,1/60,{x:turn,y:3+Math.sin(t),z:-5})
 }
 assert.deepEqual(legacy.rotation.toArray(),plain.rotation.toArray())
 assert.equal(plain.rotation.x,.09*(acc/9)+.035*Math.sin(.67*t))
 assert.equal(managed.rotation.x,.09*(acc/9))
 assert.equal(managed.rotation.y,plain.rotation.y)
 assert.equal(managed.rotation.z,plain.rotation.z)
 assert.deepEqual(managed.viewPoint,plain.viewPoint)
}
console.log('PASS managed pitch and unchanged escort controls, 720 frames')
