import {respectFlightFloor} from './entry-floor.js'
import {viewport} from '../client/viewport.js'
import {expandCamera} from '../racing/expand-camera.js'
import {makePillar} from './sync-pillar.js'
import {formationPlan,ringTrain,MIN_RADIUS} from './sync-layout.mjs'
import {bodyAnchor} from './body-anchor.js'
import {passCamera} from './pass-camera.js'
import {section,fitRadius} from './ring-fit.js'
import {monster} from './monster.js'
import {bindMotion} from './actor-motion.js'
import {animatedActor} from './actor.js'
import {elapsed,frame20,fullPillar,pillarCut,insertView} from './time20.js'
import * as T from 'three'
import {equation} from './equation20.js'
import {vert as bv,frag as bf,composite} from './gold20.js'
const $=id=>document.getElementById(id)
const vert=`
varying vec2 st;
varying vec3 n,wp,eye;
void main(){
 st=uv;n=normalMatrix*normal;wp=(modelMatrix*vec4(position,1.)).xyz;
 vec4 mv=viewMatrix*vec4(wp,1.);eye=-mv.xyz;
 gl_Position=projectionMatrix*mv;
}`
const frag=`
uniform sampler2D tex;
uniform float fade,gate,shine,mode;
varying vec2 st;
varying vec3 n,wp,eye;
void main(){
 vec4 c=texture2D(tex,st);if(c.a<.26)discard;
 vec3 N=normalize(n)*(gl_FrontFacing?1.:-1.);
 float rim=1.-abs(dot(N,normalize(eye)));
 float edge=smoothstep(.41,.83,rim)+length(fwidth(N))*.79+length(fwidth(c.rgb))*.94;
 vec3 col=c.rgb*(.82+.26*max(0.,dot(N,normalize(vec3(.25,.72,.59)))))+.055;
 float alpha=fade;
 if(mode<.5)col=mix(col,vec3(.77,1.,.91),shine);
 else if(mode<1.5){
 float d=gate-wp.z;
 float k=smoothstep(-.07,.07,d);
 vec3 gold=mix(vec3(.79,.42,.15),vec3(1.,.94,.71),clamp(edge,0.,1.));
 col=mix(col,gold,k)+vec3(1.,.8,.33)*exp(-abs(d)*8.);
 alpha*=mix(1.,.62+.38*min(1.,edge),k);
 }else{
 vec3 dark=vec3(.01,.025,.06)+vec3(.37,.94,.88)*pow(rim,3.);
 vec3 ice=vec3(.31,.53,.96)+vec3(.47,.47,.34)*(.6+.5*N.y+.35*N.x+.56*edge);
 col=mix(mix(dark,ice,smoothstep(0.,.48,shine)),col,smoothstep(.55,1.,shine));
 }
 gl_FragColor=vec4(col,alpha);
}`

const keys=[[0,0],[1.78,1.24],[2.74,2.28],[3.05,2.85],[5.16,5.95],[6.37,6.67],[6.94,7.44],[7.88,8.40],[8.47,9.15],[10.78,11.42],[12.66,13],[15,14]]
function clockAt(r){
 const i=keys.findIndex(([x])=>x>r)
 if(i<1)return keys.at(-1)[1]
 const [a,b]=keys[i-1], [d,e]=keys[i]
 return b+(r-a)/(d-a)*(e-b)
}

