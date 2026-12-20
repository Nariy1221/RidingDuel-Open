import {scenario} from './lab.mjs'
import {forecast} from '../server/timing-worker.mjs'
import {stateHash} from '../engine/engine.mjs'
import assert from 'node:assert/strict'
let count=0
for(const key of ['callWind','rugPair','rugWind','rugTwins','rugFirst']){
 for(const choice of key==='callWind'?[[1]]:[[0],[1],[0,1],[1,0]]){
  const {duel:d,next}=scenario(key),single=key==='callWind'
  try{
   if(!d.prompt.multi)assert(d.answer(0,d.prompt.rows.findIndex(r=>r.code===(single?97077563:41197012))))
   const q=d.prompt,hash=stateHash(d),hits=[]
   const n=forecast({p:0,first:d.first,world:d.world,trace:d.trace,hash,choice:single?undefined:choice},x=>hits.push(x.index))
   assert.equal(n,single?2:1)
   assert.equal(stateHash(d),hash)
   const predicted=choice.filter(i=>q.rows[i].code===40975574&&key!=='rugFirst').sort()
   assert.deepEqual(hits.sort(),predicted)
   assert(d.answer(0,single?1:choice))
   const lost=[],locations=new Map(),refs=new Set()
   let broken=false,wind=false
   for(let j=0;j<16;j++){
    for(const e of d.events){
     if(e.kind==='chain'&&e.code===100100516)wind=true
     if(e.lostSource)broken=true
     if(e.revivedTarget){
      const {ref,originalSlot}=e.revivedTarget
      refs.add(ref)
      locations.set(e.i,q.rows.findIndex(r=>r.slot===originalSlot))
     }
     for(const x of e.missedEffects||[])lost.push(locations.get(x.i))
    }
    const w=d.prompt
    if(!['SELECT_PLACE','SELECT_POSITION','SELECT_CHAIN','SELECT_CARD'].includes(w.kind))break
    const i=d.actor?next(()=>0):w.pass>=0?w.pass:w.kind==='SELECT_PLACE'&&choice[0]===1?w.rows.length-1:0
    assert(d.answer(d.actor,i))
   }
   assert.equal(wind,key.endsWith('Wind'))
   assert.equal(broken,single)
   assert.equal(refs.size,single?0:choice.length)
   assert.deepEqual(lost.sort(),single?[]:predicted)
   assert.equal(d.prompt.kind==='SELECT_EFFECTYN',key==='rugFirst'&&choice.includes(1))
   console.log(key,choice,'predicted',hits,'actual',lost,'positions',Array.from(locations))
   count++
  }finally{d.destroy()}
 }
}
console.log('PASS',count)
