import {stagePoint,viewport} from '../client/viewport.js'
import {Vector3} from 'three'
import {layout} from './procession.js'

// Bind once to material vertices. The displayed pose (including bank, guard
// and skin deformation) is authoritative, never the actor's bounding box.
const bindings=new WeakMap()
const torso=/^(?:lumbar|chest|spine|torso|mune|koshi|pelvis|abdomen|body)[._ -]*\d*$/i
function bind(root,body){
 const actor=root.actor,rig=actor?.rig983
 const bones=rig?.names.map(name=>torso.test(name))
 const l=actor?.parts&&layout(root)
 let bits=''
 if(l&&typeof l.mask==='string'&&l.mask.length===4*Math.ceil(l.count/24)){
  try{bits=atob(l.mask)}catch{}
 }
 const all=[],selected=[],joints=[],v=new Vector3()
 const meshes=actor?.parts?body.children.slice(0,actor.parts.length):body.isMesh?[body]:body.children
 const total=meshes.reduce((n,m)=>n+(m.geometry?.attributes?.position?.count??0),0)
 // Separate budgets keep even a small torso mask well represented.
 // Skip empty bytes and jump directly to sampled vertices on unmasked rigs.
 const mask=[]
 if(bits){
  const counts=new Uint32Array(bits.length+1)
  for(let i=0;i<bits.length;i++){
   let b=bits.charCodeAt(i),n=0
   while(b){b&=b-1;n++}
   counts[i+1]=counts[i]+n
  }
  const n=counts[bits.length],limit=Math.min(n,240)
  let byte=0
  for(let k=0;k<limit;k++){
   const rank=Math.floor((k+.5)*n/limit)
   while(counts[byte+1]<=rank)byte++
   let b=bits.charCodeAt(byte)
   for(let j=counts[byte];j<rank;j++)b&=b-1
   mask.push(byte*8+31-Math.clz32(b&-b))
  }
 }
 const limit=mask.length>=6&&!bones?0:Math.min(total,320)
 let offset=0,k=0,m=0
 for(const mesh of meshes){
  const pos=mesh.geometry?.attributes?.position
  if(!mesh.isMesh||mesh.isInstancedMesh||!pos)continue
  if(mesh.bodyCore)return [{mesh,ids:null}]
  const end=offset+pos.count
  function read(i){
   v.fromBufferAttribute(pos,i).applyMatrix4(mesh.matrix)
   return Number.isFinite(v.lengthSq())?{mesh,i,x:v.x,y:v.y,z:v.z}:null
  }
  while(m<mask.length&&mask[m]<end){
   const p=read(mask[m++]-offset)
   if(p)selected.push(p)
  }
  while(k<limit){
   const index=Math.floor((k+.5)*total/limit)
   if(index>=end)break
   k++
   const i=index-offset,p=read(i)
   if(!p)continue
   all.push(p)
   if(bones&&rig.j[i]?.reduce((s,j,h)=>s+(bones[j]?rig.w[i][h]:0),0)>=.5)joints.push(p)
  }
  offset=end
 }
 // A scale mask is a candidate region, not a named chest. Remove distant
 // appendages around its coordinate median before tracking the retained core.
 const points=joints.length>=6?joints:selected.length>=6?selected:all
 if(!points.length)return []
 const median=k=>{
  const a=points.map(p=>p[k]).sort((a,b)=>a-b),i=a.length>>1
  return (a[i]+a[a.length-1-i])/2
 }
 const x=median('x'),y=median('y'),z=median('z')
 for(const p of points)p.d=(p.x-x)**2+(p.y-y)**2+(p.z-z)**2
 points.sort((a,b)=>a.d-b.d)
 const groups=new Map(),count=Math.ceil(points.length*.6)
 const n=Math.min(count,192)
 for(let k=0;k<n;k++){
  const {mesh,i}=points[Math.floor(k*count/n)]
  if(!groups.has(mesh))groups.set(mesh,{mesh,ids:[]})
  groups.get(mesh).ids.push(i)
 }
 return [...groups.values()]
}

export function bodyAnchor(root,out=new Vector3(),extent=null){
 const body=root.children[0]
 if(!body?.visible)return null
 let entry=bindings.get(root)
 if(entry?.body!==body||entry.actor!==root.actor){
  body.updateWorldMatrix(true,true)
  entry={body,actor:root.actor,parts:bind(root,body)}
  bindings.set(root,entry)
 }
 const v=new Vector3()
 out.set(0,0,0)
 let count=0
 for(const {mesh,ids} of entry.parts){
  if(!mesh.visible)continue
  mesh.updateWorldMatrix(true,false)
  if(!ids)return out.setFromMatrixPosition(mesh.matrixWorld)
  const pos=mesh.geometry.attributes.position
  for(const i of ids){
   v.fromBufferAttribute(pos,i).applyMatrix4(mesh.matrixWorld)
   if(Number.isFinite(v.lengthSq())){
    if(extent){
     const h=v.dot(extent.axis)
     extent.high=Math.max(extent.high,h)
     extent.low=Math.min(extent.low,h)
    }
    out.add(v);count++
   }
  }
 }
 if(count)return out.divideScalar(count)
 return root.localToWorld(out.set(0,(root.height??1)*.5,0))
}


export function projectBody(cards,cam,{p,i,box=false}){
 if(!cam)return null
 const root=cards.children.find(o=>o.visible&&o.userData.p===p&&o.userData.i===i)
 if(!root)return null
 const v=i<5?bodyAnchor(root):root.getWorldPosition(new Vector3())
 if(!v)return null
 if(box){
  // Use the same live torso as attack declarations on every track. Frame
  // the torso rather than the whole wingspan and cap the far-distance glow.
  v.applyMatrix4(cam.matrixWorldInverse)
  if(v.z>=-cam.near)return null
  const px=viewport().height/2*cam.projectionMatrix.elements[5]/-v.z
  const size=i<5?Math.max((root.height??1)*root.scale.y,(root.span??1)*root.scale.x*.45):root.scale.x
  v.applyMatrix4(cam.projectionMatrix)
  if(Math.abs(v.z)>1||Math.abs(v.x)>1||Math.abs(v.y)>1)return null
  return {...stagePoint(v),
   w:Math.min(158,Math.max(34,size*px+12)),h:Math.min(166,Math.max(38,size*px*(i<5?1:1.43)+12))}
 }
 v.project(cam)
 return v.z>=-1&&v.z<=1?stagePoint(v):null
}
