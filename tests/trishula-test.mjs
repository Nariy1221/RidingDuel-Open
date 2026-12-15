import {registerHooks} from 'node:module'
import assert from 'node:assert/strict'
registerHooks({load(url,ctx,next){
 const f=next(url,ctx)
 if(url.endsWith('/engine.mjs'))f.source=f.source.toString()
 .replace('return {lp:Math.max','return {worldCard:q(8)[5]?.code,lp:Math.max')
 .replace('const choice=choices[p^first]',`if(!p)[63977008,9365703,91152256].forEach((id,i)=>add(id,4,i,1))
 else if(globalThis.target)add(91152256,4,0,1)
 const choice=choices[p^first]`)
 return f
}})
const {Duel}=await import('../engine/engine.mjs')
const {catalog}=await import('../engine/decks.mjs')
const {category,problems}=await import('../editor/deck-format.mjs')
assert.equal(category({type:0x80002,speed:true}),'')
for(const id of [511600373,511600374,513000016]){
 const deck={main:[id],extra:[],side:[]}
 assert(problems(deck,catalog).some(t=>t.includes('场地区')))
 assert.throws(()=>new Duel(0,1,false,[deck]),/场地区/)
}
// An ordinary field spell outside the editor pool must also fail at engine entry.
assert.throws(()=>new Duel(0,2,false,[{main:[47355498],extra:[]}]),/场地区/)
const hand={main:Array(40).fill(9365703),extra:[52687916]}
for(const world of [1,2])for(const target of [true,false]){
 globalThis.target=target
 const d=new Duel(0,world,false,[hand,hand])
 let selected=false
 try{
 for(let j=0;j<20;j++){
  const {kind,rows}=d.prompt
  if(kind==='SELECT_CARD'){
   assert(target)
   assert.deepEqual(rows.map(r=>r.code),[91152256])
   selected=true
  }
  if(!target)assert.notEqual(kind,'SELECT_YESNO')
  if(j&&kind==='SELECT_IDLECMD')break
  let i=kind==='SELECT_IDLECMD'?rows.findIndex(x=>x.zone===64):0
  if(kind==='SELECT_UNSELECT_CARD')i=rows.findIndex(x=>/^(选择|确认)/.test(x.label))
  assert(d.answer(d.actor,i))
 }
 const [a,b]=d.view(0).sides
 assert.equal(selected,target)
 assert.equal(a.field[0].code,52687916)
 assert.equal(b.hand_size,4)
 assert(!b.field[0])
 for(const side of [a,b])assert.equal(side.worldCard,511600372+world)
 assert.deepEqual(d.errors,[])
 console.log('PASS Trishula',world,target)
 }finally{d.destroy()}
}
