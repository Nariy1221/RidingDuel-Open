// A later packet must not replace the source or the landing frame of a move.
// Vehicle samples and connection traffic still bypass the presentation queue.
export function hasMovement(g){
 return !!(g.frames?.length||g.zoneMoves?.length||g.handMoves?.length||
  g.events?.some(e=>e.kind==='arrival'||e.kind==='leave'&&(e.why!=='resolved'||e.visual)))
}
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
  const item={state:a,hints:[],moving:hasMovement(a.game)}
  if(current&&(current.moving||item.moving||queue.length)){
   sample(a)
   queue.push(item)
  }else present(item)
 }
 return {receive,reset,get waiting(){return queue.length>0}}
}
