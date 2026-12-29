export function recordPreferences(dialog){
 const $=id=>document.getElementById(id)
 const panel=$('recordPrefs'),toggle=$('recAuto'),note=$('recNote'),ask=$('recAsk')
 const choices=panel.querySelectorAll('[data-keep]')
 let state,busy=false,confirmation
 function render(message=''){
  ask.hidden=!confirmation
  for(const b of panel.querySelectorAll('button'))b.disabled=busy||(!ask.contains(b)&&(!state||!!confirmation))
  if(state){
   toggle.setAttribute('aria-checked',String(state.enabled))
   toggle.textContent=state.enabled?'开启':'关闭'
   $('recCount').textContent='已保存 '+state.count+' 场'
   $('recClear').disabled||=!state.count
   for(const b of choices)b.setAttribute('aria-pressed',String(+b.dataset.keep===state.keep))
  }
  if(!state)toggle.textContent=busy?'读取中':'不可用'
  note.textContent=message||''
 }
 async function request(action='',confirmed=false){
  if(busy)return
  busy=true
  confirmation=null
  render(action?'处理中…':'正在读取录像设置…')
  let message
  try{
   const headers={'X-Local-Replay':'1'}
   if(action)headers['If-Match']=state.revision
   if(confirmed)headers['X-Confirm-Delete']='yes'
   const res=await fetch('/api/replays/settings'+(action?'/'+action:''),{method:action?'POST':'GET',headers})
   const data=await res.json()
   if(!res.ok)throw Error(data.error)
   if(action!=='folder')state=data
   if(action==='clear')message='已清空本机赛局录像。'
   if(action==='folder')message='已请求打开录像目录。'
  }catch(e){
   message=e.message+' 请重新打开操作页刷新。'
   if(action!=='folder')state=null
  }finally{busy=false;render(message)}
 }
 function change(action,n){
  if(n<=0)return request(action)
  confirmation=action
  render((action==='clear'?'清空全部 '+n+' 场录像':'将删除最早的 '+n+' 场录像')+'，删除后无法恢复。')
  $('recCancel').focus()
  ask.scrollIntoView({block:'nearest'})
 }
 toggle.onclick=()=>request(state.enabled?'off':'on')
 for(const b of choices)b.onclick=()=>{
  const n=+b.dataset.keep
  if(n!==state.keep)change(b.dataset.keep,n?state.count-n:0)
 }
 $('recClear').onclick=()=>change('clear',state.count)
 $('recFolder').onclick=()=>request('folder')
 $('recCancel').onclick=()=>{confirmation=null;render()}
 $('recDelete').onclick=()=>{if(confirmation)request(confirmation,true)}
 const refresh=()=>{
  confirmation=null
  if(dialog.open&&!panel.hidden)request()
 }
 dialog.addEventListener('settingschange',refresh)
 new MutationObserver(refresh).observe(dialog,{attributes:true,attributeFilter:['open']})
}
