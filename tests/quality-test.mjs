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
