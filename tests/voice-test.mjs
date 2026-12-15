import assert from 'node:assert/strict'
import {director} from '../server/direction.mjs'
const d=director(()=>0,['JAK25','JAK26','YOU27','YOU62','JAK51','YOU20','JAK20'])
for(const [p,code,key] of [[0,63977008,'YOU27'],[1,25247218,'JAK25'],[1,94664694,'JAK26']]){
 for(const position of [1,4])for(const special of [true,false])
  assert.equal(d.summon(p,{position,code},special,false),key)
 assert.notEqual(d.summon(p,{position:8,code},true,false),key)
}
function sync(p,code,dir){
 const sides=[{field:[]},{field:[]}]
 sides[p].field[0]={code,position:1}
 return dir.plan({sides,events:[{kind:'leave',why:'material',p,i:1},{kind:'arrival',p,i:0,extra:true}]})
}
for(const [p,code,tune,base] of [[0,24696097,'YOU62','YOU20'],[1,97489701,'JAK51','JAK20']]){
 const r=sync(p,code,d)
 assert.equal(r.tuning,tune)
 assert.equal(r.field[p][0],base)
 const name=base.slice(0,3)+'Summon'+code
 const custom=sync(p,code,director(Math.random,[name,tune]))
 assert.equal(custom.field[p][0],name)
 assert.equal(sync(p,code,director(Math.random,[base])).field[p][0],base)
}
assert.equal(director(Math.random,['JAK19']).summon(1,{code:25247218,position:4},true,false),'JAK19')
console.log('PASS character voice priority, hidden cards, both ace fallbacks')
