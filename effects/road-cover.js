// Sample opaque surfaces above the route once, before batching. The native
// clearance field is capped and cannot distinguish open sky from a high roof.
export function surveyRoad(path,model,guide){
 const n=Math.ceil(path.length/4),step=path.length/n,unit=path.unit
 const wall=new Uint8Array(n),cells=new Map(),roof=new Float32Array(n).fill(100)
 const cell=x=>Math.floor(x/(unit*20))
 for(let i=0;i<n;i++){
  const p=path.at(i*step)
  const [x,z]=guide(path.number,p.x*unit,p.z*unit,p.y*unit)
  const key=cell(x)*65536+cell(z)
  if(!cells.has(key))cells.set(key,[])
  const q=path.at(i*step+2),a=path.at(i*step-2)
  const dx=q.x-a.x,dz=q.z-a.z,d=Math.hypot(dx,dz)||1
  cells.get(key).push({x,z,y:p.y*unit,i,tx:dx/d,tz:dz/d})
 }
 model.updateMatrixWorld(true)
 model.traverse(o=>{
  if(!o.isMesh||!o.visible||o.material.transparent||!o.material.depthWrite)return
  const {index,attributes:{position:a}}=o.geometry
  if(!a)return
  const v=o.matrixWorld.elements
  const xyz=new Float64Array(a.count*3)
  for(let i=0;i<a.count;i++){
   const x=a.getX(i),y=a.getY(i),z=a.getZ(i)
   for(let k=0;k<3;k++)xyz[i*3+k]=v[k]*x+v[k+4]*y+v[k+8]*z+v[k+12]
  }
  for(let t=0;t<(index?.count??a.count);t+=3){
   const u=3*(index?index.getX(t):t),b=3*(index?index.getX(t+1):t+1),c=3*(index?index.getX(t+2):t+2)
   const x=xyz[u],z=xyz[u+2],X=xyz[b],Z=xyz[b+2],h=xyz[c],k=xyz[c+2]
   const det=(Z-k)*(x-h)+(h-X)*(z-k)
   const y=xyz[u+1],Y=xyz[b+1],lY=xyz[c+1]
   const flank=Math.max(y,Y,lY)-Math.min(y,Y,lY)>unit*.3
   const reach=flank?unit*16:0
   const right=cell(Math.max(x,X,h)+reach),top=cell(Math.max(z,Z,k)+reach)
   for(let j=cell(Math.min(x,X,h)-reach);j<=right;j++)for(let l=cell(Math.min(z,Z,k)-reach);l<=top;l++){
    const bucket=cells.get(j*65536+l)
    if(!bucket)continue
    for(const p of bucket){
     // Intersect a cross-section at torso height. A high retaining
     // wall matters even where the sky is open. Ignore ground barriers.
     if(flank&&wall[p.i]!==3){
      const py=p.y+unit*5.8
      if(py>=Math.min(y,Y,lY)&&py<=Math.max(y,Y,lY)){
       const A=(x-h)*p.tx+(z-k)*p.tz,B=(X-h)*p.tx+(Z-k)*p.tz
       const C=(p.x-h)*p.tx+(p.z-k)*p.tz,D=A*(Y-lY)-B*(y-lY)
       if(Math.abs(D)>.001){
        const a=(C*(Y-lY)-B*(py-lY))/D,b=(A*(py-lY)-C*(y-lY))/D
        if(a>=0&&b>=0&&a+b<=1){
         const side=((h-p.x+a*(x-h)+b*(X-h))*p.tz-(k-p.z+a*(z-k)+b*(Z-k))*p.tx)/unit
         if(Math.abs(side)<16&&Math.abs(side)>3.3)wall[p.i]|=side>0?1:2
        }
       }
      }
     }
     if(Math.abs(det)<.001)continue
     const s=((Z-k)*(p.x-h)+(h-X)*(p.z-k))/det
     const r=((k-z)*(p.x-h)+(x-h)*(p.z-k))/det
     if(s<0||r<0||s+r>1)continue
     const gap=(s*xyz[u+1]+r*xyz[b+1]+(1-s-r)*xyz[c+1]-p.y)/unit
     if(gap>2.2)roof[p.i]=Math.min(roof[p.i],gap)
    }
   }
  }
 })
 // Require sustained cover. A crossing pipe or sign alone cannot requeue a team.
 const cover=new Float32Array(n)
 for(let i=0;i<n;i++){
  let hits=0,sides=0
  for(let k=-5;k<=5;k++){
   const j=(i+n+k)%n
   if(roof[j]<24)hits++
   if(wall[j])sides++
  }
  cover[i]=hits>=5||sides>=6?1:0
 }
 // Bridge small skylights without a sequence of dives and climbs.
 const first=cover.indexOf(1)
 if(first>=0){
  let last=first
  for(let j=first+1;j<=first+n;j++){
   if(!cover[j%n])continue
   if((j-last)*step<106)for(let k=last+1;k<j;k++)cover[k%n]=1
   last=j
  }
 }
 // Signed distances to the next portal and the previous exit. Interpolate
 // distance before easing so sampling cells never become animation steps.
 const next=new Float32Array(n),prev=new Float32Array(n)
 let back=Infinity,ahead=Infinity
 for(let i=0;i<2*n;i++){
  const j=i%n,k=n-1-j
  back=cover[j]?0:back+step
  ahead=cover[k]?0:ahead+step
  prev[j]=back;next[k]=ahead
 }
 if(first<0)return ()=>0
 function ease(d,start,end){
  const t=Math.max(0,Math.min(1,(d-start)/(end-start)))
  return 1-t*t*(3-2*t)
 }
 const coverage=(m,span)=>{
  const t=((m%path.length)+path.length)%path.length/step,i=Math.floor(t),a=t-i
  const read=row=>row[i%n]*(1-a)+row[(i+1)%n]*a
  return Math.max(ease(read(next),24,span),ease(read(prev),9,100))
 }

 // Keep roof measurements independent of side walls. Reject isolated
 // triangles and open slots before computing the approach envelope.
 const ceiling=new Float32Array(n).fill(100)
 for(let i=0;i<n;i++){
  if(!cover[i])continue
  const window=[]
  for(let j=-3;j<=3;j++)window.push(roof[(i+n+j)%n])
  ceiling[i]=window.sort((a,b)=>a-b)[3]
 }
 coverage.drop=(m,top,span)=>{
  let drop=0
  const start=Math.ceil((m-130)/step),end=Math.floor((m+span)/step)
  for(let i=start;i<=end;i++){
   const amount=top-ceiling[(i%n+n)%n]
   if(amount<=drop)continue
   const d=i*step-m
   drop=Math.max(drop,amount*(d>=0?ease(d,28,span):ease(-d,38,130)))
  }
  return drop
 }
 return coverage
}
