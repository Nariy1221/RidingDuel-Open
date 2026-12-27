import * as T from 'three'
import {deck} from '../engine/field.mjs'
const clamp=t=>Math.min(1,Math.max(0,t))
const smooth=t=>clamp(t)**2*(3-2*clamp(t))
const gate=(t,a,b,c,d)=>smooth((t-a)/(b-a))*(1-smooth((t-c)/(d-c)))
const tau=Math.PI*2
const stamps=new Map()
function stamp(kind){
 if(stamps.has(kind))return stamps.get(kind)
 const c=document.createElement('canvas');c.width=c.height=512
 const g=c.getContext('2d');g.translate(256,256)
 const grad=g.createRadialGradient(0,0,0,0,0,256)
 const ring=kind==='ring'
 for(const [at,opacity] of ring?[[0,0],[.55,.02],[.68,.14],[.742,.66],[.764,1],[.79,.42],[.85,.12],[1,0]]:[[0,1],[.08,.96],[.22,.46],[.5,.11],[1,0]])
  grad.addColorStop(at,'rgba(255,255,255,'+opacity+')')
 g.fillStyle=grad;g.fillRect(-256,-256,512,512)
 g.strokeStyle='#fff';g.fillStyle='#fff'
 if(ring){
  for(const [r,w] of [[176,2],[194,7],[209,2]]){
   g.beginPath();g.arc(0,0,r,0,tau);g.lineWidth=w;g.stroke()
  }
  for(let i=0;i<48;i++){
   g.rotate(tau/48)
   g.fillRect(181,-2,i%4?6:17,i%4?3:6)
   if(i%4===0){g.beginPath();g.arc(0,0,216,0,.3);g.lineWidth=3;g.stroke()}
  }
 }else if(kind==='star'){
  for(let i=0;i<4;i++){
   g.rotate(Math.PI/2);g.beginPath();g.moveTo(-23,0);g.lineTo(0,233);g.lineTo(23,0);g.fill()
  }
  g.beginPath();g.arc(0,0,48,0,tau);g.fill()
 }
 const tex=new T.CanvasTexture(c);stamps.set(kind,tex);return tex
}
export const preloadPassage=()=>['glow','star','ring'].map(stamp)
const quad=new T.PlaneGeometry(),tube=new T.CylinderGeometry(1,1,1,48,1,false)
tube.rotateX(Math.PI/2)
function radiusOf(o,sync){
 return Math.max(sync?1.84:o.actor?.78:1.04,Math.min(2.78,o.currentSpan*.57))
}
// Lift the portal and its emerging body together, never the formation anchor.
export function gateLift(o,sync,ceiling,y=o.position.y){
 const r=radiusOf(o,sync),h=o.height*o.scale.y
 const lift=Math.max(sync?.9:.75,r*1.4+.52-y-h*.52)
 return Math.min(lift,Math.max(0,ceiling-.38-y-Math.max(h,h*.52+r*1.35)))
}
export function passage(scene,id,sync,def,counts,mode){
 const group=new T.Group();scene.add(group)
 const tint=sync?0x17ff7c:0xffb438
 const count=sync?(counts?.count??deck[0][3]):1
 const level=sync?(counts?.stars??deck[id][3]-count):0
 function part(color,kind,geo=quad){
  const m=new T.MeshBasicMaterial({color,map:kind?stamp(kind):null,transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false})
  const obj=new T.Mesh(geo,m);group.add(obj);return obj
 }
 const rings=Array.from({length:count},()=>[part(tint,'ring'),part(0xeeffff,'ring')])
 const stars=Array.from({length:level},()=>[part(0xffb728,'glow'),part(0xfff8ac,'star')])
 // A soft glancing edge keeps the core white without hard bands in the corona.
 const beam=sync?part(tint,null,tube):null
 if(beam){
  beam.material.dispose()
  beam.material=new T.ShaderMaterial({
   transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   uniforms:{strength:{value:0},clock:{value:0}},
   vertexShader:`
    varying vec3 eye,n;
    varying vec2 st;
    void main(){
     vec4 p=modelViewMatrix*vec4(position,1.);
     vec3 axis=normalize(modelViewMatrix[2].xyz);eye=axis*dot(axis,p.xyz)-p.xyz;n=normalMatrix*normal;st=uv;
     gl_Position=projectionMatrix*p;
    }`,
   fragmentShader:`
    varying vec3 eye,n;
    varying vec2 st;
    uniform float strength,clock;
    void main(){
     float f=max(0.,dot(normalize(eye),normalize(n)));
     float x=sqrt(max(0.,1.-f*f));
     float filaments=sin(st.x*257.+st.y*9.+clock*27.)*sin(st.x*85.-st.y*7.+clock*14.);
     float edge=1.-smoothstep(.32,1.,x);
     float core=1.-smoothstep(.16,.56,x+filaments*.043);
     vec3 light=vec3(.04,1.,.63)*edge*(.88+filaments*.22)+vec3(1.,1.,1.)*core;
     gl_FragColor=vec4(light,strength);
    }`
  })
 }
 const streaks=Array.from({length:sync?46:16},(_,i)=>part(i%4?tint:0xffffff,null,tube))
 group.name="summon-gate";group.userData.ringCount=count*2
 const head=part(0xffffff,'star'),glow=part(tint,'glow'),spark=part(0xffffff,'glow')
 const floor=part(tint,'glow');floor.rotation.x=-Math.PI/2
 const cut=new T.Plane(new T.Vector3(0,0,-1))
 const planes=[cut]
 let body
 function reset(){
  if(body)for(const mesh of body.children)mesh.material.clippingPlanes=null
  body=null
 }
 function run(o,t,source,slotHeight=o.position.y,anchor){
  const pos=o.position
  const height=o.height*o.scale.x
  group.position.copy(pos);group.position.y=slotHeight+height*.52
  if(anchor)group.position.copy(anchor)
  // Separate near and far rings in the rider's sightline even for the centre slot.
  group.rotation.y=sync?0:-.12*smooth(1-Math.abs(pos.x-.85)/3)
  const r=radiusOf(o,sync)
  group.position.y=Math.max(group.position.y,r*1.35+.32)
  const blast=sync?gate(t,1.41,1.54,1.81,2.16):gate(t,.88,1,1.12,1.33)
  const charge=sync?gate(t,.84,1.41,1.43,1.7):0
  const shoot=sync?smooth((t-1.41)/.22):0
  const start=sync?1.74:.88
  const out=smooth((t-start)/(sync?.55:.48))
  const move=smooth((t-start)/(sync?.63:.52))
  const end=smooth((t-start-(sync?.63:.52))/(sync?.85:.52))
  const z=1.14
  rings.forEach(([rim,core],j)=>{
   const f=sync?(t-.24-j*Math.min(.15,.3/(count-1||1)))/.8:(t-.54)/.41
   const k=1-(1-clamp(f))**2
   const fade=smooth(f*4)*(1-smooth((t-(sync?2.02+j*.075:1.24))/.38))
   const depth=sync?5.4-(5.4-z+4.7*(count-1-j))*k:z+2.6*(1-k)
   const size=r*(.17+.83*smooth(f*3))*(1+.1*blast+.32*(1-fade))
   const radius=Math.min(size,(group.position.y-.12)/1.13)
   for(const m of [rim,core]){
    m.position.z=depth;m.scale.setScalar(radius*2.62)
    m.rotation.z=t*(j%2?-1:1)*1.9+j
    m.material.opacity=fade*(m===rim?1:.23)
   }
  })
  stars.forEach(([a,b],j)=>{
   const f=smooth((t-.24-j*.085)/.68)
   const vis=smooth(f*6)*(1-smooth((t-1.42)/.15))
   const angle=j*2.4+t*2
   const offset=1.1*Math.sin(Math.PI*f)
   for(const m of [a,b]){
    m.position.set(Math.cos(angle)*offset,Math.sin(angle)*offset,3.7-f*(3.2+2.1*j))
    const from=Array.isArray(source)?source[j%source.length]:source
    if(from){
     m.position.x+=(from.x-pos.x)*(1-f)
     m.position.y+=(from.y+1.1-group.position.y)*(1-f)
     m.position.z+=(from.z-3.7-pos.z)*(1-f)
    }
    m.material.opacity=vis;m.scale.setScalar((m===a?1.5:.85)*(.75+.38*charge))
   }
  })
  const front=3.4-shoot*232
  const rear=3.4+42*smooth((t-1.42)/.16)-48*smooth((t-1.81)/.35)
  if(beam){
   const width=1.57*blast*(1+.092*Math.sin(t*46))
   beam.visible=blast>0
   beam.position.z=(front+rear)*.5;beam.scale.set(width,width,Math.max(.001,rear-front))
   beam.material.uniforms.strength.value=blast
   beam.material.uniforms.clock.value=t
  }
  const pulse=Math.max(charge*.62,blast)*(sync?1:.72)
  glow.position.z=sync?2.7:z;glow.scale.setScalar(8*pulse);glow.material.opacity=pulse*.84
  head.position.z=sync?front:z;head.scale.setScalar((o.actor?Math.min(5,2*group.position.y):5)*pulse);head.material.opacity=pulse
  spark.position.z=z;spark.scale.set(10*pulse,.48*pulse,1);spark.material.opacity=pulse
  floor.position.set(0,.05-group.position.y,sync?-34:-2);floor.scale.set(5,sync?130:15,1);floor.material.opacity=pulse*.68
  for(let j=0;j<streaks.length;j++){
   const m=streaks[j],angle=j*2.4,dist=(.66+(j%11)/16)*r
   const f=clamp((t-(sync?1.42:.89)-j%9*.023)/(sync?.85:.56))
   m.position.set(Math.cos(angle)*dist,Math.sin(angle)*dist,2.1-f*(sync?56:8))
   const w=(.008+.018*(j%3)/2)*Math.sin(f*Math.PI)
   m.scale.set(w,w,(sync?13:2.5)*Math.sin(Math.PI*f));m.material.opacity=Math.sin(Math.PI*f)
  }
  if(t>(sync?2.65:1.72))group.visible=false
  // Extended actors contain the entire entrance trajectory in their vertex clip.
  if(o.actor)return
  if(t<start)return
  if(!body&&out<1){
   body=o.children[0]
   for(const mesh of body.children)mesh.material.clippingPlanes=planes
  }
  cut.constant=pos.z+z
  pos.z+=3.1-5.2*move+2.1*end
  pos.y+=(group.position.y-height*.52-pos.y)*(1-end)+.18*Math.sin(move*Math.PI)
  if(out===1)reset()
  o.children[1].visible=end>.28
  o.children[2].visible=def&&end>.28
 }
 return {run,dispose(){
  reset();scene.remove(group)
  for(const m of group.children)m.material.dispose()
 }}
}
