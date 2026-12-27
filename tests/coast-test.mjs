import assert from 'node:assert/strict'
import {mkdtempSync,mkdirSync,writeFileSync,rmSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {loadArt} from '../server/art.mjs'

assert.equal(loadArt().size,0)
// Optional local integration fixture. Only copy bytes admitted by loadArt.
if(process.env.TEST_COAST_ART){
 const source=process.env.TEST_COAST_ART
 const full=loadArt(source)
 assert.ok(full.has('aqua-span.js'))
 const root=mkdtempSync(join(tmpdir(),'wrgp-coast-'))
 try{
  // Reconstruct the older art directory including the original WRGP module.
  const coast=join(root,'coast')
  const extra=['wrgp-art.js','aqua-span.js','berth.js','docks950.js',
   'quay948-data.js','span952-data.js','docks950-data.js']
  for(const [name,bytes] of full){
   if(!extra.includes(name))writeFileSync(join(root,name),bytes)
  }
  writeFileSync(join(root,'wrgp-art.js'),readFileSync(join(source,'wrgp-art.js')))
  const old=loadArt(root)
  assert.ok(old.has('wrgp-kit.js'))
  assert.ok(!old.has('aqua-span.js'))
  assert.notDeepEqual(old.get('wrgp-art.js'),full.get('wrgp-art.js'))
  mkdirSync(coast)
  for(const name of extra.slice(0,-1))writeFileSync(join(coast,name),full.get(name))
  assert.deepEqual(loadArt(root),old)
  const last=extra.at(-1)
  writeFileSync(join(coast,last),'invalid')
  assert.deepEqual(loadArt(root),old)
  writeFileSync(join(coast,last),full.get(last))
  assert.deepEqual(loadArt(root),full)
 }finally{
  rmSync(root,{recursive:true,force:true})
 }
}
console.log('PASS optional WRGP coast')
