import assert from 'node:assert/strict'
import {Group,Mesh,BoxGeometry,PerspectiveCamera,Vector3,Matrix4} from 'three'
import {entryCamera} from '../effects/entry-camera.js'
import {remoteLens} from '../racing/remote-lens.js'

const curve=z=>6*Math.sin(z/22),height=z=>3*Math.sin(z/38)
const road={enabled:true,surface:z=>new Matrix4().makeTranslation(curve(z),height(z),z),
 heightAt:()=>6.5,widthAt:()=>8}
const profiles=[
 {kind:'beam',impact:2.1,release:1.95,h:7},
 {kind:'melee',impact:2.1,release:1.955,h:3},
 {kind:'beam',impact:2.49,release:2.38,h:12},
 {impact:1.2,h:4}
]
let launches=0,arrivals=0,minSize=Infinity,worst=0

function scene(hz,gap,native=true){
 const cam=new PerspectiveCamera(58,16/9,.1,640),lens=remoteLens()
 const me=new Group(),foe=new Group(),cards=new Group()
 const s={motion:{gap},trackMeters:420,action:-1,focusDuel:true,attackTime:0}
 me.position.x=-2
 foe.position.set(curve(gap)+2,native?height(gap):0,gap)
 function add(p,i,x,h){
  const o=new Group(),body=new Mesh(new BoxGeometry(1,1,1))
  body.bodyCore=true
  body.position.y=h/2
  o.userData={p,i};o.height=h;o.span=h*1.5
  o.position.copy(p?foe.position:me.position).add(new Vector3(x,1,-8))
  o.add(body);cards.add(o)
  return o
 }
 const local=add(0,0,3,4)
 const sources=profiles.map(({h},i)=>add(1,i,i%2?3:-4,h))
 const objects=[me,foe,local,...sources]
 function draw(){
  cam.position.set(-1,4,10);cam.lookAt(0,1,0);cam.fov=58
  cam.updateProjectionMatrix();cam.updateMatrixWorld()
  const eye=cam.position.clone(),pose=cam.quaternion.clone()
  const before=objects.map(o=>o.position.clone())
  const time=s.attackTime
  lens.update(cam,s,me,foe,cards,1/hz,native?road:null,curve)
  cam.updateMatrixWorld()
  assert.equal(s.attackTime,time)
  assert.equal(s.motion.gap,gap)
  objects.forEach((o,i)=>assert.ok(before[i].equals(o.position),'camera moved a rider or monster'))
  assert.ok([...cam.matrixWorld.elements,...cam.projectionMatrix.elements].every(Number.isFinite))
  const chase=cam.position.equals(eye)&&pose.equals(cam.quaternion)&&cam.fov===58
  return {chase,shot:!!cam.userData.incomingShot}
 }
 function center(o){
  return o.children[0].getWorldPosition(new Vector3())
 }
 function launch(o,anchor=center(o)){
  const v=anchor.applyMatrix4(cam.matrixWorldInverse)
  const size=o.height*cam.projectionMatrix.elements[5]/(-2*v.z)
  v.applyMatrix4(cam.projectionMatrix)
  assert.ok(v.z>-1&&v.z<1&&Math.abs(v.x)<.85&&Math.abs(v.y)<.8,
   'attacker out of frame at '+s.attackTime+' gap '+gap)
  assert.ok(size>=.14,'attacker too small '+size)
  minSize=Math.min(minSize,size)
  launches++
 }
 function hit(dest,direct){
  const v=(direct?dest.position.clone().add(new Vector3(0,1.3,0)):center(dest)).project(cam)
  worst=Math.max(worst,Math.abs(v.x),Math.abs(v.y))
  assert.ok(v.z<1&&v.z>-1&&worst<.8,'impact outside safe frame')
  arrivals++
 }
 function start(i,direct){
  const {kind,impact,release}=profiles[i]
  s.action=10+i;s.target=direct?-1:0;s.attackTime=0
  s.strike={impact,remote:Math.abs(gap)>18,shotCue:kind?{kind,release}:undefined}
 }
 function idle(){
  s.action=-1;s.strike=null
  assert.deepEqual(draw(),{chase:true,shot:false},'stale incoming view')
 }
 return {s,cam,me,foe,local,sources,draw,launch,hit,start,idle,lens}
}

for(const hz of [30,60,120])for(const gap of [-150,-110,-70.4,70.4,110,150])for(const direct of [true,false]){
 const a=scene(hz,gap,hz!==60)
 a.idle()
 for(const [i,{impact,release}] of profiles.entries()){
  a.start(i,direct)
  const source=a.sources[i]
  let cut=false,last
  // Include the exact release and contact even when they fall between ticks.
  const samples=new Set([impact,release??impact*.6])
  for(let f=0;f<=Math.ceil((impact+.3)*hz);f++)samples.add(f/hz)
  for(const t of [...samples].sort((x,y)=>x-y)){
   a.s.attackTime=t
   a.s.strike.hit=t>=impact
   source.children[0].position.x=.25*Math.sin(t*6)
   const {chase,shot}=a.draw()
   const eye=a.cam.position
   // Only an editorial cut may move between the two stations.
   assert.ok(chase||Math.abs(eye.z-source.position.z)<30,'camera flies through gap at '+t)
   if(t<=(release??impact*.6)){
    a.launch(source)
    assert.ok(shot,'missing shot flag during launch')
   }
   if(shot){
    assert.ok(!cut&&t<impact,'late or repeated cut to attacker')
    if(last)assert.ok(eye.distanceTo(last)<2,'unstable launch camera')
    last=eye.clone()
   }else{
    assert.ok(chase,'defender chase was displaced')
    cut=true
   }
   if(t===impact)a.hit(direct?a.me:a.local,direct)
  }
  assert.ok(last&&cut,'missing launch or arrival')
 }
 a.idle()
 // Preserve outbound target selection, attack and handoff.
 const b=scene(hz,gap)
 if(!direct){
  b.s.remoteTargeting=true
  for(let f=0;f<hz;f++)assert.ok(!b.draw().shot)
  assert.ok(Math.abs(b.cam.position.z-gap)<25)
 }
 Object.assign(b.s,{remoteTargeting:false,action:0,target:direct?-1:10,strike:{impact:1.2}})
 for(let f=0;f<=hz*3;f++){
  b.s.attackTime=f/hz
  if(f>hz*1.6)b.s.action=-1
  assert.ok(!b.draw().shot)
  if(f===hz*1.2)b.hit(direct?b.foe:b.sources[0],direct)
 }
 b.idle()
}

