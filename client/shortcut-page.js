import {groups,changed,shortcut,assignment,save,label,listenKeys} from './shortcuts.js'

export function shortcutPage(dialog){
 const $=id=>document.getElementById(id)
 const page=$('keyPage'),status=$('keyStatus')
 const actions=new Map()
 let editing,pending
 function button(id,name){
  const b=document.createElement('button')
  b.type='button'
  b.className='keyCap'
  actions.set(id,{b,name})
  b.onclick=()=>{
   if(editing===id)return cancel()
   cancel()
   editing=id
   b.textContent='请按键'
   b.setAttribute('aria-pressed','true')
   status.textContent=name+'　按下新键，Esc 取消'
  }
  return b
 }
 for(const [group,rows] of groups){
  const block=document.createElement('section'),title=document.createElement('h3')
  const driving=group==='驾驶'
  title.textContent=group
  block.append(title)
  for(const [id,name,detail] of rows){
   const row=document.createElement('div'),text=document.createElement('span')
   row.className='keyRow'
   text.textContent=name
   if(detail&&!driving){
    const note=document.createElement('small')
    note.textContent=detail
    text.append(note)
   }
   row.append(text,button(id,(driving?'P1 ':'')+name))
   if(driving)row.append(button(detail,'P2 '+name))
   block.append(row)
  }
  if(driving||group==='本地双人')$('fixedKeys').before(block)
  else $('keyLeft').append(block)
  if(driving){
   title.innerHTML='驾驶<div>P1</div><div>P2</div>'
   block.insertAdjacentHTML('beforeend','<small>单人可用两套键位。松开按键恢复自动驾驶。</small>')
  }
 }
 function refresh(){
  for(const [id,{b,name}] of actions){
   b.textContent=shortcut(id)
   b.title=name+' · 默认 '+label(id)
   b.setAttribute('aria-label',name+'，'+shortcut(id))
   b.setAttribute('aria-pressed','false')
   b.classList.toggle('custom',changed(id))
  }
  $('keyReset').disabled=![...actions.keys()].some(changed)
 }
 function cancel(text='点击键位后按下新键，可搭配 Shift。修改自动保存在本机。'){
  editing=pending=null
  $('keyConfirm').hidden=$('keyCancel').hidden=true
  status.textContent=text
  refresh()
 }
 function apply(map,text){
  const focus=editing
  cancel(save(map)?text:'无法保存，请检查浏览器的本地存储权限')
  if(focus)actions.get(focus).b.focus({preventScroll:true})
 }
 function confirmChange(map,message,action){
  pending={map}
  status.textContent=message
  $('keyConfirm').textContent=action
  $('keyConfirm').hidden=$('keyCancel').hidden=false
 }
 $('keyCancel').onclick=()=>cancel()
 $('keyConfirm').onclick=()=>apply(pending.map,editing?'已交换按键':'已恢复默认键位')
 $('keyReset').onclick=()=>{
  cancel()
  confirmChange(undefined,'将恢复本页所有默认键位。','确认恢复')
 }
 dialog.addEventListener('settingschange',()=>cancel())
 dialog.addEventListener('close',()=>cancel())
 dialog.addEventListener('keydown',e=>{
  if(page.hidden)return
  if(e.code==='Escape'){
   if(editing||pending){e.preventDefault();cancel()}
   return
  }
  if(!editing||e.code==='Tab'||pending)return
  e.preventDefault()
  if(e.repeat||e.isComposing||e.code.startsWith('Shift'))return
  if(e.ctrlKey||e.altKey||e.metaKey){status.textContent='请松开 Ctrl、Alt 或系统键';return}
  const code=(e.shiftKey?'Shift+':'')+e.code
  const {map,error,conflict}=assignment(editing,code)
  if(error){status.textContent=error;return}
  if(conflict)return confirmChange(map,label(code)+' 已用于「'+conflict+'」，与「'+actions.get(editing).name+'」交换？','交换')
  apply(map,actions.get(editing).name+'　已设为 '+label(code))
 },true)
 dialog.addEventListener('focusin',e=>{
  if(editing&&!pending&&e.target!==actions.get(editing).b)cancel()
 })
 refresh()
 listenKeys()
 window.addEventListener('ridingkeys',()=>cancel('已同步本机键位'))
}
