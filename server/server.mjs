import {serialize} from '../editor/deck-format.mjs'
import {cardFiles} from './pictures.mjs'
import {director} from './direction.mjs'
import {journal} from './journal.mjs'
import {createServer} from 'node:http'
import {once} from 'node:events'
import {WebSocketServer} from 'ws'
import {currentPack as pack} from './pack.mjs'
import {build} from 'esbuild'
import {readFileSync,readdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {randomInt,randomUUID} from 'node:crypto'
import {recordPlay,advance,frame,moveBikes} from '../racing/pace.mjs'
import {decide} from '../ai/bot.mjs'
import {Duel} from '../engine/engine.mjs'
import {catalog,presets,resolveChoice} from '../engine/decks.mjs'
import {raceStep,firstBend} from '../racing/race.mjs'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const read=f=>readFileSync(f,'utf8')
const prints=cardFiles(catalog,pack.files)
const bundle=(await build({plugins:[pack.plugin],absWorkingDir:process.cwd(),define:{PACK_NAMES:JSON.stringify(pack.names),PACK_SOUNDS:JSON.stringify(pack.sounds),CARD_SOURCES:JSON.stringify(prints.sources)},entryPoints:['../client/client.js'],bundle:true,write:false,minify:true})).outputFiles[0].contents
const assets=new Set(readdirSync('../assets/media').filter(n=>/^[a-zA-Z0-9]+[.](json|png|wav)$/.test(n)).map(n=>'/assets/'+n))
for(const name of pack.files.keys())if(name.startsWith('assets/'))assets.add('/'+name)
const page=()=>read('../client/page.html').replace('</style>',read('../client/local.css')+read('../client/hud.css')+'</style>').replace('<script>/*bundle*/</script>','<script>document.documentElement.dataset.seat=location.search.includes("seat=1")?1:0</script><script src="/client.js"></script>').replace('逐光环道 · 双车对决','骑乘决斗 · 本地双人')
import {statSync} from 'node:fs'
import {modelIndex} from '../engine/model-cards.mjs'
const library=JSON.stringify({presets,catalog,images:prints.sources,models:modelIndex(pack,catalog)})
const preferred=Number(process.env.PORT||5210)
import {musicHandler} from './music.mjs'
const music=musicHandler()
const http=createServer((req,res)=>{
 const url=req.url.split('?')[0]
 if(url==='/music.json'||url.startsWith('/music/'))return music(req,res,url)
 const deckFile=presets.find(d=>url==='/decks/'+d.id+'.ydk')
 if(deckFile){
  res.writeHead(200,{'Content-Type':'application/octet-stream','Content-Disposition':"attachment; filename="+deckFile.id+".ydk; filename*=UTF-8''"+encodeURIComponent(deckFile.name+'.ydk')})
  return res.end(serialize(deckFile))
 }
 if(url==='/pool.json'||url==='/decks'||url==='/deck-format.mjs'||url==='/editor.js'){
  const type=url==='/pool.json'?'application/json':url==='/decks'?'text/html':'text/javascript'
  res.writeHead(200,{'Content-Type':type+'; charset=utf-8','Cache-Control':'no-store'})
  return res.end(url==='/pool.json'?library:read('../editor/'+(url==='/decks'?'editor.html':url.slice(1))))
 }
 if(prints.files.has(url)){
  const path=prints.files.get(url)
  const type=path.split('.').pop().toLowerCase().replace('jpg','jpeg')
  try{
   const stat=statSync(path)
   const tag='"'+stat.size+'-'+stat.mtimeMs+'"'
   const headers={'ETag':tag,'Cache-Control':'private, max-age=604800, immutable'}
   if(req.headers['if-none-match']===tag){res.writeHead(304,headers);return res.end()}
   const bytes=readFileSync(path)
   res.writeHead(200,{'Content-Type':'image/'+type,...headers})
   return res.end(bytes)
  }catch{res.writeHead(404);return res.end()}
 }
 if(assets.has(url)){
  const type={json:'application/json',wav:'audio/wav',png:'image/png'}[url.split('.').pop()]
  try{
   const bytes=readFileSync(pack.files.get(url.slice(1))??'../assets/media/'+url.slice(8))
   res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-store'})
   return res.end(bytes)
  }catch{return res.writeHead(404).end()}
 }
 const data={'/':read('../client/index.html').replaceAll('左侧',pack.names[0]).replaceAll('右侧',pack.names[1]),'/play':page(),'/client.js':bundle}[url]
 if(!data){res.writeHead(404);return res.end()}
 res.writeHead(200,{'Content-Type':url.endsWith('.js')?'text/javascript':'text/html; charset=utf-8','Cache-Control':'no-store'})
 res.end(data)
})
// Bind before ws can forward a failed HTTP listen as an unhandled error.
// Keep regular and pack sessions on separate, predictable fallback ports.
const candidates=preferred===5210||preferred===5211
 ?[preferred,preferred+2,preferred+4,0]:preferred?[preferred,0]:[0]
for(const candidate of candidates){
 try{
  http.listen(candidate,'127.0.0.1')
  await once(http,'listening')
  break
 }catch(error){
  if(candidate!==0&&error.code==='EADDRINUSE')continue
  console.error('本机服务启动失败，请检查端口设置。',error.code??error.message)
  process.exit(1)
 }
}
const port=http.address().port
const wss=new WebSocketServer({server:http,maxPayload:4096,verifyClient:({origin,req})=>['localhost','127.0.0.1'].some(h=>req.headers.host===h+':'+port&&origin==='http://'+req.headers.host)})
function room(cpu=-1){
const choices=[]
const players=[null,null],tokens=[null,null],keys=[{},{}]

let stamp=0,startAt=0,nextMove=0,leader=0,ready,world=2,stage,duel,seq=0,race,left,reset,notice
let record,history,voices,quietAt
function init(){
 choices.length=0;stamp=0;record=journal();history=[];voices=director(Math.random,pack.sounds);quietAt=0
 duel?.destroy();duel=null;ready=[false,false];reset=[false,false];stage='wait';notice=''
 race=[-2.4,2.4].map(x=>({meters:0,speed:0,x,enemyMeters:0,enemySpeed:0,sp:0,tow:0,loss:0,impulses:[]}))
 keys.fill({});seq++
 if(cpu>=0){players[cpu]={};ready[cpu]=true;keys[cpu]={gas:true,steer:0}}
}
init()
function riderFrame(){
 return (duel?frame(race):race).map((r,p)=>{
  const k=keys[p],manual=stage==='race'||k.manual
  return {...r,steer:manual?k.steer||0:0,brake:!!(manual&&k.brake)}
 })
}
function send(p,data){if(players[p]?.readyState===1)players[p].send(JSON.stringify(data))}
function sync(replay=false){
 let lines
 if(replay&&duel){
  const view=duel.view(0)
  recordPlay(race,view);history=record(view)
  lines=voices.plan(view,duel.syncTarget)
  quietAt=performance.now()+3400
 }
 if(cpu>=0&&duel&&replay){
  const g=duel.view(cpu)
  const delay={phase:1180,draw:760,chain:1430,block:2550,strike:2600,damage:1500,reveal:1400,leave:930}
  // One material batch is a single beat. The bot's place and position
  // answers must not add a destruction pause per monster.
  const tuningLead={YOU63:1690,YOU10:2110,YOU62:3950,JAK51:2280,YOU21:1300,YOU22:3160,YOU23:3170,JAK20:90}
  const placement=g.summoning&&['SELECT_PLACE','SELECT_POSITION'].includes(duel.prompt?.kind)
  nextMove=Date.now()+(placement?100:450)+(tuningLead[lines?.tuning]||0)
   +g.events.reduce((n,e)=>n+(e.why==='material'?0:delay[e.kind]||0),0)
 }
 for(const p of [0,1]){
  if(p===cpu)continue
  const game=duel?.view(p)
  if(game){if(!replay)game.events=[];game.history=history;game.lines=lines}
  send(p,{type:'state',cpu,leader,stage,seq,ready,world,left,reset,stamp,online:players.map(Boolean),game,notice,race:riderFrame()})
 }
}
function attempt(fn){
 try{fn()}catch(e){console.error(e);stage='error';notice='内核异常，请双方重开 · '+e.message.slice(0,70);duel?.destroy();duel=null;sync()}
}
function start(){
 if(stage==='wait'&&ready.every(Boolean)&&players.every(Boolean)){stage='count';const duration=world===2?6870:3400;left=Math.ceil(duration/50);startAt=performance.now()+duration;seq++}
 sync()
}
function join(ws){
 let p=-1
 ws.on('message',bytes=>attempt(()=>{
  let m
  try{m=JSON.parse(bytes)}catch{return}
  if(!m||typeof m!=='object')return
  if(p<0){
   const s=m.seat
   if(m.type!=='join'||![0,1].includes(s))return
   if(!players.some(Boolean)&&tokens[s]&&tokens[s]!==m.token){init();tokens.fill(null)}
   if(players[s]||tokens[s]&&m.token!==tokens[s]){ws.send(JSON.stringify({type:'busy'}));ws.close();return}
   p=s;players[p]=ws;tokens[p]??=randomUUID()
   send(p,{type:'welcome',token:tokens[p]});sync();return
  }
  if(m.type==='keys'){
   keys[p]={manual:!!m.manual,gas:!!m.gas,brake:!!m.brake,steer:[1,-1].includes(m.steer)?m.steer:0};return
  }
  if(m.type==='reset'){
   reset[p]=true
   if(cpu>=0||reset.every(Boolean)||!players[1-p]){
    init();if(!players[1-p])tokens[1-p]=null
   }
   sync();return
  }
  if(stage==='wait'){
   if((p===0||cpu>=0)&&m.type==='configure'&&[1,2].includes(m.world)){
    world=m.world;ready.fill(false);if(cpu>=0)ready[cpu]=true;seq++;sync()
   }else if(m.type==='ready'){
    if(!ready[p]){
     try{
      choices[p]=m.choice==null?undefined:resolveChoice(m.choice,p)
      if(cpu>=0)choices[cpu]=m.opponent==null?undefined:resolveChoice(m.opponent,cpu)
     }catch(e){send(p,{type:'deckError',error:e.message});return}
    }
    ready[p]=!ready[p];start()
   }
   return
  }
  if(stage==='duel'&&players.every(Boolean)&&m.type==='answer'&&m.seq===seq&&duel.answer(p,m.index)){
   seq++;if(duel.winner!=null)stage='end'
   sync(true)
  }
 }))
 ws.on('close',()=>{
  if(p<0||players[p]!==ws)return
  players[p]=null;keys[p]={};ready[p]=false
  if(stage==='wait'||stage==='end')tokens[p]=null
  sync()
 })
}
let tickAt=performance.now()
const clock=setInterval(()=>attempt(()=>{
 const now=performance.now(),dt=Math.min(.15,(now-tickAt)/1000)
 tickAt=now
 if(!players.every(Boolean))return
 if(stage==='duel'){
  if(cpu>=0&&duel.actor===cpu&&Date.now()>=nextMove){
   const prev=duel.prompt.kind
   if(!duel.answer(cpu,decide(duel.view(cpu))))throw Error('电脑操作失败')
   seq++;if(duel.winner!=null)stage='end'
   sync(true)
   if(prev==='SELECT_POSITION'||prev==='SELECT_PLACE'&&!duel.summoning)nextMove+=3300
  }
  advance(race,keys,dt);stamp=now
  const bikes=riderFrame()
  if(bikes[0].meters!==bikes[1].meters)leader=Number(bikes[1].meters>bikes[0].meters)
  const pass=voices.pass(bikes,now,now>quietAt&&duel.prompt?.kind==='SELECT_IDLECMD')
  for(const p of [0,1])if(p!==cpu)send(p,{type:'pace',stamp,race:bikes,leader,pass})
 }
 if(stage==='count'){
  left=Math.ceil((startAt-performance.now())/50)
  if(left<=0)stage='race'
 }
 if(stage==='race'){
  const before=race.map(r=>r.meters)
  moveBikes(race,dt,h=>race.forEach((r,p)=>{
   const k=keys[p]
   if(cpu===p)k.gas=r.meters>4
   raceStep(r,h,k.gas,k.brake,k.steer||0)
  }))
  stamp=now
  const times=race.map((r,p)=>r.meters>=firstBend?(firstBend-before[p])/(r.meters-before[p]):Infinity)
  if(Math.min(...times)<Infinity){
   const first=times[0]===times[1]?randomInt(2):Number(times[1]<times[0])
   leader=first;stage='duel';duel=new Duel(first,world,false,choices);seq++;sync(true);return
  }
 }
 if(stage==='count'||stage==='race'){
  const bikes=riderFrame()
  for(const p of [0,1])send(p,{type:'race',stamp,race:bikes,stage,left})
 }
}),50)
return {join,dispose(){clearInterval(clock);duel?.destroy()}}
}
const shared=room()
wss.on('connection',(ws,req)=>{
 const cpu=new URL(req.url,'http://localhost').searchParams.get('cpu')
 if(!['0','1'].includes(cpu))return shared.join(ws)
 const privateRoom=room(Number(cpu))
 privateRoom.join(ws)
 ws.on('close',()=>privateRoom.dispose())
})
if(preferred&&preferred!==port)console.log('端口 '+preferred+' 已被占用，本次改用 '+port+'。请使用下方新链接。')
const base='http://127.0.0.1:'+port
console.log('游戏已就绪，请保留此窗口，按 Ctrl+C 退出。')
console.log('单人游玩  '+base+'/play?seat=0&solo')
console.log('本机双人  '+base+'/')
