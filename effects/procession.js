import {Vector3} from 'three'
export function layout(o){
 const entry=o.actor?.bodyLayouts?.[o.actor.code]
 if(!entry||!Number.isFinite(entry.target)||!Number.isFinite(entry.length)||!(entry.target>0&&entry.target<40&&entry.length>0))return null
 const scale=entry.target/entry.length
 return Number.isFinite(scale)&&scale>0&&scale<500&&entry.count===o.actor.parts.reduce((n,p)=>n+p[1].length/2,0)?entry:null
}
export function bodySize(o){
 const l=layout(o)
 if(l)return l.target/l.length
 // Native ground rigs without a body mask still need a dedicated road slot.
 return o.perform983?.spec.ground?o.actor.span:null
}
export function order58(cards,resolveSize){
 const map=new Map()
 for(const p of [0,1]){
  const team=cards.children.filter(o=>o.userData.p===p&&o.userData.i<5&&!o.fixed)
  const height=o=>resolveSize?.(o)?resolveSize(o)*o.dimensions.y:o.actor?.span*o.height
  const sorted=team.filter(o=>resolveSize?.(o)).sort((a,b)=>height(b)-height(a)||a.userData.i-b.userData.i)
  let sky=0,ground=0
  for(const o of sorted){
   const h=height(o),air=h>=4.4
   map.set(o,{air,row:air?sky++:ground++,goal:new Vector3(),size:resolveSize?.(o)??h/o.dimensions.y,h})
  }
 }
 return map
}
