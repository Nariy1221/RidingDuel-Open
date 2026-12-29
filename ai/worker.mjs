import {parentPort,workerData} from 'node:worker_threads'
import {currentPack} from '../server/pack.mjs'

// Card text must be available before loading the policy and engine.
currentPack.cn=workerData.cn
const {plan,replay}=await import('./plan.mjs')
const {decision}=await import('./decision.mjs')
const hard=workerData.difficulty==='hard'
const restraint=hard&&(await import('./restraint.mjs')).restraint
const planner=hard?(await import('./hard.mjs')).plan:plan
const apply=hard&&(await import('./expand.mjs')).apply
const selectDeck=hard&&(await import('./search.mjs')).selectDeck

// Each worker owns one seat for one duel. Only the game clock commits actions.
const m={guard:true,k:0,b:{},c:{},changes:[],last:0}
parentPort.on('message',({seq,view:v,local})=>{
 const q=v.prompt
 let ms
 if(hard&&m.last!==v.turn)m.k=m.neutral??0
 if(q.kind==='SELECT_IDLECMD'&&m.last!==v.turn){
  const r=planner(v,workerData)
  m.change=r.change
  m.k=r.k
  m.neutral=r.neutral
  m.patch=r.patch
  m.last=v.turn
  ms=r.ms
 }
 const a=decision(v,m,seq,{
  stall:local>100,
  vary:(w,i)=>local<=100&&m.change?replay(w,i,m):i,
  extend(w,i){
   if(!hard||local>100)return i
   if(m.patch)i=selectDeck(w,m,apply(w,m,i))
   return restraint(w,m,i)
  }
 })
 parentPort.postMessage({seq,a,ms})
})
parentPort.postMessage({ready:true})
