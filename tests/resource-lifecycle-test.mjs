import './map-fixture.mjs'
import assert from 'node:assert/strict'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { dirname, join } from 'node:path'
import * as esbuild from 'esbuild'
import * as T from 'three'

const __dirname = dirname(fileURLToPath(import.meta.url))
const rootDir = join(__dirname, '..')

// Minimal Canvas 2D DOM stub for headless Three.js lifecycle verification
function makeCtx() {
 const grad = { addColorStop() {} }
 const base = {
  createLinearGradient: () => grad,
  createRadialGradient: () => grad,
  measureText: () => ({ width: 40 })
 }
 return new Proxy(base, {
  get(target, prop) {
   if (prop in target) return target[prop]
   return () => {}
  }
 })
}
globalThis.document = {
 createElement(tag) {
  if (tag === 'canvas') return { width: 256, height: 256, getContext: () => makeCtx() }
  return { addEventListener() {}, removeEventListener() {} }
 },
 createElementNS(_ns, tag) {
  return this.createElement(tag)
 }
}

const { createThemeLifecycle } = await import('../racing/theme-lifecycle.js')
function sampleTheme(scene) {
 const root = new T.Group(), skyScene = new T.Scene()
 scene.add(root)
 const mesh = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshBasicMaterial(), 1)
 root.add(mesh)
 return {
  root, skyScene, setRoute(route) { this.route = route },
  prepareForWarmup() {}, finishWarmup() {},
  dispose() {
   if (!root.parent) return
   mesh.dispose()
   mesh.geometry.dispose()
   mesh.material.dispose()
   root.clear()
   root.removeFromParent()
  }
 }
}
const { getTrack } = await import('../racing/tracks.mjs')
const { monster } = await import('../effects/monster.js')
const { projection } = await import('../effects/project.js')
const { formation } = await import('../effects/formation.js')

// Load effects/pack/monster.js with a virtual monsters.json stub (works with or without external pack)
const identBone = [[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0]]
const movedBone = [[1, 0, 0, 1], [0, 1, 0, 0], [0, 0, 1, 0]]
const stubPackDb = [
 {
  size: [2, 2, 2],
  center: [0, 0, 0],
  tex: { body: '/assets/stub.png' },
  parts: [
   ['body', [0, 0, 0, 1, 0, 0, 0, 1, 0], [0, 0, 1, 0, 0, 1], [0, 1, 2], [[0, 1], [0, 1], [0, 1]]]
  ],
  Wait: [[identBone], [movedBone]],
  Attack: [[identBone], [movedBone]],
  Summon: [[identBone], [movedBone]],
  Death: [[identBone], [movedBone]]
 }
]
const threeUrl = pathToFileURL(join(rootDir, 'node_modules/three/build/three.module.js')).href
const packBuild = await esbuild.build({
 entryPoints: [join(rootDir, 'effects/pack/monster.js')],
 bundle: true,
 format: 'esm',
 write: false,
 plugins: [{
  name: 'stub-pack-db',
  setup(build) {
   build.onResolve({ filter: /^three$/ }, () => ({ path: threeUrl, external: true }))
   build.onResolve({ filter: /^\.\/monsters\.json$/ }, () => ({ path: 'monsters.json', namespace: 'stub' }))
   build.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({ contents: JSON.stringify(stubPackDb), loader: 'json' }))
  }
 }]
})
const packModUrl = 'data:text/javascript;base64,' + Buffer.from(packBuild.outputFiles[0].text).toString('base64')
const { monster: packMonster, loadModel: packLoadModel } = await import(packModUrl)

function collectResources(root) {
 const geos = new Set(), mats = new Set(), texs = new Set()
 root.traverse(o => {
  if (o.geometry) geos.add(o.geometry)
  const ms = Array.isArray(o.material) ? o.material : o.material ? [o.material] : []
  for (const m of ms) {
   mats.add(m)
   for (const v of Object.values(m)) {
    if (v && v.isTexture) texs.add(v)
   }
  }
 })
 return { geos: geos.size, mats: mats.size, texs: texs.size }
}

function mockDraw() {
 return document.createElement('canvas')
}

function watchTrack(track) {
 const instances = new Set(), geometries = new Set()
 for (const root of [track.root, track.skyScene]) root.traverse(obj => {
  if (obj.isInstancedMesh) instances.add(obj)
  if (obj.geometry) geometries.add(obj.geometry)
 })
 assert.ok(instances.size > 0)
 const counts = new Map()
 for (const resource of [...instances, ...geometries]) {
  counts.set(resource, 0)
  resource.addEventListener('dispose', () => counts.set(resource, counts.get(resource) + 1))
 }
 return expected => {
  for (const [resource, count] of counts) {
   assert.equal(count, expected, (resource.isInstancedMesh ? 'InstancedMesh' : resource.type) + ' dispose count')
  }
 }
}

