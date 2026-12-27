import {bindMotion} from './actor-motion.js'
import {animatedActor} from './actor.js'
import {elapsed,frame20} from './time20.js'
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
function capture(actor,role){
 const puppet=actor.actor?animatedActor(actor.actor,actor.materialEnv947):null
 if(puppet)bindMotion(puppet,actor.actor)
 const input={speed:actor.input?.speed??145,steer:0,bend:0,tight:0}
 let lastPose=0
 const live=puppet??actor,tracks=[]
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
  if(puppet)tracks.push({mesh:m,geo,matrix:new T.Matrix4()})
  copy.add(new T.Mesh(geo,new T.ShaderMaterial({glslVersion:T.GLSL3,vertexShader:bv,fragmentShader:bf,uniforms:{tex},side:T.DoubleSide})))
 })
 if(!group.children.length)return
 const box=new T.Box3().setFromObject(group,true),size=box.getSize(new T.Vector3()),centre=box.getCenter(new T.Vector3())
 if(size.length()<.001)return
 group.position.copy(centre).negate();root.add(group)
 const scale=Math.min(2.28/size.x,1.39/size.y,2.58/size.z)
 const origin=centre.clone().multiplyScalar(-scale)
 const yaw=role?1.05:.54
 copy.scale.setScalar(scale)
 function pose(time,charge=0){
  if(!puppet)return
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
  puppet.pose(time,null)
  body.updateWorldMatrix(true,true)
  for(const {mesh,geo,matrix} of tracks){
   matrix.multiplyMatrices(inv,mesh.matrixWorld)
   const src=mesh.geometry.attributes,dst=geo.attributes
   dst.position.copyArray(src.position.array).applyMatrix4(matrix)
   dst.position.needsUpdate=true
   if(src.normal){
    dst.normal.copyArray(src.normal.array).applyNormalMatrix(normalMatrix.getNormalMatrix(matrix))
    dst.normal.needsUpdate=true
   }else geo.computeVertexNormals()
  }
 }
 const normalMatrix=new T.Matrix3()
 function show(time,w,h,rot,fade,gate,shine,mode,charge=0){
  if(fade>.001&&root.parent.visible)pose(time,charge)
  root.visible=fade>.001
  root.scale.setScalar(Math.min(w/(size.x*Math.abs(Math.cos(rot))+size.z*Math.abs(Math.sin(rot))),h/size.y))
  root.rotation.y=rot
  for(const m of group.children)for(const [key,v] of Object.entries({fade,gate,shine,mode}))m.material.uniforms[key].value=v
 }
 function dispose(){
  puppet?.dispose();root.removeFromParent();copy.removeFromParent()
  for(const m of group.children){m.geometry.dispose();m.material.dispose()}
  for(const m of copy.children)m.material.dispose()
 }
 return {root,show,pose,group:copy,nativeScale:scale,origin,yaw,half:(size.x+.34*size.z)*scale*.5,radius:.53*scale*Math.max(size.y,size.z)+.085,dispose}
}
function studio(){
 const bounds=new T.Box3()
 const projected=new T.Vector3()
const W=1440,H=810

const target=new T.WebGLRenderTarget(W,H,{count:2,type:T.HalfFloatType,minFilter:T.NearestFilter,magFilter:T.NearestFilter})
const scene=new T.Scene(),cam=new T.OrthographicCamera(-16/9,16/9,1,-1,.1,20)
cam.position.z=6
const output=new T.Scene(),screen=new T.OrthographicCamera(-1,1,1,-1,0,2)
const params={albedo:target.textures[0],field:target.textures[1],pixel:new T.Vector2(1/W,1/H),radius:0,flowTime:0,ride:0,clock:0,spacing:0,ink:1,zoom:1,rings:3,stars:5,flow:true}
const u=Object.fromEntries(Object.entries(params).map(([k,value])=>[k,{value}]))
output.add(new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:u,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:composite})))

 return (ren,active,ride,rings,stars,cut)=>{
  scene.clear()
  const c=clockAt(ride),role=c<2.28?0:1
  u.rings.value=rings;u.stars.value=stars
  const m=active[cut]
  const visible=role?active.slice(cut):active.slice(0,cut)
  const tilt=.291,half=m.half+.1,r=u.rings.value
  const spacing=Math.min(Math.max(1.66,half*1.88)/Math.max(2,r-1),2.25/Math.max(1,r-1))
  const lead=.65*(r-1)*spacing
  const fly=T.MathUtils.clamp((c-2.28)/2.72,0,1)
  const distance=(lead+Math.min(1.26,half)+.12)
  const x=distance*(1-fly)*(1-fly*.54)*(1-ss(fly,.58,1)*fly)

  visible.forEach((item,i)=>{
   item.pose(c);const g=item.group,scale=1/Math.sqrt(visible.length)
   g.rotation.set(0,item.yaw,tilt,'ZXY')
   g.scale.setScalar(item.nativeScale*scale)
   g.position.copy(item.origin).multiplyScalar(scale).applyEuler(g.rotation)
   // The posed silhouette can be ahead of its rest pivot. Keep running in place
   // at the middle hoop, leaving the limb animation and vertical bob intact.
   let correction=0
   if(role||visible.length>1){
    bounds.setFromObject(g,true).getCenter(projected)
    const dx=projected.x/Math.cos(tilt)
    const dt=Math.max(0,c-(item.lastClock??c))
    item.lastClock=c
    item.center=T.MathUtils.damp(item.center??dx,dx,9,dt)
    correction=T.MathUtils.clamp(item.center,dx-.035,dx+.035)
   }
   const lane=(i-(visible.length-1)*.5)*1.63*scale
   const off=lane-correction-(role?x+Math.max(0,lane)*(1-fly):0)
   g.position.x+=off*Math.cos(tilt);g.position.y+=off*Math.sin(tilt)
   scene.add(g)
  })

 const spread=ss(c,1.06,1.49)
 const punch=1-Math.pow(1-ss(c,1.225,1.61),3)+.073*ss(c,1.36,1.53)*(1-ss(c,1.53,1.83))
 cam.zoom=u.zoom.value=1-.21*ss(c,1.64,2.28)*(1-ss(c,2.85,4.97))
 cam.updateProjectionMatrix()
 u.spacing.value=spacing*spread
 u.radius.value=Math.min(m.radius,1.20)*punch


  u.flowTime.value=elapsed(ride,true)*2.7;u.ride.value=ride;u.clock.value=c
  const previous=ren.getRenderTarget(),color=ren.getClearColor(new T.Color()),alpha=ren.getClearAlpha()
  try{
   ren.setClearColor(0,0);ren.setRenderTarget(target);ren.clear();ren.render(scene,cam)
   ren.setRenderTarget(previous);ren.render(output,screen)
  }finally{ren.setRenderTarget(previous);ren.setClearColor(color,alpha)}
 }
}
// Defer WebGL resources and DOM overlays until a supported summon begins.
export function makeStage(scene){
 let stage
 return {
  begin(...args){stage??=createStage(scene);return stage.begin(...args)},
  reset(){stage?.reset()},
  tick(...args){stage?.tick(...args)},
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

const slices=184
const beam=[0xfffdee,0x7cffff,0x448bff].map((color,j)=>{
 const o=effect(new T.CylinderGeometry(1,1,1,48,slices,true),color)
 o.frustumCulled=false
 o.material.side=T.BackSide
 o.material.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec2 coord;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncoord=uv;')
  shader.fragmentShader='varying vec2 coord;\n'+shader.fragmentShader.replace('#include <opaque_fragment>','diffuseColor.a*=(.88+.12*cos(coord.x*150.79))*(smoothstep(0.,.14,coord.y));\n#include <opaque_fragment>')
 }
 return o
})
const trails=Array.from({length:26},(_,i)=>effect(new T.CylinderGeometry(.009,.035,1,5),i%3?0x96fffa:0xffebc0))
const up=new T.Vector3(0,1,0)
const lamp=new T.PointLight(0x70ffef,0,19)
root.add(lamp)
let cutSide=1,inShot=false

 root.visible=false
 const drawFormula=equation($('app'),{checked:true})
 let active,renderBlue,returning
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
  center.y=lerp(center.y,T.MathUtils.clamp(center.y,.04,.25),k)
  center.x=lerp(center.x,T.MathUtils.clamp(center.x,-.44,.44),k)
  center.unproject(cam)
  center.y=Math.max(center.y,size.y*scale*.5+.06)
  o.position.sub(at).multiplyScalar(scale).add(center)
  o.scale.multiplyScalar(scale)
 }
 function reset(){
  if(!active)return
  for(const o of active.list)o.dispose()
  root.visible=false;lamp.intensity=0;active=null;inShot=false
  $('flash20').style.opacity=0;$('skip20').hidden=true
  delete $('app').dataset.studio;delete $('app').dataset.sync20
  drawFormula(-1,[],0,0)
 }
 function begin(e,previous,s){
  reset()
  const {tuners,others,choice}=e.stage20
  const refs=[...tuners,...others].map(m=>[...previous].find(o=>o.userData.i===m.j&&o.userData.p===e.p))
  if(refs.some(o=>!o))return false
  const list=refs.map((o,j)=>capture(o,j<tuners.length?0:1))
  if(list.some(o=>!o)){list.forEach(o=>o?.dispose());return false}
  for(const a of list)root.add(a.root)
  returning=e
  active={e,list,choice}
  s.skip20=false
  e.portal.dispose();e.portal=null;e.closed=true
  return true
 }
 function tick(s,xAt,cam,me,foe){
  fitReturn(cam,s)
  if(!active)return
  const {e,list}=active
  const {tuners,others,seconds}=e.stage20
  const time=frame20(e.age,e.stage20.anime)
  if(s.phase==='ready'||time>=8.73||e.cancelled||e.o.parent==null||s.interrupt20){reset();return}
  if(s.driving20||s.skip20){active.choice='ride';e.stage20.choice='ride'}
  const pilot=e.p?foe:me
  const z0=pilot.position.z
  const curve=z=>xAt(z+z0)-xAt(z0)
  const f=(a,b)=>ss(time,a,b)
  const dual=tuners.length>1,split=others.length>1
  const a=list[0],b=list[tuners.length]
  const n=others.reduce((v,m)=>v+m.level,0),ringCount=tuners.reduce((v,m)=>v+m.level,0)
  const starTime=i=>4.97+i*Math.min(.23,1.37/Math.max(1,n-1))
  const slot=e.o.followX??-3.85,offset=Math.abs(slot)<1.9?0:slot>0?4.25:-3.85
  const height=offset===0?5.86:offset>0?5.58:4.53
  root.position.set(pilot.position.x+offset,0,z0)
  const blue=active.choice==='blue'&&time>=.48&&time<7.88
  active.blue=blue;active.time=time;active.n=n;active.r=ringCount;active.b=b
  $('skip20').hidden=active.choice==='ride'||time>=7.88
  $('app').toggleAttribute('data-studio',blue)
  $('flash20').style.opacity=active.choice==='blue'?f(7.49,7.81)*(1-f(7.95,8.61)):0
  root.visible=!blue
 const sweep=f(3.05,5.16),blast=f(6.94,7.48),clear=f(7.91,8.65),settle=f(10.1,12.66)
 const path=(o,z,y=height)=>o.position.set(curve(z),y,z)
 // Anticipate, spring up, then dive onto the ring axis without side drift.
 const coil=f(.02,.49)*(1-f(.5,.99)),launch=f(.41,1.65)
 path(a.root,-2+.33*coil-6*launch,height+.64*(1-launch)-.46*coil+.83*Math.sin(Math.PI*launch))
 a.show(time*.66,3.1,2.9,-2.82,1-f(1.38,1.88),0,f(.95,1.46),0,.78*coil)
 a.root.rotation.x=.17*coil-.63*f(.48,1.23)
 a.root.rotation.z=.12*Math.sin(launch*Math.PI)
 const crouch=f(1.18,2.07)*(1-f(2.1,3.19))
 const lift=f(2.06,3.78),thrust=f(2.68,4.03)*(1-f(4.47,5.52))
 const middle=dual?9:8
 const end=split?middle-1.85:middle
 const hoopDepth=i=>{
  const lane=ringCount===3?[3,8,15][i]:ringCount===4?[3,7,11,16][i]:middle+12*(i/Math.max(1,ringCount-1)-(ringCount===1?0:.5))
  const depth=middle+1.30*(lane-middle)
  const entrance=i===0?Math.max(1.5,depth)-Math.max(0,Math.max(1.5,depth)-middle+4)*f(3.95,4.97):depth
  return lerp(i===3?16:8,entrance,f(1.44,2.54))+12*f(6.56,8)
 }
 const gate=z0-hoopDepth(0)
 const z=lerp(1.05+.39*crouch-1.1*lift,-end,sweep)
 path(b.root,z,height-1.16*(1-lift)-.46*crouch+.56*Math.sin(lift*Math.PI)-.12*Math.sin(sweep*Math.PI*2))
 b.show(time*.5+.48*lift,4.55,3.64,-2.82,1-f(6.22,6.94),gate,0,1,.85*crouch)
 b.root.rotation.x=.16*crouch+.18*Math.sin(Math.PI*lift)-.79*thrust
 b.root.rotation.z=.09*crouch-.16*thrust*Math.cos(sweep*Math.PI)

 for(let j=1;j<tuners.length;j++){
  const o=list[j];o.show(time,2.8,2.8,-2.82,1-f(1.45,2.15),0,f(1,1.55),0)
  path(o.root,-5.7-10.3*launch,height+1.36*(1-launch))
 }
 for(let j=1;j<others.length;j++){
  const o=list[j+tuners.length];o.show(time,3.48,2.78,-2.82,1-f(5.61,6.35),gate,0,1)
  path(o.root,lerp(-1.85,-middle-1.85-(j-1)*3,f(2.2,4.13)),height+.68*(1-lift))
 }
 const insert=active.choice==='close'&&time>=2.74&&time<6.37
 document.body.dataset.view=insert?'close':'ride'
 if(insert){
  if(!inShot)cutSide=root.position.x>0?-1:1
  const side=cutSide,travel=f(2.74,6.37)
  const focus=split?lerp(z,list[tuners.length+1].root.position.z,.5):z
  const aim=focus-(split?-.38:1.18)*(1-sweep)
  const x=root.position.x+curve(aim)
  const y=height+(b.root.position.y-height)*.66
  const distance=split?10.45:dual?9.25:8.12
  const angle=Math.min(lerp(.87,1.31,travel),Math.asin(T.MathUtils.clamp((7.35-side*root.position.x)/distance,.25,1)))
  cam.position.set(x+side*distance*Math.sin(angle),y-.82+.45*travel,z0+aim+distance*Math.cos(angle))
  cam.lookAt(x,y,z0+aim)
  cam.fov=split?lerp(49,42,travel):dual?lerp(34,45,travel):lerp(38,42,travel)
  cam.updateProjectionMatrix()
  cam.updateMatrixWorld()
 }
 inShot=insert
 hoops.forEach((h,i)=>{
 if(i>=ringCount){h.visible=false;return}
 const depth=hoopDepth(i)
 path(h,-depth)
 h.rotation.y=Math.PI+Math.atan((curve(-depth+1)-curve(-depth-1))*.5)
 h.scale.setScalar(.001+2.8*f(1.78+i*.17,2.52+i*.17))
 h.visible=time>1.78&&time<8.33
 h.children.forEach((o,j)=>{o.material.blending=j===2?T.AdditiveBlending:T.NormalBlending;o.material.opacity=[.99,.84,.29][j]*(1-f(7.35,8.05))})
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
 path(o,Math.min(z,-3)-d*1.8,height+.15*d)
 if(split||dual){
   path(o,-middle+(split?1:-1)*d*(split?1.61:1.38),height+.18*d)
 }
 o.scale.setScalar(1.29+f(6.5,7.26)*1.4)
 o.material.opacity=alpha
 })
 const parts=others.map(m=>m.level)
 const levels=[...tuners.map(m=>m.level),...parts]
 if(blue)drawFormula(elapsed(time,true),levels,elapsed(4.97,true),elapsed(6.82,true));else drawFormula(time,levels,3.62,6.89)
 document.body.dataset.stars=lit
 document.body.dataset.rings=hoops.filter(h=>h.visible&&h.scale.x>.01).length
 const power=f(6.37,6.82)*(1-clear)
 beam.forEach((o,j)=>{
 o.visible=power>.001
 if(!o.visible)return
 const pos=o.geometry.attributes.position
 const radius=(.13+blast*(1.59+.31*(1-f(7.48,7.99))))*[1,1.17,1.36][j]
 for(let i=0;i<=slices;i++){
 const travel=i<56?i*.5:28+(i-56)*2.5
 const depth=lerp(-15,10,f(6.38,6.89))-travel*f(6.38,6.99)
 const x=curve(depth),width=radius*(1-(offset<0?0:offset>0?.72:.49)*ss(depth,-14,12))
 for(let k=0;k<=48;k++){
 const angle=k*Math.PI/24
 pos.setXYZ(i*49+k,x+Math.sin(angle)*width,height+Math.cos(angle)*width,depth)
 }
 }
 pos.needsUpdate=true
 o.material.opacity=power*[.94,.34,.15][j]
 })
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
 function overlay(renderer){
  if(!active?.blue)return
  renderBlue??=studio()
  renderBlue(renderer,active.list,active.time,active.r,active.n,active.e.stage20.tuners.length)
 }
 return {begin,tick,overlay,reset,get ownsCamera(){return !!active&&active.choice!=='ride'}}
}
