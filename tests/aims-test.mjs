import {scenario} from './lab.mjs'
import assert from 'node:assert/strict'
for(const key of ['cross','twice','rescue','reverse']){
 const {duel:d,next}=scenario(key==='reverse'?'twice':key)
 try{
  const events=[]
  function send(i){
   assert.ok(d.answer(d.actor,i))
   events.push(...d.events)
  }
  assert.equal(d.links.length,2)
  send(d.prompt.rows.findIndex(r=>r.code===(key==='reverse'?53582587:key==='rescue'?27551:97268402)))
  for(let n=0;n<14&&!d.closedChain.length;n++){
   const q=d.prompt
   send(d.actor?next(()=>0):q.kind==='SELECT_CHAIN'?q.pass:0)
  }
  const layers=events.filter(e=>e.kind==='solving')
  assert.deepEqual(layers.map(l=>l.link),[3,2,1])
  const [one,two,three]=layers[0].stack
  assert.equal(one.code,40975574)
  if(key==='twice'||key==='rescue')assert.equal(two.targets[0].ref,three.targets[0].ref)
  if(key==='cross'||key==='twice')assert.equal(three.targets[0].publicCode,one.code)
  if(key==='rescue'){
   assert.equal(layers[1].stack[1].targets[0].revivedBy,3)
   assert.equal(d.view(0).sides[0].field.filter(c=>c?.code===9365703).length,1)
  }
  const wild=['reverse','rescue'].includes(key)
  const other=d.view(0).sides[1]
  assert.equal(other.field.some(c=>c?.code===52589809),wild)
  assert.equal(other.grave.includes(40975574),['cross','reverse'].includes(key))
  assert.equal(events.filter(e=>e.kind==='negate'&&e.link===1).length,wild?0:1)
  console.log('PASS',key)
 }finally{d.destroy()}
}
