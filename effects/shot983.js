import * as T from 'three'
const S=(a,b,x)=>T.MathUtils.smoothstep(x,a,b)
// Flight of one short pulse. Leave the muzzle at fire time, not during wind-up.
export function shot983(fx,o,goal,age){
 if(age<-.138||age>.105)return
 const p=o.muzzle(),dir=o.perform983.axis().transformDirection(o.matrixWorld)
 const r=o.scale.x,travel=S(-.12,0,age),len=p.distanceTo(goal)
 const q=p.clone().addScaledVector(dir,len*travel)
 const a=p.clone().lerp(q,S(-.042,.061,age))
 fx.glow(p,(o.perform983.spec.range ? .097 : .32)*r,1-S(-.062,.046,age))
 if(age<.002)for(const [radius,color]of [[.043,o.perform983.spec.color??0xff9434],[.018,0xfffbcb]])fx.ray(a,q,radius*r,color,.97)
}
