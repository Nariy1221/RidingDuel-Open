import * as T from 'three'
export const fighters67={}
const V=(...v)=>new T.Vector3(...v)
export function stance(c,hit,side,weight){
 const {put:p,move:v,x,t,idle,speed,turn,accel,enter,magic:m,fall:f,hurt:h,guard:g,S}=c
 const w=(i,j,l,r)=>S(i,j,x)*(1-S(l,r,x))
 const start=w(.02,.25,.38,.56),pull=w(.13,hit-.22,hit-.147,hit),swing=w(hit-.145,hit+.014,hit+.07,.896),after=w(hit-.04,hit+.095,hit+.16,.97),recover=w(hit+.103,.847,.89,1)
 const crouch=1-S(.09,.52,enter),open=S(.14,.58,enter)*(1-S(.61,1,enter))
 const brace=g*(1-swing),d=speed*idle,l=turn*idle,a=accel*idle
 const beat=Math.sin(2.94*t+weight)*idle,stride=Math.sin(10*t+side)*d
 const twist=c.k===42810973?0:side*(29*pull-26*swing-9*after)
 v[0]=.058*l+.044*side*(pull-after)+.078*h
 v[1]=.009*beat+.027*Math.abs(stride)-weight*(.071*pull+.115*crouch+.046*brace+.056*recover+.135*f)+.045*open+.024*m
 v[2]=-(c.k===42810973?.012:.067)*pull+.098*swing-.093*h-.04*recover
 p('Root',7*d+5*a-9*h+16*f,6*l, -17*l+8*h+21*f)
 p('Hips',6*pull+7*crouch+6*after,twist*.49+7*stride,side*(6*pull-4*after))
 p('Spine',6*start-11*open+4*brace+7*swing-9*m-12*h+15*f,twist*.45-6*stride,side*(6*start-8*swing))
 p('Chest',2*beat-6*pull+8*after-5*m+10*f,twist*.33-6*l-14*h,-5*stride-6*h)
 p('Neck',-5*d-4*after-6*brace+4*m+9*h+8*f,-.61*twist-8*l,3*l)
 p('Head',-6*start+6*crouch-4*swing+5*h+12*f,-.5*twist-6*l,side*(4*pull-6*after))
 for(const z of [-1,1]){
  const n=z>0?'.L':'.R',lead=z===side?1:0,step=lead*swing+(1-lead)*pull
  p('Thigh'+n,-7-22*step-21*crouch-14*brace-21*f+z*(23*stride+9*l)-6*d,6*z*start,z*(7+7*start+6*open+5*m))
  p('Shin'+n,13+28*crouch+20*step+14*brace+14*recover+22*f+Math.max(0,z*stride)*29)
  p('Foot'+n,-7-13*crouch-10*step-6*brace+z*7*stride,-4*z*pull,z*3*l)
 }
 return {p,v,x,t,l,a,d,h,m,f,brace,beat,stride,crouch,open,start,pull,swing,after,recover,S,w}
}
fighters67[42810973]=c=>{
 const {p,v,l,m,h,f,open,crouch,start,pull,swing,after,w,beat}=stance(c,.64,1,.79)
 const aim=w(.02,.33,.64,.89)
 p('Thigh.R',-29*aim,9*aim,-11*aim)
 p('Shin.R',22*aim)
 p('Pauldron.L',-16*aim,4*aim,21*aim)
 p('Pauldron.R',-5*aim,-17*aim,-27*aim)
 p('Hips',0,-22*aim+11*open)
 p('Spine',-8*aim,-29*aim-20*m,-6*aim)
 p('Chest',-4*aim,-12*aim-15*m)
 p('Neck',1,32*aim+17*m)
 p('Head',2,24*aim+11*m)
 p('Arm.L',-17-17*open+10*crouch+19*f,4,17+6*beat+14*open)
 p('Forearm.L',-17+8*h,-11,4)
 p('Arm.R',4-11*open+10*h,12,-17-8*open-4*beat)
 p('Forearm.R',-37-22*open,23,-10)
 v[1]+=.044*aim
}
fighters67[37993923]=c=>{
 const {p,h,m,f,l,open,crouch,brace,start,pull,swing,after,recover,stride,beat}=stance(c,.61,1,1.15)
 p('Hips',3*start,12*pull-8*swing)
 p('Chest',8*swing-8*h,16*swing+14*m,-7*after)
 for(const z of [-1,1]){
  const n=z>0?'.L':'.R',lead=z>0?1:0
  const cover=brace+crouch*.63+.46*start+(1-lead)*swing
  p('Arm'+n,-8-23*cover+13*pull-60*swing*lead+13*after*lead-31*m-18*open+10*h+z*10*stride, -z*(15*cover-8*open+13*m),z*(9+13*open+7*pull+4*beat))
  p('Forearm'+n,-14-37*cover-33*pull-13*lead*swing-34*m+13*f,-z*(12*cover+9*m),z*(8*open-9*cover))
  p('Skirt'+n,-11*start-16*swing+7*z*stride,0,z*(5*brace+4*open))
  p('Shield'+n,29+37*cover+16*pull+124*lead*swing+46*m,-z*(12+11*pull),-z*(11*cover+6*pull))
  p('Hand'+n,-11*pull+7*after)
 }
}
fighters67[59771339]=c=>{
 const {p,v,h,m,f,l,open,crouch,start,pull,swing,after,beat,stride,w}=stance(c,.62,1,1.1)
 const lift=w(.05,.38,.458,.621)
 p('Chest',-14*lift+17*after+5*f,17*pull-16*after,13*lift-13*after)
 p('Arm.L',-19-74*lift-51*swing+25*after-36*m+13*h,13*pull-23*after,18+15*lift+13*open)
 p('Forearm.L',-32-22*lift+19*swing+8*after,-9*lift-17*after,7*m)
 p('Hand.L',-14*lift+48*swing+11*after)
 p('Arm.R',-13-35*pull+44*swing+19*after-16*m+14*stride,15*pull,-11-22*open-17*swing)
 p('Forearm.R',-22-23*pull-28*m+8*after)
 for(const z of [-1,1])p('Wing'+(z>0?'.L':'.R'),6*beat-10*after,z*(18*lift+18*swing-22*m+16*f),z*(17*open+12*m-8*crouch)+9*l)
}
fighters67[80321197]=c=>{
 const {p,h,m,f,l,open,crouch,start,pull,swing,after,recover,stride,beat,w,S}=stance(c,.596,-1,.93)
 const leap=c.clip==='Summon'?1-c.enter:0,air=4*leap*(1-leap)
 const cross=c.clip==='Summon'?S(.2,.51,c.enter)*(1-S(.55,.74,c.enter)):0
 c.move[1]+=.24*air
 p('Hips',-23*air,-360*S(.31,1,leap),-21*air)
 p('Spine',12*air-7*cross)
 const first=w(.24,.476,.513,.724),second=w(.45,.61,.69,.938)
 p('Chest',4*after-5*pull,19*first-11*second,10*first-9*second)
 for(const z of [-1,1]){
  const n=z>0?'.L':'.R',a=z>0?first:second,b=z>0?second:first
  p('Tassel'+n,13*beat+14*air+19*after,8*l,z*(9*open+12*second))
  p('Hem'+n,12*air+10*second+8*beat,8*l,z*7*open)
  p('Arm'+n,-71*cross,-z*51*cross,-z*29*cross)
  p('Forearm'+n,-15*cross,-z*17*cross)
  p('Shoulder'+n,-13*a-10*open,z*11*b,z*12*open)
  p('Arm'+n,-12-63*a+19*b-27*m-22*open+z*9*stride, -z*(24*a-23*b),z*(17+29*open+19*pull+7*beat+14*m))
  p('Forearm'+n,-17-19*b-14*m-10*a,-z*22*a,z*11*pull)
  p('Hand'+n,-31*b+43*a+15*after,z*9*a,-z*19*open)
  p('Cape'+n,9*beat+14*open+22*second+13*start, z*(11*open+12*second)+8*l,z*7*pull)
  p('Cord'+n,9*beat+11*h+15*after,z*17*second+8*l,-z*11*pull)
 }
}
