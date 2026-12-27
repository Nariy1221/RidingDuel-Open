import * as T from 'three'
import assert from 'node:assert/strict'
import {speedInk} from '../effects/speed988.js'
import {speedBuild} from '../server/speed988.mjs'
import {readFileSync} from 'node:fs'
for(const file of [new URL('../racing/road.js',import.meta.url)]){
 const s=readFileSync(file,'utf8'),v=speedBuild(s)
 assert(!v.includes('windCount')&&v.includes('paintStrike(wind')&&v.includes('damageOverlay(wind')&&v.includes('otherLines(0,dt,cam)'))
 assert.deepEqual(v.match(/cam\.[^;\n]*/g),s.match(/cam\.[^;\n]*/g))
}
const cam=new T.PerspectiveCamera(),scene=new T.Scene(),bikes=[new T.Group(),new T.Group()]
const fx=bikes.map((b,i)=>speedInk(scene,b,i))
for(const hz of [30,60,120])for(const v of [0,100,145,190,230]){
 const counts=[]
 for(let i=0;i<2;i++){
  const m=scene.children[i],geo=m.geometry
  fx[i](0,.01,cam)
  let last=[],samples=0
  for(let frame=0;frame<hz;frame++){
   cam.position.set(2,4,frame<hz/2?9:-2)
   fx[i](i?230:v,1/hz,cam)
   if(!i&&!v){assert(!m.visible);continue}
   assert(m.visible)
   assert(geo.attributes.color.array.every((x,n)=>n%4!==3||x<=.461));const p=geo.attributes.position,n=geo.drawRange.count/48
   assert(n<=36&&n>0&&n%2===0)
   for(let j=0;j<n;j++){
    const x=p.getX(18*j),z=p.getZ(18*j)
    assert((j<n/2?-x:x)>.19&&p.getZ(18*j+3)>z)
    if(last[j]&&Math.abs(z-last[j].z)<2){assert(z>last[j].z);samples++}
    for(let h=0;h<18;h++)assert(Math.abs(p.getX(18*j+h))<1.71);last[j]={x,z}
   }
   assert(p.array.every(Number.isFinite)&&geo.attributes.color.array.every(Number.isFinite))
  }
  if(i||v)assert(samples>hz*5)
  counts.push(m.visible?geo.drawRange.count/48:0)
 }
 console.log(hz,v,counts)
}
import {inkRush} from '../effects/ink985.js'
{
const scene=new T.Scene(), bikes=[new T.Group(),new T.Group()]
const fx=bikes.map((b,i)=>inkRush(scene,b,i))
for(const hz of [30,60,120]){
 const step=(i,v,g=false,br=false)=>{
  fx[i](v,1/hz,g,br,189)
  const m=scene.children[i],geo=m.geometry
  if(!m.visible)return false
  assert(geo.drawRange.count<=geo.index.count)
  assert(geo.attributes.position.array.every(Number.isFinite))
  assert(geo.attributes.color.array.every(Number.isFinite))
  return geo.drawRange.count>1728
 }
 for(let i=0;i<hz*2;i++){step(0,145);step(1,145)}
 let n=0,b=0
 for(let i=0;i<hz*2;i++){
  if(step(0,145,true))n++
  if(step(1,145))b++
 }
 assert(n>hz*.3&&n<hz*.5&&b===0)
 for(let i=0;i<hz;i++)if(step(1,145+40*i/hz))b++
 assert.equal(b,0)
 for(let i=0;i<hz;i++)assert(!step(0,145-40*i/hz,false,true))
 step(0,0);step(1,0)
 assert(scene.children.every(m=>!m.visible))
 console.log(hz,n,b)
}

}

import {wakeMotion} from '../effects/wake999.js'
for(const hz of [30,60,120]){
 const dt=1/hz, a=wakeMotion(),b=wakeMotion()
 const run=(sec,fn)=>{for(let i=0;i<Math.round(hz*sec);i++)fn((i+1)*dt)}
 run(.5,t=>{a.update(-6*t,180,dt,false);b.update(6*t,180,dt,false)})
 assert(a.drift(4)>.79&&b.drift(4)<-.79&&a.drift(0)<.2)
 const left=a.drift(4)
 let split=false;run(.2,t=>{a.update(-3+6*t,180,dt,false);if(a.drift(.5)<-.04&&a.drift(4)>.2)split=true})
 assert(split&&a.drift(.5)<0&&a.drift(4)<-.45)
 run(.4,t=>{a.update(-1.8,180,dt,false);b.update(3,180,dt,true)})
 assert(Math.abs(a.drift(4))<.01&&Math.abs(b.drift(4))<.01&&b.brake===0)
 const testScene=new T.Scene()
 const lines=[a,b].map(w=>speedInk(testScene,bikes[0],0,w))
 run(.4,t=>{
  const v=180-55*t
  a.update(0,v,dt,true);b.update(0,v,dt,false)
  lines.forEach(f=>f(v,dt,cam))
 })
 const sample=testScene.children.map(m=>{
  const {position:p,color:c}=m.geometry.attributes
  let length=0,alpha=0
  for(let i=0;i<m.geometry.drawRange.count/48;i++){
   length+=p.getZ(i*18+16)-p.getZ(i*18);alpha+=c.getW(i*18)
  }
  return {length,alpha}
 })
 assert(sample[0].length<sample[1].length*.8&&sample[0].alpha<sample[1].alpha*.8)
 console.log(hz,left,sample)
 a.reset();assert(a.brake===0&&a.drift(4)===0)
}


import {advance} from '../racing/pace.mjs'
import {raceStep} from '../racing/race.mjs'
import {inkTarget} from '../racing/ink-target.mjs'
for(const cpu of [0,1]){
 const flow=wakeMotion(),s=new T.Scene(),draw=inkRush(s,new T.Group(),cpu,flow)
 const frame=(v,g,b,t)=>{draw(v,1/60,g,b,t);return flow.kick}
 for(let i=0;i<60;i++)assert.equal(frame(145-i,false,true,0),0)
 for(let i=0;i<60;i++)assert.equal(frame(85+i,false,false,0),0)
 for(const [v,t] of [[145,189],[180,189],[238,240],[240,240]]){
  const strength=frame(v,true,false,t)
  assert.equal(strength,Math.min(1,(t-v)/44))
  for(let j=0;j<70;j++)frame(v,true,false,t)
  assert.equal(frame(v-30,true,false,t),0)
  frame(v,false,false,0)
  console.log(cpu,v,t,strength)
 }
 const bikes=[-2,2].map(x=>({speed:145,x,meters:0,sp:0,tow:0,loss:0,impulses:[]}))
 const keys=[{},{}];keys[cpu]={manual:true,gas:true}
 advance(bikes,keys,.005)
 assert.equal(inkTarget.get(bikes[cpu]),189-(cpu?1:-1)*Math.cos(-230/126)*4.5);assert.equal(inkTarget.get(bikes[1-cpu]),0)
 raceStep(bikes[cpu],.01,true,false,0)
 assert.equal(inkTarget.get(bikes[cpu]),221)
}