// 1. Procedural track create / switch / dispose (20 consecutive cycles)
{
 const scene = new T.Scene()
 const otherRoute = getTrack('test-a')
 const secondRoute = getTrack('test-b')
 const thirdRoute = getTrack('test-c')
 assert.equal(otherRoute.theme, 'other')
 assert.equal(secondRoute.theme, 'sample')
 assert.equal(thirdRoute.theme, 'sample')
 const customRoute = { ...secondRoute, id: 'custom-test', name: 'Custom', route: secondRoute.route }
 const sequence = [otherRoute, secondRoute, thirdRoute, customRoute, getTrack('classic')]
 let warmed = 0
 const { activateTheme, loadedThemes } = createThemeLifecycle({
  other: () => sampleTheme(scene),
  sample: () => sampleTheme(scene)
 }, track => {
  warmed++
  track.prepareForWarmup()
  track.finishWarmup()
 })
 const survivor = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshBasicMaterial(), 1)
 scene.add(survivor)
 for (const resource of [survivor, survivor.geometry, survivor.material]) {
  resource.addEventListener('dispose', () => assert.fail('unrelated scene resources must survive'))
 }
 let previous, check

 let firstOtherRes = null
 let firstEbRes = null

 const repeats=process.argv.includes('--stress')?20:4
 for (let cycle = 0; cycle < repeats*sequence.length; cycle++) {
  const trackDef = sequence[cycle % sequence.length]
  const isOther = trackDef.theme === 'other'
  const theme = trackDef.theme
  const reuse = loadedThemes.has(theme)
  const track = activateTheme(theme, trackDef.route)
  if (reuse) {
   assert.equal(track, previous)
   check(0)
  } else if (previous) {
   check(1)
   previous.dispose()
   check(1)
   assert.equal(previous.root.parent, null)
   assert.equal(previous.root.children.length, 0)
   assert.equal(previous.skyScene.children.length, 0)
  }
  previous = track
  if (trackDef.id === 'classic') {
   assert.equal(track, null)
   assert.equal(loadedThemes.size, 0)
   assert.equal(scene.children.length, 1)
   assert.equal(scene.children[0], survivor)
   continue
  }
  assert.deepEqual([...loadedThemes.keys()], [theme])
  assert.equal(track.route, trackDef.route)
  if (!reuse) check = watchTrack(track)
  check(0)

  const mainRes = collectResources(track.root)
  const skyRes = collectResources(track.skyScene)
  const total = {
   geos: mainRes.geos + skyRes.geos,
   mats: mainRes.mats + skyRes.mats,
   texs: mainRes.texs + skyRes.texs
  }

  if (isOther) {
   if (!firstOtherRes) firstOtherRes = total
   else assert.deepEqual(total, firstOtherRes, 'Other resource counts must stay constant across switches')
  } else {
   if (!firstEbRes) firstEbRes = total
   else assert.deepEqual(total, firstEbRes, 'Sample resource counts must stay constant across switches')
  }

 }
 assert.equal(warmed, repeats*2, 'only newly created themes should be warmed')
}

// 2. Base monster geometry sharing, independent status/fade, and safe disposal
{
 const group = new T.Group()
 const list = []
 for (let i = 0; i < 10; i++) {
  const m = monster(i % 4)
  m.status(i % 2, i % 3 === 0)
  m.fade(1)
  group.add(m)
  list.push(m)
 }
 const res = collectResources(group)
 assert.equal(res.geos, 3, '10 base monsters must share exactly 3 static geometries (octa, halo, shield)')

 // Independent status/fade check
 list[0].status(0, true)
 list[1].status(1, false)
 list[0].fade(0.4, 0.5)
 list[1].fade(1.0, 0)
 assert.notEqual(list[0].children[0].children[0].material.opacity, list[1].children[0].children[0].material.opacity)

 // Dispose first 9, surviving 10th must remain intact
 for (let i = 0; i < 9; i++) {
  list[i].dispose()
  list[i].dispose() // idempotent
 }
 assert.equal(group.children.length, 1)
 list[9].pose(1.5)
 list[9].status(0, true)
 list[9].fade(0.8, 0.2)
 list[9].dispose()
 assert.equal(group.children.length, 0)
}

