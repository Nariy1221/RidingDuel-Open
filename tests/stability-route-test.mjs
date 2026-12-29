import assert from 'node:assert/strict'
import {BoxGeometry,BufferGeometry,Float32BufferAttribute,Group,Mesh,PerspectiveCamera,Vector3} from 'three'
import {surveyRoad} from '../effects/road-cover.js'
import {roadSpace} from '../effects/road-space.js'
import {fitEscort} from '../effects/cruise-body.js'
import {projectBody} from '../effects/body-anchor.js'
import {arrangeDials} from '../client/dial-layout.js'

// Exercise the visible result from a sampled tunnel through to HUD coordinates.
// The camera follows a grade. Local skeletal motion must survive roof fitting.
const roof=new Mesh(new BoxGeometry(20,1,180))
roof.position.set(0,11,400)
const camera=new PerspectiveCamera(50,16/9,.1,200)
const blocks=[{left:400,right:1200,top:690,bottom:900}]
for(const dir of [1,-1]){
 const path={length:1000,unit:1,at:m=>({x:0,y:0,z:dir>0?m:1000-m})}
 const cover=surveyRoad(path,roof,(_,x,z)=>[x,z])
 const road={course:{coverAt:cover,escortRoof:cover.drop}}
 // Six symmetric torso points surrounded by four distant wing tips.
 const shape=new BufferGeometry()
 shape.setAttribute('position',new Float32BufferAttribute([
  -1,0,0, 1,0,0, 0,1,0, 0,-1,0, 0,0,1, 0,0,-1,
  -5,1,0, 5,1,0, -5,-1,0, 5,-1,0
 ],3))
 const cards=new Group(),root=new Group(),body=new Mesh(shape)
 const slot={p:dir>0?0:1,i:2},item={...slot}
 root.userData=slot
 root.actor={}
 root.roadAnchor=new Vector3()
 root.perform983={} // native motion, no additional cruise damping
 cards.add(root);root.add(body)
 const line={big:true,station:24,column:{lift:2.55},h:12,size:1}
 const middle=dir>0?400:600
 let previous,peak=0,travel=0,peakStep=0
 for(let step=-300;step<=300;step++){
  const grade=step*.04*dir
  const space=roadSpace(road,{trackMeters:middle+step-line.station})
  camera.position.set(0,grade+9,0);camera.updateMatrixWorld()
  root.position.set(0,grade+line.column.lift,-line.station)
  root.roadAnchor.copy(root.position)
  const motion=Math.sin(step*.12)*.12
  body.position.y=9+motion
  // A pose starts and ends inside the tunnel without taking over position.
  const posing=step>=-45&&step<35
  fitEscort(root,line,space,144,1/40,false,posing)
  const drop=grade+line.column.lift-root.position.y
  assert.ok(Math.abs(root.roadAnchor.y-root.position.y)<1e-6,'road anchor lost altitude correction')
  if(Math.abs(step)===300)assert.ok(Math.abs(drop)<1e-6,'stale correction outside tunnel')
  if(Math.abs(step)<=80)assert.ok(drop>2,'tall torso must lower before the roof')
  peak=Math.max(peak,drop)
  const at=projectBody(cards,camera,slot)
  assert.ok(at,'lost visible body')
  // Independent perspective calculation, including the animated torso offset.
  const expected=450-(line.column.lift+motion-drop)*450/(line.station*Math.tan(Math.PI*50/360))
  assert.ok(Math.abs(at.y-expected)<.01,'dial anchor detached from torso')
  const layout=arrangeDials([item],[{...slot,...at}],blocks)
  assert.equal(layout.length,1,'unobstructed dial disappeared')
  const pos=layout[0]
  assert.equal(pos.item,item)
  assert.ok(pos.y+pos.size/2<=blocks[0].top,'dial overlaps hand')
  if(previous){
   assert.ok(Math.abs(drop-previous.drop)<.12,'roof transition jumped')
   const jump=Math.hypot(pos.x-previous.x,pos.y-previous.y)
   assert.ok(jump<10,'dial jumped during continuous travel')
   peakStep=Math.max(peakStep,jump)
   travel+=Math.abs(at.y-previous.anchorY)
  }
  previous={anchorY:at.y,x:pos.x,y:pos.y,drop}
  Object.assign(item,{dir:pos.dir,scale:pos.scale,size:pos.size,last:{x:pos.x,y:pos.y}})
 }
 assert.ok(peak>2&&travel>150,'fixture must exercise visible motion')
 root.visible=false
 assert.equal(projectBody(cards,camera,slot),null)
 assert.equal(arrangeDials([item],[],blocks).length,0,'stale dial after departure')
 console.log('PASS tunnel to HUD', {dir,peak,peakStep,travel})
}
