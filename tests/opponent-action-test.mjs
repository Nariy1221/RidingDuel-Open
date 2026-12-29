import assert from 'node:assert/strict'
import {opponentAction} from '../client/opponent-action.js'

for(const other of [0,1]){
 const old={history:[]}
 const link={p:other,code:89127526}
 const history=[{p:other,text:'连锁 1 · 护罩共鸣者 · 结算'}]
 const note=(actor,kind,g)=>opponentAction(old,{actor,prompt:{kind},events:[],history,...g},other,['A','B'],String,{})
 for(const kind of ['SELECT_IDLECMD','SELECT_BATTLECMD','SELECT_CARD','SELECT_CHAIN']){
  assert.equal(note(1-other,kind,{closedChain:[link],events:[{kind:'resolve'}]}),null)
  assert.equal(note(1-other,kind,{events:[{kind:'resolve'}]}),null)
 }
 assert.equal(note(other,'SELECT_IDLECMD',{closedChain:[link],events:[{kind:'resolve'}]}),null)
 assert.equal(note(other,'SELECT_IDLECMD',{}),null)
 assert.equal(note(1-other,'SELECT_IDLECMD',{events:[{kind:'arrival'}]}),null)
 assert.match(note(1-other,'SELECT_CHAIN',{links:[link]}).text,/发动 89127526/)
 assert.equal(note(1-other,'SELECT_CHAIN',{links:[link,{p:1-other,code:1}]}),null)
 assert.match(note(1-other,'SELECT_CHAIN',{links:[link],closedChain:[link]}).text,/发动/)
 assert.equal(note(1-other,'SELECT_CHAIN',{links:[link],winner:other}),null)
 assert.match(note(1-other,'SELECT_EFFECTYN',{events:[{kind:'arrival'}],history:[{p:other,text:'召唤'}]}).text,/召唤/)
 assert.equal(history.length,1)
}
console.log('PASS both seats, action history, live responses and handoff')
