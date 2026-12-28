// Only fixed event names and numeric measurements. Never serialize a game, error or URL.
export function eventLog(limit=400,now=Date.now){
 const entries=[]
 function record(event,...data){
  if(!/^[a-z][a-z-]{0,31}$/.test(event))return
  if(entries.length>=limit)entries.shift()
  entries.push({at:now(),event,data:data.slice(0,6).map(n=>Number.isFinite(n)?n:null)})
 }
 return {record,reset:()=>{entries.length=0},snapshot:()=>entries.slice()}
}

export function guardedFrames(draw,report,request=requestAnimationFrame){
 let failures=0
 function frame(now){
  try{draw(now);failures=0}
  catch(error){
   failures++
   report(error,failures)
   if(failures>=3)return
  }
  request(frame)
 }
 request(frame)
}

export function diagnostics(build,zip,bytes,dev){
 const {record,snapshot,reset}=eventLog()
 let last=0,sampled=0
 function frame(now,motion){
  if(scene&&!dev&&motion){
   if(Number.isFinite(motion.meters))scene.meters=Math.round(motion.meters)
   const v=motion.v??motion.speed
   if(Number.isFinite(v))scene.speed=Math.round(v)
  }
  if(last&&now-last>2000)record('frame-gap',Math.round(now-last))
  last=now
  if(now-sampled<15000)return
  sampled=now
  const info=window.__rdStats?.()?.renderer
  if(info)record('resources',info.memory.geometries,info.memory.textures,info.programs?.length)
 }
 document.addEventListener('visibilitychange',()=>record(document.hidden?'hidden':'visible'))
 for(const type of ['freeze','resume'])document.addEventListener(type,()=>record(type))
 for(const type of ['webglcontextlost','webglcontextrestored'])document.addEventListener(type,()=>record(type),true)
 window.addEventListener('error',e=>record('script-error',e.lineno,e.colno))
 window.addEventListener('unhandledrejection',()=>record('promise-error'))
 const watching=globalThis.location?.pathname==='/watch'
 const key='rd.diag.2.'+(watching?'movie':dev?'dev':document.documentElement.dataset.seat)
 const errors=[],server=[],actions=[]
 let movie,review,previous,scene,track,lastSeq,lastStage
 const push=(list,row,max=120)=>{list.push(row);if(list.length>max)list.shift()}
 const report=()=>({schema:2,build,movie,mode:watching?'movie':dev?'lab':'play',at:Date.now(),track,events:snapshot(),server,errors,actions,scene})
 try{
  const prev=JSON.parse(localStorage.getItem(key))
  if(prev?.schema===2&&Date.now()-prev.at<7*86400000)previous=prev
 }catch{}
 const save=()=>{try{localStorage.setItem(key,JSON.stringify(report()))}catch{}}
 const failure=error=>{
  const frames=String(error?.stack??'').split('\n').slice(1,9).map(s=>s.match(/client\.js:(\d+):(\d+)/)?.slice(1).map(Number)).filter(Boolean)
  push(errors,{at:Date.now(),name:['TypeError','RangeError','SyntaxError','ReferenceError'].includes(error?.name)?error.name:'Error',frames},24)
  save()
 }
 function state(a,seat){
  if(a.seq===lastSeq&&a.stage===lastStage&&!a.reply)return
  lastSeq=a.seq;lastStage=a.stage
  if(!watching){
   if(a.movieId&&a.game)movie={id:a.movieId,seat,seq:a.seq,turn:a.game.turn}
   else if(a.movieId&&['count','race'].includes(a.stage))movie={id:a.movieId,seat,step:a.stage==='race'?1:0,turn:0}
   else if(a.stage==='wait')movie=undefined
  }
  track=typeof a.track?.id==='string'&&/^[a-z0-9-]{1,40}$/.test(a.track?.id)?a.track.id:'custom'
  const g=a.game
  // Only visible monster positions, with the reporting seat on the bottom row.
  const board=g?.sides&&[seat,1-seat].flatMap(p=>Array.from({length:5},(_,i)=>{
   const c=g.sides[p].field[i]
   return c?.position&5&&Number.isSafeInteger(c.code)?c.code*(c.position&12?-1:1):0
  }))
  if(board&&track!=='custom'){
   const slot=Math.max(0,board.findIndex(Boolean))
   scene={version:1,track,slots:board,meters:scene?.meters??0,speed:scene?.speed??0,slot,rate:1,target:board.findIndex((c,i)=>c&&(i<5)!==(slot<5))}
  }
  const f=window.__rdStats?.().formation
  if(f)record('formation',a.seq,f.activeCards,f.activeEvents,f.cachedObjects,f.disposedObjects)
  push(server,{board,at:Date.now(),sent:a.serverAt,seat,seq:a.seq,stage:a.stage,turn:g?.turn,phase:g?.phase,active:g?.active,online:a.online?.map(Boolean),reply:a.reply?.status,
   events:g?.events?.slice(-40).map(e=>[e.kind,...[e.p,e.i,e.j].map(n=>Number.isInteger(n)?n:null)])})
  if(a.stage==='end'||a.reply)save()
 }
 const button=document.getElementById('diagnostics')
 function download(batch){
  save()
  const current=report(),files={}
  const add=(name,obj)=>files[name]=bytes(JSON.stringify(obj,null,2))
  add('summary.json',{schema:2,build,at:current.at,track,mode:current.mode,display:[innerWidth,innerHeight,devicePixelRatio]})
  add('client.json',{events:current.events,errors,actions})
  add('server-state.json',server)
  if(previous){
   add('previous.json',previous)
   if(previous.scene)add('previous-scene.json',previous.scene)
  }
  if(movie)add('movie.json',movie)
  if(review)add('review.json',review)
  if(dev&&batch?.version===1&&batch.items)add('batch.json',batch)
  if(scene)add('scene.json',scene)
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([zip(files)],{type:'application/zip'}))
  a.download='RidingDuel-Diagnostic-'+Date.now()+'.zip'
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),10000)
 }
 button.onclick=download
 const clear=document.createElement('button')
 clear.textContent='清除记录'
 clear.onclick=()=>{
  movie=review=previous=undefined;server.length=errors.length=actions.length=0;reset()
  try{localStorage.removeItem(key)}catch{}
  clear.textContent='已清除'
 }
 button.after(clear)
 window.addEventListener('pagehide',save)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)save()})
 setInterval(save,5000)
 document.addEventListener('click',e=>{
  const b=e.target.closest?.('button')
  if(!b||b===clear||b===button)return
  const id=b.id||b.parentElement?.id||''
  push(actions,[Date.now(),/^[a-zA-Z-]{1,28}$/.test(id)?id:'button',lastSeq])
 },true)
 window.addEventListener('error',e=>failure(e.error))
 window.addEventListener('unhandledrejection',e=>failure(e.reason))
 if(build.skipped?.length){
  const note=document.createElement('small')
  note.textContent='部分素材不可用，已使用默认资源 · '+build.skipped.join('、')+(build.missingVoice?' · 缺少 '+build.missingVoice+'，请合并素材包后重启':'')
  document.getElementById('diagnostics').parentElement.after(note)
 }
 record('startup')
 return {movie:t=>{movie=t},review:t=>{review=t},recent:snapshot,errorCount:()=>errors.at(-1)?.at,record,frame,state,failure,download,clear:clear.onclick,scene:v=>{
  // Do not copy private trial hands or text inputs into diagnostic archives.
  const {tools,...publicScene}=v
  scene=publicScene;track=v.track
 }}
}
