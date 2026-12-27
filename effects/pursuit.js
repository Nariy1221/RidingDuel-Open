import {profile,accent} from './profiles.js'
import * as T from 'three'
import {makeFX} from './weapon.js'
import {styles,pursuitRoute,firingLine} from './attack-paths.js'

const times=[.274,.438,.602,.848]
const V=(...p)=>new T.Vector3(...p),S=(a,b,x)=>T.MathUtils.smoothstep(x,a,b),clamp=x=>Math.min(1,Math.max(0,x))
const center=s=>s.g.position.clone().add(V(0,s.d.y*.5,0))
const home=(s,t)=>V(...s.sample(t).slice(0,3))
const clearRoad=s=>{if(s.id!==170)s.g.clearRoad?.(.012)}
export const poseWeight=(id,u)=>S(0,id===162?.098:[2,4,48].includes(id)?.125:[159,139,14].includes(id)?.215:.17,u)*(1-S(id===162?.87:[111,171,5,14].includes(id)?.745:.79,1,u))
function attackPose(s,u){
 const g=s.g
 if(!g.actor)return
 if(g.flight){
  g.pose(s.clock,null)
  g.flight(u,s.a.goal)
 }else{
  g.pose(s.clock,u,'Attack',poseWeight(s.id,u))
  g.project?.(s.a.goal,s.a.spread,u)
 }
}
function fighter(g,index,clock,seat){
 const id=styles[g.actor.code],team=g.userData.p,sign=(team^seat)?1:-1,size=g.scale.x
 const {hit,ranged,reach}=index
 const a={period:g.actor.period,group:g,pose(k,u){
  if(k==='Wait')g.pose(clock,null)
  else if(k==='Impact')g.pose(clock,u,'Hit')
  else if(k==='Guard')g.pose(clock,null)
 },bounds(){
  const b=new T.Box3()
  g.updateWorldMatrix(true,true)
  for(const m of g.children[0].children){
   m.geometry.computeBoundingBox()
   b.union(m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld))
  }
  return b
 }}
 const p=g.position.clone(),r=g.rotation.clone()
 const sample=t=>[p.x,p.y,p.z,Math.PI-r.y,r.z,r.x]
 return {g,id,code:g.actor.code,i:g.escortRole??g.userData.i,a,sign,team,refine:true,hit,ranged,reach,clock,sample,c:{size},d:g.dimensions.clone().multiplyScalar(size)}
}

