import {report} from './diagnostics.mjs'
import {handView} from '../engine/hand-moves.mjs'
import {journal} from './journal.mjs'
import {mkdir,open,readdir,rename,unlink,writeFile} from 'node:fs/promises'
import {join,isAbsolute} from 'node:path'
import {homedir} from 'node:os'
import {readFileSync} from 'node:fs'
import {openFolder} from './music.mjs'
import {createHash,randomUUID} from 'node:crypto'
import {gzip,gunzip} from 'node:zlib'
import {promisify} from 'node:util'
const compress=promisify(gzip),expand=promisify(gunzip)
const limit=32*1024*1024
const valid=/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/
const suffix='.rdmovie'
export function movies(dir=join(homedir(),'.ridingduel','movies'),showFolder=openFolder){
 if(dir&&!isAbsolute(dir))throw Error('录像目录须为绝对路径')
 const path=id=>join(dir,id+suffix)
 let warning='',saving=0
 const fail=(message,error)=>{
  warning=message
  report('无法完整保存本局录像。','可以继续对战，本局录像可能无法回看。请检查磁盘空间和目录权限。',{raw:[message,error]})
 }
 const config=dir&&join(dir,'recording.json')
 const limits=[0,10,30,50]
 let prefs={enabled:true,keep:0}
 if(config)try{
  const {enabled,keep}=JSON.parse(readFileSync(config,'utf8'))
  if(typeof enabled!=='boolean'||!limits.includes(keep))throw Error('invalid recording settings')
  prefs={enabled,keep}
 }catch(e){
  if(e.code!=='ENOENT'){
   prefs.enabled=false
   warning='录像设置无法读取，已暂停自动录制。请在设置中重新开启。'
   report(warning,'不影响对局或已有录像。',{raw:[e]})
  }
 }
 // Serialize publication, retention and manual changes, including both seats.
 let pending=Promise.resolve()
 function serialize(fn){
  const result=pending.then(()=>fn())
  pending=result.catch(()=>{})
  return result
 }
 async function entries(){
  const files=await readdir(dir,{withFileTypes:true}).catch(e=>{if(e.code==='ENOENT')return [];throw e})
  return files.filter(f=>f.isFile()&&f.name.endsWith(suffix)).map(f=>f.name.slice(0,-suffix.length)).filter(id=>valid.test(id))
 }
 async function library(){
  const list=[]
  for(const id of await entries())list.push(await read(id).catch(()=>({id,broken:true})))
  return list.sort((a,b)=>(b.ended||0)-(a.ended||0))
 }
 async function snapshot(ids){
  ids=(ids??await entries()).sort()
  const revision=createHash('sha256').update(JSON.stringify([prefs,ids])).digest('hex')
  return {...prefs,count:ids.length,revision}
 }
 async function remove(ids){
  for(const id of ids)await unlink(path(id)).catch(e=>{if(e.code!=='ENOENT')throw e})
 }
 async function trim(){
  if(prefs.keep)await remove((await library()).slice(prefs.keep).map(m=>m.id))
 }
 async function change(req,reply,action){
  const ids=await entries()
  const state=await snapshot(ids)
  if(req.headers['if-match']!==state.revision)return reply(409,{error:'录像或设置已变化，请刷新后重新确认。'})
  if(action==='clear'){
   if(req.headers['x-confirm-delete']!=='yes')return reply(400,{error:'请确认清空录像。'})
   await remove(ids)
  }else{
   const next={...prefs}
   if(action==='on'||action==='off')next.enabled=action==='on'
   else if(limits.some(v=>action===String(v)))next.keep=Number(action)
   else return reply(400,{error:'保留场数无效。'})
   const reduced=next.keep!==prefs.keep&&next.keep>0
   if(reduced&&state.count>next.keep&&req.headers['x-confirm-delete']!=='yes')return reply(400,{error:'请确认清理旧录像。'})
   await mkdir(dir,{recursive:true,mode:0o700})
   const tmp=config+'.'+randomUUID()+'.part'
   try{
    await writeFile(tmp,JSON.stringify(next),{flag:'wx',mode:0o600})
    await rename(tmp,config)
   }catch(e){await unlink(tmp).catch(()=>{});throw e}
   prefs=next
   if(warning.startsWith('录像设置无法读取'))warning=''
   if(reduced)await trim()
  }
  return reply(200,await snapshot())
 }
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
   await serialize(async()=>{
    await rename(temp,path(meta.id))
    try{await trim()}catch(e){
     warning='本局已保存，部分旧录像未能清理。'
     report(warning,'不影响对局，请检查录像目录权限。',{raw:[e]})
    }
   })
  }catch(error){await unlink(temp).catch(()=>{});fail('录像保存失败，请检查本机目录和磁盘空间',error)}
  finally{saving--}
 }
 function begin({world,cpu,first,track,names,version,countdown,controls=()=>[],now=()=>performance.now()}){
  if(!dir||!prefs.enabled)return null
  const id=randomUUID(),started=Date.now(),frames=[]
  let bytes=0,last=-1,closed=false
  const zero=now(),path=[],passes=[],voices=[[],[]],active=[new Map(),new Map()]
  let stopped=null,paused=0,launch=null,crossing=null
  const elapsed=()=>Math.max(0,Math.round((stopped??now())-zero-paused))
  function sample(race,pass,at=path.length?elapsed():0){
   if(closed||!countdown)return
   const inputs=controls()
   const row=[at,...race.map((r,p)=>[r.meters,r.speed,r.x,r.steer||0,+!!r.brake,r.contact||0,r.impact||'',r.kick||0,r.change||0,+!!inputs[p]?.gas,+!!inputs[p]?.manual])]
   if(pass)passes.push([at,pass])
   if(path.at(-1)?.[0]===at)path.pop()
   bytes+=JSON.stringify(row).length+1
   if(bytes>limit-65536){closed=true;path.length=frames.length=0;fail('轨迹超出本局录像容量，对局不受影响','bytes='+bytes+' limit='+(limit-65536));return}
   path.push(row)
  }
  return {id,sample,
   cue(p,m,sounds){
    if(closed||!countdown||!Number.isSafeInteger(m.n)||m.n<0)return
    if(m.end){
     const row=active[p].get(m.n)
     if(row)row[2]=Math.min(row[2],Math.max(0,elapsed()-row[0]))
     active[p].delete(m.n)
    }else if(voices[p].length<4096&&sounds.includes(m.key)&&Number.isFinite(m.delay)&&m.delay>=0&&m.delay<=5000&&Number.isFinite(m.duration)&&m.duration>0&&m.duration<=60000){
     const row=[elapsed()+Math.round(m.delay),m.key,Math.round(m.duration),m.bump?1:0]
     voices[p].push(row);active[p].set(m.n,row)
    }
   },
   pause(){if(stopped===null)stopped=now()},
   resume(){if(stopped!=null){paused+=now()-stopped;stopped=null}},
   launch(){launch=elapsed()},
   gate(winner,fraction,dt,race,atGate){
    first=winner
    const end=elapsed()
    crossing=Math.max(launch,end-Math.round((1-fraction)*dt*1000))
    // Keep integer timestamps ordered when a crossing rounds onto a tick.
    if(atGate&&crossing>(path.at(-1)?.[0]??0)&&crossing<end)sample(atGate,null,crossing)
    sample(race,null,end)
   },
   append(duel,seq,stage,race,events,lines){
   if(closed||last===seq)return
   try{
    last=seq
    const views=[0,1].map(p=>{
     const {prompt,events,history,...rest}=duel.view(p)
     return {...rest,...handView(duel,p)}
    })
    const at=elapsed()
    sample(race)
    if(closed)return
    const row=JSON.stringify({seq,race,events,lines,views,...(countdown?{at}:{})})
    bytes+=Buffer.byteLength(row)+1
    if(bytes>limit-65536||frames.length>=5000)throw Error('bytes='+bytes+' frames='+frames.length)
    frames.push(row)
    if(stage==='end'){
     closed=true
     const full=countdown&&crossing!=null&&launch!=null
     const timing=full?{countdown,launch,crossing,duration:at}:null
     const meta={id,started,ended:Date.now(),schema:full?2:1,world,cpu,first,names,version,track:track.name.slice(0,64),steps:frames.length+(full?3:0),turns:views[0].turn,winner:views[0].winner,...timing}
     const content='{"track":'+JSON.stringify(track)+',"frames":['+frames.join(',')+']'+(full?',"path":'+JSON.stringify(path)+',"passes":'+JSON.stringify(passes)+',"voices":'+JSON.stringify(voices):'')+'}'
     frames.length=path.length=0
     if(Buffer.byteLength(content)>limit)throw Error('bytes='+Buffer.byteLength(content)+' limit='+limit)
     void save(meta,content)
    }
   }catch(error){closed=true;frames.length=0;fail('本局录像超出容量或记录失败，对局不受影响',error)}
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
   if(![1,2].includes(meta.schema)||meta.id!==id)throw Error()
   if(seat==null)return meta
   if((await h.stat()).size>limit+65536)throw Error()
   const data=JSON.parse(await expand((await h.readFile()).subarray(n+1),{maxOutputLength:limit}))
   if(meta.schema===2){
    const {path}=data
    if(!path?.length||path[0][0]!==0||!data.frames.length||data.frames[0].at<meta.crossing)throw Error()
    const intro=['count','race','gate'].map((kind,i)=>({
     intro:kind,at:[0,meta.launch,Math.max(meta.launch,meta.crossing-1200)][i],
     seq:i-5,events:[{kind}],views:[{turn:0},{turn:0}]
    }))
    data.frames.unshift(...intro)
   }
   if(!data.frames.length||data.frames.length!==meta.steps)throw Error()
   const voices=data.voices?.[seat]?.length?data.voices[seat]:data.voices?.[1-seat]
   // Rebuild the same public journal as sync() for both archive versions.
   // Send each entry once, with a prefix boundary for seeking to any frame.
   const record=journal()
   let history=[]
   const frames=data.frames.map(({views,...row})=>{
    if(!row.intro)history=record({...views[0],events:row.events})
    return {...row,game:views[seat],historyEnd:history.length}
   })
   return {meta,track:data.track,voices,path:data.path,passes:data.passes,frames,history}
  }finally{await h.close()}
 }
 async function api(req,res,url,port){
  const reply=(code,data)=>res.writeHead(code,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','Cross-Origin-Resource-Policy':'same-origin'}).end(JSON.stringify(data))
  const host=req.headers.host
  if(!['127.0.0.1','localhost'].some(h=>host===h+':'+port)||req.headers['x-local-replay']!=='1'||(req.headers.origin&&req.headers.origin!=='http://'+host))return reply(403,{error:'仅限本机访问'})
  if(!dir)return reply(503,{error:'本服务已关闭自动录播'})
  if(url.startsWith('/api/replays/settings')){
   const action=url.split('/')[4]
   try{
    if(url==='/api/replays/settings'&&req.method==='GET')return reply(200,await serialize(snapshot))
    if(req.method!=='POST'||req.headers.origin!=='http://'+host||
       !['127.0.0.1','::1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress))return reply(403,{error:'仅限本机操作'})
    if(!action||url!=='/api/replays/settings/'+action)return reply(400,{error:'操作无效'})
    if(action==='folder'){
     await mkdir(dir,{recursive:true,mode:0o700})
     await showFolder(dir)
     return reply(200,{ok:true})
    }
    return await serialize(()=>change(req,reply,action))
   }catch(e){
    const error=action==='folder'?'无法打开录像目录。':'操作未完整执行，请检查目录权限并刷新。'
    report(error,'不影响对局。',{raw:[e]})
    return reply(500,{error})
   }
  }
  try{
   if(url==='/api/replays'&&req.method==='GET'){
    return reply(200,{list:await serialize(library),warning,saving,...prefs})
   }
   const m=/^\/api\/replays\/([^/]+)(?:\/([01]))?$/.exec(url)
   if(!m||!valid.test(m[1]))return reply(400,{error:'录像编号无效'})
   if(req.method==='DELETE'&&!m[2]&&req.headers.origin==='http://'+host){
    await serialize(()=>unlink(path(m[1])));return reply(200,{ok:true})
   }
   if(req.method==='GET'&&m[2])return reply(200,await read(m[1],+m[2]))
   return reply(405,{error:'操作不可用'})
  }catch(e){return reply(404,{error:e.code==='ENOENT'?'录像不存在或已删除':'录像损坏、格式不兼容或目录不可读'})}
 }
 return {begin,api}
}
