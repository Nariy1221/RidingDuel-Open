import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {transformSync} from 'esbuild'
import {loadCourses} from '../server/courses.mjs'
import {loadArt} from '../server/art.mjs'
import {roadSpan,kickLane} from '../racing/road-span.js'
import {focusMix} from '../effects/escort.js'
import {MathUtils} from 'three'

for(const gap of [4,70.4,-70.4]){
 const state={motion:{gap},duelMix:0}
 for(const focusDuel of [true,false,true]){
  state.focusDuel=focusDuel
  for(let i=0;i<120;i++)state.duelMix=focusMix(state,1/60)
  if(gap===4&&focusDuel)assert.ok(state.duelMix>.99)
  if(Math.abs(gap)>18)assert.equal(state.duelMix,0)
 }
}
const file=fileURLToPath(new URL('../racing/road.js',import.meta.url))
function check(src,label){
 transformSync(src,{loader:'js'})
 assert.doesNotMatch(src,/shotGap|farBehind|foe\.visible=false|freeGap/)
 assert.match(src,/view\.section\(i,dist\)/)
 assert.match(src,/kickLane\(b.position,hit,/)
 const block=src.slice(src.indexOf(' const tracking=state.seat'),src.indexOf(' const rearGap='))
 const run=new Function('T','state','delta','const foe={position:{}},motion=true;'+block+'return foe.position.z')
 for(const seat of [0,1]){
  const state={seat,sp:[0,0],duelMix:0}
  for(const focusDuel of [0,1,0,1,0]){
   state.focusDuel=focusDuel
   for(let i=0;i<90;i++){
    state.duelMix=focusMix(state,1/60)
    for(const gap of [70.4,-70.4,150,-185,8,8.01,4,0,-4,450,-450])
     assert.equal(run({MathUtils},state,gap),gap)
   }
  }
 }
 console.log('PASS gap',label)
}
check(readFileSync(file,'utf8'),'builtin')
for(const gap of [-680,-297,-296,-185,0,4,70.4,150,180,181,420,900]){
 const span=roadSpan({motion:{gap}})
 for(const d of [0,33.7,359.99,360,4567]){
  const sections=Array.from({length:60},(_,i)=>span.section(i,d))
  for(const z of [0,-120,25,gap-25,gap,gap+25]){
   assert.ok(sections.some(s=>Math.abs(z-s)<=3.00001),String(gap))
   assert.ok(z<=span.back*6&&z>=-Math.max(94,span.ahead)*6)
  }
 }
}
const p={x:42,z:80}
kickLane(p,{dx:1,dz:1},z=>z/2)
assert.deepEqual(p,{x:43.5,z:81})
kickLane(p,{dx:1,dz:1},null)
assert.equal(p.x,7.1)
if(process.env.RIDE_TEST_PACK){
 const root=process.env.RIDE_TEST_PACK
 const art=loadArt(resolve(root,'art'))
 for(const kind of ['enhanced','art','anime']){
  const skipped=[]
  const courses=loadCourses(key=>{
   if(kind!=='anime'&&key.startsWith('maps/wrgp-anime'))return
   const path=resolve(root,key)
   if(existsSync(path))return path
  },skipped,kind==='enhanced'?undefined:art)
  assert.ok(courses,skipped.join(','))
  let src
  courses.install({onResolve(){},onLoad(_,load){src=load({path:file}).contents}})
  assert.equal(!!courses.anime,kind==='anime')
  assert.equal(src.includes('const sceneryMeters=dist'),kind!=='enhanced')
  check(src,kind)
 }
}
