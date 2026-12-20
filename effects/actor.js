import * as T from 'three'

const valid=(ok)=>{if(!ok)throw Error('模型增量数据无效')}
const finite=(v,max=100)=>Number.isFinite(v)&&Math.abs(v)<=max

// Indexed, fixed-topology meshes. Quantization is per frame so a long
// approach does not reduce the precision of the idle or attack pose.
export function decodeActor(data,code){
 const {parts,images,clips,span,lift,period,height,low}=data
 valid(data.version===1&&data.code===code&&Number.isInteger(code))
 valid([span,lift,period,height,low].every(v=>finite(v,20))&&span>0&&period>.1&&height>0&&low<=0)
 valid(Array.isArray(images)&&images.length<=32&&images.every(x=>/^data:image\/(?:png|webp);base64,/.test(x)))
 valid(Array.isArray(parts)&&parts.length>0&&parts.length<=64)
 let count=0
 for(const [image,uv,index] of parts){
  valid(Number.isInteger(image)&&images[image]&&Array.isArray(uv)&&uv.length>0&&uv.length%2===0&&uv.every(v=>finite(v)))
  valid(Array.isArray(index)&&index.length>0&&index.length%3===0&&index.every(i=>Number.isInteger(i)&&i>=0&&i<uv.length/2))
  count+=uv.length/2
 }
 valid(count<=65535)
 for(const key of ['idle','guard','enter','attack','hit']){
  const frames=clips[key]
  valid(Array.isArray(frames)&&frames.length>1&&frames.length<=600)
  for(const frame of frames){
   valid(Array.isArray(frame)&&frame.length===7&&frame.slice(0,6).every(n=>finite(n)))
   valid(typeof frame[6]==='string'&&frame[6].length===count*8)
   const bytes=atob(frame[6])
   valid(bytes.length===count*6)
   const values=new Uint16Array(count*3)
   for(let i=0;i<values.length;i++)values[i]=bytes.charCodeAt(i*2)|(bytes.charCodeAt(i*2+1)<<8)
   frame[6]=values
  }
 }
 return data
}

export async function loadActor(code){
 const response=await fetch('/actors/'+code+'.json',{signal:AbortSignal.timeout(8000)})
 if(!response.ok)throw Error('缺少模型增量')
 const data=decodeActor(await response.json(),code)
 const loader=new T.TextureLoader()
 data.images=await Promise.all(data.images.map(async src=>{
  const map=await loader.loadAsync(src)
  map.flipY=false;map.colorSpace=T.SRGBColorSpace
  map.wrapS=map.wrapT=T.RepeatWrapping
  return map
 }))
 return data
}

// Continuous two-sided lighting avoids a hard switch on thin wings.
function surface(map){
 const material=new T.MeshBasicMaterial({map,side:T.DoubleSide,alphaTest:.22})
 material.onBeforeCompile=shader=>{
  const vary='varying vec3 actorNormal,actorEye;\n'
  shader.vertexShader=vary+shader.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
   actorNormal=normalMatrix*normal;
   actorEye=-mvPosition.xyz;`)
  shader.fragmentShader=vary+shader.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 n=actorNormal*inversesqrt(max(1.e-8,dot(actorNormal,actorNormal)));
   vec3 v=normalize(actorEye);
   float nv=clamp(dot(n,v),-1.,1.);
   n*=2.*smoothstep(-.30,.30,nv)-1.;
   float key=smoothstep(-.48,.91,dot(n,normalize(vec3(-.8,.92,.53))));
   float light=smoothstep(.006,.12,dot(outgoingLight,vec3(.22,.67,.11)));
   float edge=pow(1.-abs(nv),2.2);
   outgoingLight*=vec3(.61,.68,.84)+vec3(.73,.65,.54)*key;
   outgoingLight+=vec3(.09,.23,.37)*edge*light;
   #include <opaque_fragment>`)
 }
 return material
}

const ice=new T.Color(0x6aaadb),white=new T.Color(0xffffff)
const sat=x=>T.MathUtils.clamp(x,0,1)
export function animatedActor(data){
 const root=new T.Group(),body=new T.Group(),halo=new T.Group()
 const shield=new T.Mesh(new T.IcosahedronGeometry(.64,1),new T.MeshBasicMaterial({
  color:0x82dafa,wireframe:true,transparent:true,opacity:0,depthWrite:false
 }))
 root.add(body,halo,shield)
 shield.position.y=data.height*.5
 root.actor=data
 root.span=1;root.height=data.height;root.entryTop=data.height
 const {clips}=data
 const tracks=data.parts.map(([image,uv,index])=>{
  const geometry=new T.BufferGeometry(),pos=new T.BufferAttribute(new Float32Array(uv.length/2*3),3)
  pos.setUsage(T.DynamicDrawUsage)
  geometry.setAttribute('position',pos)
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geometry.setIndex(index)
  const material=surface(data.images[image])
  const mesh=new T.Mesh(geometry,material)
  mesh.frustumCulled=false;body.add(mesh)
  return {geometry,pos,material}
 })
 function sample(frames,frame,blend=1){
  const i=Math.floor(frame),a=frames[i],b=frames[Math.min(i+1,frames.length-1)],u=frame-i
  let offset=0
  for(const {pos} of tracks){
   const out=pos.array
   for(let d=0;d<3;d++){
    const shift=a[d]*(1-u)+b[d]*u,x=a[d+3]*(1-u),y=b[d+3]*u
    for(let j=d;j<out.length;j+=3){
     const v=shift+a[6][offset+j]*x+b[6][offset+j]*y
     out[j]+=blend*(v-out[j])
    }
   }
   offset+=out.length;pos.needsUpdate=true
  }
 }
 root.status=(p,def,guard=+def)=>{root.guard=guard}
 root.fade=(amount,light=0)=>{
  for(const {material:m} of tracks){
   if(m.transparent!==(amount<1)){m.transparent=amount<1;m.needsUpdate=true}
   m.opacity=amount;m.depthWrite=amount>=.5
   m.color.copy(white).lerp(ice,root.guard*.77).multiplyScalar(1+light*.7)
  }
 }
 function pose(t,u,clip){
  const phase=(t/data.period)%1
  const idle=()=>{
   if(root.guard<1)sample(clips.idle,phase*(clips.idle.length-1))
   if(root.guard>0)sample(clips.guard,phase*(clips.guard.length-1),root.guard)
  }
  if(clip==='Summon'){
   const f=u*30,fade=T.MathUtils.smoothstep(f,clips.enter.length,clips.enter.length+16)
   if(fade>0)idle()
   sample(clips.enter,Math.min(f,clips.enter.length-1),1-fade)
   return fade
  }
  if(clip==='Death')sample(clips.hit,sat(u)*(clips.hit.length-1))
  else if(u!=null)sample(clips.attack,sat(u)*(clips.attack.length-1))
  else idle()
 }
 root.pose=(t,u,clip)=>{
  const fade=pose(t,u,clip)
  for(const {geometry} of tracks){
   geometry.computeVertexNormals()
   // Picking uses a cached sphere, invalid after a long entry flight.
   geometry.boundingSphere=null
  }
  return fade
 }
 root.dispose=()=>{
  for(const {geometry,material} of tracks){geometry.dispose();material.dispose()}
  shield.geometry.dispose();shield.material.dispose()
  root.tag?.dispose();root.removeFromParent()
 }
 root.guard=0;root.pose(0,null)
 return root
}
