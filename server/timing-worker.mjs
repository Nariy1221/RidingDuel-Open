import {parentPort} from 'node:worker_threads'
import {Duel,stateHash} from '../engine/engine.mjs'

// Hypothesis: no additional responses. Stop at any unrelated decision.
function simulate(t,p,index,choice,report){
 const rows=t.prompt.rows,link=t.links.at(-1)?.link
 const bySlot=new Map(choice?.map(i=>[rows[i].slot,i]))
 const moved=new Map()
 const row=t.prompt.rows[index]
 const arrived=new Set()
 if(!row||!t.answer(p,choice??index))return
 for(let n=0;n<22;n++){
  for(const e of t.events){
   if(e.kind==='arrival'&&(e.extra||e.revived)&&e.p===p)arrived.add(e.i)
   if(choice){
    if(e.revivedTarget?.link===link&&e.p===p)moved.set(e.i,e.revivedTarget)
    if(e.kind==='leave'&&e.p===p)moved.delete(e.i)
    for(const x of e.missedEffects||[]){
     const target=moved.get(x.i),i=bySlot.get(target?.originalSlot)
     if(e.stack&&x.zone===4&&x.p===p&&rows[i]?.code===x.code)
      report({index:i,code:x.code,risk:{link:e.link,code:e.stack.at(-1).code}})
    }
    continue
   }
   if(e.stack&&e.missedEffects?.some(x=>x.p===p&&x.zone===4&&x.code===row.code&&arrived.has(x.i)))
    return {link:e.link,code:e.stack.at(-1).code}
  }
  const q=t.prompt
  if(!q||t.winner!=null)return
  let i=-1
  if(q.kind==='SELECT_CHAIN'&&q.pass>=0&&!q.trigger)i=q.pass
  else if(t.actor===p){
   if(q.kind==='SELECT_UNSELECT_CARD'&&row.zone===64)i=q.rows.findIndex(r=>r.label==='确认素材'||r.label.startsWith('选择 '))
   if(['SELECT_PLACE','SELECT_POSITION'].includes(q.kind))i=0
  }
  if(i<0||!t.answer(t.actor,i))return
 }
}
export function forecast({first,world,trace,hash,p,activate,choice,offset=0,stop},report,progress={}){
 progress.complete=false
 // The browser can be rendering both seats on the CPU. Charge only time
 // spent computing previews, with a hard wall-time limit for stale work.
 const start=performance.now(),cpu=process.threadCpuUsage?.()
 const expired=()=>{
  if(stop&&Atomics.load(stop,0))return true
  const elapsed=performance.now()-start
  if(elapsed<1100)return false
  if(!cpu||elapsed>=3300)return true
  const {user,system}=process.threadCpuUsage(cpu)
  return user+system>=1100000
 }
 // The cursor counts eligible rows, not their original prompt indices.
 let rows,checked=offset
 for(let j=offset;!rows||j<rows.length;j++){
  if(expired())return checked
  const t=new Duel(first,world,false,[],{setup:trace})
  try{
   for(const [seat,i] of trace.steps)if(expired()||!t.answer(seat,i))return checked
   if(t.actor!==p||stateHash(t)!==hash)return checked
   if(activate!=null){
    if(!t.answer(p,activate))return checked
    for(let k=0;k<10&&t.prompt?.kind==='SELECT_CHAIN'&&t.prompt.pass>=0;k++)
     if(!t.answer(t.actor,t.prompt.pass))return checked
    if(t.actor!==p||!t.prompt?.accel)return checked
   }
   if(choice){
    simulate(t,p,choice[0],choice,report)
    progress.total=1
    progress.complete=true
    return 1
   }
   rows??=t.prompt.rows.map((r,index)=>({index,code:r.code,zone:r.zone,enemy:r.enemy}))
    .filter(r=>r.code&&!r.enemy&&r.zone===(t.prompt.accel?64:16))
   progress.total=rows.length
   if(!rows[j])break
   const {index,code}=rows[j]
   const risk=simulate(t,p,index)
   checked++
   if(risk)report({index,code,risk})
  }finally{t.destroy()}
 }
 progress.complete=checked===rows.length
 return checked
}
parentPort?.on('message',job=>{
 const start=performance.now()
 try{
  const progress={}
  const checked=forecast(job,r=>parentPort.postMessage({id:job.id,...r}),progress)
  // done ends this worker slice. Only complete closes the entire forecast.
  parentPort.postMessage({id:job.id,done:true,checked,...progress,ms:performance.now()-start})
 }catch(e){parentPort.postMessage({id:job.id,done:true,complete:false,error:String(e)})}
})
