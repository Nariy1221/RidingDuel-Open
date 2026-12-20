import {createHash} from 'node:crypto'
import {existsSync,readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {gunzipSync} from 'node:zlib'
import {ensureArtifact} from './verified-download.mjs'

const commit='35c181d29d86d0cb9b457069ba466c88dab3d20f'
const prefix='CardScripts-'+commit+'/'
const archive=fileURLToPath(new URL('../.runtime/scripts.tar.gz',import.meta.url))
const legacy=new URL('../.runtime/'+prefix,import.meta.url)
const sha='a20165957f1f4694718a293db1d0476528502d1c5264b6462a3affb42e4d877d'
// This pinned tree stores only the corrected Red-Eyes script under pre-errata.
const redEyes='pre-errata/c88264978.lua'
const required=[redEyes,'constant.lua','utility.lua','unofficial/c511600373.lua','unofficial/c511600374.lua']
const installed=()=>!existsSync(archive)&&['.complete',...required].every(name=>existsSync(new URL(name,legacy)))

export async function prepareScripts(){
 if(installed()){
  console.log('沿用已解压的规则脚本')
  return
 }
 const official='https://codeload.github.com/ProjectIgnis/CardScripts/tar.gz/'+commit
 const mirror='https://gh-proxy.com/https://github.com/ProjectIgnis/CardScripts/archive/'+commit+'.tar.gz'
 await ensureArtifact(archive,process.env.RD_SOURCE==='official'?[official,mirror]:[mirror,official],sha,8453071)
}

// Only the exact pinned GitHub tarball is accepted. Its Lua paths fit in the
// 100-byte name field. No archive entry is ever written to the filesystem.
export function openScripts(){
 if(installed())return name=>{
  const path=new URL(name,legacy)
  return existsSync(path)?readFileSync(path,'utf8'):null
 }
 const packed=readFileSync(archive)
 if(createHash('sha256').update(packed).digest('hex')!==sha)throw Error('规则脚本校验失败，请重新启动')
 const data=gunzipSync(packed,{maxOutputLength:64*1024*1024})
 const entries=new Map()
 for(let i=0;data[i];){
  const path=data.toString('ascii',i,i+100).split('\0',1)[0]
  const length=parseInt(data.toString('ascii',i+124,i+136),8)
  if(data[i+156]===48&&path.startsWith(prefix)){
   const name=path.slice(prefix.length)
   if(name===redEyes||/^(?:(?:un)?official\/)?[\w]+\.lua$/.test(name)){
    entries.set(name,data.toString('utf8',i+512,i+512+length))
   }
  }
  i+=512+Math.ceil(length/512)*512
 }
 if(entries.size!==19131||required.some(name=>!entries.has(name)))throw Error('规则脚本索引不完整')
 return name=>entries.get(name)
}
