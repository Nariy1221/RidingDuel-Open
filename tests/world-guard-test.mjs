import {registerHooks} from 'node:module'
import assert from 'node:assert/strict'
registerHooks({load(url,ctx,next){
 const f=next(url,ctx)
 if(url.endsWith('/decks.mjs'))f.source=f.source.toString().replace('export function shuffled(d){','export function shuffled(d){return d;')
 if(url.endsWith('/engine.mjs'))f.source=f.source.toString().replace('return {lp:Math.max','return {worldCard:q(8)[5]?.code,lp:Math.max')
 return f
}})
const {Duel}=await import('../engine/engine.mjs')
const hand=code=>({main:Array(40).fill(code),extra:[]})
for(const world of [1,2]){
 for(const choose of [0,1]){
  const d=new Duel(0,world,false,[{main:[...Array(34).fill(97021916),...Array(6).fill(25784595)],extra:[]},hand(9365703)])
  try{
   let done=false
   for(let k=0;k<15;k++){
    const {kind,rows:r}=d.prompt
    let i=0
    if(kind==='SELECT_IDLECMD')i=r.findIndex(x=>x.label.startsWith(k?'发动':'召唤'))
    if(kind==='SELECT_OPTION'){
     assert.deepEqual(r.map(x=>x.label),['等级上升 1 星','等级下降 1 星'])
     i=choose;done=true
    }
    assert(d.answer(d.actor,i))
    if(done)break
   }
   assert(done)
   assert.equal(d.view(0).sides[0].field[0].level,choose?3:5)
   console.log('PASS',world,choose,d.view(0).sides[0].field[0].level)
  }finally{d.destroy()}
 }
 for(const spell of [100100516,100100036]){
 const d=new Duel(0,world,false,[hand(spell),hand(44095762)])
 try{
 let set=false,activated=false,selected=false
 for(let k=0;k<50;k++){
  const {kind,rows:r,multi}=d.prompt
  let i=0
  if(kind==='SELECT_IDLECMD'){
   if(d.actor===1&&!set){i=r.findIndex(x=>x.label.startsWith('盖放'));set=true}
   else if(d.actor===0&&d.turn>=(spell===100100516?3:7)){i=r.findIndex(x=>x.label.startsWith('发动 高速魔法'));activated=true}
   else i=r.findIndex(x=>x.label==='结束回合')
  }else if(kind==='SELECT_CHAIN')i=r.findIndex(x=>x.label==='不发动')
  else if(kind==='SELECT_CARD'&&activated){
   assert.equal(r.filter(x=>x.zone===8).length,1)
   assert(!r.some(x=>x.slot===5))
   assert(r[0].enemy);selected=true
  }
  if(multi)i=Array.from({length:multi.min},(_,n)=>n)
  if(i===-1)throw Error(kind+JSON.stringify(r.map(x=>x.label)))
  assert(d.answer(d.actor,i))
  if(activated&&d.view(1).sides[1].grave.includes(44095762))break
 }
 assert((selected||spell===100100036)&&d.view(1).sides[1].grave.includes(44095762))
 for(const side of d.view(0).sides)assert.equal(side.worldCard,511600372+world)
 console.log('PASS field survived + set destroyed',world,spell)
 }finally{d.destroy()}
}

}
