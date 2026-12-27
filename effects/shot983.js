import {wave32} from './pose32.js'
import {rays26} from './pose26.js'
import {shot60} from './rays1060.js'
import {shoot} from './flare1052.js'
import * as T from 'three'
const S=(a,b,x)=>T.MathUtils.smoothstep(x,a,b)
// Flight of one short pulse. Leave the muzzle at fire time, not during wind-up.
export function shot983(fx,o,goal,age){
 if(o.actor.code===97021916)return wave32(fx,o,goal,age)
 if(o.perform983.spec.unit26)return rays26(fx,o,goal,age)
 if(o.actor.code===42810973)return
 if([30983281,87451661,291414,88643579].includes(o.actor.code))return shot60(fx,o,goal,age)
 if([61257789,77336644,91262474,25165047].includes(o.actor.code))return shoot(fx,o,goal,age)
 if(o.perform983.spec.majestic)return starFire(fx,o,goal,age)
 if(age<-.138||age>.105)return
 const p=o.muzzle(),dir=o.perform983.axis().transformDirection(o.matrixWorld)
 const r=o.scale.x,travel=S(-.12,0,age),len=p.distanceTo(goal)
 const q=p.clone().addScaledVector(dir,len*travel)
 const a=p.clone().lerp(q,S(-.042,.061,age))
 fx.glow(p,(o.perform983.spec.range ? .097 : .32)*r,1-S(-.062,.046,age))
 if(age<.002)for(const [radius,color]of [[.043,o.perform983.spec.color??0xff9434],[.018,0xfffbcb]])fx.ray(a,q,radius*r,color,.97)
}

// The clock is relative to the engine's impact. Only the attacker feeds the axis.
function starFire(fx,o,goal,age){
 if(age<-.57||age>.29)return
 const rig=o.perform983,k=o.actor.code,red=k===67030233,sky=k===40939228
 const r=o.scale.x,color=rig.spec.color,edge=red?0xffab30:sky?0x4f97ff:0xcba3ff
 const p=o.muzzle(),dir=goal.clone().sub(p).normalize()
 const charge=S(-.56,-.148,age)*(1-S(-.036,.102,age))
 const side=new T.Vector3(0,1,0).cross(dir).normalize(),up=dir.clone().cross(side)
 const at=(d,rad=0,ang=0)=>p.clone().addScaledVector(dir,d).addScaledVector(side,rad*Math.cos(ang)).addScaledVector(up,rad*Math.sin(ang))
 const len=p.distanceTo(goal),rose=k===73580471,feather=k===9012916,fairy=k===25862681,tool=k===2403771
 if(rose||feather||fairy||tool){
  const fade=S(-.54,-.21,age)*(1-S(.04,.28,age))
  const advance=S(-.162,0,age)
  if(fairy||feather){
   for(const sign of ['L','R']){
    const source=o.localToWorld(rig.point((fairy?'Palm.':'Wing.')+sign))
    const center=at(.045*r),bend=source.clone().lerp(center,.42).addScaledVector(up,r*.059)
    fx.glow(source,r*(fairy?.072:.043),fade,color)
    let prev=source
    for(let j=1;j<=7;j++){
     const t=j/7,v=source.clone().lerp(bend,t).lerp(bend.clone().lerp(center,t),t)
     fx.ray(prev,v,r*.007*fade,color,.73*fade);prev=v
    }
   }
  }
  if(tool){
   for(let i=0;i<4;i++){
    const t=(age*5+4+i*.25)%1,w=r*(.027+.084*t)
    fx.piece('ring',at(r*.024+advance*len*t),new T.Vector3(w,w,w),i%2?0xffffff:color,fade*(1-t),dir)
   }
  }else for(let i=0;i<(rose?28:14);i++){
   const t=(i*.38197+age*(rose?.94:1.65)+2)%1,angle=i*2.4+age*(fairy?4:10)
   const pt=at(advance*len*t-r*.037,r*(.067+.132*t+Math.max(0,age)*.96),angle)
   const tangent=side.clone().multiplyScalar(-Math.sin(angle)).addScaledVector(up,Math.cos(angle)).addScaledVector(dir,feather?3:.38).normalize()
   fx.piece('ice',pt,new T.Vector3(rose?.013:.006,.004,feather?.061:.027).multiplyScalar(r),i%3?color:rose?0xffabbc:0xffffff,fade*Math.sin(Math.PI*t),tangent)
  }
 }
 const core=tool?.033:rose?.043:feather?.044:fairy?.04:red?.068:sky?.046:.054
 if(age<.102){
  fx.glow(p,r*core*1.25*charge,charge,color)
  for(let i=0;i<10;i++){
   const t=(age*2.8+i*.413+4)%1,a=6.28*i*.382+age*(red?-4:6)
   const q=at(r*.08*(1-t),r*(1-t)*.17,a)
   fx.piece('ice',q,new T.Vector3(.006,.006,.016).multiplyScalar(r),color,charge*Math.sin(t*Math.PI),p.clone().sub(q).normalize())
  }
 }
 if(age<-.162)return
 const power=S(-.162,-.083,age)*(1-S(.013,.162,age))
 const lead=len*S(-.162,0,age),tail=len*S(.016,.15,age),a=at(tail),b=at(lead)
 if(power>0&&lead>tail){
  for(const [m,c,alpha]of [[1.35,color,.26],[.94,color,.73],[.56,0xfffdf0,.95]])fx.ray(a,b,r*core*m*power,c,alpha)
  for(let i=0;i<(sky?3:2);i++){
   let last=a
   for(let j=1;j<=9;j++){
    const t=j/9,angle=(sky?2.094:Math.PI)*i+age*14+t*(red?4:8)
    const point=at(tail+(lead-tail)*t,Math.sin(Math.PI*t)*core*r*(red?1.32:1.69),angle)
    fx.ray(last,point,r*(red?.012:.005)*power,edge,.81*power)
    last=point
   }
  }
  const w=core*r*(1.15+2.2*S(-.143,.133,age))
  fx.piece('ring',at(Math.min(lead,.13*r)),new T.Vector3(w,w,w),edge,power,dir)
 }
 if(age>=0){
  const t=age/.29,w=r*(.072+.19*t)
  fx.glow(goal,w*.81,1-t,color)
  fx.piece('ring',goal,new T.Vector3(w,w,w),color,1-t,dir)
 }
}
