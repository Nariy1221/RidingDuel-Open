import {pictureChoices} from './settings-pictures.js'
// Keep the original selects as the source of truth for renderer and network updates.
export function settingsUI(dialog){
 const tabs=[...dialog.querySelectorAll('[role=tab]')]
 const zoom=dialog.querySelector('#styleZoom')
 function activate(tab){
  close()
  for(const b of tabs){
   const pane=document.getElementById(b.getAttribute('aria-controls'))
   b.id=pane.id+'Tab'
   b.tabIndex=tab===b?0:-1
   b.setAttribute('aria-selected',String(tab===b))
   pane.hidden=b!==tab
   pane.role='tabpanel'
   pane.setAttribute('aria-labelledby',b.id)
   if(!pane.hidden)pane.scrollTop=0
  }
  dialog.querySelector('#keysFooter').hidden=tab.getAttribute('aria-controls')!=='keyPage'
  dialog.dispatchEvent(new Event('settingschange'))
 }
 tabs.forEach((tab,i)=>{
  tab.onclick=()=>activate(tab)
  tab.onkeydown=e=>{
   if(!['ArrowRight','ArrowLeft','Home','End'].includes(e.key))return
   e.preventDefault()
   const at=e.key==='Home'?0:e.key==='End'?tabs.length-1:(i+tabs.length+(e.key==='ArrowRight'?1:-1))%tabs.length
   activate(tabs[at]);tabs[at].focus()
  }
 })
 const menu=document.createElement('div')
 menu.id='settingsList'
 menu.role='listbox'
 menu.hidden=true
 dialog.append(menu)
 let open=null,active=-1
 function close(){
  if(!open)return
  open.button.setAttribute('aria-expanded','false')
  open.button.removeAttribute('aria-activedescendant')
  open=null
  menu.hidden=true
 }
 function highlight(index){
  if(!menu.children[index])return
  active=index
  for(const item of menu.children)item.classList.toggle('current',item===menu.children[index])
  const item=menu.children[index]
  open.button.setAttribute('aria-activedescendant',item.id)
  if(item.offsetTop<menu.scrollTop)menu.scrollTop=item.offsetTop
  if(item.offsetTop+item.offsetHeight>menu.scrollTop+menu.clientHeight)
   menu.scrollTop=item.offsetTop+item.offsetHeight-menu.clientHeight
 }
 function choose(select,index){
  close()
  if(select.disabled||!select.options[index]||select.options[index].disabled||select.selectedIndex===index)return
  select.selectedIndex=index
  select.dispatchEvent(new Event('change',{bubbles:true}))
  refresh()
 }
 function expand(control){
  close()
  const {button,select,name}=control
  if(button.disabled)return
  open=control
  menu.setAttribute('aria-label',name)
  menu.replaceChildren(...Array.from(select.options,(option,i)=>{
   const item=document.createElement('div')
   item.id='settingsItem'+i
   item.role='option'
   item.textContent=option.label
   item.setAttribute('aria-selected',String(option.selected))
   item.setAttribute('aria-disabled',String(option.disabled))
   item.onclick=()=>choose(select,i)
   return item
  }))
  button.setAttribute('aria-expanded','true')
  const r=button.getBoundingClientRect(),d=dialog.getBoundingClientRect()
  const top=r.top-d.top-12,bottom=d.bottom-r.bottom-12
  const up=bottom<Math.min(260,select.length*36+12)&&top>bottom
  Object.assign(menu.style,{width:r.width+'px',left:r.left-d.left-dialog.clientLeft+'px',
   maxHeight:Math.min(280,up?top:bottom)+'px',top:up?'auto':r.bottom-d.top+4+'px',bottom:up?d.bottom-r.top+4+'px':'auto'})
  menu.hidden=false
  menu.scrollTop=0
  highlight(Math.max(0,select.selectedIndex))
 }
 function combo(control){
  const {select,name}=control,button=document.createElement('button')
  control.button=button
  button.role='combobox'
  button.type='button'
  button.className='settingChoice'
  button.setAttribute('aria-controls',menu.id)
  button.setAttribute('aria-expanded','false')
  button.onclick=()=>open===control?close():expand(control)
  button.onkeydown=e=>{
   if(e.key==='Tab'){close();return}
   if(!['ArrowUp','ArrowDown','Home','End','Enter',' '].includes(e.key))return
   e.preventDefault()
   if(open!==control){expand(control);return}
   if(e.key==='Enter'||e.key===' '){choose(select,active);return}
   const step=e.key==='ArrowUp'||e.key==='End'?-1:1
   let i=e.key==='Home'?0:e.key==='End'?select.length-1:active+step
   while(select.options[i]?.disabled)i+=step
   highlight(i)
  }
  select.after(button)
  return ()=>{
   const value=select.selectedOptions[0]?.label||'—'
   button.disabled=select.disabled||!select.length
   button.textContent=value
   button.setAttribute('aria-label',name+' '+value)
  }
 }
 function radios({select,name}){
  const group=document.createElement('div')
  group.className='settingOptions'
  group.role='radiogroup'
  group.setAttribute('aria-label',name)
  if(select.hasAttribute('aria-describedby'))group.setAttribute('aria-describedby',select.getAttribute('aria-describedby'))
  const inputs=Array.from(select.options,(option,i)=>{
   const label=document.createElement('label'),input=document.createElement('input')
   input.type='radio'
   input.name='setting-'+select.id
   input.value=option.value
   input.onchange=()=>choose(select,i)
   label.append(input,option.label)
   group.append(label)
   return input
  })
  select.after(group)
  return ()=>inputs.forEach((input,i)=>{
   input.checked=select.options[i].selected
   input.disabled=select.disabled||select.options[i].disabled
  })
 }
 const updates=Array.from(dialog.querySelectorAll('select'),select=>{
  const control={select,name:select.getAttribute('aria-label')||select.parentElement.firstChild.textContent.trim()}
  select.hidden=true
  const render=select.closest('.stylePicker')?pictureChoices(control,choose,zoom):['quality','songs'].includes(select.id)?combo(control):radios(control)
  let previous
  const update=()=>{
   const state=select.selectedIndex+'-'+select.disabled
   if(previous===state)return
   if(open===control)close()
   previous=state
   render()
  }
  new MutationObserver(()=>{previous=null;update()}).observe(select,{childList:true,subtree:true,attributes:true,characterData:true})
  select.addEventListener('change',update)
  return update
 })
 function refresh(){updates.forEach(update=>update())}
 for(const sw of dialog.querySelectorAll('[role=switch]'))
  if(!sw.hasAttribute('aria-label'))sw.setAttribute('aria-label',sw.parentElement.firstChild.firstChild?.textContent||sw.parentElement.firstChild.textContent.trim())
 menu.onmousedown=e=>e.preventDefault()
 dialog.addEventListener('pointerdown',e=>{
  if(open&&!menu.contains(e.target)&&!open.button.contains(e.target))close()
 })
 dialog.addEventListener('keydown',e=>{
  e.stopPropagation()
  if(e.key==='Escape'&&open){e.preventDefault();close()}
 })
 for(const pane of dialog.querySelectorAll('.settingsPane'))pane.addEventListener('scroll',close)
 activate(tabs[0])
 window.addEventListener('resize',close)
 let timer
 dialog.addEventListener('close',()=>{clearInterval(timer);close();if(zoom.open)zoom.close()})
 return ()=>{
  refresh()
  clearInterval(timer)
  // Track selection can also change through a server snapshot without a DOM change event.
  timer=setInterval(refresh,200)
 }
}
