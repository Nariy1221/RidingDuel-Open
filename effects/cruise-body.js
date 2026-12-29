import {MathUtils as M,Vector3} from 'three'
import {bodyAnchor} from './body-anchor.js'

const point=new Vector3(),up=new Vector3()
// Reuse the bound torso vertices, never the instantaneous lowest wing or tail.
// Remove cyclic translation in model space only. The road grade, bank and
// the transition to the next station remain in the parent frame.
export function stabilizeCruise(o,dt,extent=null){
 if(!bodyAnchor(o,point,extent))return
 const y=o.worldToLocal(point).y*o.scale.y
 if(!Number.isFinite(y))return
 const datum=o.cruiseDatum??y
 o.cruiseDatum=M.damp(datum,y,.18,dt)
 const delta=y-o.cruiseDatum
 const residual=.105*Math.tanh(delta/.105)
 up.set(0,1,0).applyQuaternion(o.quaternion)
 o.position.addScaledVector(up,M.clamp(residual-delta,-2.5,2.5))
}

// Bind the neutral torso once per actor, before the cruise offset. The
// sample set is shared with body targeting, excluding wing and tail extremes.
export function fitFlight(o,line,space,speed,dt,stabilize=true){
 const fresh=!o.flightHull||o.flightHull.actor!==o.actor||o.flightHull.size!==line.size
 const extent=fresh?{axis:new Vector3(0,1,0).applyQuaternion(o.quaternion),low:Infinity,high:-Infinity}:null
 if(stabilize&&!o.perform983)stabilizeCruise(o,dt,extent)
 else if(fresh&&bodyAnchor(o,point,extent))o.worldToLocal(point)
 if(fresh){
  const sample=Number.isFinite(extent.high)
  const center=sample?point.y*o.scale.y:line.h*.5
  const half=sample?(extent.high-extent.low)*.5:line.h*.17
  // A small group of central vertices understates the shoulder outline.
  const radius=M.clamp(half+.5,1.35,3.15)
  o.flightHull={actor:o.actor,size:line.size,center,radius}
 }
 const {center,radius}=o.flightHull
 const base=line.column.lift+center
 // Use the assigned station, not a moving wing, to anticipate the roof.
 // Leave a clear lane above the riders even when a rig's origin is low.
 const drop=Math.min(Math.max(0,base-Math.max(3.9,radius+1.45)),
  space.drop(-line.station,base+radius+.75,speed/3.6))
 o.flightDrop=drop
 if(drop>0){
  o.position.y-=drop
  if(o.roadAnchor)o.roadAnchor.y-=drop
 }
}

// Only a local position owner can take the actor out of the escort frame.
// A pose cue may own the torso, but the ceiling still belongs to its station.
export function fitEscort(o,line,space,speed,dt,detached,posing){
 if(!line?.big||detached||o.pendingEntry||o.transfer||o.guard){
  o.cruiseDatum=null
  o.flightDrop=0
  return
 }
 if(posing)o.cruiseDatum=null
 fitFlight(o,line,space,speed,dt,!posing)
}
