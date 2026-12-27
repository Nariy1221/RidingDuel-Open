import {stance} from './fighters67.js'
import * as T from 'three'
export const perform76={}
perform76[97792247]=c=>{
 const {p,v,x,w,S,d,l,a,m,h,f,stride,brace,crouch,open,pull,swing,after,recover,beat}=stance(c,.622,-1,.86)
 const fold=w(.05,.25,.428,.568),drive=w(.438,.603,.651,.803),kick=w(.616,.70,.737,.82),fan=w(.69,.821,.87,.995)
 const fly=c.idle*c.speed,entry=c.clip==='Summon',rise=entry?S(.13,.43,c.enter)*(1-S(.56,.82,c.enter)):0
 v[1]+=.072*drive+.132*rise-.062*kick+.038*fly
 v[2]+=.083*drive-.046*kick
 p('Root',8*fly-8*fold+9*drive+6*a,-12*rise+16*open,9*rise+9*fold-8*drive)
 p('Hips',-7*pull+9*drive+11*kick,8*drive-7*fold,6*recover)
 p('Spine',-14*open-8*fold-8*kick-6*after,-13*fold+7*drive-21*after,-5*drive)
 p('Chest',-7*m+8*fold-7*kick+16*h,9*fold-15*drive+15*fan,5*fan)
 p('Neck',-8*fly-14*drive+7*kick,5*fold-7*drive)
 p('Head',-6*a-6*drive+14*h+4*beat,-6*l+11*after,7*fold-8*kick)
 for(const z of [-1,1]){
  const n=z>0?'.L':'.R',lead=z<0?1:0,guard=brace*.45+open*.44
  const push=lead?drive:w(.156,.346,.438,.545)*.75
  p('Arm'+n,-16+11*fly+18*fold*lead-58*push+21*drive*(1-lead)-17*guard-25*m-17*rise+13*h+8*z*stride,
    z*(8*fold-7*push+8*fan),z*(9+8*fly+16*fold-4*push+29*fan+34*rise+8*m+3*beat))
  p('Forearm'+n,-13-35*guard-49*fold*lead-15*push-14*drive*(1-lead)-17*m-23*kick*lead+11*f,
    -z*(8*fold+14*guard),z*(4*open-8*m))
  p('Hand'+n,12*push-17*fold+10*kick,z*6*fan)
  p('Wing'+n,3*beat-11*push+7*fan,z*(16*fan+13*rise+14*m-9*fold),z*(9*beat-7*drive))
  p('Booster'+n,-13*drive+6*fold-10*fly,z*(9*open+8*fan-6*drive))
  p('Thigh'+n,19*fly+32*(1-lead)*drive-21*lead*fold+13*kick-19*rise+z*7*l,0,z*7*fan)
  p('Shin'+n,19*fly+17*rise+11*kick+lead*9*fold)
  p('Foot'+n,14*fly-16*drive+8*after)
 }
}
export function align76(k,name,m,p,x,S,marks){
 if(k!==97792247||name!=='Forearm.R')return
 const a=S(.369,.59,x)*(1-S(.653,.825,x))
 if(!a)return
 const base=new T.Vector3().fromArray(marks.points['Grip.R'].p)
 const forward=new T.Vector3().fromArray(marks.points['Tip.R'].p).sub(base).transformDirection(m)
 const dir=new T.Vector3(.016,-.145,1).normalize()
 const q=new T.Quaternion().slerp(new T.Quaternion().setFromUnitVectors(forward,dir),a)
 const pivot=p.clone().applyMatrix4(m),r=new T.Matrix4().makeRotationFromQuaternion(q)
 r.setPosition(pivot.clone().applyMatrix4(r).negate().add(pivot))
 m.premultiply(r)
}
perform76[80457744]=c=>{
 const {p,v,x,l,d,a,m,h,f,brace,beat,stride,crouch,open,pull,swing,after,w}=stance(c,.598,1,.66)
 const pump=w(.153,.345,.432,.557),jet=w(.39,.568,.633,.791),kick=w(.56,.671,.693,.826)
 const drift=.55*c.idle+.35*d
 v[1]+=.026*beat+.046*drift-.041*pump+.081*jet+.11*open
 p('Root',14*d+5*a+11*jet-11*brace-7*kick,5*l,-6*l)
 p('Chest',9*pump+7*jet-11*kick-10*m,-14*pull+8*swing,-5*after)
 p('Head',-13*d-9*jet+9*brace+6*m,11*l)
 p('Hair',-16*d-18*jet+12*kick+5*beat,11*l,-8*l)
 p('Skirt',8*d-8*brace+6*jet,6*l,-5*stride)
 p('Arm.L',-11+21*pump-47*jet-17*brace-17*open+9*h,6*pull-7*jet,9+12*pump+5*beat+17*open)
 p('Forearm.L',-18-54*pump-11*jet-15*kick-18*brace+15*f,-14*pump-7*jet)
 p('Hand.L',9*jet+9*kick)
 p('Arm.R',-26-33*pump+44*jet-17*brace+13*h,13*pump,-9-15*open-16*jet)
 p('Forearm.R',-27-12*pump-25*brace+14*jet+9*f,16*brace)
 p('Hand.R',-9-18*pump-11*open+21*jet)
 p('Fingers.R',-14-39*jet-17*kick+13*brace+7*beat)
 p('Thumb.R',-9-19*jet,7*beat,9*jet)
 for(const z of [-1,1]){
  const n=z>0?'.L':'.R'
  p('Booster'+n,-13*d-15*jet+8*kick,z*(7*pump+10*jet+9*open),z*(5*beat+5*jet)-8*l)
  p('Thigh'+n,14*d-13*z*stride+12*jet+9*after+z*10*pump,0,z*3*brace)
  p('Shin'+n,6*d+6*jet-8*Math.max(0,z*stride))
 }
}

