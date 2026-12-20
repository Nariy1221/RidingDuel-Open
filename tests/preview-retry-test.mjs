import assert from 'node:assert/strict'
import {Worker} from 'node:worker_threads'
import {scenario} from './lab.mjs'
import {Duel,stateHash} from '../engine/engine.mjs'
import {answerAttack,aimOptions} from '../server/rollbacks.mjs'
import {forecast} from '../server/timing-worker.mjs'
import {watchTiming,cancelTiming} from '../server/timing.mjs'

// Advance only the test clock. All replay decisions use the normal engine.
const answer=Duel.prototype.answer
function delayed(after,run){
 let elapsed=0
 Object.defineProperty(performance,'now',{configurable:true,value:()=>elapsed})
 Duel.prototype.answer=function(...args){
  if(after(this))elapsed+=4000
  return answer.apply(this,args)
 }
 try{return run()}finally{Duel.prototype.answer=answer;delete performance.now}
}
{
 const d=scenario('duelMany').duel
 try{
  const attack=d.prompt.rows.findIndex(r=>r.label.startsWith('攻击 '))
  for(let n=0;n<3;n++){
   assert.deepEqual(aimOptions(d,0,attack),[0,1,2])
   assert(d.answer(0,attack))
   assert(d.answer(0,d.prompt.rows.findIndex(r=>r.label==='取消')))
  }
  const hash=stateHash(d),command={attack,target:1}
  assert.equal(delayed(()=>true,()=>aimOptions(d,0,attack)),null)
  assert(!answerAttack(d,0,command))
  assert.equal(stateHash(d),hash)
  assert.deepEqual(aimOptions(d,0,attack),[0,1,2])
  assert(answerAttack(d,0,command))
  assert(!answerAttack(d,0,command))
  assert.deepEqual(d.events.filter(e=>e.kind==='declare').map(e=>e.j),[1])
  console.log('PASS repeated panel cancel, expired replay, retry, one declaration')
 }finally{d.destroy()}
}

// Hold worker messages to force cancellation and duplicate replies deterministically.
const pending=[],post=Worker.prototype.postMessage
Worker.prototype.postMessage=function(job){
 pending.push({job:structuredClone(job),emit:m=>this.emit('message',{id:job.id,...m})})
}
function rose(){
 const d=scenario('roseDouble').duel
 assert(d.answer(0,d.prompt.rows.findIndex(r=>r.code===50091196)))
 while(d.prompt.kind==='SELECT_CHAIN')assert(d.answer(d.actor,d.prompt.pass))
 return d
}
function slice(limit){
 const {job,emit}=pending.shift()
 let n=0
 const progress={}
 const checked=delayed(d=>d.prompt?.accel&&++n===limit,()=>forecast(job,m=>{emit(m);emit(m)},progress))
 console.log('slice',job.offset,checked,progress)
 emit({done:true,checked,...progress})
 return checked
}
try{
 const d=rose(),hash=stateHash(d),hits=[],notify=x=>hits.push(x.code)
 watchTiming(d,0,notify);watchTiming(d,0,notify)
 assert.equal(pending.length,1)
 assert.equal(slice(4),4)
 assert.equal(pending[0].job.offset,4)
 assert.equal(slice(Infinity),6)
 assert.equal(pending.length,0)
 watchTiming(d,0,notify)
 assert.equal(pending.length,0)
 assert.deepEqual(hits,[73580471])
 const fresh=[]
 watchTiming(d,0,x=>fresh.push(x.code))
 assert.deepEqual(fresh,[73580471])
 assert.equal(stateHash(d),hash)
 d.destroy()
 const stalled=rose()
 watchTiming(stalled,0,notify)
 for(let i=0;i<3;i++)pending.shift().emit({done:true,checked:0,complete:false})
 assert.equal(pending.length,0)
 watchTiming(stalled,0,notify)
 const late=pending.shift()
 cancelTiming(stalled)
 assert.equal(Atomics.load(late.job.stop,0),1)
 late.emit({index:2,code:42})
 late.emit({done:true,complete:false,checked:0})
 assert.equal(pending.length,0)
 assert.deepEqual(hits,[73580471])
 stalled.destroy()
 const moved=rose()
 watchTiming(moved,0,notify)
 const old=pending.shift()
 assert(moved.answer(0,0))
 old.emit({index:1,code:42})
 assert.deepEqual(hits,[73580471])
 assert.equal(Atomics.load(old.job.stop,0),1)
 moved.destroy()
 console.log('PASS partial resume, duplicate suppression, bounded retries, stale prompt and cancellation')
}finally{Worker.prototype.postMessage=post}

// Late worker hits can reach a mounted preview before the effect is activated.
// Exercise the actual socket branch and badge renderer, including duplicate hits.
{
 const {readFileSync}=await import('node:fs')
 const {runInNewContext}=await import('node:vm')
 const client=readFileSync(new URL('../client/client.js',import.meta.url),'utf8')
 const hint=readFileSync(new URL('../client/timing-hint.js',import.meta.url),'utf8').replace('export function','function')
 const receive=client.slice(client.indexOf('function receive(a){'),client.indexOf(" if(a.type==='accelPreview')"))+'}'
 const risk={link:1,code:100100078},code=73580471
 for(const pre of [true,false]){
  const prompt={rows:[{}, {code}]},badges=[]
  const small={dataset:{},textContent:'选择怪兽',classList:{add(){},remove(){}}}
  const top={querySelector:()=>small}
  const button={dataset:{},querySelector:()=>badges[0],append:b=>badges.push(b),
   closest:()=>({querySelector:()=>top}),classList:{contains:()=>false},matches:()=>true,
   setAttribute(){},addEventListener(){}}
  const packet={type:'timingHint',seq:7,index:1,code,risk,...pre?{activate:0}:{}}
  const ctx={game:{prompt},seq:7,connection:{pending:false},packet,name:String,
   document:{createElement:()=>({}),querySelector:()=>button}}
  runInNewContext(hint+'\n'+receive+'\nreceive({...packet,seq:6})',ctx)
  assert.equal(badges.length,0)
  runInNewContext('receive(packet);receive(packet)',ctx)
  assert.equal(badges.length,1)
  assert.equal(button.dataset.timing,pre?'pre73580471':'row1')
  assert.equal(pre?prompt.risks[code]:prompt.rows[1].missed,risk)
  assert.match(pre?button.title:small.textContent,/会错过效果发动时点/)
  if(pre)assert.equal(small.textContent,'选择怪兽')
 }
 console.log('PASS late preview and active timing badges, stale packets, duplicate delivery')
}
