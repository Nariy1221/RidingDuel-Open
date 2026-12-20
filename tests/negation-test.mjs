import assert from 'node:assert/strict'
import {scenario} from './lab.mjs'
import {journal} from '../server/journal.mjs'
for(const key of ['warning','veiler','flood']){
 const log=journal()
 const {duel:d}=scenario(key,log)
 let rows=log(d.view(0))
 const events=[]
 function send(index){
  assert.ok(d.answer(d.actor,index))
  events.push(...d.events)
  rows=log(d.view(0))
 }
 try{
  assert.equal(d.links[0].code,40975574)
  send(d.prompt.rows.findIndex(r=>r.code===(key==='warning'?84749824:97268402)))
  if(key!=='warning'){
   send(0)
   send(key==='veiler'?d.prompt.pass:d.prompt.rows.findIndex(r=>r.code===53582587))
  }
  if(key==='flood')for(let n=0;n<6&&d.links.length;n++)send(0)
  const [mine,other]=d.view(0).sides
  const denials=events.filter(e=>e.kind==='negate').map(e=>[e.link,e.reason])
  const byLayer=events.filter(e=>e.denials).map(e=>e.link)
  assert.equal(mine.lp,key==='warning'?2000:4000)
  assert.deepEqual(denials,key==='warning'?[[1,'发动无效']]:key==='veiler'?[[1,'效果无效']]:[])
  assert.deepEqual(byLayer,key==='warning'?[2]:key==='veiler'?[1]:[])
  assert.deepEqual(other.field.slice(0,5).filter(Boolean).map(c=>c.code),key==='warning'?[]:key==='veiler'?[40975574]:[52589809])
  const ending=rows.filter(x=>x.text.includes('连锁 1 · 红莲共鸣者 ·')).at(-1)
  assert.ok(ending.text.endsWith(key==='flood'?'结算':denials[0][1]))
  if(key==='veiler'){
   for(const seat of [0,1])assert.ok(d.view(seat).sides[1].field[0].veiler)
   send(d.prompt.rows.findIndex(r=>r.label.startsWith('结束')))
   assert.equal(d.turn,3)
   assert.equal(d.view(0).sides[1].field[0].disabled,undefined)
  }else assert.ok(other.grave.includes(40975574))
  console.log('PASS',key,ending.text)
 }finally{d.destroy()}
}
