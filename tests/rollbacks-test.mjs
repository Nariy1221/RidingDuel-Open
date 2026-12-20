import {scenario} from './lab.mjs'
import assert from 'node:assert/strict'
for(const key of ['rewind','lost','openRoad','intercept','doubleReplay']){
 const direct=['openRoad','doubleReplay'].includes(key),total=key==='doubleReplay'?2:1
 for(let stop=0;stop<=total;stop++){
  const s=scenario(key),d=s.duel,events=[]
  let n=0
  try{
   for(let j=0;j<40;j++){
    const q=d.prompt,r=q.rows
    if(j&&q.kind==='SELECT_BATTLECMD')break
    let i=0
    if(d.actor)i=s.next(()=>0)
    else if(q.kind==='SELECT_BATTLECMD')i=r.findIndex(x=>x.label.startsWith('攻击 '))
    else if(q.kind==='SELECT_CHAIN')i=(key!=='doubleReplay'||d.attack.j===0)&&!d.links.length?r.findIndex(x=>x.code===100100516):q.pass
    else if(q.battle?.replay){
     n++
     assert.equal(!!q.battle.direct,direct&&n===total)
     assert.equal(d.view(1).prompt,undefined)
     assert.deepEqual(d.view(0).sides.map(x=>x.lp),[4000,4000])
     assert.equal(r.at(-1).label,'放弃本次攻击')
     if(q.battle.direct)assert.equal(r[0].label,'直接攻击')
     else assert.deepEqual(r.slice(0,-1).map(x=>x.code),key==='rewind'?[14778250,9365703]:key==='lost'?[56410040]:[9365703])
     i=n===stop?r.length-1:key==='rewind'?1:0
    }else assert.ok(!q.replay)
    assert.ok(d.answer(d.actor,i))
    s.prepareReplay()
    events.push(...d.events)
   }
   assert.equal(n,stop||total)
   assert.equal(events.filter(e=>e.kind==='declare'&&!e.redirect).length,1)
   assert.equal(events.filter(e=>e.kind==='strike').length,stop?0:1)
   assert.equal(events.filter(e=>e.kind==='standDown').length,stop?1:0)
   assert.deepEqual(d.view(0).sides.map(x=>x.lp),[4000,stop?4000:direct?2700:3600])
   assert.equal(d.prompt.kind,'SELECT_BATTLECMD')
   assert.ok(!d.prompt.rows.some(x=>x.label.startsWith('攻击 ')))
   console.log('PASS',key,stop?'stop '+stop:'hit')
  }finally{d.destroy()}
 }
}
