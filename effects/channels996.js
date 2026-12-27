// Each joint accepts additive local XYZ degrees. Envelopes are normalized only
// within a clip, not across creatures. a,b are anticipation endpoints, c,d release.
export function phase(c){
 const {t,x,enter,idle,turn,speed,accel,hurt,fall,magic,guard,put,move,S}=c
 const wave=(a,b,c,d)=>S(a,b,x)*(1-S(c,d,x))
 const z=1-S(.04,.39,enter),open=S(.09,.5,enter)*(1-S(.54,1,enter))
 const breath=Math.sin(t*2.9)*idle,bank=turn*idle,drive=speed*idle
 return {p:put,v:move,w:wave,z,o:open,b:breath,l:bank,d:drive,a:accel*idle,h:hurt,f:fall,m:magic,g:guard,t,x,S,idle}
}
export function pair(fn){fn(-1,'.R');fn(1,'.L')}
export function brace(c){
 const {p,v,b,l,d,a,h,f,o,z,g}=phase(c)
 v[1]+=.011*b-.055*z-.063*f+.034*o
 v[2]-=.068*h
 p('Hip',5*d+6*a+19*f,5*l,-8*l+8*h)
 p('Spine',2*b+6*g+8*f-9*h,0,-5*l)
 p('Chest',-5*o+8*z-12*h+12*f,-6*h,5*h)
 p('Head',-4*d-3*b+13*f+11*h,9*l,5*l)
 pair((s,n)=>{
  p('Thigh'+n,-12*z-10*g+8*d-7*h,6*s,s*(7+5*z+3*g))
  p('Knee'+n,12+19*z+16*g+10*d+14*f)
  p('Foot'+n,-8-8*z-10*g)
  p('Arm'+n,14*h+6*f-12*g,0,s*(6+14*o+10*h))
  p('Elbow'+n,-10-10*g+9*f)
 })
}
