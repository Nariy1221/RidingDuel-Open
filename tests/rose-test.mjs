import {scenario} from './lab.mjs'
import {stateHash} from '../engine/engine.mjs'
import {forecast} from '../server/timing-worker.mjs'
import {accelPreview,tuningOptions,commitTuning} from '../server/rollbacks.mjs'
import assert from 'node:assert/strict'
for(const key of ['roseFirst','roseDouble','roseTorrent','torrentTune']){
 const {duel:d,next}=scenario(key)
 try{
 const start=stateHash(d),i=d.prompt.rows.findIndex(x=>x.code===50091196),detail={}
 const ids=accelPreview(d,0,i,detail),miss=['roseDouble','roseTorrent'].includes(key)
 const probe=activate=>forecast({p:0,activate,hash:stateHash(d),trace:d.trace,first:d.first,world:d.world},x=>detail.risk=x.risk)
 probe(i)
 assert.equal(!!detail.risk,miss)
 assert.equal(stateHash(d),start)
 assert(d.answer(0,i))
 while(d.actor===1&&d.prompt.kind!=='SELECT_IDLECMD')assert(d.answer(1,next(()=>0)))
 const id=key==='torrentTune'?24696097:73580471
 const tune=d.prompt.rows.findIndex(r=>r.code===id),at=stateHash(d)
 const anticipated=detail.risk
 delete detail.risk
 probe()
 assert.deepEqual(anticipated,detail.risk)
 assert.equal(stateHash(d),at)
 const sets=tuningOptions(d,0,tune)
 assert(commitTuning(d,0,{tune,plan:0}))
 while(['SELECT_PLACE','SELECT_POSITION'].includes(d.prompt.kind))assert(d.answer(0,0))
 const field=()=>d.view(0).sides.flatMap(s=>s.field.slice(0,5).filter(Boolean).map(c=>c.code))
 console.log(key,detail,sets,field(),d.prompt.kind,d.prompt.rows.map(x=>x.label).slice(0,3))
 assert.equal(d.events.some(e=>e.missedEffects),miss)
 assert.equal(field().includes(id),['roseFirst','roseDouble'].includes(key))
 if(key==='roseFirst'){
  assert.equal(d.prompt.kind,'SELECT_EFFECTYN')
  assert(d.answer(0,0))
  for(let j=0;j<6&&d.prompt.kind==='SELECT_CHAIN';j++)assert(d.answer(d.actor,d.prompt.pass))
  console.log('after activation',field())
  assert.equal(field().length,0)
 }
 }finally{d.destroy()}
}
