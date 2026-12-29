// Run with RD_PACK pointing at the complete local pack.
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {actorFiles} from '../server/actor-files.mjs'
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {verify} from '../tools/size-gate.mjs'
import {animatedActor,calibrationActor,loadActor} from '../effects/actor.js'
import {TextureLoader,Texture} from 'three'

if(!process.env.RD_PACK)throw Error('RD_PACK required for calibration test')
const pack=resolve(process.env.RD_PACK)
const rows=await verify([pack],resolve(pack,'local/size69'),true)
assert.equal(rows.length,53)
const load=TextureLoader.prototype.loadAsync
TextureLoader.prototype.loadAsync=async()=>new Texture()
const files=actorFiles(pack),originalFetch=global.fetch
global.fetch=async url=>{
 const [,code]=/^\/actors\/(\d+)\.json$/.exec(url)
 return {ok:true,json:async()=>JSON.parse(gunzipSync(readFileSync(files.get(+code))))}
}
let managed=0
try{
 for(const [code] of rows){
  const data=await loadActor(code)
  if(!data.rig983)continue
  const live=animatedActor(data)
  const pos=o=>o.children[0].children[0].geometry.attributes.position.array
  const initial=pos(live).slice()
  const ref=calibrationActor(data)
  try{
   assert.deepEqual(pos(live),initial)
   if(live.perform983.cruiseManaged){
    managed++
    assert.notDeepEqual(pos(ref),initial)
    for(let j=0;j<initial.length;j+=3){
     assert.equal(initial[j],pos(ref)[j])
     assert.equal(initial[j+2],pos(ref)[j+2])
    }
   }else assert.deepEqual(pos(ref),initial)
  }finally{ref.dispose();live.dispose()}
 }
 assert.ok(managed>0)
 console.log('independent cruise poses',managed)
}finally{TextureLoader.prototype.loadAsync=load;global.fetch=originalFetch}
