import assert from 'node:assert/strict'
import {createPresentation} from '../client/presentation.js'
import {director} from '../server/direction.mjs'
import {recordPlay} from '../racing/pace.mjs'
import {beats,drawRate,drawCue,drawVisible} from '../racing/beats.mjs'

const race=[{impulses:[]},{impulses:[]}]
const game={sides:[{field:[],hand:[]},{field:[],hand:[]}],events:[{kind:'strike',p:0,i:0,j:0},{kind:'damage',p:1,hit:'battle',n:500}]}
const planner=director()
planner.plan({sides:[{field:[{code:70902743,position:1}]},{field:[]}],events:[]})
game.lines=planner.plan(game)
recordPlay(race,game,game.lines.timing)
assert.equal(race[1].impulses[0].delay,1.48)
assert.deepEqual(beats(game),[810,0])
assert.deepEqual(beats({...game,events:[{kind:'phase',phase:512},{kind:'chain'},{kind:'draw'}]},null,[null,'JAKfx1']),[1160,1770,1700])
recordPlay(race,{...game,events:[]})
assert.equal(race[1].impulses.length,1)

// Exercise the actual presentation loop with a controlled clock and no browser.
const noop=()=>{}
function harness(ctx){
 const presentation=createPresentation({
  seat:ctx.seat,names:ctx.names,assets:ctx,now:ctx.performance.now,wait:ctx.wait,later:ctx.setTimeout,
  current:(g,version)=>ctx.game===g&&ctx.seq===version,
  sound:{voice:ctx.voice,tone:ctx.tone,prepare:noop,
   draw:(cue,lead)=>{if(ctx.enabled)ctx.playDraw(null,cue,lead)}},
  view:{...ctx,lock:value=>{ctx.busy=value},commit:noop,hit:ctx.display}
 })
 return (old,g,version)=>presentation.present(ctx.s,old,g,version)
}
for(const mode of ['draw0','draw1','drawAfterCast','mute','interrupt','hit','block','zero','slow']){
 const draw=/draw|mute/.test(mode),p=Number(mode==='draw1')
 const g=structuredClone(game)
 if(draw)g.events=[{kind:'draw',p}]
 if(mode==='block')g.events=[{...g.events[0],kind:'block'}]
 if(mode==='zero')g.events[1].n=0
 if(mode==='slow'){
  g.sides[1].field=[{code:1,position:1}]
  g.events.unshift({kind:'chain',p:0,i:0,zone:16,code:1})
 }
 if(draw||mode==='block'||mode==='slow')g.lines={events:['cue'],field:[{},{}],timing:beats(g)}
 const s={fields:[[3],[]],hits:[],cast:mode==='drawAfterCast'?{p:0}:null},sounds=[],updates=[]
 let now=0
 const never=()=>new Promise(()=>{})
 const ctx={game:g,s,seq:1,busy:false,seat:0,solo:false,enabled:mode!=='mute',audio:{},preload:never,
  playDraw:(_,key,lead)=>sounds.push([key,now+lead*1000]),
  performance:{now:()=>now},render:noop,board:noop,header:noop,
  names:['a','b'],name:noop,say:noop,info:noop,ensureModel:never,loadCards:never,materials:null,
  models:[],codes:[],strike:()=>({}),$:()=>({style:{setProperty:noop}}),display:()=>updates.push(now),
  tone:k=>{if(ctx.enabled)sounds.push([k,now])},voice:key=>{if(ctx.enabled&&key)sounds.push([key,now])},
  wait:async ms=>{
   if(draw){
    assert.equal(s.cast,null)
    assert.deepEqual(sounds,[])
    for(let f=0;f<=160;f+=2)if(drawVisible(p,f)&&f>=drawCue(p)){now=f/drawRate*1000;s.onDraw?.(f)}
    now=ms
   }else now+=ms
   if(mode==='interrupt')ctx.seq++
  }}
 await harness(ctx)(null,g,1)
 if(draw){
  if(mode==='mute')assert.deepEqual(sounds,[])
  else{
   assert.equal(sounds.length,2)
   assert.equal(sounds[0][0],'cue')
   const speechEnd=sounds[0][1]+(p?530:340)
   assert(Math.abs(speechEnd+(p?0:100)-(p?135:130)/96*1000)<1)
   assert(Math.abs(sounds[1][1]-sounds[0][1])<20)
  }
 }else if(mode==='hit'||mode==='slow'){
  const t=mode==='hit'?1480:1460
  assert.deepEqual(updates,[t])
  assert.deepEqual(sounds.at(-1),[125,t])
  assert.equal(s.hits[1].amount,500)
 }else assert.deepEqual(updates,[])
 if(mode!=='interrupt')assert.equal(ctx.busy,false)
}
console.log('PASS draw visibility, mute, slow assets, interruption, dragon removal, LP, impact and recovery')
for(const sync of [false,true]){
 const old={sides:[{field:[null]},{field:[]}]}
 const g={sides:[{field:[{position:1,code:42,level:4}],hand:[]},{field:[]}],
  events:[{kind:'arrival',p:0,i:0,extra:sync}],lines:{events:[],field:[{0:'summon'},{}]}}
 const delays=[],clips=[],timers=[],labels=[]
 const ctx={s:{departures:new Map()},game:g,seq:1,seat:0,enabled:false,
  render:noop,board:noop,header:noop,ensureModel:noop,materials:null,
  performance:{now:()=>0},wait:async ms=>delays.push(ms),
  setTimeout:(fn,ms)=>timers.push({fn,ms}),announce:(c,n,l,start)=>labels.push(start),
  voice:key=>{if(key)clips.push(key)},codes:[42],say:noop,name:String,names:['A','B']}
 await harness(ctx)(old,g,1)
 assert.deepEqual(delays,[sync?3300:2010])
 assert.deepEqual(labels,[sync?1490:510])
 assert.equal(ctx.s.cast,null)
 assert.equal(ctx.busy,false)
 if(sync){
  assert.equal(timers[0].ms,1490)
  ctx.seq++
  timers[0].fn()
  assert.deepEqual(clips,[])
 }else assert.deepEqual(clips,['summon'])
}
console.log('PASS normal summon, synchro timing and stale voice cancellation')

