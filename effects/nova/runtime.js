import {novaFinish} from '../material947.js'
import {finish944} from '../surface.js'
import {socket} from '../socket.js'
import {layers} from './layers901.js'
import {arsenal} from './arsenal901.js'
import {perform} from './life901.mjs'
import {flight} from './flight899.mjs'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'

import {clone} from 'three/addons/utils/SkeletonUtils.js'
import anchors from './anchors895.json' with {type:'json'}
const {sockets}=anchors
const V=(...a)=>new T.Vector3(...a),quat=()=>new T.Quaternion()
export async function loadNova(){
 const {scene}=await new GLTFLoader().loadAsync('/nova902.glb')
 return scene
}
export function attach(o,asset){
 const rig=clone(asset),mount=new T.Group()
 mount.add(rig)
 rig.traverse(m=>{if(m.isMesh)m.material=m.material.clone()})
 const bones={}
 rig.traverse(b=>{if(b.isBone)bones[b.userData.name||b.name]=b;if(b.isMesh)b.frustumCulled=false})
  const bind={},e=new T.Euler(),delta=new T.Quaternion(),rad=Math.PI/180
 for(const [name,b] of Object.entries(bones)){
 const Q=b.getWorldQuaternion(new T.Quaternion())
 bind[name]={Q,left:b.quaternion.clone().multiply(Q.clone().invert()),rest:b.quaternion.clone()}
 }
 const origin=bones.COG.position.clone(),parentInv=bones.COG.parent.getWorldQuaternion(new T.Quaternion()).invert()
 const meshes=[];rig.traverse(b=>{if(b.isMesh)meshes.push(b)})
 const palms=sockets.map(a=>{
 const mesh=meshes.find(b=>b.userData.name===a.node)||meshes[a.mesh]
 const tri=a.samples.center
 const center=socket(tri.ids.map((id,i)=>({mesh,id,weight:tri.weights[i]})))
 return {a,center,b: bones['Palm'+a.side],n:V(...a.normal),p:V()}
 })
 const effects=arsenal(mount,palms),show=layers(mount,meshes,bones)

 const hold947={value:0}
 novaFinish(meshes,o.materialEnv947,finish944,hold947)
 const dispose=o.dispose
 o.dispose=()=>{
  mount.traverse(m=>{if(m.isMesh||m.isPoints||m.isLine){m.material.dispose();if(!meshes.includes(m))m.geometry.dispose();m.skeleton?.dispose();if(m.isInstancedMesh)m.dispose()}})
  dispose()
 }
 o.pose=o.clearRoad=()=>0
 o.children.forEach((c,i)=>{if(i!==2&&c!==o.tag)c.visible=false})
 o.add(mount)
 const colors=meshes.map(m=>m.material.color.clone())
 let step,ages,last,goal,side,victim,skill
 const reset=()=>{
  step=flight();ages={};last=goal=victim=skill=null;side=1
  if(o.nova)o.nova.stage=null
 }
 reset()
 const age=(k,now)=>ages[k]==null?-100:now-ages[k]
 function update(s,dt,{speed,bend,steer,tight},from,to,bike,exit){
  const now=performance.now()/1000,{p,i}=o.userData,key=p*10+i
  const d=s.strike,active=from===o&&d
  const flightPose=step(dt,speed,bend,bend,steer,tight)
  const cue=s.novaSkills?.get(key)
  if(cue!=null){skill=cue;s.novaSkills.delete(key)}
  if(active&&last!==d){last=d;ages.hit=null;skill=null;ages.gun=null;goal=null;victim=to}
  if(to===o&&d&&last!==d){
   if(from)side=from.position.x<o.position.x?-1:1
   if(d.hit){last=d;ages.hit=now}
  }
  let gun=age('gun',now)
  if(active){
   gun=d.hit?2.49+Math.max(0,s.attackTime-d.impact):2.49*Math.min(.999,s.attackTime/d.impact)
   ages.gun=now-gun
   if(victim?.parent)goal=victim.localToWorld(V(0,victim.dimensions?.y*.56||victim.height*.56,0))
   else if(s.target<0)goal=bike.position.clone().add(V(0,1.25,0))
   if(goal)d.contact=goal.clone()
  }else if(gun>=0&&gun<2.49){gun=-100;ages.gun=null}
  const target=goal??o.position.clone().add(V(0,0,1))
 const scale=o.scale.x*.1
 const dir=target.clone().sub(o.position).addScaledVector(V(0,1,0),-6.2*scale)
 const yaw=Math.atan2(dir.x,dir.z),aim=T.MathUtils.clamp(-Math.atan2(dir.y,Math.hypot(dir.x,dir.z))/rad,-29,35)

 const times=Object.fromEntries(['summon','skill','away','back','death','hit'].map(k=>[k,age(k,now)]))
 if(skill){
  // Hold the gathering gesture while a chain is open. Only a real departure opens the gate.
  const held=Math.min(1.17,((skill.end??now)-skill.start)*1.42)
  times.skill=times.away>=0?held+times.away*1.58:held-Math.max(0,now-(skill.end??now))*1.6
  if(times.skill<0)skill=null
 }
 if(times.back>2.5)times.back=-100
 const pose=perform(flightPose,{...times,side,gun},aim)
 hold947.value=+(exit||o.guard>0||times.hit>=0&&times.hit<.42||times.death>=0||times.away>=0)
 rig.visible=pose.visible
 meshes.forEach((m,j)=>m.material.color.copy(colors[j]).multiplyScalar(1-(o.nova.dim||0)*.78))
 if(exit)o.tag.visible=false
 else if(times.summon>=0&&times.summon<2.18)o.tag.visible=false
 for(const [name,r] of Object.entries(pose.R)){
 const {Q,left}=bind[name]
 bones[name].quaternion.copy(left).multiply(delta.setFromEuler(e.set(r[0]*rad,r[1]*rad,r[2]*rad,'ZYX'))).multiply(Q)
 }
 bones.COG.position.copy(origin).add(V(...pose.move).applyQuaternion(parentInv))

 const heading=o.rotation.y+pose.lock*Math.atan2(Math.sin(yaw-o.rotation.y),Math.cos(yaw-o.rotation.y))
 mount.quaternion.copy(o.quaternion).invert().multiply(quat().setFromAxisAngle(V(0,1,0),heading))
 mount.scale.setScalar(.1)
 mount.updateWorldMatrix(true,true)
 const local=mount.worldToLocal(target.clone())
 for(const h of palms){
 const {b,a,n,p,center}=h,par=b.parent.getWorldQuaternion(quat()),world=b.getWorldQuaternion(quat())
 const normal=n.clone().applyQuaternion(bind['Palm'+a.side].Q.clone().invert()).applyQuaternion(world)
 const midAxis=target.clone().sub(bones.Chest.getWorldPosition(V())).normalize()
 const forward=midAxis.addScaledVector(V(Math.cos(yaw),0,-Math.sin(yaw)),a.side==='.L'?-.42:.42).normalize()
 const align=quat().setFromUnitVectors(normal,forward)
 b.quaternion.slerp(par.invert().multiply(align).multiply(world),pose.wrist)
 // Share extension with the forearm while keeping the palm's firing direction.
 const rest=bind['Palm'+a.side].rest,theta=rest.angleTo(b.quaternion)/rad
 if(theta>94){
 const limited=rest.clone().slerp(b.quaternion,(94+19*Math.tanh((theta-94)/19))/theta)
 b.parent.quaternion.multiply(b.quaternion.clone().multiply(limited.clone().invert()))
 b.quaternion.copy(limited)
 }
 b.parent.updateMatrixWorld(true)
 mount.worldToLocal(center(p))
 h.q=mount.getWorldQuaternion(quat()).invert().multiply(b.getWorldQuaternion(quat())).multiply(bind['Palm'+a.side].Q.clone().invert())
 }
 const cutoff=1-T.MathUtils.smoothstep(pose.hit,.012,.172)

 effects(gun>=0&&goal?gun:0,local,pose.visible&&pose.flame>.001,now,pose.flame,cutoff)
 show(pose,true)
 o.nova.stage=pose.stage
 }
 o.nova={labPalms:()=>palms.map(h=>mount.localToWorld(h.p.clone())),meshes,reset,update,incoming(from){side=from.position.x<o.position.x?-1:1},start(k,t=performance.now()/1000){
  ages[k]=t
  if(k==='death'){ages.hit??=t;if(t-ages.hit>.55)ages.hit=t;ages.death=ages.hit}
  if(k==='death'||k==='away'){ages.back=ages.summon=null}
  if(k==='death')skill=null
 }}
}
