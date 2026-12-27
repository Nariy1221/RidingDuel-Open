import {phase,pair} from './channels996.js'
export default {
19665973(c){
 const {p,w,v,b,l,d,h,f,g,o,z,t,idle}=phase(c),lift=w(.01,.27,.33,.526),pull=w(.123,.366,.414,.569),ring=w(.412,.599,.642,.836),settle=w(.638,.811,.823,.971)
 v[1]+=.035*b+.09*lift-.061*ring+.07*o-.094*f
 p('Hub',8*d-7*lift+9*ring-14*h,9*l+9*pull-11*ring,-14*l+27*f)
 p('Face',-9*ring+11*settle,11*ring)
 p('Pendulum',48*pull-94*ring+23*settle+13*g,0,21*Math.sin(4*t)*idle+19*lift-9*settle)
 p('Bell.R',14*pull-21*ring+17*settle,0,9*b)
 pair((s,n)=>{
 p('Wing'+n,12*d,s*(14*z+19*pull-16*ring),s*(8*b+19*o-14*g+24*lift-17*ring-14*f))
 p('WingTip'+n,7*b,s*9*settle,s*(11*pull+13*ring-17*h))
 p('Fringe'+n,12*d-9*lift+12*ring-16*settle,9*l,s*9*b)
 })
},
23571046(c){
 const {p,w,v,b,l,d,h,f,g,o,z,t}=phase(c),curl=w(.02,.24,.64,.893),hop=w(.218,.443,.609,.779),flip=w(.305,.567,.618,.854),land=w(.65,.793,.84,.963)
 v[1]+=.029*b-.074*curl+.19*hop-.061*land+.08*o-.13*f
 p('Root',9*d+12*flip-17*h,112*flip+7*l,-11*l+13*hop+11*land+38*f)
 p('Hip',11*curl+8*flip-13*land)
 p('Chest',12*curl-9*flip+8*land)
 p('Head',-9*d+19*curl+12*g+8*h-12*o)
 pair((s,n)=>{
 const gait=Math.sin(12*t)*s*d
 p('Foot'+n,21*gait-23*curl+24*land,0,s*9*hop)
 p('Paw'+n,-16*gait-21*curl+17*land,0,s*(12*o+9*h))
 p('Crown'+n,-9*curl+7*flip,0,s*(7*o-7*z))
 p('Bolt'+n,8*curl-12*flip,0,s*(7*b+12*flip-8*land))
 })
},
57421866(c){
 const {p,w,v,b,l,d,h,f,g,o,z,t}=phase(c),up=w(.01,.283,.373,.513),lift=w(.17,.376,.42,.558),cut=w(.351,.531,.604,.779),plant=w(.57,.701,.734,.942)
 v[1]+=.017*b+.09*up+.036*cut-.049*plant+.064*o-.11*f;v[2]+=.075*cut-.059*h
 p('Body',-14*up-9*cut+7*plant-12*h,13*cut+8*l,-9*l+39*f)
 p('Head',7*up-6*cut+12*plant,-11*cut)
 p('Shell',8*d+12*up-9*plant-11*cut)
 pair((s,n)=>{
 p('Feel'+n,9*b-13*lift+17*plant,0,s*(12*o-16*cut+11*h))
 for(let i=0;i<3;i++){
 const gait=s*(i===1?-1:1)*Math.sin(13*t)*d
 p('Leg'+i+n,17*gait+(i===0?-32*lift-62*cut:16*up+13*cut),s*(i===0?-19*cut:6*up),s*(11*o-9*z-9*g+12*plant))
 p('Foot'+i+n,-11*gait+(i===0?12*lift-26*cut:9*plant),0,s*(-9*up+13*f))
 }
 })
},
67441435(c){
 const {p,w,v,b,l,d,h,f,g,o,z,t}=phase(c),down=w(.01,.309,.389,.576),wind=w(.102,.361,.42,.567),pop=w(.402,.578,.627,.771),wave=w(.58,.708,.74,.925)
 v[1]+=.017*b-.046*down+.064*pop+.052*o-.071*f
 p('Bulb',6*d+8*down-6*pop-13*h,7*l,-13*l+22*f)
 p('Stem',6*b+17*down-4*pop+11*wave+12*g,-11*wind+14*pop,13*wind-9*wave)
 p('Eye',-9*down+9*pop,12*wind)
 p('Bloom',11*wind+22*pop-17*wave+14*f,8*Math.sin(3*t))
 p('Bud',13*pop-9*wave)
 pair((s,n)=>{
 p('Leaf'+n,11*d+13*down-16*pop+13*wave,8*l,s*(8*b+17*o-13*z+17*pop-12*h))
 p('Petal'+n,9*wind-7*wave,s*(11*down-16*pop),s*(9*b+12*o-13*g))
 })
}
}