perform76[3431737]=c=>{
 const {p,v,x,l,d,a,h,f,brace,beat,stride,crouch,open,pull,swing,after,w,recover}=stance(c,.636,-1,1.18)
 const wind=w(.07,.35,.425,.597),cast=w(.373,.555,.593,.764),drop=w(.537,.658,.714,.911)
 v[1]+=.043*cast-.034*drop
 p('Spine',-8*wind+9*drop,14*drop-11*wind,-8*wind+9*drop)
 p('Chest',7*wind-8*cast,-17*wind+15*drop,5*wind-12*drop)
 p('Head',-6*drop-4*d+9*h,12*wind-15*drop,14*drop)
 p('Braid',-12*d-17*cast+9*drop+6*beat,15*l+19*wind-14*after,9*beat)
 p('Arm.R',-9-52*wind-82*cast+12*drop-17*open+10*h,-22*wind+9*cast,-8-44*wind-9*cast+5*beat)
 p('Forearm.R',-14-38*wind-12*cast-11*drop-24*open,11*cast-8*wind,-8*wind)
 p('Hand.R',7*wind+14*drop,-9*cast)
 p('Arm.L',-18-29*brace-22*wind+23*cast+18*swing+7*stride,12*drop,15+14*cast+8*open)
 p('Forearm.L',-24-22*brace-13*wind+9*cast+18*f,-23*brace)
 p('Shield',19+13*brace+10*wind,-11*brace,9*cast)
 p('Apron',-13*wind-11*brace-19*drop-9*d,5*stride)
 p('Tail',11*d-15*wind+14*drop+4*beat,15*l-11*stride+13*cast)
 p('TailEnd',11*a-8*after+12*recover,12*beat+15*drop)
 for(const z of [-1,1])p('Pad'+(z>0?'.L':'.R'),9*wind+12*cast,-z*7*wind,z*6*open)
}
export function chain76(n,m,p,c){
 const {x,t,idle,speed,turn,S,fall}=c
 if(!n.startsWith('Chain')&&n!=='Ball')return
 const pivot=p.clone().applyMatrix4(m)
 const i=n==='Ball'?3:Number(n[5]),phase=x-.023*i
 const lift=S(.075,.366,phase),whip=S(.402,.614,phase),recover=S(.619,.923,phase)
 const lag=(1-whip)*lift
 const pitch=(12*Math.sin(6*t-.68*i)*idle+10*speed*idle+157*lift+113*whip+90*recover-22*fall)*Math.PI/180
 const roll=(-11-42*lag+18*whip-7*recover+turn*idle*17+6*Math.sin(t*3-i*.62)*idle)*Math.PI/180
 const r=new T.Matrix4().makeRotationFromEuler(new T.Euler(pitch,0,roll,'ZXY'))
 if(n==='Ball')r.makeRotationX(.34*Math.sin(t*6)*idle-1.2*lag+.4*recover)
 m.copy(r).setPosition(pivot.sub(p.clone().applyMatrix4(r)))
}
perform76[8487449]=c=>{
 const {put:p,move:v,t,x,idle,speed,turn,accel,enter,clip,fall,hurt:h,magic:m,S,guard:g}=c
 const w=(a,b,d,e)=>S(a,b,x)*(1-S(d,e,x))
 const dip=w(.013,.293,.373,.567),slap=w(.404,.617,.674,.844),back=w(.635,.748,.8,.97)
 const d=idle*speed,l=idle*turn,b=Math.sin(t*3.8)*idle,lean=Math.sin(t*2.73)*idle
 const entry=clip==='Summon'?1-enter:0,show=4*entry*(1-entry)
 const act=clip==='Away'?c.u:!clip&&c.cast>=0?(c.cast-.38)/.94:0, nod=S(.08,.39,act)*(1-S(.44,.7,act)),salute=Math.max(show,m*(1-nod))
 const finale=S(.4,.72,act)*(clip==='Away'?1:1-S(.75,1.12,act))
 const f=clip==='Death'?fall:0
 v[0]=.047*lean+.038*l+.051*dip-.073*slap+.036*back
 v[2]=-.105*dip+.158*slap-.102*h+.019*b
 p('Hips',3*d-5*dip+9*slap-13*h+17*f,-21*dip+18*slap,-9*l+4*b-9*dip+9*slap+18*h)
 p('Thigh.R',-4*d+5*dip-9*slap+13*h-17*f,21*dip-18*slap,9*l-4*b+9*dip-9*slap-18*h)
 p('Shin.R',7*g+7*entry+5*back)
 p('Foot.R',-7*g-7*entry-5*back)
 p('Spine',6*d+12*dip+8*slap+33*nod-8*finale+18*f-14*h,-19*dip+17*slap,-6*l+6*lean-8*show)
 p('Chest',6*g-9*salute-5*back+9*nod,13*slap-8*dip,8*b+8*slap)
 p('Collar',2*lean+8*nod,7*l,-7*b)
 p('Neck',-9*slap+6*nod,19*dip-25*slap,-8*b)
 p('Head',-6*d+14*nod-8*salute,-6*l+17*dip-14*slap,5*lean-7*back)
 p('Hat',-7*d-6*slap+11*back+9*h,6*lean,-8*l-9*dip+14*slap)
 p('Bob',6*b+11*h-11*back,7*l,10*lean+13*slap)
 p('Thigh.L',12+12*d+21*salute+14*dip-14*slap,11*slap,16+7*b+22*salute-17*h)
 p('Shin.L',21+8*lean+14*salute+8*slap+9*d)
 p('Foot.L',-13+12*b-19*salute+17*back)
 for(const z of [-1,1]){
  const n=z>0?'.L':'.R',lead=z<0?1:0
  const hip=(1-Math.max(salute,slap,dip,back,finale,nod))*(.73+.16*b)
  const reach=lead*slap
  p('Arm'+n,-13-54*reach+21*(1-lead)*slap+17*hip-19*dip*lead-14*nod+13*h,z*(6*hip-14*reach),z*(32-21*hip+7*lean+39*(1-lead)*salute-41*reach+44*finale+7*dip-27*f))
  p('Forearm'+n,-17-14*reach+12*hip+9*f,z*(4*dip-13*reach),z*(-56*hip+17*salute*(1-lead)+8*finale))
  p('Cuff'+n,8*b-9*dip,3*l,z*11*slap)
  p('Hand'+n,19*hip-11*dip-6*reach+12*salute,z*(16*slap+9*dip),z*(6*lean+14*salute-8*back))
 }
}
