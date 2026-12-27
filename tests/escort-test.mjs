import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {order58,bodySize} from '../effects/procession.js'
import {plan70,align70} from '../effects/escort70.js'
import {updateCrossing} from '../effects/crossing.js'
import {availableBacks} from '../effects/backlight70.js'

const children=Array.from({length:10},(_,k)=>({
 userData:{p:Math.floor(k/5),i:k%5},dimensions:new Vector3(2,k%5?1:7,3),
 actor:{code:k,parts:[[null,[0,0]]],bodyLayouts:{[k]:{length:1,target:2,count:1}}}
}))
const lines=order58({children},bodySize)
assert.equal(lines.size,10)
const s={seat:0,escort70:true,motion:{v:210},wiiHeight:5,attackTime:.8}
const road={turn:.3,xAt:()=>0,course:{heightAt:()=>5}}
for(const gap of [-11,0,11]){
 plan70(lines,{position:new Vector3(-2,0,0)},{position:new Vector3(2,0,gap)},road,s,5,7,.04)
 for(const [o,r] of lines){
  assert.equal(align70(o,r),2)
  assert.ok(r.goal.toArray().every(Number.isFinite))
 }
}
const aperture={set(_,v){this.value=v}}
for(const [action,target] of [[0,11],[1,10],[0,-1],[0,10]]){
 Object.assign(s,{action,target,strike:{impact:.8}})
 updateCrossing(s,road.course,lines,.04,aperture)
 assert.equal(aperture.value,1)
 assert.equal(s.strike.cross70,target!==10||action!==0)
}
s.strike=null
updateCrossing(s,road.course,lines,.04,aperture)
assert.equal(aperture.value,0)
children[0].actor.bodyLayouts[0].count++
assert.equal(bodySize(children[0]),null)
const row={zone:8,slot:2,label:'发动'}
const rows=[row,{...row,slot:0,enemy:true},{...row,slot:1,zone:4},{...row,slot:5}]
assert.equal(availableBacks({kind:'SELECT_CHAIN',rows}),4)
assert.equal(availableBacks({kind:'SELECT_CARD',rows}),0)
console.log('escort regression passed')
