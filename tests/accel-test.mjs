import {scenario} from './lab.mjs'
import {stateHash} from '../engine/engine.mjs'
import {accelPreview,tuningOptions,commitTuning} from '../server/rollbacks.mjs'
import assert from 'node:assert/strict'
for(const k of ['accel','accelChoice','accelLost','accelGone','accelChange']){
 const {duel:d,next}=scenario(k)
 try{
  const start=stateHash(d),i=d.prompt.rows.findIndex(x=>x.code===50091196)
  const ids=accelPreview(d,0,i)
  assert(ids.includes(24696097))
  assert.deepEqual(accelPreview(d,1,i),[])
  assert.equal(stateHash(d),start)
  assert(d.answer(0,i))
  while(d.actor===1&&d.prompt.kind!=='SELECT_IDLECMD')assert(d.answer(1,next(()=>0)))
  if(['accelLost','accelGone'].includes(k)){
   assert(d.events.some(e=>e.kind==='resolve'&&e.stopTune))
   assert(!d.prompt.accel)
  }else{
   assert.equal(d.prompt.accel.slot,1)
   const after=stateHash(d)
   assert.equal(d.prompt.rows.length,ids.length-(k==='accelChange'?1:0))
   assert.equal(d.prompt.rows.some(r=>r.code===24696097),k!=='accelChange')
   const tune=d.prompt.rows.findIndex(r=>r.code===(k==='accel'?24696097:29071332))
   for(const [j] of d.prompt.rows.entries()){
    const plans=tuningOptions(d,0,j)
    assert(plans.length&&plans.every(p=>p.includes(1)))
   }
   const plans=tuningOptions(d,0,tune)
   assert.equal(stateHash(d),after)
   const plan=plans.findIndex(x=>x.includes(k==='accel'?0:4))
   assert(commitTuning(d,0,{tune,plan}))
   assert.deepEqual(d.events.filter(e=>e.kind==='leave').map(e=>e.i).sort(),plans[plan].slice().sort())
   assert.equal(d.events.filter(e=>e.kind==='resolve').length,1)
  }
  console.log('PASS',k)
 }finally{d.destroy()}
}
