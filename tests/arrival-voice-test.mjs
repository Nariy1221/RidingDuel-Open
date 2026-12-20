import assert from 'node:assert/strict'
import {createPresentation} from '../client/presentation.js'
import {director} from '../server/direction.mjs'
import {openPack} from '../server/pack.mjs'

const pack=process.env.RD_TEST_PACK?openPack(process.env.RD_TEST_PACK):null
const make=()=>director(()=>0,pack?.sounds??['YOU27','YOU28','YOU33','JAK33'],pack?.voices)
const noop=()=>{}
const board=()=>[0,1].map(()=>({field:Array(10).fill(null),hand:[],lp:4000,sp:5}))
const arrive=(i,p=0)=>({kind:'arrival',i,p,special:true})
const leave=i=>({kind:'leave',i,p:0,why:'resolved'})
const monster=code=>({position:4,level:3,code})
const set=code=>({position:8,code})
const junk=monster(63977008),next=monster(9365703)
const other=make().summon(0,next,true,false)
assert.notEqual(other,'YOU27')
const game=(events,sides,frames=[])=>({events,sides,frames})
async function check(g,expect,{cancel=false,previous=board(),skip=false}={}){
 const dir=make()
 dir.plan(game([],previous))
 const lines=dir.plan(g)
 for(const seat of [0,1]){
  // Both browsers receive the same voice plan, but different private card data.
  const data=JSON.parse(JSON.stringify({...g,lines}))
  for(const {sides} of [data,...data.frames]){
   for(const c of sides[1-seat].field)if(c&&!(c.position&5))c.code=0
  }
  const calls=[],pending=[]
  let live=!skip,frame=0
  const show=createPresentation({seat,names:['Y','J'],current:()=>live,
   now:()=>0,wait:async()=>{},later:fn=>pending.push(fn),
   assets:{codes:[junk.code,next.code],ensureModel:noop,loadCards:async()=>{},name:String,level:()=>3},
   sound:{voice:key=>{if(key)calls.push([frame,key])},cue:noop,tone:noop,prepare:noop},
   view:{lock:noop,say:noop,info:noop,announce:noop,failed:e=>{throw e},
    commit(){frame++;if(cancel)live=false;pending.splice(0).forEach(fn=>fn())}}})
  await show.present({departures:new Map(),fields:[[],[]]},game([],previous),data,1)
  // Simultaneous groups use local rider first. Frame ownership is absolute.
  const expected=typeof expect==='function'?expect(seat):expect
  assert.deepEqual(calls,expected,'seat '+seat+' '+JSON.stringify(calls))
 }
 return lines
}
const a=board(),b=board(),c=board()
a[0].field[1]=junk
b[0].field[1]=next
c[0].field[5]=set(44095762)
for(const split of [false,true]){
 for(const [i,sides,cue] of [[1,a,'YOU27'],[5,c,'YOU33']]){
  await check(game([arrive(i),{kind:'resolve',link:2,depth:2}],sides,split?[{at:1,sides}]:[]),[[0,cue]])
 }
}
const first={at:0,sides:a}
await check(game([arrive(1),leave(1)],board(),[first]),[[0,'YOU27']])
await check(game([arrive(1),leave(1),arrive(1)],b,[first]),[[0,'YOU27'],[1,other]])
await check(game([arrive(1),leave(1),arrive(1)],a,[first]),[[0,'YOU27'],[1,'YOU27']])
await check(game([arrive(1),leave(1),arrive(1)],b,[{at:1,sides:board()}]),[[1,other]])
const group=structuredClone(a)
group[0].field[2]=next
group[1].field[6]=set(44095762)
group[1].field[7]=set(97077563)
const batch=game([arrive(1),arrive(2),arrive(6,1),arrive(7,1)],group,[{at:3,sides:group}])
const plan=await check(batch,seat=>seat?[[0,'JAK33'],[0,'YOU27']]:[[0,'YOU27'],[0,'JAK33']])
assert.doesNotMatch(JSON.stringify(plan),/44095762|97077563/)
const hidden=board()
hidden[0].field[1]=set(junk.code)
const hiddenPlan=await check(game([arrive(1)],hidden,[{at:0,sides:hidden}]),[[0,'YOU33']])
assert.doesNotMatch(JSON.stringify(hiddenPlan),/63977008|YOU27/)
await check(game([arrive(1)],a,[first]),[],{skip:true})
await check(game([arrive(1),leave(1),arrive(1)],b,[first]),[[0,'YOU27']],{cancel:true})
const sync=game([{...arrive(1),extra:true},{kind:'solving',link:1,depth:2,stack:[{targets:[]}]}],a,[{at:1,sides:a}])
await check(sync,[[1,'YOU27']])
await check(sync,[],{cancel:true})
console.log('PASS arrival voices: both seats, frame ownership, slot reuse, set privacy, simultaneous groups, plain, skip and cancel')
