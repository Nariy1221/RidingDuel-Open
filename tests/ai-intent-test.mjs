import assert from 'node:assert/strict'
import {catalog} from '../engine/decks.mjs'
import {action} from '../ai/action.mjs'
import {profile} from '../ai/intent.mjs'

// Synthetic descriptions keep these tests independent of the optional Pack.
const mute=900000011,recover=900000012,aura=900000013,spent=900000014,other=900000015
Object.assign(catalog,{
 [mute]:{type:33,level:5,desc:'①：以对方场上1张表侧表示卡为对象才能发动。那张卡的效果直到回合结束时无效。'},
 [recover]:{type:33,desc:'①：以场上1只表侧表示怪兽为对象才能发动。自己基本分回复那只怪兽的攻击力的数值。'},
 [aura]:{type:33,desc:'只要这张卡在场上表侧表示存在，对方不能特殊召唤。'},
 [spent]:{type:33,desc:'把墓地的这张卡特殊召唤。'},
 [other]:{type:33,desc:'①：选择场上怪兽为对象。②：自己回复攻击力的数值。'}
})
assert(!profile(other).heal)
const face=(code,attack)=>({code,position:1,attack})
const row=(code,slot,enemy=false)=>({code,slot,enemy,zone:4,label:'发动 效果'})
const reaction={kind:'SELECT_CHAIN',pass:1,rows:[row(mute,0),{label:'不发动'}]}
const own={field:[face(mute,3000),face(recover,100)],extra:[]}
const enemy={field:[face(spent,500),face(other,2100)],extra:[]}
const v={sides:[own,enemy],actor:0,links:[],prompt:reaction}
const link={code:spent,p:1,sourceP:1,zone:4,slot:0,targets:[]}
for(let k=0;k<8;k++){
 const pick=()=>action(v,k,false)
 v.prompt=reaction;v.links=[]
 assert.equal(pick(),1)
 v.prompt={...reaction,forced:true,pass:-1,rows:[row(mute,0)]}
 assert.equal(pick(),0)
 v.prompt={...reaction,trigger:true}
 assert.equal(pick(),0)
 v.prompt={...reaction,rows:[row(mute,0),{label:'不发动'},row(other,1)]}
 assert.equal(pick(),2)
 v.prompt=reaction
 v.links=[link]
 assert.equal(pick(),0)
 for(const x of [{left:true},{negated:true},{done:true},{zone:16},{slot:1},{sourceP:0}]){
 v.links=[{...link,...x}]
 assert.equal(pick(),1)
 }
 v.links=[]
 enemy.field[1]=face(aura,1000)
 assert.equal(pick(),0)
 enemy.field[1].disabled=true
 assert.equal(pick(),1)
 enemy.field[1]={position:8,code:0}
 assert.equal(pick(),1)
 enemy.field[1]=face(other,2100)
 v.prompt={kind:'SELECT_CARD',rows:[row(other,1,true),row(spent,0,true)]}
 v.links=[link,{code:mute,p:0,targets:[]}]
 assert.equal(pick(),1)
 v.links=[{code:recover,p:0,targets:[]}]
 v.prompt.rows.push(row(mute,0))
 assert.equal(pick(),2)
 enemy.field[0].attack=3500
 assert.equal(pick(),1)
 enemy.field[0].attack=500
 v.prompt.rows.pop()
 assert.equal(pick(),0)
}
console.log('PASS eight policies, live vs expired, forced, trigger, public aura, alternate response, legal attack values')
