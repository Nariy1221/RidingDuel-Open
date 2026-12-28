import {entrance} from '../racing/tempo.mjs'
import {startBatch} from './review-ui.js'
import {elapsed} from '../effects/time20.js'
import {installAgent} from './agent.js'
import {toolbox} from './lab-tools.js'
import {listTracks} from '../racing/tracks.mjs'
import {beats} from '../racing/beats.mjs'
import {exchange} from '../effects/combat.js'
export function lab({initial,draw,codes,models,actors,db,actorIds,available,ensureModel,loadCards,road,setTrack,showCards,strike,diag}){
 window.onkeydown=window.onkeyup=null
 document.getElementById('start').hidden=true
 const root=document.createElement('section')
 root.id='lab'
 document.body.append(root)
 root.innerHTML=`<style>
 #app{left:var(--lab-left,50%)!important;transform:scale(var(--lab-scale)) translate(-50%,-50%)!important}
 #world,#wind{transform:none!important;visibility:visible!important;pointer-events:none!important}
 #app>:not(#world,#wind,[data-lab-close]>.equation){display:none!important}
 #lab{position:fixed;inset:0;pointer-events:none;font:14px/1.5 "Microsoft YaHei",sans-serif;color:#e8f4ff;z-index:50}
 #lab aside,#lab header,#lab footer,#lab #note{pointer-events:auto;background:#081422f5;border:1px solid #365166;border-radius:12px;padding:12px;box-shadow:0 8px 32px #0005}
 #lab aside{position:absolute;right:12px;top:64px;width:290px;bottom:82px;overflow:auto}
 #lab header,#lab footer{position:absolute;display:flex;align-items:center;gap:8px;left:12px;right:12px;padding:8px 12px}
 #lab header{top:8px}#lab footer{bottom:10px}#lab #note{position:absolute;left:12px;bottom:82px;max-width:50vw;color:#9adde7;padding:7px 12px;font-size:12px}
 #lab b{color:#7df4df;letter-spacing:1px}#lab output{margin-right:auto;font:13px monospace;color:#bce5ff}
 #lab button,#lab input,#lab select{position:static;min-width:0;margin:0;border:1px solid #365166;border-radius:6px;background:#152a40;color:#eefaff;font:inherit;padding:6px;line-height:20px;text-shadow:none;box-shadow:none;height:auto;transform:none}
 #lab button:hover,#lab button.on{background:#81edd9;color:#081b2a}#lab button:disabled{opacity:.5}
 #lab input[type=range]{flex:1;accent-color:#80edd9;padding:0}
 #lab aside>select,#lab aside>input{width:100%;margin:3px 0}
 #lab .row{display:flex;gap:6px;margin:6px 0;align-items:center}#lab .row>*{flex:1}
 #lab h3{font-size:13px;margin:12px 0 4px;color:#86ddff;border-top:1px solid #304557;padding-top:10px}
 #lab small{color:#adc5db}#lab #grid{display:grid;grid-template-columns:repeat(5,1fr);gap:4px}
 #lab #grid button{font-size:12px;padding:4px 1px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
 #lab [hidden]{display:none!important}
 @media(max-height:830px){#lab aside{padding:9px 12px}#lab aside button,#lab aside input,#lab aside select{padding:4px;font-size:13px}#lab .row{margin:4px 0}#lab h3{margin:6px 0 2px;padding-top:5px}#lab aside>select,#lab aside>input{margin:2px 0}}
 @media(max-width:950px){#lab{font-size:12px}#lab output{font-size:11px}#lab header,#lab footer{gap:3px}#lab aside{width:255px}}
 </style>
 <header><b>骑乘决斗　/　调试台</b><output id="stats"></output><button id="movies">录像库</button><button id="dump">诊断包</button><button id="toggle">收起面板</button></header>
 <aside><b>01　赛道巡航</b><select id="labTrack"></select>
 <div class="row"><small>车速 km/h</small><input type="number" min="0" max="400" value="165" id="speedInput"></div>
 <input type="range" min="0" max="400" value="165" id="velocity">
 <h3>02　怪兽布置 · 先选槽位</h3><small>上排为对方，下排为我方</small><div id="grid"></div>
 <input id="find" placeholder="输入卡名或卡号筛选"><select id="model"></select>
 <div class="row"><button id="put" class="on">放置</button><button id="guard">攻 / 守</button><button id="del">移除</button></div>
 <div class="row"><button id="pair">双龙对照</button><button id="fill">满场</button><button id="empty">清场</button></div>
 <h3>03　动作预览</h3><select id="target"></select>
 <div class="row"><button id="entry">登场</button><button id="attack">攻击</button><button id="exit">破坏</button></div>
 <h3>04　场景</h3><div class="row"><button id="save">暂存</button><button id="restore">恢复</button><button id="out">导出</button><button id="in">导入</button></div><input hidden type="file" id="file" accept=".json">
 <small>仅预览表现，不执行决斗规则。空格暂停，H 隐藏面板。</small></aside>
 <div id="note">准备赛道…</div>
 <footer><button id="pause">暂停</button><button id="step">单帧</button><select id="rate"><option value=".25">0.25×</option><option value=".5">0.5×</option><option selected value="1">1×</option><option value="2">2×</option></select><input type="range" min="0" step="1" id="pos"><input type="number" min="0" step="1" style="width:80px" id="meter"><span id="total"></span></footer>`
 const $=id=>root.querySelector('#'+id),note=t=>$('note').textContent=t
 function fit(){
  const w=innerWidth-(root.querySelector('aside').hidden?0:304)
  const app=document.getElementById('app')
  app.style.setProperty('--lab-left',w/2+'px')
  app.style.setProperty('--lab-scale',Math.max(.1,Math.min(w/1600,(innerHeight-126)/900)))
 }
 window.addEventListener('resize',fit);fit()
 const tracks=listTracks(),pool=[...new Set([...actorIds,...Object.keys(available??{}).map(Number),...codes.slice(0,5)])].filter(c=>db[c]?.type&1)
 const options=(el,items)=>el.replaceChildren(...items.map(([v,t])=>new Option(t,v)))
 options($('labTrack'),tracks.map(t=>[t.id,t.name]))
 const filter=()=>options($('model'),pool.filter(c=>(db[c].name+c).includes($('find').value.trim())).map(c=>[c,db[c].name+' · '+c]))
 $('find').oninput=filter;filter()
 if(pool.includes(44508094))$('model').value='44508094'
 const state=initial(),zero=()=>Array(10).fill(0)
 let slots=zero(),slot=0,track=tracks[0],m=0,v=165,paused=false,advance=false,dirty=true,loading=false,last=0,clock=performance.now(),samples=[],lastStats=0
 const now=performance.now.bind(performance)
 // Only the isolated preview uses a simulation clock. Do not change timers or network time.
 function virtual(fn){
  const saved=performance.now
  try{performance.now=()=>clock;return fn()}finally{performance.now=saved}
 }
 const key='rd.lab.scene1'
 state.phase='battle';state.focusDuel=true
 const codeAt=i=>Math.abs(slots[i]),idx=i=>i%5+(i>=5?10:0)
 const label=i=>`${i<5?'我':'敌'}${i%5+1} ${db[codeAt(i)]?.name??'空'}${slots[i]<0?' · 守':''}`
 let tools
 const snapshot=()=>({version:1,tools:tools?.settings(),track:track.id,meters:Math.round(m),speed:v,slots:[...slots],slot,rate:+$('rate').value,target:+$('target').value})
 function select(i){
  slot=i
  $('grid').replaceChildren()
  for(const j of [5,6,7,8,9,0,1,2,3,4]){
   const b=document.createElement('button')
   b.title=label(j);b.textContent=slots[j]?(slots[j]<0?'守':'')+db[codeAt(j)].name:(j%5+1)+' · 空'
   b.className=i===j?'on':'';b.onclick=()=>{select(j);note(label(j))}
   $('grid').append(b)
  }
  options($('target'),slots.flatMap((c,j)=>c&&(i<5)!==(j<5)?[[j,'目标 · '+label(j)]]:[]).concat([[-1,'直击对方骑手']]))
  dirty=true
 }
 function redraw(){
  state.fields=[0,5].map(start=>Array.from({length:10},(_,k)=>k>=5||!slots[start+k]?null:codes.indexOf(codeAt(start+k))))
  state.def=[0,5].map(start=>new Set([0,1,2,3,4].filter(k=>slots[start+k]<0)))
  state.values=state.fields.map((row,p)=>row.map((id,i)=>id==null?null:db[codes[id]][state.def[p].has(i)?"defense":"attack"]))
  virtual(()=>showCards(state,draw));state.cast=null;dirty=true
 }
 function cancel(){state.action=-1;state.strike=null;state.attackTime=0;state.target=-1}
 async function place(next,selected=slot){
  if(loading)return
  loading=true;root.querySelector('aside').inert=true
  try{
   const ids=[...new Set(next.map(Math.abs).filter(Boolean))]
   note('载入模型…')
   await Promise.all([loadCards(ids),...ids.map(ensureModel)])
   tools?.stop();cancel()
   if(!next.some(Boolean)){
    state.phase='ready';slots=zero();redraw();state.phase='battle'
   }
   slots=[...next];redraw();select(selected)
   note(label(slot)+'　·　场上 '+slots.filter(Boolean).length+' 只')
   diag.record('lab-place',slot,codeAt(slot),slots.filter(Boolean).length)
  }finally{loading=false;root.querySelector('aside').inert=false}
 }
 const change=c=>place(slots.map((a,i)=>slot===i?c:a))
 $('put').onclick=()=>+$('model').value?change(+$('model').value):note('请先选择模型')
 $('guard').onclick=()=>change(-slots[slot])
 $('del').onclick=()=>change(0)
 $('empty').onclick=()=>place(zero(),0)
 $('fill').onclick=()=>+$('model').value?place(zero().fill(+$('model').value)):note('请先选择模型')
 $('pair').onclick=()=>{const a=zero();a[0]=pool.includes(44508094)?44508094:pool[0];a[5]=pool.includes(99585850)?99585850:pool[1];return place(a,0)}
 function setSpeed(x){v=Math.min(400,Math.max(0,x));$('speedInput').value=$('velocity').value=v;dirty=true}
 $('velocity').oninput=$('speedInput').onchange=e=>setSpeed(+e.target.value)
 function jump(x){m=Math.max(0,Math.min(track.route.length-0.01,x));dirty=true}
 $('pos').oninput=$('meter').onchange=e=>jump(+e.target.value)
 function route(id){
  const next=tracks.find(t=>t.id===id)
  setTrack(id);track=next;state.theme=track.theme
  $('labTrack').value=id;$('pos').max=$('meter').max=Math.floor(track.route.length)
  $('total').textContent='/ '+Math.round(track.route.length)+' m'
  jump(0);note(track.name);diag.record('lab-track',tracks.indexOf(track))
 }
 $('labTrack').onchange=e=>route(e.target.value)

 const play=on=>{paused=!on;if(paused)tools?.paused();else tools?.resume();dirty=true;$('pause').textContent=paused?'继续':'暂停'}
 $('pause').onclick=()=>play(paused);$('step').onclick=()=>{play(false);advance=true}
 $('toggle').onclick=()=>{const a=root.querySelector('aside');a.hidden=!a.hidden;fit();$('toggle').textContent=a.hidden?'展开面板':'收起面板'}
 const navLocked=()=>root.querySelector('footer').inert
 window.addEventListener('keydown',e=>{
  if(batch||e.repeat||root.inert||navLocked()||/INPUT|SELECT/.test(e.target.tagName))return
  if(e.code==='Space'){e.preventDefault();$('pause').click()}
  if(e.code==='KeyH')$('toggle').click()
 })
 let syncResult
 function run(kind){
  if(!slots[slot])return note('请先在选中槽位放置怪兽')
  const p=+(slot>=5),i=slot%5,target=+$('target').value
  if(kind==='攻击'&&slots[slot]<0)return note('请先切换到攻击表示')
  cancel();play(true)
  document.getElementById('app').toggleAttribute('data-lab-close',kind==='同调特写')
  if(kind.startsWith('同调')){
   const choice=({'同调骑行':'ride','同调特写':'close','同调专场':'blue'})[kind]
   const anime=choice==='blue',lead=.36,seconds=lead+elapsed(8,anime)
   const tuners=[],others=[]
   for(let j=0;j<5;j++){
    const n=5*p+j,code=codeAt(n)
    if(!code)continue
    const tuner=!!(db[code].type&4096)
    ;(tuner?tuners:others).push({j,code,tuner,level:db[code].level})
    state.departures.set(idx(n),'material');slots[n]=0
   }
   const plan={...entrance(state.tempo,true,false),start:seconds,stage20:{result:syncResult,tuners,others,choice,seconds,anime,lead}}
   slots[slot]=syncResult
   state.cast={p,i,sync:true,age:0}
   const prior=state.arrivals
   state.arrivals=new Map([[idx(slot),{sync:true,plan,counts:{count:tuners.reduce((a,t)=>a+t.level,0),stars:others.reduce((a,t)=>a+t.level,0)}}]])
   try{redraw()}finally{state.arrivals=prior}
   select(slot)
  }else if(kind==='攻击'){
   const sides=state.fields.map((row,a)=>({field:row.map((id,k)=>id==null?null:{...db[codes[id]],code:codes[id],position:state.def[a].has(k)?4:1})}))
   const j=target%5,hit=beats({events:[{kind:'strike',p,i,j}],sides})[0]
   state.action=idx(slot);state.target=target<0?-1:idx(target)
   state.strike={...strike(models[state.fields[p][i]],false),impact:hit/1000,began:clock,exchange:exchange(sides[p].field[i],sides[1-p].field[j]),turn921:2}
  }else{
   const c=slots[slot]
   state.departures.set(idx(slot),kind==='破坏'?'destroy':'resolved')
   slots[slot]=0;redraw()
   if(kind==='登场'){slots[slot]=c;state.cast={p,i,sync:!!(db[Math.abs(c)].type&8192),age:0};redraw()}
   select(slot)
  }
  note(kind+' · '+(p?'对方':'我方')+(i+1));diag.record('lab-action',slot,target,['攻击','登场','破坏'].indexOf(kind))
 }
 for(const [id,k] of [['attack','攻击'],['entry','登场'],['exit','破坏']])$(id).onclick=()=>run(k)
 async function restore(x){
  if(x?.version!==1||!tracks.some(t=>t.id===x.track)||!Number.isFinite(x.meters)||!Number.isFinite(x.speed)||![.25,.5,1,2].includes(x.rate)||!Number.isInteger(x.slot)||x.slot<0||x.slot>9||!Array.isArray(x.slots)||x.slots.length!==10||!x.slots.every(c=>Number.isInteger(c)&&(!c||db[Math.abs(c)]?.type&1)))throw Error()
  play(false);tools?.apply(x.tools);route(x.track);setSpeed(x.speed);jump(x.meters);$('rate').value=x.rate
  if(x.result&&x.slots.some(Boolean)){
   syncResult=x.result
   await Promise.all([loadCards([x.result,...x.slots.map(Math.abs).filter(Boolean)]),ensureModel(x.result)])
  }
  await place(x.slots,x.slot)
  if([...$('target').options].some(o=>+o.value===x.target))$('target').value=x.target
  note(slots.some(c=>c&&!pool.includes(Math.abs(c)))?'已恢复 · 缺少专属模型的卡使用基础外观':'场景已恢复 · 点继续播放')
 }
 $('save').onclick=()=>{try{localStorage.setItem(key,JSON.stringify(snapshot()));note('已暂存至当前浏览器')}catch{note('无法暂存，请导出文件')}}
 $('restore').onclick=async()=>{try{await restore(JSON.parse(localStorage.getItem(key)))}catch{note('没有可用的暂存场景')}}
 $('out').onclick=()=>{
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(snapshot(),null,2)],{type:'application/json'}))
  a.download='scene-'+Date.now()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
 }
 $('in').onclick=()=>$('file').click()
 $('file').onchange=async e=>{
  try{const f=e.target.files[0];if(!f||f.size>16384)throw Error();await restore(JSON.parse(await f.text()))}
  catch{note('场景文件无效，或当前素材包缺少赛道或模型')}
  e.target.value=''
 }
 $('movies').onclick=()=>window.open('/replays','_blank','noopener')
 $('dump').onclick=()=>{diag.record('lab-position',Math.round(+$('timeline').value*1000),slot,+$('target').value);diag.scene(snapshot());diag.download()}
 tools=toolbox({root,$,note,options,db,snapshot,restore,place,play,state,dirty:()=>dirty=true,now,select,run,redraw,getSlots:()=>slots,getSlot:()=>slot,setSlots:v=>slots=v,jump,diag,simulate})
 route(track.id);select(0);redraw()
 const resume=sessionStorage.getItem('rd.resume')
 const params=new URLSearchParams(location.search)
 const batch=params.has('batch')
 const review=batch||params.has('scene')
 if(review)sessionStorage.removeItem('rd.resume')
 if(resume&&!review){
  sessionStorage.removeItem('rd.resume')
  try{restore(JSON.parse(resume)).catch(()=>note('重载完成，原场景无法恢复'))}catch{}
 }
 const info=window.__rdStats().renderer
 function frame(){
  if(tools.seeking||controlled)return
  const real=now(),elapsed=real-last;last=real
  if(!paused||advance||dirty){
   const dt=advance?1/60:paused?0:Math.min(.08,elapsed/1000)*+$('rate').value
   advance=dirty=false;simulate(dt)
   if(document.activeElement!==$('meter'))$('meter').value=Math.floor(m)
   $('pos').value=Math.floor(m)
   diag.frame(real)
   if(real-lastStats>400||paused)diag.scene(snapshot())
   if(!paused&&elapsed>0)samples.push(elapsed)
   report(real)
  }
 }
 function simulate(dt){
   clock+=dt*1000
   tools.step(dt,paused)
   m=(m+dt*v/3.6)%track.route.length
   state.motion={v,otherV:v,meters:m,gap:0,x:-2.4,otherX:2.4,own:{},other:{}}
   state.race.speed=state.race.enemySpeed=v
   if(state.action>=0){
    state.attackTime+=dt
    if(state.attackTime+(controlled?1e-9:0)>=state.strike.impact)state.strike.hit=true
    if(state.attackTime>state.strike.impact+2.2)cancel()
   }
   info.autoReset=false;info.reset()
   try{
    virtual(()=>road(dt,state))
   }finally{info.autoReset=true;tools.overlay()}
 }
 function report(real){
   if(real-lastStats>400||paused){
    const fps=samples.length?Math.round(1000*samples.length/samples.reduce((a,b)=>a+b)):0
    $('stats').textContent=(paused?'暂停':fps+' FPS')+' · 绘制 '+info.render.calls+' · '+(info.render.triangles/10000).toFixed(1)+' 万三角 · 纹理 '+info.memory.textures
    diag.record('lab-stats',fps,info.render.calls,info.render.triangles,info.memory.textures,Math.floor(m))
    samples=[];lastStats=real
   }
 }
 function tick(){
  try{frame()}catch(e){play(false);dirty=false;note('绘制异常，请导出诊断包或清场');diag.failure(e);console.error(e)}
  requestAnimationFrame(tick)
 }
 let controlled=false
 if(review||params.has('agent'))play(false)
 const openReview=installAgent({$,root,note,pool,tracks,db,state,tools,restore,simulate,play,snapshot,lock:value=>{controlled=value;dirty=false},diag})
 function ready(){last=now();tick();window.stageCurtain.reveal()}
 if(batch)startBatch({$,root,params,tracks,db,diag,snapshot,play,tools,paused:()=>paused}).catch(e=>note('清单载入失败 · '+e.message)).finally(ready)
 else if(review)openReview(params).finally(ready)
 else ready()
}
