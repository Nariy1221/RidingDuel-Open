import assert from 'node:assert/strict'
import {scenario} from '../tests/lab.mjs'
import {Duel,stateHash} from '../engine/engine.mjs'
import {tuningOptions,commitTuning} from '../server/rollbacks.mjs'
for(const mode of ['normal','branch','replay']){
 const {duel:d,next}=scenario('roseDouble')
 d.answer(0,d.prompt.rows.findIndex(r=>r.code===50091196))
 while(d.actor===1&&d.prompt.kind!=='SELECT_IDLECMD')d.answer(1,next(()=>0))
 const index=d.prompt.rows.findIndex(r=>r.code===73580471),hash=stateHash(d)
 const destroy=Duel.prototype.destroy,answer=Duel.prototype.answer
 let elapsed=0,tries=0
 Object.defineProperty(performance,'now',{configurable:true,value:()=>elapsed})
 Duel.prototype.destroy=function(){if(++tries===4&&mode==='branch')elapsed+=4100;return destroy.call(this)}
 Duel.prototype.answer=function(...args){if(tries===3&&mode==='replay')elapsed+=1850;return answer.apply(this,args)}
 try{
  const steps=d.trace.steps.length
  const expected=[[1,3,4,2]]
  assert.deepEqual(tuningOptions(d,1,index,1),[])
  const first=tuningOptions(d,0,index,1),done=tries
  assert.deepEqual(first,mode==='normal'?expected:null)
  if(first===null)assert.equal(commitTuning(d,0,{tune:index,plan:0,request:1}),false)
  assert.deepEqual(tuningOptions(d,0,index,2),expected)
  assert.equal(tries,mode==='replay'?7:6)
  const cmd={tune:index,plan:0,request:2}
  assert.equal(commitTuning(d,0,{...cmd,request:1}),false)
  assert.equal(commitTuning(d,0,{tune:index,plan:0}),false)
  assert.equal(commitTuning(d,1,cmd),false)
  assert.equal(stateHash(d),hash)
  assert.equal(d.trace.steps.length,steps)
  assert(commitTuning(d,0,cmd))
  assert.equal(commitTuning(d,0,cmd),false)
  while(['SELECT_PLACE','SELECT_POSITION'].includes(d.prompt.kind))assert(d.answer(0,0))
  assert(d.events.some(e=>e.missedEffects))
  assert(d.view(0).sides.some(s=>s.field.slice(0,5).some(c=>c?.code===73580471)))
  console.log('PASS',mode,{first,done,tries})
 }finally{
  delete performance.now;Duel.prototype.destroy=destroy;Duel.prototype.answer=answer;d.destroy()
 }
}
