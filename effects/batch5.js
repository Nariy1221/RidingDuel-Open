import {phase,pair,brace} from './channels996.js'
export default {
56410040(c){
 brace(c)
 const {p,w,v,b,d,h,l,t,o}=phase(c),step=w(.01,.224,.25,.446),knee=w(.206,.419,.649,.839),kick=w(.451,.591,.631,.776),back=w(.599,.705,.744,.929)
 v[1]+=-.06*step+.103*knee-.06*back;v[2]+=.115*kick
 p('Hip',12*step,-21*knee,-13*knee)
 p('Chest',-14*knee+14*back,21*kick)
 p('Head',9*knee,12*knee)
 const gait=29*d*Math.sin(11*t)
 p('Thigh.L',gait-87*knee-9*kick);p('Knee.L',Math.max(0,gait)+68*knee-71*kick)
 p('Foot.L',-14*knee+15*kick)
 p('Thigh.R',-gait-24*step+21*knee);p('Knee.R',Math.max(0,-gait)+35*step+18*back)
 p('Arm.R',-21-gait+31*step-46*knee,0,-19*kick);p('Elbow.R',-27-15*knee)
 p('Arm.L',gait-41*step+26*knee,0,29*kick);p('Elbow.L',-32-13*step)
 p('Booster',5*b+8*back)
 pair((s,n)=>p('Pylon'+n,6*step-8*kick,s*8*l,s*(7*o+6*h)))
},
62125438(c){
 brace(c)
 const {p,w,v,b,l,d,h,t,o,m,f}=phase(c),dip=w(.01,.24,.34,.52),wind=w(.17,.369,.423,.563),catcher=w(.36,.57,.655,.788),haul=w(.587,.731,.775,.933)
 v[1]-=.067*dip-.054*haul;v[2]+=.094*catcher-.118*haul
 p('Hip',12*dip,-22*wind+19*catcher,-8*haul)
 p('Chest',12*catcher-17*haul,13*catcher-21*haul)
 p('Head',-12*catcher,17*wind-23*catcher)
 p('Arm.R',23*wind-61*catcher-34*haul,-16*catcher,-22*wind-11*catcher)
 p('Elbow.R',-21*wind-9*catcher-54*haul)
 p('Wrist.R',-16*wind+18*catcher,-23*haul)
 p('Arm.L',-32*dip+28*catcher-22*m,0,19*haul)
 p('Elbow.L',-16-18*haul)
 p('Crane',5*b,11*wind-9*haul+13*m,-6*l)
 p('Cable',9*Math.sin(4*t)+17*catcher-21*haul,7*d,9*l+16*o)
 p('Hook',12*b-14*wind+9*haul,16*h+14*m)
 p('Thigh.R',16*catcher-19*dip);p('Knee.R',19*catcher+22*dip)
 p('Thigh.L',-21*wind+17*haul);p('Knee.L',18*wind+12*f)
},
77202120(c){
 brace(c)
 const {p,v,w,l,b,d,h,o,m}=phase(c),lean=w(.021,.271,.378,.562),cock=w(.112,.394,.452,.582),bore=w(.37,.559,.644,.827),roll=w(.47,.602,.647,.788),re=w(.59,.695,.741,.937)
 v[0]+=.083*lean-.091*roll;v[1]-=.08*lean;v[2]+=.099*bore-.063*re
 p('Hip',11*lean+16*bore,-19*lean+23*bore,-17*lean+11*bore)
 p('Spine',11*bore,-13*cock+19*bore,14*roll)
 p('Chest',9*roll,21*roll-13*re,11*roll)
 p('Neck',-14*bore,-19*roll)
 p('Head',-9*roll,21*lean-22*bore)
 p('Shoulder.R',-9*roll,21*bore,-9*lean)
 p('Arm.R',17*lean+16*bore,0,-19*lean);p('Elbow.R',-29*cock-16*bore)
 p('Arm.L',-38*lean+32*bore,0,27*roll);p('Elbow.L',-21*lean)
 p('Scarf',18*d+27*bore-11*re,11*l-17*roll,8*b+15*h)
 p('Nose',6*m-5*roll)
 pair((s,n)=>{
 p('Cone'+n,5*o-5*re,4*s*m)
 p('Thigh'+n,12*s-21*lean+23*bore);p('Knee'+n,16*lean+21*roll)
 })
},
97682931(c){
 brace(c)
 const {p,w,v,b,d,l,t,h,o,f}=phase(c),split=w(.02,.26,.34,.536),first=w(.238,.441,.51,.677),cut=w(.379,.579,.647,.81),drag=w(.57,.688,.71,.912)
 v[1]+=.045*split-.067*cut;v[2]+=.094*cut
 p('Hip',8*split,16*first-19*cut,-9*cut)
 p('Chest',13*cut,13*first-14*cut)
 p('Head',-14*cut,-24*first+27*cut)
 p('Arm.R',-18-49*first+23*drag,11*first,-23*split+16*first)
 p('Elbow.R',-12-21*split-21*cut)
 p('Arm.L',-14-49*cut,18*cut,26*split-26*cut)
 p('Elbow.L',-19*split-13*cut-27*drag)
 p('Wrist.L',-9*split+13*drag,-21*cut)
 pair((s,n)=>{
 p('Fin'+n,7*d+11*h,0,s*(9*o+8*split-6*drag))
 p('Thigh'+n,13*s+18*cut-17*split);p('Knee'+n,18*split+11*drag)
 })
 for(let i=0;i<8;i++)p('Tail'+i,4*b-5*split+6*drag+4*f,5*Math.sin(4*t-i*.6)-6*l-8*first+9*cut)
},
15310033(c){
 const {p,v,w,t,b,d,l,h,f,o,z,g}=phase(c),scan=w(.01,.183,.21,.41),fold=w(.183,.354,.39,.539),focus=w(.366,.525,.602,.774),spring=w(.54,.634,.709,.938)
 v[1]+=.039*b+.07*fold-.043*focus+.085*o-.153*f;v[2]-=.089*spring+.07*h
 p('Core',7*d-14*fold+10*focus-14*h,31*scan-19*fold+13*l,-14*l+21*spring+55*f)
 p('Lens',-8*focus+9*spring,-11*scan+9*fold)
 pair((s,n)=>{
 p('Shell'+n,2*b,s*(6*scan-4*focus),s*(7*o-6*z+6*fold-7*spring-5*g))
 p('Antenna'+n,9*Math.sin(t*4+s)-14*fold+26*focus+18*h,9*l,s*(14*scan-16*focus+17*spring+16*o))
 p('Bulb'+n,11*b-19*spring,s*17*focus)
 })
}
}
