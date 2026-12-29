import assert from 'node:assert/strict'
import * as T from 'three'
import {fitEscort} from '../effects/cruise-body.js'

// Per-frame world transforms are rebuilt by formation, independently of the
// pose. A local effect can lift the mesh, but cannot invalidate the roof.
for(const hz of [30,60,120])for(const rig of [false,true]){
 const o=new T.Group()
 o.actor={}
 if(rig)o.perform983={}
 o.add(new T.Mesh(new T.BoxGeometry(2,2,2)))
 o.roadAnchor=new T.Vector3()
 const line={big:true,h:15,size:1,column:{lift:2.55},station:16}
 const space={drop(z,height,speed){
  assert.equal(z,-line.station)
  assert.equal(speed,40)
  return z===-16?6.28:0
 }}
 function frame(owned=false,cue=false){
  o.position.set(0,2.55,-line.station)
  o.roadAnchor.copy(o.position)
  o.children[0].position.y=cue?12:9
  fitEscort(o,line,space,144,1/hz,owned,cue)
  assert.equal(o.position.y,o.roadAnchor.y)
  return o.flightDrop
 }
 assert.equal(frame(),6.28)
 const hull=o.flightHull
 for(let i=0;i<hz*2;i++){
  const cue=i>=hz/2&&i<hz
  assert.equal(frame(false,cue),6.28)
  assert.equal(o.position.y,2.55-6.28)
  assert.equal(o.flightHull,hull)
  if(cue||rig)assert.ok(o.cruiseDatum==null)
 }
 assert.equal(frame(true),0)
 assert.equal(o.position.y,2.55)
 assert.equal(frame(),6.28)
 for(const field of ['pendingEntry','transfer','guard']){
  o[field]=true
  assert.equal(frame(),0)
  o[field]=false
  assert.equal(frame(),6.28)
 }
 line.station=19
 assert.equal(frame(false,true),0)
 line.station=16
 assert.equal(frame(false,true),6.28)
 line.big=false
 assert.equal(frame(),0)
}
console.log('PASS independent roof, local pose, ownership, handoff and station changes')
