import assert from 'node:assert/strict'
import {guard} from '../ai/guard.mjs'
import {action} from '../ai/action.mjs'
const src={code:123,zone:4,slot:0,label:'发动 示例',effect:'A',enemy:false},pass={label:'不发动'}
function setup(){
 const s={lp:4000,sp:1,hand:[],extra:[],field:[{code:123,position:1,disabled:true},{code:123,position:1}],grave:[],banished:[]}
 return {actor:0,turn:2,phase:4,active:0,sides:[s,{...s,field:[]}],prompt:{kind:'SELECT_CHAIN',rows:[src,pass],pass:1,forced:false,trigger:false},closedChain:[],links:[]}
}
const failed={p:0,sourceP:0,zone:4,slot:0,code:123,done:true,negated:'效果无效'}
let n=0
function run(label,change,expected=0){
 let v=setup(),m={k:0,guard:true}
 assert.equal(guard(v,m,0,1,action),0)
 v.closedChain=[{...failed}]
 change(v,v.prompt,v.sides[0],v.closedChain[0])
 assert.equal(guard(v,m,0,2,action),expected,label)
 n++
}
run('disabled retry',()=>{},1)
run('successful resolution',(v,q,s,l)=>delete l.negated)
run('negated activation',(v,q,s,l)=>l.negated='发动无效')
run('new turn',v=>v.turn++)
run('new phase',v=>v.phase++)
run('mandatory single',(v,q)=>Object.assign(q,{rows:[src],pass:-1,forced:true}))
run('mandatory alternative',(v,q)=>Object.assign(q,{rows:[src,{...src,slot:1}],pass:-1,forced:true}),1)
run('mandatory late trigger',(v,q)=>Object.assign(q,{rows:[src],trigger:true,forced:true,pass:-1}))
run('optional trigger',(v,q)=>q.trigger=true)
run('pending chain',v=>v.links=[{p:1}])
run('respond to other player',v=>v.closedChain.push({p:1}))
run('other source',(v,q)=>q.rows=[{...src,slot:1},pass])
run('different effect',(v,q)=>q.rows=[{...src,effect:'B'},pass])
run('source moved',(v,q,s,l)=>l.left=true)
run('cost paid',(v,q,s)=>s.lp-=1000)
run('status cleared',(v,q,s)=>s.field[0].disabled=false)
run('other card drawn',(v,q,s)=>s.hand.push(222))
run('target changed',(v,q,s)=>s.grave.push(222))
run('hand effect',(v,q)=>q.rows=[{...src,zone:2},pass])
run('other source eligible',(v,q)=>Object.assign(q,{rows:[src,{...src,slot:1},pass],pass:2}),1)
run('idle can progress',(v,q)=>Object.assign(q,{kind:'SELECT_IDLECMD',rows:[src,{label:'结束回合'}]}),1)
let v=setup(),m={guard:true,k:0}
v.sides[0].field[0].disabled=false
for(let j=0;j<15;j++){
 assert.equal(guard(v,m,0,j,action),0)
 v.closedChain=[{...failed,negated:undefined}]
}
v.closedChain=[failed]
assert.equal(guard(v,m,0,16,action),0)
assert.equal(guard(v,m,0,17,action),1)
console.log(n,'checks + 15 legal repeats + unsignalled double failure')
