import * as T from 'three'
import {sampleRoute} from './route.mjs'

// The road advances in camera Z, so a six-metre segment must cover its
// diagonal as well as the gap between the outside corners of two bends.
export function alignSection(s,z,curve){
 const dx=curve(z-3)-curve(z+3)
 s.position.set(curve(z),0,z)
 s.rotation.y=-Math.atan2(dx,6)
 s.scale.z=(Math.hypot(dx,6)+.24)/6
}

export function classicView(scene){
 // Both layers follow the same closed route. No screen-relative scroll or
 // lap reset. Keep the foreground clear around the start arch and sun.
 const skyline=new T.Group()
 scene.add(skyline)
 let seed=345
 const rand=()=> (seed=seed*16807%2147483647)/2147483647
 const layers=[360,265].map((depth,i)=>{
  const row=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial({fog:false}),69)
  const matrix=new T.Matrix4(),color=new T.Color()
  for(let j=0;j<row.count;j++){
   const top=depth*(.001+.052*rand()+.026*(1-i))
   matrix.makeScale(18+rand()*9,top+110,7).setPosition((j-34)*17,(top-110)*.5,-depth)
   row.setMatrixAt(j,matrix)
   row.setColorAt(j,color.setHex(i?0xce8793:0xf19e91).multiplyScalar(.88+rand()*.12))
  }
  skyline.add(row)
  return row
 })
 const surface=document.createElement('canvas')
 surface.width=128;surface.height=256
 const ctx=surface.getContext('2d')
 const spot=(x,z,w,h,a)=>{
  ctx.save();ctx.translate(x,z);ctx.scale(w,h)
  const gradient=ctx.createRadialGradient(0,0,0,0,0,1)
  gradient.addColorStop(0,'rgba(4,5,20,'+a+')')
  gradient.addColorStop(1,'rgba(4,5,20,0)')
  ctx.fillStyle=gradient;ctx.fillRect(-1,-1,2,2);ctx.restore()
 }
 spot(68,135,61,119,.71)
 spot(64,128,39,112,.78)
 for(const z of [78,178])spot(64,z,13,29,.94)
 const material=new T.MeshBasicMaterial({map:new T.CanvasTexture(surface),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1})
 const plane=new T.PlaneGeometry(3,4.8)
 const up=new T.Vector3(),yaw=new T.Quaternion(),axis=new T.Vector3(0,1,0)
 return {
  enable(on,bikes,geo,mat){
   skyline.visible=on
   for(const b of bikes){
    b.shadow.geometry=on?plane:geo
    b.shadow.material=on?material:mat
    b.shadow.position.set(0,on ? .044 : .052,0)
    b.shadow.scale.set(on?1:.73,on?1:2.3,1)
   }
  },
  follow(route,dist){
   const p=sampleRoute(route,dist)
   for(let i=0;i<2;i++)layers[i].position.x=(.5-p.mapX)*(i?112:49)
  },
  contact(b,flat){
   const shadow=b.shadow
   const lift=Math.max(0,b.position.y)
   shadow.position.copy(up.set(0,.044-lift,0)).applyQuaternion(shadow.quaternion.copy(b.quaternion).invert())
   shadow.quaternion.multiply(yaw.setFromAxisAngle(axis,b.rotation.y)).multiply(flat)
   shadow.scale.set(1+.18*Math.abs(b.rotation.z),1-lift*.45,1)
  }
 }
}
