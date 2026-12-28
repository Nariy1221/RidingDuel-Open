import {report,monitorFailure} from './server/diagnostics.mjs'
import {databaseSources,ensureArtifact} from './tools/verified-download.mjs'
import {prepareScripts} from './tools/scripts.mjs'
import {prepareChinese} from './engine/sync-cn.mjs'
import {mkdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
monitorFailure('【无法启动】请检查游戏本体和运行环境是否完整。')
try{
 process.chdir(fileURLToPath(new URL('.',import.meta.url)))
 const [major,minor]=process.versions.node.split('.').map(Number)
 if(major<22||major===22&&minor<22)throw Error('请安装 Node.js 22.22 或更新版本')
 mkdirSync('.runtime',{recursive:true})
 process.chdir('.runtime')
 const db='https://raw.githubusercontent.com/ProjectIgnis/BabelCDB/59c0a67a6b774af3bd43e506d31ab6946c01124e/'
 console.log('[3/4] 检查决斗卡库与规则脚本…')
 const database=(file,sha,total)=>ensureArtifact(file,databaseSources(db+file),sha,total)
 await database('cards.cdb','5F140D33A3BDAB654B7C8E9764D9C05E4EEBA2AA51A692F823655E467EDAC5C8',7995392)
 await database('cards-unofficial.cdb','07293BEB6D91706B9936D873769AF97E668C38F53EC863EAB1754BBDF388F47F',2228224)
 await prepareScripts()
 await prepareChinese()
 console.log('[4/4] 正在加载决斗引擎，请稍候…')
}catch(error){
 const hint={
  EACCES:'没有读写游戏目录的权限，请将游戏解压到可写目录。',
  EPERM:'文件正在被占用或无权访问，请检查目录权限并关闭重复启动的窗口。',
  ENOSPC:'磁盘空间不足，请清理空间后重试。'
 }[error.code]
 const message=/^(?:主卡库|扩展卡库|规则脚本|请安装 Node\.js)/.test(error.message)?error.message:'无法准备游戏运行环境或决斗数据。'
 report(message,'无法启动。',{advice:hint??(message===error.message?null:'请检查网络、目录权限和离线包是否完整。'),raw:[error]})
 if(process.env.RD_DEV==='1')console.error(error)
 process.exitCode=1
}
