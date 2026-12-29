import assert from 'node:assert/strict'
import {reel} from '../client/reel.js'
import {liveDelivery} from '../client/live-delivery.js'
import {movieClock} from '../client/movie.js'
import {createPresentation} from '../client/presentation.js'

const noop=()=>{},flush=()=>new Promise(done=>setImmediate(done))
const board=()=>({sides:[0,1].map(()=>({hand:[],field:Array(10).fill(null)}))})
const leave=i=>({kind:'leave',i,p:0,why:'destroy'})
const group=[leave(0),leave(1),leave(2)]
const frame=(seq,at,events=[],game={})=>({seq,at,events,game:{...board(),...game}})
const rider=m=>[m,144,-2,0,0,0,'',0,0]
async function playback(frames,options={}){
 let tick,now=0,api,active=true
 const steps=[],end=[],errors=[],audio=[],ride={},hold=Promise.withResolvers()
 const clock={now:()=>now,set:noop,speed:1,onFrame:f=>tick=f,wait:ms=>{assert.equal(ms,500);return hold.promise}}
 const gates=new Map()
 const host={frames,index:0,history:[],track:{},meta:{launch:0},path:[[0,rider(0),rider(0)],[1000,rider(40),rider(40)]],
  current:()=>active,ready:x=>api=x,offset:options.offset,progress:i=>steps.push(frames[i].seq),time:noop,
  end:()=>end.push('end'),fail:e=>errors.push(e),located:()=>{api.control(true,1,false);end.push('located')}}
 await reel(host,{clock,stream:ride,seat:0,ensureModel:noop,loadCards:noop,
  initSound:()=>({tick:t=>audio.push(t),set:noop}),diag:{movie:noop,failure:noop,record:noop},
  receive(a){
   if(!a.game||a.still)return
   if(options.receive)return options.receive(a)
   const gate=Promise.withResolvers()
   gates.set(a.seq,gate)
   return gate.promise
  }})
 if(!options.offset)api.control(false,1,true)
 return {steps,end,errors,api,ride,audio,hold,gates,detach(){active=false},
  at(t){now=t;tick?.()},async finish(i){gates.get(i).resolve();await flush()}}
}

// Two non-moving frames mature during a destruction. They must drain in
// the same order as live play even if they share a server timestamp.
const batch=[frame(1,0,group),frame(2,60,[{kind:'declare'}]),frame(3,60,[{kind:'damage'}],{winner:1})]
const live=[],gates=new Map()
const delivery=liveDelivery(a=>{
 live.push(a.seq)
 const gate=Promise.withResolvers()
 gates.set(a.seq,gate)
 return gate.promise
},noop)
const p=await playback(batch)
for(const f of batch)delivery.receive({type:'state',online:[true,true],stage:f.game.winner!=null?'end':'duel',game:{...f.game,events:f.events},seq:f.seq})
p.at(0);p.at(60);p.at(210)
assert.deepEqual(p.steps,[1])
assert.equal(p.audio.at(-1),210)
assert.equal(p.ride.read().meters,8.4)
for(const seq of [1,2,3]){
 assert.deepEqual(p.steps,live)
 gates.get(seq).resolve()
 await p.finish(seq)
 assert.deepEqual(p.steps,live)
 assert.equal(p.end.length,0)
}
p.hold.resolve();await flush()
assert.deepEqual(p.end,['end'])

// Exercise the real presenter's pre-commit entry dependency and its
// post-commit barrier, without relying on renderer timings.
let seq,old=board()
for(let i=0;i<3;i++)old.sides[0].field[i]={code:i+1,position:1}
const entry=Promise.withResolvers(),retire=Promise.withResolvers(),log=[]
const state={fields:[[],[]],departures:new Map(),waitForEntries:f=>f(0,0)?entry.promise:undefined,waitForDestruction:()=>retire.promise}
const presenter=createPresentation({seat:0,names:[],current:(_,v)=>seq===v,now:()=>0,wait:async()=>{},
 assets:{name:noop,codes:[],ensureModel:noop,loadCards:async()=>{}},sound:{voice:noop,tone:noop},
 view:{say:noop,lock:noop,failed:e=>{throw e},commit:()=>log.push('commit'+seq),settle:()=>log.push('settle'+seq)}})
const q=await playback([frame(1,0,group),frame(2,100)],{receive(a){
 seq=a.seq;log.push('start'+seq)
 const last=old;old=a.game
 return presenter.present(state,last,old,seq)
}})
q.at(0);await flush();q.at(100);await flush()
assert.deepEqual(log,['start1'])
entry.resolve();await flush()
assert.deepEqual(log,['start1','commit1'])
q.api.control(true,2,false)
retire.resolve();await flush()
assert.deepEqual(log,['start1','commit1','settle1'])
q.api.control(false,2,true);q.at(105);await flush()
assert.deepEqual(log,['start1','commit1','settle1','start2','commit2','settle2'])
q.api.dispose();q.hold.resolve();await flush()
assert.deepEqual(q.end,[])

// Both sides of a movement are protected. Quiet unqueued prompts can
// still supersede each other; stale completion cannot release a new owner.
for(const data of [{frames:[{}]},{zoneMoves:[{}]},{handMoves:[{}]}]){
 const r=await playback([frame(1,0),frame(2,1),frame(3,2,[],data),frame(4,3)])
 r.at(0);r.at(5)
 assert.deepEqual(r.steps,[1,2])
 await r.finish(1);assert.deepEqual(r.steps,[1,2])
 await r.finish(2);assert.deepEqual(r.steps,[1,2,3])
 await r.finish(3);assert.deepEqual(r.steps,[1,2,3,4])
}
for(const dispose of [false,true]){
 const r=await playback(batch,{offset:150})
 r.at(0);r.at(150)
 assert.deepEqual(r.end,['located'])
 assert.deepEqual(r.steps,[1])
 r.api.control(false,2,true);r.at(160)
 if(dispose)r.api.dispose()
 else r.detach()
 await r.finish(1);r.at(500)
 assert.deepEqual(r.steps,[1])
}
const err=await playback(batch)
err.at(0);err.at(100);err.gates.get(1).reject(Error('interrupted'));await flush()
assert.equal(err.errors.length,1)
assert.deepEqual(err.steps,[1])

// A deterministic loading clock advances independently of playback. A
// paused replay has a frozen now(), but preparation must keep yielding.
const real=globalThis.performance,scheduler=globalThis.scheduler
try{
 let elapsed=0,yields=0
 globalThis.performance={now:()=>elapsed+=2}
 const {prepareEntry}=await import('../effects/entry-floor.js?movie-budget')
 const clock=movieClock(),at=clock.now()
 globalThis.scheduler={async yield(){yields++}}
 const matrix=[0,-.2,0,-.1,0].map(y=>[1,0,0,0,0,1,0,y,0,0,1,0])
 const actor={height:1,entry:{},clips:{idle:[[0,0,0,1,1,1,[0,0,0]]]},rig983:{j:[[0]],w:[[1]],wii60:{enter:matrix}}}
 await prepareEntry(actor,{native:true})
 assert.ok(yields>0)
 assert.equal(clock.now(),at)
}finally{
 globalThis.performance=real
 if(scheduler===undefined)delete globalThis.scheduler
 else globalThis.scheduler=scheduler
}
console.log('PASS replay movement dependencies, queued prompts, pause, stale seek, finish, audio and loading clock')
