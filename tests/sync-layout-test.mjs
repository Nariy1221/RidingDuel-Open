import assert from 'node:assert/strict'
import {MIN_RADIUS,MIN_STUDIO_RADIUS,ringTrain,formationPlan} from '../effects/sync-layout.mjs'
let runs=0
for(let count=1;count<=12;count++)for(const radius of [MIN_RADIUS,3.6,5]){
 const rings=ringTrain(12,count,radius)
 assert.equal(rings.length,count)
 assert(Math.abs((rings[0]+rings.at(-1))/2-12)<1e-6)
 for(let i=1;i<count;i++)assert(rings[i]>rings[i-1])
 for(let n=1;n<=4;n++){
  for(const extent of [.45,1,4,12,24]){
   const sizes=Array.from({length:n},(_,i)=>({width:i?1:extent,height:i?1:.75*extent}))
   const {factor,radius,offsets}=formationPlan(sizes)
   assert(factor>0&&radius>=MIN_STUDIO_RADIUS&&radius<=.89)
   for(const [j,o] of offsets.entries())assert(Math.abs(o.cross)+sizes[j].height*factor/2<radius)
   if(n===1)assert.equal(Math.abs(offsets[0].along)+Math.abs(offsets[0].cross),0)
   runs++
  }
 }
}
console.log('PASS',runs,'layout cases')