const ss=T.MathUtils.smoothstep
const white=new T.DataTexture(new Uint8Array([210,235,247,255]),1,1)
white.needsUpdate=true
function capture(actor,role,jump,model){
 const puppet=actor.actor?animatedActor(actor.actor,actor.materialEnv947):null
 if(puppet)bindMotion(puppet,actor.actor)
 const phase=actor.materialPhase??0
 const runner=jump&&!puppet?monster(model):null
 runner?.pose(phase,null)
 const input={speed:actor.input?.speed??145,steer:0,bend:0,tight:0}
 let lastPose=0
 const live=puppet??runner??actor,tracks=[]
 const snapshot=[],sections=[]
 if(jump){
  actor.updateWorldMatrix(true,true)
  const inverse=actor.matrixWorld.clone().invert()
  actor.children[0].traverse(m=>{
   if(!m.isMesh||!m.geometry.attributes.position||!m.visible)return
   snapshot.push(m.geometry.attributes.position.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(inverse,m.matrixWorld)))
   if(role)sections.push({position:snapshot.at(-1),index:m.geometry.index})
  })
 }
 const body=live.children[0],group=new T.Group(),root=new T.Group(),copy=new T.Group()
 body.updateWorldMatrix(true,true)
 const inv=live.matrixWorld.clone().invert()
 body.traverse(m=>{
  if(!m.isMesh||!m.geometry.attributes.position||!m.visible)return
  const geo=m.geometry.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(inv,m.matrixWorld))
  if(!geo.attributes.normal)geo.computeVertexNormals()
  const tex={value:m.material.map??m.material.uniforms?.albedo?.value??white}
  const uniforms={tex,fade:{value:1},gate:{value:0},shine:{value:0},mode:{value:role}}
  const front=new T.Mesh(geo,new T.ShaderMaterial({transparent:true,vertexShader:vert,fragmentShader:frag,uniforms,side:T.DoubleSide}))
  group.add(front)
  if(puppet||runner)tracks.push({mesh:m,geo,first:snapshot[tracks.length],matrix:new T.Matrix4()})
  copy.add(new T.Mesh(geo,new T.ShaderMaterial({glslVersion:T.GLSL3,vertexShader:bv,fragmentShader:bf,uniforms:{tex},side:T.DoubleSide})))
 })
 if(!group.children.length)return
 const box=new T.Box3().setFromObject(group,true),size=box.getSize(new T.Vector3()),centre=box.getCenter(new T.Vector3())
 if(size.length()<.001)return
 group.position.copy(centre).negate();root.add(group)
 const core=section(sections,centre,actor.scale)
 const yaw=role?1.05:.54
 const fieldScale=actor.scale.clone()
 if(!fieldScale.toArray().every(x=>Number.isFinite(x)&&x>0))fieldScale.setScalar(1)
 const fit=dim=>Math.min(2.28/dim.x,1.39/dim.y,2.58/dim.z)
 const studioScale=new T.Vector3().setScalar(fit(size))
 copy.scale.copy(studioScale)
 function pose(time,charge=0,launch){
  if(runner)runner.pose(phase+time,null)
  else if(!puppet)return
  if(puppet){
  // Some rigs sample a local phase, independent of the time passed to pose().
  // Advance only the copy. Substeps avoid a large first tick when a shot cuts in.
  const delta=Math.max(0,time-lastPose)
  lastPose=time
  const steps=Math.ceil(delta*30)
  puppet.guard=charge
  for(let n=0;n<steps;n++){
   puppet.motion?.step?.(delta/steps,input)
   puppet.perform983?.step(delta/steps,input,null)
  }
  if(launch?.frame!=null&&puppet.actor.junk930)puppet.pose(time,launch.frame/30,'Summon')
  else puppet.pose(time,null)
  }
  body.updateWorldMatrix(true,true)
  for(const {mesh,geo,matrix,first} of tracks){
   matrix.multiplyMatrices(inv,mesh.matrixWorld)
   const src=mesh.geometry.attributes,dst=geo.attributes
   dst.position.copyArray(src.position.array).applyMatrix4(matrix)
   if(!runner&&first&&launch&&launch.blend<1&&first.count===dst.position.count){
    const out=dst.position.array
    for(let k=0;k<out.length;k++)out[k]=T.MathUtils.lerp(first.array[k],out[k],launch.blend)
   }
   dst.position.needsUpdate=true
   if(src.normal){
    dst.normal.copyArray(src.normal.array).applyNormalMatrix(normalMatrix.getNormalMatrix(matrix))
    dst.normal.needsUpdate=true
   }else geo.computeVertexNormals()
  }
 }
 const normalMatrix=new T.Matrix3()
 function show(time,w,h,rot,fade,gate,shine,mode,charge=0,launch){
  if(fade>.001&&root.parent.visible)pose(time,charge,launch)
  root.visible=fade>.001
  if(launch?.fieldScale)root.scale.copy(launch.fieldScale)
  else root.scale.setScalar(Math.min(w/(size.x*Math.abs(Math.cos(rot))+size.z*Math.abs(Math.sin(rot))),h/size.y))
  if(jump&&role)root.rotation.set(0,rot,0)
  else root.rotation.y=rot
  for(const m of group.children)for(const [key,v] of Object.entries({fade,gate,shine,mode}))m.material.uniforms[key].value=v
 }
 function dispose(){
  runner?.dispose();puppet?.dispose();root.removeFromParent();copy.removeFromParent()
  for(const m of group.children){m.geometry.dispose();m.material.dispose()}
  for(const m of copy.children)m.material.dispose()
 }
 function studioCore(out){
  if(!bodyAnchor(live,out))out.copy(centre)
  else live.worldToLocal(out)
  return copy.localToWorld(out)
 }
 return {studioCore,core,size,root,show,pose,centre,group:copy,studioScale,yaw,dispose,
  fieldScale,
  get half(){return .5*this.screenWidth*studioScale.x/fieldScale.x}}
}
// Measure the projection along the direction of travel once per summon.
// Field scales remain proportional. The camera fits the group, not each mesh.
function frameStudio(items){
 for(const item of items){
  const {fieldScale:f,yaw,group,size}=item
  const a=Math.cos(yaw)*f.x,b=Math.sin(yaw)*f.z
  let lo=Infinity,hi=-Infinity
  for(const mesh of group.children){
   const pos=mesh.geometry.attributes.position
   for(let i=0;i<pos.count;i++){
    const x=a*pos.getX(i)+b*pos.getZ(i)
    lo=Math.min(lo,x);hi=Math.max(hi,x)
   }
  }
  item.screenWidth=hi-lo
 }
 const layout=formationPlan(items.map(o=>({width:o.screenWidth,height:o.size.y*o.fieldScale.y})))
 for(const [i,item] of items.entries()){
  item.studioScale.copy(item.fieldScale).multiplyScalar(layout.factor)
  item.offset=layout.offsets[i]
 }
 return layout.radius
}
function studio(){
 const bounds=new T.Box3()
 const projected=new T.Vector3()
const W=1440,H=810

const target=new T.WebGLRenderTarget(W,H,{count:2,type:T.HalfFloatType,minFilter:T.NearestFilter,magFilter:T.NearestFilter})
const scene=new T.Scene(),cam=new T.OrthographicCamera(-16/9,16/9,1,-1,.1,20)
cam.position.z=6
const output=new T.Scene(),screen=new T.OrthographicCamera(-1,1,1,-1,0,2)
const params={extent:new T.Vector2(1,1),albedo:target.textures[0],field:target.textures[1],pixel:new T.Vector2(1/W,1/H),radius:0,flowTime:0,ride:0,clock:0,spacing:0,ink:1,zoom:1,rings:3,stars:5,flow:true,grouped:0,enter:1}
const u=Object.fromEntries(Object.entries(params).map(([k,value])=>[k,{value}]))
output.add(new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,uniforms:u,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:composite})))

 return (ren,active,ride,rings,stars,cut,transition)=>{
  const view=viewport()
  expandCamera(cam,view)
  const extent=u.extent.value.set(view.width/1600,view.height/900)
  // Retain the original render budget without stretching the outline pass.
  const factor=Math.sqrt(extent.x*extent.y)
  const w=Math.max(1,Math.round(W*extent.x/factor)),h=Math.max(1,Math.round(H*extent.y/factor))
  if(target.width!==w||target.height!==h){
   target.setSize(w,h)
   u.pixel.value.set(1/w,1/h)
  }
  u.enter.value=transition.enter
  scene.clear()
  const c=clockAt(ride),role=c<2.28?0:1
  u.rings.value=rings;u.stars.value=stars
  const materials=active.slice(cut),grouped=materials.length>1
  u.grouped.value=Number(grouped)

  const visible=role?materials:active.slice(0,cut)
  const tilt=.291,half=Math.max(...materials.map(o=>o.half))+.1,r=u.rings.value
  const spacing=Math.min(Math.max(1.66,half*1.88)/Math.max(2,r-1),2.25/Math.max(1,r-1))
  const lead=.65*(r-1)*spacing
  const gaps=materials.length-1
  const distance=(lead+Math.min(1.26,half)+.12)


  visible.forEach((item,i)=>{
   if(role)item.pose(c)
   const g=item.group,scale=role?1:1/Math.sqrt(visible.length)
   g.rotation.set(0,item.yaw,tilt,'ZXY')
   g.scale.copy(item.studioScale).multiplyScalar(scale)
   g.position.copy(item.centre).negate().multiply(g.scale).applyEuler(g.rotation)
   // The adjusters retain their original handoff framing.
   let correction=0
   if(!role&&visible.length>1){
    bounds.setFromObject(g,true).getCenter(projected)
    const dx=projected.x/Math.cos(tilt)
    const dt=Math.max(0,c-(item.lastClock??c))
    item.lastClock=c
    item.center=T.MathUtils.damp(item.center??dx,dx,9,dt)
    correction=T.MathUtils.clamp(item.center,dx-.035,dx+.035)
   }
   const lane=(i-(visible.length-1)*.5)*1.63*scale
   const off=lane-correction
   if(role){
    // Keep one compact formation around the origin. Only takeoff is staggered.
    const {along,cross}=item.offset
    const delay=i*Math.min(.23,.54/Math.max(1,gaps))
    const fly=T.MathUtils.clamp((c-2.28-delay)/2.72,0,1)
    const left=(1-fly)*(1-fly*.54)*(1-ss(fly,.58,1)*fly)
    const x=T.MathUtils.lerp(along,distance+delay,left)
    const axisX=Math.cos(tilt),axisY=Math.sin(tilt)
    item.studioCore(projected)
    g.position.x+=-x*axisX-cross*axisY-projected.x
    g.position.y+=-x*axisY+cross*axisX-projected.y
   }else{
    g.position.x+=off*Math.cos(tilt);g.position.y+=off*Math.sin(tilt)
   }
   if(!role&&item.handoff){
    const {pivot,q,scale,progress:k}=item.handoff
    const end=new T.Vector3(off*Math.cos(tilt),off*Math.sin(tilt),0)
    const to=g.quaternion.clone()
    g.quaternion.copy(q).slerp(to,k)
    g.scale.lerp(scale,1-k)
    g.position.copy(item.centre).multiply(g.scale).negate().applyQuaternion(g.quaternion)
    g.position.add(end.lerp(pivot,1-k))
    // A launch pose may lift the head well above the rest pivot.
    // Frame its animated silhouette, leaving the initial projection intact.
    if(k>0&&c<1.4){
     bounds.setFromObject(g,true).getCenter(projected)
     const width=bounds.max.x-bounds.min.x,height=bounds.max.y-bounds.min.y
     const fit=T.MathUtils.lerp(1,Math.min(1,1.69/height,3.2/width),ss(k,0,.58))
     g.scale.multiplyScalar(fit)
     g.position.sub(projected).multiplyScalar(fit).add(projected.lerp(end,ss(k,0,.84)))
    }
   }
   scene.add(g)
  })

 const spread=ss(c,1.06,1.49)
 const punch=1-Math.pow(1-ss(c,1.225,1.61),3)+.073*ss(c,1.36,1.53)*(1-ss(c,1.53,1.83))
 cam.zoom=u.zoom.value=1-.21*ss(c,1.64,2.28)*(1-ss(c,2.85,4.97))
 cam.updateProjectionMatrix()
 u.spacing.value=spacing*spread
 u.radius.value=transition.hoopRadius*punch
  u.flowTime.value=elapsed(ride,true)*2.7;u.ride.value=ride;u.clock.value=c
  const auto=ren.autoClear,previous=ren.getRenderTarget(),color=ren.getClearColor(new T.Color()),alpha=ren.getClearAlpha()
  try{
   ren.setClearColor(0,0);ren.setRenderTarget(target);ren.clear();ren.render(scene,cam)
   ren.setRenderTarget(previous);ren.autoClear=false;ren.render(output,screen)
  }finally{ren.autoClear=auto;ren.setRenderTarget(previous);ren.setClearColor(color,alpha)}
 }
}
// Use the actual shot and the existing equation clock. Visibility here means
// a request, independent of the space the UI can offer on this frame.
export function syncOverlay(draw){
 let owner,snapshot
 function clear(){
  if(!owner)return
  const s=owner
  owner=snapshot=null
  draw(-1,[],0,0)
  s.syncView=null
  s.onSyncView?.(null)
 }
 function update(s,id,mode,view,time,levels){
  if(owner&&owner!==s)clear()
  owner=s
  const blue=view==='blue'
  const t=blue?elapsed(time,true):time
  const start=blue?elapsed(4.97,true):3.62,end=blue?elapsed(6.82,true):6.89
  const formulaVisible=draw.visibleAt(t,start,end)
  if(snapshot?.id!==id||snapshot.mode!==mode||snapshot.view!==view||snapshot.formulaVisible!==formulaVisible){
   snapshot=Object.freeze({id,mode,view,formulaVisible})
  }
  s.syncView=snapshot
  const safe=s.onSyncView?.(snapshot)
  draw(t,levels,start,end,safe)
 }
 return {update,clear}
}
// Defer WebGL resources and DOM overlays until a supported summon begins.
export function makeStage(scene){
 let stage
 return {
  begin(...args){stage??=createStage(scene);return stage.begin(...args)},
  get ownsCamera(){return !!stage?.ownsCamera},
  get insertCamera(){return stage?.insertCamera},
  reset(){stage?.reset()},
  tick(s,...args){if(s.syncView===undefined)s.syncView=null;stage?.tick(s,...args)},
  overlay(renderer){stage?.overlay(renderer)}
 }
}
function createStage(scene){
const root=new T.Group()
scene.add(root)
const base=new T.Vector3(-.65,5.36,-5.35),axis=new T.Vector3(0,0,-1)
const lerp=T.MathUtils.lerp
function effect(geo,color){
 const m=new T.Mesh(geo,new T.MeshBasicMaterial({color,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending}))
 root.add(m);m.renderOrder=4;return m
}
const hoops=Array.from({length:12},()=>{
 const group=new T.Group();root.add(group)
 for(const [r,w,color] of [[1,.022,0x35ff96],[.95,.005,0x28ff77],[1,.064,0x04a051]]){
 const ring=effect(new T.TorusGeometry(r,w,6,100),color)
 group.add(ring)
 }
 group.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),axis)
 return group
})
const disk=document.createElement('canvas');disk.width=disk.height=128
const ctx=disk.getContext('2d'),g=ctx.createRadialGradient(64,64,0,64,64,64)
for(const [i,a] of [[0,1],[.13,.94],[.27,.36],[.6,.09],[1,0]])g.addColorStop(i,'rgba(255,255,255,'+a+')')
ctx.fillStyle=g;ctx.fillRect(0,0,128,128)
ctx.fillStyle='#ffffffcd'
for(let j=0;j<8;j++){ctx.translate(64,64);ctx.rotate(Math.PI/4);ctx.translate(-64,-64);ctx.beginPath();ctx.moveTo(61,64);ctx.lineTo(64,6);ctx.lineTo(67,64);ctx.fill()}
const map=new T.CanvasTexture(disk)
const lights=Array.from({length:12},()=>{
 const star=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthTest:false,depthWrite:false,blending:T.AdditiveBlending}))
 root.add(star);star.renderOrder=8;return star
})

