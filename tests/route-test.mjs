import './map-fixture.mjs'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import {buildClosedRoute,sampleRoute,zoneAt,parseCustomRoute,integrateLookahead} from '../racing/route.mjs'
import {BUILTIN_TRACKS,getTrack,listTracks,setCustomTrack,clearCustomTrack} from '../racing/tracks.mjs'

// 1. Classic and sample closed-loop tracks exist
assert.equal(getTrack('classic').theme,'classic')
assert.ok(getTrack('classic').route&&getTrack('classic').route.length>=4000)
assert.equal(getTrack('test-a').theme,'other')
assert.equal(BUILTIN_TRACKS.length,4)

for(const {id} of BUILTIN_TRACKS){
 const tr=getTrack(id)
 const r=tr.route
 assert.ok(r&&r.length>=4000,`${id} length should be >= 4000m`)
 assert.equal(r.length%r.step,0,`${id} length must align to step`)

 const s0=sampleRoute(r,0)
 const s1=sampleRoute(r,r.length)
 assert.equal(s0.lap,1)
 assert.equal(s1.lap,2)
 assert.ok(Math.hypot(s1.x-s0.x,s1.z-s0.z)<1e-3,`${id} start and end must connect seamlessly`)
 assert.ok(Math.abs(s1.bend-s0.bend)<1e-6,`${id} bend must wrap continuously`)

 const seenZones=new Set()
 for(let m=0;m<r.length;m+=r.step){
  const sp=sampleRoute(r,m)
  assert.ok(Math.abs(sp.bend)<=0.00241,`${id} bend out of range at ${m}m: ${sp.bend}`)
  assert.ok(sp.mapX>=0&&sp.mapX<=1&&sp.mapZ>=0&&sp.mapZ<=1,`${id} minimap coords must stay normalized`)
  seenZones.add(zoneAt(r,m).id)
 }
 for(const zone of r.zones)assert(seenZones.has(zone.id))
}

// 3. Custom route JSON parsing & Sample theme generation
const customJson=JSON.stringify({
 name:'星形试跑',
 targetLength:1800,
 points:[[0,100],[30,30],[100,0],[30,-30],[0,-100],[-30,-30],[-100,0],[-30,30]]
})
const custom=setCustomTrack(customJson)
assert.equal(custom.id,'custom')
assert.equal(custom.theme,'sample')
assert.equal(custom.route.length,1800)
assert.ok(listTracks().some(t=>t.id==='custom'))
assert.equal(getTrack('custom').route.name,'星形试跑')

assert.throws(()=>parseCustomRoute('{"points":[[0,0],[1,1]]}'))
assert.throws(()=>buildClosedRoute({points:[[0,0],[0,0],[0,0]]}))
clearCustomTrack()
assert.equal(listTracks().some(t=>t.id==='custom'),false)

// 4. Look-ahead piecewise curvature integration anchors z=0 and stays bounded
for(const id of ['classic','test-a','test-b']){
 const la=integrateLookahead(getTrack(id).route,1200,230)
 assert.equal(la.xAt(0),0)
 assert.equal(la.yawAt(0),0)
 assert.ok(Number.isFinite(la.xAt(-300))&&Math.abs(la.yawAt(-300))<=0.93)
 assert.ok(Math.abs(la.leanBend)<=0.00241)
}

// Render units determine lateral travel, route meters determine heading.
const scaled=(route,d)=>integrateLookahead(route,d,230,6,6,94,1.85)
for(const [id,d] of [['test-c',324],['test-b',1867],['test-a',830]]){
 const route=getTrack(id).route
 const profile=scaled(route,d)
 const mirror=scaled({...route,curvatures:route.curvatures.map(v=>-v)},d)
 for(const z of [-90,-42,0,24,-180]){
  const curvature=sampleRoute(route,d+(3-z)/1.85).curvature
  const expected=Math.max(-.0042,Math.min(.0042,curvature*1.05))*6/1.85
  const delta=profile.yawAt(z-6)-profile.yawAt(z)
  assert.ok(Math.abs(delta-expected)<1e-7,`${id} z=${z}: ${delta} vs ${expected}`)
  assert.ok(Math.abs(mirror.xAt(z)+profile.xAt(z))<1e-6)
  assert.ok(Math.abs(mirror.yawAt(z)+profile.yawAt(z))<1e-6)
 }
 assert.ok(Math.abs(profile.xAt(-6)-6*Math.sin(profile.yawAt(-6)/2))<1e-7)
 assert.equal(profile.leanBend,integrateLookahead(route,d).leanBend)
}
const third=getTrack('test-c').route
const crossing=scaled(third,third.length-10)
const straight=scaled({...third,curvatures:third.curvatures.map(()=>0)},500)
for(const z of [-24,-96,-300,-540]){
 assert.equal(crossing.xAt(z),scaled(third,2*third.length-10).xAt(z))
 assert.equal(straight.xAt(z),0)
 assert.equal(straight.yawAt(z),0)
}
const classic=integrateLookahead(getTrack('classic').route,1300)
assert.equal(classic.xAt(-96),0.011575734242796898)
assert.equal(classic.yawAt(-96),0.0018647469114512205)

execFileSync(process.execPath,[fileURLToPath(new URL('./installed-routes-test.mjs',import.meta.url))],{stdio:'inherit',windowsHide:true})
console.log('route-test ok')
