import {report} from './diagnostics.mjs'
import {readdirSync,lstatSync,createReadStream} from 'node:fs'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {pipeline} from 'node:stream'

const order=new Intl.Collator('zh-CN',{numeric:true})
export function musicHandler(dir=fileURLToPath(new URL('../assets/music/',import.meta.url))){
  const files=new Map()
  return (req,res,url)=>{
    res.setHeader('Cache-Control','no-store')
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
