import * as T from 'three'

// Both verified and built-in roads finish their riding camera before render.
export function entryCamera(scene){
 const centre=new T.Vector3(),aim=new T.Vector3(),box=new T.Box3()
 let source
 let focus910=0,spread910=0
 const starCentre=new T.Vector3(),size910=new T.Vector3()
 let nova=0,ceiling=Infinity,pitch=0,liftY=0,weight=0,sy=0,clock=-1,air=0,shake=0,wide=0,arc=0,crowd=0
 const before=scene.onBeforeRender
 scene.onBeforeRender=function(renderer,world,camera,...args){
  before?.call(this,renderer,world,camera,...args)
  camera.userData.pathCamera=false
  if(camera.userData.incomingShot)return
  if(focus910&&camera.isPerspectiveCamera&&performance.now()-clock<250){
   const w=focus910
   const dist=Math.max(4,spread910*1.52)
   const offset=new T.Vector3(.88,.12,.54).normalize().multiplyScalar(dist)
   const pos=starCentre.clone().add(offset)
   const rot=camera.quaternion.clone()
   camera.position.lerp(pos,w)
   camera.lookAt(starCentre)
   camera.rotateY(-.102)
   camera.quaternion.slerp(rot,1-w)
   camera.fov=T.MathUtils.lerp(camera.fov,53,w)
   camera.updateProjectionMatrix();camera.updateMatrixWorld()
   return
  }
  if(source&&camera.isPerspectiveCamera&&performance.now()-clock<=250){
   followSource(source,camera)
   camera.userData.pathCamera=true
   return
  }
  if(!(nova||pitch||weight||air||wide||shake||crowd)||!camera.isPerspectiveCamera||performance.now()-clock>250)return
  if(nova&&camera.fov>38&&!source){
   camera.position.z+=nova*5.6
   camera.rotateX(nova*.238)
   camera.fov+=nova*10
   camera.updateProjectionMatrix()
   camera.updateMatrixWorld()
  }
  if(crowd){
   camera.position.y+=crowd*.23
   camera.position.z+=crowd*.63
   camera.rotateX(Math.min(.34,crowd*.019))
   camera.fov+=Math.min(14,crowd*.95)
   camera.updateProjectionMatrix()
   camera.updateMatrixWorld()
  }
  if(shake||pitch){
   camera.position.y=Math.min(ceiling,camera.position.y+liftY)
   camera.rotateX(pitch+.009*shake)
   camera.rotateY(-.004*shake)
   camera.updateMatrixWorld()
  }
  if(air){
   if(arc){
    camera.position.z+=arc*3.2
    camera.position.y+=arc*1.9
   }
   camera.rotateX(air*.068)
   camera.updateMatrixWorld()
  }
  if(wide){
   camera.fov+=wide*15
   camera.updateProjectionMatrix()
  }
  if(!weight)return
  const range=camera.position.distanceTo(centre)
  camera.getWorldDirection(aim).multiplyScalar(range).add(camera.position).lerp(centre,weight)
  camera.lookAt(aim)
  camera.fov+=Math.min(18,Math.max(0,sy-camera.fov))*weight
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
 }
 return (events,s,dt)=>{
  source=!s.fall&&s.action<0&&events.find(e=>s.followEntry&&e.type==='in'&&e.base&&e.o.actor.entry?.path&&e.age>=0&&e.age<e.len)
  const e=!source&&s.followEntry&&!s.fall&&s.action<0&&events.find(e=>e.type==='in'&&e.o?.actor&&!e.o.nova&&e.o.visible&&e.age>=e.start&&e.age<e.len)
  const star=s.followEntry&&!s.fall&&s.action<0&&s.dustFocus
  if(star){
   box.makeEmpty()
   for(const mesh of star.children[0].children){
    mesh.updateWorldMatrix(true,false);mesh.geometry.computeBoundingBox()
    box.union(visible.copy(mesh.geometry.boundingBox).applyMatrix4(mesh.matrixWorld))
   }
   box.getCenter(target);box.getSize(size910)
   const extent=Math.max(size910.x*.81,size910.y,size910.z*.94)
   const entering=events.some(x=>x.o===star&&x.sync&&x.type==='in')
   target.y+=extent*(entering?-.065:.01)
   if(!focus910){starCentre.copy(target);spread910=extent}
   starCentre.lerp(target,1-Math.exp(-dt*9))
   spread910=T.MathUtils.damp(spread910,extent*(entering?1.29:1),6,dt)
  }
  focus910=T.MathUtils.damp(focus910,star?1:0,star?7:5,dt)
  if(focus910<.002||s.phase==='ready'||s.fall||s.action>=0)focus910=0
  const impact=s.attackTime-s.strike?.impact
  const d=s.action>=0&&!s.fall?s.strike:null
  ceiling=s.duelWindow70&&s.wiiHeight>1?s.wiiHeight-.72:Infinity
  shake=pitch=liftY=0
  if(d){
   const beats=d.beats??[d.impact]
   for(const [i,h] of beats.entries()){
    const age=s.attackTime-h
    if(age>=0&&age<.44)shake+=(s.shake??0)*(i===beats.length-1?1:.58)*T.MathUtils.smoothstep(age,0,.045)*(1-T.MathUtils.smoothstep(age,.045,.26))*.52
   }
   if(d.aerial&&!d.airDuel&&!d.flightGoal){
    const span=d.returnTime??.9
    const lift=T.MathUtils.smoothstep(s.attackTime,.03,Math.max(.25,beats[0]-.52))*(1-T.MathUtils.smoothstep(impact,.43,span-.14))
    liftY=s.duelWindow70?0:lift*(d.high?1.7:.62)
    pitch=lift*(s.duelWindow70?.105:d.high?.31:.165)
   }
  }
  const loop=s.action>=0&&(s.strike?.flightGoal||s.strike?.airDuel)&&s.strike.echo==null
  const fleet=Object.values(s.stars??{}).some(g=>g.count>1&&(g.spent??0)<g.count)
  const flight=fleet||loop
  const arcTime=d?.soloLoop?impact*2.74/(.685*2.86):impact
  const lift=loop?1.7+3.5*T.MathUtils.smoothstep(arcTime,-.45,.68)*(1-T.MathUtils.smoothstep(arcTime,1.91,2.69)):fleet?2.1:1
  air=s.fall||s.phase==='ready'?0:T.MathUtils.damp(air,flight?lift:0,flight?5:3,dt)
  if(air<.001)air=0
  const rise=loop?T.MathUtils.smoothstep(arcTime,-.14,.82)*(1-T.MathUtils.smoothstep(arcTime,1.82,2.61)):0
  arc=s.fall||s.phase==='ready'?0:T.MathUtils.damp(arc,rise,6,dt)
  wide=s.fall||s.phase==='ready'?0:T.MathUtils.damp(wide,loop||fleet?1:0,4,dt)
  if(wide<.001)wide=0
  crowd=s.phase==='ready'||s.fall?0:T.MathUtils.damp(crowd,Math.max(0,(s.tierHeight??0)-7),4,dt)
  if(s.wiiHeight>0)crowd=Math.min(crowd,Math.max(0,s.wiiHeight-7))
  if(crowd<.001)crowd=0
  nova=s.phase==='ready'||s.fall?0:T.MathUtils.damp(nova,s.novaView?1:0,5,dt)
  if(nova<.001)nova=0
  clock=performance.now()
  if(e){
   box.makeEmpty()
   for(const mesh of e.o.children[0].children){
    mesh.updateWorldMatrix(true,false)
    mesh.geometry.computeBoundingBox()
    box.union(visible.copy(mesh.geometry.boundingBox).applyMatrix4(mesh.matrixWorld))
   }
   if(!box.isEmpty()){
    box.getCenter(target)
    if(!weight)centre.copy(target)
    centre.lerp(target,1-Math.exp(-dt*6))
    sy=54+Math.min(18,(box.max.y-box.min.y)*2)
   }
  }
  weight=T.MathUtils.damp(weight,e ? .88 : 0,5,dt)
  if(weight<.001||s.phase==='ready'||s.fall)weight=0
 }
}
const target=new T.Vector3(),visible=new T.Box3()

