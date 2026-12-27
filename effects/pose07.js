export const pose07={56838842:perform,74644400:perform,83445539:perform}
function perform(c){
 const {k,t,x,put:p,move:v,enter,turn,accel,speed,idle,guard:g,magic:m,fall:f,hurt:h,S,away,u}=c
 const rock=k===56838842,psi=k===74644400,bell=!rock&&!psi
 const w=(a,b,d,e)=>S(a,b,x)*(1-S(d,e,x)),load=w(.03,.31,.394,.57),hit=w(.416,rock?.612:.575,.63,.81),kick=w(.602,.7,.726,.96)
 const fold=1-S(.02,.49,enter),open=S(.18,.51,enter)*(1-S(.54,1,enter)),exit=away?S(0,.32,u):0
 const b=Math.sin(t*(rock?3:4.7)),run=speed*idle,lean=turn*idle,a=accel*idle,brace=g*(1-hit),phase=t*5
 const twist=(rock?-34:-25)*load+(rock?39:23)*hit-10*kick+14*h
 v[1]+=(bell?.029:.012)*b*idle+.067*open-.06*load-.041*brace-.07*fold-.09*f+.09*exit
 v[2]+=-.07*load+.036*hit-.04*kick-.06*h
 p('Root',11*run+6*a-10*h+16*f,-4*lean,-17*lean+15*f)
 p('Hips',5*load+3*hit,twist*.24,-6*load+5*hit)
 p('Spine',4*brace+8*fold+6*hit+2*b*idle-8*h-6*m,twist*.36,-4*load+9*h)
 p('Chest',-6*load+7*hit-8*kick-12*open+12*f+13*exit,twist*.4,4*hit)
 p('Neck',-7*run-5*hit+6*load+5*brace,-.46*twist,6*lean)
 p('Head',-4*a+10*h+17*f-6*m,-.31*twist)
 for(const side of [-1,1]){
  const R=side<0,s=R?'.R':'.L',step=Math.sin(phase+side*1.57)*idle,draw=fold+brace+exit
  if(!bell){
   p('Thigh'+s,-11*draw+12*run+step*7+side*(19*hit-14*load)-15*load-18*open-16*f,side*5,side*(6*run+8*load+6*m))
   p('Shin'+s,16*draw+14*run-8*step+25*load+(R?6:17)*hit+16*h+12*f)
   p('Foot'+s,-9*draw-14*load+7*a-8*step+9*f)
  }else p('Hem'+s,17*run+12*a-9*hit+11*kick+6*step,-8*lean,side*(11*open+8*m+7*h))
  if(rock){
   p('Wing'+s,9*step-20*run-27*hit+13*kick,side*(19*load+14*draw-12*open),side*(15*open+15*m-9*draw+6*b*idle)+10*lean)
   p('Fan'+s,12*Math.sin(phase-.7)*idle-16*kick,side*17*hit,side*(8*step+12*load-21*f))
  }
  if(!bell){
   const forward=R?(rock?79:84)*hit:-23*hit
   p('Arm'+s,12*run+6*step-forward+(R?28:-48)*load-34*draw-24*open-35*m+13*h+16*f,side*(R?-14:11)*hit,side*(11*idle+22*open+14*load+(R?-12:35)*hit+17*m+10*h))
   p('Forearm'+s,-13*idle-(R?61:34)*load-(R?5:36)*hit-48*draw-37*m-21*kick+8*f,side*7*m,-side*(7*load+14*m))
   p('Hand'+s,8*load-8*hit+13*kick-7*m,side*9*open)
  }else{
   p('Arm'+s,-14*idle-(R?42:16)*load-(R?54:36)*hit-17*draw-34*m+16*h+14*f,side*(10*load-22*hit),side*(13*idle+(R?8:45)*load+24*open-22*hit))
   p('Forearm'+s,-14*idle-21*load-21*draw-26*m+10*kick,side*14*m,-side*(13*hit+12*m))
   p('Hand'+s,10*load+17*hit-13*kick,side*5*m)
  }
 }
}
import * as T from 'three'
const V=(...a)=>new T.Vector3(...a)
export function resonate(name,m,mats,names,marks,x,S,magic){
 if(name!=='Hand.R'&&name!=='Hand.L')return
 const R=name==='Hand.R',push=S(.367,.567,x)*(1-S(.66,.886,x)),tap=S(.387,.522,x)*(1-S(.53,.674,x))
 const amount=R?push:tap
 if(!amount&&!magic)return
 const loc=(n,a=m)=>V().fromArray(marks.points[n].p).applyMatrix4(a)
 const grip=loc(R?'Grip.R':'Grip.L'),axis=loc(R?'Tip':'Orb').sub(grip)
 const dir=R?V(.18,.31,1):loc('Tine1',mats[names.indexOf('Hand.R')]).lerp(loc('Grip.R',mats[names.indexOf('Hand.R')]),.24).sub(grip)
 if(magic)dir.lerp(R?V(.46,.82,.37):V(-.49,.76,.23),magic)
 const rot=new T.Quaternion().setFromUnitVectors(axis.normalize(),dir.normalize())
 const mat=new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().slerp(rot,Math.max(amount,magic)))
 mat.setPosition(grip.clone().sub(grip.clone().applyMatrix4(mat)));m.premultiply(mat)
}
export function lights07(o,point){
 const k=o.actor.code,rock=k===56838842,bell=k===83445539,nodes=[]
 let alpha=1
 for(let i=0;i<3;i++){
  const m=new T.Mesh(new T.TorusGeometry(1,.047,6,42),new T.MeshBasicMaterial({color:i===1?0xfffaff:rock?0xff9641:bell?0xb967ff:0x1fe8eb,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
  nodes.push(m);o.add(m)
 }
 return {fade(a){alpha=a},update(t,x,magic,enter,fall,hurt,clip,u){
  const smooth=T.MathUtils.smoothstep
  nodes.forEach((m,i)=>{
   const arrival=enter<0?0:smooth(enter,.1,.43)*(1-smooth(enter,.54,1.1))
   const q=x-i*.023,power=Math.max(magic,arrival,smooth(q,.24,.52)*(1-smooth(q,.597,.738)))
   m.visible=!o.clean983&&power>.005&&alpha>0&&!fall&&!hurt
   if(!m.visible)return
   const dual=x===0&&i===1&&!bell
   const n=bell?i===1&&x<.52?'Orb':'Tip':(rock?'Fist':'Emit')+(dual?'.L':'.R')
   m.position.copy(point(n));m.position.z+=i*.017
   const wave=bell?Math.max(0,q-.52)*.75:0
   m.scale.setScalar((rock?.095:bell?.038:.066)*(.65+.23*i+.11*Math.sin(11*t+i))+wave)
   m.material.opacity=alpha*power*(i===1?.65:.48)
  })
 },dispose(){for(const m of nodes){m.removeFromParent();m.geometry.dispose();m.material.dispose()}}}
}
