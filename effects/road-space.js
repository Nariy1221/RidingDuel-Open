import {MathUtils as M,Vector3} from 'three'

// Road coordinates are (lateral distance, height, distance back from rider).
// Never infer altitude from the Y component of a rendered actor.
export function roadSpace(road,s){
 const course=road.course,m=s.trackMeters??0
 const width=z=>course?.widthAt?.(m-z)??8.2
 const at=z=>course?.surface?.(z)
 const center=z=>road.xAt?.(z)??0
 function point(out,x,z,frame){
  if(frame)return out.set(x,0,0).applyMatrix4(frame)
  x+=center(z)
  return out.set(x,road.pavement?.(x,z)??0,z)
 }
 function local(out,world,seed){
  if(!course?.surface){
   const z=world.z
   return out.set(world.x-center(z),world.y-(road.pavement?.(world.x,z)??0),z)
  }
  let z=seed
  for(let i=0;i<3;i++){
   const f=at(z)
   out.copy(world).applyMatrix4(f.invert())
   z+=out.z
   if(Math.abs(out.z)<.03)break
  }
  out.z=z
  return out
 }
 function shelter(z,speed){

  // Smooth the approach and the release in metres. The forward edge
  // advances with speed, without coupling the whole team to the lead.
  const span=M.clamp(speed*3.15,96,195)
  if(!course){
   if(!s.escortPortal)return M.smoothstep(s.wiiRoof??0,.17,.54)
   const {ahead,behind}=s.escortPortal
   return (1-M.smoothstep(ahead+z,24,span))*(1-M.smoothstep(behind-z,10,110))
  }
  let cover=course.coverAt?.(m-z,span)??0
  for(let d=-88;d<=span;d+=8){
   const w=course.coverAt?0:1-M.smoothstep(course.heightAt?.(z-d)??100,8,12)
   const narrow=1-M.smoothstep(width(z-d),3.85,5.3)
   const weight=d<0?M.smootherstep(d,-88,-8):1-M.smoothstep(d,24,span)
   cover=Math.max(cover,weight*Math.max(w,narrow))
  }
  return cover
 }
 function drop(z,top,speed){
  const span=M.clamp(speed*3.05,100,195)
  if(course)return course.escortRoof?.(m-z,top,span)??0
  const portal=s.escortPortal
  if(!Number.isFinite(portal?.height))return 0
  return Math.max(0,top-portal.height)*(1-M.smoothstep(portal.ahead+z,28,span))*
   (1-M.smoothstep(portal.behind-z,38,130))
 }
 return {at,point,local,width,shelter,drop}
}
export function groundAnchor(o,space,z){
 const a=o.roadAnchor=o.groundPoint??=new Vector3()
 space.local(a,o.position,z)
 return a
}
