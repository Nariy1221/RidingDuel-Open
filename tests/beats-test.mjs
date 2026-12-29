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
assert.deepEqual(beats({...game,events:[{kind:'phase',phase:512},{kind:'chain'},{kind:'draw'}]},null,[null,'sample'],{sample:1770}),[1160,1770,1700])
recordPlay(race,{...game,events:[]})
assert.equal(race[1].impulses.length,1)

// The first spell uses just the hand release, flip or pulse. A later link
// keeps its build and dock, and a recorded duration remains authoritative.
{
 const field=card=>({sides:[{hand:[],field:[null,null,null,null,null,card]},{hand:[],field:[]}]})
 const face={code:100100516,position:1},back={...face,position:8}
 for(const [before,link,ms] of [[null,1,1080],[back,1,890],[face,1,510],[back,2,1200]]){
  const e={kind:'chain',link,p:0,i:5,zone:8,monster:false,code:face.code}
  const g={...field(face),events:[e]},prior=field(before)
  assert.deepEqual(beats(g,prior),[ms])
  const actions=[],noop=()=>{}
  const presenter=createPresentation({seat:0,names:['a','b'],current:()=>true,
   now:()=>0,wait:async t=>actions.push(t),assets:{codes:[face.code],loadCards:async()=>{},ensureModel:noop,name:String},
   sound:{voice:noop,tone:noop,cue:noop},
   view:{failed:e=>{throw e},say:noop,showCards:noop,lock:noop,commit:noop,
    detail:l=>actions.push(l.code),chain:mode=>actions.push(mode)}})
  const scene=()=>({fields:[[],[]],revealed:[[],[]],departures:new Map()})
  await presenter.present(scene(),prior,g,1)
  assert.deepEqual(actions,link===1?[face.code,'build',ms]:[face.code,'build',675,'dock',525])
  if(link===1){
   actions.length=0
   await presenter.present(scene(),prior,{...g,lines:{events:[null],timing:[1270]}},2)
   assert.deepEqual(actions,[face.code,'build',1270])
  }
 }
}
console.log('PASS spell motion timing, first link without dock, subsequent chain and recorded duration')

