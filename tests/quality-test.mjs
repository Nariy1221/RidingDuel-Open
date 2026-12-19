import assert from 'node:assert/strict'
import {adapt} from '../racing/quality.js'
const storage=new Map()
const options=['auto','low','medium','high','fullhd','ultra','max'].map(value=>({value}))
const select={options,blur(){}}
Object.assign(globalThis,{
 innerWidth:1600,innerHeight:900,devicePixelRatio:1,
 location:{href:'http://localhost/play?seat=0&solo'},
 history:{replaceState(){}},
 localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},
 window:{addEventListener(){}},document:{hidden:false,getElementById:()=>select}
})
const gl={MAX_RENDERBUFFER_SIZE:1,getParameter:p=>p===1?8192:[8192,8192]}
let size
const renderer={domElement:{style:{},dataset:{}},getContext:()=>gl,setSize:w=>size=w}
let frame=adapt(renderer,false)
function run(fps,seconds){for(let i=0;i<fps*seconds;i++)frame(1/fps)}
assert.equal(size,960)
for(let i=0;i<2400;i++)frame(1/120,true)
assert.equal(size,960)
run(200,30)
assert.equal(size,1600)
run(30,1)
assert.equal(size,1600)
run(24,20)
assert.equal(size,640)
run(60,48)
assert.equal(size,1600)
select.value='max'
select.onchange()
run(25,20)
assert.equal(size,3840)
frame=adapt(renderer,false)
assert.equal(size,3840)
select.value='auto'
select.onchange()
frame=adapt(renderer,true)
assert.equal(size,800)
run(40,5)
assert.equal(size,800)
run(120,45)
assert.equal(size,1280)
for(let i=0;i<16;i++)frame(1/20,true)
assert.equal(size,720)
console.log('PASS auto resolution, manual override, storage and software renderer ceiling')

import {performancePanel} from '../client/performance.js'
const details={}
Object.assign(document,{
 body:{append(){}},addEventListener(){},
 createElement:()=>({style:{},append(){}}),createTextNode:()=>details
})
Object.assign(gl,{getExtension:()=>null,getContextAttributes:()=>null})
const info=renderer.info={
 autoReset:true,memory:{},render:{},reset(){this.render.calls=this.render.triangles=0}
}
function pass(calls,triangles){
 if(info.autoReset)info.reset()
 info.render.calls+=calls
 info.render.triangles+=triangles
}
const panel=performancePanel(renderer)
function measure(sky){
 window.showPerf(true)
 for(const now of [500,516,532]){
  pass(100,200) // warmup
  panel.begin()
  panel.beforeDraw()
  if(sky)pass(2,17)
  pass(7,40)
  panel.afterDraw()
  assert.equal(info.autoReset,true)
  panel.end(now)
 }
 return details.data
}
assert.match(measure(false),/绘制 7 次 +三角形 40/)
assert.match(measure(true),/绘制 9 次 +三角形 57/)
window.showPerf(false)
panel.beforeDraw()
assert.equal(info.autoReset,true)
panel.afterDraw()
panel.end(1200)
assert.equal(details.data,'')
console.log('PASS F3 single and dual passes, warmup exclusion and hidden panel')
import {trackTimings} from '../client/performance.js'
let time=200
const timing=trackTimings(()=>time)
timing.begin('classic')
time=250
timing.submitted()
assert.equal(timing.firstMs,250)
assert.equal(timing.last,null)
time=400
timing.begin('test-a')
time=415
timing.begin('test-b')
time=480
timing.submitted()
assert.deepEqual(timing.last,{id:'test-b',ms:65})
time=600
timing.submitted()
assert.equal(timing.last.ms,65)
assert.equal(timing.firstMs,250)
window.__rdStats=()=>({trackId:'test-b',loadedThemes:['sample'],formation:{},timing})
assert.match(measure(true),/首帧 250 ms.*切图 65 ms/)
console.log('PASS first frame and latest switch through submission')
