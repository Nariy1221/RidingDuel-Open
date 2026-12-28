import assert from 'node:assert/strict'
import * as T from 'three'
import {fieldHit} from '../racing/field-hit.js'
import {fieldTarget} from '../client/field-target.js'

const a={p:0,i:0,x:200,y:100},b={...a,i:1,x:254},back={...a,i:5}
const all=()=>true,none=()=>false
const at=x=>({x,y:100})
const pick=(list,x,hit=null,allowed=all,prior=null,now=0)=>fieldTarget(list,at(x),hit,allowed,none,prior,now)?.target
assert.equal(pick([a],247),a)
assert.equal(pick([back],240),back)
assert.equal(pick([back],243),undefined)
assert.equal(pick([a,b],227),undefined)
assert.equal(pick([a,b],233),b)
assert.equal(pick([a,b],233,a),a)
assert.equal(pick([a,b],233,a,t=>t===b),undefined)
assert.equal(pick([a,b],218,null,t=>t===b),undefined)
const prior={at:0,target:a,mouse:at(200)}
const moved={...a,x:265}
assert.equal(pick([moved],200,null,all,prior,200),moved)
assert.equal(pick([moved],200,null,all,prior,201),undefined)
assert.equal(pick([moved],190,null,all,prior,80),undefined)
assert.equal(pick([moved,b],200,b,all,prior,80),b)
assert.equal(pick([moved],200,null,none,prior,80),undefined)
assert.equal(pick([],200,null,all,prior,80),undefined)
const rider={...a,i:-1,p:1}
assert.equal(pick([rider],200,null,t=>t.i>=0),undefined)
assert.equal(pick([rider],200),rider)

const cam=new T.PerspectiveCamera(50,16/9,.1,100)
const cards=new T.Group(),ray=new T.Raycaster(),vec=new T.Vector3()
function add(i,z){
 const root=new T.Group(),body=new T.Group(),sub=new T.Group()
 root.userData={p:0,i};root.position.z=z
 sub.add(new T.Mesh(new T.BoxGeometry(),new T.MeshBasicMaterial()))
 body.add(sub);root.add(body);cards.add(root)
 return root
}
const far=add(1,-7),front=add(0,-4)
const hit=()=>{cards.updateMatrixWorld();return fieldHit(ray,cam,cards,vec,0,0)?.i}
assert.equal(hit(),0)
front.children[0].visible=false
assert.equal(hit(),1)
front.children[0].visible=true
far.tag=new T.Sprite();far.add(far.tag)
assert.equal(hit(),1)
far.tag.visible=false
assert.equal(hit(),0)
front.visible=far.visible=false
assert.equal(hit(),undefined)
console.log('PASS field targeting, dead zone, protected slot, motion grace, nested meshes, nameplates and hidden objects')
