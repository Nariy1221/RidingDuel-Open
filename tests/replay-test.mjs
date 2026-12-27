import {oldVersions,compatible} from './rules-version-test.mjs'
import assert from 'node:assert/strict'
import {Duel} from '../engine/engine.mjs'
import {decide} from '../ai/bot.mjs'
import {presets} from '../engine/decks.mjs'
import {verifyReplay} from '../engine/replay.mjs'
for(const first of [0,1]){
 const duel=new Duel(first,first+1,false,presets.slice(4,6),{record:true})
 try{
  assert(!duel.answer(1-duel.actor,0))
  assert.equal(duel.recording.steps.length,0)
  assert(!('recording' in duel.view(0)))
  while(duel.winner==null&&duel.recording.steps.length<1500){
   assert(duel.answer(duel.actor,decide(duel.view(duel.actor))))
  }
  assert.notEqual(duel.winner,null)
  const data=JSON.parse(JSON.stringify(duel.recording))
  const result=verifyReplay(data)
  assert.equal(result.winner,duel.winner)
  assert.equal(result.steps,data.steps.length)
  assert.throws(()=>verifyReplay({...data,rulesVersion:'0'.repeat(64)}),/版本/)
  assert.throws(()=>verifyReplay({...data,initial:'changed'}),/初始状态/)
  assert.throws(()=>verifyReplay({...data,winner:99}),/胜负/)
  const legacy={...data,rulesVersion:oldVersions[first]}
  if(compatible)assert.deepEqual(verifyReplay(legacy),result)
  else assert.throws(()=>verifyReplay(legacy),/版本/)
  data.steps[0].state='changed'
  if(compatible)assert.throws(()=>verifyReplay(legacy),/第 1 步/)
  assert.throws(()=>verifyReplay(data),/第 1 步/)
  data.schema=0
  assert.throws(()=>verifyReplay(data),/版本/)
 }finally{duel.destroy()}
}
console.log('PASS two shuffled duel recordings, every step, winner, drift and version rejection')
