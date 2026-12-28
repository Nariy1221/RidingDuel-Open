import {report,original} from '../server/diagnostics.mjs'
import {createHash,randomUUID} from 'node:crypto'
import {mkdirSync,readFileSync,renameSync,rmSync,writeFileSync,statSync} from 'node:fs'
import {homedir} from 'node:os'
import {join} from 'node:path'
import {download} from './download.mjs'

const cacheDir=join(process.env.LOCALAPPDATA||process.env.XDG_CACHE_HOME||join(homedir(),'.cache'),'RidingDuel-Open')
export function databaseSources(url){
 const cdn=url.replace('raw.githubusercontent.com/ProjectIgnis/BabelCDB/','cdn.jsdelivr.net/gh/ProjectIgnis/BabelCDB@')
 const compressed=cdn.replace('cdn.jsdelivr.net','fastly.jsdelivr.net')
 return process.env.RD_SOURCE==='official'?[url,compressed,cdn]:[compressed,url,cdn]
}

export async function ensureArtifact(file,urls,sha,total,{cache,interval=3000}={}){
 const db=file.endsWith('.cdb')
 const label=db?(file==='cards-unofficial.cdb'?'扩展卡库':'主卡库')+' ('+file+')':'规则脚本 (scripts.tar.gz)'
 cache??=join(cacheDir,db?'databases':'scripts')
 const key=sha.toLowerCase(),saved=join(cache,key+(db?'.cdb':'.tar.gz'))
 const prefix=file+'.'+randomUUID()
 function checked(path){
  try{
   if(statSync(path).size!==total)return
   const data=readFileSync(path)
   if(createHash('sha256').update(data).digest('hex')===key)return data
  }catch{}
 }
 function install(path,data){
  const tmp=path+'.'+randomUUID()+'.part'
  try{writeFileSync(tmp,data);renameSync(tmp,path)}
  finally{rmSync(tmp,{force:true})}
 }
 const local=checked(file),cached=checked(saved)
 if(!local&&cached){
  install(file,cached)
  console.log('已复用本机'+label)
  return
 }
 if(!local&&process.env.RD_OFFLINE==='1')throw Error(label+' 缺失或损坏，请重新解压离线依赖包。')
 if(!local)console.log('准备决斗依赖',label,db?'（进度及速度按解压后数据计算）':'')
 const data=local||await fastest()
 if(!local)install(file,data)
 console.log('已校验',label)
 if(!cached){
  try{mkdirSync(cache,{recursive:true});install(saved,data)}
  catch(error){report('无法保存 '+label+' 的共享缓存。','本次可以继续，下次安装可能需要重新下载。',{raw:['无法写入共享缓存，本次使用项目内卡库。',error]})}
 }

 // Keep a slow transfer alive until another source actually passes the hash check.
 async function fastest(){
  const controller=new AbortController()
  const gates=urls.map(()=>Promise.withResolvers())
  const unavailable=new Set()
  const received=urls.map(()=>0)
  gates[0].resolve()
  const jobs=urls.map(async (url,i)=>{
   await gates[i].promise
   const {signal}=controller
   signal.throwIfAborted()
   const part=prefix+'.'+i+'.part'
   const next=gates[i+1]
   console.log((i?'\n启用备用源 ':'下载源 ')+new URL(url).host)
   let previous=0
   const timer=next&&setInterval(()=>{
    if(received[i]-previous<interval*512*1024/1000){
     clearInterval(timer)
     next.resolve()
    }
    previous=received[i]
   },interval)
   try{
    // Older Windows curl builds may lack gzip support. Keep a plain fallback.
    const compressed=db&&new URL(url).hostname!=='cdn.jsdelivr.net'
    await download(url,part,{total,compressed,signal,onProgress(bytes,done){
     received[i]=bytes
     return !signal.aborted&&(done||received.indexOf(Math.max(...received))===i)
    }})
    const valid=checked(part)
    if(!valid)throw Error(file+' 校验失败')
    return valid
   }catch(err){
    received[i]=-1
    if(!signal.aborted){
     const host=new URL(url).host
     unavailable.add(host)
     original(file+' '+host,err)
     next?.resolve()
    }
    throw err
   }finally{
    clearInterval(timer)
    rmSync(part,{force:true})
   }
  })
  try{
   const result=await Promise.any(jobs)
   if(unavailable.size)report(label+' 已从其他来源下载成功。','不影响游玩，无需重试。',{details:['未成功的下载源  '+[...unavailable].join('、')]})
   return result
  }
  catch(cause){throw Error(label+' 所有来源均失败，请检查网络与目录写入权限后重试。',{cause})}
  finally{
   controller.abort()
   for(const gate of gates)gate.resolve()
   await Promise.allSettled(jobs)
  }
 }
}
