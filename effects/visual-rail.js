import * as T from 'three'

const right=new T.Vector3(),forward=new T.Vector3(),side=new T.Vector3()
const delta=new T.Vector3(),up=new T.Vector3(0,1,0),turn=new T.Quaternion()
// Road and chase samples at the same station in world metres.
// Keep the contact plane, input lean, recoil and lateral lane coordinate.
export function visualLane(b,max,road,rig){
 right.setFromMatrixColumn(road,0)
 forward.setFromMatrixColumn(road,2).negate()
 side.setFromMatrixColumn(rig,2).negate().cross(up).normalize()
 const yaw=Math.atan2(forward.dot(side),right.dot(side))
 b.quaternion.premultiply(turn.setFromAxisAngle(up,T.MathUtils.clamp(yaw,-.12,.12)))
 // Match the smooth lane in both horizontal axes. Solve height on the
 // native contact plane so elevation smoothing cannot lift the wheels.
 const x=b.roadX
 delta.setFromMatrixPosition(rig).addScaledVector(side,x)
 delta.sub(side.setFromMatrixPosition(road)).addScaledVector(right,-x)
 const normal=side.setFromMatrixColumn(road,1)
 delta.y=-(delta.x*normal.x+delta.z*normal.z)/normal.y
 const margin=T.MathUtils.smoothstep(max-Math.abs(x),0,.85)
 // Soft radial limit with near-unit response for small displacements.
 delta.multiplyScalar(margin/(1+(delta.length()/.35)**4)**.25)
 return {x:x+delta.dot(right),z:-delta.dot(forward)}
}
