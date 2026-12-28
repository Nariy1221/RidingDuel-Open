import {appendFileSync,mkdirSync} from 'node:fs'
import {format} from 'node:util'
import {isMainThread} from 'node:worker_threads'

// One CMD invocation spans the offline check, setup and server processes.
// Never depend on cwd (the engine and server both change it).
const direct=/[\\/](?:server[\\/]server|setup)\.mjs$/i.test(process.argv[1]??'')
const id=process.env.RD_RUN_ID??(direct?String(Date.now()):null)
const dir=new URL('../logs/',import.meta.url)
const file=isMainThread&&/^\d{1,16}$/.test(id??'')?'start-'+id+'.log':null
let announced=false,failed=false

export function record(text){
 if(!file||failed)return
 try{
  mkdirSync(dir,{recursive:true})
  appendFileSync(new URL(file,dir),'['+new Date().toISOString()+'] '+text+'\n','utf8')
 }catch(error){
  failed=true
  console.warn('【问题】无法写入诊断日志。\n【影响】不影响游戏，请截图保留窗口信息。\n【错误详情】'+(error.code??error.name))
 }
}

export function logLocation(){
 if(file&&!failed&&!announced){
  announced=true
  console.warn('【本次日志】游戏目录下的 logs/'+file)
 }
}

// Never discard original diagnostics, including duplicates and nested causes.
// If the file is unavailable, the terminal is the only remaining record.
export function original(...raw){
 if(!isMainThread||!raw.length)return
 const text='【原始报错】\n'+raw.map(x=>format(x)).join('\n')
 record(text)
 if(!file||failed)console.warn(text)
}

export function report(problem,impact,{advice,details=[],raw=[]}={}){
 if(!isMainThread)return
 const lines=['【问题】'+problem,'【影响】'+impact]
 if(advice)lines.push('【建议】'+advice)
 const info=details.length?details:[...new Set(raw.filter(x=>x instanceof Error&&x.code).map(x=>x.code))]
 if(info.length)lines.push('【错误详情】',...info)
 const text=lines.join('\n')
 console.warn(text)
 record(text)
 original(...raw)
 logLocation()
}

export function monitorFailure(impact){
 if(!isMainThread)return
 // Observe only. Preserve Node's nonzero exit and native failure handling.
 process.once('uncaughtExceptionMonitor',error=>report('程序发生未处理的错误。',impact,{raw:[error]}))
}
