import assert from 'node:assert/strict'
import {scenario} from './lab.mjs'
import {journal} from '../server/journal.mjs'
for(const extra of [0,97268402,53582587]){
 const record=journal()
 const {duel:d,next,finishPlacement}=scenario('crossing',record)
 let log=record(d.view(0))
 const events=[]
 function send(i){
  assert.ok(d.answer(d.actor,i))
  finishPlacement()
  for(const frames of d.frames)for(const {at} of frames)assert.ok(['solving','resolve','leave'].includes(d.events[at].kind))
  events.push(...d.events)
  log=record(d.view(0))
 }
 try{
  assert.equal(d.turn,4)
  assert.deepEqual(d.links.map(l=>l.targets[0]?.originLink),[undefined,undefined,1,2])
  send(extra?d.prompt.rows.findIndex(x=>x.code===extra):d.prompt.pass)
  for(let n=0;n<15&&!d.closedChain.length;n++){
   const q=d.prompt
   send(d.actor?next(()=>0):q.kind==='SELECT_CHAIN'?q.pass:0)
  }
  const flood=extra===53582587
  if(extra===53582587)assert.equal(d.events.filter(e=>e.kind==='solving').length,5)
  const steps=events.filter(e=>e.kind==='solving')
  assert.deepEqual(steps.map(e=>e.link),extra?[5,4,3,2,1]:[4,3,2,1])
  if(extra===97268402){
   const cards=steps[0].stack
   assert.equal(cards[4].targets[0].originLink,1)
   assert.equal(cards[4].targets[0].ref,cards[2].targets[0].ref)
  }
  const second=steps.at(-2).stack.at(-1)
  assert.ok(second.left&&second.lostSource)
  assert.equal(second.destroyedBy,4)
  assert.equal(second.targets[0].gone,undefined)
  assert.equal(steps.at(-3).stack.at(-1).targets[0].destroyedBy,flood?5:undefined)
  assert.ok(log.some(r=>r.text.includes('已被④破坏，未能复活')))
  const [me,foe]=d.view(0).sides
  assert.ok(me.grave.includes(9365703)&&me.grave.includes(97077563))
  assert.equal(foe.field.some(c=>c?.code===52589809),flood)
  assert.equal(foe.field.some(c=>c?.code===40975574&&c.disabled),!flood)
  assert.equal(events.some(e=>e.kind==='negate'&&e.link===1),!flood)
  console.log('PASS',extra)
 }finally{d.destroy()}
}
