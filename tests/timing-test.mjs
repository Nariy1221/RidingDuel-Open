import {scenario} from './lab.mjs'
import {stateHash} from '../engine/engine.mjs'
import {Worker} from 'node:worker_threads'
import assert from 'node:assert/strict'
const w=new Worker(new URL('../server/timing-worker.mjs',import.meta.url))
async function probe(d,activate){
 const {first,world,trace}=d
 const hits=[],start=performance.now()
 const done=new Promise((resolve,reject)=>{
  const msg=m=>{
   if(m.done){w.off('message',msg);resolve(m)}
   else hits.push(m)
  }
  w.on('message',msg)
  w.once('error',reject)
 })
 const hash=stateHash(d)
 w.postMessage({first,world,trace,p:0,hash,activate})
 const dispatch=performance.now()-start
 const res=await done
 assert(!res.error,res.error)
 assert.equal(hash,stateHash(d))
 console.log('posted ms',dispatch.toFixed(2),'worker ms',res.ms.toFixed(1),'checked',res.checked,'warnings',hits.map(x=>x.code))
 return {hits,checked:res.checked}
}
let samples=0,fp=0,fn=0
try{
 for(const key of ['callFirst','callSecond','breakerBack','roseDouble','roseTorrent']){
  console.log(key)
  const extra=key.startsWith('rose')
  function setup(){
   const {duel:d}=scenario(key)
   assert(d.answer(0,d.prompt.rows.findIndex(r=>r.code===(extra?50091196:97077563))))
   if(extra)while(d.prompt.kind==='SELECT_CHAIN')assert(d.answer(d.actor,d.prompt.pass))
   return d
  }
  const d=setup()
  const {hits,checked}=await probe(d)
  const rows=d.prompt.rows
  assert.equal(checked,rows.length)
  if(extra){
   const {duel:t}=scenario(key)
   assert.deepEqual((await probe(t,t.prompt.rows.findIndex(r=>r.code===50091196))).hits,hits)
   t.destroy()
  }
  d.destroy()
  for(const [i,row] of rows.entries()){
   const t=setup()
   assert(t.answer(0,i))
   let missed=false
   for(let n=0;n<16;n++){
    if(t.events.some(e=>e.missedEffects?.some(x=>x.code===row.code)))missed=true
    const q=t.prompt
    if(!['SELECT_UNSELECT_CARD','SELECT_PLACE','SELECT_POSITION','SELECT_CHAIN'].includes(q.kind)||q.trigger)break
    assert(t.answer(t.actor,q.kind==='SELECT_CHAIN'?q.pass:0))
   }
   const warned=hits.some(x=>x.index===i)
   samples++
   if(missed&&!warned)fn++
   if(!missed&&warned)fp++
   if(!extra){
    console.log(row.label,missed,t.prompt.kind)
    assert.equal(missed,key==='callSecond'&&row.code===40975574)
    assert.equal(t.prompt.kind==='SELECT_EFFECTYN',key==='callFirst'&&row.code===40975574)
   }
   t.destroy()
  }
 }
 console.log({samples,fp,fn})
 assert.equal(fp+fn,0)
}finally{await w.terminate()}
