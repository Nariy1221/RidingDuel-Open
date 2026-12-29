import * as T from 'three'
const S=(a,b,t)=>T.MathUtils.smoothstep(t,a,b)
const thrustLead=.145
export function warrior(root,tracks){
 const data=root.actor
 const fx=new T.Group()
 const ring=new T.TorusGeometry(.1,.005,6,36)
 for(const color of [0xffbb35,0xfff6cf])fx.add(new T.Mesh(ring,new T.MeshBasicMaterial({color,transparent:true,depthWrite:false,blending:T.AdditiveBlending})))
 root.add(fx)
 let phase,v,load,bank,look,fast,delay,age,power
 function reset(i=0){
  phase=(i*.17)%1;v=null;load=bank=look=fast=power=0;age=9;delay=Array(5).fill(0);fx.visible=false
 }
 reset()
 function step(dt,input,gain){
  const rate=dt>0?T.MathUtils.clamp((input.speed-(v??input.speed))/dt/85,-1,1):0
  v=input.speed
  fast=T.MathUtils.damp(fast,S(35,245,v),5,dt)
  phase=(phase+dt*(.84+.39*fast+.14*Math.abs(load))/data.period)%1
  load=T.MathUtils.damp(load,rate,7,dt)
  look=T.MathUtils.damp(look,T.MathUtils.clamp(input.steer+Math.tanh(input.bend*120),-1,1),11,dt)
  bank=T.MathUtils.damp(bank,look,6,dt)
  for(let i=4;i>=0;i--)delay[i]=T.MathUtils.damp(delay[i],i?delay[i-1]:bank,11,dt)
  age+=dt
  if(gain>0){power=Math.min(1,gain/1200);age=0}
 }
 function fist(){
  const [i,j]=data.knuckle
  return new T.Vector3().fromBufferAttribute(tracks[i].pos,j)
 }
 function finish(clip){
  fx.visible=!clip&&age<.92
  if(!fx.visible)return
  fx.position.copy(fist())
  fx.quaternion.copy(root.quaternion).invert()
  for(const [i,m] of fx.children.entries()){
   const t=S(i*.12,.76+i*.16,age)
   m.scale.setScalar((.21+1.16*t)*(.8+.6*power))
   m.rotation.x=.8*Math.cos(age*7+i*2)
   m.rotation.y=.6*Math.sin(age*8+i*2)
   m.material.opacity=(1-t)*S(0,.07,age)
  }
 }
 // Retain both turns. The old contact at 92.8 tracked the scarf.
 function map(u){
  const peak=100/160
  return u+(peak-.58)*S(.17,.58,u)*(1-S(.58,.79,u))
 }
 function contact(goal,t){
  const w=S(-.48,-.025,t)*(1-S(.065,.52,t))
  if(!w)return
  const size=root.scale.x,reach=new T.Vector3(...data.reach)
  const aim=Math.atan2(reach.y,reach.z)-Math.asin(T.MathUtils.clamp((goal.y-.5)/size/reach.length(),0,.85))
  root.rotateX(T.MathUtils.clamp(aim,-.28,.55)*w)
  reach.lerp(fist(),S(-.012,0,t)*(1-S(.05,.135,t)))
  const end=goal.clone().sub(reach.multiplyScalar(size).applyQuaternion(root.quaternion))
  const push=1-S(-thrustLead,0,t)+S(.045,.36,t)
  end.add(new T.Vector3(0,.06,-.24).applyQuaternion(root.quaternion).multiplyScalar(push*size))
  root.position.lerp(end,w)
  root.clearRoad(.03)
 }
 function dispose(){ring.dispose();for(const o of fx.children)o.material.dispose()}
 const mats=Array.from({length:30},()=>new T.Matrix4()),angles=new T.Euler()
 function apply(p,guard,u,clip,fade){
  const w=(1-guard)*(clip==='Attack'?1-S(0,.17,u)+S(.79,1,u):clip==='Summon'?fade:clip==='Hit'?1-S(0,.24,u)+S(.55,1,u):clip?0:1)
  const sweep=clip==='Attack'?S(.52,.575,u)*(1-S(.618,.712,u)):0
  if(!w&&!sweep)return null
  function turn(i,parent,x=0,y=0,z=0){
   const m=mats[i],k=i*12,a=p[k+3],b=p[k+7],c=p[k+11]
   m.makeRotationFromEuler(angles.set(x,y,z,'YXZ'))
   const e=m.elements
   m.setPosition(a-e[0]*a-e[4]*b-e[8]*c,b-e[1]*a-e[5]*b-e[9]*c,c-e[2]*a-e[6]*b-e[10]*c)
   if(parent)m.premultiply(mats[parent])
  }
  const pull=S(0,.18,age)*(1-S(.23,.51,age)),snap=S(.21,.34,age)*(1-S(.38,.88,age))
  const tilt=(.05+.24*fast+.15*load)*w,roll=bank*w
  turn(23,0,tilt*.52,0,.24*roll)
  turn(3,23,tilt*.48,.08*roll,.11*roll)
  turn(4,3,w*(.09*pull-.12*snap),w*(.25*pull-.22*snap))
  turn(13,4,-tilt*.68,.17*look*w,-.2*roll)
  turn(14,13,-tilt*.19)
  for(const i of [5,15]){
   const side=i===5?1:-1
   turn(i,4,.28*tilt+w*(i===15?.34*pull-.88*snap:.15*snap),0,side*(.1*tilt+.12*snap*w)-.16*roll)
   turn(i+1,i,-.24*tilt-w*(i===15?.64*pull+.37*snap:0))
   turn(i+2,i+1)
   for(let k=0;k<3;k++)turn(i+3+k,k?i+2+k:4,-.28*tilt+.04*w*Math.sin(phase*12.566-k+side),-.16*w*delay[2+k]+(i===5?.52*sweep:0),-.11*roll)
   turn(i+6,4,-tilt*.4)
   turn(i+7,i+6,0,i===15?-1.08*sweep:0)
  }
  for(const i of [24,27]){
   turn(i,23,.35*tilt+.08*w*load,-.09*roll,(i===24?1:-1)*.18*tilt)
   turn(i+1,i,.14*w*load)
   turn(i+2,i+1,-.13*w*load)
  }
  return mats
 }
 return {thrustLead,apply,step,reset,map,fist,finish,contact,dispose,get phase(){return phase}}
}

 // Pick one indexed point on the visible defender. Follow its deformation
 // through contact without modifying the defender or holding its geometry.
export function surface(target,goal,t,state){
  if(t<-.21||t>.28)return
  if(!target.actor){
   if(state.point923)goal.lerp(state.point923,1-S(.01,.28,t))
   return
  }
  target.updateWorldMatrix(true,true)
  const q=new T.Vector3(),meshes=target.children[0].children
  if(!state.surface923){
   let best=Infinity
   for(const [k,m] of meshes.entries()){
    const p=m.geometry.attributes.position,idx=m.geometry.index
    if(!idx)continue
    const near=goal.clone().applyMatrix4(m.matrixWorld.clone().invert())
    for(let i=0;i<idx.count;i++){
     const j=idx.getX(i),distance=q.fromBufferAttribute(p,j).distanceToSquared(near)
     if(distance<best){best=distance;state.surface923={k,j}}
    }
   }
  }
  if(state.surface923){
   const {k,j}=state.surface923,m=meshes[k]
   if(m&&j<m.geometry.attributes.position.count)
    goal.lerp(q.fromBufferAttribute(m.geometry.attributes.position,j).applyMatrix4(m.matrixWorld),S(-.21,-.026,t)*(1-S(.01,.28,t)))
  }
  state.point923=goal.clone()
 }
