import {reviewList} from '../client/review-list.mjs'
import {decodeRide} from '../client/movie-motion.mjs'
import {createHash} from 'node:crypto'
import {parseArgs,isDeepStrictEqual} from 'node:util'
import {existsSync,readFileSync,writeFileSync,statSync,mkdirSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {spawnSync} from 'node:child_process'
import {actions,checks,presets,normalize,reviewTask} from '../client/agent-task.mjs'
console.log=console.error
const root=fileURLToPath(new URL('../',import.meta.url))
function check(ok,msg){if(!ok)throw Error(msg)}
function read(file,max=65536){
 check(file&&statSync(file).size<=max,'缺少文件或文件太大')
 return readFileSync(file)
}
const parse=b=>JSON.parse(Buffer.from(b).toString('utf8').replace(/^\uFEFF/,''))
async function diagnostic(file,previous){
 const {unzipSync}=await import('three/addons/libs/fflate.module.js')
 const seen=new Set()
 const entries=unzipSync(read(file,2097152),{filter:e=>{
  if(!['summary.json','batch.json','client.json','scene.json','review.json','movie.json','previous-scene.json','previous.json'].includes(e.name))return false
  check(!seen.has(e.name)&&e.originalSize<=524288,'诊断条目过大或重复')
  seen.add(e.name);return true
 }})
 const get=k=>entries[k]&&parse(entries[k])
 const s=get('summary.json')
 check(s?.schema===2,'无法识别诊断包')
 const info=previous?get('previous.json'):get('client.json')
 check(info,'缺少诊断记录')
 const scene=get(previous?'previous-scene.json':'scene.json')
 return {version:(previous?info:s).build?.version,previous,scene,batch:previous?undefined:get('batch.json'),movie:previous?info.movie:get('movie.json'),review:previous?undefined:get('review.json'),position:info.events?.findLast(e=>e.event==='lab-position')?.data,errors:info.errors?.length,errorFrames:info.errors?.slice(-4).map(e=>({name:e.name,frames:e.frames})),events:info.events?.slice(-12).map(e=>e.event),actions:info.actions?.slice(-8).map(a=>a[1])}
}
function compare(a,b){
 check(a?.schema===1&&b?.schema===1&&a.task&&a.samples?.length&&a.samples.length===b.samples?.length&&isDeepStrictEqual(a.task,b.task)&&isDeepStrictEqual(a.viewport,b.viewport),'任务、视口或采样不一致')
 const delta=(x,y)=>x==null||y==null?null:+(y-x).toFixed(3)
 const frames=a.samples.map((s,i)=>{
  const t=b.samples[i]
  check(s.ms===t.ms,'采样时间不一致')
  const shift=[]
  let layoutChanged=s.objects.length!==t.objects.length
  for(const o of s.objects){
   const q=t.objects.find(q=>q.slot===o.slot)
   if(!q||q.sockets.length!==o.sockets.length){layoutChanged=true;continue}
   o.sockets.forEach((p,j)=>shift.push(Math.hypot(...p.map((v,k)=>v-q.sockets[j][k]))))
  }
  const x=a.images?.[i],y=b.images?.[i]
  return {ms:s.ms,calls:delta(s.calls,t.calls),triangles:delta(s.triangles,t.triangles),textures:delta(s.textures,t.textures),hitChanged:t.hit!==s.hit,layoutChanged,maxSocketShift:shift.length?+Math.max(...shift).toFixed(4):null,imageChanged:x&&y?x.sha256!==y.sha256:null}
 })
 return {ok:a.ok&&b.ok,labels:[a.label,b.label],builds:[a.build,b.build],browsers:[a.browser,b.browser],p95:delta(a.performance?.p95,b.performance?.p95),cpuP95:delta(a.performance?.cpuP95,b.performance?.cpuP95),impactMs:delta(a.impactMs,b.impactMs),frames}
}
async function duel(input){
 const {practice}=await import('../server/practice.mjs')
 const {Duel}=await import('../engine/engine.mjs')
 const {first,setup}=practice(input)
 const answers=input.answers??[]
 check(Array.isArray(answers)&&answers.length<=100,'最多 100 步')
 const d=new Duel(first,2,false,[],{setup,preview:true})
 try{
  for(const [i,a] of answers.entries())check(d.answer(a.seat,a.choice),'无效应答 '+i)
  const v=d.view(0)
  return {ok:!d.errors?.length,errors:d.errors?.length,steps:answers.length,actor:d.actor,winner:d.winner,options:d.prompt?.rows?.length,sides:v.sides.map(s=>({lp:s.lp,field:s.field.map(c=>c?.code??0)}))}
 }finally{d.destroy()}
}
async function main(){
 const options=Object.fromEntries(['step','seat','ms','label','pack','port','out','code','target-code','track','action','camera','speed','meters','at','frames','max-calls','max-p95','rider','checks','find'].map(k=>[k,{type:'string'}]))
 for(const k of ['review','browser','bare','previous','no-images','overlay','help'])options[k]={type:'boolean'}
 const {values:v,positionals:[cmd,...args]}=parseArgs({options,allowPositionals:true})
 const [file]=args
 if(!cmd||v.help||cmd==='help')return {commands:['review 清单.json 或反馈.zip --port 21142','replay [诊断.zip 或录像编号] --port 21142 [--step 0 --seat 0]','link rig --port 21142 --ms 2490','link 诊断.zip --review --port 21142','list [--find 关键词]','presets','scene [预设] --track classic --code 44508094 --target-code 99585850 --action attack --at 0,500 --out ../task.json','validate 预设或文件 ...','run 预设或文件 ... --browser [--port 21142] [--out 新目录] [--no-images]','inspect 诊断.zip [--previous]','duel sample [--out ../trial.json] 或 duel 练习.json','compare 旧结果.json 新结果.json'],presets:Object.keys(presets),actions,checks,options:Object.keys(options)}
 if(cmd==='compare')return compare(...args.map(f=>parse(read(f,32*1024*1024))))
 if(cmd==='inspect')return diagnostic(file,!!v.previous)
 if(cmd==='replay'){
  check(/^\d+$/.test(v.port)&&+v.port>0&&+v.port<=65535,'请指定录像服务端口 --port')
  const origin='http://127.0.0.1:'+Number(v.port)
  async function api(path){
   const response=await fetch(origin+'/api/replays'+path,{headers:{'X-Local-Replay':'1'},redirect:'error',signal:AbortSignal.timeout(12000)})
   const data=await response.json()
   check(response.ok,data.error)
   return data
  }
  if(!file)return api('')
  const ref=file.endsWith('.zip')?(await diagnostic(file,!!v.previous)).movie:{id:file}
  check(/^[a-f0-9-]{36}$/.test(ref?.id),'没有可用的录像编号')
  const seat=Number(v.seat??ref.seat??0)
  check(seat===0||seat===1,'视角无效')
  const {meta,frames}=await api('/'+ref.id+'/'+seat)
  const step=Number(v.step??ref.step??(ref.seq==null?0:frames.findIndex(f=>f.seq===ref.seq)))
  check(Number.isInteger(step)&&frames[step],'找不到对应的决斗步骤')
  const ms=Number(v.ms??(v.step==null?ref.ms:0)??0)
  check(Number.isInteger(ms)&&ms>=0&&ms<=3600000,'时间超出范围')
  const events=frames.map((f,i)=>({step:i,turn:f.game.turn,kinds:f.events.map(e=>e.kind)}))
  return {meta,seat,step,ms,devUrl:frames[step].intro?null:origin+'/dev?scene=movie&id='+ref.id+'&seat='+seat+'&step='+step,url:origin+'/replays?id='+ref.id+'&seat='+seat+'&step='+step+'&ms='+ms+(step===ref.step&&decodeRide(ref.ride)?'&ride='+ref.ride:''),events:events.filter(e=>e.kinds.length)}
 }
 if(cmd==='presets')return {presets}
 check(!v.bare||!v.pack,'素材参数冲突')
 const pack=v.bare?'':v.pack?resolve(v.pack):[process.env.RD_PACK,join(root,'Pack'),resolve(root,'../Pack')].find(p=>p&&existsSync(p))||''
 check(!pack||statSync(pack).isDirectory(),'找不到素材目录')
 delete process.env.RD_MODEL_PACK
 process.env.RD_PACK=pack;process.env.RD_DEV='1'
 if(cmd==='duel'){
  if(file!=='sample')return duel(parse(read(file)))
  const input={track:'classic',meters:0,first:0,slots:[487395,487395,487395,9753964,0,44508094,0,0,0,0],players:[0,1].map(p=>({lp:4000,hand:[],grave:[],removed:[],top:[],back:[],extra:p?[]:[99585850]})),answers:[]}
  if(v.out)writeFileSync(v.out,JSON.stringify(input,null,2),{flag:'wx'})
  return {...await duel(input),file:v.out}
 }
 const {listTracks}=await import('../racing/tracks.mjs')
 const {catalog}=await import('../engine/decks.mjs')
 const {currentPack}=await import('../server/pack.mjs')
 const tracks=listTracks()
 if(cmd==='review'){
  check(args.length===1&&/^\d+$/.test(v.port)&&+v.port>0&&+v.port<=65535,'请指定一份验收清单或反馈包及 --port')
  const src=/\.zip$/i.test(file)?(await diagnostic(file,false)).batch:parse(read(file,131072))
  const list=reviewList(src,tracks,catalog)
  const focus=Number(v.step??src.index??0)
  check(Number.isInteger(focus)&&list.items[focus],'验收序号无效')
  const origin='http://127.0.0.1:'+Number(v.port)
  const response=await fetch(origin+'/dev/reviews',{method:'POST',headers:{Origin:origin,'X-Local-Lab':'review','Content-Type':'application/json'},body:JSON.stringify(list),redirect:'error',signal:AbortSignal.timeout(5000)})
  check(response.ok,'无法登记清单，请确认使用支持批量验收的 Dev 服务')
  const {key}=await response.json()
  check(/^[a-f0-9]{20}$/.test(key),'清单编号错误')
  const ms=v.ms??(v.step==null?src.position:src.marks?.[focus]?.ms)
  if(ms!=null)reviewTask(list.items[focus].scene,Number(ms),tracks,catalog)
  const url=origin+'/dev?batch='+key+(focus?'&item='+focus:'')+(ms!=null?'&at='+Number(ms):'')
  const page=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(5000)})
  check(page.ok&&page.headers.get('content-type')?.includes('text/html'),'调试台不可用')
  await page.body?.cancel()
  return {url,count:list.items.length}
 }
 if(cmd==='list'){
  const match=(id,name)=>!v.find||String(id).includes(v.find)||name?.includes(v.find)
  const monsters=Object.entries(catalog).filter(([id,c])=>c.type&1&&match(id,c.name)).map(([id,c])=>[+id,c.name])
  const {actorFiles}=await import('../server/actor-files.mjs')
  const {modelIndex}=await import('../engine/model-cards.mjs')
  const codes=files=>[...files.keys()].filter(id=>match(id,catalog[id]?.name))
  const models=Object.keys(modelIndex(currentPack,catalog)).map(Number).filter(id=>match(id,catalog[id]?.name))
  return {models,actorFiles:codes(actorFiles(pack)),finishFiles:codes(actorFiles(pack,true)),packFiles:currentPack.files.size,skipped:currentPack.skipped,voiceSeats:Object.keys(currentPack.voices?.profiles??{}),missingVoice:currentPack.voices?.missing,tracks:tracks.filter(t=>match(t.id,t.name)).map(t=>({id:t.id,name:t.name,length:Math.round(t.route.length)})),monsterCount:monsters.length,monsters:monsters.slice(0,100)}
 }
 check(['link','scene','validate','run'].includes(cmd),'未知命令')
 if(cmd==='scene'&&!file)args.push('road')
 check(args.length&&args.length<=32&&(!['scene','link'].includes(cmd)||args.length===1),'指定 1–32 个任务，scene 和 link 只接受一项')
 const tasks=[]
 for(const f of args){
  let x
  if(cmd==='scene'&&!file)x={}
  else if(Object.hasOwn(presets,f))x={name:f,...presets[f]}
  else if(/\.zip$/i.test(f)){
   const info=await diagnostic(f,!!v.previous)
   x=v.review?info.review:info.scene
   if(v.review)check(x,'诊断包缺少原始验收任务')
   check(x,'此诊断没有可恢复的公开场景')
  }else{
   const data=parse(read(f,cmd==='link'?32*1024*1024:65536))
   x=cmd==='link'&&data.schema===1&&data.samples?data.task:data
  }
  for(const k of ['track','action','camera','overlay'])if(v[k]!=null)x[k]=v[k]
  for(const k of ['speed','meters','frames','rider','max-calls','max-p95'])if(v[k]!=null)x[k.replace('-c','C').replace('-p','P')]=Number(v[k])
  if(v.at!=null){check(/^\d+(,\d+)*$/.test(v.at),'采样格式错误');x.captureMs=v.at.split(',').map(Number)}
  if(v.checks)x.checks=v.checks.split(',')
  if(v.code!=null||v['target-code']!=null){
   delete x.slots;delete x.target;x.slot=0
   x.monsters=[{code:Number(v.code),slot:0}]
   if(v['target-code'])x.monsters.push({code:Number(v['target-code']),slot:5})
  }
  tasks.push(normalize(x,tracks,catalog))
 }
 if(cmd==='scene'){
  if(v.out)writeFileSync(v.out,JSON.stringify(tasks[0],null,2),{flag:'wx'})
  return {task:tasks[0],file:v.out}
 }
 if(cmd==='validate')return {tasks}
 if(cmd==='link'){
  check(/^\d+$/.test(v.port)&&+v.port>0&&+v.port<=65535,'请指定本专项调试端口 --port')
  check(v.ms==null||/^\d{1,4}$/.test(v.ms),'定位时间无效')
  const task=reviewTask(tasks[0],v.ms==null?undefined:+v.ms,tracks,catalog)
  const ms=task.captureMs.at(-1)
  const key=Object.hasOwn(presets,file)&&isDeepStrictEqual(tasks[0],normalize({name:file,...presets[file]},tracks,catalog))?file:null
  const json=JSON.stringify(task)
  // Different tasks at the same time must trigger a new page, not a hash-only navigation.
  const payload=key?'':'&id='+createHash('sha256').update(json).digest('hex').slice(0,12)+'#'+Buffer.from(json).toString('base64url')
  const url='http://127.0.0.1:'+Number(v.port)+'/dev?scene='+(key||'custom')+'&ms='+ms+payload
  const r=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(4000)})
  check(r.ok&&r.headers.get('content-type')?.includes('text/html'),'调试服务不可用')
  await r.body?.cancel()
  return {url,ms,track:task.track,action:task.action}
 }
 check(v.browser,'运行渲染需获本轮用户授权并显式传 --browser')
 check(v.label==null||/^[\p{L}0-9._-]{1,64}$/u.test(v.label),'版本标签请用字母、数字、中文、点、横线或下划线')
 const out=resolve(v.out||join(root,'../agent-runs',Date.now()+'-'+process.pid))
 check(!existsSync(out),'输出目录已存在')
 mkdirSync(out,{recursive:true})
 let server
 try{
  if(v.port==null){
   const {testServer}=await import('../tests/test-server.mjs')
   server=await testServer({pack})
  }
  const port=Number(v.port??server.port)
  check(Number.isInteger(port)&&port>0&&port<=65535,'无效端口')
  const r=spawnSync('python',['-X','utf8',join(root,'tools/agent-browser.py')],{encoding:'utf8',input:JSON.stringify({tasks,out,port,label:v.label,images:!v['no-images']}),timeout:120000*tasks.length,windowsHide:true})
  check(!r.error&&r.status===0,r.error?.message||r.stderr?.trim().split('\n').at(-1)||'请检查 Python、Playwright 和 Edge')
  const result={out,...JSON.parse(r.stdout)}
  writeFileSync(join(out,'summary.json'),JSON.stringify(result,null,2))
  return result
 }finally{await server?.close()}
}
try{
 const result={ok:true,...await main()}
 process.stdout.write(JSON.stringify(result)+'\n')
 if(!result.ok)process.exitCode=1
}catch(e){
 process.stdout.write(JSON.stringify({ok:false,error:e.message})+'\n')
 process.exitCode=1
}
