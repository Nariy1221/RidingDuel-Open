import * as T from 'three'

const right=new T.Vector3(),forward=new T.Vector3(),side=new T.Vector3()
const delta=new T.Vector3(),up=new T.Vector3(0,1,0),turn=new T.Quaternion()
// Constrain the rail origin once per station, before both placement and
// camera composition. Keep the filtered orientation, grade and lookahead.
const origin=new T.Vector3(),axis=new T.Vector3(),tangent=new T.Vector3()
export function railMargin(width,sweep=0){
 return Math.min(width*.24,Math.max(0,width-2.95-sweep))
}
export function safeFrame(road,rig,width){
 axis.setFromMatrixColumn(road,0)
 tangent.setFromMatrixColumn(road,2)
 origin.setFromMatrixPosition(rig).sub(delta.setFromMatrixPosition(road))
 const drift=origin.dot(axis)
 // Reserve the inner shoulder for steering and the swept bike footprint.
 // A large disagreement in tangents costs additional clearance at the axles.
 const sweep=1.6*Math.abs(tangent.dot(side.setFromMatrixColumn(rig,0)))
 const limit=railMargin(width,sweep)
 const shift=T.MathUtils.clamp(drift,-limit,limit)
 rig.setPosition(origin.setFromMatrixPosition(rig).addScaledVector(axis,shift-drift))
 return rig
}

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
 // The common centre is not an individual steering correction. Fade it
 // over a wide shoulder so nearby lanes stay ordered, even at full lock.
 const centre=origin.setFromMatrixPosition(rig).sub(side.setFromMatrixPosition(road)).dot(right)
 delta.addScaledVector(right,-centre)
 const margin=T.MathUtils.smoothstep(max-Math.abs(x),0,max*.52)
 // Soft radial limit with near-unit response for small displacements.
 delta.multiplyScalar(margin/(1+(delta.length()/.35)**4)**.25)
 let lateral=x+centre*margin+delta.dot(right)
 // Compute a common contact interval from the two uncorrected lanes.
 // Only tighten it when the bikes are abreast; never move the camera rail.
 if(b.chasePeer!=null){
  const other=T.MathUtils.clamp(b.chasePeer/6.7,-1,1)*max
  const dx=x-other
  if(dx){
   const half=Math.min(.925,Math.abs(dx)*3.35/max)
   const mid=(x+other)*.5
   const fade=T.MathUtils.smoothstep(max-Math.max(Math.abs(x),Math.abs(other)),0,max*.52)
   const split=T.MathUtils.clamp(mid+centre*fade,-max+half,max-half)
   const bound=dx>0?Math.max(lateral,split+half):Math.min(lateral,split-half)
   lateral=T.MathUtils.lerp(lateral,bound,b.chaseContact)
  }
 }
 b.chaseX=lateral-centre
 b.chaseYaw=T.MathUtils.clamp(yaw,-.12,.12)
 return {x:T.MathUtils.clamp(lateral,-max,max),z:-delta.dot(forward)}
}

// Ground escorts follow the same visual centre as the bikes at their own
// station. Resolve the lateral coordinate on the real banked road plane.
export function escortLane(road,rig,x,width,half){
 if(!rig)return x
 right.setFromMatrixColumn(road,0)
 const centre=origin.setFromMatrixPosition(rig).sub(delta.setFromMatrixPosition(road)).dot(right)
 const bound=Math.max(Math.abs(x),width-half)
 return T.MathUtils.clamp(x+centre,-bound,bound)
}

// Intersect the lane's native normal with the smooth plane at this station.
// Use the plane offset only: the actor's animated height stays additive.
// Working in the common frame cancels the rider's own pitch on short grades.
export function escortHeight(road,rig,x,height,ceiling){
 const reserve=height-.025
 if(!rig||reserve<=0)return height
 const normal=side.setFromMatrixColumn(rig,1)
 const alignment=normal.dot(tangent.setFromMatrixColumn(road,1))
 if(alignment<.8)return height
 delta.setFromMatrixPosition(rig).sub(origin.setFromMatrixPosition(road))
 delta.addScaledVector(right.setFromMatrixColumn(road,0),-x)
 const offset=delta.dot(normal)/alignment
 // Keep contact poses pinned. Limit upward float to 6 cm and never
 // spend the roof margin or consume the last 25 mm of ground clearance.
 const budget=Math.min(reserve,offset>0?Math.min(.06,ceiling-height):.11)
 if(!(budget>0))return height
 return height+offset/Math.pow(1+(offset/budget)**8,1/8)
}

// Formation uses road-local world positions for the board. Only the
// camera needs the same midpoint expressed before the rail transform.
export function chaseMid(state,me,foe){
 if(me.chaseX==null||foe.chaseX==null)return state.mid
 const mix=state.seat==null?0:T.MathUtils.smoothstep(Math.abs(foe.position.z),4,12)
 return T.MathUtils.lerp((me.chaseX+foe.chaseX)*.5,me.chaseX,mix)
}
