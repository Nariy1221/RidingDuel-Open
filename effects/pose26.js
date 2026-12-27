import * as T from 'three'
export const pose26={52687916:dragon,50321796:dragon,70780151:demon,74860293:destroyer}
const sin=Math.sin
function drive(c){
 const {t,x,idle,speed,turn,accel,magic:m,guard,fall:f,hurt:h,S}=c
 const pulse=(a,b,d,e,v=x)=>S(a,b,v)*(1-S(d,e,v))
 const w=pulse(.02,.32,.395,.55),q=pulse(.38,.569,.63,.79),r=pulse(.61,.704,.723,.94)
 return {w,q,r,m,h,f,pulse,l:turn*idle,v:speed*idle,a:accel*idle,b:sin(3*t)*idle,g:guard*(1-q)}
}
function dragon(c){
 const {k,t,x,put,move,idle}=c,{w,q,r,m,h,f,pulse,l,v,a,b,g}=drive(c)
 const tri=k===52687916,z=tri?1:2.25
 move[0]=z*(.025*l+.034*h);move[1]=z*(.016*b+.033*w+.062*m-.022*q-.07*f)
 move[2]=z*(.019*a-.054*w+.064*q-.029*r-.069*h)
 put("Hips",-(tri?6:14)*q-4*v+6*a+3*v-9*w-3*q-7*r-13*h+23*f,9*l+4*b+8*h,-26*l-18*f)
 put('Spine',-6*w-11*m+2*q+4*g-8*h,-6*l,6*l)
 put(tri?'Spine1':'Spine2',-5*w+4*q-5*m+7*r,3*b,0)
 for(let i=0;i<(tri?5:7);i++){
  const delay=.044*i
  put(tri?'tail_0'+(i+1):'Tail'+(1+2*i),3*sin(3*t-.62*i)*idle+6*pulse(.11,.31,.38,.58,x-delay)-7*pulse(.4,.56,.62,.8,x-delay)+3*h+3*f,6*sin(2.9*t-.53*i)*idle-6*l+4*a,2*b)
 }
 for(const s of [-1,1]){
  const side=s>0?'Left':'Right'
  const flap=sin(t*(3.7)+.17*s)*idle*(1-.52*v)
  put(side+'_wing_01',-10*w+9*q+8*r+6*h,s*(-17*w+26*q-15*r-14*m+8*g),s*(17*flap+21*w+5*q+19*r+19*m-17*h-32*f)+11*l)
  put(side+'_wing_02',0,s*(12*v+14*q),s*(10*sin(3.7*t-.8)*idle+16*w-17*q-19*f))
  put(side+'Arm',-13*w+18*q-15*m+14*v+11*g,s*(10*q-9*w),s*(7*b+13*m-12*h))
  put(side+'Forearm',-18*w+12*q-16*g+12*f,-s*9*m)
  put(side+'UpLeg',15*v-12*w+19*q+9*a+12*s*l-18*h+13*f,4*s*w,s*(9*m+7*w))
  put(side+'Leg',11*w-14*q+9*r+16*h+7*s*b)
  put(side+'Foot',-12*v+9*w-15*q+12*f)
 }
 if(tri){
  for(const s of [-1,0,1]){
   const first=s<0?'R_':s?'L_':'',ns=s<0?[1,2,3]:s?[1,2,3,4]:[1,2,4,5,6]
   const load=pulse(.053,.29,.375,.53,x-.033*s),fire=pulse(.4,.561,.628,.764,x-.023*s)
   ns.forEach((n,i)=>put(first+'neck_0'+n,(-13*load+-3*fire+9*r-9*m-7*a-6*v-9*h+14*f)/ns.length+(i===0?-9:i===ns.length-1?9:0)*(load+fire)+1.9*idle*sin(3*t-.55*i+s),s*(6*load+3*fire+7*m)+3*l+1.45*idle*sin(2*t+s*2-.42*i),-s*(3*load+3*m)))
   put(s?s<0?'Mandible.R':'Mandible.L':'neck_07',24*pulse(.18,.46,.636,.76,x-.018*s)+12*m+13*h)
  }
 }else{
  for(let i=0;i<6;i++){
   const u=x-.029*i
   put(i?'Neck'+i:'Neck',(i<3?-8:5)*pulse(.035,.24,.31,.49,u)+(i<3?6:-5)*pulse(.32,.449,.52,.66,u)+3.3*idle*sin(3.6*t-.52*i)-3*v-4*m+4*f,4*idle*sin(2.4*t-.49*i)+3*l+(i<3?7:-5)*(w-q),4*l)
  }
  put('Neck6',26*pulse(.25,.48,.632,.753)+13*m+15*h)
 }
}
function demon(c){
 const {put,move,idle,t,x}=c,{b,w,q,r,l,v,a,h,f,g,m,pulse}=drive(c)
 const slash=pulse(.441,.616,.641,.802)
 move[0]=.046*w-.024*q+.03*h;move[1]=.019*b+.053*m-.034*w+.019*q-.087*f;move[2]=.068*q-.057*w-.056*h
 put('kosi',13*v+7*a+13*q-11*w+18*f,-19*w+12*q+7*l,-23*l+8*w+26*f)
 put('hara',-9*w+8*q-13*m-9*h,-16*w+14*q+7*r,6*w-11*q)
 put('mune',-11*h-9*m+7*g,-9*w+11*q+8*h,8*r)
 put('atama',-11*q-8*v+13*f+4*b,32*w-29*q-9*l,6*m)
 for(const s of [-1,1]){
  const d=s===1?'l_':'r_',p=s<0?slash:-.44*q
  put(d+'kata',0,-s*12*q,s*8*m)
  put(d+'jyouwan',s<0?27*w-45*p+19*r:-18*w+32*q,-s*(-14*w+9*p),s*(27*w+13*m+9*b-15*h))
  put(d+'kawan',-21*w-10*p+19*r-26*g-12*m+22*f,s*(18*w-17*p),s*(8*h+14*m))
  put(d+'momo',s*(13*q-15*w+5*b)+15*v+9*a+18*f,3*l,s*(7*m+11*w))
  put(d+'sune',13*w-14*q+13*h+11*g)
  put(d+'asikubi',-12*v+9*b-14*q)
  for(let j=1;j<=4;j++)put(d+'wing'+j,2*b,s*(6*v+7*q-7*m),s*(8*idle*sin(4*t-.7*j)+7*w-11*q+9*r+7*m-12*f-7*h)+4*l)
 }
 for(let i=1;i<=5;i++)put('o'+i,4*b+5*w-6*q+6*f,8*idle*sin(3*t-.6*i)-8*l-9*w+9*pulse(.41,.579,.64,.831,x-i*.032),3*m)
}
function destroyer(c){
 const {put,move,x}=c,{b,w,q,r,l,v,a,h,f,g,m,pulse}=drive(c)
 move[1]=.01*b-.054*w+.036*m-.032*r-.12*f;move[2]=-.061*w+.083*q-.06*h
 put('kosi',8*v+7*a+8*w+7*q-14*h+19*f,9*w-11*q+8*l,-19*l-23*f)
 put('mune',-17*w+9*q-11*r-10*m+13*f,14*w-8*q+9*h,4*b)
 put('atama',11*w-13*q-8*v+9*r+17*f,-19*w+16*q-5*l)
 for(const s of [-1,1]){
  const d=s>0?'l_':'r_',p=pulse(.36,.535,.623,.773,x-.024*s),j=pulse(.404,.569,.641,.811,x+.022*s)
  put(d+'kata',-6*w,s*(13*w-26*p),s*11*m)
  put(d+'ude1',11*w-7*p,s*(18*w-34*p+13*r),s*(4*b+16*m-8*w-9*h-29*f))
  put(d+'ude2',0,s*(-14*g-8*p),s*(12*w+6*r))
  put(d+'ude3',-9*w,s*(-27*w-11*p+15*m),s*9*w)
  put(d+'tekubi',8*w+8*r,s*13*p,s*13*m)
  put(d+'sude',12*w-23*j+10*r,s*(22*w-40*j),s*(6*b-17*w-8*m+11*f))
  put(d+'sude2',-13*w-9*j-9*g,-s*(27*w+9*j-17*r),s*12*m)
  put(d+'wing',14*w-21*q+12*r,s*(14*q-17*m),s*(7*b+12*w+18*m-21*f))
  put(d+'momo',13*v+11*a+s*(16*q-12*w+6*l)-23*w-18*f,0,s*(12*w+7*g))
  put(d+'sune',38*w+14*r+21*f+11*h-12*s*q)
  put(d+'tumasaki',-19*w-14*v+7*s*q-8*r)
 }
}


