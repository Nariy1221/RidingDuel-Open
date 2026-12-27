import {encounter} from '../client/encounter.mjs'
import assert from 'node:assert/strict'
import * as T from 'three'
import {sideScan} from '../client/side-scan.js'
import {pressureBus} from '../client/pressure-bus.js'
import {layouts} from '../racing/wii-routes.mjs'
import {sideAudio} from '../client/side-audio.js'
import {resolveTrackSpec} from '../racing/track-physics.mjs'
import {spaceAt,spans,acoustics} from '../client/space-audio.js'

{
 function simulate(dx,dv,hz,seat=1,hit=false){
  let prev={},passes=[]
  for(let i=-hz*2;i<=hz*2;i++){
   const t=3+i/hz
   const e=encounter({x:0,foeX:seat*dx,speed:170-seat*dv/2,enemySpeed:170+seat*dv/2,meters:200,enemyMeters:200+seat*dv*i/hz/3.6,contact:hit&&i>=-1?1:0},t,prev)
   assert([e.motor,e.pan,e.pitch,e.wash].every(Number.isFinite))
   if(e.pass)passes.push(e.pass)
   prev={...e,t}
  }
  assert(passes.length<=1)
  return passes[0]
 }
 for(const hz of [30,60,120])for(const seat of [1,-1]){
  const close=simulate(2,60,hz,seat),wide=simulate(5,60,hz,seat),slow=simulate(2,15,hz,seat)
  assert(close.volume>wide.volume&&close.volume>slow.volume&&close.rate>slow.rate&&close.pan*seat>0)
  for(const pair of [[2,0],[2,5],[9,80]])assert(!simulate(...pair,hz,seat))
  assert(!simulate(2,60,hz,seat,true))
  console.log(hz,seat,close.volume,wide.volume,slow.volume,close.pan)
 }
 const sound=(gap,x,speed=180)=>encounter({speed:180,enemySpeed:speed,foeX:x,enemyMeters:gap},1,{})
 assert(sound(0,2).wash>sound(0,5).wash&&sound(0,5).wash>sound(10,5).wash)
 assert(sound(-4,2,220).pitch>1&&sound(4,2,220).pitch<1)
 assert(sound(-4,2,220).motor>sound(4,2,220).motor)
}

{
 const root=new T.Group(),travel={value:0},mat=new T.ShaderMaterial({uniforms:{travel}})
 function box(x,w,z,d){
  const g=new T.BoxGeometry(w,2.36,d).translate(x,2.4,-z)
  g.setAttribute('tint',g.attributes.normal)
  root.add(new T.Mesh(g,mat))
 }
 const factor=17760/17792
 for(const k of [-1,1]){
  for(let z=1536;z<5888;z+=8)box(k*8.77,.095,z*factor,.12*factor)
  for(let slot=736;slot<2080;slot+=8){
   const z=slot*6-850*1.85
   if(z>=1536*factor&&z<5888*factor)box(k*(slot%16?9.6:10.6),slot%16?.24:.65,z,slot%16?.24:.65)
  }
 }
 const next=sideScan()
 for(const speed of [145,189,220])for(const x of [-6,0,6]){
  let count=0,after=0,peak=0,wall=0
  for(let m=1695;m<4022;m+=speed/3.6*.05){
   travel.value=(m-850)*1.85
   const view={root,x,speed},idx=+(x>=0)
   const b=next(view,3)[idx]
   after+=b.lamp;peak=Math.max(peak,b.lamp);wall=Math.max(wall,b.wall)
   count++
  }
  console.log(speed,x,...[after/count,peak,wall].map(n=>+n.toFixed(4)))
  assert(peak<.12&&after/count<.015&&wall<.17)
 }
 const out={},bus=pressureBus({createWaveShaper:()=>({connect(t){assert.equal(t,out)}})},out)
 assert(Math.max(...bus.curve)<=.1551&&Math.min(...bus.curve)>=-.1551)
 assert.equal(bus.curve[4096+256],.0625)
}

