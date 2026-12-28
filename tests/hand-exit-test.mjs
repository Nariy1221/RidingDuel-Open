import assert from 'node:assert/strict'
import {scenario} from './lab.mjs'
import {HandMoves,handView} from '../engine/hand-moves.mjs'
import {exitPlan} from '../client/hand-exit.js'
import {createPresentation} from '../client/presentation.js'

for(const first of [0,1])for(const p of [0,1]){
 const hand=[5,4,5,6],hands=[[],[]]
 hands[p]=hand.slice()
 const log=new HandMoves(hands)
 for(const [index,to] of [[2,16],[0,8]]){
  log.move({from:{location:2,sequence:index,controller:first^p},to:{location:to},reason:0},first,0,2)
 }
 const mine=log.forSeat(p)
 assert.deepEqual(exitPlan(hand,mine),{keep:[1,3],exits:[{origin:2,to:16}]})
 assert.equal(exitPlan([5,6,5,4],mine),null)
 assert.deepEqual(handView({handMoves:log},p^1),{})
 log.gain(p,1,2,{zone:1},[{code:5}])
 log.confirm([{location:2,controller:p^first,sequence:2,code:5}],first,2,2)
 assert.equal(mine[0].at,0)
 assert.deepEqual(log.forSeat(p^1)[0].items,[{code:5,public:true}])
}
const noop=()=>{}
for(const [key,route,expected] of [
 ['junk',['发动 废品转换者','效果遮蒙者'],[0,1]],
 ['discard',['选择 高速战士'],[3]],
 ['junk',['结束回合','结束回合','结束回合','废品转换者'],[0]],
 ['junk',['召唤 废品转换者','怪兽区 1'],[]],
 ['junk',['盖放 神圣防护罩','魔陷区 1'],[]],
 ['junk',['结束回合','结束回合','发动 高速魔法·成金哥布林','魔陷区 1'],[]]
]){
 const {duel:d}=scenario(key)
 try{
  let old
  for(const label of route){
   old=d.view(0)
   const i=d.prompt.rows.findIndex(r=>r.label.startsWith(label))
   assert(i>=0,label)
   assert(d.answer(d.actor,d.prompt.multi?[i]:i))
  }
  const g={...d.view(0),...handView(d,0)}
  const out=g.handMoves.filter(m=>m.out)
  const plan=exitPlan(old.sides[0].hand,out)
  assert.deepEqual(plan.exits.map(x=>x.origin),expected)
  assert.equal(g.events.filter(e=>e.kind==='arrival').length,expected.length?0:1)
  assert(!d.handMoves.forSeat(1).some(m=>m.out))
  if(expected.length){
   const calls=[]
   let now=0
   const player=createPresentation({seat:0,names:[],current:()=>true,now:()=>now,
    wait:async ms=>{now+=ms},assets:{ensureModel:noop,name:String},sound:{voice:noop},
    view:{lock:noop,commit:()=>calls.push('commit'),failed:e=>{throw e},say:noop,
     handExit:(batch,previous,beforeDraw)=>{
      assert.equal(old,previous)
      assert.deepEqual(batch,out)
      assert.equal(beforeDraw,route.length===4)
      calls.push('out')
      return Promise.resolve()
     },gain:()=>assert.fail('outgoing cards cannot be gains')}})
   await player.present({departures:new Map()},old,g,1)
   assert.deepEqual(calls,['out','commit'])
  }
  console.log('PASS',route.join(' / '))
 }finally{d.destroy()}
}
