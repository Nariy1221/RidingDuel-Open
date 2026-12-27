import {Sphere} from 'three'

// Only for the packed actors' unnormalized Float32 xyz streams. The solid and
// emissive face lists share all positions, even though their indices differ.
export function poseBounds(geometry){
 const attr=geometry.attributes.position
 const sphere=new Sphere()
 let version=-1
 geometry.computeBoundingSphere=function(){
  if(version!==attr.version){
   const a=attr.array
   let x0=Infinity,y0=Infinity,z0=Infinity,x1=-Infinity,y1=-Infinity,z1=-Infinity
   for(let i=0;i<a.length;i+=3){
    const x=a[i],y=a[i+1],z=a[i+2]
    if(x<x0)x0=x
    if(x>x1)x1=x
    if(y<y0)y0=y
    if(y>y1)y1=y
    if(z<z0)z0=z
    if(z>z1)z1=z
   }
   const x=(x0+x1)*.5,y=(y0+y1)*.5,z=(z0+z1)*.5
   let r2=0
   for(let i=0;i<a.length;i+=3){
    const u=a[i]-x,v=a[i+1]-y,w=a[i+2]-z
    r2=Math.max(r2,u*u+v*v+w*w)
   }
   sphere.center.set(x,y,z)
   sphere.radius=Math.sqrt(r2)
   version=attr.version
  }
  this.boundingSphere=sphere
 }
}
