import {Vector3,MathUtils as M} from 'three'
import {makeFX} from './weapon.js'
const V=(...v)=>new Vector3(...v),S=(a,b,t)=>M.smoothstep(t,a,b)
const cyan=0x1dccff,mint=0x53ffe1,gold=0xffde79,white=0xfaffff
function orbit(fx,c,normal,r,theta,intensity,color,count){
 if(intensity<=.001||r<.00001)return
 const x=V(0,1,0).cross(normal)
 if(x.lengthSq()<.0001)x.set(1,0,0)
 x.normalize()
 const y=normal.clone().cross(x)
 fx.piece('ring',c,V(r,r,r),color,intensity*.83,normal)
 for(let i=0;i<count;i++){
  const a=theta+i*Math.PI*2/count
  const v=x.clone().multiplyScalar(Math.cos(a)).addScaledVector(y,Math.sin(a))
  const p=c.clone().addScaledVector(v,r)
  fx.piece('ice',p,V(.045,.045,i%2?.098:.17).multiplyScalar(r),i%2?white:gold,intensity,v)
 }
}
export function relay921(scene){
 const fx=makeFX(scene,mint)
 function run(o,u){
  fx.clear()
  const w=S(0,.18,u)*(1-S(.53,.92,u))
  const center=o.position.clone().add(V(0,o.height*o.scale.y*.38,0))
  for(let i=0;i<2;i++){
   const r=5.6*(.4+.6*S(0,.35,u))*(1-S(.53,1,u))
   orbit(fx,center,V(.19*(i?1:-1),.45,1).normalize(),r*(i?.79:1),(i?-1:1)*u*3,w,i?gold:mint,12)
  }
  fx.glow(center,1.27,w*(1-S(.31,.59,u)),cyan)
 }
 return {run,dispose:fx.dispose}
}
export function quasarRay(parent){
 const fx=makeFX(parent,mint)
 function draw(goal,u,p,ordinal){
  fx.clear();fx.root.visible=true
  const dir=goal.clone().sub(p).normalize(),dist=p.distanceTo(goal)
  const side=ordinal%2?-1:1,charge=S(.1,.44,u)*(1-S(.49,.62,u))
  const pulse=S(.454,.542,u)*(1-S(.672,.798,u)),flight=S(.47,.61,u)
  const color=[mint,cyan,gold][ordinal%3]
  const lens=Math.min(.18,dist*.38)
  const focus=p.clone().addScaledVector(dir,lens)
  const power=charge+pulse*.74
  fx.glow(p,.024+.024*charge,power,white)
  for(let j=0;j<2;j++){
   const d=j?.9:1,r=(.134+.027*j)*S(.13,.37,u)*(1-S(.63,.815,u))
   orbit(fx,p.clone().lerp(focus,d),dir,r,side*(j?-1:1)*u*5,power,j?gold:color,j?6:12)
  }
  if(pulse<=0||dist<.0001)return
  const end=p.clone().lerp(goal,flight)
  const near=p.clone().lerp(goal,Math.min(flight,lens/dist))
  fx.ray(p,near,.012*pulse,white,pulse)
  fx.ray(p,near,.024*pulse,color,.48*pulse)
  if(dist*flight<lens)return
  fx.glow(focus,.066,pulse,color)
  for(const [r,c,k] of [[.092,color,.21],[.057,color,.63],[.03,white,1]])fx.ray(focus,end,r*pulse,c,k*pulse)
  for(let j=0;j<3;j++){
   const v=(u*8+j/3)%1,r=(.066+.067*v)*pulse
   fx.piece('ring',focus.clone().lerp(end,v),V(r,r,r),j?white:color,.42*pulse,dir)
  }
  if(u>=.61){fx.glow(goal,.1,pulse,color);fx.burst(goal,(u-.61)*6)}
 }
 return {root:fx.root,draw,dispose:fx.dispose}
}
import {Euler,Quaternion,Matrix4} from 'three'
import {skin909} from './skin909.js'
const Q=()=>new Quaternion(),X=()=>new Matrix4()
export function quasar921(o,tracks){
 const {parents,pivots,wing,crystal,mouth}=o.actor
 const bind=pivots.map(a=>V(...a)),rest=bind.map((v,i)=>parents[i]<0?v.clone():v.clone().sub(bind[parents[i]]))
 const world=bind.map(X),rot=bind.map(Q),last=bind.map(Q),pose=new Float32Array(468)
 const rig=skin909(tracks,o.actor.skin,468),single=[pose],fx=makeFX(o,mint)
 const e=new Euler(),v=V(),q=Q(),q2=Q(),wq=Q(),unit=V(1,1,1),tail=Array(7)
 const hip=V(),previous=V()
 let phase,time,speed,load,pace,look,roll,legs,coast,fold,cue,lastTurn,strike,ordinal,target,dead
 function reset(i=0){
  phase=.183*i%1;time=i*.37;speed=lastTurn=cue=strike=target=undefined
  load=pace=look=roll=legs=coast=fold=ordinal=0;tail.fill(0);dead=false;fx.clear()
 }
 reset()
 function step(dt,input,event,attack){
  if(event)cue=event
  if(attack&&attack!==strike){
   ordinal=lastTurn===attack.turn921&&strike?ordinal+1:0
   lastTurn=attack.turn921;strike=attack
  }
  const k=input.speed,a=dt?M.clamp((k-(speed??k))/(dt*65),-1,1):0
  speed=k;time+=dt
  const damp=(x,y,n)=>M.damp(x,y,n,dt)
  pace=damp(pace,S(18,255,k),5);load=damp(load,a,7)
  legs=damp(legs,load,4);fold=damp(fold,input.tight||0,6)
  look=damp(look,M.clamp(input.steer+Math.tanh(input.bend*141),-1,1),12)
  roll=damp(roll,look,5)
  coast=damp(coast,S(120,215,k)*(1-Math.abs(load))*(1-.7*Math.abs(roll)),3)
  phase=(phase+dt*(1+.39*Math.abs(load)-.32*coast)*.88/2.82)%1
  for(let j=6;j>=0;j--)tail[j]=damp(tail[j],j?tail[j-1]:roll,9)
 }
 const read=([j,i])=>V().fromBufferAttribute(tracks[j].pos,i)
 function lips(){return read(mouth[0]).lerp(read(mouth[1]),.5)}
 function draw(t,u,clip){
  fx.clear()
  const dying=clip==='Death',attack=clip==='Attack',enter=clip==='Summon'
  if(dying&&!dead){
   last.forEach((a,i)=>a.copy(rot[i]))
   previous.copy(hip)
   last[6].setFromRotationMatrix(X().copy(world[5]).invert().multiply(world[6]))
  }
  dead=dying
  const a=attack?u:0,sign=ordinal%2?-1:1
  const rear=S(.025,.32,a)*(1-S(.38,.53,a)),push=S(.33,.575,a)*(1-S(.645,.93,a))
  const recoil=S(.604,.674,a)*(1-S(.674,.88,a))
  const arc=S(.06,.39,a)*(1-S(.43,.69,a))
  const fade=enter?S(1.99,2.92,u):1,launch=enter?1-S(.12,1.64,u):0
  const spread=enter?S(.3,1.13,u)*(1-S(1.35,2.92,u)):0
  const guard=o.guard||0
  const clock=performance.now()/1000
  const age=clock-(cue?.start??-10),release=clock-(cue?.end??Infinity),spark=clock-(cue?.flash??Infinity)
  const shield=S(.0,.29,age)*(1-S(.0,.47,release))*(1-S(1.1,2.6,age))
  const cancel=S(0,.085,spark)*(1-S(.095,.57,spark))
  const shock=clip==='Hit'?S(.11,.23,u)*(1-S(.26,.61,u)):dying?S(.0,.13,u):0
  const drop=dying?S(.12,.79,u):0
  const flight=(1-.75*guard)*(1-.66*arc)*(1-.76*push)*fade
  const pitch=(.19+.49*pace+.23*load)*flight
  const yaw=roll*flight
  const twist=.19*arc*sign+.09*push*sign
  const brace=.8*launch+.54*guard+.38*shield+.4*fold
  const cycle=phase*90,f=Math.floor(cycle),mix=cycle-f
  for(let i=0;i<39;i++){
   let x=0,y=0,z=0
   if(i===1){
    x=pitch-.21*rear+.44*push-.14*recoil-.38*launch+.12*guard
    y=-.1*yaw+twist;z=.43*yaw-.23*launch-.12*shock
   }
   if(i===2){x=-.12*rear+.23*push-.12*shield-.25*shock;z=.1*yaw}
   if(i===3){x=-.28*rear+.18*push-.18*recoil-.18*spread-.19*cancel;y=-.72*twist;z=.09*sign*recoil}
   if(i===4||i===5||i===6){
    x=-.26*pitch-.058*spread-.077*rear+.047*push-.093*shock+.064*launch
    y=.14*look*flight-.08*twist;z=-.11*yaw
   }
   if(i===7)x=.08+.075*Math.sin(time*2)+.37*push+.17*rear+.18*cancel+.16*spread
   if(i>=8&&i<20){
    const left=i<14?1:-1,h=(i-8)%6
    if(h===0){x=-.23*pace-.51*shield-.46*guard+.25*rear-.33*push;y=left*(.16*arc-.18*guard);z=left*(.1+.32*rear+.23*spread+.32*cancel-.14*guard-.18*launch)-.08*yaw}
    if(h===1)x=-.24-.32*rear-.33*guard-.18*shield-.13*spread+.15*push
    if(h===2){y=left*(-.14-.13*push);x=.21*rear-.16*recoil}
    if(h===3){x=.12+.34*pace+.23*legs+left*(.15+.23*spread-.14*push)+.2*launch-.28*guard;z=.09*yaw}
    if(h===4)x=.16+.29*pace+.18*rear+.25*guard+.24*launch
    if(h===5)x=-.17*legs-.23*guard-.26*launch
   }
   if(i>=20&&i<32){
    const j=i-20,side=j<3||j>=9?-1:1
    if(j%3===0){y=side*(.67*brace+.18*rear+.19*coast-.13*push);z=side*(.34*spread+.14*rear-.21*push)-.17*yaw}
    else y=side*(.19*brace+.08*recoil)
   }
   if(i>=32){
    const j=i-32
    y=.133*Math.sin(time*2.47-j*.56)-tail[j]*.134+.12*sign*rear+.125*launch
    x=.048*Math.sin(time*3.35-j*.62)+.068*legs-(j===0?pitch*.82:0)+.092*spread
   }
   rot[i].setFromEuler(e.set(x,y,z,'YXZ'))
   if(i>=20&&i<32){
    const j=i-20
    q.fromArray(wing,4*(12*f+j)).slerp(q2.fromArray(wing,4*(12*((f+1)%90)+j)),mix)
    rot[i].multiply(wq.identity().slerp(q,(1-.81*coast)*(1-.76*brace)*(1-.65*push)))
   }
   if(dying){
    x=i===1?-.41*shock+.94*drop:i>=4&&i<=6?-.079*shock+.2*drop:i>=32?.143*S(.12+(i-32)*.052,.81,u):0
    z=i===1?.81*drop:i>=20&&i<32&&i%3===2?(i===20||i===29?1:-1)*(.31*shock-.92*drop):0
    rot[i].copy(last[i]).premultiply(q.setFromEuler(e.set(x,0,z)))
   }
   v.copy(rest[i])
   if(i===1&&!dying){
    v.z+=.083*push-.046*recoil-.07*rear
    v.y+=.023*Math.sin(phase*Math.PI*2-.5)*flight+.061*rear-.081*guard+.12*launch-.067*push
   }
   if(i===1){
    if(dying)v.copy(previous)
    else hip.copy(v)
   }
   world[i].compose(v,rot[i],unit)
   if(i)world[i].premultiply(world[parents[i]])
   if(i===6&&attack&&target){
    const origin=V().setFromMatrixPosition(world[i])
    const dir=target.clone().sub(origin).normalize()
    const source=V(0,-.12,1).transformDirection(world[i])
    const adj=q.identity().slerp(q2.setFromUnitVectors(source,dir),S(.31,.53,u)*(1-S(.71,.91,u)))
    world[i].setPosition(0,0,0).premultiply(new Matrix4().makeRotationFromQuaternion(adj)).setPosition(origin)
   }
   const m=world[i].elements
   for(let k=0;k<12;k++)pose[12*i+k]=m[(k%4)*4+(k>>2)]
  }
  rig.sample(single,0,1);rig.draw(null,clip)
  const core=read(crystal)
  if(attack&&a<.61){
   const w=S(.06,.28,a)*(1-S(.42,.61,a))
   fx.glow(core,.047,w,mint)
   const h=lips()
   for(let j=0;j<6;j++){
    const n=(a*3+j/6)%1
    const p=core.clone().lerp(h,n);p.z+=.068*Math.sin(n*Math.PI)
    fx.glow(p,.009,w,white)
   }
  }
  if((shield+cancel+spread)>.01&&!dying){
   const amp=shield+cancel+spread
   const normal=V(.1*look,.14,1).normalize()
   const c=core.clone().addScaledVector(normal,.18)
   orbit(fx,c,normal,.26+.13*cancel,age*2,amp,mint,12)
   orbit(fx,c,normal,.23+.08*cancel,-age*3,amp,gold,6)
   fx.glow(core,.051,amp,cyan)
   if(cancel>.01)fx.burst(c,spark*2.3)
  }
  return fade
 }
 return {step,reset,draw,lips,aim(v){target=v},get ordinal(){return ordinal},dispose:fx.dispose}
}
export function aim921(o,goal,u){
 const local=o.worldToLocal(goal.clone())
 const gap=Math.max(0,1.19-local.z)*S(.05,.36,u)*(1-S(.69,.96,u))
 o.position.addScaledVector(V(0,0,-1).applyQuaternion(o.quaternion),o.scale.x*gap)
 o.quasar.aim(o.worldToLocal(goal.clone()))
}