// Exercise the actual presentation loop with a controlled clock and no browser.
const noop=()=>{}
function harness(ctx){
 const presentation=createPresentation({
  seat:ctx.seat,names:ctx.names,assets:{level:noop,...ctx},now:ctx.performance.now,wait:ctx.wait,later:ctx.setTimeout,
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
 assert.deepEqual(delays,[sync?2541:1548])
 // Readout follows materialisation. The presentation waits above are unchanged.
 assert.deepEqual(labels,[sync?1633:805])
 assert.equal(ctx.s.cast,null)
 assert.equal(ctx.busy,false)
 if(sync){
  assert.equal(timers[0].ms,1147)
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
  wait:async ms=>{if(ms===2541)timer()},setTimeout:fn=>{timer=fn},voice:k=>{if(k)clips.push(k)},
  codes:[60800381],names:['A','B'],say:noop,name:String,info:noop,tone:noop,trigger:noop,
  announce:noop,ensureModel:noop,loadCards:async()=>{},failed:e=>{throw e}}
 await harness(ctx)(old,g,1)
 assert.deepEqual(clips,['summon','trigger','material'])
}
console.log('PASS entrance before mandatory effect and subsequent chain link')

// Check audio against actual presentation events, including separate chain batches.
{
 const cues=[],payments=[],voices=[],state={departures:new Map(),fields:[[0],[]],hits:[]}
 let elapsed=0
 const deck=(sp=10,lp=4000)=>({sides:[{field:[],hand:[],sp,lp:4000},{field:[],hand:[],lp}]})
 const presenter=createPresentation({
  seat:0,names:['A','B'],current:()=>true,now:()=>elapsed,
  wait:async ms=>{if(ms!==5000)elapsed+=ms},
  assets:{codes:[42],strike:()=>({}),ensureModel:noop,loadCards:async()=>{},name:String},
  sound:{cue:(k,delay)=>{cues.push([k,delay]);return true},
   voice:(k,optional,start)=>{if(k){voices.push(k);start?.(2300)}}},
  view:{lock:noop,commit:noop,say:noop,info:noop,hit:noop,failed:e=>{throw e},
   paySP:(p,plan)=>payments.push([p,plan.count]),
   skid:(owner,fatal)=>{assert.equal(owner,1);assert(fatal);state.fall={owner,start:performance.now()};assert.equal(elapsed,2300)}}
 })
 const chain={kind:'chain',p:0,i:0,zone:4,monster:true,code:42,link:1}
 const play=events=>presenter.present(state,deck(),{...deck(),events},1)
 await play([chain])
 assert.deepEqual(cues,[])
 await play([{...chain,link:2},{kind:'negate',link:1},{kind:'resolve',link:2},{kind:'resolve',link:1}])
 assert.deepEqual(cues.splice(0),[['chaincatch',145],['chaincut',0],['chainfree',0]])
 for(const count of [4,7,10]){
  const e={kind:'chain',p:0,i:10,zone:8,code:511600374,link:1}
  await presenter.present(state,deck(),{...deck(10-count),events:[e]},1)
  assert.deepEqual(payments.pop(),[0,count])
  assert.deepEqual(cues.splice(0),[['glow',0]])
 }
 elapsed=0
 await presenter.present(state,deck(),{...deck(10,0),winner:0,
  events:[{kind:'declare',p:0,i:0},{kind:'strike',p:0,i:0,j:-1},{kind:'damage',p:1,n:4000,hit:'direct'}],
  lines:{events:['attack',null,'hurt'],finale:['loss','victory']}},1)
 assert.deepEqual(voices,['attack','victory'])
 assert.deepEqual(cues,[['attack',320]])
}
console.log('PASS monster silence, chain denial, SPC payments, lethal call and one victory line')
{
 const calls=[],scene={departures:new Map()}
 const field=cards=>({sides:[{field:cards,hand:[]},{field:[]}],events:[]})
 const presenter=createPresentation({
  seat:0,names:[],current:()=>true,wait:async()=>{},
  assets:{codes:[42,43],name:String,ensureModel:noop},sound:{voice:(key,optional)=>{if(key)calls.push([key,optional])}},
  view:{commit:noop,lock:noop,announce:noop,say:noop,failed:e=>{throw e}}
 })
 const monster=code=>({code,position:1,level:1})
 const facedown={position:8}
 const next=field([monster(42),monster(43),null,null,null,facedown,facedown])
 next.lines={field:[{0:'first',1:'second',5:'YOU33',6:'YOU33'},{}],events:[]}
 await presenter.present(scene,field([]),next,1)
 assert.deepEqual(calls,[['first',false],['YOU33',false]])
}
console.log('PASS simultaneous summons and sets each use one protected call')

// Destruction clocks start at commit. The next layer and input unlock must
// follow both the ordinary beat and every rendered exit, in either order.
{
 const {hasDestruction,departureBeat}=await import('../racing/beats.mjs')
 const leave=i=>({kind:'leave',why:'destroy',p:0,i})
 const sweep=[leave(0),leave(1),leave(5)]
 const fields=[[{code:10,position:4},{code:11,position:1}]]
 const actors=new Set([10,11])
 assert.equal(departureBeat(sweep,fields,actors),1620)
 assert.equal(departureBeat([leave(0)],fields,actors),1460)
 assert.equal(departureBeat(sweep,fields,new Set()),1180)
 assert.equal(departureBeat([leave(0)],fields,new Set()),910)
 assert.equal(departureBeat([{...leave(0),why:'material'}],fields,actors),0)
 assert.equal(hasDestruction([{kind:'negate',targets:[1,2]}]),false)
 assert(hasDestruction([{...leave(5),why:'other',visual:{kind:'destroy'}}]))
 assert(hasDestruction(sweep))
 const board=()=>({sides:[0,1].map(()=>({hand:[],field:Array(10).fill(null)}))})
 const flush=()=>new Promise(done=>setImmediate(done))
 for(const tempo of ['full','standard','fast'])for(const mode of ['beat','exit','reset','supersede','frames','none']){
  const locks=[],commits=[],settled=[],ticks=[],retire=[]
  const state={tempo,fields:[[],[]],departures:new Map()}
  const g={...board(),events:sweep}
  if(mode==='frames')g.frames=[{at:1,...board()}]
  const presenter=createPresentation({
   seat:0,names:[],current:()=>true,now:()=>0,wait:ms=>new Promise(done=>ticks.push(done)),
   assets:{name:noop,codes:[],ensureModel:noop,loadCards:async()=>{}},sound:{voice:noop,tone:noop},
   view:{say:noop,lock:v=>locks.push(v),failed:e=>{throw e},settle:slice=>settled.push(slice),commit:slice=>{
    commits.push(slice)
    state.waitForDestruction=()=>mode==='none'?undefined:Promise.all(slice.events.map(()=>new Promise(done=>retire.push(done))))
   }}
  })
  const playing=presenter.present(state,board(),g,1)
  await flush()
  assert.equal(commits.length,1)
  assert.deepEqual(settled,[])
  assert.equal(ticks.length,1)
  if(mode==='beat'){
   retire.splice(0).forEach(done=>done())
   await flush()
   assert.deepEqual(locks,[true])
  }
  ticks.shift()()
  await flush()
  if(mode==='reset')presenter.reset()
  if(mode==='supersede')await presenter.present(state,board(),{...board(),events:[]},2)
  if(retire.length){
   const last=retire.pop()
   retire.splice(0).forEach(done=>done())
   await flush()
   assert.equal(commits.length,mode==='supersede'?2:1)
   if(mode!=='supersede')assert.deepEqual(locks,[true])
   assert.equal(settled.length,mode==='supersede'?1:0)
   last()
  }
  if(mode==='frames'){
   await flush()
   assert.equal(commits.length,2)
   ticks.shift()()
   retire.splice(0).forEach(done=>done())
  }
  await playing
  assert.deepEqual(settled,mode==='reset'?[]:mode==='supersede'?commits.slice(1):commits)
  assert.equal(locks.filter(v=>!v).length,mode==='reset'?0:1)
 }
}
// A spent spell has no exit actor. Publish immediately without a phantom wait.
{
 const before={sides:[0,1].map(()=>({field:Array(10).fill(null),hand:[]}))}
 const after=structuredClone(before)
 before.sides[0].field[5]={position:1,code:1}
 after.events=[{kind:'leave',p:0,i:5,why:'resolved'}]
 const log=[]
 await createPresentation({seat:0,names:[],current:()=>true,wait:async ms=>log.push(ms),
  assets:{name:noop,codes:[],ensureModel:noop,loadCards:async()=>{}},sound:{voice:noop,tone:noop},
  view:{lock:v=>log.push(v),commit:()=>log.push('world'),settle:()=>log.push('shown'),failed:e=>{throw e}}
 }).present({fields:[[],[]],departures:new Map()},before,after,1)
 assert.deepEqual(log,[true,'world','shown',false])
}
console.log('PASS destruction timing, grouped exits, layers, stale completion and reset')

// 连锁先反馈。只有同一批离场、变更姿态或交战的演员需要等登场结束。
{
 const flush=()=>new Promise(done=>setImmediate(done))
 for(const seat of [0,1])for(const mode of ['sweep','frames','reset','other','position','target','attacker','direct']){
  const before={sides:[0,1].map(()=>({field:Array(10).fill(null),hand:[]}))}
  before.sides[1].field[2]={code:42,position:1}
  const after=structuredClone(before)
  const log=[]
  let finish,retire
  const entrance=new Promise(done=>{finish=done})
  let active=true
  const state={fields:[[],[]],departures:new Map(),
   waitForEntries:matches=>{
    if(active&&matches(1^seat,2)){log.push('waiting');return entrance}
   }}
  const chain={kind:'chain',link:1,p:1,i:2,zone:4,monster:true,code:42}
  const leave={kind:'leave',p:0,i:5,why:'destroy'}
  after.events=[chain]
  if(mode==='position')after.sides[1].field[2].position=4
  else if(['direct','target','attacker'].includes(mode)){
   after.events=[{kind:'declare',p:0,i:2,j:mode==='target'?2:-1}]
   if(mode==='attacker')after.events[0].p=1
  }else{
   after.events.push(leave)
   if(mode!=='other'){
    after.events.push({...leave,p:1,i:2})
    after.sides[1].field[2]=null
    if(mode==='frames')after.frames=[{at:0,...before}]
   }
  }
  const presenter=createPresentation({
   seat,names:[],current:()=>true,now:()=>0,wait:async()=>{},
   assets:{level:noop,name:noop,codes:[],ensureModel:noop,loadCards:async()=>{}},sound:{voice:noop,tone:noop},
   view:{announce:noop,say:noop,lock:v=>{if(!v)log.push('unlock')},failed:e=>{throw e},
    chain:kind=>log.push(kind),battle:kind=>{if(kind==='declare')log.push(kind)},
    settle:()=>log.push('settled'),commit:slice=>{
     log.push('commit')
     if(slice.events.includes(leave)&&mode==='sweep')state.waitForDestruction=()=>new Promise(done=>{retire=done})
    }}
  })
  const playing=presenter.present(state,before,after,1)
  await flush()
  if(mode==='direct'||mode==='other'){
   assert(!log.includes('waiting'))
   assert.equal(log.at(-1),'unlock')
  }else{
   assert.equal(log.at(-1),'waiting',mode)
   if(after.events.includes(chain))assert.equal(log[0],'build')
   else assert(!log.includes('declare'))
   assert.equal(log.filter(x=>x==='commit').length,mode==='frames'?1:0)
   assert.equal(state.departures.size,0)
   if(mode==='reset')presenter.reset()
  }
  active=false
  finish()
  await flush()
  if(mode==='sweep'){
   assert.equal(log.at(-1),'commit')
   assert.equal(state.departures.size,2)
   retire()
  }
  await playing
  if(mode==='reset'){
   assert.equal(log.at(-1),'waiting')
   assert.equal(state.departures.size,0)
  }else{
   assert.deepEqual(log.slice(-2),['settled','unlock'])
   if(!after.events.includes(chain))assert(log.includes('declare'))
  }
 }
}
console.log('PASS entry dependencies, link feedback, mirrored slots, frames and cancellation')
// A single target can resolve immediately or wait for an equip slot.
// Closing an old chain must never clear a new response in the same update.
for(const state of ['instant','select','equip','next']){
 const events=state==='equip'?[]:[{kind:'target',link:1,p:0}]
 if(state!=='select')events.push({kind:'resolve',link:1,p:0,depth:1})
 const links=['select','next'].includes(state)?[{link:1}]:[]
 const g={events,links,closedChain:state==='select'?[]:[{link:1}],sides:[{hand:[],field:[]},{hand:[],field:[]}]}
 const log=[]
 let time=0
 const show=createPresentation({seat:0,names:['a','b'],current:()=>true,now:()=>time,wait:async ms=>{time+=ms},
  assets:{codes:[],ensureModel:noop},sound:{voice:noop,tone:noop},
  view:{lock:v=>log.push(v),commit:noop,say:noop,failed:e=>{throw e},chain:mode=>{log.push(mode);return mode==='target'}}})
 await show.present({fields:[[],[]]},g,g,1)
 assert.equal(log.at(-1),false)
 assert.equal(log.at(-2)==='finish',!links.length,state)
 assert.equal(time,state==='instant'?530:0,state)
}
console.log('PASS single-target completion, equip placement and next response')

// Automatic equipment placement can return before the original fade begins.
for(const [delay,reset,code,expected] of [[20,false,1,510],[650,false,1,0],[20,true,1,0],[20,false,2,0]]){
 const a={events:[{kind:'target',link:1,p:0}],links:[{code:1,link:1}],prompt:{kind:'SELECT_PLACE'},sides:[{hand:[],field:[]},{hand:[],field:[]}]}
 const b={...a,prompt:null,events:[{kind:'resolve',link:1,p:0,depth:1}],links:[],closedChain:[{link:1,code}]}
 let time=0
 const show=createPresentation({seat:0,names:['a','b'],current:()=>true,now:()=>time,wait:async ms=>{time+=ms},
  assets:{codes:[],ensureModel:noop},sound:{voice:noop,tone:noop},
  view:{lock:noop,commit:noop,say:noop,failed:e=>{throw e},chain:mode=>mode==='target'}})
 const s={fields:[[],[]]}
 await show.present(s,a,a,1)
 assert.equal(time,0)
 if(reset)show.reset()
 time+=delay
 await show.present(s,a,b,2)
 assert.equal(time-delay,expected)
}
console.log('PASS auto-placement carries remaining target time only on the matching action')
