import {phase,pair} from './channels996.js'
export default {
40975574(c){
 const {p,w,b,d,l,h,f,m,g,o,z,v,t}=phase(c),lift=w(.01,.25,.29,.46),tap=w(.23,.42,.45,.6),ring=w(.36,.51,.586,.8),re=w(.52,.66,.74,.92)
 v[1]+=.024*b+.066*lift-.05*tap+.08*o-.12*f
 p('Hip',7*d+15*f,15*lift,-11*l+12*lift-13*tap)
 p('Spine',-12*lift+9*ring-17*h,-21*lift+18*ring)
 p('Head',8*tap-13*m,19*lift-14*ring)
 p('Flame',16*d-13*re+13*o,12*Math.sin(4*t),-12*b+14*l+22*m)
 p('Arch.L',3*lift,12*tap,11*lift-8*tap+12*h)
 p('Ball.L',-33*lift-14*tap+24*re,0,-14*tap)
 p('Wrist.L',14*b-31*tap,16*re)
 p('Arch.R',8*g,11*ring,-9*ring-11*o)
 p('Ball.R',-15*lift+33*ring+13*h)
 p('Wrist.R',-16*lift+21*ring-14*re-21*m,6*b,12*z-15*g)
},
5780210(c){
 const {p,w,b,d,l,h,f,m,g,o,z,v,t,idle}=phase(c),up=w(.03,.29,.37,.55),turn=w(.16,.391,.42,.573),hit=w(.41,.565,.62,.799),skip=w(.55,.689,.71,.937)
 v[1]+=.037*b+.096*up-.059*hit+.06*o-.13*f
 p('Hip',9*d-11*up+14*hit+17*f,18*up-24*hit,-12*l+13*turn)
 p('Chest',-12*h+7*hit,14*turn-24*hit,-9*skip)
 p('Head',-11*hit,-21*turn+28*hit)
 p('Fan',0,0,85*Math.sin(3*t)*idle+124*up-113*hit+44*skip)
 p('Arm.L',-31*up-18*hit,-32*hit-14*skip,24*turn-17*hit)
 p('Wrist.L',-12*turn+16*hit,-18*hit,-14*skip)
 p('Arm.R',-18*g-29*up+34*hit,0,-22*skip-13*o)
 p('Wrist.R',17*hit-18*turn)
 pair((s,n)=>{
 p('Wing'+n,11*d+17*h,s*11*l,s*(19*Math.sin(t*7)*idle+22*o-16*z+23*up-19*hit+11*skip))
 p('Foot'+n,14*d+17*hit+s*(14*turn+13*b)-18*f)
 })
},
77360173(c){
 const {p,w,b,d,l,h,f,m,g,o,z,v,t}=phase(c),scoop=w(.01,.24,.32,.52),tap=w(.23,.39,.43,.56),echo=w(.43,.617,.71,.84),reply=w(.627,.733,.764,.94)
 v[1]+=.016*b-.064*scoop+.09*echo+.063*o-.11*f
 p('Hip',11*d+22*f-12*h,14*scoop-11*echo,-12*l-12*scoop+9*echo)
 p('Chest',9*tap-6*echo,-15*echo)
 p('Head',-8*d+7*tap,-17*scoop+18*echo)
 p('Sign',5*b,9*l,9*b-17*tap+21*echo-12*reply+18*m)
 p('Arm.R',20*scoop-44*tap+13*echo-23*m,9*tap,-12*g-14*o)
 p('Wrist.R',-29*tap+18*reply)
 p('Arm.L',-27*scoop+33*echo-14*reply,16*echo,14*tap-12*echo+14*o-16*z)
 p('Wrist.L',-14*tap+24*echo-12*reply,-8*b,18*m)
 pair((s,n)=>p('Foot'+n,13*d+s*(13*b+22*tap-17*reply)+12*h))
},
98396890(c){
 const {p,w,v,b,h,f,d,l,m,g,o,z}=phase(c),cock=w(.02,.297,.349,.506),fall=w(.3,.522,.62,.802),knock=w(.423,.553,.587,.744),re=w(.565,.684,.74,.904)
 v[1]+=.027*b+.106*cock-.068*fall+.053*re-.087*f
 p('Hip',7*d-11*cock+14*fall+14*f,-19*cock+18*fall,-14*l+9*knock)
 p('Chest',11*knock-15*h,-12*cock+12*fall)
 p('Head',-12*fall+12*m,24*cock-26*fall,-8*cock)
 p('Arm.R',-28*cock+23*knock,39*knock,-23*cock+14*knock-19*o)
 p('Wrist.R',24*knock-16*re,17*knock,12*cock)
 p('Arm.L',13*cock-38*fall-16*m,8*re,11*b+14*g)
 pair((s,n)=>{
 p('Cloak'+n,13*d+19*fall-11*re+12*h,8*l,s*(6*b+13*o-8*z+14*m))
 p('Horn'+n,-8*h+6*re,0,s*4*b)
 })
}
}
