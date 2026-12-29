import assert from 'node:assert/strict'
import {adapt} from '../racing/quality.js'
import {beginOverlay,viewport,stagePoint,pointerNDC} from '../client/viewport.js'
import {PerspectiveCamera,Group} from 'three'
import {projectBody} from '../effects/body-anchor.js'
assert.deepEqual(viewport(),{width:1600,height:900,left:0,top:0,scale:1,aspect:16/9})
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

// Resize without a tier change, including the same pixel area at a new aspect.
const styles=new Map(),changes=[]
document.documentElement={style:{setProperty:(k,v)=>styles.set(k,String(v))}}
let resize
window.addEventListener=(kind,fn)=>{if(kind==='resize')resize=fn}
adapt({...renderer,setSize:(w,h,css)=>{assert.equal(css,false);changes.push([w,h])}},false)
select.value='low';select.onchange()
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' != '+b)
const cam=new PerspectiveCamera(56,16/9,.1,640),cards=new Group(),root=new Group()
root.userData={p:0,i:6};root.position.set(2,1,-12);cards.add(root)
const bodyBox=()=>projectBody(cards,cam,{...root.userData,box:true})
const ref=bodyBox()
for(const [w,h,dpr] of [[1600,900,1],[1680,720,1],[1024,768,1],[1280,800,1],[639,736,1],[1264,1244,1],[640,688,1.25],[853,829,1.5],[2494,1308,1],[800,465,1.25],[687,563,1.5],[1600,900,1]]){
 Object.assign(globalThis,{innerWidth:w,innerHeight:h,devicePixelRatio:dpr})
 resize()
 const count=changes.length
 const beforeHide=viewport()
 for(const [innerWidth,innerHeight] of [[0,h],[w,0],[0,0]]){
  Object.assign(globalThis,{innerWidth,innerHeight})
  resize()
  assert.equal(viewport(),beforeHide)
  assert.equal(styles.get('--view-top'),beforeHide.top+'px')
  assert.equal(styles.get('--view-left'),beforeHide.left+'px')
 }
 Object.assign(globalThis,{innerWidth:w,innerHeight:h})
 resize()
 assert.equal(changes.length,count)
 const [x,y]=changes.at(-1)
 assert.ok(Math.abs(x/y/(w/h)-1)<.003)
 assert.ok(Math.abs(x*y/(960*540)-1)<.003)
 const {width,height,scale,left,top}=viewport()
 const canvas={},calls=[]
 beginOverlay({canvas,resetTransform(){calls.push('reset')},clearRect(...r){calls.push(r)},setTransform(...m){calls.push(m)}})
 assert.deepEqual(calls.slice(0,2),['reset',[0,0,canvas.width,canvas.height]])
 const [sx,,,sy,dx,dy]=calls[2]
 // Centre and both expanded corners must map to the same pixels as the world.
 for(const [u,v] of [[0,0],[.5,.5],[1,1]]){
  const p=stagePoint({x:2*u-1,y:1-2*v})
  close(p.x*sx+dx,u*canvas.width);close(p.y*sy+dy,v*canvas.height)
 }
 close(width*scale,w);close(height*scale,h)
 close(+styles.get('--stage-scale'),scale)
 for(const [k,v] of Object.entries({width,height,left,top}))assert.equal(styles.get('--view-'+k),v+'px')
 cam.setViewOffset(1600,900,left,top,width,height)
 const box=bodyBox()
 for(const k of ['x','y','w','h'])close(box[k],ref[k])
 const rect={left:73,top:64,width:w,height:h}
 for(const u of [0,.11,.5,.91,1])for(const v of [0,.33,.5,.87,1]){
  const e={clientX:rect.left+u*w,clientY:rect.top+v*h}
  const point=stagePoint(pointerNDC(e,rect))
  close(point.x*scale+w/2-800*scale,u*w)
  close(point.y*scale+h/2-450*scale,v*h)
 }
}
assert.deepEqual(changes.at(-1),[960,540])
console.log('PASS resize, split view, pixel budget, pointer round trip and body bounds')
