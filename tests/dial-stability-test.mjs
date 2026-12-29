import assert from 'node:assert/strict'
import {arrangeDials} from '../client/dial-layout.js'

const banner={left:703,right:897,top:188,bottom:224}
const hand={left:460,right:1150,top:690,bottom:900}
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
function frame(items,points,blocks,stable=true){
 const layout=arrangeDials(items,points,blocks)
 assert.equal(layout.length,items.length)
 for(const a of layout){
  const {item,x,y,size,dir,scale}=a,r=size/2
  assert.ok(!blocks.some(b=>x+r>b.left&&x-r<b.right&&y+r>b.top&&y-r<b.bottom))
  for(const b of layout)if(a!==b)assert.ok(dist(a,b)>r+b.size/2)
  if(stable&&item.last)assert.ok(dist(a,item.last)<15,'unexpected jump '+dist(a,item.last))
  Object.assign(item,{dir,scale,size,last:{x,y}})
 }
}

// A rising anchor traps the current dial between the banner and the monster.
for(const p of [0,1]){
 const items=[0,1,2].map(i=>({p,i}))
 const points=[[787,372],[736,419],[667,417],[949,433]].map(([x,y],i)=>({p:i===3?1-p:p,i:i%3,x,y}))
 for(let y=372;y>=190;y--){
  points[0].y=y
  frame(items,points,[banner,hand])
 }
 const {x,y}=items[0].last
 const prompt={left:x-75,right:x+75,top:y-75,bottom:y+75}
 frame(items,points,[banner,hand,prompt],false)
 for(let n=0;n<20;n++)frame(items,points,[banner,hand,prompt])
 assert.deepEqual(arrangeDials(items,points,[{left:0,right:1600,top:0,bottom:900}]),[])
}

// A newly visible neighbour must account for the occupied side of the first.
for(const table of [false,true]){
 const items=[0,1].map(i=>({p:0,i,table}))
 const points=[[787,129],[734,417],[660,420],[967,440]].map(([x,y],i)=>({p:0,i,x,y}))
 frame(items.slice(1),points,[banner,hand])
 for(let t=0;t<40;t++)frame(items,points,[banner,hand])
}
console.log('PASS grouped tracking, panel collision, returning anchor, both seats and cockpit')
