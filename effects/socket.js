import {Vector3} from 'three'

// A socket is sampled after animation, in world coordinates. Supports both skinned and baked tracks.
export function socket(points){
 const tmp=new Vector3()
 return (out=new Vector3())=>{
  out.setScalar(0)
  for(const {mesh,id,weight} of points){
   mesh.getVertexPosition(id,tmp)
   out.addScaledVector(mesh.localToWorld(tmp),weight)
  }
  return out
 }
}
