import assert from 'node:assert/strict'
import {scenario} from './lab.mjs'
for(const target of [0,4,5,9,10,14,15,19]){
 const {duel:d}=scenario('fullMat')
 try{
  const initial=d.view(0)
  assert.equal(initial.turn,11)
  assert.deepEqual(initial.sides.map(s=>s.field.filter(Boolean).length),[10,10])
  assert.ok(d.answer(0,initial.prompt.rows.findIndex(r=>r.code===511600374&&r.label.startsWith('10 '))))
  const g=d.view(0)
  assert.equal(g.sides[0].sp,0)
  assert.equal(g.prompt.rows.length,20)
  const covered=g.prompt.rows.filter(r=>r.zone===8&&r.enemy)
  assert.equal(covered.length,5)
  assert.ok(covered.every(r=>!r.code&&r.label.includes('盖卡')))
  const p=Number(target>=10),slot=target%10
  const i=g.prompt.rows.findIndex(r=>Number(r.enemy)===p&&r.zone===(slot<5?4:8)&&r.slot===slot%5)
  assert.ok(d.answer(0,i))
  assert.equal(d.view(0).sides[p].field[slot],null)
  assert.equal(d.view(0).sides.flatMap(s=>s.field).filter(Boolean).length,19)
  console.log('PASS',target)
 }finally{d.destroy()}
}
