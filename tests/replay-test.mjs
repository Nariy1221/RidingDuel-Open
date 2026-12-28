import {oldVersions,compatible} from './rules-version-test.mjs'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {Duel,stateHash} from '../engine/engine.mjs'
import {decide} from '../ai/bot.mjs'
import {presets,catalog} from '../engine/decks.mjs'
import {verifyReplay} from '../engine/replay.mjs'
const originalDigest=d=>createHash('sha256').update(JSON.stringify([d.view(0),d.view(1)])).digest('hex')
for(const first of [0,1]){
 const duel=new Duel(first,first+1,false,presets.slice(4,6),{record:true})
 try{
  assert(!duel.answer(1-duel.actor,0))
  assert.equal(duel.recording.steps.length,0)
  assert(!('recording' in duel.view(0)))
  const initial=originalDigest(duel),states=[]
  const q=duel.prompt
  const baseline=stateHash(duel)
  const saved=structuredClone(q)
  q.title='alternate translation'
  q.rows[0].label='renamed'
  q.rows[0].effect='presentation only'
  assert.equal(stateHash(duel),baseline)
  // Even a one-option opening must exercise command order. Keep labels identical.
  const row=q.rows[0]
  q.rows=[row,{...row,data:{...row.data,type:-1}}]
  const ordered=stateHash(duel)
  q.rows.reverse()
  assert.notEqual(stateHash(duel),ordered)
  q.rows=structuredClone(saved.rows)
  q.rows[0].data.type=-1
  assert.notEqual(stateHash(duel),baseline)
  Object.assign(q,saved)
  assert.equal(stateHash(duel),baseline)
  assert.notEqual(stateHash(duel,[0,[1,2]]),stateHash(duel,[0,[2,1]]))
  while(duel.winner==null&&duel.recording.steps.length<1500){
   assert(duel.answer(duel.actor,decide(duel.view(duel.actor))))
   states.push(originalDigest(duel))
  }
  assert.notEqual(duel.winner,null)
  const data=JSON.parse(JSON.stringify(duel.recording))
  const result=verifyReplay(data)
  if(compatible){
   const previous={...data,rulesVersion:'07f60c25fe5e68bdeecdbeac9bb2f40fb5fd72965cc03891a0bc646156d8914e'}
   assert.deepEqual(verifyReplay(previous),result)
   assert.throws(()=>verifyReplay({...previous,initial:'changed'}),/初始状态/)
  }
  assert.equal(result.winner,duel.winner)
  assert.equal(result.steps,data.steps.length)
  assert.throws(()=>verifyReplay({...data,rulesVersion:'0'.repeat(64)}),/版本/)
  assert.throws(()=>verifyReplay({...data,initial:'changed'}),/初始状态/)
  assert.throws(()=>verifyReplay({...data,winner:99}),/胜负/)
  assert.equal(data.schema,2)
  assert.throws(()=>verifyReplay({...data,schema:1}),/版本/)
  assert.throws(()=>verifyReplay({...data,rulesVersion:oldVersions[first]}),/版本/)
  const names=new Map(Object.values(catalog).map(card=>[card,card.name]))
  try{
   for(const card of names.keys())card.name='另一份本地卡文'
   assert.deepEqual(verifyReplay(data),result)
  }finally{for(const [card,name] of names)card.name=name}
  const legacy={...data,schema:1,rulesVersion:oldVersions[first],initial,
   steps:data.steps.map((step,i)=>({...step,state:states[i]}))}
  if(compatible)assert.deepEqual(verifyReplay(legacy),result)
  else assert.throws(()=>verifyReplay(legacy),/版本/)
  data.steps[0].state='changed'
  legacy.steps[0].state='changed'
  if(compatible)assert.throws(()=>verifyReplay(legacy),/第 1 步/)
  assert.throws(()=>verifyReplay(data),/第 1 步/)
  data.schema=0
  assert.throws(()=>verifyReplay(data),/版本/)
 }finally{duel.destroy()}
}
console.log('PASS two shuffled duel recordings, every step, winner, drift and version rejection')
