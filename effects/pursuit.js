import {breathLead,cueStrike} from './shot-cue.js'
import {shot983} from './shot983.js'
import {tracers} from './pair930.js'
import {surface} from './warrior923.js'
import {aim921} from './quasar921.js'
import {line919} from './nova919.js'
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
 let time,A,D,start,launch,hit,finish,returned,span,goal,first,exchange,flashEnabled
 function spec(o){
  if(!cache.has(o)){
   const id=styles[o.actor.code]
   cache.set(o,{hit:profile(o.actor.code)?.contact??contacts[id]??.51,ranged:ranged.has(id),reach:V(...(o.actor.reach??[0,o.height*.5,.3]))})
  }
  return cache.get(o)
 }
function plan(a,d,at){
 const length=s=>s.g.perform983?s.g.perform983.spec.secs:s.id===170?2.86:s.id===162?1.84:s.ranged?2.05:1.86
 const span=length(a),volley=a.id===162,wind=a.hit
 const launch=at-span*wind,start=launch-.69,hit=at,finish=launch+span
 const lastHit=volley?launch+span*times[3]:hit
 return {a,d,volley,span,start,launch,hit,lastHit,finish,returned:finish+1.04}
}

// A battle compares both stats, but only the declaring actor owns a travel path.
// The target keeps the transform computed by the moving formation each frame.
function strike(cross,radius70,anchor70,state){
 shell.visible=false
 for(const f of [impact,light])f.clear()

 const t=time-hit,u=(time-launch)/span,go=S(start,launch+.08,time),back=S(finish,returned,time),w=go*(1-back)
 const blocked=exchange.shield
 A.g.rotation.order='YXZ'
 if(u<0||u>1)A.a.pose('Wait')
 const beats=A.id===162?times.map(x=>launch+x*span):[hit]
 const dt=time-(beats.filter(h=>time>=h).at(-1)??hit)
 if(cross&&!A.ranged){
  if(D.g.tag)D.g.tag.visible=false
  if(A.g.tag)A.g.tag.visible=false
 }
 if((exchange.def||exchange.toHit)&&!anchor70&&dt>=0&&dt<.53)
  D.a.pose('Impact',clamp((dt*2.2+.15)/1.32))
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
 if(!A.ranged&&!g.junk&&!g.formula&&!g.punch&&!g.resonator)aim.y=Math.max(aim.y,A.reach.y*A.c.size+.025)
 goal=aim.clone().addScaledVector(offset,Math.min(D.d.x,D.d.z)*.2)
 if(cross&&!A.ranged&&blocked){
  const radius=radius70??Math.max(.52,D.c.size*.56)
  goal.copy(body??aim)
  offset.set(side,-.36,.4).normalize()
  goal.addScaledVector(offset,radius)
 }
 if((g.junk||g.formula||g.punch||g.resonator)&&!blocked){
  // Find the moving surface during approach so its height is settled before extension.
  const settle=(g.scar||g.rise||g.perform983?.melee)&&t<-.026
  surface(D.g,goal,settle?Math.min(-.026,(t+.57)*.68-.21):t,state)
 }
 const intercept=D.g.velocity?.clone().multiplyScalar(.16*(1-S(-.45,0,t)))??V()
 const stage=goal.clone().add(intercept)
 if(!A.ranged){
  stage.addScaledVector(offset,Math.max(2.2,A.c.size*1.15,A.reach.z*A.c.size+.95))
  stage.z+=1.55*(1-S(-.6,-.07,t))
  stage.y=Math.max(.18,aim.y-A.reach.y*A.c.size+.36)
 }
 const face=Math.atan2(-side,-.47)
 const look=A.ranged&&!state.remote?firingLine(stage,A.id,side,goal,A.d.y,false,profile(A.code)?.range):face
 const pitch=g.rotation.x,base=g.rotation.y,turn=Math.atan2(Math.sin(look-base),Math.cos(look-base))
 g.rotation.y=base+turn*w;g.rotation.z*=1-w;g.rotation.x*=1-w
 g.position.lerp(stage,w)
 g.position.y+=Math.sin(Math.PI*go)*.78+Math.sin(Math.PI*back)*(fly?.95:1.28)
 g.position.z+=Math.sin(Math.PI*back)*.95
 if((cross||state.remote)&&A.ranged){
  g.position.copy(origin)
  const heading=Math.atan2(goal.x-origin.x,goal.z-origin.z)
  const prev=state.remote?state.aimTurn??0:0
  const delta=heading-base-prev
  const yaw=prev+Math.atan2(Math.sin(delta),Math.cos(delta))
  if(state.remote)state.aimTurn=yaw
  g.rotation.y=base+yaw*w
  g.rotation.x=(state.remote?pitch*(1-w):0)+w*Math.atan2(origin.y+A.d.y*.48-goal.y,Math.hypot(goal.x-origin.x,goal.z-origin.z))
 }else if(cross){
  // Spring off the road, meet the near side of the shield, then land back in formation.
  const leap=S(state.remote?start:-.93,-.08,t),land=S(.13,state.remote?returned:1.06,t)
  const progress=leap*(1-land)
  const tip=A.reach.clone().multiplyScalar(A.c.size).applyQuaternion(g.quaternion)
  g.position.copy(origin).lerp(goal.clone().sub(tip),progress)
  g.position.x+=side*Math.sin(Math.PI*progress)*2.35
  g.position.y+=Math.sin(Math.PI*progress)*1.4
  g.rotation.z+=side*.31*Math.sin(Math.PI*progress)
 }else if(state.remote&&A.refine){
  // Preserve the local strike. Spread excess travel over the approach
  // and recovery with both endpoints sampled in the moving frame.
  const leg=stage.clone().sub(origin);leg.y=0
  leg.setLength(Math.max(0,leg.length()-9))
  pursuitRoute(A,stage.clone().sub(leg),first,time,true)
  g.position.addScaledVector(leg,S(start,-.32,t)*(1-S(.35,returned,t)))
 }else if(A.refine)pursuitRoute(A,stage,first,time,true)
 const thrust=S(-.245,0,t)*(1-S(.068,.37,t))
 if(!A.ranged&&thrust&&!g.scar&&!g.rise&&!g.perform983?.melee){
  const reach=A.reach.clone().multiplyScalar(A.c.size).applyQuaternion(g.quaternion)
  const contact=goal.clone().sub(reach)
  contact.y=Math.max(.01,contact.y)
  g.position.lerp(contact,thrust)
 }
 if(u>=0&&u<=1){
  if(g.quasar)aim921(g,goal,u)
  if(g.actor?.nova919)line919(g,goal,u)
  g.updateMatrixWorld(true);a.goal=g.worldToLocal(goal.clone());a.spread=Math.min(.18,D.c.size*.13/A.c.size)
  if(g.scar)g.scar.rebound=exchange.fromHit?S(.02,.145,t)*(1-S(.2,.52,t)):0
  if(g.speeder)g.speeder.rebound=exchange.fromHit?S(.016,.139,t)*(1-S(.2,.49,t)):0
  if(g.tuner936)g.tuner936.rebound=exchange.fromHit?S(.021,.13,t)*(1-S(.173,.48,t)):0
  if(g.actor?.res934)g.resonator.rebound=exchange.fromHit?S(.015,.13,t)*(1-S(.175,.49,t)):0
  if(g.rise)g.rise.rebound=exchange.fromHit?S(.027,.15,t)*(1-S(.19,.53,t)):0
  g.perform983?.target(a.goal)
  attackPose(A,u)
  g.resonator?.contact(goal,t)
  g.punch?.contact(goal,t)
  g.dual?.align(goal,t)
  g.formula?.contact(goal,t)
  if(g.junk)g.junk.contact(goal,t)
  if(g.runner&&thrust){
   const end=goal.clone().sub(g.runner.fist().multiplyScalar(g.scale.x).applyQuaternion(g.quaternion))
   end.y=Math.max(.025,end.y)
   g.position.lerp(end,thrust)
  }
 }
 if(!g.scar&&!g.speeder&&!g.tuner936&&!g.rise&&!g.actor?.res934&&exchange.fromHit&&time>=first.lastHit+(g.dual?.065:g.runner||g.junk||g.formula||g.punch||g.resonator ? .033 : 0)&&time<first.lastHit+.5)
  A.a.pose('Impact',clamp(((time-first.lastHit)*1.8+.15)/1.32))
 const oldY=g.position.y
 clearRoad(A)
 if(g.perform983?.axis&&g.position.y!==oldY&&u>=0&&u<=1){
  g.updateMatrixWorld(true)
  g.perform983.target(g.worldToLocal(goal.clone()))
  attackPose(A,u)
  if(g.perform983.spec.unit26){
   clearRoad(A)
   g.perform983.target(g.worldToLocal(goal.clone()))
  }
 }
 const col=accent(A.code,beams[A.id]??(blocked?0x72eaff:0xffb83a))
 if(g.dual)tracers(g,goal,t,light)
 else if(g.perform983?.axis)shot983(light,g,goal,t)
 else if(g.muzzle&&Math.abs(t)<.37){
  const p=g.muzzle()
  const strength=S(-.18,-.024,t)*(1-S(.105,.31,t)),q=p.clone().lerp(goal,S(-breathLead,0,t))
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
  exchange=d.exchange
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
  first=plan(A,D,0)
  ;({start,launch,hit,finish,returned,span}=first)
  const last=first.lastHit
  const lead=Math.min(d.impact,last-start)
  if(from&&!first.volley)cueStrike(d,from,lead/(last-start))
  time=last+t-d.impact
  if(t<d.impact&&lead<last-start)time=T.MathUtils.lerp(start,last,clamp(t/d.impact))
  // Lock the path for the exchange so idle bobbing cannot switch routes.
  const cross=d.verticalExchange??=(!!d.cross70||Math.abs(center(A).y-center(D).y)>1.5)
  strike(cross,d.guardRadius70,d.guardAnchor70,d)
  if(d.remote||!d.hit||!d.contact||(A.g.perform983||A.g.junk||A.g.formula||A.g.dual||A.g.punch||A.g.resonator)&&Math.abs(time-hit)<.02)d.contact=goal
  d.beats=first.volley?times.map(u=>d.impact-lead+(launch+u*span-start)/(last-start)*lead):[d.impact]
  d.returnTime=returned-last
 }
 return {run,clear}
}
