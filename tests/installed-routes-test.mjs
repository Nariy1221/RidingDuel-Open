// A separate process gets the real module graph, never the synthetic room fixture.
import assert from 'node:assert/strict'
import {currentPack} from '../server/pack.mjs'
import {wiiIdentity} from '../racing/wii-ids.mjs'
import {getTrack} from '../racing/tracks.mjs'
import {sampleRoute} from '../racing/route.mjs'
import {getBuiltinTrackSpecs,wireTrackSpec,verifyRoomTrack} from '../racing/track-physics.mjs'

const {catalog,skipped}=currentPack
assert.ok(!skipped.includes('pack')&&!skipped.includes('enhanced'),'赛道素材加载失败')
const ids=['classic',...catalog.routes.map(r=>r.id)]
for(const i of catalog.courses?.packed.keys()??[])ids.push(wiiIdentity(i).id)
if(catalog.anime&&ids.includes('wrgp-circuit'))ids.push('wrgp-anime')
if(process.argv.includes('--full-pack')){
 assert.deepEqual(skipped,[],'完整包中存在未能加载的素材')
 assert.ok(ids.includes('wrgp-anime'),'完整包未载入动画版赛道')
 assert.equal(catalog.courses?.packed.length,13,'增强赛道方向不全')
}
const specs=getBuiltinTrackSpecs()
assert.deepEqual(specs.map(t=>t.id).sort(),ids.sort())
assert.equal(new Set(specs.map(t=>t.hash)).size,ids.length)
for(const spec of specs){
 const route=getTrack(spec.id).route
 assert.ok(Number.isFinite(route.length)&&route.length>0&&route.step>0)
 for(let m=0;m<route.length;m+=route.step){
  const {x,z,bend,mapX,mapZ}=sampleRoute(route,m)
  assert.ok([x,z,bend,mapX,mapZ].every(Number.isFinite),spec.id)
  assert.ok(mapX>=0&&mapX<=1&&mapZ>=0&&mapZ<=1,spec.id)
 }
 const start=sampleRoute(route,0),end=sampleRoute(route,route.length)
 assert.ok(Math.hypot(start.x-end.x,start.z-end.z)<1e-3,spec.id)
 const wire=JSON.parse(JSON.stringify(wireTrackSpec(spec)))
 assert.equal(verifyRoomTrack(wire).hash,spec.hash)
 assert.throws(()=>verifyRoomTrack({...wire,hash:'bad'}))
}
console.log('PASS 实装赛道采样、闭环和房间摘要',ids.length)