export function pursuit(scene,shell,contacts,ranged,beams){
 const impact=makeFX(scene,0xffb05b),light=makeFX(scene,0xffbb5d)
 const cache=new WeakMap()
 let time,list,A,D,start,launch,hit,finish,returned,span,goal,first,defense,verdict,flashEnabled
 function spec(o){
  if(!cache.has(o)){
   const id=styles[o.actor.code]
   cache.set(o,{hit:profile(o.actor.code)?.contact??contacts[id],ranged:ranged.has(id),reach:V(...(o.actor.reach??[0,o.height*.5,.3]))})
  }
  return cache.get(o)
 }
function plan(a,d,at){
 const length=s=>s.id===170?2.86:s.id===162?1.84:s.ranged?2.05:1.86
 const span=defense?length(a):Math.max(length(a),length(d))
 const volley=a.id===162||(!defense&&d.id===162)
 const wind=defense?a.hit:volley?times[0]:(a.id===170||d.id===170)?.36:.55
 const launch=at-span*wind,start=launch-.69,hit=at,finish=launch+span
 const lastHit=volley?launch+span*times[3]:hit
 return {a,d,volley,span,start,launch,hit,lastHit,finish,returned:finish+1.04}
}
 function idle(s){
 const [x,y,z,yaw,roll,tilt]=s.sample(time)
 s.g.visible=true;s.g.position.set(x,y,z);s.g.rotation.set(tilt,Math.PI-yaw,roll,'YXZ')
 s.a.guardAmount=0;s.a.phase=undefined
 s.a.pose('Wait',(time/s.a.period+s.i*.137)%1)
}
// Both actors start moving and playing their attacks together. Their individual
// native contact frames are mapped to one time on the race clock.
function clash(){
 shell.visible=false
 for(const f of [impact,light])f.clear()
 const age=time-hit, enter=S(start,launch+.12,time),leave=S(finish,returned,time)
 const w=enter*(1-leave)
 for(const s of list){
  idle(s)
  if(s!==A&&s!==D){
   s.g.position.x+=s.sign*w*.6
   if(s.i%5===0)s.g.position.y+=w*.7
  }
 }
 const middle=center(A).lerp(center(D),.5)
 middle.x=0
 middle.y=Math.max(.78,middle.y,...[A,D].map(s=>s.ranged?0:s.reach.y*s.c.size+.04))
 // Raise the shared strike point, not just the fist, to clear the road.
 if(A.refine&&A.id===1)middle.y+=.64*w
 const normal=V(1,0,.21).normalize()
 const lost=s=>verdict==='both'||verdict===(s===A?'loss':'destroy')
 const settle=time-first.lastHit
 const punch=S(-.23,0,age)*(1-S(.065,.4,settle))
 for(const s of [A,D]){
  const g=s.g,dir=normal.clone().multiplyScalar(s.sign)
  const stage=middle.clone()
  const base=g.rotation.y,face=s.ranged?firingLine(stage,s.id,s.sign,middle,s.d.y,true,profile(s.code)?.range):Math.atan2(-dir.x,-dir.z)
  g.rotation.y+=Math.atan2(Math.sin(face-base),Math.cos(face-base))*w
  g.rotation.x*=1-w;g.rotation.z*=1-w
  if(!s.ranged){
   const reach=s.reach.clone().multiplyScalar(s.c.size).applyQuaternion(g.quaternion)
   stage.sub(reach).addScaledVector(dir,(1-punch)*Math.max(1,s.c.size*.55))
   stage.y=Math.max(.025,stage.y)+.16*(1-punch)
  }
  g.position.lerp(stage,w)
  g.position.y+=Math.sin(enter*Math.PI)*.78+Math.sin(leave*Math.PI)*.96
  if(s.refine)pursuitRoute(s,stage,first,time,false)
  if(lost(s))g.position.addScaledVector(dir,S(.04,.42,settle)*Math.min(2.1,s.c.size*.53))
 }
 goal=middle.clone()
 for(const s of [A,D]){
  const {g,a}=s,other=s===A?D:A
  const u=time<=hit?s.hit*(time-launch)/(hit-launch):s.hit+(1-s.hit)*(time-hit)/(finish-hit)
  const dest=middle.clone()
  if(!lost(s)&&verdict!=='draw')dest.lerp(center(other),S(.015,.19,age))
  const down=lost(s)&&settle>.14&&settle<.62
  if(down){
   const dt=settle-.14
   a.phase=(time/a.period+s.i*.137)%1
   a.pose('Impact',(dt*1.8+.15)/1.32)
  }else if(u>=0&&u<=1){
   g.updateMatrixWorld(true)
   a.goal=g.worldToLocal(dest.clone());a.spread=Math.min(.18,other.c.size*.13/s.c.size)
   attackPose(s,u)
  }
  if(s.refine&&(s.id===1||s.id===162)&&!down){
   const low=s.a.bounds().min.y
   if(low<.012)g.position.y+=.012-low
  }
  if(!down)clearRoad(s)
  if(g.muzzle&&age>-.38&&age<.38){
   const p=g.muzzle(),col=accent(s.code,beams[s.id])
   const energy=S(-.2,-.02,age)*(1-S(.03,lost(s)?.14:.33,age))
   const q=p.clone().lerp(dest,S(-.16,0,age))
   light.glow(p,.46,energy)
   for(const [r,c,f] of [[.47,col,.22],[.21,col,.84],[.072,0xffffff,1]])light.ray(p,q,r,c,f*energy)
  }
 }
 const flash=(time-(times.map(u=>launch+u*span).filter(h=>first.volley&&h<=time).at(-1)??hit))/.39
 if(flashEnabled&&flash>=0&&flash<=1){
  impact.burst(middle,flash);light.glow(middle,.83,1-flash)
  for(let j=0;j<16;j++){
   const dir=V(Math.sin(2.4*j),Math.cos(2.4*j),Math.sin(4*j)).normalize()
   const tip=middle.clone().addScaledVector(dir,flash*(1.35+.45*(j%4)))
   light.ray(tip,tip.clone().addScaledVector(dir,.45*(1-flash)),.024,j%2?0xffab63:0xa4edff,1-flash)
  }
 }
}
function strike(cross,radius70,anchor70){
 shell.visible=false
 for(const f of [impact,light])f.clear()

 const t=time-hit,u=(time-launch)/span,go=S(start,launch+.08,time),back=S(finish,returned,time),w=go*(1-back)
 const blocked=verdict==='block'
 const lastHit=A.id===162?hit+span*(times[3]-times[0]):hit
 for(const s of list){
  idle(s)
  if(s!==A&&s!==D){
   const room=S(start,start+.42,time)*(1-S(finish,returned,time))
   s.g.position.x+=s.sign*room*(s.i%5===2?.86:.42)
   if(s.i%5===0)s.g.position.y+=room*.84
  }
 }
 const beats=A.id===162?times.map(x=>launch+x*span):[hit]
 const dt=time-(beats.filter(h=>time>=h).at(-1)??hit)
 if(cross&&!A.ranged){
  const r=D.g.rotation,face=Math.atan2(A.sign,.35)
  r.y+=Math.atan2(Math.sin(face-r.y),Math.cos(face-r.y))*w
  r.x+=.22*w
  D.g.tag.visible=false
  A.g.tag.visible=false
 }
 D.a.guardAmount=1
 D.a.phase=(time/D.a.period+D.i*.137)%1
 if(!anchor70&&dt>=0&&dt<.53)D.a.pose('Impact',clamp((dt*2.2+.15)/1.32))
 else D.a.pose('Guard',D.a.phase)
 const body=anchor70?.()
 if(blocked&&dt>=0&&dt<.45){
  shell.visible=true
  shell.position.copy(body??D.a.bounds().getCenter(V()))
  const radius=radius70??Math.max(.52,D.c.size*.56)
  shell.scale.setScalar(radius*(.95+.09*S(0,.09,dt)))
  shell.rotation.y=time*1.2
  shell.children[0].material.opacity=Math.max(0,.85-1.9*dt)
  shell.children[1].material.opacity=Math.max(0,.28-1.9*dt)
 }
 const aim=center(D),g=A.g,a=A.a,origin=home(A,time)
 const side=A.sign,fly=A.i%5<2
 const offset=V(side,0,.47).normalize()
 if(!A.ranged)aim.y=Math.max(aim.y,A.reach.y*A.c.size+.025)
 goal=aim.clone().addScaledVector(offset,Math.min(D.d.x,D.d.z)*.2)
 if(cross&&!A.ranged&&blocked){
  const radius=radius70??Math.max(.52,D.c.size*.56)
  goal.copy(body??aim)
  offset.set(side,-.36,.4).normalize()
  goal.addScaledVector(offset,radius)
 }
 const intercept=D.g.velocity?.clone().multiplyScalar(.16*(1-S(-.45,0,t)))??V()
 const stage=goal.clone().add(intercept)
 if(!A.ranged){
  stage.addScaledVector(offset,Math.max(2.2,A.c.size*1.15,A.reach.z*A.c.size+.95))
  stage.z+=1.55*(1-S(-.6,-.07,t))
  stage.y=Math.max(.18,aim.y-A.reach.y*A.c.size+.36)
 }
 const face=Math.atan2(-side,-.47)
 const look=A.ranged?firingLine(stage,A.id,side,goal,A.d.y,false,profile(A.code)?.range):face
 const base=g.rotation.y,turn=Math.atan2(Math.sin(look-base),Math.cos(look-base))
 g.rotation.y=base+turn*w;g.rotation.z*=1-w;g.rotation.x*=1-w
 g.position.lerp(stage,w)
 g.position.y+=Math.sin(Math.PI*go)*.78+Math.sin(Math.PI*back)*(fly?.95:1.28)
 g.position.z+=Math.sin(Math.PI*back)*.95
 if(cross&&A.ranged){
  g.position.copy(origin)
  const heading=Math.atan2(goal.x-origin.x,goal.z-origin.z)
  g.rotation.y=base+Math.atan2(Math.sin(heading-base),Math.cos(heading-base))*w
  g.rotation.x=w*Math.atan2(origin.y+A.d.y*.48-goal.y,Math.hypot(goal.x-origin.x,goal.z-origin.z))
 }else if(cross){
  // Spring off the road, meet the near side of the shield, then land back in formation.
  const leap=S(-.93,-.08,t),land=S(.13,1.06,t)
  const progress=leap*(1-land)
  const tip=A.reach.clone().multiplyScalar(A.c.size).applyQuaternion(g.quaternion)
  g.position.copy(origin).lerp(goal.clone().sub(tip),progress)
  g.position.x+=side*Math.sin(Math.PI*progress)*2.35
  g.position.y+=Math.sin(Math.PI*progress)*1.4
  g.rotation.z+=side*.31*Math.sin(Math.PI*progress)
 }else if(A.refine)pursuitRoute(A,stage,first,time,true)
 const thrust=S(-.245,0,t)*(1-S(.068,.37,t))
 if(!A.ranged&&thrust){
  const reach=A.reach.clone().multiplyScalar(A.c.size).applyQuaternion(g.quaternion)
  const contact=goal.clone().sub(reach)
  contact.y=Math.max(.01,contact.y)
  g.position.lerp(contact,thrust)
 }
 if(u>=0&&u<=1){
  g.updateMatrixWorld(true);a.goal=g.worldToLocal(goal.clone());a.spread=Math.min(.18,D.c.size*.13/A.c.size)
  attackPose(A,u)
 }
 clearRoad(A)
 const col=accent(A.code,beams[A.id]??(blocked?0x72eaff:0xffb83a))
 if(g.muzzle&&Math.abs(t)<.37){
  const p=g.muzzle()
  const strength=S(-.18,-.024,t)*(1-S(.105,.31,t)),q=p.clone().lerp(goal,S(-.15,0,t))
  light.glow(p,.56,S(-.34,-.14,t)*(1-S(.1,.33,t)))
  for(const [r,c,f] of [[.48,col,.22],[.22,col,.75],[.08,0xffffff,1]])light.ray(p,q,r,c,f*strength)
 }
 if(flashEnabled)for(const h of beats){
  const j=time-h
  if(j<0||j>.36)continue
  const q=j/.36
  impact.burst(goal,q);light.glow(goal,.84*(1-q),1-q)
  if(!blocked)light.piece('ring',goal,V(1,1,1).multiplyScalar(.13+q*2.2),col,1-q)
  for(let k=0;k<12;k++){
   const dir=V(Math.sin(k*2.4),Math.cos(k*2.4),Math.sin(k*1.2)).normalize()
   const p=goal.clone().addScaledVector(dir,q*(1.4+k%4*.36))
   light.ray(p,p.clone().addScaledVector(dir,.46*(1-q)),.022,col,1-q)
  }
 }

}
 function clear(){
  shell.visible=false;impact.clear();light.clear()
 }
 function run(from,to,d,t,clock,seat=0,showFlash=true){
  flashEnabled=showFlash
  const x=d.exchange
  // Keep the result independent from whether a damage animation runs.
  function live(o,key){
   if(!o)return d.partners[key]
   const s=fighter(o,spec(o),clock+o.userData.i*.63,seat)
   // A protected monster stays live. A departed partner leaves only its
   // last anchor so the survivor completes the return without a second strike.
   const proxy=new T.Group()
   proxy.position.copy(o.position);proxy.rotation.copy(o.rotation)
   d.partners[key]={...s,g:proxy,a:{period:1,pose(){},bounds:()=>new T.Box3().setFromCenterAndSize(center(s),s.d)}}
   return s
  }
  d.partners??={}
  A=live(from,0)
  D=live(to,1)
  list=[A,D]
  defense=!x.pair
  verdict=x.shield?'block':x.fromHit?(x.toHit?'both':'loss'):x.toHit?'destroy':'draw'
  first=plan(A,D,0)
  ;({start,launch,hit,finish,returned,span}=first)
  const last=first.lastHit
  const lead=Math.min(d.impact,last-start)
  time=last+t-d.impact
  if(t<d.impact&&lead<last-start)time=T.MathUtils.lerp(start,last,clamp(t/d.impact))
  if(defense)strike(d.cross70,d.guardRadius70,d.guardAnchor70)
  else clash()
  if(!d.hit||!d.contact)d.contact=goal
  d.beats=first.volley?times.map(u=>d.impact-lead+(launch+u*span-start)/(last-start)*lead):[d.impact]
  d.returnTime=returned-last
 }
 return {run,clear}
}
