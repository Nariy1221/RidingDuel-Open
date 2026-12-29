import {report,record,monitorFailure,logLocation} from './diagnostics.mjs'
import {startupStatus,formatVersionLine} from './startup-version.mjs'
import {startupMessages} from './startup-messages.mjs'
import {BUILTIN_TRACKS} from '../racing/tracks.mjs'
import {inkTarget} from '../racing/ink-target.mjs'
import {installProfiles,validateProfile} from '../effects/profiles.js'
import {actorFiles,readProfiles,profileReporter} from './actor-files.mjs'
import {serialize} from '../editor/deck-format.mjs'
import {pictureImport} from './card-import.mjs'
import {cardFiles} from './pictures.mjs'
import {director} from './direction.mjs'
import {journal} from './journal.mjs'
import {createServer} from 'node:http'
import {once} from 'node:events'
import {WebSocketServer} from 'ws'
import {serveAnime} from './anime.mjs'
import {currentPack as pack} from './pack.mjs'
import {build} from 'esbuild'
import {join as pathJoin,isAbsolute} from 'node:path'
import {writeFile} from 'node:fs/promises'
import {existsSync,readFileSync,readdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {randomInt,randomUUID} from 'node:crypto'
import {stackTime,hitRecovery,strikeRecovery,departureBeat} from '../racing/beats.mjs'
import {recordPlay,advance,frame} from '../racing/pace.mjs'
import {computer} from '../ai/controller.mjs'
import {decide} from '../ai/bot.mjs'
import {Duel,rulesVersion} from '../engine/engine.mjs'
import {read as readCard} from '../engine/card-data.mjs'
import {catalog,presets,resolveChoice} from '../engine/decks.mjs'
import {sprintTick} from '../racing/sprint.mjs'
import {resolveTrackSpec,wireTrackSpec} from '../racing/track-physics.mjs'
monitorFailure('【服务已停止】当前无法游玩。请保留报错并重启游戏。')
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const read=f=>readFileSync(f,'utf8')
const pictureDir=process.env.RD_PICS_DIR||'../assets/pics'
const prints=cardFiles(catalog,pack.files,pictureDir)
const {lobbyMedia}=pack
const dev=process.env.RD_DEV==='1'
const bundle=(await build({plugins:[pack.plugin],absWorkingDir:process.cwd(),define:{CLASSIC_ONLY:JSON.stringify(process.env.RD_CPU==='classic'),HAS_RING_SAMPLE:JSON.stringify(pack.files.has("assets/episode150.wav")),RD_LAB:JSON.stringify(dev),LOBBY_MEDIA:JSON.stringify(lobbyMedia),BUILD_INFO:JSON.stringify({rules:rulesVersion.slice(0,12),version:JSON.parse(read('../package.json')).version,started:Date.now(),packFiles:pack.files.size,missingVoice:pack.voices.missing,skipped:pack.skipped,models:pack.embeddedCount}),TURN_PORTRAITS:JSON.stringify(pack.turnBoard),PACK_NAMES:JSON.stringify(pack.names),PACK_VOICE:JSON.stringify(pack.voices.client),PACK_SOUNDS:JSON.stringify(pack.sounds),CARD_SOURCES:JSON.stringify(prints.sources)},entryPoints:['../client/client.js'],bundle:true,write:false,minify:true})).outputFiles[0].contents
const assets=new Set(readdirSync('../assets/media').filter(n=>/^[a-zA-Z0-9]+[.](json|png|wav)$/.test(n)).map(n=>'/assets/'+n))
for(const name of pack.files.keys())if(name.startsWith('assets/'))assets.add('/'+name)
const gameVersion=JSON.parse(read('../package.json')).version
const requested=!!process.env.RD_PACK
const status=startupStatus(gameVersion,pack,requested)
const versions=formatVersionLine(status)
const page=()=>read('../client/page.html').replace('<!--lobby-->',()=>read('../client/lobby.html').replace('<!--versions-->',versions)).replace('<!--curtain-->',()=>read('../client/curtain.html')).replace('</style>',read('../client/local.css')+read('../client/hud.css')+read('../client/turn-board.css')+read('../client/v8.css')+read('../client/lobby.css')+'</style>').replace('逐光环道 · 双车对决','骑乘决斗 · 本地双人')
import {statSync} from 'node:fs'
import {modelIndex} from '../engine/model-cards.mjs'
// Presentation data only. Keep the rules hash and the engine's BigInt race unchanged.
const displayCatalog=Object.fromEntries(Object.entries(catalog).map(([id,d])=>
 [id,d.type&1?{...d,race:readCard(+id)?.race.toString()}:d]))
const actors=new Map([...actorFiles(process.env.RD_PACK),...actorFiles(process.env.RD_MODEL_PACK)])
const finishes=new Map([...actorFiles(process.env.RD_PACK,true),...actorFiles(process.env.RD_MODEL_PACK,true)])
const actorIds=new Set([...actors.keys()].filter(code=>catalog[code]?.type&1))
const {warn:profileWarning,flush:showProfileWarnings}=profileReporter(catalog)
const profiles={...readProfiles(process.env.RD_PACK,actorIds,profileWarning),...readProfiles(process.env.RD_MODEL_PACK,actorIds,profileWarning)}
// Only physical pack entries may supply geometry. Never alias card or event IDs.
for(const [key,p] of Object.entries(profiles)){
 if(!p.baseModel)continue
 if(actors.has(+key)||!(catalog[key]?.type&1)||!actors.has(p.baseModel)){
  profileWarning('跳过借用模型的演出配置',key,'卡号或借用模型冲突 '+p.baseModel,'卡号或借用模型冲突')
  delete profiles[key];continue
 }
 const inherited={...profiles[p.baseModel],...p}
 if(!validateProfile(inherited,+key)){
  profileWarning('跳过借用模型的演出配置',key,'合并后校验失败')
  delete profiles[key];continue
 }
 profiles[key]=inherited
 actorIds.add(+key)
}
showProfileWarnings()
installProfiles(actorIds,profiles)
import {createHash} from 'node:crypto'
function flightData(){
 const file=process.env.RD_PACK&&pathJoin(process.env.RD_PACK,'stardust905.json')
 if(!file||!existsSync(file)||!actors.has(44508094))return null
 try{
  const data=readFileSync(file)
  if(JSON.parse(data).sha===createHash('sha256').update(readFileSync(actors.get(44508094))).digest('hex'))return data
 }catch{}
 return null
}
const weights905=flightData()
const scar940=new Map()
for(const [code,digest] of Object.entries({80666118: 'ce9a3f53d62ad323e6f256520782e63f3cf297bbc40f419237a7b6eb7ba3d0ba'})){
 const file=process.env.RD_PACK&&pathJoin(process.env.RD_PACK,'scar940-'+code+'.json.gz')
 if(file&&actorIds.has(+code)&&existsSync(file)&&createHash('sha256').update(readFileSync(file)).digest('hex')===digest)
  scar940.set('/scar940-'+code+'.json',file)
}
const speed938=new Map()
for(const [code,digest] of Object.entries({77075360: '6d5bad82922d14bedd47c85cc0b47fb5516375d2dc6297b3d505309d1c2cdfe7'})){
 const file=process.env.RD_PACK&&pathJoin(process.env.RD_PACK,'speed938-'+code+'.json.gz')
 if(file&&actorIds.has(+code)&&existsSync(file)&&createHash('sha256').update(readFileSync(file)).digest('hex')===digest)
  speed938.set('/speed938-'+code+'.json',file)
}
const sync936=new Map()
for(const [code,digest] of Object.entries({9742784: '936abeb203112f6517305b5bef1bb2f158e64c73358d6ee8a9cdb0c93e693c14', 37799519: '2831eb7155901529f6d051b968590c9deb42f849a128363b4c1c4865f9e1844e'})){
 const file=process.env.RD_PACK&&pathJoin(process.env.RD_PACK,'sync936-'+code+'.json.gz')
 if(file&&actorIds.has(+code)&&existsSync(file)&&createHash('sha256').update(readFileSync(file)).digest('hex')===digest)
  sync936.set('/sync936-'+code+'.json',file)
}
const res934=new Map()
for(const [code,digest] of Object.entries({13764881: '5d8e8f441906cf4fc926af5255e3b09b4e48338673804990feb5a3f1fb83126e', 89127526: 'd2d0a6a7f7afa6d4d356ee5b4f7e546ab5454abfdefe30776d45e4bb37a3680b'})){
 const file=process.env.RD_PACK&&pathJoin(process.env.RD_PACK,'res934-'+code+'.json.gz')
 if(file&&actorIds.has(+code)&&existsSync(file)&&createHash('sha256').update(readFileSync(file)).digest('hex')===digest)
  res934.set('/res934-'+code+'.json',file)
}
const res928=new Map()
for(const [code,digest] of Object.entries({62991792: '5b34c71544a4956f520675bb51c2a14c84c539b7e3fc23fdd2f24296319bb1a1', 34761841: 'd5787753a7ffcb927164009eafe876eda1b7351dd2b3c12f1b0254de3cb7958f'})){
 const file=process.env.RD_PACK&&pathJoin(process.env.RD_PACK,'res928-'+code+'.json.gz')
 if(file&&actorIds.has(+code)&&existsSync(file)&&createHash('sha256').update(readFileSync(file)).digest('hex')===digest)
  res928.set('/res928-'+code+'.json',file)
}
const pair930=new Map()
for(const [code,digest] of Object.entries({63977008: 'cc741b92e787584e4505c14d594a1e0a2e38708ec1103660651834fe8abe00ad', 53855409: 'b8808de590dbc2533e18207a20684b5b4c79492f40c89911a781dc6e7fef5f46'})){
 const file=process.env.RD_PACK&&pathJoin(process.env.RD_PACK,'pair930-'+code+'.json.gz')
 if(file&&actorIds.has(+code)&&existsSync(file)&&createHash('sha256').update(readFileSync(file)).digest('hex')===digest)
  pair930.set('/pair930-'+code+'.json',file)
}
const file932=process.env.RD_PACK&&pathJoin(process.env.RD_PACK,'rising932.json.gz')
const rising932=!!(file932&&actorIds.has(66141736)&&existsSync(file932)&&createHash('sha256').update(readFileSync(file932)).digest('hex')==='aa136298a62c113ca44f44cf9af9342b39825d2d30436e7053c70382efa9f132')
const file925=process.env.RD_PACK&&pathJoin(process.env.RD_PACK,'formula925.json.gz')
const formula925=!!(file925&&actorIds.has(50091196)&&existsSync(file925)&&createHash('sha256').update(readFileSync(file925)).digest('hex')==='9cc4939b893d3e47cc7fe7aa36231d1430e8e095ae3a06a944f7e41f60912728')
const file923=process.env.RD_PACK&&pathJoin(process.env.RD_PACK,'junk923.json.gz')
const junk923=!!(file923&&actorIds.has(60800381)&&existsSync(file923)&&createHash('sha256').update(readFileSync(file923)).digest('hex')==='616e76c2251bfaefe527aabd63071bcc16f2b7b19be72979a54b58c2ff4ce316')
const file921=process.env.RD_PACK&&pathJoin(process.env.RD_PACK,'quasar921.json.gz')
const quasar921=!!(file921&&actorIds.has(35952884)&&existsSync(file921)&&createHash('sha256').update(readFileSync(file921)).digest('hex')==='8da3821797420e6da015dc504cfeac36f1e24020c1e3d59c6ff07b6818d2bc0d')
const file919=process.env.RD_PACK&&pathJoin(process.env.RD_PACK,'nova919.json.gz')
const nova919=!!(file919&&actorIds.has(97489701)&&existsSync(file919)&&createHash('sha256').update(readFileSync(file919)).digest('hex')==='c79bf3a9c27b0baf11eb67f678d418161e394a36fdec03a152358b38ade665af')
const file918=process.env.RD_PACK&&pathJoin(process.env.RD_PACK,'red918.json.gz')
const red918=!!(file918&&actorIds.has(70902743)&&existsSync(file918)&&createHash('sha256').update(readFileSync(file918)).digest('hex')==='34d35c79d146f9cf7b7a7c029c048dcaf18969ec70369eb7a887d2edfc875f09')
const file915=process.env.RD_PACK&&pathJoin(process.env.RD_PACK,'converter915.json.gz')
const converter915=!!(file915&&actorIds.has(11069680)&&existsSync(file915)&&createHash('sha256').update(readFileSync(file915)).digest('hex')==='d7cc9bc330ce23a79601c6ba4469c66690dd023d4f15fe815ee9282ed1cda8ec')
const file913=process.env.RD_PACK&&pathJoin(process.env.RD_PACK,'shooting913.json.gz')
const shooting913=!!(file913&&actorIds.has(24696097)&&existsSync(file913)&&createHash('sha256').update(readFileSync(file913)).digest('hex')==='76a03666e870bedae70b3082a88240598ac1716874df1c916c85a569835e3207')
const file909=process.env.RD_PACK&&pathJoin(process.env.RD_PACK,'stardust909.json.gz')
const star909=!!(weights905&&existsSync(file909)&&createHash('sha256').update(readFileSync(file909)).digest('hex')==='7cf6ff53f7198eca0d8ffe3e00ddfcf4723474c62756073febb789337fc94124')
const nova=process.env.RD_PACK&&pathJoin(process.env.RD_PACK,'895.glb')
const nova902=!!(nova&&existsSync(nova)&&actorIds.has(99585850)&&createHash('sha256').update(readFileSync(nova)).digest('hex')==='af276bf1db6db239f1c700aac54da4cf2570f98203d86eaff2b1515739e0d13d')
import {enableNova} from '../racing/beats.mjs'
if(nova902)enableNova()
const poolData={pictureSource:false,star909,star905:!!weights905,nova902,profiles,presets,catalog:displayCatalog,finishes:[...finishes.keys()].filter(code=>catalog[code]?.type&1),actors:[...actorIds],images:prints.sources,models:modelIndex(pack,catalog)}
let library,activeSource
function poolResponse(){
 const source=process.env.RD_CARD_IMAGE_URL?true:pack.cardSource||false
 if(source!==activeSource){
  activeSource=source
  poolData.pictureSource=typeof source==='string'?{packHost:new URL(source).hostname}:source
  library=null
 }
 return library??=JSON.stringify(poolData)
}
const importPicture=pictureImport(catalog,prints,pictureDir,process.env.RD_CARD_IMAGE_URL,()=>{library=null},()=>pack.cardSource)
const preferred=Number(process.env.PORT||5210)
import {musicHandler} from './music.mjs'
const music=musicHandler()
import {reviewApi} from './review-list.mjs'
import {movies} from './movies.mjs'
const archive=movies(process.env.RD_MOVIE_DIR)
const http=createServer((req,res)=>{
 const url=req.url.split('?')[0]
 if(dev&&(url==='/dev/reviews'||url.startsWith('/dev/reviews/')))return reviewApi(req,res,url,port)
 if(url.startsWith('/api/card-art/'))return importPicture(req,res,url)
 if(pack.anime?.has(url))return serveAnime(pack.anime.get(url),req,res)
 if(url.startsWith('/api/replays'))return archive.api(req,res,url,port)
 if(url==='/replays'||url==='/watch'){
  res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','X-Frame-Options':'SAMEORIGIN'})
  return res.end(url==='/watch'?page():read('../client/replays.html').replace('<!--dev-link-->',dev?'<a id="devLink" target="_blank" rel="noopener">调试场景 ↗</a>':''))
 }
 if(dev&&url==='/dev/reload'&&process.send){
  if(req.method!=='POST'||req.headers['x-local-lab']!=='refresh'||!['127.0.0.1','localhost'].some(h=>req.headers.host===h+':'+port&&req.headers.origin==='http://'+req.headers.host))return res.writeHead(403).end()
  if(wss.clients.size)return res.writeHead(204).end()
  http.close()
  res.writeHead(202,{'Connection':'close'}).end('ok',()=>process.send({restart:true,port},()=>process.exit(0)))
  return
 }
 if(scar940.has(url))return res.writeHead(200,{'Content-Type':'application/json','Content-Encoding':'gzip'}).end(readFileSync(scar940.get(url)))
 if(speed938.has(url))return res.writeHead(200,{'Content-Type':'application/json','Content-Encoding':'gzip'}).end(readFileSync(speed938.get(url)))
 if(sync936.has(url))return res.writeHead(200,{'Content-Type':'application/json','Content-Encoding':'gzip'}).end(readFileSync(sync936.get(url)))
 if(res934.has(url))return res.writeHead(200,{'Content-Type':'application/json','Content-Encoding':'gzip'}).end(readFileSync(res934.get(url)))
 if(res928.has(url))return res.writeHead(200,{'Content-Type':'application/json','Content-Encoding':'gzip'}).end(readFileSync(res928.get(url)))
 if(rising932&&url==='/rising932.json')return res.writeHead(200,{'Content-Type':'application/json','Content-Encoding':'gzip'}).end(readFileSync(file932))
 if(pair930.has(url))return res.writeHead(200,{'Content-Type':'application/json','Content-Encoding':'gzip'}).end(readFileSync(pair930.get(url)))
 if(formula925&&url==='/formula925.json')return res.writeHead(200,{'Content-Type':'application/json','Content-Encoding':'gzip'}).end(readFileSync(file925))
 if(junk923&&url==='/junk923.json')return res.writeHead(200,{'Content-Type':'application/json','Content-Encoding':'gzip'}).end(readFileSync(file923))
 if(quasar921&&url==='/quasar921.json')return res.writeHead(200,{'Content-Type':'application/json','Content-Encoding':'gzip'}).end(readFileSync(file921))
 if(nova919&&url==='/nova919.json')return res.writeHead(200,{'Content-Type':'application/json','Content-Encoding':'gzip'}).end(readFileSync(file919))
 if(red918&&url==='/red918.json')return res.writeHead(200,{'Content-Type':'application/json','Content-Encoding':'gzip'}).end(readFileSync(file918))
 if(converter915&&url==='/converter915.json')return res.writeHead(200,{'Content-Type':'application/json','Content-Encoding':'gzip'}).end(readFileSync(file915))
 if(shooting913&&url==='/shooting913.json')return res.writeHead(200,{'Content-Type':'application/json','Content-Encoding':'gzip'}).end(readFileSync(file913))
 if(star909&&url==='/stardust909.json')return res.writeHead(200,{'Content-Type':'application/json','Content-Encoding':'gzip'}).end(readFileSync(file909))
 if(weights905&&url==='/stardust905.json')return res.writeHead(200,{'Content-Type':'application/json'}).end(weights905)
 if(nova902&&url==='/nova902.glb'){res.setHeader('Content-Type','model/gltf-binary');return res.end(readFileSync(nova))}
 if(url.startsWith('/art/')){
  const name=url.slice(5),data=pack.art.get(name)
  if(data&&name.endsWith('.png'))return res.writeHead(200,{'Content-Type':'image/png'}).end(data)
  if(data&&name.endsWith('.json'))return res.writeHead(200,{'Content-Type':'application/json'}).end(data)
  if(!pack.art.size&&/^\/art\/(low|mid|high)\.json$/.test(url))return res.writeHead(204).end()
  return res.writeHead(404).end()
 }
 const actor=/^\/(actors|finishes)\/([1-9]\d{0,8})\.json$/.exec(url)
 if(actor){
  const path=(actor[1]==='actors'?actors:finishes).get(+actor[2])
  if(!path)return res.writeHead(404).end()
  try{
   const bytes=readFileSync(path)
   res.writeHead(200,{'Content-Type':'application/json','Content-Encoding':'gzip','Cache-Control':'private, no-cache'})
   return res.end(bytes)
  }catch{return res.writeHead(404).end()}
 }
 if(pack.scenes?.has(url)){
  res.writeHead(200,{'Content-Type':'model/gltf-binary','Cache-Control':'private, no-cache'})
  return res.end(pack.scenes.get(url))
 }
 if(url==='/music.json'||url.startsWith('/music/'))return music(req,res,url)
 const deckFile=presets.find(d=>url==='/decks/'+d.id+'.ydk')
 if(deckFile){
  res.writeHead(200,{'Content-Type':'application/octet-stream','Content-Disposition':"attachment; filename="+deckFile.id+".ydk; filename*=UTF-8''"+encodeURIComponent(deckFile.name+'.ydk')})
  return res.end(serialize(deckFile))
 }
 if(url==='/pool.json'||url==='/decks'||url==='/deck-format.mjs'||url==='/editor.js'||url==='/card-import.js'||url==='/card-source.js'){
  const type=url==='/pool.json'?'application/json':url==='/decks'?'text/html':'text/javascript'
  res.writeHead(200,{'Content-Type':type+'; charset=utf-8','Cache-Control':'no-store'})
  return res.end(url==='/pool.json'?poolResponse():read('../editor/'+(url==='/decks'?'editor.html':url.slice(1))))
 }
 if(prints.files.has(url)||Object.values(lobbyMedia).includes(url)){
  const path=prints.files.get(url)??pack.files.get(url.slice(1))
  const type=path.split('.').pop().toLowerCase().replace('jpg','jpeg')
  try{
   const stat=statSync(path)
   const tag='"'+stat.size+'-'+stat.mtimeMs+'"'
   const headers={'ETag':tag,'Cache-Control':prints.files.has(url)?'private, max-age=604800, immutable':'private, no-cache'}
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
 const data={...(dev&&url==='/dev'?{'/dev':page()}:{}),'/':read('../client/index.html').replaceAll('左侧',pack.names[0]).replaceAll('右侧',pack.names[1]),'/play':page(),'/client.js':bundle}[url]
 if(!data){res.writeHead(404);return res.end()}
 res.writeHead(200,{'Content-Type':url.endsWith('.js')?'text/javascript':'text/html; charset=utf-8','Cache-Control':'no-store'})
 res.end(data)
})
// Bind before ws can forward a failed HTTP listen as an unhandled error.
// Keep regular and pack sessions on separate, predictable fallback ports.
const candidates=preferred===5210||preferred===5211
 ?[preferred,preferred+2,preferred+4,0]:preferred?[preferred,0]:[0]
const occupied=[]
for(const candidate of candidates){
 try{
  http.listen(candidate,'127.0.0.1')
  await once(http,'listening')
  break
 }catch(error){
  if(candidate!==0&&error.code==='EADDRINUSE'){occupied.push(error);continue}
  report('本机游戏服务无法监听端口。','无法启动，请检查本机网络权限和端口设置。',{raw:['本机服务启动失败 '+(error.code??error.message),error]})
  process.exit(1)
 }
}
const port=http.address().port
const wss=new WebSocketServer({server:http,maxPayload:4096,verifyClient:({origin,req})=>['localhost','127.0.0.1'].some(h=>req.headers.host===h+':'+port&&origin==='http://'+req.headers.host)})
const replayDir=process.env.RD_REPLAY_DIR
if(replayDir&&!isAbsolute(replayDir))throw Error('复盘目录须为绝对路径')
import {watchTiming,cancelTiming} from './timing.mjs'
import {handView} from '../engine/hand-moves.mjs'
import {visibleEvents} from '../engine/visual-moves.mjs'
import {accelPreview,tuningOptions,commitTuning,prepareReplay,attackMenu,answerAttack,aimOptions} from './rollbacks.mjs'
import {practice} from './practice.mjs'
function room(cpu=-1){
let trial=null,movie=null
const choices=[]
let bot,turnStart,botTurn,difficulty='normal'
const players=[null,null],tokens=[null,null],keys=[{},{}]

let frozenCount=null
let stamp=0,startAt=0,nextMove=0,leader=0,ready,world=2,stage,duel,seq=0,race,left,reset,notice
let record,history,voices,quietAt
let trackSpec=resolveTrackSpec('classic')
const trackAck=[null,null]
function clearReady(){
 ready.fill(false)
 trackAck.fill(null)
 if(cpu>=0){ready[cpu]=true;trackAck[cpu]=trackSpec.hash}
}
function invalidateTrack(p){
 trackAck[p]=null
 if(ready[p]){ready[p]=false;sync()}
}
function init(){
 frozenCount=null;left=0;startAt=0
 bot?.close();bot=null;botTurn=0
 movie=null
 cancelTiming(duel)
 choices.length=0;stamp=0;record=journal();history=[];voices=director(Math.random,pack.sounds,pack.voices);quietAt=0
 duel?.destroy();duel=null;ready=[false,false];reset=[false,false];stage='wait';notice=''
 clearReady()
 race=[-2.4,2.4].map(x=>({meters:0,speed:0,x,enemyMeters:0,enemySpeed:0,sp:0,tow:0,loss:0,impulses:[]}))
 keys.fill({});seq++
 if(cpu>=0){players[cpu]={};ready[cpu]=true;keys[cpu]={gas:true,steer:0}}
}
init()
function riderFrame(){
 return (duel?frame(race):race).map((r,p)=>{
  const k=keys[p],manual=stage==='race'||k.manual
  return {...r,inkGas:!!(manual&&k.gas),inkTop:inkTarget.get(race[p])??0,steer:manual?k.steer||0:0,brake:!!(manual&&k.brake)}
 })
}
function send(p,data){if(players[p]?.readyState===1)players[p].send(JSON.stringify(data))}
// Retain only the previous field, scoped to this duel. The new view has
// already removed the cards and may even have reused their slots.
const cpuFields=new WeakMap()
function sync(replay=false,reply=null){
 if(replay||!players.every(Boolean)||stage!=='duel')cancelTiming(duel)
  if(stage==='end'&&duel?.recording){
   const record=duel.recording
   delete duel.recording
   writeFile(pathJoin(replayDir,randomUUID()+'.json'),JSON.stringify(record),{flag:'wx',mode:0o600})
    .catch(error=>report('无法保存本局复盘。','不影响对战，本局复盘可能缺失。请检查磁盘空间和写入权限。',{raw:['复盘文件写入失败，请检查本地目录',error]}))
  }
 let lines
 if(replay&&duel){
  const view=duel.view(0)
  lines=voices.plan({...view,...handView(duel,0)},duel.syncTarget,performance.now(),duel.prompt?.kind,duel.damageLoss)
  recordPlay(race,view,lines.timing);history=record(view)
  if(movie)movie.append(duel,seq,stage,riderFrame(),visibleEvents(duel),lines)
  quietAt=performance.now()+8000
 }
 if(cpu>=0&&duel&&replay){
  const g=duel.view(cpu)
  const departure=departureBeat(g.events,cpuFields.get(duel),actorIds)
  cpuFields.set(duel,g.sides.map(side=>side.field))
  if(bot){
   if(stage!=='duel')bot.close()
   else{
    if(botTurn!==g.turn){botTurn=g.turn;turnStart=seq}
    if(duel.actor===cpu)bot.prepare(duel,seq,seq-turnStart+1,g)
   }
  }
  const recovery=g.events.some(e=>e.kind==='damage'&&e.n>0)?hitRecovery:
   g.events.some(e=>e.kind==='strike'||e.kind==='block')?strikeRecovery:0
  // One material batch is a single beat. The bot's place and position
  // answers must not add a destruction pause per monster.
  const tuningLead=pack.voices.tuningMs
  const placement=g.summoning&&['SELECT_PLACE','SELECT_POSITION'].includes(duel.prompt?.kind)
  const msForLayer=()=>g.events.some(x=>x.kind==='arrival')?2100:g.events.some(x=>x.kind==='leave')?950:150
  const chainTime=g.events.reduce((ms,e)=>ms+(e.viaCall?2100:e.kind==='solving'&&(e.depth>1||e.stack.at(-1)?.targets.length>1)?(e.denials?.length?1700:e.stack.at(-1)?.targets.length?1780:860):e.kind==='resolve'&&e.depth>1?245+(e.code===44095762?1500:msForLayer(e)):e.kind==='chain'?300:0),0)
  // Long chains share one CPU wait. Count the individual layers and actual moves only once.
  const playback=g.events.some(e=>e.kind==='solving'&&e.depth>=6)?stackTime(g.events):chainTime
  const nested=g.events.some((e,i)=>e.kind==='arrival'&&e.extra&&g.events[i+1]?.kind==='solving')
  nextMove=Date.now()+(nested?4900:0)+playback+(placement?100:450)+(tuningLead[lines?.tuning]||0)
   +lines.timing.reduce((n,ms)=>n+ms,0)+recovery+(lines.turnBoard?.afterMs??0)
   +departure
 }
 for(const p of [0,1]){
  if(p===cpu||reply&&!replay&&p!==reply.seat)continue
  const game=duel?.view(p)
  if(game?.prompt)attackMenu(duel,game)

  if(game&&replay)Object.assign(game,handView(duel,p))
  if(game){game.events=replay?visibleEvents(duel):[];game.history=history;game.lines=lines}
  send(p,{type:'state',movieId:movie?.id,serverAt:Date.now(),reply:reply?.seat===p?{id:reply.id,status:reply.status}:undefined,cpu,leader,stage,seq,ready,world,track:wireTrackSpec(trackSpec),left,reset,stamp,online:players.map(Boolean),game,notice,race:riderFrame()})
  if(game?.prompt&&stage==='duel'&&players.every(Boolean)){
   const version=seq,origin=duel.prompt
   watchTiming(duel,p,hit=>{
    if(seq===version&&duel?.prompt===origin)send(p,{type:'timingHint',seq,...hit})
   })
  }
 }
}
function attempt(fn){
 try{fn()}catch(e){report('决斗引擎处理本次操作时出错。','本局无法继续，请双方重开并保留日志。',{raw:[e]});stage='error';bot?.close();notice='内核异常，请双方重开 · '+e.message.slice(0,70);cancelTiming(duel);duel?.destroy();duel=null;sync()}
}
function startTrial(){
 leader=trial.first
 for(const r of race){r.meters=r.enemyMeters=trial.meters;r.speed=r.enemySpeed=155}
 duel=new Duel(leader,world,false,[],{setup:trial.setup,preview:true,cpu})
 stage='duel';stamp=tickAt=performance.now();seq++;sync(true)
}
function start(){
 if(stage==='wait'&&ready.every(Boolean)&&trackAck.every(hash=>hash===trackSpec.hash)&&players.every(Boolean)){
  // Warm the selected decks and world before the countdown clock starts.
  // The actual first seat and shuffle are still decided at the gate.
  new Duel(0,world,false,choices).destroy()
  if(cpu>=0&&difficulty!=='easy'&&process.env.RD_CPU!=='classic')bot=computer(cpu,choices[cpu]??presets[cpu],{difficulty})
  stage='count'
  const duration=world===2?6870:3400
  movie=archive.begin({world,cpu,controls:()=>keys,countdown:duration,track:wireTrackSpec(trackSpec),names:pack.names,version:JSON.parse(read('../package.json')).version})
  movie?.sample(riderFrame())
  left=Math.ceil(duration/50);startAt=performance.now()+duration;seq++
 }
 sync()
}
function join(ws){
 let p=-1,legacy=true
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
   if(stage==='wait'&&(p===0||cpu>=0)&&m.track!=null){
    try{
     const next=resolveTrackSpec(m.track)
     if(next.hash!==trackSpec.hash){
      trackSpec=next;clearReady();seq++
     }
    }catch(e){legacy=false;invalidateTrack(p);send(p,{type:'trackError',error:e.message})}
   }
   if(dev&&cpu>=0&&m.training){
    try{trial=practice(m.training);trackSpec=trial.track;clearReady()}
    catch{send(p,{type:'deckError',error:'练习配置无效，请返回调试台检查卡号、区域或地图'});ws.close();return}
   }
   if(players.every(Boolean)){
    tickAt=performance.now()
    if(frozenCount!==null){
     startAt=tickAt+frozenCount
     frozenCount=null
    }
    movie?.resume()
   }
   send(p,{type:'welcome',token:tokens[p]});sync()
   if(trial)startTrial()
   return
  }
  if(m.type==='movieCue'){
   if(movie&&movie.id===m.id)movie.cue(p,m,pack.sounds)
   return
  }
  if(m.type==='keys'){
   if(!players.every(Boolean))return
   keys[p]={manual:!!m.manual,gas:!!m.gas,brake:!!m.brake,steer:[1,-1].includes(m.steer)?m.steer:0};return
  }
  if(m.type==='reset'){
   reset[p]=true
   if(cpu>=0||reset.every(Boolean)||!players[1-p]){
    init();if(!players[1-p])tokens[1-p]=null
   }
   sync();if(trial&&stage==='wait')startTrial();return
  }
  if(stage==='wait'){
   if(m.type==='trackAck'){
    legacy=false
    if(m.hash!==trackSpec.hash)invalidateTrack(p)
    else trackAck[p]=m.hash
    return
   }
   if(m.type==='configure'){
    let changed=false
    if(m.track!=null){
     let next
     try{next=resolveTrackSpec(m.track)}catch(e){legacy=false;invalidateTrack(p);send(p,{type:'trackError',error:e.message});return}
     if(p===0||cpu>=0){
      if(next.hash!==trackSpec.hash){
       trackSpec=next;changed=true
      }
     }else if(next.hash!==trackSpec.hash){
      legacy=false;invalidateTrack(p)
      send(p,{type:'trackMismatch',roomTrack:wireTrackSpec(trackSpec),localHash:next.hash,message:'房主已锁定「'+trackSpec.name+'」，请确认同步房间赛道后再准备'})
      return
     }
    }
    if((p===0||cpu>=0)&&[1,2].includes(m.world)&&m.world!==world){
     world=m.world;changed=true
    }
    if(changed){
     clearReady();seq++;sync()
    }
   }else if(m.type==='ready'){
    if(!ready[p]){
     // Only classic clients that never sent a track confirmation may omit the hash.
     if('trackHash' in m)legacy=false
     if(m.trackHash!==trackSpec.hash&&!(legacy&&trackSpec.id==='classic'&&trackSpec.revision==null)){
      legacy=false;invalidateTrack(p)
      send(p,{type:'trackMismatch',roomTrack:wireTrackSpec(trackSpec),localHash:m.trackHash,message:'本地赛道与房间锁定赛道「'+trackSpec.name+'」不一致，请确认同步后再准备'})
      return
     }
     trackAck[p]=trackSpec.hash
     try{
      choices[p]=m.choice==null?undefined:resolveChoice(m.choice,p)
      if(cpu>=0){
       choices[cpu]=m.opponent==null?undefined:resolveChoice(m.opponent,cpu)
       difficulty=['easy','hard'].includes(m.difficulty)?m.difficulty:'normal'
      }
     }catch(e){send(p,{type:'deckError',error:e.message});return}
    }
    ready[p]=!ready[p];start()
   }
   return
  }
  if(m.type==='timingChoice'){
   if(stage==='duel'&&players.every(Boolean)&&m.seq===seq&&duel.actor===p&&duel.prompt.multi&&Array.isArray(m.choice)){
    const origin=duel.prompt
    watchTiming(duel,p,hit=>{
     if(seq===m.seq&&duel?.prompt===origin)send(p,{type:'timingHint',seq,...hit})
    },m.choice)
   }
   return
  }
  if(m.type==='accelPreview'){
   if(stage==='duel'&&players.every(Boolean)&&m.seq===seq&&duel.actor===p){
    send(p,{type:'accelPreview',seq,index:m.index,ids:accelPreview(duel,p,m.index)})
   }
   return
  }
  if(m.type==='tune'){
   if(stage==='duel'&&players.every(Boolean)&&m.seq===seq&&duel.actor===p){
    const request=Number.isSafeInteger(m.request)?m.request:undefined
    const sets=tuningOptions(duel,p,m.index,request)
    send(p,{type:'tune',seq,index:m.index,request,sets:sets??[],incomplete:sets===null})
   }
   return
  }
  if(m.type==='fieldAim'){
   if(stage==='duel'&&players.every(Boolean)&&m.seq===seq&&duel.actor===p){
    const slots=aimOptions(duel,p,m.index)
    send(p,{type:'fieldAim',seq,index:m.index,request:m.request,slots:slots??[],incomplete:slots===null})
   }
   return
  }
  if(m.type==='answer'||m.type==='answerCheck'){
   const check=m.type==='answerCheck'
   const accepted=!check&&stage==='duel'&&players.every(Boolean)&&m.seq===seq&&(m.index?.tune!=null?commitTuning(duel,p,m.index):answerAttack(duel,p,m.index))
   const reply=Number.isSafeInteger(m.id)?{seat:p,id:m.id,status:accepted?'accepted':m.seq!==seq?'stale':check?'unconfirmed':'rejected'}:null
   if(accepted){
    if(duel.actor!==cpu)prepareReplay(duel)
    seq++;if(duel.winner!=null)stage='end'
    sync(true,reply)
   }else if(reply)sync(false,reply)
  }
 }))
 ws.on('close',()=>{
  if(p<0||players[p]!==ws)return
  if(stage==='count'&&frozenCount===null){
   frozenCount=Math.max(0,startAt-performance.now())
   left=Math.ceil(frozenCount/50)
  }
  if(stage==='count'||stage==='race'||stage==='duel'){
   movie?.pause()
   keys[0]={};keys[1]={}
  }
  players[p]=null;keys[p]={};ready[p]=false;trackAck[p]=null
  if(stage==='wait'||stage==='end')tokens[p]=null
  sync()
 })
}
let tickAt=performance.now()
function sendRaceFrame(record=false){
 const bikes=riderFrame()
 if(record)movie?.sample(bikes)
 for(const p of [0,1])send(p,{type:'race',stamp,race:bikes,stage,left,sprint:trackSpec.sprint})
}
const clock=setInterval(()=>attempt(()=>{
 const now=performance.now(),dt=Math.min(.15,(now-tickAt)/1000)
 tickAt=now
 if(!players.every(Boolean))return
 if(stage==='duel'){
  if(cpu>=0&&duel.actor===cpu&&Date.now()>=nextMove&&(!bot||bot.ready)){
   const prev=duel.prompt.kind
   if(bot){if(!bot.play(duel,seq))throw Error("电脑提示已过期")}
   else if(!duel.answer(cpu,decide(duel.view(cpu))))throw Error('电脑操作失败')
   if(duel.actor!==cpu)prepareReplay(duel)
   seq++;if(duel.winner!=null)stage='end'
   sync(true)
   if(prev==='SELECT_POSITION'||prev==='SELECT_PLACE'&&!duel.summoning)nextMove+=3300
  }
  advance(race,keys,dt,trackSpec.route);stamp=now
  const bikes=riderFrame()
  if(bikes[0].meters!==bikes[1].meters)leader=Number(bikes[1].meters>bikes[0].meters)
  const pass=voices.pass(bikes,now,now>quietAt&&duel.prompt?.kind==='SELECT_IDLECMD')
  if(stage==='duel')movie?.sample(bikes,pass)
  for(const p of [0,1])if(p!==cpu)send(p,{type:'pace',stamp,race:bikes,leader,pass})
 }
 if(stage==='count'){
  left=Math.max(0,Math.ceil((startAt-now)/50))
  if(left<=0){movie?.launch();stage='race'}
 }
 if(stage==='race'){
  const result=sprintTick(race,keys,dt,trackSpec,cpu,randomInt)
  stamp=now
  if(result){
   const {first,fraction}=result
   // Publish the actual crossing sample before the synchronous core starts.
   // Neither the result nor the shuffled decks are sent in this motion packet.
   sendRaceFrame()
   movie?.gate(first,fraction,dt,riderFrame(),result.atGate)
   leader=first;stage='duel';duel=new Duel(first,world,false,choices,{record:!!replayDir,preview:true,cpu})

   const after=performance.now(),extra=Math.min(.15,(after-now)/1000)
   if(extra>.002)advance(race,keys,extra,trackSpec.route)
   stamp=tickAt=after;seq++;sync(true);return
  }
 }
 if(stage==='count'||stage==='race')sendRaceFrame(true)
}),50)
return {join,dispose(){bot?.close();clearInterval(clock);cancelTiming(duel);duel?.destroy()}}
}
const shared=room()
wss.on('connection',(ws,req)=>{
 const cpu=new URL(req.url,'http://localhost').searchParams.get('cpu')
 if(!['0','1'].includes(cpu))return shared.join(ws)
 const privateRoom=room(Number(cpu))
 privateRoom.join(ws)
 ws.on('close',()=>privateRoom.dispose())
})
const messages=startupMessages(status,pack,BUILTIN_TRACKS.length)
record(messages.join('\n'))
for(const line of messages)console.log(line)
if(pack.skipped.length||status.wrongPack||status.wrongGame)logLocation()
if(occupied.length)report('端口 '+preferred+' 已被占用，本次改用 '+port+'。','可以继续游玩，请使用下方新链接。',{raw:occupied})
const base='http://127.0.0.1:'+port
if(dev)console.log('开发调试台 '+base+'/dev')
console.log('游戏已就绪，请保留此窗口，按 Ctrl+C 退出。')
console.log('单人游玩  '+base+'/play?seat=0&solo')
console.log('本机双人  '+base+'/')
