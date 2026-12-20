import assert from 'node:assert/strict'
import {mkdtempSync,mkdirSync,writeFileSync,symlinkSync,linkSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {openPack} from '../server/pack.mjs'
import {extendCatalog} from '../server/track-folders.mjs'

const root=mkdtempSync(join(tmpdir(),'track-folders-'))
const id='local-bay',base={routes:[{id:'old-course',name:'old',theme:'old'}]}
const valid={schema:1,id,revision:1,name:'试跑',group:'测试',direction:'both',
 route:{points:[[0,0],[100,0],[100,50],[0,50]],targetLength:2400,cornerRadius:20}}
const dir=join(root,'maps','tracks')
function put(key,data={}){
 const folder=join(dir,key)
 mkdirSync(folder,{recursive:true})
 writeFileSync(join(folder,'map.json'),JSON.stringify({...valid,id:key,...data}))
 return folder
}
try{
 assert.equal(openPack().catalog.routes.length,0)
 put(id)
 const first=openPack(root).catalog.routes
 assert.deepEqual(first.map(x=>x.id),[id,id+'-rev'])
 const {buildClosedRoute}=await import('../racing/route.mjs')
 const [a,b]=first.map(buildClosedRoute)
 assert.deepEqual(b.points,[a.points[0],...a.points.slice(1).reverse()])
 put(id,{revision:2})
 const next=openPack(root).catalog.routes
 assert.notEqual(first[0].meta.digest,next[0].meta.digest)
 put(id,{revision:2,route:{...valid.route,targetLength:3000}})
 assert.notEqual(next[0].meta.digest,openPack(root).catalog.routes[0].meta.digest)
 put('old-course',{direction:'forward'})
 const overlay=extendCatalog(root,base,[])
 assert.equal(overlay.routes[0].theme,'old')
 assert.equal(overlay.routes[0].meta.revision,1)
 assert.equal(base.routes[0].name,'old')
 put('old-course',{schema:2})
 const bad=[{id:'../escape'},{revision:0},{direction:'unknown'},{preview:'../pic.jpg'},
  {script:'foo.js'},{route:{...valid.route,step:0}},{route:{...valid.route,targetLength:1e9}},
  {route:{...valid.route,points:[[0,0],[1,0],[2,0],[3,0]]}},{name:'<script>'},{group:'全部'}]
 bad.forEach((x,i)=>put('local-bad-'+i,x))
 for(const key of ['classic','custom','wii-city',id+'-rev'])put(key)
 writeFileSync(join(put('local-code'),'run.js'),'throw Error()')
 writeFileSync(join(put('local-broken'),'map.json'),'{')
 writeFileSync(join(put('local-huge'),'map.json'),' '.repeat(65537))
 writeFileSync(join(put('local-image',{preview:'preview.jpg'}),'preview.jpg'),'bad')
 const outside=join(root,'outside')
 mkdirSync(outside)
 writeFileSync(join(outside,'map.json'),JSON.stringify({...valid,id:'local-link'}))
 symlinkSync(outside,join(dir,'local-link'),'junction')
 const hard=join(dir,'local-hard')
 mkdirSync(hard)
 writeFileSync(join(root,'hard.json'),JSON.stringify({...valid,id:'local-hard'}))
 linkSync(join(root,'hard.json'),join(hard,'map.json'))
 const skipped=[],result=extendCatalog(root,base,skipped)
 assert.deepEqual(result.routes.map(x=>x.id),['old-course',id,id+'-rev','local-image','local-image-rev'])
 assert.equal(result.routes[0].name,'old')
 assert(skipped.includes('preview:local-image'))
 assert.equal(skipped.length,bad.length+11)
 assert.deepEqual(openPack(root).catalog.routes.map(x=>x.id),[id,id+'-rev','local-image','local-image-rev'])
 console.log('PASS standalone, direction, revision, data change, overlay, fallback, isolation',skipped.length)
}finally{rmSync(root,{recursive:true,force:true})}
