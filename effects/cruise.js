import {MathUtils as M} from 'three'
// Local staging overrides. Keep authored span for the previous layout and entry data.
const sizes={
 57421866:.59,67441435:.66,23571046:.91,15310033:.84,9742784:1.09,
 13764881:1.05,34761841:1.1,40975574:1.13,5780210:1.17,62991792:1.12,
 77360173:1.02,89127526:1.09,98396890:1.13,80457744:1.23,97682931:1.18,
 24696097:21.8,44508094:14.4,70902743:12.5,73580471:12.8,
 40939228:11.9,99585850:12.3,54343893:5.9,66141736:7.6
}
export const measure=(actor,base)=>sizes[actor.baseModel??actor.code]??base
// Wing insertion height, lateral root, membrane length, stroke in radians.
const wings={
 16172067:[.68,.23,.35,.72],3294539:[.65,.24,.29,.72],36857073:[.68,.23,.28,.78],
 39765958:[.7,.21,.3,.78],40939228:[.68,.17,.32,.72],54343893:[.67,.21,.28,.81],
 62242678:[.7,.21,.29,.8],66141736:[.71,.19,.34,.82],80666118:[.68,.24,.3,.78],
 9753964:[.71,.19,.26,.72],99585850:[.7,.18,.36,.81],291414:[.65,.12,.42,.76],
 91262474:[.63,.15,.32,.78],97268402:[.68,.14,.24,.62],63184227:[.66,.14,.22,.66],
 52589809:[.69,.21,.23,.59],56838842:[.7,.19,.27,.65],64880894:[.67,.2,.3,.46],
 74892653:[.68,.23,.3,.4],77075360:[.68,.21,.31,.44],97792247:[.7,.21,.31,.42]
}
export function cruise(o,speed,dt,enabled,air){
 const wing=o.actor?.smooth&&(wings[o.actor.baseModel??o.actor.code]??(o.actor.wing63?[0,0,0,0]:null))
 const fast=M.smoothstep(speed,0,235)
 const lean=wing ? .18+fast*.51 : air ? .045+fast*.14 : .055+fast*.3
 o.drive=M.damp(o.drive??fast,fast,5,dt)
 o.glide=M.damp(o.glide??0,enabled?1-o.guard*.78:0,9,dt)
 o.beat=((o.beat??(o.userData.i*.71+o.userData.p*1.7))+dt*(o.actor.span>5?3.6:5.3)*(1+.39*o.drive))%(Math.PI*2)
 o.tilt=M.damp(o.tilt??0,enabled?(lean+(o.actor.pitch||0)*fast)*(1-o.guard*.74):0,6,dt)
 o.flap=wing
}
// Skin only the outboard region; lock weight to bind vertices, never the moving surface.
export function wind(o,data,track){
 if(!(o.glide>.001||o.tilt>.001))return
 const a=track.pos.array,w=o.flap
 const roll=Math.sin(o.beat),h=data.height
 if(w&&!data.wing63&&!track.feathers){
  const f=track.feathers=new Float32Array(a.length/3),frame=data.clips.idle[0]
  for(let i=0;i<a.length;i+=3){
   const x=Math.abs(frame[0]+frame[6][i]*frame[3]),y=(frame[1]+frame[6][i+1]*frame[4])/h
   f[i/3]=M.smoothstep(x,w[1]*.65,w[1]+.095)*M.smoothstep(y,w[0]-.25,w[0]-.025)
  }
 }
 const tilt=M.lerp(o.tilt,1.03,(o.duck58||0)*o.glide),cos=Math.cos(tilt),sin=Math.sin(tilt)
 const angle=w?w[3]*(1-.65*(o.foldMix58||0))*o.glide*(.86*roll+.14*Math.sin(o.beat*2)-.16):0
 const feathers=o.oldWing?track.feathers:track.boundWing??track.feathers
 const pivot=w?h*.49:data.smooth?0:h*.4
 let min=Infinity
 for(let i=0;i<a.length;i+=3){
  let x=a[i],y=a[i+1],z=a[i+2]
  if(w&&!data.wing63&&feathers[i/3]){
   const dx=Math.max(0,Math.abs(x)-w[1]),b=angle*feathers[i/3]
   const stroke=(dx+.28*w[2])*Math.sin(b)
   a[i]=x+Math.sign(x)*dx*(Math.cos(b)-1)
   y+=stroke*.56;z+=stroke*.88
  }
  const lean=(w||!data.smooth)?1:M.smoothstep(y/h,0,.65)
  a[i+1]=y+lean*((y-pivot)*(cos-1)-z*sin)
  a[i+2]=z+lean*((y-pivot)*sin+z*(cos-1))
  min=Math.min(min,a[i+1])
 }
 if(data.smooth){
  const lift=(w ? .03*(1-Math.cos(o.beat-.7))*o.glide:0)-min
  for(let i=1;i<a.length;i+=3)a[i]+=lift
 }
}
