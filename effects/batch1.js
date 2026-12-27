import {phase,pair,brace} from './channels996.js'
export default {
 64880894(c){
  brace(c)
  const {p,v,w,o,z,m,h,f,b,d,l,a}=phase(c)
  const fold=w(.03,.29,.376,.59),coil=w(.13,.408,.461,.597),knees=w(.29,.46,.49,.634)
  const hip=w(.389,.553,.64,.853),rib=w(.44,.583,.66,.866),lead=w(.488,.606,.678,.823)
  const punch=w(.545,.629,.654,.79),recover=w(.638,.735,.75,.927)
  v[0]+=-.052*coil+.037*hip;v[1]-=.067*fold-.046*hip;v[2]+=.131*rib-.079*coil-.04*recover
  p('Hip',5*fold+9*hip,-24*fold+15*hip,6*hip)
  p('Spine',-6*coil+6*lead,-12*coil+9*rib,7*coil-8*lead)
  p('Chest',-7*coil+6*lead-9*m,-13*coil+12*rib-9*recover,-4*fold)
  p('Neck',-8*hip,22*coil-17*rib)
  p('Head',7*coil-6*punch,17*fold-16*lead)
  p('Shoulder.R',-6*coil,-9*coil+11*lead,-9*coil+5*punch)
  p('Arm.R',-11+27*coil-72*lead+12*recover,-11*coil-33*punch,-11-20*coil+11*punch-28*m)
  p('Elbow.R',-19-65*coil-42*lead+68*punch-29*recover,8*coil,-5*coil)
  p('Wrist.R',12*coil-8*punch+14*recover,-14*lead)
  p('Arm.L',-18-31*fold+51*rib-13*recover-31*m,-9*coil,7+16*fold+12*hip+28*m)
  p('Elbow.L',-22-23*coil-40*lead-11*m)
  p('Thigh.L',-18-24*fold-17*hip,7*coil,-6*lead);p('Knee.L',12+39*fold+14*hip)
  p('Thigh.R',7-12*knees+24*hip,-8*hip);p('Knee.R',26*knees+8*lead)
  pair((s,n)=>{
   p('Wing'+n,11*d-14*coil+24*rib+15*f,s*(14*fold-17*punch+18*recover+9*l)+32*coil-36*rib,s*(7*b+23*o-14*z+28*m-19*coil+21*lead))
   p('Blade'+n,14*recover-18*coil,s*(8*b+12*m),s*(-8*h-16*m+11*fold-14*punch))
  })
 },
37675907(c){
 brace(c)
 const {p,v,w,b,l,d,o,h,m,f}=phase(c),sink=w(.01,.27,.34,.52),spin=w(.22,.39,.42,.56),rise=w(.355,.523,.618,.83),hook=w(.46,.562,.59,.726),kick=w(.55,.67,.69,.92)
 v[1]+=-.093*sink+.08*rise;v[2]+=.088*rise-.045*sink
 p('Hip',13*sink-9*rise,21*sink-16*rise,9*spin-11*rise)
 p('Spine',10*spin-6*hook,18*spin-19*rise,7*hook)
 p('Head',-14*sink+11*hook,-27*sink+22*rise)
 p('Wheel',6*b+10*m-6*h)
 p('Shoulder.L',14*spin-9*rise,-6*hook)
 p('Arm.L',-15+39*spin-50*rise-15*kick,-32*hook,10+14*spin)
 p('Elbow.L',-17-53*spin-28*rise+52*hook)
 p('Wrist.L',-18*hook,31*rise)
 p('Arm.R',-32-38*sink+58*rise-31*m,14*sink,-24*rise)
 p('Elbow.R',-18-29*spin-22*kick)
 p('Thigh.R',-24-29*sink+32*rise);p('Knee.R',17+43*sink)
 p('Thigh.L',11-28*sink-7*rise);p('Knee.L',17+16*sink+21*kick)
 pair((s,n)=>p('Fin'+n,12*d-26*sink+29*kick+12*f,12*l,s*(18*o+8*b+21*m-19*spin)))
},
29071332(c){
 const {p,v,w,b,l,d,g,o,h,m,f,z}=phase(c),open=w(.01,.31,.45,.62),dip=w(.17,.41,.425,.56),reach=w(.41,.574,.693,.878),grab=w(.52,.635,.73,.943),twist=w(.59,.728,.765,.91)
 v[1]+=.029*b+.066*dip-.098*f+.08*o;v[2]-=.085*dip+.087*h
 p('Root',-11*d+15*h+49*f,11*l+14*dip-11*reach,9*b-13*l+21*twist)
 p('Palm',4*b+19*dip-51*reach-19*g-13*o,8*grab,16*open-27*reach)
 pair((s,n)=>{
 p('Outer'+n,14*open-19*reach+9*f,s*7*twist,s*(7*b+18*open-12*grab+16*o-11*z+18*m+13*h))
 p('Inner'+n,-14*open-21*reach,0,s*(9*open-6*grab+7*o-5*g))
 p('HookOuter'+n,21*dip-37*grab+13*h-24*g-21*m)
 p('HookInner'+n,14*open-32*grab+8*b-18*z-16*g)
 })
},
90953320(c){
 brace(c)
 const {p,w,v,b,o,d,h,l,m,f}=phase(c),read=w(.02,.28,.33,.51),curl=w(.126,.392,.45,.59),cast=w(.388,.57,.68,.895),returning=w(.6,.72,.79,.957)
 v[1]+=.035*curl;v[2]-=.045*returning
 p('Spine',9*read-7*curl+6*cast,-14*read+18*cast)
 p('Head',11*read-6*m,26*read-15*cast)
 p('Arm.L',-9*read+21*cast-16*m,0,9*cast)
 p('Elbow.L',-14*read+8*cast);p('Wrist.L',7*b,-17*read+21*cast+16*m)
 p('Shoulder.R',8*curl,12*cast)
 p('Arm.R',32*cast-34*curl-18*o,-11*cast,-16*curl+9*cast)
 p('Elbow.R',-19*curl+22*cast-11*returning)
 p('Wrist.R',-18*curl+25*cast-15*returning,14*cast)
 pair((s,n)=>{
 p('Thigh'+n,11*d+s*(12*cast+7*read));p('Knee'+n,17*curl+8*returning)
 p('Cape'+n,14*d+7*curl+16*o-10*h,8*l+13*read-14*cast,s*(4*b+8*m))
 p('Hem'+n,8*b+12*cast-11*returning+13*f,7*l)
 })
},
}
