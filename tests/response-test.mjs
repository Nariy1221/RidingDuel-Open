import {liveDelivery,hasMovement} from '../client/live-delivery.js'
import {graveUI} from '../client/grave.js'
import {actionLabel} from '../client/card-location.js'
import {roomConnection} from '../client/room-connection.js'
import vm from 'node:vm'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'

// Run the production socket callbacks and prompt renderer with a minimal DOM.
const src=readFileSync(new URL('../client/client.js',import.meta.url),'utf8')
const section=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)))
const socketCode=section('const delivery=liveDelivery(', "$('speedbox').insert")
const code=socketCode+section('function answer(', 'const drag=handDrag(')+section('const handFaces=', 'function panel(')
const noop=()=>{}
const controls={turnPanel:{close:noop},syncHand:{update:noop,invalidate:noop},liveDelivery,hasMovement,visibleBoard:null,watching:false,actionLabel,drag:{cancel:noop},extra:{reset:noop,paint:noop},picks:{enter:noop,reset:noop,dismiss:noop,prompt:noop,world:noop},
 timing:{auto:noop,paint:noop,prompt:noop,release:noop,reset:noop,enter:noop,skipping:noop},guide:{reset:noop,enter:noop},aim:{cancel:noop},handFaces:[]}
const element=()=>({dataset:{},classList:{remove:noop,add:noop,toggle:noop},append:noop,
 replaceChildren:noop,setAttribute:noop,remove:noop,querySelector:noop})
for(const mode of ['closed','peer','local','throw','solo']){
 const sent=[],nodes={go:{disabled:false}},side={hand:[],field:[]}
 const prompt={kind:'SELECT_CARD',title:'必须选择',rows:[{label:'A'},{label:'B'}]}
 const ctx={...controls,keys:new Set(['KeyW','KeyA']),manual:true,strip:{scrollLeft:0},diag:{record:noop},roomConnection:options=>roomConnection(options,ctx),
  WebSocket:class{
   constructor(){ctx.ws=this}
   readyState=1
   close(){this.readyState=3}
   send(data){if(mode==='throw')throw Error('closed');sent.push(JSON.parse(data))}
  },
  enabled:false,tracks:{room:true,update:noop},location:{},seat:0,other:1,solo:mode==='solo',ws:null,
  msg:{online:[true,true],stage:'duel',reset:[]},seq:7,busy:false,
  game:{prompt,events:[],sides:[side,side]},s:{},fold:false,manual:false,quick:true,multi:new Set(),
  ui:{hideMenu:noop},grave:{close:noop,refresh:noop,paint:()=>new Set()},window:{clearDrive:noop},
  $:id=>nodes[id]??=element(),document:{createElement:element},say:text=>ctx.hint=text,
  setTimeout:fn=>{ctx.retry=fn},syncPreferences:noop,header:noop,info:noop,focusCode:noop,
  btn:(id,label,click)=>{ctx[label]=click;return element()},kits:{lock:noop}
 }
 vm.runInNewContext(code+'globalThis.handFaces=handFaces;connect();render()',ctx)
 if(mode==='solo'){
  let covered
  nodes.controls.classList.toggle=(key,on)=>{if(key==='chainChoice')covered=on}
  const g=ctx.game
  g.links=[{link:1},{link:2},{link:3,done:true}]
  for(const kind of ['SELECT_CARD','SELECT_POSITION','SELECT_OPTION','SELECT_CHAIN']){
   g.prompt={...prompt,kind}
   ctx.render()
   assert.equal(covered,true,kind)
  }
  g.links.pop()
  ctx.render()
  assert.equal(covered,false,'keep ordinary responses inspectable')
  g.prompt=prompt
  ctx.busy=true;ctx.render()
  assert.equal(covered,false,'resume presentation')
  g.links=[]
  g.events=[{kind:'draw',p:0}]
  ctx.handFaces.push({code:1})
  ctx.render()
  assert.equal(nodes.controls.hidden,false,'keep existing hand for draw')
  assert.equal(nodes.controls.inert,true,'disable input until presentation completes')
  g.events=[{kind:'reveal'},{kind:'resolve'}]
  ctx.render()
  assert.equal(nodes.controls.hidden,false,'search resolution keeps the paid hand')
  g.events=[]
  side.hand=[1,1]
  ctx.render()
  assert.equal(nodes.controls.hidden,false,'returning a duplicate without a draw event')
  assert.equal(nodes.controls.inert,true)
  ctx.handFaces.push({code:2},{code:1},{code:3})
  assert.deepEqual([...ctx.handOrigins([2,1,3,1,1])],[1,0,3,2,-1],'reuse each old card once after shifting slots')
  ctx.handFaces.length=1
  side.hand=[]
  g.events=[{kind:'draw',p:0}]
  ctx.fold=true;ctx.render()
  assert.equal(nodes.controls.hidden,true,'respect folded hand')
  ctx.fold=false;g.events=[];ctx.handFaces.length=0
  ctx.busy=false;ctx.render()
  assert.equal(nodes.controls.inert,false)
 }
 const first=ctx.ws
 if(mode==='closed')first.readyState=3
 ctx.B()
 const state=(online,seq=7)=>ctx.ws.onmessage({data:JSON.stringify({type:'state',stage:'duel',online,seq,reset:[]})})
 if(mode==='peer')state([true,false])
 else {
  first.onclose()
  assert.equal(nodes.go.disabled,true)
  ctx.retry()
  assert.equal(nodes.go.disabled,true)
 }
 assert.equal(ctx.keys.size,0,'clear held keys on either disconnect')
 assert.equal(ctx.manual,false,'release manual control on either disconnect')
 assert.equal(nodes.controls.hidden,true)
 if(mode==='solo'){
  ctx.msg={stage:'wait',online:[true,true],ready:[false,true],reset:[]}
  ctx.game=null
  ctx.render()
  assert.match(ctx.hint,/进度未保留/)
  continue
 }
 delete ctx.A
 state([true,true])
 if(mode!=='peer')assert.equal(nodes.go.disabled,false)
 assert.equal(nodes.controls.hidden,false)
 assert.equal(sent.length,Number(mode==='peer'||mode==='local'))
 ctx.ws.send=data=>sent.push(JSON.parse(data))
 const count=sent.length
 ctx.A();ctx.A()
 assert.equal(sent.length,count+1)
 assert.deepEqual(sent.at(-1),{type:'answer',seq:7,index:0,id:2})
 state([true,true],8)
 assert.equal(vm.runInNewContext("connection.pending",ctx),false)
 assert.equal(sent.length,count+1)
 ctx.busy=true
 state([true,false]);state([true,true])
 assert.equal(ctx.busy,true)
 assert.equal(nodes.controls.hidden,true)
}
console.log('PASS response recovery, prompt controls, presentation lock and solo notice')

