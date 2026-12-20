import assert from 'node:assert/strict'
import {scenario} from './lab.mjs'
import {aimOptions,answerAttack} from '../server/rollbacks.mjs'
import {stateHash} from '../engine/engine.mjs'
for(const [id,targets] of [['duelMany',[0,1,2]],['raid',[-1]],['guard',[0]],['mixed',[-1,0]],['bypass',[-1]],['rewind',[0]],['repeatHit',[0,1]],['shield',[0]]]){
 for(const target of targets){
  const s=scenario(id),d=s.duel
  try{
   const attack=d.prompt.rows.findIndex(r=>r.label.startsWith('攻击 '))
   const hash=stateHash(d)
   assert.deepEqual(aimOptions(d,1,attack),[])
   assert.deepEqual(aimOptions(d,0,attack).sort(),targets)
   assert.deepEqual(aimOptions(d,0,attack).sort(),targets)
   assert.equal(answerAttack(d,1,{attack,target}),false)
   assert.equal(answerAttack(d,0,{attack,target:4}),false)
   assert.equal(stateHash(d),hash)
   assert.ok(answerAttack(d,0,{attack,target}))
   assert.deepEqual(d.events.filter(e=>e.kind==='declare').map(e=>e.j),[target])
   assert.equal(answerAttack(d,0,{attack,target}),false)
   console.log('PASS',id,target)
  }finally{d.destroy()}
 }
}
