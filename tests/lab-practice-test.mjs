process.env.RD_DEV='1'
import {practice} from '../server/practice.mjs'
import {Duel} from '../engine/engine.mjs'
import assert from 'node:assert/strict'
const players=[0,1].map(p=>({lp:p?3300:4200,hand:[487395],grave:[44508094],removed:[70902743],back:[14315573],top:[89631139]}))
for(const first of [0,1]){
 const input={track:'classic',meters:320,first,slots:[44508094,0,0,0,0,0,-99585850,0,0,0],players}
 const {setup}=practice(input)
 const d=new Duel(first,2,false,[],{setup,preview:true})
 for(const p of [0,1]){
  const s=d.view(p).sides[p]
  assert.equal(s.lp,players[p].lp)
  assert.equal(s.field[p].code,input.slots[p*6]*(p?-1:1))
  assert(s.hand.includes(487395))
  assert(s.grave.includes(44508094)&&s.banished.includes(70902743))
 }
 const copy=new Duel(first,2,false,[],{setup:d.trace})
 assert.deepEqual(copy.view(0),d.view(0));copy.destroy();d.destroy()
 assert.throws(()=>practice({...input,slots:[-1,...input.slots.slice(1)]}))
}
