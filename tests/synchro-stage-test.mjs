import assert from 'node:assert/strict'
import {summonLines} from '../client/summon-lines.js'
import {frame20,elapsed} from '../effects/time20.js'

for(const anime of [false,true]){
 for(let i=0;i<=150;i++){
  const r=i/10
  assert.ok(Math.abs(frame20(elapsed(r,anime),anime)-r)<1e-6)
 }
}
const lines=summonLines()
for(const seq of [1,4]){
 lines.begin(seq,true)
 assert.ok(lines.claim('tuning'))
 lines.begin(seq+1,true)
 assert.ok(!lines.claim('tuning'))
 lines.begin(seq+2,false)
 assert.ok(lines.claim('name'))
 lines.begin(seq+2,false)
 assert.ok(!lines.claim('name'))
}
