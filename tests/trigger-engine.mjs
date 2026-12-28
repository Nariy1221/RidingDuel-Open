import {catalog} from '../engine/decks.mjs'
import {builtinName} from '../engine/chinese.mjs'
import {scenario} from './lab.mjs'
import {journal} from '../server/journal.mjs'
import assert from 'node:assert/strict'
const red=40975574,breaker=74860293,doppel=53855409,warrior=60800381
const cases=[
 ['Red',[red],0],['Red',[red],1],['Red',[]],
 ['Order',[breaker,doppel]],['Order',[doppel,breaker]],
 ['One',[doppel]],['One',[breaker]],['Pass',[]],
 ['Forced',[]],['Forced',[doppel]]
]
for(const [k,actions,ix] of cases){
 const record=journal()
 const {duel:d}=scenario('trigger'+k,record)
 try{
  const pending=actions.slice(),links=[],resolved=[]
  let log
  assert(d.prompt.trigger)
  assert.equal(!!d.prompt.sharedOnce,k==='Red')
  for(let n=0;n<20;n++){
   const g=d.view(0),q=d.prompt
   log=record(g)
   for(const e of g.events){
    if(e.kind==='chain')links.push(e.code)
    if(e.kind==='resolve'&&[red,breaker,doppel,warrior].includes(e.code))resolved.push(e.code)
   }
   if(q.kind==='SELECT_IDLECMD')break
   let i=0
   if(q.trigger){
    assert(!q.forced)
    if(k==='Red')assert(!links.length)
    const pick=pending.shift()
    i=pick?(ix??q.rows.findIndex(r=>r.code===pick)):q.pass
   }else if(q.kind==='SELECT_CARD'){
    i=q.multi?[q.rows.findIndex(r=>r.enemy&&r.zone===4)]:q.rows.findIndex(r=>r.code===70902743)
   }else if(q.kind==='SELECT_CHAIN')i=q.pass
   else assert(['SELECT_POSITION','SELECT_PLACE'].includes(q.kind))
   assert(d.answer(d.actor,i))
  }
  const g=d.view(0),mine=g.sides[0],foe=g.sides[1]
  assert.equal(pending.length,0)
  assert.deepEqual(links,k==='Forced'?[warrior,...actions]:actions)
  assert.deepEqual(resolved,[...links].reverse())
  assert.equal(mine.lp,actions.includes(red)?7000:4000)
  assert.equal(mine.field.filter(c=>[53855410,53855411].includes(c?.code)).length,actions.includes(doppel)?2:0)
  if(k!=='Red')assert.equal(!!foe.field[0],!actions.includes(breaker))
  if(k==='Forced')assert.equal(mine.field.find(c=>c?.code===warrior).attack,actions.includes(doppel)?4000:3200)
  const history=log.map(x=>x.text)
  if(actions.includes(doppel))assert(history.lastIndexOf('召唤 二重身衍生物 · 攻击')<history.findLastIndex(x=>x.includes('二重身战士 · 结算')))
  console.log('PASS',k,ix,links,resolved,mine.lp)
 }finally{d.destroy()}
}

// The log and card inspector must agree even when the printed card uses an alias ID.
for(const [code,name] of [[63184228,'星尘衍生物'],[73915055,'羊衍生物'],[53855411,'二重身衍生物']]){
 const card=catalog[code]
 assert.equal(card.name,name)
 const side=field=>({field,lp:4000,sp:0})
 const log=journal()({turn:1,active:0,phase:4,events:[],sides:[side([{code,position:1}]),side([])]})
 assert.equal(log.find(row=>row.code===code)?.text,'召唤 '+name+' · 攻击')
}
assert.equal(builtinName(catalog[63184228]),'Stardust Token')
