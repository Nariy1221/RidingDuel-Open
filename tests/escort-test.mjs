import './escort-pitch-test.mjs'
import './cruise-motion-test.mjs'
import './flight-entry-test.mjs'
import './escort-shadow-test.mjs'
import './road-escort-test.mjs'
import {spec983} from '../effects/spec983.js'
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

// Junk Synchron revives Speed Warrior in defense beside an existing flier.
// The native Wii rig has no body mask, but must still take a ground slot.
const speedWarrior={userData:{p:0,i:2,def:true},dimensions:new Vector3(.8,1.14,.65),
 actor:{code:9365703,span:1.64},perform983:{spec:spec983[9365703]}}
const mixed=order58({children:[children[0],children[1],speedWarrior]},bodySize)
assert.equal(mixed.size,3)
plan70(mixed,{position:new Vector3(-2,0,0)},{position:new Vector3(2,0,0)},road,s,5,7,.04)
const revived=mixed.get(speedWarrior)
assert.equal(revived.air,false)
assert.ok(revived.goal.y<1 && revived.goal.y>=0)
assert.notEqual(revived.row,mixed.get(children[1]).row)

// Missing body masks previously put every new unit into the legacy high lane.
const withoutMask=(code,x,y,i)=>({
 actor:{code,span:1,height:1},dimensions:new Vector3(x,y,1),
 userData:{p:0,i},perform983:{spec:spec983[code]}
})
const trio=[withoutMask(7391448,3,3,0),withoutMask(36472900,1,1,1),withoutMask(97021916,1,1,2)]
const dragon=withoutMask(7841112,16,11,3),hover=withoutMask(11747708,1,1,4)
const group=order58({children:[...trio,dragon,hover]},bodySize)
assert.equal(group.size,5)
for(const seat of [0,1])for(const gap of [-9,0,9]){
 plan70(group,{position:new Vector3(-2,0,0)},{position:new Vector3(2,0,gap)},road,{...s,seat},30,7,.04)
 assert.ok(group.get(dragon).big)
 assert.equal(group.get(hover).hover,true)
 assert.equal(new Set(trio.map(o=>group.get(o).row)).size,3)
 for(const o of trio){
  const r=group.get(o)
  assert.ok(r.ground&&!r.big&&r.goal.y<.5)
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

// Dedicated and legacy shared Accel rigs have different neutral mesh units.
{
 const dragon={actor:{code:30983281,rig983:{wii60:{}},span:8.25,height:.554},perform983:{spec:{majestic:true}}}
 assert.equal(bodySize(dragon),8.25*(1+.68*(1-.554)))
 dragon.actor.parts=[[null,[0,0]]]
 dragon.actor.bodyLayouts={30983281:{length:.15,target:4.06,count:1},44508094:{length:.15,target:3.86,count:1}}
 assert.equal(bodySize(dragon),4.06/.15)
}
