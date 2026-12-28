import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import {join} from 'node:path'
import {gunzipSync} from 'node:zlib'
import {prepareEntry,flightEntry,flightEntryHeight,respectFlightFloor,ENTRY_MARGIN} from '../effects/entry-floor.js'

function verify(enter,size,home){
 const o={position:{y:0},scale:{y:size},actor:{entry:{},height:1,clips:{enter},rig983:{}},perform983:{spec:{native:true}}}
 const plan=flightEntry(o,home,.8,1)
 assert(plan&&plan.release>0)
 for(const rate of [30,60,120]){
  let last=Infinity
  for(let frame=0;frame<=Math.ceil(plan.end*rate);frame++){
   const t=frame/rate,at=Math.min(t*30,enter.length-1),i=Math.floor(at)
   const low=enter[i][1]+(enter[Math.min(i+1,enter.length-1)][1]-enter[i][1])*(at-i)
   const y=flightEntryHeight(plan,t,size,home)
   assert(y<=last+1e-9,'the carrier must not rebound between sweeps')
   if(t<=plan.release)assert.equal(y,plan.depth*size+ENTRY_MARGIN)
   if(t<enter.length/30)assert(y+low*size>=ENTRY_MARGIN-1e-8)
   last=y
   // Interrupt the close-up midway. A projected centre below the plan
   // must not drag the actor down just before the prompt appears.
   for(const scale of [1,.7]){
    o.position.y=0
    respectFlightFloor({o,flightFloor:y},scale)
    assert(Math.abs(o.position.y-ENTRY_MARGIN-(y-ENTRY_MARGIN)*scale)<1e-8)
   }
  }
  assert(Math.abs(last-home)<1e-8)
 }
 o.position.y=11
 respectFlightFloor({o,flightFloor:2})
 assert.equal(o.position.y,11)
 o.actor.rig983.wii60={enter:[]}
 assert.equal(flightEntry(o,home,.8,1),null)
 delete o.actor.rig983.wii60
 o.perform983.spec.ground=true
 assert.equal(flightEntry(o,home,.8,1),null)
}
verify([-.15,-.4,-.1,-.28,0,-.3,0,0].map(y=>[0,y]),12,2.9)
verify([0,-.35].map(y=>[0,y]),12,2.9)
// A previously unseen rig has no wait cycle or cruise policy. Its actual
// skin has two bones with unequal weights and a dummy vertex entrance.
const row=y=>[1,0,0,0,0,1,0,y,0,0,1,0]
const matrix=[-.1,-.4,0,-.3,0].map(y=>[...row(0),...row(y)])
const spec={native:true}
const actor={height:1,entry:{},clips:{idle:[[0,0,0,1,1,1,[0,0,0]]],enter:[[0,0]]},
 rig983:{j:[[0,1]],w:[[.25,.75]],wii60:{enter:matrix}}}
const airborne={actor,perform983:{spec},scale:{y:10}}
await prepareEntry(actor,spec)
const plan=flightEntry(airborne,2,1,1)
assert(Math.abs(plan.depth-.3)<1e-6)
assert.equal(plan.release,4/30)
assert.equal(flightEntry(airborne,6,1,5),null)
for(const depths of [[2,.1,.5,0],[.5,.25,.1,0]]){
 const clip={entry:{},height:1,clips:{enter:depths.map(y=>[0,-y])}}
 assert.equal(flightEntry({actor:clip,scale:{y:10}},2,.8,1),null)
}
if(process.env.RD_PACK){
 const path=join(process.env.RD_PACK,'local','assets','actor73580471.json.gz')
 if(existsSync(path)){
  const actor=JSON.parse(gunzipSync(readFileSync(path)))
  if(actor.rig983?.rose)verify(actor.clips.enter,14.6224,2.95)
 }
}
