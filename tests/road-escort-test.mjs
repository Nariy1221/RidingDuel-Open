import assert from 'node:assert/strict'
import * as T from 'three'
import {roadSpace} from '../effects/road-space.js'
import {surveyRoad} from '../effects/road-cover.js'
import {plan70} from '../effects/escort70.js'
const roof=new T.Mesh(new T.BoxGeometry(20,1,180),new T.MeshBasicMaterial())
roof.position.set(0,11,400)
const guide=(_,x,z)=>[x,z]
for(const dir of [1,-1]){
 const path={length:1000,unit:1,at:m=>({x:0,y:0,z:dir>0?m:1000-m})}
 const cover=surveyRoad(path,roof,guide)
 assert.equal(cover(400*dir,120),1)
 assert.equal(cover(0,120),0)
 for(let i=1;i<1000;i++)assert.ok(Math.abs(cover(i,120)-cover(i-1,120))<.022)
}
const bike={position:new T.Vector3()}
const lines=new Map([0,1,0].map(p=>[{userData:{p},dimensions:{x:20,z:15}},{size:1,h:12,air:true,goal:new T.Vector3()}]))
for(const mix of [0,.25,.5,.75,1]){
 plan70(lines,bike,bike,{space:{width:()=>8,shelter:()=>mix},xAt:()=>0,turn:0},{seat:0},7,8,1/60)
 for(const [o,r] of lines){
  assert.equal(r.size,1)
  assert.equal(o.slot70.rise,0)
  assert.ok(r.goal.y<4)
  if(mix===1)assert.ok(Math.abs(r.goal.x)<1.5)
 }
}
console.log('PASS: bidirectional cover and three escorts')
import {stabilizeCruise} from '../effects/cruise-body.js'
import {tuck70} from '../effects/escort70.js'
const actor=new T.Group(),geometry=new T.BoxGeometry(2,2,2)
actor.add(new T.Mesh(geometry))
actor.slot70={inner:5,outer:5,sign:1,size:1,cap:38,tight:1}
const points=new Float32Array([0,4,1, 8,-3,0])
tuck70(actor,[{pos:{array:points}}])
assert.equal(points[1],4)
assert.equal(points[4],-3)
const heights=[]
for(let i=0;i<240;i++){
 const y=2+Math.sin(i/20)
 actor.position.set(0,y,0)
 actor.children[0].position.y=Math.sin(i/12)*1.5
 stabilizeCruise(actor,1/60)
 heights.push(actor.position.y-y+actor.children[0].position.y)
}
assert.ok(Math.max(...heights)-Math.min(...heights)<.4)
const district={escortPortal:{ahead:100,behind:-500}}
const approach=roadSpace({},district)
assert.ok(approach.shelter(-15,42)>0&&approach.shelter(-15,42)<1)
district.escortPortal.ahead=30
assert.equal(approach.shelter(-15,42),1)
district.escortPortal.behind=95
assert.equal(approach.shelter(-15,42),0)
console.log('PASS: wing independence, torso stability and portal anticipation')
import {fitFlight} from '../effects/cruise-body.js'
for(const sign of [1,-1]){
 const path={length:1000,unit:1,at:m=>({x:0,y:0,z:sign>0?m:1000-m})}
 const tunnel=surveyRoad(path,roof,guide)
 const middle=sign>0?400:600
 assert.equal(tunnel.drop(middle,8,130),0)
 assert.equal(tunnel.drop(middle,14,130),3.5)
 let last=0
 for(let i=-270;i<=270;i++){
  const cur=tunnel.drop(middle+i,14,130)
  assert.ok(Math.abs(cur-last)<.06)
  assert.ok(i<=0?cur>=last:cur<=last)
  last=cur
 }
 assert.equal(last,0)
}
const state={escortPortal:{ahead:0,behind:-200,height:9.55}}
const space=roadSpace({},state)
for(const size of [2,8]){
 const root=new T.Group()
 root.add(new T.Mesh(new T.BoxGeometry(2,2,2)))
 root.actor={}
 root.roadAnchor=new T.Vector3()
 const line={station:16,column:{lift:2.55},h:12,size:1}
 let stable
 for(let i=0;i<120;i++){
  root.position.set(0,2.55,-16)
  root.children[0].position.y=size+Math.sin(i*.12)*1.4
  root.roadAnchor.y=2.55
  fitFlight(root,line,space,150,1/60)
  stable??=root.flightDrop
  assert.equal(stable,root.flightDrop)
  assert.equal(root.scale.x,1)
  assert.ok(size===2?stable===0:stable>2)
 }
}
console.log('PASS: torso clearance, unclipped small actor, forward/reverse continuous roof, no wing-driven lift')

import {safeFrame,escortLane,railMargin} from '../effects/visual-rail.js'
for(const bank of [-.22,0,.3])for(const sign of [-1,1]){
 const road=new T.Matrix4().makeRotationZ(bank).setPosition(10,2,-18)
 const right=new T.Vector3().setFromMatrixColumn(road,0)
 const origin=new T.Vector3().setFromMatrixPosition(road)
 const width=4.35,half=.95
 for(const drift of [-1,-.5,0,.5,1]){
  const rig=safeFrame(road,road.clone().setPosition(origin.clone().addScaledVector(right,drift)),width)
  const x=sign*(width-half-railMargin(width))
  const mapped=escortLane(road,rig,x,width,half)
  assert.ok(Math.abs(mapped)+half<=width+1e-6)
  assert.ok(Math.abs(mapped-drift-x)<1e-6)
  assert.equal(escortLane(road,null,x,width,half),x)
  assert.ok(Math.abs(escortLane(road,rig,sign*(width-half),width,half))<=width-half)
 }
}
