import {scenario} from './lab.mjs'
import assert from 'node:assert/strict'
import {interaction} from '../client/interaction.js'
const {duel:d,next}=scenario('mirror')
try{
 let k=0
 for(let n=0;n<30;n++){
  const q=d.prompt
  let i=d.actor?next(()=>0):q.kind==='SELECT_CHAIN'?q.pass:0
  if(!d.actor&&q.kind==='SELECT_CHAIN'){
   const ix=q.rows.findIndex(r=>r.code===[44095762,97077563][k])
   if(ix>=0){i=ix;k++}
  }
  assert(d.answer(d.actor,i))
  if(d.closedChain.length)break
 }
 const g=d.view(0)
 assert.equal(k,2)
 assert.deepEqual(g.frames.filter(f=>g.events[f.at].kind==='resolve').map(f=>[
  g.events[f.at].link,f.sides[0].field[1]?.code,f.sides[1].field[0]?.code]),[[2,26202165,64880894],[1,26202165,undefined]])
 for(const f of g.frames)assert.deepEqual(f.sides[1].hand,[])
 console.log('PASS 2 → 三眼怪 + 星尘充能战士, 1 → 三眼怪')
}finally{d.destroy()}
const nodes={},noop=()=>{}
globalThis.Element=class{}
globalThis.document={getElementById:id=>nodes[id]??={insertAdjacentHTML:noop,querySelector:()=>({}),addEventListener:noop,setAttribute:noop,replaceChildren(){this.items=[]},append(i){this.items.push(i)},dataset:{},style:{}},addEventListener:noop,createElement:tag=>({tag})}
const ui=interaction({fieldAnchor:()=>null})
for(const [label,text,expected] of [['旋风','发动 · 支付 2 SPC','发动'],['废品转换者','发动效果 · 丢弃自身和效果遮蒙者','发动效果']]){
 ui.menu({},label,[[text,noop],['盖放 '+label,noop]])
 assert.deepEqual(nodes.context.items.filter(x=>x.tag==='button').map(x=>x.textContent),[expected,'盖放'])
}
console.log('PASS short actions')
