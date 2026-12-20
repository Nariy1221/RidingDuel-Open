import assert from 'node:assert/strict'
import {scenario} from './lab.mjs'
import {journal} from '../server/journal.mjs'
for(const key of ['abyss','abyssStart'])for(const counter of [false,true]){
 const record=journal()
 const {duel:d,next}=scenario(key,record)
 let log=record(d.view(0))
 const send=i=>{assert.ok(d.answer(d.actor,i));log=record(d.view(0))}
 const find=code=>d.prompt.rows.findIndex(r=>r.code===code)
 try{
  if(key==='abyssStart'){
   send(find(53582587))
   for(let n=0;n<4&&d.actor;n++)send(next(()=>assert.fail('expected Abyss')))
  }
  assert.deepEqual(d.links.map(l=>[l.code,l.p]),[[53582587,0],[9753964,1]])
  assert.equal(d.links[1].targets[0].publicCode,53582587)
  if(counter){
   send(find(97268402))
   send(find(9753964))
  }else send(d.prompt.pass)
  const events=d.events
  assert.deepEqual(events.filter(e=>e.kind==='resolve').map(e=>e.link),counter?[3,2,1]:[2,1])
  const denied=events.filter(e=>e.kind==='negate')
  assert.deepEqual(denied.map(e=>[e.link,e.reason]),[[counter?2:1,'效果无效']])
  const [me,other]=d.view(0).sides
  assert.equal(other.grave.includes(9753964),counter)
  assert.equal(me.grave.includes(97268402),counter)
  assert.equal(other.field.some(c=>c?.code===9753964),!counter)
  assert.ok(log.some(x=>x.text.includes(counter?'渊 · 效果无效':'激流葬 · 效果无效')))
  console.log('PASS',key,counter,log.slice(-5).map(x=>x.text))
 }finally{d.destroy()}
}
