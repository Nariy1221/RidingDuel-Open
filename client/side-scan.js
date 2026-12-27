import * as T from 'three'

// Height slice above rails. Store nearest face on each side in half-metre bins.
const sat=x=>Math.min(1,Math.max(0,x))
const classic=new WeakMap(),district=new WeakMap(),models=new WeakMap()
function boxes(batches,emit){
 let list=classic.get(batches)
 if(!list){
  list=[]
  for(const batch of batches)for(const [s,m] of batch.parts){
   const e=m.elements,h=Math.abs(e[5]),x=e[12]
   if(Math.abs(x)<7||h<1.55||e[13]-h/2>2.3||e[13]+h/2<2.3)continue
   const edge=x-Math.sign(x)*Math.abs(e[0])/2
   if(Math.abs(edge)<22)list.push([s,edge,e[14],Math.abs(e[10])/2])
  }
  classic.set(batches,list)
 }
 for(const [s,x,z,w] of list)emit(x,s.position.z+z-w,s.position.z+z+w)
}
function districtSlice(root,emit){
 if(!root)return
 const deadline=performance.now()+1.2
 for(const o of root.children){
  const travel=o.material?.uniforms?.travel?.value,p=o.geometry?.attributes.position
  if(!o.visible||!o.isMesh||!Number.isFinite(travel)||o.material.transparent||!p||!o.geometry.attributes.tint)continue
  let chunk=district.get(p)
  if(!chunk){chunk={at:0,faces:[]};district.set(p,chunk)}
  // Each district face has four unique vertices; inspect each only once.
  while(chunk.at+3<p.count&&performance.now()<deadline){
   const end=Math.min(p.count,chunk.at+1024)
   for(;chunk.at+3<end;chunk.at+=4){
    let x=Infinity,x2=-Infinity,y=Infinity,y2=-Infinity,z=Infinity,z2=-Infinity
    for(let i=chunk.at;i<chunk.at+4;i++){
     const a=p.getX(i),b=p.getY(i),c=p.getZ(i)
     x=Math.min(x,a);x2=Math.max(x2,a);y=Math.min(y,b);y2=Math.max(y2,b);z=Math.min(z,c);z2=Math.max(z2,c)
    }
    if(y>2.35||y2<2.35||y2-y<1.4||x2-x>4||x*x2<=0)continue
    const edge=x>0?x:x2
    if(Math.abs(edge)>7&&Math.abs(edge)<23)chunk.faces.push([edge,z,z2])
   }
  }
  const dz=travel+o.position.z
  for(const [x,a,b] of chunk.faces)emit(x,(a+dz)/1.85,(b+dz)/1.85)
 }
}

// Static model-space grid for Wii circuits. Ignore the renderer's duplicate dynamic batches.
function gridFor(root){
 const jobs=[],cells=new Map()
 const inv=root.matrix.clone().invert(),unit=Math.hypot(...inv.elements.slice(0,3)),size=unit*16
 function visit(o,local){
  const g=o.geometry
  if(o.isMesh&&g?.attributes.position&&!o.material.transparent&&!o.isInstancedMesh&&g.index?.usage!==T.DynamicDrawUsage){
   jobs.push({m:local,p:g.attributes.position,idx:g.index,n:0})
  }
  for(const child of o.children)visit(child,local.clone().multiply(child.matrix))
 }
 visit(root,new T.Matrix4())
 const pts=[new T.Vector3(),new T.Vector3(),new T.Vector3()]
 function advance(){
  const until=performance.now()+1.25
  while(jobs.length&&performance.now()<until){
   const job=jobs[jobs.length-1],{p,m,idx}=job,total=idx?.count??p.count
   const end=Math.min(total,job.n+768)
   for(;job.n+2<end;job.n+=3){
    for(let j=0;j<3;j++)pts[j].fromBufferAttribute(p,idx?idx.getX(job.n+j):job.n+j).applyMatrix4(m)
    const [a,b,c]=pts
    if(Math.max(a.y,b.y,c.y)-Math.min(a.y,b.y,c.y)<unit*1.15)continue
    const x=Math.floor(Math.min(a.x,b.x,c.x)/size),z=Math.floor(Math.min(a.z,b.z,c.z)/size)
    const u=Math.floor(Math.max(a.x,b.x,c.x)/size),v=Math.floor(Math.max(a.z,b.z,c.z)/size)
    if(u-x>6||v-z>6)continue
    const tri=[a.clone(),b.clone(),c.clone()]
    for(let i=x;i<=u;i++)for(let j=z;j<=v;j++){
     const key=i*65536+j
     if(!cells.has(key))cells.set(key,[])
     cells.get(key).push(tri)
    }
   }
   if(job.n+2>=total)jobs.pop()
  }
 }
 const here=new T.Vector3(),local=pts,seen=new Set()
 function sample(emit){
  here.setFromMatrixPosition(inv.copy(root.matrix).invert())
  const x=Math.floor(here.x/size),z=Math.floor(here.z/size)
  seen.clear()
  for(let i=x-2;i<=x+2;i++)for(let j=z-2;j<=z+2;j++){
   const bucket=cells.get(i*65536+j)
   if(!bucket)continue
   for(const tri of bucket){
    if(seen.has(tri))continue
    seen.add(tri)
    for(let k=0;k<3;k++)local[k].copy(tri[k]).applyMatrix4(root.matrix)
    let x0,z0
    for(let k=0;k<3;k++){
     const a=local[k],b=local[(k+1)%3]
     if((a.y<2.35)===(b.y<2.35))continue
     const f=(2.35-a.y)/(b.y-a.y),xt=a.x+f*(b.x-a.x),zt=a.z+f*(b.z-a.z)
     if(x0===undefined){x0=xt;z0=zt}
     else if(x0*xt>0&&Math.abs(x0-xt)<5){
      const edge=Math.abs(x0)<Math.abs(xt)?x0:xt
      if(Math.abs(edge)>6.9&&Math.abs(edge)<23)emit(edge,z0,zt)
     }
    }
   }
  }
 }
 return {advance,sample}
}

