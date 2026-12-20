import {scenario} from './lab.mjs'
import {decision} from '../client/response-v8.js'
import assert from 'node:assert/strict'
for (const cards of [[44095762,62279055],[62279055,44095762],[62279055]]){
 const {duel:d,next}=scenario('chain')
 try{
 let count=0
 for(let n=0;n<65;n++){
  const q=d.prompt
  if(!d.actor&&count>0&&q.kind!=='SELECT_CHAIN')break
  const i=d.actor?next(()=>0):count<cards.length?q.rows.findIndex(r=>r.code===cards[count]):q.pass
  if(!d.actor){
   if(count){assert(q.single&&q.self&&!q.free);assert(!decision(d.view(0),0,'auto'))}
   count++
  }
  assert(d.answer(d.actor,i))
  if(count>cards.length&&d.view(0).closedChain.length)break
 }
 const g=d.view(0),s=g.sides[1]
 console.log(cards,count,s.lp,s.field.filter(Boolean).length,s.grave)
 assert.equal(count,cards.length+1)
 assert.equal(s.lp,cards[1]===44095762?4000:1000)
 assert.equal(s.field.slice(0,5).filter(Boolean).length,cards.length===1?1:0)
 }finally{d.destroy()}
}
for(const key of ['red','attack']){
 const {duel:d,next}=scenario(key)
 try{
 let closed=false,skips=0,end=false
 for(let n=0;n<90;n++){
  const g=d.view(0),q=g.prompt
  if(q?.endMain){assert(!decision(g,0,'off'));end=true;break}
  if(q){
   if(closed){assert(decision(g,0,'off'));skips++}
   if(!decision(g,0,'auto'))closed=true
  }
  assert(d.answer(d.actor,q?q.pass:next(()=>0)))
 }
 console.log(key,skips,end)
 assert(end&&skips>0)
 }finally{d.destroy()}
}
