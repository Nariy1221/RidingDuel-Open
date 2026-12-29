import assert from 'node:assert/strict'
import {EventEmitter} from 'node:events'
import {setTimeout as wait} from 'node:timers/promises'
import {Duel} from '../engine/engine.mjs'
import {presets} from '../engine/decks.mjs'
import {verifyReplay} from '../engine/replay.mjs'
import {decide} from '../ai/bot.mjs'
import {computer} from '../ai/controller.mjs'

class Fake extends EventEmitter{
 postMessage(packet){this.packet=structuredClone(packet)}
 terminate(){this.stopped=true}
}
for(const difficulty of ['normal','hard'])for(const mode of ['normal','timeout','exit','error','invalid','startup','reset']){
 const d=new Duel(0,2,true,[],{record:true,preview:true})
 const seat=d.actor,v=d.view(seat),classic=decide(v),errors=[],w=new Fake()
 const bot=computer(seat,presets[seat],{
  difficulty,start(list,level){assert.equal(level,difficulty);if(mode==='startup')throw Error('fault');return w},
  report:r=>errors.push(r)
 })
 try{
  bot.prepare(d,10,1,v)
  if(mode!=='startup'){
   const data=w.packet.view,o=data.sides[1-seat]
   for(const key of ['trace','seed','frames','events','decks','recording'])assert(!(key in data))
   assert.deepEqual(o.hand,[])
   assert.deepEqual(o.extra,[])
   assert(!data.prompt.rows.some(r=>'data' in r))
   w.emit('message',{seq:9,a:0})
   assert(!bot.ready)
   assert(!bot.play(d,10))
  }
  if(mode==='timeout'){
   await wait(1020)
   assert(w.stopped)
  }
  if(mode==='error'||mode==='exit')w.emit(mode,Error('fault'))
  if(mode==='reset')bot.close()
  w.emit('message',{seq:10,a:mode==='invalid'?-42:classic})
  w.emit('message',{seq:10,a:-1})
  assert(!bot.play(d,11))
  assert(!bot.play({...d},10))
  const origin=d.prompt
  d.prompt={...origin}
  assert(!bot.play(d,10))
  d.prompt=origin
  assert.equal(d.recording.steps.length,0)
  if(mode==='reset'){assert(!bot.play(d,10));continue}
  assert(bot.ready)
  assert(bot.play(d,10))
  assert(!bot.play(d,10))
  assert.equal(d.recording.steps.length,1)
  assert.deepEqual(d.recording.steps[0].index,classic)
  assert.equal(verifyReplay(d.recording).steps,1)
  assert.equal(errors.length,mode==='normal'?0:1)
  if(mode==='timeout'){
   assert.equal(errors[0],'timeout')
   assert(w.stopped)
   // Timeout retires the worker for this duel, including the next prompt.
   if(d.actor===seat&&d.winner==null){
    const next=d.view(seat)
    bot.prepare(d,11,2,next)
    assert(bot.ready);assert(bot.play(d,11))
    assert.equal(w.packet.seq,10)
    assert.deepEqual(d.recording.steps.at(-1).index,decide(next))
    assert.equal(verifyReplay(d.recording).steps,2)
   }
  }
 }finally{bot.close();d.destroy()}
}
console.log('PASS CPU expiry, reset, duplicate, stale, timeout, invalid, startup, exit, error and recorded fallback')
