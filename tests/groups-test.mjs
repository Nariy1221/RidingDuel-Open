import {scenario} from './lab.mjs'
import assert from 'node:assert/strict'
for(const key of ['breaker','gone','defend','carpet','twins']){
 const {duel:d,next}=scenario(key==='gone'?'breaker':key)
 const events=[]
 function send(i){
  assert.ok(d.answer(d.actor,i))
  events.push(...d.events)
 }
 try{
  if(key==='breaker'||key==='gone'){
   send(0)
   const rows=d.view(0).prompt.rows
   assert.equal(rows[3].code,0)
   send(key==='breaker'?[1,3]:[0,1])
   assert.equal(d.actor,1)
   send(next(()=>assert.fail('missing Torrential Tribute')))
  }else if(key==='defend')send(d.prompt.pass)
  else{
   send([0,1])
   send(0)
   send(key==='twins'?2:0)
   for(let j=0;j<8&&['SELECT_POSITION','SELECT_PLACE'].includes(d.prompt.kind);j++)send(0)
   const monsters=d.view(0).sides[0].field.slice(0,5).filter(Boolean).map(c=>c.code)
   assert.deepEqual(monsters,[70902743,97021916,key==='twins'?97021916:5780210])
  }
  const result=events.find(e=>e.kind==='solving'&&e.stack.at(-1).targets.length===2)
  const ts=result.stack.at(-1).targets
  const gone=ts.filter(t=>t.gone)
  assert.equal(gone.length,key==='gone'?2:key==='defend'?0:1)
  if(key==='defend'){
   assert.equal(result.depth,1)
   assert.deepEqual(events.filter(e=>e.kind==='leave'&&e.why==='destroy').map(e=>e.i).sort(),[0,6])
  }else{
   assert.deepEqual(events.find(e=>e.kind==='resolve'&&e.link===2).remaining[0].targets,ts)
   assert.equal(gone[0].outcome,['twins','carpet'].includes(key)?'已复活':'已破坏')
  }
  if(key==='twins')assert.deepEqual(ts.map(t=>[t.originalSlot,t.slot]),[[2,1],[0,0]])
  if(key==='breaker')assert.equal(ts.find(t=>t.zone===8).publicCode,0)
  console.log('PASS',key)
 }finally{d.destroy()}
}
