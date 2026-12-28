// World units on the track. Studio coordinates use half the screen height.
export const MIN_RADIUS=2.4
export const MIN_STUDIO_RADIUS=.78
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v))

// All stations are symmetric about the same landing point, including N=1.
export function ringTrain(center,count,radius){
 const step=Math.min(8/Math.max(1,count-1),radius*1.14)
 return Array.from({length:count},(_,i)=>center+(i-(count-1)/2)*step)
}

export function formationPlan(sizes){
 const gaps=sizes.length-1
 const width=Math.max(.001,...sizes.map(s=>s.width))
 const height=Math.max(.001,...sizes.map(s=>s.height))
 const reach=Math.max(width,height)
 const offsets=sizes.map(({width:w,height:h},i)=>{
  const rank=i-gaps/2
  const clearance=clamp((.74-Math.max(w,h)/reach)/.56,0,1)
  return {
   along:rank*Math.min(.62,1.08/Math.max(gaps,1))+Math.sign(rank)*.12*clearance,
   cross:((i%2?1:-1)+sizes.length%2/sizes.length)*(.105+.23*clearance)
  }
 })
 const span=Math.min(.62*gaps,1.08)
 const factor=Math.min((3.12-span)/width,1.38/height,1.42/MIN_RADIUS)
 const radius=clamp(Math.max(...sizes.map((s,i)=>s.height*factor*.5+Math.abs(offsets[i].cross)))+.15,MIN_STUDIO_RADIUS,.89)
 return {factor,radius,offsets}
}
