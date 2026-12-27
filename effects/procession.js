import {measure} from './cruise.js'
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
 // New rigs without body masks must share the same lane allocator as older
 // models. Keep the existing on-road scale, including wide-wing compensation.
 const spec=o.perform983?.spec
 if(!spec?.majestic&&!spec?.ground)return null
 const a=o.actor
 const factor=a.span>=5.5?Math.min(1.42,1+.68*Math.max(0,1-a.height)):1
 return measure(a,a.span*factor)
}
export function order58(cards,resolveSize){
 const map=new Map()
 for(const p of [0,1]){
  const team=cards.children.filter(o=>o.userData.p===p&&o.userData.i<5&&!o.fixed)
  const height=o=>resolveSize?.(o)?resolveSize(o)*o.dimensions.y:o.actor?.span*o.height
  const sorted=team.filter(o=>resolveSize?.(o)).sort((a,b)=>height(b)-height(a)||a.userData.i-b.userData.i)
  let sky=0,ground=0
  for(const o of sorted){
   const h=height(o),spec=o.perform983?.spec
   const air=!spec?.ground&&(h>=4.4||o.dimensions.x*resolveSize(o)>6)
   map.set(o,{air,ground:!!spec?.ground,hover:!air&&spec?.majestic&&!spec.ground,row:air?sky++:ground++,goal:new Vector3(),size:resolveSize?.(o)??h/o.dimensions.y,h})
  }
 }
 return map
}
