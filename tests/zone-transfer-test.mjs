import assert from 'node:assert/strict'
import {scenario} from './lab.mjs'
import {handView,HandMoves} from '../engine/hand-moves.mjs'
import {createPresentation} from '../client/presentation.js'

// A mill followed by normal spell cleanup must only have one pile transfer.
const {duel}=scenario('junk')
try{
 for(const choice of ['结束回合','结束回合','发动 高速魔法·愚蠢的埋葬','魔陷区 1','未知同调士']){
  const i=duel.prompt.rows.findIndex(r=>r.label.startsWith(choice))
  assert(i>=0,choice)
  assert(duel.answer(duel.actor,duel.prompt.multi?[i]:i))
 }
 const {zoneMoves}=handView(duel,0)
 assert.equal(zoneMoves.length,1)
 assert.equal(zoneMoves[0].from.zone,1)
 assert.equal(zoneMoves[0].to.zone,16)
 assert.equal(zoneMoves[0].code,15310033)
 assert.equal(handView(duel,1).zoneMoves[0].from.slot,undefined)
 assert.equal(duel.events.filter(e=>e.kind==='leave').length,1)
}finally{duel.destroy()}

const location=(zone,position=1)=>({controller:1,location:zone,sequence:3,position})
for(const first of [0,1]){
 const log=new HandMoves([[],[]])
 const add=(a,b,face=1,end=1,reason=64)=>log.move({
  card:44508094,from:location(a,face),to:location(b,end),reason
 },first,0,1)
 add(4,1,1,10)
 add(4,64,1,8)
 add(8,1,8,10)
 add(1,32,8,8)
 add(16,32)
 add(32,16)
 for(const [a,b] of [[4,16],[4,32],[8,16],[16,4],[1,1],[32,4],[64,4]])add(a,b)
 add(4,1,1,10,1)
 for(const seat of [0,1]){
  const moves=handView({handMoves:log},seat).zoneMoves
  assert.deepEqual(moves.map(m=>m.to.zone),[1,64,1,32,32,16])
  assert.equal(moves[0].from.p,1^first)
  assert.equal(moves[2].from.slot,8)
  assert.deepEqual(moves.map(m=>m.code),[44508094,44508094,0,0,44508094,44508094])
  assert(moves.every(m=>!('sequence' in m.to)&&!('slot' in m.to)))
 }
}

const noop=()=>{},sides=[0,1].map(()=>({hand:[],field:[],lp:4000}))
const log=new HandMoves([[],[]])
for(const [at,link,a,b,code] of [[0,2,16,32,3],[1,2,32,16,1],[1,2,32,16,2],[1,2,32,16,3],[2,1,4,64,4]]){
 log.move({card:code,from:location(a),to:location(b)},0,at,link)
}
const seen=[]
const player=createPresentation({seat:0,names:[],current:()=>true,now:()=>0,wait:async()=>{},
 assets:{ensureModel:noop},sound:{voice:noop},view:{lock:noop,commit:()=>seen.push('commit'),
 failed:e=>{throw e},transfer:batch=>seen.push(batch.map(m=>m.code)),gain:()=>assert.fail('not a hand gain')}})
const g={sides,events:[{kind:'target'},{kind:'resolve',link:2,depth:2},{kind:'resolve',link:1,depth:2}],
 frames:[{at:1,sides}],...handView({handMoves:log},0)}
await player.present({departures:new Map()},{sides,events:[]},g,1)
assert.deepEqual(seen,[[3],[1,2,3],'commit',[4],'commit'])
seen.length=0
await player.present({departures:new Map()},null,g,1)
assert(!seen.some(Array.isArray))
console.log('PASS mill, cleanup, privacy, both seats, simultaneous returns, frame ownership and initial sync')
