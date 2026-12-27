import {MathUtils as M} from 'three'

// The allocation is stable across passes. Use neutral hulls to decide spacing,
// never the current wingbeat, and keep the two riders on their original sides.
export function plan70(lines,me,foe,road,s,roof,width,dt){
 const groups=[[],[]]
 const gap=foe.position.z-me.position.z
 const speed=(s.motion?.v??145)/3.6
 const close=1-M.smoothstep(Math.abs(gap),2,12)
 const ahead=road.course?.heightAt
 const sides=[me,foe]
 for(const [o,r] of lines){
  const p=o.userData.p
  const w=o.dimensions.x*r.size,d=o.dimensions.z*r.size
  r.big=r.air||(!r.ground&&w>6)
  r.w=w;r.d=d
  if(r.big)groups[p].push(r)
 }
 const layers=Math.max(...groups.map(g=>g.length))
 let distance=12,pipe=13
 for(let k=0;k<layers;k++){
  const pair=groups.map(g=>g[k]).filter(Boolean)
  const depth=Math.max(...pair.map(r=>Math.max(r.h*.77,r.d*.67,r.w*.32)))
  const biggest=Math.max(...pair.map(r=>r.h))
  if(!k){
   distance=(lines.size===1?8.5:13)+Math.max(0,biggest-9)*.51
   pipe=(lines.size===1?9:13)+depth*.33
  }
  for(const r of pair){
   r.layer=k
   r.openZ=distance
   r.pipeZ=pipe+(pair.indexOf(r)?5.6:0)
  }
  pipe+=Math.max(14,depth*.86+5)
  distance+=Math.max(14,depth*.76+4)
 }
 for(const [o,r] of lines){
  const p=o.userData.p,sign=(p^(s.seat||0))?1:-1
  const bike=sides[p],bz=bike.position.z
  const preview=20+Math.min(72,speed*1.14)
  let cap=roof
  if(ahead&&r.big){
   const end=Math.max(r.openZ,r.pipeZ)+preview
   for(let d=4;d<=end;d+=5)cap=Math.min(cap,ahead(-d))
  }
  const squeezed=1-M.smoothstep(cap,9.6,11.98)
  const fresh=!o.slot70
  const slot=o.slot70??={}
  // At low crossings a dragon whose torso cannot pass below stays outside.
  // Choose the route for the whole approach, including the exit ramp.
  const over=r.big&&r.h>(s.pipe70?4.5:7.2)
  const rise=slot.rise=over?(fresh?squeezed:M.damp(slot.rise??0,squeezed,5,dt)):0
  const tight=slot.tight=over?0:fresh?squeezed:M.damp(slot.tight,squeezed,squeezed>slot.tight?9:3,dt)
  const lane=M.clamp(sign*(bike.position.x-road.xAt(bz))-2.4,-1.4,1.4)
  const roll=M.clamp(road.turn,-1,1)
  const outside=Math.max(3.4,Math.min(width,6.7))
  const trailer=Math.max(0,bz)
  const lag=.93*trailer*M.smoothstep(trailer,0,4)
  if(r.big){
   const wave=r.layer
   const giant=Math.max(0,r.h-14)
   const radial=M.clamp(5.4+r.w*.22+giant*.46,7.2,s.ravine70?8.1:15.2)
   const clearX=(wave%2?radial*.57:radial)+.9*close+.45*lane+.6*roll*sign
   const aisle=lines.size===1?0:outside*.5
   const x=M.lerp(clearX,aisle,tight)+rise*(s.ravine70?0:1.35)
   const h=wave%2?6.6+wave*.8:1.65+Math.min(1.8,r.h*.08)
   const z=r.openZ+(p?3.6:0)*close+lag+(s.ravine70?7:0)
   // Convert a shared tunnel queue into rider-relative coordinates. No swaps
   // when the other bike crosses the rider at the centre of the pass.
   const queue=r.pipeZ+bz-Math.min(0,gap)*.3
   r.goal.set(sign*x,M.lerp(h+.44*close,.54,tight)+rise*((s.pipe70?11:16)-h),-M.lerp(z,queue,tight)-rise*6)
   slot.inner=M.lerp(Math.max(5.5,clearX-.95),(lines.size===1?outside-.45:aisle-.12),tight)
   slot.outer=M.lerp(s.ravine70?6.8:Math.max(24,r.w*.63),outside-aisle-.45,tight)
   slot.cap=Math.max(2.4,M.lerp(38,cap-.85,tight))
   slot.sign=sign;slot.size=r.size
   slot.tuck=tight*M.smoothstep(r.h,3.5,7.5)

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
 return r.size
}

// Turn excess reach backwards around a circular hinge. Preserve arc length.
// Restrict forward wing spread on the inside of a pair and fold both sets
// behind their shoulders when the roof closes in.
export function tuck70(o,tracks){
 const {inner,outer,sign,size,cap,tight}=o.slot70
 if(!Number.isFinite(cap))return
 const a0=inner/size,a1=outer/size
 let low=Infinity,high=-Infinity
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
   low=Math.min(low,a[i+1]);high=Math.max(high,a[i+1])
  }
 }
 const available=cap/size,span=high-low
 const h=Math.min(span,available),mid=(low+high)*.5
 // Turn high crests and low tips along the direction of travel, rather
 // than applying a scale to the actor or moving the view.
 if(!tight&&low>=0&&span<=available){o.slot70.height=high*size;return}
 const radius=Math.min(h*.155,Math.max(0,span-h)*.8),hinge=h*.5-radius
 for(const {pos} of tracks){
  const a=pos.array
  for(let i=1;i<a.length;i+=3){
   const y=a[i]-mid
   const u=Math.abs(y)-hinge
   let z=y
   if(u>0&&radius>0){
    const theta=Math.min(Math.PI*.5,u/radius)
    z=Math.sign(y)*(hinge+radius*Math.sin(theta))
    a[i+1]+=Math.sign(y)*(radius*(1-Math.cos(theta))+Math.max(0,u-radius*Math.PI*.5))
   }
   a[i]=z+h*.5+Math.max(0,low)*(1-tight)
  }
 }
 o.slot70.height=h*size
}
