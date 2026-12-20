import {scenario} from './lab.mjs'
import assert from 'node:assert/strict'
for(const key of ['alternate','mirror']){
 const {duel:d,next}=scenario(key)
 const x=100100516,call=97077563
 try{
  const expected=key==='alternate'?[[0,x],[1,x],[0,call]]:[[0,44095762],[0,call]]
  const depths=[]
  let done=false
  for(let step=0;step<40;step++){
   const q=d.prompt,r=q.rows
   let i
   if(d.actor)i=next(()=>q.pass??0)
   else if(q.kind==='SELECT_IDLECMD')i=r.findIndex(a=>a.code===x&&a.label.startsWith('发动'))
   else if(q.kind==='SELECT_CARD'&&r.some(a=>a.zone===8))i=r.findIndex(a=>a.zone===8&&a.enemy)
   else if(q.kind==='SELECT_CHAIN')i=r.findIndex(a=>a.code===expected[d.links.length]?.[1])
   else i=0
   console.log(d.actor,q.kind,r[i]?.label)
   assert(i>=0&&d.answer(d.actor,i))
   const target=d.events.find(e=>e.kind==='target')
   if(key==='alternate'&&target){
    assert.deepEqual([target.dest.p,target.dest.zone,target.dest.slot],[[1,8,0],[0,8,0],[0,16,0]][target.link-1])
    if(target.link===1){
     assert.equal(d.view(0).sides[1].field[5].code,0)
     assert.equal(target.publicCode,0)
    }
   }
   depths.push(...d.events.filter(e=>e.kind==='solving').map(e=>e.depth))
   if(d.closedChain.length){
    for(const seat of [0,1]){
     const g=d.view(seat)
     if(key==='alternate'){
      assert.deepEqual(depths,[3,3,3,1])
      const changes=g.frames.filter(f=>['resolve','leave'].includes(g.events[f.at].kind))
      assert.deepEqual(changes.map(({sides:[a,b]})=>[a.field[5]?.code,a.field[1]?.code,b.field[5]?.code]),[
       [call,26202165,x],[undefined,26202165,x],[undefined,undefined,x],[undefined,undefined,undefined]
      ])
      assert.equal(g.events.filter(x=>x.viaCall).length,1)
      assert.equal(g.events.find(x=>x.viaCall).i,1)
     }
     assert.deepEqual(g.closedChain.map(l=>[l.p,l.code]),expected)
     assert.deepEqual(g.events.filter(e=>e.kind==='resolve').slice(0,expected.length).map(e=>e.link),expected.map((_,i)=>i+1).reverse())
    }
    done=true;break
   }
  }
  assert(done)
  console.log('PASS',key)
 }finally{d.destroy()}
}
