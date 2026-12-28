import {report} from '../server/diagnostics.mjs'
// Cache text only. Keep the same format as sync-cn.py and local packs.
import {download} from '../tools/download.mjs'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {existsSync,mkdirSync,writeFileSync,renameSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'

const win=process.platform==='win32'
const folder=fileURLToPath(new URL('./cache/',import.meta.url))
const out=join(folder,'cn.json')
function get(name){
 return execFileSync(win?'curl.exe':'curl',['-fsSL','--connect-timeout','5','--max-time','25','--max-filesize','32000000','https://ygocdb.com/api/v0/'+name],{maxBuffer:32000000})
}
export async function syncChinese(){
 mkdirSync(folder,{recursive:true})
 console.log('准备中文卡片文字（百鸽）')
 const md5=get('cards.zip.md5').toString().trim().replaceAll('"','').toLowerCase()
 if(!/^[a-f0-9]{32}$/.test(md5))throw Error('无效校验值')
 const zip=join(folder,'cards.zip')
 await download('https://ygocdb.com/api/v0/cards.zip',zip,{timeout:25,limit:32000000})
 const raw=execFileSync(win?'tar.exe':'unzip',win?['-xOf',zip,'cards.json']:['-p',zip,'cards.json'],{maxBuffer:128000000})
 if(createHash('md5').update(raw).digest('hex')!==md5)throw Error('文字校验失败')
 const cards={}
 for(const row of Object.values(JSON.parse(raw))){
  if(!Number.isInteger(row.id)||row.id<=0)continue
  const names=[...new Set(['cn_name','sc_name','md_name','nwbbs_n','cnocg_n'].map(k=>row[k]?.trim()).filter(Boolean))]
  const desc=row.text?.desc?.replaceAll('\r','').trim()
  if(names.length&&desc)cards[row.id]=[names,desc]
 }
 const count=Object.keys(cards).length
 if(count<10000||!cards[11069680])throw Error('中文卡片数据不完整')
 writeFileSync(out+'.part',JSON.stringify({md5,cards}))
 renameSync(out+'.part',out)
 console.log('中文卡片文字已更新',count)
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 try{await syncChinese()}catch(e){console.warn(e.message);process.exitCode=1}
}
export async function prepareChinese(){
 if(process.env.RD_CN==='0'||existsSync(out)||existsSync(join(folder,'.attempted'))||
    (process.env.RD_PACK&&existsSync(join(process.env.RD_PACK,'local/cache/cn.json'))))return
 try{await syncChinese()}catch(e){
  report('中文卡片资料未更新。','不影响对战。已使用内置预组摘要，部分卡片可能显示英文。',{raw:['中文资料未更新，可运行 node engine/sync-cn.mjs 重试。',e]})
  try{writeFileSync(join(folder,'.attempted'),'1')}catch{}
 }
}
