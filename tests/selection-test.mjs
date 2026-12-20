import assert from 'node:assert/strict'
import {scenario} from './lab.mjs'
for(const cost of [4,7,10]){
 const d=scenario('world').duel
 try{
 const current=()=>d.view(0)
 const cards=()=>current().prompt.rows.filter(r=>r.code===511600374).map(r=>parseInt(r.label))
 assert.deepEqual(cards(),[4,7,10])
 const before=current().sides[0]
 assert.equal(before.sp,10)
 assert.ok(d.answer(0,d.prompt.rows.findIndex(r=>r.label.startsWith(cost+' 点'))))
 assert.equal(current().sides[0].sp,10-cost)
 if(cost===4){
  assert.equal(current().sides[1].lp,2400)
  assert.equal(d.events.find(e=>e.kind==='reveal').codes.length,2)
  assert.deepEqual(cards(),[4])
 }
 if(cost===7){
  assert.equal(current().sides[0].hand.length,before.hand.length+1)
  assert.deepEqual(cards(),[])
 }
 if(cost===10){
  assert.equal(current().prompt.rows.find(r=>r.zone===8).code,0)
  assert.ok(d.answer(0,d.prompt.rows.findIndex(r=>r.zone===8)))
  assert.ok(current().sides[1].grave.includes(44095762))
  assert.ok(current().sides[1].field[0])
  assert.deepEqual(cards(),[])
 }
 console.log('PASS',cost)
 }finally{d.destroy()}
}
for(const key of ['discard','gravePick']){
 for(const card of key==='discard'?[9365703,null]:[9365703,57421866]){
  const d=scenario(key).duel
  try{
   assert.ok(d.answer(0,d.prompt.rows.findIndex(r=>card?r.code===card:r.label==='取消')))
   if(!card)assert.equal(d.view(0).sides[0].hand.length,6)
   else{
    for(let i=0;i<6&&d.prompt.kind!=='SELECT_IDLECMD';i++)assert.ok(d.answer(d.actor,d.prompt.pass>=0?d.prompt.pass:0))
    const s=d.view(0).sides[0]
    if(key==='discard')assert.ok(s.grave.includes(card))
    else assert.ok(s.field.some(c=>c?.code===card))
   }
   console.log('PASS',key,card)
  }finally{d.destroy()}
 }
}
