import {MathUtils as M} from 'three'

import {railMargin} from './visual-rail.js'
import {roadSpace} from './road-space.js'

function column(groups,space,s,speed){
 const queue=[]
 for(let j=0;j<Math.max(...groups.map(g=>g.length));j++)
  for(const p of [s.seat||0,1-(s.seat||0)])if(groups[p]?.[j])queue.push(groups[p][j])
 if(!queue.length)return
 // A low beam must never resize an actor or cause the entire queue to
 // accelerate. Allocate distances once from the original neutral dimensions.
 let front=-1
 for(const [index,r] of queue.entries()){
  const extent=Math.max(4,r.d*.51,r.w*.35)
  r.station=front+extent-r.ownerShift
  front+=2*extent+1.3
  const half=Math.max(2.4,space.width(-r.station)-.32)
  const offset=queue.length===1?0:Math.min(index%3===2?.2:1.38,half*.3)
  const mix=space.shelter(-r.station,speed)
  const lift=index===0?2.55:2.1
  r.column={offset,half,lift,mix}
 }
}

// The allocation is stable across passes. Use neutral hulls to decide spacing,
// never the current wingbeat, and keep the two riders on their original sides.
export function plan70(lines,me,foe,road,s,roof,width,dt){
 const groups=[[],[]]
 const gap=foe.position.z-me.position.z
 const speed=(s.motion?.v??145)/3.6
 // Only overlap the two short-range queues while the riders share a lane.
 // At distance both shelter sampling and placement follow the owning rider.
 const shared=1-M.smoothstep(Math.abs(gap),8,18)
 const close=1-M.smoothstep(Math.abs(gap),2,12)
 const space=road.space??roadSpace(road,s)
 const sides=[me,foe]
 for(const [o,r] of lines){
  const p=o.userData.p
  const w=o.dimensions.x*r.size,d=o.dimensions.z*r.size
  r.big=r.air||(!r.ground&&w>6)
  r.ownerShift=sides[p].position.z*(1-shared)
  r.w=w;r.d=d
  if(r.big)groups[p].push(r)
 }
 column(groups,space,s,speed)
 const layers=Math.max(...groups.map(g=>g.length))
 let distance=12
 for(let k=0;k<layers;k++){
  const pair=groups.map(g=>g[k]).filter(Boolean)
  const depth=Math.max(...pair.map(r=>Math.max(r.h*.77,r.d*.67,r.w*.32)))
  const biggest=Math.max(...pair.map(r=>r.h))
  if(!k){
   distance=(lines.size===1?8.5:13)+Math.max(0,biggest-9)*.51
  }
  for(const r of pair){
   r.layer=k
   r.openZ=distance
  }
  distance+=Math.max(14,depth*.76+4)
 }
 for(const [o,r] of lines){
  const p=o.userData.p,sign=(p^(s.seat||0))?1:-1
  const bike=sides[p],bz=bike.position.z
  const mix=r.big?r.column.mix:0
  const cap=roof
  const slot=o.slot70??={}
  // Horizontal reordering only. Roof sensors must never command a climb.
  slot.rise=0
  slot.tight=slot.column=mix
  const lane=M.clamp(sign*(bike.chaseX??(bike.position.x-road.xAt(bz)))-2.4,-1.4,1.4)
  const roll=M.clamp(road.turn,-1,1)
  // Reserve the shared rail's maximum sideways travel in a confined lane.
  // Keep the allocation independent of the instantaneous road ripple.
  const reserve=bike.chaseX!=null&&road.course?.escortFrame?railMargin(width):0
  const outside=Math.max(reserve?2.4:3.4,Math.min(width-reserve,6.7))
  const trailer=Math.max(0,bz)
  const lag=.93*shared*trailer*M.smoothstep(trailer,0,4)
  if(r.big){
   const wave=r.layer
   const giant=Math.max(0,r.h-14)
   const radial=M.clamp(5.4+r.w*.22+giant*.46,7.2,s.ravine70?8.1:15.2)
   const clearX=(wave%2?radial*.57:radial)+.9*close+.45*lane+.6*roll*sign
   const c=r.column
   const h=1.65+Math.min(1.8,r.h*.08)+.32*(wave%2)
   const z=r.openZ+(p?3.6:0)*close+lag+(s.ravine70?7:0)
   const queue=r.station+bz-Math.min(0,gap)*.3*shared
   r.goal.set(sign*M.lerp(clearX,c.offset,mix),M.lerp(h+.44*close,c.lift,mix),-M.lerp(z,queue,mix))
   slot.inner=M.lerp(Math.max(5.5,clearX-.95),c.half+c.offset,mix)
   slot.outer=M.lerp(s.ravine70?6.8:Math.max(24,r.w*.63),c.half-c.offset,mix)
   slot.cap=38
   slot.sign=sign;slot.size=r.size
   slot.tuck=mix*.32
  }else{
   const j=r.row
   const near=[4.65,1.35,5.14,2.45,4.7][j]
   const fore=[5.7,8.25,11.6,14.6,17.3][j]
   const x=M.clamp(near+.36*lane+close*(j%2?.2:.4)+sign*roll*.2,1.3,outside-r.w*.46-.28)
   const base=r.ground?.18:r.hover?1.35:r.h<=1.3?.85:.24
   const lift=Math.max(.15,Math.min(cap-.35-r.h,base+(r.ground?0:j===2?1.05:j===4?1.8:0)))
   r.goal.set(sign*x,lift,-fore-lag-(p?1:0)*close-.012*(speed-40))
   slot.cap=Infinity;slot.tuck=0
  }
 }
}
export function align70(o,r){
 const slot=o.slot70
 o.duck58=slot.tuck
 o.foldMix58=0
 o.nominal58=r.size
 o.gridScale=r.size
 return o.gridScale
}

// Turn excess reach backwards around a circular hinge. Preserve arc length.
// Restrict forward wing spread on the inside of a pair and fold both sets
// behind their shoulders when the roof closes in.
export function tuck70(o,tracks){
 const {inner,outer,sign,size,cap}=o.slot70
 if(!Number.isFinite(cap))return
 const a0=inner/size,a1=outer/size
 let high=-Infinity
 for(const {pos} of tracks){
  const a=pos.array
  for(let i=0;i<a.length;i+=3){
   const x=a[i],limit=x*sign>0?a0:a1
   const hinge=limit*.72,r=limit-hinge,u=Math.abs(x)-hinge
   if(u>0){
    const angle=Math.min(Math.PI/2,u/r)
    a[i]=Math.sign(x)*(hinge+r*Math.sin(angle))
    a[i+2]-=r*(1-Math.cos(angle))+Math.max(0,u-r*Math.PI/2)
   }
   high=Math.max(high,a[i+1])
  }
 }
 // A wing tip crossing the origin cannot translate the entire skeleton.
 // Vertical placement belongs to the road frame, independent of wing phase.
 o.slot70.height=high*size
}
