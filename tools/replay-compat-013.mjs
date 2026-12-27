// One-off provenance tool for 0.13.0, not part of startup or packaging.
// Run from the fixed tree: node tools/replay-compat-013.mjs <400c879 Windows tree>
// Requires that original, pre-normalization working copy and local Git history.
// Writes only to stdout. The archive bytes come from the exact Git blobs.
import {execFileSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'

const revision='400c879835afdcd041ffb1ec53eac406d51ca21d'
const names=['engine/engine.mjs','engine/attack-history.mjs','engine/material-sum.mjs','engine/printed-rules.mjs','engine/card-data.mjs','package-lock.json']
const canonical=b=>b.toString('latin1').replaceAll('\r\n','\n')
const sources=[],restore=[],endings={}
for(const name of names){
 const archive=execFileSync('git',['show',revision+':'+name]).toString('latin1')
 const windows=readFileSync(join(process.argv[2],name),'latin1')
 assert.equal(canonical(windows),archive,name+' is not the original source')
 const current=canonical(readFileSync(name))
 sources.push(current)
 if(current!==archive){
  assert.equal(name,'engine/engine.mjs')
  const before=archive.split('\n'),after=current.split('\n')
  assert.equal(before.length,after.length)
  before.forEach((text,i)=>{if(text!==after[i])restore.push([after[i],text])})
 }
 const bits=windows.match(/\r?\n/g).map(e=>e==='\n'?'0':'1').join('')
 if(bits.includes('1'))endings[name]=bits
}
assert.equal(restore.length,2)
const binding=createHash('sha256').update(JSON.stringify(sources),'latin1').digest('hex')
console.log(JSON.stringify({revision,binding,restore,endings},null,2))