// 3. Pack monster skinned & fallback geometry sharing, disposal & load failure safety
{
 // 3a. Fallback pack monsters share 3 static geometries
 const group = new T.Group()
 const list = []
 for (let i = 0; i < 5; i++) {
  const m = packMonster(999) // non-existent id triggers fallback generic
  m.status(0, false)
  group.add(m)
  list.push(m)
 }
 assert.equal(collectResources(group).geos, 3, 'pack fallback monsters must share 3 static geometries')
 for (const m of list) {
  m.dispose()
  m.dispose()
 }
 assert.equal(group.children.length, 0)

 // 3b. Skinned pack monsters: independent dynamic BufferGeometry & shared texture + safe disposal
 const a = packMonster(0)
 const b = packMonster(0)
 a.status(0, false)
 b.status(1, true)
 a.pose(0.0)
 b.pose(0.5, 0.5, 'Attack')
 const posA = a.children[0].children[0].geometry.attributes.position.array
 const posB = b.children[0].children[0].geometry.attributes.position.array
 assert.notEqual(posA, posB, 'two copies of the same pack monster must have independent skinning buffers')
 assert.equal(
  a.children[0].children[0].material.map,
  b.children[0].children[0].material.map,
  'two copies of the same pack monster must share texture'
 )
 a.dispose()
 a.dispose()
 // Surviving copy b must still animate & render cleanly
 b.pose(1.0)
 b.fade(0.7, 0.1)
 b.dispose()

 // 3c. Verify failed loadModel rejects cleanly without leaving stale pending entry
 const origFetch = globalThis.fetch
 globalThis.fetch = async () => ({ ok: false, status: 404 })
 try {
  await assert.rejects(() => packLoadModel(99))
  await assert.rejects(() => packLoadModel(99))
  globalThis.fetch = async () => ({ok:true,json:async()=>({parts:[]})})
  await assert.rejects(() => packLoadModel(99),/模型数据不完整/)
 } finally {
  globalThis.fetch = origFetch
 }
}

// A simultaneous reveal must not retire the other projection's face texture.
{
 const scene=new T.Scene(),map=new T.Texture(),ids=[]
 let disposed=0
 map.addEventListener('dispose',()=>disposed++)
 const borrow=id=>{ids.push(id);return map}
 const fx=[false,false,true].map(back=>projection(scene,mockDraw,3,back,false,false,false,true,borrow))
 assert.deepEqual(ids,[3,3,-1])
 for(const o of fx){
  assert.equal(o.cardMap,map)
  o.dispose()
  assert.equal(disposed,0)
 }
 assert.equal(scene.children.length,0)
 map.dispose()
 assert.equal(disposed,1)
}

// 4. Projection shared unitQuad & safe disposal
{
 const scene = new T.Scene()
 const projs = []
 for (let i = 0; i < 10; i++) {
  projs.push(projection(scene, mockDraw, 3, false, true, false, false))
 }
 const res = collectResources(scene)
 assert.equal(res.geos, 1, '10 synchro projections must share exactly 1 unitQuad geometry')
 for (let i = 0; i < 9; i++) {
  projs[i].dispose()
  projs[i].dispose() // idempotent
 }
 assert.equal(scene.children.length, 1)
 projs[9].run(new T.Vector3(0, 1, 0), 0.5, new T.Vector3(0, 0, 2), 0.8)
 projs[9].finish(1, 0)
 projs[9].dispose()
 assert.equal(scene.children.length, 0)
}

