// Cross-section in the plane perpendicular to travel. Rasterize the union once:
// hidden faces, extra subdivisions and duplicated materials must not add mass.
export function section(meshes,centre,scale){
 const points=meshes.map(({position,index})=>{
  const xy=new Float32Array(position.count*2)
  for(let i=0;i<position.count;i++){
   xy[i*2]=(position.getX(i)-centre.x)*scale.x
   xy[i*2+1]=(position.getY(i)-centre.y)*scale.y
  }
  return {xy,index}
 })
 let full=0,vertical=0
 for(const {xy} of points)for(let i=0;i<xy.length;i+=2){
  full=Math.max(full,xy[i]**2+xy[i+1]**2)
  vertical=Math.max(vertical,Math.abs(xy[i+1]))
 }
 full=Math.sqrt(full)
 if(!full)return 0
 const n=96,step=2*full/n,mask=new Uint8Array(n*n)
 for(const {xy,index} of points){
  for(let i=0;i<xy.length;i++)xy[i]=xy[i]/step+n/2-.5
  const count=index?.count??xy.length/2
  for(let i=0;i+2<count;i+=3){
   const a=2*(index?index.getX(i):i),b=2*(index?index.getX(i+1):i+1),c=2*(index?index.getX(i+2):i+2)
   const x=xy[a],y=xy[a+1],u=xy[b]-x,v=xy[b+1]-y,w=xy[c]-x,h=xy[c+1]-y
   const det=u*h-w*v
   if(Math.abs(det)<1e-8)continue
   const left=Math.ceil(Math.min(x,xy[b],xy[c])),right=Math.max(x,xy[b],xy[c])
   const bottom=Math.ceil(Math.min(y,xy[b+1],xy[c+1])),top=Math.max(y,xy[b+1],xy[c+1])
   for(let j=bottom;j<=top;j++)for(let k=left;k<=right;k++){
    const s=((k-x)*h-(j-y)*w)/det,t=((j-y)*u-(k-x)*v)/det
    if(s>=0&&t>=0&&s+t<=1)mask[j*n+k]=1
   }
  }
 }
 // Preserve head-to-foot reach. Lateral extensions count by filled area,
 // not by distance to a single wing tip. The gate is a light plane, not a solid rim.
 const area=mask.reduce((a,b)=>a+b,0)*step*step
 return area?Math.min(full,Math.max(vertical,Math.sqrt(area/Math.PI))):full
}

export const halo=1.064
export function fitRadius(request,base,stations,project){
 // Raise the axis only enough to clear the road. Test the same candidate
 // at all stations so the ring cannot breathe during the pass.
 const sides=16,outer=halo/Math.cos(Math.PI/sides)
 const rim=Array.from({length:sides},(_,i)=>[outer*Math.cos(i*2*Math.PI/sides),outer*Math.sin(i*2*Math.PI/sides)])
 const views=stations.map(depth=>{const p=project(depth,0,base);return {depth,xMax:Math.max(.96,Math.abs(p.x/p.w)+.26),yMax:Math.max(.84,Math.abs(p.y/p.w)+.14)}})
 function fits(radius){
  const height=Math.max(base,halo*radius)
  for(const {depth,xMax,yMax} of views){
   const center=project(depth,0,height)
   if(center.w<=0)continue
   const cx=center.x/center.w,cy=center.y/center.w
   for(const [u,v] of rim){
    const p=project(depth,u*radius,height+v*radius)
    if(p.w<=0)return false
    const x=p.x/p.w,y=p.y/p.w
    // Leave room for the live chase camera's pitch and the rider below.
    if(Math.abs(x-cx)>.45||Math.abs(y-cy)>2/3)return false
    if(Math.abs(x)>xMax||Math.abs(y)>yMax)return false
   }
  }
  return true
 }
 let radius=request
 if(!fits(request)){
  let lo=0,hi=request
  for(let i=0;i<12;i++){
   const mid=(lo+hi)/2
   if(fits(mid))lo=mid
   else hi=mid
  }
  radius=lo
 }
 return {radius,axisHeight:Math.max(base,halo*radius)}
}
