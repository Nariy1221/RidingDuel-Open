import assert from 'node:assert/strict'
import {duelTable} from '../client/duel-table.js'

const noop=()=>{},nodes={},listeners={}
const element=()=>({hidden:true,dataset:{},classList:{toggle:noop},append:noop,replaceChildren:noop,setAttribute:noop})
let swap=null,opened,swaps=0,frames=0,selection=null
nodes.world={width:1600,height:900}
const canvas={getContext:()=>({drawImage(source,x,y,w,h){
 assert.equal(source,nodes.world)
 assert.deepEqual([x,y,w,h],[0,0,320,180])
 frames++
}})}
globalThis.document={getElementById:id=>nodes[id]??=element(),createElement:tag=>tag==='canvas'?canvas:element(),querySelector:s=>s==='.swapPick'?swap:null}
globalThis.window={clearDrive:noop,addEventListener:(k,fn)=>listeners[k]=fn}
const grave={visible:()=>!!opened,open:(z,_,p)=>{opened=[z,p]},close:()=>{opened=null},isOpen:(z,p)=>opened?.[0]===z&&opened[1]===p}
const side={field:[],grave:[],banished:[]}
const game={sides:[side,side],prompt:{kind:'SELECT_IDLECMD',rows:[]}}
const state={game,online:true}
const table=duelTable({seat:1,selection:()=>selection,ui:{hideMenu:noop},grave,extra:{},leave:noop,clear:noop,get:()=>state})
function press(code,opts={}){
 listeners.keydown({code,target:{},preventDefault:noop,stopImmediatePropagation:noop,...opts})
}
table.paint()
press('KeyZ')
assert(table.visible)
table.frame(0)
table.frame(70)
table.frame(100)
assert.equal(frames,2)
press('KeyZ',{repeat:true})
assert(table.visible)
press('KeyG',{shiftKey:true})
assert.deepEqual(opened,[16,0])
press('KeyX')
assert.deepEqual(opened,[32,1])
press('KeyX')
assert(!grave.visible())
state.busy=true
table.paint()
press('KeyZ')
assert(table.active&&!table.visible)
state.busy=false
game.prompt=null
game.links=[{}]
table.paint()
assert(!table.visible)
game.links=[]
game.prompt={kind:'SELECT_CARD'}
table.paint()
press('KeyG')
assert(!grave.visible()&&!table.visible)
table.frame(210)
assert.equal(frames,2)
selection=new Map()
table.paint()
assert(table.visible)
state.busy=true
table.paint()
assert(!table.visible)
state.busy=false
selection=null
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