const ports={
 52687916:['Jaw','Jaw.L','Jaw.R'],50321796:['Jaw'],
 70780151:['Claw.R','Claw.L','Core'],74860293:['Fist.R','Fist.L','SmallFist.R','SmallFist.L']}
export function light26(o,point){
 const k=o.actor.code,keys=ports[k],group=new T.Group(),geo=new T.OctahedronGeometry(1)
 const mat=new T.MeshBasicMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending})
 o.add(group)
 const parts=Array.from({length:keys.length*7},()=>{const n=new T.Mesh(geo,mat);group.add(n);return n})
 let power=0;return {fade(v){mat.opacity=v*power},update(t,x,m,e,f,h,clip,u){
  const s=o.perform983.spec,amp=Math.max(m,T.MathUtils.smoothstep(x,.18,.48)*(1-T.MathUtils.smoothstep(x,.514,.627)),clip==='Summon'?T.MathUtils.smoothstep(e,1.9,3)*(1-T.MathUtils.smoothstep(e,4,6))*.44:0)
  group.visible=!o.clean983&&amp>.001&&!h&&!f
  if(!group.visible)return
  mat.color.setHex(s.color);mat.opacity=power=.81*amp
  const z=k===50321796?2.5:1
  keys.forEach((key,j)=>{
   const p=point(key)
   for(let i=0;i<7;i++){
    const a=i*Math.PI/3+2.7*t+j,rad=z*(i?.047+.046*m:0)*amp,n=parts[j*7+i]
    n.position.copy(p).add(new T.Vector3(rad*Math.cos(a),rad*sin(a),rad*.53))
    n.scale.setScalar(z*amp*(i?.007:.026));n.scale.y*=1.8;n.rotation.set(.5,a,a)
   }
  })
 },dispose(){group.removeFromParent();geo.dispose();mat.dispose()}}
}
export function rays26(fx,o,goal,age){
 if(age<-.24||age>.19)return
 const k=o.actor.code,fists=k===74860293,r=o.scale.x*(k===50321796?2.56:1),color=o.perform983.spec.color
 const S=(a,b)=>T.MathUtils.smoothstep(age,a,b)
 ports[k].forEach((key,i)=>{
  const p=o.localToWorld(o.perform983.point(key)),dir=goal.clone().sub(p).normalize(),side=new T.Vector3(0,1,0).cross(dir).normalize(),up=dir.clone().cross(side)
  const u=S(-.226+i*.024,0),a=S(-.24+i*.024,-.167+i*.024)*(1-S(0,fists?.069:.17))
  if(!a)return
  const curve=v=>p.clone().lerp(goal,v).addScaledVector(side,(i%2?1:-1)*r*(fists?.155:0)*sin(v*Math.PI)).addScaledVector(up,(i<2?1:-1)*r*(fists?.076:0)*sin(v*Math.PI))
  const q=curve(u)
  if(fists){
   for(let j=0;j<8;j++){
    const b=Math.max(0,u-.42*(j+1)/8),c=Math.max(0,u-.42*j/8)
    if(c>b)fx.ray(curve(b),curve(c),(.027-j*.003)*r,color,a*.83)
   }
   const size=new T.Vector3(.031,.027,.036).multiplyScalar(r)
   fx.piece('orb',q,size,color,.81*a,dir)
   for(let j=-1.5;j<2;j++)fx.piece('orb',q.clone().addScaledVector(side,j*.014*r).addScaledVector(dir,.025*r),size.clone().multiplyScalar(.36),0xffedd9,a,dir)
   fx.piece('orb',q.clone().addScaledVector(up,-.019*r),size.clone().multiplyScalar(.55),0xffcdaa,a,dir)
  }else{
   const w=r*(i?.013:.021),start=p.clone().lerp(goal,S(.018,.17))
   fx.ray(start,q,w,color,.79*a);fx.ray(start,q,w*.39,0xf5ffff,.96*a)
   fx.piece('ice',q,new T.Vector3(w*1.53,w*1.53,w*4),color,a,dir)
   fx.glow(p,w*3.4,.77*a,color)
  }
 })
}