export function sideScan(){
 const bins=[new Float32Array(49),new Float32Array(49)]
 // Preserve the actual longitudinal extent; a thin post may occupy two bins.
 const bounds=bins.map(()=>({lo:new Float32Array(49),hi:new Float32Array(49)}))
 function emit(x,a,b){
  if(a>b){const t=a;a=b;b=t}
  if(b< -12||a>12)return
  const row=bins[+(x>0)],{lo,hi}=bounds[+(x>0)]
  for(let i=Math.max(0,Math.round(a*2)+24);i<=Math.min(48,Math.round(b*2)+24);i++){
   const d=Math.abs(x)
   if(d<row[i]-.35){lo[i]=a;hi[i]=b}
   else if(d<=row[i]+.35){lo[i]=Math.min(lo[i],a);hi[i]=Math.max(hi[i],b)}
   row[i]=Math.min(row[i],d)
  }
 }
 return function scan(view,step){
  for(const row of bins)row.fill(100)
  if(view.track?.id==='wrgp-anime'){
   // Pairs of light posts outside the arena. Gantries replace five pairs.
   const m=view.m%view.track.route.length
   const station=502+47*Math.round((m-502)/47)
   if(station>=502&&station<=5343&&![549,1207,2194,3134,4497].includes(station)){
    const z=m-station
    for(const x of [-8.94,8.94])emit(x,z-.22,z+.22)
   }
  }else if(view.model){
   let grid=models.get(view.model)
   if(!grid){grid=gridFor(view.model);models.set(view.model,grid)}
   grid.advance();grid.sample(emit)
  }else if(view.classic)boxes(view.classic,emit)
  else districtSlice(view.root,emit)
  return bins.map((row,index)=>{
   const side=index?1:-1
   let wall=0,pulse=0,size=0,lamp=0
   const posts=[]
   for(let i=0;i<49;i++){
    if(row[i]>=90)continue
    const start=i,d=row[i]
    while(i<48&&Math.abs(row[i+1]-d)<1.35)i++
    const length=(i-start+1)*.5,z=(i+start)*.25-12
    const gap=Math.max(0,d-side*view.x-.925)
    const close=sat(1-gap/14)**1.65
    const {lo,hi}=bounds[index]
    if(length<=1.5&&hi[i]-lo[start]<=.88){
     posts.push({position:(hi[i]+lo[start])*.5,d,gap,close})
    }else if(length>=4.5){
     const endDist=Math.max(0,Math.abs(z)-length/2)
     wall=Math.max(wall,close*sat(1-endDist/4))
    }else if(z>=-.24&&z<step+.26&&close>pulse){
     pulse=close;size=length
    }
   }
   // Three neighbouring supports form a barrier. A pole near the edge of
   // the window can belong to a run entirely ahead or behind it.
   let barrier=Infinity
   for(const post of posts){
    const {position,d,gap,close}=post
    let neighbours=0,spacing=Infinity
    for(const other of posts){
     if(other===post||Math.abs(other.d-d)>1.1)continue
     const dz=Math.abs(other.position-position)
     if(dz<.7)continue
     if(dz<=11)neighbours++
     spacing=Math.min(spacing,dz)
    }
    post.spacing=spacing
    if(neighbours>=2&&spacing<=6.5)barrier=Math.min(barrier,d)
   }
   for(const {position,d,gap,close,spacing} of posts){
    if(Math.abs(d-barrier)<=1.1){
     // Reuse a quiet wall bed, never trigger a train of separate sweeps.
     wall=Math.max(wall,.16*close*sat((9-Math.abs(position))/5))
     continue
    }
    const lead=Math.min(2.6,view.speed*.011)
    const phase=(position+lead)/(position< -lead?12-lead:12+lead)
    const shape=.5+.5*Math.cos(Math.PI*Math.min(1,Math.abs(phase)))
    const isolated=(d>barrier?.08:1)*(.15+.85*sat((spacing-5)/12))
    lamp=Math.max(lamp,shape*sat(1-(gap/14)**1.3)*isolated)
   }
   return {side,wall,pulse,size,lamp}
  })
 }
}
