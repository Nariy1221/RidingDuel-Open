import assert from 'node:assert/strict'
import {rackOffsets,rackColumn} from '../effects/rack-space.js'

// Cover both local seats, lateral order, close passes and every pair of
// occupied slots. Include the extra reach just beyond vertical on flip.
const a={x:0,z:0},b={x:0,z:0},out=[],reverse=[]
for(const side of [-1,1])for(const width of [1.85,2,2.75,3.7,3.88,4.8,6]){
 b.x=side*width
 let prev
 for(let i=-900;i<=900;i++){
  b.z=i/100
  rackOffsets(out,a,b)
  rackOffsets(reverse,b,a)
  assert.equal(out[0],reverse[1])
  assert.equal(out[1],reverse[0])
  if(prev)assert.ok(Math.abs(out[0]-prev)<.017)
  prev=out[0]
  if(width===6||Math.abs(b.z)>=8.5)assert.ok(out.every(x=>x===0))
  for(let j=5;j<=9;j++){
   const x=rackColumn(j)+out[0],hinge=j===5?3.56:2.74
   if(b.z+2.14>=hinge-.146&&b.z-2.14<=hinge+1.23)
    assert.ok(Math.abs(x-b.x)>=.925+.43)
   for(let k=5;k<=9;k++){
    const dz=hinge-(k===5?3.56:2.74)-b.z
    if(Math.abs(dz)<1.23+.146)
     assert.ok(Math.abs(x-(b.x+out[1]+rackColumn(k)))>=.96)
   }
  }
 }
}
console.log('PASS shared back rows, mirrored passes, flip sweep and bike clearance')
