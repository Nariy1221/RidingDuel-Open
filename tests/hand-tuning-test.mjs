import assert from 'node:assert/strict'
import {presets} from '../engine/decks.mjs'
import {Duel} from '../engine/engine.mjs'
import {tuningOptions,commitTuning} from '../server/rollbacks.mjs'

for(const withHand of [false,true]){
 const top=[56410040,63184227,...withHand?[97682931]:[]]
 const decks=[4,5].map((id,i)=>{
  const d=presets[id],main=d.main.slice()
  if(!i){
   for(const c of [56410040,63184227,97682931]){
    assert(main.includes(c))
    main.splice(main.indexOf(c),1)
   }
   if(!withHand)main.unshift(97682931)
   main.push(...top.reverse())
  }
  return {...d,main}
 })
 const d=new Duel(0,2,false,[],{preview:true,setup:{seed:[1,2,3,4],decks}})
 try{
  const find=label=>d.prompt.rows.findIndex(r=>r.label.startsWith(label))
  for(const label of ['特召 废品前锋','召唤 星尘尾迹']){
   assert(d.answer(0,find(label)))
   while(d.prompt.kind!=='SELECT_IDLECMD')assert(d.answer(d.actor,d.prompt.pass??0))
  }
  const tune=find('同调 黑蔷薇龙')
  assert.equal(tune>=0,withHand)
  if(!withHand)continue
  const me=()=>d.view(0).sides[0]
  const key=-1-me().hand.indexOf(97682931)
  assert(key<0)
  assert.deepEqual(tuningOptions(d,0,tune,9),[[key,1]])
  assert(commitTuning(d,0,{tune,plan:0,request:9}))
  while(['SELECT_PLACE','SELECT_POSITION'].includes(d.prompt.kind))assert(d.answer(0,0))
  const field=me().field.slice(0,5).filter(Boolean).map(c=>c.code)
  assert.deepEqual(field.sort(),[56410040,73580471])
  assert(!me().hand.includes(97682931))
 }finally{d.destroy()}
}