{
 const scan=sideScan()
 const box=(x,w,h,d)=>[{position:{z:0}},new T.Matrix4().makeScale(w,h,d).setPosition(x,h/2,0)]
 const classic=[{parts:[box(-8.6,.25,9,.35),box(8.6,.25,9,.35),box(8,1,1.4,25)]}]
 for(const x of [-6,0,6]){
  const [l,r]=scan({classic,x,speed:180},2)
  console.log('poles',x,l.lamp,r.lamp)
  assert.equal(Math.sign(l.lamp-r.lamp),-Math.sign(x)||0)
  assert.equal(l.wall+r.wall,0)
 }
 const wall=[{parts:[box(-10,1,9,45)]}]
 const [l,r]=scan({classic:wall,x:-5},2)
 assert(l.wall>.4&&!l.lamp&&!r.wall)
 const root=new T.Group(),g=new T.BoxGeometry(.3,8,.3).translate(9,4,-74)
 g.setAttribute('tint',g.attributes.normal)
 root.add(new T.Mesh(g,new T.ShaderMaterial({uniforms:{travel:{value:74}}})))
 assert(scan({root,x:5,speed:180},2)[1].lamp>.4)

 const pier=[{parts:[box(9,.9,6,2.5)]}]
 assert(scan({classic:pier,x:3,speed:180},2)[1].pulse>0)
 for(const hz of [30,60,120])for(const speed of [45,145,200,240])for(const x of [-6,0,6]){
  const gains=[],shots=new Set()
  const param=()=>({value:0,target:0,tau:1,setTargetAtTime(v,t,tau){this.target=v;this.tau=tau},setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}})
  const node=()=>({connect(x){return x},gain:param(),pan:param(),frequency:param(),Q:param(),playbackRate:param(),start(){},stop(){}})
  const ctx={currentTime:0,sampleRate:48000,createBuffer:()=>({getChannelData:()=>new Float32Array(96000)}),createGain(){const n=node();gains.push(n.gain);return n},createStereoPanner:node,createBufferSource:node,createBiquadFilter:node}
  const sound=sideAudio(ctx,node(),shots),curve=[]
  for(let i=0;i<hz*3;i++){
   const t=i/hz,m=t*speed/3.6
   for(const [o] of classic[0].parts)o.position.z=(t-1)*speed/3.6
   ctx.currentTime=t;sound.tick({classic,speed,m,x,track:'test'})
   for(const a of gains)a.value+=(a.target-a.value)*(1-Math.exp(-1/hz/a.tau))
   curve.push([gains[1].value,gains[3].value])
  }
  assert.equal(shots.size,0)
  const peaks=[0,1].map(j=>Math.max(...curve.map(c=>c[j])))
  if(speed<60){assert.equal(peaks[0]+peaks[1],0);continue}
  assert(Math.sign(peaks[1]-peaks[0])===Math.sign(x))
  const side=x>0?1:0,peak=peaks[side]
  assert(curve[Math.floor(.94*hz)][side]>.1*peak&&curve[Math.ceil(1.11*hz)][side]>.1*peak)
  assert(curve.at(-1)[side]<.001)
  if(hz===60)console.log(speed,x,peaks.map(y=>y.toFixed(3)),curve.filter(c=>c[side]>.1*peak).length/hz)
 }
}

{
 const classic=resolveTrackSpec('classic'),gp={id:'wrgp-circuit',route:{length:9600}},pipe={id:'test',route:{length:5858},sprint:{gateMeters:230}}
 layouts.set('test',{clearance:m=>m>=568&&m<741?5:12})

 assert.equal(spans(pipe).length,1)
 assert(!spaceAt(classic,41,39,true).entry)
 assert(!spaceAt(classic,41,0).entry)
 assert(!spaceAt(classic,41,undefined).entry)
 assert.equal(spaceAt(classic,207,205).entry.kind,'arch')
 for(const hz of [30,60,120]){
  for(const [track,length] of [[classic,500],[gp,9600],[pipe,5858]]){
   let prev=0,events=[]
   for(let m=0;m<length;m+=240/3.6/hz){
    const e=spaceAt(track,m,prev);prev=m
    if(e.entry)events.push(e.entry.kind)
   }
   const n=k=>events.filter(x=>x===k).length
   console.log(hz,track.id,n('arch'),n('bridge'),n('tunnel'),n('exit'))
   if(track===classic)assert.equal(n('arch'),8)
   else assert.equal(n('tunnel'),track===gp?2:1)
   assert.equal(n('tunnel'),n('exit'))
   if(track===gp)assert.equal(n('bridge'),9)
  }
 }
 layouts.delete('test')
 let starts=0
 const param=()=>({value:0,setValueAtTime(x){this.value=x},setTargetAtTime(x){this.value=x},exponentialRampToValueAtTime(x){assert(x>0)},linearRampToValueAtTime(x){assert(x>0)}})
 const node=()=>({connect(x){return x},gain:param(),pan:param(),frequency:param(),delayTime:param(),playbackRate:param(),start(){starts++},stop(){}})
 const ctx={sampleRate:48000,currentTime:0,createGain:node,createDelay:node,createBiquadFilter:node,createStereoPanner:node,createBufferSource:node,createBuffer:(c,l)=>({getChannelData:()=>new Float32Array(l)})}
 const fx=acoustics(ctx,node(),node(),new Set())
 for(const v of [45,200]){
  starts=0;fx.clear()
  for(let i=0;i<=800;i++){ctx.currentTime+=3.6/v;fx.update(pipe,i,v,false)}
  assert.equal(starts,v===45?0:3)
 }
}

{
 const track={id:'wrgp-anime',route:{length:5698.878}}
 const scan=sideScan()
 const sample=m=>scan({track,m,x:-6,speed:180},2)
 const [left,right]=sample(500)
 assert(left.lamp>.8&&right.lamp<.1)
 assert(sample(547).every(s=>s.lamp===0))
 assert(spaceAt(track,110,108).room>0)
 assert.equal(spaceAt(track,546,544).entry.kind,'arch')
 assert.equal(spaceAt(track,track.route.length+546,track.route.length+544).entry.kind,'arch')
 assert.equal(spaceAt(track,546,420).entry,null)
}
