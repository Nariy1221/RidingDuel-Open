import assert from 'node:assert/strict'
import * as T from 'three'
import {bodyAnchor,projectBody} from '../effects/body-anchor.js'
import {monster} from '../effects/monster.js'
import {battleGuide} from '../client/battle-guide.js'

const cards=new T.Group(),cam=new T.PerspectiveCamera(56,16/9,.1,640)
const root=new T.Group(),body=new T.Group(),geometry=new T.BufferGeometry()
const data=new T.Float32BufferAttribute(Array.from({length:40},(_,i)=>i<16?[0,2,0]:[100,60,120]).flat(),3)
geometry.setAttribute('position',data)
body.add(new T.Mesh(geometry))
root.add(body)
root.userData={p:1,i:3}
cards.add(root)
const other=monster(3)
other.userData={p:0,i:2}
other.position.x=-3
cards.add(other)
const actor={code:1,parts:[[0,Array(80)]],rig983:{names:['Chest','Sword'],j:Array.from({length:40},(_,i)=>[+(i>=16)]),w:Array.from({length:40},()=>[1])}}
root.actor=actor
assert.deepEqual(bodyAnchor(root).toArray(),[0,2,0])
for(let i=0;i<16;i++)data.setXYZ(i,1,3,-1)
for(let i=16;i<40;i++)data.setXYZ(i,-300,600,0)
root.rotation.set(.7,-.6,.3)
root.scale.set(2,.75,1)
root.position.set(3,1,0)
assert(bodyAnchor(root).distanceTo(root.localToWorld(new T.Vector3(1,3,-1)))<1e-6)
delete actor.rig983
root.actor={...actor,bodyLayouts:{1:{target:4,length:2,count:40,mask:'//8AAAA='}}}
assert(bodyAnchor(root).distanceTo(root.localToWorld(new T.Vector3(1,3,-1)))<1e-6)
root.actor={...actor,bodyLayouts:{1:{target:4,length:2,count:40,mask:'invalid!'}}}
assert(Number.isFinite(bodyAnchor(root).length()))
for(let i=16;i<40;i++)data.setXYZ(i,...(i<38?[1,3,-1]:[80,20,90]))
root.actor=undefined
assert(bodyAnchor(root).distanceTo(root.localToWorld(new T.Vector3(1,3,-1)))<1e-6)
const nodes={}
function el(){return {style:{},dataset:{},children:[],append(){},replaceChildren(){},setAttribute(k,v){this[k]=v},querySelector(k){return nodes[k]??=el()}}}
global.document={getElementById:el,createElement:el}
global.cancelAnimationFrame=global.requestAnimationFrame=()=>{}
const game={sides:[{field:[]},{field:[]}]}
const guide=battleGuide({seat:1,name:()=>'',fieldAnchor:()=>assert.fail('menu anchor in declaration'),declarationAnchor:s=>projectBody(cards,cam,s),riderAnchor:p=>({x:77+p,y:808})})
for(const d of [20,40,80])for(const factor of [.5,1])for(const yaw of [0,.4,-.6]){
 cam.position.set(d*Math.sin(yaw),4,d*Math.cos(yaw))
 cam.lookAt(0,4,0);cam.updateMatrixWorld()
 other.scale.setScalar(factor)
 guide.play('declare',{p:0,i:3,j:2},game)
 for(const [id,pos] of [['.attackStart',root.localToWorld(new T.Vector3(1,3,-1))],['.attackEnd',other.localToWorld(new T.Vector3(0,1,0))]]){
  pos.project(cam)
  assert(Math.abs(nodes[id].cx-(1+pos.x)*800)<1e-4)
  assert(Math.abs(nodes[id].cy-(1-pos.y)*450)<1e-4)
 }
 const box=projectBody(cards,cam,{...root.userData,box:true})
 assert(Math.abs(box.x-nodes['.attackStart'].cx)<1e-4)
 assert(Math.abs(box.y-nodes['.attackStart'].cy)<1e-4)
 assert(box.w>=34&&box.w<=158&&box.h>=38&&box.h<=166)
 guide.play('declare',{p:0,i:3,j:-1},game)
 assert.deepEqual([nodes['.attackEnd'].cx,nodes['.attackEnd'].cy],[77,808])
}
other.visible=false
assert.equal(projectBody(cards,cam,other.userData),null)
guide.reset()
// Aligned slots must not send the arrowhead past the target and back.
const fixed=battleGuide({seat:1,name:()=>'',tableAnchor:()=>({p,i})=>({x:400,y:i<0?95:p?300:510})})
fixed.play('declare',{p:1,i:0,j:0},game)
assert.equal(nodes['.attackPath'].d,'M 400 510 Q 400 405 400 344')
fixed.play('declare',{p:1,i:0,j:-1},game)
assert.equal(nodes['.attackEnd'].cy,95)
fixed.reset()
console.log('PASS declaration endpoints, seat swap, rider, guard transform, weapon, mask, fallback, 18 projections')
