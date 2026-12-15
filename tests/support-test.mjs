import {registerHooks} from 'node:module'
import assert from 'node:assert/strict'
registerHooks({load(url,ctx,next){
 const f=next(url,ctx)
 if(url.endsWith('/decks.mjs'))f.source=f.source.toString().replace('export function shuffled(d){','export function shuffled(d){return d;')
 return f
}})
const {Duel}=await import('../engine/engine.mjs')
const {presets}=await import('../engine/decks.mjs')
const decks=presets.slice(4).map((d,p)=>{
 const main=d.main.slice(),hand=p?[40975574,52589809,44095762,41197012,100100023,100100032]:[11069680,97268402,44095762,53582587,100100023,100100032]
 for(const id of hand){assert(main.includes(id));main.splice(main.indexOf(id),1)}
 return {...d,main:main.concat(hand.reverse())}
})
for(const p of [0,1]){
 const d=new Duel(p,2,false,decks)
 const target=p?66141736:77075360
 try{
 for(let k=0;k<35;k++){
 const {kind,rows:r,multi}=d.prompt
 const s=d.view(p).sides[p],has=id=>s.field.some(c=>c?.code===id)
 if(has(target)&&s.field.filter(Boolean).length>=(p?2:5))break
 let i=0
 const find=(...codes)=>codes.map(id=>r.findIndex(x=>x.code===id)).find(j=>j>=0)??0
 if(kind==='SELECT_IDLECMD'){
  if(p)i=has(40975574)?find(target):find(40975574)
  else i=has(63977008)?find(target):s.hand.includes(63977008)?find(63977008):r.findIndex(x=>x.code===11069680&&x.label.startsWith('发动'))
 }else if(kind==='SELECT_CARD')i=p?find(52589809,40975574):find(11069680,63977008,97268402)
 else if(kind==='SELECT_CHAIN')i=find(target,63977008,40975574,11069680)
 else if(kind==='SELECT_PLACE')i=r.findIndex(x=>x.place>=0)
 if(multi)i=Array.from({length:multi.min},(_,n)=>n)
 console.log(p,kind,i,r[i]?.label,r.slice(0,4).map(x=>x.label).join('/'))
 assert(d.answer(d.actor,i))
 }
 const field=d.view(p).sides[p].field.filter(Boolean).map(c=>c.code)
 assert(field.includes(target)&&field.length>=(p?2:5))
 assert.deepEqual(d.errors,[])
 console.log('PASS',field)
 }finally{d.destroy()}
}
