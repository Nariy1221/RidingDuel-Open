import {report} from './diagnostics.mjs'
import {Worker} from 'node:worker_threads'
import {stateHash} from '../engine/engine.mjs'

const running=new Map(), cache=new WeakMap()
let worker,serial=0
function deliver(entry,fn,hit){
 let seen=entry.delivered.get(fn)
 if(!seen){seen=new Set();entry.delivered.set(fn,seen)}
 if(seen.has(hit.index))return
 seen.add(hit.index)
 fn(hit)
}
function detach(entry){
 running.delete(entry.id)
 entry.listeners.clear()
 entry.id=null
 entry.job=null
}
function cancel(entry){
 Atomics.store(entry.job.stop,0,1)
 detach(entry)
}
export function cancelTiming(d){
 if(!d)return
 for(const entry of running.values())if(entry.duel===d)cancel(entry)
}
function dispatch(entry){
 entry.id=++serial
 running.set(entry.id,entry)
 worker.postMessage({...entry.job,id:entry.id,offset:entry.checked})
}
function previewFailure(error){
 report('无法预判部分卡片的发动时机。','不影响实际结算，请以游戏中的操作提示为准。',{raw:['timing preview',error]})
}
function start(){
 worker=new Worker(new URL('./timing-worker.mjs',import.meta.url))
 worker.on('message',m=>{
  const entry=running.get(m.id)
  if(!entry)return
  const {duel,prompt}=entry
  if(!duel.h||duel.prompt!==prompt||duel.actor!==entry.job.p)return cancel(entry)
  if(m.done){
   entry.checked=m.checked??entry.checked
   entry.complete=m.complete===true&&entry.checked===m.total
   if(!entry.complete&&!m.error&&entry.retries>0){
    // Requeue behind other seats. Never replay already checked candidates.
    entry.retries--
    running.delete(m.id)
    dispatch(entry)
   }else{
    detach(entry)
    if(m.error)previewFailure(m.error)
   }
   return
  }
  if(entry.hits.has(m.index))return
  const {activate,choice}=entry.job
  const hit={activate,index:m.index,code:m.code,risk:m.risk,choice}
  entry.hits.set(m.index,hit)
  for(const fn of entry.listeners)deliver(entry,fn,hit)
 })
 worker.on('error',previewFailure)
 worker.on('exit',()=>{
  worker=null
  for(const entry of running.values())detach(entry)
 })
 worker.unref()
}
start()
export function watchTiming(d,p,notify,choice){
 const q=d.prompt
 if(!d.h||!d.trace||d.actor!==p||!q||d.links.length<1)return
 let activate
 if(q.multi){
  if(q.kind!=='SELECT_CARD'||q.multi.sum||d.links.length<2||!Array.isArray(choice)||
     choice.length<q.multi.min||choice.length>q.multi.max||!choice.length||choice.length!==new Set(choice).size||
     choice.some(i=>!Number.isInteger(i)||i<0||i>=q.multi.count||q.rows[i]?.enemy||q.rows[i]?.zone!==16))return
 }else if(choice!==undefined)return
 else if(q.kind==='SELECT_CHAIN'&&!q.trigger){
  activate=q.rows.findIndex(r=>r.code===50091196)
  if(activate<0)return
 }else if(q.kind!=='SELECT_CARD'||q.multi||!(q.accel?d.resolvingLink>1:d.links.length>1&&q.rows.some(r=>r.zone===16&&!r.enemy)))return
 if(!cache.has(q))cache.set(q,new Map())
 const entries=cache.get(q),key=choice?.join(',')??'single'
 let entry=entries.get(key)
 if(!entry){
  entry={duel:d,prompt:q,hits:new Map(),listeners:new Set(),delivered:new WeakMap(),checked:0,complete:false}
  entries.set(key,entry)
 }
 if(entry.listeners.has(notify))return
 entry.hits.forEach(hit=>deliver(entry,notify,hit))
 if(entry.complete)return
 if(!entry.id){
  if(running.size>=6)return
  if(!worker)start()
  entry.retries=2
  entry.job={p,activate,choice,first:d.first,world:d.world,trace:d.trace,hash:stateHash(d),
   stop:new Int32Array(new SharedArrayBuffer(4))}
  dispatch(entry)
 }
 entry.listeners.add(notify)
}