const S=(a,b,x)=>T.MathUtils.smoothstep(x,a,b)
const V=(...v)=>new T.Vector3(...v)
function followSource(e,cam){
 const actor=e.o.actor,id=actor.code,meteor=24696097,elapsed=e.age
 const p={n:actor.clips.enter.length},a={intro:e.start,body:p.n/30,blend:e.tail}
 const {x,y,z,home:base,heading:yaw}=e.base,v=V(x,base,z)
 const ratio=e.o.scale.x/actor.entry.span
 const path={aim:actor.entry.path,size:actor.entry.size*ratio}
 const local=elapsed-a.intro,f=T.MathUtils.clamp(local*30,0,p.n-1)*(path.aim.length-1)/(p.n-1)
 const i=Math.min(path.aim.length-2,Math.floor(f)),sample=path.aim[i].map((x,k)=>T.MathUtils.lerp(x,path.aim[i+1][k],f-i))
 const focus=V(...sample).multiplyScalar(ratio).applyAxisAngle(V(0,1,0),yaw).add(V(v.x,y,v.z))
 const home=v.clone().add(V(0,e.o.height*e.o.scale.y*.5,0))
 const tail=S(a.body,a.body+a.blend,local)
 focus.lerp(home,tail)
 const front=false
 const reach=Math.max(3.25,path.size*1.46)*Math.max(1,1.16/cam.aspect)
 const dir=front?V(.59,.17,-.8):V(.13,.16,.98)
 if(id===meteor){
  const swoop=S(0,1.25,local)*(1-S(1.36,3.7,local))
  dir.set(front?.45:.25,.18+.16*swoop,front?-.88:1)
 }
 const dist=reach*(id===meteor?1+.26*S(1.3,1.93,local)*(1-S(2.6,4.6,local)):1)
 if(e.o.comet&&local>0){
  const torso=e.o.comet.worldP[97].clone().lerp(e.o.comet.worldP[2],.5)
  focus.copy(e.o.localToWorld(torso))
 }
 const pos=focus.clone().addScaledVector(dir.normalize(),dist)
 pos.x=T.MathUtils.clamp(pos.x,-8.1,8.1)
 if(front&&Math.abs(pos.x-focus.x)<dist*.55)pos.z=focus.z-dist*.95
 const weight=front?1:(id===meteor?1:S(0,a.intro*.93,elapsed))*(1-S(a.body-.12,a.body+a.blend,local))
 const origin=cam.getWorldDirection(V()).multiplyScalar(13).add(cam.position)
 cam.position.lerp(pos,weight)
 cam.lookAt(origin.lerp(focus,weight))
 cam.updateMatrixWorld()
}
