import * as T from 'three'
const S=(a,b,x)=>T.MathUtils.smoothstep(x,a,b)
const V=(...v)=>new T.Vector3(...v)
export function effect60(o,point){
 const k=o.actor.code,fast=k===30983281,scar=k===87451661,will=k===291414
 if(!fast&&!scar&&!will&&k!==88643579)return
 const color=fast?0xffabea:scar?0xff4015:will?0xffdc55:0xb670ff
 const node=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({color,transparent:true,depthWrite:false,blending:T.AdditiveBlending}),32)
 o.children[0].add(node);node.frustumCulled=false;node.visible=false
 const mat=new T.Matrix4()
 let opacity=1,light=0
 return {fade(a){opacity=a;node.material.opacity=a*light},update(t,x,m,u,f,h){
  light=Math.max(m,u>=0?S(.21,.68,u)*(1-S(.73,1,u)):0,S(.17,.46,x)*(1-S(.58,.78,x)))
  node.visible=!o.clean983&&light>.01&&f<.1
  if(!node.visible)return
  node.material.opacity=opacity*light
  for(const z of [-1,1]){
   const n=z===1?'.L':'.R'
   const anchor=point(fast?'Foot'+n:scar?'Spur'+n:will?'Spur'+n:z>0?'Core':'Maw')
   for(let i=0;i<16;i++){
    const a=(i/16+t*1.48)%1,phase=i*2.4+t*4*z,rad=(fast?.016:will?.105:scar?.07:.19)*(fast||will?a:1-a)
    const q=anchor.clone().add(V(rad*Math.cos(phase),rad*Math.sin(phase)+(will?a*.18:0),fast?-.52*a:scar?.09*(1-a):will?0:.15*(1-a)))
    const r=(fast?.008:.012)*Math.sin(a*Math.PI)
    node.setMatrixAt(i+(z+1)*8,mat.makeScale(r,r*(will?2:1),fast?.059:r).setPosition(q))
   }
  }
  node.instanceMatrix.needsUpdate=true
 },dispose(){node.removeFromParent();node.geometry.dispose();node.material.dispose();node.dispose()}}
}
export function shot60(fx,o,goal,age){
 if(age<-.52||age>.27)return
 const k=o.actor.code,fast=k===30983281,scar=k===87451661,will=k===291414
 const p=o.muzzle(),d=goal.clone().sub(p).normalize(),side=V(0,1,0).cross(d).normalize(),up=d.clone().cross(side)
 const r=o.scale.x,w=r*(will?.024:fast?.052:scar?.065:.086),c=o.perform983.spec.color
 const head=S(-.14,0,age),tail=S(.01,.14,age),light=S(-.5,-.16,age)*(1-S(-.03,.09,age)),power=S(-.14,-.08,age)*(1-tail)
 const at=(a,x=0,y=0)=>p.clone().lerp(goal,a).addScaledVector(side,w*x).addScaledVector(up,w*y)
 fx.glow(p,w*light*1.52,light,c)
 if(scar){
  for(let j=-1;j<=1;j++){
   let prev
   for(let i=-4;i<=4;i++){
    const q=i/4,b=Math.max(0,head-.15*q*q),a=at(b,j*.99+q*.67,2.5*q).addScaledVector(d,w*(1-q*q)*light)
    if(prev)fx.ray(prev,a,w*(1.14-q*q)*.28,c,Math.max(light*.72,power))
    prev=a
   }
   if(power>0)fx.ray(at(Math.max(tail,head-.17),j*.44),at(head,j*.99),.135*w,0xffd291,power)
  }
 }else if(power>0){
  const start=at(fast?Math.max(tail,head-.47):tail),end=at(head)
  fx.ray(start,end,w*power,c,.84)
  fx.ray(start,end,w*power*.51,will?0xfff7aa:0xfbeaff,.98)
  for(let i=0;i<8;i++){
   const a=i/8,theta=a*12+age*14,R=fast?1+a*1.6:will?1.9:1.22
   const pt=end.clone().lerp(start,a)
   if(fast||!will&&i%2===0)fx.piece('ring',pt,V(1,1,1).multiplyScalar(w*R),c,power*.82,d)
   else fx.piece('ice',pt.addScaledVector(side,w*R*Math.sin(theta)).addScaledVector(up,w*R*Math.cos(theta)),V(.34,.38,1.86).multiplyScalar(w),will?0xffdf62:0xc080ff,power,d)
  }
 }
 if(age>=0)fx.glow(goal,w*2.6,1-age/.27,c)
}
