import * as T from 'three'
export function heat932(root){
 const group=new T.Group(),mat=new T.MeshBasicMaterial({color:0xffab34,transparent:true,depthWrite:false,blending:T.AdditiveBlending})
 const loop=new T.TorusGeometry(.1,.004,5,34)
 const a=new T.Mesh(loop,mat),b=new T.Mesh(loop,mat)
 group.add(a,b);root.add(group);group.visible=false
 function update(p,energy,phase){
  group.visible=energy>.01
  if(!group.visible)return
  mat.opacity=.72*energy
  group.position.copy(p);group.scale.setScalar(.43+.82*energy)
  a.rotation.set(.6,phase,.12);b.rotation.set(-.87,-phase*.68,.21)
 }
 return {update,dispose(){loop.dispose();mat.dispose();group.removeFromParent()}}
}
