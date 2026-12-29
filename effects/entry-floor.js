import {MathUtils as M} from 'three'

export const ENTRY_MARGIN=.07

// Matrix clips have dummy vertex frames. Sample only the vertical row of
// the same affine skinning equation as rig983, once on load, never per tick.
function* matrixDepths(actor,frames){
 const {j,w}=actor.rig983,rest=actor.clips.idle[0],stride=j[0].length
 const offsets=new Uint16Array(j.length*stride),weights=new Float32Array(offsets.length)
 const xyz=new Float32Array(j.length*3)
 for(let i=0;i<xyz.length;i++)xyz[i]=rest[i%3]+rest[3+i%3]*rest[6][i]
 for(let i=0;i<j.length;i++)for(let a=0;a<stride;a++){
  offsets[i*stride+a]=12*j[i][a]+4
  weights[i*stride+a]=w[i][a]
 }
 for(const row of frames){
  let low=Infinity
  for(let i=0,h=0;i<xyz.length;i+=3,h+=stride){
   let y=0
   for(let a=h;a<h+stride;a++){
    if(!weights[a])continue
    const k=offsets[a]
    y+=weights[a]*(xyz[i]*row[k]+xyz[i+1]*row[k+1]+xyz[i+2]*row[k+2]+row[k+3])
   }
   low=Math.min(low,y)
  }
  yield -low
 }
}

const profiles=new WeakMap()
// Capture the monotonic clock before movieClock installs its presentation time.
// Pausing or speeding up a replay must not change the CPU budget for loading.
const budgetNow=performance.now.bind(performance)
// Slice the matrix scan during asynchronous asset loading. Never block a
// render frame on an entire skinned entrance or read its dummy vertex clip.
export async function prepareEntry(actor,spec){
 const matrix=actor.rig983?.wii60?.enter
 if(!matrix||!actor.entry||!spec?.native||spec.ground||spec.fighter||profiles.has(matrix))return
 const depths=[]
 let start=budgetNow()
 for(const d of matrixDepths(actor,matrix)){
  depths.push(d)
  if(budgetNow()-start>3){
   if(globalThis.scheduler?.yield)await globalThis.scheduler.yield()
   else await new Promise(resolve=>setTimeout(resolve,0))
   start=budgetNow()
  }
 }
 profiles.set(matrix,profileFor(actor,depths))
}

function entryProfile(actor,spec){
 if(!actor.entry||spec?.ground||spec?.fighter||actor.rig983&&!spec?.native)return null
 const matrix=actor.rig983?.wii60?.enter,frames=matrix??actor.clips.enter
 if(!frames?.length)return null
 if(profiles.has(frames))return profiles.get(frames)
 // Baked meshes store their exact lower bound in the quantization origin.
 if(matrix)return null
 const profile=profileFor(actor,frames.map(f=>-f[1]))
 profiles.set(frames,profile)
 return profile
}

function profileFor(actor,depths){
 let shallow=Infinity,deep=0,rebound=0
 for(const d of depths){
  shallow=Math.min(shallow,d)
  deep=Math.max(deep,d)
  if(d>shallow)rebound=Math.max(rebound,d)
 }
 // Do not turn a whole-body traversal (over one standing height) into
 // a fixed pedestal. A one-way ascent also needs no extra clearance.
 return deep-shallow>actor.height||!rebound?null:{depths,rebound}
}

export function flightEntry(o,home,tail,planned){
 const profile=entryProfile(o.actor,o.perform983?.spec)
 if(!profile||profile.rebound*o.scale.y+ENTRY_MARGIN<=planned)return null
 const {depths,rebound}=profile
 // The initial approach may start far below the track. Only reserve the
 // return sweeps, then release after the last crossing of the home plane.
 let last=depths.length-1
 while(last>=0&&depths[last]*o.scale.y+ENTRY_MARGIN<=home)last--
 return {depth:rebound,release:(last+1)/30,end:depths.length/30+tail}
}

export function flightEntryHeight(plan,elapsed,scale,home){
 const peak=plan.depth*scale+ENTRY_MARGIN
 return M.lerp(peak,Math.min(peak,home),M.smoothstep(elapsed,plan.release,plan.end))
}

// The close-up can refit the model after formation placement. Keep the
// same envelope when scaled, including on the frame an effect interrupts it.
export function respectFlightFloor(event,scale=1){
 if(event.flightFloor==null)return
 const p=event.o.position
 p.y=Math.max(p.y,ENTRY_MARGIN+(event.flightFloor-ENTRY_MARGIN)*scale)
}
