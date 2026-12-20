import assert from 'node:assert/strict'
import {Group} from 'three'
import {alignSection} from '../racing/classic-view.js'
import {bikePose} from '../racing/bike-pose.mjs'
import {getTrack} from '../racing/tracks.mjs'
import {integrateLookahead} from '../racing/route.mjs'

const route=getTrack('classic').route,part=new Group()
for(let meters=0;meters<route.length;meters+=8){
 const {xAt}=integrateLookahead(route,meters)
 for(let z=-144;z<=24;z+=6){
  alignSection(part,z,xAt)
  const span=6*part.scale.z*Math.cos(part.rotation.y)
  assert(span>6&&span<6.3)
  assert.equal(part.position.x,xAt(z))
 }
}
for(const hz of [30,60,144]){
 const p={}
 let x=0
 bikePose(p,x,180,0,1/hz,true)
 for(const d of [1,-1,0]){
  for(let i=0;i<hz;i++){
   x+=d*6.4/hz
   bikePose(p,x,180,0,1/hz,false)
  }
  if(d)assert(p.yaw*d<0&&p.roll*d<0)
  else assert(Math.abs(p.yaw)+Math.abs(p.roll)<.001)
 }
}
console.log('PASS classic section coverage and rider return')
