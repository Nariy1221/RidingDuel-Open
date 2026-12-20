import {Worker} from 'node:worker_threads'
import {stateHash} from '../engine/engine.mjs'

const running=new Map(), cache=new WeakMap()
let worker,serial=0
function start(){
 worker=new Worker(new URL('./timing-worker.mjs',import.meta.url))
 worker.on('message',m=>{
  const entry=running.get(m.id)
  if(!entry)return
  if(m.done){
   running.delete(m.id)
   entry.listeners.clear()
   entry.done=true
   if(m.error)console.warn('timing preview',m.error)
   return
  }
  entry.hits.push(m)
  for(const fn of entry.listeners)fn(m)
 })
 worker.on('error',e=>console.warn('timing preview',e.message))
 worker.on('exit',()=>{worker=null;running.clear()})
 worker.unref()
}
start()
export function watchTiming(d,p,notify,choice){
 const q=d.prompt
 if(!d.trace||d.actor!==p||!q||d.links.length<1)return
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
  if(running.size>=6)return
  if(!worker)start()
  const id=++serial
  entry={hits:[],listeners:new Set()}
  entries.set(key,entry);running.set(id,entry)
  worker.postMessage({id,p,activate,choice,first:d.first,world:d.world,trace:d.trace,hash:stateHash(d)})
 }
 const send=({index,code,risk})=>notify({activate,index,code,risk,choice})
 entry.hits.forEach(send)
 if(!entry.done)entry.listeners.add(send)
}
