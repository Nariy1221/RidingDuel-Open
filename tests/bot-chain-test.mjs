import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'

import {Duel} from '../engine/engine.mjs'
import {decide} from '../ai/bot.mjs'

// Reproduce the original 4054 duel with the production policy on both seats.
const old=process.env.RD_DEV
process.env.RD_DEV='1'
let state=createHash('sha256').update('full-4054').digest().readUInt32LE()
const next=()=>state=(Math.imul(state,1664525)+1013904223)>>>0
// Freeze the original inputs at 81abaee. Preset edits must not silently remove the response window.
const original=[
 {"main":[11069680,11069680,11069680,63977008,63977008,63977008,53855409,53855409,53855409,9742784,9742784,37799519,37799519,77202120,97682931,62125438,63184227,20932152,9365703,57421866,97268402,97268402,67441435,23571046,56410040,15310033,84749824,44095762,97077563,97077563,53582587,27551,100100084,100100084,100100084,100100032,100100001,100100102,100100023,100100516],"extra":[77075360,77075360,60800381,37675907,90953320,50091196,29071332,64880894,44508094,30983281,73580471,74892653,52687916,24696097,35952884]},
 {"main":[62991792,62991792,62991792,25784595,25784595,25784595,34761841,34761841,34761841,40975574,40975574,98396890,98396890,77360173,77360173,52589809,52589809,52589809,97021916,5780210,89127526,54343893,54343893,19665973,19665973,50056656,50056656,5376159,41197012,41197012,18634367,97077563,44095762,100100023,100100023,100100102,100100032,100100516,100100019,100100078],"extra":[66141736,66141736,66141736,70902743,70902743,87451661,87451661,80666118,9753964,9753964,62242678,97489701,99585850,16172067,39765958]}
]
const decks=original.map(list=>{
 const {main,extra}=list,cards=main.slice()
 for(let j=cards.length-1;j>0;j--){
  const k=Math.floor(next()/4294967296*(j+1))
  ;[cards[j],cards[k]]=[cards[k],cards[j]]
 }
 return {main:cards,extra}
})
const d=new Duel(1,2,false,[],{setup:{decks,seed:[next(),next(),next(),next()]}})
let sample
try{
 for(let step=0;step<500&&d.winner==null;step++){
  const p=d.actor,v=d.view(p),q=v.prompt,a=decide(v),r=q.rows[0]
  if(q.kind==='SELECT_CHAIN'&&q.free&&!v.links.length&&q.pass===1&&r.zone===4&&v.sides[p].field[r.slot]?.disabled){
   assert.equal(a,q.pass)
   sample??=v
  }
  assert.ok(d.answer(p,a))
 }
 assert.ok(sample)
 assert.notEqual(d.winner,null)
 assert.ok(d.turn>sample.turn)
}finally{
 d.destroy()
 if(old===undefined)delete process.env.RD_DEV
 else process.env.RD_DEV=old
}

const {prompt,actor,sides}=sample,[source,pass]=prompt.rows
function check(changes,index,links=[]){
 assert.equal(decide({...sample,links,prompt:{...prompt,...changes}}),index)
}
check({},1)
check({rows:[source],forced:true,free:false,pass:-1},0)
check({trigger:true,free:false},0)
check({free:false},0,[{p:1-actor}])
check({rows:[source,{...source,zone:2},pass],pass:2},1)
check({rows:[source,{...source,zone:8,label:'发动 魔法筒'},pass],pass:2},1)
const slot=(source.slot+1)%5
sides[actor].field[slot]={...sides[actor].field[source.slot],disabled:false}
check({rows:[source,{...source,slot},pass],pass:2},1)
sides[actor].field[source.slot].disabled=false
check({},0)
check({},0)
console.log('4054 完局，必发、诱发、已有连锁、其他来源与再次发动验证通过')
