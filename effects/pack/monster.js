import {grade} from '../../racing/art-style.js'
import * as T from 'three'
import db from './monsters.json'
import {baseCodes,modelCards} from '../../engine/model-cards.mjs'
import {family,nativeFinish} from '../material947.js'
import {finish944,surface} from '../surface.js'
const SHARED_OCTA=new T.OctahedronGeometry()
const SHARED_HALO=new T.RingGeometry(.91,.97,48)
const SHARED_SHIELD=new T.IcosahedronGeometry(1.28,1)
const GLOW_COL=new T.Color(0xb9faff)
const GUARD_COL=new T.Color(0x67bcff)
const GUARD_EMISSIVE=new T.Color(0x144bff)
const pendingLoads=new Map()
// Optional high-resolution skin. Keep the verified model's original motions.
async function finishFor(data,code){
 const r=await fetch('/finishes/'+code+'.json',{signal:AbortSignal.timeout(4000)})
 if(!r.ok)throw Error('skin unavailable')
 const skin=await r.json(),bones=data.Wait[0].length
 const valid=n=>Number.isFinite(n)&&Math.abs(n)<1e6
 const images=new Map()
 if(skin.version!==1||skin.parts?.length!==data.parts.length)throw Error('skin mismatch')
 for(const [i,[key,x,uv,tr,weights,ao,zone]] of skin.parts.entries()){
  const count=weights.length
  if(!count||count>65535||key!==data.parts[i][0]||x.length!==3*count||uv.length!==2*count||
   ao.length!==count||zone.length!==count||![x,uv,ao,zone].every(a=>a.every(valid))||
   !tr.length||tr.length%3||!tr.every(v=>Number.isInteger(v)&&v>=0&&v<count)||
   !weights.every(w=>w.length&&w.length%2===0&&w.every((v,j)=>j%2?valid(v):Number.isInteger(v)&&v>=0&&v<bones)))
   throw Error('invalid skin geometry')
  const url=skin.tex[key]
  if(typeof url!=='string'||!/^data:image\/(png|webp);base64,/.test(url))throw Error('invalid skin texture')
  if(!images.has(url)){
   const image=new Image()
   image.src=url
   images.set(url,image)
  }
 }
 await Promise.all([...images.values()].map(image=>image.decode()))
 return {...data,parts:skin.parts,tex:skin.tex,finishCode:code}
}
export async function loadModel(n,finishCode){
 const id=n+10
 if(db[id])return id
 if(!pendingLoads.has(id)){
  pendingLoads.set(id,(async()=>{
   try{
    const r=await fetch('/assets/m'+String(n).padStart(2,'0')+'.json',{signal:AbortSignal.timeout(4000)})
    if(!r.ok)throw Error('Model '+n)
    let data=await r.json()
    if(!data?.parts?.length||!data.tex||!data.center||!data.size||
       !['Wait','Attack','Summon','Death'].every(key=>data[key]?.length))throw Error('模型数据不完整 '+n)
    if(finishCode)try{data=await finishFor(data,finishCode)}catch(error){
     console.warn('专属材质不可用，保留原模型',finishCode,error)
    }
    for(const url of Object.values(data.tex))textured(url)
    db[id]=data
    return id
   }finally{
    pendingLoads.delete(id)
   }
  })())
 }
 return pendingLoads.get(id)
}
const maps=new Map()
function textured(url){
 if(!maps.has(url)){
  const t=new T.TextureLoader().load(url);t.colorSpace=T.SRGBColorSpace;t.flipY=false;t.wrapS=t.wrapT=T.RepeatWrapping;maps.set(url,t)
 }
 return maps.get(url)
}
export function preloadMonsters(){
 return db.slice(0,5).flatMap(model=>Object.values(model.tex).map(textured))
}
function generic(body,id){
 const panels=[]
 function piece(x,y,z,a,b,c,color,angle=0,geo=SHARED_OCTA){
  const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({color,metalness:.3,roughness:.45,emissive:color,emissiveIntensity:.18}))
  mesh.position.set(x,y,z);mesh.scale.set(a,b,c);mesh.rotation.z=angle;body.add(mesh);return mesh
 }
 const wing=id===6,main=wing?0xff6b35:0x38c5ac
 piece(0,1,0,.58,.72,.5,0x242951).bodyCore=true
 piece(0,1.55,0,.33,.39,.29,0xe6edff)
 piece(0,1.55,.2,.26,.09,.16,main)
 piece(0,1,.35,.32,.47,.24,main)
 for(const d of [-1,1]){
  piece(d*.26,.36,0,.2,.5,.22,0x707caf,-d*.2)
  piece(d*.54,1.18,0,.3,.5,.31,0xdce7ff,d*.5)
  piece(d*.65,.72,0,.23,.38,.29,0x42547b)
  for(let j=0;j<3;j++){
   const m=piece(d*(.73+.19*j),wing?1.17+.1*j:.86,-.18,.23,wing?.92-j*.09:.85-j*.13,.22,j===1?0xffdf91:main,-d*(wing?.66+j*.11:.1))
   panels.push([m,m.rotation.z,d])
  }
 }
 return t=>{for(const [m,r,d] of panels)m.rotation.z=r+d*Math.sin(t*4)*.14}
}
// Skin each authored idle frame once, shared by all copies of that model.
// Linear blending commutes with skinning. Keep attack/summon blends dynamic.
const idleFrames=new WeakMap()
function skin({x,weights},mat,center,p){
 for(let j=0,h=0;j<weights.length;j++,h+=3){
  const w=weights[j]
  for(let r=0;r<3;r++){
   let v=-center[r]
   for(let b=0;b<w.length;b+=2){
    const l=mat[w[b]][r];v+=(l[0]*x[h]+l[1]*x[h+1]+l[2]*x[h+2]+l[3])*w[b+1]
   }
   p[h+r]=v
  }
 }
}
function idlePose(track,frame,center){
 let poses=idleFrames.get(track.x)
 if(!poses){poses=new WeakMap();idleFrames.set(track.x,poses)}
 let p=poses.get(frame)
 if(!p){
  p=new Float32Array(track.x.length)
  skin(track,frame,center,p)
  poses.set(frame,p)
 }
 return p
}
export function monster(id,env){
 const guardAmount={value:0},hold947={value:0}
 const body=new T.Group(),root=new T.Group();root.add(body)
 const ownedGeos=[]
 if(!db[id])root.pose=generic(body,id)
 else{
  const a=db[id],scale=Math.min(id===3||id===4?4.65/a.size[0]:2.8/a.size[0],2.4/a.size[1])
  body.scale.setScalar(scale)
  const tracks=[]
  for(const [k,x,uv,tr,weights,ao,zone] of a.parts){
   const geo=new T.BufferGeometry(),pos=new T.Float32BufferAttribute(x,3)
   geo.setAttribute('position',pos);geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(tr)
   ownedGeos.push(geo)
   const map=textured(a.tex[k])
   let material
   if(env&&a.finishCode){
    geo.setAttribute('occlusion',new T.Float32BufferAttribute(ao,1))
    geo.setAttribute('zoneAttr',new T.Float32BufferAttribute(zone,1))
    material=surface(map,a.finishCode,env,guardAmount)
   }else material=new T.MeshBasicMaterial({map,side:T.DoubleSide,alphaTest:.22})
   const mesh=new T.Mesh(geo,material)
   mesh.frustumCulled=false;body.add(mesh);tracks.push({x,pos,weights})
  }
  let mat
  root.pose=(t,u,clip)=>{
   const motion=clip?a[clip]:u==null?a.Wait:a.Attack
   const f=u==null?t*14%motion.length:u*(motion.length-1)
   const i=Math.floor(f),m=motion[i],next=motion[(i+1)%motion.length]
   const mix=f-i
   if(!clip&&u==null){
    for(const track of tracks){
     const from=idlePose(track,m,a.center),to=idlePose(track,next,a.center)
     const out=track.pos.array
     for(let j=0;j<out.length;j++)out[j]=from[j]+(to[j]-from[j])*mix
     track.pos.needsUpdate=true
    }
    return
   }
   // Reuse the interpolated pose instead of rebuilding nested arrays every frame.
   mat??=m.map(bone=>bone.map(row=>new Float64Array(row.length)))
   for(let j=0;j<m.length;j++){
    for(let k=0;k<m[j].length;k++){
     const from=m[j][k],to=next[j][k],out=mat[j][k]
     for(let l=0;l<from.length;l++)out[l]=from[l]+(to[l]-from[l])*mix
    }
   }
   if((clip==='Summon'&&u>.8)||(!clip&&u!=null&&(u>.87||u<.13))){
    const a0=t*14%a.Wait.length,j0=Math.floor(a0),m0=a.Wait[j0],m1=a.Wait[(j0+1)%a.Wait.length]
    const f0=a0-j0,b=clip?Math.min(1,(u-.8)*5):Math.max(0,1-Math.min(u,1-u)/.13),blend=b*b*(3-2*b)
    mat.forEach((bone,j)=>bone.forEach((row,k)=>row.forEach((v,l)=>{
     const end=m0[j][k][l]*(1-f0)+m1[j][k][l]*f0
     row[l]=v+(end-v)*blend
    })))
   }
   for(const track of tracks){
    skin(track,mat,a.center,track.pos.array)
    track.pos.needsUpdate=true
   }
  }
 }
 if(env&&db[id]?.finishCode){
  const pose=root.pose
  root.pose=(...args)=>{
   pose(...args)
   for(const mesh of body.children)mesh.geometry.computeVertexNormals()
  }
 }
 // Normalize the idle silhouette once. Wing beats must not change the scale.
 const size=db[id]?new T.Vector3(...db[id].size).multiplyScalar(body.scale.x)
                :new T.Box3().setFromObject(body,true).getSize(new T.Vector3())
 root.span=size.x**.32*size.y**.68
 root.height=size.y
 const code=id<5?baseCodes[id]:modelCards[id-10]
 for(const part of body.children)if(part.material){
  grade(part.material,4)
  if(part.material.isMeshBasicMaterial)nativeFinish(part.material,family(code),env,finish944,hold947)
 }
 const halo=new T.Mesh(SHARED_HALO,new T.MeshBasicMaterial({side:T.DoubleSide,transparent:true,opacity:.78,depthWrite:false}))
 halo.rotation.x=-Math.PI/2;root.add(halo)
 const shield=new T.Mesh(SHARED_SHIELD,new T.MeshBasicMaterial({color:0x58bcff,wireframe:true,transparent:true,opacity:.24,depthWrite:false}))
 shield.position.y=.92;root.add(shield)
 root.fade=(amount,light=0)=>{
  hold947.value=guardAmount.value||light
  for(const part of body.children){
   const m=part.material
   const holo=m.isShaderMaterial&&env.style.value===5
   if(m.transparent!==(amount<1||holo)){m.transparent=amount<1||holo;m.needsUpdate=true}
   if(m.isShaderMaterial)m.uniforms.alpha.value=amount
   m.opacity=amount;m.depthWrite=amount>=.5&&!holo
   m.color.copy(m.userData.base).lerp(GLOW_COL,light)
  }
  halo.material.opacity=.78*amount;shield.material.opacity=.24*amount
 }
 const materials=body.children.map(m=>[m.material,m.material.color.clone()])
 root.status=(p,def,guard=def?1:0)=>{
  hold947.value=guardAmount.value=guard
  shield.visible=def
  halo.material.color.setHex(def?0x3ca8ff:p?0xff845e:0x5dffea)
  for(const [m,c] of materials){
   m.color.copy(c)
   if(!m.isShaderMaterial)m.color.lerp(GUARD_COL,guard)
   if(m.emissive)m.emissive.copy(c).lerp(GUARD_EMISSIVE,guard)
   if(!m.userData.base)m.userData.base=new T.Color()
   m.userData.base.copy(m.color)
  }
 }
 let disposed=false
 root.dispose=()=>{
  if(disposed)return
  disposed=true
  for(const g of ownedGeos)g.dispose()
  for(const [m] of materials)m.dispose()
  halo.material.dispose()
  shield.material.dispose()
  root.tag?.dispose?.()
  root.removeFromParent()
 }
 return root
}