for(const [seat,solo] of [[0,false],[1,false],[0,true],[1,true]]){
 const sent=[],timers=[],store=new Map(),nodes={}
 const ctx={...controls,keys:new Set(['KeyW','KeyA']),manual:true,strip:{scrollLeft:0},diag:{record:noop},roomConnection:options=>roomConnection(options,ctx),seat,other:1-seat,solo,location:{host:'localhost',search:'?world=1'},URLSearchParams,
  sessionStorage:{getItem:key=>store.get(key)??null,setItem:(k,v)=>store.set(k,v)},
  tracks:{payload:()=>'classic'},msg:null,
  $:id=>nodes[id]??=element(),say:t=>ctx.hint=t,setTimeout:(fn,ms)=>timers.push({fn,ms}),
  WebSocket:class{
   constructor(url){ctx.socket=this;this.url=url}
   readyState=1
   send(data){sent.push(JSON.parse(data))}
  }}
 vm.runInNewContext(socketCode+'connect()',ctx)
 const receive=a=>ctx.socket.onmessage({data:JSON.stringify(a)})
 const first=ctx.socket
 assert.equal(first.url,'ws://localhost'+(solo?'/?cpu='+(1-seat):''))
 first.onopen()
 const join={type:'join',seat,token:null,...(solo||seat===0?{track:'classic'}:{})}
 assert.deepEqual(sent.shift(),join)
 receive({type:'welcome',token:'test-token'})
 assert.deepEqual(sent.splice(0),solo?[{type:'configure',world:1}]:[])
 first.onclose()
 assert.equal(timers.length,1)
 const timer=timers.shift()
 assert.equal(timer.ms,1200)
 timer.fn()
 first.onclose()
 first.onmessage({data:JSON.stringify({type:"busy"})})
 assert.equal(timers.length,0)
 assert.equal(nodes.start,undefined)
 ctx.socket.onopen()
 assert.deepEqual(sent.shift(),{...join,token:'test-token'})
 receive({type:'busy'})
 ctx.socket.onclose()
 assert.equal(timers.length,0)
 assert.equal(nodes.start.hidden,true)
 assert.match(ctx.hint,/座位已占用/)
}
console.log('PASS join, seat token, solo world, retry delay and occupied seat')
const lobby=roomConnection({seat:0,solo:false})
for(const [peer,ownReady,peerReady,expected] of [
 [false,true,false,/等待另一位/],[true,true,false,/已准备/],
 [true,false,true,/对手已准备/],[true,false,false,/先攻线/]
]){
 assert.match(lobby.lobbyHint({online:[true,peer],ready:[ownReady,peerReady]}),expected)
}

