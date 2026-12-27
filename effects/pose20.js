import * as T from 'three'
export const pose20={13708425:chime,40583194:coil,77087109:chime,14778250:trick,74093656:jab}
function rhythm(c){
 const {x,t,idle,S,enter,speed,turn,accel,hurt:h,fall:f,magic:m,guard,k}=c
 const peak=({13708425:.6,40583194:.577,77087109:.621,14778250:.614,74093656:.603})[k]
 const arc=(a,b,d,e)=>S(a,b,x)*(1-S(d,e,x))
 const w=arc(.043,.308,.377,peak-.027),q=arc(.394,peak,peak+.018,.82),r=arc(peak,peak+.101,.757,.964)
 return {w,q,r,h,f,m,g:guard*(1-q),d:speed*idle,a:accel*idle,l:turn*idle,b:Math.sin(t*4.3)*idle,fold:1-S(.02,.51,enter),rise:S(.17,.49,enter)*(1-S(.53,1,enter)),arc}
}
function chime(c){
 const {put:p,move:v,t,x,idle,k}=c,clock=k===77087109,z=clock?-1:1
 const {w,q,r,h,f,m,g,d,a,l,b,fold:j,rise:e,arc}=rhythm(c)
 const tap=arc(.369,.514,.546,.68),twist=z*(-24*w+27*q-9*r)
 v[1]+=(clock?.014:.03)*b+.078*e-.057*j-.052*w+.026*tap-.035*g-.078*f
 v[2]+=-.07*w+.04*q-.056*r-.07*h
 p('Root',9*d+6*a+5*q-12*h+18*f,-4*l,-15*l+z*(7*w-6*q)+21*f)
 p('Hips',7*j+5*g,twist*.24);p('Spine',5*w+5*q-6*e+2*b,twist*.35)
 p('Chest',-9*w+8*q+7*j-7*m-12*h,twist*.41,-6*h)
 p('Neck',-6*d-5*q+4*w,-.42*twist,5*l);p('Head',5*b-5*m+16*f,-.28*twist)
 if(clock){
  p('Clock',-6*d-4*a+8*h-8*m,-.35*twist,-9*l-6*r)
  p('Minute',0,0,-58*w+74*tap-14*r-89*m+11*h+15*m*Math.sin(t*17))
  p('Hour',0,0,-5*w+9*tap-12*m)
 }
 for(const s of [-1,1]){
  const n=s<0?'.R':'.L',fork=s===-z,trail=Math.sin(t*5.7+s)*idle
  p('Hem'+n,17*d+7*a-8*q+12*r+5*trail,3*l,s*(8*e+5*h+6*m))
  p('Arm'+n,10*d+4*trail-18*j-25*g-16*m+(fork?-21*w-39*q:-43*w-(clock?32:30)*tap+16*q),s*(fork?8*w-16*q:19*w-(clock?35:64)*tap),s*(13*e+9*h+13*m+(fork?6*w:18*w-18*tap)))
  p('Forearm'+n,-13*idle-21*j-24*m-11*r+(fork?-29*w+12*q:-21*w+24*tap),s*(fork?-8*q:-22*tap))
  p('Hand'+n,(fork?8:16)*r+8*g-8*e,s*9*m)
 }
}
function coil(c){
 const {put:p,move:v,t,idle}=c,{w,q,r,h,f,m,g,d,a,l,b,fold:j,rise:e}=rhythm(c)
 v[1]+=.018*b-.048*w+.023*q-.042*r+.06*e-.054*j-.065*h
 v[2]+=-.075*w+.048*q-.071*r-.063*h
 p('Root',11*d+8*a+7*q-12*h+15*f,5*l,-13*l-6*w+10*q+13*f)
 p('Hips',6*w+8*j,11*w-13*q);p('Spine',6*g-7*m+4*b,8*w-10*q)
 p('Chest',-8*w+10*q-7*e+9*f,9*w-13*q)
 p('Orb',-6*d+10*w-11*r-8*e,8*l-16*w+22*r,7*b+12*m)
 p('Neck',-7*d+8*h,-12*w+17*q);p('Head',-6*m+7*f,-9*w+11*q)
 for(const s of [-1,1]){
  const n=s<0?'.R':'.L',L=s>0
  p('Hem'+n,18*d+9*r+4*Math.sin(t*5+s)*idle,8*l,s*(7*e+8*m+11*h))
  p('Arm'+n,8*d-19*j-17*g-13*m-21*e+(L?22*w-21*q:-29*w+26*q),s*(13*w-16*m-12*q),s*(22*e-16*g+9*h))
  p('Forearm'+n,-19*w+11*q-16*m, -s*(19*w+16*m))
  p('Hand'+n,9*w-11*q+12*r,s*11*e)
 }
}
function trick(c){
 const {put:p,move:v,t,idle}=c,{w,q,r,h,f,m,g,d,a,l,b,fold:j,rise:e}=rhythm(c)
 const twist=42*w-37*q+12*r
 v[1]+=.027*b+.081*e-.092*j-.065*w+.043*q-.063*h
 v[2]+=-.092*w+.04*q-.06*r
 p('Root',12*d+7*a-10*h+16*f,29*j,-17*l+12*w-9*q+24*f)
 p('Hips',8*w-8*e,twist*.27);p('Spine',7*q+5*g+5*j,twist*.38)
 p('Chest',-11*w+9*q-11*e-8*m+17*f,twist*.35)
 p('Neck',-9*d+7*w+6*h,-twist*.51);p('Head',3*b-6*q+8*r,-twist*.28,-6*m)
 for(const s of [-1,1]){
  const n=s<0?'.R':'.L',L=s>0
  p('Cape'+n,18*d+8*a+9*q-13*r+9*h+7*Math.sin(t*4+s)*idle,-twist*.42,s*(17*e-17*j-13*g+12*m+7*r))
  p('Arm'+n,(L?29*w-75*q:-31*w+19*q)+12*d-31*m-25*g-36*e, s*(L?22*w-15*q:-15*w+20*q),s*(31*e+17*m-12*j+9*r))
  p('Forearm'+n,-27*g-42*w-24*r-12*m+5*q)
  p('Hand'+n,12*w-5*q+19*r,11*s*e)
  for(let i=0;i<4;i++)p('Finger'+i+n,11*w-7*q+8*j,(i-1.5)*(5*e+4*q+4*m))
  p('Thigh'+n,10*d+s*(6*b+11*q-8*w),-twist*.18,s*(5*m+5*h))
  p('Shin'+n,12*d+9*r+9*j+9*f);p('Foot'+n,-5*a-8*r+6*b)
 }
}
function jab(c){
 const {put:p,move:v,gait}=c,{w,q,r,h,f,g,d,a,l,b,fold:j,rise:e,arc}=rhythm(c)
 const twist=-31*w+32*q-8*r
 v[1]+=.028*Math.abs(Math.sin(gait))*d-.08*w-.042*g+.082*e-.11*j-.074*f
 v[2]+=-.065*w+.036*q-.057*r-.064*h
 p('Root',12*d+5*a+8*q-11*h+13*f,3*l,-15*l+9*h+17*f)
 p('Hips',8*w+6*j,twist*.32);p('Spine',5*q+5*g+2*b,twist*.36)
 p('Chest',-7*w+9*q-8*e-12*h,twist*.32);p('Neck',-8*d+6*h,-.42*twist)
 p('Head',-8*q+7*r+10*f,-.36*twist)
 for(const s of [-1,1]){
  const n=s<0?'.R':'.L',R=s<0,step=s*Math.sin(gait)*d
  p('Thigh'+n,-33*step-21*w-26*j+s*(14*q-11*w)-12*g)
  p('Shin'+n,Math.max(0,37*step)+33*w+36*j+16*r+11*h)
  p('Foot'+n,14*step-12*w-16*j+5*a)
  p('Arm'+n,21*step-16*j-21*g+(R?36*w-48*q:-36*w+27*q),s*(12*w-11*q),s*(12*e+13*h+8*w))
  p('Forearm'+n,-17*d+(R?-41*w+47*q:-21*w-24*q)-17*r-18*g)
  p('Hand'+n,11*w+8*q-8*r)
 }
}
const vec=(...a)=>new T.Vector3(...a)
export function align20(k,name,m,mats,names,marks,x,S){
 const fire=k===13708425,clock=k===77087109
 if(!(fire||clock)||!['Fork','Mallet'].includes(name))return
 const right=fire?'.R':'.L',left=fire?'.L':'.R',fork=name==='Fork'
 const f=mats[names.indexOf('Hand'+right)],get=(n,a)=>vec().fromArray(marks.points[n].p).applyMatrix4(a)
 const grip=get('Grip'+(fork?right:left),m),axis=get(fork?'Tip':'Orb',m).sub(grip)
 const q=S(.28,.496,x)*(1-S(.662,.908,x)),t=S(.362,.507,x)*(1-S(.534,.695,x))
 const dir=vec(fire?.33:-.28,.18,1).normalize()
 const dst=fork?dir:get('Grip'+right,f).addScaledVector(dir,get('Tip',f).distanceTo(get('Grip'+right,f))*.7).sub(grip)
 const rot=new T.Quaternion().setFromUnitVectors(axis.normalize(),dst.normalize())
 const r=new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().slerp(rot,fork?q:t))
 r.setPosition(grip.clone().sub(grip.clone().applyMatrix4(r)));m.premultiply(r)
}
function plume(o){
 const geo=new T.BufferGeometry(),verts=[],colors=[],faces=[]
 const count=16,N=10,H=9
 const ramp=[0x980915,0xe12507,0xff6005,0xffaf09,0xffde22,0xffef60,0xfffcca].map(c=>new T.Color(c))
 for(let j=0;j<count;j++)for(let h=0;h<=H;h++)for(let i=0;i<N;i++){
  const n=verts.length/3,y=h/H
  verts.push(0,0,0)
  const a=Math.max(0,Math.min(6,(j<9?4.7:6.9)-4.61*y+.32*Math.sin(i*3+j)))
  const c=ramp[Math.floor(a)].clone().lerp(ramp[Math.ceil(a)],a%1)
  colors.push(c.r,c.g,c.b,Math.min(1,(1-y)*4.5)*.94)
  if(h<H){const m=n+(i===N-1?1-N:1);faces.push(n,m,n+N,m,m+N,n+N)}
 }
 const attr=new T.Float32BufferAttribute(verts,3)
 geo.setAttribute('position',attr);geo.setAttribute('color',new T.Float32BufferAttribute(colors,4));geo.setIndex(faces)
 const material=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,depthWrite:false})
 material.forceSinglePass=true
 const mesh=new T.Mesh(geo,material);mesh.frustumCulled=false;mesh.renderOrder=2;o.add(mesh)
 return {update(t,x,anchor,alpha,power){
  mesh.visible=alpha>.001
  if(!mesh.visible)return
  mesh.position.copy(anchor);material.opacity=alpha
  let v=0
  for(let j=0;j<count;j++){
   const angle=j*2.39996,inner=j>=9,sz=j===0?1:inner?.56:.77
   const z=j===0?0:inner?.168:.133,off=j*1.72
   const scale=sz*(.93+.16*Math.sin(8*t+off)+.08*Math.cos(15*t+off))
   for(let h=0;h<=H;h++){
    const y=h/H,wave=7*t-5*y+off,a=(.26+.84*Math.sin(Math.PI*Math.pow(y,.63)))*(1-y*.95)
    const r=(j===0?.189:inner?.079:.117)*a*power
    const rx=(Math.cos(angle)*z*(.2+1.6*y)+(.055*Math.sin(wave)+.035*Math.cos(1.73*wave))*y)*power
    const rz=(Math.sin(angle)*z*(.28+.64*y)-.105*y-.075*y*y+.036*Math.sin(1.3*wave)*y)*power
    const height=(scale*.688*y-.083+.063*Math.sin(wave)*y*y)*power
    for(let i=0;i<N;i++){
     const theta=i*2*Math.PI/N
     attr.setXYZ(v++,rx+r*Math.cos(theta),height,rz+r*Math.sin(theta))
    }
   }
  }
  attr.needsUpdate=true
 },dispose(){mesh.removeFromParent();material.dispose();geo.dispose()}}
}
export function light20(o,point){
 const k=o.actor.code,fire=k===13708425,force=k===40583194,timer=k===77087109,magician=k===14778250
 if(k===74093656)return
 const blaze=fire?plume(o):null,arcs=[]
 const mat=new T.LineBasicMaterial({color:0xffef61,transparent:true,depthWrite:false,blending:T.AdditiveBlending})
 if(force)for(let j=0;j<5;j++){
  const line=new T.Line(new T.BufferGeometry(),mat)
  line.geometry.setAttribute('position',new T.BufferAttribute(new Float32Array(45),3))
  line.frustumCulled=false;o.add(line);arcs.push(line)
 }
 const ring=new T.Mesh(new T.TorusGeometry(1,.048,6,42),new T.MeshBasicMaterial({color:fire?0xffb032:timer?0x6efff2:force?0xffe050:0xda98ff,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
 o.add(ring)
 let opacity=1
 return {fade(a){opacity=a},update(t,x,m,entry,fall,hurt){
  const S=T.MathUtils.smoothstep,alpha=o.clean983?0:opacity*(1-S(fall,.15,.89))
  const hit=S(x,.35,.55)*(1-S(x,.617,.744)),appear=S(entry,.08,.37)*(1-S(entry,.57,1.4))
  if(blaze)blaze.update(t,x,point('Flame'),alpha,1+.22*hit+.28*m+.13*appear-.16*hurt)
  const power=Math.max(hit,m,appear)
  ring.visible=alpha*power>.01
  if(ring.visible){
   ring.position.copy(point(x>0?o.perform983.spec.lead:timer?'Center':'Core'))
   ring.material.opacity=alpha*power*.72
   ring.scale.setScalar(timer&&!hit?.27+.048*m:magician?.048+.04*power:.059+.045*power)
  }
  mat.opacity=alpha*(.38+.59*power)
  for(const [j,line] of arcs.entries()){
   line.visible=alpha>.01&&(j<2||power>.04)
   if(!line.visible)continue
   const start=point(j<2?'Orb':'Emit.R'),end=point(j===0?'Emit.R':'Emit.L')
   const pos=line.geometry.attributes.position
   for(let i=0;i<15;i++){
    const u=i/14,phase=j*17+Math.floor(t*23)+i*29,amp=Math.sin(u*Math.PI)
    const a=start.clone().lerp(end,u)
    a.x+=(.045*Math.sin(phase)+(j===0?-.19:j===1?.2:0))*amp
    a.y+=(.046*Math.sin(phase*2.6)+.033*(j-2))*amp
    a.z+=(.065+.044*Math.sin(phase*3.3))*amp
    pos.setXYZ(i,a.x,a.y,a.z)
   }
   pos.needsUpdate=true
  }
 },dispose(){blaze?.dispose();ring.removeFromParent();ring.geometry.dispose();ring.material.dispose();mat.dispose();for(const n of arcs){n.removeFromParent();n.geometry.dispose()}}}
}
