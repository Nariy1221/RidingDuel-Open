import {command,shortcut} from './shortcuts.js'
// Keep diagnostics off the hot path until the user asks for them.
export function performancePanel(renderer){
 const gl=renderer.getContext(), debug=gl.getExtension('WEBGL_debug_renderer_info')
 const device=gl.getParameter(debug?.UNMASKED_RENDERER_WEBGL??gl.RENDERER)
 const ext=gl.getExtension('EXT_disjoint_timer_query_webgl2')
 const box=document.createElement('div')
 box.id='perf-panel'
 box.style.cssText='position:fixed;z-index:2147483646;top:16%;left:12px;max-width:calc(100vw - 24px);width:326px;box-sizing:border-box;background:#061422ed;border-left:3px solid #60f6ed;padding:10px 13px;color:#d9ecff;font:13px/1.6 Consolas,monospace;white-space:pre-wrap;overflow-wrap:anywhere;pointer-events:none;font-variant-numeric:tabular-nums'
 box.hidden=true
 document.body.append(box)
 const title=document.createElement('strong'),details=document.createTextNode('')
 title.style.cssText='display:block;font-size:17px;color:#75f6ee;border-bottom:1px solid #366074;margin-bottom:5px;padding-bottom:4px'
 box.append(title,details)
 let frames=[],last=0,at=0,start=0,draw=0,gpu=null,pending=null,active=false
 function reset(){
  frames=[];last=at=0;gpu=null
  if(pending)gl.deleteQuery(pending)
  pending=null
 }
 function show(value){
  box.hidden=!value
  reset()
  title.textContent=shortcut('F3')+'　采样中…';details.data=''
 }
 window.showPerf=show
 function toggle(e){
  if(command(e)!=='F3'||document.getElementById('settings')?.open)return
  e.preventDefault();e.stopImmediatePropagation()
  if(e.repeat)return
  if(parent!==window&&parent.togglePerf)parent.togglePerf()
  else show(box.hidden)
 }
 window.addEventListener('keydown',toggle,true)
 document.addEventListener('visibilitychange',reset)
 function begin(){
  if(!box.hidden)start=performance.now()
 }
 let autoReset
 function beforeDraw(){
  if(box.hidden)return
  if(ext&&!gl.isContextLost()){
   const disjoint=gl.getParameter(ext.GPU_DISJOINT_EXT)
   if(disjoint)gpu=null
   if(pending&&(disjoint||gl.getQueryParameter(pending,gl.QUERY_RESULT_AVAILABLE))){
    if(!disjoint)gpu=gl.getQueryParameter(pending,gl.QUERY_RESULT)/1e6
    gl.deleteQuery(pending);pending=null
   }
   if(!pending&&!disjoint&&frames.length%8===0){
    pending=gl.createQuery()
    if(pending){gl.beginQuery(ext.TIME_ELAPSED_EXT,pending);active=true}
   }
  }
  // Reset once after warmup and accumulate sky and main passes together.
  autoReset=renderer.info.autoReset
  renderer.info.autoReset=false
  renderer.info.reset()
  draw=performance.now()
 }
 function afterDraw(){
  if(box.hidden)return
  renderer.info.autoReset=autoReset
  draw=performance.now()-draw
  if(active){gl.endQuery(ext.TIME_ELAPSED_EXT);active=false}
 }
 function end(now){
  if(box.hidden||document.hidden)return
  if(last&&now>last)frames.push({now,dt:now-last,cpu:performance.now()-start,draw})
  last=now
  if(now-at<400||frames.length<2)return
  at=now
  frames=frames.filter(f=>now-f.now<3000)
  const avg=k=>frames.reduce((s,f)=>s+f[k],0)/frames.length
  const times=frames.map(f=>f.dt).sort((a,b)=>a-b),worst=times.at(-1)
  const pct=p=>times[Math.max(0,Math.ceil(times.length*p)-1)]
  const {render,memory}=renderer.info
  const heap=performance.memory?.usedJSHeapSize
  const rd=window.__rdStats?.()
  const lines=[
   '近 3 秒 · 动画回调间隔 (ms)',
   '中位 '+pct(.5).toFixed(1)+'   P95 '+pct(.95).toFixed(1)+'   P99 '+pct(.99).toFixed(1)+'   峰值 '+worst.toFixed(1),
   'CPU 回调 '+avg('cpu').toFixed(2)+' ms  含提交 '+avg('draw').toFixed(2),
   'GPU 3D '+(gpu!=null?gpu.toFixed(2)+' ms':ext?'采样中':'不可用'),
   '绘制 '+render.calls+' 次   三角形 '+render.triangles,
   '纹理 '+memory.textures+'   几何体 '+memory.geometries,
   'JS 堆 '+(heap?Math.round(heap/1048576)+' MB':'不可用'),
   gl.drawingBufferWidth+' × '+gl.drawingBufferHeight+'   抗锯齿 '+(gl.getContextAttributes()?.antialias?'开':'关'),
   device
  ]
  if(rd){
   if(rd.timing?.firstMs!=null){
    const {firstMs,last}=rd.timing
    lines.splice(6,0,'提交首帧 '+Math.round(firstMs)+' ms   切图 '+(last?Math.round(last.ms)+' ms':'—'))
   }
   lines.splice(6,0,'赛道 '+rd.trackId+' ('+(rd.loadedThemes.join(',')||'classic')+')  对象 '+rd.formation.activeCards+'/'+rd.formation.cachedObjects+' 释'+rd.formation.disposedObjects)
  }
  title.textContent=shortcut('F3')+'   '+(1000/avg('dt')).toFixed(1)+' FPS · 最低 '+Math.round(1000/worst)
  details.data=lines.join('\n')
 }
 return {begin,beforeDraw,afterDraw,end}
}

// Navigation start -> first submitted road frame. No GPU fence or per-frame sampling.
export function trackTimings(now=()=>performance.now()){
 let pending=null,firstMs=null,last=null
 return {
  begin(id){pending={id,start:now()}},
  submitted(){
   if(!pending)return
   const end=now()
   if(firstMs===null)firstMs=end
   else last={id:pending.id,ms:end-pending.start}
   pending=null
  },
  get firstMs(){return firstMs},
  get last(){return last}
 }
}
