import assert from 'node:assert/strict'
import * as T from 'three'
import {flightPath} from '../effects/meteor.js'
import {combat} from '../effects/combat.js'
import {plan70} from '../effects/escort70.js'
const V=(...v)=>new T.Vector3(...v)
function actor(p,code){
 const g=new T.Group(),body=new T.Group()
 body.add(new T.Mesh(new T.BoxGeometry(1,1,1)))
 g.add(body)
 Object.assign(g,{userData:{p,i:0},actor:{code,reach:[0,.5,.5]},height:1,currentSpan:1,dimensions:V(1,1,1),tag:{},pose(){},fade(){},muzzle:()=>g.localToWorld(V(0,.5,.5))})
 return g
}
for(const gap of [-70.4,70.4,-140,140]){
 const loop=flightPath(V(),V(0,0,gap),4,.65,.5)
 assert.ok(loop.pos.y>0)
 const bikes=[0,gap].map((z,i)=>{
  const b=new T.Group();b.position.set(i?2:-2,0,z)
  b.add(new T.Mesh(new T.BoxGeometry(1,2,3)))
  return b
 })
 for(const air of [true,false])for(const cover of [0,1]){
  const o=actor(1,9365703),line={air,ground:!air,row:0,h:1,size:1,goal:V()}
  plan70(new Map([[o,line]]),...bikes,{space:{width:()=>7,shelter:()=>cover},turn:0,xAt:()=>0},{},8,7,.016)
  assert.ok(Math.abs(line.goal.z)<12)
  if(air)assert.ok(Math.abs(line.station+gap)<10)
 }
 for(const p of [0,1])for(const beam of [true,false])for(const direct of [true,false])for(const cross70 of [true,false]){
  const scene=new T.Scene(),run=combat(scene),from=actor(p,beam?44508094:9365703),to=actor(1-p,9365703)
  const d={remote:true,impact:2.1,cross70,exchange:{pair:!direct}}
  const s={strike:d,action:p*10,target:direct?-1:(1-p)*10,seat:0}
  const cards={children:direct?[from]:[from,to]}
  for(let i=0;i<=300;i++){
   const t=i/60
   bikes[1].position.z=gap+2*t
   const before=bikes.map(b=>b.position.clone())
   const home=before[p].clone().add(V(p?3:-3,1,-6))
   from.position.copy(home);from.rotation.set(0,Math.PI,0)
   const dest=before[1-p].clone().add(V(p?-3:3,cross70?5:1,-6))
   to.position.copy(dest)
   s.attackTime=t;d.hit=t>=d.impact
   run(cards,s,...bikes,t)
   assert.deepEqual(bikes.map(b=>b.position),before)
   assert.deepEqual(to.position,dest)
   if(beam||i===0||i===300)assert.ok(from.position.distanceTo(home)<.001,[gap,p,beam,direct,cross70,t,from.position.distanceTo(home)].join())
   if(i>=126&&i<=134){
    assert.ok(Math.abs(d.contact.z-(direct?before[1-p]:dest).z)<1)
    if(!beam&&i===126)assert.ok(from.position.distanceTo(d.contact)<2)
    if(beam&&i===126){
     let reached=false
     scene.traverse(m=>{if(m.visible&&m.scale.z>30&&m.localToWorld(V(0,0,.5)).distanceTo(d.contact)<.001)reached=true})
     assert.ok(reached)
    }
   }
  }
 }
}
console.log('PASS remote escort, moving targets, direct, paired, rays and recovery')
