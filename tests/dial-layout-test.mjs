import assert from 'node:assert/strict'
import {arrangeDials} from '../client/dial-layout.js'
const blocks=[
 {left:420,right:1180,top:230,bottom:298},
 {left:440,right:1150,top:687,bottom:900},
 {left:1170,right:1560,top:600,bottom:860},
 {left:20,right:300,top:130,bottom:640}
]
for(const p of [0,1]){
 const items=[0,1,4,2].map(i=>({p,i}))
 const points=[[701,395],[800,446],[687,461],[638,490]].map(([x,y],j)=>({...items[j],x,y}))
 for(let t=0;t<90;t++){
  const moving=points.map(a=>({...a,x:a.x-60*Math.sin(t/45),y:a.y+t*.45}))
  const layout=arrangeDials(items,moving,blocks)
  assert.equal(layout.length,4)
  for(const b of layout){
   const r=b.size/2
   assert.ok(b.x>r&&b.x<1600-r&&b.y>132+r&&b.y<900-r)
   assert.ok(!blocks.some(o=>b.x+r>o.left&&b.x-r<o.right&&b.y+r>o.top&&b.y-r<o.bottom))
   for(const a of layout)if(a!==b)assert.ok(Math.hypot(a.x-b.x,a.y-b.y)>(a.size+b.size)/2)
   Object.assign(b.item,{dir:b.dir,scale:b.scale,size:b.size,last:{x:b.x,y:b.y}})
  }
 }
 assert.equal(arrangeDials(items,[],blocks).length,0)
 assert.equal(arrangeDials(items,points,[{top:0,left:0,bottom:900,right:1600}]).length,0)
}
console.log('PASS four moving monsters, both seats, hidden anchors, hand and controls')
