export function quick({t,x,enter,speed,turn,accel,guard,magic,hurt,fall,away,idle,put,move,S}){
 const band=(a,b,c,d)=>S(a,b,x)*(1-S(c,d,x))
 const dip=band(.02,.145,.225,.34),draw=band(.08,.245,.26,.35)
 const brace=band(.115,.292,.598,.84),sight=band(.17,.327,.556,.805)
 const recoil=band(.471,.517,.524,.625),kick=band(.471,.498,.504,.583)
 const follow=band(.5,.551,.563,.689),low=1-S(.07,.49,enter),jump=band(.645,.74,.77,.93)
 const bob=Math.sin(4*t),wave=Math.sin(4*t-.4)
 const roll=turn*idle
 move[0]=-.043*dip+.046*brace-.03*follow
 move[1]=.012*bob*idle-.05*dip-.025*brace-.055*low-.081*fall
 move[2]=.048*brace-.078*recoil-.07*hurt
 put('Hip',4+6*speed*idle+7*dip-12*follow+20*fall,16*dip-14*brace+8*recoil,-9*roll+8*dip-8*hurt)
 put('Spine',4*idle*bob-7*brace-7*recoil-12*hurt,-13*brace+6*draw,-3*brace+8*follow)
 put('Chest',-5+5*brace-8*recoil+11*fall,-12*brace+14*recoil,4*roll+7*draw+8*hurt)
 put('Head',3-4*bob*idle+6*brace+9*follow+15*fall,23*brace+7*roll-6*recoil,-9*sight-6*hurt)
 put('Neck',-4*speed*idle+3*sight-9*hurt,12*sight)
 put('Hat',-11*follow+5*jump+3*accel*idle)
 put('Feather',8*wave*idle-19*follow+7*jump,0,9*roll)
 put('Shoulder.L',-8*draw,-10*brace+14*recoil,-5*dip)
 put('Arm.L',29+11*dip-64*sight-28*draw+23*recoil+11*jump-23*guard,-8-6*draw+9*sight,9+19*dip-6*sight-4*draw)
 put('Elbow.L',5-27*draw+58*sight-31*kick+9*jump,9*draw,3*idle*wave)
 put('Wrist.L',14+16*dip-24*draw-19*sight-13*kick,3*idle-9*draw,-7*idle+5*draw)
 put('Arm.R',-2-5*dip+4*brace-6*recoil+2*bob*idle-6*low-4*guard,-2+9*brace,-2-3*brace-3*draw-4*hurt)
 put('Elbow.R',-2-4*brace+2*recoil-6*guard)
 for(const j of [-1,1]){
  const n=j===1?'.L':'.R'
  put('Thigh'+n,-8+(j===1?12:-16)*brace-21*dip-17*low-7*recoil+12*speed*idle,10*j+9*brace,j*(8+8*dip+5*brace))
  put('Knee'+n,12+22*dip+21*low+13*brace+8*recoil+17*idle*speed)
  put('Foot'+n,-12-11*dip-11*brace+8*fall)
  put('Pouch'+n,-10*draw+6*wave*idle,j*9*brace)
  put('Cape'+n,17+27*idle*speed+8*wave+19*brace-18*recoil+21*low,j*13*draw+17*roll,j*(7+11*follow))
  put('Hem'+n,14*Math.sin(t*4-1)+9*accel*idle-17*follow,j*6*brace,13*roll)
 }
}
