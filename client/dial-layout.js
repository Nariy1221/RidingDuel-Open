// Coordinates use the same 1600 x 900 stage as the projected monster centres.
// Keep a chosen side while the camera moves unless it becomes obstructed.
const directions=[[-1,.55],[1,.55],[-1,-.55],[1,-.55],[0,-1],[-1,0],[1,0],[0,1],[-.55,-1],[.55,-1],[-.55,1],[.55,1]]
export function arrangeDials(items,points,blocks){
 const placed=[]
 for(const item of items){
  const at=points.find(a=>a.p===item.p&&a.i===item.i)
  if(!at||!(at.x>=0&&at.y>=0&&at.x<=1600&&at.y<=900))continue
  const base=item.table?86:items.length>=4?106:items.length>1?126:146
  let best
  for(const size of [base,Math.round(base*.83)]){
   const r=size/2+6
   for(const scale of [1,1.35]){
    for(const [dir,[dx,dy]] of directions.entries()){
     const d=(r+(item.table?57:52))*scale/Math.hypot(dx,dy)
     let x=at.x+dx*d,y=at.y+dy*d
     const same=item.dir===dir&&item.scale===scale&&item.size===size
     // A tiny camera drift past a panel edge should slide along it, not
     // throw the dial to another side of the monster.
     if(same){
      // Nudge the existing anchor outside a neighbour before trying a new side.
      const push=(a,min)=>{
       const dist=Math.hypot(x-a.x,y-a.y)
       if(dist>0&&dist<min&&min-dist<=24){
        x+=(x-a.x)*(min/dist-1);y+=(y-a.y)*(min/dist-1)
       }
      }
      for(const a of points)if(a!==at)push(a,r+31)
      for(const a of placed)push(a,a.size/2+r+4)
     }
     if(same)for(const b of blocks){
      if(x+r<=b.left||x-r>=b.right||y+r<=b.top||y-r>=b.bottom)continue
      const edges=[b.left-r-x,b.right+r-x,b.top-r-y,b.bottom+r-y]
      const nearest=Math.min(...edges.map(Math.abs))
      if(nearest>24)continue
      const edge=edges.findIndex(n=>Math.abs(n)===nearest)
      if(edge<2)x+=edges[edge];else y+=edges[edge]
     }
     if(Math.hypot(x-at.x,y-at.y)<r+29)continue
     if(x<r||x>1600-r||y<r+132||y>900-r)continue
     if(blocks.some(b=>x+r>b.left&&x-r<b.right&&y+r>b.top&&y-r<b.bottom))continue
     if(placed.some(b=>Math.hypot(b.x-x,b.y-y)<b.size/2+r+(same?-1:6)))continue
     let cost=dir*2+(base-size)*1.6+(scale-1)*90+(at.x<800?dx:-dx)*5
     if(same)cost-=360
     for(const a of points){
      if(a===at)continue
      const away=Math.hypot(a.x-x,a.y-y)
      // Prefer the region where this monster is the closest one.
      cost+=Math.max(0,d*Math.hypot(dx,dy)+24-away)*2
      if(away<r+(same?22:36)){cost=Infinity;break}
     }
     if(Number.isFinite(cost)&&(!best||best.cost>cost))best={item,x,y,size,dir,scale,cost}
    }
   }
  }
  if(best){
   const prev=item.last
   // Ease small changes of side, but never interpolate across a new prompt.
   if(prev&&Math.hypot(prev.x-best.x,prev.y-best.y)<125){
    const x=prev.x+(best.x-prev.x)*.23,y=prev.y+(best.y-prev.y)*.23
    const r=best.size/2+4
    if(x>=r&&x<=1600-r&&y>=132+r&&y<=900-r&&
     !blocks.some(b=>x+r>b.left&&x-r<b.right&&y+r>b.top&&y-r<b.bottom)&&
     !placed.some(b=>Math.hypot(b.x-x,b.y-y)<b.size/2+r)&&
     !points.some(a=>Math.hypot(a.x-x,a.y-y)<r+18)){
     best.x=x;best.y=y
    }
   }
   best.angle=Math.atan2(at.y-best.y,at.x-best.x)
   placed.push(best)
  }
 }
 return placed
}
