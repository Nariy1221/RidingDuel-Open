import * as T from 'three'
export const pose13={14943837:dragon,15341821:lion,11747708:spore,36643046:robot}
function cycle(c){
 const {S,x,t,enter,turn,accel,speed,idle,hurt:h,fall:f,magic:m,guard:g,k}=c
 const hit=({14943837:.608,15341821:.6,11747708:.575,36643046:.621})[k]
 const arc=(a,b,d,e)=>S(a,b,x)*(1-S(d,e,x))
 const load=arc(.025,.303,.395,hit-.025),send=arc(.401,hit,hit+.024,.814),back=arc(hit,hit+.115,.76,.954)
 const fold=1-S(.01,.48,enter),rise=S(.18,.48,enter)*(1-S(.54,1,enter))
 return {load,send,back,fold,rise,d:speed*idle,a:accel*idle,l:turn*idle,b:Math.sin(t*3.6)*idle,h,f,m,g:g*(1-send),arc}
}
function dragon(c){
 const {put:p,move:v,x,t,S,idle}=c
 const {load:w,send:q,back:r,fold:j,rise:e,d,a,l,b,h,f,m,g,arc}=cycle(c)
 const sweep=arc(.47,.645,.668,.834),hip=-19*w+12*arc(.41,.595,.62,.81),beat=Math.sin(t*4.4)*(idle-.72*d)
 v[1]+=.03*b-.071*w+.077*e-.09*j-.062*h-.09*f+.028*m
 v[2]+=-.07*w-.05*r+.034*q-.073*h
 p('Root',13*d+7*a+6*q+12*f,-5*l, -17*l-6*w+12*h+23*f)
 p('Hips',9*j+8*g+6*w,hip,6*q)
 p('Spine',6*j+4*w-5*e-7*m+3*b,hip*.58-6*h,6*g)
 p('Chest',-11*w-12*e+6*q-6*m-16*h+13*f,-17*w+9*sweep,-6*r)
 p('Neck',-10*d+8*j-9*m+7*g-6*w, -hip*.86+7*l,-4*h)
 p('Head',-5*a-6*q+9*r-8*h+14*f,14*w-10*sweep+6*l,4*b)
 p('Jaw',5+4*b+17*e+13*m+15*arc(.32,.54,.64,.77))
 for(const side of [-1,1]){
  const R=side<0,z=R?'.R':'.L',st=side*Math.sin(t*4)*idle
  p('Wing'+z,9*beat-25*d-20*q+16*r+13*j,side*(21*j+13*w-18*e-11*m+12*f),side*(11*beat+21*e+12*m-12*g)+12*l)
  p('Fan'+z,-12*d+16*Math.sin(4.4*t-.72)*(idle-.73*d)-15*q+18*r,side*(17*j+9*h),side*(14*e-23*f+9*m))
  p('Arm'+z,R?22*w-38*q-14*r: -27*w+28*q,side*(R?30*w-10*sweep:-11*w+16*q),side*(8*d+16*e-12*g+10*m+12*h))
  p('Forearm'+z,-26*j-11*d-28*g-28*w+15*q-22*m-12*e+19*f,side*(R?-12*sweep:9*q))
  p('Hand'+z,9*w-7*q+14*r-12*m,side*(12*w-17*sweep),side*(4*b+7*h))
  for(let i=0;i<4;i++)p('Digit'+i+z,(R?1:.25)*(11*j-13*w+10*q+14*g-8*m),side*(i-1.5)*(6*w+5*e+3*q))
  p('Thigh'+z,11*d-19*w-16*j-12*e+side*16*q+4*st,side*8*r,side*(7*w+5*d+6*g))
  p('Shin'+z,19*j+22*w+13*d+9*q+11*h-4*st)
  p('Foot'+z,-9*w+12*a-7*q-7*st)
 }
 for(let i=0;i<8;i++){
  const z=x-.023*i
  p('Tail'+i,2*b+2.3*d+3.6*Math.sin(t*3.4-i*.46)*idle+(i<3?4:-3)*e,4*Math.sin(t*2.7-i*.52)*idle-4*l+4*w-6*S(.42,.6,z)*(1-S(.72,.94,z))+3*f)
 }
}
function lion(c){
 const {put:p,move:v,x,t,gait,idle,S}=c
 const {load:w,send:q,back:r,fold:j,rise:e,d,a,l,b,h,f,m,g,arc}=cycle(c)
 const spring=arc(.337,.545,.608,.787),turn=37*w-34*q+9*r
 v[1]+=.035*b+.041*Math.abs(Math.sin(gait))*d-.097*w+.123*spring-.048*r+.1*e-.1*j-.11*f
 v[2]+=.044*q-.04*w-.06*h
 p('Root',13*d+6*a-9*h+18*f,-5*l,-14*l+11*w-10*q+15*h)
 p('Hips',8*w+6*r,turn*.29)
 p('Spine',8*j+9*w+5*q-8*e+10*g,turn*.35,6*w)
 p('Chest',-11*spring-13*h+9*f-9*m,turn*.36)
 p('Neck',-9*d+6*b-7*w+8*r,-.49*turn,-5*l)
 p('Head',-7*e+12*f-6*m,-.21*turn)
 p('Bloom',-9*r+7*m+6*h,5*b+9*w-11*r,8*l+9*e)
 for(const side of [-1,1]){
  const z=side<0?'.R':'.L',front=side>0,step=side*Math.sin(gait)*d
  p('Arm'+z,16*step+(front?-19*w+44*q:-37*w+32*q)-28*j-27*g-39*m,side*(front?21*w-19*q:9*q),side*(16*e+13*spring+24*m+9*h))
  p('Forearm'+z,-13*d-39*w-24*r-19*g+9*q-14*m)
  p('Hand'+z,-14*w+8*q+10*r,side*9*e)
  p('Leaf'+z,12*step-17*w+19*arc(.52,.65,.72,.86),side*19*r,side*15*m)
  p('Thigh'+z,-31*step-28*w-16*r-17*j+side*17*q-10*g)
  p('Shin'+z,Math.max(0,29*step)+36*w+18*r+21*j+13*spring)
  p('Foot'+z,15*step-17*w-9*r+11*f)
 }
 p('Bud',-17*r+8*b,14*w-11*q,12*m)
 for(let i=0;i<4;i++)p('Tail'+i,4*Math.sin(t*4-i*.6)*idle+6*e-4*r,-6*w+7*q-5*l+3*b)
}
function spore(c){
 const {put:p,move:v,idle,t}=c
 const {load:w,send:q,back:r,fold:j,rise:e,d,a,l,b,h,f,m,g,arc}=cycle(c)
 const spring=arc(.345,.51,.58,.787)
 v[1]+=.06*b+.12*e-.083*j-.105*w+.127*spring-.061*r+.074*m-.092*h
 v[2]+=-.08*w+.082*q-.06*r-.106*h
 p('Root',8*d+6*a-13*h+27*f,-10*l, -21*l+7*b-14*w+16*r+17*f)
 p('Body',-13*w+10*q+7*b-13*e,9*w-11*q)
 p('Crown',10*d+11*r+12*h-9*e,5*b,10*l)
 p('Base',-5*d-6*r-4*b)
 p('Fuzz',-9*q+9*r+6*d,-8*l,6*b)
 p('Face',-4*b-4*q+5*m)
 p('Pulse',.19*w+.12*j+.12*h+.092*r-.084*q-.07*e+.06*g-.035*b+.19*f,.14*q-.062*w-.07*r+.05*d)
}
export function stretch13(m,p,name,body){
 if(name!=='Body')return
 const [s,z]=body.Pulse??[0,0],y=1-s,depth=1+z+s*.33
 const a=new T.Matrix4().makeScale(1/(y*depth),y,depth)
 a.setPosition(p.clone().sub(p.clone().applyMatrix4(a)));m.multiply(a)
}
function robot(c){
 const {put:p,move:v,idle,t,gait}=c
 const {load:w,send:q,back:r,fold:j,rise:e,d,a,l,b,h,f,m,g}=cycle(c)
 const twist=-29*w+32*q
 v[1]+=.018*b+.036*d*Math.abs(Math.sin(gait))-.063*w-.035*g+.087*e-.07*j-.085*f
 v[2]+=.031*q-.039*r-.046*h
 p('Root',10*d+5*a+4*q-10*h+22*f,-4*l,-13*l-8*w+7*r+18*f)
 p('Hips',8*w+5*j,twist*.23)
 p('Spine',4*q+6*g-9*m,twist*.33,5*e)
 p('Chest',-7*e-11*h+11*r,twist*.44)
 p('Cannon',-9*m+9*r)
 p('Neck',-8*d-8*r+6*h,-.52*twist,5*l)
 p('Head',-6*a+7*m+9*f,-.31*twist,3*b)
 for(const side of [-1,1]){
  const R=side<0,z=R?'.R':'.L',step=side*Math.sin(gait)*d
  p('Thigh'+z,-27*step-18*w-13*j+side*13*q-12*g)
  p('Shin'+z,Math.max(0,26*step)+29*w+16*j+11*r)
  p('Foot'+z,9*step-11*w+5*a)
  p('Arm'+z,17*step+(R?-16*w+49*q:-32*w+24*q)-26*j-16*g-38*m-(R?11:64)*e,side*6*r-side*17*q,side*(13*m+16*e+8*h+9*w))
  p('Forearm'+z,-12*d-(R?12:21)*w-22*r-17*g-28*m-17*e+11*f)
  p('Hand'+z,-7*w+9*q+9*r,side*15*m)
  for(let i=0;i<3;i++)p('Finger'+i+z,(i===0?-1:1)*(14*w-9*q+10*m-7*g),side*(i-1)*8*e)
 }
}
export function light13(o,point){
 const k=o.actor.code,dragon=k===14943837,lion=k===15341821,spore=k===11747708
 const nodes=[],color=dragon?0x7ae3ff:lion?0xfff997:spore?0xafffff:0x9fffd9
 const mat=new T.MeshBasicMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,color})
 const geo=new T.TorusGeometry(1,.038,6,34),dust=new T.OctahedronGeometry(1)
 for(let i=0;i<12;i++){
  const m=new T.Mesh(i===0?geo:dust,mat)
  m.visible=false;nodes.push(m);o.add(m)
 }
 let alpha=1
 return {fade(a){alpha=a},update(t,x,magic,entry,fall,hurt){
  const smooth=T.MathUtils.smoothstep
  const arrive=smooth(entry,.07,.43)*(1-smooth(entry,.62,1.17))
  const shot=spore||lion||dragon?smooth(x,.36,.578)*(1-smooth(x,.603,.715)):0
  const power=Math.max(magic,arrive*.74,shot*.63)
  const lit=power>.005&&!o.clean983&&alpha>.001&&!fall&&!hurt
  mat.opacity=power*alpha*.76
  const p=lit?point(x>0?o.perform983.spec.lead:dragon?'Core':lion?'Face':spore?'Top':'Opening'):null
  nodes.forEach((n,i)=>{
   n.visible=lit
   if(!lit)return
   n.position.copy(p)
   if(!i){
    n.visible=!lion&&!spore
    n.scale.setScalar((dragon?.074:.119)*(.75+.25*power))
    return
   }
   const b=i*2.4+t*(dragon?4:1.7),q=(i*.292+t*1.27)%1
   const radius=shot?.046+.055*q:.09+.18*(dragon||!lion&&!spore?1-q:q)
   n.position.x+=radius*Math.cos(b);n.position.y+=radius*Math.sin(b)+(lion||spore?.17*q:0)
   n.position.z+=shot?-.17*q:.057*Math.cos(3*b)
   n.scale.setScalar(.014*Math.sin(Math.PI*q));if(lion)n.scale.y*=1.9
  })
 },dispose(){for(const n of nodes)n.removeFromParent();geo.dispose();dust.dispose();mat.dispose()}}
}
