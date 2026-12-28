const pile=z=>[1,16,32,64].includes(z)
const visible=s=>s.location===16||[4,8,32].includes(s.location)&&!!(s.position&5)

// Per-answer presentation log. Stay outside Duel.view(), state hashes and shared movie events.
export class HandMoves{
 constructor(hands){
  this.hands=hands
  this.entries=[]
  this.zones=[]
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
  // Only crossings between piles and field returns need a new visual.
  // The hand, summon, material and ordinary destruction paths already own theirs.
  const field=[4,8].includes(a.location)
  const returning=field&&[1,64].includes(b.location)&&!(m.reason&(1|2|8))
  if(returning||pile(a.location)&&pile(b.location)&&a.location!==b.location){
   const from={p:a.controller^first,zone:a.location}
   if(field)from.slot=a.sequence+(a.location===8?5:0)
   const to={p:b.controller^first,zone:b.location}
   // No deck order, hidden codes or private selection indices on the wire.
   this.zones.push({at,link,from,to,code:visible(a)||visible(b)?m.card:0})
  }
  if(a.location===2){
   const p=a.controller^first,hand=this.hands[p],index=a.sequence
   const [code]=hand.splice(index,1)
   // Indices refer to the hand immediately before each MOVE, not the final hand.
   this.entries.push({p,at,link,out:true,from:{zone:2,p},
    items:[{code,index,to:b.location,reason:m.reason}],hand:hand.slice()})
  }
  if(b.location!==2)return
  const from={zone:a.location,p:a.controller^first}
  if(a.location===4||a.location===8)from.slot=a.sequence+(a.location===8?5:0)
  this.gain(b.controller^first,at,link,from,[{code:m.card,index:b.sequence}])
 }
 confirm(cards,first,at,link){
  for(const c of cards){
   if(c.location!==2)continue
   const entry=this.entries.findLast(x=>x.p===(c.controller^first)&&x.link===link&&!x.out&&!x.from.draw&&
    x.items.some(a=>a.code===c.code&&a.index===c.sequence&&!a.public))
   if(entry){
    entry.at=at
    entry.items.find(a=>a.code===c.code&&a.index===c.sequence).public=true
   }
  }
 }
 forSeat(seat){
  // A face-down play must never expose the identity or position of a hand card.
  return this.entries.filter(m=>!m.out||m.p===seat).map(entry=>{
   if(entry.out)return entry
   const {p,at,link,from,items,hand}=entry
   const move={p,at,link,from,items:items.map(({code,index,public:shown})=>
    p===seat?{code,index,public:shown}:shown?{code,public:true}:{})}
   if(p===seat)move.hand=hand
   return move
  })
 }
}
export function handView(duel,seat){
 const handMoves=duel.handMoves?.forSeat(seat)
 const zoneMoves=duel.handMoves?.zones
 return {...(handMoves?.length?{handMoves}:{}),...(zoneMoves?.length?{zoneMoves}:{})}
}
