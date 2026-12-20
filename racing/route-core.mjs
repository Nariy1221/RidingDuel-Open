const TWO_PI=Math.PI*2

function wrapAngle(a){
 while(a>Math.PI)a-=TWO_PI
 while(a<-Math.PI)a+=TWO_PI
 return a
}

function dist2(a,b){return Math.hypot(b[0]-a[0],b[1]-a[1])}

// Round sharp polygon corners with quadratic Bezier fillets so Nazca geoglyph
// contours stay recognizable while remaining smooth and drivable at high speed.
function filletClosedPolygon(points,cornerRadius=26,arcSteps=6){
 const n=points.length
 if(n<3)throw new Error('闭合路线至少需要 3 个控制点')
 const out=[]
 for(let i=0;i<n;i++){
  const prev=points[(i-1+n)%n]
  const curr=points[i]
  const next=points[(i+1)%n]
  const d1=dist2(prev,curr),d2=dist2(curr,next)
  if(d1<1e-4||d2<1e-4){out.push([curr[0],curr[1]]);continue}
  const trim=Math.min(cornerRadius,d1*0.42,d2*0.42)
  const pA=[curr[0]+(prev[0]-curr[0])*(trim/d1),curr[1]+(prev[1]-curr[1])*(trim/d1)]
  const pB=[curr[0]+(next[0]-curr[0])*(trim/d2),curr[1]+(next[1]-curr[1])*(trim/d2)]
  for(let k=0;k<=arcSteps;k++){
   const t=k/arcSteps,mt=1-t
   const x=mt*mt*pA[0]+2*mt*t*curr[0]+t*t*pB[0]
   const z=mt*mt*pA[1]+2*mt*t*curr[1]+t*t*pB[1]
   if(!out.length||dist2(out[out.length-1],[x,z])>1e-3)out.push([x,z])
  }
 }
 return out
}

function polylineLength(pts){
 let total=0
 for(let i=0;i<pts.length;i++)total+=dist2(pts[i],pts[(i+1)%pts.length])
 return total
}

function resampleClosed(pts,count){
 const n=pts.length
 const cum=[0]
 for(let i=0;i<n;i++)cum.push(cum[i]+dist2(pts[i],pts[(i+1)%n]))
 const total=cum[n]
 const out=[]
 let seg=0
 for(let i=0;i<count;i++){
  const target=(i/count)*total
  while(seg<n-1&&cum[seg+1]<target)seg++
  const segLen=cum[seg+1]-cum[seg]
  const t=segLen>1e-6?(target-cum[seg])/segLen:0
  const a=pts[seg],b=pts[(seg+1)%n]
  out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t])
 }
 return out
}


export function buildClosedRoute(spec,catalog){
 if(!spec||!Array.isArray(spec.points)||spec.points.length<3){
  throw new Error('路线数据无效：需要至少 3 个 [x, z] 坐标点')
 }
 const rawPts=spec.points.map(p=>{
  if(!Array.isArray(p)||p.length<2||!Number.isFinite(+p[0])||!Number.isFinite(+p[1])){
   throw new Error('路线坐标点必须为有限数字数组 [x, z]')
  }
  return [+p[0],+p[1]]
 })
 const rawLen=polylineLength(rawPts)
 if(rawLen<1e-3)throw new Error('路线总长度不能为 0')

 const step=spec.step??6
 const targetLength=Math.max(step*40,Math.round((spec.targetLength??2400)/step)*step)
 const scale=targetLength/rawLen
 const scaled=rawPts.map(([x,z])=>[x*scale,z*scale])
 const rounded=filletClosedPolygon(scaled,spec.cornerRadius??28,6)
 const sampleCount=Math.round(targetLength/step)
 const pts=resampleClosed(rounded,sampleCount)
 if(spec.reverse)pts.push(...pts.splice(1).reverse())
 return finishRoad(spec,pts,step,catalog)
}

