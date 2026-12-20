import {createPresentation} from '../client/presentation.js'

export async function replay(create,sound,depth,reason,split,seat=0,wait=async()=>{},now){
 const noop=()=>{},sides=[0,1].map(()=>({hand:[],field:[],lp:4000,sp:4}))
 const player=create({seat,names:['A','B'],sound,current:()=>true,wait,now,
  assets:{loadCards:async()=>{},ensureModel:noop,name:String,codes:[1]},
  view:{say:noop,info:noop,chain:noop,lock:noop,commit:noop,failed:e=>{throw e}}})
 const events=Array.from({length:depth},(_,i)=>({kind:'chain',p:i%2,i:0,monster:true,link:i+1,code:1}))
 for(let link=depth;link;link--){
  const stack=events.slice(0,link).map(e=>({...e,targets:[]}))
  const ev={kind:'solving',link,depth,stack}
  if(reason&&link===1)stack[0].negated=reason
  events.push(ev)
  if(reason&&link===depth){
   ev.denials=[{link:1,reason}]
   events.push({kind:'negate',link:1,reason})
  }
  events.push({kind:'resolve',depth,link})
 }
 const state={fields:[[],[]],departures:new Map(),hits:[]}
 let old={sides,events:[]}
 for(const batch of split===2?events.map(e=>[e]):[events]){
  const g={sides,events:batch,frames:split===1?batch.map((_,at)=>({at,sides})):[]}
  await player.present(state,old,g,1)
  old=g
 }
}

if(typeof window==='undefined'){
 const {default:assert}=await import('node:assert/strict')
 for(const seat of [0,1])for(const split of [0,1,2])for(const mode of ['pack','none','failed','mute'])
 for(const depth of [1,2,6])for(const reason of depth===1?[null]:[null,'发动无效','效果无效']){
  const calls=[],good=mode==='pack'
  await replay(createPresentation,{voice:()=>{},tone:n=>{if(mode!=='mute')calls.push(n)},
   cue:mode==='none'?null:(key,delay)=>{if(good)calls.push([key,delay]);return good}},depth,reason,split,seat)
  const expected=[]
  for(let k=1;k<=depth;k++){
   if(mode==='none'||!good&&k>1)expected.push(800)
   else if(k>1)expected.push(['chaincatch',145])
  }
  if(depth>1)for(let k=depth;k;k--){
   if(mode==='none'){
    if(k!==1||reason!=='发动无效')expected.push(570+60*k)
    if(k===depth&&reason)expected.push(173)
   }else{
    if(k===depth&&reason)expected.push(good?['chaincut',0]:173)
    if(k!==1||!reason)expected.push(good?['chainfree',0]:570+60*k)
   }
  }
  assert.deepEqual(calls,mode==='mute'?[]:expected,JSON.stringify({seat,split,mode,depth,reason}))
 }
 // In an unsliced batch earlier animation waits can exhaust the clock budget.
 for(const split of [0,1,2])for(const broken of [null,'chaincut','chainfree','both']){
  let t=0,cut,release
  const sound={voice:()=>{},tone:n=>{if(n===173)cut=t;if(n===690)release=t},
   cue:key=>{
    if(key===broken||broken==='both')return false
    if(key==='chaincut')cut=t
    if(key==='chainfree')release=t
    return true
   }}
  await replay(createPresentation,sound,2,'发动无效',split,0,async ms=>{t+=ms},()=>t)
  assert.ok(release-cut>=340,JSON.stringify({split,broken,cut,release}))
 }
 console.log('PASS 168 chain audio cases and 12 cut/release spacing checks')
}
