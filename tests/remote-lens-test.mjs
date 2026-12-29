import assert from 'node:assert/strict'
import {Group,PerspectiveCamera,Vector3,Matrix4} from 'three'
import {remoteLens} from '../racing/remote-lens.js'

let hits=0,worst=0
for(const hz of [30,60,120])for(const gap of [-150,-70.4,70.4,150])for(const incoming of [false,true])for(const direct of [true,false]){
 const camera=new PerspectiveCamera(58,16/9,.1,640),lens=remoteLens()
 const dt=1/hz,me=new Group(),foe=new Group(),cards=new Group()
 const curve=z=>6*Math.sin(z/22),height=z=>3*Math.sin(z/38)
 const road={enabled:true,surface:z=>new Matrix4().makeTranslation(curve(z),height(z),z),heightAt:()=>6.5}
 me.position.x=-2
 foe.position.set(curve(gap)+2,height(gap),gap)
 const dest=incoming?me:foe,body=new Group()
 body.userData={p:incoming?0:1,i:0};body.position.copy(dest.position).add(new Vector3(3,2,-8))
 body.height=4;body.span=9;body.add(new Group());cards.add(body)
 const s={motion:{gap},action:-1,focusDuel:true,cast:{p:1}}
 function draw(){
  camera.position.set(-1,4,10);camera.lookAt(0,1,0);camera.fov=58
  lens.update(camera,s,me,foe,cards,dt,road,curve)
  camera.updateMatrixWorld()
  assert.equal(foe.position.z,gap)
  assert.ok(camera.position.toArray().every(Number.isFinite))
 }
 draw()
 assert.equal(camera.position.z,10)
 if(!incoming&&!direct){
  s.remoteTargeting=true
  for(let i=0;i<hz;i++)draw()
  assert.ok(Math.abs(camera.position.z-gap)<25)
 }
 Object.assign(s,{cast:null,remoteTargeting:false,action:incoming?10:0,target:direct?-1:incoming?0:10,strike:{impact:1.2}})
 for(let i=0;i<=hz*3;i++){
  s.attackTime=i/hz
  if(i>hz*1.6)s.action=-1
  draw()
  if(i===hz*1.2){
   const v=(direct?dest.position.clone().add(new Vector3(0,1.3,0)):body.position.clone().add(new Vector3(0,2,0))).project(camera)
   worst=Math.max(worst,Math.abs(v.x),Math.abs(v.y))
   assert.ok(v.z<1&&v.z>-1&&worst<.8)
   hits++
  }
 }
 assert.equal(camera.position.z,10)
}
console.log({hits,worst})
