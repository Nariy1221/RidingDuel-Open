import {scenario} from './lab.mjs'
import {attackMenu,answerAttack} from '../server/rollbacks.mjs'
import assert from 'node:assert/strict'
for(const [key,choice,lp] of [
 ['fork',0,2800],['fork',1,4000],['fork',2,3400],['fork',3,4000],
 ['guard',0,3900],['mixed',0,2800],['mixed',1,4000],['mixed',2,4000],
 ['locked',0,4000],['bypass',0,2800],['keepDirect',0,2800],['keepDirect',1,3700],['keepDirect',2,4000]]){
 const s=scenario(key),d=s.duel,events=[]
 try{
  let cancel=false,stop=false
  for(let j=0;j<20;j++){
   const g=d.view(d.actor)
   if(!d.actor)attackMenu(d,g)
   const q=g.prompt
   if(j&&q.kind==='SELECT_BATTLECMD')break
   let i
   if(d.actor)i=s.next(()=>0)
   else if(q.kind==='SELECT_BATTLECMD'){
    i=q.rows.findIndex(r=>r.label.startsWith('攻击 '))
    if(key==='locked'){assert.ok(q.blocked);assert.equal(i,-1);break}
    assert.equal(!!q.rows[i].direct,['bypass','keepDirect'].includes(key))
   }else{
    assert.ok(q.battle)
    assert.equal(q.battle.replay,key==='keepDirect')
    assert.equal(!!q.battle.direct,key!=='guard')
    if(['guard','mixed'].includes(key)){
     assert.deepEqual(q.battle.guarded,[1])
     assert.ok(!q.rows.some(r=>r.slot===1))
    }
    assert.equal(d.view(1).prompt,undefined)
    assert.ok(!answerAttack(d,1,0)&&!answerAttack(d,0,99))
    i=choice;cancel=q.rows[i].label==='取消';stop=q.rows[i].label==='放弃本次攻击'
   }
   assert.ok(answerAttack(d,d.actor,i))
   s.prepareReplay()
   events.push(...d.events)
  }
  assert.equal(d.prompt.kind,'SELECT_BATTLECMD')
  assert.equal(d.prompt.rows.some(r=>r.label.startsWith('攻击 ')),cancel)
  assert.equal(events.filter(e=>e.kind==='declare'&&!e.redirect).length,+(key!=='locked'&&!cancel))
  assert.equal(events.filter(e=>e.kind==='strike').length,+(key!=='locked'&&!cancel&&!stop))
  assert.equal(events.filter(e=>e.kind==='standDown').length,+stop)
  assert.equal(d.view(0).sides[1].lp,lp)
  console.log('PASS',key,choice,lp)
 }finally{d.destroy()}
}
