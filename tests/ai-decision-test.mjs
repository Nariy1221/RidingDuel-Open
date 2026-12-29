import assert from 'node:assert/strict'
import {catalog} from '../engine/decks.mjs'
import {decision} from '../ai/decision.mjs'
import {branch,replay} from '../ai/plan.mjs'

const mute=900000020,penalty=900000021,answer=900000022,heal=900000023
Object.assign(catalog,{
 [mute]:{type:33,desc:'以对方场上1张表侧表示卡为对象发动。该卡的效果直到回合结束时无效。'},
 [penalty]:{type:33,attack:2800,desc:'这张卡的攻击力下降计数物数值。'},
 [answer]:{type:33,desc:'自己·对方回合，选场上卡发动。其效果无效。'},
 [heal]:{type:33,desc:'以场上1只怪兽为对象发动。自己回复该怪兽攻击力的数值。'}
})
const side=field=>({field,extra:[],hand:[],grave:[],banished:[],lp:4000})
const card=(code,attack)=>({code,attack,position:1})
const src={code:mute,zone:4,slot:0,label:'发动 无效'}
const pass={label:'不发动'}
for(let k=0;k<8;k++){
 const own=side([card(mute,3000)]),enemy=side([card(penalty,2100)])
 const v={actor:0,active:0,phase:4,turn:2,sides:[own,enemy],links:[],closedChain:[],
  prompt:{kind:'SELECT_IDLECMD',rows:[src,{label:'战斗阶段'},{label:'结束回合'}]}}
 const pick=hooks=>decision(v,{k,c:{},b:{},guard:true,changes:[]},1,hooks)
 assert.equal(pick(),1)
 assert.equal(pick({extend:()=>77}),1)
 const extra={code:heal,zone:4,slot:1,label:'发动 备选'}
 v.prompt.rows.splice(1,0,extra)
 const sig=JSON.stringify([src.label,extra.label].sort())
 const m={last:v.turn,change:{from:extra.label,to:src.label,sig}}
 assert.equal(pick({vary:(w,i)=>replay(w,i,m)}),1)
 assert.equal(pick({vary:(w,i)=>branch(w,i,k,new Map([[sig,new Set([extra.label])]]),{})}),1)
 v.prompt={kind:'SELECT_CHAIN',rows:[src,pass],pass:1}
 assert.equal(pick(),1)
 v.prompt={kind:'SELECT_CHAIN',rows:[src],forced:true,pass:-1}
 assert.equal(pick(),0)
 v.prompt={kind:'SELECT_IDLECMD',rows:[src,{label:'结束回合'}]}
 enemy.field.push(card(answer,100))
 assert.equal(pick(),0)
 own.field[0].disabled=true
 assert.equal(pick(),1)
 v.links=[{code:mute,p:0,targets:[]}]
 v.prompt={kind:'SELECT_CARD',rows:enemy.field.map(({code},slot)=>({enemy:true,zone:4,code,slot,label:'目标'}))}
 assert.equal(pick({extend:()=>0}),1)
 v.links[0].code=heal
 assert.equal(pick({extend:()=>1}),0)
}
console.log('PASS decision across base, branch, replay, commit, forced and target prompts')
