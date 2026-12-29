import {Vector3} from 'three'

// The normal rider formation has two aerial roles. Pack taller lineups by
// measured width, height and depth, preserving the current rider's Z.
export function tiers(cards,state){
 const goals=new Map()
 let topY=0
 for(let team=0;team<2;team++){
  const list=[]
  for(const o of cards.children){
   const {i,p}=o.userData
   if(i>=5||p!==team||o.fixed)continue
   const size=o.actor?.span??o.span??1
   const air=size>=5.5||o.actor?.lift>.5
   const d=o.dimensions?.clone().multiplyScalar(size)??new Vector3(size,size,size)
   list.push({o,d,sign:team?1:-1,goal:new Vector3(),c:{size,mode:air?'air':'near',x:air?5.6:2.55,z:air?10.5:3.8,lift:o.actor?.lift??0}})
  }
  if(!state.tierView&&list.filter(s=>s.c.mode==='air').length<3)continue
  const low=list.filter(s=>s.c.mode==='near').sort((a,b)=>a.c.size-b.c.size)
  const air=list.filter(s=>s.c.mode==='air').sort((a,b)=>a.c.size-b.c.size)
  let y=.35
  for(const group of [low,air]){
   let line=[],span=0
   function pack(){
    if(!line.length)return
    let x=Math.max(.75,Math.min(group===air?4:2.4,(11.8-span)/2)),ceiling=y
    if(group===air&&line.length>1&&span>11.3&&y<10)y=10
    if(line.length===1)x=Math.max(.75,Math.min(10-line[0][1],Math.abs(line[0][0].c.x)-line[0][1]/2))
    for(const [s,w] of line){
     const outer=x+w>11.3
     const lift=group===air?Math.max(y,s.c.lift,outer?10:0):s.c.lift
     const z=Math.max(s.c.z,group===air?8+y*.55:3.6+s.d.z*.5)+ (group===low&&y>1?y*2:0)
     s.goal.set(s.sign*(x+w/2),lift,-z)
     ceiling=Math.max(ceiling,lift+s.d.y)
     topY=Math.max(topY,ceiling)
     x+=w+.55
    }
    y=ceiling+.95;span=0;line=[]
   }
   for(const s of group){
    const w=Math.max(1.38,s.d.x*.96+s.d.z*.15,s.c.size*.62)
    if(line.length&&(line.length>=2&&group===air||span+w>(group===air&&air.length>2&&y>=8?19:11.6)))pack()
    line.push([s,w]);span+=w+.55
   }
   pack()
  }

  for(const s of list)goals.set(s.o,s.goal)
 }
 return {goals,topY}
}

// Keep the two halves tied to the riders' seats, including when the
// opponent passes. Slots are assigned on field changes, never by speed.
export function fullField(cards){
 const slots=new Map()
 for(let p=0;p<2;p++){
  const side=cards.children.filter(o=>o.userData.p===p&&o.userData.i<5&&!o.fixed)
  if(side.length<4)continue
  const size=o=>o.actor?.span??o.span
  const flying=o=>size(o)>=5.5||o.actor?.lift>.5
  side.sort((a,b)=>Number(flying(b))-Number(flying(a))||size(b)-size(a)||a.userData.i-b.userData.i)
  const flyers=side.filter(flying).length
  const order=flyers>=2?[0,1,2,3,4]:flyers?[0,2,3,4,1]:[2,3,4,0,1]
  side.forEach((o,i)=>slots.set(o,{index:order[i],goal:new Vector3(),air:flying(o)}))
 }
 return slots
}

export function fitSlot(slot,sign,o,scale,clearance,width,turn,staged=false){
 const j=slot.index
 const room=Math.min(1,Math.max(0,(clearance-4)/9))
 const lane=width/6.7
 const x=[5.05,1.92,5.55,1.72,5.5][j]*lane
 const z=(!slot.air&&j===0)?-4.7:[-2.6,-9.7,-13.95,-5.9,-.22][j]
 const lift=slot.air?[1.94+2.3*room,1.94+6.2*room,.28,.32,.26][j]:[.22,1.06,.22,.14,.15][j]
 const span=slot.air?[3.48+3.8*room,3.3+3.1*room,3.3+1.2*room,2.6+.5*room,2.45+.75*room][j]:[2.65,2.9,3.95,2.74,2.22][j]
 const w=o.dimensions?.x||o.span,h=Math.max(o.height,o.dimensions?.y||0),d=o.dimensions?.z||o.span
 const maxDepth=[3.36+room*4,4.65,4.75,4.38,2.55][j]
 const maxHeight=[clearance-lift-.55,clearance-lift-.55,3.38,2.94,1.96][j]
 const wing=staged&&slot.air&&j===0&&width>=6.55?room*1.55:0
 const budget=Math.min(span*lane+wing,2*(x-.25),2*(width+1.05-x)+wing)
 const wide=staged&&slot.air&&j===0&&o.actor?.span>=8&&width>=6.55?room:0
 slot.goal.set(sign*(x+.78*wide),lift+.48*wide,z)
 return Math.min(scale,(budget+(o.actor?.code===24696097?5.7:3.6)*wide)/(w+d*Math.abs(turn)*.12),(maxDepth+3*wide)/d,Math.max(.32,Math.min(maxHeight,clearance-lift-.45))/h)
}


// Project the labels after camera smoothing. Move only the sprite pivot,
// leaving world anchors for targeting and the rider simulation untouched.
export function placeLabels(){
 const v=new Vector3(),placed=[]
 return (cards,cam)=>{
  let n=0
  for(const o of cards.children){
   const tag=o.tag
   if(!tag||!tag.visible||!o.visible||!o.gridScale)continue
   v.setFromMatrixPosition(tag.matrixWorld).applyMatrix4(cam.matrixWorldInverse)
   if(v.z>=-.1)continue
   const f=-cam.projectionMatrix.elements[5]/v.z
   const h=f*tag.scale.y*o.scale.y,w=-cam.projectionMatrix.elements[0]*tag.scale.x*o.scale.x/v.z
   v.applyMatrix4(cam.projectionMatrix)
   const row=placed[n]??={}
   let y=v.y
   for(let i=0;i<n;i++){
    const a=placed[i],gap=(a.h+h)*.54
    if(Math.abs(a.x-v.x)>(w+a.w)*.52||Math.abs(a.y-y)>=gap)continue
    y=a.y+(y>=a.y?gap:-gap)
   }
   const offset=Math.max(-1.5,Math.min(1.5,(v.y-y)/h))
   tag.center.y=.5+offset
   row.x=v.x;row.y=v.y-offset*h;row.h=h;row.w=w;n++
  }
 }
}
