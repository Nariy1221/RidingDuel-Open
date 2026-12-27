import assert from 'node:assert/strict'
import * as T from 'three'
import {deform,refreshNormals} from '../racing/deform.js'
import {capture,counters,env,releaseTrackLight,setWeather,updateTrackQuality} from '../racing/track-light.js'

const mesh=new T.BufferGeometry()
mesh.setAttribute('position',new T.Float32BufferAttribute([0,0,0,1,0,0,1,1,.4,0,1,0,2,2,2],3))
mesh.setIndex([0,1,2,0,2,3,4,4,4])
mesh.computeVertexNormals()
const ref=mesh.attributes.normal.array.slice()
refreshNormals(mesh)
assert.deepEqual(mesh.attributes.normal.array,ref)
const m=[[[1,0,0,2],[0,1,0,3],[0,0,1,4]],[[0,-1,0,0],[1,0,0,0],[0,0,1,0]]]
const p=new Float32Array(6),normal=new T.BufferAttribute(new Float32Array(6),3)
deform(m,p,[1,0,0,1,0,0],[[0,1],[0,.5,1,.5]],[1,0,0,1,0,0],normal)
assert.deepEqual([...p],[3,3,4,1.5,2,2])
assert.deepEqual([...normal.array],[1,0,0,.5,.5,0])

globalThis.document={getElementById:()=>({value:'auto'})}
const near={visible:true,userData:{}},far={visible:true,userData:{horizon876:100}}
const district={stageRoot:{children:[near,far]}}
const targets=new Set()
let disposed=0
const renderer={
 autoClear:false,getRenderTarget:()=>null,getClearAlpha:()=>1,
 getClearColor:c=>c,setClearColor(){},
 setRenderTarget(target){
  if(target&&!targets.has(target)){
   targets.add(target)
   target.addEventListener('dispose',()=>disposed++)
  }
 },
 render(){assert.ok(near.visible&&!far.visible)}
}
setWeather('wrgp-circuit',1580,0)
assert.equal(env.tunnelWeight.value,.66)
setWeather('wrgp-circuit',6310,0)
assert.equal(env.tunnelWeight.value,0)
setWeather('wrgp-circuit',4500,.8)
assert.equal(env.tunnelWeight.value,1)
for(const [width,size] of [[960,96],[1280,160],[1920,256]]){
 updateTrackQuality({width},false)
 capture(renderer,district)
 capture(renderer,district)
 assert.equal(counters.size,size)
 assert.equal(env.reflectionWeight.value,1)
 assert.ok(far.visible&&!renderer.autoClear)
}
releaseTrackLight()
assert.equal(disposed,6)
assert.equal(env.eastProbe.value,null)
assert.equal(env.westProbe.value,null)
assert.equal(env.reflectionWeight.value,0)
setWeather('classic',4500,0)
assert.equal(env.tunnelWeight.value,0)
assert.equal(env.trackLighting.value,0)
console.log('Rider normals, skinning, track quality, probe restoration and disposal OK')
