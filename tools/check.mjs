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
const pack=openPack()
for(const dev of [false,true]){
 const {metafile}=await build({plugins:[pack.plugin],format:'esm',define:{RD_LAB:String(dev)},entryPoints:dev?['client/boot.js']:['client/boot.js','editor/editor.js'],bundle:true,minify:true,metafile:true,write:false,outdir:'out',logLevel:'silent'})
 const inputs=Object.keys(metafile.inputs)
 for(const module of ['client/lab.js','client/agent-task.mjs','client/review-ui.js']){
  if(inputs.includes(module)!==dev)throw Error('入口隔离不符 '+module+' RD_LAB='+dev)
 }
}
console.log('PASS player and developer bundle isolation')
console.log('PASS syntax, dependency pins and entry imports',checked)
await import('../tests/startup-version-test.mjs')
await import('../tests/profile-audit-test.mjs')
await import('../tests/body-anchor-test.mjs')

await import('../tests/startup-schedule-test.mjs')
