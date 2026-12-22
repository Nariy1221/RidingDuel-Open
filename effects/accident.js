import * as T from 'three'
import {brush} from './brush34.js'
import {reaction} from './recoil.js'
const V=(...x)=>new T.Vector3(...x)
export function accident(scene,cam,bikes,cards){
const paint=brush(scene)
const zero=0,hit=1e4,settle=.86,contact=V()
let active,lowest,front,dist,time,side,finishX,angle,edge,first
const pi=Math.PI,S=(a,b,v)=>T.MathUtils.smoothstep(v,a,b),clamp=(x,a,b)=>Math.max(a,Math.min(x,b)),hash=i=>T.MathUtils.euclideanModulo(Math.sin(i*127.7+3)*43758.545,1)
const impact=5.68,fall=2.32,scrape=2.77,v0=39,drag=9.75
const wave=u=>Math.sin((u-2.2)*6.45)
const sway=u=>S(.15,.66,u)*(.67+.24*S(.9,2.1,u))*wave(u)
// In the shot the road origin follows the fallen bike. Transfer its
// actual lateral position first, then ease edge starts into the stunt.
function scaleAt(a){
 return active.widthAt?active.widthAt(active.base+travel(a))/6.7:1
}
function lateral(a){
 const scale=scaleAt(a)
 if(a<=fall){
  const entry=active.entryX??first
  return scale*(entry+(first-entry)*S(0,1.65,a)+side*sway(a))
 }
 const d=impact-fall,t=clamp((a-fall)/d,0,1),s=sway(fall)
 // Hermite continuation of the last swerve. Preserve lateral speed until rail impact.
 const v=.91*6.45*Math.cos((fall-2.2)*6.45)
 const path=s+(finishX-side*first-s)*t*t*(3-2*t)+d*t*(1-t)*(v*(1-t)-2.65*t)
 const recoil=1.23*(1-(1-clamp((a-impact)/settle,0,1))**2)
 return scale*(first+side*(path-recoil))
}
const puff=document.createElement('canvas');puff.width=puff.height=128
const ctx=puff.getContext('2d')
for(let i=0;i<75;i++){
 const x=64+Math.cos(i*2.4)*hash(i)*38,y=64+Math.sin(i*2.4)*hash(i)*38,r=12+hash(i+6)*17
 const g=ctx.createRadialGradient(x,y,0,x,y,r)
 g.addColorStop(0,'#ffffff77');g.addColorStop(1,'#ffffff00');ctx.fillStyle=g;ctx.fillRect(0,0,128,128)
}
const tex=new T.CanvasTexture(puff)
const smoke=Array.from({length:72},()=>{
 const a=new T.Sprite(new T.SpriteMaterial({map:tex,depthWrite:false,transparent:true}))
 // The pool exists before the first crash. Only particles() may show live puffs.
 a.visible=false
 scene.add(a);return a
})
const bounds=new T.Box3(),vertex=V(),floorPoint=V(),tip=V()
function support(b){
 b.updateMatrixWorld(true);bounds.makeEmpty();let y=1e6,z=-1e6
 b.traverseVisible(m=>{
  if(!m.isMesh||m===b.shadow)return
  const pos=m.geometry.attributes.position
  for(let i=0;i<pos.count;i++){
   vertex.fromBufferAttribute(pos,i).applyMatrix4(m.matrixWorld)
   bounds.expandByPoint(vertex)
   if(vertex.y<y){y=vertex.y;floorPoint.copy(vertex)}
   if(side*vertex.x>z){z=side*vertex.x;tip.copy(vertex)}
  }
 })
}
// Blend from the losing rider's km/h into the stunt's m/s before the fall.
// Integrate the same velocity correction for the road, wheels and particles.
const blend=.6
let entryDelta=0
function enter(f,motion){
 // Both road renderers ask for distance and speed before the first render().
 f.entrySpeed??=f.p?motion?.otherV:motion?.v
 entryDelta=f.entrySpeed==null?0:f.entrySpeed/3.6-v0
}
function travel(t){
 const u=Math.min(t,zero+impact),slide=Math.max(0,u-zero-fall)
 const after=clamp(t-zero-impact,0,settle)
 const lead=Math.min(u,blend)
 return entryDelta*lead*(1-.5*lead/blend)+v0*u-.5*drag*slide*slide+4.8*after*(1-.5*after/settle)
}
function speed(a){
 if(a>=impact)return 4.8*(1-clamp((a-impact)/settle,0,1))
 return v0+entryDelta*Math.max(0,1-a/blend)-drag*Math.max(0,a-fall)
}
function pose(b,t){
 const a=t-zero,post=Math.max(0,a-impact),u=Math.min(a,impact),bank=S(fall,scrape,u),touch=u-scrape
 const hurt=reaction({age:t-hit,force:.79,side:1}),fatal=reaction({age:a,force:1.04,side:-1})
 const r=a>=0?fatal:t>=hit?hurt:null
 const skid=S(2.14,2.84,u),shunt=clamp(post/settle,0,1)
 const steering=S(.15,.65,u)*(1-S(2.23,2.69,u))*Math.cos((u-2.2)*6.45)
 const f=clamp((u-2.35)/(impact-2.35),0,1)
 // Rear tyre breaks away, angular speed peaks on the way down, then decays.
 const spin=angle*(Math.sqrt(f*f+.0081)-.09+.38*f*f*(1-f))/(Math.sqrt(1.0081)-.09)
 const wobble=Math.sin(16*post)*Math.exp(-6*post)
 const yaw=(r?.yaw||0)-side*(.18*steering+spin-.47*shunt*(2-shunt))
 const lean=(.29+.3*S(.52,2.1,u))*S(.15,.65,u)*wave(u)
 const w=clamp((u-fall)/(scrape-fall),0,1)
 const tilt=u<fall?lean:.59*wave(fall)+(.59*6.45*Math.cos(.12*6.45))*(u-fall)*(1-w)**2+(1.52-.59*wave(fall))*bank-1.28*w*w*(1-w)
 const roll=(r?.roll||0)-side*(tilt-(touch>0?.14*Math.sin(touch*13)*Math.exp(-touch*2.8):0)-.17*wobble)
 let x=lateral(a)+(r?.dx||0)*scaleAt(a)
 if(active.widthAt&&a<=fall)x=clamp(x,-6.7*scaleAt(a),6.7*scaleAt(a))
 b.recoil=skid?{tuck:.81*skid,bend:side*.12*skid,neck:-.2*skid,back:0}:r
 const wheel=travel(Math.min(t,zero+scrape))+(a>scrape?4*(1-Math.exp(-4*(a-scrape))):0)
 b.step(1,wheel-(b.userData.rotationDistance||0),0);b.userData.rotationDistance=wheel
 b.rotation.set((r?.pitch||0)+.048*Math.sin(spin*2)*bank*(1-S(4.89,impact,u)),yaw,roll,'YXZ')
 b.position.set(x,0,0);support(b)
 const bounce=touch>0?.115*Math.abs(Math.sin(touch*11))*Math.exp(-touch*2.93):0
 b.position.y=.038-bounds.min.y+bounce+.12*Math.abs(wobble)
 floorPoint.y+=b.position.y;tip.y+=b.position.y
 lowest=floorPoint.clone();front=tip.clone()
}
const shadow=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({
 transparent:true,depthWrite:false,uniforms:{amount:{value:0}},
 vertexShader:'varying vec2 coord;void main(){coord=2.*uv-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'varying vec2 coord;uniform float amount;void main(){float k=max(0.,1.-dot(coord,coord));gl_FragColor=vec4(.008,.009,.022,amount*k*k);}'
}))
shadow.visible=false;shadow.rotation.x=-pi/2;scene.add(shadow)
function begin(f,b){
 side=f.side===1||f.side===-1?f.side:f.owner?-1:1
 if(f.widthAt||f.contactLayer)f.entryX=f.x/scaleAt(0)
 first=clamp(f.entryX??f.x,-3.5,3.5)
 // Keep the original shoulder allowance outside the local riding lane.
 const impactScale=scaleAt(impact)
 edge=f.edge+6.7*(impactScale-1)
 b.shadow.visible=false
 b.userData.rotationDistance=0
 angle=2.25*2*pi;finishX=6
 // Find the furthest point on the fallen vehicle, align it with the road normal.
 pose(b,zero+impact)
 let radius=0,yawFix=0
 b.traverseVisible(m=>{
  if(!m.isMesh)return
  const pos=m.geometry.attributes.position
  for(let j=0;j<pos.count;j++){
   vertex.fromBufferAttribute(pos,j).applyMatrix4(m.matrixWorld).sub(b.position)
   const d=Math.hypot(vertex.x,vertex.z)
   if(d>radius){radius=d;yawFix=Math.atan2(vertex.z,side*vertex.x)}
  }
 })
 angle-=yawFix
 if(angle>5.5*pi)angle-=2*pi
 if(angle<3.5*pi)angle+=2*pi
 finishX=(edge-radius)/impactScale
 pose(b,zero+impact);contact.copy(front)

 b.userData.rotationDistance=0
}
function burst(b,dt,ray,star){
 if(!(dt>=0&&dt<.41))return
 const p=b.position.clone();p.y=1.15;p.z+=.45
 const f=S(0,.41,dt)
 star(p,.93*(1-f),0xffdc7b,1-f)
 for(let j=0;j<39;j++){
  const v=V(Math.cos(j*2.4),Math.sin(j*2.4),hash(j)-.3).multiplyScalar(.73+hash(j+2)*2.3)
  ray(p.clone().addScaledVector(v,f*.5),p.clone().addScaledVector(v,f+.17),.025,0xffab39,1-f,0)
 }
}
let flashing=false
function hurt(hits){
 const next=hits?.some(h=>h&&h.age<.41)
 if(next||flashing)paint(cam,({ray,star})=>bikes.forEach((b,i)=>burst(b,hits?.[i]?.age,ray,star)))
 flashing=!!next
}
function particles(b,a){
 const enabled=true,post=a-impact,slip=a-scrape
 const normal=time-hit
 paint(cam,({ray,star,draw})=>{
  for(const dt of [normal,a])burst(b,dt,ray,star)
  if(!enabled)return
  function spray(p,age,count,crash){
   for(let i=0;i<count;i++){
    const u=crash?age-hash(i)*.09:((age*4.6+hash(i))%1)*.24
    if(u<0||u>age||u>(crash?.64:.24)||!crash&&u<post)continue
    const j=i+Math.floor((age-u)*4.6)*123
    const dx=crash?-side*(1+hash(j+2)*8):(hash(j+2)-.5)*6,dz=(crash?2:5)+hash(j+8)*(crash?7:14)
    const vy=hash(j+11)*(crash?7:3.7)
    const at=m=>V(p.x+dx*m,Math.max(.051,p.y+vy*m-9*m*m),p.z+dz*m)
    const from=at(Math.max(0,u-(crash?.044:.036)*hash(j+17))),to=at(u)
    const power=1-S(crash?.19:.08,crash?.64:.24,u)
    ray(from,to,.047,0xff560d,.29*power,0);ray(from,to,.013,i%3?0xffad24:0xfff6aa,power,.27*power)
   }
  }
  if(slip>=0&&post<.24&&lowest.y<.104)spray(lowest,slip,116,false)
  if(post>=0&&post<.74)spray(V(contact.x-side*.055,contact.y,contact.z+dist-travel(zero+impact)),post,168,true)
 })
 for(const [j,o] of smoke.entries()){
  o.visible=false
  if(!enabled||slip<0)continue
  const birth=j<36?scrape+j*(impact-scrape)/36:impact+(j-36)*.066
  const age=a-birth
  if(age<0||age>2.25)continue
  const hot=j>=36,k=hash(j+9),r=.25+age*(hot?1.72:1.24)
  o.visible=true;o.scale.setScalar(r*(.84+k*.52))
  o.material.rotation=j*2.4+age*.55;o.material.color.setHex(hot?(j%2?0x414451:0x747580):0xb8b5ae)
  o.material.opacity=(hot?.53:.32)*S(0,.17,age)*(1-S(.43,hot?2.25:1.3,age))
  o.position.set(lateral(birth)+(k-.5)*1.13+age*.58,.23+age*(hot?1.48:.55)+hash(j)*.24,dist-travel(zero+birth)+.54*age+(hot?-.44:.24))
 }
}
function render(f){
 const b=bikes[f.p]
 if(active!==f){active=f;begin(f,b)}
 time=f.age;dist=travel(time)
 bikes.forEach(o=>o.visible=o===b);cards.visible=false
 const a=time,post=a-impact,v='rear'
 cam.fov=53
 pose(b,time)
 const correction=side*Math.max(0,side*tip.x-edge)
 if(correction&&a>=scrape){
  b.position.x-=correction;lowest.x-=correction;front.x-=correction
  bounds.min.x-=correction;bounds.max.x-=correction
 }
 shadow.position.copy(bounds.getCenter(V()));shadow.position.y=.073
 shadow.scale.set((bounds.max.x-bounds.min.x)*1.55,(bounds.max.z-bounds.min.z)*1.55,1)
 const upright=f.contactLayer?.38:0
 shadow.material.uniforms.amount.value=upright+(.67-upright)*S(fall,scrape,a)
 const fallIn=S(1.92,3.51,a),stop=S(-.65,1.82,post)
 const cx=b.position.x-side*.62*sway(a)*(1-S(2.12,2.64,a))
 const shake=t=>t<0?0:.105*Math.sin(t*66)*Math.exp(-t*8)
 const dy=shake(time-hit)+shake(a)+shake(a-scrape)+shake(post)*1.85
 const wide=Math.max(1,1.25/cam.aspect)
 cam.position.set(cx-side*(v==='side'?5.5:1+1.38*fallIn+.48*stop)*wide,(v==='high'?10:2.04+1.17*fallIn-1.89*stop)+dy,(v==='side'?3.4:5.6+fallIn-2.54*stop)*wide)
 cam.lookAt(cx,1.06-.47*fallIn,-1.29+1.29*fallIn);cam.updateMatrixWorld()

 particles(b,a)
}
function clear(){
 if(!active)return
 active=null;entryDelta=0;paint(cam,()=>{});cards.visible=true
 shadow.visible=false
 for(const o of smoke)o.visible=false
 for(const b of bikes){b.visible=true;b.shadow.visible=true;b.rotation.order='XYZ';b.position.y=0}
}
return {hurt,render(f){shadow.visible=true;render(f)},clear,enter,travel,speed}
}
