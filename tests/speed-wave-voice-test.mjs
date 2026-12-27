import assert from 'node:assert/strict'
globalThis.PACK_VOICE={routine:[],summon:['generic'],special:['generic']}
globalThis.PACK_SOUNDS=['jetWave','starWave']
const {createPresentation}=await import('../client/presentation.js')
const noop=()=>{}
for(const seat of [0,1])for(const split of [false,true])for(const mode of ['normal','generic','reset','empty','other','missing']){
 const calls=[],waits=[]
 let release,live
 const hold=new Promise(resolve=>release=resolve)
 const show=createPresentation({seat,names:['A','B'],current:g=>live===g,
  wait:async ms=>{waits.push(ms)},assets:{codes:[],loadCards:async()=>{},ensureModel:noop,name:String,level:()=>1},
  view:{say:noop,announce:noop,info:noop,commit:noop,lock:noop,failed:e=>{throw e}},
  sound:{voice:(key,op,_,valid)=>{
   if(!key)return
   assert.equal(op,'wave');assert.ok(valid());calls.push(key)
   return hold
  },tone:noop,cue:noop,prepare:noop}})
 const state={departures:new Map(),fields:[[],[]]}
 const p=mode==='other'?1:0
 let old={sides:[0,1].map(()=>({field:Array(10).fill(null),hand:[],lp:4000,sp:3})),events:[]}
 const keys=mode==='other'?['actorB','generic','generic']:mode==='generic'?Array(3).fill('generic'):mode==='missing'?[undefined,'star','junk']:['jet','star','junk']
 const entries=mode==='empty'?[]:[4,1,3].map((i,j)=>({i,key:keys[j]}))
 const batches=split?entries.map(e=>[e]):[entries]
 for(const batch of batches){
  const sides=structuredClone(old.sides),events=[],field=[{},{}]
  for(const {i,key} of batch){
   sides[p].field[i]={position:4,level:1,code:i}
   field[p][i]=key
   events.push({kind:'arrival',special:true,p,i,visual:{speedWave:[{p,i:0,link:1}]}})
  }
  if(batch===batches.at(-1))events.push({kind:'resolve',link:1,depth:1,code:77075360})
  live={sides,events,lines:{field,events:[]}}
  await show.present(state,old,live,1)
  old=live
 }
 if(mode==='reset')show.reset()
 release()
 await new Promise(resolve=>setImmediate(resolve))
 const expected={normal:['jetWave','starWave','junk'],other:['actorB','generic'],generic:['generic'],reset:['jetWave'],empty:[],missing:['starWave','junk']}
 assert.deepEqual(calls,expected[mode])
 assert.deepEqual(waits,entries.length?[950]:[])
}
console.log('PASS 24 speed wave cases, reverse slot order, actors, fallback, reset and no extra choice delays')

// Automatic placement can replace the snapshot before the preceding clip decodes.
{
 let active,finish,stillLive
 const calls=[],hold=new Promise(resolve=>finish=resolve)
 const show=createPresentation({seat:0,names:['A','B'],current:g=>g===active,wait:async()=>{},
  assets:{codes:[],loadCards:async()=>{},ensureModel:noop,name:String,level:()=>1},
  view:{say:noop,announce:noop,info:noop,commit:noop,lock:noop,failed:e=>{throw e}},
  sound:{cue:noop,tone:noop,prepare:noop,voice:(key,op,_,valid)=>{
   if(!key)return
   calls.push(key)
   if(!stillLive){stillLive=valid;return hold}
  }}})
 const state={departures:new Map(),fields:[[],[]]}
 let old={sides:[0,1].map(()=>({field:Array(10).fill(null),hand:[],lp:4000,sp:3})),events:[]}
 for(const [i,key] of [[1,'jet'],[4,'star'],[2,'junk']]){
  const sides=structuredClone(old.sides)
  sides[0].field[i]={code:i,position:4,level:1}
  const events=[{kind:'arrival',p:0,i,special:true,visual:{speedWave:[{p:0,i:0,link:1}]}}]
  if(i===2)events.push({kind:'resolve',depth:1,link:1,code:77075360})
  active={events,sides,lines:{events:[],field:[{[i]:key},{}]},prompt:{kind:i===2?'SELECT_EFFECTYN':'SELECT_PLACE'}}
  if(stillLive)assert.ok(stillLive())
  await show.present(state,old,active,i)
  old=active
 }
 active={events:[{kind:'chain',monster:true,p:0,i:4,code:4,link:1,zone:4}],sides:old.sides,lines:{events:['effect'],field:[{},{}]}}
 await show.present(state,old,active,5)
 assert.deepEqual(calls,['jetWave'])
 finish()
 await new Promise(resolve=>setImmediate(resolve))
 assert.deepEqual(calls,['jetWave','starWave','junk','effect'])
 show.reset()
 assert.ok(!stillLive())
 console.log('PASS auto-placement during decode and immediate tuner trigger')
}
