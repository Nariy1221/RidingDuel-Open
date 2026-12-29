import {stagePoint} from './viewport.js'
import {drawCue,drawRate} from '../racing/beats.mjs'
import {Vector3} from 'three'
export function toolbox({root,$,simulate,note,options,db,snapshot,restore,place,play,state,dirty,now,select,run,redraw,getSlots,getSlot,setSlots,jump,diag}){
 const aside=root.querySelector('aside')
 const original=document.createElement('div')
 original.className='tab'
 while(aside.firstChild)original.append(aside.firstChild)
 aside.append(original)
 const nav=document.createElement('nav')
 root.querySelector('header b').after(nav)
 const panes=[original]
 const add=html=>{const d=document.createElement('div');d.className='tab';d.innerHTML=html;aside.append(d);panes.push(d)}
 add(`<b>骑手动作</b>
 <div class="row"><select id="who"><option value="0">我方骑手</option><option value="1">对方骑手</option></select></div>
 <div class="row"><button id="drawLab">抽卡</button><button id="castLab">出牌</button></div>
 <div class="row"><button id="hurtLab">受击</button><button id="fallLab">翻车</button></div>
 <div class="row"><button id="followRider">骑手近景</button><button id="rideDefault">默认镜头</button></div><h3>声音试听</h3>
 <input id="soundFilter" placeholder="筛选文件名 · YOU / JAK / fx">
 <select id="sound"></select>
 <div class="row"><button id="listen">试听</button><button id="muteLab">停止</button></div>
 <div class="row"><label><input id="syncAudio" type="checkbox" checked> 跟随动作</label><button id="autoSound">匹配语音</button></div>
 <small>触发时间（毫秒，从动作起点计算）</small>
 <input id="delay" type="number" min="0" max="7000" step="10" value="600">
 <div class="row"><span>音量</span><input type="range" min="0" max="1" value=".65" step=".05" id="gain"></div>
 <small>时间轴可拖动定位。声音随倍率变化，单帧和定位静音。可在场景页触发怪兽动作。</small>`)
 add(`<b>摄影机</b><select id="view"><option value="game">游戏跟随</option><option value="object">选中怪兽</option><option value="bike">我方骑手</option><option value="other">对方骑手</option><option value="road">赛道定向</option></select>
 ${[['yaw','水平角',-180,180,0],['pitch','仰俯角',-40,89,12],['dist','距离',1,60,11],['lens','视野',15,95,45],['height','高度偏移',-10,12,0]].map(([id,t,min,max,v])=>`<div class="row"><small>${t}</small><span id="${id}N">${v}</span></div><input type="range" min="${min}" max="${max}" step=".5" value="${v}" id="${id}">`).join('')}
 <div class="row"><button id="resetView">恢复跟随</button><button id="front">正面</button><button id="side">侧面</button></div>
 <h3>选中怪兽 · 结构检查</h3>
 <div class="row"><label><input type="checkbox" id="rig"> 骨架</label><label><input type="checkbox" id="socket"> 挂点</label></div>
 <small id="rigInfo">先在场景页选择一个已布置的槽位。</small>
 <div class="row"><button id="camAttack">攻击</button><button id="camEntry">登场</button></div>`)
 add(`<b>练习局 · 真实规则</b><p><small>沿用当前赛道、里程和场上怪兽。上排为电脑，下排为你。跳过起跑，按规则进入首回合。</small></p>
 <select id="first"><option value="0">我方先手</option><option value="1">电脑先手</option></select>
 <div class="row"><button id="p0" class="on">我方</button><button id="p1">电脑</button></div>
 ${[0,1].map(p=>`<div id="side${p}" class="tab" ${p?'hidden':''}>
 ${[['lp','生命值',4000],['hand','手牌',''],['back','盖放魔陷',''],['grave','墓地',''],['removed','除外',''],['top','牌顶顺序',''],['extra','额外卡组（空则默认）','']].map(([k,t,v])=>`<small>${t}</small><input id="${k}${p}" value="${v}" placeholder="输入卡号，空格分隔">`).join('')}</div>`).join('')}
 <small>留空表示空区域。牌顶置于固定基础卡组上，先手照常抽牌。魔陷限 5 张，其他列表各限 8 张。</small>
 <div class="row"><button id="sampleTrial">同调示例</button><button id="launch" class="on">开始练习</button></div>`)
 add(`<b>素材与性能</b>
 <p><small>重新读取本副本的 Pack，重新校验所有素材，保留当前布置。重建期间仅本验收服务短暂重启。请先关闭此服务的对局页面。</small></p>
 <div class="row"><button id="reloadLab">重新加载素材</button></div>
 <h3>自动压力测试</h3><small>选择模型后依次测试空场、单只、双方各一只、十只满场及清场，结束后恢复原布置。</small>
 <div class="row"><small>每组帧数</small><select id="duration"><option>60</option><option>120</option><option>300</option></select></div>
 <div class="row"><button id="stress">开始测试</button><button id="stopStress">中止</button></div>
 <small id="result" style="white-space:pre-line;display:block;user-select:text"></small>
 <div class="row"><button id="exportTest" disabled>导出结果</button></div>`)
 const style=document.createElement('style')
 style.textContent=`#lab nav{display:flex;gap:3px}#lab nav button{padding:5px 9px}#lab .tab>select,#lab .tab>input{width:100%;margin:3px 0}#lab .tab p{margin:6px 0}#lab #rigInfo{display:block;line-height:1.6}#lab #stats{white-space:nowrap;font-size:12px}
 #lab #timeline{flex:1}#lab #pos{flex:.85}#lab footer{gap:6px}#lab footer small{font:12px monospace}#lab input[type=checkbox]{accent-color:#79e9d4}
 @media(max-width:1170px){#lab header b{display:none}#lab #stats{overflow:hidden;text-overflow:ellipsis;min-width:0}#lab footer{font-size:12px;gap:3px}}
 @media(max-height:820px){#lab aside .tab>select,#lab aside .tab>input{margin:2px 0}}`
 root.append(style)
 function tab(i){panes.forEach((d,j)=>{d.hidden=j!==i;nav.children[j].className=j===i?'on':''})}
 ;['场景','骑手音效','镜头','练习局','性能'].forEach((text,i)=>{
  const b=document.createElement('button');b.textContent=text;b.onclick=()=>tab(i);nav.append(b)
 })
 tab(0)
 $('pos').insertAdjacentHTML('beforebegin','<button id="again">重播</button><label><input type="checkbox" id="repeat">循环</label><input id="timeline" type="range" value="0" min="0" max="6" step=".01" title="动作时间轴"><small id="seconds">0.00 s</small><span>里程</span>')
 const {scene,cards}=window.__labView
 const canvas=document.createElement('canvas')
 canvas.width=1600;canvas.height=900;canvas.id='labOverlay'
 canvas.style.cssText='position:absolute;inset:0;display:block!important;pointer-events:none'
 document.getElementById('app').append(canvas)
 const ctx=canvas.getContext('2d')
 const target=()=>cards.children.find(o=>o.userData.i+5*o.userData.p===getSlot())
 let camera,undo
 const originalRender=scene.onBeforeRender
 scene.onBeforeRender=function(_,sc,cam,...rest){
  originalRender.call(this,_,sc,cam,...rest)
  if(!cam.isPerspectiveCamera)return
  camera=cam
  const mode=$('view').value,obj=target()
  if(mode==='game'||(mode==='object'&&!obj))return
  const {position,quaternion,fov}=cam.clone(false)
  undo=()=>{cam.position.copy(position);cam.quaternion.copy(quaternion);cam.fov=fov;cam.updateProjectionMatrix();cam.updateMatrixWorld()}
  const focus=mode==='object'?obj.getWorldPosition(new Vector3()):new Vector3(mode==='bike'?-2.4:mode==='other'?2.4:0,1.3,mode==='road'?-7:0)
  if(mode==='bike'||mode==='other'){
   const b=window.__labView.bikes?.[mode==='bike'?0:1]
   if(b){b.getWorldPosition(focus);focus.y+=1.25}
  }
  if(mode==='object')focus.y+=(obj.dimensions?.y||obj.height||0)*obj.scale.y*.45
  focus.y+=+$('height').value
  cam.position.setFromSphericalCoords(+$('dist').value,(90-$('pitch').value)*Math.PI/180,+$('yaw').value*Math.PI/180).add(focus)
  cam.lookAt(focus);cam.fov=+$('lens').value;cam.updateProjectionMatrix();cam.updateMatrixWorld()
 }
 function overlay(){
  ctx.clearRect(0,0,1600,900)
  try{
   const obj=target()
   if(!camera||!obj){$('rigInfo').textContent='请先在场景页选中怪兽';return}
   if(!$('rig').checked&&!$('socket').checked){$('rigInfo').textContent='显示真实骨骼与模型公开的发射点。';return}
   const xy=w=>{
    const q=w.clone().project(camera)
    if(Math.abs(q.z)>1)return null
    const {x,y}=stagePoint(q)
    return [x,y]
   }
   let n=0,count=0
   ctx.strokeStyle='#42fada';ctx.fillStyle='#c7fff4';ctx.lineWidth=2
   if($('rig').checked)obj.traverse(b=>{
    if(!b.isBone)return
    n++
    const a=xy(b.getWorldPosition(new Vector3())),c=b.parent?.isBone&&xy(b.parent.getWorldPosition(new Vector3()))
    if(!a)return
    if(c){ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...c);ctx.stroke()}
    ctx.fillRect(a[0]-2,a[1]-2,4,4)
   })
   if($('rig').checked&&obj.labJoints){
    const w=obj.labJoints
    for(let j=0;j<w.length;j+=12){
     const a=xy(obj.localToWorld(new Vector3(w[j+3],w[j+7],w[j+11])))
     n++
     if(a){ctx.beginPath();ctx.arc(...a,5,0,Math.PI*2);ctx.fill();ctx.stroke()}
    }
   }
   const r=obj.actor?.rig983
   if($('rig').checked&&r&&obj.perform983){
    const pts=r.center.map((c,j)=>xy(obj.localToWorld(new Vector3(...c).applyMatrix4(obj.perform983.mats[j]))))
    pts.forEach((a,j)=>{
     n++
     if(!a)return
     const b=pts[r.parents[j]]
     if(b){ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.stroke()}
     ctx.fillRect(a[0]-3,a[1]-3,6,6)
    })
   }
   if($('socket').checked){
    const points=readPoints(obj)
    for(const v of points){
     if(!v?.isVector3)continue
     count++
     const a=xy(v);if(!a)continue
     ctx.beginPath();ctx.arc(...a,9,0,Math.PI*2);ctx.strokeStyle='#ffdf67';ctx.lineWidth=4;ctx.stroke()
     ctx.fillStyle='white';ctx.font='bold 20px sans-serif';ctx.fillText('挂点 '+count,a[0]+14,a[1])
    }
   }
   $('rigInfo').textContent=[$('rig').checked?(n?n+' 个骨骼节点':'该模型未公开运行时骨骼'):'',$('socket').checked?(count?count+' 个发射挂点':'该模型未公开发射挂点'):''].filter(Boolean).join(' · ')
  }finally{undo?.();undo=null}
 }
 const sliders=['yaw','pitch','dist','lens','height']
 for(const id of sliders)$(id).oninput=()=>{$(id+'N').textContent=$(id).value;if($('view').value==='game')$('view').value=target()?'object':'road';dirty()}
 for(const id of ['rig','socket','view'])$(id).onchange=dirty
 $('resetView').onclick=()=>{$('view').value='game';for(const id of sliders){$(id).value=$(id).defaultValue;$(id+'N').textContent=$(id).value}dirty()}
 for(const id of ['front','side'])$(id).onclick=()=>{$('view').value=target()?'object':'bike';const o=target()
  const extent=o?Math.max(o.dimensions?.x||0,o.dimensions?.y||0,o.dimensions?.z||0)*o.scale.x:3
  $('dist').value=Math.max(5,Math.min(58,Math.ceil(extent*1.5)));$('dist').oninput()
  $('yaw').value=id==='side'?90:180;$('yaw').oninput()}
 $('camAttack').onclick=()=>$('attack').click()
 $('camEntry').onclick=()=>$('entry').click()

 $('followRider').onclick=()=>{
  $('view').value=+$('who').value?'other':'bike'
  for(const [id,x] of Object.entries({dist:4,yaw:135,pitch:6,height:0,lens:39})){$(id).value=x;$(id).oninput()}
 }
 $('rideDefault').onclick=()=>$('resetView').click()
 const voiceKeys=PACK_SOUNDS,clip=new Audio()
 clip.volume=.65
 function filterSound(){options($('sound'),voiceKeys.filter(k=>k.toLowerCase().includes($('soundFilter').value.toLowerCase())).map(k=>[k,k]))}
 $('soundFilter').oninput=filterSound
 let auto=true,autoDelay=true
 $('delay').oninput=()=>autoDelay=false
 function match(kind='抽卡'){
  auto=true
  $('soundFilter').value='';filterSound()
  const name=(+$('who').value?'JAK':'YOU')+({'抽卡':'13','出牌':'16','受击':'44','翻车':'04'}[kind]??'13')
  $('sound').value=voiceKeys.includes(name)?name:''
  if(autoDelay)$('delay').value=kind==='抽卡'?Math.round(drawCue(+$('who').value)*1000/drawRate):kind==='出牌'?300:0
 }
 match();$('who').onchange=()=>{match();if(['bike','other'].includes($('view').value))$('followRider').click()}
 $('autoSound').onclick=()=>{autoDelay=true;match()};$('sound').onchange=()=>auto=false
 $('soundFilter').addEventListener('input',()=>auto=false)
 $('gain').oninput=()=>clip.volume=+$('gain').value
 const silence=()=>{clip.pause();clip.removeAttribute('src')}
 function listen(rate=1){
  const k=$('sound').value
  if(!voiceKeys.includes(k))return note('当前素材中没有此声音')
  clip.src='/assets/'+k+'.wav';clip.playbackRate=rate
  clip.play().catch(e=>{if(e.name!=='AbortError')note('音频未播放，请点试听检查资源')})
 }
 $('listen').onclick=()=>listen();$('muteLab').onclick=silence
 let action=null,age=0,played=false,seeking=false,stopped=false
 function clear(){
  state.drawTime=-1;state.cast=null;state.hits=[null,null];state.active=0
  delete state.fall;delete document.getElementById('app').dataset.fall
  state.action=-1;state.strike=null;state.target=-1;state.attackTime=0
 }
 function stop(){action=null;clear();silence();age=0;$('timeline').value=0;$('seconds').textContent='0.00 s'}
 function begin(kind,replay=false){
  const isRider=['抽卡','出牌','受击','翻车'].includes(kind)
  if(kind==='攻击'&&getSlots()[getSlot()]<0)return note('请先切换到攻击表示')
  if(!isRider&&!getSlots()[getSlot()])return note('请先选中一只怪兽')
  if(auto&&isRider)match(kind)
  if(!replay)action={kind,base:snapshot(),p:+$('who').value}
  const {base,p}=action
  if(replay){
   clear()
   state.phase='ready';setSlots(Array(10).fill(0));redraw();state.phase='battle'
   setSlots([...base.slots]);redraw();select(base.slot);$('target').value=base.target;jump(base.meters)
  }
  clear();played=false;age=0;silence()
  const len=kind.startsWith('同调')?7:({'抽卡':2.1,'出牌':1.4,'受击':1.6,'翻车':6,'登场':6,'破坏':4,'攻击':5})[kind]
  $('timeline').max=len
  if(!isRider){
   if(replay&&kind.startsWith('同调')){action=null;try{simulate(0)}finally{action={kind,base,p}}}
   run(kind)
  }
  else{
   state.active=p
   if(kind==='抽卡'){state.drawTime=0;state.drawOwner=p;state.drawId=now()}
   if(kind==='出牌')state.cast={p,age:0,i:0}
   if(kind==='受击')state.hits[p]={age:0,amount:1200,force:1,kind:'battle',side:p?-1:1}
   if(kind==='翻车'){state.fall={p,owner:p,age:0};document.getElementById('app').dataset.fall='true'}
   note(kind+' · '+(p?'对方':'我方'))
  }
  play(!seeking);dirty()
 }
 for(const [id,k] of [['drawLab','抽卡'],['castLab','出牌'],['hurtLab','受击'],['fallLab','翻车']])$(id).onclick=()=>begin(k)
 for(const [id,k] of [['attack','攻击'],['entry','登场'],['exit','破坏']])$(id).onclick=()=>begin(k)
 $('again').onclick=()=>action?begin(action.kind,true):$('again').cruise?$('again').cruise():note('请先触发一次动作')
 function step(dt,paused){
  if(!action)return
  const len=+$('timeline').max
  if(age>=len&&!seeking){
   if($('repeat').checked&&dt>0)begin(action.kind,true)
   else return
  }
  age=Math.min(len,age+dt)
  if(!seeking&&document.activeElement!==$('timeline'))$('timeline').value=age
  $('seconds').textContent=age.toFixed(2)+' s'
  const p=action.p
  if(state.drawTime>=0)state.drawTime=age
  if(state.cast)state.cast.age=age
  if(state.hits[p])state.hits[p].age=age
  if(state.fall)state.fall.age=age
  if(!played&&age*1000>=+$('delay').value){
   played=true
   if(!seeking&&!paused&&$('syncAudio').checked&&['抽卡','出牌','受击','翻车'].includes(action.kind))listen(+$('rate').value)
  }
  if(age>=len&&!seeking){clear();dirty()}
 }
 function wait(){return new Promise(r=>requestAnimationFrame(r))}
 $('timeline').oninput=()=>{$('seconds').textContent=(+$('timeline').value).toFixed(2)+' s'}
 $('timeline').onchange=async()=>{
  if(!action){$('timeline').value=0;$('seconds').textContent='0.00 s';return note('先播放动作再定位')}
  if(seeking)return
  const to=+$('timeline').value
  $('timeline').blur();seeking=true;root.inert=true
  try{
   begin(action.kind,true);play(false)
   let frames=0
   while(age+1e-5<to){
    simulate(Math.min(1/30,to-age))
    if(++frames%6===0)await wait()
   }
   played=true;note('已定位 · '+to.toFixed(2)+' 秒')
  }finally{root.inert=false;seeking=false;dirty()}
 }
 const keys=['hand','back','grave','removed','top','extra']
 function players(){
  return [0,1].map(p=>{
   const row={lp:Number($('lp'+p).value)}
   for(const k of keys)row[k]=$(''+k+p).value.split(/[，,、\s]+/).filter(Boolean).map(Number)
   return row
  })
 }
 for(const p of [0,1])$('p'+p).onclick=()=>{for(const q of [0,1]){$('side'+q).hidden=q!==p;$('p'+q).className=q===p?'on':''}}
 $('sampleTrial').onclick=async()=>{
  for(let i=0;i<2;i++){for(const k of keys)$(k+i).value='';$('lp'+i).value=4000}
  $('first').value=0;$('extra0').value='99585850'
  await place([487395,487395,487395,9753964,0,44508094,0,0,0,0],0)
  note('示例已布置 · 三只水精灵和琰魔龙 红莲魔·渊')
 }
 $('launch').onclick=()=>{
  const {track,meters,slots}=snapshot(),first=+$('first').value
  const trial={track,meters,slots,first,players:players()}
  for(const [p,row] of trial.players.entries()){
   if(!Number.isInteger(row.lp)||row.lp<1||row.lp>99999)return note('生命值范围为 1 到 99999')
   for(const k of keys){
    if(row[k].length>(k==='back'?5:8))return note('卡片数量超过区域上限')
    for(const id of row[k]){
     const c=db[id]
     if(!c||(k==='extra'&&!(c.type&0x4802040))||c.world||c.type&0x84000||(k==='back'&&!(c.type&6))||(['hand','top'].includes(k)&&c.type&0x4802040))return note((p?'电脑':'我方')+'配置有误，请检查卡号与区域 · '+id)
    }
   }
  }
  if(slots.some(id=>id&&(db[Math.abs(id)]?.type&0x84000)))return note('请先移除衍生物再开始练习')
  sessionStorage.setItem('rd.training',JSON.stringify(trial))
  play(false)
  const w=window.open('/play?seat=0&solo&training=1','_blank')
  if(!w)note('请允许本地练习页弹出')
  else note('练习局已打开 · 调试台暂停')
 }
 function settings(){
  return {automatic:auto,autoDelay,...Object.fromEntries([...sliders,'view','who','sound','delay','gain','syncAudio','rig','socket','first',...[0,1].flatMap(p=>['lp',...keys].map(k=>k+p))].map(id=>[id,$(id).type==='checkbox'?$(id).checked:$(id).value]))}
 }
 function apply(data){
  if(!data)return
  auto=data.automatic!==false;autoDelay=data.autoDelay!==false;filterSound()
  for(const id of Object.keys(settings())){
   if(id==='automatic'||id==='autoDelay')continue
   const el=$(id),val=data[id]
   if(!el)continue
   if(el.type==='checkbox'){if(typeof val==='boolean')el.checked=val}
   else if(typeof val==='string'&&val.length<=300&&(el.tagName!=='SELECT'||[...el.options].some(o=>o.value===val))){
    el.value=val
    if(sliders.includes(id))$(id+'N').textContent=el.value
   }
  }
  clip.volume=+$('gain').value
 }
 $('reloadLab').onclick=async()=>{
  try{
   play(false);note('正在校验素材并重建…')
   const r=await fetch('/dev/reload',{method:'POST',headers:{'X-Local-Lab':'refresh'}})
   if(r.status===204)return note('本服务有对局连接，请先关闭对局页面')
   if(r.status!==202)return note('需要通过 StartDev.cmd 启动重载服务')
   sessionStorage.setItem('rd.resume',JSON.stringify(snapshot()))
   await new Promise(resolve=>setTimeout(resolve,3200))
   for(let i=0;i<90;i++){
    await new Promise(resolve=>setTimeout(resolve,400))
    try{if((await fetch('/dev',{cache:'no-store'})).ok){location.reload();return}}catch{}
   }
   note('重建超时，请核对本地服务窗口')
  }catch{note('重载失败，请检查本地服务窗口')}
 }
 let report
 $('stopStress').onclick=()=>{stopped=true}
 $('exportTest').onclick=()=>{
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)]));a.download='stress-'+Date.now()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000)
 }
 $('stress').onclick=async()=>{
  const id=+$('model').value
  if(!id)return note('请先选择怪兽')
  const base=snapshot(),len=+$('duration').value
  if(aside.inert)return note('请等待模型载入')
  stopped=false;stop()
  const locked=[nav,root.querySelector('footer'),$('stress'),$('reloadLab'),$('toggle'),$('exportTest')]
  locked.forEach(x=>x.inert=true)
  report={base:{track:base.track,speed:base.speed,meters:base.meters},id,len,rows:[],build:BUILD_INFO.version}
  $('result').textContent=db[id].name+' · 中位 / P95 毫秒\n'
  try{
   for(const n of [0,1,2,10,0]){
    if(stopped)break
    const next=Array(10).fill(0)
    for(let j=0;j<n;j++)next[(j%2)*5+Math.floor(j/2)]=id
    await place(next,0);play(true)
    for(let j=0;j<30&&!stopped;j++)await wait()
    let last=now()
    const values=[]
    while(values.length<len&&!stopped){
     if(document.hidden){stopped=true;break}
     await wait()
     const end=now();values.push(end-last);last=end
    }
    if(stopped)break
    values.sort((a,b)=>a-b)
    const stats=window.__rdStats(),{render,memory}=stats.renderer
    const median=+values[Math.floor(len*.5)].toFixed(1),p95=+values[Math.ceil(len*.95)-1].toFixed(1)
    report.rows.push({n,median,p95,values,render:{...render},memory:{...memory},formation:stats.formation})
    $('result').textContent+=n+' 只　'+median+' / '+p95+'　绘制 '+render.calls+'\n'
   }
  }finally{
   report.stopped=stopped
   try{await restore(base)}finally{locked.forEach(x=>x.inert=false);$('exportTest').disabled=!report.rows.length}
   note(stopped?'测试中止，已恢复布置':'测试完成，已恢复布置')
  }
 }
 $('rate').addEventListener('change',()=>{if(!clip.paused)clip.playbackRate=+$('rate').value})
 let resumeSound=false
 const readPoints=obj=>obj.nova?.labPalms?.()??(obj.muzzle?[obj.muzzle()]:obj.perform983?.spec.lead?[obj.localToWorld(obj.perform983.point())]:[])
 function taskCamera(t){
  $('view').value=['front','side'].includes(t.camera)?'object':t.camera
  apply(t.tools)
 }
 return {camera:taskCamera,jumpTo:jump,begin,points:readPoints,overlay,step,stop,settings,apply,paused:()=>{resumeSound=!!action&&!clip.paused;clip.pause()},resume:()=>{if(resumeSound&&clip.hasAttribute('src'))clip.play().catch(()=>{});resumeSound=false},get seeking(){return seeking},get age(){return age}}
}
