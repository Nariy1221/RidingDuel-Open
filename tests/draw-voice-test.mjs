import assert from 'node:assert/strict'
import {voiceConfig} from '../server/voices.mjs'
import {Duel} from '../engine/engine.mjs'
import {director} from '../server/direction.mjs'
import {createPresentation} from '../client/presentation.js'
import {drawCue} from '../racing/beats.mjs'
const noop=()=>{}
for(const actor of [0,1]){
 const duel=new Duel(actor,2,true)
 const room=director()
 let spell=false,done=false
 try{
  for(let k=0;k<30;k++){
   const g=duel.view(actor),q=duel.prompt
   const plan=room.plan(g,null,0,q.kind)
   if(spell||q.kind!=='SELECT_IDLECMD')assert.equal(plan.turnBoard,undefined)
   for(const draw of g.events.filter(e=>e.kind==='draw')){
    assert.equal(draw.turnDraw,!spell)
    if(spell)done=true
   }
   if(done)break
   let i=0
   if(q.kind==='SELECT_IDLECMD'){
    i=duel.actor===actor?q.rows.findIndex(x=>x.code===100100023&&x.label.startsWith('发动')):-1
    if(i<0)i=q.rows.findIndex(x=>x.label.startsWith('结束回合'))
    else spell=true
   }else if(q.kind==='SELECT_CHAIN')i=q.rows.findIndex(x=>x.label.startsWith('不发动'))
   else if(q.kind==='SELECT_PLACE')i=q.rows.findIndex(x=>x.place>=0)
   if(q.multi)i=Array.from({length:q.multi.min},(_,j)=>j)
   assert(duel.answer(duel.actor,i))
  }
  assert(done)
 }finally{duel.destroy()}
 for(const seat of [0,1])for(const turnDraw of [true,false])for(const split of [true,false]){
  const state={departures:new Map()},calls=[],sides=[0,1].map(()=>({hand:[],field:[],lp:4000}))
  const events=[{kind:'draw',p:actor,turnDraw}]
  const g={sides,events},old={sides,events:[]}
  if(split)g.frames=[{at:0,sides}]
  const dir=director(()=>0,[],voiceConfig(['A','B'].map(draw=>({cards:{},events:{draw}}))))
  g.lines=dir.plan(g)
  // Exercise the actual frame callback twice, verifying the one-shot guard.
  assert.equal(g.lines.events[0],turnDraw?['A','B'][actor]:undefined)
  const scheduled=[],dealt=[]
  const presenter=createPresentation({seat,names:[],current:()=>true,now:()=>0,
   later:(fn,ms)=>scheduled.push({fn,ms}),
   wait:async()=>{
    for(const task of scheduled.splice(0)){
     assert(task.ms>0&&task.ms<1000)
     task.fn()
    }
    state.onDraw?.(drawCue(actor));state.onDraw?.(drawCue(actor))},
   assets:{ensureModel:noop},sound:{voice:noop,prepare:noop,draw:()=>calls.push('line'),cue:k=>{calls.push(k);return true}},
   view:{lock:noop,commit:noop,drawHand:hand=>dealt.push(hand),failed:e=>{throw e}}})
  await presenter.present(state,old,g,1)
  assert.deepEqual(dealt,seat===actor?[sides[seat].hand]:[])
  assert.deepEqual(calls,turnDraw?['line','draw']:['draw'])
 }
}
console.log('PASS both actors, normal and spell draws, both views, split and plain, paper once')
