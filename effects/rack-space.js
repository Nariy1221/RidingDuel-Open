import {MathUtils as M} from 'three'

const pitch=.97
const columns=[0,-1,1,-2,2]
export const rackColumn=i=>columns[i-5]*pitch

// Reserve both five-slot racks, including empty spaces. Setting, revealing
// and removing a card must never move any existing hinge. Each bike keeps
// its own height and station. The shared offset is purely lateral.
export function rackOffsets(out,a,b){
 const dx=b.x-a.x,gap=b.z-a.z,d=Math.abs(dx),z=Math.abs(gap)
 const dir=Math.sign(dx)
 // The centre is .82 m farther back. A 1.43*.86 m card swings a
 // little beyond vertical, so keep both rows apart for the whole sweep.
 const spread=Math.max(0,5*pitch-d)*.5*(1-M.smoothstep(z,2.3,3.95))
 // During a pass the leading rack also sweeps past the trailing bike.
 // Fade out before the riders can exchange lateral order in single file.
 const shoulder=Math.max(0,2.5*pitch+1-d)*M.smoothstep(z,1,2)*
  (1-M.smoothstep(z,6.8,8.5))*M.smoothstep(d,0,1.85)
 out[0]=-dir*(gap>0?Math.max(spread,shoulder):spread)
 out[1]= dir*(gap<0?Math.max(spread,shoulder):spread)
 return out
}
