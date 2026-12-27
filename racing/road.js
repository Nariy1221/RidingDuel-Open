import {riderView} from './rider-view.js'
import {startArt,lightArt} from './art-style.js'
import {mapPass} from './visibility.js'
import {focusMix,roadInstance} from '../effects/escort.js'
import {classicView,alignSection} from './classic-view.js'
import {accident} from '../effects/accident.js'
import {fieldOutline} from './field-outline.js'
import {drawRate,castFrame,castRelease} from './beats.mjs'
import {createThemeLifecycle} from './theme-lifecycle.js'
import {firstBend} from './race.mjs'
import {reaction,damageOverlay} from '../effects/recoil.js'
import {paintStrike} from '../effects/strike.js'
import {rider} from './rider.js'
import {formation} from '../effects/formation.js'
import {warmEffects} from '../effects/warmup.js'
import {performancePanel,trackTimings} from '../client/performance.js'
import {adapt,graphicsContext} from './quality.js'
import {getTrack} from './tracks.mjs'
import {computeSprintSpec} from './track-physics.mjs'
import {bikePose} from './bike-pose.mjs'
import {integrateLookahead,sampleCurvature} from './route.mjs'
import themes from './map-themes.js'
import * as T from 'three'
const scene=new T.Scene(),cam=new T.PerspectiveCamera(55,16/9,.1,640)
const {canvas,gl,software}=graphicsContext(document.querySelector('#world'))
const renderer=new T.WebGLRenderer({canvas,context:gl,alpha:true,powerPreference:'high-performance',antialias:!!gl.getContextAttributes()?.antialias})
renderer.localClippingEnabled=true
export const meter=performancePanel(renderer)
const timing=trackTimings()
const updateResolution=adapt(renderer,software)
scene.fog=new T.FogExp2(0xffac93,.0105)
const hemi=new T.HemisphereLight(0xf8efff,0x7682bc,1.8);scene.add(hemi)
const light=new T.DirectionalLight(0xffddbb,2.3);light.position.set(6,9,-7);scene.add(light)
const cube=new T.BoxGeometry(), mats=new Map()
function part(parent,x,y,z,w,h,d,c,lit=false,g=cube){
 const id=c+'_'+lit
 if(!mats.has(id))mats.set(id,lit?new T.MeshBasicMaterial({color:c}):new T.MeshStandardMaterial({color:c,roughness:.48}))
 const a=new T.Mesh(g,mats.get(id));a.scale.set(w,h,d);a.position.set(x,y,z);parent.add(a);return a
}
function group(p){const g=new T.Group();p.add(g);return g}
const sun=part(scene,0,23,-230,27,27,1,0xffefb6,true,new T.CircleGeometry(1,64))
sun.material.fog=false
const classic=classicView(scene)
let seed=119
const rand=()=> (seed=seed*16807%2147483647)/2147483647
const sections=[]
for(let i=0;i<60;i++){
 const s=group(scene);sections.push(s)
 part(s,0,-.22,0,18,.44,6.08,0x20263d)
 for(const k of [-1,1]){
 part(s,8.6*k,.56,0,.45,1.15,6.1,0x303651)
 part(s,8.6*k,1.18,0,.49,.09,6.12,0x68faff,true)
 part(s,8*k,.015,0,.16,.03,6.1,0xffaf66,true)
 part(s,2.8*k,.02,0,.14,.03,3,0xb1bfd8,true)
 part(s,6.3*k,.022,0,.14,.035,2.6,0x7792b2,true).rotation.y=.16*k
 part(s,8.3*k,.68,0,.14,.68,1.7,i%3?0x66749b:0xff724d,true)
 if(i%2===0){
 const h=rand()*46+8,x=k*(21+rand()*34)
 part(s,x,h/2-49,0,10,h+80,10,rand()>.5?0x332958:0x202b52)
 for(let j=1;j<h;j+=3)part(s,x,h-9-j,5.02,8,.24,.03,rand()>.5?0xe589a8:0x70bbdc,true)
 part(s,x-5*k,h/2-49,3,.12,h+80,.27,0x6f96cf,true)
 }
 if(i%6===0){
 part(s,8.6*k,4.5,0,.25,9,.35,0x192341)
 part(s,7.65*k,8.9,0,2.25,.18,.38,0x81ffff,true)
 }
 }
 if(i%12===0){
 part(s,0,9.3,0,18,.8,.6,0x181833)
 part(s,0,9,0,17,.12,.65,0xff588d,true)
 for(let j=-2;j<=2;j++)part(s,j*1.4,9.4,.31,.85,.25,.03,0x83fffa,true).rotation.z=.35
 }
}
// Batch the repeated road pieces by material.
const pools=new Map()
for(const s of sections){
 for(const child of s.children){
  const mat=child.material
  if(!pools.has(mat))pools.set(mat,[])
  child.updateMatrix();pools.get(mat).push([s,child.matrix])
 }
 s.clear();s.matrixAutoUpdate=false
}
const batches=Array.from(pools,([mat,parts])=>{
 const obj=new T.InstancedMesh(cube,mat,parts.length)
 obj.frustumCulled=false;obj.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(obj)
 return {obj,parts}
})
// Lazy track theme lifecycle manager: only the active procedural theme is instantiated;
// switching to a different theme disposes the previous theme's GPU resources cleanly,
// while switching between routes of the same theme reuses it.
const themeFactories=Object.fromEntries(Object.entries(themes).map(([key,t])=>[key,()=>t.create(scene)]))
const {loadedThemes,activateTheme}=createThemeLifecycle(themeFactories,warmTrack)
let scenery=null,theme=null
let activeTrack=getTrack('classic')
let activeSprint=computeSprintSpec(activeTrack.route)
const _scissorPrev=new T.Vector4()
function warmTrack(trackObj){
 if(!trackObj||!trackObj.prepareForWarmup)return
 trackObj.prepareForWarmup()
 const prevTest=renderer.getScissorTest()
 renderer.getScissor(_scissorPrev)
 try{
  renderer.setScissor(0,0,1,1)
  renderer.setScissorTest(true)
  pass.draw(scene,cam)
  if(trackObj.skyScene)renderer.render(trackObj.skyScene,cam)
 }catch{}
 finally{
  renderer.setScissor(_scissorPrev)
  renderer.setScissorTest(prevTest)
  trackObj.finishWarmup()
 }
}
export function setTrack(id,sprintSpec=null){
 const track=getTrack(id)
 timing.begin(track.id)
 activeTrack=track
 activeSprint=sprintSpec||computeSprintSpec(track.route)
 theme=themes[track.theme]??null
 const isClassic=!theme
 sun.visible=isClassic
 classic.enable(isClassic,[me,foe],bikeShadowGeo,bikeShadowMat)
 for(const b of batches)b.obj.visible=isClassic
 scenery=activateTheme(track.theme,track.route)
 const app=document.getElementById('app')
 if(app)app.style.background=''
 if(theme){
  theme.apply(scene,hemi,light,app)
 }else{
  scene.fog.color.setHex(0xffac93);scene.fog.density=.0105
  hemi.color.setHex(0xf8efff);hemi.groundColor.setHex(0x7682bc);hemi.intensity=1.8
  light.color.setHex(0xffddbb);light.intensity=2.3
  if(app)delete app.dataset.track
 }
 return activeTrack.id
}
const tmp=new T.Matrix4(),flatShadow=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),-Math.PI/2)
const _projVec=new T.Vector3(),_camGoal=new T.Vector3(),_camTarget=new T.Vector3(),_camLook=new T.Vector3(),_camAim=new T.Vector3()
const seat=Number(document.documentElement.dataset.seat)||0,me=rider(seat),foe=rider(1-seat)
scene.add(me,foe);startArt()
const bikeShadowGeo=new T.CircleGeometry(1,32)
const bikeShadowMat=new T.MeshBasicMaterial({color:0x06091c,transparent:true,opacity:.72})
for(const b of [me,foe]){
 const shadow=new T.Mesh(bikeShadowGeo,bikeShadowMat)
 shadow.rotation.x=-Math.PI/2;shadow.position.y=.052;shadow.scale.set(.73,2.3,1);b.add(shadow);b.shadow=shadow
}
const classicArt=batches.map(b=>b.obj)
const {ride,showCards,cards,stats:formationStats}=formation(scene)
import {mode as mode861,upgraded as up861} from './art-style.js'
import {finish861} from './scene-light.js'
const finishPass=finish861(renderer,scene,mode861,up861,software)
const pass=mapPass(renderer,scene,()=>scenery?.root??batches)
const crash=accident(scene,cam,[me,foe],cards)
export {showCards}
const outline=fieldOutline(renderer,cam,({p,i})=>i===-1?foe:cards.children.find(c=>c.userData.p===p&&c.userData.i===i))
export function highlightField(marks,now){outline(marks,now)}
export function aimPoints(){
 const list=[]
 for(const c of cards.children){
  if(!c.visible)continue
  const {p,i}=c.userData
  const v=c.getWorldPosition(_projVec)
  if(i<5)v.y+=c.height*c.scale.x*.52
  v.project(cam)
  if(Math.abs(v.z)>1)continue
  list.push({p,i,x:(v.x+1)*800,y:(1-v.y)*450})
 }
 const at=foe.visible&&riderAnchor(1)
 if(at)list.push({p:1,i:-1,...at})
 return list
}
const pointerRay=new T.Raycaster()
export function riderAnchor(p){
 const v=(p?foe:me).getWorldPosition(_projVec)
 v.y+=1.1;v.project(cam)
 return v.z>=-1&&v.z<=1?{x:(1+v.x)*800,y:(1-v.y)*450}:null
}
export function fieldAnchor({p,i}){
 const o=cards.children.find(o=>o.visible&&o.userData.p===p&&o.userData.i===i)
 if(!o)return null
 const v=o.getWorldPosition(_projVec)
 v.y+=i<5?Math.max(.95,(o.height??1)*o.scale.x*.8):.53
 v.project(cam)
 if(v.z>1||v.z< -1)return null
 return {x:(1+v.x)*800,y:(1-v.y)*450}
}
export function pickField(x,y){
 pointerRay.setFromCamera({x,y},cam)
 const hits=[]
 for(const root of cards.children){
  if(!root.visible)continue
  const {p,i}=root.userData
  const meshes=i<5?[...root.children[0].children,root.tag]:root.children.slice(0,2)
  for(const m of meshes){
   if(!m?.visible)continue
   if(m.isMesh&&i<5&&!m.geometry.boundingSphere)m.geometry.computeBoundingSphere()
   const hit=pointerRay.intersectObject(m,false)[0]
   if(hit)hits.push({p,i,d:hit.distance})
  }
 }
 return hits.sort((a,b)=>a.d-b.d)[0]
}
let dist=0,t=0,offset=0,speed=0,focus=0,side=0,foeLane=2.45,ebBend=0
const wind=document.querySelector('#wind').getContext('2d')
const arch=group(scene)
for(const d of [-1,1]){
 part(arch,d*8,3.4,0,.26,6.8,.3,0x8bfcff,true)
 for(let i=0;i<14;i++)part(arch,d*7.8,.09,-3+i*3,.45,.05,1.8,0xffb550,true)
}
for(let i=0;i<32;i++)for(let j=0;j<2;j++)part(arch,-7.75+.5*i,.064,j*.5,.5,.03,.5,(i+j)%2?0xffffff:0x141a34,true)
part(arch,0,6.6,0,16,.27,.4,0x85f5ff,true)
// The finish gate is rigid. Upload its parts once, then move only the parent.
const gateParts=arch.children.slice()
arch.clear()
for(const material of new Set(gateParts.map(o=>o.material))){
 const parts=gateParts.filter(o=>o.material===material)
 const instances=new T.InstancedMesh(cube,material,parts.length)
 parts.forEach((o,i)=>{o.updateMatrix();instances.setMatrixAt(i,o.matrix)})
 arch.add(instances)
}
const step=(x,y,k)=>x+(y-x)*(1-Math.exp(-k))
export function road(dt,state){
 pass.stats.removed=0
 const {phase,drawTime,action,steer}=state
 const race=phase==='race',stand=phase==='ready',r=state.race
 // raceStep already advanced the bike on the frame that awards first turn.
 const grid=stand||race||state.finishFrame
 if(stand){offset=state.startX??-2.4;side=0;focus=0;foeLane=2.45;if(!state.rev)t=0}
 t+=dt
 const f=state.fall
 if(!f)crash.clear()
 if(f){
  if(f.base==null){
   f.base=dist
   crash.enter(f,state.motion)
   f.x=f.p?foeLane:offset
   if(sun.visible){
    const bike=f.p?foe:me
    f.x=bike.classicX??f.x
    f.base=dist-(bike.classicZ??0)
    f.contactLayer=true
   }
   f.edge=!scenery?8.36:activeTrack.theme==='earthbound'?8.33:8.42
  }
  dist=f.base+crash.travel(f.age)
  speed=3.6*crash.speed(f.age)
 }else if(state.motion?.meters!=null){
  dist=state.motion.meters;speed=state.motion.v
 }else if(grid){
  dist=r.meters;speed=r.speed
 }else{
  const cruise=state.motion?.v??(145+state.sp[0]*6+state.throttle*24-Math.max(0,state.stun)*45)
  const prev=speed
  speed=state.motion?cruise:step(speed,cruise,dt*(state.stun>0?3:1.18))
  dist+=dt*(speed+prev)/7.2
 }
 state.trackMeters=dist
 const boost=T.MathUtils.smoothstep(speed,175,220)
 const route=scenery?.route||activeTrack.route
 const visScale=scenery?1.85:1
 const la=integrateLookahead(route,dist,firstBend,6,6,94,visScale)
 if(stand)ebBend=0
 const bend=ebBend=T.MathUtils.damp(ebBend,la.leanBend,3.5,dt)
 const curve=la.xAt
 const yawAt=la.yawAt
 const trackEnv={app:document.getElementById('app'),fog:scene.fog,hemi,light}
 if(scenery){
  scenery.update(dist,t,curve,yawAt,dt,bend,speed,trackEnv)
 }else{
  classic.follow(route,dist)
  sections.forEach((s,i)=>{
   const z=32-((i*6+360-dist%360)%360)
   alignSection(s,z,curve)
  })
  for(const s of sections)s.updateMatrix()
  for(const {obj,parts} of batches){
   parts.forEach(([s,m],i)=>obj.setMatrixAt(i,roadInstance(state,s,m,tmp)))
   obj.instanceMatrix.needsUpdate=true
  }
 }
 if(f){
  arch.visible=false
  finishPass(cam,me,foe,cards,dist,curve,null,state);crash.render(f)
  cards.fallFrame(state,me,foe,t,dt)
  cam.updateProjectionMatrix()
  wind.clearRect(0,0,1600,900)
  meter.beforeDraw()
  try{
   if(scenery){renderer.autoClear=false;renderer.clear();scenery.renderSky(pass.sky,cam);renderer.clearDepth()}
   pass.draw(scene,cam);timing.submitted()
  }finally{renderer.autoClear=true;meter.afterDraw()}
  return Math.round(speed)
 }
 const gateMeters=activeSprint?.gateMeters??firstBend
 const z=(dist-gateMeters)*visScale
 arch.visible=z<18;arch.position.set(curve(z),0,z);arch.rotation.y=-yawAt(z)
 lightArt(scenery?.root??classicArt,hemi,light,scene.fog,software)
 const goal=stand?(state.startX??-2.4):state.motion?.x??(race?r.x:state.x)
 side=step(side,T.MathUtils.clamp((offset-goal)*.15-steer*.16,-.38,.38),dt*8)
 offset=state.motion?goal:step(offset,goal,dt*8)
 me.position.x=offset;me.rotation.z=side-bend*56
 const formationMix=T.MathUtils.smoothstep(dist,gateMeters+4,gateMeters+120)
 const motion=state.motion
 const delta=motion?.gap??(r.meters-r.enemyMeters)
 state.duelMix=focusMix(state,dt)
 const tracking=state.seat!=null
 const freeGap=T.MathUtils.clamp(delta,-150,45)
 const follow=tracking?T.MathUtils.smoothstep(Math.abs(freeGap),4,13)*(1-state.duelMix):0
 // Keep normal riding and every overtake at full scale. Only frame distant
 // combatants together during a card action.
 const shotGap=Math.sign(delta)*(6+1.8*Math.tanh((Math.abs(delta)-6)/1.8))
 const separation=!tracking?T.MathUtils.clamp(delta,-27,3.5):Math.abs(delta)<6?delta:T.MathUtils.lerp(freeGap,shotGap,state.duelMix)
 const cruiseGap=-6.8+(state.sp[0]-state.sp[1])*.15
 foe.position.z=motion?separation:T.MathUtils.lerp(separation,cruiseGap,formationMix)
 const rearGap=foe.position.z
 foeLane=motion?.otherX??T.MathUtils.lerp(state.foeX??2.45,2.7+Math.cos(t*.65)*.46,formationMix)
 foe.position.x=foeLane+curve(foe.position.z)
 // Camera easing and compressed attack shots must also respect the bike bodies.
 if(tracking&&Math.abs(rearGap)<4.05&&Math.abs(foe.position.x-me.position.x)<1.85){
  const dir=Math.sign(foeLane-goal)||(state.seat?-1:1)
  const center=T.MathUtils.clamp((me.position.x+foe.position.x)/2,-5.77,5.77)
  me.position.x=center-dir*.925;foe.position.x=center+dir*.925
 }
 // Ease the pair into passing lanes for the two inner escorts.
 if(state.wide>0&&!tracking){
  const sign=state.seat===1?1:-1
  const center=(me.position.x+foe.position.x)*.5
  const width=T.MathUtils.clamp(sign*(me.position.x-foe.position.x)*.5,2.9,3.8)
  const rowCenter=center*.38
  me.position.x=T.MathUtils.lerp(me.position.x,rowCenter+sign*width,state.wide)
  foe.position.x=T.MathUtils.lerp(foe.position.x,rowCenter-sign*width,state.wide)
 }
 foe.rotation.z=-bend*50
 // Follow the other rider's actual steering, even in a compressed battle shot.
 foe.bank=T.MathUtils.damp(foe.bank??0,(motion?.other?.steer||0)*-.16,8,dt)
 foe.rotation.z+=foe.bank
 if(sun.visible){
  bikePose(me.pose??={},offset,speed,sampleCurvature(route,dist),dt,stand)
  bikePose(foe.pose??={},foeLane,motion?.otherV??r.enemySpeed??speed,sampleCurvature(route,dist-delta),dt,stand)
 }
 // Keep the world-space camera path independent of the impulse on either bike.
 for(const [p,b] of [me,foe].entries()){
  const hit=b.recoil=reaction(state.hits[p])
  if(!p)b.position.z=0
  b.rotation.x=hit?.pitch??((state.rev||0)*(.055+.012*Math.sin(t*58)))
  const braking=(p?motion?.other:motion?.own)?.brake
  b.dive=T.MathUtils.damp(b.dive??0,braking?-.038:0,braking?12:7,dt)
  b.rotation.x+=b.dive
  b.rotation.y=hit?.yaw??0
  if(sun.visible){
   b.rotation.z=b.pose.roll
   b.rotation.y+=b.pose.yaw
   b.rotation.x+=b.pose.pitch
  }
  if(hit){
   b.position.x=T.MathUtils.clamp(b.position.x+hit.dx,-7.1,7.1)
   b.position.z+=hit.dz
   b.rotation.z=T.MathUtils.clamp(b.rotation.z+hit.roll,p?-.436:-.698,p?.436:.698)
  }
  if(state.bounce){
   const {age,dir,rear,push}=state.bounce
   const spring=Math.sin(age*13)*Math.exp(-age*4.2)
   const roll=(p?1:-1)*dir*spring
   b.rotation.z+=roll*(rear?.32:.56)
   b.rotation.y+=roll*.2
   b.rotation.x+=(p?-1:1)*push*spring*(rear?.34:.10)
   b.position.y=.17*Math.max(0,spring)
  }else b.position.y=0
  if(sun.visible){
   b.classicX=b.position.x-curve(b.position.z)
   b.classicZ=b.position.z
   classic.contact(b,flatShadow)
  }
  else b.shadow.quaternion.copy(b.quaternion).invert().multiply(flatShadow)
 }
 const cast=state.cast
 const hand=p=>{
  if(!cast||cast.p!==p)return [state.active===p?frame:0,false]
  const t=cast.age
  return [castFrame(t),t>=castRelease]
 }
 const frame=drawTime<0?0:Math.round(Math.min(195,drawTime*drawRate))
 const spin=(state.rev||0)*12
 const control=(p,bike)=>({
  stand,countdown:state.countdown,brake:bike?.brake,
  turn:sun.visible?(p?foe:me).pose.turn:T.MathUtils.clamp((bike?.steer??(p?0:steer))+bend*185,-1,1),
  onDraw:state.onDraw,cast:cast?.p===p?cast:null,draw:state.drawOwner===p&&drawTime>=0?state.drawId:null
 })
 me.step(dt,speed/3.6,...hand(0),spin,control(0,motion?.own))
 foe.step(dt,(motion?.otherV??(race?r.enemySpeed:speed))/3.6,...hand(1),spin,control(1,motion?.other))
 crash.hurt(state.hits)
 ride(me,foe,t,state,dt,{xAt:curve,yawAt,turn:T.MathUtils.clamp(la.leanBend/.0019,-1,1)})
 focus=step(focus,stand?0:1-formationMix,dt*4)
 const rear=tracking?Math.min(4,Math.max(0,rearGap)):0
 const bias=state.seat===1?-1:1
 const speedNorm=T.MathUtils.smoothstep(speed,105,235)
 const rumble=(sun.visible||stand||state.closeup||state.wide>0.3)?0:speedNorm*0.024
 const rx=rumble?Math.sin(t*37)*rumble:0
 const ry=rumble?Math.cos(t*49)*rumble*0.8:0
 cam.position.set(offset*(.80-.24*focus)+2.25*bias+rx,4.05+.55*focus+rear*.14-speedNorm*0.26+ry,9.25+.8*focus+rear*.94)
 cam.lookAt(offset*(.70-.24*focus)+.33*bias,1.48-speedNorm*0.08,-3.9+rear*.64)
 const speedFov=speedNorm*11.0
 cam.fov=56+focus*5+speedFov
 if(state.wide>0){
  const mix=state.wide,depth=tracking?T.MathUtils.clamp(rearGap,-6,4)*.5:rearGap*.5
  _camGoal.set(state.mid*.92,6.15+state.rackMix*.75-state.flight*1.4,12.5+state.flight*.48+state.rackMix*2.17+depth+Math.abs(depth)*.91)
  cam.position.lerp(_camGoal,mix)
  _camTarget.set(offset*(.70-.24*focus)+.33*bias,1.48,-3.9+rear*.64)
  _camLook.set(state.mid*.92,2.12-state.rackMix*.62+state.flight*.39,depth-2.25)
  cam.lookAt(_camTarget.lerp(_camLook,mix))
 }
 if(tracking){
  const farBehind=rearGap>8
  foe.visible=!farBehind
  if(farBehind)for(const o of cards.children)if(o.userData.p===1&&(!state.staged58||rearGap>25||o.position.z>10+(o.dimensions?.z||0)*o.scale.z))o.visible=false
  if(follow>0){
   _camAim.copy(cam.getWorldDirection(_camLook)).multiplyScalar(14).add(cam.position)
   _camGoal.set(offset*.84+bias*.95,5.3,10.9+(state.rackMix??0)*2)
   cam.position.lerp(_camGoal,follow)
   _camTarget.set(offset*.8,1.6,-4)
   cam.lookAt(_camAim.lerp(_camTarget,follow))
  }
 }
 if(state.closeup){
  const jack=state.closeup==='jack'
  cam.position.set(jack?-4.5:4.7,2.08,jack?-4.65:2.15)
  cam.lookAt(jack?3:-1.85,1.18,jack?-6.32:.48)
  cam.fov=jack?34:35
 }
 cam.updateProjectionMatrix()
 updateResolution(state.frameSeconds??dt,grid)
 riderView(cam,me,state)
 finishPass(cam,me,foe,cards,dist,curve,null,state)
 meter.beforeDraw()
 try{
  if(scenery){
   renderer.autoClear=false
   renderer.clear()
   scenery.renderSky(pass.sky,cam)
   renderer.clearDepth()
   pass.draw(scene,cam)
   renderer.autoClear=true
  }else{
   pass.draw(scene,cam)
  }
  timing.submitted()
 }finally{meter.afterDraw()}
 wind.clearRect(0,0,1600,900)
 const windFade=stand||state.closeup?0:(1-Math.min(0.65,(state.wide||0)*0.7))
 const windCount=windFade>0?Math.round(52+speedNorm*76+boost*36):0
 for(let j=0;j<windCount;j++){
  const a=j*2.39996,u=(j*.618+dist*.038)%1,x=Math.cos(a)*1020,y=Math.sin(a)*570,r=.48+.66*u
  const alpha=(.24+speedNorm*.28+boost*.22)*Math.sin(u*Math.PI)*windFade
  wind.strokeStyle=(theme?.wind||'rgba(182,244,255,')+alpha.toFixed(3)+')'
  wind.lineWidth=1.15+(j%3)*.65;wind.beginPath();wind.moveTo(800+x*r,355+y*r);wind.lineTo(800+x*(r+.06+u*(.18+speedNorm*.09)),355+y*(r+.06+u*(.18+speedNorm*.09)));wind.stroke()
 }
 if(scenery&&!state.closeup)theme.draw(wind,route,dist,dist-delta)
 if(state.action>=0)paintStrike(wind,cam,state,cards,me,foe)
 state.hits.forEach((h,p)=>damageOverlay(wind,cam,p?foe:me,h,p))
 return Math.round(speed)
}
foe.position.z=-8
export function getResourceStats(){
 return {
  trackId:activeTrack.id,poses:[me.pose,foe.pose],camera:cam.quaternion.toArray(),
  timing:{firstMs:timing.firstMs,last:timing.last},
  lighting:{sun:sun.visible,fog:scene.fog.color.getHex(),density:scene.fog.density,
   sky:hemi.color.getHex(),ground:hemi.groundColor.getHex(),ambient:hemi.intensity,
   key:light.color.getHex(),intensity:light.intensity},
  trackTheme:activeTrack.theme,
  loadedThemes:[...loadedThemes.keys()],
  renderer:renderer.info,
  formation:formationStats?.()??null
 }
}
if(typeof window!=='undefined')window.__rdStats=getResourceStats
export const prepared=warmEffects(renderer,scene)
