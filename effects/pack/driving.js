import {drawRate,castFrame,castRelease} from '../../racing/beats.mjs'
import {Matrix4,Vector3,Quaternion,MathUtils} from 'three'

const smooth=MathUtils.smoothstep
const joint=()=>({p:new Vector3(),q:new Quaternion(),s:new Vector3()})
function mix(a,b,t){
 a.p.lerp(b.p,t);a.q.slerp(b.q,t);a.s.lerp(b.s,t)
}
function read(a,v){
 a.p.fromArray(v);a.q.fromArray(v,3).normalize();a.s.fromArray(v,7)
}
function sample(out,clip,time,loop){
 const f=loop?time%clip.length:Math.min(clip.length-1,time)
 const i=Math.floor(f),j=(i+1)%clip.length
 for(let k=0;k<out.length;k++){
  read(out[k],clip[i][k])
  if(f!==i){read(out.tmp,clip[j][k]);mix(out[k],out.tmp,f-i)}
 }
}

// Keep all blends parent-relative, including interrupted arm gestures.
// Skin matrices are only composed after blending, so limbs keep their length.
export function drivingRig(data,anim,recoilRig){
 const {parents,Start,Move,Stop,Left,Right,bind}=data
 if(parents.length!==anim[0].length||![Start,Move,Stop,Left,Right].every(c=>c?.length&&c.every(f=>f.length===parents.length)))return
 const rest=bind.map(m=>new Matrix4().set(...m.flat()))
 const inverse=rest.map(m=>m.clone().invert())
 const world=parents.map(()=>new Matrix4()),tmp=new Matrix4()
 const pose=()=>Object.assign(parents.map(joint),{tmp:joint()})
 const out=pose(),layer=pose(),from=pose(),last=pose()
 const mats=parents.map(()=>Array.from({length:3},()=>Array(4)))
 function blend(src,t){
  for(let i=0;i<parents.length;i++)mix(out[i],src[i],t)
 }
 function localize(skin){
  for(let i=0;i<parents.length;i++){
   const w=world[i],m=skin[i],parent=parents[i],{p,q,s}=layer[i]
   w.set(...m[0],...m[1],...m[2],0,0,0,1).multiply(rest[i])
   const local=parent<0?w:tmp.copy(world[parent]).invert().multiply(w)
   local.decompose(p,q,s);q.normalize()
  }
 }
 function skin(){
  for(let i=0;i<parents.length;i++){
   const {p,q,s}=out[i],w=world[i].compose(p,q,s)
   if(parents[i]>=0)w.premultiply(world[parents[i]])
   const e=tmp.multiplyMatrices(w,inverse[i]).elements
   for(let j=0;j<3;j++)for(let k=0;k<4;k++)mats[i][j][k]=e[j+4*k]
  }
  return mats
 }
 let phase=0,turn=0,brake=0,left=null,draw=null,cast=null,action=null,age=0,fade=1,hit=0
 let initialized=false
 const neck=data.neck,headReaction=joint()
 const result={pose:mats,frame:0,release:false}
 return (dt,speed,c,recoil)=>{
  if(c.stand){
   if(c.countdown==null){
    left=null;phase=turn=brake=hit=0;cast=draw=action=null;fade=1
   }else{
    // Network countdown is in 50 ms ticks. Interpolate the pose between ticks.
    const next=(left??c.countdown)-dt
    left=Math.abs(next-c.countdown)>.2?c.countdown:next
   }
  }else left=null
  phase+=dt*MathUtils.clamp(speed*.55,10,32)
  turn=MathUtils.damp(turn,c.stand?0:c.turn,11,dt)
  brake=MathUtils.damp(brake,c.stand||c.brake?1:0,12,dt)
  sample(out,Move,phase,true)
  if(brake>.001){sample(layer,Stop,phase,true);blend(layer,brake)}
  if(Math.abs(turn)>.001){
   sample(layer,turn<0?Left:Right,phase,true)
   blend(layer,Math.abs(turn)*(1-.52*brake))
  }
  if(left!=null&&left>0){
   const progress=MathUtils.clamp((3.4-left)/2.84,0,1)
   sample(layer,Start,progress*(Start.length-1),false)
   blend(layer,smooth(progress,0,.12)*smooth(left,.03,.56))
  }
  // The reaction solver uses both handlebar anchors. Keep the card hand
  // independent while it is away from the grip; the bike still takes the hit.
  hit=MathUtils.damp(hit,recoil?1:0,24,dt)
  if(hit>.001){localize(recoilRig(anim[0],recoil));blend(layer,hit)}
  if(hit>.001&&neck!=null)mix(headReaction,layer[neck],1)
  const newCast=c.cast&&c.cast!==cast,newDraw=c.draw!=null&&c.draw!==draw
  if(!c.stand&&(newCast||newDraw)){
   if(initialized)for(let i=0;i<parents.length;i++)mix(from[i],last[i],1)
   fade=initialized?0:1
   action=newCast?'cast':'draw';age=newCast?c.cast.age:0
  }else age+=dt
  if(c.draw!=null)draw=c.draw
  cast=c.cast
  const playing=action==='cast'
  const frame=playing?castFrame(age):Math.min(195,Math.round(age*drawRate))
  result.frame=action?frame:0
  result.release=playing&&age>=castRelease
  if(action){
   localize(anim[frame])
   if(hit>.001&&neck!=null)mix(layer[neck],headReaction,hit)
   blend(layer,1-smooth(frame,173,195))
   if(frame>=195)action=null
  }
  if(fade<1){fade=Math.min(1,fade+dt/.145);blend(from,1-smooth(fade,0,1))}
  initialized=true
  for(let i=0;i<parents.length;i++)mix(last[i],out[i],1)
  skin()
  return result
 }
}
