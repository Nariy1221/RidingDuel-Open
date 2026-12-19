import assert from 'node:assert/strict'
import {drivingRig} from '../effects/pack/driving.js'

const matrix=x=>[[1,0,0,x],[0,1,0,0],[0,0,1,0]]
const anim=Array.from({length:196},(_,i)=>[matrix(i/195)])
const clip=x=>[[[x,0,0,0,0,0,1,1,1,1]]]
const data={parents:[-1],bind:[[...matrix(0),[0,0,0,1]]],
 Start:clip(4),Move:clip(0),Stop:clip(2),Left:clip(-1),Right:clip(1)}
const drive=drivingRig(data,anim,()=>[matrix(3)])
const c={stand:true,turn:0}
let res
function advance(n,props,hit=null){
 Object.assign(c,props)
 while(n--)res=drive(1/60,40,c,hit)
 return res.pose[0][0][3]
}
assert(advance(30,{countdown:2})>3.9)
assert(Math.abs(advance(60,{stand:false}))<.001)
assert(advance(45,{turn:-1})<-.99)
assert(advance(45,{turn:1})>.99)
assert(advance(45,{turn:0,brake:true})>1.99)
assert(advance(20,{brake:false},{force:1})>2.9)
advance(41,{draw:1})
assert.equal(res.frame,64)
advance(30,{draw:null})
assert(res.frame>85,'a short draw event must still finish')
const prev=res.pose[0][0][3]
assert(Math.abs(advance(1,{cast:{age:0}})-prev)<.04)
advance(34,{cast:null})
assert(!res.release)
advance(4,{cast:null})
assert(res.release)
advance(19,{cast:null})
assert(res.frame>140&&res.frame<195)
assert(Math.abs(advance(60,{}))<.001)
assert.equal(res.frame,0)
assert.equal(drivingRig({...data,parents:[]},anim),undefined)
console.log('driving transitions ok')
