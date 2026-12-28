import {report} from './diagnostics.mjs'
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
  if(error.code!=='ENOENT')report('无法读取怪兽模型目录，请检查素材包的解压位置和读取权限。','部分怪兽可能使用默认外观，不影响对战规则。',{raw:['跳过模型增量目录 '+error.message,error]})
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
   const model=p?.baseModel??+key
   const reason=!/^[1-9]\d{0,8}$/.test(key)?'卡号格式错误':
    !ids.has(model)?'未找到模型':!validateProfile(p,+key)?'配置校验失败':null
   if(reason){
    const detail=reason==='未找到模型'?'未找到可用模型 '+model:reason==='配置校验失败'?'配置未通过校验':reason
    warn('跳过无效或没有模型的演出配置',key,detail,reason)
    continue
   }
   result[key]=p
  }
 }catch(e){if(e.code!=='ENOENT')warn('跳过模型演出配置',e.message,e)}
 return result
}

// A base pack and an overlay may both report the same card. List it once per
// cause, but retain each original warning in order for the diagnostic file.
export function profileReporter(catalog,emit=report){
 const groups=new Map(),raw=[],cards=new Set()
 function warn(message,key,detail,reason=detail){
  if(detail instanceof Error){
   emit('无法读取怪兽演出配置文件。','部分怪兽可能使用默认演出，不影响决斗。',{
    advice:'请检查素材包中的 local/assets/actor-profiles.json。',
    details:[detail instanceof SyntaxError?'文件不是有效的 JSON':detail.code??'配置格式或文件大小不符合要求'],raw:[message+' '+key,detail]})
   return
  }
  raw.push(message+' '+key+'（'+detail+'）')
  if(!groups.has(reason))groups.set(reason,new Set())
  groups.get(reason).add(key)
  cards.add(key)
 }
 function flush(){
  if(!cards.size)return
  const details=[]
  for(const [reason,ids] of groups){
   details.push(reason+'（'+ids.size+'）')
   for(const id of ids){
    const name=catalog[id]?.name||'卡名未知'
    details.push(('  '+id.padEnd(9)+'  '+name).replace(/[\x00-\x1f\x7f]/g,' '))
   }
  }
  emit(cards.size+' 张卡的怪兽演出配置未能加载。','不影响决斗和卡片效果结算，部分怪兽可能使用默认模型、动作或特效。',{
   advice:'请确认素材包与游戏版本配套，并完整解压。',details,raw:raw.splice(0)})
  cards.clear()
  groups.clear()
 }
 return {warn,flush}
}
