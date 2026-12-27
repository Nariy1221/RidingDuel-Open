import * as T from 'three'
export const pose32={7391448:ride,9365703:ride,97021916:ride,36472900:ride}
// These deltas use the current Wii pivots. At extension the original pose has full control.
function ride(c){
 const {names,k,t,x,S,idle,turn,accel,speed,magic,guard,hurt,fall,away,clip,enter,put,move}=c
 const death=clip==='Death',gate=idle*(death?0:1),g=guard*gate,m=magic*(1-S(.01,.19,x)),h=death?0:hurt,f=away?fall:0
 const l=turn*gate,a=accel*gate,v=speed*gate,beat=Math.sin(3.6*t)*gate
 const bone=(i,...args)=>put(names[i],...args)
 const side=[-1,1]
 if(k===7391448){
  bone(0,4*v+3*a-11*h+8*f,-8*l+13*h,-15*l+8*h)
  bone(14,5*a+11*g-8*m,9*l-18*m,4*l)
  bone(16,6*g-7*h,10*m-12*h,4*h)
  bone(27,-5*v-7*g-3*a+9*m,9*l+8*m)
  for(const d of side){
   const left=d>0
   bone(left?11:45,-8*g-8*a+8*d*l,0,d*4*g)
   bone(left?12:46,13*g+8*a-6*d*l)
   bone(left?8:42,8*v+4*beat,7*l,d*(6*v+7*a))
   bone(left?26:41,8*v-9*h,d*6*l,d*(6*beat+7*m))
  }
  bone(4,11*v+7*a+6*beat)
  bone(29,13*v+7*a,11*l)
  move[1]=-.042*g-.019*m;move[2]=-.062*h
 }else if(k===9365703){
  bone(0,9*v+7*a-14*h,11*l+10*h,-22*l+12*h)
  bone(9,8*v+17*g+11*m,-14*m+6*l,-6*h)
  bone(11,-6*h+4*a,8*m)
  bone(17,-13*v-6*a-9*g-6*m,-12*l)
  for(const d of side){
   const left=d>0
   bone(left?5:26,-11*v-19*g-16*m+10*d*l,5*d*m,d*(7*v+5*g))
   bone(left?6:27,13*v+31*g+19*m-9*d*l)
   bone(left?7:28,-9*v-13*g-9*m,9*l)
   bone(left?13:20,16*v+12*a+d*(16*m+7*l)-8*h,0,d*(9*l+6*v))
   bone(left?14:21,-13*m-11*g+8*h)
  }
  move[1]=-.052*g-.057*m;move[2]=-.08*h
 }else if(k===97021916){
  bone(0,5*v-15*h+9*f,11*l+13*h,-17*l+9*h)
  bone(3,9*g+4*a-9*m,-8*l+6*beat)
  bone(10,-6*v-4*a+12*h,-7*l)
  for(const d of side){
   const left=d>0
   bone(left?18:30,-16*g+8*v-13*m+14*h,d*(11*g+8*m),d*(9*m+7*a))
   bone(left?19:31,-13*g+7*h-7*m)
  }
  move[1]=.022*beat-.04*g+.035*m;move[2]=-.087*h
 }else{
  bone(0,8*v+4*a-16*h,8*l+14*h,-17*l+11*h)
  bone(3,12*g+9*m+4*beat,4*l)
  bone(6,-9*v-4*a+10*g+14*m+14*h,9*l)
  bone(8,14*v+9*a+7*beat+12*h,7*l)
  bone(9,8*m+9*h)
  bone(19,7*beat-11*v+16*h,19*l+6*beat)
  for(const d of side){
   const left=d>0
   bone(left?4:10,13*v-9*h,d*(7*g+9*m),d*(37*m+23*g+12*h+9*v)+9*l)
   bone(left?5:11,-8*v,d*(6*beat+19*m+14*g))
   bone(left?13:16,-13*g-6*v+7*d*l,0,4*d*g)
   bone(left?14:17,17*g+5*v)
  }
  move[1]=-.042*g+.047*m;move[2]=-.1*h
 }
}

