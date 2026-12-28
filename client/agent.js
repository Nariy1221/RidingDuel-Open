import {movieScene} from './movie-scene.mjs'
import {Vector3} from 'three'
import {normalize,actions,presets,reviewTask} from './agent-task.mjs'
export function installAgent({$,root,note,pool,tracks,db,state,tools,restore,simulate,play,snapshot,lock,diag}){
 const wait=()=>new Promise(resolve=>requestAnimationFrame(resolve))
 const {cards}=window.__labView
 let running=false,report,elapsed,index
 const round=x=>Math.round(x*1000)/1000
 function read(ms){
  const {renderer,formation,trackId}=window.__rdStats()
  const {render,memory}=renderer
  const visible=o=>{for(let a=o;a;a=a.parent)if(!a.visible)return false;return true}
  let finite=true
  const xyz=v=>{const p=v.toArray();if(!p.every(Number.isFinite))finite=false;return p.map(round)}
  const objects=cards.children.map(o=>{
   const slot=o.userData.p*5+o.userData.i,bones=[]
   o.traverse(b=>{
    if(!b.matrixWorld.elements.every(Number.isFinite))finite=false
    if(b.isBone)bones.push(xyz(b.getWorldPosition(new Vector3())))
   })
   const w=o.labJoints
   if(w)for(let j=0;j<w.length;j+=12)bones.push(xyz(o.localToWorld(new Vector3(w[j+3],w[j+7],w[j+11]))))
   if(o.perform983&&o.actor?.rig983)o.actor.rig983.center.forEach((c,j)=>bones.push(xyz(o.localToWorld(new Vector3(...c).applyMatrix4(o.perform983.mats[j])))))
   const sockets=tools.points(o).filter(v=>v?.isVector3).map(xyz)
   return {slot,code:Math.abs(report.task.slots[slot]),actor:!!o.actor,visible:visible(o),position:xyz(o.getWorldPosition(new Vector3())),bones,sockets}
  })
  const frame={ms,trackId,meters:round(state.motion.meters),speed:state.motion.v,finite,objects,formation,calls:render.calls,triangles:render.triangles,geometries:memory.geometries,textures:memory.textures,programs:renderer.programs.length,hit:!!state.strike?.hit}
  const t=report.task,obj=objects.find(o=>o.slot===t.slot)
  const tests={finite:finite&&Number.isFinite(frame.meters),actor:t.slots.some(Boolean)&&t.slots.every((c,i)=>!c||objects.some(o=>o.slot===i&&o.actor)),target:t.target!==-1&&objects.some(o=>o.slot===t.target),visible:obj?.visible,bones:obj?.bones.length,socket:obj?.sockets.length,empty:objects.length===0}
  for(const [k,v] of Object.entries(tests))if(!v&&t.checks.includes(k))report.failures.push({ms,check:k})
  if(t.maxCalls!=null&&frame.calls>t.maxCalls)report.failures.push({ms,check:'maxCalls',actual:frame.calls})
  if(t.action.startsWith('sync')){
   frame.phase=document.getElementById('app').dataset.sync20
   frame.rings=+document.body.dataset.rings
   frame.stars=+document.body.dataset.stars
   if(ms>=500&&ms<=2600&&!frame.phase)report.failures.push({ms,check:'syncStage'})
  }
  if(!t.action.startsWith('sync')&&t.action!=='exit'&&t.slots.some((c,i)=>c&&!objects.some(o=>o.slot===i)))report.failures.push({ms,check:'missingObject'})
  if(trackId!==t.track)report.failures.push({ms,check:'track'})
  report.samples.push(frame)
  return {ms,objects:objects.length,calls:frame.calls}
 }
 function end(){
  running=false;root.inert=false;lock(false);play(false)
 }
 async function start(input){
  if(running||root.inert||root.querySelector('aside').inert||root.querySelector('footer').inert)throw Error('调试台正在运行其他任务')
  const task=normalize(input,tracks,db)
  running=true;root.inert=true;lock(true)
  try{
   elapsed=0;index=0
   report={errorsBefore:diag.errorCount(),schema:1,task,build:BUILD_INFO,viewport:[innerWidth,innerHeight,devicePixelRatio],samples:[],failures:[],performance:null}
   const before=diag.recent()
   $('repeat').checked=false
   await restore({...task,slots:Array(10).fill(0),slot:0,target:-1})
   await restore(task)
   tools.camera(task)
   for(let i=0;i<24;i++){simulate(1/60);if(i%8===7)await wait()}
   tools.jumpTo(task.meters)
   simulate(0)
   if(task.action!=='idle')tools.begin(actions[task.action])
   play(false);simulate(0)
   const falls=diag.recent().filter(e=>!before.includes(e)&&e.event.endsWith('-fallback'))
   report.basicAppearance=task.slots.map(Math.abs).filter(c=>c&&!pool.includes(c))
   report.fallbacks=falls
   if(task.checks.includes('noFallback')&&(report.basicAppearance.length||falls.length||BUILD_INFO.skipped?.length))report.failures.push({check:'noFallback'})
   report.impactMs=state.strike?Math.round(state.strike.impact*1000):null
   return {captureMs:task.captureMs}
  }catch(e){end();throw e}
 }
 async function next(){
  if(!running||index>=report.task.captureMs.length)throw Error('没有待采样帧')
  const ms=report.task.captureMs[index++]
  let n=0
  while(ms-elapsed>.00001){
   const dt=Math.min(1000/60,ms-elapsed)
   simulate(dt/1000);elapsed+=dt
   if(++n%10===0)await wait()
  }
  return read(ms)
 }
 async function finish(){
  if(!running)throw Error('尚未启动')
  try{
   const t=report.task
   if(index!==t.captureMs.length)throw Error('采样不完整')
   if(t.checks.includes('impact')&&!report.samples.some(s=>s.hit))report.failures.push({check:'impact',expectedMs:report.impactMs})
   if(t.frames){
    const intervals=[],costs=[]
    let last=performance.now()
    for(let i=-12;i<t.frames;i++){
     await wait()
     const begin=performance.now()
     simulate(1/60)
     if(i>=0){intervals.push(round(begin-last));costs.push(round(performance.now()-begin))}
     last=begin
    }
    const q=(a,p)=>[...a].sort((a,b)=>a-b)[Math.ceil(a.length*p)-1]
    report.performance={p50:q(intervals,.5),p95:q(intervals,.95),cpuP95:q(costs,.95),intervals,costs}
    if(t.maxP95!=null&&report.performance.p95>t.maxP95)report.failures.push({check:'maxP95',actual:report.performance.p95})
   }
   if(report.errorsBefore!==diag.errorCount())report.failures.push({check:'noErrors'})
   delete report.errorsBefore
   report.ok=!report.failures.length
   return report
  }finally{end()}
 }
 async function run(task){
  const plan=await start(task);try{for(const _ of plan.captureMs)await next();return await finish()}
  catch(e){if(running)end();throw e}
 }
 window.rdAgent={version:1,start,next,finish,run,snapshot}
 return async function openReview(params){
  const key=params.get('scene')
  const time=params.get('ms')
  try{
   let input
   if(key==='movie'){
    const id=params.get('id'),seat=Number(params.get('seat')),step=Number(params.get('step'))
    if(!/^[a-f0-9-]{36}$/.test(id)||![0,1].includes(seat)||!Number.isSafeInteger(step))throw Error('录像定位参数不正确')
    const res=await fetch('/api/replays/'+id+'/'+seat,{headers:{'X-Local-Replay':'1'}})
    if(!res.ok)throw Error('录像不可用，请检查本地录像库')
    const data=await res.json()
    input=movieScene(data,seat,step)
    const t=tracks.find(t=>t.id===input.track)
    if(!t||t.id==='custom')throw Error('当前调试台缺少对应赛道')
    input.meters%=t.route.length
    diag.movie({id,seat,step,turn:data.frames[step].game.turn})
   }else if(key==='custom'){
    const payload=location.hash.slice(1)
    if(!/^[A-Za-z0-9_-]{1,4096}$/.test(payload))throw Error('场景数据缺失或过长')
    const bytes=Uint8Array.from(atob(payload.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0))
    input=JSON.parse(new TextDecoder().decode(bytes))
   }else if(Object.hasOwn(presets,key))input=presets[key]
   else throw Error('找不到指定场景')
   if(time!=null&&!/^\d{1,4}$/.test(time))throw Error('定位时间无效')
   const task=reviewTask(input,time==null?undefined:Number(time),tracks,db)
   const result=await run(task)
   const ms=task.captureMs.at(-1)
   diag.review(task)
   diag.record('review-open',ms,task.slot,task.target)
   diag.scene(snapshot())
   if(key.startsWith('escort')&&task.action==='idle'){
    $('again').cruise=async()=>{
     if(running)return
     try{await run({...task,captureMs:[0]});play(true);note('巡航重播中 · 可随时暂停')}
     catch(e){note(e.message)}
    }
   }
   const tips=task.action==='idle'?'点继续巡航':'点重播从头看，点继续往后看'
   const warning=!result.ok?'采样异常 · ':result.basicAppearance.length||result.fallbacks.length?'部分素材已回退 · ':''
   note(warning+actions[task.action]+' · '+(ms/1000).toFixed(2)+' 秒 · '+tips)
  }catch(e){
   play(false);diag.record('review-invalid')
   note('无法打开验收场景 · '+String(e.message).slice(0,70))
  }
 }
}
