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
