// Degrees in the rest axes. The foot braces first and the wrist finishes last.
export function warrior({t,x,enter,speed,turn,accel,guard,magic,hurt,fall,away,idle,put,move,S}){
 const band=(a,b,c,d)=>S(a,b,x)*(1-S(c,d,x))
 const knee=band(.06,.34,.46,.64),load=band(.12,.43,.51,.65)
 const hip=band(.45,.609,.68,.88),chest=band(.502,.64,.702,.902)
 const shoulder=band(.543,.655,.71,.84),arm=band(.537,.653,.72,.901)
 const elbow=band(.59,.68,.698,.828),wrist=band(.629,.679,.704,.805)
 const pull=band(.71,.806,.82,.985),brake=band(.68,.745,.755,.89)
 const h=Math.sin(t*2.7),bob=idle*(.5+.5*h)
 const open=S(.15,.45,enter)*(1-S(.5,.99,enter)),fold=1-S(.04,.37,enter)
 const crouch=.45*guard+knee+.48*hurt+.8*fold
 move[0]=-.064*load+.044*hip-.02*pull+.021*turn*idle
 move[1]=.013*bob-.063*crouch-.084*fall+.054*open
 move[2]=-.088*load+.116*hip+.026*chest-.07*hurt-.03*brake
 put('Hip',4+idle*(speed*7+accel*5)-9*load+9*hip-8*hurt+22*fall,-19*load+13*hip-6*pull,-5*load+4*hip-7*turn*idle+13*fall)
 put('Spine',3+3*bob+7*crouch-9*hurt+16*fall,-12*load+7*chest,4*load-6*chest+9*hurt)
 put('Chest',-5-6*load+6*chest-7*magic-8*open-14*hurt+10*fall,-12*load+6*chest-9*hurt+4*magic,6*load-4*shoulder-6*turn*idle)
 put('Neck',-6*speed*idle+8*load-9*hip+10*magic+9*fall,19*load-12*chest+5*turn*idle)
 put('Head',-1+4*bob+7*load-10*chest-17*hurt+21*fall,20*load-12*chest+9*turn*idle,-5*load+4*chest)
 put('Shoulder.R',0,-12*load+12*shoulder-4*brake,-5*load+6*arm)
 put('Arm.R',-10+23*load-75*arm+30*load*arm+11*brake-17*pull-23*guard-34*fold+12*hurt+16*fall+6*h*idle,-5-8*load-12*arm,-9-17*load+11*arm-35*open-49*magic-12*hurt)
 put('Elbow.R',-23-64*load-41*arm+61*elbow-37*pull-33*guard-17*magic+18*fall,-7*arm+11*load,-7*load)
 put('Wrist.R',6-8*wrist+10*brake,-3*load,9*load-13*wrist)
 put('Shoulder.L',0,9*load-7*chest)
 put('Arm.L',-16-19*load+49*chest-14*guard-29*fold-8*h*idle+20*hurt,9+12*load,12+12*load+14*chest+33*open+51*magic)
 put('Elbow.L',-30-17*load-46*chest-28*guard-20*magic+27*fall,12*chest)
 put('Wrist.L',8*chest,-13*load)
 for(const sign of [-1,1]){
  const side=sign<0?'.R':'.L',front=sign>0
  put('Thigh'+side,(front?-18:9)-(front?17:10)*crouch+(front?-14:20)*hip+12*speed*idle-15*hurt+10*fall,sign*9+9*load-7*hip,sign*(9+9*crouch+4*hip))
  put('Knee'+side,(front?16:22)+(front?32:21)*crouch+(front?20:12)*hip+12*speed*idle+13*fall)
  put('Foot'+side,-15-17*crouch-12*hip+8*speed*idle,sign*6)
  put('Wing'+side,10*speed*idle+14*load+23*chest+19*fall,sign*(7+14*load-17*chest+9*turn*idle)-29*chest+28*load,sign*(4+5*bob+20*open+19*magic-14*fold+12*hurt))
  put('Feather'+side,5*Math.sin(t*2.7-.5)*idle+20*brake,sign*8*pull,sign*(8*load+12*open-9*fall))
 }
}
