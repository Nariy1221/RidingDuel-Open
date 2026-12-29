import assert from 'node:assert/strict'
import {duelTable} from '../client/duel-table.js'

const noop=()=>{},nodes={},listeners={}
const element=()=>({
 hidden:true,dataset:{},classList:{toggle:noop,add:noop},children:[],
 append(...children){this.children.push(...children)},
 replaceChildren(...children){this.children=children},setAttribute:noop
})
let swap=null,opened,swaps=0,selection=null
nodes.world={width:1600,height:900}
// Record calls outside the renderer's context-loss catch.
const frames=[]
const canvas={getContext:()=>({drawImage(...args){frames.push(args)}})}
globalThis.document={getElementById:id=>nodes[id]??=element(),createElement:tag=>tag==='canvas'?canvas:element(),querySelector:s=>s==='.swapPick'?swap:null}
globalThis.window={clearDrive:noop,addEventListener:(k,fn)=>listeners[k]=fn}
const grave={visible:()=>!!opened,open:(z,_,p)=>{opened=[z,p]},close:()=>{opened=null},isOpen:(z,p)=>opened?.[0]===z&&opened[1]===p}
const side={lp:8000,sp:1,field:[],grave:[],banished:[]}
const game={sides:[side,side],prompt:{kind:'SELECT_IDLECMD',rows:[]}}
const state={game,online:true}
const table=duelTable({seat:1,name:String,selection:()=>selection,ui:{hideMenu:noop},grave,extra:{},leave:noop,clear:noop,get:()=>state})
function press(code,opts={}){
 listeners.keydown({code,target:{},preventDefault:noop,stopImmediatePropagation:noop,...opts})
}
table.paint()
press('KeyZ')
assert(table.visible)
const board=nodes.app.children[0],panels=board.children.filter(x=>x.className?.includes('boards'))
const lp=()=>panels[1].children[0].children.at(-1).textContent
assert.equal(panels.length,2)
table.frame(0)
table.frame(70)
nodes.world.height=1500
table.frame(100)
assert.equal(frames.length,2)
assert.deepEqual(frames[0],[nodes.world,0,0,1600,900,0,0,320,180])
assert.deepEqual(frames[1],[nodes.world,0,300,1600,900,0,0,320,180])
press('KeyZ',{repeat:true})
assert(table.visible)
press('KeyG',{shiftKey:true})
assert.deepEqual(opened,[16,0])
press('KeyX')
assert.deepEqual(opened,[32,1])
press('KeyX')
assert(!grave.visible())
// Submission locks input immediately. The received final state is not yet visible.
table.suspend()
assert(table.visible&&board.inert&&nodes.tableOpen.disabled)
state.busy=true
state.game={...game,sides:[side,{...side,lp:4600,hand_size:6,publicHand:[123]}]}
table.paint()
press('KeyZ')
assert(table.active&&table.visible&&board.inert)
assert.match(lp(),/^8000 LP/)
nodes.world.width=2000
nodes.world.height=900
table.frame(210)
assert.equal(frames.length,3)
assert.deepEqual(frames[2],[nodes.world,200,0,1600,900,0,0,320,180])
table.commit({...game,sides:[side,{...side,lp:6700}]})
table.paint()
assert.match(lp(),/^6700 LP/)
assert(board.children.includes(panels[1]))
table.commit(state.game)
assert.match(lp(),/^4600 LP/)
state.busy=false
state.game=game
game.prompt=null
game.links=[{}]
table.paint()
assert(table.visible&&board.inert)
game.links=[]
game.prompt={kind:'SELECT_CARD',rows:[]}
table.paint()
press('KeyG')
assert(!grave.visible()&&table.visible&&board.inert)
selection=new Map()
table.paint()
assert(table.visible&&!board.inert)
state.busy=true
table.paint()
assert(table.visible&&board.inert)
state.busy=false
selection=null
nodes.controls.dataset.pick='live'
table.paint()
assert(!table.visible)
delete nodes.controls.dataset.pick
table.paint()
swap={offsetWidth:10,click:()=>swaps++}
press('KeyZ')
assert.equal(swaps,1)
swap=null
game.prompt=null
table.paint()
assert(table.visible)
press('Escape')
assert(!table.active&&!table.visible)
console.log('决斗场快捷键、双席区域、选卡与连锁恢复通过')
