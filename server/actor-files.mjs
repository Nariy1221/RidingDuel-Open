import {validateProfile} from '../effects/profiles.js'
import {readFileSync,readdirSync,realpathSync,statSync} from 'node:fs'
import {join,relative,isAbsolute} from 'node:path'

// Optional, data-only overlay. Never resolve a path supplied by the HTTP request.
export function actorFiles(directory,finish=false){
 const files=new Map()
 if(!directory)return files
 try{
  const root=realpathSync(directory)
  const dir=realpathSync(join(root,'local','assets',finish?'finishes':'.'))
  const outside=path=>{const rel=relative(root,path);return rel.startsWith('..')||isAbsolute(rel)}
  if(outside(dir))return files
  for(const entry of readdirSync(dir,{withFileTypes:true})){
   const match=/^actor([1-9]\d{0,8})\.json\.gz$/.exec(entry.name)
   if(!match||!entry.isFile())continue
   const file=realpathSync(join(dir,entry.name))
   if(!outside(file)&&statSync(file).size<=16*1024*1024)files.set(+match[1],file)
  }
 }catch(error){
  if(error.code!=='ENOENT')console.warn('跳过模型增量目录',error.message)
 }
 return files
}

// A second pack may tune a base model without copying its animation files.
export function readProfiles(directory,ids,warn=console.warn){
 const result={}
 if(!directory)return result
 try{
  const root=realpathSync(directory)
  const file=realpathSync(join(root,'local','assets','actor-profiles.json'))
  const rel=relative(root,file),info=statSync(file)
  if(rel.startsWith('..')||isAbsolute(rel)||!info.isFile()||info.size>512*1024)throw Error('路径或大小无效')
  const doc=JSON.parse(readFileSync(file,'utf8').replace(/^\uFEFF/,''))
  if(doc?.version!==1||!doc.cards||Array.isArray(doc.cards)||typeof doc.cards!=='object')throw Error('需要 version 1 和 cards')
  for(const [key,p] of Object.entries(doc.cards)){
   if(!/^[1-9]\d{0,8}$/.test(key)||!ids.has(p?.baseModel??+key)||!validateProfile(p,+key)){
    warn('跳过无效或没有模型的演出配置',key)
    continue
   }
   result[key]=p
  }
 }catch(e){if(e.code!=='ENOENT')warn('跳过模型演出配置',e.message)}
 return result
}
