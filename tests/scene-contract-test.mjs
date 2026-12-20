import assert from 'node:assert/strict'
import {mkdtempSync,mkdirSync,writeFileSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {checkCenter,extendCatalog} from '../server/track-folders.mjs'
import {baseCatalog} from '../server/map-pack.mjs'
import {buildClosedRoute} from '../racing/route-core.mjs'

const root=mkdtempSync(join(tmpdir(),'center-'))
const id='earthbound-hummingbird',dir=join(root,'maps','tracks',id)
const points=[[0,0],[100,0],[100,100],[0,100]]
const route={points,targetLength:4800,cornerRadius:40}
const scene={preset:'plateau-glass',seed:1,palette:{ink:0,rose:1,ivory:2,blue:0xffffff},sky:{top:1,bottom:0},props:{density:.5}}
const spec={schema:1,id,revision:2,name:'测试',group:'测试组',direction:'forward',route,scene}
const old={...route,id,name:'旧',theme:'earthbound'}
const catalog={...baseCatalog,routes:[old]}
function apply(patch={}){
 writeFileSync(join(dir,'map.json'),JSON.stringify({...spec,...patch}))
 const warnings=[]
 const result=extendCatalog(root,catalog,warnings)
 assert.equal(result.routes[1].id,'local-next')
 return [result.routes[0],warnings]
}
try{
 mkdirSync(dir,{recursive:true})
 const next=join(dir,'..','local-next')
 mkdirSync(next)
 writeFileSync(join(next,'map.json'),JSON.stringify({...spec,id:'local-next',scene:undefined}))
 const clean=apply()
 assert.deepEqual(buildClosedRoute(clean[0],catalog).scene,scene)
 assert.deepEqual(clean[1],[])
 const [missing,warnings]=apply({preview:'preview.jpg'})
 assert.deepEqual(warnings,['preview:'+id])
 assert.deepEqual(missing.scene,scene)
 writeFileSync(join(dir,'preview.jpg'),'corrupt')
 assert.deepEqual(apply(),clean)
 assert.deepEqual(apply({preview:'preview.jpg'}),[missing,warnings])
 assert.equal(apply({revision:1,scene:undefined})[0].scene,undefined)
 assert.deepEqual(apply(),clean)
 assert.equal(apply({scene:{...scene,seed:2147483647,props:{density:1.25}}})[0].scene.seed,2147483647)
 assert.notEqual(apply({scene:{...scene,seed:2}})[0].meta.digest,clean[0].meta.digest)
 for(const patch of [{summon:{}},{route:{...route,targetLength:600,points:[[0,0],[10,0],[10,100],[0,100]]}},
  ...[null,{...scene,preset:'other'},{...scene,seed:0},{...scene,seed:2147483648},{...scene,seed:.5},
  {...scene,script:'no'},{...scene,sky:undefined},{...scene,props:undefined},
  {...scene,palette:{...scene.palette,ink:-1}},{...scene,palette:{...scene.palette,extra:1}},
  {...scene,sky:{...scene.sky,top:16777216}},{...scene,sky:{...scene.sky,extra:0}},
  {...scene,props:{density:1.26}},{...scene,props:{density:.49}},{...scene,props:{density:'1'}},
  {...scene,props:{density:1,extra:1}}].map(scene=>({scene}))]){
   const [result,errors]=apply(patch)
   assert.equal(result,old)
   assert.deepEqual(errors,['track:'+id])
 }
 writeFileSync(join(next,'map.json'),JSON.stringify({...spec,id:'local-next'}))
 assert.deepEqual(extendCatalog(root,catalog,[]).routes.map(x=>x.id),[id])
 const valid=buildClosedRoute(old,catalog)
 checkCenter(valid)
 // Center outside, despite a wide clearance.
 assert.throws(()=>checkCenter({...valid,centroid:[5000,5000]}))
 // All vertices outside the reserve; only the closing segment cuts through it.
 assert.throws(()=>checkCenter({...valid,centroid:[0,0],points:[[-200,-120],[-200,200],[200,200],[200,-120]]}))
 const jagged={...valid,points:[[200,0],[0,200],[-200,0],[0,-200]],centroid:[0,0],sampleCount:4,length:4}
 assert.throws(()=>checkCenter(jagged))
 console.log('PASS scene constraints, bounds, clean/overlay/rollback, optional preview, segment, interior, orientation and isolation')
}finally{rmSync(root,{recursive:true,force:true})}