export function finishRoad(spec,pts,step,catalog){
 const DEFAULT_ZONES=catalog.zones
 const sampleCount=pts.length
 const length=sampleCount*step

 // Compute centroid and normalized minimap bounds
 let cx=0,cz=0,minX=Infinity,maxX=-Infinity,minZ=Infinity,maxZ=-Infinity
 for(const [x,z] of pts){
  cx+=x;cz+=z
  if(x<minX)minX=x;if(x>maxX)maxX=x
  if(z<minZ)minZ=z;if(z>maxZ)maxZ=z
 }
 cx/=sampleCount;cz/=sampleCount
 const span=Math.max(maxX-minX,maxZ-minZ,1)
 const padX=(span-(maxX-minX))*0.5,padZ=(span-(maxZ-minZ))*0.5

 // Compute heading and smoothed signed curvature at each sample
 const headings=new Float32Array(sampleCount)
 for(let i=0;i<sampleCount;i++){
  const prev=pts[(i-1+sampleCount)%sampleCount]
  const next=pts[(i+1)%sampleCount]
  headings[i]=Math.atan2(next[0]-prev[0],next[1]-prev[1])
 }
 const rawCurv=new Float32Array(sampleCount)
 for(let i=0;i<sampleCount;i++){
  const hPrev=headings[(i-1+sampleCount)%sampleCount]
  const hNext=headings[(i+1)%sampleCount]
  rawCurv[i]=wrapAngle(hNext-hPrev)/(2*step)
 }
 // Smooth curvature with a wide triangular kernel so Plan B visual bend stays
 // dead-straight on long straights and sweeps cleanly through large-scale turns.
 const curvatures=new Float32Array(sampleCount)
 const bends=new Float32Array(sampleCount)
 const win=Math.min(18,Math.max(10,Math.round(sampleCount*0.01)))
 // Normalize visual bend gain for larger realistic track scales (~8-12 km)
 const gain=0.16*Math.max(1,length/2800)
 for(let i=0;i<sampleCount;i++){
  let acc=0,wsum=0
  for(let k=-win;k<=win;k++){
   const w=win+1-Math.abs(k)
   acc+=rawCurv[(i+k+sampleCount)%sampleCount]*w
   wsum+=w
  }
  const c=acc/wsum
  curvatures[i]=c
  // Visual quadratic bend coefficient for road.js curve(z) = bend * z * z
  bends[i]=Math.max(-0.0023,Math.min(0.0023,c*gain))
 }

 const zones=(Array.isArray(spec.zones)&&spec.zones.length?spec.zones:DEFAULT_ZONES).map(z=>({
  from:Number(z.from)||0,
  to:Number(z.to)||1,
  id:String(z.id||DEFAULT_ZONES[0].id),
  label:String(z.label||z.id||'区域')
 }))

 // Subsample minimap polyline (~240 points) so detailed Nazca feathers & limbs stay crisp
 const mapSteps=Math.min(sampleCount,240)
 const minimap=[]
 for(let i=0;i<mapSteps;i++){
  const idx=Math.floor((i/mapSteps)*sampleCount)
  const [x,z]=pts[idx]
  minimap.push([(x-minX+padX)/span,(z-minZ+padZ)/span])
 }

 return {
  ...(spec.scene?{scene:spec.scene}:{}),
  id:String(spec.id||'custom'),
  name:String(spec.name||catalog.name),
  theme:String(spec.theme||catalog.defaultTheme),
  accent:spec.accent??0xb44cff,
  coreColor:spec.coreColor??0xff2e74,
  totem:String(spec.totem||catalog.totems[0]),
  length,
  step,
  sampleCount,
  points:pts,
  headings,
  curvatures,
  bends,
  centroid:[cx,cz],
  bounds:{minX,maxX,minZ,maxZ,span,padX,padZ},
  minimap,
  zones
 }
}

export function zoneAt(route,meters){
 const s=((meters%route.length)+route.length)%route.length
 const u=s/route.length
 for(const z of route.zones){
  if(u>=z.from&&u<z.to)return z
 }
 return route.zones[route.zones.length-1]
}

export function sampleCurvature(route,meters){
 const L=route.length
 const s=((meters%L)+L)%L
 const f=(s/L)*route.sampleCount
 const i0=Math.floor(f)%route.sampleCount
 const i1=(i0+1)%route.sampleCount
 const t=f-Math.floor(f)
 return route.curvatures[i0]+(route.curvatures[i1]-route.curvatures[i0])*t
}