// A material choice unlocks input without committing the intermediate field.
// The next arrival compares against the pre-material field unless the room reset.
for(const reset of [true,false]){
 const commits=[],locks=[],delays=[]
 const scene={departures:new Map()}
 const field=c=>({sides:[{field:[c],hand:[]},{field:[]}],events:[]})
 const old=field({code:1,position:1})
 const mid={...field(null),summoning:true,events:[{kind:'leave',p:0,i:0,why:'material'}]}
 const next=field(null)
 const presenter=createPresentation({
  seat:0,names:[],current:()=>true,wait:async ms=>delays.push(ms),
  assets:{ensureModel:noop},sound:{voice:noop},
  view:{lock:b=>locks.push(b),commit:g=>commits.push(g)}
 })
 await presenter.present(scene,old,mid,1)
 assert.equal(commits.length,0)
 if(reset)presenter.reset()
 await presenter.present(scene,mid,next,2)
 assert.deepEqual(locks,[true,false,true,false])
 assert.deepEqual(commits,[next])
 assert.deepEqual(delays,reset?[]:[900])
}
console.log('PASS material batch, prompt unlock and room reset')

{
 const clips=[],old={sides:[{field:[null]},{field:[]}]}
 const g={sides:[{field:[{position:1,code:60800381,level:5}],hand:[]},{field:[]}],
  events:[{kind:'arrival',p:0,i:0,extra:true},{kind:'chain',p:0,i:0,code:60800381,zone:4,onSummon:true},
   {kind:'chain',p:0,i:0,zone:16,code:11069680}],lines:{events:[null,'trigger','material'],field:[{0:'summon'},{}]}}
 let timer
 const ctx={s:{departures:new Map()},game:g,seq:1,seat:0,performance:{now:()=>0},
  wait:async ms=>{if(ms===3300)timer()},setTimeout:fn=>{timer=fn},voice:k=>{if(k)clips.push(k)},
  codes:[60800381],names:['A','B'],say:noop,name:String,info:noop,tone:noop,trigger:noop,
  announce:noop,ensureModel:noop,loadCards:async()=>{},failed:e=>{throw e}}
 await harness(ctx)(old,g,1)
 assert.deepEqual(clips,['summon','trigger','material'])
}
console.log('PASS entrance before mandatory effect and subsequent chain link')
