import assert from 'node:assert/strict'
import {Duel} from '../engine/engine.mjs'
import {presets} from '../engine/decks.mjs'

const choices=presets.slice(4,6)
const original=structuredClone(choices)
for(const world of [1,2])for(const first of [0,1]){
 const seen=[new Set(),new Set()]
 for(let round=0;round<5;round++){
  const d=new Duel(first,world,false,choices)
  try{
   assert(d.view(d.actor).prompt)
   for(const p of [0,1]){
    const hand=d.view(p).sides[p].hand
    assert(hand.length>=5)
    assert(hand.every(code=>choices[p].main.includes(code)))
    seen[p].add([...hand].sort().join(','))
   }
  }finally{d.destroy()}
 }
 assert(seen.every(s=>s.size>1))
}
assert.deepEqual(choices,original)
console.log('PASS randomized opening hands for both seats, worlds and starting orders')
