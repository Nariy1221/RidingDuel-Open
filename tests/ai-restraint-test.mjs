import assert from 'node:assert/strict'
import {catalog as C} from '../engine/decks.mjs'
import {restraint} from '../ai/restraint.mjs'
const weak=Object.keys(C).map(Number).find(k=>C[k].type&1&&C[k].attack>0&&C[k].attack<1300&&!/召唤/.test(C[k].desc||''))
assert(weak)
const c=C[weak],summon={code:weak,hand:0,label:'召唤 '+c.name,normalPosition:1}
const defend={...summon,label:'守备召唤 '+c.name,normalPosition:4}
const stop={label:'结束回合'}
const v={actor:0,active:0,turn:1,phase:4,sides:[{field:[],extra:[]},{field:[],lp:4000}],prompt:{kind:'SELECT_IDLECMD',rows:[summon,defend,stop]}}
const pick=()=>restraint(v,{},0)
assert.equal(pick(),1)
v.sides[0].field.push({code:70902743,attack:3000,level:8,position:1})
assert.equal(pick(),2)
v.turn=2
v.sides[1].lp=1
v.prompt.rows.push({label:'战斗阶段'})
assert.equal(pick(),0)
v.prompt={kind:'SELECT_POSITION',title:'选择表示形式 · '+c.name,rows:[{label:'表侧攻击'},{label:'表侧守备'}]}
assert.equal(pick(),0)
v.active=1
assert.equal(pick(),1)
v.prompt.rows.pop()
assert.equal(pick(),0)
v.prompt={kind:'SELECT_CHAIN',forced:true,rows:[{label:'发动效果'}]}
assert.equal(pick(),0)
console.log('PASS hold, defense, lethal, mandatory and forced position')
