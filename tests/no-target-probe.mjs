import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
registerHooks({load(url,ctx,next){
 const f=next(url,ctx)
 if(url.endsWith('/decks.mjs'))f.source=f.source.toString().replace('export function shuffled(d){','export function shuffled(d){return d;')
 return f
}})
const {Duel}=await import('../engine/engine.mjs')
const cyclone=100100516
for(const world of [1,2])for(const target of [false,true]){
 const d=new Duel(0,world,false,[cyclone,44095762].map(id=>({main:Array(39).fill(9365703).concat(id),extra:[],side:[]})))
 let mine=false,theirs=false,prompts=0
 try{
 for(let k=0;k<80&&d.turn<=5;k++){
  const {kind,rows:r,multi}=d.prompt
  const find=text=>r.findIndex(x=>x.label.startsWith(text))
  let i=0
  if(kind==='SELECT_IDLECMD'){
   if(!mine&&d.actor===0){mine=true;i=r.findIndex(x=>x.label.startsWith('盖放'))}
   else if(target&&!theirs&&d.actor===1){theirs=true;i=r.findIndex(x=>x.label.startsWith('盖放'))}
   else i=find('结束回合')
  }else if(kind==='SELECT_CHAIN'){
   if(r.some(x=>x.code===cyclone)){prompts++;assert(target,'invalid Cyclone prompt on turn '+d.turn)}
   i=find('不发动')
  }
  if(multi)i=Array.from({length:multi.min},(_,n)=>n)
  assert(d.answer(d.actor,i))
 }
 console.log(world,target,prompts)
 assert.equal(prompts>0,target)
 }finally{d.destroy()}
}