// Build a look-ahead piecewise integrated curve profile from z = +back to z = -ahead.
// Unlike a single global bend*z^2 parabola, curves stay fixed in world space as they
// approach the rider and never whip sideways like a rubber hose.
export function integrateLookahead(route,dist,firstBend=230,step=6,backSteps=6,aheadSteps=94,visScale=1){
 // Curvature is per route meter. Lateral displacement stays in render units.
 const meterStep=step/visScale
 const total=backSteps+aheadSteps+1
 const xs=new Float32Array(total)
 const yaws=new Float32Array(total)
 const cScale=1.05
 const maxYaw=0.92
 const clampBend=v=>Math.max(-0.0042,Math.min(0.0042,v))
 const ramp=m=>{
  if(m<=45)return 0
  if(m>=firstBend)return 1
  const u=(m-45)/(firstBend-45)
  return u*u*(3-2*u)
 }

 // Center node (z = 0, s = dist) is at x = 0, yaw = 0
 xs[backSteps]=0;yaws[backSteps]=0

 // Integrate forward into -Z (increasing world meters dist + d)
 let x=0,yaw=0
 for(let k=1;k<=aheadSteps;k++){
  const midMeters=dist+(k-0.5)*meterStep
  const kVis=clampBend(sampleCurvature(route,midMeters)*cScale)*ramp(midMeters)
  const nextYaw=Math.max(-maxYaw,Math.min(maxYaw,yaw+kVis*meterStep))
  const midYaw=(yaw+nextYaw)*0.5
  x+=Math.sin(midYaw)*step
  yaw=nextYaw
  xs[backSteps+k]=x
  yaws[backSteps+k]=yaw
 }

 // Integrate backward into +Z (decreasing world meters dist - d)
 x=0;yaw=0
 for(let k=1;k<=backSteps;k++){
  const midMeters=dist-(k-0.5)*meterStep
  const kVis=clampBend(sampleCurvature(route,midMeters)*cScale)*ramp(midMeters)
  const nextYaw=Math.max(-maxYaw,Math.min(maxYaw,yaw-kVis*meterStep))
  const midYaw=(yaw+nextYaw)*0.5
  x-=Math.sin(midYaw)*step
  yaw=nextYaw
  xs[backSteps-k]=x
  yaws[backSteps-k]=yaw
 }

 function at(z){
  // z = 0 -> idx = backSteps; z = -step -> backSteps + 1; z = +step -> backSteps - 1
  const f=backSteps-z/step
  const clamped=Math.max(0,Math.min(total-1.0001,f))
  const i0=Math.floor(clamped)
  const t=clamped-i0
  return [
   xs[i0]+(xs[i0+1]-xs[i0])*t,
   yaws[i0]+(yaws[i0+1]-yaws[i0])*t
  ]
 }

 const localCurv=clampBend(sampleCurvature(route,dist)*cScale)*ramp(dist)
 return {
  xAt(z){return at(z)[0]},
  yawAt(z){return at(z)[1]},
  // Equivalent lean cue for motorcycle banking at z = 0
  leanBend:Math.max(-0.0024,Math.min(0.0024,localCurv*0.55))
 }
}

export function sampleRoute(route,meters){
 const L=route.length
 const s=((meters%L)+L)%L
 const lap=Math.floor(Math.max(0,meters)/L)+1
 const f=(s/L)*route.sampleCount
 const i0=Math.floor(f)%route.sampleCount
 const i1=(i0+1)%route.sampleCount
 const t=f-Math.floor(f)

 const p0=route.points[i0],p1=route.points[i1]
 const x=p0[0]+(p1[0]-p0[0])*t
 const z=p0[1]+(p1[1]-p0[1])*t
 const h0=route.headings[i0],h1=route.headings[i1]
 const heading=wrapAngle(h0+wrapAngle(h1-h0)*t)
 const bend=route.bends[i0]+(route.bends[i1]-route.bends[i0])*t
 const curvature=route.curvatures[i0]+(route.curvatures[i1]-route.curvatures[i0])*t

 // Bearing from current forward heading to the totem's geometric center
 const toCenter=Math.atan2(route.centroid[0]-x,route.centroid[1]-z)
 const centerBearing=wrapAngle(toCenter-heading)
 const centerDist=Math.hypot(route.centroid[0]-x,route.centroid[1]-z)
 const b=route.bounds
 const mapX=(x-b.minX+b.padX)/b.span
 const mapZ=(z-b.minZ+b.padZ)/b.span

 return {
  s,
  u:s/L,
  lap,
  x,
  z,
  mapX,
  mapZ,
  heading,
  curvature,
  bend,
  centerBearing,
  centerDist,
  zone:zoneAt(route,s)
 }
}

// Stable map-space origin and a unit facing vector. A rider can cross the
// angle seam without asking a later animation to interpolate from +pi to -pi.
export function centerTarget(route,meters,lateral=0){
 const p=sampleRoute(route,meters)
 const [x,z]=route.centroid
 const dx=p.x+Math.cos(p.heading)*lateral-x
 const dz=p.z-Math.sin(p.heading)*lateral-z
 const distance=Math.hypot(dx,dz)
 return {x,z,radius:100,distance,forwardX:dx/(distance||1),forwardZ:dz/(distance||1)}
}
