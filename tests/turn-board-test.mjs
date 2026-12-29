import assert from 'node:assert/strict'
import {Duel} from '../engine/engine.mjs'
import {director} from '../server/direction.mjs'
import {voiceConfig} from '../server/voices.mjs'
import {turnDrawDelay} from '../racing/beats.mjs'

const cues=['turn0','turn1']
const profiles=voiceConfig(cues.map(turnStart=>({events:{turnStart},cards:{}})))
for(const world of [1,2])for(const first of [0,1]){
 const duel=new Duel(first,world,true),dir=director(()=>0,cues,profiles)
 try{
  let previous
  for(let turn=1;turn<=3;turn++){
   const g=duel.view(0),q=duel.prompt
   const plan=dir.plan(g,null,0,q.kind)
   assert.equal(g.turn,turn)
   if(!previous)assert.equal(plan.turnBoard,undefined)
   else{
    const stats=x=>x.sides.map(({lp,sp})=>({lp,sp}))
    assert.deepEqual(plan.turnBoard,{previous:previous.active,from:stats(previous),to:stats(g),cue:cues[g.active],lead:600})
    assert.deepEqual(g.sides.map(s=>s.sp),[turn-1,turn-1])
    const check=(kind,change={})=>{
     const test=director()
     test.plan(previous)
     return test.plan({...g,...change},null,0,kind)
    }
    const idle='SELECT_IDLECMD'
    for(const kind of ['SELECT_CHAIN','SELECT_EFFECTYN','SELECT_CARD',undefined]){
     const other=check(kind)
     assert.equal(other.turnBoard,undefined)
     assert.equal(plan.timing.at(-1)-other.timing.at(-1),turnDrawDelay+600)
    }
    for(const diff of [{links:[{}]},{turn:previous.turn},{winner:1}])
     assert.equal(check(idle,diff).turnBoard,undefined)
    const skipped=check(idle,{events:[]})
    assert(skipped.turnBoard.afterMs>0)
    const legacy=check(idle,{sides:g.sides.map((s,i)=>({...s,sp:i?12:0}))}).turnBoard
    assert.equal(legacy.lead,0)
    assert.deepEqual(legacy.to.map(s=>s.sp),[0,12])
   }
   previous=g
   if(turn<3)assert(duel.answer(duel.actor,q.rows.findIndex(r=>r.label.startsWith('结束回合'))))
  }
 }finally{duel.destroy()}
}
console.log('turn board: both worlds and seats, timing, prompts and public counters passed')
import {practice} from '../server/practice.mjs'
process.env.RD_DEV='1'
for(const first of [0,1])for(const world of [1,2]){
 const slots=Array(10).fill(0)
 slots[(first^1)*5]=89631139
 const {setup}=practice({track:'classic',meters:280,first,slots,players:[0,1].map(()=>({lp:4000,hand:[],grave:[],removed:[],top:[11091375],back:[],extra:[]}))})
 const d=new Duel(first,world,false,[],{setup,preview:true}),room=director()
 let prior,hit=false
 try{
  for(let i=0;i<10;i++){
   const g=d.view(0),q=d.prompt
   const plan=room.plan(g,null,0,q.kind,d.damageLoss)
   if(g.events.some(e=>e.kind==='damage')){
    hit=true
    assert.equal(g.sides[first].lp,1000)
    assert.equal(g.sides[first].sp,world===1?0:1)
    if(world===1){
     const board=plan.damageBoard
     assert.equal(board.previous,first^1)
     assert.deepEqual(board.from[first],{lp:1000,sp:1})
     assert.deepEqual(board.to[first],{lp:1000,sp:0})
     for(const [kind,patch] of [['SELECT_CHAIN',{}],['SELECT_BATTLECMD',{winner:first^1}],['SELECT_BATTLECMD',{events:[...g.events,g.events.at(-1)]}]]){
      const test=director()
      test.plan(prior)
      assert(!test.plan({...g,...patch},null,0,kind,d.damageLoss).damageBoard)
     }
    }else assert(!plan.damageBoard)
    break
   }
   assert(!plan.damageBoard)
   const k=q.rows.findIndex(r=>r.label.startsWith(g.turn===1?'结束回合':q.kind==='SELECT_IDLECMD'?'战斗':'攻击'))
   assert(k>=0&&d.answer(d.actor,k))
   prior=g
  }
  assert(hit)
 }finally{d.destroy()}
}
console.log('damage board: both seats and worlds, capped loss, response and lethal guards passed')

// Jar of Greed: pass throughout or activate at end, draw or standby.

for(const fire of [0,512,1,2])for(const first of [0,1])for(const w of [1,2]){
 const {setup}=practice({track:'classic',meters:280,first,slots:Array(10).fill(0),players:[0,1].map(p=>({lp:4000,hand:[],grave:[],removed:[],top:[11091375],back:p===first?[]:[83968380],extra:[]}))})
 const d=new Duel(first,w,false,[],{setup,preview:true}),r=director(()=>0,cues,profiles)
 let count=0,fired=false
 try{
 for(let i=0;i<24;i++){
  const g=d.view(0),q=d.prompt
  const shown=r.plan(g,null,0,q.kind).turnBoard
  if(g.turn===2&&q.kind==='SELECT_IDLECMD'){
   assert.equal(shown.previous,first)
   assert.equal(shown.cue,cues[1-first])
   assert.deepEqual(shown.from.map(s=>s.sp),[0,0])
   assert.deepEqual(shown.to.map(s=>s.sp),[1,1])
   assert(!r.plan(g,null,0,q.kind).turnBoard)
  }else assert(!shown)
  if(!fired&&q.kind==='SELECT_CHAIN'&&g.turn===(fire===512?1:2)&&g.phase===fire){
   assert(d.answer(d.actor,q.rows.findIndex(x=>x.code===83968380)))
   fired=true
   continue
  }
  if(q.kind==='SELECT_CHAIN'){count++;assert(!shown)}
  if(g.turn>=2&&q.kind==='SELECT_IDLECMD')break
  assert(d.answer(d.actor,q.kind==='SELECT_IDLECMD'?q.rows.findIndex(x=>x.label.startsWith('结束回合')):q.pass??0))
 }
 assert(count>0)
 assert.equal(fired,!!fire)
 const end=d.view(0)
 assert.equal(end.turn,2)
 assert.equal(end.phase,4)
 assert.deepEqual(end.sides.map(s=>s.sp),[1,1])
 if(fired)assert(end.sides[1-first].grave.includes(83968380))

 }finally{d.destroy()}
}
console.log('PASS turn announcement exactly once after 16 response paths')
