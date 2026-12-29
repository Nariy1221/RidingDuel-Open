// Coordinates use the same 1600 x 900 stage as the projected monster centres.
const directions=[[-1,.55],[1,.55],[-1,-.55],[1,-.55],[0,-1],[-1,0],[1,0],[0,1],[-.55,-1],[.55,-1],[-.55,1],[.55,1]]
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const overlaps=(a,b,r)=>a.x+r>b.left&&a.x-r<b.right&&a.y+r>b.top&&a.y-r<b.bottom

// Slide the current centre along a constraint instead of discarding the whole
// side when the nominal offset first touches a panel or a neighbouring slot.
function slide(a,r,points,blocks,others){
 const neighbours=[...points,...others]
 for(let pass=0;pass<3;pass++){
  for(const b of neighbours){
   const min=r+(b.size?b.size/2+4:30),d=distance(a,b)
   if(d>0&&d<min){
    a.x+=(a.x-b.x)*(min/d-1)
    a.y+=(a.y-b.y)*(min/d-1)
   }
  }
  for(const b of blocks){
   if(!overlaps(a,b,r))continue
   const edges=[b.left-r-a.x,b.right+r-a.x,b.top-r-a.y,b.bottom+r-a.y]
   const nearest=Math.min(...edges.map(Math.abs))
   const edge=edges.findIndex(n=>Math.abs(n)===nearest)
   if(edge<2)a.x+=edges[edge];else a.y+=edges[edge]
  }
  a.x=Math.max(r,Math.min(1600-r,a.x))
  a.y=Math.max(132+r,Math.min(900-r,a.y))
 }
}

function options(item,at,base,points,blocks,others){
 const choices=[],prev=item.last
 function add(a,tracking){
  const r=a.size/2+6,d=distance(a,at)
  if(d<r+24||d>(r+57)*1.55)return
  if(a.x<r||a.x>1600-r||a.y<132+r||a.y>900-r||blocks.some(b=>overlaps(a,b,r)))return
  let cost=a.dir*2+(base-a.size)*1.6+(a.scale-1)*90+(at.x<800?1:-1)*directions[a.dir][0]*5
  for(const b of points){
   if(b===at)continue
   const away=distance(a,b)
   if(away<r+(tracking?22:36))return
   cost+=Math.max(0,d+24-away)*2
  }
  if(prev)cost+=distance(a,prev)*3+(a.size===item.size?0:70)
  if(tracking)cost-=180
  choices.push({...a,item,cost,angle:Math.atan2(at.y-a.y,at.x-a.x)})
 }
 const small=Math.round(base*.83)
 const preferred=item.size===small?small:base
 for(const size of [base,small]){
  const r=size/2+6
  for(const scale of [1,1.35]){
   for(const [dir,[dx,dy]] of directions.entries()){
    const d=(r+(item.table?57:52))*scale/Math.hypot(dx,dy)
    const x=at.x+dx*d,y=at.y+dy*d
    if(prev&&item.dir===dir&&item.scale===scale&&size===preferred){
     const count=choices.length
     const next={x:prev.x+(x-prev.x)*.23,y:prev.y+(y-prev.y)*.23,size,dir,scale}
     slide(next,r,points,blocks,others)
     add(next,true)
     // When squeezed between a panel and the anchor, try a short
     // tangential step before considering a different side.
     add({...prev,size,dir,scale},choices.length===count)
     if(choices.length===count){
      for(const [sx,sy] of directions)add({x:prev.x+sx*6,y:prev.y+sy*6,size,dir,scale},true)
     }
    }
    add({x,y,size,dir,scale},false)
    if(!prev&&others.length){
     const entry={x,y,size,dir,scale}
     slide(entry,r,points,blocks,others)
     add(entry,false)
    }
   }
  }
 }
 return choices.sort((a,b)=>a.cost-b.cost)
}

// Score a whole group. Try constrained slots first and prune by the cheapest
// remaining combination. Bound work even if a modal leaves no complete fit.
export function arrangeDials(items,points,blocks){
 const group=[]
 for(const item of items){
  const at=points.find(a=>a.p===item.p&&a.i===item.i)
  if(!at||!(at.x>=0&&at.y>=0&&at.x<=1600&&at.y<=900))continue
  const base=item.table?86:items.length>=4?106:items.length>1?126:146
  const others=items.filter(b=>b!==item&&b.last).map(b=>({...b.last,size:b.size}))
  const list=options(item,at,base,points,blocks,others)
  if(list.length)group.push(list)
 }
 group.sort((a,b)=>a.length-b.length)
 const chosen=[]
 let best=[],limit=Infinity,budget=2400
 function fit(i,cost){
  if(chosen.length+group.length-i<best.length)return
  if(i===group.length){
   if(chosen.length>best.length||chosen.length===best.length&&cost<limit){
    best=chosen.slice();limit=cost
   }
   return
  }
  const list=group[i]
  for(const a of list){
   const score=cost+a.cost-list[0].cost
   if(--budget<0||best.length===group.length&&score>=limit)return
   if(chosen.some(b=>distance(a,b)<(a.size+b.size)/2+8))continue
   chosen.push(a)
   fit(i+1,score)
   chosen.pop()
  }
  if(best.length<group.length)fit(i+1,cost)
 }
 fit(0,0)
 return best.sort((a,b)=>items.indexOf(a.item)-items.indexOf(b.item))
}
