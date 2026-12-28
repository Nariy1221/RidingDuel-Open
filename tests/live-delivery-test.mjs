import {liveDelivery} from '../client/live-delivery.js'
import assert from 'node:assert/strict'

const state=(seq,...events)=>({type:'state',stage:'duel',online:[true,true],seq,game:{events}})
const damage={kind:'damage'},destroy={kind:'leave',why:'destroy'},attack={kind:'declare'}
const gate=()=>Promise.withResolvers()
const ticks=()=>new Promise(done=>setImmediate(done))
const issued=[],motion=[],done=new Map()
const delivery=liveDelivery(a=>{
 issued.push(a.type==='state'?a.seq:a.type)
 if(a.game?.events.length){
  const task=gate()
  done.set(a.seq,task)
  return task.promise
 }
},a=>motion.push(a.seq))
const send=delivery.receive
send(state(1,damage))
send(state(2,destroy))
send(state(3,attack))
send({...state(3),reply:{status:'unconfirmed'}})
send({type:'timingHint',seq:3})
send({type:'pace'})
assert.deepEqual(issued,[1,'pace'])
assert(delivery.waiting)
assert.deepEqual(motion,[2,3])
done.get(1).resolve()
await ticks()
assert.deepEqual(issued,[1,'pace',2])
done.get(2).resolve()
await ticks()
assert.deepEqual(issued,[1,'pace',2,3,'timingHint'])
assert(!delivery.waiting)
done.get(3).resolve()
await ticks()

// Ordinary updates may still supersede one another. A stale completion must
// never unlock a different battle, including one started after reconnect.
send(state(4,attack))
send(state(5,damage))
send(state(6,destroy))
done.get(4).resolve()
await ticks()
assert.deepEqual(issued.slice(-2),[4,5])
send({type:'state',seq:7,stage:'wait'})
send(state(8,{kind:'leave',visual:{kind:'destroy'}}))
send(state(9,attack))
done.get(5).resolve()
await ticks()
assert(delivery.waiting)
assert.deepEqual(issued.slice(-2),[7,8])
delivery.reset()
done.get(8).resolve()
await ticks()
assert(!delivery.waiting)
assert(!issued.includes(6)&&!issued.includes(9))

send(state(10,destroy))
send(state(11,attack))
send({...state(11),online:[true,false]})
done.get(10).resolve()
await ticks()
assert(!delivery.waiting)
assert(!done.has(11))
send(state(12,destroy))
send({...state(13,attack),stage:'end'})
assert(delivery.waiting)
done.get(12).resolve()
await ticks()
assert(!delivery.waiting)
assert.equal(issued.at(-1),13)
// A revival, a material batch and a pile move each own their landing frame.
delivery.reset()
send(state(14,{kind:'arrival',revived:true}))
send(state(15,{kind:'leave',why:'material'}))
const pile=state(16,attack)
pile.game.zoneMoves=[{at:0}]
send(pile)
send(state(17,attack))
for(const n of [14,15,16]){
 assert.equal(issued.at(-1),n)
 assert(delivery.waiting)
 done.get(n).resolve()
 await ticks()
}
assert.equal(issued.at(-1),17)
assert(!delivery.waiting)
console.log('PASS live destruction order, prompts, uninterrupted riding, reset, disconnect and final attack')
