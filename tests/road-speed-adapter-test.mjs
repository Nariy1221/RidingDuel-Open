import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {loadCourses} from '../server/courses.mjs'
import {readAnime} from '../server/anime.mjs'
import {startupMessages} from '../server/startup-messages.mjs'
import {transformSync} from 'esbuild'
import {speedBuild} from '../server/speed988.mjs'

// Synthetic insertion sites only. No external road is accepted by this test.
const add='scene.add(me,foe)'
const place='if(wii.enabled)wii.place(b,x,z)'
const lens='riderView(cam,me,state,wii,curve)'
const fixture=`let district=null
${add}
function frame(){
 const f=state.fall
 bikePose(me.pose)
 ${place}
 goal(state.mid*.92)
 look(state.mid*.92)
 ${lens}
 const windFade=1
 const windCount=52
 if(scenery&&!state.closeup)theme.draw()
}`
for(const [kind,input] of [
 ['builtin',readFileSync(new URL('../racing/road.js',import.meta.url),'utf8')],
 ['enhanced',fixture],['enhanced',fixture.replaceAll('\n','\r\n')],
 ['art',fixture.replace(add,add+';startArt()').replace(lens,'riderView(cam,me,state)')],
 ['anime',fixture.replace(add,add+';startArt()')]
]){
 const s=speedBuild(input,kind)
 transformSync(s,{loader:'js'})
 for(const site of ['const wa=wakeMotion()','wb=wakeMotion()','speedInk(scene,me','speedInk(scene,foe','inkRush(scene,me','inkRush(scene,foe','wa.reset()','wb.reset()','wa.update(','wb.update(','ownLines(stand?','otherLines(stand?','theme.draw(']){
  assert.equal(s.split(site).length,2,kind+' '+site)
 }
 assert(s.includes('riderView(cam,me,state,'+(kind==='builtin'?'null':'wii')+',curve,foe,cards,dt)'))
 assert(!s.includes('windCount'))
 assert.equal(s.split('chaseMid(state,me,foe)').length-1,kind==='builtin'?0:2)
 assert.equal(s.includes('wii.place(b,x,z,visualLane)'),kind!=='builtin')
 assert.throws(()=>speedBuild(s,kind))
}
for(const site of [add,place,lens,'let district=null','const f=state.fall','bikePose(me.pose','state.mid*.92',' const windFade=',' if(scenery&&!state.closeup)theme.draw']){
 for(const replacement of ['',site+'\n'+site])
  assert.throws(()=>speedBuild(fixture.replace(site,replacement),'enhanced'),/road/)
}
assert.throws(()=>speedBuild(fixture,'builtin'))
assert.throws(()=>speedBuild(fixture.replace(add,add+'&&enable()'),'enhanced'))
assert.throws(()=>speedBuild(fixture.replace(lens,'').replace('const windCount',lens+';const windCount'),'enhanced'),/order/)
console.log('PASS road speed variants, unique paired effects, missing, duplicate and displaced sites')

// Optional integration check with a complete current pack. No asset is changed.
if(process.env.RD_TEST_PACK){
 const file=key=>resolve(process.env.RD_TEST_PACK,key)
 const skipped=[]
 const courses=loadCourses(file,skipped)
 assert.equal(courses?.data.packed.length,13)
 assert.deepEqual(skipped,[])
 // Even though the legacy adapter is no longer used, it must still be
 // present and verified as part of the approved generation.
 let resolveCourse,loadCourse
 courses.install({onResolve(_,fn){resolveCourse=fn},onLoad(_,fn){loadCourse=fn}})
 const resolveDir=fileURLToPath(new URL('../racing/',import.meta.url))
 const lookup=path=>resolveCourse({resolveDir,path})
 assert.equal(lookup('./quality.js'),undefined)
 assert.equal(lookup('./scene-pipeline.js').namespace,'verified-course')
 const road=loadCourse(lookup('./road.js')).contents
 assert.equal(road.split('stagePoint(v)').length-1,3)
 const cover='maps/wrgp-anime/cover.jpg'
 // This deliberately missing cover must be diagnosed, not reported as a
 // defect in the real pack being checked.
 const warn=console.warn,messages=[]
 try{
  console.warn=(...args)=>messages.push(args.join(' '))
  const rejected=[]
  assert.equal(loadCourses(k=>k==='maps/enhanced/racing/quality.js'?undefined:file(k),rejected),undefined)
  assert.deepEqual(rejected,['enhanced'])
  assert.equal(readAnime(k=>k===cover?undefined:file(k),skipped),undefined)
 }finally{console.warn=warn}
 assert.ok(messages.some(m=>m.includes(cover)))
 assert.deepEqual(skipped,['wrgp-anime'])
 const lines=startupMessages({game:'test',label:'test'},{skipped},22)
 assert(lines.includes(cover))
 assert(lines.some(line=>line.includes('动画版 WRGP 不可选')))
 console.log('PASS approved road without art and missing anime cover diagnostics')
}
