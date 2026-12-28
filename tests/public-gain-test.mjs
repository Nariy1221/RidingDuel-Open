import assert from 'node:assert/strict'
import {HandMoves,handView} from '../engine/hand-moves.mjs'
import {beats} from '../racing/beats.mjs'
import {createPresentation} from '../client/presentation.js'

const noop=()=>{}
for(const recipient of [0,1])for(const seat of [0,1]){
 const sides=[0,1].map(()=>({field:[],hand:[],lp:4000}))
 const old={sides,events:[]}
 const log=new HandMoves([[1],[2]])
 const p=recipient^1
 log.move({card:7,from:{controller:p,location:32,sequence:6},
  to:{controller:p,location:2,sequence:1}},1,1,2)
 assert.equal(log.forSeat(1-recipient)[0].items[0].code,undefined)
 log.confirm([{code:7,controller:p,location:2,sequence:1}],1,1,2)
 const reveal={kind:'reveal',codes:[7]}
 const g={sides,events:[{kind:'target'},reveal,{kind:'resolve',link:2,depth:2}],...handView({handMoves:log},seat)}
 const [m]=g.handMoves
 assert.equal(m.items[0].code,7)
 assert.equal(m.from.slot,undefined)
 assert.equal(m.hand?.length,recipient===seat?2:undefined)
 assert.equal(m.items[0].index,recipient===seat?1:undefined)
 assert.equal(beats(g,old)[1],920)
 assert.equal(beats({...g,handMoves:undefined},old)[1],1350)
 assert.equal(beats({...g,events:[{...reveal,adjust:[true]}]},old)[0],2450)
 for(const [interrupt,late] of [[false,0],[false,200],[true,0]]){
  let time=0
  const calls=[]
  const player=createPresentation({seat,names:[],current:()=>!interrupt||!time,now:()=>time,
   wait:async ms=>{time+=ms+(time===0?late:0)},assets:{ensureModel:noop,name:String},sound:{voice:noop},
   view:{lock:noop,say:noop,failed:e=>{throw e},commit:()=>calls.push(['commit',time]),
    gain:([move],_,shown)=>{
     assert.ok(shown)
     calls.push([move.items[0].code,move.p,time])
     return {land:ms=>calls.push(['land',time,ms]),close:()=>calls.push(['close',time])}
    }}})
  await player.present({departures:new Map()},old,g,1)
  assert.deepEqual(calls,[[7,recipient,0],...(interrupt?[['close',570]]:
   [['land',570+late,350],['close',920+late],['commit',920+late]])])
 }
}
const log=new HandMoves([[1,1],[2]])
log.move({card:1,from:{controller:0,location:2,sequence:0},to:{controller:0,location:16}},0,0,2)
log.gain(0,0,2,{draw:true,zone:1,p:0},[{code:1},{code:3}])
log.gain(0,2,1,{draw:true,zone:1,p:0},[{code:4}])
const sides=[{field:[],hand:[1,1,3,4],lp:4000},{field:[],hand:[],lp:4000}]
const g={sides,handMoves:log.forSeat(0),frames:[{at:1,sides},{at:3,sides}],events:[2,1].flatMap(link=>
 [{kind:'draw',p:0,turnDraw:false},{kind:'resolve',link,depth:2}])}
assert.deepEqual(log.forSeat(1).map(m=>m.items),[[{},{}],[{}]])
const seen=[]
let now=0
const player=createPresentation({seat:0,names:[],current:()=>true,now:()=>now,wait:async ms=>{now+=ms},
 assets:{ensureModel:noop},sound:{voice:noop},view:{lock:noop,commit:noop,failed:e=>{throw e},
 gain:([move])=>({land:()=>seen.push([move.link,move.hand,now])})}})
await player.present({departures:new Map()},{sides,events:[]},g,1)
assert.deepEqual(seen.map(([link,hand])=>[link,hand]),[[2,[1,1,3]],[1,[1,1,3,4]]])
assert.equal(seen[0][2],0)
console.log('PASS per-seat redaction, recovery, interruption, two draw layers, duplicates')