// An audio preload from a disconnected room must not unlock or ready its successor.
for(const rejoined of [false,true]){
 const go={},sent=[]
 let finish
 const original={stage:'wait',online:[true,true],world:1,ready:[false,true]}
 const ctx={readyAttempt:null,mix:{reset:noop,prepare:noop},msg:original,seat:0,enabled:true,$:()=>go,startMusic:noop,
  audio:{resume:()=>new Promise(resolve=>{finish=resolve})},preload:async()=>{},
  send:type=>sent.push(type),say:noop,kits:{options:()=>({})},tracks:{hash:'classic'}}
 vm.runInNewContext(section("$('go').onclick=async", '\nsyncPreferences()'),ctx)
 const loading=go.onclick()
 original.online[0]=false
 if(rejoined)ctx.msg={...original,online:[true,true]}
 finish()
 await loading
 assert.equal(go.disabled,true)
 assert.deepEqual(sent,[])
}
// A rematch can return to the same connected lobby, seat, world and track.
{
 const go={},sent=[]
 let finish
 const ctx={readyAttempt:null,seat:0,enabled:true,$:()=>go,startMusic:noop,say:noop,
  msg:{stage:'wait',seq:8,world:1,online:[true,true],ready:[false,true]},
  audio:{resume:async()=>{}},mix:{reset:noop,prepare:noop},
  preload:()=>new Promise(resolve=>{finish=resolve}),kits:{options:()=>({})},
  send:type=>sent.push(type),tracks:{hash:'classic'}}
 vm.runInNewContext(section("$('go').onclick=async", '\nsyncPreferences()'),ctx)
 const loading=go.onclick()
 ctx.msg={...ctx.msg,seq:9}
 finish()
 await loading
 assert.deepEqual(sent,[])
 assert.equal(go.disabled,false)
}
// Optional effects and a suspended device cannot hold either seat hostage.
// A second click before the acknowledgement must not toggle readiness back.
for(const seat of [0,1])for(const enabled of [true,false]){
 const go={},sent=[]
 let finish,resumes=0
 const stalled=()=>new Promise(()=>{})
 const ctx={readyAttempt:null,seat,enabled,$:()=>go,startMusic:noop,say:noop,
  msg:{stage:'wait',world:1,online:[true,true],ready:[false,false]},
  audio:{resume(){resumes++;return stalled()}},mix:{reset:noop,prepare:stalled},
  preload:()=>new Promise(resolve=>{finish=resolve}),kits:{options:()=>({})},
  send:type=>sent.push(type),tracks:{hash:'classic'}}
 vm.runInNewContext(section("$('go').onclick=async", '\nsyncPreferences()'),ctx)
 const loading=go.onclick()
 assert.equal(resumes,Number(enabled))
 if(enabled){
  assert.deepEqual(sent,[])
  await go.onclick()
  finish()
 }
 await loading
 await go.onclick()
 assert.deepEqual(sent,['ready'])
 assert.ok(go.disabled)
}
console.log('PASS disabled during reconnect, no stale ready after audio preload, duplicate or muted unlock')

// Only a free command may add a grave action. Preserve exact instance and prompt.
{
 const node=()=>({...element(),children:[],append(...items){this.children.push(...items)},
  replaceChildren(...items){this.children=items}})
 const nodes={app:node(),hand:node()},previous=globalThis.document
 globalThis.document={createElement:node,getElementById:id=>nodes[id]}
 try{
  const row={zone:16,slot:0,code:3,label:'发动 A'}
  const game={sides:[{grave:[3,3,4]}]},state={game,online:true,db:{3:{name:'A'},4:{name:'B'}}}
  const seen=[]
  let menu
  const grave=graveUI({seat:0,get:()=>state,card:node,hover:noop,clear:noop,
   choose:(q,i)=>seen.push(i),menu:(_,label,options)=>{menu=options}})
  function paint(kind,rows){
   nodes.hand.replaceChildren()
   return [...grave.paint(game.prompt={kind,rows})]
  }
  for(const kind of ['SELECT_CHAIN','SELECT_EFFECTYN','SELECT_CARD','SELECT_UNSELECT_CARD']){
   assert.deepEqual(paint(kind,[row]),[])
   assert.equal(nodes.hand.children[0].children.length,1)
  }
  const rows=[{...row,enemy:true},{...row,slot:2},row,{...row,effect:'回收'}]
  assert.deepEqual(paint('SELECT_IDLECMD',rows),[2,3])
  nodes.hand.children[0].children[1].onclick()
  assert.equal(menu.length,2)
  state.busy=true
  menu[0][1]()
  state.busy=false
  menu[1][1]()
  assert.deepEqual(paint('SELECT_BATTLECMD',[row,{...row,slot:1}]),[0,1])
  menu[0][1]()
  assert.deepEqual(seen,[3])
  const [all,active]=nodes.hand.children[0].children
  for(const [button,slots] of [[active,[1,0]],[all,[2,1,0]]]){
   button.onclick()
   const list=nodes.app.children[0].children[1]
   assert.deepEqual(list.children.map(b=>b.dataset.slot),slots)
  }
  game.sides[0].banished=[3,3,4]
  assert.deepEqual(paint('SELECT_IDLECMD',[row,{...row,zone:32},{...row,zone:32,slot:1}]),[0,1,2])
  nodes.hand.children[1].children[1].onclick()
  const list=nodes.app.children[0].children[1]
  assert.deepEqual(list.children.map(b=>b.dataset.slot),[1,0])
  list.children[0].onclick()
  menu[0][1]()
  assert.deepEqual(seen,[3,2])
 }finally{
  if(previous===undefined)delete globalThis.document
  else globalThis.document=previous
 }
}
console.log('PASS grave commands, read-only prompts, duplicate copies, stale menus and pile order')