const V=(...xyz)=>new T.Vector3(...xyz)
const S=(a,b,x)=>T.MathUtils.smoothstep(x,a,b)
export function light32(o,point){
 const k=o.actor.code,g=new T.Group(),color=({7391448:0xffac4b,9365703:0x77ddff,97021916:0xbc89ff,36472900:0xffb99d})[k]
 const spark=new T.OctahedronGeometry(1),ring=new T.TorusGeometry(1,.024,5,40)
 const trail=new T.CylinderGeometry(1,1,1,6).rotateX(Math.PI/2),axis=V(0,0,1)
 const mat=new T.MeshBasicMaterial({color,transparent:true,depthWrite:false,blending:T.AdditiveBlending})
 const meshes=Array.from({length:16},(_,i)=>{const a=new T.Mesh(i<9?trail:i<12?ring:spark,mat);g.add(a);return a})
 o.add(g)
 let fade=1,alpha=0
 return {fade(v){fade=v;mat.opacity=fade*alpha},dispose(){g.removeFromParent();mat.dispose();spark.dispose();ring.dispose();trail.dispose()},
 update(t,x,m,e,f,h,clip){
  const s=o.perform983?.spec
  g.visible=false
  if(!s||o.clean983||f||clip==='Death')return
  const shot=S(s.hit-(k===7391448?.15:.115),s.hit-.025,x)*(1-S(s.hit+.02,s.hit+.103,x))
  alpha=.69*Math.max(m,shot)
  if(alpha<.001)return
  mat.opacity=fade*alpha;g.visible=true
  for(const a of meshes)a.visible=false
  const base=point()
  if(shot&&s.trail32){
   const path=s.trail32,index=x<s.hit?x*s.key/s.hit:s.key+(x-s.hit)*(path.length-1-s.key)/(1-s.hit)
   let last=base
   for(let i=0;i<9;i++){
    const u=Math.max(0,index-(i+1)*(k===7391448?.48:.35)),n=Math.floor(u)
    const p=V().fromArray(path[n]).lerp(V().fromArray(path[Math.min(n+1,path.length-1)]),u-n)
    const a=meshes[i],dir=p.clone().sub(last),len=dir.length(),w=(k===7391448?.011:.024)*(1-i/10)
    a.position.copy(last).lerp(p,.5);a.scale.set(w,w,len);a.quaternion.setFromUnitVectors(axis,dir.normalize());a.visible=len>.001
    last=p
   }
  }
  if(m||k===97021916){
   const origin=k===7391448?point('Belt'):k===9365703?point('Wheel.L'):k===36472900?point('Bell'):m?point('Core'):base
   for(let j=0;j<3;j++){
    const a=meshes[9+j],rad=m*(.2+.12*j)+(1-m)*(.057+.037*j)
    a.visible=true;a.position.copy(origin);a.scale.setScalar(rad)
    if(k===9365703){a.position.copy(point(j%2?'Wheel.L':'Wheel.R'));a.rotation.set(0,1.57,t*8);a.scale.multiplyScalar(.41)}
    else if(k===7391448){a.rotation.set(1.31,.26*Math.cos(t*9+j),.2);a.position.y+=.12*(j-1)}
    else a.rotation.set(.18*Math.sin(t*5+j),.32*Math.sin(t*4+j),t*3)
   }
  }
  if(shot)for(let i=12;i<16;i++){
   const a=meshes[i],ang=i*1.57+t*18
   a.visible=true;a.position.copy(base).add(V(.044*Math.cos(ang),.044*Math.sin(ang),-.023))
   a.scale.set(.009,.009,.046);a.rotation.set(.42*Math.sin(ang),.42*Math.cos(ang),0)
  }
 }}
}
export function wave32(fx,o,goal,age){
 if(age<-.32||age>.2)return
 const r=o.scale.x,rig=o.perform983,p=o.localToWorld(rig.point()),dir=goal.clone().sub(p).normalize()
 const amp=S(-.32,-.15,age)*(1-S(.01,.2,age))
 for(const n of ['Tine1','Tine2']){
  const tip=o.localToWorld(rig.point(n))
  fx.glow(tip,.064*r,amp,0xffda70)
 }
 for(let i=0;i<5;i++){
  const u=S(-.18+i*.022,i*.024,age),a=p.clone().lerp(goal,u),rad=r*(.065+.081*u+.016*i)
  fx.piece('ring',a,V(rad,rad,rad),i%2?0x7eeaff:0xdd7aff,amp,dir)
 }
}
