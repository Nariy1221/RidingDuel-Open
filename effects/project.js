import {printMap} from './print-map.js'
import * as T from 'three'

const sat=x=>Math.max(0,Math.min(x,1))
export const ease=x=>sat(x)**2*(3-2*sat(x))
const unitQuad=new T.PlaneGeometry()
const maps={}
function tile(k){
 if(!maps[k]){
  const c=document.createElement('canvas');c.width=c.height=256
  const g=c.getContext('2d');g.translate(128,128)
  g.strokeStyle='#fff';g.shadowColor='#fff';g.shadowBlur=7
  if(k==='column'||k==='flare'){
   const grad=g.createRadialGradient(0,0,1,0,0,126)
   grad.addColorStop(0,'white');grad.addColorStop(1,'transparent')
   g.fillStyle=grad;g.fillRect(-128,-128,256,256)
  }else{
   for(const r of [86,96,114]){g.lineWidth=r===96?5:2;g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.stroke()}
   for(let i=0;i<48;i++){g.rotate(Math.PI/24);g.strokeRect(0,101,2,i%4?4:11)}
  }
  maps[k]=new T.CanvasTexture(c);maps[k].colorSpace=T.SRGBColorSpace
 }
 return maps[k]
}
export function projection(scene,draw,id,back,sync,def,broken=false,monster=false,texture=null){
 const obj=new T.Group();scene.add(obj)
 const tint=broken?0xff8245:def?0x459aff:sync?0x88ffdf:back?0xd28bff:id>=7?0x55ffba:0xffd573
 function plane(map,add=true){
  const mat=new T.MeshBasicMaterial({map,color:add?tint:0xffffff,transparent:true,depthWrite:false,side:T.DoubleSide,blending:add?T.AdditiveBlending:T.NormalBlending})
  const m=new T.Mesh(unitQuad,mat);obj.add(m);return m
 }
 const summon=!broken&&monster
 const seal=plane(tile(broken?'break':sync?'seal':'normal'))
 const ring=plane(tile('seal')),shine=plane(tile('flare'))
 const bars=Array.from({length:sync?18:10},()=>plane(tile('column')))
 let card
 if(!broken){
  const face=back?-1:id
  const map=texture?texture(face,draw):printMap(draw(face))
  if(texture)obj.cardMap=map
  card=plane(map,false);card.renderOrder=2
 }
 obj.finish=(air,p)=>{
  if(air>=1)card.visible=false
  if(p)card.scale.multiplyScalar(1.23)
 }
 let disposed=false
 obj.dispose=()=>{
  if(disposed)return
  disposed=true
  if(card&&!texture)card.material.map.dispose()
  for(const m of obj.children)m.material.dispose()
  scene.remove(obj)
 }
 obj.run=(pos,u,origin,air)=>{
  obj.position.copy(pos)
  const burst=ease(u*5)*(1-ease((u-.56)/.44)),r=broken?1.6:sync?2.1:id>=7?1:1.5
  if(!summon){
  seal.rotation.set(-1.34,0,2*u);seal.scale.setScalar(r*2*ease(u*4));seal.material.opacity=burst
  ring.rotation.set(-1.34,0,-2*u);ring.scale.setScalar(r*(1.4+u));ring.position.y=sync?2.4*u:.04
  ring.material.opacity=burst*(sync?.92:.47)
  bars.forEach((m,i)=>{
   const a=i*2.4+u,d=r*(.22+.065*(i%9)),h=(1.1+i%4*.53)*burst
   m.position.set(Math.sin(a)*d,h*.42+u*.5,Math.cos(a)*d)
   m.scale.set(.095,h,1);m.material.opacity=burst*.87
  })
  const f=Math.sin(Math.PI*sat(u*2.2))
  shine.position.y=.38;shine.scale.set(5*f,2*f,1);shine.material.opacity=f
  }else{seal.visible=ring.visible=shine.visible=false;for(const m of bars)m.visible=false}
  if(!card)return
  const k=1-(1-air)**2
  card.position.copy(origin).sub(pos).multiplyScalar(1-k)
  card.position.y+=Math.sin(Math.PI*air)*.86+(back?0:.58*(1-ease(u*3)))
  card.scale.set(1,1.43,1).multiplyScalar((.15+.85*k)*(1+Math.max(0,u)*.25))
  card.rotation.set(-.27-(back?.87*air:1.08*ease(u*3)),0,.55*(1-air))
  if(back){bars.forEach(m=>m.visible=false);shine.scale.multiplyScalar(.54);ring.visible=false;seal.material.opacity*=.65}
  card.material.opacity=air<=0?0:back?1:1-ease(u*(summon?9:3))
 }
 return obj
}

export function preloadProjection(){return ['break','normal','seal','flare','column'].map(tile)}
