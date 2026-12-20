import assert from 'node:assert/strict'
import {scenario} from './lab.mjs'
import {stackTime} from '../racing/beats.mjs'
for(const [key,count] of Object.entries({six:6,sevenA:7,sevenB:7,eight:8})){
 const {duel:d,finishPlacement}=scenario(key)
 const b=key==='sevenB'
 try{
  assert.equal(d.links.length,count-1)
  assert.equal(d.prompt.kind,'SELECT_CHAIN')
  assert.equal(d.prompt.rows[0].code,b?53582587:97268402)
  for(let i=0;i<4&&!d.closedChain.length;i++){
   assert.equal(d.actor,0)
   assert.ok(d.answer(0,i&&d.prompt.kind==='SELECT_CHAIN'?d.prompt.pass:0))
   finishPlacement()
  }
  const layers=d.events.filter(e=>e.kind==='solving')
  assert.deepEqual(layers.map(x=>x.link),Array.from({length:count},(_,i)=>count-i))
  for(const frames of d.frames){
   assert.equal(frames.length,2*count)
   frames.forEach(({at,sides},i)=>{
    assert.equal(d.events[at].kind,i%2?'resolve':'solving')
    if(i===1)assert.equal(b?!sides[1].field[0]:sides[1].field[0].disabled,true)
   })
  }
  assert.equal(layers.at(-1).denials?.[0]?.reason,b?undefined:'效果无效')
  assert.equal(layers.at(-3).stack.at(-1).targets[0].destroyedBy,b?7:count-1)
  assert.equal(layers.at(-2).stack.at(-1).destroyedBy,4)
  if(b)assert.equal(layers[1].stack.at(-1).targets[0].destroyedBy,7)
  if(count===8)assert.equal(layers.at(-4).stack.at(-1).destroyedBy,5)
  const [me,foe]=d.view(0).sides
  assert.equal(foe.field.some(c=>c?.code===52589809),b)
  assert.equal(me.field.some(c=>c?.code===9365703),count>6)
  console.log('PASS',key,stackTime(d.events))
 }finally{d.destroy()}
}
