import assert from 'node:assert/strict'
import {scenario} from './lab.mjs'
import {journal} from '../server/journal.mjs'
import {beats} from '../racing/beats.mjs'
for(const [key,choice,lp] of [
 ['raid',0,[4000,2700]],['duelOne',0,[3300,4000]],['duelMany',1,[3800,4000]],['duelMany',2,null],
 ['shield',0,[4000,4000]],['rewind',0,[3300,4000]],['rewind',1,[4000,3600]],['rewind',2,[4000,4000]]]){
 const log=journal(),s=scenario(key,log),d=s.duel,events=[]
 const state=()=>d.view(0)
 let history=log(state())
 const send=i=>{
  assert.ok(d.answer(d.actor,i))
  s.prepareReplay()
  history=log(state())
  events.push(...d.events)
 }
 try{
  const attack=()=>d.prompt.rows.findIndex(x=>x.label.startsWith('攻击 '))
  assert.equal(!!d.prompt.rows[attack()].direct,key==='raid')
  send(attack())
  if(key!=='raid'){
   assert.equal(d.prompt.battle.slot,0)
   assert.equal(d.prompt.battle.replay,false)
   if(key==='duelOne'){
    send(d.prompt.rows.findIndex(r=>r.label==='取消'))
    assert.ok(attack()>=0)
    assert.ok(!events.some(e=>e.kind==='declare'))
    send(attack())
   }
   if(key==='duelMany'){
    const targets=state().prompt.rows.filter(r=>r.zone===4)
    assert.equal(targets.length,3);assert.equal(targets[2].code,57421866)
    assert.equal(state().sides[1].field[targets[2].slot].position,4)
    assert.ok(targets[2].label.includes('等级偷窃虫'))
   }
   send(key==='duelMany'?choice:0)
  }
  for(let j=0;j<12&&d.actor===1;j++)send(s.next(()=>0))
  if(key==='rewind'){
   assert.deepEqual(d.prompt.battle,{slot:0,replay:true,original:0,arrivals:[1]})
   assert.deepEqual(d.prompt.rows.map(r=>r.code),[14778250,9365703,undefined])
   assert.equal(d.prompt.rows[2].label,'放弃本次攻击')
   send(choice)
  }
  const declarations=events.filter(e=>e.kind==='declare')
  assert.equal(declarations.filter(e=>!e.redirect).length,1)
  if(key==='rewind'&&choice!==2)assert.equal(declarations[1].same,choice===0)
  assert.equal(events.filter(e=>e.kind==='strike').length,+(key!=='shield'&&!(key==='rewind'&&choice===2)))
  if(key==='shield')assert.ok(!state().sides[0].field[0])
  if(key==='rewind'&&choice===2)assert.ok(history.at(-1).text.includes('放弃'))
  if(lp)assert.deepEqual(state().sides.map(x=>x.lp),lp)
  assert.equal(attack(),-1)
  assert.equal(beats({events:[declarations[0]]})[0],760)
  console.log('PASS',key,choice,events.map(e=>e.kind).join('/'))
 }finally{d.destroy()}
}
