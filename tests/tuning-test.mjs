import assert from 'node:assert/strict'
import {scenario} from './lab.mjs'
import {stateHash} from '../engine/engine.mjs'
import {tuningOptions,commitTuning} from '../server/rollbacks.mjs'
for(const [lab,card,expected] of [
 ['Charge','充能战士',[[0,1]]],['Breaker','破坏王',[[0,1,2]]],
 ['Star','星尘龙',[[0,3]]],['Formula','方程式',[[1,3],[2,3]]],['Shooting','流星龙',[[0,1]]]
]){
 for(let plan=0;plan<expected.length;plan++){
  const {duel:d}=scenario('sync'+lab)
  try{
   const tune=d.prompt.rows.findIndex(a=>a.zone===64&&a.label.includes(card))
   const before=stateHash(d),steps=d.trace.steps.length
   assert.deepEqual(tuningOptions(d,1,tune),[])
   const sets=tuningOptions(d,0,tune)
   assert.deepEqual(sets.map(a=>a.slice().sort()).sort(),expected)
   assert.deepEqual(tuningOptions(d,0,tune),sets)
   assert.equal(commitTuning(d,1,{tune,plan}),false)
   assert.equal(commitTuning(d,0,{tune,plan:99}),false)
   assert.equal(stateHash(d),before)
   assert.equal(d.trace.steps.length,steps)
   assert.ok(commitTuning(d,0,{tune,plan}))
   assert.deepEqual(d.events.filter(e=>e.kind==='leave').map(e=>e.i).sort(),sets[plan].slice().sort())
   assert.equal(commitTuning(d,0,{tune,plan}),false)
   console.log('PASS',lab,sets[plan])
  }finally{d.destroy()}
 }
}