const jumpFX=[]
function jumpEffect(){
const foot=effect(new T.RingGeometry(.83,1,56),0x63ffbd)
foot.rotation.x=-Math.PI/2
const sparks=Array.from({length:16},()=>{
 const o=new T.Sprite(new T.SpriteMaterial({map,transparent:true,blending:T.AdditiveBlending,depthWrite:false,color:0x66ffca}))
 root.add(o);return o
})
return {foot,sparks}
}
function drawJump(j,from,to,age,hit,u,coil){
 const {foot,sparks}=jumpFX[j]??=jumpEffect()
 const k=coil*(1-ss(age,.45,.66))
 foot.visible=k>.001
 foot.position.copy(from);foot.position.y+=.045
 foot.scale.setScalar(.28+.77*coil+.55*u);foot.material.opacity=.7*k
 for(const [i,o] of sparks.entries()){
  const flash=i===0
  const p=i/sparks.length
  const v=Math.max(0,u-p*.41)
  o.visible=age<hit+.17
  o.position.copy(from).lerp(to,flash?1:u?v/u:0)
  if(!flash){
   o.position.y+=.18+.17*Math.sin(i*3.4+age*7)
   o.position.x+=.28*Math.sin(i*4.2)
  }
  o.scale.setScalar(flash?4.8:.45+.38*(1-p))
  o.material.opacity=flash?ss(age,hit-.14,hit)*(1-ss(age,hit,hit+.16)):(.36*k+.67*ss(u,0,.3))*(1-p)*(1-ss(age,hit-.13,hit+.14))
 }
}
const pillar=makePillar(root)
const trails=Array.from({length:26},(_,i)=>effect(new T.CylinderGeometry(.009,.035,1,5),i%3?0x96fffa:0xffebc0))
const up=new T.Vector3(0,1,0)
const lamp=new T.PointLight(0x70ffef,0,19)
root.add(lamp)
let cutSide=1,inShot=false,shotCamera

 root.visible=false
 const overlayView=syncOverlay(equation($('app'),{checked:true}))
 let sequence=0
 let active,renderBlue,returning
 // The camera is reused by gameplay. Only expose depth while this insert owns it.
 scene.userData.passDepth=c=>inShot&&c===shotCamera?active?.distance:0
 // Confine the emerging body, excluding name tags, halos and support effects.
 const bounds=new T.Box3(),at=new T.Vector3(),size=new T.Vector3(),point=new T.Vector3()
 function fitReturn(cam,s){
  if(!returning)return
  const e=returning,o=e.o
  if(s.phase==='ready'||!o.parent||e.age>=e.len||s.interrupt20||s.followEntry||e.cancelled){returning=null;return}
  if(e.age<e.start||!o.visible)return
  o.updateWorldMatrix(true,true)
  bounds.makeEmpty()
  for(const m of o.children[0].children){
   if(!m.visible||!m.geometry?.attributes.position)continue
   const p=m.geometry.attributes.position
   for(let i=0;i<p.count;i+=3)bounds.expandByPoint(point.fromBufferAttribute(p,i).applyMatrix4(m.matrixWorld))
  }
  if(bounds.isEmpty())return
  cam.updateMatrixWorld()
  bounds.getCenter(at);bounds.getSize(size)
  const k=1-ss(e.age,lerp(e.start,e.len,.62),e.len)
  const depth=Math.max(4,-point.copy(at).applyMatrix4(cam.matrixWorldInverse).z)
  const half=depth*Math.tan(cam.fov*Math.PI/360)
  const scale=lerp(1,Math.min(1,half*1.05/size.y,half*cam.aspect*1.14/size.x),k)
  const center=point.copy(at).project(cam)
  const {width,height}=viewport()
  center.y=lerp(center.y,T.MathUtils.clamp(center.y,.04*900/height,.25*900/height),k)
  center.x=lerp(center.x,T.MathUtils.clamp(center.x,-.44*1600/width,.44*1600/width),k)
  center.unproject(cam)
  center.y=Math.max(center.y,size.y*scale*.5+.06)
  o.position.sub(at).multiplyScalar(scale).add(center)
  o.scale.multiplyScalar(scale)
  respectFlightFloor(e,scale)
 }
 function reset(){
  if(!active)return
  for(const o of active.list)o.dispose()
  root.visible=false;lamp.intensity=0;active=null;inShot=false
  $('flash20').style.opacity=0;$('skip20').hidden=true
  delete $('app').dataset.studio;delete $('app').dataset.sync20
  overlayView.clear()
 }
 function begin(e,previous,s){
  reset()
  const {tuners,others,choice}=e.stage20
  const refs=[...tuners,...others].map(m=>[...previous].find(o=>o.userData.i===m.j&&o.userData.p===e.p))
  if(refs.some(o=>!o))return false
  const list=refs.map((o,j)=>capture(o,j<tuners.length?0:1,e.stage20.lead,s.models?.[o.userData.id]??o.userData.id))
  if(list.some(o=>!o)){list.forEach(o=>o?.dispose());return false}
  let hoopRadius
  if(choice==='blue'){
   if(tuners.length>1)frameStudio(list.slice(0,tuners.length))
   hoopRadius=frameStudio(list.slice(tuners.length))
  }
  for(const a of list)root.add(a.root)
  returning=e
  const starts=e.stage20.lead?refs.map(o=>({at:o.position.clone(),q:o.quaternion.clone(),scale:o.scale.clone()})):null
  active={id:++sequence,e,list,choice,starts,hoopRadius}
  // The on-summon marker belongs to the resulting monster, not the jumper.
  if(starts){
   // The result slot is still empty. Its resolve star would precede take-off.
   if(s.cues)for(let i=s.cues.length-1;i>=0;i--){
    const c=s.cues[i]
    if(c.kind==='resolve'&&c.code===e.stage20.result&&c.key===10*e.p+e.i)s.cues.splice(i,1)
   }
   const cue=s.cues?.find(c=>c.kind==='on'&&c.code===e.stage20.result&&c.key===10*e.p+e.i)
   if(cue){active.marker=cue;s.cues.splice(s.cues.indexOf(cue),1)}
  }
  s.skip20=false
  e.portal.dispose();e.portal=null;e.closed=true
  return true
 }
 let device
 function tick(s,xAt,cam,me,foe){
  const renderer=device
  fitReturn(cam,s)
  if(!active)return
  const {e,list}=active
  const {tuners,others,seconds}=e.stage20
  const jump=active.starts,age=Math.max(0,e.age),lead=e.stage20.lead||0
  const hit=lead+elapsed(1.78,e.stage20.anime)
  const time=jump&&age<hit?1.78*age/hit:frame20(age-lead,e.stage20.anime)
  if(s.phase==='ready'||time>=8.73||e.cancelled||e.o.parent==null||s.interrupt20){reset();return}
  if(s.driving20||s.skip20){active.choice='ride';e.stage20.choice='ride'}
  const pilot=e.p?foe:me
  const z0=pilot.position.z
  const curve=z=>xAt(z+z0)-xAt(z0)
  const f=(a,b)=>ss(time,a,b)
  const dual=tuners.length>1,split=others.length>1
  const a=list[0],b=list[tuners.length]
  const n=others.reduce((v,m)=>v+m.level,0),ringCount=tuners.reduce((v,m)=>v+m.level,0)
  const starTime=i=>4.97+(active.choice==='blue'&&split?0:i)*Math.min(.23,1.37/Math.max(1,n-1))
  const slot=active.slot??=e.o.followX??-3.85,offset=Math.abs(slot)<1.9?0:slot>0?4.25:-3.85
  const ordinaryHeight=offset===0?5.86:offset>0?5.58:4.53
  let height=ordinaryHeight
  root.position.set(pilot.position.x+offset,0,z0)
  if(jump&&!active.local){
   for(const p of jump)p.at.sub(pilot.position)
   active.local=true
  }
  if(active.marker&&age>=e.start){
   ;(s.cues??=[]).push(active.marker)
   active.marker=null
  }
  const cutAt=pillarCut(lead,e.stage20.anime)
  const view=insertView(active.choice,time,age,cutAt)
  const blue=view==='blue'
  active.blue=blue;active.time=time;active.n=n;active.r=ringCount;active.b=b
  $('skip20').hidden=active.choice==='ride'||age>=cutAt
  $('app').toggleAttribute('data-studio',blue)
  // Keep the actual track rendering underneath both handoffs.
  root.visible=!blue||age<hit+.12||time>=6.94
  active.enter=ss(age,.49,.94)
  if(jump&&renderer&&age<e.start&&e.o.actor){
   const body=e.o.children[0]
   if(!active.warm){
    const mats=new Set()
    body.traverse(m=>{if(m.isMesh&&m.material?.uniforms?.albedo)mats.add(m.material)})
    active.warm={mats:[...mats],maps:[...new Set([...mats].map(m=>m.uniforms.albedo.value))],step:0}
   }
   const w=active.warm
   if(w.mats.length&&w.step<2){
    const state=w.mats.map(m=>m.transparent)
    try{
     const translucent=w.step++===0
     for(const m of w.mats)m.transparent=translucent
     renderer.compileAsync(body,cam,scene).catch(err=>console.warn('模型预编译失败',err))
    }finally{w.mats.forEach((m,i)=>m.transparent=state[i])}
   }else if(w.maps.length){
    const map=w.maps.pop()
    if(map?.image?.width)renderer.initTexture(map)
   }
  }
  for(const {foot,sparks} of jumpFX){foot.visible=false;for(const o of sparks)o.visible=false}
 const sweep=f(3.05,5.16),blast=1-Math.pow(1-f(6.94,fullPillar),2),clear=f(7.91,8.65),settle=f(10.1,12.66)
 const path=(o,z,y=height)=>o.position.set(curve(z),y,z)
 // Anticipate, spring up, then dive onto the ring axis without side drift.
 const coil=f(.02,.49)*(1-f(.5,.99)),launch=f(.41,1.65)
 if(!jump){
 path(a.root,-2+.33*coil-6*launch,height+.64*(1-launch)-.46*coil+.83*Math.sin(Math.PI*launch))
 a.show(time*.66,3.1,2.9,-2.82,1-f(1.38,1.88),0,f(.95,1.46),0,.78*coil)
 a.root.rotation.x=.17*coil-.63*f(.48,1.23)
 a.root.rotation.z=.12*Math.sin(launch*Math.PI)
 }
 const crouch=f(1.18,2.07)*(1-f(2.1,3.19))
 const lift=f(2.06,3.78),thrust=f(2.68,4.03)*(1-f(4.47,5.52))
 // Work in rider coordinates. Keep a runway behind the first ring even for the foremost material.
 if(jump&&!active.layout){
  const starts=jump.map((p,j)=>{
   const at=p.at.clone().add(list[j].centre.clone().multiply(p.scale).applyQuaternion(p.q))
   at.x-=offset
   return at
  })
  const runners=starts.slice(tuners.length)
  const order=runners.map((_,j)=>j).sort((a,b)=>runners[a].z-runners[b].z)
  // Size once from all non-tuners in their field scale so wing beats cannot pump the rings.
  const spans=runners.map((_,j)=>{
   const k=tuners.length+j,dim=list[k].size.clone().multiply(jump[k].scale)
   return Math.max(dim.x,dim.y)
  })
  const largest=Math.max(...spans)
  const weight=ss(largest,6,18)
  const layout=formationPlan(order.map(j=>{
   const k=tuners.length+j,dim=list[k].size.clone().multiply(jump[k].scale)
   return {width:dim.z,height:dim.y}
  }))
  const request=Math.max(MIN_RADIUS,...order.map((j,i)=>
   (list[tuners.length+j].core+Math.abs(layout.offsets[i].cross)*MIN_RADIUS)/.88))
  const oldNear=Math.max(4,...runners.map(p=>3.6-p.z),...starts.slice(0,tuners.length).map(p=>-p.z-2.6))
  const lead=Math.max(...runners.map(p=>-p.z))
  const middle=lerp(oldNear+4,Math.max(10,lead+1.7),weight)
  const train=ringTrain(middle,ringCount,Math.min(3.6,request))
  const near=train[0]
  const impact=tuners.map((_,j)=>middle+3.55*weight+(j-(tuners.length-1)/2)*3.5)
  const births=tuners.flatMap((m,j)=>Array(m.level).fill(j))
  // Keep the entrance on the approach, independent of rim size.
  // Use the live rider camera once, before any optional cut-in.
  cam.updateMatrixWorld()
  const vp=new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
  const view=viewport()
  vp.premultiply(new T.Matrix4().makeScale(view.width/1600,view.height/900,1))
  const project=(d,x,y)=>{
   const yaw=Math.PI+Math.atan((curve(-d+1)-curve(-d-1))*.5)
   return new T.Vector4(root.position.x+curve(-d)+x*Math.cos(yaw),y,z0-d-x*Math.sin(yaw),1).applyMatrix4(vp)
  }
  const fit=fitRadius(request,ordinaryHeight,[near,middle,...impact],project)
  const radius=Math.max(MIN_RADIUS,fit.radius),axisHeight=Math.max(fit.axisHeight,1.064*radius)
  const offsets=layout.offsets.map(({along,cross})=>({along:along*Math.min(radius,3),cross:cross*MIN_RADIUS}))
  active.layout={train,offsets,axisHeight,oldNear,weight,radius,spans,runners,order,near,middle,impact,births}
 }
 const {near,middle,impact,births,runners,order}=active.layout??{middle:dual?9:8}
 const {oldNear,weight=0,radius=2.8,spans}=active.layout??{}
 height=active.layout?.axisHeight??ordinaryHeight
 const end=split?middle-1.85:middle
 const spread=j=>dual?3.25*(j/(tuners.length-1)-.5):0
 const hoopDepth=i=>{
  if(jump){
   const opening=lerp(f(1.78,2.91),f(2.67,5.14),weight)
   return lerp(impact[births[i]],active.layout.train[i],opening)+12*f(6.56,8)
  }
  const lane=ringCount===3?[3,8,15][i]:ringCount===4?[3,7,11,16][i]:middle+12*(i/Math.max(1,ringCount-1)-(ringCount===1?0:.5))
  const depth=middle+1.30*(lane-middle)
  const entrance=i===0?Math.max(1.5,depth)-Math.max(0,Math.max(1.5,depth)-middle+4)*f(3.95,4.97):depth
  return lerp(i===3?16:8,entrance,f(1.44,2.54))+12*f(6.56,8)
 }
 const gate=z0-hoopDepth(0)
 let z=lerp(1.05+.39*crouch-1.1*lift,-end,sweep)
 if(jump){
  for(let j=0;j<tuners.length;j++){
  const a=list[j],start=jump[j],from=start.at.clone(),run=jump[tuners.length].at.clone()
  from.x-=offset;run.x-=offset
  const target=new T.Vector3(curve(-impact[j])+spread(j),height+.36*spread(j),-impact[j])
  const turn=ss(age,0,.22),coil=ss(age,.17,.46),push=ss(age,.43,.58)
  const u=T.MathUtils.clamp((age-.46)/(hit-.46),0,1)
  const rise=u*(1.65-.65*u),travel=u*(1.25-.25*u)
  const face=new T.Quaternion().setFromAxisAngle(up,Math.atan2(target.x-from.x,target.z-from.z))
  const frame=22+4*coil+10*push+17*u
  a.show(age,3,3,0,1-ss(age,hit-.025,hit+.105),0,.17*coil+.83*ss(age,hit-.18,hit),0,0,{frame,blend:ss(age,.09,.42)})
  a.root.scale.copy(start.scale).multiplyScalar(1+.23*ss(u,0,.74))
  // Pivot into a side-on wind-up, unwind into the take-off heading.
  const side=new T.Quaternion().setFromAxisAngle(up,Math.atan2(run.x-from.x,run.z-from.z))
  a.root.quaternion.copy(start.q).slerp(side,turn*.73).slerp(face,ss(age,.30,.61))
  a.root.rotateX(.14*coil-.42*push+.33*u)
  a.root.rotateZ(-.13*Math.sin(turn*Math.PI)+.1*Math.sin(u*Math.PI))
  const anchor=a.centre.clone().multiply(start.scale).applyQuaternion(a.root.quaternion)
  a.root.position.copy(from).add(anchor)
  a.root.position.x=lerp(a.root.position.x,target.x,travel)
  a.root.position.z=lerp(a.root.position.z,target.z,travel)
  a.root.position.y=lerp(a.root.position.y,target.y,rise)+3.35*u*(1-u)
  if(blue){
   // Use the same posed geometry in the composite, hiding its road copy.
   a.root.visible=false
   if(age<=hit){
    const center=a.root.position.clone().add(root.position).applyMatrix4(cam.matrixWorldInverse)
    const view=viewport()
    const factor=cam.projectionMatrix.elements[5]*(view.height/900)/Math.max(.1,-center.z)
    center.applyMatrix4(cam.projectionMatrix)
    a.handoff={pivot:new T.Vector3(center.x*view.width/900,center.y*view.height/900,0),scale:a.root.scale.clone().multiplyScalar(factor),
     q:cam.quaternion.clone().invert().multiply(a.root.quaternion),progress:ss(age,.49,hit-.11)}
   }
  }
  drawJump(j,from,a.root.position,age,hit,u,coil)
  }
  for(const [rank,j] of order.entries()){
   const b=list[tuners.length+j],runner=jump[tuners.length+j],origin=runners[j]
   const lane=split?rank/(order.length-1)-.5:0
   const {along,cross}=active.layout.offsets[rank]
   const delay=split?.42*(lane+.5):0
   const t=time-delay
   const u=T.MathUtils.clamp((t-1.78)/1.25,0,1),align=lerp(ss(t,1.78,3.03),ss(t,.12,2.72),weight)
   const span=2.13-delay*.55
   const v=T.MathUtils.clamp((t-3.03)/span,0,1)
   const join=oldNear-2.25,runup=join+origin.z,goal=middle-along
   // Limit join velocity so a long approach cannot overshoot and come back.
   const speed=Math.min(2*runup/1.25,2.5*(goal-join)/span)
   const forward=t<3.03?-origin.z+runup*u*u*(3-2*u)-speed*1.25*u*u*(1-u):
    join+(goal-join)*v*v*(3-2*v)+speed*span*v*(1-v)*(1-v)
   const glide=Math.max(-origin.z,goal)
   const depth=lerp(forward,lerp(-origin.z,glide,ss(t,.38,5.16)),weight)
   const dz=-depth
   if(!j)z=dz
   const yaw=Math.PI+Math.atan((curve(dz+1)-curve(dz-1))*.5)
   // Before alignment a large wing can extend beyond the entrance plane from outside the ring.
   const inside=weight>0?t>2.08:align>=1
   // Once the nose reaches the gate, sweep through the tail without
   // driving the material past the center, including a single hoop.
   const through=goal-list[tuners.length+j].size.z*runner.scale.z*.65
   const sweepGate=gate-weight*radius*1.32*(1-ss(t,2.18,4.22))+Math.max(0,near-through)*ss(t,4.12,5.35)
   b.show(age,0,0,yaw,1-f(6.22,6.94),sweepGate,0,inside?1:0,.4*crouch,{blend:ss(age,0,.35),fieldScale:runner.scale})
   b.root.quaternion.slerp(runner.q,1-align)
   b.root.rotateX(-.14*Math.sin(Math.PI*u)-.19*thrust)
   b.root.rotateZ(-.17*Math.sin(Math.PI*u)*Math.sign(origin.x))
   const x=curve(dz)+along*(offset>0?.42:-.42),y=height+cross
   b.root.position.set(lerp(origin.x,x,align),lerp(origin.y,y,align)+.55*Math.sin(align*Math.PI),dz)
  }
 }else{
 path(b.root,z,height-1.16*(1-lift)-.46*crouch+.56*Math.sin(lift*Math.PI)-.12*Math.sin(sweep*Math.PI*2))
 b.show(time*.5+.48*lift,4.55,3.64,-2.82,1-f(6.22,6.94),gate,0,1,.85*crouch)
 b.root.rotation.x=.16*crouch+.18*Math.sin(Math.PI*lift)-.79*thrust
 b.root.rotation.z=.09*crouch-.16*thrust*Math.cos(sweep*Math.PI)
 }

 if(!jump)for(let j=1;j<tuners.length;j++){
  const o=list[j];o.show(time,2.8,2.8,-2.82,1-f(1.45,2.15),0,f(1,1.55),0)
  path(o.root,-5.7-10.3*launch,height+1.36*(1-launch))
 }
 if(!jump)for(let j=1;j<others.length;j++){
  const o=list[j+tuners.length];o.show(time,3.48,2.78,-2.82,1-f(5.61,6.35),gate,0,1)
  path(o.root,lerp(-1.85,-middle-1.85-(j-1)*3,f(2.2,4.13)),height+.68*(1-lift))
 }
 const insert=view==='close'
 document.body.dataset.view=insert?'close':'ride'
 if(insert){
  shotCamera=cam
  if(!inShot)cutSide=root.position.x>0?-1:1
  passCamera(cam,active,root,list.slice(tuners.length),cutSide,f(2.74,6.37),radius,curve,age-(active.lastShot??age))
  active.lastShot=age
 }
 inShot=insert
 // Change axes under full coverage, then reveal the live riding view.
 const delta=age-cutAt
 active.reveal=delta>=0
 active.cover=active.choice==='ride'?0:ss(delta,-.25,-.045)*(1-ss(delta,.035,.33))
 if(active.cover>0){
  if(blue)line.set(-.287*viewport().aspect,.958,0)
  else{
   cam.updateMatrixWorld()
   const depth=insert?middle:12
   const project=d=>new T.Vector3(root.position.x+curve(-d),height,z0-d).project(cam)
   const a=project(depth),b=project(depth+3)
   line.set(a.y-b.y,b.x-a.x,0)
   if(line.lengthSq()<1e-8)line.set(0,1,0)
   line.normalize()
   line.z=-line.x*a.x-line.y*a.y
  }
 }
 const ringOpacity=active.choice==='ride'?1-f(7.35,8.05):1-ss(blast,.04,.78)
 hoops.forEach((h,i)=>{
 if(i>=ringCount){h.visible=false;return}
 const depth=hoopDepth(i)
 path(h,-depth)
 if(jump&&dual){
  const dx=spread(births[i])*(1-f(1.78,2.91))
  h.position.x+=dx;h.position.y+=.36*dx
 }
 h.rotation.y=Math.PI+Math.atan((curve(-depth+1)-curve(-depth-1))*.5)
 h.scale.setScalar(.001+radius*f(1.78+i*.17,2.52+i*.17))
 h.visible=time>1.78&&time<8.33&&ringOpacity>0
 h.children.forEach((o,j)=>{o.material.blending=j===2?T.AdditiveBlending:T.NormalBlending;o.material.opacity=[.99,.84,.29][j]*ringOpacity*(1-weight*(j===2?.56:.12))})
 })
 document.body.dataset.depth=[-z,...(split?[-list[tuners.length+1].root.position.z]:[])].map(d=>d.toFixed(2)).join(',')
 let lit=0
 lights.forEach((o,i)=>{
 const d=i-(n-1)/2
 const onset=starTime(i)
 const alpha=i<n?f(onset,onset+.22)*(1-clear):0
 o.visible=alpha>0
 if(!o.visible)return
 lit++
 const extent=active.layout?Math.max(middle-near,radius*.72):3
 path(o,-middle-d*Math.min(1.8,2*extent/Math.max(1,n-1)),height+.06*d)
 o.scale.setScalar(1.29+f(6.5,7.26)*1.4)
 o.material.opacity=alpha
 })
 const parts=others.map(m=>m.level)
 const levels=[...tuners.map(m=>m.level),...parts]
 overlayView.update(s,active.id,active.choice,view,time,levels)
 document.body.dataset.stars=lit
 document.body.dataset.rings=hoops.filter(h=>h.visible&&h.scale.x>.01).length
 pillar.update({time,age,insert,blast,clear,radius,height,curve,cameraZ:cam.position.z-z0,cameraX:cam.position.x-root.position.x,cameraY:cam.position.y})
 trails.forEach((m,i)=>{
 const u=(time*.41+i*.618)%1,angle=i*2.4,r=2.92+.36*Math.sin(i)
 const near=5-41*u,far=near-2.2-(i%5)
 const dx=curve(far)-curve(near)
 m.position.set(curve(near)+dx*.5+Math.cos(angle)*r,height+Math.sin(angle)*r,(near+far)*.5)
 const dir=new T.Vector3(dx,0,far-near)
 m.scale.y=dir.length()
 m.quaternion.setFromUnitVectors(up,dir.normalize())
 m.material.opacity=(insert?.24:1)*Math.sin(u*Math.PI)*f(2.75,3.88)*(1-f(8.4,9.86))
 m.visible=m.material.opacity>.01
 })
 path(lamp,-5)
 lamp.intensity=32*f(1.35,2.1)*(1-clear)+315*blast*(1-clear)
 $('app').dataset.sync20=blue?'blue':insert?'close':time>=7.88?'return':'ride'
 }
 // Normalize distance by the furthest viewport corner.
 const line=new T.Vector3(),reveal={value:false},cover={value:0}
 const glare=new T.Scene(),screen=new T.OrthographicCamera(-1,1,1,-1,0,2)
 glare.add(new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
  transparent:true,depthTest:false,depthWrite:false,
  uniforms:{axisLine:{value:line},reveal,cover},
  vertexShader:'varying vec2 p;void main(){p=position.xy;gl_Position=vec4(p,0.,1.);}',
  fragmentShader:`varying vec2 p;
   uniform vec3 axisLine;
   uniform float cover;
   uniform bool reveal;
   void main(){
    float d=abs(dot(axisLine,vec3(p,1.)))/dot(abs(axisLine),vec3(1.));
    float edge=d-cover;
    float core=1.-smoothstep(0.,.15,edge);
    float glow=exp(-max(edge,0.)*4.);
    // On return, let the real pillar define its own edges.
    float alpha=reveal ? pow(cover, .75+1.5*d)
                       : smoothstep(0.,.42,cover)*mix(.72*glow,1.,core);
    gl_FragColor=vec4(vec3(1.),alpha);
   }`
 })))
 function overlay(renderer){
  device=renderer
  if(!active)return
  if(active.blue){
   renderBlue??=studio()
   renderBlue(renderer,active.list,active.time,active.r,active.n,active.e.stage20.tuners.length,active)
  }
  if(active.cover>0){
   reveal.value=active.reveal
   cover.value=active.cover
   const auto=renderer.autoClear
   try{renderer.autoClear=false;renderer.render(glare,screen)}
   finally{renderer.autoClear=auto}
  }
 }
 return {begin,tick,overlay,reset,
  get ownsCamera(){return !!active&&active.choice!=='ride'},
  get insertCamera(){return inShot?shotCamera:null}
 }
}
