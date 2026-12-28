import {readdirSync,readFileSync,statSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
import {openPack} from '../server/pack.mjs'
import {build} from 'esbuild'
process.chdir(fileURLToPath(new URL('..',import.meta.url)))
let checked=0
function check(path){
 if(statSync(path).isDirectory()){
  for(const entry of readdirSync(path,{withFileTypes:true})){
   if(!entry.isSymbolicLink()&&entry.name!=='cache')check(join(path,entry.name))
  }
 }else if(/\.m?js$/.test(path)){
  const proc=spawnSync(process.execPath,['--check',path],{stdio:'inherit',windowsHide:true})
  if(proc.status!==0)throw Error('语法检查未通过 '+path)
  checked++
 }
}
for(const path of ['ai','client','editor','effects','engine','racing','server','tests','tools','setup.mjs'])check(path)
const meta=JSON.parse(readFileSync('package.json'))
const locked=JSON.parse(readFileSync('package-lock.json')).packages['']
for(const [name,version] of Object.entries(meta.dependencies)){
 if(locked.dependencies[name]!==version)throw Error('依赖锁不一致 '+name)
}
await build({plugins:[openPack().plugin],format:'esm',entryPoints:['client/client.js','editor/editor.js'],bundle:true,write:false,outdir:'out',logLevel:'silent'})
console.log('PASS syntax, dependency pins and entry imports',checked)
await import('../tests/startup-version-test.mjs')
await import('../tests/profile-audit-test.mjs')
await import('../tests/body-anchor-test.mjs')
