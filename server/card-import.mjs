import {join} from 'node:path'
import {lstat,mkdir,writeFile,link,unlink,readdir} from 'node:fs/promises'
import {randomUUID} from 'node:crypto'
import {category} from '../editor/deck-format.mjs'

const limit=5*1024*1024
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
// Only the local operator supplies a source. Never accept URLs or paths from the page.
export function pictureImport(catalog,prints,dir,template,changed){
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
    if(!template?.includes('{id}'))return end(404)
    const url=new URL(template.replaceAll('{id}',id))
    if(url.protocol!=='https:'&&!(url.protocol==='http:'&&url.hostname==='127.0.0.1'))return end(403)
    const r=await fetch(url,{signal:AbortSignal.timeout(15000),redirect:'error'})
    if(!r.ok){await r.body?.cancel();return end(502)}
    data=await body(r.body)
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
    await link(tmp,file)
   }finally{await unlink(tmp).catch(()=>{})}
   const key='/pics/'+name
   prints.files.set(key,file)
   prints.sources[id]=[key+'?v='+Date.now()]
   changed()
   reply()
  }catch(e){end(e.code==='EEXIST'?409:502)}
  finally{busy.delete(id)}
 }
}
