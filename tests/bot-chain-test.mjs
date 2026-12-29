import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'

import {Duel} from '../engine/engine.mjs'
import {decide} from '../ai/bot.mjs'

// Reproduce the original 4054 duel with the production policy on both seats.
const old=process.env.RD_DEV
process.env.RD_DEV='1'
let state=createHash('sha256').update('full-4054').digest().readUInt32LE()
const next=()=>state=(Math.imul(state,1664525)+1013904223)>>>0
import {original} from './legacy-decks.mjs'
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
