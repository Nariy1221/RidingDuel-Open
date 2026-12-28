// Per-answer presentation log. Stay outside Duel.view(), state hashes and shared movie events.
export class HandMoves{
 constructor(hands){
  this.hands=hands
  this.entries=[]
 }
 gain(p,at,link,from,cards){
  const hand=this.hands[p]
  const items=cards.map(({code,index=hand.length})=>{
   hand.splice(index,0,code)
   return {code,index}
  })
  if(items.length)this.entries.push({p,at,link,from,items,hand:hand.slice()})
 }
 move(m,first,at,link){
  const a=m.from,b=m.to
  if(a.location===2)this.hands[a.controller^first].splice(a.sequence,1)
  if(b.location!==2)return
  const from={zone:a.location,p:a.controller^first}
  if(a.location===4||a.location===8)from.slot=a.sequence+(a.location===8?5:0)
  this.gain(b.controller^first,at,link,from,[{code:m.card,index:b.sequence}])
 }
 confirm(cards,first,at,link){
  for(const c of cards){
   if(c.location!==2)continue
   const entry=this.entries.findLast(x=>x.p===(c.controller^first)&&x.link===link&&!x.from.draw&&
    x.items.some(a=>a.code===c.code&&a.index===c.sequence&&!a.public))
   if(entry){
    entry.at=at
    entry.items.find(a=>a.code===c.code&&a.index===c.sequence).public=true
   }
  }
 }
 forSeat(seat){
  return this.entries.map(({p,at,link,from,items,hand})=>{
   const move={p,at,link,from,items:items.map(({code,index,public:shown})=>
    p===seat?{code,index,public:shown}:shown?{code,public:true}:{})}
   if(p===seat)move.hand=hand
   return move
  })
 }
}
export function handView(duel,seat){
 return duel.handMoves?.entries.length?{handMoves:duel.handMoves.forSeat(seat)}:{}
}
