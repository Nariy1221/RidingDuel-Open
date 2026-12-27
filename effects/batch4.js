import {phase,pair,brace} from './channels996.js'
export default {
63184227(c){
 brace(c)
 const {p,v,w,b,t,l,g,h,d,m,o,z,f}=phase(c),draw=w(.02,.292,.36,.56),lift=w(.15,.43,.5,.663),send=w(.394,.581,.662,.822),brake=w(.59,.72,.749,.952)
 v[1]+=.12*lift-.039*send;v[2]-=.051*brake
 p('Hip',-9*lift,19*draw-11*send,-11*lift)
 p('Chest',9*send,9*lift-13*send)
 p('Head',-6*send,-25*draw+21*send)
 p('Arm.L',-16-66*send-28*m,-19*send,11*draw+3*send)
 p('Elbow.L',-32*draw-14*lift+3*send);p('Wrist.L',19*send-11*brake)
 p('Arm.R',13*draw+26*send,0,-23*lift-19*m)
 p('Thigh.R',-24*draw-22*lift);p('Knee.R',33*lift)
 p('Thigh.L',13+19*send)
 pair((s,n)=>{
 p('Wing'+n,9*d+17*f,s*(17*lift-11*brake)+12*l,s*(12*b+19*o-15*z-18*draw+26*lift-17*send+19*m))
 p('WingTip'+n,9*Math.sin(3*t-1),s*11*brake,s*(11*send-9*h))
 p('Skirt'+n,7*d+9*lift,8*l,s*(6*b+11*lift))
 })
 for(let i=0;i<8;i++)p('Tail'+i,4*Math.sin(t*3-.6*i)+6*lift-4*brake,5*Math.sin(2*t-.44*i)-6*l-5*send+4*draw)
},
97268402(c){
 brace(c)
 const {p,v,w,b,l,d,h,g,m,o,z,t,f}=phase(c),veil=w(.02,.31,.371,.526),rise=w(.183,.394,.439,.62),push=w(.377,.55,.618,.778),arc=w(.51,.653,.695,.912)
 v[1]+=.07*rise-.05*arc;v[2]-=.059*arc
 p('Spine',12*veil-8*rise+8*push,7*veil-6*push)
 p('Head',13*veil-6*push)
 pair((s,n)=>{
 p('Shoulder'+n,-8*rise,-s*16*veil)
 p('Arm'+n,-22-29*veil-54*push,-s*26*veil,s*(-17*veil+17*arc+13*o))
 p('Elbow'+n,-21-43*veil+19*push-14*arc)
 p('Wrist'+n,16*veil+27*push,s*19*arc)
 p('Thigh'+n,9*s+16*push);p('Knee'+n,17*rise)
 p('Wing'+n,11*d+11*f,s*(21*veil-21*push+9*g),s*(9*b+18*o-13*z+21*arc-11*h))
 p('WingTip'+n,8*b,s*12*arc,s*7*rise)
 p('Ribbon'+n,13*d+13*push-11*arc,11*l+8*Math.sin(3*t+s),s*(13*o+11*h))
 })
},
52589809(c){
 brace(c)
 const {p,v,w,b,l,d,h,o,z,g,t,idle}=phase(c),duck=w(.021,.226,.34,.54),load=w(.14,.355,.417,.556),drive=w(.34,.516,.584,.769),hook=w(.45,.564,.61,.739),pull=w(.552,.666,.701,.86)
 v[0]+=-.082*duck+.069*pull;v[1]-=.094*duck;v[2]+=.131*drive
 p('Hip',9*duck,-23*duck+24*drive,-13*duck+9*pull)
 p('Chest',13*load+9*drive,-19*load+23*hook,12*hook)
 p('Head',-11*duck+7*pull,27*duck-29*drive)
 p('Shoulder.R',-8*hook,9*pull)
 p('Arm.R',-18+29*load-43*drive,-22*hook,-17-21*load-19*drive+24*pull)
 p('Elbow.R',-28-32*duck+13*hook-18*pull,-24*drive+31*pull)
 p('Wrist.R',9*hook,14*pull)
 p('Arm.L',-16-31*duck+32*drive);p('Elbow.L',-47-18*drive)
 p('Belt',4*b,-9*drive)
 pair((s,n)=>{
 const run=Math.sin(t*9)*d*s
 p('Thigh'+n,24*run-32*duck+18*drive-13*s);p('Knee'+n,31*duck+18*Math.max(0,-run)+12*hook)
 p('Cape'+n,19*d+13*hook,9*l-11*pull,s*(7*b+12*o))
 p('Hem'+n,11*b+15*pull-13*h,13*drive)
 })
},
25784595(c){
 brace(c)
 const {p,w,v,b,h,o,g,d,l,f,m}=phase(c),spread=w(.016,.343,.417,.624),bend=w(.215,.458,.48,.639),take=w(.421,.608,.706,.863),lock=w(.521,.653,.733,.902),snatch=w(.65,.779,.805,.951)
 v[1]+=.073*spread-.093*take;v[2]+=.13*take-.096*snatch
 p('Hip',15*take,-13*spread+9*take)
 p('Chest',-18*spread+9*take-16*snatch)
 p('Head',-13*spread-11*m-12*take+18*snatch,14*spread)
 pair((s,n)=>{
 p('Shoulder'+n,-14*bend,-s*9*lock)
 p('Pauldron'+n,7*h-9*take,0,s*(7*b+9*spread+12*m))
 p('Arm'+n,-17-23*spread-52*take-31*m,s*12*spread,s*(32*spread-21*lock+24*m))
 p('Elbow'+n,-11-29*bend+9*take-32*snatch)
 p('Wrist'+n,-16*spread+21*lock,-s*21*lock)
 p('Thigh'+n,11*s-15*bend+27*take);p('Knee'+n,18+19*take)
 })
},
54343893(c){
 brace(c)
 const {p,v,w,b,l,h,d,g,o,z,f,t,idle}=phase(c),rear=w(.012,.263,.311,.48),plunge=w(.267,.501,.585,.76),jaw=w(.399,.529,.584,.712),tear=w(.54,.675,.71,.895),up=w(.62,.781,.804,.963)
 v[1]+=.098*rear-.074*plunge+.069*up;v[2]+=.141*plunge-.108*tear
 p('Hip',-9*rear+21*plunge,11*rear-19*tear)
 p('Spine',-9*rear+14*plunge)
 p('Chest',18*plunge-19*tear)
 p('Neck',-11*rear+12*jaw-21*tear,17*tear)
 p('Head',8*rear-34*jaw+13*tear,-9*rear+21*tear)
 pair((s,n)=>{
 p('Arm'+n,-25*rear+29*plunge-18*tear,0,s*(27*plunge+8*up))
 p('Elbow'+n,-16*rear-17*tear)
 p('Thigh'+n,8*s+17*plunge-16*rear);p('Knee'+n,18+21*rear)
 p('Wing'+n,13*d+17*f,s*(14*plunge-17*up)+11*l,s*(17*Math.sin(4.6*t)*idle+22*o-18*z+31*rear-27*plunge+21*up))
 p('WingTip'+n,13*b,8*l,s*(14*rear-11*jaw+16*tear-13*h))
 })
 for(let i=0;i<8;i++)p('Tail'+i,3*Math.sin(t*4-i*.59)+5*plunge-6*tear,5*Math.sin(t*2.3-i*.53)-6*l+7*tear)
}
}
