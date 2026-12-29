import {join} from 'node:path'
import {lstat,mkdir,writeFile,link,rename,unlink,readdir} from 'node:fs/promises'
import {randomUUID} from 'node:crypto'
import {category} from '../editor/deck-format.mjs'

const limit=5*1024*1024
const downloadHeaders={
 Accept:'image/avif,image/webp,image/png,image/jpeg,image/*,*/*;q=0.8',
 'User-Agent':'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
}
function format(b){
 if(b.length<32)return
 if(b[0]===255&&b[1]===216&&b[2]===255)return 'jpeg'
 if(b.subarray(0,8).equals(Buffer.from('89504e470d0a1a0a','hex')))return 'png'
 if(b.toString('latin1',0,4)==='RIFF'&&b.toString('latin1',8,12)==='WEBP')return 'webp'
}
async function body(stream){
 let size=0
 const parts=[]
 for await(const part of stream){
  if((size+=part.length)>limit)return
  parts.push(part)
 }
 return Buffer.concat(parts)
}
async function downloadImage(url){
 if(!['http:','https:'].includes(url.protocol))return {status:403}
 const r=await fetch(url,{
  redirect:'follow',
  signal:AbortSignal.timeout(15000),
  headers:downloadHeaders
 })
 if(!r.ok){
  await r.body?.cancel()
  return {status:502,upstream:r.status}
 }
 if(Number(r.headers.get('content-length'))>limit){
  await r.body?.cancel()
  return {status:413}
 }
 if(!r.body)return {status:502}
 return {data:await body(r.body)}
}

export function pictureImport(catalog,prints,dir,template,changed,packSource=()=>null){
 const busy=new Set()
 return async(req,res,path)=>{
  const end=status=>res.writeHead(status).end()
  const {host,origin}=req.headers
  if(req.method!=='POST'||!['127.0.0.1','::1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress)||
     !['127.0.0.1','localhost'].some(h=>host===h+':'+req.socket.localPort)||
     origin!=='http://'+host||req.headers['x-card-import']!=='1')return end(403)
  const match=/^\/api\/card-art\/(source|save)\/([1-9]\d{0,9})$/.exec(path)
  if(!match||!category(catalog[match[2]]))return end(400)
  const [,action,id]=match
  const reply=()=>res.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify(prints.sources[id]))
  if(prints.sources[id])return action==='save'?reply():end(409)
  if(busy.has(id)||busy.size>=4)return end(429)
  busy.add(id)
  try{
   let data
   if(action==='source'){
    const customSource=typeof req.headers['x-card-source']==='string'?req.headers['x-card-source'].trim():''
    const source=customSource||template||packSource()
    if(!source?.includes('{id}'))return end(404)
    const url=new URL(source.replaceAll('{id}',id))
    const result=await downloadImage(url)
    if(result.upstream)res.setHeader('X-Image-Status',result.upstream)
    if(result.status)return end(result.status)
    data=result.data
   }else data=await body(req)
   if(!data)return end(413)
   const kind=format(data)
   if(!kind)return end(415)
   if(action==='source')return res.writeHead(200,{'Content-Type':'image/'+kind,'Cache-Control':'no-store'}).end(data)
   await mkdir(dir,{recursive:true})
   if(!(await lstat(dir)).isDirectory())return end(403)
   if((await readdir(dir)).some(n=>n.split('.')[0]===id&&/^\d+\.(jpe?g|png|webp)$/i.test(n)))return end(409)
   const name=id+'.'+(kind==='jpeg'?'jpg':kind),file=join(dir,name)
   const tmp=join(dir,randomUUID()+'.part')
   try{
    await writeFile(tmp,data,{flag:'wx'})
    try{await link(tmp,file)}
    catch(e){
     if(!['EPERM','EXDEV','ENOSYS'].includes(e.code))throw e
     await rename(tmp,file)
    }
   }finally{await unlink(tmp).catch(()=>{})}
   const key='/pics/'+name
   prints.files.set(key,file)
   prints.sources[id]=[key+'?v='+Date.now()]
   changed()
   reply()
  }catch(e){
   const timeout=['AbortError','TimeoutError'].includes(e.name)
   end(timeout?504:e.code==='EEXIST'?409:502)
  }
  finally{busy.delete(id)}
 }
}
