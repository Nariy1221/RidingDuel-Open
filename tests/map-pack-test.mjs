import assert from 'node:assert/strict'
import {mkdtempSync,mkdirSync,writeFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {loadCourses} from '../server/courses.mjs'
import manifest from '../server/course-files.mjs'
import {openPack,currentPack} from '../server/pack.mjs'

// The pack module is already evaluated before this fixture runs.
currentPack.catalog=openPack().catalog
const {listTracks,setCustomTrack}=await import('../racing/tracks.mjs')
const {resolveTrackSpec}=await import('../racing/track-physics.mjs')
assert.deepEqual(listTracks().map(t=>t.id),['classic'])
assert.throws(()=>resolveTrackSpec('test-a'),/未知赛道/)
assert.throws(()=>resolveTrackSpec({id:'custom',custom:{}}),/扩展地图/)
assert.throws(()=>setCustomTrack({}),/扩展地图/)
const root=mkdtempSync(join(tmpdir(),'map-test-'))
try{
 const skipped=[]
 assert.equal(loadCourses(()=>undefined,skipped),undefined)
 assert.deepEqual(skipped,[])
 const first=Object.keys(manifest)[0],file=join(root,'invalid')
 writeFileSync(file,Buffer.alloc(manifest[first][0]))
 const get=name=>name==='maps/enhanced'?root:file
 assert.equal(loadCourses(get,skipped),undefined)
 assert.deepEqual(skipped,['enhanced'])
 mkdirSync(join(root,'local/cache'),{recursive:true})
 writeFileSync(join(root,'local/cache/cn.json'),'{}')
 assert.deepEqual(openPack(root).catalog.routes,[])
 mkdirSync(join(root,'maps'))
 writeFileSync(join(root,'maps/routes.json'),'{"routes":[{"id":"test-a"}]}')
 for(const source of [null,'throw Error("unapproved")']){
  if(source)writeFileSync(join(root,'maps/themes.js'),source)
  const pack=openPack(root)
  assert.deepEqual(pack.catalog.routes,[])
  assert(pack.skipped.includes('maps'))
  assert(pack.cn)
 }
}finally{rmSync(root,{recursive:true,force:true})}
console.log('map pack fallback ok')
