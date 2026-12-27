import {mkdir,open,readdir,rename,unlink} from 'node:fs/promises'
import {join,isAbsolute} from 'node:path'
import {homedir} from 'node:os'
import {randomUUID} from 'node:crypto'
import {gzip,gunzip} from 'node:zlib'
import {promisify} from 'node:util'
const compress=promisify(gzip),expand=promisify(gunzip)
const limit=32*1024*1024
const valid=/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/
const suffix='.rdmovie'
export function movies(dir=join(homedir(),'.ridingduel','movies')){
 if(dir&&!isAbsolute(dir))throw Error('录像目录须为绝对路径')
 const path=id=>join(dir,id+suffix)
 let warning='',saving=0
 const fail=message=>{warning=message;console.warn(message)}
 async function save(meta,content){
  const temp=path(meta.id)+'.part'
  saving++
  try{
   await mkdir(dir,{recursive:true,mode:0o700})
   const body=await compress(content,{level:3})
   const header=Buffer.from(JSON.stringify(meta)+'\n')
   if(header.length>2048)throw Error()
   const h=await open(temp,'wx',0o600)
   try{await h.writeFile(Buffer.concat([header,body]))}finally{await h.close()}
   await rename(temp,path(meta.id))
  }catch{await unlink(temp).catch(()=>{});fail('录像保存失败，请检查本机目录和磁盘空间')}
  finally{saving--}
 }
 function begin({world,cpu,first,track,names,version}){
  if(!dir)return null
  const id=randomUUID(),started=Date.now(),frames=[]
  let bytes=0,last=-1,closed=false
  return {id,append(duel,seq,stage,race,events,lines){
   if(closed||last===seq)return
   try{
    last=seq
    const views=[0,1].map(p=>{
     const {prompt,events,history,...rest}=duel.view(p)
     return rest
    })
    const row=JSON.stringify({seq,race,events,lines,views})
    bytes+=Buffer.byteLength(row)+1
    if(bytes>limit-65536||frames.length>=5000)throw Error()
    frames.push(row)
    if(stage==='end'){
     closed=true
     const meta={id,started,ended:Date.now(),schema:1,world,cpu,first,names,version,track:track.name.slice(0,64),steps:frames.length,turns:views[0].turn,winner:views[0].winner}
     const content='{"track":'+JSON.stringify(track)+',"frames":['+frames.join(',')+']}'
     frames.length=0
     if(Buffer.byteLength(content)>limit)throw Error()
     void save(meta,content)
    }
   }catch{closed=true;frames.length=0;fail('本局录像超出容量或记录失败，对局不受影响')}
  }}
 }
 async function read(id,seat){
  const h=await open(path(id),'r')
  try{
   const buf=Buffer.alloc(2048)
   await h.read(buf,0,2048,0)
   const n=buf.indexOf(10)
   if(n<0)throw Error()
   const meta=JSON.parse(buf.subarray(0,n))
   if(meta.schema!==1||meta.id!==id)throw Error()
   if(seat==null)return meta
   if((await h.stat()).size>limit+65536)throw Error()
   const data=JSON.parse(await expand((await h.readFile()).subarray(n+1),{maxOutputLength:limit}))
   if(!data.frames.length||data.frames.length!==meta.steps)throw Error()
   return {meta,track:data.track,frames:data.frames.map(({views,...row})=>({...row,game:views[seat]}))}
  }finally{await h.close()}
 }
 async function api(req,res,url,port){
  const reply=(code,data)=>res.writeHead(code,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','Cross-Origin-Resource-Policy':'same-origin'}).end(JSON.stringify(data))
  const host=req.headers.host
  if(!['127.0.0.1','localhost'].some(h=>host===h+':'+port)||req.headers['x-local-replay']!=='1'||(req.headers.origin&&req.headers.origin!=='http://'+host))return reply(403,{error:'仅限本机访问'})
  if(!dir)return reply(503,{error:'本服务已关闭自动录播'})
  try{
   if(url==='/api/replays'&&req.method==='GET'){
    const ids=(await readdir(dir,{withFileTypes:true}).catch(e=>{if(e.code==='ENOENT')return [];throw e})).filter(f=>f.isFile()&&f.name.endsWith(suffix)).map(f=>f.name.slice(0,-suffix.length)).filter(id=>valid.test(id))
    const list=[]
    for(const id of ids)list.push(await read(id).catch(()=>({id,broken:true})))
    return reply(200,{list:list.sort((a,b)=>(b.ended||0)-(a.ended||0)),warning,saving})
   }
   const m=/^\/api\/replays\/([^/]+)(?:\/([01]))?$/.exec(url)
   if(!m||!valid.test(m[1]))return reply(400,{error:'录像编号无效'})
   if(req.method==='DELETE'&&!m[2]&&req.headers.origin==='http://'+host){
    await unlink(path(m[1]));return reply(200,{ok:true})
   }
   if(req.method==='GET'&&m[2])return reply(200,await read(m[1],+m[2]))
   return reply(405,{error:'操作不可用'})
  }catch(e){return reply(404,{error:e.code==='ENOENT'?'录像不存在或已删除':'录像损坏、格式不兼容或目录不可读'})}
 }
 return {begin,api}
}
