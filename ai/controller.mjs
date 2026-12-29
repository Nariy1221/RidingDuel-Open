import {currentPack} from '../server/pack.mjs'
import {Worker} from 'node:worker_threads'
import {decide} from './bot.mjs'

// No art assets, shuffle seed, opponent list or game trace in the worker.
function spawn({main,extra},difficulty){
 const env={...process.env}
 delete env.RD_PACK
 delete env.RD_MODEL_PACK
 delete env.RD_DEV
 return new Worker(new URL('./worker.mjs',import.meta.url),{workerData:{main,extra,difficulty,cn:currentPack.cn},env})
}

export function computer(seat,list,{difficulty='normal',start=spawn,now=()=>performance.now(),report=reason=>console.warn('电脑切换至原版',reason)}={}){
 let worker,pending,closed=false
 function stop(){
  clearTimeout(pending?.timer)
  worker?.terminate()
  worker=null
 }
 function fail(reason){
  // The worker may have updated its plan for an uncommitted action. Keep
  // the original bot for the rest of this duel rather than reuse that plan.
  stop()
  report(reason)
 }
 try{
  const w=worker=start(list,difficulty)
  w.on('error',()=>{if(worker===w)fail('worker error')})
  w.on('exit',()=>{if(worker===w)fail('worker exit')})
  w.on('message',({seq,a,ms})=>{
   if(worker!==w||!pending||pending.seq!==seq||pending.done)return
   if(now()>=pending.deadline)return fail('timeout')
   clearTimeout(pending.timer)
   Object.assign(pending,{done:true,a,ms})
  })
 }catch{fail('startup')}
 return {
  close(){closed=true;stop();pending=null},
  get ready(){return !!pending&&(!worker||pending.done||now()>=pending.deadline)},
  get planMs(){return pending?.ms},
  prepare(duel,seq,local,v){
   if(closed||duel.actor!==seat||v.actor!==seat||!v.prompt)return
   if(pending)fail('overlap')
   pending={duel,seq,prompt:duel.prompt,deadline:now()+1000}
   if(!worker)return
   const {first,active,turn,phase,actor,world,sides,prompt,links,closedChain,attack,summoning}=v
   const view={first,active,turn,phase,actor,world,sides,prompt,links,closedChain,attack,summoning}
   pending.timer=setTimeout(()=>fail('timeout'),1000)
   try{worker.postMessage({seq,local,view})}catch{fail('dispatch')}
  },
  // Only the game clock can commit. The message handler never touches the duel.
  play(duel,seq){
   if(duel.actor!==seat||duel.winner!=null||!pending||pending.duel!==duel||
      pending.seq!==seq||pending.prompt!==duel.prompt)return false
   if(worker&&!pending.done){
    if(now()<pending.deadline)return false
    fail('timeout')
   }
   const a=pending.a
   pending=null
   if(worker){
    if(duel.answer(seat,a))return true
    fail('invalid reply')
   }
   if(!duel.answer(seat,decide(duel.view(seat))))throw Error('电脑操作失败')
   return true
  }
 }
}
