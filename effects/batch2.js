import {phase,pair,brace} from './channels996.js'
function rudder(c,beat,bank,brake){
 const {p,t,b,d,l,h,f,idle,z,o}=phase(c)
 pair((s,n)=>{
  const flap=Math.sin(3.8*t-.4*s*l)*idle*(18-7*d)
  p('Wing'+n,7*d+16*f-12*h,s*(17*z-15*o+14*d-12*brake)+bank,s*(flap+29*o-22*z+beat-14*f))
  p('WingFold'+n,5*b,s*(16*d-12*o+17*h),s*(13*Math.sin(3.8*t-.78)*idle+beat*.43-13*brake))
  p('WingTip'+n,8*b,s*8*brake,s*(11*Math.sin(3.8*t-1.6)*idle-9*h))
 })
 for(let i=0;i<8;i++){
  const u=c.x-i*.026
  p('Tail'+i,2.8*Math.sin(t*3-i*.6)+2*f-3*h+(u>.43&&u<.84?4*Math.sin((u-.43)*7.662):0),4*Math.sin(t*2-i*.49)-6*l+bank*.18*Math.cos(i*.34)-brake*3)
 }
}
export default {
39765958(c){
 brace(c)
 const {p,w,v,o,b,m,h}=phase(c),load=w(.012,.344,.42,.584),fan=w(.12,.408,.46,.62),spin=w(.34,.563,.678,.886),slash=w(.47,.617,.69,.85),pass=w(.599,.704,.73,.915)
 rudder(c,26*load-23*spin+14*pass,24*load-29*spin,pass)
 v[0]+=-.04*load+.083*pass;v[2]+=.1*spin-.06*fan
 p('Hip',6*load,-22*load+18*spin,8*spin)
 p('Spine',-6*fan+12*spin,-14*load+10*spin,10*fan-13*pass)
 p('Chest',-9*m,-11*fan+12*slash)
 p('Head',-13*spin,32*load-33*spin)
 p('Shoulder.R',-12*fan,12*slash)
 p('Arm.R',-16-24*fan-47*slash,-34*slash+21*pass,-12-39*fan+14*pass-29*m)
 p('Elbow.R',-12-35*load+15*slash-19*pass)
 p('Wrist.R',-21*fan+23*slash,26*pass)
 p('Arm.L',-21-32*load+54*spin,-17*spin,15+21*slash+32*m)
 p('Elbow.L',-22-25*load)
 p('Thigh.R',15+22*spin-21*fan);p('Knee.R',17+12*fan)
 p('Thigh.L',-16-25*spin);p('Knee.L',21+24*slash)
},
16172067(c){
 brace(c)
 const {p,v,w,o,z,h,m,b,l}=phase(c),inhale=w(.01,.334,.4,.534),rear=w(.19,.387,.452,.564),drive=w(.38,.535,.69,.86),fire=w(.474,.567,.685,.817),echo=w(.574,.643,.68,.793),lift=w(.67,.809,.827,.965)
 rudder(c,34*inhale-30*drive+21*lift,7*l,echo)
 v[1]+=.086*inhale-.071*drive+.04*lift;v[2]+=.144*drive-.082*echo
 p('Hip',-9*inhale+13*drive)
 p('Spine',-9*rear+12*drive-8*echo)
 p('Chest',-11*inhale+12*drive-11*m)
 p('Neck',-9*rear-12*fire-13*lift+8*echo)
 p('Head',6*inhale-22*fire+8*lift,9*inhale-8*lift)
 pair((s,n)=>{
 p('Arm'+n,-16-25*rear+41*drive-21*echo,11*s*inhale,s*(16+22*inhale+17*echo+29*m))
 p('Elbow'+n,-16-25*inhale+14*fire-19*lift)
 p('Wrist'+n,11*b-21*rear+18*echo)
 p('Thigh'+n,6+12*s-22*inhale+18*drive-12*echo);p('Knee'+n,18+25*rear+11*lift)
 })
},
62242678(c){
 brace(c)
 const {p,w,v,b,t,l,h,m,g,o,z,d,f}=phase(c),widen=w(.03,.31,.42,.594),arch=w(.184,.431,.493,.62),bow=w(.405,.606,.69,.84),pin=w(.506,.634,.717,.869),grip=w(.596,.689,.732,.893),catcher=w(.695,.81,.826,.96)
 v[1]+=.102*arch-.095*bow;v[2]+=.118*bow-.069*catcher
 p('Hip',11*bow,-9*widen+19*bow);p('Chest',0,14*bow);p('Head',0,-22*bow);p('Arm.R',-91*pin,-22*pin,27*pin);p('Shoulder.R',0,15*pin);p('Wrist.R',-14*pin)
 p('Spine',-12*arch+7*bow,9*widen-7*bow)
 p('Head',13*arch-14*bow)
 pair((s,n)=>{
 p('Aux'+n,8*b+13*arch+38*pin-14*h+11*m,4*s*grip,s*(-17*widen+14*pin-13*o+8*g))
 p('AuxElbow'+n,-16*arch+24*pin+13*g+16*f)
 p('AuxGrip'+n,-18*widen-9*grip+13*m)
 p('Arm'+n,-14-17*widen+29*bow-38*catcher,14*s*bow,s*(13+23*arch+13*bow+17*m))
 p('Elbow'+n,-21-22*widen+18*pin-14*catcher)
 p('Wing'+n,11*d+13*bow,9*l+s*(17*z-9*pin),s*(11*b+23*o+19*arch+22*m-12*bow))
 p('WingTip'+n,8*Math.sin(3*t-.9),0,s*(19*catcher-11*h))
 p('Thigh'+n,-18*arch+36*bow+s*(8-4*bow));p('Knee'+n,12+22*widen+13*catcher)
 })
}
}
