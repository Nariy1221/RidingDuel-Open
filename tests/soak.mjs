import assert from 'node:assert/strict'
import {Duel} from '../engine/engine.mjs'
import {decide} from '../ai/bot.mjs'
import {presets} from '../engine/decks.mjs'
const rounds=Number(process.argv[2]??50)
assert(Number.isInteger(rounds)&&rounds>0&&rounds<=500)
const totals={wins:[0,0,0],answers:0,draw:0,arrival:0,leave:0,damage:0}
for(let i=0;i<rounds;i++){
 const seats=[presets[(i*2)%presets.length],presets[(i*2+1)%presets.length]]
 const duel=new Duel(i%2,1+((i>>1)%2),false,seats)
 try{
  let steps=0
  while(duel.winner==null&&steps++<1500){
   const seat=duel.actor,view=duel.view(seat)
   for(const e of view.events)if(['draw','arrival','leave','damage'].includes(e.kind))totals[e.kind]++
   const choice=decide(view)
   assert(duel.answer(seat,choice),'bot rejected '+view.prompt.kind)
   totals.answers++
  }
  assert(duel.winner!=null,'decision budget exceeded, round '+i+' '+duel.prompt?.kind)
  totals.wins[duel.winner]++
 }finally{duel.destroy()}
 if((i+1)%10===0){
  global.gc?.()
  const {heapUsed,rss}=process.memoryUsage()
  console.log(JSON.stringify({rounds:i+1,heapUsed,rss,...totals}))
 }
}
