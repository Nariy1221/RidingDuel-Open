import assert from 'node:assert/strict'
import {extraDeck} from '../client/extra-deck.js'
const node=()=>({
 children:[],dataset:{},classList:{add(){},remove(){},toggle(){}},setAttribute(){},
 append(...items){this.children.push(...items)},replaceChildren(...items){this.children=items},
 querySelector(){return this.children[0].children[0]}
})
const ui={large:{contains:()=>false},app:node(),hand:node(),controls:node()},sent=[],answers=[],timers=new Set()
globalThis.document={createElement:node,getElementById:id=>ui[id]}
const handlers={}
globalThis.window={addEventListener(type,fn){handlers[type]=fn}}
ui.modal=ui.log=ui.handDrag={hidden:true}
ui.settings={open:false}
function outside(){
 let stopped=0
 const e={target:ui.app,button:0,preventDefault(){},stopImmediatePropagation(){stopped++}}
 handlers.pointerdown(e);handlers.click(e)
 return stopped
}
globalThis.setTimeout=f=>{timers.add(f);return f}
globalThis.clearTimeout=f=>timers.delete(f)
function tick(){
 assert.equal(timers.size,1)
 const [f]=timers
 timers.delete(f);f()
}
const state={seq:1,online:true,quick:true,me:{extra:[99],field:[{code:1,level:2},{code:2,level:5}]},
 q:{kind:'SELECT_IDLECMD',rows:[{zone:64,code:99,label:'同调'}]},db:{99:{level:7},1:{type:4096}}}
const deck=extraDeck({get:()=>state,send:(type,msg)=>sent.push(msg),answer:x=>answers.push(x),
 refresh,drag:{bind(){}},info(){},name:String,card:node})
function refresh(){deck.reset();deck.paint()}
const shelf=ui.app.children[0],click=b=>b.onclick({detail:1})
shelf.contains=target=>target===shelf
function start(){
 if(shelf.hidden)click(ui.hand.children.at(-1).children[0])
 click(shelf.children[1].children[0])
 return sent.at(-1)
}
const wait=req=>deck.receive({...req,incomplete:true,sets:[]})
const done=req=>deck.receive({...req,sets:[[0,1]]})
refresh()
const old=start()
wait(old);wait(old);done(old)
assert.equal(deck.prompt,null)
tick()
assert.equal(sent.length,2)
done(old);assert.equal(deck.prompt,null)
wait(sent.at(-1));tick();wait(sent.at(-1))
assert.equal(sent.length,3)
assert.equal(timers.size,0)
assert.match(shelf.querySelector().textContent,/未完成/)
deck.receive({...start(),sets:[]})
assert.equal(timers.size,0)
assert.match(shelf.querySelector().textContent,/无法预览/)
const cancel=start()
wait(cancel)
assert.equal(outside(),2)
assert(shelf.hidden)
assert.equal(timers.size,0)
const current=start()
done(cancel);assert.equal(deck.prompt,null)
done(current);done(current)
const bar=node()
deck.prompt.tune.header(bar)
const ok=bar.children.find(b=>b.className==='go')
click(ok);click(ok)
assert.deepEqual(answers,[{tune:0,plan:0,request:current.request}])
refresh();wait(start());state.online=false;refresh()
assert.equal(timers.size,0)
state.online=true;state.seq++;state.q.accel={slot:0};refresh()
const automatic=sent.at(-1)
assert.equal(outside(),0)
assert.equal(shelf.hidden,false)
wait(automatic);tick();done(sent.at(-1))
assert(deck.prompt.tune.automatic)
state.seq++;delete state.q.accel;refresh();tick()
assert.equal(answers.length,1)
start();done({seq:state.seq,index:0})
assert(deck.prompt)
console.log('PASS bounded retries, complete empty, cancel/reselect, duplicate, offline, stale auto, legacy')
