import * as T from 'three'
const SHARED_OCTA=new T.OctahedronGeometry()
const SHARED_HALO=new T.RingGeometry(.91,.97,48)
const SHARED_SHIELD=new T.IcosahedronGeometry(1.28,1)
const GLOW_COL=new T.Color(0xb9faff)
const GUARD_COL=new T.Color(0x67bcff)
const GUARD_EMISSIVE=new T.Color(0x144bff)
export async function loadModel(n){return 10+n}
function generic(body,id){
 const panels=[]
 function piece(x,y,z,a,b,c,color,angle=0,geo=SHARED_OCTA){
  const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({color,metalness:.3,roughness:.45,emissive:color,emissiveIntensity:.18}))
  mesh.position.set(x,y,z);mesh.scale.set(a,b,c);mesh.rotation.z=angle;body.add(mesh);return mesh
 }
 const wing=[3,4,6].includes(id),main=[0x46ceff,0xfca721,0xc87fff,0x36dcff,0xff512d,0x38c5ac,0xe5a34b][id%7]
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
export function monster(id){
 const body=new T.Group(),root=new T.Group();root.add(body)
 root.pose=generic(body,id)
 const size=new T.Box3().setFromObject(body,true).getSize(new T.Vector3())
 root.span=size.x**.32*size.y**.68
 root.height=size.y
 const halo=new T.Mesh(SHARED_HALO,new T.MeshBasicMaterial({side:T.DoubleSide,transparent:true,opacity:.78,depthWrite:false}))
 halo.rotation.x=-Math.PI/2;root.add(halo)
 const shield=new T.Mesh(SHARED_SHIELD,new T.MeshBasicMaterial({color:0x58bcff,wireframe:true,transparent:true,opacity:.24,depthWrite:false}))
 shield.position.y=.92;root.add(shield)
 root.fade=(amount,light=0)=>{
  for(const part of body.children){
   const m=part.material
   if(m.transparent!==(amount<1)){m.transparent=amount<1;m.needsUpdate=true}
   m.opacity=amount;m.depthWrite=amount>=.5
   m.color.copy(m.userData.base).lerp(GLOW_COL,light)
  }
  halo.material.opacity=.78*amount;shield.material.opacity=.24*amount
 }
 const materials=body.children.map(m=>[m.material,m.material.color.clone()])
 root.status=(p,def,guard=def?1:0)=>{
  shield.visible=def
  halo.material.color.setHex(def?0x3ca8ff:p?0xff845e:0x5dffea)
  for(const [m,c] of materials){
   m.color.copy(c)
   m.color.lerp(GUARD_COL,guard)
   if(m.emissive)m.emissive.copy(c).lerp(GUARD_EMISSIVE,guard)
   if(!m.userData.base)m.userData.base=new T.Color()
   m.userData.base.copy(m.color)
  }
 }
 let disposed=false
 root.dispose=()=>{
  if(disposed)return
  disposed=true
  for(const [m] of materials)m.dispose()
  halo.material.dispose()
  shield.material.dispose()
  root.tag?.dispose?.()
  root.removeFromParent()
 }
 return root
}

export function preloadMonsters(){return []}
