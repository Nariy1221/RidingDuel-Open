// Presentation metadata stays outside Duel.view and replay state hashes.
// No card IDs or private indices are needed to render these public transitions.
export function departureKind(reason,to){
 if(reason&1)return 'destroy'
 if(reason&8)return 'material'
 if(reason&2)return 'tribute'
 if(to===16)return 'grave'
 if(to===32)return 'banish'
 if([1,2,64].includes(to))return 'return'
 if(to===4)return 'control'
}
export function visibleEvents(duel){
 return duel.events.map((event,index)=>{
  const visual=duel.visualMoves?.get(index)
  return visual?{...event,visual}:event
 })
}

// Coordinates only. Never forward a core hint or a hidden card identifier.
export function battleRisk(message,first){
 const a=message.card,b=message.target
 if(!b||a.location!==4||b.location!==4)return []
 const guard=!!(b.position&12),points=guard?b.defense:b.attack
 const losing=[]
 if(!guard&&a.attack<=points&&points>0)losing.push(a)
 if(a.attack>points||(!guard&&a.attack===points&&points>0))losing.push(b)
 return losing.map(c=>({p:c.controller^first,i:c.sequence,prevented:c.destroyed===false}))
}
export function signal(duel,index,key,value){
 const visual=duel.visualMoves.get(index)??{}
 const list=visual[key]??=[]
 if(!list.some(x=>x.p===value.p&&x.i===value.i))list.push(value)
 duel.visualMoves.set(index,visual)
}
