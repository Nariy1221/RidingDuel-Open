import {report} from './diagnostics.mjs'
import {readdirSync,lstatSync,createReadStream} from 'node:fs'
import {mkdir,writeFile,unlink,link,lstat} from 'node:fs/promises'
import {randomUUID} from 'node:crypto'
import {execFile} from 'node:child_process'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {pipeline} from 'node:stream'

const order=new Intl.Collator('zh-CN',{numeric:true})
const maxSize=64*1024*1024
export function openFolder(dir){
 const [exe,args]=process.platform==='win32'?['explorer.exe',[dir]]:[process.platform==='darwin'?'open':'xdg-open',[dir]]
 return new Promise((resolve,reject)=>execFile(exe,args,{windowsHide:true},err=>{
  // Explorer can hand off to the running shell and return 1.
  if(err&&!(process.platform==='win32'&&err.code===1))reject(err)
  else resolve()
 }))
}
async function manage(req,res,dir,url,open){
 const end=status=>res.writeHead(status).end()
 const {host,origin}=req.headers
 if(req.method!=='POST'||!['127.0.0.1','::1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress)||
    !['127.0.0.1','localhost'].some(h=>host===h+':'+req.socket.localPort)||
    origin!=='http://'+host||req.headers['x-local-music']!=='1')return end(403)
 try{
  await mkdir(dir,{recursive:true})
  if(!(await lstat(dir)).isDirectory())return end(403)
  if(url==='/music/open'){await open(dir);return end(204)}
  const size=Number(req.headers['content-length'])
  if(!Number.isSafeInteger(size)||size<4||size>maxSize)return end(413)
  let name
  try{name=decodeURIComponent(req.headers['x-music-name']||'')}catch{return end(400)}
  if(!/^[^<>:"/\\|?*\x00-\x1f]{1,150}\.mp3$/i.test(name)||/^(?:con|aux|nul|prn|com\d|lpt\d) *\./i.test(name))return end(400)
  const chunks=[]
  for await(const chunk of req)chunks.push(chunk)
  const data=Buffer.concat(chunks)
  if(data.length!==size||!(data.toString('ascii',0,3)==='ID3'||data[0]===255&&(data[1]&0xe6)===0xe2))return end(415)
  // Publish only complete files. Never replace an existing track.
  const temp=join(dir,randomUUID()+'.part')
  try{
   await writeFile(temp,data,{flag:'wx'})
   await link(temp,join(dir,name))
  }finally{await unlink(temp).catch(()=>{})}
  end(201)
 }catch(e){end(e.code==='EEXIST'?409:500)}
}
export function musicHandler(dir=fileURLToPath(new URL('../assets/music/',import.meta.url)),open=openFolder){
  const files=new Map()
  return (req,res,url)=>{
    res.setHeader('Cache-Control','no-store')
    if(url==='/music/open'||url==='/music/import')return manage(req,res,dir,url,open)
    if(url==='/music.json'){
      files.clear()
      try{
        const names=readdirSync(dir,{withFileTypes:true})
          .filter(e=>e.isFile() && /\.mp3$/i.test(e.name)).map(e=>e.name).sort(order.compare)
        for(const name of names)files.set('/music/'+encodeURIComponent(name),join(dir,name))
      }catch(e){if(e.code!=='ENOENT')report('无法读取背景音乐目录。','不影响对战。要播放音乐，请检查 assets/music 的读取权限。',{raw:['Music directory: '+e.code,e]})}
      res.writeHead(200,{'Content-Type':'application/json'})
      return res.end(JSON.stringify([...files.keys()]))
    }
    const path=files.get(url)
    const stat=path && lstatSync(path,{throwIfNoEntry:false})
    if(!stat?.isFile() || !stat.size)return res.writeHead(404).end()
    const size=stat.size, range=req.headers.range
    let start=0,end=size-1
    res.setHeader('Accept-Ranges','bytes')
    if(range){
      const m=/^bytes=(\d*)-(\d*)$/.exec(range)
      if(!m || (!m[1]&&!m[2]))return res.writeHead(416,{'Content-Range':'bytes */'+size}).end()
      start=m[1]?Number(m[1]):Math.max(0,size-Number(m[2]))
      if(m[1]&&m[2])end=Math.min(end,Number(m[2]))
      if(start>end)return res.writeHead(416,{'Content-Range':'bytes */'+size}).end()
      res.setHeader('Content-Range','bytes '+start+'-'+end+'/'+size)
    }
    res.writeHead(range?206:200,{'Content-Type':'audio/mpeg','Content-Length':end-start+1})
    if(req.method==='HEAD')return res.end()
    pipeline(createReadStream(path,{start,end}),res,()=>{})
  }
}
