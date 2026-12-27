// Same area-weighted normal sum and triangle order as BufferGeometry.
// Only used for the packed, indexed, animated rider meshes.
export function refreshNormals(g){
 const {position:p,normal:n}=g.attributes
 if(!g.index||!n||p.itemSize!==3||n.itemSize!==3||p.count!==n.count||
    p.isInterleavedBufferAttribute||n.isInterleavedBufferAttribute||
    !(p.array instanceof Float32Array)||!(n.array instanceof Float32Array))return g.computeVertexNormals()
 const dst=n.array,src=p.array,ix=g.index.array
 dst.fill(0)
 for(let i=0;i<ix.length;i+=3){
  const a=3*ix[i],b=3*ix[i+1],c=3*ix[i+2]
  const u=src[c]-src[b],v=src[c+1]-src[b+1],w=src[c+2]-src[b+2]
  const x=src[a]-src[b],y=src[a+1]-src[b+1],z=src[a+2]-src[b+2]
  const nx=v*z-w*y,ny=w*x-u*z,nz=u*y-v*x
  dst[a]+=nx;dst[a+1]+=ny;dst[a+2]+=nz
  dst[b]+=nx;dst[b+1]+=ny;dst[b+2]+=nz
  dst[c]+=nx;dst[c+1]+=ny;dst[c+2]+=nz
 }
 for(let i=0;i<dst.length;i+=3){
  const x=dst[i],y=dst[i+1],z=dst[i+2]
  const f=1/(Math.sqrt(x*x+y*y+z*z)||1)
  dst[i]=x*f;dst[i+1]=y*f;dst[i+2]=z*f
 }
 n.needsUpdate=true
}

// Keep Float32 rounding per influence and transform the optional bind normal
// with the same matrix while its rows are already available.
export function deform(mats,p,x,weights,bind,normal){
 for(let j=0,i=0;j<weights.length;j++,i+=3){
  const influences=weights[j],vx=x[i],vy=x[i+1],vz=x[i+2]
  let nx=0,ny=0,nz=0
  p[i]=p[i+1]=p[i+2]=0
  for(let h=0;h<influences.length;h+=2){
   const m=mats[influences[h]],k=influences[h+1],a=m[0],b=m[1],c=m[2]
   p[i]+=k*(a[0]*vx+a[1]*vy+a[2]*vz+a[3])
   p[i+1]+=k*(b[0]*vx+b[1]*vy+b[2]*vz+b[3])
   p[i+2]+=k*(c[0]*vx+c[1]*vy+c[2]*vz+c[3])
   if(normal){
    const u=bind[i],v=bind[i+1],w=bind[i+2]
    nx+=k*(u*a[0]+v*a[1]+w*a[2])
    ny+=k*(u*b[0]+v*b[1]+w*b[2])
    nz+=k*(u*c[0]+v*c[1]+w*c[2])
   }
  }
  if(normal)normal.setXYZ(j,nx,ny,nz)
 }
 if(normal)normal.needsUpdate=true
}
