// Extend the curve lookup, never clamp a rider to its edge. Limit work for
// multi-lap gaps. Wii uses its own path and samples the exact station.
export function roadSpan(state){
 const gap=state.fall?0:state.motion?.gap??0
 const back=Math.max(6,Math.min(180,Math.ceil((gap+32)/6)))
 const ahead=Math.min(180,Math.ceil((32-gap)/6))
 // Keep the same 60 classic sections and phase around the player. For
 // long gaps split off the farthest 30 tiles to support the other rider.
 const end=Math.max(0,gap)
 return {back,ahead,section(i,dist){
  const z=32-((i*6+360-dist%360)%360)
  if(z> -148)return z
  if(gap< -296)return z+180*Math.ceil((gap-32-z)/180)
  if(end<=180)return z+360<=end+32?z+360:z
  return z+180*Math.floor((end+32-z)/180)
 }}
}

// Apply the impulse in lane space. Clamping world X would pull a distant
// rider off a bend as soon as even a zero-strength hit is registered.
export function kickLane(pos,hit,curve){
 const x=pos.x-(curve?curve(pos.z):0)
 pos.z+=hit.dz
 pos.x=(curve?curve(pos.z):0)+Math.max(-7.1,Math.min(7.1,x+hit.dx))
}
