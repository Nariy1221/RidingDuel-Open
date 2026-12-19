// Only fixed event names and numeric measurements. Never serialize a game, error or URL.
export function eventLog(limit=400,now=Date.now){
 const entries=[]
 function record(event,...data){
  if(!/^[a-z][a-z-]{0,31}$/.test(event))return
  if(entries.length>=limit)entries.shift()
  entries.push({at:now(),event,data:data.slice(0,6).map(n=>Number.isFinite(n)?n:null)})
 }
 return {record,snapshot:()=>entries.slice()}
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

export function diagnostics(build){
 const {record,snapshot}=eventLog()
 let last=0,sampled=0
 function frame(now){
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
 document.getElementById('diagnostics').onclick=()=>{
  const data={schema:1,build,events:snapshot()}
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}))
  a.download='riding-diagnostics-'+Date.now()+'.json'
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),10000)
 }
 if(build.skipped?.length){
  const note=document.createElement('small')
  note.textContent='部分素材不可用，已使用默认资源 · '+build.skipped.join('、')
  document.getElementById('diagnostics').parentElement.after(note)
 }
 record('startup')
 return {record,frame}
}
