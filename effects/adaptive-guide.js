// Build once per closed course. No frame history or input filtering.
const smooth=(a,b,v)=>{
 const t=Math.max(0,Math.min(1,(v-a)/(b-a)))
 return t*t*(3-2*t)
}
export function adaptiveGuide(path,read,width){
 const n=Math.round(path.length/2),step=path.length/n
 const raw=Array.from({length:n},(_,i)=>read(i*step))
 const wrap=i=>(i+n)%n
 // Difference of Gaussian kernels with zero second moment. A steady
 // bend keeps its radius, unlike a long moving average of coordinates.
 function filtered(sigma){
  const r=Math.ceil(5.8*sigma/step)
  const kernel=s=>{
   const a=Array.from({length:2*r+1},(_,i)=>Math.exp(-.5*((i-r)*step/s)**2))
   const sum=a.reduce((x,y)=>x+y)
   return a.map(v=>v/sum)
  }
  const a=kernel(sigma),b=kernel(sigma*Math.SQRT2),w=a.map((v,i)=>2*v-b[i])
  return raw.map((p,i)=>{
   let x=0,z=0
   for(let j=0;j<w.length;j++){
    const q=raw[wrap(i+j-r)]
    x+=q.x*w[j];z+=q.z*w[j]
   }
   return {x,z}
  })
 }
 const long=filtered(22),short=filtered(10)
 const limits=short.map((v,i)=>{
  const a=short[wrap(i-10)],b=short[wrap(i+10)]
  const x=v.x-a.x,z=v.z-a.z,u=b.x-v.x,h=b.z-v.z
  const bend=Math.abs(Math.atan2(x*h-z*u,x*u+z*h))
  const room=smooth(3.55,4.35,width(path,i*step))
  const tight=smooth(.14,.40,bend)
  const clearance=(.26+.74*room)*(1-.82*tight)
  const p=raw[i],q=long[i]
  const fit=(target,budget)=>Math.min(1,budget/Math.max(.001,Math.hypot(target.x-p.x,target.z-p.z)))
  return [fit(v,.47*clearance),Math.min(fit(q,.64*clearance),1-smooth(.12,.28,bend),.3+.7*room)]
 })
 // Anticipate a narrow section and ease back after it. The envelope
 // never exceeds either local displacement allowance.
 // If a pulled-back chase camera can reach a choke point, retain the
 // original guide there, including the tangent samples either side of it.
 const room=raw.map((_,i)=>smooth(3.85,4.3,width(path,i*step)))
 const guard=raw.map((_,i)=>{
  let g=1
  for(let j=-38;j<=30;j++){
   const fade=smooth(12,30,Math.abs(j+4))
   const safe=room[wrap(i+j)]
   g=Math.min(g,safe+(1-safe)*fade)
  }
  return g
 })
 const result=raw.map((p,i)=>{
  let near=1,far=1
  for(let j=-16;j<=16;j++){
   const t=smooth(0,16,Math.abs(j)),[s,l]=limits[wrap(i+j)]
   near=Math.min(near,s+(1-s)*t)
   far=Math.min(far,l+(1-l)*t)
  }
  const blend=k=>p[k]+near*(1-far)*(short[i][k]-p[k])+far*(long[i][k]-p[k])
  return {x:blend('x'),z:blend('z')}
 })
 return m=>{
  const f=((m%path.length)+path.length)%path.length/step,i=Math.floor(f),t=f-i
  const a=result[i%n],b=result[(i+1)%n]
  const p=read(m),g=guard[i%n]*(1-t)+guard[(i+1)%n]*t
  return {...p,x:p.x+g*(a.x+(b.x-a.x)*t-p.x),z:p.z+g*(a.z+(b.z-a.z)*t-p.z)}
 }
}
