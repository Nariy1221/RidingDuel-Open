import {reviewList} from './review-list.mjs'
import {limits} from './agent-task.mjs'

export async function startBatch({$,root,params,tracks,db,diag,snapshot,play,tools,paused}){
 const key=params.get('batch')
 if(!/^[a-f0-9]{20}$/.test(key))throw Error('无效清单')
 const res=await fetch('/dev/reviews/'+key,{headers:{'X-Local-Lab':'review'},signal:AbortSignal.timeout(6000)})
 if(!res.ok)throw Error('清单已失效，请重新生成链接')
 const list=reviewList(await res.json(),tracks,db),items=list.items
 const ui=document.createElement('section')
 ui.id='batchUI'
 ui.innerHTML=`<style>
 #batchUI{position:fixed;inset:0;z-index:60;display:grid;grid-template-columns:224px minmax(0,1fr);grid-template-rows:58px minmax(0,1fr) 122px;pointer-events:none;color:#e6eef9;font:14px/1.4 "Microsoft YaHei",sans-serif;--line:#263549;--mint:#6ef0d2;--panel:#0e1826;--muted:#a1b3cb}
 #batchUI>*{pointer-events:auto;background:var(--panel);min-width:0}
 #batchUI :is(button,input,select){position:static;min-width:0;height:34px;padding:0 12px;margin:0;font:inherit;color:inherit;border:1px solid #33455c;background:#152335;border-radius:7px;cursor:pointer;white-space:nowrap}
 #batchUI button:hover{border-color:var(--mint);color:white}
 #batchUI button:disabled{opacity:.38;cursor:default}
 #batchUI button.on,#batchUI #exportBatch{background:var(--mint);border-color:transparent;color:#071d1d;font-weight:700}
 #batchUI .line{display:flex;align-items:center;gap:8px}
 #batchUI .grow{flex:1;min-width:0}
 #batchUI .cut{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
 #batchUI .bar{grid-column:1/-1;border-bottom:1px solid var(--line);padding:0 18px;gap:12px}
 #batchUI .brand{color:var(--mint);letter-spacing:2px;font-weight:bold;font-size:13px;border-right:1px solid #38485c;padding-right:15px}
 #batchUI #heading{font-size:17px}
 #batchUI .rail{grid-row:2/4;border-right:1px solid var(--line);padding:16px 10px;overflow:auto;scrollbar-width:thin}
 #batchUI small,#batchUI .dim{color:var(--muted);font-size:12px}
 #batchUI .railhead{padding:0 8px 14px}
 #batchUI progress{width:100%;height:5px;display:block;margin-top:10px;accent-color:var(--mint)}
 #batchUI #list button{display:flex;width:100%;align-items:center;text-align:left;gap:10px;border-color:transparent;padding:0 8px;height:42px;background:transparent;margin:1px 0}
 #batchUI #list button:hover{background:#18283c}
 #batchUI #list button.active{background:#193137;color:var(--mint);border-color:#2c5f61}
 #batchUI .num{font:12px monospace;color:#879cb5}
 #batchUI .group{margin:12px 6px 4px;font-weight:bold}
 #batchUI .group:first-child{margin-top:0}
 #batchUI #list button{height:30px;font-size:13px}
 #batchUI .state{font-size:12px;color:#a2b4ca}
 #batchUI [data-mark="通过"] .state{color:var(--mint)}
 #batchUI [data-mark="有问题"] .state{color:#ff957e}
 #batchUI [data-mark="待确认"] .state{color:#ffcc72}
 #batchUI .screen{display:flex;flex-direction:column;background:none;pointer-events:none;position:relative}
 #batchUI .tabs{padding:9px 16px;pointer-events:auto;background:#0a1320;border-bottom:1px solid var(--line)}
 #batchUI #modes button{border:0;background:#1b293a;font-size:13px;height:31px}
 #batchUI #modes button.active{background:#184340;color:var(--mint)}
 #batchUI #object{font-size:16px;min-width:0}
 #batchUI #viewArea{position:relative;display:grid;place-items:center}
 #batchUI #wait{z-index:5;font-size:14px;background:#07101ee8;border:1px solid #324760;padding:12px 20px;border-radius:8px;box-shadow:0 4px 24px #0008}
 #batchUI .bottom{border-top:1px solid var(--line);padding:9px 16px;display:flex;flex-direction:column;gap:7px}
 #batchUI #hintLine{color:#c5d4e7;font-size:13px}
 #batchUI #timelineBatch{padding:0;accent-color:var(--mint);height:18px}
 #batchUI #clock{font:13px monospace;color:var(--mint);font-variant-numeric:tabular-nums}
 #batchUI #comment{cursor:text;background:#091321;user-select:text}
 #batchUI #flagIssue.on{background:#ff9f88}#batchUI #flagHold.on{background:#ffd382}
 #batchUI .keys{padding:15px 7px;color:var(--muted);font-size:12px}
 #batchUI [hidden]{display:none!important}
 #batchUI #count{font:14px monospace;color:var(--mint)}
 #batchUI.compact{grid-template-columns:0 minmax(0,1fr)}
 #batchUI.compact .rail{visibility:hidden;padding:0}
 @media(max-width:1050px){#batchUI{grid-template-columns:184px minmax(0,1fr);font-size:13px}#batchUI :is(button,input,select){padding:0 7px}#batchUI .brand{display:none}#batchUI .bar{gap:6px;padding:0 9px}}
 @media(max-width:760px){#batchUI{grid-template-columns:0 minmax(0,1fr);grid-template-rows:50px minmax(0,1fr) 134px}#batchUI .rail{position:fixed;top:50px;bottom:0;width:210px;z-index:2}#batchUI #heading,#batchUI #object,#batchUI #clock{display:none}#batchUI .bottom{padding:10px 6px}#batchUI .line{gap:4px}#batchUI #comment{width:80px}#batchUI .tabs{padding:5px}#batchUI #modes button{padding:0 5px}}
 </style>
 <div class="bar line">
  <button id="catalogBtn" title="展开或收起清单">☰　清单</button><span class="brand">演出验收</span><strong id="heading" class="grow cut"></strong>
  <span id="count"></span><button id="back" title="上一个（←）">‹ 上一个</button><button id="forward" title="下一个（→）">下一个 ›</button>
  <button id="autoBatch">▷ 连播</button><button id="exportBatch">导出反馈</button>
 </div>
 <div class="rail"><div class="railhead"><div class="line"><b class="grow">验收进度</b><small id="done"></small></div><progress id="bar"></progress></div><div id="list"></div>
 <div class="keys">← → 切换场景　R 重播<br>空格 暂停 / 继续<br>1 通过　2 有问题　3 待确认</div></div>
 <div class="screen"><div class="tabs line"><strong id="object" class="grow cut"></strong><div id="modes" class="line"></div></div>
 <div id="viewArea" class="grow"><div id="wait" role="status">正在准备场景…</div></div></div>
 <div class="bottom">
  <div class="line"><div id="hintLine" class="grow cut"></div><small id="saveState"></small></div>
  <div class="line"><button id="replayBatch" title="从头重播（R）">↻ 重播</button><button id="playBatch">▶ 继续</button>
   <input id="timelineBatch" class="grow" type="range" min="0" max="7000" step="1" aria-label="动作时间">
   <span id="clock"></span><button id="focus">关键帧</button>
   <select id="rateBatch" aria-label="播放倍率"><option value=".25">0.25×</option><option value=".5">0.5×</option><option value="1" selected>1×</option><option value="2">2×</option></select>
  </div>
  <div class="line"><button id="flagOK">✓ 通过</button><button id="flagIssue">! 有问题</button><button id="flagHold">? 待确认</button><input id="comment" maxlength="300" class="grow" placeholder="记录当前场景的问题或备注，随反馈包导出" aria-label="当前场景备注"></div>
 </div>`
 root.hidden=true
 document.body.append(ui)
 const el=id=>ui.querySelector('#'+id)
 const app=document.getElementById('app')
 const compact=()=>ui.classList.toggle('compact')
 if(innerWidth<=760)compact()
 el('catalogBtn').onclick=compact
 function fit(){
  const b=el('viewArea').getBoundingClientRect()
  app.style.setProperty('--lab-left',b.left+b.width/2+'px')
  app.style.setProperty('top',b.top+b.height/2+'px','important')
  app.style.setProperty('--lab-scale',Math.max(.05,Math.min(b.width/1600,b.height/900)))
 }
 new ResizeObserver(fit).observe(el('viewArea'))
 window.addEventListener('resize',fit);fit()
 document.title=el('heading').textContent=list.title
 const store='rd.batch.1.'+key
 let saved={}
 try{saved=JSON.parse(localStorage.getItem(store)||'{}')||{}}catch{}
 const tags=['通过','有问题','待确认'],flags=['flagOK','flagIssue','flagHold'].map(el)
 const marks=items.map((_,i)=>{
  const a=saved.marks?.[i]
  return {tag:tags.includes(a?.tag)?a.tag:'',note:String(a?.note||'').slice(0,300),ms:Number.isSafeInteger(a?.ms)?a.ms:null}
 })
 let index=0,busy=false,auto=false,failed=false,drag=false,idle=0,last=0
 const groups=new Map()
 const rows=items.map((x,i)=>{
  if(!groups.has(x.name)){
   const title=document.createElement('div')
   title.className='group cut';title.textContent=x.name;title.title=x.name
   const group=document.createElement('div')
   el('list').append(title,group);groups.set(x.name,group)
  }
  const b=document.createElement('button')
  b.innerHTML='<span class="num"></span><span class="grow cut"></span><span class="state"></span>'
  b.children[0].textContent=String(i+1).padStart(2,'0')
  b.children[1].textContent=x.mode;b.title=x.name+' · '+x.mode
  b.onclick=()=>load(i,false,marks[i].tag==='有问题'?marks[i].ms:undefined)
  groups.get(x.name).append(b)
  return b
 })
 function save(){
  try{localStorage.setItem(store,JSON.stringify({index,marks}));el('saveState').textContent='本机已保存'}
  catch{el('saveState').textContent='无法暂存，请导出反馈'}
 }
 function progress(){
  const done=marks.filter(m=>m.tag).length
  el('done').textContent=done+' / '+items.length+' 已标记'
  el('bar').max=items.length;el('bar').value=done
  rows.forEach((b,i)=>{
   b.dataset.mark=marks[i].tag
   b.lastChild.textContent=marks[i].tag||'·'
   b.classList.toggle('active',index===i)
  })
  flags.forEach((b,i)=>b.classList.toggle('on',marks[index].tag===tags[i]))
 }
 function header(){
  const x=items[index]
  el('count').textContent=(index+1)+' / '+items.length
  el('hintLine').title=el('hintLine').textContent=x.hint
  el('object').textContent=x.name
  el('comment').value=marks[index].note
  el('modes').replaceChildren()
  items.forEach((item,i)=>{
   if(item.name!==x.name)return
   const b=document.createElement('button')
   b.textContent=item.mode;b.classList.toggle('active',i===index);b.onclick=()=>load(i,false,marks[i].tag==='有问题'?marks[i].ms:undefined)
   el('modes').append(b)
  })
  el('focus').textContent='关键帧 '+(x.ms/1000).toFixed(2)+'s'
  progress()
  rows[index].scrollIntoView({block:'nearest'})
 }
 const max=()=>items[index].scene.action==='idle'?5000:limits[items[index].scene.action]
 const pos=()=>Math.min(max(),Math.round(items[index].scene.action==='idle'?idle:tools.age*1000))
 function time(ms){
  if(!drag)el('timelineBatch').value=ms
  const text=(ms/1000).toFixed(2)+' / '+(max()/1000).toFixed(2)+' s'
  if(el('clock').textContent!==text)el('clock').textContent=text
 }
 function controls(){
  el('back').disabled=busy||!index;el('forward').disabled=busy||index===items.length-1
  el('playBatch').textContent=paused()?'▶ 继续':'Ⅱ 暂停'
  el('autoBatch').classList.toggle('on',auto)
  el('autoBatch').textContent=auto?'停止连播':'▷ 连播'
  for(const b of ui.querySelectorAll('#list button,#modes button,.bottom button,.bottom input,.bottom select,#autoBatch,#exportBatch'))b.disabled=busy||failed&&!b.closest('#list,#modes')
 }
 async function load(i,continuous=false,at){
  if(busy||!items[i])return
  busy=true;failed=false;drag=false;auto=continuous;play(false);index=i
  const item=items[i],task=item.scene
  if(innerWidth<=760)ui.classList.add('compact')
  header();controls()
  const wait=el('wait')
  wait.hidden=false;wait.textContent='正在准备 '+item.name+'…'
  try{
   const ms=continuous?0:Math.min(max(),Math.max(0,at??item.ms))
   const result=await window.rdAgent.run({...task,captureMs:ms===item.ms?task.captureMs:[ms]})
   diag.review(task);diag.scene(snapshot());diag.record('batch-open',i,ms,task.result||0)
   idle=ms;el('timelineBatch').max=max();time(ms)
   $('rate').value=el('rateBatch').value
   if(!result.ok)throw Error('场景检查失败，请切换或重新加载')
   if(result.basicAppearance.length||result.fallbacks.length)el('hintLine').textContent='部分模型回退 · '+item.hint
   wait.hidden=true
   history.replaceState(null,'','/dev?batch='+key+'&item='+i+(at!=null?'&at='+ms:''))
   save()
   if(continuous&&!document.hidden)play(true)
   else auto=false
  }catch(e){
   failed=true;auto=false;play(false)
   wait.textContent='加载失败 · '+String(e.message).slice(0,90)
  }finally{busy=false;controls()}
 }
 function stop(){auto=false;play(false);if(!busy&&!drag)time(pos());controls()}
 function replay(){if(busy||failed)return;load(index,true).then(()=>{auto=false;controls()})}
 function toggle(){
  if(busy||failed)return
  if(paused()&&pos()>=max())return replay()
  if(!paused())return stop()
  auto=false;play(true);controls()
 }
 function mark(i){
  if(busy||failed)return
  stop()
  const m=marks[index]
  m.tag=m.tag===tags[i]?'':tags[i];m.ms=pos()
  save();progress()
 }
 flags.forEach((b,i)=>b.onclick=()=>mark(i))
 el('comment').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)e.target.blur()}
 el('comment').onfocus=()=>{if(!busy)stop()}
 el('comment').oninput=e=>{const m=marks[index];m.note=e.target.value;m.ms=pos();save()}
 el('back').onclick=()=>load(index-1);el('forward').onclick=()=>load(index+1)
 el('replayBatch').onclick=replay;el('playBatch').onclick=toggle
 el('autoBatch').onclick=()=>auto?stop():load(index===items.length-1&&pos()>=max()?0:index,true)
 el('focus').onclick=()=>load(index)
 el('rateBatch').onchange=e=>{$('rate').value=e.target.value}
 el('timelineBatch').oninput=e=>{drag=true;stop();time(+e.target.value)}
 el('timelineBatch').onchange=e=>{drag=false;e.target.blur();load(index,false,+e.target.value)}
 el('exportBatch').onclick=()=>{
  stop()
  const ms=pos(),t=items[index].scene
  diag.review(t);diag.scene(snapshot());diag.record('lab-position',ms,t.slot,t.target)
  diag.download({...list,index,position:ms,marks})
  el('saveState').textContent='已导出本批反馈'
 }
 window.addEventListener('keydown',e=>{
  if(e.repeat||e.altKey||e.ctrlKey||e.metaKey||busy||/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return
  const fn={ArrowLeft:()=>load(index-1),ArrowRight:()=>load(index+1),KeyR:replay,Space:toggle,Digit1:()=>mark(0),Digit2:()=>mark(1),Digit3:()=>mark(2)}[e.code]
  if(fn){e.preventDefault();fn()}
 })
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
 function tick(t){
  const dt=last?t-last:0;last=t
  if(!busy&&!failed&&!drag&&!paused()){
   idle+=Math.min(80,dt)*Number($('rate').value)
   time(pos())
   if(pos()>=max()){
    if(auto&&index+1<items.length)load(index+1,true)
    else stop()
   }
  }
  requestAnimationFrame(tick)
 }
 const start=Number(params.get('item')??saved.index??0)
 const at=params.has('at')?Number(params.get('at')):undefined
 await load(items[start]?start:0,false,Number.isFinite(at)?at:undefined)
 requestAnimationFrame(tick)
}
