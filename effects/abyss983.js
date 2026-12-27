// Right bracer cuts diagonally. The opposite hand opens first; never extend a missing tail.
export function abyss({t,x,enter,speed,turn,accel,guard,magic,hurt,fall,away,idle,put,move,S}){
 const beat=(a,b,c,d)=>S(a,b,x)*(1-S(c,d,x))
 const sink=beat(.02,.236,.336,.505),wind=beat(.053,.31,.375,.526)
 const hip=beat(.296,.468,.56,.848),rib=beat(.346,.52,.605,.887)
 const raise=beat(.145,.371,.398,.584),sweep=beat(.385,.542,.6,.814)
 const elbow=beat(.418,.53,.63,.792),claw=beat(.464,.554,.638,.771)
 const over=beat(.514,.64,.66,.892),brake=beat(.561,.72,.745,.962)
 const close=1-S(.05,.41,enter),open=S(.13,.48,enter)*(1-S(.49,1,enter))
 const hover=t*(2.95+speed*.36),b=Math.sin(hover),bank=turn*idle
 move[0]=-.067*wind+.072*hip+.043*over-.04*bank
 move[1]=idle*(.026*b+.025)-.091*sink+.087*hip-.075*over+.038*brake+.052*open-.085*fall
 move[2]=-.075*wind+.119*rib+.052*over-.114*hurt
 put('Hip',3+speed*idle*13-9*wind+12*hip+9*over-11*hurt+26*fall,-21*wind+23*hip+8*over-8*bank,-13*bank-8*wind+9*hip)
 put('Spine',-8*raise+7*sweep-13*hurt+14*fall,16*rib-15*wind,8*raise-7*sweep)
 put('Chest',2+4*idle*b-15*raise+9*over-11*magic-9*open-12*hurt+16*fall,-15*wind+16*rib+12*over,7*wind-9*over-9*bank-12*hurt)
 put('Neck',-6*speed*idle-9*raise+8*over-13*magic+14*hurt,21*wind-23*rib-7*over+9*bank,-6*raise+6*sweep)
 put('Head',3-4*idle*b+12*raise-9*hip+8*magic+14*fall,22*wind-19*rib-10*over+7*bank,6*hurt+7*bank)
 put('TailBase',-12*accel*idle-12*raise+17*over,23*wind-25*over-14*bank,10*bank)
 put('Shoulder.R',-5,-12*wind+8*sweep,-18*raise+11*sweep)
 put('Arm.R',-10-54*raise-74*sweep+28*over+15*hurt+12*fall,-24*raise-10*sweep,-18-46*raise+13*sweep-21*open-26*magic)
 put('Elbow.R',-12-44*raise-24*elbow-19*guard,-19*raise+28*elbow,13*raise-10*elbow)
 put('Wrist.R',-7+27*raise+21*claw-12*brake,-16*raise+15*claw,-14*claw)
 put('Shoulder.L',0,7*wind-7*rib)
 put('Arm.L',-11-42*wind+49*rib-12*brake+14*hurt,14*wind-8*rib,16+23*wind+22*rib+28*magic+24*open)
 put('Elbow.L',-17-19*wind-34*rib-24*guard,-10*wind)
 put('Wrist.L',12*wind-17*over)
 for(const j of [-1,1]){
  const a=j<0?'.R':'.L',wave=Math.sin(hover-.19*j)
  put('Thigh'+a,-9+speed*idle*15-18*sink+(j<0?32:-23)*hip+18*over-22*hurt+17*fall,12*j+13*wind-11*rib,j*(9+11*sink))
  put('Knee'+a,13+speed*idle*19+19*sink+16*hip+21*fall)
  put('Foot'+a,-11+7*wave*idle-12*sink+17*brake)
  put('Wing'+a,4*wave*idle+8*raise-13*over+22*fall,j*(12+12*speed*idle+14*wave*idle+27*close-17*open+14*raise-13*rib+24*over-15*brake-11*magic)+15*bank+34*wind-53*rib-16*over,j*(6*wave*idle+13*open-12*close+7*wind+11*over+12*brake-18*fall)+8*bank+13*raise-15*rib)
  put('WingFold'+a,0,j*(8*Math.sin(hover-.51)*idle+22*raise-12*sweep+10*over-22*brake+23*close),j*(13*open+8*magic-12*fall))
  put('WingTip'+a,0,j*(10*Math.sin(hover-.84)*idle-12*wind+16*over+12*close),j*(-6*idle*b+12*brake))
 }
}
