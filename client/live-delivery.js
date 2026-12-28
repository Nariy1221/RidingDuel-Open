import {hasDestruction} from '../racing/beats.mjs'

// Live scenes normally allow a later decision to supersede an animation.
// A destruction is different: both its source board and the resulting empty
// slots must be presented in order. Do not block vehicle or connection traffic.
export function liveDelivery(apply,sample){
 let current=null
 const queue=[]
 function reset(){
  current=null
  queue.length=0
 }
 function present(item){
  current=item
  const result=apply(item.state)
  for(const hint of item.hints)apply(hint)
  const finish=()=>{
   if(current!==item)return
   current=null
   if(queue.length)present(queue.shift())
  }
  if(result?.then)result.then(finish,finish)
  else finish()
 }
 function receive(a){
  if(a.type==='timingHint'){
   const owner=queue.find(item=>item.state.seq===a.seq)
   if(owner){owner.hints.push(a);return}
  }
  if(a.type!=='state')return apply(a)
  if(!a.game||!a.online.every(Boolean)||!['duel','end'].includes(a.stage)){
   reset()
   return apply(a)
  }
  // A reply check or a room status refresh carries no new presentation.
  if(current?.state.seq===a.seq)return apply(a)
  const pending=queue.at(-1)
  if(pending?.state.seq===a.seq){
   // Keep the original events. Reply checks carry an empty event list.
   if(a.reply)pending.state.reply=a.reply
   pending.state.reset=a.reset
   return
  }
  const item={state:a,hints:[],destroy:hasDestruction(a.game.events)}
  if(current&&(current.destroy||item.destroy||queue.length)){
   sample(a)
   queue.push(item)
  }else present(item)
 }
 return {receive,reset,get waiting(){return queue.length>0}}
}