for(const gap of [-2,2]){
 const a=scene(60,gap)
 a.start(3,false)
 for(let f=0;f<90;f++){
  a.s.attackTime=f/60
  assert.deepEqual(a.draw(),{chase:true,shot:false},'nearby visible attack displaced chase')
 }
}
// A rushing melee actor leaves the launch station. Show the punch in the
// defender frame without following the crossing or cutting back on recovery.
for(const gap of [-110,110]){
 const b=scene(60,gap)
 b.start(1,true)
 const actor=b.sources[1],home=actor.position.clone()
 const contact=new Vector3(0,0,-3)
 let returned=false
 for(let f=0;f<=150;f++){
  const t=b.s.attackTime=f/60
  const advance=Math.min(1,Math.max(0,(t-.4)/1.3),Math.max(0,(2.5-t)/.3))
  actor.position.lerpVectors(home,contact,advance)
  const {shot,chase}=b.draw()
  if(t<.4){
   assert.ok(shot)
   b.launch(actor)
  }
  if(shot){
   assert.ok(!returned&&Math.abs(b.cam.position.z-home.z)<30,'pursuit pulled chase camera')
  }else{
   assert.ok(chase)
   returned=true
  }
  if(t>=1.9&&t<=2.1){
   assert.ok(chase)
   b.launch(actor)
  }
  if(f===126)b.hit(b.me,true)
 }
 b.idle()
}

// A replacement skeleton can be visible while the stock mesh is hidden.
const rig=scene(60,110)
const replacement=rig.sources[2],chest=new Group()
replacement.children[0].visible=false
chest.name='Chest';chest.position.y=replacement.height/2
replacement.add(chest)
const palms=[-1,1].map(side=>replacement.position.clone().add(new Vector3(side*10,9,-3)))
replacement.nova={meshes:[{skeleton:{bones:[chest]}}],labPalms:()=>palms}
// The final renderer callback must not move the locked launch framing.
const stage=new Group(),finishCamera=entryCamera(stage)
rig.s.novaView=true
rig.start(2,true)
for(const t of [0,.6,1.8,profiles[2].release]){
 rig.s.attackTime=t
 assert.ok(rig.draw().shot,'replacement torso missing')
 finishCamera([],rig.s,1/60)
 const before=rig.cam.matrixWorld.clone(),fov=rig.cam.fov
 stage.onBeforeRender(null,stage,rig.cam)
 assert.ok(rig.cam.matrixWorld.equals(before),'late camera adjustment overwrote launch')
 assert.equal(rig.cam.fov,fov)
 for(const palm of palms){
  const v=palm.clone().project(rig.cam)
  assert.ok(Math.abs(v.x)<.9&&Math.abs(v.y)<.8&&Math.abs(v.z)<1,'hand outside launch frame')
 }
 rig.launch(replacement,chest.getWorldPosition(new Vector3()))
}
rig.s.attackTime=profiles[2].impact
assert.deepEqual(rig.draw(),{chase:true,shot:false})
rig.hit(rig.me,true)
finishCamera([],rig.s,1/60)
const chaseDepth=rig.cam.position.z
stage.onBeforeRender(null,stage,rig.cam)
assert.ok(rig.cam.position.z>chaseDepth,'normal framing did not resume')
rig.idle()

const a=scene(60,110)
a.start(0,false)
assert.ok(a.draw().shot)
a.idle()
a.start(1,true)
assert.ok(a.draw().shot)
a.launch(a.sources[1])
a.sources[1].visible=false
assert.deepEqual(a.draw(),{chase:true,shot:false})
a.sources[1].visible=true
assert.equal(a.draw().shot,false,'interrupted shot resumed unexpectedly')
a.start(1,true)
assert.ok(a.draw().shot)
// A newly accepted attack may replace another without an idle frame.
a.start(2,false)
assert.ok(a.draw().shot)
a.launch(a.sources[2])
a.s.strike.hit=true
assert.deepEqual(a.draw(),{chase:true,shot:false})
a.start(0,false)
assert.ok(a.draw().shot)
a.lens.reset()
a.s.attackTime=.25
assert.deepEqual(a.draw(),{chase:true,shot:false},'interrupted strike reopened after reset')
a.start(0,true)
a.s.attackTime=1.8
assert.deepEqual(a.draw(),{chase:true,shot:false},'late resumption inserted an opening shot')
a.start(1,true)
const cue=a.s.strike.shotCue
delete a.s.strike.shotCue
assert.ok(a.draw().shot)
a.s.strike.shotCue=cue
a.s.attackTime=cue.release
assert.ok(a.draw().shot,'late cue ignored')
a.launch(a.sources[1])
a.s.action=-1
assert.deepEqual(a.draw(),{chase:true,shot:false},'stale strike after action cancellation')
a.idle()
console.log('PASS remote attacks',{launches,arrivals,minSize,worst})
