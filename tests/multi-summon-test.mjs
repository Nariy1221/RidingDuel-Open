import assert from 'node:assert/strict'
globalThis.PACK_VOICE={routine:[],summon:['generic'],special:['generic']}
globalThis.PACK_SOUNDS=['jetWave','starWave']
const {createPresentation}=await import('../client/presentation.js')
const noop=()=>{}
for(const seat of [0,1])for(const split of [false,true])for(const mode of ['normal','generic','reset','empty','other','missing']){
 const calls=[],waits=[],opened=[],dials=[]
 let release,live
 const hold=new Promise(resolve=>release=resolve)
 const show=createPresentation({seat,names:['A','B'],current:g=>live===g,
  later:(fn,ms)=>ms===4000?setTimeout(fn,ms):queueMicrotask(fn),wait:async ms=>{waits.push(ms)},assets:{codes:[],loadCards:async()=>{},ensureModel:noop,name:String,level:()=>1},
  view:{say:noop,announce:(c,n,l,d,t,was,sync,slot)=>dials.push(slot.p*10+slot.i),info:noop,commit:()=>{for(const [k,v] of state.arrivals)v.ticket.release=play=>{if(play)opened.push(k)}},lock:noop,failed:e=>{throw e}},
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
   events.push({kind:'arrival',special:true,p,i,visual:{summonGroup:[{p,i,group:5,last:i===3}]}})
  }
  if(batch===batches.at(-1))events.push({kind:'resolve',link:1,depth:1,code:77075360})
  live={sides,events,lines:{field,events:[]}}
  await show.present(state,old,live,1)
  if(batch!==batches.at(-1))assert.deepEqual(dials,[])
  old=live
 }
 if(mode==='reset')show.reset()
 release()
 await new Promise(resolve=>setImmediate(resolve))
 const expected={normal:['jetWave','starWave','junk'],other:['actorB','generic'],generic:['generic'],reset:['jetWave'],empty:[],missing:['starWave','junk']}
 assert.deepEqual(calls,expected[mode])
 assert.deepEqual(opened,mode==='reset'?[]:entries.map(e=>(p^seat)*10+e.i))
 assert.deepEqual(dials,opened)
 assert.deepEqual(waits,entries.length?[950]:[])
}
console.log('PASS 24 multi summon cases, reverse slot order, actors, fallback, reset and no extra choice delays')
