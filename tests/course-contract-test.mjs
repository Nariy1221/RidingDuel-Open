import assert from 'node:assert/strict'
import {mkdtempSync,mkdirSync,writeFileSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {openPack} from '../server/pack.mjs'
import {extendCatalog} from '../server/track-folders.mjs'
import {baseCatalog} from '../server/map-pack.mjs'
import {wiiIdentity} from '../racing/wii-ids.mjs'

const root=mkdtempSync(join(tmpdir(),'all-courses-'))
const route={points:[[0,0],[100,0],[100,100],[0,100]],targetLength:4800,cornerRadius:40}
const wii=Array.from({length:13},(_,i)=>wiiIdentity(i).id)
const bird='earthbound-hummingbird'
const ids=['classic',...wii,'wrgp-circuit',bird,...Array.from({length:6},(_,i)=>'earthbound-test'+i)]
const catalog={...baseCatalog,courses:{packed:wii},routes:ids.slice(14).map(id=>({
 id,theme:id===ids[14]?'wrgp':'earthbound',name:id,...route
}))}
function put(id,patch={}){
 const dir=join(root,'maps','tracks',id)
 mkdirSync(dir,{recursive:true})
 const preset=id==='classic'?'classic-city':wii.includes(id)?'wii-course':id===bird?'plateau-glass':
  id==='wrgp-circuit'?'grand-prix':'earth-district'
 const scene={preset,seed:ids.indexOf(id)+1,palette:{ink:0,rose:1,ivory:2,blue:3},sky:{top:0,bottom:1},props:{density:1}}
 const obj={schema:1,id,revision:1,group:'测试',name:'回归',direction:'forward',
  ...(id.startsWith('local-')?{route}:{scene}),...patch}
 writeFileSync(join(dir,'map.json'),JSON.stringify(obj))
}
function load(){
 const skipped=[],data=extendCatalog(root,catalog,skipped)
 return {skipped,tracks:new Map([...data.routes,...Object.values(data.overlays)].map(t=>[t.id,t]))}
}
try{
 for(const id of ids)put(id)
 for(let n=0;n<3;n++)put('local-'+n)
 const initial=load()
 assert.deepEqual(initial.skipped,[])
 assert.equal(initial.tracks.size,25)
 for(const [i,id] of ids.entries())assert.equal(initial.tracks.get(id).scene.seed,i+1)
 const reverse='wii-city-rev'
 const fwd=initial.tracks.get('wii-city').meta.digest
 put(reverse,{revision:2})
 const changed=load()
 assert.deepEqual(ids.filter(id=>initial.tracks.get(id).meta.digest!==changed.tracks.get(id).meta.digest),[reverse])
 for(const patch of [{route},{direction:'both'},{scene:{...initial.tracks.get(reverse).scene,preset:'classic-city'}}]){
  put(reverse,patch)
  const broken=load()
  assert.deepEqual(broken.skipped,['track:'+reverse])
  assert(!broken.tracks.has(reverse))
  assert.equal(broken.tracks.get('wii-city').meta.digest,fwd)
 }
 put(reverse)
 put('classic',{route})
 assert.deepEqual(load().tracks.get('classic').points,route.points)
 for(let n=3;n<25;n++)put('local-'+n)
 const full=load()
 assert.deepEqual(full.skipped,['tracks-limit'])
 assert.equal(full.tracks.size,46)
 for(const id of ids)assert(full.tracks.has(id))
 // The build may omit a duplicate but must never change room identity or discard a new image.
 const previewRoot=join(root,'preview-pack')
 const dir=join(previewRoot,'maps','tracks','classic')
 const lobby=join(previewRoot,'local','lobby')
 for(const folder of [dir,lobby])mkdirSync(folder,{recursive:true})
 const jpeg=Buffer.from('ffd8ffc00008080001000101ffda000201ffd9','hex')
 writeFileSync(join(dir,'map.json'),JSON.stringify({schema:1,id:'classic',revision:1,group:'经典',
  name:'逐光环道',description:'测试封面',direction:'forward',preview:'preview.jpg'}))
 const cover=join(lobby,'classic.jpg')
 writeFileSync(cover,jpeg)
 function checkImage(bytes,duplicate){
  writeFileSync(join(dir,'preview.jpg'),bytes)
  const pack=openPack(previewRoot)
  let client
  pack.plugin.setup({onResolve(){},onLoad({filter,namespace},fn){
   if(!namespace&&filter.test('/racing/map-data.mjs'))client=JSON.parse(fn().contents)
  }})
  const server=pack.catalog.overlays.classic.meta
  assert.equal(server.image,'data:image/jpeg;base64,'+bytes.toString('base64'))
  assert.deepEqual(client.overlays.classic.meta,{...server,image:duplicate?null:server.image})
  return server.digest
 }
 const hash=checkImage(jpeg,true)
 const other=Buffer.from(jpeg)
 other[other.length-3]=2
 assert.notEqual(hash,checkImage(other,false))
 rmSync(cover)
 assert.equal(hash,checkImage(jpeg,false))
 console.log('PASS identical, changed and missing lobby covers with stable room identity')
 console.log('PASS 22 overlays + 3 locals, 24 local limit, independent reverse, preset and geometry restrictions')
}finally{rmSync(root,{recursive:true,force:true})}
