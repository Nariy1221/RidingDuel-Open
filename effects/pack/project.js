import {stock864} from '../../racing/card-light.js'
import {active858} from '../../racing/art-style.js'
import {printMap} from '../print-map.js'
import * as T from 'three'
import tiles from './tiles.json'
const sat=x=>Math.max(0,Math.min(x,1))
export const ease=x=>sat(x)**2*(3-2*sat(x))
const unitQuad=new T.PlaneGeometry()
const maps={}
function tile(k){
 if(!maps[k]){
  maps[k]=new T.TextureLoader().load(tiles[k]);maps[k].colorSpace=T.SRGBColorSpace
 }
 return maps[k]
}
export function preloadProjection(){
 return ['normal','seal','flare','column','break'].map(tile)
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
 let card,frame
 if(!broken){
  const face=back?-1:id
  const map=texture?texture(face,draw):printMap(draw(face))
  if(texture)obj.cardMap=map
  card=plane(map,false);stock864(card.material);card.renderOrder=2;frame=plane(null,false);frame.renderOrder=1;frame.material.color.setHex(tint)
 }
 obj.finish=(air,p)=>{
  if(air>=1)card.visible=frame.visible=false
  if(p){card.scale.multiplyScalar(1.23);frame.scale.multiplyScalar(1.23)}
 }
 obj.dispose=()=>{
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
  if(active858()){shine.material.opacity*=.56;seal.material.opacity*=.76;for(const m of bars)m.material.opacity*=.67}
  if(!card)return
  const k=1-(1-air)**2
  card.position.copy(origin).sub(pos).multiplyScalar(1-k)
  card.position.y+=Math.sin(Math.PI*air)*.86+(back?0:.58*(1-ease(u*3)))
  card.scale.set(1,1.43,1).multiplyScalar((.15+.85*k)*(1+Math.max(0,u)*.25))
  card.rotation.set(-.27-(back?.87*air:1.08*ease(u*3)),0,.55*(1-air))
  if(back){bars.forEach(m=>m.visible=false);shine.scale.multiplyScalar(.54);ring.visible=false;seal.material.opacity*=.65}
  card.material.opacity=air<=0?0:back?1:1-ease(u*(summon?9:3))
  frame.visible=active858();frame.position.copy(card.position);frame.rotation.copy(card.rotation)
  frame.scale.copy(card.scale).multiplyScalar(1.045);frame.material.opacity=.66*card.material.opacity
 }
 return obj
}