// 5. Formation multi-duel lifecycle, cache reuse, off-field LRU cap & rematch pruning
{
 const scene = new T.Scene()
 const form = formation(scene)
 const me = new T.Object3D()
 const foe = new T.Object3D()
 const makeState = (phase, f0, f1, cast = null) => ({
  phase,
  fields: [f0, f1],
  def: [new Set(), new Set()],
  departures: new Map(),
  buffs: [Array(10).fill(0), Array(10).fill(0)],
  cast
 })

 // An optional vertex animation can outlive the summon prompt. Reusing
 // the card as material must cancel the portal and release its meshes.
 {
  const {decodeActor}=await import('../effects/actor.js')
  const frame=()=>[0,0,0,1,1,1,btoa(String.fromCharCode(0,0,0,0,0,0,1,0,0,0,0,0,0,0,1,0,0,0))]
  const clips=Object.fromEntries(['idle','guard','attack','enter','hit'].map(k=>[k,[frame(),frame()]]))
  const data={code:42,version:1,period:1,span:2,lift:0,height:1,low:0,
   parts:[[0,[0,0,1,0,0,1],[0,1,2]]],images:['data:image/png;base64,AA=='],clips}
  assert.throws(()=>decodeActor(data,99))
  assert.throws(()=>decodeActor({...data,parts:[[0,[0,0],[0,1,2]]]},42))
  const decoded=decodeActor(data,42)
  decoded.images=[new T.Texture()]
  const line=Array(10).fill(null)
  const initial=makeState('duel',[0,...line.slice(1)],[...line],{i:0,p:0})
  initial.actors={0:decoded,5:decoded}
  form.showCards(initial,mockDraw)
  form.ride(me,foe,1,initial,.9)
  assert.equal(form.stats().animatedCards,1)
  const actor=form.cards.children[0]
  assert.equal(actor.actor.code,42)
  const hidden=makeState('duel',[5,...line.slice(1)],[...line])
  hidden.actors=initial.actors
  hidden.departures.set(0,'material')
  form.showCards(hidden,mockDraw)
  assert.equal(form.stats().animatedCards,0)
  form.ride(me,foe,2,hidden,1)
  assert.equal(form.stats().activeEvents,0)
  form.showCards(makeState('ready',line,line),mockDraw)
  assert.equal(form.stats().cachedObjects,0)
  // Six idle actors alternate only after an initial full pose. Never skip a
  // second frame, a slow frame, or a frame with a chain or damage.
  const row=[0,0,0,...line.slice(3)]
  const crowd=makeState('duel',row,row)
  crowd.actors=initial.actors
  form.showCards(crowd,mockDraw)
  const posed=new Set()
  for(const o of form.cards.children){
   const pose=o.pose
   o.pose=(...args)=>{posed.add(o);return pose(...args)}
  }
  const ride=(t,dt)=>{posed.clear();form.ride(me,foe,t,crowd,dt);return new Set(posed)}
  assert.equal(ride(3,.01).size,6)
  const even=ride(3.01,.01),odd=ride(3.02,.01)
  assert.equal(even.size,3)
  assert.equal(odd.size,3)
  assert.equal(new Set([...even,...odd]).size,6)
  assert.equal(ride(3.07,.05).size,6)
  crowd.layers={1:{key:0,code:42}}
  assert.equal(ride(3.08,.01).size,6)
  delete crowd.layers
  crowd.hits=[{age:0},null]
  assert.equal(ride(3.09,.01).size,6)
  form.showCards(makeState('ready',line,line),mockDraw)
  decoded.images[0].dispose()
 }
 // 5a. Same monster summon -> destroy -> resummon reuses cached object
 const empty = Array(10).fill(null)
 const s1 = makeState('duel', [0, null, null, null, null, null, null, null, null, null], [...empty])
 form.showCards(s1, mockDraw)
 const firstObj = form.cards.children[0]
 form.showCards(makeState('duel', [...empty], [...empty]), mockDraw)
 form.ride(me, foe, 2.0, makeState('duel', [...empty], [...empty]), 2.0) // finish exit anim
 form.showCards(s1, mockDraw)
 assert.equal(form.cards.children[0], firstObj, 're-summoning same monster in same slot should reuse cached object')

 // 5b. Full board (both sides 5 monsters + 5 S/T = 20 cards)
 const fullRow = [0, 1, 2, 3, 4, 8, 8, 8, 8, 8]
 const fullState = makeState('duel', [...fullRow], [...fullRow])
 form.showCards(fullState, mockDraw)
 form.ride(me, foe, 3.0, fullState, 0.016)
 const stFull = form.stats()
 assert.equal(stFull.activeCards, 20, 'full board must have 20 active cards')
 assert.ok(stFull.cachedFaces <= 10, 'S/T cards must share face textures from cache')

 // 5c. Off-field cache cap during a single long duel
 for (let id = 0; id < 7; id++) {
  for (let slot = 0; slot < 5; slot++) {
   const r0 = Array(10).fill(null)
   r0[slot] = id
   const st = makeState('duel', r0, [...empty])
   form.showCards(st, mockDraw)
   form.ride(me, foe, 4.0 + id + slot * 0.1, st, 2.0)
  }
 }
 const stCap = form.stats()
 assert.ok(stCap.cachedObjects - stCap.activeCards <= 16, `off-field cache must stay <= 16, got ${stCap.cachedObjects - stCap.activeCards}`)
 assert.ok(stCap.disposedObjects > 0, 'evicted off-field objects must be disposed')

 // 5d. 5 consecutive duels with rematch ('ready') pruning
 for (let d = 0; d < 5; d++) {
  form.showCards(makeState('duel', [...fullRow], [...fullRow]), mockDraw)
  form.ride(me, foe, 10 + d, makeState('duel', [...fullRow], [...fullRow]), 0.016)
  form.showCards(makeState('ready', [...empty], [...empty]), mockDraw)
  const stReady = form.stats()
  assert.equal(stReady.activeCards, 0, 'ready state must have 0 active cards')
  assert.equal(stReady.cachedObjects, 0, 'ready rematch must prune all off-field cached objects')
  assert.equal(stReady.activeEvents, 0, 'ready rematch must clear all active events')
 }
}

console.log('resource-lifecycle ok')
