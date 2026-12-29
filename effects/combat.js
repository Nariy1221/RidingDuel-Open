import {breathLead,pairedLead,cueStrike} from './shot-cue.js'
import {shot983} from './shot983.js'
import {tracers} from './pair930.js'
import {aim921} from './quasar921.js'
import {line919} from './nova919.js'
import {profile,ranged,accent} from './profiles.js'
import {pursuit,poseWeight} from './pursuit.js'
import {makeFX} from './weapon.js'
import * as T from 'three'
import {styles,bendRoute,glide30,firingLine} from './attack-paths.js'
const S=(a,b,x)=>T.MathUtils.smoothstep(x,a,b)
const vector=()=>new T.Vector3()

// Only determine the choreography here. Destruction, life and surviving
// cards always come from the engine, including protection and replacement.
export function exchange(attacker,target){
 const def=!!(target?.position&12)
 const revealed=!!(target?.position&5)
 const shield=def&&revealed&&target.defense>attacker?.attack
 const pair=!!target&&revealed&&!def
 const diff=pair?attacker.attack-target.attack:0
 const zero=pair&&!attacker.attack&&!target.attack
 return {pair,shield,def,fromHit:pair&&!zero&&diff<=0,toHit:pair?!zero&&diff>=0:revealed&&attacker?.attack>target.defense}
}
const contacts={0:.61,5:.68,14:.52,1:.58,9:.66,4:.54,3:.68,8:.47,2:.58,189:.45,170:.315,171:.425,159:.425,111:.58,139:.64,124:.59,162:.274,48:.46}
const beams={0:0x55dfff,5:0xff5219,14:0xf95094,8:0xc379ff}
export function breath(light,p,goal,t,col,defense,lost){
 if(defense){
  const strength=S(-.18,-.024,t)*(1-S(.105,.31,t)),q=p.clone().lerp(goal,S(-breathLead,0,t))
  light.glow(p,.56,S(-.34,-.14,t)*(1-S(.1,.33,t)))
  for(const [r,c,f] of [[.48,col,.22],[.22,col,.75],[.08,0xffffff,1]])light.ray(p,q,r,c,f*strength)
 }else{
  const energy=S(-.2,-.02,t)*(1-S(.03,lost?.14:.33,t))
  const q=p.clone().lerp(goal,S(-pairedLead,0,t))
  light.glow(p,.46,energy)
  for(const [r,c,f] of [[.47,col,.22],[.21,col,.84],[.072,0xffffff,1]])light.ray(p,q,r,c,f*energy)
 }
}
const V=(...xyz)=>new T.Vector3(...xyz)
function pulse(sparks,p,age,power,block,side){
 if(age<0||age>.38)return
 const u=age/.38,f=1-u,rad=(1-f*f)*power,c=block?0x68caff:0xffac42
 const dir=V(side,.07,.24).normalize()
 sparks.glow(p,.34*power,.66*(1-S(.008,.11,age)),c)
 for(let j=0;j<2;j++){
  const r=(.15+1.49*rad)*(1-.23*j)
  sparks.piece('ring',p.clone().addScaledVector(dir,.33*rad),V(r,r,r),j?0xfff8cd:c,f*f*(j?.48:.98),dir)
 }
 for(let i=0;i<27;i++){
  const v=V(side*(.31+.9*Math.sin(i*17)),Math.sin(i*2.4),.63*Math.cos(i*2.4)).normalize()
  const tip=p.clone().addScaledVector(v,rad*(1.15+(i%7)*.32))
  tip.y-=u*u*.45
  if(tip.y>.045)sparks.ray(tip,tip.clone().addScaledVector(v,(.04+.54*f)*power),.009+.019*f,i%3?c:0xffffff,f*f)
 }
}
export function combat(scene){
 const light=makeFX(scene,0xffbb5d)
 const group=new T.Group()
 const shell=new T.Mesh(new T.IcosahedronGeometry(1,1),new T.MeshBasicMaterial({
  wireframe:true,color:0x38d8ff,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
 const glass=new T.Mesh(new T.SphereGeometry(.94,18,14),new T.MeshBasicMaterial({
  color:0x1680ff,transparent:true,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending}))
 group.add(shell,glass);group.visible=false;scene.add(group)
 group.name='guard-impact'
 const chase=pursuit(scene,group,contacts,ranged,beams)
 const a=vector(),b=vector(),hit=vector(),dir=vector(),stage=vector()
 function fly(o,home,goal,turn,d,s,other){
  const style=styles[o.actor?.code],side=o.userData.p^(s.seat||0)?1:-1
  const t=s.attackTime,impact=d.impact,age=t-impact
  const distance=ranged.has(style)
  const go=S(.04,impact*(distance?(style===162?.21:.45):.97),t),back=S(.065,.84,age)
  const hold=go*(1-back),blend=S(0,.18,t)*(1-S(.47,.83,age))
  const r=o.rotation
  if(blend>.18)o.tag.visible=false
  stage.copy(goal)
  const close=o.actor?.reach&&!distance&&!o.flight
  const face=distance&&!d.remote?firingLine(stage,style,side,goal,o.height*o.scale.x,false,profile(o.actor.code)?.range):Math.atan2(goal.x-home.x,goal.z-home.z)
  const angle=distance||close?Math.atan2(Math.sin(face-r.y),Math.cos(face-r.y)):Math.atan2(home.x-goal.x,home.z-goal.z)
  const prev=turn.angle??angle
  if(!d.hit||d.remote)turn.angle=prev+Math.atan2(Math.sin(angle-prev),Math.cos(angle-prev))
  r.y+=(turn.angle??prev)*blend
  if(close){
   stage.sub(V(...o.actor.reach).multiplyScalar(o.scale.x).applyQuaternion(o.quaternion))
  }else if(!distance){
   dir.subVectors(home,goal)
   dir.y=0
   const reach=Math.min(dir.length()*.65,Math.max(.39,o.currentSpan*.26))
   stage.addScaledVector(dir.normalize(),reach)
  }
  if(!distance&&!close)stage.y-=o.height*o.scale.x*.48
  o.position.lerp(stage,hold)
  const pos=o.position.clone(),rot=r.clone()
  bendRoute(o,style,side,go,back,age,t,{launch:0,span:style===162?impact/.848:impact})
  o.position.lerp(pos,1-blend)
  r.x=rot.x+(r.x-rot.x)*blend;r.y=rot.y+(r.y-rot.y)*blend;r.z=rot.z+(r.z-rot.z)*blend
  if(distance&&(turn.verticalAim??=(d.remote||!!d.cross70||Math.abs(home.y-goal.y)>1.5))){
   o.position.copy(home);o.position.y-=o.height*o.scale.x*.48
   const aim=Math.atan2(goal.x-o.position.x,goal.z-o.position.z)
   r.y=d.remote?rot.y:rot.y+Math.atan2(Math.sin(aim-rot.y),Math.cos(aim-rot.y))*blend
   r.x=(d.remote?rot.x*(1-blend):0)+blend*Math.atan2(home.y-goal.y,Math.hypot(goal.x-home.x,goal.z-home.z))
  }
  if(o.actor?.red918&&s.target<0){
   // Leave room for the native neck extension. Aim at the rider without moving it.
   const f=S(-.94,-.24,age)*(1-S(.19,.73,age))
   const local=goal.clone().sub(o.position).applyQuaternion(o.quaternion.clone().invert())
   const reserve=Math.max(0,o.scale.x*.53-local.z)
   o.position.addScaledVector(V(0,0,-1).applyQuaternion(o.quaternion),reserve*f)
   const correction=Math.atan2(local.y-o.scale.x*.124+.35*(local.z+reserve-o.scale.x*.354),local.z+reserve)
   o.rotateX(-f*T.MathUtils.clamp(correction,-.28,.28))
  }
  if(close)o.position.lerp(stage,S(-.21,0,age)*(1-S(.02,.25,age)))
  o.position.y=Math.max(.035,o.position.y)
  if(o.actor){
   const strikeAt=profile(o.actor.code)?.contact??contacts[style]??.51
   if(o.perform983?.axis)o.perform983.target(o.worldToLocal(goal.clone()))
   const phase=o.perform983?.axis?T.MathUtils.clamp(strikeAt+age/o.perform983.spec.secs,0,1):style===162?Math.min(1,t/impact*.848):t<impact?strikeAt*t/impact:strikeAt+(1-strikeAt)*S(0,.75,age)
   if(o.quasar)aim921(o,goal,phase)
   if(o.actor.nova919)line919(o,goal,phase)
   if(o.flight){
    o.pose(turn.time,null)
    o.flight(age<0?.315*t/impact:.315+.685*Math.min(1,age/2.74),o.worldToLocal(goal.clone()))
   }else o.pose(turn.time,phase,'Attack',blend)
   o.resonator?.contact(goal,age)
   o.punch?.contact(goal,age)
   if(o.dual){o.dual.align(goal,age);tracers(o,goal,age,light)}
   o.formula?.contact(goal,age)
   if(o.junk)o.junk.contact(goal,age)
   if(o.runner){
    const tip=goal.clone().sub(o.runner.fist().multiplyScalar(o.scale.x).applyQuaternion(o.quaternion))
    tip.y=Math.max(.025,tip.y)
    o.position.lerp(tip,S(-.22,0,age)*(1-S(.045,.29,age)))
   }
   if(o.perform983?.spec.unit26&&o.perform983.axis){o.clearRoad(o.actor.code===50321796?.035+1.86*S(0,.63,t)*(1-S(.6,.91,age)):.035);o.perform983.target(o.worldToLocal(goal.clone()))}
   if(o.perform983?.axis)shot983(light,o,goal,age)
   else if(!o.dual&&o.muzzle&&Math.abs(age)<.38)breath(light,o.muzzle(),goal,age,accent(o.actor.code,beams[style]),!d.exchange?.pair,d.exchange?.fromHit)
   if(o.project)o.project(o.worldToLocal(goal.clone()),Math.min(.18,(other?.currentSpan??1)*.13/o.currentSpan),phase)
   if(age>0&&(d.exchange?.fromHit))recoil(o,age,turn.time)
  }
 }
 function recoil(o,age,t){
  if(age<0||age>.5)return
  const u=age/.5,f=Math.sin(Math.PI*u)
  o.pose(t,(age*(o.guard?2.2:1.8)+.15)/1.32,'Hit',1-S(.28,.5,age))
  o.rotation.x-=.11*f
  o.fade(1)
 }
function bodyBox(b){
 b.updateMatrixWorld(true)
 const box=new T.Box3(),point=V()
 b.traverseVisible(o=>{
  if(!o.isMesh)return
  const attr=o.geometry.attributes.position
  for(let i=0;i<attr.count;i++)box.expandByPoint(point.fromBufferAttribute(attr,i).applyMatrix4(o.matrixWorld))
 })
 return box
}
 function direct(o,goal,own,bike,d,age){
  // Keep the striking arm on the outside of a side-by-side duel. Crossing
  // ahead of the bikes leaves room for both riders and the weapon follow-through.
  const flank=o.perform983?.spec.fighter&&o.perform983.melee
  const side=flank?(d.punchSide??=(own.position.x<=bike.position.x?-1:1)):o.runner||o.junk||o.formula||o.punch||o.resonator?(d.punchSide??=(own.position.x<=bike.position.x?1:-1)):own.position.x<=bike.position.x?1:-1
  const box=bodyBox(bike)
  goal.x=side>0?box.min.x-.035:box.max.x+.035
  goal.y=bike.position.y+1.12
  if(o.junk||o.formula||o.punch||o.resonator){
   goal.z=bike.position.z
   if(Math.abs(age)<.55){
    const ray=new T.Raycaster(V(goal.x-side*2,goal.y,goal.z),V(side,0,0))
    const solid=h=>{
     if(!h.object.isMesh||!h.object.visible)return false
     if(!flank)return true
     for(let n=h.object;n&&n!==bike;n=n.parent)if(!n.visible)return false
     return h.object!==bike.userData.shadow&&h.object.material?.opacity!==0
    }
    let edge=ray.intersectObject(bike,true).find(solid)
    if(flank&&!edge){
     for(const dy of [-.12,-.24,.13,-.36]){
      ray.ray.origin.y=bike.position.y+1.12+dy
      edge=ray.intersectObject(bike,true).find(solid)
      if(edge){goal.y+=dy*S(-.55,-.15,age)*(1-S(.13,.55,age));break}
     }
    }
    if(edge)goal.x=T.MathUtils.lerp(goal.x,edge.point.x,S(-.55,-.15,age)*(1-S(.13,.55,age)))
   }
  }
  if(o.perform983?.flight84){
   const r=o.perform983,u=r.spec.hit+age/r.spec.secs
   const base=o.rotation.y,yaw=Math.atan2(goal.x-o.position.x,goal.z-o.position.z)
   o.rotation.y+=Math.atan2(Math.sin(yaw-base),Math.cos(yaw-base))*S(-1.46,-.71,age)*(1-S(.14,.96,age))
   if(u>=0&&u<=1){
    o.pose(d.time,u,'Attack',poseWeight(styles[o.actor.code],u))
    r.flight84(goal,age,own)
   }else o.pose(d.time,null)
   o.updateMatrixWorld(true);d.contact=goal.clone();d.returnTime=1.23
   return
  }
  const base=o.rotation.y,yaw=o.runner||o.junk||o.formula||o.punch||o.resonator?side*Math.PI/2:Math.atan2(2*side,-.68)
  const turn=S(-1.56,-.38,age)*(1-S(.12,1.42,age))
  o.rotation.y=base+Math.atan2(Math.sin(yaw-base),Math.cos(yaw-base))*turn
  const reach=vector().fromArray(o.actor.reach??[0,.5,.3]).multiplyScalar(o.scale.x).applyQuaternion(o.quaternion)
  stage.copy(goal).sub(reach);stage.y=Math.max(.10,stage.y)
  if(styles[o.actor.code]===189)glide30({g:o},stage,age,side)
  else{
   const go=S(-1.88,-.12,age),back=S(.15,1.98,age)
   o.position.lerp(stage,go*(1-back))
   bendRoute(o,styles[o.actor.code],-side,go,back,age,d.time,{launch:0,span:1.84})
  }
  o.tag.visible=turn<.05
  const style=styles[o.actor.code],u=(profile(o.actor.code)?.contact??contacts[style])+age/(o.perform983?.spec.secs??1.84)
  if(u>=0&&u<=1){
   o.pose(d.time,u,'Attack',poseWeight(style,u))
   o.project?.(o.worldToLocal(goal.clone()),.04,u)
  }
  else o.pose(d.time,null)
  o.updateMatrixWorld(true)
  if(o.runner){
   const end=goal.clone().sub(o.runner.fist().multiplyScalar(o.scale.x).applyQuaternion(o.quaternion))
   o.position.lerp(end,S(-.22,0,age)*(1-S(.04,.27,age)))
   o.updateMatrixWorld(true)
  }
  if(o.formula||o.punch||o.resonator){(o.formula??o.punch??o.resonator).contact(goal,age);o.updateMatrixWorld(true)}
  if(o.junk){
   o.junk.contact(goal,age)
   o.updateMatrixWorld(true)
  }
  box.setFromObject(o.children[0],true)
  const dx=side>0?goal.x-box.max.x:goal.x-box.min.x
  const push=o.junk||o.formula||o.punch||o.resonator?0:side*dx<0?dx:dx*S(-.18,0,age)*(1-S(.02,.23,age))
  const adjust=d.remote?push*S(-.5,-.18,age)*(1-S(.23,.55,age)):push
  o.position.x+=adjust;box.translate(V(adjust,0,0))
  if(flank){
   const sweep=S(-1.74,-.84,age)*(1-S(-.82,-.23,age))+S(.21,.77,age)*(1-S(.8,1.82,age))
   const offset=-(4.6+o.scale.x*.38)*sweep
   o.position.z+=offset;box.translate(V(0,0,offset));o.updateMatrixWorld(true)
  }
  const rider=bodyBox(own)
  const zGap=Math.max(rider.min.z-box.max.z,box.min.z-rider.max.z)
  const xGap=Math.max(rider.min.x-box.max.x,box.min.x-rider.max.x)
  const clear=S(-1.99,-1.42,age)*(1-S(1.26,2.02,age))*S(.05,.76,Math.abs(age))
  const cross=(1-S(0,1.15+3.65*clear,zGap))*(1-S(0,.95+1.2*clear,xGap))
  // A spread wing can span the rider in plan while flying well above it.
  let bottom=box.min.y
  if((o.scar||o.perform983?.melee)&&cross){
   const v=V(),pad=.24+clear
   let near=Infinity
   for(const mesh of o.children[0].children){
    const attr=mesh.geometry.attributes.position
    for(let j=0;j<attr.count;j++){
     v.fromBufferAttribute(attr,j).applyMatrix4(mesh.matrixWorld)
     const distance=Math.max(rider.min.x-v.x,v.x-rider.max.x,rider.min.z-v.z,v.z-rider.max.z)
     near=Math.min(near,v.y+Math.max(0,distance-pad)*1.5)
    }
   }
   bottom=near
  }
  o.position.y+=Math.max(.045-box.min.y,cross*Math.max(0,rider.max.y+.14-bottom))
  d.contact=goal.clone();d.returnTime=2.02
 }
 function followAttacker(o,s,me,foe){
  const owner=o.userData.p?foe:me
  o.followX=o.position.x-owner.position.x;o.followZ=o.position.z-owner.position.z
  if(!s.strike?.remote&&!s.duelWindow70&&s.wiiRoof>0&&!(o.slot70?.rise>.05))o.position.y=Math.min(o.position.y,Math.max(.3,s.wiiHeight-o.height*o.scale.x-.35))
 }
 return (cards,s,me,foe,t)=>{
  light.clear();chase.clear()
  const d=s.strike
  if(!d)return
  if(s.action<0){
   if(d.shotCue)delete d.shotCue
   return
  }
  const find=slot=>cards.children.find(o=>o.userData.p*10+o.userData.i===slot)
  const from=find(s.action),to=find(s.target)
  if(from?.nova){
   d.actorStrike=true
   if(to?.actor&&d.hit&&d.exchange?.toHit)recoil(to,s.attackTime-d.impact,t+to.userData.i*.63)
   return
  }
  if(!d.hit&&from){
   const air=[from,to].filter(o=>o?.actor?.lift>.5||o?.flight)
   d.aerial=air.length>0;d.high=air.some(o=>o.escortRole===1)
  }
  // Pursuit owns its own impact flash. Only standalone hits need a pulse here.
  if(!d.partners&&d.actorStrike&&d.contact&&s.impactLight!==false&&!s.fall&&!d.blocked){
   const beats=d.beats??[d.impact]
   beats.forEach((h,i)=>pulse(light,d.contact,s.attackTime-h,(i===beats.length-1?1:.58)*(d.aerial?1.45:.82),d.exchange?.def&&!d.exchange.toHit,d.exchange?.fromHit?-1:1))
  }
  if(d.partners&&(!from||!to)){
   if(from?.actor||to?.actor){
    chase.run(from,to,d,s.attackTime,t,s.seat,s.impactLight!==false)
   }
   return
  }
  if(!from||from.fixed||to?.fixed)return
  const style=styles[from.actor?.code]
  if(style!=null)d.actorStrike=true
  if(!from.comet&&from.actor&&to?.actor&&d.exchange&&(d.exchange.pair||d.exchange.def)&&d.echo==null){
   d.airDuel=!!from.flight
   chase.run(from,to,d,s.attackTime,t,s.seat,s.impactLight!==false)
   followAttacker(from,s,me,foe)
   return
  }
  cueStrike(d,from,1,d.exchange?.pair?pairedLead:breathLead)
  const bike=s.action<10?foe:me
  a.copy(from.position);a.y+=from.height*from.scale.x*.48
  b.copy(to?.position??bike.position);b.y+=to?to.height*to.scale.x*.48:s.target<0?1:1.26
  hit.copy(b)
  if(d.remote&&(to||s.target<0)||!d.hit||!d.contact||from.dual&&Math.abs(s.attackTime-d.impact)<.021)d.contact=hit.clone()
  if(d.cross70&&s.target<0)d.contact.copy(hit)
  const goal=d.hit||d.remote?d.contact:hit
  if(style===162)d.beats=[.274,.438,.602,.848].map(u=>u*d.impact/.848)
  d.time=t+from.userData.i*.63
  // The flying body and its echoes share the same rider-relative frame.
  if(style===170){
   if(s.target<0){
    const edge=bodyBox(bike),side=from.position.x<bike.position.x?1:-1
    goal.x=side>0?edge.min.x-.855:edge.max.x+.855
    goal.y=bike.position.y+1.84
    const dir=goal.clone().sub(from.position)
    const face=Math.atan2(dir.x,dir.z),base=from.rotation.y
    const dt=s.attackTime-d.impact
    d.soloLoop=!s.stars?.[s.action]
    from.rotation.y+=Math.atan2(Math.sin(face-base),Math.cos(face-base))*S(-1.88,-.91,dt)*(1-S(1.86,2.83,dt))
   }
   d.flightGoal=goal.clone()
   from.pose(d.time,null)
  }else if(s.target<0&&style!=null&&!ranged.has(style))direct(from,goal,bike===foe?me:foe,bike,d,s.attackTime-d.impact)
  else fly(from,a,goal,d,d,s,to)
  const age=s.attackTime-d.impact
  if(s.impactLight!==false&&s.target<0&&age>=0&&age<.62){
   const p=age/.62
   light.glow(goal,style===170?.94:.39,(1-p)*(style===170?1:.80),0xffb636)
   for(let j=0;j<22;j++){
    const v=V(Math.sin(2.4*j),.6*Math.cos(j),Math.cos(2.4*j)).normalize()
    light.ray(goal.clone().addScaledVector(v,2*p),goal.clone().addScaledVector(v,3.6*p),.035,0xffcc70,1-p)
   }
  }
  if(to?.actor&&d.exchange?.toHit){
   let since=age
   if(style===162){
    const last=[.274,.438,.602,.848].filter(x=>x*d.impact/.848<=s.attackTime).at(-1)
    if(last!=null)since=s.attackTime-last*d.impact/.848
   }
   recoil(to,since,t+to.userData.i*.63)
  }
  if(to&&d.exchange?.shield&&age>=0&&age<.45){
   group.visible=true;group.position.copy(b)
   const radius=Math.max(.52,to.currentSpan*.56)
   group.scale.setScalar(radius*(.95+.09*S(0,.09,age)))
   group.rotation.y=t*1.2
   shell.material.opacity=Math.max(0,.85-1.9*age)
   glass.material.opacity=Math.max(0,.28-1.9*age)
  }
  followAttacker(from,s,me,foe)
 }
}
