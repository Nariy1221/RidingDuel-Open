import * as T from 'three'
import {ease} from './project.js'
const tau=Math.PI*2,rand=n=>Math.abs(Math.sin(9.175*n+15.3)*3887)%1
const quad=new T.PlaneGeometry(1,1.43)
const ring=new T.RingGeometry(.97,1,80),spark=new T.OctahedronGeometry(1)
const rgb=(color,add=true)=>new T.MeshBasicMaterial({color,transparent:true,side:T.DoubleSide,depthWrite:false,blending:add?T.AdditiveBlending:T.NormalBlending})
function mesh(parent,geo,mat){
 const o=new T.Mesh(geo,mat);parent.add(o);return o
}
function light(parent,color){
 const pulse=mesh(parent,ring,rgb(color))
 const motes=Array.from({length:24},()=>mesh(parent,spark,rgb(color)))
 return (v,rise=0)=>{
  const w=Math.sin(Math.PI*v)
  pulse.rotation.x=-1.15;pulse.position.y=rise*v
  pulse.scale.setScalar(.4+1.45*ease(v*1.35));pulse.material.opacity=w
  motes.forEach((m,i)=>{
   const a=i*2.4,h=rand(i),r=(.48+.8*h)*(.6+v)
   m.position.set(Math.cos(a)*r,rise*v+Math.sin(a)*r,Math.sin(i)*r)
   m.rotation.z=a-1.57;m.scale.set(.038,.17+h*.14,.025).multiplyScalar(w)
   m.material.opacity=w
  })
 }
}
function dispose(parent){
 parent.traverse(m=>{if(m.material)m.material.dispose()})
 parent.removeFromParent()
}
export function equipTrap(o){
 const flare=new T.Group();o.add(flare)
 const rim=mesh(flare,quad,rgb(0xff5cec))
 rim.scale.setScalar(1.07);rim.position.z=.012
 const glow=light(flare,0xff75ed);flare.scale.setScalar(.72)
 o.turn=(age,x,y,z,tilt,scale,rest=-1.14)=>{
  const u=ease((age-.04)/.55)
  // Keep the near short edge on the rack while the face rotates toward the rider.
  const theta=rest+(-3.26-rest)*u,half=.715*scale
  o.position.set(x,y+half*(Math.cos(rest)-Math.cos(theta)),z+half*(Math.sin(rest)-Math.sin(theta)))
  o.rotation.set(theta,0,tilt*(1-u))
  o.scale.setScalar(scale)
  flare.visible=age>0&&age<1.42
  rim.material.opacity=.82*Math.sin(Math.PI*ease(age/.98))
  glow(ease((age-.35)/1.07))
  for(const face of o.children.slice(0,2)){
   face.material.transparent=true;face.material.opacity=1
   face.material.depthWrite=true
  }
 }
}
export function shift(scene,o,map,def){
 const root=new T.Group();scene.add(root)
 const glyph=mesh(root,quad,rgb(0xffffff,false));glyph.material.map=map
 const edge=mesh(root,quad,rgb(def?0x50baff:0xffb44d))
 const pulse=light(root,def?0x46caff:0xffc04b)
 return {
  run(k){
   const u=ease((k-.18)/.49),h=ease(k/.23)*(1-ease((k-.78)/.22)),amount=def?u:1-u
   root.position.copy(o.position);root.position.z+=.6
   root.position.y+=.2+.58*h
   glyph.rotation.set(-.32,0,Math.PI/2*amount)
   glyph.scale.setScalar(1.46*h);glyph.material.opacity=.96*h
   edge.rotation.copy(glyph.rotation);edge.position.z=-.02
   edge.scale.setScalar(1.54*h);edge.material.opacity=.72*h
   pulse(k,def?-.35:1.05)
   return amount
  },
  dispose(){dispose(root)}
 }
}
// Cut each cell of the face into UV-matched triangles, then turn the
// fragments independently. A set card never needs its face texture.
export function shatter(scene,map,monster){
 const root=new T.Group();scene.add(root)
 const panel=new T.Group();root.add(panel)
 const emit=light(root,0xffae62)
 const corners=[],edges=[],tri=[]
 const w=4,h=5
 for(let j=0;j<=h;j++)for(let i=0;i<=w;i++){
  const n=corners.length
  const u=(i+(i&&i<w?(rand(n)-.5)*.7:0))/w
  const v=(j+(j&&j<h?(rand(n+97)-.5)*.7:0))/h
  corners.push(new T.Vector3(u-.5,(v-.5)*1.43,0))
 }
 const uv=[]
 function shard(a,b,c){
  const pts=[a,b,c].map(i=>corners[i]),m=new T.Vector3()
  for(const v of pts){m.add(v);uv.push(v.x+.5,v.y/1.43+.5)}
  m.divideScalar(3)
  const n=tri.length
  tri.push({m,pts,axis:new T.Vector3(rand(n)-.5,rand(n+33)-.5,rand(n+76)-.5).normalize(),dir:new T.Vector3(m.x,m.y,rand(n+13)-.5).normalize().multiplyScalar(.32+rand(n+55)*.95)})
  edges.push(...pts[0].toArray(),...pts[1].toArray(),...pts[1].toArray(),...pts[2].toArray(),...pts[2].toArray(),...pts[0].toArray())
 }
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const a=j*(w+1)+i,b=a+w+1
  if((i+j)%2){shard(a,a+1,b);shard(b,a+1,b+1)}
  else{shard(a,a+1,b+1);shard(a,b+1,b)}
 }
 const geo=new T.BufferGeometry(),pos=new T.Float32BufferAttribute(new Float32Array(uv.length/2*3),3)
 geo.setAttribute('position',pos);geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 const face=mesh(panel,geo,rgb(0xffffff,false));face.material.map=map;face.material.depthTest=false;face.renderOrder=4;face.frustumCulled=false
 const wire=new T.BufferGeometry();wire.setAttribute('position',new T.Float32BufferAttribute(edges,3))
 const cracks=new T.LineSegments(wire,new T.LineBasicMaterial({color:0xffe3ac,transparent:true,blending:T.AdditiveBlending,depthWrite:false}))
 cracks.material.depthTest=false;panel.add(cracks);cracks.position.z=.012;cracks.renderOrder=5
 const v=new T.Vector3()
 return {
  run(origin,k,scale){
   const lift=ease(k/.32),t=Math.max(0,(k-.4)/.6),fade=ease((t-.48)/.52)
   root.position.copy(origin)
   root.position.y+=monster?.94:1.16*lift
   root.position.z+=monster?.32:0
   panel.scale.setScalar(scale*(monster?1.43:1+.68*lift))
   panel.rotation.x=monster?-.22:-1.14+.92*lift
   face.material.opacity=(monster?ease(k/.27):1)*(1-fade)
   face.material.color.setRGB(1,1-.48*t,1-.88*t)
   cracks.material.opacity=ease((k-.15)/.23)*(1-ease(t*18))
   emit(ease((k-.28)/.72))
   let ix=0
   tri.forEach(({m,pts,axis,dir},i)=>{
    for(const p of pts){
     v.copy(p).sub(m).applyAxisAngle(axis,t*(3+rand(i)*6)).multiplyScalar(1-fade)
     v.add(m).addScaledVector(dir,t*1.6);v.y-=t*t*.73;v.z+=.52*t
     pos.setXYZ(ix++,v.x,v.y,v.z)
    }
   })
   pos.needsUpdate=true
  },
  dispose(){geo.dispose();wire.dispose();dispose(root)}
 }
}
