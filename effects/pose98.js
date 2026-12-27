import * as T from 'three'
export const pose98={}
const V=(...p)=>new T.Vector3(...p)
function turnPart(m,p,axis,desired,amount){
 if(amount<=0)return
 const q=new T.Quaternion().setFromUnitVectors(axis.normalize(),desired.normalize())
 const pivot=p.clone().applyMatrix4(m),r=new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().slerp(q,amount))
 r.setPosition(pivot.clone().applyMatrix4(r).negate().add(pivot))
 m.premultiply(r)
}
export function align98(k,n,m,p,x,S,marks,magic,enter){
 const pos=key=>V().fromArray(marks.points[key].p)
 const w=(i,j,l,r)=>S(i,j,x)*(1-S(l,r,x))
 if(k===36857073&&n==='Forearm.L'){
  const axis=pos('Tip').sub(pos('Base')).transformDirection(m)
  const swipe=S(.49,.702,x)
  turnPart(m,p,axis,V(.62-.84*swipe,.84-1.37*swipe,1),w(.31,.57,.70,.87))
 }
 if((k===67809530||k===19299793)&&n==='Forearm.R'){
  const lead=k===67809530?'Palm.R':'Fist.R',q=k===67809530?.633:.584
  turnPart(m,p,pos(lead).sub(p).transformDirection(m),V(.07,-.16,1),w(q-.192,q-.019,q+.05,q+.21))
 }
 if(k===3294539&&(n==='Hand.R'||n==='Hand.L')){
  const right=n.endsWith('R'),side=right?'.R':'.L'
  const axis=pos('Tip'+side).sub(pos('Grip'+side)).transformDirection(m)
  const q=S(.48,.724,x)
  turnPart(m,p,axis,right?V(.73*q-.39,.68-1.16*q,1):V(.63-q*.28,-.38+1.18*q,.72),right?w(.34,.58,.69,.88):w(.17,.385,.65,.86))
 }
}
function glide(c,hit,side,rate,weight){
 const {put:p,move:v,t,x,turn,accel,speed,idle,clip,enter,guard:g,magic:m,fall:f,hurt:h,S}=c
 const w=(a,b,d,e)=>S(a,b,x)*(1-S(d,e,x))
 const wind=w(.04,.27,hit-.25,hit-.035),load=w(.14,hit-.186,hit-.151,hit+.017)
 const strike=w(hit-.164,hit-.002,hit+.04,hit+.213),brake=w(hit-.025,hit+.083,hit+.147,.963)
 const recover=w(hit+.09,.825,.868,.997)
 const phase=t*rate+.61*side,d=speed*idle,l=turn*idle,a=accel*idle,b=Math.sin(phase*.75)*idle
 const keep=1-S(.04,.39,enter),burst=S(.12,.48,enter)*(1-S(.56,.99,enter)),plant=S(.38,.69,enter)*(1-S(.68,1,enter))
 const flap=(1-.7*speed)*idle,beat=Math.sin(phase)*flap,guard=g*(1-strike)
 const twist=side*(32*load-31*strike-19*brake)
 v[0]=.06*l+side*.043*(load-brake)-side*.042*h
 v[1]=.013*b+.036*beat-.062*load+.102*strike+.083*brake-.044*recover-.048*guard+.105*burst-.1*plant+.066*m-.14*f
 v[2]=.12*strike-.065*wind-.11*h-.05*recover
 p('Root',weight*(14*d+7*a+8*strike-6*brake+10*keep-14*h+17*f),6*l,-19*l+side*(6*load-7*strike)+17*h+24*f)
 p('Hips',6*wind+6*plant+6*brake,twist*.35-8*l,side*5*wind)
 p('Spine',3*b+7*load+4*strike-8*m+7*guard+11*keep-5*burst-9*h,twist*.34-4*l,side*7*load)
 p('Chest',-9*load-7*burst+7*strike-6*m+13*f+6*brake,twist*.31-8*h,side*(9*brake+7*h))
 p('Neck',-10*d-6*a+5*wind-7*strike+12*guard-7*m+9*h,-.47*twist+7*l,-5*load)
 p('Head',-4*d-7*strike+4*b-5*burst+13*f,-.48*twist+5*l,-9*h+7*brake)
 p('Jaw',11*burst+14*strike+9*h+6*m)
 for(const z of [-1,1]){
  const n=z===1?'.L':'.R',lead=z===side?1:0
  const step=lead*load+(1-lead)*strike
  p('Pad'+n,5*wind+7*h,0,z*(12*burst+7*m))
  p('Wing'+n,13*d+12*a-12*load+6*brake+9*keep-16*m+7*h,
   z*(8*d+6*a-11*burst+16*strike-13*brake-7*load+8*f)+6*l,
   z*(11*beat-31*keep+17*burst+9*load-14*strike+15*brake-12*guard-16*f-7*h)+6*l)
  p('Fan'+n,8*Math.sin(phase-.85)*flap+6*d-7*recover+11*strike,
   z*(12*d+10*keep-14*plant+11*brake),
   z*(12*Math.sin(phase-.88)*flap+8*a+12*burst-9*wind+13*m-11*f))
  p('Thigh'+n,14*d-11*a-24*step+13*strike-18*keep-21*plant-16*guard+8*m+5*z*l-17*f,
   z*(8*wind+5*brake),z*(6+6*burst+4*load-5*guard))
  p('Shin'+n,6+18*d+11*a+11*step+19*keep+15*plant+14*guard+16*f-6*h)
  p('Foot'+n,-5-11*step+8*d+12*brake-9*plant+z*4*l)
 }
 for(let i=0;i<5;i++){
  const lag=i*.029,drag=Math.sin(phase*.74-i*.77)
  p('Tail'+i,(i<2?12:3)*d+5*drag*idle+6*S(.21+lag,.43+lag,x)*(1-S(.62+lag,.77+lag,x))+8*burst-6*keep+5*h,
   8*l+6*drag*idle+side*(8*w(.12+lag,.31+lag,.414+lag,.558+lag)-11*w(.40+lag,.564+lag,.626+lag,.852+lag)),
   3*l+4*drag*idle-6*f)
 }
 return {p,v,t,x,S,w,d,l,a,b,h,m,f,wind,load,strike,brake,recover,guard,burst,keep,plant}
}
pose98[36857073]=c=>{
 const {p,v,x,w,d,l,a,b,h,m,f,wind,load,strike,brake,recover,guard,burst,keep,plant}=glide(c,.618,1,3.81,.82)
 const chop=w(.39,.612,.68,.84),sweep=w(.55,.704,.762,.96)
 p('Root',-11*load+6*strike-9*recover,4*wind+8*chop,-11*chop+6*sweep)
 p('Spine',-10*load+4*strike,10*load-9*sweep,9*load)
 p('Head',5*load-3*brake,-14*wind+8*chop)
 p('Arm.L',-9+13*wind-69*chop+18*sweep-13*guard-18*m-8*d,11*load-13*sweep,16+42*load+28*burst-7*chop+15*h)
 p('Forearm.L',-8-16*burst-10*load-12*guard+8*d+16*f,-8*m,6*wind)
 p('Hand.L',8*load+9*m,-6*burst,-9*strike)
 p('Arm.R',-11-35*wind-17*load+32*chop-32*guard-33*m+11*d,21*wind,-14-38*burst-16*m-29*chop+10*f)
 p('Forearm.R',-21-29*wind-27*m-31*guard+15*f,9*load,14*wind)
 p('Hand.R',-11*guard+19*m,-8*wind,8*load)
 p('Thigh.L',-14*wind+11*chop,0,12*load)
 p('Thigh.R',17*wind-14*chop-12*brake)
 p('Wing.L',8*wind-12*strike,18*load+21*strike,-8*brake+9*strike)
 p('Wing.R',-13*wind+12*strike,-11*load,-9*brake)
}
pose98[67809530]=c=>{
 const {p,v,x,w,d,l,a,b,h,m,f,wind,load,strike,brake,recover,guard,burst,keep,plant}=glide(c,.633,-1,3.25,.77)
 const crown=w(.067,.276,.367,.536),rush=w(.474,.621,.673,.795)
 const vanish=c.clip==='Away'?c.S(.06,.67,c.u):0
 v[1]+=.046*crown+.093*m+.166*vanish
 p('Hips',-8*wind+11*rush,8*load,-5*load)
 p('Root',-12*crown+6*rush+6*guard,8*wind-14*rush+17*vanish,5*brake)
 p('Neck2',4*load-9*d-3*a+7*strike-8*m,-6*l+7*wind,5*brake)
 p('Head',-11*burst+8*wind+6*m,8*wind+4*strike,-6*load)
 p('Arm.R',-11+26*load-68*rush-33*burst-17*m-29*guard+8*d,-14*load+5*rush,-14-24*wind-19*burst-18*m+18*rush+12*f)
 p('Forearm.R',-7-45*load+34*rush-19*m-25*guard,11*wind+6*load,11*load+8*guard)
 p('Hand.R',13*wind+8*rush-12*m,12*load,-12*rush)
 p('Claw.R',23*load-8*rush+8*guard)
 p('Arm.L',-15-38*wind-72*m-52*burst+44*rush-19*guard+8*d,-8*m+23*rush,17+52*crown+57*m+56*burst+15*guard-19*vanish)
 p('Forearm.L',-12-37*wind-25*m-24*burst-16*guard,9*wind,14*burst)
 p('Hand.L',-14*m+17*burst,-13*wind,-8*load)
 p('Claw.L',8*load-13*m)
 p('Apron',-18*wind-9*guard+8*d+7*brake,9*l,-8*load)
 p('Thigh.R',-17*load+15*rush+9*m,0,-8*burst)
 p('Thigh.L',8*load-23*rush+14*brake,0,9*burst)
 p('Wing.R',-14*crown+15*rush,-16*wind-24*rush,14*vanish-9*rush)
 p('Wing.L',12*crown-11*rush,-14*wind,-14*vanish)
}
pose98[19299793]=c=>{
 const {p,v,t,x,w,d,l,a,b,h,m,f,wind,load,strike,brake,recover,guard,burst,keep,plant}=glide(c,.584,-1,5.57,.98)
 const leap=w(.31,.504,.62,.77),jab=w(.433,.578,.627,.758),reel=w(.576,.693,.763,.872)
 const pulse=c.cast<0||c.clip?0:c.S(.26,.56,c.cast)*(1-c.S(.65,1.03,c.cast))
 v[1]+=.065*leap-.11*wind+.07*m-.047*brake
 p('Root',11*wind-9*load+11*d-9*m+14*pulse,9*load-7*jab,9*leap-9*reel+8*h)
 p('Spine',-9*load+4*jab+7*brake,-15*load+9*jab,8*m)
 p('Neck',-9*d-9*wind+9*load,-7*strike+5*brake,-6*m)
 p('Jaw',12*pulse)
 p('Arm.R',-17+26*load-74*jab+14*reel-29*guard-22*m,9*wind-5*jab,-14-13*wind+14*jab-47*burst-36*pulse)
 p('Forearm.R',-21-41*load+8*jab-16*guard-18*m,12*wind,14*load-12*jab)
 p('Hand.R',8*jab+11*pulse,9*load)
 p('Arm.L',-8-38*wind+54*jab-36*guard-28*m+9*d,19*load,17+39*burst+16*jab+34*pulse)
 p('Forearm.L',-32-23*wind-14*jab-18*guard+14*f,-13*wind)
 p('Thigh.R',-21*leap+12*jab-12*burst);p('Thigh.L',12*leap-18*jab-11*plant)
 p('Shin.L',13*leap-8*brake)
 p('FlameHead',8*Math.sin(t*7)+14*d-7*a,8*l,-9*burst)
 p('FlameTail',8*Math.sin(t*9),13*l+7*wind)
 p('FlameChest',8*pulse)
 for(const z of [-1,1]){
  const n=z>0?'.L':'.R',curl=Math.sin(t*9+z)
  p('FlameArm'+n,6*curl+9*d,0,7*z*wind)
  p('FlameLeg'+n,5*curl-11*jab);p('HipFire'+n,8*curl,7*l)
  p('Wing'+n,-9*leap-18*pulse,8*z*reel,12*z*pulse+6*curl)
  p('Fan'+n,6*curl+16*leap,6*z*load,-9*z*reel)
 }
}
pose98[3294539]=c=>{
 const {p,v,t,x,w,d,l,a,b,h,m,f,wind,load,strike,brake,recover,guard,burst,keep,plant}=glide(c,.626,-1,4.13,.89)
 const left=w(.08,.326,.368,.575),right=w(.42,.615,.677,.85),sweep=w(.553,.691,.766,.962)
 const cross=m*(c.effect98===1?1:.36),open=m-cross
 v[1]+=.055*left-.036*wind+.04*sweep
 p('Root',-7*left-8*load+7*sweep,12*wind-11*strike,7*load-10*strike)
 p('Spine',-7*load+9*right,17*left-7*sweep,-9*left+8*brake)
 p('Neck',4*load,7*left-9*strike,6*open)
 p('Head',7*right,-11*left,8*left)
 p('Arm.L',-12-55*left+39*right-29*guard-33*cross-22*open,11*load+12*right,11+18*left+21*right+49*burst+38*open)
 p('Forearm.L',-8-19*left-19*cross-16*guard+16*f,-11*wind,-14*left)
 p('Hand.L',-9*guard-18*cross,7*open,-8*wind)
 p('Arm.R',-9+22*left-71*right+13*sweep-14*guard-21*cross-25*open,9*wind-14*sweep,-12-31*left-31*load+14*right-38*burst-32*open)
 p('Forearm.R',-12-34*load-22*guard-15*cross+14*brake,-8*load,9*wind)
 p('Hand.R',-7*guard-9*cross,12*left,-6*load)
 p('Thigh.L',11*left-18*right);p('Thigh.R',-15*left+21*right)
 p('Wing.L',11*left-15*right,17*right,11*sweep)
 p('Wing.R',-13*left+7*right,-16*right-13*load,-8*left)
 for(const z of [-1,1]){
  const n=z<0?'.R':'.L'
  p('Skirt'+n,18*d-9*brake+12*open,13*l,z*(8*load+6*burst))
  p('Shoulder'+n,-7*right,0,z*(9*wind+14*burst))
 }
}
